"""Catch Up SFX (real-object character, all synthesized). Usage: python3 synth_sfx.py assets/audio/sfx
whoosh_a/whoosh_b (air past the lens, 2 variants), tick_a/tick_b (plastic bubble taps), tap (fingertip on glass),
drain (bubbles sucked into the phone + settle clatter), chime (one glass ding, in A), slide (glass slab lift),
knock (hollow plastic kayak hull — the film's one impact)."""
import os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, stft, istft, fftconvolve
SR = 48000; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
bp = lambda x, a, b: sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
lp = lambda x, f: sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
hp = lambda x, f: sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def norm(x, db=-1): return x * 10 ** (db / 20) / (np.abs(x).max() + 1e-9)
def st(x, p0, p1=None):
    p = np.linspace(p0, p0 if p1 is None else p1, len(x)); return np.stack([x * np.cos(p * np.pi / 2), x * np.sin(p * np.pi / 2)], 1)
def save(n, x): sf.write(f'{OUT}/{n}.wav', norm(x).astype(np.float32), SR, subtype='PCM_16')
def moving_noise(d, f0, f1, width, env, seed):
    r = np.random.default_rng(seed); x = r.standard_normal(int(d * SR))
    f, tt, Z = stft(x, SR, nperseg=1024); u = np.clip(tt / d, 0, 1)
    c = np.log2(f0) + (np.log2(f1) - np.log2(f0)) * u
    G = np.exp(-.5 * ((np.log2(np.maximum(f, 20))[:, None] - c[None]) / width) ** 2) * env(u)[None]
    return istft(Z * G, SR, nperseg=1024)[1][:len(x)]
def rev(x, rt=.5, seed=1):
    r = np.random.default_rng(seed); t = T(rt); ir = lp(r.standard_normal(len(t)), 6000) * np.exp(-t * 6.9 / rt); ir /= np.sqrt((ir ** 2).sum())
    return fftconvolve(x, ir)[:len(x)]

# whooshes: peak at ~60 % (aligned to the fastest frame by the mixer)
for n, (d, f0, f1, s, p) in {'whoosh_a': (.42, 300, 2600, 11, (.15, .85)), 'whoosh_b': (.36, 2200, 380, 12, (.8, .25))}.items():
    x = moving_noise(d, f0, f1, .8, lambda u: np.sin(np.pi * u ** .8) ** 2, s); save(n, st(lp(x, 7000), *p))
# plastic ticks
for n, f in (('tick_a', 2300), ('tick_b', 1850)):
    t = T(.07); x = (np.sin(2 * np.pi * f * t) * .6 + np.sin(2 * np.pi * f * 2.7 * t) * .25) * np.exp(-t / .009) + hp(rng.standard_normal(len(t)), 3000) * np.exp(-t / .0012) * .6
    save(n, st(x + rev(x, .2) * .1, .5))
# fingertip tap on glass: soft thump + tiny bright click
t = T(.12); x = lp(rng.standard_normal(len(t)), 900) * np.exp(-t / .012) * .8 + np.sin(2 * np.pi * 3200 * t) * np.exp(-t / .004) * .25 + np.sin(2 * np.pi * 180 * t) * np.exp(-t / .02) * .5
save('tap', st(x, .5))
# drain: rising suck (0.9 s) then a cascade of tiny plastic settles
d = 1.25; x = moving_noise(d, 250, 3200, .7, lambda u: np.clip(u / .7, 0, 1) ** 2 * np.clip((.78 - u) / .08, 0, 1), 21) * 1.2
t = T(d)
for k in range(26):
    tk = .78 + rng.uniform(0, .38) * (k / 26) ** .7; i = int(tk * SR); tt = T(.05)
    c = np.sin(2 * np.pi * rng.uniform(1500, 3400) * tt) * np.exp(-tt / .006) * rng.uniform(.15, .45) * (1 - k / 30)
    x[i:i + len(c)] += c[:len(x) - i]
save('drain', st(x + rev(x, .4, 5) * .15, .3, .55))
# chime: two glass partials in A (A6 + E7), one hit
t = T(1.6); f = 1760
x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / dd) for r, a, dd in ((1, 1, .7), (1.5, .45, .45), (2.76, .2, .18), (5.4, .08, .06)))
x *= 1 - np.exp(-t / .002); save('chime', st(x + rev(x, 1.2, 9) * .25, .55))
# glass slab slide/lift
t = T(.42); x = moving_noise(.42, 1200, 4200, .5, lambda u: np.sin(np.pi * u) ** 1.5, 31) * .7
x += np.sin(2 * np.pi * 2600 * t) * np.exp(-((t - .3) / .03) ** 2) * .12
save('slide', st(x + rev(x, .3, 3) * .2, .4, .6))
# hollow kayak knock: plastic hull resonances
t = T(.9); x = np.zeros_like(t)
for f, a, dd in ((92, 1, .22), (151, .6, .16), (233, .45, .1), (410, .25, .06), (770, .12, .03)):
    x += a * np.sin(2 * np.pi * f * t) * np.exp(-t / dd)
x += lp(rng.standard_normal(len(t)), 1500) * np.exp(-t / .006) * .5
save('knock', st(x + rev(x, .5, 4) * .2, .5))
print('sfx ok')

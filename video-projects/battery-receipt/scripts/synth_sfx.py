"""Battery Receipt: lean SFX set, real-object sounds (synthesised, deterministic).
buzz (haptic motor on a table), printer (thermal printer: stepper whine + line ticks), cut (auto-cutter),
whoosh_a / whoosh_b (crash zooms, two variants), whip (whip pan), slide (paper/camera slide),
latch (metal latch: the exploded view hit), clicks (cells seating), switch (iOS-like toggle), chime (+2 h, hero).
Usage: python3 scripts/synth_sfx.py assets/audio/sfx"""
import os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, stft, istft
SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/audio/sfx')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(21)
def T(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0)
def norm(x, db=-1.0): return x * (10 ** (db / 20) / (np.abs(x).max() + 1e-12))
def st(x, p=0.5): return np.stack([x * np.cos(p * np.pi / 2), x * np.sin(p * np.pi / 2)], 1)
def fade(x, a=0.001, b=0.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    x[:na] *= np.linspace(0, 1, na)[:, None] if x.ndim > 1 else np.linspace(0, 1, na)
    x[-nb:] *= np.linspace(1, 0, nb)[:, None] if x.ndim > 1 else np.linspace(1, 0, nb)
    return x
def room(x, rt=0.35, mix=0.12, seed=1):
    r = np.random.default_rng(seed); t = T(rt); ir = lp(r.standard_normal(len(t)), 6000) * np.exp(-t * 6.9 / rt)
    ir /= np.sqrt((ir ** 2).sum()); y = np.convolve(x, ir)[:len(x)]; return x + mix * y
def save(name, x, db=-1.0):
    if x.ndim == 1: x = st(x)
    sf.write(os.path.join(OUT, name + '.wav'), norm(fade(x), db).astype(np.float32), SR, subtype='PCM_24')
def shaped(dur, cfn, wfn, afn, seed):
    r = np.random.default_rng(seed); x = r.standard_normal(int(dur * SR))
    f, tt, Z = stft(x, SR, nperseg=1024, noverlap=768)
    lf = np.log2(np.maximum(f, 20))[:, None]
    G = np.exp(-0.5 * ((lf - np.log2(cfn(tt))[None, :]) / wfn(tt)[None, :]) ** 2) * afn(tt)[None, :]
    _, y = istft(Z * G, SR, nperseg=1024, noverlap=768); return y[:len(x)]

# buzz: phone vibrating on a hard table (175 Hz motor + rattle), two pulses
t = T(0.75); g = ((t < 0.28) | ((t > 0.38) & (t < 0.66))).astype(float)
g = lp(g, 40)
motor = np.sin(2 * np.pi * 172 * t + 0.6 * np.sin(2 * np.pi * 9 * t))
rattle = bp(rng.standard_normal(len(t)), 180, 2200) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 172 * t)))
save('buzz', room(lp(motor * 0.8 + rattle * 0.35, 3000) * g, 0.25, 0.1), -3)

# printer: thermal printer, 2.1 s of feed: stepper whine (~620 Hz with harmonics) + line ticks @ ~90 Hz
D = 2.2; t = T(D); env = np.clip(t / 0.06, 0, 1) * np.clip((D - t) / 0.08, 0, 1)
whine = sum(np.sin(2 * np.pi * 620 * k * t + k) / k for k in (1, 2, 3, 5)) * 0.25
steps = np.zeros(len(t)); per = int(SR / 92)
click = hp(rng.standard_normal(200), 2000) * np.exp(-np.arange(200) / 25)
for i in range(0, len(t) - 200, per): steps[i:i + 200] += click * (0.7 + 0.3 * rng.random())
feed = bp(rng.standard_normal(len(t)), 1500, 7000) * 0.18
x = (whine + steps * 0.6 + feed) * env
save('printer', room(lp(x, 9000), 0.3, 0.1), -4)

# cut: auto-cutter, a short snip (blade travel + click)
t = T(0.16)
snip = bp(rng.standard_normal(len(t)), 2500, 9000) * np.exp(-t / 0.012)
clk = hp(rng.standard_normal(len(t)), 1500) * np.exp(-np.clip(t - 0.045, 0, None) / 0.004) * (t > 0.045)
save('cut', room(snip * 0.6 + clk, 0.2, 0.12), -3)

# whooshes (crash zooms): air + a pitched sweep; a = zoom in (rising), b = zoom out (falling)
def whoosh(D, up, seed, pan0, pan1):
    env = lambda tt: np.sin(np.pi * np.clip(tt / D, 0, 1)) ** 1.6
    c = (lambda tt: 300 + 2600 * np.clip(tt / D, 0, 1) ** 1.3) if up else (lambda tt: 2600 - 2200 * np.clip(tt / D, 0, 1) ** 0.8)
    x = shaped(D, c, lambda tt: 0.8 + 0 * tt, env, seed)
    t = T(D); x = lp(x, 9000)
    p = pan0 + (pan1 - pan0) * t / D
    return st(x, p) if False else np.stack([x * np.cos(p * np.pi / 2), x * np.sin(p * np.pi / 2)], 1)
save('whoosh_a', whoosh(0.42, True, 3, 0.35, 0.6), -2)
save('whoosh_b', whoosh(0.5, False, 4, 0.6, 0.4), -2)
save('whip', whoosh(0.3, True, 7, 0.1, 0.9), -2)

# slide: soft paper/air slide for the speed-ramped receipt moves
D = 0.38; t = T(D); env = np.sin(np.pi * t / D) ** 2
x = bp(rng.standard_normal(len(t)), 900, 5000) * env * (0.7 + 0.3 * np.sin(2 * np.pi * 37 * t))
save('slide', room(x, 0.2, 0.1), -6)

# latch: the exploded-view hit: metal latch release + low body (the one impact)
t = T(1.1)
body = np.sin(2 * np.pi * np.cumsum(48 + 60 * np.exp(-t / 0.04)) / SR) * np.exp(-t / 0.22)
metal = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in [(1870, 0.09), (2930, 0.06), (4410, 0.04)]) * 0.25
snap = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t / 0.004)
x = np.tanh(body * 1.4) * 0.9 + metal + snap * 0.5
save('latch', room(x, 0.6, 0.2), -1)

# clicks: three small metal ticks (cells seating)
t = T(0.42); x = np.zeros(len(t))
for k, (d, f) in enumerate([(0.0, 3200), (0.13, 2800), (0.27, 3500)]):
    tt = np.clip(t - d, 0, None); on = (t >= d)
    x += on * (np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.01) * 0.6 + hp(rng.standard_normal(len(t)), 3000) * np.exp(-tt / 0.002)) * (1 - 0.2 * k)
save('clicks', room(x, 0.25, 0.15), -4)

# switch: toggle flick (two-stage mechanical-ish click)
t = T(0.12); x = np.zeros(len(t))
for d, g in [(0.0, 0.6), (0.028, 1.0)]:
    tt = np.clip(t - d, 0, None); x += (t >= d) * g * (hp(rng.standard_normal(len(t)), 1800) * np.exp(-tt / 0.0025) + np.sin(2 * np.pi * 1400 * tt) * np.exp(-tt / 0.008) * 0.4)
save('switch', room(x, 0.15, 0.1), -3)

# chime (+2 h): two soft FM bells in D minor (A5 -> D6), the one hero chime
t = T(1.8); x = np.zeros(len(t))
for d, m in [(0.0, 81), (0.11, 86)]:
    tt = np.clip(t - d, 0, None); f = 440 * 2 ** ((m - 69) / 12)
    x += (t >= d) * np.sin(2 * np.pi * f * tt + 1.4 * np.exp(-tt / 0.2) * np.sin(2 * np.pi * 2.0 * f * tt)) * np.exp(-tt / 0.5)
save('chime', np.stack([room(x, 1.2, 0.3, 2), room(x, 1.2, 0.3, 3)], 1), -3)
print('sfx ->', OUT, sorted(os.listdir(OUT)))

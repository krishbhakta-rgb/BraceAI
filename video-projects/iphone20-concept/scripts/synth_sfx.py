"""iPhone 20 Concept: SFX (synthesised, deterministic), glassy and airy.
shimmer (hook: light on glass), whoosh_out / whoosh_in / whoosh_in_b (crash zooms), glide (speed-ramped edge slide,
with a slow-mo dip in the middle), tick (glass tick for the hidden camera), haptic_a / haptic_b (solid-state press),
whip_a / whip_b (whip pans), metal (band macro cut), seal (layers snap shut: the one impact), riser (into the glass),
chime (inside the screen: the one chime), air_out (pull-out).
Usage: python3 scripts/synth_sfx.py assets/audio/sfx"""
import os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, stft, istft
SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/audio/sfx')
os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(7)
def Tm(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0)
def pan(x, p): return np.stack([x * np.cos(p * np.pi / 2), x * np.sin(p * np.pi / 2)], 1)
def room(x, rt=0.5, mix=0.15, seed=1):
    r = np.random.default_rng(seed); t = Tm(rt); ir = lp(r.standard_normal(len(t)), 7000) * np.exp(-t * 6.9 / rt)
    ir /= np.sqrt((ir ** 2).sum()); return x + mix * np.convolve(x, ir)[:len(x)]
def save(name, x, db=-1.0):
    if x.ndim == 1: x = pan(x, 0.5)
    n = int(0.004 * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n)[:, None]; m = int(0.03 * SR); x[-m:] *= np.linspace(1, 0, m)[:, None]
    sf.write(os.path.join(OUT, name + '.wav'), (x * 10 ** (db / 20) / (np.abs(x).max() + 1e-12)).astype(np.float32), SR, subtype='PCM_24')
def shaped(D, cfn, wfn, afn, seed):
    r = np.random.default_rng(seed); x = r.standard_normal(int(D * SR))
    f, tt, Z = stft(x, SR, nperseg=1024, noverlap=768); lf = np.log2(np.maximum(f, 20))[:, None]
    G = np.exp(-0.5 * ((lf - np.log2(cfn(tt))[None, :]) / wfn(tt)[None, :]) ** 2) * afn(tt)[None, :]
    _, y = istft(Z * G, SR, nperseg=1024, noverlap=768); return y[:len(x)]
def whoosh(D, f0, f1, seed, p0, p1, w=0.9):
    x = shaped(D, lambda t: f0 * (f1 / f0) ** np.clip(t / D, 0, 1), lambda t: w + 0 * t, lambda t: np.sin(np.pi * np.clip(t / D, 0, 1)) ** 1.8, seed)
    p = np.linspace(p0, p1, len(x)); return np.stack([x * np.cos(p * np.pi / 2), x * np.sin(p * np.pi / 2)], 1)
def glass(fs, D, decay, seed=0):   # inharmonic glass partials
    t = Tm(D); r = np.random.default_rng(seed)
    return sum(np.sin(2 * np.pi * f * t + r.random() * 6) * np.exp(-t / (decay * (1 - 0.1 * k))) / (1 + k * 0.4) for k, f in enumerate(fs))

# shimmer: glints of light along glass (rising cluster, tremolo)
t = Tm(1.6); x = np.zeros(len(t))
for k, f in enumerate([2637, 3520, 4186, 5274, 6272]):
    d = 0.08 * k; tt = np.clip(t - d, 0, None)
    x += (t >= d) * np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * tt)) / (1 + k * .3)
x += hp(rng.standard_normal(len(t)), 7000) * np.exp(-t / 0.4) * 0.15
save('shimmer', np.stack([room(x, 1.0, .3, 2), room(x, 1.0, .3, 3)], 1), -3)
save('whoosh_out', whoosh(0.6, 3200, 380, 3, 0.6, 0.45), -2)
save('whoosh_in', whoosh(0.5, 300, 3400, 4, 0.4, 0.6), -2)
save('whoosh_in_b', whoosh(0.45, 420, 2800, 5, 0.6, 0.4, 1.1), -3)
# glide: glassy slide with a slow-mo dip (fast -> slow -> fast)
D = 1.6; t = Tm(D); u = t / D
sp = 1 + 0.84 * np.cos(2 * np.pi * u)
x = bp(rng.standard_normal(len(t)), 1500, 8000) * (0.15 + sp / 1.84) ** 1.5
x += 0.25 * np.sin(2 * np.pi * np.cumsum(900 + 500 * sp) / SR) * (sp / 1.84)
x *= np.sin(np.pi * u) ** 0.6
save('glide', pan(room(x, 0.6, 0.2), 0.55), -6)
# tick: small glass tick + a whisper of air
t = Tm(0.5); x = glass([3150, 4710, 6890], 0.5, 0.06, 2) * 0.5 + hp(rng.standard_normal(len(t)), 4000) * np.exp(-t / 0.003)
save('tick', room(x, 0.4, 0.2), -4)
# haptic: a short low thump (motor) + tight click
def haptic(f, seed):
    t = Tm(0.22); r = np.random.default_rng(seed)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.03) + 0.4 * hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0015)
    return lp(x, 4000)
save('haptic_a', haptic(150, 1), -3); save('haptic_b', haptic(132, 2), -5)
save('whip_a', whoosh(0.32, 500, 4200, 7, 0.05, 0.95, 1.2), -1)
save('whip_b', whoosh(0.32, 600, 3800, 8, 0.95, 0.05, 1.2), -2)
# metal: champagne band glint (short metallic ping)
t = Tm(0.9); x = glass([1730, 2410, 3990, 5230], 0.9, 0.18, 4) * 0.6 + hp(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.002) * 0.5
save('metal', room(x, 0.5, 0.2), -6)
# seal: layers snap shut (the one impact): glass clack + low body
t = Tm(1.0)
body = np.sin(2 * np.pi * np.cumsum(52 + 70 * np.exp(-t / 0.03)) / SR) * np.exp(-t / 0.18)
clack = glass([2210, 3330, 5170], 1.0, 0.05, 5) * 0.5 + hp(rng.standard_normal(len(t)), 2000) * np.exp(-t / 0.003) * 0.6
save('seal', room(np.tanh(1.3 * body) + clack, 0.7, 0.2), -1)
# riser into the glass
D = 0.9; t = Tm(D); u = t / D
x = shaped(D, lambda tt: 400 * (9) ** np.clip(tt / D, 0, 1) ** 1.5, lambda tt: 0.7 + 0 * tt, lambda tt: np.clip(tt / D, 0, 1) ** 2.2, 9)
x = x + 0.2 * np.sin(2 * np.pi * np.cumsum(300 + 1500 * u ** 2) / SR) * u ** 2
save('riser', np.stack([x, np.roll(x, 240)], 1), -3)
# chime inside the screen (the one chime): F#5 + C#6 glass bells
t = Tm(2.0); x = np.zeros(len(t))
for d, m in [(0.0, 78), (0.09, 85)]:
    tt = np.clip(t - d, 0, None); f = 440 * 2 ** ((m - 69) / 12)
    x += (t >= d) * np.sin(2 * np.pi * f * tt + 1.2 * np.exp(-tt / 0.15) * np.sin(2 * np.pi * 2.76 * f * tt)) * np.exp(-tt / 0.6)
save('chime', np.stack([room(x, 1.4, 0.3, 6), room(x, 1.4, 0.3, 7)], 1), -3)
save('air_out', whoosh(1.1, 2600, 260, 11, 0.5, 0.5, 1.0), -4)
print('sfx ->', sorted(os.listdir(OUT)))

import sys, numpy as np, soundfile as sf
from scipy.signal import stft, istft, butter, sosfilt

SR = 48000
OUT = sys.argv[1]
rng = np.random.default_rng(11)


def T(d):
    return np.arange(int(d * SR)) / SR


def norm(x, db=-1.0):
    return x * (10 ** (db / 20) / np.max(np.abs(x)))


def fade(x, fi=0.001, fo=0.01):
    x = x.copy(); a, b = int(fi * SR), int(fo * SR)
    if x.ndim == 1:
        x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b)
    else:
        x[:a] *= np.linspace(0, 1, a)[:, None]; x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)


def reverb(x, rt=1.2, seed=0, dark=8000):
    r = np.random.default_rng(seed); t = T(rt)
    ir = lp(r.standard_normal(len(t)), dark) * np.exp(-t * 6.9 / rt)
    ir /= np.sqrt(np.sum(ir ** 2))
    n = len(x) + len(ir) - 1; nf = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(ir, nf), nf)[:n]


def shaped_noise(dur, center_fn, width_fn, amp_fn, seed):
    """noise whose spectrum is a moving gaussian bump (log-freq), via STFT"""
    r = np.random.default_rng(seed)
    x = r.standard_normal(int(dur * SR))
    f, tt, Z = stft(x, SR, nperseg=1024, noverlap=768)
    lf = np.log2(np.maximum(f, 20))[:, None]
    c = np.log2(center_fn(tt))[None, :]
    w = width_fn(tt)[None, :]
    G = np.exp(-0.5 * ((lf - c) / w) ** 2) * amp_fn(tt)[None, :]
    _, y = istft(Z * G, SR, nperseg=1024, noverlap=768)
    return y[: len(x)]


def pan(x, p):  # p: 0 L .. 1 R (scalar or array)
    p = np.asarray(p)
    return np.stack([x * np.cos(p * np.pi / 2), x * np.sin(p * np.pi / 2)], 1)


# ---- impact: deep low thump, short tail ----
t = T(1.6)
f = 34 + 70 * np.exp(-t / 0.05)
body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.32)
body = np.tanh(body * 1.6) / 1.6
thud = lp(rng.standard_normal(len(t)), 600, 4) * np.exp(-t / 0.025) * 0.5
knock = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.006) * 0.15
x = body + thud + knock
tail = reverb(lp(x, 900), rt=1.1, seed=3, dark=1500)[: len(t)]
imp = x + tail * 0.18
imp *= np.clip((1.6 - t) / 0.4, 0, 1)
sf.write(f"{OUT}/impact.wav", norm(fade(imp, 0.0005, 0.05)), SR, subtype="PCM_16")

# ---- tick: crisp mechanical counter tick ----
t = T(0.06)
click = hp(rng.standard_normal(len(t)), 3000, 4) * np.exp(-t / 0.0008)
ping = (np.sin(2 * np.pi * 3400 * t) * 0.6 + np.sin(2 * np.pi * 5230 * t) * 0.4) * np.exp(-t / 0.004)
body = np.sin(2 * np.pi * 1150 * t) * np.exp(-t / 0.006) * 0.5
tick = click * 0.8 + ping * 0.5 + body
sf.write(f"{OUT}/tick.wav", norm(fade(tick, 0.0002, 0.01)), SR, subtype="PCM_16")

# ---- whoosh: soft air swish ~0.45 s, L->R ----
D = 0.45
env = lambda tt: np.sin(np.pi * np.clip(tt / D, 0, 1)) ** 2.2
x = shaped_noise(D, lambda tt: 350 + 1700 * np.sin(np.pi * np.clip(tt / D, 0, 1)) ** 1.5,
                 lambda tt: 0.9 + 0 * tt, env, 5)
x = lp(x, 6000)
t = T(D)
wh = pan(x, 0.2 + 0.6 * t / D)
sf.write(f"{OUT}/whoosh.wav", norm(fade(wh, 0.002, 0.03), -2), SR, subtype="PCM_16")

# ---- paper: card slide ~0.32 s, grainy friction + soft settle tap ----
D = 0.32
t = T(D)
n = rng.standard_normal(len(t))
grain = lp(np.abs(rng.standard_normal(len(t))), 180) * 3  # friction flutter
grain = 0.5 + np.clip(grain, 0, 2)
env = (1 - np.exp(-t / 0.015)) * np.exp(-((t - 0.12) / 0.11) ** 2)
fric = bp(n, 900, 5500) * grain * env
tap_t = 0.24
tt = np.clip(t - tap_t, 0, None)
tap = lp(rng.standard_normal(len(t)), 1800) * np.exp(-tt / 0.008) * (t >= tap_t) * 0.6
pp = fric + tap
pp = pp + reverb(pp, 0.25, seed=9)[: len(t)] * 0.12
pa = pan(pp, 0.45 + 0.15 * t / D)
sf.write(f"{OUT}/paper.wav", norm(fade(pa, 0.001, 0.02), -2), SR, subtype="PCM_16")

# ---- pop: small soft UI pop ----
t = T(0.16)
f = 380 + 520 * (1 - np.exp(-t / 0.012))
pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035) * (1 - np.exp(-t / 0.0015))
pop += np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / 0.015) * 0.15
pop = lp(pop, 4000)
sf.write(f"{OUT}/pop.wav", norm(fade(pop, 0.0003, 0.02), -2), SR, subtype="PCM_16")

# ---- riser: subtle 1.5 s ----
D = 1.5
t = T(D)
air = shaped_noise(D, lambda tt: 400 * (10 ** np.clip(tt / D, 0, 1)), lambda tt: 0.7 + 0 * tt,
                   lambda tt: np.clip(tt / D, 0, 1) ** 2.2, 21)
tone_f = 220 * 2 ** (np.clip(t / D, 0, 1) * 1.0)  # one octave up
tone = sum(np.sin(2 * np.pi * np.cumsum(tone_f * 2 ** (d / 1200)) / SR) for d in (-8, 0, 8)) / 3
tone *= (t / D) ** 2.5 * 0.25
trem = 1 + 0.15 * np.sin(2 * np.pi * (4 + 10 * t / D) * t)
rL = (air * 0.9 + tone) * trem
rR = (shaped_noise(D, lambda tt: 400 * (10 ** np.clip(tt / D, 0, 1)), lambda tt: 0.7 + 0 * tt,
                   lambda tt: np.clip(tt / D, 0, 1) ** 2.2, 22) * 0.9 + tone) * trem
ri = np.stack([rL, rR], 1)
sf.write(f"{OUT}/riser.wav", norm(fade(ri, 0.01, 0.04), -2), SR, subtype="PCM_16")

# ---- swell: warm pad swell ~2.4 s (F major 9, in key with music bed) ----
D = 2.4
t = T(D)
notes = [53, 57, 60, 64, 67, 72]
cut = 500 + 2200 * np.sin(np.pi * np.clip(t / D, 0, 1) * 0.85) ** 2
padL = np.zeros(len(t)); padR = np.zeros(len(t))
for k, m in enumerate(notes):
    fz = 440 * 2 ** ((m - 69) / 12)
    for j, det in enumerate((-6, 0, 6)):
        ff = fz * 2 ** (det / 1200)
        ph = rng.uniform(0, 2 * np.pi)
        s = np.zeros(len(t))
        for h in range(1, 24):
            if ff * h > 12000: break
            s += np.sin(2 * np.pi * ff * h * t + ph * h) / h / np.sqrt(1 + (ff * h / cut) ** 4)
        if j == 0: padL += s
        elif j == 2: padR += s
        else: padL += s * 0.5; padR += s * 0.5
env = np.sin(np.pi / 2 * np.clip(t / 1.4, 0, 1)) ** 2 * np.clip((D - t) / 0.9, 0, 1) ** 1.5
padL *= env; padR *= env
wl = reverb(padL, 2.0, 31, 5000)[: len(t)]; wr = reverb(padR, 2.0, 32, 5000)[: len(t)]
sw = np.stack([padL + wl * 0.35, padR + wr * 0.35], 1)
sf.write(f"{OUT}/swell.wav", norm(fade(sw, 0.01, 0.1), -2), SR, subtype="PCM_16")
print("ok")

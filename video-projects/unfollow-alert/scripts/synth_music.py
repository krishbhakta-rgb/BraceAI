import numpy as np, wave, json, sys

SR = 48000
BPM = 104
BEAT = 60 / BPM
BAR = 4 * BEAT
NBARS = 17  # ~39 s
DUR = NBARS * BAR
N = int(DUR * SR)
rng = np.random.default_rng(11)
t_all = np.arange(N) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(buf, sig, start):
    i = int(start * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]


def saw_additive(freq, t, cutoff, phase=0.0, maxh=60):
    """band-limited saw with lowpass rolloff (2-pole-ish) applied per harmonic"""
    out = np.zeros_like(t)
    for h in range(1, maxh + 1):
        f = freq * h
        if f > 16000:
            break
        g = 1.0 / h / (1 + (f / cutoff) ** 4) ** 0.5
        if g < 1e-4:
            break
        out += g * np.sin(2 * np.pi * f * t + phase * h)
    return out


def adsr(n, a, d, s, r, sr=SR):
    a_n, d_n, r_n = int(a * sr), int(d * sr), int(r * sr)
    sus = max(0, n - a_n - d_n - r_n)
    env = np.concatenate([
        np.linspace(0, 1, a_n, endpoint=False) ** 1.5 if a_n else np.array([]),
        np.linspace(1, s, d_n, endpoint=False) if d_n else np.array([]),
        np.full(sus, s),
        np.linspace(s, 0, r_n) if r_n else np.array([]),
    ])
    return env[:n] if len(env) >= n else np.pad(env, (0, n - len(env)))


# Progression (2 bars each): Fmaj9, Am7, Dm9, Bbmaj7(9)  -> warm, reflective, assured
chords = [
    [48, 55, 58, 62, 63],  # Cm9
    [44, 56, 60, 63, 67],  # Abmaj7
    [51, 58, 62, 65, 67],  # Ebmaj9-ish
    [46, 58, 62, 65, 67],  # Bb6/9
]
roots = [36, 44, 39, 46]


def chord_at(bar):
    return (bar // 2) % 4


# Arrangement intensities per bar (0..1)
def lvl(name, bar):
    if name == "pad":
        return 1.0
    if name == "bass":
        return 0 if bar < 1 else (0.6 if bar < 2 else (0.7 if bar >= 14 else 1.0))
    if name == "pulse":
        return 0 if bar < 1 else 1.0
    if name == "kick":
        return 0 if bar < 2 or bar >= 14 else 1.0
    if name == "hat":
        return 0 if bar < 4 or bar >= 14 else 1.0
    if name == "rim":
        return 0 if bar < 6 or bar >= 13 else 1.0
    if name == "arp":
        return 0 if bar < 4 or bar >= 15 else (0.6 if bar < 6 else 1.0)
    return 1.0
    if name == "bass":
        return 0 if bar < 2 else (0.6 if bar < 4 else 1.0)
    if name == "pulse":
        return 0 if bar < 2 else 1.0
    if name == "kick":
        return 0 if bar < 4 or bar >= 23 else 1.0
    if name == "hat":
        return 0 if bar < 8 or bar >= 22 else 1.0
    if name == "rim":
        return 0 if bar < 12 or bar >= 22 else 1.0
    if name == "arp":
        return 0 if bar < 8 or bar >= 23 else (0.6 if bar < 12 else 1.0)
    return 1.0


L = np.zeros(N)
R = np.zeros(N)

# ---------- kick positions (for sidechain) ----------
kick_times = [b * BAR + k * BEAT for b in range(NBARS) for k in range(4) if lvl("kick", b) > 0]
side = np.ones(N)
sc_len = int(0.42 * SR)
sc_curve = 1 - 0.55 * np.exp(-np.arange(sc_len) / SR / 0.11)
for kt in kick_times:
    i = int(kt * SR)
    j = min(N, i + sc_len)
    side[i:j] = np.minimum(side[i:j], sc_curve[: j - i])

# ---------- pad: detuned saws, chord per 2 bars, slow filter breathing ----------
pad_L = np.zeros(N)
pad_R = np.zeros(N)
for seg in range(0, NBARS, 2):
    c = chords[chord_at(seg)]
    seg_len = 2 * BAR if seg + 2 <= NBARS else BAR
    n = int((seg_len + 1.2) * SR)
    t = np.arange(n) / SR
    env = adsr(n, 0.9, 0.5, 0.85, 1.4)
    sigL = np.zeros(n)
    sigR = np.zeros(n)
    # filter opens over the piece then closes at end
    prog = seg / NBARS
    cutoff = 1000 + 1300 * np.sin(np.pi * min(1, prog * 1.15)) ** 1.2
    for m in c:
        f = mtof(m)
        for k, det in enumerate([-7, -2.5, 2.5, 7]):
            fd = f * 2 ** (det / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            s = saw_additive(fd, t, cutoff, ph, maxh=30)
            if k % 2 == 0:
                sigL += s * 0.8; sigR += s * 0.2
            else:
                sigL += s * 0.2; sigR += s * 0.8
    sigL *= env; sigR *= env
    add(pad_L, sigL, seg * BAR - 0.05 if seg else 0)
    add(pad_R, sigR, seg * BAR - 0.05 if seg else 0)
# slow tremolo-ish movement
mov = 1 + 0.08 * np.sin(2 * np.pi * 0.13 * t_all)
pad_gain = 0.035
L += pad_L * pad_gain * mov * side
R += pad_R * pad_gain * mov * side

# ---------- sub bass: sine + touch of 2nd harmonic, quarter-note pulse ----------
bass = np.zeros(N)
for b in range(NBARS):
    g = lvl("bass", b)
    if g == 0:
        continue
    root = roots[chord_at(b)]
    f = mtof(root)
    for k in range(4):
        dur = BEAT * 0.92
        n = int(dur * SR)
        t = np.arange(n) / SR
        env = adsr(n, 0.008, 0.25, 0.55, 0.12)
        s = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 2 * f * t) + 0.05 * np.sin(2 * np.pi * 3 * f * t)
        add(bass, s * env * g * (1.0 if k == 0 else 0.8), b * BAR + k * BEAT)
L += bass * 0.10 * side
R += bass * 0.10 * side

# ---------- pulse keys: 8th-note soft plucks on chord (mid register) ----------
pulse_L = np.zeros(N); pulse_R = np.zeros(N)
for b in range(NBARS):
    g = lvl("pulse", b)
    if g == 0:
        continue
    c = chords[chord_at(b)]
    voic = [c[1], c[2], c[3]]
    for e in range(8):
        n = int(0.5 * SR)
        t = np.arange(n) / SR
        acc = 1.0 if e % 2 == 0 else 0.6
        s = np.zeros(n)
        for m in voic:
            f = mtof(m)
            # decaying cutoff pluck
            cut_env = 400 + 1800 * np.exp(-t / 0.06)
            # approximate time-varying filter via 2 renders crossfaded
            bright = saw_additive(f, t, 2200, 0, maxh=20)
            dark = saw_additive(f, t, 450, 0, maxh=8)
            w = np.exp(-t / 0.07)
            s += bright * w + dark * (1 - w)
        env = np.exp(-t / 0.16) * (1 - np.exp(-t / 0.003))
        s *= env * acc * g
        pan = 0.35 if e % 2 == 0 else 0.65
        add(pulse_L, s * (1 - pan), b * BAR + e * BEAT / 2)
        add(pulse_R, s * pan, b * BAR + e * BEAT / 2)
L += pulse_L * 0.045 * side
R += pulse_R * 0.045 * side

# ---------- arpeggio: gentle bell (FM-ish sine) on 8ths, upper register ----------
arp_L = np.zeros(N); arp_R = np.zeros(N)
pattern = [0, 2, 4, 2, 1, 3, 4, 3]
for b in range(NBARS):
    g = lvl("arp", b)
    if g == 0:
        continue
    c = chords[chord_at(b)]
    for e in range(8):
        if b % 2 == 1 and e in (6, 7):
            continue
        m = c[pattern[e]] + 12
        f = mtof(m)
        n = int(0.9 * SR)
        t = np.arange(n) / SR
        modi = 1.2 * np.exp(-t / 0.08)
        s = np.sin(2 * np.pi * f * t + modi * np.sin(2 * np.pi * 2 * f * t))
        s *= np.exp(-t / 0.28) * (1 - np.exp(-t / 0.002)) * g
        pan = 0.25 + 0.5 * (e / 7)
        add(arp_L, s * (1 - pan), b * BAR + e * BEAT / 2)
        add(arp_R, s * pan, b * BAR + e * BEAT / 2)
# dotted-8th ping-pong delay
d = int(0.75 * BEAT * SR)
aL, aR = arp_L.copy(), arp_R.copy()
for k in range(1, 5):
    gk = 0.38 ** k
    if k % 2:
        aL[d * k:] += arp_R[:-d * k] * gk; aR[d * k:] += arp_L[:-d * k] * gk
    else:
        aL[d * k:] += arp_L[:-d * k] * gk; aR[d * k:] += arp_R[:-d * k] * gk
L += aL * 0.04
R += aR * 0.04

# ---------- drums ----------
drum = np.zeros(N)
def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 48 + 80 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.16)
    click = rng.standard_normal(n) * np.exp(-t / 0.002) * 0.08
    return s + click
K = kick()
for kt in kick_times:
    add(drum, K * 0.36, kt)
hat_L = np.zeros(N); hat_R = np.zeros(N)
def hat():
    n = int(0.06 * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    nz = np.diff(np.concatenate([[0], nz]))  # crude highpass
    nz = np.diff(np.concatenate([[0], nz]))
    return nz * np.exp(-t / 0.014)
for b in range(NBARS):
    if lvl("hat", b) == 0:
        continue
    for k in range(4):
        h = hat()
        add(hat_L, h * 0.55, b * BAR + k * BEAT + BEAT / 2)
        add(hat_R, h * 0.45, b * BAR + k * BEAT + BEAT / 2)
        # light 16th ghost
        if k in (1, 3):
            h2 = hat() * 0.35
            add(hat_L, h2 * 0.4, b * BAR + k * BEAT + 3 * BEAT / 4)
            add(hat_R, h2 * 0.6, b * BAR + k * BEAT + 3 * BEAT / 4)
L += hat_L * 0.03; R += hat_R * 0.03
def rim():
    n = int(0.12 * SR); t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * 820 * t) * np.exp(-t / 0.012)
    nz = rng.standard_normal(n); nz = np.diff(np.concatenate([[0], nz]))
    return tone * 0.6 + nz * np.exp(-t / 0.02) * 0.4
for b in range(NBARS):
    if lvl("rim", b) == 0:
        continue
    for k in (1, 3):
        add(drum, rim() * 0.05, b * BAR + k * BEAT)
L += drum; R += drum

# ---------- reverb (stereo convolution with decaying noise IR), via FFT ----------
def reverb(x, seed, rt=2.2, predelay=0.02):
    r = np.random.default_rng(seed)
    n = int(rt * SR)
    t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-t * 6.9 / rt)
    # darken IR (smooth)
    k = 12
    ir = np.convolve(ir, np.ones(k) / k, mode="same")
    ir = np.concatenate([np.zeros(int(predelay * SR)), ir])
    ir /= np.sqrt(np.sum(ir ** 2))
    m = len(x) + len(ir) - 1
    nfft = 1 << (m - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]
    return y
send = 0.22
wetL = reverb(L - drum * 0.7, 1)
wetR = reverb(R - drum * 0.7, 2)
L = L + wetL * send
R = R + wetR * send

# ---------- master: fade in/out, gentle saturation, normalize ----------
fade_in = np.clip(t_all / 1.5, 0, 1)
fade_out = np.clip((DUR - t_all) / 4.0, 0, 1) ** 1.5
L *= fade_in * fade_out; R *= fade_in * fade_out
st = np.stack([L, R], 1)
st = np.tanh(st * 1.2) / 1.2
import pyloudnorm as pyln
lu = pyln.Meter(SR).integrated_loudness(st)
st *= 10 ** ((-24 - lu) / 20)  # bed stem at -24 LUFS: sits ~8 dB under -16 LUFS VO at unity
print('peak dB', 20 * np.log10(np.max(np.abs(st))))

out = sys.argv[1]
pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", out, DUR)

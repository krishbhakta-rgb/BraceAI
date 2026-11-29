"""iPhone 20 Concept: music bed. F# minor, 120 BPM (8th = 0.25 s, the cut grid). Glassy and airy, new vs the
earlier films (Eb major 112 pads/bells, 104, D minor 100 heartbeat): a glass-pluck motif C#5-A4-F#4 (falls a third,
then a third), an airy detuned pad on i-VI-III-VII (F#m D A E), a round sub on the beat, a soft felt kick and
brushed shaker 16ths from the first crash-in, an empty half bar before the punch-through, full energy inside the
screen, then thinning out to the sonic logo C#-A-F#-C# on the end card. Arrangement is read from src/timeline.js.
Usage: python3 scripts/synth_music.py assets/audio/music.wav"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
SR = 48000; BPM = 120; BEAT = 60 / BPM; E8 = BEAT / 2; BAR = 4 * BEAT; SW = 0.018
DUR = TL['total'] + 2.5; N = int(DUR * SR); T = np.arange(N) / SR
rng = np.random.default_rng(20)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def add(buf, sig, start, g=1.0):
    i = int(round(start * SR))
    if i >= len(buf) or i + len(sig) <= 0: return
    a = max(0, -i); i = max(0, i); j = min(len(buf), i + len(sig) - a); buf[i:j] += sig[a:a + j - i] * g

# arrangement (s)
BEATS_IN = TL['crashIn']                  # kick + shaker start at the first crash-in
EMPTY0, PUNCH = TL['punch'] - 1.0, TL['punch'] + TL['PU'] * 0.9     # empty half bar, drop inside the screen
CALM = TL['pullOut'] + TL['PO']           # drums out as the hero lands
LOGO = TL['endIn'] + 0.35
def drums(t): return BEATS_IN - 1e-3 <= t < EMPTY0 or PUNCH - 1e-3 <= t < CALM
def energy(t):
    if t < BEATS_IN: return 0.45
    if t < EMPTY0: return 0.62
    if t < PUNCH: return 0.4
    if t < CALM: return 0.95
    return 0.5
ROOTS = [30, 26, 33, 28]                  # F#1 D1 A1 E1
CHORDS = [[54, 57, 61, 64], [50, 54, 57, 61], [57, 61, 64, 68], [52, 56, 59, 62]]   # F#m7 Dmaj7 Amaj7 E6-ish
bars = int(np.ceil(DUR / BAR)); L = np.zeros(N); R = np.zeros(N)

# sidechain from the kicks
kicks = [b * BAR + k * BEAT for b in range(bars) for k in range(4) if drums(b * BAR + k * BEAT)]
side = np.ones(N); sl = int(0.3 * SR); cv = 1 - 0.45 * np.exp(-np.arange(sl) / SR / 0.08)
for kt in kicks: i = int(kt * SR); j = min(N, i + sl); side[i:j] = np.minimum(side[i:j], cv[:j - i])

# airy pad: detuned saws per chord, low-passed, slow swell per bar
pad = np.zeros((N, 2))
for b in range(bars):
    t0 = b * BAR; n = int((BAR + 0.6) * SR); t = np.arange(n) / SR; x = np.zeros((n, 2))
    for m in CHORDS[b % 4]:
        for ch, det in ((0, -7), (1, 6)):
            f = mtof(m) * 2 ** (det / 1200); x[:, ch] += 2 * ((f * t + rng.random()) % 1) - 1
    env = np.minimum(1, t / 0.5) * np.minimum(1, np.maximum(0, (BAR + 0.6 - t) / 0.6))
    for ch in (0, 1): x[:, ch] = lp(x[:, ch], 1700) * env
    i = int(t0 * SR); j = min(N, i + n); pad[i:j] += x[:j - i]
L += pad[:, 0] * 0.0065 * side; R += pad[:, 1] * 0.0065 * side

# round sub on beats 1 and 3, 8th pickups when energy is high
sub = np.zeros(N)
for b in range(bars):
    for e in range(8):
        t0 = b * BAR + e * E8 + (SW if e % 2 else 0)
        if t0 < BEATS_IN - BAR or t0 > DUR - 2 or (EMPTY0 <= t0 < PUNCH): continue
        if e % 4 and not (e == 7 and energy(t0) > 0.9) and not (e in (2, 6) and energy(t0) > 0.6): continue
        n = int(0.42 * SR); t = np.arange(n) / SR; f = mtof(ROOTS[b % 4] + 12)
        s = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)
        add(sub, np.tanh(1.4 * s) * (1 - np.exp(-t / 0.005)) * np.exp(-t / 0.22), t0, energy(t0))
L += sub * 0.07 * side; R += sub * 0.07 * side

# felt kick
def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR; f = 46 + 70 * np.exp(-t / 0.025)
    return np.tanh(1.3 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)) + lp(rng.standard_normal(n), 1200) * np.exp(-t / 0.004) * 0.15
K = kick(); kd = np.zeros(N)
for kt in kicks: add(kd, K, kt, 0.36 * (0.8 + 0.2 * energy(kt)))
L += kd; R += kd

# brushed shaker 16ths
shl, shr = np.zeros(N), np.zeros(N)
for b in range(bars):
    for s16 in range(16):
        t0 = b * BAR + s16 * BEAT / 4 + (SW if s16 % 2 else 0)
        if not drums(t0): continue
        n = int(0.07 * SR); t = np.arange(n) / SR
        x = bp(rng.standard_normal(n), 5000, 12000) * (1 - np.exp(-t / 0.006)) * np.exp(-t / 0.02)
        g = (0.55 if s16 % 4 == 2 else 0.3 if s16 % 2 else 0.4) * energy(t0)
        add(shl if s16 % 2 else shr, x, t0, g); add(shr if s16 % 2 else shl, x, t0, g * 0.3)
L += shl * 0.05; R += shr * 0.05

# glass pluck (FM, inharmonic shimmer) motif + sonic logo
def pluck(m, dur=1.4, br=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m)
    x = np.sin(2 * np.pi * f * t + br * 1.6 * np.exp(-t / 0.12) * np.sin(2 * np.pi * 2.76 * f * t))
    x += 0.25 * np.sin(2 * np.pi * 4.1 * f * t) * np.exp(-t / 0.08)
    return x * np.exp(-t / 0.45) * (1 - np.exp(-t / 0.0015))
pl = np.zeros(N)
MOT = [73, 69, 66]                                   # C#5 A4 F#4
for i, m in enumerate(MOT): add(pl, pluck(m), TL['crashOut'] + 0.05 + i * E8, 0.9)
for i, m in enumerate(MOT): add(pl, pluck(m, br=0.7), PUNCH + 0.02 + i * E8, 0.75)   # second statement inside the screen
for i, m in enumerate(MOT + [61]): add(pl, pluck(m, 2.6 if i == 3 else 1.4), LOGO + i * E8 * (2 if i == 3 else 1), 1.0)
# light 8th arpeggio under the body (chord tones, high), drums sections only
for b in range(bars):
    for e in range(8):
        t0 = b * BAR + e * E8 + (SW if e % 2 else 0)
        if not drums(t0) or e in (0,): continue
        add(pl, pluck(CHORDS[b % 4][e % 4] + 12, 0.6, 0.5), t0, 0.16 * energy(t0))
d = int(1.5 * E8 * SR); plL, plR = pl.copy(), pl.copy()
for k in range(1, 4):
    if k % 2: plR[d * k:] += pl[:-d * k] * 0.33 ** k
    else: plL[d * k:] += pl[:-d * k] * 0.33 ** k
L += plL * 0.045; R += plR * 0.045

# air riser through the empty half bar into the punch
n = int((PUNCH - EMPTY0) * SR); t = np.arange(n) / SR; u = t / t[-1]
rs = bp(rng.standard_normal(n), 600, 9000) * u ** 2.2
add(L, rs, EMPTY0, 0.025); add(R, rs[::-1].copy()[::-1], EMPTY0, 0.025)

def reverb(x, seed, rt=2.2):
    r = np.random.default_rng(seed); n = int(rt * SR); tt = np.arange(n) / SR
    ir = lp(r.standard_normal(n), 6000) * np.exp(-tt * 6.9 / rt); ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n - 1; nf = 1 << (m - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(ir, nf), nf)[:len(x)]
L = L + reverb(L - kd, 1) * 0.22; R = R + reverb(R - kd, 2) * 0.22
fade = np.clip((DUR - T) / 2.2, 0, 1) ** 1.5 * np.clip(T / 0.05, 0, 1)
st = np.stack([L, R], 1) * fade[:, None]; st = np.tanh(st * 1.1) / 1.1
import pyloudnorm as pyln
st *= 10 ** ((-24 - pyln.Meter(SR).integrated_loudness(st)) / 20)
sf.write(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/audio/music.wav'), st.astype(np.float32), SR, subtype='PCM_24')
print(f'music {DUR:.2f}s, empty {EMPTY0:.2f}-{PUNCH:.2f}, calm {CALM:.2f}, logo {LOGO:.2f}')

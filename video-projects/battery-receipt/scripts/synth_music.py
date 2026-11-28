"""Battery Receipt: music bed. D minor, 100 BPM (8th = 0.3 s, the cut grid), dark minimal pulse.
Different from Share Shield (Eb major 112, pads + bells + claps): here a heartbeat double-kick, a sidechained
sub pulse, a clock-tick rim on 16ths, a filtered drone, and a 3-note FM-bell motif A-F-E (the 'draining' fall)
that returns at the end as the sonic logo (A-F-E-D). Arrangement is read from src/timeline.js so the
empty bar lands right before the drop (exploded battery) whatever the VO timing.
Usage: python3 scripts/synth_music.py assets/audio/music.wav"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
SR = 48000; BPM = 100; BEAT = 60 / BPM; E8 = BEAT / 2; BAR = 4 * BEAT
DUR = TL['total'] + 3.0; N = int(DUR * SR); t_all = np.arange(N) / SR
rng = np.random.default_rng(5)
SWING = 0.012                                    # light swing on off-beat 16ths/8ths


def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)


def add(buf, sig, start, gain=1.0):
    i = int(round(start * SR))
    if i >= len(buf) or i + len(sig) <= 0: return
    a = max(0, -i); i = max(0, i); j = min(len(buf), i + len(sig) - a)
    buf[i:j] += sig[a:a + j - i] * gain


# ---- arrangement (seconds), from the timeline ----
KICK_IN = TL['printStart']                       # the printer starts the heartbeat
DROP = TL['crashOut2']                           # exploded battery
EMPTY0 = DROP - BAR                              # empty bar before the drop
END_OUT = TL['rise']                             # drums out for the end card
MOTIF1 = TL['crashIn']                           # motif first statement on the receipt crash-in
LOGO = TL['endIn'] + 0.3                         # sonic logo
def drums_on(t): return KICK_IN - 1e-3 <= t < EMPTY0 or DROP - 1e-3 <= t < END_OUT
def energy(t):                                   # <= 0.7 under the voice, 1.0 at the drop
    if t < KICK_IN: return 0.45
    if t < EMPTY0: return 0.62
    if t < DROP: return 0.5
    if t < DROP + 2 * BAR: return 1.0
    if t < END_OUT: return 0.7
    return 0.5

# progression, one chord per bar: Dm - Bb - Gm - A
ROOTS = [38, 34, 31, 33]                          # D2 Bb1 G1 A1
CHORDS = [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]]
bars = int(np.ceil(DUR / BAR))
L = np.zeros(N); R = np.zeros(N)

# ---- sidechain envelope from the kicks ----
kicks = []
for b in range(bars):
    for k in (0, 2):
        t0 = b * BAR + k * BEAT
        if drums_on(t0): kicks += [(t0, 1.0), (t0 + BEAT / 4 + SWING, 0.55)]   # lub-dub
side = np.ones(N); sl = int(0.36 * SR); curve = 1 - 0.6 * np.exp(-np.arange(sl) / SR / 0.09)
for kt, _ in kicks:
    i = int(kt * SR); j = min(N, i + sl); side[i:j] = np.minimum(side[i:j], curve[:j - i])

# ---- drone: detuned saws through a slowly moving low-pass ----
drone = np.zeros(N)
for m, g in [(26, 1.0), (33, 0.6), (38, 0.5)]:
    for det in (-6, 0, 7):
        f = mtof(m) * 2 ** (det / 1200); ph = rng.uniform(0, 1)
        drone += g * (2 * ((f * t_all + ph) % 1) - 1)
drone = lp(drone, 380, 2) + 0.35 * lp(bp(drone, 300, 900), 900)
drone *= 0.5 + 0.5 * np.clip(t_all / 1.2, 0, 1)
L += drone * 0.010 * side; R += drone * 0.010 * side

# ---- sub pulse on 8ths (root, octave jumps), sidechained ----
sub = np.zeros(N)
for b in range(bars):
    r = ROOTS[b % 4]
    for e in range(8):
        t0 = b * BAR + e * E8 + (SWING if e % 2 else 0)
        if t0 >= DUR - 2.5: continue
        if EMPTY0 <= t0 < DROP and e % 2: continue          # thin out in the empty bar
        n = int(E8 * 0.92 * SR); t = np.arange(n) / SR
        f = mtof(r + (12 if e in (3, 6) else 0))
        s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
        env = (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.16)
        add(sub, np.tanh(1.6 * s) * env, t0, (1.0 if e % 2 == 0 else 0.7) * energy(t0))
L += sub * 0.085 * side; R += sub * 0.085 * side

# ---- heartbeat kick ----
def kick():
    n = int(0.42 * SR); t = np.arange(n) / SR
    f = 44 + 95 * np.exp(-t / 0.03)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    return np.tanh(s * 1.5) + lp(rng.standard_normal(n), 1800) * np.exp(-t / 0.003) * 0.25
K = kick(); kd = np.zeros(N)
for kt, g in kicks: add(kd, K, kt, g * 0.42 * (0.85 + 0.15 * energy(kt)))
L += kd; R += kd

# ---- clock-tick rim on 16ths (alternating pan, accents on the 8ths) ----
def tick(bright):
    n = int(0.05 * SR); t = np.arange(n) / SR
    x = hp(rng.standard_normal(n), 2500, 2) * np.exp(-t / 0.0016)
    x += np.sin(2 * np.pi * (1900 if bright else 1500) * t) * np.exp(-t / 0.006) * 0.5
    return x
tl = np.zeros(N); tr = np.zeros(N)
for b in range(bars):
    for s16 in range(16):
        t0 = b * BAR + s16 * BEAT / 4 + (SWING if s16 % 2 else 0)
        if t0 >= END_OUT + 2 * BAR: continue
        on = t0 >= 0.6 and (drums_on(t0) or t0 < KICK_IN or (EMPTY0 <= t0 < DROP and s16 % 4 == 0))
        if not on: continue
        g = (1.0 if s16 % 2 == 0 else 0.45) * (0.6 if t0 < KICK_IN else 1.0)
        x = tick(s16 % 4 == 0)
        add(tl if s16 % 2 else tr, x, t0, g * 0.75); add(tr if s16 % 2 else tl, x, t0, g * 0.25)
L += tl * 0.03; R += tr * 0.03

# ---- muted stabs on the 'and' of beat 2 after the drop (low-passed chord) ----
st = np.zeros(N)
for b in range(bars):
    t0 = b * BAR + 1.5 * BEAT + SWING
    if not (DROP <= t0 < END_OUT): continue
    n = int(0.5 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in CHORDS[b % 4]:
        f = mtof(m + 12); x += 2 * ((f * t) % 1) - 1
    x = lp(x, 1400) * np.exp(-t / 0.12) * (1 - np.exp(-t / 0.003))
    add(st, x, t0)
L += st * 0.022 * side; R += st * 0.022 * side

# ---- FM bell motif A4-F4-E4 (and the logo A-F-E-D) ----
def bell(m, dur=1.6, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m)
    idx = 2.2 * bright * np.exp(-t / 0.25)
    return np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * 3.5 * f * t)) * np.exp(-t / 0.55) * (1 - np.exp(-t / 0.002))
bl = np.zeros(N)
for i, m in enumerate([69, 65, 64]):
    add(bl, bell(m), MOTIF1 + i * E8, 0.9)
for i, m in enumerate([69, 65, 64, 62]):
    add(bl, bell(m, 2.6 if i == 3 else 1.6), LOGO + i * E8 * (2 if i == 3 else 1), 1.0)
# dotted-8th echo
d = int(1.5 * E8 * SR); blL, blR = bl.copy(), bl.copy()
for k in range(1, 4):
    g = 0.35 ** k
    if k % 2: blR[d * k:] += bl[:-d * k] * g
    else: blL[d * k:] += bl[:-d * k] * g
L += blL * 0.05; R += blR * 0.05

# ---- air riser through the empty bar into the drop ----
n = int(BAR * SR); t = np.arange(n) / SR
nz = rng.standard_normal(n); u = t / (BAR)
riser = bp(nz, 400, 6000) * u ** 2.5
add(L, riser, EMPTY0, 0.02); add(R, riser[::-1][::-1], EMPTY0, 0.02)

# ---- reverb (noise IR) ----
def reverb(x, seed, rt=1.8):
    r = np.random.default_rng(seed); n = int(rt * SR); tt = np.arange(n) / SR
    ir = lp(r.standard_normal(n), 5000) * np.exp(-tt * 6.9 / rt); ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n - 1; nf = 1 << (m - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(ir, nf), nf)[:len(x)]
L = L + reverb(L - kd, 1) * 0.18; R = R + reverb(R - kd, 2) * 0.18

fade = np.clip((DUR - t_all) / 2.5, 0, 1) ** 1.5
st = np.stack([L, R], 1) * fade[:, None]
st = np.tanh(st * 1.1) / 1.1
import pyloudnorm as pyln
lu = pyln.Meter(SR).integrated_loudness(st)
st *= 10 ** ((-24 - lu) / 20)
sf.write(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/audio/music.wav'), st.astype(np.float32), SR, subtype='PCM_24')
print(f'music {DUR:.2f}s, drop {DROP:.2f}s, empty bar from {EMPTY0:.2f}s, peak {20*np.log10(np.abs(st).max()):.1f} dB')

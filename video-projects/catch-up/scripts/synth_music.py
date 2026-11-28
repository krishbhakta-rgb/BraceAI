"""Catch Up music bed: A dorian, tempo chosen by src/timeline.js (cuts on the 8th grid), half-time groove.
Instruments (all synthesized, new vs share-shield's Eb-major saw pads): modal marimba, FM electric piano,
plucked upright-style bass, brushed shaker + rim click + soft kick, airy pad. Light swing (18 ms on off-8ths).
Arrangement from the timeline: intro (motif) -> groove -> empty bar before the drop (tap) -> full groove ->
fill before the climax -> motif returns as a sonic logo on the end card.  Usage: python3 synth_music.py out.wav"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
M = TL['music']; BPM = M['bpm']; BEAT = 60 / BPM; BAR = 4 * BEAT; E8 = BEAT / 2; SW = .018
SR = 48000; DUR = TL['total'] + 1.0; N = int(DUR * SR); NB = int(np.ceil(DUR / BAR))
DROPN = int(TL['tap'] // BAR); OFF = TL['tap'] - DROPN * BAR       # bar lines shifted so the drop lands on the tap
DROP = DROPN; EMPTY = DROP - 1
bar_of = lambda x: int((x - OFF) // BAR)
CLIMAX = bar_of(TL['kayakW'][0]); ENDB = bar_of(TL['endCrash'])
rng = np.random.default_rng(7)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
L = np.zeros(N); R = np.zeros(N)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def add(sig, t, pan=.5, g=1.):
    i = int(max(0, t) * SR); j = min(N, i + len(sig))
    if i >= N: return
    L[i:j] += sig[:j - i] * g * np.cos(pan * np.pi / 2) * 1.414; R[i:j] += sig[:j - i] * g * np.sin(pan * np.pi / 2) * 1.414
def tt(d): return np.arange(int(d * SR)) / SR
def e8t(bar, k): return OFF + bar * BAR + k * E8 + (SW if k % 2 else 0)

# chords per bar (A dorian): Am9 - D9 - Fmaj7 - E7sus4
CH = [[57, 60, 64, 67, 71], [50, 57, 60, 64, 66], [53, 57, 60, 64, 67], [52, 57, 59, 62, 64]]
ROOT_ = [45, 38, 41, 40]

def marimba(f, d=.9, vel=1.):
    t = tt(d); s = np.zeros_like(t)
    for k, (r, a, dec) in enumerate([(1, 1, .45), (3.93, .35, .08), (9.5, .12, .03)]):
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / dec)
    s += rng.standard_normal(len(t)) * np.exp(-t / .002) * .05
    return s * vel * (1 - np.exp(-t / .0015))
def ep(f, d=1.6, vel=1.):          # FM electric piano
    t = tt(d); mod = np.sin(2 * np.pi * f * t) * 1.6 * np.exp(-t / .35)
    s = np.sin(2 * np.pi * f * t + mod) * np.exp(-t / .9) + .3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .2)
    return s * vel * (1 - np.exp(-t / .004)) * np.clip((d - t) / .2, 0, 1)
def bass(f, d, vel=1.):
    t = tt(d); s = np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t / .15) + .12 * np.sin(6 * np.pi * f * t) * np.exp(-t / .07)
    return lp(s * np.exp(-t / .5) * (1 - np.exp(-t / .006)) * np.clip((d - t) / .04, 0, 1), 900) * vel
def kick():
    t = tt(.35); f = 46 + 70 * np.exp(-t / .03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .14)
def shaker(v=1.):
    t = tt(.09); n = hp(rng.standard_normal(len(t)), 5000)
    return n * np.exp(-((t - .02) / .018) ** 2) * v
def rim():
    t = tt(.08); return (np.sin(2 * np.pi * 1700 * t) * .6 + hp(rng.standard_normal(len(t)), 2000) * .5) * np.exp(-t / .012)
def pad(notes, d):
    t = tt(d); s = np.zeros_like(t)
    for m in notes:
        for det in (-5, 5): s += np.sin(2 * np.pi * mtof(m + 12) * 2 ** (det / 1200) * t + rng.uniform(0, 6))
    env = np.clip(t / .6, 0, 1) * np.clip((d - t) / .8, 0, 1)
    return lp(s * env, 2400)

KICKS = []
for b in range(-1, NB):
    c = b % 4; ch = CH[c]
    empty = b == EMPTY; tail = b > ENDB
    groove = 1 <= b < EMPTY or DROP <= b <= ENDB
    full = DROP <= b <= ENDB
    # pad always (quiet), cut in the empty bar
    if not empty: add(pad(ch[1:4], BAR + .9), max(0, OFF + b * BAR), .5, .05 if not tail else .07)
    # EP chords: on 1 and the "and" of 2
    if (groove or b == 0) and not empty:
        for k, v in ((0, 1), (3, .65)) if full else ((0, .8),):
            for j, m in enumerate(ch[1:]): add(ep(mtof(m), 1.4, v), e8t(b, k) + j * .006, .3 + .1 * j, .055)
    # bass
    if groove:
        for k, off, ln, v in ((0, 0, 3, 1), (3, 0, 1, .6), (4, 7, 2, .8), (6, 12, 1, .5), (7, 10, 1, .45)):
            add(bass(mtof(ROOT_[c] + off), ln * E8 * .95, v), e8t(b, k), .5, .22)
    # drums (half-time: kick 1, rim 3, shaker 8ths)
    if groove and b >= 1:
        for k in ((0, 5) if full else (0,)): add(kick(), e8t(b, k), .5, .5); KICKS.append(e8t(b, k))
        add(rim(), e8t(b, 4), .58, .12)
        for k in range(8): add(shaker(.9 if k % 2 else .55), e8t(b, k), .62, .05 if full else .035)
    # marimba: motif A-C-E (intro + sonic logo), arpeggio in the full groove
    if b == -1: continue
    if b == 0 or b == ENDB + 1:
        for k, m in enumerate([69, 72, 76] + ([81] if b > 0 else [])): add(marimba(mtof(m), 1.4), e8t(b, [0, 1, 2, 4][k]), .4 + .1 * k, .3)
    elif full and not empty:
        for k, j in enumerate([0, 2, 3, 2, 4, 3, 2, 1]):
            if k in (1, 5) and b % 2: continue
            add(marimba(mtof(ch[j] + 12), .7, .8 if k % 2 == 0 else .55), e8t(b, k), .25 + .07 * k, .14)
    # fill on the last beat before the climax bar
    if b == CLIMAX - 1:
        for k in range(4): add(rim(), OFF + b * BAR + 3 * BEAT + k * BEAT / 4, .4 + .1 * k, .09 + .03 * k)
# the motif also lands on the drop (first beat after the empty bar)
for k, m in enumerate([69, 72, 76]): add(marimba(mtof(m), 1.2), OFF + DROP * BAR + k * E8, .5, .25)

# sidechain-ish pump on kicks (gentle)
side = np.ones(N); n = int(.3 * SR); cur = 1 - .3 * np.exp(-np.arange(n) / SR / .09)
for k in KICKS:
    i = int(k * SR); j = min(N, i + n); side[i:j] = np.minimum(side[i:j], cur[:j - i])
st = np.stack([L * side, R * side], 1)
# small room
def rev(x, seed):
    r = np.random.default_rng(seed); t = tt(1.6); ir = lp(r.standard_normal(len(t)), 5000) * np.exp(-t * 6.9 / 1.6); ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + len(ir); nf = 1 << (m - 1).bit_length(); return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(ir, nf), nf)[:len(x)]
st[:, 0] += rev(st[:, 0], 1) * .18; st[:, 1] += rev(st[:, 1], 2) * .18
t = np.arange(N) / SR
st *= (np.clip(t / .05, 0, 1) * np.clip((DUR - t) / 2.5, 0, 1) ** 1.4)[:, None]
st = np.tanh(st * 1.3) / 1.3
import pyloudnorm as pyln
st *= 10 ** ((-24 - pyln.Meter(SR).integrated_loudness(st)) / 20)
sf.write(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/audio/music.wav'), st.astype(np.float32), SR, subtype='PCM_16')
print(f'music {BPM} BPM, offset {OFF:.3f}s, bar {BAR:.3f}s, drop bar {DROP}, empty bar {EMPTY}, climax bar {CLIMAX}, end bar {ENDB}')

"""iPhone 20 Concept: VO (assets/audio/vo/L*.wav) + music bed + SFX -> assets/audio/mix_raw.wav.
All cue times come from src/timeline.js. Missing VO files are skipped (the film can be built before the voice lands).
Loudness (-14 LUFS / -1.5 dBTP) is done by build.sh with two-pass loudnorm."""
import json, os, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', 'audio', *p)
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
SR = 48000; TOT = TL['total']; N = int(TOT * SR); tt = np.arange(N) / SR
def load(p):
    x, sr = sf.read(p, always_2d=True)
    if sr != SR: x = resample_poly(x, SR, sr, axis=0)
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)
out = np.zeros((N, 2)); SFX = {k[:-4]: load(A('sfx', k)) for k in os.listdir(A('sfx')) if k.endswith('.wav')}
duck = np.ones(N); cues = []
def cue(name, t, db, peak=False, dk=0.0):
    """place SFX at t (its start, or its loudest point if peak); dk = dB the bed ducks at the hit"""
    global duck
    x = SFX[name] * 10 ** (db / 20); pk = np.argmax(np.abs(x).sum(1)) / SR; t0 = t - pk if peak else t
    i = int(max(0, t0) * SR); j = min(N, i + len(x))
    if i < N: out[i:j] += x[max(0, -int(t0 * SR)):][: j - i]
    if dk: duck *= 1 - (1 - 10 ** (-dk / 20)) * np.exp(-((tt - (t0 + pk)) / 0.2) ** 2)
    cues.append((round(t, 2), name))

# ---- SFX (15 cues; ≤ 1 impact = seal, ≤ 1 chime; repeats alternate variants with falling level) ----
cue('shimmer', 0.02, -9)
cue('whoosh_out', TL['crashOut'] + TL['CR'] * 0.3, -6, peak=True, dk=3)
cue('whoosh_in', TL['crashIn'] + TL['CI'] * 0.6, -7, peak=True, dk=3)
cue('glide', TL['ramp'], -11)
cue('whoosh_in_b', TL['punchTop'] + TL['PT'] * 0.55, -11, peak=True)
cue('tick', TL['ring'], -12)
cue('haptic_a', TL['press'][1], -6, peak=True)
cue('haptic_b', TL['press'][2], -10, peak=True)                       # press 1 stays silent (during the orbit)
cue('whip_a', TL['whip1'] + TL['WH'] * 0.5, -5, peak=True, dk=3)
cue('metal', TL['c2'], -13)
cue('seal', TL['close'] + 0.14, -4, peak=True, dk=6)
cue('whip_b', TL['whip2'] + TL['WH2'] * 0.5, -8, peak=True, dk=3)
cue('riser', TL['punch'] + TL['PU'] - 0.9, -9)
cue('chime', TL['inside'] - 0.02, -10, dk=4)
cue('air_out', TL['pullOut'] + 0.05, -11)

bed = load(A('music.wav')); bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.clip(tt / 0.05, 0, 1) * np.clip((TOT - tt) / 1.4, 0, 1) ** 1.3
voc = np.zeros(N); vo = np.zeros((N, 2)); have = 0
for L in TL['vo']:
    p = A('vo', L['id'] + '.wav')
    if not os.path.exists(p): continue
    have += 1; x = load(p); i = int(L['start'] * SR); j = min(N, i + len(x)); vo[i:j] += x[: j - i]
    a, b = int((L['start'] - 0.1) * SR), int((L['start'] + L['duration'] + 0.25) * SR); voc[max(0, a):min(N, b)] = 1
idx = np.where(voc > 0)[0]
for k in range(len(idx) - 1):
    if 1 < idx[k + 1] - idx[k] < int(2.0 * SR): voc[idx[k]:idx[k + 1]] = 1    # no swell in gaps < 2 s
kk = int(0.15 * SR); voc = np.convolve(voc, np.ones(kk) / kk, 'same')
bedm = bed * (env * duck * (1 - (1 - 10 ** (-9.5 / 20)) * voc))[:, None]
band = sosfilt(butter(2, [1500, 3200], 'band', fs=SR, output='sos'), bedm, axis=0)
bedm = bedm - band * (1 - 10 ** (-5 / 20)) * voc[:, None]
out += bedm * 10 ** (1 / 20) + vo * 10 ** (2 / 20)
ceil = 10 ** (-2 / 20); out = np.tanh(out / ceil) * ceil
sf.write(A('mix_raw.wav'), out.astype(np.float32), SR, subtype='FLOAT')
print(f'mix_raw.wav {TOT}s, VO files {have}/{len(TL["vo"])}, {len(cues)} SFX cues:', cues)

"""Battery Receipt: VO (assets/audio/vo/L*.wav) + music bed + SFX -> assets/audio/mix_raw.wav.
All cue times come from src/timeline.js (single source of truth, which reads src/vo_data.js).
Missing VO files are skipped (their estimated slots stay silent) so the film can be built before the
cloned voice arrives; run scripts/vo_sync.py first (build.sh does) and everything re-times.
Loudness to -14 LUFS / -1.5 dBTP is done by build.sh (two-pass loudnorm)."""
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


out = np.zeros((N, 2))
SFX = {k[:-4]: load(A('sfx', k)) for k in os.listdir(A('sfx')) if k.endswith('.wav')}
duck = np.ones(N); cues = []


def cue(name, t, db, peak=False, dk=0.0):
    """place SFX `name` at t (its start, or its loudest point if peak); dk = dB of bed duck at the hit"""
    global duck
    x = SFX[name] * 10 ** (db / 20); pk = np.argmax(np.abs(x).sum(1)) / SR
    t0 = t - pk if peak else t
    i = int(max(0, t0) * SR); j = min(N, i + len(x))
    if i < N: out[i:j] += x[max(0, -int(t0 * SR)):][: j - i]
    if dk: duck *= 1 - (1 - 10 ** (-dk / 20)) * np.exp(-((tt - (t0 + pk)) / 0.2) ** 2)
    cues.append((round(t, 2), name))


# ---- SFX (14 cues; repeats alternate variants with falling level) ----
cue('buzz', 0.0, -4)
cue('whoosh_b', TL['crashOut'] + TL['CR'] * 0.45, -6, peak=True, dk=3)          # crash out
cue('printer', TL['printStart'], -9)
cue('cut', TL['printEnd'] - 0.02, -8)
cue('whoosh_a', TL['crashIn'] + TL['CI'] * 0.5, -6, peak=True, dk=3)             # crash in
cue('slide', TL['ramp1'] + TL['RAMP'] * 0.5, -10, peak=True)                     # ramp 1
cue('slide', TL['ramp2'] + TL['RAMP'] * 0.5, -14, peak=True)                     # ramp 2 (quieter)
cue('whoosh_b', TL['crashOut2'] + TL['CO2'] * 0.45, -8, peak=True)               # crash out 2
cue('latch', TL['explode'], -3, peak=True, dk=6)                                 # the one impact
cue('clicks', TL['explode'] + 0.35, -12)
cue('whip', TL['whip'] + TL['WH'] * 0.5, -5, peak=True, dk=3)
cue('switch', TL['tap'] + 0.18, -5, peak=True)
cue('chime', TL['plus'], -9, dk=4)                                               # the one chime
cue('whoosh_a', TL['rise'] + 0.3, -13, peak=True)

# ---- music bed ----
bed = load(A('music.wav'))
bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.clip(tt / 0.08, 0, 1) * np.clip((TOT - tt) / 1.6, 0, 1) ** 1.3

# ---- voice ----
voc = np.zeros(N); vo = np.zeros((N, 2)); have = 0
for L in TL['vo']:
    p = A('vo', L['id'] + '.wav')
    if not os.path.exists(p): continue
    have += 1; x = load(p)
    i = int(L['start'] * SR); j = min(N, i + len(x)); vo[i:j] += x[: j - i]
    a, b = int((L['start'] - 0.1) * SR), int((L['start'] + L['duration'] + 0.25) * SR); voc[max(0, a):min(N, b)] = 1
# don't swell the bed back in gaps shorter than ~2 s
gap = int(2.0 * SR); idx = np.where(voc > 0)[0]
if len(idx):
    for k in range(len(idx) - 1):
        if 1 < idx[k + 1] - idx[k] < gap: voc[idx[k]:idx[k + 1]] = 1
kk = int(0.15 * SR); voc = np.convolve(voc, np.ones(kk) / kk, 'same')
gain = env * duck * (1 - (1 - 10 ** (-9.5 / 20)) * voc)
bedm = bed * gain[:, None]
# ~5 dB dip around 2.2 kHz under the words (band split, attenuate the band by voc)
band = sosfilt(butter(2, [1500, 3200], 'band', fs=SR, output='sos'), bedm, axis=0)
bedm = bedm - band * (1 - 10 ** (-5 / 20)) * voc[:, None]
out += bedm * 10 ** (2 / 20)
out += vo * 10 ** (2 / 20)
ceil = 10 ** (-2 / 20); out = np.tanh(out / ceil) * ceil
sf.write(A('mix_raw.wav'), out.astype(np.float32), SR, subtype='FLOAT')
json.dump({'total': TOT, 'lines': [{k: L[k] for k in ('id', 'start', 'duration', 'text', 'words', 'src')} for L in TL['vo']]},
          open(A('timing_final.json'), 'w'), indent=1, ensure_ascii=False)
print(f'mix_raw.wav {TOT}s, VO files {have}/{len(TL["vo"])}, {len(cues)} SFX cues:', cues)

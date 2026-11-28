"""Share Shield: voiceover (assets/audio/vo/L*.wav) + music bed + SFX mix. Cue times are read from src/timeline.js (single source of truth).
Writes assets/audio/mix_raw.wav and assets/audio/timing_final.json (for qa_watch.sh).
Loudness to -14 LUFS / -1.5 dBTP is done by build.sh (ffmpeg loudnorm, 2 pass)."""
import json, subprocess, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', 'audio', *p)
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
SR = 48000; TOT = TL['total']; N = int(TOT * SR)

def load(p):
    x, sr = sf.read(p, always_2d=True); assert sr == SR, p
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)

def onset(x, lo_hz=120):
    """first strong low-band onset (the bed's first kick)"""
    lo = sosfilt(butter(4, lo_hz, 'low', fs=SR, output='sos'), x.mean(1))
    w = int(.025 * SR); e = np.array([np.sqrt((lo[i*w:(i+1)*w]**2).mean()) for i in range(len(lo)//w)])
    db = 20 * np.log10(e + 1e-9)
    # the bed's kick enters ~3.2 s (per the music brief): take the strongest low-band jump in 2.6-3.8 s
    i0, i1 = int(2.6 * SR / w), int(3.8 * SR / w)
    k = i0 + int(np.argmax(db[i0:i1] - db[i0-2:i1-2]))
    return k * w / SR

out = np.zeros((N, 2)); tt = np.arange(N) / SR
# ---- voiceover: placements come from src/timeline.js; guard that word data matches vo/timing.json ----
VT = {L['id']: L for L in json.load(open(A('vo', 'timing.json')))['lines']}
for L in TL['vo']:
    v = VT[L['id']]
    assert abs(v['duration'] - L['duration']) < .01 and all(abs(a['start'] - b['start']) < .01 for a, b in zip(v['words'], L['words'])), L['id']

# ---- music bed: shift so its first kick lands on the first flight (TL.pf1) ----
bed = load(A('music.wav'))
k0 = onset(bed[:int(8 * SR)]); off = TL['pf1'] - k0
print(f'bed first kick {k0:.2f}s -> offset {off:+.2f}s')
if off >= 0: bed = np.pad(bed, ((int(off*SR), 0), (0, 0)))
else: bed = bed[int(-off*SR):]
bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.clip(tt / 0.15, 0, 1) * np.clip((TOT - tt) / 2.0, 0, 1) ** 1.3

SFX = {k: load(A('sfx', k + '.wav')) for k in ['chime', 'click', 'stack', 'toggle', 'impact', 'paper', 'pop', 'riser', 'swell', 'tick', 'whoosh']}
duck = np.ones(N)
def cue(name, t, db, peak=False, dk=True):
    x = SFX[name] * 10 ** (db / 20)
    pk = np.argmax(np.abs(x).sum(1)) / SR
    if peak: t -= pk                       # align the loudest point of the sample to t
    i = int(max(0, t) * SR); j = min(N, i + len(x))
    if i < N: out[i:j] += x[: j - i]
    if dk:                                 # brief duck: -5 dB, 0.18 s gaussian, centred on the sample's peak
        global duck
        duck *= 1 - (1 - 10 ** (-5 / 20)) * np.exp(-((tt - (t + (0 if peak else pk))) / 0.18) ** 2)

FL = TL['FL']; TR = TL['TR']; PFD = TL['PFD']
# flights: whoosh peak-aligned to each flight midpoint
for t in [FL[k] + TR / 2 for k in range(1, len(FL))] + [TL['pf1'] + PFD / 2, TL['pf2'] + PFD / 2]:
    cue('whoosh', t, -1, peak=True)
cue('whoosh', (TL['pull0'] + TL['pull1']) / 2, -9, peak=True, dk=False)   # soft air on the pull-back
# notification chimes (frame-0 banner at 0.0), returns after the call a little softer
cue('chime', 0.0, -2)
cue('chime', TL['b2'], -4); cue('chime', TL['b3'], -4)
for k, t in enumerate(TL['back']): cue('chime', t, -6 - 2 * k)
# hook type lands
cue('impact', TL['hookText'], -9)
for t in TL['every']: cue('tick', t, -4); cue('impact', t, -16, dk=False)
cue('pop', TL['intro'] + .45, -12); cue('impact', TL['title'], -12)
# turn on
cue('click', TL['click'], -1)
cue('paper', TL['sheet'], -12, dk=False)
for t in TL['tog']: cue('toggle', t, -3)
# magic
for k, t in enumerate(TL['fly']): cue('whoosh', t + TL['FLYD'] * .5, -14, peak=True, dk=False)
cue('pop', TL['fly'][2] + TL['FLYD'], -3)                 # "3 held"
cue('stack', TL['tidied'], -2, peak=True)
for k in range(3): cue('tick', TL['blur'] + .12 * k + .15, -10, dk=False)
# after
cue('pop', TL['pop'], -9)
cue('click', TL['restore'], -2)
cue('stack', TL['scatter'] + .4, -8, peak=True, dk=False)
# end card
cue('riser', TL['endcard'] - 1.6, -13, dk=False)
cue('swell', TL['endcard'] + .1, -4)

voc = np.zeros(N)
for L in TL['vo']:
    i, j = int((L['start'] - .12) * SR), int((L['start'] + L['duration'] + .25) * SR); voc[max(0, i):min(N, j)] = 1
kk = int(.15 * SR); voc = np.convolve(voc, np.ones(kk) / kk, 'same')
env *= 1 - (1 - 10 ** (-9 / 20)) * voc              # music -9 dB under the voice (smoothed)
out += bed * (env * duck)[:, None] * 10 ** (3 / 20)
for L in TL['vo']:                                   # voice on top, +4 dB
    x = load(A('vo', L['id'] + '.wav')) * 10 ** (1 / 20)
    i = int(L['start'] * SR); j = min(N, i + len(x)); out[i:j] += x[: j - i]
ceil = 10 ** (-2 / 20)
out = np.tanh(out / ceil) * ceil
sf.write(A('mix_raw.wav'), out.astype(np.float32), SR, subtype='FLOAT')
json.dump({'total': TOT, 'lines': [{'id': L['id'], 'start': L['start'], 'duration': L['duration'], 'text': L['text'], 'words': L['words']} for L in TL['vo']]},
          open(A('timing_final.json'), 'w'), indent=1, ensure_ascii=False)
print('mix_raw.wav', TOT, 's')

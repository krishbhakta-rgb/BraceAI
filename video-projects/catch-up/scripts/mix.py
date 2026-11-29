"""Catch Up mix: VO (assets/audio/vo/L*.wav, cloned voice; missing lines are left silent but keep their estimated
slot so the picture is already timed) + music bed + SFX. All cue times come from src/timeline.js.
Writes assets/audio/mix_raw.wav and assets/audio/timing_final.json. Loudness (-14 LUFS / -1.5 dBTP) in build.sh."""
import json, os, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', 'audio', *p)
subprocess.run(['python3', os.path.join(ROOT, 'scripts/sync_vo.py')], check=True)
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
SR = 48000; TOT = TL['total']; N = int(TOT * SR); tt = np.arange(N) / SR; D = TL['D']

def load(p):
    x, sr = sf.read(p, always_2d=True)
    if sr != SR: x = resample_poly(x, SR, sr, axis=0)
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)

out = np.zeros((N, 2)); duck = np.ones(N)
SFX = {k: load(A('sfx', k + '.wav')) for k in ['whoosh_a', 'whoosh_b', 'tick_a', 'tick_b', 'tap', 'drain', 'chime', 'slide', 'knock']}
cues = []
def cue(name, t, db, peak=False, dk=0):
    x = SFX[name] * 10 ** (db / 20); pk = np.argmax(np.abs(x).sum(1)) / SR
    if peak: t -= pk
    i = int(max(0, t) * SR); j = min(N, i + len(x))
    if i < N: out[i:j] += x[:j - i]
    if dk: global duck; duck *= 1 - (1 - 10 ** (-dk / 20)) * np.exp(-((tt - (t + pk)) / .2) ** 2)
    cues.append((round(t, 3), name))

# camera moves: whoosh peaks on each fast move's fastest frame (alternate variants, falling level)
cue('whoosh_a', TL['whipUp'] + .1, -3, peak=True, dk=3)
cue('whoosh_b', TL['crashOut'] + .08, -6, peak=True, dk=3)
cue('whoosh_a', TL['crashIn'] + .08, -8, peak=True, dk=3)
cue('whoosh_b', TL['endCrash'] + .1, -10, peak=True, dk=3)
# burst: plastic ticks as each bubble brakes into frame (alternating, falling)
for k, t in enumerate(TL['stops'][1:] + [TL['mention']]): cue(['tick_a', 'tick_b'][k % 2], t, -8 - 2 * k)
# tap, drain, chime
cue('tap', TL['tap'], -4, dk=3)
cue('drain', TL['collapse'], -5, dk=4)
cue('chime', TL['cardIn'] + .1, -9)
for k in (0, 2): cue('slide', TL['hl'][k], -12 - 2 * k)
cue('tap', TL['chipTap'], -8)
cue('slide', TL['cta'] + 2.0, -15)          # slabs dock back into the phone
# the one impact: hollow kayak knock on "kayaks"
cue('knock', TL['kayakW'][5], -3, dk=6)

# music bed
bed = load(A('music.wav')); bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))
voc = np.zeros(N); vo_tracks = []
for L in TL['vo']:
    p = A('vo', L['id'] + '.wav')
    i, j = int((L['start'] - .12) * SR), int((L['start'] + L['duration'] + .25) * SR); voc[max(0, i):min(N, j)] = 1
    if os.path.exists(p): vo_tracks.append((L, load(p)))
k = int(.18 * SR); voc = np.convolve(voc, np.ones(k) / k, 'same')
# bed: -9.5 dB under voice + ~5 dB dip at 2.2 kHz (band split), per-hit ducks
band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
mid = band(bed, 1500, 3200)
g = 1 - (1 - 10 ** (-9.5 / 20)) * voc; gm = 1 - (1 - 10 ** (-5 / 20)) * voc
bedm = (bed - mid) * g[:, None] + mid * (g * gm)[:, None]
env = np.clip(tt / .05, 0, 1) * np.clip((TOT - tt) / 1.8, 0, 1) ** 1.3
out += bedm * (env * duck)[:, None] * 10 ** (5 / 20)
for L, x in vo_tracks:
    i = int(L['start'] * SR); j = min(N, i + len(x)); out[i:j] += x[:j - i] * 10 ** (3 / 20)
ceil = 10 ** (-1.5 / 20); out = np.tanh(out / ceil) * ceil
sf.write(A('mix_raw.wav'), out.astype(np.float32), SR, subtype='FLOAT')
json.dump({'total': TOT, 'lines': [{k: L[k] for k in ('id', 'start', 'duration', 'text', 'src', 'words')} for L in TL['vo']], 'sfx': cues},
          open(A('timing_final.json'), 'w'), indent=1, ensure_ascii=False)
print(f"mix_raw.wav {TOT}s, {len(cues)} sfx cues, VO files present: {len(vo_tracks)}/{len(TL['vo'])}")

"""Music bed + SFX mix, cue times read from src/timeline.js (single source of truth).
Writes assets/audio/mix_raw.wav and assets/audio/timing_final.json (for qa_watch.sh).
Loudness to -14 LUFS / -1 dBTP is done by build.sh (ffmpeg loudnorm, 2 pass)."""
import json, subprocess, os, numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', 'audio', *p)
TL = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ROOT}/src/timeline.js')))"]))
SR = 48000; TOT = TL['total']; N = int(TOT * SR)

def load(p):
    x, sr = sf.read(p, always_2d=True); assert sr == SR, p
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)

out = np.zeros((N, 2))
# music: skip the first 1.2 s of the bed so its kick (bar 2) enters on the first flight (3.4 s)
bed = load(A('music.wav'))[int(1.2 * SR):]
bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))  # zero-pad fallback
env = np.ones(N); tt = np.arange(N) / SR
env *= np.clip(tt / 0.25, 0, 1)                    # tiny fade-in
env *= np.clip((TOT - tt) / 2.2, 0, 1) ** 1.3       # tail
# sidechain-style ducks under the key SFX cues (T6a)
duck = np.ones(N)
for c in [f + 0.4 for f in TL['FL'][1:6]] + [TL['rowIn'], TL['lift'] + 0.1, TL['chip1'], TL['chip2'], TL['chip3'], TL['who']]:
    duck *= 1 - 0.45 * np.exp(-((tt - c) / 0.18) ** 2)
env *= duck
# bed breakdown -7 dB from why1-0.3 to endcard, 0.3 s linear ramps (T6e)
a, b, r = TL['why1'] - 0.3, TL['endcard'], 0.3
w = np.clip(np.minimum((tt - (a - r)) / r, ((b + r) - tt) / r), 0, 1)
env *= 1 + (10 ** (-7 / 20) - 1) * w
out += bed * env[:, None] * 10 ** (4 / 20)

SFX = {k: load(A('sfx', k + '.wav')) for k in ['impact', 'paper', 'pop', 'riser', 'swell', 'tick', 'whoosh']}
def cue(name, t, db, peak=0.0):
    x = SFX[name] * 10 ** (db / 20)
    if peak:  # align the loudest point of the sample to t
        t -= np.argmax(np.abs(x).sum(1)) / SR
    i = int(max(0, t) * SR); j = min(N, i + len(x))
    if i < N: out[i:j] += x[: j - i]

cue('impact', 0.0, -8)
cue('tick', TL['tickDrop'], -3)
cue('pop', TL['tickDrop'] + 0.05, -12)
cue('impact', TL['who'], -10)
cue('tick', TL['who'], -6)
for k in range(5):  # five '?' marks on the guess wall
    cue('pop', TL['wall'] + .5 + k * .3, -15)
for k in range(1, len(TL['FL'])):
    cue('whoosh', TL['FL'][k] + 0.4, 2, peak=1)
cue('tick', TL['tabs'], -10)
cue('pop', TL['rowIn'], -5)
cue('paper', TL['lift'] + 0.1, -1)
for c in ('chip1', 'chip2', 'chip3'):
    cue('tick', TL[c], -2)
    cue('pop', TL[c], -6)  # body under the tick so the chip reads over the bed
cue('pop', TL['recap'] + 0.1, -9)
cue('riser', TL['endcard'] - 1.5, -14)
cue('swell', TL['endcard'] + 0.1, -9)

# true-peak-ish safety: soft knee then hard ceiling at -2 dBFS (loudnorm sets final level)
ceil = 10 ** (-2 / 20)
out = np.tanh(out / ceil) * ceil
sf.write(A('mix_raw.wav'), out.astype(np.float32), SR, subtype='FLOAT')
json.dump({'total': TOT, 'lines': [{'start': L['start'], 'duration': L['end'] - L['start'], 'text': L['text'], 'words': []} for L in TL['lines']]},
          open(A('timing_final.json'), 'w'), indent=1)
print('mix_raw.wav', TOT, 's')

"""v3: voiceover-led timeline. Places VO lines (assets/audio/vo/L*.wav) with natural breaths,
writes assets/audio/timing_final.json (absolute line starts + word times) for the page,
then mixes music bed + SFX + VO into assets/audio/mix_raw.wav (build.sh loudnorms it).
If a VO file is missing, its duration is estimated (so visuals can be built before casting ends)."""
import json, os, re, numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', 'audio', *p)
SR = 48000

LINES = {
 'L1': 'Someone just unfollowed you.', 'L2': 'Who?',
 'L3': "X won't tell you. So you scroll, and you guess.", 'L4': 'What if X just told you?',
 'L5': 'Introducing Unfollow Alerts.', 'L6': "The second someone leaves, you'll know.",
 'L7': 'Who it was. How long they followed you. And the post they left right after.',
 'L8': 'Plus a weekly recap of who came, and who went.',
 'L9': 'Not to chase anyone. To learn what actually lands.', 'L10': 'Unfollow Alerts. Would you turn it on?'}
ORDER = list(LINES)
# silence BEFORE each line (s). Scene changes need >= 1.0 s for the 0.8 s camera flight.
GAP = {'L1': 0.85, 'L2': 0.20, 'L3': 1.05, 'L4': 1.05, 'L5': 0.40, 'L6': 1.15, 'L7': 0.75,
       'L8': 1.15, 'L9': 1.15, 'L10': 1.25}
TAIL = 2.8
NO_VO = True   # user cut the voice: keep VO-derived timing (captions/word reveals), mute the voice

vt = {}
if os.path.exists(A('vo', 'timing.json')):
    for L in json.load(open(A('vo', 'timing.json')))['lines']: vt[L['id']] = L

def load(p):
    x, sr = sf.read(p, always_2d=True)
    if sr != SR:
        import librosa
        x = np.stack([librosa.resample(x[:, c], orig_sr=sr, target_sr=SR) for c in range(x.shape[1])], 1)
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)

lines, vo, t = [], {}, 0.0
for k in ORDER:
    t += GAP[k]
    f = A('vo', k + '.wav')
    if os.path.exists(f):
        vo[k] = load(f); dur = len(vo[k]) / SR
        words = vt.get(k, {}).get('words') or []
    else:
        words = []; dur = None
    toks = LINES[k].split()
    if not words:  # estimate: 0.17 s + 0.055 s/char per word, +0.28 s at , and . ?
        tt = 0.0
        for w in toks:
            d = 0.17 + 0.055 * len(re.sub(r'\W', '', w)); words.append({'w': w, 'start': round(tt, 3), 'end': round(tt + d, 3)})
            tt += d + (0.28 if w[-1] in '.?!,' else 0.02)
        dur = dur or tt
    lines.append({'id': k, 'start': round(t, 3), 'duration': round(dur, 3), 'text': LINES[k], 'words': words})
    t += dur
TOT = round(t + TAIL, 3)
json.dump({'total': TOT, 'lines': lines}, open(A('timing_final.json'), 'w'), indent=1)
LS = {L['id']: L['start'] for L in lines}
def W(k, i): L = next(x for x in lines if x['id'] == k); return L['start'] + L['words'][min(i, len(L['words']) - 1)]['start']
FL = [LS[k] - 0.80 for k in ('L3', 'L4', 'L6', 'L8', 'L9', 'L10')]

N = int(TOT * SR); tt = np.arange(N) / SR
out = np.zeros((N, 2))
# ---- music bed (C minor, 104 BPM); groove (bar 2) enters on the first flight ----
bed = load(A('music.wav'))
off = max(0.0, 2 * 60 / 104 * 4 - FL[0])
bed = bed[int(off * SR):]
bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.clip(tt / 0.25, 0, 1) * np.clip((TOT - tt) / 2.4, 0, 1) ** 1.3
# duck under the voice (-9 dB, smoothed) and briefly under flight whooshes
voc = np.zeros(N)
for L in lines:
    a, b = int((L['start'] - 0.12) * SR), int((L['start'] + L['duration'] + 0.3) * SR); voc[max(0, a):min(N, b)] = 1
k = int(0.12 * SR); voc = np.convolve(voc, np.ones(k) / k, 'same')
if not NO_VO: env *= 1 - (1 - 10 ** (-9 / 20)) * voc
for c in FL: env *= 1 - 0.5 * np.exp(-((tt - c - 0.4) / 0.18) ** 2)
out += bed * env[:, None] * 10 ** (2 / 20)

SFX = {k: load(A('sfx', k + '.wav')) for k in ['impact', 'paper', 'pop', 'riser', 'swell', 'tick', 'whoosh']}
def cue(name, t, db, peak=False):
    x = SFX[name] * 10 ** (db / 20)
    if peak: t -= np.argmax(np.abs(x).sum(1)) / SR
    i = int(max(0, t) * SR); j = min(N, i + len(x))
    if i < N: out[i:j] += x[: j - i]
cue('impact', 0.0, -10)
cue('tick', 0.35, -4); cue('pop', 0.40, -12)
cue('impact', LS['L2'], -12)
for c in FL: cue('whoosh', c + 0.4, -2, peak=True)
cue('pop', W('L6', 3), -7)                 # row slides in on "leaves"
cue('paper', LS['L7'] - 0.55, -4)          # card lifts out of the phone
for i in (0, 3, 9): cue('tick', W('L7', i), -6)
cue('pop', LS['L8'] + 0.3, -8)
cue('riser', LS['L10'] - 1.6, -16)
cue('swell', LS['L10'] - 0.1, -6)

# ---- voice on top ----
for L in lines:
    if L['id'] in vo and not NO_VO:
        x = vo[L['id']] * 10 ** (4 / 20); i = int(L['start'] * SR); j = min(N, i + len(x)); out[i:j] += x[: j - i]

ceil = 10 ** (-2 / 20)
out = np.tanh(out / ceil) * ceil
sf.write(A('mix_raw.wav'), out.astype(np.float32), SR, subtype='FLOAT')
print('total', TOT, 'vo lines', len(vo), 'FL', [round(x, 2) for x in FL])

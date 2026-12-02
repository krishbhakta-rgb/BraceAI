"""iPhone 20 Concept: tighten the cloned VO pace. The picked takes read at ~2.1 words/s with up to 0.8 s pauses,
which pushed the film to 37 s. For each line: pauses between words longer than MAXGAP are cut to MAXGAP (cut at the
middle of the silence, 10 ms crossfade), then the line is sped up by TEMPO with ffmpeg atempo (pitch kept), and the
word times in timing.json are remapped. Originals are kept in work/vo_orig/ (re-runs always start from them).
Usage: python3 scripts/vo_tighten.py"""
import json, os, shutil, subprocess, numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO, ORIG = os.path.join(ROOT, 'assets/audio/vo'), os.path.join(ROOT, 'work/vo_orig')
MAXGAP, TEMPO, XF = 0.30, 1.12, 0.010
if not os.path.exists(os.path.join(ORIG, 'timing.json')):
    os.makedirs(ORIG, exist_ok=True)
    for f in os.listdir(VO): shutil.copy(os.path.join(VO, f), ORIG)
T = json.load(open(os.path.join(ORIG, 'timing.json')))
for L in T['lines']:
    x, sr = sf.read(os.path.join(ORIG, L['id'] + '.wav')); w = L['words']
    cuts = []   # (start, end) seconds to remove
    for a, b in zip(w, w[1:]):
        g = b['start'] - a['end']
        if g > MAXGAP: m = (a['end'] + b['start']) / 2; cuts.append((m - (g - MAXGAP) / 2, m + (g - MAXGAP) / 2))
    def remap(t): return t - sum(min(max(t - c0, 0), c1 - c0) for c0, c1 in cuts)
    y = x; xf = int(XF * sr)
    for c0, c1 in reversed(cuts):
        i, j = int(c0 * sr), int(c1 * sr); r = np.linspace(1, 0, xf)
        mid = y[i - xf:i] * r + y[j:j + xf] * (1 - r)
        y = np.concatenate([y[:i - xf], mid, y[j + xf:]])
    tmp = os.path.join(VO, L['id'] + '.tmp.wav'); sf.write(tmp, y, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'atempo={TEMPO}', '-ar', str(sr), '-ac', '1', os.path.join(VO, L['id'] + '.wav')], check=True)
    os.remove(tmp)
    for k in w: k['start'] = round(remap(k['start']) / TEMPO, 3); k['end'] = round(remap(k['end']) / TEMPO, 3)
    L['duration'] = round(sf.info(os.path.join(VO, L['id'] + '.wav')).duration, 3)
    print(L['id'], 'cuts', len(cuts), '->', L['duration'], 's')
json.dump(T, open(os.path.join(VO, 'timing.json'), 'w'), indent=1)

"""Build final timeline + audio mix.
1) assets/audio/vo/timing.json  ->  assets/audio/timing_final.json  (absolute line starts, gaps, dramatic pause)
2) mixes VO + music bed (ducked under VO) + SFX cued to words  ->  assets/audio/mix.wav
Usage: python3 scripts/mix.py timing   |   python3 scripts/mix.py audio
"""
import json, sys, os
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets/audio', *p)
SR = 48000
DRIVE = 1.0                                   # limiter tanh drive
DUCK = 0.55                                   # music duck depth under VO (0..1)
LINE_DB = [0, 0, -1, -2, 0, -3.5, -3.5]        # per-line VO gain (dB) for a dynamic arc

# ---- timeline knobs ----
FIRST = 0.30                                  # first word at 0.30 s (hook lands immediately)
GAPS = [0.45, 0.50, 0.45, 0.50, 0.60, 0.65]   # silence after lines 1..6
PAUSE_BEFORE = ("People", 0.55)               # extra dramatic pause inside line 7
TAIL = 3.0                                    # hold after last word

def norm(w): return ''.join(c for c in w.lower() if c.isalnum() or c == "'")

def load_vo_timing():
    return json.load(open(A('vo/timing.json')))

def build_timing():
    src = load_vo_timing(); lines = []; t = FIRST
    for i, L in enumerate(src['lines']):
        words = [dict(w=w['w'], start=w['start'], end=w['end']) for w in (L.get('words') or [])]
        dur = L['duration']; split = None
        if i == 6 and words:
            for k, w in enumerate(words):
                if norm(w['w']) == norm(PAUSE_BEFORE[0]):
                    split = w['start'] - 0.03
                    for w2 in words[k:]: w2['start'] += PAUSE_BEFORE[1]; w2['end'] += PAUSE_BEFORE[1]
                    dur += PAUSE_BEFORE[1]; break
        lines.append(dict(id=i + 1, text=L['text'], file=L['file'], start=round(t, 3), duration=round(dur, 3),
                          words=words or None, split=split))
        t += dur + (GAPS[i] if i < len(GAPS) else 0)
    out = dict(voice=src.get('voice'), lines=lines, total=round(t + TAIL, 3))
    json.dump(out, open(A('timing_final.json'), 'w'), indent=1)
    print('total', out['total']); return out

def read(path):
    x, sr = sf.read(path, always_2d=True)
    x = x.mean(1) if x.shape[1] > 1 else x[:, 0]
    if sr != SR:
        n = int(len(x) * SR / sr); x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
    return x.astype(np.float64)

def place(buf, x, t, gain=1.0):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i] * gain

def db(g): return 10 ** (g / 20)

def word_t(L, word, nth=0, edge='start'):
    c = 0
    for w in L['words'] or []:
        if norm(w['w']) == norm(word):
            if c == nth: return L['start'] + w[edge]
            c += 1
    # fallback proportional
    toks = L['text'].split(); pos = 0; c = 0
    for tk in toks:
        if norm(tk) == norm(word):
            if c == nth: return L['start'] + L['duration'] * pos / len(L['text'])
            c += 1
        pos += len(tk) + 1
    return L['start']

def build_audio():
    T = json.load(open(A('timing_final.json'))); total = T['total']; N = int(total * SR) + SR
    vo = np.zeros(N); sfx = np.zeros(N)
    # --- VO (line 7 split for the dramatic pause)
    for L in T['lines']:
        x = read(A(L['file'])); g = db(LINE_DB[L['id'] - 1])
        if L.get('split'):   # line gain applies before the pause only; "People are." stays at full level
            k = int(L['split'] * SR); place(vo, x[:k], L['start'], g); place(vo, x[k:], L['start'] + L['split'] + PAUSE_BEFORE[1])
        else: place(vo, x, L['start'], g)
    pk = np.abs(vo).max(); vo *= db(-3) / pk if pk > 0 else 1
    # --- SFX cues
    S = {n: read(A('sfx', n + '.wav')) for n in ['impact', 'tick', 'whoosh', 'paper', 'pop', 'riser', 'swell'] if os.path.exists(A('sfx', n + '.wav'))}
    L = T['lines']; LS = lambda i: L[i]['start']
    def cue(n, t, g=0):
        if n in S: place(sfx, S[n], t, db(g))
    CUT = 0.12                                  # scene cuts land ~0.12 s before each line start
    WPK = 0.23                                  # whoosh.wav energy peak (RMS max ~0.22 s, abs max ~0.25 s)
    cue('impact', 0.0, -2)
    for k in range(7): cue('tick', 0.03 + k * 0.08, -14 - k)          # counter spin in the hook
    cue('impact', word_t(L[0], 'Two') - 0.03, -12)                     # "2 likes" slam
    cue('whoosh', LS(1) - CUT - WPK, -10)                                    # card to center
    cue('pop', word_t(L[1], 'This') - 0.02, -9)
    cue('pop', word_t(L[1], 'This') + .4, -12)                         # ring draws (moved to line 2)
    for k in range(14): cue('tick', word_t(L[1], "Let's") + k * 0.175, -22)  # typing
    cue('whoosh', LS(2) - 0.35 - WPK, -6)                               # giant +1 wipe (visual LS(2)-.6..-.05, centred ~-.35)
    cue('pop', word_t(L[2], 'follow', 0), -8); cue('pop', word_t(L[2], 'follow', 1), -8)
    cue('tick', word_t(L[2], 'follow', 0) + .75, -12); cue('tick', word_t(L[2], 'follow', 1) + .75, -12)
    p = word_t(L[2], 'plus')
    for k in range(14): cue('tick', p + .1 + k * .075, -16 - k * .5)  # swarm
    cue('whoosh', LS(3) - CUT - WPK, -10)
    cue('paper', word_t(L[3], 'connection') + .25, -8)          # strike-through
    cue('impact', word_t(L[3], 'number', 0) - .02, -9); cue('impact', word_t(L[3], 'number', 1) - .02, -11)
    cue('whoosh', LS(4) - CUT - WPK, -10)
    cue('paper', word_t(L[4], 'Ten') - .3, -9); cue('paper', word_t(L[4], 'Eight') - .3, -9)
    for k in range(8): cue('tick', word_t(L[4], 'Ten') + k * .1, -18)
    for k in range(8): cue('tick', word_t(L[4], 'Eight') + k * .1, -18)
    cue('pop', word_t(L[4], 'three') + .3, -9)
    cue('pop', word_t(L[4], 'fifty', 0, 'end') + .05, -7)
    cue('whoosh', LS(5) - CUT - WPK, -8)
    cue('impact', word_t(L[5], 'Collecting') - .03, -12)
    cue('riser', LS(6) - 1.4, -14)
    for k in range(12): cue('tick', LS(6) + .1 + k * .11, -16 - k * .6)  # counter unwind
    ppl = word_t(L[6], 'People')
    cue('swell', ppl - .1, -6)
    # --- music bed with VO ducking + drop before "People are."
    music = read(A('music.wav')) if os.path.exists(A('music.wav')) else np.zeros(N)
    if len(music) < N: music = np.tile(music, int(np.ceil(N / len(music))))
    music = music[:N]; pk = np.abs(music).max(); music *= (db(-14) / pk) if pk > 0 else 1
    env = np.abs(vo); w = int(.12 * SR); env = np.convolve(env, np.ones(w) / w, 'same')
    duck = 1 - DUCK * np.clip(env / (env.max() * .15 + 1e-9), 0, 1)
    k = int(.25 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same')
    t = np.arange(N) / SR
    drop = np.interp(t, [0, ppl - .9, ppl - .45, ppl + 1.2, ppl + 2.2, total - 1.2, total], [1, 1, .18, .18, .8, .8, 0])
    fade_in = np.clip(t / .05, 0, 1)
    bed = music * duck * drop * fade_in
    mix = vo + bed + sfx * 0.9
    mix = mix[:int(total * SR)]
    # gentle limiter
    pk = np.abs(mix).max(); mix = np.tanh(mix / pk * DRIVE) / np.tanh(DRIVE) * db(-1.2)
    st = np.stack([mix, mix], 1)
    sf.write(A('mix_raw.wav'), st, SR, subtype='PCM_24'); print('mix written', total)

if __name__ == '__main__':
    (build_timing if sys.argv[1] == 'timing' else build_audio)()

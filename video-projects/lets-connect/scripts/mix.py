"""Build final timeline + audio mix.
1) assets/audio/vo/timing.json  ->  assets/audio/timing_final.json  (absolute line starts, gaps, dramatic pause)
2) mixes VO (none when NO_VO) + music bed (beat entry offset onto a scene flight; ducked only if VO) + SFX cued to words  ->  assets/audio/mix_raw.wav
Usage: python3 scripts/mix.py timing   |   python3 scripts/mix.py audio
"""
import json, sys, os
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets/audio', *p)
SR = 48000
DRIVE = 1.0                                   # limiter tanh drive
CEIL_DB = -2.0                                # limiter ceiling (dBTP, 4x-oversampled detection)
PUSH_DB = 7.0                                 # gain into the look-ahead limiter: brings the raw mix near -14 LUFS so
                                              # build.sh's loudnorm stays in linear mode (no dynamic pumping) and
                                              # lands <= -1 dBTP after its small make-up gain
DUCK = 0.55                                   # music duck depth under VO (0..1)
LINE_DB = [0, 0, -1, -2, 0, -3.5, -3.5]        # per-line VO gain (dB) for a dynamic arc
NO_VO = True   # text-only cut: no voiceover; the timeline is paced for comfortable reading instead

# ---- reading-pace model (text-only cut) ----
# each word "lands" at a pace a viewer can read without pausing; punctuation adds a beat
WORD_BASE, PER_CHAR = 0.17, 0.045
P_END, P_COMMA = 0.55, 0.22          # after . ? !   /   after , :
LINE_GAP = 1.00                       # breath between lines (scene change)
LINES_TXT = [
 "Ten thousand followers. Two likes.",
 "How? This. Let's connect! Drop a wave, I follow back.",
 "I follow you. You follow me. We both get plus one. And nobody reads a thing.",
 "It's not connection. It's number for number.",
 "Here's the proof. Ten thousand followers: three likes. Eight hundred real followers: a hundred and fifty.",
 "Because those ten thousand? They're all doing the same thing. Collecting numbers. Not reading posts.",
 "Stop chasing the count. Followers aren't the goal. People are.",
]
EXTRA_AFTER = {(0, 'followers.'): 0.25, (1, 'This.'): 0.35, (6, 'goal.'): 0.9}   # dramatic holds

# ---- timeline knobs ----
FIRST = 0.30                                  # first word at 0.30 s (hook lands immediately)
GAPS = [0.45, 0.50, 0.45, 0.50, 0.60, 0.65]   # silence after lines 1..6
PAUSE_BEFORE = ("People", 0.55)               # extra dramatic pause inside line 7
TAIL = 3.0                                    # hold after last word

# ---- scene flights (camera transitions; must match src/index.html) ----
FLIGHT_LEAD, FLIGHT_DUR = 0.10, 0.80          # flight into line i (i=2..7): T0 = end of line i-1 + 0.10, T1 = T0 + 0.80
def flight(L, i):                             # i = 0-based index of the line being flown into (1..6)
    t0 = L[i - 1]['start'] + L[i - 1]['duration'] + FLIGHT_LEAD; return t0, t0 + FLIGHT_DUR

# ---- music bed alignment ----
BEAT_IN = 9.6                                 # kick enters at bar 5 (9.6 s) in music.wav (assets/audio/music.json)
BAR = 2.4                                     # 100 BPM 4/4
BEAT_LINE = 2                                 # beat entry lands on the flight into scene 3 (0-based line index)
XFADE = 0.40                                  # equal-power crossfade at the intro seam (>= 0.2 s)

def norm(w): return ''.join(c for c in w.lower() if c.isalnum() or c == "'")

def load_vo_timing():
    return json.load(open(A('vo/timing.json')))

def build_timing_reading():
    lines = []; t = FIRST
    for i, txt in enumerate(LINES_TXT):
        words = []; lt = 0.0
        for w in txt.split():
            d = WORD_BASE + PER_CHAR * len(w)
            words.append(dict(w=w.strip('.,?!:'), start=round(lt, 3), end=round(lt + d, 3)))
            lt += d
            if w[-1] in '.?!': lt += P_END
            elif w[-1] in ',:': lt += P_COMMA
            lt += EXTRA_AFTER.get((i, w), 0)
        if i == 0:   # the hook: both numbers inside the first ~1.6 s, then hold so it sinks in
            for w, st in zip(words, [0.0, 0.16, 0.34, 1.05, 1.25]): w['end'] = round(st + (w['end'] - w['start']), 3); w['start'] = st
            lt = 2.9
        dur = max(lt, len(txt) / 14 + 0.6)
        lines.append(dict(id=i + 1, text=txt, file=None, start=round(t, 3), duration=round(dur, 3), words=words, split=None))
        t += dur + (LINE_GAP if i < len(LINES_TXT) - 1 else 0)
    out = dict(voice=None, mode='reading', lines=lines, total=round(t + TAIL, 3))
    json.dump(out, open(A('timing_final.json'), 'w'), indent=1)
    print('total', out['total'], [l['duration'] for l in lines]); return out

def build_timing():
    if NO_VO: return build_timing_reading()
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

def upsample_peak(x, r=4):
    """per-sample |x| maximum over an r-times band-limited (FFT) upsampling ~ true-peak detector"""
    n = len(x); X = np.fft.rfft(x); Y = np.zeros(n * r // 2 + 1, complex); Y[:len(X)] = X
    y = np.fft.irfft(Y, n * r) * r
    return np.abs(y[:n * r]).reshape(n, r).max(1)

def lookahead_limit(x, ceil, la=0.003, rel=0.08, blk=48):
    """brick-wall look-ahead peak limiter on (true-)peak detection: gain never exceeds ceil/peak at a peak"""
    det = np.maximum(upsample_peak(x), np.abs(x)); nb = int(np.ceil(len(x) / blk))
    d = np.pad(det, (0, nb * blk - len(x))).reshape(nb, blk).max(1)
    g = np.minimum(1.0, ceil / np.maximum(d, 1e-12)); L = max(1, int(round(la * SR / blk)))
    gp = np.pad(g, L, constant_values=1.0); gm = np.min(np.stack([gp[k:k + nb] for k in range(2 * L + 1)]), 0)
    a = np.exp(-blk / (rel * SR)); out = np.empty(nb); c = 1.0
    for i in range(nb):                       # instant attack (look-ahead already ramps), exponential release
        c = gm[i] if gm[i] < c else gm[i] + (c - gm[i]) * a; out[i] = c
    w = 2 * (L // 2) + 1; out = np.convolve(np.pad(out, w // 2, mode='edge'), np.ones(w) / w, 'valid')
    out = np.minimum(out, g)                  # safety: never above the per-block peak requirement
    gs = np.interp(np.arange(len(x)), np.arange(nb) * blk + blk / 2, out)
    return x * gs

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
    for L in ([] if NO_VO else T['lines']):
        x = read(A(L['file'])); g = db(LINE_DB[L['id'] - 1])
        if L.get('split'):   # line gain applies before the pause only; "People are." stays at full level
            k = int(L['split'] * SR); place(vo, x[:k], L['start'], g); place(vo, x[k:], L['start'] + L['split'] + PAUSE_BEFORE[1])
        else: place(vo, x, L['start'], g)
    pk = np.abs(vo).max(); vo *= (db(-3) / pk) if pk > 0 else 1
    # --- SFX cues
    S = {n: read(A('sfx', n + '.wav')) for n in ['impact', 'tick', 'whoosh', 'paper', 'pop', 'riser', 'swell'] if os.path.exists(A('sfx', n + '.wav'))}
    L = T['lines']; LS = lambda i: L[i]['start']
    def cue(n, t, g=0):
        if n in S: place(sfx, S[n], t, db(g))
    FM = lambda i: flight(L, i)[0] + FLIGHT_DUR / 2   # mid-flight (T0 + 0.4) of the flight into line i
    WPK = 0.22                                  # whoosh.wav energy peak (20 ms RMS max 0.218 s, abs max 0.254 s)
    RPK = 1.43                                  # riser.wav peak (RMS max 1.426 s of 1.5 s; it cuts off right after)
    cue('impact', 0.0, -6)
    for k in range(7): cue('tick', 0.03 + k * 0.08, -14 - k)          # counter spin in the hook
    cue('impact', word_t(L[0], 'Two') - 0.03, -12)                     # "2 likes" slam
    cue('whoosh', FM(1) - WPK, -10)                                    # card to center
    cue('pop', word_t(L[1], 'This') - 0.02, -9)
    cue('pop', word_t(L[1], 'This') + .4, -12)                         # ring draws (moved to line 2)
    for k in range(14): cue('tick', word_t(L[1], "Let's") + k * 0.175, -22)  # typing
    cue("whoosh", FM(2) - WPK, -8)                               # giant +1 wipe, peaks mid-flight
    cue('pop', word_t(L[2], 'follow', 0), -8); cue('pop', word_t(L[2], 'follow', 1), -8)
    cue('tick', word_t(L[2], 'follow', 0) + .75, -12); cue('tick', word_t(L[2], 'follow', 1) + .75, -12)
    p = word_t(L[2], 'plus')
    for k in range(14): cue('tick', p + .1 + k * .075, -16 - k * .5)  # swarm
    cue('whoosh', FM(3) - WPK, -10)
    cue('paper', word_t(L[3], 'connection') + .25, -8)          # strike-through
    cue('impact', word_t(L[3], 'number', 0) - .02, -9); cue('impact', word_t(L[3], 'number', 1) - .02, -11)
    cue('whoosh', FM(4) - WPK, -10)
    cue('paper', word_t(L[4], 'Ten') - .3, -9); cue('paper', word_t(L[4], 'Eight') - .3, -9)
    for k in range(8): cue('tick', word_t(L[4], 'Ten') + k * .1, -18)
    for k in range(8): cue('tick', word_t(L[4], 'Eight') + k * .1, -18)
    cue('pop', word_t(L[4], 'three') + .3, -9)
    cue('pop', word_t(L[4], 'fifty', 0, 'end') + .05, -7)
    cue('whoosh', FM(5) - WPK, -8)
    cue('impact', word_t(L[5], 'Collecting') - .03, -12)
    cue('whoosh', FM(6) - WPK, -14)                                    # finale flight: soft whoosh under the riser
    cue('riser', flight(L, 6)[1] - RPK, -14)                           # riser peaks/ends at the finale flight's T1
    for k in range(12): cue('tick', LS(6) + .1 + k * .11, -16 - k * .6)  # counter unwind
    ppl = word_t(L[6], 'People')
    cue('swell', ppl - .1, -6)
    # --- music bed (beat entry offset onto a scene flight) + drop before "People are."
    music = read(A('music.wav')) if os.path.exists(A('music.wav')) else np.zeros(N)
    # The kick enters at BEAT_IN in music.wav; shift the bed later by OFF so it lands on the flight T0 into
    # line BEAT_LINE. The extra OFF seconds come from the pad-only intro (bars 1-2, one sustained Fmaj9):
    # play music.wav from 0 (its own fade-in), then crossfade into the shifted copy at the bed time where the
    # shifted copy sits exactly on a bar line (source t = BAR), both sides still pad-only -> seamless.
    OFF = flight(L, BEAT_LINE)[0] - BEAT_IN
    if OFF > 0 and len(music):
        o = int(round(OFF * SR)); seam = int(round((BAR + OFF) * SR)); h = int(XFADE * SR / 2)
        shifted = np.concatenate([np.zeros(o), music])
        a = np.linspace(0, np.pi / 2, 2 * h); fo, fi = np.cos(a), np.sin(a)     # equal-power
        music = np.concatenate([music[:seam - h], music[seam - h:seam + h] * fo + shifted[seam - h:seam + h] * fi, shifted[seam + h:]])
    if len(music) < N: music = np.tile(music, int(np.ceil(N / len(music))))
    music = music[:N]; pk = np.abs(music).max(); music *= (db(-14) / pk) if pk > 0 else 1
    if NO_VO: duck = np.ones(N)                 # no VO -> no ducking (the old path dipped the first/last 0.12 s via conv edges)
    else:
        env = np.abs(vo); w = int(.12 * SR); env = np.convolve(env, np.ones(w) / w, 'same')
        duck = 1 - DUCK * np.clip(env / (env.max() * .15 + 1e-9), 0, 1)
        k = int(.25 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same')
    t = np.arange(N) / SR
    drop = np.interp(t, [0, ppl - .9, ppl - .45, ppl + 1.2, ppl + 2.2, total - 1.2, total], [1, 1, .18, .18, .8, .8, 0])
    fade_in = np.clip(t / .05, 0, 1)
    bed = music * duck * drop * fade_in
    if os.environ.get('MIX_STEMS'): sf.write(os.path.join(os.environ['MIX_STEMS'], 'bed.wav'), bed, SR, subtype='FLOAT')
    mix = vo + bed + sfx * 0.9
    mix = mix[:int(total * SR)]
    # gentle limiter
    pk = np.abs(mix).max(); mix = np.tanh(mix / pk * DRIVE) / np.tanh(DRIVE) * db(CEIL_DB)
    pre = mix * db(PUSH_DB); mix = lookahead_limit(pre, db(CEIL_DB))
    tp_in, tp_out = upsample_peak(pre).max(), upsample_peak(mix).max()
    print('limiter: peak reduction %.1f dB, out true peak %.2f dBTP' % (20 * np.log10(tp_in / tp_out), 20 * np.log10(tp_out)))
    st = np.stack([mix, mix], 1)
    sf.write(A('mix_raw.wav'), st, SR, subtype='PCM_24'); print('mix written', total)

if __name__ == '__main__':
    (build_timing if sys.argv[1] == 'timing' else build_audio)()

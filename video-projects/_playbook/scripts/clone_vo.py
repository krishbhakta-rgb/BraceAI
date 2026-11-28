"""Voice the creator's lines with their CLONED voice (Chatterbox, open source, MIT).
Picked by a bakeoff on 2026-11-28: Chatterbox, reference = 16.8 s from both of the creator's recordings,
exaggeration 0.45, cfg 0.3 -> speaker similarity 0.88 (real-vs-real ceiling 0.84), UTMOS 4.45,
median pitch 166 Hz vs the creator's 176 Hz.

Usage (three stages, each in the env that has its libraries):
  <cbenv>/python clone_vo.py gen   <project_dir> [takes=4]   -> work/vo_takes/<id>_k<n>.wav
  <spkenv>/python clone_vo.py sim  <project_dir>             -> work/vo_takes/sim.json
  <senv>/python  clone_vo.py pick  <project_dir>             -> assets/audio/vo/<id>.wav + timing.json
Lines are read from <project>/creative-direction/vo-script.md (table rows: | L1 | text | ... |).
The reference clip is not in git (creator's voice): pass REF=/path/to/ref.wav or keep the default."""
import sys, os, re, json, glob, subprocess
import numpy as np

REF = os.environ.get('REF', '/tmp/claude-0/-home-user-BraceAI/a3a9a525-3de7-5941-ba07-da1de636ce8d/scratchpad/clone/refB.wav')
KW = dict(exaggeration=0.45, cfg_weight=0.3)


def lines(proj):
    out = []
    for row in open(os.path.join(proj, 'creative-direction/vo-script.md')):
        m = re.match(r'\|\s*(L\d+)\s*\|\s*([^|]+?)\s*\|', row)
        if m: out.append((m.group(1), m.group(2)))
    return out


def gen(proj, takes=4):
    import torch, torchaudio as ta
    from chatterbox.tts import ChatterboxTTS
    torch.set_num_threads(4)
    d = os.path.join(proj, 'work/vo_takes'); os.makedirs(d, exist_ok=True)
    m = ChatterboxTTS.from_pretrained(device='cpu')
    for lid, text in lines(proj):
        for k in range(takes):
            f = f'{d}/{lid}_k{k}.wav'
            if os.path.exists(f): continue
            torch.manual_seed(100 + k)
            w = m.generate(text, audio_prompt_path=REF, **KW)
            ta.save(f, w, m.sr); print(f, flush=True)


def sim(proj):
    from resemblyzer import VoiceEncoder, preprocess_wav
    P = '/home/user/BraceAI/video-projects/'
    enc = VoiceEncoder('cpu')
    real = sorted(glob.glob(P + 'share-shield/assets/audio/vo/L*.wav')) + sorted(glob.glob(P + 'unfollow-alert/assets/audio/vo/L*.wav'))
    ref = np.mean([enc.embed_utterance(preprocess_wav(f)) for f in real], 0); ref /= np.linalg.norm(ref)
    d = os.path.join(proj, 'work/vo_takes')
    s = {os.path.basename(f)[:-4]: float(enc.embed_utterance(preprocess_wav(f)) @ ref) for f in sorted(glob.glob(d + '/L*_k*.wav'))}
    json.dump(s, open(d + '/sim.json', 'w'), indent=1); print(s)


NUMW = {'0': 'zero', '1': 'one', '2': 'two', '12': 'twelve', '18': 'eighteen', '41': 'forty one', '247': 'two hundred forty seven',
        '200': 'two hundred', '%': ' percent'}


def norm(s):
    s = s.lower().replace('’', "'").replace('-', ' ')
    for k in sorted(NUMW, key=len, reverse=True): s = s.replace(k, ' ' + NUMW[k] + ' ')
    return [w.replace("'", '') for w in re.sub(r"[^a-z' ]", ' ', s).split()]


def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    D = np.zeros((len(r) + 1, len(h) + 1), int); D[:, 0] = range(len(r) + 1); D[0, :] = range(len(h) + 1)
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (r[i - 1] != h[j - 1]))
    return D[-1, -1] / max(1, len(r))


def pick(proj):
    import librosa, soundfile as sf, torch
    sys.path.insert(0, '/tmp/claude-0/-home-user-BraceAI/a3a9a525-3de7-5941-ba07-da1de636ce8d/scratchpad/tts/dl/smos/src')
    from speechmos.utmos22.strong.model import UTMOS22Strong
    from faster_whisper import WhisperModel
    utm = UTMOS22Strong(); utm.load_state_dict(torch.load('/tmp/claude-0/-home-user-BraceAI/a3a9a525-3de7-5941-ba07-da1de636ce8d/scratchpad/tts/dl/smos/utmos.pt', map_location='cpu')); utm.eval()
    wh = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
    d = os.path.join(proj, 'work/vo_takes'); S = json.load(open(d + '/sim.json'))
    vo = os.path.join(proj, 'assets/audio/vo'); os.makedirs(vo, exist_ok=True)
    out, report = [], []
    for lid, text in lines(proj):
        cands = []
        for f in sorted(glob.glob(f'{d}/{lid}_k*.wav')):
            y, sr = librosa.load(f, sr=24000)
            yt, idx = librosa.effects.trim(y, top_db=38)
            a, b = max(0, idx[0] - int(.06 * sr)), min(len(y), idx[1] + int(.12 * sr)); y = y[a:b]
            y16 = librosa.resample(y, orig_sr=sr, target_sr=16000).astype(np.float32)
            with torch.no_grad(): u = float(utm(torch.from_numpy(y16)[None], 16000).item())
            pad = np.zeros(int(.3 * 16000), np.float32)
            segs, _ = wh.transcribe(np.concatenate([pad, y16, pad]), language='en', word_timestamps=True, beam_size=5)
            words = [dict(w=w.word.strip(), start=round(max(0, w.start - .3), 3), end=round(max(0, w.end - .3), 3)) for s in segs for w in s.words]
            hyp = ' '.join(w['w'] for w in words); e = wer(text, hyp)
            k = os.path.basename(f)[:-4]
            score = S.get(k, 0) * 4 + u - 3 * e
            cands.append((score, k, y, words, u, e, hyp))
        cands.sort(key=lambda c: -c[0]); sc, k, y, words, u, e, hyp = cands[0]
        y48 = librosa.resample(y, orig_sr=24000, target_sr=48000)
        tmp = f'{vo}/{lid}.tmp.wav'; sf.write(tmp, y48, 48000)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-18:TP=-2:LRA=7', '-ar', '48000', '-ac', '1', f'{vo}/{lid}.wav'], check=True)
        os.remove(tmp)
        dur = round(len(y48) / 48000, 3)
        # map whisper tokens back onto the script's words when counts match (keeps punctuation/case for captions)
        sw = text.split()
        if len(sw) == len(words):
            for w, s in zip(words, sw): w['w'] = s
        out.append(dict(id=lid, text=text, duration=dur, words=words))
        report.append(dict(id=lid, take=k, sim=round(S.get(k, 0), 3), utmos=round(u, 2), wer=round(e, 2), hyp=hyp, words_match=len(sw) == len(words)))
        print(report[-1], flush=True)
    json.dump(dict(lines=out), open(f'{vo}/timing.json', 'w'), indent=1)
    json.dump(report, open(d + '/report.json', 'w'), indent=1)


if __name__ == '__main__':
    stage, proj = sys.argv[1], os.path.abspath(sys.argv[2])
    {'gen': lambda: gen(proj, int(sys.argv[3]) if len(sys.argv) > 3 else 4), 'sim': lambda: sim(proj), 'pick': lambda: pick(proj)}[stage]()

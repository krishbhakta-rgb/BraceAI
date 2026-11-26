import sys, json, numpy as np, soundfile as sf, pyloudnorm as pyln
from kokoro import KPipeline

VOICE = sys.argv[2] if len(sys.argv) > 2 else 'af_heart'
SPEED = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
OUT = sys.argv[1]  # .../assets/audio
SR = 24000
LINES = [
    "Ten thousand followers. Two likes.",
    "How? This. Let's connect! Drop a wave, I follow back.",
    "I follow you. You follow me. We both get plus one. And nobody reads a thing.",
    "It's not connection. It's number for number.",
    "Here's the proof. Ten thousand followers: three likes. Eight hundred real followers: a hundred and fifty.",
    "Because those ten thousand? They're all doing the same thing. Collecting numbers. Not reading posts.",
    "Stop chasing the count. Followers aren't the goal. People are.",
]
p = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
meter = pyln.Meter(SR)
from scipy.ndimage import minimum_filter1d
from scipy.signal import lfilter
def limit(x, ceil):
    g = np.minimum(1.0, ceil / np.maximum(np.abs(x), 1e-9))
    la = int(0.004 * SR)
    g = minimum_filter1d(g, 2 * la + 1)  # lookahead window
    # smooth: fast attack via min-filter, ~60 ms release
    a_ = np.exp(-1 / (0.06 * SR))
    g2 = lfilter([1 - a_], [1, -a_], g - 1) + 1
    g = np.minimum(g, g2)
    g = minimum_filter1d(g, 2 * la + 1)
    g = np.convolve(g, np.ones(la) / la, mode='same')
    return x * np.minimum(g, 1.0)

res = {"voice": VOICE, "speed": SPEED, "sample_rate": SR, "loudness_target_lufs": -16,
       "note": "times in seconds relative to the start of each trimmed line file", "lines": []}
for i, text in enumerate(LINES, 1):
    chunks, words, off = [], [], 0.0
    for r in p(text, voice=VOICE, speed=SPEED):
        a = r.audio.numpy()
        for tk in (r.tokens or []):
            if tk.start_ts is None or tk.end_ts is None:
                continue
            if not any(c.isalnum() for c in tk.text):
                continue
            words.append({"w": tk.text, "start": off + tk.start_ts, "end": off + tk.end_ts})
        chunks.append(a)
        off += len(a) / SR
    a = np.concatenate(chunks)
    # trim silence to ~40 ms
    env = np.abs(a)
    thr = 10 ** (-45 / 20) * env.max()
    idx = np.where(env > thr)[0]
    pad = int(0.04 * SR)
    s0 = max(0, idx[0] - pad); s1 = min(len(a), idx[-1] + pad)
    a = a[s0:s1].astype(np.float64)
    fade = int(0.005 * SR)
    a[:fade] *= np.linspace(0, 1, fade); a[-fade:] *= np.linspace(1, 0, fade)
    shift = s0 / SR
    dur = len(a) / SR
    for w in words:
        w["start"] = round(min(max(0.0, w["start"] - shift), dur), 3)
        w["end"] = round(min(max(0.0, w["end"] - shift), dur), 3)
    # loudness normalize to -16 LUFS, cap sample peak at -1 dBFS
    for _ in range(4):
        lufs = meter.integrated_loudness(a)
        a = pyln.normalize.loudness(a, lufs, -16.0)
        a = limit(a, 10 ** (-1.2 / 20))
    final_lufs = meter.integrated_loudness(a)
    fn = f"vo/line{i:02d}.wav"
    sf.write(f"{OUT}/{fn}", a.astype(np.float32), SR, subtype="PCM_16")
    res["lines"].append({"id": i, "text": text, "file": fn, "duration": round(dur, 3),
                         "lufs": round(final_lufs, 1), "peak_db": round(20 * np.log10(np.max(np.abs(a))), 2),
                         "words": words})
    print(i, round(dur, 2), round(final_lufs, 1), len(words), [w["w"] for w in words])
json.dump(res, open(f"{OUT}/vo/timing.json", "w"), indent=1)

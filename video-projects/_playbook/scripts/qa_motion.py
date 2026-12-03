"""Automatic motion QA (playbook §7). Our own implementation of ideas from huashu-motion's qa.
Usage: python3 qa_motion.py video.mp4
Decodes 96x54 grey frames at the native frame rate and reports:
  - motion per second and its spread (flat film if coefficient of variation < 0.35)
  - dead time: still runs; 1-2.5 s warn (reading holds), >= 2.5 s fail
  - single-frame pops: a frame unlike both neighbours while they match each other
  - hard cuts: very large frame-to-frame changes
  - frame-0 thumbnail: flags an empty / near-uniform first frame
  - hold ratio: share of frames that are still (target >= 25 %)
Exit code 1 if any hard rule fails."""
import subprocess, sys, json, numpy as np

W, H = 96, 54
STILL, CUT, POP = 0.6, 28.0, 6.0   # mean abs diff thresholds on 0-255 grey


def frames(path):
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                        'stream=r_frame_rate', '-of', 'json', path], capture_output=True, text=True)
    n, d = json.loads(p.stdout)['streams'][0]['r_frame_rate'].split('/'); fps = int(n) / int(d)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={W}:{H}:flags=area,format=gray',
                          '-f', 'rawvideo', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32), fps


def main(path):
    f, fps = frames(path)
    d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))            # motion between frame i and i+1
    sec = int(len(d) // fps)
    per_s = np.array([d[int(i * fps):int((i + 1) * fps)].mean() for i in range(sec)])
    cv = float(per_s.std() / (per_s.mean() + 1e-9))
    still = d < STILL * 30 / fps   # threshold is per 1/30 s, so slow drifts at 60 fps aren't miscounted as still
    dead, run, start = [], 0, 0
    for i, s in enumerate(np.append(still, False)):
        if s:
            if run == 0: start = i
            run += 1
        else:
            if run / fps >= 1.0: dead.append((round(start / fps, 2), round(run / fps, 2)))  # (start s, length s)
            run = 0
    pops = []
    for i in range(1, len(f) - 1):
        a = np.abs(f[i] - f[i - 1]).mean(); b = np.abs(f[i] - f[i + 1]).mean(); c = np.abs(f[i - 1] - f[i + 1]).mean()
        if a > POP and b > POP and c < STILL: pops.append(round(i / fps, 3))
    cuts = [round((i + 1) / fps, 2) for i in np.where(d > CUT)[0]]
    f0 = float(f[0].std())
    hold = float(still.mean())
    fails = []
    if cv < 0.35: fails.append(f'flat energy (motion spread {cv:.2f} < 0.35)')
    # Reading holds are intentional (text must sit still for letters/15 + 1.5 s), so 1-2.5 s still runs
    # only warn; >= 2.5 s with nothing moving (no camera drift, no ambient motion) fails.
    long_dead = [x for x in dead if x[1] >= 2.5]
    if long_dead: fails.append(f'dead time >= 2.5 s {long_dead}')
    if pops: fails.append(f'single-frame pops at {pops[:10]}')
    if f0 < 8: fails.append(f'frame 0 looks empty (std {f0:.1f})')
    print(f'{path}\n  fps {fps:g}  frames {len(f)}  motion/s spread {cv:.2f}  holds {hold:.0%}  frame0 std {f0:.1f}')
    print('  motion per second:', ' '.join(f'{x:.1f}' for x in per_s))
    print(f'  hard cuts: {cuts or "none"}')
    short = [x for x in dead if x[1] < 2.5]
    if short: print(f'  WARN still 1-2.5 s (ok if it is a reading hold): {short}')
    if hold < 0.25: print(f'  WARN holds {hold:.0%} < 25 %')
    print('  RESULT:', 'PASS' if not fails else 'FAIL\n   - ' + '\n   - '.join(fails))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(max(main(p) for p in sys.argv[1:]))

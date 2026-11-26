#!/usr/bin/env bash
# "Watch" a rendered video for QA: extracts what a reviewer needs to SEE and HEAR.
# Usage: scripts/qa_watch.sh renders/finals/lets-connect.mp4 <round>
# Output: renders/qa/round<N>/  (index.md lists every artifact)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VID="$ROOT/${1#$ROOT/}"; ROUND="${2:-1}"
OUT="$ROOT/renders/qa/round$ROUND"; rm -rf "$OUT"; mkdir -p "$OUT"/{sheets,cuts,words}
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VID")

# 1) specs
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels,bit_rate -show_entries format=duration,size,bit_rate -of default=nw=1 "$VID" > "$OUT/specs.txt"

# 2) contact sheets: 4 frames per second, 4x3 grid = 3 s per sheet (timestamped)
ffmpeg -v error -i "$VID" -vf "fps=4,scale=480:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf:text='%{pts\:hms}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.6,tile=4x3" "$OUT/sheets/sheet_%02d.png"

# 3) scene cuts + key words from timing (frames just before/at/after)
python3 - "$ROOT" "$VID" "$OUT" <<'EOF'
import json,subprocess,sys,os
root,vid,out=sys.argv[1:]
T=json.load(open(os.path.join(root,'assets/audio/timing_final.json')))
def grab(t,path,w=960):
    subprocess.run(['ffmpeg','-v','error','-ss',f'{max(t,0):.3f}','-i',vid,'-frames:v','1','-vf',f'scale={w}:-1','-y',path],check=True)
lines=T['lines']; idx=[]
for i,L in enumerate(lines):
    for d in (-0.25,0.0,0.25):
        t=L['start']-0.12+d; p=f"{out}/cuts/line{i+1}_{'pre' if d<0 else 'at' if d==0 else 'post'}_{t:.2f}.jpg"; grab(t,p)
    idx.append(f"- line {i+1} starts {L['start']:.2f}s, dur {L['duration']:.2f}s: \"{L['text']}\"")
    for w in (L.get('words') or []):
        if w['w'].strip(".,?!:;\"'").lower() in {'two','this','connect','plus','nobody','connection','number','three','fifty','collecting','people'}:
            t=L['start']+w['end']+0.2; grab(t,f"{out}/words/l{i+1}_{w['w'].strip('.,?!:')}_{t:.2f}.jpg",640)
open(f"{out}/timeline.md",'w').write("\n".join(idx)+f"\nend/total {T['total']:.2f}s\n")
EOF

# 4) audio: loudness, true peak, silences, clipping, waveform+spectrogram image
ffmpeg -v info -i "$VID" -af ebur128=peak=true -f null - 2> "$OUT/ebur128.log" || true
grep -A12 "Summary" "$OUT/ebur128.log" > "$OUT/loudness.txt" || true
ffmpeg -v info -i "$VID" -af silencedetect=n=-45dB:d=0.6 -f null - 2>&1 | grep silence_ > "$OUT/silences.txt" || true
ffmpeg -v info -i "$VID" -af astats=metadata=0 -f null - 2>&1 | grep -E "Peak level|Number of samples clipped|RMS level" | tail -6 > "$OUT/astats.txt" || true
ffmpeg -v error -i "$VID" -filter_complex "showwavespic=s=1920x240:split_channels=0:colors=0x17171B" -frames:v 1 -y "$OUT/waveform.png"
ffmpeg -v error -i "$VID" -lavfi "showspectrumpic=s=1600x400:legend=1" -y "$OUT/spectrogram.png"

# 5) index
{
echo "# QA round $ROUND — $(basename "$VID") (${DUR}s)"
echo "specs.txt, loudness.txt (target ≈ -14 LUFS integrated, true peak ≤ -1 dBTP), astats.txt, silences.txt"
echo "sheets/ = 4 fps contact sheets (3 s each, timestamp burned in, read in order)"
echo "cuts/   = frames 0.25s before / at / after every scene boundary"
echo "words/  = frames just after key spoken words (sync check: the matching visual must already be on screen)"
echo "waveform.png, spectrogram.png"
echo; cat "$OUT/timeline.md"
} > "$OUT/index.md"
echo "QA pack: $OUT"; ls "$OUT"/sheets | wc -l

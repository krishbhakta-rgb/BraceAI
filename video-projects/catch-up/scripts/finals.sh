#!/usr/bin/env bash
# 4K60 finals, resumable: re-run after any interruption and it continues where it stopped.
#   bash scripts/finals.sh   -> renders/finals/CatchUp_{4K_60fps,1440p_60fps,1080p_60fps_X-upload,phone}.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f assets/audio/mix.wav ] || bash scripts/build.sh
mkdir -p renders/frames renders/finals
RESUME=1 DSF=2 SUBFRAMES=4 BLUR_PX=12 node scripts/render.js frames 60 2 >> renders/render4k.log 2>&1
N=$(node -e "const T=require('./src/timeline.js');console.log(Math.ceil(T.total*60))")
H=$(ls renders/frames/*.png | wc -l); echo "frames $H / $N"; [ "$H" -ge "$N" ] || { echo "missing frames"; exit 1; }
bash ../_playbook/scripts/encode_template.sh renders/frames/%05d.png assets/audio/mix.wav renders/finals CatchUp
for f in renders/finals/CatchUp_*.mp4; do echo "$f: $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$f") $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")s"; done
ffmpeg -nostats -i renders/finals/CatchUp_1080p_60fps_X-upload.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|^\s+Peak:" | tail -2
python3 ../_playbook/scripts/qa_motion.py renders/finals/CatchUp_1080p_60fps_X-upload.mp4 | grep -v "hard cuts" || true
[ -s renders/finals/CatchUp_4K_60fps.mp4 ] && rm -rf renders/frames && echo "4K frames deleted"
echo FINALS DONE

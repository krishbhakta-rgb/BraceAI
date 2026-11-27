#!/usr/bin/env bash
# Audio mix + loudnorm, then (optionally) a quick 1080p30 review render.
# Usage: bash scripts/build.sh [draft]
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/mix.py
J=$(ffmpeg -hide_banner -i assets/audio/mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i assets/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 -c:a pcm_s16le assets/audio/mix.wav
if [ "${1:-}" = draft ]; then
  node scripts/render.js frames 30 4 | tail -2
  mkdir -p renders/finals
  ffmpeg -v error -y -framerate 30 -i renders/frames/%05d.jpg -i assets/audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart renders/finals/draft.mp4
  echo renders/finals/draft.mp4
fi

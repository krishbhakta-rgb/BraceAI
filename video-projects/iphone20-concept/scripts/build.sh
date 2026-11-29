#!/usr/bin/env bash
# iPhone 20 Concept audio build: VO timing -> music + SFX -> mix -> two-pass loudnorm (-14 LUFS, -1.5 dBTP).
# Usage: bash scripts/build.sh            (audio only)
#        bash scripts/build.sh draft      (+ 1080p60 draft render with motion blur, BT.709 encode)
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/vo_sync.py
python3 scripts/synth_music.py assets/audio/music.wav
python3 scripts/synth_sfx.py assets/audio/sfx >/dev/null
python3 scripts/mix.py
J=$(ffmpeg -hide_banner -i assets/audio/mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i assets/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-2.0:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 -c:a pcm_s16le assets/audio/mix.wav
if [ "${1:-}" = draft ]; then
  NODE_PATH=/opt/node-tools/node_modules node scripts/render.js frames 60 "${WORKERS:-2}" 2>&1 | grep -v "GL Driver" | tail -5
  mkdir -p renders/finals
  ffmpeg -v error -y -framerate 60 -i renders/frames/%05d.png -i assets/audio/mix.wav -map 0:v -map 1:a \
    -vf "noise=c0s=2:c0f=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
    -c:v libx264 -preset medium -crf 17 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
    -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart renders/finals/draft_1080p60.mp4
  ffmpeg -nostats -i renders/finals/draft_1080p60.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
fi

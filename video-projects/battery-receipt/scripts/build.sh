#!/usr/bin/env bash
# Battery Receipt build: VO timing -> music + SFX -> mix -> loudnorm (-14 LUFS, -1.5 dBTP), then optionally
# a 1080p30 draft render (2 workers, motion-blur sub-frames on fast frames) with the BT.709 colour fix.
# Usage: bash scripts/build.sh [draft]
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/vo_sync.py                      # real VO files if present, estimates otherwise
python3 scripts/synth_music.py assets/audio/music.wav
[ -f assets/audio/sfx/latch.wav ] || python3 scripts/synth_sfx.py assets/audio/sfx
python3 scripts/mix.py
J=$(ffmpeg -hide_banner -i assets/audio/mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i assets/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 -c:a pcm_s16le assets/audio/mix.wav
if [ "${1:-}" = draft ]; then
  node scripts/render.js frames 30 "${WORKERS:-2}" | tail -4
  mkdir -p renders/finals
  ffmpeg -v error -y -framerate 30 -i renders/frames/%05d.png -i assets/audio/mix.wav -map 0:v -map 1:a \
    -vf "noise=c0s=2:c0f=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
    -c:v libx264 -preset medium -crf 18 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
    -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart renders/finals/draft.mp4
  ffmpeg -nostats -i renders/finals/draft.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
  echo renders/finals/draft.mp4
fi

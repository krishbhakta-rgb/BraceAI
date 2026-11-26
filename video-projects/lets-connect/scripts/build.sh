#!/usr/bin/env bash
# Full build: timeline -> audio mix -> frames -> H.264/AAC Twitter-ready MP4
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/mix.py timing
python3 scripts/mix.py audio
# loudness-normalise to -14 LUFS / -1 dBTP (two-pass)
M=$(ffmpeg -hide_banner -i assets/audio/mix_raw.wav -af loudnorm=I=-14:TP=-1.0:LRA=9:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
ii=$(echo "$M"|python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")
read -r I TP LRA TH OFF <<<"$ii"
ffmpeg -y -v error -i assets/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.0:LRA=9:measured_I=$I:measured_TP=$TP:measured_LRA=$LRA:measured_thresh=$TH:offset=$OFF:linear=true,aresample=48000" -c:a pcm_s24le assets/audio/mix.wav
node scripts/render.js frames 30 4
mkdir -p renders/finals
ffmpeg -y -v error -framerate 30 -i renders/frames/%05d.jpg -i assets/audio/mix.wav \
  -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart renders/finals/lets-connect.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 renders/finals/lets-connect.mp4

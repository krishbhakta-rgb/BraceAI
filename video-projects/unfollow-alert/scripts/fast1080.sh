#!/usr/bin/env bash
# Quick 1080p60 delivery (DSF 1) ahead of the 4K master.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=renders/finals; mkdir -p "$OUT"
DSF=1 JPGQ=96 node scripts/render.js frames 60 3 2>&1 | tail -1
ffmpeg -y -v error -framerate 60 -i renders/frames/%05d.jpg -i assets/audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -profile:v high -level 4.2 -pix_fmt yuv420p -g 120 -bf 2 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "noise=alls=2:allf=u" -crf 17 -maxrate 20M -bufsize 40M -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$OUT/UnfollowAlerts_1080p_60fps_X-upload.mp4"
ffmpeg -y -v error -i "$OUT/UnfollowAlerts_1080p_60fps_X-upload.mp4" -c:v libx264 -preset slow -profile:v high -level 4.0 -pix_fmt yuv420p -vf fps=30 -crf 23 -maxrate 3M -bufsize 6M -c:a aac -b:a 128k -movflags +faststart "$OUT/UnfollowAlerts_phone.mp4"
ls -la "$OUT"/UnfollowAlerts_*

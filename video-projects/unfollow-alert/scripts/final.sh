#!/usr/bin/env bash
# Final delivery: 4K60 master render -> 4K / 1440p / 1080p (X upload) H.264 MP4s.
# Assumes assets/audio/mix.wav + timing_final.json are current (run build steps / mix first).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=renders/finals; mkdir -p "$OUT"
DSF=2 JPGQ=96 node scripts/render.js frames 60 2 2>&1 | grep -v "word not found" | tail -3
COMMON=(-framerate 60 -i renders/frames/%05d.jpg -i assets/audio/mix.wav -map 0:v -map 1:a
        -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -g 120 -bf 2
        -color_primaries bt709 -color_trc bt709 -colorspace bt709
        -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart)
ffmpeg -y -v error "${COMMON[@]}" -crf 16 -level 5.2 -vf "noise=alls=2:allf=u" "$OUT/UnfollowAlerts_4K_60fps.mp4"
ffmpeg -y -v error "${COMMON[@]}" -vf "noise=alls=2:allf=u,scale=2560:1440:flags=lanczos+accurate_rnd+full_chroma_int" -crf 16 -level 5.1 "$OUT/UnfollowAlerts_1440p_60fps.mp4"
ffmpeg -y -v error "${COMMON[@]}" -vf "noise=alls=2:allf=u,scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int" -crf 17 -maxrate 20M -bufsize 40M -level 4.2 "$OUT/UnfollowAlerts_1080p_60fps_X-upload.mp4"
for f in "$OUT"/UnfollowAlerts_*.mp4; do
  echo "$f: $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "$f") $(du -h "$f" | cut -f1)"
done
ffmpeg -y -v error -i "$OUT/UnfollowAlerts_1080p_60fps_X-upload.mp4" -c:v libx264 -preset slow -profile:v high -level 4.0 -pix_fmt yuv420p -vf fps=30 -crf 23 -maxrate 3M -bufsize 6M -c:a aac -b:a 128k -movflags +faststart "$OUT/UnfollowAlerts_phone.mp4"
du -h "$OUT/UnfollowAlerts_phone.mp4"

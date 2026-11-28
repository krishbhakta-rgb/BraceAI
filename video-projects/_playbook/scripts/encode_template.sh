#!/usr/bin/env bash
# Shared encode template (playbook §4, §6). Usage:
#   encode_template.sh <frames_dir_or_pattern> <mix.wav> <out_dir> <Name>
# Frames: 3840x2160 PNG at 60 fps, e.g. frames/%05d.png
# Fixes vs older final.sh: BT.709 RGB->YUV conversion (ffmpeg defaults to BT.601, which turned
# #FFD60A into #FFCB00), and luma-only temporal grain applied AFTER the downscale (no chroma noise).
set -euo pipefail
IN=${1:?frames pattern}; MIX=${2:?mix wav}; OUT=${3:?out dir}; NAME=${4:?name}
mkdir -p "$OUT"
TOYUV="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
GRAIN="noise=c0s=2:c0f=t"
COMMON=(-framerate 60 -i "$IN" -i "$MIX" -map 0:v -map 1:a
        -c:v libx264 -preset slow -profile:v high -g 120 -bf 2
        -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv
        -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest)
LZ="flags=lanczos+accurate_rnd+full_chroma_int"

ffmpeg -y -v error "${COMMON[@]}" -vf "$GRAIN,$TOYUV" -crf 14 -level 5.2 "$OUT/${NAME}_4K_60fps.mp4"
ffmpeg -y -v error "${COMMON[@]}" -vf "scale=2560:1440:$LZ,$GRAIN,$TOYUV" -crf 16 -level 5.1 "$OUT/${NAME}_1440p_60fps.mp4"
ffmpeg -y -v error "${COMMON[@]}" -vf "scale=1920:1080:$LZ,$GRAIN,$TOYUV" -crf 17 -maxrate 20M -bufsize 40M -level 4.2 \
       "$OUT/${NAME}_1080p_60fps_X-upload.mp4"
ffmpeg -y -v error -i "$OUT/${NAME}_1080p_60fps_X-upload.mp4" -c:v libx264 -preset slow -profile:v high -level 4.0 \
       -vf fps=30 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
       -crf 23 -maxrate 3M -bufsize 6M -c:a aac -b:a 128k -movflags +faststart "$OUT/${NAME}_phone.mp4"

# loudness / true peak measured after encoding (target -14 LUFS, <= -1.5 dBTP)
ffmpeg -nostats -i "$OUT/${NAME}_1080p_60fps_X-upload.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2

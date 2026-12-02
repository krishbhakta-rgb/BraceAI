#!/usr/bin/env bash
# Resumable 3840x2160@60 frame render (DSF 2). Re-run after any interruption: frames already on disk are skipped.
cd "$(dirname "$0")/.."
OUT=renders/frames4k RESUME=1 DSF=2 node scripts/render.js frames 60 "${WORKERS:-2}" >> renders/render4k.log 2>&1
echo "EXIT $?" >> renders/render4k.log

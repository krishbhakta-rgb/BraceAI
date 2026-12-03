#!/usr/bin/env bash
# 3 independent browsers (one SwiftShader GPU process each), interleaved 3 s chunks, resumable.
cd "$(dirname "$0")/.."  # run from scripts/ or work/
TOTAL=34.94; LANES=${LANES:-3}; CH=3
lane() { local k=$1 i=0
  for s in $(seq 0 $CH 34); do
    if [ $((i % LANES)) -eq $k ]; then
      e=$(python3 -c "print(min($s+$CH,$TOTAL))")
      OUT=renders/frames4k SKIP_EXISTING=1 T_START=$s T_END=$e DSF=2 NODE_PATH=/opt/node-tools/node_modules \
        node scripts/render.js frames 60 1 >> work/render4k_lane$k.log 2>&1
    fi; i=$((i+1)); done; }
for k in $(seq 0 $((LANES-1))); do lane $k & done; wait
echo ALLDONE

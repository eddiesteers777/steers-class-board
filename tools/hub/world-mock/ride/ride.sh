#!/bin/bash
# Only three browsers at a time on this computer (the same lock as tools/hub/hall/cam.sh): wait for a free place, then take the pictures (ride.mjs).
D="$(cd "$(dirname "$0")" && pwd)"; L=/tmp/hall-cam; mkdir -p $L
for try in $(seq 1 600); do for s in 1 2 3; do exec 9>$L/$s; if flock -n 9; then timeout ${RIDE_TIMEOUT:-500} node "$D/ride.mjs" "$@"; exit $?; fi; exec 9>&-; done; sleep 1; done; echo "no free browser"; exit 1

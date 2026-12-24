#!/bin/bash
# Mock-up only. Only three browsers at a time on this computer: wait for a free place (the same locks as tools/hub/hall/cam.sh), then take the town's pictures.
D="$(cd "$(dirname "$0")" && pwd)"; L=/tmp/hall-cam; mkdir -p $L
for try in $(seq 1 800); do for s in 1 2 3; do exec 9>$L/$s; if flock -n 9; then timeout 600 node "$D/shoot.mjs" "$@"; exit $?; fi; exec 9>&-; done; sleep 0.7; done; echo "no free browser"; exit 1

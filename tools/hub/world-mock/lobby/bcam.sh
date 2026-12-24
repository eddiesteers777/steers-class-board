#!/bin/bash
D="$(cd "$(dirname "$0")" && pwd)"; L=/tmp/hall-cam; mkdir -p $L
for try in $(seq 1 600); do for s in 1 2 3; do exec 9>$L/$s; if flock -n 9; then timeout 200 node "$D/bcam.mjs" "$@"; exit $?; fi; exec 9>&-; done; sleep 1; done; echo "no free browser"; exit 1

#!/bin/bash
# Only two browsers at a time on this computer: wait for a free place, then take pictures.
D="$(cd "$(dirname "$0")" && pwd)"; L=/tmp/hall-cam; mkdir -p $L
for try in $(seq 1 400); do for s in 1 2; do exec 9>$L/$s; if flock -n 9; then timeout 90 node "$D/tour.mjs" "$@"; exit $?; fi; exec 9>&-; done; sleep 0.7; done; echo "no free browser"; exit 1

#!/bin/bash
# Three browsers at once on this computer: wait for a free place, then run the fair page's test (page-e2e.mjs beside this file, same arguments).
D="$(cd "$(dirname "$0")" && pwd)"; L=/tmp/hall-cam; mkdir -p $L
for try in $(seq 1 900); do for s in 1 2 3; do exec 9>$L/$s; if flock -n 9; then timeout 400 node "$D/${PAGE:-page-e2e.mjs}" "$@"; exit $?; fi; exec 9>&-; done; sleep 0.7; done; echo "no free browser"; exit 1

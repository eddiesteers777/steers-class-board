#!/bin/bash
# town.mjs with the same three browser places as shoot.sh.
D="$(cd "$(dirname "$0")" && pwd)"; mkdir -p /tmp/hall-cam
for try in $(seq 1 900); do for s in 1 2 3; do exec 9>/tmp/hall-cam/$s; if flock -n 9; then timeout 300 node "$D/town.mjs" "$@"; exit $?; fi; exec 9>&-; done; sleep 0.7; done; echo "no free browser"; exit 1

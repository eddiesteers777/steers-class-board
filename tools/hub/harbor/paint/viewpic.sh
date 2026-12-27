#!/bin/bash
# Retake art/harbor/paintview.webp (viewpic.mjs beside this file), waiting for one of the three browsers this computer can take. Needs Python with Pillow for the last step.
#   bash tools/hub/harbor/paint/viewpic.sh
set -e; D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../../.."; T=$(mktemp -d); L=/tmp/hall-cam; mkdir -p $L
ok=""; for try in $(seq 1 900); do for s in 1 2 3; do exec 9>$L/$s; if flock -n 9; then timeout 300 node "$D/viewpic.mjs" "$T/view.png" && ok=1; break 2; fi; exec 9>&-; done; sleep 0.7; done
[ -n "$ok" ] || { echo "no picture"; exit 1; }
python3 -c "from PIL import Image; Image.open('$T/view.png').convert('RGB').save('$R/art/harbor/paintview.webp', quality=80, method=6)"
ls -l "$R/art/harbor/paintview.webp"; echo "art/harbor/paintview.webp retaken: raise its ?v= wherever it is loaded"

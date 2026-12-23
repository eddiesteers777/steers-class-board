#!/bin/bash
# Retake what shows through the Arcade's own doors when you stand outside them in My Path (art/hall/inside.webp, used by js/coast3d.js): the real hall, photographed with nobody
# signed in, so no names and nobody's work are in it. Needs Python with Pillow.
#   bash tools/hub/hall/doorpic.sh        then raise its ?v= in js/coast3d.js
set -e; D="$(cd "$(dirname "$0")" && pwd)"; T=$(mktemp -d)
QUERY="coast=8th&you=0" bash "$D/cam.sh" "$T" 2400 1500 'c=h.place(-296,364,-Math.PI/2+0.62,0);run(1)'
python3 -c "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').crop((816, 312, 1728, 1224)).resize((640, 640), Image.LANCZOS).save(sys.argv[2], quality=82, method=6)" "$T/c.png" "$D/../../../art/hall/inside.webp"

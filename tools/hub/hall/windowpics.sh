#!/bin/bash
# Retake the rooms seen through the Arcade's and the Wardrobe's windows from outside (art/hall/windows.webp, used by js/coast3d.js): the real rooms, photographed.
# Top row: the hall as its high windows show it. Bottom row: the Wardrobe's hats, the Wardrobe's clothes, the hall from floor to ceiling. Needs Python with Pillow.
#   bash tools/hub/hall/windowpics.sh        then raise its ?v= in js/coast3d.js
set -e; D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; T=$(mktemp -d)
QUERY="coast=8th" bash "$D/cam.sh" "$T" 2400 1350 'ward=await h.ready("ward"); visit("ward"); run(20)' 'w3=h.place(0,700,1.42,0.02);run(6)' 'w4=h.place(0,700,-1.42,0.02);run(6)' &
QUERY="coast=8th" bash "$D/cam.sh" "$T" 2400 1350 'h2=h.place(-300,110,-Math.PI/2,0.1);run(6);h.P.y=220;run(1)' 'h3=h.place(-300,-100,-Math.PI/2,0);run(6);h.P.y=130;run(1)' & wait
python3 "$D/windowpics.py" "$T" png "$R/art/hall/windows.webp"

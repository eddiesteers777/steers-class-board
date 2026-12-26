#!/bin/bash
# The pictures behind the words while a place opens (js/crossing.js PICS): art/harbor/{arcade,ward,town,ferry,fair}.webp, taken from the real town (QUEUE 375). After a change to how the town
# looks: bash tools/hub/harbor/art.sh, look at them, and raise their ?v= in js/crossing.js.   Give another folder to only look:  art.sh /tmp/somewhere
# karts.webp is not made here: it is a picture from tools/hub/kart/play.sh (SIZE=1600x900, High, a race on the harbor loop 5.4 seconds in; js/hub.js openKarts).
cd "$(dirname "$0")/../../.."; OUT=${1:-art/harbor}; T=$(mktemp -d); mkdir -p "$OUT"
QUERY="real=1" bash tools/hub/hall/cam.sh $T 1600 900 'w=await h.ready("town");h.detail(0);window.at=async(x,z,yaw)=>{await h.place(x,z,yaw+Math.PI);run(40);await h.place(x,z,yaw);h.frame(9e5,.001);};return 1' 'arcade=await at(-40,900,0.05)' 'ward=await at(-40,1590,Math.PI-0.05)' 'town=await at(-600,1252,-Math.PI/2)' 'ferry=await at(-600,1640,0.95)' | cut -c1-90
python3 - "$T" "$OUT" <<'PY'
import sys
from PIL import Image
for n in ("arcade", "ward", "town", "ferry"):
    Image.open(f"{sys.argv[1]}/{n}.png").convert("RGB").resize((1280, 720), Image.LANCZOS).save(f"{sys.argv[2]}/{n}.webp", quality=72, method=6)
PY
# the fair, from its own island (QUEUE 387): its landing and gate, as they look from the water
bash tools/hub/fair/world.sh shoot "$T" 0 'fair={"p":[-250,190,2230],"t":[60,215,900],"fov":50}' | cut -c1-90 && python3 -c 'import sys; from PIL import Image; Image.open(sys.argv[1] + "/fair-high.jpg").convert("RGB").save(sys.argv[2] + "/fair.webp", quality=72, method=6)' "$T" "$OUT"
ls -la "$OUT"; rm -rf "$T"

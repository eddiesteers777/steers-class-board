#!/bin/bash
# Retake the picture in the hall's high windows (art/hall/seaview.webp): the way to the lighthouse as seen from just outside them (js/hallWins.js VIEW).
# Run it again whenever the outside changes. Needs Python with Pillow for the last step.
#   bash tools/hub/hall/viewpic.sh
set -e; D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; T=$(mktemp -d)
OUT='await h.ready("light"); h.place(-190,364,Math.PI/2); run(30); visit("light"); h.back(); settle(); h.place(-444,364,Math.PI/2,0.02); run(260);'
SHOT='const V=(await import("/js/hallWins.js?v=1")).VIEW; for(let i=0;i<2;i++){Object.assign(h.P,{x:V.x,y:V.y,z:V.z,yaw:Math.PI/2,pitch:V.pitch,fov:V.fov,sx:0,sy:0}); h.frame(0,0.0001);}'
QUERY="coast=8th" bash "$D/cam.sh" "$T" 2400 800 "sea=$OUT $SHOT"
python3 -c "from PIL import Image; Image.open('$T/sea.png').convert('RGB').resize((1600,533), Image.LANCZOS).save('$R/art/hall/seaview.webp', quality=80, method=6)"
echo "art/hall/seaview.webp retaken: raise its ?v= in js/hallPlace.js"

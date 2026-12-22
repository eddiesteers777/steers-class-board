# Wickwood's pictures

The map, trees, lamps and finds in Wickwood are drawn once here from our own shapes (`js/shape3d.js`, the code behind the
students' 3D characters) and saved as small files in `art/wick`. During a game a Chromebook only moves finished pictures.

    python3 ground.py            # the painted ground, /tmp/wick/paint.png (needs numpy and pillow)
    node bake.mjs                # every standing thing, and the ground with its grass and shadows, /tmp/wick/*.png
    python3 pack.py              # writes art/wick/ground.webp, things.webp and js/wickArt.js

`js/wickMap.js` says where things stand; `props.js` says what they look like. Change either, then run all three.
bake.mjs needs playwright-core and @sparticuz/chromium (LIB points at the folder that has them).

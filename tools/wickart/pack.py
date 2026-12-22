"""Packs /tmp/wick/*.png into art/wick (ground.webp, things.webp) and js/wickArt.js (where each picture is)."""
import json, os
from PIL import Image, ImageEnhance
O = "/tmp/wick/"; here = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(here, "..", ".."); os.makedirs(R + "/art/wick", exist_ok=True)
pop = lambda im, s, c: ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(s)).enhance(c)
g = Image.new("RGB", (2400, 1600))
if os.path.exists(O + "g-0-0.png"):
    for y in range(0, 1600, 400):
        for x in range(0, 2400, 600): g.paste(Image.open(f"{O}g-{x}-{y}.png").convert("RGB").resize((600, 400), Image.LANCZOS), (x, y))
    pop(g, 1.12, 1.06).save(R + "/art/wick/ground.webp", quality=80, method=6)
m = json.load(open(O + "meta.json")); W = 1536; x = y = rh = 0; at = {}; tiles = []
for k, v in sorted(m.items(), key=lambda q: -q[1]["h"]):
    t = Image.open(f"{O}t-{k}.png").convert("RGBA"); a = t.getchannel("A"); rgb = pop(t.convert("RGB"), 1.28, 1.1); t = Image.merge("RGBA", (*rgb.split(), a)); q = 2 if k in ("cap", "gem", "lily", "star") else 1.5; w, h = round(v["w"] * q), round(v["h"] * q)
    pm = Image.new("RGBA", t.size); pm = Image.composite(t, Image.new("RGBA", t.size, (0, 0, 0, 0)), a.point(lambda z: 255 if z else 0)).resize((w, h), Image.LANCZOS)
    if x + w > W: x = 0; y += rh + 2; rh = 0
    tiles.append((pm, x, y)); at[k] = [x, y, w, h, v["ax"], v["ay"], q]; x += w + 2; rh = max(rh, h)
sheet = Image.new("RGBA", (W, y + rh)); [sheet.paste(t, (a, b)) for t, a, b in tiles]; sheet.save(R + "/art/wick/things.webp", quality=88, method=6)
open(R + "/js/wickArt.js", "w").write("/* Anchor Board — where each picture sits in art/wick/things.webp: [x, y, width, height, foot x, foot y, pixels per map step]. Written by tools/wickart/pack.py. */\nexport const ART = " + json.dumps(at, separators=(",", ":")) + ";\n")
print(sheet.size, {f: os.path.getsize(R + "/art/wick/" + f) // 1024 for f in os.listdir(R + "/art/wick")})

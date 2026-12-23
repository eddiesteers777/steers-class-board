"""Packs /tmp/raidart/mast-*.png into art/mast (things.webp, walls.webp) and js/mastArt.js (where each picture is)."""
import glob, json, os
from PIL import Image, ImageEnhance
O = os.environ.get("RAID_OUT", "/tmp/raidart"); here = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(here, "..", ".."); os.makedirs(R + "/art/mast", exist_ok=True)
WALLS = ["inside", "hull"]; SOFT = {"bigsail": 44, "cloud1": 40, "cloud2": 40, "cloud3": 40, "inside": 56, "hull": 56, "mast": 64, "shroud": 56, "nest": 80, "anchor": 72, "wheel": 72, "cratepile": 72}   # pixels a block (the rest 80)
at = {}; tiles = []
for f in glob.glob(O + "/mast-*.png"):
    k = os.path.basename(f)[5:-4]; w, up, down = json.load(open(f[:-4] + ".json")); im = Image.open(f).convert("RGBA"); q = SOFT.get(k, 80)
    r, g, b, a = im.split(); rgb = ImageEnhance.Contrast(ImageEnhance.Color(Image.merge("RGB", (r, g, b))).enhance(1.12)).enhance(1.04); im = Image.merge("RGBA", (*rgb.split(), a))
    pm = Image.composite(im, Image.new("RGBA", im.size, (0, 0, 0, 0)), a.point(lambda z: 255 if z else 0)).resize((round(w * q), round((up + down) * q)), Image.LANCZOS)
    ax, ay = w / 2 * q, up * q
    if k not in WALLS + ["deck", "mast", "shroud"]: x0, y0, x1, y1 = pm.getchannel("A").point(lambda z: 255 if z > 6 else 0).getbbox(); pm = pm.crop((x0, y0, x1, y1)); ax -= x0; ay -= y0
    tiles.append((k, pm, round(ax, 1), round(ay, 1), q))
walls = Image.new("RGB", (sum(t[1].width for t in tiles if t[0] in WALLS), 700)); x = 0
for k, pm, ax, ay, q in tiles:
    if k in WALLS: walls.paste(pm.convert("RGB"), (x, 0)); at[k] = [x, 0, pm.width, pm.height, ax, ay, q]; x += pm.width
walls.save(R + "/art/mast/walls.webp", quality=80, method=6)
W = 1792; x = y = rh = 0; put = []
for k, pm, ax, ay, q in sorted((t for t in tiles if t[0] not in WALLS), key=lambda t: -t[1].height):
    if x + pm.width > W: x = 0; y += rh + 2; rh = 0
    put.append((pm, x, y)); at[k] = [x, y, pm.width, pm.height, ax, ay, q]; x += pm.width + 2; rh = max(rh, pm.height)
s = Image.new("RGBA", (W, y + rh)); [s.paste(p, (a, b)) for p, a, b in put]; s.save(R + "/art/mast/things.webp", quality=86, method=6)
open(R + "/js/mastArt.js", "w").write("/* Anchor Board — where each Crow's Nest picture is: [x, y, width, height, foot x, foot y, pixels a block]. inside and hull are in art/mast/walls.webp, the rest in things.webp. Written by tools/raidart/mastpack.py. */\nexport const ART = " + json.dumps(at, separators=(",", ":")) + ";\n")
print(s.size, walls.size, {f: os.path.getsize(R + "/art/mast/" + f) // 1024 for f in os.listdir(R + "/art/mast")})

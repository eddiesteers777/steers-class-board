"""Packs /tmp/raidart/cove-*.png and fly-*.png into art/cove (map1..5.webp, maps.webp, defense.webp, balloons.webp) and js/coveArt.js (where each picture is)."""
import glob, json, os, sys
from PIL import Image, ImageEnhance
O = os.environ.get("RAID_OUT", "/tmp/raidart"); R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); os.makedirs(R + "/art/cove", exist_ok=True)
def clean(im): r, g, b, a = im.convert("RGBA").split(); rgb = ImageEnhance.Color(Image.merge("RGB", (r, g, b))).enhance(1.08); return Image.composite(Image.merge("RGBA", (*rgb.split(), a)), Image.new("RGBA", im.size, (0, 0, 0, 0)), a.point(lambda z: 255 if z else 0))
for k in (1, 2, 3, 4, 5):
    f = O + "/cove-map%d.png" % k
    if os.path.exists(f):
        im = Image.open(f).convert("RGB")
        if im.width >= 1736: im.resize((1736, 1064), Image.LANCZOS).save(R + "/art/cove/map%d.webp" % k, quality=76, method=6)
T = [Image.open(R + "/art/cove/map%d.webp" % k).convert("RGB").crop((330, 120, 1406, 944)).resize((320, 245), Image.LANCZOS) for k in (1, 2, 3, 4, 5) if os.path.exists(R + "/art/cove/map%d.webp" % k)]   # small ones, for picking a cove
if len(T) == 5: s = Image.new("RGB", (320, 1225)); [s.paste(im, (0, 245 * i)) for i, im in enumerate(T)]; s.save(R + "/art/cove/maps.webp", quality=74, method=6)
def sheet(tiles, name, W=2048, q=84):
    at = {}; x = y = rh = 0; put = []
    for k, im, ax, ay, s in sorted(tiles, key=lambda t: -t[1].height):
        if x + im.width > W: x = 0; y += rh + 2; rh = 0
        put.append((im, x, y)); at[k] = [x, y, im.width, im.height, round(ax, 1), round(ay, 1), round(s, 3)]; x += im.width + 2; rh = max(rh, im.height)
    o = Image.new("RGBA", (W, y + rh)); [o.paste(p, (a, b)) for p, a, b in put]; o.save(R + "/art/cove/" + name, quality=q, method=6); print(name, o.size, os.path.getsize(R + "/art/cove/" + name) // 1024, "K"); return at
def cut(im, ax, ay): b = im.getchannel("A").point(lambda z: 255 if z > 8 else 0).getbbox(); return im.crop(b), ax - b[0], ay - b[1]
def shrink(im, ax, ay, s, k): return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS), ax * k, ay * k, s * k
UNIT = 43.0   # how many of the game's pixels one unit of a defense's picture is
things = []; SH = .68   # drawn at 262 across, kept a little smaller: sharp on the Promethean, light on a Chromebook
for f in sorted(glob.glob(O + "/cove-*.png")):
    k = os.path.basename(f)[5:-4]
    if k.startswith("map"): continue
    im = clean(Image.open(f)); w, h = im.size
    if k == "lamp": q = (*cut(im, w / 2, h / 2 + .3 * max(w, h)), 2.6)
    elif k.endswith("-turn"): q = shrink(*cut(im, w / 2, h / 2), w / 1.2 / UNIT, .52)
    else: q = shrink(*cut(im, w / 2, h / 2 + (.79 - .5) * w), w / 2.08 / UNIT, SH)
    things.append((k, *q))
A = sheet(things, "defense.webp", q=80); fly = []
for f in sorted(glob.glob(O + "/fly-*.png")):   # each one's middle is the middle of its number, and its size is worked out in js/coveDraw.js
    im = clean(Image.open(f)); w, h = im.size; fly.append((os.path.basename(f)[4:-4], *cut(im, w / 2, h / 2), 1))
B = sheet(fly, "balloons.webp", 1024, 88)
open(R + "/js/coveArt.js", "w").write("/* Anchor Board — where each Lighthouse Defense picture is: [x, y, width, height, foot x, foot y, pixels to one of the game's]. THINGS are in art/cove/defense.webp, FLY (the balloons) in art/cove/balloons.webp. Written by tools/raidart/covepack.py. */\nexport const THINGS = " + json.dumps(A, separators=(",", ":")) + ";\nexport const FLY = " + json.dumps(B, separators=(",", ":")) + ";\n")

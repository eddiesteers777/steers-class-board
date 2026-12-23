"""Packs /tmp/raidart/cove-*.png into art/cove (map1..3.webp, things.webp, animals.webp) and js/coveArt.js (where each picture is).
The animals are Reef Builder's own (art/modes/cr-*.webp and the Kraken), made smaller and put on one sheet."""
import glob, json, os
from PIL import Image, ImageEnhance
O = os.environ.get("RAID_OUT", "/tmp/raidart"); R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); os.makedirs(R + "/art/cove", exist_ok=True)
def clean(im): r, g, b, a = im.convert("RGBA").split(); rgb = ImageEnhance.Color(Image.merge("RGB", (r, g, b))).enhance(1.08); return Image.composite(Image.merge("RGBA", (*rgb.split(), a)), Image.new("RGBA", im.size, (0, 0, 0, 0)), a.point(lambda z: 255 if z else 0))
for k in (1, 2, 3):
    f = O + "/cove-map%d.png" % k
    if os.path.exists(f): im = Image.open(f).convert("RGB"); im.resize((1736, 1064), Image.LANCZOS).save(R + "/art/cove/map%d.webp" % k, quality=76, method=6)
def sheet(tiles, name, W=1024):
    at = {}; x = y = rh = 0; put = []
    for k, im, ax, ay, q in sorted(tiles, key=lambda t: -t[1].height):
        if x + im.width > W: x = 0; y += rh + 2; rh = 0
        put.append((im, x, y)); at[k] = [x, y, im.width, im.height, round(ax, 1), round(ay, 1), q]; x += im.width + 2; rh = max(rh, im.height)
    s = Image.new("RGBA", (W, y + rh)); [s.paste(p, (a, b)) for p, a, b in put]; s.save(R + "/art/cove/" + name, quality=86, method=6); print(name, s.size, os.path.getsize(R + "/art/cove/" + name) // 1024, "K"); return at
def cut(im, ax, ay): b = im.getchannel("A").point(lambda z: 255 if z > 8 else 0).getbbox(); return im.crop(b), ax - b[0], ay - b[1]
things = []
for f in sorted(glob.glob(O + "/cove-*.png")):
    k = os.path.basename(f)[5:-4]
    if k.startswith("map"): continue
    im = clean(Image.open(f)); w, h = im.size
    ax, ay = w / 2, (h / 2 + (0.77 - 0.5) * w) if k != "lamp" else h / 2 + 0.3 * max(w, h)   # where the middle of its foot stands
    things.append((k, *cut(im, ax, ay), 3.3 if k != "lamp" else 2.6))
A = sheet(things, "things.webp"); beasts = []
for k, src, w in [(n, "modes/cr-%s.webp" % n, 150) for n in ("crab", "clown", "turtle", "octo", "dolphin", "shark")] + [("whale", "modes/cr-whale.webp", 200), ("kraken", "modes/kraken.webp", 240)]:
    im = Image.open(R + "/art/" + src).convert("RGBA"); im = im.crop(im.getchannel("A").getbbox()); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); beasts.append((k, im, w / 2, im.height * .62, 1))
B = sheet(beasts, "animals.webp", 640)
open(R + "/js/coveArt.js", "w").write("/* Anchor Board — where each Countdown Cove picture is: [x, y, width, height, foot x, foot y, pixels to one of the game's]. THINGS are in art/cove/things.webp, ANIMALS in art/cove/animals.webp. Written by tools/raidart/covepack.py. */\nexport const THINGS = " + json.dumps(A, separators=(",", ":")) + ";\nexport const ANIMALS = " + json.dumps(B, separators=(",", ":")) + ";\n")

"""Turn the finished mode renders into the small .webp files the site loads (art/modes), and make the five pictures on
the Remote's mode picker. Run after isles_map.py, isles.py, water.py, critters.py, boss.py and sea.py's reef()."""
import json, os; from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
SRC = os.environ.get("RAID_OUT", "/tmp/raidart"); ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."); OUT = os.path.join(ROOT, "art/modes"); os.makedirs(OUT, exist_ok=True)
SIZE = {"isles": 1600, "isles-deco": 1600, "storm": 1600, "reef": 1600, "trench": 1500, "kraken": 900, "ship": 800, "arm": 300,
    "cr-coral": 300, "cr-clown": 280, "cr-crab": 280, "cr-turtle": 300, "cr-octo": 280, "cr-dolphin": 320, "cr-shark": 360, "cr-whale": 400, "fi-pearl": 200, "fi-gem": 200, "fi-cup": 200, "fi-bottle": 200}
FLAT = {"isles", "storm", "reef", "trench"}; tot = 0
def load(n): return Image.open(os.path.join(SRC, n + ".png")).convert("RGBA")
def save(im, n, q=84):
    global tot
    p = os.path.join(OUT, n + ".webp"); im.save(p, "WEBP", quality=q, method=6); tot += os.path.getsize(p)
for n, w in SIZE.items():
    im = load(n)
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    save(im.convert("RGB") if n in FLAT else im, n, 80 if n in FLAT else 84)
# The picker's pictures, 480 x 300.
W, H = 480, 300
def cover(im, x=.5, y=.5):
    k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); a, b = round((im.width - W) * x), round((im.height - H) * y); return im.crop((a, b, a + W, b + H)).convert("RGBA")
def put(bg, im, cx, cy, w, rot=0, flip=False):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; im = im.rotate(rot, Image.BICUBIC, expand=True)
    pad = Image.new("RGBA", (im.width + 40, im.height + 40)); sh = Image.new("RGBA", im.size, (2, 14, 34, 0)); sh.putalpha(im.getchannel("A").point(lambda q: int(q * .5))); pad.paste(sh, (20, 26)); pad = pad.filter(ImageFilter.GaussianBlur(7)); pad.alpha_composite(im, (20, 20))
    lay = Image.new("RGBA", bg.size); lay.paste(pad, (round(cx - pad.width / 2), round(cy - pad.height / 2))); bg.alpha_composite(lay)
def raid(n): return Image.open(os.path.join(ROOT, "art/raid", n + ".webp")).convert("RGBA")
c = ImageEnhance.Brightness(cover(raid("sea"), .5, .4)).enhance(.8); put(c, raid("door-gold"), 240, 146, 236); put(c, raid("coin"), 118, 238, 62, 12); put(c, raid("coin"), 372, 246, 74, -14); put(c, raid("coin"), 330, 262, 48); save(c.convert("RGB"), "card-vault")
def path(d): return [tuple(float(v) for v in p.split()) for p in d.replace("M", "").replace("Z", "").split("L")]
J = json.load(open(os.path.join(SRC, "isles.json"))); full = load("isles"); k = full.width / 1000; tint = Image.new("RGBA", full.size, (255, 255, 255, 255)); dr = ImageDraw.Draw(tint)
COL = ["#8B4DF0", "#1F66E5", "#E5402F", "#249B4B", "#F09A14"]; own = [1, 1, 2, None, 0, 0, None, 0, 2, 2, 2, 2, 3, 3, 1, None, 3, 4, 3, 4, 4, 4, None, 4]
import re; src = open(os.path.join(ROOT, "js/islandMap.js")).read(); ds = re.findall(r'"nb": \[[^\]]*\], "d": "([^"]+)"', src.split("LANDS")[1].split("HARBORS")[0])
for i, d in enumerate(ds):
    if own[i] is not None: dr.polygon([(x * k, y * k) for x, y in path(d)], fill=COL[own[i]])
from PIL import ImageChops
m = ImageChops.multiply(full.convert("RGB"), tint.convert("RGB")).convert("RGBA"); m.alpha_composite(load("isles-deco").resize(full.size, Image.LANCZOS)); save(cover(m.crop((round(.03 * m.width), 0, round(.68 * m.width), round(.73 * m.height)))).convert("RGB"), "card-grab")
c = cover(load("storm"), .5, .5); put(c, load("kraken"), 318, 128, 300); put(c, load("arm"), 50, 200, 96); put(c, load("ship"), 142, 206, 190); save(c.convert("RGB"), "card-kraken")
c = cover(load("reef"), .5, .7)
for n, x, y, w, f in [("cr-whale", 316, 86, 220, 0), ("cr-turtle", 120, 92, 118, 0), ("cr-clown", 214, 178, 112, 0), ("cr-octo", 380, 214, 118, 0), ("cr-coral", 84, 240, 130, 0), ("cr-dolphin", 250, 262, 130, 0)]: put(c, load(n), x, y, w, 0, bool(f))
save(c.convert("RGB"), "card-reef")
c = cover(load("trench"), .5, .9); put(c, raid("sub-ocean"), 226, 116, 178, -8); put(c, load("fi-gem"), 372, 196, 66, 10); put(c, load("fi-pearl"), 96, 214, 74); put(c, raid("chest-open"), 250, 240, 128); save(c.convert("RGB"), "card-dive")
print("total KB", tot // 1024)

"""Turn the finished renders into the small .webp files the board loads (art/raid)."""
import os, sys; from PIL import Image
SRC = os.environ.get("RAID_OUT", "/tmp/raidart"); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../art/raid"); os.makedirs(OUT, exist_ok=True)
SIZE = {"sea": 1200, "kelp": 160, "fish": 420, "glass": 200, "prop": 64, "crown": 200, "coin": 128, "vault-in": 900, "podium": 1500, "wheel": 420, "bolt": 48, "shield": 480, "chest-closed": 560, "chest-ajar": 560, "chest-open": 560}
tot = 0
for f in sorted(os.listdir(SRC)):
    n = f[:-4]
    if not f.endswith(".png") or n == "sea-raw": continue
    im = Image.open(os.path.join(SRC, f)); w = SIZE.get(n, 440 if n.startswith("sub-") else 720)
    if im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im = im.convert("RGB") if n == "sea" else im; p = os.path.join(OUT, n + ".webp"); im.save(p, "WEBP", quality=84, method=6); tot += os.path.getsize(p)
print("total KB", tot // 1024)

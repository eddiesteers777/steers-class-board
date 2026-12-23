"""Puts the four pictures of tools/hub/hall/windowpics.sh on one sheet: python3 windowpics.py DIR png|jpg OUT.webp"""
import sys
from PIL import Image
d, ext, out = sys.argv[1:4]
pic = lambda n: Image.open(f"{d}/{n}.{ext}").convert("RGB")
def cut(im, x0, y0, x1, y1, w, h): return im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS)
W, TOP, LOW = 2304, 480, 512
sheet = Image.new("RGB", (W, TOP + LOW))
sheet.paste(cut(pic("h2"), 0, 290, 2400, 790, W, TOP), (0, 0))
for i, (n, x0, k) in enumerate((("w3", 190, 1340), ("w4", 190, 1340), ("h3", 260, 1170))): sheet.paste(cut(pic(n), x0, 0, x0 + k * 3 // 2, k, 768, LOW), (i * 768, TOP))
sheet.save(out, quality=80, method=6)

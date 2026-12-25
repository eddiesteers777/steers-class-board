#!/usr/bin/env python3
"""What the main lobby is made of (js/lobbySkin.js), made from numbers: polished marble, carved plaster, brushed brass and a navy damask of anchors and compass stars, beside the
board game room's own wood, leather, wool and lacquer (tools/hub/den/skins.py). Each is 512 x 512 and repeats without a seam. Left half: how light it is (mid grey leaves a
shape's own color as it is). Right half: how high each point is; the page works the slopes out of it.
    python3 tools/hub/harbor/lobby/skins.py      (needs numpy, Pillow)  ->  art/harbor/lobbyskin.webp      Raise its ?v= in js/lobbySkin.js after running it."""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "den"))
from skins import N, X, Y, noise, bend, blur, step, wood, leather, wool, lacquer  # noqa: E402
OUT = os.path.join(HERE, "..", "..", "..", "..", "art", "harbor", "lobbyskin.webp")

def marble():    # soft clouds, a few long veins that fork, and hair-thin ones between them. A vein is where a slow field crosses the middle, so it keeps one width
    def vein(s, b, lo, hi, wide):
        w = lambda q, k: (noise(q, 2.6, 1, 24) - 0.5) * k
        v = bend(noise(s, b, lo, hi), w(s + 50, 0.16), w(s + 51, 0.16)) - 0.5; gx = (np.roll(v, -1, 1) - np.roll(v, 1, 1)) / 2; gy = (np.roll(v, -1, 0) - np.roll(v, 1, 0)) / 2
        return np.exp(-(np.abs(v) / (np.hypot(gx, gy) + 0.0009) / wide) ** 1.3)
    f = lambda s: step(0.3, 0.75, noise(s, 2.4, 1, 7)); cloud = noise(74, 2.8, 1, 14); big = vein(71, 3.4, 1, 10, 3.4) * f(77); soft = vein(71, 3.4, 1, 10, 15) * f(77); mid = vein(72, 3.0, 2, 20, 1.7) * f(78); hair = vein(73, 2.8, 3, 40, 1.0) * f(79)
    return blur(0.56 + 0.12 * (cloud - 0.5) - 0.20 * big - 0.07 * soft - 0.12 * mid - 0.06 * hair, 0.5), blur(0.5 + 0.06 * (cloud - 0.5), 1.5)
def plaster():   # cut stone rubbed smooth: a fine tooth, faint pits
    a = noise(81, 1.7, 2, 90); g = noise(82, 0.4, 50, 256); c = noise(83, 2.4, 1, 8); return 0.52 + 0.07 * (a - 0.5) + 0.05 * (g - 0.5) + 0.08 * (c - 0.5), blur(0.5 + 0.25 * (a - 0.5) + 0.18 * (g - 0.5), 0.8)
def brushed():   # hairlines along it, worn bright in places
    s = noise(91, 0.5, 20, 256, 1, 40); c = noise(92, 2.3, 1, 10); return 0.50 + 0.13 * (s - 0.5) + 0.14 * (c - 0.5), blur(0.5 + 0.22 * (s - 0.5) + 0.1 * (c - 0.5), 0.6)
def damask():    # anchors in a ring of rope, and eight-pointed stars, a shade lighter and slightly raised, on a woven ground
    k = 4; M = N * k // 2; im = Image.new("L", (M, M), 0); d = ImageDraw.Draw(im)
    def anchor(cx, cy, s):
        ln = lambda p, w: d.line(p, fill=255, width=int(w), joint="curve"); d.ellipse([cx - s * .12, cy - s * .62, cx + s * .12, cy - s * .38], outline=255, width=int(s * .07)); ln([(cx, cy - s * .38), (cx, cy + s * .5)], s * .085); ln([(cx - s * .24, cy - s * .2), (cx + s * .24, cy - s * .2)], s * .075)
        d.arc([cx - s * .46, cy - s * .40, cx + s * .46, cy + s * .52], 12, 168, fill=255, width=int(s * .085)); [d.polygon([(cx + q * s * .54, cy + s * .02), (cx + q * s * .34, cy + s * .14), (cx + q * s * .52, cy + s * .28)], fill=255) for q in (1, -1)]
        for i in range(28): a = i * 2 * np.pi / 28; x, y, r = cx + s * .86 * np.cos(a), cy + s * .86 * np.sin(a), s * .055; d.ellipse([x - r, y - r, x + r, y + r], fill=220)
    def star(cx, cy, s): d.polygon([(cx + np.sin(i * np.pi / 8) * r, cy - np.cos(i * np.pi / 8) * r) for i in range(16) for r in [s * (1 if i % 4 == 0 else .62 if i % 2 == 0 else .24)]], fill=255)
    for x in (0, 1): 
        for y in (0, 1): star(x * M, y * M, M * .17)
    star(M / 2, M / 2, M * 0.0); anchor(M / 2, M / 2, M * .27)
    m = np.asarray(im.resize((N // 2, N // 2), Image.LANCZOS)).astype(np.float64) / 255; m = np.tile(m, (2, 2)); lin = 0.5 * noise(101, 0.4, 30, 256, 1, 12) + 0.5 * noise(102, 0.4, 30, 256, 12, 1); c = noise(103, 2.4, 1, 6)
    return 0.44 + 0.20 * m + 0.08 * (lin - 0.5) + 0.05 * (c - 0.5), blur(0.35 + 0.4 * m + 0.16 * (lin - 0.5), 0.8)

if __name__ == "__main__":
    im = np.concatenate([np.concatenate([np.clip(p, 0, 1) for p in f()], 1) for f in (marble, plaster, wood, leather, wool, brushed, lacquer, damask)], 0)
    Image.fromarray((im * 255 + 0.5).astype(np.uint8)).convert("RGB").save(OUT, quality=70, method=6); print(OUT, im.shape, os.path.getsize(OUT)); 
    if len(sys.argv) > 1: Image.fromarray((im * 255).astype(np.uint8)).resize((1024 // 2, im.shape[0] // 2)).save(sys.argv[1])

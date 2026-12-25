#!/usr/bin/env python3
"""What the board game room is made of (js/denSkin.js), made from numbers: polished wood, brick, leather, woven wool, hewn stone, wallpaper, lacquer. Each is 512 x 512 and
repeats without a seam. Left half: how light it is (mid grey leaves a shape's own color as it is). Right half: how high each point is; the page works the slopes out of it.
    python3 tools/hub/den/skins.py      (needs numpy, Pillow)  ->  art/hall/denskin.webp      Raise its ?v= in js/denSkin.js after running it."""
import os
import numpy as np
from PIL import Image, ImageDraw

N = 512
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "art", "hall", "denskin.webp")
Y, X = np.mgrid[0:N, 0:N].astype(np.float64) / N
fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.fftfreq(N)[None, :] * N
def norm(a): lo, hi = np.percentile(a, 0.5), np.percentile(a, 99.5); return np.clip((a - lo) / (hi - lo + 1e-9), 0, 1)
def noise(seed, beta=2.0, lo=1, hi=256, ax=1.0, ay=1.0):
    r = np.random.default_rng(seed); f = np.sqrt((fx * ax) ** 2 + (fy * ay) ** 2); f[0, 0] = 1; k = f ** (-beta / 2) * (f >= lo) * np.exp(-(f / hi) ** 2); k[0, 0] = 0
    return norm(np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * k)))
def bend(a, dx, dy):
    u, v = ((X + dx) % 1) * N, ((Y + dy) % 1) * N; i, j = np.floor(u).astype(int), np.floor(v).astype(int); p, q = u - i, v - j; i, j = i % N, j % N; i2, j2 = (i + 1) % N, (j + 1) % N
    return (a[j, i] * (1 - p) + a[j, i2] * p) * (1 - q) + (a[j2, i] * (1 - p) + a[j2, i2] * p) * q
def blur(a, s): return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s / N) ** 2 * (fx ** 2 + fy ** 2))))
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cells(seed, g, jitter=0.9):
    r = np.random.default_rng(seed); P = [((i + 0.5 + (r.random() - 0.5) * jitter) / g, (j + 0.5 + (r.random() - 0.5) * jitter) / g) for j in range(g) for i in range(g)]; d1 = np.full((N, N), 9.0); d2 = d1.copy()
    for px, py in P: a = np.abs(X - px); a = np.minimum(a, 1 - a); b = np.abs(Y - py); b = np.minimum(b, 1 - b); d = np.hypot(a, b); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return d1 * g, d2 * g

def wood():      # the grain runs up the tile: long flames of late wood, fine pores along them
    w = noise(3, 3.0, 1, 5, 1.0, 5.0) - 0.5; q = noise(4, 2.6, 1, 14, 1.0, 9.0) - 0.5; u = X * 13 + w * 4.4 + q * 0.8
    ring = u % 1; late = step(0.35, 0.93, ring) * (1 - step(0.93, 1.0, ring)); fine = noise(5, 0.7, 20, 256, 1.0, 26.0); pore = step(0.80, 0.93, noise(6, 0.3, 40, 256, 1.0, 16.0)) * (0.4 + 0.6 * late); cloud = noise(7, 2.4, 1, 8, 1, 2.5); fleck = noise(8, 1.0, 14, 120, 3.0, 1.0)
    return 0.60 - 0.17 * late + 0.10 * (fine - 0.5) - 0.07 * pore + 0.10 * (cloud - 0.5) + 0.035 * (fleck - 0.5), blur(0.62 - 0.10 * late - 0.28 * pore + 0.12 * (fine - 0.5), 0.6)
def brick():     # fired clay: specks, dents, a sandy skin
    a = noise(11, 1.6, 2, 90); g = noise(12, 0.2, 60, 256); d1, _ = cells(13, 24); pit = (1 - step(0.06, 0.26, d1 + 0.4 * (noise(14, 1.5, 6, 80) - 0.5))) * noise(16, 1.0, 4, 40); c = noise(15, 2.2, 1, 9)
    return 0.52 + 0.20 * (a - 0.5) + 0.13 * (g - 0.5) - 0.10 * pit + 0.14 * (c - 0.5), blur(0.55 + 0.32 * (a - 0.5) + 0.20 * (g - 0.5) - 0.42 * pit, 0.7)
def leather():   # small pebbles with creases between them, worn paler where they stand up
    j = noise(21, 2, 3, 40); k = noise(23, 2, 3, 40); d1, d2 = cells(22, 30); e = bend(step(0.02, 0.36, d2 - d1), 0.012 * (j - 0.5), 0.012 * (k - 0.5)); w = noise(24, 2.4, 1, 10)
    return 0.47 + 0.11 * (e - 0.5) + 0.13 * (w - 0.5) + 0.05 * (noise(25, 0.5, 40, 256) - 0.5), blur(0.35 + 0.5 * e, 1.1)
def wool():      # over and under, thick yarn, a little fuzz
    n = 34; a, b = X * n, Y * n; s = (np.floor(a) + np.floor(b)) % 2; px, py = a % 1 - 0.5, b % 1 - 0.5; along = np.where(s > 0, px, py); across = np.where(s > 0, py, px); h = np.clip(np.cos(along * np.pi), 0, 1) ** 0.8 * np.sqrt(np.clip(1 - (across * 2.05) ** 2, 0, 1)); tw = 0.5 + 0.5 * np.sin((along * 3 + across * 2.2) * np.pi * 2); fz = noise(31, 0.3, 50, 256); c = noise(32, 2.0, 1, 12)
    return 0.36 + 0.20 * h + 0.05 * tw * h + 0.11 * (fz - 0.5) + 0.09 * (c - 0.5), blur(0.15 + 0.65 * h + 0.10 * tw * h + 0.12 * (fz - 0.5), 0.6)
def stone():     # slate, split and rubbed down
    a = noise(41, 1.9, 1, 60, 1, 2.2); r = 1 - np.abs(2 * noise(42, 2.1, 2, 60) - 1); v = step(0.93, 0.995, r); g = noise(43, 0.5, 30, 256); lay = noise(44, 1.6, 2, 40, 0.6, 3.2)
    return 0.50 + 0.20 * (a - 0.5) + 0.10 * (g - 0.5) + 0.10 * v, blur(0.5 + 0.55 * (lay - 0.5) + 0.14 * (g - 0.5) - 0.1 * v, 0.8)
def paper():     # wallpaper: anchors and pawns in rows, a shade lighter and slightly raised, on a linen ground
    k = 4; im = Image.new("L", (N * k // 2, N * k // 2), 0); d = ImageDraw.Draw(im); S = N * k / 4
    def line(p, w): d.line(p, fill=255, width=int(w), joint="curve"); [d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255) for x, y in p]
    def anchor(cx, cy, s):
        d.ellipse([cx - s * .13, cy - s * .62, cx + s * .13, cy - s * .36], outline=255, width=int(s * .07)); line([(cx, cy - s * .36), (cx, cy + s * .5)], s * .085); line([(cx - s * .24, cy - s * .18), (cx + s * .24, cy - s * .18)], s * .075)
        d.arc([cx - s * .46, cy - s * .40, cx + s * .46, cy + s * .52], 12, 168, fill=255, width=int(s * .085)); [d.polygon([(cx + q * s * .54, cy + s * .02), (cx + q * s * .34, cy + s * .14), (cx + q * s * .52, cy + s * .28)], fill=255) for q in (1, -1)]
    def pawn(cx, cy, s):
        d.ellipse([cx - s * .16, cy - s * .52, cx + s * .16, cy - s * .20], fill=255); d.rounded_rectangle([cx - s * .20, cy - s * .20, cx + s * .20, cy - s * .12], s * .04, fill=255); d.polygon([(cx - s * .09, cy - s * .12), (cx + s * .09, cy - s * .12), (cx + s * .20, cy + s * .30), (cx - s * .20, cy + s * .30)], fill=255); d.rounded_rectangle([cx - s * .30, cy + s * .30, cx + s * .30, cy + s * .42], s * .05, fill=255)
    for i in range(3):
        for j in range(3): (anchor if (i + j) % 2 == 0 else pawn)(i * S, j * S, S * 0.52)
    for i in range(2):
        for j in range(2): x, y, r = (i + .5) * S, (j + .5) * S, S * .055; d.polygon([(x, y - r * 1.7), (x + r, y), (x, y + r * 1.7), (x - r, y)], fill=255)
    m = np.asarray(im.resize((N // 2, N // 2), Image.LANCZOS)).astype(np.float64) / 255; m = np.tile(m, (2, 2)); lin = 0.5 * noise(51, 0.4, 30, 256, 1, 12) + 0.5 * noise(52, 0.4, 30, 256, 12, 1); c = noise(53, 2.4, 1, 6)
    return 0.46 + 0.17 * m + 0.09 * (lin - 0.5) + 0.05 * (c - 0.5), blur(0.35 + 0.4 * m + 0.16 * (lin - 0.5), 0.8)
def lacquer():   # nearly smooth: soft clouds and hairline scratches
    a = noise(61, 2.6, 1, 20); s = np.maximum(noise(62, 0.5, 30, 256, 1, 30), noise(63, 0.5, 30, 256, 30, 1)); return 0.50 + 0.05 * (a - 0.5) + 0.05 * (s - 0.6), blur(0.5 + 0.10 * (s - 0.5) + 0.12 * (a - 0.5), 1.0)

if __name__ == "__main__":
    im = np.concatenate([np.concatenate([np.clip(p, 0, 1) for p in f()], 1) for f in (wood, brick, leather, wool, stone, paper, lacquer)], 0)
    Image.fromarray((im * 255 + 0.5).astype(np.uint8)).convert("RGB").save(OUT, quality=72, method=6); print(OUT, im.shape, os.path.getsize(OUT))

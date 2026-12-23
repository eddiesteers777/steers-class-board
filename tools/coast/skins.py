#!/usr/bin/env python3
"""The surfaces of the way out to the lighthouse, made from numbers (no photos, nothing borrowed): wood, paint, brick, stone, sand, turf, rock, bark, shingles,
metal, rope and cloth. Each one is 512 x 512 and repeats without a seam. js/coastSkin.js puts them on.

    python3 tools/coast/skins.py            (needs numpy, scipy, Pillow)  ->  art/coast/skin.webp  and  art/coast/relief.webp

skin.webp    color, one tile under the other. Mid grey (128) leaves a shape's own color as it is; lighter or darker shades it.
relief.webp  how high each point is, grey. The page works out the small slopes that catch the light from it.
Raise ?v= in js/coastSkin.js after running it."""
import os, sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image

N = 512
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "..", "art", "coast")
Y, X = np.mgrid[0:N, 0:N].astype(np.float64) / N
fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.fftfreq(N)[None, :] * N


def norm(a, lo=None, hi=None):
    lo = np.percentile(a, 0.5) if lo is None else lo; hi = np.percentile(a, 99.5) if hi is None else hi
    return np.clip((a - lo) / (hi - lo + 1e-9), 0, 1)


def noise(seed, beta=2.0, lo=1, hi=256, ax=1.0, ay=1.0):
    """Cloudy noise that repeats. beta: how smooth. lo, hi: the coarsest and finest detail, in waves across the tile. ax, ay: stretch."""
    r = np.random.default_rng(seed); f = np.sqrt((fx * ax) ** 2 + (fy * ay) ** 2); f[0, 0] = 1
    k = f ** (-beta / 2) * (f >= lo) * np.exp(-(f / hi) ** 2); k[0, 0] = 0
    return norm(np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * k)))


def bend(a, dx, dy):
    """Look at a from a little to the side: dx, dy in tiles."""
    return nd.map_coordinates(a, [((Y + dy) % 1) * N, ((X + dx) % 1) * N], order=1, mode="grid-wrap")


def blur(a, s): return nd.gaussian_filter(a, s, mode="wrap")
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t


def cells(seed, n, jitter=0.9, aspect=1.0):
    """The nearest and second nearest of n scattered points: distances in tiles, and which one it is."""
    r = np.random.default_rng(seed); g = int(round(n ** 0.5)); gx = max(1, int(round(g * aspect))); gy = max(1, int(round(g / aspect)))
    P = np.array([((i + 0.5 + (r.random() - 0.5) * jitter) / gx, (j + 0.5 + (r.random() - 0.5) * jitter) / gy) for j in range(gy) for i in range(gx)])
    d1 = np.full((N, N), 9.0); d2 = d1.copy(); who = np.zeros((N, N), int)
    for k, (px, py) in enumerate(P):
        ddx = np.abs(X - px); ddx = np.minimum(ddx, 1 - ddx); ddy = np.abs(Y - py); ddy = np.minimum(ddy, 1 - ddy) * gy / gx; d = np.hypot(ddx, ddy)
        m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); who = np.where(m, k, who); d1 = np.where(m, d, d1)
    return d1, d2, who, len(P)


def paint(base, *layers):
    """base: grey 0..1 picture. layers: (color offset rgb, mask). -> rgb"""
    c = np.repeat(base[..., None], 3, 2)
    for col, m in layers: c = c + np.array(col)[None, None] * m[..., None]
    return c


def dabs(seed, n, size, draw):
    """Lots of little marks, wrapped at the edges. draw(r) -> (list of (points, height, shade))"""
    raise NotImplementedError


def blades(seed, n, l0, l1, w0, w1, lean=None):
    """Short blades seen from above, later ones on top. -> height, shade, which"""
    r = np.random.default_rng(seed); h = np.zeros((N, N)); s = np.full((N, N), 0.25); q = np.zeros((N, N))
    for k in range(n):
        x, y = r.random(2) * N; a = r.random() * np.pi * 2 if lean is None else lean + (r.random() - 0.5) * 1.6; L = mix(l0, l1, r.random()); w = mix(w0, w1, r.random()); up = k / n; tone = r.random(); cv = (r.random() - 0.5) * 0.9
        m = int(L * 1.6)
        for t in np.linspace(0, 1, m):
            b = a + cv * t; px, py = x + np.cos(b) * L * t, y + np.sin(b) * L * t; ww = max(0.5, w * (1 - t ** 1.5)); R = int(np.ceil(ww))
            for oy in range(-R, R + 1):
                for ox in range(-R, R + 1):
                    if ox * ox + oy * oy <= ww * ww:
                        i, j = int(py + oy) % N, int(px + ox) % N; h[i, j] = 0.25 + 0.6 * up + 0.15 * t; s[i, j] = 0.35 + 0.45 * up + 0.2 * t; q[i, j] = tone
    return h, s, q


# ---------------------------------------------------------------------------------------------------------------------------------------------- the surfaces
def wood():
    """One wide weathered board, its grain running up and down: rings cut lengthways, a few knots, cracks along the grain, silvered where the sun gets at it."""
    wob = noise(1, 3.2, 1, 40, 1.0, 5.0) - 0.5; wob2 = noise(2, 2.4, 2, 90, 1.0, 7.0) - 0.5
    knots = [(0.23, 0.31, 0.030), (0.71, 0.74, 0.036), (0.52, 0.08, 0.018), (0.88, 0.45, 0.014)]; push = np.zeros((N, N)); kn = np.zeros((N, N)); kr = np.zeros((N, N))
    for kx, ky, kr0 in knots:
        dx = (X - kx + 0.5) % 1 - 0.5; dy = (Y - ky + 0.5) % 1 - 0.5; d = np.hypot(dx, dy * 0.55); push += np.sign(dx) * kr0 * 1.6 * np.exp(-(d / (kr0 * 2.4)) ** 2); kn = np.maximum(kn, step(kr0 * 1.05, kr0 * 0.75, d)); kr += np.where(d < kr0 * 1.15, 0.5 + 0.5 * np.sin(d / kr0 * 26), 0) * step(kr0 * 1.15, kr0 * 0.9, d)
    u = X - push + wob * 0.11 + wob2 * 0.02
    rings = 0.5 + 0.5 * np.sin(u * 2 * np.pi * 15); rings = rings ** 0.7; late = step(0.72, 0.98, 0.5 + 0.5 * np.sin(u * 2 * np.pi * 15 + 1.1))
    fib = noise(3, 0.6, 6, 256, 1.0, 34.0); fib2 = noise(4, 0.9, 3, 256, 1.0, 16.0); cr = noise(5, 1.5, 3, 160, 1.0, 26.0); crack = step(0.86, 0.95, bend(cr, wob * 0.02, 0)); cl = noise(6, 2.6, 1, 14)
    h = 0.55 + 0.16 * (rings - 0.5) - 0.13 * late + 0.2 * (fib - 0.5) + 0.12 * (fib2 - 0.5) - 0.55 * crack; h = mix(h, 0.52 + 0.1 * kr, kn)
    v = 0.52 + 0.075 * (rings - 0.5) - 0.11 * late + 0.17 * (fib - 0.5) + 0.13 * (fib2 - 0.5) - 0.3 * crack + 0.1 * (cl - 0.5); v = mix(v, 0.3 + 0.08 * kr, kn)
    c = paint(v, ((0.035, 0.0, -0.05), 1 - cl), ((-0.03, 0.0, 0.05), cl * 0.9), ((0.03, -0.015, -0.03), late))
    return c, h


def boards_paint():
    """Paint over wood: brush marks along the board, a little of the grain showing, small chips with older wood under them."""
    br = noise(11, 0.8, 3, 256, 22.0, 1.0); gr = noise(12, 1.2, 2, 200, 14.0, 1.0); big = noise(13, 2.6, 1, 9); chip = noise(14, 1.5, 6, 180, 2.2, 1.0); w = step(0.9, 0.94, chip + 0.05 * (big - 0.5))
    drip = noise(15, 1.8, 2, 90, 1.0, 9.0)
    h = 0.62 + 0.13 * (br - 0.5) + 0.12 * (gr - 0.5) - 0.42 * w; v = 0.52 + 0.075 * (br - 0.5) + 0.05 * (gr - 0.5) + 0.11 * (big - 0.5) - 0.07 * step(0.6, 0.95, drip); v = mix(v, 0.62 + 0.2 * (gr - 0.5), w)
    return paint(v, ((0.05, 0.02, -0.03), w), ((0.012, 0.004, -0.012), big)), h


def brick():
    """Bricks under many coats of white paint: soft joints, uneven faces, salt streaks."""
    rows, cols = 12, 6; j = noise(21, 2.2, 3, 80) - 0.5; yy = Y * rows + j * 0.1; r = np.floor(yy); xx = X * cols + (r % 2) * 0.5 + (noise(22, 2.2, 3, 80) - 0.5) * 0.08; fxx = xx % 1; fyy = yy % 1
    e = np.minimum(np.minimum(fxx, 1 - fxx) * 2.0, np.minimum(fyy, 1 - fyy)); face = step(0.03, 0.17, e); rr = np.random.default_rng(5).random((rows, cols)); id_ = rr[(r.astype(int)) % rows, np.floor(xx).astype(int) % cols]
    rough = noise(23, 1.4, 6, 256); lump = noise(24, 2.2, 2, 30); streak = noise(25, 1.9, 2, 120, 1.0, 11.0); pit = step(0.93, 0.98, noise(26, 1.0, 20, 256))
    h = 0.2 + 0.55 * face * (0.86 + 0.2 * (id_ - 0.5)) + 0.1 * (rough - 0.5) + 0.1 * (lump - 0.5) - 0.18 * pit
    v = 0.5 + 0.05 * (face - 0.7) + 0.05 * (id_ - 0.5) * face + 0.06 * (rough - 0.5) + 0.07 * (lump - 0.5) - 0.12 * step(0.62, 0.95, streak) - 0.09 * pit
    return paint(v, ((0.02, 0.008, -0.03), step(0.55, 1, streak)), ((-0.012, 0.0, 0.016), 1 - face)), h


def stone():
    """Cut granite: speckled crystals, worn hollows, hairline cracks."""
    d1, d2, w, n = cells(31, 1500); r = np.random.default_rng(6); sh = r.random(n)[w]; warm = r.random(n)[w]; f = noise(32, 1.7, 2, 256); big = noise(33, 2.6, 1, 8); c1, c2, _, _ = cells(34, 9, 1.0); ed = bend(c2 - c1, (noise(35, 2, 2, 60) - 0.5) * 0.12, (noise(36, 2, 2, 60) - 0.5) * 0.12); hair = step(0.012, 0.002, ed) * step(0.45, 0.7, noise(37, 2.4, 1, 10)); pit = step(0.9, 0.97, noise(38, 1.2, 14, 256))
    h = 0.6 + 0.16 * (f - 0.5) + 0.08 * (sh - 0.5) + 0.2 * (big - 0.5) - 0.4 * hair - 0.25 * pit; v = 0.5 + 0.15 * (sh - 0.5) + 0.1 * (f - 0.5) + 0.12 * (big - 0.5) - 0.22 * hair - 0.12 * pit
    return paint(v, ((0.05, 0.015, -0.045), step(0.72, 0.9, warm)), ((-0.03, 0.0, 0.035), step(0.3, 0.1, warm)), ((-0.02, 0.018, -0.03), step(0.6, 0.95, noise(39, 2.2, 2, 60)))), h


def sand():
    """Dry sand: wind ripples, grains, a few shells and pebbles."""
    wx = (noise(41, 2.8, 1, 12) - 0.5) * 0.16; wv = noise(42, 2.4, 1, 20); a = Y * 11 + X * 2 + wx * 11; rip = 0.5 + 0.5 * np.sin(2 * np.pi * a); rip = rip ** 1.6 * (0.35 + 0.65 * wv); g = np.random.default_rng(7).random((N, N)); g = blur(g, 0.55); g = norm(g); f = noise(43, 1.6, 4, 200); big = noise(44, 2.6, 1, 7)
    h = 0.42 + 0.2 * rip + 0.09 * (g - 0.5) + 0.13 * (f - 0.5); v = 0.5 + 0.06 * (rip - 0.4) + 0.12 * (g - 0.5) + 0.05 * (f - 0.5) + 0.06 * (big - 0.5); c = paint(v, ((0.03, 0.005, -0.03), big), ((0.05, 0.03, 0.02), step(0.86, 0.97, g)), ((-0.07, -0.08, -0.08), step(0.1, 0.03, g)))
    r = np.random.default_rng(8)
    for _ in range(26):
        x, y = r.random(2); q = 0.004 + 0.009 * r.random() ** 2; an = r.random() * 3; dx = (X - x + 0.5) % 1 - 0.5; dy = (Y - y + 0.5) % 1 - 0.5; ex, ey = dx * np.cos(an) + dy * np.sin(an), -dx * np.sin(an) + dy * np.cos(an); d = np.hypot(ex / 1.4, ey) / q; m = step(1.05, 0.85, d); sh = step(1.7, 1.0, np.hypot(ex / 1.4 + q * 0.4, ey + q * 0.5) / q) * (1 - m); col = [(0.17, 0.14, 0.12), (-0.08, -0.07, -0.03), (0.12, 0.04, 0.0)][r.integers(3)]
        h = np.where(m > 0, np.maximum(h, 0.55 + 0.4 * np.sqrt(np.clip(1 - d * d, 0, 1))), h); c = c + (np.array(col)[None, None] + 0.05 * (0.5 - d)[..., None]) * m[..., None] - 0.09 * sh[..., None]
    return c, h


def turf():
    """A lawn from above: thousands of short blades, some dry, clover here and there."""
    h, s, q = blades(51, 5200, 15, 34, 1.1, 2.2); big = noise(52, 2.6, 1, 9); v = 0.2 + 0.46 * s + 0.1 * (big - 0.5)
    return paint(v, ((0.09, 0.06, -0.03), step(0.86, 0.95, q)), ((0.04, 0.03, -0.02), q * 0.6), ((-0.02, 0.012, 0.0), 1 - q), ((0.03, 0.02, -0.02), big)), h


def rock():
    """Sea rock: broken faces, layers, cracks, lichen."""
    wx, wy = (noise(61, 2.4, 1, 50) - 0.5) * 0.2, (noise(62, 2.4, 1, 50) - 0.5) * 0.2; a1, a2, w, n = cells(63, 16, 1.0); a1, a2 = bend(a1, wx, wy), bend(a2, wx, wy); r = np.random.default_rng(9); tilt = r.random((n, 2)) - 0.5; ww = nd.map_coordinates(w, [((Y + wy) % 1) * N, ((X + wx) % 1) * N], order=0, mode="grid-wrap")
    face = (tilt[ww, 0] * np.sin(2 * np.pi * X) + tilt[ww, 1] * np.sin(2 * np.pi * Y)) * 0.5 + r.random(n)[ww] * 0.35; b1, b2, _, _ = cells(64, 120, 1.0); b1, b2 = bend(b1, wx, wy), bend(b2, wx, wy); lay = 0.5 + 0.5 * np.sin(2 * np.pi * (Y * 9 + wx * 9 + (noise(65, 2.6, 1, 8) - 0.5) * 3)); f = noise(66, 1.7, 3, 256); crack = np.maximum(step(0.03, 0.004, a2 - a1), 0.55 * step(0.012, 0.001, b2 - b1))
    h = 0.42 + 0.34 * (face - 0.2) + 0.1 * (lay - 0.5) + 0.26 * (f - 0.5) - 0.34 * crack; li = step(0.68, 0.8, noise(67, 2.1, 2, 90)); v = 0.48 + 0.1 * (norm(face) - 0.5) + 0.06 * (lay - 0.5) + 0.2 * (f - 0.5) - 0.18 * crack
    return paint(v, ((0.09, 0.07, -0.02), li), ((0.03, 0.0, -0.03), lay), ((-0.01, 0.0, 0.02), 1 - lay)), h


def bark():
    """Bark: long broken plates, deep furrows."""
    wx = (noise(71, 2.2, 2, 60, 1.0, 3.0) - 0.5) * 0.14; a1, a2, w, n = cells(72, 110, 0.95, 1.7); a1, a2 = bend(a1, wx, 0), bend(a2, wx, 0); fur = step(0.0, 0.035, a2 - a1); fib = noise(73, 1.0, 4, 256, 1.0, 12.0); f = noise(74, 1.8, 3, 200); tone = np.random.default_rng(3).random(n)[w]
    h = 0.12 + 0.62 * fur + 0.2 * (fib - 0.5) + 0.12 * (f - 0.5); v = 0.3 + 0.22 * fur + 0.15 * (fib - 0.5) + 0.07 * (f - 0.5) + 0.05 * (tone - 0.5)
    return paint(v, ((0.03, 0.0, -0.03), fur), ((-0.02, 0.03, -0.02), step(0.7, 0.9, noise(75, 2.2, 1, 30)))), h


def shingle():
    """Rows of split shingles, each its own shade, the row above lying over the one below."""
    rows, cols = 8, 9; r = np.random.default_rng(12); y = Y * rows; ro = np.floor(y).astype(int); fyy = y % 1; off = r.random(rows)[ro]; xw = X * cols + off + (noise(81, 2, 2, 40) - 0.5) * 0.1; co = np.floor(xw).astype(int) % cols; fxx = xw % 1; ton = r.random((rows, cols))[ro, co]; low = r.random((rows, cols))[ro, co] * 0.1
    gap = step(0.0, 0.05, np.minimum(fxx, 1 - fxx)); fib = noise(82, 0.9, 4, 256, 1.0, 14.0); f = noise(83, 1.9, 2, 120); lip = step(0.985 - low, 0.94 - low, fyy)
    h = (0.25 + 0.6 * fyy) * lip * (0.35 + 0.65 * gap) + 0.12 * (fib - 0.5) + 0.08 * (ton - 0.5); v = 0.5 + 0.2 * (ton - 0.5) + 0.13 * (fib - 0.5) + 0.06 * (f - 0.5) - 0.24 * (1 - gap) - 0.26 * step(0.16, 0.0, fyy) - 0.2 * (1 - lip)
    return paint(v, ((0.03, 0.01, -0.02), ton), ((-0.02, 0.02, -0.005), step(0.6, 0.9, f))), h


def metal():
    """Cast metal that has been outside: fine casting grain, rubbed edges, a few scratches and spots."""
    g = noise(91, 0.7, 12, 256); b = noise(92, 2.4, 1, 14); sc = np.maximum(step(0.95, 0.99, noise(93, 0.6, 3, 256, 1.0, 40.0)), step(0.96, 0.99, bend(noise(94, 0.6, 3, 256, 40.0, 1.0), 0, (X - 0.5) * 0))); sp = step(0.83, 0.93, noise(95, 1.9, 4, 160))
    h = 0.6 + 0.1 * (g - 0.5) + 0.1 * (b - 0.5) - 0.1 * sc - 0.12 * sp; v = 0.52 + 0.05 * (g - 0.5) + 0.12 * (b - 0.5) + 0.06 * sc - 0.13 * sp
    return paint(v, ((0.02, -0.005, -0.02), sp)), h


def rope():
    """Three strands twisted together, made of yarns, made of fibres. Once round is the width of the tile."""
    s = (X * 3 + Y * 6) % 1; st = np.sqrt(np.clip(1 - (2 * s - 1) ** 2, 0, 1)); ya = (X * 3 * 5 - Y * 14 + st * 0.5) % 1; yt = np.sqrt(np.clip(1 - (2 * ya - 1) ** 2, 0, 1)); fib = noise(101, 0.8, 8, 256); fz = step(0.93, 0.98, noise(102, 0.8, 10, 256))
    h = 0.1 + 0.66 * st + 0.16 * yt * st + 0.1 * (fib - 0.5); v = 0.24 + 0.24 * st + 0.09 * yt + 0.12 * (fib - 0.5) + 0.12 * fz
    return paint(v, ((0.03, 0.0, -0.03), st)), h


def cloth():
    """Canvas: a plain weave, a little faded and creased."""
    k = 64; a = np.sin(np.pi * (X * k % 1)); b = np.sin(np.pi * (Y * k % 1)); over = (np.floor(X * k) + np.floor(Y * k)) % 2; w = np.where(over > 0, a ** 0.5, b ** 0.5); cr = noise(111, 2.8, 1, 24); f = noise(112, 1.4, 3, 256)
    h = 0.3 + 0.22 * w + 0.42 * (cr - 0.5) + 0.06 * (f - 0.5); v = 0.44 + 0.08 * w + 0.12 * (cr - 0.5) + 0.05 * (f - 0.5)
    return paint(v), h


ORDER = [wood, boards_paint, brick, stone, sand, turf, rock, bark, shingle, metal, rope, cloth]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); C, H = [], []
    for f in ORDER:
        c, h = f(); m = c.mean((0, 1)); c = c + (0.5 - m.mean()); C.append(np.clip(c, 0, 1)); H.append(np.clip(h, 0, 1)); print(f.__name__, "color", np.round(C[-1].mean((0, 1)), 2), "relief", round(float(H[-1].min()), 2), round(float(H[-1].max()), 2), flush=True)
    Image.fromarray((np.vstack(C) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, "skin.webp"), quality=int(os.environ.get("Q", 72)), method=6)
    Image.fromarray((np.vstack(H) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, "relief.webp"), quality=int(os.environ.get("QH", 70)), method=6)
    for n in ("skin.webp", "relief.webp"): print(n, os.path.getsize(os.path.join(OUT, n)) // 1024, "KB")

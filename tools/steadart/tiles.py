"""Anchor Board - Cloudstead's block pictures, drawn here from nothing (no outside art). Dec 23 2026.
Every picture starts as a little height map (boards, bricks, stones, leaves) that is lit from the upper left like the site's
other game art, so blocks look rounded and soft instead of like pixels. Every one repeats without a seam.
    python3 tools/steadart/tiles.py          writes art/stead/tiles.webp and js/steadTiles.js (the order of the pictures)
"""
import os, json, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); N = 288; OUT = 96; PER = 10
Y, X = np.mgrid[0:N, 0:N] / N
def hexc(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def fblur(a, s):
    f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2; g = np.exp(-2 * (np.pi * s) ** 2 * f); return np.real(np.fft.ifft2(np.fft.fft2(a) * g))
def noise(seed, s, sx=None):
    r = np.random.default_rng(seed).standard_normal((N, N)); fy, fx = np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :]; g = np.exp(-2 * np.pi ** 2 * ((s * fy) ** 2 + ((sx or s) * fx) ** 2)); a = np.real(np.fft.ifft2(np.fft.fft2(r) * g)); return a / (a.std() + 1e-9)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cells(seed, n, jit=.8):
    """Rounded stones: distance to the nearest edge between points on a jittered grid, and which stone it is."""
    r = np.random.default_rng(seed); pts = []
    for j in range(n):
        for i in range(n): pts.append(((i + .5 + (j % 2) * .5 + jit * (r.random() - .5)) / n % 1, (j + .5 + jit * (r.random() - .5)) / n % 1))
    d1 = np.full((N, N), 9.); d2 = d1.copy(); who = np.zeros((N, N), int)
    for k, (px, py) in enumerate(pts):
        dx = np.abs(X - px); dy = np.abs(Y - py); d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); who = np.where(m, k, who); d1 = np.where(m, d, d1)
    return (d2 - d1) * n, who, len(pts)
def light(h, col, k=1.0, gloss=.0, ao=.5, deep=16):
    """Light a height map (in pixels) from the upper left."""
    h = fblur(h, 1.2); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; nz = 1 / np.sqrt(1 + (k * gx) ** 2 + (k * gy) ** 2); nx, ny = -k * gx * nz, -k * gy * nz
    L = np.array([-.42, -.62, .66]); L = L / np.linalg.norm(L); d = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1) / L[2]; o = np.clip(1 + ao * (h - fblur(h, deep)) / deep, .45, 1.2); spec = np.clip(nx * L[0] * .7 + ny * L[1] * .7 + nz * (L[2] + .72) / 1.3, 0, 1) ** 40 * gloss
    s = (.42 + .58 * d) * o; warm = np.stack([s ** .94, s, s ** 1.07], -1); return np.clip(col * warm + spec[..., None], 0, 1)
def flat(c): return np.ones((N, N, 3)) * (hexc(c) if isinstance(c, str) else c)
def mix(a, b, t): t = np.asarray(t); t = t[..., None] if t.ndim == 2 else t; return a * (1 - t) + b * t
def edge(w=.05, r=.09):
    """How far inside a rounded square: 0 at the block's edge, 1 inside."""
    dx, dy = np.abs(X - .5), np.abs(Y - .5); q = np.hypot(np.maximum(dx - (.5 - r), 0), np.maximum(dy - (.5 - r), 0)); d = np.minimum(np.where(q > 0, r - q, 1), np.minimum(.5 - dx, .5 - dy)); return smooth(0, w, d)
T = {}
def add(n, rgb, a=None): T[n] = np.dstack([rgb, np.ones((N, N)) if a is None else a])

# ---------- ground ----------
def tufts(seed, a, b, c):
    h = noise(seed, 5, 3.4) * 2.4 + noise(seed + 1, 12) * 3; g = noise(seed + 2, 26); col = mix(mix(flat(a), flat(b), smooth(-1.4, 1.4, g)), flat(c), smooth(.9, 2.2, noise(seed + 3, 4)) * .55); return h, col
for n, p in {"turf": ("#5FB04A", "#7CC95A", "#B7E27A"), "turfa": ("#C98B3A", "#DDA947", "#F0CC72"), "turfb": ("#58B08E", "#7CCBA2", "#F7C3DA")}.items():
    h, col = tufts(len(n) * 7 + 3, *p); add(n, light(h, col, .34, ao=.6))
h = noise(40, 14) * 5 + noise(41, 4) * .8; add("snow", light(h, mix(flat("#D8E4F1"), flat("#EFF4FA"), smooth(-1, 1.5, noise(42, 20))), .45, gloss=.05))
def soil(seed=50):
    h = noise(seed, 5) * 2.6 + noise(seed + 1, 14) * 4; col = mix(flat("#7A4E33"), flat("#96633F"), smooth(-1.2, 1.4, noise(seed + 2, 12))); d, w, k = cells(seed + 3, 5, 1); keep = np.isin(w, np.random.default_rng(3).choice(k, 4, False)) * smooth(.34, .6, d); return h + keep * 6, mix(col, flat("#A5826A"), keep * .8)
h0, c0 = soil(); add("soil", light(h0, c0, .55, ao=.7))
for n, p in {"turf": ("#5FB04A", "#86D05F"), "turfa": ("#C98B3A", "#E5B550"), "turfb": ("#58B08E", "#8ED6B0"), "snow": ("#DCE7F3", "#EFF4FA")}.items():   # grass hanging over the soil
    lip = .26 + .055 * np.sin(X * 2 * np.pi * 3 + 1) + .05 * np.sin(X * 2 * np.pi * 7) + .02 * np.sin(X * 2 * np.pi * 13 + 2); m = smooth(0, .018, lip - Y); r = np.clip((lip - Y) / .1, 0, 1); h = h0 * (1 - m) + m * (13 * np.sqrt(1 - (1 - r) ** 2) + noise(61, 3, 2) * 1.2); sh = smooth(.1, 0, Y - lip) * (1 - m) * .45; add(n + "s", light(h, mix(c0 * (1 - sh[..., None]), mix(flat(p[0]), flat(p[1]), smooth(-1, 1, noise(62, 8))), m), .55))
h = noise(70, 2.2) * .8 + 3 * np.sin(2 * np.pi * (Y * 4 + .16 * np.sin(2 * np.pi * X) + .06 * noise(71, 40))); add("sand", light(h, mix(flat("#E9CE93"), flat("#F6E3B4"), smooth(-1, 1, noise(72, 22))), .4))
d, w, k = cells(80, 3, 1); tone = np.random.default_rng(8).random(k)[w]; h = smooth(0, .3, d) * 11 + noise(81, 12) * 2.2 + noise(82, 3) * .5; add("stone", light(h, mix(flat("#8D95A8"), flat("#A9B1C1"), tone), .55))
# ---------- stones and bricks ----------
d, w, k = cells(90, 4, .75); tone = np.random.default_rng(5).random(k)[w]; m = smooth(.04, .16, d); h = np.sqrt(np.clip(smooth(.02, .62, d), 0, 1)) * 24 + noise(91, 5) * .8; add("field", light(h, mix(flat("#6B6A78"), mix(flat("#A79C93"), flat("#CFC4B4"), tone), m), .6, ao=.8))
def bricks(rows, cols, gap, rad, seed, a, b, mortar, high=15, rough=.9, gloss=0.):
    r = np.random.default_rng(seed); v = Y * rows; j = np.floor(v).astype(int); u = X * cols + (j % 2) * .5; i = np.floor(u).astype(int) % cols; dx = (.5 - np.abs(u % 1 - .5)) / cols; dy = (.5 - np.abs(v % 1 - .5)) / rows; q = np.hypot(np.maximum(rad - dx, 0), np.maximum(rad - dy, 0)); e = np.minimum(np.minimum(dx, dy), rad - q) - gap; m = smooth(0, .012, e); h = smooth(0, .035, e) * high + noise(seed + 1, 4) * rough * m; tone = r.random((rows, cols))[j, i]; return light(h, mix(flat(mortar), mix(flat(a), flat(b), tone) * (1 + .03 * noise(seed + 2, 6))[..., None], m), .6, gloss)
add("brick", bricks(4, 2, .009, .03, 100, "#B5503A", "#D8735A", "#D9C6B0"))
add("sandst", bricks(2, 1, .007, .03, 105, "#DDB87C", "#EACB92", "#B98F5C", 12))
add("slate", None if False else bricks(4, 3, .004, .05, 110, "#3E5C8A", "#5C80B4", "#20304F", 13, .7, .12))
vein = np.exp(-(noise(121, 24) * 1.0 + .5 * noise(122, 9)) ** 2 * 26); add("marble", light(edge(.05) * 12, mix(mix(flat("#DEDDE0"), flat("#ECEBEE"), smooth(-1, 1, noise(120, 30))), flat("#A3A8BC"), vein * .55), .6, .16))
# ---------- wood ----------
def grain(seed, f=1): g = noise(seed, 2.0, 44) * .7 + noise(seed + 1, 5, 60); return np.sin(g * 3.2 * f + Y * 40) * .5 + .5
def boards(seed, a, b, dark, n=4):
    v = Y * n; j = np.floor(v).astype(int); dy = (.5 - np.abs(v % 1 - .5)) / n; off = np.array([.18, .68, .4, .9])[j % 4]; dx = np.abs((X - off + .5) % 1 - .5); e = np.minimum(dy, dx) - .005; m = smooth(0, .01, e); g = grain(seed); tone = np.random.default_rng(seed).random(n)[j]; nail = np.zeros((N, N))
    for s in (-.05, .05): nail = np.maximum(nail, smooth(.013, .008, np.hypot((X - off - s + .5) % 1 - .5, (v % 1 - .5) / n)))
    h = smooth(0, .028, e) * 13 + g * 1.5 - nail * 4; col = mix(mix(flat(a), flat(b), .25 + .5 * tone + .3 * (g - .5)), flat(dark), np.maximum(1 - m, nail * .75)); return light(h, col, .6, .05)
add("plank", boards(130, "#C98A4E", "#E9B777", "#6E4322")); add("dplank", boards(140, "#7A452A", "#A0623B", "#3A1E12"))
g = noise(150, 40, 3.2); g2 = noise(151, 14, 2.4); h = np.abs(g) ** .6 * 9 + g2 * 1.6; add("bark", light(h, mix(flat("#5A3822"), flat("#8D5F3B"), smooth(.1, 1.6, np.abs(g))), .7, ao=.9))
rr = np.hypot(X - .5, Y - .5) + .006 * noise(160, 26); ring = np.sin(rr * 95) * .5 + .5; m = smooth(.475, .455, np.maximum(np.abs(X - .5), np.abs(Y - .5))); add("rings", light(m * 8 + ring * 1.4, mix(flat("#6B442A"), mix(flat("#E2B47C"), flat("#C78F57"), ring), m), .6))
# ---------- leaves: round puffs, like the trees in the other games ----------
def puffs(seed, a, b, hi, n=5):
    r = np.random.default_rng(seed); h = np.full((N, N), -9.); who = np.zeros((N, N), int); up = np.zeros((N, N)); k = 0
    for j in range(n):
        for i in range(n):
            px, py, R, z = (i + .5 * (j % 2) + .7 * (r.random() - .5)) / n % 1, (j + .7 * (r.random() - .5)) / n % 1, (.78 + .3 * r.random()) / n, r.random() * .05; dx, dy = (X - px + .5) % 1 - .5, (Y - py + .5) % 1 - .5; d = np.hypot(dx, dy); q = z + np.sqrt(np.clip(R * R - d * d, 0, None)) - (d > R) * 9; m = q > h; h = np.where(m, q, h); who = np.where(m, k, who); up = np.where(m, np.clip(-(dx * .5 + dy) / R, -1, 1), up); k += 1
    tone = r.random(k)[who]; gap = h < -1; h = np.where(gap, 0, h); return light(h * N * .62, mix(mix(mix(flat(a), flat(b), tone), flat(hi), smooth(.1, 1, up) * .55), flat(a) * .55, gap), .62, ao=.75)
add("leaf", puffs(170, "#3F9A4B", "#63BC58", "#A5E07F")); add("leafa", puffs(171, "#D2622B", "#EE9A3A", "#FFD07A")); add("leafb", puffs(172, "#EE8FB6", "#F8B5CF", "#FFE3EE")); add("leafp", puffs(173, "#2C7A66", "#3F977B", "#86CFB0", 6))
# ---------- painted blocks: smooth, with a soft edge, so a class can count them ----------
PAINT = {"red": "#E0483E", "orange": "#F2853A", "yellow": "#F6C445", "green": "#4DB35E", "teal": "#2FB3AE", "blue": "#3B7BE0", "purple": "#8A5BD6", "pink": "#F083B2", "white": "#E9EBF1", "black": "#3A4157"}
for i, (n, c) in enumerate(PAINT.items()): add(n, light(edge(.07, .1) * 15 + noise(180 + i, 10) * .5, flat(c) * (1 + .015 * noise(200 + i, 16))[..., None], .6, .07))
add("gold", light(edge(.06, .08) * 14 + (1 - smooth(0, .03, np.abs(np.maximum(np.abs(X - .5), np.abs(Y - .5)) - .3))) * -7, flat("#E09E26"), .7, .28))
# ---------- glass ----------
def glass(c, a, f):
    e = 1 - edge(.05, .06); st = np.maximum(smooth(.05, .0, np.abs(X + Y - .62)), smooth(.02, .0, np.abs(X + Y - .78))) * smooth(.06, .16, np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y))); al = np.clip(a + e * (.95 - a) + st * .3, 0, 1); return mix(mix(flat(c), flat(f), e), flat("#FFFFFF"), st * .8), al
add("glass", *glass("#CFE9FF", .16, "#F2F8FF")); add("glasst", *glass("#37C7C0", .42, "#BDF3EE")); add("glassr", *glass("#F0719F", .42, "#FFD3E2")); add("glassa", *glass("#F5B63C", .42, "#FFE9B8"))
# ---------- things that glow ----------
d, w, k = cells(220, 4, .8); m = smooth(.02, .4, d); add("sun", mix(flat("#E59A2C"), flat("#FFF3C4"), m))
d, w, k = cells(225, 3, 1); tone = np.random.default_rng(4).random(k)[w]; m = smooth(.0, .06, d); add("crystal", light(np.abs(np.sin(tone * 9 + X * 6 * (tone - .5) + Y * 5 * tone)) * 9 * m, mix(flat("#F1E4FF"), mix(flat("#8C6BE8"), flat("#C8A6FF"), tone), m), .5, .2) * .55 + mix(flat("#F1E4FF"), mix(flat("#8C6BE8"), flat("#C8A6FF"), tone), m) * .45)
fr = np.maximum(np.maximum(np.abs(X - .5), np.abs(Y - .5)) > .4, np.minimum(np.abs(X - .5), np.abs(Y - .5)) < .035); gl = np.exp(-((X - .5) ** 2 + (Y - .55) ** 2) * 9); add("lamp", np.where(fr[..., None], light(np.where(fr, 8., 0), flat("#3C4768"), .6), mix(flat("#FFB43C"), flat("#FFF8DC"), gl))); add("lampt", light(edge(.1, .1) * 12, flat("#3C4768"), .6))
h = 3 * np.sin(2 * np.pi * (X + .12 * np.sin(4 * np.pi * Y))) * np.sin(2 * np.pi * (Y * 2 + .1 * np.sin(2 * np.pi * X))) + noise(230, 16) * 1.5; add("water", light(h, mix(flat("#2F9BD8"), flat("#6FCDF2"), smooth(-1, 2, noise(231, 18))), .5, .25), np.full((N, N), .72))
# ---------- plants (clear around them) ----------
def sprite(draw):
    from PIL import ImageDraw
    im = Image.new("RGBA", (N, N), (0, 0, 0, 0)); draw(ImageDraw.Draw(im)); a = np.asarray(im) / 255.; m = a[..., 3]; h = fblur(m, 5) * 20; rgb = light(h, np.where(m[..., None] > 0, a[..., :3], 0), .5, ao=.2)
    k = fblur(m, 4); s = np.stack([fblur(rgb[..., i] * m, 4) for i in range(3)], -1) / np.maximum(k, 1e-3)[..., None]; return np.where(m[..., None] > .5, rgb, np.clip(s, 0, 1)), m   # the color runs on past the edge, so far-off plants have no dark rim
def blades(g, x0, n, h, cols, seed, w=9):
    r = np.random.default_rng(seed)
    for i in range(n): x = x0 + (i - n / 2) * 15 + r.random() * 8; t = (r.random() - .5) * 60; hh = h * (.7 + .4 * r.random()); g.polygon([(x - w, N), (x + w, N), (x + t * .5 + w * .5, N - hh * .55), (x + t, N - hh), (x + t * .5 - w * .5, N - hh * .55)], fill=cols[i % len(cols)])
def flower(c, mid):
    def d(g):
        blades(g, N * .5, 7, 90, ["#4FA648", "#6FC255"], 5)
        for x, y, s in ((.3, .42, 27), (.68, .3, 32), (.55, .62, 23)):
            g.line([(N * x, N * y), (N * (.5 + (x - .5) * .3), N)], fill="#4FA648", width=9)
            for k in range(6): a = k * np.pi / 3 + .3; q = s * .85; cx, cy = N * x + np.cos(a) * q, N * y + np.sin(a) * q; g.ellipse([cx - s * .62, cy - s * .62, cx + s * .62, cy + s * .62], fill=c)
            g.ellipse([N * x - s * .55, N * y - s * .55, N * x + s * .55, N * y + s * .55], fill=mid)
    return d
add("flowerr", *sprite(flower("#F0566B", "#FFD45E"))); add("flowery", *sprite(flower("#FFF6E0", "#F2A93B"))); add("flowerb", *sprite(flower("#7E8CF5", "#FFE08A"))); add("tuft", *sprite(lambda g: blades(g, N * .5, 15, 190, ["#57AF4B", "#79C95B", "#93D86A"], 9, 10)))
def shroom(g):
    for x, y, s in ((.36, .5, 62), (.72, .68, 42)):
        g.rounded_rectangle([N * x - s * .28, N * y, N * x + s * .28, N], 10, fill="#F3E3CC"); g.pieslice([N * x - s, N * y - s * .95, N * x + s, N * y + s * .95], 180, 360, fill="#38BFB0")
        for a, b, q in ((-.45, -.35, .15), (.2, -.55, .19), (.55, -.2, .12)): g.ellipse([N * x + s * a - s * q, N * y + s * b - s * q, N * x + s * a + s * q, N * y + s * b + s * q], fill="#F4FFFB")
add("shroom", *sprite(shroom))

names = list(T); rows = -(-len(names) // PER); sheet = Image.new("RGBA", (PER * OUT, rows * OUT))
for i, n in enumerate(names):
    a = np.clip(T[n], 0, 1); im = Image.fromarray((a * 255 + .5).astype("uint8"), "RGBA").resize((OUT, OUT), Image.BOX); sheet.paste(im, ((i % PER) * OUT, (i // PER) * OUT))
os.makedirs(ROOT + "/art/stead", exist_ok=True); sheet.save(ROOT + "/art/stead/tiles.webp", quality=90, method=6, exact=True)
open(ROOT + "/js/steadTiles.js", "w").write("/* Written by tools/steadart/tiles.py: the order of the block pictures in art/stead/tiles.webp. */\nexport const PX = %d, PER = %d, TILES = %s;\n" % (OUT, PER, json.dumps(names)))
print(len(names), sheet.size, os.path.getsize(ROOT + "/art/stead/tiles.webp") // 1024, "KB")
if __name__ == "__main__" and os.environ.get("LOOK"):
    bg = Image.new("RGBA", sheet.size, (110, 170, 220, 255)); bg.alpha_composite(sheet); bg.resize((PER * 150, rows * 150)).convert("RGB").save(os.environ["LOOK"])

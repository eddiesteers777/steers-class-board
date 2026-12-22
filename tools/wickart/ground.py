"""Wickwood's painted ground: grass, stone, sand, water and paths. Daylight colors; the game darkens it and lamps bring it back."""
import json, subprocess, os, numpy as np
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); M = json.loads(subprocess.check_output(["node", os.path.join(here, "map.mjs")]))
W, H = M["W"], M["H"]; SY = M["SY"]; rng = np.random.default_rng(7)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32); G = Y / SY        # G: the ground's own north-south distance, so round things look round from above
def noise(size, seed, oct=4):
    r = np.random.default_rng(seed); out = np.zeros((H, W), np.float32); a = 1; t = 0
    for o in range(oct):
        s = size / 2 ** o; gw, gh = int(W / s) + 3, int(H / SY / s) + 3; g = r.random((gh, gw)).astype(np.float32); x = X / s; y = G / s
        xi, yi = x.astype(int), y.astype(int); fx, fy = x - xi, y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        out += a * ((g[yi, xi] * (1 - fx) + g[yi, xi + 1] * fx) * (1 - fy) + (g[yi + 1, xi] * (1 - fx) + g[yi + 1, xi + 1] * fx) * fy); t += a; a *= .5
    return out / t
def cells(size, seed):
    """Rounded cobbles: how far to the nearest center, to the second nearest, and a random number for each stone."""
    r = np.random.default_rng(seed); gw, gh = int(W / size) + 3, int(H / SY / size) + 3; px, py, pv = r.random((gh, gw)), r.random((gh, gw)), r.random((gh, gw)); x, y = X / size + 1, G / size + 1; xi, yi = x.astype(int), y.astype(int)
    d1 = np.full((H, W), 9, np.float32); d2 = d1.copy(); v = np.zeros((H, W), np.float32)
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            a, b = np.clip(yi + j, 0, gh - 1), np.clip(xi + i, 0, gw - 1); d = np.hypot(xi + i + .15 + .7 * px[a, b] - x, yi + j + .15 + .7 * py[a, b] - y); c = d < d1; d2 = np.where(c, d1, np.minimum(d2, d)); v = np.where(c, pv[a, b], v); d1 = np.where(c, d, d1)
    return d1, d2 - d1, v
ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def col(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def ramp(cs, t): t = np.clip(t, 0, .9999) * (len(cs) - 1); i = t.astype(int); f = (t - i)[..., None]; c = np.array([col(x) for x in cs]); return c[i] * (1 - f) + c[np.minimum(i + 1, len(cs) - 1)] * f
n1, n2, n3, n4 = noise(420, 1), noise(130, 2), noise(38, 3, 3), noise(9, 4, 2)
blot = ss(.42, .58, n2) * .6 + n3 * .4
def el(e, k=1): return np.hypot((X - e["x"]) / (e["rx"] * k), (Y - e["y"]) / (e["ry"] * k)) + (n2 - .5) * .5 + (noise(230, 77, 2) - .5) * .5 + (n3 - .5) * .1
# fields
img = ramp(["#2F6B4A", "#43834C", "#5C9A50", "#7FB35B", "#A3C566"], .08 + .84 * (n1 * .5 + blot * .34 + n3 * .16)); mead = ss(.52, .62, noise(300, 9)); fl = noise(6, 12, 1); img = mix(img, np.broadcast_to(col("#F4E9A8"), img.shape), mead * ss(.88, .93, fl) * .8); img = mix(img, np.broadcast_to(col("#C9B8F0"), img.shape), (1 - mead) * ss(.55, .65, noise(260, 10)) * ss(.9, .94, noise(6, 13, 1)) * .8)
z = M["ZONES"]; w = [1 - ss(.8, 1.16, el(e)) for e in z]
# Fernhollow: deep moss
moss = ramp(["#1F5B49", "#2C7354", "#3F8D5C", "#6BB06A"], .1 + .8 * (n2 * .5 + n3 * .5)); d1, e1, v1 = cells(26, 21); moss = mix(moss, moss * 1.18, ss(.3, .1, d1) * .6); img = mix(img, moss, w[0])
# Crystal Steps: slate shelves, one above the other
hgt = n1 * 1.1 + noise(210, 14, 2) * .55 - Y / H * 1.5 + X / W * .3; st = hgt * 7; fr = st - np.floor(st); slate = ramp(["#46587E", "#5C7099", "#7A8FB6", "#A3B6D4"], .15 + .55 * n3 + .25 * n2 + .12 * np.sin(np.floor(st) * 2.1)); slate = slate * (1 - .42 * ss(.12, .0, fr))[..., None]; slate = mix(slate, np.broadcast_to(col("#D6E4F5"), slate.shape), ss(.82, .98, fr) * .55); d1, e1, v1 = cells(58, 31); slate = slate * (.8 + .2 * ss(.0, .09, e1))[..., None]; img = mix(img, slate, w[1])
# Moonwater: pale sand to a shallow pond
sand = ramp(["#8E9B7C", "#B4B88D", "#D6CFA0"], .15 + .75 * (n2 * .5 + n3 * .3 + n4 * .2)); img = mix(img, sand, w[2] * ss(.3, .62, n1 * .5 + n2 * .6 + .12)); p = el(M["POND"]); wet = 1 - ss(.98, 1.1, p); img = mix(img, img * .62, 1 - ss(1.02, 1.2, p))
deep = ramp(["#7FE0D6", "#3FB6C6", "#227FA8", "#1B5C93"], 1 - np.clip(p, 0, 1) * .95 + (n2 - .5) * .3); d1, e1, v1 = cells(46, 41); d3, e3, v3 = cells(27, 42); lace = np.clip(ss(.09, .0, e1) * .5 + ss(.07, .0, e3) * .28, 0, 1); deep = mix(deep, np.broadcast_to(col("#D8FFF4"), deep.shape), lace * .55); edge = ss(.86, .98, p) * wet; deep = mix(deep, np.broadcast_to(col("#E9FFF8"), deep.shape), ss(.93, .985, p + (n3 - .5) * .05) * .8); img = mix(img, deep, wet)
# Starfall Ridge: dusky ground with old craters
dusk = ramp(["#4A3E74", "#63548F", "#8473AC", "#B09CC8"], .1 + .8 * (n2 * .5 + n3 * .35 + n4 * .15))
for i in range(13):
    e = z[3]; a, q = rng.random() * 6.283, np.sqrt(rng.random()) * .85; cx, cy, r = e["x"] + np.cos(a) * q * e["rx"], e["y"] + np.sin(a) * q * e["ry"], 22 + rng.random() ** 2 * 62; d = np.hypot(X - cx, G - cy / SY) / r + (n3 - .5) * .22; ny = (G - cy / SY) / r
    dusk = dusk * (1 - .34 * ss(1, .72, d) * (.75 - .5 * ny))[..., None]; dusk = mix(dusk, np.broadcast_to(col("#D9C7EA"), dusk.shape), ss(.2, 0, np.abs(d - 1.06)) * (.32 + .3 * np.clip(ny, -1, 1)))
img = mix(img, dusk, w[3])
# paths: worn earth with set stones, and the camp's round floor
pd = np.full((H, W), 1e9, np.float32)
for path in M["PATHS"]:
    q = np.array(path, float); t = np.linspace(0, len(q) - 1, 60 * (len(q) - 1)); i = np.minimum(t.astype(int), len(q) - 2); f = (t - i)[:, None]; g = lambda k: q[np.clip(i + k, 0, len(q) - 1)]
    c = .5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3)
    for x, y in c[::2]:
        x0, x1, y0, y1 = int(max(0, x - 110)), int(min(W, x + 110)), int(max(0, y - 90)), int(min(H, y + 90)); pd[y0:y1, x0:x1] = np.minimum(pd[y0:y1, x0:x1], np.hypot(X[y0:y1, x0:x1] - x, G[y0:y1, x0:x1] - y / SY))
pd += (n2 - .5) * 34 + (n3 - .5) * 20; path = 1 - ss(34, 50, pd); earth = ramp(["#9A7A58", "#B8956A", "#D0AF80"], .1 + .8 * (n3 * .6 + n4 * .4)); cd, ce, cv = cells(27, 51); stone = ramp(["#B9AE9A", "#D2C7B0", "#EADFC6"], cv * .7 + n4 * .3) * (.86 + .14 * ss(.45, .1, cd))[..., None]
isst = ss(.1, .17, ce) * (cv > .22); earth = mix(earth * .92, stone, isst * (1 - ss(26, 40, pd))); img = mix(img, img * .72, (1 - ss(40, 66, pd)) * .8 * (1 - wet)); img = mix(img, earth, path * (1 - wet * .92))
c = M["CAMP"]; d = np.hypot((X - c["x"]) / 262, (Y - (c["y"] - 5)) / (262 * SY)) + (n2 - .5) * .07 + (n3 - .5) * .05; b = M["BEACON"]; rr = np.hypot(X - b["x"], G - b["y"] / SY); ang = np.arctan2(G - b["y"] / SY, X - b["x"])
img = mix(img, img * .7, (1 - ss(1.0, 1.12, d)) * .8); band = np.floor(rr / 34); seg = np.maximum(6, np.round(2 * np.pi * (band + .5) * 34 / 44)); u = (ang / (2 * np.pi) + .5) * seg + (band % 2) * .5; fu = np.abs(u - np.floor(u) - .5) * 2; fv = np.abs(rr / 34 - band - .5) * 2; hs = np.sin(np.floor(u) * 12.9898 + band * 78.233) * 43758.5453; hs = hs - np.floor(hs)
gap = np.minimum((1 - fu) * (2 * np.pi * (band + .5) * 34 / seg) / 2, (1 - fv) * 17); flag = ramp(["#A79F96", "#C3B9A9", "#DDD2BC"], hs * .7 + n3 * .3); flag = flag * (.72 + .28 * ss(1, 4.2, gap))[..., None]; flag = mix(flag, np.broadcast_to(col("#F0C46A"), flag.shape), (np.abs(rr - 136) < 5) * .75 + (np.abs(rr - 122) < 1.6) * .5)
img = mix(img, flag, 1 - ss(.93, 1.0, d))
img = img * (.95 + .1 * n4)[..., None]; img = np.clip(img, 0, 1)
im = Image.fromarray((img * 255).astype(np.uint8)); os.makedirs("/tmp/wick", exist_ok=True); im.save("/tmp/wick/paint.png"); im.resize((1200, 800)).save("/tmp/wick/paint-small.png")

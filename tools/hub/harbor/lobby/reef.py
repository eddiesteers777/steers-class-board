# The reef in the main lobby's tank (js/lobbyTank.js), made ahead of time from numbers: live rock with an arch through it, corals, sponges, sea fans, an anemone, sand with ripples in it.
#   python3 tools/hub/harbor/lobby/reef.py WORK      then  KIT=folder node tools/hub/harbor/lobby/reef.mjs WORK   (that one works out its light and packs it: art/harbor/lobbyreef.png)
# Also paints art/harbor/lobbyreefskin.webp, six gray tiles 512 across, one under another: rock, sand, polyps, brain, sponge, soft.
# pip install numpy scikit-image fast-simplification pillow
import sys, os, numpy as np
from scipy import ndimage as nd
from skimage import measure
import fast_simplification
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../..")); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11); W, Y0, Y1, D = 206.0, 40.0, 216.0, 130.0
KIND = dict(rock=0, sand=1, polyp=2, brain=3, sponge=4, soft=5)
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
V, N, C, K, S, F = [], [], [], [], [], []; count = 0
def add(v, n, c, kind, f, sway=0):
    global count
    v = np.asarray(v, float); m = len(v); c = np.broadcast_to(np.asarray(c, float), (m, 3)); V.append(v); N.append(unit(np.asarray(n, float))); C.append(np.clip(c, 0, 1)); K.append(np.full(m, KIND[kind])); S.append(np.broadcast_to(np.asarray(sway, float), (m,))); F.append(np.asarray(f, int) + count); count += m
def normals(v, f):
    n = np.zeros_like(v); a = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], a)
    return unit(n)
def grid(nu, nv, wrap=False):
    f = []
    for j in range(nv - 1):
        for i in range(nu if wrap else nu - 1):
            a, b = j * nu + i, j * nu + (i + 1) % nu; f += [[a, b, b + nu], [a, b + nu, a + nu]]
    return np.array(f)
def tube(p, r, c, kind, sides=6, sway=0, cap=True):
    p = np.asarray(p, float); m = len(p); r = np.broadcast_to(np.asarray(r, float), (m,)); t = unit(np.gradient(p, axis=0)); ref = np.array([0.31, 0.2, 0.93]); a = unit(np.cross(t, ref)); b = np.cross(t, a)
    th = np.arange(sides) / sides * 2 * np.pi; ring = np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None]; v = p[:, None] + ring * r[:, None, None]; n = ring.copy(); c = np.asarray(c, float); c = np.broadcast_to(c, (m, 3)); s = np.broadcast_to(np.asarray(sway, float), (m,))
    v, n, cc, ss = v.reshape(-1, 3), n.reshape(-1, 3), np.repeat(c, sides, 0), np.repeat(s, sides); f = grid(sides, m, True)
    if cap: v = np.vstack([v, p[-1] + t[-1] * r[-1] * 0.8]); n = np.vstack([n, t[-1]]); cc = np.vstack([cc, c[-1]]); ss = np.append(ss, s[-1]); e = (m - 1) * sides; f = np.vstack([f, [[e + i, e + (i + 1) % sides, m * sides] for i in range(sides)]])
    add(v, n, cc, kind, f, ss)
def noise(shape, s, seed):
    q = nd.gaussian_filter(np.random.default_rng(seed).standard_normal(shape), s, mode="wrap"); return q / q.std()

# ---------- the sand ----------
sx, sd = np.random.default_rng(3).uniform(0, 6, 2)
def sand(x, d): x, d = np.asarray(x, float), np.asarray(d, float); return Y0 + 6 + 3.2 * np.sin(x * .021 + d * .03 + 1) + 13 * np.clip(d / D, 0, 1) ** 1.4 + 1.5 * np.sin(x * .05 - d * .04) + (.75 * np.sin(d * .62 + 1.6 * np.sin(x * .045) + .8 * np.sin(x * .11 + 2)))
nx, nz = 96, 42; X, Z = np.meshgrid(np.linspace(-W - 8, W + 8, nx), .4 + (D + 3) * np.clip((np.arange(nz) - 1) / (nz - 2), 0, 1) ** 1.25); y = sand(X, Z); y[0] = Y0 - 6; v = np.stack([X, y, Z], -1).reshape(-1, 3); e = .3; n = np.stack([-(sand(X + e, Z) - sand(X - e, Z)) / (2 * e), np.ones_like(X), -(sand(X, Z + e) - sand(X, Z - e)) / (2 * e)], -1).reshape(-1, 3); add(v, n, hexc("#E6D6B2") * (.9 + .12 * np.sin(X * .3 + Z * .5).reshape(-1, 1)), "sand", grid(nx, nz)[:, ::-1])

# ---------- the live rock: balls run together, pitted, with an arch and holes through it ----------
q = 1.35; gx, gy, gd = np.arange(-W - 14, W + 14, q), np.arange(Y0 - 6, 204, q), np.arange(4, D + 12, q); PX, PY, PD = np.meshgrid(gx, gy, gd, indexing="ij"); f = np.full(PX.shape, 1e3); smin = lambda a, b, k: -np.log(np.exp(-np.clip(a / k, -60, 60)) + np.exp(-np.clip(b / k, -60, 60))) * k
BALLS = [(-178, 58, 88, 40), (-150, 84, 96, 34), (-172, 112, 104, 30), (-138, 122, 100, 24), (-116, 140, 98, 20), (-160, 146, 110, 20), (-92, 144, 94, 16), (-72, 132, 90, 16), (-58, 112, 88, 16), (-50, 86, 86, 19), (-44, 58, 82, 25), (-122, 56, 74, 23), (-190, 76, 60, 26), (-140, 50, 52, 15), (-26, 52, 96, 22),
         (150, 56, 92, 38), (176, 84, 96, 34), (132, 84, 104, 26), (190, 116, 104, 26), (158, 110, 108, 22), (112, 54, 78, 22), (196, 60, 56, 24), (172, 140, 112, 15), (88, 50, 98, 20), (60, 48, 60, 9), (40, 50, 112, 18), (6, 48, 116, 16), (22, 47, 54, 7), (126, 48, 46, 9)]
for bx, by, bd, r in BALLS: f = smin(f, np.sqrt((PX - bx) ** 2 + ((PY - by) * 1.12) ** 2 + (PD - bd) ** 2) - r, 5.0)
for bx, by, bd, r in [(-90, 104, 62, 17), (-162, 98, 62, 9), (150, 98, 66, 11), (184, 70, 36, 8), (-128, 92, 62, 9), (120, 70, 58, 7)]: f = -smin(-f, np.sqrt((PX - bx) ** 2 + (PY - by) ** 2 + ((PD - bd) * .5) ** 2) - r, 3.0)
f = f + noise(f.shape, 9, 1) * 2.6 + noise(f.shape, 4.2, 2) * 2.1 - np.clip(noise(f.shape, 2.3, 4), 0, 2) * 1.9 + noise(f.shape, 1.6, 5) * .6; f = nd.gaussian_filter(f, .7)
v, t, _, _ = measure.marching_cubes(f, 0); grad = np.stack(np.gradient(nd.gaussian_filter(f, .5)), -1); v2, t2 = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=17000, agg=7); nn = unit(np.stack([nd.map_coordinates(grad[..., k], v2.T, order=1) for k in range(3)], -1)); w = np.stack([gx[0] + v2[:, 0] * q, gy[0] + v2[:, 1] * q, gd[0] + v2[:, 2] * q], -1)
keep = (w[t2][:, :, 1] > sand(w[t2][:, :, 0], w[t2][:, :, 2]) - 4).any(1) & (np.abs(w[t2][:, :, 0]) < W + 10).any(1) & (w[t2][:, :, 2] < D + 4).any(1); t2 = t2[keep]; a = np.cross(w[t2[:, 1]] - w[t2[:, 0]], w[t2[:, 2]] - w[t2[:, 0]]); out = (a * nn[t2].sum(1)).sum(1) < 0; t2[out] = t2[out][:, ::-1]
use = np.unique(t2); back = np.full(len(w), -1); back[use] = np.arange(len(use)); w, nn, t2 = w[use], nn[use], back[t2]
at = lambda s, sd: nd.map_coordinates(noise((80, 50, 50), s, sd), [(w[:, 0] + 220) / 6, (w[:, 1] - 30) / 6, w[:, 2] / 6], order=1, mode="wrap")
base = hexc("#8C7F6C") * (1 + .16 * at(1.2, 21)[:, None]); up = np.clip(nn[:, 1], 0, 1)[:, None]
def patch(c, m, k=1.0):
    global base
    m = np.clip(m, 0, 1).reshape(-1, 1) * k; base = base * (1 - m) + c * m
patch(hexc("#A2557E"), (at(1.7, 22) - .35) * 2.4, .85); patch(hexc("#7A3E86"), (at(1.5, 23) - .9) * 2.6, .85); patch(hexc("#6E7A3A"), (at(2.0, 24) - .4) * 1.8 * up[:, 0], .75); patch(hexc("#C9896F"), (at(1.1, 25) - 1.1) * 3, .8); patch(hexc("#D9D2C0"), (at(1.0, 26) - 1.35) * 3, .7)
add(w, nn, base, "rock", t2); RV, RN = w, nn; print("rock", len(w), len(t2))
taken = []
def spot(test, gap, tries=4000):
    for _ in range(tries):
        i = rng.integers(len(RV)); p, n = RV[i], RN[i]
        if p[1] < sand(p[0], p[2]) + 5 or abs(p[0]) > W - 8 or p[2] > D - 14 or not test(p, n): continue
        if all(np.linalg.norm(p - o) > gap + r for o, r in taken): taken.append((p, gap)); return p - n * 1.2, n
    return None, None
front = lambda p, n: n[1] > .15 and n[2] < .35
def basis(n): a = unit(np.cross(n, [0.2, 0.1, 1.0])); return a, np.cross(n, a)

# ---------- corals ----------
def staghorn(p, n, size, col, tips, dense=9):
    a, b = basis(n); col, tips = hexc(col), hexc(tips)
    def grow(o, d, l, r, depth):
        m = 4; k = np.linspace(0, 1, m)[:, None]; bend = unit(rng.standard_normal(3)) * l * .10; path = o + d * l * k + bend * (k ** 2) + np.array([0, 1, 0]) * l * .16 * k ** 2; rr = r * (1 - .42 * k[:, 0]); c = col * (.62 + .38 * k) if depth else col * (.45 + .55 * k); c = np.where((k > .9) & (depth == 0 or l < size * .5), tips, c); tube(path, rr, c, "polyp", 5 if r > 1.0 else 4)
        if depth < 2:
            for _ in range(3 if depth == 0 else 2): i = rng.integers(1, m); grow(path[i], unit(d * .9 + unit(rng.standard_normal(3)) * .75 + [0, .35, 0]), l * rng.uniform(.42, .62), rr[i] * .74, depth + 1)
    for i in range(dense): th = i * 2.4; k = .25 + .75 * np.sqrt((i + .5) / dense); grow(p + (a * np.cos(th) + b * np.sin(th)) * size * .10 * k, unit(n * .9 + [0, .5, 0] + (a * np.cos(th) + b * np.sin(th)) * k * 1.0), size * rng.uniform(.55, .8), 1.75 * (size / 22) ** .6, 0 if i % 2 else 1)
def table(p, size, col, tips):
    col, tips = hexc(col), hexc(tips); top = p + [0, size * .42, 0]; tube([p, p + [0, size * .2, 0], top], [size * .16, size * .12, size * .22], col * .6, "polyp", 9, cap=False); nr, na = 5, 32; r = np.linspace(.08, 1, nr); th = np.arange(na) / na * 2 * np.pi; wob = 1 + .10 * np.sin(3 * th + 1) + .06 * np.sin(7 * th)
    for s in (1, -1): R = r[:, None] * size * wob[None]; vv = np.stack([top[0] + R * np.cos(th), top[1] + size * .10 * r[:, None] ** 2 + s * .7 * np.ones_like(R) + .5 * np.sin(5 * th) * r[:, None], top[2] + R * np.sin(th) * .8], -1).reshape(-1, 3); fc = grid(na, nr, True); add(vv, np.tile([0, s, 0], (len(vv), 1)), col * (.7 if s > 0 else .4), "polyp", fc if s < 0 else fc[:, ::-1])
    for i in range(100): k = np.sqrt((i + .5) / 100); th1 = i * 2.39996; w1 = 1 + .10 * np.sin(3 * th1 + 1) + .06 * np.sin(7 * th1); o = top + [k * size * w1 * np.cos(th1), size * .10 * k * k, k * size * w1 * np.sin(th1) * .8]; d = unit(np.array([np.cos(th1) * k * .8, 1.1 - .5 * k, np.sin(th1) * k * .8]) + rng.standard_normal(3) * .16); l = size * .13 * rng.uniform(.7, 1.25); tube([o, o + d * l], [1.0, .5], [col * .75, tips], "polyp", 4)
def dome(p, n, r, col, kind="brain", squash=.72):
    nu, nv = 24, 9; th, ph = np.meshgrid(np.arange(nu) / nu * 2 * np.pi, np.linspace(0.02, 1.75, nv)); a, b = basis(n); m = unit(n + [0, .5, 0]); a, b = basis(m); k = 1 + .05 * np.sin(3 * th + p[0]) * np.sin(ph) + .04 * np.sin(5 * th + 2) * np.sin(2 * ph); loc = np.stack([np.sin(ph) * np.cos(th) * k, np.cos(ph) * squash * k, np.sin(ph) * np.sin(th) * k], -1).reshape(-1, 3); vv = p + r * (loc[:, :1] * a + loc[:, 1:2] * m + loc[:, 2:] * b); fc = grid(nu, nv, True); nq = normals(vv, fc); flip = (nq * (vv - p)).sum() < 0; add(vv, -nq if flip else nq, hexc(col) * (.55 + .5 * np.clip(loc[:, 1:2], 0, 1)), kind, fc[:, ::-1] if flip else fc)
def sponges(p, n, h, col, m=6):
    a, b = basis(np.array([0, 1., 0])); c = hexc(col)
    for i in range(m):
        th = i * 2.4 + p[0]; k = .3 + .5 * (i / m); l = h * rng.uniform(.55, 1.05); r = h * .105 * rng.uniform(.85, 1.2); o = p + (a * np.cos(th) + b * np.sin(th)) * h * .16; d = unit(np.array([0, 1., 0]) + (a * np.cos(th) + b * np.sin(th)) * .34 * k + n * .15); s = np.linspace(0, 1, 7)[:, None]; path = o + d * l * s + np.sin(s * 3 + i) * a * h * .03
        rr = r * (.8 + .25 * np.sin(s[:, 0] * 2.6) + .12 * np.sin(s[:, 0] * 9 + i)); tube(path, rr, c * (.55 + .5 * s), "sponge", 11, cap=False); tube([path[-1], path[-1] + d * .7, path[-1] + d * .5, path[-1] - d * r * 2.2], [rr[-1], rr[-1] * .9, rr[-1] * .72, rr[-1] * .6], [c * 1.15, c * 1.3, c * .6, c * .12], "sponge", 11, cap=False)
def fan(p, h, col, turn):
    c = hexc(col); ax = np.array([np.cos(turn), 0, np.sin(turn)])
    def grow(o, ang, l, r, depth):
        m = 3; pts = [o]; g = ang
        for i in range(m): g += rng.uniform(-.10, .10) - ang * .05; pts.append(pts[-1] + (ax * np.sin(g) + np.array([0, 1, 0]) * np.cos(g)) * l / m)
        pts = np.array(pts); hh = np.clip((pts[:, 1] - p[1]) / h, 0, 1.2); tube(pts, np.linspace(r, r * .72, m + 1), c * (.6 + .5 * hh[:, None]), "soft", 3, sway=.9 * hh ** 1.5)
        if depth < 6 and hh[-1] < 1.02:
            for s in (-1, 1):
                if depth < 2 or rng.random() < .8: grow(pts[-1], ang + s * rng.uniform(.20, .46), l * rng.uniform(.74, .92), r * .74, depth + 1)
    grow(np.asarray(p, float) - [0, 2, 0], 0, h * .22, 1.7, 0); grow(np.asarray(p, float), .5, h * .2, 1.1, 1); grow(np.asarray(p, float), -.5, h * .2, 1.1, 1)
def anemone(p, n, r, col, tips, m=150):
    a, b = basis(n); c, tp = hexc(col), hexc(tips); tube([p - n * 3, p + n * r * .1, p + n * r * .2], [r * .4, r * .45, r * .55], c * .4, "soft", 12, cap=True)
    for i in range(m):
        k = np.sqrt((i + .5) / m); th = i * 2.39996; o = p + n * r * .2 + (a * np.cos(th) + b * np.sin(th)) * k * r * .7; d = unit(n * (1.15 - k * .85) + (a * np.cos(th) + b * np.sin(th)) * k + [0, .35, 0] + rng.standard_normal(3) * .22); l = r * rng.uniform(.75, 1.15); s = np.linspace(0, 1, 5)[:, None]; path = o + d * l * s + np.array([0, -.42, -.10]) * l * s ** 2.2 + a * np.sin(s * 4 + i) * l * .12 + b * np.sin(s * 3 + i * 1.7) * l * .10; tube(path, np.array([.95, .9, .8, .66, .74]) * (r / 17), np.where(s > .9, tp, c * (.45 + .55 * s)), "soft", 4, sway=.35 + 1.25 * s[:, 0] ** 1.4)
def plates(p, n, r, col, rim, m=3):
    c, e = hexc(col), hexc(rim); out = unit(np.array([n[0] * .6, 0, min(n[2], -.3)]))
    for j in range(m):
        rr = r * (1 - .13 * j); o = p + np.array([0, 1, 0]) * (j * r * .24 + 1) - out * r * (.05 - .06 * j) + np.cross(out, [0, 1, 0]) * rng.uniform(-.25, .25) * r; th = np.linspace(-1.7, 1.7, 28)[None] + np.arctan2(out[2], out[0]) + rng.uniform(-.3, .3); s = np.linspace(.05, 1, 6)[:, None]; R = rr * s * (1 + .09 * np.sin(4 * th + j) + .05 * np.sin(9 * th + 2 * j)); h = rr * (.26 * s ** 2.2 + .05 * np.sin(5 * th + j) * s ** 2); fc = grid(28, 6); cc = np.repeat(np.where(s > .93, e, c * (.55 + .5 * s)), 28, 0)
        for sd in (1, -1):
            vv = np.stack([o[0] + R * np.cos(th), o[1] + h + sd * .5, o[2] + R * np.sin(th)], -1).reshape(-1, 3); nq = normals(vv, fc); fl = nq[:, 1].sum() * sd < 0; add(vv, -nq if fl else nq, cc * (1 if sd > 0 else .5), "polyp", fc[:, ::-1] if fl else fc)
def buttons(m, cols):   # little flat polyps with a bright middle, in patches
    for _ in range(m):
        i = rng.integers(len(RV)); p0, n0 = RV[i], RN[i]
        if n0[1] < .05 or n0[2] > .3 or p0[1] < sand(p0[0], p0[2]) + 6 or p0[2] > 104: continue
        c, mid = [hexc(q) for q in cols[rng.integers(len(cols))]]; near = np.argsort(((RV - p0) ** 2).sum(1))[:7]
        for k in near:
            p, n = RV[k] + RN[k] * .5, RN[k]; a, b = basis(n); r = rng.uniform(1.0, 1.7); th = np.arange(6) / 6 * 2 * np.pi; ring = a * np.cos(th)[:, None] + b * np.sin(th)[:, None]; vv = np.vstack([p + n * .5, p + ring * r * .5 + n * .75, p + ring * r + n * .35]); add(vv, np.vstack([n, unit(n + ring * .4), unit(n * .6 + ring)]), np.vstack([mid, np.tile(c, (6, 1)), np.tile(c * .55, (6, 1))]), "soft", [[0, 1 + (j + 1) % 6, 1 + j] for j in range(6)] + [t for j in range(6) for t in ([1 + j, 1 + (j + 1) % 6, 7 + (j + 1) % 6], [1 + j, 7 + (j + 1) % 6, 7 + j])])
# who lives where: the big ones first
def put(fn, test, gap, *a):
    p, n = spot(test, gap)
    if p is not None: was = sum(map(len, F)); fn(p, n, *a); print(getattr(fn, '__name__'), sum(map(len, F)) - was, p.round())
    else: print("no room for", fn.__name__)
def near(x, y, r=26, z=130): return lambda p, n: abs(p[0] - x) < r and abs(p[1] - y) < r and p[2] < z and front(p, n)
put(lambda p, n: table(p, 25, "#4F7FA8", "#CFE8FF"), near(-134, 146, 18), 20); put(lambda p, n: table(p, 20, "#6E8F4A", "#E2F3B4"), near(168, 142, 20), 16); put(lambda p, n: table(p, 15, "#8A5FA0", "#F0D2FF"), near(-60, 124, 16), 12)
put(staghorn, near(-178, 132, 20), 15, 27, "#3F6FD0", "#D6ECFF"); put(staghorn, near(128, 106, 18), 13, 24, "#C77A2E", "#FFE9B8"); put(staghorn, near(-60, 88, 16), 12, 20, "#D0588E", "#FFD9EC"); put(staghorn, near(188, 112, 20), 12, 21, "#59A66A", "#E8FFD8"); put(staghorn, near(-112, 60, 22, 70), 10, 17, "#8C62C9", "#EADBFF"); put(staghorn, near(60, 52, 24), 9, 15, "#4E9BC9", "#E4F8FF")
put(staghorn, near(-20, 62, 20), 8, 14, "#D98A3A", "#FFF0C4", 7); put(staghorn, near(168, 70, 24, 70), 9, 15, "#4FA8A0", "#E0FFF6", 7); put(staghorn, near(-190, 84, 24), 9, 14, "#B9566E", "#FFE0E4", 7); put(staghorn, near(110, 84, 24), 9, 14, "#7A6BD0", "#E8E2FF", 7)
put(plates, near(-176, 84, 22), 15, 22, "#C9562C", "#FFD08A"); put(plates, near(150, 76, 22), 15, 21, "#6B4FA3", "#E3A8F0"); put(plates, near(-40, 60, 20), 11, 15, "#3E8F62", "#D8F59A")
put(dome, near(-150, 58, 26, 60), 13, 13, "#5E8F3E"); put(dome, near(92, 54, 22), 12, 12, "#B07A3A"); put(dome, near(184, 74, 20), 10, 10, "#3E8E7A"); put(dome, near(-96, 142, 18), 9, 8.5, "#B5733E"); put(dome, near(-28, 58, 18), 9, 9, "#8E5A9A"); put(dome, near(34, 50, 22), 9, 9.5, "#A8B24A"); put(lambda p, n: dome(p, n, 8, "#C25A44", "polyp"), near(-186, 60, 22), 8)
put(sponges, near(-190, 118, 22), 11, 25, "#8E4FC0"); put(sponges, near(108, 62, 20), 10, 20, "#E0A42E"); put(sponges, near(-128, 118, 22), 9, 17, "#D2662E"); put(sponges, near(150, 124, 20), 9, 19, "#5E6FD0")
put(lambda p, n: fan(p, 46, "#8E3FB0", .25), near(-84, 58, 22), 9); put(lambda p, n: fan(p, 42, "#E0702E", -.3), near(188, 92, 26), 9); put(lambda p, n: fan(p, 34, "#D23F5E", .1), near(14, 52, 22), 8)
put(anemone, near(-104, 74, 34, 104), 12, 17, "#7FA05A", "#E6B7F2"); put(anemone, near(130, 62, 34, 104), 11, 15, "#B48A5E", "#D6F7C2", 120)
for x, y, c in ((-150, 78, "#C98A3A"), (-172, 60, "#4F9E6A"), (-120, 60, "#B8566A"), (-60, 70, "#7F9F3E"), (166, 92, "#C2703A"), (140, 70, "#5E7FC0"), (190, 60, "#9A5EB0")): put(staghorn, near(x, y, 26, 84), 7, 11, c, "#FFF4DC", 6)
for x, y, c in ((-184, 74, "#D2A03A"), (-138, 96, "#A04F9A"), (120, 74, "#3F8FA8")): put(plates, near(x, y, 24, 90), 9, 12, c, "#FFE9C0")
for x in (-196, -160, -80, 84, 112, 176): put(lambda p, n: dome(p, n, rng.uniform(4, 6.5), ["#7FA04A", "#C9774A", "#5F86C2", "#B05E94"][int(abs(x)) % 4], "polyp" if x % 3 else "brain"), near(x, 80, 60), 5)
buttons(42, [("#2FA36B", "#F2E05A"), ("#C94F6E", "#7DF0C2"), ("#4E6FD8", "#FFB45A"), ("#D88A2E", "#4FE0D0")])
# on the sand: a small old anchor, half buried and grown over, a blue star, stones and shells
def lay(x, d, up=0): return np.array([x, float(sand(x, d)) + up, d])
o = lay(-6, 46, 4); ca, sa = np.cos(-.42), np.sin(-.42); A = lambda x, y, z=0: o + [x * ca - y * sa, (x * sa + y * ca) * .97, z + y * .28]; iron = hexc("#7A5636")
tube([A(0, 31), A(0, 20), A(0, 8), A(0, -9)], [1.7, 1.5, 1.6, 2.1], iron, "rock", 8); tube([A(-10, 22), A(0, 22.6), A(10, 22)], [1.2, 1.4, 1.2], iron, "rock", 7); th = np.linspace(0, 2 * np.pi, 15); tube([A(3.6 * np.sin(t), 34.4 + 3.6 * np.cos(t)) for t in th], .8, iron, "rock", 6, cap=False); th = np.linspace(-1.25, 1.25, 11); tube([A(17 * np.sin(t), 7 - 16 * np.cos(t)) for t in th], 1.7 - .5 * np.abs(th), iron, "rock", 8)
for s in (-1, 1): vv = np.array([A(s * 20.5, 7), A(s * 12.4, 1.8, -3), A(s * 12.4, 1.8, 3), A(s * 18.2, -2.6)]); add(np.vstack([vv, vv]), np.vstack([np.tile([0, 1, -.4], (4, 1)), np.tile([0, -1, .4], (4, 1))]), iron, "rock", [[0, 1, 2], [1, 3, 2], [4, 6, 5], [5, 6, 7]])
c0 = lay(30, 30, 1.2)
for i in range(5): t = i * 2 * np.pi / 5 + .3; s = np.linspace(0, 1, 6)[:, None]; pp = c0 + np.array([np.cos(t), 0, np.sin(t)]) * 8.6 * s + np.array([-np.sin(t), 0, np.cos(t)]) * np.sin(s * 2.4) * 1.3; pp[:, 1] = sand(pp[:, 0], pp[:, 2]) + 1.0; tube(pp, np.linspace(1.75, .8, 6), hexc("#2F6FE0") * (.7 + .3 * s), "sponge", 7)
for i in range(120):
    x, d = rng.uniform(-W, W), 6 + 100 * rng.random() ** 1.4; r = rng.uniform(.7, 2.6) if i % 7 else rng.uniform(3, 5.5); p = lay(x, d, r * .2); u1 = np.arange(8) / 8 * 2 * np.pi; ph = np.linspace(.05, 1.7, 4); T1, P1 = np.meshgrid(u1, ph); j = 1 + .22 * np.sin(3 * T1 + i) * np.sin(P1); vv = np.stack([np.sin(P1) * np.cos(T1) * j * r * 1.25, np.cos(P1) * r * .7, np.sin(P1) * np.sin(T1) * j * r], -1).reshape(-1, 3) + p; fc = grid(8, 4, True); nq = normals(vv, fc); fl = (nq * (vv - p)).sum() < 0; add(vv, -nq if fl else nq, hexc(["#A89A86", "#8F7F72", "#CDBFA8", "#9A6F7E", "#E4DACA"][i % 5]), "rock", fc[:, ::-1] if fl else fc)
V, N, C, K, S, F = np.vstack(V), np.vstack(N), np.vstack(C), np.concatenate(K), np.concatenate(S), np.vstack(F); inside = (np.abs(V[F][:, :, 0]) < W + 9).any(1) & (V[F][:, :, 2] > -4).any(1) & (V[F][:, :, 2] < D + 3).any(1); F = F[inside]
print("points", len(V), "triangles", len(F)); assert np.isfinite(V).all()
np.concatenate([V, N, C, K[:, None], S[:, None]], 1).astype("<f4").tofile(OUT + "/v.bin"); F.astype("<u4").tofile(OUT + "/f.bin")

# ---------- the tiles: what the surfaces are like close up ----------
Q = 512; I, J = np.meshgrid(np.arange(Q), np.arange(Q)); fb = lambda s0, sd: sum(noise((Q, Q), s0 / 2 ** k, sd + k) * .55 ** k for k in range(5))
def cells(m, sd, jit=.42):
    r = np.random.default_rng(sd); g = np.stack(np.meshgrid(np.arange(m), np.arange(m)), -1) + .5 + r.uniform(-jit, jit, (m, m, 2)); g = g[:, :] + 0; g[1::2, :, 0] += .5 * (jit < .3); pts = (g.reshape(-1, 2) / m * Q); from scipy.spatial import cKDTree; d, i = cKDTree(pts % Q, boxsize=Q).query(np.stack([I, J], -1).reshape(-1, 2) + .01, k=2); return d.reshape(Q, Q, 2) / (Q / m), i[:, 0].reshape(Q, Q)
to = lambda h, m=.5, s=.16: np.clip(m + s * (h - h.mean()) / h.std(), 0, 1)
d, i = cells(15, 1); d2, _ = cells(38, 2); pits = np.clip(1 - d2[..., 0] * 2.6, 0, 1) ** 1.3 * (noise((Q, Q), 18, 9) > -.3); rock = to(fb(40, 1) * 1 + 1.1 * np.minimum(d[..., 1] - d[..., 0], .5) - 1.9 * pits + .35 * noise((Q, Q), 1.1, 3))
g1, k1 = cells(64, 5); r5 = np.random.default_rng(5).uniform(-1, 1, 64 * 64); sandt = to(.9 * (1 - g1[..., 0] * 1.5) + .7 * r5[k1] + .35 * noise((Q, Q), 1, 6) + .4 * fb(60, 7), .52, .13)
g2, k2 = cells(26, 8, .2); ringy = np.exp(-((g2[..., 0] - .30) / .11) ** 2) * 1.3 - 1.1 * np.exp(-(g2[..., 0] / .15) ** 2) - .5 * np.clip(g2[..., 0] - .42, 0, 1) * 4; polyp = to(ringy + .15 * noise((Q, Q), 1.2, 10) + .15 * fb(50, 12), .5, .17)
U, B = np.ones((256, 256)), np.zeros((256, 256)); B[:] = np.random.default_rng(4).random((256, 256)) < .25; U -= B * .5; lap = lambda a: nd.convolve(a, np.array([[.05, .2, .05], [.2, -1, .2], [.05, .2, .05]]), mode="wrap")
for _ in range(5200): UV = U * B * B; U, B = U + .16 * lap(U) - UV + .029 * (1 - U), B + .08 * lap(B) + UV - (.029 + .057) * B
brain = nd.gaussian_filter(np.array(Image.fromarray(((B - B.min()) / np.ptp(B) * 255).astype("u1")).resize((Q, Q), 3), float), .8, mode="wrap"); brain = to(brain / 128 + .12 * noise((Q, Q), 1.3, 13) + .10 * np.sin(J * 2 * np.pi * 64 / Q), .5, .2)
sp, _ = cells(34, 14); sponge = to(fb(26, 15) * .5 - 1.6 * np.clip(1 - sp[..., 0] * 2.9, 0, 1) + .4 * noise((Q, Q), 1.4, 16)); st = nd.gaussian_filter(np.random.default_rng(17).standard_normal((Q, Q)), (9, 1.3), mode="wrap"); fz, _ = cells(56, 18); soft = to(st / st.std() * .6 + .7 * (1 - fz[..., 0] * 1.8) + .3 * fb(40, 19), .53, .11)
sheet = np.vstack([rock, sandt, polyp, brain, sponge, soft]); Image.fromarray((sheet * 255).astype("u1")).convert("RGB").save(ROOT + "/art/harbor/lobbyreefskin.webp", quality=82, method=6); print("tiles", os.path.getsize(ROOT + "/art/harbor/lobbyreefskin.webp"))

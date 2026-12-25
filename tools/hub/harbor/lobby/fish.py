# The fish in the main lobby's tank: real kinds from a warm reef, painted from numbers (scales, fin rays, gill covers, eyes), and a body for each to wear its picture.
#   python3 tools/hub/harbor/lobby/fish.py WORK        writes art/harbor/lobbyfish.webp (one 512 x 256 picture a kind, one under another; see-through where there is no fish) and WORK/fish.json for reef.mjs
# KINDS is the order js/lobbyTank.js counts them in. pip install numpy scipy pillow
import sys, os, json, numpy as np
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator as Pch, splprep, splev
from PIL import Image, ImageDraw
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../..")); OUT = sys.argv[1]
S = 4; TW, TH = 512 * S // 2, 256 * S // 2   # painted twice as big, then made smaller
hx = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); bump = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
def mix(a, b, m): return a * (1 - m[..., None]) + b * m[..., None]
rng = np.random.default_rng(2); grain = lambda s, k: (lambda q: q / q.std())(nd.gaussian_filter(np.random.default_rng(k).standard_normal((TH, TW)), s))
def curve(pts, n=240, closed=False):
    p = np.array(pts, float); p = np.vstack([p, p[:1]]) if closed else p; t, _ = splprep(p.T, s=0, k=min(3, len(p) - 1), per=closed); return np.stack(splev(np.linspace(0, 1, n), t), 1)
def make(name, h, body, fins, paint, eye, pec, thick=.36, scale=62, fin_c=None, gill=.30, bright=1.0):
    """h: how far up and down the picture goes. body: [x, top, foot] from nose to tail. fins: [outline, where its rays come from, how many rays]. pec: where the side fin sits, how long, its color."""
    X, Y = np.meshgrid((np.arange(TW) + .5) / TW, h - (np.arange(TH) + .5) / TH * 2 * h); b = np.array(body, float); top, foot = Pch(b[:, 0], b[:, 1]), Pch(b[:, 0], b[:, 2]); x0, x1 = b[0, 0], b[-1, 0]; xc = np.clip(X, x0, x1); U, L = top(xc), foot(xc); mid, hf = (U + L) / 2, np.maximum((U - L) / 2, 1e-4); yn = (Y - mid) / hf; ax = h * 2 / TH; inside = np.clip((hf - np.abs(Y - mid)) / ax + .5, 0, 1) * (X >= x0) * (X <= x1)
    col = paint(X, Y, yn, U, L)
    # scales: rows of little overlapping rounds, each darker at its edge and lighter at its middle, smaller toward the tail
    k = scale; a = X * k; r = Y * k * 1.12; row = np.floor(r); a2 = a + .5 * (row % 2); cx, cy = (a2 % 1) - .5, (r % 1) - .5; edge = np.sqrt((cx * 1.05 + .28) ** 2 + (cy * .95) ** 2); sc = (st(.30, .62, edge) - .45) * st(gill - .02, gill + .05, X) * (1 - st(x1 - .04, x1, X)) * (1 - .5 * np.abs(yn) ** 6); col = col * (1 - .15 * sc[..., None]) + .035 * np.clip(-sc, 0, 1)[..., None]
    col *= 1 + .035 * grain(2.2, 5)[..., None] + .025 * grain(9, 6)[..., None]; lat = bump(yn, .34 - .25 * st(.3, .8, X) + .12 * np.sin(X * 5), .022) * st(gill + .02, gill + .06, X) * (1 - st(x1 - .06, x1, X)); col *= 1 - .22 * (lat * (np.sin(X * 330) * .5 + .5))[..., None]
    gx = gill - .055 * (yn * 1.15) ** 2 + .012 * np.sin(yn * 4); g = bump(X, gx, .006) * st(.95, .6, np.abs(yn)); col *= 1 - .5 * g[..., None]; col += .07 * (bump(X, gx - .014, .008) * st(.95, .6, np.abs(yn)))[..., None]; col *= 1 - .22 * (bump(X, gx - .055, .004) * st(.6, .2, np.abs(yn + .2)))[..., None]   # the gill cover, and the line before it
    ny = float((top(x0 + .02) + foot(x0 + .02)) / 2); mo = bump(Y, ny - .012 - .22 * (X - x0), .0035) * st(x0 + .062, x0 + .035, X) * inside; col *= 1 - .75 * mo[..., None]
    alpha = inside.copy(); rgb = col.copy()
    # fins, behind the body
    fa, fc = np.zeros_like(X), np.zeros_like(col)
    for f in fins:
        out, o, n = f[0], f[1], f[2]; pal = f[3] if len(f) > 3 else fin_c; im = Image.new("L", (TW * 2, TH * 2)); q = curve(out, 300, True) if len(out) > 4 else np.array(out, float); ImageDraw.Draw(im).polygon([(x * TW * 2, (h - y) / (2 * h) * TH * 2) for x, y in q], fill=255); m = np.asarray(im.resize((TW, TH), Image.LANCZOS), float) / 255; ang = np.arctan2(Y - o[1], X - o[0]); rad = np.hypot(X - o[0], Y - o[1]); ray = np.abs(np.sin(ang * n)) ** .6; split = np.abs(np.sin(ang * n * 2)) ** .6; far = nd.distance_transform_edt(m > .5) * ax
        c = pal(X, Y, far, ray) if callable(pal) else np.broadcast_to(pal, col.shape); c = c * (.66 + .34 * (ray * .75 + split * .25))[..., None] * (1 + .03 * grain(1.3, 8)[..., None]); fc = mix(fc, c, m); fa = np.maximum(fa, m * (.70 + .14 * (1 - ray)))
    deep = nd.distance_transform_edt(inside > .5) * ax; rgb = mix(fc, rgb, inside); alpha = np.maximum(inside, fa); shade = st(0, .05, deep); rgb = np.where((inside > .5)[..., None], rgb * (.80 + .20 * shade)[..., None], rgb)
    if eye:
        ex, ey, er, iris = eye; d = np.hypot(X - ex, Y - ey) / er; e = lambda a, w=.10: st(a + w, a - w, d); rgb = mix(rgb, rgb * .5, e(1.28, .16)); ir = hx(iris) * (.75 + .35 * np.sin(np.arctan2(Y - ey, X - ex) * 23)[..., None] * .12 + .25 * (1 - d)[..., None]); rgb = mix(rgb, ir, e(1.0)); rgb = mix(rgb, np.full(3, .015), e(.62, .07)); rgb = mix(rgb, np.full(3, .04), bump(d, 1.0, .09) * .8); rgb = mix(rgb, np.ones(3), st(.30, .16, np.hypot(X - ex + er * .22, Y - ey - er * .30) / er) * .95)
    # the side fin has a corner of the picture to itself: nose side, at the foot
    pw, ph = .17, .22; PXx, PYy = X / pw, (Y + h) / (2 * h * ph); inp = (PXx < 1) * (PYy < 1); o = np.array([.04, .5]); dx, dy = PXx - o[0], (PYy - o[1]); ang = np.arctan2(dy, dx); rad = np.hypot(dx, dy * 1.15); lim = .90 * np.clip(np.cos(ang * 1.35), 0, 1) ** .45 * (.92 + .05 * np.cos(ang * 40)); m = st(lim, lim - .05, rad) * (np.abs(ang) < 1.1) * inp; ray = np.abs(np.sin(ang * 19)) ** .6; pc = np.asarray(pec[3], float) * (.62 + .38 * ray)[..., None] * (1 - .12 * rad)[..., None]; rgb = np.where((inp > 0)[..., None], np.where((m > .02)[..., None], pc, 0), rgb); alpha = np.where(inp > 0, m * (.66 + .16 * (1 - ray)), alpha)
    # colors carried out past the edge, so no dark line shows round it
    hard = alpha > .5; idx = nd.distance_transform_edt(~hard, return_distances=False, return_indices=True); rgb = np.where(hard[..., None], rgb, rgb[idx[0], idx[1]]); rgb = np.clip(rgb * bright, 0, 1)
    im = Image.fromarray((np.dstack([rgb, np.clip(alpha, 0, 1)]) * 255).astype("u1"), "RGBA"); r, a = im.convert("RGB").resize((512, 256), Image.LANCZOS), im.split()[3].resize((512, 256), Image.LANCZOS); im = Image.merge("RGBA", (*r.split(), a))
    # its body: rings from nose to tail, then its fins as one sheet, then a fin on each side
    P, N, Tt, K, I = [], [], [], [], []; nx, na = 15, 12; xs = x0 + (x1 - x0) * (np.linspace(0, 1, nx) ** 1.12); xs[0] += .002
    fat = Pch([0, .12, .32, .62, 1], [.42, .92, 1, .72, .16]); H = max((top(xs) - foot(xs)) / 2)
    for i, x in enumerate(xs):
        u, l = float(top(x)), float(foot(x)); m0, hh = (u + l) / 2, max((u - l) / 2, .002); w = thick * H * float(fat((x - x0) / (x1 - x0)))
        for j in range(na): t = j / na * 2 * np.pi; y, z = m0 + hh * np.cos(t), w * np.sign(np.sin(t)) * abs(np.sin(t)) ** .92; P.append([.5 - x, y, z]); N.append([0, np.cos(t) / hh, np.sin(t) / max(w, .004)]); Tt.append([x, (h - y) / (2 * h)]); K.append(0)
    for i in range(nx - 1):
        for j in range(na): a, b2 = i * na + j, i * na + (j + 1) % na; I += [a, a + na, b2, b2, a + na, b2 + na]
    P0 = np.array(P); N0 = np.array(N); slope = np.gradient(P0.reshape(nx, na, 3), axis=0); ringt = np.roll(P0.reshape(nx, na, 3), -1, 1) - np.roll(P0.reshape(nx, na, 3), 1, 1); nn = np.cross(slope, ringt).reshape(-1, 3); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; nn *= np.sign((nn * N0).sum(1, keepdims=True) + 1e-9); N = nn.tolist()
    s = 14; base = len(P)
    for i in range(s + 1):
        for j in range(2): x = i / s; y = h * (1 - 2 * j) * .996; P.append([.5 - x, y, 0]); N.append([0, 0, 1]); Tt.append([x, j * .998 + .001]); K.append(1)
    for i in range(s): a = base + i * 2; I += [a, a + 1, a + 2, a + 2, a + 1, a + 3]
    pxx, py, pl, _ = pec; pl *= 1.35; w = thick * H * float(fat((pxx - x0) / (x1 - x0))) * .93; el = pl * (2 * h * ph) / pw * .9
    for sd in (1, -1):
        base = len(P)
        for i in range(3):
            for j in range(3): t, v = i / 2, j / 2; P.append([.5 - pxx - pl * t * .80, py + (v - .5) * el - t * pl * .22, sd * (w + pl * t * .55 + .006 * i)]); N.append([.5 * sd * 0 + .55, 0, .83 * sd]); Tt.append([t * pw * .99, 1 - ph + (1 - v) * ph * .99]); K.append(2 if sd > 0 else 3)
        for i in range(2):
            for j in range(2): a = base + i * 3 + j; I += [a, a + 3, a + 1, a + 1, a + 3, a + 4]
    f = lambda a: [round(float(q), 5) for r2 in a for q in r2]; return im, dict(name=name, p=f(P), n=f(N), t=f(np.clip(Tt, 0, 1)), s=K, i=[int(q) for q in I])
W3 = np.ones(3); K3 = np.full(3, .03)
def fork(x, h1, tip, n=.06, r=.0): return [[x, h1], [x + (tip[0] - x) * .5, h1 + (tip[1] - h1) * .62], tip, [x + n, 0], [tip[0], -tip[1]], [x + (tip[0] - x) * .5, -h1 - (tip[1] - h1) * .62], [x, -h1]]
kinds = []
def clown(X, Y, yn, U, L):
    c = mix(np.broadcast_to(hx("#FF7A12"), X.shape + (3,)), hx("#E4490A"), st(.2, 1, yn) * .8); c = mix(c, hx("#FFB45A"), st(-.35, -1, yn) * .6)
    for x, w, b in ((.265, .040, .02), (.525, .046, -.045), (.80, .024, .0)): d = np.abs(X - x - b * np.cos(yn * 1.5) + .02); c = mix(c, K3, st(w + .017, w + .008, d)); c = mix(c, hx("#F6F7F2"), st(w + .003, w - .004, d))
    return c
edge = lambda c, e, w=.022: (lambda X, Y, far, ray: mix(np.broadcast_to(hx(c), X.shape + (3,)), hx(e), st(w, w * .55, far)))
kinds.append(make("clown", .30, [[.02, .012, -.03], [.06, .055, -.075], [.14, .115, -.125], [.28, .165, -.165], [.45, .175, -.17], [.62, .135, -.135], [.75, .075, -.078], [.84, .062, -.062]],
    [([[.26, .13], [.33, .225], [.45, .245], [.53, .20], [.60, .235], [.70, .205], [.74, .10], [.5, .1]], (.52, -.32), 34), ([[.55, -.12], [.60, -.235], [.68, -.225], [.75, -.12], [.72, -.05]], (.55, .16), 30), ([[.34, -.14], [.40, -.255], [.45, -.25], [.45, -.14]], (.36, -.02), 22), ([[.80, .05], [.88, .098], [.96, .085], [.99, .0], [.96, -.085], [.88, -.098], [.80, -.05]], (.72, 0), 34)], clown, (.125, .038, .022, "#E88A2A"), (.33, -.03, .13, hx("#FF7A12")), .44, 58, edge("#FF7A12", "#120A06"), .25))
def tang(X, Y, yn, U, L):
    c = mix(np.broadcast_to(hx("#1450E0"), X.shape + (3,)), hx("#0A2FA8"), st(.3, 1, yn) * .7); c = mix(c, hx("#3E86FF"), st(-.1, -.9, yn) * .5); up = .30 + .10 * np.sin((X - .2) * 4); d1 = st(up - .05, up + .02, yn) * st(.97, .90, yn) * st(.15, .20, X); arm = np.abs(yn - (.42 - 1.35 * st(.30, .56, X) + 1.15 * st(.56, .82, X))) - (.16 + .10 * st(.4, .7, X)); d2 = st(.05, -.03, arm) * st(.27, .33, X); d3 = st(.70, .78, X) * st(.95, .8, np.abs(yn)); c = mix(c, hx("#070B22"), np.clip(d1 + d2 + d3 * .9, 0, 1)); ye = st(.0, .03, X - .765 - .28 * np.abs(yn)); return mix(c, hx("#FFD21A"), ye)
def tangtail(X, Y, far, ray): c = np.broadcast_to(hx("#FFD21A"), X.shape + (3,)); return mix(c, hx("#0A1030"), st(.085, .10, np.abs(Y) - .0 + .0 * X) * 1.0)
bl = edge("#0F3FC8", "#05081C", .016)
kinds.append(make("bluetang", .33, [[.02, .0, -.03], [.05, .05, -.06], [.12, .125, -.12], [.25, .20, -.19], [.42, .225, -.215], [.60, .18, -.17], [.74, .085, -.085], [.84, .042, -.042]],
    [([[.18, .15], [.26, .245], [.42, .285], [.58, .25], [.71, .165], [.74, .07], [.45, .1]], (.55, -.55), 58, bl), ([[.36, -.18], [.45, -.27], [.58, -.245], [.70, -.16], [.73, -.07], [.5, -.1]], (.55, .5), 52, bl), ([[.30, -.17], [.35, -.25], [.40, -.21], [.39, -.17]], (.32, -.05), 22, bl), (fork(.82, .038, [.99, .135], .115), (.70, 0), 36, tangtail)], tang, (.135, .062, .018, "#C9A24A"), (.29, -.02, .13, hx("#3B74F0")), .27, 74, None, .245))
def yellow(X, Y, yn, U, L): c = mix(np.broadcast_to(hx("#FFD60A"), X.shape + (3,)), hx("#F0A900"), st(.35, 1, yn) * .65); c = mix(c, hx("#FFEB6A"), st(.0, -.9, yn) * .5); return mix(c, W3, bump(X, .815, .02) * bump(yn, 0, .3) * .95)
yf = edge("#FFCB00", "#F2A800", .02)
kinds.append(make("yellowtang", .40, [[.015, -.045, -.075], [.05, -.02, -.085], [.11, .05, -.105], [.18, .145, -.16], [.30, .235, -.225], [.45, .25, -.24], [.62, .19, -.185], [.76, .075, -.08], [.84, .045, -.05]],
    [([[.20, .15], [.27, .30], [.42, .375], [.60, .355], [.74, .235], [.77, .07], [.5, .1]], (.50, -.40), 44, yf), ([[.33, -.20], [.42, -.33], [.57, -.345], [.72, -.235], [.76, -.07], [.5, -.1]], (.50, .36), 40, yf), ([[.27, -.20], [.32, -.29], [.37, -.25], [.36, -.2]], (.29, -.08), 20, yf), ([[.82, .04], [.90, .10], [.985, .135], [.965, .0], [.985, -.135], [.90, -.10], [.82, -.045]], (.70, 0), 36, yf)], yellow, (.165, .072, .018, "#7A5A1A"), (.30, -.02, .13, hx("#FFD400")), .22, 86, None, .25))
def emperor(X, Y, yn, U, L):
    s = np.sin((Y - .30 * (X - .3) + .02 * np.sin(X * 7)) * 128); c = mix(np.broadcast_to(hx("#1C46A8"), X.shape + (3,)), hx("#FFC928"), st(-.1, .35, s)); face = st(.30, .285, X + .10 * yn ** 2 - .02); c = mix(c, hx("#7FA6CC"), face); mask = bump(X, .155 + .05 * yn, .034) * st(-.35, -.1, yn); mask2 = st(.045, .035, np.abs(X - .315 + .09 * yn ** 2)) * st(.55, .3, yn) * st(-1.0, -.7, yn); c = mix(c, hx("#0A0E22"), np.clip(st(.45, .6, mask) + mask2, 0, 1)); c = mix(c, hx("#5FC4FF"), np.clip(st(.28, .36, mask) * st(.56, .46, mask), 0, 1) + bump(np.abs(X - .315 + .09 * yn ** 2), .050, .005) * st(.55, .3, yn) * .9); return mix(c, hx("#C9D8E4"), st(.085, .055, X))
def empanal(X, Y, far, ray): return mix(np.broadcast_to(hx("#132C6E"), X.shape + (3,)), hx("#4C9BE8"), st(.2, .7, np.sin(far * 330)))
def empdors(X, Y, far, ray): s = np.sin((Y - .30 * (X - .3) + .02 * np.sin(X * 7)) * 128); return mix(np.broadcast_to(hx("#1C46A8"), X.shape + (3,)), hx("#FFC928"), st(-.1, .35, s))
kinds.append(make("emperor", .38, [[.015, -.01, -.045], [.05, .035, -.075], [.12, .125, -.135], [.24, .215, -.205], [.42, .25, -.235], [.60, .215, -.205], [.74, .12, -.12], [.83, .07, -.07]],
    [([[.24, .18], [.36, .285], [.52, .315], [.68, .325], [.80, .27], [.80, .13], [.76, .06], [.5, .1]], (.35, -.45), 52, empdors), ([[.42, -.2], [.52, -.31], [.66, -.325], [.77, -.25], [.78, -.12], [.74, -.06], [.55, -.1]], (.42, .4), 48, empanal), ([[.27, -.19], [.33, -.315], [.38, -.27], [.37, -.2]], (.29, -.06), 20, hx("#1C3C8C")), ([[.81, .06], [.89, .10], [.97, .09], [.992, 0], [.97, -.09], [.89, -.10], [.81, -.06]], (.70, 0), 34, hx("#FFC61A"))], emperor, (.165, .055, .019, "#E8B23A"), (.33, -.03, .13, hx("#16264F")), .27, 80, None, .275))
def idol(X, Y, yn, U, L):
    c = mix(np.broadcast_to(hx("#F6F2DE"), X.shape + (3,)), hx("#FFD84A"), st(.44, .66, X)); b1 = st(.0, .012, X - .175 + .05 * np.abs(yn)) * st(.0, .012, .345 - .02 * yn - X); b2 = st(.0, .012, X - .625 - .02 * yn) * st(.0, .012, .765 - X); c = mix(c, hx("#0C0B10"), np.clip(b1 + b2, 0, 1)); c = mix(c, hx("#FF9A2A"), bump(X, .095, .022) * st(-.1, .5, yn)); return mix(c, hx("#0C0B10"), st(.04, .02, X) * .8)
def idold(X, Y, far, ray): c = np.broadcast_to(hx("#F6F2DE"), X.shape + (3,)); c = mix(c, hx("#0C0B10"), st(.0, .012, X - .625) * st(.0, .012, .77 - X) * st(.32, .28, Y)); return c
kinds.append(make("idol", .50, [[.0, -.035, -.055], [.05, -.018, -.072], [.10, .025, -.09], [.17, .15, -.16], [.28, .235, -.225], [.42, .25, -.24], [.60, .19, -.185], [.74, .08, -.085], [.82, .045, -.048]],
    [([[.26, .19], [.33, .36], [.45, .445], [.70, .47], [.98, .40], [.72, .425], [.56, .36], [.66, .235], [.75, .09], [.5, .1]], (.42, -.30), 40, idold), ([[.38, -.2], [.50, -.36], [.62, -.33], [.72, -.18], [.75, -.07], [.5, -.1]], (.45, .3), 38, idold), ([[.25, -.2], [.30, -.285], [.34, -.25], [.34, -.2]], (.27, -.08), 20, hx("#141218")), ([[.80, .04], [.90, .115], [.965, .125], [.95, .0], [.965, -.125], [.90, -.115], [.80, -.045]], (.70, 0), 34, lambda X, Y, far, ray: mix(np.broadcast_to(hx("#131118"), X.shape + (3,)), W3, st(.955, .965, X + .4 * Y * Y)))], idol, (.205, .062, .017, "#5A4A2A"), (.33, -.03, .11, hx("#F6E9B0")), .24, 84, None, .27))
def copper(X, Y, yn, U, L):
    c = mix(np.broadcast_to(hx("#F2F3F0"), X.shape + (3,)), hx("#D5E2EE"), st(.0, 1, yn) * .6)
    for x, w, k in ((.205, .013, .10), (.345, .021, .05), (.50, .024, .03), (.665, .026, .0)): d = np.abs(X - x + k * yn * .5); c = mix(c, hx("#8E4A1A"), st(w + .008, w + .002, d)); c = mix(c, hx("#F2841E"), st(w, w - .006, d))
    d = np.abs(X - .775); c = mix(c, hx("#14121A"), st(.017, .011, d)); return mix(c, hx("#F2A24A"), st(.115, .03, X) * st(-.2, .4, yn) * .8)
def copd(X, Y, far, ray):
    c = np.broadcast_to(hx("#F2EFE2"), X.shape + (3,)); d = np.abs(X - .665); c = mix(c, hx("#F2841E"), st(.03, .02, d)); c = mix(c, hx("#F5B25A"), st(.02, .008, far) * .8); e = np.hypot(X - .655, Y - .235); c = mix(c, W3, st(.034, .028, e)); return mix(c, K3, st(.026, .021, e))
kinds.append(make("copperband", .38, [[.0, -.045, -.06], [.06, -.03, -.068], [.115, -.002, -.075], [.18, .10, -.13], [.30, .20, -.20], [.45, .235, -.225], [.62, .205, -.20], [.75, .10, -.10], [.83, .052, -.052]],
    [([[.27, .16], [.38, .275], [.52, .315], [.68, .31], [.76, .22], [.77, .08], [.5, .1]], (.42, -.42), 48, copd), ([[.42, -.2], [.54, -.30], [.68, -.29], [.76, -.18], [.76, -.07], [.55, -.1]], (.44, .36), 44, lambda X, Y, far, ray: copd(X, -np.abs(Y) - 1, far, ray)), ([[.28, -.18], [.33, -.29], [.38, -.25], [.37, -.18]], (.30, -.05), 20, hx("#F0C27A")), ([[.81, .045], [.89, .078], [.975, .082], [.975, -.082], [.89, -.078], [.81, -.045]], (.68, 0), 34, lambda X, Y, far, ray: mix(np.broadcast_to(hx("#F4F1E4"), X.shape + (3,)), hx("#F2B25A"), bump(X, .90, .012)))], copper, (.203, .038, .016, "#C9A860"), (.31, -.04, .11, hx("#F4EBCF")), .24, 82, None, .265))
def chromis(X, Y, yn, U, L): c = mix(np.broadcast_to(hx("#4FC7C9"), X.shape + (3,)), hx("#2C8FC4"), st(.1, 1, yn)); return mix(c, hx("#D9F5EC"), st(.05, -.85, yn) * .9)
gf = edge("#8FD8DC", "#5FB4CC", .012)
kinds.append(make("chromis", .25, [[.02, .0, -.02], [.06, .042, -.05], [.14, .092, -.09], [.28, .138, -.128], [.42, .142, -.135], [.60, .102, -.098], [.72, .05, -.05], [.79, .034, -.034]],
    [([[.26, .11], [.34, .19], [.48, .195], [.60, .175], [.68, .12], [.70, .05], [.5, .05]], (.42, -.4), 46, gf), ([[.48, -.11], [.55, -.185], [.63, -.16], [.70, -.06], [.6, -.05]], (.46, .2), 32, gf), ([[.30, -.11], [.36, -.195], [.40, -.16], [.39, -.11]], (.31, -.02), 20, gf), (fork(.775, .032, [.99, .155], .085), (.66, 0), 34, gf)], chromis, (.125, .022, .021, "#D8E8E0"), (.29, -.015, .12, hx("#BFE9EA")), .40, 46, None, .235))
def gramma(X, Y, yn, U, L): m = st(.40, .60, X + .06 * np.sin(Y * 60)); d = (np.sin(X * 150) * np.sin(Y * 170) > .45) * bump(X, .50, .08); c = mix(np.broadcast_to(hx("#8A2BC9"), X.shape + (3,)), hx("#FFC61A"), np.clip(m + d * .0, 0, 1)); c = mix(c, hx("#5A1496"), st(.3, 1, yn) * .5 * (1 - m)); return mix(c, hx("#1A0A2A"), bump(yn, .22 - .8 * (X - .1), .07) * st(.2, .14, X))
def gramf(X, Y, far, ray): return mix(np.broadcast_to(hx("#9A3AD6"), X.shape + (3,)), hx("#FFC61A"), st(.42, .60, X))
kinds.append(make("gramma", .25, [[.02, .0, -.02], [.06, .045, -.05], [.14, .085, -.085], [.28, .115, -.11], [.45, .112, -.108], [.62, .082, -.08], [.74, .052, -.05], [.80, .046, -.046]],
    [([[.24, .09], [.32, .155], [.48, .17], [.64, .175], [.75, .14], [.74, .05], [.5, .05]], (.45, -.45), 48, gramf), ([[.48, -.09], [.56, -.16], [.68, -.165], [.75, -.11], [.72, -.04]], (.48, .25), 36, gramf), ([[.28, -.09], [.36, -.20], [.42, -.215], [.38, -.10]], (.28, .0), 18, hx("#8A2BC9")), ([[.785, .042], [.88, .085], [.965, .08], [.955, 0], [.965, -.08], [.88, -.085], [.785, -.042]], (.66, 0), 34, hx("#FFC61A"))], gramma, (.125, .024, .021, "#E8E0F2"), (.29, -.015, .11, hx("#C98AF0")), .44, 52, None, .24))
def anth(X, Y, yn, U, L): c = mix(np.broadcast_to(hx("#FF8A3C"), X.shape + (3,)), hx("#F0602E"), st(.2, 1, yn) * .7); c = mix(c, hx("#FFC9B4"), st(-.1, -.95, yn) * .85); return mix(c, hx("#C95AD0"), bump(yn, -.15 - .9 * (X - .15), .05) * st(.30, .24, X) * .8)
af = edge("#FF9A52", "#C96AD8", .010)
kinds.append(make("anthias", .25, [[.02, .0, -.02], [.06, .042, -.045], [.14, .085, -.085], [.28, .12, -.115], [.44, .118, -.112], [.60, .085, -.08], [.70, .05, -.05], [.77, .036, -.036]],
    [([[.24, .10], [.28, .20], [.33, .165], [.48, .175], [.62, .165], [.69, .11], [.69, .05], [.5, .05]], (.45, -.45), 46, af), ([[.47, -.09], [.55, -.17], [.62, -.15], [.69, -.06], [.6, -.05]], (.46, .2), 32, af), ([[.29, -.10], [.35, -.19], [.40, -.15], [.38, -.10]], (.30, -.01), 18, af), (fork(.755, .034, [1.0, .17], .06), (.64, 0), 34, af)], anth, (.125, .024, .020, "#D98AE8"), (.29, -.015, .12, hx("#FFB98A")), .40, 50, None, .235))
# the big one that keeps to itself: Microsoft's "Barramundi Fish" from the Khronos glTF sample models, given to everyone (CC0 1.0). Its own picture, seen from the side, and fewer triangles.
#   https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish       GLB=its .glb file. Without it the one already in the picture and WORK/big.json are kept.
if os.environ.get("GLB"):
    import struct, io, fast_simplification
    from scipy.spatial import cKDTree
    raw = open(os.environ["GLB"], "rb").read(); m = struct.unpack("<I", raw[12:16])[0]; j = json.loads(raw[20:20 + m]); blob = raw[28 + m:]; view = lambda i: (lambda v: blob[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])(j["bufferViews"][i]); prim = j["meshes"][0]["primitives"][0]; acc = lambda i, t, k: np.frombuffer(view(j["accessors"][i]["bufferView"]), t).reshape(-1, k)
    p, nn, uv = [acc(prim["attributes"][k], "<f4", c).astype(float) for k, c in (("POSITION", 3), ("NORMAL", 3), ("TEXCOORD_0", 2))]; idx = acc(prim["indices"], {5123: "<u2", 5125: "<u4"}[j["accessors"][prim["indices"]]["componentType"]], 1).reshape(-1, 3).astype(int); tex = np.asarray(Image.open(io.BytesIO(view(j["images"][j["textures"][j["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]]["bufferView"]))).convert("RGB"), float) / 255
    q = np.stack([-p[:, 2], p[:, 1], p[:, 0]], 1); l = np.ptp(q[:, 0]); q[:, 0] -= (q[:, 0].max() + q[:, 0].min()) / 2; q[:, 1] -= (q[:, 1].max() + q[:, 1].min()) / 2; q /= l; qn = np.stack([-nn[:, 2], nn[:, 1], nn[:, 0]], 1); h = .27; U = np.stack([.5 - q[:, 0], (h - q[:, 1]) / (2 * h)], 1); img, dep = np.zeros((TH, TW, 4)), np.full((TH, TW), -9.0)
    for t in idx:
        a, b, c = U[t] * [TW, TH]; ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(ar) < 1e-9: continue
        x0, y0 = np.floor(np.min([a, b, c], 0)).astype(int); x1, y1 = np.ceil(np.max([a, b, c], 0)).astype(int); gx, gy = np.meshgrid(np.arange(max(0, x0), min(TW, x1 + 1)), np.arange(max(0, y0), min(TH, y1 + 1))); e = .5; w1 = ((gx + e - a[0]) * (c[1] - a[1]) - (gy + e - a[1]) * (c[0] - a[0])) / ar; w2 = ((b[0] - a[0]) * (gy + e - a[1]) - (b[1] - a[1]) * (gx + e - a[0])) / ar; w0 = 1 - w1 - w2; ok = (w0 > -.02) & (w1 > -.02) & (w2 > -.02); z = w0 * q[t[0], 2] + w1 * q[t[1], 2] + w2 * q[t[2], 2]; ok &= z > dep[gy, gx]
        if not ok.any(): continue
        s2 = (w0[..., None] * uv[t[0]] + w1[..., None] * uv[t[1]] + w2[..., None] * uv[t[2]])[ok]; gx, gy = gx[ok], gy[ok]; dep[gy, gx] = z[ok]; img[gy, gx, :3] = tex[np.clip((s2[:, 1] * tex.shape[0]).astype(int), 0, tex.shape[0] - 1), np.clip((s2[:, 0] * tex.shape[1]).astype(int), 0, tex.shape[1] - 1)]; img[gy, gx, 3] = 1
    hard = nd.binary_closing(img[..., 3] > .5, iterations=2); near = nd.distance_transform_edt(img[..., 3] < .5, return_distances=False, return_indices=True); rgb = np.clip(img[near[0], near[1], :3] * 1.5, 0, 1); im = Image.fromarray((np.dstack([rgb, hard]) * 255).astype("u1"), "RGBA"); big = Image.merge("RGBA", (*im.convert("RGB").resize((512, 256), Image.LANCZOS).split(), im.split()[3].resize((512, 256), Image.LANCZOS)))
    v2, t2 = fast_simplification.simplify(q.astype(np.float32), idx.astype(np.int32), target_count=1500, agg=5); near = cKDTree(q).query(v2)[1]; n2 = qn[near]; fl = lambda a: [round(float(x), 5) for x in np.asarray(a).ravel()]; json.dump(dict(name="big", p=fl(v2), n=fl(n2), t=fl(np.clip(np.stack([.5 - v2[:, 0], (h - v2[:, 1]) / (2 * h)], 1), 0, 1)), s=[0] * len(v2), i=[int(x) for x in t2.ravel()]), open(OUT + "/big.json", "w")); big.save(OUT + "/big.png")
kinds.append((Image.open(OUT + "/big.png"), json.load(open(OUT + "/big.json"))))
sheet = Image.new("RGBA", (512, 256 * len(kinds)));
for i, (im, _) in enumerate(kinds): sheet.paste(im, (0, 256 * i))
sheet.save(ROOT + "/art/harbor/lobbyfish.webp", quality=88, method=6, alpha_quality=90, exact=True); json.dump([k for _, k in kinds], open(OUT + "/fish.json", "w")); bg = Image.new("RGBA", (1536, 1024), (24, 84, 120, 255))
for i, (im, _) in enumerate(kinds): bg.alpha_composite(im, ((i % 3) * 512, (i // 3) * 256))
bg.convert("RGB").save(OUT + "/fish.jpg"); print(os.path.getsize(ROOT + "/art/harbor/lobbyfish.webp"), [len(k["p"]) // 3 for _, k in kinds])

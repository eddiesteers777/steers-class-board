# Draws the leaf, frond, grass, flower and bark pictures for the plants outside the Arcade (js/outsidePlants.js): art/hall/plants.webp, and a half size
# one for slower Chromebooks. Everything is drawn here from formulas, by us: no photo, no scan, nobody else's picture.
#   pip install pycairo numpy scipy pillow;   python3 tools/hub/plants/draw.py
# Where each picture sits is CELLS below, and the same list at the top of js/outsidePlants.js.
import cairo, math, random, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SS = 2; W, H = 2048, 1024
CELLS = {"frond": (0, 0, 1024, 256), "frond2": (0, 256, 1024, 256), "leaves": (1024, 0, 512, 512), "leaves2": (1536, 0, 512, 512), "shrub": (0, 512, 512, 512),
    "pink": (512, 512, 256, 256), "gold": (768, 512, 256, 256), "violet": (512, 768, 256, 256), "white": (768, 768, 256, 256), "grass": (1024, 512, 512, 256), "grass2": (1024, 768, 512, 256), "bark": (1536, 512, 256, 512), "palmbark": (1792, 512, 256, 512)}   # the last 28 rows of the two barks are the white strip
R = random.Random(8)
def hx(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def mix(a, b, t): return a + (b - a) * t
class Layers:
    """Paint in layers, from the back forward: each new one drops a soft shadow on what is under it, so leaves sit on top of each other."""
    def __init__(s, w, h): s.w, s.h = w * SS, h * SS; s.rgb = np.zeros((s.h, s.w, 3)); s.a = np.zeros((s.h, s.w)); s.new()
    def new(s): s.sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, s.w, s.h); s.g = cairo.Context(s.sf); s.g.scale(SS, SS); return s.g
    def flat(s, shade=0.5, soft=7, off=(1.5, 3)):
        s.sf.flush(); q = np.ndarray((s.h, s.w, 4), np.uint8, s.sf.get_data()).astype(float) / 255; a = q[..., 3]; c = q[..., [2, 1, 0]]
        sh = nd.shift(nd.gaussian_filter(a, soft * SS), (off[1] * SS, off[0] * SS), order=1); s.rgb *= (1 - shade * np.clip(sh, 0, 1))[..., None]
        s.rgb = c + s.rgb * (1 - a)[..., None]; s.a = a + s.a * (1 - a); s.new()
    def out(s, solid=False):
        a = s.a; c = s.rgb / np.maximum(a, 1e-4)[..., None]
        im = lambda x: np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).resize((s.w // SS, s.h // SS), Image.LANCZOS)).astype(float) / 255
        # colors run on past the edges of the leaves, so no dark line shows round them from far off
        if not solid:
            m = a < 0.5; i = nd.distance_transform_edt(m, return_distances=False, return_indices=True); c = c[i[0], i[1]]
            k = nd.gaussian_filter(np.where(m[..., None], c, c), (3 * SS, 3 * SS, 0)); c = np.where(m[..., None], k, c)
        return im(c), im(a)
def leaf(g, x, y, ang, L, wd, col, lit=1.0, veins=5, curl=0.12, tip=0.62, flip=1):
    """One leaf from its stalk at x, y: two halves that catch the light differently, a pale rib, side veins, a darker rim."""
    g.save(); g.translate(x, y); g.rotate(ang); c = np.clip(col * lit, 0, 1); b = curl * L
    def half(s):
        g.move_to(0, 0); g.curve_to(L * 0.22, s * wd * 1.05 + b * 0.2, L * tip, s * wd + b * 0.8, L, b); g.curve_to(L * 0.66, b * 0.62, L * 0.33, b * 0.15, 0, 0)
    for s, k in ((flip, 1.16), (-flip, 0.8)):
        half(s); p = cairo.LinearGradient(0, 0, L, 0); q = np.clip(c * k, 0, 1); p.add_color_stop_rgb(0, *(q * 0.62)); p.add_color_stop_rgb(0.35, *q); p.add_color_stop_rgb(1, *np.clip(q * 1.12 + 0.02, 0, 1)); g.set_source(p); g.fill()
    pale = np.clip(c * 1.35 + np.array([0.05, 0.06, 0.02]), 0, 1); g.set_source_rgba(*pale, 0.75); g.set_line_width(max(0.5, wd * 0.09)); g.move_to(0, 0); g.curve_to(L * 0.33, b * 0.15, L * 0.66, b * 0.62, L * 0.97, b); g.stroke()
    if veins:
        g.set_line_width(max(0.35, wd * 0.045)); g.set_source_rgba(*pale, 0.38)
        for i in range(1, veins + 1):
            t = i / (veins + 1); bx, by = L * t * 0.92, b * t * t
            for s in (1, -1): r = wd * 0.72 * math.sin(math.pi * min(1, t * 0.9 + 0.12)); g.move_to(bx, by); g.line_to(bx + L * 0.12, by + s * r); g.stroke()
    for s in (1, -1): half(s)
    g.set_source_rgba(*(c * 0.4), 0.5); g.set_line_width(0.6); g.stroke(); g.restore()
def branchlet(w, h, greens, n, L, wd, seed, veins=5, hole=0.0, tip=0.62):
    """A round spray of leaves, many layers deep, thin at the edge: what a tree's crown is made of."""
    R.seed(seed); P = Layers(w, h); cx, cy = w / 2, h / 2; rad = min(w, h) / 2 - L * 0.95
    for lay in range(8):
        k = lay / 7; g = P.g
        if lay < 4:
            g.set_line_cap(cairo.LINE_CAP_ROUND); g.set_source_rgb(0.2, 0.15, 0.1)
            for _ in range(4): a = R.random() * math.tau; r = rad * (0.75 + 0.25 * R.random()); g.set_line_width(w * 0.007); g.move_to(cx, cy); g.curve_to(cx + r * 0.3 * math.cos(a + 0.4), cy + r * 0.3 * math.sin(a + 0.4), cx + r * 0.6 * math.cos(a + 0.2), cy + r * 0.6 * math.sin(a + 0.2), cx + r * math.cos(a), cy + r * math.sin(a)); g.stroke()
        for _ in range(int(n * (1.1 - 0.55 * k))):
            a = R.random() * math.tau; r = rad * math.sqrt(R.random()) * (1.0 - 0.22 * k); lump = 0.86 + 0.14 * math.sin(a * 3 + seed) + 0.08 * math.sin(a * 5 + seed * 2)
            x, y = cx + r * lump * math.cos(a), cy + r * lump * math.sin(a); up = 1 - (y / h); d = a + R.uniform(-1.9, 1.9) * (1.15 - 0.6 * r / rad); c = mix(greens[0], greens[1], min(1, max(0, 0.15 + 0.55 * k + 0.3 * R.random())))
            if R.random() < 0.09: c = mix(c, greens[2], 0.6)
            s = R.uniform(0.7, 1.2); leaf(g, x, y, d, L * s, wd * s, c, (0.56 + 0.5 * k) * (0.84 + 0.28 * up) * R.uniform(0.86, 1.14), veins, R.uniform(-0.22, 0.22), tip, R.choice((1, -1)))
        P.flat(0.27, 5)
    return P.out()
def frond(w, h, old, seed):
    """A palm frond, root at the left, tip at the right: a pale rib and long narrow leaflets that lean toward the tip, a few split or bent."""
    R.seed(seed); P = Layers(w, h); cy = h / 2; g0, g1, dry = hx("#1F6B33"), hx("#7FBF4A"), hx("#C0A257"); n = 62
    for side in (1, -1):
        for lay in range(2):
            for i in range(n):
                if (i + lay) % 2: continue
                t = (i + 0.5 + R.uniform(-0.2, 0.2)) / n; x = w * (0.075 + 0.86 * t); env = math.sin(math.pi * min(1, 0.16 + 0.84 * t ** 0.8)) ** 0.62; L = (h * 0.49) * (0.3 + 0.78 * env) * R.uniform(0.9, 1.06); lean = mix(1.22, 0.42, t ** 1.2) + R.uniform(-0.07, 0.07)
                if old and R.random() < 0.13: continue
                reach = min(L, (h * 0.485) / max(0.2, math.sin(lean))); reach = min(reach, (w - x) * 0.99 / max(0.3, math.cos(lean)) if t > 0.8 else reach); ang = side * lean; wd = h * 0.026 * (0.75 + 0.5 * env)
                c = mix(g0, g1, 0.25 + 0.4 * t + 0.3 * R.random()); c = mix(c, dry, (0.55 if old else 0.0) * R.random() + (0.1 if old else 0)); P.g.save(); leaf(P.g, x, cy + side * 1.5, ang, reach, wd, c, (0.74 if lay == 0 else 1.04) * (1.08 if side < 0 else 0.86) * R.uniform(0.9, 1.1), 0, side * -0.1, 0.4, side); P.g.restore()
            P.flat(0.38, 3, (1, 2))
    g = P.g; g.set_line_cap(cairo.LINE_CAP_ROUND)
    for k, c in ((1.0, hx("#5C6B2B")), (0.55, hx("#C6CF7C"))):
        N = 40
        for i in range(N): t = i / N; g.set_source_rgb(*c); g.set_line_width(k * mix(h * 0.062, h * 0.01, t ** 0.7)); g.move_to(w * (0.004 + 0.955 * t), cy - (1 - k) * h * 0.008); g.line_to(w * (0.004 + 0.955 * (t + 1 / N)), cy - (1 - k) * h * 0.008); g.stroke()
    P.flat(0.3, 3); return P.out()
def blade(g, x, y, ang, L, wd, c0, c1, bend):
    dx, dy = math.sin(ang), -math.cos(ang); tx, ty = x + dx * L + bend * L * 0.5, y + dy * L * (1 - abs(bend) * 0.25); mx, my = x + dx * L * 0.5 + bend * L * 0.08, y + dy * L * 0.55
    p = cairo.LinearGradient(x, y, tx, ty); p.add_color_stop_rgb(0, *(c0 * 0.55)); p.add_color_stop_rgb(0.45, *c0); p.add_color_stop_rgb(1, *c1); g.set_source(p); g.move_to(x - wd, y); g.curve_to(mx - wd, my, mx - wd * 0.3, my - L * 0.1, tx, ty); g.curve_to(mx + wd * 0.9, my - L * 0.04, mx + wd, my, x + wd, y); g.fill()
    g.set_source_rgba(*np.clip(c1 * 1.2, 0, 1), 0.35); g.set_line_width(wd * 0.3); g.move_to(x, y); g.curve_to(mx, my, mx, my, tx, ty); g.stroke()
def grass(w, h, seed, heads):
    R.seed(seed); P = Layers(w, h); a0, a1, dry = hx("#33803A"), hx("#8CC652"), hx("#A9B565")
    for lay in range(5):
        k = lay / 4
        for _ in range(46):
            x = w * R.uniform(0.07, 0.93); edge = 1 - abs(x / w - 0.5) * 0.7; L = h * R.uniform(0.45, 0.93) * edge * (1.06 - 0.3 * k); c = mix(a0, a1, R.uniform(0.2, 0.7)); t = mix(mix(a0, a1, R.uniform(0.6, 1)), dry, 0.35 * R.random() ** 2)
            blade(P.g, x, h + 2, R.uniform(-0.3, 0.3), L, R.uniform(2.2, 4.4), c * (0.55 + 0.45 * k), t * (0.62 + 0.42 * k), R.uniform(-0.5, 0.5))
        if heads and lay in (1, 3):
            for _ in range(3):
                x = w * R.uniform(0.15, 0.85); L = h * R.uniform(0.75, 0.93); b = R.uniform(-0.18, 0.18); P.g.set_source_rgb(*(dry * 0.7)); P.g.set_line_width(1.6); P.g.move_to(x, h); P.g.curve_to(x, h - L * 0.5, x + b * L * 0.2, h - L * 0.7, x + b * L, h - L); P.g.stroke()
                for i in range(9): q = i / 9; P.g.set_source_rgb(*(dry * R.uniform(0.8, 1.1))); P.g.arc(x + b * L * (1 - q * 0.35) + R.uniform(-3, 3), h - L * (1 - q * 0.24), 2.4, 0, math.tau); P.g.fill()
        P.flat(0.3, 4)
    return P.out()
def flower(w, h, c0, c1, eye, seed, petals, broad):
    """Three or four blooms on their stems, over a few leaves."""
    R.seed(seed); P = Layers(w, h); g0, g1 = hx("#2C7038"), hx("#6DB04C")
    for i in range(16): blade(P.g, w * R.uniform(0.34, 0.66), h + 2, R.uniform(-0.75, 0.75), h * R.uniform(0.28, 0.55), R.uniform(3, 6), mix(g0, g1, R.random() * 0.5), mix(g0, g1, R.random()), R.uniform(-0.4, 0.4))
    P.flat(0.3, 4); spots = [(0.27, 0.42, 0.165), (0.74, 0.36, 0.17), (0.5, 0.21, 0.19), (0.52, 0.56, 0.15)]
    for fx, fy, fr in spots:
        x, y, r = w * fx, h * fy, w * fr; g = P.g; g.set_source_rgb(*(g0 * 1.0)); g.set_line_width(4.2); g.move_to(w * 0.5 + (x - w * 0.5) * 0.25, h); g.curve_to(w * 0.5, h * 0.75, x, h * 0.8, x, y); g.stroke(); P.flat(0.2, 3)
        for ring_, k in ((0, 0.78), (1, 1.0)):
            for i in range(petals):
                a = math.tau * (i + ring_ * 0.5) / petals + seed + fx * 5; L = r * (1.0 if ring_ == 0 else 0.8) * R.uniform(0.92, 1.05); leaf(P.g, x, y, a, L, L * broad, mix(c0, c1, R.uniform(0.1, 0.6) + 0.2 * ring_), k * (1.02 - 0.2 * math.sin(a)), 3, R.uniform(-0.08, 0.08), 0.86, 1)
            P.flat(0.3, 3)
        g = P.g; g.arc(x, y, r * 0.2, 0, math.tau); g.set_source_rgb(*(eye * 0.7)); g.fill()
        for _ in range(22): a, d = R.random() * math.tau, r * 0.19 * math.sqrt(R.random()); g.arc(x + d * math.cos(a), y + d * math.sin(a) - 1, r * 0.035, 0, math.tau); g.set_source_rgb(*np.clip(eye * R.uniform(0.85, 1.25), 0, 1)); g.fill()
        P.flat(0.25, 2)
    return P.out()
def noise(w, h, fx, fy, seed):
    """Smooth noise that joins up with itself on every side. fx, fy: how many lumps across and down."""
    r = np.random.RandomState(seed).rand(fy, fx); z = nd.zoom(np.tile(r, (3, 3)), (h / fy, w / fx), order=3, mode="grid-wrap", grid_mode=True); return z[h:2 * h, w:2 * w]
def relit(hgt, col, k):
    """Light a bumpy surface from the upper left, darker down in the cracks."""
    gx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * k; gy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * k; l = (0.62 - gx * 0.55 - gy * 0.35) / np.sqrt(1 + gx * gx + gy * gy); ao = np.clip(0.55 + 0.75 * (hgt - nd.gaussian_filter(hgt, 10, mode="wrap")) * 2 + 0.35 * hgt, 0.42, 1.15); return np.clip(col * (l * 1.35 * ao)[..., None], 0, 1)
def bark(w, h):
    """Long upright plates with cracks between them, broken across here and there, and a little moss."""
    yy, xx = np.mgrid[0:h, 0:w]; wob = (noise(w, h, 5, 7, 4) - 0.5) * 26 + (noise(w, h, 14, 20, 5) - 0.5) * 9; u = (xx + wob) * 8 / w; cell = np.floor(u) % 8; f = u - np.floor(u); off = np.array([0.1, 0.55, 0.3, 0.8, 0.0, 0.65, 0.4, 0.9])[cell.astype(int)]
    v = (yy / h * 5 + off) % 1.0; crack = np.minimum(np.clip(np.minimum(f, 1 - f) * 5.5, 0, 1), np.clip(np.minimum(v, 1 - v) * 11, 0, 1)) ** 0.7; n = noise(w, h, 30, 12, 2) * 0.5 + noise(w, h, 80, 26, 3) * 0.3 + noise(w, h, 128, 128, 6) * 0.2
    hgt = np.clip(crack * 0.62 + n * 0.55, 0, 1.2); c = mix(hx("#4B392A"), hx("#A58D6E"), np.clip(hgt, 0, 1)[..., None]); moss = np.clip(noise(w, h, 5, 6, 7) * 1.9 - 1.1, 0, 1)[..., None]; c = mix(c, hx("#6F8A4A"), moss * 0.5); return relit(hgt, c, 5.0)
def palmbark(w, h):
    yy, xx = np.mgrid[0:h, 0:w]; wav = 7 * np.sin(xx * math.tau / w) + 5 * (noise(w, h, 6, 4, 11) - 0.5) * 3; rows = 8; q = ((yy + wav) * rows / h) % 1.0; ridge = np.clip(1 - q * 1.05, 0, 1) ** 0.7 * np.clip(q * 14, 0, 1); fib = noise(w, h, 64, 6, 12) * 0.6 + noise(w, h, 128, 24, 13) * 0.4
    hgt = ridge * 0.55 + fib * 0.3 + 0.12; c = mix(hx("#7A644C"), hx("#CBB490"), np.clip(hgt * 0.95, 0, 1)[..., None]); crack = np.clip(fib * 3 - 2.0, 0, 1)[..., None]; c = mix(c, hx("#4B3A2B"), crack * 0.4); return relit(hgt, c, 3.4)
def main():
    here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, "../../../art/hall"); A = np.zeros((H, W, 4)); gr = [hx("#1E5A2C"), hx("#7DB948"), hx("#D8C452")]; gb = [hx("#1A6440"), hx("#5DB25A"), hx("#A9D665")]; gs = [hx("#175233"), hx("#4FA552"), hx("#93CC5E")]
    pic = {"frond": frond(1024, 256, False, 3), "frond2": frond(1024, 256, True, 9), "leaves": branchlet(512, 512, gr, 58, 74, 17, 5), "leaves2": branchlet(512, 512, gb, 74, 62, 11, 12, 4, tip=0.5), "shrub": branchlet(512, 512, gs, 52, 74, 24, 21, 5, tip=0.72),
        "pink": flower(256, 256, hx("#E0407F"), hx("#FFA6C9"), hx("#FFD35A"), 1, 5, 0.42), "gold": flower(256, 256, hx("#F09A1E"), hx("#FFE27A"), hx("#8A4A1C"), 2, 9, 0.24), "violet": flower(256, 256, hx("#6D4FD0"), hx("#C3AEFF"), hx("#FFE08A"), 3, 6, 0.34), "white": flower(256, 256, hx("#D9DEEA"), hx("#FFFFFF"), hx("#F2B33D"), 4, 11, 0.2),
        "grass": grass(512, 256, 31, False), "grass2": grass(512, 256, 47, True)}
    for k, (c, a) in pic.items(): x, y, w, h = CELLS[k]; A[y:y + h, x:x + w, :3] = c; A[y:y + h, x:x + w, 3] = a
    for k, f in (("bark", bark), ("palmbark", palmbark)): x, y, w, h = CELLS[k]; A[y:y + h, x:x + w, :3] = f(w, h); A[y:y + h, x:x + w, 3] = 1
    A[996:1024, 1536:2048] = 1   # a plain white strip under the bark, for the blades of grass, which carry their own colors
    im = Image.fromarray((np.clip(A, 0, 1) * 255).round().astype(np.uint8), "RGBA"); im.save(os.path.join(out, "plants.webp"), quality=78, method=6, exact=True, alpha_quality=80)
    # half size: the colors and the cut-outs shrunk apart, so the edges stay clean
    r = im.convert("RGB").resize((W // 2, H // 2), Image.LANCZOS); r.putalpha(im.getchannel("A").resize((W // 2, H // 2), Image.LANCZOS)); r.save(os.path.join(out, "plants-s.webp"), quality=76, method=6, exact=True, alpha_quality=80)
    bg = Image.new("RGBA", im.size, (58, 74, 120, 255)); bg.alpha_composite(im); bg.convert("RGB").save("/tmp/plants-atlas.png")
    for n in ("plants", "plants-s"): print(n, os.path.getsize(os.path.join(out, n + ".webp")) // 1024, "KB")
main()

"""Harbor Glass (js/glassPlay.js, js/glassStage.js): the brass porthole every window sits in, and the old harbor wall behind them.
python glass.py [ring] [wall]; then glasspack.py. The hole in the ring is HOLE of the picture's width: js/glassDraw.js RING."""
import sys
from lib import *
HOLE = .87
R = random.Random(9)

def ring():
    s = reset(1100, 1100, 90, True, .05); studio(.75, "#E6EFFF", "#27365F")
    brass = mat("br", "#E39A4E", 1, .24, bump=.03, bscale=9, var=.06); dark = mat("dk", "#3A2A1C", 1, .5, bump=.2, bscale=20); bolt = mat("bo", "#E9B75C", 1, .22, bump=.05)
    k = 5.0; hole = k * HOLE
    # a turned ring: the outside lip, a flat band for the bolts, a step down to the glass
    b = .64; prof = [(hole, -.5), (hole, .02)] + [(hole + d * b, z) for d, z in ((.05, .1), (.13, .1), (.17, .17), (.26, .2), (.66, .2), (.72, .25), (.8, .3), (.9, .28), (.96, .18), (.97, 0), (.97, -.5))]
    n = 220; v = []; f = []
    for i in range(n):
        a = TAU * i / n; v += [(math.cos(a) * r, math.sin(a) * r, z) for r, z in prof]
    m = len(prof)
    for i in range(n):
        for j in range(m - 1): p, q = i * m + j, ((i + 1) % n) * m + j; f.append((p, q, q + 1, p + 1))
    me = bpy.data.meshes.new("ring"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("ring", me); s.collection.objects.link(o); o.data.materials.append(brass)
    for q in me.polygons: q.use_smooth = True
    o.modifiers.new("wn", "WEIGHTED_NORMAL"); torus((0, 0, .08), hole + .012, .035, dark)
    for i in range(16):
        a = TAU * (i + .5) / 16; x, y = math.cos(a) * (hole + .46 * b), math.sin(a) * (hole + .46 * b); cyl((x, y, .22), .1, .06, dark, seg=40); sphere((x, y, .24), (.078, .078, .07), bolt, 32); box((x, y, .312), (.1, .02, .016), dark, (0, 0, R.uniform(0, 3)), .004)
    area((-6, 7, 9), (0, 0, 0), 1500, 4, "#FFF1DA"); area((7, -5, 6), (0, 0, 0), 520, 4, "#7FC4FF"); area((0, -8, 3), (0, 0, 0), 260, 3, "#FFB36B")
    camera((0, 0, 30), (0, 0, 0), ortho=k * 2); s.render.filepath = OUT + "/glass_ring.png"; bpy.ops.render.render(write_still=True)

def wall():
    s = reset(1700, 1060, 70, False, -.1); studio(.34, "#BCD0F4", "#2A3A66"); W, H = 17.0, 10.6
    st = [mat("s%d" % i, c, 0, .82, bump=.75, bscale=5.5, var=.22) for i, c in enumerate(("#8492AE", "#76849F", "#929EB6", "#6C7A98"))]; gap = mat("gap", "#0C1532", rough=1); wood = mat("w", "#4A2E1B", 0, .55, coat=.25, bump=.5, bscale=6, var=.25); br = mat("b", "#C98F3C", 1, .3); glow = mat("g", "#FFD98A", emit="#FFB54A", power=3)
    box((0, 0, -.5), (W + 2, H + 2, .4), gap); y = -H / 2 - .1; row = 0
    while y < H / 2:
        h = 1.02; x = -W / 2 - R.uniform(.2, 1.6)
        while x < W / 2 + .5:
            w = R.uniform(1.5, 2.7); o = box((x + w / 2, y + h / 2, -.3 + R.uniform(-.05, .05)), (w - .07, h - .07, .5), R.choice(st), (R.uniform(-.012, .012), R.uniform(-.012, .012), 0), .07); x += w
        y += h; row += 1
    for zy in (H / 2 - .25, -H / 2 + .28): box((0, zy, .18), (W + 1, .74, .55), wood, bevel=.06); [cyl((q, zy, .47), .1, .06, br, seg=24) for q in [i * 1.7 - W / 2 + .5 for i in range(11)]]
    for x in (-W / 2 + .55, W / 2 - .55):
        box((x, H / 2 - 1.0, .3), (.09, 1.0, .09), br, bevel=.02); box((x, H / 2 - 1.6, .45), (.46, .1, .42), br, bevel=.03); box((x, H / 2 - 1.93, .45), (.34, .56, .3), glow, bevel=.05); [box((x + a, H / 2 - 1.93, .62), (.035, .58, .035), br, bevel=.01) for a in (-.17, 0, .17)]; box((x, H / 2 - 2.26, .45), (.46, .1, .42), br, bevel=.03); point((x, H / 2 - 2.0, 1.5), 260, "#FFB65A", .3)
    area((-4, 9, 6), (0, 0, 0), 900, 5, "#A9C6FF"); area((8, -7, 6), (0, 0, 0), 260, 6, "#7F9EE8")
    camera((0, 0, 30), (0, 0, 0), ortho=W); s.render.filepath = OUT + "/glass_wall.png"; s.render.image_settings.color_mode = "RGB"; bpy.ops.render.render(write_still=True)

for k in (sys.argv[1:] or ["ring", "wall"]): globals()[k]()

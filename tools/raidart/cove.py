"""Countdown Cove (js/covePlay.js): the three coves from above, the lighthouse and the towers, from the same materials as Vault Raid's and Crow's Nest's.
python cove.py [map0 map1 map2 lamp m p d h b ...]; then covepack.py. The coves come from js/coveMap.js (node writes its points out first)."""
import sys, json, subprocess
from lib import *
from lib import _done
from mathutils import noise
import numpy as np
if not os.path.exists(OUT + "/isles.json"): open(OUT + "/isles.json", "w").write('{"lands": []}')   # modes/isles.py wants it; only its palms and rocks are used here
HERE = os.path.dirname(os.path.abspath(__file__)); EL = math.radians(50); S1, C1 = math.sin(EL), math.cos(EL)
U = 50.0; EX, EY = 1240, 760; PXK = 1.5   # pixels of the game to a unit; the picture reaches past the 800 by 600 the towers stand on
MAPS = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", 'import { MAPS, lane } from "' + HERE + '/../../js/coveMap.js"; console.log(JSON.stringify(MAPS.map((m, i) => Object.assign({}, m, { pts: lane(i).pts }))))']))
def wp(x, y, z=0.0): return ((x - 400) / U, (300 - y) / U / S1, z)   # a spot of the game on the ground, seen from the tilted camera
def sun(d, e, c, a=.06): l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.angle = a; l.color = rgb(c)[:3]; q = bpy.data.objects.new("s", l); bpy.context.scene.collection.objects.link(q); q.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
def cam(w, el=EL): camera((0, -40 * math.cos(el), 40 * math.sin(el)), (0, 0, 0), ortho=w)
LOW = math.radians(37)   # the towers and the lighthouse, seen from a little lower so their faces show

# ---------- a cove ----------
def vcol(name, rough, bump=0, scale=6, coat=0, spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; p = n.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = rough; p.inputs["Coat Weight"].default_value = coat
    a = n.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"; n.links.new(a.outputs[0], p.inputs["Base Color"])
    if bump:
        t = n.nodes.new("ShaderNodeTexCoord"); z = n.nodes.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = scale; z.inputs["Detail"].default_value = 6; z.inputs["Distortion"].default_value = .5; b = n.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = .06
        n.links.new(t.outputs["Object"], z.inputs["Vector"]); n.links.new(z.outputs[0], b.inputs["Height"]); n.links.new(b.outputs[0], p.inputs["Normal"])
    return m
def sheet(xs, ys, z, col, m):
    ny, nx = z.shape; v = np.stack([(xs - 400) / U, (300 - ys) / U / S1, z], -1).reshape(-1, 3); i = np.arange(nx * ny).reshape(ny, nx); f = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("g"); me.from_pydata(v.tolist(), [], f.tolist()); a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([col, np.ones(col.shape[:2] + (1,))], -1).astype(np.float32).reshape(-1)); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new("g", me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def fbm(xs, ys, s, seed, oct=4):
    r = np.random.default_rng(seed); out = 0; amp = 1; tot = 0
    for k in range(oct):
        f = s * 2 ** k; g = r.random((int(ys.max() * f + 400 * f) + 8, int(xs.max() * f + 600 * f) + 8)); x, y = (xs + 300) * f, (ys + 200) * f; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); u, w = x - x0, y - y0; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w)
        out = out + amp * ((g[y0, x0] * (1 - u) + g[y0, x0 + 1] * u) * (1 - w) + (g[y0 + 1, x0] * (1 - u) + g[y0 + 1, x0 + 1] * u) * w); tot += amp; amp *= .5
    return out / tot
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lin = lambda h: np.array(rgb(h)[:3])
def cove(k):
    M = MAPS[k]; reset(int(EX * PXK), int(EY * PXK), 72, False, .06); studio(.75, "#EAF3FF", "#5C7FB0"); cam(EX / U); sun((.5, .35, -.95), 3.7, "#FFF0D2")
    if len(M["p"]) and True: (bpy.context.scene.camera.data).clip_end = 200
    step = 2.5; xs, ys = np.meshgrid(np.arange(-240, 1041, step), np.arange(-110, 716, step)); P = np.array(M["pts"]); a, b = P[0], P[6]; d = (a - b) / np.hypot(*(a - b)); out = np.array([a + d * i * 4 for i in range(1, 90)]); Q_ = np.concatenate([P[::2], out]); wide = np.concatenate([np.zeros(len(P[::2])), np.linspace(0, 190, len(out)) ** 1.0])
    dist = np.full(xs.shape, 1e9)
    for (x, y), w in zip(Q_, wide): dist = np.minimum(dist, np.hypot(xs - x, ys - y) - w)
    n1, n2, n3 = fbm(xs, ys, .012, 3 + k), fbm(xs, ys, .05, 9 + k), fbm(xs, ys, .2, 5 + k, 3); e = dist + (n2 - .5) * 7
    z = -.55 + .93 * st(18, 40, e) + (n1 - .5) * .22 * st(40, 90, e) + (n3 - .5) * .035
    grass = st(47, 60, e + (n2 - .5) * 34 + (n1 - .5) * 60); tone = [("#EFD6A2", "#7DBB55", "#5E9F45"), ("#F6E3BC", "#59B77A", "#3C9767"), ("#D9C6A5", "#6F9E6B", "#4E7F5A")][k]
    sand = lin(tone[0]) * (0.86 + .28 * n3[..., None]) * (1 - .3 * (1 - st(27, 38, e))[..., None]); gr = lin(tone[1]) * (1 - n2[..., None]) + lin(tone[2]) * n2[..., None]; gr = gr * (.8 + .42 * n3[..., None]); col = sand * (1 - grass[..., None]) + gr * grass[..., None]; z = z + grass * (.05 + .05 * n3)
    sheet(xs, ys, z, col, vcol("land", .92, .35, 9))
    deep = [("#0F86C4", "#5AD3DA"), ("#1292B4", "#6FE3D2"), ("#1C5F9E", "#59A9CF")][k]; q = st(4, 27, e)[..., None]; wc = lin(deep[0]) * (1 - q) + lin(deep[1]) * q; foam = (st(23.5, 27, e + (n3 - .5) * 5) * (1 - st(31, 34, e)))[..., None] * .75; wc = wc * (1 - foam) + foam * .95
    sheet(xs, ys, np.zeros_like(xs) - .06, wc, vcol("water", .16, .22, 3.2, .4))
    sys.path.insert(0, HERE + "/modes"); import isles
    R = random.Random(7 + k); bark, leaf = mat("bk", "#8B6236", rough=.8, bump=.4), mat("lf", ["#3FA04B", "#2F9E5E", "#3E8A58"][k], rough=.6, coat=.2); stone = mat("rk", ["#A79E93", "#B9AFA4", "#7D8798"][k], rough=.95, bump=.7, bscale=5, var=.2); hill = lambda x, y: float(z[min(z.shape[0] - 1, max(0, int((y + 110) / step))), min(z.shape[1] - 1, max(0, int((x + 240) / step)))])
    def put(kind, x, y, s=1.0):
        e_ = empty(wp(x, y, hill(x, y) - .02))
        if kind == "palm": isles.palm(e_, 1.3 * s, (bark, leaf), R); [setattr(c.data, "bevel_depth", .085) for c in list(e_.children)[1:]]; e_.scale = (1.1,) * 3
        elif kind == "rock": o = isles.rockat(e_, .34 * s, stone, R.random() * 9, .75); o2 = isles.rockat(e_, .2 * s, stone, R.random() * 9, .7); o2.location = (.36 * s, -.1, 0)
        elif kind == "shell": cyl((0, 0, .06), .14, .05, mat("sh", "#FFB6A6", rough=.35, coat=.7), parent=e_, bevel=.02, r2=.04, seg=14); sphere((.24, -.1, .05), (.07, .07, .04), mat("sh2", "#FFF3E2", rough=.3, coat=.8), 20, e_)
        else:
            w = mat("w", "#B97F45", rough=.75, bump=.35); dk = mat("dk", "#6E4522", rough=.8)
            box((0, 0, .24), (.5, .5, .46), w, (0, 0, .3), .02, e_); [box((0, 0, zz), (.54, .54, .07), dk, (0, 0, .3), .02, e_) for zz in (.05, .45)]; cyl((.42, .18, .2), .17, .4, w, parent=e_, seg=20); torus((.42, .18, .3), .17, .02, dk, parent=e_)
    for kd, x, y, _ in M["deco"]: put(kd, x, y)
    n = 0
    for _ in range(900):   # past the edges, where nothing can be built, it grows thicker
        x, y = R.uniform(-225, 1025), R.uniform(-70, 690); i = (min(z.shape[0] - 1, int((y + 110) / step)), min(z.shape[1] - 1, int((x + 240) / step)))
        if -34 < x < 834 and -20 < y < 640 or e[i] < 58: continue
        n += 1; put("palm" if n % 3 else "rock", x, y, R.uniform(.75, 1.15))
        if n > 34: break
    tuft = [mat("t%d" % j, c, rough=.8) for j, c in enumerate([tone[1], tone[2], "#F7E27A", "#FFFFFF"])]
    for _ in range(420):
        x, y = R.uniform(-200, 1000), R.uniform(-60, 660); i = (min(z.shape[0] - 1, int((y + 110) / step)), min(z.shape[1] - 1, int((x + 240) / step)))
        if grass[i] < .9: continue
        j = 2 if R.random() < .12 else 3 if R.random() < .08 else R.randrange(2); X = wp(x, y, hill(x, y)); r = .035 if j > 1 else R.uniform(.04, .08); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(X[0], X[1], X[2] + r * .4)); ob().data.materials.append(tuft[j])
    shoot("cove-map%d" % (k + 1))

# ---------- things that stand on it ----------
W0 = 1.75   # how much of the ground one picture shows, in units
def small(px=220, w=W0, up=.77):
    reset(px, px, 64, True, .1); studio(.75, "#EAF3FF", "#5C7FB0"); cam(w, LOW); o = bpy.context.scene.camera; o.data.shift_y = up - .5; sun((.5, .35, -.95), 3.0, "#FFF0D2", .1); area((-3, -5, 5), (0, 0, .4), 260, 2, "#FFFFFF"); area((4, 2, 3), (0, 0, .4), 120, 2, "#9FD8FF")
def mats():
    class O: pass
    o = O(); o.wood = mat("wd", "#B97F45", rough=.7, bump=.35, bscale=14, var=.15, coat=.1); o.dk = mat("dk", "#6E4522", rough=.75, bump=.3); o.gold = gold(.24); o.iron = mat("ir", "#39435A", .85, .36, bump=.1); o.navy = mat("nv", "#12367F", rough=.4, coat=.6); o.red = mat("rd", "#F0573E", rough=.38, coat=.7); o.blue = mat("bl", "#3A7BFF", rough=.38, coat=.7); o.teal = mat("te", "#22B8A6", rough=.35, coat=.7); o.cream = mat("cr", "#FFF4DF", rough=.6, coat=.2); o.rope = mat("rp", "#D9B577", rough=.9, bump=.8, bscale=40); o.vio = mat("vi", "#8C5BFF", rough=.35, coat=.7); o.glow = mat("gl", "#FFE9A8", emit="#FFD25E", power=4); return o
def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, seg=64):
    """A turned shape: prof is [(radius, height)]."""
    v = [(math.cos(i / seg * TAU) * r, math.sin(i / seg * TAU) * r, z) for r, z in prof for i in range(seg)]; f = [(a * seg + i, a * seg + (i + 1) % seg, (a + 1) * seg + (i + 1) % seg, (a + 1) * seg + i) for a in range(len(prof) - 1) for i in range(seg)]
    me = bpy.data.meshes.new("l"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("l", me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.parent = parent; me.materials.append(m); [setattr(p, "use_smooth", True) for p in me.polygons]; q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 1; return o
def deck(o, lv, trim):
    cyl((0, 0, .07), .62, .16, o.wood, bevel=.03); torus((0, 0, .15), .6, .035, o.rope if lv < 3 else o.gold)
    for i in range(5): box((0, -.42 + i * .21, .155), (1.16 * math.sqrt(max(.1, 1 - (abs(-.42 + i * .21) / .62) ** 2)), .012, .012), o.dk, bevel=0)
    if lv > 1: torus((0, 0, .06), .63, .03, trim)
    if lv > 3: [sphere((math.cos(a) * .6, math.sin(a) * .6, .2), .055, o.gold, 20) for a in [i * TAU / 8 for i in range(8)]]
def cannon(kind, lv, ang):
    small(); o = mats(); trim = o.red if kind == "m" else o.blue; deck(o, lv, trim); e = empty((0, 0, 0), (0, 0, ang)); k = [.78, .9, 1.0, 1.14][lv - 1]
    for s in (-1, 1): box((-.05, s * .23 * k, .34 * k), (.52 * k, .08, .34 * k), o.dk if lv < 3 else o.navy, bevel=.04, parent=e); cyl((-.05, s * .3 * k, .3 * k), .13 * k, .05, o.gold, (math.pi / 2, 0, 0), parent=e, seg=28)
    ys = (0,) if lv < 3 else (-.125 * k, .125 * k); r = (.17 if lv < 3 else .125) * k
    for y in ys:
        cyl((.16 * k, y, .56 * k), r, .84 * k, trim, (0, math.pi / 2 - .12, 0), .03, parent=e, r2=r * .86); sphere((-.26 * k, y, .515 * k), r * 1.02, o.iron, 32, e)
        for x, q in ((.54, 1.12), (.12, 1.1)) if lv > 1 else ((.54, 1.12),): torus((x * k, y, (.56 + (x - .16) * .12) * k), r * q * .95, .035 * k, o.gold, (0, math.pi / 2 - .12, 0), e)
        cyl((.585 * k, y, .613 * k), r * .68, .02, mat("hole", "#0A0F1E", rough=1), (0, math.pi / 2 - .12, 0), 0, 32, e)
    if lv > 3: sphere((-.36 * k, 0, .62 * k), .09, o.glow, 24, e)
def make_m(kind):
    for lv in (1, 2, 3, 4):
        for i, a in enumerate((90, 45, 0, -45, -90)): cannon(kind, lv, math.atan2(math.sin(math.radians(a)), math.cos(math.radians(a)))); shoot("cove-%s%d-%d" % (kind, lv, i))
def m(): make_m("m")
def p(): make_m("p")
def d():
    for lv in (1, 2, 3, 4):
        small(); o = mats(); deck(o, lv, o.vio); k = [.8, .92, 1.0, 1.12][lv - 1]; t = (math.radians(-22), 0, 0); c = (0, 0, .2 + .52 * k); e = empty(c, t)
        for s in (-1, 1): box((s * .5 * k, .06, .2 + .3 * k), (.09, .12, .72 * k), o.wood if lv < 3 else o.navy, bevel=.03); sphere((s * .5 * k, .04, .24 + .68 * k), .075 * k, o.gold, 24)
        cyl((0, 0, 0), .43 * k, .1, o.gold, (math.pi / 2, 0, 0), .03, 72, e); torus((0, -.05, 0), .4 * k, .035, o.vio if lv > 1 else o.gold, (math.pi / 2, 0, 0), e); box((0, -.075, 0), (.42 * k, .06, .085 * k), o.navy, bevel=.02, parent=e); [sphere((0, -.075, s * .185 * k), (.062 * k, .05, .062 * k), o.navy, 24, e) for s in (-1, 1)]
        if lv > 2: [prism([(s * .46 * k, -.12), (s * .74 * k, .1), (s * .46 * k, .24)], .06, o.vio, bevel=.015, parent=e) for s in (-1, 1)]
        if lv > 3: sphere((0, -.02, .5 * k), .08, o.glow, 24, e)
        shoot("cove-d%d" % lv)
def h():
    for lv in (1, 2, 3, 4):
        small(); o = mats(); deck(o, lv, o.teal); k = [.78, .9, 1.0, 1.12][lv - 1]; cyl((0, .1, .32 * k), .1, .4 * k, o.iron, seg=24); e = empty((0, .1, .58 * k), (0, 0, math.radians(-68))); q = [(-.42, .06), (-.2, .075), (.02, .1), (.2, .15), (.33, .23), (.42, .34)]
        lathe([(r * k, x * k) for x, r in q], o.teal, (0, 0, 0), (0, math.pi / 2 - .12, 0), e)
        torus((.43 * k, 0, .05 * k), .34 * k, .035 * k, o.gold, (0, math.pi / 2 - .12, 0), e); cyl((.425 * k, 0, .05 * k), .31 * k, .012, mat("hole", "#0B2A33", rough=1), (0, math.pi / 2 - .12, 0), 0, 40, e); sphere((-.46 * k, 0, -.05 * k), .11 * k, o.gold, 24, e)
        if lv > 1: torus((.02 * k, 0, 0), .115 * k, .025, o.gold, (0, math.pi / 2 - .12, 0), e)
        if lv > 3: sphere((.02 * k, 0, .17 * k), .08, o.glow, 24, e)
        shoot("cove-h%d" % lv)
def b():
    for lv in (1, 2, 3, 4):
        small(); o = mats(); deck(o, lv, o.gold); k = [.8, .92, 1.0, 1.1][lv - 1]
        for s in (-1, 1): box((s * .43 * k, 0, .2 + .44 * k), (.1, .14, .9 * k), o.wood if lv < 3 else o.navy, bevel=.03)
        box((0, 0, .2 + .92 * k), (1.08 * k, .17, .11), o.wood if lv < 3 else o.navy, bevel=.03); [sphere((s * .56 * k, 0, .2 + .92 * k), .065, o.gold, 20) for s in (-1, 1)]
        g = o.gold if lv > 1 else mat("br", "#C98B4B", 1.0, .32, bump=.1); q = [(.0, .31), (.07, .27), (.2, .2), (.36, .17), (.47, .11), (.52, .03)]; zz = .2 + .3 * k
        lathe([(r * k, z_ * k) for z_, r in q], g, (0, 0, zz))
        torus((0, 0, zz + .01), .305 * k, .035 * k, g); sphere((0, -.02, zz - .05 * k), .085 * k, o.iron, 24); torus((0, 0, zz + .56 * k), .05, .02, o.iron, (math.pi / 2, 0, 0))
        if lv > 2: torus((0, 0, zz + .2 * k), .21 * k, .02, o.navy)
        if lv > 3: [sphere((s * .43 * k, -.02, .2 + 1.04 * k), .075, o.glow, 24) for s in (-1, 1)]
        shoot("cove-b%d" % lv)
def lamp():
    reset(360, 520, 90, True, .1); studio(.75, "#EAF3FF", "#5C7FB0"); cam(4.0, LOW); bpy.context.scene.camera.data.shift_y = .3; sun((.5, .35, -.95), 3.0, "#FFF0D2", .1); area((-4, -6, 6), (0, 0, 1.4), 420, 3); area((5, 1, 3), (0, 0, 1.4), 200, 3, "#9FD8FF"); o = mats(); white = mat("wh", "#FDFBF4", rough=.5, coat=.25, bump=.05); stone = mat("sn", "#9BA3B4", rough=.95, bump=.6, bscale=5, var=.2)
    sys.path.insert(0, HERE + "/modes"); import isles
    for i in range(9): a = i / 9 * TAU; r = isles.rockat(empty((math.cos(a) * .72, math.sin(a) * .72, .05)), .3, stone, i * 1.7, .7)
    cyl((0, 0, .1), .8, .3, stone, bevel=.05); H = 2.1; n = 5
    for i in range(n): r0, r1 = .6 - .24 * i / n, .6 - .24 * (i + 1) / n; cyl((0, 0, .25 + H * (i + .5) / n), r0, H / n, o.red if i % 2 == 0 else white, bevel=0, r2=r1)
    prism([(-.13, 0), (.13, 0), (.13, .32), (.07, .42), (-.07, .42), (-.13, .32)], .08, o.navy, (0, -.6, .25)); sphere((.07, -.65, .43), .025, o.gold, 12); [prism([(-.07, 0), (.07, 0), (.07, .16), (0, .22), (-.07, .16)], .06, o.glow, (0, -y, z)) for y, z in ((.47, 1.25), (.41, 1.75))]
    t = .25 + H; cyl((0, 0, t + .05), .56, .1, o.navy, bevel=.03); torus((0, 0, t + .3), .52, .02, o.gold); [cyl((math.cos(a) * .52, math.sin(a) * .52, t + .2), .016, .22, o.gold, seg=10) for a in [i * TAU / 12 for i in range(12)]]; cyl((0, 0, t + .34), .27, .48, o.glow, seg=40); [cyl((math.cos(a) * .31, math.sin(a) * .31, t + .34), .022, .5, o.navy, seg=10) for a in [i * TAU / 6 + .5 for i in range(6)]]
    cyl((0, 0, t + .74), .43, .34, o.navy, bevel=.02, r2=.05); torus((0, 0, t + .59), .4, .03, o.gold); sphere((0, 0, t + .96), .07, o.gold, 24); shoot("cove-lamp")
if __name__ == "__main__":
    for n in (sys.argv[1:] or ["map0", "map1", "map2", "lamp", "m", "p", "d", "h", "b"]): cove(int(n[3:])) if n.startswith("map") else globals()[n]()

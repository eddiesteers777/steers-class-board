"""Lighthouse Defense (js/covePlay.js): the three coves from above, the lighthouse, the defenses and the balloons, from the same materials as Vault Raid's and Crow's Nest's.
python cove.py [map0 ... map4 lamp m p stands wheels r l fly]; then covepack.py. The coves come from js/coveMap.js (node writes its points out first)."""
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
    M = MAPS[k]; reset(int(EX * PXK), int(EY * PXK), 44, False, .14 if k == 3 else .06); night, snow = k == 3, k == 4; studio(.8 if night else .75, "#A9B6F0" if night else "#EAF3FF", "#3A4A8C" if night else "#5C7FB0"); cam(EX / U); sun((.5, .35, -.95), 1.5 if night else 3.3 if snow else 3.7, "#AFC4FF" if night else "#FFF0D2")
    if len(M["p"]) and True: (bpy.context.scene.camera.data).clip_end = 200
    step = 2.5; xs, ys = np.meshgrid(np.arange(-240, 1041, step), np.arange(-110, 716, step)); P = np.array(M["pts"]); a, b = P[0], P[6]; d = (a - b) / np.hypot(*(a - b)); out = np.array([a + d * i * 4 for i in range(1, 90)]); Q_ = np.concatenate([P[::2], out]); wide = np.concatenate([np.zeros(len(P[::2])), np.linspace(0, 190, len(out)) ** 1.0])
    dist = np.full(xs.shape, 1e9)
    for (x, y), w in zip(Q_, wide): dist = np.minimum(dist, np.hypot(xs - x, ys - y) - w)
    n1, n2, n3 = fbm(xs, ys, .012, 3 + k), fbm(xs, ys, .05, 9 + k), fbm(xs, ys, .2, 5 + k, 3); e = dist + (n2 - .5) * 7
    z = -.55 + .93 * st(18, 40, e) + (n1 - .5) * .22 * st(40, 90, e) + (n3 - .5) * .035
    grass = st(47, 60, e + (n2 - .5) * 34 + (n1 - .5) * 60); tone = [("#EFD6A2", "#7DBB55", "#5E9F45"), ("#F6E3BC", "#59B77A", "#3C9767"), ("#D9C6A5", "#6F9E6B", "#4E7F5A"), ("#D6BC8C", "#5C9A5A", "#3F7A52"), ("#C9DDF2", "#F4F9FF", "#DCE9F8")][k]
    sand = lin(tone[0]) * (0.86 + .28 * n3[..., None]) * (1 - .3 * (1 - st(27, 38, e))[..., None]); gr = lin(tone[1]) * (1 - n2[..., None]) + lin(tone[2]) * n2[..., None]; gr = gr * (.8 + .42 * n3[..., None]); col = sand * (1 - grass[..., None]) + gr * grass[..., None]; z = z + grass * (.05 + .05 * n3)
    sheet(xs, ys, z, col, vcol("land", .92, .35, 9))
    deep = [("#0F86C4", "#5AD3DA"), ("#1292B4", "#6FE3D2"), ("#1C5F9E", "#59A9CF"), ("#123C86", "#3A86C9"), ("#2A7FC0", "#9FDCF2")][k]; q = st(4, 27, e)[..., None]; wc = lin(deep[0]) * (1 - q) + lin(deep[1]) * q; foam = (st(23.5, 27, e + (n3 - .5) * 5) * (1 - st(31, 34, e)))[..., None] * .75; wc = wc * (1 - foam) + foam * .95
    sheet(xs, ys, np.zeros_like(xs) - .06, wc, vcol("water", .16, .22, 3.2, .4))
    sys.path.insert(0, HERE + "/modes"); import isles
    R = random.Random(7 + k); bark, leaf = mat("bk", "#8B6236", rough=.8, bump=.4), mat("lf", ["#3FA04B", "#2F9E5E", "#3E8A58", "#2F8A66", "#2F7A58"][k], rough=.6, coat=.2); stone = mat("rk", ["#A79E93", "#B9AFA4", "#7D8798", "#6E7790", "#A9B9CE"][k], rough=.95, bump=.7, bscale=5, var=.2); hill = lambda x, y: float(z[min(z.shape[0] - 1, max(0, int((y + 110) / step))), min(z.shape[1] - 1, max(0, int((x + 240) / step)))])
    def pine(e_, s):
        cyl((0, 0, .12), .07, .24, bark, parent=e_, seg=12, bevel=0); w_ = mat("sn", "#FFFFFF", rough=.7)
        for i in range(3): cyl((0, 0, .34 + i * .27), (.42 - i * .1) * s, .4, leaf, bevel=0, parent=e_, r2=.03, seg=20); cyl((0, 0, .44 + i * .27), (.24 - i * .06) * s, .22, w_, bevel=0, parent=e_, r2=.02, seg=20)
    def lantern(e_):
        w = mat("lw", "#5A3A22", rough=.7); cyl((0, 0, .45), .035, .9, w, parent=e_, seg=12, bevel=0); box((.12, 0, .88), (.3, .04, .04), w, bevel=.01, parent=e_); sphere((.24, 0, .7), (.13, .13, .16), mat("lg", "#FFC65A", emit="#FFA22E", power=1.4), 24, e_); [cyl((.24, 0, .7 + s * .15), .07, .03, mat("lr", "#C8323C", rough=.5), parent=e_, seg=16, bevel=0) for s in (-1, 1)]; q = e_.location; point((q[0] + .24, q[1] - .1, q[2] + .8), 70, "#FFA63A", .25)
    def hut(e_):
        wall = mat("hw", "#FFF1D6" if not night else "#E8D3B0", rough=.8, bump=.2); roof = mat("hr", ["#E8604C", "#2FA3B8", "#3E63B8", "#C8434F", "#3E63B8"][k], rough=.5, coat=.3, bump=.3, bscale=18); box((0, 0, .26), (.8, .62, .52), wall, (0, 0, .25), .02, e_)
        r_ = prism([(-.55, 0), (.55, 0), (0, .46)], .82, roof, (0, 0, .5), (0, 0, .25), .015, e_); d = empty((0, 0, 0), (0, 0, .25)); d.parent = e_; prism([(-.09, 0), (.09, 0), (.09, .26), (0, .33), (-.09, .26)], .04, mat("hd", "#173F9A", rough=.5), (.1, -.32, 0), bevel=.005, parent=d); box((-.2, -.32, .3), (.17, .03, .17), mat("hg", "#FFE9A8", emit="#FFC65A", power=3.0 if night else .6), bevel=.005, parent=d)
        if snow: prism([(-.58, 0), (.58, 0), (0, .5)], .7, mat("hs", "#FFFFFF", rough=.7), (0, 0, .53), (0, 0, .25), .03, e_)
        if night: q = e_.location; point((q[0], q[1] - .8, q[2] + .5), 60, "#FFA63A", .3)
    def boat(e_):
        c = mat("bo", ["#E8604C", "#FFD04A", "#E8604C", "#3EA6D8", "#E8604C"][k], rough=.4, coat=.5); w = mat("bw", "#FFF4DF", rough=.6); h_ = empty((0, 0, .1), (0, 0, .5)); h_.parent = e_; sphere((0, 0, 0), (.62, .26, .2), c, 40, h_); sphere((0, 0, .07), (.55, .2, .17), w, 40, h_); [box((x, 0, .2), (.09, .36, .03), mat("bs", "#B97F45", rough=.7), bevel=.005, parent=h_) for x in (-.2, .15)]; cyl((.05, 0, .26), .018, .9, mat("oar", "#8B6236", rough=.7), (0, 1.35, .4), 0, 10, h_)
    def shade(e_):
        for i in range(8): a = i / 8 * TAU; prism([(0, .02), (.48, -.16), (.0, -.0)], .001, stone, (0, 0, -9), parent=e_)
        cyl((0, 0, .32), .02, .64, mat("um", "#FFF4DF", rough=.5), (.16, .1, 0), 0, 10, e_); m1, m2 = mat("u1", ["#F0573E", "#2FB7F0", "#FFD04A", "#fff", "#fff"][k], rough=.5), mat("u2", "#FFFFFF", rough=.5)
        for i in range(10):
            a0, a1 = i / 10 * TAU, (i + 1) / 10 * TAU; me = bpy.data.meshes.new("u"); me.from_pydata([(0, 0, .2), (math.cos(a0) * .5, math.sin(a0) * .5, 0), (math.cos(a1) * .5, math.sin(a1) * .5, 0)], [], [(0, 1, 2)]); o_ = bpy.data.objects.new("u", me); bpy.context.scene.collection.objects.link(o_); me.materials.append([m1, m2][i % 2]); o_.location = (.06, -.1, .6); o_.rotation_euler = (.16, .1, 0); o_.parent = e_
        box((.5, -.3, .03), (.5, .26, .03), m1, (0, 0, .4), .01, e_)
    def put(kind, x, y, s=1.0):
        e_ = empty(wp(x, y, hill(x, y) - .02))
        if kind == "pine": pine(e_, s)
        elif kind == "lantern": lantern(e_); e_.scale = (1.45,) * 3
        elif kind == "hut": hut(e_); e_.scale = (1.4,) * 3
        elif kind == "boat": boat(e_); e_.scale = (1.2,) * 3
        elif kind == "shade": shade(e_); e_.scale = (1.25,) * 3
        elif kind == "snowman": sw = mat("sm", "#FFFFFF", rough=.6); [sphere((0, 0, z_), r_, sw, 32, e_) for z_, r_ in ((.18, .24), (.5, .17), (.74, .12))]; cyl((0, -.16, .74), .03, .16, mat("ca", "#FF8A2E", rough=.6), (1.57, 0, 0), 0, 12, e_, r2=.004); [sphere((s_ * .05, -.11, .79), .016, mat("co", "#1A2238"), 10, e_) for s_ in (-1, 1)]; torus((0, 0, .62), .13, .035, mat("sc", "#E8433A", rough=.8), parent=e_); cyl((0, 0, .87), .1, .12, mat("ha", "#173F9A", rough=.5), bevel=.01, parent=e_, seg=20)
        elif kind == "palm": isles.palm(e_, 1.3 * s, (bark, leaf), R); [setattr(c.data, "bevel_depth", .085) for c in list(e_.children)[1:]]; e_.scale = (1.1,) * 3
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
        n += 1; put(("pine" if snow else "palm") if n % 3 else "rock", x, y, R.uniform(.75, 1.15))
        if n > 34: break
    tuft = [mat("t%d" % j, c, rough=.8) for j, c in enumerate([tone[1], tone[2], *[("#F7E27A", "#FF7FA8"), ("#FF8A66", "#FFE36A"), ("#C9A6FF", "#FFFFFF"), ("#FF9AD0", "#FFE36A"), ("#BFE3FF", "#FFFFFF")][k]])]
    for _ in range(620):
        x, y = R.uniform(-200, 1000), R.uniform(-60, 660); i = (min(z.shape[0] - 1, int((y + 110) / step)), min(z.shape[1] - 1, int((x + 240) / step)))
        if grass[i] < .9: continue
        j = 2 if R.random() < .16 else 3 if R.random() < .14 else R.randrange(2); X = wp(x, y, hill(x, y)); r = .045 if j > 1 else R.uniform(.04, .08); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(X[0], X[1], X[2] + r * .4)); ob().data.materials.append(tuft[j])
    shoot("cove-map%d" % (k + 1))

# ---------- things that stand on it ----------
W0 = 2.08   # how much of the ground one picture shows, in units
CREAM, NAVY = "#FFF4DF", "#173F9A"
def small(px=262, w=W0, up=.79, el=None, s=48):
    reset(px, px, s, True, .12); studio(.8, "#EAF3FF", "#6C8FC0"); cam(w, LOW if el is None else el); o = bpy.context.scene.camera; o.data.shift_y = up - .5; sun((.5, .35, -.95), 3.0, "#FFF0D2", .1); area((-3, -5, 5), (0, 0, .4), 280, 2, "#FFFFFF"); area((4, 2, 3), (0, 0, .4), 130, 2, "#9FD8FF")
def paint(c, rough=.3, coat=.8): return mat("p" + c, c, rough=rough, coat=coat)
def glow(c="#FFD25E", power=4): power = min(power, 1.5) * .8; return mat("g" + c, c, emit=c, power=power)
def brass(): return mat("brs", "#FFBE2E", .72, .26, coat=.6, emit="#FFAE1A", power=.22)
def mats():
    class O: pass
    o = O(); o.wood = mat("wd", "#C98A4B", rough=.6, bump=.3, bscale=14, var=.12, coat=.25); o.dk = mat("dk", "#7A4A24", rough=.7, bump=.3); o.gold = brass(); o.iron = mat("ir", "#4A5570", .85, .34, bump=.1); o.navy = paint(NAVY, .35); o.cream = paint(CREAM, .5, .4); o.glow = glow("#FFE08A"); o.hole = mat("hole", "#0A0F1E", rough=1); return o
def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, seg=64):
    """A turned shape: prof is [(radius, height)]."""
    v = [(math.cos(i / seg * TAU) * r, math.sin(i / seg * TAU) * r, z) for r, z in prof for i in range(seg)]; f = [(a * seg + i, a * seg + (i + 1) % seg, (a + 1) * seg + (i + 1) % seg, (a + 1) * seg + i) for a in range(len(prof) - 1) for i in range(seg)]
    me = bpy.data.meshes.new("l"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("l", me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.parent = parent; me.materials.append(m); [setattr(p, "use_smooth", True) for p in me.polygons]; q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 1; return o
def deck(o, c, lv):
    """The round stand: a painted drum with a cream band, studs, and gold when it's near the top. lv: 0 plain, 2, 3, 4."""
    p = paint(c); cyl((0, 0, .06), .6, .12, o.navy if lv > 2 else o.dk, bevel=.03); cyl((0, 0, .15), .56, .1, p, bevel=.03); torus((0, 0, .2), .535, .028, o.gold if lv > 2 else o.cream); cyl((0, 0, .2), .5, .03, o.wood if lv < 3 else paint("#F3E6C8", .5), bevel=.01)
    for i in range(12): a = i / 12 * TAU; sphere((math.cos(a) * .585, math.sin(a) * .585, .15), .03, o.gold if lv > 1 else o.cream, 14)
    if lv > 3:
        for i in range(8): a = (i + .5) / 8 * TAU; sphere((math.cos(a) * .6, math.sin(a) * .6, .06), .05, o.glow, 16)
def sign(o, c, minus, z=.13, y=-.6, k=1.0):
    """The round badge on the front, so the picture says what it does as well as the color."""
    r = (math.radians(68), 0, 0); e = empty((0, y, z), r); cyl((0, 0, 0), .155 * k, .05, o.gold, bevel=.01, parent=e); cyl((0, 0, .02), .13 * k, .05, paint(c), bevel=.01, parent=e); w = paint("#FFFFFF", .4, .3); box((0, 0, .055), (.17 * k, .048 * k, .03), w, bevel=.01, parent=e)
    if not minus: box((0, 0, .055), (.048 * k, .17 * k, .03), w, bevel=.01, parent=e)
def star(m, loc, r, parent=None, rot=(0, 0, 0), d=.03, n=5, inn=.45): pts = [(math.sin(i * math.pi / n) * (r if i % 2 == 0 else r * inn), math.cos(i * math.pi / n) * (r if i % 2 == 0 else r * inn)) for i in range(2 * n)]; return prism(pts, d, m, loc, rot, .006, parent)
LOOKS = ["0", "a2", "a3", "a4", "b2", "b3", "b4"]
def cannon(kind, look, ang):
    small(); o = mats(); c, dk, lt = ("#DE1F1C", "#8E0F16", "#FF7A4A") if kind == "m" else ("#22B455", "#0E7A3B", "#8BEB7E"); path, lv = look[0], int(look[-1]); red, deep, pale = paint(c), paint(dk), paint(lt); deck(o, c, lv); e = empty((0, 0, .1), (0, 0, ang)); k = [1, 1, 1.02, 1.1, 1.2][lv]; tilt = (0, math.pi / 2 - .16, 0); at = lambda x, y=0, z=.52: (x * k, y * k, (z + (x - .1) * .16) * k)
    for s in (-1, 1):   # the carriage and its wheels
        box((-.04 * k, s * .25 * k, .3 * k), (.5 * k, .075, .28 * k), o.navy if lv > 2 else o.wood, bevel=.04, parent=e); cyl((-.04 * k, s * .325 * k, .25 * k), .17 * k, .06, deep, (math.pi / 2, 0, 0), .02, parent=e, seg=32); torus((-.04 * k, s * .35 * k, .25 * k), .165 * k, .024, o.gold if lv > 1 else o.cream, (math.pi / 2, 0, 0), e); sphere((-.04 * k, s * .37 * k, .25 * k), .05 * k, o.gold, 16, e)
    def barrel(y, r, x0=-.3, x1=.56, m=red, flare=1.0, z=.52, ring=None):
        L = x1 - x0; cyl(at((x0 + x1) / 2, y, z), r * k, L * k, m, tilt, .03, parent=e, r2=r * k * .84 * flare); sphere(at(x0, y, z), r * k * 1.03, deep, 32, e); sphere(at(x0 - r - .02, y, z), r * k * .32, o.gold, 16, e)
        for x, q in ((x1 - .03, 1.14 * flare), (x0 + L * .36, 1.1), (x0 + L * .1, 1.12)): torus(at(x, y, z), r * k * q * (.94 - .05 * (x > .2)), .034 * k, ring or o.cream if lv < 2 else o.gold, tilt, e)
        cyl(at(x1 + .012, y, z), r * k * .62 * flare, .03, o.hole if lv < 4 else glow("#FF9A2E", 5), tilt, 0, 32, e)
    if look == "0": barrel(0, .19)
    elif look == "a2": barrel(0, .2, -.34, .72); barrel(0, .11, -.1, .3, pale, 1, .76)
    elif look == "a3":
        barrel(0, .26, -.3, .54, red, 1.22, .56); [sphere((-.42 * math.cos(a), .42 * math.sin(a), .22), .1, o.iron, 24, None) for a in (.5, -.1)]
        for s in (-1, 1): cyl(at(-.12, s * .27, .72), .05 * k, .3 * k, o.gold, tilt, .01, parent=e, seg=20)
    elif look == "a4":
        barrel(0, .3, -.34, .6, red, 1.32, .6, o.gold); torus(at(.6, 0, .6), .37 * k, .05 * k, o.gold, tilt, e)
        for i in range(8): a = i / 8 * TAU; p = at(.6, math.sin(a) * .39, .6 + math.cos(a) * .39); sphere(p, .05 * k, glow("#FFC23A", 3), 14, e)
        for s in (-1, 1): cyl((-.36 * k, s * .22 * k, .82 * k), .055 * k, .34 * k, o.iron, (0, -.5, 0), .01, parent=e, seg=20); sphere((-.45 * k, s * .22 * k, .98 * k), .06 * k, glow("#FF7A2E", 4), 16, e)
        star(o.gold, at(-.02, 0, .95), .14, e, (0, 0, 0))
    elif look == "b2": [barrel(s * .155, .145, m=q) for s, q in ((-1, red), (1, pale))]
    elif look == "b3": [barrel(s * .2, .13, m=q, z=.5) for s, q in ((-1, red), (1, red))]; barrel(0, .14, -.24, .64, pale, 1, .72)
    else:
        x0, x1 = -.12, .66; cyl(at(-.22, 0, .6), .3 * k, .3 * k, red, tilt, .04, parent=e); torus(at(-.07, 0, .6), .3 * k, .035 * k, o.gold, tilt, e); sphere(at(-.4, 0, .6), .2 * k, deep, 32, e)
        for i in range(6): a = i / 6 * TAU + .3; y, z = math.sin(a) * .185, .6 + math.cos(a) * .185; cyl(at((x0 + x1) / 2, y, z), .072 * k, (x1 - x0) * k, [red, pale][i % 2], tilt, .01, parent=e, seg=24); cyl(at(x1 + .01, y, z), .048 * k, .03, glow("#FFB03A", 4), tilt, 0, 20, e)
        [torus(at(x, 0, .6), .26 * k, .04 * k, o.gold, tilt, e) for x in (.2, .6)]; cyl((-.2 * k, .3 * k, .5 * k), .15 * k, .2 * k, o.gold, (math.pi / 2, 0, 0), .02, parent=e)
    sign(o, c, kind == "m", k=1.25 if lv < 3 else 1.35)
def guns(kind):
    for look in LOOKS:
        for i, a in enumerate((90, 45, 0, -45, -90)): cannon(kind, look, math.radians(a)); shoot("cove-%s%s-%d" % (kind, look, i))
def m(): guns("m")
def p(): guns("p")
# The stands of the four that spin or swing: plain, better, best. What turns is a picture of its own (js/coveDraw.js turns it).
BAR = {"t": "#FF5FA8", "h": "#25B7D8", "b": "#F2A81D", "d": "#7C4DFF"}
def stands():
    for kind, c in BAR.items():
        for lv in (0, 3, 4):
            small(); o = mats(); deck(o, c, lv); q = paint(c); k = [1, 1, 1, 1.06, 1.14][lv]
            if kind == "t":
                H = .78 * k; [cyl((0, .06, .2 + H * (i + .5) / 6), .062, H / 6, [o.cream, q][i % 2], bevel=0) for i in range(6)]; sphere((0, .06, .2 + H), .09, o.gold, 24)
                for s in (-1, 1): prism([(0, 0), (s * .2, .05), (s * .16, .16), (0, .1)], .03, paint("#3FBF5F"), (0, .02, .26 + .04 * s), bevel=.01)
            elif kind == "h":
                cyl((0, .1, .42 * k), .13, .44 * k, o.cream, bevel=.03, r2=.09); box((0, .16, .82 * k), (.3, .34, .28), q, bevel=.09); torus((0, .0, .82 * k), .47 * k, .035, o.cream if lv < 3 else o.gold, (math.pi / 2, 0, 0)); [cyl((math.cos(a) * .47 * k, 0, .82 * k + math.sin(a) * .47 * k), .045, .1, q, (math.pi / 2, 0, 0), .01) for a in [i * TAU / 6 + .52 for i in range(6)]]
                for i in range(5 if lv > 2 else 3): a = -2.6 + i * (4.6 / (4 if lv > 2 else 2)); g = mat("ice", "#C9F4FF", rough=.08, coat=1, trans=.3, emit="#7FE3FF", power=.5); cyl((math.cos(a) * .42, math.sin(a) * .42, .31), .07, .24 + .06 * (i % 2), g, (.2 * math.sin(a), .2, 0), 0, 6, r2=.005)
            elif kind == "b":
                for s in (-1, 1): cyl((s * .47 * k, .04, .2 + .52 * k), .055, 1.04 * k, q if lv < 3 else o.navy, bevel=.01); [torus((s * .47 * k, .04, .2 + z * k), .06, .02, o.gold) for z in (.06, .98)]; sphere((s * .47 * k, .04, .27 + 1.06 * k), .075, o.gold if lv < 4 else o.glow, 20)
                box((0, .04, .2 + 1.0 * k), (1.12 * k, .12, .1), o.wood if lv < 3 else o.navy, bevel=.03); star(o.gold, (0, -.04, .2 + 1.02 * k), .13 if lv > 2 else .09)
            else:
                for s in (-1, 1): box((s * .3 * k, .05, .2 + .24 * k), (.09, .3, .5 * k), o.navy if lv > 2 else o.wood, (0, s * .14, 0), .03); cyl((s * .25 * k, .05, .2 + .46 * k), .075, .1, o.gold, (0, math.pi / 2, 0), .01)
                box((0, .2, .2 + .16 * k), (.5 * k, .24, .3 * k), q, bevel=.05); [cyl((x * .14, .1, .2 + .33 * k), .035, .06, o.glow if lv > 3 else o.gold, bevel=.01, seg=16) for x in (-1, 0, 1)]
            shoot("cove-%s-stand%d" % (kind, lv))
def face(w=1.2, px=200): small(px, w, .5, 0, 48)   # seen straight on, so it can be turned
def wheels():
    """The pinwheel, the fan, the blade: straight on."""
    rain = ["#FF4D5E", "#FF9A3C", "#FFD93B", "#4CCB6B", "#2FB7F0", "#8A5BFF", "#FF5FA8", "#FFFFFF"]
    for look in LOOKS:   # t: folded paper blades, two tones each
        face(); o = mats(); path, lv = look[0], int(look[-1]); n = {"0": 6, "a2": 6, "a3": 8, "a4": 8, "b2": 8, "b3": 8, "b4": 12}[look]; R = .44 if lv < 3 else .5; cols = {"a4": ["#FF3B1E", "#FF9A1E", "#FFD93B"], "a3": ["#FF5FA8", "#FFD93B"], "a2": ["#FF5FA8", "#5FC8FF"], "0": ["#FF5FA8", "#FFFFFF"]}.get(look, rain)
        def ring(R, z, off, cs):
            for i in range(n):
                a = i / n * TAU + off; w = TAU / n; P = lambda r, t: (r * math.cos(a + t), r * math.sin(a + t)); prism([(0, 0), P(R * .62, -w * .1), P(R, w * .28), P(R * .56, w * .62)], .03, paint(cs[i % len(cs)], .35, .6), (0, z, 0), bevel=.005); prism([(0, 0), P(R * .56, w * .62), P(R, w * .28)], .02, paint(cs[(i + 1) % len(cs)], .35, .6), (0, z - .02, 0), (0, 0, 0), .003)
                if path == "a": x, y = P(R * 1.02, w * .28); sphere((x, z - .02, y), .034 if lv < 4 else .05, o.gold if lv < 3 else glow("#FFE36A" if lv < 4 else "#FFB02E", 5), 14)
        ring(R, 0, 0, cols)
        if path == "b": ring(R * .6, -.07, .3, cols[2:] + cols[:2])
        if lv == 4: torus((0, .03, 0), R * .8, .022, o.gold, (math.pi / 2, 0, 0))
        sphere((0, -.1, 0), (.085, .05, .085), o.gold, 28); shoot("cove-t%s-turn" % look)
    for look in LOOKS:   # h
        face(); o = mats(); path, lv = look[0], int(look[-1]); n = 4 if lv < 2 else 6 if path == "b" else 5; R = .43 + .02 * lv; c = ["#8FE6FF", "#FFFFFF"] if path != "b" else ["#5BA8FF", "#C9E6FF"]
        for i in range(n): a = i / n * TAU; w = TAU / n; prism([(math.cos(a + t) * r, math.sin(a + t) * r) for r, t in ((.05, 0), (R * .55, -w * .18), (R * .96, -w * .1), (R, w * .22), (R * .8, w * .46), (R * .35, w * .34))], .05, mat("bl%d" % i, c[i % 2], rough=.12, coat=1, emit="#4FD8F0", power=.12 * lv), (0, 0, 0), bevel=.015)
        if lv > 2: star(mat("sf", "#FFFFFF", rough=.1, coat=1, emit="#BFF3FF", power=1.4), (0, -.06, 0), .22, n=6, inn=.3, d=.04)
        sphere((0, -.1, 0), (.1, .06, .1), o.gold if lv > 1 else o.navy, 28); shoot("cove-h%s-turn" % look)
    for look in LOOKS:   # d: a saw with a divide sign cut from gold
        face(); o = mats(); path, lv = look[0], int(look[-1]); n = 12 if path != "a" else 16; R = .4 + .025 * lv; c = {"0": "#C7CEDF", "a": "#B79BFF", "b": "#8FD0FF"}[path]; blade = mat("sw", c, 1.0, .22, bump=.04); prism([(math.cos(i / (2 * n) * TAU + (.12 if i % 2 == 0 else 0)) * (R if i % 2 == 0 else R * .82), math.sin(i / (2 * n) * TAU + (.12 if i % 2 == 0 else 0)) * (R if i % 2 == 0 else R * .82)) for i in range(2 * n)], .06, blade, bevel=.01)
        cyl((0, -.035, 0), R * .68, .05, paint("#6B3FE0" if lv < 4 else "#3B1AA8"), (math.pi / 2, 0, 0), .01); torus((0, -.06, 0), R * .68, .025, o.gold, (math.pi / 2, 0, 0)); w = o.gold if lv > 2 else paint("#FFFFFF", .4); box((0, -.075, 0), (R * .84, .04, R * .17), w, bevel=.015); [sphere((0, -.08, s * R * .36), (R * .12, .03, R * .12), w, 20) for s in (-1, 1)]
        if lv == 4: [sphere((math.cos(a) * R * .75, -.05, math.sin(a) * R * .75), .035, o.glow, 14) for a in [i / 8 * TAU for i in range(8)]]
        shoot("cove-d%s-turn" % look)
    for look in LOOKS:   # b: the bell itself, hung from its top
        face(); o = mats(); path, lv = look[0], int(look[-1]); k = .74 + .05 * lv; g = {"0": mat("br", "#D9843B", 1.0, .28, bump=.06), "a": o.gold, "b": mat("sv", "#9FC6FF", 1.0, .2, bump=.05)}[path]; q = [(.31, 0), (.27, .07), (.2, .2), (.17, .36), (.11, .47), (.03, .52)]; e = empty((0, 0, -.22), (math.radians(8), 0, 0)); lathe([(r * k * 1.25, z * k * 1.2) for r, z in q], g, parent=e); torus((0, 0, .01), .385 * k, .04 * k, g, parent=e); sphere((0, -.05, -.06 * k), .1 * k, o.iron, 24, e); torus((0, 0, .66 * k), .055, .022, o.iron, (math.pi / 2, 0, 0), e); torus((0, 0, .26 * k), .245 * k, .022, paint("#E0392B") if path != "b" else o.navy, parent=e)
        if lv > 2: star(o.navy if path == "a" else glow("#FFF08A", 4), (0, -.27 * k, .2 * k), .13 * k, e, (-.35, 0, 0), .03, 5 if path == "a" else 4, .45 if path == "a" else .3)
        if lv > 3: [sphere((math.cos(a) * .39 * k, math.sin(a) * .39 * k, .03), .04, o.glow, 14, e) for a in [i / 10 * TAU for i in range(10)]]
        shoot("cove-b%s-turn" % look)
def rocket(o, x, y, z, k, c, tilt=0, e=None):
    r = empty((x, y, z), (tilt, 0, 0)); r.parent = e; cyl((0, 0, .2 * k), .075 * k, .4 * k, paint(c), bevel=.01, parent=r, seg=28); [torus((0, 0, q * k), .077 * k, .014 * k, o.cream, parent=r) for q in (.1, .3)]; cyl((0, 0, .47 * k), .09 * k, .16 * k, o.gold, bevel=0, parent=r, r2=.004, seg=28)
    for i in range(3): a = i / 3 * TAU + .5; prism([(.05 * k, 0), (.17 * k, -.08 * k), (.15 * k, .08 * k), (.05 * k, .16 * k)], .02, paint("#FFFFFF", .4), (0, 0, 0), (0, 0, a), .004, r)
def r():
    C = ["#FF4D5E", "#2FB7F0", "#FFD93B", "#4CCB6B", "#A06BFF", "#FF9A3C", "#FF5FA8", "#35D6C0"]
    for look in LOOKS:
        small(); o = mats(); path, lv = look[0], int(look[-1]); deck(o, "#FF8A1E", lv); body = o.navy if lv > 2 else paint("#2A5FD0")
        if path != "b":   # one tube, wider each time
            k = {0: 1.35, 2: 1.45, 3: 1.55, 4: 1.7}[lv]; e = empty((0, .02, .2), (.16, 0, 0)); cyl((0, 0, .24 * k), .21 * k, .48 * k, body, bevel=.03, parent=e, r2=.23 * k); [torus((0, 0, z * k), .222 * k, .028 * k, o.gold, parent=e) for z in (.06, .46)]; star(paint("#FFD93B") if lv < 4 else o.glow, (0, -.225 * k, .25 * k), .12 * k, e); cyl((0, 0, .485 * k), .19 * k, .02, o.hole, bevel=0, parent=e); rocket(o, 0, 0, .3 * k, .95 * k, C[0], 0, e)
            if lv > 2: [cyl((s * .285 * k, 0, .2 * k), .07 * k, .34 * k, paint(C[4]), (0, s * .1, 0), .02, parent=e, seg=24) for s in (-1, 1)]
            if lv == 4: [rocket(o, s * .3 * k, 0, .3 * k, .62 * k, C[2 + i], 0, e) for i, s in enumerate((-1, 1))]
        else:   # a rack of them
            n = {2: 2, 3: 4, 4: 8}[lv]; cols = {2: 2, 3: 2, 4: 4}[lv]; rows = n // cols; w = .27 if lv < 4 else .235; box((0, .04, .34), (cols * w + .12, rows * w + .12, .3), body, bevel=.04); box((0, .04, .5), (cols * w + .16, rows * w + .16, .04), o.gold, bevel=.01)
            for i in range(n): rocket(o, ((i % cols) - (cols - 1) / 2) * w, .04 + ((i // cols) - (rows - 1) / 2) * w, .42, 1.2 if lv < 4 else 1.05, C[i % 8])
            star(paint("#FFD93B") if lv < 4 else o.glow, (0, -.04 - (rows * w + .12) / 2 + .04, .34), .13)
        shoot("cove-r" + look)
def l():
    for look in LOOKS:
        small(); o = mats(); path, lv = look[0], int(look[-1]); deck(o, "#F2C21A", lv); k = {0: 1.3, 2: 1.38, 3: 1.46, 4: 1.55}[lv]; white = paint("#FDFBF4", .4, .5)
        cyl((0, 0, .2 + .17 * k), .25 * k, .34 * k, white, bevel=.02, r2=.17 * k); torus((0, 0, .2 + .16 * k), .212 * k, .03, paint("#2A5FD0") if path != "b" else paint("#A06BFF")); cyl((0, 0, .2 + .37 * k), .26 * k, .06, o.gold, bevel=.015); z = .2 + .66 * k
        lens = mat("ln", "#FFF3B0" if path != "b" else "#E9DCFF", rough=.05, coat=1, emit="#FFE14F" if path != "b" else "#C79BFF", power=1.2 + .7 * lv)
        if path == "b":   # a cut crystal, and small ones round it
            def gem(x, y, z, q, c): cyl((x, y, z + .1 * q), .17 * q, .2 * q, c, bevel=0, seg=6, r2=.004); cyl((x, y, z - .13 * q), .004, .26 * q, c, bevel=0, seg=6, r2=.17 * q)
            gem(0, 0, z, 1.55 * k, lens); cs = ["#FF4D5E", "#FFD93B", "#4CCB6B", "#2FB7F0", "#A06BFF"]; n = {2: 2, 3: 3, 4: 5}[lv]; [gem(math.cos(a) * .4, math.sin(a) * .4, .46, .62, mat("gm%d" % i, cs[i], rough=.05, coat=1, emit=cs[i], power=1)) for i, a in enumerate([-math.pi / 2 + (i - (n - 1) / 2) * 1.0 for i in range(n)])]
        else:
            sphere((0, 0, z), .22 * k, lens, 40); [torus((0, 0, z), .235 * k, .02, o.gold, q) for q in ((math.pi / 2, 0, 0), (math.pi / 2, 0, math.pi / 2), (0, 0, 0))]; cyl((0, 0, z + .27 * k), .1 * k, .1 * k, o.gold, bevel=0, r2=.01)
            if lv > 1:
                for i in range(8 if lv < 4 else 12): n = 8 if lv < 4 else 12; a = i / n * TAU; e = empty((0, .03, z), (0, a, 0)); prism([(-.045 * k, .27 * k), (.045 * k, .27 * k), (0, (.4 if lv < 4 else .5) * k)], .03, o.gold if lv < 4 else glow("#FFB02E", 3), bevel=.005, parent=e)
        shoot("cove-l" + look)

# ---------- the balloons ----------
def rubber(fn, prof, seg=192, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), rough=.16, power=.12):
    """A turned shape painted by fn(angle 0..1, height 0..1) -> color: the patterns on the balloons."""
    P = np.array(prof); t = np.linspace(0, len(P) - 1, 150); r = np.interp(t, np.arange(len(P)), P[:, 0]); z = np.interp(t, np.arange(len(P)), P[:, 1]); ker = np.ones(9) / 9; r2 = np.convolve(np.pad(r, 4, "edge"), ker, "valid"); z2 = np.convolve(np.pad(z, 4, "edge"), ker, "valid"); r2[0] = r2[-1] = 0; n = len(t); hz = (z2 - z2.min()) / (z2.max() - z2.min())
    a = np.arange(seg) / seg * TAU; v = np.stack([np.outer(r2, np.cos(a)), np.outer(r2, np.sin(a)), np.repeat(z2[:, None], seg, 1)], -1).reshape(-1, 3); i = np.arange(n * seg).reshape(n, seg); f = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("b"); me.from_pydata(v.tolist(), [], f.tolist()); col = np.array([rgb(fn(((x / TAU) + .25) % 1, h)) for h in hz for x in a], np.float32); q = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); q.data.foreach_set("color", col.reshape(-1)); me.update(); [setattr(p, "use_smooth", True) for p in me.polygons]
    o = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = scale; o.parent = parent; m = vcol("rub", rough, coat=1); pr = m.node_tree.nodes["Principled BSDF"]; ca = [x for x in m.node_tree.nodes if x.type == "VERTEX_COLOR"][0]; m.node_tree.links.new(ca.outputs[0], pr.inputs["Emission Color"]); pr.inputs["Emission Strength"].default_value = power; pr.inputs["Coat Roughness"].default_value = .03; me.materials.append(m); return o
EGG = [(0, -.5), (.05, -.49), (.13, -.44), (.27, -.29), (.38, -.1), (.42, .08), (.4, .24), (.32, .38), (.19, .47), (.07, .5), (0, .503)]
SKIN = {"g": ("#2FC255", "#A9F28C", "#128A3C", "#FFFFFF"), "r": ("#E2272C", "#FF8F7E", "#9C0F1E", "#FFFFFF")}
def look_at(px, w=1.16): reset(px, px, 72, True, .1); studio(.95, "#FFFFFF", "#5F86BD"); camera((0, -12, 1.6), (0, 0, 0), ortho=w); area((-3, -5, 5), (0, 0, 0), 330, 1.6); area((4, -3, 1), (0, 0, 0), 90, 2, "#CFE6FF"); sun((.4, .7, -.7), 1.3, "#FFF4E0", .2)
def skin(c, z):
    """Green ones wear dots, stripes that run up and stars; red ones wear bands that run across, like a minus sign. More as they grow."""
    b, lt, dk, w = SKIN[c]
    def fn(a, h):
        if h < .07: return dk
        if z == 0: return b
        if c == "r":
            rows = {1: [.2], 2: [.2, .82], 3: [.16, .25, .8], 4: [.14, .22, .78, .86], 5: [.12, .19, .26, .76, .83, .9]}[z]
            return (w if z > 3 else lt) if any(abs(h - y) < .024 for y in rows) else b
        if z == 1: return lt if abs(((a * 8) % 1) - .5) < .14 and h > .78 else b
        if z == 2: return lt if ((((a * 10 + (round(h * 8) % 2) * .5) % 1) - .5) / .3) ** 2 + (((h * 8 + .5) % 1 - .5) / .3) ** 2 < 1 and (h > .74 or h < .3) else b
        n = {3: 8, 4: 10, 5: 12}[z]; s = abs(((a * n) % 1) - .5) < .2; return (w if z > 3 else lt) if s and (h > .7 or h < .3) else dk if z == 5 and h > .93 else b
    return fn
def knot(c, e, k=1): m = paint(SKIN[c][2]); cyl((0, 0, -.52), .07 * k, .07, m, bevel=.01, parent=e, r2=.03 * k, seg=24)
def fly(only=""):
    for c in "gr":
        for z in range(6):
            look_at([80, 96, 112, 132, 156, 180][z]); e = empty(); rubber(skin(c, z), EGG, parent=e); knot(c, e)
            if z == 5: torus((0, 0, .5), .07, .025, brass(), parent=e)
            shoot("fly-%s%d" % (c, z))
        b, lt, dk, w = SKIN[c]
        # racer: long and narrow, lying into the wind, with fins and a stripe
        look_at(130, 1.24); e = empty((0, 0, 0), (0, math.radians(62), 0)); rubber(lambda a, h: "#FFFFFF" if abs(h - .62) < .035 or abs(h - .5) < .02 else ("#FFD93B" if h > .9 else b), [(r * .74, z * 1.1) for r, z in EGG], parent=e); knot(c, e); [prism([(0, -.5), (.34, -.56), (.24, -.3), (.2, -.12)], .03, paint("#FFD93B"), (0, 0, 0), (0, 0, a), .01, e) for a in (.5, 2.4, 4.3)]; shoot("fly-%srace" % c)
        # patched: cloth patches with stitches
        look_at(150); e = empty(); rubber(skin(c, 0), EGG, parent=e, rough=.45, power=.06); knot(c, e)
        for a, h, s, q in ((-1.2, .24, .2, "#C98A4B"), (-2.2, .2, .17, "#D9B577"), (-1.95, -.28, .16, "#8C6CC8"), (-1.0, -.3, .15, "#4F8FD0"), (-1.6, .4, .15, "#D9B577")):
            R = np.interp(h, [z for _, z in EGG], [r for r, _ in EGG]) + .008; p = Vector((math.cos(a) * R, math.sin(a) * R, h)); n = Vector((math.cos(a), math.sin(a), h * .9)).normalized(); o = box(p, (s, s, .022), mat("pt" + q, q, rough=.9, bump=.6, bscale=40), n.to_track_quat("Z", "Y").to_euler(), .01, e); st = paint(CREAM, .6)
            for i in range(4): t = n.to_track_quat("Z", "Y"); [box(p + t @ Vector(v_), (.012, .045, .02) if j else (.045, .012, .02), st, t.to_euler(), .003, e) for j, v_ in ((0, (s * .5, (i - 1.5) * s * .26, .012)), (0, (-s * .5, (i - 1.5) * s * .26, .012)), (1, ((i - 1.5) * s * .26, s * .5, .012)), (1, ((i - 1.5) * s * .26, -s * .5, .012)))]
        shoot("fly-%spatch" % c)
        # puffer: round, with little nubs and a pump on top
        look_at(150, 1.3); e = empty(); rubber(lambda a, h: lt if h < .28 else b, [(math.cos(t) * .45, math.sin(t) * .43) for t in np.linspace(-1.57, 1.57, 14)], parent=e); g = brass(); [cyl((math.cos(a) * math.cos(q) * .47, math.sin(a) * math.cos(q) * .47, math.sin(q) * .45), .04, .1, paint("#FFD93B"), Vector((math.cos(a) * math.cos(q), math.sin(a) * math.cos(q), math.sin(q))).to_track_quat("Z", "Y").to_euler(), 0, 16, e, r2=.006) for q, n, off in ((.75, 7, 0), (-.62, 7, .4), (0, 2, 0)) for a in [i / n * TAU + off for i in range(n)]]; cyl((0, 0, .5), .07, .12, g, bevel=.01, parent=e); box((0, 0, .59), (.22, .06, .05), paint("#2A5FD0"), bevel=.02, parent=e); shoot("fly-%spuff" % c)
        # flipper: half and half, with arrows round the middle
        look_at(150); e = empty(); o2 = SKIN["r" if c == "g" else "g"][0]; rubber(lambda a, h: SKIN[c][2] if h < .07 else "#FFFFFF" if abs(h - .27) < .018 or abs(h - .74) < .018 else (o2 if h < .27 or h > .74 else b), EGG, parent=e); knot(c, e); shoot("fly-%sflip" % c)
        # bunch: four tied together
        look_at(230, 1.95); [rubber(skin(c, z), EGG, parent=empty((x, y, zz), (0, t, 0)), scale=(k,) * 3) for x, y, zz, t, z, k in ((-.36, .18, .1, -.3, 0, .82), (.36, .18, .1, .3, 1, .82), (0, .3, .4, 0, 2, .8), (0, -.2, -.12, 0, 0, 1.0))]; torus((0, -.1, -.7), .06, .025, paint("#FFD93B")); star(paint("#FFD93B"), (0, -.2, -.7), .1); shoot("fly-%sbunch" % c)
        # the Grand Balloon: a hot-air balloon of its own, with a basket, ropes, bunting and a gold crown
        look_at(420, 2.5); G = [(0, -.72), (.12, -.72), (.2, -.62), (.42, -.36), (.66, -.02), (.76, .32), (.7, .62), (.5, .86), (.26, .97), (0, 1.0)]; g = brass(); e = empty((0, 0, .18)); gores = 12
        rubber(lambda a, h: ("#FFD93B" if (int(a * 24) % 2) else dk) if h < .1 else (w if abs(h - .52) < .23 and abs(h - .52) > .205 else (dk if abs(h - .52) <= .205 and False else (b if int(a * gores) % 2 or abs(h - .52) < .205 else (lt if c == "g" else "#FF6A55"))) ) if h < .93 else "#FFD93B", G, 240, e, rough=.3, power=.1)
        torus((0, 0, -.7), .13, .03, g, parent=e); sphere((0, 0, 1.02), .07, g, 24, e)
        for i in range(12): a = i / 12 * TAU; R = .735; sphere((math.cos(a) * R, math.sin(a) * R, .02), .045, paint(["#FFD93B", "#FFFFFF", "#2FB7F0"][i % 3]), 16, e)
        for i in range(6): a = i / 6 * TAU + .3; cyl((math.cos(a) * .125, math.sin(a) * .125, -.82), .008, .26, paint(CREAM), bevel=0, parent=e, seg=8)
        wk = mat("wk", "#C98A4B", rough=.8, bump=1.0, bscale=30, var=.25); cyl((0, 0, -1.02), .15, .22, wk, bevel=.02, parent=e, r2=.19); torus((0, 0, -.91), .19, .025, paint(dk), parent=e); torus((0, 0, -1.12), .155, .02, g, parent=e); [sphere((s * .2, -.05, -1.0), .05, paint("#D9B577"), 16, e) for s in (-1, 1)]; sphere((0, 0, -.84), .05, glow("#FFB02E", 8), 16, e); shoot("fly-%sgrand" % c)
def lamp():
    reset(360, 520, 90, True, .1); studio(.75, "#EAF3FF", "#5C7FB0"); cam(4.0, LOW); bpy.context.scene.camera.data.shift_y = .3; sun((.5, .35, -.95), 3.0, "#FFF0D2", .1); area((-4, -6, 6), (0, 0, 1.4), 420, 3); area((5, 1, 3), (0, 0, 1.4), 200, 3, "#9FD8FF"); o = mats(); o.red = paint("#F0573E"); white = mat("wh", "#FDFBF4", rough=.5, coat=.25, bump=.05); stone = mat("sn", "#9BA3B4", rough=.95, bump=.6, bscale=5, var=.2)
    sys.path.insert(0, HERE + "/modes"); import isles
    for i in range(9): a = i / 9 * TAU; r = isles.rockat(empty((math.cos(a) * .72, math.sin(a) * .72, .05)), .3, stone, i * 1.7, .7)
    cyl((0, 0, .1), .8, .3, stone, bevel=.05); H = 2.1; n = 5
    for i in range(n): r0, r1 = .6 - .24 * i / n, .6 - .24 * (i + 1) / n; cyl((0, 0, .25 + H * (i + .5) / n), r0, H / n, o.red if i % 2 == 0 else white, bevel=0, r2=r1)
    prism([(-.13, 0), (.13, 0), (.13, .32), (.07, .42), (-.07, .42), (-.13, .32)], .08, o.navy, (0, -.6, .25)); sphere((.07, -.65, .43), .025, o.gold, 12); [prism([(-.07, 0), (.07, 0), (.07, .16), (0, .22), (-.07, .16)], .06, o.glow, (0, -y, z)) for y, z in ((.47, 1.25), (.41, 1.75))]
    t = .25 + H; cyl((0, 0, t + .05), .56, .1, o.navy, bevel=.03); torus((0, 0, t + .3), .52, .02, o.gold); [cyl((math.cos(a) * .52, math.sin(a) * .52, t + .2), .016, .22, o.gold, seg=10) for a in [i * TAU / 12 for i in range(12)]]; cyl((0, 0, t + .34), .27, .48, o.glow, seg=40); [cyl((math.cos(a) * .31, math.sin(a) * .31, t + .34), .022, .5, o.navy, seg=10) for a in [i * TAU / 6 + .5 for i in range(6)]]
    cyl((0, 0, t + .74), .43, .34, o.navy, bevel=.02, r2=.05); torus((0, 0, t + .59), .4, .03, o.gold); sphere((0, 0, t + .96), .07, o.gold, 24); shoot("cove-lamp")
if __name__ == "__main__":
    for n in (sys.argv[1:] or ["map0", "map1", "map2", "map3", "map4", "lamp", "m", "p", "stands", "wheels", "r", "l", "fly"]): cove(int(n[3:])) if n.startswith("map") else globals()[n]()

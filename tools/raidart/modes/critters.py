"""Reef Builder's eight sea creatures, and four of Deep or Done's finds. Each faces right on a clear background."""
import sys, os, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from lib import *; from lib import _done
def stage(w=560, h=460, scale=3.2, at=(0, 0, 0), high=.9):
    s = reset(w, h, 80, True, .12); studio(.8, "#E6F6FF", "#3A6CA8"); camera((1.2, -12, high + at[2]), at, ortho=scale); area((-3, -5, 6), (0, 0, 0), 520, 3, "#FFF6E0"); area((5, -4, 1), (0, 0, 0), 160, 4, "#9FD8FF"); area((0, 5, 4), (0, 0, 0), 260, 3, "#C8F0FF"); return s
def body(prof, m, wide=.6, parent=None, bellym=None, curve_=0.0):
    """A smooth body along x: prof is [(x, center z, half height)]; wide is how thick it is next to its height."""
    n, k = len(prof), (28 if len(prof) < 99 else 120); v, f = [], []
    for x, z, r in prof:
        for j in range(k): a = j / k * TAU; v.append((x, math.cos(a) * r * wide, z + math.sin(a) * r))
    for i in range(n - 1):
        for j in range(k): f.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    f += [tuple(range(k - 1, -1, -1)), tuple((n - 1) * k + j for j in range(k))]; me = bpy.data.meshes.new("b"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    o.data.materials.append(m)
    if bellym:
        o.data.materials.append(bellym)
        for p in o.data.polygons: p.material_index = 1 if p.normal.z < -.35 else 0
    q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 2 if n < 99 else 1; [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.parent = parent; return o
def fin(pts, m, th=.07, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    for _ in range(3): pts = [q for a, b in zip(pts, pts[1:] + pts[:1]) for q in ((a[0] * .8 + b[0] * .2, a[1] * .8 + b[1] * .2), (a[0] * .2 + b[0] * .8, a[1] * .2 + b[1] * .8))]   # round the corners
    o = prism(pts, th, m, loc, rot, 0, parent); b = o.modifiers.new("b2", "BEVEL"); b.width = th * .45; b.segments = 4; return o
def eye(x, y, z, r=.13, look=(.25, -.75, .05), lid=None, parent=None):
    w = mat("ew", "#FFFFFF", rough=.12, coat=1); b = mat("eb", "#12203F", rough=.08, coat=1); g = mat("eg", "#FFFFFF", emit="#FFFFFF", power=1.2); d = Vector(look).normalized()
    sphere((x, y, z), r, w, 32, parent); sphere(Vector((x, y, z)) + d * r * .5, r * .66, b, 32, parent); sphere(Vector((x, y, z)) + d * r * 1.02 + Vector((-r * .16, -.02, r * .26)), r * .17, g, 16, parent)
def smile(x, y, z, w, m, parent=None): curve([[(x - w, y + .02, z + w * .35, 1), (x, y - .02, z - w * .1, 1), (x + w, y + .03, z + w * .4, 1)]], .022, m, False, parent)
INK = "#1B2A4A"
def coral():
    stage(540, 520, 2.9, (0, 0, .75), 1.6); r = random.Random(4); a = mat("a", "#FF6F7D", rough=.5, bump=.4, bscale=30, coat=.3); b = mat("b", "#FFB13D", rough=.5, bump=.4, bscale=30, coat=.3); c = mat("c", "#9A6BFF", rough=.5, bump=.3, coat=.3); rk = mat("r", "#6E7F9E", rough=.9, bump=.6, bscale=4)
    sphere((0, 0, -.18), (1.1, .7, .38), rk, 48)
    def grow(p, d, l, k, dep, m, out):
        q = p + d * l; out.append([(*p, k), (*((p + q) / 2 + Vector((r.uniform(-.03, .03), 0, 0))), k * .95), (*q, k * .85)])
        if dep:
            for _ in range(2 + (dep > 2)): grow(q, (d + Vector((r.uniform(-1, 1), r.uniform(-.5, .5), r.uniform(.0, .5)))).normalized(), l * r.uniform(.66, .85), k * .82, dep - 1, m, out)
        else: sphere(q, .105 * k, m, 16)
    for x, y, m, h, d in ((-.5, .1, a, .5, 4), (-.2, .2, a, .55, 4), (.55, .15, b, .42, 4), (.3, .3, b, .5, 4), (.12, -.4, c, .3, 3), (-.35, -.4, c, .22, 3), (.75, -.25, a, .2, 3)):
        out = []; grow(Vector((x, y, .05)), Vector((r.uniform(-.2, .2), 0, 1)).normalized(), h, 1.15, d, m, out); curve(out, .085, m, False)
    shoot("cr-coral")
def fishy(name, col, stripe, belly, scale=3.1):
    stage(560, 440, scale, (-.25, 0, .03)); m = mat("m", col, rough=.35, coat=.7); w = mat("w", stripe, rough=.35, coat=.7); k = mat("k", INK, rough=.4); xs = [-.92 + i * .008 for i in range(230)]
    rad = lambda x: .62 * max(0, 1 - abs((x - .1) / (1.06 if x < .1 else .86)) ** 2.3) ** .8 + .07
    o = body([(x, 0, rad(x)) for x in xs], m, .55); o.data.materials.append(w); o.data.materials.append(k)
    for p in o.data.polygons:
        x = p.center.x + .1 * (p.center.z / .6) ** 2
        for c, h in ((.44, .1), (-.14, .13), (-.68, .07)):
            if abs(x - c) < h: p.material_index = 1
            elif abs(x - c) < h + .035: p.material_index = 2
    fin([(-.8, .08), (-1.35, .55), (-1.5, .3), (-1.4, 0), (-1.5, -.3), (-1.35, -.55), (-.8, -.08)], m); fin([(-.55, .35), (-.4, .92), (.05, .92), (.45, .5)], m); fin([(-.45, -.35), (-.4, -.88), (0, -.78), (.15, -.5)], m); fin([(0, 0), (-.42, .16), (-.55, -.14), (-.3, -.3)], m, .06, (.14, -.37, -.12), (0, 0, .5))
    eye(.63, -.24, .13, .14); smile(.8, -.17, -.12, .08, k); shoot(name)
def clown(): fishy("cr-clown", "#FF7A1A", "#FFFFFF", "#FFD2A6")
def crab():
    stage(560, 440, 3.4, (0, 0, .25), 1.6); m = mat("m", "#F0483E", rough=.35, coat=.7, bump=.1); d = mat("d", "#C22E2B", rough=.4, coat=.5); k = mat("k", INK)
    sphere((0, 0, .05), (.85, .6, .48), m)
    for s in (-1, 1):
        for j in range(3): a = -.1 - j * .28; curve([[(s * .6, -.1 + j * .16, -.1, 1), (s * (1.05 + j * .05), -.2 + j * .2, .1 - j * .1, .9), (s * (1.2 + j * .02), -.3 + j * .2, -.5, .5)]], .085, d, False)
        curve([[(s * .7, -.2, .15, 1), (s * 1.1, -.4, .3, 1), (s * 1.12, -.5, .62, 1)]], .1, m, False); sphere((s * 1.14, -.5, .86), (.26, .18, .3), m, 40); fin([(-.1, 0), (-.2, .36), (0, .2)], m, .16, (s * 1.24, -.5, 1.02), (0, s * .5, 0)); fin([(.1, 0), (.2, .36), (0, .2)], m, .16, (s * 1.04, -.5, 1.02), (0, s * .1 - .1, 0))
        cyl((s * .26, -.28, .6), .045, .34, m, seg=16); eye(s * .26, -.32, .84, .16, (.1, -1, 0))
    smile(0, -.6, .02, .16, k); shoot("cr-crab")
def turtle():
    stage(600, 440, 3.3, (.1, 0, 0), 1.7); g = mat("g", "#5FBF5A", rough=.45, coat=.4, bump=.15); sh = mat("s", "#8A5A2B", rough=.4, coat=.6); pl = mat("p", "#B9813F", rough=.4, coat=.6); y = mat("y", "#F2D98B", rough=.5); k = mat("k", INK)
    sphere((-.1, 0, .12), (1.0, .78, .58), sh); sphere((-.1, 0, -.04), (1.04, .82, .26), y)
    for a, el_, r in [(0, 90, .3)] + [(i * 60, 48, .25) for i in range(6)] + [(i * 36 + 18, 17, .17) for i in range(10)]:
        a, e = math.radians(a), math.radians(el_); n = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); o = cyl((-.1 + n.x * .99, n.y * .77, .12 + n.z * .575), r, .05, pl, bevel=.02, seg=6); o.rotation_euler = Vector((n.x, n.y / .78, n.z / .58)).to_track_quat("Z", "Y").to_euler()
    sphere((1.12, -.05, .2), (.36, .3, .32), g); curve([[(.6, 0, .02, 1), (1.0, -.02, .14, 1)]], .2, g, False); eye(1.24, -.28, .3, .1, (.3, -.8, .05)); smile(1.32, -.26, .1, .08, k)
    fin([(0, 0), (.25, -.15), (-.2, -.95), (-.55, -.9), (-.3, -.3)], g, .12, (.55, -.55, .02), (.75, 0, .15)); fin([(0, 0), (.2, -.1), (-.2, -.6), (-.5, -.5)], g, .1, (-.75, -.5, .0), (.75, 0, 0)); fin([(0, 0), (.2, .1), (.05, .75), (-.35, .75)], g, .12, (.5, .55, .1), (-.4, 0, .2)); shoot("cr-turtle")
def octo():
    stage(560, 500, 3.3, (0, 0, .15), 1.0); m = mat("m", "#B45CFF", rough=.35, coat=.6, bump=.08); d = mat("d", "#E3B8FF", rough=.4, coat=.5); k = mat("k", INK); sphere((0, 0, .72), (.72, .62, .78), m); sphere((0, 0, .12), (.56, .5, .34), m)
    for i in range(8):
        a = i / 8 * TAU + .2; c, s_ = math.cos(a), math.sin(a); u = 1 if i % 2 else -1; curve([[(c * .3, s_ * .28, .1, 1.35), (c * .75, s_ * .6, -.35, 1.1), (c * 1.1, s_ * .8, -.62, .8), (c * 1.42, s_ * .95, -.5 + .1 * u, .55), (c * 1.45, s_ * .95, -.24 + .1 * u, .3), (c * 1.28, s_ * .9, -.24 + .1 * u, .18)]], .15, m, False)
    for x, z, r in ((-.4, 1.1, .1), (-.2, 1.3, .07), (.42, 1.15, .08)): sphere((x, -.47 + abs(x) * .3 + (z - .9) * .35, z), r, d, 20)
    eye(-.24, -.54, .6, .18, (.05, -1, -.02)); eye(.26, -.54, .6, .18, (.05, -1, -.02)); smile(0, -.58, .3, .13, k); shoot("cr-octo")
def dolphin():
    stage(640, 440, 4.1, (-.1, 0, .0), .7); m = mat("m", "#4C9BE8", rough=.28, coat=.9); w = mat("w", "#EAF6FF", rough=.3, coat=.8); k = mat("k", INK); e = empty((0, 0, 0), (0, -.12, 0))
    body([(-1.45, -.28, .07), (-1.2, -.14, .15), (-.7, .1, .32), (-.1, .2, .43), (.5, .14, .4), (.9, .02, .29), (1.08, -.06, .16), (1.28, -.11, .095), (1.52, -.13, .07), (1.6, -.13, .04)], m, .8, e, w)
    fin([(-.28, .5), (-.42, 1.02), (-.16, .92), (.22, .5)], m, .09, parent=e); fin([(0, 0), (.24, .02), (-.05, -.62), (-.34, -.72)], m, .08, (.4, -.33, -.08), (.5, 0, .1), e); fin([(0, 0), (-.28, .52), (-.6, .62), (-.42, .1), (-.42, -.1), (-.6, -.62), (-.28, -.52)], m, .08, (-1.38, 0, -.26), (math.pi / 2 - .5, .1, 0), e)
    eye(.86, -.25, .1, .085, (.3, -.9, .05), parent=e); smile(1.16, -.12, -.12, .13, k, e); shoot("cr-dolphin")
def shark():
    stage(680, 440, 4.2, (-.15, 0, .15), .6); m = mat("m", "#6F87A8", rough=.4, coat=.6); w = mat("w", "#F4F8FC", rough=.4, coat=.5); k = mat("k", INK); t = mat("t", "#FFFFFF", rough=.2, coat=1)
    body([(-1.6, .1, .08), (-1.3, .08, .16), (-.8, .05, .34), (-.1, .03, .5), (.6, .02, .5), (1.1, .06, .36), (1.45, .12, .2), (1.62, .15, .09)], m, .75, None, w)
    fin([(-.3, .42), (-.35, 1.1), (-.1, 1.02), (.45, .45)], m, .1); fin([(-1.45, .1), (-2.0, .85), (-1.75, .2), (-1.95, -.42), (-1.5, .02)], m, .09); fin([(0, 0), (.35, 0), (-.1, -.7), (-.45, -.8)], m, .09, (.35, -.36, -.18), (.6, 0, 0)); fin([(-.95, .3), (-1.05, .5), (-.85, .4)], m, .06)
    eye(1.06, -.26, .2, .09, (.35, -.9, 0)); [curve([[(.5 - j * .1, -.375 + j * .004, .16, .6), (.47 - j * .1, -.385 + j * .004, -.06, .6)]], .018, k, False) for j in range(3)]
    curve([[(.95, -.3, -.12, 1), (1.2, -.22, -.1, 1), (1.42, -.1, -.0, 1)]], .02, k, False); [cyl((1.0 + j * .09, -.29 + j * .042, -.15 + j * .022), .035, .08, t, (math.pi, 0, 0), 0, 12, None, .002) for j in range(4)]; shoot("cr-shark")
def whale():
    stage(720, 480, 4.9, (-.35, 0, .2), .7); m = mat("m", "#2F63C7", rough=.32, coat=.8); w = mat("w", "#DCEBFF", rough=.4, coat=.5); k = mat("k", INK); s_ = mat("s", "#CFF3FF", rough=.1, coat=1, emit="#BFEFFF", power=.4)
    body([(-1.9, .75, .07), (-1.7, .5, .14), (-1.3, .18, .3), (-.7, 0, .62), (0, -.02, .84), (.8, -.02, .86), (1.35, -.06, .66), (1.62, -.1, .36), (1.7, -.12, .15)], m, .9, None, w)
    fin([(.12, 0), (-.1, .75), (-.55, 1.0), (-.6, .55), (-.38, 0), (-.6, -.55), (-.55, -1.0), (-.1, -.75)], m, .1, (-1.88, 0, .8), (math.pi / 2 - .75, .35, 0)); fin([(0, 0), (.4, -.04), (.05, -.55), (-.35, -.6)], m, .1, (.45, -.72, -.35), (.7, 0, 0))
    eye(1.16, -.63, .02, .1, (.35, -.9, .05)); smile(1.32, -.52, -.28, .24, k)
    curve([[(.55, 0, .84, 1), (.55, 0, 1.15, .9), (.3, 0, 1.38, .7), (.1, 0, 1.2, .3)], [(.55, 0, .84, 1), (.57, 0, 1.15, .9), (.82, 0, 1.38, .7), (1.02, 0, 1.2, .3)]], .07, s_, False); shoot("cr-whale")
def pearl():
    stage(460, 420, 2.6, (0, 0, .25), 2.0); o_ = mat("o", "#F39AB8", rough=.4, coat=.6); i_ = mat("i", "#FFE7F0", rough=.25, coat=1); p = mat("p", "#FFFDF6", .15, .12, 1)
    for rx, m, z in ((-.15, o_, 0), (1.15, o_, .12)):
        pts = []; n = 72
        e = empty((0, 0, z), (rx, 0, 0))
        for lay, mm, sc, dz in ((0, m, 1, 0), (1, i_, .93, .045)):
            v = [(0, .0, dz)]; f = []
            for a in range(n + 1): t = math.pi * a / n; r = .98 * sc * (1 + .035 * math.cos(t * 22)); v.append((math.cos(t) * r, (-1 if rx < 0 else 1) * math.sin(t) * r * .95 + .02, dz))
            f = [(0, a, a + 1) if rx > 0 else (0, a + 1, a) for a in range(1, n + 1)]; me = bpy.data.meshes.new("s"); me.from_pydata(v, [], f); o = bpy.data.objects.new("s", me); bpy.context.scene.collection.objects.link(o); o.parent = e; o.data.materials.append(mm); q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = .07
    sphere((0, -.4, .3), .3, p); shoot("fi-pearl")
def gem():
    stage(420, 420, 2.4, (0, 0, 0), .9); m = mat("g", "#18D6A3", 0, .04, 1, emit="#0FB98A", power=.35); n = 8; v = [(math.cos(i / n * TAU) * .55, math.sin(i / n * TAU) * .55, .42) for i in range(n)] + [(math.cos((i + .5) / n * TAU) * .92, math.sin((i + .5) / n * TAU) * .92, .1) for i in range(n)] + [(0, 0, -.9)]
    f = [tuple(range(n))] + [(i, i + n, (i + 1) % n) for i in range(n)] + [(i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)] + [(i + n, 2 * n, (i + 1) % n + n) for i in range(n)]; me = bpy.data.meshes.new("g"); me.from_pydata(v, [], f); o = bpy.data.objects.new("g", me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m); o.rotation_euler = (.1, .18, .2); shoot("fi-gem")
def cup():
    stage(420, 460, 2.7, (0, 0, .05), 1.1); g = gold(.18); prof = [(-.95, .5), (-.88, .52), (-.8, .3), (-.6, .1), (-.35, .1), (-.2, .3), (.1, .56), (.6, .66), (.85, .7), (.86, .62), (.5, .55), (.05, .4)]; n = 64; v = []; f = []
    for z, r in prof: v += [(math.cos(a / n * TAU) * r, math.sin(a / n * TAU) * r, z) for a in range(n)]
    for i in range(len(prof) - 1): f += [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for a in range(n)]
    f.append(tuple((len(prof) - 1) * n + a for a in range(n))); me = bpy.data.meshes.new("c"); me.from_pydata(v, [], f); o = bpy.data.objects.new("c", me); bpy.context.scene.collection.objects.link(o); _done(o, g, True, .012)
    [curve([[(s * .6, 0, .68, 1), (s * 1.05, 0, .66, 1), (s * 1.05, 0, .2, 1), (s * .5, 0, .06, 1)]], .055, g, False) for s in (-1, 1)]; sphere((0, -.63, .42), (.13, .06, .13), mat("r", "#E0245E", 0, .05, 1, emit="#E0245E", power=.3), 32); shoot("fi-cup")
def bottle():
    stage(460, 380, 2.8, (0, 0, 0), .8); g = mat("g", "#3FAE7A", 0, .06, 1, trans=.75); e = empty((0, 0, 0), (0, math.radians(72), 0)); pr = mat("p", "#F6E3B4", rough=.8); ck = mat("c", "#B07A45", rough=.9, bump=.5)
    cyl((0, 0, -.25), .42, 1.1, g, bevel=.1, parent=e); cyl((0, 0, .47), .42, .36, g, bevel=0, parent=e, r2=.17); cyl((0, 0, .82), .17, .42, g, bevel=.03, parent=e); cyl((0, 0, 1.08), .14, .2, ck, bevel=.02, parent=e); cyl((0, 0, -.2), .2, .8, pr, bevel=.02, parent=e); torus((0, 0, -.2), .205, .03, mat("rb", "#D23B3B"), parent=e); shoot("fi-bottle")
ALL = ["coral", "clown", "crab", "turtle", "octo", "dolphin", "shark", "whale", "pearl", "gem", "cup", "bottle"]
if __name__ == "__main__":
    for n in (sys.argv[1:] or ALL): globals()[n]()

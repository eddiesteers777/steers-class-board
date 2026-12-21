"""The class treasure chest (closed, a crack open, wide open), the crack moment's vault, the shield and the podium."""
import sys; from lib import *; from lib import _done
from subs import SK, paint
GEMS = [("#FF3B5C", .13), ("#38B6FF", .12), ("#3EDC81", .11), ("#C77DFF", .12), ("#FF3B5C", .1), ("#38B6FF", .1), ("#FFFFFF", .1)]
def wood(c="#8A4B1C"):
    m = mat("wood", c, 0, 0.5, 0.25); n = m.node_tree; p = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexCoord"); mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.7, 7, 7)
    z = n.nodes.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 3; z.inputs["Detail"].default_value = 8; z.inputs["Distortion"].default_value = 1.2; r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = rgb("#5B2D10"); r.color_ramp.elements[1].position = .7; r.color_ramp.elements[1].color = rgb("#B4692C")
    L = n.links.new; L(t.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], z.inputs["Vector"]); L(z.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs["Base Color"]); b = n.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .35; b.inputs["Distance"].default_value = .03; L(z.outputs[0], b.inputs["Height"]); L(b.outputs[0], p.inputs["Normal"]); return m
def chest(name, ang):
    reset(720, 640, 110); studio(.7, "#FFF1D2", "#4B3A2A"); area((-4, -5, 6), (0, 0, .6), 620, 2.5, "#FFF3DE"); area((4, -2, 3), (0, 0, .6), 200, 2, "#8FD0FF"); area((0, 5, 4), (0, 0, 1), 420, 3, "#BFE6FF")
    w = wood(); g = gold(.24); W, D, H = 2.3, 1.35, .92; inner = mat("in", "#2A1408", 0, .8)
    root = empty(rot=(0, 0, math.radians(-16)))
    for i in range(4): z = .12 + i * H / 4; [box((0, y, z), (W, .1, H / 4 - .012), w, bevel=.02, parent=root) for y in (-D / 2, D / 2)]; [box((x, 0, z), (.1, D, H / 4 - .012), w, bevel=.02, parent=root) for x in (-W / 2, W / 2)]
    box((0, 0, .06), (W, D, .1), inner, parent=root)
    y = -D / 2 - .06
    for z in (.05, H - .02): box((0, 0, z), (W + .2, D + .2, .13) if z < .5 else (W + .2, .16, .13), g, bevel=.03, parent=root) if z < .5 else [box((0, s * (D / 2 + .02), z), (W + .2, .16, .13), g, bevel=.03, parent=root) for s in (-1, 1)] + [box((s * (W / 2 + .02), 0, z), (.16, D + .2, .13), g, bevel=.03, parent=root) for s in (-1, 1)]
    for x in (-W / 2, -.62, .62, W / 2): box((x, y, H / 2), (.17, .07, H), g, bevel=.025, parent=root); [sphere((x, y - .04, z), .035, g, 16, root) for z in (.24, .46, .68)]
    for s in (-1, 1): torus((s * (W / 2 + .1), 0, .5), .2, .045, g, (0, math.pi / 2, 0), root)
    # the lid: planks bent over a half barrel, hinged at the back
    hinge = empty((0, D / 2, H + .05)); hinge.parent = root; hinge.rotation_euler = (math.radians(-ang), 0, 0); R = D / 2; n = 9
    for i in range(n): a = math.pi * (i + .5) / n; box((0, -R + math.cos(a) * R, math.sin(a) * R * .78), (W, .1, math.pi * R / n * .93), w, (a - math.pi / 2 + math.pi / 2, 0, 0), .02, hinge)
    for x in (-W / 2, -.62, .62, W / 2):
        curve([[(x + dx, -R + math.cos(a) * (R + .06), math.sin(a) * (R * .78 + .06), 1) for a in [math.pi * k / 14 for k in range(15)]] for dx in (-.045, 0, .045)], .05, g, False, hinge)
    for s in (-1, 1):
        o = prism([(math.cos(math.pi * k / 20) * (R - .02), math.sin(math.pi * k / 20) * (R * .78 - .02)) for k in range(21)], .1, w, bevel=.01, parent=hinge); o.rotation_euler = (0, 0, math.pi / 2); o.location = (s * W / 2, -R, 0)
    box((0, -R, .02), (W + .2, D + .2, .1), g, bevel=.03, parent=hinge) if ang < 1 else [box((0, -R + s * R, .02), (W + .2, .16, .1), g, bevel=.03, parent=hinge) for s in (-1, 1)]
    lock = empty((0, -2 * R - .1, -.05)); lock.parent = hinge if ang else root
    if not ang: lock.location = (0, y - .05, H)
    box((0, 0, 0), (.42, .12, .46), g, bevel=.06, parent=lock); torus((0, -.06, 0), .11, .03, steel("#E8EEF8"), (math.pi / 2, 0, 0), lock); cyl((0, -.06, .02), .05, .04, mat("k", "#120A04"), (math.pi / 2, 0, 0), 0, 24, lock); box((0, -.06, -.06), (.04, .04, .12), mat("k", "#120A04"), bevel=0, parent=lock)
    if ang:
        before = set(bpy.data.objects); heap((0, 0, H - (.18 if ang > 40 else .28)), W / 2 - .12, D / 2 - .1, .52 if ang > 40 else .3, 420, g, GEMS if ang > 40 else GEMS[:3], 4, 1.05)
        for o in set(bpy.data.objects) - before: o.parent = root
        point((0, 0, 2.0), 55 if ang > 40 else 10, "#FFC04A", .3); point((0, -.35, 1.12), 9, "#FFD27A", .1).parent = root
    camera((0, -10, 4.3), (0, 0, 1.02), 3.75); shoot(name)
def chests(): chest("chest-closed", 0); chest("chest-ajar", 20); chest("chest-open", 98)

def vlights(): studio(.6, "#E6EEFF", "#223056"); area((-4, -6, 5), (0, 0, 0), 620, 2.4, "#FFF6E8"); area((5, -4, 0), (0, 0, 0), 170, 2, "#7FB4FF"); area((0, -5, -4), (0, 0, 0), 60, 3, "#6E8CD0")
def cam_v(): camera((0, -12, 0), (0, 0, 0), 2.6)
R = (math.pi / 2, 0, 0)
def vault_in():
    """The wall plate and the lit room behind the door (the door itself is another picture, so the page can swing it)."""
    reset(900, 900, 130); vlights(); s = steel("#7F8DAA", .34); d = steel("#4A5878", .4); g = gold(.22)
    N = 160; sq = lambda a, q: (q * math.copysign(abs(math.cos(a)) ** .2, math.cos(a)), q * math.copysign(abs(math.sin(a)) ** .2, math.sin(a)))   # a square with soft corners, as a ring round the hole
    rows = [[(math.cos(a) * 1.0, .3, math.sin(a) * 1.0) for a in [TAU * i / N for i in range(N)]], [(math.cos(a) * 1.0, 0, math.sin(a) * 1.0) for a in [TAU * i / N for i in range(N)]]] + [[(x, y, z) for x, z in [sq(TAU * i / N, q) for i in range(N)]] for y, q in ((0, 1.17), (.03, 1.225), (.09, 1.25), (.3, 1.25))]
    me = bpy.data.meshes.new("pl"); me.from_pydata([p for w in rows for p in w], [], [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(5) for i in range(N)]); pl = bpy.data.objects.new("pl", me); bpy.context.scene.collection.objects.link(pl); me.materials.append(s)
    for i, p in enumerate(me.polygons): p.use_smooth = i >= 2 * N
    torus((0, 0, 0), 1.03, .05, d, R); torus((0, .03, 0), 1.0, .03, mat("rim", "#F2B33D", 1, .25), R)
    for x in (-1, 1):
        for z in (-1, 1): cyl((x * 1.07, -.02, z * 1.07), .075, .06, steel("#D5DEEE", .2), R, .02, 6); torus((x * 1.07, -.01, z * 1.07), .1, .014, d, R)
    # a round room: dark ribbed wall, shelves of bars, a heap of coins, jewels
    wall = mat("wall", "#6A4A22", .3, .55, emit="#7A4A12", power=.35); bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=1.9, end_fill_type="NOTHING", location=(0, 1.1, 0), rotation=R); _done(ob(), wall)
    cyl((0, 2.05, 0), 1.0, .04, wall, R, 0, 96)
    for y in (.5, .9, 1.3, 1.7): torus((0, y, 0), .985, .025, steel("#5E6E96", .35), R)
    for z, n in ((.12, 6), (-.3, 7)):
        box((0, 1.25, z), (1.9, .7, .04), steel("#8593B5", .3), bevel=.01)
        rnd = random.Random(int(z * 100))
        for row in range(2):
            for i in range(n - row): x = (i - (n - 1 - row) / 2) * .26; b = prism([(-.115, 0), (.115, 0), (.085, .11), (-.085, .11)], .42, g, (x, 1.12, z + .025 + row * .115), (0, 0, rnd.uniform(-.06, .06)), .012)
    heap((0, .85, -.86), .66, .5, .42, 620, g, [(c, s * .62) for c, s in GEMS + GEMS], 7, .78); box((0, 1, -.93), (1.2, 1.7, .1), steel("#5E6E96", .35), bevel=.01)
    point((0, .45, .75), 26, "#FFD894", .15); point((0, .5, -.15), 7, "#FFC04A", .2); area((0, -3, .8), (0, 1, -.4), 16, .8, "#FFE7B8"); cam_v(); shoot("vault-in")
def door(k):
    c, r = SK[k]; reset(720, 720, 100); vlights(); hull = paint(k, c); trim = mat("trim", r, .9, .24, .5); s = steel("#C9D3E6", .22)
    cyl((0, .1, 0), 1.0, .3, steel("#8E9BB5", .3), R, .03, 128); torus((0, -.06, 0), .93, .07, trim, R)
    a = cyl((0, -.05, 0), .86, .1, hull, R, .03, 128); torus((0, -.1, 0), .62, .03, trim, R); cyl((0, -.1, 0), .5, .08, hull, R, .03, 96); torus((0, -.13, 0), .47, .022, s, R)
    for i in range(16): t = i * TAU / 16; sphere((math.cos(t) * .93, -.12, math.sin(t) * .93), .03, s, 20)
    for i in range(8):
        t = i * TAU / 8 + TAU / 16; e = empty((0, 0, 0), (0, t, 0)); cyl((0, -.13, .74), .05, .2, s, (0, 0, 0), .015, 32, e); [box((0, -.12, z), (.16, .06, .05), trim, bevel=.015, parent=e) for z in (.67, .81)]
    cam_v(); shoot("door-" + k)
def door_back():
    reset(720, 720, 90); vlights(); s = steel("#8D9AB6", .3); l = steel("#D3DCEC", .2); d = steel("#46537A", .4)
    cyl((0, .1, 0), 1.0, .3, s, R, .04, 128); torus((0, -.05, 0), .9, .04, d, R); cyl((0, -.05, 0), .74, .06, d, R, .02, 96); cyl((0, -.12, 0), .26, .16, l, R, .03, 48); torus((0, -.2, 0), .16, .03, gold(), R)
    for i in range(8): e = empty((0, 0, 0), (0, i * TAU / 8, 0)); cyl((0, -.12, .56), .045, .74, l, (0, 0, 0), .015, 32, e); box((0, -.11, .74), (.2, .1, .1), s, bevel=.02, parent=e)
    cam_v(); shoot("door-back")
def wheel():
    reset(480, 480, 90); vlights(); s = steel("#DCE4F2", .16); g = gold(.2)
    torus((0, 0, 0), .78, .075, s, R)
    for i in range(6): e = empty((0, 0, 0), (0, i * TAU / 6, 0)); cyl((0, 0, .55), .055, .98, s, (0, 0, 0), .02, 32, e); cyl((0, 0, 1.03), .085, .26, g, (0, 0, 0), .05, 32, e)
    cyl((0, -.05, 0), .27, .24, s, R, .05, 64); cyl((0, -.18, 0), .17, .06, g, R, .02, 48); sphere((0, -.2, 0), (.1, .06, .1), g, 32); camera((0, -12, 0), (0, 0, 0), 2.5); shoot("wheel")
def shield():
    reset(560, 640, 100); vlights(); g = gold(.2); pts = [(0, 1.15), (.5, 1.0), (.98, .92), (.98, .1), (.86, -.45), (.5, -.95), (0, -1.28)]; full = pts + [(-x, z) for x, z in pts[-2:0:-1]]
    k = lambda f: [(x * f, z * f) for x, z in full]
    prism(full, .24, g, bevel=.1); prism(k(.84), .3, mat("bl", "#1F6BE0", .3, .22, 1), (0, -.03, 0), bevel=.06); prism([(x * .84, z * .84) for x, z in [(0, 1.15)] + [(-x, z) for x, z in pts[1:-1]] + [(0, -1.28)]], .32, mat("bl2", "#5FB0FF", .3, .22, 1), (0, -.035, 0), bevel=.04)
    torus((0, -.24, .5), .13, .05, g, R); box((0, -.24, -.05), (.13, .12, .95), g, bevel=.04); box((0, -.24, .2), (.62, .12, .12), g, bevel=.04)
    curve([[(math.sin(a) * .52, -.24, -.08 - math.cos(a) * .48, 1) for a in [math.radians(x) for x in range(-75, 76, 10)]]], .07, g, False); camera((0, -12, 1), (0, 0, -.05), 2.72); shoot("shield")
def bolt(): reset(96, 192, 60); vlights(); s = steel("#D3DCEC", .2); cyl((0, 0, 0), .4, 1.6, s, (0, 0, 0), .12, 48); camera((0, -12, 0), (0, 0, 0), 1.8); shoot("bolt")
def podium():
    """Three steps for Game over. The page writes on the fronts, so those stay plain."""
    s = reset(1500, 760, 120); studio(.55, "#DCE9FF", "#16285A"); area((-6, -8, 9), (0, 0, 1), 1500, 3, "#FFF3DE"); area((7, -4, 5), (0, 0, 1), 420, 3, "#7FB4FF"); area((0, 6, 6), (0, 0, 1), 600, 4, "#A8CBFF")
    navy = mat("navy", "#123A8C", .35, .3, 1.0); X = 2.62
    for x, h, c, top in ((0, 2.3, "#F5B02E", "#FFD46B"), (-X, 1.8, "#C3CEDF", "#E6EDF8"), (X, 1.45, "#C9793A", "#F0A566")):
        m = mat("t", c, 1, .22, bump=.05, bscale=10); box((x, 0, h / 2), (2.42, 1.9, h), navy, bevel=.09); box((x, 0, h), (2.58, 2.06, .16), m, bevel=.06); box((x, 0, .07), (2.58, 2.06, .14), m, bevel=.05)
        cyl((x, 0, h + .09), .8, .05, mat("tp", top, .6, .25, 1), bevel=.02, seg=96); torus((x, 0, h + .11), .8, .03, m)
        for s_ in (-1, 1): box((x + s_ * 1.17, -.93, h / 2), (.09, .08, h - .2), m, bevel=.03)
    g = gold(.22); heap((-3.88, -1.3, 0), .44, .32, .42, 150, g, [(c, s * .7) for c, s in GEMS[:4]], 3, 1); heap((3.86, -1.3, 0), .46, .34, .46, 160, g, [(c, s * .7) for c, s in GEMS[2:6]], 9, 1)
    camera((0, -16, 3.2), (0, 0, 1.18), 8.75); shoot("podium")
if __name__ == "__main__":
    W = sys.argv[1:] or ["chests", "vault_in", "door_back", "wheel", "shield", "bolt", "podium"] + list(SK)
    for w in W: door(w) if w in SK else globals()[w]()

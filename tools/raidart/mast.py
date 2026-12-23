"""Crow's Nest (js/mastPlay.js): every block, deck, wall and thing on the climb, from the same ship as Kraken's (modes/boss.py).
One block is one unit; a block's top is at z = 0, so the page knows where feet go. python mast.py [name ...]; then mastpack.py."""
import sys, json
from lib import *
from mathutils import noise
PX, EL = 96, math.radians(11)
R = random.Random(4)

def grain(name, color, scale=1.0, var=.2, rough=.6, coat=.15, bump=.3, axis=0):
    """Wood: noise pulled long along the plank, and every plank a shade of its own."""
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; p = n.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = rough; p.inputs["Coat Weight"].default_value = coat; N, L = n.nodes.new, n.links.new
    t = N("ShaderNodeTexCoord"); i = N("ShaderNodeObjectInfo"); mp = N("ShaderNodeMapping"); s = [9 * scale] * 3; s[axis] = 1.1 * scale; mp.inputs["Scale"].default_value = s; z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 1.6; z.inputs["Detail"].default_value = 7; z.inputs["Distortion"].default_value = .7
    ad = N("ShaderNodeVectorMath"); ad.operation = "ADD"; cm = N("ShaderNodeVectorMath"); cm.operation = "SCALE"; cm.inputs[0].default_value = (13, 7, 5); L(i.outputs["Random"], cm.inputs["Scale"]); L(t.outputs["Object"], ad.inputs[0]); L(cm.outputs[0], ad.inputs[1]); L(ad.outputs[0], mp.inputs[0]); L(mp.outputs[0], z.inputs["Vector"])
    c = N("ShaderNodeValToRGB"); c.color_ramp.elements[0].position = .3; c.color_ramp.elements[1].position = .68; b = rgb(color); c.color_ramp.elements[0].color = tuple(v * .5 for v in b[:3]) + (1,); c.color_ramp.elements[1].color = tuple(min(1, v * 1.22) for v in b[:3]) + (1,); L(z.outputs[0], c.inputs[0])
    h = N("ShaderNodeHueSaturation"); k = N("ShaderNodeMapRange"); k.inputs[3].default_value = 1 - var; k.inputs[4].default_value = 1 + var; L(i.outputs["Random"], k.inputs[0]); L(k.outputs[0], h.inputs["Value"]); L(c.outputs[0], h.inputs["Color"]); L(h.outputs[0], p.inputs["Base Color"])
    bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .05; L(z.outputs[0], bp.inputs["Height"]); L(bp.outputs[0], p.inputs["Normal"]); return m

def scene(w, up, down, samples=60, warm=1.0, cool=1.0, exp=.1, flat=False, bg=None):
    s = reset(round(w * PX), round((up + down) * PX), samples, bg is None, exp); studio(.7, "#DDEBFF", "#3A4C7A"); k = (w * .5 + 2) ** 2 / 9
    if flat:   # the same light everywhere, so a stretch meets the next one
        for d, e, c in (((.45, .8, -.75), 3.2, "#FFF1DA"), ((-.8, .5, -.2), 1.0, "#FFB36B")): l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.angle = .15; l.color = rgb(c)[:3]; q = bpy.data.objects.new("s", l); s.collection.objects.link(q); q.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
    else: area((-w * .4 - 2, -6, 7), (0, 0, 0), 620 * k, 3, "#FFF1DA"); area((w * .5 + 3, -4, 2), (0, 0, 0), 260 * k * warm, 3, "#FFB36B"); area((0, 5, 5), (0, 0, 0), 420 * k * cool, 4, "#7FD0FF")
    zc = (up - down) / 2 / math.cos(EL); camera((0, -30 * math.cos(EL), zc + 30 * math.sin(EL)), (0, 0, zc), ortho=max(w, up + down)); META[NAME] = [w, up, down]; return s
def M():
    g = lambda k, f: MM.setdefault(k, f())   # one of each a scene
    class O: pass
    o = O(); o.wd = grain("wd", "#B9773F"); o.dk = grain("dk", "#75451F", rough=.7); o.pale = grain("pale", "#C9A272", rough=.8, var=.12); o.crate = grain("cr", "#C98B4B", var=.12); o.old = grain("old", "#9A8468", rough=.9, var=.25, coat=0, bump=.6)
    o.rope = mat("rope", "#D9B577", rough=.9, bump=.9, bscale=40); o.gold = gold(.25); o.iron = mat("bl", "#3A4256", .85, .38, bump=.12, bscale=18); o.cloth = mat("cl", "#FFF6E3", rough=.85, bump=.12, bscale=10); o.navy = mat("nv", "#173F9A", rough=.5, coat=.4, bump=.06); o.red = mat("rd", "#D9483B", rough=.5, coat=.3)
    o.glow = mat("gl", "#FFD98A", emit="#FFC65A", power=3.2); o.moss = mat("ms", "#3F8F5C", rough=.95, bump=.8, bscale=14, var=.25); return o
def wrap(x, y, z, r, m, n=4, axis="z"):
    for i in range(n): torus((x, y, z - i * .07) if axis == "z" else (x + i * .07, y, z), r, .042, m, (0, 0, 0) if axis == "z" else (0, math.pi / 2, 0))
def lantern(x, y, z, o, k=1.0):
    cyl((x, y, z + .28 * k), .016 * k, .3 * k, o.iron, seg=12); cyl((x, y, z + .13 * k), .1 * k, .06 * k, o.gold, r2=.03 * k, seg=24); cyl((x, y, z), .085 * k, .2 * k, o.glow, seg=24); cyl((x, y, z - .12 * k), .1 * k, .04 * k, o.gold, seg=24); [cyl((x + math.cos(a) * .09 * k, y + math.sin(a) * .09 * k, z), .01 * k, .22 * k, o.gold, seg=8) for a in (0.4, 1.9, 3.5, 5)]

# ---------- the blocks a climber lands on ----------
def dock(w):
    scene(w + 1, .5, 1.5); o = M(); n = round(w / .5)
    for i in range(n): box((-w / 2 + (i + .5) * w / n, R.uniform(-.03, .03), -.07), (w / n - .035, 1.25, .14), o.wd, (0, R.uniform(-.012, .012), 0), .025)
    for y in (-.42, .42): box((0, y, -.24), (w - .25, .16, .2), o.dk, bevel=.03)
    for x in (-w / 2 + .32, w / 2 - .32): cyl((x, -.5, -.42), .15, 1.1, o.dk, bevel=.04, seg=24); wrap(x, -.5, -.42, .16, o.rope); sphere((x, -.5, .13), (.15, .15, .07), o.gold, 24); cyl((x, -.5, -1.02), .13, .16, o.moss, bevel=.04, seg=20)
    for x in [-w / 2 + (i + .5) * w / n for i in range(n)]: sphere((x, -.52, .005), .022, o.iron, 10)
    lantern(0, -.55, -.72, o, 1.15); curve([[(-w / 2 + .32, -.62, -.5, 1), (-w / 4, -.66, -.78, 1), (0, -.62, -.45, 1), (w / 4, -.66, -.78, 1), (w / 2 - .32, -.62, -.5, 1)]], .035, o.rope, False)
def crates(w):
    scene(w + 1, .5, 1.5); o = M()
    for i in range(w):
        x = -w / 2 + .5 + i; box((x, 0, -.5), (.94, .94, .94), o.crate, bevel=.02)
        for z in (-.07, -.93): box((x, -.48, z), (.99, .07, .13), o.dk, bevel=.02)
        for sx in (-1, 1): box((x + sx * .43, -.485, -.5), (.13, .07, .8), o.dk, bevel=.02)
        box((x, -.475, -.5), (1.0, .045, .11), o.dk, (0, math.radians(43 if i % 2 else -43), 0), .015); [sphere((x + a * .43, -.53, b), .025, o.gold, 10) for a in (-1, 1) for b in (-.07, -.93)]
        for y in (-.42, .42): box((x, y, -.02), (.99, .13, .07), o.dk, bevel=.02)
def beam(w):
    scene(w + 1, .5, 1.5); o = M(); box((0, .2, -.13), (w, .75, .26), o.dk, bevel=.05); box((0, -.36, -.13), (w, .34, .26), o.wd, bevel=.05)
    for x in (-w / 2 + .22, w / 2 - .22): box((x, -.05, -.13), (.2, 1.14, .32), o.iron, bevel=.03); [sphere((x, -.63, z), .035, o.gold, 12) for z in (-.05, -.22)]; prism([(-.09, 0), (.09, 0), (.09, -.75), (-.09, -.45)], .12, o.dk, (x, -.2, -.26), bevel=.02)
    lantern(0, -.45, -.68, o, 1.25)
def cracked(w):
    scene(w + 1, .5, 1.5); o = M(); k = mat("k", "#1A0F0A", rough=1); n = round(w / .5)
    for i in range(n): L_ = R.uniform(.9, 1.25); box((-w / 2 + (i + .5) * w / n, R.uniform(-.1, .1), -.05 + R.uniform(-.02, .02)), (w / n - .06, L_, .1), o.old, (R.uniform(-.04, .04), R.uniform(-.07, .07), R.uniform(-.05, .05)), .015)
    box((0, .1, -.16), (w - .4, .12, .1), o.old, (0, .02, 0), .02)
    for i in range(int(w * 2)): x = R.uniform(-w / 2 + .2, w / 2 - .2); curve([[(x, -.3, .012, 1), (x + R.uniform(-.1, .1), -.45, .012, .8), (x + R.uniform(-.1, .1), -.62, -.04, .5)]], .018, k, False)
    for x in (-w / 2 + .25, w / 2 - .25): curve([[(x, -.2, .02, 1), (x, -.6, -.1, 1), (x + .1, -.35, -.3, 1)]], .035, o.rope, False)
    [box((R.uniform(-w / 2 + .3, w / 2 - .3), -.5, -.25 - R.random() * .25), (.05, .04, .22), o.old, (0, R.uniform(-.5, .5), 0), .01) for _ in range(w * 2)]
def yard(w):
    scene(w + 1, .5, 1.5); o = M(); box((0, 0, -.045), (w, .8, .09), o.wd, bevel=.03); cyl((0, 0, -.22), .17, w + .2, o.dk, (0, math.pi / 2, 0), .04, 32); [sphere((sx * (w / 2 + .12), 0, -.22), (.12, .2, .2), o.gold, 24) for sx in (-1, 1)]
    n = round(w * 1.4)
    for i in range(n): x = -w / 2 + (i + .5) * w / n; sphere((x, -.12, -.5), (w / n * .62, .3, .24 + .05 * (i % 2)), o.cloth, 40); (i and torus((x - w / n / 2, -.1, -.45), .24, .03, o.rope, (0, math.pi / 2, 0), scale=(1, 1.2, 1)))
    [curve([[(x, -.35, -.62, 1), (x + .04, -.4, -.85, .8), (x - .03, -.4, -1.05, .5)]], .03, o.rope, False) for x in (-w / 4, w / 4)]
def canvas(w):
    scene(w + 1, .5, 1.5); o = M(); n = 10 * w; v = []; f = []; me = bpy.data.meshes.new("s"); 
    for i in range(n + 1):
        for j in range(7): x = -w / 2 + .1 + (w - .2) * i / n; v.append((x, -.55 + j * 1.1 / 6, -.1 * (1 - (2 * i / n - 1) ** 2)))
    for i in range(n):
        for j in range(6): f.append((i * 7 + j, i * 7 + 7 + j, i * 7 + 8 + j, i * 7 + 1 + j))
    me.from_pydata(v, [], f); q = bpy.data.objects.new("s", me); bpy.context.scene.collection.objects.link(q); red = mat("r2", "#E4573D", rough=.6, coat=.2); q.data.materials.append(o.cloth); q.data.materials.append(red)
    for i, p in enumerate(q.data.polygons): p.use_smooth = True; p.material_index = ((i // 6) // 5) % 2
    a = q.modifiers.new("s", "SOLIDIFY"); a.thickness = .07
    for y in (-.6, .6): cyl((0, y, -.03), .075, w, o.navy, (0, math.pi / 2, 0), .02, 24)
    for x in (-w / 2, w / 2): cyl((x, 0, -.03), .085, 1.3, o.navy, (math.pi / 2, 0, 0), .02, 24); [sphere((x, y, -.03), .12, o.gold, 24) for y in (-.62, .62)]
    for x in (-w / 2 + .1, w / 2 - .1): curve([[(x + .14 * math.cos(t * 1.1), -.35 + .14 * math.sin(t * 1.1), -.15 - t * .032, 1) for t in range(24)]], .03, o.gold, False); cyl((x, -.35, -.95), .2, .1, o.navy, bevel=.03, seg=24)
def net(w):
    scene(w + 1, .5, 1.5); o = M(); [cyl((0, y, -.09), .09, w, o.wd, (0, math.pi / 2, 0), .02, 24) for y in (-.52, .52)]; n = round(w / .28)
    for i in range(n + 1): x = -w / 2 + .06 + (w - .12) * i / n; curve([[(x, -.52, -.03, 1), (x, 0, -.07, 1), (x, .52, -.03, 1)]], .036, o.rope, False)
    for y in (-.26, 0, .26): curve([[(-w / 2, y, -.05, 1), (0, y, -.09, 1), (w / 2, y, -.05, 1)]], .036, o.rope, False)
    for x in (-w / 2 + .1, w / 2 - .1): wrap(x - .1, -.52, -.09, .1, o.rope, 4, "x"); cyl((x, -.56, -.45), .17, .1, o.gold, (math.pi / 2, 0, 0), .02, 32); torus((x, -.56, -.45), .17, .05, o.dk, (math.pi / 2, 0, 0)); curve([[(x, -.56, -.15, 1), (x, -.6, -.3, 1)]], .03, o.rope, False); curve([[(x + .15, -.6, -.45, 1), (x + .15, -.6, -.9, 1), (x + .1, -.6, -1.2, .8)]], .025, o.rope, False)
def boom(w):
    scene(w + 1, .5, 1.5); o = M(); box((0, 0, -.05), (w, .9, .1), o.wd, bevel=.03); cyl((0, 0, -.28), .2, w - .1, o.navy, (0, math.pi / 2, 0), .03, 40)
    for x in (-w / 2 + .1, 0, w / 2 - .1): cyl((x, 0, -.28), .23, .16, o.gold, (0, math.pi / 2, 0), .03, 40)
    for x in (-w / 2 + .1, w / 2 - .1): torus((x, -.3, -.6), .13, .04, o.iron, (math.pi / 2, 0, 0))
    prism([(-.28, .1), (.28, .1), (.28, -.1), (-.28, -.1)], .05, o.gold, (0, -.62, -.05), bevel=.02); [prism([(sx * .06, .055), (sx * .2, 0), (sx * .06, -.055)], .03, o.navy, (0, -.66, -.05), bevel=.004) for sx in (-1, 1)]
def plate_(w):
    scene(w + 1, .5, 1.5, cool=1.8); o = M(); st = mat("st", "#6E86AE", .75, .33, bump=.2, bscale=9, var=.18); br = mat("br", "#C98A3C", .95, .3, bump=.1)
    box((0, 0, -.1), (w, 1.15, .2), st, bevel=.05); box((0, -.58, -.1), (w + .04, .07, .27), br, bevel=.03); n = round(w / .34)
    for i in range(n): x = -w / 2 + (i + .5) * w / n; sphere((x, -.63, -.1), .04, br, 14); [box((x + a, y, .005), (.17, .035, .02), st, (0, 0, .7 if (i + j) % 2 else -.7), .005) for j, (a, y) in enumerate(((0, -.3), (0, .05), (0, .35)))]
    for sx in (-1, 1): prism([(0, 0), (sx * -.75, 0), (0, -.75)], .1, st, (sx * (w / 2 - .06), -.2, -.2), bevel=.03); cyl((sx * (w / 2 - .2), -.3, -.36), .05, .12, br, (math.pi / 2, 0, 0), seg=16)
    [cyl((x, -.5, -.32), .035, .3, mat("ice", "#BFE6FF", rough=.08, coat=1, trans=.6), (math.pi, 0, 0), 0, 12, None, .004) for x in (-w * .22, w * .1, w * .28)]
def star_(w, on=False):
    scene(w + 1, .5, 1.5, cool=1.6); o = M(); c = "#5B7BFF" if not on else "#FFD76A"; g = mat("gs", c, rough=.08, coat=1, emit=c, power=.55 if not on else 1.5); d = mat("dg", "#1B2F7E" if not on else "#C98A1C", rough=.15, coat=1, emit="#1B2F7E" if not on else "#C98A1C", power=.35)
    box((0, 0, -.13), (w, 1.05, .26), g, bevel=.1); box((0, 0, -.33), (w - .35, .8, .2), d, bevel=.08); [cyl((0, y, -.13), .035, w - .16, o.gold, (0, math.pi / 2, 0), 0, 12) for y in (-.54,)]
    pts = [(math.sin(i * math.pi / 5) * (.17 if i % 2 else .38), math.cos(i * math.pi / 5) * (.17 if i % 2 else .38)) for i in range(10)]; s = mat("sw", "#FFF6CF", rough=.2, coat=1, emit="#FFE9A0", power=1.3)
    for x in ([-w / 2 + .6, 0, w / 2 - .6] if w > 2 else [0]): prism([(a * .62, b * .62) for a, b in pts], .08, s, (x, -.56, -.17), bevel=.015)
    for i in range(w * 2): x = -w / 2 + .3 + i * .5; cyl((x, -.2, -.6), .11, .5 + .25 * ((i * 7) % 3), g, (math.pi, 0, 0), .0, 6, None, .01)

# ---------- decks, walls, and the ship round the climber ----------
def deck():
    """A stretch of deck, 6 blocks, that meets itself at both ends."""
    scene(6, .5, 1.5, flat=True); o = M()
    for j in range(5):
        y = -.62 + j * .34
        for i in range(-2, 3): x = i * 3 + (j % 2) * 1.5; box((x, y, -.06), (2.97, .32, .12), o.wd, bevel=.015)
    box((0, -.72, -.32), (14, .22, .5), o.dk, bevel=.04); box((0, -.84, -.32), (14, .06, .09), o.gold, bevel=.02); box((0, -.6, -.78), (14, .3, .34), o.wd, bevel=.05)
    for x in (-6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6): box((x, -.82, -.55), (.24, .12, .85), o.dk, bevel=.04); sphere((x, -.9, -.32), (.09, .05, .09), o.gold, 20)
def wall(name, planks, ribs, lit):
    """What stands behind the climb: 10 blocks across, 12.5 up, meeting itself on every side."""
    scene(10, 6.25, 6.25, 44, exp=-.1, bg=1, flat=True); o = M(); box((0, .6, 0), (30, .5, 30), mat("bk", "#1A0D06", rough=1), bevel=0); r2 = random.Random(9); b = grain("wp", planks, var=.16, rough=.75, scale=.6); d = grain("wr", ribs, rough=.8, scale=.6)
    for j in range(-11, 12):
        z = j * .625 / math.cos(EL)
        for i in range(-2, 3): x = i * 5 + ((j * 3) % 8) * .625; box((x, 0, z), (4.97, .3, .605), b, bevel=.035); [sphere((x + a, -.16, z + c), .03, o.iron, 8) for a in (-2.36, 2.36) for c in (-.14, .14)]
    return o, d
def inside():
    o, d = wall("inside", "#7A4A26", "#5A3218", 1)
    for x in (-5, 0, 5): box((x, -.45, 0), (.62, .7, 15), d, bevel=.1)
    for z in (0, 6.25 / math.cos(EL) * 1, -6.25 / math.cos(EL)): box((0, -.3, z), (22, .45, .5), d, bevel=.08)
    [setattr(point((x, -1.8, 1.2 + z), 150, "#FFB65C", .4), "visible_glossy", False) for x in (-7.5, -2.5, 2.5, 7.5) for z in (0, 12.5 / math.cos(EL), -12.5 / math.cos(EL))]
def hull():
    o, d = wall("hull", "#A8652F", "#6B3F1E", 0); nv = mat("nv2", "#173F9A", rough=.5, coat=.5, bump=.1); r = mat("pg", "#8FE0FF", rough=.05, coat=1, emit="#FFC65A", power=1.1)
    zz = 6.25 / math.cos(EL)
    for z in (-zz, zz): box((0, -.25, z), (22, .4, 1.0), nv, bevel=.08); [box((0, -.4, z + a), (22, .22, .16), o.gold, bevel=.04) for a in (-.55, .55)]
    for z in (0,): box((0, -.22, z - 2.6), (22, .35, .42), d, bevel=.08)
    for x in (-7.5, -2.5, 2.5, 7.5): torus((x, -.24, .6), .72, .16, o.gold, (math.pi / 2, 0, 0)); cyl((x, -.1, .6), .7, .2, r, (math.pi / 2, 0, 0), .02); [sphere((x + .72 * math.cos(a), -.42, .6 + .72 * math.sin(a)), .06, o.dk, 12) for a in [i * TAU / 8 for i in range(8)]]; [box((x, -.3, .6), (.06 if q else 1.4, .06, 1.4 if q else .06), o.gold, bevel=.02) for q in (0, 1)]
def mast():
    """The mast, 3 blocks across and 12.5 up; meets itself."""
    scene(3, 6.25, 6.25, 50, flat=True); o = M(); cyl((0, 0, 0), .62, 16, grain("mz", "#8A5227", axis=2, scale=.7), bevel=0, seg=64)
    for z in (-6.25 / math.cos(EL), 0, 6.25 / math.cos(EL)): cyl((0, 0, z), .74, .5, o.iron, bevel=.05); [torus((0, 0, z + a), .74, .05, o.gold) for a in (-.27, .27)]; 
    for z in (-3.4, 2.9): [torus((0, 0, z + i * .11), .66, .06, o.rope) for i in range(7)]
def shroud():
    """A rope ladder up to the mast, 5 blocks across and 12.5 up; meets itself."""
    scene(5, 6.25, 6.25, 40, flat=True); o = M(); zz = 7.2
    for x in (-1.8, -.6, .6, 1.8): curve([[(x, 0, -zz, 1), (x, 0, 0, 1), (x, 0, zz, 1)]], .05, o.rope, False)
    n = 10; [curve([[(-1.95, -.06, (i - n) * 12.5 / n / math.cos(EL), 1), (0, -.1, (i - n) * 12.5 / n / math.cos(EL) - .07, 1), (1.95, -.06, (i - n) * 12.5 / n / math.cos(EL), 1)]], .04, o.rope, False) for i in range(2 * n + 1)]
def bigsail(name="bigsail", ring=True):
    scene(16, 6, 6, 50); o = M(); v = []; f = []; A, B = 40, 30
    for a in range(A + 1):
        for b in range(B + 1): u = a / A * 2 - 1; w_ = b / B; hw = 7.2 * (1 - w_) + 6.3 * w_; v.append((u * hw, -1.7 * (1 - u * u * .8) * math.sin(math.pi * (w_ * .85 + .1)), -4.6 + 9.4 * w_ + .55 * (u * u) * (1 - w_)))
    for a in range(A):
        for b in range(B): f.append((a * (B + 1) + b, (a + 1) * (B + 1) + b, (a + 1) * (B + 1) + b + 1, a * (B + 1) + b + 1))
    me = bpy.data.meshes.new("s"); me.from_pydata(v, [], f); q = bpy.data.objects.new("s", me); bpy.context.scene.collection.objects.link(q); st = mat("st2", "#F1E2C4", rough=.9, bump=.12, bscale=10); q.data.materials.append(o.cloth); q.data.materials.append(st)
    for i, p in enumerate(q.data.polygons): p.use_smooth = True; p.material_index = 1 if ((i // B) // 5) % 2 else 0
    q.modifiers.new("s", "SOLIDIFY").thickness = .06; cyl((0, 0, 5.0), .22, 13.8, o.dk, (0, math.pi / 2, 0), .04, 32); [sphere((sx * 6.95, 0, 5.0), .3, o.gold, 24) for sx in (-1, 1)]; [torus((x, 0, 4.95), .27, .05, o.rope, (0, math.pi / 2, 0)) for x in (-6, -4, -2, 0, 2, 4, 6)]
    if ring:
        for r, m, t in ((2.35, o.navy, .2), (1.45, o.navy, .2), (.5, o.gold, .22)): torus((0, -1.75, .3), r, t, m, (math.pi / 2, 0, 0), scale=(1, 1, .5))
    [curve([[(sx * 7.1, 0, -4.1, 1), (sx * 7.6, 0, -5.2, 1), (sx * 7.7, 0, -6.6, 1)]], .06, o.rope, False) for sx in (-1, 1)]

# ---------- things ----------
def thing(w, up, down, **k): scene(w, up, down, 64, **k); return M()
def turned(rows, m, loc, n=64):
    """A round thing from its outline: (radius, height) pairs."""
    import bmesh; bm = bmesh.new(); V = [[bm.verts.new((r * math.cos(k * TAU / n), r * math.sin(k * TAU / n), z)) for k in range(n)] for r, z in rows]
    for a, b in zip(V, V[1:]): [bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])) for k in range(n)]
    bm.faces.new(V[-1]); bm.faces.new(V[0][::-1]); me = bpy.data.meshes.new("t"); bm.to_mesh(me); q = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(q); q.location = loc; q.data.materials.append(m); [setattr(p, "use_smooth", len(p.vertices) == 4) for p in me.polygons]; return q
def barrel(): o = thing(1.4, 1.5, .4); turned([(.4 + .1 * math.sin(math.pi * i / 12), 1.12 * i / 12) for i in range(13)], grain("ba", "#B9773F", axis=2), (0, 0, 0)); [torus((0, 0, 1.12 * u), .41 + .1 * math.sin(math.pi * u), .032, o.iron) for u in (.08, .32, .68, .92)]; cyl((0, 0, 1.13), .36, .05, o.dk)
def cratepile():
    o = thing(3.2, 2.4, .4)
    for x, y, z, s, a in ((-.7, .1, .55, 1.1, .1), (.6, 0, .5, 1.0, -.15), (-.2, .05, 1.55, .9, .25)):
        e = empty((x, y, z), (0, 0, a)); box((0, 0, 0), (s * .95,) * 3, o.crate, bevel=.02, parent=e); [box((0, -s * .48, q * s * .43), (s, .07, .13), o.dk, bevel=.02, parent=e) for q in (-1, 1)]; [box((q * s * .43, -s * .49, 0), (.13, .07, s * .8), o.dk, bevel=.02, parent=e) for q in (-1, 1)]; box((0, -s * .47, 0), (s * 1.05, .04, .11), o.dk, (0, .78, 0), .01, parent=e)
def coil(): o = thing(1.6, .9, .4); [torus((0, 0, .1 + i * .15), .5 - .02 * i, .09, o.rope) for i in range(4)]; curve([[(.45, -.2, .6, 1), (.7, -.4, .3, 1), (.62, -.5, .05, 1)]], .08, o.rope, False)
def anchor():
    o = thing(3, 3.4, .4, cool=1.6); m = mat("an", "#4C5C82", .85, .35, bump=.25, bscale=9, var=.15); e = empty((0, 0, 0), (0, .16, 0)); cyl((0, 0, 1.6), .13, 2.4, m, parent=e); torus((0, 0, 2.95), .26, .07, m, (math.pi / 2, 0, 0), e); cyl((0, 0, 2.45), .1, 1.4, m, (0, math.pi / 2, 0), parent=e); [sphere((s * .72, 0, 2.45), .14, o.gold, 24, e) for s in (-1, 1)]
    curve([[(-1.15, 0, 1.15, .6), (-1.0, 0, .6, 1), (-.5, 0, .25, 1.2), (0, 0, .2, 1.3), (.5, 0, .25, 1.2), (1.0, 0, .6, 1), (1.15, 0, 1.15, .6)]], .14, m, False, e); [prism([(0, .55), (s * .32, -.1), (s * -.2, .02)], .1, m, (s * 1.12, 0, 1.05), bevel=.02, parent=e) for s in (-1, 1)]
def lamp(): o = thing(1.2, 1.2, 1.2); lantern(0, 0, -.2, o, 3.6)
def wheel():
    o = thing(3.4, 3.2, .4); e = empty((0, -.2, 1.65), (0, .2, 0)); [torus((0, 0, 0), r, .09, m, (math.pi / 2, 0, 0), e) for r, m in ((.95, o.wd), (.78, o.gold))]
    for i in range(8): a = i * TAU / 8; cyl((math.cos(a) * .72, 0, math.sin(a) * .72), .05, 1.35, o.dk, (0, math.pi / 2 - a, 0), parent=e, seg=16); sphere((math.cos(a) * 1.38, 0, math.sin(a) * 1.38), .09, o.gold, 16, e)
    cyl((0, -.05, 0), .24, .25, o.gold, (math.pi / 2, 0, 0), parent=e); box((0, .25, .7), (.5, .4, 1.7), o.dk, bevel=.06); box((0, .25, .08), (1.2, .7, .16), o.dk, bevel=.04)
def bell():
    o = thing(3, 3.6, .4); [box((s * .95, .1, 1.5), (.2, .3, 3.0), o.dk, bevel=.04) for s in (-1, 1)]; box((0, .1, 3.0), (2.4, .4, .26), o.wd, bevel=.05); [sphere((s * .95, .1, 3.2), .15, o.gold, 24) for s in (-1, 1)]
    q = [(0, 1.02), (.22, 1.0), (.36, .85), (.42, .5), (.5, .2), (.68, .02), (.7, -.06)]; import bmesh; bm = bmesh.new(); V = [[bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in [k * TAU / 64 for k in range(64)]] for r, z in q[1:]]
    for i in range(len(V) - 1): [bm.faces.new((V[i][k], V[i][(k + 1) % 64], V[i + 1][(k + 1) % 64], V[i + 1][k])) for k in range(64)]
    bm.faces.new(V[0]); me = bpy.data.meshes.new("b"); bm.to_mesh(me); b = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(b); b.location = (0, 0, 1.75); b.scale = (1.15,) * 3; b.data.materials.append(gold(.16)); [setattr(p, "use_smooth", True) for p in me.polygons]; b.modifiers.new("s", "SOLIDIFY").thickness = .05
    sphere((0, -.05, 1.6), .14, o.iron, 24); curve([[(0, -.1, 1.5, 1), (.05, -.2, 1.1, 1), (0, -.25, .75, 1)]], .045, o.rope, False); sphere((0, -.25, .68), .09, o.red, 20)
def urchin():
    o = thing(2, 1, 1); m = mat("ur", "#7A2FC2", rough=.3, coat=.8, bump=.2); s = mat("us", "#C77DFF", rough=.3, coat=.7, emit="#8E2FC9", power=.4); sphere((0, 0, 0), .4, m, 48); g = math.pi * (3 - math.sqrt(5))
    for i in range(70): y = 1 - 2 * (i + .5) / 70; r = math.sqrt(1 - y * y); d = Vector((math.cos(g * i) * r, y, math.sin(g * i) * r)); p = d * .58; q = cyl(p, .055, .44, s, bevel=0, seg=8, r2=.004); q.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    w = mat("w", "#FFFFFF", rough=.1, coat=1, emit="#FFFFFF", power=.3); k = mat("k", "#160A26", rough=.05, coat=1); [(sphere((x, -.36, .08), (.13, .09, .15), w, 32), sphere((x * .85, -.45, .06), (.06, .04, .08), k, 20)) for x in (-.15, .15)]
def nest():
    """The Crow's Nest itself, at the very top."""
    o = thing(12, 4.4, 2.6); cyl((0, .4, -1.9), .6, 2.6, o.dk, seg=48); cyl((0, .2, -.3), 4.6, .3, o.wd, bevel=.06, seg=96).scale = (1, .3, 1); cyl((0, .2, -.75), 4.1, .5, o.dk, bevel=.1, seg=96, r2=4.5).scale = (1, .3, 1)
    for i in range(25): a = math.pi * (i / 24); x, y = math.cos(a) * 4.5, .2 + math.sin(a) * 1.25; box((x, y, .55), (.3, .12, 1.5), o.wd, (0, 0, a + math.pi / 2), .03)
    for z, m in ((1.3, o.gold), (.35, o.dk)): curve([[(math.cos(math.pi * i / 24) * 4.55, .2 + math.sin(math.pi * i / 24) * 1.28, z, 1) for i in range(25)]], .1, m, False)
    cyl((-3.6, .8, 2.4), .08, 3.6, o.dk, seg=20); sphere((-3.6, .8, 4.2), .15, o.gold, 20); prism([(0, 0), (2.0, -.35), (1.5, -.62), (2.0, -.95), (0, -1.1)], .05, o.navy, (-3.55, .75, 4.0), bevel=.01); prism([(.35, -.4), (.75, -.55), (.35, -.72)], .08, o.gold, (-3.55, .75, 4.0), bevel=.01); lantern(3.6, .3, 1.75, o, 2.4)
def cloud(seed, w=9):
    s = scene(w, 2.4, 2, 40, warm=1.6, cool=1.6, exp=.25); r = random.Random(seed); m = mat("c", "#FFFFFF", rough=1, emit="#BFD4FF", power=.22); p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Subsurface Weight"].default_value = .3
    for i in range(90):
        x = max(-w * .4, min(w * .4, r.gauss(0, w * .2))); k = max(.12, 1 - (abs(x) / (w * .47)) ** 1.4); q = sphere((x, r.uniform(-.8, .5), -1.1 + r.uniform(0, 2.1) * k), .28 + .72 * k * r.uniform(.45, 1), m, 24)
        for v in q.data.vertices: v.co = v.co * (1 + .16 * noise.noise(v.co * 2.1 + Vector((i, 0, 0))))
    box((0, 0, -1.9), (w * 2, 4, .9), mat("h", "#FFFFFF"), bevel=0).is_holdout = True
ALL = {**{f"dock{w}": (dock, w) for w in (4, 5)}, "crate3": (crates, 3), **{f"beam{w}": (beam, w) for w in (4, 5)}, **{f"crack{w}": (cracked, w) for w in (2, 3)}, **{f"yard{w}": (yard, w) for w in (3, 4)}, **{f"canvas{w}": (canvas, w) for w in (2, 3)}, **{f"net{w}": (net, w) for w in (2, 3, 4)}, "boom3": (boom, 3), **{f"plate{w}": (plate_, w) for w in (2, 3, 4)}, **{f"star{w}": (star_, w) for w in (2, 3)}, "blink3": (star_, 3, True),
    "deck": (deck,), "inside": (inside,), "hull": (hull,), "mast": (mast,), "shroud": (shroud,), "bigsail": (bigsail,), "barrel": (barrel,), "cratepile": (cratepile,), "coil": (coil,), "anchor": (anchor,), "lamp": (lamp,), "wheel": (wheel,), "bell": (bell,), "urchin": (urchin,), "nest": (nest,), "cloud1": (cloud, 3), "cloud2": (cloud, 8, 7), "cloud3": (cloud, 21, 11)}
META, MM, NAME = {}, {}, ""
if __name__ == "__main__":
    for n in (sys.argv[1:] or ALL):
        NAME = n; META.clear(); R.seed(n); f, *a = ALL[n]; f(*a); shoot("mast-" + n); json.dump(META[n], open(os.path.join(OUT, "mast-" + n + ".json"), "w"))

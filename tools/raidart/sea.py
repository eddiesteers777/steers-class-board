"""The Deep Dive sea: the backdrop, a strand of kelp and a school of fish."""
import sys; from lib import *; from mathutils import noise
FOG_NEAR, FOG_FAR = "#1C6FA8", "#0E4C86"
def fogged(m, k=.055, start=7):
    """Water takes the color out of far things: mix each surface toward the water's color by distance from the camera."""
    n = m.node_tree; N = n.nodes.new; L = n.links.new; out = next(x for x in n.nodes if x.type == "OUTPUT_MATERIAL"); src = out.inputs[0].links[0].from_socket
    c = N("ShaderNodeCameraData"); a = N("ShaderNodeMath"); a.operation = "SUBTRACT"; a.inputs[1].default_value = start; b = N("ShaderNodeMath"); b.operation = "MULTIPLY"; b.inputs[1].default_value = -k; e = N("ShaderNodeMath"); e.operation = "EXPONENT"; f = N("ShaderNodeMath"); f.operation = "SUBTRACT"; f.inputs[0].default_value = 1; f.use_clamp = True
    L(c.outputs["View Distance"], a.inputs[0]); L(a.outputs[0], b.inputs[0]); L(b.outputs[0], e.inputs[0]); L(e.outputs[0], f.inputs[1])
    em = N("ShaderNodeEmission"); g = N("ShaderNodeNewGeometry"); x = N("ShaderNodeSeparateXYZ"); mr = N("ShaderNodeMapRange"); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 12; ra = N("ShaderNodeValToRGB"); ra.color_ramp.elements[0].color = rgb("#0A3A6E"); ra.color_ramp.elements[1].color = rgb("#2E93C8")
    L(g.outputs["Position"], x.inputs[0]); L(x.outputs[2], mr.inputs[0]); L(mr.outputs[0], ra.inputs[0]); L(ra.outputs[0], em.inputs[0]); mx = N("ShaderNodeMixShader"); L(f.outputs[0], mx.inputs[0]); L(src, mx.inputs[1]); L(em.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0]); return m
def caustic(m, power=1.1):
    """Dancing light from the surface, painted on whatever faces up."""
    n = m.node_tree; N = n.nodes.new; L = n.links.new; p = n.nodes["Principled BSDF"]; g = N("ShaderNodeNewGeometry"); z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = .8; ad = N("ShaderNodeMixRGB"); ad.inputs[0].default_value = .35
    L(g.outputs["Position"], z.inputs["Vector"]); L(g.outputs["Position"], ad.inputs[1]); L(z.outputs[1], ad.inputs[2]); v = N("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 1.15; L(ad.outputs[0], v.inputs["Vector"])
    r = N("ShaderNodeMapRange"); r.inputs[1].default_value = .16; r.inputs[2].default_value = 0; r.inputs[3].default_value = 0; r.inputs[4].default_value = 1; L(v.outputs[0], r.inputs[0]); s = N("ShaderNodeSeparateXYZ"); L(g.outputs["Normal"], s.inputs[0]); u = N("ShaderNodeMath"); u.operation = "MULTIPLY"; u.use_clamp = True; L(r.outputs[0], u.inputs[0]); L(s.outputs[2], u.inputs[1]); w = N("ShaderNodeMath"); w.operation = "MULTIPLY"; w.inputs[1].default_value = power; L(u.outputs[0], w.inputs[0])
    p.inputs["Emission Color"].default_value = rgb("#BFF0FF"); L(w.outputs[0], p.inputs["Emission Strength"]); return m
def M(name, c, **k): return fogged(caustic(mat(name, c, **k), .2))
def rock(loc, s, m, seed, flat=.7):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=loc); o = ob(); v0 = Vector((seed * 7.3, seed * 3.1, seed))
    for v in o.data.vertices: d = 1 + .42 * noise.noise(v.co * 1.3 + v0) + .16 * noise.noise(v.co * 3.4 + v0) + .06 * noise.noise(v.co * 9 + v0); v.co = v.co * d; v.co.z *= flat
    o.scale = (s,) * 3; return _smooth(o, m)
def _smooth(o, m):
    o.data.materials.append(m); [setattr(p, "use_smooth", True) for p in o.data.polygons]; return o
def branch(base, m, rnd, h=1.0, n=5, r=.07, flat=False):
    ps = []
    def grow(p, d, l, k, depth):
        q = p + d * l; mid = (p + q) / 2 + Vector((rnd.uniform(-.06, .06), 0 if flat else rnd.uniform(-.06, .06), 0)) * l; ps.append([(*p, k), (*mid, k * .92), (*q, k * .82)])
        if depth:
            for _ in range(2 + (rnd.random() < .45)): e = (d + Vector((rnd.uniform(-.85, .85), rnd.uniform(-.1, .1) if flat else rnd.uniform(-.85, .85), rnd.uniform(.0, .5)))).normalized(); grow(q, e, l * rnd.uniform(.62, .84), k * .8, depth - 1)
        else: ps[-1].append((*(q + d * .03), k * .6))
    for _ in range(n): grow(Vector(base), Vector((rnd.uniform(-.6, .6), rnd.uniform(-.08, .08) if flat else rnd.uniform(-.5, .5), 1)).normalized(), h * .3, 1, 4 if flat else 3)
    return curve(ps, r, m, False)
def tubes(base, m, inn, rnd, n=7, s=1.0):
    for i in range(n):
        a = rnd.random() * TAU; d = rnd.uniform(.05, .42) * s; h = rnd.uniform(.4, 1.15) * s; r = rnd.uniform(.09, .16) * s; e = empty((base[0] + math.cos(a) * d, base[1] + math.sin(a) * d, base[2]), (rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), 0))
        cyl((0, 0, h / 2), r * .75, h, m, bevel=.02, seg=28, parent=e, r2=r); torus((0, 0, h), r * .88, r * .24, m, parent=e); cyl((0, 0, h + .004), r * .8, .01, inn, bevel=0, seg=28, parent=e)
def brain(loc, s, m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1, location=loc); o = ob()
    for v in o.data.vertices: c = v.co.normalized(); q = noise.noise(c * 2.2) * 2.4; v.co = c * (1 + .035 * math.sin(26 * (c.x + .5 * noise.noise(c * 3)) + 9 * q))
    o.scale = (s, s, s * .72); return _smooth(o, m)
def fan(base, m, rnd, s=1.0): o = branch(base, m, rnd, 1.25 * s, 6, .028 * s, True); return o
def ship(loc, rot, s):
    """An old wreck, far off and half buried."""
    e = empty(loc, rot); e.scale = (s,) * 3; w = M("wreck", "#5E5348", rough=.9, bump=.6, bscale=5); prof = lambda t: (1 - abs(t) ** 2.6) ** .5
    import bmesh; bm = bmesh.new(); rows = []
    for i in range(25):
        t = -1 + 2 * i / 24; b = .95 * prof(t * .985) + .03; sh = .28 * t * t + (.25 * max(0, -t - .5) if t < 0 else 0); rows.append([bm.verts.new((t * 3, math.sin(a) * b, -.95 * math.cos(a) * (.55 + .45 * prof(t * .98)) + sh)) for a in [math.radians(x) for x in range(-100, 101, 10)]])
    for i in range(24):
        for j in range(20):
            if (i in (9, 10, 11) and 12 <= j <= 15) or (i, j) in ((16, 14), (17, 14), (4, 13)): continue   # holes in her side
            bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]))
    me = bpy.data.meshes.new("h"); bm.to_mesh(me); o = bpy.data.objects.new("h", me); bpy.context.scene.collection.objects.link(o); o.parent = e; _smooth(o, w); q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = .07
    for i in range(3, 22, 3): t = -1 + 2 * i / 24; b = .95 * prof(t); curve([[(t * 3, math.sin(math.radians(x)) * (b + .05), -.99 * math.cos(math.radians(x)) * (.55 + .45 * prof(t)) + .28 * t * t, 1) for x in range(-100, 101, 20)]], .045, w, False, e)
    for x, h, tl in ((-1.1, 3.0, .08), (.9, 2.3, -.2)):
        c = cyl((x, 0, h / 2), .09, h, w, (0, tl, 0), .01, 16, e, .05); cyl((x + tl * h * .3, 0, h * .72), .045, 1.7, w, (math.pi / 2, 0, .5), .01, 12, e)
    curve([[(2.7, 0, .3, 1), (3.5, 0, .75, .8), (4.3, 0, 1.05, .5)]], .08, w, False, e)
    for k in range(4): curve([[(-1.0, 0, 2.6, 1), (-2.0 - k * .25, (-1) ** k * .5, .3, 1)]], .012, w, False, e)
def reef():
    """The same sea, wide and closer to the floor (Reef Builder's board)."""
    backdrop(True)
def backdrop(wide=False):
    s = reset(1600 if wide else 1200, 900 if wide else 1200, 72, False, .12); n = s.world.node_tree; n.nodes.clear(); o = n.nodes.new("ShaderNodeOutputWorld"); b = n.nodes.new("ShaderNodeBackground"); b.inputs[1].default_value = 1
    lp = n.nodes.new("ShaderNodeLightPath"); mx = n.nodes.new("ShaderNodeMixRGB"); mx.inputs[1].default_value = rgb("#4B9CC8"); t = n.nodes.new("ShaderNodeTexCoord"); x = n.nodes.new("ShaderNodeSeparateXYZ"); r = n.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp
    for q, (p, c) in enumerate(((.5, "#0A3A6E"), (.56, "#0F5590"), (.68, "#1C7DB6"), (.8, "#43B0DA"), (.92, "#A6E6F5"))):
        el = e.elements[q] if q < 2 else e.elements.new(p); el.position = p; el.color = rgb(c)
    mr = n.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    for a_, b_ in ((t.outputs["Generated"], x.inputs[0]), (x.outputs[2], mr.inputs[0]), (mr.outputs[0], r.inputs[0]), (r.outputs[0], mx.inputs[2]), (lp.outputs["Is Camera Ray"], mx.inputs[0]), (mx.outputs[0], b.inputs[0]), (b.outputs[0], o.inputs[0])): n.links.new(a_, b_)
    su = bpy.data.lights.new("s", "SUN"); su.energy = 3.4; su.angle = .06; su.color = rgb("#FFF6DC")[:3]; so = bpy.data.objects.new("s", su); s.collection.objects.link(so); so.rotation_euler = (math.radians(24), math.radians(-22), 0)
    rnd = random.Random(12)
    # the sandy floor: rolling, with ripples, rising to a reef on both sides
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=420, y_subdivisions=420, size=60, location=(0, 22, 0)); g = ob(); nz = noise.noise
    for v in g.data.vertices:
        x_, y_ = v.co.x, v.co.y + 22; side = max(0, abs(x_) - 3.2 - y_ * .12); v.co.z = .5 * nz(Vector((x_ * .16, y_ * .16, 1))) + .2 * nz(Vector((x_ * .5, y_ * .5, 4))) + .035 * math.sin(y_ * 6.5 + 2.2 * nz(Vector((x_ * .7, y_ * .5, 0))) * 3) + min(2.2, side * .3) - .2
    _smooth(g, M("sand", "#E3C68E", rough=.9, bump=.35, bscale=40, var=.12))
    gz = lambda x_, y_: min((v.co.z for v in g.data.vertices if abs(v.co.x - x_) < .15 and abs(v.co.y + 22 - y_) < .15), default=0)
    st = M("stone", "#6E7F96", rough=.85, bump=.7, bscale=5, var=.3); far = fogged(mat("stone2", "#54708F", rough=.9, bump=.6, bscale=3, var=.2))
    for i, (x_, y_, k) in enumerate(((-3.7, 1.2, .95), (-4.6, 3.2, 1.7), (3.9, 1.5, 1.0), (4.9, 3.6, 1.8), (-2.7, .1, .4), (2.9, .2, .42), (-6.8, 8, 2.8), (7.4, 9, 3.0))): rock((x_, y_, gz(x_, y_) + k * .15), k, st, i + 1)
    for i, (x_, y_, k) in enumerate(((-13, 24, 6), (14, 26, 7), (-6, 32, 3.2), (20, 34, 9), (-21, 32, 9))): rock((x_, y_, 1), k, far, i + 20, 1.35)
    # a stone arch in the blue
    curve([[(5.2, 21, -1, 1.5), (5.6, 21, 3, 1.2), (7.2, 21, 5.4, .9), (9.6, 21.5, 5.6, .85), (11.4, 22, 3.4, 1.2), (12, 22, -1, 1.6)]], 1.25, far, False)
    ship((-3.6, 15, .75), (.24, -.1, .42), 1.12)
    C = {k: M(k, c, rough=.5, coat=.3, var=.15, bscale=6) for k, c in dict(pink="#FF5C8A", orange="#FF8A3C", purple="#9A5CFF", yellow="#FFC93C", teal="#2BC4B6", red="#E8433F", blue="#4C8DFF").items()}; ink = M("ink", "#241238", rough=.9)
    P = lambda x_, y_, dz=0: (x_, y_, gz(x_, y_) + dz)
    branch(P(-3.0, .7, .1), C["pink"], rnd, 1.35, 6, .075); branch(P(3.25, .5, .05), C["orange"], rnd, 1.2, 6, .07); branch(P(-4.3, 2.0, 1.2), C["yellow"], rnd, 1.5, 5, .08); branch(P(4.7, 2.7, 1.3), C["purple"], rnd, 1.6, 6, .08); branch(P(1.9, 6.2), C["pink"], rnd, 1.1, 5, .07); branch(P(-5.6, 5.6, .8), C["red"], rnd, 1.9, 6, .09)
    tubes(P(-3.75, .35, .1), C["purple"], ink, rnd, 9, 1.0); tubes(P(3.95, .4, .25), C["teal"], ink, rnd, 9, 1.05); tubes(P(5.4, 4.8, .8), C["yellow"], ink, rnd, 8, 1.5); tubes(P(-1.6, 6.8), C["orange"], ink, rnd, 7, .9)
    fan(P(-4.7, 1.5, .8), C["red"], rnd, 1.7); fan(P(4.35, 1.6, .9), C["pink"], rnd, 1.6); fan(P(2.75, 3.4), C["purple"], rnd, 1.1)
    for x_, y_, k, c in ((-2.45, .55, .34, "teal"), (2.45, .45, .3, "yellow"), (3.3, 2.2, .55, "teal"), (-3.2, 2.5, .5, "orange"), (.4, 8, .5, "purple")): brain(P(x_, y_, k * .25), k, C[c])
    star = M("star", "#FF7A3C", rough=.6, bump=.5, bscale=30)
    for x_, y_, a in ((1.75, -.1, .3), (-1.7, .25, 1.1)): o_ = prism([(math.cos(i * TAU / 10 + a) * (.2 if i % 2 == 0 else .075), math.sin(i * TAU / 10 + a) * (.2 if i % 2 == 0 else .075)) for i in range(10)], .07, star, P(x_, y_, .05), (math.pi / 2 - .15, 0, 0), .025)
    for i in range(70): x_, y_ = rnd.uniform(-4, 4), rnd.uniform(-.6, 9); rock(P(x_, y_, .01), rnd.uniform(.02, .07), st, i + 50, .6) if i < 26 else None
    camera((0, -8.6, 2.9), (0, 6, 2.75 if wide else 4.35), lens=33 if wide else 41); shoot("reef-raw" if wide else "sea-raw")
    post("reef" if wide else "sea")
def post(n="sea"):
    """Light from the surface: soft shafts, a bright ceiling, a touch of dark at the edges."""
    from PIL import Image, ImageDraw, ImageFilter, ImageChops
    im = Image.open(os.path.join(OUT, n + "-raw.png")).convert("RGB"); W, H = im.size; q = 4; w, h = W // q, H // q; sh = Image.new("L", (w, h), 0); rnd = random.Random(5)
    for i in range(15):
        a = rnd.uniform(-.55, .5); x0 = w * (.5 + a * .62); wd = w * rnd.uniform(.012, .05); L_ = h * rnd.uniform(.6, .98); lay = Image.new("L", (w, h), 0); ImageDraw.Draw(lay).polygon([(x0 - wd / 2, -9), (x0 + wd / 2, -9), (x0 + a * L_ * .75 + wd * 2, L_), (x0 + a * L_ * .75 - wd * 2, L_)], fill=rnd.randint(26, 62)); sh = ImageChops.screen(sh, lay.filter(ImageFilter.GaussianBlur(3 + wd * .12)))
    fade = Image.linear_gradient("L").transpose(Image.FLIP_TOP_BOTTOM).resize((w, h)); sh = ImageChops.multiply(sh, fade).resize((W, H), Image.BICUBIC); im = ImageChops.screen(im, Image.composite(Image.new("RGB", (W, H), (190, 238, 250)), Image.new("RGB", (W, H)), sh))
    v = Image.radial_gradient("L").resize((W, H)).point(lambda p: max(0, p - 130)); im = Image.composite(Image.new("RGB", (W, H), (3, 20, 48)), im, v); im.save(os.path.join(OUT, n + ".png"))
def kelp():
    reset(200, 700, 80); studio(.8, "#D8FFF0", "#0E4A5A"); area((-3, -5, 6), (0, 0, 3), 330, 3, "#F4FFE0"); area((3, 3, 4), (0, 0, 3), 400, 3, "#7FE0FF"); m = mat("kelp", "#2FA45C", 0, .4, .4, var=.2, bscale=2); rnd = random.Random(3)
    X = lambda z: .13 * math.sin(z * 1.25); curve([[(X(z), 0, z, 1 - z / 8) for z in [i * .3 for i in range(21)]]], .055, m, False)
    for i in range(24):
        z = .3 + i * .235; s = -1 if i % 2 else 1; l = .78 * (1 - z / 9.5); pts = [(0, 0)] + [(t * l, .115 * math.sin(math.pi * t ** .75) * (1 + .12 * math.sin(t * 22))) for t in [k / 14 for k in range(1, 15)]] + [(t * l, -.115 * math.sin(math.pi * t ** .75)) for t in [k / 14 for k in range(13, 0, -1)]]
        o = prism(pts, .025, m, (X(z), rnd.uniform(-.05, .05), z), (rnd.uniform(-.5, .5), -.75 if s > 0 else math.pi + .75, 0), .008); sphere((X(z) + s * .05, -.02, z), .06, m, 16)
    camera((0, -14, 3), (0, 0, 3.05), 6.4); shoot("kelp")
def fish():
    reset(560, 280, 80); studio(.9, "#FFFFFF", "#2E6FA0"); area((-3, -5, 5), (0, 0, 0), 500, 3); rnd = random.Random(8); mats = [(mat("f", c, .2, .35, .6), mat("fn", d, .1, .4, .4)) for c, d in (("#FFB52E", "#FF7A1F"), ("#FF8A2E", "#FFE08A"), ("#FFD24A", "#FF9A2E"))]; eye = mat("e", "#0B1020", 0, .1, 1); wh = mat("w", "#FFFFFF", 0, .3, .5)
    for i, (x, z) in enumerate(((-1.9, .1), (-1.15, .62), (-1.0, -.42), (-.2, .15), (.35, .78), (.5, -.55), (1.15, .2), (1.85, -.2))):
        b, f = mats[i % 3]; e = empty((x, rnd.uniform(-.3, .3), z), (0, rnd.uniform(-.12, .12), rnd.uniform(-.25, .25))); s = rnd.uniform(.8, 1.05); e.scale = (s,) * 3
        sphere((0, 0, 0), (.32, .09, .19), b, 32, e); prism([(.26, 0), (.52, .2), (.45, 0), (.52, -.2)], .03, f, bevel=.01, parent=e); prism([(-.12, .15), (.05, .3), (.2, .12)], .025, f, bevel=.008, parent=e); prism([(-.05, -.15), (.08, -.27), (.16, -.12)], .025, f, bevel=.008, parent=e); torus((-.12, 0, 0), .093, .012, wh, (0, math.pi / 2, 0), e, (1.9, .95, 1)); sphere((-.21, -.065, .045), (.034, .02, .034), wh, 16, e); sphere((-.218, -.082, .045), .018, eye, 16, e)
    camera((0, -12, .4), (0, 0, .08), 5); shoot("fish")
if __name__ == "__main__":
    for w in sys.argv[1:] or ["backdrop", "kelp", "fish"]: globals()[w]()

"""Kraken: the beast, one of its arms, the class's ship and the stormy sea. Deep or Done: the trench."""
import sys, os, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; from lib import _done; from mathutils import noise; from critters import eye, fin
def lights(k=1.0): area((-4, -6, 7), (0, 0, 1), 900 * k, 3, "#E8F0FF"); area((6, -3, 2), (0, 0, 1), 420 * k, 3, "#FFB36B"); area((0, 6, 5), (0, 0, 1), 700 * k, 4, "#7FE0FF")
def lump(o, amt, sc, seed=0):
    for v in o.data.vertices: c = v.co.normalized(); v.co = v.co * (1 + amt * noise.noise(c * sc + Vector((seed, 0, 0))))
def arm(path, r, m, sk, parent=None):
    """A tapering arm with suckers down the inside of its curl."""
    n = len(path); curve([[(*p, 1.25 - 1.12 * (i / (n - 1)) ** .9) for i, p in enumerate(path)]], r, m, False, parent)
    dense = []
    for (a, b) in zip(path, path[1:]): dense += [Vector(a).lerp(Vector(b), t / 3) for t in range(3)]
    for i, p in enumerate(dense[2:-1]):
        k = 1.25 - 1.12 * ((i + 2) / len(dense)) ** .9; o = torus((p.x, p.y - r * k * .86, p.z), r * k * .34, r * k * .15, sk, (math.pi / 2, 0, 0), parent)
def spiral(x0, z0, h, turns, side, r0=.62):
    P = [(x0, 0, z0), (x0 + side * .12, 0, z0 + h * .33), (x0 + side * .1, 0, z0 + h * .66)]; cx, cz = x0 + side * (.1 + r0), z0 + h
    for i in range(int(turns * 12) + 1): a = math.pi - i / 12 * TAU; r = r0 * (1 - i / (turns * 12) * .82); P.append((cx - side * -math.cos(a) * r if side > 0 else cx + -math.cos(a) * r, -.02 * i, cz + math.sin(a) * r))
    return P
def mats(): return mat("kr", "#8E2FC9", rough=.32, coat=.8, bump=.25, bscale=7, var=.14), mat("kd", "#5B1690", rough=.4, coat=.6, bump=.2), mat("ks", "#FF9BC8", rough=.35, coat=.7)
def kraken():
    s = reset(1100, 940, 100, True, .1); studio(.6, "#BBD6FF", "#2A1A55"); lights(); camera((0, -16, 2.4), (0, 0, 1.75), ortho=6.6); m, d, sk = mats()
    h = sphere((0, .2, 2.55), (1.75, 1.35, 1.95), m, 96); lump(h, .1, 2.2, 3); b = sphere((0, .1, .95), (1.55, 1.2, 1.0), m, 64); lump(b, .06, 3)
    for x, z, r in ((-.95, 3.55, .2), (-.6, 3.95, .14), (.85, 3.75, .18), (.35, 4.12, .12), (1.15, 3.2, .13), (-1.25, 3.05, .13)): o = sphere((x, .2 - 1.3 * math.sqrt(max(0, 1 - (x / 1.75) ** 2 - ((z - 2.55) / 1.95) ** 2)), z), (r, .06, r), sk, 24)
    w = mat("w", "#FFF6C9", rough=.1, coat=1, emit="#FFD84A", power=.35); k = mat("k", "#160A26", rough=.05, coat=1); g = mat("g", "#FFFFFF", emit="#FFFFFF", power=1.4)
    for sx in (-1, 1):
        sphere((sx * .68, -.98, 1.95), (.47, .34, .5), w, 48); sphere((sx * .62, -1.27, 1.9), (.19, .1, .36), k, 32); sphere((sx * .55, -1.36, 2.1), .07, g, 16)
        fin([(-.62, -.02), (-.5, .24), (.1, .26), (.66, .02), (.1, -.08)] if sx < 0 else [(-.66, .02), (-.1, .26), (.5, .24), (.62, -.02), (-.1, -.08)], d, .34, (sx * .7, -1.16, 2.4), (.1, -sx * .3, 0))
    # mouth and teeth
    dark = mat("mo", "#2A0B33", rough=.5); t = mat("t", "#FFFDF2", rough=.2, coat=1); fin([(-.75, .1), (-.3, .2), (.3, .2), (.75, .1), (.42, -.3), (0, -.42), (-.42, -.3)], dark, .2, (0, -1.13, 1.12)); [cyl((x, -1.26, 1.24 - abs(x) * .08), .085, .22, t, (math.pi, 0, 0), 0, 16, None, .004) for x in (-.5, -.25, 0, .25, .5)]; [cyl((x, -1.24, .8), .075, .18, t, (0, 0, 0), 0, 16, None, .004) for x in (-.28, .28)]
    for sx in (-1, 1):
        arm([(sx * .8, -.5, .7), (sx * 1.5, -.8, .5), (sx * 2.0, -.9, .9), (sx * 2.1, -.95, 1.5), (sx * 2.55, -1, 1.8), (sx * 2.85, -1, 1.45), (sx * 2.65, -1.05, 1.15), (sx * 2.4, -1.1, 1.3)], .3, m, sk)
        arm([(sx * .4, -.8, .6), (sx * .9, -1.3, .1), (sx * 1.5, -1.5, -.1), (sx * 2.0, -1.5, .25), (sx * 1.8, -1.55, .55), (sx * 1.6, -1.55, .4)], .27, m, sk)
    shoot("kraken")
def tentacle():
    s = reset(460, 900, 90, True, .1); studio(.6, "#BBD6FF", "#2A1A55"); lights(); camera((.1, -16, 2.4), (.1, 0, 2.2), ortho=5.6); m, d, sk = mats(); arm(spiral(-.45, -.6, 3.6, 1.35, 1), .42, m, sk); shoot("arm")
def ship():
    s = reset(1100, 1000, 100, True, .1); studio(.75, "#DDEBFF", "#3A4C7A"); lights(1.1); camera((2.2, -16, 3.6), (0, 0, 2.05), ortho=6.4)
    wd = mat("wd", "#A86A36", rough=.6, bump=.35, bscale=3, var=.12, coat=.2); dk = mat("dk", "#6B3F1E", rough=.7, bump=.3); cr = mat("cr", "#FFF8E8", rough=.8, bump=.08); nv = mat("nv", "#10358A", rough=.5, coat=.4); g = gold(.25); bl = mat("bl", "#23262F", .8, .35); gl = mat("gl", "#FFD98A", emit="#FFC65A", power=2.2)
    import bmesh; bm = bmesh.new(); rows = []; N = 40; J = 16
    for i in range(N + 1):
        t = -1 + 2 * i / N; w = .82 * (1 - abs(t) ** 3) ** .5 * (1 if t > 0 else 1) + (.32 if t < 0 else 0) * (abs(t) ** 2); sheer = .55 * t * t + (.25 if t < -.55 else 0); keel = -.75 + .5 * max(0, t) ** 3 + .2 * max(0, -t) ** 4
        rows.append([bm.verts.new((t * 2.35 + .25 * max(0, t) ** 2 * (j / J), w * math.sin(min(1, (j / J) * 1.25) * math.pi / 2) * (-1), keel + (1.0 + sheer - keel) * (j / J) ** 1.15)) for j in range(J + 1)])
    for i in range(N):
        for j in range(J): bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]))
    me = bpy.data.meshes.new("h"); bm.to_mesh(me); o = bpy.data.objects.new("h", me); s.collection.objects.link(o); o.data.materials.append(wd); [setattr(p, "use_smooth", True) for p in o.data.polygons]; q = o.modifiers.new("m", "MIRROR"); q.use_axis = (False, True, False); q.use_clip = True; q2 = o.modifiers.new("s", "SOLIDIFY"); q2.thickness = .09
    def side(t, h):
        i = round((t + 1) / 2 * N); j = min(J, max(0, round(h * J))); return rows_co[i][j]
    rows_co = [[(-1 + 2 * i / N, 0, 0) for j in range(J + 1)] for i in range(N + 1)]
    vs = [v.co.copy() for v in me.vertices]
    for i in range(N + 1):
        for j in range(J + 1): rows_co[i][j] = vs[i * (J + 1) + j]
    for h, mm, r in ((1.0, dk, .075), (.72, g, .035), (.45, dk, .04)):
        for sg in (1, -1): curve([[(p.x, (p.y - .04) * sg, p.z, 1) for p in (side(-1 + 2 * i / 20, h) for i in range(21))]], r, mm, False)
    for t in (-.45, -.1, .25, .58): p = side(t, .6); box((p.x, p.y - .02, p.z), (.3, .08, .27), dk, bevel=.02); cyl((p.x, p.y - .2, p.z), .085, .46, bl, (math.pi / 2, 0, 0)); torus((p.x, p.y - .42, p.z), .085, .025, bl, (math.pi / 2, 0, 0))
    box((-1.85, 0, 1.45), (.95, 1.0, .5), wd, bevel=.04); box((-1.85, 0, 1.73), (1.08, 1.14, .07), dk, bevel=.02); [box((x, -.51, 1.46), (.2, .04, .24), gl, bevel=.02) for x in (-2.1, -1.8, -1.5)]; cyl((-2.35, -.35, 2.0), .09, .18, gl); box((0, 0, .98), (3.6, 1.2, .05), wd)
    for x, h, sc in ((-.75, 3.3, 1.0), (.75, 3.0, .88)):
        cyl((x, 0, 1 + h / 2), .075, h, dk, r2=.045); [cyl((x, 0, zz), .04, ww, dk, (0, math.pi / 2, 0)) for zz, ww in ((1.75, 1.5 * sc), (3.55 * sc + .25, 1.25 * sc))]
        v = []; f = []; A, B = 18, 18; z0, z1 = 1.8, 3.5 * sc + .25
        for a in range(A + 1):
            for b in range(B + 1): u = a / A * 2 - 1; w_ = b / B; hw = (.74 * (1 - w_) + .6 * w_) * sc; v.append((x + u * hw + .05, -.62 * (1 - u * u * .75) * math.sin(math.pi * (w_ * .85 + .1)) , z0 + (z1 - z0) * w_ - .08 * (1 - u * u) * (1 - w_)))
        for a in range(A):
            for b in range(B): f.append((a * (B + 1) + b, (a + 1) * (B + 1) + b, (a + 1) * (B + 1) + b + 1, a * (B + 1) + b + 1))
        me = bpy.data.meshes.new("s"); me.from_pydata(v, [], f); o = bpy.data.objects.new("s", me); s.collection.objects.link(o); o.data.materials.append(cr); [setattr(p, "use_smooth", True) for p in o.data.polygons]; q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = .03
        if x < 0: zc = (z0 + z1) / 2 + .05; [torus((x + .05, -.69, zc), r, .035, nv, (math.pi / 2, 0, 0)) for r in (.36, .22)]; torus((x + .05, -.7, zc), .08, .035, g, (math.pi / 2, 0, 0))
        sphere((x, 0, 1.02 + h), .08, g, 24)
    fin([(0, 0), (-.7, .1), (-.55, -.1), (-.72, -.32), (0, -.3)], nv, .03, (-.78, 0, 4.2)); cyl((2.75, 0, 1.85), .05, 1.3, dk, (0, math.radians(62), 0)); prism([(0, 0), (1.55, -1.0), (.05, -1.45)], .03, cr, (1.5, 0, 3.45)); curve([[(.8, 0, 3.95, 1), (3.2, 0, 2.15, 1)]], .018, dk, False)
    shoot("ship")
def storm():
    """The sea at dusk under a storm, seen from low over the water."""
    s = reset(1600, 900, 70, False, .05); n = s.world.node_tree; n.nodes.clear(); N_ = n.nodes.new; L = n.links.new; o = N_("ShaderNodeOutputWorld"); b = N_("ShaderNodeBackground"); t = N_("ShaderNodeTexCoord"); x = N_("ShaderNodeSeparateXYZ"); r = N_("ShaderNodeValToRGB"); e = r.color_ramp
    e.elements[0].position = .0; e.elements[0].color = rgb("#F7A45B"); e.elements[1].position = .5; e.elements[1].color = rgb("#131B45"); q = e.elements.new(.08); q.color = rgb("#C45C74"); q = e.elements.new(.22); q.color = rgb("#46377E")
    z = N_("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 2.6; z.inputs["Detail"].default_value = 8; mp = N_("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 3.4); L(t.outputs["Generated"], mp.inputs[0]); L(mp.outputs[0], z.inputs["Vector"])
    a = N_("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = .3; a.inputs[2].default_value = -.15; L(z.outputs[0], a.inputs[0]); ad = N_("ShaderNodeMath"); L(t.outputs["Generated"], x.inputs[0]); L(x.outputs[2], ad.inputs[0]); L(a.outputs[0], ad.inputs[1]); L(ad.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = 1.05; L(b.outputs[0], o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1); w = ob(); q = w.modifiers.new("o", "OCEAN"); q.geometry_mode = "GENERATE"; q.repeat_x = 4; q.repeat_y = 5; q.resolution = q.viewport_resolution = 12; q.spatial_size = 34; q.wave_scale = 1.5; q.choppiness = 1.1; q.wind_velocity = 15; q.time = 3; q.use_foam = True; q.foam_layer_name = "foam"; q.foam_coverage = .12
    m = mat("sea", "#0E4F7E", rough=.13, coat=.4); nt = m.node_tree; p = nt.nodes["Principled BSDF"]; at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "foam"; mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs[1].default_value = rgb("#0D5A86"); mx.inputs[2].default_value = rgb("#E9F7FF"); nt.links.new(at.outputs["Fac"], mx.inputs[0]); nt.links.new(mx.outputs[0], p.inputs["Base Color"]); nt.links.new(mx.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = .55; w.data.materials.append(m)
    w.location = (-68, -6, 0); camera((0, -14, 5.2), (0, 20, 4.6), lens=30); sun = bpy.data.lights.new("s", "SUN"); sun.energy = 2.2; sun.angle = .1; sun.color = rgb("#FFB27A")[:3]; so = bpy.data.objects.new("s", sun); s.collection.objects.link(so); so.rotation_euler = Vector((-.25, -1, -.3)).to_track_quat("-Z", "Y").to_euler(); shoot("storm")
def trench():
    """Deep or Done's drop: rock walls down both sides, bright water at the top, black at the bottom, treasure below."""
    s = reset(1500, 1000, 80, False, .1); studio(.0); camera((0, -20, 5), (0, 0, 5), ortho=15.6); w_ = s.world.node_tree; w_.nodes["Background"].inputs[1].default_value = .12 if "Background" in w_.nodes else .1
    def by_depth(m, stops, em=0):
        n = m.node_tree; p = n.nodes["Principled BSDF"]; g = n.nodes.new("ShaderNodeNewGeometry"); x = n.nodes.new("ShaderNodeSeparateXYZ"); r = n.nodes.new("ShaderNodeMapRange"); r.inputs[2].default_value = 10.4; c = n.nodes.new("ShaderNodeValToRGB"); e = c.color_ramp; e.elements[0].position, e.elements[0].color = stops[0][0], rgb(stops[0][1]); e.elements[1].position, e.elements[1].color = stops[-1][0], rgb(stops[-1][1])
        for q, h in stops[1:-1]: k = e.elements.new(q); k.color = rgb(h)
        n.links.new(g.outputs["Position"], x.inputs[0]); n.links.new(x.outputs[2], r.inputs[0]); n.links.new(r.outputs[0], c.inputs[0])
        if em: n.links.new(c.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = em; p.inputs["Base Color"].default_value = (0, 0, 0, 1); p.inputs["Specular IOR Level"].default_value = 0
        else: n.links.new(c.outputs[0], p.inputs["Base Color"])
        return m
    box((0, 9, 5), (30, .1, 14), by_depth(mat("wa", "#000000"), [(0, "#020617"), (.3, "#06183F"), (.62, "#0E4C8C"), (.88, "#2A9BD0"), (1, "#A6EDF2")], 1.0), bevel=0)
    for sd in (-1, 1):
        for lay, (xo, y, cols) in enumerate(((5.1, 4, [(0, "#040A20"), (.5, "#123C6E"), (1, "#3F93B8")]), (6.7, 0, [(0, "#060D26"), (.45, "#1C3A63"), (1, "#7FA9A8")]))):
            bpy.ops.mesh.primitive_grid_add(x_subdivisions=150, y_subdivisions=260, size=1, location=(0, 0, 0)); o = ob(); m = by_depth(mat("rk", "#444C5E", rough=.95, bump=.7, bscale=2.5), cols)
            for v in o.data.vertices:
                u, z = v.co.x + .5, (v.co.y + .5) * 11.4 - .6; r = noise.fractal(Vector((sd * 3 + lay * 9, u * 2.2, z * .55)), 1.0, 2.1, 5); ledge = .5 * max(0, math.sin(z * 2.1 + sd + lay * 2 + noise.noise(Vector((z, lay, sd))) * 2)) ** 3; v.co = Vector((sd * (xo - u * u * 2.4 * 0 + (u * 6) - .9 * r - ledge * (1 - u)), y + (1 - u) * 3 - u * 2 - 1.2 * r - ledge * 1.4, z))
            o.data.materials.append(m); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=60, size=1); o = ob()
    for v in o.data.vertices: x, y = v.co.x * 22, v.co.y * 14 + 2; v.co = Vector((x, y, .1 + .55 * noise.fractal(Vector((x * .35, y * .35, 2)), 1.0, 2.1, 4) + .035 * x * x * .4))
    o.data.materials.append(mat("fl", "#1E3560", rough=.95, bump=.6, bscale=3)); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    g = gold(.2); heap((0, -1.2, .1), 1.9, .9, .75, 520, g, [("#FF3D6E", .13), ("#35E0A1", .12), ("#6EA8FF", .13), ("#FFFFFF", .1)], 3, 1.5); point((0, -3.6, 1.6), 190, "#FFC65A", .5); point((0, -1, 2.4), 60, "#FFD98A", .5)
    area((0, -3, 13), (0, 0, 4), 2600, 9, "#C9F6FF"); area((-7, -9, 9), (4, 0, 4), 420, 5, "#BEEBFF"); area((7, -9, 9), (-4, 0, 4), 420, 5, "#BEEBFF"); r = random.Random(8)
    for i in range(34): sd = r.choice((-1, 1)); c = r.choice(["#3DF5D0", "#5BC8FF", "#C77DFF"]); sphere((sd * r.uniform(3.9, 7.2), -2.6 + r.uniform(-.4, .4), r.uniform(.4, 4.6)), r.uniform(.03, .075), mat("gl", c, emit=c, power=5), 12)
    shoot("trench")
ALL = ["kraken", "tentacle", "ship", "storm", "trench"]
if __name__ == "__main__":
    for n in (sys.argv[1:] or ALL): globals()[n]()

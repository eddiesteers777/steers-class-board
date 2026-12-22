"""Island Grab's picture: the islands (light tops, so the board can tint each land in its team's color), then the trees,
snow, volcano and ruins as a second picture that sits over the tint, and the harbor dock."""
import sys, os, json, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from lib import *
from mathutils import noise
D = json.load(open(os.path.join(OUT, "isles.json"))); K = 50.0; TILT = math.radians(33); C, S = math.cos(TILT), math.sin(TILT); TOP = .34
def wp(x, y, z=TOP):
    """Picture units to the world, for a point at height z (the camera looks down at a slant)."""
    return ((x - 500) / K, ((280 - y) / K - z * S) / C, z)
def setup(w, h, exposure=.1):
    s = reset(w, h, 90, True, exposure); studio(.75, "#EAF3FF", "#5C7FB0"); d = 40
    c = camera((0, -d * S, d * C), (0, 0, 0), ortho=20); sun = bpy.data.lights.new("s", "SUN"); sun.energy = 3.6; sun.angle = .05; sun.color = rgb("#FFF1D6")[:3]; o = bpy.data.objects.new("s", sun); s.collection.objects.link(o); aim_dir(o, (.55, -.35, -1)); return s
def aim_dir(o, d): o.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
def slab(poly, z0, z1, m, bev=.05, side=None):
    c = bpy.data.curves.new("r", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; sp = c.splines.new("POLY"); sp.points.add(len(poly) - 1)
    for i, p in enumerate(poly): a = wp(*p); sp.points[i].co = (a[0], a[1], 0, 1)
    sp.use_cyclic_u = True; c.extrude = (z1 - z0) / 2 - bev; c.bevel_depth = bev; c.bevel_resolution = 2; c.offset = -bev; o = bpy.data.objects.new("r", c); bpy.context.scene.collection.objects.link(o); o.location = (0, 0, (z0 + z1) / 2); c.materials.append(m); return o
TOPS = ["#F6EFDC", "#F7FAFF", "#E9E2DC", "#EDF3DF", "#EFEDE6", "#FBF0D3"]; SIDES = ["#D9B27A", "#A9C3DE", "#5A4541", "#8A6B45", "#9A8F80", "#D69A55"]
def landmat(g):
    m = mat("top%d" % g, TOPS[g], rough=.85, bump=.35, bscale=5, var=.07); n = m.node_tree; p = n.nodes["Principled BSDF"]; src = p.inputs["Base Color"].links[0].from_socket
    geo = n.nodes.new("ShaderNodeNewGeometry"); x = n.nodes.new("ShaderNodeSeparateXYZ"); r = n.nodes.new("ShaderNodeMapRange"); r.inputs[1].default_value = .35; r.inputs[2].default_value = .75; mx = n.nodes.new("ShaderNodeMixRGB"); mx.inputs[1].default_value = rgb(SIDES[g])
    n.links.new(geo.outputs["Normal"], x.inputs[0]); n.links.new(x.outputs[2], r.inputs[0]); n.links.new(r.outputs[0], mx.inputs[0]); n.links.new(src, mx.inputs[2]); n.links.new(mx.outputs[0], p.inputs["Base Color"]); return m
def lands(catch=False):
    ms = [landmat(g) for g in range(6)]
    for l in D["lands"]:
        o = slab(l["p"], -.12, TOP, ms[l["g"]])
        if catch: o.is_shadow_catcher = True
def base(): setup(2000, 1120); lands(); shoot("isles-land")
# ---- decorations: small, low and near the edges, so the troop number in the middle stays clear
def at(x, y): e = empty(wp(x, y)); return e
def palm(e, h, m, rnd):
    t, lf = m; lean = rnd.uniform(-.18, .18); curve([[(0, 0, 0, 1), (lean * .3, 0, h * .5, .8), (lean, 0, h, .6)]], .035, t, False, e)
    for i in range(7): a = i / 7 * TAU + rnd.random(); r = h * .62; curve([[(lean, 0, h, .5), (lean + math.cos(a) * r * .5, math.sin(a) * r * .5, h + .09, 1.5), (lean + math.cos(a) * r, math.sin(a) * r, h - .1, .15)]], .038, lf, False, e)
def pine(e, h, m, snow):
    cyl((0, 0, h * .12), .03, h * .25, m[0], parent=e, seg=12)
    for i in range(3): cyl((0, 0, h * (.3 + i * .24)), h * (.3 - i * .07), h * .34, m[1], bevel=0, seg=20, parent=e, r2=.01); cyl((0, 0, h * (.38 + i * .24)), h * (.2 - i * .05), h * .2, snow, bevel=0, seg=20, parent=e, r2=.01)
def bush(e, r, m, rnd):
    for i in range(4): sphere((rnd.uniform(-r, r) * .7, rnd.uniform(-r, r) * .5, r * .5), r * rnd.uniform(.55, .8), m, 20, e)
def rockat(e, r, m, seed, tall=1.0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); o = ob(); v0 = Vector((seed * 7.3, seed * 3.1, seed))
    for v in o.data.vertices: k = 1 + .5 * noise.noise(v.co * 1.4 + v0) + .2 * noise.noise(v.co * 3.7 + v0); v.co = v.co * k
    o.scale = (r, r, r * tall); return _done_(o, m, e)
def _done_(o, m, e): o.data.materials.append(m); [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.parent = e; return o
def peak(e, r, h, m, snow, seed):
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=1, radius2=0.02, depth=1, location=(0, 0, .5)); o = ob(); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=5); bpy.ops.object.mode_set(mode="OBJECT"); v0 = Vector((seed, 2 * seed, 0))
    for v in o.data.vertices:
        t = v.co.z + .5; k = 1 + .5 * noise.noise(v.co * 2.6 + v0) * (1 - t * .5); v.co.x *= k; v.co.y *= k
    o.data.materials.append(snow); [setattr(p, "material_index", 1 if p.center.z + .5 > .55 + .16 * noise.noise(p.center * 5) else 0) for p in o.data.polygons]; o.data.materials.append(snow); o.data.materials[0] = m; o.location = (0, 0, h / 2); o.scale = (r, r, h); [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.parent = e; return o
def deco():
    s = setup(2000, 1120); lands(True); rnd = random.Random(5)
    bark = mat("bark", "#8A6239", rough=.9); leaf = mat("leaf", "#3FA34D", rough=.55); jung = mat("jung", "#1F8A4C", rough=.6, var=.15); pn = mat("pine", "#2E7D6B", rough=.7); snow = mat("snow", "#FFFFFF", rough=.6); ice = mat("ice", "#BFE6FF", rough=.15, coat=1); rk = mat("rk", "#7D8694", rough=.9, bump=.4); dk = mat("dk", "#4A3A3C", rough=.9, bump=.4); lava = mat("lava", "#FF4A00", emit="#FF3A00", power=1.1); st = mat("stone", "#C9C2B4", rough=.85, bump=.3); red = mat("red", "#D8433B", rough=.5); wood = mat("wood", "#7A5230", rough=.8); sandst = mat("sst", "#E3B565", rough=.85, bump=.2); cac = mat("cac", "#4C9A4E", rough=.6); wht = mat("wht", "#F8F6F0", rough=.5); gl = mat("glow", "#FFE08A", emit="#FFD46A", power=4)
    from math import hypot
    def spots(i, n, near=0, edge=9, keep=30, apart=17):
        """Points on land i away from its number, its edge and each other."""
        L = D["lands"][i]; P = L["p"]; xs = [p[0] for p in P]; ys = [p[1] for p in P]; out = []
        def ins(x, y):
            c = False
            for (x1, y1), (x2, y2) in zip(P, P[1:] + P[:1]):
                if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
            return c
        def dist(x, y): return min(hypot(x - p[0], y - p[1]) for p in P)
        for _ in range(4000):
            x, y = rnd.uniform(min(xs), max(xs)), rnd.uniform(min(ys), max(ys)); dx, dy = x - L["x"], y - L["y"]
            if ins(x, y) and dist(x, y) > edge and hypot(dx, dy) > keep and not (abs(dx) < 34 and 0 < dy < 34) and all(hypot(x - a, y - b) > apart for a, b in out): out.append((x, y))
            if len(out) == n: break
        if not out:   # a tight land: the best corner there is
            out = [max(((rnd.uniform(min(xs), max(xs)), rnd.uniform(min(ys), max(ys))) for _ in range(3000)), key=lambda q: -1 if not ins(*q) else min(dist(*q) * 1.6, hypot(q[0] - L["x"], q[1] - L["y"]) - (8 if q[1] > L["y"] else 0)))]
        return sorted(out, key=lambda p: p[1])
    for i, l in enumerate(D["lands"]):
        g, nm = l["g"], l["nm"]
        if g == 0:
            for p in spots(i, 4): palm(at(*p), rnd.uniform(.5, .72), (bark, leaf), rnd)
        elif g == 1:
            if nm == "Snowcap":
                for j, p in enumerate(spots(i, 2, keep=33, apart=26)): peak(at(*p), .42 - j * .1, .95 - j * .25, rk, snow, j + 2)
            for p in spots(i, 2 if nm == "Snowcap" else 3): (pine(at(*p), rnd.uniform(.5, .7), (bark, pn), snow) if rnd.random() < .7 else rockat(at(*p), .13, ice, rnd.random() * 9, 1.5))
        elif g == 2:
            if nm == "The Crater":
                x, y = spots(i, 1, keep=36, edge=16)[0]; e = at(x, y); cyl((0, 0, .32), .5, .64, dk, bevel=.02, seg=48, parent=e, r2=.2); cyl((0, 0, .645), .17, .02, lava, bevel=0, parent=e); curve([[(.05, -.16, .64, 1), (.1, -.33, .4, 1.1), (.16, -.5, .04, 1.4)]], .05, lava, False, e)
            for p in spots(i, 3): (rockat(at(*p), rnd.uniform(.12, .2), dk, rnd.random() * 9, 1.1) if rnd.random() < .65 else cyl((0, 0, .008), .13, .016, lava, bevel=0, seg=20, parent=at(*p)))
        elif g == 3:
            for p in spots(i, 5, apart=15): (bush(at(*p), rnd.uniform(.13, .2), jung, rnd) if rnd.random() < .55 else palm(at(*p), rnd.uniform(.42, .6), (bark, jung), rnd))
        elif g == 4:
            sp = spots(i, 3, apart=24, edge=12)
            if nm == "Lighthouse":
                e = at(*sp[0]); [cyl((0, 0, .1 + k * .2), .15 - k * .012, .2, (red, wht)[k % 2], bevel=.005, seg=32, parent=e, r2=.138 - k * .012) for k in range(5)]; cyl((0, 0, 1.06), .07, .12, gl, parent=e); cyl((0, 0, 1.17), .11, .1, red, bevel=0, parent=e, r2=.01)
            elif nm == "Shipwreck":
                e = at(*sp[0]); e.rotation_euler = (.35, .1, .4); box((0, 0, .1), (.7, .24, .16), wood, parent=e, bevel=.05); cyl((.05, 0, .4), .025, .7, wood, parent=e, seg=12); box((.05, 0, .5), (.34, .012, .26), wht, parent=e, bevel=.002)
            elif nm == "Cannon Hill":
                e = at(*sp[0]); e.rotation_euler = (0, 0, .6); cyl((0, 0, .16), .07, .42, dk, (0, math.pi / 2 - .25, 0), parent=e, r2=.055); [cyl((-.08, s_ * .09, .09), .09, .03, wood, (math.pi / 2, 0, 0), parent=e, seg=24) for s_ in (-1, 1)]
            for p in (sp if nm == "The Ruins" else sp[1:]):
                e = at(*p)
                if rnd.random() < .7 or nm == "The Ruins": h = rnd.uniform(.25, .5); cyl((0, 0, h / 2), .06, h, st, parent=e, seg=16); box((0, 0, .02), (.19, .19, .05), st, parent=e); (box((0, 0, h + .02), (.18, .18, .05), st, parent=e) if rnd.random() < .6 else None)
                else: bush(e, .13, leaf, rnd)
        else:
            sp = spots(i, 3, apart=22, edge=12)
            if nm == "Sun Temple":
                e = at(*spots(i, 1, keep=38, edge=17)[0]); e.rotation_euler = (0, 0, .5); [box((0, 0, .07 + k * .13), (.68 - k * .15, .68 - k * .15, .13), sandst, parent=e, bevel=.008) for k in range(4)]; sphere((0, 0, .6), .08, gl, 20, e)
            for p in sp:
                e = at(*p)
                if rnd.random() < .7: h = rnd.uniform(.3, .46); curve([[(0, 0, 0, 1), (0, 0, h, 1)], [(0, 0, h * .45, .8), (.13, 0, h * .5, .8), (.14, 0, h * .85, .7)], [(0, 0, h * .3, .8), (-.12, 0, h * .36, .8), (-.12, 0, h * .65, .7)]], .055, cac, False, e)
                else: rockat(e, .12, sandst, rnd.random() * 9)
    shoot("isles-deco")
def harbor():
    s = reset(420, 420, 90, True, .1); studio(.75, "#EAF3FF", "#5C7FB0"); camera((0, -40 * S, 40 * C), (0, 0, .1), ortho=2.5); sun = bpy.data.lights.new("s", "SUN"); sun.energy = 3.6; sun.angle = .05; o = bpy.data.objects.new("s", sun); s.collection.objects.link(o); aim_dir(o, (.55, -.35, -1))
    sand = mat("sand", "#F3DFB2", rough=.9, bump=.3, var=.06); wood = mat("w", "#9A6B3F", rough=.75, bump=.3); st = mat("st", "#DDE5F2", rough=.6)
    e = empty(); r = rockat(e, .95, sand, 3, .2); r.location = (0, .05, 0)
    for i in range(7): box((-.42 + i * .14, -.82, .16), (.125, .62, .045), wood, parent=e, bevel=.01)
    [cyl((x, y, .06), .04, .34, wood, parent=e, seg=14) for x in (-.46, .46) for y in (-.6, -1.08)]
    cyl((0, .1, .23), .56, .1, st, parent=e, bevel=.03); torus((0, .1, .28), .5, .035, gold(), parent=e)
    shoot("harbor")
if __name__ == "__main__":
    for n in (sys.argv[1:] or ["base", "deco", "harbor"]): globals()[n]()

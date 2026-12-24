"""The seven submarines (one per vault skin), their propeller, the leader's crown and a coin."""
import sys; from lib import *
SK = {"steel": ("#1D4FB8", "#9CC4EE"), "ocean": ("#0A86A6", "#5FD4E8"), "jungle": ("#1C7A4B", "#7BE0A6"), "lava": ("#7E1717", "#FF9A32"), "gold": ("#E09A12", "#FFE9B5"), "galaxy": ("#33187A", "#BF96FF"), "diamond": ("#7FC4EE", "#F2FBFF")}
def paint(k, c):
    m = mat("hull", c, 0.25, 0.28, 1.0); n = m.node_tree; p = n.nodes["Principled BSDF"]; N = n.nodes.new; L = n.links.new
    if k in ("steel", "ocean"): return m
    t = N("ShaderNodeTexCoord").outputs["Object"]
    if k == "gold": p.inputs["Metallic"].default_value = 1.0; p.inputs["Roughness"].default_value = 0.2
    if k == "jungle":
        z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 2.1; z.inputs["Detail"].default_value = 1; L(t, z.inputs["Vector"]); r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.interpolation = "CONSTANT"; e.elements[0].color = rgb("#0F5A36"); e.elements[1].position = 0.47; e.elements[1].color = rgb("#239358"); q = e.elements.new(0.58); q.color = rgb("#5FBF6B"); L(z.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs["Base Color"])
    if k == "lava":
        v = N("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 2.6; L(t, v.inputs["Vector"]); r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].color = rgb("#FFC24A"); e.elements[1].position = 0.09; e.elements[1].color = (0, 0, 0, 1); q = e.elements.new(0.035); q.color = rgb("#FF5A12"); L(v.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = 2.2
    if k == "galaxy":
        z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 1.6; z.inputs["Detail"].default_value = 4; L(t, z.inputs["Vector"]); r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].position = 0.35; e.elements[0].color = rgb("#1C0E52"); e.elements[1].position = 0.7; e.elements[1].color = rgb("#A24BD8"); q = e.elements.new(0.52); q.color = rgb("#3B2A9E"); L(z.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs["Base Color"])
        v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 7; L(t, v.inputs["Vector"]); s = N("ShaderNodeMapRange"); s.inputs[1].default_value = 0.13; s.inputs[2].default_value = 0.06; s.inputs[3].default_value = 0; s.inputs[4].default_value = 5; L(v.outputs[0], s.inputs[0]); p.inputs["Emission Color"].default_value = (1, 1, 1, 1); L(s.outputs[0], p.inputs["Emission Strength"])
    if k == "diamond": p.inputs["Metallic"].default_value = 0.75; p.inputs["Roughness"].default_value = 0.08
    return m
def lights(warm=False):
    studio(0.8, "#FFF3D6", "#6B4A22") if warm else studio(0.75); area((-3, -4, 5), (0, 0, 0), 420, 2.6, "#FFF6E6"); area((4, -1, 2.5), (0, 0, 0), 190, 2, "#8FC4FF"); area((0, 3, 4), (0, 0, 0), 330, 3, "#BFE2FF"); area((-1, -4, -3), (0, 0, 0), 60, 3, "#4FA3D8")
def sub(k):
    c, r = SK[k]; reset(640, 512, 90); lights(); e = empty(rot=(0, 0, math.radians(-10)))
    hull = paint(k, c); trim = mat("trim", r, 0.85, 0.24, 0.6); dark_ = mat("dark", "#16233F", 0.6, 0.4)
    h = sphere((0, 0, 0), (1.32, 0.9, 0.95), hull, 96, e)
    if k == "diamond":
        bpy.data.objects.remove(h); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); h = ob(); h.scale = (1.32, 0.9, 0.95); h.data.materials.append(hull); h.parent = e
    # seams round the hull, the tail cone and its shroud
    for x in (-0.86, 0.86): q = math.sqrt(1 - (x / 1.32) ** 2); torus((x, 0, 0), 1, 0.035, trim, (0, math.pi / 2, 0), e, (0.95 * q + .005, 0.9 * q + .005, 1))
    cyl((1.36, 0, 0), 0.36, 0.42, trim, (0, math.pi / 2, 0), 0.05, parent=e, r2=0.17)
    for a in (0, 90, 180, 270):
        f = prism([(0, 0), (0.42, 0.12), (0.5, 0.62), (0.2, 0.66)], 0.07, trim, (1.12, 0, 0), bevel=0.03, parent=e); f.rotation_euler = (math.radians(a + (0 if a % 180 == 0 else 0)), 0, 0)
    # tower, hatch, periscope
    cyl((0.02, 0, 0.98), 0.4, 0.42, hull, bevel=0.09, parent=e, r2=0.34); torus((0.02, 0, 1.17), 0.33, 0.045, trim, parent=e); sphere((0.02, 0, 1.17), (0.3, 0.3, 0.13), dark_, 32, e)
    curve([[(0.2, 0, 1.1, 1), (0.2, 0, 1.36, 1), (0.17, 0, 1.46, 1), (0, 0, 1.48, 1), (-0.08, 0, 1.48, 1)]], 0.05, trim, parent=e); cyl((-0.1, 0, 1.48), 0.085, 0.1, trim, (0, math.pi / 2, 0), 0.02, parent=e); sphere((-0.15, 0, 1.48), 0.06, mat("eye", "#BFEFFF", 0, 0.05, 1, "#8FE3FF", 1.5), 24, e)
    # headlight and side fin
    cyl((-1.27, -0.12, -0.18), 0.17, 0.22, trim, (0, math.pi / 2, 0), 0.03, parent=e); sphere((-1.37, -0.12, -0.18), (0.06, 0.13, 0.13), mat("lamp", "#FFF3C8", 0, 0.2, 1, "#FFE39A", 6), 24, e)
    prism([(-0.32, 0), (0.3, 0), (0.42, -0.16), (-0.05, -0.16)], 0.5, trim, (0.35, -0.72, -0.62), (0.5, 0, 0), 0.05, e)
    # the big window: the student's face goes inside it on the page, so it is lit and empty
    y = -0.86
    cyl((-0.12, y + 0.16, 0), 0.72, 0.5, trim, (math.pi / 2, 0, 0), 0.05, 96, e); torus((-0.12, y - 0.1, 0), 0.665, 0.085, trim, (math.pi / 2, 0, 0), e)
    cyl((-0.12, y - 0.085, 0), 0.62, 0.02, mat("glass", "#D7F1FF", 0, 0.5, 0, "#CBEBFF", 0.55), (math.pi / 2, 0, 0), 0, 96, e)
    for i in range(12): a = i * TAU / 12 + .13; sphere((-0.12 + math.cos(a) * 0.665, y - 0.18, math.sin(a) * 0.665), 0.035, steel("#E8EEF8", 0.2), 16, e)
    camera((0, -9, 1.5), (0.06, 0, 0.3), 3.46); shoot("sub-" + k)
def glass():
    """What sits over the face: the window's curved shine, on nothing."""
    from PIL import Image, ImageDraw, ImageFilter
    S = 512; a = Image.new("L", (S, S), 0); d = ImageDraw.Draw(a); d.ellipse((46, 34, 380, 300), fill=150); b = Image.new("L", (S, S), 0); ImageDraw.Draw(b).ellipse((66, 96, 470, 420), fill=255); a.paste(0, (0, 0), b); a = a.filter(ImageFilter.GaussianBlur(5))
    d = ImageDraw.Draw(a); g = Image.new("L", (S, S), 0); ImageDraw.Draw(g).ellipse((372, 372, 412, 398), fill=120); g = g.filter(ImageFilter.GaussianBlur(5)); a = Image.composite(Image.new("L", (S, S), 130), a, g)
    rim = Image.new("L", (S, S), 0); ImageDraw.Draw(rim).ellipse((4, 4, S - 4, S - 4), fill=255); inn = Image.new("L", (S, S), 0); ImageDraw.Draw(inn).ellipse((26, 34, S - 26, S - 14), fill=255); inn = inn.filter(ImageFilter.GaussianBlur(16))
    im = Image.new("RGBA", (S, S), (8, 30, 66, 0)); sh = Image.eval(inn, lambda v: 255 - v); from PIL import ImageChops
    im.putalpha(ImageChops.multiply(sh, rim).point(lambda v: int(v * .6))); w = Image.new("RGBA", (S, S), (255, 255, 255, 0)); w.putalpha(ImageChops.multiply(a, rim)); im.alpha_composite(w); im.save(os.path.join(OUT, "glass.png"))
def prop():
    reset(128, 384, 60); lights(True); g = gold(0.25)
    for a in (0, 120, 240): o = sphere((0, 0, 0), (0.06, 0.2, 0.5), g, 32); o.rotation_euler = (math.radians(a), 0, 0.5); o.location = (0, math.sin(math.radians(a)) * -0.48, math.cos(math.radians(a)) * 0.48)
    sphere((0, 0, 0), (0.16, 0.14, 0.14), g, 32); camera((0, -9, 0), (0, 0, 0.1), 2.3); shoot("prop")
def crown():
    reset(320, 256, 90); lights(True); g = gold(0.18); n = 5
    vs = []
    import bmesh; N = 60; bm = bmesh.new(); lo = []; hi = []
    for i in range(N): a = TAU * i / N; z = 0.42 + 0.5 * (abs(((i / N * n * 1.0) % 1) - 0.5) * 2) ** 1.15; lo.append(bm.verts.new((math.cos(a) * 0.8, math.sin(a) * 0.8, 0))); hi.append(bm.verts.new((math.cos(a) * 0.98, math.sin(a) * 0.98, z)))
    for i in range(N): bm.faces.new((lo[i], lo[(i + 1) % N], hi[(i + 1) % N], hi[i]))
    me = bpy.data.meshes.new("cr"); bm.to_mesh(me); o = bpy.data.objects.new("cr", me); bpy.context.scene.collection.objects.link(o); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = 0.07; _done = o.data.materials.append(g)
    for p in me.polygons: p.use_smooth = True
    b = o.modifiers.new("b", "BEVEL"); b.width = 0.015; b.segments = 2
    torus((0, 0, 0.04), 0.82, 0.075, g)
    for i in range(n): a = TAU * i / n; sphere((math.cos(a) * 1.0, math.sin(a) * 1.0, 0.97), 0.095, mat("j", "#FF4D6D", 0, 0.08, 1, "#FF4D6D", 0.3), 24)
    for i in range(10): a = TAU * i / 10 + .3; sphere((math.cos(a) * 0.87, math.sin(a) * 0.87, 0.2), 0.07, mat("j", ["#5EC8FF", "#6BE38A"][i % 2], 0, 0.08, 1, "#5EC8FF", 0.2), 20)
    o.rotation_euler[2] = 0; camera((0, -9, 2.6), (0, 0, 0.46), 2.4); shoot("crown")
def coin():
    reset(256, 256, 90); lights(True); g = gold(0.2); R = (math.pi / 2, 0, 0)
    cyl((0, 0, 0), 1, 0.2, g, R, 0.04, 96); torus((0, -0.1, 0), 0.88, 0.075, g, R)
    torus((0, -0.12, 0.42), 0.11, 0.045, g, R); box((0, -0.12, -0.02), (0.1, 0.1, 0.72), g, bevel=0.03); box((0, -0.12, 0.2), (0.44, 0.1, 0.09), g, bevel=0.03)
    curve([[(math.sin(a) * 0.48, -0.12, 0.05 - math.cos(a) * 0.48, 1) for a in [math.radians(x) for x in range(-78, 79, 12)]]], 0.06, g)
    camera((0, -9, 0), (0, 0, 0), 2.12); shoot("coin")
if __name__ == "__main__":
    W = sys.argv[1:] or list(SK) + ["glass", "prop", "crown", "coin"]
    for w in W: sub(w) if w in SK else globals()[w]()

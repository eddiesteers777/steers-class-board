"""Shared pieces for the Vault Raid board art (tools/raidart). Runs in Blender's Python module (pip install bpy)."""
import bpy, math, os, random
from mathutils import Vector, Matrix
OUT = os.environ.get("RAID_OUT", "/tmp/raidart")
Q = float(os.environ.get("RAID_Q", "1"))   # 0.3 for a quick look
os.makedirs(OUT, exist_ok=True)
TAU = math.tau

def rgb(h, a=1.0):
    h = h.lstrip("#"); f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)

def reset(w, h, samples=96, transparent=True, exposure=0.0, look="Khronos PBR Neutral"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r = s.render; r.engine = "CYCLES"; c = s.cycles; c.device = "CPU"
    c.samples = max(12, int(samples * Q)); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 4; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 4
    r.resolution_x, r.resolution_y = int(w * (1 if Q >= 1 else 0.5)), int(h * (1 if Q >= 1 else 0.5)); r.resolution_percentage = 100
    r.film_transparent = transparent; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = look; s.view_settings.exposure = exposure
    w_ = bpy.data.worlds.new("w"); s.world = w_; w_.use_nodes = True
    return s

def studio(strength=0.55, top="#DCE9FF", bottom="#1B2E5C"):
    """A sky-to-floor gradient plus soft boxes, so shiny things have something to reflect."""
    n = bpy.context.scene.world.node_tree; n.nodes.clear()
    o = n.nodes.new("ShaderNodeOutputWorld"); b = n.nodes.new("ShaderNodeBackground"); b.inputs[1].default_value = strength
    t = n.nodes.new("ShaderNodeTexCoord"); x = n.nodes.new("ShaderNodeSeparateXYZ"); m = n.nodes.new("ShaderNodeMapRange"); m.inputs[1].default_value = -0.6; m.inputs[2].default_value = 0.8
    ra = n.nodes.new("ShaderNodeValToRGB"); ra.color_ramp.elements[0].color = rgb(bottom); ra.color_ramp.elements[1].color = rgb(top)
    n.links.new(t.outputs["Generated"], x.inputs[0]); n.links.new(x.outputs[2], m.inputs[0]); n.links.new(m.outputs[0], ra.inputs[0]); n.links.new(ra.outputs[0], b.inputs[0]); n.links.new(b.outputs[0], o.inputs[0])

def aim(o, at): o.rotation_euler = (Vector(at) - o.location).to_track_quat("-Z", "Y").to_euler()
def area(loc, at, power, size, color="#FFFFFF"):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.size = size; l.color = rgb(color)[:3]
    o = bpy.data.objects.new("a", l); bpy.context.scene.collection.objects.link(o); o.location = loc; aim(o, at); return o
def point(loc, power, color="#FFC46B", r=0.1):
    l = bpy.data.lights.new("p", "POINT"); l.energy = power; l.shadow_soft_size = r; l.color = rgb(color)[:3]
    o = bpy.data.objects.new("p", l); bpy.context.scene.collection.objects.link(o); o.location = loc; return o
def camera(loc, at, ortho=None, lens=50):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.scene.collection.objects.link(o); o.location = loc; aim(o, at)
    if ortho: c.type = "ORTHO"; c.ortho_scale = ortho
    else: c.lens = lens
    c.clip_end = 500; bpy.context.scene.camera = o; return o

def mat(name, color, metal=0.0, rough=0.4, coat=0.0, emit=None, power=0.0, bump=0.0, bscale=8.0, var=0.0, trans=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; p = n.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb(color); p.inputs["Metallic"].default_value = metal; p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = 0.06; p.inputs["Transmission Weight"].default_value = trans
    if emit: p.inputs["Emission Color"].default_value = rgb(emit); p.inputs["Emission Strength"].default_value = power
    if bump or var:
        t = n.nodes.new("ShaderNodeTexCoord"); z = n.nodes.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = bscale; z.inputs["Detail"].default_value = 6; n.links.new(t.outputs["Object"], z.inputs["Vector"])
        if bump: b = n.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = 0.05; n.links.new(z.outputs[0], b.inputs["Height"]); n.links.new(b.outputs[0], p.inputs["Normal"])
        if var:
            h = n.nodes.new("ShaderNodeHueSaturation"); h.inputs["Color"].default_value = rgb(color); k = n.nodes.new("ShaderNodeMapRange"); k.inputs[1].default_value = 0.3; k.inputs[2].default_value = 0.7; k.inputs[3].default_value = 1 - var; k.inputs[4].default_value = 1 + var
            n.links.new(z.outputs[0], k.inputs[0]); n.links.new(k.outputs[0], h.inputs["Value"]); n.links.new(h.outputs[0], p.inputs["Base Color"])
    return m
def gold(rough=0.22): return mat("gold", "#FFC03A", 1.0, rough, bump=0.08, bscale=14)
def steel(c="#8E9BB5", rough=0.3): return mat("steel", c, 1.0, rough, bump=0.05, bscale=20)

def _done(o, m, smooth=True, bevel=0.0, seg=3, parent=None):
    if m: o.data.materials.append(m)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.harden_normals = False
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel: o.modifiers.new("wn", "WEIGHTED_NORMAL")
    if parent: o.parent = parent
    return o
def ob(): return bpy.context.active_object
def sphere(loc, scale, m, seg=64, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc, rotation=rot); o = ob(); o.scale = scale if hasattr(scale, "__len__") else (scale,) * 3; return _done(o, m, parent=parent)
def cyl(loc, r, d, m, rot=(0, 0, 0), bevel=0.02, seg=64, parent=None, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=d, location=loc, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2, depth=d, location=loc, rotation=rot)
    return _done(ob(), m, True, bevel, parent=parent)
def torus(loc, R, r, m, rot=(0, 0, 0), parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=20, location=loc, rotation=rot); o = ob(); o.scale = scale; return _done(o, m, parent=parent)
def box(loc, size, m, rot=(0, 0, 0), bevel=0.02, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = ob(); o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return _done(o, m, True, bevel, parent=parent)
def prism(pts, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02, parent=None):
    """A flat outline (x, z) given thickness along y."""
    n = len(pts); v = [(x, -depth / 2, z) for x, z in pts] + [(x, depth / 2, z) for x, z in pts]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new("p"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("p", me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    return _done(o, m, True, bevel, parent=parent)
def curve(paths, r, m, taper=True, parent=None):
    """Tubes along point lists; each point may carry its own thickness (x, y, z, k)."""
    c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True; c.resolution_u = 6
    for p in paths:
        s = c.splines.new("NURBS"); s.points.add(len(p) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(p))
        for i, q in enumerate(p): s.points[i].co = (*q[:3], 1); s.points[i].radius = q[3] if len(q) > 3 else (1 - 0.7 * i / max(1, len(p) - 1) if taper else 1)
    o = bpy.data.objects.new("c", c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.parent = parent; return o
def empty(loc=(0, 0, 0), rot=(0, 0, 0)): o = bpy.data.objects.new("e", None); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; return o
def coin_mesh(m):
    """One coin, made once and copied: a rim and a raised anchor-like cross in the middle."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.1, depth=0.022, location=(0, 0, -50)); o = ob(); _done(o, m, True, 0.004, 2); return o.data, o
def heap(center, rx, ry, h, n, m, gems=(), seed=1, size=1.0):
    """A mound of coins with a few jewels: coins lie along a dome, tipped a little at random."""
    rnd = random.Random(seed); src, o0 = coin_mesh(m); cx, cy, cz = center
    import bmesh; dome = sphere((cx, cy, cz - 0.03), (rx * 0.97, ry * 0.97, h * 0.95), m, 32); bm = bmesh.new(); bm.from_mesh(dome.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.02], context="VERTS"); bm.to_mesh(dome.data); bm.free()
    for i in range(n):
        a = rnd.random() * TAU; k = math.sqrt(rnd.random()); x = math.cos(a) * k; y = math.sin(a) * k; z = math.sqrt(max(0, 1 - k * k))
        o = bpy.data.objects.new("coin", src); bpy.context.scene.collection.objects.link(o); o.location = (cx + x * rx, cy + y * ry, cz + z * h + rnd.random() * 0.02); o.scale = (size,) * 3
        nrm = Vector((x / rx, y / ry, z / h)).normalized() + Vector((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), rnd.uniform(-.1, .4))); o.rotation_euler = nrm.to_track_quat("Z", "Y").to_euler()
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.004; b.segments = 2
    for i, (c, s) in enumerate(gems):
        a = rnd.random() * TAU; k = 0.25 + 0.6 * rnd.random(); x, y = math.cos(a) * k, -abs(math.sin(a) * k); z = math.sqrt(1 - k * k)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(cx + x * rx, cy + y * ry, cz + z * h + s * 0.45), rotation=(rnd.random() * 3, rnd.random() * 3, 0)); g = ob(); g.scale = (1, 1, 0.8)
        _done(g, mat("gem", c, 0.0, 0.05, 1.0, emit=c, power=0.35), smooth=False)
def shoot(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True); print("made", name, flush=True)

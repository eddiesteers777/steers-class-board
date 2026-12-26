/* Mock-up only (Dec 24 2026, not hosted): the fair island as it could really look, for pictures (shoot.mjs). The light, sky, sea, plants, materials, characters and the town across the water are the site's own
   modules, imported as they are; nothing in js/ is changed. The island itself (ground, beach, midway, plazas, pier) is here; each place on it is a file of its own (PIECES):
     art(names)     paints its signs on the shared sheet (js/hallKit.js sheet), returns the uv map its build() gets
     build(uv, o)   -> js/townKit.js kit() on the FAIR's map (plan.js), plus .plants [[kind, x, z, height, y, lean]]
     covers(x,z,p)  true where nothing grows (track, felt, floors), p: how much room round it
     floor(x,z)     the ground's height there if it is not the island's own (a pond, a hollow), or null
     life(L)        students: L.kid(look, pose, x, z, yaw (radians), y); L.kit: a kit for what they hold
     VIEWS          { name: { p: camera, t: looking at, fov } } */
import * as T from "/js/vendor/three.min.js?v=3";
import * as M from "/js/vendor/three.more.min.js?v=1";
import * as G from "/js/shape3d.js?v=2";
import * as Buddy from "/js/buddy.js?v=3";
import { makeStage } from "/js/stage3d.js?v=2";
import { sheet, halos } from "/js/hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMPS } from "/js/coastLight.js?v=8";
import { skins, flat, lathe, tube, ell, ground, guess, join } from "/js/coastSkin.js?v=10";
import { boulder, tower } from "/js/coastTower.js?v=12";
import { bag } from "/js/coastSkin.js?v=10";
import { heightAt } from "/js/coastMap.js?v=10";
import { makeSea } from "/js/seaWater.js?v=4";
import { createPlants } from "/js/outsidePlants.js?v=4";
import { makeCrowd } from "/js/crowd3d.js?v=3";
import { lookOf } from "/js/hubLook.js?v=4";
import { geo } from "/js/kid3d.js?v=5";
import { skyline } from "/js/rideFar.js?v=20";
import { kit, into, lampPost, bench, bunting, piling, post, worn, sag, STONE, COOL, SAND, NAVY, BRASS, WARM, CREAM, CEDAR, POST, ROPE, IRON, WHITE, dice, bulbs, timber, bent } from "/js/townKit.js?v=9";
import * as P from "/js/fairPlan.js?v=1";
import { openLand } from "/js/fairLand.js?v=7";
import * as F3 from "/js/fairFar.js?v=7";
import { LIGHT } from "/js/townMap.js?v=18";
const { rgb, tint, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN, smooth } = G, SEA = -46;
export const PIECES = ["gate", "midway", "rides", "wheel", "kart", "putt", "zip"];

export async function buildFair(canvas, o = {}) {
    const rest = async () => {}, W = o.w || innerWidth, H = o.h || innerHeight, dusk = !!o.dusk, S0 = makeStage(T, canvas, { shadows: false }), ren = S0.renderer, scene = new T.Scene(), world = new T.Group(); scene.add(world);
    ren.setPixelRatio(o.dpr || 1); ren.setSize(W, H, false); ren.info.autoReset = true; const cam = new T.PerspectiveCamera(50, W / H, 4, 26000);
    const want = o.only ? o.only.split(",") : PIECES, use = {}; for (const id of want) { try { use[id] = await import(`/js/fair${id[0].toUpperCase() + id.slice(1)}.js?v=1`); } catch (e) { if (!/Failed to fetch dynamically|Cannot find module/.test(String(e))) throw e; console.log("no piece yet: " + id); } } Object.assign(use, o.more || {});
    const each = Object.values(use), covers = (x, z, p = 0) => each.some((q) => q.covers && q.covers(x, z, p));
    const A = await makeLight(T, M, dusk ? 0.06 : 0.82, { flat: true, box: [[-1720, -70, -1320], [1720, 900, 1620]], ao: 2048 }); A.sunD.value.set(...G.unit(dusk ? [-0.86, 0.15, 0.36] : [0.56, 0.3, 0.76])); A.haze.value = 8200;
    const S = await skins(T, M, A, rest), stood = [], all = { lights: [], shines: [], plants: [] };
    const draw = (k, matS, keep = true) => { const s = k.b.solid(); if (s) { world.add(S.mesh(s, S.solid)); if (keep) stood.push(s); } const l = k.b.lamp(); if (l) world.add(S.mesh(l, S.lamp)); if (k.faces.length && matS) world.add(S.mesh(G.merge(k.faces), matS)); if (k.flags.length) world.add(S.mesh(G.merge(k.flags), S.flag)); all.shines.push(...k.shines); all.lights.push(...k.lights); all.plants.push(...(k.plants || [])); };
    const names = sheet(4096), uvs = {}; for (const [id, q] of Object.entries(use)) uvs[id] = q.art ? q.art(names) : {};

    const { kit: land, floorAt, plant, lawn } = openLand(use), D = P.landD;
    /* ---------- the places ---------- */
    const kits = []; for (const [id, q] of Object.entries(use)) if (q.build) { const t0 = performance.now(), k = q.build(uvs[id], { dusk }); kits.push(...(Array.isArray(k) ? k : [k])); console.log(id, Math.round(performance.now() - t0) + "ms", (Array.isArray(k) ? k : [k]).reduce((n, x) => n + x.b.by.solid.reduce((m, g) => m + g.i.length / 3, 0) + x.b.by.lamp.reduce((m, g) => m + g.i.length / 3, 0), 0) + " tris"); }
    all.plants.push(...plant(kits));
    await names.work(Infinity); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; draw(land, matS); kits.forEach((k) => draw(k, matS));

    /* ---------- the sea and the sky ---------- */
    const sea = await makeSea(T, A, { y: SEA, rest, shapes: stood, calm: true, air: { AIR, SUNNY }, close: [-260, 1000, 300, 1700], deck: dark(CEDAR, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [], blocks: [] }); world.add(sea.x); sea.tier(0);
    const sky = heaven3(T, A); scene.add(sky.x);
    /* ---------- what you see across the water: Anchor Harbor as js/rideFar.js draws it for the ferry, and the lighthouse, each where it really is from here (far.js) ---------- */
    if (!o.only || use.zip) {
        const town = new T.Group(), y = -F3.AT.yaw * D2R, [tx, tz] = F3.fromTown(0, 0), sky2 = skyline(); town.position.set(tx, 0, tz); town.rotation.y = y; world.add(town); const lit = (x, y2, z) => { const [a, c] = F3.fromTown(x, z); return [a, y2, c]; }, s = sky2.b.solid(), l = sky2.b.lamp(); if (s) town.add(S.mesh(s, S.solid)); if (l) town.add(S.mesh(l, S.lamp)); all.shines.push(...sky2.shines.map(([a, b, c, q, v, off]) => [...lit(a, b, c), q, v, off]));
        const g = new T.Group(), [lx, lz] = F3.fromTown(LIGHT.x, LIGHT.z); g.position.set(lx, 0, lz); world.add(g); const lb = bag(), own = bag(); tower(lb, [{ yaw: 0, tint: "#F2B33D", lit: 1 }], { u0: 0, u1: 0.001, v0: 0, v1: 0.001 }, own); for (const b of [lb, own]) { const s3 = b.solid(); if (s3) g.add(S.mesh(s3, S.solid)); const l3 = b.lamp(); if (l3) g.add(S.mesh(l3, S.lamp)); } all.shines.push([lx, 679, lz, 520, mul(WARM, 0.5), 0]);
    }

    /* ---------- what grows (js/outsidePlants.js) ---------- */
    const KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, spots = all.plants.map(([kd, x, z, h, y = 0, lean]) => ({ kind: KIND[kd] || kd, x, y: y || floorAt(x, z), z, h: h * ({ palm: 1.25, tree: 1.2, pine: 1.15 }[kd] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: false }));
    const plants = await createPlants(T, { spots, lawn, air: A, look: { AIR, SUNNY }, quality: o.plants || "high", calm: true, art: "/art/hall/" }); world.add(plants.group);

    /* ---------- students (js/crowd3d.js), made-up first names ---------- */
    const crowd = makeCrowd(T), sun = new T.DirectionalLight(dusk ? "#FF9E78" : "#FFD2A0", dusk ? 1.5 : 2.6), fill = new T.HemisphereLight(dusk ? "#8FA0E8" : "#B9CBF2", dusk ? "#B07A55" : "#8A6A5C", dusk ? 1.7 : 1.5); sun.position.set(A.sunD.value.x * 800, A.sunD.value.y * 800, A.sunD.value.z * 800); scene.add(sun, fill); scene.environment = S0.scene.environment; scene.environmentIntensity = 0.45;
    const L = { kit: kit(), Buddy, G, lookOf, look(seed, over = {}) { const q = Buddy.parse(Buddy.seedLook(seed)); return Buddy.stringify(Object.assign(q, over)); }, pose: (d = {}) => Object.assign(Buddy.poseAt("", 0, 1.2), d), at: (move, t = 0.5) => Buddy.poseAt(move, t, 1.2),
        kid(look, pose, x, z, yaw, y = 0) { const b = crowd.body(Buddy.validLook(look || "") ? look : lookOf(look), 0.4); b.set(pose || L.pose(), 1.2); b.mesh.position.set(x, y + 1, z); b.mesh.rotation.set(0, yaw, 0); world.add(b.mesh); return b; } };
    for (const q of each) if (q.life) q.life(L); if (!o.empty && !o.only) (await import("./life.js").catch(() => ({ life() {} }))).life(L); draw(L.kit, matS, false); world.updateMatrixWorld(true);

    /* ---------- soft lights in the air, light lying on the ground at dusk, the few real ones nearest the eye ---------- */
    const shine = halos(all.shines.length + 4); scene.add(shine.x); const glow = ([x, y, z]) => { all.shines.forEach(([a, b, c, s, v, off = 0], i) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), q = Math.min(off, d * 0.5) / d, u = dusk ? mul(v, 1.7) : v; shine.put(i, a + (x - a) * q, b + (y - b) * q, c + (z - c) * q, s * (0.35 + 0.65 * k) * (dusk ? 1.25 : 1), k < 1 ? mul(u, k) : u); }); shine.done(); };
    const poolX = dusk && (() => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;varying float k;void main(){p=uv*2.-1.;k=instanceMatrix[1][1];gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying float k;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.62,.3)*.3*k*pow(1.-r,1.8),1.);}" }), x = new T.InstancedMesh(geo(T, G.surf(1, 1, (u, v) => [u - 0.5, 0, 0.5 - v], [1, 1, 1], { round: false, flip: false })), m, all.lights.length), q = new T.Matrix4(); all.lights.forEach(([a, b, c, s], i) => { const r = 330 * Math.sqrt(s); void b; q.set(r, 0, 0, a, 0, s, 0, 2.6, 0, 0, r, c, 0, 0, 0, 1); x.setMatrixAt(i, q); }); x.frustumCulled = false; x.renderOrder = 5; scene.add(x); return x; })();
    const near = (x, z) => { const l = all.lights.map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3] * (dusk ? 1.5 : 0.7); } else A.lampK.value[i] = 0; } };
    await A.bake(ren, scene, world, [sky.x, sea.x, shine.x, ...(poolX ? [poolX] : [])], rest);

    /* ---------- the pictures ---------- */
    const VIEWS = Object.assign({
        aerial: { p: [700, 1500, 2750], t: [60, -80, 330], fov: 43, haze: 16000 }, top: { p: [0, 5200, 900], t: [0, 0, 20], fov: 40, haze: 26000 },
        arrive: { p: [-250, 190, 2230], t: [60, 215, 900], fov: 50 }, midway: { p: [30, 128, 900], t: [0, 190, -300], fov: 66 }, back: { p: [0, 520, -1500], t: [0, 60, 200], fov: 60 },
    }, ...each.map((q) => q.VIEWS || {}));
    function view(name, more = {}) {
        const v = Object.assign({}, typeof name === "string" ? VIEWS[name] : name, more); if (!v.p) throw new Error("no view called " + name + ": " + Object.keys(VIEWS)); A.haze.value = v.haze || 8200; cam.fov = v.fov || 56; cam.position.set(...v.p); cam.up.set(...(v.up || [0, 1, 0])); cam.lookAt(...v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const dx = v.t[0] - v.p[0], dz = v.t[2] - v.p[2], dl = Math.hypot(dx, dz) || 1, ahead = Math.min(dl * 0.5, 260); near(v.p[0] + (dx / dl) * ahead, v.p[2] + (dz / dl) * ahead); glow(v.p); plants.update(1.2, { x: v.p[0], z: v.p[2], yaw: Math.atan2(dx, dz) }); sea.tick(0, 7.3, { x: v.p[0], y: v.p[1], z: v.p[2] }, { here: true }); S.flag.uniforms.wt.value = 1.7;
        ren.render(scene, cam); const i = ren.info; return { calls: i.render.calls, tris: i.render.triangles };
    }
    const project = (at) => { const q = new T.Vector3(...at).project(cam); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H, q.z]; };
    return { view, VIEWS, project, cam, ren, scene };
}
void into; void NAVY; void BRASS; void CREAM; void IRON; void WHITE; void ell; void join; void guess;

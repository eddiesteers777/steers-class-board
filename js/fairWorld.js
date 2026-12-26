/* ==========================================
   Anchor Board — the world of Fairwinds, the fair's island (Dec 24 2026, QUEUE 387): the ground and its pier, the lit gate, the midway, the carousel and the big wheel, the slide, the swings and the bandstand,
   the kart track, the putt-putt course and the zip line's station, in the late sun of the town (js/coastLight.js), with the sea round it and Anchor Harbor and the lighthouse across the water. No students in it,
   and no games yet. Everything is on the fair's own map (js/fairPlan.js: a student stands 97 tall, 0, 0 is the middle of the island, z toward the pier).
     the ground                    js/fairLand.js          the gate            js/fairGate.js        the midway     js/fairMidway.js
     the wheel and the carousel    js/fairWheel.js         slide, swings       js/fairRides.js       the karts      js/fairKart.js
     putt-putt                     js/fairPutt.js          the zip line        js/fairZip.js, its numbers js/fairRide.js

   openFairWorld(T, o) -> { scene, world, only, A, solid, floorAt, seats, tier(k), tick(dt, t, P), hold(on), ready(points), end(), info() }
   o: { ren, calm, rank (0 High, 1 Medium, 2 Low), rest() (let the page breathe; it rejects when told to stop), ink(sheet) (paint a picture sheet a little at a time) }
     solid                [[x, z, r]]: what you walk round
     floorAt(x, z)        how high you stand there (the pier and the walks 0; under 0 in the water)
     seats { out, home }  the two empty swing seats. x: its origin is the line's own point, it flies toward its own +z; at(u): puts it there (js/fairRide.js seat), swaying a little unless calm. out rests at 1, home at 0
     only.on(true)        from then on only what is in view is drawn, and what is far off more simply (until then everything is drawn whole, so the first picture has it all on the card)
     tier(k)              the level while it is open     hold(on): while a ride is on. Nothing is ever made after opening, so there is nothing to wait with: it only keeps the plants from being laid out anew
     tick(dt, t, P)       one moment. P: { x, y, z: where the picture is taken from, look: which way (radians) }
     ready(points)        a promise: the views from these places [[x, z]] have been drawn once (into one dot of the picture), so the first step does not stutter
     info()               { tris, calls: of the last picture, made: how many cells there are, near: how many of them are up close, eased: how often a version was made simpler to stay under MOST, points: how many points they have }
   How it stays light (js/fairSkin.js): everything that stands still is sorted into about thirty cells that weigh about the same. Each is one mesh of what is solid (and there are a few for the lights, the cloth and
   the signs), with four versions of itself. A cell is left out when it is out of view, and drawn in the version that is off by about a dot and a half on the screen from as far away as it is.
   Nothing in here saves or fetches a thing about a student.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMPS } from "./coastLight.js?v=7";
import { skins, bag, place } from "./coastSkin.js?v=9";
import { makeSea } from "./seaWater.js?v=3";
import { createPlants } from "./outsidePlants.js?v=4";
import { skyline } from "./rideFar.js?v=16";
import { kartFar } from "./kartFar.js?v=1";
import { tower } from "./coastTower.js?v=11";
import { LIGHT } from "./townMap.js?v=16";
import { WARM, CEDAR } from "./townKit.js?v=8";
import { onPier, WHEEL, CAROUSEL } from "./fairPlan.js?v=1";
import * as Far from "./fairFar.js?v=6";
import { seat } from "./fairRide.js?v=1";
import { LOOSE, chop, cells, lodJoin, boxOf } from "./fairSkin.js?v=6";
import { laying } from "./fairLand.js?v=6";
import * as gate from "./fairGate.js?v=6";
import * as midway from "./fairMidway.js?v=6";
import * as rides from "./fairRides.js?v=6";
import * as wheel from "./fairWheel.js?v=6";
import * as kart from "./fairKart.js?v=9";
import * as putt from "./fairPutt.js?v=7";
import * as zip from "./fairZip.js?v=6";
const { rgb, dark, mul, unit, turned, WORLD, TAU, clamp } = G;
const SEA = -46, PLACES = { gate, midway, rides, wheel, kart, putt, zip };
/** What the sun's shadows cover: the island and its pier. */
const BOX = [[-1720, -70, -1320], [1720, 900, 1700]];
/** How finely shapes are made at each level (js/shape3d.js detail). */
const FINE = [1, 0.62, 0.45], Q = ["high", "medium", "low"], KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, TALL = { palm: 1.25, tree: 1.2, pine: 1.15 };
/** From how far off a cell is drawn in its second, third and fourth version, at each level; where the plants with fewer leaves begin, and how far off a bush is still drawn. */
const STEPS = [[380, 950, 2300], [330, 800, 2000], [260, 640, 1600]], LEAFY = [640, 480, 0], BUSHY = [1500, 1200, 950];
/** No picture of the island has more triangles than this at each level; what is left of 420, 320 and 220 thousand is for the students in it. A view that would be over it gets simpler versions, those first where it shows least. */
const MOST = [385e3, 290e3, 198e3];
/** How fast they turn (radians a second), and how far round they stand for somebody who asked for less motion. */
const SPIN = { rim: [0.05, 0], top: [0.24, wheel.SPIN], swings: [0.36, rides.SWUNG] };

export async function openFairWorld(T, o) {
    const scene = new T.Scene(), world = new T.Group(), ends = [], { calm } = o; scene.add(world);
    let dead = false, rank = o.rank || 0, last = performance.now(); const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    /** Let the page breathe, but not after every little thing. */
    const rest = async () => { await o.rest(); last = performance.now(); }, breathe = () => (performance.now() - last > 14 ? rest() : null);
    try {
        const A = await makeLight(T, M, 0.82, { flat: true, box: BOX, ao: rank ? 1024 : 2048 }); ends.push(() => A.end()); A.lvl.value = rank; A.haze.value = 8200; A.sunD.value.set(...unit([0.56, 0.3, 0.76])); await rest();
        const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();
        const made = (f) => { const was = G.detail(FINE[rank]); try { return f(); } finally { G.detail(was); } }, shines = [], lights = [], solid = [], plantsAt = [];
        /** Everything a gen makes, a piece at a time. */
        const slowly = async (gen) => { for (;;) { const q = made(() => gen.next()); if (q.done) return q.value; await breathe(); } };

        /* ---------- the signs: one sheet, smaller below High ---------- */
        const size = [3072, 2048, 2048][rank], names = sheet(size), k0 = size / 4096, small = { put: (w, h, draw) => names.put(Math.round(w * k0), Math.round(h * k0), (g, W, H) => { g.scale(W / w, H / h); draw(g, w, h); }) }, uv = {}; ends.push(() => names.end());
        for (const [id, q] of Object.entries(PLACES)) uv[id] = q.art ? q.art(small) : {}; await rest(); await o.ink(names); await rest(); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = [8, 4, 1][rank];

        /* ---------- every place, a piece at a time ---------- */
        await slowly(putt.measure()); const land = await slowly(laying(PLACES)), kits = [], moves = []; for (const [id, q] of Object.entries(PLACES)) kits.push(...[await slowly(q.pieces(uv[id], { moves, empty: true }))].flat());
        plantsAt.push(...land.plant(kits)); kits.push(land.kit); await breathe();
        const note = (k, [x, y, z] = [0, 0, 0]) => { shines.push(...k.shines.map((q) => [q[0] + x, q[1] + y, q[2] + z, ...q.slice(3)])); lights.push(...k.lights.map((q) => [q[0] + x, q[1] + y, q[2] + z, q[3]])); solid.push(...k.solid.map((q) => [q[0] + x, q[1] + z, q[2]])); }; for (const k of kits) { note(k); plantsAt.push(...(k.plants || [])); }

        /* ---------- sorted into cells ---------- */
        const all = [], loose = LOOSE[rank], cars = {}; let points = 0;
        /** One mesh with its versions, in g; box: where it is seen, if not where its points say (something that turns). */
        const cell = (shapes, m, { g = world, box = null, grow = 6, far = false, name = "", keep = null } = {}) => {
            const j = lodJoin(shapes, loose); if (!j) return null; points += j.p.length / 3; const x = S.mesh(j, m), b = box || j.box; if (j.a) x.geometry.setAttribute("arm", new T.BufferAttribute(j.a, 1)); if (keep) keep.push(j); x.name = name; x.frustumCulled = false; if (g === world) x.matrixAutoUpdate = false; g.add(x);
            const c = { x, runs: j.runs, box: [b[0] - grow, b[1] - grow, b[2] - grow, b[3] + grow, b[4] + grow, b[5] + grow], lv: 0, now: 0, d: 0, far }; x.geometry.setDrawRange(...j.runs[0]); all.push(c); return c;
        };
        const inCells = async (list, m, most, wide, o2) => { let l = []; for (const g of list) { l.push(...chop(g, 340)); await breathe(); } const parts = cells(l, most, wide); await breathe(); for (const p of parts) { cell(p, m, o2); await breathe(); } return parts.length; };
        const of = (f) => kits.flatMap(f), wet = [...land.kit.b.by.solid, ...kits[kits.length - 2].b.by.solid].filter((g) => boxOf(g.p)[1] < 6); await breathe();   // what stands in the water or hangs over it: the water finds its foam by it
        await inCells(of((k) => k.b.by.solid), S.solid, [60000, 46000, 34000][rank], 820, { name: "solid" }); await inCells(of((k) => k.b.by.lamp), S.lamp, [16000, 12000, 9000][rank], 1200, { name: "lamp" }); await inCells(of((k) => k.flags), S.flag, 9000, 2200, { name: "cloth", grow: 14 }); cell(of((k) => k.faces), matS, { name: "signs" }); await breathe();

        /* ---------- what turns: the wheel's rim, its gondolas (they stay upright), the carousel's top, the swings ---------- */
        const spun = {}, own = (id, k, at, box) => { const g = new T.Group(); g.position.set(...at); world.add(g); spun[id] = g; for (const [list, m, n] of [[k.b.by.solid, S.solid, "solid"], [k.b.by.lamp, S.lamp, "lamp"], [k.faces, matS, "signs"], [k.flags, S.flag, "cloth"]]) cell(list, m, { g, box, name: id + " " + n }); note(k, at); }, round = ([x, y, z], r, lo, hi) => [x - r, y + lo, z - r, x + r, y + hi, z + r];
        for (const { id, k } of moves) {
            if (id === "rim") own(id, k, [WHEEL.x, WHEEL.hub, WHEEL.z], [WHEEL.x - 360, WHEEL.hub - 360, WHEEL.z - 130, WHEEL.x + 360, WHEEL.hub + 360, WHEEL.z + 130]);
            if (id === "top") own(id, k, [CAROUSEL.x, 0, CAROUSEL.z], round([CAROUSEL.x, 0, CAROUSEL.z], 172, 0, 280));
            if (id === "swings") own(id, k, [rides.SWINGS.x, 0, rides.SWINGS.z], round([rides.SWINGS.x, 0, rides.SWINGS.z], rides.SWINGS.r + 24, 60, 340));
            if (id === "cars") { // all of them in one go: each point knows which gondola it is on, and the shader carries it round
                const [px, py, pz] = wheel.pivotOf(0, 0), arm0 = Math.atan2(px, py - WHEEL.hub), R = Math.hypot(px, py - WHEEL.hub), go = (cars.go = { value: 0 }), with2 = (m) => { const q = new T.ShaderMaterial({ uniforms: Object.assign({ go }, m.uniforms), vertexShader: m.vertexShader.replace("void main(){", "attribute float arm;uniform float go;void main(){").replace("vec4(position,1.)", `vec4(position+vec3(sin(arm+go),cos(arm+go),0.)*${R.toFixed(2)},1.)`), fragmentShader: m.fragmentShader }); ends.push(() => q.dispose()); return q; };
                const g = new T.Group(); g.position.set(WHEEL.x, WHEEL.hub, WHEEL.z + pz); world.add(g); const lists = { solid: [], lamp: [] }; k.forEach((q, i) => { const a = arm0 + (i * TAU) / wheel.N; for (const n of ["solid", "lamp"]) for (const p of q.b.by[n]) lists[n].push({ ...p, a: new Float32Array(p.p.length / 3).fill(a) }); });
                for (const n of ["solid", "lamp"]) cell(lists[n], with2(S[n]), { g, box: [WHEEL.x - 400, WHEEL.hub - 420, WHEEL.z - 40, WHEEL.x + 400, WHEEL.hub + 370, WHEEL.z + 100], name: "cars " + n });
            } await breathe();
        }
        const turn = {}; for (const id in SPIN) turn[id] = SPIN[id][1]; const spin = (dt) => { for (const id in SPIN) { if (!calm) turn[id] = (turn[id] + SPIN[id][0] * dt) % TAU; const g = spun[id]; if (!g) continue; if (id === "rim") { g.rotation.z = -turn.rim; if (cars.go) cars.go.value = turn.rim; } else g.rotation.y = turn[id]; } }; spin(0);

        /* ---------- the two seats on the line ---------- */
        const sits = (way, u0) => { const x = new T.Group(), k = made(() => zip.swing()), b = k.b; for (const [q, m] of [[b.solid(), S.solid], [b.lamp(), S.lamp], [k.faces.length && G.merge(k.faces), matS]]) if (q) { const y = S.mesh(q, m); y.matrixAutoUpdate = false; x.add(y); } world.add(x); x.rotation.order = "YXZ"; let u = u0, now = 0; const set = () => { const q = seat(way, u), go = calm ? 0 : Math.sin(Math.min(1, u) * Math.PI); x.position.set(q.x, q.y, q.z); x.rotation.set(q.tilt + go * 0.03 * Math.sin(now * 2.1), q.yaw, calm ? 0 : (0.012 + 0.04 * go) * Math.sin(now * 1.7 + (way === "out" ? 0 : 1.6))); x.updateMatrixWorld(true); }; set(); return { x, at(k2) { u = k2; set(); }, sway(t) { now = t; set(); } }; };
        const seats = { out: sits("out", 1), home: sits("home", 0) }; await breathe();

        /* ---------- the sky, the sea, and Anchor Harbor and the lighthouse where they really are from here (js/fairFar.js) ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end); await breathe();
        const sea = await makeSea(T, A, { y: SEA, rest, shapes: wet, calm, tier: rank, air: { AIR, SUNNY }, close: [-260, 1000, 460, 1760], deck: dark(CEDAR, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [], blocks: [] }); world.add(sea.x); ends.push(sea.end); sea.tier(rank); wet.length = 0; await breathe();
        const away = []; { const F = turned(WORLD, [0, -Far.AT.yaw, 0]), [tx, tz] = Far.fromTown(0, 0), was = G.detail([0.6, 0.45, 0.3][rank]); let far; try { far = skyline(); } finally { G.detail(was); } await breathe(); const b = bag(), put = async (q, at, name) => { for (const [n, m] of [["solid", S.solid], ["lamp", S.lamp]]) { const c = cell(q.by[n].map((g) => place(g, at, F)), m, { name: name + " " + n, far: true, grow: 0 }); if (c) away.push(c.x); await breathe(); } };
            await put(far.b, [tx, 0, tz], "town"); far.shines.forEach(([x0, y, z0, s, v, off]) => { const [x, z] = Far.fromTown(x0, z0); shines.push([x, y, z, s, v, off]); });
            const [lx, lz] = Far.fromTown(LIGHT.x, LIGHT.z), was2 = G.detail(0.3); try { const more = bag(); tower(b, [{ yaw: 0, tint: "#F2B33D", lit: 1 }], { u0: 0, u1: 0.001, v0: 0, v1: 0.001 }, more); b.add(more); } finally { G.detail(was2); } await breathe(); await put(b, [lx, 0, lz], "lighthouse"); { const land = bag(); kartFar(land, rank); await breathe(); for (const m of ["solid"]) { const c = cell(land.by[m], S[m], { name: "kart country", far: true, grow: 0 }); if (c) away.push(c.x); } await breathe(); } shines.push([lx, 679, lz, 520, mul(WARM, 0.5), 0]); }

        /* ---------- what grows (js/outsidePlants.js): the grass, the plants close by with all their leaves, and those further off with fewer ---------- */
        const part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, spots = plantsAt.map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y: y || land.floorAt(x, z), z, h: h * (TALL[k] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: false })), E = { x: 0, z: 0 };
        const none = { group: new T.Group(), update() {}, setQuality() {}, again() {}, info: () => ({}), dispose() {} }, grow = async (spots2, quality, lawn, foot = true) => { const p = await createPlants(T, { spots: spots2, lawn, foot, air: A, look: { AIR, SUNNY }, quality, calm }).catch((e) => { console.warn("No plants at the fair:", e); return none; }); if (dead) { p.dispose(); throw new Error("closed"); } world.add(p.group); ends.push(() => p.dispose()); await rest(); return p; };   // without their picture the fair still opens, only barer
        const green = []; const at = (test) => ({ near: true, shows: (x, z) => test(Math.hypot(x - E.x, z - E.z)) }), low = (s) => s.kind === "shrub" || s.kind === "flower", bushy = at((d) => d < BUSHY[rank]);
        if (rank === 2) green.push(await grow(spots.map((s) => (low(s) ? { ...s, on: bushy } : s)), "low", land.lawn)); else {
            const close = at((d) => d < LEAFY[rank]), off = at((d) => d >= LEAFY[rank]), offLow = at((d) => d >= LEAFY[rank] && d < BUSHY[rank]), feet = [];
            // a few shrubs and flowers at the feet of the trees, seen only from close by
            for (const s of spots) if (s.kind === "tree" || s.kind === "oval" || s.kind === "palm") for (let i = 0; i < 3; i++) { const h = part(s.x * 3.1 + i * 17, s.z * 1.7 + i * 5), a = h * TAU * 3, r = 18 + 24 * part(s.z + i, s.x), x = s.x + r * Math.sin(a), z = s.z + r * Math.cos(a); if (h > [0.72, 0.45][rank] || land.lawn.thick(x, z) < 0.5) continue; feet.push({ kind: i % 2 ? "flower" : "shrub", x, y: land.floorAt(x, z), z, h: (i % 2 ? 13 : 9) + 8 * h, turn: a, hue: part(x, z), door: false }); }
            green.push(await grow([], Q[rank], land.lawn), await grow([...spots, ...feet].map((s) => ({ ...s, on: close })), Q[rank], null), await grow(spots.filter((s) => s.kind !== "flower").map((s) => ({ ...s, on: low(s) ? offLow : off })), "low", null, false));
        }
        for (const [k, x, z] of plantsAt) if (k !== "bush" && k !== "flowers") solid.push([x, z, 13]);

        /* ---------- soft lights in the air, and the few real ones nearest the eye ---------- */
        const shine = halos(shines.length); scene.add(shine.x); ends.push(shine.end);
        const glow = (x, y, z) => { shines.forEach(([a, b, c, s, v, off = 0], i) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), q = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * q, b + (y - b) * q, c + (z - c) * q, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }); shine.done(); };
        const near = (x, z) => { const l = lights.map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3] * 0.7; } else A.lampK.value[i] = 0; } };
        // the card starts on all the shaders now, one thing at a time, while the page breathes: else the first drawing waits for every one of them
        world.updateMatrixWorld(true); if (o.ren.compile) { const cam = new T.PerspectiveCamera(60, 1, 4, 26000), met = new Set(), some = []; scene.traverse((x) => { if (x.material && !met.has(x.material)) { met.add(x.material); some.push(x); } }); for (const x of some) { o.ren.compile(x, cam, scene); await breathe(); } await rest(); }
        // the sun's shadows are pictures with a dot for every unit or two: the second version is fine enough for them, and half the work
        for (const c of all) c.x.geometry.setDrawRange(...c.runs[(c.now = c.lv = 1)]);
        await A.bake(o.ren, scene, world, [sky.x, sea.x, shine.x, ...away, seats.out.x, seats.home.x], rest);

        /* ---------- which cells are drawn, and which version of each ---------- */
        let live = false, much = 1, eased = 0, eye = { x: 0, y: 150, z: 1300 }; const V = new T.Matrix4(), W = new Float32Array(24);
        /** For a version d is far enough, with room to spare so nothing goes to and fro at the edge. */
        const look = () => { const D = STEPS[rank]; for (const c of all) { const b = c.box, d = (c.d = Math.hypot(Math.max(0, b[0] - eye.x, eye.x - b[3]), Math.max(0, b[1] - eye.y, eye.y - b[4]), Math.max(0, b[2] - eye.z, eye.z - b[5])) / much); let l = c.lv; while (l < 3 && d > D[l] * 1.05) l++; while (l > 0 && d < D[l - 1] * 0.95) l--; c.lv = l; } }, show = (c, l) => { if (c.now !== l) { c.now = l; c.x.geometry.setDrawRange(...c.runs[l]); } };
        scene.onBeforeRender = (r, s, cam) => {
            if (!live || dead) return; const e = V.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; for (let k = 0; k < 6; k++) { const q = k >> 1, m = k & 1 ? -1 : 1; for (let c = 0; c < 4; c++) W[k * 4 + c] = e[c * 4 + 3] + m * e[c * 4 + q]; }
            let sum = 9e3; for (const p of green) for (const x of p.group.children) if (x.visible) sum += (x.count * x.geometry.index.count) / 3; const seen = [];
            for (const c of all) { const b = c.box; let ok = c.runs[c.lv][1] > 0; for (let k = 0; ok && k < 24; k += 4) if (W[k] * b[W[k] > 0 ? 3 : 0] + W[k + 1] * b[W[k + 1] > 0 ? 4 : 1] + W[k + 2] * b[W[k + 2] > 0 ? 5 : 2] + W[k + 3] < 0) ok = false; c.x.visible = ok; c.kept = ok && c.now > c.lv; if (ok) { seen.push(c); show(c, c.lv); sum += c.runs[c.lv][1] / 3; } }
            // what was made simpler in the picture before is chosen first again (kept), so two places do not take turns
            for (eased = 0; sum > MOST[rank]; eased++) { let best = null, least = Infinity; for (const c of seen) if (c.now < 3) { const less = c.runs[c.now][1] - c.runs[c.now + 1][1], cost = (loose[c.now + 1] / Math.max(40, c.d)) * (c.kept ? 0.7 : 1) + (less < 900 ? 1 : 0); if (less > 0 && cost < least) { least = cost; best = c; } } if (!best) break; sum -= (best.runs[best.now][1] - best.runs[best.now + 1][1]) / 3; show(best, best.now + 1); }
        }; ends.push(() => { scene.onBeforeRender = () => {}; });
        const only = { on(yes) { live = !!yes; if (!live) all.forEach((c) => { c.lv = 0; c.x.visible = true; show(c, 0); }); else look(); }, near(k) { much = k; }, info: () => ({ shapes: all.length, seen: all.filter((c) => c.x.visible).length, eased, off: Math.max(0, ...all.filter((c) => c.x.visible && c.now > c.lv).map((c) => (706 * loose[c.now]) / Math.max(40, c.d))) }), end() { live = false; } }; ends.push(only.end);

        let next = 0, held = false;
        function tick(dt, t, P) {
            next -= dt; if (next <= 0) { next = 0.12; near(P.x, P.z); } const y = calm ? 0 : t; glow(P.x, P.y, P.z); spin(Math.min(0.1, dt)); seats.out.sway(y); seats.home.sway(y); eye = P; if (live) look();
            sea.tick(dt, y, P, { here: true }); if (!held || Math.hypot(P.x - E.x, P.z - E.z) > 200) { E.x = P.x; E.z = P.z; } const at = P.y > 700 ? { x: P.x, z: P.z } : { x: P.x, z: P.z, yaw: P.look }; for (const p of green) p.update(y, at); S.flag.uniforms.wt.value = calm ? 1.7 : rank < 2 ? y : 0;
        }
        /** The view from a place, all round, drawn into one dot of the picture: what the card has not met yet is sent to it now. */
        async function ready(points2 = [[0, 1300]]) {
            const cam = new T.PerspectiveCamera(100, 1, 4, 26000), r = o.ren, was = live, size2 = r.getSize({ x: 0, y: 0, set(a, b) { this.x = a; this.y = b; return this; } }); live = true; for (const [x, z] of points2) for (let a = 0; a < 4; a++) { if (dead) return; const P = { x, y: 150, z, look: (a * TAU) / 4, inside: false }; cam.position.set(x, 150, z); cam.lookAt(x + Math.sin(P.look), 150, z + Math.cos(P.look)); cam.updateMatrixWorld(); tick(0, 0, P); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.render(scene, cam); r.setScissorTest(false); r.setScissor(0, 0, size2.x, size2.y); await rest(); }
            live = was; if (!live) only.on(false);
        }
        await ready(); only.on(true);
        return {
            scene, world, A, S, only, solid, seats, plants: green[green.length - 1], sea, tick, end, ready,
            floorAt: (x, z) => (onPier(x, z) ? 0 : land.floorAt(x, z)),
            tier(k) { if (k === rank) return; const was = rank; rank = k; A.lvl.value = k; S.tier(k); sea.tier(k); if (k > was && green.length > 1) { green[0].setQuality(Q[k]); green[1].setQuality(Q[k]); } look(); },
            hold(on) { held = !!on; },
            info: () => ({ tris: o.ren.info.render.triangles, calls: o.ren.info.render.calls, made: all.length, near: all.filter((c) => !c.lv).length, eased, points }),
        };
    } catch (e) { end(); throw e; }
}

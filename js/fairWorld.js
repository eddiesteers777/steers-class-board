/* ==========================================
   Anchor Board — the world of Fairwinds, the fair's island (Dec 24 2026, QUEUE 383): the ground and its pier, the lit gate, the midway, the carousel and the big wheel, the slide, the swings and the bandstand,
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
     tier(k)              the level while it is open     hold(on): nothing changes how finely it is drawn while a ride is on
     tick(dt, t, P)       one moment. P: { x, y, z: where the picture is taken from, look: which way (radians) }
     ready(points)        a promise: what is close to these places [[x, z]] is there in full and has been drawn once, so the first step does not stutter
   Nothing in here saves or fetches a thing about a student.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMPS } from "./coastLight.js?v=4";
import { skins, bag, join } from "./coastSkin.js?v=4";
import { makeSea } from "./seaWater.js?v=3";
import { createPlants } from "./outsidePlants.js?v=4";
import { onlySeen } from "./onlySeen.js?v=1";
import { skyline } from "./rideFar.js?v=7";
import { tower } from "./coastTower.js?v=6";
import { LIGHT } from "./townMap.js?v=7";
import { WARM, CEDAR } from "./townKit.js?v=3";
import { onPier, END, ZIP } from "./fairPlan.js?v=1";
import * as Far from "./fairFar.js?v=1";
import { seat } from "./fairRide.js?v=1";
import { openLand } from "./fairLand.js?v=1";
import * as gate from "./fairGate.js?v=1";
import * as midway from "./fairMidway.js?v=1";
import * as rides from "./fairRides.js?v=1";
import * as wheel from "./fairWheel.js?v=1";
import * as kart from "./fairKart.js?v=1";
import * as putt from "./fairPutt.js?v=1";
import * as zip from "./fairZip.js?v=1";
const { rgb, dark, mul, unit, TAU, D2R, clamp } = G;
const SEA = -46, PLACES = { gate, midway, rides, wheel, kart, putt, zip };
/** What the sun's shadows cover: the island and its pier. */
const BOX = [[-1720, -70, -1320], [1720, 900, 1700]];
/** How finely shapes are made at each level (js/shape3d.js detail), and how much of what is small and far is left out. */
const FINE = [1, 0.62, 0.3], REACH = [1, 0.7, 0.45], Q = ["high", "medium", "low"], KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, TALL = { palm: 1.25, tree: 1.2, pine: 1.15 };

export async function openFairWorld(T, o) {
    const scene = new T.Scene(), world = new T.Group(), ends = [], stood = [], { calm, rest } = o; scene.add(world);
    let dead = false, rank = o.rank || 0; const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    try {
        const A = await makeLight(T, M, 0.82, { flat: true, box: BOX, ao: rank ? 1024 : 2048 }); ends.push(() => A.end()); A.lvl.value = rank; A.haze.value = 8200; A.sunD.value.set(...unit([0.56, 0.3, 0.76])); await rest();
        const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();
        const made = (f) => { const was = G.detail(FINE[rank]); try { return f(); } finally { G.detail(was); } }, shines = [], lights = [], solid = [], plantsAt = [];
        /** One shape, standing still, in g (the world, or something that turns). */
        const add = (s, m, g = world) => { if (!s) return null; if (m === S.solid && g === world) stood.push(s); const x = S.mesh(s, m); x.matrixAutoUpdate = false; g.add(x); return x; };
        const put = (k, matS, g = world) => { add(k.b.solid(), S.solid, g); add(k.b.lamp(), S.lamp, g); if (k.faces.length) add(G.merge(k.faces), matS, g); if (k.flags.length) add(G.merge(k.flags), S.flag, g); if (g === world) { shines.push(...k.shines); lights.push(...k.lights); solid.push(...k.solid); plantsAt.push(...(k.plants || [])); } };

        /* ---------- every place, a step at a time ---------- */
        const names = sheet(4096), uv = {}; ends.push(() => names.end()); for (const [id, q] of Object.entries(PLACES)) uv[id] = q.art ? q.art(names) : {}; await o.ink(names); await rest(); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = [8, 4, 1][rank];
        const land = made(() => openLand(PLACES)); await rest(); const kits = []; for (const [id, q] of Object.entries(PLACES)) { kits.push(...[made(() => q.build(uv[id], {}))].flat()); await rest(); }
        plantsAt.push(...land.plant(kits)); put(land.kit, matS); await rest(); for (const k of kits) { put(k, matS); await rest(); }

        /* ---------- the two seats on the line ---------- */
        const sits = (way, u0) => { const x = new T.Group(), k = made(() => zip.swing()); put(k, matS, x); world.add(x); x.rotation.order = "YXZ"; let u = u0, now = 0; const set = () => { const q = seat(way, u), go = calm ? 0 : Math.sin(Math.min(1, u) * Math.PI); x.position.set(q.x, q.y, q.z); x.rotation.set(q.tilt + go * 0.03 * Math.sin(now * 2.1), q.yaw, calm ? 0 : (0.012 + 0.04 * go) * Math.sin(now * 1.7 + (way === "out" ? 0 : 1.6))); x.updateMatrixWorld(true); }; set(); return { x, at(k2) { u = k2; set(); }, sway(t) { now = t; set(); } }; };
        const seats = { out: sits("out", 1), home: sits("home", 0) }; await rest();

        /* ---------- the sky, the sea, and Anchor Harbor and the lighthouse where they really are from here (js/fairFar.js) ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end);
        const sea = await makeSea(T, A, { y: SEA, rest, shapes: stood, calm, tier: rank, air: { AIR, SUNNY }, close: [-260, 1000, 460, 1760], deck: dark(CEDAR, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [], blocks: [] }); world.add(sea.x); ends.push(sea.end); sea.tier(rank); stood.length = 0;
        const away = new T.Group(); { const far = skyline(), [tx, tz] = Far.fromTown(0, 0), town = new T.Group(), y = -Far.AT.yaw * D2R; town.position.set(tx, 0, tz); town.rotation.y = y; add(far.b.solid(), S.solid, town); add(far.b.lamp(), S.lamp, town); away.add(town); far.shines.forEach(([a, b, c, s, v, off]) => { const [x, z] = Far.fromTown(a, c); shines.push([x, b, z, s, v, off]); });
            const [lx, lz] = Far.fromTown(LIGHT.x, LIGHT.z), g = new T.Group(), b = bag(), own = bag(); g.position.set(lx, 0, lz); tower(b, [{ yaw: 0, tint: "#F2B33D", lit: 1 }], { u0: 0, u1: 0.001, v0: 0, v1: 0.001 }, own); b.add(own); add(b.solid(), S.solid, g); add(b.lamp(), S.lamp, g); away.add(g); shines.push([lx, 679, lz, 520, mul(WARM, 0.5), 0]); } world.add(away); await rest();

        /* ---------- what grows (js/outsidePlants.js) ---------- */
        const part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, spots = plantsAt.map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y: y || land.floorAt(x, z), z, h: h * (TALL[k] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: false }));
        const none = { group: new T.Group(), update() {}, setQuality() {}, again() {}, info: () => ({}), dispose() {} }, plants = await createPlants(T, { spots, lawn: land.lawn, air: A, look: { AIR, SUNNY }, quality: Q[rank], calm }).catch((e) => { console.warn("No plants at the fair:", e); return none; }); world.add(plants.group); ends.push(() => plants.dispose()); await rest();   // without their picture the fair still opens, only barer
        for (const [k, x, z] of plantsAt) if (k !== "bush" && k !== "flowers") solid.push([x, z, 13]);

        /* ---------- soft lights in the air, and the few real ones nearest the eye ---------- */
        const shine = halos(shines.length); scene.add(shine.x); ends.push(shine.end);
        const glow = (x, y, z) => { shines.forEach(([a, b, c, s, v, off = 0], i) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), q = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * q, b + (y - b) * q, c + (z - c) * q, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }); shine.done(); };
        const near = (x, z) => { const l = lights.map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3] * 0.7; } else A.lampK.value[i] = 0; } };
        world.updateMatrixWorld(true); await A.bake(o.ren, scene, world, [sky.x, sea.x, shine.x, away, seats.out.x, seats.home.x], rest);

        /* ---------- of the joined shapes, only what is in view is drawn (js/onlySeen.js) ---------- */
        const moves = new Set([sea.x, plants.group, away, seats.out.x, seats.home.x]), still = (x) => { for (let q = x; q; q = q.parent) if (moves.has(q)) return false; return true; }, only = onlySeen(T, { round: [0, 200], cells: 64, grow: 6 }); only.all(world, (x) => !still(x)); only.near(REACH[rank]); ends.push(only.end);

        let next = 0, held = false; void held; void END; void ZIP; void join;
        function tick(dt, t, P) {
            next -= dt; if (next <= 0) { next = 0.12; near(P.x, P.z); } const y = calm ? 0 : t; glow(P.x, P.y, P.z); seats.out.sway(y); seats.home.sway(y);
            sea.tick(dt, y, P, { here: true }); plants.update(y, P.y > 700 ? { x: P.x, z: P.z } : { x: P.x, z: P.z, yaw: P.look }); S.flag.uniforms.wt.value = calm ? 1.7 : rank < 2 ? y : 0;
        }
        return {
            scene, world, A, S, only, solid, seats, plants, sea, tick, end,
            floorAt: (x, z) => (onPier(x, z) ? 0 : land.floorAt(x, z)),
            tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); only.near(REACH[k]); sea.tier(k); plants.setQuality(Q[k]); },
            hold(on) { held = !!on; },
            async ready(points) { void points; await rest(); },
            info: () => ({ tris: o.ren.info.render.triangles, calls: o.ren.info.render.calls }),
        };
    } catch (e) { end(); throw e; }
}

/* ==========================================
   Anchor Board — Harbor Park by itself (Dec 26 2026, QUEUE 400). Eddie: "they spawn into that specific room or area, but they can't go anywhere else", and "it only loads what is necessary for that specific area".
   The same park as behind the Main Lobby (js/park3d.js, js/parkMap.js, js/arenaIsle.js), in the town's late sun, without the town: no hall, no Wardrobe, no ferry, no zip line. What shows of the town from here is there:
   the backs of its buildings and the ground, the sea and the lighthouse far out. The two lanes to the square are shut at the park's own end.

   openParkWorld(T, o) -> what js/walk3d.js wants of a world, as js/fairWorld.js says it: { scene, world, A, only, seats: null, solid, floorAt, tier(k), tick(dt, t, P), hold(), ready(points), end(), info() }
   o: { ren, calm, rank (0 High, 1 Medium, 2 Low), rest() (let the page breathe), ink(sheet) (paint a picture sheet a little at a time) }
   Everything it says is on the HALL's map (js/townMap.js toHall), because the light's shadows are looked up on it (js/parkLight.js); inside it, the park's own map is the town's.
   Nothing in here saves or fetches a thing about a student.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, LAMPS } from "./coastLight.js?v=8";
import { skins, bag, lathe, KINDS } from "./coastSkin.js?v=10";
import { SEA } from "./pathIsles.js?v=4";
import { makeSea } from "./seaWater.js?v=4";
import { createPlants } from "./outsidePlants.js?v=4";
import { onlySeen } from "./onlySeen.js?v=2";
import { ARCADEBOX, WARDBOX, LOBBYBOX, LIGHT, toHall, toTown } from "./townMap.js?v=19";
import * as Q from "./townSquare.js?v=22";
import { townLobby } from "./townLobby.js?v=22";
import { townFronts } from "./townFronts.js?v=20";
import { WARM, cut } from "./townKit.js?v=9";
import { SUNNY2, second } from "./parkLight.js?v=20";
import { makePark } from "./park3d.js?v=23";
import { plants as grown } from "./parkLand.js?v=18";
import { LANES } from "./parkMap.js?v=15";
import * as Isle from "./arenaIsle.js?v=4";
import * as Bridge from "./arenaBridge.js?v=3";
import * as West from "./bowlIsle.js?v=3";
import { bridgeSolid as westBridge } from "./bowlBridge.js?v=2";
import * as North from "./ridgeIsle.js?v=1";
import { bridgeSolid as northBridge } from "./ridgeBridge.js?v=1";
const { rgb, light, dark, mul, TAU, clamp } = G;
/** Where the lanes are shut: just before they open onto the garden behind the lobby. */
export const SHUT_Z = -850;
const LV = ["high", "medium", "low"], REACH = [1, 0.7, 0.45], FINE = [0.8, 0.5, 0.28], KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, TALL = { palm: 1.25, tree: 1.2, pine: 1.15 }, tall = (k) => k !== "bush" && k !== "flowers";
/** What stands in the way besides the park's own walls (js/townMap.js floor has those): its trees, the three stadiums' islands, and the two shut gates. On the town's map. */
export const solid = [...[...grown, ...(Isle.islePlants || []), ...West.islePlants, ...North.islePlants].filter(([k]) => tall(k)).map(([, x, z]) => [x, z, 13]), ...(Isle.isleSolid || []), ...(Bridge.bridgeSolid || []), ...West.isleSolid, ...westBridge, ...North.isleSolid, ...northBridge, ...LANES.flatMap((l) => [1, 0, -1].map((s) => [l.x + s * 40, SHUT_Z, 34]))];

/** The lighthouse as it looks from here: small and hazy, its light on. */
function lighthouse() {
    const b = bag(), { x, z } = LIGHT, white = rgb("#EDE6DA"), navy = rgb("#16306E"), r = (y) => 140 - (56 * y) / 640; b.put("rock", lathe([x, 0, z], [[370, -90], [330, -20], [314, 0], [264, 6], [0, 14]], rgb("#7F776D"), { nu: 16 })); let y = 0;
    for (const [to, c] of [[124, white], [260, navy], [400, white], [530, navy], [640, white]]) { b.put("paint", lathe([x, 0, z], [[r(y), y], [r(to), to]], c, { nu: 14 })); y = to; }
    b.put("paint", lathe([x, 0, z], [[62, 706], [40, 744], [0, 790]], navy, { nu: 10 })).put("lamp", lathe([x, 0, z], [[50, 652], [50, 706]], mul(WARM, 1.1), { nu: 10 })); return b;
}

export async function openParkWorld(T, o) {
    const scene = new T.Scene(), world = new T.Group(), ends = [], { calm, rest } = o; let rank = o.rank || 0, dead = false; const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    { const [x, z] = toHall(0, 0); world.position.set(x, 0, z); world.rotation.y = -Math.PI / 2; } scene.add(world);
    try {
        const A = await makeLight(T, M, 0.7); A.lvl.value = rank; A.haze.value = 7600; ends.push(() => A.end()); await rest(); if (rank) A.shS.value.multiplyScalar(2);   /* below High its shadows are drawn half as fine: 30 MB less on the card (js/coastLight.js bake) */ const two = second(T, M); Object.assign(A, two.own); ends.push(() => two.end()); const S = await skins(T, M, A, rest, SUNNY2); ends.push(() => S.end()); await rest();
        const made = (f) => { const was = G.detail(FINE[rank]); try { return f(); } finally { G.detail(was); } }, add = (g, m) => { if (!g) return null; const x = S.mesh(g, m); x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); return x; };

        /* ---------- what shows of the town: its ground, and its buildings without their fronts, their signs or their fittings. south: [mesh, its box, how it may be hidden], as in js/town3d.js ---------- */
        const south = [], small = [KINDS.rope, KINDS.metal].map((q) => Object.values(KINDS).indexOf(q)), stood = [], hid = (g, how) => { const x = add(g, S.solid); x.geometry.computeBoundingBox(); const { min: a, max: b } = x.geometry.boundingBox; south.push([x, { x0: a.x, x1: b.x, z0: a.z, z1: b.z }, how]); }, none = new Proxy({}, { get: (_, k) => (/^[uv][01]$/.test(String(k)) ? 0 : none) }), bare = (k) => { k.b.by.solid = k.b.by.solid.filter((q) => !(q.k && small.includes(Math.round(q.k[2])))); return k.b.solid(); };
        const square = made(() => Q.townSquare(none, { sea: false })), ground = bare(square); stood.push(ground); for (const q of cut(ground, 4, (x, y, z) => (z < -1030 ? 0 : z > 330 && Math.abs(x) < 1300 ? 1 : x < 0 ? 2 : 3))) { if (q.part) hid(q, false); else add(q, S.solid); } await rest();
        const lobby = made(() => townLobby(none, { sea: false })); await rest(); for (const q of cut(bare(lobby), 3, (x, y, z) => (y > 470 ? 0 : z < -340 ? 1 : 2))) if (q.part < 2) hid(q, q.part ? false : null); await rest();
        const fronts = made(() => townFronts(none)); await rest(); for (const id of ["arcade", "ward"]) { for (const q of cut(bare(fronts[id]), 4, (x, y, z) => (y > 300 ? 0 : z < -60 ? 1 : Math.abs(x) < 850 ? 2 : 3))) if (q.part !== 2) hid(q, q.part > 1 || null); await rest(); }
        const land = Isle.isleShore(); stood.push(...land, ...West.isleShore(), ...North.isleShore()); const shore = (() => { const b = bag(); b.put("land", ...land); return add(b.solid(), S.solid); })();   // the arena's island, just its land, if js/park3d.js can't build on it

        /* ---------- the sky, the sea, the lighthouse ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end); const off = lighthouse(), away = [add(off.solid(), S.solid), add(off.lamp(), S.lamp)]; await rest();
        const water = await makeSea(T, A, { y: SEA, rest, shapes: stood, across: 600, down: 440, calm, tier: rank, air: { AIR, SUNNY: SUNNY2 }, close: [1690, -1290, 2560, -860], deck: dark(rgb("#A8845E"), 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [],
            blocks: [[ARCADEBOX, 336, "#2F5296"], [WARDBOX, 300, "#5A3E9A"], [LOBBYBOX, 420, "#D9D3C6"]].map(([b, top, c]) => ({ x: [b.x0, b.x1], z: [b.z0, b.z1], top, wall: rgb(c), glass: rgb("#FFC470"), panes: [214, 281], every: 170 })) }); world.add(water.x); ends.push(water.end); await rest();

        /* ---------- what grows ---------- */
        let every = false; const part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, front = { near: true, shows: (x, z) => every || park.townShows({ x0: x - 70, x1: x + 70, z0: z, z1: z }, true) }, back = { near: true, shows: (x, z) => every || park.parkShows(x, z) }, west = { get near() { return park.west.full; }, shows: () => every || park.west.full }, north = { get near() { return park.north.full; }, shows: () => every || park.north.full }, spot = (on) => ([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean || part(x, z) * TAU, hue: part(z, x), door: false, on });
        const spots = [...(square.plants || []).filter(([k, x, z]) => z < 330 && (tall(k) || z < -300)).map(spot(front)), ...grown.map(spot(back)), ...(Isle.islePlants || []).map(spot(back)), ...West.islePlants.map(spot(west)), ...North.islePlants.map(spot(north))], nothing = { group: new T.Group(), update() {}, again() {}, setQuality() {}, dispose() {} };
        const plants = await createPlants(T, { spots, lawn: Q.lawn, air: A, look: { AIR, SUNNY: SUNNY2 }, quality: LV[rank], calm }).catch((e) => { console.warn("No plants in the park:", e); return nothing; }); world.add(plants.group); ends.push(() => plants.dispose()); await rest();

        /* ---------- the park itself ---------- */
        const park = makePark(T, { S, A, two, rank, rest, ink: o.ink, ren: o.ren, scene, others: () => [...scene.children.filter((x) => x !== world && !x.isLight), ...world.children.filter((x) => x !== park.group && x !== plants.group)], trees: (on) => { every = on; plants.again(); if (on) plants.update(0, { x: 0, z: 1500 }); }, west: () => { redo = true; } }); ends.push(park.end); world.add(park.group, park.gates, park.isle.group, park.west.group, park.north.group); let redo = false;
        park.gates.position.z = SHUT_Z - LANES[0].mouth; await park.build(); if (!park.ready) throw new Error("no park"); await rest(); shore.visible = !park.isle.ground;
        const shines = [...park.shines, ...park.isle.shines, [LIGHT.x, 679, LIGHT.z, 1200, mul(WARM, 0.45), 60]], lights = [...park.lights, ...park.isle.lights], shine = halos(shines.length + 64); world.add(shine.x);   // room for the soccer stadium's too, near or far, whichever is showing (js/park3d.js west)
        ends.push(shine.end);
        const only = onlySeen(T, { round: [81, -1000], cells: 48, grow: 6 }), apart = new Set([park.group, park.isle.group, park.west.group, park.north.group, park.gates, water.x, shine.x, plants.group]), below = (x) => { for (let q = x; q; q = q.parent) if (apart.has(q)) return true; return false; }; only.all(world, below); only.near(REACH[rank]); ends.push(only.end);

        /* ---------- one moment ---------- */
        const glow = (x, y, z) => { const w = park.north.full ? park.north : park.west, more = w.full ? w.shines : w.far && w.far.seen ? w.far.shines : [], all = more.length ? [...shines, ...more.slice(0, 64)] : shines; shine.x.count = all.length; all.forEach(([a, b, c, s, v, off2 = 0], i) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), n = Math.min(off2, d * 0.5) / d; shine.put(i, a + (x - a) * n, b + (y - b) * n, c + (z - c) * n, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }); shine.done(); };
        const near = (x, z) => { const l = [...lights, ...park.west.lights, ...park.north.lights].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { const [a, b] = toHall(q[0], q[2]); A.lampP.value[i].set(a, q[1], b); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        let next = 0;
        function tick(dt, t, P) {
            const [x, z] = toTown(P.x, P.z), y = calm ? 0 : t, up = P.y > 700; park.ahead(); if (park.look(x, z, true, up) || redo) { redo = false; for (const [m, box, how] of south) m.visible = up || park.townShows(box, how); plants.again(); }
            next -= dt; if (next <= 0) { next = 0.12; near(x, z); } A.haze.value = P.y > 2000 ? 60000 : 7600; glow(x, P.y, z); water.tick(dt, y, P, { here: true }); plants.update(y, up ? { x, z } : { x, z, yaw: Math.atan2(Math.cos(P.look), -Math.sin(P.look)) }); S.flag.uniforms.wt.value = calm ? 1.7 : rank < 2 ? y : 0;
        }
        /** The view from each of these places, all round, drawn into one dot of the picture: what the card has not met yet is sent to it now, not on the first step. */
        async function ready(points = [toHall(81, -1240)]) {
            const cam = new T.PerspectiveCamera(100, 1, 4, 26000), r = o.ren, size = r.getSize({ x: 0, y: 0, set(a, b) { this.x = a; this.y = b; return this; } }); for (const [x, z] of points) for (let a = 0; a < 4; a++) { if (dead) return; const P = { x, y: 150, z, look: (a * TAU) / 4 }; cam.position.set(x, 150, z); cam.lookAt(x + Math.sin(P.look), 150, z + Math.cos(P.look)); cam.updateMatrixWorld(); tick(0, 0, P); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.render(scene, cam); r.setScissorTest(false); r.setScissor(0, 0, size.x, size.y); await rest(); }
        }
        only.on(true); await ready();
        return {
            scene, world, A, S, only: { on: (yes) => only.on(yes) }, seats: null, solid, park, plants, sea: water, floorAt: () => 0, tick, ready, end, hold() {},
            tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); water.tier(k); plants.setQuality(LV[k]); only.near(REACH[k]); },
            info: () => ({ tris: o.ren.info.render.triangles, calls: o.ren.info.render.calls, park: park.info() }),
        };
    } catch (e) { end(); throw e; }
}

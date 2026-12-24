/* ==========================================
   Anchor Board — the town of Anchor Harbor (Dec 24 2026, QUEUE 374): the room between the buildings. The Main Lobby with its clock tower, the Arcade and the Wardrobe as
   they really are inside, the round square, the seaside walk, and the way down to the ferry, with the lighthouse far out ahead. js/hall3d.js walks, looks and draws in it
   with the hall's own code, as it did on the way to the lighthouse (js/coast3d.js, which this is put together like).
     the island, the square, the walk, the hedges, what grows   js/townSquare.js
     the Main Lobby from outside                                js/townLobby.js
     the Arcade and the Wardrobe from outside                   js/townFronts.js
     the dock, the kiosk and the ferry                          handed in: o.harbor (js/harbor.js)
     where everything stands                                    js/townMap.js, on the town's own map; a group turned a quarter puts it on the hall's

   openTown(T, o) -> the room, everything it says and is told on the HALL's map:
     { scene, only, tier(k), stops, land, crew, tick(dt, t, P, at), dim(k), end(), warm(), dress(you), under(x, z), board(k), info() }
     o: { ren, rank (0 High, 1 Medium, 2 Low), C (colors), calm, you, rest() (let the page breathe), ink(sheet) (paint a picture sheet a little at a time), hear(name, loud), harbor, now() (the time on the clock) }
     o.you: live (words for the banner under the lobby's name while the class is doing something, or ""), walk (falsy: no ferry today), shut (the Wardrobe is closed),
            sea (false: this class has no My Path: no dock, no ferry door, nothing that points to one), and what js/hallCrew.js wants for the pet
     at:    { here (they stand in the town), open: ids in js/hallStops.js WAYS whose doors are open now ("town": the Arcade's, "ward"), aspect, inside, dock }
   While at.here is false only what can show through an open door is drawn; js/hall3d.js narrows the view to the doorway, so js/onlySeen.js leaves out the rest.
   The two buildings' doors themselves are the engine's (one pair for both sides). The names and the lights over them, seen from the square, are in here.
   o.harbor({ T, M, S, A, C, calm, sea, names, rest, floorAt }) -> { kits: [js/townKit.js kits, on the town's map], groups: [what moves: put in the world as it is], solid,
     set(you), tick(dt, t, at, lift(x, z)), board(k) -> { x, y, z, yaw, pitch } on the town's map (yaw 0 looks out to sea), under(x, z), end() }. Left out: no dock yet.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, SUN, LAMPS } from "./coastLight.js?v=2";
import { skins, bag, flat, lathe, KINDS } from "./coastSkin.js?v=2";
import { SEA } from "./pathIsles.js?v=4";
import { makeSea } from "./seaWater.js?v=1";
import { createPlants } from "./outsidePlants.js?v=2";
import { onlySeen } from "./onlySeen.js?v=1";
import { makeLife } from "./coastLife.js?v=5";
import { ROOMS } from "./hallStops.js?v=7";
import { HALF, HIGH, pairOf } from "./hallDoors.js?v=6";
import { makeCrew } from "./hallCrew.js?v=5";
import { SQUARE, ARCADEBOX, WARDBOX, LOBBYBOX, ARCADEDOOR, WARDDOOR, DOCK, BERTH, LIGHT, landD, outside, floor, toHall, toTown } from "./townMap.js?v=1";
import * as Q from "./townSquare.js?v=1";
import * as L from "./townLobby.js?v=1";
import * as B from "./townFronts.js?v=1";
import { WARM, NAVY, pic } from "./townKit.js?v=1";
const { rgb, light, dark, mul, turned, WORLD, TAU, clamp } = G;
/** Where the gulls circle and the buoys ride: js/coastLife.js has them round 0, 0; here that is a place out in the harbor. */
const OUT = 2100;
/** What the shadows cover: the town, up to the vane on the clock tower. */
const BOX = [[-1520, -60, -880], [1340, 1110, 1240]];

/** The lighthouse and My Path's islands as they look from here: small, low and hazy. My Path has them in full. */
function faraway() {
    const b = bag(), { x, z } = LIGHT, white = rgb("#EDE6DA"), navy = rgb("#16306E"), rock = rgb("#7F776D"), green = rgb("#40603A"), sand = rgb("#CDB48C"), pine = rgb("#2C4A2E");
    const mound = (cx, cz, r, h, n = 12) => b.put("rock", lathe([cx, 0, cz], [[r * 1.12, -90], [r, -20], [r * 0.95, 0]], rock, { nu: n })).put("land", lathe([cx, 0, cz], [[r * 0.95, 0], [r * 0.8, h * 0.4], [r * 0.4, h * 0.9], [0, h]], (u, v) => (v < 0.3 ? sand : green), { nu: n }));
    const trees = (cx, cz, r, n, s) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + s, d = r * (0.25 + 0.5 * ((i * 0.37 + s) % 1)), h = 90 + 60 * ((i * 0.61 + s) % 1); b.put("turf", lathe([cx + d * Math.sin(a), 8, cz + d * Math.cos(a)], [[h * 0.24, h * 0.1], [h * 0.14, h * 0.55], [0, h]], pine, { nu: 5 })); } };
    mound(x, z, 330, 14, 20); const r = (y) => 140 - (56 * y) / 640, ring = (y0, y1, c) => b.put("paint", lathe([x, 0, z], [[r(y0), y0], [r(y1), y1]], c, { nu: 16 })); let y = 0; for (const [to, c] of [[124, white], [260, navy], [400, white], [530, navy], [640, white]]) { ring(y, to, c); y = to; }
    b.put("paint", lathe([x, 0, z], [[104, 640], [104, 652], [58, 652]], navy, { nu: 16 }), lathe([x, 0, z], [[62, 706], [40, 744], [0, 790]], navy, { nu: 12 })); b.put("lamp", lathe([x, 0, z], [[50, 652], [50, 706]], mul(WARM, 1.1), { nu: 12 }));
    for (const [cx, cz, rr, h, n] of [[-1500, 5700, 260, 60, 7], [-2500, 6900, 300, 90, 6], [1350, 5500, 240, 50, 7], [2350, 6500, 320, 100, 6], [-700, 7500, 220, 40, 4], [900, 7300, 260, 60, 5], [3600, 7600, 300, 70, 4], [-3800, 7800, 340, 90, 4]]) { mound(cx, cz, rr, h); trees(cx, cz, rr, n, (cx * 0.013 + 9) % 1); }
    return b;
}
const photo = (T, src) => new Promise((done) => { const m = new Image(), late = setTimeout(() => done(null), 4000); m.onload = () => { clearTimeout(late); const t = new M.Texture(m); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = M.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; done(t); }; m.onerror = () => { clearTimeout(late); done(null); }; m.src = new URL(src, import.meta.url).href; });

export async function openTown(T, o) {
    const scene = new T.Scene(), world = new T.Group(), ends = [], { C, calm, rest } = o, sea = !o.you || o.you.sea !== false; let you = o.you || {}, rank = o.rank || 0, dead = false;
    const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); }; { const [x, z] = toHall(0, 0); world.position.set(x, 0, z); world.rotation.y = -Math.PI / 2; } scene.add(world);
    const facing = (P) => Math.atan2(-Math.cos(P.yaw || 0), Math.sin(P.yaw || 0));   // the way they look, on the town's map
    try {
        const A = await makeLight(T, M, 0.7, { box: BOX }); A.lvl.value = rank; A.haze.value = 7600; ends.push(() => A.end()); await rest(); const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();
        const still = (x, cull = true) => { x.frustumCulled = cull; x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); return x; }, add = (g, m, cull) => (g ? still(S.mesh(g, m), cull) : null);

        /* ---------- the pictures: one sheet for everything painted, and a small one for what changes (the clock's faces and the banner) ---------- */
        const names = sheet(2048), live = sheet(1024), uv = { ...B.art(names), ...L.art(names), ...Q.art(names, { sea }), ...L.liveArt(live) }; ends.push(() => { names.end(); live.end(); });
        const harbor = sea && o.harbor ? await o.harbor({ T, M, S, A, C, calm, sea, names, rest, floorAt: Q.floorAt }) : null; if (harbor && harbor.end) ends.push(() => harbor.end()); await o.ink(names); await rest();

        /* ---------- everything that stands still, as few shapes as can be ---------- */
        const square = Q.townSquare(uv, { sea }), lobby = L.townLobby(uv, { sea }); await rest(); const fronts = B.townFronts(uv); await rest();
        Q.doorFace(fronts.arcade, uv, ARCADEDOOR, "arcade"); Q.doorFace(fronts.ward, uv, WARDDOOR, "ward"); const lobbyDoors = ["arcade", "ferry", "ward"].filter((id) => sea || id !== "ferry"); for (const id of lobbyDoors) Q.doorFace(lobby, uv, outside(id), "lobby");
        const own = [square, lobby, ...(harbor ? harbor.kits : [])], all = [...own, fronts.arcade, fronts.ward], solid = all.flatMap((k) => k.solid).concat((harbor && harbor.solid) || []), shines = all.flatMap((k) => k.shines), lights = all.flatMap((k) => k.lights), matS = S.paint(names.tex(), 0.95), matL = S.paint(live.tex(), 0.95); names.tex().anisotropy = live.tex().anisotropy = 8;
        const small = [KINDS.rope, KINDS.metal].map((q) => Object.values(KINDS).indexOf(q)), fine = bag(), stood = [], put = (list, m = S.solid) => { const b = bag(); for (const k of list) b.by[m === S.solid ? "solid" : "lamp"].push(...k.b.by[m === S.solid ? "solid" : "lamp"]); const g = b.by.solid.length ? b.solid() : b.by.lamp.length ? b.lamp() : null; return g ? add(g, m) : null; };
        for (const k of own) k.b.by.solid = k.b.by.solid.filter((q) => { const yes = q.k && small.includes(Math.round(q.k[2])) && Math.max(...size(q)) < 44; if (yes) fine.by.solid.push(q); return !yes; });   // rope, brass and iron fittings: nobody can make them out from across the square
        // each in a few parts, so what a door or a corner hides isn't drawn (a few more draws, far fewer triangles through a doorway): the seaside walk, the square, the gardens; the lobby's tower, its porch, its walls
        { const g = square.b.solid(); stood.push(g); cut(g, 9, (x, y, z) => (z > 612 ? (x < -420 ? 0 : x < 420 ? 1 : 2) : z < -338 || Math.abs(x) > 776 ? 3 : z < 330 ? (x < 0 ? 4 : 5) : x < -300 ? 6 : x < 300 ? 7 : 8)).forEach((q) => add(q, S.solid)); } await rest(); cut(lobby.b.solid(), 8, (x, y) => (y > 470 ? 0 : (y > 252 ? 1 : 4) + (x < -190 ? 0 : x < 190 ? 1 : 2))).forEach((q) => add(q, S.solid)); await rest(); if (harbor) for (const k of harbor.kits) { const g = k.b.solid(); if (g) { stood.push(g); add(g, S.solid); } } if (fine.by.solid.length) cut(fine.solid(), 3, (x) => (x < -300 ? 0 : x < 300 ? 1 : 2)).forEach((q) => { add(q, S.solid).userData.reach = 1000; }); put(own, S.lamp); await rest();
        const cloth = all.flatMap((k) => k.flags); if (cloth.length) add(G.merge(cloth), S.flag); add(G.merge([...own.flatMap((k) => k.faces), ...fronts.ward.faces, ...fronts.arcade.faces]), matS); await rest();
        // the two buildings apart, so either can be left out while they look out of it. arcade[], ward[]
        const house = {}; for (const id of ["arcade", "ward"]) { house[id] = [...cut(fronts[id].b.solid(), 2, (x) => (Math.abs(x) < 850 ? 0 : 1)).map((q) => add(q, S.solid)), put([fronts[id]], S.lamp)].filter(Boolean); await rest(); }
        { const seen = await photo(T, "../art/hall/windows.webp?v=1"), rooms = [...fronts.arcade.rooms, ...fronts.ward.rooms]; if (seen) { ends.push(() => seen.dispose()); const x = S.rooms(seen, rooms); x.frustumCulled = false; world.add(x); } }
        // the lobby's own doors, shut: the lobby is a page of its own, so nothing is ever seen through them. Painted, not lit, like every pair (js/hallDoors.js)
        { const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); ends.push(() => m.dispose()); const list = lobbyDoors.flatMap((id) => { const d = outside(id), F = turned(WORLD, [0, d.yaw, 0]), at = (a, y, c) => G.at([d.x, 0.6, d.z], F, a, y, c), f = flat(), nv = mul(NAVY, 0.3); f.quad(at(-HALF - 2, 0, -10.6), at(HALF + 2, 0, -10.6), at(HALF + 2, HIGH + 2, -10.6), at(-HALF - 2, HIGH + 2, -10.6), nv, { out: F[2] }); for (const s of [1, -1]) f.quad(at(s * HALF, 0, -10.6), at(s * HALF, 0, 0.4), at(s * HALF, HIGH, 0.4), at(s * HALF, HIGH, -10.6), mul(NAVY, 0.55), { out: F[0].map((v) => -s * v) }); f.quad(at(-HALF, HIGH, -10.6), at(HALF, HIGH, -10.6), at(HALF, HIGH, 0.4), at(-HALF, HIGH, 0.4), mul(NAVY, 0.4), { out: [0, -1, 0] }); return [G.place(pairOf(C, id), at(0, 0, -8), F), f.done()]; }); add(plain(G.merge(list.map(plain))), m); }
        // the board on the Wardrobe's doors when their teacher has closed it
        const shut = (() => { const F = turned(WORLD, [0, WARDDOOR.yaw, 0]), at = (a, y, c) => G.at([WARDDOOR.x, 0.6, WARDDOOR.z], F, a, y, c), list = [], q = [[-30, 84], [30, 84], [30, 104.6], [-30, 104.6]].map(([a, y]) => at(a, y, -3.6)); pic(list, uv.closed, ...q, F[2]); const x = add(list[0], matS); x.visible = false; return x; })();
        // the clock, right to the minute, and the banner that says what the class is doing now
        const clock = add(G.merge(lobby.live.clock), matL), sign = lobby.live.banner, banner = [add(G.merge(sign.faces), matL), put([sign]), put([sign], S.lamp)].filter(Boolean); let said = null, told = -1;
        const keep = () => { const d = o.now ? o.now() : new Date(), m = d.getHours() * 60 + d.getMinutes(); if (m === told) return; told = m; L.paintClock(live, uv, d.getHours(), d.getMinutes()); live.work(); }, say = (w) => { w = String(w || "").trim(); if (w === said) return; said = w; banner.forEach((x) => { x.visible = !!w; }); if (w) { L.paintBanner(live, uv, w); live.work(); } next = 0; };

        /* ---------- through the two front doors: a colour-less shape in each doorway keeps it clear, so the room drawn behind it shows (js/hall3d.js paintOut) ---------- */
        const holes = {}; { const m = new T.MeshBasicMaterial({ colorWrite: false }); ends.push(() => m.dispose()); for (const [id, d] of [["town", ARCADEDOOR], ["ward", WARDDOOR]]) { const F = turned(WORLD, [0, d.yaw, 0]), at = (a, y, c) => G.at([d.x, 0, d.z], F, a, y, c), f = flat(), c = [0, 0, 0], y0 = 0.9, y1 = HIGH, b = -14, w = HALF, no = (v) => v.map((q) => -q); f.quad(at(-w, y0, b), at(w, y0, b), at(w, y1, b), at(-w, y1, b), c, { out: F[2] }).quad(at(-w, y0, b), at(w, y0, b), at(w, y0, -1), at(-w, y0, -1), c, { out: [0, 1, 0] }).quad(at(-w, y1, b), at(w, y1, b), at(w, y1, 0), at(-w, y1, 0), c, { out: [0, -1, 0] }); for (const s of [1, -1]) f.quad(at(s * w, y0, b), at(s * w, y0, 0), at(s * w, y1, 0), at(s * w, y1, b), c, { out: s > 0 ? no(F[0]) : F[0] }); const x = (holes[id] = add(f.done(), m, false)); x.renderOrder = -100; x.visible = false; } }

        /* ---------- the sky, the sea, what lies far out ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end); const off = faraway(), away = [add(off.solid(), S.solid), add(off.lamp(), S.lamp)]; await rest();
        const water = await makeSea(T, A, { y: SEA, rest, shapes: stood, calm, tier: rank, air: { AIR, SUNNY }, close: [DOCK.x - 260, DOCK.z0 + 40, DOCK.x + 330, DOCK.z1 + 130], deck: dark(rgb("#A8845E"), 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [{ x: LIGHT.x, z: LIGHT.z, top: 790, r0: 140, r1: 84, wall: rgb("#EDE6DA"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(rgb("#F2B33D"), 0.4), lampY: 676 }],
            blocks: [{ x: [ARCADEBOX.x0, ARCADEBOX.x1], z: [ARCADEBOX.z0, ARCADEBOX.z1], top: 336, wall: rgb("#2F5296"), glass: rgb("#FFC470"), panes: [214, 281], every: 170 }, { x: [WARDBOX.x0, WARDBOX.x1], z: [WARDBOX.z0, WARDBOX.z1], top: 300, wall: rgb("#5A3E9A"), glass: rgb("#5A3E9A"), panes: [30, 165], every: 248 }, { x: [LOBBYBOX.x0, LOBBYBOX.x1], z: [LOBBYBOX.z0, -40], top: 420, wall: rgb("#D9D3C6"), glass: rgb("#FFC470"), panes: [262, 356], every: 120 }] }); world.add(water.x); ends.push(water.end);

        /* ---------- what grows ---------- */
        const KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, TALL = { palm: 1.25, tree: 1.2, pine: 1.15 }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, inDoor = (x, z) => Math.abs(x) < 740 && z > -300 && z < 800, spots = all.flatMap((k) => k.plants || []).map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean == null || !lean ? part(x, z) * TAU : lean, hue: part(z, x), door: inDoor(x, z) }));
        const REACH = [1, 0.7, 0.45], LV = ["high", "medium", "low"], none = { group: new T.Group(), update() {}, through() {}, setQuality() {}, info: () => ({}), dispose() {} }, plants = await createPlants(T, { spots, lawn: Q.lawn, air: A, look: { AIR, SUNNY }, quality: LV[rank], calm }).catch((e) => { console.warn("No plants in town:", e); return none; }); world.add(plants.group); ends.push(() => plants.dispose()); await rest();
        const life = makeLife(T, A, { calm, water: (x, z) => landD(x, z + OUT) > 90 && !(Math.abs(x - BERTH.x) < 190 && z + OUT < 2400), pool() {} }); life.group.position.z = OUT; world.add(life.group); ends.push(life.end);
        const shine = halos(shines.length + sign.shines.length + 1), S0 = shines.length, S1 = S0 + sign.shines.length; world.add(shine.x); ends.push(shine.end);

        /* ---------- the student's pet comes along: the hall's own (js/hallCrew.js) ---------- */
        const key = new T.DirectionalLight("#FFD2A0", 3), fill = new T.HemisphereLight("#B9CBF2", "#8A6A5C", 1.5); key.position.set(SUN[0] * 500, SUN[1] * 500 + 120, SUN[2] * 500); scene.add(key, fill);
        const land = floor(solid), home = toHall(-600, 170), crew = o.you ? makeCrew(T, { scene, calm, land, home: { x: home[0], z: home[1] }, C }) : null; if (crew) { ends.push(() => crew.end()); crew.shine(false); crew.dress(Object.assign({}, you, { sign: "" })); }

        /* ---------- one moment ---------- */
        let next = 0, minute = 0;
        const near = (x, z) => { const l = [...lights, ...(said ? sign.lights : [])].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { const [a, b] = toHall(q[0], q[2]); A.lampP.value[i].set(a, q[1], b); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        /** The soft lights in the air, seen from here. Right beside one it steps back, so it never washes the view out; and it stands a little nearer than its glass (the sixth number), so what it lights shines too. */
        const glow = (x, y, z, t) => { const one = (i, a, b, c, s, v, off = 0) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), n = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * n, b + (y - b) * n, c + (z - c) * n, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }; shines.forEach((q, i) => one(i, ...q)); sign.shines.forEach((q, i) => (said ? one(S0 + i, ...q) : shine.put(S0 + i, 0, -9999, 0, 0, [0, 0, 0]))); const turn = calm ? 0.6 : 0.35 + 0.65 * Math.pow(Math.max(0, Math.cos(t * 0.35)), 8); one(S1, LIGHT.x, 679, LIGHT.z, 900 + 900 * turn, mul(WARM, 0.25 + 0.4 * turn), 60); };
        const opened = (at, id) => (Array.isArray(at.open) ? at.open.includes(id) : !!at.open && id === "town");
        function tick(dt, t, P, at) {
            const [x, z] = toTown(P.x, P.z), y = calm ? 0 : t, yaw = facing(P); next -= dt; if (next <= 0) { next = 0.12; near(x, z); } minute -= dt; if (minute <= 0) { minute = 1; keep(); }
            glow(x, P.y, z, t); shine.done(); water.tick(dt, y, P, at); if (harbor && harbor.tick) harbor.tick(dt, y, at, water.lift); plants.through(!at.here); plants.update(y, { x, z, yaw }); S.flag.uniforms.wt.value = rank < 2 ? y : 0;
            life.group.visible = !!at.here; if (at.here) { life.tick(dt, t, { x, z: z - OUT }, yaw); if (o.hear) for (const [sx, sz] of life.splashes()) o.hear("splash", clamp(1 - Math.hypot(sx - x, sz + OUT - z) / 700, 0.15, 1)); }
            for (const id in holes) holes[id].visible = !!at.here && opened(at, id); house.arcade.forEach((m) => { m.visible = !!at.here || !opened(at, "town"); }); house.ward.forEach((m) => { m.visible = !!at.here || !opened(at, "ward"); });   // the building they look out of is not in the picture
            if (crew) crew.step(dt, t, P, at.aspect, !at.here || !!at.inside || !!at.dock, { on: false, k: 0, len: 0, at: null }, null);
        }
        const dress = (q) => { you = q || {}; if (crew) crew.dress(Object.assign({}, you, { sign: "" })); say(you.live); shut.visible = !!you.shut; if (harbor && harbor.set) harbor.set(you); };
        keep(); dress(o.you); banner.forEach((x) => { x.visible = !!said; }); if (harbor && harbor.groups) for (const x of harbor.groups) if (!x.parent) world.add(x);
        const air = [sky.x, water.x, shine.x, life.group, ...away, ...banner, ...(harbor && harbor.groups ? harbor.groups : [])]; await A.bake(o.ren, scene, world, air, rest);
        const moves = new Set([life.group, water.x, sky.x, shine.x, plants.group, ...((harbor && harbor.groups) || [])]), only = onlySeen(T, { round: [SQUARE.x, SQUARE.z], cells: 64, grow: 6 }), below = (x) => { for (let q = x; q; q = q.parent) if (moves.has(q)) return true; return false; }; only.all(world, (x) => below(x) || Object.values(holes).includes(x)); only.near(REACH[rank]); ends.push(only.end);
        /** The camera as the ferry leaves, k from 0 to 1, on the hall's map. */
        const board = (k) => { if (k == null) { if (harbor && harbor.board) harbor.board(null); return null; } const e = k * k * (3 - 2 * k), q = (harbor && harbor.board && harbor.board(k)) || { x: BERTH.x, y: 96 + 2 * Math.sin(k * 5), z: BERTH.z + 760 * e, yaw: 0, pitch: 0 }, [x, z] = toHall(q.x, q.z); return { ...q, x, z, yaw: q.yaw + Math.PI / 2 }; };
        return {
            scene, only, land, crew, tick, end, dress, board, sea: water, plants, stops: ROOMS.town.stops.filter((s) => sea || (s.id !== "ferry" && s.id !== "lob-ferry")),
            tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); only.near(REACH[k]); water.tier(k); plants.setQuality(LV[k]); if (harbor && harbor.tier) harbor.tier(k); },
            /** How far the light is down, for the walk in at a door. */
            dim(k) { A.dim.value = 1 - 0.55 * k; }, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
            under(hx, hz) { const [x, z] = toTown(hx, hz); return (harbor && harbor.under && harbor.under(x, z)) || (Math.abs(x - DOCK.x) < DOCK.w && z > DOCK.z0 + 30 ? "wood" : Q.underfoot(x, z)); },
            info: () => ({ live: said, minute: told, shut: shut.visible, solids: solid.length, pet: crew ? crew.info() : null }),
        };
    } catch (e) { end(); throw e; }
}
/** Only what a painted shape needs, so shapes from both kits of tools can be joined. */
const plain = (g) => ({ p: g.p, n: g.n, c: g.c, t: g.t, i: g.i });
/** A joined shape in n parts, each triangle where pick(x, y, z) of its middle says. */
function cut(g, n, pick) {
    const V = g.p.length / 3, to = Array.from({ length: n }, () => ({ i: [], at: new Map() })); for (let t = 0; t < g.i.length; t += 3) { const m = [0, 0, 0]; for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) m[a] += g.p[g.i[t + k] * 3 + a] / 3; const q = to[pick(...m)]; for (let k = 0; k < 3; k++) { const v = g.i[t + k]; let at = q.at.get(v); if (at === undefined) q.at.set(v, (at = q.at.size)); q.i.push(at); } }
    return to.filter((q) => q.i.length).map((q) => { const o = { ...g, i: new Uint32Array(q.i) }, from = [...q.at.keys()]; for (const key of Object.keys(g)) { const a = g[key]; if (key === "i" || !ArrayBuffer.isView(a) || a.length % V) continue; const w = a.length / V, b = new a.constructor(from.length * w); from.forEach((v, j) => { for (let c = 0; c < w; c++) b[j * w + c] = a[v * w + c]; }); o[key] = b; } return o; });
}
const size = ({ p }) => { const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i++) { a[i % 3] = Math.min(a[i % 3], p[i]); b[i % 3] = Math.max(b[i % 3], p[i]); } return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };

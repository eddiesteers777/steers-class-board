/* ==========================================
   Anchor Board — the town of Anchor Harbor (Dec 24 2026, QUEUE 375): the room between the buildings. The Main Lobby with its clock tower, the Arcade and the Wardrobe as
   they really are inside, the round square, the seaside walk, and the way down to the ferry, with the lighthouse far out ahead. js/hall3d.js walks, looks and draws in it
   with the hall's own code, as it did on the way to the lighthouse (js/coast3d.js, which this is put together like).
     the island, the square, the walk, the hedges, what grows   js/townSquare.js
     the Main Lobby from outside                                js/townLobby.js
     the Arcade and the Wardrobe from outside                   js/townFronts.js
     the dock, the kiosk and the ferry                          js/harborFerry.js
     Harbor Park behind the lobby, its two lanes and six places  js/park3d.js (js/parkMap.js), made once they stand in the town
     where everything stands                                    js/townMap.js, on the town's own map; a group turned a quarter puts it on the hall's

   openTown(T, o) -> the room, everything it says and is told on the HALL's map:
     { scene, only, tier(k), stops, land, crew, tick(dt, t, P, at), dim(k), end(), warm(), dress(you), under(x, z), board(k), info() }
     o: { ren, rank (0 High, 1 Medium, 2 Low), C (colors), calm, you, ink(sheet) (paint a picture sheet a little at a time), hear(name, loud),
          rest() (let the page breathe), home (they are coming back on the ferry: it lies bow to the land), now() (the time on the clock; left out: this device's) }
     o.you: live (words for the banner under the lobby's name while the class is doing something, or ""), walk (falsy: no ferry today), sea (false: this class has no My Path: no dock, no ferry door, nothing that points to one), fair (true or false: the zip line to the fair's island stands at the end of the seaside walk, js/townZip.js; left out: no zip line, and nothing of it is loaded), and what js/hallCrew.js wants for the pet
     at:    { here (they stand in the town), all (draw all of it, seen or not: tests), open: ids in js/hallStops.js WAYS whose doors are open now ("town": the Arcade's, "ward"), aspect, inside, dock }
   While at.here is false only what can show through an open door is drawn; js/hall3d.js narrows the view to the doorway, so js/onlySeen.js leaves out the rest.
   The Arcade's and the Wardrobe's doors are the engine's (js/hallDoors.js, one pair for both sides). The Wardrobe's have their own name and lights on this side, and their
   "Closed for now"; the Arcade's have theirs inside, so what is over that door out here is in here, and so are the lobby's three pairs, which never open.
     zip     js/townZip.js makeZip() (null for a class without the fair: then that file isn't even loaded): zip.board(k) and zip.land(k) are the ride out and in
     port    js/harborFerry.js makePort() (null when there is no sea): port.land(k) and port.aboard(body) are for coming in on the ferry
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUN, LAMPS } from "./coastLight.js?v=8";
import { skins, bag, flat, lathe, KINDS } from "./coastSkin.js?v=10";
import { SEA } from "./pathIsles.js?v=4";
import { makeSea } from "./seaWater.js?v=4";
import { createPlants } from "./outsidePlants.js?v=4";
import { onlySeen } from "./onlySeen.js?v=2";
import { makeLife } from "./coastLife.js?v=11";
import { ROOMS } from "./hallStops.js?v=13";
import { HALF, HIGH, pairOf } from "./hallDoors.js?v=12";
import { makeCrew } from "./hallCrew.js?v=5";
import { makePort } from "./harborFerry.js?v=20";
import { blocks, onDock } from "./harbor.js?v=20";
import { SQUARE, ARCADEBOX, WARDBOX, LOBBYBOX, ARCADEDOOR, WARDDOOR, DOCK, BERTH, LIGHT, shoreD, outside, floor, toHall, toTown, ZIPGROUND, onDeck } from "./townMap.js?v=19";
import * as Q from "./townSquare.js?v=22";
import * as L from "./townLobby.js?v=22";
import * as B from "./townFronts.js?v=20";
import * as Pt from "./townPaint.js?v=1";
import { WARM, NAVY, cut } from "./townKit.js?v=9";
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
const { rgb, light, dark, mul, turned, WORLD, TAU, clamp } = G;
/** Where the gulls circle and the buoys ride: js/coastLife.js has them round 0, 0; here that is a place out in the harbor. */
const OUT = 2100;
/** What the shadows cover: the town, up to the vane on the clock tower. */
const BOX = [[-1520, -60, -1040], [1340, 1110, 1240]], WIDER = [BOX[0], [1460, 1110, 1240]];   // WIDER: the zip line's station too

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
    const scene = new T.Scene(), world = new T.Group(), ends = [], { C, calm, rest } = o, sea = !o.you || o.you.sea !== false; let you = o.you || {}, rank = o.rank || 0, dead = false; const fair = you.fair != null;
    const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); }; { const [x, z] = toHall(0, 0); world.position.set(x, 0, z); world.rotation.y = -Math.PI / 2; } scene.add(world);
    const facing = (P) => Math.atan2(-Math.cos(P.yaw || 0), Math.sin(P.yaw || 0));   // the way they look, on the town's map
    try {
        const Zip = fair ? await import("./townZip.js?v=13") : null, A = await makeLight(T, M, 0.7, { box: fair ? WIDER : BOX }); A.lvl.value = rank; A.haze.value = 7600; ends.push(() => A.end()); await rest(); const two = second(T, M); Object.assign(A, two.own); ends.push(() => two.end()); const S = await skins(T, M, A, rest, SUNNY2); ends.push(() => S.end()); await rest();
        const still = (x, cull = true) => { x.frustumCulled = cull; x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); return x; }, add = (g, m, cull) => (g ? still(S.mesh(g, m), cull) : null);

        /* ---------- the pictures: one sheet for everything painted, and a small one for what changes (the clock's faces and the banner) ---------- */
        const names = sheet(2048), live = sheet(1024), uv = { ...B.art(names), ...L.art(names), ...Q.art(names, { sea, zip: fair }), ...L.liveArt(live) }; ends.push(() => { names.end(); live.end(); });
        const boards = sea ? sheet(1536) : null, running = () => !!you.walk, port = sea ? await makePort(T, { S, names: boards, level: rank, rest, calm, home: !!o.home, running: running() }) : null; if (port) ends.push(() => { port.end(); boards.end(); }); await o.ink(names); if (boards) await o.ink(boards); await rest();
        if (port) { port.sign(S.paint(boards.tex(), 0.95)); boards.tex().anisotropy = 8; world.add(port.group); }

        /* ---------- everything that stands still, as few shapes as can be ---------- */
        const made = (f) => { const was = G.detail([1, 0.62, 0.3][rank]); try { return f(); } finally { G.detail(was); } };   // rounder on a stronger device: worked out once, for the level it starts at (js/shape3d.js detail)
        const square = made(() => Q.townSquare(uv, { sea, zip: fair })), lobby = made(() => L.townLobby(uv, { sea })); await rest(); const fronts = made(() => B.townFronts(uv)); await rest(); const lobbyDoors = ["arcade", "ferry", "ward"].filter((id) => sea || id !== "ferry"); made(() => {
        Q.doorFace(fronts.arcade, uv, ARCADEDOOR, "arcade"); for (const id of lobbyDoors) Q.doorFace(lobby, uv, outside(id), "lobby"); });
        const zip = Zip ? await Zip.makeZip(T, { S, rank, calm, rest, ink: o.ink, fine: made }) : null; if (zip) { ends.push(() => zip.end()); world.add(zip.group); }
        const easel = sheet(rank > 1 ? 512 : 1024), pics = Pt.art(easel, rank > 1 ? 0.5 : 1); await o.ink(easel); easel.tex().anisotropy = 8; ends.push(() => easel.end()); const paint = made(() => Pt.makePaint(T, { S, rank, uv: pics, paint: S.paint(easel.tex(), 0.95) })); ends.push(() => paint.end()); world.add(paint.group);   // the painting place at the walk's west end (js/townPaint.js): draws itself plainer from far off, and not at all from farther
        const own = [square, lobby], all = [...own, fronts.arcade, fronts.ward, paint, ...(zip ? [zip] : [])], solid = all.flatMap((k) => k.solid), shines = all.flatMap((k) => k.shines).concat(port ? port.shines : []), lights = all.flatMap((k) => k.lights).concat(port ? port.lights : []), matS = S.paint(names.tex(), 0.95), matL = S.paint(live.tex(), 0.95); names.tex().anisotropy = live.tex().anisotropy = 8;
        const south = [], yard = [], hid = (x, tall = false) => { if (!x) return x; x.geometry.computeBoundingBox(); const { min: a, max: b } = x.geometry.boundingBox; south.push([x, { x0: a.x, x1: b.x, z0: a.z, z1: b.z }, tall]); return x; }, small = [KINDS.rope, KINDS.metal].map((q) => Object.values(KINDS).indexOf(q)), fine = bag(), stood = [], put = (list, m = S.solid) => { const b = bag(); for (const k of list) b.by[m === S.solid ? "solid" : "lamp"].push(...k.b.by[m === S.solid ? "solid" : "lamp"]); const g = b.by.solid.length ? b.solid() : b.by.lamp.length ? b.lamp() : null; return g ? add(g, m) : null; };
        for (const k of own) k.b.by.solid = k.b.by.solid.filter((q) => { const yes = q.k && small.includes(Math.round(q.k[2])) && Math.max(...size(q)) < 44; if (yes) fine.by.solid.push(q); return !yes; });   // rope, brass and iron fittings: nobody can make them out from across the square
        // each in a few parts, so what a door or a corner hides isn't drawn (a few more draws, far fewer triangles through a doorway): the seaside walk, the square, the gardens; the lobby's tower, its porch, its walls
        { const g = square.b.solid(); stood.push(g); cut(g, 10, (x, y, z) => (z < -1030 ? 9 : z > 612 ? (x < -420 ? 0 : x < 420 ? 1 : 2) : z < -338 || Math.abs(x) > 776 || (z < -90 && Math.abs(x) > 600) ? 3 : z < 330 ? (x < 0 ? 4 : 5) : x < -300 ? 6 : x < 300 ? 7 : 8)).forEach((q) => { const x = add(q, S.solid); if (q.part === 9) yard.push(x); else if (q.part !== 3) hid(x); }); } await rest(); cut(lobby.b.solid(), 9, (x, y, z) => (y > 470 ? 0 : z < -340 ? (y > 252 ? 1 : 2) : (y > 252 ? 3 : 6) + (x < -190 ? 0 : x < 190 ? 1 : 2))).forEach((q) => { const x = add(q, S.solid); if (q.part) hid(x, q.part > 2 || null); }); await rest(); const isleLand = Isle.isleShore(), bare = (() => { const b = bag(); b.put("land", ...isleLand); return add(b.solid(), S.solid); })();   // the arena's island, just its land, until js/park3d.js has built on it
         stood.push(...isleLand, ...West.isleShore(), ...North.isleShore(), paint.foam); if (port) stood.push(...port.foam); if (zip) { stood.push(zip.foam); [...zip.stand, ...zip.away].forEach((x) => hid(x, true)); } if (fine.by.solid.length) cut(fine.solid(), 3, (x) => (x < -300 ? 0 : x < 300 ? 1 : 2)).forEach((q) => { const x = add(q, S.solid); x.userData.reach = 1000; hid(x); }); put(own, S.lamp); await rest();
        const cloth = all.flatMap((k) => k.flags); if (cloth.length) add(G.merge(cloth), S.flag); add(G.merge([...own.flatMap((k) => k.faces), ...fronts.ward.faces, ...fronts.arcade.faces]), matS); await rest();
        // the two buildings apart, so either can be left out while they look out of it. arcade[], ward[]
        const house = {}; for (const id of ["arcade", "ward"]) { house[id] = [...cut(fronts[id].b.solid(), 4, (x, y, z) => (y > 300 ? 0 : z < -60 ? 1 : Math.abs(x) < 850 ? 2 : 3)).map((q) => { const x = add(q, S.solid); if (q.part) hid(x, q.part > 1 || null); return x; }), put([fronts[id]], S.lamp)].filter(Boolean); await rest(); }   // its top, its back, its front, its far side
        { const seen = await photo(T, "../art/hall/windows.webp?v=1"), rooms = [...fronts.arcade.rooms, ...fronts.ward.rooms]; if (seen) { ends.push(() => seen.dispose()); const x = S.rooms(seen, rooms); x.frustumCulled = false; world.add(x); } const den = fronts.arcade.den && await photo(T, "../art/hall/denin.webp?v=1"); if (den) { ends.push(() => den.dispose()); const x = S.rooms(den, fronts.arcade.den); world.add(x); house.arcade.push(x); } }
        // the lobby's own doors, shut: the lobby is a page of its own, so nothing is ever seen through them. Painted, not lit, like every pair (js/hallDoors.js)
        { const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); ends.push(() => m.dispose()); const list = lobbyDoors.flatMap((id) => { const d = outside(id), F = turned(WORLD, [0, d.yaw, 0]), at = (a, y, c) => G.at([d.x, 0.6, d.z], F, a, y, c), f = flat(), nv = mul(NAVY, 0.3); f.quad(at(-HALF - 2, 0, -10.6), at(HALF + 2, 0, -10.6), at(HALF + 2, HIGH + 2, -10.6), at(-HALF - 2, HIGH + 2, -10.6), nv, { out: F[2] }); for (const s of [1, -1]) f.quad(at(s * HALF, 0, -10.6), at(s * HALF, 0, 0.4), at(s * HALF, HIGH, 0.4), at(s * HALF, HIGH, -10.6), mul(NAVY, 0.55), { out: F[0].map((v) => -s * v) }); f.quad(at(-HALF, HIGH, -10.6), at(HALF, HIGH, -10.6), at(HALF, HIGH, 0.4), at(-HALF, HIGH, 0.4), mul(NAVY, 0.4), { out: [0, -1, 0] }); return [G.place(facingOnly(pairOf(C, id)), at(0, 0, -8), F), f.done()]; }); hid(add(plain(G.merge(list.map(plain))), m), true); }
        // the clock, right to the minute, and the banner that says what the class is doing now
        const clock = add(G.merge(lobby.live.clock), matL), sign = lobby.live.banner, banner = [add(G.merge(sign.faces), matL), put([sign]), put([sign], S.lamp)].filter(Boolean); let said = null, told = -1;
        const keep = () => { const d = o.now ? o.now() : new Date(), m = d.getHours() * 60 + d.getMinutes(); if (m === told) return; told = m; L.paintClock(live, uv, d.getHours(), d.getMinutes()); live.work(); }, say = (w) => { w = String(w || "").trim(); if (w === said) return; said = w; banner.forEach((x) => { x.visible = !!w; }); if (w) { L.paintBanner(live, uv, w); live.work(); } next = 0; };

        /* ---------- through the two front doors: a colour-less shape in each doorway keeps it clear, so the room drawn behind it shows (js/hall3d.js paintOut) ---------- */
        const holes = {}; { const m = new T.MeshBasicMaterial({ colorWrite: false }); ends.push(() => m.dispose()); for (const [id, d] of [["town", ARCADEDOOR], ["ward", WARDDOOR]]) { const F = turned(WORLD, [0, d.yaw, 0]), at = (a, y, c) => G.at([d.x, 0, d.z], F, a, y, c), f = flat(), c = [0, 0, 0], y0 = 0.9, y1 = HIGH, b = -14, w = HALF, no = (v) => v.map((q) => -q); f.quad(at(-w, y0, b), at(w, y0, b), at(w, y1, b), at(-w, y1, b), c, { out: F[2] }).quad(at(-w, y0, b), at(w, y0, b), at(w, y0, -1), at(-w, y0, -1), c, { out: [0, 1, 0] }).quad(at(-w, y1, b), at(w, y1, b), at(w, y1, 0), at(-w, y1, 0), c, { out: [0, -1, 0] }); for (const s of [1, -1]) f.quad(at(s * w, y0, b), at(s * w, y0, 0), at(s * w, y1, 0), at(s * w, y1, b), c, { out: s > 0 ? no(F[0]) : F[0] }); const x = (holes[id] = add(f.done(), m, false)); x.renderOrder = -100; x.visible = false; } }

        /* ---------- the sky, the sea, what lies far out ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end); const off = faraway(), away = [add(off.solid(), S.solid), add(off.lamp(), S.lamp)]; await rest();
        const water = await makeSea(T, A, { y: SEA, rest, shapes: stood, across: 600, down: 440, calm, tier: rank, air: { AIR, SUNNY: SUNNY2 }, close: [DOCK.x - 260, DOCK.z0 + 40, DOCK.x + 330, DOCK.z1 + 130], deck: dark(rgb("#A8845E"), 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [{ x: LIGHT.x, z: LIGHT.z, top: 790, r0: 140, r1: 84, wall: rgb("#EDE6DA"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(rgb("#F2B33D"), 0.4), lampY: 676 }],
            blocks: [{ x: [ARCADEBOX.x0, ARCADEBOX.x1], z: [ARCADEBOX.z0, ARCADEBOX.z1], top: 336, wall: rgb("#2F5296"), glass: rgb("#FFC470"), panes: [214, 281], every: 170 }, { x: [WARDBOX.x0, WARDBOX.x1], z: [WARDBOX.z0, WARDBOX.z1], top: 300, wall: rgb("#5A3E9A"), glass: rgb("#5A3E9A"), panes: [30, 165], every: 248 }, { x: [LOBBYBOX.x0, LOBBYBOX.x1], z: [LOBBYBOX.z0, -40], top: 420, wall: rgb("#D9D3C6"), glass: rgb("#FFC470"), panes: [262, 356], every: 120 }] }); world.add(water.x); ends.push(water.end); if (port) port.water(water);

        /* ---------- Harbor Park: the gates of its lanes now, the rest once they walk about (js/park3d.js). front, back: which plants of the town, and of the park, can be seen from where they stand ---------- */
        let glints = null, out = null, room = 0, every = false; const airs = (n) => { if (n <= room) return; if (out) { world.remove(out.x); out.end(); } else ends.push(() => out.end()); room = n; out = halos(n); world.add(out.x); };   /* the soft lights of the island they are near: one lot, for only one of the three is ever drawn in full */ const front = { near: true, shows: (x, z) => every || park.townShows({ x0: x - 70, x1: x + 70, z0: z, z1: z }, true) }, back = { near: false, shows: (x, z) => every || park.parkShows(x, z) }, over = { near: false, shows: () => true }, overWest = { near: false, shows: () => true }, overNorth = { near: false, shows: () => true }, park = makePark(T, { S, A, two, rank, rest, ink: o.ink, ren: o.ren, scene, others: () => [...scene.children.filter((x) => x !== world && !x.isLight), ...world.children.filter((x) => x !== park.group && x !== plants.group)], trees: (on) => { back.near = every = on; plants.again(); if (on) plants.update(0, { x: 0, z: 1500 }); }, done: () => { back.near = false; redo = true; glints = halos(park.shines.length); world.add(glints.x); ends.push(glints.end); if (park.isle.on) airs(park.isle.shines.length); lay(); }, west: (q) => { airs(q.shines.length); redo = true; } }); world.add(park.group, park.gates, park.isle.group, park.west.group, park.north.group); ends.push(park.end);

        /* ---------- what grows ---------- */
        const tall = (k) => k !== "bush" && k !== "flowers", KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, TALL = { palm: 1.25, tree: 1.2, pine: 1.15 }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, inDoor = (x, z) => Math.abs(x) < 740 && z > -300 && z < 800, spots = all.flatMap((k) => k.plants || []).map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean == null || !lean ? part(x, z) * TAU : lean, hue: part(z, x), door: inDoor(x, z), on: z > -300 ? front : undefined })).concat(grown.map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean == null || !lean ? part(x, z) * TAU : lean, hue: part(z, x), door: false, on: back }))).concat((Isle.islePlants || []).map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean == null || !lean ? part(x, z) * TAU : lean, hue: part(z, x), door: false, on: over })), West.islePlants.map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean == null || !lean ? part(x, z) * TAU : lean, hue: part(z, x), door: false, on: overWest })), North.islePlants.map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * (TALL[k] || 1), turn: lean == null || !lean ? part(x, z) * TAU : lean, hue: part(z, x), door: false, on: overNorth })));
        const REACH = [1, 0.7, 0.45], LV = ["high", "medium", "low"], none = { group: new T.Group(), update() {}, through() {}, setQuality() {}, info: () => ({}), dispose() {} }, plants = await createPlants(T, { spots, lawn: Q.lawn, air: A, look: { AIR, SUNNY: SUNNY2 }, quality: LV[rank], calm }).catch((e) => { console.warn("No plants in town:", e); return none; }); world.add(plants.group); ends.push(() => plants.dispose()); await rest();
        const life = makeLife(T, A, { calm, water: (x, z) => shoreD(x, z + OUT) > 90 && !(Math.abs(x - BERTH.x) < 190 && z + OUT < 2400), pool() {} }); life.group.position.z = OUT; world.add(life.group); ends.push(life.end);
        const shine = halos(shines.length + sign.shines.length + 2 + 16), S0 = shines.length, S1 = S0 + sign.shines.length, S2 = S1 + 2; world.add(shine.x); ends.push(shine.end);

        /* ---------- the student's pet comes along: the hall's own (js/hallCrew.js) ---------- */
        const key = new T.DirectionalLight("#FFD2A0", 3), fill = new T.HemisphereLight("#B9CBF2", "#8A6A5C", 1.5); key.position.set(SUN[0] * 500, SUN[1] * 500 + 120, SUN[2] * 500); scene.add(key, fill);
        let F = null; const trees = [...grown, ...(Isle.islePlants || []), ...West.islePlants, ...North.islePlants].filter(([k]) => tall(k)).map(([, x, z]) => [x, z, 13]).concat(Isle.isleSolid || [], Bridge.bridgeSolid || [], West.isleSolid, westBridge, North.isleSolid, northBridge), shut = LANES.flatMap((l) => [1, -1].map((s) => [l.x + s * 27, l.mouth, 30])), lay = () => { F = floor([...solid, ...(park.open ? trees : shut), ...(port ? blocks(running()) : [[DOCK.x, DOCK.z0 + 90, 76]])], 20, fair ? ZIPGROUND : []); }, land = { open: (...a) => F.open(...a), stand: (...a) => F.stand(...a), slide: (...a) => F.slide(...a), way: (...a) => F.way(...a) }; lay();   // no walking past the chain on a day without a ferry, so the floor is laid again when that changes, and when the lanes to the park open
        const home = toHall(-600, 170), crew = o.you ? makeCrew(T, { scene, calm, land, home: { x: home[0], z: home[1] }, C }) : null; if (crew) { ends.push(() => crew.end()); crew.shine(false); crew.dress(Object.assign({}, you, { sign: "" })); }

        /* ---------- one moment ---------- */
        let next = 0, minute = 0, was = null;
        const near = (x, z) => { const l = [...lights, ...park.lights, ...park.isle.lights, ...park.west.lights, ...park.north.lights, ...(said ? sign.lights : [])].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { const [a, b] = toHall(q[0], q[2]); A.lampP.value[i].set(a, q[1], b); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        /** The soft lights in the air, seen from here. Right beside one it steps back, so it never washes the view out; and it stands a little nearer than its glass (the sixth number), so what it lights shines too. */
        const glow = (x, y, z, t) => { let put = shine.put; const one = (i, a, b, c, s, v, off = 0) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), n = Math.min(off, d * 0.5) / d; put(i, a + (x - a) * n, b + (y - b) * n, c + (z - c) * n, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }; shines.forEach((q, i) => one(i, ...q)); sign.shines.forEach((q, i) => (said ? one(S0 + i, ...q) : shine.put(S0 + i, 0, -9999, 0, 0, [0, 0, 0]))); const turn = calm ? 0.6 : 0.35 + 0.65 * Math.pow(Math.max(0, Math.cos(t * 0.35)), 8); one(S1, LIGHT.x, 679, LIGHT.z, 900 + 900 * turn, mul(WARM, 0.25 + 0.4 * turn), 60); if (port) { const [a, b, c, s, v] = port.lamp(); one(S1 + 1, a, b, c, s, v, 8); } { const q = park.west.far; let n = S2; if (q && q.seen) for (const l of q.shines) one(n++, ...l); shine.x.count = n; } if (glints && park.sight.park) { put = glints.put; park.shines.forEach((q, i) => one(i, ...q)); glints.done(); } const isle = park.west.seen ? park.west : park.north.seen ? park.north : park.isle.seen ? park.isle : null; if (out && isle) { put = out.put; isle.shines.forEach((q, i) => one(i, ...q)); out.x.count = isle.shines.length; out.done(); } };
        const opened = (at, id) => (Array.isArray(at.open) ? at.open.includes(id) : !!at.open && id === "town");
        /** Behind the buildings only the park is drawn, in front of them only the town; at the lanes, and through them, some of both. */
        const gone = {}; let soon = 0.6, from = true, redo = false; const sights = (x, z, here, above) => {
            if (!park.look(x, z, here, above) && !redo) return; redo = false; const { town, park: p } = park.sight, b = p && park.ready; for (const [m, box, tall] of south) m.visible = town || park.townShows(box, tall); for (const m of yard) m.visible = p; if (port) port.group.visible = town; if (glints) glints.x.visible = b; const far = park.isle.near; if (out) out.x.visible = park.isle.seen || park.west.seen || park.north.seen; const w = park.west.seen, nn = park.north.seen; bare.visible = !park.isle.ground || !park.ready;
            if (back.near !== b || from !== town || over.near !== far || overWest.near !== w || overNorth.near !== nn) { back.near = b; from = town; over.near = far; overWest.near = w; overNorth.near = nn; plants.again(); }
        };
        function tick(dt, t, P, at) {
            const [x, z] = toTown(P.x, P.z), y = calm ? 0 : t, yaw = facing(P); sights(x, z, !!at.here, P.y > 400 || !!at.all); park.tick(dt, calm); if (at.here && park.state === "" && !park.closed && (soon -= dt) <= 0) park.build(); next -= dt; if (next <= 0) { next = 0.12; near(x, z); } minute -= dt; if (minute <= 0) { minute = 1; keep(); }
            A.haze.value = P.y > 2000 ? 60000 : 7600;   /* from high up: the whole harbor, clear (pictures from above) */ glow(x, P.y, z, t); shine.done(); water.tick(dt, y, P, at); if (port) { port.tall(at.aspect < 1); port.tick(dt, y); } if (zip) zip.tick(t, x, z); paint.tick(x, z); plants.through(!at.here); plants.update(y, P.y > 400 ? { x, z } : { x, z, yaw }); S.flag.uniforms.wt.value = rank < 2 ? y : 0;
            life.group.visible = !!at.here; if (at.here) { life.tick(dt, t, { x, z: z - OUT }, yaw); if (o.hear) for (const [sx, sz] of life.splashes()) o.hear("splash", clamp(1 - Math.hypot(sx - x, sz + OUT - z) / 700, 0.15, 1)); }
            for (const id in holes) holes[id].visible = !!at.here && opened(at, id); for (const [id, l] of [["town", house.arcade], ["ward", house.ward]]) { const no = !at.here && opened(at, id); if (no || gone[id]) l.forEach((m) => { m.visible = !no; }); if (gone[id] && !no) redo = true; gone[id] = no; }   // the building they look out of is not in the picture
            if (was !== !!at.here) { was = !!at.here; only.near(REACH[rank] * (was ? 1 : 0.4)); }   // through a doorway nobody makes out the brass and the rope
            if (crew) crew.step(dt, t, P, at.aspect, !at.here || !!at.inside || !!at.dock, { on: false, k: 0, len: 0, at: null }, null);
        }
        const dress = (q) => { const was = running(); you = Object.assign({}, you, q); if (crew) crew.dress(Object.assign({}, you, { sign: "" })); say(you.live); if (port && was !== running()) { port.set({ running: running() }); lay(); } };
        keep(); dress(o.you); banner.forEach((x) => { x.visible = !!said; });
        const air = [park.gates, bare, sky.x, water.x, shine.x, life.group, ...away, ...banner, ...(port ? port.hide : []), ...(zip ? zip.air : [])]; await A.bake(o.ren, scene, world, air, rest);
        const moves = new Set([park.group, park.isle.group, park.west.group, park.north.group, park.gates, life.group, water.x, sky.x, shine.x, plants.group, ...(port ? port.moves : []), paint.group, ...(zip ? [zip.group] : [])]), only = onlySeen(T, { round: [SQUARE.x, SQUARE.z], cells: 64, grow: 6 }), below = (x) => { for (let q = x; q; q = q.parent) if (moves.has(q)) return true; return false; }; only.all(world, (x) => below(x) || Object.values(holes).includes(x)); only.near(REACH[rank]); ends.push(only.end); if (zip) { const on = only.on; only.on = (yes) => { on(yes); zip.on(yes); }; }
        return {
            scene, only, park, land, /** Harbor Park closed by their teacher, or opened again: its gates, and the ground behind them. */ shutPark(on) { if (park.closed === !!on) return; park.shut(on); soon = 0.6; lay(); }, crew, tick, end, dress, port, zip, sea: water, plants, /** The camera as the ferry leaves with them, k from 0 to 1, on the hall's map; null: all back at the dock. */ board: (k) => (port ? port.board(k) : null), stops: ROOMS.town.stops.filter((s) => (sea || (s.id !== "ferry" && s.id !== "lob-ferry")) && (fair || s.id !== "zip")),
            tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); was = null; water.tier(k); plants.setQuality(LV[k]); if (port) port.tier(k); paint.tier(k); },
            /** How far the light is down, for the walk in at a door. */
            dim(k) { A.dim.value = 1 - 0.55 * k; }, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
            under(hx, hz) { const [x, z] = toTown(hx, hz); return (port && onDock(x, z) && z > DOCK.z0 + 30) || onDeck(x, z) ? "wood" : Q.underfoot(x, z); },
            info: () => ({ live: said, minute: told, walk: running(), solids: solid.length, ...(zip && { fair: true }), pet: crew ? crew.info() : null, park: park.info() }),
        };
    } catch (e) { end(); throw e; }
}
/** A shut pair without the back of it: these never open, so nobody is ever behind them, and it is half of what they cost to draw. */
const facingOnly = (g) => ({ ...g, i: g.i.filter((_, k) => { const a = k - (k % 3); return g.p[g.i[a] * 3 + 2] + g.p[g.i[a + 1] * 3 + 2] + g.p[g.i[a + 2] * 3 + 2] > -0.3; }) });
/** Only what a painted shape needs, so shapes from both kits of tools can be joined. */
const plain = (g) => ({ p: g.p, n: g.n, c: g.c, t: g.t, i: g.i });
const size = ({ p }) => { const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i++) { a[i % 3] = Math.min(a[i % 3], p[i]); b[i % 3] = Math.max(b[i % 3], p[i]); } return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };

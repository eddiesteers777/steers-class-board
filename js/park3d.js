/* ==========================================
   Anchor Board — Harbor Park, behind the Main Lobby (Dec 24 2026, QUEUE 376): makes the six places to play and everything between them stand in the town's own scene, a
   little at a time while the student walks about on the square, and says which of it can be seen. Where things are: js/parkMap.js. What they look like: js/parkPlace.js (the
   soccer field and the basketball court, as in the two games), js/parkCourts.js (sand volleyball, tennis, baseball, the track), js/parkLand.js (lanes, walks, signs, plants).
     makePark(T, o) -> { group, ready (true once it stands), build(), tick(dt, x, z, yaw, here), gates (the lanes' leaves), lights, shines, moves, shut(on) (closed by their teacher), info(), end() }
       o: { S (js/coastSkin.js skins), A (the light), rank, rest, ink, ren, scene, world, others() (what else is in the scene: not drawn into the park's shadows), trees(on) (all of them stand there while the shadows are drawn), two (js/parkLight.js second()), done() }
     isle: { group, lights, shines, seen }: Tip Tide Arena on its own island over the bridge (js/arenaIsle.js, js/arenaBridge.js, js/arenaHouse.js; js/parkMap.js ARENA). It stands far out in the open, so it can be seen from places no other
       part of the park can: it is drawn whenever they are out here and no building hides it. If it can't be made, the park opens without it.
     west: { group, lights, shines, seen, far, full }: Full Tide Stadium on its island on the other side (js/bowlIsle.js, js/bowlBridge.js, js/bowlHouse.js; js/parkMap.js BOWL). A slow device has no room for a second island drawn in
       full, so from anywhere but the west half of the park a plain, small shape of it stands there instead (far: js/arenaFar.js bowlFar(), two draws, there from the first moment). The real one is made the first time someone walks
       that way, and shown only near it (NEAR); full: it is showing. From there the two islands lie opposite each other, so no picture ever holds both in full.
     north: the same again (Dec 27 2026): Riptide Stadium on its island behind the lookout (js/ridgeIsle.js, js/ridgeBridge.js, js/ridgeHouse.js; js/parkMap.js RIDGE), its plain shape js/arenaFar.js ridgeFar(). The real one is made when someone walks
       north toward it. Of the two, never both in full: the nearer one is (settle()). And while it is, the arena across the water stands there as its own plain shape too (js/arenaFar.js arenaFar(), isle.plain): so no picture holds two islands in full.
     look(x, z, here, above) -> true when it changed; townShows(box, tall), parkShows(x, z): what of either side can be seen from there (js/parkMap.js gaps, openings).
     build(): once, and the promise is the same one however often it is asked. If it can't be made the lanes' gates stay shut and the town is as it was.
========================================== */
import * as G from "./shape3d.js?v=2";
import { sheet } from "./hallKit.js?v=5";
import { bag, KINDS } from "./coastSkin.js?v=10";
import { onlySeen } from "./onlySeen.js?v=2";
import { kit, into, cut } from "./townKit.js?v=9";
import * as P from "./parkMap.js?v=15";
import { ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX } from "./townMap.js?v=19";
import { place, art } from "./parkPlace.js?v=17";
import { COURTS, courtArt, shelter } from "./parkCourts.js?v=18";
import { LAND_STEPS, landArt, standArt, leaves, gameStand } from "./parkLand.js?v=18";
import { arenaArt } from "./arenaArt.js?v=3";
import { isle } from "./arenaIsle.js?v=4";
import { bridge } from "./arenaBridge.js?v=3";
import { house } from "./arenaHouse.js?v=3";
import { bowlArt } from "./bowlArt.js?v=2";
import { isle as bowlIsle } from "./bowlIsle.js?v=3";
import { bridge as bowlBridge } from "./bowlBridge.js?v=2";
import { house as bowlHouse } from "./bowlHouse.js?v=2";
import { ridgeArt } from "./ridgeArt.js?v=1";
import { isle as ridgeIsle } from "./ridgeIsle.js?v=1";
import { bridge as ridgeBridge } from "./ridgeBridge.js?v=1";
import { house as ridgeHouse } from "./ridgeHouse.js?v=1";
import { arenaFar, bowlFar, ridgeFar } from "./arenaFar.js?v=4";
import { signOn } from "./cabScreens.js?v=25";
import { mapArt, mapBoard } from "./townSquare.js?v=22";

/** Every picture in the park on one sheet. In this order they fill it without holes (tools/hub/park-map.test.mjs checks that there is room). */
export function parkArt(names, paint) { const land = landArt(names), field = art("field", names), courts = courtArt(names), board = mapArt(names, { here: P.BOARD }); return { ...land, ...field, board, ...art("hoop", names), ...standArt(names, paint), ...courts }; }   /* in this order nothing is left half empty on the sheet */
/** What the park's shadows cover, up to the floodlights. */
/* from the square, only what stands higher than this shows over the fences */
const OVER = 150;
const BOX = [[-1880, -40, -2740], [1900, 470, -100]], ROPE = Object.keys(KINDS).indexOf("rope");
/** What stands over the bridges, as boxes: the island, the bridge, the arena; and the same for the stadium on the other side. */
const W = P.BOWL, WESTPTS = (() => {   // the stadium's island is looked for at points all over it, each [x, z, how high]: the beach with its palms, the roof, the bridge
    const l = [], TAU = Math.PI * 2; for (let i = 0; i < 20; i++) { const s = Math.sin((i * TAU) / 20), c = Math.cos((i * TAU) / 20); let r = 700; while (P.bowlD(W.isle.x + s * r, W.isle.z + c * r) < -40) r += 30; l.push([W.isle.x + s * r, W.isle.z + c * r, 230], [W.x + s * W.rz * 1.08, W.z + c * W.rx * 1.08, W.roof]); }
    for (let i = 0; i <= 5; i++) l.push([W.span.x0 + ((P.LANDING.x1 - W.span.x0) * i) / 5, W.z, 280]); return l; })(), NORTHPTS = WESTPTS.map(([x, z, h]) => [...P.ridgeOf(x, z), h]);
/** How near the stadium's middle someone must be for the real one, on a fast, a middling and a slow device, and how much further off it goes away again: so it never comes and goes on one step. How near the park it is made ahead. */
const NEAR = [2750, 2600, 2450], STAY = 130, AHEAD = 3500;
/** The same for the football stadium. It lies straight ahead of everyone in the park, so it waits till they are really on their way: past the middle of the courts. */
const NORTHNEAR = [2500, 2350, 2200], NORTHAHEAD = 2900, ARENAFAR = 2900;
const E = P.ARENA, ISLEBOX = { isle: { x0: E.isle.x - E.isle.hx, x1: E.isle.x + E.isle.hx, z0: E.isle.z - E.isle.hz, z1: E.isle.z + E.isle.hz }, bridge: { x0: E.span.x0 - 40, x1: E.span.x1 + 20, z0: E.span.z - 140, z1: E.span.z + 140 }, arena: { x0: E.x - E.door.out, x1: E.x + E.rz * 1.1, z0: E.z - E.rx * 1.1, z1: E.z + E.rx * 1.1 } };
/** From the arena's island the far side of the park, and of the town, is a line a few dots high: what lies flat that far off isn't drawn. Nowhere else can anyone be that far from any of it. */
const FLATFAR = 2200, far2 = (x, z, b, d) => Math.hypot(Math.max(0, b.x0 - x, x - b.x1), Math.max(0, b.z0 - z, z - b.z1)) > d;
/** A picture file, or null when it doesn't come (the wifi, an old copy of the page). */
const photo = (T, src) => new Promise((done) => { const m = new Image(), late = setTimeout(() => done(null), 5000), end = (t) => { clearTimeout(late); done(t); }; m.onload = () => { const c = document.createElement("canvas"); c.width = m.width; c.height = m.height; c.getContext("2d").drawImage(m, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; end(t); }; m.onerror = () => end(null); m.src = new URL(src, import.meta.url).href; });
const HOUSES = [ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX];
const through = (q, x, z, a, b) => meets(q, x, z, a, b) < 2;   // does the straight look from (x, z) to (a, b) go through box q?
/** Is the whole box { x0, x1, z0, z1 } behind one of the buildings, seen from (x, z)? When the looks to all four corners go through the same building, every look between them does. */
/** The arena stands far higher than what may be in front of it: does its roof show over the building that hides its walls? (How high each building's walls are; its roof can only hide more.) */
const WALLTOP = [336, 300, 300, 420];
const hidden = (x, z, b) => { const d = Math.hypot(E.x - x, E.z - z), up = Math.max((E.high + E.ball - 94) / d, (E.high - 94) / Math.max(1, d - E.rx)); return HOUSES.some((q, i) => [[b.x0, b.z0], [b.x0, b.z1], [b.x1, b.z0], [b.x1, b.z1]].every(([a, c]) => through(q, x, z, a, c)) && up < (WALLTOP[i] - 94) / Math.max(...[q.x0, q.x1].flatMap((a) => [q.z0, q.z1].map((c) => Math.hypot(a - x, c - z))))); };
/** How far along the straight look from (x, z) to (a, b) box q begins, 0 to 1; or 2 when the look doesn't meet it. */
function meets(q, x, z, a, b) { let lo = 0, hi = 1; for (const [p, d, u, v] of [[x, a - x, q.x0, q.x1], [z, b - z, q.z0, q.z1]]) { if (Math.abs(d) < 1e-6) { if (p <= u || p >= v) return 2; continue; } const s = (u - p) / d, t = (v - p) / d; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } return lo < hi ? lo : 2; }
/** Can any of a stadium's island (pts) be seen from (x, z), past the buildings and over them, and over the lanes' tall fences? */
const TALLS = HOUSES.map((q, i) => [q, WALLTOP[i]]), FENCES = P.LANES.map((l) => [{ x0: l.fence - P.FENCE.thick, x1: l.fence + P.FENCE.thick, z0: P.FENCE.z0, z1: l.end }, P.FENCE.high]), WESTWALLS = [...TALLS, FENCES[0]], NORTHWALLS = [...TALLS, ...FENCES];
const sees = (pts, walls, x, z) => pts.some(([a, b, h]) => !walls.some(([q, top]) => { const t = meets(q, x, z, a, b); return t < 2 && 94 + (h - 94) * t < top; }));
export const behind = (x, z, b) => HOUSES.some((q) => through(q, x, z, b.x0, b.z0) && through(q, x, z, b.x0, b.z1) && through(q, x, z, b.x1, b.z0) && through(q, x, z, b.x1, b.z1));
/** A kit of js/parkPlace.js as one of js/townKit.js. */
const whole = (q) => Object.assign(kit(), { b: q.b, faces: q.faces, flags: q.flags });

export function makePark(T, o) {
    const { S, A, rest } = o, group = new T.Group(), ends = [], parts = [], made = (f) => { const was = G.detail([0.8, 0.55, 0.3][o.rank]); try { return f(); } finally { G.detail(was); } }; group.visible = false; let gone = false, closed = false, state = "", names = null, mat = null, only = null, lights = [], shines = [];
    const far = { group: new T.Group(), lights: [], shines: [], seen: false, near: false, on: false, ground: false, only: null, tris: [] }; far.group.visible = false;   // the arena's island
    /** A shape of few pieces, drawn at once: { group, shines, seen }. */
    const plain = (make) => { const b = bag(), g = new T.Group(), shines = made(() => make(b)); for (const [q, m] of [[b.solid(), S.solid], [b.lamp(), S.lamp]]) { const x = S.mesh(q, m); x.updateMatrix(); x.matrixAutoUpdate = false; g.add(x); } g.visible = false; return { group: g, shines, seen: false }; };
    /** A stadium that isn't there till they walk to it: { group, lights, shines, seen, full, on, far, want, build() }. q: its numbers. pts, walls: can it be seen? near, ahead: how near for the real one, and to make it ahead. from(x, z): only from here is it made. */
    function island({ q, on, pts, walls, near, ahead, from, shape, art, isle, bridge, house, yaw }) {
        const I = { group: new T.Group(), lights: [], shines: [], seen: false, full: false, on: false, work: null, tris: [], real: new T.Group(), far: null, want: false, d: 0, show: false }; I.group.visible = I.real.visible = false; I.group.add(I.real); try { I.far = plain(shape); I.group.add(I.far.group); } catch (e) { console.warn("The stadium can't be seen from here:", e); }   // its plain shape: two draws
        /** The stadium itself: made once, when they first go that way, in small steps while they walk. In two pieces, so it is few draws: the island with all that stands on it and its bridge; the building. Until it stands, and if it can't be made, its plain shape does. */
        async function make() {
            try {
                const uv = names2, own = sheet(1024); ends.push(() => own.end()); const at = art(own); await o.ink(own); const m2 = S.paint(own.tex(), 0.95); own.tex().anisotropy = 8; await rest(); if (gone) return;
                const step = async (f) => { if (gone) return; made(f); await rest(); }, a = kit(), b = kit(), h = kit(), st = kit();
                await step(() => { for (const p of P.PLAY) if (p.on === on) gameStand(st, uv, p); a.b.add(st.b); a.shines.push(...st.shines); a.lights.push(...st.lights); }); await step(() => isle(a, at)); await step(() => bridge(a, at)); await step(() => putOn(I, "isle", a, m2, st.faces));
                await step(() => house(h, at)); await step(() => into(b, h, [q.x, 0, q.z], yaw)); await step(() => putOn(I, "stadium", b, m2)); if (gone) return;
                I.only = onlySeen(T, { round: [q.x, q.z], cells: 40, grow: 6 }); I.only.all(I.real); I.only.near([1, 0.8, 0.55][o.rank]); I.only.on(true); ends.push(I.only.end); I.on = true; last = null; if (o.west) o.west(I);
            } catch (e) { I.real.clear(); I.lights = []; I.shines = []; I.tris = []; I.on = false; console.warn("The stadium's island didn't open:", e); }
        }
        /** Once, and the promise is the same one however often it is asked (tick() asks when someone goes that way). */
        I.build = () => I.work || (I.work = make());
        /** Can it be seen from here, how far is it, and should it be made? Which of the two is drawn in full: settle(). */
        I.look = (x, z, here, above) => { I.d = Math.hypot(q.x - x, q.z - z); I.show = above || (here && sees(pts, walls, x, z)); I.want = here && I.d < ahead && from(x, z); I.might = I.show && I.on && I.d < near[o.rank] + (I.full ? STAY : 0); };
        I.set = (full) => { I.full = full; I.group.visible = I.show; I.seen = I.real.visible = full; if (I.far) I.far.seen = I.far.group.visible = I.show && !full; }; return I;
    }
    const west = island({ q: W, on: "bowl", pts: WESTPTS, walls: WESTWALLS, near: NEAR, ahead: AHEAD, from: (x) => sight.inside || x < P.LAND.x - P.LAND.hx, shape: (b) => bowlFar(b), art: bowlArt, isle: bowlIsle, bridge: bowlBridge, house: bowlHouse, yaw: P.BOWL_YAW });
    const north = island({ q: P.RIDGE, on: "ridge", pts: NORTHPTS, walls: NORTHWALLS, near: NORTHNEAR, ahead: NORTHAHEAD, from: () => sight.inside, shape: ridgeFar, art: ridgeArt, isle: ridgeIsle, bridge: ridgeBridge, house: ridgeHouse, yaw: P.RIDGE_YAW });

    /* ---------- the lanes' low gates: shut until there is a park to go to ---------- */
    const gates = new T.Group(), hung = leaves().map((l) => { const x = S.mesh(l.kit.b.solid(), S.solid); x.position.set(l.x, 0, l.z); gates.add(x); return { x, turn: (l.turn * Math.PI) / 180 }; }); let k = 0;

    /** One place's shapes: what is solid, what shines, pictures, cloth, and the ropes and nets that nobody can make out from far off. */
    function stand(id, q, box) {
        const list = [], add = (g, m, far) => { if (!g) return; const x = S.mesh(g, m); x.updateMatrix(); x.matrixAutoUpdate = false; if (far) x.userData.reach = far; group.add(x); list.push(x); }, fine = bag(); q.b.by.solid = q.b.by.solid.filter((g) => { const yes = g.k && Math.round(g.k[2]) === ROPE; if (yes) fine.by.solid.push(g); return !yes; });
        if (q.b.by.solid.length) cut(q.b.solid(), 2, (x, y, z, top) => (top > OVER ? 1 : 0)).forEach((g) => add(g, S.solid)); if (fine.by.solid.length) add(fine.solid(), S.solid, 1100); if (q.b.by.lamp.length) add(q.b.lamp(), S.lamp); if (q.faces.length) add(G.merge(q.faces), mat); if (q.flags.length) add(G.merge(q.flags), S.flag); for (const m of list) { m.geometry.computeBoundingBox(); m.userData.over = m.geometry.boundingBox.max.y > OVER; } parts.push({ id, box, list }); lights.push(...q.lights); shines.push(...q.shines);
    }
    /** The arena over its bridge, on a small sheet of its own. Its shade is worked out in js/parkLight.js, so it is not in the park's drawing of shadows. */
    const putOn = (far, id, q, pic, more = null) => { let n = 0; const add = (g, m, reach) => { if (!g) return; const x = S.mesh(g, m); x.updateMatrix(); x.matrixAutoUpdate = false; if (reach) x.userData.reach = reach; x.userData.part = id; (far.real || far.group).add(x); n += g.i.length / 3; }, fine = bag(); q.b.by.solid = q.b.by.solid.filter((g) => { const yes = g.k && Math.round(g.k[2]) === ROPE; if (yes) fine.by.solid.push(g); return !yes; }); if (q.b.by.solid.length) add(q.b.solid(), S.solid); if (fine.by.solid.length) add(fine.solid(), S.solid, 1100); if (q.b.by.lamp.length) add(q.b.lamp(), S.lamp); if (q.faces.length) add(G.merge(q.faces), pic); if (more && more.length) add(G.merge(more), mat); if (q.flags.length) add(G.merge(q.flags), S.flag); far.lights.push(...q.lights); far.shines.push(...q.shines); far.tris.push([id, n]); };
    async function makeIsle(uv) {
        try {
            const own = sheet(1024); ends.push(() => own.end()); const at = arenaArt(own); await o.ink(own); const m2 = S.paint(own.tex(), 0.95); own.tex().anisotropy = 8; const court = await photo(T, "../art/hall/court.webp"); if (court) ends.push(() => court.dispose()); await rest(); if (gone) return;
            const put = (id, q, pic) => putOn(far, id, q, pic);
            /** One part. If it can't be made, the rest still stands. */
            const step = async (id, f, pic = m2) => { try { const q = kit(), out = made(() => f(q)) || q; await rest(); put(id, out, pic); await rest(); return true; } catch (e) { console.warn("Not on the arena's island:", id, e); return false; } };
            await step("stand", (q) => { for (const p of P.PLAY) if (p.on === "arena") gameStand(q, uv, p); }, mat); far.ground = await step("isle", (q) => { isle(q, at); }); await step("bridge", (q) => { bridge(q, at); });
            let rooms = []; await step("arena", (q) => { const all = kit(); house(q, at); rooms = q.rooms; into(all, q, [P.ARENA.x, 0, P.ARENA.z], P.ARENA_YAW); return all; });
            if (court && rooms.length) { const g = new T.Group(), x = S.rooms(court, rooms); g.position.set(P.ARENA.x, 0, P.ARENA.z); g.rotation.y = (P.ARENA_YAW * Math.PI) / 180; x.frustumCulled = false; g.add(x); g.userData.part = "arena"; far.group.add(g); far.tris.push(["court", rooms.length * 2]); }
            far.only = onlySeen(T, { round: [P.ARENA.x, P.ARENA.z], cells: 40, grow: 6 }); far.only.all(far.group, (x) => !x.geometry.attributes.normal || x.frustumCulled === false); far.only.near([1, 0.8, 0.55][o.rank]); far.only.on(true); ends.push(far.only.end); far.on = true; await rest(); if (gone) return; try { far.plain = plain((b) => arenaFar(b)); far.group.add(far.plain.group); } catch (e) { console.warn("No plain arena:", e); }
        } catch (e) { far.group.clear(); far.lights = []; far.shines = []; far.tris = []; far.on = far.ground = false; console.warn("The arena's island didn't open:", e); }
    }
    let work = null, names2 = null; const build = () => work || (work = make());
    async function make() {
        state = "making"; try {
            names = sheet(2048); ends.push(() => names.end()); const uv = names2 = parkArt(names, signOn); await o.ink(names); mat = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; await rest(); if (gone) throw new Error("left");
            const grounds = kit(); for (const f of LAND_STEPS) { made(() => f(grounds, uv)); await rest(); } made(() => mapBoard(grounds, uv.board, P.BOARD, P.BOARD.yaw)); stand("land", grounds, { x0: -1900, x1: 1900, z0: -2740, z1: -1000 }); await rest();
            for (const p of P.PLACES) {
                const q = kit(), out = kit(); if (COURTS[p.id]) for (const f of COURTS[p.id]) { made(() => f(q, uv)); await rest(); } else { made(() => into(q, whole(place(p.id === "hoops" ? "hoop" : "field", uv, true)), [0, 0, 0])); await rest(); if (p.id === "soccer") made(() => { for (const e of [1, -1]) shelter(q, e * 250, 463, 180, 190); }); }
                into(out, q, [p.x, 0, p.z], p.yaw); await rest(); const b = P.PLOTS.find((t) => t.id === p.id), w = p.keep ? P.boxOf(p, p.keep) : b; stand(p.id, out, { x0: Math.min(b.x0, w.x0), x1: Math.max(b.x1, w.x1), z0: Math.min(b.z0, w.z0), z1: Math.max(b.z1, w.z1) }); await rest();
            }
            await makeIsle(uv); if (gone) throw new Error("left");
            // its shadows, drawn once, a few shapes at a time between the pictures of the town
            let was = null; await A.bake(o.ren, o.scene, group, [], rest, { box: BOX, more: true, into: o.two.use, around(on) { o.trees(on); if (on) { was = o.others().map((x) => [x, x.visible]); was.forEach(([x]) => { x.visible = false; }); group.visible = true; } else { was.forEach(([x, v]) => { x.visible = v; }); group.visible = false; } } });
            only = onlySeen(T, { round: [81, -1700], cells: 48, grow: 6 }); only.all(group); only.near([1, 0.8, 0.55][o.rank]); only.on(true); ends.push(only.end); state = "ready"; if (o.done) o.done();
        } catch (e) { group.clear(); parts.length = 0; lights = []; shines = []; state = "failed"; if (String(e && e.message) !== "left") console.warn("Harbor Park didn't open:", e); }
    }
    let last = null; const ALL = [{ s0: -1e6, s1: 1e6 }], sight = { park: false, town: true, gaps: [], over: [], low: ALL, tall: ALL, at: [0, 0] };
    /** What can be seen from (x, z). sight.park: any of the park, through sight.gaps when they stand on the square, and what is tall over the fences too (sight.over). sight.town: they stand among the buildings, so all of the town; if not, what shows past them (townShows).
        above: from up in the air, so all of it. */
    function look(x, z, here, above = false) {
        if (last && last[2] === here && last[3] === above && last[4] === state && Math.hypot(last[0] - x, last[1] - z) < 6) return false; last = [x, z, here, above, state]; const inside = here && !above && P.within(x, z); sight.at = [x, z]; sight.inside = inside; sight.gaps = above ? ALL : here && !inside ? P.gaps(x, z) : []; sight.over = above ? ALL : here && !inside ? P.over(x, z) : []; sight.park = above || inside || sight.gaps.length > 0 || sight.over.length > 0; sight.town = !inside || (z > P.FENCE.z0 && Math.abs(x) < P.SIDE_X);
        sight.low = sight.town ? ALL : P.openings(x, z); sight.tall = sight.town ? ALL : P.openings(x, z, true); group.visible = state === "ready" && sight.park; for (const p of parts) { const on = above || (inside ? !behind(x, z, p.box) && !far2(x, z, p.box, FLATFAR) : P.shows(sight.gaps, x, z, p.box)), over = on || (inside && !behind(x, z, p.box)) || (!inside && P.shows(sight.over, x, z, p.box)); for (const m of p.list) m.visible = m.userData.over ? over : on; } west.look(x, z, here, above); north.look(x, z, here, above); settle(); const show = far.on && state === "ready" && (above || here), on = show && { isle: above || !behind(x, z, ISLEBOX.isle), bridge: above || !behind(x, z, ISLEBOX.bridge), arena: above || !hidden(x, z, ISLEBOX.arena) }; far.seen = far.group.visible = show && (on.isle || on.bridge || on.arena); far.near = show && on.isle; const thin = far.plain && north.full && Math.hypot(E.x - x, E.z - z) > ARENAFAR; if (show) for (const m of far.group.children) m.visible = m === (far.plain && far.plain.group) ? thin : !thin && on[m.userData.part === "stand" ? "isle" : m.userData.part]; if (thin) far.seen = far.near = false; if (far.plain) far.plain.seen = far.group.visible && thin; return true;
    }
    /** Nothing of a stadium when buildings hide it, itself near it, its plain shape from anywhere else; and where both could be drawn in full, only the nearer one is. */
    function settle() { const both = west.might && north.might; west.set(west.might && !(both && north.d < west.d)); north.set(north.might && !(both && north.d >= west.d)); }
    /** Does a box of the town (on its own map) show from there? tall: it stands in front of the buildings, but shows over the lanes' fences; null: it is their back, on the park's side. */
    const townShows = (box, tall = false) => sight.town || (!behind(...sight.at, box) && (tall !== false || !far2(...sight.at, box, FLATFAR - 200)) && (tall === null || P.shows(tall ? sight.tall : sight.low, ...sight.at, box))), parkShows = (x, z) => sight.inside || sight.over === ALL || P.shows(sight.over, ...sight.at, { x0: x, x1: x, z0: z, z1: z }, 120);
    /** One at a time: the stadium they are walking to is made, the other one waits for it. */
    let busy = false; const ahead = () => { if (busy || state !== "ready") return; const q = [west, north].filter((i) => i.want && !i.work).sort((a, b) => a.d - b.d)[0]; if (q) { busy = true; q.build().then(() => { busy = false; }); } };
    return {
        ahead, group, gates, isle: far, west, north, sight, look, townShows, parkShows, build, buildWest: west.build, buildNorth: north.build, get ready() { return state === "ready"; }, get state() { return state; }, get lights() { return state === "ready" ? lights : []; }, get shines() { return state === "ready" ? shines : []; },
        /** Their teacher closed the park (or opened it): its gates swing shut, and nobody gets through them (js/town3d.js lay()). */
        shut(on) { closed = !!on; }, get closed() { return closed; }, get open() { return state === "ready" && !closed; },
        tick(dt, calm) { ahead(); const to = state === "ready" && !closed ? 1 : 0; if (k === to) return; k = calm ? to : to ? Math.min(1, k + dt / 1.6) : Math.max(0, k - dt / 1.2); const e = k * k * (3 - 2 * k); for (const h of hung) h.x.rotation.y = h.turn * e; },
        info: () => ({ state, closed, gate: k, sight: { park: sight.park, town: sight.town, gaps: sight.gaps.length }, parts: parts.map((p) => [p.id, p.list.reduce((s, m) => s + m.geometry.index.count / 3, 0)]), isle: { seen: far.seen, tris: far.tris }, west: { full: west.full, far: !!(west.far && west.far.seen), on: west.on, tris: west.tris }, north: { full: north.full, far: !!(north.far && north.far.seen), on: north.on, tris: north.tris, thin: !!(far.plain && far.plain.seen) } }), end() { gone = true; ends.forEach((f) => f()); },
    };
}

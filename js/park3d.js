/* ==========================================
   Anchor Board — Harbor Park, behind the Main Lobby (Dec 24 2026, QUEUE 376): makes the six places to play and everything between them stand in the town's own scene, a
   little at a time while the student walks about on the square, and says which of it can be seen. Where things are: js/parkMap.js. What they look like: js/parkPlace.js (the
   soccer field and the basketball court, as in the two games), js/parkCourts.js (sand volleyball, tennis, baseball, the track), js/parkLand.js (lanes, walks, signs, plants).
     makePark(T, o) -> { group, ready (true once it stands), build(), tick(dt, x, z, yaw, here), gates (the lanes' leaves), lights, shines, moves, shut(on) (closed by their teacher), info(), end() }
       o: { S (js/coastSkin.js skins), A (the light), rank, rest, ink, ren, scene, world, others() (what else is in the scene: not drawn into the park's shadows), trees(on) (all of them stand there while the shadows are drawn), two (js/parkLight.js second()), done() }
     look(x, z, here, above) -> true when it changed; townShows(box, tall), parkShows(x, z): what of either side can be seen from there (js/parkMap.js gaps, openings).
     build(): once, and the promise is the same one however often it is asked. If it can't be made the lanes' gates stay shut and the town is as it was.
========================================== */
import * as G from "./shape3d.js?v=2";
import { sheet } from "./hallKit.js?v=5";
import { bag, KINDS } from "./coastSkin.js?v=9";
import { onlySeen } from "./onlySeen.js?v=2";
import { kit, into, cut } from "./townKit.js?v=8";
import * as P from "./parkMap.js?v=12";
import { ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX } from "./townMap.js?v=15";
import { place, art } from "./parkPlace.js?v=16";
import { COURTS, courtArt, shelter } from "./parkCourts.js?v=14";
import { LAND_STEPS, landArt, standArt, leaves } from "./parkLand.js?v=14";
import { signOn } from "./cabScreens.js?v=22";
import { mapArt, mapBoard } from "./townSquare.js?v=17";

/** Every picture in the park on one sheet. In this order they fill it without holes (tools/hub/park-map.test.mjs checks that there is room). */
export function parkArt(names, paint) { const land = landArt(names), field = art("field", names), courts = courtArt(names), board = mapArt(names, { here: P.BOARD }); return { ...land, ...field, board, ...art("hoop", names), ...standArt(names, paint), ...courts }; }   /* in this order nothing is left half empty on the sheet */
/** What the park's shadows cover, up to the floodlights. */
/* from the square, only what stands higher than this shows over the fences */
const OVER = 150;
const BOX = [[-1880, -40, -2740], [1900, 470, -100]], ROPE = Object.keys(KINDS).indexOf("rope");
const HOUSES = [ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX];
/** Does the straight look from (x, z) to (a, b) go through box q? */
function through(q, x, z, a, b) { let lo = 0, hi = 1; for (const [p, d, u, v] of [[x, a - x, q.x0, q.x1], [z, b - z, q.z0, q.z1]]) { if (Math.abs(d) < 1e-6) { if (p <= u || p >= v) return false; continue; } const s = (u - p) / d, t = (v - p) / d; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } return lo < hi; }
/** Is the whole box { x0, x1, z0, z1 } behind one of the buildings, seen from (x, z)? When the looks to all four corners go through the same building, every look between them does. */
export const behind = (x, z, b) => HOUSES.some((q) => through(q, x, z, b.x0, b.z0) && through(q, x, z, b.x0, b.z1) && through(q, x, z, b.x1, b.z0) && through(q, x, z, b.x1, b.z1));
/** A kit of js/parkPlace.js as one of js/townKit.js. */
const whole = (q) => Object.assign(kit(), { b: q.b, faces: q.faces, flags: q.flags });

export function makePark(T, o) {
    const { S, A, rest } = o, group = new T.Group(), ends = [], parts = [], made = (f) => { const was = G.detail([0.8, 0.55, 0.3][o.rank]); try { return f(); } finally { G.detail(was); } }; group.visible = false; let gone = false, closed = false, state = "", names = null, mat = null, only = null, lights = [], shines = [];

    /* ---------- the lanes' low gates: shut until there is a park to go to ---------- */
    const gates = new T.Group(), hung = leaves().map((l) => { const x = S.mesh(l.kit.b.solid(), S.solid); x.position.set(l.x, 0, l.z); gates.add(x); return { x, turn: (l.turn * Math.PI) / 180 }; }); let k = 0;

    /** One place's shapes: what is solid, what shines, pictures, cloth, and the ropes and nets that nobody can make out from far off. */
    function stand(id, q, box) {
        const list = [], add = (g, m, far) => { if (!g) return; const x = S.mesh(g, m); x.updateMatrix(); x.matrixAutoUpdate = false; if (far) x.userData.reach = far; group.add(x); list.push(x); }, fine = bag(); q.b.by.solid = q.b.by.solid.filter((g) => { const yes = g.k && Math.round(g.k[2]) === ROPE; if (yes) fine.by.solid.push(g); return !yes; });
        if (q.b.by.solid.length) cut(q.b.solid(), 2, (x, y, z, top) => (top > OVER ? 1 : 0)).forEach((g) => add(g, S.solid)); if (fine.by.solid.length) add(fine.solid(), S.solid, 1100); if (q.b.by.lamp.length) add(q.b.lamp(), S.lamp); if (q.faces.length) add(G.merge(q.faces), mat); if (q.flags.length) add(G.merge(q.flags), S.flag); for (const m of list) { m.geometry.computeBoundingBox(); m.userData.over = m.geometry.boundingBox.max.y > OVER; } parts.push({ id, box, list }); lights.push(...q.lights); shines.push(...q.shines);
    }
    let work = null; const build = () => work || (work = make());
    async function make() {
        state = "making"; try {
            names = sheet(2048); ends.push(() => names.end()); const uv = parkArt(names, signOn); await o.ink(names); mat = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; await rest(); if (gone) throw new Error("left");
            const grounds = kit(); for (const f of LAND_STEPS) { made(() => f(grounds, uv)); await rest(); } made(() => mapBoard(grounds, uv.board, P.BOARD, P.BOARD.yaw)); stand("land", grounds, { x0: -1900, x1: 1900, z0: -2740, z1: -1000 }); await rest();
            for (const p of P.PLACES) {
                const q = kit(), out = kit(); if (COURTS[p.id]) for (const f of COURTS[p.id]) { made(() => f(q, uv)); await rest(); } else { made(() => into(q, whole(place(p.id === "hoops" ? "hoop" : "field", uv, true)), [0, 0, 0])); await rest(); if (p.id === "soccer") made(() => { for (const e of [1, -1]) shelter(q, e * 250, 463, 180, 190); }); }
                into(out, q, [p.x, 0, p.z], p.yaw); await rest(); const b = P.PLOTS.find((t) => t.id === p.id), w = p.keep ? P.boxOf(p, p.keep) : b; stand(p.id, out, { x0: Math.min(b.x0, w.x0), x1: Math.max(b.x1, w.x1), z0: Math.min(b.z0, w.z0), z1: Math.max(b.z1, w.z1) }); await rest();
            }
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
        sight.low = sight.town ? ALL : P.openings(x, z); sight.tall = sight.town ? ALL : P.openings(x, z, true); group.visible = state === "ready" && sight.park; for (const p of parts) { const on = above || (inside ? !behind(x, z, p.box) : P.shows(sight.gaps, x, z, p.box)), over = on || (!inside && P.shows(sight.over, x, z, p.box)); for (const m of p.list) m.visible = m.userData.over ? over : on; } return true;
    }
    /** Does a box of the town (on its own map) show from there? tall: it stands in front of the buildings, but shows over the lanes' fences; null: it is their back, on the park's side. */
    const townShows = (box, tall = false) => sight.town || (!behind(...sight.at, box) && (tall === null || P.shows(tall ? sight.tall : sight.low, ...sight.at, box))), parkShows = (x, z) => sight.inside || sight.over === ALL || P.shows(sight.over, ...sight.at, { x0: x, x1: x, z0: z, z1: z }, 120);
    return {
        group, gates, sight, look, townShows, parkShows, build, get ready() { return state === "ready"; }, get state() { return state; }, get lights() { return state === "ready" ? lights : []; }, get shines() { return state === "ready" ? shines : []; },
        /** Their teacher closed the park (or opened it): its gates swing shut, and nobody gets through them (js/town3d.js lay()). */
        shut(on) { closed = !!on; }, get closed() { return closed; }, get open() { return state === "ready" && !closed; },
        tick(dt, calm) { const to = state === "ready" && !closed ? 1 : 0; if (k === to) return; k = calm ? to : to ? Math.min(1, k + dt / 1.6) : Math.max(0, k - dt / 1.2); const e = k * k * (3 - 2 * k); for (const h of hung) h.x.rotation.y = h.turn * e; },
        info: () => ({ state, closed, gate: k, sight: { park: sight.park, town: sight.town, gaps: sight.gaps.length }, parts: parts.map((p) => [p.id, p.list.reduce((s, m) => s + m.geometry.index.count / 3, 0)]) }), end() { gone = true; ends.forEach((f) => f()); },
    };
}

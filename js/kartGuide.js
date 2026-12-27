/* ==========================================
   Anchor Board — which way to go in kart country (Dec 26 2026, QUEUE 409). In a race, three small arrows are painted on the road where a bend begins, along the line a good driver takes: cream for a bend, coral for a sharp one. A straight has
   none: there the road says it. (Arrows all the way along were "a bit much".) Somebody who is off the road, or turned round, has one arrow in front of the kart that points back to it; in free drive that arrow points to the place
   they picked on the map. Numbers only: js/kartFun3d.js lays them on the ground with its other flat pieces, so all of this costs no draw of its own.
     makeGuide({ world, calm }) -> { list: [{ c: 12 numbers (four corners, the arrow points from the first side to the second), kind: "on" | "slow" | "back" | "aim", al }], n (how many of them are there now), set(mode, k, t, { line, aim }) }
       mode: js/kartRace.js or js/kartRoam.js; k: the student's kart; line: arrows on the road, yes or no (a setting); aim: { x, z } in free drive, or null
     bends(road) -> [{ s, kind }]   where they lie, in the order they are passed
========================================== */
import { lineOf } from "./kartDrivers.js?v=3";
import { TUNE } from "./kartCore.js?v=3";
export const ARROWS = 6;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** Too sharp for full speed: the arrow says slow. */
export const sharp = (road, s) => { let m = 0; for (let i = -1; i <= 1; i++) m = Math.max(m, Math.abs(road.curv(road.wrap(s + i * 150)))); return m * TUNE.top > TUNE.turnFast * 0.92; };
const laid = new Map();
/** Three where a bend begins, the first a little before it; again after a while in a very long one, and where a bend turns into its opposite. */
export function bends(road) {
    let l = laid.get(road); if (l) return l; l = []; const D = 60, n = Math.floor(road.len / D), side = (i) => { const c = road.curv(road.wrap(i * D)); return Math.abs(c) > 1 / 3000 ? Math.sign(c) : 0; }; let i0 = 0; while (i0 < n && side(i0)) i0++;   // begin counting on a straight
    for (let i = i0; i < i0 + n; ) { const w = side(i); if (!w) { i++; continue; } let e = i; while (e < i0 + n && (side(e) === w || side(e + 1) === w || side(e + 2) === w)) e++; const long = (e - i) * D; if (long >= 360) { const at = []; for (let a = 0; a < long - 300; a += 2300) at.push(a); let red = false; for (let a = 0; a < Math.min(long, 1500); a += 120) red = red || sharp(road, i * D + a); for (const a of at) { const three = [-220, 40, 300].map((b) => road.wrap(i * D + a + b)), kind = red || three.some((q) => sharp(road, q)) ? "slow" : "on"; for (const q of three) l.push({ s: q, kind }); } } i = e; }
    l.sort((a, b) => a.s - b.s); laid.set(road, l); return l;
}
export function makeGuide({ world, calm = false }) {
    const list = Array.from({ length: ARROWS + 1 }, () => ({ c: new Float32Array(12), kind: "on", al: 0, s: 0 })), W = {}, G = { list, n: 0, set }; let was = null, from = -1, lost = 0;
    /** One arrow, its middle at x, z, pointing along (dx, dz), on whatever is under it, its tip lifted a little toward the driver's eye. */
    function put(q, x, z, dx, dz, y, w, l, up) { for (let i = 0; i < 4; i++) { const e = i === 1 || i === 2 ? -w : w, f = i > 1 ? l : -l, X = x + dz * e + dx * f, Z = z - dx * e + dz * f; q.c[i * 3] = X; q.c[i * 3 + 1] = world.surface(X, Z, y + 70, W).y + (i > 1 ? up : 4); q.c[i * 3 + 2] = Z; } }
    function ahead(road, s) {
        const l = bends(road), line = lineOf(world, road), lean = (v) => clamp(line.A[Math.round(v / road.step) % road.n] * 0.75, -road.half + 150, road.half - 150); let first = l.findIndex((b) => b.s > s - 60); if (first < 0) first = 0;
        if (was !== road || first !== from) { was = road; from = first; for (let i = 0; i < ARROWS; i++) { const q = list[i], b = l[(first + i) % l.length], p = road.place(b.s, lean(b.s)), next = road.wrap(b.s + 160), p2 = road.place(next, lean(next)), dx = p2[0] - p[0], dz = p2[2] - p[2], d = Math.hypot(dx, dz) || 1; q.s = b.s; q.kind = b.kind; q.hid = world.part(road, b.s) === 3 || world.part(road, next) === 3; if (!q.hid) put(q, p[0], p[2], dx / d, dz / d, p[1], 84, 80, 22); } }
        for (let i = 0; i < ARROWS; i++) { const q = list[i], d = road.gap(s, q.s); q.al = q.hid || d < 0 ? 0 : smooth((d - 120) / 160) * (1 - smooth((d - 1700) / 700)) * (q.kind === "slow" ? 0.8 : 0.6); }
    }
    /** The one that points: always straight in front of the kart, where a narrow screen shows it too, and it is the arrow that turns. */
    function point(k, x, z, kind, t) { const q = list[ARROWS], dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz) || 1, on = 320 + (calm ? 0 : 10 * Math.sin(t * 5)); put(q, k.x + Math.sin(k.yaw) * on, k.z + Math.cos(k.yaw) * on, dx / d, dz / d, k.y, 100, 96, 44); q.kind = kind; q.al = 0.85; }
    function set(mode, k, t, { line = true, aim = null } = {}) {
        for (const q of list) q.al = 0; G.n = 0; if (mode.id === "roam") { was = null; if (aim && k.up) { point(k, aim.x, aim.z, "aim", t); G.n = ARROWS + 1; } return G; }
        const c = mode.cars[0], road = c.T.road; if (c.done) { was = null; return G; } const T = c.T, off = Math.abs(T.a) > road.half + 70 || c.wrong > 0.5 || c.missed > 0; lost = off ? lost + 1 : 0;
        if (lost > 12 && k.up) { const p = c.missed > 0 ? road.place(c.s, 0) : road.place(road.wrap(T.s + 420), 0); point(k, p[0], p[2], "back", t); G.n = ARROWS + 1; } if (line) { ahead(road, T.s); G.n = ARROWS + 1; } return G;
    }
    return G;
}

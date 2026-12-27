/* ==========================================
   Anchor Board — which way to go in kart country (Dec 26 2026, QUEUE 409). Arrows lie on the road ahead in a race, along the line a good driver takes: teal, on you go; coral, a sharp bend, slow down. Somebody who is off the road,
   or turned round, has one big arrow in front of the kart that points back to it; in free drive that arrow points to the place they picked. Numbers only: js/kartFun3d.js lays them on the ground with its other flat pieces, so
   all of this costs no draw of its own.
     makeGuide({ world, calm }) -> { list: [{ c: 12 numbers (four corners, the arrow points from the first side to the second), kind: "on" | "slow" | "back" | "aim", al }], n (how many of them are there now), set(mode, k, t, { line, aim }) }
       mode: js/kartRace.js or js/kartRoam.js; k: the student's kart; line: arrows on the road, yes or no (a setting); aim: { x, z } in free drive, or null
========================================== */
import { lineOf } from "./kartDrivers.js?v=2";
import { TUNE } from "./kartCore.js?v=2";
export const ARROWS = 11, STEP = 340, FIRST = 330;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** Too sharp for full speed: the arrow says slow. */
export const sharp = (road, s) => { let m = 0; for (let i = -1; i <= 1; i++) m = Math.max(m, Math.abs(road.curv(road.wrap(s + i * 150)))); return m * TUNE.top > TUNE.turnFast * 0.92; };
export function makeGuide({ world, calm = false }) {
    const list = Array.from({ length: ARROWS + 1 }, () => ({ c: new Float32Array(12), kind: "on", al: 0, s: 0 })), W = {}, G = { list, n: 0, set }; let was = null, from = -1, lost = 0;
    /** One arrow, its middle at x, z, pointing along (dx, dz), on whatever is under it, its tip lifted a little toward the driver's eye: flat on the road it would be a thin line from behind a kart. */
    function put(q, x, z, dx, dz, y, w, l, up) { for (let i = 0; i < 4; i++) { const e = i === 1 || i === 2 ? -w : w, f = i > 1 ? l : -l, X = x + dz * e + dx * f, Z = z - dx * e + dz * f; q.c[i * 3] = X; q.c[i * 3 + 1] = world.surface(X, Z, y + 70, W).y + (i > 1 ? up : 5); q.c[i * 3 + 2] = Z; } }
    function ahead(road, s, t) {
        const line = lineOf(world, road), gap = road.len / Math.round(road.len / STEP), first = Math.ceil((s + FIRST) / gap); if (was !== road || first !== from) { was = road; from = first;
            for (let i = 0; i < ARROWS; i++) { const q = list[i], at = road.wrap((first + i) * gap), a = clamp(line.A[Math.round(at / road.step) % road.n] * 0.75, -road.half + 170, road.half - 170), p = road.place(at, a), next = road.wrap(at + 160), p2 = road.place(next, clamp(line.A[Math.round(next / road.step) % road.n] * 0.75, -road.half + 170, road.half - 170)), dx = p2[0] - p[0], dz = p2[2] - p[2], d = Math.hypot(dx, dz) || 1; q.s = (first + i) * gap; q.kind = sharp(road, at) ? "slow" : "on"; q.hid = world.part(road, at) === 3 || world.part(road, next) === 3; if (!q.hid) put(q, p[0], p[2], dx / d, dz / d, p[1], 140, 140, 66); } }
        for (let i = 0; i < ARROWS; i++) { const q = list[i], d = q.s - s; q.al = q.hid ? 0 : smooth((d - 230) / 200) * (1 - smooth((d - (ARROWS - 2) * STEP) / 700)) * (calm ? 0.8 : 0.78 + 0.2 * Math.sin(t * 7 - i * 0.9)); }
    }
    /** The big one: always straight in front of the kart, where a narrow screen shows it too, and it is the arrow that turns. */
    function point(k, x, z, kind, t) { const q = list[ARROWS], dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz) || 1, on = 330 + (calm ? 0 : 14 * Math.sin(t * 5)); put(q, k.x + Math.sin(k.yaw) * on, k.z + Math.cos(k.yaw) * on, dx / d, dz / d, k.y, 140, 135, 76); q.kind = kind; q.al = 0.95; }
    function set(mode, k, t, { line = true, aim = null } = {}) {
        for (const q of list) q.al = 0; G.n = 0; if (mode.id === "roam") { was = null; if (aim && k.up) { point(k, aim.x, aim.z, "aim", t); G.n = ARROWS + 1; } return G; }
        const c = mode.cars[0], road = c.T.road; if (c.done) { was = null; return G; } const T = c.T, off = Math.abs(T.a) > road.half + 70 || c.wrong > 0.5 || c.missed > 0; lost = off ? lost + 1 : 0;
        if (lost > 12 && k.up) { const p = c.missed > 0 ? road.place(c.s, 0) : road.place(road.wrap(T.s + 420), 0); point(k, p[0], p[2], "back", t); G.n = ARROWS + 1; } if (line) { ahead(road, T.s, t); G.n = ARROWS + 1; } return G;
    }
    return G;
}

/* ==========================================
   Anchor Board — the ferry's way between the town and the lighthouse, in numbers (Dec 24 2026, QUEUE 375, Anchor Harbor piece 2). Where the ferry is at every moment, which
   way it points, and where the picture is taken from. No page and no 3D: tools/hub/harbor/course.test.mjs runs it in node.

   A ride has three parts, one for each place that draws it, and takes about 10 seconds:
     leave   LEAVE s    the place you leave: the town (js/harbor.js board()) or the lighthouse (js/path3d.js)
     cross   CROSS s    open water, a small world of its own (js/ride.js), while the other place is made
     arrive  ARRIVE s   the place you come to
   Going out ("out") it leaves its berth bow first and comes in bow to the lighthouse. Going home ("home") it backs out, turns, and comes in bow to the town.

   at(way, part, k) -> { x, z, yaw (radians, 0 is toward the lighthouse), speed (0 to 1), s (how far along, for the wake), astern }: the town's map. k: 0 to 1 through the part.
   behind(way, part, k) -> back(d) -> [x, z]: where it was d ago along its way (for the wake).
   camera(way, part, k, pose, o) -> { p, t, fov }: the town's map. y counts from the ground; the ferry's own height is pose.y (js/ferryWake.js float()), else still water.
   toLight(v): a pose or a place [x, y, z] on the lighthouse's own map. toHallView(c): a camera as js/hall3d.js wants it: { x, y, z, yaw, pitch }, on the hall's map.
========================================== */
import { BERTH, MOORED, SEA, LIGHT, fromPath, toHall } from "./harborPlan.js?v=12";
export const LEAVE = 3, CROSS = 4.5, ARRIVE = 3, RIDE_S = LEAVE + CROSS + ARRIVE;
const WAIT = 0.5, UP = 2.5, DOWN = 3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, soft = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const LIGHT_AT = fromPath(MOORED.x, MOORED.z);

/** A smooth way through places [x, z], measured: at(s) -> [x, z, yaw of travel]. first, last: which way it sets off and comes in (unit [x, z]); a place may say its own as a third number pair. */
function track(pts, first, last) {
    const n = pts.length, T = pts.map((p, i) => { if (!i) return first; if (i === n - 1) return last; if (p[2]) return p[2]; const a = pts[i - 1], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), P = [], S = [0];
    for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), N = 80; for (let j = i ? 1 : 0; j <= N; j++) { const u = j / N, u2 = u * u, u3 = u2 * u, h = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2]; P.push([0, 1].map((q) => h[0] * a[q] + h[1] * d * T[i][q] + h[2] * b[q] + h[3] * d * T[i + 1][q])); } }
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const long = S[S.length - 1];
    const place = (s) => { if (s <= 0) return [P[0][0] + first[0] * s, P[0][1] + first[1] * s]; if (s >= long) return [P.at(-1)[0] + last[0] * (s - long), P.at(-1)[1] + last[1] * (s - long)]; let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const k = (s - S[a]) / (S[b] - S[a] || 1); return [mix(P[a][0], P[b][0], k), mix(P[a][1], P[b][1], k)]; };
    return { long, at(s) { const p = place(s), a = place(s - 14), b = place(s + 14); return [p[0], p[1], Math.atan2(b[0] - a[0], b[1] - a[1])]; } };
}
const N = [0, 1], S0 = [0, -1];
/** Out: straight off the dock till its stern is clear, a wide bend so the lighthouse is seen from the side, and straight in beside the stage. */
const OUT = track([[BERTH.x, BERTH.z], [BERTH.x, BERTH.z + 270, N], [540, 2500], [540, 3900], [230, 4800], [LIGHT_AT[0], LIGHT_AT[1] - 210, N], LIGHT_AT], [0, 1], [0, 1]);
/** Home: the stern first out from the stage, round until it lies across; then, well under way, straight for the harbor. */
const ASTERN = track([LIGHT_AT, [LIGHT_AT[0], LIGHT_AT[1] - 110, S0], [LIGHT_AT[0] + 84, LIGHT_AT[1] - 330], [LIGHT_AT[0] + 300, LIGHT_AT[1] - 420]], [0, -1], [1, 0]);
const HOME = track([[LIGHT_AT[0] - 40, LIGHT_AT[1] - 700], [-360, 3900], [-300, 2500], [20, 1760], [BERTH.x, BERTH.z + 240, S0], [BERTH.x, BERTH.z]], [-0.3, -0.954], [0, -1]);
/** Its speed at full, the same both ways. */
export const FULL = OUT.long / (RIDE_S - WAIT - UP / 2 - DOWN / 2);
const gone = (u) => u * u * u - (u * u * u * u) / 2;   // how far a smooth start has come, u 0 to 1 through it: half the way it would have made at full speed
const run = (t, long) => { const t0 = t - WAIT; if (t0 <= 0) return [0, 0]; if (t0 < UP) return [FULL * UP * gone(t0 / UP), soft(t0 / UP)]; const left = RIDE_S - t; if (left < DOWN) return [long - FULL * DOWN * gone(Math.max(0, left) / DOWN), soft(left / DOWN)]; return [FULL * (t0 - UP / 2), 1]; };
const START = { leave: 0, cross: LEAVE, arrive: LEAVE + CROSS }, TAKES = { leave: LEAVE, cross: CROSS, arrive: ARRIVE };

export function at(way, part, k) {
    const t = START[part] + TAKES[part] * k;
    if (way === "home" && part === "leave") { const u = clamp((k * LEAVE - WAIT) / (LEAVE - WAIT)), s = ASTERN.long * soft(u), [x, z, a] = ASTERN.at(s); return { x, z, yaw: Math.atan2(Math.sin(a + Math.PI), Math.cos(a + Math.PI)), speed: 0.5 * Math.sin(Math.PI * u), s, astern: true }; }
    const w = way === "home" ? HOME : OUT, [d, speed] = way === "home" ? (([a, b]) => [HOME.long - (OUT.long - a), b])(run(t, OUT.long)) : run(t, OUT.long), [x, z, yaw] = w.at(d); return { x, z, yaw, speed, s: d, astern: false };
}
export function behind(way, part, k) { const p = at(way, part, k), w = way === "home" ? HOME : OUT; if (p.astern) return () => [p.x, p.z]; return (d) => { const q = w.at(p.s - d); return [q[0], q[1]]; }; }

/* ---------- where the picture is taken from: places in the ferry's own frame ([to its left, up from its waterline, toward its bow]) ---------- */
const inBoat = (q, [a, y, c]) => { const s = Math.sin(q.yaw), k = Math.cos(q.yaw); return [q.x + k * a + s * c, (q.y != null ? q.y : SEA) + y, q.z - s * a + k * c]; };
const lerp3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** Across: first from ahead, back over the ferry at the place it leaves, getting smaller; then over the student's shoulder at the place it goes to. TURN: when the first ends, as k. */
export const TURN = 0.42;
const LOOKBACK = [[[150, 118, 300], [-6, 62, -40]], [[112, 132, 350], [-6, 66, -40]]], AHEAD = [[[-176, 186, -84], [26, 70, 600]], [[-146, 168, -40], [34, 72, 600]]], AHEAD_TALL = [[[-52, 226, -26], [38, 84, 560]], [[-50, 216, -18], [40, 176, 560]]];
/** At its rail, about to step aboard; amidships; at the bow. */
const BOW = [0, 30 + 90, 70];
export function camera(way, part, k, q, o = {}) {
    const tall = !!o.tall, wide = (f) => (tall ? f + 16 : f);
    if (part === "cross") { const first = k < TURN, [a, b] = first ? LOOKBACK : tall ? AHEAD_TALL : AHEAD, u = first ? k / TURN : soft((k - TURN) / (1 - TURN)), p = lerp3(a[0], b[0], u), t = lerp3(a[1], b[1], u); if (tall && first) { p[0] *= 0.55; p[1] += 14; t[0] *= 0.3; } return { p: inBoat(q, p), t: inBoat(q, t), fov: wide(first ? 48 : tall ? 60 : 52) }; }
    if (part === "leave" && way === "out") {   // from where you stood on the dock, over the gangway and up to the bow, as you would see it yourself; the ferry sets off as you get there
        const from = o.from || { p: [BERTH.x - 84, 97, BERTH.z], t: [BERTH.x + 60, 60, BERTH.z + 40] }, u = soft(k / 0.34), v = soft((k - 0.2) / 0.5), mid = inBoat(q, [0, 121, 4]), on = lerp3(from.p, mid, u), p = lerp3([on[0], mix(from.p[1], mid[1], soft(k / 0.15)), on[2]], inBoat(q, BOW), v), t = lerp3(lerp3(from.t, inBoat(q, [120, 100, 420]), u), [LIGHT.x, 210, LIGHT.z], v), d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]); return { p, t: p.map((c, i) => c + ((t[i] - c) / d) * 300), fov: wide(50) };
    }
    if (part === "leave") { const c = camera(way, "cross", 1, q, o), e = o.from ? soft(k / 0.6) : 1, f = { p: inBoat(q, [-120, 176, -190]), t: inBoat(q, [20, 60, 240]) }; void c; return o.from ? { p: lerp3(o.from.p, f.p, e), t: lerp3(o.from.t, f.t, e), fov: wide(50) } : { ...f, fov: wide(50) }; }
    const c = camera(way, "cross", 1, q, o), e = soft((k - 0.45) / 0.55); if (!o.to) return c; const via = o.via || lerp3(c.p, o.to.p, 0.5); return { p: c.p.map((v, i) => (i === 1 ? mix(v, o.to.p[1], e) + 42 * Math.sin(Math.PI * e) * (1 - e) : (1 - e) * (1 - e) * v + 2 * e * (1 - e) * via[i] + e * e * o.to.p[i])), t: lerp3(c.t, o.to.t, e), fov: mix(c.fov, o.to.fov || c.fov, e) };   // coming in: over the shoulder till it is alongside, then round by o.via, a place to steer by, to where you will stand (o.to)
}
export const toLight = (v) => (Array.isArray(v) ? [v[0] - LIGHT.x, v[1], v[2] - LIGHT.z] : { ...v, x: v.x - LIGHT.x, z: v.z - LIGHT.z });
export function toHallView(c) { const [ax, az] = toHall(c.p[0], c.p[2]), [bx, bz] = toHall(c.t[0], c.t[2]), dx = bx - ax, dz = bz - az, dy = c.t[1] - c.p[1]; return { x: ax, y: c.p[1], z: az, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fov: c.fov }; }

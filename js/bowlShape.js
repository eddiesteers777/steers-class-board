/* ==========================================
   Anchor Board — where things are on Full Tide Stadium, near (js/bowlHouse.js) and far off (js/arenaFar.js bowlFar()), so one turns into the other without a jump (Dec 26 2026). Numbers only; no shapes are made here.
     round(rx, rz)   everything measured round an oval: { turn(s), outAt(s), P(s, y, d), sOf(x), ROUND }; s: how far round (0 the front, 0.25 its +x end, 0.5 the back). The arena's (js/arenaHouse.js oval()) is made of it too
     PANELS          the thirty two faces of a ball of radius 1: { five, c: its middle, at: [corners] }
     WALLED          the same faces laid out round the stadium's wall, TIMES times over: { five, at: [[s, v]] }, v 0 at the wall's foot and 1 at its top. cutTo, between: to cut a face off at a line
     wallTop(s), roofAt(s), belly(v)   how high the wall and the roof's edge are at s, and how far out the wall stands at v
     FOOT, ROOF, OPEN, GAP   where the wall starts; how far out and in the roof's ring goes, and how much higher it is there; half as wide as the gap the goal stands in, and the same as part of s
     masts           [x, z, the way its lamps look] of the four floodlights, on the stadium's own map
========================================== */
import * as G from "./shape3d.js?v=2";
import { BOWL } from "./parkMap.js?v=16";
const { TAU, clamp, unit } = G, { high } = BOWL;

/* ---------- round the oval ---------- */
const N = 1440;
export function round(rx, rz) {
    const ARC = (() => { const t = [0]; for (let i = 1; i <= N; i++) { const a = ((i - 0.5) / N) * TAU; t.push(t[i - 1] + Math.hypot(rx * Math.cos(a), rz * Math.sin(a)) * (TAU / N)); } return t; })(), ROUND = ARC[N];
    /** s, even steps along the wall, to the angle there. */
    const turn = (s) => { const w = (((s % 1) + 1) % 1) * ROUND; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ARC[m] <= w) lo = m; else hi = m; } return ((lo + (w - ARC[lo]) / (ARC[hi] - ARC[lo])) / N) * TAU; };
    const outAt = (s) => { const a = turn(s); return unit([Math.sin(a) / rx, 0, Math.cos(a) / rz]); };
    const P = (s, y, d) => { const a = turn(s), n = unit([Math.sin(a) / rx, 0, Math.cos(a) / rz]); return [rx * Math.sin(a) + n[0] * d, y, rz * Math.cos(a) + n[2] * d]; };
    /** How far round the wall stands x to the side of the front's middle. */
    const sOf = (x) => { let lo = 0, hi = 0.25; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (rx * Math.sin(turn(m)) < x) lo = m; else hi = m; } return lo; };
    return { turn, outAt, P, sOf, ROUND };
}
const { sOf, ROUND } = round(BOWL.rx, BOWL.rz);

/* ---------- the tide: how high things are, all the way round ---------- */
const swell = (s) => Math.cos(2 * TAU * s);
export const wallTop = (s) => high - 8 + 14 * swell(s), roofAt = (s) => high + 56 + 32 * swell(s);
export const FOOT = 26, ROOF = { out: 62, in: -228, up: 64 }, OPEN = 322, GAP = sOf(OPEN);
/** How far out the wall stands at v, 0 its foot, 1 its top: it bellies out, as a ball does. */
export const belly = (v) => -34 + 50 * Math.sin(v * 1.78);

/* ---------- a ball's panels ---------- */
/** The thirty two faces of a real ball, on a ball of radius 1: { five, at: [corners] }. */
export const PANELS = (() => {
    const a = Math.atan(0.5), V = [[0, 1, 0], [0, -1, 0]]; for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const l = ((i + (s < 0 ? 0.5 : 0)) * TAU) / 5; V.push([Math.sin(l) * Math.cos(a), s * Math.sin(a), Math.cos(l) * Math.cos(a)]); }
    const near = (p, q) => p !== q && G.dot(p, q) > 0.4, out = [], round = (c, l) => { const X = unit(G.cross(Math.abs(c[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c)), Y = G.cross(c, X); return l.map((p) => unit(p)).sort((p, q) => Math.atan2(G.dot(p, Y), G.dot(p, X)) - Math.atan2(G.dot(q, Y), G.dot(q, X))); };
    for (const v of V) out.push({ five: true, c: v, at: round(v, V.filter((q) => near(v, q)).map((q) => G.lerp(v, q, 1 / 3))) });
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (near(V[i], V[j]) && near(V[j], V[k]) && near(V[i], V[k])) { const t = [V[i], V[j], V[k]], c = unit(G.add(G.add(...t), t[2] === t[1] ? [0, 0, 0] : t[2])); out.push({ five: false, c, at: round(c, [0, 1, 2].flatMap((m) => [0, 1, 2].filter((n) => n !== m).map((n) => G.lerp(t[m], t[n], 1 / 3)))) }); }
    return out;
})();

/* ---------- the wall: that ball, unrolled round the building four times over ---------- */
const TIMES = 4;
/** cutTo(corners, inside, meet) -> the part of a face that is inside; between(inside) finds where an edge crosses. */
export const cutTo = (l, inside, meet) => { const o = []; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], p = inside(a), q = inside(b); if (p) o.push(a); if (p !== q) o.push(meet(a, b)); } return o; }, between = (g) => (a, b) => { let lo = a, hi = b; const s = g(a); for (let i = 0; i < 18; i++) { const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]; if (g(m) === s) lo = m; else hi = m; } return lo; };
/** Every panel as it lies on the wall: { five, at: [[s, v]] }, v 0 at the foot and 1 at the top. The ball is laid out as a sailor's map is, so its panels keep their shape. */
export const WALLED = (() => {
    const out = [], H = (high - 8 - FOOT) / (ROUND / TIMES), up = (y) => Math.log(Math.tan(Math.PI / 4 + Math.asin(clamp(y, -0.999, 0.999)) / 2)) / TAU / H + 0.5, lon = (p) => Math.atan2(p[0], p[2]) / TAU;
    for (const q of PANELS) { if (Math.abs(q.c[1]) > 0.99) continue; const c = lon(q.c), flatOut = q.at.map((p) => { let u = lon(p); while (u - c > 0.5) u--; while (u - c < -0.5) u++; return [u, up(p[1])]; }); for (let t = 0; t < TIMES; t++) { const s0 = (c + t) / TIMES, turnTo = Math.floor(s0); let l = flatOut.map(([u, v]) => [(u + t) / TIMES - turnTo, v]); for (const g of [(p) => p[1] > 0, (p) => p[1] < 1]) if (l.length) l = cutTo(l, g, between(g)); if (l.length > 2) out.push({ five: q.five, at: l }); } }
    return out;
})();

/* ---------- the floodlights ---------- */
export const masts = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const x = a * BOWL.rx * 0.83, z = b * BOWL.rz * 0.8; return [x, z, Math.atan2(-x, -z)]; });

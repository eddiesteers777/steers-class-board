/* ==========================================
   Anchor Board — the arena's island (Dec 26 2026): its ground, its paving, what stands and grows on it. Every number is js/parkMap.js's (ARENA, PLAZA, APRON, arenaPaved(), isleD()), on the town's map.
     isle(k, uv)     everything but the plants, into the town's kit (js/townKit.js): the plaza (a little wooden court let into the stone, a basketball in its middle), the slabs round the arena,
                     hedges, flags, lamps, seats that look at the arena, the bronze ball you can stand beside for a picture, the ticket stand
     land(), seat(), hedges(): js/bowlIsle.js, the soccer stadium's island, is made with them too
     isleShore()     its ground alone, plain: for js/seaWater.js
     islePlants      [[kind, x, z, high, y, lean]], as js/townSquare.js has them
     isleSolid       what stops you: [x, z, r]
   Left open: the way from the bridge to the door, and the ground in front of the game's sign at SIGN.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, lathe, ell, ring, ground } from "./coastSkin.js?v=10";
import { kit, into, pic, lampPost, flagpole, bent, dice, WHITE, STONE, COOL, NAVY, GOLD, BRASS, CEDAR, WARM } from "./townKit.js?v=9";
import { ARENA, PLAZA, APRON, arenaPaved, isleD as arenaD } from "./parkMap.js?v=16";
import { paintLine, paintArc } from "./parkPlace.js?v=18";
import { slab } from "./townSquare.js?v=23";
import { heightAt } from "./townMap.js?v=20";
const { TAU, D2R, WORLD, clamp, mixN, mul, tint, rgb, turned } = G, I = ARENA.isle, isleD = arenaD, SAND = rgb("#D3B88C"), LAWN = -1.2, NV = mul(NAVY, 0.85), GD = mul(GOLD, 0.92), LEAF = rgb("#4A6B34"), LINE = mul(WHITE, 1.08);

/* ---------- the ground ---------- */
const rimOf = (I, isleD) => (a, d) => { const s = Math.sin(a), c = Math.cos(a); let lo = 0, hi = 2200; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (isleD(I.x + s * m, I.z + c * m) < d) lo = m; else hi = m; } return [I.x + s * lo, I.z + c * lo]; };
const rim = rimOf(I, isleD);
const ROWS = [-190, -142, -118, -96, -78, -62, -46, -30, -12, 10, 40, 90, 160], PLAIN = [-150, -78, -30, 10, 60, 160], FEW = [-190, -142, -106, -78, -54, -28, 4, 60, 160];
/** Grass, then sand down into the water. site: { I, isleD } of another island (js/bowlIsle.js); left out, the arena's. */
export function land(plain, few = false, site = null) {
    const I = site ? site.I : ARENA.isle, isleD = site ? site.isleD : arenaD, rim = rimOf(I, isleD), nu = plain || few ? 72 : 120, rows = plain ? PLAIN : few ? FEW : ROWS, sand = (g) => { g.b = new Float32Array(g.p.length / 3).map((_, i) => clamp((isleD(g.p[i * 3], g.p[i * 3 + 2]) + 142) / 52, 0, 1)); return g; }, hi = (d) => Math.max(-150, d < -88 ? LAWN : heightAt(d) + LAWN * G.smooth((-60 - d) / 28));
    return [sand(ground(nu, rows.length - 1, (u, v) => { const d = rows[Math.round(v * (rows.length - 1))], [x, z] = rim(u * TAU, d); return [x, hi(d), z]; }, SAND, { round: true, flip: true, keep: "all" })), sand(ground(nu, 1, (u, v) => { const [x, z] = rim(u * TAU, rows[0]); return [mixN(I.x, x, v), LAWN, mixN(I.z, z, v)]; }, SAND, { round: true, flip: true, keep: "all" }))];
}
export const isleShore = () => land(true);

/* ---------- where things stand ---------- */
const P = PLAZA, SIGN = { x: 2770, z: -1318, front: [2652, -1318], r: 150 };   // the game's own sign (js/parkMap.js PLAY hoops) and the open ground before it
/** A place round the plaza: a degrees from west (over 0: to the south), r from its middle. A place round the arena: a degrees from its front, p out from the edge of its paving. */
const round = (a, r) => [P.x - r * Math.cos(a * D2R), P.z + r * Math.sin(a * D2R)], oval = (a, k, p = 0) => [ARENA.x - (ARENA.rz * k + p) * Math.cos(a * D2R), ARENA.z + (ARENA.rx * k + p) * Math.sin(a * D2R)];
const FLAGS = [30, 40, 50].flatMap((a) => [round(a, 254), round(-a, 254)]), LIGHTS = [[2470, -1350], [2470, -800], [2806, -1436], [2806, -714], [3470, -2018], [3470, -132]];
const SEATS = [...[1, -1].map((s) => [...round(s * 47, 186), 90 + s * 18]), [2960, -1075 - 868, 32], [2960, -1075 + 868, 148], [3700, -2012, 0], [3700, -138, 180]], BALL = [2702, -842], KIOSK = [2566, -812, 159];
/** Low hedges: [the way along it (0..1), long]. Two by the plaza, the rest round the arena's paving, with ways through. */
const HEDGES = [...[1, -1].map((s) => (t) => round(s * mixN(29.5, 50, t), 232)), ...[1, -1].flatMap((s) => [[48, 60], [64, 80], [100, 118], [122, 142], [148, 172]].map(([a, b]) => (t) => oval(s * mixN(a, b, t), APRON, 26)))].map((at) => { const p = Array.from({ length: 13 }, (_, i) => at(i / 12)); return [at, p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)]; });
export const isleSolid = [...FLAGS.map(([x, z]) => [x, z, 14]), ...LIGHTS.map(([x, z]) => [x, z, 11]), ...SEATS.flatMap(([x, z, yaw]) => [-20, 20].map((d) => [x + d * Math.cos(yaw * D2R), z - d * Math.sin(yaw * D2R), 16])), [...BALL, 50], [...KIOSK.slice(0, 2), 46],
    ...HEDGES.flatMap(([at, L]) => { const n = Math.ceil(L / 34); return Array.from({ length: n + 1 }, (_, i) => [...at(i / n), 13]); })].map((q) => q.map((v) => Math.round(v * 10) / 10));

/* ---------- the paving ---------- */
function paving(k, R) {
    const f = flat(), low = flat(), wood = flat(), paint = flat(), rnd = dice(53), up = { out: [0, 1, 0] }, X = P.x, Z = P.z, near = (x, z) => Math.hypot(x - P.x, z - P.z);
    const hue = (b = 1) => mul(tint(tint(STONE, WHITE, 0.3), rnd() > 0.5 ? SAND : COOL, 0.42 * rnd()), b * (0.9 + 0.2 * rnd())), piece = (q, c, fine) => (fine ? slab(f, q, 0.1, c, 1.1) : f.quad(...q.map(([x, z]) => [x, 0.1, z]), c, up)), strip = (g, at, r0, r1, y, c, n, skip = () => false) => { for (let i = 0; i < n; i++) { const a = (i * 360) / n, b = ((i + 1) * 360) / n, q = [at(a, r0), at(b, r0), at(b, r1), at(a, r1)]; if (!skip((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2)) g.quad(...q.map(([x, z]) => [x, y, z]), c, up); } };
    // round the arena: three rows of big slabs, a white line like the one round a court
    const door = (x, z) => x > ARENA.x - ARENA.door.out + 2 && x < ARENA.x && Math.abs(z - ARENA.z) < ARENA.door.w + 60, n = R > 1 ? 44 : 66, edge = [0.88, 1.0, 1.1, APRON], g = 0.11;
    strip(low, oval, 0.87, APRON, -0.6, mul(STONE, 0.42), R > 1 ? 60 : 96);
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a0 = ((i + (j % 2) / 2) * 360) / n, a1 = a0 + 360 / n, q = [oval(a0 + g, edge[j] + 0.001), oval(a1 - g, edge[j] + 0.001), oval(a1 - g, edge[j + 1] - 0.001), oval(a0 + g, edge[j + 1] - 0.001)], mx = (q[0][0] + q[2][0]) / 2, mz = (q[0][1] + q[2][1]) / 2; if (q.every(([x, z]) => near(x, z) < 203 || door(x, z))) continue; piece(q, hue(j === 2 ? 0.86 : 1), !R && mx < 2960); }
    const court = (x, z) => near(x, z) < P.r + 4 || door(x, z); strip(paint, oval, 1.143, 1.152, 0.55, LINE, R > 1 ? 72 : 132, court); strip(paint, oval, 1.158, 1.163, 0.55, GD, R > 1 ? 72 : 132, court);
    // from the bridge
    { const x0 = ARENA.span.x1 - 7, x1 = 2478, w = 95; low.quad([x0, -0.6, Z - w], [x1, -0.6, Z - w], [x1, -0.6, Z + w], [x0, -0.6, Z + w], mul(STONE, 0.42), up); const xs = [x0, x0 + 30, x1]; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const s = i ? 0 : 0.5, a = Math.max(-w, -w + ((j - s) * 2 * w) / 4), b = Math.min(w, -w + ((j + 1 - s) * 2 * w) / 4); piece([[xs[i] + 0.5, Z + a + 0.5], [xs[i + 1] - 0.5, Z + a + 0.5], [xs[i + 1] - 0.5, Z + b - 0.5], [xs[i] + 0.5, Z + b - 0.5]], hue(), R < 2); } }
    // the plaza: a small court of maple boards, a navy band and a gold one round it, a stone edge
    const W = 184, m = R > 1 ? 48 : 88, maple = rgb("#CB9152"), nb = R > 1 ? 18 : 26, h = (2 * W) / nb, half = (v) => Math.sqrt(Math.max(0, W * W - v * v)) + 1; strip(wood, round, 0.5, W + 2, 0.12, mul(maple, 0.3), 48);
    for (let j = 0; j < nb; j++) { const v0 = -W + j * h, v1 = v0 + h, a = half(v0), b = half(v1), L = Math.min(a, b), cuts = [null]; for (let u = -L + 40 + 90 * rnd(); u < L - 40; u += 80 + 80 * rnd()) if (R < 2) cuts.push(u); cuts.push(undefined); for (let i = 0; i + 1 < cuts.length; i++) { const l = cuts[i] == null ? [-a, -b] : [cuts[i], cuts[i]], r = cuts[i + 1] == null ? [a, b] : [cuts[i + 1], cuts[i + 1]]; wood.quad([X + l[0], 0.5, Z + v0], [X + r[0], 0.5, Z + v0], [X + r[1], 0.5, Z + v1], [X + l[1], 0.5, Z + v1], mul(maple, 0.92 + 0.22 * rnd()), { ...up, grain: "u" }); } }
    const in2 = (x, z) => door(x, z) && x > ARENA.x - ARENA.door.out + 14; strip(paint, round, W - 1, 200, 0.9, NV, m, in2); strip(paint, round, 200, 205, 0.9, GD, m, in2); strip(f, round, 205, P.r, 0.9, mul(tint(STONE, WHITE, 0.45), 1.02), m, in2); strip(f, round, W - 4, W, 0.92, LINE, m, in2);
    const y = 0.95, ln = (x0, z0, x1, z1, w = 4.4) => paintLine(paint, X + x0, Z + z0, X + x1, Z + z1, w, y, LINE);
    for (const s of [1, -1]) { paint.quad([X + s * 104, 0.88, Z - 32], [X + s * 178, 0.88, Z - 32], [X + s * 178, 0.88, Z + 32], [X + s * 104, 0.88, Z + 32], NV, up); for (const e of [1, -1]) ln(s * 104, e * 32, s * 178, e * 32); ln(s * 104, -32, s * 104, 32); paintArc(paint, X + s * 104, Z, 32, s > 0 ? Math.PI : 0, s > 0 ? TAU : Math.PI, 4.4, y, LINE); paintArc(paint, X + s * 178, Z, 114, s > 0 ? Math.PI + 0.36 : 0.36, s > 0 ? TAU - 0.36 : Math.PI - 0.36, 4.4, y + 0.36, LINE); ln(0, s * 58, 0, s * 180); }
    // the ball in its middle
    strip(paint, round, 0.4, 54, 0.95, rgb("#E2701F"), R > 1 ? 28 : 44); paintArc(paint, X, Z, 57, 0, TAU, 6, 1, LINE); const ink = rgb("#23140E"), sy = 1.35; paintLine(paint, X - 53, Z, X + 53, Z, 3.4, sy, ink); paintLine(paint, X, Z - 53, X, Z + 53, 3.4, sy, ink); for (const s of [1, -1]) { const c = 66, r = 48, t = Math.acos((c * c + r * r - 53 * 53) / (2 * c * r)), m0 = s > 0 ? -Math.PI / 2 : Math.PI / 2; paintArc(paint, X + s * c, Z, r, m0 - t, m0 + t, 3.4, sy, ink); }
    // a low stone edge where the paving meets the grass
    const kerb = (at, r0, r1, n2, open) => { for (let i = 0; i < n2; i++) { const q = [at((i * 360) / n2, r0), at(((i + 1) * 360) / n2, r0), at(((i + 1) * 360) / n2, r1), at((i * 360) / n2, r1)], mx = (q[0][0] + q[2][0]) / 2, mz = (q[0][1] + q[2][1]) / 2; if (open(mx, mz)) continue; const c = mul(tint(STONE, WHITE, 0.4), 0.92 + 0.1 * rnd()), o = [q[2][0] - q[1][0], 0, q[2][1] - q[1][1]]; f.quad(...q.map(([x, z]) => [x, 1.5, z]), c, up); f.quad([q[3][0], -2, q[3][1]], [q[2][0], -2, q[2][1]], [q[2][0], 1.5, q[2][1]], [q[3][0], 1.5, q[3][1]], mul(c, 0.8), { out: o }); } };
    kerb(round, P.r - 1, P.r + 6, m, (x, z) => (x < P.x && Math.abs(z - Z) < 99) || Math.hypot((z - ARENA.z) / (ARENA.rx * APRON), (x - ARENA.x) / (ARENA.rz * APRON)) < 1); kerb((a, r) => oval(a, APRON, r), -1, 7, R > 1 ? 60 : 108, (x, z) => near(x, z) < P.r + 3);
    k.b.put("stone", f, low).put("paint", wood, paint);
}

/* ---------- what stands on it ---------- */
/** A seat of cedar boards on two stone feet, with a back, facing +z. */
export function seat(k, x, z, yaw) { const q = kit(), f = flat(), s = flat(), B = turned(WORLD, [-14, 0, 0]); for (const e of [1, -1]) { s.beam([e * 26, 7.5, -1], WORLD, [4.5, 9, 11], mul(tint(STONE, WHITE, 0.4), 1), 0, { low: false }); f.beam([e * 26, 30, -13.4], B, [2, 15, 1.4], NV, 0); } q.b.put("stone", s).put("paint", f); const w = flat(); for (let i = 0; i < 4; i++) w.beam([0, 17.8, -9 + i * 5.8], WORLD, [38, 1.3, 2.5], mul(CEDAR, 1 + 0.07 * (i % 2)), 0); for (let i = 0; i < 3; i++) w.beam([0, 27 + i * 7, -10.4 - i * 1.75], B, [38, 2.9, 1.1], mul(CEDAR, 1.06 - 0.05 * i), 0); q.b.put("wood", w); into(k, q, [x, 0, z], yaw); }
/** The big bronze ball on its stone foot, the name on a plate toward the plaza. */
function statue(k, uv, R) {
    const [x, z] = BALL, r = 40, o = [x, 80, z], B = rgb("#B0713A"), F = turned(WORLD, [18, 30, 14]), pale = tint(STONE, WHITE, 0.45); k.b.put("stone", lathe([x, LAWN, z], [[50, 0], [50, 9], [47, 11], [39, 11], [36, 14], [34, 34], [39, 37], [39, 42], [36, 44], [0, 44]], (u, v) => mul(pale, v < 0.35 ? 0.88 : 1.02), { nu: 28 }));
    k.b.put("metal", lathe([x, 42.6, z], [[27, 0], [27, 3], [22, 6], [18, 6]], BRASS, { nu: 24 }), ell(o, [r, r, r], B, R > 1 ? { nu: 46, nv: 30 } : { nu: 30, nv: 20 }), ...[F, turned(F, [90, 0, 0])].map((H) => ring(o, H, r * 0.992, 1.5, mul(B, 0.2), { nu: 4, nv: 40 })));
    for (const s of [1, -1]) { const H = turned(F, [0, 0, 90]), h = 0.56 * r; k.b.put("metal", ring(G.at(o, H, 0, s * h, 0), H, Math.sqrt(r * r - h * h) * 0.992, 1.5, mul(B, 0.2), { nu: 4, nv: 32 })); }
    const f = flat(); f.beam([x, 24, z - 35], WORLD, [31, 6.4, 3], GD, 0); k.b.put("metal", f); pic(k.faces, uv.plate || uv.name, [x + 29, 19.7, z - 38.4], [x - 29, 19.7, z - 38.4], [x - 29, 28.3, z - 38.4], [x + 29, 28.3, z - 38.4], [0, 0, -1]);
}
/** The ticket stand: navy boards, a counter, a striped roof, the name over it, facing +z. */
function kiosk(k, uv) {
    const q = kit(), f = flat(), s = flat(), w = flat(), b = (g, x0, y0, z0, x1, y1, z1, c, o = {}) => g.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, 0, o), H = 98;
    b(s, -40, -2, -30, 40, 5, 30, mul(STONE, 1.05), { low: false }); b(f, -36, 5, -26, 36, 40, 26, [mul(NV, 0.8), NV], { low: false }); b(f, -36, 40, -26, 36, H, -22, mul(WHITE, 0.72)); for (const x of [-36, 32]) { b(f, x, 40, -26, x + 4, H, 26, WHITE); } b(f, -32, 82, 22, 32, H, 26, WHITE); b(w, -41, 40, -29, 41, 43, 33, CEDAR); for (const y of [12, 33]) b(f, -36.6, y, -26.6, 36.6, y + 2, 26.6, GD);
    b(w, -32, 60, -21.6, 32, 62, -14, CEDAR); [-22, -6, 10, 24].forEach((x, i) => { if (i % 2) b(f, x - 5, 62, -20, x + 5, 74, -15, [rgb("#C8372D"), GD][i >> 1]); else q.b.put("smooth", ell([x, 67.5, -17], [5.5, 5.5, 5.5], rgb("#E2701F"), { nu: 12, nv: 8 })); });   // on the shelf: balls and boxes
    const N = 8, top = [0, H + 34, 0], e = [[-46, -36], [46, -36], [46, 40], [-46, 40]]; for (let i = 0; i < 4; i++) { const [a, c] = [e[i], e[(i + 1) % 4]], out = [a[0] + c[0], 60, a[1] + c[1]]; for (let j = 0; j < N; j++) { const p = (t) => [mixN(a[0], c[0], t), H + 3, mixN(a[1], c[1], t)], t0 = j / N, t1 = (j + 1) / N, col = j % 2 ? LINE : rgb("#E2701F"), p0 = p(t0), p1 = p(t1); f.quad(p0, p1, top, top, col, { out }); f.quad([p0[0], H - 6, p0[2]], [p1[0], H - 6, p1[2]], p1, p0, mul(col, 0.95), { out: [out[0], 0, out[2]] }); f.quad([p0[0], H - 6, p0[2]], [p1[0], H - 6, p1[2]], p1, p0, mul(col, 0.4), { out: [-out[0], 0, -out[2]] }); } }
    b(f, -45, H - 0.5, -35, 45, H, 39, mul(WHITE, 0.5)); q.b.put("metal", ell([0, H + 38, 0], [5.5, 5.5, 5.5], BRASS, { nu: 12, nv: 8 })); b(f, -39, 84.5, 40.4, 39, 98.5, 43, NV); pic(q.faces, uv.tickets || uv.name, [-37, 86, 43.4], [37, 86, 43.4], [37, 97, 43.4], [-37, 97, 43.4], [0, 0, 1]);
    q.b.put("lamp", ell([0, H - 7, 6], [5, 3, 5], WARM, { nu: 10, nv: 6 })); q.shines.push([0, 78, 20, 90, mul(WARM, 0.16), 14]); q.b.put("paint", f).put("stone", s).put("wood", w); into(k, q, [KIOSK[0], 0, KIOSK[1]], KIOSK[2]);
}
/** A low wall along at(0..1) in n parts: its top and two sides, w half as wide. */
export function plain(f, at, n, w, y0, y1, c) { const e = (t) => { const [x, z] = at(t), a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(-(b[1] - a[1]) * w) / l, ((b[0] - a[0]) * w) / l]; return [[x - d[0], z - d[1]], [x + d[0], z + d[1]], d]; }; for (let i = 0; i < n; i++) { const p = e(i / n), q = e((i + 1) / n), v = ([x, z], y) => [x, y, z]; f.quad(v(p[0], y1), v(q[0], y1), v(q[1], y1), v(p[1], y1), c, { out: [0, 1, 0], grain: "u" }); for (const s of [0, 1]) f.quad(v(p[s], y0), v(q[s], y0), v(q[s], y1), v(p[s], y1), mul(c, 0.86), { out: [(s * 2 - 1) * p[2][0], 0, (s * 2 - 1) * p[2][1]], grain: "u" }); } }
/** Low hedges in stone, a pillar at each end: [[the way along it, how long]]. */
export function hedges(k, HEDGES, R) {
    for (const [at, L] of HEDGES) { const n = Math.max(2, Math.round(L / (R > 1 ? 90 : 48))), way = (y) => (t) => { const [x, z] = at(t); return [x, y, z]; }, q = flat(), g = flat(); plain(q, at, n, 13, -3, 7, mul(tint(STONE, WHITE, 0.35), 0.98)); if (R > 1) plain(g, at, n, 9.5, 7, 26, LEAF); k.b.put("turf", ...(R > 1 ? [g] : bent(way(15), 9.5, 11, n, LEAF))); for (const t of [0, 1]) { const [x, z] = at(t), [a, b] = at(t ? 0.99 : 0.01), F = turned(WORLD, [0, Math.atan2(x - a, z - b) / D2R, 0]); q.beam([x, 13, z], F, [14.5, 16, 8], mul(tint(STONE, WHITE, 0.45), 1), 0, { low: false }); q.beam([x, 30.4, z], F, [16.5, 1.6, 10], mul(tint(STONE, WHITE, 0.6), 1.05), 0); } k.b.put("stone", q); }
}
export function isle(k, uv) {
    const D = G.points(100, 1), R = D > 70 ? 0 : D > 40 ? 1 : 2; k.b.put("land", ...land(false, R > 1)); paving(k, R); hedges(k, HEDGES, R);
    FLAGS.forEach(([x, z], i) => { const q = kit(); flagpole(q, 0, 0, 236, (i >> 1) % 2, LAWN); into(k, q, [x, 0, z], i % 2 ? 24 : -24); }); for (const [x, z] of LIGHTS) lampPost(k, x, z, arenaPaved(x, z) ? 0 : LAWN); for (const [x, z, yaw] of SEATS) seat(k, x, z, yaw); statue(k, uv, R); kiosk(k, uv);
}

/* ---------- what grows ---------- */
export const islePlants = (() => {
    const l = [], rnd = dice(91), clear = (x, z, p) => !arenaPaved(x, z, 20) && isleSolid.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + p) && Math.hypot(x - SIGN.front[0], z - SIGN.front[1]) > SIGN.r + p && Math.hypot(x - SIGN.x, z - SIGN.z) > 80 + p && !(x < 2480 && Math.abs(z - P.z) < 110 + p), put = (kind, x, z, h, p, lean, d = -90) => { if (clear(x, z, p) && isleD(x, z) < d) { l.push([kind, Math.round(x), Math.round(z), Math.round(h), LAWN, lean]); return true; } return false; };
    for (const [a, h] of [[-52, 205], [-33, 172], [30, 180], [47, 214], [78, 190], [-80, 176], [112, 206], [-108, 196], [146, 184], [-150, 210]]) { const t = Math.PI * 1.5 + a * D2R * -1, [x, z] = rim(t, -86 - 8 * rnd()); put("palm", x, z, h, 20, ((t % TAU) + TAU) % TAU, -60); }   // by the water, leaning out over it
    for (const [kind, x, z, h] of [["tree", 2560, -1560, 118], ["tree", 2500, -600, 122], ["pine", 2660, -1700, 112], ["pine", 2640, -470, 108], ["tree", 2860, -1840, 112], ["tree", 2830, -300, 116], ["pine", 4060, -1720, 112], ["pine", 4080, -420, 106]]) put(kind, x, z, h, 30);
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const [x, z] = round(s * mixN(24, 58, i / 5), 276 + 10 * rnd()); put(i % 3 === 1 ? "bush" : "flowers", x, z, i % 3 === 1 ? 14 : 16, 3); }
    for (const [x, z] of [[2630, -826], [2650, -800], [2690, -780], [2730, -782], [2770, -806], [2510, -790], [2540, -752], [2600, -752]]) put(rnd() > 0.35 ? "flowers" : "bush", x, z, 15 + 2 * rnd(), 4);
    for (let i = 0, t = 0; i < 24 && t < 600; t++) { const a = (rnd() > 0.5 ? 1 : -1) * (34 + 142 * rnd()), [x, z] = oval(a, APRON, 52 + 70 * rnd()); if (put(rnd() > 0.45 ? "flowers" : "bush", x, z, 13 + 5 * rnd(), 14)) i++; }
    return l;
})();

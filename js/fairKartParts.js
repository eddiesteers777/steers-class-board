/* Anchor Board (Dec 24 2026, QUEUE 387): the karts of Fairwinds' track (js/fairKart.js), our own design: a small varnished harbor launch on four fat tires. A boat's bow with a planked foredeck and a
   rope bumper round it, a little ship's wheel, a padded seat, a boat-motor cover for the engine, a number on the bow, both sides and the back, a pennant on a whip aerial.
     kart(k, x, y, z, yaw, tint, number, pitch)  puts one into kit k: yaw in radians, facing the way L.kid(…, yaw) faces; tint: a name in WAYS; pitch: radians, nose up on a ramp
     DRIVE.straight / left / right               poses for its driver (L.kid at the same x, z, yaw): seated, both hands on the wheel, feet at the pedals
     helmet(k, P, place, color, stripe)          an open-face helmet on the head of a student in pose P
     tire(k, at, r, h, color, top)               a tire lying flat, for barriers and stacks
     numberArt(names)                            the number discs (call it once, from art())
   Its own frame: facing +z, on the ground at y 0, 115 long and 69 wide. A student is 97 tall (js/buddy.js). */
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=3";
import { bones, headPt } from "./kid3d.js?v=5";
import { tube, lathe, ell, ring, surf, place } from "./coastSkin.js?v=10";
import { flat } from "./fairSkin.js?v=7";
import { kit, IRON, BRASS, ROPE, CREAM, FT } from "./townKit.js?v=9";
const { rgb, mul, tint: mix, turned, WORLD, TAU, D2R, clamp, mixN, smooth, unit, at } = G;
const RUBBER = rgb("#24262B"), DARK = rgb("#2A2E38"), IVORY = rgb("#F1E8D3"), GOLD = rgb("#F2B33D"), NAVY = rgb("#1E3E7E"), INK = rgb("#081B45"), VARNISH = rgb("#A8622E");
/** The color ways: hull, stripe, seat, engine cover. */
export const WAYS = {
    navy: { hull: rgb("#1F438C"), line: GOLD, seat: IVORY, cap: rgb("#1F438C") }, amber: { hull: rgb("#F0AC2E"), line: IVORY, seat: NAVY, cap: rgb("#F0AC2E") }, coral: { hull: rgb("#DD5648"), line: IVORY, seat: IVORY, cap: rgb("#DD5648") },
    green: { hull: rgb("#2E9C6B"), line: IVORY, seat: IVORY, cap: rgb("#2E9C6B") }, sky: { hull: rgb("#8DBBE4"), line: NAVY, seat: NAVY, cap: rgb("#8DBBE4") }, violet: { hull: rgb("#7A63CC"), line: GOLD, seat: IVORY, cap: rgb("#7A63CC") }, cream: { hull: rgb("#EFE6D2"), line: NAVY, seat: NAVY, cap: NAVY },
};
export const SIZE = { long: 115, wide: 69, seat: 17, wheel: [0, 38, 3.4] };

/* ---------- numbers ---------- */
let NUM = null;
export function numberArt(names, list = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) { NUM = {}; for (const n of list) NUM[n] = names.put(116, 116, (g, w, h) => { g.fillStyle = "#F6EFDC"; g.fillRect(0, 0, w, h); g.strokeStyle = "#081B45"; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h / 2, w * 0.43, 0, TAU); g.stroke(); g.fillStyle = "#081B45"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 " + (n > 9 ? 60 : 74) + "px " + FT; g.fillText(String(n), w / 2, h / 2 + 4); }); return NUM; }
/** A round picture laid on whatever P(x, y) says (x, y from -1 to 1), facing out. */
export function disc(k, uv, P, out, n = 18) { if (!uv) return; const p = [], t = [], c = [], nn = [], ix = [], add = (x, y) => { p.push(...P(x, y)); t.push(mixN(uv.u0, uv.u1, 0.5 + x * 0.49), mixN(uv.v0, uv.v1, 0.5 + y * 0.49)); c.push(1, 1, 1); nn.push(...out); }; add(0, 0); for (let r = 1; r <= 2; r++) for (let i = 0; i < n; i++) { const a = (i * TAU) / n; add((r / 2) * Math.cos(a), (r / 2) * Math.sin(a)); } const a0 = P(0, 0), a1 = P(0.1, 0), a2 = P(0, 0.1), w = G.dot(G.cross(G.sub(a1, a0), G.sub(a2, a0)), out) > 0, tri = (a, b, d) => ix.push(a, w ? b : d, w ? d : b); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(0, 1 + i, 1 + j); tri(1 + i, 1 + n + i, 1 + n + j); tri(1 + i, 1 + n + j, 1 + j); } k.faces.push({ p: new Float32Array(p), n: new Float32Array(nn), c: new Float32Array(c), t: new Float32Array(t), i: new Uint32Array(ix) }); }
/** Put kit q into kit k at o in any frame F (js/townKit.js into() only turns). */
export function set(k, q, o, F) { k.b.by.solid.push(...q.b.by.solid.map((g) => place(g, o, F))); k.b.by.lamp.push(...q.b.by.lamp.map((g) => G.place(g, o, F))); k.faces.push(...q.faces.map((g) => place(g, o, F))); k.flags.push(...q.flags.map((g) => place(g, o, F))); q.shines.forEach(([x, y, z, ...r]) => k.shines.push([...at(o, F, x, y, z), ...r])); }

/* ---------- the hull ---------- */
const ZB = -37, ZF = 54, zAt = (t) => (t < 0.45 ? mixN(ZB, 26, t / 0.45) : 26 + (ZF - 26) * Math.sin(((t - 0.45) / 0.55) * (Math.PI / 2))), half = (z) => (z <= 26 ? mixN(16.4, 18.6, smooth((z + 37) / 32)) : 18.6 * Math.pow(Math.max(0, 1 - Math.pow((z - 26) / (ZF - 26), 2.5)), 0.58)), sheer = (z) => 20 + 6 * smooth((z + 4) / 22) + 2.4 * smooth((z - 26) / 28) + 4 * smooth((-18 - z) / 18), keel = (z) => 6 + 10 * Math.pow(smooth((z - 24) / 30), 1.4), deck = (x, z) => { const w = Math.max(half(z), 0.5); return sheer(z) + 4.6 * Math.max(0, 1 - (x / w) ** 2) * Math.min(1, w / 9); };
const ROWS = [[1, 0], [1.03, 0.2], [1.03, 0.34], [0.99, 0.62], [0.86, 0.87], [0.55, 1], [0, 1.02]], skin = (t, r, s, q = 1) => { const z = zAt(t), w = half(z), y1 = sheer(z), y0 = keel(z), i = Math.min(ROWS.length - 2, Math.floor(r)), f = r - i, a = ROWS[i], b = ROWS[i + 1]; return [s * w * mixN(a[0], b[0], f) * q, y1 - (y1 - y0) * mixN(a[1], b[1], f), z]; };
const RW = 13, RF = 10.5;   // tire radius, back and front

function wheel(b, x, z, r, w, hub) {
    const s = Math.sign(x), F2 = [[0, -s, 0], [s, 0, 0], [0, 0, 1]], h = w / 2, far = G.points(100, 1) < 80, n0 = far ? 20 : 16, N = G.points(n0, 6);   // turned so its axle points out
    b.put("paint", lathe([x, r, z], [[r * 0.6, -h], [r * 0.9, -h], [r * 0.985, -h * 0.66], [r, -h * 0.2], [r, h * 0.2], [r * 0.985, h * 0.66], [r * 0.9, h], [r * 0.64, h * 1.02], [r * 0.58, h * 0.8]], (u, v) => (v > 0.8 && v < 0.93 ? mul(RUBBER, 1.5) : mul(RUBBER, Math.round(u * N) % 2 ? 1.05 : 0.72)), { nu: n0, F: F2, wav: (a, v) => (v > 0.2 && v < 0.7 ? 1 - 0.022 * (Math.round((a / TAU + 0.5) * N) % 2) : 1) }));
    b.put("smooth", lathe([x, r, z], [[r * 0.6, h * 0.78], [r * 0.52, h * 0.5], [r * 0.3, h * 0.62], [r * 0.26, h * 0.9]], hub, { nu: far ? 18 : 14, F: F2 })); b.put("metal", lathe([x, r, z], [[r * 0.27, h * 0.86], [r * 0.25, h * 1.04], [0, h * 1.12]], BRASS, { nu: far ? 16 : 12, F: F2 }));
    b.put("paint", lathe([x, r, z], [[0, -h * 0.8], [r * 0.6, -h]], mul(DARK, 0.7), { nu: 10, F: F2 }));
}
function build(way, number, steer) {
    const k = kit(), { hull, line, seat, cap } = WAYS[way] || WAYS.navy, b = k.b, deep = mul(hull, 0.55), n = 18;
    // the hull's sides: the color, a stripe under the edge, the color again, a dark bottom
    for (const s of [1, -1]) { for (const [r0, r1, m, c] of [[0, 1, 1, hull], [1, 2, 1, line], [2, 3, 1, hull], [3, 6, 3, deep]]) b.put("smooth", surf(m, n, (u, v) => skin(v, mixN(r0, r1, u), s), c, { round: false, flip: s > 0 })); b.put("smooth", surf(2, 6, (u, v) => { const p = skin(v * 0.36, u * 4, s, 0.9); return [p[0], p[1] + 0.4, p[2]]; }, mul(DARK, 0.8), { round: false, flip: s < 0 })); }
    { const f = flat(); for (let r = 0; r < 6; r++) { const a = skin(0, r, 1), c = skin(0, r + 1, 1); f.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]], r < 3 ? hull : deep, { out: [0, 0, -1] }); } b.put("smooth", f); }
    // the foredeck: sprung planks that run in to the bow, over a dark bed, with a painted plank down the middle
    const z0 = 11, zt = (v) => mixN(z0, ZF - 0.2, 1 - Math.pow(1 - v, 1.4)), P = (f, v, up) => { const z = zt(v), w = half(z) * 0.985; return [f * w, deck(f * w, z) + up, z]; };
    b.put("smooth", surf(6, 9, (u, v) => P(u * 2 - 1, v, -0.5), mul(DARK, 0.7), { round: false, flip: true })); const E = [-1, -0.77, -0.52, -0.25, 0.25, 0.52, 0.77, 1]; for (let i = 0; i < 7; i++) b.put(i === 3 ? "smooth" : "wood", surf(i === 3 ? 4 : 2, 9, (u, v) => P(mixN(E[i] + 0.012, E[i + 1] - 0.012, u), v, 0), i === 3 ? hull : mul(VARNISH, 0.92 + 0.12 * ((i * 5) % 3)), { round: false, flip: true }));
    // a padded roll round the cockpit, a brass strip round the hull, a rope bumper on the bow
    { const w0 = half(z0), M = 18, Z = -31, side = (s, t) => { const z = mixN(Z, z0, t); return [s * (half(z) - 0.6), sheer(z) + 0.9, z]; }; b.put("cloth", tube((t) => { const q = t * 3; if (q < 1) return side(1, q); if (q > 2) return side(-1, 3 - q); const x = w0 * Math.cos((q - 1) * Math.PI) * 0.97; return [x, deck(x, z0) + 0.9, z0 + 0.4]; }, 1.75, mul(seat, 0.95), { nu: 5, nv: M, caps: false })); }
    { const path = (t0, y, o, dy = 0) => (t) => { const q = t * 2 - 1, s = q < 0 ? 1 : -1, z = zAt(mixN(1, t0, Math.abs(q))), w = half(z), e = 1 - Math.min(1, Math.abs(q) * 5), yy = typeof y === "function" ? y(z) : y; return [s * (w + o) * (Math.abs(q) < 1e-6 ? 0 : 1), yy + dy, z + o * Math.max(0, e)]; }; b.put("metal", tube(path(0, (z) => sheer(z) - 0.6, 0.6), 0.95, BRASS, { nu: 4, nv: 28, hint: [0, 1, 0], caps: false })); b.put("rope", tube(path(0.62, 14.4, 1.4), 3.1, mul(ROPE, 1.05), { nu: 7, nv: 14, hint: [0, 1, 0] })); }
    { const f = flat(); f.quad([-14, 15, z0 + 0.6], [14, 15, z0 + 0.6], [14, 26, z0 + 0.6], [-14, 26, z0 + 0.6], mul(VARNISH, 0.7), { out: [0, 0, -1], grain: "u" }); b.put("wood", f); b.put("metal", ring([-8, 24.4, z0 - 0.4], turned(WORLD, [-60, 0, 0]), 3, 0.6, BRASS, { nu: 4, nv: 12 })); b.put("smooth", ell([-8, 24.4, z0 - 0.2], [2.9, 2.9, 0.5], IVORY, { nu: 10, nv: 5 })); }
    // the little ship's wheel
    { const c = SIZE.wheel, T = 35, F = turned(WORLD, [-(90 - T), 0, 0]), A = [F[0], F[1], F[2]], Q = (r, a, h = 0) => at(c, A, r * Math.cos(a), h, -r * Math.sin(a)), st = steer * D2R; b.put("wood", ring(c, A, 9, 1.15, mul(VARNISH, 0.95), { nu: 5, nv: 18 })); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + st + Math.PI / 6; b.put("wood", tube([Q(1.5, a), Q(9, a)], 0.75, mul(VARNISH, 1.05), { nu: 5, nv: 1, caps: false }), ell(Q(11.3, a), [1.15, 1.15, 2.1], mul(VARNISH, 1.1), { nu: 6, nv: 4, F: G.frameOf(A[1], G.sub(Q(1, a), c)) })); } b.put("metal", ell(c, [2.5, 1.7, 2.5], BRASS, { nu: 10, nv: 6, F: A })); b.put("metal", tube([Q(0, 0, -1), at(c, A, 0, -13, 0)], 1.3, IRON, { nu: 6, nv: 1, caps: false })); }
    // the seat: a shell in the hull's color, padded rolls
    { const F = turned(WORLD, [-8, 0, 0]), S = [0, 30, -31.5], c = mul(seat, 0.98); b.put("smooth", ell(S, [15.4, 16.5, 4], hull, { nu: 12, nv: 8, e: 0.5, F })); for (const x of [-8.6, 0, 8.6]) b.put("cloth", ell(at(S, F, x, 0.6, 3), [4.5, 14, 2.6], c, { nu: 8, nv: 6, e: 0.75, F })); b.put("cloth", ell([0, 11.6, -13], [13.4, 4.4, 13], c, { nu: 10, nv: 5, e: 0.5 })); }
    // the engine under a boat motor's cover, the pipe, the back axle and its bumper
    b.put("smooth", ell([0, 32, -46.5], [13, 9.4, 9.4], cap, { nu: 14, nv: 8, e: 0.52 }), ell([0, 26.6, -46.5], [13.5, 1.5, 9.9], line, { nu: 14, nv: 4, e: 0.52 }), ell([0, 18, -45.5], [10.4, 9, 8.4], mul(DARK, 1.15), { nu: 10, nv: 5, e: 0.5 })); b.put("metal", lathe([0, 40.6, -46.5], [[5, 0], [4.6, 1.4], [1.6, 1.7], [1.2, 2.6], [0, 2.8]], BRASS, { nu: 9 }));
    { const f = flat(); for (let i = 0; i < 3; i++) f.beam([0, 15 + i * 3, -54], WORLD, [6.4, 0.8, 0.6], mul(DARK, 0.6), 0); b.put("smooth", f); b.put("metal", tube([[-9, 17, -44], [-15.6, 16, -46], [-16.4, 15, -53], [-16.4, 14.6, -60]], 2, BRASS, { nu: 8, nv: 8, caps: false }), lathe([-16.4, 14.6, -60.2], [[1.7, 0], [0, 0.1]].reverse(), mul(DARK, 0.3), { nu: 8, F: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] })); b.put("metal", tube([[-26, RW, -31], [26, RW, -31]], 2, IRON, { nu: 7, nv: 1, caps: false }), tube([[-26, RF, 33], [26, RF, 33]], 1.7, IRON, { nu: 7, nv: 1, caps: false }), tube([[23, 9.6, -46], [21, 9.6, -55], [12, 9.6, -57.4], [-12, 9.6, -57.4], [-21, 9.6, -55], [-23, 9.6, -46]], 1.9, mul(CREAM, 0.92), { nu: 6, nv: 12, hint: [0, 1, 0], caps: false })); for (const s of [1, -1]) { b.put("metal", tube([[s * 23, 9.6, -46], [s * 15, 11, -37]], 1.5, IRON, { nu: 5, nv: 1, caps: false }), tube([[s * 17, 10, -56.4], [s * 17, 15.4, -56]], 0.9, BRASS, { nu: 4, nv: 1, caps: false }), lathe([s * 17, 18, -56.6], [[3.1, -1.6], [3.4, 0], [2.6, 0.2]], BRASS, { nu: 10, F: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] })); b.put("lamp", ell([s * 17, 18, -56.8], [2.5, 2.5, 1.2], rgb("#FF7A5C"), { nu: 8, nv: 5 })); } }
    // the tires, side pods between them, running lights on the bow
    for (const s of [1, -1]) {
        wheel(b, s * 27.6, -31, RW, 14, IVORY); wheel(b, s * 27, 33, RF, 11, IVORY);
        b.put("smooth", ell([s * 25, 12.6, 1.4], [7.4, 6.8, 17.4], hull, { nu: 12, nv: 6, e: 0.5 }), ell([s * 25, 7.6, 1.4], [7.8, 1.5, 17.9], line, { nu: 12, nv: 3, e: 0.5 })); disc(k, NUM && NUM[number], (x, y) => [s * 32.7, 13.6 + y * 5.6, 1.4 - s * x * 5.6], [s, 0, 0], 14);
        b.put("metal", lathe([s * 12.4, deck(12.4, 42) - 0.2, 42], [[1.9, 0], [1.9, 1], [1.2, 1.4]], BRASS, { nu: 8 })); b.put("lamp", ell([s * 12.4, deck(12.4, 42) + 2, 42], [1.5, 1.7, 1.5], s > 0 ? rgb("#FF6A50") : rgb("#5FE0A0"), { nu: 6, nv: 5 }));
    }
    disc(k, NUM && NUM[number], (x, y) => { const X = -x * 7.6, z = 30 + y * 7.6; return [X, deck(X, z) + 0.75, z]; }, unit([0, 1, 0.1]), 18); disc(k, NUM && NUM[number], (x, y) => [-x * 6.4, 33.4 + y * 6.4, -56.3 + 0.04 * y], [0, 0, -1], 16);
    // the whip aerial and its pennant
    b.put("metal", tube([[13.4, 22, -35], [13.8, 60, -37], [14.4, 101, -42]], (t) => 0.75 - 0.4 * t, mul(IVORY, 0.9), { nu: 5, nv: 5, caps: false }), ell([14.4, 102, -42], [1.7, 1.7, 1.7], BRASS, { nu: 6, nv: 5 }), lathe([13.4, 21, -35], [[2, 0], [1.6, 3], [0.8, 4]], BRASS, { nu: 7 }));
    { const f = flat(), N = 5, L = 30, q = (u, s) => [14.3 + 2 * u, 93 + s * 7.5 * (1 - u) - 3 * u, -41.4 - L * u]; for (let i = 0; i < N; i++) f.quad(q(i / N, -1), q((i + 1) / N, -1), q((i + 1) / N, 1), q(i / N, 1), i === 1 ? IVORY : line === IVORY ? hull : line === NAVY ? NAVY : hull, { out: [1, 0, 0] }); const g = f.done(); for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = g.p[i * 3 + 1] / 60; g.t[i * 2 + 1] = 0.35 * clamp((-41.4 - g.p[i * 3 + 2]) / L, 0, 1); } k.flags.push(g); }
    return k;
}
const made = new Map();
/** One kart into kit k. yaw and pitch in radians, tint a name in WAYS, steer: how far its wheel is turned (degrees), fine: 1, or 0.6 for one seen from far. */
export function kart(k, x, y, z, yaw, tint, number, pitch = 0, steer = 0, fine = 1) { fine *= Math.max(0.45, G.detail(0)); const id = tint + number + "/" + steer + "/" + fine; if (!made.has(id)) { const was = G.detail(fine); try { made.set(id, build(tint, number, steer)); } finally { G.detail(was); } } set(k, made.get(id), [x, y, z], turned(WORLD, [-pitch / D2R, yaw / D2R, 0])); }

/* ---------- its driver ---------- */
const SIT = { pos: [0, -18.3, -15], root: [0, 0, 0], spine: [-7, 0, 0], neck: [5, 0, 0], shr: 0, sq: 0, lFt: [3.6, 12.5, 11], rFt: [-3.6, 12.5, 11], lToe: -18, rToe: -18, blink: 0, mouth: 1, eyes: -1, brow: 0.3, worried: 0, look: [0, 0] };
const drive = (o) => Object.assign(Buddy.poseAt("", 0, 1.2), SIT, o);
/** Worked out from js/kid3d.js bones(): each hand's middle lies on the rim (9 round, tilted 35), level, or turned 28 degrees. */
export const DRIVE = {
    straight: drive({ lSh: [-52.6, -1.8, 32.4], lEl: [-68.3, 0, -1.2], rSh: [-52.7, 1.9, -33], rEl: [-68.3, 0, 0.1] }),
    left: drive({ lSh: [-34.4, -9.5, 29.8], lEl: [-87.1, 0, -0.7], rSh: [-74.7, -0.9, -32.5], rEl: [-43.2, 0, 2.7], neck: [5, 14, 0] }),
    right: drive({ lSh: [-74.7, 0.9, 32.5], lEl: [-43.2, 0, -2.7], rSh: [-34.4, 9.5, -29.8], rEl: [-87.1, 0, 0.7], neck: [5, -14, 0] }),
};
/* ---------- a helmet: open at the face, a stripe over the top, a small peak ---------- */
export function helmet(k, P, { x = 0, y = 0, z = 0, yaw = 0, pitch = 0 } = {}, color = NAVY, stripe = IVORY, room = 4.4, N = 32) { const W = turned(WORLD, [-pitch / D2R, yaw / D2R, 0]), b = bones(P); helmetAt(k, at([x, y, z], W, ...b.head), b.N.map((v) => at([0, 0, 0], W, ...v)), color, stripe, 1, N, room); }
/** A helmet by itself: o its middle, F which way it looks, size (1: on a head), N how round, L how far off the head (4.4, or 7 over long hair with a fringe). */
export function helmetAt(k, o, F, color = NAVY, stripe = IVORY, size = 1, N = 32, L = 4.4) {
    const q = kit(), edge = (p) => { const a = Math.abs(p) / D2R; return (61 + 63 * smooth((a - 50) / 26) - 6 * smooth((a - 120) / 50)) * D2R; }, dir = (p, t) => [Math.sin(t) * Math.sin(p), Math.cos(t), Math.sin(t) * Math.cos(p)], on = (p, t, l) => { const v = headPt(dir(p, t), l); return [v[0], v[1] + 0.4, v[2] - 0.4]; }, M = Math.round(N / 4), proud = G.detail(0) < 0.6 ? 1.3 : 0.5;   // where the shell has fewer sides the stripe stands off it more, or it would sink into it
    for (const [l, c, flip] of [[L, color, null], [L - 1.7, mul(DARK, 0.8), 1]]) q.b.put("smooth", surf(N, flip ? 3 : M, (u, v) => { const p = TAU * (u - 0.5); return on(p, edge(p) * v * (flip ? 0.975 : 1), l); }, c, { flip: flip ? false : null }));
    q.b.put("smooth", tube((t) => { const p = TAU * ((t % 1) - 0.5); return on(p, edge(p), L - 0.8); }, 1.35, mul(stripe, 0.96), { nu: 5, nv: N + 8, loop: true, hint: [0, 1, 0] }));
    q.b.put("smooth", surf(2, M + 6, (u, v) => { const t = mixN(-edge(0) * 0.97, edge(Math.PI) * 0.97, v), s = (u - 0.5) * 8.6, r = headPt(unit([s, 24 * Math.cos(t), -24 * Math.sin(t)]), L + proud); return [r[0], r[1] + 0.4, r[2] - 0.4]; }, stripe, { round: false, flip: null }));
    const peak = (up) => (u, v) => { const a = (u - 0.5) * 1.9, e = on(a, edge(a) - 0.06, L + 0.2), w = 8.5 * v * Math.pow(Math.cos((u - 0.5) * Math.PI), 0.5); return [e[0] * (1 + 0.02 * w), e[1] + up + 0.05 * w, e[2] + w]; }; q.b.put("smooth", surf(10, 2, peak(0.5), mul(color, 0.9), { round: false, flip: true }), surf(10, 2, peak(-0.4), mul(color, 0.5), { round: false, flip: false }));
    for (const s of [1, -1]) q.b.put("metal", ell(on(s * 82 * D2R, 88 * D2R, L + 0.4), [1.4, 1.4, 1.4], BRASS, { nu: 7, nv: 5 })); if (size === 1) q.b.put("cloth", tube((t) => { const a = (t - 0.5) * 2; return on(a * 78 * D2R, (112 + 40 * (1 - a * a)) * D2R, 1.2); }, [1.1, 0.5], mul(DARK, 0.9), { nu: 5, nv: 12, caps: false }));
    set(k, q, o, F.map((v) => mul(v, size)));
}

/* ---------- a tire lying flat ---------- */
export function tire(k, [x, y, z], r, h, c, top = true) { k.b.put("paint", lathe([x, y, z], top ? [[r * 0.94, 0], [r, h * 0.55], [r * 0.9, h], [r * 0.55, h], [r * 0.5, h * 0.35]] : [[r * 0.94, 0], [r, h * 0.5], [r * 0.94, h]], (u, v) => (top && v > 0.95 ? mul(c, 0.25) : mul(c, 0.86 + 0.1 * v)), { nu: 8 })); }
void IRON; void INK; void ring;

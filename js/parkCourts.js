/* ==========================================
   Anchor Board — four of Harbor Park's places (Dec 24 2026, QUEUE 376): sand volleyball, tennis, a baseball diamond and a straight of a track. From the approved mock-ups
   (tools/hub/world-mock/courts/). Shapes only, each on its own map round its own 0, 0 (its middle; baseball: home plate): js/parkMap.js says where it stands, how far it is
   turned, and every size. Every line keeps its sport's real shape at one scale; nets, bases and posts are the students' size. The other two: js/parkPlace.js.
     COURTS: { volley, tennis, baseball, track }   each a list of small steps f(k, uv) that build it into a js/townKit.js kit, so the page can breathe between them
     courtArt(names)                               the picture they need
     steps(), shelter()                            benches and a team shelter, for the soccer field too
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, ground } from "./coastSkin.js?v=10";
import { kit, into, pic, signArt, bench, WHITE, STONE, NAVY, IRON, CEDAR, dice, timber } from "./townKit.js?v=9";
import { paintLine, volley } from "./parkPlace.js?v=18";
import { REAL, SHORT, SCALE, BODY, BODY_FT, VOLLEY, TENNIS, DIAMOND, TRACK, placeOf } from "./parkMap.js?v=16";
const { rgb, mul, turned, WORLD, TAU, D2R } = G;
const LINE = rgb("#F6F4EC"), GOLDC = rgb("#E7A92F"), NV = mul(NAVY, 0.85), GRAY = rgb("#C9D1DA"), CLAY = rgb("#C87A50"), BRICK = rgb("#BE6148"), GRASS = [rgb("#6FA648"), rgb("#558C36")], EDGE = rgb("#5B9040");

export const courtArt = (names) => ({ finish: signArt(names, 700, 116, "FINISH", { size: 0.7, glow: null }) }), plotOf = (id) => placeOf(id).plot;

/* ---------- small makers ---------- */
/** Ground from above, right side up whichever way it is measured. */
const floor = (k, kind, nu, nv, fn, col) => { const a = fn(0.5, 0.5), b = fn(0.5 + 1e-3, 0.5), c = fn(0.5, 0.5 + 1e-3), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); k.b.put(kind, ground(nu, nv, fn, col, { round: false, flip: up < 0 })); };
const slab = (k, kind, [x0, z0, x1, z1], y, col, step = 150) => floor(k, kind, Math.ceil((x1 - x0) / step), Math.ceil((z1 - z0) / step), (u, v) => [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v], col);
function edging(k, [x0, z0, x1, z1], c = mul(STONE, 0.96), kind = "stone", long = 62) {
    const f = flat(), r = dice(5), run = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / long)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, h = L / n / 2 - 0.4; f.beam([ax + (bx - ax) * a, -4.5, az + (bz - az) * a], WORLD, bx !== ax ? [h, 7.4, 9] : [9, 7.4, h], mul(c, 0.9 + 0.2 * r()), 1); } };
    run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x0, z0, x0, z1); run(x1, z0, x1, z1); k.b.put(kind, f);
}
/** A net from [x0, z0] to [x1, z1]: top(t) and low(t) its edges, cells about gap wide, tapes w wide. */
function net(k, a, b, top, low, { gap = 12, tape = 3.2, c = rgb("#22304E"), both = true } = {}) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], n = Math.round(L / gap), rope = (p, q) => k.b.put("rope", tube([p, q], 0.55, c, { nu: 4, nv: 1, caps: false })); for (let i = 0; i <= n; i++) rope(at(i / n, low(i / n)), at(i / n, top(i / n)));
    const m = Math.max(2, Math.round((top(0.5) - low(0.5)) / gap)), N = 12; for (let j = 1; j < m; j++) for (let i = 0; i < N; i++) { const y = (t) => low(t) + ((top(t) - low(t)) * j) / m; rope(at(i / N, y(i / N)), at((i + 1) / N, y((i + 1) / N))); }
    const F = turned(WORLD, [0, -Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R, 0]), band = (y, h, col) => { for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, p = at(i / N, y(i / N)), q = at((i + 1) / N, y((i + 1) / N)), tilt = Math.atan2(q[1] - p[1], L / N) / D2R, f = flat(); f.beam(at(t, (p[1] + q[1]) / 2 - h / 2), turned(F, [0, 0, tilt]), [L / N / 2 + 0.3, h / 2, 1.1], col, 0.3); k.b.put("cloth", f); } };
    band(top, tape * 2, LINE); if (both) band((t) => low(t) + tape * 1.6, tape * 1.6, LINE);
}
/** Benches in steps facing +z, w long. */
export function steps(k, x, z, yaw, w, rows = 3) {
    const q = kit(), wood = flat(), paint = flat(), iron = flat(); for (let i = 0; i < rows; i++) { const y = 20 + i * 19, zz = -i * 31; for (const e of [-6.6, 0, 6.6]) wood.beam([0, y, zz + e], WORLD, [w / 2, 1.5, 3], mul(CEDAR, 0.92 + 0.05 * ((i + (e > 0)) % 3)), 0.5); wood.beam([0, y + 0.5, zz - 16], WORLD, [w / 2, 1.2, 9], mul(CEDAR, 0.7), 0.4, { low: false }); paint.beam([0, y - 9, zz - 8], WORLD, [w / 2, 7.4, 0.8], i % 2 ? NV : mul(GOLDC, 0.92), 0.4); }
    const n = Math.round(w / 110); for (let j = 0; j <= n; j++) { const a = -w / 2 + 6 + ((w - 12) * j) / n; for (let i = 0; i < rows; i++) iron.beam([a, (18 + i * 19) / 2, -i * 31], WORLD, [2, (18 + i * 19) / 2, 2], IRON, 0.3); } q.b.put("wood", wood); q.b.put("paint", paint); q.b.put("metal", iron); into(k, q, [x, 0, z], yaw);
}
/** A team shelter: three walls, a roof and a bench, open toward +z. */
export function shelter(k, x, z, yaw, w = 170) {
    const q = kit(), f = flat(), wd = flat(); for (const s of [1, -1]) { f.beam([s * (w / 2 - 4), 48, -20], WORLD, [3, 48, 3], WHITE, 0.6); f.beam([s * (w / 2 - 4), 44, 16], WORLD, [3, 44, 3], WHITE, 0.6); f.beam([s * (w / 2 - 2), 44, -2], WORLD, [1.4, 34, 18], mul(NAVY, 0.9), 0.5); } f.beam([0, 44, -21], WORLD, [w / 2 - 4, 36, 1.4], mul(NAVY, 0.9), 0.5); f.beam([0, 98, 0], turned(WORLD, [7, 0, 0]), [w / 2 + 8, 2.6, 34], NV, 1); f.beam([0, 93.6, 33], WORLD, [w / 2 + 8, 3.6, 1.6], GOLDC, 0.5);
    for (const e of [-13, -6, 1]) wd.beam([0, 21, e], WORLD, [w / 2 - 10, 1.4, 3], CEDAR, 0.5); for (const s of [-1, 0, 1]) f.beam([s * (w / 2 - 20), 10, -6], WORLD, [2, 10, 9], IRON, 0.4); q.b.put("paint", f); q.b.put("wood", wd); into(k, q, [x, 0, z], yaw);
}
/** Wire mesh on posts from a to b, tall h, with a painted lower half. */
function screen(k, a, b, h, { low = 0.42, c = NV, posts = 2, back = false } = {}) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], W = rgb("#DDE2E8"), F = turned(WORLD, [0, -Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R, 0]);
    for (let i = back ? 1 : 0; i <= posts; i++) k.b.put("metal", tube([at(i / posts, -8), at(i / posts, h + 3)], 3, W, { nu: 10, nv: 2 }), ell(at(i / posts, h + 4), [4.2, 4.2, 4.2], GOLDC, { nu: 10, nv: 7 })); for (const y of [h, h * low + 2]) k.b.put("metal", tube([at(0, y), at(1, y)], 1.8, W, { nu: 8, nv: 2 }));
    const f = flat(); f.beam(at(0.5, (h * low + 6) / 2), F, [L / 2, (h * low - 6) / 2, 1.2], c, 0.4); f.beam(at(0.5, h * low), F, [L / 2, 2.2, 1.8], GOLDC, 0.3); k.b.put("paint", f);
    const g = 15, y0 = h * low, H = h - y0, wire = (p, q) => k.b.put("rope", tube([p, q], 0.5, rgb("#AEB7C2"), { nu: 4, nv: 1, caps: false })); for (let s = -H; s < L; s += g) for (const d of [1, -1]) { const t0 = Math.max(0, s), t1 = Math.min(L, s + H); if (t1 <= t0) continue; const y = (u) => (d > 0 ? y0 + (u - s) : h - (u - s)); wire(at(t0 / L, y(t0)), at(t1 / L, y(t1))); }
}
/** Numbers painted on the ground, in strokes. up: which way their tops point (degrees from north, turning east). */
const GLYPH = { 0: [[0, 0, 1, 0, 1, 2, 0, 2, 0, 0]], 1: [[0.5, 0, 0.5, 2, 0.15, 1.6]], 2: [[0, 2, 1, 2, 1, 1, 0, 1, 0, 0, 1, 0]], 3: [[0, 2, 1, 2, 1, 0, 0, 0], [0.2, 1, 1, 1]], 4: [[0, 2, 0, 1, 1, 1], [1, 2, 1, 0]], 5: [[1, 2, 0, 2, 0, 1, 1, 1, 1, 0, 0, 0]] };
function digits(f, text, x, z, h, up = 0, c = LINE, y = 2.9) { const s = h / 2, r = up * D2R, X = [Math.cos(r), Math.sin(r)], Y = [Math.sin(r), -Math.cos(r)], n = String(text).length; [...String(text)].forEach((ch, i) => { const o = (i - n / 2) * s * 1.5 + s * 0.25; for (const p of GLYPH[ch]) for (let j = 0; j + 3 < p.length; j += 2) { const P = (a, b) => [x + X[0] * (o + a * s) + Y[0] * (b * s - s), z + X[1] * (o + a * s) + Y[1] * (b * s - s)], a = P(p[j], p[j + 1]), b = P(p[j + 2], p[j + 3]); paintLine(f, a[0], a[1], b[0], b[1], h * 0.15, y, c); } }); }

/* ---------- balls and the things students hold (life.js uses these too) ---------- */
const volleyBall = (k, x, y, z, r = 12) => k.b.put("smooth", ...volley([x, y, z], r));
const tennisBall = (k, x, y, z, r = 5) => k.b.put("smooth", ell([x, y, z], [r, r, r], rgb("#D8E84A"), { nu: 16, nv: 12 }), ring([x, y, z], turned(WORLD, [40, 20, 30]), r * 0.99, r * 0.07, LINE, { nu: 4, nv: 20 }));
function bat(k, p, d, c = NV) { const F = G.frameOf(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); k.b.put("smooth", lathe(p, [[0, -6], [2.6, -6], [2.6, -4.4], [1.5, -3.6], [1.5, 14], [3.6, 34], [4.1, 52], [3.6, 57], [0, 58.4]], (u, v) => (v < 0.45 ? rgb("#20293B") : c), { nu: 16, F })); }


/* ===== sand volleyball: an 8 by 16 meter court on the beach, sleepers round it, ropes for lines ===== */
const VOLLEY_STEPS = [
    (k) => { const P0 = plotOf("volley"), [x0, z0, x1, z1] = P0, rnd = dice(12), feet = Array.from({ length: 90 }, () => [x0 + (x1 - x0) * rnd(), z0 + (z1 - z0) * rnd(), 9 + 9 * rnd()]);
        floor(k, "sand", 34, 56, (u, v) => { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; let y = 1 + 0.7 * Math.sin(x * 0.05 + 2 * Math.sin(z * 0.021)) * Math.sin(z * 0.043) + 0.35 * Math.sin(x * 0.19 + z * 0.05); for (const [a, b, r] of feet) { const d = Math.hypot(x - a, z - b); if (d < r) y -= 1.1 * (1 - (d / r) ** 2); } return [x, y, z]; }, rgb("#E2C48E")); edging(k, P0, mul(CEDAR, 0.92), "wood", 130); },
    (k) => { const V = VOLLEY, R = REAL.volley, s = SCALE.volley, l = flat(), L = (p, q, r, t) => paintLine(l, p, q, r, t, 6, 3.4, NV); for (const e of [1, -1]) { L(-V.hw, e * V.hl, V.hw, e * V.hl); L(e * V.hw, -V.hl, e * V.hw, V.hl); for (const d of [1, -1]) k.b.put("paint", lathe([e * V.hw, 0, d * V.hl], [[7, 0], [7, 5], [4, 7.4], [0, 8]], GOLDC, { nu: 10 })); } k.b.put("cloth", l);   // flat ribbon, pegged at the corners. No line under the net: beach volleyball has none
        const top = R.netTop * BODY, low = top - R.netTall * BODY, hw = (R.net / 2) * s, px = V.post; net(k, [-hw, 0], [hw, 0], () => top, () => low, { gap: 15, tape: 4 });
        for (const e of [1, -1]) { const X = e * px; k.b.put("cloth", tube([[X, 0, 0], [X, 104, 0]], 9.5, NV, { nu: 14, nv: 1 }), tube([[X, 78, 0], [X, 86, 0]], 9.9, GOLDC, { nu: 14, nv: 1 })); k.b.put("metal", tube([[X, 0, 0], [X, top + 8, 0]], 4.6, GRAY, { nu: 10, nv: 1 }), ell([X, top + 9, 0], [6, 6, 6], GOLDC, { nu: 10, nv: 7 })); for (const y of [top - 3, low + 5]) k.b.put("rope", tube([[X, y, 0], [e * hw, y, 0]], 0.9, LINE, { nu: 4, nv: 1 })); for (let i = 0; i < 6; i++) k.b.put("paint", tube([[e * V.hw, low + i * 18, 2.4], [e * V.hw, low + (i + 1) * 18, 2.4]], 1.3, i % 2 ? LINE : GOLDC, { nu: 6, nv: 1 })); }
        const q = kit(), f = flat(), w = flat(); for (const e of [1, -1]) for (const d of [1, -1]) timber(f, [e * 21, 0, d * 21], [e * 13, 96, d * 13], 2.6, 2.6, WHITE, 0.5); w.beam([0, 97, 0], WORLD, [17, 2, 17], CEDAR, 0.6); w.beam([0, 122, 16], turned(WORLD, [8, 0, 0]), [16, 9, 1.6], CEDAR, 0.6); for (const e of [1, -1]) f.beam([e * 15, 112, 15], WORLD, [1.8, 16, 1.8], WHITE, 0.4); for (let i = 1; i < 5; i++) w.beam([0, i * 19, -21 + i * 1.7], WORLD, [18 - i, 1.6, 3], CEDAR, 0.4); q.b.put("paint", f); q.b.put("wood", w); into(k, q, [px + 34, 0, 0], 90); },   // the high chair, on the sea side
    (k) => {   // shade and chairs at the far end
        const shade = (x, z, A, B) => { k.b.put("paint", tube([[x, 0, z], [x + 6, 132, z - 4]], 2.4, WHITE, { nu: 8, nv: 1 })); const c = [x + 6, 134, z - 4], f = flat(), P = (a, r, y) => [c[0] + Math.sin(a) * r, c[1] + y, c[2] + Math.cos(a) * r], N = 12; for (let i = 0; i < N; i++) { const p = (i * TAU) / N, q = ((i + 1) * TAU) / N, col = (i >> 1) % 2 ? A : B, up = [Math.sin((p + q) / 2), 1.6, Math.cos((p + q) / 2)]; f.quad(P(p, 34, -7), P(q, 34, -7), c, c, col, { out: up }).quad(P(p, 66, -27), P(q, 66, -27), P(q, 34, -7), P(p, 34, -7), col, { out: up }).quad(P(p, 66, -34), P(q, 66, -34), P(q, 66, -27), P(p, 66, -27), mul(col, 0.92), { out: [up[0], 0, up[2]] }).quad(P(p, 65.6, -27.6), P(q, 65.6, -27.6), P(q, 34, -8), P(p, 34, -8), mul(col, 0.6), { out: mul(up, -1) }).quad(P(p, 34, -8), P(q, 34, -8), [c[0], c[1] - 1, c[2]], [c[0], c[1] - 1, c[2]], mul(col, 0.6), { out: mul(up, -1) }); } k.b.put("cloth", f); k.b.put("metal", ell([c[0], c[1] + 4, c[2]], [4.4, 5, 4.4], GOLDC, { nu: 8, nv: 6 })); },
            chair = (x, z, yaw, c) => { const q = kit(), w = flat(), f = flat(); for (const e of [1, -1]) { timber(w, [e * 17, 2, 24], [e * 17, 50, -28], 1.8, 1.8, CEDAR, 0.4); timber(w, [e * 14, 2, -20], [e * 14, 25, 18], 1.8, 1.8, CEDAR, 0.4); } for (const [y, z2] of [[50, -28], [20, 14]]) w.beam([0, y, z2], WORLD, [18, 1.8, 1.8], CEDAR, 0.4); const H = 5, at = (t) => [50 - 40 * t + 9 * t * t, -28 + 48 * t]; for (let i = 0; i < H; i++) { const [y0, a0] = at(i / H), [y1, a1] = at((i + 1) / H); for (const s of [1, -1]) f.quad([-15, y0, a0], [15, y0, a0], [15, y1, a1], [-15, y1, a1], i % 2 ? LINE : c, { out: [0, s, s * 0.5] }); } q.b.put("wood", w); q.b.put("cloth", f); into(k, q, [x, 1, z], yaw); };
        const [, z0] = plotOf("volley"), f0 = z0 - 48; shade(-162, f0, NV, LINE); chair(-198, f0 + 10, 14, NV); chair(-128, f0 + 6, -10, NV); shade(162, f0 - 4, GOLDC, LINE); chair(128, f0 + 8, 8, GOLDC); chair(196, f0 + 6, -14, GOLDC);
    },
    (k) => {   // a rack of balls, a bench (Thread the Serve leaves this step out: they would stand in front of the serve)
        const x = -246, z = plotOf("volley")[3] - 290, f = flat(); for (const y of [14, 40]) for (const e of [-8, 8]) f.beam([x + e, y, z], WORLD, [1.3, 1.3, 44], mul(IRON, 1.4), 0.3); for (const e of [-44, 44]) for (const d of [-9, 9]) f.beam([x + d, 26, z + e], WORLD, [1.6, 26, 1.6], mul(IRON, 1.4), 0.3); k.b.put("metal", f); for (const y of [14, 40]) for (let i = 0; i < 3; i++) volleyBall(k, x, y + 10, z - 28 + i * 28, 11.5); bench(k, -250, -190, 90, 90);
    },
];

/* ===== tennis: clay, the doubles court with the singles lines ===== */
const TENNIS_STEPS = [
    (k) => { const C = TENNIS, P0 = plotOf("tennis"), l = flat(); slab(k, "paint", P0, 1, mul(CLAY, 0.7)); slab(k, "paint", [-C.hw - 34, -C.hl - 30, C.hw + 34, C.hl + 30], 1.7, CLAY); edging(k, P0, mul(STONE, 1.02)); const L = (a, b, c, d, w = 4.6) => paintLine(l, a, b, c, d, w, 2.7); for (const e of [1, -1]) { L(-C.hw, e * C.hl, C.hw, e * C.hl, 6); L(e * C.hw, -C.hl, e * C.hw, C.hl); L(e * C.hs, -C.hl, e * C.hs, C.hl); L(-C.hs, e * C.sv, C.hs, e * C.sv); L(0, e * C.hl, 0, e * (C.hl - 10)); } L(0, -C.sv, 0, C.sv); k.b.put("paint", l); },
    (k, _, open) => { const R = REAL.tennis, px = TENNIS.post, hi = R.netEnd * BODY_FT, mid = R.netMid * BODY_FT, top = (t) => mid + (hi - mid) * Math.abs(2 * t - 1) ** 1.6; net(k, [-px, 0], [px, 0], top, () => 4, { gap: 13, tape: 3.4, both: false }); { const f = flat(); f.beam([0, mid / 2, 0], WORLD, [2.6, mid / 2 + 1, 1.6], LINE, 0.3); k.b.put("cloth", f); }   // lower in the middle, held down by a strap
        for (const e of [1, -1]) k.b.put("paint", tube([[e * px, 0, 0], [e * px, hi + 4, 0]], 4.6, NV, { nu: 12, nv: 1 }), ell([e * px, hi + 5, 0], [5.6, 5, 5.6], GOLDC, { nu: 10, nv: 7 }));
        const [x0, z0, x1, z1] = plotOf("tennis"); screen(k, [x0 + 14, z0 + 12], [x1 - 14, z0 + 12], 118, { posts: 6 }); for (const x of [x0 + 14, x1 - 14]) screen(k, [x, z0 + 12], [x, z0 + 122], 118, { posts: 1, back: true }); if (open) return; screen(k, [x0 + 14, z1 - 12], [x1 - 14 - TENNIS.gap, z1 - 12], 62, { posts: 4, low: 0.94 }); screen(k, [x0 + 14, z1 - 12], [x0 + 14, z1 - 122], 62, { posts: 1, back: true, low: 0.94 }); },
    (k, _, open) => {   // the umpire's chair, benches, a hopper of balls
        const px = TENNIS.post, q = kit(), g = flat(), w = flat(); for (const e of [1, -1]) for (const d of [1, -1]) timber(g, [e * 20, 0, d * 20], [e * 12, 72, d * 12], 2.4, 2.4, WHITE, 0.5); w.beam([0, 73, 0], WORLD, [16, 2, 16], CEDAR, 0.6); g.beam([0, 98, 15], turned(WORLD, [8, 0, 0]), [15, 15, 1.4], NV, 0.6); for (let i = 1; i < 4; i++) w.beam([0, i * 18, -20 + i * 1.8], WORLD, [17 - i, 1.6, 3], CEDAR, 0.4); q.b.put("paint", g); q.b.put("wood", w); into(k, q, [px + 26, 1, 0], 90); for (const z of [-130, 130]) bench(k, px + 28, z, -90, 90);
        const x = px + 22, z = 218, f = flat(); for (const a of [1, -1]) for (const b of [1, -1]) f.beam([x + a * 13, 20, z + b * 13], WORLD, [1.1, 20, 1.1], IRON, 0.2); for (const y of [22, 40]) for (const a of [1, -1]) { f.beam([x, y, z + a * 13], WORLD, [14, 1, 1], IRON, 0.2); f.beam([x + a * 13, y, z], WORLD, [1, 1, 14], IRON, 0.2); } f.beam([x, 21, z], WORLD, [13, 0.8, 13], IRON, 0.2); k.b.put("metal", f); const r = dice(4); for (let i = 0; i < 22; i++) tennisBall(k, x + (r() - 0.5) * 20, 29 + (i / 22) * 11, z + (r() - 0.5) * 20, 5.2); for (const [a, b] of [[-217, -180], [-185, -260], ...(open ? [] : [[125, 260]])]) tennisBall(k, a, 7, b, 4.8);
    },
];

/* ===== baseball: a grass infield inside the base paths, a raised mound, a short outfield. Home plate at 0, 0, first base toward -z, third toward -x ===== */
const DIRT = rgb("#C99866"), S3 = SCALE.baseball, on = (x, y) => [-x * S3, -y * S3], diag = (ft) => on(ft * Math.SQRT1_2, ft * Math.SQRT1_2), BASES = [[0, 90], [90, 90], [90, 0]];
/** Rings of ground round c, out to far(direction). from: where the first ring starts, as a share of the way. */
const round = (k, c, y, nv, far, col, kind = "sand", nu = 96, from = 0.004) => floor(k, kind, nu, nv, (u, v) => { const a = u * TAU, dx = Math.sin(a), dz = Math.cos(a), r = far(dx, dz) * (from + (1 - from) * v); return [c[0] + dx * r, typeof y === "function" ? y(r) : y, c[1] + dz * r]; }, col);
const BASEBALL_STEPS = [
    (k) => { const B = DIAMOND, P0 = plotOf("baseball"), n = 10, dr = B.fence / n; slab(k, "turf", P0, 1, EDGE, 150); edging(k, P0); for (let i = 0; i < n; i++) floor(k, "turf", 20, 1, (u, v) => { const a = (u * Math.PI) / 2, r = (i + v) * dr; return [-Math.sin(a) * r, 1.6, -Math.cos(a) * r]; }, GRASS[i % 2]); },   // the outfield, mowed in rings round home
    (k) => {   // the dirt: everything within the arc round the pitcher's plate, to 3 feet past the foul lines, and a circle at home. The infield grass: a square 3 feet inside the base lines, rounded out at home and at each base
        const B = DIAMOND, R = REAL.baseball, pp = diag(R.pitch), lim = R.grass * S3; round(k, pp, 2.2, 3, (dx, dz) => Math.min(B.arc, dx > 0 ? (lim - pp[0]) / dx : 1e9, dz > 0 ? (lim - pp[1]) / dz : 1e9), DIRT, "sand", 144); round(k, [0, 0], 2.3, 2, () => B.plate, DIRT, "sand", 48);
        const mid = on(45, 45), cut = [[[0, 0], B.plate], ...BASES.map((b) => [on(...b), B.round])], edge = (dx, dz) => { let r = ((45 - R.grass) * S3) / Math.max(Math.abs(dx), Math.abs(dz)); for (const [c, q] of cut) { const ox = mid[0] - c[0], oz = mid[1] - c[1], b = dx * ox + dz * oz, h = b * b - (ox * ox + oz * oz - q * q); if (h > 0 && b < 0) r = Math.min(r, -b - Math.sqrt(h)); } return r; }; for (let i = 0; i < 4; i++) round(k, mid, 2.55, 1, (dx, dz) => (edge(dx, dz) * (i + 1)) / 4, GRASS[(i + 1) % 2], "turf", 160, i ? i / (i + 1) : 0.004);
        const f0 = 1.8, flatTop = 16; round(k, diag(R.moundAt), (r) => { const t = Math.min(1, Math.max(0, (r - flatTop) / (B.mound - flatTop))); return f0 + (B.top - f0) * (1 - t * t * (3 - 2 * t)); }, 8, () => B.mound, mul(DIRT, 1.16), "sand", 32); const f = flat(); f.beam([pp[0], B.top + 0.4, pp[1]], turned(WORLD, [0, 45, 0]), [BODY_FT * 0.7, 1.2, BODY_FT * 0.175], LINE, 0.4); k.b.put("paint", f);   // the mound: 18 feet across, its middle 59 feet from home, with the pitcher's plate
    },
    (k) => {   // foul lines to the fence, the bases, home plate, the batter's boxes (their 4 by 6 shape at twice the field's scale, so a batter fits)
        const B = DIAMOND, R = REAL.baseball, l = flat(); paintLine(l, 0, -52, 0, -B.fence, 5, 2.9); paintLine(l, -52, 0, -B.fence, 0, 5, 2.9); for (const [a, b] of BASES) { const [x, z] = on(a, b), f = flat(), h = (1.25 * BODY_FT) / 2; f.beam([a && b ? x : a ? x + h : x - h, 4.4, a && b ? z : b ? z + h : z - h], WORLD, [h, 2.6, h], LINE, 1.2); k.b.put("cloth", f); }
        const u = [-Math.SQRT1_2, -Math.SQRT1_2], v = [Math.SQRT1_2, -Math.SQRT1_2], P = (a, b) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b], w = ((17 / 12) * BODY_FT) / 2, f = flat(), Q = (a, b) => { const p = P(a, b); return [p[0], 3.2, p[1]]; }; f.quad(Q(w * 2, -w), Q(w * 2, w), Q(w, w), Q(w, -w), LINE, { out: [0, 1, 0] }).quad(Q(w, -w), Q(w, w), Q(0, 0), Q(0, 0), LINE, { out: [0, 1, 0] });
        const bw = R.box[0] * S3 * 2, bl = R.box[1] * S3 * 2; for (const e of [1, -1]) { const i = e * (w + 7), o = e * (w + 7 + bw), c = [w + bl / 2, w - bl / 2], q = [[c[0], i], [c[0], o], [c[1], o], [c[1], i]].map((t) => P(...t)); q.forEach((p, j) => { const t = q[(j + 1) % 4]; paintLine(l, p[0], p[1], t[0], t[1], 3.6, 2.9); }); } k.b.put("paint", f, l);
    },
    (k, _, open) => { shelter(k, 58, -430, -90); shelter(k, -290, 74, 180); if (open) return; screen(k, [80, 16], [16, 84], 124, { posts: 2, low: 0.32 }); screen(k, [80, 16], [80, -110], 124, { posts: 2, low: 0.32, back: true }); screen(k, [16, 84], [-110, 84], 124, { posts: 2, low: 0.32, back: true }); },
    (k) => {   // the fence with its foul poles, benches beyond it, bats by the dugout
        const f = flat(), N = 18, r = DIAMOND.fence + 6; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * (Math.PI / 2), w = (r * Math.PI) / 4 / N, F = turned(WORLD, [0, a / D2R, 0]), o = [-Math.sin(a) * r, 0, -Math.cos(a) * r]; f.beam([o[0], 18, o[2]], F, [w - 0.6, 19, 2.4], i % 6 === 3 ? mul(GOLDC, 0.96) : NV, 0.8); f.beam([o[0], 38.6, o[2]], F, [w + 0.6, 2.2, 3.4], i % 6 === 3 ? NV : GOLDC, 0.6); } for (const [x, z] of [[0, -r], [-r, 0]]) k.b.put("paint", tube([[x, 0, z], [x, 190, z]], 3.4, GOLDC, { nu: 10, nv: 1 })); k.b.put("paint", f);
        const at = (deg, q) => [-Math.sin(deg * D2R) * q, -Math.cos(deg * D2R) * q], p = at(45, DIAMOND.fence + 78); steps(k, p[0], p[1], 45, 260, 3); const g = flat(), x = -450, z = 92; for (let i = 0; i < 4; i++) bat(k, [x + i * 13 + 5, 7, z - 4], G.unit([0.02, 1, 0.12]), i % 2 ? GOLDC : NV); g.beam([x + 24, 34, z + 2], WORLD, [34, 1.6, 1.6], WHITE, 0.4); for (const e of [-10, 58]) g.beam([x + e, 17, z + 2], WORLD, [1.8, 17, 1.8], WHITE, 0.4); k.b.put("paint", g);
    },
];

/* ===== the track: a 25 meter piece of a straight, four lanes, running east to the lookout ===== */
const onTrack = (m, lane) => [TRACK.x0 + m * SCALE.track, TRACK.z0 + (SHORT.lanes - lane + 0.5) * TRACK.lane];
const TRACK_STEPS = [
    (k) => {
        const C = TRACK, P0 = plotOf("track"), [x0, , x1] = P0, n = SHORT.lanes, l = flat(), z2 = C.z0 + n * C.lane; slab(k, "paint", P0, 1, mul(BRICK, 0.6), 150); slab(k, "paint", [x0 + 9, C.z0, x1 - 9, z2], 1.6, BRICK, 150); edging(k, P0, mul(STONE, 1.02)); for (let i = 0; i <= n; i++) paintLine(l, x0 + 12, C.z0 + i * C.lane, x1 - 12, C.z0 + i * C.lane, 3.6, 2.4); const S0 = onTrack(0, 1)[0], S1 = onTrack(SHORT.run, 1)[0]; paintLine(l, S0, C.z0, S0, z2, 7, 2.5); paintLine(l, S1, C.z0, S1, z2, 9, 2.5);
        for (let m = 5; m < SHORT.run; m += 5) { const x = onTrack(m, 1)[0]; for (let i = 1; i <= n; i++) { const q = onTrack(m, i)[1]; paintLine(l, x, q - C.lane / 2, x, q - C.lane / 2 + 13, 4, 2.5, GOLDC); paintLine(l, x, q + C.lane / 2, x, q + C.lane / 2 - 13, 4, 2.5, GOLDC); } digits(l, m, x - 34, onTrack(m, 1)[1], 34, 0, GOLDC); } for (let i = 1; i <= n; i++) digits(l, i, S0 + 34, onTrack(0, i)[1], 34, 90); k.b.put("paint", l);
    },
    (k, U) => {   // starting blocks, and a finish banner between two poles
        const C = TRACK, n = SHORT.lanes, z2 = C.z0 + n * C.lane, S1 = onTrack(SHORT.run, 1)[0]; for (let i = 1; i <= n; i++) { const [x, z] = onTrack(-0.75, i), f = flat(); f.beam([x, 4.4, z], WORLD, [18, 1.6, 2.2], mul(IRON, 1.5), 0.4); for (const [a, e] of [[6, 8], [-8, -8]]) f.beam([x + a, 9, z + e], turned(WORLD, [0, 0, 38]), [1.6, 7, 5.4], GOLDC, 0.5); k.b.put("metal", f); }
        const m = kit(), f = flat(), w = z2 - C.z0 + 8; for (const e of [1, -1]) { f.beam([(e * w) / 2, 92, 0], WORLD, [4.6, 98, 4.6], WHITE, 0.8); m.b.put("metal", ell([(e * w) / 2, 196, 0], [7, 7, 7], GOLDC, { nu: 10, nv: 7 })); } f.beam([0, 170, 0], WORLD, [w / 2 - 4, 19, 2.4], NV, 0.8); for (const y of [150, 190]) f.beam([0, y, 0], WORLD, [w / 2 - 4, 2, 3.2], GOLDC, 0.4); m.b.put("paint", f); for (const e of [1, -1]) pic(m.faces, U.finish, [-e * (w / 2 - 5), 152, e * 3], [e * (w / 2 - 5), 152, e * 3], [e * (w / 2 - 5), 188, e * 3], [-e * (w / 2 - 5), 188, e * 3], [0, 0, e]); into(k, m, [S1, 0, (C.z0 + z2) / 2], -90); bench(k, 690, 160, 180, 70);
    },
];
/** A step is (kit, pictures, open). open: a park game is looking in from the near side, so what would stand in the way (tennis: the low screen at the way in and a loose ball; baseball: the screen behind home plate) is left out. */
export const COURTS = { volley: VOLLEY_STEPS, tennis: TENNIS_STEPS, baseball: BASEBALL_STEPS, track: TRACK_STEPS };

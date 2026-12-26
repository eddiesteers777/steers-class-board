/* ==========================================
   Anchor Board — the looks of what stands beside the roads of kart country (Dec 26 2026, QUEUE 395). js/kartRoadside.js says what stands where; here is how each of them is made.
     BUILD { [t]: (kit, item, uv) }     one maker for each kind of thing in kartRoadside's LIST: arrow, bars, hump, leap, banner, arch, lamp, flag, bulbs, rail, fence, way, churns, post, pad. Into a js/townKit.js kit
     art(names, texts) -> uv            their pictures, on the shared sheet
     LAMPS_UP { pine, kettle }, ARCH    how high the start lamps hang over the road; how far from its edge an arch stands
     makeMoving(T, S, { world, rank })  the light running over the boost pads: one draw
   There are some 400 of these things, so each is a few flat boards (js/fairSkin.js flat(), which knows its own simpler versions) and as few round shapes as it can do with.
   Local places: a sign is made facing +z with its foot at 0; what stands over a road is made with +z the way they drive and +x to the driver's left.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat } from "./fairSkin.js?v=6";
import { tube, lathe } from "./coastSkin.js?v=9";
import { kit, into, pic, sag, FT, IRON, BRASS, WARM, CREAM, POST, CEDAR, ROPE } from "./townKit.js?v=8";
import { ROADS, PADS, PAD } from "./kartMap.js?v=1";
const { rgb, mul, turned, WORLD, D2R, TAU, mixN } = G;
const NAVY = rgb("#1C3C7C"), DEEP = rgb("#0F2450"), GOLD = rgb("#EFAA2B"), IVORY = rgb("#F0E7D2"), RED = rgb("#C6402C"), LOG = rgb("#8A6240"), DARK = rgb("#5D4430"), BASALT = rgb("#7E766F"), COPPER = rgb("#74402C"), SILVER = rgb("#A39A8C"), LOOKS = { navy: [NAVY, BRASS, mul(POST, 1.05)], wood: [mul(LOG, 0.9), LOG, DARK], red: [mul(RED, 0.85), IVORY, mul(POST, 0.9)] };
/** From the road's edge to the middle of an arch's feet. */
export const ARCH = { pine: 215, kettle: 160 };
/** ... and a banner's masts. */
export const MAST = 235;
export const LAMPS_UP = { pine: 312, kettle: 304 };
/** Made round 0, then stood in its place. */
const stand = (k, q, make, yaw = q.yaw) => { const m = kit(), f = flat(), w = flat(), i = flat(); make(m, f, w, i); m.b.put("paint", f); m.b.put("wood", w); m.b.put("metal", i); m.b.by.solid = m.b.by.solid.filter((g) => g.i.length); into(k, m, [q.x, q.y, q.z], yaw / D2R); };
/** A small light: eight sides. */
function bulb(k, [x, y, z], r, c = WARM, tall = 1.25) { const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], p = new Float32Array(18), n = new Float32Array(18), col = new Float32Array(18); V.forEach((v, i) => { p[i * 3] = x + v[0] * r; p[i * 3 + 1] = y + v[1] * r * tall; p[i * 3 + 2] = z + v[2] * r; n.set(v, i * 3); col.set(c, i * 3); }); k.b.put("lamp", { p, n, c: col, t: new Float32Array(12), i: new Uint32Array([0, 1, 2, 1, 3, 2, 3, 4, 2, 4, 0, 2, 1, 0, 5, 3, 1, 5, 4, 3, 5, 0, 4, 5]) }); }
/** Bulbs on a wire from a to c. */
function bulbs(k, a, c, d, gap = 54) { const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(2, Math.round(L / gap)), at = sag(a, c, d); k.b.put("metal", tube(at, 0.7, IRON, { nu: 3, nv: Math.max(5, n >> 1), caps: false })); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); bulb(k, [p[0], p[1] - 4, p[2]], 3.6, i % 2 ? WARM : CREAM); } }
/** Pennants on a rope from a to c. */
const FLAGS = ["#E3A32B", "#F4F1EA", "#E2584C", "#5FA4DC", "#F4F1EA", "#3DB277"].map(rgb);
function pennants(k, a, c, d, gap = 58, only = null) { const L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.round(L / gap), at = sag(a, c, d), f = flat(), out = [-(c[2] - a[2]) / L, 0, (c[0] - a[0]) / L]; k.b.put("rope", tube(at, 1, ROPE, { nu: 3, nv: Math.max(5, n >> 1), caps: false })); for (let i = 0; i < n; i++) { const p = at((i + 0.18) / n), q = at((i + 0.82) / n), m = at((i + 0.5) / n), t = [m[0], m[1] - 40, m[2]]; f.quad(p, t, t, q, (only || FLAGS)[i % (only || FLAGS).length], { out }); } const g = f.done(); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const v = i * 4 + j, y = g.p[v * 3 + 1], hi = Math.max(g.p[i * 12 + 1], g.p[i * 12 + 4], g.p[i * 12 + 7], g.p[i * 12 + 10]); g.t[v * 2] = j * 0.2 + i * 0.37; g.t[v * 2 + 1] = (hi - y) / 40; } k.flags.push(g); }
/** A long board between two places on the ground, y0 to y1 above them, th thick: front, back and top. */
function slab(f, A, B, y0, y1, th, col, ends = false) { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, X = [(dz / l) * th / 2, 0, (-dx / l) * th / 2], P = (p, e, y) => [p[0] + X[0] * e, p[1] + y, p[2] + X[2] * e], out = [X[0], 0, X[2]]; for (const e of [1, -1]) f.quad(P(A, e, y0), P(B, e, y0), P(B, e, y1), P(A, e, y1), col, { out: G.mul(out, e), grain: "u" }); f.quad(P(A, 1, y1), P(B, 1, y1), P(B, -1, y1), P(A, -1, y1), mul(col, 1.08), { out: [0, 1, 0], grain: "u" }); if (ends) for (const [p, s] of [[A, -1], [B, 1]]) f.quad(P(p, 1, y0), P(p, -1, y0), P(p, -1, y1), P(p, 1, y1), col, { out: [(dx / l) * s, 0, (dz / l) * s] }); }
/** A picture on a board facing +z (or -z), its middle at x, y. */
const face = (k, uv, x, y, w, h, z, s = 1) => pic(k.faces, uv, [x - s * w, y - h, z], [x + s * w, y - h, z], [x + s * w, y + h, z], [x - s * w, y + h, z], [0, 0, s]), other = (uv) => ({ ...uv, u0: uv.u1, u1: uv.u0 });

/** A lantern on a post, hanging over the road's edge. s: which way the road is, along x. */
function lantern(m, w, i, x, y, z, big = 1) { i.beam([x, y + 17 * big, z], WORLD, [12 * big, 2.4 * big, 12 * big], IRON, 0); i.beam([x, y + 22 * big, z], WORLD, [6 * big, 3 * big, 6 * big], IRON, 0); i.beam([x, y - 15 * big, z], WORLD, [9 * big, 2 * big, 9 * big], IRON, 0); const l = flat(); l.beam([x, y, z], WORLD, [7.5 * big, 14 * big, 7.5 * big], WARM, 0); m.b.put("lamp", l); m.shines.push([x, y, z, 150 * big, mul(WARM, 0.3), 24]); void w; }
/** A tire stack three high, by one turned shape. */
const stack = (k, [x, y, z], c) => { const rows = []; for (let j = 0; j < 3; j++) rows.push([25, j * 23 + 1], [29.5, j * 23 + 11.5], [25, j * 23 + 22]); rows.push([13, 69], [11, 56]); k.b.put("paint", lathe([x, y, z], rows, (u, v) => (v > 0.95 ? mul(c, 0.15) : mul(c, 0.8 + 0.25 * v)), { nu: 9 })); };

export const BUILD = {
    /** A wide board with two arrows on it, on two posts. */
    arrow(k, q, uv) { const [back, frame, post] = LOOKS[q.style]; stand(k, q, (m, f, w) => { for (const s of [1, -1]) w.beam([s * 74, 74, -8], WORLD, [6.5, 130, 6.5], post, 0.8, { low: false }); f.beam([0, 130, 0], WORLD, [112, 71, 3.6], back, 1); for (const s of [1, -1]) f.beam([0, 130 + s * 72, 1], WORLD, [116, 4.5, 6.5], frame, 0.8); for (const s of [1, -1]) f.beam([s * 112, 130, 1], WORLD, [4.5, 68, 6.5], frame, 0.8, { ends: false }); const u = uv["arrow-" + q.style]; face(m, q.left ? other(u) : u, 0, 130, 107, 67, 4.4); }); },
    /** 3, 2, 1 bars: how near the bend is. */
    bars(k, q, uv) { const [back, frame, post] = LOOKS[q.style]; stand(k, q, (m, f, w) => { w.beam([0, 40, -5], WORLD, [5.5, 92, 5.5], post, 0.8, { low: false }); f.beam([0, 104, 0], WORLD, [37, 53, 2.8], back, 0.8); f.beam([0, 159, 0], WORLD, [40, 3.5, 6], frame, 0.6); face(m, uv["bars" + q.n + "-" + q.style], 0, 104, 34, 50, 3.4); }); },
    /** A board on its point, with a hump on it. */
    hump(k, q, uv) { const [, frame, post] = LOOKS[q.style]; stand(k, q, (m, f, w) => { w.beam([0, 50, -7], WORLD, [6, 104, 6], post, 0.8, { low: false }); f.beam([0, 144, 0], turned(WORLD, [0, 0, 45]), [51, 51, 3], frame, 0.8); const r = 66; pic(m.faces, uv.hump, [0, 144 - r, 3.8], [r, 144, 3.8], [0, 144 + r, 3.8], [-r, 144, 3.8], [0, 0, 1]); }); },
    leap(k, q, uv) { stand(k, q, (m, f, w) => { for (const s of [1, -1]) { w.beam([s * 104, 92, -9], WORLD, [8.5, 150, 8.5], mul(POST, 0.9), 1, { low: false }); bulb(m, [s * 104, 250, -9], 8, WARM); } f.beam([0, 158, 0], WORLD, [142, 62, 4], mul(RED, 0.8), 1); for (const s of [1, -1]) f.beam([0, 158 + s * 63, 1], WORLD, [146, 4.6, 7], IVORY, 0.8); face(m, uv.leap, 0, 158, 137, 58, 4.8); m.shines.push([0, 158, 20, 260, mul(BRASS, 0.12)]); }); },
    /** Canvas between two masts, over the road. */
    banner(k, q, uv) {
        const [, , post] = LOOKS[q.style], u = uv[q.id + q.third], W = q.half - 30, X = q.half + MAST, bar = q.style === "wood" ? LOG : q.style === "red" ? RED : NAVY;
        stand(k, { ...q }, (m, f, w, i) => {
            for (const [s, b] of [[1, q.a.y - q.y], [-1, q.b.y - q.y]]) { m.b.put("wood", tube([[s * X, b - 50, 0], [s * X, b + 200, 0], [s * X, 398, 0]], (t) => 11.5 - 4 * t, post, { nu: 7, nv: 2 })); w.beam([s * X, b + 14, 0], WORLD, [19, 22, 19], mul(post, 0.85), 1, { low: false }); i.beam([s * X, 402, 0], WORLD, [9, 4, 9], BRASS, 0.6); bulb(m, [s * X, 414, 0], 9, CREAM, 1); m.shines.push([s * X, 414, 0, 130, mul(WARM, 0.22), 20]); for (const [y0, y1] of [[376, 372], [300, 278]]) i.beam([s * (X + W) / 2, (y0 + y1) / 2, 0], turned(WORLD, [0, 0, (s * Math.atan2(y0 - y1, X - W)) / D2R]), [(X - W) / 2, 1.4, 1.4], ROPE, 0, { ends: false }); }
            f.beam([0, 376, 0], WORLD, [W + 4, 4, 4], bar, 0.5); f.beam([0, 274, 0], WORLD, [W + 4, 4, 4], bar, 0.5); for (const s of [1, -1]) face(m, u, 0, 325, W, 47, s * 1.2, s); pennants(m, [X, 396, 0], [-X, 396, 0], -6, 74, [bar, IVORY, GOLD, IVORY]);
        });
    },
    /** The start of Pine Run: logs. The start of Kettle Climb: stone, iron, and a copper kettle. Under both: four start lamps, and the line on the road. */
    arch(k, q, uv) {
        const X = q.half + ARCH[q.id], up = LAMPS_UP[q.id], r = ROADS[q.id], line = flat(); for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { const w = (2 * q.half) / 14, a = -q.half + i * w, s = -26 + j * 30, c = (i + j) % 2 ? IVORY : q.id === "pine" ? mul(DARK, 0.7) : DEEP; line.quad(r.place(s, a, 6), r.place(s, a + w, 6), r.place(s + 30, a + w, 6), r.place(s + 30, a, 6), c, { out: [0, 1, 0] }); } k.b.put("paint", line);
        stand(k, q, (m, f, w, i) => {
            const log = (a, b, r0, r1, c = LOG, nu = 9) => m.b.put("bark", tube([a, [mixN(a[0], b[0], 0.5), mixN(a[1], b[1], 0.5), mixN(a[2], b[2], 0.5)], b], (t) => mixN(r0, r1, t), c, { nu, nv: 2 }));
            for (let j = 0; j < 4; j++) { const x = (j - 1.5) * 62; i.beam([x, up + 20, 0], WORLD, [2, 14, 2], IRON, 0); i.beam([x, up, 0], WORLD, [19, 19, 11], mul(IRON, 0.7), 1); for (const s of [1, -1]) i.beam([x, up + 17, s * 15], WORLD, [15, 1.6, 6], mul(IRON, 0.8), 0); }
            if (q.id === "pine") {
                for (const s of [1, -1]) { for (const [dx, dz] of [[-30, -34], [-30, 34], [36, 0]]) log([s * (X + dx), -60, dz], [s * (X + dx * 0.2), 470, dz * 0.25], 17, 12.5); for (const y of [92, 230]) for (const z of [1, -1]) w.beam([s * X, y, z * mixN(30, 14, y / 420)], WORLD, [40 - y * 0.06, 7, 5], DARK, 0.8); m.b.put("rope", lathe([s * X, 336, 0], [[22, 0], [24, 5], [22, 10], [24, 15], [22, 20], [24, 25], [22, 30]], ROPE, { nu: 9 })); lantern(m, w, i, s * (X - 62), 262, 0, 1.2); i.beam([s * (X - 62), 310, 0], WORLD, [1, 24, 1], IRON, 0); log([s * (X - 44), 150, 0], [s * (X - 128), 344, 0], 9, 9, DARK, 7); }
                log([-X - 74, 358, 0], [X + 74, 358, 0], 20, 18, LOG, 10); log([-X - 40, 462, 0], [X + 40, 462, 0], 15, 15, LOG, 9); for (const s of [1, -1]) { log([s * (X - 10), 462, 0], [0, 560, 0], 12, 12, LOG, 8); for (const x of [150, 300]) log([s * x, 470, 0], [s * x, 470 + (1 - x / X) * 92, 0], 8, 8, DARK, 6); w.beam([0, 410, s * 13], WORLD, [270, 45, 5], mul(LOG, 0.8), 1.2); face(m, uv.archPine, 0, 410, 262, 40, s * 18.6, s); }
                // little pines cut out of board, to both sides of the name
                for (const x of [332, 384]) for (const s of [1, -1]) for (const [y, a, h] of [[382, 21, 34], [402, 17, 32], [421, 12, 30]]) for (const z of [1, -1]) f.quad([s * x - a, y, z * 3], [s * x + a, y, z * 3], [s * x, y + h, z * 3], [s * x, y + h, z * 3], rgb("#2F5A36"), { out: [0, 0, z] });
                pennants(m, [X + 20, 350, -20], [X + 20 + 90, 30, -330], 26); pennants(m, [-X - 20, 350, -20], [-X - 20 - 90, 30, -330], 26); m.shines.push([0, 410, -40, 420, mul(WARM, 0.1)]);
            } else {
                const st = flat(); for (const s of [1, -1]) { for (const [y0, y1, a] of [[-70, 60, 50], [60, 300, 40], [300, 326, 47], [326, 346, 38]]) { const n = Math.max(1, Math.round((y1 - y0) / 62)); for (let j = 0; j < n; j++) { const b = y0 + ((y1 - y0) * j) / n, t = y0 + ((y1 - y0) * (j + 1)) / n; st.beam([s * X, (b + t) / 2, 0], WORLD, [a - (j % 2) * 2.4, (t - b) / 2 - 0.8, a - (j % 2) * 2.4], mul(BASALT, 0.82 + 0.3 * (((j * 7 + (s > 0 ? 3 : 0) + a) % 5) / 5)), 2.6, { low: false }); } } lantern(m, w, i, s * X, 366, 0, 1.25); for (const z of [1, -1]) f.beam([s * X, 190, z * 41], WORLD, [17, 26, 2], RED, 0.8); }
                m.b.put("stone", st); const arc = (t, y = 0) => [X * (1 - 2 * t) * 0.93, 330 + 112 * Math.sin(Math.PI * t) + y, 0]; for (const z of [9, -9]) { m.b.put("metal", tube((t) => { const p = arc(t); return [p[0], p[1], z]; }, 6.5, IRON, { nu: 6, nv: 12 })); i.beam([0, 332, z], WORLD, [X - 34, 6, 4], IRON, 0.8, { ends: false }); } for (let j = 1; j < 10; j++) { const t = j / 10, p = arc(t), h = p[1] - 338; if (h > 12) i.beam([p[0], 338 + h / 2, 0], WORLD, [3, h / 2, 6], IRON, 0); }
                for (const s of [1, -1]) { f.beam([0, 384, s * 13], WORLD, [250, 45, 4], mul(RED, 0.8), 1); face(m, uv.archKettle, 0, 384, 244, 40, s * 17.6, s); f.beam([0, 431, s * 13], WORLD, [254, 4, 6], BRASS, 0.8); f.beam([0, 337, s * 13], WORLD, [254, 4, 6], BRASS, 0.8); }
                // the kettle
                const y = 444, S = 1.5; i.beam([0, y - 2, 0], WORLD, [44, 5, 30], IRON, 1); m.b.put("metal", lathe([0, y + 3, 0], [[30, 0], [44, 5], [49, 20], [46, 38], [33, 54], [21, 60], [22, 63], [19, 67], [7, 72], [4, 74], [6, 79], [4, 84], [0, 85]].map(([a, b]) => [a * S, b * S]), (u, v) => (v > 0.8 ? BRASS : COPPER), { nu: 16 }), tube([[62, y + 34, 0], [92, y + 50, 0], [112, y + 88, 0], [126, y + 96, 0]], (t) => 15 - 8 * t, COPPER, { nu: 8, nv: 7 }), tube([[-52, y + 74, 0], [-62, y + 128, 0], [0, y + 172, 0], [62, y + 128, 0], [52, y + 74, 0]], 5, IRON, { nu: 6, nv: 12 })); m.shines.push([0, y + 60, -60, 260, mul(COPPER, 0.16)]);
            }
        });
    },
    lamp(k, q) {
        const s = -q.e, [, , post] = LOOKS[q.style]; stand(k, q, (m, f, w, i) => { w.beam([0, 92, 0], WORLD, [6, 142, 6], post, 0.9, { low: false }); w.beam([0, 2, 0], WORLD, [10, 14, 10], mul(post, 0.85), 1, { low: false }); i.beam([s * 24, 218, 0], WORLD, [30, 2.6, 2.6], IRON, 0.4); i.beam([s * 15, 202, 0], turned(WORLD, [0, 0, s * 45]), [22, 1.8, 1.8], IRON, 0); i.beam([s * 48, 212, 0], WORLD, [1, 6, 1], IRON, 0); lantern(m, w, i, s * 48, 184, 0); });
        if (q.line) bulbs(k, [q.x, q.y + 226, q.z], [q.to.x, q.to.y + 226, q.to.z], 46);
    },
    /** A tall flag on a pole, seen square from the road. Gold ones stand beside boost pads. */
    flag(k, q) {
        const [a, b, c] = { gold: [GOLD, IVORY, NAVY], navy: [NAVY, GOLD, IVORY], red: [RED, IVORY, GOLD] }[q.style], H = q.high, w0 = H * 0.25, y0 = H * 0.3, n = 6, st = (H * 0.62) / n, V = w0 * 0.42; stand(k, q, (m, f, w, i) => {
            m.b.put("wood", tube([[0, -40, 0], [0, H * 0.5, 0], [0, H, 0]], (t) => 5.4 - 2.6 * t, IVORY, { nu: 6, nv: 2 })); w.beam([0, 5, 0], WORLD, [10, 12, 10], mul(POST, 0.9), 1, { low: false }); bulb(m, [0, H + 6, 0], 6.5, WARM, 1);
            const s = q.e, x = (u) => s * (3 + u * w0), g = flat(); for (let j = 0; j < n; j++) { const y = y0 + j * st, col = j === n - 1 ? c : j % 2 ? b : a, tip = j === n - 1; g.quad([x(0), y, 0], [x(0.5), y + V, 0], [x(0.5), y + st + (tip ? V * 0.7 : V), 0], [x(0), y + st, 0], col, { out: [0, 0, 1] }).quad([x(0.5), y + V, 0], [x(1), y, 0], [x(1), y + st - (tip ? st * 0.7 : 0), 0], [x(0.5), y + st + (tip ? V * 0.7 : V), 0], col, { out: [0, 0, 1] }); }
            const o = g.done(); for (let v = 0; v < o.t.length / 2; v++) { o.t[v * 2] = o.p[v * 3 + 1] / 60; o.t[v * 2 + 1] = Math.min(1, Math.abs(o.p[v * 3]) / w0) * 0.8; } m.flags.push(o);
        });
    },
    bulbs(k, q) { stand(k, q, (m, f, w) => { w.beam([0, 84, 0], WORLD, [5.5, 132, 5.5], mul(POST, 1.02), 0.8, { low: false }); f.beam([0, 217, 0], WORLD, [8.5, 2.6, 8.5], IVORY, 0.6); }); if (q.next) { const a = [q.x, q.y + 210, q.z], c = [q.next.x, q.next.y + 210, q.next.z]; bulbs(k, a, c, 40); if (q.flags) pennants(k, [a[0], a[1] - 26, a[2]], [c[0], c[1] - 26, c[2]], 34, 74); } },
    /** Along a drop: timber with red and cream boards; high on the Kettle a low stone wall with small lights; tires where it bends. */
    rail(k, q) {
        const w = flat(), f = flat(), st = flat(), n = q.pts.length - 1; let run = 0; for (let i = 0; i <= n; i++) {
            const a = q.pts[i], A = [a.x, a.y, a.z], b = q.pts[Math.min(n, i + 1)], B = [b.x, b.y, b.z], c = q.pts[Math.max(0, i - 1)], yaw = Math.atan2(b.x - c.x, b.z - c.z), F = turned(WORLD, [0, yaw / D2R, 0]), stone = q.id === "kettle" && a.high;
            if (a.bend) { if (i < n) { const L = Math.hypot(B[0] - A[0], B[2] - A[2]), m = Math.max(1, Math.round(L / 60)); for (let j = 0; j < m; j++, run++) { const t = j / m; stack(k, [mixN(A[0], B[0], t), mixN(A[1], B[1], t) - 5, mixN(A[2], B[2], t)], Math.floor(run / 4) % 2 ? IVORY : q.id === "kettle" ? RED : NAVY); } } continue; }
            if (stone) { if (i < n) { const t = 0.88 + 0.24 * ((i * 7) % 5) / 5; slab(st, A, B, -46, 44, 24, mul(BASALT, t)); slab(st, A, B, 44, 54, 31, mul(BASALT, 1.28)); } if (i % 5 === 0) { st.beam([A[0], A[1] + 16, A[2]], F, [19, 56, 19], mul(BASALT, 1.05), 2.4, { low: false }); bulb(k, [A[0], A[1] + 84, A[2]], 9, WARM); k.shines.push([A[0], A[1] + 84, A[2], 100, mul(WARM, 0.24), 16]); } continue; }
            w.beam([A[0], A[1] + 14, A[2]], F, [8, 58, 8], mul(q.id === "kettle" ? POST : DARK, 0.86 + 0.2 * ((i * 3) % 4) / 4), 1, { low: false }); if (i < n && !b.bend) { const c1 = q.id === "kettle" ? (i % 4 === 0 ? RED : IVORY) : mul(CEDAR, 0.9 + 0.2 * ((i * 5) % 3) / 3); slab(q.id === "kettle" ? f : w, A, B, 42, 64, 7, c1); slab(w, A, B, 8, 25, 6, mul(CEDAR, 0.72)); }
        }
        for (const [n1, g] of [["wood", w], ["paint", f], ["stone", st]]) { const s = g.done(); if (s.i.length) k.b.put(n1, s); }
    },
    /** Split rails gone silver. */
    fence(k, q) { const w = flat(), n = q.pts.length - 1; q.pts.forEach((a, i) => { const h = 30 + ((i * 5) % 3), c = mul(SILVER, 0.72 + 0.2 * (((i * 7) % 5) / 5)); w.beam([a.x, a.y + h - 20, a.z], turned(WORLD, [((i * 13) % 5) - 2, a.yaw / D2R, ((i * 11) % 5) - 2]), [6, h + 16, 6], c, 0.8, { low: false }); if (i < n) { const b = q.pts[i + 1]; for (const [y, d] of [[30, 1], [56, -1]]) slab(w, [a.x, a.y + d, a.z], [b.x, b.y - d, b.z], y, y + 11, 6, mul(SILVER, 0.8 + 0.16 * (((i * 3 + y) % 4) / 4))); } }); k.b.put("wood", w); },
    /** The two posts of a way through, each with a small gold flag. */
    way(k, q) { stand(k, q, (m, f, w) => { for (const s of [1, -1]) { w.beam([0, 62, s * 126], WORLD, [7.5, 100, 7.5], mul(LOG, 0.95), 1, { low: false }); f.beam([0, 150, s * 126], WORLD, [8, 12, 8], IVORY, 0.8); const g = flat(); g.quad([-q.e * 8, 134, s * 126], [-q.e * 64, 120, s * 126], [-q.e * 64, 120, s * 126], [-q.e * 8, 104, s * 126], GOLD, { out: [0, 0, 1] }); const o = g.done(); for (let v = 0; v < 4; v++) o.t[v * 2 + 1] = Math.abs(o.p[v * 3]) / 80; m.flags.push(o); } }); },
    /** A stand with milk churns waiting on it. */
    churns(k, q) { stand(k, q, (m, f, w) => { for (const z of [-46, 46]) for (const x of [-17, 17]) w.beam([x, 6, z], WORLD, [4, 34, 4], DARK, 0, { low: false }); for (let j = 0; j < 4; j++) w.beam([-20 + j * 13.4, 42, 0], WORLD, [6, 2.4, 58], mul(CEDAR, 0.8 + 0.09 * j), 0); for (const [z, c] of [[-36, "#B9C0C6"], [0, "#C9CED2"], [35, "#B2BAC0"]]) m.b.put("metal", lathe([0, 44.6, z], [[13, 0], [15, 3], [15, 30], [8.4, 41], [8.4, 47], [10.6, 48], [10.4, 53], [3, 55], [0, 55.4]], rgb(c), { nu: 9 })); }); },
    /** A fingerpost: each arm points at the real place. */
    post(k, q, uv) {
        stand(k, q, (m, f, w, i) => { w.beam([0, 112, 0], WORLD, [8.5, 150, 8.5], IVORY, 1, { low: false }); w.beam([0, 6, 0], WORLD, [14, 18, 14], mul(POST, 0.9), 1, { low: false }); i.beam([0, 266, 0], WORLD, [11, 4, 11], BRASS, 0.8); bulb(m, [0, 282, 0], 10, WARM, 1); m.shines.push([0, 282, 0, 140, mul(WARM, 0.24), 20]); }, 0);
        const f = flat(); q.arms.forEach(({ text, yaw }, j) => {
            const y = q.y + 226 - j * 42, D = [Math.sin(yaw), 0, Math.cos(yaw)], N = [D[2], 0, -D[0]], c = j ? NAVY : mul(RED, 0.85), P = (a, h, s) => [q.x + D[0] * a + N[0] * s, y + h, q.z + D[2] * a + N[2] * s], L = 186; for (const s of [1, -1]) { const o = G.mul(N, s), T = [P(L, -17, s * 3), P(L + 26, 0, s * 3), P(L + 26, 0, s * 3), P(L, 17, s * 3)]; f.quad(...T, c, { out: o }); const flip = s < 0, a = flip ? 10 : L, b = flip ? L : 10; pic(k.faces, uv[(j ? "to " : "way ") + text], P(a, -17, s * 3), P(b, -17, s * 3), P(b, 17, s * 3), P(a, 17, s * 3), o); }
            f.quad(P(10, 17, 3), P(L, 17, 3), P(L, 17, -3), P(10, 17, -3), c, { out: [0, 1, 0] }).quad(P(10, -17, 3), P(L, -17, 3), P(L, -17, -3), P(10, -17, -3), mul(c, 0.6), { out: [0, -1, 0] });
        }); k.b.put("paint", f);
    },
    /** Painted planks in a brass frame, laid on the road. */
    pad(k, q) { const { road: r, s, a } = q.p, [W, L] = PAD, f = flat(), m = flat(), at = (x, z, up) => r.place(r.wrap(s + z), a + x, up), n = 7; for (let i = 0; i < n; i++) { const z0 = -L + 9 + ((2 * L - 18) * i) / n, z1 = z0 + (2 * L - 18) / n - 1.6; f.quad(at(-W + 8, z0, 6), at(W - 8, z0, 6), at(W - 8, z1, 6), at(-W + 8, z1, 6), mul(NAVY, 0.8 + 0.12 * (i % 3)), { out: [0, 1, 0], grain: "u" }); } for (const e of [1, -1]) { m.quad(at(e * W, -L, 8), at(e * (W - 9), -L, 8), at(e * (W - 9), L, 8), at(e * W, L, 8), BRASS, { out: [0, 1, 0] }); m.quad(at(-W, e * L, 8), at(W, e * L, 8), at(W, e * (L - 9), 8), at(-W, e * (L - 9), 8), BRASS, { out: [0, 1, 0] }); } k.b.put("paint", f); k.b.put("metal", m); },
};

/* ---------- the pictures ---------- */
const GROUND = { navy: ["#16356F", "#0C2150", "#F2B33D"], wood: ["#8A6440", "#6E4D30", "#F6EDD8"], red: ["#C9432E", "#A83222", "#FBF3E0"] };
export function art(names, texts) {
    const ground = (g, W, H, [a, b, c], wood) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); if (wood) for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${i % 2 ? "0,0,0" : "255,235,200"},.07)`; g.fillRect(0, (H * i) / 5, W, H / 5); g.fillStyle = "rgba(20,10,0,.5)"; g.fillRect(0, (H * i) / 5, W, Math.max(1.5, H * 0.008)); } return c; }, out = {};
    const write = (g, text, x, y, size, most, font = 800) => { let s = size; do { g.font = font + " " + s + "px " + FT; s -= 2; } while (g.measureText(text).width > most && s > 10); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, y); };
    for (const [id, c] of Object.entries(GROUND)) {
        out["arrow-" + id] = names.put(430, 270, (g, W, H) => { g.fillStyle = ground(g, W, H, c, id === "wood"); for (const x of [0.3, 0.68]) { g.beginPath(); const t = W * 0.15, d = W * 0.13, X = W * x; g.moveTo(X - d, H * 0.13); g.lineTo(X - d + t, H * 0.13); g.lineTo(X + d + t * 0.55, H / 2); g.lineTo(X - d + t, H * 0.87); g.lineTo(X - d, H * 0.87); g.lineTo(X + d * 0.55, H / 2); g.closePath(); g.fill(); } });
        for (const n of [1, 2, 3]) out["bars" + n + "-" + id] = names.put(150, 220, (g, W, H) => { g.fillStyle = ground(g, W, H, c, id === "wood"); for (let i = 0; i < n; i++) { const y = H / 2 + (i - (n - 1) / 2) * H * 0.25; g.beginPath(); g.moveTo(W * 0.12, y + H * 0.13); g.lineTo(W * 0.88, y - H * 0.1); g.lineTo(W * 0.88, y + H * 0.02); g.lineTo(W * 0.12, y + H * 0.25); g.closePath(); g.save(); g.translate(0, -H * 0.075); g.fill(); g.restore(); } });
    }
    out.hump = names.put(250, 250, (g, W, H) => { g.fillStyle = "#F2B33D"; g.fillRect(0, 0, W, H); g.strokeStyle = "#0C2150"; g.lineWidth = W * 0.045; g.strokeRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88); g.translate(W / 2, H / 2); g.rotate(Math.PI / 4); g.fillStyle = "#0C2150"; g.beginPath(); g.moveTo(-W * 0.4, H * 0.2); g.bezierCurveTo(-W * 0.2, H * 0.2, -W * 0.16, -H * 0.06, 0, -H * 0.06); g.bezierCurveTo(W * 0.16, -H * 0.06, W * 0.2, H * 0.2, W * 0.4, H * 0.2); g.closePath(); g.fill(); g.lineWidth = W * 0.05; g.lineCap = "round"; g.beginPath(); g.moveTo(-W * 0.2, -H * 0.12); g.quadraticCurveTo(-W * 0.05, -H * 0.33, W * 0.14, -H * 0.28); g.stroke(); g.beginPath(); g.moveTo(W * 0.24, -H * 0.24); g.lineTo(W * 0.08, -H * 0.38); g.lineTo(W * 0.08, -H * 0.17); g.closePath(); g.fill(); });   // drawn turned: the board stands on its point
    out.leap = names.put(640, 270, (g, W, H) => { ground(g, W, H, GROUND.red); g.fillStyle = "#FBF3E0"; write(g, "The Leap", W * 0.5, H * 0.38, H * 0.46, W * 0.86); g.fillStyle = "#F9CF6B"; write(g, "Keep your speed", W * 0.5, H * 0.76, H * 0.2, W * 0.8, 700); });
    for (const [id, style] of [["harbor", "navy"], ["pine", "wood"], ["kettle", "red"]]) for (const n of [1, 2]) out[id + n] = names.put(860, 142, (g, W, H) => { const c = GROUND[style], q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#F8F1DF"); q.addColorStop(1, "#E8DCC0"); g.fillStyle = q; g.fillRect(0, 0, W, H); for (const x of [0, W]) { g.fillStyle = c[1]; g.beginPath(); const s = x ? -1 : 1; g.moveTo(x, 0); g.lineTo(x + s * H * 0.4, 0); g.lineTo(x + s * H * 0.76, H / 2); g.lineTo(x + s * H * 0.4, H); g.lineTo(x, H); g.closePath(); g.fill(); } g.fillStyle = c[1]; write(g, ROADS[id].name, W * 0.4, H * 0.54, H * 0.54, W * 0.45); g.fillStyle = style === "red" ? "#0C2150" : "#C9432E"; write(g, n + "/3", W * 0.752, H * 0.54, H * 0.74, W * 0.17); });
    out.archPine = names.put(900, 138, (g, W, H) => { ground(g, W, H, ["#7A5636", "#5E4128", ""], true); g.fillStyle = "#FFF1D2"; write(g, "PINE RUN", W / 2, H * 0.54, H * 0.78, W * 0.86); }); out.archKettle = names.put(900, 148, (g, W, H) => { ground(g, W, H, GROUND.red); g.fillStyle = "#FBF3E0"; write(g, "KETTLE CLIMB", W / 2, H * 0.54, H * 0.7, W * 0.88); });
    for (const t of texts) for (const way of [true, false]) { const road = Object.values(ROADS).some((r) => r.name === t); if (way !== road) continue; out[(way ? "way " : "to ") + t] = names.put(430, 82, (g, W, H) => { ground(g, W, H, way ? GROUND.red : GROUND.navy); g.fillStyle = way ? "#FBF3E0" : "#FFF3D6"; write(g, t, W / 2, H * 0.54, H * 0.66, W * 0.92); }); }
    return out;
}

/* ---------- the light that runs over the pads ---------- */
/** kind 0: arrows on the planks, running the way they drive. kind 1 to 3: low bands of light standing across the pad in the shape of an arrow head, so it can be seen from far off, where the planks are only a line. */
export function makeMoving(T, S, { rank = 0 } = {}) {
    const P = [], U = [], K = [], I = [], [W, L] = PAD, dot = (p, u, v, k) => { P.push(...p); U.push(u, v); K.push(k); return K.length - 1; }, group = new T.Group(); void rank;
    PADS.forEach(({ road: r, s, a }, n) => {
        const at = (x, z, up) => r.place(r.wrap(s + z), a + x * W, up), m = 5; for (let j = 0; j < m; j++) for (const [x0, x1] of [[-1, 0], [0, 1]]) { const v0 = j / m, v1 = (j + 1) / m, q = [[x0, v0], [x1, v0], [x1, v1], [x0, v1]].map(([x, v]) => dot(at(x * 0.9, (v * 2 - 1) * L * 0.9, 10), x, v, n * 8)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
        for (let i = 0; i < 3; i++) for (const [x0, x1] of [[-1, 0], [0, 1]]) { const z = (x) => -L * 0.8 + i * L * 0.62 + (1 - Math.abs(x)) * 52, q = [[x0, 0], [x1, 0], [x1, 1], [x0, 1]].map(([x, v]) => dot(at(x, z(x), 10 + v * 74), x, v, n * 8 + 1 + i)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("kind", new T.Float32BufferAttribute(K, 1)); g.setIndex(I); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 205, uniforms: { t: { value: 0 } }, vertexShader: "attribute float kind;varying vec2 q;varying float k,n,far;void main(){q=uv;n=floor(kind/8.);k=kind-n*8.;vec4 p=viewMatrix*vec4(position,1.);far=dot(p.xyz,p.xyz);gl_Position=projectionMatrix*p;}",
        fragmentShader: `uniform float t;varying vec2 q;varying float k,n,far;void main(){vec3 A=vec3(1.,.66,.16),C=vec3(1.,.94,.76);float x=abs(q.x),a;vec3 c;if(k<.5){float f=fract(q.y*2.5+x*.62-t*1.7),w=fwidth(q.y*2.5+x*.62)+.02;float b=smoothstep(.0,w,f)*smoothstep(.5+w,.5,f);a=b*.95+.12;c=mix(A,C,b*smoothstep(.1,.5,f)*.8);}
else{float p=.5+.5*sin(t*5.3-k*1.9+n);a=pow(1.-q.y,1.6)*(.3+.5*p)*(1.-smoothstep(.86,1.,x))+smoothstep(.07,.0,q.y)*.5;c=mix(A,C,.25+.5*p*(1.-q.y));}
a*=1./(1.+far*.0000000022);gl_FragColor=vec4(c*a,a*.72);}` }), x = new T.Mesh(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = 3; x.name = "pads"; group.add(x);
    return { group, tick(dt, t) { m.uniforms.t.value = t % 600; }, end() { g.dispose(); m.dispose(); } };
}
void TAU;

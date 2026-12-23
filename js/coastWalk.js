/* ==========================================
   Anchor Board — the boardwalk to the lighthouse, and what stands on it (Dec 23 2026): boards with worn edges and nail heads, posts and a handrail, rope, strings of
   small bulbs, pilings that go down into the water with braces between them, the landing, the lookout, the arches with their lanterns, the gateways and the rowboat.
   Shapes only, on the lighthouse's own map (js/coastMap.js). js/coastSkin.js says what each is made of; js/coast3d.js draws them.
   walkway(b), decks(b), lookout(b, solid), arches(b, flags, solid) -> { glass, tips }, gateway(b, uv, half) -> { face, lamps }, rowboat() all put their shapes into b, a bag().
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, surf, place, bag, made } from "./coastSkin.js?v=1";
import { onWalk, HOME_R } from "./pathMap.js?v=1";
import { PIER, REST, WALKS, ARCHES, WALK2, LONG, landD } from "./coastMap.js?v=5";
import { SEA } from "./pathIsles.js?v=3";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN, frameOf, sub, len } = G;
export const CEDAR = rgb("#A8845E"), GREY = rgb("#A59C90"), POST = rgb("#7E6048"), IRON = rgb("#3A3F4C"), BRASS = rgb("#C9973F"), ROPE = rgb("#CDB48A"), WARM = rgb("#FFC766"), CREAM = rgb("#FFF1CF");
export const dice = (s) => { let r = s; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** A squared timber from a to b, hw half as wide, hh half as high. */
export const timber = (f, a, b, hw, hh, col, e = 0.7, o = {}, up = [0, 1, 0]) => { const d = sub(b, a), L = len(d), Z = G.unit(d), X = G.unit(G.cross(up, Z)), Y = G.cross(Z, X); f.beam([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [X, Y, Z], [hw, hh, L / 2], col, e, o); };
/** One long timber bent along P(0..1), with no joints: side is the way its width goes (left out: level, across the way), hw half as wide, hh half as high. */
export function bent(P, hw, hh, n, col, side = null) {
    const out = [], at = [], run = [0]; for (let i = 0; i <= n; i++) { const t = i / n, p = P(t), d = G.unit(sub(P(Math.min(1, t + 0.01)), P(Math.max(0, t - 0.01)))), x = side || G.unit(G.cross([0, 1, 0], d)), y = G.unit(G.cross(d, x)); at.push([p, x, y]); if (i) run.push(run[i - 1] + len(sub(p, at[i - 1][0]))); }
    const e = Math.min(hw, hh) * 0.28, ring = [[-hw + e, hh], [hw - e, hh], [hw, hh - e], [hw, -hh + e], [hw - e, -hh], [-hw + e, -hh], [-hw, -hh + e], [-hw, hh - e]], off = (hw * 37 + run[n]) % 60;
    for (let k = 0; k < 8; k++) { const a = ring[k], b = ring[(k + 1) % 8], w = Math.hypot(b[0] - a[0], b[1] - a[1]), shade = k === 0 ? 1.04 : k > 2 && k < 6 ? 0.8 : 0.94, g = surf(1, n, (u, v) => { const [p, x, y] = at[Math.round(v * n)], s = a[0] + (b[0] - a[0]) * u, h = a[1] + (b[1] - a[1]) * u; return [p[0] + x[0] * s + y[0] * h, p[1] + x[1] * s + y[1] * h, p[2] + x[2] * s + y[2] * h]; }, mul(col, shade), { round: false, keep: "all", flip: true }); for (let i = 0; i < g.p.length / 3; i++) { g.q[i * 2] = off + k * 9 + (i % 2) * w; g.q[i * 2 + 1] = run[Math.floor(i / 2)] + off; } g.round = 0; out.push(g); }
    return out;
}
const sag = (a, b, d) => (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - d * 4 * t * (1 - t), mixN(a[2], b[2], t)];
/** What a board looks like after some years out here: most brown, some gone silver, one now and then new. */
const worn = (rnd) => { const k = rnd(); return mul(k > 0.93 ? light(CEDAR, 0.12) : tint(CEDAR, GREY, clamp(k * 0.9, 0.1, 0.75)), 0.72 + 0.42 * rnd()); };
/** A small bulb on its wire, hanging. */
const bulb = (b, p) => { b.put("lamp", ell([p[0], p[1] - 2.9, p[2]], [1.5, 2, 1.5], WARM, { nu: 6, nv: 4 })); b.put("metal", lathe([p[0], p[1] - 1.5, p[2]], [[0.9, 0], [0.8, 1.6], [0, 1.9]], IRON, { nu: 5 })); };
/** Bulbs on a wire between two places, every gap or so. */
export function lights(b, a, c, d, gap = 21, r = 0.32) { const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, Math.round(L / gap)), f = sag(a, c, d); b.put("metal", tube(f, r, IRON, { nu: 3, nv: Math.max(6, n), caps: false })); for (let i = 0; i < n; i++) bulb(b, f((i + 0.5) / n)); }
/** A squared post with a cap, from y0 to y1. */
function post(b, f, x, z, y0, y1, yaw, r = 3.9) { const F = turned(WORLD, [0, yaw / D2R, 0]), c = mul(POST, 0.9 + 0.16 * Math.sin(x * 7 + z)); f.beam([x, (y0 + y1) / 2, z], F, [r, (y1 - y0) / 2, r], [dark(c, 0.8), c], 0.8, { low: false }); f.beam([x, y1 + 1.1, z], F, [r + 1.5, 1.2, r + 1.5], light(c, 0.05), 0.6); b.put("metal", lathe([x, y1 + 2.2, z], [[r * 0.8, 0], [r * 0.8, 0.7], [1.3, 1.3], [1.2, 2], [2.4, 3], [2.75, 4.4], [2.3, 5.8], [1, 6.7], [0, 6.9]], BRASS, { nu: 10 })); }
/** A round piling down into the water: darker where the tide reaches it, with rope wound round its head. */
function piling(b, x, z, top, r = 5.4, wound = true) { b.put("wood", tube([[x, SEA - 40, z], [x, SEA + 16, z], [x, top, z]], r, (u, v) => (v < 0.68 ? mul(tint(POST, rgb("#3F4A3C"), 0.5), 0.6) : mul(POST, 0.86)), { nu: 10, nv: 6, caps: false })); if (wound) for (let i = 0; i < 3; i++) b.put("rope", ring([x, top - 5 - i * 2.3, z], WORLD, r + 0.7, 1.15, ROPE, { nu: 5, nv: 12 })); }

/** The way along a boardwalk by length, not by its curve: at(0..1), dir(0..1), long. */
function evenly(w) { const way = [[0, 0]]; let p = onWalk(w, 0), l = 0; for (let i = 1; i <= 160; i++) { const q = onWalk(w, i / 160); l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; way.push([i / 160, l]); } const at = (k) => { const s = clamp(k, 0, 1) * l; let i = 1; while (i < 160 && way[i][1] < s) i++; const [t0, l0] = way[i - 1], [t1, l1] = way[i]; return onWalk(w, t0 + ((t1 - t0) * (s - l0)) / (l1 - l0)); }; return { long: l, at, dir(t) { const a = at(t + 0.004), c = at(t - 0.004), m = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1; return [(a[0] - c[0]) / m, (a[1] - c[1]) / m]; } }; }

export function walkway(b) {
    for (const w of WALKS) {
        const { long, at, dir } = evenly(w), rnd = dice(7), n = Math.round(long / 11.4), hw = WALK2, f = flat(), nails = flat(), step = long / n;
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, p = at(t), [ux, uz] = dir(t), yaw = Math.atan2(ux, uz) + (rnd() - 0.5) * 0.012, F = [[Math.cos(yaw), (rnd() - 0.5) * 0.008, -Math.sin(yaw)], [0, 1, 0], [Math.sin(yaw), 0, Math.cos(yaw)]], y = -1.7 - rnd() * 0.5, off = (rnd() - 0.5) * 2.4, half = hw + 1 + rnd() * 2.2, c = worn(rnd);
            f.beam([p[0] + F[0][0] * off, y, p[1] + F[0][2] * off], F, [half, 1.7, step * 0.5 - 0.42], c, 0.55, { low: false });
            for (const s of [-0.86, -0.3, 0.3, 0.86]) for (const e of [-0.24, 0.24]) { const q = (a, c2) => [p[0] + F[0][0] * (s * hw + a) + ux * (e * step + c2), y + 1.78, p[1] + F[0][2] * (s * hw + a) + uz * (e * step + c2)]; nails.quad(q(-0.42, -0.42), q(0.42, -0.42), q(0.42, 0.42), q(-0.42, 0.42), mul(IRON, 1.5), { out: [0, 1, 0] }); }
        }
        const m = Math.max(2, Math.round(long / 74)), open = (x, z) => Math.hypot(x - REST.x, z - REST.z) < REST.r + 10 || Math.hypot(x - PIER.x, z - PIER.z) < PIER.r + 6 || Math.hypot(x, z) < HOME_R + 30, side = (t, s, o = 2) => { const p = at(t), [ux, uz] = dir(t); return [p[0] - uz * s * (hw + o), p[1] + ux * s * (hw + o)]; };
        // the long timbers under the edges, that everything is nailed to, and a joist now and then
        for (const s of [1, 0, -1]) for (let i = 0; i < m * 2; i++) { const a = side(i / m / 2, s, s ? -9 : 0), c = side((i + 1) / m / 2, s, s ? -9 : 0), k = s ? 1 : 0; if (!k) { const pa = at(i / m / 2), pc = at((i + 1) / m / 2); timber(f, [pa[0], -9, pa[1]], [pc[0], -9, pc[1]], 3, 5, mul(POST, 0.6), 0); } else timber(f, [a[0], -9.4, a[1]], [c[0], -9.4, c[1]], 3.4, 5.6, mul(POST, 0.72), 0.6, { ends: false }); }
        for (const s of [1, -1]) for (let i = 0; i <= m; i++) {
            const t = i / m, [x, z] = side(t, s), [ux, uz] = dir(t), yaw = Math.atan2(ux, uz), wet = landD(x, z) > -20;
            if (wet) { piling(b, ...side(t, s, -9), -14, 5.2); if (s > 0) { const o = side(t, -1, -9), q = side(t, 1, -9); timber(f, [q[0], -16, q[1]], [o[0], SEA + 5, o[1]], 1.6, 3, mul(POST, 0.62), 0); timber(f, [o[0], -16, o[1]], [q[0], SEA + 5, q[1]], 1.6, 3, mul(POST, 0.56), 0); timber(f, [q[0], -17, q[1]], [o[0], -17, o[1]], 3.4, 3.4, mul(POST, 0.66), 0); } }
            if (open(x, z)) continue; post(b, f, x, z, -12, 41, yaw);
            if (i < m) {
                const e = side((i + 1) / m, s); if (open(e[0], e[1])) continue; const h = side((i + 0.5) / m, s), c = mul(worn(rnd), 1.02);
                const line = (y) => (k) => { const q = side((i + k) / m, s); return [q[0], y, q[1]]; }; void h; b.put("wood", ...bent(line(38.4), 4.2, 1.3, 4, c), ...bent(line(34.6), 1.2, 2.4, 4, mul(POST, 0.9)));
                b.put("rope", tube(sag([x, 24, z], [e[0], 24, e[1]], 5.5), 1.35, ROPE, { nu: 7, nv: 10, caps: false }), tube(sag([x, 12, z], [e[0], 12, e[1]], 4.5), 1.35, dark(ROPE, 0.92), { nu: 7, nv: 10, caps: false })); lights(b, [x, 33, z], [e[0], 33, e[1]], 3.4, 24);
            }
        }
        b.put("wood", f); b.put("metal", nails);
    }
}

/** The landing and the lookout: round decks of boards, a rim, pilings, and rope and bulbs round the part over the water. gaps: { pier, rest }: [direction, half its width] left open. */
export function decks(b, solid) {
    const gaps = { rest: [], pier: [] }; { const s = WALKS[0]; let best = [0, 1e9]; for (let k = 0; k <= 80; k++) { const p = onWalk(s, k / 80), d = Math.hypot(p[0] - REST.x, p[1] - REST.z); if (d < best[1]) best = [Math.atan2(p[0] - REST.x, -(p[1] - REST.z)), d]; } gaps.rest.push([best[0], 1.15]); }
    for (const [x, z] of [[0, -LONG], WALKS[0].b]) gaps.pier.push([Math.atan2(x - PIER.x, -(z - PIER.z)), 0.62]);
    for (const q of [PIER, REST]) {
        const rnd = dice(q === PIER ? 23 : 41), R = q.r - 4, n = Math.round((2 * R) / 11.4), a = q === REST ? 0.5 : 0, F = turned(WORLD, [0, a / D2R, 0]), f = flat(), nails = flat(), at = (r, k) => [q.x + r * Math.sin(k), q.z - r * Math.cos(k)];
        for (let i = 0; i < n; i++) { const u = -R + ((i + 0.5) * 2 * R) / n, h = Math.sqrt(Math.max(4, R * R - u * u)), c = worn(rnd), o = G.at([q.x, -1.6 - rnd() * 0.4, q.z], F, 0, 0, u); f.beam(o, F, [h, 1.7, R / n - 0.42], c, 0.55, { low: false }); for (let s = -Math.floor((h - 6) / 34); s <= (h - 6) / 34; s++) for (const e of [-2.6, 2.6]) { const p = (dx, dz) => G.at([q.x, o[1] + 1.78, q.z], F, s * 34 + dx, 0, u + e + dz); nails.quad(p(-0.42, -0.42), p(0.42, -0.42), p(0.42, 0.42), p(-0.42, 0.42), mul(IRON, 1.5), { out: [0, 1, 0] }); } }
        b.put("wood", f); b.put("metal", nails);
        b.put("wood", lathe([q.x, 0, q.z], [[q.r - 9, -15], [q.r - 1, -15], [q.r, -14], [q.r, 0.2], [q.r - 1, 1], [q.r - 6, 1], [q.r - 6, -1]], (u, v) => mul(POST, 0.82 + 0.1 * Math.sin(u * TAU * 9)), { nu: 64 }), lathe([q.x, 0, q.z], [[0, -14.5], [q.r - 9, -14.5]].reverse(), mul(POST, 0.35), { nu: 32 }));
        const over = (k) => { const [x, z] = at(q.r, k); return landD(x, z) > 4; }; for (let i = 0; i < 10; i++) { const k = (i * TAU) / 10 + 0.2, [x, z] = at(q.r - 13, k); if (landD(x, z) > -20) piling(b, x, z, -14, 5.6); }
        const g2 = flat(), G2 = gaps[q.cat].slice().sort((p, r) => p[0] - r[0]);
        G2.forEach(([k0, w], i) => {
            const [k1, v] = G2[(i + 1) % G2.length], from = k0 + w; let to = k1 - v + (G2.length === 1 ? TAU : 0); while (to < from) to += TAU; const m = Math.max(1, Math.round(((to - from) * q.r) / 56)), st = (to - from) / m;
            for (let j = 0; j <= m; j++) { const k = from + st * j; if (!over(k)) continue; const [x, z] = at(q.r - 6, k); post(b, g2, x, z, -12, 38, -k); if (j < m && over(k + st)) { const [c, d] = at(q.r - 6, k + st); b.put("wood", ...bent((u) => { const [a, e] = at(q.r - 6, k + st * u); return [a, 35.4, e]; }, 4, 1.3, 6, mul(CEDAR, 0.95))); b.put("rope", tube(sag([x, 23, z], [c, 23, d], 5), 1.35, ROPE, { nu: 7, nv: 9, caps: false }), tube(sag([x, 11, z], [c, 11, d], 4), 1.35, dark(ROPE, 0.92), { nu: 7, nv: 9, caps: false })); lights(b, [x, 31, z], [c, 31, d], 3.2, 22); } }
        }); b.put("wood", g2);
    }
    // the landing: a coil of rope, two barrels and a crate, a mooring post for the boat
    const [bx, bz] = [PIER.x + 66, PIER.z + 6], barrel = (x, z, s) => { b.put("wood", lathe([x, 0, z], [[9.4, 0], [11.4, 7], [12, 14], [11.4, 21], [9.4, 28], [8.8, 28], [8.8, 26.4], [0, 26.4]].map(([r, y]) => [r * s, y * s]), mul(CEDAR, 0.7), { nu: 18 })); for (const y of [4, 10, 18, 24]) b.put("metal", ring([x, y * s, z], WORLD, (y > 8 && y < 20 ? 12 : 10.9) * s, 0.75 * s, mul(IRON, 1.1), { nu: 4, nv: 20, })); solid.push([x, z, 11 * s]); };
    barrel(bx, bz, 1); barrel(bx - 9, bz - 24, 0.86); for (let i = 0; i < 4; i++) b.put("rope", ring([bx - 26, 1.6 + i * 2.4, bz + 2], WORLD, 9.5 - i * 0.9, 1.5, ROPE, { nu: 6, nv: 22 }));
    { const [x, z] = at0(PIER, 1.5, PIER.r + 5); piling(b, x, z, 20, 6); solid.push([x, z, 8]); }
    void solid;
}
const at0 = (q, k, r) => [q.x + r * Math.sin(k), q.z - r * Math.cos(k)];

/** The lookout: a bench, and a telescope pointed at the islands. */
export function lookout(b, solid) {
    { const F = turned(WORLD, [0, 118, 0]), s = [REST.x + 40, 0, REST.z + 30], f = flat(), P = (x, y, z) => G.at(s, F, x, y, z); for (let i = 0; i < 4; i++) f.beam(P(0, 19, -8 + i * 5.2), F, [36, 1.2, 2.2], mul(CEDAR, 0.95 + 0.05 * i), 0.5); const B = turned(F, [-12, 0, 0]); for (let i = 0; i < 3; i++) f.beam(P(0, 28 + i * 6.6, -12.4 - i * 1.4), B, [36, 2.5, 1], mul(CEDAR, 1 - 0.05 * i), 0.5); b.put("wood", f); for (const x of [-28, 28]) { b.put("metal", tube([P(x, 0, 9), P(x, 9, 7), P(x, 17.6, 9)], 1.5, IRON, { nu: 6, nv: 8 }), tube([P(x, 0, -13), P(x, 16, -9.6), P(x, 45, -17.6)], 1.5, IRON, { nu: 6, nv: 10 }), tube([P(x, 17.6, 9.6), P(x, 17.6, -9.6)], 1.3, IRON, { nu: 6, nv: 2 }), tube([P(x, 18, 9), P(x, 30, 8), P(x, 31.5, 0), P(x, 30, -11)], 1.3, IRON, { nu: 6, nv: 10 })); } solid.push([s[0], s[2], 26]); }
    { const x = REST.x + 20, z = REST.z - 40, F = turned(WORLD, [-8, 150, 0]), o = [x, 62, z]; b.put("metal", lathe([x, 0, z], [[15, 0], [15, 2], [13.5, 3.5], [6, 6], [4.6, 10], [4, 44], [5.4, 46], [7.4, 50], [7.4, 53], [4, 55], [0, 55]], mul(rgb("#24406F"), 0.8), { nu: 22 }), ell([x, 57, z], [6, 5, 6], BRASS, { nu: 14, nv: 8 }));
        const T0 = turned(F, [90, 0, 0]); b.put("metal", lathe(G.at(o, F, 0, 0, -20), [[0, 0], [3.4, 0], [4, 1], [4, 5], [3.1, 6], [3.1, 13], [5.2, 14], [5.2, 26], [6.6, 27], [6.6, 40], [8.6, 42], [8.6, 48], [7.8, 48.4], [7.4, 46]], (u, v) => (v < 0.3 || v > 0.72 ? BRASS : mul(rgb("#24406F"), 0.9)), { nu: 22, F: T0 })); b.put("glass", ell(G.at(o, F, 0, 0, 26.4), [7.4, 7.4, 1.4], rgb("#20344F"), { nu: 16, nv: 6, F })); solid.push([x, z, 15]); }
}

/** A lantern, hanging from its ring at top: an iron frame with six panes, a roof, and a flame. Gives back its glass on its own, since that is what lights up. */
export function lantern(b, [x, y, z], s = 1) {
    const M = (g) => b.put("metal", g), r = 6.6 * s, h = 17 * s, y0 = y - 34 * s; M(lathe([x, y0, z], [[0, -2.6], [1.6, -2.2], [2.6, -0.6], [r + 1.4, 0], [r + 1.8, 1.2], [r + 0.6, 2.2], [0, 2.2]].map(([a, c]) => [a * (a > 3 ? 1 : s), c * s]), IRON, { nu: 6 }));
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + TAU / 12 - TAU / 12, p = (k, yy) => [x + k * Math.sin(a), yy, z + k * Math.cos(a)]; M(tube([p(r, y0 + 2 * s), p(r + 1.6 * s, y0 + h)], 0.62 * s, IRON, { nu: 4, nv: 1, caps: false })); }
    M(lathe([x, y0 + h, z], [[0, 0.4], [r + 2.2 * s, 0], [r + 3 * s, 1 * s], [r + 2.2 * s, 1.8 * s], [r * 0.72, 6.4 * s], [r * 0.5, 7 * s], [r * 0.5, 9.4 * s], [r * 0.66, 10 * s], [r * 0.2, 13 * s], [0, 13.4 * s]], IRON, { nu: 6 })); M(ring([x, y0 + h + 15 * s, z], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 1.9 * s, 0.5 * s, IRON, { nu: 5, nv: 12 }));
    return lathe([x, y0 + 2 * s, z], [[r * 0.93, 0], [r + 1.1 * s, h - 2.2 * s]], [1, 1, 1], { nu: 6 });
}

/** The arches over the way: timber posts, a curved beam in layers, a lantern on each post and a big one in the middle, pennants under the beam. */
export function arches(b, flags, solid) {
    const glass = [], tips = [], FLAG = ["#E3A32B", "#5FA4DC", "#E2584C", "#3DB277", "#8F74E0", "#F4F1EA"].map(rgb);
    ARCHES.forEach((A0, ai) => {
        const px = Math.cos(A0.yaw), pz = -Math.sin(A0.yaw), w = A0.w, top = 166, rise = 42, at = (t, y = 0) => [A0.x + px * w * Math.cos(Math.PI * t), top + rise * Math.sin(Math.PI * t) + y, A0.z + pz * w * Math.cos(Math.PI * t)], apex = at(0.5), F = turned(WORLD, [0, A0.yaw / D2R, 0]), f = flat(), thru = [Math.sin(A0.yaw), 0, Math.cos(A0.yaw)], c = mul(POST, 1.02);
        for (const k of [1, -1]) {
            const x = A0.x + px * w * k, z = A0.z + pz * w * k, P = (a, y, d = 0) => [x + px * a * k + thru[0] * d, y, z + pz * a * k + thru[2] * d]; if (landD(x, z) > -20) piling(b, x, z, -10, 7, false);
            f.beam([x, 76, z], F, [5.6, 92, 5.6], [mul(c, 0.8), c], 1.1); f.beam([x, 8, z], F, [9.5, 12, 9.5], mul(c, 0.82), 1.4); f.beam([x, 21, z], F, [8, 1.6, 8], mul(c, 0.95), 0.8); f.beam([x, 167, z], F, [8, 2.2, 8], c, 0.9); f.beam([x, 162, z], F, [6.8, 2, 6.8], mul(c, 0.86), 0.6);
            for (const y of [30, 150]) f.beam([x, y, z], F, [6.1, 1.7, 6.1], mul(IRON, 0.8), 0.3); timber(f, P(-3, 138), P(-30, 176), 3, 3.4, mul(c, 0.92), 0.6);
            b.put("metal", tube([P(5, 132), P(13, 140), P(20, 139), P(19, 133), P(16, 134)], 1.1, IRON, { nu: 6, nv: 16 }), tube([P(5, 120), P(8, 129), P(14, 137.6)], 0.9, IRON, { nu: 5, nv: 8 }), tube([P(19.4, 138), P(19.4, 131)], 0.5, IRON, { nu: 4, nv: 1 })); const l = P(19.4, 131); glass.push([ai, lantern(b, l, 0.95)]); solid.push([x, z, 10]);
        }
        // the beam: two curved timbers with a gap, blocks between, and a cap
        for (const [d, y, hw, hh, m] of [[4.2, 0, 1.9, 5, 0.94], [-4.2, 0, 1.9, 5, 0.88], [0, 6.6, 7.4, 1.3, 1.06]]) b.put("wood", ...bent((t) => { const a = at(t, y); return [a[0] + thru[0] * d, a[1], a[2] + thru[2] * d]; }, hw, hh, 24, mul(c, m), thru));
        for (let i = 1; i < 8; i++) { const p = at(i / 8); f.beam(p, F, [2.4, 3.4, 2.6], mul(c, 0.7), 0); }
        b.put("wood", f); b.put("metal", tube([[apex[0], apex[1] - 4, apex[2]], [apex[0], apex[1] - 14, apex[2]]], 0.6, IRON, { nu: 5, nv: 1 })); glass.push([ai, lantern(b, [apex[0], apex[1] - 13, apex[2]], 1.25)]); tips.push([apex[0], apex[1] - 40, apex[2]]);
        lights(b, at(0.03, 12), at(0.5, 14), -14, 18); lights(b, at(0.5, 14), at(0.97, 12), -14, 18);
        const y = flat(); for (let i = 1; i < 12; i++) { if (i === 6) continue; const a = at((i - 0.36) / 12, -6), e = at((i + 0.36) / 12, -6), m = at(i / 12, -6), h = 20, rows = 3, col = FLAG[(i + ai) % FLAG.length]; for (let r = 0; r < rows; r++) { const u0 = r / rows, u1 = (r + 1) / rows, p = (s, u) => { const q = s < 0 ? a : e; return [mixN(q[0], m[0], u), mixN(q[1], m[1], u) - h * u, mixN(q[2], m[2], u)]; }; const k = y.count; void k; y.quad(p(-1, u1), p(1, u1), p(1, u0), p(-1, u0), col, { out: thru }); } y.pin = y.pin || []; }
        const g = y.done(); for (let i = 0; i < g.t.length / 8; i++) { const r = i % 3; for (let j = 0; j < 4; j++) { const low = g.p[(i * 4 + j) * 3 + 1]; const ys = [0, 1, 2, 3].map((q) => g.p[(i * 4 + q) * 3 + 1]), mid = ys.reduce((s, v) => s + v, 0) / 4; g.t[(i * 4 + j) * 2] = j * 0.2 + i * 0.37; g.t[(i * 4 + j) * 2 + 1] = ((low < mid ? r + 1 : r) / 3) * 0.55; } } flags.push(g);
    });
    return { glass, tips };
}

/** A gateway over the way with a name on it: two built up posts, a board in a frame, iron straps, a lantern on each side. */
export function gateway(b, uv, half, glow = WARM) {
    const w = half * 2 + 40, h = w * 0.31, y = 128, X = half + 26, f = flat(), c = mul(POST, 0.98), lamps = [];
    for (const s of [1, -1]) { f.beam([s * X, (y + h + 22 - 30) / 2, 0], WORLD, [7.6, (y + h + 22 + 30) / 2, 7.6], [mul(c, 0.78), c], 1.3); f.beam([s * X, 10, 0], WORLD, [12, 14, 12], mul(c, 0.8), 1.6); f.beam([s * X, 25, 0], WORLD, [10.4, 1.8, 10.4], mul(c, 0.95), 0.9); f.beam([s * X, y + h + 23, 0], WORLD, [11, 2.4, 11], c, 1); b.put("metal", lathe([s * X, y + h + 25, 0], [[8.4, 0], [8.4, 1.4], [6, 3], [2.4, 4.6], [2.4, 7], [5.4, 9.6], [6.2, 13], [5.4, 16.4], [2.2, 19], [0, 21]], BRASS, { nu: 18 })); f.beam([s * X, SEA - 6, 0], WORLD, [8.4, 40, 8.4], mul(c, 0.5), 0); timber(f, [s * (X - 5), y - 34, 0], [s * (X - 40), y - 7, 0], 3.2, 3.6, mul(c, 0.9), 0.6); for (const q of [38, 116]) f.beam([s * X, q, 0], WORLD, [8.1, 1.7, 8.1], mul(IRON, 0.8), 0.3);
        const bx = s * (X + 7), L = [s * (X + 23), y - 12, 0]; b.put("metal", tube([[bx, y - 22, 0], [bx + s * 7, y - 9, 0], [bx + s * 15, y - 9, 0], [bx + s * 16, y - 12, 0]], 1.1, IRON, { nu: 6, nv: 12 })); b.put("lamp", place(lantern(b, L, 0.95), [0, 0, 0])); lamps.push([L[0], L[1] - 22, 0]); }
    f.beam([0, y + h / 2, 0], WORLD, [w / 2, h / 2 + 3, 4.2], mul(c, 0.7), 0.6); for (const yy of [y - 5, y + h + 5]) f.beam([0, yy, 0], WORLD, [w / 2 + 3, 5, 7.4], c, 1.2); for (const s of [1, -1]) f.beam([s * (w / 2 - 2), y + h / 2, 0], WORLD, [5, h / 2, 6.8], mul(c, 0.94), 1); f.beam([0, y + h + 13, 0], WORLD, [w / 2 + 10, 2.4, 11], light(c, 0.03), 1);
    b.put("wood", f); lights(b, [-X, y + h + 9, 9], [X, y + h + 9, 9], 5, 20); lights(b, [X, y + h + 9, -9], [-X, y + h + 9, -9], 5, 20); void glow;
    const face = flat(); for (const s of [1, -1]) face.quad([-s * (w / 2 - 6), y, s * 4.6], [s * (w / 2 - 6), y, s * 4.6], [s * (w / 2 - 6), y + h, s * 4.6], [-s * (w / 2 - 6), y + h, s * 4.6], [1, 1, 1], { out: [0, 0, s] });
    const g = face.done(); for (let s = 0; s < 2; s++) [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]].forEach((p, j) => { g.t[(s * 4 + j) * 2] = p[0]; g.t[(s * 4 + j) * 2 + 1] = p[1]; }); return { face: g, lamps };
}

/** The rowboat: lapped planks, ribs, a gunwale, two seats, oars shipped, facing +z, its middle at the water. */
export function rowboat() {
    const b = bag(), L = 56, RED = rgb("#B23A28"), half = (t) => 18 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 2.5)), 0.68) + 0.5, sheer = (t) => 9 + 8 * Math.pow(Math.abs(2 * t - 1), 2.2), P = (t, a, k = 1) => { const w = half(t) * k; return [Math.sin(a) * w, sheer(t) - Math.cos(a) * 17 * (0.55 + 0.45 * Math.min(1, w / 9)) * k, (t - 0.5) * 2 * L]; }, n = 7;
    for (let s = 0; s < n; s++) { const a0 = -Math.PI / 2 + (s * Math.PI) / n, a1 = a0 + Math.PI / n, mid = Math.abs((a0 + a1) / 2), c = mid > 1.2 ? CREAM : mid < 0.3 ? mul(RED, 0.5) : RED; for (const [k, col, flip] of [[1, c, false], [0.93, mul(CEDAR, 0.75), true]]) b.put(flip ? "wood" : "paint", surf(22, 2, (u, v) => { const q = P(u, mixN(a0, a1, v), k), out = flip ? 0 : (mid === 0 ? 0 : (a0 < 0 ? v : 1 - v) * 0.9); return [q[0] * (1 + out * 0.03), q[1] - out * 0.3, q[2]]; }, (u, v) => mul(col, 0.86 + 0.14 * v), { round: false, flip })); }
    for (const s of [1, -1]) b.put("wood", tube((t) => { const q = P(t, (s * Math.PI) / 2, 0.98); return [q[0], q[1] + 0.6, q[2]]; }, 1.5, mul(CEDAR, 1.05), { nu: 6, nv: 22 }));
    for (let i = 1; i < 8; i++) b.put("wood", tube((t) => P(i / 8, -Math.PI / 2 + Math.PI * t, 0.9), 0.8, mul(POST, 0.9), { nu: 5, nv: 10, caps: false }));
    const f = flat(); for (const z of [-24, 4, 30]) f.beam([0, 5.4, z], WORLD, [half(z / L / 2 + 0.5) * 0.92, 0.9, 5], mul(CEDAR, 0.95), 0.5); b.put("wood", f); for (const s of [1, -1]) b.put("wood", tube([[s * 5, 8, -44], [s * 7, 9.6, 34]], 1, CEDAR, { nu: 6, nv: 2 }), ell([s * 7.3, 9.9, 42], [3.6, 0.8, 11], CEDAR, { nu: 8, nv: 6 })); b.put("rope", ring([0, 3, 46], WORLD, 4.4, 1, ROPE, { nu: 5, nv: 14 })); return b;
}
void made;

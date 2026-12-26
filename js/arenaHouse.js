/* ==========================================
   Anchor Board — Tip Tide Arena from outside (Dec 26 2026): the stadium Harbor Hoops is played in, on its own island (js/parkMap.js ARENA). Eddie wants it separate, over a bridge,
   so it has to be seen from far off: the whole building IS the shot going in. Its roof is half a basketball, the ring round its top is the hoop, the net hangs from that all the way
   round in front of the walls, and the front door is the square on the backboard.
     house(k, uv)   puts it all into kit k (js/townKit.js) on its own map: 0, 0 its middle, x along its long side, the front door toward +z. uv: js/arenaArt.js's pictures.
   Everything round is measured as "s, y, d": s how far round it is (0 the front, 0.25 its +x end, 0.5 the back), y how high, d how far out from the oval ARENA.rx by ARENA.rz.
   What stops a student (js/parkMap.js WALLS, POSTS) reaches to about d 16, and |x| 180 beside the door: whatever stands further out than that hangs over their heads.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, surf, made } from "./coastSkin.js?v=9";
import { pic, wall, WHITE, STONE, NAVY, GOLD, BRASS, WARM, CREAM } from "./townKit.js?v=8";
import { ARENA } from "./parkMap.js?v=13";
const { rgb, mul, tint, mixN, unit, WORLD, TAU } = G, { rx, rz, high, ball, door } = ARENA;
const NV = mul(NAVY, 0.8), DEEP = mul(NAVY, 0.42), GD = mul(GOLD, 0.95), SNOW = rgb("#F4F0E6"), ORANGE = rgb("#E2611C"), SEAM = rgb("#2A1710"), HOOP = [1, 0.37, 0.045], MAPLE = rgb("#CB9152"), ROPE = rgb("#FBF7EC");
const RIM = { y: high + 9, d: 36, r: 18 }, NET = { y0: 20, y1: high + 5, d0: -44 };

/* ---------- round the oval ---------- */
const N = 1440, ARC = (() => { const t = [0]; for (let i = 1; i <= N; i++) { const a = ((i - 0.5) / N) * TAU; t.push(t[i - 1] + Math.hypot(rx * Math.cos(a), rz * Math.sin(a)) * (TAU / N)); } return t; })(), ROUND = ARC[N];
/** s, even steps along the wall, to the angle there. */
const turn = (s) => { const w = (((s % 1) + 1) % 1) * ROUND; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ARC[m] <= w) lo = m; else hi = m; } return ((lo + (w - ARC[lo]) / (ARC[hi] - ARC[lo])) / N) * TAU; };
const outAt = (s) => { const a = turn(s); return unit([Math.sin(a) / rx, 0, Math.cos(a) / rz]); };
const P = (s, y, d) => { const a = turn(s), n = unit([Math.sin(a) / rx, 0, Math.cos(a) / rz]); return [rx * Math.sin(a) + n[0] * d, y, rz * Math.cos(a) + n[2] * d]; };
/** How far round the wall stands x to the side of the front's middle. */
const sOf = (x) => { let lo = 0, hi = 0.25; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (rx * Math.sin(turn(m)) < x) lo = m; else hi = m; } return lo; };
/** A flat frame on the wall at s (js/townKit.js wall()): a along it, up, and out from the oval. */
const spot = (s) => { const n = outAt(s); return wall(P(s, 0, 0), [n[2], 0, -n[0]], n); };
/** A band round the building: rows of [y, d]. Going up it faces out, going in it is a top, going out it is an underside. gap: how much of s is left open at the front, each side. */
const band = (n, rows, col, gap = 0) => surf(n, rows.length - 1, (u, v) => { const r = rows[Math.round(v * (rows.length - 1))]; return P(gap + (1 - 2 * gap) * u, r[0], r[1]); }, col, { round: !gap, flip: false, keep: "all" });
/** How far out the net hangs at y: wide at the hoop, drawn in below, as a net is. */
const netD = (y) => { const v = (NET.y1 - y) / (NET.y1 - NET.y0); return RIM.d + 1 - (RIM.d + 1 - NET.d0) * v * (1.42 - 0.42 * v); };

/* ---------- frames with round corners, seen from the front ---------- */
const arc = (x, y, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), Q = Math.PI / 2;
/** A closed one, and one that stands on the ground (a doorway). */
const box4 = (hw, y0, y1, r, n) => [...arc(hw - r, y0 + r, r, -Q, 0, n), ...arc(hw - r, y1 - r, r, 0, Q, n), ...arc(-hw + r, y1 - r, r, Q, 2 * Q, n), ...arc(-hw + r, y0 + r, r, 2 * Q, 3 * Q, n)];
const gate = (hw, top, r, n, y0 = 0) => [[hw, y0], ...arc(hw - r, top - r, r, 0, Q, n), ...arc(-hw + r, top - r, r, Q, 2 * Q, n), [-hw, y0]];
/** The frame between two such lines: its face at zf, its outer side back to zo, its inner side back to zi. at: from here to the building's map. */
function frame(f, O, I, zf, zo, zi, c, { closed = false, at = (x, y, z) => [x, y, z], out = [0, 0, 1], side = c } = {}) {
    const n = O.length, dir = (x, y) => { const a = at(0, 0, 0), b = at(x, y, 0); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, [a, b, p, q] = [O[i], O[j], I[i], I[j]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01) continue; const e = [b[1] - a[1], a[0] - b[0]], s = e[0] * (a[0] + b[0] - p[0] - q[0]) + e[1] * (a[1] + b[1] - p[1] - q[1]) < 0 ? -1 : 1;
        f.quad(at(...a, zf), at(...b, zf), at(...q, zf), at(...p, zf), c, { out }); if (zo !== null) f.quad(at(...a, zf), at(...b, zf), at(...b, zo), at(...a, zo), side, { out: dir(e[0] * s, e[1] * s) }); if (zi !== null) f.quad(at(...p, zf), at(...q, zf), at(...q, zi), at(...p, zi), side, { out: dir(-e[0] * s, -e[1] * s) }); }
}

/** Lacquer and enamel: a surface with no marks on it. */
const clean = (g) => made("smooth", g.done ? g.done() : g, 0.5);

/* ---------- the ball: what is not on a real one is not on this one ---------- */
function roof(k, R) {
    const y0 = high + 2, on = (d, o = 0) => { const p = [d[0] * rx, d[1] * ball, d[2] * rz], n = unit([d[0] / rx, d[1] / ball, d[2] / rz]); return [p[0] + n[0] * o, y0 + p[1] + n[1] * o, p[2] + n[2] * o]; };
    const nu = [104, 80, 52][R], nv = [22, 16, 11][R], lo = mul(ORANGE, 0.72), hi = tint(ORANGE, rgb("#FF9A4A"), 0.22);
    k.b.put("sand", made("cloth", surf(nu, nv, (u, v) => { const b = v * Q, a = turn(u); return on([Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]); }, (u, v) => tint(lo, hi, G.smooth(v * 2.2)), { flip: false, keep: "all" }), 330));
    // its seams: two rings round the whole ball and a curve on each side, the ball a little turned, as it is when it drops
    const F = G.turned(WORLD, [0, 34, 0]), T = G.turned(F, [0, 0, 24]), dirOf = (p) => unit(G.at([0, 0, 0], T, ...p)), rings = [(t) => [0, Math.cos(t), Math.sin(t)], (t) => [Math.cos(t), 0, Math.sin(t)], ...[1, -1].map((s) => (t) => [s * (0.6 + 0.13 * Math.cos(2 * t)), 0.8 * Math.sin(t), 0.8 * Math.cos(t)])];
    const r = [9, 9.5, 11][R]; for (const g of rings) { const M = 240, pts = Array.from({ length: M }, (_, i) => dirOf(g((i / M) * TAU))), up = pts.map((d) => d[1] > -0.03); let st = up.findIndex((v, i) => v && !up[(i + M - 1) % M]); const whole = st < 0; if (whole) st = 0; if (whole && !up[0]) continue; let n = 0; while (n < M && up[(st + n) % M]) n++; const w = whole ? M : n - 1; k.b.put("rope", made("smooth", tube((t) => { const x = st + t * w, i = Math.floor(x), e = x - i; return on(unit(G.lerp(pts[i % M], pts[(i + 1) % M], e)), R > 1 ? 0 : -3.5); }, r, SEAM, { nu: 5, nv: raw(Math.round((w / M) * [84, 60, 46][R])), caps: false, loop: whole, hint: [0.01, 1, 0.02] }))); }
}
/** js/shape3d.js makes fewer steps on a slow device; what was already counted for that device goes in through here. */
let FINE = 1; const raw = (n) => Math.round(n / FINE);

/* ---------- the hoop and the net ---------- */
function hoop(k, R) {
    const n = [136, 96, 60][R], round = (y, d) => (t) => P(t, y, d);
    k.b.put("lamp", tube(round(RIM.y, RIM.d), RIM.r, HOOP, { nu: raw([9, 8, 6][R]), nv: raw(n), loop: true, hint: [0, 1, 0] }));
    k.b.put("lamp", tube(round(RIM.y - 21, RIM.d - 16), 3.4, WARM, { nu: 4, nv: raw(n), loop: true, hint: [0, 1, 0] }));
    // what holds it: a bracket every few steps
    const f = flat(), m = [56, 48, 24][R]; for (let i = 0; i < m; i++) { const W = spot((i + 0.5) / m); W.box(f, -5, high - 18, 3, 5, high + 3, RIM.d - 4, SNOW, 0); } k.b.put("paint", f);
}
function net(k, R, inside) {
    const M = [44, 44, 32][R], H = [7, 7, 6][R], y = (r) => mixN(NET.y1, NET.y0, Math.pow(r / H, 0.94)), node = (j, e, r) => P((j + (e * r) / 2) / M, y(r), netD(y(r)));
    // each strand runs from the hoop to the foot, left out where it would go through the door's board or a way out: there it ends just inside them
    for (let j = 0; j < M; j++) for (const e of [1, -1]) {
        const knots = Array.from({ length: H + 1 }, (_, r) => node(j, e, r)), at = (r) => { const i = Math.min(H - 1, Math.floor(r)); return G.lerp(knots[i], knots[i + 1], r - i); }, edge = (a, b) => { for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (inside(at(m))) b = m; else a = m; } return b; }, step = 0.125; let from = inside(at(0)) ? null : 0;
        for (let r = step; r <= H; r += step) { const was = inside(at(r - step)), now = inside(at(r)); if (was && !now) from = edge(r, r - step); if (from !== null && ((!was && now) || (r === H && !now))) { const to = now ? edge(r - step, r) : H, pts = [at(from)]; for (let i = Math.floor(from) + 1; i < to; i++) pts.push(knots[i]); pts.push(at(to)); const n = pts.length - 1; k.b.put("rope", made("rope", tube((t) => { const x = Math.min(1, Math.max(0, t)) * n, i = Math.min(n - 1, Math.floor(x)); return G.lerp(pts[i], pts[i + 1], x - i); }, 6, ROPE, { nu: [5, 4, 4][R], nv: n, caps: false, hint: outAt(j / M) }), 26)); from = null; } }
    }
    const n = [100, 76, 48][R], g0 = sOf(CHEEK - 6); k.b.put("rope", made("rope", tube((t) => P(g0 + (1 - 2 * g0) * t, NET.y0, NET.d0), 7, ROPE, { nu: [6, 5, 4][R], nv: raw(n), caps: false, hint: [0, 1, 0] }), 26));
    if (R === 0) for (let j = 0; j < M; j++) for (let r = 1; r < H; r++) { const p = node(j, 1, r); if (!inside(p)) k.b.put("rope", lathe([p[0], p[1], p[2]], [[0, -11], [9.4, -2], [9.4, 3], [0, 11]], ROPE, { nu: 5 })); }
}

/* ---------- the wall behind the net ---------- */
function walls(k, uv, R) {
    const n = [72, 60, 44][R], gap = sOf(164), g = (rows, c, q = gap) => band(n, rows, c, q), S = SNOW;
    k.b.put("stone", g([[0, -26], [13, -26]], mul(STONE, 0.9)), g([[13, -26], [13, -84]], mul(STONE, 1.05)), g([[13, -80], [30, -80]], mul(STONE, 0.7)), g([[30, -80], [30, -92]], mul(STONE, 0.9)));
    k.b.put("smooth", ...[g([[158, -76], [158, -58]], mul(S, 0.7)), g([[158, -58], [176, -56]], S), g([[176, -56], [176, -72]], S), band(n, [[176, -68], [206, -57.9], [262, -39], [318, -20]], (u, v) => mul(NAVY, [2.1, 1.35, 0.95, 0.75][Math.round(v * 3)]), gap), g([[318, -20], [318, -10]], mul(S, 0.6)), g([[334, -10], [334, -22]], S)].map(clean));
    k.b.put("lamp", g([[319, -13], [333, -13]], mul(WARM, 0.92)), g([[176, -57], [180, -58.5]], WARM), g([[180, -58.5], [180, -66.8]], WARM)); k.b.put("smooth", ...[g([[334, -14], [350, -14]], NV), g([[350, -14], [350, -2]], S), g([[350, -2], [high, 8]], S), band(n, [[high, 8], [high, -30]], NV)].map(clean));
    // the concourse: a picture of it, lit, four times round, with posts between its panes
    const panes = [40, 32, 24][R], tiles = 4, each = panes / tiles, f = flat(); for (let i = 0; i < panes; i++) { const s0 = gap + ((1 - 2 * gap) * i) / panes, s1 = gap + ((1 - 2 * gap) * (i + 1)) / panes, u = (q) => mixN(uv.hall.u0, uv.hall.u1, q / each), j = i % each; pic(k.faces, { ...uv.hall, u0: u(j), u1: u(j + 1) }, P(s0, 28, -86), P(s1, 28, -86), P(s1, 159, -72), P(s0, 159, -72), outAt((s0 + s1) / 2)); }
    const posts = panes * (R > 1 ? 1 : 2); for (let i = 0; i <= posts; i++) { const W = spot(gap + ((1 - 2 * gap) * i) / posts), big = i % (posts / panes) === 0; slant(f, W, big ? 5 : 1.6, 28, -86, 160, -72, big ? 7 : 3, big ? S : NV); }
    if (R < 2) k.b.put("paint", g([[108, -73.5], [112, -73]], NV));
    // ribs up the navy, one behind every step of the net
    const ribs = [132, 88, 44][R]; for (let i = 0; i < ribs; i++) { const s = (i + 0.5) / ribs; if (s > gap && s < 1 - gap) slant(f, spot(s), 2.6, 176, -68, 318, -20, 5, mul(tint(NAVY, SNOW, 0.16), 0.95)); } k.b.put("paint", f);
}
/** A thin rib on the wall W from (y0, d0) up to (y1, d1), hw half as wide, standing t out. */
function slant(f, W, hw, y0, d0, y1, d1, t, c) { const q = (a, y, d) => W.pt(a, y, d), d2 = mul(c, 0.4); f.quad(q(-hw, y0, d0 + t), q(hw, y0, d0 + t), q(hw, y1, d1 + t), q(-hw, y1, d1 + t), c, { out: W.out }); for (const e of [1, -1]) f.quad(q(e * hw, y0, d0 - 2), q(e * hw, y0, d0 + t), q(e * hw, y1, d1 + t), q(e * hw, y1, d1 - 2), d2, { out: [W.F[0][0] * e, 0, W.F[0][2] * e] }); }

/* ---------- cloth in frames, hung from the hoop in front of the net ---------- */
function banner(k, uv, s, w = 118, h = 206.5, yc = 240) {
    const W = spot(s), d = RIM.d + 14, f = flat(), m = flat(), a = w / 2, y0 = yc - h / 2, y1 = yc + h / 2; W.box(f, -a - 3, y0 - 3, d - 3, a + 3, y1 + 3, d, NV, 0); pic(k.faces, uv, W.pt(-a, y0, d + 0.8), W.pt(a, y0, d + 0.8), W.pt(a, y1, d + 0.8), W.pt(-a, y1, d + 0.8), W.out);
    for (const y of [y0 - 4, y1 + 4]) W.box(m, -a - 9, y - 3.4, d - 8, a + 9, y + 3.4, d + 3, BRASS, 0); for (const e of [1, -1]) { W.box(m, e * (a - 14) - 1.6, y1 + 6, d - 7, e * (a - 14) + 1.6, RIM.y - 3, d - 4, BRASS, 0); W.box(m, e * (a - 14) - 1.8, y0 - 6, -60, e * (a - 14) + 1.8, y0 - 2, d - 4, BRASS, 0); } k.b.put("paint", f).put("metal", m);
}

/* ---------- a small way out, at the ends and the back ---------- */
function exit(k, uv, s) {
    const W = spot(s), f = flat(), g = flat(), l = flat(), o = (x, y, z) => W.pt(x, y, z), O = gate(98, 178, 14, 3), I = gate(80, 160, 8, 3); frame(f, O, I, 8, -80, -34, SNOW, { at: o, out: W.out }); W.box(f, -82, 0, -40, 82, 162, -34, NV, 0);
    for (const e of [1, -1]) { W.box(g, e * 40 - 34, 34, -34, e * 40 + 34, 104, -32.6, mul(NAVY, 1.7), 0); W.box(g, e * 9 - 2, 44, -34, e * 9 + 2, 78, -29, BRASS, 0); const q = uv.hall, u = 0.14 + 0.09 * (e + 1), at = (x) => mixN(q.u0, q.u1, u + x); pic(k.faces, { u0: at(0), u1: at(0.09), v0: mixN(q.v0, q.v1, 0.24), v1: mixN(q.v0, q.v1, 0.7) }, o(e * 40 - 28, 52, -32), o(e * 40 + 28, 52, -32), o(e * 40 + 28, 98, -32), o(e * 40 - 28, 98, -32), W.out); } W.box(g, -1.2, 0, -34, 1.2, 122, -31, GD, 0); W.box(l, -76, 150, -33, 76, 154, -28, WARM, 0);
    frame(g, gate(82, 162, 9, 3), gate(77, 157, 6, 3), 11, 6, -34, GD, { at: o, out: W.out, side: mul(NAVY, 1.3) }); pic(k.faces, uv.name, o(-76, 124, -33.2), o(76, 124, -33.2), o(76, 146.8, -33.2), o(-76, 146.8, -33.2), W.out); k.b.put("lamp", l).put("smooth", clean(f), clean(g));
}

/* ---------- the front door: the backboard, its square the way in ---------- */
const BOARD = { hw: 282, y0: 150, y1: 374, z: 606, back: 455 }, CHEEK = 178;
function front(k, uv, R) {
    const w = door.w, h = door.h, end = door.out - door.deep, f = flat(), g = flat(), l = flat(), s = flat(), e4 = flat(), n = [5, 4, 3][R], T = (q, x0, y0, z0, x1, y1, z1, c) => q.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, 0), B = BOARD;
    // the board: white round its edge, deep blue glass in it
    const open = (hw, y0, y1, r) => [[w + 14, y0], ...box4(hw, y0, y1, r, n), [-w - 14, y0]]; frame(e4, open(B.hw, B.y0, B.y1, 36), open(B.hw - 17, B.y0 + 17, B.y1 - 17, 19), B.z, B.back, B.z - 10, SNOW, { side: mul(SNOW, 0.94) }); const F = (x0, y0, x1, y1) => { const lo = mul(NAVY, 0.5), hi = mul(NAVY, 1.05), c = (y) => tint(lo, hi, (y - B.y0) / (B.y1 - B.y0)); s.quad([x0, y0, B.z - 7], [x1, y0, B.z - 7], [x1, y1, B.z - 7], [x0, y1, B.z - 7], [c(y0), c(y0), c(y1), c(y1)], { out: [0, 0, 1] }); }; for (const e of [1, -1]) F(e > 0 ? w + 12 : -B.hw + 12, B.y0 + 12, e > 0 ? B.hw - 12 : -w - 12, B.y1 - 12); F(-w - 12, h + 10, w + 12, B.y1 - 12);
    // the square: gold, with a line of light round it, standing out past the board
    frame(g, gate(w + 20, h + 20, 12, n), gate(w + 12, h + 12, 8, n), door.out - 4, B.z - 10, door.out - 9, GD); frame(l, gate(w + 12, h + 12, 8, n), gate(w + 8, h + 8, 6, n), door.out - 8, null, null, CREAM); frame(g, gate(w + 8, h + 8, 6, n), gate(w, h, 3, n), door.out, door.out - 9, 598, GD); frame(e4, gate(w + 29, h + 28, 16, n), gate(w + 20, h + 20, 12, n), B.z + 8, B.z - 10, null, SNOW);
    for (const e of [1, -1]) { T(s, e * B.hw - 1.4, B.y0 + 38, B.back + 34, e * B.hw + 1.4, B.y1 - 38, B.z - 22, NV); T(l, e * B.hw - 2, B.y0 + 50, B.z - 36, e * B.hw + 2.2, B.y1 - 50, B.z - 32, WARM); }
    // what it stands on
    for (const e of [1, -1]) { const a = e > 0 ? w + 1 : -CHEEK, b = e > 0 ? CHEEK : -w - 1; T(f, a, 0, 430, b, B.y0 + 8, B.z - 2, SNOW); T(s, e > 0 ? w + 32 : -CHEEK + 8, 30, B.z - 3, e > 0 ? CHEEK - 8 : -w - 32, B.y0 - 8, B.z, NV); k.b.put("stone", flat().beam([e * ((CHEEK + w) / 2 + 3), 9, 519], WORLD, [(CHEEK - w) / 2 + 2, 13, 92], mul(STONE, 0.95), 1.4, { low: false }));
        T(s, e * CHEEK - 1.2, 34, 480, e * CHEEK + 1.2, B.y0 - 14, B.z - 26, NV); for (const x of [0.32, 0.72]) k.b.put("lamp", lathe([e * mixN(CHEEK, B.hw, x), B.y0 - 1.4, 560], [[0, 0], [9, 0], [10, 1.6]], WARM, { nu: raw([14, 10, 8][R]) })); }
    // the way in
    const z0 = end - 4, z1 = 602, wallC = [mul(NAVY, 0.4), mul(NAVY, 0.75)]; for (const e of [1, -1]) s.quad([e * w, 0, z0], [e * w, 0, z1], [e * w, h, z1], [e * w, h, z0], [wallC[0], wallC[0], wallC[1], wallC[1]], { out: [-e, 0, 0] }); s.quad([-w, h, z0], [w, h, z0], [w, h, z1], [-w, h, z1], mul(NAVY, 1.3), { out: [0, -1, 0] });
    for (let i = 0; i < 12; i++) { const a = -w + (i * w) / 6, m = R > 1 ? 1 : 3, L = door.out - 3 - z0, z = (j) => z0 + clampN((j + (i % 2) / 2) / m) * L; for (let j = i % 2 ? -1 : 0; j < m; j++) if (z(j + 1) > z(j)) s.quad([a, 1.6, z(j)], [a + w / 6 - 0.7, 1.6, z(j)], [a + w / 6 - 0.7, 1.6, z(j + 1) - 0.7], [a, 1.6, z(j + 1) - 0.7], mul(MAPLE, 1.25 + 0.3 * (((i * 7 + j * 5) % 9) / 9)), { out: [0, 1, 0] }); } s.quad([-w, 1.1, z0], [w, 1.1, z0], [w, 1.1, door.out - 3], [-w, 1.1, door.out - 3], mul(MAPLE, 0.3), { out: [0, 1, 0] }); T(g, -w, -1, door.out - 4, w, 2.4, door.out, BRASS);
    for (const [i, z] of [586, 552, 518].entries()) frame(i % 2 ? e4 : g, gate(w + 1, h + 1, 4, 2), gate(w - 8, h - 8, 4, 2), z + 4, null, z - 4, i % 2 ? SNOW : GD);
    for (const e of [1, -1]) { T(l, e * (w - 4) - 2, 3, z0 + 8, e * (w - 4) + 2, 8, z1 - 8, WARM); T(l, e * 62 - 3, h - 4, z0 + 8, e * 62 + 3, h - 1, z1 - 4, CREAM); }
    // the doors at its end: glass, and the court behind them
    k.rooms.push({ at: [[-w, 1.6, end], [w, 1.6, end], [w, h, end], [-w, h, end]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-270, 270, -48, 290], deep: 70, lit: 1.6 });
    const D = mul(GOLD, 0.6); for (const x of [-w + 4, -48, 48, w - 4]) T(g, x - 2.4, 1, end - 1, x + 2.4, h, end + 6, D); T(g, -w, 170, end - 1, w, 175, end + 7, D); T(g, -w, 1, end - 1, w, 11, end + 5, D); for (const e of [1, -1]) T(g, e * 55 - 1.5, 66, end + 6, e * 55 + 1.5, 106, end + 10, D);
    // the name in light
    const y = 305, W = 250, H = 37.5; frame(g, box4(W + 17, y - H - 15, y + H + 15, 14, 3), box4(W + 13, y - H - 11, y + H + 11, 10, 3), B.z + 12, B.z - 8, B.z + 5, GD, { closed: true }); frame(s, box4(W + 14, y - H - 12, y + H + 12, 11, 3), box4(W, y - H, y + H, 1, 3), B.z + 6, null, B.z + 1, mul(NAVY, 0.45), { closed: true }); pic(k.faces, uv.name, [-W, y - H, B.z + 3], [W, y - H, B.z + 3], [W, y + H, B.z + 3], [-W, y + H, B.z + 3], [0, 0, 1]);
    const nb = [22, 18, 12][R], nh = [4, 3, 2][R], bulb = (x, q, i) => k.b.put("lamp", ell([x, q, B.z + 6], [3.9, 3.9, 4.4], i % 2 ? CREAM : WARM, { nu: 5, nv: 3 })); for (let i = 0; i <= nb; i++) for (const e of [1, -1]) bulb(-W - 6 + ((2 * W + 12) * i) / nb, y + e * (H + 6.5), i); for (let i = 1; i < nh; i++) for (const e of [1, -1]) bulb(e * (W + 6.5), y - H - 6 + ((2 * H + 12) * i) / nh, i);
    k.b.put("paint", f).put("lamp", l).put("smooth", clean(g), clean(s), clean(e4));
    // a ball on each side of the square
    for (const e of [1, -1]) disc(k, [e * 214, 206, B.z - 4], 33, R);
    crest(k, [0, RIM.y + 2, RIM.d + rz + 30], 50, R);
}
/** Half a ball standing out of a board, its seams on it. */
function disc(k, o, r, R) {
    const on = (x, y, up = 0) => { const q = Math.min(1, Math.hypot(x, y)), z = Math.sqrt(1 - q * q); return [o[0] + x * (r + up), o[1] + y * (r + up), o[2] + z * (r + up) * 0.62]; }, line = (fn) => k.b.put("smooth", tube((t) => on(...fn(t), 0.4), 1.5, SEAM, { nu: 5, nv: raw([10, 9, 8][R]), caps: false }));
    k.b.put("sand", made("cloth", surf([22, 18, 16][R], [6, 5, 4][R], (u, v) => { const b = v * Q, a = u * TAU; return on(Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a)); }, tint(ORANGE, rgb("#FF9A4A"), 0.2), { flip: true, keep: "all" }), 60)); const c = Math.cos(0.4), q = Math.sin(0.4), rot = (x, y) => [x * c - y * q, x * q + y * c];
    line((t) => rot(0, 2 * t - 1)); line((t) => rot(2 * t - 1, 0)); for (const e of [1, -1]) line((t) => { const a = (t - 0.5) * 2.2; return rot(e * (1.08 - 0.68 * Math.cos(a * 0.95)), Math.sin(a) * 0.86); });
}
const clampN = (v) => G.clamp(v, 0, 1);
/** The badge on the hoop over the door: an anchor whose ring is a ball. */
function crest(k, [x, y, z], r, R) {
    const nu = raw([32, 24, 16][R]), F = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; k.b.put("metal", lathe([x, y, z], [[r - 5, -44], [r - 5, -8], [r - 5, -8], [r, -7], [r, 4], [r - 2, 7], [r - 7, 7], [r - 8, 3]], (u, v) => (v < 0.2 ? NV : GD), { nu, F })); k.b.put("smooth", lathe([x, y, z], [[r - 7.5, 3], [0, 3]], NV, { nu, F }));
    const p = (a, b, d = 6) => [x + a * r, y + b * r, z + d], t = (pts, w, nv) => k.b.put("paint", tube(pts, w, SNOW, { nu: 6, nv: raw(nv) })); t([p(0, 0.3), p(0, -0.56)], r * 0.075, 1); t([p(-0.26, 0.14), p(0.26, 0.14)], r * 0.06, 1); t([p(-0.5, -0.12), p(-0.38, -0.42), p(0, -0.6), p(0.38, -0.42), p(0.5, -0.12)], r * 0.07, [12, 10, 7][R]);
    for (const e of [1, -1]) k.b.put("paint", flat().quad(p(e * 0.5, 0.06, 9), p(e * 0.62, -0.18, 9), p(e * 0.36, -0.14, 9), p(e * 0.36, -0.14, 9), SNOW, { out: [0, 0, 1] })); k.b.put("cloth", ell(p(0, 0.47, 5), [r * 0.2, r * 0.2, r * 0.12], tint(ORANGE, rgb("#FF9A4A"), 0.4), { nu: raw([14, 10, 6][R]), nv: raw([8, 6, 4][R]) }));
}

export function house(k, uv) {
    FINE = G.points(1000, 1) / 1000; const R = FINE > 0.7 ? 0 : FINE > 0.42 ? 1 : 2, back = [0.25, 0.5, 0.75], outs = back.map(spot);
    const inside = (p) => { const x = Math.abs(p[0]); if (p[2] > 0 && ((x < BOARD.hw - 6 && p[1] > BOARD.y0 + 4) || x < CHEEK - 4)) return true; return outs.some((W) => { const q = [p[0] - W.pt(0, 0, 0)[0], p[2] - W.pt(0, 0, 0)[2]], a = Math.abs(q[0] * W.F[0][0] + q[1] * W.F[0][2]), d = q[0] * W.out[0] + q[1] * W.out[2]; return a < 91 && p[1] < 171 && Math.abs(d) < 120; }); };
    roof(k, R); walls(k, uv, R); hoop(k, R); net(k, R, inside); front(k, uv, R); back.forEach((s) => exit(k, uv, s));
    const near = sOf(372), far = sOf(530); banner(k, uv.b1, -near); banner(k, uv.b2, near); banner(k, uv.b3, -far); banner(k, uv.b4, far); for (const [i, s] of [0.195, 0.41, 0.59, 0.805].entries()) banner(k, uv["b" + ((i % 4) + 1)], s);
    // light in the air: soft ones over the door and under the board, real ones where a student stands
    k.shines.push([0, 305, BOARD.z + 30, 560, mul(WARM, 0.09)], [0, 150, 640, 300, mul(WARM, 0.07)], [-230, 140, 575, 120, mul(WARM, 0.14)], [230, 140, 575, 120, mul(WARM, 0.14)]);
    k.lights.push([0, 150, 575, 0.8], [-215, 130, 600, 0.6], [215, 130, 600, 0.6]);
}

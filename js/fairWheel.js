/* Anchor Board (Dec 24 2026, QUEUE 387): the big wheel at the north end of the midway and the sea carousel on its round plaza. What each place gives is in js/fairWorld.js.
   Built to turn later: wheelRim() is everything that goes round, made round its own hub at 0, 0, 0 (turn it about z); gondola(i) hangs from its own pivot at 0, 0, 0 and stays level, and pivotOf(i, turn)
   says where that pivot is; wheelFrame() stands still. carouselTop(turn) is all of the carousel that goes round, about y; carouselBase() stands still; riderOf(slot, turn) says where a creature and its rider are. */
import * as G from "./shape3d.js?v=2";
import { tube, lathe, ell, ring, surf } from "./coastSkin.js?v=10";
import { flat, atOnce } from "./fairSkin.js?v=7";
import { kit, into, signArt, post, lapped, timber, pic, NAVY, BRASS, WARM, CREAM, STONE, CEDAR, IRON, dice, worn } from "./townKit.js?v=9";
import { WHEEL, CAROUSEL } from "./fairPlan.js?v=1";
import { HUE, AMBERLIT, MILK, mood, setIn, bead, dot, stud, beads, litSign, bar, mast, canopy, twist, pickets, tub, sit, astride, SEAT, RIDE, CREATURE, boatBench, board, tall, panel } from "./fairWheelParts.js?v=7";
const { rgb, tint, light, mul, turned, WORLD, TAU, D2R, mixN } = G;

export const art = (names) => ({
    wheel: signArt(names, 720, 136, "THE BIG WHEEL", { size: 0.68 }), sea: signArt(names, 900, 146, "SEA CAROUSEL", { size: 0.7, bg: ["#1B4A92", "#0B2356"], edge: "#E9AE3C" }),
    b0: board(names, "shell"), b1: board(names, "boat"), b2: board(names, "star"), b3: board(names, "whale"), d0: tall(names, "light"), d1: tall(names, "jelly"), d2: tall(names, "kelp"),
});

/* ==================== the big wheel ==================== */
export const N = 14, TURN = 0;   // gondolas; how far round it stands in the pictures (radians): at 0 one gondola is right at the platform
const HUB = WHEEL.hub, OUT = WHEEL.r, IN = 304, PIV = 316, ZF = -12, ZB = -56, GZ = 37, STEEL = HUE.steel, UP = [[1, 0, 0], [0, 0, -1], [0, 1, 0]], FRONT = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];   // UP: a ring standing up; FRONT: a turned shape whose axis points south
const W = (a, r, z, w = 0) => [r * Math.sin(a) + w * Math.cos(a), r * Math.cos(a) - w * Math.sin(a), z], angle = (i) => ((i + N / 2) * TAU) / N;
/** Where gondola i's pivot is, on the wheel's own ground (its middle at 0, 0), when the wheel has turned that far. */
export const pivotOf = (i, turn = TURN) => { const p = W(angle(i) + turn, PIV, GZ); return [p[0], HUB + p[1], p[2]]; };
export const wheelRim = () => atOnce(rimOf());
function* rimOf() {
    const k = kit(), b = k.b, M = N * 4, step = TAU / M;
    for (const z of [ZF, ZB]) {
        b.put("paint", ring([0, 0, z], UP, OUT, 3, STEEL, { nu: 6, nv: 84 }), ring([0, 0, z], UP, IN, 2.3, STEEL, { nu: 5, nv: 84 }), ring([0, 0, z], UP, 174, 1.7, STEEL, { nu: 4, nv: M }));
        for (let i = 0; i < M; i++) { const a = i * step; bar(b, W(a, OUT, z), W(a + step / 2, IN, z), 1.15); bar(b, W(a + step / 2, IN, z), W(a + step, OUT, z), 1.15); }
    }
    for (let i = 0; i < M; i++) { const a = i * step; bar(b, W(a, OUT, ZF), W(a, OUT, ZB), 1.3); bar(b, W(a, OUT, i % 2 ? ZF : ZB), W(a + step, OUT, i % 2 ? ZB : ZF), 0.8); if (i % 2) bar(b, W(a, IN, ZF), W(a, IN, ZB), 1); }
    const wide = (r) => mixN(4, 10, (r - 40) / (IN - 40)), n = 9;
    yield; for (let i = 0; i < N; i++) {
        if (i === 5 || i === 10) yield; const a = angle(i), a2 = a + TAU / N; for (const z of [ZF, ZB]) {
            for (const s of [1, -1]) bar(b, W(a, 40, z, s * wide(40)), W(a, IN, z, s * wide(IN)), 1.8, STEEL, 5); for (let j = 0; j < n; j++) { const r0 = mixN(48, IN, j / n), r1 = mixN(48, IN, (j + 1) / n), s = j % 2 ? 1 : -1; bar(b, W(a, r0, z, s * wide(r0)), W(a, r1, z, -s * wide(r1)), 0.9, STEEL, 4); }
            bar(b, W(a, 46, z), W(a2, IN, z), 0.6, mul(STEEL, 0.9), 3); bar(b, W(a2, 46, z), W(a, IN, z), 0.6, mul(STEEL, 0.9), 3);
        }
        for (const r of [120, 174, 240]) bar(b, W(a, r, ZF), W(a, r, ZB), 1.1); bar(b, W(a, 120, ZF), W(a, 174, ZB), 0.8); bar(b, W(a, 174, ZB), W(a, 240, ZF), 0.8);
        // the pivot: a shaft right through both rims, out to the front of its gondola
        for (const z of [ZF, ZB]) { for (const s of [1, -1]) { bar(b, W(a, PIV, z), W(a + s * step * 0.5, IN, z), 1.7); bar(b, W(a, PIV, z), W(a + s * step * 0.34, OUT, z), 1.7); } b.put("metal", lathe(W(a, PIV, z), [[7, -4], [7.4, 3], [6, 4.4], [0, 4.4]], BRASS, { nu: 9, F: FRONT })); } b.put("metal", tube([W(a, PIV, ZB - 5), W(a, PIV, GZ + 47)], 2.3, IRON, { nu: 6, nv: 1, caps: false }));
        // bulbs down the spoke, thicker toward the rim, and a string swinging from spoke to spoke like petals
        for (let j = 0; j < 13; j++) { const p = W(a, mixN(66, 290, j / 12), ZF + 4); dot(b, p, j % 4 === 3 ? AMBERLIT : MILK, 2.3 + 0.06 * j); } const petal = (t) => W(a + (TAU / N) * t, 292 - 92 * Math.sin(Math.PI * t), ZF + 2.5); b.put("metal", tube(petal, 0.55, IRON, { nu: 3, nv: 10, caps: false })); for (let j = 1; j < 10; j++) dot(b, petal(j / 10), j === 5 ? WARM : AMBERLIT, j === 5 ? 3.2 : 2.2);
    }
    yield; beads(b, (t) => W(t * TAU, OUT, ZF + 5), M * 2, 3, { far: true }); beads(b, (t) => W(t * TAU, IN, ZF + 4), M, 2.2, { far: true }); beads(b, (t) => W(t * TAU, OUT + 1, ZB - 4), M, 3, { far: true }); beads(b, (t) => W(t * TAU, 174, ZF + 3), M, 2.2, { far: true });
    // the hub: a navy drum between two gold-edged plates the spokes are bolted to
    b.put("smooth", lathe([0, 0, 0], [[30, ZB - 8], [30, ZF + 8]], HUE.navy, { nu: 28, F: FRONT })); for (const z of [ZF, ZB]) b.put("smooth", lathe([0, 0, z], [[24, -5], [48, -5], [50, -3], [50, 3], [48, 5], [24, 5]], mul(HUE.navy, 1.15), { nu: 36, F: FRONT })); for (const z of [ZF + 5, ZB - 5]) b.put("metal", ring([0, 0, z], UP, 47.6, 1.5, BRASS, { nu: 5, nv: 30 })); for (let i = 0; i < N; i++) for (const s of [1, -1]) b.put("metal", stud(W(angle(i), 40, ZF + 5.4, s * 4), [1.7, 1.7, 1.2], BRASS));
    b.put("metal", lathe([0, 0, 0], [[12, -112], [12, 104]], mul(IRON, 1.3), { nu: 16, F: FRONT })); const D = mood.dusk, m = D ? N * 4 : N * 2; for (let i = 0; i < m; i++) k.shines.push([...W((i * TAU) / m, OUT, ZF + 9), D ? 50 : 58, mul(WARM, D ? 0.17 : 0.09)]); if (D) for (let i = 0; i < N; i++) { const a = angle(i); for (const r of [110, 174, 236]) k.shines.push([...W(a, r, ZF + 9), 44, mul(WARM, 0.11)]); k.shines.push([...W(a + TAU / N / 2, 200, ZF + 8), 40, mul(WARM, 0.15)]); } return k;
}
const COATS = [HUE.navy, HUE.coral, HUE.amber, HUE.teal];
/** Gondola i, its pivot at 0: a round tub with a bench all round inside, six thin posts, a striped canopy. Floor 84 down, bottom 90 down. */
export function gondola(i) {
    const k = kit(), b = k.b, c = COATS[i % 4], cream = HUE.cream, wood = mul(CEDAR, 1);
    b.put("smooth", lathe([0, 0, 0], [[0, -90], [18, -90], [30, -87.6], [36.6, -80.6], [39.4, -71]], c, { nu: 22 }), lathe([0, 0, 0], [[39.5, -71], [40.2, -57.4]], cream, { nu: 22 }), lathe([0, 0, 0], [[38.2, -57], [37, -84], [0, -84]], mul(cream, 0.78), { nu: 20 })); b.put("wood", lathe([0, 0, 0], [[37.4, -69], [21.5, -69], [21.5, -84]], wood, { nu: 20 }));
    b.put("metal", ring([0, -71, 0], WORLD, 39.8, 1.1, BRASS, { nu: 4, nv: 22 }), ring([0, -56.4, 0], WORLD, 39.6, 1.9, BRASS, { nu: 5, nv: 22 }), lathe([0, 0, 0], [[8, -91.6], [8, -90], [0, -90]].reverse().map(([r, y]) => [r, -181.6 - y + 90]), BRASS, { nu: 8 }));
    for (let j = 0; j < 12; j++) { const a = ((j + 0.5) * TAU) / 12; b.put("smooth", G.place(stud([0, 0, 0], [3.6, 3.6, 1.1], j % 2 ? BRASS : c), [39.9 * Math.sin(a), -64.2, 39.9 * Math.cos(a)], turned(WORLD, [0, a / D2R, 0]))); }
    for (let j = 0; j < 6; j++) { const a = ((j + 0.5) * TAU) / 6; bar(b, [38.6 * Math.sin(a), -56, 38.6 * Math.cos(a)], [41 * Math.sin(a), 5, 41 * Math.cos(a)], 1.25, STEEL, 5); } canopy(k, { r: 45, y0: 4, y1: 30, r1: 2, gores: 12, cols: [c, cream], hang: 8, nv: 3, hem: 4, fine: 1 }); b.put("metal", lathe([0, 0, 0], [[3, 29], [1.2, 32], [2.8, 35.4], [0, 39.4]], BRASS, { nu: 7 }));
    b.put("metal", lathe([0, 0, 46.6], [[7.6, -0.6], [7.8, 1], [5.6, 2.2], [5, 1.4]], BRASS, { nu: 12, F: FRONT })); b.put("smooth", stud([0, 0, 48], [5.6, 5.6, 1.4], c)); for (let j = 0; j < 12; j++) { const a = (j * TAU) / 12; dot(b, [46.8 * Math.sin(a), 4.4, 46.8 * Math.cos(a)], j % 4 === 3 ? AMBERLIT : MILK, 1.8); } bead(b, [0, 13, 0], WARM, 4.6); k.shines.push([0, -12, 0, mood.dusk ? 84 : 62, mul(WARM, mood.dusk ? 0.16 : 0.09)]); return k;
}
/** The ring anchor (brand/logo.svg) in tubes of light, 2 * r across, its middle at o, facing +z. */
function neonAnchor(b, o, r) {
    const s = r / 185, P = (x, y) => [o[0] + (x - 256) * s, o[1] - (y - 246) * s, o[2]], arc = (R, a0, a1, w, c) => b.put("lamp", tube((t) => { const a = mixN(a0, a1, t) * D2R; return P(256 + R * Math.cos(a), 246 - R * Math.sin(a)); }, w * s * 0.5, c, { nu: 6, nv: 12 })), gold = mul(rgb("#FFD266"), 1.15), white = mul(rgb("#FFF6E0"), 1.1), blue = mul(rgb("#86B6FF"), 1.1), soft = rgb("#D6E6FA");
    arc(170, 155, 205, 30, blue); arc(170, -25, 25, 30, blue); arc(170, 212, 328, 30, gold); arc(112, -24, 30, 28, soft); arc(112, 150, 204, 28, soft); arc(112, 211, 329, 28, white); b.put("lamp", tube([P(256, 160), P(256, 344)], 14 * s, white, { nu: 7, nv: 1 }), tube([P(204, 200), P(308, 200)], 12 * s, white, { nu: 7, nv: 1 }), tube((t) => P(256 + 30 * Math.sin(t * TAU), 122 - 30 * Math.cos(t * TAU)), 11 * s, gold, { nu: 6, nv: 16, loop: true }));
}
const FEET = { x: 240, zf: 152, zb: -172, y: 27 }, APEX = { f: 106, b: -116 }, DECK = { x0: -164, x1: 98, z0: 88, z1: 152, y: 10 };
const legAt = (s, y, front = true) => { const t = (y - FEET.y) / (HUB - FEET.y); return [s * FEET.x * (1 - t), y, front ? mixN(FEET.zf, APEX.f, t) : mixN(FEET.zb, APEX.b, t)]; };
export function wheelFrame(uv) {
    const k = kit(), b = k.b, rnd = dice(83), stone = flat(), iron = flat();
    for (const front of [true, false]) { const z = front ? APEX.f : APEX.b; for (const s of [1, -1]) { const p = legAt(s, FEET.y, front); mast(b, p, [s * 5, HUB, z], 12, 7, 20, STEEL, 2.1); stone.beam([p[0], 9, p[2]], WORLD, [27, 11, 27], mul(STONE, 0.9), 2.2); stone.beam([p[0], 22.4, p[2]], WORLD, [21, 3, 21], STONE, 1.4); iron.beam([p[0], 26.6, p[2]], WORLD, [17, 1.6, 17], mul(HUE.navy, 0.8), 0.5); for (const e of [1, -1]) for (const g of [1, -1]) b.put("metal", ell([p[0] + e * 14, 28.4, p[2] + g * 14], [2, 1.6, 2], BRASS, { nu: 6, nv: 3 })); k.solid.push([p[0], p[2], 30]); }
        for (const y of front ? [152, 262] : [152, 262]) { const A = legAt(-1, y, front), B = legAt(1, y, front), n = Math.round((B[0] - A[0]) / 21), P = (t, d) => [mixN(A[0], B[0], t), y + d, A[2]]; for (const d of [7, -7]) bar(b, P(0, d), P(1, d), 1.7, STEEL, 6); for (let i = 0; i < n; i++) bar(b, P(i / n, i % 2 ? 7 : -7), P((i + 1) / n, i % 2 ? -7 : 7), 0.9, STEEL, 4); }
        b.put("smooth", lathe([0, HUB, z], [[0, -13], [24, -13], [26, -11], [26, 11], [24, 13], [0, 13]], HUE.navy, { nu: 28, F: FRONT })); for (const e of [-11.4, 11.4]) b.put("metal", ring([0, HUB, z + e], UP, 25.6, 1.4, BRASS, { nu: 4, nv: 22 })); }
    b.put("stone", stone); b.put("metal", iron);
    // the mark, lit, on the end of the axle: a navy dish in a gold rim with bulbs round it
    const z0 = APEX.f + 13; b.put("smooth", lathe([0, HUB, z0], [[20, -2], [52, -2], [58, 1], [59, 6]], mul(HUE.navy, 0.8), { nu: 44, F: FRONT }), lathe([0, HUB, z0], [[50, 6], [46, 4.4], [0, 4.4]], rgb("#0D2459"), { nu: 44, F: FRONT })); b.put("metal", lathe([0, HUB, z0], [[58.6, 3], [60.4, 5], [60.4, 8.6], [58, 10], [51.4, 10], [49.6, 8.4], [49.6, 4]], BRASS, { nu: 44, F: FRONT })); neonAnchor(b, [0, HUB, z0 + 7.6], 43); beads(b, (t) => [54.8 * Math.sin(t * TAU), HUB + 54.8 * Math.cos(t * TAU), z0 + 11], 28, 2.6); k.shines.push([0, HUB, z0 + 24, 190, mul(WARM, 0.16)]);
    // the sign, on the lower tie between the front legs
    { const q = kit(), y = 152, z = legAt(1, y)[2]; litSign(q, uv.wheel, 0, 158, 30); into(k, q, [0, y, z + 17]); for (const s of [1, -1]) bar(b, [s * 54, y, z], [s * 54, y, z + 8], 3, STEEL, 6); k.shines.push([0, y, z + 50, 150, mul(WARM, 0.08)]); }
    platform(k, rnd); k.lights.push([-30, 96, 128, 0.8], [180, 60, 60, 0.5], [-210, 60, 60, 0.5]); for (const [x, z] of [[205, 208], [-205, 208], [120, 182], [-190, 182]]) tub(k, x, z, 14); return k;
}
function platform(k, rnd) {
    const { x0, x1, z0, z1, y } = DECK, f = flat(), p = flat(), b = k.b, rows = 6, dz = (z1 - z0) / rows; for (let i = 0; i < rows; i++) { let x = x0; while (x < x1 - 1) { const e = x1 - x < 120 ? x1 : x + 60 + rnd() * 50; f.beam([(x + e) / 2, y - 1.4, z0 + (i + 0.5) * dz], WORLD, [(e - x) / 2 - 0.4, 1.5, dz / 2 - 0.4], worn(rnd), 0.5, { low: false }); x = e; } }
    p.box(x0 + 3, 0, z0 + 3, x1 - 3, y - 3, z1 - 3, mul(HUE.navy, 0.85)); for (const [a, c, d, e] of [[x0, z1, x1, z1], [x0, z0, x1, z0]]) timber(p, [a, y - 3.6, c], [d, y - 3.6, e], 1.4, 2.6, HUE.cream, 0.5); p.box(x0 + 1, y - 6, z0, x0 + 3, y - 1, z1, HUE.cream); b.put("lamp", tube([[x0, y + 0.3, z0 + 1], [x1, y + 0.3, z0 + 1]], 0.7, AMBERLIT, { nu: 4, nv: 1, caps: false }));
    // up by a ramp from the east, off by a step at the front
    for (let i = 0; i < 9; i++) { const t0 = i / 9, t1 = (i + 1) / 9, a = [mixN(x1, x1 + 92, t0) + 0.4, mixN(y - 1.4, -0.2, t0), 112], c = [mixN(x1, x1 + 92, t1) - 0.4, mixN(y - 1.4, -0.2, t1), 112]; timber(f, a, c, 22, 1.4, worn(rnd), 0.4); } for (const z of [90.4, 133.6]) timber(p, [x1, y - 1, z], [x1 + 92, 1.4, z], 1.5, 2.8, HUE.cream, 0.5); f.beam([-64, 3.4, z1 + 9], WORLD, [27, 1.6, 9], worn(rnd), 0.6); p.beam([-64, 1.2, z1 + 9], WORLD, [25, 1.6, 7.4], mul(HUE.navy, 0.8), 0.3);
    // rails: squared posts with brass caps, a timber on top, a rope half way, small bulbs under it
    const run = (pts, y0 = y) => { pts.forEach(([x, z, dy = 0], i) => { post(k, f, x, z, y0 + dy - 3, y0 + dy + 38, 0, 2.7); k.solid.push([x, z, 6]); const q = pts[i + 1]; if (!q) return; const a = [x, y0 + dy + 34, z], c = [q[0], y0 + (q[2] || 0) + 34, q[1]]; timber(f, a, c, 2.6, 1.4, mul(CEDAR, 0.95), 0.4); for (const d of [12, 22]) b.put("rope", tube((t) => [mixN(a[0], c[0], t), mixN(a[1], c[1], t) - d - 3 * Math.sin(Math.PI * t), mixN(a[2], c[2], t)], 1.05, rgb("#CDB48A"), { nu: 4, nv: 4, caps: false })); { const n = Math.max(2, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 11)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; bead(b, [mixN(a[0], c[0], t), mixN(a[1], c[1], t) - 3.2, mixN(a[2], c[2], t)], j % 3 === 2 ? AMBERLIT : MILK, 1.7); } } }); };
    run([[-34, z1 - 3], [10, z1 - 3], [54, z1 - 3], [94, z1 - 3], [94, 136.6]]); run([[-94, z1 - 3], [-94, 146]]); run([[50, z0 + 4], [94, z0 + 4], [140, 91.6, -4.6], [186, 91.6, -9]]); run([[-50, z0 + 4], [-96, z0 + 4]]); run([[98, 134.8], [140, 134.8, -4.6], [186, 134.8, -9]]);
    // the operator's hut: navy boards, a window on each side, a hipped roof, and the one lever outside it
    { const h = kit(), q = flat(), r = flat(), w = flat(), hx = 27, hz = 23; for (const [ax, out, d, L, door] of [[[1, 0, 0], [0, 0, 1], hz, hx, 0], [[-1, 0, 0], [0, 0, -1], hz, hx, 0], [[0, 0, -1], [1, 0, 0], hx, hz, 0], [[0, 0, 1], [-1, 0, 0], hx, hz, 1]]) {
            const at = (a, yy, e) => [ax[0] * a + out[0] * (d + e), yy, ax[2] * a + out[2] * (d + e)], F = [ax, [0, 1, 0], out]; lapped(q, -L, L, 0, 40, HUE.navy, at, out, rnd, () => [], 8); q.beam(at(0, 41.4, 1.6), F, [L + 3, 1.6, 4], HUE.cream, 0.5); q.beam(at(0, 80, 0.6), F, [L + 2, 4, 1.8], HUE.cream, 0.6); q.beam(at(0, 2, 1.8), F, [L + 2, 2.4, 1.4], HUE.cream, 0.4);
            if (door) { q.beam(at(0, 40, 0.8), F, [L - 6, 38, 1.2], HUE.coral, 0.6); for (const e of [22, 58]) q.beam(at(0, e, 2.2), F, [L - 11, 13, 0.8], light(HUE.coral, 0.1), 0.6); b.put("metal"); } else { const g = flat(); g.quad(at(-L + 4, 43, -1.6), at(L - 4, 43, -1.6), at(L - 4, 76, -1.6), at(-L + 4, 76, -1.6), mul(WARM, 0.52), { out }); h.b.put("lamp", g); q.beam(at(0, 60, 0), F, [1.2, 17, 1.4], HUE.cream, 0.3); q.beam(at(0, 60, 0), F, [L - 3, 1.1, 1.3], HUE.cream, 0.3); }
            const c0 = at(-L - 8, 81, 8), c1 = at(L + 8, 81, 8), c2 = at(0, 110, -d), m = [c2[0], 110, c2[2]]; r.quad(c0, c1, m, m, mul(HUE.coral, 0.86), { out: [out[0], 1, out[2]] }); r.quad(c0, c1, at(L, 80.4, 0), at(-L, 80.4, 0), mul(HUE.cream, 0.7), { out: [0, -1, 0] }); q.beam(at(0, 80.6, 8), F, [L + 9, 1.8, 1.2], HUE.cream, 0.4); }
        for (const sx of [1, -1]) for (const sz of [1, -1]) q.beam([sx * hx, 42, sz * hz], WORLD, [2.8, 42, 2.8], HUE.cream, 0.7); h.b.put("paint", q); h.b.put("shingle", r); h.b.put("wood", w); h.b.put("metal", lathe([0, 107, 0], [[6, 0], [6, 2], [2, 4], [2, 6], [4.4, 9], [4.4, 12], [0, 16]], BRASS, { nu: 10 })); h.solid.push([0, 0, 36]); setIn(k, h, [-131, y, 119]); k.shines.push([-131, y + 60, 156, 74, mul(WARM, 0.12)]); }
    b.put("metal", lathe([-88, y, 100], [[8, 0], [8, 2], [4, 4], [3, 6], [3, 30], [7, 33], [7, 39], [5, 41], [0, 41]], HUE.navy, { nu: 12 }), tube([[-88, y + 39, 100], [-84, y + 54, 100]], 1.2, BRASS, { nu: 6, nv: 1 }), ell([-83.6, y + 56, 100], [3.2, 3.2, 3.2], HUE.coral, { nu: 8, nv: 6 })); void NAVY; b.put("wood", f); b.put("paint", p);
    pickets(k, [[190, 92], [264, 92], [264, -56], [264, -206], [88, -206], [-88, -206], [-264, -206], [-264, -56], [-264, 92], [-168, 92]]);
}

/* ==================== the carousel ==================== */
export const SPIN = -0.32;   // how far round it stands in the pictures (radians)
const R = { deck: 151, board: 154, out: 114, in: 69 }, DY = 13.5, CEIL = 150, NAME = [1, 9];
/** What stands where: ring, kind, coat. The boat is for anyone who would rather sit. */
export const SLOTS = [
    ["out", "dolphin", { back: rgb("#2E5FA8"), seat: HUE.coral, blanket: HUE.amber }], ["out", "seahorse", {}], ["out", "turtle", {}], ["out", "dolphin", { back: HUE.teal, seat: HUE.amber, blanket: HUE.coral }], ["out", "boat", {}], ["out", "seahorse", { skin: HUE.violet, frill: HUE.amber, seat: HUE.coral, blanket: HUE.cream }], ["out", "dolphin", { back: rgb("#C9534A"), seat: HUE.navy, blanket: HUE.amber }], ["out", "turtle", { skin: HUE.amber, shell: rgb("#C2573F"), seat: HUE.navy, blanket: HUE.teal }],
    ["in", "seahorse", { skin: HUE.coral, frill: HUE.cream, seat: HUE.teal, blanket: HUE.amber }], ["in", "dolphin", { back: HUE.navy, seat: HUE.amber, blanket: HUE.teal }], ["in", "turtle", { shell: HUE.navy }], ["in", "seahorse", { skin: HUE.green, frill: HUE.amber, seat: HUE.coral, blanket: HUE.navy }], ["in", "dolphin", { back: HUE.violet, seat: HUE.teal, blanket: HUE.cream }],
];
const LOW = { dolphin: 42, seahorse: 53, turtle: 40, boat: DY + 0.4 }, slotAngle = (i) => (i < 8 ? (i * TAU) / 8 : ((i - 8 + 0.5) * TAU) / 5);
/** Slot i when the carousel has turned that far: { o: its middle, F: its frame, s: its size, seat: the saddle's top, yaw: the way it faces }, all on the carousel's own ground. */
export function riderOf(i, turn = SPIN) { const [row, kind] = SLOTS[i], a = slotAngle(i) + turn, r = R[row], s = kind === "boat" ? 1 : row === "in" ? 0.76 : 0.86, yaw = a + Math.PI / 2, F = turned(WORLD, [0, yaw / D2R, 0]), y = LOW[kind] + (kind === "boat" ? 0 : (kind === "seahorse" ? 3 : 6.5) * Math.sin(i * 2.3 + turn * 3)), q = RIDE[kind], o = G.at([r * Math.sin(a), y, r * Math.cos(a)], F, 0, 0, q ? -q.pole * s : 0), seat = q ? G.at(o, F, ...G.mul(q.seat, s)) : G.at(o, F, 0, 16.5, -16); return { o, F, s, seat, yaw, a, r, y }; }
export function carouselBase() { const k = kit(), rnd = dice(19), f = flat(), n = 44; k.b.put("stone", lathe([0, 0, 0], [[176, -2], [176, 5], [174, 6.6], [150, 6.6]], mul(STONE, 0.7), { nu: 56 })); for (let i = 0; i < n; i++) { const a = (i * TAU) / n + 0.004, c = ((i + 1) * TAU) / n - 0.004, P = (q, r, y) => [r * Math.sin(q), y, r * Math.cos(q)]; f.quad(P(a, 154, 7.2), P(c, 154, 7.2), P(c, 175, 7.2), P(a, 175, 7.2), mul(STONE, 0.86 + 0.24 * rnd()), { out: [0, 1, 0] }); } k.b.put("stone", f); for (const a of [0.6, 2.1, 3.7, 5.2]) k.lights.push([100 * Math.sin(a), 112, 100 * Math.cos(a), 0.62]); for (const a of [28, -28, 152, 208]) tub(k, 208 * Math.sin(a * D2R), 208 * Math.cos(a * D2R), 13); k.solid.push([0, 0, 176]); return k; }
export const carouselTop = (uv, turn) => atOnce(topOf(uv, turn));
function* topOf(uv, turn = SPIN) {
    const k = kit(), b = k.b, rnd = dice(5), P = (a, r, y) => [r * Math.sin(a), y, r * Math.cos(a)], S = 16, half = TAU / S / 2, w = 2 * R.board * Math.tan(half);
    { const f = flat(); for (const [r0, r1, n] of [[38, 76, 26], [76, 114, 40], [114, 150.4, 52]]) for (let i = 0; i < n; i++) { const a = turn + (i * TAU) / n + 0.3 / r1, c = turn + ((i + 1) * TAU) / n - 0.3 / r1; f.quad(P(a, r0 + 0.3, DY), P(c, r0 + 0.3, DY), P(c, r1 - 0.3, DY), P(a, r1 - 0.3, DY), worn(rnd), { out: [0, 1, 0] }); } b.put("wood", f, lathe([0, 0, 0], [[150, DY - 0.7], [0, DY - 0.7]], mul(CEDAR, 0.4), { nu: 48 })); }
    b.put("smooth", lathe([0, 0, 0], [[146, 7.4], [150.5, 8], [150.5, 12.6]], HUE.navy, { nu: 64 })); b.put("metal", ring([0, 12.9, 0], WORLD, 150.4, 1.3, BRASS, { nu: 5, nv: 64 }));
    // the middle: painted panels and mirrors in gold frames, a flared cornice with bulbs
    b.put("smooth", lathe([0, 0, 0], [[47, DY], [47, 19], [44, 22], [42, 22]], HUE.navy, { nu: 30 }), lathe([0, 0, 0], [[41, 118], [46, 121], [46, 125], [50, 127], [56, 136], [56, 140], [50, 143], [50, CEIL]], (u, v) => (v > 0.36 && v < 0.75 ? HUE.coral : HUE.cream), { nu: 30 })); b.put("metal", ring([0, 121, 0], WORLD, 46.4, 1.2, BRASS, { nu: 5, nv: 30 }), ring([0, 140, 0], WORLD, 56, 1.3, BRASS, { nu: 5, nv: 30 }));
    for (let i = 0; i < 10; i++) { const a = turn + (i * TAU) / 10, ww = 2 * 40 * Math.tan(Math.PI / 10) - 3.4, F = turned(WORLD, [0, a / D2R, 0]); if (i % 2) { panel(k, null, a, 40, ww, 25, 115, { back: HUE.navy, e: 0.4 }); const m = flat(), Q = (x, y) => G.at(P(a, 41.2, 0), F, x, y, 0), c = rgb("#C6D6E4"); m.quad(Q(-ww / 2 + 2, 28), Q(ww / 2 - 2, 28), Q(ww / 2 - 2, 112), Q(-ww / 2 + 2, 112), [mul(c, 0.55), mul(c, 0.7), c, mul(c, 0.85)], { out: F[2] }); b.put("glass", m); } else panel(k, uv["d" + ((i / 2) % 3)], a, 40, ww, 25, 115); b.put("metal", tube([P(a + Math.PI / 10, 42.8, 20), P(a + Math.PI / 10, 42.8, 120)], 1.6, BRASS, { nu: 6, nv: 1 })); } beads(b, (t) => P(turn + t * TAU, 57.4, 137.6), 32, 2);
    // the ceiling, its sweeps with bulbs under them
    b.put("paint", lathe([0, 0, 0], [[48, CEIL], [100, CEIL + 1], [152, CEIL]], (u) => (Math.floor(u * 32 + 0.01) % 2 ? tint(HUE.cream, HUE.teal, 0.35) : HUE.cream), { nu: 64 })); { const f = flat(); for (let i = 0; i < S; i++) { const a = turn + (i + 0.5) * 2 * half, F = turned(WORLD, [0, a / D2R, 0]); f.beam(P(a, 101, CEIL - 2.6), F, [2, 2.4, 50], i % 2 ? HUE.navy : HUE.coral, 0.6); for (let j = 0; j < 4; j++) bead(b, P(a, 74 + j * 22, CEIL - 6.4), j % 2 ? CREAM : AMBERLIT, 1.8); } b.put("paint", f); }
    yield;
    // the rounding board: painted boards leaning out a little, and the name twice; gold posts and shells between, bulbs above and below, scallops under it
    const y0 = 134, y1 = 161, rr = R.board / Math.cos(half); for (let i = 0; i < S; i++) {
        const a = turn + i * 2 * half, j = a + half, F = turned(WORLD, [0, j / D2R, 0]), G0 = turned(WORLD, [0, a / D2R, 0]), named = NAME.some((m) => Math.abs(i - m) < 2), Q = (x, y, d = 0) => G.at(P(a, R.board, 0), G0, x, y, d + (4 * (y - y0)) / (y1 - y0)); if (!named) panel(k, uv["b" + (i % 4)], a, R.board, w - 3, y0, y1, { tip: 4, back: HUE.teal, fw: 1.5 });
        for (let n = 0; n < 6; n++) { const x = ((n + 0.5) / 6 - 0.5) * (w - 2); bead(b, Q(x, y1 + 2.6, 0.2), n % 3 === 2 ? AMBERLIT : MILK, 2); bead(b, Q(x, y0 - 2.4, 0.9), n % 3 === 0 ? AMBERLIT : MILK, 2); }
        if (!NAME.some((m) => i === m || i === m - 1)) { b.put("metal", tube([P(j, rr + 0.6, y0 - 4), P(j, rr + 5, y1 + 2)], 2.5, BRASS, { nu: 7, nv: 1, caps: false }), ell(P(j, rr + 0.4, y0 - 5.4), [3.4, 3.8, 3.4], BRASS, { nu: 8, nv: 5 })); for (let n = 0; n < 5; n++) { const q = (n - 2) * 0.52; b.put("smooth", ell(G.at(P(j, rr + 4.6, y1 + 6), F, 6 * Math.sin(q), 6 * Math.cos(q), 0), [2.5, 6.4, 1.9], n % 2 ? HUE.coral : light(HUE.coral, 0.28), { nu: 6, nv: 4, F: turned(F, [0, 0, -q / D2R]) })); } b.put("metal", ell(P(j, rr + 6, y1 + 4.4), [3.2, 3.2, 3.2], BRASS, { nu: 7, nv: 5 })); }
        for (const s of [0, 1]) { const x0 = (s - 1) * (w / 2), low = (u) => y0 - 1.6 - 8 * (0.3 + 0.7 * Math.sin(Math.PI * u)), c = (i * 2 + s) % 2 ? HUE.teal : HUE.cream; for (const [d, flip, m] of [[-0.6, false, 1], [-1.6, true, 0.6]]) b.put("cloth", surf(6, 1, (u, v) => Q(x0 + (u * w) / 2, v ? y0 - 0.4 : low(u), d), mul(c, m), { round: false, flip })); b.put("rope", tube((t) => Q(x0 + (t * w) / 2, low(t), -0.4), 0.7, BRASS, { nu: 4, nv: 6, caps: false })); }
    }
    yield; for (const m of NAME) nameBoard(k, uv.sea, turn + m * 2 * half, y0, y1, half);
    canopy(k, { F: turned(WORLD, [0, turn / D2R, 0]), r: 157, y0: y1 + 3.4, y1: 236, r1: 10, gores: 32, cols: [HUE.teal, HUE.cream], hang: 3, draw: 0.5, nv: 6 }); b.put("smooth", lathe([0, 0, 0], [[13, 232], [14, 235], [11, 238], [11, 240], [13, 242], [5, 244]], HUE.navy, { nu: 18 })); b.put("metal", ring([0, 241.6, 0], WORLD, 12.6, 1, BRASS, { nu: 4, nv: 18 }), lathe([0, 0, 0], [[3, 243.6], [4.2, 245.2], [4.2, 246.8], [1.2, 248], [0, 249.6]], BRASS, { nu: 10 }));
    yield;
    // whoever is riding, each on its twisted brass pole
    for (const [i, [, kind, coat]] of SLOTS.entries()) { if (i % 3 === 2) yield; const q = riderOf(i, turn); const now = G.detail(0), was = G.detail((SLOTS[i][0] === "in" ? 0.62 : 0.82) * Math.max(0.5, now)), body = kind === "boat" ? boatBench(coat) : CREATURE[kind](coat); G.detail(was); setIn(k, body, q.o, q.F, q.s); if (kind === "boat") { for (const z of [34, -34]) { const p = G.at(q.o, q.F, 0, 0, z); twist(b, p[0], p[2], q.o[1] + 28, CEIL - 0.4, 1.7); } continue; } const x = q.r * Math.sin(q.a), z = q.r * Math.cos(q.a); twist(b, x, z, DY, CEIL - 0.4, 1.9); b.put("metal", lathe([x, DY, z], [[5, 0], [5, 1], [2.6, 2.4], [2, 4]], BRASS, { nu: 10 })); }
    for (let i = 0; i < 8; i++) k.shines.push([...P((i * TAU) / 8, 150, 150), 90, mul(WARM, 0.1)]); k.shines.push([0, 118, 0, 220, mul(WARM, 0.14)]); return k;
}
/** The name on a curved board in front of three of the painted ones, its middle at angle m. */
function nameBoard(k, uv, m, y0, y1, half) {
    const n = 9, r = R.board + 9, span = half * 2.86, P = (t, y, d = 0) => { const a = m + (t - 0.5) * 2 * span; return [(r + d) * Math.sin(a), y, (r + d) * Math.cos(a)]; }, b = flat(); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, mid = m + ((a + c) / 2 - 0.5) * 2 * span, out = [Math.sin(mid), 0, Math.cos(mid)]; pic(k.faces, { ...uv, u0: mixN(uv.u0, uv.u1, a), u1: mixN(uv.u0, uv.u1, c) }, P(a, y0, 0.8), P(c, y0, 0.8), P(c, y1, 0.8), P(a, y1, 0.8), out); b.quad(P(a, y0, -1), P(c, y0, -1), P(c, y1, -1), P(a, y1, -1), HUE.navy, { out: G.mul(out, -1) }); }
    k.b.put("paint", b); for (const y of [y0, y1]) k.b.put("metal", tube((t) => P(t, y), 1.7, BRASS, { nu: 6, nv: 12, caps: false })); for (const t of [0, 1]) k.b.put("metal", tube([P(t, y0 - 1), P(t, y1 + 1)], 2, BRASS, { nu: 6, nv: 1 }));
}

/* ==================== in their places ==================== */
/** Built a piece at a time (js/fairWorld.js lets the page breathe at every yield); build() does it at once. o.moves: a list to put what turns in, each round its own middle: { id, k } rim, cars (one kit for each gondola), top; left out, they stand still in their places. */
export function* pieces(uv, o = {}) {
    mood.dusk = !!o.dusk; if (o.moves) { const w = kit(), c = kit(); setIn(w, wheelFrame(uv), [WHEEL.x, 0, WHEEL.z]); yield; o.moves.push({ id: "rim", k: yield* rimOf() }); yield; const cars = []; for (let i = 0; i < N; i++) cars.push(gondola(i)); o.moves.push({ id: "cars", k: cars }); yield; setIn(c, carouselBase(), [CAROUSEL.x, 0, CAROUSEL.z]); yield; o.moves.push({ id: "top", k: yield* topOf(uv, 0) }); return [w, c]; }
    const wheel = kit(), wood = [WHEEL.x, 0, WHEEL.z]; setIn(wheel, wheelRim(), [WHEEL.x, HUB, WHEEL.z], turned(WORLD, [0, 0, -TURN / D2R])); for (let i = 0; i < N; i++) { const p = pivotOf(i); setIn(wheel, gondola(i), [WHEEL.x + p[0], p[1], WHEEL.z + p[2]]); } setIn(wheel, wheelFrame(uv), wood);
    const car = kit(), at = [CAROUSEL.x, 0, CAROUSEL.z]; setIn(car, carouselBase(), at); setIn(car, carouselTop(uv), at); return [wheel, car];
}
export const build = (uv, o) => atOnce(pieces(uv, o));
export const covers = (x, z, p = 0) => (Math.abs(x - WHEEL.x) < 272 + p && Math.abs(z - WHEEL.z) < 214 + p) || Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) < 222 + p;
/** Students: Avery and Maya in the gondola just leaving, Leo next in line, Zoe on the blue dolphin, Sam on the turtle behind. */
export function life(L) {
    const top = (seed, d) => L.look(seed, { b: 1, v: 0, a: 0, k: 0, f: 0, w: 9, g: 0, x: 0, e: 0, m: 1, ...d }), WHO = { Avery: { s: 0, h: 6, c: 5, t: 0, u: 2 }, Maya: { s: 3, h: 8, c: 0, t: 1, u: 1 }, Leo: { s: 2, h: 2, c: 1, t: 0, u: 9 }, Zoe: { s: 4, h: 4, c: 0, t: 0, u: 6, b: 2 }, Sam: { s: 1, h: 0, c: 2, t: 1, u: 4 } };
    for (const [n, g, q, ps] of [["Avery", 13, 78, { lSh: [-14, 0, 118], lEl: [-10, 0, 40], neck: [-6, -10, 6], mouth: 1 }], ["Maya", 13, -74, { lSh: [-34, 0, 12], rSh: [-46, 0, -20], neck: [-4, 26, 0], mouth: 1 }]]) { const p = pivotOf(g), a = Math.PI + q * D2R, r = 27; L.kid(top(n, WHO[n]), sit(L, ps), WHEEL.x + p[0] + r * Math.sin(a), WHEEL.z + p[2] + r * Math.cos(a), (q > 0 ? 0.55 : -0.5), p[1] - 69 - SEAT); }
    L.kid(top("Leo", WHO.Leo), L.pose({ neck: [-18, 0, 0], spine: [-3, 0, 0], lSh: [-20, 0, 124], lEl: [-10, 0, 24], shr: 1 }), WHEEL.x + 26, WHEEL.z + 122, Math.PI + 0.35, DECK.y);
    const ride = (n, i, look, ps) => { const q = riderOf(i); L.kid(look, astride(L, ps), CAROUSEL.x + q.seat[0], CAROUSEL.z + q.seat[2], q.yaw, q.seat[1] - SEAT - 1); }; ride("Zoe", 0, top("Zoe", WHO.Zoe), { neck: [-4, -20, 0], lSh: [-64, 0, 43], lEl: [-101, 0, -5], rSh: [-14, 0, -112], rEl: [-10, 0, -22], mouth: 1 }); ride("Sam", 7, top("Sam", WHO.Sam), { neck: [-4, 16, 0], lSh: [-33, 0, 13], lEl: [-122, 0, 49], rSh: [-64, 0, -43], rEl: [-101, 0, 5], mouth: 1 });
}
export const VIEWS = {
    wheel: { p: [-46, 97, -196], t: [0, 345, -760], fov: 72 }, wheelFar: { p: [1750, 150, 2300], t: [250, 260, -500], fov: 30 }, carousel: { p: [34, 104, 500], t: [-10, 140, 215], fov: 66 }, carouselClose: { p: [-52, 102, 452], t: [10, 92, 300], fov: 62 }, platform: { p: [150, 100, -470], t: [-30, 90, -680], fov: 62 },
};
void CREAM;

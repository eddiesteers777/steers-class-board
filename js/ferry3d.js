/* ==========================================
   Anchor Board — the ferry to My Path (Dec 24 2026, Anchor Harbor piece 2): one small harbor launch, the same one at the town's dock, on the water and at the lighthouse.
   A lapped, varnished hull with a navy sheer strake and a gold rub rail, a white wheelhouse with warm windows aft, a striped awning over the benches, an open foredeck
   where a student stands, a brass lantern on the stem, the gold anchor-ring on both bows, and a navy and gold pennant.

   Its own frame: facing +z, its middle at 0, 0, 0, with y = 0 at the WATERLINE. The same on both sides (a gate in the rail on each side amidships), since after the ride home it
   lies the other way round. A student is 97 tall. (Only the two running lights tell the sides apart: red to port, which is +x, green to starboard.)

   FERRY: the numbers everyone may use, no three.js and no page needed: { L (half its length), W (half its width), deck (how high), gate: { z0, z1 }, bow: [x, y, z] (where to stand),
     seats: [[x, y, z]] (the top of the seat), awning: { z0, z1, half, eave (its lowest edge), top }, house: { z0, z1, half, top }, T(z) and Z(t) (t: 0 at the stern, 1 at the stem),
     half(t), sheer(t) (the hull's top edge), band(t) (the gold rail), width(t, y) (half its width at any height) }
   ferryShapes(level) -> { solid, lamp, flag, hull }: shapes ready for a mesh (js/coastSkin.js). level: 0 High, 1 Medium, 2 Low. hull is only the outside of the hull, light, for the
     water's foam (it is in this frame too: set it down at the water's height).
   makeFerry(T, S, { names, level }) -> { group, name, sign(material), tier(k), end() }: S is skins() of js/coastSkin.js; names a sheet() of js/hallKit.js, which the caller paints; then
     sign(S.paint(names.tex())) hangs the two name boards. 4 draws at most: solid, lamp, pennant, name boards. tier(k) only swaps shapes, nothing new to compile.
     It moves, so leave its group out of bake(); the darkness under the awning and inside the sides is in its own colors instead.
   ferry(level) -> the same ferry as a js/townKit.js kit, for js/coast3d.js, which floats it itself (tools/hub/harbor/BUILD.md): b with solid() and lamp(), flags, shines (its lantern),
     deck (where a passenger stands), gang (the side you step aboard on: both, so 1), long, and half(t), sheer(t), Z(t).
   makeWake(T, sea, fer) -> { strip, ring, set(back, len, k, bow), fade(far), end }: js/ferryWake.js's foam, asked for the way js/coast3d.js does. back(s): s behind the STERN.
========================================== */
import * as G from "./shape3d.js?v=2";
import { bag, flat, tube, lathe, ell, ring, surf } from "./coastSkin.js?v=10";
import { CEDAR, IRON, BRASS, ROPE, lantern } from "./coastWalk.js?v=12";
import { makeWake as foam } from "./ferryWake.js?v=19";
const { rgb, light, mul, dot, unit, WORLD, TAU, mixN, clamp, smooth } = G;

/* ---------- the numbers ---------- */
const L = 150, W = 44, DECK = 30, GATE = 18, fore = (t) => clamp((t - 0.5) / 0.5, 0, 1), aft = (t) => clamp((0.3 - t) / 0.3, 0, 1);
const half = (t) => Math.max(0.4, t <= 0.5 ? W * (0.84 + 0.16 * Math.sin((Math.PI * clamp(t, 0, 1)))) : W * Math.pow(Math.max(0, 1 - fore(t) ** 2), 0.56));
const sheer = (t) => 47 + 16 * fore(t) ** 2.2 + 4 * aft(t) ** 2, band = (t) => 30.5 + 10 * fore(t) ** 2.2 + 3 * aft(t) ** 2, keel = (t) => -20 + 17 * fore(t) ** 5 + 6 * aft(t) ** 2;
const Z = (t) => (2 * t - 1) * L, T = (z) => (z / L + 1) / 2;
/** Half the hull's width at height y: round in the middle, sharper toward the bow, and flaring out above the gold rail. */
function width(t, y) {
    const F = fore(t), bw = half(t) * (0.97 - 0.17 * F * F), a = band(t); if (y >= a) return mixN(bw, half(t), Math.min(1, (y - a) / (sheer(t) - a)));
    const q = clamp((y - keel(t)) / (a - keel(t)), 0, 1); return Math.max(0.3, bw * mixN(Math.pow(1 - Math.pow(1 - q, 2.4), 0.6), Math.pow(q, 0.85), 0.75 * F * F));
}
const HOUSE = { z0: -128, z1: -62, half: 30, wall: 156, top: 166 }, AWN = { z0: -61, z1: 40, half: 45, eave: 134, fold: 140.8, top: 148.5 }, SEAT = DECK + 24;
const roofY = (x) => AWN.fold + (AWN.top - AWN.fold) * Math.cos(clamp(x / AWN.half, -1, 1) * Math.PI / 2);   // the canvas, from side to side
export const FERRY = { L, W, deck: DECK, gate: { z0: -GATE, z1: GATE }, bow: [0, DECK, 96], seats: [1, -1].flatMap((s) => [-46, -29, 35].map((z) => [s * 29, SEAT, z])), awning: { z0: AWN.z0, z1: AWN.z1, half: AWN.half, eave: AWN.eave, top: AWN.top }, house: { z0: HOUSE.z0, z1: HOUSE.z1, half: HOUSE.half, top: HOUSE.top }, half, sheer, band, width, Z, T };

/* ---------- what it is painted with ---------- */
const NAVY = rgb("#16306E"), ROOF = rgb("#132A62"), GOLD = rgb("#E9AE3E"), CREAM = rgb("#F3E9D2"), WHITE = rgb("#EEEAE2"), RED = mul(rgb("#8E2F22"), 0.8), VARN = light(CEDAR, 0.05), GLOW = [1, 0.62, 0.25], TEAK = rgb("#C08548");
/** The bow is cut back a little toward the water. */
const zAt = (t, y) => Z(t) - 13 * fore(t) ** 6 * Math.pow(clamp(1 - y / sheer(t), 0, 1), 1.2);
/** Which way is out from the hull's side, seen from above (s: 1 or -1, the side). */
const outAt = (t, y, s) => { const a = clamp(t - 0.004, 0, 1), c = clamp(t + 0.004, 0, 1), dx = width(c, y) - width(a, y), dz = Z(c) - Z(a); return unit([s * dz, 0, -dx]); };
/** A thin sheet that faces the way `out` says (a direction, or (point) -> direction). */
function sheet(nu, nv, fn, col, out) {
    const o = { round: false, flip: false }, g = surf(nu, nv, fn, col, o); let s = 0;
    for (let k = 0; k < g.p.length; k += 3) { const p = [g.p[k], g.p[k + 1], g.p[k + 2]]; s += dot([g.n[k], g.n[k + 1], g.n[k + 2]], typeof out === "function" ? out(p) : out); }
    return s >= 0 ? g : surf(nu, nv, fn, col, { round: false, flip: true });
}

/** Turn a sheet's place on its material a quarter round, so that a board's grain runs along the board. at: somewhere of its own on it. */
const along = (g, at = 0) => { const q = g.q; for (let k = 0; k < q.length; k += 2) { const a = q[k]; q[k] = q[k + 1] + at; q[k + 1] = a + at * 3; } g.round = 0; return g; };

/**
 * The boat has no shadow of its own on it, so the darkness goes into the colors: under the awning and the wheelhouse's roof, along the deck's edges, below the benches.
 * Gives back how much light is left at p on a face that looks along n.
 */
function shade(p, n) {
    const x = Math.abs(p[0]), [, y, z] = p, t = clamp(T(z), 0, 1), h = width(t, clamp(y, DECK, sheer(t))); let k = 1;
    if (y < 141 && y > DECK - 3 && x < h + 1) { const d = Math.min(AWN.half + 3 - x, z - AWN.z0 + 30, AWN.z1 + 2 - z); if (d > 0) k *= 1 - 0.42 * smooth(d / 30) * (n[1] < -0.5 ? 0.6 : 1); }   // the awning
    if (y < sheer(t) && y > DECK - 3 && x < h - 1.6) {   // low down inside the sides
        if (n[1] > 0.5 && y < DECK + 3) { k *= mixN(0.62, 1, smooth((h - x) / 17)); const dx = x - HOUSE.half, dz = Math.max(HOUSE.z0 - z, z - HOUSE.z1); k *= mixN(0.6, 1, smooth(Math.max(dx, dz) / 16)); for (const [a, b] of BENCH) if (z > a - 4 && z < b + 4) k *= mixN(1, 0.55, smooth((x - 15) / 8)); }
        else if (Math.abs(n[1]) < 0.5) k *= mixN(0.62, 1, smooth((y - DECK) / 16));
    }
    if (x < HOUSE.half + 2 && z > HOUSE.z0 - 2 && z < HOUSE.z1 + 2 && y > DECK - 1 && y < HOUSE.wall + 0.5 && Math.abs(n[1]) < 0.7) k *= mixN(0.66, 1, smooth((y - DECK) / 22)) * mixN(0.62, 1, smooth((HOUSE.wall - y) / 14));   // the wheelhouse's walls
    return k;
}
const BENCH = [[-57, -21], [21, 49]];

export function ferryShapes(level = 0) {
    const lv = clamp(Math.round(level) || 0, 0, 2), pick = (...a) => a[lv], b = bag(), E = pick(0.7, 0.5, 0), R = pick(8, 6, 4);
    const box = (f, x0, y0, z0, x1, y1, z1, c, e = E) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], c, Math.min(e, Math.abs(x1 - x0) / 5, Math.abs(y1 - y0) / 5, Math.abs(z1 - z0) / 5));
    // where the hull is measured, from the stern to the stem: closer together where the bow turns in, and exactly at the two edges of the gate
    const g0 = T(-GATE), g1 = T(GATE), nA = pick(9, 6, 4), nB = pick(18, 12, 7), TS = [...Array.from({ length: nA }, (_, i) => (g0 * i) / nA), g0, 0.5, ...Array.from({ length: nB + 1 }, (_, i) => g1 + (1 - g1) * Math.sin((Math.PI / 2) * (i / nB)))], N = TS.length - 1, iA = nA, iB = nA + 2;
    const at = (t, y, s, o = 0) => { const q = o ? outAt(t, y, s) : null, w = width(t, y); return [s * w + (o ? q[0] * o : 0), y, zAt(t, y) + (o ? q[2] * o : 0)]; }, span = (a, c, u) => TS[Math.round(mixN(a, c, u))];

    /* the hull: a red bottom, a cream boot stripe, varnished planks lapped one over the next, and the navy strake with the gate cut out of it */
    const planks = pick(4, 3, 2), lap = (t) => 0.95 * smooth((1 - t) * 40), y0 = 6;
    for (const s of [1, -1]) {
        const side = (p) => [s, 0, 0.0001 * p[2]];
        b.put("paint", sheet(N, pick(4, 3, 2), (u, v) => { const t = span(0, N, u); return at(t, mixN(keel(t), 1, v * v * 0.6 + v * 0.4), s); }, RED, side), sheet(N, 1, (u, v) => { const t = span(0, N, u); return at(t, mixN(1, y0, v), s); }, CREAM, side));
        for (let k = 0; k < planks; k++) { const c = mul(TEAK, [0.98, 0.88, 1.02, 0.93][k]), Y = (t, j) => mixN(y0, band(t), j / planks); const R4 = pick([[0, 0, 0.4], [0, 1, 1.08], [0.8, 0.2, 0.96], [1, 0, 0.5]], [[0, 0, 0.45], [0, 1, 1.05], [1, 0, 0.62]], [[0, 1, 1], [1, 0, 0.8]]), n = R4.length - 1; b.put("wood", along(sheet(N, n, (u, v) => { const t = span(0, N, u), [y, o] = R4[Math.round(v * n)]; return at(t, Y(t, k + y), s, o * lap(t)); }, (u, v) => mul(c, R4[Math.round(v * n)][2]), side), 31 * k + 7)); }   // each one dark at its top, where the next one hangs over it
        for (const [a, c] of [[0, iA], [iB, N]]) {
            b.put("paint", sheet(c - a, pick(2, 1, 1), (u, v) => { const t = span(a, c, u); return at(t, mixN(band(t), sheer(t), v), s); }, NAVY, side));
            b.put("paint", sheet(c - a, pick(3, 2, 1), (u, v) => { const t = span(a, c, u), y = mixN(DECK - 0.5, sheer(t), v), p = at(t, y, s); return [s * Math.max(0.05, Math.abs(p[0]) - 2.6), y, p[2] - 2.6 * fore(t) ** 8]; }, mul(WHITE, 0.94), (p) => [-s, 0, 0]));
        }
    }
    const nT = pick(10, 8, 6), ends = [[keel(0), 1, RED, "paint"], [1, y0, CREAM, "paint"], [y0, band(0), TEAK, "wood"], [band(0), sheer(0), NAVY, "paint"]];   // the transom
    for (const [a, c, col, kind] of ends) b.put(kind, (kind === "wood" ? along : (g) => g)(sheet(nT, col === RED ? pick(4, 3, 2) : col === TEAK ? planks : 1, (u, v) => { const y = mixN(a, c, col === RED ? v * v * 0.6 + v * 0.4 : v); return [(2 * u - 1) * width(0, y), y, Z(0)]; }, col, [0, 0, -1])));
    for (const s of [1, -1]) b.put("wood", tube((k) => { const y = mixN(-4, sheer(0), k); return [s * (width(0, y) - 0.5), y, Z(0)]; }, 1.7, mul(TEAK, 1.05), { nu: pick(6, 5, 4), nv: pick(12, 9, 6) }));   // the corners
    b.put("paint", sheet(nT, 2, (u, v) => { const y = mixN(DECK - 0.5, sheer(0), v); return [(2 * u - 1) * (width(0, y) - 2.4), y, Z(0) + 2.6]; }, mul(WHITE, 0.94), [0, 0, 1]));
    b.put("wood", tube([[0, keel(0.8), Z(0.8)], [0, keel(0.91) - 0.4, Z(0.91)], [0, keel(0.97), zAt(0.97, 0) + 1], [0, 14, zAt(1, 14)], [0, 34, zAt(1, 34)], [0, sheer(1) + 3, zAt(1, 63) + 0.6]], [2.5, 2.9], mul(VARN, 0.95), { nu: pick(8, 6, 4), nv: pick(14, 10, 7) }));   // the stem
    b.put("metal", ell([0, sheer(1) + 4, Z(1) + 0.2], [3.4, 2.4, 3.6], BRASS, { nu: R, nv: pick(6, 4, 4) }));

    /* the rails along it: gold below the navy (a sill at the gate), a varnished cap on top, and the brass handrail that stops at the gate */
    const run = (a, c, f) => (k) => { const t = c === 1 ? a + (1 - a) * Math.sin((Math.PI / 2) * k) : mixN(a, c, k); return f(t); }, nu = pick(6, 5, 4), nFore = nB;
    const RAIL = 72, railY = (t) => RAIL + 7 * fore(t) ** 2, inX = (t, d) => Math.max(0, half(t) - d);
    for (const s of [1, -1]) {
        const gold = tube((k) => { const x = k * N, i = Math.min(N - 1, Math.floor(x)), t = mixN(TS[i], TS[i + 1], x - i); return at(t, band(t) - 1.4, s, 0.9); }, [1.7, 1.9], GOLD, { nu, nv: N }); gold.b = new Float32Array(gold.p.length / 3).map((_, i) => (gold.n[i * 3 + 1] < -0.2 ? 0.15 : 1)); b.put("metal", gold);   // its underside sees no sky, so it mirrors none
        const cap = (t) => [s * inX(t, 1.2), sheer(t) + 1, Z(t) - 1.2 * fore(t) ** 8];
        b.put("wood", tube(run(0, g0 - 0.009, cap), [3.3, 1.9], mul(VARN, 1.08), { nu, nv: nA }), tube(run(g1 + 0.009, 1, cap), [3.3, 1.9], mul(VARN, 1.08), { nu, nv: nFore }));
        // the ends of the sides at the gate: a white post each, with a brass ball, and a brass step between them
        const f = flat(); for (const z of [-1, 1]) { const zz = z * (GATE + 1.7), w = half(T(zz)); box(f, s * (w - 4.4), DECK - 0.5, zz - 1.5, s * (w + 0.7), sheer(T(zz)) + 3.4, zz + 1.5, WHITE); } for (const z of [-1, 1]) { const zz = z * (GATE + 2.2), x = s * inX(T(zz), 3.4); b.put("paint", tube([[x, sheer(T(zz)), zz], [x, RAIL + 2.6, zz]], 1.7, WHITE, { nu: pick(8, 6, 4), nv: 1, caps: false })); b.put("metal", ell([x, RAIL + 4, zz], [2.4, 2.4, 2.4], BRASS, { nu: R, nv: pick(6, 4, 4) })); } b.put("paint", f);
        const g = flat(); box(g, s * (W - 5.5), DECK - 1.4, -GATE, s * (W + 0.4), DECK + 0.9, GATE, mul(BRASS, 0.95)); b.put("metal", g);
        // the handrail, on thin posts from the cap: from the wheelhouse to the gate, and from the gate round to the stem
        const rx = (t) => inX(t, 3.4), aftRail = [[s * HOUSE.half, RAIL, HOUSE.z1 + 0.5], [s * (HOUSE.half + 5), RAIL, HOUSE.z1 + 3], [s * rx(T(-50)), RAIL, -50], [s * rx(T(-36)), RAIL, -36], [s * rx(T(-20)), RAIL, -20]], foreRail = (t) => [s * rx(t), railY(t), Z(t) - 4 * fore(t) ** 6];
        for (const [dy, r] of lv < 2 ? [[0, 1.3], [-12.5, 0.6]] : [[0, 1.3]]) { b.put("metal", tube(aftRail.map(([x, y, z]) => [x, y + dy, z]), r, BRASS, { nu: dy ? 4 : nu, nv: pick(10, 7, 6), caps: false })); b.put("metal", tube(run(T(20), 1, (t) => { const p = foreRail(t); return [p[0], p[1] + dy + (dy ? 3 * fore(t) ** 2 : 0), p[2]]; }), r, BRASS, { nu: dy ? 4 : nu, nv: nFore, caps: false })); }
        for (const z of pick([-50, -35, 34, 50, 66, 84, 104, 121, 134], [-50, -35, 34, 54, 72, 90, 110, 130], [-40, 46, 74, 104, 130])) { const t = T(z), p = [s * rx(t), sheer(t) + 1, Z(t) - 4 * fore(t) ** 6]; b.put("metal", tube([p, [p[0], railY(t), p[2]]], 0.95, BRASS, { nu: pick(6, 5, 4), nv: 1, caps: false })); }
    }
    b.put("metal", tube([[-width(0, band(0)) + 0.2, band(0) - 1.4, Z(0) - 0.8], [width(0, band(0)) - 0.2, band(0) - 1.4, Z(0) - 0.8]], 1.8, GOLD, { nu, nv: 2 })); b.put("wood", tube([[-half(0) + 1, sheer(0) + 1, Z(0) + 1.4], [half(0) - 1, sheer(0) + 1, Z(0) + 1.4]], [3.3, 1.9], mul(VARN, 1.08), { nu, nv: 2, hint: [0, 1, 0] }));

    /* the deck: boards from end to end, bent in at the bow, and a small varnished cap over the very front */
    { const f = flat(), n = pick(11, 9, 7), cuts = [...TS.filter((t) => t > 0.004 && t < 0.965), 0.965], a0 = [0.0095, ...cuts], e = (t) => Math.max(0.2, width(t, DECK) - 1.8), gap = pick(0.012, 0.014, 0);
        for (let j = 0; j < n; j++) { const c = mul(TEAK, 0.86 + 0.16 * (((j * 5) % n) / n)); for (let i = 0; i < a0.length - 1; i++) { const p = (t, k) => [(2 * k - 1) * e(t), DECK, Z(t)], u0 = j / n + gap, u1 = (j + 1) / n - gap; f.quad(p(a0[i], u0), p(a0[i], u1), p(a0[i + 1], u1), p(a0[i + 1], u0), c, { out: [0, 1, 0], at: [j * 13, Z(a0[i])], n: Array(4).fill([0, 1, 0]) }); } }
        b.put("wood", f); if (gap) b.put("wood", sheet(6, N, (u, v) => { const t = clamp(TS[Math.round(v * N)], 0.0095, 0.97); return [(2 * u - 1) * e(t), DECK - 0.7, Z(t)]; }, mul(VARN, 0.22), [0, 1, 0])); }
    b.put("wood", sheet(4, pick(5, 4, 3), (u, v) => { const t = mixN(0.945, 0.998, v); return [(2 * u - 1) * inX(t, 1), sheer(t) + 0.6, Z(t)]; }, mul(VARN, 1.05), [0, 1, 0]), sheet(2, 1, (u, v) => { const t = 0.945; return [(2 * u - 1) * inX(t, 2), sheer(t) + 0.6 - 4.6 * v, Z(t)]; }, mul(VARN, 0.8), [0, 0, -1]));

    /* the awning: white posts well clear of the gate, so there is room for a head and a hat, bows across, striped canvas, a scalloped edge and a gold rim */
    const posts = [-31, 31]; { for (const z of posts) { const x = inX(T(z), 5.6); for (const s of [1, -1]) { b.put("paint", tube([[s * x, DECK, z], [s * x, roofY(x) - 1.5, z]], 2.1, WHITE, { nu: pick(8, 6, 5), nv: 1, caps: false })); if (lv < 2) b.put("metal", lathe([s * x, DECK, z], [[3.4, 0], [3.4, 1.8], [2.5, 3.2]], BRASS, { nu: pick(10, 6) })); } b.put("paint", tube((k) => { const q = mixN(-x, x, k); return [q, roofY(q) - 2.4, z]; }, 1.2, WHITE, { nu: pick(6, 4, 3), nv: pick(12, 8, 5), caps: false })); } }
    { const n = 9, A = AWN.half, zs = pick(4, 2, 1), P = (u, v, d = 0) => { const x = mixN(-A, A, u); return [x, roofY(x) - d, mixN(AWN.z0, AWN.z1, v)]; }, hue = (i) => (i % 2 ? CREAM : NAVY), deep = (k) => 2.2 + 4.4 * Math.sqrt(Math.abs(Math.sin(k * Math.PI))), sc = pick(6, 4, 2);
        for (let i = 0; i < n; i++) {
            const S = (d) => (u, v) => P((i + u) / n, v, d), c = hue(i); b.put("cloth", sheet(pick(2, 2, 1), zs, S(0), c, [0, 1, 0]), sheet(pick(2, 1, 1), lv ? 1 : 2, S(1.3), mul(c, 1.2), [0, -1, 0]));
            for (const [e, o] of [[AWN.z1, 1], [AWN.z0, -1]]) for (const w of o > 0 ? [1, -1] : [1]) b.put("cloth", sheet(sc, 1, (u, v) => { const p = P((i + u) / n, 0); return [p[0], p[1] - v * deep(u), e + 0.35 * w * o]; }, w > 0 ? c : mul(c, 0.95), [0, 0, w * o]));
        }
        const m = 11; for (const s of [1, -1]) for (let i = 0; i < m; i++) for (const w of [1, -1]) b.put("cloth", sheet(sc, 1, (u, v) => [s * (A + 0.35 * w), AWN.fold - v * deep(u), mixN(AWN.z0, AWN.z1, (i + u) / m)], mul(i % 2 ? CREAM : NAVY, w > 0 ? 1 : 0.95), [s * w, 0, 0]));
        for (const s of [1, -1]) b.put("metal", tube([[s * A, AWN.fold + 0.2, AWN.z0], [s * A, AWN.fold + 0.2, AWN.z1]], 1.2, GOLD, { nu: pick(6, 5, 4), nv: 1 })); for (const z of [AWN.z1]) b.put("metal", tube((k) => { const x = mixN(-A, A, k); return [x, roofY(x) + 0.2, z]; }, 1.2, GOLD, { nu: pick(6, 5, 4), nv: pick(16, 12, 7) }));
        if (lv < 2) for (const s of [1, -1]) for (let i = 1; i < m; i += pick(1, 2)) { const z = mixN(AWN.z0, AWN.z1, i / m); b.put("lamp", ell([s * (A - 2.6), AWN.fold - 4.6, z], [1.5, 1.9, 1.5], [1, 0.72, 0.38], { nu: 6, nv: 4 })); }   // small bulbs inside its edge
    }

    /* the benches: a varnished seat with a navy cushion on it, on boarded fronts */
    { const f = flat(), c = flat(); for (const s of [1, -1]) for (const [a, z] of BENCH) { const x1 = Math.min(inX(T(a), 6), inX(T(z), 6)), x0 = 20; box(f, s * x0, SEAT - 5.4, a, s * x1, SEAT - 2.8, z, mul(VARN, 1.05)); box(c, s * (x0 + 1), SEAT - 2.8, a + 1, s * (x1 - 1), SEAT, z - 1, mul(NAVY, 1.15), pick(1.2, 0.5, 0)); box(f, s * (x0 + 3), DECK, a + 1.5, s * (x0 + 4.6), SEAT - 5.4, z - 1.5, mul(VARN, 0.86), 0); for (const q of [a + 1.5, z - 3]) box(f, s * (x0 + 3), DECK, q, s * (x1 - 1), SEAT - 5.4, q + 1.5, mul(VARN, 0.82), 0); if (lv < 1) for (const q of [1 / 3, 2 / 3]) box(f, s * (x0 + 2.4), DECK, mixN(a, z, q) - 1, s * (x0 + 3.2), SEAT - 5.4, mixN(a, z, q) + 1, mul(VARN, 0.7), 0); } b.put("wood", f); b.put("cloth", c); }

    /* the wheelhouse: white boards, a navy foot, a door in front, warm windows on every side, and a navy roof with a gold edge */
    { const H = HOUSE, h = H.half, f = flat(), m = flat(), y1 = H.wall, wall = (p, q, out) => { for (const [a, c, col] of [[DECK, DECK + 14, NAVY], [DECK + 14, DECK + 50, WHITE], [DECK + 50, y1 - 16, WHITE], [y1 - 16, y1, WHITE]]) f.quad([p[0], a, p[1]], [q[0], a, q[1]], [q[0], c, q[1]], [p[0], c, p[1]], col, { out }); };   // cut across at a few heights, so the dark under the eaves has somewhere to end
        wall([h, H.z0], [h, H.z1], [1, 0, 0]); wall([-h, H.z0], [-h, H.z1], [-1, 0, 0]); wall([-h, H.z1], [h, H.z1], [0, 0, 1]); wall([-h, H.z0], [h, H.z0], [0, 0, -1]);
        for (const x of [h, -h]) for (const z of [H.z0, H.z1]) box(f, x - 1.6, DECK, z - 1.6, x + 1.6, y1, z + 1.6, WHITE); for (const s of [1, -1]) box(f, s * h, DECK + 13.4, H.z0, s * (h + 0.9), DECK + 15.4, H.z1, mul(GOLD, 0.95), 0); box(f, -h, DECK + 13.4, H.z0 - 0.9, h, DECK + 15.4, H.z0, mul(GOLD, 0.95), 0);
        /** A window: a warm pane, brightest in its middle, a white frame round it, and a bar across. o: its middle; X: the way it goes; n: the way it looks; w, k: half its width and height. */
        const pane = (o, X, n, w, k, bars = 1) => { const at2 = (a, c, d) => [o[0] + X[0] * a + n[0] * d, o[1] + c, o[2] + X[2] * a + n[2] * d], F = [X, [0, 1, 0], n], q = lv < 2 ? 4 : 2; b.put("lamp", sheet(q, q, (u, v) => at2((2 * u - 1) * w, (2 * v - 1) * k, 0.5), (u, v) => mul(GLOW, 0.5 + 0.34 * (1 - Math.hypot(u - 0.5, (v - 0.3) * 0.9) * 1.6)), n));
            const bar = (a, c, wa, wc, d = 1.1) => f.beam(at2(a, c, d / 2 + 0.2), F, [wa, wc, d], WHITE, lv ? 0 : 0.35, { low: false }); bar(-w - 1, 0, 1.4, k + 2.4); bar(w + 1, 0, 1.4, k + 2.4); bar(0, k + 1, w + 2.4, 1.4); bar(0, -k - 1, w + 3.6, 1.4, 1.8); if (bars && lv < 2) { bar(0, k * 0.36, w, 0.6, 0.7); if (bars > 1) bar(0, 0, 0.6, k, 0.7); } };
        for (const s of [1, -1]) for (const z of [-111, -79]) pane([s * h, 109, z], [0, 0, -s], [s, 0, 0], 11.5, 17, 2);
        pane([0, 109, H.z0], [-1, 0, 0], [0, 0, -1], 19, 17, 2); for (const s of [1, -1]) pane([s * 22, 109, H.z1], [1, 0, 0], [0, 0, 1], 4.6, 17, 1);
        box(f, -15.4, DECK, H.z1, 15.4, 135, H.z1 + 1.4, WHITE); box(f, -13, DECK + 1, H.z1, 13, 132.5, H.z1 + 2.2, mul(NAVY, 1.05)); if (lv < 2) box(f, -9.5, DECK + 7, H.z1, 9.5, 82, H.z1 + 2.8, mul(NAVY, 0.85), 0.3); pane([0, 108, H.z1 + 2.2], [1, 0, 0], [0, 0, 1], 8, 15, 1); m.beam([10.6, 78, H.z1 + 3.6], WORLD, [0.9, 3.4, 1.2], BRASS, 0);
        // the roof: a gentle curve, its two ends closed, a gold edge all round
        const rh = h + 7, a = H.z0 - 7, c = H.z1 + 10, top = (x) => y1 + 1 + 9 * Math.cos((x / rh) * Math.PI / 2), nr = pick(12, 8, 6); b.put("paint", sheet(nr, 1, (u, v) => { const x = mixN(-rh, rh, u); return [x, top(x), mixN(a, c, v)]; }, ROOF, [0, 1, 0])); for (const [z, o] of [[a, -1], [c, 1]]) b.put("paint", sheet(nr, 1, (u, v) => { const x = mixN(-rh, rh, u); return [x, mixN(y1 - 1, top(x), v), z]; }, ROOF, [0, 0, o]));
        f.quad([-rh, y1 - 1, a], [rh, y1 - 1, a], [rh, y1 - 1, c], [-rh, y1 - 1, c], mul(WHITE, 0.6), { out: [0, -1, 0] }); for (const s of [1, -1]) box(m, s * (rh - 0.4), y1 - 1.6, a - 0.8, s * (rh + 1), y1 + 1.6, c + 0.8, GOLD, 0); for (const [z, o] of [[a, -1], [c, 1]]) box(m, -rh, y1 - 1.6, z - (o < 0 ? 1 : 0.2), rh, y1 + 1.6, z + (o < 0 ? 0.2 : 1), GOLD, 0);
        // the name boards' gold frames, over the side windows (the boards themselves hang on sign())
        for (const s of [1, -1]) { const x = s * h; box(m, x, NAME.y0 - 1.4, NAME.z0 - 1.4, s * (h + 1.6), NAME.y1 + 1.4, NAME.z1 + 1.4, GOLD, lv ? 0 : 0.4); }
        b.put("paint", f); b.put("metal", m);
        // a life ring under each pair of side windows
        for (const s of [1, -1]) b.put("paint", ring([s * (h + 2.4), 68, -95], [[0, 1, 0], [s, 0, 0], [0, 0, s]], 10.5, 3, (u, v, p) => (Math.floor((Math.atan2(p[1] - 68, p[2] + 95) / TAU + 1.0625) * 8) % 2 ? WHITE : rgb("#C8442E")), { nu: pick(8, 6, 4), nv: pick(32, 24, 16) }));
        // on the roof: the mast, a brass bell in its bracket, and the running lights
        const mz = MAST.z; b.put("paint", tube([[0, y1 + 8, mz], [0, MAST.top, mz]], (k) => 2.3 - 1.1 * k, WHITE, { nu: pick(8, 6, 4), nv: 1, caps: false })); b.put("metal", ell([0, MAST.top + 1.4, mz], [2.7, 2.7, 2.7], BRASS, { nu: R, nv: pick(6, 4, 4) }), lathe([0, y1 + 9, mz], [[5, 0], [5, 1.8], [2.6, 3.4]], BRASS, { nu: R }));
        if (lv < 2) { const o = [0, y1 + 10, H.z1 + 1]; b.put("metal", tube([[-6, o[1] - 0.8, o[2]], [-6, o[1] + 9, o[2]], [0, o[1] + 14, o[2]], [6, o[1] + 9, o[2]], [6, o[1] - 0.8, o[2]]], 0.9, BRASS, { nu: 5, nv: pick(12, 8) }), lathe([0, o[1] + 2.4, o[2]], [[4.6, 0], [4.2, 1], [3, 4], [2.6, 7.6], [1.4, 9.4], [0, 9.8]], GOLD, { nu: pick(12, 8) }), ell([0, o[1] + 2.2, o[2]], [1.2, 1.2, 1.2], IRON, { nu: 6, nv: 4 })); }
        for (const [s, col] of [[1, [1, 0.12, 0.08]], [-1, [0.1, 0.9, 0.35]]]) { const q = flat(); box(q, s * 25, y1 + 3, -72, s * 31, y1 + 6.4, -64, NAVY, 0); b.put("paint", q); b.put("lamp", ell([s * 28.4, y1 + 9.2, -68], [2.6, 3, 2.6], col, { nu: pick(8, 6, 4), nv: pick(6, 4, 3) })); b.put("metal", lathe([s * 28.4, y1 + 11.8, -68], [[3.2, 0], [2.2, 1.4], [0, 2]], BRASS, { nu: R })); }
    }

    /* the bow: the lantern on the stem, a coil of rope and two cleats, the gold anchor-rings on the navy */
    { const o = [0, sheer(T(137)) + 0.5, 137]; b.put("metal", lathe(o, [[4.6, 0], [4.6, 1.6], [2, 3.2], [1.5, 6], [1.5, 10.4], [4.2, 12.4], [4.6, 13.6], [0, 13.6]], BRASS, { nu: R })); const y = o[1] + 14.6, k = 0.82, gl = lv < 2 ? lantern(b, [0, y + 36.6 * k, 137], k) : (b.put("metal", lathe([0, y, 137], [[6, 0], [6, 1.8], [0, 1.8]], IRON, { nu: 6 }), lathe([0, y + 15, 137], [[7.4, 0], [4, 5], [2.6, 7.4], [0, 9]], IRON, { nu: 6 })), lathe([0, y + 1.8, 137], [[5, 0], [6, 13.2]], [1, 1, 1], { nu: 6 })); gl.c = new Float32Array(gl.p.length).map((_, i) => [1, 0.68, 0.32][i % 3]); b.put("lamp", gl); }
    if (lv < 2) { for (const [i, r] of [6.6, 6.2, 4.4].entries()) b.put("rope", ring([0, DECK + 1.3 + i * 2.1, 123.5], WORLD, r, 1.3, mul(ROPE, 1 - 0.08 * i), { nu: 5, nv: pick(18, 12) })); for (const s of [1, -1]) { const x = s * 25, z = 74; b.put("metal", tube([[x, DECK + 3.2, z - 6], [x, DECK + 3.8, z], [x, DECK + 3.2, z + 6]], 1.1, BRASS, { nu: 5, nv: 4 })); for (const d of [-2, 2]) b.put("metal", tube([[x, DECK, z + d], [x, DECK + 3.4, z + d]], 1, BRASS, { nu: 5, nv: 1, caps: false })); } }
    for (const s of [1, -1]) {
        // laid onto the side point by point, so it follows the curve: a is how far forward, c how far up
        const t0 = 0.79, y = (band(t0) + sheer(t0)) / 2 + 0.3, ds = Math.hypot(Z(t0 + 0.01) - Z(t0), width(t0 + 0.01, y) - width(t0, y)) / 0.01, A = (a, c, o = 0.7) => at(t0 + a / ds, y + c + 0.12 * a, s, o), nr = pick(28, 18, 12), g = light(GOLD, 0.1), w = pick(5, 4, 3);
        b.put("metal", tube((k) => A(7.6 * Math.cos(k * TAU), 7.6 * Math.sin(k * TAU)), 1.1, g, { nu: w, nv: nr, loop: true, hint: [s, 0, 0] }), tube([A(0, 4.6), A(0, -4.8)], 0.8, g, { nu: w, nv: 2 })); if (lv < 2) b.put("metal", tube([A(-2.8, 2.4), A(2.8, 2.4)], 0.65, g, { nu: w, nv: 2 }));
        b.put("metal", tube([A(-3.9, -1.2), A(-2.9, -3.9), A(0, -5), A(2.9, -3.9), A(3.9, -1.2)], 0.75, g, { nu: w, nv: pick(8, 6, 4) }));
    }
    // fenders on both sides, either side of the gate: they touch the dock, the paint does not
    for (const s of [1, -1]) for (const z of [-42, 42]) { const t = T(z), w = half(t); if (lv < 2) b.put("rope", tube([[s * (w - 4), sheer(t) + 3.4, z], [s * (w + 1.6), sheer(t) + 3.2, z], [s * (w + 4.4), sheer(t) - 3, z], [s * (w + 5), 33, z]], 0.6, ROPE, { nu: 4, nv: 6, caps: false })); b.put("paint", lathe([s * (w + 5), 10, z], [[0, 0], [2.6, 1], [4, 4], [4.2, 12], [4, 20], [2.4, 23], [1.2, 24.6], [0, 25]], (u, v) => (v < 0.2 || v > 0.7 ? NAVY : CREAM), { nu: R })); }

    // everything into one shape, and the shadows into its colors
    const solid = b.solid(); for (let k = 0; k < solid.p.length; k += 3) { const m = shade([solid.p[k], solid.p[k + 1], solid.p[k + 2]], [solid.n[k], solid.n[k + 1], solid.n[k + 2]]); if (m < 1) for (let j = 0; j < 3; j++) solid.c[k + j] *= m; }
    return { solid, lamp: b.lamp(), flag: pennant(pick(10, 7, 4)), hull: hullOnly() };
}
const MAST = { z: -95, top: 240 }, NAME = { y0: 131.5, y1: 144.5, z0: -120, z1: -70 };

/** The pennant: navy over gold, streaming aft. The second half of its picture place is how far from the mast a point is, which the flag's cloth sways by. */
function pennant(n) {
    const f = flat(), top = MAST.top - 3, z0 = MAST.z - 2.4, long = 52, hh = (u) => 23 * (1 - u * 0.82), at = (u, k) => [0, top - 11.5 + hh(u) * (0.5 - k), z0 - long * u];
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i / n, c = (i + 1) / n; f.quad(at(a, (j + 1) / 2), at(c, (j + 1) / 2), at(c, j / 2), at(a, j / 2), j ? GOLD : mul(NAVY, 0.95), { out: [1, 0, 0] }); }
    const g = f.done(); for (let i = 0; i < g.t.length / 2; i++) { const d = z0 - g.p[i * 3 + 2]; g.t[i * 2] = d / 60; g.t[i * 2 + 1] = d / long; } return g;
}
/** Only the outside of the hull, closed at both ends, with few points. */
function hullOnly() {
    const n = 20, ts = Array.from({ length: n + 1 }, (_, i) => (i < 8 ? i / 16 : 0.5 + 0.5 * Math.sin(((Math.PI / 2) * (i - 8)) / (n - 8)))), row = (t, v) => mixN(keel(t), sheer(t), v), V = 6, out = [];
    for (const s of [1, -1]) out.push(sheet(n, V, (u, v) => { const t = ts[Math.round(u * n)], y = row(t, v); return [s * width(t, y), y, zAt(t, y)]; }, NAVY, [s, 0, 0]));
    out.push(sheet(2, V, (u, v) => { const y = row(0, v); return [(2 * u - 1) * width(0, y), y, Z(0)]; }, NAVY, [0, 0, -1])); return G.merge(out);
}

/* ---------- the ferry, ready to draw ---------- */
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif';
export function makeFerry(T3, S, { names, level = 0 } = {}) {
    const group = new T3.Group(), geo = []; group.name = "ferry"; let now = clamp(Math.round(level) || 0, 0, 2), board = null;
    const name = names ? names.put(640, 168, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "#F2B33D"; g.lineWidth = 5; g.strokeRect(11, 11, w - 22, h - 22); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 92px " + FT; g.fillStyle = "#FFF3D6"; g.fillText("My Path ferry", w / 2, h / 2 + 5, w - 60); }) : null;
    /** The three shapes of a level, made the first time that level is asked for. */
    const shapesOf = (k) => geo[k] || (geo[k] = (() => { const g = ferryShapes(k); return [[g.solid, S.solid], [g.lamp, S.lamp], [g.flag, S.flag]].map(([q, m]) => S.mesh(q, m).geometry); })());
    const parts = [S.solid, S.lamp, S.flag].map((m, i) => { const x = new T3.Mesh(shapesOf(now)[i], m); group.add(x); return x; });
    return {
        group, name,
        /** Hang the two name boards, once the sheet is painted. material: S.paint(names.tex()). */
        sign(material) {
            if (!name || board) return; const x = HOUSE.half + 2, { y0, y1, z0, z1 } = NAME, p = [], n = [], c = [], t = [], ix = [];
            for (const s of [1, -1]) { const k = p.length / 3, a = s > 0 ? z1 : z0, b = s > 0 ? z0 : z1; p.push(s * x, y0, a, s * x, y0, b, s * x, y1, b, s * x, y1, a); for (let i = 0; i < 4; i++) { n.push(s, 0, 0); c.push(1, 1, 1); } t.push(name.u0, name.v0, name.u1, name.v0, name.u1, name.v1, name.u0, name.v1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
            board = S.mesh({ p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), t: new Float32Array(t), i: new Uint32Array(ix) }, material); group.add(board);
        },
        tier(k) { k = clamp(Math.round(k) || 0, 0, 2); if (k === now) return; now = k; shapesOf(k).forEach((g, i) => { parts[i].geometry = g; }); },
        end() { group.removeFromParent(); geo.forEach((l) => l && l.forEach((g) => g.dispose())); if (board) board.geometry.dispose(); },
    };
}

/* ---------- the same two for js/coast3d.js ---------- */
export function ferry(level = 1) {
    const g = ferryShapes(level); return { b: { by: { solid: [g.solid], lamp: [g.lamp] }, solid: () => g.solid, lamp: () => g.lamp }, faces: [], flags: [g.flag], rooms: [], shines: [[0, sheer(1) + 26, L - 2, 60, mul(rgb("#FFC766"), 0.4), 10]], lights: [], solid: [],
        deck: { x: 0, y: DECK, z: 96 }, gang: 1, long: 2 * L, half, sheer, Z };
}
export function makeWake(T, sea, fer, level = 1) { void fer; const w = foam(T, FERRY, level); return { strip: w.strip, ring: w.ring, set(back, len, k = 1) { w.set(sea, (d) => back(Math.max(0, d - L + 6)), k, Math.max(80, len)); }, fade() {}, end: w.end }; }

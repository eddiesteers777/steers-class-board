/* ==========================================
   Anchor Board — the bridge to the arena's island (Dec 26 2026): a white bowstring footbridge from the end of the walk behind the lobby, over the water, to Tip Tide Arena.
   Two slim steel arches lean a little outward; the hangers cross like the cords of a basketball net. At the park's end you walk in through a big orange hoop with the name over it.
     bridge(k, uv)     everything, on the town's map, into the town's kit (js/townKit.js). uv.name: the name's picture (js/arenaArt.js)
     HANG              where its deck starts and stops, for js/bowlBridge.js
     bridgeSolid       what stops you: [x, z, r]. (The rails need none: js/townMap.js floor() keeps everyone to the middle of ARENA.span)
   The deck is level at y 0.4. How much is drawn goes by G.detail, as everywhere.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, lathe, ell, ring } from "./coastSkin.js?v=10";
import { pic, bunting, timber, bent, lantern, dice, worn, WHITE, STONE, NAVY, GOLD, BRASS, POST, WARM, CREAM } from "./townKit.js?v=9";
import { ARENA } from "./parkMap.js?v=15";
const { rgb, mul, tint, turned, WORLD, mixN } = G, S = ARENA.span, Z = S.z, NV = mul(NAVY, 0.85), GD = mul(GOLD, 0.92), ORANGE = rgb("#EE6A22"), STEEL = mul(WHITE, 1.04), SEA = -46;
const X0 = S.x0 + 6, X1 = S.x1 - 8, GX = S.x0 - 3, HOOP = { y: 80, r: 112 }, LEG = 124;   // the deck's two ends, the gateway: where it stands, its hoop, how far out its two posts are
const A = { x: (S.x0 + S.x1) / 2, half: 288, y0: 4, rise: 176, at: 73, lean: 20 }, RAIL = 56;   // the arches: from A.y0 up by A.rise, A.at out from the middle at their feet, leaning out by A.lean at the top
const up = (x) => 1 - ((x - A.x) / A.half) ** 2, archAt = (x, s) => [x, A.y0 + A.rise * up(x), Z + s * (A.at + A.lean * Math.max(0, up(x)))];
export const HANG = { S, X0, X1, RAIL };
export const bridgeSolid = [...[1, -1].flatMap((s) => [[GX, Z + s * 80, 14], [GX, Z + s * 102, 14], [GX, Z + s * LEG, 14]]), ...[1, -1].map((s) => [X1 - 6, Z + s * 80, 12])];

/** A basketball of radius r with its middle at o. */
function hoopBall(k, o, r, many, c = rgb("#D9702A")) { const F = turned(WORLD, [20, 34, 12]); k.b.put("smooth", ell(o, [r, r, r], c, { nu: many ? 30 : 16, nv: many ? 18 : 10 }), ...[F, turned(F, [90, 0, 0]), turned(F, [0, 0, 90])].map((H) => ring(o, H, r * 0.985, r * 0.055, rgb("#2A1710"), { nu: 3, nv: 18 }))); }

/** own: another bridge made of this one's deck, legs, rails and lamps (js/bowlBridge.js): own.deck(i, n) the color of its boards, own.edge the two lines painted along them; its arches, flags and gateway it makes itself. */
export function bridge(k, uv, own = null) {
    const D = G.points(100, 1), R = D > 70 ? 0 : D > 40 ? 1 : 2, pick = (...v) => v[R], rnd = dice(31), box = (f, x0, y0, z0, x1, y1, z1, c, o = { low: false }) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, Z + (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, 0, o);
    const wood = flat(), paint = flat(), stone = flat(), metal = flat(), cord = flat(), L = X1 - X0;
    /* the deck: boards across the way, no two alike, dark between them */
    { const n = pick(56, 50, 40), w = L / n; for (let i = 0; i < n; i++) { const a = X0 + i * w + 0.45, b = X0 + (i + 1) * w - 0.45, cut = R > 1 ? [-58, 58] : i % 2 ? [-58, -14 + 8 * rnd(), 58] : [-58, 18 - 8 * rnd(), 58]; for (let j = 0; j + 1 < cut.length; j++) wood.quad([a, 0.4, Z + cut[j] + 0.3], [b, 0.4, Z + cut[j] + 0.3], [b, 0.4, Z + cut[j + 1] - 0.3], [a, 0.4, Z + cut[j + 1] - 0.3], own ? own.deck(i, j, n, worn(rnd)) : mul(tint(worn(rnd), rgb("#D3A268"), 0.5), 1.12), { out: [0, 1, 0], grain: "v" });
        if (!R) for (const z of [-40, 0, 40]) for (const e of [0.25, 0.75]) { const x = mixN(a, b, e); metal.quad([x - 0.45, 0.8, Z + z - 0.45], [x + 0.45, 0.8, Z + z - 0.45], [x + 0.45, 0.8, Z + z + 0.45], [x - 0.45, 0.8, Z + z + 0.45], mul(GOLD, 0.3), { out: [0, 1, 0] }); } } }
    for (const [y, o] of [[-0.9, 1], [-3, -1]]) wood.quad([X0, y, Z - 59], [X1, y, Z - 59], [X1, y, Z + 59], [X0, y, Z + 59], mul(POST, o > 0 ? 0.16 : 0.5), { out: [0, o, 0] });
    for (const s of [1, -1]) for (const [a, b, c] of own ? own.edge : [[46.6, 51.4, NV], [44.2, 45.6, GD]]) paint.quad([X0 + 6, 0.8, Z + s * a], [X1 - 4, 0.8, Z + s * a], [X1 - 4, 0.8, Z + s * b], [X0 + 6, 0.8, Z + s * b], c, { out: [0, 1, 0] });   // painted along both sides, like a court's edge
    for (const x of [X0 - 1.5, X1 - 4]) box(stone, x, -8, -62, x + 7, 1.1, 62, mul(STONE, 1.1));   // the sills
    /* under it: the two side beams, joists, legs in the water, a stone foot for each arch */
    for (const s of [1, -1]) {
        box(paint, X0, -17, s > 0 ? 59 : -67, X1, 3.6, s > 0 ? 67 : -59, [mul(STEEL, 0.84), STEEL], {}); box(metal, X0, -8, s > 0 ? 67 : -67.8, X1, -5, s > 0 ? 67.8 : -67, BRASS);
        for (const x of [X0 + 8, X1 - 8]) { box(stone, x - 19, -64, s * 74 - 15, x + 19, 9, s * 74 + 15, [mul(STONE, 0.7), mul(STONE, 1.02)]); box(stone, x - 21.5, 9, s * 74 - 17.5, x + 21.5, 13, s * 74 + 17.5, mul(tint(STONE, WHITE, 0.4), 1.05), {}); }
    }
    for (const x of [X0 + 9, X1 - 9]) box(stone, x - 9, -64, -60, x + 9, -3.2, 60, [mul(STONE, 0.6), mul(STONE, 0.9)]);
    for (let i = 1, n = pick(12, 10, 6); i < n; i++) { const x = mixN(X0, X1, i / n); box(paint, x - 2.4, -13, -59, x + 2.4, -3.2, 59, mul(STEEL, 0.62), {}); }
    for (const x of [A.x - 150, A.x, A.x + 150]) { box(paint, x - 7, -27, -64, x + 7, -17, 64, mul(STEEL, 0.86), {}); for (const s of [1, -1]) { const o = [x, 0, Z + s * 46]; k.b.put("paint", lathe(o, [[8, -110], [8, -41], [6.6, -38], [6.6, -27]], (u, v) => mul(v < 0.5 ? tint(NV, rgb("#2F3A33"), 0.4) : STEEL, v < 0.5 ? 0.8 : 0.92), { nu: 12 })); k.b.put("metal", lathe(o, [[8.4, -41], [9.2, -40], [9.2, -37.6], [7, -36.8]], BRASS, { nu: 12 })); } }
    /* the arches, and the hangers that cross like the cords of a net */
    for (const s of [1, -1]) {
        if (!own) { const x0 = A.x - A.half + 2, x1 = A.x + A.half - 2; k.b.put("paint", ...bent((t) => archAt(mixN(x0, x1, t), s), 4.4, 6.2, pick(30, 24, 14), STEEL));
        const n = 15, step = (2 * A.half - 72) / n; for (let i = 0; i <= n; i++) { const x = A.x - A.half + 36 + i * step, a = [x, 3, Z + s * 63.5]; metal.beam(a, WORLD, [3, 2.6, 3], BRASS, 0, { low: false }); for (const d of [1, -1]) { let e = x + d * 48, q = archAt(e, s); if (Math.abs(e - A.x) > A.half - 22) continue; timber(cord, [a[0], a[1], a[2] + d], [q[0], q[1] - 4, q[2] + d], 0.62, 0.62, d > 0 ? GD : NV, 0, { ends: false }); } }
        const m = pick(23, 17, 8); for (let i = 1; i < m; i++) { const q = archAt(mixN(x0, x1, i / m), s); k.b.put("lamp", ell([q[0], q[1] + 8.4, q[2]], [2.7, 2.7, 2.7], i % 2 ? WARM : CREAM, { nu: 6, nv: 4 })); } }
        /* the rail */
        const np = 12, h = 42, z = Z + s * RAIL, rail = (y0, y1, w, c, f = paint) => box(f, X0 + 12, y0, s * RAIL - w, X1 - 12, y1, s * RAIL + w, c, { low: y0 > 30 }), xs = (i) => mixN(X0 + 14, X1 - 14, i / np);
        rail(h - 3, h - 0.6, 2.4, STEEL); rail(h - 0.6, h + 1, 3.6, BRASS, metal); rail(5, 7.4, 1.4, STEEL); rail(29.4, 31, 1.1, NV);
        for (let i = 0; i <= np; i++) {
            const x = xs(i); paint.beam([x, 21, z], WORLD, [2.3, 21, 2.3], STEEL, 0, { low: false }); if (i === np) break;
            for (let j = 1, b = pick(6, 5, 2); j < b; j++) paint.beam([mixN(x, xs(i + 1), j / b), 23, z], WORLD, [0.75, 16.5, 0.75], STEEL, 0, { ends: false });
            if (i % 3 === 1) { const p = [xs(i + 0.5), h + 1, z]; k.b.put("metal", lathe(p, [[3.6, 0], [2, 2], [1.6, 5], [3, 6.4], [2.4, 7.4]], BRASS, { nu: 8 })); k.b.put("lamp", ell([p[0], h + 12.4, z], [5.4, 5.4, 5.4], CREAM, { nu: 12, nv: 8 })); k.shines.push([p[0], h + 12, z, 46, mul(WARM, 0.22), 8]); }
        }
        /* where you step off: a white pillar with a lantern on each side */
        { const x = X1 - 6, c = Z + s * 80; paint.beam([x, 54, c], WORLD, [8, 42, 8], [mul(STEEL, 0.9), STEEL], 0, { low: false }); paint.beam([x, 30, c], WORLD, [9, 3, 9], NV, 0); paint.beam([x, 98, c], WORLD, [11, 2.6, 11], GD, 0); const g = lantern(k.b, [x, 136, c], 1.05); k.b.put("lamp", { ...g, c: g.c.map((_, i) => WARM[i % 3]) }); k.shines.push([x, 114, c, 84, mul(WARM, 0.3), 14]); k.lights.push([x, 114, c, 0.5]); }
    }
    if (!own) for (const x of [-92, 0, 92].map((v) => A.x + v)) { const a = archAt(x, -1), c = archAt(x, 1); bunting(k, [a[0], a[1] - 5, a[2] + 4], [c[0], c[1] - 5, c[2] - 4], 13, 21, Math.round(x)); }
    /* the gateway: a hoop you walk in through, the name on its board over it, a ball on each post */
    if (!own) {
        const y = 214, h = 19.2, F = [[0, 0, -1], [1, 0, 0], [0, 1, 0]]; k.b.put("smooth", ring([GX, HOOP.y, Z], F, HOOP.r, 6.6, ORANGE, { nu: 10, nv: pick(58, 60, 92) }));
        for (const s of [1, -1]) {
            const b = (y0, y1, r, c, f = paint, o = {}) => f.beam([GX, (y0 + y1) / 2, Z + s * LEG], WORLD, [r, (y1 - y0) / 2, r], c, 0, o); b(-6, 16, 15, mul(STONE, 1), stone, { low: false }); b(16, 19, 12.6, mul(STONE, 1.16), stone, { low: false }); b(19, 246, 7.6, [mul(STEEL, 0.92), STEEL], paint, { low: false }); for (const v of [30, 170]) b(v, v + 6, 8.6, NV); b(36, 38, 8.4, GD); b(176, 178, 8.4, GD); b(246, 250, 11, GD);
            stone.beam([GX, 3, Z + s * 78], WORLD, [13, 9, 15], mul(STONE, 1), 0, { low: false }); hoopBall(k, [GX, 264, Z + s * LEG], 15.5, R > 1); paint.beam([GX, HOOP.y, Z + s * 117], WORLD, [4, 9, 6], NV, 0);
        }
        paint.beam([GX, y, Z], WORLD, [6, h + 7, LEG - 7.6], NV, 0); for (const e of [1, -1]) metal.beam([GX, y + e * (h + 8.6), Z], WORLD, [9, 2, LEG - 7.6], BRASS, 0);
        for (const e of [1, -1]) { const X = GX - e * 6.4, hw = 116; pic(k.faces, uv.name, [X, y - hw * 0.15, Z - e * hw], [X, y - hw * 0.15, Z + e * hw], [X, y + hw * 0.15, Z + e * hw], [X, y + hw * 0.15, Z - e * hw], [-e, 0, 0]); const n = pick(15, 12, 7); for (const v of e > 0 ? [1, -1] : [1]) for (let i = 0; i < n; i++) k.b.put("lamp", ell([GX - e * 9.6, y + v * (h + 8.6), Z + mixN(-108, 108, i / (n - 1))], [2.5, 2.5, 2.5], i % 2 ? WARM : CREAM, { nu: 6, nv: 4 })); }
        k.lights.push([GX, 170, Z, 0.7]);
    }
    k.b.put("wood", wood).put("paint", paint).put("stone", stone).put("metal", metal).put("smooth", cord);
}

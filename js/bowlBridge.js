/* ==========================================
   Anchor Board — the bridge to the soccer stadium's island (Dec 26 2026): from the landing behind the park's soccer field, over the water, to Full Tide Stadium. It is the arena's bridge (js/arenaBridge.js: the
   deck, the legs, the rails and their lamps), turned round and painted like a pitch, with a goal in the middle of it in place of the two arches: its net is what the deck hangs from.
     bridge(k, uv, own)     everything, on the town's map, into the town's kit (js/townKit.js). uv.name: the name's picture (js/bowlArt.js)
                       own: the same bridge dressed for another sport (js/ridgeBridge.js, Dec 27): { colors (any of SEA), top (how high its masts go), nets (false: ropes only), ball (football()'s like), lines(paint, x, z, color) on the middle of its deck }
     bridgeSolid       what stops you: [x, z, r]. (The rails need none: js/townMap.js floor() keeps everyone to the middle of BOWL.span)
   It is made where the arena's lies and then moved as a whole: a point (x, z) of it goes to (OX - x, OZ - z).
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, lathe, ell, tube } from "./coastSkin.js?v=10";
import { kit, into, pic, bunting, timber, WHITE, STONE, NAVY, BRASS, WARM, CREAM } from "./townKit.js?v=9";
import { ARENA, BOWL } from "./parkMap.js?v=16";
import { bridge as deckOf, HANG } from "./arenaBridge.js?v=4";
import { paintLine, paintArc } from "./parkPlace.js?v=18";
import { football } from "./bowlHouse.js?v=3";
const { rgb, mul, mixN, WORLD, clamp } = G, S = ARENA.span, Z = S.z, OX = BOWL.span.x1 + S.x0, OZ = BOWL.span.z + S.z, { X1 } = HANG, MID = (S.x0 + S.x1) / 2, STEEL = mul(WHITE, 1.04), LINE = mul(WHITE, 1.1);
const SEA = { GREENS: [rgb("#4BA64C"), rgb("#358C3D")], SNOW: rgb("#F6F3EA"), NV: mul(NAVY, 0.85), FLAGS: [rgb("#F0A92B"), rgb("#E8503A")] };
const GX = S.x0 - 3, LEG = 124, HIGH = 268, MOUTH = 214, foot = 74, lean = 24;   // the gateway: where it stands and how far out its posts are; the goal in the middle: how high its masts go, how high its bar is (from the landing the stadium's name shows under it), how far out they stand at the deck and how much further at the top
const back = ([x, z, r]) => [OX - x, OZ - z, r], masts = (TOP) => (s, y) => [MID, y, Z + s * (foot + (lean * y) / TOP)];
export const bridgeSolid = [...[1, -1].flatMap((s) => [[GX, Z + s * 80, 14], [GX, Z + s * 102, 14], [GX, Z + s * LEG, 14]]), ...[1, -1].map((s) => [X1 - 6, Z + s * 80, 12])].map(back);

export function bridge(K, uv, own = {}) {
    const { GREENS, SNOW, NV, FLAGS } = { ...SEA, ...own.colors }, TOP = own.top || HIGH, mast = masts(TOP), orb = own.ball || football;
    const D = G.points(100, 1), R = D > 70 ? 0 : D > 40 ? 1 : 2, pick = (...v) => v[R], k = kit(), paint = flat(), metal = flat(), cord = flat();
    /* the deck: mown in stripes, a white line down both sides, and the halfway line and circle in the middle */
    deckOf(k, uv, { deck: (i, j, n, c) => mul(GREENS[Math.floor((i / n) * 10) % 2], 0.62 + 0.55 * clamp((c[0] + c[1] + c[2]) * 1.1, 0.4, 1)), edge: [[44.5, 49, LINE]] });
    if (own.lines) own.lines(paint, MID, Z, LINE); else { paintLine(paint, MID, Z - 44, MID, Z + 44, 4.2, 0.95, LINE); paintArc(paint, MID, Z, 30, 0, G.TAU, 4.2, 1, LINE, 24); paint.quad([MID - 3.4, 1.1, Z - 3.4], [MID + 3.4, 1.1, Z - 3.4], [MID + 3.4, 1.1, Z + 3.4], [MID - 3.4, 1.1, Z + 3.4], LINE, { out: [0, 1, 0] }); }
    /* the goal it hangs from: two masts leaning a little outward, a bar across, and its net down to both ends of the deck */
    k.b.put("smooth", ...[1, -1].map((s) => tube([mast(s, -20), mast(s, MOUTH), mast(s, TOP)], (t) => 8.6 - 2.4 * t, SNOW, { nu: pick(12, 10, 7), nv: 4 })), tube([mast(-1, MOUTH), mast(1, MOUTH)], 6.6, SNOW, { nu: pick(12, 10, 7), nv: 1 })); for (const s of [1, -1]) { const p = mast(s, 4); paint.beam([MID, -4, Z + s * 73], WORLD, [15, 14, 13], STEEL, 0, { low: false }); k.b.put("metal", lathe([p[0], 11, p[2]], [[13, 0], [13, 4], [9, 7]], BRASS, { nu: 12 })); orb(k, [MID, TOP + 11, mast(s, TOP)[2]], 12.5, G.turned(WORLD, [20 * s, 30, 8]), 2); }
    const n = pick(7, 6, 5), rows = own.nets === false ? 0 : pick(3, 2, 0); for (const s of [1, -1]) for (const d of [1, -1]) {
        const low = (i) => [MID + d * mixN(40, 294, i / (n - 1)), 3, Z + s * 63.5], high = (i) => mast(s, mixN(MOUTH - 34, TOP - 8, i / (n - 1))), at = (i, t) => G.lerp(high(i), low(i), t); for (let i = 0; i < n; i++) { timber(cord, high(i), low(i), 0.7, 0.7, LINE, 0, { ends: false }); metal.beam(low(i), WORLD, [3, 2.6, 3], BRASS, 0, { low: false }); }
        for (let j = 1; j <= rows; j++) for (let i = 0; i < n - 1; i++) timber(cord, at(i, j / (rows + 1)), at(i + 1, j / (rows + 1)), 0.55, 0.55, LINE, 0, { ends: false });
        bunting(k, [MID + d * 6, TOP - 10, mast(s, TOP)[2]], [MID + d * 286, 52, Z + s * 68], 9, 24, d > 0 ? 2 : 0);
    }
    /* the gateway: a goal again, the name on its bar, a corner flag on each post */
    { const y = 205, h = 19.2, tall = 232; for (const s of [1, -1]) {
        k.b.put("smooth", tube([[GX, 0, Z + s * LEG], [GX, tall, Z + s * LEG]], 8.4, SNOW, { nu: pick(14, 11, 8), nv: 1 })); k.b.put("stone", lathe([GX, -6, Z + s * LEG], [[20, 0], [20, 20], [16, 24], [9, 24]], mul(STONE, 1.05), { nu: 14 })); k.b.put("metal", lathe([GX, 18, Z + s * LEG], [[11, 0], [11, 4], [8.6, 6]], BRASS, { nu: 12 }), ell([GX, tall + 5, Z + s * LEG], [7, 7, 7], BRASS, { nu: 10, nv: 7 }));
        paint.beam([GX, 3, Z + s * 78], WORLD, [13, 9, 15], mul(STONE, 1), 0, { low: false }); paint.beam([GX, 21, Z + s * 78], WORLD, [8, 10, 9], NV, 0); k.b.put("lamp", ell([GX, 37, Z + s * 78], [7, 7, 7], CREAM, { nu: 10, nv: 7 })); k.shines.push([GX, 37, Z + s * 78, 56, mul(WARM, 0.24), 8]);
        const c = flat(), m = 5, L = 74, y1 = tall - 2, z = Z + s * LEG; for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) { const q = (u, v) => [GX + u * L, y1 - 44 * v + (v - 0.5) * 44 * u * 0.86, z]; c.quad(q(i / m, (j + 1) / 2), q((i + 1) / m, (j + 1) / 2), q((i + 1) / m, j / 2), q(i / m, j / 2), s > 0 ? FLAGS[0] : FLAGS[1], { out: [0, 0, 1] }); } const g = c.done(); for (let i = 0; i < g.t.length / 2; i++) { const u = (g.p[i * 3] - GX) / L; g.t[i * 2] = u; g.t[i * 2 + 1] = u * 0.8; } k.flags.push(g); }
      paint.beam([GX, y, Z], WORLD, [6, h + 7, LEG - 7.6], NV, 0); for (const e of [1, -1]) metal.beam([GX, y + e * (h + 8.6), Z], WORLD, [9, 2, LEG - 7.6], BRASS, 0);
      for (const e of [1, -1]) { const X = GX - e * 6.4, hw = 116; pic(k.faces, uv.name, [X, y - hw * 0.15, Z - e * hw], [X, y - hw * 0.15, Z + e * hw], [X, y + hw * 0.15, Z + e * hw], [X, y + hw * 0.15, Z - e * hw], [-e, 0, 0]); const m = pick(15, 12, 7); for (const v of e > 0 ? [1, -1] : [1]) for (let i = 0; i < m; i++) k.b.put("lamp", ell([GX - e * 9.6, y + v * (h + 8.6), Z + mixN(-108, 108, i / (m - 1))], [2.5, 2.5, 2.5], i % 2 ? WARM : CREAM, { nu: 6, nv: 4 })); }
      k.lights.push([GX, 160, Z, 0.7]); }
    k.b.put("paint", paint).put("metal", metal).put("smooth", cord); into(K, k, [OX, 0, OZ], 180);
}

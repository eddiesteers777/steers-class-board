/* ==========================================
   Anchor Board — kart country as it looks from the fair (Dec 26 2026, QUEUE 395): its hills, its woods and two balloons, far off behind the carnival games. The same hills as js/kartMap.js, drawn with
   few triangles, so what they see from the fair is where they drive.
     kartFar(b, rank)    puts it into a bag (js/coastSkin.js), in the fair's own places
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat } from "./fairSkin.js?v=6";
import { wild, shore, FAIR, KETTLE } from "./kartMap.js?v=1";
const { rgb, mixN, clamp, smooth, ell, lathe, tube, surf } = G, tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k], blend = (a, b, t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t), mixN(a[2], b[2], t)];
const GRASS = rgb("#5E8E3C"), MOSS = rgb("#3E6B30"), SAND = rgb("#D3B88C"), ROCK = rgb("#A8703F"), PINE = rgb("#2C5230"), LEAF = rgb("#4C7F34"), CREAM = rgb("#F4E9D2"), CORAL = rgb("#E2583E"), GOLD = rgb("#F2B33D"), NAVY = rgb("#1E3E7E"), WOOD = rgb("#7A5636");
export function kartFar(b, rank = 0) {
    const was = G.detail(1), X = 12600, Z0 = 9640, Z1 = -7400, nx = [64, 48, 34][rank], nz = [44, 32, 22][rank], at = (u, v) => [mixN(-X, X, u), mixN(Z0, Z1, v ** 1.15)];
    const steep = (x, z) => Math.hypot(wild(x + 90, z) - wild(x - 90, z), wild(x, z + 90) - wild(x, z - 90)) / 180;
    try {
        b.put("turf", surf(nx, nz, (u, v) => { const [x, z] = at(u, v); return [x - FAIR.x, Math.max(-150, wild(x, z)), z - FAIR.z]; }, (u, v) => { const [x, z] = at(u, v), d = -shore(x, z), g = blend(GRASS, MOSS, 0.5 + 0.5 * Math.sin(x * 0.0021 + z * 0.0013)); return blend(blend(SAND, g, smooth((Math.min(d, (9330 - z) * 1.6 + 200 + 60 * Math.sin(x * 0.004)) - 200) / 420)), tone(ROCK, 0.82 + 0.3 * Math.sin(wild(x, z) * 0.012)), clamp((steep(x, z) - 0.42) * 2.6, 0, 1)); }, { round: false, flip: false }));
        // trees: many on the ridge, some everywhere, none on the hill's top
        let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0, n = [230, 150, 80][rank]; i < n; i++) {
            const pine = i % 3 > 0, x = pine ? -9300 + (rnd() - 0.5) * 4600 : (rnd() - 0.5) * 21000, z = pine ? 5200 - rnd() * 8600 : 9000 - rnd() * 12000, y = wild(x, z); if (y < 30 || shore(x, z) > -300 || Math.hypot(x - KETTLE.x, z - KETTLE.z) < 2400 || steep(x, z) > 0.8 || (z > 7000 && Math.abs(x) < 2600)) continue;
            const h = (pine ? 420 : 250) * (0.8 + 0.5 * rnd()), o = [x - FAIR.x, y, z - FAIR.z], c = tone(pine ? PINE : LEAF, 0.8 + 0.4 * rnd());
            b.put("turf", pine ? lathe(o, [[h * 0.27, h * 0.1], [h * 0.13, h * 0.58], [0, h]], c, { nu: 6 }) : ell([o[0], y + h * 0.6, o[2]], [h * 0.42, h * 0.42, h * 0.42], c, { nu: 7, nv: 5 }));
        }
        // clumps of trees along the near shore, and behind them
        for (let i = 0, n = [64, 48, 30][rank]; i < n; i++) {
            const x0 = (rnd() - 0.5) * 17000, z0 = i % 2 ? 8950 - 500 * rnd() : 8300 - 3600 * rnd(); if ((Math.abs(x0) < 1900 && z0 > 7900) || shore(x0, z0) > -330) continue;
            for (let j = 0, m = 2 + Math.floor(rnd() * 3); j < m; j++) { const x = x0 + (rnd() - 0.5) * 420, z = z0 + (rnd() - 0.5) * 260, y = wild(x, z), h = 215 * (0.75 + 0.5 * rnd()), X1 = x - FAIR.x, Z2 = z - FAIR.z, c = tone(LEAF, 0.72 + 0.5 * rnd()); b.put("bark", tube([[X1, y - 10, Z2], [X1, y + h * 0.5, Z2]], h * 0.05, WOOD, { nu: 4, nv: 1, caps: false })); b.put("turf", ell([X1, y + h * 0.68, Z2], [h * 0.36, h * 0.3, h * 0.36], c, { nu: 7, nv: 5 }), ell([X1 + h * 0.16, y + h * 0.88, Z2 - h * 0.05], [h * 0.25, h * 0.21, h * 0.25], tone(c, 1.15), { nu: 6, nv: 4 })); }
        }
        // the paddock: two stands with striped roofs, a fence and some flags
        { const F = flat(), y = 62, at2 = (x, z) => [x - FAIR.x, z - FAIR.z], box = (x, y0, z, w, h, d, c) => { const [a, c2] = at2(x, z); F.box(a - w / 2, y0, c2 - d / 2, a + w / 2, y0 + h, c2 + d / 2, c); };
          for (const [x, z, c] of [[-1150, 8420, CORAL], [820, 8420, NAVY]]) { for (let i = 0; i < 4; i++) box(x, y + i * 46, z - i * 60, 900, 46, 60, i % 2 ? CREAM : c); for (let i = 0; i < 10; i++) box(x - 450 + 45 + i * 90, y + 330, z - 90, 90, 14, 330, i % 2 ? CREAM : c); for (const s of [-430, 0, 430]) box(x + s, y, z - 230, 16, 330, 16, CREAM); }
          for (let x = -2300; x < 2300; x += 230) { box(x, y - 20, 9060, 14, 84, 14, CREAM); for (const h of [24, 50]) box(x + 115, y + h, 9060, 230, 9, 6, CREAM); }
          for (let i = 0; i < 8; i++) { const x = -1900 + i * 520 + (i > 3 ? 160 : 0); box(x, y, 8780, 9, 380, 9, CREAM); box(x + 56, y + 300, 8780, 104, 66, 5, [GOLD, CORAL, NAVY, CREAM][i % 4]); } b.put("paint", F); }
        // the big jump on the hill's shoulder, and two balloons over the land
        { const x = KETTLE.x + 900, z = KETTLE.z + 1000, y = wild(x, z), o = [x - FAIR.x, y, z - FAIR.z]; for (const s of [-1, 1]) b.put("wood", tube([[o[0] + s * 260, y - 40, o[2]], [o[0] + s * 260, y + 560, o[2]]], 34, WOOD, { nu: 5, nv: 1 })); b.put("wood", tube([[o[0] - 330, y + 520, o[2]], [o[0] + 330, y + 520, o[2]]], 60, GOLD, { nu: 5, nv: 1 })); }
        for (const [x, y, z, r, c] of [[2900, 1750, 3400, 330, [CORAL, CREAM]], [-6600, 2300, 1500, 360, [NAVY, GOLD]]]) { const o = [x - FAIR.x, y, z - FAIR.z]; b.put("cloth", ell(o, [r, r * 1.12, r], (u) => c[Math.floor(u * 12) % 2], { nu: [24, 18, 12][rank], nv: 9 })); b.put("wood", ell([o[0], y - r * 1.55, o[2]], [r * 0.2, r * 0.16, r * 0.2], WOOD, { nu: 6, nv: 4 })); }
    } finally { G.detail(was); }
}

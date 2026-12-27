/* ==========================================
   Anchor Board — Riptide Stadium from outside (Dec 27 2026): the football stadium Harbor Gridiron is played in, straight behind Harbor Park (js/parkMap.js RIDGE). Eddie: "use the shell of the soccer stadium". So the
   building IS js/bowlHouse.js, every wall, sail and lamp of it; here is only what makes it football: a football's leather, stripes and laces for a wall, tall yellow goal posts to walk in between, brick red and cream.
     house(k, uv)               into kit k (js/townKit.js) on its own map, as js/bowlHouse.js house() does. uv: js/ridgeArt.js's pictures
     football(k, o, r, F, R)    a football, its middle at o, r half as long, lying along F's x
     RED                        its colors, for js/ridgeIsle.js and js/ridgeBridge.js
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, place } from "./coastSkin.js?v=10";
import { STONE } from "./townKit.js?v=9";
import { RIDGE } from "./parkMap.js?v=15";
import { ball } from "./parkPlace.js?v=17";
import { house as shell } from "./bowlHouse.js?v=2";
const { rgb, mul, WORLD } = G, { w, h, out } = RIDGE.door;
export const RED = { cream: rgb("#F8EEDA"), dark: rgb("#4A1014"), brick: rgb("#8E2A1C"), leather: rgb("#A03A22"), orange: rgb("#F0812B"), post: rgb("#F6C43A"), wine: rgb("#6B1719") };
export const football = (k, o, r, F = WORLD, R = 0) => { const was = G.detail(1); G.detail(R > 1 ? was * 0.6 : was); try { k.b.put("smooth", ...ball("snap", r).map((g) => place(g, o, F))); } finally { G.detail(was); } };

/** The wall, as js/bowlShape.js WALLED lists it (five: a cream piece): two cream stripes all the way round, and between every other pair of panels a row of laces. */
const LACED = (() => {
    const l = [], N = 24, box = (s0, s1, v0, v1, five) => l.push({ five, at: [[s0, v0], [s1, v0], [s1, v1], [s0, v1]] });
    for (let i = 0; i < N; i++) { const at = (u) => (i + u) / N; for (const [a, b, c] of [[0, 0.17, false], [0.17, 0.27, true], [0.73, 0.83, true], [0.83, 1, false]]) box(at(0), at(1), a, b, c); if (i % 2) { box(at(0), at(1), 0.27, 0.73, false); continue; } box(at(0), at(0.34), 0.27, 0.73, false); box(at(0.66), at(1), 0.27, 0.73, false); for (let j = 0; j < 5; j++) box(at(0.34), at(0.66), 0.27 + j * 0.092, 0.27 + (j + 1) * 0.092, !(j % 2)); }
    return l;
})();
/** The goal posts at both ends of the field inside, the size that field makes them. */
function goals(f, hx) { for (const e of [1, -1]) { const x = e * (hx - 2), c = RED.post; f.beam([x + e * 10, 12, 0], WORLD, [1.6, 12, 1.6], c, 0).beam([x + e * 5, 25, 0], WORLD, [6, 1.4, 1.4], c, 0).beam([x, 26, 0], WORLD, [1.4, 1.4, 23], c, 0); for (const s of [1, -1]) f.beam([x, 52, s * 23], WORLD, [1.2, 26, 1.2], c, 0); } }
/** The front door: goal posts, one on either side of whoever walks in, the bar over their heads, the name between the uprights. Padded in wine red to a student's height, a ribbon on each tip as on a real one. */
function gate(k, R) {
    const X = w + 12, H = h + 12, top = 560, nu = [16, 12, 8][R], f = flat(), c = flat(); for (const e of [1, -1]) {
        k.b.put("smooth", tube([[e * X, 0, out], [e * X, top, out]], 10, RED.post, { nu, nv: 1 }), lathe([e * X, 0, out], [[18, 8], [19, 12], [19, 128], [18, 132], [10, 132]], RED.wine, { nu })); k.b.put("stone", lathe([e * X, 0, out], [[25, 0], [25, 7], [18, 9]], mul(STONE, 1.05), { nu })); f.beam([e * X, 70, out + 18.6], WORLD, [5, 40, 1], RED.cream, 0);
        for (let i = 0; i < 4; i++) c.quad(...[[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [e * X + 10 + ((i + u) * 70) / 4, top - 6 - 20 * v, out]), RED.orange, { out: [0, 0, 1] }); }
    k.b.put("smooth", tube([[-X, H, out], [X, H, out]], 10, RED.post, { nu, nv: 1 })); k.b.put("paint", f); const g = c.done(); for (let i = 0; i < g.t.length / 2; i++) { const u = (g.p[i * 3] - (g.p[i * 3] > 0 ? X : -X) - 10) / 70; g.t[i * 2] = u * 2; g.t[i * 2 + 1] = u; } k.flags.push(g);
}
export const house = (k, uv) => shell(k, uv, { walled: LACED, ball: football, goals, gate, colors: { SNOW: RED.cream, NV: RED.dark, DEEP: RED.dark, GD: RED.orange, TIDE: RED.brick, BLUE: RED.wine, FIVES: [RED.cream, RED.cream], SIXES: RED.leather, FLAGS: [RED.orange, RED.cream], HAZE: rgb("#F0702E") } });

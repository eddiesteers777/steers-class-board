/* ==========================================
   Anchor Board — what My Path's world is made of (js/path3d.js puts it together; the map is js/pathMap.js): islands that
   grow, the lamps on them, boardwalks, and the lighthouse in the middle. Shapes only: no page, no student data.

   An island shows how a standard is going, so growth is something you can see from far away:
     none        bare rock and sand            nothing scored yet
     notyet      sand, first sprouts           class data says Not Yet
     developing  grass and trees               Developing
     secure      full green, flowers, a flag   Secure
   Its three lamps are the student's own practice there (one a level). Units: a student is 97 tall, the ground is y = 0.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat } from "./hallKit.js?v=4";
const { TAU, D2R, smooth, mixN, clamp, rgb, tint, dark, light, lathe, tube, ring, ell, surf, place, turned, WORLD, merge } = G;

export const SEA = -46, STATES = ["none", "notyet", "developing", "secure"];
const SAND = rgb("#D9BE93"), ROCK = rgb("#6E7FA8"), STONE = rgb("#8D9CC0"), GRASS = rgb("#4FA35B"), RICH = rgb("#3E9E62"), WOOD = rgb("#9A6B45"), PALE = rgb("#F4F7FB"), NAVY = rgb("#16306E"), DEEP = rgb("#0B2150"), GOLD = rgb("#F2B33D"), LEAF = rgb("#4DB36E"), LEAF2 = rgb("#2F8D63"), SNOW = rgb("#DCE6F8");
const FLOWERS = ["#FF8FB8", "#FFD166", "#B79BFF", "#FF9B6A", "#FFFFFF"].map(rgb);
/** The same "random" numbers every time for the same island. */
const seeded = (s) => { let a = 0; for (const c of String(s)) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Shapes sorted by how they are drawn: "land" (lit) or "glow" (its own light). */
export const bag = () => { const by = { land: [], glow: [] }; return { by, put(k, ...g) { by[k].push(...g); return this; } }; };
const boxes = (fn) => { const f = flat(); fn(f); return f.done(); };
/** A block with rounded edges, standing on y. */
const block = (x, y, z, w, h, d, col, yaw = 0) => ell([x, y + h / 2, z], [w / 2, h / 2, d / 2], (u, v, q) => (Array.isArray(col[0]) ? G.lerp(col[0], col[1], clamp((q[1] - y) / h, 0, 1)) : dark(col, 0.72 + 0.28 * clamp((q[1] - y) / h, 0, 1))), { nu: 16, nv: 8, e: 0.22, ey: 0.22, F: yaw ? turned(WORLD, [0, yaw, 0]) : WORLD });

/* ---------- the ground of an island ---------- */
function ground(r, st, rnd, rich) {
    const k = [rnd() * TAU, rnd() * TAU, rnd() * TAU], edge = (a) => 1 + 0.035 * Math.sin(a * 3 + k[0]) + 0.028 * Math.sin(a * 5 + k[1]) + 0.015 * Math.sin(a * 9 + k[2]);
    const g = STATES.indexOf(st), top = g <= 0 ? tint(SAND, STONE, 0.45) : g === 1 ? tint(SAND, GRASS, 0.28) : g === 2 ? tint(GRASS, SAND, 0.12) : RICH, shore = g <= 0 ? tint(SAND, STONE, 0.25) : SAND;
    // from the middle out to the edge, over it, and down into the water
    const rows = [[0, 0], [0.3, 0], [0.62, 0], [0.86, -0.4], [0.97, -3], [1.03, -10], [1.04, -22], [1.0, -34], [1.05, -50], [1.1, -70]], cols = [top, top, top, G.lerp(top, shore, 0.35), shore, dark(shore, 0.9), ROCK, dark(ROCK, 0.72), dark(ROCK, 0.5), dark(ROCK, 0.3)];
    return surf(40, rows.length - 1, (u, v) => { const q = rows[Math.round(v * (rows.length - 1))], a = TAU * (u - 0.5), e = q[0] < 0.7 ? 1 : edge(a); return [r * q[0] * e * Math.sin(a), q[1] + (q[0] > 1 ? 3 * Math.sin(a * 7 + k[1]) : 0), r * q[0] * e * Math.cos(a)]; },
        (u, v) => { const i = Math.round(v * (rows.length - 1)), n = 0.92 + 0.16 * Math.abs(Math.sin(u * 40 + i * 1.7 + k[0])); return G.mul(cols[i], i < 3 ? (rich ? 1.02 : 1) * (0.94 + 0.1 * Math.sin(u * 25 + i * 2)) : n); }, { flip: true, keep: "rows" });
}
/** A round toy tree, its leaves shaded from below. */
function tree(x, z, h, c = LEAF) {
    const r = h * 0.33, ball = (y, k, q) => ell([x, y, z], [r * k, r * k * 0.92, r * k], (u, v) => tint(dark(q, 0.5), light(q, 0.1), smooth(v)), { nu: 11, nv: 7 });
    return [tube([[x, -2, z], [x + 1, h * 0.3, z], [x, h * 0.55, z]], (t) => h * (0.05 - 0.02 * t), dark(WOOD, 0.8), { nu: 6, nv: 3, caps: false }), ball(h * 0.62, 1, c), ball(h * 0.9, 0.68, light(c, 0.05))];
}
const pine = (x, z, h, c = LEAF2) => [tube([[x, -2, z], [x, h * 0.3, z]], h * 0.045, dark(WOOD, 0.75), { nu: 6, nv: 1, caps: false }), ...[0, 1, 2].map((i) => lathe([x, h * (0.18 + 0.24 * i), 0 + z], [[h * (0.27 - 0.06 * i), 0], [h * (0.2 - 0.05 * i), h * 0.06], [0, h * 0.36]], (u, v) => tint(dark(c, 0.5), light(c, 0.12 + 0.05 * i), v), { nu: 10 }))];
const rock = (x, z, r, rnd) => ell([x, r * 0.35, z], [r, r * 0.72, r * (0.7 + 0.4 * rnd())], (u, v) => dark(STONE, 0.5 + 0.55 * v), { nu: 8, nv: 5, F: turned(WORLD, [8, rnd() * 360, 6]) });
const tuft = (x, z, rnd, c) => [0, 1, 2].map((i) => { const a = rnd() * TAU, h = 11 + rnd() * 8; return tube([[x + 3 * Math.sin(i * 2.1), -1, z + 3 * Math.cos(i * 2.1)], [x + 5 * Math.sin(a), h, z + 5 * Math.cos(a)]], (t) => 1.7 * (1 - t) + 0.3, dark(c, 0.9), { nu: 4, nv: 1, caps: false }); });
const flower = (x, z, c, rnd) => { const h = 13 + rnd() * 8; return [tube([[x, -1, z], [x + 1.5, h, z]], 0.8, LEAF2, { nu: 4, nv: 1, caps: false }), ell([x + 1.5, h + 1.5, z], [4.6, 2.6, 4.6], c, { nu: 8, nv: 5 }), ell([x + 1.5, h + 3.4, z], [1.8, 1.5, 1.8], GOLD, { nu: 6, nv: 4 })]; };

/* ---------- what stands on each kind of island: the math of its trail, built big ---------- */
const KIND = {
    // rates and slope: a windmill, so many turns for so much wind (its sails turn: path3d.js)
    mill(put, c) { put("land", lathe([0, 0, 0], [[34, 0], [31, 8], [25, 70], [20, 128], [22, 131], [0, 158]], (u, v) => (v > 0.72 ? dark(c, 0.85) : tint(PALE, SNOW, 0.5 + 0.5 * Math.sin(u * TAU * 4))), { nu: 14 }), block(0, 0, 29, 17, 34, 7, dark(WOOD, 0.8)), ell([0, 126, 24], [5, 5, 7], GOLD, { nu: 8, nv: 6 })); put("glow", ell([0, 78, 24.4], [6, 8, 2], light(GOLD, 0.3), { nu: 10, nv: 6 })); },
    // numbers: crystals above and below, one the mirror of the other
    crystal(put, c) { [[0, 0, 26, 128, 4], [34, 12, 17, 78, -10], [-32, 8, 19, 92, 9], [14, 36, 12, 48, -14], [-16, 34, 11, 40, 12]].forEach(([x, z, r, h, tilt], i) => { const F = turned(WORLD, [z ? 6 : 0, i * 20, tilt]); put("land", surf(6, 3, (u, v) => { const q = [[r * 0.8, -4], [r, h * 0.18], [r * 0.94, h * 0.72], [0, h]][Math.round(v * 3)], a = TAU * u; return G.at([x, 0, z], F, q[0] * Math.sin(a), q[1], q[0] * Math.cos(a)); }, (u, v) => tint(dark(c, 0.55), light(c, 0.35), v * 0.8 + 0.2 * Math.abs(Math.sin(u * 19))), { keep: "all", flip: false })); }); },
    // equations: a balance, level, because both sides are the same
    scale(put, c) {
        put("land", block(0, 0, 0, 74, 13, 44, NAVY), lathe([0, 12, 0], [[11, 0], [7, 8], [5.5, 96], [8, 100], [0, 112]], GOLD, { nu: 12 }), tube([[-66, 104, 0], [0, 110, 0], [66, 104, 0]], 4.2, GOLD, { nu: 8, nv: 8 }));
        for (const s of [1, -1]) { put("land", lathe([s * 64, 42, 0], [[0, 0], [22, 2], [29, 11], [30, 12.5], [27, 12], [0, 7]], light(NAVY, 0.12), { nu: 16 }), ...[0, 1, 2].map((i) => { const a = (TAU * i) / 3; return tube([[s * 64 + 27 * Math.sin(a), 54, 27 * Math.cos(a)], [s * 64, 104, 0]], 0.9, light(GOLD, 0.3), { nu: 4, nv: 1, caps: false }); })); }
        put("land", block(-64, 50, 0, 24, 24, 24, c), ...[-1, 0, 1].map((i) => ell([64 + i * 13, 58, (i % 2) * 6], [7.5, 7.5, 7.5], light(c, 0.35), { nu: 10, nv: 7 })));
    },
    // data: stone columns the shape of a graph with a middle
    bars(put, c) { [26, 52, 84, 118, 92, 60, 34].forEach((h, i) => { const x = (i - 3) * 23, z = 5 * Math.abs(i - 3); put("land", surf(6, 3, (u, v) => { const q = [[13, -4], [13, h], [11.4, h + 2.4], [0, h + 3]][Math.round(v * 3)], a = TAU * (u + 1 / 12); return [x + q[0] * Math.sin(a), q[1], z + q[0] * Math.cos(a)]; }, (u, v) => (v > 0.5 ? light(c, 0.25) : tint(dark(c, 0.42), c, v * 2 * (0.75 + 0.25 * Math.abs(Math.sin(u * 19))))), { keep: "all", flip: false })); }); },
    // chance: two dice and a stack of counters
    dice(put, c) {
        const die = (x, y, z, s, yaw, col, up, front, side) => { const F = turned(WORLD, [0, yaw, 0]), pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }, h = s / 2, dot = (p) => ell(G.at([x, y + h, z], F, ...p), [s * 0.085, s * 0.085, s * 0.085], light(DEEP, 0.02), { nu: 7, nv: 5 });
            put("land", ell([x, y + h, z], [h, h, h], (u, v, q) => dark(col, 0.62 + 0.38 * clamp((q[1] - y) / s, 0, 1)), { nu: 16, nv: 12, e: 0.26, ey: 0.26, F })); const q = s * 0.25;
            pips[up].forEach(([a, b]) => put("land", dot([a * q, h - 1, b * q]))); pips[front].forEach(([a, b]) => put("land", dot([a * q, b * q, h - 1]))); pips[side].forEach(([a, b]) => put("land", dot([h - 1, a * q, b * q]))); };
        die(-30, 0, 0, 62, 24, PALE, 5, 3, 6); die(36, 0, 14, 50, -18, light(c, 0.12), 2, 4, 1); die(-22, 61, 2, 40, 52, GOLD, 6, 1, 3); [0, 1, 2, 3].forEach((i) => put("land", lathe([64, i * 7, -26], [[0, 0], [15, 0], [15, 6], [0, 6.2]], i % 2 ? c : PALE, { nu: 14 })));
    },
    // shapes: the solids themselves
    solids(put, c) { put("land", lathe([-46, 0, 4], [[33, 0], [0, 92]], (u, v) => tint(dark(c, 0.55), light(c, 0.2), v), { nu: 20 }), ell([34, 35, 22], [35, 35, 35], (u, v) => tint(dark(GOLD, 0.45), light(GOLD, 0.25), smooth(v)), { nu: 20, nv: 14 }), block(18, 0, -44, 58, 88, 58, light(NAVY, 0.16), 18), surf(4, 2, (u, v) => { const r = [36, 36, 0][Math.round(v * 2)], a = TAU * (u + 0.09); return [18 + r * Math.sin(a), 88 + [0, 1, 46][Math.round(v * 2)], -44 + r * Math.cos(a)]; }, light(c, 0.25), { keep: "all", flip: false })); },
    // circles and volume: rings, one inside the other, over a cylinder
    rings(put, c) { const R = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; put("land", lathe([0, 0, 0], [[46, 0], [46, 26], [43, 29], [0, 30]], (u, v) => tint(dark(NAVY, 0.8), light(NAVY, 0.22), v), { nu: 24 }), ring([0, 84, 0], turned(R, [0, 0, 24]), 50, 5.4, light(c, 0.12), { nu: 8, nv: 40 }), ring([0, 84, 0], turned(R, [0, 0, -38]), 36, 4.2, GOLD, { nu: 8, nv: 32 }), ell([0, 84, 0], [18, 18, 18], (u, v) => tint(dark(c, 0.6), light(c, 0.4), v), { nu: 16, nv: 11 }), lathe([0, 30, 0], [[8, 0], [5, 4], [4, 34]], GOLD, { nu: 10 })); },
    // powers: each stack is twice the one before
    cubes(put, c) { [1, 2, 4, 8].forEach((n, i) => { const x = -66 + i * 44, w = 24; for (let k = 0; k < n; k++) { const col = i > 1 ? k % 2 : 0, lay = i > 1 ? Math.floor(k / 2) : k; put("land", block(x + (i > 1 ? (col - 0.5) * w : 0), lay * w, (i % 2) * 8 - 4, w - 1.5, w - 1.5, w - 1.5, tint(c, k % 2 ? GOLD : PALE, 0.12 + 0.2 * (k % 3)))); } }); },
    // functions: a gate, one thing in and one thing out
    gate(put, c) { put("land", block(-50, 0, 0, 30, 96, 34, light(NAVY, 0.1)), block(50, 0, 0, 30, 96, 34, light(NAVY, 0.1)), block(0, 92, 0, 138, 30, 38, light(NAVY, 0.16)), ring([0, 128, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 20, 5, GOLD, { nu: 7, nv: 24 })); for (let i = 0; i < 8; i++) { const a = (TAU * i) / 8; put("land", block(26 * Math.sin(a), 124 + 26 * Math.cos(a), 0, 8, 8, 9, GOLD, 0)); } put("glow", surf(1, 1, (u, v) => [(u - 0.5) * 70, v * 92, 2], (u, v) => G.mul(light(c, 0.25), 0.55 + 0.45 * v), { round: false, flip: false }), surf(1, 1, (u, v) => [(0.5 - u) * 70, v * 92, -2], (u, v) => G.mul(light(c, 0.25), 0.55 + 0.45 * v), { round: false, flip: false })); },
    // right triangles: a peak with a square on each side
    peaks(put, c) { put("land", boxes((f) => { f.prism([[-46, 0], [46, 0], [-46, 96]], -20, 20, (y) => tint(dark(c, 0.55), light(c, 0.25), y / 96), () => light(c, 0.1)); })); put("land", block(0, 0, 64, 40, 34, 34, GOLD), block(0, 0, -72, 40, 74, 44, light(NAVY, 0.16)), ell([0, 72, 26], [7, 7, 7], PALE, { nu: 8, nv: 6 })); },
};

/** Where on an island the big thing stands: its back, away from the boardwalks. free: directions (radians) taken by walks. */
export function backOf(free) { let best = 0, bd = -1; for (let i = 0; i < 24; i++) { const a = (TAU * i) / 24, d = Math.min(...free.map((f) => Math.abs(Math.atan2(Math.sin(a - f), Math.cos(a - f)))), Math.PI); if (d > bd) { bd = d; best = a; } } return best; }

/**
 * One island, in its own space (its middle at 0, 0). o: { r, kind, st, tint, seed, walks: [radians], lamps: 0-3 }
 * -> { land, glow, solid: [[x, z, r]], lamps: [[x, y, z]], mill: [x, y, z, yaw] or null }
 */
export function isle(o) {
    const rnd = seeded(o.seed), b = bag(), put = (k, ...g) => b.put(k, ...g), g = STATES.indexOf(o.st), c = rgb(o.tint), back = backOf(o.walks), solid = [], at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
    put("land", ground(o.r, o.st, rnd, g === 3));
    // the big thing at the back, facing the middle
    const [bx, bz] = at(back, o.r * 0.6), F = turned(WORLD, [0, back / D2R + 180, 0]), kb = bag(); (KIND[o.kind] || KIND.crystal)((k, ...q) => kb.put(k, ...q), g <= 0 ? tint(c, STONE, 0.5) : c);
    const K = 1.02; kb.by.land.forEach((q) => put("land", place(q, [bx, 0, bz], F, K))); if (g > 0 || o.lamps) kb.by.glow.forEach((q) => put("glow", place(q, [bx, 0, bz], F, K)));
    solid.push([bx, bz, 62]);
    // plants: more of them the better it is going
    const room = (x, z, r) => solid.every(([a, d, q]) => Math.hypot(x - a, z - d) > q + r) && o.walks.every((w) => { const t = x * Math.sin(w) + z * Math.cos(w), s = Math.abs(x * Math.cos(w) - z * Math.sin(w)); return t < 0 || s > r + 52; });
    const plant = (n, r, lo, hi, make) => { for (let i = 0, k = 0; i < n && k < 60; k++) { const [x, z] = at(rnd() * TAU, o.r * (lo + (hi - lo) * rnd())); if (!room(x, z, r)) continue; make(x, z); i++; } };
    plant([3, 3, 2, 1][g], 16, 0.62, 0.9, (x, z) => { put("land", rock(x, z, 9 + rnd() * 12, rnd)); solid.push([x, z, 14]); });
    plant([0, 1, 4, 6][g], 20, 0.62, 0.86, (x, z) => { const h = 58 + rnd() * 44 + g * 6; put("land", ...(o.kind === "crystal" || o.kind === "peaks" || o.kind === "cubes" ? pine(x, z, h * 1.12) : tree(x, z, h, rnd() > 0.5 ? LEAF : LEAF2))); solid.push([x, z, 13]); });
    plant([2, 7, 10, 8][g], 2, 0.3, 0.92, (x, z) => put("land", ...tuft(x, z, rnd, g < 2 ? tint(GRASS, SAND, 0.35) : LEAF)));
    plant([0, 0, 4, 18][g], 2, 0.3, 0.9, (x, z) => put("land", ...flower(x, z, FLOWERS[Math.floor(rnd() * FLOWERS.length)], rnd)));
    // the lamps: three on one stand in the middle, facing the way you come in
    put("land", lathe([0, 0, 0], [[44, 0], [44, 5], [38, 7], [38, 11], [0, 11.5]], (u, v) => tint(STONE, PALE, v * 0.5), { nu: 28 }), lathe([0, 11, 0], [[10, 0], [6, 6], [4.6, 66], [7, 70], [0, 73]], light(NAVY, 0.1), { nu: 12 })); solid.push([0, 0, 40]);
    put("glow", ring([0, 6.6, 0], WORLD, 41, 1.1, o.lamps ? GOLD : dark(c, 0.55), { nu: 5, nv: 36 }));
    const lamps = [0, 1, 2].map((i) => {
        const a = o.walks[0] + (i - 1) * 1.95, x = 25 * Math.sin(a), z = 25 * Math.cos(a), y = i === 1 ? 108 : 86, on = o.lamps > (i === 1 ? 2 : i === 0 ? 0 : 1), mid = i === 1, px = mid ? 0 : x, pz = mid ? 0 : z;   // left, right, then the tall one in the middle
        put("land", tube(mid ? [[0, 70, 0], [0, y - 13, 0]] : [[0, 52, 0], [x * 0.75, 58, z * 0.75], [x, y - 13, z]], 2.3, GOLD, { nu: 7, nv: mid ? 1 : 6 }), lathe([px, y - 14, pz], [[0, 0], [9, 2], [10, 5], [8, 6]], GOLD, { nu: 12 }), lathe([px, y + 9, pz], [[11, 0], [9, 4], [2, 10], [0, 14]], GOLD, { nu: 12 }));
        if (on) put("glow", ell([px, y - 0.5, pz], [9, 11, 9], light(GOLD, 0.45), { nu: 12, nv: 8 })); else put("land", ell([px, y - 0.5, pz], [8.4, 10, 8.4], tint(NAVY, SNOW, 0.28), { nu: 12, nv: 8 }));
        return [px, y, pz, on];
    });
    if (g === 3) {   // Secure: a flag in its section's color
        const [x, z] = at(back + 0.62, o.r * 0.8); put("land", tube([[x, 0, z], [x, 150, z]], 2.4, PALE, { nu: 7, nv: 1 }), ell([x, 153, z], [5, 5, 5], GOLD, { nu: 8, nv: 6 }), surf(6, 2, (u, v) => [x + 3 + 52 * u, 142 - 32 * v + 3 * Math.sin(u * 7), z + 5 * Math.sin(u * 6)], (u) => tint(c, PALE, 0.1 + 0.2 * Math.sin(u * 7)), { round: false, flip: false }), surf(6, 2, (u, v) => [x + 3 + 52 * u, 142 - 32 * v + 3 * Math.sin(u * 7), z + 5 * Math.sin(u * 6)], (u) => tint(c, PALE, 0.1 + 0.2 * Math.sin(u * 7)), { round: false, flip: true }));
    }
    return { land: merge(b.by.land), glow: b.by.glow.length ? merge(b.by.glow) : null, solid, lamps, mill: o.kind === "mill" ? [bx + 27 * Math.sin(back + Math.PI), 129, bz + 27 * Math.cos(back + Math.PI), back + Math.PI] : null };
}
/** The sails of a windmill, turning round their middle, facing +z. */
export function sails(c) { const col = rgb(c), out = []; for (let i = 0; i < 4; i++) { const F = turned(WORLD, [0, 0, i * 90]); out.push(place(merge([tube([[0, 0, 0], [0, 74, 0]], 1.8, WOOD, { nu: 5, nv: 1 }), surf(1, 5, (u, v) => [3 + u * 17, 16 + v * 56, 1.5 + u * 3], (u, v) => tint(PALE, col, Math.round(v * 5) % 2 ? 0.75 : 0.08), { round: false, flip: false }), surf(1, 5, (u, v) => [3 + u * 17, 16 + v * 56, 1.5 + u * 3], SNOW, { round: false, flip: true })]), [0, 0, 0], F)); } return merge(out); }

/* ---------- boardwalks ---------- */
/** Planks, rails' posts and a rope. at(t) -> [x, z] along it, n: how many planks. lit: strings of light along both sides. */
export function boardwalk(at, long, w, lit, c) {
    const b = bag(), n = Math.max(4, Math.round(long / 25)), rnd = seeded(long), col = rgb(c), f = flat();
    for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, p = at(t), q = at(Math.min(1, t + 0.01)), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, hw = w + rnd() * 5, hd = 11.2, y = -rnd() * 1.4, k = 0.8 + rnd() * 0.3, C = (s, e, yy) => [p[0] - uz * s + ux * e, yy, p[1] + ux * s + uz * e];
        const top = dark(tint(WOOD, SAND, 0.28), k), side = dark(WOOD, 0.45 * k);
        f.quad(C(-hw, -hd, y), C(hw, -hd, y), C(hw, hd, y), C(-hw, hd, y), top, { out: [0, 1, 0] });
        for (const s of [1, -1]) f.quad(C(-hw, s * hd, y - 7), C(hw, s * hd, y - 7), C(hw, s * hd, y), C(-hw, s * hd, y), side, { out: [ux * s, 0, uz * s] });
        for (const s of [1, -1]) f.quad(C(s * hw, -hd, y - 7), C(s * hw, hd, y - 7), C(s * hw, hd, y), C(s * hw, -hd, y), side, { out: [-uz * s, 0, ux * s] });
    }
    b.put("land", f.done());
    const m = Math.max(2, Math.round(long / 120)), side = (t, s) => { const p = at(t), q = at(Math.min(1, t + 0.01)), r = at(Math.max(0, t - 0.01)), dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1; return [p[0] - (dz / l) * s * (w + 7), p[1] + (dx / l) * s * (w + 7)]; };
    for (const s of [1, -1]) for (let i = 0; i <= m; i++) {
        const p = side(i / m, s); b.put("land", tube([[p[0], SEA - 14, p[1]], [p[0], 27, p[1]]], 4, dark(WOOD, 0.75), { nu: 6, nv: 1 }), ell([p[0], 28, p[1]], [5, 3, 5], dark(WOOD, 1.1), { nu: 7, nv: 4 }));
        if (i < m) for (let j = 0; j < 1; j++) { const a = side(i / m, s), d = side((i + 1) / m, s), e = side((i + 0.5) / m, s); (lit ? b.put("glow", tube([[a[0], 23, a[1]], [e[0], 14, e[1]], [d[0], 23, d[1]]], 1.5, tint(GOLD, col, 0.25), { nu: 4, nv: 5, caps: false })) : b.put("land", tube([[a[0], 23, a[1]], [e[0], 14, e[1]], [d[0], 23, d[1]]], 1.5, dark(SAND, 0.75), { nu: 4, nv: 5, caps: false }))); }
    }
    return b.by;
}
/** A round deck where boardwalks part, with a post for its section's name. */
export function deck(r, c) { return { land: [lathe([0, 0, 0], [[r, -8], [r, -0.5], [r - 3, 0.4], [r * 0.62, 0.6], [r * 0.6, 0.6], [0, 0.6]], (u, v) => (v > 0.55 && v < 0.75 ? dark(WOOD, 0.7) : dark(tint(WOOD, SAND, 0.3), 0.82 + 0.16 * Math.abs(Math.sin(u * 60)))), { nu: 36 }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (TAU * i) / 6; return tube([[(r - 8) * Math.sin(a), SEA - 14, (r - 8) * Math.cos(a)], [(r - 8) * Math.sin(a), -2, (r - 8) * Math.cos(a)]], 5, dark(WOOD, 0.6), { nu: 6, nv: 1 }); })], glow: [ring([0, 0.6, 0], WORLD, r - 3, 1.5, rgb(c), { nu: 5, nv: 48 })] }; }

/* ---------- the lighthouse and its island ---------- */
export const TOWER = { door: 0, top: 760 };
/** cats: [{ yaw, tint, lit }]: a bowl of light by each path out. */
export function lighthouse(r, cats, bare = false) {   // bare: without its trees and flowers (js/coast3d.js, where js/outsidePlants.js grows real ones on the same spots)
    const b = bag(), put = (k, ...g) => b.put(k, ...g), rnd = seeded("home"), at = (a, d) => [Math.sin(a) * d, -Math.cos(a) * d];
    put("land", ground(r, "secure", rnd, true));
    put("land", lathe([0, 0, 0], [[232, 0], [232, 1.2], [0, 1.4]], (u, v) => tint(STONE, SAND, 0.4 + 0.25 * Math.sin(u * TAU * 12)), { nu: 48 }));
    // the tower: white with navy bands, its light room and a gold cap
    const rows = [[168, 0], [168, 18], [150, 26], [138, 120], [128, 124], [116, 260], [104, 400], [94, 530], [88, 590], [112, 604], [116, 616], [112, 622], [70, 624], [70, 640]], band = (y) => (y > 120 && y < 262) || (y > 398 && y < 532);
    put("land", lathe([0, 0, 0], rows, (u, v) => { const y = rows[Math.round(v * (rows.length - 1))][1]; return y < 24 ? tint(STONE, NAVY, 0.4) : y > 600 ? GOLD : PALE; }, { nu: 40 }));
    for (const [y0, y1] of [[124, 260], [400, 530]]) { const R = (y) => { for (let i = 1; i < rows.length; i++) if (y <= rows[i][1]) { const a = rows[i - 1], c = rows[i]; return mixN(a[0], c[0], (y - a[1]) / (c[1] - a[1])) + 0.9; } return 0; }; put("land", lathe([0, 0, 0], [0, 0.5, 1].map((t) => { const y = mixN(y0, y1, t); return [R(y), y]; }), (u, v) => tint(NAVY, DEEP, 1 - v), { nu: 40 })); }
    void band;
    for (let i = 0; i < 12; i++) { const a = (TAU * i) / 12; put("land", tube([[66 * Math.sin(a), 640, 66 * Math.cos(a)], [66 * Math.sin(a), 716, 66 * Math.cos(a)]], 2.6, GOLD, { nu: 6, nv: 1 }), tube([[108 * Math.sin(a), 620, 108 * Math.cos(a)], [108 * Math.sin(a), 646, 108 * Math.cos(a)]], 1.8, GOLD, { nu: 5, nv: 1 })); }
    put("land", ring([0, 646, 0], WORLD, 108, 2.2, GOLD, { nu: 6, nv: 48 }), lathe([0, 714, 0], [[80, 0], [82, 5], [58, 26], [22, 52], [8, 58], [6, 72], [0, 78]], (u, v) => (v > 0.7 ? GOLD : tint(NAVY, DEEP, 0.3)), { nu: 32 }));
    // windows, one above the other
    for (const [y, R] of [[170, 126], [300, 114], [440, 102], [560, 92]]) for (const a of [0, 1.9, -1.9]) { const [x, z] = at(a, R - 1), F = turned(WORLD, [0, 180 - a / D2R, 0]); put("glow", place(ell([0, 0, 0], [9, 15, 3], light(GOLD, 0.25), { nu: 12, nv: 8, e: 0.7 }), [x, y, z], F)); put("land", place(ring([0, 0, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 13, 2.4, GOLD, { nu: 5, nv: 22, rz: 1.5 }), [x, y, z], F)); }
    // the door, on the side the first path leaves from
    const D = turned(WORLD, [0, 180, 0]); put("land", place(merge([block(0, 0, 0, 92, 112, 26, light(NAVY, 0.14)), block(0, 108, 0, 108, 14, 32, GOLD), block(-54, 0, 6, 14, 112, 26, GOLD), block(54, 0, 6, 14, 112, 26, GOLD)]), [0, 2, -146], D)); put("glow", place(surf(8, 8, (u, v) => [(u - 0.5) * 66, 4 + v * (74 + 22 * Math.cos((u - 0.5) * 3)), 14], (u, v) => G.mul(light(GOLD, 0.35), 0.75 + 0.35 * v), { round: false, flip: false }), [0, 2, -146], D));
    // a bowl of light by each path out: brighter the more of that path is ready
    const bowls = cats.map((c) => { const [x, z] = at(c.yaw + 0.27, r - 62), col = rgb(c.tint); put("land", lathe([x, 0, z], [[20, 0], [16, 6], [8, 12], [7, 40], [16, 48], [30, 58], [31, 62], [26, 61], [0, 54]], (u, v) => (v > 0.45 ? GOLD : light(NAVY, 0.12)), { nu: 18 })); put("glow", ell([x, 58, z], [24, 3 + 12 * c.lit, 24], tint(col, [1, 1, 1], 0.1 + 0.3 * c.lit), { nu: 14, nv: 6 })); return [x, 64, z, c.lit]; });
    const clear = (x, z) => cats.every((c) => { const w = c.yaw, t = x * Math.sin(w) - z * Math.cos(w), s = Math.abs(x * Math.cos(w) + z * Math.sin(w)); return t < 0 || s > 92; });
    for (let i = 0, k = 0; i < 11 && k < 90; k++) { const [x, z] = at(rnd() * TAU, r * (0.68 + 0.22 * rnd())); if (!clear(x, z) || bowls.some((q) => Math.hypot(q[0] - x, q[2] - z) < 60)) continue; { const g = tree(x, z, 74 + rnd() * 46, i % 3 ? LEAF : LEAF2); if (!bare) put("land", ...g); } bowls.solid = (bowls.solid || []).concat([[x, z, 14]]); i++; }
    for (let i = 0; i < 40; i++) { const [x, z] = at(rnd() * TAU, r * (0.6 + 0.34 * rnd())); if (clear(x, z)) { const g = flower(x, z, FLOWERS[i % FLOWERS.length], rnd); if (!bare) put("land", ...g); } }
    return { land: merge(b.by.land), glow: merge(b.by.glow), bowls, solid: [[0, 0, 170], ...bowls.map((q) => [q[0], q[2], 26]), ...(bowls.solid || [])] };
}
/** The board with a section's name: a sign on two posts. uv: its place on the picture sheet. */
/** A gateway over the start of a path out, with the section's name on it (uv: where the painted name is on the shared picture). */
export function gate(uv, half, c) {
    const f = flat(), col = rgb(c), w = half * 2 + 40, h = w * 0.31, y = 128, post = (s) => [lathe([s * (half + 26), SEA - 16, 0], [[10, 0], [9, 60], [8, y - SEA + h + 22]], dark(WOOD, 0.85), { nu: 10 }), lathe([s * (half + 26), y + h + 5, 0], [[13, 0], [13, 6], [6, 11], [0, 12]], GOLD, { nu: 12 }), lathe([s * (half + 26), -8, 0], [[14, 0], [14, 16], [10, 20]], dark(WOOD, 0.65), { nu: 10 })];
    for (const s of [1, -1]) f.quad([-s * (w / 2 - 6), y, s * 6.4], [s * (w / 2 - 6), y, s * 6.4], [s * (w / 2 - 6), y + h, s * 6.4], [-s * (w / 2 - 6), y + h, s * 6.4], [1, 1, 1], { uv, out: [0, 0, s] });
    return { land: [block(0, y - 5, 0, w, h + 10, 11, dark(WOOD, 0.9)), ...post(1), ...post(-1), ...[1, -1].map((s) => tube([[s * (half + 20), y - 34, 0], [s * (half - 14), y - 2, 0]], 4, dark(WOOD, 0.8), { nu: 6, nv: 1 }))], glow: [1, -1].map((s) => ell([s * (half + 26), y - 22, 12], [8, 10, 8], tint(col, [1, 1, 1], 0.45), { nu: 10, nv: 7 })), face: f.done(), lamps: [1, -1].map((s) => [s * (half + 26), y - 22, 12]) };
}

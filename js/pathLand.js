/* ==========================================
   Anchor Board — My Path's islands, boardwalks and forks (Dec 23 2026). Eddie: "all the new realistic features we've added, bring that to life in the actual My Path
   area". The same places as before, made of what the way to the lighthouse is made of (js/coastSkin.js): sand, turf, rock, brick, marble, brass, timber.

   An island shows how a standard is going, so growth is something you can see from far away:
     none        bare sand and rock            nothing scored yet
     notyet      sand, the first grass         class data says Not Yet
     developing  grass and trees               Developing
     secure      full green, flowers, a flag   Secure
   Its three lanterns are the student's own practice there (one a level). Units: a student is 97 tall, the ground is about y = 0, the water js/pathIsles.js SEA.

   plan(o) -> where everything on an island goes. o: { r, kind, st, seed, walks: [radians] }. The same every time, so what you walk round never depends on how it is drawn.
   isle(o, plan, far) -> { b (a bag), lit (the flames), lamps: [[x, y, z, on]], mill, flags }, round its own middle. far: a plain one, for a long way off.
   way(b, w, half, o), fork(b, r, tint, far): a boardwalk and a round deck, in place on the map. sails(tint): a windmill's, turning round their middle.
   Shapes only: no page, no student data. js/pathWorld.js puts them together.
========================================== */
import * as G from "./shape3d.js?v=2";
import { bag, flat, tube, lathe, ell, ring, surf, place } from "./coastSkin.js?v=10";
import { boulder } from "./coastTower.js?v=12";
import { IRON, BRASS, ROPE, WARM, CREAM, CEDAR, GREY, POST, dice, lantern, lights, timber, bent } from "./coastWalk.js?v=12";
import { onWalk } from "./pathMap.js?v=4";
import { SEA } from "./pathIsles.js?v=4";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN, smooth } = G;
export const STATES = ["none", "notyet", "developing", "secure"];
const SAND = rgb("#D3B88C"), PALESAND = rgb("#BFAF97"), ROCK = rgb("#857D72"), STONE = rgb("#A9A294"), COOL = rgb("#8D929C"), WHITE = rgb("#EDE8DE"), NAVY = rgb("#1E3E7E"), SLATE = rgb("#4F5A70"), OFF = tint(rgb("#16306E"), rgb("#DCE6F8"), 0.2);
const wide = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const seeded = (s) => { let a = 0; for (const c of String(s)) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** The directions boardwalks leave island i in, the way in from the lighthouse first. */
export function waysAt(map, i) { const dir = (e) => Math.atan2(e[0] - i.x, e[1] - i.z), on = (e) => Math.hypot(e[0] - i.x, e[1] - i.z) < i.r + 6, first = dir(map.walks.find((w) => on(w.b)).b); return [first, ...map.walks.flatMap((w) => [w.a, w.b]).filter(on).map(dir).filter((a) => wide(a, first) > 0.05)]; }
/** Which way is farthest from every boardwalk: where the big thing stands. */
export function backOf(free) { let best = 0, bd = -1; for (let i = 0; i < 24; i++) { const a = (TAU * i) / 24, d = Math.min(...free.map((f) => wide(a, f)), Math.PI); if (d > bd) { bd = d; best = a; } } return best; }

/* ---------- where everything goes ---------- */
export function plan(o) {
    const rnd = seeded(o.seed), g = Math.max(0, STATES.indexOf(o.st)), back = backOf(o.walks), solid = [[0, 0, 40]], at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU], big = at(back, o.r * 0.6); solid.push([big[0], big[1], 62]);
    const room = (x, z, r, w = 52) => solid.every(([a, d, q]) => Math.hypot(x - a, z - d) > q + r) && o.walks.every((k) => { const t = x * Math.sin(k) + z * Math.cos(k), s = Math.abs(x * Math.cos(k) - z * Math.sin(k)); return t < 0 || s > r + w; });
    const some = (n, r, lo, hi, make, w) => { for (let i = 0, k = 0; i < n && k < 80; k++) { const [x, z] = at(rnd() * TAU, o.r * (lo + (hi - lo) * rnd())); if (!room(x, z, r, w)) continue; make(x, z); i++; } }, rocks = [], plants = [];
    some([4, 3, 3, 2][g], 16, 0.62, 0.88, (x, z) => { const r = 10 + 13 * rnd(); rocks.push([x, z, r]); solid.push([x, z, 14]); });
    // trees grow with the standard; nobody walks with their face in the leaves, so they stand clear of the ways
    some([0, 1, 4, 6][g], 24, 0.64, 0.84, (x, z) => { const tall = /crystal|peaks|cubes/.test(o.kind), h = [0, 66, 96, 112][g] + 34 * rnd(); plants.push([tall ? "pine" : rnd() > 0.45 ? "tree" : "pine", x, z, h]); solid.push([x, z, 26]); });
    some([0, 2, 5, 8][g], 9, 0.42, 0.9, (x, z) => plants.push(["bush", x, z, (g < 2 ? 8 : 11) + 8 * rnd()]), 58); some([0, 1, 7, 26][g], 5, 0.34, 0.9, (x, z) => plants.push(["flowers", x, z, 12 + 8 * rnd()]), 50);
    const shore = Array.from({ length: 12 }, () => [rnd() * TAU, 0.96 + 0.1 * rnd(), 8 + 15 * rnd() ** 2]).filter(([a]) => o.walks.every((k) => wide(a, k) > 0.42));
    return { g, back, big, ph, rocks, plants, shore, solid, seed: Math.floor(rnd() * 1e6) + 3, edge: (a) => 1 + 0.03 * Math.sin(a * 2 + ph[0]) + 0.032 * Math.sin(a * 3 + ph[1]) + 0.016 * Math.sin(a * 7 + ph[2]) };
}
/** How thick the grass is at x, z on an island of radius r (0 none, 1 full): js/coast3d.js hands it to the lawn. */
export function turfAt(p, walks, r, x, z) {
    const d = Math.hypot(x, z); if (p.g < 1 || d > r || d < 54 || Math.hypot(x - p.big[0], z - p.big[1]) < 58) return 0; for (const k of walks) { const t = x * Math.sin(k) + z * Math.cos(k); if (t > 0 && Math.abs(x * Math.cos(k) - z * Math.sin(k)) < 34) return 0; }
    const k = 1 - smooth(clamp((d / r - 0.7) / 0.17, 0, 1)), patch = 0.5 + 0.5 * Math.sin(x * 0.043 + p.ph[0]) * Math.sin(z * 0.039 + p.ph[1]); return k * [0, patch > 0.62 ? 0.5 : 0, 0.55 + 0.45 * patch, 1][p.g];
}

/* ---------- what stands on each kind of island: the math of its trail, built big. b: a bag, c: its section's color, k: how much detail (1 all of it), on: something is known of this standard, so its windows are lit ---------- */
const N = (n, k) => Math.max(5, Math.round(n * k)), bar = (f, x0, y0, z0, x1, y1, z1, c, e = 0.8, F = WORLD) => f.beam(F === WORLD ? [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] : G.at([0, 0, 0], F, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), F, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, e);
/** A round foot of cut stone, r wide and h high. */
const plinth = (b, x, z, r, h, k, c = STONE) => b.put("stone", lathe([x, 0, z], [[r + 5, -6], [r + 5, h * 0.35], [r + 3.4, h * 0.45], [r + 1, h * 0.5], [r + 1, h * 0.86], [r - 0.6, h], [0, h]], (u, v) => mul(c, 0.82 + 0.22 * v), { nu: N(40, k) }));
const KIND = {
    // rates and slope: a windmill, so many turns for so much wind (its sails turn: js/pathWorld.js)
    mill(b, c, k, on, rnd) {
        const f = flat(), prof = [[31, 14], [28, 50], [24.6, 92], [22, 124]], cap = mul(tint(SLATE, c, 0.42), 0.95); plinth(b, 0, 0, 34, 12, k); b.put("brick", lathe([0, 0, 0], prof, (u, v) => mul(WHITE, 0.92 + 0.08 * v), { nu: N(32, k) }));
        for (const [y, r] of [[47, 28.9], [90, 25.6]]) b.put("stone", lathe([0, y, 0], [[r - 1, 0], [r + 1, 0.8], [r + 1.2, 4], [r - 1.4, 5]], mul(c, 0.7), { nu: N(32, k) }));
        b.put("wood", lathe([0, 120, 0], [[22, 0], [27, 2], [29, 4], [29, 7], [24, 7]], mul(CEDAR, 0.8), { nu: N(28, k) })); b.put("shingle", lathe([0, 127, 0], [[27, 0], [26, 3], [21, 14], [13, 25], [4, 32], [0, 33]], cap, { nu: N(28, k) })); b.put("metal", lathe([0, 158, 0], [[3, 0], [3, 2], [1.2, 4], [3, 8], [2.6, 11], [0.6, 14], [0, 26]], BRASS, { nu: N(12, k) }));
        b.put("wood", tube([[0, 129, 10], [0, 129, 29]], 4, mul(CEDAR, 0.6), { nu: N(12, k), nv: 1 })); b.put("metal", ell([0, 129, 33.5], [4.4, 4.4, 3], BRASS, { nu: N(12, k), nv: 6 }));
        bar(f, -11, 10, 27, 11, 46, 32.4, mul(tint(NAVY, c, 0.3), 0.9), 1); for (const s of [1, -1]) bar(f, s * 13 - 2.4, 8, 26, s * 13 + 2.4, 48, 34, WHITE, 0.8); bar(f, -17, 47, 25.6, 17, 51, 35.6, WHITE, 0.9); b.put("paint", f); const st = flat(); bar(st, -16, 0, 30, 16, 6, 48, mul(STONE, 1.04), 1); bar(st, -14, 6, 28, 14, 11, 39, STONE, 1); b.put("stone", st); if (k > 0.6) b.put("metal", ell([7, 27, 33.2], [1.5, 1.5, 1.5], BRASS, { nu: 8, nv: 6 }));
        for (const [a, y] of [[0, 76], [2.1, 68], [-2.1, 68], [Math.PI, 72]]) { const r = mixN(28, 24.6, (y - 50) / 42), F = turned(WORLD, [0, a / D2R, 0]), P = (x, yy, z) => G.at([r * Math.sin(a), y, r * Math.cos(a)], F, x, yy, z), w = flat(); w.beam(P(0, 0, -1), F, [6.6, 9.4, 1.5], WHITE, 0.6); b.put("paint", w); const pane = flat(); pane.quad(P(-4.6, -7.4, 0.8), P(4.6, -7.4, 0.8), P(4.6, 7.4, 0.8), P(-4.6, 7.4, 0.8), on ? mul(tint(rgb("#FF9A3C"), WARM, 0.6), 0.75) : mul(OFF, 0.5), { out: F[2] }); b.put(on ? "lamp" : "glass", pane); if (k > 0.6) { const m = flat(); m.beam(P(0, 0, 1), F, [0.6, 7.6, 0.5], WHITE, 0); m.beam(P(0, 0, 1), F, [4.8, 0.6, 0.5], WHITE, 0); b.put("paint", m); } } void rnd;
    },
    // numbers: crystals up out of the rock, above and below, one the mirror of the other
    crystal(b, c, k, on, rnd) {
        [[0, 0, 23, 142, 3], [33, 12, 15, 86, -13], [-31, 9, 17, 101, 12], [14, 34, 10.5, 54, -18], [-15, 33, 10, 45, 15], [2, -28, 13, 92, -4], [44, -14, 8, 40, -24], [-42, -16, 9, 50, 22]].slice(0, k > 0.6 ? 8 : 5).forEach(([x, z, r, h, lean], i) => {
            const F = turned(WORLD, [z ? 7 * Math.sign(z) : 0, i * 23, lean]), rows = [[0.78, -10], [1, h * 0.2], [0.9, h * 0.74], [0.06, h]], c2 = tint(c, i % 3 ? WHITE : NAVY, 0.12), P = (a, q) => G.at([x, 0, z], F, r * rows[q][0] * Math.sin(a) * (1 + 0.12 * Math.sin(a * 2 + i)), rows[q][1] + (q === 2 ? h * 0.05 * Math.sin(a * 1 + i) : 0), r * rows[q][0] * Math.cos(a)), f = flat();
            for (let s = 0; s < 6; s++) for (let q = 0; q < 3; q++) { const a0 = (s * TAU) / 6, a1 = ((s + 1) * TAU) / 6, m = (a0 + a1) / 2, lo = mul(c2, 0.26 + 0.16 * q), hi = mul(light(c2, 0.12 * q), 0.42 + 0.2 * q); f.quad(P(a0, q), P(a1, q), P(a1, q + 1), P(a0, q + 1), [lo, lo, hi, hi], { out: G.sub(G.at([0, 0, 0], F, Math.sin(m), q === 2 ? 0.5 : 0, Math.cos(m)), [0, 0, 0]) }); } b.put("glass", f);
        });
        for (let i = 0; i < N(9, k); i++) { const a = i * 0.72 + 0.4, d = 30 + 20 * rnd(); b.put("rock", boulder(d * Math.sin(a), 1, d * Math.cos(a), 9 + 9 * rnd(), rnd, mul(ROCK, 0.95), k > 0.6 ? [10, 7] : [7, 4])); } if (on) b.put("lamp", ell([0, 6, 18], [5, 3, 3], mul(c, 0.8), { nu: 8, nv: 5 }));
    },
    // equations: a balance, level, because both sides are the same
    scale(b, c, k) {
        const y0 = 110, P = (s) => [s * 58, y0 - 4, 0]; plinth(b, 0, 0, 38, 10, k); b.put("marble", lathe([0, 10, 0], [[25, 0], [25, 3], [21, 6], [18, 7], [17, 16], [20, 18], [20, 21], [12, 23], [0, 23]], mul(tint(WHITE, c, 0.25), 0.95), { nu: N(32, k) }));
        b.put("metal", lathe([0, 33, 0], [[11, 0], [8, 3], [5, 8], [6.4, 12], [4, 16], [3.4, 40], [4.6, 43], [3.2, 46], [2.8, 70], [5.6, 73], [6.6, 77], [5.6, 81], [2, 84], [2, 88], [4.6, 92], [4, 97], [0, 101]], BRASS, { nu: N(20, k) }), ...[1, -1].map((s) => tube([[0, y0 - 2, 0], [s * 20, y0 + 3, 0], [s * 42, y0 - 1, 0], [s * 58, y0 - 4, 0]], (t) => 3.4 - 1.6 * t, BRASS, { nu: N(9, k), nv: N(12, k) })), tube([[0, 66, 0], [0, 100, 3]], 0.7, IRON, { nu: 5, nv: 1 }));
        for (const s of [1, -1]) { const [x, y] = P(s); b.put("metal", ell([x, y, 0], [3.2, 3.2, 3.2], BRASS, { nu: N(12, k), nv: 6 }), lathe([x, 40, 0], [[0, 0], [13, 1.4], [23, 5.4], [28, 11], [29.4, 13], [28.6, 14], [27, 12], [21, 7.4], [0, 3.4]], mul(BRASS, 0.95), { nu: N(36, k) })); for (let i = 0; i < 3; i++) { const a = (TAU * i) / 3 + 0.5; b.put("metal", tube([[x + 27.6 * Math.sin(a), 53, 27.6 * Math.cos(a)], [x, y - 2, 0]], 0.7, mul(BRASS, 0.8), { nu: 4, nv: 1, caps: false })); } }
        const f = flat(); f.beam([-58, 54, 0], turned(WORLD, [0, 24, 0]), [10.5, 10.5, 10.5], mul(c, 0.8), 1.4); b.put("marble", f); for (let i = 0; i < 3; i++) b.put("metal", ell([58 + (i - 1) * 11, 50.6, (i % 2) * 9 - 3], [6.4, 6.4, 6.4], mul(IRON, 1.3), { nu: N(16, k), nv: N(10, k) }));
    },
    // data: columns of dark basalt the shape of a graph with a middle, a polished cap on each
    bars(b, c, k, on, rnd) {
        [26, 52, 86, 122, 94, 60, 34].forEach((h, i) => { const x = (i - 3) * 23, z = 5 * Math.abs(i - 3), f = flat(), top = flat(), P = (a, r, y) => [x + r * Math.sin(a), y, z + r * Math.cos(a)], n = k > 0.6 ? Math.max(1, Math.round(h / 26)) : 1; for (let s = 0; s < 6; s++) { const a0 = ((s + 0.5) * TAU) / 6, a1 = ((s + 1.5) * TAU) / 6, m = (a0 + a1) / 2, o = [Math.sin(m), 0, Math.cos(m)]; for (let q = 0; q < n; q++) { const y0 = q ? (h * q) / n : -10, y1 = (h * (q + 1)) / n, r = 12.6 - 0.3 * q, col = mul(tint(rgb("#6C6A70"), c, 0.12), 0.62 + 0.2 * rnd() + 0.14 * (q / n)); f.quad(P(a0, r, y0), P(a1, r, y0), P(a1, r - 0.2, y1), P(a0, r - 0.2, y1), col, { out: o }); f.quad(P(a0, r - 0.2, y1), P(a1, r - 0.2, y1), P(a1, r - 1.6, y1 + 0.6), P(a0, r - 1.6, y1 + 0.6), mul(col, 0.6), { out: [0, 1, 0] }); } top.quad(P(a0, 12.8, h), P(a1, 12.8, h), P(a1, 12.8, h + 5), P(a0, 12.8, h + 5), mul(c, 0.82), { out: o }); top.quad(P(a0, 12.8, h + 5), P(a1, 12.8, h + 5), P(a1, 11.4, h + 6.4), P(a0, 11.4, h + 6.4), light(c, 0.1), { out: [o[0], 1, o[2]] }); top.quad([x, h + 6.4, z], P(a0, 11.4, h + 6.4), P(a1, 11.4, h + 6.4), [x, h + 6.4, z], light(c, 0.04), { out: [0, 1, 0] }); } b.put("rock", f); b.put("marble", top); });
        for (let i = 0; i < N(7, k); i++) b.put("rock", boulder((i - 3) * 26 + 8 * rnd(), 0, 24 + 10 * rnd(), 6 + 6 * rnd(), rnd, ROCK, k > 0.6 ? [9, 6] : [6, 4])); if (on) b.put("lamp", ell([0, 131, 0], [3.4, 3.4, 3.4], mul(c, 0.9), { nu: 8, nv: 6 }));
    },
    // chance: marble dice and a stack of counters
    dice(b, c, k) {
        const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
        const die = (x, y, z, s, yaw, col, dot, faces) => { const F = turned(WORLD, [0, yaw, 0]), h = s / 2, q = s * 0.25, o = [x, y + h, z], n = N(20, k); b.put("marble", ell(o, [h, h, h], (u, v, p) => mul(col, 0.8 + 0.2 * clamp((p[1] - y) / s, 0, 1)), { nu: n + (n % 2), nv: N(14, k), e: 0.2, ey: 0.2, F })); if (k < 0.3) return; const put = (p, r) => b.put("metal", ell(G.at(o, F, ...p), r, dot, { nu: N(10, k), nv: 6, F })), R = s * 0.082, D = s * 0.018; for (const [v, m, r] of [[faces[0], (a, d) => [a * q, h - 0.3, d * q], [R, D, R]], [faces[1], (a, d) => [a * q, d * q, h - 0.3], [R, R, D]], [faces[2], (a, d) => [h - 0.3, a * q, d * q], [D, R, R]], [7 - faces[1], (a, d) => [a * q, d * q, -h + 0.3], [R, R, D]], [7 - faces[2], (a, d) => [-h + 0.3, a * q, d * q], [D, R, R]]]) for (const [a, d] of spots[v]) put(m(a, d), r); };
        plinth(b, 0, 2, 60, 5, k, mul(STONE, 0.95)); die(-27, 5, 0, 60, 24, WHITE, mul(NAVY, 0.6), [5, 3, 6]); die(35, 5, 12, 48, -18, mul(c, 0.86), CREAM, [2, 4, 1]); die(-20, 65, 2, 39, 52, mul(tint(NAVY, c, 0.15), 0.95), BRASS, [6, 1, 3]);
        for (let i = 0; i < 5; i++) b.put(i % 2 ? "metal" : "marble", lathe([28 + (i % 3) - 1, 5 + i * 6, -30 + (i % 2)], [[0, 0], [15, 0], [16, 1], [16, 4.8], [15, 5.8], [12, 5.8], [11.4, 5], [0, 5]], i % 2 ? BRASS : mul(tint(WHITE, c, i % 4 ? 0.7 : 0.1), 0.95), { nu: N(30, k) }));
    },
    // shapes: the solids themselves, each on its own block of stone
    solids(b, c, k) {
        const at = (x, z, r, h) => { const f = flat(); f.beam([x, h / 2 - 3, z], WORLD, [r, h / 2 + 3, r], mul(STONE, 0.86), 1.4, { low: false }); f.beam([x, h, z], WORLD, [r + 2.4, 1.8, r + 2.4], mul(STONE, 1.04), 0.8); b.put("stone", f); return h + 1.8; };
        { const y = at(-40, 10, 27, 12); b.put("marble", lathe([-40, y, 10], [[25, 0], [24.6, 1.5], [0.8, 78], [0, 79]], (u, v) => mul(c, 0.72 + 0.24 * v), { nu: N(44, k) })); } { const y = at(36, 24, 24, 9); b.put("metal", ell([36, y + 25, 24], [26, 26, 26], mul(BRASS, 0.98), { nu: N(36, k), nv: N(22, k) })); }
        { const y = at(14, -34, 26, 16), f = flat(), F = turned(WORLD, [0, 18, 0]), o = [14, 0, -34]; f.beam([14, y + 35, -34], F, [20, 35, 20], mul(tint(WHITE, NAVY, 0.16), 0.94), 1.2); b.put("marble", f); const p = flat(), q = (sx, sz) => G.at(o, F, sx * 21, y + 70, sz * 21), tip = [14, y + 108, -34]; for (const [a, d, n] of [[q(-1, 1), q(1, 1), [0, 0.5, 1]], [q(1, 1), q(1, -1), [1, 0.5, 0]], [q(1, -1), q(-1, -1), [0, 0.5, -1]], [q(-1, -1), q(-1, 1), [-1, 0.5, 0]]]) p.quad(a, d, tip, tip, mul(NAVY, 1.05), { out: G.at([0, 0, 0], F, ...n) }); b.put("marble", p); }
    },
    // circles and volume: brass rings, one inside the other, over a drum
    rings(b, c, k, on) {
        const R = [[1, 0, 0], [0, 0, 1], [0, -1, 0]], y = 88; plinth(b, 0, 0, 44, 8, k); b.put("marble", lathe([0, 8, 0], [[40, 0], [40, 3], [37, 5], [36, 6], [36, 20], [38, 22], [40, 24], [40, 27], [38, 28], [0, 28]], (u, v) => mul(tint(WHITE, c, 0.12), 0.86 + 0.14 * v), { nu: N(48, k) })); b.put("metal", lathe([0, 36, 0], [[14, 0], [11, 2], [6, 5], [5, 9], [7, 11], [4, 14]], BRASS, { nu: N(20, k) }));
        for (const [r, w, F, col] of [[46, 2.7, turned(R, [0, 0, 24]), BRASS], [38, 2.3, turned(R, [0, 0, -40]), mul(c, 0.78)], [30, 2, turned(WORLD, [16, 0, 12]), mul(BRASS, 0.9)]]) b.put("metal", ring([0, y, 0], F, r, w, col, { nu: N(8, k), nv: N(64, k) })); if (k > 0.6) for (let i = 0; i < 24; i++) { const a = (TAU * i) / 24, p = G.at([0, y, 0], turned(R, [0, 0, 24]), 46 * Math.sin(a), 0, 46 * Math.cos(a)); b.put("metal", ell(p, [3.3, 3.3, 3.3], i % 6 ? mul(BRASS, 0.8) : light(BRASS, 0.15), { nu: 7, nv: 5 })); }
        b.put("metal", tube([[0, 48, 0], [0, y - 15, 0]], 1.6, IRON, { nu: 6, nv: 1 }), tube([[0, y + 15, 0], [0, y + 45, 0]], 1.2, IRON, { nu: 6, nv: 1 })); b.put("glass", ell([0, y, 0], [15, 15, 15], mul(tint(c, NAVY, 0.25), 0.55), { nu: N(24, k), nv: N(16, k) })); if (on) b.put("lamp", ell([0, y, 0], [6, 6, 6], mul(c, 0.9), { nu: 10, nv: 7 }));
    },
    // powers: each stack is twice the one before
    cubes(b, c, k) {
        const w = 24, f = [flat(), flat()], stone = flat(), e = k > 0.6 ? 1.5 : 0.8; bar(stone, -88, -4, -26, 88, 4, 28, mul(STONE, 0.95), 1.4); b.put("stone", stone);
        [1, 2, 4, 8].forEach((n, i) => { const x = -66 + i * 44; for (let q = 0; q < n; q++) { const col = i > 1 ? q % 2 : 0, lay = i > 1 ? Math.floor(q / 2) : q, X = x + (i > 1 ? (col - 0.5) * w : 0), Z = (i % 2) * 8 - 4, y = 4 + lay * w + w / 2, odd = (lay + col) % 2; f[odd].beam([X, y, Z], turned(WORLD, [0, ((q * 37 + i * 11) % 7) - 3, 0]), [w / 2 - 0.5, w / 2 - 0.2, w / 2 - 0.5], mul(odd ? c : tint(WHITE, c, 0.1), odd ? 0.82 : 0.95), e); } }); b.put("marble", ...f);
    },
    // functions: a gate of stone with a brass wheel over it, one thing in and one thing out
    gate(b, c, k, on, rnd) {
        const f = flat(), R = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; for (const s of [1, -1]) { bar(f, s * 50 - 20, -8, -22, s * 50 + 20, 8, 22, mul(STONE, 0.9), 1.4); for (let j = 0; j < 5; j++) for (const h of [0, 1]) { const a = s * 50 - 15 + (h ? 14 + 5 * (j % 2) : 0), w = h ? 16 - 5 * (j % 2) : 14 + 5 * (j % 2); bar(f, a, 8 + j * 17, -17, a + w - 0.3, 24.8 + j * 17, 17, mul(tint(STONE, rnd() > 0.5 ? COOL : SAND, 0.4 * rnd()), 0.82 + 0.26 * rnd()), k > 0.6 ? 1.1 : 0.5); } bar(f, s * 50 - 18, 93, -20, s * 50 + 18, 99, 20, mul(STONE, 1.06), 1); }
        const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * ((i + 0.5) / n), r = 47, F = turned(WORLD, [0, 0, a / D2R - 90]); f.beam([r * Math.cos(a), 99 + r * 0.62 * Math.sin(a), 0], F, [i === 4 ? 9.6 : 8.4, i === 4 ? 12.5 : 10.4, i === 4 ? 19 : 16.4], mul(STONE, i === 4 ? 1.12 : 0.9 + 0.2 * rnd()), k > 0.6 ? 1.2 : 0.5); } b.put("stone", f);
        b.put("metal", ring([0, 154, 0], R, 15, 3.2, BRASS, { nu: N(8, k), nv: N(36, k) }), tube([[0, 139, -4], [0, 169, -4]], 1.4, BRASS, { nu: 6, nv: 1 }), tube([[-15, 154, -4], [15, 154, -4]], 1.4, BRASS, { nu: 6, nv: 1 }), ell([0, 154, 0], [4.6, 4.6, 5], BRASS, { nu: 12, nv: 8 })); const g = flat(); for (let i = 0; i < 12; i++) { const a = (TAU * i) / 12; g.beam([19.4 * Math.sin(a), 154 + 19.4 * Math.cos(a), 0], turned(WORLD, [0, 0, -a / D2R]), [2.6, 2.6, 3], BRASS, 0.5); } b.put("metal", g);
        const glow = flat(), top = (x) => 99 + 0.62 * Math.sqrt(Math.max(0, 38 * 38 - x * x)) - 1; for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const x0 = -33 + i * 8.25, x1 = x0 + 8.25, lo = mul(c, on ? 0.34 : 0.16), hi = mul(light(c, 0.2), on ? 0.72 : 0.26); glow.quad([x0, 2, s], [x1, 2, s], [x1, top(x1), s], [x0, top(x0), s], [lo, lo, hi, hi], { out: [0, 0, s] }); } b.put("lamp", glow);
    },
    // right triangles: a peak with a square on each side
    peaks(b, c, k) {
        const f = flat(), s = flat(), A = [-46, 6], B = [46, 6], C = [-46, 104], d = 19, col = (y) => mul(c, 0.62 + 0.3 * (y / 104)); bar(s, -58, -6, -58, 58, 6, 66, mul(STONE, 0.92), 1.6); for (const z of [d, -d]) f.quad([A[0], A[1], z], [B[0], B[1], z], [C[0], C[1], z], [C[0], C[1], z], [col(0), col(0), col(104), col(104)], { out: [0, 0, z] }); f.quad([B[0], B[1], d], [B[0], B[1], -d], [C[0], C[1], -d], [C[0], C[1], d], light(c, 0.05), { out: [98, 92, 0] }).quad([A[0], A[1], d], [A[0], A[1], -d], [C[0], C[1], -d], [C[0], C[1], d], mul(c, 0.7), { out: [-1, 0, 0] });
        const w = flat(); w.beam([0, 24, 44], WORLD, [18, 18, 18], mul(BRASS, 0.92), 1.4); b.put("metal", w); const m = flat(); m.beam([-22, 32, -42], WORLD, [20, 26, 18], mul(tint(WHITE, NAVY, 0.2), 0.95), 1.4); m.beam([-32, 13, d + 0.6], WORLD, [6.6, 6.6, 1], WHITE, 0.5); b.put("marble", f, m); b.put("stone", s); if (k > 0.6) for (const [p, q] of [[A, B], [B, C], [C, A]]) for (const z of [d, -d]) b.put("metal", tube([[p[0], p[1], z], [q[0], q[1], z]], 1, BRASS, { nu: 5, nv: 1 }));
    },
};
/** The sails of a windmill, turning round their middle, facing +z: a spar, a lattice, and canvas on it. */
export function sails(c) {
    const col = rgb(c), b = bag(), f = flat(), cloth = flat(); for (let i = 0; i < 4; i++) { const F = turned(WORLD, [0, 0, i * 90]), P = (x, y, z) => G.at([0, 0, 0], F, x, y, z); f.beam(P(0, 38, 0), F, [1.7, 39, 1.7], mul(CEDAR, 0.8), 0.4); f.beam(P(19, 44, 3.6), F, [0.8, 30, 0.8], mul(CEDAR, 0.9), 0); for (let j = 0; j < 8; j++) f.beam(P(10, 15 + j * 8.4, 2), turned(F, [0, -10, 0]), [10, 0.7, 0.6], mul(CEDAR, 0.9), 0); for (let j = 0; j < 7; j++) for (const s of [1, -1]) cloth.quad(P(2.4, 15.4 + j * 8.4, 1 + s * 0.3), P(18.6, 15.4 + j * 8.4, 3.9 + s * 0.3), P(18.6, 23 + j * 8.4, 3.9 + s * 0.3), P(2.4, 23 + j * 8.4, 1 + s * 0.3), j % 3 === 2 ? mul(col, 0.85) : mul(WHITE, 0.95), { out: [F[2][0] * s, F[2][1] * s, F[2][2] * s] }); }
    b.put("wood", f); b.put("cloth", cloth); b.put("metal", ell([0, 0, 1], [4.4, 4.4, 3.4], BRASS, { nu: 12, nv: 8 })); return b.solid();
}

/* ---------- one island ---------- */
export function isle(o, p, far = false) {
    const k = far ? 0.42 : 1, b = bag(), lit = [], flags = [], rnd = dice(p.seed), c = rgb(o.tint), R = o.r, g = p.g, at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
    // the ground: turf in the middle (as much as the standard has grown), a sandy lip, then rock down into the water
    const rows = [[0, 1.4, 0], [0.3, 1.4, 0], [0.55, 1.3, 0.05], [0.72, 1, 0.14], [0.84, -0.8, 0.5], [0.92, -5, 0.9], [0.97, -13, 1], [1.02, -24, 1], [1.05, -36, 1], [1.12, -56, 1], [1.24, -92, 1]], nu = far ? 28 : 72, cut = 6, base = [1, 0.62, 0.12, 0][g], sand = [tint(PALESAND, STONE, 0.25), SAND, SAND, SAND][g];
    const skirt = (from, to, kind, col) => { const n = to - from, q = surf(nu, n, (u, v) => { const [r, y] = rows[from + Math.round(v * n)], a = TAU * u, w = r * (r > 0.5 ? mixN(1, p.edge(a), Math.min(1, (r - 0.5) * 3)) : 1) * R; return [w * Math.sin(a), y + (r > 0.7 ? 1.5 * Math.sin(a * 9 + p.ph[1]) : 0.5 * Math.sin(a * 3 + r * 9 + p.ph[2])), w * Math.cos(a)]; }, col, { flip: true, keep: "all" }); for (let i = 0; i < q.p.length / 3; i++) { q.q[i * 2] = q.p[i * 3]; q.q[i * 2 + 1] = kind === "land" ? q.p[i * 3 + 2] : q.p[i * 3 + 1] * 1.4 + q.p[i * 3 + 2]; } q.round = 0; q.b = new Float32Array(q.p.length / 3).map((_, i) => Math.max(rows[from + Math.floor(i / (nu + 1))][2], base)); b.put(kind, q); };
    skirt(0, cut, "land", (u, v) => mul(sand, 1 - 0.12 * v)); skirt(cut, rows.length - 1, "rock", (u, v) => mul(ROCK, 0.98 - 0.5 * v));
    for (const [x, z, r] of p.rocks) { b.put("rock", boulder(x, r * 0.22, z, r, rnd, ROCK, far ? [7, 5] : [13, 9])); if (!far) b.put("rock", boulder(x + r * 0.9, 0, z + r * 0.6, r * 0.42, rnd, ROCK, [8, 6])); } for (const [a, d, r] of p.shore) { const [x, z] = at(a, R * d); b.put("rock", boulder(x, -19, z, r, rnd, ROCK, far ? [6, 4] : [11, 8])); }
    // a way of flat stones from each boardwalk to the lanterns
    if (!far) o.walks.forEach((w, i) => stones(b, 0, 0, w, 58, R - 14, 3, p.seed + i));
    // the big thing at the back, facing the middle
    { const [x, z] = p.big, F = turned(WORLD, [0, p.back / D2R + 180, 0]), t = bag(); (KIND[o.kind] || KIND.crystal)(t, g ? c : tint(c, STONE, 0.55), k, g > 0 || o.lamps > 0, rnd); for (const n of ["solid", "lamp"]) b.by[n].push(...t.by[n].map((q) => place(q, [x, 0, z], F))); }
    // the lanterns: a round of cut stone in the middle, a brass line in the section's color, an iron post with two arms
    b.put("stone", lathe([0, 0, 0], [[47, -5], [47, 2.6], [45.6, 4], [39, 4], [39, 7.4], [37.6, 8.6], [0, 8.6]], (u, v) => mul(STONE, 0.82 + 0.26 * v), { nu: N(48, k) })); b.put("smooth", lathe([0, 4, 0], [[43.6, 0], [43.4, 0.7], [41.4, 0.7], [41.2, 0]], mul(c, 0.8), { nu: N(48, k) }));
    b.put("metal", lathe([0, 8, 0], [[13, 0], [13, 2], [10, 4], [9, 9], [6, 13], [5, 19], [6.4, 21], [4, 24], [3.4, 44], [4.8, 46], [3.2, 49], [3, 112], [5, 114], [2, 117], [2, 119]], mul(rgb("#2B3A57"), 0.85), { nu: N(18, k) }));
    const lamps = [0, 1, 2].map((i) => {
        const a = o.walks[0] + (i - 1) * 1.95, mid = i === 1, s = mid ? 1.2 : 1.05, x = mid ? 0 : 27 * Math.sin(a), z = mid ? 0 : 27 * Math.cos(a), y = (mid ? 108 : 78) , top = y + 24 * s, on = o.lamps > (mid ? 2 : i === 0 ? 0 : 1), M = (q) => b.put("metal", q);   // left, right, then the tall one in the middle
        if (mid) { for (const q of [1, -1]) M(tube([[0, 118, 0], [Math.cos(a) * 9 * q, 124, -Math.sin(a) * 9 * q], [Math.cos(a) * 9.6 * q, 132, -Math.sin(a) * 9.6 * q], [0, top + 2, 0]], 1, IRON, { nu: 5, nv: N(9, k), caps: false })); M(ell([0, top + 2.4, 0], [2.2, 2.2, 2.2], BRASS, { nu: 8, nv: 6 })); } else { M(tube([[0, 84, 0], [x * 0.45, 98, z * 0.45], [x * 0.9, top + 6, z * 0.9], [x, top + 1, z]], (t) => 2 - 0.8 * t, IRON, { nu: N(7, k), nv: N(12, k) })); if (!far) M(tube([[0, 70, 0], [x * 0.3, 80, z * 0.3], [x * 0.62, 99, z * 0.62]], 1, IRON, { nu: 5, nv: 7, caps: false })); }
        if (far) { b.put("metal", lathe([x, top - 34 * s, z], [[0, -2], [9 * s, 0], [9 * s, 2]], IRON, { nu: 6 }), lathe([x, top - 16 * s, z], [[10 * s, 0], [5 * s, 6 * s], [0, 14 * s]], IRON, { nu: 6 })); const q = lathe([x, top - 32 * s, z], [[6.4 * s, 0], [8 * s, 16 * s]], on ? WARM : mul(OFF, 0.5), { nu: 6 }); if (on) lit.push(q); else b.put("glass", q); }
        else { const q = lantern(b, [x, top, z], s); if (on) { const lo = top - 32 * s; lit.push({ ...q, c: q.c.map((_, j) => { const h = Math.abs((q.p[Math.floor(j / 3) * 3 + 1] - lo) / (16 * s) - 0.45); return tint(WARM, CREAM, clamp(0.7 - h, 0, 1))[j % 3]; }) }, ell([x, lo + 7 * s, z], [2.6 * s, 5 * s, 2.6 * s], CREAM, { nu: 8, nv: 6 })); } else b.put("glass", { ...q, c: q.c.map((_, j) => mul(OFF, 0.5)[j % 3]) }); }
        return [x, y, z, on];
    });
    if (g === 3) {   // Secure: a flag in its section's color
        const [x, z] = at(p.back + 0.66, R * 0.8), f = flat(), n = far ? 4 : 10, H = 176; b.put("paint", tube([[x, -4, z], [x, H, z]], (t) => 2.6 - 1.1 * t, WHITE, { nu: N(10, k), nv: 2 })); b.put("metal", ell([x, H + 3, z], [3.8, 3.8, 3.8], BRASS, { nu: 10, nv: 7 })); b.put("stone", lathe([x, 0, z], [[11, -4], [11, 4], [9, 6], [5, 7], [4.4, 12]], STONE, { nu: 8 }));
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u0 = i / n, u1 = (i + 1) / n, y1 = H - 6 - j * 13, P = (u, y) => [x + 3 + u * 66, y, z]; f.quad(P(u0, y1 - 13), P(u1, y1 - 13), P(u1, y1), P(u0, y1), j === 1 ? mul(WHITE, 0.95) : mul(c, 0.85), { out: [0, 0, 1] }); } const q = f.done(); for (let i = 0; i < q.t.length / 2; i++) { q.t[i * 2] = (q.p[i * 3] - x) / 60; q.t[i * 2 + 1] = (q.p[i * 3] - x - 3) / 80; } flags.push(q);
    }
    return { b, lit, lamps, flags, mill: o.kind === "mill" ? [p.big[0] + 34 * Math.sin(p.back + Math.PI), 129, p.big[1] + 34 * Math.cos(p.back + Math.PI), p.back + Math.PI] : null };
}

/** A path of flat stones across an island, out from its middle: from r0 to r1 in direction a (0 toward +z), wide: how many stones side by side. */
export function stones(b, x0, z0, a, r0, r1, wide = 3, seed = 5) {
    const rnd = dice(seed), f = flat(), j = (n) => (rnd() - 0.5) * n; for (let r = r0, k = 0; r < r1; r += 15.5, k++) for (let i = 0; i < wide; i++) { const s = i - (wide - 1) / 2, edge = i === 0 || i === wide - 1; if (rnd() < 0.12 && edge) continue; const side = s * 15 + ((k % 2) - 0.5) * 7, x = x0 + Math.sin(a) * r + Math.cos(a) * side, z = z0 + Math.cos(a) * r - Math.sin(a) * side; f.beam([x, 1.2 + 0.4 * rnd(), z], turned(WORLD, [j(2), a / D2R + j(12), j(2)]), [6.2 + 1.2 * rnd(), 1.3, 6.4 + rnd()], mul(tint(STONE, rnd() > 0.5 ? SAND : COOL, 0.5 * rnd()), 0.8 + 0.34 * rnd()), 0.9, { low: false }); } b.put("stone", f);
}

/* ---------- boardwalks and forks ---------- */
const worn = (rnd) => { const k = rnd(); return mul(k > 0.93 ? light(CEDAR, 0.12) : tint(CEDAR, GREY, clamp(k * 0.9, 0.1, 0.75)), 0.72 + 0.42 * rnd()); }, sag = (a, c, d) => (t) => [mixN(a[0], c[0], t), mixN(a[1], c[1], t) - d * 4 * t * (1 - t), mixN(a[2], c[2], t)];
const piling = (b, x, z, top, r, far) => b.put("wood", tube([[x, SEA - 40, z], [x, SEA + 16, z], [x, top, z]], r, (u, v) => (v < 0.68 ? mul(tint(POST, rgb("#3F4A3C"), 0.5), 0.6) : mul(POST, 0.86)), { nu: far ? 5 : 9, nv: far ? 1 : 4, caps: false }));
const post = (b, f, x, z, y1, yaw, far) => { const F = turned(WORLD, [0, yaw / D2R, 0]), c = mul(POST, 0.9 + 0.16 * Math.sin(x * 7 + z)); f.beam([x, (y1 - 14) / 2, z], F, [3.4, (y1 + 14) / 2, 3.4], [dark(c, 0.8), c], far ? 0 : 0.7, { low: false }); if (far) return; f.beam([x, y1 + 1, z], F, [4.8, 1.1, 4.8], light(c, 0.05), 0.5); b.put("metal", lathe([x, y1 + 2, z], [[2.6, 0], [2.6, 0.7], [1.2, 1.3], [2.2, 2.8], [2.5, 4], [2, 5.2], [0, 6.2]], BRASS, { nu: 8 })); };
/** A boardwalk along w (js/pathMap.js), half as wide as `half`. o: { far, lit (its strings of bulbs are on: something on this way is growing), tint, skip(x, z) (no rail here) }. */
export function way(b, w, half, { far = false, lit = false, tint: T0 = "#FFC766", skip = () => false } = {}) {
    const pts = [[0, 0]]; let p0 = onWalk(w, 0), long = 0; for (let i = 1; i <= 80; i++) { const q = onWalk(w, i / 80); long += Math.hypot(q[0] - p0[0], q[1] - p0[1]); p0 = q; pts.push([i / 80, long]); }
    const at = (k) => { const s = clamp(k, 0, 1) * long; let i = 1; while (i < 80 && pts[i][1] < s) i++; const [t0, l0] = pts[i - 1], [t1, l1] = pts[i]; return onWalk(w, t0 + ((t1 - t0) * (s - l0)) / (l1 - l0)); }, dir = (t) => { const a = at(t + 0.004), c = at(t - 0.004), m = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1; return [(a[0] - c[0]) / m, (a[1] - c[1]) / m]; };
    const rnd = dice(Math.round(long * 7) + 5), f = flat(), side = (t, s, o = 2) => { const p = at(t), [ux, uz] = dir(t); return [p[0] - uz * s * (half + o), p[1] + ux * s * (half + o)]; }, m = Math.max(2, Math.round(long / 78));
    if (far) { const n = Math.max(3, Math.round(long / 60)); b.put("wood", surf(1, n, (u, v) => { const [x, z] = side(v, u * 2 - 1, 1); return [x, 0, z]; }, (u, v) => mul(CEDAR, 0.74 + 0.1 * Math.sin(v * n * 5)), { round: false, flip: false })); for (const s of [1, -1]) { b.put("wood", surf(n, 1, (u, v) => { const [x, z] = side(u, s, 1); return [x, -14 * v, z]; }, mul(POST, 0.7), { round: false, flip: s > 0 }), surf(n, 1, (u, v) => { const [x, z] = side(u, s, 1); return [x, -14 * v, z]; }, mul(POST, 0.5), { round: false, flip: s < 0 })); } }
    else {
        const n = Math.round(long / 11.6), step = long / n, nails = flat(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(t), [ux, uz] = dir(t), yaw = Math.atan2(ux, uz) + (rnd() - 0.5) * 0.014, F = [[Math.cos(yaw), (rnd() - 0.5) * 0.01, -Math.sin(yaw)], [0, 1, 0], [Math.sin(yaw), 0, Math.cos(yaw)]], y = -1.7 - rnd() * 0.5; f.beam([p[0], y, p[1]], F, [half + 0.6 + 2 * rnd(), 1.7, step * 0.5 - 0.42], worn(rnd), 0.55, { low: false }); for (const s of [-0.8, 0.8]) for (const e of [-0.24, 0.24]) { const q = (a, c) => [p[0] + F[0][0] * (s * half + a) + ux * (e * step + c), y + 1.78, p[1] + F[0][2] * (s * half + a) + uz * (e * step + c)]; nails.quad(q(-0.45, -0.45), q(0.45, -0.45), q(0.45, 0.45), q(-0.45, 0.45), mul(IRON, 1.5), { out: [0, 1, 0] }); } } b.put("metal", nails);
        for (const s of [1, -1]) for (let i = 0; i < m * 2; i++) { const a = side(i / m / 2, s, -8), c = side((i + 1) / m / 2, s, -8); timber(f, [a[0], -9.2, a[1]], [c[0], -9.2, c[1]], 3, 5.4, mul(POST, 0.72), 0.5, { ends: false }); }
    }
    const glow = rgb(T0), warm = tint(WARM, glow, 0.25); for (const s of [1, -1]) for (let i = 0; i <= m; i++) {
        const t = i / m, [x, z] = side(t, s), [ux, uz] = dir(t), yaw = Math.atan2(ux, uz); piling(b, ...side(t, s, -8), -12, 4.8, far); if (!far && s > 0) { const o = side(t, -1, -8), q = side(t, 1, -8); timber(f, [q[0], -15, q[1]], [o[0], SEA + 5, o[1]], 1.4, 2.6, mul(POST, 0.62), 0); timber(f, [o[0], -15, o[1]], [q[0], SEA + 5, q[1]], 1.4, 2.6, mul(POST, 0.56), 0); }
        if (skip(x, z)) continue; post(b, f, x, z, 34, yaw, far); if (i === m) continue; const e = side((i + 1) / m, s); if (skip(e[0], e[1])) continue;
        if (far) { b.put("rope", tube([[x, 30, z], [...e].flatMap((v, j) => (j ? [30, v] : [v]))], 1.5, mul(ROPE, 0.85), { nu: 3, nv: 1, caps: false })); if (lit) b.put("lamp", tube(sag([x, 27, z], [e[0], 27, e[1]], 3.4), 0.9, mul(warm, 0.8), { nu: 3, nv: 3, caps: false })); }
        else { b.put("wood", ...bent((k) => { const q = side((i + k) / m, s); return [q[0], 31.6, q[1]]; }, 3.4, 1.2, 3, mul(worn(rnd), 1.02))); b.put("rope", tube(sag([x, 21, z], [e[0], 21, e[1]], 5), 1.25, ROPE, { nu: 5, nv: 7, caps: false }), tube(sag([x, 10, z], [e[0], 10, e[1]], 4), 1.25, dark(ROPE, 0.92), { nu: 5, nv: 7, caps: false })); if (lit) lights(b, [x, 28, z], [e[0], 28, e[1]], 3.4, 24); }
    }
    b.put("wood", f);
}
/** The round deck where boardwalks part. open: [directions] a boardwalk leaves in. */
export function fork(b, x0, z0, r, tint0, open, far = false) {
    const rnd = dice(Math.round(Math.abs(x0) + Math.abs(z0)) + 9), f = flat(), c = rgb(tint0), at = (a, d) => [x0 + Math.sin(a) * d, z0 + Math.cos(a) * d]; if (far) b.put("wood", lathe([x0, 0, z0], [[r, -12], [r, 0], [0, 0]], mul(CEDAR, 0.76), { nu: 20 }));
    else { const R = r - 4, n = Math.round((2 * R) / 11.6); for (let i = 0; i < n; i++) { const u = -R + ((i + 0.5) * 2 * R) / n, h = Math.sqrt(Math.max(4, R * R - u * u)); f.beam([x0, -1.6 - 0.4 * rnd(), z0 + u], WORLD, [h, 1.7, R / n - 0.42], worn(rnd), 0.55, { low: false }); } b.put("wood", lathe([x0, 0, z0], [[r - 8, -14], [r - 1, -14], [r, -13], [r, 0.2], [r - 1, 1], [r - 5.4, 1], [r - 5.4, -1]], (u) => mul(POST, 0.82 + 0.1 * Math.sin(u * TAU * 9)), { nu: 56 })); b.put("smooth", lathe([x0, 0.3, z0], [[21, 0], [21, 0.6], [18.4, 0.6], [18.4, 0]], mul(c, 0.8), { nu: 36 })); }
    for (let i = 0; i < 7; i++) { const [x, z] = at((i * TAU) / 7 + 0.3, r - 12); piling(b, x, z, -10, 5.2, far); } const n = Math.round((TAU * r) / 44), free = (a) => open.every((q) => wide(a, q) > 0.86);
    for (let i = 0; i < n; i++) { const a = (i * TAU) / n, e = ((i + 1) * TAU) / n; if (!free(a)) continue; const [x, z] = at(a, r - 6); post(b, f, x, z, 34, a, far); if (!free(e)) continue; const [u, v] = at(e, r - 6); if (far) b.put("rope", tube([[x, 30, z], [u, 30, v]], 1.5, mul(ROPE, 0.85), { nu: 3, nv: 1, caps: false })); else { b.put("wood", ...bent((k) => { const [p, q] = at(mixN(a, e, k), r - 6); return [p, 31.6, q]; }, 3.4, 1.2, 5, mul(CEDAR, 0.95))); b.put("rope", tube(sag([x, 21, z], [u, 21, v], 4), 1.25, ROPE, { nu: 5, nv: 7, caps: false }), tube(sag([x, 10, z], [u, 10, v], 3), 1.25, dark(ROPE, 0.92), { nu: 5, nv: 7, caps: false })); lights(b, [x, 28, z], [u, 28, v], 3, 22); } }
    b.put("wood", f);
}

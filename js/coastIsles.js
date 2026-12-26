/* ==========================================
   Anchor Board — the islands across the water, seen from the way to the lighthouse (Dec 23 2026): a rocky shore, turf over sand, a crag with pines behind, and each
   island's own landmark and lamps, which are My Path's (js/pathIsles.js isle()), taken as they are. Where they lie and how many lamps are lit: js/coastMap.js around() and
   the student's own walk. Shapes only.
   farIsle(o) -> { solid: [shapes], lamp: [shapes], plants: [[kind, x, z, high, y]], lamps, mill }, all in place on the lighthouse's own map.
     o: { x, z, r, kind, tint, lit (how many lamps), seed, walks, near }.   near: false is a plainer one, for far off.
========================================== */
import * as G from "./shape3d.js?v=2";
import * as I from "./pathIsles.js?v=4";
import { tube, lathe, surf, place, made, guess, KINDS } from "./coastSkin.js?v=10";
import { boulder } from "./coastTower.js?v=12";
import { dice } from "./coastWalk.js?v=12";
const { rgb, tint, mul, TAU } = G, SAND = rgb("#CDB48C"), ROCK = rgb("#7F776D"), PINE = rgb("#2C4A2E"), TRUNK = rgb("#5B4636"), KIND = Object.keys(KINDS);

/** A pine: skirts of boughs, each with a ragged edge, darker underneath. */
export function pine(x, z, h, rnd, { tiers = 6, nu = 14, y = 0 } = {}) {
    const out = [made("bark", tube([[x, y - 4, z], [x, y + h * 0.9, z]], (t) => h * 0.026 * (1 - 0.8 * t), TRUNK, { nu: 5, nv: 1, caps: false }))], c = tint(PINE, rgb("#4C6A3A"), 0.6 * rnd());
    for (let i = 0; i < tiers; i++) { const k = i / tiers, r = h * 0.23 * Math.pow(1 - k, 0.85) + 1.5, y0 = y + h * (0.13 + 0.76 * k), ph = rnd() * TAU, tall = h * (0.27 - 0.08 * k), n = Math.round(nu * (1 - 0.35 * k)); out.push(made("turf", lathe([x + (rnd() - 0.5) * 2, y0, z + (rnd() - 0.5) * 2], [[r * 0.42, h * 0.03], [r, -h * 0.022], [r * 0.52, tall * 0.42], [0, tall]], (u, v) => mul(c, v < 0.2 ? 0.4 : 0.8 + 0.5 * v), { nu: n, wav: (a, v) => (v > 0.1 && v < 0.55 ? 1 + 0.2 * Math.cos(a * Math.floor(n / 2) + ph) : 1) }), 46)); }
    return out;
}
/** Only the triangles of a shape whose middle passes ok(x, y, z). */
function only(g, ok) {
    const I2 = [], p = g.p; for (let t = 0; t < g.i.length; t += 3) { const [a, b, c] = [g.i[t] * 3, g.i[t + 1] * 3, g.i[t + 2] * 3]; if (ok((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3, Math.max(p[a + 1], p[b + 1], p[c + 1]))) I2.push(g.i[t], g.i[t + 1], g.i[t + 2]); }
    const to = new Map(), pick = []; const i = new Uint32Array(I2.map((v) => { if (!to.has(v)) { to.set(v, pick.length); pick.push(v); } return to.get(v); })), take = (a, w) => { const o = new Float32Array(pick.length * w); pick.forEach((v, k) => { for (let j = 0; j < w; j++) o[k * w + j] = a[v * w + j]; }); return o; }; return { p: take(g.p, 3), n: take(g.n, 3), c: take(g.c, 3), t: take(g.t, 2), i };
}
/** A landmark's toy colors as painted stone would have them. */
function worn(g) { const q = guess(g), smooth = KIND.indexOf("smooth"), stone = KIND.indexOf("marble"); for (let i = 0; i < q.p.length / 3; i++) if (q.k[i * 4 + 2] === smooth) { q.k[i * 4 + 2] = stone; q.k[i * 4] = 1e4 + KINDS.marble[1]; const m = (q.c[i * 3] + q.c[i * 3 + 1] + q.c[i * 3 + 2]) / 3; for (let j = 0; j < 3; j++) q.c[i * 3 + j] = (q.c[i * 3 + j] * 0.6 + m * 0.4) * 0.9; } return q; }

export function farIsle(o) {
    let s = 7; for (const c of String(o.seed)) s = (s * 31 + c.charCodeAt(0)) % 2147483646 || 7; const rnd = dice(s + 1), solid = [], lamp = [], plants = [], R = o.r, at = (x, y, z) => [o.x + x, y, o.z + z], here = (g) => place(g, [o.x, 0, o.z]), ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
    const wob = (a) => 1 + 0.055 * Math.sin(a * 2 + ph[0]) + 0.045 * Math.sin(a * 3 + ph[1]) + 0.022 * Math.sin(a * 7 + ph[2]), nu = o.near ? 56 : 28, rows = [[0, 1.5, 0], [0.45, 1.5, 0], [0.72, 1, 0.12], [0.86, -1.5, 0.62], [0.94, -8, 1], [1, -20, 1], [1.05, -36, 1], [1.13, -60, 1], [1.2, -86, 1]], cut = 5;
    const skirt = (from, to, kind, col) => { const n = to - from, g = surf(nu, n, (u, v) => { const [k, y] = rows[from + Math.round(v * n)], a = TAU * u, w = k * (k > 0.5 ? wob(a) : 1) * R; return [w * Math.sin(a), y + (k > 0.8 ? 2.4 * Math.sin(a * 9 + ph[1]) : 0), w * Math.cos(a)]; }, col, { flip: true, keep: "all" }); for (let i = 0; i < g.p.length / 3; i++) { g.q[i * 2] = g.p[i * 3]; g.q[i * 2 + 1] = kind === "land" ? g.p[i * 3 + 2] : g.p[i * 3 + 1] * 1.4 + g.p[i * 3 + 2]; } g.round = 0; g.b = new Float32Array(g.p.length / 3).map((_, i) => rows[from + Math.floor(i / (nu + 1))][2]); solid.push(here(made(kind, g))); };
    skirt(0, cut, "land", (u, v) => mul(SAND, 1 - 0.14 * v)); skirt(cut, rows.length - 1, "rock", (u, v) => mul(ROCK, 0.95 - 0.5 * v));
    const src = I.isle({ r: R, kind: o.kind, st: o.lit ? "developing" : "notyet", lamps: o.lit, tint: o.tint, seed: o.seed, walks: o.walks }), [bx, bz] = src.solid[0], back = Math.atan2(bx, bz), rock = (a, k, r, y) => { const x = Math.sin(a) * R * k, z = Math.cos(a) * R * k; solid.push(boulder(...at(x, y, z), r, rnd, mul(ROCK, 1.05), o.near ? [10, 7] : [7, 5])); return [x, z]; }, clear = (a, w = 0.42) => o.walks.every((q) => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) > w);
    const big = 82 * (R > 150 ? 1 : 0.96), mark = only(src.land, (x, y, z, top) => top > 5.5 && Math.hypot(x - bx, z - bz) < big); solid.push(here(worn(mark))); if (o.near) solid.push(here(guess(only(src.land, (x, y, z, top) => top > 1.2 && Math.hypot(x, z) < 47 && Math.hypot(x - bx, z - bz) >= big))));
    if (src.glow && (o.near || o.lit)) lamp.push(here(src.glow));
    // a crag behind the landmark, pines on and round it, stones along the shore
    const crag = o.near ? 5 : 3; for (let i = 0; i < crag; i++) { const a = back + (i - (crag - 1) / 2) * 0.34 + (rnd() - 0.5) * 0.1; rock(a, 0.84 + 0.06 * rnd(), (o.near ? 24 : 30) + 20 * rnd(), 4); }
    for (let i = 0; i < (o.near ? 9 : 4); i++) { const a = rnd() * TAU; if (clear(a)) rock(a, 0.97 + 0.08 * rnd(), 8 + 13 * rnd(), -20); }
    const spots = []; for (let i = 0, k = 0; i < (o.near ? 9 : 7) && k < 60; k++) { const a = i < 5 ? back + (rnd() - 0.5) * 1.9 : rnd() * TAU, d = R * (0.6 + 0.26 * rnd()), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!clear(a, 0.35) || Math.hypot(x - bx, z - bz) < 66 || spots.some((q) => Math.hypot(q[0] - x, q[1] - z) < 26)) continue; spots.push([x, z]); if (o.near && i % 3 === 2) plants.push(["tree", o.x + x, o.z + z, 70 + 26 * rnd(), 0.5]); else solid.push(...pine(o.x + x, o.z + z, 78 + 58 * rnd(), rnd, o.near ? { tiers: 5, nu: 11 } : { tiers: 3, nu: 7 })); i++; }
    return { solid, lamp, plants, lamps: src.lamps.map(([x, y, z, on]) => [...at(x, y, z), on]), mill: src.mill && [o.x + src.mill[0], src.mill[1], o.z + src.mill[2], src.mill[3]] };
}

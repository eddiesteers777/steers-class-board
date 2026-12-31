/* ==========================================
   Anchor Board — the shapes of the karts of kart country (Dec 26 2026, QUEUE 404): four bodies of our own, their wheels, flags and helmets, and who the computer's drivers are. No page, no three.js: js/kartCars3d.js
   puts them together, moves and draws them. The Harbor Launch grew out of the fair's kart (js/fairKartParts.js: a small varnished harbor launch on four tires); the other three are its cousins from the same harbor.
     body(id)              -> bag     Harbor Launch, Little Tug, Dune Hopper or Pine Wagon, without what can be picked separately
     wheels(id, kind)      -> bag     "fat", "spoke", "white" or "mud", the size that body has
     engine(id, kind)      -> bag     what shows of it at the stern: "ferry" (nothing more), "long", "spring" or "boiler"
     flag(id, kind)        -> bag     "pennant", "wind" or "none"
     helmet(kind)          -> bag     "open" or "goggles", in the head's own frame (js/kid3d.js bones().head)
     SPEC[id]              where things are on it: hip (the driver's), wheel (the steering wheel's middle), rear and front ([x, z, radius, width]), pipes (where the exhaust comes out), puff (the tug's funnel), foot, mast
     bag -> { list: [{ g, kind, s, j }] }    a shape; what it is made of (a name in KIND); its paint (HULL ... TRAIL: a color way's own color, 0: the shape's own color); the joint it follows (J), or a function of a place -> [joint, joint, how much of the second]
     RIVAL_LOOKS[id]       the characters who drive for the computer (js/kartGarage.js RIVALS): look strings for js/buddy.js
     numberArt(g, w, h)    draws the numbers 1 to 12 and the end of a log into a canvas: cell i is [i % 4, i >> 2] of 4 by 4
   Its own frame: facing +z, on the ground at y 0, 115 long and 69 wide. +x is the driver's left. A student is 97 tall. What is made on a grid here gets its simpler versions by itself (js/fairSkin.js lodJoin).
========================================== */
import * as G from "./shape3d.js?v=2";
import { headPt } from "./kid3d.js?v=5";
import { tube, lathe, ell, ring, surf } from "./coastSkin.js?v=10";
import { flat } from "./fairSkin.js?v=7";
import { WAYS } from "./fairKartParts.js?v=7";
import { IRON, BRASS, ROPE, CREAM, FT } from "./townKit.js?v=9";
const { rgb, mul, lerp, turned, WORLD, TAU, D2R, clamp, mixN, smooth, unit, at } = G;

/** What a kart is made of: [picture in the world's own stack (js/coastSkin.js), how big a tile is, how rough, how deep its relief, how much it shines, how much sky it mirrors]. brass and iron mirror in their own color. */
export const KIND = {
    enamel: [9, 260, 0.2, 0.05, 1, 0.62], satin: [9, 260, 0.45, 0.12, 0.6, 0.2], varnish: [0, 60, 0.24, 0.2, 1, 0.5], wood: [0, 74, 0.62, 0.62, 0.5, 0.06], bark: [7, 46, 0.9, 1.5, 0.15, 0], brass: [9, 70, 0.24, 0.3, 1.6, 0.9], iron: [9, 70, 0.42, 0.4, 1.1, 0.35],
    rubber: [1, 60, 0.78, 0.22, 0.5, 0.07], cloth: [11, 60, 0.9, 0.5, 0.15, 0], hide: [11, 90, 0.5, 0.22, 0.6, 0.14], rope: [10, 12, 0.85, 1.4, 0.2, 0], cane: [10, 9, 0.6, 1.2, 0.4, 0.05], skin: [9, 260, 0.6, 0, 0.3, 0.04], hair: [9, 60, 0.42, 0.3, 0.5, 0.1], lamp: [9, 260, 0.5, 0, 0, 0], art: [9, 260, 0.3, 0, 0.8, 0.35], shirt: [11, 60, 0.9, 0.3, 0.15, 0], face: [9, 260, 0.5, 0, 0.3, 0.05], shell: [9, 260, 0.18, 0.04, 1, 0.66], glass: [9, 260, 0.14, 0, 1.4, 0.95],
};
export const KINDS = Object.keys(KIND);
/** The paints of a color way, by number. */
export const HULL = 1, LINE = 2, SEAT = 3, CAP = 4, TRAIL = 5, SKIN = 6;
/** The joints. FL is the front wheel on the driver's left (+x). H: the hub that rides up and down with a wheel but doesn't turn. */
export const J = { body: 0, FL: 1, FR: 2, BL: 3, BR: 4, HFL: 5, HFR: 6, HBL: 7, HBR: 8, helm: 9, mast: 10, f1: 11, f2: 12, f3: 13, puff1: 14, puff2: 15, gog: 16, sway: 17, man: 18, hang: 31, n: 33 };
const RUBBER = rgb("#202227"), DARK = rgb("#262A33"), IVORY = rgb("#F1E8D3"), GOLD = rgb("#F2B33D"), MAHOG = rgb("#9A4F22"), VARN = rgb("#B0682F"), ASH = rgb("#D9A968"), PINE = rgb("#E2BE85"), BARK = rgb("#6B4A33"), CANE = rgb("#C99A56"), RED = rgb("#FF5A40"), LAMP = rgb("#FFE2A0"), ONE = [1, 1, 1], W1 = [0.96, 0.96, 0.96], WHITE = rgb("#F3EFE6");
export const PAINTS = (tint, trail) => { const w = WAYS[tint] || WAYS.navy; return [w.hull, w.line, w.seat, w.cap, rgb(trail || "#FFC94A")]; };
const g1 = (k) => [k, k, k];

export const SPEC = {
    launch: { hip: [0, 19, -15], wheel: [0, 38, 3.4], tilt: 35, rear: [27.6, -31, 13, 14], front: [27, 33, 10.5, 11], pipes: [[-15.5, 15, -61], [15.5, 15, -61]], foot: [0, 13, 13], mast: [13.4, 22, -35], shell: 1 },
    tug: { hip: [0, 24.5, -9], wheel: [0, 43.5, 9.4], tilt: 38, rear: [27, -31, 12, 15], front: [26.6, 32, 11, 13], pipes: [[-10, 13, -56], [10, 13, -56]], puff: [0, 69, -52], foot: [0, 18, 19], mast: [-19, 40, -36], shell: 1 },
    hopper: { hip: [0, 19.5, -13], wheel: [0, 38.5, 5.4], tilt: 33, rear: [26.5, -32, 15, 15], front: [27.4, 35, 11.5, 9.5], pipes: [[-13, 16, -61], [13, 16, -61]], foot: [0, 13.5, 15], mast: [-20, 26, -40], shell: 0 },
    woody: { hip: [0, 22, -13], wheel: [0, 41, 5.4], tilt: 36, rear: [27.2, -32, 12.6, 12], front: [27.2, 33, 11.6, 11], pipes: [[-13, 11, -60], [13, 11, -60]], foot: [0, 16, 15], mast: [19.5, 36, -47], shell: 1 },
};
/** Who they are: short hair and a grin, a baker's curls, purple braids, ginger with a cap of her own, puffs, a big blond swoop, long silver hair. */
export const RIVAL_LOOKS = { skipper: "s4h0c0e0m0t4u0b0v8f0w9a0k0g0x0", biscuit: "s1h2c2e1m1t1u2b2v0f0w9a0k0g0x0", gizmo: "s3h8c9e4m3t0u5b1v8f1w2a0k5g2x0", bramble: "s0h4c5e0m0t1u4b0v0f2w8a0k4g0x0", pepper: "s5h6c0e2m1t3u3b1v8f0w3a0k3g0x0", waffles: "s2h7c4e0m4t0u7b1v0f0w9a0k2g0x0", breeze: "s2h3c7e5m0t0u9b0v1f1w1a0k1g0x0" };

export function bag() {
    const list = [], me = { list, put(kind, j, s, ...g) { for (const q of g) list.push({ g: q.done ? q.done() : q, kind, s, j }); return me; } }; return me;
}
const spow = (x, e) => (x < 0 ? -Math.pow(-x, e) : Math.pow(x, e)), BACK = [[1, 0, 0], [0, 0, -1], [0, 1, 0]], AHEAD = [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], side = (s) => [[0, -s, 0], [s, 0, 0], [0, 0, 1]];   // frames for turned shapes whose axis points back, ahead or out to a side
/** A round picture (cell i of numberArt; 0: the kart's own number) laid on whatever P(x, y) says (x, y from -1 to 1), facing out. */
function disc(b, j, P, out, cell = 0, n = 18) {
    const go = (flip) => surf(n, 2, (u, v) => P(v * Math.cos(u * TAU), v * Math.sin(u * TAU)), ONE, { flip }); let g = go(false); const m = (n + 2) * 3; if (g.n[m] * out[0] + g.n[m + 1] * out[1] + g.n[m + 2] * out[2] < 0) g = go(true);
    for (let i = 0; i < g.t.length; i += 2) { const a = g.t[i] * TAU, r = g.t[i + 1] * 0.485; g.q[i] = cell + 0.5 + r * Math.cos(a); g.q[i + 1] = 0.5 + r * Math.sin(a); } g.round = 0; b.list.push({ g, kind: "art", s: 0, j });
}
/** A coil spring between two places: its ribs, not its wire (at this size nobody can tell, and it is a tenth of the triangles). */
const coil = (a, c, r, n, col) => { const F = G.frameOf(G.sub(c, a), [0, 0, 1]), L = G.len(G.sub(c, a)), R = []; for (let i = 0; i <= n * 2; i++) R.push([i % 2 ? r : r * 0.74, (L * i) / (n * 2)]); return lathe(a, R, (u, v) => mul(col, Math.round(v * n * 2) % 2 ? 1.05 : 0.16), { nu: 8, F }); };
/** A round lamp in a brass cup, looking the way of frame F's own up. */
function lampOn(b, o, F, r, glow, deep = 0.9) { b.put("brass", 0, 0, lathe(o, [[r * 0.35, -r * deep], [r * 0.9, -r * 0.35], [r * 1.12, 0], [r * 1.12, r * 0.16], [r * 0.9, r * 0.2]], BRASS, { nu: 12, F })); b.put("lamp", 0, 0, lathe(o, [[r * 0.92, r * 0.12], [r * 0.6, r * 0.38], [0, r * 0.5]], glow, { nu: 10, F })); }
/** The boat hulls: half(z) how wide, sheer(z) and keel(z) how high and low; zAt(t) along it. Bands of paint down its side. */
function hull(b, zAt, skin, bands, nz, open) {
    for (const s of [1, -1]) { for (const [r0, r1, m, slot, k] of bands) b.put("enamel", 0, slot, surf(m, nz, (u, v) => skin(v, mixN(r0, r1, u), s), g1(k), { round: false, flip: s > 0 })); if (open) b.put("satin", 0, 0, surf(2, 8, (u, v) => { const p = skin(mixN(open[0], open[1], v), u * open[2], s, 0.9); return [p[0], p[1] + 0.4, p[2]]; }, mul(DARK, 0.8), { round: false, flip: s < 0 })); }
}
/** A ship's wheel, or a plain ring. It turns with J.helm about its own axle. */
function helm(b, spec, kind, R = 9) {
    const c = spec.wheel, F = turned(WORLD, [-(90 - spec.tilt), 0, 0]), Q = (r, a, h = 0) => at(c, F, r * Math.cos(a), h, -r * Math.sin(a)), H = J.helm;
    if (kind === "ship") { b.put("varnish", H, 0, ring(c, F, R, 1.2, mul(VARN, 0.95), { nu: 6, nv: 20 })); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + Math.PI / 6; b.put("varnish", H, 0, tube([Q(1.5, a), Q(R, a)], 0.8, mul(VARN, 1.05), { nu: 5, nv: 1, caps: false }), ell(Q(R + 2.4, a), [1.2, 1.2, 2.2], mul(VARN, 1.1), { nu: 6, nv: 4, F: G.frameOf(F[1], G.sub(Q(1, a), c)) })); } b.put("brass", H, 0, ell(c, [2.6, 1.8, 2.6], BRASS, { nu: 10, nv: 6, F })); }
    else { b.put(kind === "wood" ? "varnish" : "hide", H, 0, ring(c, F, R, 1.35, kind === "wood" ? VARN : mul(DARK, 0.9), { nu: 6, nv: 22 })); for (const a of [0, Math.PI, -Math.PI / 2]) b.put("brass", H, 0, tube([Q(1.5, a), Q(R, a)], [1.1, 0.5], mul(BRASS, 1), { nu: 5, nv: 1, caps: false, hint: F[1] })); b.put("brass", H, 0, lathe(c, [[3, -0.8], [3, 0.6], [1.6, 1.3], [0, 1.4]], BRASS, { nu: 10, F })); }
    b.put("iron", 0, 0, tube([Q(0, 0, -1), at(c, F, 0, -15, 0)], 1.4, IRON, { nu: 6, nv: 1, caps: false }));
}
function axles(b, spec, col = IRON) { const { rear: r, front: f } = spec; for (const s of [1, -1]) { b.put("iron", (p) => [0, s > 0 ? J.HBL : J.HBR, clamp((Math.abs(p[0]) - 8) / (r[0] - 9), 0, 1)], 0, tube([[s * 8, r[2] + 1, r[1]], [s * (r[0] - 1), r[2], r[1]]], 2, col, { nu: 6, nv: 3, caps: false })); b.put("iron", (p) => [0, s > 0 ? J.HFL : J.HFR, clamp((Math.abs(p[0]) - 8) / (f[0] - 9), 0, 1)], 0, tube([[s * 8, f[2] + 1, f[1]], [s * (f[0] - 1), f[2], f[1]]], 1.7, col, { nu: 6, nv: 3, caps: false })); } }
/** Rounded planks between two edges: P(f, v) with f from -1 to 1 across. mid: the plank painted like the hull. */
function planks(b, P, E, nv, { under = true, mid = -1, slot = HULL, col = VARN } = {}) { if (under) b.put("satin", 0, 0, surf(6, nv, (u, v) => P(u * 2 - 1, v, -0.5), mul(DARK, 0.6), { round: false, flip: true })); for (let i = 0; i < E.length - 1; i++) b.put(i === mid ? "enamel" : "varnish", 0, i === mid ? slot : 0, surf(i === mid ? 4 : 2, nv, (u, v) => P(mixN(E[i] + 0.012, E[i + 1] - 0.012, u), v, 0), i === mid ? ONE : mul(col, 0.9 + 0.13 * ((i * 5) % 3)), { round: false, flip: true })); }
const PL = [-1, -0.77, -0.52, -0.25, 0.25, 0.52, 0.77, 1];
/** A padded seat: a painted shell and three rolls, and a cushion. */
function seat(b, [x, y, z], w, h, lean = -8, kind = "hide", slot = SEAT, shell = HULL) { const F = turned(WORLD, [lean, 0, 0]), S = [x, y, z]; if (shell) b.put("enamel", 0, shell, ell(S, [w, h, 4], ONE, { nu: 14, nv: 9, e: 0.5, F })); for (const q of [-0.56, 0, 0.56]) b.put(kind, 0, slot, ell(at(S, F, q * w, 0.6, 3), [w * 0.3, h * 0.86, 2.7], W1, { nu: 8, nv: 7, e: 0.75, F })); b.put(kind, 0, slot, ell([x, y - h - 2.2, z + 18.5], [w * 0.87, 4.4, 13], W1, { nu: 10, nv: 5, e: 0.5 })); }

/* ---------- Harbor Launch: a varnished runabout with a boat motor on its stern ---------- */
const ZB = -37, ZF = 54, L_ = { zAt: (t) => (t < 0.45 ? mixN(ZB, 26, t / 0.45) : 26 + (ZF - 26) * Math.sin(((t - 0.45) / 0.55) * (Math.PI / 2))), half: (z) => (z <= 26 ? mixN(16.4, 18.6, smooth((z + 37) / 32)) : 18.6 * Math.pow(Math.max(0, 1 - Math.pow((z - 26) / (ZF - 26), 2.5)), 0.58)), sheer: (z) => 20 + 6 * smooth((z + 4) / 22) + 2.4 * smooth((z - 26) / 28) + 4 * smooth((-18 - z) / 18), keel: (z) => 6 + 10 * Math.pow(smooth((z - 24) / 30), 1.4) };
L_.deck = (x, z) => { const w = Math.max(L_.half(z), 0.5); return L_.sheer(z) + 4.6 * Math.max(0, 1 - (x / w) ** 2) * Math.min(1, w / 9); };
const ROWS = [[1, 0], [1.03, 0.2], [1.03, 0.34], [0.99, 0.62], [0.86, 0.87], [0.55, 1], [0, 1.02]], rowed = (H, R) => (t, r, s, q = 1) => { const z = H.zAt(t), w = H.half(z), y1 = H.sheer(z), y0 = H.keel(z), i = Math.min(R.length - 2, Math.floor(r)), f = r - i, a = R[i], b = R[i + 1]; return [s * w * mixN(a[0], b[0], f) * q, y1 - (y1 - y0) * mixN(a[1], b[1], f), z]; };
function launch(b) {
    const S = SPEC.launch, { zAt, half, sheer, deck } = L_, skin = rowed(L_, ROWS), z0 = 11;
    hull(b, zAt, skin, [[0, 1, 1, HULL, 1], [1, 2, 1, LINE, 1], [2, 3, 1, HULL, 1], [3, 6, 3, HULL, 0.45]], 18, [0, 0.36, 4]);
    { const f = flat(); for (let r = 0; r < 6; r++) { const a = skin(0, r, 1), c = skin(0, r + 1, 1); f.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]], g1(r < 3 ? 1 : 0.45), { out: [0, 0, -1] }); } b.put("enamel", 0, HULL, f); }
    // the foredeck: sprung planks that run in to the bow, a painted one down the middle
    const zt = (v) => mixN(z0, ZF - 0.2, 1 - Math.pow(1 - v, 1.4)); planks(b, (f, v, up) => { const z = zt(v), w = half(z) * 0.985; return [f * w, deck(f * w, z) + up, z]; }, PL, 9, { mid: 3 });
    // a padded roll round the cockpit, a brass strip round the hull, a rope bumper on the bow
    { const w0 = half(z0), Z = -31, e = (s, t) => { const z = mixN(Z, z0, t); return [s * (half(z) - 0.6), sheer(z) + 0.9, z]; }; b.put("hide", 0, SEAT, tube((t) => { const q = t * 3; if (q < 1) return e(1, q); if (q > 2) return e(-1, 3 - q); const x = w0 * Math.cos((q - 1) * Math.PI) * 0.97; return [x, deck(x, z0) + 0.9, z0 + 0.4]; }, 1.85, W1, { nu: 6, nv: 18, caps: false })); }
    const path = (t0, y, o) => (t) => { const q = t * 2 - 1, s = q < 0 ? 1 : -1, z = zAt(mixN(1, t0, Math.abs(q))), w = half(z), e = 1 - Math.min(1, Math.abs(q) * 5), yy = typeof y === "function" ? y(z) : y; return [s * (w + o) * (Math.abs(q) < 1e-6 ? 0 : 1), yy, z + o * Math.max(0, e)]; };
    b.put("brass", 0, 0, tube(path(0, (z) => sheer(z) - 0.6, 0.6), 1, BRASS, { nu: 5, nv: 30, hint: [0, 1, 0], caps: false })); b.put("rope", 0, 0, tube(path(0.62, 14.4, 1.4), 3.1, mul(ROPE, 1.05), { nu: 8, nv: 16, hint: [0, 1, 0] }));
    // the dash with its gauge, a low brass-framed wind screen, the wheel
    { const f = flat(); f.quad([-14, 15, z0 + 0.6], [14, 15, z0 + 0.6], [14, 26, z0 + 0.6], [-14, 26, z0 + 0.6], mul(MAHOG, 0.8), { out: [0, 0, -1], grain: "u" }); b.put("varnish", 0, 0, f); for (const x of [-8.6, 8.6]) { b.put("brass", 0, 0, ring([x, 24.2, z0 - 0.4], turned(WORLD, [-60, 0, 0]), 2.9, 0.6, BRASS, { nu: 4, nv: 12 })); b.put("satin", 0, 0, ell([x, 24.2, z0 - 0.2], [2.8, 2.8, 0.5], IVORY, { nu: 10, nv: 5 })); } }
    { const arc = (r, y, k) => (t) => { const a = (t - 0.5) * 2.5; return [r * Math.sin(a), y + k * Math.cos(a), 13.4 + 9 * Math.cos(a)]; }; b.put("brass", 0, 0, tube(arc(16.2, 33.4, 3.2), 0.85, BRASS, { nu: 5, nv: 14 })); for (const t of [0.02, 0.35, 0.65, 0.98]) { const p = arc(16.2, 33.4, 3.2)(t), q = arc(17, 26.6, 3.6)(t); b.put("brass", 0, 0, tube([[q[0], Math.max(q[1], deck(q[0], q[2])) - 0.8, q[2] + 1.6], p], 0.6, BRASS, { nu: 4, nv: 1, caps: false })); } }
    helm(b, S, "ship"); seat(b, [0, 31, -31.5], 15.4, 17, -8);
    // a boat motor under its cover: two halves with a stripe between, slots at the back, a brass cap; the transom knees; the pipes
    b.put("enamel", 0, CAP, ell([0, 32.4, -47], [13.4, 9.6, 9.8], ONE, { nu: 18, nv: 9, e: 0.52 })); b.put("enamel", 0, LINE, ell([0, 25.8, -47], [14, 1.7, 10.4], ONE, { nu: 18, nv: 4, e: 0.52 })); b.put("satin", 0, 0, ell([0, 17.6, -46], [10.8, 9, 8.8], mul(DARK, 1.15), { nu: 12, nv: 6, e: 0.5 }));
    b.put("brass", 0, 0, lathe([0, 41.2, -47], [[5.4, 0], [5, 1.4], [1.7, 1.7], [1.3, 2.8], [0, 3]], BRASS, { nu: 10 })); { const f = flat(); for (let i = 0; i < 3; i++) f.beam([0, 13.6 + i * 3, -54.8], WORLD, [6.6, 0.8, 0.6], mul(BRASS, 0.75), 0); b.put("brass", 0, 0, f); }
    for (const s of [1, -1]) { b.put("varnish", 0, 0, ell([s * 13.4, 19.6, -38.6], [2, 5.4, 3.4], VARN, { nu: 8, nv: 6, e: 0.6 })); b.put("brass", 0, 0, tube([[s * 9, 17.4, -45], [s * 14.6, 16.4, -47], [s * 15.5, 15.4, -54], [s * 15.5, 15, -61]], 2.2, BRASS, { nu: 8, nv: 8, caps: false }), lathe([s * 15.5, 15, -61], [[2.9, -1], [2.9, 0.4], [1.9, 0.5]], BRASS, { nu: 9, F: BACK })); b.put("satin", 0, 0, lathe([s * 15.5, 15, -61.2], [[1.9, 0], [0, 0.1]], mul(DARK, 0.25), { nu: 8, F: BACK })); }
    // the back bumper with its lamps, the side pods, the running lights
    b.put("enamel", 0, 0, tube([[23, 9.6, -46], [21, 9.6, -55], [12, 9.6, -57.4], [-12, 9.6, -57.4], [-21, 9.6, -55], [-23, 9.6, -46]], 1.9, mul(CREAM, 0.92), { nu: 7, nv: 12, hint: [0, 1, 0], caps: false }));
    for (const s of [1, -1]) {
        b.put("iron", 0, 0, tube([[s * 23, 9.6, -46], [s * 15, 11, -37]], 1.5, IRON, { nu: 5, nv: 1, caps: false })); lampOn(b, [s * 20.4, 15.6, -56], BACK, 3, RED); b.put("brass", 0, 0, tube([[s * 20.4, 10, -55.4], [s * 20.4, 14, -55.4]], 0.9, BRASS, { nu: 4, nv: 1, caps: false }));
        b.put("enamel", 0, HULL, ell([s * 25, 12.6, 1.4], [7.4, 6.8, 17.4], ONE, { nu: 14, nv: 8, e: 0.5 })); b.put("enamel", 0, LINE, ell([s * 25, 7.6, 1.4], [7.8, 1.5, 17.9], ONE, { nu: 14, nv: 3, e: 0.5 })); disc(b, 0, (x, y) => [s * 32.75, 13.6 + y * 5.6, 1.4 - s * x * 5.6], [s, 0, 0]);
        lampOn(b, [s * 12.4, deck(12.4, 42) + 1.4, 42], WORLD, 1.9, s > 0 ? rgb("#FF6A50") : rgb("#5FE0A0"), 0.8);
    }
    disc(b, 0, (x, y) => { const X = -x * 7.6, z = 30 + y * 7.6; return [X, deck(X, z) + 0.75, z]; }, unit([0, 1, 0.1])); disc(b, 0, (x, y) => [-x * 7, 33.6 + y * 7, -56.95 + 0.05 * y], [0, 0, -1]); axles(b, S);
}

/* ---------- Little Tug: round, high and heavy, with a funnel behind the seat and tires hung all round ---------- */
const T_ = { zAt: (t) => 1 + 50 * Math.sin((t - 0.5) * Math.PI), half: (z) => 25.5 * Math.pow(Math.max(0, z > 6 ? 1 - Math.pow((z - 6) / 45, 2.3) : 1 - Math.pow((6 - z) / 55, 4)), 0.5), sheer: (z) => 35.5 + 10 * Math.pow(smooth((z - 2) / 50), 1.3) + 3.4 * smooth((-z - 22) / 28), keel: (z) => 8 + 5 * smooth((z - 20) / 32) + 4 * smooth((-z - 30) / 20) };
/** Narrow between the wheels, wide above them. */
const TROWS = [[1, 0], [1.02, 0.1], [1, 0.22], [0.86, 0.33], [0.74, 0.42], [0.72, 0.68], [0.62, 0.9], [0, 1.0]];
function tug(b) {
    const S = SPEC.tug, H = T_, { zAt, half, sheer } = H, skin = rowed(H, TROWS), Z0 = 12, Z1 = -33, top = (x, z) => sheer(z) - 3 + 1.4 * Math.max(0, 1 - (x / Math.max(half(z), 1)) ** 2);
    hull(b, zAt, skin, [[0, 1, 1, LINE, 1], [1, 3, 3, HULL, 1], [3, 5, 2, HULL, 0.9], [5, 7, 3, HULL, 0.36]], 26, null);
    for (const t of [0, 1]) b.put("varnish", 0, 0, tube((q) => { const p = skin(t, mixN(0, 6.6, q), 1); return [0, p[1], p[2] + (t ? 0.4 : -0.4)]; }, [1.5, 1.1], mul(VARN, 0.95), { nu: 6, nv: 9, hint: [1, 0, 0], caps: false }));
    // inside the bulwark, the two decks, the cockpit's walls between them
    for (const s of [1, -1]) b.put("enamel", 0, 0, surf(1, 24, (u, v) => { const z = zAt(mixN(0.02, 0.98, v)), w = half(z) * 0.94; return [s * w, sheer(z) - 4.6 * u, z]; }, mul(IVORY, 0.9), { round: false, flip: s < 0 }));
    const zf = (v) => mixN(Z0, 50.6, 1 - Math.pow(1 - v, 1.5)), zb = (v) => mixN(Z1, -48.8, 1 - Math.pow(1 - v, 1.5)); planks(b, (f, v, up) => { const z = zf(v), w = half(z) * 0.955; return [f * w, top(f * w, z) + up, z]; }, [-1, -0.72, -0.44, -0.16, 0.16, 0.44, 0.72, 1], 7, { mid: -1 }); planks(b, (f, v, up) => { const z = zb(v), w = half(z) * 0.955; return [-f * w, top(f * w, z) + up, z]; }, [-1, -0.6, -0.2, 0.2, 0.6, 1], 5, { mid: -1 });
    for (const s of [1, -1]) b.put("varnish", 0, 0, surf(2, 5, (u, v) => { const z = mixN(Z1, Z0, v); return [s * mixN(19.5, 16, u), mixN(sheer(z) - 1.6, 16, u), z]; }, mul(MAHOG, 0.8), { round: false, flip: s < 0 }), surf(1, 5, (u, v) => { const z = mixN(Z1, Z0, v); return [s * mixN(24.4, 19.5, u), sheer(z) - 1.6, z]; }, VARN, { round: false, flip: s > 0 }));
    { const f = flat(); f.quad([-19, 16, Z0], [19, 16, Z0], [19, 33.4, Z0], [-19, 33.4, Z0], mul(MAHOG, 0.8), { out: [0, 0, -1], grain: "u" }).quad([-19, 16, Z1], [19, 16, Z1], [19, 34.6, Z1], [-19, 34.6, Z1], mul(MAHOG, 0.6), { out: [0, 0, 1], grain: "u" }).quad([-16, 15.6, Z1], [16, 15.6, Z1], [16, 15.6, 24], [-16, 15.6, 24], mul(DARK, 0.7), { out: [0, 1, 0] }); b.put("varnish", 0, 0, f); }
    // the rail on top, a rope beard on the bow, tires hung along the sides and on the stern
    b.put("varnish", 0, 0, tube((t) => { const a = t * 2 - 1, z = zAt(1 - Math.abs(a)), s = a < 0 ? 1 : -1; return [s * half(z) * 1.0, sheer(z) + 0.5, z]; }, [1.9, 1.3], VARN, { nu: 6, nv: 40, hint: [0, 1, 0], caps: false }));
    b.put("rope", 0, 0, tube((t) => { const a = (t - 0.5) * 2, z = zAt(1 - 0.2 * Math.abs(a)), s = a < 0 ? 1 : -1, w = half(z); return [s * (w + 1.2) * (Math.abs(a) < 1e-6 ? 0 : 1), sheer(z) - 10.5 - 2 * Math.abs(a), z + 1.6 * (1 - Math.min(1, Math.abs(a) * 3))]; }, (t) => 4.6 - 1.6 * Math.abs(t * 2 - 1), mul(ROPE, 1.02), { nu: 9, nv: 16, hint: [0, 1, 0] }));
    const hung = (x, y, z, F, r = 7) => { b.put("rubber", 0, 0, ring([x, y, z], F, r - 2.5, 2.5, (u, v) => mul(RUBBER, 1.15), { nu: 7, nv: 14 })); };
    for (const s of [1, -1]) for (const z of [-9, 9.5]) { hung(s * 27.4, 25.4, z, turned(WORLD, [0, 0, s * -78]), 7.4); b.put("rope", 0, 0, tube([[s * 26.6, 31, z], [s * 26.4, 36.6, z]], 0.9, mul(ROPE, 0.95), { nu: 5, nv: 1, caps: false })); }
    for (const s of [1, -1]) { const F = turned(WORLD, [0, s * 24, 0]); hung(s * 17.5, 25.6, -49.4, [F[0], mul(F[2], -1), F[1]], 7); b.put("rope", 0, 0, tube([[s * 17.2, 31, -50.4], [s * 16, 37.4, -47.6]], 0.9, mul(ROPE, 0.95), { nu: 5, nv: 1, caps: false })); }
    // the funnel: a band of the line color, a black lip, a brass whistle, and what comes out of it
    { const F = turned(WORLD, [-9, 0, 0]), o = [0, 33, -45], R = 9.4, at0 = (y) => at(o, F, 0, y, 0), fun = (y0, y1, r0, r1, kind, slot, c) => b.put(kind, 0, slot, lathe(at0(y0), [[r0, 0], [r1, y1 - y0]], c, { nu: 18, F, rx: 0.94 }));
      fun(0, 17, R * 1.04, R, "enamel", HULL, ONE); fun(17, 25, R * 1.02, R, "enamel", LINE, ONE); fun(25, 30, R, R * 0.97, "enamel", HULL, ONE); b.put("enamel", 0, 0, lathe(at0(30), [[R * 0.97, 0], [R * 1.12, 0.6], [R * 1.12, 3.6], [R * 0.9, 4], [R * 0.86, -3]], mul(DARK, 0.7), { nu: 18, F, rx: 0.94 }), lathe(at0(28), [[R * 0.88, 0], [0, 0.2]], mul(DARK, 0.15), { nu: 12, F, rx: 0.94 }));
      b.put("brass", 0, 0, lathe(at0(0.4), [[R * 1.3, 0], [R * 1.28, 1.5], [R * 1.04, 1.9]], BRASS, { nu: 18, F, rx: 0.94 }), tube([at(o, F, 5.6, 3, 8), at(o, F, 5.6, 20, 9.4), at(o, F, 5.6, 27, 9.6)], 0.9, BRASS, { nu: 5, nv: 4 }), lathe(at(o, F, 5.6, 26, 9.6), [[1.6, 0], [1.9, 1], [1.9, 5], [1, 5.8], [0, 6]], BRASS, { nu: 8, F }));
      for (const [a, r] of [[Math.PI, 6.9], [Math.PI / 2 - 0.06, 5.6], [-Math.PI / 2 + 0.06, 5.6]]) disc(b, 0, (x, y) => { const q = a - (x * r) / (R + 0.3), l = R * (1.04 - 0.0024 * (9.2 + y * r)) + 0.35; return at(o, F, l * 0.94 * Math.sin(q), 9.2 + y * r, l * Math.cos(q)); }, [Math.sin(a), 0, Math.cos(a)]);
      const [px, py, pz] = S.puff; for (const [j, r] of [[J.puff1, 7], [J.puff2, 7]]) for (const [x, y, z, q] of [[0, 0, 0, 1], [0.8, -0.2, 0.3, 0.72], [-0.7, 0.2, -0.4, 0.78], [0.1, 0.6, 0.5, 0.7]]) b.put("satin", j, 0, ell([px + x * r, py + y * r, pz + z * r], [r * q, r * q, r * q], rgb("#F4F1EA"), { nu: 9, nv: 7 })); }
    // the seat, a grab rail, the wheel on its box
    seat(b, [0, 36.5, -26], 16, 15, -8); helm(b, S, "ship", 9.4); b.put("varnish", 0, 0, ell([0, 32, 15.5], [15.5, 5.6, 5], MAHOG, { nu: 12, nv: 6, e: 0.4 })); b.put("brass", 0, 0, ring([0, 37.2, 17.5], turned(WORLD, [-42, 0, 0]), 3.6, 0.8, BRASS, { nu: 5, nv: 14 })); b.put("satin", 0, 0, ell([0, 37, 17.4], [3.4, 1.4, 3.4], IVORY, { nu: 10, nv: 5, F: turned(WORLD, [-42, 0, 0]) }));
    // portholes, bollards, lamps, the pipes under the stern
    for (const s of [1, -1]) {
        for (const z of [22, 33]) { const p = skin(0.5 + Math.asin((z - 1) / 50) / Math.PI, 1.9, s), F = turned(WORLD, [0, 0, s * -90]); const o = unit([s, 0, z > 28 ? 0.55 : 0.2]), K = G.frameOf(o, [0, 1, 0]); b.put("brass", 0, 0, ring([p[0] + o[0] * 0.3, p[1], p[2] + o[2] * 0.3], K, 3, 0.8, BRASS, { nu: 5, nv: 14 })); b.put("enamel", 0, 0, ell([p[0], p[1], p[2]], [3, 0.6, 3], rgb("#1B3550"), { nu: 10, nv: 4, F: K })); void F; }
        b.put("brass", 0, 0, lathe([s * 9, top(9, 36), 36], [[2.6, 0], [1.7, 1], [1.7, 4.2], [2.8, 5], [2.4, 6.2], [0, 6.8]], BRASS, { nu: 8 })); lampOn(b, [s * 19.8, 42, -41], BACK, 2.7, RED); b.put("brass", 0, 0, tube([[s * 19.8, 36, -39.6], [s * 19.8, 41, -39.6]], 0.9, BRASS, { nu: 4, nv: 1, caps: false }));
        b.put("brass", 0, 0, tube([[s * 10, 13, -40], [s * 10, 13, -56]], 2.4, BRASS, { nu: 8, nv: 1, caps: false })); b.put("satin", 0, 0, lathe([s * 10, 13, -56], [[2.4, 0], [0, 0.1]], mul(DARK, 0.25), { nu: 8, F: BACK })); lampOn(b, [s * 13.4, 46.6, 41], turned(WORLD, [80, s * 8, 0]), 3.1, LAMP);
    }
    disc(b, 0, (x, y) => { const X = -x * 7.4, z = 30 + y * 7.4; return [X, top(X, z) + 0.7, z]; }, unit([0, 1, 0.1])); axles(b, S);
}

/* ---------- Dune Hopper: a light beach buggy: tubes, springs, a wicker seat, a hoop over the driver ---------- */
function hopper(b) {
    const S = SPEC.hopper, bar = (pts, r = 1.75, j = 0, nv = 10) => b.put("enamel", j, LINE, tube(pts, r, ONE, { nu: 7, nv, hint: [0, 0.3, 1] }));
    // the nose: a short scoop with a rolled edge, and the floor
    const nose = (u, v, k = 1) => { const z = mixN(8, 53, v), e = 0.62, a = TAU * (u - 0.5), w = mixN(17, 11.5, smooth(v)) * Math.pow(1 - Math.pow(v, 5), 0.5) * k, y1 = mixN(33.5, 18, Math.pow(v, 1.25)), y0 = mixN(10, 12.5, v), h = ((y1 - y0) / 2) * Math.pow(1 - Math.pow(v, 7), 0.5) * k; return [w * spow(Math.sin(a), e), (y0 + y1) / 2 + h * spow(Math.cos(a), e), z]; };
    b.put("enamel", 0, HULL, surf(20, 12, (u, v) => nose(u, v), (u) => g1(Math.cos(TAU * (u - 0.5)) < -0.4 ? 0.5 : 1), { flip: false })); b.put("enamel", 0, LINE, surf(3, 11, (u, v) => { const s = (u - 0.5) * 0.1, p = nose(0.5 + s, v * 0.97, 1); return [p[0], p[1] + 0.35, p[2]]; }, ONE, { round: false, flip: true })); b.put("hide", 0, SEAT, tube((t) => nose((t + 0.5) % 1, 0, 1.0), 1.5, W1, { nu: 6, nv: 24, loop: true, hint: [0, 0, 1] })); { const f = flat(); f.beam([0, 10.5, -14], WORLD, [15, 1.2, 25], mul(DARK, 1.1), 0.4); f.quad([-15, 11, 8.6], [15, 11, 8.6], [14, 31, 8.6], [-14, 31, 8.6], mul(DARK, 0.7), { out: [0, 0, -1] }); b.put("satin", 0, 0, f); }
    // the frame: side rails, a hoop over the head with two lamps on it, stays to the back
    for (const s of [1, -1]) { bar([[s * 13, 16, 40], [s * 18.6, 14, 12], [s * 19.4, 13, -18], [s * 19, 18, -36]], 1.9); bar([[s * 18.8, 14, -8], [s * 20, 26, -20], [s * 21.4, 38, -38]], 1.5, 0, 6); bar([[s * 20.5, 80, -47.6], [s * 17, 50, -53], [s * 13, 25, -55]], 1.5, 0, 7); }
    bar([[21, 14, -36], [23.6, 40, -40], [25.4, 66, -44], [22.5, 88, -47.4], [12, 97, -48.8], [0, 98.6, -49], [-12, 97, -48.8], [-22.5, 88, -47.4], [-25.4, 66, -44], [-23.6, 40, -40], [-21, 14, -36]], 2.2, 0, 34); bar([[23.4, 44, -40.6], [-23.4, 44, -40.6]], 1.5, 0, 1); bar([[20.6, 90, -47.6], [-20.6, 90, -47.6]], 1.2, 0, 1);
    for (const s of [1, -1]) { lampOn(b, [s * 9, 103.4, -47.4], turned(WORLD, [84, s * 4, 0]), 4.2, LAMP); b.put("iron", 0, 0, tube([[s * 9, 98, -48.6], [s * 9, 102, -48.6]], 1.1, IRON, { nu: 5, nv: 1, caps: false })); lampOn(b, [s * 9.6, 30, 38], turned(WORLD, [84, s * 6, 0]), 4.6, LAMP); b.put("iron", 0, 0, tube([[s * 9.6, 22, 37], [s * 9.6, 28, 37]], 1.2, IRON, { nu: 5, nv: 1, caps: false })); }
    // the wicker seat: a woven bucket with a canvas pad in it
    { const F = turned(WORLD, [-10, 0, 0]), o = [0, 33, -30], tub = (r, k) => (u, v) => { const a = (u - 0.5) * Math.PI * 1.06, y = mixN(-17, 15.5 + 3 * Math.cos(a) ** 2, v), w = r * (1 + 0.1 * v); return at(o, F, w * Math.sin(a) * k, y, -w * 0.72 * Math.cos(a) * k + 9); }; b.put("cane", 0, 0, surf(16, 8, tub(16.4, 1), (u, v) => mul(CANE, 0.75 + 0.35 * v), { round: false, flip: true }), surf(16, 6, tub(16.4, 0.93), mul(CANE, 0.75), { round: false, flip: false })); b.put("cane", 0, 0, tube((t) => tub(16.4, 0.97)(t, 1), 1.9, mul(CANE, 1.12), { nu: 6, nv: 18, hint: [0, 1, 0] })); for (const x of [-6, 6]) b.put("cloth", 0, SEAT, ell(at(o, F, x, -1, -1.4), [6.2, 13.5, 2.4], W1, { nu: 8, nv: 7, e: 0.75, F })); b.put("cloth", 0, SEAT, ell([0, 12.8, -12], [13.6, 3.8, 13], W1, { nu: 10, nv: 5, e: 0.5 })); }
    // the engine in the open: two finned barrels, a brass trumpet, pipes that turn up at the back
    b.put("iron", 0, 0, ell([0, 20, -45], [8, 7.4, 8], mul(IRON, 1.1), { nu: 12, nv: 7, e: 0.6 })); for (const s of [1, -1]) { const R = []; for (let i = 0; i <= 8; i++) R.push([i % 2 ? 6.2 : 4.6, i * 1.1]); b.put("iron", 0, 0, lathe([s * 6, 22, -45], R, (u, v) => mul(rgb("#A9B0BA"), Math.round(v * 8) % 2 ? 1 : 0.4), { nu: 10, F: side(s) })); b.put("brass", 0, 0, tube([[s * 12, 20, -45], [s * 15, 14.6, -47.6], [s * 14, 14, -54], [s * 13, 16, -61]], 2.3, BRASS, { nu: 8, nv: 12, caps: false }), lathe([s * 13, 15.8, -60.4], [[2.3, 0], [3.3, 1.8], [2.4, 1.9]], BRASS, { nu: 9, F: BACK })); b.put("satin", 0, 0, lathe([s * 13, 15.9, -61.6], [[2.5, 0], [0, 0.1]], mul(DARK, 0.25), { nu: 8, F: BACK })); }
    b.put("brass", 0, 0, lathe([0, 27, -45], [[3.4, 0], [2.6, 3], [2.8, 6], [5.4, 10], [5, 10.2], [2.2, 6], [0, 5]], BRASS, { nu: 12 }));
    // springs you can see, and the arms they stand on
    for (const s of [1, -1]) for (const [w, h, y, x0] of [[S.front, s > 0 ? J.HFL : J.HFR, 31, 13], [S.rear, s > 0 ? J.HBL : J.HBR, 41, 19]]) { const a = [s * (w[0] - 9.5), w[2] + 1, w[1] + (w === S.rear ? 2 : 0)], c = [s * (x0 - (w === S.front ? 2 : 0)), y, w[1] + (w === S.rear ? -4 : -3)], along = G.sub(c, a), L2 = G.dot(along, along), f = (p) => [0, h, clamp(1 - G.dot(G.sub(p, a), along) / L2, 0, 1)]; b.put("satin", f, 0, coil(a, c, 3.3, 9, GOLD)); b.put("iron", f, 0, tube([a, c], 1.4, rgb("#C9D1DA"), { nu: 5, nv: 1 })); }
    for (const s of [1, -1]) b.put("iron", (p) => [0, s > 0 ? J.HFL : J.HFR, clamp((Math.abs(p[0]) - 9) / 16, 0, 1)], 0, tube([[s * 9, 14, 24], [s * 25, 11.5, 35]], 1.4, IRON, { nu: 5, nv: 1, caps: false }));
    // number boards on its sides, its back and its nose; the bumpers
    for (const s of [1, -1]) { b.put("enamel", 0, HULL, lathe([s * 20.4, 21.6, -1], [[0, -0.8], [8.6, -0.8], [9.2, 0], [8.6, 0.8], [0, 0.8]], ONE, { nu: 16, F: side(s) })); disc(b, 0, (x, y) => [s * 21.5, 21.6 + y * 7.4, -1 - s * x * 7.4], [s, 0, 0]); }
    b.put("enamel", 0, HULL, lathe([0, 52.5, -43.6], [[0, -0.9], [9.6, -0.9], [10.3, 0], [9.6, 0.9], [0, 0.9]], ONE, { nu: 18, F: BACK })); disc(b, 0, (x, y) => [-x * 8.4, 52.5 + y * 8.4, -44.9], [0, 0, -1]); disc(b, 0, (x, y) => { const v = 0.42 + y * 0.17, p = nose(0.5, v); return [-x * 7.4, p[1] + 0.9 - 0.9 * x * x, p[2]]; }, unit([0, 1, 0.35]));
    b.put("enamel", 0, LINE, tube([[17, 12, 47], [11, 11.6, 56], [0, 11.4, 57.4], [-11, 11.6, 56], [-17, 12, 47]], 1.8, ONE, { nu: 7, nv: 10, hint: [0, 1, 0] })); for (const s of [1, -1]) { bar([[s * 15, 12, 42], [s * 16, 12, 49]], 1.4, 0, 1); lampOn(b, [s * 16.4, 30, -54.6], BACK, 2.7, RED); }
    // a striped beach roll tied under the hoop
    { const j = 0, N = 6; for (let i = 0; i < N; i++) { const x0 = mixN(-18, 18, i / N), x1 = mixN(-18, 18, (i + 1) / N); b.put("cloth", j, i % 2 ? 0 : HULL, lathe([x0, 36.5, -45.6], [[5, 0], [5, x1 - x0]], i % 2 ? IVORY : W1, { nu: 10, F: side(1) })); } for (const s of [1, -1]) { b.put("cloth", j, HULL, lathe([s * 18, 36.5, -45.6], [[5, 0], [4.2, 0.7], [0, 0.4]], g1(0.75), { nu: 10, F: side(s) })); b.put("rope", j, 0, ring([s * 11, 36.8, -45.6], side(1), 5.3, 0.8, ROPE, { nu: 5, nv: 12 })); } }
    helm(b, S, "sport", 8.6); axles(b, S);
}

/* ---------- Pine Wagon: a little woody: painted fenders, plank sides in an ash frame, a log tied across the back ---------- */
function guard(b, [x, z, r, w], s, a0, a1, slot, k = 1) {   // a rounded fender over a wheel
    const R = r + 4.4, W2 = w / 2 + 2.4, P = (u, v, q) => { const a = mixN(a0, a1, v) * D2R, c = (u - 0.5) * 2, rr = (R - 3.4 * Math.pow(Math.abs(c), 3)) * q, z1 = z + rr * Math.cos(a), y = r + 1.6 + rr * Math.sin(a) * (0.98); return [s * x + W2 * c, y, z1]; };
    b.put("enamel", 0, slot, surf(7, 12, (u, v) => P(u, v, 1), g1(k), { round: false, flip: false })); b.put("satin", 0, 0, surf(3, 10, (u, v) => P(u, v, 0.93), mul(DARK, 0.6), { round: false, flip: true })); b.put("enamel", 0, slot, tube((t) => P(1, t, 0.985), 0.9, g1(k * 0.96), { nu: 5, nv: 12, hint: [1, 0, 0] }), tube((t) => P(0, t, 0.985), 0.9, g1(k * 0.96), { nu: 5, nv: 12, hint: [1, 0, 0] }));
}
function woody(b) {
    const S = SPEC.woody, HF = 50, HB = 9, hood = (u, v, k = 1) => { const z = mixN(HB, HF, v), a = mixN(-0.62, 0.62, u) * Math.PI, w = mixN(18.6, 14.6, smooth(v)) * k, y1 = 36.4 - 5 * Math.pow(v, 2) - 2.2 * Math.pow(v, 9), y0 = 12; return [w * spow(Math.sin(a), 0.5), (y0 + y1) / 2 + ((y1 - y0) / 2) * spow(Math.cos(a), 0.52), z]; };
    // the hood with its seam, the grille and the round lamps
    b.put("enamel", 0, HULL, surf(18, 10, (u, v) => hood(u, v), ONE, { round: false, flip: true })); b.put("enamel", 0, LINE, surf(2, 9, (u, v) => { const p = hood(0.5 + (u - 0.5) * 0.045, v); return [p[0], p[1] + 0.3, p[2]]; }, ONE, { round: false, flip: true })); { const e = []; for (let i = 0; i <= 18; i++) e.push(hood(i / 18, 1)); b.put("brass", 0, 0, tube((t) => { const q = t * 18, i = Math.min(17, Math.floor(q)); return lerp(e[i], e[i + 1], q - i); }, 1.3, BRASS, { nu: 5, nv: 20, hint: [0, 0, 1] })); const f = flat(); f.quad([-13.4, 12, HF - 0.6], [13.4, 12, HF - 0.6], [12, 28.5, HF - 0.6], [-12, 28.5, HF - 0.6], mul(DARK, 0.5), { out: [0, 0, 1] }); b.put("satin", 0, 0, f); for (let i = -4; i <= 4; i++) { const h = 27.6 - 0.11 * i * i; b.put("brass", 0, 0, tube([[i * 2.7, 12.6, HF + 0.2], [i * 2.7, h, HF + 0.2]], 0.72, BRASS, { nu: 5, nv: 1, caps: false })); } }
    for (const s of [1, -1]) { lampOn(b, [s * 18.6, 29.6, 47], turned(WORLD, [88, s * 5, 0]), 4.7, LAMP); b.put("iron", 0, 0, tube([[s * 14, 26, 44], [s * 18.6, 27, 44]], 1.4, IRON, { nu: 5, nv: 1, caps: false })); guard(b, S.front, s, 8, 186, HULL); guard(b, S.rear, s, -4, 184, HULL); }
    // running boards, the floor
    { const f = flat(); for (const s of [1, -1]) f.beam([s * 26, 9.6, 0.6], WORLD, [6.4, 1.2, 17], mul(MAHOG, 0.9), 0.5); f.beam([0, 10.4, -20], WORLD, [18, 1.4, 34], mul(DARK, 0.8), 0.4); b.put("varnish", 0, 0, f); for (const s of [1, -1]) b.put("brass", 0, 0, tube([[s * 32.4, 9.8, 17], [s * 32.4, 9.8, -16]], 0.8, BRASS, { nu: 4, nv: 1 })); }
    // plank sides and tailgate: dark panels in a pale ash frame, everything varnished
    { const pan = flat(), fr = flat(), X = 19, y0 = 12, y1 = 35, z1 = 9, z0 = -52; const wall = (P, L, cuts, out) => { for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], c = cuts[i + 1], n = 3; for (let k = 0; k < n; k++) { const u0 = mixN(a, c, k / n), u1 = mixN(a, c, (k + 1) / n) - 0.25; pan.quad(P(u0, y0, 0), P(u1, y0, 0), P(u1, y1, 0), P(u0, y1, 0), mul(MAHOG, 0.92 + 0.16 * ((k * 7 + i * 5) % 3)), { out, grain: "v" }); } } void L; };
      for (const s of [1, -1]) { wall((u, y, d) => [s * (X + d), y, u], 0, [z0, -33, -12, z1], [s, 0, 0]); for (const y of [y0 + 1.6, y1 - 1.2]) fr.beam([s * (X + 0.5), y, (z0 + z1) / 2], WORLD, [1.7, 2, (z1 - z0) / 2 + 0.6], ASH, 0.6); for (const z of [z0 + 1.2, -33, -12, z1 - 1.4]) fr.beam([s * (X + 0.5), (y0 + y1) / 2, z], WORLD, [1.8, (y1 - y0) / 2, 1.9], mul(ASH, 0.96), 0.6); pan.quad([s * (X - 1.4), y0, z0], [s * (X - 1.4), y0, z1], [s * (X - 1.4), y1, z1], [s * (X - 1.4), y1, z0], mul(MAHOG, 0.6), { out: [-s, 0, 0] }); }
      wall((u, y, d) => [u, y, z0 - d], 0, [-X, -6.4, 6.4, X], [0, 0, -1]); for (const y of [y0 + 1.6, y1 - 1.2]) fr.beam([0, y, z0 - 0.5], WORLD, [X + 1.6, 2, 1.7], ASH, 0.6); for (const x of [-X, X]) fr.beam([x, (y0 + y1) / 2, z0 - 0.4], WORLD, [2.1, (y1 - y0) / 2, 1.9], mul(ASH, 0.96), 0.6);
      // the bed the log lies on, behind the seat
      for (let i = 0; i < 4; i++) fr.beam([0, y1 - 1, mixN(z0 + 2, -38, i / 3)], WORLD, [X, 0.9, 2.2], mul(ASH, 0.86 + 0.05 * i), 0.3); fr.beam([0, y1 - 7, -35.4], WORLD, [X, 7.4, 1], mul(MAHOG, 0.8), 0.3); b.put("varnish", 0, 0, pan, fr); }
    // the log: bark, its two pale ends, the stump of a branch, two turns of rope over it down to brass cleats
    { const o = [0, 43.4, -46.4], R = 9.2, L = 31, j = J.sway, bump = (a, x) => 1 + 0.05 * Math.sin(a * 5 + x * 0.12) + 0.03 * Math.sin(a * 3 - x * 0.2 + 1); b.put("bark", j, 0, surf(14, 9, (u, v) => { const x = mixN(-L, L, v), a = TAU * u, r = R * bump(a, x); return [x, o[1] + r * Math.cos(a), o[2] + r * Math.sin(a)]; }, (u, v) => mul(BARK, 0.8 + 0.35 * Math.abs(Math.sin(u * 17 + v * 5))), { flip: null })); for (const s of [1, -1]) { disc(b, j, (x, y) => { const l = Math.hypot(x, y), a = Math.atan2(x * -s, y), r = R * 0.985 * bump(a, s * L); return [s * (L + 0.2 + 0.5 * (1 - l)), o[1] + r * y, o[2] - s * r * x]; }, [s, 0, 0], 12); b.put("rope", j, 0, ring([s * 13, o[1], o[2]], side(1), R + 0.9, 1.15, mul(ROPE, 1.05), { nu: 6, nv: 16 }), ring([s * 15.6, o[1], o[2]], side(1), R + 0.8, 1.05, mul(ROPE, 0.95), { nu: 6, nv: 16 })); b.put("rope", 0, 0, tube([[s * 14.2, 40, -54.6], [s * 14.2, 33, -55.4], [s * 14.2, 28.6, -54.8]], 1.05, mul(ROPE, 1.05), { nu: 6, nv: 4 })); b.put("brass", 0, 0, tube([[s * 14.2 - 3, 28, -55.4], [s * 14.2 + 3, 28, -55.4]], 1, BRASS, { nu: 6, nv: 2 }), tube([[s * 14.2, 28, -53.6], [s * 14.2, 28, -55.4]], 1, BRASS, { nu: 5, nv: 1 })); } b.put("bark", j, 0, tube([[4, o[1] + 7, o[2]], [6, o[1] + 12.4, o[2] - 1.4]], (t) => 2.7 - 0.5 * t, BARK, { nu: 8, nv: 2 })); b.put("wood", j, 0, ell([6.1, o[1] + 12.9, o[2] - 1.5], [2.1, 0.5, 2.1], PINE, { nu: 8, nv: 4, F: turned(WORLD, [-10, 0, -20]) })); }
    // the dash, the bench, the wheel; a canvas roll round the cockpit's front edge
    { const f = flat(); f.quad([-17, 16, HB - 0.4], [17, 16, HB - 0.4], [17, 35, HB - 0.4], [-17, 35, HB - 0.4], mul(ASH, 0.9), { out: [0, 0, -1], grain: "u" }); b.put("varnish", 0, 0, f); for (const x of [-9, 9]) { b.put("brass", 0, 0, ring([x, 31, HB - 1], turned(WORLD, [-90, 0, 0]), 3, 0.7, BRASS, { nu: 5, nv: 12 })); b.put("satin", 0, 0, ell([x, 31, HB - 0.8], [2.9, 2.9, 0.4], IVORY, { nu: 10, nv: 5 })); } b.put("hide", 0, SEAT, tube((t) => { const p = hood(mixN(0.12, 0.88, t), 0); return [p[0], p[1] + 0.8, p[2] - 0.2]; }, 1.7, W1, { nu: 6, nv: 16, hint: [0, 0, 1] })); }
    seat(b, [0, 34.5, -30], 17, 15.6, -7, "hide", SEAT, 0); b.put("varnish", 0, 0, ell([0, 34, -32.2], [17.6, 16, 2.6], MAHOG, { nu: 14, nv: 8, e: 0.4, F: turned(WORLD, [-7, 0, 0]) })); helm(b, S, "wood", 9);
    // bumpers, tail lamps on the fenders, the pipes, the numbers
    for (const z of [55.6, -57.4]) { const s = Math.sign(z); b.put("brass", 0, 0, tube([[24, 12, z - s * 7], [19, 12, z - s * 0.8], [0, 12, z], [-19, 12, z - s * 0.8], [-24, 12, z - s * 7]], [1.2, 2.3], BRASS, { nu: 7, nv: 12, hint: [0, 0, 1] })); for (const x of [-11, 11]) b.put("iron", 0, 0, tube([[x, 12, z - s * 6], [x, 12, z]], 1.4, IRON, { nu: 5, nv: 1, caps: false })); }
    for (const s of [1, -1]) { lampOn(b, [s * 27.2, 24, -48.6], BACK, 2.9, RED); b.put("iron", 0, 0, tube([[s * 13, 9.5, -40], [s * 13, 9.5, -60]], 2, rgb("#8E949E"), { nu: 7, nv: 1, caps: false })); b.put("satin", 0, 0, lathe([s * 13, 9.5, -60], [[2, 0], [0, 0.1]], mul(DARK, 0.25), { nu: 8, F: BACK })); disc(b, 0, (x, y) => [s * (X_ + 1.1), 24 + y * 7.4, -1.6 - s * x * 7.4], [s, 0, 0]); }
    disc(b, 0, (x, y) => { const p = hood(0.5, 0.45 + y * 0.17); return [-x * 7, p[1] + 0.5 - 0.5 * x * x, p[2]]; }, unit([0, 1, 0.12])); disc(b, 0, (x, y) => [-x * 7.8, 23.2 + y * 7.8, -53.2], [0, 0, -1]); axles(b, S);
}
const X_ = 19;
const MAKE = { launch, tug, hopper, woody };
export function body(id) { const b = bag(); (MAKE[id] || launch)(b); return b; }

/* ---------- wheels ---------- */
export function wheels(id, kind) {
    const b = bag(), S = SPEC[id] || SPEC.launch, knob = id === "hopper";
    for (const [w4, js] of [[S.rear, [J.BL, J.BR]], [S.front, [J.FL, J.FR]]]) [1, -1].forEach((s, i) => {
        const [x, z, r, w0] = w4, j = js[i], F = side(s), o = [s * x, r, z], mud = kind === "mud", w = kind === "spoke" ? w0 * 0.72 : mud ? w0 * 1.14 : w0, h = w / 2, N = mud ? 8 : knob ? 9 : 12, ri = r * (kind === "spoke" ? 0.76 : 0.6), T = (rows, c, o2 = {}) => b.put("rubber", j, 0, lathe(o, rows, c, { nu: N * 2, F, ...o2 }));
        // the tire: a round shoulder, blocks of tread, a groove round its middle
        T([[ri, -h * 0.86], [r * 0.86, -h], [r * 0.965, -h * 0.72], [r, -h * 0.36], [r * 0.985, -h * 0.06], [r * 0.985, h * 0.06], [r, h * 0.36], [r * 0.965, h * 0.72], [r * 0.86, h], [ri, h * 0.86]], (u, v) => { const k = Math.round(u * N * 2) % 2, e = Math.abs(v - 0.5); return mul(RUBBER, e < 0.08 ? 0.45 : e < 0.3 ? (k ? 1.35 : 0.6) : 1.05); }, { wav: (a, v) => (Math.abs(v - 0.5) < (mud ? 0.42 : 0.36) ? 1 - (mud ? 0.13 : knob ? 0.065 : 0.03) * (Math.round((a / TAU + 0.5) * N * 2) % 2) : 1) });
        if (kind === "white") b.put("satin", j, 0, lathe(o, [[r * 0.63, h * 0.95], [r * 0.7, h * 1.04], [r * 0.84, h * 1.02]].reverse(), WHITE, { nu: 20, F }));
        if (kind === "spoke") {
            b.put("varnish", j, 0, lathe(o, [[ri, -h * 0.86], [ri * 0.9, -h * 0.7], [ri * 0.9, h * 0.7], [ri, h * 0.86]].reverse(), VARN, { nu: 20, F })); for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8, d = [0, Math.cos(a), Math.sin(a)]; b.put("varnish", j, 0, tube([[o[0], o[1] + d[1] * r * 0.16, o[2] + d[2] * r * 0.16], [o[0], o[1] + d[1] * ri * 0.93, o[2] + d[2] * ri * 0.93]], (t) => 1.15 - 0.35 * t, mul(VARN, 1.1), { nu: 5, nv: 1, caps: false })); }
            b.put("brass", j, 0, lathe(o, [[r * 0.2, -h * 0.8], [r * 0.24, 0], [r * 0.22, h * 0.7], [r * 0.12, h * 1.05], [0, h * 1.12]], BRASS, { nu: 12, F }));
        } else {
            const dome = kind === "white", sl = dome ? 0 : 5; b.put(dome ? "brass" : "enamel", j, dome ? 0 : LINE, lathe(o, dome ? [[r * 0.62, h * 0.82], [r * 0.58, h * 0.7], [r * 0.5, h * 0.62], [r * 0.42, h * 0.92], [r * 0.2, h * 1.12], [0, h * 1.18]] : [[r * 0.62, h * 0.84], [r * 0.56, h * 0.6], [r * 0.34, h * 0.5], [r * 0.24, h * 0.72], [r * 0.22, h * 0.8]], dome ? BRASS : ONE, { nu: 18, F })); b.put("satin", j, 0, lathe(o, [[0, -h * 0.7], [ri, -h * 0.86]], mul(DARK, 0.6), { nu: 10, F }));
            for (let k = 0; k < sl; k++) { const a = (k * TAU) / sl, R = r * 0.45, y = h * 0.6, c = [o[0] + s * y, o[1] + R * Math.cos(a), o[2] + R * Math.sin(a)]; b.put("satin", j, 0, ell(c, [0.5, r * 0.105, r * 0.105], mul(DARK, 0.4), { nu: 7, nv: 4 })); }
            if (!dome) b.put("brass", j, 0, lathe(o, [[r * 0.23, h * 0.76], [r * 0.22, h * 1], [r * 0.1, h * 1.1], [0, h * 1.12]], BRASS, { nu: 12, F })); else for (let k = 0; k < 3; k++) { const a = (k * TAU) / 3; b.put("enamel", j, HULL, ell([o[0] + s * h * 1.0, o[1] + r * 0.33 * Math.cos(a), o[2] + r * 0.33 * Math.sin(a)], [1, r * 0.09, r * 0.09], ONE, { nu: 6, nv: 4 })); }
        }
    }); return b;
}

/* ---------- engines: what stands out at the back, where the camera sees it ---------- */
export function engine(id, kind) {
    const b = bag(), S = SPEC[id] || SPEC.launch, [px, py, pz] = S.pipes[1], F = side(1);
    if (kind === "long") for (const s of [1, -1]) {   // two long trumpets, up and out
        const P = [[s * px, py, pz + 5], [s * (px + 1), py + 1, pz - 4], [s * (px + 3), py + 9, pz - 10], [s * (px + 5), py + 21, pz - 13]], end = P[3], G0 = G.frameOf(unit([s * 0.16, 0.95, -0.24]), [0, 0, 1]);
        b.put("brass", 0, 0, tube(P, 2.7, BRASS, { nu: 9, nv: 12, caps: false }), lathe(end, [[2.7, -1], [3.1, 3], [5.6, 9], [6, 9.4], [5.2, 9.2], [2.4, 3], [0, 2]], BRASS, { nu: 14, F: G0 })); b.put("enamel", 0, LINE, ring(at(end, G0, 0, 0.5, 0), G0, 3.2, 1.1, ONE, { nu: 6, nv: 14 }));
    }
    else if (kind === "spring") {   // a wound spring, and the key it was wound with
        const y = py + 8, z = pz + 3; b.put("satin", 0, 0, coil([0, y, z + 2], [0, y, z - 9], 5.2, 6, GOLD)); b.put("iron", 0, 0, tube([[0, y, z + 3], [0, y, z - 13]], 1.6, IRON, { nu: 7, nv: 2 }));
        for (const s of [1, -1]) b.put("brass", 0, 0, ring([s * 6.4, y, z - 13], BACK, 5.2, 1.5, BRASS, { nu: 7, nv: 18 })); b.put("brass", 0, 0, ell([0, y, z - 13], [2.6, 3.2, 2.2], BRASS, { nu: 10, nv: 6 }));
    }
    else if (kind === "boiler") {   // a riveted drum across the stern, with two stacks
        const y = py + 6, z = pz - 5, L = Math.max(8, px - 2.6), o = [-L, y, z]; b.put("brass", 0, 0, lathe(o, [[6.6, 0], [7, 1.2], [7, L * 2 - 1.2], [6.6, L * 2]], BRASS, { nu: 18, F })); for (const x of [0.16, 0.5, 0.84]) b.put("iron", 0, 0, ring([mixN(-L, L, x), y, z], F, 7.1, 0.7, IRON, { nu: 5, nv: 18 }));
        for (const s of [1, -1]) { b.put("enamel", 0, HULL, lathe([s * L, y, z], [[6.6, -0.2], [5.4, 1.6], [0, 2.4]], ONE, { nu: 16, F: side(s) })); b.put("iron", 0, 0, lathe([s * L * 0.55, y + 5.6, z], [[2.4, 0], [2.1, 1], [2.1, 11]], IRON, { nu: 9 })); b.put("brass", 0, 0, lathe([s * L * 0.55, y + 16, z], [[2.2, 0], [3.4, 1.4], [3.2, 2.2], [1.9, 1.6]], BRASS, { nu: 10 })); }
    }
    return b;
}

/* ---------- a flag on a whip aerial: three joints one after another, so it can stream ---------- */
export const MAST = 74, CLOTH = 11;   // how high the flag hangs above the foot of the aerial; how long each of its three parts is
export function flag(id, kind) {
    const b = bag(); if (kind === "none") return b; const S = SPEC[id] || SPEC.launch, [x, y, z] = S.mast, top = MAST + (id === "tug" || id === "woody" ? -10 : 0), sw = (p) => [0, J.mast, Math.pow(clamp((p[1] - y) / top, 0, 1), 1.6)];
    b.put("iron", sw, 0, tube([[x, y, z], [x, y + top * 0.5, z], [x, y + top + 7, z]], (t) => 0.85 - 0.4 * t, mul(IVORY, 0.9), { nu: 5, nv: 8, caps: false })); b.put("brass", J.mast, 0, ell([x, y + top + 8, z], [1.8, 1.8, 1.8], BRASS, { nu: 7, nv: 5 })); b.put("brass", 0, 0, lathe([x, y - 1, z], [[2.3, 0], [1.9, 3], [1, 4.4]], BRASS, { nu: 8 }));
    const y0 = y + top, seg = (p) => { const u = clamp((z - p[2]) / CLOTH, 0, 2.999), k = Math.floor(u), f = u - k, on = [J.f1, J.f2, J.f3]; return f > 0.6 && k < 2 ? [on[k], on[k + 1], (f - 0.6) / 0.8] : f < 0.4 && k > 0 ? [on[k], on[k - 1], (0.4 - f) / 0.8] : [on[k], on[k], 0]; }, L = CLOTH * 3;
    if (kind === "pennant") for (const e of [1, -1]) for (const [a, c, slot, col] of [[0, 0.22, LINE, 1], [0.22, 0.42, HULL, 1], [0.42, 1, LINE, 1]]) b.put("cloth", seg, slot, surf(Math.max(2, Math.round((c - a) * 9)), 2, (u, v) => { const k = mixN(a, c, u); return [x + e * 0.12, y0 + (v * 2 - 1) * 8.4 * (1 - k * 0.94), z - 0.8 - L * k]; }, g1(col), { round: false, flip: e < 0 }));
    else { b.put("brass", J.f1, 0, ring([x, y0, z - 1.2], BACK, 6.4, 0.7, BRASS, { nu: 5, nv: 14 })); for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const k = (q) => mixN(6.4, 3.4, q) * (e > 0 ? 1 : 0.95); b.put("cloth", seg, i % 2 ? 0 : HULL, surf(10, 1, (u, v) => { const q = (i + v) / 5, a = TAU * u; return [x + k(q) * Math.sin(a), y0 + k(q) * Math.cos(a), z - 1 - L * q]; }, i % 2 ? mul(IVORY, e > 0 ? 1 : 0.6) : g1(e > 0 ? 1 : 0.5), { flip: e < 0 })); } }
    return b;
}

/* ---------- a helmet: open at the face, a stripe with a thin line on each side, a small peak, and a pair of goggles if picked ---------- */
export function helmet(kind) {
    // its columns stand closer together where the brow turns down into the cheeks
    const b = bag(), L = 4.4, N = 36, H = J.man + 2, AN = [0, 13, 26, 37, 45, 51, 56, 60, 64, 68, 72, 77, 84, 95, 110, 128, 146, 163, 180], wide = (u) => { const q = (u - 0.5) * 36, a = Math.abs(q), i = Math.min(17, Math.floor(a)); return Math.sign(q) * mixN(AN[i], AN[i + 1], a - i) * D2R; }, edge = (p) => { const a = Math.abs(p) / D2R; return (61 + 63 * smooth((a - 50) / 26) - 6 * smooth((a - 120) / 50)) * D2R; }, dir = (p, t) => [Math.sin(t) * Math.sin(p), Math.cos(t), Math.sin(t) * Math.cos(p)], on = (p, t, l) => { const v = headPt(dir(p, t), l); return [v[0], v[1] + 0.4, v[2] - 0.4]; };
    { const g = surf(N, 9, (u, v) => { const p = wide(u); return on(p, edge(p) * v, L); }, ONE, { flip: null }); g.uv = new Float32Array((g.p.length / 3) * 2); for (let i = 0; i * 2 < g.uv.length; i++) { g.uv[i * 2] = g.p[i * 3] / 96; g.uv[i * 2 + 1] = g.p[i * 3 + 2] / 96; } b.put("shell", H, HULL, g); }   // its stripe is painted on by the shader, from how far off the middle a point is (js/kartCars3d.js)
    b.put("satin", H, 0, surf(N, 2, (u, v) => { const p = wide(u); return on(p, edge(p) * v * 0.985, L - 1.7); }, mul(DARK, 0.8), { flip: false })); b.put("hide", H, 0, tube((t) => { const p = wide(t % 1); return on(p, edge(p), L - 0.8); }, 1.4, mul(DARK, 1.2), { nu: 6, nv: N, loop: true, hint: [0, 1, 0] }));
    if (kind !== "goggles") { const peak = (up) => (u, v) => { const a = (u - 0.5) * 1.9, e = on(a, edge(a) - 0.06, L + 0.2), w = 8.5 * v * Math.pow(Math.cos((u - 0.5) * Math.PI), 0.5); return [e[0] * (1 + 0.02 * w), e[1] + up + 0.05 * w, e[2] + w]; }; b.put("enamel", H, HULL, surf(12, 2, peak(0.5), ONE, { round: false, flip: true }), surf(12, 2, peak(-0.4), g1(0.4), { round: false, flip: false })); }
    for (const s of [1, -1]) b.put("brass", H, 0, lathe(on(s * 82 * D2R, 88 * D2R, L - 0.2), [[2.2, 0], [2, 0.9], [0.9, 1.4], [0, 1.4]], BRASS, { nu: 9, F: side(s) })); b.put("hide", H, 0, tube((t) => { const a = (t - 0.5) * 2; return on(a * 78 * D2R, (112 + 40 * (1 - a * a)) * D2R, 1.2); }, [1.1, 0.5], mul(DARK, 0.9), { nu: 5, nv: 12, caps: false }));
    if (kind === "goggles") {   // they sit up on the brow, and come down over the eyes to drive (J.gog turns about the middle of the head)
        const j = J.gog, T = 38 * D2R, band = (p) => mixN(T, 84 * D2R, smooth(Math.abs(p) / Math.PI)); b.put("hide", (q) => [H, j, smooth((q[2] + 6) / 16)], 0, tube((t) => { const p = mixN(0.62, TAU - 0.62, t); return on(p > Math.PI ? p - TAU : p, band(p > Math.PI ? p - TAU : p), L + 0.9); }, [2.3, 0.7], mul(rgb("#4A2C1C"), 1), { nu: 6, nv: 26, hint: (t) => { const p = mixN(0.62, TAU - 0.62, t); return unit([Math.sin(p), 0.15, Math.cos(p)]); }, caps: false })); b.put("brass", H, 0, lathe(on(Math.PI, band(Math.PI), L + 1.2), [[2.4, -0.6], [2.2, 0.7], [0, 0.9]], BRASS, { nu: 4, F: BACK }));
        for (const s of [1, -1]) { const c = on(s * 0.36, T, L + 1.6), F = G.frameOf(unit([c[0] * 0.5, c[1] - 3, c[2]]), [0, 1, 0]); b.put("brass", j, 0, lathe(c, [[7, -2.6], [7.3, 0.6], [6.6, 1.6], [5.6, 1.5]], BRASS, { nu: 16, F })); { const g = lathe(c, [[6, 0.9], [4.4, 1.7], [2.3, 2.2], [0, 2.4]], ONE, { nu: 16, F }), n = F[1], up = unit(G.sub([0, 1, 0], mul(n, n[1]))); g.uv = new Float32Array((g.p.length / 3) * 2); for (let i = 0; i * 2 < g.uv.length; i++) { const d = G.sub([g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]], c); g.uv[i * 2] = (s > 0 ? 10 : 20) + 0.5 + d[0] / 13.4; g.uv[i * 2 + 1] = 0.5 + G.dot(d, up) / 13.4; } b.put("glass", j, SKIN, g); } b.put("hide", j, 0, lathe(c, [[7.4, -4], [7.6, -2.2], [6.8, -2]], rgb("#4A2C1C"), { nu: 14, F })); } b.put("hide", j, 0, tube([on(0.1, T, L + 1.6), on(-0.1, T, L + 1.6)], 1.2, rgb("#4A2C1C"), { nu: 6, nv: 2 }));
    }
    return b;
}

/* ---------- the pictures on it: numbers 1 to 12 on round plates, and the end of a log ---------- */
export function numberArt(g, W, H) {
    const w = W / 4, h = H / 4; for (let i = 0; i < 13; i++) {
        g.save(); g.translate((i % 4) * w + w / 2, Math.floor(i / 4) * h + h / 2); const r = w / 2; g.beginPath(); g.rect(-r, -r, w, h); g.clip();
        if (i < 12) { g.fillStyle = "#F6EFDC"; g.fillRect(-r, -r, w, h); g.strokeStyle = "#081B45"; g.lineWidth = r * 0.12; g.beginPath(); g.arc(0, 0, r * 0.84, 0, TAU); g.stroke(); g.fillStyle = "#081B45"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 " + r * (i > 8 ? 1.02 : 1.28) + "px " + FT; g.fillText(String(i + 1), 0, r * 0.07); }
        else { g.fillStyle = "#7A5236"; g.fillRect(-r, -r, w, h); g.fillStyle = "#E9C892"; g.beginPath(); g.arc(0, 0, r * 0.86, 0, TAU); g.fill(); g.strokeStyle = "rgba(150,96,48,.75)"; for (let k = 1; k < 8; k++) { g.lineWidth = r * (0.02 + 0.012 * (k % 3)); g.beginPath(); for (let a = 0; a <= 40; a++) { const t = (a / 40) * TAU, q = r * 0.107 * k * (1 + 0.05 * Math.sin(t * 3 + k) + 0.03 * Math.sin(t * 5 - k)); g[a ? "lineTo" : "moveTo"](r * 0.05 + q * Math.cos(t), -r * 0.04 + q * Math.sin(t)); } g.stroke(); } g.lineWidth = r * 0.03; for (const a of [0.5, 2.4, 4.4]) { g.beginPath(); g.moveTo(r * 0.05, 0); g.lineTo(r * 0.7 * Math.cos(a), r * 0.7 * Math.sin(a)); g.stroke(); } }
        g.restore();
    }
}

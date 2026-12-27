/* ==========================================
   Anchor Board — the soccer stadium's island (Dec 26 2026): its ground, its paving, what stands and grows on it. Every number is js/parkMap.js's (BOWL, TURF, APRON, bowlPaved(), bowlD()), on the town's map; the
   grass and sand, the seats and the hedges are made as the arena's are (js/arenaIsle.js).
     isle(k, uv, own)     everything but the plants, into the town's kit (js/townKit.js): a small pitch let into the stone, its halfway line the way from the bridge to the stadium's goal, a training goal at each end of it;
                     the slabs round the stadium, the club's banners, lamps, seats, the big ball you can stand beside for a picture, the scarf stand; and landing(), the paved place at the park's end of the bridge
                     own: the same island dressed for another sport (js/ridgeIsle.js, Dec 27): { colors (any of SEA), ball (js/bowlHouse.js football()'s like), field(paint, x, z, hw, hl, LINE) the little field's lines, goal(k, x, z, yaw, R), landing (js/parkMap.js LANDING's like) }
     isleShore()     its ground alone, plain: for js/seaWater.js
     islePlants      [[kind, x, z, high, y, lean]], as js/townSquare.js has them
     isleSolid       what stops you: [x, z, r]
   Left open: the way from the bridge to the goal, and the ground in front of the game's sign (js/parkMap.js PLAY kick).
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, lathe, ell, tube } from "./coastSkin.js?v=10";
import { kit, into, pic, lampPost, timber, dice, WHITE, STONE, COOL, NAVY, GOLD, BRASS, CEDAR, WARM } from "./townKit.js?v=9";
import { BOWL, TURF, LANDING, APRON, PLAY, bowlPaved, bowlD, bowlAt } from "./parkMap.js?v=15";
import { paintLine, paintArc } from "./parkPlace.js?v=17";
import { slab } from "./townSquare.js?v=22";
import { land, seat, hedges } from "./arenaIsle.js?v=4";
import { football } from "./bowlHouse.js?v=2";
import { masts } from "./bowlShape.js?v=1";
const { TAU, D2R, WORLD, mixN, mul, tint, rgb, turned } = G, I = BOWL.isle, SITE = { I, isleD: bowlD }, SAND = rgb("#D3B88C"), LAWN = -1.2, LINE = mul(WHITE, 1.1);
const SEA = { NV: mul(NAVY, 0.85), GD: mul(GOLD, 0.92), SNOW: rgb("#F6F3EA"), GREENS: [rgb("#4CA94D"), rgb("#368F3E")], GR: rgb("#2FA35A"), WARMER: rgb("#E8503A") }; let { NV, GD, SNOW, GREENS, GR, WARMER } = SEA, OWN = {}; const dress = (c) => { ({ NV, GD, SNOW, GREENS, GR, WARMER } = c); }, orb = (...a) => (OWN.ball || football)(...a);
export const isleShore = () => land(true, false, SITE);

/* ---------- where things stand ---------- */
const Z = BOWL.z, SIGN = PLAY.find((p) => p.id === "kick"), FRONT = [SIGN.x + 118 * Math.sin(SIGN.yaw * D2R), SIGN.z + 118 * Math.cos(SIGN.yaw * D2R)];
/** A place round the stadium: a degrees from its front (over 0: to the south), p out from k times its oval. */
const oval = (a, k, p = 0) => [BOWL.x + (BOWL.rz * k + p) * Math.cos(a * D2R), Z + (BOWL.rx * k + p) * Math.sin(a * D2R)], rim = (a, d) => { const s = Math.sin(a), c = Math.cos(a); let lo = 0, hi = 2200; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (bowlD(I.x + s * m, I.z + c * m) < d) lo = m; else hi = m; } return [I.x + s * lo, I.z + c * lo]; };
const EAST = TURF.x + TURF.hx + TURF.edge; export const BANNERS = [["b1", -232], ["b2", 232], ["b3", -352], ["b4", 352]].map(([id, d]) => [id, EAST - 14, Z + d]); const LIGHTS = [[EAST - 6, Z - 432], [EAST - 6, Z + 432], [-3004, Z - 676], [-3004, Z + 676], [BOWL.x, Z - 944], [BOWL.x, Z + 944]];
const SEATS = [[-2830, Z - 392, 60], [-3080, Z - 868, 32 + 120], [-3080, Z + 868, 28], [-3800, Z - 940, 0], [-3800, Z + 940, 180]], BALL = [-2742, Z - 446], KIOSK = [-2520, Z - 452, 20], CONES = [[-2700, 228], [-2660, 206], [-2620, 228], [-2580, 206]], LOOSE = [[-2716, -196, 0], [-2560, -232, 1], [-2590, -214, 2], [-2540, 150, 3]];
const HEDGES = [1, -1].flatMap((s) => [[58, 74], [98, 114], [124, 140], [150, 168]].map(([a, b]) => (t) => oval(s * mixN(a, b, t), APRON, 26))).map((at) => { const p = Array.from({ length: 13 }, (_, i) => at(i / 12)); return [at, p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)]; });
const NET = { w: 62, h: 56, d: 40 };   // a training goal: half as wide, how high, how deep
export const isleSolid = [...BANNERS.map(([, x, z]) => [x, z, 13]), ...LIGHTS.map(([x, z]) => [x, z, 11]), ...SEATS.flatMap(([x, z, yaw]) => [-20, 20].map((d) => [x + d * Math.cos(yaw * D2R), z - d * Math.sin(yaw * D2R), 16])), [...BALL, 54], [...KIOSK.slice(0, 2), 46], ...masts.map(([x, z]) => [...bowlAt(x, z), 30]),
    ...[1, -1].flatMap((s) => [-46, -15, 15, 46].map((d) => [TURF.x + d, Z + s * (TURF.hz - 10 + NET.d / 2), 20])), ...HEDGES.flatMap(([at, L]) => { const n = Math.ceil(L / 34); return Array.from({ length: n + 1 }, (_, i) => [...at(i / n), 13]); })].map((q) => q.map((v) => Math.round(v * 10) / 10));

/* ---------- the paving ---------- */
const hueOf = (rnd) => (b = 1) => mul(tint(tint(STONE, WHITE, 0.34), rnd() > 0.5 ? SAND : COOL, 0.4 * rnd()), b * (0.9 + 0.2 * rnd()));
/** Slabs over a box, w by l about, every other row half a slab along; skip(x, z): not there. */
function slabs(f, x0, x1, z0, z1, w, l, hue, fine, skip = () => false, y = 0.1) { const nx = Math.max(1, Math.round((x1 - x0) / w)), nz = Math.max(1, Math.round((z1 - z0) / l)), up = { out: [0, 1, 0] }; for (let i = 0; i < nx; i++) for (let j = 0; j <= nz; j++) { const o = i % 2 ? 0 : 0.5, a = mixN(x0, x1, i / nx) + 0.5, b = mixN(x0, x1, (i + 1) / nx) - 0.5, c = Math.max(z0, mixN(z0, z1, (j - o) / nz)) + 0.5, d = Math.min(z1, mixN(z0, z1, (j + 1 - o) / nz)) - 0.5; if (d - c < 3 || skip((a + b) / 2, (c + d) / 2)) continue; const q = [[a, c], [b, c], [b, d], [a, d]]; if (fine) slab(f, q, y, hue(), 1.1); else f.quad(...q.map(([x, z]) => [x, y, z]), hue(), up); } }
function paving(k, R) {
    const f = flat(), low = flat(), paint = flat(), turf = flat(), rnd = dice(53), hue = hueOf(rnd), up = { out: [0, 1, 0] }, { x: X, hx, hz, edge } = TURF, strip = (g, r0, r1, y, c, n, skip = () => false) => { for (let i = 0; i < n; i++) { const a = (i * 360) / n, b = ((i + 1) * 360) / n, q = [oval(a, r0), oval(b, r0), oval(b, r1), oval(a, r1)]; if (!skip((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2)) g.quad(...q.map(([x, z]) => [x, y, z]), c, up); } };
    // round the stadium: three rows of big slabs, a white line and a gold one, a touchline all the way round
    const box = (x, z, p = 0) => x > X - hx - edge - p && Math.abs(z - Z) < hz + edge + p, way = (x, z, p = 0) => x > BOWL.x + BOWL.rz * 0.8 && Math.abs(z - Z) < BOWL.door.w + 46 + p, n = R > 1 ? 44 : 66, rows = [0.93, 1.02, 1.11, APRON], g = 0.11; strip(low, 0.92, APRON, -0.6, mul(STONE, 0.42), R > 1 ? 60 : 96);
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a0 = ((i + (j % 2) / 2) * 360) / n, a1 = a0 + 360 / n, q = [oval(a0 + g, rows[j] + 0.001), oval(a1 - g, rows[j] + 0.001), oval(a1 - g, rows[j + 1] - 0.001), oval(a0 + g, rows[j + 1] - 0.001)]; if (q.every(([x, z]) => box(x, z) || way(x, z))) continue; const c = hue(j === 2 ? 0.86 : 1); if (!R && Math.abs(a0) < 70) slab(f, q, 0.1, c, 1.1); else f.quad(...q.map(([x, z]) => [x, 0.1, z]), c, up); }
    const off = (x, z) => box(x, z, 4) || way(x, z, 4); strip(paint, 1.143, 1.152, 0.55, LINE, R > 1 ? 72 : 132, off); strip(paint, 1.158, 1.163, 0.55, GD, R > 1 ? 72 : 132, off);
    // from the bridge and round the little pitch, and on to the goal's line
    { const x0 = X - hx - edge, x1 = X + hx + edge, w = hz + edge, xb = BOWL.span.x0 + 7, xg = BOWL.x + BOWL.door.out + 6; for (const [a, b, h] of [[x0, x1, w], [x1, xb, 95], [xg - 60, x0, BOWL.door.w + 46]]) low.quad([a, -0.6, Z - h], [b, -0.6, Z - h], [b, -0.6, Z + h], [a, -0.6, Z + h], mul(STONE, 0.42), up); const on = (x, z) => Math.abs(x - X) < hx && Math.abs(z - Z) < hz; slabs(f, x0, X - hx, Z - w, Z + w, 60, 76, hue, !R); slabs(f, X + hx, x1, Z - w, Z + w, 60, 76, hue, !R); for (const s of [1, -1]) slabs(f, X - hx, X + hx, s > 0 ? Z + hz : Z - w, s > 0 ? Z + w : Z - hz, 78, 60, hue, !R); slabs(f, x1, xb, Z - 95, Z + 95, 32, 62, hue, !R); void on; }
    // the little pitch: mown in stripes, every line of it, and a gold edge
    const m = 8, y = 0.62; for (let i = 0; i < m; i++) turf.quad([X - hx, y, Z - hz + (2 * hz * i) / m], [X + hx, y, Z - hz + (2 * hz * i) / m], [X + hx, y, Z - hz + (2 * hz * (i + 1)) / m], [X - hx, y, Z - hz + (2 * hz * (i + 1)) / m], GREENS[i % 2], up);
    if (OWN.field) OWN.field(paint, X, Z, hx - 11, hz - 11, LINE, R); else {
    const e = 11, L = (a, b, c, d) => paintLine(paint, X + a, Z + b, X + c, Z + d, 5, 1, LINE), hw = hx - e, hl = hz - e; for (const s of [1, -1]) { L(s * hw, -hl, s * hw, hl); L(-hw, s * hl, hw, s * hl); L(s * 88, s * 0 + hl, s * 88, hl - 64); L(s * 88, -hl, s * 88, -hl + 64); L(-88, s * (hl - 64), 88, s * (hl - 64)); paintArc(paint, X, Z + s * (hl - 64), 40, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 5, 1.05, LINE, 10); for (const t of [1, -1]) paintArc(paint, X + s * hw, Z + t * hl, 17, Math.atan2(-s, 0) + (s * t > 0 ? -Math.PI / 2 : 0), Math.atan2(-s, 0) + (s * t > 0 ? 0 : Math.PI / 2), 4, 1.05, LINE, 4); } L(-hw, 0, hw, 0); paintArc(paint, X, Z, 78, 0, TAU, 5, 1.05, LINE, R > 1 ? 24 : 40);
    // the club's ball in the middle of it
    { const c = (r, y1, col) => { const q = R > 1 ? 12 : 20; for (let i = 0; i < q; i++) { const a = (i * TAU) / q, b = ((i + 1) * TAU) / q; paint.quad([X, y1, Z], [X + r * Math.sin(a), y1, Z + r * Math.cos(a)], [X + r * Math.sin(b), y1, Z + r * Math.cos(b)], [X + r * Math.sin(b), y1, Z + r * Math.cos(b)], col, up); } }, five = (cx, cz, r, t, cut = 99) => { for (let i = 0; i < 5; i++) { const p = (j) => { let x = cx + r * Math.sin(t + (j * TAU) / 5), z = cz + r * Math.cos(t + (j * TAU) / 5); const l = Math.hypot(x, z); if (l > cut) { x *= cut / l; z *= cut / l; } return [X + x, 1.55, Z + z]; }; paint.quad([X + cx * 0.98, 1.55, Z + cz * 0.98], p(i), p(i + 1), p(i + 1), NV, up); } }; c(47, 1.2, NV); c(43, 1.35, LINE); five(0, 0, 15, 0); for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5, s = Math.sin(a), q = Math.cos(a); five(s * 40, q * 40, 14.5, a + Math.PI, 43); paintLine(paint, X + s * 15, Z + q * 15, X + s * 27, Z + q * 27, 2.6, 1.5, NV); } } }
    const rect = (x0, x1, z0, z1, w, c, y0) => { for (const [a, b, c0, d] of [[x0 - w, x1 + w, z0 - w, z0], [x0 - w, x1 + w, z1, z1 + w], [x0 - w, x0, z0, z1], [x1, x1 + w, z0, z1]]) paint.quad([a, y0, c0], [b, y0, c0], [b, y0, d], [a, y0, d], c, up); }; rect(X - hx, X + hx, Z - hz, Z + hz, 7, NV, 0.7); rect(X - hx - 7, X + hx + 7, Z - hz - 7, Z + hz + 7, 3, GD, 0.7);
    k.b.put("stone", f, low).put("paint", paint).put("turf", turf);
}
/** The paved place at the park's end of the bridge, behind the soccer field's goal. (js/park3d.js puts it in with the bridge.) */
export function landing(k) { const f = flat(), rnd = dice(71), hue = hueOf(rnd), { x0, x1, z, w } = OWN.landing || LANDING; f.quad([x0, -0.7, z - w], [x1, -0.7, z - w], [x1, -0.7, z + w], [x0, -0.7, z + w], mul(STONE, 0.42), { out: [0, 1, 0] }); slabs(f, x0, x1, z - w, z + w, 48, 62, hue, false, undefined, 0.15); k.b.put("stone", f); }

/* ---------- what stands on it ---------- */
/** One of the club's banners on a white pole, the same on both sides. */
function banner(k, uv, x, z, R) {
    const w = 92, h = 161, y0 = 62, f = flat(), nu = [10, 8, 6][R]; k.b.put("smooth", tube([[x, 0, z], [x, 244, z]], (t) => 4.4 - 1.2 * t, SNOW, { nu, nv: 1 })); k.b.put("metal", ell([x, 248, z], [6, 6, 6], BRASS, { nu, nv: 6 })); k.b.put("stone", lathe([x, -1, z], [[17, 0], [17, 8], [12, 11], [6, 11]], mul(STONE, 1.05), { nu: 10 }));
    const s = z > Z ? 1 : -1, a = z + s * 6, b = a + s * w; for (const y of [y0 - 3, y0 + h + 3]) f.beam([x, y, (z + b) / 2], WORLD, [2.4, 2.4, Math.abs(b - z) / 2 + 2], BRASS, 0); f.beam([x, y0 + h / 2, (a + b) / 2], WORLD, [1.4, h / 2 + 1, w / 2 + 1.6], NV, 0); k.b.put("metal", f); for (const e of [1, -1]) pic(k.faces, uv, [x + e * 1.9, y0, e > 0 ? Math.max(a, b) : Math.min(a, b)], [x + e * 1.9, y0, e > 0 ? Math.min(a, b) : Math.max(a, b)], [x + e * 1.9, y0 + h, e > 0 ? Math.min(a, b) : Math.max(a, b)], [x + e * 1.9, y0 + h, e > 0 ? Math.max(a, b) : Math.min(a, b)], [e, 0, 0]);
}
/** A training goal, its mouth toward +z. */
function goal(k, x, z, yaw, R) {
    const q = kit(), { w, h, d } = NET, f = flat(), P = (a, b, r = 2.6) => q.b.put("smooth", tube([a, b], r, SNOW, { nu: [8, 7, 5][R], nv: 1 })); for (const s of [1, -1]) { P([s * w, 0, 0], [s * w, h, 0]); P([s * w, 2, 0], [s * w, 2, -d], 1.6); P([s * w, h, 0], [s * w, 2, -d], 1.4); } P([-w, h, 0], [w, h, 0]); P([-w, 2, -d], [w, 2, -d], 1.6);
    const n = [12, 10, 7][R], m = [6, 5, 3][R], at = (u, t) => [mixN(-w, w, u), mixN(h, 2, t), -d * t]; for (let i = 1; i < n; i++) timber(f, at(i / n, 0), at(i / n, 1), 0.4, 0.4, SNOW, 0, { ends: false }); for (let j = 1; j < m; j++) { timber(f, at(0, j / m), at(1, j / m), 0.4, 0.4, SNOW, 0, { ends: false }); for (const s of [1, -1]) timber(f, [s * w, h * (1 - j / m), -d * (j / m)], [s * w, 2, -d * (j / m)], 0.4, 0.4, SNOW, 0, { ends: false }); } q.b.put("rope", f); into(k, q, [x, 0.8, z], yaw);
}
/** The big ball on its stone ring, the name on a plate toward the way in. */
function statue(k, uv, R) {
    const [x, z] = BALL, pale = tint(STONE, WHITE, 0.45), f = flat(); k.b.put("stone", lathe([x, LAWN, z], [[56, 0], [56, 9], [52, 12], [40, 12], [37, 22], [34, 24], [0, 24]], (u, v) => mul(pale, v < 0.35 ? 0.88 : 1.02), { nu: raw(28, R) })); k.b.put("metal", lathe([x, 21, z], [[36, 0], [36, 4], [30, 9], [24, 9]], BRASS, { nu: raw(24, R) }));
    orb(k, [x, 77, z], 50, turned(WORLD, [-14, 24, 12]), 0); const F = turned(WORLD, [0, 20, 0]), at = (a, y, c) => G.at([x, 0, z], F, a, y, c); f.beam(at(0, 13, 55), F, [38, 7, 3], GD, 0); k.b.put("metal", f); pic(k.faces, uv.plate, at(-36, 7.6, 58.4), at(36, 7.6, 58.4), at(36, 18.4, 58.4), at(-36, 18.4, 58.4), F[2]);
}
const raw = (n, R) => Math.round(n * [1, 0.8, 0.6][R]);
/** The scarf stand: navy boards, a counter, a striped roof, the club's scarves hung along the front, facing +z. */
function kiosk(k, uv) {
    const q = kit(), f = flat(), s = flat(), w = flat(), c = flat(), b = (g, x0, y0, z0, x1, y1, z1, col, o = {}) => g.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], col, 0, o), H = 100;
    b(s, -48, -2, -30, 48, 5, 30, mul(STONE, 1.05), { low: false }); b(f, -44, 5, -26, 44, 40, 24, [mul(NV, 0.8), NV], { low: false }); b(f, -44, 40, -26, 44, H, -22, mul(WHITE, 0.72)); for (const x of [-44, 40]) b(f, x, 40, -26, x + 4, H, 24, WHITE); b(w, -49, 40, -28, 49, 43, 31, CEDAR); for (const y of [12, 33]) b(f, -44.6, y, -26.6, 44.6, y + 2, 24.6, GD);
    const bands = [[NV, GD, SNOW], [GR, SNOW, NV], [WARMER, SNOW, NV], [GD, NV, SNOW], [SNOW, GR, GD]]; bands.forEach((col, i) => { const x = -32 + i * 16; for (let j = 0; j < 7; j++) c.quad([x - 5, 92 - j * 6, 25], [x + 5, 92 - j * 6, 25], [x + 5, 86 - j * 6, 25], [x - 5, 86 - j * 6, 25], col[[0, 1, 0, 2, 0, 1, 0][j]], { out: [0, 0, 1] }); }); b(f, -42, 92, 24, 42, 94, 26, BRASS); q.b.put("cloth", c); orb(q, [34, 51.5, 12], 8.5, turned(WORLD, [20, 10, 0]), 2); orb(q, [14, 51.5, 14], 8.5, turned(WORLD, [70, 40, 0]), 2);
    const N = 8, top = [0, H + 34, 0], e = [[-54, -36], [54, -36], [54, 40], [-54, 40]]; for (let i = 0; i < 4; i++) { const [a, d] = [e[i], e[(i + 1) % 4]], out = [a[0] + d[0], 60, a[1] + d[1]]; for (let j = 0; j < N; j++) { const p = (t) => [mixN(a[0], d[0], t), H + 3, mixN(a[1], d[1], t)], col = j % 2 ? LINE : GR, p0 = p(j / N), p1 = p((j + 1) / N); f.quad(p0, p1, top, top, col, { out }); for (const [m, o] of [[0.95, 1], [0.4, -1]]) f.quad([p0[0], H - 6, p0[2]], [p1[0], H - 6, p1[2]], p1, p0, mul(col, m), { out: [o * out[0], 0, o * out[2]] }); } }
    b(f, -53, H - 0.5, -35, 53, H, 39, mul(WHITE, 0.5)); b(f, -44, 101, 40.4, 44, 119, 43, NV); pic(q.faces, uv.tickets, [-41, 101, 43.4], [41, 101, 43.4], [41, 119.2, 43.4], [-41, 119.2, 43.4], [0, 0, 1]); q.b.put("metal", ell([0, H + 38, 0], [5.5, 5.5, 5.5], BRASS, { nu: 12, nv: 8 })); q.b.put("lamp", ell([0, H - 7, 6], [5, 3, 5], WARM, { nu: 10, nv: 6 })); q.shines.push([0, 78, 20, 96, mul(WARM, 0.16), 14]); q.b.put("paint", f).put("stone", s).put("wood", w); into(k, q, [KIOSK[0], 0, KIOSK[1]], KIOSK[2]);
}
export function isle(k, uv, own = null) { OWN = own || {}; dress({ ...SEA, ...OWN.colors }); try { build(k, uv); } finally { OWN = {}; dress(SEA); } }
function build(k, uv) {
    const D = G.points(100, 1), R = D > 70 ? 0 : D > 40 ? 1 : 2; k.b.put("land", ...land(false, R > 1, SITE)); paving(k, R); hedges(k, HEDGES, R); landing(k); for (const [id, x, z] of BANNERS) banner(k, uv[id], x, z, R); for (const [x, z] of LIGHTS) lampPost(k, x, z, bowlPaved(x, z) ? 0 : LAWN); for (const [x, z, yaw] of SEATS) seat(k, x, z, yaw); statue(k, uv, R); kiosk(k, uv);
    for (const s of [1, -1]) (OWN.goal || goal)(k, TURF.x, Z + s * (TURF.hz - 11), s > 0 ? 180 : 0, R); for (const [x, dz, i] of LOOSE) orb(k, [x, 9.6, Z + dz], 9, turned(WORLD, [i * 50, i * 33, 0]), Math.max(1, R)); for (const [x, dz] of CONES) k.b.put("smooth", lathe([x, 0.8, Z + dz], [[8, 0], [8, 1.4], [5.4, 1.8], [1.8, 14], [0, 14.4]], rgb("#FF7A3D"), { nu: 10 }));
}

/* ---------- what grows ---------- */
export const islePlants = (() => {
    const l = [], rnd = dice(97), clear = (x, z, p) => !bowlPaved(x, z, 20) && isleSolid.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + p) && Math.hypot(x - FRONT[0], z - FRONT[1]) > 130 + p && Math.hypot(x - SIGN.x, z - SIGN.z) > 80 + p && !(x > EAST - 20 && Math.abs(z - Z) < 110 + p), put = (kind, x, z, h, p, lean, d = -90) => { if (clear(x, z, p) && bowlD(x, z) < d) { l.push([kind, Math.round(x), Math.round(z), Math.round(h), LAWN, lean]); return true; } return false; };
    for (const [a, h] of [[-50, 210], [-31, 176], [31, 184], [49, 208], [80, 192], [-82, 178], [112, 204], [-108, 198], [146, 186], [-150, 208]]) { const t = Math.PI / 2 - a * D2R, [x, z] = rim(t, -86 - 8 * rnd()); put("palm", x, z, h, 20, ((t % TAU) + TAU) % TAU, -60); }   // by the water, leaning out over it
    for (const [kind, x, z, h] of [["tree", -2560, Z - 560, 118], ["tree", -2590, Z + 600, 122], ["pine", -2720, Z - 660, 112], ["pine", -2700, Z + 680, 108], ["tree", -2960, Z - 830, 112], ["tree", -2940, Z + 840, 116], ["pine", -4200, Z - 640, 112], ["pine", -4210, Z + 660, 106]]) put(kind, x, z, h, 30);
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) put(i % 3 ? "bush" : "flowers", -2800 + i * 52, Z + s * (386 + 12 * rnd()), i % 3 ? 14 : 16, 3);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; put(i % 2 ? "flowers" : "bush", BALL[0] + 78 * Math.sin(a), BALL[1] + 78 * Math.cos(a), 14 + 3 * rnd(), 2); }
    for (let i = 0, t = 0; i < 14 && t < 600; t++) { const a = (rnd() > 0.5 ? 1 : -1) * (40 + 138 * rnd()), [x, z] = oval(a, APRON, 52 + 70 * rnd()); if (put(rnd() > 0.7 ? "flowers" : "bush", x, z, 13 + 5 * rnd(), 14)) i++; }
    return l;
})();

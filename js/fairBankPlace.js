/* ==========================================
   Anchor Board — what Bank Shot is played on (Dec 25 2026, QUEUE 389): one hole of Castaway Greens at a time, with the makers the island's own holes come from (js/fairPuttParts.js). Shapes only:
   js/parkScene.js lights them, draws them and moves them. js/fairBankFlat.js is the same hole drawn from above, for a device with no 3D.

   Every problem has a hole of its own (js/fairBank.js), so the lawn is made once and the hole again each time. t here is a problem whose points were moved so that the middle of its picture is (0, 0);
   zero: where the grid's own (0, 0) went. U: how many units a square is; a student stands 97 tall.
     lawn(A) -> the kit that never changes (js/parkPlace.js place)        art(sheet) -> its pictures
     green(t, zero, grass) -> the hole: felt, sand, the grid, the crab and the barrels, the tee, and the rails that are there from the start        dark(t) -> [x, z, how wide]: the soft shadows on it
     bar(r) -> a rail the student lays        cup(A, { flag, cart }) -> the cup, at 0      pin(A) -> the friend's flag, at 0       corners(t) -> where the two groups of things beside the hole go       side(A, i) -> one of them, at 0
     HANDS, club(how) -> a student with a putter: "putt" (at the ball), "back", "thru", and the same three the other way round, "putt2"...
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, surf, place, bag } from "./coastSkin.js?v=10";
import { FELT, FY, CORAL, AMBER, SKY, VIOLET, HONEY, INKY, SHELL, barrel, coil, crabBody, slabStone, lowLamp, tee as mat, boulder } from "./fairPuttParts.js?v=8";
import { kit, into, pic, bench, lampPost, dice, WHITE, STONE, NAVY, BRASS, IRON, FT } from "./townKit.js?v=9";
import { DROP } from "./fairBank.js?v=1";
const { rgb, mul, tint, WORLD, TAU } = G;
export const U = 56, BALL = 6, HIGH = FY + 0.2;
const X = (v) => v * U, Z = (v) => -v * U, LAWN = rgb("#4C7D37"), RIM = 0.42, up = { out: [0, 1, 0] };

/* ---------- pictures ---------- */
export function art(names) {
    const board = (w, h, fn) => names.put(w, h, (c, W, H) => { c.textAlign = "center"; c.textBaseline = "middle"; fn(c, W, H); });
    return {
        four: board(120, 81, (c, w, h) => { c.fillStyle = "#C4473C"; c.fillRect(0, 0, w, h); c.fillStyle = "#F4ECD8"; c.font = "800 62px " + FT; c.fillText("4", w / 2, h / 2 + 4); }), aim: board(120, 81, (c, w, h) => { c.fillStyle = "#1C5FB4"; c.fillRect(0, 0, w, h); c.strokeStyle = "#F4ECD8"; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, h / 2, 23, 0, TAU); c.stroke(); c.fillStyle = "#F4ECD8"; c.beginPath(); c.arc(w / 2, h / 2, 8, 0, TAU); c.fill(); }),
        sign: board(400, 190, (c, w, h) => { c.fillStyle = "#0E2A63"; c.fillRect(0, 0, w, h); c.strokeStyle = "#F2B33D"; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = "#F2B33D"; c.beginPath(); c.arc(80, h / 2, 50, 0, TAU); c.fill(); c.fillStyle = "#081B45"; c.font = "800 74px " + FT; c.fillText("4", 80, h / 2 + 5); c.fillStyle = "#F4ECD8"; c.textAlign = "left"; c.font = "800 62px " + FT; c.fillText("Crab", 154, h / 2 - 32); c.fillText("Corner", 154, h / 2 + 36); }),
    };
}

/* ---------- what never changes ---------- */
export function lawn() {
    const k = Object.assign(kit(), { plants: [] }), f = flat(), s = flat(), r = dice(41); for (let i = -10; i < 10; i++) for (let j = -7; j < 6; j++) f.quad([i * 260, -1.5, (j + 1) * 260], [(i + 1) * 260, -1.5, (j + 1) * 260], [(i + 1) * 260, -1.5, j * 260], [i * 260, -1.5, j * 260], (i + j) % 2 ? LAWN : mul(LAWN, 0.95), { ...up, at: [i * 260, -(j + 1) * 260] }); k.b.put("turf", f);
    for (let i = 0; i < 26; i++) { const x = -1300 + i * 104 + 14 * r(), z = -600 + 34 * Math.sin(i * 0.5) + 10 * r(); slabStone(s, x, z, 36 + 9 * r(), 0.8, r, mul(STONE, 0.94 + 0.12 * r())); } k.b.put("stone", s);   // the path to the next hole
    const put = (l, n, h) => l.forEach(([x, z]) => k.plants.push([n, x, z, h + 5 * r()])); put([[-760, -420], [770, -470], [-820, 330], [830, 250], [-240, -760], [330, -780]], "palm", 190);
    for (let i = 0; i < 18; i++) { const x = -1050 + i * 124, z = -690 - 24 * r(); k.plants.push(["shrub", x, z, 20 + 6 * r()]); } for (const e of [-1, 1]) for (let i = 0; i < 8; i++) k.plants.push([i % 3 ? "flower" : "shrub", e * (690 + 60 * r()), -360 + i * 100 + 30 * r(), i % 3 ? 16 : 20]); return k;
}

/* ---------- the hole ---------- */
const rect = (f, x0, y0, x1, y1, y, c, at) => f.quad([X(x0), y, Z(y0)], [X(x1), y, Z(y0)], [X(x1), y, Z(y1)], [X(x0), y, Z(y1)], c, { ...up, ...(at ? { at: [X(x0), X(y0)] } : {}) });
const live = (t, ax, v) => t.rails.some((r) => r.ax === ax && r.v === v), disc = (x, z, r, y, c, n = 22) => { const f = flat(); for (let i = 0; i < n; i++) { const a = (i * TAU) / n, b = ((i + 1) * TAU) / n; f.quad([x + r * Math.sin(a), y, z + r * Math.cos(a)], [x + r * Math.sin(b), y, z + r * Math.cos(b)], [x, y, z], [x, y, z], c, up); } return f; };
/** A rail to bounce off: amber wood with a navy post at each end, its inside exactly on the line. far: which way is out, 1 up or right, −1 down or left. */
function amber(k, r, out) {
    const f = flat(), m = flat(), w = 9, h = 11, y = FY + h / 2 - 1, L = X(r.b) - X(r.a), mid = (X(r.a) + X(r.b)) / 2, at = (X(r.v) + (out * w) / 2) * (r.ax === "y" ? -1 : 1), n = Math.max(1, Math.round(L / 112)); for (let i = 0; i < n; i++) { const c = mid - L / 2 + ((i + 0.5) * L) / n; f.beam(r.ax === "y" ? [c, y, at] : [at, y, -c], WORLD, r.ax === "y" ? [L / n / 2 - 0.4, h / 2 + 1, w / 2] : [w / 2, h / 2 + 1, L / n / 2 - 0.4], mul(AMBER, 0.95 + 0.07 * (i % 2)), 1.2); }
    k.b.put("paint", f); for (const e of [r.a, r.b]) k.b.put("paint", lathe(r.ax === "y" ? [X(e), FY - 2, at] : [at, FY - 2, -X(e)], [[7.4, 0], [7.4, h + 5], [6, h + 7], [0, h + 7.6]], NAVY, { nu: 14 })); for (let v = r.a + 1; v < r.b - 1e-6; v++) { const [x, z] = r.ax === "y" ? [X(v), at] : [at, -X(v)]; m.quad([x - 3.4, FY + h + 1, z], [x, FY + h + 1, z + 3.4], [x + 3.4, FY + h + 1, z], [x, FY + h + 1, z - 3.4], NAVY, up); } k.b.put("paint", m);   // a mark at every square, as on the island's own hole
}
const outOf = (t, r) => { const j = r.ax === "y" ? 1 : 0; return r.v >= (t.hole[j] + t.hole[j + 2]) / 2 ? 1 : -1; };
export function green(t, zero) {
    const k = kit(), [x0, y0, x1, y1] = t.hole, s = flat(), f = flat(), g = flat(), w = flat(), d = flat(), e = [live(t, "x", x0) ? 0 : RIM, live(t, "y", y0) ? 0 : RIM, live(t, "x", x1) ? 0 : RIM, live(t, "y", y1) ? 0 : RIM], box = [x0 - e[0], y0 - e[1], x1 + e[2], y1 + e[3]], line = mul(FELT, 0.5), W = 1.05 / U;
    rect(s, ...box, 1.6, mul(SHELL, 1.04), true); k.b.put("sand", s); rect(f, x0, y0, x1, y1, FY, FELT, true); k.b.put("cloth", f);
    for (let x = x0; x <= x1 + 1e-6; x++) rect(g, x - W, y0, x + W, y1, FY + 0.5, line); for (let y = y0; y <= y1 + 1e-6; y++) rect(g, x0, y - W, x1, y + W, FY + 0.5, line); k.b.put("cloth", g);
    const [a0, b0, a1, b1] = t.look; for (let x = a0; x <= a1 + 1e-6; x++) for (let y = b0; y <= b1 + 1e-6; y++) if (x < box[0] - 0.1 || x > box[2] + 0.1 || y < box[1] - 0.1 || y > box[3] + 0.1) d.quad([X(x) - 3.4, 0.4, Z(y)], [X(x), 0.4, Z(y) + 3.4], [X(x) + 3.4, 0.4, Z(y)], [X(x), 0.4, Z(y) - 3.4], tint(LAWN, WHITE, 0.72), up);   // past the green the squares go on as dots
    const A = 1.7 / U, on = tint(FELT, WHITE, 0.72), off = tint(LAWN, WHITE, 0.6); for (const [j, z] of [[0, zero[0]], [1, zero[1]]]) { if (z <= t.look[j] || z >= t.look[j + 2]) continue; const p = j ? [a0, z - A, a1, z + A] : [z - A, b0, z + A, b1], q = j ? [x0, z - A, x1, z + A] : [z - A, y0, z + A, y1]; rect(d, ...p, 0.3, off); if (z >= t.hole[j] && z <= t.hole[j + 2]) rect(w, ...q, FY + 0.9, on); }
    k.b.put("paint", d, w);
    { const c = flat(), H = [box[0], box[1], box[2], box[3]], b = (ax, v, a, z) => { const L = Math.abs(X(z) - X(a)), n = Math.max(1, Math.round(L / 90)), r = dice(7 + Math.round(v * 3)); for (let i = 0; i < n; i++) { const m = X(a) + ((i + 0.5) * L) / n; c.beam(ax === "y" ? [m, 1.6, Z(v)] : [X(v), 1.6, -m], WORLD, ax === "y" ? [L / n / 2 - 0.4, 3.4, 3.2] : [3.2, 3.4, L / n / 2 - 0.4], mul(HONEY, 0.72 + 0.12 * r()), 0.8, { low: false }); } }; if (e[1]) b("y", H[1], H[0], H[2]); if (e[3]) b("y", H[3], H[0], H[2]); if (e[0]) b("x", H[0], H[1], H[3]); if (e[2]) b("x", H[2], H[1], H[3]); k.b.put("wood", c); }
    if (!t.flag) t.rails.forEach((r) => amber(k, r, outOf(t, r)));
    for (const b of t.blocks) { const x = X(b.at[0]), z = Z(b.at[1]), r = b.r * U; if (b.k === "barrel") { barrel(k, x, FY, z, r * 0.98, 40); continue; } k.b.put("wood", lathe([x, FY, z], [[r, 0], [r, 4.4], [r - 1.6, 5.6], [r - 4, 5.6], [r - 5, 4]], mul(HONEY, 0.86), { nu: 30 })); k.b.put("sand", lathe([x, FY, z], [[r - 4.6, 3.8], [r * 0.4, 5.6], [0, 6]], mul(SHELL, 1.02), { nu: 30 })); const q = kit(); crabBody(q, 0, 0, 0); q.b.by.solid.forEach((g2) => k.b.by.solid.push(place(g2, [x, FY + 5, z - 3], WORLD, (r / 46) * 1.04))); }
    mat(k, [X(t.tee[0]), Z(t.tee[1])], FY, 0, 30, 24); return k;
}
export const dark = (t) => t.blocks.map((b) => [X(b.at[0]) + 5, Z(b.at[1]) - 4, b.r * U * (b.k === "crab" ? 1.35 : 1.6)]);
export function bar(r) { const k = kit(); amber(k, r, r.out || 1); return k; }

/** A pole with a pennant, both sides of it painted. */
function pennant(k, uv, h, w, col) {
    k.b.put("paint", tube([[0, FY, 0], [0, FY + h, 0]], 1.6, (u, v) => (Math.floor(v * 5.99) % 2 ? col : WHITE), { nu: 8, nv: 12 })); k.b.put("metal", ell([0, FY + h + 2.4, 0], [3.2, 3.2, 3.2], BRASS, { nu: 10, nv: 8 })); const t = (w * 27) / 40, y = FY + h - 1; for (const e of [1, -1]) pic(k.faces, uv, ...(e > 0 ? [[1.6, y - t, 0.5], [w, y - t, 0.5], [w, y, 0.5], [1.6, y, 0.5]] : [[w, y - t, -0.5], [1.6, y - t, -0.5], [1.6, y, -0.5], [w, y, -0.5]]), [0, 0, e]);
}
export function cup(A, { flag = true, cart = false } = {}) {
    const k = kit(), r = DROP * U; if (cart) { const f = flat(), c = 0.4 * U; f.beam([0, FY + 1, 0], WORLD, [c, 1.4, c], mul(HONEY, 0.95), 0.8, { low: false }); for (const s of [1, -1]) { f.beam([0, FY + 2.6, s * (c - 2)], WORLD, [c, 1.8, 2], VIOLET, 0.6, { low: false }); f.beam([s * (c - 2), FY + 2.6, 0], WORLD, [2, 1.8, c - 4], VIOLET, 0.6, { low: false }); } k.b.put("paint", f); for (const s of [1, -1]) for (const e of [1, -1]) k.b.put("smooth", ell([s * c, FY + 1.4, e * c * 0.62], [2.4, 3.4, 5], INKY, { nu: 10, nv: 6 })); }
    const y = FY + (cart ? 2.7 : 1.1); k.b.put("paint", disc(0, 0, r, y, mul(INKY, 0.62)), disc(0, -1.6, r * 0.72, y + 0.12, mul(INKY, 0.3))); k.b.put("smooth", ring([0, y, 0], WORLD, r, 1.4, WHITE, { nu: 6, nv: 28 })); if (flag) pennant(k, A.four, 62, 30, CORAL); return k;
}
/** Where the friend aims (Lay the rail): a target on the felt and a blue flag. */
export function pin(A) { const k = kit(); k.b.put("paint", disc(0, 0, 15, FY + 1, rgb("#1C5FB4")), disc(0, 0, 10, FY + 1.2, WHITE), disc(0, 0, 5, FY + 1.4, rgb("#1C5FB4"))); pennant(k, A.aim, 62, 30, SKY); return k; }

/* ---------- beside the hole ---------- */
export const corners = (t) => [[X(t.look[0]) - 96, Z(t.look[3]) + 40], [X(t.look[2]) - 74, Z(t.look[3]) - 34], [X(t.look[0]) - 92, Z(t.look[1]) - 60], [X(t.look[2]) + 100, Z(t.look[1]) - 70]];
export function side(A, i) {
    const k = kit(), r = dice(90 + i); if (i === 0) { barrel(k, 0, 0, 0, 20, 48); barrel(k, -38, 0, 26, 17, 40, mul(HONEY, 0.66)); coil(k, 26, 0, 38, 17); k.b.put("rock", boulder(-14, -4, -44, 26, r)); lowLamp(k, 38, -14); }
    else if (i === 1) { const f = flat(), h = 62; for (const s of [1, -1]) f.beam([s * 32, h / 2, -3], WORLD, [3, h / 2 + 6, 3], mul(NAVY, 0.9), 0.6); f.beam([0, h, 0], WORLD, [46, 23, 2.2], mul(HONEY, 0.8), 0.8); k.b.put("wood", f); pic(k.faces, A.sign, [-43, h - 20.4, 2.8], [43, h - 20.4, 2.8], [43, h + 20.4, 2.8], [-43, h + 20.4, 2.8], [0, 0, 1]); k.b.put("rock", boulder(58, -4, 14, 19, r), boulder(-56, -5, 10, 14, r)); }
    else if (i === 2) { lampPost(k, 0, 0); k.b.put("rock", boulder(-34, -4, 22, 18, r)); }
    else { bench(k, 0, 0, -90, 84); k.b.put("rock", boulder(8, -4, 76, 17, r)); for (let j = 0; j < 4; j++) k.b.put("smooth", ell([-22 + (j % 2) * 13, 6, -60 + j * 7], [6, 6, 6], [WHITE, AMBER, CORAL, SKY][j], { nu: 14, nv: 10 })); }
    void bag; void surf; void IRON; return k;
}

/* ---------- a student with a putter (the island's own three moves, js/fairPutt.js) ---------- */
const MOVES = {
    putt: [{ pos: [0, -2.4, -3], spine: [24, 0, 0], neck: [14, 6, 0], lFt: [9, 4.2, 0], rFt: [-9, 4.2, 0], lSh: [-12.2, 0, -42], lEl: [-74.1, 0, -4.9], rSh: [-29.7, 0, 27.3], rEl: [-42.5, 0, 9.1] }, [0.4, 39, 16.8], [-5.4, 4, 26.6]],
    back: [{ pos: [-0.6, -2.4, -3], spine: [24, -7, 0], neck: [14, 8, 0], lFt: [9, 4.2, 0], rFt: [-9, 4.2, 0], lSh: [-10.9, 0, -51.4], lEl: [-65.9, 0, -1.4], rSh: [-25.2, 0, 32.4], rEl: [-54.2, 0, -12.3] }, [-5.6, 38, 15.8], [-19, 6, 26.6]],
    thru: [{ pos: [1, -2, -3], spine: [20, 8, 0], neck: [4, 42, 0], lFt: [9, 4.2, 0], rFt: [-9, 4.2, 0], lSh: [-14.6, 0, -23.9], lEl: [-69.8, 0, -19.8], rSh: [-40.6, 0, 40.8], rEl: [-17, 0, -5.5] }, [6, 38, 16], [12, 6.4, 26.6]],
};
/** The same move for someone who putts to their right. */
const other = ([d, a, b]) => { const f = (v) => v && [v[0], -v[1], -v[2]], x = (v) => [-v[0], v[1], v[2]]; return [{ pos: x(d.pos), spine: f(d.spine), neck: f(d.neck), lFt: x(d.rFt), rFt: x(d.lFt), lSh: f(d.rSh), rSh: f(d.lSh), lEl: f(d.rEl), rEl: f(d.lEl) }, x(a), x(b)]; };
const ALL = { ...MOVES, ...Object.fromEntries(Object.entries(MOVES).map(([n, m]) => [n + "2", other(m)])) };
export const HANDS = Object.fromEntries(Object.entries(ALL).map(([n, m]) => [n, m[0]]));
/** Where the hands hold the putter and where its head is, in the student's own frame. how: a name, or [one, another, how far between]. */
export function club(how) { const [a, b, u] = Array.isArray(how) ? how : [how, how, 0], p = ALL[a], q = ALL[b]; return p && q ? [1, 2].map((i) => G.lerp(p[i], q[i], u)) : null; }
export const REACH = 27;   // how far from the ball they stand
/** The putter, its hands at 0, pointing down −y, len long. */
export function putter(len, col = VIOLET) { const k = kit(), f = flat(); k.b.put("cloth", tube([[0, 4, 0], [0, -14, 0]], 1.8, col, { nu: 8, nv: 2 })); k.b.put("metal", tube([[0, -14, 0], [0, -len, 0]], 0.95, rgb("#C9D1DA"), { nu: 6, nv: 1 })); f.beam([0, -len, 0.6], WORLD, [1.9, 2.4, 7.4], rgb("#AEB8C6"), 0.7); k.b.put("metal", f); return k; }
/** The ball, its stripe there to be seen rolling. */
export const ball = (r = BALL) => [ell([0, 0, 0], [r, r, r], rgb("#FBFAF5"), { nu: 22, nv: 14 }), ring([0, 0, 0], WORLD, r * 0.985, r * 0.12, AMBER, { nu: 5, nv: 26 })];
void into;

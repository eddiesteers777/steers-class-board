/* ==========================================
   Anchor Board — the basketball court and the soccer field of the park games (Dec 24 2026): shapes only, made with the coast's own makers (js/coastSkin.js). js/parkScene.js
   lights them and draws them. The look is Harbor Park's from the approved mock-ups (tools/hub/world-mock/park/), so the games can move onto the island later as they are.

   Every place here has its (0, 0) in the middle: the court's center circle, the field's center spot (stripe: the field again, with none of its inside lines; serve, the beach court: the middle of the
   server's end line, 1 is a meter; pace, the track: the start line, between lanes 2 and 3, 1 is a meter; its shapes are
   js/parkCourts.js, which js/parkScene.js hands in; key: the court again, with a fresh floor where the shapes are painted; bounce: the tennis court, 1 is 60 units; coach: the baseball field from behind home plate, 1 is a foot; fast: the court lying on its side, from the end line the ball is thrown
   from, down a lane on the near side, 1 is a meter; keeper: the field turned so its goal is straight ahead, 5 meters from the ball at 0, 0). at(g, [x, y]) turns a point of the grid into a place on the ground:
   x to the right (+x), y away from you (−z). U[g] units to a meter (a square on the field); a student stands 97 tall.
   place(g, art, island) -> a kit { b: shapes by material, faces: pictures, flags: cloth, plants: [[kind, x, z, height]], ground: [near z, far z, half width] }.
   island (true: the one that stands in Harbor Park, js/park3d.js): its own ground only, both hoops, and the lines of a real court or field without the problems' grid.
   art(g, sheet) paints the pictures (signs, the backboard) onto a js/hallKit.js sheet.  ball(g, r, color) -> shapes for its ball, at 0.   lines(list) -> marks painted on the ground.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, ground, place as moved, bag } from "./coastSkin.js?v=9";
import { IRON, BRASS, WARM, CREAM, CEDAR, POST, ROPE, dice, timber } from "./coastWalk.js?v=11";
import { boulder } from "./coastTower.js?v=11";
const { rgb, tint, mul, turned, WORLD, TAU, D2R, clamp, mixN, smooth } = G;
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', WHITE = rgb("#EDE8DE"), STONE = rgb("#A9A294"), NAVY = rgb("#1E3E7E"), NV = mul(NAVY, 0.85), LINE = rgb("#F6F4EC"), GOLD = rgb("#E7A92F");
export const U = { hoop: 60, field: 85, key: 60, pace: 50, stripe: 85, serve: 48, fast: 60, keeper: 60, bank: 56, bounce: 60, coach: 3.85 }, RIM = 183, HOOP_Y = 8, GOAL = { w: 300, h: 130, d: 88 };
/** The park field stays the short one. A soccer game sets this to a regulation length: 105 m, and the same scale across, so a stripe angle stays true. Width is then 65.6 m, inside the Laws (64 to 75). */
export const REG_U = 105 * 60 / 16;
export function setSoccerUnit(u = 85) { U.field = U.stripe = u; }
export const at = (g, [x, y]) => [x * U[g], -y * U[g]];

const kit = () => ({ b: bag(), faces: [], flags: [], plants: [], ground: null, seats: [] });
/** Kit q into kit k, turned yaw degrees and moved to o. */
function into(k, q, o, yaw = 0) { const F = turned(WORLD, [0, yaw, 0]); k.b.by.solid.push(...q.b.by.solid.map((g) => moved(g, o, F))); k.b.by.lamp.push(...q.b.by.lamp.map((g) => G.place(g, o, F))); k.faces.push(...q.faces.map((g) => moved(g, o, F))); k.flags.push(...q.flags.map((g) => moved(g, o, F))); if (q.pitch) { const p = moved(q.pitch, o, F); k.pitch = k.pitch ? G.merge([k.pitch, p]) : p; } if (q.grid) { const p = moved(q.grid, o, F); k.grid = k.grid ? G.merge([k.grid, p]) : p; } if (q.shore) k.shore = moved(q.shore, o, F); if (q.lawn) k.lawn = moved(q.lawn, o, F); if (q.seats && q.seats.length) { if (!k.seats) k.seats = []; for (const s of q.seats) { const p = G.at(o, F, s.x, s.y, s.z); k.seats.push({ x: p[0], y: p[1], z: p[2], yaw: yaw + (s.yaw || 0), seed: s.seed, gold: !!s.gold }); } } }
/** A picture from the sheet on a quad a b c d (going round from its bottom left), facing out. */
function pic(faces, uv, a, b, c, d, out) { const f = flat(); f.quad(a, b, c, d, [1, 1, 1], { out }); const g = f.done(), u = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]], from = [a, b, c, d]; for (let k = 0; k < 4; k++) { const j = from.findIndex((q) => Math.hypot(q[0] - g.p[k * 3], q[1] - g.p[k * 3 + 1], q[2] - g.p[k * 3 + 2]) < 1e-3); g.t[k * 2] = u[j][0]; g.t[k * 2 + 1] = u[j][1]; } faces.push(g); }

/* ---------- pictures ---------- */
/** The ring anchor (brand/logo.svg) in a box of side s. */
function anchorMark(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s / 512, s / 512); g.lineCap = "round"; const arc = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
    arc("M101.9 317.8 A170 170 0 0 1 101.9 174.2", "#2B5BA8", 30); arc("M410.1 174.2 A170 170 0 0 1 410.1 317.8", "#2B5BA8", 30); arc("M400.2 336.1 A170 170 0 0 1 111.8 336.1", "#F2B33D", 30);
    arc("M353.0 190.0 A112 112 0 0 1 358.3 291.6", "#C9D8EA", 28); arc("M153.7 291.6 A112 112 0 0 1 159.0 190.0", "#C9D8EA", 28); arc("M352.0 303.7 A112 112 0 0 1 160.0 303.7", "#F8F6F0", 28); arc("M256 160 L256 344", "#F8F6F0", 28); arc("M204 200 L308 200", "#F8F6F0", 24);
    g.beginPath(); g.arc(256, 122, 30, 0, TAU); g.strokeStyle = "#F2B33D"; g.lineWidth = 22; g.stroke(); g.restore();
}
export function art(g, names, bowl = false) {
    const board = (t, bg, fg) => names.put(400, 80, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; let z = 46; c.font = `800 ${z}px ` + FT; while (c.measureText(t).width > w - 36) c.font = `800 ${--z}px ` + FT; c.fillText(t, w / 2, h / 2 + 3); });
    const back = () => names.put(360, 214, (c, w, h) => { c.fillStyle = "#F7F5EF"; c.fillRect(0, 0, w, h); c.strokeStyle = "#0E2756"; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16); c.strokeStyle = "#E2584C"; c.lineWidth = 11; c.strokeRect(w / 2 - 58, h - 126, 116, 88); });
    const disc = () => names.put(512, 512, (c, w) => { c.fillStyle = "#0E2756"; c.fillRect(0, 0, w, w); anchorMark(c, 76, 76, w - 152); });
    if (g === "hoop" || g === "key" || g === "fast") return { back: back(), disc: disc() };
    const slogans = [["SHOW YOUR WORK", "#0E2756", "#FFF3D6"], ["CHECK THE SIGN", "#F2B33D", "#081B45"], ["LABEL YOUR UNITS", "#173F86", "#FFFFFF"], ["EXPLAIN IT", "#F4F1EA", "#0E2756"], ["ONE STEP AT A TIME", "#0E2756", "#F2B33D"]].map(([t, b, f]) => board(t, b, f));
    if (!bowl) return { slogans };
    const led = () => names.put(1920, 160, (c, w, h) => {
        c.fillStyle = "#06101F"; c.fillRect(0, 0, w, h); c.fillStyle = "#F2B33D"; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10);
        const words = [["SHOW YOUR WORK", "#F2B33D"], ["CHECK THE SIGN", "#FFF3D6"], ["LABEL YOUR UNITS", "#F2B33D"]];
        c.font = "800 62px " + FT; c.textAlign = "center"; c.textBaseline = "middle";
        words.forEach(([t, col], i) => { c.fillStyle = col; c.fillText(t, (i + 0.5) * w / 3, h / 2 + 2); });
    });
    const score = () => names.put(960, 400, (c, w, h) => {
        c.fillStyle = "#071428"; c.fillRect(0, 0, w, h); c.strokeStyle = "#F2B33D"; c.lineWidth = 18; c.strokeRect(12, 12, w - 24, h - 24);
        c.fillStyle = "#F2B33D"; c.font = "800 54px " + FT; c.textAlign = "center"; c.fillText("ANCHOR HARBOR", w / 2, 86);
        c.fillStyle = "#FFFFFF"; c.font = "800 156px " + FT; c.fillText("0    0", w / 2, 228);
        c.fillStyle = "#B9D3EE"; c.font = "700 46px " + FT; c.fillText("HOME                         AWAY", w / 2, 328);
        c.fillStyle = "#F2B33D"; c.font = "700 34px " + FT; c.fillText("HARBOR PARK", w / 2, 368);
    });
    return { slogans, crowd: true, led: led(), score: score() };
}

/* ---------- lines painted on the ground ---------- */
export function paintLine(f, x0, z0, x1, z1, w = 5, y = 1.9, c = LINE) { const L = Math.hypot(x1 - x0, z1 - z0) || 1, ax = ((z1 - z0) / L) * w / 2, az = (-(x1 - x0) / L) * w / 2, ex = ((x1 - x0) / L) * w / 2, ez = ((z1 - z0) / L) * w / 2; f.quad([x0 - ex + ax, y, z0 - ez + az], [x1 + ex + ax, y, z1 + ez + az], [x1 + ex - ax, y, z1 + ez - az], [x0 - ex - ax, y, z0 - ez - az], c, { out: [0, 1, 0] }); }
export function paintArc(f, cx, cz, r, a0 = 0, a1 = TAU, w = 5, y = 1.9, c = LINE, least = 6) { const n = Math.max(least, Math.ceil(((a1 - a0) * r) / 16)), p = (a, q) => [cx + Math.sin(a) * q, y, cz + Math.cos(a) * q]; for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; f.quad(p(a, r - w / 2), p(b, r - w / 2), p(b, r + w / 2), p(a, r + w / 2), c, { out: [0, 1, 0] }); } }
function paintDisc(f, cx, cz, r, y, c) { const n = Math.max(12, Math.ceil((TAU * r) / 14)), m = [cx, y, cz]; for (let i = 0; i < n; i++) { const a = (i * TAU) / n, b = ((i + 1) * TAU) / n; f.quad([cx + Math.sin(a) * r, y, cz + Math.cos(a) * r], [cx + Math.sin(b) * r, y, cz + Math.cos(b) * r], m, m, c, { out: [0, 1, 0] }); } }
/**
 * What a problem draws on the ground. list: [{ k: "line" | "dash" | "ring" | "arrow" | "corner", a, b (points of the grid), c (a color), w (how wide), r, n (a ring: at least this many sides) }]. corner: the little square of a right angle at a,
 * between the ways to b and to d.  { k: "arc", pts: [[x, y, height]] }: a dotted path in the air.  { k: "quads", l: [[four points]...] }: paint.  { k: "path", p: [points] }: a line through all of them.
 * { k: "lamp", a, r }: a light.  { k: "wedge", a, from, to (degrees from the right, turning left), r (steps of the grid), fill }: an angle.  { k: "hoop", a, h (its middle), box }: a hoop on its pole, facing
 * along x, standing on a box that tall.  { k: "machine", a, h, up, yaw }: what serves the ball in a straight line, up: how steep, yaw: which way (0: along x).
 * { k: "pole", a, h, top }: a pole behind a ball with an arm that holds it from above, its hand h high.  { k: "bar", a, h, w (half as wide), tape }: a bar held out from the pole on both sides of a ball, its top h high, so the ball's bottom and the bar can be compared from anywhere.  y: how high above the ground it is drawn, so one can lie on another.
 */
export function lines(g, list) {
    const k = kit(), f = flat(); for (const m of list) {
        const Y = m.y || 3.6, c = rgb(m.c || "#F2B33D"), [x0, z0] = m.a ? at(g, m.a) : [0, 0], [x1, z1] = m.b ? at(g, m.b) : [0, 0], w = m.w || 7, L = Math.hypot(x1 - x0, z1 - z0), u = L ? [(x1 - x0) / L, (z1 - z0) / L] : [0, 0];
        if (m.k === "line") paintLine(f, x0, z0, x1, z1, w, Y, c);
        else if (m.k === "dash") { const n = Math.max(1, Math.round(L / 30)); for (let i = 0; i < n; i++) { const a = (i + 0.2) / n, b = (i + 0.72) / n; paintLine(f, x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b, w, Y, c); } }
        else if (m.k === "ring") { paintArc(f, x0, z0, m.r || 30, 0, TAU, m.w || 8, Y, c, m.n); if (m.dot) paintDisc(f, x0, z0, 9, Y, c); }
        else if (m.k === "arrow") { if (L < 50) continue; const e = [x1 - u[0] * 26, z1 - u[1] * 26], n = [-u[1], u[0]]; paintLine(f, x0, z0, e[0], e[1], w, Y, c); f.quad([e[0] + n[0] * 15, Y, e[1] + n[1] * 15], [e[0] - n[0] * 15, Y, e[1] - n[1] * 15], [x1, Y, z1], [x1, Y, z1], c, { out: [0, 1, 0] }); }
        else if (m.k === "corner") { const [x2, z2] = at(g, m.d), l2 = Math.hypot(x2 - x0, z2 - z0) || 1, v = [(x2 - x0) / l2, (z2 - z0) / l2], s = 20, p = [x0 + (u[0] + v[0]) * s, z0 + (u[1] + v[1]) * s]; paintLine(f, x0 + u[0] * s, z0 + u[1] * s, p[0], p[1], 4, Y, c); paintLine(f, p[0], p[1], x0 + v[0] * s, z0 + v[1] * s, 4, Y, c); }
        else if (m.k === "quads") for (const q of m.l) { const [p0, p1, p2, p3] = q.map((p) => { const [x, z] = at(g, p); return [x, Y, z]; }); f.quad(p0, p1, p2, p3, c, { out: [0, 1, 0] }); }
        else if (m.k === "path") for (let i = 1; i < m.p.length; i++) { const [a, b] = at(g, m.p[i - 1]), [e, h] = at(g, m.p[i]); paintLine(f, a, b, e, h, w, Y, c); }
        else if (m.k === "lamp") k.b.put("lamp", ell([x0, m.y || 6, z0], [m.r || 5, m.r || 5, m.r || 5], c, { nu: 10, nv: 7 }));
        else if (m.k === "wedge") { const r = m.r * U[g], a = (m.from + 90) * D2R, b = (m.to + 90) * D2R; if (m.fill) { const n = Math.max(4, Math.ceil((b - a) * 9)), q = rgb(m.fill), p = (i) => { const e = a + ((b - a) * i) / n; return [x0 + Math.sin(e) * r, Y - 0.3, z0 + Math.cos(e) * r]; }; for (let i = 0; i < n; i++) f.quad(p(i), p(i + 1), [x0, Y - 0.3, z0], [x0, Y - 0.3, z0], q, { out: [0, 1, 0] }); } paintArc(f, x0, z0, r, a, b, w, Y, c); }
        else if (m.k === "hoop") { const R = 24, b = m.box || 0, h = m.h - R; k.b.put("smooth", ring([x0, m.h, z0], turned(WORLD, [0, 0, 90]), R, 2.7, c, { nu: 8, nv: 36 })); k.b.put("metal", lathe([x0, b, z0], [[15, 0], [15, 3], [5, 6], [3, 7]], mul(NAVY, 0.7), { nu: 16 })); if (h > b + 6) k.b.put("metal", tube([[x0, b + 5, z0], [x0, h, z0]], 2.7, mul(NAVY, 0.9), { nu: 10, nv: 1 })); if (b) { const q = flat(); q.beam([x0, b / 2, z0], WORLD, [21, b / 2, 21], CEDAR, 1.4); k.b.put("wood", q); } }
        else if (m.k === "machine") { const M = kit(), q = flat(), X = -34, low = m.h - 19, F = turned(WORLD, [0, 0, Math.atan(m.up) / D2R]), P = (d) => [X + F[0][0] * d, m.h + F[0][1] * d, 0]; if (low > 4) { for (const e of [1, -1]) for (const d of [1, -1]) timber(q, [X + e * (17 + low * 0.05), 0, d * (17 + low * 0.05)], [X + e * 14, low, d * 14], 2.4, 2.4, WHITE, 0.5); for (let y = low; y > 70; y -= 64) for (const d of [1, -1]) q.beam([X, y - 32, d * (15.5 + (low - y + 32) * 0.05)], WORLD, [15, 1.8, 1.4], WHITE, 0.4); }
            q.beam([X, m.h, 0], F, [21, 19, 19], NV, 3); q.beam([X, m.h + 10, 0], F, [21.6, 2.6, 19.6], GOLD, 0.6); M.b.put("paint", q); M.b.put("metal", tube([P(20), P(33)], 15, mul(rgb("#C9D1DA"), 0.9), { nu: 20, nv: 1 }), tube([P(32), P(33.6)], 12, rgb("#101A30"), { nu: 20, nv: 1 })); into(k, M, [x0, 0, z0], m.yaw || 0); }
        else if (m.k === "pole") { const z = z0 - 34, y = m.h + 3, q = flat(); k.b.put("metal", lathe([x0, 0, z], [[15, 0], [15, 3], [5, 6], [3.2, 8], [3, m.top]], mul(NAVY, 0.9), { nu: 14 })); q.beam([x0, y + 3, z + 13], WORLD, [2.4, 2.4, 19], WHITE, 0.6).beam([x0, y + 3, z], WORLD, [5, 5.4, 5], GOLD, 0.8).beam([x0, y + 1.4, z0], WORLD, [6.5, 1.6, 6.5], GOLD, 0.6); k.b.put("paint", q); }
        else if (m.k === "bar") { const q = flat(), under = flat(); /* under: a dark edge below it, so it shows on clay of nearly its own color */ for (const e of [1, -1]) if (m.tape) q.beam([x0 + e * (13 + w) / 2, m.h - 1.6, z0 + 3], WORLD, [(w - 13) / 2, 1.7, 1.4], c, 0.3); else { q.beam([x0 + e * (13 + w) / 2, m.h - 2.6, z0], WORLD, [(w - 13) / 2, 2.6, 2.4], c, 0.4); under.beam([x0 + e * (13 + w) / 2, m.h - 4.4, z0 - 1.6], WORLD, [(w - 13) / 2 + 2, 3.4, 2.4], NV, 0.4); } if (!m.tape) for (const e of [1, -1]) q.beam([x0 + e * 13, m.h - 1.6, z0 - 17], WORLD, [1.3, 1.3, 17], c, 0.3); k.b.put("lamp", q); if (!m.tape) k.b.put("paint", under); }
        else if (m.k === "arc") for (const [x, y, h] of m.pts) { const [a, b] = at(g, [x, y]); k.b.put("lamp", ell([a, h, b], [3.4, 3.4, 3.4], c, { nu: 8, nv: 6 })); }
    } k.b.put("paint", f); return k;
}

/* ---------- balls, at 0 ---------- */
/** A volleyball at o (js/parkCourts.js racks them too). */
export function volley(o, r = 12) { const F = turned(WORLD, [24, 30, 10]), l = [ell(o, [r, r, r], rgb("#F7F3E4"), { nu: 24, nv: 16 })]; for (const [H, c] of [[F, GOLD], [turned(F, [90, 0, 0]), NV], [turned(F, [0, 0, 90]), GOLD]]) for (const s of [0.34, -0.34]) l.push(ring(G.at(o, H, 0, s * r, 0), H, r * Math.sqrt(1 - 0.34 ** 2) * 0.985, r * 0.055, c, { nu: 5, nv: 30 })); return l; }
export function ball(g, r = 11, c = "") {
    if (g === "bounce") return [ell([0, 0, 0], [r, r, r], rgb(c || "#D8E84A"), { nu: 22, nv: 16 }), ring([0, 0, 0], turned(WORLD, [40, 20, 30]), r * 0.99, r * 0.06, LINE, { nu: 4, nv: 26 })];
    if (g === "coach") { const l = [ell([0, 0, 0], [r, r, r], rgb("#F7F5EF"), { nu: 22, nv: 16 })], F = turned(WORLD, [20, 34, 12]); for (const s of [0.5, -0.5]) l.push(ring(G.at([0, 0, 0], F, 0, s * r, 0), F, r * Math.sqrt(1 - 0.25) * 0.99, r * 0.055, rgb("#C8372D"), { nu: 4, nv: 26 })); return l; }
    if (g === "pace") return [ell([0, 0, 0], [17, 8, 17], rgb("#FFE27A"), { nu: 18, nv: 10 })];   // the light
    if (g === "serve") return volley([0, 0, 0], r * 1.06);
    if (g === "hoop" || g === "key" || g === "fast") { const S = rgb("#2A1710"), F = turned(WORLD, [20, 34, 12]), l = [ell([0, 0, 0], [r, r, r], rgb("#D9702A"), { nu: 24, nv: 16 })]; for (const H of [F, turned(F, [90, 0, 0]), turned(F, [0, 0, 90])]) l.push(ring([0, 0, 0], H, r * 0.985, r * 0.05, S, { nu: 5, nv: 30 })); return l; }
    const l = [ell([0, 0, 0], [r, r, r], rgb("#F7F5EF"), { nu: 24, nv: 16 })], p = (1 + Math.sqrt(5)) / 2; for (const v of [[0, 1, p], [0, -1, p], [0, 1, -p], [0, -1, -p], [1, p, 0], [-1, p, 0], [1, -p, 0], [-1, -p, 0], [p, 0, 1], [p, 0, -1], [-p, 0, 1], [-p, 0, -1]]) { const d = G.unit(v), F = G.frameOf(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); l.push(ell([d[0] * r * 0.965, d[1] * r * 0.965, d[2] * r * 0.965], [r * 0.36, r * 0.07, r * 0.36], rgb("#16254A"), { nu: 5, nv: 6, F })); } return l;
}

/* ---------- a goal (its mouth faces +x), a hoop (the ring's middle over 0, its board behind it toward −z) ---------- */
function goal(big = false) {
    const k = kit(), w = big ? 7.32 * 60 : GOAL.w, h = big ? 2.44 * 60 : GOAL.h, d = big ? 2.4 * 60 : GOAL.d, hw = w / 2, W = rgb("#F7F6F1"), g = rgb("#C9D1DA");
    if (!big) {
        const t = (p, r = 4.6, c = W) => k.b.put("smooth", tube(p, r, c, { nu: 10, nv: Math.max(2, p.length) }));
        t([[0, 0, -hw], [0, h, -hw]]); t([[0, 0, hw], [0, h, hw]]); t([[0, h, -hw - 4], [0, h, hw + 4]]); for (const s of [1, -1]) { t([[0, h, s * hw], [-34, h, s * hw], [-d, 3, s * hw]], 2.4, g); t([[-d, 3, s * hw], [0, 3, s * hw]], 2.2, g); } t([[-d, 3, -hw], [-d, 3, hw]], 2.4, g); t([[-34, h, -hw], [-34, h, hw]], 1.8, g);
        const N = rgb("#EEF1F4"), n = (a, b, c) => k.b.put("rope", tube(c ? [a, b, c] : [a, b], 0.7, N, { nu: 3, nv: c ? 3 : 1, caps: false }));
        for (let z = -hw + 20; z < hw; z += 20) n([0, h, z], [-34, h, z], [-d, 3, z]); for (let i = 1; i < 8; i++) { const u = i / 8, x = -34 - (d - 34) * u, y = h - (h - 3) * u; n([x, y, -hw], [x, y, hw]); for (const s of [1, -1]) n([x, y, s * hw], [0, y, s * hw]); } for (const x of [-12, -24]) { n([x, h, -hw], [x, h, hw]); for (const s of [1, -1]) n([x, h, s * hw], [x, 3, s * hw]); } return k;
    }
    const t = (p, r = 3.7, c = W) => k.b.put("smooth", tube(p, r, c, { nu: 12, nv: Math.max(2, p.length) }));
    t([[0, 0, -hw], [0, h, -hw]]); t([[0, 0, hw], [0, h, hw]]); t([[0, h, -hw - 3], [0, h, hw + 3]]);
    for (const s of [1, -1]) { t([[0, h, s * hw], [-42, h * 0.92, s * hw], [-d, 4, s * hw]], 2.6, g); t([[-d, 4, s * hw], [0, 4, s * hw]], 2.4, g); }
    t([[-d, 4, -hw], [-d, 4, hw]], 2.6, g); t([[-42, h * 0.92, -hw], [-42, h * 0.92, hw]], 2.1, g);
    const N = rgb("#EEF1F4"), n = (a, b, c) => k.b.put("rope", tube(c ? [a, b, c] : [a, b], 0.38, N, { nu: 3, nv: c ? 3 : 1, caps: false }));
    for (let z = -hw + 11; z < hw; z += 11) n([0, h, z], [-42, h * 0.92, z], [-d, 4, z]);
    for (let i = 1; i < 14; i++) { const u = i / 14, x = -42 - (d - 42) * u, y = h * 0.92 - (h * 0.92 - 4) * u; n([x, y, -hw], [x, y, hw]); for (const s of [1, -1]) n([x, y, s * hw], [0, y, s * hw]); }
    for (let y = 12; y < h; y += 11) { n([0, y, -hw], [-d * (1 - y / h) * 0.92, y, -hw]); n([0, y, hw], [-d * (1 - y / h) * 0.92, y, hw]); }
    for (const x of [-14, -28]) { n([x, h, -hw], [x, h, hw]); for (const s of [1, -1]) n([x, h, s * hw], [x, 4, s * hw]); }
    return k;
}
function hoop(A) {
    const k = kit(), pole = mul(NAVY, 0.8), Z = -154, f = flat(); k.b.put("metal", tube([[0, 0, Z], [0, 150, Z], [0, 204, Z + 34], [0, 208, -46]], 7, pole, { nu: 14, nv: 22 }), tube([[0, 120, Z], [0, 186, -44]], 3.4, pole, { nu: 10, nv: 4 }), lathe([0, 0, Z], [[24, 0], [24, 5], [12, 8], [8, 12]], mul(IRON, 1.2), { nu: 20 }));
    f.beam([0, 60, Z], WORLD, [13, 58, 13], mul(NAVY, 0.6), 3); f.beam([0, 24, Z], WORLD, [14, 4, 14], GOLD, 1); f.beam([0, 212, -38], WORLD, [57, 34, 2.4], rgb("#E9EDF1"), 1); k.b.put("paint", f); pic(k.faces, A.back, [-55, 180, -35.3], [55, 180, -35.3], [55, 245, -35.3], [-55, 245, -35.3], [0, 0, 1]);
    const O = rgb("#E0561F"), R = 17; k.b.put("smooth", ring([0, RIM, 0], WORLD, R, 1.9, O, { nu: 8, nv: 36 }), tube([[-7, RIM, -R + 1], [-7, RIM, -36]], 1.6, O, { nu: 6, nv: 1 }), tube([[7, RIM, -R + 1], [7, RIM, -36]], 1.6, O, { nu: 6, nv: 1 }));
    const nt = rgb("#F4F4F0"), rr = (u) => R * (1 - 0.42 * u + 0.1 * u * u), n = 12, p = (i, j) => { const a = ((i + (j % 2) / 2) * TAU) / n, u = j / 5; return [Math.sin(a) * rr(u), RIM - 1 - 30 * u, Math.cos(a) * rr(u)]; }; for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) k.b.put("rope", tube([p(i, j), p(i, j + 1)], 0.6, nt, { nu: 3, nv: 1, caps: false }), tube([p(i, j), p(j % 2 ? i + 1 : i - 1, j + 1)], 0.6, nt, { nu: 3, nv: 1, caps: false }));
    return k;
}
/** Benches in steps, facing +z, w long. */
function stands(k, x, z, yaw, w, rows = 5) {
    const q = kit(), wood = flat(), iron = flat(), paint = flat(); for (let i = 0; i < rows; i++) { const y = 20 + i * 19, zz = -i * 31; for (const e of [-6.6, 0, 6.6]) wood.beam([0, y, zz + e], WORLD, [w / 2, 1.5, 3], mul(CEDAR, 0.92 + 0.05 * ((i + (e > 0)) % 3)), 0.5); wood.beam([0, y + 0.5, zz - 16], WORLD, [w / 2, 1.2, 9], mul(CEDAR, 0.7), 0.4, { low: false }); paint.beam([0, y - 9, zz - 8], WORLD, [w / 2, 7.4, 0.8], i % 2 ? NV : mul(GOLD, 0.92), 0.4); }
    const n = Math.max(3, Math.round(w / 130)), zb = -(rows - 1) * 31 - 24, yt = 20 + (rows - 1) * 19; for (let j = 0; j <= n; j++) { const a = -w / 2 + 6 + ((w - 12) * j) / n; timber(iron, [a, 6, 4], [a, 14 + (rows - 1) * 19, -(rows - 1) * 31 - 14], 2, 3, IRON, 0.3); for (let i = 0; i < rows; i++) iron.beam([a, (18 + i * 19) / 2, -i * 31], WORLD, [2, (18 + i * 19) / 2, 2], IRON, 0.3); q.b.put("paint", tube([[-w / 2 + (w * j) / n, 0, zb], [-w / 2 + (w * j) / n, yt + 44, zb]], 2, WHITE, { nu: 8, nv: 2 })); }
    for (const y of [yt + 22, yt + 42]) q.b.put("paint", tube([[-w / 2, y, zb], [w / 2, y, zb]], 1.8, WHITE, { nu: 8, nv: 2 })); q.b.put("wood", wood); q.b.put("metal", iron); q.b.put("paint", paint); into(k, q, [x, 0, z], yaw);
}
function bench(k, x, z, yaw, w) { const q = kit(), f = flat(); for (let i = 0; i < 4; i++) f.beam([0, 19, -8 + i * 5.2], WORLD, [w / 2, 1.2, 2.2], mul(CEDAR, 0.95 + 0.05 * i), 0.5); const B = turned(WORLD, [-12, 0, 0]); for (let i = 0; i < 3; i++) f.beam([0, 28 + i * 6.6, -12.4 - i * 1.4], B, [w / 2, 2.5, 1], mul(CEDAR, 1 - 0.05 * i), 0.5); q.b.put("wood", f); for (const s of [-w / 2 + 8, w / 2 - 8]) q.b.put("metal", tube([[s, 0, 9], [s, 9, 7], [s, 17.6, 9]], 1.5, IRON, { nu: 6, nv: 8 }), tube([[s, 0, -13], [s, 16, -9.6], [s, 45, -17.6]], 1.5, IRON, { nu: 6, nv: 10 }), tube([[s, 17.6, 9.6], [s, 17.6, -9.6]], 1.3, IRON, { nu: 6, nv: 2 })); into(k, q, [x, 0, z], yaw); }
function flood(k, x, z, yaw, h = 430, mast = false) {
    const q = kit(), C = mul(rgb("#2B3A57"), 0.8), f = flat();
    if (!mast) {
        q.b.put("metal", lathe([0, 0, 0], [[17, 0], [17, 5], [10, 9], [7.4, 18], [5.4, h * 0.6], [4.4, h]], C, { nu: 14 })); f.beam([0, h + 8, 0], WORLD, [46, 24, 4], C, 1.4); q.b.put("paint", f);
        for (const a of [-30, 0, 30]) for (const y of [-2, 19]) q.b.put("lamp", ell([a, h + y, 7], [9.6, 9.6, 3], tint(WARM, CREAM, 0.6), { nu: 14, nv: 8 }));
        into(k, q, [x, 0, z], yaw); return;
    }
    const steel = rgb("#5A6474"), dark = rgb("#1A2333"), navy = rgb("#081B45");
    q.b.put("stone", lathe([0, 0, 0], [[108, 0], [108, 22], [64, 40], [40, 68]], rgb("#8A847A"), { nu: 14 }));
    q.b.put("metal", lathe([0, 0, 0], [[42, 36], [34, 130], [26, h * 0.52], [20, h - 56]], steel, { nu: 14 }));
    for (let y = 170; y < h - 80; y += 180) { const r = 32 - (y / h) * 10; f.beam([0, y, 0], WORLD, [r, 4.2, r], steel, 0.28); }
    q.b.put("paint", f);
    const deck = flat(), aim = turned(WORLD, [-18, 0, 0]);
    deck.beam([0, h - 12, 10], WORLD, [196, 10, 62], dark, 0.45);
    deck.beam([0, h + 14, -44], WORLD, [196, 20, 4.4], navy, 0.25);
    deck.beam([0, h + 14, 64], WORLD, [196, 20, 4.4], navy, 0.25);
    for (const s of [-1, 1]) deck.beam([s * 192, h + 14, 10], WORLD, [4.4, 20, 62], navy, 0.25);
    q.b.put("metal", deck);
    const bank = flat();
    bank.beam([0, h + 56, 26], aim, [228, 90, 24], dark, 0.7);
    bank.beam([0, h + 56, 48], aim, [216, 80, 4], rgb("#0C1422"), 0.28);
    bank.beam([0, h + 56, 10], aim, [234, 94, 3.6], rgb("#F2B33D"), 0.22);
    q.b.put("metal", bank);
    for (let i = -2; i <= 2; i++) for (const y of [-42, -8, 26]) q.b.put("lamp", ell([i * 72, h + 56 + y, 58], [30, 23, 8.2], tint(WARM, CREAM, 0.82), { nu: 10, nv: 7 }));
    into(k, q, [x, 0, z], yaw);
}
/** One raked stand, facing +z, with concrete rows, aisles, a crowd card, and a roof behind the seats. */
function terrace(k, A, x, z, yaw, len, rows, roofOn = rows >= 12) {
    const q = kit(), conc = flat(), seat = flat(), trim = flat(), run = 50, rise = 27, wall = 74, top = wall + rows * rise, back = -rows * run;
    const CONC = rgb("#C4C0B6"), CONC2 = rgb("#A8A49A"), SEATN = rgb("#1E3E7E"), SEATA = rgb("#C9A227"), BOWL = rgb("#1A2744"), BOWL2 = rgb("#243656");
    conc.beam([0, wall / 2, 24], WORLD, [len / 2 + 10, wall / 2, 11], CONC, 0.55);
    trim.beam([0, wall - 5, 35], WORLD, [len / 2 + 10, 3.2, 2.2], rgb("#F2B33D"), 0.25);
    const nAisle = Math.max(2, Math.round(len / 920)), aisles = [], aisleW = 38;
    for (let a = 0; a < nAisle; a++) aisles.push(-len / 2 + ((a + 1) * len) / (nAisle + 1));
    for (let i = 0; i < rows; i++) {
        const y = wall + i * rise, zz = -i * run;
        conc.beam([0, y - rise / 2, zz - run / 2], WORLD, [len / 2, rise / 2, run / 2], i % 2 ? CONC : CONC2, 0.3);
        const cuts = [-len / 2 + 14, ...aisles, len / 2 - 14];
        for (let s = 0; s < cuts.length - 1; s++) {
            const a0 = cuts[s] + (s ? aisleW / 2 : 0), a1 = cuts[s + 1] - (s < cuts.length - 2 ? aisleW / 2 : 0); if (a1 - a0 < 24) continue;
            const mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
            seat.beam([mid, y + 4.2, zz + 11], WORLD, [half, 2.2, 7.2], i % 6 === 0 ? SEATA : mul(SEATN, 0.72), 0.16);
            if (A.crowd) for (let sx = a0 + 24; sx < a1 - 18; sx += 48) {
                const seed = ((Math.abs(sx) * 13 + i * 29 + len) | 0) % 997;
                q.seats.push({ x: sx, y: y + 7, z: zz + 12, yaw: 0, seed, gold: i % 6 === 0 });
            }
        }
        for (const ax of aisles) conc.beam([ax, y + 1, zz - run / 2], WORLD, [aisleW / 2, 3.2, run / 2], rgb("#A39E94"), 0.2);
    }
    conc.beam([0, top / 2, back - 24], WORLD, [len / 2 + 16, top / 2, 16], BOWL, 0.65);
    trim.beam([0, top - 8, back - 40], WORLD, [len / 2 + 18, 4, 3], rgb("#F2B33D"), 0.22);
    for (const s of [-1, 1]) {
        conc.beam([s * (len / 2 + 7), wall / 2, 18], WORLD, [7, wall / 2, 14], BOWL2, 0.32);
        for (let i = 0; i < rows; i++) {
            const y = wall + (i + 1) * rise, zz = -i * run;
            conc.beam([s * (len / 2 + 7), y / 2, zz - run / 2], WORLD, [7, y / 2, run / 2 + 0.6], i % 2 ? BOWL : BOWL2, 0.34);
        }
        conc.beam([s * (len / 2 + 7), top - 6, back - 18], WORLD, [8, 6, 16], rgb("#C4C0B6"), 0.22);
    }
    for (let x = -len / 2 + 48; x < len / 2 - 24; x += 160) conc.beam([x, top / 2, back - 42], WORLD, [7, top / 2 - 8, 5], rgb("#0E1830"), 0.2);
    q.b.put("paint", conc, seat, trim);
    if (roofOn) {
        const roof = flat(), ribs = flat(), under = flat(), yR = top + 92, zF = back + rows * run * 0.96, zB = back - 210, zM = (zF + zB) / 2, d = (zF - zB) / 2, tilt = turned(WORLD, [-11, 0, 0]);
        roof.beam([0, yR, zM], tilt, [len / 2 + 44, 34, d], rgb("#F4F7FA"), 0.5);
        under.beam([0, yR - 46, zM + 18], tilt, [len / 2 + 34, 9, d - 4], rgb("#101820"), 0.28);
        roof.beam([0, yR - 4, zF + 18], WORLD, [len / 2 + 52, 56, 16], rgb("#F7F9FB"), 0.32);
        roof.beam([0, yR - 58, zF + 18], WORLD, [len / 2 + 52, 20, 14], rgb("#081B45"), 0.28);
        roof.beam([0, yR + 46, zF + 18], WORLD, [len / 2 + 52, 4.6, 14], rgb("#F2B33D"), 0.18);
        roof.beam([0, yR + 24, zB - 6], tilt, [len / 2 + 42, 10, 10], rgb("#D5DCE4"), 0.24);
        const nRib = Math.max(6, Math.round(len / 460));
        for (let i = 0; i <= nRib; i++) { const rx = -len / 2 + (len * i) / nRib; ribs.beam([rx, yR + 22, zM], tilt, [4.4, 3.2, d - 16], rgb("#E8EEF4"), 0.16); }
        q.b.put("metal", roof, ribs); q.b.put("paint", under);
        const posts = len > 2400 ? [-len / 2 + 72, -len / 4, 0, len / 4, len / 2 - 72] : [-len / 2 + 64, 0, len / 2 - 64];
        for (const s of posts) {
            q.b.put("metal", tube([[s, 0, back - 28], [s, yR - 36, back - 28], [s, yR - 18, zB + 24]], 11.5, IRON, { nu: 8, nv: 4 }));
            q.b.put("metal", tube([[s, yR - 70, back - 28], [s, yR - 22, zF - 18]], 6.2, IRON, { nu: 7, nv: 3 }));
        }
    }
    into(k, q, [x, 0, z], yaw);
}
/** The bowl around a regulation pitch: closed stands, LED boards, dugouts, tunnel, scoreboard, corner masts. */
function bowl(k, A, X, Z) {
    const M = 60, gap = 5 * M, farZ = -(Z + gap + 160), nearZ = Z + gap + 180, sideX = X + gap + 180;
    const farLen = X * 2 + 760, nearLen = X * 2 + 560, sideLen = Z * 2 + 400;
    terrace(k, A, 0, farZ, 0, farLen, 22, true);
    terrace(k, A, 0, nearZ, 180, nearLen, 8, false);
    terrace(k, A, -sideX, 0, 90, sideLen, 16, true);
    terrace(k, A, sideX, 0, -90, sideLen, 16, true);
    terrace(k, A, -(X + gap + 40), -(Z + gap + 40), 45, 1560, 18, true);
    terrace(k, A, X + gap + 40, -(Z + gap + 40), -45, 1560, 18, true);
    terrace(k, A, -(X + gap + 20), Z + gap + 20, 135, 1180, 9, false);
    terrace(k, A, X + gap + 20, Z + gap + 20, -135, 1180, 9, false);
    if (A.led) {
        const board = (x, z, yaw, len) => {
            const q = kit(), f = flat(), face = 92, n = Math.max(1, Math.min(3, Math.round(len / 2200)));
            f.beam([0, 38, -10], WORLD, [len / 2 + 10, 38, 12], rgb("#0B1730"), 0.5);
            f.beam([0, 78, -10], WORLD, [len / 2 + 12, 3.4, 13], rgb("#F2B33D"), 0.22);
            f.beam([0, 4, -10], WORLD, [len / 2 + 12, 4, 13], rgb("#081B45"), 0.2);
            q.b.put("paint", f);
            for (let i = 0; i < n; i++) { const x0 = -len / 2 + (len * i) / n, x1 = -len / 2 + (len * (i + 1)) / n; pic(q.faces, A.led, [x0 + 3, 10, 4], [x1 - 3, 10, 4], [x1 - 3, 10 + face, 4], [x0 + 3, 10 + face, 4], [0, 0, 1]); }
            into(k, q, [x, 0, z], yaw);
        };
        const lx = X + 4.6 * M, lz = Z + 4.6 * M, corner = 620;
        board(0, -lz, 0, X * 2 - 80); board(0, lz, 180, X * 2 - 80); board(-lx, 0, 90, Z * 2 - 80); board(lx, 0, -90, Z * 2 - 80);
        board(-lx + 40, -lz + 40, 45, corner); board(lx - 40, -lz + 40, -45, corner); board(-lx + 40, lz - 40, 135, corner); board(lx - 40, lz - 40, -135, corner);
    }
    {
        const q = kit(), f = flat(), wood = flat(), dark = rgb("#0B1220");
        for (const s of [-1, 1]) {
            const x = s * 300, z = Z + 5.7 * M;
            f.beam([x, 8, z], WORLD, [148, 8, 42], rgb("#6E6A64"), 0.35);
            f.beam([x, 52, z + 38], WORLD, [148, 44, 7], rgb("#1A2744"), 0.35);
            f.beam([x, 48, z + 12], WORLD, [132, 40, 4], dark, 0.25);
            for (const e of [-1, 1]) f.beam([x + e * 142, 52, z], WORLD, [7, 44, 42], rgb("#243656"), 0.3);
            f.beam([x, 100, z + 2], WORLD, [156, 8, 46], rgb("#F4F7FA"), 0.28);
            f.beam([x, 90, z - 44], WORLD, [156, 12, 5], rgb("#081B45"), 0.24);
            f.beam([x, 110, z - 44], WORLD, [158, 1.6, 5], rgb("#F2B33D"), 0.12);
            wood.beam([x, 28, z + 4], WORLD, [122, 4, 10], CEDAR, 0.28);
            wood.beam([x, 42, z + 18], WORLD, [122, 10, 3], mul(CEDAR, 0.85), 0.22);
        }
        q.b.put("paint", f); q.b.put("wood", wood); into(k, q, [0, 0, 0], 0);
    }
    if (A.score) {
        const q = kit(), z = farZ - 22 * 50 + 28, y0 = 74 + 22 * 27 + 118, f = flat(), m = flat();
        f.beam([0, y0 + 248, z], WORLD, [760, 268, 28], rgb("#071428"), 0.7);
        f.beam([0, y0 + 248, z + 26], WORLD, [732, 240, 4], rgb("#0B1730"), 0.3);
        f.beam([0, y0 + 508, z], WORLD, [776, 10, 32], rgb("#F2B33D"), 0.22);
        f.beam([0, y0 - 8, z], WORLD, [776, 10, 32], rgb("#F2B33D"), 0.22);
        m.beam([-700, y0 + 40, z], WORLD, [18, 88, 18], rgb("#4A5568"), 0.35);
        m.beam([700, y0 + 40, z], WORLD, [18, 88, 18], rgb("#4A5568"), 0.35);
        q.b.put("paint", f); q.b.put("metal", m);
        pic(q.faces, A.score, [-700, y0 + 18, z + 32], [700, y0 + 18, z + 32], [700, y0 + 478, z + 32], [-700, y0 + 478, z + 32], [0, 0, 1]);
        into(k, q, [0, 0, 0], 0);
    }
    {
        const q = kit(), f = flat(), z = farZ + 18;
        f.beam([0, 86, z - 52], WORLD, [92, 86, 36], rgb("#070D18"), 0.4);
        f.beam([0, 78, z - 8], WORLD, [70, 70, 10], rgb("#050910"), 0.3);
        f.beam([-104, 96, z], WORLD, [14, 96, 28], rgb("#8A847A"), 0.35);
        f.beam([104, 96, z], WORLD, [14, 96, 28], rgb("#8A847A"), 0.35);
        f.beam([0, 188, z - 10], WORLD, [124, 12, 40], rgb("#F4F7FA"), 0.3);
        f.beam([0, 204, z - 10], WORLD, [128, 4, 42], rgb("#F2B33D"), 0.2);
        f.beam([0, 176, z + 18], WORLD, [124, 10, 8], rgb("#081B45"), 0.25);
        q.b.put("paint", f); into(k, q, [0, 0, 0], 0);
    }
    {
        const q = kit(), wall = flat(), lip = flat(), navy = rgb("#1A2744"), navy2 = rgb("#081B45"), conc = rgb("#C4BEB2"), gold = rgb("#F2B33D");
        const ox = 4180, ozF = 3840, ozN = 3380, hF = 520, hN = 248, t = 78;
        wall.beam([0, hF / 2, -ozF], WORLD, [ox + 8, hF / 2, t], navy2, 0.5);
        wall.beam([0, hN / 2, ozN], WORLD, [ox + 8, hN / 2, t], navy2, 0.45);
        wall.beam([-ox, (hF + hN) / 4, (ozN - ozF) / 2], WORLD, [t, (hF + hN) / 4, (ozF + ozN) / 2 + 8], navy2, 0.45);
        wall.beam([ox, (hF + hN) / 4, (ozN - ozF) / 2], WORLD, [t, (hF + hN) / 4, (ozF + ozN) / 2 + 8], navy2, 0.45);
        lip.beam([0, hF + 12, -ozF], WORLD, [ox + 10, 12, t + 4], navy, 0.28);
        lip.beam([0, hN + 12, ozN], WORLD, [ox + 10, 12, t + 4], navy, 0.26);
        lip.beam([-ox, (hF + hN) / 2 + 12, (ozN - ozF) / 2], WORLD, [t + 4, 12, (ozF + ozN) / 2 + 10], navy, 0.26);
        lip.beam([ox, (hF + hN) / 2 + 12, (ozN - ozF) / 2], WORLD, [t + 4, 12, (ozF + ozN) / 2 + 10], navy, 0.26);
        lip.beam([0, hF + 25, -ozF], WORLD, [ox + 6, 1.5, 5.5], gold, 0.1);
        lip.beam([0, hN + 25, ozN], WORLD, [ox + 6, 1.5, 5.5], gold, 0.1);
        lip.beam([-ox, (hF + hN) / 2 + 25, (ozN - ozF) / 2], WORLD, [5.5, 1.5, (ozF + ozN) / 2 + 6], gold, 0.1);
        lip.beam([ox, (hF + hN) / 2 + 25, (ozN - ozF) / 2], WORLD, [5.5, 1.5, (ozF + ozN) / 2 + 6], gold, 0.1);
        lip.beam([0, 18, -ozF + 130], WORLD, [ox - 200, 18, 56], conc, 0.32);
        lip.beam([0, 16, ozN - 130], WORLD, [ox - 200, 16, 56], conc, 0.3);
        lip.beam([-ox + 130, 16, (ozN - ozF) / 2], WORLD, [56, 16, (ozF + ozN) / 2 - 200], conc, 0.3);
        lip.beam([ox - 130, 16, (ozN - ozF) / 2], WORLD, [56, 16, (ozF + ozN) / 2 - 200], conc, 0.3);
        for (const [cx, cz, hh] of [[-ox, -ozF, 640], [ox, -ozF, 640], [-ox, ozN, 300], [ox, ozN, 300]]) {
            wall.beam([cx, hh / 2, cz], WORLD, [t + 18, hh / 2, t + 18], navy2, 0.4);
            lip.beam([cx, hh + 10, cz], WORLD, [t + 22, 10, t + 22], navy, 0.22);
            lip.beam([cx, hh + 21, cz], WORLD, [t + 16, 1.4, 5], gold, 0.1);
            lip.beam([cx, hh + 21, cz], WORLD, [5, 1.4, t + 16], gold, 0.1);
            wall.beam([cx + (cx > 0 ? -t - 8 : t + 8), hh * 0.36, cz], WORLD, [10, 42, 28], rgb("#070D18"), 0.2);
            wall.beam([cx, hh * 0.36, cz + (cz > 0 ? -t - 8 : t + 8)], WORLD, [28, 42, 10], rgb("#070D18"), 0.2);
        }
        q.b.put("paint", wall, lip); into(k, q, [0, 0, 0], 0);
    }
    for (const [x, z, yaw] of [[-(X + 20 * M), -(Z + 18 * M), 40], [X + 20 * M, -(Z + 18 * M), -40], [-(X + 20 * M), Z + 16 * M, 140], [X + 20 * M, Z + 16 * M, -140]]) flood(k, x, z, yaw, 980, true);
}
/** Stadium island: rounded shore like the fair and the Arcade (js/fairPlan.js landD, js/coastMap.js heightAt). */
const ISLE = { hx: 6400, hz: 5200, r: 1680 }, SEA = -46;
const landD = (x, z) => { const qx = Math.abs(x) - (ISLE.hx - ISLE.r), qz = Math.abs(z) - (ISLE.hz - ISLE.r), b = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r; return b + 22 * Math.sin(x * 0.0048 + z * 0.0036) + 11 * Math.sin(x * 0.013 - z * 0.011 + 1.3); };
const heightAt = (d) => (d < -78 ? 0 : d < 34 ? -58 * Math.pow((d + 78) / 112, 1.45) : d < 78 ? -58 - (d - 34) * 0.42 : -76.5 - (d - 78) * 0.95);
const rim = (a, d) => { const dx = Math.sin(a), dz = Math.cos(a); let lo = 0, hi = 9800; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (landD(dx * m, dz * m) < d) lo = m; else hi = m; } return [dx * lo, dz * lo]; };
const shoreX = (z, d = 0) => { let lo = 0, hi = 9800; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (landD(m, z) < d) lo = m; else hi = m; } return lo; };
function piling(k, x, z, top, r = 6.2) { k.b.put("wood", tube([[x, SEA - 40, z], [x, SEA + 16, z], [x, top, z]], r, (u, v) => (v < 0.68 ? mul(tint(POST, rgb("#3F4A3C"), 0.5), 0.6) : mul(POST, 0.86)), { nu: 8, nv: 4, caps: false })); for (let i = 0; i < 3; i++) k.b.put("rope", ring([x, top - 5 - i * 2.3, z], WORLD, r + 0.7, 1.15, ROPE, { nu: 4, nv: 10 })); }
/** Turf, beach, wet sand, rock under the water, as js/fairLand.js and js/coastLand.js lay an island. */
function isle(k, night) {
    const DRY = rgb("#E8CFA0"), SAND = rgb("#D3B88C"), DAMP = rgb("#B8894E"), WET = rgb("#6E5230"), SHOAL = rgb("#D2C49A"), SHELF = rgb("#8A7354"), nu = 84, pierZ = 5 * U.field + 22 * 60;
    const lawnAt = (u) => -238 + 16 * Math.sin(TAU * u * 2.6 + 0.35) + 10 * Math.sin(TAU * u * 5.8 + 1.7) + 6 * Math.sin(TAU * u * 11.2);
    const rows = [0, -186, -142, -104, -74, -50, -30, -12, 2, 14, 22, 36, 56, 82, 116], dAt = (u, j) => (j ? rows[j] : lawnAt(u));
    const sandyOf = (x, z, d) => clamp((d + 232 + 14 * Math.sin(x * 0.027) * Math.sin(z * 0.023) + 8 * Math.sin(x * 0.061 - z * 0.044)) / 62, 0, 1);
    const sandCol = (x, z, d, sandy) => {
        const grain = 0.5 + 0.5 * Math.sin(x * 0.033 + z * 0.019) * Math.sin(x * 0.012 - z * 0.041), patch = 0.5 + 0.5 * Math.sin(x * 0.0084 + 1.3) * Math.cos(z * 0.0071);
        let c = tint(tint(DRY, SAND, 0.28 + 0.5 * grain), DAMP, 0.18 * patch);
        c = tint(c, DAMP, smooth(clamp((d + 130) / 80, 0, 1)) * 0.88);
        c = tint(c, WET, smooth(clamp((d + 48) / 52, 0, 1)));
        if (d > -6) c = tint(c, SHOAL, smooth(clamp((d + 6) / 18, 0, 1)) * 0.55);
        if (d > 10) c = tint(c, SHOAL, smooth(clamp((d - 10) / 24, 0, 1)) * 0.8);
        if (d > 36) c = tint(c, SHELF, smooth(clamp((d - 36) / 50, 0, 1)) * 0.65);
        return sandy < 0.08 ? rgb(night ? "#2A5C34" : "#3F7342") : c;
    };
    const lawnCol = (x, z) => {
        const n1 = 0.5 + 0.5 * Math.sin(x * 0.00115 + z * 0.00082), n2 = 0.5 + 0.5 * Math.sin(x * 0.0036 - z * 0.0029 + 1.4), n3 = 0.5 + 0.5 * Math.cos(x * 0.00058 + z * 0.0017 + 0.6);
        let c = tint(rgb(night ? "#0E3018" : "#1A4622"), rgb(night ? "#6AAA62" : "#8FBE62"), 0.04 + 0.9 * n1);
        c = tint(c, rgb(night ? "#244E24" : "#3E6E2C"), n2 * 0.62);
        c = tint(c, rgb(night ? "#4A6230" : "#A3A84E"), Math.max(0, n3 - 0.48) * 0.82);
        c = mul(c, 0.7 + 0.42 * n3);
        const d = landD(x, z); if (d > -300) c = tint(c, rgb(night ? "#4A5A30" : "#6E7C42"), smooth(clamp((d + 300) / 70, 0, 1)) * 0.5);
        const x0 = 8 * U.field + 10 * 60, x1 = shoreX(pierZ, -70), along = x > x0 && x < x1 ? 1 : 0, path = along * Math.exp(-Math.pow((z - pierZ) / 230, 2));
        if (path > 0.04) c = tint(c, rgb(night ? "#6A5834" : "#8B7040"), Math.min(0.92, path * 1.05));
        return c;
    };
    const at = (u, d) => { const a = TAU * u, [x, z] = rim(a, d), dune = smooth(clamp((d + 210) / 70, 0, 1)) * smooth(clamp((-8 - d) / 42, 0, 1)) * (2.4 * Math.sin(x * 0.041 + 2 * Math.sin(z * 0.017)) * Math.sin(z * 0.047) + 1.6 * Math.sin(x * 0.09 - z * 0.07) + 0.7 * Math.sin(x * 0.018 + z * 0.015)); return [x, heightAt(d) + dune, z]; };
    const g = ground(nu, rows.length - 1, (u, v) => { const i = v * (rows.length - 1), i0 = Math.min(rows.length - 2, i | 0), t = i - i0, A = at(u, dAt(u, i0)), B = at(u, dAt(u, i0 + 1)); return [mixN(A[0], B[0], t), mixN(A[1], B[1], t), mixN(A[2], B[2], t)]; }, (u, v, p) => { const d = landD(p[0], p[2]); return sandCol(p[0], p[2], d, sandyOf(p[0], p[2], d)); }, { round: true, flip: true, keep: "all" });
    g.b = new Float32Array(g.p.length / 3).map((_, i) => { const x = g.p[i * 3], z = g.p[i * 3 + 2], d = landD(x, z); return sandyOf(x, z, d); });
    k.b.put("land", g);
    const cap = ground(nu, 10, (u, v) => { if (!v) return [0, -0.16, 0]; const [x, z] = rim(TAU * u, lawnAt(u)); return [x * v, -0.16, z * v]; }, (u, v, p) => lawnCol(p[0], p[2]), { round: true, flip: true, keep: "all" });
    k.lawn = cap; k.shore = g;
    const worn = flat(), zP = pierZ, xA = 8 * U.field + 11 * 60, xB = shoreX(zP, -78), dirt = rgb(night ? "#5C4A2C" : "#6E542C"), wear = rgb(night ? "#7A6438" : "#9A7840"), lip = rgb(night ? "#4A3C24" : "#5A4624");
    const strip = (x0, x1, half, y, c) => { const n = Math.max(8, Math.round((x1 - x0) / 90)); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, wa = half * (0.86 + 0.18 * Math.sin(a * 0.004 + 0.7)), wb = half * (0.86 + 0.18 * Math.sin(b * 0.004 + 0.7)); worn.quad([a, y, zP + wa], [b, y, zP + wb], [b, y, zP - wb], [a, y, zP - wa], c, { out: [0, 1, 0] }); } };
    strip(xA - 40, xB + 20, 280, 0.68, lip); strip(xA - 10, xB, 228, 0.74, dirt); strip(xA + 20, xB - 30, 156, 0.8, wear);
    k.b.put("paint", worn);
    const foam = flat(), foamC = rgb(night ? "#E4EEF2" : "#F7FBFC"), washC = rgb(night ? "#B7C9D2" : "#E4F1F4"), pierGap = (x, z) => x > 0 && Math.abs(z - pierZ) < 250;
    for (let i = 0; i < nu; i++) {
        const u0 = i / nu, u1 = (i + 1) / nu, mid = rim(TAU * (u0 + u1) / 2, 20); if (pierGap(mid[0], mid[1])) continue;
        const band = (d0, d1, y, c) => { const a0 = rim(TAU * u0, d0), a1 = rim(TAU * u1, d0), b0 = rim(TAU * u0, d1), b1 = rim(TAU * u1, d1); foam.quad([a0[0], y, a0[1]], [a1[0], y, a1[1]], [b1[0], y, b1[1]], [b0[0], y, b0[1]], c, { out: [0, 1, 0] }); };
        band(-42, 4, 1.4, tint(WET, rgb(night ? "#C8B48A" : "#E4D2A8"), night ? 0.28 : 0.18));
        band(-18, 16, SEA + 3.2, tint(washC, rgb("#F4EFE4"), 0.4));
        band(-4, 28, SEA + 4.1, foamC);
        band(10, 36, SEA + 3.4, mul(washC, 0.96));
    }
    k.b.put("smooth", foam);
    const rnd = dice(19), putRock = (a, d, r) => { const [x, z] = rim(a, d); if (pierGap(x, z)) return; k.b.put("rock", boulder(x, heightAt(landD(x, z)) - r * 0.12, z, r, rnd, undefined, [8, 6])); };
    for (const [a, d, r] of [[0.22, 6, 52], [0.31, -8, 38], [0.48, 10, 46], [0.67, 2, 40], [1.18, 8, 48], [1.41, -6, 36], [1.58, 12, 54], [1.79, 4, 40], [2.05, 9, 46], [2.28, -4, 36], [2.52, 7, 44], [2.86, 3, 50], [3.12, 11, 40], [3.48, -2, 38], [3.74, 8, 45], [4.05, 5, 40], [4.38, 10, 52], [4.71, -7, 36], [5.02, 6, 44], [5.36, 2, 46], [5.68, 9, 38], [5.94, -3, 42]]) putRock(a, d, r);
    for (let i = 0, n = 0; i < 28 && n < 700; n++) { const a = rnd() * TAU, d = -28 + rnd() * 62, [x, z] = rim(a, d); if (pierGap(x, z)) continue; const r = (9 + rnd() ** 2 * 22) * (rnd() > 0.72 ? 0.55 : 1); k.b.put("rock", boulder(x, heightAt(landD(x, z)) - r * 0.12, z, r, rnd, undefined, [8, 6])); i++; }
}
/** A walking pier from the stadium island out over the water, boards on posts, wide enough for a class. */
function span(k, x0, x1, z) {
    const deck = flat(), rail = flat(), wide = 186, r = dice(7), worn = (q, i) => mul(i % 2 ? tint(CEDAR, rgb("#C4A06A"), 0.22) : tint(CEDAR, rgb("#8E7A62"), 0.28 + 0.4 * q), 0.74 + 0.3 * q);
    const n = Math.max(8, Math.round((x1 - x0) / 20));
    deck.beam([(x0 + x1) / 2, 4.4, z], WORLD, [(x1 - x0) / 2, 1.1, wide - 2], mul(POST, 0.42), 0.2, { low: false });
    for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; deck.beam([x, 7.6, z], WORLD, [(x1 - x0) / n / 2 - 0.85, 2.05, wide], worn(r(), i), 0.45, { low: false }); }
    for (const s of [-1, 0, 1]) timber(deck, [x0, -2, z + s * (wide - 10)], [x1, -2, z + s * (wide - 10)], 3.8, 5.6, mul(POST, 0.68), 0.5, { ends: false });
    for (const s of [-1, 1]) deck.beam([(x0 + x1) / 2, 10.6, z + s * (wide - 2)], WORLD, [(x1 - x0) / 2, 1.8, 7.4], mul(POST, 0.72), 0.3, { low: false });
    const posts = Math.max(6, Math.round((x1 - x0) / 200));
    for (let i = 0; i <= posts; i++) { const x = x0 + ((x1 - x0) * i) / posts; for (const s of [-1, 1]) { piling(k, x, z + s * (wide - 10), 10, 9.2); rail.beam([x, 58, z + s * (wide - 4)], WORLD, [6.2, 52, 6.2], mul(POST, 0.98), 0.3, { low: false }); rail.beam([x, 110, z + s * (wide - 4)], WORLD, [8.4, 3.2, 8.4], rgb("#F4EBDA"), 0.22, { low: false }); } }
    for (const s of [-1, 1]) { rail.beam([(x0 + x1) / 2, 108, z + s * (wide - 4)], WORLD, [(x1 - x0) / 2, 5.2, 8.6], rgb("#F6EEDC"), 0.24); rail.beam([(x0 + x1) / 2, 72, z + s * (wide - 4)], WORLD, [(x1 - x0) / 2, 3.6, 6.2], mul(POST, 1.1), 0.2); }
    k.b.put("wood", deck); k.b.put("wood", rail);
    for (let i = 1; i < posts; i += 2) { const x = x0 + ((x1 - x0) * i) / posts; k.b.put("metal", tube([[x, 8, z - wide + 14], [x, 128, z - wide + 14]], 3.6, IRON, { nu: 8, nv: 3 })); k.b.put("lamp", ell([x, 136, z - wide + 14], [12, 13, 12], tint(WARM, CREAM, 0.55), { nu: 10, nv: 7 })); }
}
function kerb(k, x0, z0, x1, z1, c) { const f = flat(), r = dice(5), w = 9, run = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 62)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n; f.beam([ax + (bx - ax) * a, -4.5, az + (bz - az) * a], WORLD, bx !== ax ? [L / n / 2 - 0.4, 7.4, w] : [w, 7.4, L / n / 2 - 0.4], mul(c, 0.9 + 0.2 * r()), 1, { low: false }); } }; run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x0, z0, x0, z1); run(x1, z0, x1, z1); k.b.put("stone", f); }
/** Four and four balls on a rack. */
function rack(k, x, z) { const r = flat(); for (const y of [18, 46]) for (const e of [-7, 7]) r.beam([x, y, z + e], WORLD, [46, 1.4, 1.4], mul(IRON, 1.4), 0.4); for (const s of [1, -1]) for (const e of [-9, 9]) r.beam([x + s * 46, 30, z + e], WORLD, [1.8, 30, 1.8], mul(IRON, 1.4), 0.4); k.b.put("metal", r); for (const y of [18, 46]) for (let i = 0; i < 4; i++) k.b.put("smooth", ell([x - 33 + i * 22, y + 9, z], [9.4, 9.4, 9.4], rgb("#D9702A"), { nu: 14, nv: 10 })); }
/** A floor in pieces no bigger than size, so the light on it is even. */
const floor = (f, x0, z0, x1, z1, c, y, size = 150) => { const nx = Math.ceil((x1 - x0) / size), nz = Math.ceil((z1 - z0) / size); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, m = z0 + ((z1 - z0) * j) / nz, n = z0 + ((z1 - z0) * (j + 1)) / nz; f.quad([a, y, n], [b, y, n], [b, y, m], [a, y, m], c, { out: [0, 1, 0], at: [a, -n] }); } };

/* ---------- the two places ---------- */
export const place = (g, A, island = false) => (g === "hoop" ? court(A, island) : g === "key" ? court(A, false, true) : g === "pace" ? track(A) : g === "serve" ? beach(A) : g === "fast" ? lane(A) : g === "keeper" ? shootout(A) : g === "bounce" ? clay(A) : g === "coach" ? diamond(A) : field(A, island, g === "stripe"));
function court(A, island, fresh = false) {
    const k = kit(), m = U.hoop, W = 360, H = 600, f = flat(), l = flat(), lawn = flat(), deck = rgb("#4C86BE"), key = rgb("#E3A02E"), P = (x, y) => at("hoop", [x, y]);
    if (!island) { floor(lawn, -2600, -1050, 2600, 1100, rgb("#5E9141"), -1.5, 260); k.b.put("turf", lawn); }
    if (!island) { const s = flat(); floor(s, -2600, -1330, 2600, -1050, rgb("#D3B88C"), -4, 280); k.b.put("sand", s); const w = flat(); floor(w, -9000, -9000, 9000, -1300, rgb("#2C6E93"), -12, 1500); k.b.put("glass", w); }
    floor(f, -W - 44, -H - 60, W + 44, H + 60, rgb("#1A3A7C"), 1); floor(f, -W, -H, W, H, deck, 1.5); kerb(k, -W - 44, -H - 60, W + 44, H + 60, mul(STONE, 1.02));
    const L = (a, b, c, d, w = 4.4, y = 2.6, col = LINE) => { const [x0, z0] = P(a, b), [x1, z1] = P(c, d); paintLine(l, x0, z0, x1, z1, w, y, col); }, D = (cx, cy, r, a0, a1) => { const [x, z] = P(cx, cy); paintArc(l, x, z, r * m, a0, a1, 4.4, 2.6); };
    for (const s of [1, -1]) {
        const y = (v) => s * (10 - v), up = s > 0 ? 0 : Math.PI, [x0, z0] = P(-2, y(0)), [x1, z1] = P(2, y(6)); floor(f, x0, Math.min(z0, z1), x1, Math.max(z0, z1), key, 2);
        { const [cx, cz] = P(0, y(6)), n = 24, a0 = up - Math.PI / 2, r = 2 * m, c = [cx, 2, cz]; for (let i = 0; i < n; i++) { const a = a0 + (i * Math.PI) / n, b = a0 + ((i + 1) * Math.PI) / n; f.quad([cx + Math.sin(a) * r, 2, cz + Math.cos(a) * r], [cx + Math.sin(b) * r, 2, cz + Math.cos(b) * r], c, c, key, { out: [0, 1, 0] }); } }
        L(-2, y(0), -2, y(6)); L(2, y(0), 2, y(6)); L(-2, y(6), 2, y(6)); D(0, y(6), 2, up - Math.PI / 2, up + Math.PI / 2); const off = 5.4, a = Math.asin(off / 6.5), rise = Math.cos(a) * 6.5; for (const e of [1, -1]) L(e * off, y(0), e * off, y(2 + rise)); D(0, y(2), 6.5, up - a, up + a);
    }
    // the grid the problems are read from: a line every meter, brighter through (0, 0)
    const c1 = tint(deck, rgb("#FFFFFF"), 0.42), c2 = rgb("#FFE3A3"); if (!island && !fresh) { for (let x = -6; x <= 6; x++) if (x) L(x, -10, x, 10, 1.6, 2.4, c1); for (let y = -10; y <= 10; y++) if (y) L(-6, y, 6, y, 1.6, 2.4, c1); }
    L(-6, -10, 6, -10); L(-6, 10, 6, 10); L(-6, -10, -6, 10); L(6, -10, 6, 10); if (island) L(-6, 0, 6, 0); else if (!fresh) { L(-6, 0, 6, 0, 5, 2.8, c2); L(0, -10, 0, 10, 5, 2.8, c2); } if (!fresh) D(0, 0, 1.8, 0, TAU); if (!island && !fresh) { const [x, z] = P(0, HOOP_Y); paintArc(l, x, z, 24, 0, TAU, 6, 3, rgb("#E0561F")); } /* straight under the hoop: its place on the grid */ if (fresh) { floor(f, -W + 6, -H + 6, W - 6, 96, rgb("#C9D3DE"), 3); for (const [a, b, c, d] of [[-W + 6, 96, W - 6, 96]]) paintLine(l, a, b, c, d, 7, 3.2, rgb("#2F7FD6")); } k.b.put("paint", f, l);   // fresh: a bare floor to paint on, so the numbers on the card are the only ones
    if (!fresh) { const r = 1.0 * m, n = 40, z = A.disc, uv = (t) => [z.u0 + (z.u1 - z.u0) * (0.5 + 0.5 * Math.sin(t)), z.v0 + (z.v1 - z.v0) * (0.5 - 0.5 * Math.cos(t))], o = [(z.u0 + z.u1) / 2, (z.v0 + z.v1) / 2]; for (let i = 0; i < n; i++) { const a = (i * TAU) / n, b = ((i + 1) * TAU) / n; k.faces.push({ p: new Float32Array([0, 3, 0, Math.sin(a) * r, 3, Math.cos(a) * r, Math.sin(b) * r, 3, Math.cos(b) * r]), n: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), c: new Float32Array(9).fill(1), t: new Float32Array([...o, ...uv(a), ...uv(b)]), i: new Uint32Array([0, 1, 2]) }); } }
    into(k, hoop(A), [0, 0, -HOOP_Y * m], 0); if (island) { into(k, hoop(A), [0, 0, HOOP_Y * m], 180); for (const e of [1, -1]) stands(k, W + 78, e * 170, -90, 300, 4); for (const e of [1, -1]) flood(k, 446, e * 500, e > 0 ? -120 : -60); rack(k, -250, H + 34); return k; }   // the far one only: a near one would stand between you and the court
    stands(k, W + 130, -330, -90, 420, 4); stands(k, -W - 130, -330, 90, 420, 4); bench(k, W + 76, 40, -90, 90); bench(k, -W - 76, 40, 90, 90); for (const s of [1, -1]) flood(k, s * (W + 90), -H - 120, -s * 40);
    rack(k, -250, -H - 96);
    k.plants = [["palm", -620, -800, 200], ["palm", 640, -840, 220], ["palm", -900, -560, 190], ["palm", 930, -620, 200], ["palm", -760, -980, 210], ["palm", 240, -930, 180], ...[-560, -440, 440, 560].map((x) => ["shrub", x, -760, 17]), ...[-500, -380, 380, 500].map((x) => ["flower", x, -752, 16])]; return k;
}
function field(A, island, fresh = false) {   // fresh: only the outside lines, so the stripes on it are the ones the problem is about
    const reg = !!A.reg, k = kit(), s = U.field, X = 8 * s, Z = 5 * s, M = 60, run = reg ? 5.5 * M : 130, XE = X + (island && !reg ? 44 : run), t = flat(), l = flat(), night = !!A.night;
    const a1 = rgb(night ? "#2F6A38" : reg ? "#3A7340" : "#6FA648"), a2 = rgb(night ? "#245830" : reg ? "#2A5C32" : "#558C36"), edge = rgb(night ? "#2A6234" : reg ? "#2C6234" : "#5B9040"), P = (x, y) => at("field", [x, y]);
    if (reg && !island) isle(k, night);
    else if (!island) { floor(t, -2800, -1700, 2800, -Z - 46, rgb("#5E9141"), -1.5, 260); floor(t, -2800, Z + 46, 2800, 1500, rgb("#5E9141"), -1.5, 260); floor(t, -2800, -Z - 46, -X - 130, Z + 46, rgb("#5E9141"), -1.5, 260); floor(t, X + 130, -Z - 46, 2800, Z + 46, rgb("#5E9141"), -1.5, 260); }
    const bands = reg ? 18 : 16, bw = (2 * X) / bands; for (let i = 0; i < bands; i++) floor(t, -X + i * bw, -Z, -X + (i + 1) * bw, Z, i % 2 ? a1 : a2, 1, reg ? 220 : 170);
    floor(t, -X - run, -Z - run, XE, -Z, edge, 1); floor(t, -X - run, Z, XE, Z + run, edge, 1); floor(t, -X - run, -Z, -X, Z, edge, 1); floor(t, X, -Z, XE, Z, edge, 1); if (reg) k.pitch = t.done(); else k.b.put("turf", t); if (!reg) kerb(k, -X - 130, -Z - 46, XE, Z + 46, mul(STONE, 0.94));
    const L = (a, b, c, d, w = 6.4, y = 1.9, col = LINE) => { const [x0, z0] = P(a, b), [x1, z1] = P(c, d); paintLine(l, x0, z0, x1, z1, w, y, col); }, box = (e, d, h) => { L(e * 8, h, e * (8 - d), h); L(e * (8 - d), h, e * (8 - d), -h); L(e * (8 - d), -h, e * 8, -h); };
    const Wline = (x0, z0, x1, z1, w = 7) => paintLine(l, x0, z0, x1, z1, w, 2.1, LINE);
    if (reg) {
        Wline(-X, -Z, X, -Z); Wline(-X, Z, X, Z); Wline(-X, -Z, -X, Z); Wline(X, -Z, X, Z); Wline(0, -Z, 0, Z);
        if (!fresh) {
            paintArc(l, 0, 0, 9.15 * M, 0, TAU, 7); paintDisc(l, 0, 0, 10, 2.15, LINE);
            for (const e of [1, -1]) {
                const gx = e * X, pen = 16.5 * M, pw = 20.16 * M, ga = 5.5 * M, gw = 9.16 * M, spot = gx - e * 11 * M;
                Wline(gx, -pw, gx - e * pen, -pw); Wline(gx - e * pen, -pw, gx - e * pen, pw); Wline(gx, pw, gx - e * pen, pw);
                Wline(gx, -gw, gx - e * ga, -gw); Wline(gx - e * ga, -gw, gx - e * ga, gw); Wline(gx, gw, gx - e * ga, gw);
                paintDisc(l, spot, 0, 9, 2.15, LINE);
                const reach = Math.acos(Math.min(1, (pen - 11 * M) / (9.15 * M)));
                paintArc(l, spot, 0, 9.15 * M, e > 0 ? Math.PI - reach : -reach, e > 0 ? Math.PI + reach : reach, 7);
            }
            [[-X, -Z, 0], [X, -Z, Math.PI / 2], [X, Z, Math.PI], [-X, Z, -Math.PI / 2]].forEach(([x, z, q]) => paintArc(l, x, z, M, q, q + Math.PI / 2, 7));
        }
    } else {
        L(-8, -5, 8, -5); L(-8, 5, 8, 5); L(-8, -5, -8, 5); L(8, -5, 8, 5); if (!fresh) for (const e of [1, -1]) { box(e, 2, 3); box(e, 0.8, 2.2); const [x, z] = P(e * 6.7, 0), q = Math.acos((0.7 * s) / 118); paintDisc(l, x, z, 6, 1.95, LINE); paintArc(l, x, z, 118, (e > 0 ? -Math.PI / 2 : Math.PI / 2) - q, (e > 0 ? -Math.PI / 2 : Math.PI / 2) + q, 6.4); }
        if (!fresh) paintArc(l, 0, 0, 1.5 * s, 0, TAU, 6.4); [[-8, -5, Math.PI / 2], [8, -5, Math.PI], [8, 5, -Math.PI / 2], [-8, 5, 0]].forEach(([a, b, q]) => { const [x, z] = P(a, b); paintArc(l, x, z, 24, q, q + Math.PI / 2, 5); });
        if (island) { L(0, -5, 0, 5); paintDisc(l, 0, 0, 8, 1.95, LINE); }
    }
    if (!island && !fresh) { const grid = flat(), c1 = mul(tint(rgb("#7DB457"), rgb("#FFFFFF"), 0.5), 0.8), c2 = rgb("#F2B33D"), Gline = (a, b, c, d, w, y, col) => { const [x0, z0] = P(a, b), [x1, z1] = P(c, d); paintLine(reg ? grid : l, x0, z0, x1, z1, w, y, col); }; for (let x = -8; x <= 8; x++) if (x) Gline(x, -5, x, 5, 2.2, 2.3, c1); for (let y = -5; y <= 5; y++) if (y) Gline(-8, y, 8, y, 2.2, 2.3, c1); Gline(0, -5, 0, 5, 8, 2.8, c2); Gline(-8, 0, 8, 0, 8, 2.8, c2); if (reg) k.grid = grid.done(); } k.b.put("paint", l);
    into(k, goal(reg), [-X, 1, 0], 0); into(k, goal(reg), [X, 1, 0], 180);
    for (const [a, b] of [[-8, -5], [8, -5], [8, 5], [-8, 5]]) { const [x, z] = P(a, b), c = flat(), h = reg ? 150 : 74, fw = reg ? 72 : 30, fh = reg ? 26 : 18; k.b.put("paint", tube([[x, 0, z], [x, h, z]], reg ? 4.4 : 1.8, LINE, { nu: 8, nv: 2 })); c.quad([x, h, z], [x + fw, h - 6, z], [x + fw, h - fh, z], [x, h - fh + 4, z], GOLD, { out: [0, 0, 1] }); const g = c.done(); for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = (g.p[i * 3] - x) / 60; g.t[i * 2 + 1] = (g.p[i * 3] - x) / 98; } k.flags.push(g); }
    if (reg) {
        const N = rgb("#F4F7FA"), hw = 7.32 * 30, gh = 2.44 * 60, gd = 2.4 * 60;
        for (const e of [-1, 1]) {
            const q = kit(), n = (a, b) => q.b.put("rope", tube([a, b], 2.15, N, { nu: 4, nv: 1, caps: false }));
            for (let z = -hw + 18; z < hw; z += 18) n([0, gh, z], [-gd, 8, z]);
            for (let y = 16; y < gh; y += 16) { n([0, y, -hw], [-gd * (1 - y / gh) * 0.9, y, -hw]); n([0, y, hw], [-gd * (1 - y / gh) * 0.9, y, hw]); n([-gd * 0.5, y, -hw], [-gd * 0.5, y, hw]); }
            n([-gd, 8, -hw], [-gd, 8, hw]); n([-gd, gh * 0.55, -hw], [-gd, gh * 0.55, hw]); n([0, gh, -hw], [0, 8, -hw]); n([0, gh, hw], [0, 8, hw]);
            n([-8, gh, -hw], [-8, 6, -hw]); n([-8, gh, hw], [-8, 6, hw]);
            into(k, q, [e * X, 1, 0], e < 0 ? 0 : 180);
        }
        bowl(k, A, X, Z);
        if (!island) {
            const z = Z + 22 * M, x0 = shoreX(z, -28); span(k, x0 - 80, x0 + 92 * M, z);
            const walk = flat();
            floor(walk, -70, z - 40, 70, Z + 12 * M, rgb("#C9C2B4"), 0.8, 160);
            floor(walk, -90, -Z - 14 * M, 90, -Z - 8 * M, rgb("#C9C2B4"), 0.8, 160);
            k.b.put("paint", walk);
            const apron = flat(), path = flat(), ax = X + run + 40, az = Z + run + 40, bx = X + 12 * M, bz = Z + 11 * M;
            floor(apron, -bx, -bz, bx, -az, rgb("#B7B2A8"), 0.4, 360); floor(apron, -bx, az, bx, bz, rgb("#B7B2A8"), 0.4, 360);
            floor(apron, -bx, -az, -ax, az, rgb("#B7B2A8"), 0.4, 360); floor(apron, ax, -az, bx, az, rgb("#B7B2A8"), 0.4, 360);
            floor(path, X + 10 * M, z - 90, x0 + 40, z + 90, rgb("#C4BEB2"), 0.6, 180);
            k.b.put("paint", apron); k.b.put("paint", path);
        }
    } else {
        const bz = -Z - 40; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 214, u = A.slogans[i % A.slogans.length], f = flat(); f.beam([x, 21, bz - 3], turned(WORLD, [-6, 0, 0]), [105, 21, 2], NV, 0.8); k.b.put("paint", f); pic(k.faces, u, [x - 103, 2, bz + 1.6], [x + 103, 2, bz + 1.6], [x + 103, 40, bz - 2.6], [x - 103, 40, bz - 2.6], [0, 0, 1]); }
        stands(k, -230, -Z - 84, 0, 380); stands(k, 230, -Z - 84, 0, 380); for (const e of [1, -1]) flood(k, e * (X - 30), -Z - 74, -e * 52); for (let i = 0; i < 4; i++) k.b.put("smooth", lathe([560 + i * 16, 1, Z + 24], [[9, 0], [9, 1.6], [6, 2], [1.6, 17], [0, 17.4]], rgb("#F07A2A"), { nu: 14 }));
    }
    if (island) return k; k.plants = reg ? [
        [-5280, -3680, 245], [-5020, -3420, 215], [-5480, -3180, 200], [5360, -3480, 235], [5120, -3660, 205], [5520, -3220, 195],
        [-5620, 2860, 250], [-5360, 3080, 215], [-5480, 2480, 200], [4920, 3960, 225], [4680, 3720, 195], [5180, 3580, 210],
        [-1880, -4720, 230], [-1580, -4540, 205], [-980, -4680, 190], [2140, 4560, 240], [2420, 4380, 210], [1680, 4620, 185],
        [-4920, 720, 230], [-5140, 1080, 200], [-4780, 1480, 190], [-5860, -80, 220], [5480, -620, 225], [5720, -180, 200],
        [-3680, -4340, 215], [3320, -4420, 220], [-3980, 4340, 220], [2720, 4420, 205], [-5580, -1280, 230], [5420, 1680, 220],
        [-2480, -4580, 185], [860, 4500, 180], [-4620, -2180, 195], [4680, 2680, 190], [-5720, 420, 210],
        [5080, 2140, 215], [5240, 3920, 190], [-2460, 4680, 175], [3180, -4580, 185], [4780, 2920, 200]
    ].map(([x, z, h]) => ["palm", x, z, h]).concat([
        [-4280, -3080, 155], [4240, -2880, 160], [-4080, 3180, 150], [4040, 3620, 155], [-1620, 4240, 145], [1540, -4340, 150],
        [-4680, 80, 148], [4380, -1680, 152], [-2140, -4180, 142], [1980, 4180, 148], [-5120, -1680, 140], [4860, 860, 146]
    ].map(([x, z, h]) => ["tree", x, z, h])).concat([
        [-3080, -3960, 28], [3080, -3960, 28], [-3120, 3920, 28], [2920, 3960, 28], [-4780, 2280, 24], [4620, -2280, 24],
        [-2180, -4060, 22], [2260, 4140, 22], [-4920, -860, 24], [4740, 1240, 24], [-1680, -4380, 22], [1420, 4360, 22],
        [-5360, 1680, 23], [5180, -1480, 23], [-860, 4440, 20], [640, -4460, 20]
    ].map(([x, z, h]) => ["shrub", x, z, h])) : [["palm", -560, -Z - 300, 200], ["palm", 570, -Z - 320, 210], ["palm", 0, -Z - 330, 190], ["palm", -980, -300, 190], ["palm", 1000, -360, 200], ...[-520, 520].map((x) => ["shrub", x, -Z - 90, 18]), ...[-470, 470].map((x) => ["flower", x, -Z - 92, 16])]; return k;
}
/** Grass all round, the sand and the sea far behind, for a place looked at from its near side. */
function around(k, x0, x1) { const t = flat(), s = flat(), w = flat(); floor(t, x0, -1050, x1, 1500, rgb("#5E9141"), -1.5, 260); k.b.put("turf", t); floor(s, x0, -1330, x1, -1050, rgb("#D3B88C"), -4, 280); k.b.put("sand", s); floor(w, -9000, -9000, 10200, -1300, rgb("#2C6E93"), -12, 1500); k.b.put("glass", w); }
/** The basketball court on its side: x runs down it from an end line, 3 meters nearer than its middle, so neither hoop is in the way. A measuring tape lies along the near side. */
function lane(A) {
    const k = kit(), l = flat(), m = U.fast; into(k, court(A, true), [10 * m, 0, -3 * m], 90); around(k, -2400, 3600); const z = 1.62 * m; paintLine(l, 0, z, 20 * m, z, 13, 3.4, rgb("#FFF3D6")); for (let i = 0; i <= 20; i++) paintLine(l, i * m, z - (i % 5 ? 5 : 9), i * m, z + (i % 5 ? 5 : 9), i % 5 ? 2.4 : 4, 3.9, rgb("#0E2756")); k.b.put("paint", l);
    k.plants = [["palm", -300, -820, 200], ["palm", 330, -900, 190], ["palm", 880, -880, 210], ["palm", 1500, -800, 200], ["palm", 1900, -500, 190], ["palm", -620, -480, 190], ["shrub", -180, -560, 18], ["shrub", 1390, -560, 18], ["flower", -130, -550, 16], ["flower", 1340, -550, 16]]; return k;
}
/** The field turned so that one goal is straight ahead: the ball is at 0, 0, the goal line 5 meters away. */
function shootout(A) {
    const k = kit(); into(k, field(A, !A.reg), [0, 0, 8 * U.field - 5 * U.keeper], -90);
    if (A.reg) { k.plants = []; return k; }
    around(k, -2600, 2600); k.plants = [["palm", -760, -780, 200], ["palm", -250, -860, 190], ["palm", 300, -840, 210], ["palm", 820, -760, 200], ["shrub", -330, -520, 20], ["shrub", 330, -520, 20], ["shrub", -120, -560, 18], ["shrub", 120, -560, 18], ["flower", -230, -510, 16], ["flower", 230, -510, 16], ["flower", 0, -540, 16]]; return k;
}
/** The sand volleyball court alone, turned so that the server is on the left: 0 meters is the middle of that end line. Its steps and pictures are js/parkCourts.js, handed in like the track's. */
function beach(A) {
    const k = kit(), q = A.kit(), s = flat(), w = flat(), l = flat(), X1 = 16 * U.serve; A.steps.forEach((f) => f(q, A.uv)); into(k, q, [X1 / 2, 0, 0], 90); floor(s, -2600, -900, 3400, 1500, rgb("#D9BC88"), -1.5, 260); floor(s, -2600, -980, 3400, -900, rgb("#C7A878"), -5, 260); k.b.put("sand", s); floor(w, -9000, -9000, 10000, -960, rgb("#2C7E9E"), -12, 1500); k.b.put("glass", w);
    const z = 4.75 * U.serve; paintLine(l, 0, z, X1, z, 13, 3.4, rgb("#FFF3D6")); for (let i = 0; i <= 16; i++) paintLine(l, i * U.serve, z - (i % 4 ? 5 : 9), i * U.serve, z + (i % 4 ? 5 : 9), i % 4 ? 2.4 : 4, 3.9, rgb("#0E2756")); k.b.put("paint", l);   // a measuring tape along the near side, a mark every meter
    k.plants = [["palm", -420, -620, 200], ["palm", 260, -760, 180], ["palm", 1180, -640, 210], ["palm", 1500, -420, 190], ["shrub", 1120, -300, 20], ["shrub", -330, -420, 20], ["flower", 1090, -270, 15]]; return k;
}
/** The tennis court alone, from the near end: the balls drop halfway between the net and that end's line. On both sides a post banded every 10 inches, with a string from one to the other every 20, right where the balls fall. Its steps are js/parkCourts.js, handed in like the track's. */
function clay(A) {
    const k = kit(), q = A.kit(), IN = 1.6, X = 4.15 * U.bounce, z = 0, f = flat(), top = 124 * IN; A.steps.forEach((s) => s(q, A.uv, true)); into(k, q, [0, 0, -A.z0]); around(k, -2600, 2600);
    for (const e of [1, -1]) { for (let i = 0; i < 12; i++) f.beam([e * X, (i + 0.5) * 10 * IN, z], WORLD, [4.6, 5 * IN, 4.6], i % 2 ? WHITE : NV, 0.3); f.beam([e * X, top + 1, z], WORLD, [6.4, 5, 6.4], GOLD, 1); f.beam([e * X, 2.5, z], WORLD, [15, 2.5, 15], NV, 1); } k.b.put("paint", f); for (let i = 1; i <= 6; i++) k.b.put("rope", tube([[-X, i * 20 * IN, z], [X, i * 20 * IN, z]], 0.9, WHITE, { nu: 5, nv: 1, caps: false }));
    k.plants = [["palm", -640, -900, 200], ["palm", -240, -980, 190], ["palm", 260, -960, 210], ["palm", 680, -880, 200], ["palm", -560, -420, 190], ["palm", 600, -360, 200], ["shrub", -420, -760, 20], ["shrub", 420, -760, 20], ["flower", -350, -740, 16], ["flower", 350, -740, 16]]; return k;
}
/** The baseball field alone, turned so that home plate is nearest and second base is straight ahead: 1 is a foot. */
function diamond(A) {
    const k = kit(), q = A.kit(); A.steps.forEach((s) => s(q, A.uv, true)); into(k, q, [0, 0, 0], -45); around(k, -2600, 2600);
    k.plants = [["palm", -760, -760, 200], ["palm", -430, -930, 190], ["palm", 430, -930, 210], ["palm", 780, -740, 200], ["palm", -980, -420, 190], ["palm", 1000, -400, 190], ["shrub", -600, -700, 20], ["shrub", 600, -700, 20], ["flower", -540, -730, 16], ["flower", 540, -730, 16]]; return k;
}
/** The track alone, lying so that 0 meters is at (0, 0). A.steps, A.uv: js/parkCourts.js (that file takes paintLine from this one, so it is handed in). */
function track(A) {
    const k = kit(), t = flat(), q = A.kit(), X0 = A.x0; A.steps.forEach((f) => f(q, A.uv)); into(k, q, [-X0, 0, 0]); floor(t, -2400, -1050, 3600, 1500, rgb("#5E9141"), -1.5, 260); k.b.put("turf", t); { const s = flat(), w = flat(); floor(s, -2400, -1330, 3600, -1050, rgb("#D3B88C"), -4, 280); k.b.put("sand", s); floor(w, -9000, -9000, 10200, -1300, rgb("#2C6E93"), -12, 1500); k.b.put("glass", w); }
    for (const e of [0, 1]) flood(k, 90 + e * 1070, -430, e ? -18 : 18); stands(k, 700, -270, 0, 620, 4);
    k.plants = [["palm", -260, -520, 200], ["palm", 1540, -540, 210], ["palm", 330, -640, 190], ["palm", 930, -660, 200], ["palm", 1900, -300, 190], ["palm", -560, -260, 190], ...[-120, 1370].map((x) => ["shrub", x, -260, 18]), ...[-60, 1320].map((x) => ["flower", x, -250, 16])]; return k;
}
void BRASS;

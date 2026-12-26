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
import { flat, tube, lathe, ell, ring, place as moved, bag } from "./coastSkin.js?v=9";
import { IRON, BRASS, WARM, CREAM, CEDAR, dice, timber } from "./coastWalk.js?v=11";
const { rgb, tint, mul, turned, WORLD, TAU, D2R } = G;
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', WHITE = rgb("#EDE8DE"), STONE = rgb("#A9A294"), NAVY = rgb("#1E3E7E"), NV = mul(NAVY, 0.85), LINE = rgb("#F6F4EC"), GOLD = rgb("#E7A92F");
export const U = { hoop: 60, field: 85, key: 60, pace: 50, stripe: 85, serve: 48, fast: 60, keeper: 60, bank: 56, bounce: 60, coach: 3.85 }, RIM = 183, HOOP_Y = 8, GOAL = { w: 300, h: 130, d: 88 };
/** The park field stays the short one. A soccer game sets this to a regulation length: 105 m, and the same scale across, so a stripe angle stays true. Width is then 65.6 m, inside the Laws (64 to 75). */
export const REG_U = 105 * 60 / 16;
export function setSoccerUnit(u = 85) { U.field = U.stripe = u; }
export const at = (g, [x, y]) => [x * U[g], -y * U[g]];

const kit = () => ({ b: bag(), faces: [], flags: [], plants: [], ground: null });
/** Kit q into kit k, turned yaw degrees and moved to o. */
function into(k, q, o, yaw = 0) { const F = turned(WORLD, [0, yaw, 0]); k.b.by.solid.push(...q.b.by.solid.map((g) => moved(g, o, F))); k.b.by.lamp.push(...q.b.by.lamp.map((g) => G.place(g, o, F))); k.faces.push(...q.faces.map((g) => moved(g, o, F))); k.flags.push(...q.flags.map((g) => moved(g, o, F))); }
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
    const crowd = () => names.put(960, 240, (c, w, h) => {
        c.fillStyle = "#10203C"; c.fillRect(0, 0, w, h);
        const cols = ["#F2B33D", "#F4F1EA", "#E7EEF8", "#2F6FBF", "#C94B3A", "#1E3E7E", "#D4654A", "#7EB6E8", "#F0A35A", "#3E6B4A"];
        for (let y = 6; y < h - 4; y += 7) for (let x = 4; x < w - 3; x += 6) {
            const n = (x * 17 + y * 11) % cols.length, seat = (x + y) % 9 === 0; c.fillStyle = seat ? "#1A335C" : cols[n];
            c.fillRect(x, y + 2.4, 4.2, 3.6); c.fillStyle = seat ? "#243E6A" : "#E7C2A0"; c.beginPath(); c.arc(x + 2.1, y + 1.5, 1.7, 0, TAU); c.fill();
        }
    });
    const led = () => names.put(960, 48, (c, w, h) => {
        c.fillStyle = "#06101F"; c.fillRect(0, 0, w, h); c.fillStyle = "#F2B33D"; c.font = "800 26px " + FT; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText("ANCHOR HARBOR    ·    SHOW YOUR WORK    ·    ANCHOR HARBOR    ·    SHOW YOUR WORK", w / 2, h / 2 + 1);
    });
    const score = () => names.put(420, 180, (c, w, h) => {
        c.fillStyle = "#071428"; c.fillRect(0, 0, w, h); c.strokeStyle = "#F2B33D"; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = "#F2B33D"; c.font = "800 28px " + FT; c.textAlign = "center"; c.fillText("ANCHOR HARBOR", w / 2, 48);
        c.fillStyle = "#FFFFFF"; c.font = "800 64px " + FT; c.fillText("0    0", w / 2, 112);
        c.fillStyle = "#B9D3EE"; c.font = "700 22px " + FT; c.fillText("HOME          AWAY", w / 2, 152);
    });
    return { slogans, crowd: crowd(), led: led(), score: score() };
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
    const k = kit(), w = big ? 7.32 * 60 : GOAL.w, h = big ? 2.44 * 60 : GOAL.h, d = big ? 2.4 * 60 : GOAL.d, hw = w / 2, W = rgb("#F7F6F1"), g = rgb("#C9D1DA"), t = (p, r = big ? 6.2 : 4.6, c = W) => k.b.put("smooth", tube(p, r, c, { nu: 10, nv: Math.max(2, p.length) }));
    t([[0, 0, -hw], [0, h, -hw]]); t([[0, 0, hw], [0, h, hw]]); t([[0, h, -hw - 4], [0, h, hw + 4]]); for (const s of [1, -1]) { t([[0, h, s * hw], [-34, h, s * hw], [-d, 3, s * hw]], 2.4, g); t([[-d, 3, s * hw], [0, 3, s * hw]], 2.2, g); } t([[-d, 3, -hw], [-d, 3, hw]], 2.4, g); t([[-34, h, -hw], [-34, h, hw]], 1.8, g);
    const N = rgb("#EEF1F4"), n = (a, b, c) => k.b.put("rope", tube(c ? [a, b, c] : [a, b], 0.7, N, { nu: 3, nv: c ? 3 : 1, caps: false }));
    for (let z = -hw + 20; z < hw; z += 20) n([0, h, z], [-34, h, z], [-d, 3, z]); for (let i = 1; i < 8; i++) { const u = i / 8, x = -34 - (d - 34) * u, y = h - (h - 3) * u; n([x, y, -hw], [x, y, hw]); for (const s of [1, -1]) n([x, y, s * hw], [0, y, s * hw]); } for (const x of [-12, -24]) { n([x, h, -hw], [x, h, hw]); for (const s of [1, -1]) n([x, h, s * hw], [x, 3, s * hw]); } return k;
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
function flood(k, x, z, yaw, h = 430) { const q = kit(), C = mul(rgb("#2B3A57"), 0.8), f = flat(); q.b.put("metal", lathe([0, 0, 0], [[17, 0], [17, 5], [10, 9], [7.4, 18], [5.4, h * 0.6], [4.4, h]], C, { nu: 14 })); f.beam([0, h + 8, 0], WORLD, [46, 24, 4], C, 1.4); q.b.put("paint", f); for (const a of [-30, 0, 30]) for (const y of [-2, 19]) q.b.put("lamp", ell([a, h + y, 7], [9.6, 9.6, 3], tint(WARM, CREAM, 0.6), { nu: 14, nv: 8 })); into(k, q, [x, 0, z], yaw); }
/** One raked stand, facing +z, with seats, a crowd card, and a roof. rows: how many tiers. */
function terrace(k, A, x, z, yaw, len, rows) {
    const q = kit(), conc = flat(), seat = flat(), run = 52, rise = 26, top = 16 + rows * rise, back = -rows * run;
    for (let i = 0; i < rows; i++) {
        const y = 18 + i * rise, zz = -i * run;
        conc.beam([0, y - rise / 2, zz - run / 2], WORLD, [len / 2, rise / 2, run / 2 + 1], mul(rgb("#1A2C4E"), 0.92 + 0.04 * (i % 3)), 0.4);
        seat.beam([0, y + 1, zz + 6], WORLD, [len / 2 - 10, 2.4, 9], i % 4 === 0 ? rgb("#C9A227") : rgb("#2457A6"), 0.25);
    }
    conc.beam([0, top / 2, back - 28], WORLD, [len / 2 + 18, top / 2, 18], rgb("#12203C"), 0.8);
    conc.beam([0, top + 8, back - 10], WORLD, [len / 2 + 28, 8, 36], rgb("#E7EDF4"), 0.6);
    q.b.put("stone", conc); q.b.put("paint", seat);
    if (A.crowd) pic(q.faces, A.crowd, [-len / 2 + 8, 22, 10], [len / 2 - 8, 22, 10], [len / 2 - 8, top - 8, back + 16], [-len / 2 + 8, top - 8, back + 16], [0, 0.35, 1]);
    const roof = flat(); roof.beam([0, top + 42, back + 40], turned(WORLD, [-4, 0, 0]), [len / 2 + 24, 6, 220], rgb("#F4F7FB"), 0.8);
    roof.beam([0, top + 34, back + 40], turned(WORLD, [-4, 0, 0]), [len / 2 + 20, 3, 210], rgb("#1A335C"), 0.4); q.b.put("paint", roof);
    for (const s of [-len / 2 + 30, len / 2 - 30]) q.b.put("metal", tube([[s, 0, 8], [s, top + 20, 8], [s, top + 34, back - 20]], 5, IRON, { nu: 8, nv: 6 }));
    into(k, q, [x, 0, z], yaw);
}
/** The bowl around a regulation pitch: four stands, LED boards, dugouts, tunnel, scoreboard, corner floods. */
function bowl(k, A, X, Z) {
    const M = 60, gap = 8 * M;
    terrace(k, A, 0, -(Z + gap + 180), 0, X * 2 + 720, 22);
    terrace(k, A, 0, Z + gap + 260, 180, X * 2 + 420, 8);
    terrace(k, A, -(X + gap + 220), 0, 90, Z * 2 + 520, 18);
    terrace(k, A, X + gap + 220, 0, -90, Z * 2 + 520, 18);
    if (A.led) {
        const board = (x, z, yaw, len) => { const q = kit(); pic(q.faces, A.led, [-len / 2, 8, 0], [len / 2, 8, 0], [len / 2, 52, 0], [-len / 2, 52, 0], [0, 0, 1]); into(k, q, [x, 0, z], yaw); };
        board(0, -(Z + 4.2 * M), 0, X * 2 - 80); board(0, Z + 4.2 * M, 180, X * 2 - 80); board(-(X + 4.2 * M), 0, 90, Z * 2 - 40); board(X + 4.2 * M, 0, -90, Z * 2 - 40);
    }
    { const q = kit(), f = flat(); for (const s of [-1, 1]) { f.beam([s * 280, 28, Z + 3.2 * M], WORLD, [150, 26, 36], rgb("#143056"), 1); f.beam([s * 280, 56, Z + 3.2 * M], WORLD, [156, 4, 40], rgb("#E7EDF4"), 0.5); } q.b.put("paint", f); into(k, q, [0, 0, 0], 0); }
    if (A.score) { const q = kit(), z = -(Z + gap + 40 + 24 * 52 + 80), f = flat(); f.beam([0, 420, z], WORLD, [280, 130, 14], rgb("#071428"), 1); q.b.put("paint", f); pic(q.faces, A.score, [-250, 300, z + 16], [250, 300, z + 16], [250, 540, z + 16], [-250, 540, z + 16], [0, 0, 1]); into(k, q, [0, 0, 0], 0); }
    { const q = kit(), f = flat(); f.beam([0, 70, -(Z + gap + 10)], WORLD, [90, 70, 40], rgb("#0B1730"), 1); q.b.put("paint", f); into(k, q, [0, 0, 0], 0); }
    for (const [x, z, yaw] of [[-(X + 18 * M), -(Z + 16 * M), 40], [X + 18 * M, -(Z + 16 * M), -40], [-(X + 18 * M), Z + 14 * M, 140], [X + 18 * M, Z + 14 * M, -140]]) flood(k, x, z, yaw, 980);
}
/** A walking bridge from the stadium island out over the water, wide enough for a class. */
function span(k, x0, x1, z) {
    const deck = flat(), rail = flat(), stone = flat(), y = 52, wide = 150, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
    deck.beam([mid, y, z], WORLD, [half, 7, wide], rgb("#D7CBB4"), 0.5);
    for (const s of [-1, 1]) rail.beam([mid, y + 28, z + s * (wide - 8)], WORLD, [half, 3, 4], rgb("#F4F1EA"), 0.3);
    const n = Math.max(4, Math.round((x1 - x0) / 320));
    for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        stone.beam([x, y / 2 - 8, z], WORLD, [16, y / 2 + 10, 18], rgb("#8E877C"), 0.6);
        for (const s of [-1, 1]) rail.beam([x, y + 16, z + s * (wide - 8)], WORLD, [4, 16, 4], rgb("#E7E2D6"), 0.3);
    }
    k.b.put("stone", stone); k.b.put("wood", deck); k.b.put("paint", rail);
    for (let i = 1; i < n; i += 2) { const x = x0 + ((x1 - x0) * i) / n; k.b.put("metal", tube([[x, y, z - wide + 10], [x, y + 118, z - wide + 10]], 3.2, IRON, { nu: 8, nv: 4 })); k.b.put("lamp", ell([x, y + 126, z - wide + 10], [10, 10, 10], tint(WARM, CREAM, 0.55), { nu: 12, nv: 8 })); }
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
    const a1 = rgb(night ? "#4C9844" : reg ? "#3E8A3A" : "#6FA648"), a2 = rgb(night ? "#3C7C38" : reg ? "#327433" : "#558C36"), edge = rgb(night ? "#458A40" : reg ? "#3A7C38" : "#5B9040"), P = (x, y) => at("field", [x, y]);
    if (reg && !island) {
        const shore = Math.max(X, Z) + 34 * M, sand = flat(), water = flat();
        floor(t, -shore, -shore, shore, shore, rgb(night ? "#3E7A3C" : "#4A8A42"), -1.5, 420);
        floor(sand, -shore - 280, -shore - 280, shore + 280, shore + 280, rgb("#D3B88C"), -5, 500);
        floor(water, -16000, -16000, 16000, 16000, rgb(night ? "#0C2A44" : "#1E6A94"), -16, 1800);
        k.b.put("glass", water); k.b.put("sand", sand);
    } else if (!island) { floor(t, -2800, -1700, 2800, -Z - 46, rgb("#5E9141"), -1.5, 260); floor(t, -2800, Z + 46, 2800, 1500, rgb("#5E9141"), -1.5, 260); floor(t, -2800, -Z - 46, -X - 130, Z + 46, rgb("#5E9141"), -1.5, 260); floor(t, X + 130, -Z - 46, 2800, Z + 46, rgb("#5E9141"), -1.5, 260); }
    const bands = reg ? 20 : 16, bw = (2 * X) / bands; for (let i = 0; i < bands; i++) floor(t, -X + i * bw, -Z, -X + (i + 1) * bw, Z, i % 2 ? a1 : a2, 1, reg ? 280 : 170);
    floor(t, -X - run, -Z - run, XE, -Z, edge, 1); floor(t, -X - run, Z, XE, Z + run, edge, 1); floor(t, -X - run, -Z, -X, Z, edge, 1); floor(t, X, -Z, XE, Z, edge, 1); k.b.put("turf", t); if (!reg) kerb(k, -X - 130, -Z - 46, XE, Z + 46, mul(STONE, 0.94));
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
    if (!island && !fresh) { const c1 = mul(tint(rgb("#7DB457"), rgb("#FFFFFF"), 0.5), 0.8), c2 = rgb("#F2B33D"); for (let x = -8; x <= 8; x++) if (x) L(x, -5, x, 5, 2.2, 2.3, c1); for (let y = -5; y <= 5; y++) if (y) L(-8, y, 8, y, 2.2, 2.3, c1); L(0, -5, 0, 5, 8, 2.8, c2); L(-8, 0, 8, 0, 8, 2.8, c2); } k.b.put("paint", l);
    into(k, goal(reg), [-X, 1, 0], 0); into(k, goal(reg), [X, 1, 0], 180);
    for (const [a, b] of [[-8, -5], [8, -5], [8, 5], [-8, 5]]) { const [x, z] = P(a, b), c = flat(), h = reg ? 150 : 74; k.b.put("paint", tube([[x, 0, z], [x, h, z]], reg ? 3.2 : 1.8, LINE, { nu: 8, nv: 2 })); c.quad([x, h, z], [x + (reg ? 54 : 30), h - 8, z], [x + (reg ? 54 : 30), h - 8, z], [x, h - 18, z], GOLD, { out: [0, 0, 1] }); const g = c.done(); for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = (g.p[i * 3] - x) / 60; g.t[i * 2 + 1] = (g.p[i * 3] - x) / 98; } k.flags.push(g); }
    if (reg) {
        bowl(k, A, X, Z);
        if (!island) { const shore = Math.max(X, Z) + 34 * M; span(k, shore - 40, shore + 42 * M, Z + 22 * M); }
    } else {
        const bz = -Z - 40; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 214, u = A.slogans[i % A.slogans.length], f = flat(); f.beam([x, 21, bz - 3], turned(WORLD, [-6, 0, 0]), [105, 21, 2], NV, 0.8); k.b.put("paint", f); pic(k.faces, u, [x - 103, 2, bz + 1.6], [x + 103, 2, bz + 1.6], [x + 103, 40, bz - 2.6], [x - 103, 40, bz - 2.6], [0, 0, 1]); }
        stands(k, -230, -Z - 84, 0, 380); stands(k, 230, -Z - 84, 0, 380); for (const e of [1, -1]) flood(k, e * (X - 30), -Z - 74, -e * 52); for (let i = 0; i < 4; i++) k.b.put("smooth", lathe([560 + i * 16, 1, Z + 24], [[9, 0], [9, 1.6], [6, 2], [1.6, 17], [0, 17.4]], rgb("#F07A2A"), { nu: 14 }));
    }
    if (island) return k; k.plants = reg ? [] : [["palm", -560, -Z - 300, 200], ["palm", 570, -Z - 320, 210], ["palm", 0, -Z - 330, 190], ["palm", -980, -300, 190], ["palm", 1000, -360, 200], ...[-520, 520].map((x) => ["shrub", x, -Z - 90, 18]), ...[-470, 470].map((x) => ["flower", x, -Z - 92, 16])]; return k;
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
    const k = kit(); into(k, field(A, true), [0, 0, 8 * U.field - 5 * U.keeper], -90);
    if (A.reg) { const w = flat(); floor(w, -16000, -16000, 16000, 16000, rgb(A.night ? "#0C2A44" : "#1E6A94"), -16, 1800); k.b.put("glass", w); k.plants = []; return k; }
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

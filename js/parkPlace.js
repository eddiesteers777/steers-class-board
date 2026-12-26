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

const kit = () => ({ b: bag(), faces: [], flags: [], plants: [], ground: null });
/** Kit q into kit k, turned yaw degrees and moved to o. */
function into(k, q, o, yaw = 0) { const F = turned(WORLD, [0, yaw, 0]); k.b.by.solid.push(...q.b.by.solid.map((g) => moved(g, o, F))); k.b.by.lamp.push(...q.b.by.lamp.map((g) => G.place(g, o, F))); k.faces.push(...q.faces.map((g) => moved(g, o, F))); k.flags.push(...q.flags.map((g) => moved(g, o, F))); if (q.pitch) { const p = moved(q.pitch, o, F); k.pitch = k.pitch ? G.merge([k.pitch, p]) : p; } if (q.grid) { const p = moved(q.grid, o, F); k.grid = k.grid ? G.merge([k.grid, p]) : p; } if (q.shore) k.shore = moved(q.shore, o, F); if (q.lawn) k.lawn = moved(q.lawn, o, F); }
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
    const crowd = () => names.put(1920, 720, (c, w, h) => {
        c.fillStyle = "#1A2436"; c.fillRect(0, 0, w, h);
        const shirts = ["#F2B33D", "#F7F4EC", "#1E4FA8", "#D44538", "#2F7AD6", "#E8F0FA", "#E07A3A", "#2E8A52", "#0B1C3A", "#F0C14A", "#FFF8EA", "#173F86", "#A33D55", "#D5E6F6", "#F4F1EA", "#C94B3A"];
        const skins = ["#F6DCC0", "#E8C09A", "#C9926A", "#8D5A3C", "#F8E6D0", "#A86B45", "#6E432C", "#D7A57A"];
        const hairs = ["#1A120C", "#3B2A1A", "#6B4A28", "#C4A46A", "#2C2420", "#8A6232", "#4A3020", "#E6D3A4"];
        const rows = 5, cols = 14, rowH = h / rows, colW = w / cols;
        for (let r = 0; r < rows; r++) {
            const y = h - (r + 1) * rowH;
            c.fillStyle = r % 2 ? "#6A655C" : "#787268"; c.fillRect(0, y + rowH * 0.78, w, rowH * 0.22);
            c.fillStyle = "#121A28"; c.fillRect(0, y + rowH * 0.74, w, 5);
            for (let i = 0; i < cols; i++) {
                const x = i * colW, seed = (i * 47 + r * 91 + 17) % 211;
                const cx = x + colW * 0.5 + ((seed % 5) - 2) * 2.2;
                if ((i * 3 + r) % 11 === 4) { c.fillStyle = "#9A9488"; c.fillRect(x + 4, y, colW - 8, rowH); c.fillStyle = "#D5CFC2"; c.fillRect(x + colW * 0.46, y + 10, 7, rowH - 20); continue; }
                const block = ((i / 4) | 0) + ((r / 2) | 0) * 2, empty = seed % 17 === 0;
                c.fillStyle = block % 3 === 0 ? "#C4A15A" : block % 3 === 1 ? "#E7E0D2" : "#1C4A96";
                c.fillRect(x + 6, y + rowH * 0.56, colW - 12, rowH * 0.2);
                c.fillStyle = "#0E1624"; c.fillRect(x + 10, y + rowH * 0.48, colW - 20, rowH * 0.1);
                if (empty) continue;
                const shirt = shirts[seed % shirts.length], skin = skins[(seed * 3) % skins.length], hair = hairs[(seed * 5) % hairs.length];
                const stand = seed % 6 === 0, headY = y + rowH * (stand ? 0.22 : 0.28), bodyTop = y + rowH * (stand ? 0.36 : 0.42);
                c.fillStyle = shirt;
                c.beginPath(); c.ellipse(cx, y + rowH * 0.64, colW * 0.42, rowH * 0.2, 0, 0, TAU); c.fill();
                c.fillRect(cx - colW * 0.32, bodyTop, colW * 0.64, rowH * 0.28);
                c.fillStyle = skin; c.fillRect(cx - colW * 0.08, bodyTop - rowH * 0.08, colW * 0.16, rowH * 0.12);
                c.beginPath(); c.arc(cx, headY, rowH * 0.2, 0, TAU); c.fill();
                c.fillStyle = hair; c.beginPath(); c.arc(cx, headY - rowH * 0.04, rowH * 0.2, Math.PI, TAU); c.fill();
                c.fillStyle = shirt;
                if (stand) { c.fillRect(cx - colW * 0.46, bodyTop + 4, colW * 0.14, rowH * 0.26); c.fillRect(cx + colW * 0.32, bodyTop + 4, colW * 0.14, rowH * 0.26); }
                else if (seed % 4 === 0) c.fillRect(cx + colW * 0.28, bodyTop + 6, colW * 0.14, rowH * 0.24);
            }
        }
    });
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
    const steel = rgb("#5A6474"), dark = rgb("#1A2333");
    q.b.put("stone", lathe([0, 0, 0], [[52, 0], [52, 12], [28, 22], [18, 36]], rgb("#7A766E"), { nu: 12 }));
    q.b.put("metal", lathe([0, 0, 0], [[20, 18], [16, 80], [12, h * 0.55], [9, h - 28]], steel, { nu: 12 }));
    for (let y = 90; y < h - 50; y += 120) { const r = 15 - (y / h) * 5; f.beam([0, y, 0], WORLD, [r, 2.1, r], steel, 0.25); }
    q.b.put("paint", f);
    const bank = flat(); bank.beam([0, h + 4, 10], WORLD, [108, 42, 12], dark, 0.8); bank.beam([0, h + 4, 22], WORLD, [102, 36, 2.4], rgb("#0C1422"), 0.3); q.b.put("metal", bank);
    for (let i = -2; i <= 2; i++) for (const y of [-18, 2, 20]) q.b.put("lamp", ell([i * 36, h + 4 + y, 26], [13, 11, 4.2], tint(WARM, CREAM, 0.72), { nu: 10, nv: 7 }));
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
        if (!A.crowd) {
            const cuts = [-len / 2 + 14, ...aisles, len / 2 - 14];
            for (let s = 0; s < cuts.length - 1; s++) {
                const a0 = cuts[s] + (s ? aisleW / 2 : 0), a1 = cuts[s + 1] - (s < cuts.length - 2 ? aisleW / 2 : 0); if (a1 - a0 < 24) continue;
                const mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
                seat.beam([mid, y + 5, zz + 9], WORLD, [half, 3.1, 8], i % 6 === 0 ? SEATA : SEATN, 0.2);
                seat.beam([mid, y + 15, zz - 1], WORLD, [half, 7.2, 2.1], mul(SEATN, 0.82), 0.18);
            }
        }
        for (const ax of aisles) conc.beam([ax, y + 1, zz - run / 2], WORLD, [aisleW / 2, 3.2, run / 2], rgb("#A39E94"), 0.2);
    }
    conc.beam([0, top / 2, back - 24], WORLD, [len / 2 + 16, top / 2, 16], BOWL, 0.65);
    trim.beam([0, top - 8, back - 40], WORLD, [len / 2 + 18, 4, 3], rgb("#F2B33D"), 0.22);
    for (const s of [-1, 1]) conc.beam([s * (len / 2 + 7), top / 2, (back + 24) / 2], WORLD, [8, top / 2, (24 - back) / 2], BOWL2, 0.45);
    for (let x = -len / 2 + 48; x < len / 2 - 24; x += 160) conc.beam([x, top / 2, back - 42], WORLD, [7, top / 2 - 8, 5], rgb("#0E1830"), 0.2);
    q.b.put("paint", conc, seat, trim);
    if (A.crowd) {
        const span = len - 32, yA = wall + 6, yB = top - 4, zA = 18, zB = 18 - (rows * run - 8);
        const ny = Math.max(1, Math.round(rows / 5)), tileR = Math.hypot(yB - yA, zB - zA) / ny, tileW = tileR * (1920 / 720);
        const nx = Math.max(1, Math.round(span / tileW));
        for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) {
            const x0 = -len / 2 + 16 + (span * ix) / nx, x1 = -len / 2 + 16 + (span * (ix + 1)) / nx;
            const y0 = yA + ((yB - yA) * iy) / ny, y1 = yA + ((yB - yA) * (iy + 1)) / ny;
            const z0 = zA + ((zB - zA) * iy) / ny, z1 = zA + ((zB - zA) * (iy + 1)) / ny;
            const uv = (ix + iy) % 2 ? { u0: A.crowd.u1, u1: A.crowd.u0, v0: A.crowd.v0, v1: A.crowd.v1 } : A.crowd;
            pic(q.faces, uv, [x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], [0, 0.42, 1]);
        }
    }
    if (roofOn) {
        const roof = flat(), ribs = flat(), under = flat(), yR = top + 56, zF = back + rows * run * 0.78, zB = back - 140, zM = (zF + zB) / 2, d = (zF - zB) / 2, tilt = turned(WORLD, [-8, 0, 0]);
        roof.beam([0, yR, zM], tilt, [len / 2 + 22, 14, d], rgb("#D5DCE4"), 0.45);
        under.beam([0, yR - 16, zM], tilt, [len / 2 + 14, 3.4, d - 10], rgb("#0C1422"), 0.28);
        roof.beam([0, yR - 4, zF + 4], WORLD, [len / 2 + 26, 28, 9], rgb("#081B45"), 0.32);
        roof.beam([0, yR + 18, zF + 4], WORLD, [len / 2 + 26, 3.4, 8], rgb("#C9A227"), 0.2);
        const nRib = Math.max(6, Math.round(len / 220));
        for (let i = 0; i <= nRib; i++) { const rx = -len / 2 + (len * i) / nRib; ribs.beam([rx, yR + 12, zM], tilt, [4, 3, d - 8], rgb("#EEF2F6"), 0.18); }
        q.b.put("metal", roof, ribs); q.b.put("paint", under);
        for (const s of [-len / 2 + 48, -len / 6, len / 6, len / 2 - 48]) q.b.put("metal", tube([[s, 0, back - 18], [s, yR - 20, back - 18], [s, yR - 8, zB + 18]], 8.4, IRON, { nu: 8, nv: 4 }));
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
            const q = kit(), f = flat(), face = 74, n = Math.max(1, Math.round(len / (face * 1920 / 160)));
            f.beam([0, 34, -8], WORLD, [len / 2 + 8, 34, 10], rgb("#0B1730"), 0.6);
            f.beam([0, 70, -8], WORLD, [len / 2 + 10, 3, 12], rgb("#F2B33D"), 0.25);
            q.b.put("paint", f);
            for (let i = 0; i < n; i++) { const x0 = -len / 2 + (len * i) / n, x1 = -len / 2 + (len * (i + 1)) / n; pic(q.faces, A.led, [x0 + 4, 12, 3], [x1 - 4, 12, 3], [x1 - 4, 12 + face, 3], [x0 + 4, 12 + face, 3], [0, 0, 1]); }
            into(k, q, [x, 0, z], yaw);
        };
        board(0, -(Z + 4.6 * M), 0, X * 2 - 40); board(0, Z + 4.6 * M, 180, X * 2 - 40); board(-(X + 4.6 * M), 0, 90, Z * 2 - 20); board(X + 4.6 * M, 0, -90, Z * 2 - 20);
    }
    {
        const q = kit(), f = flat(), wood = flat();
        for (const s of [-1, 1]) {
            const x = s * 300, z = Z + 3.1 * M;
            f.beam([x, 8, z], WORLD, [168, 8, 52], rgb("#6E6A64"), 0.4);
            f.beam([x, 52, z + 46], WORLD, [168, 44, 6], rgb("#1A2744"), 0.4);
            for (const e of [-1, 1]) f.beam([x + e * 162, 52, z], WORLD, [6, 44, 52], rgb("#243656"), 0.35);
            f.beam([x, 100, z + 4], WORLD, [176, 5, 58], rgb("#D5DEE8"), 0.35);
            f.beam([x, 94, z - 50], WORLD, [176, 8, 4], rgb("#081B45"), 0.3);
            wood.beam([x, 28, z + 10], WORLD, [140, 4, 10], CEDAR, 0.3);
            wood.beam([x, 42, z + 22], WORLD, [140, 10, 3], mul(CEDAR, 0.85), 0.25);
        }
        q.b.put("paint", f); q.b.put("wood", wood); into(k, q, [0, 0, 0], 0);
    }
    if (A.score) {
        const q = kit(), z = farZ - 22 * 50 + 40, y0 = 74 + 22 * 27 + 70, f = flat(), m = flat();
        f.beam([0, y0 + 188, z], WORLD, [560, 200, 18], rgb("#071428"), 0.8);
        m.beam([-520, y0 - 8, z], WORLD, [14, 42, 14], rgb("#4A5568"), 0.4);
        m.beam([520, y0 - 8, z], WORLD, [14, 42, 14], rgb("#4A5568"), 0.4);
        q.b.put("paint", f); q.b.put("metal", m);
        pic(q.faces, A.score, [-520, y0 + 10, z + 20], [520, y0 + 10, z + 20], [520, y0 + 368, z + 20], [-520, y0 + 368, z + 20], [0, 0, 1]);
        into(k, q, [0, 0, 0], 0);
    }
    {
        const q = kit(), f = flat(), z = farZ + 18;
        f.beam([0, 78, z - 36], WORLD, [78, 78, 28], rgb("#0B1220"), 0.5);
        f.beam([-86, 86, z], WORLD, [10, 86, 22], rgb("#6E6A64"), 0.4);
        f.beam([86, 86, z], WORLD, [10, 86, 22], rgb("#6E6A64"), 0.4);
        f.beam([0, 168, z - 8], WORLD, [100, 8, 30], rgb("#081B45"), 0.35);
        f.beam([0, 178, z - 8], WORLD, [104, 3, 32], rgb("#F2B33D"), 0.22);
        q.b.put("paint", f); into(k, q, [0, 0, 0], 0);
    }
    for (const [x, z, yaw] of [[-(X + 20 * M), -(Z + 18 * M), 40], [X + 20 * M, -(Z + 18 * M), -40], [-(X + 20 * M), Z + 16 * M, 140], [X + 20 * M, Z + 16 * M, -140]]) flood(k, x, z, yaw, 980, true);
}
/** Stadium island: rounded shore like the fair and the Arcade (js/fairPlan.js landD, js/coastMap.js heightAt). */
const ISLE = { hx: 6400, hz: 5200, r: 1680 }, SEA = -46;
const landD = (x, z) => { const qx = Math.abs(x) - (ISLE.hx - ISLE.r), qz = Math.abs(z) - (ISLE.hz - ISLE.r), b = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r; return b + 22 * Math.sin(x * 0.0048 + z * 0.0036) + 11 * Math.sin(x * 0.013 - z * 0.011 + 1.3); };
const heightAt = (d) => (d < -78 ? 0 : d < 34 ? -58 * Math.pow((d + 78) / 112, 1.6) : -58 - (d - 34) * 0.9);
const rim = (a, d) => { const dx = Math.sin(a), dz = Math.cos(a); let lo = 0, hi = 9800; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (landD(dx * m, dz * m) < d) lo = m; else hi = m; } return [dx * lo, dz * lo]; };
const shoreX = (z, d = 0) => { let lo = 0, hi = 9800; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (landD(m, z) < d) lo = m; else hi = m; } return lo; };
function piling(k, x, z, top, r = 6.2) { k.b.put("wood", tube([[x, SEA - 40, z], [x, SEA + 16, z], [x, top, z]], r, (u, v) => (v < 0.68 ? mul(tint(POST, rgb("#3F4A3C"), 0.5), 0.6) : mul(POST, 0.86)), { nu: 8, nv: 4, caps: false })); for (let i = 0; i < 3; i++) k.b.put("rope", ring([x, top - 5 - i * 2.3, z], WORLD, r + 0.7, 1.15, ROPE, { nu: 4, nv: 10 })); }
/** Turf, beach, wet sand, rock under the water, as js/fairLand.js and js/coastLand.js lay an island. */
function isle(k, night) {
    const SAND = rgb("#D3B88C"), nu = 80, rows = [-640, -220, -78, -50, -24, 0, 16, 34, 62, 108], sandyOf = (x, z, d) => clamp((d + 142 + 12 * Math.sin(x * 0.031) * Math.sin(z * 0.027)) / 52, 0, 1);
    const at = (u, d) => { const a = TAU * u, [x, z] = rim(a, d), dune = smooth(clamp((d + 150) / 60, 0, 1)) * smooth(clamp((-10 - d) / 40, 0, 1)) * (2.2 * Math.sin(x * 0.041 + 2 * Math.sin(z * 0.017)) * Math.sin(z * 0.047) + 1.5 * Math.sin(x * 0.09 - z * 0.07)); return [x, heightAt(d) + dune, z, sandyOf(x, z, d)]; };
    const g = ground(nu, rows.length - 1, (u, v) => { const i = v * (rows.length - 1), i0 = Math.min(rows.length - 2, i | 0), t = i - i0, A = at(u, rows[i0]), B = at(u, rows[i0 + 1]); return [mixN(A[0], B[0], t), mixN(A[1], B[1], t), mixN(A[2], B[2], t)]; }, SAND, { round: true, flip: true, keep: "all" });
    g.b = new Float32Array(g.p.length / 3).map((_, i) => { const j = Math.floor(i / (nu + 1)), u = (i % (nu + 1)) / nu, d = rows[Math.min(rows.length - 1, j)], [x, , z] = rim(TAU * u, d); return sandyOf(x, z, d); });
    k.b.put("land", g);
    const cap = ground(nu, 1, (u, v) => { if (!v) return [0, -8, 0]; const [x, z] = rim(TAU * u, -78); return [x, -8, z]; }, rgb(night ? "#2A6230" : "#3A7438"), { round: true, flip: true, keep: "all" });
    k.lawn = cap; k.shore = g;
    const foam = flat(); for (let i = 0; i < nu; i++) { const a0 = rim(TAU * i / nu, 18), a1 = rim(TAU * (i + 1) / nu, 18), b0 = rim(TAU * i / nu, 52), b1 = rim(TAU * (i + 1) / nu, 52); foam.quad([a0[0], SEA + 2, a0[1]], [a1[0], SEA + 2, a1[1]], [b1[0], SEA + 2, b1[1]], [b0[0], SEA + 2, b0[1]], rgb(night ? "#8AA4B4" : "#E7F3F6"), { out: [0, 1, 0] }); } k.b.put("smooth", foam);
    const rnd = dice(19); for (let i = 0, n = 0; i < 42 && n < 900; n++) { const a = rnd() * TAU, d = -36 + rnd() * 70, [x, z] = rim(a, d); if (Math.abs(z - (5 * U.field + 22 * 60)) < 220 && x > 0) continue; const r = (10 + rnd() ** 2 * 28) * (rnd() > 0.7 ? 0.55 : 1); k.b.put("rock", boulder(x, heightAt(landD(x, z)) - r * 0.12, z, r, rnd, undefined, [8, 6])); i++; }
}
/** A walking pier from the stadium island out over the water, boards on posts, wide enough for a class. */
function span(k, x0, x1, z) {
    const deck = flat(), rail = flat(), wide = 186, r = dice(7), worn = (q) => mul(q > 0.93 ? tint(CEDAR, CREAM, 0.12) : tint(CEDAR, rgb("#A59C90"), clamp(q * 0.9, 0.1, 0.75)), 0.78 + 0.28 * q);
    const n = Math.max(8, Math.round((x1 - x0) / 18));
    for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; deck.beam([x, 7.2, z], WORLD, [(x1 - x0) / n / 2 - 0.45, 1.8, wide], worn(r()), 0.5, { low: false }); }
    for (const s of [-1, 0, 1]) timber(deck, [x0, -2, z + s * (wide - 10)], [x1, -2, z + s * (wide - 10)], 3.6, 5.4, mul(POST, 0.7), 0.5, { ends: false });
    const posts = Math.max(5, Math.round((x1 - x0) / 220));
    for (let i = 0; i <= posts; i++) { const x = x0 + ((x1 - x0) * i) / posts; for (const s of [-1, 1]) { piling(k, x, z + s * (wide - 12), 6, 6.4); rail.beam([x, 52, z + s * (wide - 8)], WORLD, [3.6, 46, 3.6], mul(POST, 0.92), 0.4, { low: false }); } }
    for (const s of [-1, 1]) { rail.beam([(x0 + x1) / 2, 96, z + s * (wide - 8)], WORLD, [(x1 - x0) / 2, 3.2, 3.4], rgb("#E8E0D0"), 0.3); rail.beam([(x0 + x1) / 2, 62, z + s * (wide - 8)], WORLD, [(x1 - x0) / 2, 2.2, 2.4], mul(POST, 1.05), 0.25); }
    k.b.put("wood", deck); k.b.put("wood", rail);
    for (let i = 1; i < posts; i += 2) { const x = x0 + ((x1 - x0) * i) / posts; k.b.put("metal", tube([[x, 8, z - wide + 14], [x, 128, z - wide + 14]], 3.4, IRON, { nu: 8, nv: 3 })); k.b.put("lamp", ell([x, 136, z - wide + 14], [11, 12, 11], tint(WARM, CREAM, 0.55), { nu: 10, nv: 7 })); }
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
    const a1 = rgb(night ? "#3F8A3C" : reg ? "#3A7A38" : "#6FA648"), a2 = rgb(night ? "#387C36" : reg ? "#346E34" : "#558C36"), edge = rgb(night ? "#3A7A38" : reg ? "#356E34" : "#5B9040"), P = (x, y) => at("field", [x, y]);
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
        bowl(k, A, X, Z);
        if (!island) {
            const z = Z + 22 * M, x0 = shoreX(z, -28); span(k, x0 - 80, x0 + 92 * M, z);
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
    if (island) return k; k.plants = reg ? [[-5200, -3600, 240], [-4980, -3380, 210], [5400, -3400, 230], [5180, -3620, 200], [-5600, 2800, 250], [-5380, 3020, 210], [5000, 3900, 220], [4780, 3680, 190], [-1800, -4700, 230], [-1560, -4520, 200], [2200, 4550, 240], [2440, 4360, 205], [-4800, 800, 225], [-5020, 1040, 195], [6100, -400, 235], [5860, -180, 200], [-3600, -4300, 210], [3400, -4400, 220], [-3900, 4300, 215], [2800, 4400, 200], [-5600, -1200, 230], [5600, 1400, 225], [-2400, -4550, 180], [900, 4480, 175], [-4550, -2100, 190], [4700, 2400, 185]].map(([x, z, h]) => ["palm", x, z, h]).concat([[-4200, -3000, 150], [4300, -2800, 160], [-4000, 3100, 145], [3900, 3300, 155], [-1500, 4200, 140], [1600, -4300, 150]].map(([x, z, h]) => ["tree", x, z, h])).concat([[-3000, -3900, 28], [3000, -3900, 28], [-3000, 3900, 28], [3000, 3900, 28], [-4700, 2200, 24], [4700, -2200, 24], [-2100, -4000, 22], [2300, 4100, 22]].map(([x, z, h]) => ["shrub", x, z, h])) : [["palm", -560, -Z - 300, 200], ["palm", 570, -Z - 320, 210], ["palm", 0, -Z - 330, 190], ["palm", -980, -300, 190], ["palm", 1000, -360, 200], ...[-520, 520].map((x) => ["shrub", x, -Z - 90, 18]), ...[-470, 470].map((x) => ["flower", x, -Z - 92, 16])]; return k;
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

/* ==========================================
   Anchor Board — Harbor Glass: drawing a window (js/glassArt.js holds it) on any canvas: a student's pane, the board's wall,
   the Remote's small pictures. One drawing for every place. Dec 23 2026.
   Strokes are drawn in the pane's own units (1000 across) and repeated with the canvas's own transform, so 48 copies cost one path.
   Colors here are the glass itself, the students' paint; everything round the glass uses the page's colors.
========================================== */
import { getStroke } from "./vendor/perfect-freehand.js";
import * as A from "./glassArt.js?v=1";

/** The brass ring (art/glass/ring.webp): its hole is this much of the picture's width (tools/raidart/glass.py HOLE). */
export const RING = 0.87;
const M = A.MID, TAU = Math.PI * 2, cache = new WeakMap();
const mix = (n) => { let r = (n * 2654435761) >>> 0 || 1; return () => (r = (Math.imul(r ^ (r >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296; };

/* ---------- lines ---------- */
/** A smooth path through the points (curves through the midpoints). */
function smooth(p, close) {
    const q = new Path2D(), n = p.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (n < 3) { p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); if (close) q.closePath(); return q; }
    if (close) { const s = mid(p[n - 1], p[0]); q.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const m = mid(p[i], p[(i + 1) % n]); q.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); } q.closePath(); return q; }
    q.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n - 1; i++) { const m = i === n - 2 ? p[n - 1] : mid(p[i], p[i + 1]); q.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); } return q;
}
/** Points every `gap` units along the line, with the way it is heading: [x, y, angle]. */
function along(p, gap) {
    const out = []; let left = 0; if (p.length === 1) return [[p[0][0], p[0][1], 0]];
    for (let i = 1; i < p.length; i++) { const [x1, y1] = p[i - 1], [x2, y2] = p[i], L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1); let d = left; for (; d < L; d += gap) out.push([x1 + ((x2 - x1) * d) / L, y1 + ((y2 - y1) * d) / L, a]); left = d - L; } return out.slice(0, 160);
}
/** The curve through sparse points, as more points (Catmull-Rom), so brushes that follow the line stay round. */
function round(p) { if (p.length < 3) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.min(10, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 12))); for (let j = 1; j <= n; j++) { const t = j / n, u = t * t, v = u * t; o.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } } return o; }
const blob = (o) => { const n = o.length; return n < 3 ? null : smooth(o, true); };
function penPath(p, w) { if (p.length === 1 || p.every((q) => q[0] === p[0][0] && q[1] === p[0][1])) { const q = new Path2D(); q.arc(p[0][0], p[0][1], w / 2, 0, TAU); return q; } return blob(getStroke(p, { size: w * 1.15, thinning: 0.32, smoothing: 0.6, streamline: 0.35, simulatePressure: true, last: true, start: { cap: true }, end: { cap: true } })) || smooth(p); }
function ribbonPath(p, w) { const l = [], r = [], q = along(p, 7); q.forEach(([x, y, a], i) => { const e = Math.min(1, i / 5, (q.length - 1 - i) / 5), h = Math.max(1.2, w * 0.5 * (0.14 + 0.86 * Math.abs(Math.sin(a - 0.7))) * (0.25 + 0.75 * e)), nx = Math.cos(0.7 + Math.PI / 2) * 0.35 - Math.sin(a) * 0.65, ny = Math.sin(0.7 + Math.PI / 2) * 0.35 + Math.cos(a) * 0.65, L = Math.hypot(nx, ny) || 1; l.push([x + (nx / L) * h, y + (ny / L) * h]); r.push([x - (nx / L) * h, y - (ny / L) * h]); }); return l.length > 2 ? blob(l.concat(r.reverse())) : penPath(p, w * 0.5); }
const starPath = (q, x, y, r, a) => { for (let i = 0; i < 8; i++) { const R = i % 2 ? r * 0.3 : r, b = a + (i * Math.PI) / 4; q[i ? "lineTo" : "moveTo"](x + Math.cos(b) * R, y + Math.sin(b) * R); } q.closePath(); };
const leafPath = (q, x, y, L, a) => { const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + (c * u - s * v) * L, y + (s * u + c * v) * L], e = at(1, 0), p1 = at(0.35, 0.42), p2 = at(0.35, -0.42); q.moveTo(x, y); q.quadraticCurveTo(p1[0], p1[1], e[0], e[1]); q.quadraticCurveTo(p2[0], p2[1], x, y); q.closePath(); };

/** A stroke's shapes, made once: { body, shine, lead, box }. */
function shapes(s) {
    const hit = cache.get(s); if (hit && hit.n === s.p.length) return hit; const B = A.brushOf(s.b), w = B.w[s.w], raw = s.p, p = round(raw), o = { n: raw.length, w, body: null, shine: null, veins: null };
    const xs = raw.map((q) => q[0]), ys = raw.map((q) => q[1]), pad = s.b === "g" ? 0 : w / 2; o.box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    if (s.b === "g") { o.body = smooth(p, true); o.shine = o.body; }
    else if (s.b === "p") { o.body = penPath(p, w); o.shine = penPath(p, Math.max(1.6, w * 0.26)); }
    else if (s.b === "r") { o.body = ribbonPath(p, w); o.shine = smooth(p); }
    else if (s.b === "b") { o.body = new Path2D(); o.shine = new Path2D(); along(p, w * 1.06).forEach(([x, y], i) => { const r = w * (i % 3 === 1 ? 0.5 : 0.36); o.body.moveTo(x + r, y); o.body.arc(x, y, r, 0, TAU); o.shine.moveTo(x - r * 0.3 + r * 0.26, y - r * 0.34); o.shine.arc(x - r * 0.3, y - r * 0.34, r * 0.26, 0, TAU); }); }
    else if (s.b === "s") { o.body = new Path2D(); o.shine = new Path2D(); const R = mix(Math.round(raw[0][0] * 7 + raw[0][1] * 13) + raw.length); along(p, Math.max(9, w * 0.2)).forEach(([x, y]) => { const a = R() * TAU, d = Math.sqrt(R()) * w * 0.5, r = 2 + R() * R() * w * 0.17, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (r > w * 0.055) { starPath(o.body, X, Y, r * 1.5, R()); o.shine.moveTo(X + r * 0.24, Y); o.shine.arc(X, Y, r * 0.24, 0, TAU); } else { o.body.moveTo(X + r * 0.6, Y); o.body.arc(X, Y, r * 0.6, 0, TAU); } }); }
    else { o.body = penPath(p, w * 0.2); o.veins = new Path2D(); const q = along(p, w * 0.62); q.forEach(([x, y, a], i) => { if (!i) return; const e = 0.55 + 0.45 * Math.min(1, (q.length - i) / 4), side = i % 2 ? 1 : -1, b = a + side * 0.85, L = w * e; leafPath(o.body, x, y, L, b); o.veins.moveTo(x, y); o.veins.lineTo(x + Math.cos(b) * L * 0.75, y + Math.sin(b) * L * 0.75); }); if (q.length) { const z = q[q.length - 1]; leafPath(o.body, z[0], z[1], w * 0.6, z[2]); } }
    cache.set(s, o); return o;
}
function paintOf(ctx, s, box) {
    const c = A.COLORS[s.c], [x0, y0, x1, y1] = box, l = c.c.length; let g;
    if (l === 2) { g = ctx.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.35, y1); g.addColorStop(0, c.c[0]); g.addColorStop(1, c.c[1]); return g; }
    /* the won colors run across the whole pane, so a small stroke and its neighbor shimmer together */
    const big = Math.max(x1 - x0, y1 - y0), k = c.won === "gold" ? 210 : 420; if (big > k) { g = ctx.createLinearGradient(x0, y0, x1, y1); } else g = ctx.createLinearGradient(x0, y0, x0 + k * 0.8, y0 + k * 0.6);
    const reps = big > k * 1.6 && c.won === "gold" ? 3 : 1; for (let r = 0; r < reps; r++) c.c.forEach((h, i) => g.addColorStop(Math.min(1, (r + i / (l - 1)) / reps), h)); return g;
}
let grain = null;
/** The ripple in old glass: a small soft pattern, made once. */
function ripple(ctx) {
    if (!grain) { grain = document.createElement("canvas"); grain.width = grain.height = 128; const g = grain.getContext("2d"), R = mix(77); for (let i = 0; i < 70; i++) { const x = R() * 128, y = R() * 128, r = 5 + R() * 16; for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); const v = R() > 0.5 ? "255,255,255" : "6,14,44"; q.addColorStop(0, "rgba(" + v + ",.16)"); q.addColorStop(1, "rgba(" + v + ",0)"); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } }
    return ctx.createPattern(grain, "repeat");
}
/** One stroke, once, in the pane's units. */
function one(ctx, s, o, paint) {
    if (s.b === "g") {
        ctx.globalAlpha = 0.9; ctx.fillStyle = paint; ctx.fill(o.body, "evenodd"); ctx.globalAlpha = 1; ctx.fillStyle = ripple(ctx); ctx.fill(o.body, "evenodd");
        ctx.lineJoin = "round"; ctx.lineWidth = o.w; ctx.strokeStyle = "#0B1433"; ctx.stroke(o.body); ctx.lineWidth = Math.max(1.4, o.w * 0.2); ctx.strokeStyle = "rgba(196,214,244,.42)"; ctx.stroke(o.body); return;
    }
    const dark = s.c === 8; if (s.b !== "s") { ctx.lineJoin = "round"; ctx.lineWidth = s.b === "p" ? 4 : 5; ctx.strokeStyle = dark ? "rgba(150,176,224,.3)" : "rgba(7,14,40,.62)"; ctx.stroke(o.body); }
    ctx.fillStyle = paint; ctx.fill(o.body);
    if (o.veins) { ctx.lineWidth = 1.8; ctx.strokeStyle = "rgba(8,20,48,.4)"; ctx.stroke(o.veins); return; }
    if (s.b === "r") { ctx.lineWidth = Math.max(1.4, o.w * 0.045); ctx.strokeStyle = dark ? "rgba(190,208,240,.35)" : "rgba(255,255,255,.55)"; ctx.stroke(o.shine); return; }
    ctx.fillStyle = dark ? "rgba(190,208,240,.32)" : "rgba(255,255,255,.62)"; ctx.fill(o.shine);
}
/** A stroke and all its copies. */
export function stroke(ctx, s, moves) {
    const o = shapes(s); if (!o.body) return; const paint = paintOf(ctx, s, o.box);
    for (const m of A.copiesOf(moves, s.m)) { ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); one(ctx, s, o, paint); ctx.restore(); }
}
/** Which stroke is under a point (any of its copies), the top one first. */
export function hit(ctx, a, x, y) {
    for (let i = a.strokes.length - 1; i >= 0; i--) { const s = a.strokes[i], o = shapes(s); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 26; let on = false; for (const m of A.copiesOf(a.moves, s.m)) { const d = m[0] * m[3] - m[1] * m[2]; if (!d) continue; const X = x - m[4], Y = y - m[5], u = (m[3] * X - m[2] * Y) / d, v = (-m[1] * X + m[0] * Y) / d; if ((s.b === "g" && ctx.isPointInPath(o.body, u, v, "evenodd")) || ctx.isPointInStroke(o.body, u, v)) { on = true; break; } } ctx.restore(); if (on) return i; } return -1;
}

/* ---------- the pane ---------- */
/** Bare glass: night outside, or lit from behind. lit: 0 to 1. */
export function pane(ctx, lit) {
    const g = ctx.createRadialGradient(M, M * 0.92, 20, M, M, M), L = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return "rgb(" + x.map((v, i) => Math.round(v + (y[i] - v) * lit)).join() + ")"; };
    g.addColorStop(0, L("#24468F", "#8CC6F2")); g.addColorStop(0.45, L("#1A3576", "#4A90DC")); g.addColorStop(0.8, L("#11255A", "#2559B4")); g.addColorStop(1, L("#0B1941", "#163C86")); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 1000);
    ctx.fillStyle = ripple(ctx); ctx.globalAlpha = 0.5; ctx.save(); ctx.scale(2.7, 2.7); ctx.fillRect(0, 0, 371, 371); ctx.restore(); ctx.globalAlpha = 1;
    ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(8,16,46," + (0.34 + 0.2 * lit) + ")"; ctx.beginPath(); for (let i = -1000; i <= 2000; i += 125) { ctx.moveTo(i, 0); ctx.lineTo(i + 625, 1000); ctx.moveTo(i, 0); ctx.lineTo(i - 625, 1000); } ctx.stroke();
}
let small = null;
/** Light through the glass: the drawing, blurred by shrinking it, added back on top. */
export function bloom(ctx, src, S, k) {
    if (!small) small = document.createElement("canvas"); const n = 72; small.width = small.height = n; const g = small.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, n, n);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.globalAlpha = 0.34 * k; ctx.drawImage(small, 0, 0, S, S); ctx.globalAlpha = 0.16 * k; const e = S * 0.05; ctx.drawImage(small, -e, -e, S + e * 2, S + e * 2); ctx.restore();
}
/** The drawing alone, on its own see-through canvas S pixels across. upto: only the first so many strokes. */
export function layer(a, S, upto = Infinity) { const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); g.scale(S / 1000, S / 1000); a.strokes.slice(0, upto).forEach((s) => stroke(g, s, a.moves)); return c; }
/** A whole window, S pixels across, in the canvas's corner: glass, drawing, light. */
export function picture(ctx, a, S, lit = 1, art = null) {
    ctx.save(); ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, TAU); ctx.clip(); ctx.save(); ctx.scale(S / 1000, S / 1000); pane(ctx, lit); ctx.restore(); const l = art || layer(a, S); ctx.drawImage(l, 0, 0, S, S); if (lit > 0) bloom(ctx, l, S, lit);
    const v = ctx.createRadialGradient(S / 2, S / 2, S * 0.36, S / 2, S / 2, S / 2); v.addColorStop(0, "rgba(4,9,30,0)"); v.addColorStop(1, "rgba(4,9,30," + (0.5 - 0.2 * lit) + ")"); ctx.fillStyle = v; ctx.fillRect(0, 0, S, S); ctx.restore();
}
/** The color a window throws on the wall round it. */
export function tint(a) { let r = 0, g = 0, b = 0, n = 0; a.strokes.forEach((s) => { if (s.c === 8) return; const h = A.COLORS[s.c].c, c = h[Math.floor(h.length / 2)], w = A.copiesOf(a.moves, s.m).length * (s.b === "g" ? 3 : 1); r += parseInt(c.slice(1, 3), 16) * w; g += parseInt(c.slice(3, 5), 16) * w; b += parseInt(c.slice(5, 7), 16) * w; n += w; }); return n ? [r / n, g / n, b / n].map(Math.round) : [140, 190, 240]; }

/** Shapes to trace, faint dots on the glass, for a student who wants a start. Each is in the pane's units, off to one side so moves have room to work. */
export const GUIDES = {
    fish: "M560 330C640 240 780 240 850 330C780 420 640 420 560 330ZM850 330L930 270L915 330L930 392ZM632 316a12 12 0 1 0 .1 0", leaf: "M520 460C540 300 660 200 840 180C830 350 720 460 520 460ZM520 460C620 380 720 290 800 220M610 385C620 340 625 320 620 290M690 320C740 325 765 320 790 310",
    moon: "M760 170A150 150 0 1 0 830 420A120 120 0 1 1 760 170Z", wave: "M190 640C290 640 300 500 410 500C520 500 530 610 460 620C420 625 410 580 440 565M300 700C420 700 470 660 560 660C650 660 700 700 810 690", drop: "M680 160C750 270 790 330 790 390A110 110 0 0 1 570 390C570 330 610 270 680 160ZM640 400a45 45 0 0 0 45 48",
    wing: "M520 470C560 330 700 210 890 190C850 250 840 280 850 300C800 300 780 330 780 350C730 350 710 380 712 400C660 400 640 430 640 446C600 450 560 460 520 470Z", petal: "M500 470C420 380 430 250 500 160C570 250 580 380 500 470ZM500 440C490 360 490 300 500 230", crown: "M580 420L560 230L640 310L700 190L760 310L840 230L820 420ZM580 380L822 380M700 250a14 14 0 1 0 .1 0", star: "M700 180L735 285L845 287L757 354L789 460L700 396L611 460L643 354L555 287L665 285Z", shell: "M700 440C560 420 550 230 700 200C850 230 840 420 700 440ZM700 440L700 205M700 440L632 222M700 440L768 222M700 440L590 270M700 440L810 270",
};
export function guide(ctx, k, on) { if (!GUIDES[k]) return; ctx.save(); ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.setLineDash([2, 14]); ctx.strokeStyle = "rgba(214,230,252," + 0.75 * on + ")"; ctx.stroke(new Path2D(GUIDES[k])); ctx.restore(); }

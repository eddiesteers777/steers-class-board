/* ==========================================
   Anchor Board — the Art Studio: the brushes (Dec 27 2026).
   Each tip is drawn once on a small canvas and stamped along the line. A Stroke takes the pen's points, smooths
   them into curves, and hands little pieces to the brush; the brush draws every mirror copy of each piece with the
   same random numbers, so the copies match. Nothing here reads pixels back while you draw (slow Chromebooks).

   Most brushes draw on a clear "wet" sheet that is put onto the layer when the pen lifts, so a line is one even
   strength even where it crosses itself. Blender, Knife and Eraser work on the layer itself (direct).
========================================== */
import { hexRgb, rgbHex, rgbHsv, hsvRgb, clamp } from "./artColor.js?v=1";
import { rng, apply } from "./artPixels.js?v=1";

const TAU = Math.PI * 2;
export const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

/* ---------- tips (white, made once; tinted copies are kept per color) ---------- */
const made = {};
const once = (key, fn) => made[key] || (made[key] = fn());
function tip(size, draw) { const c = canvas(size, size); draw(c.getContext("2d"), size); return c; }
const softTip = () => once("soft", () => tip(64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.6)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
function specks(g, n, count, r0, r1, a0, seed) {
    const r = rng(seed); g.fillStyle = "#fff";
    for (let i = 0; i < count; i++) { const t = r() * TAU, d = Math.sqrt(r()) * (n / 2 - r1); g.globalAlpha = a0 + r() * (1 - a0); g.beginPath(); g.arc(n / 2 + Math.cos(t) * d, n / 2 + Math.sin(t) * d, r0 + r() * (r1 - r0), 0, TAU); g.fill(); }
}
const pencilTips = () => once("pencil", () => [1, 2, 3].map((s) => tip(48, (g, n) => specks(g, n, 150, 1.2, 3.4, 0.3, s))));
const crayonTips = () => once("crayon", () => [4, 5, 6].map((s) => tip(64, (g, n) => specks(g, n, 230, 2, 5, 0.6, s))));
const chalkTips = () => once("chalk", () => [7, 8, 9, 10].map((s) => tip(64, (g, n) => { specks(g, n, 90, 1, 6, 0.2, s); specks(g, n, 120, 0.6, 2, 0.6, s + 20); })));
const washTips = () => once("wash", () => [11, 12, 13, 14].map((s) => tip(96, (g) => {
    const r = rng(s); g.fillStyle = "#fff"; g.beginPath();
    for (let i = 0; i <= 14; i++) { const t = i / 14 * TAU, d = 34 + r() * 13, x = 48 + Math.cos(t) * d, y = 48 + Math.sin(t) * d; i ? g.quadraticCurveTo(48 + Math.cos(t - 0.22) * (d + 4), 48 + Math.sin(t - 0.22) * (d + 4), x, y) : g.moveTo(x, y); }
    g.fill();
})));
const starTip = () => once("star", () => tip(48, (g) => {
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(24, 0); g.quadraticCurveTo(26.5, 21.5, 48, 24); g.quadraticCurveTo(26.5, 26.5, 24, 48); g.quadraticCurveTo(21.5, 26.5, 0, 24); g.quadraticCurveTo(21.5, 21.5, 24, 0); g.fill();
    g.beginPath(); g.arc(24, 24, 6, 0, TAU); g.fill();
}));
const tinted = new Map();
function tint(src, color) {
    let m = tinted.get(src); if (!m) tinted.set(src, m = new Map());
    let c = m.get(color);
    if (!c) { c = canvas(src.width, src.height); const g = c.getContext("2d"); g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); if (m.size > 40) m.clear(); m.set(color, c); }
    return c;
}
const shade = (hex, dv, dh = 0) => { const [h, s, v] = rgbHsv(hexRgb(hex)); return rgbHex(hsvRgb(h + dh, s * (dv > 0 ? 1 - dv * 0.8 : 1), clamp(v + dv, 0, 1))); };
const stamp = (S, img, x, y, d, alpha) => { const px = Math.round(x - d / 2), py = Math.round(y - d / 2), s = Math.max(1, Math.round(d)); S.each((g) => { g.globalAlpha = alpha; g.drawImage(img, px, py, s, s); }); S.mark(x, y, d / 2 + 1); };
const line = (S, a, b, w, color, alpha = 1) => { S.each((g) => { g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }); S.mark(a.x, a.y, w + 2); S.mark(b.x, b.y, w + 2); };

/* ---------- the brushes ----------
   size/min/max in picture pixels; op opacity 0-1; extra: the one more slider (0-1); seg(S, a, b) draws a short piece. */
export const BRUSHES = [
    { id: "pencil", name: "Pencil", size: 7, min: 2, max: 40, op: 0.95, taper: true, grain: "fine", extra: { label: "Grain", def: 0.55 },
        seg(S, a, b) { const tips = S.tips || (S.tips = pencilTips().map((t) => tint(t, S.color))); S.walk(a, b, Math.max(0.7, S.size * 0.12), (p) => stamp(S, tips[S.r() * 3 | 0], p.x + (S.r() - 0.5), p.y + (S.r() - 0.5), Math.max(1.5, p.w * 1.15), 0.5)); } },
    { id: "ink", name: "Ink pen", size: 7, min: 1, max: 40, op: 1, taper: true, extra: { label: "Thick to thin", def: 0.6 },
        seg(S, a, b) { line(S, a, b, Math.max(0.6, (a.w + b.w) / 2), S.color); } },
    { id: "nib", name: "Fancy pen", size: 20, min: 4, max: 70, op: 1, extra: { label: "Tip angle", def: 0.25 },
        seg(S, a, b) {
            const t = -S.extra * Math.PI, nx = Math.cos(t), ny = Math.sin(t), ha = a.w / 2, hb = b.w / 2;
            S.each((g) => { g.globalAlpha = 1; g.fillStyle = g.strokeStyle = S.color; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a.x - nx * ha, a.y - ny * ha); g.lineTo(a.x + nx * ha, a.y + ny * ha); g.lineTo(b.x + nx * hb, b.y + ny * hb); g.lineTo(b.x - nx * hb, b.y - ny * hb); g.closePath(); g.fill(); g.stroke(); });
            S.mark(a.x, a.y, ha + 3); S.mark(b.x, b.y, hb + 3);
        } },
    { id: "marker", name: "Marker", size: 24, min: 4, max: 90, op: 0.75, blend: "multiply",
        seg(S, a, b) { line(S, a, b, S.size, S.color); } },
    { id: "crayon", name: "Crayon", size: 22, min: 6, max: 80, op: 1, grain: "wax", extra: { label: "Paper show-through", def: 0.75 },
        seg(S, a, b) { const tips = S.tips || (S.tips = crayonTips().map((t) => tint(t, S.color))); S.walk(a, b, Math.max(1, S.size * 0.14), (p) => stamp(S, tips[S.r() * 3 | 0], p.x, p.y, p.w, 0.85)); } },
    { id: "chalk", name: "Chalk", size: 34, min: 8, max: 100, op: 0.95, grain: "coarse", extra: { label: "Scatter", def: 0.35 },
        seg(S, a, b) {
            const tips = S.tips || (S.tips = chalkTips().map((t) => tint(t, S.color))), k = S.extra;
            S.walk(a, b, Math.max(1.5, S.size * 0.16), (p) => { const j = p.w * k * 0.7; stamp(S, tips[S.r() * 4 | 0], p.x + (S.r() - 0.5) * j, p.y + (S.r() - 0.5) * j, p.w * (0.75 + S.r() * 0.4), 0.55); });
        } },
    { id: "water", name: "Watercolor", size: 48, min: 10, max: 140, op: 0.85, wash: true, extra: { label: "Water", def: 0.45 },
        seg(S, a, b) {
            const t = S.tips || (S.tips = washTips().map((i) => tint(i, S.color))), k = S.extra;
            S.walk(a, b, Math.max(2, S.size * 0.17), (p) => {
                const j = p.w * (0.08 + k * 0.28), x = p.x + (S.r() - 0.5) * j, y = p.y + (S.r() - 0.5) * j, d = p.w * (0.85 + S.r() * 0.35), n = S.r() * 4 | 0;
                stamp(S, t[n], x, y, d, 0.075);
                if (S.mask) S.each((g) => { g.globalAlpha = 1; g.drawImage(washTips()[n], x - d / 2, y - d / 2, d, d); }, S.mask);
                if (S.r() < 0.12 + k * 0.25) stamp(S, tint(softTip(), S.color), x + (S.r() - 0.5) * p.w, y + (S.r() - 0.5) * p.w, d * (1.1 + k), 0.05);   // the soft bleed
            });
        } },
    { id: "oil", name: "Oil paint", size: 30, min: 8, max: 90, op: 1, extra: { label: "Long paint", def: 0.6 },
        seg(S, a, b) {
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 0.2) return;
            let nx = -dy / d, ny = dx / d; const first = S.nx === undefined; if (!first) { nx = S.nx * 0.6 + nx * 0.4; ny = S.ny * 0.6 + ny * 0.4; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m; }
            const px = first ? nx : S.nx, py = first ? ny : S.ny; S.nx = nx; S.ny = ny;
            const n = 24, long = S.size * (5 + S.extra * 45);
            if (!S.hairs) { S.hairs = Array.from({ length: n }, (_, i) => ({ o: (i + 0.5) / n - 0.5 + (S.r() - 0.5) * 0.09, life: long * (0.35 + S.r() * 0.9), t: S.r() * 4 | 0 })); S.tints = [shade(S.color, -0.2), S.color, shade(S.color, -0.06), shade(S.color, 0.2)]; S.run = 0; }
            S.run += d; const lw = Math.max(1.2, S.size / n * 2.5);
            for (let t = 0; t < 4; t++) S.each((g) => {
                g.globalAlpha = 1; g.lineCap = "butt"; g.strokeStyle = S.tints[t]; g.lineWidth = lw * [0.7, 1.3, 1, 0.55][t]; g.beginPath();
                for (const h of S.hairs) { if (h.t !== t) continue; if (S.run > h.life && Math.sin(S.run * 0.07 + h.o * 61) < 0.25 + (S.run - h.life) / long) continue;   // running dry
                    g.moveTo(a.x + px * h.o * a.w, a.y + py * h.o * a.w); g.lineTo(b.x + nx * h.o * b.w, b.y + ny * h.o * b.w); }
                g.stroke();
            });
            S.mark(a.x, a.y, a.w / 2 + lw); S.mark(b.x, b.y, b.w / 2 + lw);
        } },
    { id: "blend", name: "Blender", size: 44, min: 10, max: 120, op: 1, direct: true, noColor: true, extra: { label: "Strength", def: 0.6 },
        seg(S, a, b) { smear(S, a, b, false); } },
    { id: "knife", name: "Knife", size: 46, min: 12, max: 120, op: 1, direct: true, extra: { label: "Add color", def: 0.4 },
        seg(S, a, b) { smear(S, a, b, true); } },
    { id: "spray", name: "Spray", size: 60, min: 12, max: 200, op: 0.9, holds: true, extra: { label: "Flow", def: 0.4 },
        seg(S, a, b) { const t = tint(softTip(), S.color); S.walk(a, b, Math.max(2, S.size * 0.12), (p) => stamp(S, t, p.x, p.y, p.w, 0.03 + S.extra * 0.14)); },
        hold(S, p) { const j = p.w * 0.16; stamp(S, tint(softTip(), S.color), p.x + (S.r() - 0.5) * j, p.y + (S.r() - 0.5) * j, p.w * (0.8 + S.r() * 0.35), 0.02 + S.extra * 0.09); } },   // a shaky can, so no rings build up
    { id: "splat", name: "Splatter", size: 70, min: 16, max: 200, op: 1, extra: { label: "Drop size", def: 0.4 },
        seg(S, a, b) {
            S.walk(a, b, Math.max(5, S.size * 0.22), (p) => {
                for (let i = 0; i < 4; i++) { const t = S.r() * TAU, d = Math.pow(S.r(), 0.8) * p.w / 2, x = p.x + Math.cos(t) * d, y = p.y + Math.sin(t) * d, rad = 0.6 + Math.pow(S.r(), 3) * S.size * (0.02 + S.extra * 0.13);
                    S.each((g) => { g.globalAlpha = 0.95; g.fillStyle = S.color; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }); S.mark(x, y, rad + 1); }
            });
        } },
    { id: "sketch", name: "Sketchy", size: 22, min: 6, max: 60, op: 1, extra: { label: "Web", def: 0.5 },
        seg(S, a, b) {
            line(S, a, b, 1.4, S.color, 0.75);
            S.walk(a, b, 5, (p) => {
                const reach = S.size * (2 + S.extra * 4), R = reach * reach, web = S.web; let n = 0;
                for (let i = web.length - 1; i >= 0 && n < 7 && i > web.length - 500; i--) { const q = web[i], dx = q.x - p.x, dy = q.y - p.y, d = dx * dx + dy * dy;
                    if (d < R && d > 30 && S.r() < 0.45) { line(S, { x: p.x + dx * 0.12, y: p.y + dy * 0.12 }, { x: q.x - dx * 0.12, y: q.y - dy * 0.12 }, 0.8, S.color, 0.28); n++; } }
                web.push({ x: p.x, y: p.y }); if (web.length > 1200) web.splice(0, 200);
            });
        } },
    { id: "glitter", name: "Glitter", size: 36, min: 10, max: 100, op: 1, extra: { label: "Stars", def: 0.5 },
        seg(S, a, b) {
            if (!S.tips) { const cols = [S.color, shade(S.color, 0.25), shade(S.color, -0.18), shade(S.color, 0.1, 22), shade(S.color, 0.3, -22)]; S.tips = cols.map((c) => tint(starTip(), c)); S.dots = cols; }
            S.walk(a, b, Math.max(3, S.size * 0.14), (p) => {
                for (let i = 0; i < 3; i++) { const x = p.x + (S.r() - 0.5) * p.w, y = p.y + (S.r() - 0.5) * p.w, rad = 0.8 + S.r() * S.size * 0.055, c = S.dots[S.r() * 5 | 0]; S.each((g) => { g.globalAlpha = 0.9; g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }); S.mark(x, y, rad + 1); }
                if (S.r() < 0.08 + S.extra * 0.35) stamp(S, S.tips[S.r() * 5 | 0], p.x + (S.r() - 0.5) * p.w * 1.3, p.y + (S.r() - 0.5) * p.w * 1.3, S.size * (0.3 + S.r() * 0.6), 1);
            });
        } },
    { id: "neon", name: "Neon", size: 12, min: 3, max: 50, op: 1, blend: "lighter", bands: 4, extra: { label: "Glow", def: 0.55 },
        seg(S, a, b) {   // each ring of the glow has its own sheet at full strength, so it never piles up into a blob
            const k = S.extra;
            [[2.2 + k * 3, S.color], [1.5 + k * 1.2, S.color], [1, S.color], [0.42, "#ffffff"]].forEach(([w, c], i) => S.each((g) => { g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = S.size * w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }, S.bands[i]));
            S.mark(a.x, a.y, S.size * (1.2 + k * 1.5) + 2); S.mark(b.x, b.y, S.size * (1.2 + k * 1.5) + 2);
        } },
    { id: "pixel", name: "Pixel", size: 16, min: 4, max: 64, op: 1,
        seg(S, a, b) {
            const c = Math.round(S.size), seen = S.seen || (S.seen = new Set());
            S.walk(a, b, Math.max(1, c / 3), (p) => { const x = Math.floor(p.x / c) * c, y = Math.floor(p.y / c) * c, key = x + "," + y; if (seen.has(key)) return; seen.add(key);
                S.each((g) => { g.globalAlpha = 1; g.fillStyle = S.color; g.fillRect(x, y, c, c); }); S.mark(x + c / 2, y + c / 2, c); });
        } },
    { id: "eraser", name: "Eraser", size: 36, min: 4, max: 160, op: 1, direct: true, erase: true, noColor: true, extra: { label: "Soft edge", def: 0 },
        seg(S, a, b) {
            S.each((g) => { g.globalCompositeOperation = "destination-out"; });
            if (S.extra < 0.05) line(S, a, b, S.size, "#000", S.alpha);
            else S.walk(a, b, Math.max(1, S.size * 0.1), (p) => stamp(S, softTip(), p.x, p.y, S.size * (1 + S.extra * 0.5), S.alpha * (1 - S.extra * 0.75)));
        } },
];
/** Put the Neon sheets together, wide and faint first, onto g inside rectangle r. */
export function glow(g, sheets, extra, r) {
    g.clearRect(...r);
    [0.07 + extra * 0.05, 0.2, 0.95, 0.95].forEach((a, i) => { g.globalAlpha = a; g.drawImage(sheets[i], ...r, ...r); });
    g.globalAlpha = 1;
}
export const brushById = (id) => BRUSHES.find((b) => b.id === id) || BRUSHES[0];

/* Blender and Knife: lift the paint from just behind and lay it down a little further on. */
function smear(S, a, b, knife) {
    const s = Math.round(S.size), h = s / 2, pad = S.pad || (S.pad = canvas(s, s)), pg = S.padG || (S.padG = pad.getContext("2d"));
    S.walk(a, b, Math.max(2, S.size * (knife ? 0.09 : 0.13)), (p) => {
        const q = S.last || a; S.last = { x: p.x, y: p.y };
        S.syms.forEach((m) => {
            const [qx, qy] = apply(m, q.x, q.y), [px, py] = apply(m, p.x, p.y), turn = Math.atan2(py - qy, px - qx), g = S.g;
            pg.globalCompositeOperation = "copy"; pg.globalAlpha = 1; pg.drawImage(S.source, Math.round(qx - h), Math.round(qy - h), s, s, 0, 0, s, s);
            pg.globalCompositeOperation = "destination-in";
            if (knife) { pg.save(); pg.translate(h, h); pg.rotate(turn); pg.fillStyle = "#000"; pg.fillRect(-s * 0.13, -h * 0.94, s * 0.26, s * 0.94); pg.restore(); }
            else pg.drawImage(softTip(), 0, 0, s, s);
            g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = knife ? 0.92 : 0.25 + S.extra * 0.7; g.drawImage(pad, Math.round(px - h), Math.round(py - h));
            if (knife && S.extra > 0.02) {   // fresh paint on the blade, left in the same ridges all along the line
                const ridges = S.ridges || (S.ridges = Array.from({ length: 9 }, () => ({ at: S.r() * 0.82 - 0.41, w: 0.03 + S.r() * 0.11 })));
                g.save(); g.translate(px, py); g.rotate(turn); g.globalAlpha = S.extra * S.extra * 0.6; g.fillStyle = S.color;
                for (const k of ridges) g.fillRect(-s * 0.06, (k.at - k.w / 2) * s, s * 0.12, k.w * s);
                g.restore();
            }
        });
        S.mark(p.x, p.y, h + 2); S.mark(q.x, q.y, h + 2);
    });
}

/* ---------- one stroke ---------- */
export class Stroke {
    /** o: { g (context to draw on), mask?, source? (canvas smeared from), color, size, extra, alpha, syms, seed, web, pressure } */
    constructor(brush, o) {
        Object.assign(this, { brush, g: o.g, mask: o.mask || null, source: o.source || null, color: o.color, size: o.size, extra: o.extra ?? brush.extra?.def ?? 0, alpha: o.alpha ?? 1, syms: o.syms, seed: o.seed, web: o.web || [], bands: o.bands || null });
        this.reset();
    }
    reset() {
        this.r = rng(this.seed); this.left = 0; this.pts = []; this.box = null; this.speed = 0;
        this.tips = this.hairs = this.seen = this.last = this.ridges = null; this.nx = this.ny = undefined;
    }
    each(fn, ctx) { const g = ctx || this.g; for (const m of this.syms) { g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.lineCap = g.lineJoin = "round"; fn(g); } g.setTransform(1, 0, 0, 1, 0, 0); }
    mark(x, y, r) {
        for (const m of this.syms) { const [px, py] = apply(m, x, y), b = this.box, d = this.dirty;
            if (!b) this.box = [px - r, py - r, px + r, py + r]; else { if (px - r < b[0]) b[0] = px - r; if (py - r < b[1]) b[1] = py - r; if (px + r > b[2]) b[2] = px + r; if (py + r > b[3]) b[3] = py + r; }
            if (!d) this.dirty = [px - r, py - r, px + r, py + r]; else { if (px - r < d[0]) d[0] = px - r; if (py - r < d[1]) d[1] = py - r; if (px + r > d[2]) d[2] = px + r; if (py + r > d[3]) d[3] = py + r; }
        }
    }
    /** Call fn at even steps along a piece, carrying the leftover to the next piece. */
    walk(a, b, step, fn) {
        const d = Math.hypot(b.x - a.x, b.y - a.y); let at = this.left;
        for (; at <= d; at += step) { const t = d ? at / d : 0; fn({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t }); }
        this.left = at - d;
    }
    /** How wide here: how hard a stylus presses, or else (mouse, trackpad, finger) how fast it moves. */
    width(x, y, t, pressure) {
        const b = this.brush, p = this.pts[this.pts.length - 1];
        if (pressure != null) return this.size * (0.25 + pressure * 1.35);
        if (!b.taper || !p) return this.size * (b.taper && this.extra > 0 && b.id === "ink" ? 0.75 : 1);
        const dt = Math.max(4, t - p.t), v = Math.hypot(x - p.x, y - p.y) / dt; this.speed += (v - this.speed) * 0.3;
        const k = b.id === "ink" ? this.extra : 0.35, want = this.size * clamp(1.25 - this.speed * 0.45 * k * 1.6, 1 - 0.75 * k, 1.25);
        return p.w + (want - p.w) * 0.35;
    }
    point(x, y, t = 0, pressure = null) {
        const P = this.pts, last = P[P.length - 1];
        if (last && Math.hypot(x - last.x, y - last.y) < 1) return;
        const q = { x, y, t, w: this.width(x, y, t, pressure) }; P.push(q);
        const n = P.length; if (n === 1) return;
        const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (a.w + b.w) / 2 });
        if (n === 2) this.curve(P[0], mid(P[0], P[1]), mid(P[0], P[1]));
        else this.curve(mid(P[n - 3], P[n - 2]), P[n - 2], mid(P[n - 2], q));
    }
    /** A soft bend from a to c pulled toward b, cut into short straight pieces. */
    curve(a, b, c) {
        const n = clamp(Math.ceil((Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - b.x, c.y - b.y)) / 7), 1, 40); let prev = a;
        for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, q = { x: u * u * a.x + 2 * u * t * b.x + t * t * c.x, y: u * u * a.y + 2 * u * t * b.y + t * t * c.y, w: u * u * a.w + 2 * u * t * b.w + t * t * c.w }; this.brush.seg(this, prev, q); prev = q; }
    }
    finish() {
        const P = this.pts, n = P.length; if (!n) return;
        if (n === 1) { const p = P[0]; this.brush.seg(this, p, { x: p.x + 1.2, y: p.y + 0.2, w: p.w }); if (this.brush.hold) for (let i = 0; i < 6; i++) this.brush.hold(this, p); }
        else { const a = P[n - 2], b = P[n - 1], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (a.w + b.w) / 2 }; this.curve(m, m, b); }
    }
}

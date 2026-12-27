/* ==========================================
   Anchor Board — the Art Studio: the plain arithmetic (Dec 27 2026).
   Line smoothing, mirror and mandala copies, the fill bucket, the undo budget, "hold still to make a neat shape"
   and the paper's bumps. Pure (no DOM), so node can test it.
========================================== */
import { clamp } from "./artColor.js?v=1";

/** Small seeded random, so a stroke can be drawn again exactly (shapes replay it). */
export function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------- mirror and mandala ---------- */
/** Canvas matrices [a,b,c,d,e,f] for every copy of a stroke. mode "none", "mirror" (left and right) or "mandala". */
export function symmetry(mode, slices, flip, W, H) {
    const I = [1, 0, 0, 1, 0, 0], M = [-1, 0, 0, 1, W, 0];
    if (mode === "mirror") return [I, M];
    if (mode !== "mandala") return [I];
    const n = clamp(Math.round(slices) || 2, 2, 12), cx = W / 2, cy = H / 2, out = [];
    for (let i = 0; i < n; i++) {
        const t = i * Math.PI * 2 / n, c = Math.cos(t), s = Math.sin(t);
        out.push([c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]);
        if (flip) out.push([-c, -s, -s, c, cx + c * cx + s * cy, cy + s * cx - c * cy]);
    }
    return out;
}
export const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/* ---------- fill bucket ---------- */
/** The connected pixels close to the one tapped. data is RGBA (w*h*4); tol 0-255. A see-through pixel matches by
    how see-through it is, so an empty area fills right up to the lines. -> { mask, box:[x0,y0,x1,y1] } or null */
export function floodMask(data, w, h, x, y, tol) {
    x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return null;
    const at = (y * w + x) * 4, r = data[at], g = data[at + 1], b = data[at + 2], a = data[at + 3];
    const near = (i) => { const p = i * 4, pa = data[p + 3]; if (Math.abs(pa - a) > tol) return false; if (a < 8 && pa <= tol) return true;
        const f = Math.min(pa, a) / 255; return Math.abs(data[p] - r) * f <= tol && Math.abs(data[p + 1] - g) * f <= tol && Math.abs(data[p + 2] - b) * f <= tol; };
    const mask = new Uint8Array(w * h), stack = [y * w + x]; let x0 = x, x1 = x, y0 = y, y1 = y;
    while (stack.length) {
        let i = stack.pop(); if (mask[i]) continue;
        const row = (i / w) | 0, start = row * w, end = start + w - 1;
        while (i > start && !mask[i - 1] && near(i - 1)) i--;
        let up = false, down = false;
        for (; i <= end && !mask[i] && near(i); i++) {
            mask[i] = 1; const cx = i - start; if (cx < x0) x0 = cx; if (cx > x1) x1 = cx;
            if (row > 0) { const j = i - w, ok = !mask[j] && near(j); if (ok && !up) stack.push(j); up = ok; }
            if (row < h - 1) { const j = i + w, ok = !mask[j] && near(j); if (ok && !down) stack.push(j); down = ok; }
        }
        if (row < y0) y0 = row; if (row > y1) y1 = row;
    }
    return { mask, box: [x0, y0, x1, y1] };
}
/** One pixel bigger all round, so no pale seam is left next to a soft line. */
export function growMask(mask, w, h) {
    const out = new Uint8Array(mask);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        if (mask[i]) continue;
        if ((x && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (y && mask[i - w]) || (y < h - 1 && mask[i + w])) out[i] = 1;
    }
    return out;
}

/* ---------- undo ---------- */
/** A list of steps with a cap on how many and on how many pixels they hold. A step: { px, swap() }. */
export class History {
    constructor(maxSteps = 20, maxPx = 14e6) { this.done = []; this.redone = []; this.maxSteps = maxSteps; this.maxPx = maxPx; }
    get px() { return this.done.reduce((n, s) => n + s.px, 0) + this.redone.reduce((n, s) => n + s.px, 0); }
    push(step) { this.redone = []; this.done.push(step); while (this.done.length > 1 && (this.done.length > this.maxSteps || this.px > this.maxPx)) this.done.shift(); }
    undo() { const s = this.done.pop(); if (s) { s.swap(false); this.redone.push(s); } return s || null; }
    redo() { const s = this.redone.pop(); if (s) { s.swap(true); this.done.push(s); } return s || null; }
    clear() { this.done = []; this.redone = []; }
}

/* ---------- hold still to make a neat shape ---------- */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L, 0, 1) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
/** What a rough hand drawing was meant to be: a line, a circle (or oval), a rectangle, or null. pts [[x,y],...] */
export function findShape(pts) {
    if (!pts || pts.length < 3) return null;
    let len = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach((p, i) => { if (i) len += dist(p, pts[i - 1]); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    if (len < 40) return null;
    const a = pts[0], b = pts[pts.length - 1], chord = dist(a, b);
    if (chord > len * 0.9 && pts.every((p) => segDist(p, a, b) < Math.max(8, chord * 0.07))) return { type: "line", a, b };
    const w = x1 - x0, h = y1 - y0; if (chord > len * 0.22 || w < 24 || h < 24) return null;   // not closed up
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = w / 2, ry = h / 2; let oval = 0, box = 0;
    // walk the line at even steps so slow corners don't count extra
    const even = []; for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]), n = Math.max(1, Math.round(d / 6)); for (let k = 0; k < n; k++) even.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / n, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / n]); }
    even.forEach((p) => {
        oval += Math.abs(Math.hypot((p[0] - cx) / rx, (p[1] - cy) / ry) - 1);
        box += Math.min(Math.abs(p[0] - x0), Math.abs(p[0] - x1), Math.abs(p[1] - y0), Math.abs(p[1] - y1)) / Math.min(rx, ry);
    });
    oval /= even.length; box /= even.length;
    if (box < 0.11 && box < oval) return { type: "rect", x: x0, y: y0, w, h };
    if (oval < 0.13) { if (Math.abs(w - h) < Math.max(w, h) * 0.18) { const r = (rx + ry) / 2; return { type: "circle", cx, cy, rx: r, ry: r }; } return { type: "circle", cx, cy, rx, ry }; }
    return null;
}
/** Points along a shape, close together, ready to be drawn with any brush. */
export function shapePoints(s, step = 6) {
    const out = [], run = (a, b) => { const n = Math.max(1, Math.ceil(dist(a, b) / step)); for (let i = out.length ? 1 : 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    if (s.type === "line") run(s.a, s.b);
    else if (s.type === "rect") { const c = [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]]; for (let i = 0; i < 4; i++) run(c[i], c[(i + 1) % 4]); }
    else { const n = clamp(Math.ceil(Math.PI * (s.rx + s.ry) / step), 24, 400); for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI * 2; out.push([s.cx + Math.cos(t) * s.rx, s.cy + Math.sin(t) * s.ry]); } }
    return out;
}

/* ---------- paper bumps ---------- */
/** Smooth random hills that join up edge to edge, so the tile has no seams. cell must divide n. */
export function tileNoise(n, cell, seed) {
    const g = Math.max(1, Math.round(n / cell)), r = rng(seed), v = Float32Array.from({ length: g * g }, r), out = new Float32Array(n * n), s = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) { const fy = y / n * g, iy = fy | 0, ty = s(fy - iy), a = iy % g * g, b = (iy + 1) % g * g;
        for (let x = 0; x < n; x++) { const fx = x / n * g, ix = fx | 0, tx = s(fx - ix), j = ix % g, k = (ix + 1) % g;
            out[y * n + x] = (v[a + j] * (1 - tx) + v[a + k] * tx) * (1 - ty) + (v[b + j] * (1 - tx) + v[b + k] * tx) * ty; } }
    return out;
}
/** Height of each paper, 0 (dip) to 1 (bump), on a seamless 256 tile. */
export function paperHeight(type, n = 256) {
    const a = tileNoise(n, 1, 11), b = tileNoise(n, 4, 23), c = tileNoise(n, 2, 37), d = tileNoise(n, 32, 41), e = tileNoise(n, 8, 53), out = new Float32Array(n * n), P = Math.PI * 2 / 8;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = y * n + x; let v, k = 1.7;
        if (type === "water") v = 0.5 * b[i] + 0.3 * c[i] + 0.1 * a[i] + 0.1 * e[i];                       // small round dimples
        else if (type === "canvas") { const over = Math.sin(x * P) * Math.sin(y * P) > 0, t = over ? Math.abs(Math.sin(x * P)) : Math.abs(Math.sin(y * P)); v = 0.28 + 0.4 * t + 0.22 * a[i] + 0.1 * e[i]; k = 1.3; }   // threads over and under
        else if (type === "rough") v = 0.3 * a[i] + 0.45 * c[i] + 0.25 * b[i];
        else if (type === "kraft") v = 0.4 * a[i] + 0.35 * c[i] + 0.25 * d[i];
        else { v = 0.6 * a[i] + 0.4 * c[i]; k = 1.2; }
        out[i] = clamp((v - 0.5) * k + 0.5, 0, 1);
    }
    return out;
}

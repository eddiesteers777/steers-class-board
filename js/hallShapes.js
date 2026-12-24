/* The shapes the Arcade Hall's furniture is made of (js/hallThings.js, js/hallYours.js): frames, slabs, lit edges, bulbs, plain boxes, and faces
   with a picture on them. Each gives back a shape like js/shape3d.js's. Shading is baked into the colors. */
import * as G from "./shape3d.js?v=2";
const { surf, lathe, mul, clamp, D2R, TAU } = G;

/* ---------- shapes the furniture is made of ---------- */
/** UP: a flat shape lying on a floor or shelf. OUT: a turned shape whose axis points at you. */
export const UP = [[1, 0, 0], [0, 0, -1], [0, 1, 0]], OUT = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
/** A rounded rectangle, going round the left way: [corner middle x, y, way out x, y, corner radius, corner x, y]. r: one radius or [bottom right, top right, top left, bottom left]. */
export const outline = (w, h, r, n = 4) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], k) => { const q = Math.max(0.01, Array.isArray(r) ? r[k] : r); return Array.from({ length: n + 1 }, (_, i) => { const t = (-90 + k * 90 + (90 * i) / n) * D2R; return [a * (w / 2 - q), b * (h / 2 - q), Math.cos(t), Math.sin(t), q, a, b]; }); });
/** Carry an edge shape round a rounded rectangle: frames, slabs, trays, neon edges. rows: [how far out, z], back to front then inward; null for how
    far out is the middle, which closes it. The same row twice makes a crisp corner. col: a color, or (x, y, z, row) -> color. uv: a picture for the face. */
export function sweep(w, h, r, rows, col, { n = 4, uv } = {}) {
    const o = outline(w, h, r, n), N = o.length, L = rows.length - 1, at = (k, [d, z]) => { const [cx, cy, a, b, q, sx, sy] = o[k]; return d == null ? [0, 0, z] : q + d > 0 ? [cx + (q + d) * a, cy + (q + d) * b, z] : [sx * (w / 2 + d), sy * (h / 2 + d), z]; };
    const g = surf(N, L, (u, v) => at(Math.round(u * N) % N, rows[Math.round(v * L)]), typeof col === "function" ? (u, v, p) => col(p[0], p[1], p[2], Math.round(v * L)) : col, { flip: false, keep: "all" });
    if (uv) for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = uv.u0 + (uv.u1 - uv.u0) * (g.p[i * 3] / w + 0.5); g.t[i * 2 + 1] = uv.v0 + (uv.v1 - uv.v0) * (g.p[i * 3 + 1] / h + 0.5); } return g;
}
/** A slab with soft corners and a cut edge, its back at z 0 and its face at d. */
export const slab = (w, h, d, r, col, b = 0.8, n = 4) => sweep(w, h, r, [[0, 0], [0, d - b], [0, d - b], [-b, d], [-b, d], [null, d]], col, { n });
/** Just a face with a picture on it. */
export const face = (w, h, r, uv, col = [1, 1, 1], n = 4) => sweep(w, h, r, [[0, 0], [null, 0]], col, { n, uv });
/** A line round a rounded rectangle, like a neon tube or piping. d: how far out, z: how far forward, m: how many sides it has. */
export const edge = (w, h, r, d, z, t, col, n = 5, m = 6) => sweep(w, h, r, Array.from({ length: m + 1 }, (_, k) => [d + t * Math.cos(((k % m) - m / 4) * TAU / m), z + t * Math.sin(((k % m) - m / 4) * TAU / m)]), col, { n });
/** A padded slab: soft all over. */
export const pad = (w, h, d, r, col) => sweep(w, h, r, [[0, 0], [0, d * 0.55], [-d * 0.32, d], [null, d]], col, { n: 4 });
/** Places evenly spaced round a rounded rectangle, d further out. */
export function along(w, h, r, d, gap, n = 8) { const p = outline(w, h, r, n).map(([cx, cy, a, b, q]) => [cx + (q + d) * a, cy + (q + d) * b]), L = [0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const all = L[p.length], m = Math.round(all / gap / 2) * 2, out = []; for (let k = 0, i = 0; k < m; k++) { const s = (all * k) / m; while (L[i + 1] < s) i++; const a = p[i], b = p[(i + 1) % p.length], t = (s - L[i]) / (L[i + 1] - L[i] || 1); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; }
/** A plain box with baked light: tops bright, sides a little darker, undersides dark. col: a color or (x, y, z) -> color. */
export const block = (f, x0, y0, z0, x1, y1, z1, col) => { const c = typeof col === "function" ? col : () => col, q = (k, out, ...p) => f.quad(...p, p.map((v) => mul(c(...v), k)), { out }); q(1, [0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); for (const [x, s] of [[x0, -1], [x1, 1]]) q(0.8, [s, 0, 0], [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]); q(1.12, [0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q(0.4, [0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return f; };
export const bulb = (o, r, c, F = OUT) => lathe(o, [[r, 0], [r * 0.8, r * 0.62], [0, r]], c, { nu: 8, F });

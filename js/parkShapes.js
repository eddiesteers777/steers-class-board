/* ==========================================
   Anchor Board — the shapes of Paint the Key (js/parkMore.js), laid out on the court, and what so much paint or so much tape covers (Dec 24 2026). Geometry only: no page, no pictures.
   Points are the court's meters: x to the right, y up the court, the end line at y = 10. What is drawn is to scale: an amount of paint covers exactly that share of the shape,
   and what is left over runs out past the lines by exactly that much more. tools/arena/park.test.mjs measures it.

     lay(shape) -> { out: [points round the outside], hole: [points] | null, dims: [[text, point, side]], rules: marks for the measuring lines, cuts: marks, parts: [[text, point]], left: x beside it }
     pour(L, share) -> { fill: [quads], spill: [quads], at: y the paint has got to, all: false when more spilled than fits the floor }
     tape(L, share) -> { path: [points], tail: [points], at: point }
========================================== */
const TAU = Math.PI * 2, TOP = 10, MID = 5;
const round = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export const areaOf = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; } return Math.abs(a / 2); };
const box = (x0, y0, x1, y1) => [[x0, y1], [x1, y1], [x1, y0], [x0, y0]], mm = (v) => v + " m", r2 = (v) => Math.round(v * 100) / 100;

export function lay(s) {
    if (s.k === "disk") { const y = 4.6, out = round(0, y, s.r, Math.PI / 2, Math.PI / 2 - TAU, 96).slice(0, -1), d = s.show === "d"; return { out, hole: null, left: -s.r, dims: [[mm(d ? 2 * s.r : s.r), [d ? 0 : s.r / 2, y], "up"]], rules: [{ a: [d ? -s.r : 0, y], b: [s.r, y] }], dot: [0, y], cuts: [], parts: [] }; }
    if (s.k === "arch") { const x = s.w / 2, y = TOP - s.l, curve = round(0, y, x, 0, -Math.PI, 48); return { out: [[-x, TOP], [x, TOP], ...curve], hole: null, left: -x, dims: [[mm(s.w), [-x / 2, TOP], "top"], [mm(s.l), [-x, y + s.l / 2], "left"]], rules: [], cuts: [{ a: [-x, y], b: [x, y] }], keep: true, parts: [[r2(s.w * s.l) + " m²", [0, y + s.l / 2]], [r2((3.14 * x * x) / 2) + " m²", [0, y - x * 0.42]]], edges: [[mm(r2(3.14 * x)), [0, y - x], "down"]] }; }
    if (s.k === "logo" || s.k === "border") {
        const x = s.w / 2, y0 = MID - s.l / 2, y1 = MID + s.l / 2, out = box(-x, y0, x, y1), dims = [[mm(s.w), [0, y1], "top"], [mm(s.l), [-x, MID], "left"]]; if (s.k === "logo") return { out, hole: round(0, MID, s.r, Math.PI / 2, Math.PI / 2 - TAU, 72).slice(0, -1), left: -x, dims: [...dims, [mm(2 * s.r), [0, MID], "up"]], rules: [{ a: [-s.r, MID], b: [s.r, MID] }], cuts: [], parts: [] };
        return { out, hole: box(-x + s.t, y0 + s.t, x - s.t, y1 - s.t), left: -x, dims: [...dims, [mm(s.t), [x - s.t / 2, MID - s.l * 0.22], "up"]], rules: [{ a: [x - s.t, MID - s.l * 0.22], b: [x, MID - s.l * 0.22] }], cuts: [], parts: [["bare: " + mm(s.w - 2 * s.t) + " by " + mm(s.l - 2 * s.t), [0, MID]]] };
    }
    if (s.k === "tri") { const y = MID - s.h / 2, x0 = -s.b / 2, a = [x0 + s.b * s.x, y + s.h], f = [a[0], y]; return { out: [a, [s.b / 2, y], [x0, y]], hole: null, left: x0, dims: [[mm(s.b), [0, y], "down"], [mm(s.h), [a[0], y + s.h * 0.4], "right"]], rules: [{ a, b: f, corner: f[0] < s.b / 2 - 0.4 ? [s.b / 2, y] : [x0, y] }], cuts: [], box: box(x0, y, s.b / 2, y + s.h), parts: [] }; }
    if (s.k === "trap") { const b = s.b / 2, a = s.a / 2, y = TOP - s.h, e = b - a; return { out: [[-b, TOP], [b, TOP], [a, y], [-a, y]], hole: null, left: -b, dims: [[mm(s.b), [-b / 2, TOP], "top"], [mm(s.a), [0, y], "down"], [mm(s.h), [0, y + s.h / 2], "right"]], rules: [{ a: [0, TOP], b: [0, y] }], cuts: [{ a: [-a, TOP], b: [-a, y] }, { a: [a, TOP], b: [a, y] }], parts: [[s.a * s.h + " m²", [0, y + s.h * 0.24]], [(e * s.h) / 2 + " m²", [-b + e * 0.4, TOP - s.h * 0.4], "left"], [(e * s.h) / 2 + " m²", [b - e * 0.4, TOP - s.h * 0.4], "right"]] }; }
    const x = s.w / 2, y0 = MID - s.l / 2, y1 = MID + s.l / 2, cx = x - s.a, cy = y0 + s.b;   // ell: the table stands in the near right corner
    return { out: [[-x, y1], [x, y1], [x, cy], [cx, cy], [cx, y0], [-x, y0]], hole: null, left: -x, dims: [[mm(s.w), [0, y1], "top"], [mm(s.l), [-x, MID], "left"], [mm(s.a), [(cx + x) / 2, y0], "down"], [mm(s.b), [x, (cy + y0) / 2], "right"]], rules: [], cuts: [], table: box(cx, y0, x, cy), parts: [] };
}

/** The shape in slices from the end line down: every slice has straight sides, so its area is exact. [y top, y bottom, [[xl top, xr top, xl bottom, xr bottom]...]] */
function slices(L) {
    const rings = [L.out, ...(L.hole ? [L.hole] : [])], ys = [...new Set(rings.flat().map((p) => Math.round(p[1] * 1e7) / 1e7))].sort((a, b) => b - a), out = [];
    for (let i = 0; i + 1 < ys.length; i++) {
        const t = ys[i], b = ys[i + 1], m = (t + b) / 2, cut = []; if (t - b < 1e-6) continue;
        for (const r of rings) for (let j = 0; j < r.length; j++) { const p = r[j], q = r[(j + 1) % r.length]; if ((p[1] > m) === (q[1] > m)) continue; const at = (y) => p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); cut.push([at(m), at(t), at(b)]); }
        cut.sort((p, q) => p[0] - q[0]); const l = []; for (let j = 0; j + 1 < cut.length; j += 2) l.push([cut[j][1], cut[j + 1][1], cut[j][2], cut[j + 1][2]]); out.push([t, b, l]);
    } return out;
}
const quad = (t, b, [a, c, d, e]) => [[a, t], [c, t], [e, b], [d, b]], sizeOf = (t, b, l) => l.reduce((s, [a, c, d, e]) => s + ((c - a + e - d) / 2) * (t - b), 0);
/** The outline moved out by d meters, a little uneven, the way paint runs. */
function grown(p, d) {
    const q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3)); for (let j = 0; j < n; j++) q.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
    let turn = 0; for (let i = 0; i < q.length; i++) { const [x, y] = q[i], [u, v] = q[(i + 1) % q.length]; turn += x * v - u * y; } const s = turn > 0 ? 1 : -1, unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s]; };
    return [q, q.map((c, i) => { const m = unit(q[(i + q.length - 1) % q.length], c), n = unit(c, q[(i + 1) % q.length]), x = m[0] + n[0], y = m[1] + n[1], l = Math.hypot(x, y) || 1, k = d * Math.min(1.35, 2 / l) * (1 + 0.2 * Math.sin(i * 1.7) * Math.sin(i * 0.61 + 1)); return [c[0] + (x / l) * k, c[1] + (y / l) * k]; })];
}
const SPILL = 0.8;
export function pour(L, share) {
    const all = slices(L), full = all.reduce((s, [t, b, l]) => s + sizeOf(t, b, l), 0); let left = Math.max(0, share) * full, at = all[0][0]; const fill = [];
    for (const [t, b, l] of all) {
        const a = sizeOf(t, b, l); if (left <= 1e-9) break; if (a <= left + 1e-9) { l.forEach((q) => fill.push(quad(t, b, q))); left -= a; at = b; continue; }
        const to = (u) => l.map(([p, q, r, s]) => [p, q, p + (r - p) * u, q + (s - q) * u]), h = t - b; let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const u = (lo + hi) / 2; if (sizeOf(t, t - h * u, to(u)) < left) lo = u; else hi = u; } to(lo).forEach((q) => fill.push(quad(t, t - h * lo, q))); at = t - h * lo; left = 0;
    }
    const spill = []; let fits = true; if (left > 1e-6) {
        if (L.hole) { const hole = areaOf(L.hole); spill.push(...pour({ out: L.hole }, Math.min(1, left / hole)).fill); left = Math.max(0, left - hole); }   /* over what should have stayed bare first */
        if (left > 1e-6) { left = ringOf(L.out, left, spill); fits = left < 1e-6; }
    } return { fill, spill, at, all: fits };
}
/** So much paint past an outline: how far out that is, and the ring it makes. Gives back what doesn't fit within SPILL meters. */
function ringOf(p, want, to) { const base = areaOf(p), take = (d) => areaOf(grown(p, d)[1]) - base; let lo = 0, hi = SPILL; const over = Math.max(0, want - take(hi)); if (over) lo = hi; else for (let i = 0; i < 36; i++) { const d = (lo + hi) / 2; if (take(d) < want) lo = d; else hi = d; } const [a, b] = grown(p, lo); a.forEach((q, i) => { const j = (i + 1) % a.length; to.push([q, a[j], b[j], b[i]]); }); return over < 1e-6 ? 0 : over; }

export function tape(L, share) {
    const p = [...L.out, L.out[0]], len = p.map((q, i) => (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0)), all = len.reduce((a, b) => a + b, 0), want = Math.max(0, share) * all; let left = Math.min(want, all); const path = [p[0]];
    for (let i = 1; i < p.length && left > 1e-9; i++) { const u = Math.min(1, left / len[i]); path.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]); left -= len[i]; }
    const more = want - all, s = p[0]; return { path, tail: more > 1e-6 ? [s, [Math.max(-6, s[0] - more), s[1]]] : [], at: path[path.length - 1], len: Math.min(want, all), all: more < 6 + s[0] };
}

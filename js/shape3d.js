/* ==========================================
   Anchor Board — shapes for the 3D characters (js/buddy3d.js) and their pets (js/pets3d.js).

   Every shape is made here from a formula (no model files to download): a surface is a grid of points from a function
   of (u, v), with its normals worked out from the grid, so anything round shades smoothly. Colors sit on the points,
   so a whole head or shoe is one mesh however many colors it has. Pure: no three.js and no page in here.
========================================== */
export const D2R = Math.PI / 180, TAU = Math.PI * 2;
export const smooth = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const mixN = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/* ---------- vectors and frames ([x, y, z]; a frame is [X, Y, Z], three axes) ---------- */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (v) => Math.hypot(v[0], v[1], v[2]);
export const unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const at = (o, F, x, y, z) => [o[0] + F[0][0] * x + F[1][0] * y + F[2][0] * z, o[1] + F[0][1] * x + F[1][1] * y + F[2][1] * z, o[2] + F[0][2] * x + F[1][2] * y + F[2][2] * z];
export const WORLD = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** The frame F turned by x, then y, then z degrees in its own axes. */
export function turned(F, a) {
    const [x = 0, y = 0, z = 0] = a || [];
    const cx = Math.cos(x * D2R), sx = Math.sin(x * D2R), cy = Math.cos(y * D2R), sy = Math.sin(y * D2R), cz = Math.cos(z * D2R), sz = Math.sin(z * D2R);
    // columns of rz * ry * rx
    const X = [cz * cy, sz * cy, -sy], Y = [cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx], Z = [cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx];
    const O = [0, 0, 0];
    return [at(O, F, ...X), at(O, F, ...Y), at(O, F, ...Z)];
}
/** A frame from its up direction and a hint for its front. */
export function frameOf(y, hint) {
    const Y = unit(y); let Z = sub(hint, mul(Y, dot(hint, Y)));
    if (len(Z) < 1e-4) Z = Math.abs(Y[2]) < 0.9 ? sub([0, 0, 1], mul(Y, Y[2])) : sub([1, 0, 0], mul(Y, Y[0]));
    Z = unit(Z); return [cross(Y, Z), Y, Z];
}
/** Halfway frames: t of the way from A to B, squared up again. */
export function blendF(A, B, t) { const Y = unit(lerp(A[1], B[1], t)); return frameOf(Y, lerp(A[2], B[2], t)); }

/* ---------- colors: sRGB hex in, linear [r, g, b] out (what the lights work in) ---------- */
const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const rgb = (h) => { const n = parseInt(String(h).slice(1), 16); return [lin((n >> 16) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)]; };
export const tint = (c, w, t) => lerp(c, w, t);
export const dark = (c, k) => mul(c, k);
export const light = (c, t) => lerp(c, [1, 1, 1], t);

/* ---------- surfaces: { p, n, c, i, t }: points, normals, colors, triangles and picture places ---------- */
/* How finely shapes are made: 1 is the big character on the Student hub. A room with a whole class in it (js/crowd3d.js) makes
   the same shapes with far fewer triangles. detail(k) sets it and gives back what it was. */
let FINE = 1;
export const detail = (k) => { const was = FINE; if (k > 0) FINE = Math.min(1, k); return was; };
const fewer = (n, least) => (FINE === 1 || n <= least ? n : Math.max(least, Math.round(n * FINE)));
/** n points, or fewer at a lower detail, but never below `least` (what it needs to keep its shape). */
export const points = fewer;
/**
 * A grid surface. fn(u, v) -> point; u goes round (0..1), v along (0..1). col: a color, or (u, v, point) -> color.
 * round: u joins up with itself. Faces out by default (away from its own middle); flip turns it over.
 */
export function surf(nu, nv, fn, col, { round = true, flip = null, keep = "" } = {}) {
    if (FINE !== 1) { if (keep !== "all") nu = fewer(nu, FINE < 0.35 ? 5 : 6); if (!keep) nv = fewer(nv, FINE < 0.35 ? 3 : 4); }   // keep: "rows" or "all" of the grid means something
    const W = nu + 1, H = nv + 1, V = W * H, p = new Float32Array(V * 3), c = new Float32Array(V * 3), t = new Float32Array(V * 2), i = new Uint32Array(nu * nv * 6), fc = typeof col === "function";
    for (let j = 0, k = 0; j < H; j++) for (let q = 0; q < W; q++, k++) {
        const u = q / nu, v = j / nv, a = k * 3; let x;
        if (round && q === nu) { const o = j * W * 3; x = [p[o], p[o + 1], p[o + 2]]; } else x = fn(u, v);
        p[a] = x[0]; p[a + 1] = x[1]; p[a + 2] = x[2]; t[k * 2] = u; t[k * 2 + 1] = v;
        const cc = fc ? col(u, v, x) : col; c[a] = cc[0]; c[a + 1] = cc[1]; c[a + 2] = cc[2];
    }
    const n = normals(p, W, H, round);
    if (flip == null) {
        let mx = 0, my = 0, mz = 0, s = 0; for (let a = 0; a < V * 3; a += 3) { mx += p[a]; my += p[a + 1]; mz += p[a + 2]; } mx /= V; my /= V; mz /= V;
        for (let a = 0; a < V * 3; a += 3) s += n[a] * (p[a] - mx) + n[a + 1] * (p[a + 1] - my) + n[a + 2] * (p[a + 2] - mz); flip = s < 0;
    }
    if (flip) for (let a = 0; a < V * 3; a++) n[a] = -n[a];
    for (let j = 0, x = 0; j < nv; j++) for (let q = 0; q < nu; q++) { const a = j * W + q, b = a + 1, d = a + W, e = d + 1; if (flip) { i[x++] = a; i[x++] = d; i[x++] = b; i[x++] = b; i[x++] = d; i[x++] = e; } else { i[x++] = a; i[x++] = b; i[x++] = d; i[x++] = b; i[x++] = e; i[x++] = d; } }
    return { p, n, c, i, t };
}
function normals(p, W, H, round) {
    const n = new Float32Array(p.length), nu = W - 1, rows = new Map();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const o = j * W, k = o + i, l = (i > 0 ? k - 1 : round ? o + nu - 1 : k) * 3, r = (i < nu ? k + 1 : round ? o + 1 : k) * 3, d = (j > 0 ? k - W : k) * 3, u = (j < H - 1 ? k + W : k) * 3;
        const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, s = Math.sqrt(x * x + y * y + z * z), a = k * 3;
        if (s < 1e-6) { if (!rows.has(j)) rows.set(j, []); rows.get(j).push(i); } else { n[a] = x / s; n[a + 1] = y / s; n[a + 2] = z / s; }
    }
    // a pole (every point of a row in one place): the average of the row beside it
    rows.forEach((list, j) => {
        const o = (j === 0 ? 1 : j === H - 1 ? H - 2 : j + 1) * W; let m = [0, 0, 0];
        for (let i = 0; i < nu; i++) { const a = (o + i) * 3; m[0] += n[a]; m[1] += n[a + 1]; m[2] += n[a + 2]; }
        const ok = len(m) > 1e-3; m = unit(m); list.forEach((i) => { const a = (j * W + i) * 3, b = (o + i) * 3; for (let q = 0; q < 3; q++) n[a + q] = ok ? m[q] : n[b + q]; });
    });
    return n;
}
const spow = (x, e) => (x < 0 ? -Math.pow(-x, e) : Math.pow(x, e));
/** A ball, egg or rounded box. r: [x, y, z] radii; e: 1 round, toward 0.3 boxy. warp(dir, point) -> point. F: its frame. */
export function ell(o, r, col, { nu = 20, nv = 14, F = WORLD, e = 1, ey = e, warp } = {}) {
    return surf(nu, nv, (u, v) => {
        const a = TAU * (u - 0.5), b = Math.PI * (v - 0.5), cb = spow(Math.cos(b), ey), d = [cb * spow(Math.sin(a), e), spow(Math.sin(b), ey), cb * spow(Math.cos(a), e)];
        let q = [d[0] * r[0], d[1] * r[1], d[2] * r[2]]; if (warp) q = warp(d, q);
        return at(o, F, q[0], q[1], q[2]);
    }, col, { flip: false });
}
/** A curve through points (Catmull-Rom): t in 0..1. */
export function curve(pts) {
    const n = pts.length - 1;
    return (t) => {
        const x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = pts[i ? i - 1 : 0], b = pts[i], c = pts[i + 1], d = pts[i + 2 > n ? n : i + 2];
        const g = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
        return [g(0), g(1), g(2)];
    };
}
/** A tube along a curve through pts. rad: a number, or t -> r or [side, front]. hint: which way is its front. caps: round the ends. */
export function tube(pts, rad, col, { nu = 10, nv = 16, hint = [0, 0, 1], caps = true, loop = false } = {}) {
    nv = fewer(nv, Array.isArray(pts) ? Math.max(FINE < 0.35 ? 3 : 4, 3 * pts.length - 5) : FINE < 0.35 ? 5 : 7);
    const f = Array.isArray(pts) ? curve(pts) : pts, R = typeof rad === "function" ? rad : () => rad;
    let H = hint;
    const st = [];
    for (let j = 0; j <= nv; j++) {
        const t = j / nv, a = f(loop ? (t + 0.999) % 1 : Math.max(0, t - 0.01)), b = f(loop ? (t + 0.001) % 1 : Math.min(1, t + 0.01)), F = frameOf(sub(b, a), typeof H === "function" ? H(t) : H);
        if (typeof H !== "function") H = F[2];
        st.push([f(t), F]);
    }
    const ends = caps && !loop ? (FINE < 0.7 ? 1 : 3) : 0, tot = nv + 2 * ends;
    return surf(nu, tot, (u, v) => {
        const k = Math.round(v * tot); let j = k - ends, s = 1, o = 0;
        if (j < 0) { const q = (ends - k) / ends; s = Math.cos(q * Math.PI / 2); o = -Math.sin(q * Math.PI / 2); j = 0; }
        else if (j > nv) { const q = (j - nv) / ends; s = Math.cos(q * Math.PI / 2); o = Math.sin(q * Math.PI / 2); j = nv; }
        const r = R(j / nv), w = Array.isArray(r) ? r[0] : r, d = Array.isArray(r) ? r[1] : r, a = TAU * (u - 0.5);
        return at(st[j][0], st[j][1], w * s * Math.sin(a), Math.min(w, d) * o, d * s * Math.cos(a));
    }, typeof col === "function" ? (u, v, q) => col(u, clamp((v * tot - ends) / nv, 0, 1), q) : col, { flip: false, keep: "rows" });
}
/** A turned shape: rows of [radius, y] from bottom to top, round the up axis. */
export function lathe(o, rows, col, { nu = 24, F = WORLD, wav, rx = 1, rz = 1, soft = 0 } = {}) {
    const n = rows.length - 1, f = soft ? curve(rows.map((r) => [r[0], r[1], 0])) : null, nv = soft ? n * soft : n;
    return surf(nu, nv, (u, v) => {
        const r = f ? f(v) : rows[Math.round(v * n)], a = TAU * (u - 0.5), k = Math.max(0, r[0]) * (wav ? wav(a, v) : 1);
        return at(o, F, k * rx * Math.sin(a), r[1], k * rz * Math.cos(a));
    }, col, { flip: false, keep: soft ? "" : "rows" });
}
/** A ring (a band, a rim, a halo). */
export function ring(o, F, R, r, col, { nu = 10, nv = 32, rx = 1, rz = 1, from = 0, to = 360 } = {}) {
    const full = to - from >= 359.9;
    return tube((t) => { const a = (from + (to - from) * t) * D2R; return at(o, F, R * rx * Math.sin(a), 0, R * rz * Math.cos(a)); }, r, col, { nu, nv, loop: full, caps: !full, hint: F[1] });
}
/** A flat outline (points [x, y], seen from the front, going round) given thickness and a rounded edge. F: x, y and front. */
export function plate(o, F, pts, th, col, { bevel = 0.35, ctr = [0, 0], bend } = {}) {
    const n = pts.length, rows = [[0, 1], [1 - bevel, 1], [1 - bevel * 0.3, 0.72], [1, 0], [1 - bevel * 0.3, -0.72], [1 - bevel, -1], [0, -1]];
    return surf(n, rows.length - 1, (u, v) => {
        const q = pts[Math.round(u * n) % n], r = rows[Math.round(v * (rows.length - 1))], x = ctr[0] + (q[0] - ctr[0]) * r[0], y = ctr[1] + (q[1] - ctr[1]) * r[0];
        const z = r[1] * th / 2 + (bend ? bend(x, y) : 0);
        return at(o, F, x, y, z);
    }, col, { keep: "all" });
}
/** Put a shape somewhere else: every point and normal through a frame at o. */
export function place(g, o, F = WORLD, k = 1) {
    const p = g.p.slice(), n = g.n.slice();
    for (let a = 0; a < p.length; a += 3) {
        const q = at(o, F, p[a] * k, p[a + 1] * k, p[a + 2] * k), m = at([0, 0, 0], F, n[a], n[a + 1], n[a + 2]);
        p[a] = q[0]; p[a + 1] = q[1]; p[a + 2] = q[2]; n[a] = m[0]; n[a + 1] = m[1]; n[a + 2] = m[2];
    }
    return { p, n, c: g.c, i: g.i, t: g.t };
}
/** Several shapes as one. */
export function merge(list) {
    if (list.length === 1) return list[0];
    const sum = (k) => list.reduce((s, g) => s + g[k].length, 0), o = { p: new Float32Array(sum("p")), n: new Float32Array(sum("n")), c: new Float32Array(sum("c")), t: new Float32Array(sum("t")), i: new Uint32Array(sum("i")) };
    let a = 0, t = 0, x = 0;
    list.forEach((g) => { o.p.set(g.p, a); o.n.set(g.n, a); o.c.set(g.c, a); o.t.set(g.t, t); const b = a / 3; for (let q = 0; q < g.i.length; q++) o.i[x + q] = g.i[q] + b; a += g.p.length; t += g.t.length; x += g.i.length; });
    return o;
}
/** Points spread evenly over a ball (for curls, a pom-pom, fluff). */
export function spread(n) { const g = Math.PI * (3 - Math.sqrt(5)), out = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y); out.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r]); } return out; }
/** Bumps on a ball, like many small balls joined: how much further out the surface is in direction d. */
export function bumps(ctrs, size, h) { const cs = Math.cos(size); return (d) => { let m = -1; for (let i = 0; i < ctrs.length; i++) { const x = dot(d, ctrs[i]); if (x > m) m = x; } return h * Math.sqrt(Math.max(0, (m - cs) / (1 - cs))); }; }

/* Small tools for the Wardrobe's racks (js/wardRacks.js, js/wardStore.js): shapes made for the big character on the hub, made light enough for a room full of them. Dec 22 2026, QUEUE 344.
   A shape is js/shape3d.js's: { p, n, c, t, i }. Nothing here changes the shape it is given. */
import * as G from "./shape3d.js?v=2";
const { mul, add, unit } = G;

/** Light baked right into a shape that has a picture on it (those are never lit by the room), from high in front and a little to the left. */
export function lamplit(q, shine = 0, k = 1) {
    const L = unit([-0.35, 0.75, 0.62]), M = unit(add(L, [0, 0, 1])), c = new Float32Array(q.c.length);
    for (let i = 0; i < c.length; i += 3) { const n = [q.n[i], q.n[i + 1], q.n[i + 2]], u = 0.42 + 0.12 * n[1] + 0.62 * Math.max(0, G.dot(n, L)), h = shine ? shine * Math.pow(Math.max(0, G.dot(n, M)), 22) : 0; for (let j = 0; j < 3; j++) c[i + j] = Math.min(1, (q.c[i + j] * u + h * (0.4 + 0.6 * q.c[i + j])) * k); }
    return { p: q.p, n: q.n, c, t: q.t, i: q.i };
}
/** Every piece of a three.js group as plain shapes: [kind, shape, what it is (userData)]. */
export function pieces(root) {
    const out = []; root.updateMatrixWorld(true); root.traverse((m) => {
        if (!m.isMesh) return; const a = m.geometry.attributes, e = m.matrixWorld.elements, n = a.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), P = a.position.array, N = a.normal.array;
        for (let i = 0; i < n * 3; i += 3) for (let r = 0; r < 3; r++) { p[i + r] = e[r] * P[i] + e[4 + r] * P[i + 1] + e[8 + r] * P[i + 2] + e[12 + r]; q[i + r] = e[r] * N[i] + e[4 + r] * N[i + 1] + e[8 + r] * N[i + 2]; }
        out.push([m.material.userData.kind, { p, n: q, c: new Float32Array(a.color.array), t: a.uv ? new Float32Array(a.uv.array) : new Float32Array(n * 2), i: new Uint32Array(m.geometry.index.array) }, m]);
    }); return out;
}
/** Only the kind of surface is wanted, not a material. */
export const fake = (kind) => ({ userData: { kind }, dispose() {} });
/** Run make(put, hang) with its shapes made coarser (fine: 1 is the big character on the hub): [[kind, shape]]. */
export function coarse(fine, make) { const was = G.detail(fine), out = [], hang = []; try { make((k, g) => out.push([k, g]), hang); } finally { G.detail(was); } hang.forEach((h) => out.push([h.kind, h.g])); return out; }
/** The same shape with fewer corners: points closer together than `cell` become one. Edges stay sharp (a point keeps one normal and color for each side of an edge). */
export function thin(g, cell, pic) {
    if (!cell) return g; const N = g.p.length / 3, at = new Map(), sub = new Map(), pos = [], cnt = [], to = new Int32Array(N), own = [], n = [], c = [], t = [], k2 = [];
    for (let i = 0; i < N; i++) {
        const a = i * 3, X = Math.round(g.p[a] / cell), Y = Math.round(g.p[a + 1] / cell), Z = Math.round(g.p[a + 2] / cell), key = (X + 512) * 1048576 + (Y + 512) * 1024 + Z + 512; let q = at.get(key); if (q === undefined) { at.set(key, (q = cnt.length)); cnt.push(0); pos.push(0, 0, 0); } cnt[q]++; for (let j = 0; j < 3; j++) pos[q * 3 + j] += g.p[a + j];
        const k = q + "," + Math.round(g.n[a] * 1.3) + Math.round(g.n[a + 1] * 1.3) + Math.round(g.n[a + 2] * 1.3) + "," + Math.round(g.c[a] * 6) + Math.round(g.c[a + 1] * 6) + Math.round(g.c[a + 2] * 6) + (pic ? "," + Math.round(g.t[i * 2] * 24) : ""); let v = sub.get(k); if (v === undefined) { sub.set(k, (v = own.length)); own.push(q); k2.push(0); n.push(0, 0, 0); c.push(0, 0, 0); t.push(0, 0); } to[i] = v; k2[v]++; for (let j = 0; j < 3; j++) { n[v * 3 + j] += g.n[a + j]; c[v * 3 + j] += g.c[a + j]; } t[v * 2] += g.t[i * 2]; t[v * 2 + 1] += g.t[i * 2 + 1];
    }
    const M = own.length, P = new Float32Array(M * 3), Nn = new Float32Array(M * 3), Cc = new Float32Array(M * 3), Tt = new Float32Array(M * 2), ix = [], seen = new Set();
    for (let v = 0; v < M; v++) { const q = own[v], l = Math.hypot(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]) || 1; for (let j = 0; j < 3; j++) { P[v * 3 + j] = pos[q * 3 + j] / cnt[q]; Nn[v * 3 + j] = n[v * 3 + j] / l; Cc[v * 3 + j] = c[v * 3 + j] / k2[v]; } Tt[v * 2] = t[v * 2] / k2[v]; Tt[v * 2 + 1] = t[v * 2 + 1] / k2[v]; }
    for (let i = 0; i < g.i.length; i += 3) { const a = to[g.i[i]], b = to[g.i[i + 1]], d = to[g.i[i + 2]], A = own[a], B = own[b], D = own[d]; if (A === B || B === D || A === D) continue; const lo = Math.min(A, B, D), k = lo === A ? A + "," + B + "," + D : lo === B ? B + "," + D + "," + A : D + "," + A + "," + B; if (seen.has(k)) continue; seen.add(k); ix.push(a, b, d); }
    return { p: P, n: Nn, c: Cc, t: Tt, i: new Uint32Array(ix) };
}
/** Without what nobody can see: a rack stands against a wall, and nobody's eyes get closer to it than `z0` in front (nor does the mirror's). In the rack's own places. */
export function front(g, z0 = 26) {
    const p = g.p, keep = [], to = new Int32Array(p.length / 3).fill(-1); let n = 0; for (let t = 0; t < g.i.length; t += 3) {
        const i = g.i[t] * 3, j = g.i[t + 1] * 3, k = g.i[t + 2] * 3, a = p[j] - p[i], b = p[j + 1] - p[i + 1], c = p[j + 2] - p[i + 2], u = p[k] - p[i], v = p[k + 1] - p[i + 1], w = p[k + 2] - p[i + 2], nx = b * w - c * v, ny = c * u - a * w, nz = a * v - b * u;
        if (nx * ((nx > 0 ? 460 : -460) - p[i]) + ny * ((ny > 0 ? 190 : 50) - p[i + 1]) + nz * ((nz > 0 ? 480 : z0) - p[i + 2]) > 0) keep.push(g.i[t], g.i[t + 1], g.i[t + 2]);
    }
    if (keep.length === g.i.length) return g; for (const q of keep) if (to[q] < 0) to[q] = n++; const out = { p: new Float32Array(n * 3), n: new Float32Array(n * 3), c: new Float32Array(n * 3), t: new Float32Array(n * 2), i: new Uint32Array(keep.map((q) => to[q])) };
    for (let q = 0; q < to.length; q++) if (to[q] >= 0) { for (let j = 0; j < 3; j++) { out.p[to[q] * 3 + j] = g.p[q * 3 + j]; out.n[to[q] * 3 + j] = g.n[q * 3 + j]; out.c[to[q] * 3 + j] = g.c[q * 3 + j]; } out.t[to[q] * 2] = g.t[q * 2]; out.t[to[q] * 2 + 1] = g.t[q * 2 + 1]; } return out;
}
/** The same shape squeezed: k is [x, y, z]. */
export const squash = (g, k) => { const p = g.p.slice(), n = g.n.slice(); for (let i = 0; i < p.length; i += 3) { let l = 0; for (let j = 0; j < 3; j++) { p[i + j] *= k[j]; n[i + j] /= k[j]; l += n[i + j] * n[i + j]; } l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) n[i + j] /= l; } return { ...g, p, n }; };

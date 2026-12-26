/* ==========================================
   Anchor Board — how Fairwinds stays light (Dec 24 2026, QUEUE 387). The fair's island has some 9,000 shapes on it, and from the zip line all of it is in view at once. So every shape is there in four versions:
   the true one for up close, and three simpler ones, each allowed to be a little further from the true shape (LOOSE, in lengths; a student is 97 tall): fewer sides on what is round, fewer rows on what is straight, no
   cut-off edges on a timber, and what would be smaller than a dot not at all. All four use the same points, so they cost only the order the points are drawn in, and going from one to the next is one number
   (three.js drawRange): nothing is made again while walking, and there are no more draws. What moves, the ground and the plants have ways of their own (js/fairWorld.js).

   flat()                 js/coastSkin.js's own flat pieces (quad, box, beam), made faster, that know their simpler versions. The files that build the fair use this one. At Medium only thick timbers, and at Low none, have cut-off edges
   atOnce(gen)            runs a place's build to its end at once: the places are written as generators (function* pieces), so js/fairWorld.js can let the page breathe between two pieces of one
   chop(shape, size)      a shape that runs far (a road, all the boards of a walk) cut into pieces no wider than about size -> a list
   cells(shapes, most, wide)  the shapes sorted into places that weigh about the same: none over most triangles or wider than wide, unless it is one shape -> a list of lists
   lodJoin(shapes, loose) several shapes as one, with its versions -> { p, n, c, t, k, a, i, runs: [[from, count] x 4], box: [x0, y0, z0, x1, y1, z1] }, or null for none
   LOOSE[level]           how far off each version may be: [close, near, far, farthest]
   Pure: no three.js and no page in here.
========================================== */
import * as G from "./shape3d.js?v=2";
import { KINDS } from "./coastSkin.js?v=10";
export const LOOSE = [[0.14, 0.9, 2.4, 6], [0.22, 1.1, 2.8, 7], [0.6, 1.5, 3.4, 7.5]];
/** What nobody looks at the outline of may be that much further off. */
const ROUGH = Object.fromEntries([["rock", 3], ["rope", 1.8], ["land", 1.6], ["turf", 1.6], ["sand", 1.6], ["stone", 1.4], ["bark", 1.5]].map(([n, k]) => [Object.keys(KINDS).indexOf(n), k]));
/** Shapes that say themselves how to draw them more simply: the order of their points -> (looseness) => another order. */
const OWN = new WeakMap();
/** The versions of a flat() shape, found by the order its points are drawn in: a shape that is moved keeps that order (js/coastSkin.js place). lo, hi: each piece is drawn from this looseness up to that one. */
const KNOWN = new WeakMap();

/* ---------- flat pieces ---------- */
export function flat() {
    let cap = 64, V = 0, P = new Float32Array(cap * 3), Nn = new Float32Array(cap * 3), C = new Float32Array(cap * 3), Q = new Float32Array(cap * 2), seed = 17, lo = 0, hi = 0; const band = [], rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, fine = G.detail(0), cutFrom = fine > 0.9 ? [0.5, 1.1] : fine > 0.5 ? [0.7, 2.6] : [9, 9];
    const grow = () => { cap *= 2; const to = (a, n) => { const b = new Float32Array(cap * n); b.set(a); return b; }; P = to(P, 3); Nn = to(Nn, 3); C = to(C, 3); Q = to(Q, 2); };
    const dot4 = (v, n, c, u, w) => { const a = V * 3; P[a] = v[0]; P[a + 1] = v[1]; P[a + 2] = v[2]; Nn[a] = n[0]; Nn[a + 1] = n[1]; Nn[a + 2] = n[2]; C[a] = c[0]; C[a + 1] = c[1]; C[a + 2] = c[2]; Q[V * 2] = u; Q[V * 2 + 1] = w; V++; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const me = {
        /** As js/coastSkin.js flat().quad. */
        quad(a, b, c, d, col, { out, grain = "v", at, n: own } = {}) {
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]; let vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
            if (l < 1e-6) { vx = c[0] - a[0]; vy = c[1] - a[1]; vz = c[2] - a[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; } nx /= l; ny /= l; nz /= l;
            const w = Math.max(far(a, b), far(c, d)), h = Math.max(far(a, d), far(b, c)), s = at ? at[0] : rnd() * 400, t = at ? at[1] : rnd() * 400, many = Array.isArray(col[0]), over = out && nx * out[0] + ny * out[1] + nz * out[2] < 0, n = over ? [-nx, -ny, -nz] : [nx, ny, nz], u = grain === "u";
            if (V + 4 > cap) grow(); const one = (v, k, x, y) => dot4(v, own ? own[k] : n, many ? col[k] : col, s + (u ? y : x), t + (u ? x : y)); if (over) { one(b, 1, w, 0); one(a, 0, 0, 0); one(d, 3, 0, h); one(c, 2, w, h); } else { one(a, 0, 0, 0); one(b, 1, w, 0); one(c, 2, w, h); one(d, 3, 0, h); }
            // how small it may look before it is left out: a sliver, or a scrap of cloth
            const slim = Math.min(w, h), size = Math.max(w, h); band.push(lo, hi || Math.min(slim * 4, Math.sqrt((slim * size) / 2), size)); return me;
        },
        /** A box standing on y0. col: one color, or [low, high]. */
        box(x0, y0, z0, x1, y1, z1, col, o = {}) {
            const two = Array.isArray(col[0]), a = two ? col[0] : col, b = two ? col[1] : col, s = [a, a, b, b], g = { grain: o.grain || "v" }, dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), dz = Math.abs(z1 - z0), top = { grain: x1 - x0 > z1 - z0 ? "u" : "v" }, whole = body(dx, dy, dz), side = (p, q) => { hi = Math.min(whole, 2.4 * Math.min(p, q)); };
            side(dx, dy); me.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], s, { out: [0, 0, 1], ...g }).quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], s, { out: [0, 0, -1], ...g }); side(dz, dy); me.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], s, { out: [1, 0, 0], ...g }).quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], s, { out: [-1, 0, 0], ...g });
            side(dx, dz); me.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], b, { out: [0, 1, 0], ...top }); if (o.low !== false) me.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], a, { out: [0, -1, 0], ...top }); hi = 0; return me;
        },
        /** A box in any frame, its edges cut off by e. o: its middle, F: its axes, h: half its size along each. The grain runs along its longest side. ends: false leaves out the two ends of that side. */
        beam(o, F, h, col, e = 0.8, { ends = true, low = true } = {}) {
            const [ha, hb, hc] = h, L = ha >= hb && ha >= hc ? 0 : hb >= hc ? 1 : 2, two = Array.isArray(col[0]), c0 = two ? col[0] : col, c1 = two ? col[1] : col, su = rnd() * 400, sv = rnd() * 400, cut = e >= cutFrom[0] && Math.min(ha, hb, hc) >= cutFrom[1], whole = body(2 * ha, 2 * hb, 2 * hc);
            /** One side: its four corners on the beam's own map, x, y, z after each other, and which way it faces there. */
            const face = (q, nx, ny, nz) => {
                if (V + 4 > cap) grow(); const N = [F[0][0] * nx + F[1][0] * ny + F[2][0] * nz, F[0][1] * nx + F[1][1] * ny + F[2][1] * nz, F[0][2] * nx + F[1][2] * ny + F[2][2] * nz], nl = Math.hypot(...N) || 1; N[0] /= nl; N[1] /= nl; N[2] /= nl;
                const v = []; for (let i = 0; i < 12; i += 3) { const x = q[i], y = q[i + 1], z = q[i + 2]; v.push([o[0] + F[0][0] * x + F[1][0] * y + F[2][0] * z, o[1] + F[0][1] * x + F[1][1] * y + F[2][1] * z, o[2] + F[0][2] * x + F[1][2] * y + F[2][2] * z]); }
                const w = Math.max(far(v[0], v[1]), far(v[2], v[3])), t = Math.max(far(v[0], v[3]), far(v[1], v[2])), along = Math.abs(q[3 + L] - q[L]) > Math.abs(q[9 + L] - q[L]), ax = v[1][0] - v[0][0], ay = v[1][1] - v[0][1], az = v[1][2] - v[0][2], flat3 = far(v[0], v[3]) < 1e-6, k3 = flat3 ? 2 : 3, bx = v[k3][0] - v[0][0], by = v[k3][1] - v[0][1], bz = v[k3][2] - v[0][2], over = (ay * bz - az * by) * N[0] + (az * bx - ax * bz) * N[1] + (ax * by - ay * bx) * N[2] < 0;
                const one = (i, x, y) => { const f = two ? Math.min(1, Math.max(0, q[i * 3 + 1] / hb / 2 + 0.5)) : 0; dot4(v[i], N, two ? [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f] : c0, su + (along ? y : x), sv + (along ? x : y)); }; if (over) { one(1, w, 0); one(0, 0, 0); one(3, 0, t); one(2, w, t); } else { one(0, 0, 0); one(1, w, 0); one(2, w, t); one(3, 0, t); }
                band.push(lo, hi);
            };
            const six = (d) => { for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, slim = Math.min(whole, 4.8 * Math.min(h[b], h[c])); for (const s of [1, -1]) { if (a === L && !ends) continue; if (a === 1 && s < 0 && !low) continue; const q = new Array(12), p = h[b] - d, r = h[c] - d; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { q[i * 3 + a] = s * h[a]; q[i * 3 + b] = u * p; q[i * 3 + c] = v * r; }); if (!d) hi = slim; face(q, a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0); } } };
            if (cut) {
                hi = EDGE; six(e);
                for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; if (a !== L && !ends) continue; for (const s of [1, -1]) for (const t of [1, -1]) { if (!low && ((b === 1 && s < 0) || (c === 1 && t < 0))) continue; const q = new Array(12), n = [0, 0, 0]; [[-1, 1], [1, 1], [1, 0], [-1, 0]].forEach(([k, u], i) => { q[i * 3 + a] = k * (h[a] - e); q[i * 3 + b] = s * (h[b] - (u ? 0 : e)); q[i * 3 + c] = t * (h[c] - (u ? e : 0)); }); n[b] = s; n[c] = t; face(q, ...n); } }
                if (e >= 0.9) for (let k = low ? 0 : 4; k < 8; k++) { const s = [k & 1 ? 1 : -1, k & 4 ? 1 : -1, k & 2 ? 1 : -1], m = [0, 1, 2].map((a) => [0, 1, 2].map((q) => s[q] * (h[q] - (q === a ? 0 : e)))); face([...m[0], ...m[1], ...m[2], ...m[2]], ...s); }
                lo = EDGE;
            }
            six(0); lo = hi = 0; return me;
        },
        done() {
            const p = P.slice(0, V * 3), n = Nn.slice(0, V * 3), c = C.slice(0, V * 3), q = Q.slice(0, V * 2), i = new Uint32Array((V / 4) * 6); for (let k = 0, x = 0; k < V; k += 4) { i[x++] = k; i[x++] = k + 1; i[x++] = k + 2; i[x++] = k; i[x++] = k + 2; i[x++] = k + 3; }
            KNOWN.set(i, Float32Array.from(band)); return { p, n, c, t: new Float32Array(V * 2), i, q };
        },
    };
    return me;
}
/** Up to this looseness a timber keeps its cut-off edges; past it, it is a plain box. */
const EDGE = 0.6;
/** How loose it may get before a box this big is not worth drawing: by its second longest side, so a rail is still there when a nail is not. */
const body = (a, b, c) => { const most = Math.max(a, b, c), mid = a + b + c - most - Math.min(a, b, c); return 1.7 * mid * long(mid, most); };
/** What is long shows longer than what is only thick: a spoke, a pole, a chain is still a line when a knob as thick is gone. */
const long = (slim, L) => (L > slim * 8 ? Math.min(4, Math.max(1, L / 28)) : 1);

export function atOnce(gen) { let q = gen.next(); while (!q.done) q = gen.next(); return q.value; }

/* ---------- the simpler versions of a shape made on a grid ---------- */
/** The rows and columns a shape was made on: [columns + 1, rows + 1, turned over, which of its squares are there (null: all)], or null when it was made some other way. */
function gridOf(g) {
    const V = g.p.length / 3, i = g.i, N = i.length; if (N < 6 || N % 6) return null; const o = i[0], flip = i[1] !== o + 1, W = flip ? i[1] - o : i[2] - o; if (W < 2 || (flip && i[2] !== o + 1)) return null; const H = V / W; if (H < 2 || H !== (H | 0) || N > (W - 1) * (H - 1) * 6) return null;
    const whole = N === (W - 1) * (H - 1) * 6, there = whole ? null : new Uint8Array(W * H), step = whole ? Math.max(6, 6 * Math.floor(N / 90)) : 6; for (let k = 0; k < N; k += step) { const a = i[k]; if (i[k + 1] !== a + (flip ? W : 1) || i[k + 2] !== a + (flip ? 1 : W) || i[k + 3] !== a + 1 || (i[k + 4] !== a + W + 1 && i[k + 5] !== a + W + 1)) return null; if (there) there[a] = 1; } return [W, H, flip, there];
}
/** How far point k is from the straight line between a and b, and how far its color is from what lies between theirs. */
function off(p, c, kk, a, b, k) {
    const o = kk ? [kk[a * 4 + 3], kk[b * 4 + 3], kk[k * 4 + 3]] : null; a *= 3; b *= 3; k *= 3; const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = dx * dx + dy * dy + dz * dz, ex = p[k] - p[a], ey = p[k + 1] - p[a + 1], ez = p[k + 2] - p[a + 2]; let s = l > 1e-9 ? (ex * dx + ey * dy + ez * dz) / l : 0; s = s < 0 ? 0 : s > 1 ? 1 : s; const x = ex - dx * s, y = ey - dy * s, z = ez - dz * s;
    let q = 0; for (let i = 0; i < 3; i++) { const d = Math.abs(c[k + i] - c[a + i] - (c[b + i] - c[a + i]) * s); if (d > q) q = d; } if (o) { const d = Math.abs(o[2] - o[0] - (o[1] - o[0]) * s) * 0.5; if (d > q) q = d; } return Math.max(Math.sqrt(x * x + y * y + z * z), q > 0.03 ? q * Math.sqrt(l) * 0.3 : 0);
}
const NOTHING = new Uint32Array(0);
/** Is it all four-cornered pieces, one after another (a flat() of js/coastSkin.js, a sign)? */
function allQuads(g) { const V = g.p.length / 3, i = g.i; if (V % 4 || i.length !== V * 1.5) return false; for (let k = 0, v = 0; k < i.length; k += 6, v += 4) for (let j = 0; j < 6; j++) if (i[k + j] < v || i[k + j] > v + 3) return false; return true; }
/** From how loose each of them may be left out. */
function bandOf(g) { const p = g.p, n = p.length / 12, b = new Float32Array(n * 2), d = (a, c) => Math.hypot(p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2]); for (let q = 0; q < n; q++) { const o = q * 12, w = Math.max(d(o, o + 3), d(o + 6, o + 9)), h = Math.max(d(o, o + 9), d(o + 3, o + 6)), slim = Math.min(w, h); b[q * 2 + 1] = Math.min(slim * 4, Math.sqrt((slim * Math.max(w, h)) / 2) * 1.4); } return b; }
/** A small round thing that isn't on a grid (a bulb): its outermost points toward these sides, as a plain solid. */
const EIGHT = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], EIGHTS = [[0, 1, 2], [1, 3, 2], [3, 4, 2], [4, 0, 2], [1, 0, 5], [3, 1, 5], [4, 3, 5], [0, 4, 5]], FOUR = [[0, 1, 0], [0.94, -0.34, 0], [-0.47, -0.34, 0.82], [-0.47, -0.34, -0.82]], FOURS = [[0, 2, 1], [0, 3, 2], [0, 1, 3], [1, 2, 3]];
function solidOf(p, sides, list) { const at = sides.map(([x, y, z]) => { let m = -Infinity, k = 0; for (let i = 0; i < p.length; i += 3) { const d = p[i] * x + p[i + 1] * y + p[i + 2] * z; if (d > m + 1e-6) { m = d; k = i / 3; } } return k; }); return Uint32Array.from(list.flatMap((t) => t.map((i) => at[i]))); }
/** All versions of one shape: a list of orders, one for each looseness. */
function versions(g, loose) {
    const own = OWN.get(g.i); if (own) return loose.map(own);
    let known = KNOWN.get(g.i); if (!known && allQuads(g)) { known = bandOf(g); if (g.i[1] !== 1 || g.i[4] !== 2) return loose.map((e) => { const o = []; for (let q = 0; q < known.length / 2; q++) if (known[q * 2 + 1] > e) for (let k = 0; k < 6; k++) o.push(g.i[q * 6 + k]); return Uint32Array.from(o); }); } if (known) return loose.map((e) => { let n = 0; for (let k = 0; k < known.length; k += 2) if (known[k] <= e && known[k + 1] > e) n++; const o = new Uint32Array(n * 6); let x = 0; for (let k = 0, v = 0; k < known.length; k += 2, v += 4) if (known[k] <= e && known[k + 1] > e) { o[x++] = v; o[x++] = v + 1; o[x++] = v + 2; const a = (v + 2) * 3, b = a + 3; if (g.p[a] !== g.p[b] || g.p[a + 1] !== g.p[b + 1] || g.p[a + 2] !== g.p[b + 2]) { o[x++] = v; o[x++] = v + 2; o[x++] = v + 3; } } return x === o.length ? o : o.slice(0, x); });
    if (g.k && ROUGH[g.k[2]]) loose = loose.map((e) => e * ROUGH[g.k[2]]); const q = gridOf(g), p = g.p, c = g.c, far = (a, b) => { a *= 3; b *= 3; const x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]; return Math.sqrt(x * x + y * y + z * z); };
    if (!q) { const b = boxOf(p), z = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((x, y) => x - y), s = z[1] * 1.5, small = p.length <= 60 && z[0] > z[2] * 0.2; return loose.map((e) => (e >= s ? NOTHING : small && g.i.length > 24 && e > z[1] * 0.42 ? solidOf(p, FOUR, FOURS) : small && g.i.length > 24 && e > z[1] * 0.12 ? solidOf(p, EIGHT, EIGHTS) : g.i)); }
    const [W, H, flip, there] = q; let U = 0, wide = 0, L = 0, pole = false; for (let j = 0; j < H; j++) { let u = 0; for (let i = 1, k = j * W; i < W; i++, k++) u += far(k, k + 1); if (u > U) { U = u; wide = j; } if (u < 1e-3) pole = true; if (j) { let m = 0; for (let i = 0; i < W; i += Math.max(1, W >> 2)) m = Math.max(m, far(j * W + i, (j - 1) * W + i)); L += m; } }
    const closed = W > 3 && far(wide * W, wide * W + W - 1) < 1e-3, slim = closed ? U / Math.PI : U, thick = 1.6 * Math.min(slim, L) * long(Math.min(slim, L), Math.max(slim, L)), rowsAt = [...new Set([wide, H >> 1, H - 1])], colsAt = [...new Set([0, Math.floor(W / 3), Math.floor((2 * W) / 3)])], nu = W - 1, nv = H - 1;
    return loose.map((e) => {
        if (e >= thick) return NOTHING; let m = 1; if (closed) { const r = U / Math.PI / 2; m = e > r * 0.5 ? 3 : Math.max(3, Math.ceil(Math.PI / Math.acos(1 - e / r))); }
        const pick = (m2) => Array.from({ length: m2 + 1 }, (_, i) => Math.round((i * nu) / m2)), good = (u) => { for (const j of rowsAt) for (let i = 0; i < u.length - 1; i++) for (let k = u[i] + 1; k < u[i + 1]; k++) if (off(p, c, g.k, j * W + u[i], j * W + u[i + 1], j * W + k) > e * 1.02) return false; return true; };
        let u = null; while (m < nu && !(good((u = pick(m))))) { u = null; m = Math.max(m + 1, Math.round(m * 1.3)); } if (!u) u = pick(nu);
        const v = [0]; while (v[v.length - 1] < nv) { const a = v[v.length - 1]; let b = a + 1; grow: while (b < nv) { for (const i of colsAt) for (let k = a + 1; k <= b; k++) if (off(p, c, g.k, a * W + i, (b + 1) * W + i, k * W + i) > e) break grow; b++; } v.push(b); }
        if (!pole && u.length === W && v.length === H) return g.i;
        if (there) { // some of it is cut out: a wide square where all of it is there, else the small ones
            const o = [], sq = (a, b, d, f) => (flip ? o.push(a, d, b, b, d, f) : o.push(a, b, d, b, f, d)); for (let j = 0; j < v.length - 1; j++) for (let i = 0; i < u.length - 1; i++) { let n = 0, m = 0; for (let y = v[j]; y < v[j + 1]; y++) for (let x = u[i]; x < u[i + 1]; x++) { m++; n += there[y * W + x]; } if (n > m * 0.8) sq(v[j] * W + u[i], v[j] * W + u[i + 1], v[j + 1] * W + u[i], v[j + 1] * W + u[i + 1]); else if (n) for (let y = v[j]; y < v[j + 1]; y++) for (let x = u[i]; x < u[i + 1]; x++) if (there[y * W + x]) { const a = y * W + x; sq(a, a + 1, a + W, a + W + 1); } } return Uint32Array.from(o);
        }
        const o = new Uint32Array((u.length - 1) * (v.length - 1) * 6); let x = 0;
        for (let j = 0; j < v.length - 1; j++) for (let i = 0; i < u.length - 1; i++) { const a = v[j] * W + u[i], b = v[j] * W + u[i + 1], d = v[j + 1] * W + u[i], f = v[j + 1] * W + u[i + 1]; if (far(a, b) > 1e-3) { o[x++] = a; if (flip) { o[x++] = d; o[x++] = b; } else { o[x++] = b; o[x++] = d; } } if (far(d, f) > 1e-3) { o[x++] = b; if (flip) { o[x++] = d; o[x++] = f; } else { o[x++] = f; o[x++] = d; } } }
        return o.slice(0, x);
    });
}
export function boxOf(p, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]) { for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } return b; }

/** Some points of g and what is drawn between them, as a shape of its own. */
const part = (g, list, order) => { const o = { q: null, round: 0 }; for (const [n, w] of [["p", 3], ["n", 3], ["c", 3], ["t", 2], ["k", 4], ["a", 1]]) if (g[n]) { const from = g[n], to = (o[n] = new Float32Array(list.length * w)); for (let i = 0; i < list.length; i++) for (let j = 0; j < w; j++) to[i * w + j] = from[list[i] * w + j]; } o.i = order; return o; };
/**
 * Cloth in stripes, each made of its own four-cornered pieces (js/fairMidwayParts.js cloth()): P its points, order how they are drawn, list the stripes [first piece, across, along]; every other piece stands for itself.
 * A simpler version takes several pieces of one stripe together where that shows no more than the looseness.
 */
export function striped(P, order, list) {
    const N = P.length / 12, taken = new Uint8Array(N), at = (k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], far = (a, b, c) => { const d = G.sub(c, a), l = G.dot(d, d) || 1, e = G.sub(b, a), s = Math.min(1, Math.max(0, G.dot(e, d) / l)); return G.len(G.sub(e, G.mul(d, s))); };
    for (const [q0, m, n] of list) taken.fill(1, q0, q0 + m * n); const rest = []; for (let q = 0; q < N; q++) if (!taken[q]) { const o = q * 4, w = G.len(G.sub(at(o), at(o + 1))), h = G.len(G.sub(at(o), at(o + 3))); rest.push([o, 3 * Math.max(Math.min(w, h), Math.min(w, h, 1) * 2)]); }
    OWN.set(order, (e) => {
        if (e < 0.3) return order; const o = []; for (const [v, s] of rest) if (e < s) o.push(v, v + 1, v + 2, v, v + 2, v + 3);
        for (const [q0, m, n] of list) {
            // corner i across, j along
            const c = (i, j) => { const a = Math.min(i, m - 1), b = Math.min(j, n - 1); return (q0 + a * n + b) * 4 + (i > a ? (j > b ? 2 : 1) : j > b ? 3 : 0); }, run = (k, f) => { const r = [0]; while (r[r.length - 1] < k) { const a = r[r.length - 1]; let b = a + 1; while (b < k) { let ok = true; for (let x = a + 1; ok && x <= b; x++) ok = f(a, x, b + 1) < e; if (!ok) break; b++; } r.push(b); } return r; };
            const h = m >> 1, across = G.len(G.sub(at(c(0, n >> 1)), at(c(m, n >> 1)))) + G.len(G.sub(at(c(0, n)), at(c(m, n)))), along = G.len(G.sub(at(c(h, 0)), at(c(h, n)))); if (e > 1.6 * Math.min(across, along)) continue;
            const u = run(m, (a, x, b) => Math.max(far(at(c(a, n)), at(c(x, n)), at(c(b, n))), far(at(c(a, n >> 1)), at(c(x, n >> 1)), at(c(b, n >> 1))))), v = run(n, (a, x, b) => far(at(c(h, a)), at(c(h, x)), at(c(h, b)))); for (let i = 0; i < u.length - 1; i++) for (let j = 0; j < v.length - 1; j++) { const A = c(u[i], v[j]), C = (q0 + (u[i + 1] - 1) * n + v[j + 1] - 1) * 4 + 2, B = (q0 + (u[i + 1] - 1) * n + v[j]) * 4 + 1, D = (q0 + u[i] * n + v[j + 1] - 1) * 4 + 3; o.push(A, B, C, A, C, D); }
        } return Uint32Array.from(o);
    }); return order;
}

export function chop(g, size) {
    if (OWN.has(g.i)) return [g]; const p = g.p, b = boxOf(p), wide = Math.max(b[3] - b[0], b[5] - b[2]); if (wide <= size * 1.3) return [g]; const q = gridOf(g);
    if (q) { // a road, a long rope: so many rows (and columns) each
        const [W, H] = q, far = (a, c) => Math.hypot(p[a * 3] - p[c * 3], p[a * 3 + 1] - p[c * 3 + 1], p[a * 3 + 2] - p[c * 3 + 2]); let L = 0, U = 0; const m = W >> 1, r = H >> 1; for (let j = 1; j < H; j++) L += far(j * W + m, (j - 1) * W + m); for (let i = 1; i < W; i++) U += far(r * W + i, r * W + i - 1);
        const nj = Math.min(H - 1, Math.max(1, Math.round(L / size))), ni = far(r * W, r * W + W - 1) < 1e-3 ? 1 : Math.min(W - 1, Math.max(1, Math.round(U / size))), out = []; if (ni * nj === 1) return [g];
        for (let y = 0; y < nj; y++) for (let x = 0; x < ni; x++) { const j0 = Math.round((y * (H - 1)) / nj), j1 = Math.round(((y + 1) * (H - 1)) / nj), i0 = Math.round((x * (W - 1)) / ni), i1 = Math.round(((x + 1) * (W - 1)) / ni), w = i1 - i0 + 1, list = []; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) list.push(j * W + i); const o = new Uint32Array((j1 - j0) * (i1 - i0) * 6); let k = 0; for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, d = a + w; if (q[3] && !q[3][(j0 + j) * W + i0 + i]) continue; if (q[2]) { o[k++] = a; o[k++] = d; o[k++] = a + 1; o[k++] = a + 1; o[k++] = d; o[k++] = d + 1; } else { o[k++] = a; o[k++] = a + 1; o[k++] = d; o[k++] = a + 1; o[k++] = d + 1; o[k++] = d; } } if (k) out.push(part(g, list, k === o.length ? o : o.slice(0, k))); }
        return out;
    }
    let band = KNOWN.get(g.i); if (!band) { if (!allQuads(g) || g.i[1] !== 1 || g.i[4] !== 2) return [g]; band = bandOf(g); }
    const by = new Map(), n = p.length / 12; for (let k = 0; k < n; k++) { const a = k * 12, x = (p[a] + p[a + 3] + p[a + 6] + p[a + 9]) / 4, z = (p[a + 2] + p[a + 5] + p[a + 8] + p[a + 11]) / 4, id = Math.floor(x / size) * 4096 + Math.floor(z / size); let l = by.get(id); if (!l) by.set(id, (l = [])); l.push(k); }
    return [...by.values()].map((l) => { const list = new Uint32Array(l.length * 4), o = new Uint32Array(l.length * 6), bd = new Float32Array(l.length * 2); l.forEach((k, m) => { for (let j = 0; j < 4; j++) list[m * 4 + j] = k * 4 + j; const v = m * 4; o.set([v, v + 1, v + 2, v, v + 2, v + 3], m * 6); bd[m * 2] = band[k * 2]; bd[m * 2 + 1] = band[k * 2 + 1]; }); KNOWN.set(o, bd); return part(g, list, o); });
}

export function cells(shapes, most, wide) {
    const all = shapes.filter((g) => g.i.length).map((g) => { const b = boxOf(g.p); return [g, (b[0] + b[3]) / 2, (b[2] + b[5]) / 2, g.i.length / 3]; }), out = [];
    const split = (l) => {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, w = 0; for (const q of l) { x0 = Math.min(x0, q[1]); x1 = Math.max(x1, q[1]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); w += q[3]; } const span = Math.max(x1 - x0, z1 - z0);
        if (l.length < 2 || span < 60 || (w <= most && span <= wide) || (w < most * 0.4 && span <= wide * 1.7)) { out.push(l.map((q) => q[0])); return; }
        const k = x1 - x0 > z1 - z0 ? 1 : 2; l.sort((a, b) => a[k] - b[k]); let n = 0, at = 0, best = Infinity; for (let i = 0; i < l.length - 1; i++) { n += l[i][3]; const gap = l[i + 1][k] - l[i][k], cost = Math.abs(n / w - 0.5) * span - Math.min(gap, span * 0.12) * 1.5; if (cost < best) { best = cost; at = i + 1; } } split(l.slice(0, at)); split(l.slice(at));
    }; if (all.length) split(all); return out;
}

export function lodJoin(shapes, loose) {
    if (!shapes.length) return null; const all = shapes.map((g) => versions(g, loose)), maps = []; let V = 0;
    // only the points that some version draws
    shapes.forEach((g, s) => { const m = new Int32Array(g.p.length / 3).fill(-1); for (const l of all[s]) for (let q = 0; q < l.length; q++) if (m[l[q]] < 0) m[l[q]] = 0; for (let k = 0; k < m.length; k++) if (m[k] === 0) m[k] = V++; maps.push(m); }); if (!V) return null;
    const has = shapes[0], o = { p: new Float32Array(V * 3), n: new Float32Array(V * 3), c: new Float32Array(V * 3), t: new Float32Array(V * 2), k: has.k ? new Float32Array(V * 4) : null, a: has.a ? new Float32Array(V) : null, i: new (V < 65536 ? Uint16Array : Uint32Array)(all.reduce((n, v) => n + v.reduce((m, l) => m + l.length, 0), 0)) };
    shapes.forEach((g, s) => { const m = maps[s]; for (let k = 0; k < m.length; k++) { const v = m[k]; if (v < 0) continue; for (let j = 0; j < 3; j++) { o.p[v * 3 + j] = g.p[k * 3 + j]; o.n[v * 3 + j] = g.n[k * 3 + j]; o.c[v * 3 + j] = g.c[k * 3 + j]; } o.t[v * 2] = g.t[k * 2]; o.t[v * 2 + 1] = g.t[k * 2 + 1]; if (o.k) for (let j = 0; j < 4; j++) o.k[v * 4 + j] = g.k[k * 4 + j]; if (o.a) o.a[v] = g.a[k]; } });
    const runs = []; let x = 0; loose.forEach((_, e) => { const from = x; shapes.forEach((g, s) => { const l = all[s][e], m = maps[s]; for (let q = 0; q < l.length; q++) o.i[x++] = m[l[q]]; }); runs.push([from, x - from]); }); o.runs = runs; o.box = boxOf(o.p); return o;
}

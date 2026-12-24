/* What can be seen of the Wardrobe from where you stand (js/ward3d.js uses it; Dec 22 2026, QUEUE 346). The room is a few very big shapes, so three.js would always draw all of it,
   behind you too, and its mirror (the same room again, turned over behind a hole in the wall) would draw it a second time, mostly behind solid wall. Nothing here adds a picture or
   changes one: it only leaves out what the view can't show. Shapes are sorted by the way they lie, so one unbroken run of each covers what you see.
   around(T, q): the shape as one or two shapes: what lies near the middle of the room, and the rest sorted round it like a clock.
   through(T, q, eyes): the shape for the mirror: only the triangles somebody could see in it from anywhere they can stand, sorted round the mirror.
   look(cam, ring, glass, on): just before a picture is made: choose the run of each shape in `ring` and of each child of `glass`. on: may the mirror show at all? */
import { W, GLASS } from "./hallStops.js?v=11";
const A = GLASS.x - GLASS.w - 2, B = GLASS.x + GLASS.w + 2, NEAR = 24, BINS = 24, MID = 150;   // the opening, left to right; nobody stands closer to it than NEAR; slices of the clock; how far the middle of the room goes
const box = () => ({ n: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }), P6 = Array.from({ length: 5 }, () => [0, 0, 0, 0]);
const grow = (f, p, i, j, k) => { f.x0 = Math.min(f.x0, p[i], p[j], p[k]); f.x1 = Math.max(f.x1, p[i], p[j], p[k]); f.y0 = Math.min(f.y0, p[i + 1], p[j + 1], p[k + 1]); f.y1 = Math.max(f.y1, p[i + 1], p[j + 1], p[k + 1]); f.z0 = Math.min(f.z0, p[i + 2], p[j + 2], p[k + 2]); f.z1 = Math.max(f.z1, p[i + 2], p[j + 2], p[k + 2]); };
const same = (T, q, list) => { const g = new T.BufferGeometry(); for (const n in q.attributes) g.setAttribute(n, q.attributes[n]); g.setIndex(new T.BufferAttribute(list, 1)); return g; };   // the same points, other triangles
/** The triangles (out, N numbers, each with its slice in bin) put in order, `times` over (twice: a run can go past the end and start again). */
function pack(T, q, out, N, bin, bins, times) {
    const list = new Uint32Array(N * times); let at = 0; for (const f of bins) { f.at = f.end = at; at += f.n; } for (let t = 0; t < N; t += 3) { const f = bins[bin[t / 3]]; list[f.end++] = out[t]; list[f.end++] = out[t + 1]; list[f.end++] = out[t + 2]; } if (times > 1) list.copyWithin(N, 0, N);
    const g = same(T, q, list); g.userData.bins = bins.filter((f) => f.n); g.userData.all = N; return g;
}
export function around(T, q) {
    const p = q.attributes.position.array, ix = q.index.array, mid = [], out = new Uint32Array(ix.length), bin = new Uint8Array(ix.length / 3), bins = Array.from({ length: BINS }, box), { x: cx, z: cz } = W.STAGE; let N = 0; const near = (i) => Math.hypot(p[i] - cx, p[i + 2] - cz) < MID;
    for (let t = 0; t < ix.length; t += 3) {
        const i = ix[t] * 3, j = ix[t + 1] * 3, k = ix[t + 2] * 3, x = (p[i] + p[j] + p[k]) / 3 - cx, z = (p[i + 2] + p[j + 2] + p[k + 2]) / 3 - cz; if (near(i) || near(j) || near(k) || x * x + z * z < MID * MID) { mid.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
        const b = Math.min(BINS - 1, Math.floor((0.5 + Math.atan2(x, z) / (2 * Math.PI)) * BINS)), f = bins[b]; bin[N / 3] = b; f.n += 3; out[N++] = ix[t]; out[N++] = ix[t + 1]; out[N++] = ix[t + 2]; grow(f, p, i, j, k);
    }
    const L = []; if (mid.length) L.push(same(T, q, new Uint32Array(mid))); if (N) L.push(pack(T, q, out, N, bin, bins, 2)); return L;
}
const BENDS = (x0, x1) => [A, x0, A, x1, B, x0, B, x1], ES = [NEAR, 0, 0, 0, 0, 0, 0];
export function through(T, q, eyes) {
    const p = q.attributes.position.array, ix = q.index.array, [x0, x1] = eyes[0], [y0, y1] = eyes[1], FAR = W.S - W.N - 20, bend = BENDS(x0, x1), out = new Uint32Array(ix.length), bin = new Uint8Array(ix.length / 3), bins = Array.from({ length: BINS }, () => box()); ES[1] = FAR; let N = 0;
    for (let t = 0; t < ix.length; t += 3) {
        const i = ix[t] * 3, j = ix[t + 1] * 3, k = ix[t + 2] * 3, a = p[j] - p[i], b = p[j + 1] - p[i + 1], c = p[j + 2] - p[i + 2], u = p[k] - p[i], v = p[k + 1] - p[i + 1], w = p[k + 2] - p[i + 2], nx = b * w - c * v, ny = c * u - a * w, nz = a * v - b * u, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (!l) continue;
        const up = ny * ((ny > 0 ? y1 : y0) - p[i + 1]) + l; if (nx * ((nx > 0 ? x1 : x0) - p[i]) + up + nz * (W.S + (nz > 0 ? FAR : NEAR) - p[i + 2]) <= 0) continue;   // it faces away from everywhere
        // eyes e in front of the mirror look past its two edges at this corner, d in front of it: from lo to hi across. Facing is a plane, so the corners of that patch of floor are enough
        let see = false; for (let m = i, r = 0; r < 3 && !see; m = r++ ? k : j) {
            const X = p[m], d = Math.max(0.5, W.S - p[m + 2]); let n = 2; for (let o = 0; o < 8; o += 2) { const g = bend[o] - X; if (g > 1e-3 || g < -1e-3) { const e = ((bend[o + 1] - bend[o]) * d) / g; if (e > NEAR && e < FAR) ES[n++] = e; } }
            for (let o = 0; o < n; o++) { const e = ES[o], g = Math.max(x0, (A * (e + d) - X * e) / d), h = Math.min(x1, (B * (e + d) - X * e) / d); if (g <= h + 0.01 && nx * ((nx > 0 ? h : g) - p[i]) + up + nz * (W.S + e - p[i + 2]) > 0) { see = true; break; } }
        }
        if (!see) continue; const d = W.S - (p[i + 2] + p[j + 2] + p[k + 2]) / 3, z = Math.min(BINS - 1, Math.max(0, Math.floor((0.5 + Math.atan2((p[i] + p[j] + p[k]) / 3 - GLASS.x, Math.max(1, d)) / Math.PI) * BINS))), f = bins[z]; bin[N / 3] = z; f.n += 3; out[N++] = ix[t]; out[N++] = ix[t + 1]; out[N++] = ix[t + 2];
        grow(f, p, i, j, k);
    }
    return pack(T, q, out, N, bin, bins, 1);
}
export function look(cam, ring, glass, on) {
    // the sides of the view, and what is behind you: [x, y, z, how far] each, from the camera's own numbers
    const v = cam.matrixWorldInverse.elements, e = cam.projectionMatrix.elements, m = (r, c) => e[r] * v[c * 4] + e[r + 4] * v[c * 4 + 1] + e[r + 8] * v[c * 4 + 2] + e[r + 12] * v[c * 4 + 3]; for (let c = 0; c < 4; c++) { const w = m(3, c), x = m(0, c), y = m(1, c); P6[0][c] = w + x; P6[1][c] = w - x; P6[2][c] = w + y; P6[3][c] = w - y; P6[4][c] = w + m(2, c); }
    const shows = (x0, x1, y0, y1, z0, z1) => { for (const q of P6) if (q[0] * (q[0] > 0 ? x1 : x0) + q[1] * (q[1] > 0 ? y1 : y0) + q[2] * (q[2] > 0 ? z1 : z0) + q[3] < 0) return false; return true; };
    for (const o of ring) {
        const g = o.geometry, L = g.userData.bins, n = L.length, hid = L.map((q) => !shows(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1)); let run = 0, cut = 0, best = 0, end = 0;   // the longest run of slices nobody sees, once round the clock
        for (let i = 0; i < n * 2; i++) { if (!hid[i % n]) { run = cut = 0; continue; } if (run < n) { run++; cut += L[i % n].n; } if (cut > best) { best = cut; end = i; } }
        const all = g.userData.all; o.visible = best < all; if (o.visible) g.setDrawRange(best ? L[(end + 1) % n].at : 0, all - best);
    }
    glass.visible = on && shows(GLASS.x - GLASS.w, GLASS.x + GLASS.w, GLASS.y0, GLASS.y1, W.S - 1, W.S + 1); if (!glass.visible) return;
    const X = cam.position.x, d = Math.max(1, W.S - cam.position.z), a = (A - X) / d, b = (B - X) / d;   // the lines from your eyes past the two edges of the opening
    for (const o of glass.children) {
        const g = o.geometry, L = g && g.userData.bins; if (!L) continue; let from = -1, to = 0;
        for (const q of L) { const d0 = W.S - q.z1, d1 = W.S - q.z0; if (q.x1 >= A + Math.min(a * d0, a * d1) - 1 && q.x0 <= B + Math.max(b * d0, b * d1) + 1 && shows(q.x0, q.x1, q.y0, q.y1, W.S + d0, W.S + d1)) { if (from < 0) from = q.at; to = q.at + q.n; } }
        o.visible = from >= 0; if (o.visible) g.setDrawRange(from, to - from);
    }
}

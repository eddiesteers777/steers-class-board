/* ==========================================
   Anchor Board — Cloudstead: from blocks to a picture (no page, no 3D library). Dec 23 2026.
   Two well-known ways to keep a block world light enough for a school Chromebook, written fresh for this site:
   only faces you could see are made (the way the three.js manual explains, threejs.org/manual/en/voxel-geometry), and all
   the light is worked out once when a block changes and kept with the corners, so drawing a frame costs almost nothing.
   Light: the sun and the open sky are passed down layer by layer, slanted, which gives soft shadows; lanterns spread outward.
   Dec 24 2026: each corner also carries what its face is (ext), so js/steadView.js can light it: which way it looks, which of its
   edges stick out (they catch the light), and how it is made. Trees get loose bunches of leaves and grass gets short blades.
   makeLight(dims) -> { run(a), sun, sky, lamp }   mesh(a, dims, light, tiles, box, bare) -> { solid, clear, cards } arrays (cards: flowers, leaves and grass, thin and with holes)
   waterMesh(a, flow, dims, light, tiles) -> the water by itself, so when only water moves only water is made again
========================================== */
import { BLOCKS, OPAQUE, SOLID, ID, boxes, joins } from "./steadBlocks.js?v=2";

export const SLANT = [0.55, 0.36];                         // how far the sun leans over in x and z for each block up
const FANS = [[0, 0, 0.32], [1.3, 0, 0.17], [-1.3, 0, 0.17], [0, 1.3, 0.17], [0, -1.3, 0.17]];

export function makeLight({ w, h }) {
    const n = w * w * h, sun = new Float32Array(n), sky = new Float32Array(n), lamp = new Uint8Array(n), old = new Float32Array(n), layer = w * w;
    /** Light coming down at a slant: each layer sees the one above it, a little to the side, softly. */
    function rain(a, dx, dz, out, k, top) {
        const ix = Math.floor(dx), iz = Math.floor(dz), fx = dx - ix, fz = dz - iz, c00 = (1 - fx) * (1 - fz), c10 = fx * (1 - fz), c01 = (1 - fx) * fz, c11 = fx * fz;
        for (let y = h - 1; y >= 0; y--) for (let z = 0; z < w; z++) for (let x = 0, i = y * layer + z * w; x < w; x++, i++) {
            let v = 1; if (OPAQUE[a[i]]) v = 0; else if (y < top) {
                const x0 = x + ix, z0 = z + iz, up = (y + 1) * layer, at = (p, q) => (p < 0 || q < 0 || p >= w || q >= w ? 1 : old[up + q * w + p]);
                v = c00 * at(x0, z0) + (c10 ? c10 * at(x0 + 1, z0) : 0) + (c01 ? c01 * at(x0, z0 + 1) : 0) + (c11 ? c11 * at(x0 + 1, z0 + 1) : 0);
            }
            old[i] = v; out[i] += v * k;
        }
    }
    const q = new Int32Array(n);
    function run(a) {
        let top = 0; for (let i = n - 1; i >= 0; i--) if (a[i]) { top = Math.floor(i / layer) + 1; break; }
        sun.fill(0); sky.fill(0); rain(a, SLANT[0], SLANT[1], sun, 1, top); FANS.forEach((f) => rain(a, f[0], f[1], sky, f[2], top));
        lamp.fill(0); let e = 0; for (let i = 0; i < n; i++) { const b = BLOCKS[a[i]]; if (b && b.g) { lamp[i] = b.g; q[e++] = i; } }
        for (let s = 0; s < e; s++) {
            const i = q[s], v = lamp[i] - 1; if (v < 1) continue; const y = Math.floor(i / layer), r = i - y * layer, z = Math.floor(r / w), x = r - z * w;
            const go = (j) => { if (!OPAQUE[a[j]] && lamp[j] < v) { lamp[j] = v; if (e < n) q[e++] = j; } };
            if (x > 0) go(i - 1); if (x < w - 1) go(i + 1); if (z > 0) go(i - w); if (z < w - 1) go(i + w); if (y > 0) go(i - layer); if (y < h - 1) go(i + layer);
        }
    }
    return { run, sun, sky, lamp };
}

/* the six ways a face can look: [step, the two directions along it, how much sky it gets] (the sun is worked out in js/steadView.js) */
const FACES = [
    { d: [1, 0, 0], u: 2, v: 1, sk: 0.8, flip: 1 }, { d: [-1, 0, 0], u: 2, v: 1, sk: 0.72, flip: 0 },
    { d: [0, 1, 0], u: 0, v: 2, sk: 1, flip: 1 }, { d: [0, -1, 0], u: 0, v: 2, sk: 0.6, flip: 0 },
    { d: [0, 0, 1], u: 0, v: 1, sk: 0.76, flip: 0 }, { d: [0, 0, -1], u: 0, v: 1, sk: 0.68, flip: 1 },
];
function bag() {
    let n = 0, cap = 4096, pos = new Uint16Array(cap * 3), uv = new Uint16Array(cap * 2), lit = new Uint8Array(cap * 4), ext = new Uint8Array(cap * 4), idx = new Uint32Array(cap * 1.5), m = 0;
    return {
        reset() { n = m = 0; },
        room() { if (n + 4 > cap) { cap *= 2; const g = (o, k) => { const x = new o.constructor(cap * k); x.set(o); return x; }; pos = g(pos, 3); uv = g(uv, 2); lit = g(lit, 4); ext = g(ext, 4); idx = g(idx, 1.5); } },
        put(x, y, z, u, v, a, b, c, d, e = 6, f = 0, g = 0, o = 0) { const i = n * 3, j = n * 2, k = n * 4; pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; uv[j] = u; uv[j + 1] = v; lit[k] = a; lit[k + 1] = b; lit[k + 2] = c; lit[k + 3] = d; ext[k] = e; ext[k + 1] = f; ext[k + 2] = g; ext[k + 3] = o; n++; },
        quad(turn) { const q = n - 4; if (turn) { idx[m++] = q + 1; idx[m++] = q + 2; idx[m++] = q + 3; idx[m++] = q + 1; idx[m++] = q + 3; idx[m++] = q; } else { idx[m++] = q; idx[m++] = q + 1; idx[m++] = q + 2; idx[m++] = q; idx[m++] = q + 2; idx[m++] = q + 3; } },
        done: () => ({ n, m, pos: pos.slice(0, n * 3), uv: uv.slice(0, n * 2), lit: lit.slice(0, n * 4), ext: ext.slice(0, n * 4), idx: n > 65535 ? idx.slice(0, m) : Uint16Array.from(idx.subarray(0, m)) }),
    };
}
/* what a face is made of, for its shine and how it moves */
const MADE = new Uint8Array(BLOCKS.length), LEAFY = new Map(), SHORT = new Map(), TURNS = new Uint8Array(BLOCKS.length); export const MATTE = 0, SHINY = 1, LEAFS = 2, GLOWS = 3, WET = 4;
for (const k of ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "white", "black", "marble", "gold", "marbleh"]) MADE[ID[k]] = SHINY; BLOCKS.forEach((b, i) => { if (b && b.c && !b.s) MADE[i] = WET; if (b && b.g) MADE[i] = GLOWS; });
for (const k of ["leaf", "leafa", "leafb", "leafp"]) { MADE[ID[k]] = LEAFS; LEAFY.set(ID[k], k + "x"); } for (const k of ["turf", "turfa", "turfb"]) SHORT.set(ID[k], k + "x"); for (const k of ["turf", "turfa", "turfb", "snow", "soil", "sand", "leaf", "leafa", "leafb", "leafp", "stone", "field"]) TURNS[ID[k]] = 1;
const S = bag(), C = bag(), K = bag(), B255 = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
/**
 * The faces of the blocks in box [x0, z0, x1, z1]. tiles: { at(name) -> [u, v] of the picture's corner, px } in the atlas, in pixels.
 * Corners are in sixteenths of a block. lit: sun, sky, lantern, and a small change in tone from block to block.
 * ext: [which way the face looks (0 to 5, 6 for a leaf or a flower, 7 for short grass), which edges stick out (1 -u, 2 +u, 4 -v, 8 +v; on a card, 1: a loose bunch of leaves),
 * which corner of the face (u + 2v) + 4 * what it is made of, how far the wind moves it]. bare: no short grass (a blueprint's sheet lies there).
 */
export function mesh(a, { w, h }, light, tiles, [x0, z0, x1, z1], bare = false) {
    S.reset(); C.reset(); K.reset(); const layer = w * w, { sun, sky, lamp } = light, px = tiles.px, inn = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < w && z < w && y < h, idAt = (x, y, z) => (inn(x, y, z) ? a[(y * w + z) * w + x] : 0);
    const L4 = [0, 0, 0];
    const see = (x, y, z) => { if (!inn(x, y, z)) { L4[0] = 1; L4[1] = 1; L4[2] = 0; return; } const i = (y * w + z) * w + x; L4[0] = sun[i]; L4[1] = sky[i]; L4[2] = lamp[i] / 15; };
    let top = h; while (top > 0) { let any = false; for (let i = (top - 1) * layer; i < top * layer; i++) if (a[i]) { any = true; break; } if (any) break; top--; }
    const V = [[0, 0], [1, 0], [1, 1], [0, 1]], cs = [0, 0, 0, 0], ck = [0, 0, 0, 0], cl = [0, 0, 0, 0];
    /** Two crossed cards, seen from both sides: lo and hi are how far down and up they go, in sixteenths. */
    const cards = (X, Y, Z, name, [ax, az, bx, bz], ox, oz, lo, hi, su, sk, la, tone, kind, wind, foot, extra = 0) => {
        const [tu, tv] = tiles.at(name), f = (v) => Math.max(0, v), low = f(Y + lo), k = kind === 7 ? 0 : LEAFS * 4;
        for (const [px0, pz0, px1, pz1] of [[ax, az, bx, bz], [bx, az, ax, bz]]) for (const back of [0, 1]) {
            const [qx0, qz0, qx1, qz1, u0, u1] = back ? [px1, pz1, px0, pz0, px, 0] : [px0, pz0, px1, pz1, 0, px], lw = foot ? 0 : wind; K.room();
            K.put(f(X + qx0 + ox), low, f(Z + qz0 + oz), tu + u0, tv + px, su, sk * 0.72, la, tone, kind, extra, k, lw); K.put(f(X + qx1 + ox), low, f(Z + qz1 + oz), tu + u1, tv + px, su, sk * 0.72, la, tone, kind, extra, k + 1, lw);
            K.put(f(X + qx1 + ox), Y + hi, f(Z + qz1 + oz), tu + u1, tv, su, sk, la, tone, kind, extra, k + 3, wind); K.put(f(X + qx0 + ox), Y + hi, f(Z + qz0 + oz), tu + u0, tv, su, sk, la, tone, kind, extra, k + 2, wind); K.quad(false);
        }
    };
    for (let y = 0; y < top; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
        const id = a[(y * w + z) * w + x]; if (!id || id === ID.water) continue; const b = BLOCKS[id], out = b.c ? C : S, tone = 236 + ((Math.imul(x * 7 + 3, z * 13 + 5) ^ (y * 31)) & 15) + 4, X = x * 16, Y = y * 16, Z = z * 16;
        if (b.s === "plant") {
            see(x, y, z); const p = Math.imul(x + 5, 31) ^ Math.imul(z + 9, 17); cards(X, Y, Z, b.t[1], [2, 2, 14, 14], (p & 3) - 1.5, ((p >> 2) & 3) - 1.5, 0, 15, B255(L4[0]), B255(L4[1]), B255(L4[2]), tone, 6, id === ID.shroom ? 20 : 120, true);
            continue;
        }
        if (LEAFY.has(id)) {   // a loose bunch of leaves round each one that shows
            let su = 0, sk = 0, la = 0, n = 0; for (const { d } of FACES) if (!OPAQUE[idAt(x + d[0], y + d[1], z + d[2])]) { see(x + d[0], y + d[1], z + d[2]); su = Math.max(su, L4[0]); sk = Math.max(sk, L4[1]); la = Math.max(la, L4[2]); n++; }
            if (n > 1) { const p = Math.imul(x * 5 + y * 3 + 7, 29) ^ Math.imul(z + y + 3, 23), o = (p & 3) - 1.5; cards(X, Y, Z, LEAFY.get(id), p & 8 ? [-3, -7, 19, 23] : [-7, -3, 23, 19], o, -o, -6, 22, B255(su), B255(sk), B255(la), tone, 6, 46, false, 1); }
        } else if (!bare && SHORT.has(id) && !idAt(x, y + 1, z) && y + 1 < h) {
            const p = (Math.imul(x + 11, 73) ^ Math.imul(z + 5, 151) ^ (y * 7)) >>> 0; if (p % 7 < 3) { see(x, y + 1, z); cards(X, Y + 16, Z, SHORT.get(id), [1, 1, 15, 15], (p & 3) - 1.5, ((p >> 3) & 3) - 1.5, 0, 6 + (p % 3), B255(L4[0]), B255(L4[1]), B255(L4[2]), tone, 7, 50, true); }
        }
        const list = b.s === "post" ? boxes(id, [joins(idAt(x - 1, y, z)), joins(idAt(x + 1, y, z)), joins(idAt(x, y, z - 1)), joins(idAt(x, y, z + 1))]) : boxes(id), full = !b.s;
        for (const q of list) for (let f = 0; f < 6; f++) {
            const F = FACES[f], ax = f >> 1, plus = !(f & 1), plane = plus ? q[ax + 3] : q[ax], rim = plane === (plus ? 16 : 0), nx = x + F.d[0], ny = y + F.d[1], nz = z + F.d[2], nid = idAt(nx, ny, nz);
            if (rim && (OPAQUE[nid] || (nid === id && b.c))) continue;
            const t = tiles.at(b.t[f === 2 ? 0 : f === 3 ? 2 : 1]), u0 = q[F.u], u1 = q[F.u + 3], v0 = q[F.v], v1 = q[F.v + 3], turn = f === 2 && full && TURNS[id] ? (Math.imul(x + 3, 7919) ^ Math.imul(z + 1, 104729)) >>> 4 & 3 : 0; let sum = [0, 0, 0, 0];
            for (let c = 0; c < 4; c++) {
                if (full && b.g < 14) {   // each corner takes the light of the four places around it: that also darkens inside corners
                    const du = V[c][0] ? 1 : -1, dv = V[c][1] ? 1 : -1, p = [nx, ny, nz]; let s = 0, k = 0, l = 0, side = 0; see(p[0], p[1], p[2]); s += L4[0]; k += L4[1]; l += L4[2];
                    p[F.u] += du; see(p[0], p[1], p[2]); s += L4[0]; k += L4[1]; l += L4[2]; side += OPAQUE[idAt(p[0], p[1], p[2])]; p[F.u] -= du; p[F.v] += dv; see(p[0], p[1], p[2]); s += L4[0]; k += L4[1]; l += L4[2]; side += OPAQUE[idAt(p[0], p[1], p[2])]; p[F.u] += du; if (side < 2) { see(p[0], p[1], p[2]); s += L4[0]; k += L4[1]; l += L4[2]; }
                    cs[c] = s / 4; ck[c] = k / 4; cl[c] = l / 4;
                } else { if (rim) see(nx, ny, nz); else see(x, y, z); cs[c] = L4[0]; ck[c] = L4[1]; cl[c] = b.g ? 1 : L4[2]; }
                sum[c] = cs[c] * 0.6 + ck[c] + cl[c];
            }
            let edge = 0; if (MADE[id] !== LEAFS) { const e = [nx - F.d[0], ny - F.d[1], nz - F.d[2]], free = (i, by) => { if (!full) return true; e[i] += by; const o = idAt(e[0], e[1], e[2]); e[i] -= by; return !OPAQUE[o] && !(o === id && b.c); }; edge = (free(F.u, -1) ? 1 : 0) | (free(F.u, 1) ? 2 : 0) | (free(F.v, -1) ? 4 : 0) | (free(F.v, 1) ? 8 : 0); }
            out.room();
            for (let r = 0; r < 4; r++) {
                const c = F.flip ? [0, 3, 2, 1][r] : r, g = [0, 0, 0]; g[ax] = plane; const cu = V[c][0] ? u1 : u0, cv = V[c][1] ? v1 : v0; g[F.u] = cu; g[F.v] = cv;
                const mirror = f === 0 || f === 5; let tu = ((mirror ? 16 - cu : cu) / 16) * px, tv = ((F.v === 1 ? 16 - cv : cv) / 16) * px;
                if (turn) [tu, tv] = turn === 1 ? [tv, px - tu] : turn === 2 ? [px - tu, px - tv] : [px - tv, tu];
                out.put(X + g[0], Y + g[1], Z + g[2], t[0] + tu, t[1] + tv, B255(cs[c]), B255(ck[c] * F.sk), B255(cl[c]), tone, f, edge, V[c][0] + 2 * V[c][1] + MADE[id] * 4, 0);
            }
            out.quad(sum[0] + sum[2] < sum[1] + sum[3]);
        }
    }
    return { solid: S.done(), clear: C.done(), cards: K.done() };
}

/* ---------- water ----------
   Each corner of the top takes the height of the water round it, so it slopes the way it runs, steps down to its end and
   stands full where more comes from above. run: which way it goes there (x, y, z) and how solid it looks (it thins out where
   it falls into the sky). */
const SIDES = [[1, 0, 1, 2], [-1, 0, 3, 0], [0, 1, 2, 3], [0, -1, 0, 1]], CORNER = [[0, 0], [1, 0], [1, 1], [0, 1]];   // each side: its way, then its two corners
export function waterMesh(a, flow, { w, h }, light, tiles) {
    const layer = w * w, size = layer * h, px = tiles.px, [tu, tv] = tiles.at("water"), { sun, sky, lamp } = light, pos = [], uv = [], lit = [], run = [], shore = [], idx = []; let n = 0;
    const deep = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= w || z >= w || y >= h) return 0; const i = (y * w + z) * w + x; return a[i] === ID.water ? 9 : flow ? flow[i] : 0; }, solid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < w && z < w && y < h && SOLID[a[(y * w + z) * w + x]] === 1, high = (v) => (v >= 8 ? 0.875 : v / 9);
    /** 255 where land comes down to this corner of the water: it foams there. */
    const bank = (x, y, z) => { for (const [i, j] of [[x - 1, z - 1], [x, z - 1], [x, z], [x - 1, z]]) if (!deep(i, y, j) && solid(i, y, j)) return 255; return 0; };
    /** How high the water stands at a corner of its place. */
    const corner = (x, y, z) => { let sum = 0, k = 0; for (const [i, j] of [[x - 1, z - 1], [x, z - 1], [x, z], [x - 1, z]]) { const v = deep(i, y, j); if (v) { if (deep(i, y + 1, j)) return 1; const t = high(v), m = t >= 0.8 ? 10 : 1; sum += t * m; k += m; } else if (!solid(i, y, j)) k++; } return k ? sum / k : 0; };
    const put = (x, y, z, u, v, l, r, tone, s = 0) => { shore.push(s); pos.push(Math.round(x * 16), Math.round(y * 16), Math.round(z * 16)); uv.push(Math.round(tu + u * px), Math.round(tv + v * px)); lit.push(l[0], l[1], l[2], tone); run.push(r[0], r[1], r[2], r[3]); n++; }, quad = (flip) => { const q = n - 4; if (flip) idx.push(q, q + 2, q + 1, q, q + 3, q + 2); else idx.push(q, q + 1, q + 2, q, q + 2, q + 3); };
    for (let i = 0; i < size; i++) {
        const own = a[i] === ID.water ? 9 : flow ? flow[i] : 0; if (!own) continue; const y = Math.floor(i / layer), q = i - y * layer, z = Math.floor(q / w), x = q - z * w, top = deep(x, y + 1, z) > 0, l = [B255(sun[i] * 0.86), B255(sky[i]), B255(lamp[i] / 15)], t = top ? [1, 1, 1, 1] : CORNER.map(([p, r]) => corner(x + p, y, z + r));
        let gx = 0, gz = 0; if (own < 9) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = deep(x + dx, y, z + dz); if (v) { gx += dx * (Math.min(8, own) - Math.min(8, v)); gz += dz * (Math.min(8, own) - Math.min(8, v)); } else if (!solid(x + dx, y, z + dz)) { gx += dx * 0.6; gz += dz * 0.6; } } const g = Math.hypot(gx, gz) || 1, way = [Math.round((gx / g) * 127), 0, Math.round((gz / g) * 127), 127], air = (yy) => { if (y > 5 || flow === null || !flow || flow[q] !== 8) return 127; return Math.round(127 * Math.min(1, Math.max(0, yy / 6))); };
        if (!top) for (const back of [0, 1]) { CORNER.forEach(([p, r], c) => put(x + p, y + t[c], z + r, p, r, l, way, 255, bank(x + p, y, z + r))); quad(!back); }   // seen from above and, by a swimmer, from below
        for (const [dx, dz, c0, c1] of SIDES) {
            if (deep(x + dx, y, z + dz)) continue; const j = x + dx < 0 || z + dz < 0 || x + dx >= w || z + dz >= w ? -1 : i + dx + dz * w; if (j >= 0 && OPAQUE[a[j]]) continue; const A = CORNER[c0], C = CORNER[c1], e = 0.002, ax = x + A[0] - dx * e, az = z + A[1] - dz * e, bx = x + C[0] - dx * e, bz = z + C[1] - dz * e, down = own === 9 && !top && solid(x, y - 1, z) ? 0 : -127;
            put(ax, y, az, 0, 1, l, [0, down, 0, air(y)], 226); put(bx, y, bz, 1, 1, l, [0, down, 0, air(y)], 226); put(bx, y + t[c1], bz, 1, 1 - t[c1], l, [0, down, 0, air(y + 1)], 240); put(ax, y + t[c0], az, 0, 1 - t[c0], l, [0, down, 0, air(y + 1)], 240); quad(true);
        }
    }
    return { n, m: idx.length, pos: Uint16Array.from(pos), uv: Uint16Array.from(uv), lit: Uint8Array.from(lit), run: Int8Array.from(run), shore: Uint8Array.from(shore), idx: n > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx) };
}

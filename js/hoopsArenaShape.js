/* ==========================================
   Anchor Board — the shapes of Harbor Hoops' stadium (Dec 26 2026, js/hoopsArena.js): the stands round the court, the roof with its lamps and banners, the four-sided screen, the tunnel, the table, benches, racks and
   goals. The light is worked out here once, for every corner of every shape, and kept in its color (nothing in the building is lit while you play), so all of the still things are a handful of draws.

   The stands are a ring: ring place (piece, t, d) is t (0 to 1) of the way along one of 8 pieces (4 sides, 4 corners), d outside the front wall. Pieces' straight parts are as long in every row, so seats line up.
   FLAG: what a point's 4th color number says: 0 lit, 1 shines by itself, 2 a row of seats (its picture is worked out in the shader), 3 / 4 painted in the home / away team's color
========================================== */
import * as G from "./shape3d.js?v=2";
import { COURT as C } from "./hoopsCourt.js?v=1";
import { maker } from "./hoopsArenaArt.js?v=1";
const { unit, sub, cross, dot, mul, add, len, WORLD, rgb, frameOf } = G;
export const HX = 660, HZ = 1030, R0 = 70, SX = HX - R0, SZ = HZ - R0;   // the front wall: half its width and length, how round its corners are, and where the straight parts end
export const LOW = { n: 13, y: (i) => 40 + 21 * i + 0.5 * i * i, d: (i) => i * 50 }, UP = { n: 12, y: (i) => 592 + 33 * i, d: (i) => 575 + i * 46 }, EDGE = { d: 560, y0: 542, y1: 588 }, ROOF = 1260, BACK = UP.d(12);
export const TUN = { w: 140, h: 205, z: HZ + 350, end: 2100 };
const NV = rgb("#0B1F4D"), DEEP = rgb("#060D22"), GREY = rgb("#8A97AE"), STEEL = rgb("#3B475F"), GOLD = rgb("#F2B33D"), SKY = rgb("#7FAEDD"), WHITE = [0.9, 0.92, 0.96], CEMENT = rgb("#56617A");

/** -> [x, z, nx, nz]: a place on the ring, and which way is out. */
export function at(p, t, d) {
    const x = HX + d, z = HZ + d, r = R0 + d; if (p === 0) return [x, -SZ + 2 * SZ * t, 1, 0]; if (p === 2) return [SX - 2 * SX * t, z, 0, 1]; if (p === 4) return [-x, SZ - 2 * SZ * t, -1, 0]; if (p === 6) return [-SX + 2 * SX * t, -z, 0, -1];
    const a = ((p - 1) / 2 + t) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = [[SX, SZ], [-SX, SZ], [-SX, -SZ], [SX, -SZ]][(p - 1) / 2]; return [q[0] + r * c, q[1] + r * s, c, s];
}
export const longOf = (p, d) => (p % 2 ? (R0 + d) * Math.PI / 2 : p % 4 ? 2 * SX : 2 * SZ);
const sector = (p) => (p === 0 ? 0 : p === 4 ? 1 : p < 4 ? 2 : 3), A1 = 0.5 - 170 / (2 * SX);
/** The blocks of seats between the stairs: [piece, from, to]. */
const BLOCKS = [[0, 4], [1, 1], [2, 0], [3, 1], [4, 4], [5, 1], [6, 0], [7, 1]].flatMap(([p, n]) => (n ? Array.from({ length: n }, (_, i) => [p, i / n, (i + 1) / n]) : [[p, 0, A1], [p, A1, 1 - A1], [p, 1 - A1, 1]]));
const overTunnel = (p, a, b, i) => p === 2 && a >= A1 - 0.01 && b <= 1 - A1 + 0.01 && i < 7;
const STATIONS = (() => { const l = []; for (let p = 0; p < 8; p++) { const cut = p % 2 ? [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6] : p % 4 ? [0, A1 / 2, A1 + 0.0169, 0.5, 1 - A1 - 0.0169, 1 - A1 / 2] : [0, 1 / 8, 2 / 8, 3 / 8, 4 / 8, 5 / 8, 6 / 8, 7 / 8]; cut.forEach((t, i) => l.push([p, t, cut[i + 1] || 1])); } return l; })();

/* ---------- light ---------- */
export const LAMPS = (() => { const l = []; for (const s of [1, -1]) { for (let i = 0; i < 12; i++) l.push([s * 520, 1060, -935 + i * 170, 1]); for (let i = 0; i < 4; i++) { l.push([-255 + i * 170, 1075, s * 1080, 1]); l.push([s * 250, 1090, -600 + i * 400, 0.7]); } } return l; })();
const KEYS = []; for (const x of [430, -430]) for (const z of [760, 260, -260, -760]) { const p = [x, 1060, z], a = [x * 0.3, 0, z * 0.82]; KEYS.push([p, unit(sub(a, p))]); }
const PATCH = []; for (const x of [230, -230]) for (const z of [-570, 0, 570]) PATCH.push([x, 0, z]);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much light, [r, g, b] with 1 as bright as center court, falls on a point facing n. */
export function lightAt(p, n) {
    let key = 0, w = 0; for (const [o, a] of KEYS) { const d = sub(o, p), l = len(d), nl = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l; if (nl <= 0) continue; const c = -(d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) / l; key += nl * sm(0.76, 0.97, c) * 1.12e6 / (l * l); } key *= 0.36;
    for (const o of PATCH) { const d = sub(o, p), l2 = dot(d, d) + 9000, l = Math.sqrt(l2), nl = dot(d, n) / l; if (nl <= -0.2) continue; w += ((nl + 0.2) / 1.2) * Math.max(0.05, p[1] - 0) / l * 0.10 * 2.4e5 / l2; }
    const out = Math.max(Math.abs(p[0]) - HX, Math.abs(p[2]) - HZ), e = Math.hypot(out - EDGE.d + 20, p[1] - 565), led = 0.16 / (1 + (e / 90) ** 2) + (p[1] < 300 ? 0.10 / (1 + (Math.hypot(out + 14, p[1] - 20) / 70) ** 2) : 0), s = [-p[0], 620 - p[1], -p[2]], sl = len(s), sc = Math.max(0, dot(s, n) / sl * 0.7 + 0.3) * 0.16 / (1 + (sl / 750) ** 2), amb = 0.022 + 0.018 * Math.max(0, n[1]);
    let warm = 0; if (out > 380 && p[1] > 330 && p[1] < 545) warm = 0.10 * sm(330, 420, p[1]) * sm(380, 600, out);   // from the suites
    return [key + w * 1.05 + led * 0.30 + sc * 0.75 + amb * 0.62 + warm, key * 0.98 + w * 0.80 + led * 0.58 + sc * 0.95 + amb * 0.86 + warm * 0.62, key * 0.95 + w * 0.56 + led * 1.3 + sc * 1.25 + amb * 1.75 + warm * 0.26];
}
/* in the tunnel: the frames of light along it */
export const FRAMES = Array.from({ length: 6 }, (_, i) => 1410 + i * 122);
const tunnelLight = (p) => { let a = 0, b = 0; FRAMES.forEach((z, i) => { const v = 0.55 / (1 + ((p[2] - z) / 34) ** 2); if (i % 2) a += v; else b += v; }); const m = 0.10 + 0.5 * sm(1420, 1040, p[2]) * 0.5; return [m + a * 1.1 + b * 0.35, m * 1.05 + a * 0.72 + b * 0.62, m * 1.25 + a * 0.24 + b * 1.35]; };

/* ---------- a builder: every shape put in is lit and packed ---------- */
const pack = (v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / 4) * 255));
export function build(white, light = lightAt) {
    const P = [], K = [], U = [], I = [], W = [white.u0, white.v0];
    const point = (p, n, c, flag, uv, ao) => { const l = flag === 1 ? [1, 1, 1] : light(p, n); P.push(p[0], p[1], p[2]); K.push(pack(c[0] * l[0] * ao), pack(c[1] * l[1] * ao), pack(c[2] * l[2] * ao), flag); U.push(uv[0], uv[1]); };
    const me = {
        /** Corners going round from the bottom left. uv: a place on the sheet, or 4 of [u, v]. ao: how open each corner is. */
        quad(a, b, c, d, col, { out, uv, flag = 0, ao = [1, 1, 1, 1] } = {}) {
            let n = unit(cross(sub(b, a), sub(d, a))); if (out && dot(n, out) < 0) n = mul(n, -1); const t = !uv ? [W, W, W, W] : Array.isArray(uv) ? uv : [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]], k = P.length / 3, cs = Array.isArray(col[0]) ? col : [col, col, col, col];
            [a, b, c, d].forEach((p, j) => point(p, n, cs[j], flag, t[j], ao[j])); I.push(k, k + 1, k + 2, k, k + 2, k + 3); return me;
        },
        box(x0, y0, z0, x1, y1, z1, col, o = {}) { return me.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], col, Object.assign({ stand: y0 < 1 }, o)); },
        beam(o, F, h, col, { flag = 0, front, stand, uv } = {}) {
            const q = (x, y, z) => G.at(o, F, x * h[0], y * h[1], z * h[2]), a = stand ? 0.5 : 0.9, s = [a, a, 1, 1];
            for (const k of [1, -1]) { me.quad(q(-k, -1, k), q(k, -1, k), q(k, 1, k), q(-k, 1, k), col, { out: mul(F[2], k), flag, ao: s, uv: k === front ? uv : null }); me.quad(q(k, -1, k), q(k, -1, -k), q(k, 1, -k), q(k, 1, k), col, { out: mul(F[0], k), flag, ao: s }); if (k > 0 || !stand) me.quad(q(-1, k, k), q(1, k, k), q(1, k, -k), q(-1, k, -k), col, { out: mul(F[1], k), flag }); } return me;
        },
        /** A bar from a to b. */
        bar(a, b, w, d, col, o = {}) { const v = sub(b, a); return me.beam(mul(add(a, b), 0.5), frameOf(v, o.hint || [0, 1, 0.01]), [w, len(v) / 2, d], col, o); },
        /** Shapes from js/shape3d.js. uv: their own picture places inside this one. */
        put(g, { flag = 0, uv } = {}) { const k = P.length / 3; for (let i = 0; i < g.p.length; i += 3) { const j = i / 3; point([g.p[i], g.p[i + 1], g.p[i + 2]], [g.n[i], g.n[i + 1], g.n[i + 2]], [g.c[i], g.c[i + 1], g.c[i + 2]], flag, uv ? [uv.u0 + g.t[j * 2] * (uv.u1 - uv.u0), uv.v0 + g.t[j * 2 + 1] * (uv.v1 - uv.v0)] : W, 1); } for (const q of g.i) I.push(q + k); return me; },
        done: () => ({ p: new Float32Array(P), k: new Uint8Array(K), t: new Float32Array(U), i: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) }),
    };
    return me;
}

/* ---------- the stands ---------- */
/** -> { parts: [4 shapes], seats: [{ x, y, z, nx, nz, sec, low, row }] } */
export function stands(S, low) {
    const B = [0, 1, 2, 3].map(() => build(S.white)), seats = [];
    const strip = (p, t0, t1, d0, y0, d1, y1, col, o) => { const a = at(p, t0, d0), b = at(p, t1, d0), c = at(p, t1, d1), d = at(p, t0, d1); B[sector(p)].quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], col, Object.assign({ out: d1 === d0 ? [-a[2], 0, -a[3]] : [0, 1, 0] }, o)); };
    const rows = [[LOW, 1], [UP, 0]];
    for (const [Q, isLow] of rows) for (let i = 0; i < Q.n; i++) {
        const y = Q.y(i), d = Q.d(i), y1 = Q.y(i + 1), dd = Q.d(i + 1) - d;
        for (const [p, a, b] of STATIONS) { if (isLow && i < 7 && p === 2 && a > A1 && b < 1 - A1) continue; strip(p, a, b, d, y, d + dd, y, CEMENT, { ao: [0.8, 0.8, 0.35, 0.35] }); if (i < Q.n - 1 || !isLow) strip(p, a, b, d + dd, y, d + dd, y1, CEMENT, { ao: [0.35, 0.35, 0.8, 0.8] }); }
        for (const [p, a, b] of BLOCKS) {
            if (isLow && overTunnel(p, a, b, i)) continue; const parts = p % 2 && d > 250 ? (d > 560 ? 3 : 2) : 1;
            for (let q = 0; q < parts; q++) {
                const t0 = a + ((b - a) * q) / parts, t1 = a + ((b - a) * (q + 1)) / parts, L = longOf(p, d + 25), run = L * (t1 - t0) - 46, n = Math.floor(run / 34); if (n < 1) continue; const g0 = t0 + (t1 - t0) / 2 - (n * 17) / L, g1 = t0 + (t1 - t0) / 2 + (n * 17) / L, segs = p % 2 ? 3 : 1;
                for (let s = 0; s < segs; s++) { const u = (k) => g0 + ((g1 - g0) * k) / segs, m0 = at(p, u(s), d + dd - 9), m1 = at(p, u(s + 1), d + dd - 9), k1 = at(p, u(s + 1), d + dd - 2), k0 = at(p, u(s), d + dd - 2); B[sector(p)].quad([m0[0], y + 6, m0[1]], [m1[0], y + 6, m1[1]], [k1[0], y + 50, k1[1]], [k0[0], y + 50, k0[1]], [0.055, 0.12, 0.36], { out: [-m0[2], 0.25, -m0[3]], flag: 2, ao: [0.45, 0.45, 1.5, 1.5], uv: [[(n * s) / segs, 0], [(n * (s + 1)) / segs, 0], [(n * (s + 1)) / segs, 1], [(n * s) / segs, 1]] }); }
                for (let s = 0; s < n; s++) { const [x, z, nx, nz] = at(p, g0 + ((s + 0.5) * 34) / L, d + dd - 24); seats.push({ x, y, z, nx, nz, sec: sector(p), low: isLow, row: i }); }
                if (!low || i % 2) { const [x, z, nx, nz] = at(p, t0, d - 0.6), c = isLow ? [1.5, 0.95, 0.32] : [0.35, 0.7, 1.6], h = 10; if (!(isLow && !i)) B[sector(p)].quad([x + nz * h, y - 7, z - nx * h], [x - nz * h, y - 7, z + nx * h], [x - nz * h, y - 4, z + nx * h], [x + nz * h, y - 4, z - nx * h], c, { flag: 1 }); }   // a light on every stair
            }
        }
    }
    /* the front wall, the suites behind the lower stand, the balcony's edge and underside, the back wall up to the roof */
    for (const [p, a, b] of STATIONS) {
        const mouth = p === 2 && a > A1 && b < 1 - A1; if (!mouth) { strip(p, a, b, 0, 0, 0, 44, NV, { ao: [0.5, 0.5, 1, 1] }); strip(p, a, b, 0, 44, 6, 44, SKY); }
        strip(p, a, b, 650, LOW.y(12), 650, 545, DEEP); strip(p, a, b, EDGE.d, EDGE.y0 - 8, 650, EDGE.y0 - 8, NV, { out: [0, -1, 0] }); strip(p, a, b, EDGE.d, EDGE.y0 - 8, EDGE.d, UP.y(0) + 26, NV); strip(p, a, b, EDGE.d, UP.y(0) + 26, EDGE.d + 6, UP.y(0) + 26, SKY); strip(p, a, b, EDGE.d + 6, UP.y(0) + 26, EDGE.d + 6, UP.y(0), NV); strip(p, a, b, EDGE.d, UP.y(0), UP.d(0), UP.y(0), CEMENT);
        strip(p, a, b, BACK, UP.y(12), BACK, ROOF, [[0.02, 0.05, 0.15], [0.02, 0.05, 0.15], DEEP, DEEP], { flag: 1, ao: [1.6, 1.6, 0.4, 0.4] });
    }
    for (let p = 0; p < 8; p++) { const L = longOf(p, 646), n = Math.round(L / 196); for (let i = 0; i < n; i++) strip(p, (i + 0.02) / n, (i + 0.98) / n, 646, 420, 646, 516, [0.5, 0.5, 0.5], { flag: 1, uv: S["suite" + ((i * 2 + p) % 3)] }); }
    return { parts: B.map((b) => b.done()), seats };
}

/* ---------- the tunnel ---------- */
export function tunnel(S) {
    const b = build(S.white, tunnelLight), W = TUN.w, top = (z) => (z >= TUN.z ? TUN.h : Math.max(48, LOW.y(Math.max(0, Math.floor((z - HZ + 0.1) / 50))) + 40)), o = build(S.white);
    for (const s of [1, -1]) {
        for (let i = 0; i < 7; i++) { const z = HZ + i * 50, y = top(z), n = [-s, 0, 0]; b.quad([s * W, 0, z], [s * W, 0, z + 50], [s * W, y - 6, z + 50], [s * W, y - 6, z], rgb("#2C4C86"), { out: n, ao: [1.3, 1.3, 0.7, 0.7] }); o.box(Math.min(s * W, s * (W + 9)), y - 6, z, Math.max(s * W, s * (W + 9)), y, z + 50, SKY); o.quad([s * (W + 9), 0, z], [s * (W + 9), 0, z + 50], [s * (W + 9), y - 6, z + 50], [s * (W + 9), y - 6, z], NV, { out: [s, 0, 0] });
            b.quad([s * (W - 1), 8, z], [s * (W - 1), 8, z + 50], [s * (W - 1), 12, z + 50], [s * (W - 1), 12, z], [0.5, 1.1, 2.2], { flag: 1 }); }
        o.quad([s * W, 0, HZ - 0.5], [s * (W + 9), 0, HZ - 0.5], [s * (W + 9), 80, HZ - 0.5], [s * W, 80, HZ - 0.5], GOLD, { out: [0, 0, -1] });
        for (let z = TUN.z, i = 0; z < TUN.end; z += 40, i++) b.quad([s * W, 0, z], [s * W, 0, z + 40], [s * W, TUN.h, z + 40], [s * W, TUN.h, z], rgb("#2C4C86"), { out: [-s, 0, 0], ao: [1, 1, 0.7, 0.7] });
        for (let i = 0; i < 5; i++) { const z = FRAMES[i] + 14, q = [[s * (W - 1), 62, z], [s * (W - 1), 62, z + 94], [s * (W - 1), 142, z + 94], [s * (W - 1), 142, z]]; if (s < 0) q.splice(0, 4, q[1], q[0], q[3], q[2]); b.quad(...q, [1, 1, 1], { out: [-s, 0, 0], uv: S.mural }); }
    }
    for (let z = TUN.z; z < TUN.end; z += 40) b.quad([-W, TUN.h, z], [W, TUN.h, z], [W, TUN.h, z + 40], [-W, TUN.h, z + 40], rgb("#1A2F66"), { out: [0, -1, 0] });
    FRAMES.forEach((z, i) => { const c = i % 2 ? [3.2, 2.0, 0.6] : [0.9, 1.9, 3.8]; for (const s of [1, -1]) b.box(Math.min(s * W, s * (W - 3)), 0, z - 2, Math.max(s * W, s * (W - 3)), TUN.h, z + 2, c, { flag: 1 }); b.box(-W, TUN.h - 3, z - 2, W, TUN.h, z + 2, c, { flag: 1 }); });
    b.quad([-W, 0, TUN.end], [W, 0, TUN.end], [W, TUN.h, TUN.end], [-W, TUN.h, TUN.end], [[0.16, 0.33, 0.8], [0.16, 0.33, 0.8], [0.04, 0.09, 0.28], [0.04, 0.09, 0.28]], { flag: 1 });
    o.quad([W, 166, TUN.z - 4], [-W, 166, TUN.z - 4], [-W, 214, TUN.z - 4], [W, 214, TUN.z - 4], [1.5, 1.5, 1.5], { flag: 1, uv: S.gate }); o.box(-W, 163, TUN.z - 3, W, 214, TUN.z + 3, NV); b.quad([-W, 166, TUN.z + 4], [W, 166, TUN.z + 4], [W, TUN.h, TUN.z + 4], [-W, TUN.h, TUN.z + 4], [1.1, 1.1, 1.1], { flag: 1, uv: S.gate }); b.box(-W, 163, TUN.z + 3, W, 166, TUN.z + 6, [3.2, 2, 0.6], { flag: 1 });
    return [b.done(), o.done()];
}

/* ---------- overhead ---------- */
export const CUBE = { y0: 520, y1: 768, b: 208, t: 238, w: 206 };   // the big screen: heights of its pictures, how far out their bottom and top edges are, half their width
export function overhead(S, low) {
    const b = build(S.white), q = CUBE, D = rgb("#0A1430");
    b.quad([-3400, -3, -3400], [3400, -3, -3400], [3400, -3, 3400], [-3400, -3, 3400], [0.004, 0.008, 0.02], { flag: 1 });
    b.quad([-HX - BACK, ROOF, -HZ - BACK], [HX + BACK, ROOF, -HZ - BACK], [HX + BACK, ROOF, HZ + BACK], [-HX - BACK, ROOF, HZ + BACK], [0.006, 0.013, 0.036], { flag: 1 });
    const truss = (a, e) => { const v = sub(e, a), n = Math.round(len(v) / 120), F = Math.abs(v[0]) > 1 ? [0, 0, 1] : [1, 0, 0], P = (i, s, y) => { const m = add(a, mul(v, i / n)); return [m[0] + F[0] * s, m[1] + y, m[2] + F[2] * s]; }, c = mul(STEEL, 1.1); for (const s of [22, -22]) { b.bar(P(0, s, 0), P(n, s, 0), 3.4, 3.4, c); b.bar(P(0, s, 58), P(n, s, 58), 3.4, 3.4, c); if (!low) for (let i = 0; i < n; i++) b.bar(P(i, s, i % 2 ? 0 : 58), P(i + 1, s, i % 2 ? 58 : 0), 1.8, 1.8, c); } };
    for (const z of [1080, 420, -420, -1080]) truss([-1500, 1105, z], [1500, 1105, z]); for (const x of [520, -520]) truss([x, 1088, -1900], [x, 1088, 1900]);
    for (const [x, y, z, s] of LAMPS) { b.box(x - 26 * s, y + 3, z - 26 * s, x + 26 * s, y + 24, z + 26 * s, D); b.quad([x - 23 * s, y + 2, z - 23 * s], [x + 23 * s, y + 2, z - 23 * s], [x + 23 * s, y + 2, z + 23 * s], [x - 23 * s, y + 2, z + 23 * s], [3.9, 3.9, 3.9], { flag: 1 }); }
    /* the four-sided screen's body: its corners, underside, top and the cables it hangs by */
    const cor = (r, k) => [[k, r], [-k, r], [-r, k], [-r, -k], [-k, -r], [k, -r], [r, -k], [r, k]], lo = cor(q.b - 5, q.w), hi = cor(q.t - 5, q.w); for (let i = 0; i < 8; i++) { const a = lo[i], c = lo[(i + 1) % 8], d = hi[(i + 1) % 8], e = hi[i], n = [a[0] + c[0], 0, a[1] + c[1]]; b.quad([a[0], q.y0 - 6, a[1]], [c[0], q.y0 - 6, c[1]], [d[0], q.y1 + 6, d[1]], [e[0], q.y1 + 6, e[1]], D, { out: n });
        if (i % 2) for (const f of [0.2, 0.5, 0.8]) { const m = (k, y) => { const A = G.lerp([a[0], 0, a[1]], [e[0], 0, e[1]], (y - q.y0) / (q.y1 - q.y0)), Z = G.lerp([c[0], 0, c[1]], [d[0], 0, d[1]], (y - q.y0) / (q.y1 - q.y0)), v = G.lerp(A, Z, k), o = unit(n); return [v[0] + o[0], y, v[2] + o[2]]; }; b.quad(m(f - 0.05, q.y0 + 8), m(f + 0.05, q.y0 + 8), m(f + 0.05, q.y1 - 8), m(f - 0.05, q.y1 - 8), f === 0.5 ? [2.4, 1.5, 0.42] : [0.35, 0.85, 2.0], { flag: 1 }); } }
    const oct = (r, k, y, c, o) => { const l = cor(r, k); b.quad([l[7][0], y, l[7][1]], [l[0][0], y, l[0][1]], [l[1][0], y, l[1][1]], [l[2][0], y, l[2][1]], c, o); b.quad([l[7][0], y, l[7][1]], [l[2][0], y, l[2][1]], [l[3][0], y, l[3][1]], [l[6][0], y, l[6][1]], c, o); b.quad([l[3][0], y, l[3][1]], [l[4][0], y, l[4][1]], [l[5][0], y, l[5][1]], [l[6][0], y, l[6][1]], c, o); };
    oct(q.b + 3, q.w + 2, q.y0 - 34, D, { out: [0, -1, 0] }); oct(q.t + 5, q.w + 4, q.y1 + 43, D, { out: [0, 1, 0] }); b.quad([-130, q.y0 - 36, 130], [130, q.y0 - 36, 130], [130, q.y0 - 36, -130], [-130, q.y0 - 36, -130], [1.3, 1.3, 1.3], { flag: 1, uv: S.under });
    for (const x of [150, -150]) for (const z of [150, -150]) b.bar([x, q.y1, z], [x * 1.3, 1105, z * 2.6], 2.2, 2.2, STEEL); b.box(-150, q.y1 + 70, -150, 150, q.y1 + 86, 150, D);
    /* honors hung from the roof, in two rows over the long stands and one at each end */
    let i = 0; const hang = (x, z, F) => { const w = 54, h = 162, y = 1040, X = F[0]; const uv = S["honor" + (i++ % 6)]; for (const e of [1, -1]) { const o = add([x, y, z], mul(F[2], e)), v = [0, -h, 0]; b.quad(add(add(o, v), mul(X, -w * e)), add(add(o, v), mul(X, w * e)), add(o, mul(X, w * e)), add(o, mul(X, -w * e)), [0.5, 0.52, 0.58], { flag: 1, uv }); } b.bar(add([x, y + 1, z], mul(X, -w - 3)), add([x, y + 1, z], mul(X, w + 3)), 2, 2, GREY); };
    for (const s of [1, -1]) { for (let k = 0; k < 8; k++) hang(s * 830, -875 + k * 250, [[0, 0, s], [0, 1, 0], [-s, 0, 0]]); for (let k = 0; k < 5; k++) hang(-500 + k * 250, s * 1330, [[-s, 0, 0], [0, 1, 0], [0, 0, -s]]); }
    /* what the end screens hang from */
    for (const s of [1, -1]) { const z = s * (HZ + 536); b.box(-190, 592, Math.min(z, z + s * 14), 190, 800, Math.max(z, z + s * 14), D); }
    return b.done();
}

/* ---------- beside the court ---------- */
export const SPOTS = { tunnel: [0, 1190], table: [520, 0], rackL: [-520, -420], rackR: [-520, 420], benchHome: [530, -420], benchAway: [530, 420] };
export function courtside(S) {
    const b = build(S.white), folk = [], walls = [], D = rgb("#121C36"), W2 = rgb("#D9DEE8"), chair = (x, z, yaw, flag) => { const c = Math.cos(yaw), s = Math.sin(yaw), F = [[c, 0, -s], [0, 1, 0], [s, 0, c]], P = (a, y, d) => G.at([x, 0, z], F, a, y, d), k = [1, 1, 1]; b.beam(P(0, 25, 0), F, [14, 2.6, 13], flag ? k : rgb("#1C3F9B"), { flag }); b.beam(P(0, 43, -14), F, [14, 14, 2], flag ? k : rgb("#1C3F9B"), { flag }); for (const q of [12, -12]) b.beam(P(q, 12, 0), F, [1.2, 12, 11], STEEL, { stand: true }); };
    const sit = (x, z, yaw, team, bench) => folk.push({ x, y: 0, z, yaw, team, bench });
    /* the scorer's table (its front is an LED board, js/hoopsArena.js) and who works at it */
    b.box(562, 0, -230, 604, 46, 230, D); b.box(558, 46, -234, 608, 50, 234, W2); for (let i = 0; i < 5; i++) { const z = -168 + i * 84; b.beam([590, 62, z], G.turned(WORLD, [0, -90, 0]), [15, 10, 1.2], D, { front: 1, uv: S.clock }); b.beam([590, 52, z], WORLD, [6, 2, 4], STEEL); chair(626, z, -Math.PI / 2); sit(624, z, -Math.PI / 2, 5); } walls.push([556, -236, 640, 236]);
    /* benches */
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const z = s * (300 + i * 38); chair(606, z, -Math.PI / 2, s < 0 ? 3 : 4); if (i < 7) sit(604, z, -Math.PI / 2, s < 0 ? 1 : 2, 1); } b.box(626, 0, s < 0 ? -640 : 262, 632, 58, s < 0 ? -262 : 640, NV); walls.push([584, s < 0 ? -632 : 272, 640, s < 0 ? -272 : 632]); b.box(560, 0, s * 660 - 14, 588, 34, s * 660 + 14, rgb("#C8541F")); for (const e of [-7, 7]) b.put(G.lathe([574 + e, 34, s * 660 + e * 0.6], [[3, 0], [3.4, 9], [1.6, 11], [1.6, 14], [0, 14]], W2, { nu: 7 })); }
    /* courtside seats, with room for the ball racks */
    for (let z = -680; z <= 680; z += 40) { if (Math.abs(Math.abs(z) - 420) < 85) continue; chair(-606, z, Math.PI / 2); sit(-604, z, Math.PI / 2, 0); } for (const [a, e] of [[-700, -505], [-335, 335], [505, 700]]) walls.push([-640, a, -580, e]);
    for (const s of [1, -1]) for (const e of [1, -1]) { for (let i = 0; i < 6; i++) { const x = e * (268 + i * 40); chair(x, s * 984, s > 0 ? Math.PI : 0); sit(x, s * 982, s > 0 ? Math.PI : 0, 0); } walls.push([e > 0 ? 246 : -490, s > 0 ? 962 : -1010, e > 0 ? 490 : -246, s > 0 ? 1010 : -962]); }
    /* ball racks: two rails on a frame, five balls */
    for (const s of [-1, 1]) { const x = -582, z = s * 420; for (const q of [-46, 46]) { b.box(x - 12, 0, z + q - 2, x + 12, 3, z + q + 2, GREY); b.box(x - 1.6, 3, z + q - 1.6, x + 1.6, 44, z + q + 1.6, GREY); b.box(x - 10, 42, z + q - 2, x + 10, 48, z + q + 2, GOLD); } for (const q of [-5, 5]) b.box(x + q - 1, 42, z - 46, x + q + 1, 44, z + 46, GREY); b.box(x - 2, 20, z - 46, x + 2, 23, z + 46, NV); for (let i = 0; i < 5; i++) b.put(G.ell([x, 50, z - 34 + i * 17], [C.ball, C.ball, C.ball], [1, 1, 1], { nu: 12, nv: 8, F: G.turned(WORLD, [30 * i, 50 * i, 20]) }), { uv: S.ball }); walls.push([x - 14, z - 52, x + 14, z + 52]); }
    for (const s of [1, -1]) walls.push([-48, s > 0 ? 920 : -1010, 48, s > 0 ? 1010 : -920]);
    return { solid: b.done(), folk, walls };
}

/* ---------- a goal, as the one at z > 0: the other is this one turned round. The ring and net are apart, since they move ---------- */
export function goal(S, side) {
    const flip = side < 0 ? -1 : 1, b = build(S.white, (p, n) => { const l = lightAt([p[0] * flip, p[1], p[2] * flip], [n[0] * flip, n[1], n[2] * flip]), a = 0.10 + 0.06 * n[1]; return [l[0] + a, l[1] + a, l[2] + a * 1.2]; }), f = side < 0 ? 3 : 4, one = [1, 1, 1], M = rgb("#C6CEDB"), D = rgb("#13275A"), Z = C.boardZ, hw = C.boardW, y0 = C.boardLow, y1 = C.boardHigh, ym = (y0 + y1) / 2;
    b.box(-40, 0, 938, 40, 44, 1016, D); b.quad([-42, 0, 926], [42, 0, 926], [42, 40, 934], [-42, 40, 934], one, { out: [0, 0, -1], uv: S.pad, ao: [0.7, 0.7, 1.1, 1.1] }); b.quad([-42, 40, 934], [42, 40, 934], [42, 48, 944], [-42, 48, 944], one, { out: [0, 1, -1], flag: f }); for (const s of [1, -1]) { b.quad([s * 42, 0, 926], [s * 42, 0, 1016], [s * 42, 48, 1016], [s * 42, 48, 940], D, { out: [s, 0, 0], ao: [0.6, 0.6, 1, 1] }); b.quad([s * 42.5, 38, 938], [s * 42.5, 38, 1016], [s * 42.5, 45, 1016], [s * 42.5, 45, 938], one, { out: [s, 0, 0], flag: f }); } b.quad([-42, 48, 940], [42, 48, 940], [42, 48, 1016], [-42, 48, 1016], D, { out: [0, 1, 0] });
    b.bar([0, 44, 986], [0, 188, 940], 11, 12, D, { hint: [0, 0, -1] }); b.bar([0, 56, 970], [0, 150, 940], 11.6, 3, one, { flag: f, hint: [0, 0, -1] });   // the padded mast
    for (const s of [1, -1]) { b.bar([s * 8, 184, 946], [s * 8, 226, Z + 9], 3, 4, M); b.bar([s * 8, 150, 954], [s * 8, 184, Z + 9], 3, 4, M); b.bar([s * 9, 205, 880], [s * (hw - 6), y1 - 5, Z + 6], 2, 2, M); b.bar([s * 9, 205, 880], [s * (hw - 6), y0 + 5, Z + 6], 2, 2, M); } b.bar([0, 176, 966], [0, 120, 1004], 4, 4, M);
    for (const s of [1, -1]) b.box(s * hw - 1.6, y0, Z - 0.6, s * hw + 1.6, y1, Z + 4, M); b.box(-hw, y1 - 1.6, Z - 0.6, hw, y1 + 1.6, Z + 4, M); b.box(-14, C.rimY - 12, Z + 1, 14, y1, Z + 7, mul(M, 0.8));
    b.box(-hw - 3, y0 - 5, Z - 3, hw + 3, y0 + 2, Z + 5, one, { flag: f }); for (const s of [1, -1]) b.box(s * hw - 3, y0 - 4, Z - 3, s * hw + 3, y0 + 18, Z + 5, one, { flag: f });
    b.box(-17, y1 + 6, Z + 1, 17, y1 + 28, Z + 9, D); b.quad([17, y1 + 7, Z], [-17, y1 + 7, Z], [-17, y1 + 27, Z], [17, y1 + 27, Z], [2, 2, 2], { flag: 1, uv: S.clock }); b.bar([0, y1, Z + 5], [0, y1 + 8, Z + 5], 2, 2, M);
    const r = build(S.white, () => [1, 1, 1]), O = [1.0, 0.16, 0.02]; r.put(shade(G.ring([0, 0, C.rimZ - Z], WORLD, C.rimR + C.tube, C.tube, O, { nu: 7, nv: 30 }))); r.beam([0, -1, -2.6], WORLD, [6, 6, 2.6], mul(O, 0.8)); r.beam([0, -0.5, -6.5], WORLD, [5, 0.8, 4], mul(O, 0.9)); for (const s of [1, -1]) r.bar([s * 5, -6, -2], [s * 9, -0.6, -13], 0.7, 0.7, mul(O, 0.7));
    return { solid: b.done(), ring: r.done() };
}
const shade = (g) => { for (let i = 0; i < g.c.length; i += 3) { const k = 0.42 + 1.1 * Math.max(0, g.n[i + 1]) + 0.2 * Math.max(0, -g.n[i + 2]); g.c[i] *= k; g.c[i + 1] *= k; g.c[i + 2] *= k; } return g; };
/** The net as lines: 24 cords that cross. For each corner: how far round, how far down (0 to 1), which edge of the cord, which way it turns. */
export function net() { const q = [], ix = [], N = 7; for (let k = 0; k < 12; k++) for (const d of [1, -1]) for (let j = 0; j <= N; j++) { const v = j / N, o = q.length / 4; for (const s of [1, -1]) q.push((k + d * j * 0.5) / 12, v, s, d); if (j < N) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } return { q: new Float32Array(q), i: new Uint16Array(ix) }; }

/** Somebody in a chair by the floor, looking along z. Colors say what each part is: red the shirt, green skin, blue hair, and what is left of 1 trousers. arm: 1 or -1 on an arm, for the shader to lift. */
export function sitter() {
    const R = [1, 0, 0], K = [0, 1, 0], H = [0, 0, 1], N0 = [0, 0, 0], l = [], put = (g, arm = 0) => l.push([g, arm]);
    put(G.ell([0, 45, -4], [11.5, 17, 8], R, { nu: 7, nv: 5, e: 0.8 })); put(G.ell([0, 69, -2], [6.8, 8.6, 7.4], K, { nu: 7, nv: 5 })); put(G.ell([0, 71.6, -3.6], [7.5, 8, 7.8], H, { nu: 7, nv: 4 })); put(G.tube([[0, 58, -3], [0, 64, -2.5]], 3.2, K, { nu: 5, nv: 1, caps: false }));
    for (const s of [1, -1]) { put(G.tube([[s * 5.5, 31, -4], [s * 7, 31, 17]], [5.4, 5], N0, { nu: 6, nv: 1, caps: false })); put(G.tube([[s * 7, 33, 17], [s * 7, 5, 18]], 4.2, N0, { nu: 6, nv: 1, caps: false })); put(G.ell([s * 7, 3.4, 22], [4, 3.4, 8], [0.3, 0.3, 0.3], { nu: 5, nv: 3 })); put(G.tube([[s * 11.5, 57, -4], [s * 15, 43, 0]], 3.7, R, { nu: 5, nv: 1, caps: false }), s); put(G.tube([[s * 15, 43, 0], [s * 7, 37, 14]], 2.9, K, { nu: 5, nv: 1, caps: false }), s); }
    const g = G.merge(l.map((x) => x[0])), arm = new Float32Array(g.p.length / 3); let k = 0; for (const [s, a] of l) { const n = s.p.length / 3; arm.fill(a, k, k + n); k += n; } g.arm = arm; return g;
}
export { maker };

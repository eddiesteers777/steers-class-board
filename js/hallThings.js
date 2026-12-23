/* The furniture: the leaderboard and its desk, the Game list, the glowing words and signs on the walls, and the benches and plants.
   furnish(T, x) -> { lbX (the leaderboard's picture mesh), solid ([x, z, how round]: what you can't walk through, besides the machines and the
   leaderboard), paintLb() (new scores, painted in place), flipLb() (repaint it, turning its slats), busy (the slats are turning), tick(dt) }.
   x: { scene, mats, C, sh (big picture sheet), ns (neon sheet), put(kind, shape), signs: [], glowSigns: [], board, data, calm, ends: [] }.
   Everything goes into put / signs / glowSigns, so it costs no extra draws. Shading is baked into the colors: undersides, corners and anything
   near the floor are darker. Bulbs' glow and lamp light are pieces of the neon sheet, added to what is behind them. */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=4";
import { flat } from "./hallKit.js?v=1";
import { paintBoard, makeFlip, BW, BH } from "./hallBoard.js?v=2";
import { boards, neon, neonLogo, lights } from "./hallSigns.js?v=2";
import { stop, DRESS, MATH, midRow, X, Z } from "./hallStops.js?v=2";
const { rgb, tint, light, surf, ell, tube, lathe, place, turned, frameOf, WORLD, mul, cross, D2R, TAU, smooth, clamp } = G;

/* ---------- shapes the furniture is made of ---------- */
/** UP: a flat shape lying on a floor or shelf. OUT: a turned shape whose axis points at you. */
const UP = [[1, 0, 0], [0, 0, -1], [0, 1, 0]], OUT = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
/** A rounded rectangle, going round the left way: [corner middle x, y, way out x, y, corner radius, corner x, y]. r: one radius or [bottom right, top right, top left, bottom left]. */
const outline = (w, h, r, n = 4) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], k) => { const q = Math.max(0.01, Array.isArray(r) ? r[k] : r); return Array.from({ length: n + 1 }, (_, i) => { const t = (-90 + k * 90 + (90 * i) / n) * D2R; return [a * (w / 2 - q), b * (h / 2 - q), Math.cos(t), Math.sin(t), q, a, b]; }); });
/** Carry an edge shape round a rounded rectangle: frames, slabs, trays, neon edges. rows: [how far out, z], back to front then inward; null for how
    far out is the middle, which closes it. The same row twice makes a crisp corner. col: a color, or (x, y, z, row) -> color. uv: a picture for the face. */
function sweep(w, h, r, rows, col, { n = 4, uv } = {}) {
    const o = outline(w, h, r, n), N = o.length, L = rows.length - 1, at = (k, [d, z]) => { const [cx, cy, a, b, q, sx, sy] = o[k]; return d == null ? [0, 0, z] : q + d > 0 ? [cx + (q + d) * a, cy + (q + d) * b, z] : [sx * (w / 2 + d), sy * (h / 2 + d), z]; };
    const g = surf(N, L, (u, v) => at(Math.round(u * N) % N, rows[Math.round(v * L)]), typeof col === "function" ? (u, v, p) => col(p[0], p[1], p[2], Math.round(v * L)) : col, { flip: false, keep: "all" });
    if (uv) for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = uv.u0 + (uv.u1 - uv.u0) * (g.p[i * 3] / w + 0.5); g.t[i * 2 + 1] = uv.v0 + (uv.v1 - uv.v0) * (g.p[i * 3 + 1] / h + 0.5); } return g;
}
/** A slab with soft corners and a cut edge, its back at z 0 and its face at d. */
const slab = (w, h, d, r, col, b = 0.8, n = 4) => sweep(w, h, r, [[0, 0], [0, d - b], [0, d - b], [-b, d], [-b, d], [null, d]], col, { n });
/** Just a face with a picture on it. */
const face = (w, h, r, uv, col = [1, 1, 1], n = 4) => sweep(w, h, r, [[0, 0], [null, 0]], col, { n, uv });
/** A line round a rounded rectangle, like a neon tube or piping. d: how far out, z: how far forward, m: how many sides it has. */
const edge = (w, h, r, d, z, t, col, n = 5, m = 6) => sweep(w, h, r, Array.from({ length: m + 1 }, (_, k) => [d + t * Math.cos(((k % m) - m / 4) * TAU / m), z + t * Math.sin(((k % m) - m / 4) * TAU / m)]), col, { n });
/** A padded slab: soft all over. */
const pad = (w, h, d, r, col) => sweep(w, h, r, [[0, 0], [0, d * 0.55], [-d * 0.32, d], [null, d]], col, { n: 4 });
/** Places evenly spaced round a rounded rectangle, d further out. */
function along(w, h, r, d, gap, n = 8) { const p = outline(w, h, r, n).map(([cx, cy, a, b, q]) => [cx + (q + d) * a, cy + (q + d) * b]), L = [0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const all = L[p.length], m = Math.round(all / gap / 2) * 2, out = []; for (let k = 0, i = 0; k < m; k++) { const s = (all * k) / m; while (L[i + 1] < s) i++; const a = p[i], b = p[(i + 1) % p.length], t = (s - L[i]) / (L[i + 1] - L[i] || 1); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; }
/** A plain box with baked light: tops bright, sides a little darker, undersides dark. col: a color or (x, y, z) -> color. */
const block = (f, x0, y0, z0, x1, y1, z1, col) => { const c = typeof col === "function" ? col : () => col, q = (k, out, ...p) => f.quad(...p, p.map((v) => mul(c(...v), k)), { out }); q(1, [0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); for (const [x, s] of [[x0, -1], [x1, 1]]) q(0.8, [s, 0, 0], [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]); q(1.12, [0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q(0.4, [0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return f; };
const bulb = (o, r, c, F = OUT) => lathe(o, [[r, 0], [r * 0.8, r * 0.62], [0, r]], c, { nu: 8, F });

export function furnish(T, x) {
    const { scene, C, sh, ns, put, signs, glowSigns, ends, data } = x, B = boards(sh, data, x.board.off), white = [1, 1, 1], solid = [], navy = tint(C.nv, C.bl, 0.4), steel = rgb("#9FB4CE"), cream = rgb("#FFF6DF"), warm = light(C.am, 0.42);
    const N = { skill: neon(ns, "Skill games", "#F2B33D", 500, 110, 74), boardg: neon(ns, "Board games", "#7FC4FF", 500, 110, 74), logo: neonLogo(ns, 300) }, E = lights(ns);
    /** Everything for one stop is made at 0 facing +z, then stood in its place. */
    const kit = (s, yaw = s.yaw) => {
        const F = turned(WORLD, [0, yaw, 0]), O = [s.x, 0, s.z], g = (q) => (q.done ? q.done() : q), me = {
            F, O, put: (k, q, o = [0, 0, 0], F2 = WORLD) => put(k, place(place(g(q), o, F2), O, F)), sign: (q, o = [0, 0, 0], F2 = WORLD) => signs.push(place(place(g(q), o, F2), O, F)), lit: (q, o = [0, 0, 0], F2 = WORLD) => glowSigns.push(place(place(g(q), o, F2), O, F)),
            /** A flat picture facing you, its middle at o. */
            pic(uv, o, w, h, col = white, F2 = WORLD) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], col, { uv }); me.sign(f, o, F2); },
            glow(uv, o, w, h, F2 = WORLD) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], white, { uv }); me.lit(f, o, F2); },
        }; return me;
    };
    /** Neon words on their own dark panel with a thin rail behind, so they read against the wall. */
    const words = (K, uv, o, w, h) => { K.put("cloth", slab(w + 10, h + 4, 3, 9, (a, b, z) => mul(C.nv, z > 2 ? 0.34 : 0.6), 0.8, 3), [o[0], o[1], o[2] - 4]); K.glow(uv, [o[0], o[1], o[2]], w, h); };

    /* ---------- the leaderboard ---------- */
    const LB = stop("board"); {
        const K = kit(LB), W = 324, H = 194, cy = 173, o = [0, cy, 0];
        // the frame: a deep case, a rim for the bulbs, then a slope down to the picture that catches its light
        K.put("gloss", sweep(W, H, 9, [[0, -12], [0, 2], [0, 2], [-2.5, 6], [-2.5, 6], [-9, 6], [-9, 6], [-12.4, -2]], (a, b, z, k) => (k < 3 ? mul(navy, 0.55 + 0.45 * smooth((b + 97) / 60)) : k < 5 ? tint(C.bl, C.lt, 0.14) : k < 7 ? tint(C.nv, C.bl, 0.75) : tint(C.nv, C.bl, 0.18)), { n: 7 }), o);
        K.put("glow", edge(W, H, 9, 0.6, 1, 1.5, C.am), o); K.put("glow", edge(W, H, 9, -11.4, 0.2, 0.5, mul(C.lt, 0.8), 3), o);
        along(W, H, 9, -5.75, 14.6).forEach(([a, b], i) => { K.put("glow", bulb([a, cy + b, 6], 2.1, i % 2 ? warm : cream)); K.glow(i % 2 ? E.am : E.cr, [a, cy + b, 7.6], 15, 15); });
        // its name, on a lit box across the top
        const top = [0, 270, 4]; K.put("gloss", slab(136, 25, 7, 8, (a, b, z) => (z > 7 ? tint(C.nv, C.bl, 0.7) : mul(navy, 0.7))), top); K.sign(face(130, 20.4, 5, B.crest), [top[0], top[1], 12.15]); K.put("glow", edge(136, 25, 7, 0.2, 11.4, 0.7, warm, 5), [0, top[1], 0]);
        // what holds it up: two posts, and steel arms back to the wall
        const f = flat(); for (const s of [1, -1]) { const px = s * 124; block(f, px - 6, 0, -11, px + 6, 77, -2, (a, y) => mul(navy, (0.42 + 0.58 * smooth(y / 26)) * (1 - 0.55 * smooth((y - 56) / 22)))); block(f, px - 13, 0, -12, px + 13, 3.6, 12, mul(navy, 0.8)); for (const y of [118, 226]) { block(f, Math.min(s * 160, s * 171), y - 8, -12, Math.max(s * 160, s * 171), y + 8, -4, tint(C.bl, C.lt, 0.25)); for (const q of [-4.4, 4.4]) K.put("metal", bulb([s * 167, y + q, -4], 1.7, steel)); } } K.put("cloth", f);
        // light from the frame falling on the wall under it, and two cables down to the desk
        K.glow(E.wash, [0, 52, -12.2], 250, 46); for (const s of [1, -1]) K.put("cloth", tube([[s * 26, 78, -5], [s * 31, 44, -4], [s * 28, 9, 4], [s * 25, 3, 18]], 1.1, (u, v) => mul(C.bl, 0.75 - 0.45 * v), { nu: 5, nv: 8 }));
        // the desk: a slanted top at the machines' own height, two groups of two buttons
        const SIDE = [[15, 0], [15, 79], [24, 84], [56, 71.4], [58, 67.6], [53, 61.5], [46, 9], [46, 0]], BODY = [[17, 0], [17, 78], [24.4, 82.4], [54.6, 70.4], [56, 67.4], [51, 61.5], [44.4, 10], [40, 8], [40, 0]], d = flat(), sh2 = (y) => mul(tint(C.nv, C.bl, 0.2 + 0.4 * clamp(y / 80, 0, 1)), 0.4 + 0.6 * smooth(y / 26));
        d.prism(BODY, -50, 50, sh2); for (const s of [1, -1]) d.prism(SIDE, s * 53 - (s > 0 ? 3 : 0), s * 53 + (s > 0 ? 0 : 3), (y) => mul(tint(C.bl, C.lt, 0.06), 0.35 + 0.65 * smooth(y / 60))); K.put("cloth", d); for (const s of [1, -1]) for (let k = 1; k < 7; k++) { const a = SIDE[k], b = SIDE[k + 1]; K.put("glow", tube([[s * 53, a[1], a[0]], [s * 53, b[1], b[0]]], 0.95, C.am, { nu: 5, nv: 1, caps: false })); }
        const n = [0, 0.9284, 0.3718], back = cross(n, [1, 0, 0]), TOP = [[1, 0, 0], back, n], BTN = frameOf(n, [0, 0, 1]), on = (a, t, up = 0) => [a, 70.75 + 11.4 * t + n[1] * up, 53.7 - 28.5 * t + n[2] * up];   // t: 0 at the front edge, 1 at the back
        K.sign(face(98, 30.6, 0.5, B.desk, white, 1), on(0, 0.5, 0.35), TOP);
        if (!x.board.off) [[-33.5, "left"], [-14.5, "right"], [14.5, "up"], [33.5, "down"]].forEach(([a, k], i) => { const c = i < 2 ? C.am : C.lt; K.put("metal", lathe(on(a, 0.665, 0.4), [[8.9, 0], [8.9, 0.8], [8.9, 0.8], [8.1, 1.7], [8.1, 1.7], [7.2, 1.1]], rgb("#D6E2F0"), { nu: 22, F: BTN })); K.put("gloss", lathe(on(a, 0.665, 0.6), [[6.9, 0], [6.9, 2.4], [6.9, 2.4], [6, 3.5]], (u, v) => mul(c, 0.5 + 0.5 * v), { nu: 22, F: BTN })); K.sign(face(12.3, 12.3, 6.15, B[k], white, 6), on(a, 0.665, 4.18), TOP); K.glow(i < 2 ? E.am : E.sky, on(a, 0.665, 4.6), 26, 26, TOP); });
        const fr = [[1, 0, 0], [0, 0.9908, 0.1351], [0, -0.1351, 0.9908]]; K.sign(face(92, 47, 3, B.front, (a, b) => mul(white, 0.42 + 0.5 * smooth((b + 24) / 40)), 2), [0, 35.6, 48.1], fr); K.put("cloth", slab(112, 44, 1.6, 6, mul(C.nv, 0.6), 0.6, 3), [0, 0, 32], UP);
    }
    // its picture, and the slats that turn when it changes
    const lbC = document.createElement("canvas"); lbC.width = BW; lbC.height = BH; const lbG = lbC.getContext("2d"), lbT = new T.CanvasTexture(lbC); lbT.colorSpace = T.SRGBColorSpace; lbT.anisotropy = 8; const lbM = new T.MeshBasicMaterial({ map: lbT, toneMapped: false }), lbF = flat(); lbF.quad([-150.2, 87.9, LB.z - 1.6], [150.2, 87.9, LB.z - 1.6], [150.2, 258.1, LB.z - 1.6], [-150.2, 258.1, LB.z - 1.6], [1, 1, 1]); const lbGeo = geo(T, lbF.done()), lbX = new T.Mesh(lbGeo, lbM); lbX.frustumCulled = false; scene.add(lbX); ends.push(() => { lbGeo.dispose(); lbM.dispose(); lbT.dispose(); });
    let lbK = 1; const flip = makeFlip(x.board), paintLb = () => { flip.draw(lbG, lbK); lbT.needsUpdate = true; }; paintBoard(lbG, x.board); lbT.needsUpdate = true;

    /* ---------- the Game list: a lit board as tall as a door, like the map at the way in to a fair ---------- */
    {
        const s = stop("list"), K = kit(s), W = 76, H = 135.4, cy = 80, o = [0, cy, 0], B2 = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], shade = (y) => 0.42 + 0.58 * smooth(y / 70);
        K.put("cloth", slab(80, 32, 4, 6, (a, b, z) => mul(navy, z > 3 ? 0.95 : 0.5), 0.8, 3), [0, 0, 0], UP); K.put("cloth", slab(74, 23, 9, 5, (a, b, z) => mul(navy, z > 8 ? 1 : 0.35 + 0.05 * z), 0.8, 3), [0, 3.6, 0], UP); K.put("glow", edge(74, 23, 5, 0.1, 5.4, 0.55, C.am, 3, 4), [0, 0, 0], UP);
        // the case: a deep rim that slopes in to the picture, open at the back for a dark panel with the ring anchor on it
        K.put("gloss", sweep(W, H, 7, [[-2.4, -6.4], [0, -4.8], [0, -4.8], [0, 3.4], [0, 3.4], [-1.6, 5.2], [-1.6, 5.2], [-2.6, 5.2], [-2.6, 5.2], [-3.8, 2.6]], (a, b, z, k) => mul(k < 5 ? navy : k < 9 ? tint(C.bl, C.lt, 0.12) : tint(C.nv, C.bl, 0.18), k < 9 ? shade(b + 68) : 1), { n: 5 }), o); K.put("glow", edge(W, H, 7, 0.4, 0.4, 0.95, C.am, 5, 5), o);
        K.sign(face(69, 127.9, 3.4, B.list, white, 3), [0, cy, 2.8]); K.glow(E.sheen, [0, cy, 3.4], 69, 127.9); K.sign(face(W - 4.8, H - 4.8, 5, B.back, (a, b) => mul(white, 0.5 + 0.4 * smooth((b + 68) / 90)), 3), [0, cy, -6.4], B2);
        // its name, on a lit box across the top that leans out over it
        const top = [0, 157, 0]; K.put("gloss", sweep(80, 20, 6, [[null, -7.6], [-1, -7.6], [-1, -7.6], [0, -6.6], [0, -6.6], [0, 7], [0, 7], [-1.2, 8.2], [-1.2, 8.2], [null, 8.2]], (a, b, z, k) => (k > 6 ? tint(C.nv, C.bl, 0.7) : mul(navy, 0.55 + 0.35 * smooth((b + 10) / 20))), { n: 4 }), top); K.sign(face(73.6, 14.7, 4, B.name), [0, 157, 8.35]); for (const z of [7.6, -7]) K.put("glow", edge(80, 20, 6, 0.1, z, 0.65, warm, 4, 4), top);
        for (const a of [-27, 0, 27]) { const q = G.at(K.O, K.F, a, 0, 0); solid.push([q[0], q[2], 19]); }
    }

    /* ---------- benches and plants: nothing to use, they only make it a place ---------- */
    const seat = (d) => {   // a padded seat with piping on steel legs; some have a back to lean on
        const K = kit(d), w = d.w, vinyl = tint(C.bl, C.lt, 0.07), soft = (a, b, z) => mul(vinyl, (z > 5 ? 1.12 : 0.5) * (1 - 0.16 * Math.pow(Math.abs(a) / (w / 2), 6))), pipe = (z, o, F) => K.put("cloth", edge(w, 27, 6, 0, z, 0.7, mul(C.am, 0.9), 4, 3), o, F), f = flat();
        K.put("cloth", pad(w, 27, 7, 6, soft), [0, 22, 1.5], UP); pipe(3.8, [0, 22, 1.5], UP); block(f, -w / 2 + 5, 19, -10, w / 2 - 5, 22.4, 12, mul(navy, 0.55));
        for (let i = 1; i < 4; i++) { const a = -w / 2 + (w * i) / 4; f.quad([a - 0.45, 29.08, 12], [a + 0.45, 29.08, 12], [a + 0.45, 29.08, -9], [a - 0.45, 29.08, -9], mul(vinyl, 0.4), { out: [0, 1, 0] }); } K.put("cloth", f);   // the seams
        if (d.back) { const F = turned(WORLD, [-8, 0, 0]), o = [0, 47, -12.6]; K.put("cloth", pad(w, 27, 6, 6, (a, b, z) => mul(soft(a, b, z + 1), 0.72 + 0.4 * smooth((b + 13) / 26))), o, F); pipe(3.2, o, F); }
        for (const q of [1, -1]) { const a = q * (w / 2 - 12); K.put("metal", tube([[a, 20, 12], [a, 9, 12.6], [a, 1.4, 11], [a, 1.4, -9], [a, 9, -10.6], [a, 20, -10]], 1.3, (u, v) => mul(steel, 0.55 + 0.45 * Math.abs(2 * v - 1)), { nu: 5, nv: 9, caps: false })); if (d.back) K.put("metal", tube([[a, 22, -11], [a, 40, -13.4]], 1.4, mul(steel, 0.8), { nu: 5, nv: 1, caps: false })); }
        const n = Math.round(w / 24); for (let i = 0; i < n; i++) { const q = G.at(K.O, K.F, -w / 2 + 15 + (i * (w - 30)) / (n - 1), 0, 0); solid.push([q[0], q[2], 17]); }
    }, plant = (d) => {   // broad leaves in a round pot
        const K = kit(d), leaf = [rgb("#2F8F63"), rgb("#46A877"), rgb("#26744F")]; K.put("gloss", lathe([0, 0, 0], [[9, 0], [12.6, 22], [13.6, 22.4], [13.6, 26], [11.8, 25.6], [0, 24]], (u, v, q) => (v > 0.7 ? mul(C.nv, 0.5) : v > 0.3 ? tint(C.bl, C.lt, 0.16) : mul(tint(C.nv, C.bl, 0.75), 0.4 + 0.026 * q[1])), { nu: 14 })); solid.push([d.x, d.z, 14]);
        for (let i = 0; i < 8; i++) {
            const a = i * 2.4 + d.x, up = d.tall * (1 - 0.06 * i) - 24, out = 7 + 2.3 * i, F = turned(WORLD, [0, a / D2R, 0]), c = leaf[i % 3], wide = 5.6 + (i % 3) * 0.7;
            for (const side of [1, -1]) K.put("cloth", surf(2, 4, (u, v) => { const k = Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v)) ** 0.7 * wide * (v > 0.99 ? 0 : 1), s = (u - 0.5) * 2; return [s * k, 24 + up * (v - 0.2 * v * v * (i / 9)) * 1.04, 1.5 + out * v * v + Math.abs(s) * k * 0.34]; }, (u, v) => mul(light(c, 0.1 * v), (0.3 + 0.75 * v) * (u === 0.5 ? 0.78 : 1)), { round: false, flip: side < 0 }), [0, 0, 0], F);
        }
    };
    DRESS.forEach((d) => (d.k === "bench" ? seat : plant)(d));

    /* ---------- what glows on the walls: the words over each row, the ring anchor over the doors, and four math signs ---------- */
    words(kit({ x: 12 - X, z: midRow(-1) }, 90), N.skill, [0, 234, 0], 200, 44); words(kit({ x: X - 12, z: midRow(1) }, -90), N.boardg, [0, 234, 0], 200, 44); kit({ x: 0, z: Z - 6 }, 180).glow(N.logo, [0, 224, 0], 84, 84);
    for (const [t, x2, y, z, c] of MATH) {   // glass tubes on little stand-offs, bent by hand
        const K = kit({ x: x2 - Math.sign(x2) * 7, z }, x2 < 0 ? 90 : -90), hot = light(rgb(c), 0.35), rod = (a, b) => { K.put("glow", tube([[a[0], y + a[1], 0], [b[0], y + b[1], 0]], 2.1, hot, { nu: 6, nv: 1 })); for (const q of [a, b]) K.put("metal", tube([[q[0] * 0.8, y + q[1] * 0.8, -1.4], [q[0] * 0.8, y + q[1] * 0.8, -4.4]], 0.8, steel, { nu: 5, nv: 1, caps: false })); };
        if (t === "\u00D7") { rod([-15.5, -15.5], [15.5, 15.5]); rod([-15.5, 15.5], [15.5, -15.5]); } else { rod([-21, 0], [21, 0]); if (t === "+") rod([0, -21], [0, 21]); if (t === "\u00F7") for (const q of [14.5, -14.5]) K.put("glow", ell([0, y + q, 0], [4.2, 4.2, 2.6], hot, { nu: 10, nv: 6 })); }
    }
    return { lbX, solid, paintLb() { flip.now(); lbK = 1; paintLb(); }, flipLb() { flip.now(); lbK = x.calm ? 1 : 0; paintLb(); }, get busy() { return lbK < 1; }, tick(dt) { if (lbK < 1) { lbK = Math.min(1, lbK + dt / 0.85); paintLb(); } } };
}

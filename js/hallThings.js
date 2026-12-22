/* The furniture: the leaderboard and its desk, My work and My path, the Store, the stats case, the podium, the class-game gate, and
   the glowing words. furnish(T, x) -> { G0 (the gate's middle), lbX (the leaderboard's picture mesh), flipLb() (repaint it, turning its
   slats), tick(dt), busy, ME }. x: { scene, mats, C, sh (big picture sheet), ns (neon sheet), put(kind, shape), signs: [], glowSigns: [],
   board, data, calm, ends: [] }. Everything still goes into put / signs / glowSigns, so it costs no extra draws.
   Shading is baked into the colors: undersides, corners and anything near the floor are darker. Glass, bulbs' glow and lamp light are
   pieces of the neon sheet, added to what is behind them. */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=4";
import { flat } from "./hallKit.js?v=1";
import { paintBoard, makeFlip, BW, BH } from "./hallBoard.js?v=1";
import { boards, neon, neonLogo, lights } from "./hallSigns.js?v=1";
import { stop, X, Z } from "./hallStops.js?v=1";
const { rgb, tint, light, dark, surf, ell, tube, lathe, ring, plate, place, turned, frameOf, WORLD, mul, cross, D2R, TAU, smooth, clamp } = G;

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
/** A glowing line round a rounded rectangle. d: how far out, z: how far forward. */
const edge = (w, h, r, d, z, t, col, n = 5) => sweep(w, h, r, [0, 1, 2, 3, 4, 5, 0].map((k) => [d + t * Math.cos((k - 1.5) * TAU / 6), z + t * Math.sin((k - 1.5) * TAU / 6)]), col, { n });
/** Places evenly spaced round a rounded rectangle, d further out. */
function along(w, h, r, d, gap, n = 8) { const p = outline(w, h, r, n).map(([cx, cy, a, b, q]) => [cx + (q + d) * a, cy + (q + d) * b]), L = [0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const all = L[p.length], m = Math.round(all / gap / 2) * 2, out = []; for (let k = 0, i = 0; k < m; k++) { const s = (all * k) / m; while (L[i + 1] < s) i++; const a = p[i], b = p[(i + 1) % p.length], t = (s - L[i]) / (L[i + 1] - L[i] || 1); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; }
/** A plain box with baked light: tops bright, sides a little darker, undersides dark. col: a color or (x, y, z) -> color. */
const block = (f, x0, y0, z0, x1, y1, z1, col) => { const c = typeof col === "function" ? col : () => col, q = (k, out, ...p) => f.quad(...p, p.map((v) => mul(c(...v), k)), { out }); q(1, [0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); for (const [x, s] of [[x0, -1], [x1, 1]]) q(0.8, [s, 0, 0], [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]); q(1.12, [0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q(0.4, [0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return f; };
/** Darker near the floor. */
const foot = (c, tall = 20) => (x, y) => mul(c, 0.42 + 0.58 * smooth(y / tall));
const bulb = (o, r, c, F = OUT) => lathe(o, [[r, 0], [r * 0.8, r * 0.62], [0, r]], c, { nu: 8, F });

/** Light baked right into a shape, from high in front and to the left, with a soft shine: for bright things inside a lit case, whatever the room does. */
function lamplit(q, F, shine = 0.5, k = 1) {
    const L = G.unit(G.at([0, 0, 0], F, -0.35, 0.75, 0.62)), V = F[2], M = G.unit(G.add(L, V)), c = new Float32Array(q.c.length); for (let i = 0; i < c.length; i += 3) { const n = [q.n[i], q.n[i + 1], q.n[i + 2]], d = Math.max(0, G.dot(n, L)), u = 0.34 + 0.12 * n[1] + 0.78 * d, h = shine * Math.pow(Math.max(0, G.dot(n, M)), 22); for (let j = 0; j < 3; j++) c[i + j] = Math.min(1, (q.c[i + j] * u + h * (0.4 + 0.6 * q.c[i + j])) * k); }
    return { p: q.p, n: q.n, c, t: q.t, i: q.i };
}

export function furnish(T, x) {
    const { scene, mats, C, sh, ns, put, signs, glowSigns, ends, data } = x, L90 = turned(WORLD, [0, 90, 0]), R90 = turned(WORLD, [0, -90, 0]), S180 = turned(WORLD, [0, 180, 0]);
    const B = boards(sh, data), Q = B.bits, white = [1, 1, 1], navy = tint(C.nv, C.bl, 0.4), deep = dark(C.nv, 0.7), steel = rgb("#9FB4CE"), cream = rgb("#FFF6DF"), warm = light(C.am, 0.42);
    const N = { skill: neon(ns, "Skill games", "#F2B33D", 500, 110, 74), boardg: neon(ns, "Board games", "#7FC4FF", 500, 110, 74), logo: neonLogo(ns, 300) }, E = lights(ns);
    /** Everything for one stop is made at 0 facing +z, then stood in its place. */
    const kit = (s, yaw = s.yaw, y = 0) => {
        const F = turned(WORLD, [0, yaw, 0]), O = [s.x, y, s.z], g = (q) => (q.done ? q.done() : q), me = {
            F, O, put: (k, q, o = [0, 0, 0], F2 = WORLD) => put(k, place(place(g(q), o, F2), O, F)), sign: (q, o = [0, 0, 0], F2 = WORLD) => signs.push(place(place(g(q), o, F2), O, F)), lit: (q, o = [0, 0, 0], F2 = WORLD) => glowSigns.push(place(place(g(q), o, F2), O, F)),
            /** A flat picture facing you, its middle at o. */
            pic(uv, o, w, h, col = white, F2 = WORLD) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], col, { uv }); me.sign(f, o, F2); },
            glow(uv, o, w, h, F2 = WORLD) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], white, { uv }); me.lit(f, o, F2); },
            /** Like put, with the lamp's light baked in. */
            lamp(q, shine = 0.4, k = 1) { put("glow", lamplit(place(g(q), O, F), F, shine, k)); },
        }; return me;
    };
    /** Neon words on their own dark panel with a thin rail behind, so they read against any sky. */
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
        K.glow(E.washAm, [0, 52, -12.2], 250, 46); for (const s of [1, -1]) K.put("cloth", tube([[s * 26, 78, -5], [s * 31, 44, -4], [s * 28, 9, 4], [s * 25, 3, 18]], 1.1, (u, v) => mul(C.bl, 0.75 - 0.45 * v), { nu: 5, nv: 8 }));
        // the desk: a slanted top at the machines' own height, two groups of two buttons
        const SIDE = [[15, 0], [15, 79], [24, 84], [56, 71.4], [58, 67.6], [53, 61.5], [46, 9], [46, 0]], BODY = [[17, 0], [17, 78], [24.4, 82.4], [54.6, 70.4], [56, 67.4], [51, 61.5], [44.4, 10], [40, 8], [40, 0]], d = flat(), sh2 = (y) => mul(tint(C.nv, C.bl, 0.2 + 0.4 * clamp(y / 80, 0, 1)), 0.4 + 0.6 * smooth(y / 26));
        d.prism(BODY, -50, 50, sh2); for (const s of [1, -1]) d.prism(SIDE, s * 53 - (s > 0 ? 3 : 0), s * 53 + (s > 0 ? 0 : 3), (y) => mul(tint(C.bl, C.lt, 0.06), 0.35 + 0.65 * smooth(y / 60))); K.put("cloth", d); for (const s of [1, -1]) for (let k = 1; k < 7; k++) { const a = SIDE[k], b = SIDE[k + 1]; K.put("glow", tube([[s * 53, a[1], a[0]], [s * 53, b[1], b[0]]], 0.95, C.am, { nu: 5, nv: 1, caps: false })); }
        const n = [0, 0.9284, 0.3718], back = cross(n, [1, 0, 0]), TOP = [[1, 0, 0], back, n], BTN = frameOf(n, [0, 0, 1]), on = (a, t, up = 0) => [a, 70.75 + 11.4 * t + n[1] * up, 53.7 - 28.5 * t + n[2] * up];   // t: 0 at the front edge, 1 at the back
        K.sign(face(98, 30.6, 0.5, B.desk, white, 1), on(0, 0.5, 0.35), TOP);
        [[-33.5, "left"], [-14.5, "right"], [14.5, "up"], [33.5, "down"]].forEach(([a, k], i) => { const c = i < 2 ? C.am : C.lt; K.put("metal", lathe(on(a, 0.665, 0.4), [[8.9, 0], [8.9, 0.8], [8.9, 0.8], [8.1, 1.7], [8.1, 1.7], [7.2, 1.1]], rgb("#D6E2F0"), { nu: 22, F: BTN })); K.put("gloss", lathe(on(a, 0.665, 0.6), [[6.9, 0], [6.9, 2.4], [6.9, 2.4], [6, 3.5]], (u, v) => mul(c, 0.5 + 0.5 * v), { nu: 22, F: BTN })); K.sign(face(12.3, 12.3, 6.15, Q[k], white, 6), on(a, 0.665, 4.18), TOP); K.glow(i < 2 ? E.am : E.sky, on(a, 0.665, 4.6), 26, 26, TOP); });
        const fr = [[1, 0, 0], [0, 0.9908, 0.1351], [0, -0.1351, 0.9908]]; K.sign(face(92, 47, 3, Q.desk, (a, b) => mul(white, 0.42 + 0.5 * smooth((b + 24) / 40)), 2), [0, 35.6, 48.1], fr); K.put("cloth", slab(112, 44, 1.6, 6, mul(C.nv, 0.6), 0.6, 3), [0, 0, 32], UP);
    }
    // its picture, and the slats that turn when it changes
    const lbC = document.createElement("canvas"); lbC.width = BW; lbC.height = BH; const lbG = lbC.getContext("2d"), lbT = new T.CanvasTexture(lbC); lbT.colorSpace = T.SRGBColorSpace; lbT.anisotropy = 8; const lbM = new T.MeshBasicMaterial({ map: lbT, toneMapped: false }), lbF = flat(); lbF.quad([-150.2, 87.9, LB.z - 1.6], [150.2, 87.9, LB.z - 1.6], [150.2, 258.1, LB.z - 1.6], [-150.2, 258.1, LB.z - 1.6], [1, 1, 1]); const lbGeo = geo(T, lbF.done()), lbX = new T.Mesh(lbGeo, lbM); lbX.frustumCulled = false; scene.add(lbX); ends.push(() => { lbGeo.dispose(); lbM.dispose(); lbT.dispose(); });
    let lbK = 1; const flip = makeFlip(x.board), paintLb = () => { flip.draw(lbG, lbK); lbT.needsUpdate = true; }; paintBoard(lbG, x.board); lbT.needsUpdate = true;

    /* ---------- My work and My path: lit displays on steel stands ---------- */
    const stand = (s, uv) => {
        const K = kit(s), c = rgb(s.c), W = 134, H = 107, o = [0, 106.5, 0];
        K.put("gloss", sweep(W, H, 8, [[0, -6], [0, 1], [0, 1], [-1.6, 3], [-1.6, 3], [-5, 3], [-5, 3], [-7.3, 0]], (a, b, z, k) => (k < 3 ? mul(navy, 0.5 + 0.5 * smooth((b + 53) / 40)) : k < 7 ? tint(C.nv, C.bl, 0.55) : tint(C.nv, C.bl, 0.15)), { n: 7 }), o); K.put("glow", edge(W, H, 8, 0.4, -1.4, 1, c, 7), o); K.put("cloth", slab(W - 2, H - 2, 1, 7, deep, 0.4, 2), [0, 106.5, -6.4], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]);
        K.pic(uv, [0, 106.5, 0.4], 120, 93); K.glow(E.sheen, [0, 106.5, 1.2], 120, 93);
        // a tray, two posts and heavy round feet
        K.put("cloth", slab(100, 11, 2.2, 3, (a, b, z) => mul(tint(C.nv, C.bl, 0.7), z > 2 ? 1.2 : 0.55), 0.6, 3), [0, 47, 3.2], UP); K.put("glow", tube([[-47, 47.6, 9], [47, 47.6, 9]], 0.55, c, { nu: 5, nv: 1 }));
        for (const q of [1, -1]) { K.put("metal", tube([[q * 44, 2, -4], [q * 44, 55, -4]], 2.1, (u, v) => mul(steel, 0.45 + 0.55 * smooth(v * 2) * (1 - 0.5 * smooth(v * 4 - 3))), { nu: 10, nv: 4 })); K.put("gloss", lathe([q * 44, 0, -3], [[13, 0], [13, 1.6], [13, 1.6], [11, 3.2], [11, 3.2], [3.6, 3.8], [3.6, 3.8], [3.2, 6.4], [2, 6.6]], (u, v) => mul(navy, 0.55 + 0.6 * v), { nu: 24 })); K.put("metal", lathe([q * 44, 44.5, -4], [[3, 0], [3, 2.8]], steel, { nu: 10 })); }
        return K;
    };
    stand(stop("list"), B.list);

    /* ---------- where the words glow ---------- */
    words(kit({ x: -X + 12, z: -134 }, 90), N.skill, [0, 234, 0], 200, 44); words(kit({ x: X - 12, z: -134 }, -90), N.boardg, [0, 234, 0], 200, 44); kit({ x: 0, z: Z - 6 }, 180).glow(N.logo, [0, 224, 0], 84, 84);
    return { lbX, solid: [], paintLb() { flip.now(); lbK = 1; paintLb(); }, flipLb() { flip.now(); lbK = x.calm ? 1 : 0; paintLb(); }, get busy() { return lbK < 1; }, tick(dt) { if (lbK < 1) { lbK = Math.min(1, lbK + dt / 0.85); paintLb(); } } };
}

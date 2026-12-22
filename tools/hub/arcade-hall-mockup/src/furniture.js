/* The furniture: the leaderboard and its desk, My work and My path, the Store, the stats case, the podium, the class-game gate, and
   the glowing words. furnish(T, x) -> { G0 (the gate's middle), lbX (the leaderboard's picture mesh), flipLb() (repaint it, turning its
   slats), tick(dt), busy, ME }. x: { scene, mats, C, sh (big picture sheet), ns (neon sheet), put(kind, shape), signs: [], glowSigns: [],
   board, data, calm, ends: [] }. Everything still goes into put / signs / glowSigns, so it costs no extra draws.
   Shading is baked into the colors: undersides, corners and anything near the floor are darker. Glass, bulbs' glow and lamp light are
   pieces of the neon sheet, added to what is behind them. */
import * as G from "@repo/shape3d.js";
import { geo } from "@repo/kid3d.js";
import { makeThing } from "@repo/pets3d.js";
import { flat, bake } from "./kit.js";
import { stop } from "./stations.js";
import { paintBoard, makeFlip, BW, BH } from "./board.js";
import { boards, neon, neonLogo, lights, locks, SHELF } from "./signs.js";
import { X, Z } from "./size.js";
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
    const N = { skill: neon(ns, "Skill games", "#F2B33D", 500, 110, 74), boardg: neon(ns, "Board games", "#7FC4FF", 500, 110, 74), me: neon(ns, "Make it yours", "#A98BFF", 500, 110, 70), cls: neon(ns, "Class game", "#7FC4FF", 440, 110, 66), logo: neonLogo(ns, 300) }, E = lights(ns);
    /** Everything for one stop is made at 0 facing +z, then stood in its place. */
    const kit = (s, yaw = s.yaw, y = 0) => {
        const F = turned(WORLD, [0, yaw, 0]), O = [s.x, y, s.z], g = (q) => (q.done ? q.done() : q), me = {
            F, O, put: (k, q, o = [0, 0, 0], F2 = WORLD) => put(k, place(place(g(q), o, F2), O, F)), sign: (q, o = [0, 0, 0], F2 = WORLD) => signs.push(place(place(g(q), o, F2), O, F)), lit: (q, o = [0, 0, 0], F2 = WORLD) => glowSigns.push(place(place(g(q), o, F2), O, F)),
            /** A flat picture facing you, its middle at o. */
            pic(uv, o, w, h, col = white, F2 = WORLD) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], col, { uv }); me.sign(f, o, F2); },
            glow(uv, o, w, h, F2 = WORLD) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], white, { uv }); me.lit(f, o, F2); },
            /** A thing from the Store, baked in, with fewer triangles than the big one on the hub. */
            thing(id, o, k = 1, yaw2 = 0, lamp = 0) { const was = G.detail(0.6), th = makeThing(T, mats, id); G.detail(was); th.tick(0.6); bake(th, G.at(O, F, ...o), turned(F, [0, yaw2, 0]), k, (kind, q) => (lamp ? put("glow", lamplit(q, F, kind === "metal" ? 0.6 : 0.2, lamp)) : put({ skin: "felt", gem: "gloss" }[kind] || kind, q))); th.dispose(); },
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
    { const K = stand(stop("work"), B.work); // paper, a pencil cup and a pencil: things that need doing
        [[-20, 0, 9], [-19, 0.5, -5]].forEach(([a, y, r], i) => { K.put("cloth", slab(13, 8, 0.5, 0.4, i ? rgb("#F4F7FC") : rgb("#C6D6EC"), 0.1, 1), [a, 49.3 + y, 3.2], turned(UP, [0, 0, r])); }); K.put("gloss", lathe([24, 49.2, 3], [[3, 0], [3.4, 6.6], [3.4, 6.6], [2.8, 6.6], [2.6, 1]], (u, v) => mul(rgb("#7FC4FF"), v > 0.7 ? 0.3 : 0.8), { nu: 14 })); [[C.am, -16, 1], [rgb("#46D08A"), 14, -0.8], [rgb("#FF6B5E"), 4, 0.3]].forEach(([c, a, q]) => K.put("gloss", lathe([24 + q, 50, 3], [[0.7, 0], [0.7, 11], [0.7, 11], [0, 13]], (u, v) => (v > 0.7 ? rgb("#F3DDB8") : c), { nu: 6, F: turned(WORLD, [6, 0, a]) }))); K.put("gloss", lathe([-3, 50, 5], [[0.7, 0], [0.7, 10], [0.7, 10], [0, 12]], (u, v) => (v > 0.7 ? rgb("#F3DDB8") : C.am), { nu: 6, F: turned(WORLD, [0, 0, 84]) })); }
    { const K = stand(stop("path"), B.path); // three steps, a flag on the one you are on
        [-24, 0, 24].forEach((a, i) => { K.lamp(lathe([a, 49.2, 3.4], [[6 - i * 0.3, 0], [6 - i * 0.3, 1.5 + i * 1.5], [6 - i * 0.3, 1.5 + i * 1.5], [5 - i * 0.3, 2.3 + i * 1.5], [5 - i * 0.3, 2.3 + i * 1.5], [0, 2.3 + i * 1.5]], (u, v) => mul(i ? rgb("#3FBF80") : C.am, 0.8 + 0.2 * v), { nu: 18 }), 0.25); }); K.put("metal", tube([[-24, 51, 3.4], [-24, 64, 3.4]], 0.45, cream, { nu: 5, nv: 1 })); K.lamp(plate([-20.6, 61, 3.4], WORLD, [[-3.2, -2.6], [3.4, 0], [-3.2, 2.6]], 0.7, C.am, { bevel: 0.15 })); }

    /* ---------- shelves that light what stands on them ---------- */
    /** One bay per thing: a lamp's light on the back wall, a pool of light and a soft shadow on the shelf. */
    const bay = (K, xs, w, y0, y1, zb, zf) => xs.forEach((a) => { K.pic(Q.cone, [a, (y0 + y1) / 2, zb], w, y1 - y0); K.sign(face(w, zf - zb, 0.02, Q.pool, white, 1), [a, y0 + 0.06, (zb + zf) / 2], UP); });
    const shelfAt = (K, w, y, zb, zf, c) => { const f = flat(); block(f, -w / 2, y - 2.6, zb, w / 2, y, zf, tint(C.bl, C.lt, 0.16)); K.put("cloth", f); K.put("glow", tube([[-w / 2 + 0.6, y - 3, zf - 0.6], [w / 2 - 0.6, y - 3, zf - 0.6]], 0.6, c, { nu: 5, nv: 1 })); };
    /** The inside of the top, with the lamp strip that does the lighting. */
    const roof = (K, w, y, zb, zf) => { const f = flat(); f.quad([-w, y, zb], [w, y, zb], [w, y, zf], [-w, y, zf], [mul(C.bl, 0.95), mul(C.bl, 0.95), mul(C.bl, 0.35), mul(C.bl, 0.35)], { uv: Q.white, out: [0, -1, 0] }); K.sign(f); K.put("glow", tube([[-w + 1, y - 0.6, zb + 3], [w - 1, y - 0.6, zb + 3]], 0.7, cream, { nu: 5, nv: 1 })); };
    const card = (K, uv, a, y, z, w = 19) => K.pic(uv, [a, y, z], w, (w * 43) / 154);

    /* ---------- the Store ---------- */
    {
        const s = stop("store"), K = kit(s), f = flat(), side = (a, y, z) => mul(tint(C.nv, C.bl, 0.75), (0.45 + 0.55 * smooth(y / 30)) * (0.75 + 0.25 * smooth((z + 36) / 40)));
        block(f, -72, 0, -38, 72, 152, -34, mul(C.nv, 0.8)); for (const q of [1, -1]) block(f, q * 70 - 2.4, 0, -36, q * 70 + 2.4, 152, -3, side); block(f, -72, 138, -36, 72, 141, 30, mul(C.nv, 0.7));
        // the counter: a kick space, a body, and a glass front with a lit case inside
        block(f, -66, 0, 2, 66, 6, 27, mul(C.nv, 0.35)); block(f, -70, 6, 1, 70, 10.4, 31, side); block(f, -70, 38.6, 1, 70, 42, 31, mul(tint(C.nv, C.bl, 0.75), 0.85)); for (const q of [1, -1]) block(f, q * 67 - 3, 10.4, 1, q * 67 + 3, 38.6, 31, side); block(f, -64, 10.4, 1, 64, 38.6, 4, mul(C.nv, 0.7)); K.put("cloth", f);
        K.put("gloss", slab(148, 38, 3.4, 4, (a, b, z) => (z > 3 ? tint(C.bl, C.lt, 0.3) : mul(tint(C.bl, C.lt, 0.2), z < 1 ? 0.5 : 0.9)), 0.9, 4), [0, 42.2, 16], UP); K.put("glow", tube([[-69.5, 41.4, 32.4], [69.5, 41.4, 32.4]], 0.8, C.am, { nu: 5, nv: 1 }));
        bay(K, [-48, -16, 16, 48], 32, 10.6, 38.4, 4.3, 30.6); K.glow(E.glass, [0, 24.5, 31.2], 128, 28); K.put("metal", tube([[-64, 11, 31.4], [64, 11, 31.4]], 0.7, steel, { nu: 5, nv: 1 })); for (const a of [-32, 0, 32]) K.put("metal", tube([[a, 11, 31.4], [a, 38.4, 31.4]], 0.45, steel, { nu: 5, nv: 1 }));
        // in the counter: titles on little stands, a trophy and a crown
        [[-48, "title0"], [48, "title1"]].forEach(([a, k]) => { const R = turned(WORLD, [-14, 0, 0]); K.put("cloth", slab(27, 9, 1.2, 1.4, mul(C.nv, 1.2), 0.4, 2), [a, 22, 14], R); K.sign(face(25, 7.4, 0.8, Q[k], white, 2), [a, 22.3, 15.3], R); K.put("metal", tube([[a, 11, 12], [a, 20, 14]], 1, steel, { nu: 6, nv: 1 })); K.put("metal", lathe([a, 10.7, 13], [[7, 0], [6.4, 1], [0, 1.2]], steel, { nu: 16 })); });
        K.thing("ex-trophy", [-16, 17.6, 15], 0.94, 0, 1); K.thing("ex-crown", [16, 11.8, 15], 0.74, 20, 1);
        // the shelves behind: auras in glass balls, then the pets, each with a name card
        const X4 = [-51, -17, 17, 51], ys = [50, 78, 105.6]; ys.forEach((y, i) => { shelfAt(K, 135, y, -34, -9, C.am); bay(K, X4, 34, y, i < 2 ? ys[i + 1] - 2.7 : 137.8, -33.7, -9.1); }); for (const q of [1, -1]) { const w = flat(); w.quad([q * 67.5, 44, -9], [q * 67.5, 44, -34], [q * 67.5, 138, -34], [q * 67.5, 138, -9], [mul(C.bl, 0.7), mul(C.bl, 0.5), mul(C.bl, 0.7), mul(C.bl, 1)], { uv: Q.white, out: [-q, 0, 0] }); K.sign(w); } roof(K, 67.5, 137.8, -34, 27);
        SHELF.auras.forEach(([c, t], i) => { const a = X4[i], k = rgb(c); K.put("gloss", lathe([a, 50, -20], [[7, 0], [6.4, 2], [6.4, 2], [4.4, 3.4], [4, 3.6]], (u, v) => mul(navy, 0.5 + 0.6 * v), { nu: 18 })); K.put("glow", ell([a, 61.6, -20], [4.6, 4.9, 4.6], (u, v) => light(k, 0.04 + 0.42 * v * v), { nu: 14, nv: 10 })); K.glow([E.sky, E.gr, E.fire, E.pur][i], [a, 61.6, -20], 30, 30); K.glow(E.ball, [a, 62, -20], 19.6, 19.6); });
        SHELF.low.forEach(([id], i) => K.thing(id, [X4[i], 78, -20], 0.93)); SHELF.high.forEach(([id], i) => K.thing(id, [X4[i], 105.6, -20], 0.93)); B.tags.forEach((uv, i) => { const y = ys[Math.floor(i / 4)]; card(K, uv, X4[i % 4], y - 2.5, -8.7, 20); });
        // two posts, the sign, and a striped awning. The awning is painted so it never shades the shelves.
        for (const q of [1, -1]) K.put("metal", tube([[q * 69, 45, 29.6], [q * 69, 139, 29.6]], 1.5, (u, v) => mul(steel, 0.6 + 0.4 * v), { nu: 8, nv: 2 })); { const b = flat(); block(b, -72, 120.6, 28, 72, 151, 32.4, (a, y) => mul(navy, 1 - 0.45 * smooth((y - 138) / 12))); K.put("cloth", b); } K.sign(face(132, 16.5, 2.4, B.store, white, 3), [0, 131, 33]); K.put("glow", edge(132, 16.5, 2.4, 0.2, 33, 0.4, cream, 3), [0, 131, 0]);
        const aw = flat(), nS = 11, wS = 152 / nS, yF = 155, U = { uv: Q.white }; for (let i = 0; i < nS; i++) {
            const a = -76 + i * wS, b = a + wS, c = i % 2 ? cream : C.am; for (const [k0, k1] of [[0, 0.5], [0.5, 1]]) { const at = (u, k) => [u, yF + 17 * k * (2 - k) * 0.82, 41 - 45 * k], l0 = mul(c, 0.98 - 0.4 * k0), l1 = mul(c, 0.98 - 0.4 * k1); aw.quad(at(a, k0), at(b, k0), at(b, k1), at(a, k1), [l0, l0, l1, l1], Object.assign({ out: [0, 1, 0.3] }, U)); } aw.quad([a, yF, 41], [b, yF, 41], [b, 169, -4], [a, 169, -4], [mul(c, 0.34), mul(c, 0.34), mul(c, 0.12), mul(c, 0.12)], Object.assign({ out: [0, -1, 0] }, U));
            let p = [a, yF - 2.6]; for (let k = 1; k <= 8; k++) { const t = (k / 8) * Math.PI, q = [a + (wS / 2) * (1 - Math.cos(t)), yF - 2.6 - 4.8 * Math.sin(t)], lo = mul(c, 0.72); aw.quad([...p, 41.05], [...q, 41.05], [q[0], yF, 41.05], [p[0], yF, 41.05], [lo, lo, c, c], Object.assign({ out: [0, 0, 1] }, U)); p = q; }
        }
        for (const q of [1, -1]) aw.quad([q * 76, yF, 41], [q * 76, yF - 4, -4], [q * 76, 169, -4], [q * 76, 165.5, 18.5], [navy, mul(navy, 0.5), mul(navy, 0.7), navy], { uv: Q.white, out: [q, 0, 0] }); K.sign(aw);
        // the till, with what you have on its little screen, and a bell
        const t = flat(), tx = 61; block(t, tx - 9.6, 45.6, 6, tx + 9.6, 49.4, 26, mul(tint(C.nv, C.bl, 0.5), 0.9)); t.prism([[8, 49.4], [8, 57.4], [10.6, 58], [24.4, 50.6], [24.4, 49.4]], tx - 8.6, tx + 8.6, (y) => mul(tint(C.nv, C.bl, 0.8), 0.6 + 0.4 * smooth((y - 49) / 11))); K.put("gloss", t); const tn = G.unit([0, 13.8, 7.4]), TF = [[1, 0, 0], cross(tn, [1, 0, 0]), tn]; K.sign(face(16.2, 12.6, 1.1, Q.till, white, 3), [tx, 54.62, 17.65], TF); K.put("metal", tube([[tx - 5, 47.5, 26.3], [tx + 5, 47.5, 26.3]], 0.5, steel, { nu: 5, nv: 1 }));
        K.put("metal", lathe([18, 45.6, 20], [[6, 0], [6, 0.8], [5, 1.2], [5, 1.6], [4.6, 3.6], [2.6, 5.6], [0.8, 6], [0.8, 7.2], [0, 7.6]], (u, v) => (v < 0.2 ? navy : C.am), { nu: 18 }));
    }

    /* ---------- the trophy case: a cup for every lock cracked, room for the next ones, and the four numbers ---------- */
    {
        const s = stop("stats"), K = kit(s), f = flat(), c = (a, y, z) => mul(tint(C.nv, C.bl, 0.75), (0.42 + 0.58 * smooth(y / 26)) * (0.8 + 0.2 * smooth((z + 22) / 30))), won = locks(data.stats), got = won.got - won.from, X4 = [-49.5, -16.5, 16.5, 49.5];
        block(f, -67, 0, -22, 67, 5, 17, mul(C.nv, 0.35)); block(f, -70, 5, -22, 70, 34, 20, c); for (const q of [1, -1]) block(f, q * 68 - 2, 34, -22, q * 68 + 2, 124, 3, c); block(f, -70, 34, -22, 70, 124, -20, mul(C.nv, 0.7)); block(f, -72, 124, -22, 72, 153, 4, (a, y) => mul(navy, y > 140 ? 1 : 0.7)); K.put("cloth", f);
        // doors on the base, with a raised panel and a round pull
        for (const a of [-34.5, 34.5]) { K.put("cloth", sweep(62, 21, 2, [[0, 0], [0, 1], [0, 1], [-3, 1], [-3, 1], [-4.4, 0.2], [-4.4, 0.2], [null, 0.2]], (u, v, z, k) => mul(tint(C.nv, C.bl, k > 5 ? 0.6 : 0.9), 0.55 + 0.4 * smooth((v + 12) / 20)), { n: 2 }), [a, 18.6, 20]); K.put("metal", ell([a + (a > 0 ? -25 : 25), 18.6, 21.6], [1.6, 1.6, 1.4], C.am, { nu: 10, nv: 7 })); }
        // the slanted front edge with the four numbers
        const e = flat(); e.prism([[-2, 34], [-2, 47], [3.4, 47], [20, 36], [20, 34]], -70, 70, (y) => mul(tint(C.nv, C.bl, 0.7), 0.7 + 0.3 * smooth((y - 34) / 12))); K.put("cloth", e); const nn = G.unit([0, 16.6, 11]), NF = [[1, 0, 0], cross(nn, [1, 0, 0]), nn]; K.sign(face(134, 17.2, 1.2, B.nums, white, 2), [0, 41.75, 11.9], NF); for (const [y, z] of [[47.2, 3.4], [35.8, 20.2]]) K.put("glow", tube([[-69, y, z], [69, y, z]], 0.6, C.am, { nu: 5, nv: 1 }));
        // two lit floors: your numbers as things you can see, then the cups
        bay(K, X4, 33, 47, 81.4, -19.7, 2.6); bay(K, X4, 33, 84, 123.6, -19.7, 2.6); shelfAt(K, 132, 84, -20, 2.4, C.am);
        for (const q of [1, -1]) { const w = flat(); w.quad([q * 65.9, 47, 3], [q * 65.9, 47, -20], [q * 65.9, 124, -20], [q * 65.9, 124, 3], [mul(C.bl, 0.7), mul(C.bl, 0.5), mul(C.bl, 0.7), mul(C.bl, 1)], { uv: Q.white, out: [-q, 0, 0] }); K.sign(w); } roof(K, 66, 123.8, -20, 3.4);
        const base = (a, y, r) => K.put("gloss", lathe([a, y, -9], [[r, 0], [r, 1.4], [r, 1.4], [r - 0.8, 2.2], [r - 0.8, 2.2], [0, 2.2]], (u, v) => mul(tint(C.nv, C.bl, 0.7), 0.6 + 0.6 * v), { nu: 24 })), gold = rgb("#FFC24A");
        X4.forEach((a) => base(a, 47, 11)); {   // an open lock
            const g = rgb("#4FDC96"), a = X4[0]; K.lamp(place(slab(15, 12, 6.6, 2.6, g, 1.4, 4), [a, 55.6, -12.3])); K.lamp(tube([[a + 4.6, 61, -9], [a + 4.6, 67, -9], [a + 4.4, 71, -9], [a, 74, -9], [a - 4.4, 71.4, -9], [a - 4.8, 67.6, -9]], 1.35, rgb("#E4EDF8"), { nu: 8, nv: 14 })); K.put("cloth", ell([a, 56.6, -5.6], [1.7, 1.7, 0.4], C.nv, { nu: 10, nv: 6 })); K.put("cloth", slab(1.7, 4, 0.5, 0.3, C.nv, 0.1, 1), [a, 54.4, -5.8]); }
        K.lamp(plate([X4[1], 61.6, -9], turned(WORLD, [-4, 0, 0]), Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 5.3 : 11.6; return [-r * Math.sin(a), r * Math.cos(a)]; }), 6, gold, { bevel: 0.42 }), 0.5, 1.1);
        [[-5, 0, 5], [5.2, 1, 3], [0.2, 4.6, 2]].forEach(([dx, dz, n], q) => { for (let i = 0; i < n; i++) { const a = X4[2] + dx + 0.5 * Math.sin(i * 2.4 + q), y = 49.2 + i * 1.95; K.lamp(lathe([a, y, -10 + dz * 1.1], [[4.7, 0], [4.7, 1.3], [4.7, 1.3], [4.1, 1.8], [4.1, 1.8], [0, 1.8]], (u, v) => mul(gold, 0.72 + 0.28 * v), { nu: 16 })); } }); K.lamp(lathe([X4[2] + 0.4, 63.2, -8], [[0, -1], [4.9, -1], [5.4, -0.6], [5.4, 0.6], [4.9, 1], [0, 1]], (u, v) => mul(gold, 0.85), { nu: 22, F: OUT })); K.sign(face(9.2, 9.2, 4.6, Q.coin, white, 5), [X4[2] + 0.4, 63.2, -6.9]);
        {   // a game pad
            const a = X4[3], g = rgb("#A98BFF"), R = turned(WORLD, [-16, 0, 0]), at = (u, v, z) => G.at([a, 60.4, -9], R, u, v, z); K.lamp(ell(at(0, 0, 0), [9.6, 5.4, 3], g, { nu: 20, nv: 12, F: R, e: 0.7 })); for (const q of [1, -1]) K.lamp(ell(at(q * 7.4, -3.4, 0), [4, 6.4, 3], g, { nu: 14, nv: 10, F: turned(R, [0, 0, q * 22]) })); K.put("cloth", slab(6, 1.9, 0.8, 0.4, C.nv, 0.2, 1), at(-5.2, 0.8, 2.6), R); K.put("cloth", slab(1.9, 6, 0.8, 0.4, C.nv, 0.2, 1), at(-5.2, 0.8, 2.6), R); [[5.2, 3, C.am], [5.2, -1.4, rgb("#46D08A")], [3, 0.8, rgb("#7FC4FF")], [7.4, 0.8, rgb("#FF6B5E")]].forEach(([u, v, k]) => K.lamp(ell(at(u, v, 2.8), [1.15, 1.15, 0.9], k, { nu: 8, nv: 6, F: R }))); K.put("metal", tube([[a, 49, -9], [a, 56, -9]], 1.2, steel, { nu: 6, nv: 1 })); }
        X4.forEach((a, i) => { K.put("gloss", slab(21, 14, 6.4, 1.6, (u, v, z) => mul(tint(C.nv, C.bl, 0.75), z > 6 ? 1.25 : 0.5 + 0.08 * z), 0.6, 3), [a, 84, -9], UP); card(K, B.cups[i], a, 87, -1.8, 18.6); if (i < got) K.thing("ex-trophy", [a, 97.9, -9], 1.02, 0, 1.12); else K.glow(E.ghost, [a, 104.2, -9], 19, 19); });
        // the glass, its frame, the heading and a top molding
        K.glow(E.glass, [0, 85.5, 3.6], 132, 77); for (const a of [-66.4, 0, 66.4]) K.put("metal", tube([[a, 47.4, 3.4], [a, 123.6, 3.4]], a ? 0.9 : 0.5, steel, { nu: 6, nv: 1 })); K.put("metal", tube([[3, 93, 4.6], [3, 103, 4.6]], 0.9, C.am, { nu: 8, nv: 2 }));
        K.pic(B.stats, [0, 138.6, 4.5], 138, 25.2); for (const y of [125.2, 152]) K.put("glow", tube([[-71.4, y, 4.6], [71.4, y, 4.6]], 0.8, C.am, { nu: 5, nv: 1 })); K.put("gloss", slab(150, 30, 3.4, 2, (a, b, z) => mul(navy, z > 3 ? 1.1 : 0.7), 1, 2), [0, 153, -8], UP);
    }

    /* ---------- the podium: three steps, footlights, and a dressing-room arch behind ---------- */
    const ME = stop("me"); {
        const K = kit(ME), c = rgb(ME.c), tier = (u, v, p) => { const r = Math.hypot(p[0], p[2]), a = (Math.atan2(p[0], p[2]) / TAU) * 16; return mul(tint(C.nv, C.bl, 0.62), (p[1] > 13 ? 0.55 + 0.55 * smooth(r / 30) : p[1] < 0.5 ? 0.35 : 0.85) * (p[1] > 13 && r > 1 && Math.abs(a - Math.round(a)) < 0.27 && Math.round(a) % 2 ? 1.18 : 1)); };
        K.put("gloss", lathe([0, 0, 0], [[46, 0], [46, 3.6], [46, 3.6], [45, 4.6], [45, 4.6], [40.6, 4.6], [40.6, 4.6], [40.6, 8], [40.6, 8], [39.6, 9], [39.6, 9], [35.4, 9], [35.4, 9], [35.4, 12.4], [35.4, 12.4], [34.4, 13.4], [34.4, 13.4], [24, 13.4], [12, 13.4], [0, 13.4]], tier, { nu: 48 })); K.put("glow", ring([0, 3, 0], WORLD, 46.3, 0.8, c, { nu: 5, nv: 48 })); K.put("glow", ring([0, 11.6, 0], WORLD, 35.7, 0.7, C.am, { nu: 5, nv: 40 }));
        // a star to stand on
        K.put("metal", plate([0, 13.35, 0], UP, Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 + Math.PI, r = i % 2 ? 11.4 : 28; return [-r * Math.sin(a), r * Math.cos(a)]; }), 0.5, (u, v, p) => mul(C.am, 0.5 + 0.5 * smooth(Math.hypot(p[0], p[2]) / 17)), { bevel: 0.08 }));
        for (let i = 0; i < 20; i++) { const a = (TAU * (i + 0.5)) / 20, q = [42.9 * Math.sin(a), 4.6, 42.9 * Math.cos(a)]; K.put("glow", bulb(q, 1.6, i % 2 ? cream : light(c, 0.35), WORLD)); K.glow(i % 2 ? E.cr : E.pur, [q[0], 5.6, q[2]], 13, 13); }
        // the arch: a curtain, a frame of bulbs, two feet
        const W = 92, H = 140, r = [5, 45, 45, 5], z = -38, o = [0, 74, z]; K.put("gloss", sweep(W, H, r, [[0, -4], [0, 2], [0, 2], [-1.6, 4], [-1.6, 4], [-8, 4], [-8, 4], [-9.6, -2]], (a, b, q, k) => (k < 3 ? mul(navy, 0.6) : k < 7 ? tint(C.nv, C.bl, 0.7) : tint(C.nv, c, 0.25)), { n: 8 }), o); K.put("glow", edge(W, H, r, 0.4, 0, 0.9, c, 8), o);
        along(W, H, r, -4.8, 13.4, 12).forEach(([a, b], i) => { K.put("glow", bulb([a, 74 + b, z + 4], 2.3, i % 2 ? warm : cream)); K.glow(i % 2 ? E.am : E.cr, [a, 74 + b, z + 6], 17, 17); });
        const w2 = W / 2 - 9, h2 = H / 2 - 9; K.put("felt", surf(56, 7, (u, v) => { const a = (u - 0.5) * 2 * w2, y = 74 - h2 + v * (h2 * 2), e = 45 - 9, over = Math.max(0, y - (74 + h2 - e)), half = over > 0 ? Math.sqrt(Math.max(0, e * e - over * over)) + (w2 - e) : w2; return [(a / w2) * half, y, z - 2 + 1.5 * Math.cos(u * TAU * 11) * (1 - 0.4 * v)]; }, (u, v) => mul(tint(rgb("#4B34A0"), rgb("#7C5FE0"), 0.5 + 0.5 * Math.cos(u * TAU * 11)), (0.3 + 0.75 * smooth(v * 1.5)) * (1 - 0.35 * smooth(v * 3 - 2)) * (0.62 + 0.38 * Math.sin(Math.PI * u))), { round: false, flip: false }));
        { const b = flat(); for (const q of [1, -1]) block(b, q * 40 - 9, 0, z - 12, q * 40 + 9, 5, z + 10, mul(navy, 0.7)); block(b, -44, 4, z - 6, 44, 140 - 45, z - 4, mul(C.nv, 0.6)); K.put("cloth", b); K.put("cloth", sweep(W - 4, H - 4, [4, 43, 43, 4], [[0, 0], [null, 0]], mul(C.nv, 0.5), { n: 6 }), [0, 74, z - 4.2], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]); }
        // its name on two rods above
        for (const q of [1, -1]) K.put("metal", tube([[q * 34, 134, z], [q * 34, 176, z]], 1, steel, { nu: 6, nv: 1 })); words(K, N.me, [0, 184, z + 4], 132, 29);
    }

    /* ---------- the class-game gate ---------- */
    const gs = stop("class"), G0 = [gs.x, 82, gs.z]; {
        const K = kit(gs), near = (p) => Math.exp(-(p[0] * p[0] + (p[2] - 16) * (p[2] - 16)) / 1500), step = (u, v, p) => tint(mul(tint(C.nv, C.bl, 0.5), p[1] < 0.5 ? 0.35 : p[1] > 11.5 ? 1 : 0.85), C.lt, 0.34 * near(p) * (p[1] / 12));
        K.put("gloss", lathe([0, 0, 0], [[76, 0], [76, 3], [76, 3], [75, 4], [75, 4], [67, 4], [67, 4], [67, 7], [67, 7], [66, 8], [66, 8], [58, 8], [58, 8], [58, 11], [58, 11], [57, 12], [57, 12], [40, 12], [20, 12], [0, 12]], step, { nu: 48 })); K.put("glow", ring([0, 2.4, 0], WORLD, 76.3, 0.8, C.am, { nu: 5, nv: 52 })); K.put("glow", ring([0, 6.6, 0], WORLD, 67.3, 0.7, C.lt, { nu: 5, nv: 48 })); K.put("glow", ring([0, 10.6, 0], WORLD, 58.3, 0.7, C.lt, { nu: 5, nv: 44 }));
        // the ring: a deep steel collar whose inside catches the light, twelve blocks round it, two glowing lines
        const o = [0, 82, 0]; K.put("gloss", lathe(o, [[54, -10], [70, -10], [70, -10], [70, 5], [70, 5], [67, 9], [67, 9], [59, 9], [59, 9], [54.4, 3], [54.4, 3], [54.4, -9]], (u, v) => { const k = Math.round(v * 11); return k > 8 ? mul(C.lt, k > 10 ? 0.95 : 0.6) : k > 6 ? tint(C.bl, C.lt, 0.12) : mul(tint(C.nv, C.bl, 0.65), k > 3 ? 1 : 0.6); }, { nu: 60, F: OUT })); K.put("glow", ring([0, 82, 6.6], OUT, 56.6, 1.1, C.am, { nu: 5, nv: 56 })); K.put("glow", ring([0, 82, 4], OUT, 70.6, 0.8, C.lt, { nu: 5, nv: 56 }));
        for (let i = 0; i < 12; i++) { const a = i * 30, R = turned(WORLD, [0, 0, -a]), q = G.at(o, R, 0, 64.6, 8.4); K.put("metal", slab(i % 3 ? 9 : 13, 11, i % 3 ? 2.4 : 3.6, 1.6, i % 3 ? tint(C.bl, C.lt, 0.45) : steel, 1, 2), q, R); K.put("glow", bulb(G.at(o, R, 0, 64.6, i % 3 ? 10.6 : 11.8), 2.4, i % 3 ? cream : C.am)); K.glow(i % 3 ? E.cr : E.am, G.at(o, R, 0, 64.6, 13), 18, 18); }
        // two strong feet, and power cables to the wall
        for (const q of [1, -1]) { const p = [[36, 11.6], [73, 11.6], [73, 19], [70, 40], [66.5, 46], [60, 45], [52, 33], [44, 24]]; K.put("gloss", plate([0, 0, -1], WORLD, q > 0 ? p : p.map(([a, b]) => [-a, b]).reverse(), 15, (u, v, w) => mul(tint(C.nv, C.bl, 0.85), 0.45 + 0.55 * smooth((w[1] - 10) / 26)), { bevel: 0.1, ctr: [q * 60, 24] })); K.put("glow", tube([[q * 71.4, 20, 6.9], [q * 68.6, 39.6, 6.9]], 0.7, C.am, { nu: 5, nv: 1 })); for (const k of [0, 1]) K.put("cloth", tube([[q * (50 + k * 6), 122 - k * 12, -9], [q * (62 + k * 5), 112 - k * 12, -26], [q * (66 + k * 5), 60, -33], [q * (66 + k * 5), 4, -34]], 2, (u, v) => mul(k ? C.bl : navy, 0.9 - 0.5 * v), { nu: 6, nv: 12 })); }
        for (const q of [1, -1]) K.put("metal", tube([[q * 28, 146, -3], [q * 28, 190, -3]], 1, steel, { nu: 6, nv: 1 })); words(K, N.cls, [0, 202, 0], 116, 29);
    }
    // is a game open? a small sign by the steps
    { const K = kit({ x: gs.x + 60, z: gs.z + 50 }, 6), R = turned(WORLD, [-12, 0, 0]); K.put("gloss", lathe([0, 0, 0], [[9, 0], [9, 1.4], [9, 1.4], [2.4, 3]], (u, v) => mul(navy, 0.6 + 0.6 * v), { nu: 20 })); K.put("metal", tube([[0, 1, 0], [0, 40, 0]], 1.3, (u, v) => mul(steel, 0.5 + 0.5 * v), { nu: 8, nv: 2 })); K.put("gloss", slab(40, 21, 2.4, 3, (a, b, z) => (z > 2 ? tint(C.nv, C.bl, 0.8) : mul(navy, 0.6)), 0.7, 3), [0, 46, 0], R); K.sign(face(37, 18, 2, Q.open, white, 3), G.at([0, 46, 0], R, 0, 0, 2.5), R); K.put("glow", place(edge(40, 21, 3, 0.2, 1.4, 0.6, data.classOpen ? rgb("#46D08A") : mul(C.lt, 0.5), 3), [0, 46, 0], R)); }

    /* ---------- where the words glow ---------- */
    words(kit({ x: -X + 12, z: -134 }, 90), N.skill, [0, 234, 0], 200, 44); words(kit({ x: X - 12, z: -134 }, -90), N.boardg, [0, 234, 0], 200, 44); kit({ x: 0, z: Z - 6 }, 180).glow(N.logo, [0, 224, 0], 84, 84);
    return { G0, lbX, ME, flipLb() { flip.now(); lbK = x.calm ? 1 : 0; paintLb(); }, get busy() { return lbK < 1; }, tick(dt) { if (lbK < 1) { lbK = Math.min(1, lbK + dt / 0.85); paintLb(); } } };
}

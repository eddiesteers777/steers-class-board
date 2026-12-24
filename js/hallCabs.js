/* The Arcade Hall's machine itself and the little sculpture on top. cabinet(s, art, solid, out) -> { quad (the screen's 4 corners: bottom left,
   bottom right, top right, top left), top, F, o, mid }. topper(id, color) -> the sculpture, made at 0. SLOT: where tickets come out, on a
   cabinet standing at 0 facing +z. s.wide: how wide a machine is when it isn't 64 (the one for two players: two sticks, two sets of buttons).
   Everything goes into solid(kind, shape) and out.sign(shape), so a machine costs no draws of its own. All the soft shading is baked: into
   the colors here for the solid parts, and into the paint (js/hallArt.js) for the painted ones. */
import * as G from "./shape3d.js?v=2";
import { controls, DECK } from "./hallArt.js?v=10";
const { rgb, tint, light, dark, ell, tube, lathe, ring, place, turned, WORLD, mul, unit, add, sub, cross, D2R, TAU, smooth, clamp, mixN } = G;
export const SLOT = { y: 33, z: 25.4, w: 15 };

/* ---------- building blocks ---------- */
/** Flat pieces with crisp edges. face(corners, color or one per corner, uv): corners go round the left-hand way seen from the front. */
function bag() {
    const P = [], N = [], C = [], U = [], I = [];
    const me = {
        face(v, col, uv) {
            const k = P.length / 3, n = unit(v.length > 3 ? cross(sub(v[2], v[0]), sub(v[3], v[1])) : cross(sub(v[1], v[0]), sub(v[2], v[0]))), many = Array.isArray(col[0]), at = uv && !Array.isArray(uv) ? [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]] : uv;
            v.forEach((q, j) => { P.push(q[0], q[1], q[2]); N.push(n[0], n[1], n[2]); const c = many ? col[j] : col; C.push(c[0], c[1], c[2]); U.push(...(at ? at[j] : [0, 0])); }); for (let j = 2; j < v.length; j++) I.push(k, k + j - 1, k + j); return me;
        },
        /** Rings of points joined up, the outside one first: a frame, a bezel, a bevel. cols: one for each ring, or (point, ring) -> color. */
        loft(loops, cols) {
            const f = typeof cols === "function" ? cols : (p, j) => cols[j], L = loops[0].length;
            for (let j = 0; j + 1 < loops.length; j++) {
                const A = loops[j], B = loops[j + 1], at = P.length / 3; for (let k = 0; k < L; k++) { const q = (k + 1) % L; me.face([A[k], A[q], B[q], B[k]], [f(A[k], j), f(A[q], j), f(B[q], j + 1), f(B[k], j + 1)]); }
                if (L > 8) { const was = N.slice(at * 3), nk = (k) => { const i = ((k + L) % L) * 12; return [was[i], was[i + 1], was[i + 2]]; }; for (let k = 0; k < L; k++) { const a = unit(add(nk(k - 1), nk(k))), b = unit(add(nk(k), nk(k + 1))); [a, b, b, a].forEach((n, i) => { for (let d = 0; d < 3; d++) N[(at + k * 4 + i) * 3 + d] = n[d]; }); } }   // round corners shade round
            }
            return me;
        },
        done: () => ({ p: new Float32Array(P), n: new Float32Array(N), c: new Float32Array(C), t: new Float32Array(U), i: new Uint32Array(I) }),
    };
    return me;
}
/** A box with round corners as points, going round the left-hand way from the bottom left. n: pieces a corner. */
function box(x0, y0, x1, y1, r = 0, n = 0) { const out = []; [[x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90]].forEach(([x, y, a]) => { for (let k = 0; k <= n; k++) { const q = (a + (n ? (90 * k) / n : 45)) * D2R; out.push([x + r * Math.cos(q), y + r * Math.sin(q)]); } }); return out; }
/** Corners [z, y, softness, pieces] -> one outline with rounded corners. */
const bend = (pts) => pts.flatMap(([z, y, r = 0, n = 3], k) => { if (!r) return [[z, y]]; const to = (q) => { const d = Math.hypot(q[0] - z, q[1] - y); return [z + ((q[0] - z) * r) / d, y + ((q[1] - y) * r) / d]; }, a = to(pts[k - 1]), b = to(pts[k + 1]), out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * z + t * t * b[0], u * u * a[1] + 2 * u * t * y + t * t * b[1]]); } return out; });

/* ---------- the shape every machine shares, seen from the side: [z, y], z toward the player ---------- */
const EDGE = bend([[-32, 2.4], [-32, 142, 9, 4], [17.8, 142, 5, 4], [13.4, 117, 3, 2], [0.6, 113.4, 7, 3], [13, 78.4, 10, 4], [35.6, 71.4, 4.4, 4], [31, 59, 7, 2], [25.4, 2.4]]);
/** Where a line of points (going down or up) crosses a height. */
const cut = (list, y) => { for (let k = 1; k < list.length; k++) { const a = list[k - 1], b = list[k], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (y >= lo && y <= hi && hi > lo) return mixN(a[0], b[0], (y - a[1]) / (b[1] - a[1])); } return list[list.length - 1][0]; };
const topAt = EDGE.findIndex((p) => p[1] === 142), BACK = EDGE.slice(0, topAt + 1), FRONT = EDGE.slice(topAt + 1), ROWS = [...new Set([2.4, 13, ...EDGE.map((p) => p[1])].map((y) => Math.round(y * 100) / 100))].sort((a, b) => a - b).filter((y, k, all) => !k || y - all[k - 1] > 0.6 || y === 142);
const nose = (y) => 21 + ((y - 8) * 6) / 52, deckY = (z) => DECK.y1 + ((DECK.z1 - z) * (DECK.y0 - DECK.y1)) / (DECK.z1 - DECK.z0);
// four slanted faces to build on: x across, then up the face, then out toward the player
const onFront = ([x, y], n) => [x, y - 0.1146 * n, nose(y) + 0.9934 * n], onGlass = ([x, s], n) => [x, 95.2 + s * 0.9462 + n * 0.3236, -1.3 - s * 0.3236 + n * 0.9462], onSign = ([x, s], n) => [x, 119.4 + s * 0.986 - n * 0.166, 12.7 + s * 0.166 + n * 0.986], onDeck = ([x, z], n) => [x, deckY(z) + n * 0.969, z + n * 0.247];
const DECKF = [[1, 0, 0], [0, 0.969, 0.247], [0, -0.247, 0.969]], FRONTF = [[1, 0, 0], [0, -0.1146, 0.9934], [0, -0.9934, -0.1146]];   // turned parts stand up along these

/* ---------- a cabinet, standing at 0 facing +z: 142 tall (a student is 97) ---------- */
/** put(kind, shape) for solid parts, sign(flat) for painted parts. Returns the screen's corners. */
export function cabinet(s, art, solid, out) {
    const h = (s.wide || 64) / 2, T = 3.2, hi = h - T, c = rgb(s.c), navy = rgb("#0D1F4A"), ink = rgb("#081230"), black = rgb("#04070F"), steel = rgb("#C9D8EA"), hot = light(c, 0.55), F = turned(WORLD, [0, s.yaw, 0]), o = [s.x, 0, s.z], bags = {}, on = (k) => bags[k] || (bags[k] = bag()), put = (k, g) => solid(k, place(g, o, F)), paint = bag(), full = [1, 1, 1];
    const shell = tint(ink, navy, 0.5), lift = (m, l, n) => l.map((p) => m(p, n)), glowOn = (y) => Math.exp(-(((y - 96) / 19) ** 2));   // how much of the screen's light lands at this height

    /* the two side panels: the painted face, the lit edge, and the inside cheeks beside the screen and the deck */
    for (const q of [1, -1]) {
        const x = q * h, uv = (z, y) => { const u = (z + 32) / 67.6; return [mixN(art.side.u0, art.side.u1, q > 0 ? 1 - u : u), mixN(art.side.v0, art.side.v1, (y - 2.4) / 139.6)]; }, flipFor = (v) => (q > 0 ? v : v.slice().reverse());
        const shade = (y) => { const v = 0.62 + 0.3 * clamp(y / 110, 0, 1); return [v, v, v]; }, warm = (y) => { const b = shade(y)[0] * (y < 14 ? 0.75 : 1); return [b * (0.8 + 1.7 * c[0]), b * (0.8 + 1.7 * c[1]), b * (0.8 + 1.7 * c[2])]; };
        const line = ROWS.map((y) => { const a = cut(BACK, y), b = cut(FRONT, y); return [a, a + 3.6, b - 3.6, b].map((z, k) => ({ v: [x, y, z], c: k === 0 || k === 3 || y > 141 ? warm(y) : shade(y), t: uv(z, y) })); });
        for (let j = 0; j + 1 < line.length; j++) for (let k = 0; k < 3; k++) { const A = line[j], B = line[j + 1], m = flipFor([A[k + 1], A[k], B[k], B[k + 1]]); paint.face(m.map((e) => e.v), m.map((e) => e.c), m.map((e) => e.t)); }
        // the lit edge: dark rubber, then the light, brightest along its middle
        const L = EDGE.length, out2 = EDGE.map((p, k) => { const a = EDGE[Math.max(0, k - 1)], b = EDGE[Math.min(L - 1, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }), cross2 = [[0, 0, 0.1], [0.75, 0.55, 0.8], [1.6, 0.8, 2], [2.45, 0.55, 0.8], [T, 0, 0.1]];
        const tone = (k, p) => { const f = k === 2 ? hot : k === 1 || k === 3 ? mul(c, 0.85) : tint(ink, c, 0.16); return mul(f, p[1] < 12 ? 0.8 : 1); };
        for (let j = 0; j + 1 < L; j++) for (let k = 0; k < 4; k++) { const P = (i, m) => [q * (h - cross2[m][0]), EDGE[i][1] + out2[i][1] * cross2[m][1], EDGE[i][0] + out2[i][0] * cross2[m][1]]; on("glow").face(flipFor([P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k)]), flipFor([tone(k, EDGE[j]), tone(k + 1, EDGE[j]), tone(k + 1, EDGE[j + 1]), tone(k, EDGE[j + 1])])); }
        const cheek = (z, y, deep) => { const base = tint(navy, c, 0.34), k = y > 117 ? 0.55 : y > 111 ? 0.42 : y > 66 ? 0.7 + 0.5 * glowOn(y) : 0.34 * clamp(y / 40, 0.5, 1); return mul(tint(base, c, y > 68 && y < 116 ? 0.42 * glowOn(y) : 0), k * (deep ? 0.6 : 1)); };
        FRONT.forEach((p, k) => { const b = FRONT[k + 1]; if (!b) return; const A = [q * hi, p[1], p[0]], B = [q * hi, b[1], b[0]], far = (y) => (y > 110 ? 17 : y > 81 ? 9 : y > 64 ? 24 : 8), m = [A, [q * hi, p[1], p[0] - far(p[1])], [q * hi, b[1], b[0] - far(b[1])], B], cs = [cheek(...p, 0), cheek(...p, 1), cheek(...b, 1), cheek(...b, 0)]; on("cloth").face(flipFor(m), flipFor(cs)); });
        on("cloth").face(flipFor([[q * h, 2.4, 25.4], [q * hi, 2.4, 25.4], [q * hi, 2.4, -32], [q * h, 2.4, -32]]).reverse(), black);
        for (const z of [20, -27]) put("metal", lathe([q * (h - 1.6), 0, z], [[2.1, 0], [2.2, 0.8], [1, 1.2], [1, 2.6]], (u, v) => (v < 0.5 ? mul(ink, 0.6) : dark(steel, 0.4)), { nu: 9 }));   // feet under both side panels
        for (let k = 0; k < 6; k++) { const y = 104 + k * 3.6, z0 = -26.5, z1 = -15, X = x + q * 0.1; paint.face(flipFor([[X, y, z1], [X, y, z0], [X, y + 1.7, z0], [X, y + 1.7, z1]]), [0, 0, 0]); on("cloth").face(flipFor([[X + q * 0.8, y + 0.7, z1], [X + q * 0.8, y + 0.7, z0], [X, y + 1.9, z0], [X, y + 1.9, z1]]), tint(navy, c, 0.5)); }   // cooling slots near the back
    }

    /* between them: the back, the top, a dark base set well in */
    const skin = (line, cols, k = "cloth") => { for (let j = 0; j + 1 < line.length; j++) { const [z0, y0] = line[j], [z1, y1] = line[j + 1]; on(k).face([[-hi, y0, z0], [hi, y0, z0], [hi, y1, z1], [-hi, y1, z1]], [cols[j], cols[j], cols[j + 1], cols[j + 1]]); } };
    skin([[14.6, 138.6], [14.2, 140.1], [-22, 140.4], [-28, 138.6], [-30.6, 133], [-30.6, 5]], [ink, shell, shell, shell, shell, black].map((k, i) => (i < 5 ? tint(k, c, 0.08) : k)));
    on("cloth").loft([box(-hi + 0.5, -20, hi - 0.5, 29).map(([x, z]) => [x, 0, -z]), box(-hi + 0.5, -20, hi - 0.5, 29).map(([x, z]) => [x, 8.4, -z])], [black, mul(ink, 0.4)]);
    on("cloth").face([[-hi, 7.6, 21], [-hi, 7.6, -30], [hi, 7.6, -30], [hi, 7.6, 21]], black);

    /* the sign: a deep frame round a lit picture, with a lamp strip under its lip */
    const SR = [[0.2, 0, 0.8], [0.7, 0.5, 0], [2.1, 1.9, 0], [2.5, 2.3, -1.7]];
    on("gloss").loft([[...SR[0], -2.4], [...SR[1], 0], [...SR[2], 0]].map(([dx, ds, , n], i) => lift(onSign, box(-hi + (i ? dx : 0), i ? ds : -0.1, hi - (i ? dx : 0), 19.7 - (i ? ds : 0), i === 2 ? 1.8 : 0.2, 2), n)), [mul(tint(ink, c, 0.12), 0.7), tint(ink, c, 0.3), tint(ink, c, 0.16)]);
    on("glow").loft([lift(onSign, box(-hi + 2.1, 1.9, hi - 2.1, 17.8, 1.8, 2), 0), lift(onSign, box(-hi + 2.9, 2.7, hi - 2.9, 17, 1.4, 2), -1.8)], [mul(c, 0.3), light(c, 0.25)]);
    paint.face([[-hi + 2.6, 2.4], [hi - 2.6, 2.4], [hi - 2.6, 17.3], [-hi + 2.6, 17.3]].map((p) => onSign(p, -1.7)), full, art.top);
    on("glow").face([[-hi + 3, 118.75, 10], [hi - 3, 118.75, 10], [hi - 3, 119.15, 11.6], [-hi + 3, 119.15, 11.6]], hot);
    // speaker holes on the slope under the sign, darkest up against the screen
    const glassTop = onGlass([0, 19.9], 4.5), slope = (x0, x1, u0, u1) => paint.face([[x0, glassTop[1], glassTop[2]], [x1, glassTop[1], glassTop[2]], [x1, 119.9, 12.75], [x0, 119.9, 12.75]], [0.5, 0.5, 1.25, 1.25].map((k) => mul(tint(full, c, 0.62), k)), { ...art.holes, u0, u1 }), { u0: su, u1: sv } = art.holes;
    if (!s.wide) slope(-hi, hi, su, sv); else { const m = (su + sv) / 2, a = 14.4, b = hi - a * 3; slope(-hi, -hi + b, su, su); slope(-hi + b, a, su, sv); slope(a, a * 3, su, m); slope(a * 3, hi, su, su); }   // a wide one has three speakers from the same picture of two, and its plain edge at both ends

    /* the bezel: a flat face, a small raised lip, then a deep wall down to the glass that picks up the picture's light */
    const w = s.wide ? hi - 4.2 : 24.6, H = 17.6, wall = (p, j) => [mul(ink, 0.55), tint(ink, c, 0.09), tint(ink, c, 0.34), tint(ink, c, 0.12), tint(ink, c, 0.62)][j];
    on("gloss").loft([lift(onGlass, box(-hi, -22.3, hi, 19.9, 0, 3), 4.5), lift(onGlass, box(-w - 2.5, -18.9, w + 2.5, 19.2, 4, 3), 4.5), lift(onGlass, box(-w - 2, -18.5, w + 2, 18.8, 3.6, 3), 5), lift(onGlass, box(-w - 1.5, -18.1, w + 1.5, 18.4, 3.2, 3), 4.4), lift(onGlass, box(-w + 0.35, -H + 0.35, w - 0.35, H - 0.3, 2, 3), 0.25)], wall);
    paint.face([[-hi + 2.6, -22.1], [hi - 2.6, -22.1], [hi - 2.6, -19.1], [-hi + 2.6, -19.1]].map((p) => onGlass(p, 4.62)), full, art.strip);

    /* the control deck: painted top, a rolled front edge, and its own shadow underneath */
    paint.face([[-hi, DECK.z1], [hi, DECK.z1], [hi, DECK.z0], [-hi, DECK.z0]].map((p) => onDeck(p, 0)), full, art.deck);
    const mid = onDeck([0, DECK.z1], -2.9), R = 2.9; put("gloss", G.surf(3, 8, (u, v) => { const a = (75.7 - v * 182) * D2R; return [[-hi, -hi + 4, hi - 4, hi][Math.round(u * 3)], mid[1] + R * Math.sin(a), mid[2] + R * Math.cos(a)]; }, (u, v) => mul(tint(tint(ink, c, 0.5), c, 0.35 * (1 - v)), (1.05 - 0.95 * smooth(v * 1.15)) * (u === 0 || u === 1 ? 0.45 : 1)), { round: false, flip: true }));
    skin([[nose(60), 60], [mid[2] - 0.9, mid[1] - 2.6]], [mul(ink, 0.16), mul(ink, 0.3)]);

    // a stick: a ring, a dust washer, a shaft and a ball. Buttons: a collar, a plunger and a lit, dished top.
    const L = controls(s), cap = (x, z, r, m, col, y) => { const a = art.caps[m], n = 12, v = [], t = []; for (let k = 0; k < n; k++) { const q = (TAU * k) / n, X = Math.cos(q), Y = Math.sin(q); v.push(onDeck([x + r * X, z - r * Y], y)); t.push([mixN(a.u0, a.u1, 0.5 + X / 2), mixN(a.v0, a.v1, 0.5 + Y / 2)]); } paint.face(v, col, t); };
    L.sticks.forEach(({ x, z, c: k }) => { const b = onDeck([x, z], 0), kc = rgb(k); put("gloss", lathe(b, [[4.9, 0], [4.7, 0.5], [3.9, 0.7], [3.7, 0.35], [2.2, 1.5], [1.5, 1.8], [0, 1.9]], (u, v) => (v < 0.3 ? tint(ink, kc, 0.3) : v < 0.55 ? black : mul(ink, 0.8)), { nu: 16, F: DECKF })); put("metal", lathe(b, [[1.5, 1.7], [1.05, 2.6], [0.85, 8]], steel, { nu: 8, F: DECKF })); put("gloss", ell(onDeck([x, z], 9.4), [3, 3, 3], (u, v) => mul(kc, 0.62 + 0.42 * v), { nu: 14, nv: 9, F: DECKF })); });
    const button = (x, z, r, m, col, n) => { const b = onDeck([x, z], 0), k = rgb(col); put("gloss", lathe(b, [[3.3 * r, 0], [3.2 * r, 0.8], [2.75 * r, 1.05], [2.45 * r, 0.6], [2.4 * r, 1.7], [2.05 * r, 2]], (u, v) => (v < 0.5 ? mul(ink, 0.5) : v < 0.7 ? mul(k, 0.16) : mul(k, 0.7)), { nu: n, F: DECKF })); cap(x, z, 2.12 * r, m, mul(k, 1.06), 1.82); };
    L.buttons.forEach((b) => button(b.x, b.z, b.r, b.m, b.c, b.r > 1.25 ? 18 : 12)); L.starts.forEach((b) => button(b.x, b.z, 0.62, b.m, b.c, 10));

    /* the front: a coin door, the ticket slot, cooling slots and a kick plate */
    const board = (x0, x1, at) => paint.face([[x0, 8], [x1, 8], [x1, 60], [x0, 60]].map((p) => onFront(p, 0)), full, at); if (!s.wide) board(-hi, hi, art.front); else { board(-hi, 0, art.front); board(0, hi, { ...art.front, u0: art.front.u1, u1: art.front.u0 }); }   // a wide one: its left half, and the same turned over
    const rim = (x0, y0, x1, y1, t, b, k, col) => on(k).loft([lift(onFront, box(x0, y0, x1, y1), 0), lift(onFront, box(x0 + b * 0.4, y0 + b * 0.4, x1 - b * 0.4, y1 - b * 0.4), t), lift(onFront, box(x0 + b * 1.6, y0 + b * 1.6, x1 - b * 1.6, y1 - b * 1.6), t), lift(onFront, box(x0 + b * 2, y0 + b * 2, x1 - b * 2, y1 - b * 2), t - 1)], [mul(col, 0.35), col, col, mul(col, 0.3)]);
    const slab = (x0, y0, x1, y1, t, b, k, lo, up) => { const a = box(x0 + b, y0 + b, x1 - b, y1 - b); on(k).loft([lift(onFront, box(x0, y0, x1, y1), 0), lift(onFront, a, t)], [mul(lo, 0.5), up]); on(k).face(lift(onFront, a, t), [lo, lo, up, up]); };
    const stud = (x, y, n, r = 0.75) => { const m = onFront([x, y], n + 0.42); for (let k = 0; k < 6; k++) { const a = (TAU * k) / 6, b = (TAU * (k + 1)) / 6; on("metal").face([onFront([x + r * Math.cos(a), y + r * Math.sin(a)], n), onFront([x + r * Math.cos(b), y + r * Math.sin(b)], n), m], steel); } };
    rim(-15, 39.6, 15, 58, 1.5, 0.95, "metal", dark(steel, 0.5)); slab(-13, 41.6, 13, 56, 0.75, 0.4, "gloss", mul(tint(ink, c, 0.1), 0.7), tint(ink, c, 0.16)); for (const [x, y] of [[-14, 40.6], [14, 40.6], [-14, 57], [14, 57]]) stud(x, y, 1.5, 0.6);
    for (const [x, k] of [[-4.6, art.free], [4.6, art.play]]) { rim(x - 4.3, 44, x + 4.3, 54.8, 1.9, 0.5, "metal", dark(steel, 0.8)); paint.face([[x - 3.4, 44.9], [x + 3.4, 44.9], [x + 3.4, 53.9], [x - 3.4, 53.9]].map((p) => onFront(p, 1.1)), full, k); }
    for (const y of [44, 51.6]) put("metal", lathe(onFront([-14.7, y], 1.5), [[0, 0], [0.95, 0], [0.95, 3.4], [0, 3.4]], dark(steel, 0.7), { nu: 8, F: turned(WORLD, [6.6, 0, 0]) }));   // hinges
    put("metal", lathe(onFront([11, 48.4], 0.7), [[1.5, 0], [1.4, 0.8], [0.95, 1.05], [0, 0.95]], steel, { nu: 12, F: FRONTF })); on("cloth").face([[10.8, 47.7], [11.2, 47.7], [11.2, 49.1], [10.8, 49.1]].map((p) => onFront(p, 1.8)), black);   // the lock and its keyhole
    // the ticket slot. Tickets leave at SLOT, just in front of this mouth.
    const sy = SLOT.y + 0.17, half = SLOT.w / 2 + 0.7; slab(-10.8, 29.2, 10.8, 38.4, 0.9, 0.5, "metal", dark(steel, 0.3), dark(steel, 0.6)); on("cloth").face([[-half, sy - 0.5], [half, sy - 0.5], [half, sy + 1.5], [-half, sy + 1.5]].map((p) => onFront(p, 1)), [0, 0, 0]);
    const lip = (y0, y1, n, k) => on("metal").face([[-half - 0.5, y0], [half + 0.5, y0], [half + 0.2, y1], [-half - 0.2, y1]].map((p, j) => onFront(p, j < 2 ? 0.9 : n)), [dark(k, 0.45), dark(k, 0.45), k, k]); lip(sy - 1.7, sy - 0.45, 1.45, steel); on("metal").face([[-half - 0.2, sy - 0.45, 1.45], [half + 0.2, sy - 0.45, 1.45], [half, sy - 0.4, 0.95], [-half, sy - 0.4, 0.95]].map(([x, y, n]) => onFront([x, y], n)), steel);
    paint.face([[-6.6, 35.3], [6.6, 35.3], [6.6, 37.7], [-6.6, 37.7]].map((p) => onFront(p, 1)), full, art.tick); for (const x of [-9.3, 9.3]) stud(x, 36.5, 0.9, 0.6);
    for (let k = 0; k < 4; k++) { const y = 19 + k * 2.3; on("cloth").face([[-14, y], [14, y], [14, y + 1.5], [-14, y + 1.5]].map((p) => onFront(p, 0.08)), [0, 0, 0]).face([onFront([-14.4, y + 0.35], 1.1), onFront([14.4, y + 0.35], 1.1), onFront([14.4, y + 1.7], 0.1), onFront([-14.4, y + 1.7], 0.1)], [tint(ink, c, 0.26), tint(ink, c, 0.26), tint(ink, c, 0.08), tint(ink, c, 0.08)]); }
    slab(-hi + 0.4, 8.2, hi - 0.4, 15.6, 0.7, 0.5, "metal", dark(steel, 0.12), dark(steel, 0.4)); for (const x of s.wide ? [-1, -0.34, 0.34, 1] : [-1, 1]) stud(x * (hi - 3), 13.6, 0.7);

    /* a stand for the sculpture on top */
    put("gloss", lathe([0, 140, -8], [[14.4, 0], [14.2, 0.9], [12.6, 1.4], [11.6, 1.4], [11.2, 0.9], [0, 0.9]], (u, v) => (v > 0.75 ? tint(ink, c, 0.5) : tint(ink, c, 0.2)), { nu: 20 })); put("glow", lathe([0, 140, -8], [[13, 1.5], [12.2, 1.55]], hot, { nu: 20 }));

    Object.keys(bags).forEach((k) => put(k, bags[k].done())); out.sign(place(paint.done(), o, F));
    const at = (v) => G.at(o, F, v[0], v[1], v[2]); return { quad: [[-w, -H], [w, -H], [w, H], [-w, H]].map((p) => at(onGlass(p, 0))), top: at([0, 0, -8]), F, o, mid: at(onGlass([0, 0], 2)) };
}

/* ---------- the little sculpture turning on top of each cabinet, made at 0 ---------- */
export function topper(id, col) {
    const c = rgb(col), out = [], add = (g) => out.push(g), b = bag(), white = rgb("#F8F6F0"), amber = rgb("#F2B33D"), sky = rgb("#7FC4FF"), leaf = rgb("#46D08A"), ink = rgb("#0B1838");
    /** A block with cut edges: half sizes, bevel, color. */
    const chunk = (x, y, z, a, d, e, v, k) => {
        const at = (p, q, r) => [x + p, y + q, z + r], A = a - v, D = d - v, E = e - v, up = light(k, 0.12), lo = dark(k, 0.72);
        for (const s of [1, -1]) { b.face([at(-s * A, -D, s * e), at(s * A, -D, s * e), at(s * A, D, s * e), at(-s * A, D, s * e)], [lo, lo, k, k]).face([at(s * a, -D, s * E), at(s * a, -D, -s * E), at(s * a, D, -s * E), at(s * a, D, s * E)], [lo, lo, k, k]).face([at(-A, s * d, s * E), at(A, s * d, s * E), at(A, s * d, -s * E), at(-A, s * d, -s * E)], s > 0 ? up : lo); }
        for (const s of [1, -1]) for (const q of [1, -1]) {
            const f = (v2, k2) => b.face(s * q > 0 ? v2 : v2.slice().reverse(), k2); f([at(s * A, -D, q * e), at(s * a, -D, q * E), at(s * a, D, q * E), at(s * A, D, q * e)], up); f([at(-A, s * D, q * e), at(A, s * D, q * e), at(A, s * d, q * E), at(-A, s * d, q * E)], s > 0 ? light(k, 0.35) : lo); f([at(s * a, q * D, E), at(s * a, q * D, -E), at(s * A, q * d, -E), at(s * A, q * d, E)], q > 0 ? light(k, 0.35) : lo);
            for (const r of [1, -1]) { const t = [at(s * a, q * D, r * E), at(s * A, q * d, r * E), at(s * A, q * D, r * e)]; b.face(s * q * r > 0 ? t : t.reverse(), q > 0 ? light(k, 0.3) : lo); }
        }
    };
    /** Any outline (going round the left-hand way) cut from thick board: a bright face on both sides, a cut edge, a darker rim. tris: how the face is filled. */
    const board = (pts, tris, th, v, face, rim, y0 = 0) => {
        const n = pts.length, inner = pts.map((p, k) => { const a = pts[(k + n - 1) % n], d = pts[(k + 1) % n], u = unit([p[0] - a[0], p[1] - a[1], 0]), w = unit([d[0] - p[0], d[1] - p[1], 0]), m = unit([-(u[1] + w[1]), u[0] + w[0], 0]), t = v / Math.max(0.35, m[0] * -u[1] + m[1] * u[0]); return [p[0] + m[0] * t, p[1] + m[1] * t]; }), z = th / 2, P = ([x, y], q) => [x, y + y0, q];
        for (const s of [1, -1]) { const go = (v2, k) => b.face(s > 0 ? v2 : v2.slice().reverse(), k); tris.forEach((t) => go(t.map((k) => P(inner[k], s * z)), t.map((k) => tint(dark(face, 0.82), light(face, 0.3), clamp((inner[k][1] + 14) / 30, 0, 1))))); for (let k = 0; k < n; k++) { const q = (k + 1) % n; go([P(pts[k], s * (z - v)), P(pts[q], s * (z - v)), P(inner[q], s * z), P(inner[k], s * z)], light(face, 0.45)); } }
        for (let k = 0; k < n; k++) { const q = (k + 1) % n; b.face([P(pts[k], -(z - v)), P(pts[q], -(z - v)), P(pts[q], z - v), P(pts[k], z - v)], rim); }
    };
    const pole = (x, y0, y1, z = 0) => { add(lathe([x, y0, z], [[0.85, 0], [0.75, y1 - y0], [0, y1 - y0 + 0.2]], white, { nu: 8 })); add(ell([x, y1 + 0.9, z], [1.4, 1.4, 1.4], amber, { nu: 8, nv: 6 })); };
    const pennant = (x, y, k, z = 0, w = 13, h = 9) => { const f = (s) => G.surf(7, 2, (u, v) => [x + 0.6 + w * u, y - h * 0.42 * u + (0.5 - v) * -h * (1 - u * 0.86) - h * 0.5 + h * 0.42 * u * 0.4, z + s * 0.35 + 1.5 * Math.sin(u * 5.4) * u], (u) => mul(k, 0.86 + 0.2 * Math.cos(u * 5.4)), { round: false, flip: s < 0 }); add(f(1)); add(f(-1)); };
    // block numbers made of bars: [middle across, middle up, half as wide, half as tall]
    const NUM = { 1: [[0.25, 0, 0.8, 4.1], [-1.1, 2.5, 1.1, 0.75], [0.25, -3.4, 2, 0.7]], 2: [[0, 3.5, 2.25, 0.65], [1.6, 1.75, 0.65, 1.2], [0, 0, 2.25, 0.65], [-1.6, -1.75, 0.65, 1.2], [0, -3.5, 2.25, 0.65]], 4: [[-1.6, 2, 0.65, 2.1], [1.45, 0, 0.75, 4.1], [-0.4, -0.2, 1.8, 0.65]] };
    const digit = (n, x, y, z, k, col2, all) => { for (let t = 0; t < (all ? 4 : 2); t++) { const F = turned(WORLD, [0, all ? t * 90 : t * 180, 0]); for (const [X, Y, w, h] of NUM[n]) b.face([[X - w, Y - h], [X + w, Y - h], [X + w, Y + h], [X - w, Y + h]].map(([p, q]) => G.at([x, y, 0], F, p * k, q * k, z)), col2); } };
    if (id === "golf") {
        add(lathe([0, 0, 0], [[0, -1], [6.5, -0.7], [12.6, 1.4], [14.8, 3.4], [14.4, 4.6], [9, 5.3], [0, 5.6]], (u, v) => (v < 0.45 ? tint(ink, c, 0.12 + v * 0.5) : v < 0.6 ? dark(c, 0.55) : Math.round(u * 24) % 4 < 2 ? c : light(c, 0.16)), { nu: 24 })); add(lathe([6, 5.3, -1], [[2.7, 0], [2.5, 0.25], [0, 0.2]], (u, v) => (v < 0.4 ? white : ink), { nu: 12 }));
        pole(6, 5.2, 31, -1); pennant(6, 31, amber, -1, 14, 10.5); add(lathe([-6, 5, 3.4], [[0.7, 0], [0.75, 2.6], [2.3, 4.4]], amber, { nu: 10 }));
        add(ell([-6, 15, 3.4], [6.3, 6.3, 6.3], (u, v) => mul(white, Math.round(u * 26) % 2 || Math.round(v * 18) % 2 ? 1 : 0.42), { nu: 26, nv: 18 }));   // dimples, in the shading
    } else if (id === "bridge") {
        add(lathe([0, 0, 0], [[0, -1], [10.4, -1], [10.6, 0.6], [8.6, 2.2], [3.4, 3.2], [1.7, 6], [1.25, 16], [1.5, 24.5], [0, 25]], (u, v) => (v < 0.45 ? dark(c, 0.5 + v) : white), { nu: 18 })); add(tube([[-16, 23, 0], [0, 24.2, 0], [16, 23, 0]], (t) => [1.25 - 0.4 * Math.abs(t - 0.5), 1.7 - 0.9 * Math.abs(t - 0.5)], c, { nu: 8, nv: 8, caps: true })); add(ell([0, 26, 0], [2.5, 2.5, 2.5], amber, { nu: 12, nv: 8 }));
        for (const s of [1, -1]) { for (const q of [1, -1]) add(tube([[s * 16, 22.6, 0], [s * 16 + q * 5.8, 8.6, 0]], 0.32, white, { nu: 4, nv: 1, caps: false })); add(lathe([s * 16, 6, 0], [[0, 0], [3.4, 0.4], [6.2, 2.4], [6.6, 3], [6, 3], [0, 2.2]], (u, v) => (v > 0.7 ? dark(c, 0.45) : c), { nu: 16 })); }
        chunk(-16, 12, 0, 3.7, 3.7, 3.7, 0.8, amber); for (const [x, y] of [[13.2, 10.6], [18.8, 10.6], [16, 15.4]]) chunk(x, y, 0, 2.4, 2.4, 2.4, 0.5, white);   // one big weight level with three small ones
    } else if (id === "blitz") {
        const P = [[4, 17], [-10.5, -2], [-2.6, -2], [-5.6, -17], [10.5, 3.4], [2.6, 3.4]], big = P.map(([x, y]) => [x, y]); board(big.slice(), [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]], 7, 1.5, c, dark(rgb("#D9780F"), 0.8), 17);
        add(ring([0, 16.4, 0], turned(WORLD, [16, 0, 22]), 15.6, 0.75, light(c, 0.55), { nu: 6, nv: 36 })); for (const a of [70, 250]) { const q = a * D2R, R = turned(WORLD, [16, 0, 22]); add(ell(G.at([0, 16.4, 0], R, 15.6 * Math.sin(q), 0, 15.6 * Math.cos(q)), [2, 2, 2], white, { nu: 10, nv: 7 })); }   // sparks racing round it
    } else if (id === "drop") {
        const r = 3.75, q = (x, y, z, k) => chunk(x * 7.8, y * 7.8 + 3.2, z * 7.8, r, r, r, 0.85, k); q(-1, 0, 0, sky); q(-1, 1, 0, leaf); q(0, 0, -1, amber); q(1, 0, 1, sky); q(1, 0, 0, leaf); q(-1, 0, 1, amber); q(1, 1, 0, amber); q(1, 0, -1, sky); q(-1, 0, -1, leaf); q(0, 2.3, 0, c); q(0, 3.3, 0, c); q(1, 3.3, 0, c);   // the falling piece is headed for the gap in the middle
    } else if (id === "merge") {
        chunk(-7.4, 6, 0, 6.8, 6.8, 6.8, 1.2, sky); chunk(7.4, 6, 0, 6.8, 6.8, 6.8, 1.2, sky); chunk(0, 22.4, 0, 8.8, 8.8, 8.8, 1.5, c); digit(2, -7.4, 6, 6.86, 1.1, ink, 1); digit(2, 7.4, 6, 6.86, 1.1, ink, 1); digit(4, 0, 22.4, 8.86, 1.45, ink, 1);
    } else if (id === "grid") {
        chunk(0, 13, 0, 13.6, 13.6, 1.7, 0.8, ink); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = (i - 1) * 8.7, y = 13 + (j - 1) * 8.7, open = (i === 1 && j === 1) || (i === 0 && j === 1) || (i === 1 && j === 0); if (open) { for (const s of [1, -1]) b.face([[x - s * 3.8, y - 3.8, s * 1.8], [x + s * 3.8, y - 3.8, s * 1.8], [x + s * 3.8, y + 3.8, s * 1.8], [x - s * 3.8, y + 3.8, s * 1.8]], tint(ink, c, 0.16)); } else chunk(x, y, 0, 3.9, 3.9, 3.5, 0.8, c); }
        for (const [x, y, k] of [[0, 13, white], [0, 4.3, amber], [-8.7, 13, amber]]) digit(1, x, y, 1.9, 0.8, k); pole(0, 26.4, 41); pennant(0, 41.2, amber, 0, 12, 9);
    } else if (id === "mast") {   // the crow's nest: a round basket on its mast, a yard under it, a flag over it
        const wood = rgb("#C98A4B"), pale = rgb("#FFE3C0"); add(lathe([0, 0, 0], [[0, -1], [4.6, -1], [4.8, 0.8], [2.3, 2.4], [1.9, 14], [1.7, 40], [0, 40.6]], (u, v) => mul(wood, 0.6 + 0.5 * v), { nu: 12 })); add(tube([[-17, 9.6, 0], [0, 10.4, 0], [17, 9.6, 0]], (t) => [1.5 - 0.5 * Math.abs(t - 0.5), 1.5 - 0.5 * Math.abs(t - 0.5)], wood, { nu: 8, nv: 8, caps: true }));
        add(lathe([0, 16.4, 0], [[0, 0], [7.4, 0], [7.8, 0.8], [10.6, 10.4], [10.9, 11.6], [9.7, 11.8], [6.8, 1.6], [0, 1.4]], (u, v) => (v > 0.72 ? mul(wood, 0.45) : Math.round(u * 32) % 4 < 1 ? mul(wood, 0.6) : v > 0.6 ? pale : light(wood, 0.24)), { nu: 32 })); for (const [y, R] of [[19.4, 8.9], [25.2, 10.4]]) add(ring([0, y, 0], WORLD, R, 0.75, c, { nu: 6, nv: 32 }));
        add(ell([0, 41.4, 0], [1.6, 1.6, 1.6], amber, { nu: 8, nv: 6 })); pennant(1, 40.4, c, 0, 15, 11); for (const [x, y] of [[-13.5, 4], [13.5, 2.4]]) chunk(x, y, 0, 4.6, 1.5, 3.4, 0.6, wood);   // planks to jump on
    } else if (id === "glass") {   // a round window standing up, bright from both sides
        const up = turned(WORLD, [90, 0, 0]), y = 20, brass = rgb("#E9B765"), K = [rgb("#FF6B8A"), rgb("#FFC94D"), rgb("#5BE0A5"), rgb("#7FE8FF")], at = (t, d, q) => [d * Math.sin(t + q), y + d * Math.cos(t + q)]; add(lathe([0, 0, 0], [[0, -1], [8.4, -1], [8.6, 0.8], [6.4, 2.2], [3.2, 3.4], [2.6, 5], [0, 5.2]], (u, v) => mul(brass, 0.45 + 0.5 * v), { nu: 18 }));
        add(G.plate([0, 0, 0], WORLD, Array.from({ length: 28 }, (_, i) => at((-i * TAU) / 28, 14.6, 0)), 0.9, rgb("#2F6FD6"), { bevel: 0.1, ctr: [0, y] })); add(ring([0, y, 0], up, 15.4, 1.7, brass, { nu: 8, nv: 40 })); for (let i = 0; i < 8; i++) { const [a, d] = at((i * TAU) / 8 + 0.39, 15.4, 0); add(ell([a, d, 0], [0.9, 0.9, 2.1], dark(brass, 0.5), { nu: 6, nv: 5 })); }
        for (let i = 0; i < 6; i++) { const t = (i * TAU) / 6, leaf = (t2, a, b2, k, col2, th) => { const m = (a + b2) / 2; add(G.plate([0, 0, 0], WORLD, [at(t2, a, 0), at(t2, m, -k), at(t2, b2, 0), at(t2, m, k)], th, mul(col2, 1.2), { bevel: 0.25, ctr: at(t2, m, 0) })); }; leaf(t + TAU / 12, 5, 13.4, 0.19, K[2 + (i % 2)], 2.2); leaf(t, 2.4, 11.6, 0.4, K[i % 2], 3); } add(ell([0, y, 0], [2.3, 2.3, 2.3], light(amber, 0.5), { nu: 10, nv: 7 }));
    } else if (id === "stead") {   // an island in the air with a house on it
        const dirt = rgb("#8A6A4A"), grass = rgb("#6CC05A"), wall = rgb("#F4E7C8"), roof = rgb("#5B82DA"), q = (x, y, z, k) => chunk(x * 4.6, y * 4.6 + 15.4, z * 4.6, 2.24, 2.24, 2.24, 0.4, k); add(lathe([0, 1, 0], [[0, 0], [1.8, 0.6], [4.6, 4], [8.2, 7], [12.6, 10.2], [14.6, 11.4], [14.8, 12.4], [13.8, 13.2], [0, 13.4]], (u, v) => (v > 0.62 ? mul(grass, 0.86 + 0.2 * ((Math.round(u * 20) % 3) / 2)) : mul(dirt, 0.55 + 0.6 * v + 0.12 * (Math.round(u * 20) % 2))), { nu: 20 }));
        for (let y = 0; y < 2; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if ((x || z) && !(x === 0 && z === 1 && y === 0)) q(x, y, z, y === 1 && ((x === 0) !== (z === 0)) ? rgb("#FFE08A") : wall); q(0, 0, 0.55, rgb("#7A4A24")); for (let x = -1.5; x <= 1.5; x++) for (let z = -1.5; z <= 1.5; z++) q(x, 2, z, roof); for (let x = -0.5; x <= 0.5; x++) for (let z = -0.5; z <= 0.5; z++) q(x, 3, z, light(roof, 0.18));
        chunk(10.6, 16.6, 5, 0.9, 2.6, 0.9, 0.2, rgb("#7A4A24")); chunk(10.6, 21, 5, 3, 2.6, 3, 0.6, mul(leaf, 0.9)); for (const [x, y, z, r] of [[-15, 9, 6, 3], [-12, 8, 8, 3.8], [-8.6, 8.6, 9.4, 2.8], [13, 6.4, -7, 3.2], [9.8, 5.8, -9, 3.6]]) add(ell([x, y, z], [r, r * 0.8, r], white, { nu: 10, nv: 6 }));
    } else if (id === "cove") {   // the lighthouse on its rock, a cannon at its foot, and a round 0 in the light
        const red = rgb("#F0573E"), rock = rgb("#8896B0"), wood = rgb("#C98A4B"), glow = mul(rgb("#FFE9A8"), 1.5); add(lathe([0, 0, 0], [[0, -1], [14.6, -1], [15, 1], [12.4, 4.4], [8.6, 6.4], [0, 6.8]], (u, v) => mul(rock, 0.5 + 0.5 * v + 0.16 * (Math.round(u * 14) % 2)), { nu: 14 })); for (const [x, y, z, r] of [[-12, 1.6, 6, 3.6], [11.4, 1.8, 7.4, 3], [9, 2, -9.6, 4], [-8.6, 2, -9, 3.4]]) add(ell([x, y, z], [r, r * 0.8, r], mul(rock, 0.72), { nu: 7, nv: 5 }));
        const R = (y) => 6.4 - (y - 6) * 0.115; for (let i = 0; i < 5; i++) { const y = 6 + i * 3.7; add(lathe([0, 0, 0], [[R(y), y], [R(y + 3.7), y + 3.7]], i % 2 ? white : red, { nu: 20 })); } add(lathe([0, 24.5, 0], [[0, 0], [6.4, 0], [6.7, 0.6], [6.4, 1.3], [0, 1.4]], ink, { nu: 20 })); add(ring([0, 27.4, 0], WORLD, 6, 0.32, amber, { nu: 5, nv: 24 })); for (let i = 0; i < 8; i++) { const q = (i * TAU) / 8, x = 6 * Math.sin(q), z = 6 * Math.cos(q); add(tube([[x, 25.4, z], [x, 27.4, z]], 0.28, amber, { nu: 4, nv: 1, caps: false })); }
        add(lathe([0, 25.8, 0], [[0, 0], [3.7, 0], [3.7, 6], [0, 6]], glow, { nu: 14 })); for (let i = 0; i < 6; i++) { const q = (i * TAU) / 6, x = 3.9 * Math.sin(q), z = 3.9 * Math.cos(q); add(tube([[x, 25.8, z], [x, 32, z]], 0.36, ink, { nu: 4, nv: 1, caps: false })); } add(lathe([0, 31.8, 0], [[5, 0], [4.8, 0.8], [2.6, 3.6], [0.7, 5], [0, 5.2]], (u, v) => mul(rgb("#2F66C4"), 0.8 + 0.5 * v), { nu: 18 })); add(ell([0, 37.8, 0], [1.2, 1.2, 1.2], amber, { nu: 8, nv: 6 }));
        for (const [s, k] of [[1, c], [-1, sky]]) { add(lathe([s * 12.4, 4.6, s * 5.4], [[0, 0], [4.4, 0], [4.6, 1], [4.2, 1.8], [0, 1.8]], (u, v) => mul(wood, 0.6 + 0.5 * v), { nu: 14 })); add(tube([[s * 10.6, 8, s * 4.6], [s * 18.4, 12.2, s * 8]], (t) => [2.2 - 0.3 * t, 2.2 - 0.3 * t], k, { nu: 10, nv: 4, caps: true })); add(ring([s * 18.2, 12.1, s * 7.9], turned(WORLD, [0, s > 0 ? 66 : -114, 62]), 1.9, 0.5, dark(k, 0.6), { nu: 5, nv: 14 })); }
    } else if (id === "duel") {   // two players, one high five. Player one (blue) has a cap, player two a bun and a hair band
        for (const s of [1, -1]) {
            const k = s > 0 ? sky : c, X = s * 10.4, one = s > 0, cream = mul(white, 1.05); add(lathe([X, 0, 0], [[0, -1], [6.6, -1], [7, 1], [6.2, 8], [4.6, 13], [2, 14.6], [0, 14.8]], (u, v) => mul(k, 0.55 + 0.5 * v), { nu: 14, rz: 0.72 })); add(ell([X, 20.4, 0], [6, 6, 5.8], light(k, 0.2), { nu: 14, nv: 9 }));
            for (const f of [1, -1]) { for (const q of [1, -1]) add(ell([X + q * 2.1 - s * 0.7, 20.6, f * 5.3], [0.85, 1.25, 0.7], ink, { nu: 6, nv: 4 })); add(tube([[X - 1.9 - s * 0.7, 18.2, f * 5.5], [X - s * 0.7, 17.4, f * 5.6], [X + 1.9 - s * 0.7, 18.2, f * 5.5]], 0.36, ink, { nu: 4, nv: 4 })); }   // a face on both sides, so there is always one to see as they turn
            if (one) { add(lathe([X, 21.6, 0], [[6.35, 0], [6.4, 1], [5.5, 3.6], [3.1, 5.4], [0, 6]], cream, { nu: 14 })); add(lathe([X, 21.3, 0], [[0, 0], [6.9, 0], [6.9, 0.9], [6.3, 1]], amber, { nu: 14 })); add(ell([X - 5.8, 22, 0], [4.6, 0.75, 4.4], amber, { nu: 12, nv: 5 })); add(ell([X, 27.7, 0], [0.95, 0.7, 0.95], amber, { nu: 6, nv: 4 })); }
            else { add(ell([X, 28, 0], [3.4, 3.2, 3.4], c, { nu: 12, nv: 7 })); add(ring([X, 22.9, 0], WORLD, 5.5, 0.75, cream, { nu: 6, nv: 20 })); for (const f of [1, -1]) add(ell([X + 3, 23.3, f * 4.6], [1.35, 1.35, 1], amber, { nu: 8, nv: 5 })); }
            add(tube([[X - s * 5, 12, 0], [X - s * 8.4, 17, 1.4], [s * 1.3, 25.6, 1.4]], 1.75, k, { nu: 6, nv: 5 })); add(tube([[X + s * 5, 12, 0], [X + s * 8.4, 7.6, 0.6], [X + s * 5.8, 4, 2.2]], 1.6, k, { nu: 6, nv: 5 }));
        }
        const p = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 2.3 : 4.6, a = (i / 16) * TAU; return [-r * Math.sin(a), 31 + r * Math.cos(a)]; }); add(G.plate([0, 0, 0], WORLD, p, 1.8, amber, { bevel: 0.2, ctr: [0, 31] }));   // the clap
    } else {   // Depth Finder: the little yellow sub, on its way down through a ring of water
        const gold = mul(amber, 1.35), deep = mul(rgb("#2F66C4"), 1.25), y = 19; for (const [r, h, k] of [[12.5, 0.6, 0.9], [8, 2.6, 1.5]]) add(ring([0, h, 0], WORLD, r, 0.9, light(c, 0.2 * k), { nu: 6, nv: 32 })); add(lathe([0, 0, 0], [[0, -1], [3.4, -1], [2.2, 3], [1.5, 7], [1.6, 12]], (u, v) => light(c, 0.15 + 0.4 * v), { nu: 10 }));
        add(ell([1, y, 0], [15.5, 8.2, 7.8], (u, v) => (v < 0.24 ? deep : v < 0.3 ? white : gold), { nu: 24, nv: 16 })); add(ell([-7.6, y + 3.4, 0], [7.2, 7.2, 6.8], (u, v) => mul(light(sky, 0.35), 0.85 + 0.5 * v), { nu: 18, nv: 12 })); add(ring([-7.6, y + 1.8, 0], turned(WORLD, [0, 0, 14]), 7.1, 0.95, white, { nu: 6, nv: 26 }));   // the glass and its rim
        add(lathe([5.5, y + 6, 0], [[4.6, 0], [4.2, 4.6], [3, 5.4], [0, 5.5]], gold, { nu: 12, rz: 0.75 })); add(tube([[6.4, y + 11, 0], [6.4, y + 17, 0], [2.6, y + 17, 0]], 0.95, deep, { nu: 7, nv: 10 }));
        for (const s of [1, -1]) { board([[14, y + s * 3], [21.5, y + s * 10.5], [19.5, y + s * 1.5]].sort((a, d) => (s > 0 ? 1 : -1) * (a[0] - d[0])), [[0, 1, 2]], 1.6, 0.4, deep, dark(deep, 0.6)); for (const x of [1.6, 9]) { const F = turned(WORLD, [s * 90, 0, 0]), z = s * (x > 5 ? 6.7 : 7.4); add(lathe([x, y + 1.6, z], [[2.5, -0.6], [2.5, 0.7], [1.7, 0.9], [1.6, 0.4], [0, 0.4]], (u, v) => (v < 0.7 ? deep : light(sky, 0.45)), { nu: 12, F })); } add(tube([[-7, y - 9.6, s * 4], [9, y - 9.6, s * 4]], 0.9, deep, { nu: 6, nv: 2, caps: true })); for (const x of [-4, 6]) add(tube([[x, y - 9.6, s * 4], [x, y - 6.4, s * 3]], 0.55, deep, { nu: 5, nv: 1 })); }
        add(ell([18.6, y, 0], [2, 1.7, 1.7], white, { nu: 10, nv: 6 })); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.4, p = (r, d) => [19.6, y + r * Math.cos(a + d), r * Math.sin(a + d)]; for (const f of [1, -1]) { const v = [p(1, 0.3), p(7.2, 0.24), p(7.2, -0.24), p(1, -0.3)]; b.face(f > 0 ? v : v.slice().reverse(), white); } }   // the propeller
        add(ell([-14.4, y - 2.8, 0], [1.9, 1.9, 1.9], [2.2, 2, 1.5], { nu: 10, nv: 7 }));   // its lamp
    }
    const g = b.done(); if (g.i.length) add(g); return G.merge(out);
}

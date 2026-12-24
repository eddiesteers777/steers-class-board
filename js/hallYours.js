/* The student's own places in the Arcade Hall (My work, My path and My stats) and the frame of the class game's gate.
   furnishYours(T, x) -> { mine(you) (paint again only what is different), gate(on) (its sign says a game is open, or not) }. x: js/hallThings.js
   furnish's own, plus kit, words, solid and lights. Their character, the Store and everything to wear are in the Wardrobe (js/ward3d.js), never here too.
   Only a stop that is standing (js/hallStops.js STOPS) is built: the teacher has none of the student's, and a student may have no path.
   All of it joins put / signs / glowSigns, so it costs no extra draws but the one for its own picture sheet (js/hallYourSigns.js). Each place is made
   at 0 facing +z, then stood where it goes; shading is baked into the colors. The swirl of light in the gate is js/hallGlow.js. */
import * as G from "./shape3d.js?v=2";
import { makeThing } from "./pets3d.js?v=4";
import { flat } from "./hallKit.js?v=5";
import { UP, OUT, sweep, slab, face, edge, block, bulb } from "./hallShapes.js?v=3";
import { neon } from "./hallSigns.js?v=10";
import { yourSigns, yourLights, locks } from "./hallYourSigns.js?v=10";
import { STOPS } from "./hallStops.js?v=10";
const { rgb, tint, light, ell, tube, lathe, ring, plate, place, turned, WORLD, mul, cross, unit, D2R, smooth } = G;

/** Light baked right into a shape, from high in front and to the left, with a soft shine: for bright things inside a lit case, whatever the room does. */
function lamplit(q, shine = 0.5, k = 1) {
    const L = unit([-0.35, 0.75, 0.62]), M = unit(G.add(L, [0, 0, 1])), c = new Float32Array(q.c.length);
    for (let i = 0; i < c.length; i += 3) { const n = [q.n[i], q.n[i + 1], q.n[i + 2]], u = 0.34 + 0.12 * n[1] + 0.78 * Math.max(0, G.dot(n, L)), h = shine * Math.pow(Math.max(0, G.dot(n, M)), 22); for (let j = 0; j < 3; j++) c[i + j] = Math.min(1, (q.c[i + j] * u + h * (0.4 + 0.6 * q.c[i + j])) * k); }
    return { p: q.p, n: q.n, c, t: q.t, i: q.i };
}
/** Every piece of a js/pets3d.js thing as plain shapes at a place: put(kind, shape). fine: how finely it is made (1 is the big one on the hub). */
function bake(T, mats, id, o, F, k, put, fine) {
    const was = G.detail(fine), th = makeThing(T, mats, id); G.detail(was); th.tick(0.6); th.root.updateMatrixWorld(true);
    th.root.traverse((m) => {
        if (!m.isMesh) return; const a = m.geometry.attributes, e = m.matrixWorld.elements, n = a.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i), u = a.normal.getX(i), v = a.normal.getY(i), w = a.normal.getZ(i); for (let r = 0; r < 3; r++) { p[i * 3 + r] = e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r]; q[i * 3 + r] = e[r] * u + e[4 + r] * v + e[8 + r] * w; } }
        const kind = m.material.userData.kind; put({ skin: "cloth", felt: "cloth", gem: "gloss" }[kind] || kind, place({ p, n: q, c: new Float32Array(a.color.array), t: new Float32Array(a.uv.array), i: new Uint32Array(m.geometry.index.array) }, o, F, k));   // no kinds of its own: each one would be two more draws
    }); th.dispose();
}
/** Nothing behind z0: a round thing that stands against a wall gets a flat back. */
const flatBack = (g, z0) => { for (let i = 2; i < g.p.length; i += 3) if (g.p[i] < z0) g.p[i] = z0; return g; };
/** A shape in one color of a picture (its middle), so painting the picture again changes the shape's color too. */
const inked = (g, uv) => { for (let i = 0; i < g.t.length; i += 2) { g.t[i] = (uv.u0 + uv.u1) / 2; g.t[i + 1] = (uv.v0 + uv.v1) / 2; } return g; };

export function furnishYours(T, x) {
    const at = (id) => STOPS.find((s) => s.id === id), has = (id) => !!at(id), you = x.data.you || {}, { mats, C, ns, words, solid, lights: E } = x;
    const N = { cls: has("class") && neon(ns, "Class game", "#7FC4FF", 440, 110, 66) }, Y = yourLights(ns, has);
    let open = !!x.data.open; const Q = yourSigns(x.ys, has, { you, open }), white = [1, 1, 1], navy = tint(C.nv, C.bl, 0.4), body = tint(C.nv, C.bl, 0.75), steel = rgb("#9FB4CE"), cream = rgb("#FFF6DF");
    /** x.kit, with things from the Store, and lamp: like put, with the lamp's light baked in. */
    const kit = (s, yaw) => { const K = x.kit(s, yaw); return Object.assign(K, { lamp: (q, shine = 0.4, k = 1) => K.put("shelf", lamplit(q, shine, k)), thing: (id, o, k = 1, turn = 0, lamp = 0, fine = 0.34) => bake(T, mats, id, o, turned(WORLD, [0, turn, 0]), k, (kind, q) => (lamp ? K.put("shelf", lamplit(q, kind === "metal" ? 0.6 : 0.2, lamp)) : K.put(kind, q)), fine) }); };
    /** What you can't walk through: a row of circles, each r round, at x across and z out. */
    const wide = (K, xs, z, r) => xs.forEach((a) => { const q = G.at(K.O, K.F, a, 0, z); solid.push([q[0], q[2], r]); });

    /* ---------- My work and My path: lit displays on steel stands, flat against the wall ---------- */
    const stand = (s, uv) => {
        const K = kit(s), c = rgb(s.c), W = 134, H = 107, o = [0, 106.5, 0];
        K.put("gloss", sweep(W, H, 8, [[0, -6], [0, 1], [0, 1], [-1.6, 3], [-1.6, 3], [-5, 3], [-5, 3], [-7.3, 0]], (a, b, z, k) => (k < 3 ? mul(navy, 0.5 + 0.5 * smooth((b + 53) / 40)) : k < 7 ? tint(C.nv, C.bl, 0.55) : tint(C.nv, C.bl, 0.15)), { n: 7 }), o); K.put("glow", edge(W, H, 8, 0.4, -1.4, 1, c, 7), o);
        K.pic(uv, [0, 106.5, 0.4], 120, 93); K.glow(E.sheen, [0, 106.5, 1.2], 120, 93);
        // a tray, and two posts on round feet that stop short of the wall
        K.put("cloth", slab(100, 11, 2.2, 3, (a, b, z) => mul(tint(C.nv, C.bl, 0.7), z > 2 ? 1.2 : 0.55), 0.6, 3), [0, 47, 3.2], UP); K.put("glow", tube([[-47, 47.6, 9], [47, 47.6, 9]], 0.55, c, { nu: 5, nv: 1 }));
        for (const q of [1, -1]) { K.put("metal", tube([[q * 38, 2, -2.5], [q * 38, 55, -2.5]], 2.1, (u, v) => mul(steel, 0.45 + 0.55 * smooth(v * 2) * (1 - 0.5 * smooth(v * 4 - 3))), { nu: 8, nv: 4, caps: false })); K.put("gloss", lathe([q * 38, 0, 0.5], [[9.6, 0], [9.6, 1.6], [9.6, 1.6], [8, 3.2], [8, 3.2], [0, 3.8]], (u, v) => mul(navy, 0.55 + 0.6 * v), { nu: 20 })); K.put("metal", lathe([q * 38, 44.5, -2.5], [[3, 0], [3, 2.8]], steel, { nu: 10 })); }
        wide(K, [-55, -33, -11, 11, 33, 55], -2, 13); return K;
    }, pencil = (K, o, tall, c, F) => K.put("gloss", lathe(o, [[0.7, 0], [0.7, tall], [0.7, tall], [0, tall + 2]], (u, v) => (v > 0.7 ? rgb("#F3DDB8") : c), { nu: 6, F }));
    if (has("work")) {   // paper, a pencil cup and a pencil: things that need doing
        const K = stand(at("work"), Q.work); [[-20, 0, 9], [-19, 0.5, -5]].forEach(([a, y, r], i) => K.put("cloth", slab(13, 8, 0.5, 0.4, i ? rgb("#F4F7FC") : rgb("#C6D6EC"), 0.1, 1), [a, 49.3 + y, 3.2], turned(UP, [0, 0, r])));
        K.put("gloss", lathe([24, 49.2, 3], [[3, 0], [3.4, 6.6], [3.4, 6.6], [2.8, 6.6], [2.6, 1]], (u, v) => mul(rgb("#7FC4FF"), v > 0.7 ? 0.3 : 0.8), { nu: 14 })); [[C.am, -16, 1], [rgb("#46D08A"), 14, -0.8], [rgb("#FF6B5E"), 4, 0.3]].forEach(([c, a, q]) => pencil(K, [24 + q, 50, 3], 11, c, turned(WORLD, [6, 0, a]))); pencil(K, [-3, 50, 5], 10, C.am, turned(WORLD, [0, 0, 84]));
    }
    if (has("path")) {   // three steps, a flag on the first
        const K = stand(at("path"), Q.path); [-24, 0, 24].forEach((a, i) => K.lamp(lathe([a, 49.2, 3.4], [[6 - i * 0.3, 0], [6 - i * 0.3, 1.5 + i * 1.5], [6 - i * 0.3, 1.5 + i * 1.5], [5 - i * 0.3, 2.3 + i * 1.5], [5 - i * 0.3, 2.3 + i * 1.5], [0, 2.3 + i * 1.5]], (u, v) => mul(i ? rgb("#3FBF80") : C.am, 0.8 + 0.2 * v), { nu: 18 }), 0.25));
        K.put("metal", tube([[-24, 51, 3.4], [-24, 64, 3.4]], 0.45, cream, { nu: 5, nv: 1 })); K.lamp(plate([-20.6, 61, 3.4], WORLD, [[-3.2, -2.6], [3.4, 0], [-3.2, 2.6]], 0.7, C.am, { bevel: 0.15 }));
    }

    /* ---------- shelves that light what stands on them ---------- */
    /** One bay per thing: a lamp's light on the back wall, a pool of light and a soft shadow on the shelf. */
    const bay = (K, xs, w, y0, y1, zb, zf) => xs.forEach((a) => { K.pic(Q.cone, [a, (y0 + y1) / 2, zb], w, y1 - y0); K.sign(face(w, zf - zb, 0.02, Q.pool, white, 1), [a, y0 + 0.06, (zb + zf) / 2], UP); });
    const shelfAt = (K, w, y, zb, zf, c) => { const f = flat(); block(f, -w / 2, y - 2.6, zb, w / 2, y, zf, tint(C.bl, C.lt, 0.16)); K.put("cloth", f); K.put("glow", tube([[-w / 2 + 0.6, y - 3, zf - 0.6], [w / 2 - 0.6, y - 3, zf - 0.6]], 0.6, c, { nu: 5, nv: 1 })); };
    /** The two inside walls, and the inside of the top with the lamp strip that does the lighting. w: half as wide. */
    const inside = (K, w, y0, y1, zb, zf, zt) => { const f = flat(), uv = Q.white; for (const q of [1, -1]) f.quad([q * w, y0, zf], [q * w, y0, zb], [q * w, y1, zb], [q * w, y1, zf], [mul(C.bl, 0.7), mul(C.bl, 0.5), mul(C.bl, 0.7), mul(C.bl, 1)], { uv, out: [-q, 0, 0] }); f.quad([-w, y1, zb], [w, y1, zb], [w, y1, zt], [-w, y1, zt], [mul(C.bl, 0.95), mul(C.bl, 0.95), mul(C.bl, 0.35), mul(C.bl, 0.35)], { uv, out: [0, -1, 0] }); K.sign(f); K.put("glow", tube([[-w + 1, y1 - 0.6, zb + 3], [w - 1, y1 - 0.6, zb + 3]], 0.7, cream, { nu: 5, nv: 1 })); };
    const card = (K, uv, a, y, z, w = 19) => K.pic(uv, [a, y, z], w, (w * 43) / 154);

    /* ---------- the trophy case: a cup for every lock cracked, room for the next ones, and the four numbers. It stands 6 out from its place, so the
       pillars behind it stay behind it ---------- */
    if (has("stats")) {
        const s = at("stats"), K = kit({ ...s, z: s.z - 6 }), f = flat(), c = (a, y, z) => mul(body, (0.42 + 0.58 * smooth(y / 26)) * (0.8 + 0.2 * smooth((z + 22) / 30))), won = locks(you.stats), got = won.got - won.from, X4 = [-49.5, -16.5, 16.5, 49.5];
        block(f, -67, 0, -18, 67, 5, 17, mul(C.nv, 0.35)); block(f, -70, 5, -18, 70, 34, 20, c); for (const q of [1, -1]) block(f, q * 68 - 2, 34, -22, q * 68 + 2, 124, 3, c); block(f, -70, 34, -22, 70, 124, -20, mul(C.nv, 0.7)); block(f, -72, 124, -22, 72, 153, 4, (a, y) => mul(navy, y > 140 ? 1 : 0.7)); K.put("cloth", f);
        // doors on the base, with a raised panel and a round pull
        for (const a of [-34.5, 34.5]) { K.put("cloth", sweep(62, 21, 2, [[0, 0], [0, 1], [0, 1], [-3, 1], [-3, 1], [-4.4, 0.2], [-4.4, 0.2], [null, 0.2]], (u, v, z, k) => mul(tint(C.nv, C.bl, k > 5 ? 0.6 : 0.9), 0.55 + 0.4 * smooth((v + 12) / 20)), { n: 2 }), [a, 18.6, 20]); K.put("metal", ell([a + (a > 0 ? -25 : 25), 18.6, 21.6], [1.6, 1.6, 1.4], C.am, { nu: 10, nv: 7 })); }
        // the slanted front edge with the four numbers
        const e = flat(); e.prism([[-2, 34], [-2, 47], [3.4, 47], [20, 36], [20, 34]], -70, 70, (y) => mul(tint(C.nv, C.bl, 0.7), 0.7 + 0.3 * smooth((y - 34) / 12))); K.put("cloth", e); const nn = unit([0, 16.6, 11]), NF = [[1, 0, 0], cross(nn, [1, 0, 0]), nn]; K.sign(face(134, 17.2, 1.2, Q.nums, white, 2), [0, 41.75, 11.9], NF); for (const [y, z] of [[47.2, 3.4], [35.8, 20.2]]) K.put("glow", tube([[-69, y, z], [69, y, z]], 0.6, C.am, { nu: 5, nv: 1 }));
        // two lit floors: your numbers as things you can see, then the cups
        bay(K, X4, 33, 47, 81.4, -19.7, 2.6); bay(K, X4, 33, 84, 123.6, -19.7, 2.6); shelfAt(K, 132, 84, -20, 2.4, C.am); inside(K, 65.9, 47, 123.8, -20, 3, 3.4);
        const base = (a, y, r) => K.put("gloss", lathe([a, y, -9], [[r, 0], [r, 1.4], [r, 1.4], [r - 0.8, 2.2], [r - 0.8, 2.2], [0, 2.2]], (u, v) => mul(tint(C.nv, C.bl, 0.7), 0.6 + 0.6 * v), { nu: 24 })), gold = rgb("#FFC24A"); X4.forEach((a) => base(a, 47, 11));
        {   // an open lock
            const g = rgb("#4FDC96"), a = X4[0]; K.lamp(place(slab(15, 12, 6.6, 2.6, g, 1.4, 4), [a, 55.6, -12.3])); K.lamp(tube([[a + 4.6, 61, -9], [a + 4.6, 67, -9], [a + 4.4, 71, -9], [a, 74, -9], [a - 4.4, 71.4, -9], [a - 4.8, 67.6, -9]], 1.35, rgb("#E4EDF8"), { nu: 8, nv: 14 })); K.put("cloth", ell([a, 56.6, -5.6], [1.7, 1.7, 0.4], C.nv, { nu: 10, nv: 6 })); K.put("cloth", slab(1.7, 4, 0.5, 0.3, C.nv, 0.1, 1), [a, 54.4, -5.8]); }
        K.lamp(plate([X4[1], 61.6, -9], turned(WORLD, [-4, 0, 0]), Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 5.3 : 11.6; return [-r * Math.sin(a), r * Math.cos(a)]; }), 6, gold, { bevel: 0.42 }), 0.5, 1.1);   // a star for XP
        [[-5, 0, 5], [5.2, 1, 3], [0.2, 4.6, 2]].forEach(([dx, dz, n], q) => { for (let i = 0; i < n; i++) K.lamp(lathe([X4[2] + dx + 0.5 * Math.sin(i * 2.4 + q), 49.2 + i * 1.95, -10 + dz * 1.1], [[4.7, 0], [4.7, 1.3], [4.7, 1.3], [4.1, 1.8], [4.1, 1.8], [0, 1.8]], (u, v) => mul(gold, 0.72 + 0.28 * v), { nu: 16 })); }); K.lamp(lathe([X4[2] + 0.4, 63.2, -8], [[0, -1], [4.9, -1], [5.4, -0.6], [5.4, 0.6], [4.9, 1], [0, 1]], (u, v) => mul(gold, 0.85), { nu: 22, F: OUT })); K.sign(face(9.2, 9.2, 4.6, Q.coin, white, 5), [X4[2] + 0.4, 63.2, -6.9]);   // coins
        {   // a game pad
            const a = X4[3], g = rgb("#A98BFF"), R = turned(WORLD, [-16, 0, 0]), p = (u, v, z) => G.at([a, 60.4, -9], R, u, v, z); K.lamp(ell(p(0, 0, 0), [9.6, 5.4, 3], g, { nu: 20, nv: 12, F: R, e: 0.7 })); for (const q of [1, -1]) K.lamp(ell(p(q * 7.4, -3.4, 0), [4, 6.4, 3], g, { nu: 14, nv: 10, F: turned(R, [0, 0, q * 22]) })); K.put("cloth", slab(6, 1.9, 0.8, 0.4, C.nv, 0.2, 1), p(-5.2, 0.8, 2.6), R); K.put("cloth", slab(1.9, 6, 0.8, 0.4, C.nv, 0.2, 1), p(-5.2, 0.8, 2.6), R); [[5.2, 3, C.am], [5.2, -1.4, rgb("#46D08A")], [3, 0.8, rgb("#7FC4FF")], [7.4, 0.8, rgb("#FF6B5E")]].forEach(([u, v, k]) => K.lamp(ell(p(u, v, 2.8), [1.15, 1.15, 0.9], k, { nu: 8, nv: 6, F: R }))); K.put("metal", tube([[a, 49, -9], [a, 56, -9]], 1.2, steel, { nu: 6, nv: 1 })); }
        X4.forEach((a, i) => { K.put("cloth", slab(21, 14, 6.4, 1.6, (u, v, z) => mul(body, z > 6 ? 1.25 : 0.5 + 0.08 * z), 0.6, 3), [a, 84, -9], UP); card(K, Q.cups[i], a, 87, -1.8, 19.4); if (i < got) K.thing("ex-trophy", [a, 97.9, -9], 1.02, 0, 1.12); else K.glow(Y.ghost, [a, 104.2, -9], 19, 19); });
        // the glass, its frame, the heading and a top molding
        K.glow(Y.glass, [0, 85.5, 3.6], 132, 77); for (const a of [-66.4, 0, 66.4]) K.put("metal", tube([[a, 47.4, 3.4], [a, 123.6, 3.4]], a ? 0.9 : 0.5, steel, { nu: 6, nv: 1 })); K.put("metal", tube([[3, 93, 4.6], [3, 103, 4.6]], 0.9, C.am, { nu: 8, nv: 2 }));
        K.pic(Q.head, [0, 138.6, 4.5], 138, 25.2); for (const y of [125.2, 152]) K.put("glow", tube([[-71.4, y, 4.6], [71.4, y, 4.6]], 0.8, C.am, { nu: 5, nv: 1 })); K.put("gloss", slab(150, 28, 3.4, 2, (a, b, z) => mul(navy, z > 3 ? 1.1 : 0.7), 1, 2), [0, 153, -7], UP);
        wide(K, [-54, -36, -18, 0, 18, 36, 54], 1, 20);
    }

    /* ---------- the class game's gate ---------- */
    if (has("class")) {
        const s = at("class"), K = kit(s), near = (p) => Math.exp(-(p[0] * p[0] + (p[2] - 16) * (p[2] - 16)) / 1500), back = -37, round = (q) => (Math.acos(back / q) / D2R);   // back: where the wall is. round: how far a ring that wide goes before it meets it
        K.put("gloss", flatBack(lathe([0, 0, 0], [[76, 0], [76, 3], [76, 3], [75, 4], [75, 4], [67, 4], [67, 4], [67, 7], [67, 7], [66, 8], [66, 8], [58, 8], [58, 8], [58, 11], [58, 11], [57, 12], [57, 12], [40, 12], [20, 12], [0, 12]], (u, v, p) => tint(mul(tint(C.nv, C.bl, 0.5), p[1] < 0.5 ? 0.35 : p[1] > 11.5 ? 1 : 0.85), C.lt, 0.34 * near(p) * (p[1] / 12)), { nu: 48 }), back)); for (const [y, q, k, c] of [[2.4, 76.3, 0.8, C.am], [6.6, 67.3, 0.7, C.lt], [10.6, 58.3, 0.7, C.lt]]) K.put("glow", ring([0, y, 0], WORLD, q, k, c, { nu: 5, nv: 40, from: -round(q), to: round(q) }));
        // the ring: a deep steel collar whose inside catches the light, twelve blocks round it, two glowing lines, and the dark behind it that the light swirls on
        const o = [0, 82, 0]; K.put("gloss", lathe(o, [[54, -10], [70, -10], [70, -10], [70, 5], [70, 5], [67, 9], [67, 9], [59, 9], [59, 9], [54.4, 3], [54.4, 3], [54.4, -9]], (u, v) => { const k = Math.round(v * 11); return k > 8 ? mul(C.lt, k > 10 ? 0.95 : 0.6) : k > 6 ? tint(C.bl, C.lt, 0.12) : mul(tint(C.nv, C.bl, 0.65), k > 3 ? 1 : 0.6); }, { nu: 60, F: OUT })); K.put("glow", ring([0, 82, 6.6], OUT, 56.6, 1.1, C.am, { nu: 5, nv: 56 })); K.put("glow", ring([0, 82, 4], OUT, 70.6, 0.8, C.lt, { nu: 5, nv: 56 }));
        K.put("glow", lathe(o, [[55, -9.4], [40, -9.4], [0, -9.4]], (u, v) => mul(tint(C.nv, C.bl, 0.35 * (1 - v)), 0.5 - 0.2 * v), { nu: 40, F: OUT }));
        for (let i = 0; i < 12; i++) { const R = turned(WORLD, [0, 0, -i * 30]), big = !(i % 3); K.put("metal", slab(big ? 13 : 9, 11, big ? 3.6 : 2.4, 1.6, big ? steel : tint(C.bl, C.lt, 0.45), 1, 2), G.at(o, R, 0, 64.6, 8.4), R); K.put("glow", bulb(G.at(o, R, 0, 64.6, big ? 11.8 : 10.6), 2.4, big ? C.am : cream)); K.glow(big ? E.am : E.cr, G.at(o, R, 0, 64.6, 13), 18, 18); }
        // two strong feet, and power cables that hang down behind it
        for (const q of [1, -1]) { const p = [[36, 11.6], [73, 11.6], [73, 19], [70, 40], [66.5, 46], [60, 45], [52, 33], [44, 24]]; K.put("gloss", plate([0, 0, -1], WORLD, q > 0 ? p : p.map(([a, b]) => [-a, b]).reverse(), 15, (u, v, w) => mul(tint(C.nv, C.bl, 0.85), 0.45 + 0.55 * smooth((w[1] - 10) / 26)), { bevel: 0.1, ctr: [q * 60, 24] })); K.put("glow", tube([[q * 71.4, 20, 6.9], [q * 68.6, 39.6, 6.9]], 0.7, C.am, { nu: 5, nv: 1 })); for (const k of [0, 1]) K.put("cloth", tube([[q * (47 + k * 5), 124 - k * 12, -9], [q * (50 + k * 5), 112 - k * 12, -25], [q * (50 + k * 5), 60, -32], [q * (49 + k * 5), 12, -33]], 2, (u, v) => mul(k ? C.bl : navy, 0.9 - 0.5 * v), { nu: 6, nv: 12 })); }
        for (const q of [1, -1]) K.put("metal", tube([[q * 28, 146, -3], [q * 28, 190, -3]], 1, steel, { nu: 6, nv: 1 })); words(K, N.cls, [0, 202, 0], 108, 27); solid.push([s.x, s.z, 76]);
        // is a game open? a small sign by the steps, with light round it that turns with the words
        { const K2 = kit({ x: s.x + 60, z: s.z + 50 }, 6), R = turned(WORLD, [-14, 0, 0]), m = [0, 45, 0]; K2.put("gloss", lathe([0, 0, 0], [[9, 0], [9, 1.4], [9, 1.4], [2.4, 3]], (u, v) => mul(navy, 0.6 + 0.6 * v), { nu: 20 })); K2.put("metal", tube([[0, 1, -0.6], [0, 40, -0.6]], 1.3, (u, v) => mul(steel, 0.5 + 0.5 * v), { nu: 8, nv: 2 })); K2.put("gloss", slab(49, 22.6, 2.4, 3, (a, b, z) => (z > 2 ? tint(C.nv, C.bl, 0.8) : mul(navy, 0.6)), 0.7, 3), m, R); K2.sign(face(46, 19.93, 2, Q.sign, white, 3), G.at(m, R, 0, 0, 2.5), R); K2.sign(inked(edge(49, 22.6, 3, 0.2, 1.4, 0.7, white, 3), Q.lamp), m, R); }
    }

    /* ---------- what can change while they are in the hall. The cups stay as they were built until the next visit; every number is painted again ---------- */
    const PARTS = { work: ["work"], path: ["path"], stats: ["head", "nums"] }, seen = (v, k) => JSON.stringify(k === "work" ? [v.work, v.n] : v[k] || 0), was = {}; for (const k in PARTS) was[k] = seen(you, k);
    return {
        mine(v) { if (!v) return; for (const k in PARTS) { if (v[k] == null && k !== "path") continue; const now = seen(v, k); if (now === was[k]) continue; was[k] = now; for (const p of PARTS[k]) Q.paint(p, v); } },
        gate(on) { on = !!on; if (on === open) return; open = on; Q.paint("sign", on); },
    };
}

/* ==========================================
   Anchor Board — the room inside My Path's lighthouse (js/path3d.js opens it): where a student lands first.

   Everything in it is that student's own: the great lamp in the middle is how ready they are, there is an archway out for each section of the ACAP blueprint, and round every
   archway is one bulb a standard, dark until class data says something and brighter the better it is going.
   No names, no numbers in here: the page (js/pathPage.js) writes those, so they stay sharp and can be read aloud.

   Dec 23 2026. Eddie: "once you enter the lighthouse, I want there to be a way like you can look back and you can actually see the arcade". The room now stands in the world itself
   (js/pathWorld.js), where the lighthouse stands: each archway faces the way its path really goes, the windows look out on the real islands, and the big doors behind you stand open
   on the landing where the ferry from town ties up, with the town across the water behind it. It is made of what the outside is made of (js/coastSkin.js): brick, oak, marble, brass.
   The room is drawn K times its size here, so it fits the lighthouse's own island; whoever walks in it is made smaller with it, so nobody notices.
   a: directions as on the map (js/pathMap.js): 0 is toward the landing and the town, then round to the right.
========================================== */
import * as G from "./shape3d.js?v=2";
import { bag, flat, tube, lathe, ell, ring, surf, place } from "./coastSkin.js?v=10";
import { lantern, IRON, BRASS, CREAM, WARM, CEDAR, POST, dice } from "./coastWalk.js?v=12";
import { STATES } from "./pathIsles.js?v=4";
const { TAU, D2R, mixN, clamp, rgb, tint, light, turned, WORLD } = G, mul = G.mul;

export const K = 0.45, LIFT = 2.6;   // how big the room is in the world, and how far its floor stands over the paving there
const R = 540, OUT = 584, TOP = 430, AW = 0.168, SPRING = 128, RISE = 92, HANG = 268;   // the wall, inside and out; how far round half an archway goes, and its shape; how high the lamp hangs
const DOOR = { w: 0.35, spring: 158, rise: 168 }, WIN = { w: 0.105, sill: 104, spring: 206, rise: 56 };
const NAVY = rgb("#1E3E7E"), DEEP = rgb("#0F2456"), PALE = rgb("#F4F7FB"), GOLD = rgb("#F2B33D"), STONE = rgb("#A9A294"), WHITE = rgb("#EDE8DE"), OAK = rgb("#9C7148"), GLASS = rgb("#CFE2FF"), UNLIT = tint(rgb("#16306E"), rgb("#DCE6F8"), 0.12);
const polar = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r], face = (a) => turned(WORLD, [0, -a / D2R, 0]), near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** How high an opening is, s from -1 to 1 across it. */
const over = (o, s) => o.spring + o.rise * Math.sqrt(Math.max(0, 1 - s * s));

export function makeRoom({ T, S, map, share, ready, state, halos, names, still }) {
    const cats = map.cats.map((c) => { const a = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)); return { c, a, tint: rgb(c.tint) }; }), group = new T.Group(), ends = [], b = bag(), roof = bag(), rnd = dice(41);
    group.scale.setScalar(K); group.position.y = LIFT;
    const indoors = (l, k) => { l.forEach((g) => { for (let i = 3; i < g.k.length; i += 4) g.k[i] *= k; }); return l; };   // how much of the sky's light gets in here
    const put = (kind, ...g) => b.put(kind, ...g);

    /* ---------- the openings: the big doors toward the landing, an archway a section, and windows wherever there is wall enough ---------- */
    const holes = [{ a: 0, w: DOOR.w, sill: 0, spring: DOOR.spring, rise: DOOR.rise, door: true }, ...cats.map((q) => ({ a: q.a, w: AW, sill: 0, spring: SPRING, rise: RISE, q }))].sort((x, y) => x.a - y.a), wins = [];
    holes.forEach((h, i) => { const n = holes[(i + 1) % holes.length], lo = h.a + h.w + (h.q ? 0.15 : 0.04), hi = n.a - n.w - 0.05 + (i === holes.length - 1 ? TAU : 0), room = hi - lo, many = Math.min(3, Math.floor(room / 0.36)); for (let k = 0; k < many; k++) { const a = lo + (room * (k + 0.5)) / many; wins.push(Object.assign({ a: a > Math.PI ? a - TAU : a }, WIN)); } });
    const open = [...holes, ...wins].sort((x, y) => x.a - y.a);

    /* ---------- the floor: rings of cut marble, a compass laid in it, and a brass line to every archway in its path's own color ---------- */
    put("stone", lathe([0, -1.4, 0], [[OUT + 6, -8], [OUT + 6, 0], [0, 0]], mul(STONE, 0.5), { nu: 64 }));
    { const f = flat(), P = (a, r, y) => polar(a, r, y), stone = (a0, a1, r0, r1, c) => { const j = 0.9, e = 0.8, m = (r) => (j + e) / r, y = 0.2; f.quad(P(a0 + m(r0), r0 + j, y), P(a1 - m(r0), r0 + j, y), P(a1 - m(r1), r1 - j, y), P(a0 + m(r1), r1 - j, y), c, { out: [0, 1, 0] }); };
        for (let r = 136, k = 0; r < R - 6; r += k > 5 ? 30 : 58, k++) { const wide = k > 5 ? 30 : 58, n = Math.round((TAU * (r + wide / 2)) / (k === 6 ? 40 : 76)), edge = k >= 6; for (let i = 0; i < n; i++) { const a0 = ((i + (k % 2) / 2) * TAU) / n, a1 = a0 + TAU / n, c = edge ? mul(tint(NAVY, STONE, 0.1 + 0.08 * rnd()), 0.8) : (i + k) % 2 ? mul(tint(WHITE, STONE, 0.25 + 0.3 * rnd()), 0.72) : mul(tint(rgb("#6E7FA8"), STONE, 0.3 * rnd()), 0.62); stone(a0, a1, r, Math.min(R + 4, r + wide), c); } } put("marble", f); }
    const star = (kind, a, long, wide, c1, c2, y) => { const f = flat(), p = polar(a, long, y), q = polar(a, 126, y), l = polar(a - wide / 170, 170, y), r = polar(a + wide / 170, 170, y), up = { out: [0, 1, 0] }; f.quad(q, p, l, l, c1, up).quad(q, r, p, p, c2, up); put(kind, f); };
    for (let i = 0; i < 16; i++) star("marble", (TAU * (i + 0.5)) / 16, i % 2 ? 236 : 268, 24, mul(NAVY, 0.9), mul(DEEP, 0.9), 0.45); for (let i = 0; i < 8; i++) star("smooth", (TAU * i) / 8, i % 2 ? 300 : 352, 34, mul(light(BRASS, 0.1), 1.05), mul(BRASS, 0.62), 0.7);
    for (const q of cats) { const f = flat(), n = Math.cos(q.a), s = Math.sin(q.a), P = (r, x, y) => [s * r + n * x, y, -n * r + s * x]; for (const [w, c, y] of [[4.6, mul(BRASS, 0.9), 0.9], [2.4, mul(q.tint, 0.8), 1.2]]) f.quad(P(366, -w, y), P(366, w, y), P(OUT, w, y), P(OUT, -w, y), c, { out: [0, 1, 0] }); put("smooth", f); }

    /* ---------- the wall: painted panels below, brick above, and the depth of the stone in every opening ---------- */
    const DADO = 96, wallAt = (r, a0, a1, y0, y1, kind, col, flip = false) => { const n = Math.max(1, Math.round((a1 - a0) / 0.07)), m = Math.max(1, Math.round((Math.max(y1(0), y1(0.5), y1(1)) - y0) / 60)); const g = surf(n, m, (u, v) => polar(mixN(a0, a1, u), r, mixN(y0, y1(u), v)), col, { round: false, flip }); for (let i = 0; i < g.p.length / 3; i++) { g.q[i * 2] = Math.atan2(g.p[i * 3], -g.p[i * 3 + 2]) * r; g.q[i * 2 + 1] = g.p[i * 3 + 1]; } g.round = 0; put(kind, g); }, brick = mul(WHITE, 0.92);
    const above = (o, a0, a1) => { const n = 16, f = (u) => over(o, u * 2 - 1); for (let i = 0; i < n; i++) { const lo = (q) => f((i + q) / n), g = surf(1, 4, (u, v) => polar(mixN(a0, a1, (i + u) / n), R, mixN(lo(u), TOP, v)), brick, { round: false, flip: false }); for (let j = 0; j < g.p.length / 3; j++) { g.q[j * 2] = Math.atan2(g.p[j * 3], -g.p[j * 3 + 2]) * R; g.q[j * 2 + 1] = g.p[j * 3 + 1]; } g.round = 0; put("brick", g); } };
    const jamb = (o, kind, col) => {   // the inside of an opening, from the room to the open air
        const f = flat(), n = 18, A = (s) => o.a + s * o.w, inn = R - 2, oo = OUT; for (const s of [1, -1]) f.quad(polar(A(s), inn, o.sill), polar(A(s), oo, o.sill), polar(A(s), oo, o.spring), polar(A(s), inn, o.spring), col, { out: G.mul([Math.cos(o.a), 0, Math.sin(o.a)], -s) });
        for (let i = 0; i < n; i++) { const t0 = Math.PI * (i / n), t1 = Math.PI * ((i + 1) / n), p = (t, r) => polar(A(-Math.cos(t)), r, o.spring + o.rise * Math.sin(t)); f.quad(p(t0, inn), p(t0, oo), p(t1, oo), p(t1, inn), col, { out: [Math.cos(o.a) * Math.cos((t0 + t1) / 2), -Math.sin((t0 + t1) / 2) - 0.01, Math.sin(o.a) * Math.cos((t0 + t1) / 2)] }); }
        if (o.sill) f.quad(polar(A(-1), inn - 10, o.sill), polar(A(1), inn - 10, o.sill), polar(A(1), oo, o.sill), polar(A(-1), oo, o.sill), mul(col, 1.1), { out: [0, 1, 0] }); put(kind, f);
    };
    open.forEach((o, i) => {
        const n = open[(i + 1) % open.length], a0 = o.a + o.w, a1 = n.a - n.w + (i === open.length - 1 ? TAU : 0); wallAt(R, a0, a1, DADO, () => TOP, "brick", brick); above(o, o.a - o.w, o.a + o.w); if (o.sill) wallAt(R, o.a - o.w, o.a + o.w, DADO, () => o.sill, "brick", brick);
        jamb(o, o.q || o.door ? "stone" : "paint", o.q || o.door ? mul(STONE, 0.94) : mul(WHITE, 0.95));
    });
    // the panels: navy boards with a rail over them, all the way round but for the doors
    { const doors = holes, cuts = doors.map((h, i) => { const n = doors[(i + 1) % doors.length]; return [h.a + h.w, n.a - n.w + (i === doors.length - 1 ? TAU : 0)]; }), f = flat(), rail = flat(), blue = mul(NAVY, 0.78);
        for (const [a0, a1] of cuts) { wallAt(R - 4, a0, a1, 0, () => DADO, "paint", mul(blue, 0.8)); const n = Math.max(1, Math.round((a1 - a0) / 0.115)), w = ((a1 - a0) / n) * R; for (let i = 0; i <= n; i++) { const a = mixN(a0, a1, i / n), p = polar(a, R - 7, DADO / 2); f.beam(p, face(a), [5, DADO / 2, 4], blue, 1); } for (let i = 0; i < n; i++) { const a = mixN(a0, a1, (i + 0.5) / n); for (const [y, h, d] of [[9, 9, 9], [DADO - 9, 7, 5]]) f.beam(polar(a, R - 6 - (d - 5) / 2, y), face(a), [w / 2 + 0.4, h, d], blue, 1); rail.beam(polar(a, R - 8, DADO + 1), face(a), [w / 2 + 0.8, 2.6, 9], mul(OAK, 0.95), 1.1); f.beam(polar(a, R - 6.4, DADO / 2 + 1), face(a), [w / 2 - 11, 24, 2.6], mul(blue, 1.12), 2.2); } }
        put("paint", f); put("wood", rail); }
    put("stone", lathe([0, TOP, 0], [[R - 4, 12], [R - 24, 9], [R - 24, 2], [R - 18, -2], [R - 16, -12], [R - 8, -18], [R - 6, -26], [R + 2, -30]], mul(WHITE, 0.9), { nu: 96 })); put("metal", ring([0, TOP - 34, 0], WORLD, R - 4, 2.4, BRASS, { nu: 6, nv: 96 }));

    /* ---------- the roof: a round of dark boards on oak ribs, with small brass stars, open in the middle to the light above ---------- */
    const dome = (t) => [(R - 4) * Math.cos(t * 1.28), TOP + 6 + 246 * Math.sin(t * 1.28)];
    { const g = surf(96, 10, (u, v) => { const [r, y] = dome(v); return polar(TAU * u, r, y); }, (u, v) => mul(NAVY, 0.72 - 0.3 * v), { flip: false }); for (let i = 0; i < g.q.length / 2; i++) { const s = g.q[i * 2]; g.q[i * 2] = g.q[i * 2 + 1]; g.q[i * 2 + 1] = s; } roof.put("wood", g); }
    for (let i = 0; i < 24; i++) { const a = (TAU * (i + 0.5)) / 24, big = i % 2 === 0; roof.put("wood", ...Array.from({ length: 10 }, (_, j) => { const [r0, y0] = dome(j / 10), [r1, y1] = dome((j + 1) / 10), p = polar(a, r0 - 4, y0 - 6), q = polar(a, r1 - 4, y1 - 6), Z = G.unit(G.sub(q, p)), X = G.unit(G.cross([0, 1, 0], Z)), Y = G.cross(Z, X), f = flat(); f.beam([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [X, Y, Z], [big ? 7 : 4, big ? 9 : 5, G.len(G.sub(q, p)) / 2 + 0.6], mul(OAK, 0.8), 1, { ends: false }); return f.done(); })); if (big) roof.put("metal", ell(polar(a, R - 20, TOP + 8), [7, 7, 7], BRASS, { nu: 10, nv: 8 })); }
    for (const t of [0.34, 0.66]) { const [r, y] = dome(t); roof.put("wood", ring([0, y - 8, 0], WORLD, r - 6, 5, mul(OAK, 0.76), { nu: 6, nv: 72 })); }
    for (let i = 0; i < 90; i++) { const q = Math.sin(i * 127.1) * 43758.5, w = Math.sin(i * 311.7) * 24634.6, t = 0.1 + 0.8 * (w - Math.floor(w)), [r, y] = dome(t), s = 2 + 2.2 * (i % 3), p = polar((q - Math.floor(q)) * TAU, r - 3, y - 3); roof.put("lamp", ell(p, [s, s, s], mul(light(BRASS, 0.3), 0.42), { nu: 4, nv: 2 })); }
    { const [r, y] = dome(1); roof.put("metal", lathe([0, y, 0], [[r + 2, 10], [r - 6, 8], [r - 6, -8], [r - 2, -14], [r + 8, -12]], BRASS, { nu: 48 })); roof.put("lamp", lathe([0, y + 26, 0], [[0, 4], [r * 0.6, 0], [r + 10, -18]], mul(CREAM, 0.95), { nu: 32 })); }

    /* ---------- the archways: stone blocks round each, a navy band for its bulbs, brass on both edges ---------- */
    const bulbs = [], tubes = [], around = (o, r, k, n) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (i / n); return polar(o.a - Math.cos(t) * o.w * k, r, o.spring + (o.rise + (k - 1) * o.w * R) * Math.sin(t)); }), edging = (o, r, k, w, c, kind = "metal") => put(kind, tube([polar(o.a - o.w * k, r, o.sill), polar(o.a - o.w * k, r, o.spring * 0.6), ...around(o, r, k, 22), polar(o.a + o.w * k, r, o.spring * 0.6), polar(o.a + o.w * k, r, o.sill)], w, c, { nu: 7, nv: 64, caps: false }));
    const band = (o, k0, k1, r, col, kind) => { const f = flat(), n = 22, p = (t, k) => polar(o.a - Math.cos(t) * o.w * k, r, o.spring + (o.rise + (k - 1) * o.w * R) * Math.sin(t)), out = [-Math.sin(o.a), 0, Math.cos(o.a)]; for (let i = 0; i < n; i++) { const a = (Math.PI * i) / n, c = (Math.PI * (i + 1)) / n; f.quad(p(a, k0), p(c, k0), p(c, k1), p(a, k1), col, { out }); } for (const s of [1, -1]) f.quad(polar(o.a + s * o.w * k0, r, o.sill), polar(o.a + s * o.w * k1, r, o.sill), polar(o.a + s * o.w * k1, r, o.spring), polar(o.a + s * o.w * k0, r, o.spring), col, { out }); put(kind, f); };
    cats.forEach((q) => {
        const o = holes.find((h) => h.q === q); band(o, 1, 1.42, R - 12, mul(tint(NAVY, q.tint, 0.12), 0.62), "paint"); edging(o, R - 12, 1, 5, BRASS); edging(o, R - 11, 1.42, 6, mul(OAK, 0.9), "wood"); b.put("lamp", tube(around(o, R - 14, 1.09, 24), 1.5, mul(q.tint, 0.8), { nu: 5, nv: 40, caps: false }));
        const m = q.c.codes.length, reach = Math.min(1, 0.45 + m * 0.055); q.c.codes.forEach((code, i) => { const t = m > 1 ? i / (m - 1) : 0.5, g = Math.PI * (0.5 + (0.5 - t) * reach), s = 1.26, p = polar(o.a + Math.cos(g) * o.w * s, R - 19, o.spring + (o.rise + (s - 1) * o.w * R) * Math.sin(g)); bulbs.push({ code, p, tint: q.tint, a: o.a }); put("metal", ell([p[0] + Math.sin(o.a) * 5, p[1], p[2] - Math.cos(o.a) * 5], [6, 6, 6], mul(BRASS, 0.8), { nu: 10, nv: 6 })); });
        const s = polar(q.a + AW + 0.115, R - 34, 0); put("metal", lathe([s[0], 0, s[2]], [[24, 0], [24, 5], [20, 8], [17, 10], [17, 18], [14, 20], [0, 20]], BRASS, { nu: 24 }), lathe([s[0], 184, s[2]], [[14, 0], [17, 3], [17, 9], [9, 14], [5, 20], [6, 24], [0, 28]], BRASS, { nu: 24 })); for (let i = 0; i < 3; i++) { const e = (TAU * i) / 3; put("metal", tube([[s[0] + 14.4 * Math.sin(e), 18, s[2] + 14.4 * Math.cos(e)], [s[0] + 14.4 * Math.sin(e), 186, s[2] + 14.4 * Math.cos(e)]], 1.1, BRASS, { nu: 5, nv: 1, caps: false })); } tubes.push({ q, x: s[0], z: s[2] });
    });

    /* ---------- the big doors, standing open on the way to the ferry, and a board over them that says so ---------- */
    { const o = holes.find((h) => h.door), n = 9; for (const [k, r, w, c, kind] of [[1.02, R - 6, 9, mul(OAK, 0.85), "wood"], [1.1, R - 5, 6, mul(OAK, 0.62), "wood"], [0.965, R - 7, 3, BRASS, "metal"]]) edging(o, r, k, w, c, kind);
        for (const s of [1, -1]) { const w = o.w * R * 0.97, hinge = polar(s * o.w * 1.02, OUT - 4, 0), turn = -s * o.w / D2R - s * 84, F = turned(WORLD, [0, turn, 0]), P = (x, y, z) => G.at(hinge, F, -s * x, y, z), high = (x) => over(o, clamp(1 - x / w, 0, 1)) - 6, f = flat(), iron = flat(), back = flat(); for (let i = 0; i < n; i++) { const x0 = (i * w) / n, x1 = ((i + 1) * w) / n, xm = (x0 + x1) / 2, h = (high(x0) + high(x1)) / 2; f.beam(P(xm, h / 2 + 1, 0), F, [(x1 - x0) / 2 - 0.5, h / 2, 3.4], mul(tint(OAK, CEDAR, rnd() * 0.6), 0.62 + 0.2 * rnd()), 0.9); }
            for (const y of [34, 128, 186]) for (const z of [4.4, -4.4]) iron.beam(P(w * 0.4, y, z), F, [w * 0.4, 5, 1.2], mul(IRON, 0.9), 0.5); for (const y of [80, 157]) back.beam(P(w / 2, y, -5), F, [w / 2 - 3, 6, 2.6], mul(OAK, 0.58), 0.8); put("wood", f, back); put("metal", iron, ring(P(w - 16, 92, 6.4), turned(F, [90, 0, 0]), 9, 1.8, BRASS, { nu: 6, nv: 24 })); for (const y of [34, 128, 186]) for (let i = 0; i < 5; i++) put("metal", ell(P(w * (0.08 + i * 0.16), y, 5.8), [2, 2, 1.4], mul(IRON, 1.3), { nu: 6, nv: 4 })); }
        // the mat, and a lantern each side
        const mat = flat(); mat.beam([0, 1.2, -R + 74], WORLD, [76, 1.4, 34], mul(rgb("#7C2F2A"), 0.7), 0.6); put("cloth", mat); }
    const lamps = []; for (const a of [o2(0, DOOR.w + 0.1), o2(0, -DOOR.w - 0.1), ...cats.map((q) => o2(q.a, -AW - 0.085))]) { const p = polar(a, R - 30, 196), w = polar(a, R - 4, 206), u = polar(a, R - 30, 214); put("metal", tube([w, polar(a, R - 16, 222), u, p], 2, IRON, { nu: 6, nv: 12 }), ell(w, [5, 9, 5], IRON, { nu: 8, nv: 6 })); b.put("lamp", { ...lantern(b, p, 1.15) }); lamps.push([p[0], p[1] - 27, p[2]]); }
    function o2(a, d) { return a + d; }

    /* ---------- what makes it somebody's place: benches under the windows, plants, a brass telescope, a sea chest ---------- */
    const solid = tubes.map((s) => [s.x, s.z, 24]);
    wins.forEach((o, i) => {
        const f = flat(), F = face(o.a), P = (x, y, z) => G.at(polar(o.a, R - 34, 0), F, x, y, z); for (let j = 0; j < 4; j++) f.beam(P(0, 40, -15 + j * 10), F, [58, 2.6, 4.6], mul(OAK, 0.8 + 0.16 * rnd()), 0.9); for (const s of [1, -1]) { f.beam(P(s * 46, 20, 0), F, [3.6, 19, 17], mul(OAK, 0.66), 1); } f.beam(P(0, 14, 0), F, [44, 3, 3], mul(OAK, 0.6), 0.8); put("wood", f); const c = flat(); c.beam(P(i % 2 ? 26 : -26, 50, -3), turned(F, [-14, 8, 0]), [15, 12, 5], mul([NAVY, rgb("#B23A28"), rgb("#3F7F6A")][i % 3], 0.8), 3.4); put("cloth", c); for (const x of [-34, 0, 34]) { const [px, , pz] = P(x, 0, 0); solid.push([px, pz, 14]); }
        const m = flat(); m.beam(polar(o.a, R + 20, (o.sill + over(o, 0)) / 2), F, [1.8, (over(o, 0) - o.sill) / 2, 2.4], mul(WHITE, 0.9), 0.4); for (const y of [o.sill + 44, o.sill + 88]) m.beam(polar(o.a, R + 20, y), F, [o.w * R, 1.7, 2.2], mul(WHITE, 0.9), 0.4); put("paint", m); edging(o, R - 3, 1.03, 5, mul(OAK, 0.8), "wood");
    });
    const pot = (a) => { const [x, , z] = polar(a, R - 46, 0); put("stone", lathe([x, 0, z], [[17, 0], [21, 4], [24, 30], [27, 34], [27, 40], [23, 40], [22, 35], [0, 35]], mul(rgb("#A5532F"), 0.8), { nu: 22 })); for (let i = 0; i < 13; i++) { const t = i * 2.4, l = 40 + 26 * rnd(), g = surf(2, 7, (u, v) => { const w = (u - 0.5) * 15 * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.06)) ** 0.8, r = l * v * (0.55 + 0.2 * (i % 3)), y = 34 + l * 1.5 * v * (1.15 - 0.62 * v * (0.5 + 0.3 * (i % 3))); return [x + Math.sin(t) * r + Math.cos(t) * w, y - Math.abs(u - 0.5) * 3, z + Math.cos(t) * r - Math.sin(t) * w]; }, (u, v) => mul(tint(rgb("#2F6B34"), rgb("#7FA544"), v * 0.7), 0.7), { round: false }), h = { ...g, p: g.p, n: g.n.map((n) => -n), i: g.i.slice().reverse() }; put("cloth", g, h); } solid.push([x, z, 24]); };
    pot(DOOR.w + 0.24); pot(-DOOR.w - 0.24);
    { const w = wins.filter((q) => near(q.a, 0) < 1).sort((p, q) => near(p.a, 0) - near(q.a, 0))[0], a = w ? w.a : 0.55, base = polar(a, R - 104, 0), F = turned(face(a), [12, 180, 0]), P = (x, y, z) => G.at([base[0], 104, base[2]], F, x, y, z); void w;   // a telescope, looking out toward the water
        for (let i = 0; i < 3; i++) { const e = (TAU * i) / 3 + a; put("wood", tube([[base[0], 98, base[2]], [base[0] + 27 * Math.sin(e), 0, base[2] + 27 * Math.cos(e)]], 2.6, mul(OAK, 0.8), { nu: 8, nv: 2 })); } put("metal", ell([base[0], 99, base[2]], [6, 5, 6], BRASS, { nu: 12, nv: 8 }), tube([P(0, 0, -34), P(0, 0, 4)], 5, BRASS, { nu: 16, nv: 1 }), tube([P(0, 0, 0), P(0, 0, 46)], 7, mul(BRASS, 0.9), { nu: 18, nv: 1 }), tube([P(0, 0, 44), P(0, 0, 56)], 9, BRASS, { nu: 18, nv: 1 }), tube([P(0, 0, -40), P(0, 0, -32)], 6.6, mul(IRON, 1.1), { nu: 14, nv: 1 })); solid.push([base[0], base[2], 26]); }

    /* ---------- the great lamp, hung from the open top so the whole floor under it is clear: you walk into your own light. And the dial in the floor where its light lands ---------- */
    put("metal", lathe([0, HANG + 118, 0], [[60, 0], [66, 3], [66, 8], [62, 14], [52, 20], [40, 36], [24, 44], [16, 48], [9, 60], [12, 64], [12, 70], [7, 76], [0, 78]], BRASS, { nu: 48 }), lathe([0, HANG - 13, 0], [[0, -26], [5, -24], [8, -18], [5, -13], [12, -10], [30, -5], [54, 0], [63, 3], [64, 8], [58, 13], [0, 13]], BRASS, { nu: 48 }));
    for (let i = 0; i < 8; i++) { const p = polar((TAU * i) / 8 + 0.3, 60, 0); put("metal", tube([[p[0], HANG - 4, p[2]], [p[0], HANG + 120, p[2]]], 2, mul(BRASS, 0.9), { nu: 8, nv: 1, caps: false })); } for (const y of [HANG + 30, HANG + 84]) put("metal", ring([0, y, 0], WORLD, 60, 1.6, mul(BRASS, 0.85), { nu: 6, nv: 48 }));
    for (let i = 0; i < 3; i++) { const a = (TAU * i) / 3 + 0.4, [r, y] = dome(0.99), p = polar(a, r - 4, y - 10), q = polar(a, 48, HANG + 134), n = 22; for (let j = 0; j < n; j++) { const c = G.lerp(q, p, (j + 0.5) / n), Y = G.unit(G.sub(p, q)), F = G.frameOf(Y, [Math.cos(a), 0, Math.sin(a)]), l = G.len(G.sub(p, q)) / n; roof.put("metal", ring(c, j % 2 ? [F[0], F[2], F[1]] : [F[2], F[0], F[1]], l * 0.42, 1.5, mul(IRON, 1.4), { nu: 4, nv: 10, rz: 1.5 })); } }
    put("stone", lathe([0, 0, 0], [[132, -2], [132, 2.4], [130, 3.4], [122, 3.6], [122, 1.6], [106, 1.6], [106, 3.6], [100, 3.8], [0, 3.8]], (u, v) => mul(tint(STONE, WHITE, 0.4), 0.86), { nu: 80 })); put("smooth", lathe([0, 3.2, 0], [[101, 0], [100, 1.2], [97, 1.2], [96, 0]], BRASS, { nu: 72 })); for (let i = 0; i < 8; i++) { const a = (TAU * i) / 8, l = i % 2 ? 60 : 92, f = flat(), up = { out: [0, 1, 0] }, p = polar(a, l, 4.3), q = polar(a, 0, 4.3), s = polar(a - 0.4, 24, 4.3), t = polar(a + 0.4, 24, 4.3); f.quad(q, p, s, s, mul(light(BRASS, 0.12), 1.05), up).quad(q, t, p, p, mul(BRASS, 0.6), up); put("smooth", f); }

    /* ---------- the board over the doors ---------- */
    const uv = names.put(720, 130, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 72px 'Bricolage Grotesque','Instrument Sans',system-ui,sans-serif"; g.shadowColor = "#F2B33D"; g.shadowBlur = 18; g.fillStyle = "#FFE2A0"; g.fillText("Ferry to town", w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = "#FFF6E0"; g.fillText("Ferry to town", w / 2, h / 2 + 4); });
    const board = (() => { const f = flat(), w = 118, h = (w * 130) / 720, y = over(DOOR, 0) + 26 + h, z = -R + 12; f.beam([0, y, z - 4], WORLD, [w + 5, h + 5, 3.4], mul(OAK, 0.7), 1.4); put("wood", f); const q = flat(); q.quad([-w, y - h, z + 0.4], [w, y - h, z + 0.4], [w, y + h, z + 0.4], [-w, y + h, z + 0.4], [1, 1, 1], { out: [0, 0, 1] }); const g = q.done(); [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]].forEach((p, j) => { g.t[j * 2] = p[0]; g.t[j * 2 + 1] = p[1]; }); return g; })();

    const meshes = [], hang = (g, m) => { const x = S.mesh(g, m); x.frustumCulled = false; x.renderOrder = -5; group.add(x); meshes.push(x); return x; };   // first, so the world behind its walls costs nothing indoors(b.by.solid, 0.62); indoors(roof.by.solid, 0.4);
    hang(b.solid(), S.solid); hang(b.lamp(), S.lamp); const lid = [hang(roof.solid(), S.solid), hang(roof.lamp(), S.lamp)]; const paint = S.paint(names.tex(), 0.8); hang(board, paint);
    const shine = halos(bulbs.length + tubes.length * 2 + lamps.length + 12); group.add(shine.x); ends.push(shine.end);
    const cone = (() => {   // the light coming down: brightest up by the lamp, nothing at the floor's edge
        const g = new T.BufferGeometry(), m = 40, P = [], U = [], Ix = []; for (let i = 0; i <= m; i++) { const a = (TAU * i) / m; P.push(...polar(a, 30, HANG - 14), ...polar(a, 124, 3)); U.push(0, 1); if (i < m) { const k = i * 2; Ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("v", new T.Float32BufferAttribute(U, 1)); g.setIndex(Ix);
        const mt = new T.ShaderMaterial({ uniforms: { k: { value: 0.2 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "attribute float v;varying float q;varying vec3 w,n;void main(){q=v;w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(vec3(position.x,40.,position.z));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: "varying float q;varying vec3 w,n;uniform float k;void main(){vec3 e=normalize(cameraPosition-w);float f=pow(abs(dot(normalize(n),e)),1.6);gl_FragColor=vec4(vec3(1.,.8,.46)*k*f*pow(1.-q,1.3),1.);\n#include <colorspace_fragment>\n}" }), x = new T.Mesh(g, mt); x.frustumCulled = false; x.renderOrder = 4; ends.push(() => { g.dispose(); mt.dispose(); }); group.add(x); return x;
    })();

    /* ---------- what changes with the student: the bulbs, how full the tubes are, the lamp and its gauge ---------- */
    let own = []; const cy = HANG + 56;
    function refresh() {
        own.forEach((x) => { group.remove(x); x.geometry.dispose(); }); const L = bag(), Q = bag(), full = new Map(share().map((s) => [s.id, s.lit])), r = ready();
        bulbs.forEach((q) => { const g = STATES.indexOf(state(q.code).st), ball = (c, k = 1) => ell(q.p, [8.4, 8.4, 8.4], mul(c, k), { nu: 12, nv: 9 }); if (g <= 0) L.put("glass", ball(UNLIT, 0.6)); else Q.put("lamp", ball(g === 1 ? q.tint : g === 2 ? q.tint : tint(q.tint, PALE, 0.5), g === 1 ? 0.42 : g === 2 ? 0.75 : 1)); });
        tubes.forEach((s) => { const v = full.get(s.q.c.id) || 0, h = 164 * v; if (h > 1) Q.put("lamp", lathe([s.x, 20, s.z], [[11, 0], [11, Math.max(0, h - 3)], [8, h], [0, h]], (u, w) => mul(tint(s.q.tint, PALE, 0.3 * w), 0.6 + 0.35 * w), { nu: 18 })); L.put("glass", lathe([s.x, 20 + h, s.z], [[11.5, 0], [11.5, 164 - h]], mul(UNLIT, 0.55), { nu: 18 })); for (const t of [0.25, 0.5, 0.75]) L.put("metal", ring([s.x, 20 + 164 * t, s.z], WORLD, 13, 1.4, BRASS, { nu: 5, nv: 24 })); });
        Q.put("lamp", ell([0, cy, 0], [15 + 22 * r, 20 + 30 * r, 15 + 22 * r], tint(GOLD, PALE, 0.35 + 0.4 * r), { nu: 24, nv: 16 })); for (let i = 0; i < 7; i++) { const y = HANG + 8 + i * 16, on = i / 7 < r, g = ring([0, y, 0], WORLD, 50 - 0.9 * Math.pow(i - 3, 2), 3.4, on ? tint(GOLD, GLASS, 0.5) : mul(UNLIT, 0.7), { nu: 8, nv: 56 }); if (on) Q.put("lamp", g); else L.put("glass", g); }
        L.put("smooth", ring([0, 2.4, 0], WORLD, 114, 6, mul(NAVY, 0.7), { nu: 8, nv: 96 })); if (r > 0.005) Q.put("lamp", ring([0, 3.4, 0], WORLD, 114, 6.4, tint(GOLD, PALE, 0.2), { nu: 8, nv: 96, from: 0, to: Math.min(359.9, 360 * r) }));
        cone.material.uniforms.k.value = 0.05 + 0.09 * r; indoors(L.by.solid, 0.7); own = [hang(L.solid(), S.solid), hang(Q.lamp(), S.lamp)];
        let i = 0; const H = (x, y, z, s, c) => shine.put(i++, x, y, z, s * K, c);
        bulbs.forEach((q) => { const g = STATES.indexOf(state(q.code).st); H(q.p[0] * 0.97, q.p[1], q.p[2] * 0.97, g < 2 ? 0 : g === 2 ? 34 : 54, mul(q.tint, g === 3 ? 0.4 : 0.2)); });
        tubes.forEach((s) => { const v = full.get(s.q.c.id) || 0; H(s.x, 24 + 164 * v, s.z, 40 + 60 * v, mul(s.q.tint, v ? 0.3 : 0)); H(s.x, 30 + 80 * v, s.z, 110 * v, mul(s.q.tint, 0.12)); });
        lamps.forEach((p) => H(p[0] * 0.98, p[1], p[2] * 0.98, 80, mul(WARM, 0.22))); H(0, cy, 0, 230 + 260 * r, mul(WARM, 0.2 + 0.24 * r)); H(0, cy, 0, 100 + 110 * r, mul(rgb("#FFE2A8"), 0.25 + 0.25 * r)); shine.done();
    }

    /* ---------- walking round in it ---------- */
    const ME = 20, EDGE = R - 44, ground = { slide(p, dx, dz) { const k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let i = 0; i < k; i++) { p.x += dx / k; p.z += dz / k; for (const [x, z, r] of solid) { const ex = p.x - x, ez = p.z - z, d = Math.hypot(ex, ez), q = r + ME; if (d < q) { p.x = x + (ex / (d || 1)) * q; p.z = z + (ez / (d || 1)) * q; } } const d = Math.hypot(p.x, p.z); if (d > EDGE) { p.x *= EDGE / d; p.z *= EDGE / d; } } return p; } };
    const doors = cats.map((q) => { const p = polar(q.a, R - 70, 0); return { kind: "door", cat: q.c.id, x: p[0], z: p[2] }; }), exit = { x: 0, z: -(R - 70) };
    return {
        R, group, lid, ground, refresh, solid, doors, exit, /** Facing in, with the open doors and the landing behind them. */ start: { x: 0, z: -146, yaw: 0 }, lights: [[0, HANG - 30, 0, 0.5, true], ...lamps.map((p) => [p[0] * 0.94, p[1], p[2] * 0.94, 0.42])],
        near(x, z) { const d = doors.find((q) => Math.hypot(q.x - x, q.z - z) < 92); if (d) return { kind: "door", cat: d.cat }; if (Math.hypot(x - exit.x, z - exit.z) < 112) return { kind: "out" }; return Math.hypot(x, z) < 150 ? { kind: "core" } : null; },
        tap(ray, hit) { const { o, v } = ray; for (const d of [...doors, exit]) { const t = (d.x - o.x) * v.x + (100 - o.y) * v.y + (d.z - o.z) * v.z; if (t > 0 && Math.hypot(o.x + v.x * t - d.x, (o.y + v.y * t - 100) * 0.8, o.z + v.z * t - d.z) < 110) return [d.x, d.z]; } const r = Math.hypot(hit.x, hit.z); return r > R - 40 ? null : [hit.x, hit.z]; },
        labels(cam, V, W, H) { const l = []; const see = (p, o) => { V.set(p[0] * K, p[1] * K + LIFT, p[2] * K); const d = Math.hypot(V.x - cam.position.x, V.z - cam.position.z) / K; V.project(cam); if (V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1) l.push(Object.assign(o, { x: ((V.x + 1) / 2) * W, y: ((1 - V.y) / 2) * H, d })); }; cats.forEach((q) => see(polar(q.a, R - 14, SPRING + RISE + 74), { cat: q.c.id, tint: q.c.tint })); see([0, HANG + 52, 0], { core: true }); return l; },
        /** Everything here, for the moment the light in it is worked out: nothing hides the room from the sun but its own walls. */
        air: [shine.x, cone], end() { void still; ends.forEach((f) => f()); },
    };
}
void POST;

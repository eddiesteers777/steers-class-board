/* Mock-up only (Dec 23 2026, never hosted): the Main Lobby from outside, the grandest building in the proposed town (tools/hub/world-mock/layout.js LOBBY).
   Made of the Arcade's own parts and paint (js/coastLand.js building(): lapped boards, white columns and trim, cut stone, a slate roof, brass and bulbs), only more of them:
   a portico of six columns on a podium, the name in lights in its frieze, warm windows on two floors, a hipped roof, and a clock tower with the ring anchor on its faces.
   Its front door is at 0, 0 facing +z. lobby(o) -> a kit (bits.js) on the town's own map, plus { rooms } for S.rooms() and { plants } for createPlants. */
import * as G from "/js/shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, place } from "/js/coastSkin.js?v=2";
import { kit, wall, lapped, pic, wpic, lampPost, flagpole, WHITE, STONE, COOL, SAND, NAVY, BRASS, IRON, WARM, CREAM, dice, lantern, bulbs } from "./bits.js";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, mixN, lerp, sub } = G;

export const L = { X0: -460, X1: 460, ZF: -50, ZB: -700, H: 330, PX: 200, POD: 18, COLZ: 88, TOWER: { x: 0, z: -200, r: 80 } };

/** uv: { name, banner, clock, door } on the picture sheet. Gives back a kit. */
export function lobby(uv, o = {}) {
    const k = kit(), rnd = dice(19), paint = flat(), trim = flat(), stone = flat(), metal = flat(), wood = flat(), { X0, X1, ZF, ZB, H, PX, POD, COLZ } = L, rooms = [], plants = [];
    const wallC = mul(rgb("#22427E"), 0.8), deepC = mul(rgb("#16306A"), 0.9), slate = rgb("#4A5470"), cream = rgb("#F1E9DA");
    const T = (x0, y0, z0, x1, y1, z1, c = WHITE, e = 0.8, f = trim) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], c, e);
    const FRONT = wall([0, 0, ZF], [1, 0, 0], [0, 0, 1]), PAV = wall([0, 0, 0], [1, 0, 0], [0, 0, 1]), EAST = wall([X1, 0, 0], [0, 0, -1], [1, 0, 0]), WEST = wall([X0, 0, 0], [0, 0, 1], [-1, 0, 0]), BACK = wall([0, 0, ZB], [-1, 0, 0], [0, 0, -1]);
    /** A window in wall W: a centre, a width, from y0 to y1. The room behind it is the lobby's own picture (S.rooms), framed like the Arcade's. */
    const win = (W, a, w, y0, y1, arch = false) => {
        const a0 = a - w / 2, a1 = a + w / 2, n = W.out, at = (x, y, d) => W.pt(x, y, d), B = (x0, yy0, d0, x1, yy1, d1, c = WHITE, e = 0.8) => W.box(trim, x0, yy0, d0, x1, yy1, d1, c, e);
        rooms.push({ at: [at(a0, y0, -4), at(a1, y0, -4), at(a1, y1, -4), at(a0, y1, -4)], n, pic: [0, 0, 1, 1], span: n[2] ? [W.pt(a, 0, 0)[0] - 260, W.pt(a, 0, 0)[0] + 260, -10, 360] : [W.pt(a, 0, 0)[2] - 260, W.pt(a, 0, 0)[2] + 260, -10, 360], deep: 90, lit: 2.4 });
        B(a0 - 10, y0 - 7, -5, a1 + 10, y0, 11); B(a0 - 7, y0 - 15, -1, a1 + 7, y0 - 7, 6, mul(WHITE, 0.92)); for (const x of [a0 - 4.5, a1 + 4.5]) B(x - 4.6, y0, -5, x + 4.6, y1, 7);
        B(a0 - 10, y1, -5, a1 + 10, y1 + 9, 7); B(a0 - 14, y1 + 9, -4, a1 + 14, y1 + 13, 11); if (arch) { B(a0 - 6, y1 + 13, -4, a1 + 6, y1 + 26, 8, mul(WHITE, 0.96)); B(a - 9, y1 + 13, -4, a + 9, y1 + 30, 10, cream); }
        const m = Math.max(2, Math.round(w / 30)); for (let i = 1; i < m; i++) { const x = mixN(a0, a1, i / m); B(x - 1.1, y0, -5, x + 1.1, y1, -1.5, WHITE, 0.4); } for (const f of [0.38, 0.7]) { const y = mixN(y0, y1, f); B(a0, y - 1.1, -5, a1, y + 1.1, -1.5, WHITE, 0.4); }
        const c = W.pt(a, (y0 + y1) / 2, 16); k.shines.push([c[0], c[1], c[2], Math.min(130, w * 1.6), mul(WARM, 0.08)]);
    };
    const holes = (list) => (y0, y1) => list.filter(([, , b0, b1]) => y1 > b0 - 4 && y0 < b1 + 4).map(([a0, a1]) => [a0, a1]).sort((p, q) => p[0] - q[0]);

    /* ---------- the walls: lapped navy boards, two floors of windows ---------- */
    const G1 = [40, 168], G2 = [206, 296], wins = [[-394, 70], [-272, 70], [272, 70], [394, 70]], frontHoles = wins.flatMap(([a, w]) => [[a - w / 2, a + w / 2, ...G1], [a - w / 2, a + w / 2, ...G2]]);
    lapped(paint, X0, -PX, 14, H - 20, wallC, FRONT.pt, [0, 0, 1], rnd, holes(frontHoles.filter(([a]) => a < 0))); lapped(paint, PX, X1, 14, H - 20, wallC, FRONT.pt, [0, 0, 1], rnd, holes(frontHoles.filter(([a]) => a > 0)));
    wins.forEach(([a, w]) => { win(FRONT, a, w, ...G1); win(FRONT, a, w, ...G2); });
    const sideWins = [-150, -300, -450, -600].map((z) => [z, 76]);   // along the sides, from the front
    for (const [W, s] of [[EAST, 1], [WEST, -1]]) { const A = (z) => (s > 0 ? -z : z), list = sideWins.flatMap(([z, w]) => [[A(z) - w / 2, A(z) + w / 2, ...G1], [A(z) - w / 2, A(z) + w / 2, ...G2]]); const lo = Math.min(A(ZF), A(ZB)), hi = Math.max(A(ZF), A(ZB)); lapped(paint, lo, hi, 14, H - 20, wallC, W.pt, W.out, rnd, holes(list), 18); sideWins.forEach(([z, w]) => { win(W, A(z), w, ...G1); win(W, A(z), w, ...G2); }); }
    lapped(paint, -X1, -X0, 14, H - 20, wallC, BACK.pt, [0, 0, -1], rnd, undefined, 36);
    // the pavilion in the middle, brought forward to the door: taller, its own windows either side of the door
    const DOOR = [-70, 70, POD, POD + 240], pw = [[-140, 60], [140, 60]], pavHoles = [DOOR, ...pw.flatMap(([a, w]) => [[a - w / 2, a + w / 2, 44, 230], [a - w / 2, a + w / 2, 262, 300]])];
    lapped(paint, -PX, PX, POD, 380, deepC, PAV.pt, [0, 0, 1], rnd, holes(pavHoles)); pw.forEach(([a, w]) => { win(PAV, a, w, 44, 230, true); win(PAV, a, w, 262, 300); });
    for (const s of [1, -1]) lapped(paint, ZF, 0, POD, 380, deepC, (z, y, d) => [s * PX + s * d, y, z], [s, 0, 0], rnd, undefined, 18);
    // pilasters at the corners and between the windows: a base, a shaft with a sunk panel, a cap
    const pil = (W, a, top, d0 = -2) => { const B = (x0, y0, e0, x1, y1, e1, c = WHITE, e = 1) => W.box(trim, x0, y0, e0, x1, y1, e1, c, e); B(a - 13, 0, d0, a + 13, 18, 13, mul(WHITE, 0.95), 1.2); B(a - 9.6, 18, d0, a + 9.6, top - 14, 8); for (const s of [1, -1]) B(a + s * 6.4 - 2.4, 30, 7, a + s * 6.4 + 2.4, top - 26, 10, WHITE, 0.6); B(a - 11.4, top - 14, d0, a + 11.4, top - 8, 11); B(a - 13, top - 8, d0, a + 13, top, 14, WHITE, 1.2); };
    for (const a of [-452, -335, 335, 452]) pil(FRONT, a, H - 22); for (const a of [-PX + 8, PX - 8]) pil(PAV, a, 300, 0);
    for (const [W, s] of [[EAST, 1], [WEST, -1]]) for (const z of [-75, -225, -375, -525, -680]) pil(W, s > 0 ? -z : z, H - 22);
    // stone at the foot of every wall, a band between the floors, the cornice with brackets, the eaves
    for (const [W, a0, a1] of [[FRONT, X0 - 6, -PX], [FRONT, PX, X1 + 6], [EAST, -ZF, -ZB + 6], [WEST, ZB - 6, ZF], [BACK, -X1 - 6, -X0 + 6]]) { for (let x = a0; x < a1 - 1;) { const e = Math.min(a1, x + 36 + rnd() * 30); W.box(stone, x + 0.2, -60, -2, e - 0.2, 14, 7, mul(tint(STONE, COOL, rnd() * 0.6), 0.75 + 0.2 * rnd()), 1); x = e; } W.box(stone, a0, 14, -2, a1, 17, 8.6, mul(STONE, 1.02), 1); W.box(trim, a0, 183, -1, a1, 189, 6, WHITE, 0.8); }
    for (const [y0, y1, d] of [[H - 20, H - 6, 7], [H - 6, H - 2, 10], [H + 6, H + 13, 27], [H + 13, H + 17, 30]]) { T(X0 - d, y0, ZF - 3, X1 + d, y1, ZF + d); T(X0 - d, y0, ZB - d, X0 + 2, y1, ZF - 3); T(X1 - 2, y0, ZB - d, X1 + d, y1, ZF - 3); T(X0 + 2, y0, ZB - d, X1 - 2, y1, ZB + 2); }
    T(X0 - 9, H - 2, ZF - 3, X1 + 9, H + 6, ZF + 9, mul(WHITE, 0.9)); T(X0 - 9, H - 2, ZB - 9, X0 + 2, H + 6, ZF - 3, mul(WHITE, 0.9)); T(X1 - 2, H - 2, ZB - 9, X1 + 9, H + 6, ZF - 3, mul(WHITE, 0.9)); T(X0 + 2, H - 2, ZB - 9, X1 - 2, H + 6, ZB + 2, mul(WHITE, 0.9));
    for (let x = X0 + 4; x < X1; x += 21) { if (Math.abs(x) < PX + 6) continue; T(x - 3.2, H - 2, ZF + 8, x + 3.2, H + 6, ZF + 24, mul(WHITE, 0.96), 0.9); }
    for (const s of [1, -1]) for (let z = ZB + 10; z < ZF; z += 21) T(s * X1 + (s > 0 ? 8 : -24), H - 2, z - 3.2, s * X1 + (s > 0 ? 24 : -8), H + 6, z + 3.2, mul(WHITE, 0.96), 0.9);

    /* ---------- the roof: slate, hipped, gold along its ridges ---------- */
    { const e = 26, y = H + 17, r0 = [X0 - e, y, ZF + e], r1 = [X1 + e, y, ZF + e], r2 = [X1 + e, y, ZB - e], r3 = [X0 - e, y, ZB - e], zc = (ZF + ZB) / 2, half = (ZF - ZB) / 2 + e, top = y + half * 0.52, ra = [X0 - e + half, top, zc], rb = [X1 + e - half, top, zc], roof = flat(), at0 = { at: [0, 0] };
        const slope = (p, q, s, t, out) => { const n = 6, h = Math.hypot(...sub(lerp(p, q, 0.5), lerp(t, s, 0.5))); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, P = [lerp(p, t, a), lerp(q, s, a), lerp(q, s, c), lerp(p, t, c)], w0 = Math.hypot(...sub(P[1], P[0])) / 2, w1 = Math.hypot(...sub(P[2], P[3])) / 2; roof.quad(...P, slate, { out, ...at0 }); roof.fix = (roof.fix || []).concat([[-w0, a * h], [w0, a * h], [w1, c * h], [-w1, c * h]]); } };
        slope(r0, r1, rb, ra, [0, 1, 1]); slope(r2, r3, ra, rb, [0, 1, -1]); slope(r1, r2, rb, rb, [1, 1, 0]); slope(r3, r0, ra, ra, [-1, 1, 0]); { const g = roof.done(); for (let i = 0; i < roof.fix.length; i++) { g.q[i * 2] = roof.fix[i][0]; g.q[i * 2 + 1] = roof.fix[i][1]; } k.b.put("shingle", g); }
        for (const [p, q] of [[ra, rb], [r0, ra], [r1, rb], [r2, rb], [r3, ra]]) k.b.put("metal", tube([[p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]]], 3, mul(BRASS, 0.9), { nu: 8, nv: 4 })); for (const p of [ra, rb]) k.b.put("metal", lathe([p[0], p[1], p[2]], [[4, 0], [4, 4], [2, 7], [5, 12], [5, 17], [1.6, 21], [0.8, 34], [0, 36]], BRASS, { nu: 14 }));
        T(X0 - e, y - 4, ZB - e, X1 + e, y - 1, ZF + e, mul(cream, 0.75), 0); }

    /* ---------- the portico: a podium and steps, six columns, the name in lights in the frieze, a balustrade ---------- */
    const PW = 284, pz0 = ZF, pz1 = COLZ + 22;
    T(-PW - 14, -30, 0, PW + 14, POD, pz1 + 12, mul(STONE, 1.02), 1.2, stone); T(-PW - 14, -30, ZF, -PX, POD, 0, mul(STONE, 0.98), 1.2, stone); T(PX, -30, ZF, PW + 14, POD, 0, mul(STONE, 0.98), 1.2, stone);
    for (let i = 0; i < 2; i++) T(-PW + 30 + i * 12, -10, pz1 + 12, PW - 30 - i * 12, POD - 6 - i * 6, pz1 + 28 + i * 16, mul(STONE, 1.06 - i * 0.04), 1, stone);
    for (let x = -PW - 14; x < PW + 14;) { const e = Math.min(PW + 14, x + 44 + rnd() * 20); T(x + 0.3, POD - 0.4, 1, e - 0.3, POD + 0.5, pz1 + 11, mul(tint(STONE, rnd() > 0.5 ? SAND : COOL, 0.4 * rnd()), 0.86 + 0.2 * rnd()), 0.5, stone); x = e; }
    const cols = [-248, -160, -72, 72, 160, 248], CT = 304; k.solid.push(...cols.map((x) => [x, COLZ, 20]));
    for (const x of cols) { T(x - 19, POD, COLZ - 19, x + 19, POD + 9, COLZ + 19, mul(WHITE, 0.94), 1.2); k.b.put("paint", lathe([x, POD + 9, COLZ], [[17.5, 0], [17.5, 2.5], [16, 5.5], [15, 8], [14.6, 10], [14.2, 60], [13.4, 200], [12.6, CT - POD - 30], [13.2, CT - POD - 28], [15.6, CT - POD - 24], [18, CT - POD - 18], [18.4, CT - POD - 15]], WHITE, { nu: 32, wav: (q, v) => (v > 0.08 && v < 0.9 ? 1 + 0.028 * Math.cos(q * 24) : 1) })); T(x - 20, CT - 6, COLZ - 20, x + 20, CT, COLZ + 20, WHITE, 1); }
    // the beams over them: architrave, frieze, cornice with teeth, round three sides; a coffered ceiling under it
    for (const [y0, y1, d] of [[CT, CT + 14, 18], [CT + 14, CT + 70, 14], [CT + 70, CT + 76, 22], [CT + 76, CT + 84, 26]]) { T(-PW - d, y0, COLZ - d, PW + d, y1, COLZ + d); for (const s of [1, -1]) T(s * PW - d, y0, pz0 - 2, s * PW + d, y1, COLZ - d, WHITE); }
    for (let x = -PW - 12; x <= PW + 12; x += 13) T(x - 2.6, CT + 64, COLZ + 14, x + 2.6, CT + 70, COLZ + 20, mul(WHITE, 0.95), 0.4);
    T(-PW, CT - 2, pz0, PW, CT + 2, COLZ, mul(WHITE, 0.9), 0); for (const x of [-PW + 4, -116, 0, 116, PW - 4]) T(x - 5, CT - 12, pz0, x + 5, CT - 1, COLZ - 14, mul(WHITE, 0.96), 0.6); for (const z of [-20, 30]) T(-PW, CT - 12, z - 5, PW, CT - 1, z + 5, mul(WHITE, 0.96), 0.6);
    T(-PW - 10, CT + 80, pz0 - 14, PW + 10, CT + 84, COLZ + 10, mul(STONE, 0.7), 0, stone); T(-PW, CT, pz0 - 14, PW, CT + 84, pz0 - 4, WHITE, 0.8);
    // the name in lights, set into the frieze
    { const z = COLZ + 14, y = CT + 42, w = 330, h = 34; T(-w / 2 - 12, y - h / 2 - 7, z - 2, w / 2 + 12, y + h / 2 + 7, z + 2.4, mul(NAVY, 0.6), 1.2); for (const [a, c, d, e] of [[-w / 2 - 16, -w / 2 - 10, -h / 2 - 10, h / 2 + 10], [w / 2 + 10, w / 2 + 16, -h / 2 - 10, h / 2 + 10], [-w / 2 - 16, w / 2 + 16, h / 2 + 7, h / 2 + 10], [-w / 2 - 16, w / 2 + 16, -h / 2 - 10, -h / 2 - 7]]) T(a, y + d, z - 2, c, y + e, z + 4.4, BRASS, 1, metal);
        pic(k.faces, uv.name, [-w / 2, y - h / 2, z + 2.8], [w / 2, y - h / 2, z + 2.8], [w / 2, y + h / 2, z + 2.8], [-w / 2, y + h / 2, z + 2.8], [0, 0, 1]); for (let i = 0; i <= 30; i++) for (const s of [1, -1]) k.b.put("lamp", ell([-w / 2 - 5 + ((w + 10) * i) / 30, y + s * (h / 2 + 5), z + 3.6], [2.1, 2.1, 2.1], i % 2 ? WARM : CREAM, { nu: 8, nv: 6 })); k.shines.push([0, y, z + 30, 360, mul(BRASS, 0.16)]); k.lights.push([0, y - 40, z + 60, 0.7]); }
    // the balustrade on top, round the front and the sides
    { const y0 = CT + 84, yt = CT + 110, run = (a, b) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 13); for (let i = 0; i <= n; i++) { const p = lerp(a, b, i / n); k.b.put("paint", lathe([p[0], y0 + 3, p[2]], [[4, 0], [4.5, 3], [2.6, 7], [4.6, 13], [3.4, 18], [2.4, 21], [4, 22]], WHITE, { nu: 10 })); } };
        run([-PW, 0, COLZ + 10], [PW, 0, COLZ + 10]); for (const s of [1, -1]) run([s * PW, 0, pz0 + 4], [s * PW, 0, COLZ + 4]); T(-PW - 4, y0, COLZ + 5, PW + 4, y0 + 3, COLZ + 15); T(-PW - 6, yt - 3, COLZ + 4, PW + 6, yt, COLZ + 16); for (const s of [1, -1]) { T(s * PW - 6, yt - 3, pz0, s * PW + 6, yt, COLZ + 16); T(s * PW - 5, y0, pz0, s * PW + 5, y0 + 3, COLZ + 10); }
        for (const x of [-PW, -116, 116, PW]) { T(x - 9, y0, COLZ + 1, x + 9, yt + 4, COLZ + 19, WHITE, 1); k.b.put("paint", lathe([x, yt + 4, COLZ + 10], [[6, 0], [7, 3], [6, 6], [2.4, 8], [3.4, 11], [0, 14]], WHITE, { nu: 12 })); } }

    /* ---------- the doors: a white surround, two leaves of glass, a fanlight over them, a lantern on each side ---------- */
    { const [a0, a1, y0, y1] = DOOR, top = y0 + 192; T(a0 - 22, y0, -3, a0, y1 + 16, 12, WHITE, 1.2); T(a1, y0, -3, a1 + 22, y1 + 16, 12, WHITE, 1.2); T(a0 - 28, y1 + 16, -3, a1 + 28, y1 + 30, 16, WHITE, 1.2); T(a0 - 34, y1 + 30, -3, a1 + 34, y1 + 35, 20, WHITE, 1); T(-12, y1 + 6, -3, 12, y1 + 34, 18, cream, 1);
        T(a0, top, -6, a1, top + 8, 2, WHITE, 0.6); for (const x of [a0 + 1, a1 - 1]) T(x - 1.4, y0, -7, x + 1.4, y1, 1, BRASS, 0.3, metal); T(a0, y1 - 1.5, -7, a1, y1, 1, BRASS, 0.3, metal);
        const leaf = (x0, x1) => { const f = trim; f.beam([(x0 + x1) / 2, (y0 + top) / 2, -9], WORLD, [(x1 - x0) / 2, (top - y0) / 2, 2.2], deepC, 0.6); for (const [p, q, r, s] of [[x0, x0 + 8, y0, top], [x1 - 8, x1, y0, top], [x0, x1, y0, y0 + 40], [x0, x1, top - 10, top], [x0, x1, 104, 112]]) T(p, r, -8, q, s, -5.4, mul(deepC, 1.25), 0.6); };
        leaf(a0, -1); leaf(1, a1); T(-1.2, y0, -9, 1.2, top, -4.6, BRASS, 0.3, metal);
        rooms.push({ at: [[a0 + 8, y0 + 40, -6.3], [-9, y0 + 40, -6.3], [-9, 104, -6.3], [a0 + 8, 104, -6.3]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-150, 150, -10, 300], deep: 140, lit: 2.6 }, { at: [[9, y0 + 40, -6.3], [a1 - 8, y0 + 40, -6.3], [a1 - 8, 104, -6.3], [9, 104, -6.3]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-150, 150, -10, 300], deep: 140, lit: 2.6 });
        rooms.push({ at: [[a0 + 8, 112, -6.3], [-9, 112, -6.3], [-9, top - 10, -6.3], [a0 + 8, top - 10, -6.3]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-150, 150, -10, 300], deep: 140, lit: 2.6 }, { at: [[9, 112, -6.3], [a1 - 8, 112, -6.3], [a1 - 8, top - 10, -6.3], [9, top - 10, -6.3]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-150, 150, -10, 300], deep: 140, lit: 2.6 });
        rooms.push({ at: [[a0, top + 8, -6], [a1, top + 8, -6], [a1, y1, -6], [a0, y1, -6]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-150, 150, -10, 300], deep: 140, lit: 2.8 }); for (let i = 1; i < 6; i++) { const x = mixN(a0, a1, i / 6); T(x - 1, top + 8, -6, x + 1, y1, -3, WHITE, 0.3); }
        for (const x of [-46, 46]) { k.b.put("metal", tube([[x, y0 + 66, -8], [x, y0 + 66, -3], [x, y0 + 112, -3], [x, y0 + 112, -8]], 1.4, BRASS, { nu: 6, nv: 6, caps: false })); }
        for (const s of [1, -1]) { const x = s * 112, y = 150; k.b.put("metal", tube([[x, y + 8, 1], [x, y + 16, 7], [x, y + 17, 14], [x, y + 11, 17]], 1.2, IRON, { nu: 7, nv: 12 })); const g = lantern(k.b, [x, y + 12, 17], 1); k.b.put("lamp", { ...g, c: g.c.map((_, i) => WARM[i % 3]) }); k.shines.push([x, y - 8, 22, 70, mul(WARM, 0.3), 10]); }
        k.shines.push([0, 150, 40, 260, mul(WARM, 0.1)]); k.lights.push([0, 170, 60, 0.9]); }
    // the banner over the doors for what the class is doing now: "Join live notes"
    if (o.banner !== false) { const z = 48, y = 262, w = 178, h = 46; k.b.put("lamp", tube([[-w / 2 - 6, y - h / 2 - 4, z], [w / 2 + 6, y - h / 2 - 4, z]], 1.6, WARM, { nu: 6, nv: 2 }), tube([[-w / 2 - 6, y + h / 2 + 4, z], [w / 2 + 6, y + h / 2 + 4, z]], 1.6, WARM, { nu: 6, nv: 2 }));
        T(-w / 2 - 6, y - h / 2 - 4, z - 3, w / 2 + 6, y + h / 2 + 4, z - 0.6, mul(NAVY, 0.5), 0.6); pic(k.faces, uv.banner, [-w / 2, y - h / 2, z + 0.4], [w / 2, y - h / 2, z + 0.4], [w / 2, y + h / 2, z + 0.4], [-w / 2, y + h / 2, z + 0.4], [0, 0, 1]); for (const s of [1, -1]) k.b.put("metal", tube([[s * (w / 2 - 10), y + h / 2 + 4, z - 1], [s * (w / 2 - 14), CT - 2, z - 6]], 0.7, BRASS, { nu: 5, nv: 1 }));
        k.shines.push([0, y, z + 14, 230, mul(rgb("#FFB54A"), 0.3), 8]); k.lights.push([0, y, z + 50, 0.8]); }
    // two lamps at the foot of the steps, flags either side
    for (const s of [1, -1]) lampPost(k, s * 230, 168, 0, 1.15); for (const s of [1, -1]) flagpole(k, s * 340, 120, 300, s > 0 ? 0 : 1);

    /* ---------- the clock tower: a shaft, the clock stage with the ring anchor on four faces, an open belfry with a bell, a dome, a gold finial ---------- */
    { const { x: tx, z: tz, r } = L.TOWER, r2 = r - 8, yA = H - 10, yB = 600, yC = 770, yD = 850, sides = [[[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [1, 0, 0]], [[-1, 0, 0], [0, 0, -1]], [[0, 0, 1], [-1, 0, 0]]];
        for (const [ax, out] of sides) {
            const Wt = wall([tx + out[0] * r, 0, tz + out[2] * r], ax, out), W2 = wall([tx + out[0] * r2, 0, tz + out[2] * r2], ax, out), B = (W, a0, y0, d0, a1, y1, d1, c = WHITE, e = 0.9, f = trim) => W.box(f, a0, y0, d0, a1, y1, d1, c, e);
            lapped(paint, -r, r, yA, yB - 10, deepC, Wt.pt, out, rnd, (y0, y1) => (y1 > 470 && y0 < 560 ? [[-22, 22]] : []), 12);
            rooms.push({ at: [Wt.pt(-22, 470, -4), Wt.pt(22, 470, -4), Wt.pt(22, 560, -4), Wt.pt(-22, 560, -4)], n: out, pic: [0, 0, 1, 1], span: out[2] ? [tx - 120, tx + 120, 300, 700] : [tz - 120, tz + 120, 300, 700], deep: 50, lit: 1.6 });
            B(Wt, -30, 462, -4, 30, 470, 10); B(Wt, -30, 560, -4, 30, 570, 10); for (const a of [-26, 26]) B(Wt, a - 4, 470, -4, a + 4, 560, 8); B(Wt, -1, 470, -4, 1, 560, -1.5, WHITE, 0.3);
            for (const s of [1, -1]) B(Wt, s * r - 10, yA, -2, s * r + 10, yB - 10, 6, WHITE, 1);
            B(Wt, -r - 12, yB - 10, -4, r + 12, yB + 4, 12, WHITE, 1); B(Wt, -r - 16, yB + 4, -4, r + 16, yB + 10, 16, WHITE, 1);
            // the clock stage
            lapped(paint, -r2, r2, yB + 10, yC - 12, deepC, W2.pt, out, rnd, undefined, 12); for (const s of [1, -1]) B(W2, s * r2 - 9, yB + 10, -2, s * r2 + 9, yC - 12, 6, WHITE, 1);
            const cy = (yB + yC) / 2 + 4, cr = 56; B(W2, -cr - 8, cy - cr - 8, 0, cr + 8, cy + cr + 8, 4, cream, 0.8); wpic(k.faces, uv.clock, W2, 0, cy, cr * 2, cr * 2, 4.6);
            const c3 = W2.pt(0, cy, 5.2), F = [ax, [0, 1, 0], out]; k.b.put("metal", place(ring([0, 0, 0], [ax, out, [0, -1, 0]], cr + 1.5, 2.6, BRASS, { nu: 8, nv: 48 }), c3), place(ring([0, 0, 0], [ax, out, [0, -1, 0]], cr - 6, 1, BRASS, { nu: 5, nv: 40 }), c3));
            k.shines.push([c3[0] + out[0] * 10, c3[1], c3[2] + out[2] * 10, 170, mul(WARM, 0.09)]); void F;
            B(W2, -r2 - 12, yC - 12, -4, r2 + 12, yC + 2, 12, WHITE, 1); B(W2, -r2 - 16, yC + 2, -4, r2 + 16, yC + 8, 16, WHITE, 1);
        }
        // the belfry: four corner posts with arches between, a bell, a deck over it
        const r3 = r2 - 6; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) T(tx + sx * r3 - 9, yC + 8, tz + sz * r3 - 9, tx + sx * r3 + 9, yD, tz + sz * r3 + 9, WHITE, 1.2);
        for (const [ax, out] of sides) { const W3 = wall([tx + out[0] * r3, 0, tz + out[2] * r3], ax, out); W3.box(trim, -r3, yD - 22, -6, r3, yD, 6, WHITE, 0.9); W3.box(trim, -r3, yC + 8, -6, r3, yC + 24, 6, WHITE, 0.9); for (let i = 0; i < 9; i++) { const a = mixN(-r3 + 10, r3 - 10, i / 8); k.b.put("paint", place(lathe([0, 0, 0], [[2.6, 0], [3.2, 4], [1.8, 8], [3.2, 14], [2.4, 18]], WHITE, { nu: 8 }), W3.pt(a, yC + 24, 0))); } W3.box(trim, -r3, yC + 42, -5, r3, yC + 45, 5, WHITE, 0.6); for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12, A = (t) => [mixN(-r3 + 8, r3 - 8, t), yD - 22 - 26 * Math.sin(Math.PI * t)]; const p = A(t0), q = A(t1); W3.box(trim, p[0], Math.min(p[1], q[1]) - 4, -5, q[0], Math.max(p[1], q[1]), 5, WHITE, 0.4); } }
        T(tx - r3 + 4, yC + 6, tz - r3 + 4, tx + r3 - 4, yC + 10, tz + r3 - 4, mul(deepC, 0.7), 0); T(tx - r3 - 8, yD, tz - r3 - 8, tx + r3 + 8, yD + 10, tz + r3 + 8, WHITE, 1.2); T(tx - r3 - 12, yD + 10, tz - r3 - 12, tx + r3 + 12, yD + 14, tz + r3 + 12, WHITE, 1);
        k.b.put("metal", lathe([tx, yC + 40, tz], [[0, 0], [16, 2], [21, 8], [19, 16], [12, 30], [10, 38], [4, 44], [3, 52], [0, 54]], light(BRASS, 0.1), { nu: 24 })); k.lights.push([tx, yC + 50, tz, 0.3]); k.shines.push([tx, yC + 60, tz + r3, 120, mul(WARM, 0.12)]);
        // the dome and the finial: slate with gold ribs, a gold ball and a spire
        const prof = [[r3 + 8, 0], [r3 + 6, 8], [r3, 20], [r3 - 8, 40], [r3 - 22, 62], [r3 - 40, 80], [16, 92], [8, 100], [6, 104]]; k.b.put("shingle", lathe([tx, yD + 14, tz], prof, slate, { nu: 40 }));
        for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; k.b.put("metal", tube(prof.map(([q, y]) => [tx + (q + 1.4) * Math.sin(a), yD + 14 + y, tz + (q + 1.4) * Math.cos(a)]), 1.6, mul(BRASS, 0.95), { nu: 5, nv: 12 })); }
        k.b.put("metal", lathe([tx, yD + 116, tz], [[0, 0], [6, 0], [7, 4], [4, 8], [9, 14], [10, 20], [9, 26], [4, 31], [2.4, 36], [1.4, 70], [0, 76]], BRASS, { nu: 18 }));
        // a little weathervane: an anchor turning on the spire
        { const y = yD + 172; k.b.put("metal", tube([[tx - 26, y, tz], [tx + 26, y, tz]], 1.1, BRASS, { nu: 5, nv: 1 }), tube([[tx, y - 14, tz], [tx, y + 10, tz]], 1.1, BRASS, { nu: 5, nv: 1 }), ring([tx, y + 13, tz], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 3.4, 0.9, BRASS, { nu: 5, nv: 14 }), ring([tx, y - 6, tz], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 10, 1, BRASS, { nu: 5, nv: 20, from: 200, to: 340 })); } }

    /* ---------- planting along the front: beds of flowers and shrubs either side of the steps, palms at the corners ---------- */
    for (const s of [1, -1]) {
        T(s * 302, -20, ZF + 6, s * 456, 12, ZF + 44, mul(STONE, 0.9), 1, stone); T(s * 304, 12, ZF + 8, s * 454, 13, ZF + 42, rgb("#4A3A28"), 0, stone);
        for (let x = 312; x < 450; x += 18) plants.push([x % 36 ? "flowers" : "bush", s * x, ZF + 25, 14 + (x % 5), 12]);
        plants.push(["palm", s * 500, 60, 210, 0, s > 0 ? 0.7 : -0.7]);
    }
    k.b.put("paint", paint, trim); k.b.put("stone", stone); k.b.put("metal", metal); k.b.put("wood", wood);
    return Object.assign(k, { rooms, plants });
}
void ell; void dark; void bulbs; void turned;

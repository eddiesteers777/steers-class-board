/* ==========================================
   Anchor Board — Full Tide Stadium from outside (Dec 26 2026): the soccer stadium Harbor Kickoff is played in, on its own island west of the park's soccer field (js/parkMap.js BOWL). The arena on the other
   side is a shot going in; this one is a ball in the net: its walls are the panels of a soccer ball stretched all the way round, with light in the seams, and you walk in through a giant goal. The roof is a ring that
   rises and falls like the tide, open to the sky, so through the goal you really look across the pitch at the far stand: that is built, not a picture of a room, only small, so it seems to lie far off.
     house(k, uv, own)   puts it all into kit k (js/townKit.js) on its own map: 0, 0 its middle, x along its long side, the front toward +z. uv: js/bowlArt.js's pictures
                    own: the same building dressed for another sport (js/ridgeHouse.js, Dec 27): { colors (any of SEA), walled (js/bowlShape.js WALLED's like), ball (football()'s like), goals(f, hx, W) inside, gate(k, R) in place of the goal and its net }
     football(k, o, r, F, R)   a real ball, twenty six-sided panels and twelve five-sided ones, for whoever wants one (js/bowlIsle.js has a big one)
   Round things are measured as "s, y, d", as js/arenaHouse.js does it: s how far round (0 the front, 0.25 its +x end, 0.5 the back), y how high, d how far out from the oval.
   What stops a student (js/parkMap.js WALLS, POSTS) reaches to about d 16; in front they may walk in under the net, up to the gates at BOWL.door.in.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, surf, made } from "./coastSkin.js?v=10";
import { pic, timber, WHITE, STONE, NAVY, GOLD, BRASS, WARM, CREAM } from "./townKit.js?v=9";
import { BOWL } from "./parkMap.js?v=15";
import { oval, frame, box4, gate, clean } from "./arenaHouse.js?v=3";
import { PANELS, WALLED, cutTo, between, wallTop, roofAt, belly, FOOT, ROOF, OPEN, GAP, masts } from "./bowlShape.js?v=1";
const { rgb, mul, tint, mixN, unit, WORLD, TAU, clamp } = G, { rx, rz, high, door, mast } = BOWL, { turn, outAt, P, sOf, spot, band, ROUND } = oval(rx, rz);
const STEEL = mul(WHITE, 1.02), ROPE = rgb("#FBF9F2");
/** What it is painted with. FIVES, SIXES: the wall's two kinds of panel; EDGE: along the roof; BLUE: the gates and doors; FLAGS: on the floodlights; HAZE: the light behind the wall, at its top. */
const SEA = { SNOW: rgb("#F6F3EA"), NV: mul(NAVY, 0.8), DEEP: rgb("#0B2254"), GD: mul(GOLD, 0.95), GRASS: rgb("#3E9A3C"), GLOW: rgb("#FFD58A"), HAZE: rgb("#F39A2E"), TIDE: rgb("#2F7FD0"), BLUE: NAVY, FIVES: [rgb("#0B2254"), NAVY], SIXES: rgb("#EEF1F2"), FLAGS: [rgb("#F0A92B"), rgb("#E8503A")] };
let { SNOW, NV, DEEP, GD, GRASS, GLOW, HAZE, TIDE, BLUE, FIVES, SIXES, FLAGS } = SEA, OWN = {};
const paint = (c) => { ({ SNOW, NV, DEEP, GD, GRASS, GLOW, HAZE, TIDE, BLUE, FIVES, SIXES, FLAGS } = c); }, orb = (...a) => (OWN.ball || football)(...a);
let FINE = 1; const raw = (n) => Math.round(n / FINE);   // js/shape3d.js makes fewer steps on a slow device; what was already counted for that device goes in through here (js/arenaHouse.js)

/* ---------- a ball ---------- */
/** A ball of radius r with its middle at o: the panels a little puffed up, dark in the seams. */
export function football(k, o, r, F = WORLD, R = 0) {
    const f = flat(), at = (p, u) => { const l = unit(p); return G.at(o, F, l[0] * r * u, l[1] * r * u, l[2] * r * u); }, dir = (p) => G.at([0, 0, 0], F, ...unit(p));
    k.b.put("smooth", clean(ell(o, [r * 0.955, r * 0.955, r * 0.955], mul(DEEP, 0.5), { nu: raw(R ? 14 : 20), nv: raw(R ? 9 : 12) })));
    for (const q of PANELS) { const c = q.five ? DEEP : SNOW, n = q.at.length; for (let i = 0; i < n; i++) { const a = q.at[i], b = q.at[(i + 1) % n], e = (p, u) => G.lerp(q.c, p, u), m = unit(G.add(a, b)); if (R < 2) { f.quad(at(e(a, 0.93), 0.985), at(e(b, 0.93), 0.985), at(e(b, 0.55), 1), at(e(a, 0.55), 1), c, { out: dir(m), n: [e(a, 0.93), e(b, 0.93), e(b, 0.55), e(a, 0.55)].map(dir) }); f.quad(at(e(a, 0.55), 1), at(e(b, 0.55), 1), at(q.c, 1.004), at(q.c, 1.004), c, { out: dir(m), n: [e(a, 0.55), e(b, 0.55), q.c, q.c].map(dir) }); } else f.quad(at(e(a, 0.93), 0.99), at(e(b, 0.93), 0.99), at(q.c, 1), at(q.c, 1), c, { out: dir(m), n: [a, b, q.c, q.c].map(dir) }); } }
    k.b.put("smooth", clean(f));
}

/* ---------- the wall: that ball, unrolled round the building four times over (js/bowlShape.js WALLED), light in its seams ---------- */
function walls(k, R) {
    const n = [72, 56, 40][R], g = (rows, c) => band(n, rows, c, GAP), Y = (s, v) => mixN(FOOT, wallTop(s), v), on = ([s, v], d = 0) => P(s, Y(s, v), belly(v) + d), f = flat(), dark = flat(), side = (s) => (s > 0.5 ? 1 - GAP : GAP);
    k.b.put("stone", g([[0, -14], [14, -14]], mul(STONE, 0.92)), g([[14, -14], [14, -60]], mul(STONE, 1.08))); k.b.put("lamp", g([[15, -40], [22, -38]], mul(WARM, 0.95)));
    // the light behind the seams, and the panels over it: each a little puffed up, its edge turned back
    const S = [n, 3], glow = surf(S[0], S[1], (u, v) => on([GAP + (1 - 2 * GAP) * u, v], -9), (u, v) => tint(mul(GLOW, 1.0), HAZE, 0.75 * v), { round: false, flip: false, keep: "all" }); k.b.put("lamp", glow);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const q of OWN.walled || WALLED) {
        let l = q.at; const back = l.some(([s]) => s > 0.98) || l.some(([s]) => s < -0.02); if (back) l = l.map(([s, v]) => [s > 0.5 ? s - 1 : s, v]); const mid0 = l.reduce((m, p) => m + p[0], 0) / l.length; if (mid0 < 0) { l = l.map(([s, v]) => [s + 1, v]); }
        const m0 = l.reduce((m, p) => m + p[0], 0) / l.length, e = side(m0), ok = (p) => (m0 > 0.5 ? p[0] < e : p[0] > e); if (l.some((p) => !ok(p))) l = l.some(ok) ? cutTo(l, ok, between(ok)) : []; if (l.length < 3) continue;
        const c = l.reduce((m, p) => [m[0] + p[0] / l.length, m[1] + p[1] / l.length], [0, 0]), far = Math.max(...l.map((p) => Math.hypot((p[0] - c[0]) * ROUND, (p[1] - c[1]) * high))); if (far < 24) continue;
        const inn = (p, u) => [mixN(c[0], p[0], u), mixN(c[1], p[1], u)], edge = 1 - 7 / far, O = outAt(c[0]), col = q.five ? tint(...FIVES, 0.25 + 0.2 * rnd()) : mul(SIXES, 0.93 + 0.1 * rnd()), up = (p) => unit(G.add(O, [0, 0.12, 0])), lean = (p) => { const a = on(inn(p, 1)), b = on(c), w = G.sub(a, b); return unit(G.add(mul(O, 1), mul(unit(w), 0.34))); }, N = l.length;
        for (let i = 0; i < N; i++) {
            const a = l[i], b = l[(i + 1) % N]; if (R > 1) { f.quad(on(inn(a, edge)), on(inn(b, edge)), on(c, 5), on(c, 5), col, { out: O, n: [lean(a), lean(b), up(), up()] }); continue; }
            const A = on(inn(a, edge)), B = on(inn(b, edge)), a2 = on(inn(a, 0.78), 6), b2 = on(inn(b, 0.78), 6), na = lean(a), nb = lean(b), w = unit(G.add(mul(O, 0.2), G.sub(G.lerp(A, B, 0.5), on(c)))); f.quad(A, B, b2, a2, col, { out: O, n: [na, nb, up(), up()] }); f.quad(a2, b2, on(c, 9), on(c, 9), col, { out: O, n: [up(), up(), up(), up()] }); if (!R || far > 50) dark.quad(on(inn(a, edge), -9), on(inn(b, edge), -9), B, A, mul(q.five ? BLUE : GLOW, 0.55), { out: w });
        }
    }
    // its top edge, white, and the struts that carry the roof: between them you see the light inside
    const rim = (a, da, b, db, c, m = n) => surf(m, 1, (u, v) => { const s = GAP + (1 - 2 * GAP) * u; return P(s, wallTop(s) + (v ? b : a), v ? db : da); }, c, { round: false, flip: false, keep: "all" }); k.b.put("smooth", ...[rim(-2, 4, 9, 24, SNOW), rim(9, 24, 9, -44, mul(SNOW, 0.95))].map(clean)); k.b.put("smooth", clean(f), clean(dark));
    const struts = [48, 36, 24][R], paint = flat(); for (let i = 0; i < struts; i++) for (const e of R > 1 ? [1] : [1, -1]) { const s = (i + 0.5) / struts, t = s + (e * 0.42) / struts; if (s < GAP * 1.02 || s > 1 - GAP * 1.02) continue; timber(paint, P(s, wallTop(s) + 6, 6), P(t, roofAt(t) + 2, ROOF.out - 26), 2.6, 2.6, STEEL, 0, { ends: false }); } k.b.put("paint", paint);
}

/* ---------- the roof: a ring of sails between white ribs, the sun coming through them ---------- */
function roof(k, R) {
    const ribs = [48, 36, 24][R], seg = [4, 3, 2][R], rows = [[0, TIDE], [0.075, TIDE], [0.0751, GD], [0.12, GD], [0.1201, SNOW], [0.55, SNOW], [1, SNOW]], n = ribs * seg, at = (s, v) => { const h = (((s * ribs) % 1) + 1) % 1, dip = 4 * h * (1 - h), edge = v < 0.2 ? 1 - v / 0.2 : 0, o = mixN(ROOF.out, ROOF.in, v); return P(s, roofAt(s) + ROOF.up * v - dip * (10 * Math.sin(Math.PI * Math.min(1, v * 1.1)) - 5 * edge), o - 15 * dip * edge); };
    const g = surf(n, rows.length - 1, (u, v) => at(u, rows[Math.round(v * (rows.length - 1))][0]), (u, v) => rows[Math.round(v * (rows.length - 1))][1], { round: true, flip: false, keep: "all" }); for (let i = 0; i < g.t.length; i += 2) { g.t[i] *= 60; g.t[i + 1] = 0; } g.q = null; k.flags.push(g);   // cloth that never flaps (js/coastSkin.js flag: how far it flies is the second number), so both of its sides are one sheet
    const f = flat(); for (let i = 0; i < ribs; i++) { const s = i / ribs, a = at(s, 0), b = at(s, 0.5), c = at(s, 1), up = (p, y) => [p[0], p[1] + y, p[2]], big = i % (ribs / 12) === 0, w = big ? 4.4 : 2.6; timber(f, up(a, 2), up(b, 5), w, w + 2, STEEL, 0, { ends: true }); timber(f, up(b, 5), up(c, 4), w, w + 2, STEEL, 0, { ends: false }); if (R < 2 || !(i % 2)) k.b.put("lamp", ell(up(a, 3), [5, 5, 5], i % 2 ? CREAM : WARM, { nu: 6, nv: 4 })); } k.b.put("paint", f);
    // the line of light round its outer edge, and the ring of floodlights round the hole, looking down at the grass
    const m = [96, 72, 48][R]; k.b.put("lamp", tube((t) => P(t, roofAt(t) - 5, ROOF.out - 22), 3, GLOW, { nu: 3, nv: raw(m), loop: true, hint: [0, 1, 0] })); const ring = (a, da, b, db, c) => surf(m, 1, (u, v) => P(u, roofAt(u) + ROOF.up + (v ? b : a), ROOF.in + (v ? db : da)), c, { flip: false, keep: "all" });
    k.b.put("smooth", ...[ring(-10, -5, 9, -5, mul(SNOW, 0.9)), ring(9, 4, -10, 4, mul(SNOW, 0.95)), ring(9, -5, 9, 4, SNOW)].map(clean)); k.b.put("lamp", ring(-9, 14, -10, -4, mul(CREAM, 1.05)));
}

/* ---------- inside: the grass and the stands, all of it real, a sixth of its size ---------- */
const PITCH = { hx: 452, hz: 282 }, TIER = [[22, -206, 112, -122], [148, -118, 0, -40]];
function inside(k, uv, R) {
    const { hx, hz } = PITCH, n = [56, 44, 28][R], f = flat(), out = -196; k.b.put("turf", surf(raw(40), 1, (u, v) => { const a = u * TAU; return [v * (rx + out) * Math.sin(a), 0.6, v * (rz + out) * Math.cos(a)]; }, mul(GRASS, 0.62), { flip: true, keep: "all" }));
    pic(k.faces, uv.pitch, [-hx - 14, 2, hz + 12], [hx + 14, 2, hz + 12], [hx + 14, 2, -hz - 12], [-hx - 14, 2, -hz - 12], [0, 1, 0]);
    // two tiers of people, the boards in front of them and the band of light between. Left out on both sides of the way in
    const g1 = sOf(OPEN + 16), at = (i) => g1 + ((1 - 2 * g1) * i) / n, tiles = 4, each = n / tiles, strip = (q, y0, d0, y1, d1, top = 0) => { for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), j = i % each, u = (x) => mixN(q.u0, q.u1, x / each), hi = (s) => (top ? wallTop(s) - 14 : y1), o = outAt((a + b) / 2); pic(k.faces, { ...q, u0: u(each - j - 1), u1: u(each - j) }, P(b, y0, d0), P(a, y0, d0), P(a, hi(a), d1), P(b, hi(b), d1), [-o[0], 0.6, -o[2]]); } };
    const [A, B] = TIER; strip(uv.crowd, ...A); strip(uv.crowd, B[0], B[1], 0, B[3], 1); strip(uv.led, 2, -209, 22, -206.5); strip(uv.led, 124, -119, 146, -118); const rows = [[112, -122], [124, -121]], back = band(n, rows.map(([y, d]) => [y, d]), DEEP, g1); for (let i = 0; i < back.i.length; i += 3) { const t = back.i[i]; back.i[i] = back.i[i + 1]; back.i[i + 1] = t; } for (let i = 0; i < back.n.length; i++) back.n[i] *= -1; k.b.put("paint", back);
    // the two ends of the stand, beside the way in
    for (const e of [1, -1]) { const x = e * OPEN, z = (d) => { const s = g1, p = P(s, 0, d); return p[2]; }, top = wallTop(g1) - 6, q = [[z(-206), 0, 22], [z(-122), 0, 112], [z(-118), 0, 148], [z(-40), 0, top], [z(20), 0, top]]; for (let i = 0; i + 1 < q.length; i++) f.quad([x, 0, q[i][0]], [x, 0, q[i + 1][0]], [x, q[i + 1][2], q[i + 1][0]], [x, q[i][2], q[i][0]], [mul(DEEP, 0.7), mul(DEEP, 0.7), mul(BLUE, 1.2), mul(BLUE, 1.2)], { out: [-e, 0, 0] }); f.quad([x - e * 1, 60, z(-116)], [x - e * 1, 60, z(10)], [x - e * 1, 70, z(10)], [x - e * 1, 70, z(-116)], GD, { out: [-e, 0, 0] }); }
    // the goals and the ball on the center spot, the size the grass makes them
    if (OWN.goals) OWN.goals(f, hx, SNOW); else for (const e of [1, -1]) { const x = e * hx, w = 42, h = 27; for (const s of [1, -1]) f.beam([x, h / 2, s * w], WORLD, [1.5, h / 2, 1.5], SNOW, 0); f.beam([x, h, 0], WORLD, [1.5, 1.5, w], SNOW, 0); for (let i = 0; i <= 6; i++) timber(f, [x, h, mixN(-w, w, i / 6)], [x + e * 26, 0, mixN(-w, w, i / 6)], 0.4, 0.4, SNOW, 0, { ends: false }); }
    k.b.put("paint", f); if (!OWN.goals) k.b.put("smooth", clean(ell([0, 7, 0], [5, 5, 5], SNOW, { nu: 10, nv: 6 })));
}

/* ---------- the front: the giant goal, the net it hangs its shade from, the gates, and the name over it all ---------- */
const POST = 12, BALL = { o: [196, 186, 640], r: 34 };
function front(k, uv, R) {
    const { w, h, out, in: zi } = door, f = flat(), g = flat(), l = flat(), s = flat(), bx = (q, x0, y0, z0, x1, y1, z1, c, o = {}) => q.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [Math.abs(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, 0, o), n = [5, 4, 3][R], X = w + POST, H = h + POST;
    // the doorway in the wall: white all round, a line of light in it, the name's board over it, reaching up to the roof
    const top = wallTop(0) + 22, y0 = 256, zf = 606, W = OPEN + 34; frame(g, gate(W, top, 40, n), gate(OPEN - 4, y0, 16, n), zf, 470, 470, SNOW, { side: mul(SNOW, 0.92) }); frame(l, gate(OPEN - 4, y0, 16, n), gate(OPEN - 9, y0 - 5, 13, n), zf - 5, null, null, CREAM);
    const nw = 268, nh = (nw * 150) / 1000, yc = y0 + 12 + nh + 8; frame(g, box4(nw + 14, yc - nh - 12, yc + nh + 12, 13, 3), box4(nw + 9, yc - nh - 7, yc + nh + 7, 9, 3), zf + 13, zf - 2, zf + 6, GD, { closed: true }); frame(s, box4(nw + 10, yc - nh - 8, yc + nh + 8, 10, 3), box4(nw - 1, yc - nh, yc + nh, 1, 3), zf + 7, null, null, mul(DEEP, 0.8), { closed: true }); pic(k.faces, uv.name, [-nw, yc - nh, zf + 5], [nw, yc - nh, zf + 5], [nw, yc + nh, zf + 5], [-nw, yc + nh, zf + 5], [0, 0, 1]);
    for (const e of [1, -1]) { bx(s, e * (OPEN + 8), 30, zf - 1, e * (W - 8), y0 - 6, zf + 1.4, DEEP); for (let i = 0; i < 3; i++) bx(l, e * (OPEN + 13), 60 + i * 56, zf, e * (W - 13), 92 + i * 56, zf + 2.6, mul(GLOW, 0.9)); bx(g, e * (W + 1), 0, 480, e * (W + 3), top - 40, zf - 14, mul(BLUE, 0.9)); }
    if (OWN.gate) OWN.gate(k, R); else {
    // the goal: round white posts and a bar, thick as a student, and a gold foot to each
    const tubeUp = (a, b, r, c = SNOW, nu = [18, 14, 9][R]) => tube([a, b], r, c, { nu: raw(nu), nv: 1 }); k.b.put("smooth", ...[tubeUp([X, 0, out], [X, H, out], POST), tubeUp([-X, 0, out], [-X, H, out], POST), tubeUp([-X, H, out], [X, H, out], POST), ...[1, -1].map((e) => ell([e * X, H, out], [POST, POST, POST], SNOW, { nu: raw(10), nv: raw(6) }))].map(clean));
    for (const e of [1, -1]) { k.b.put("metal", lathe([e * X, 0, out], [[POST + 7, 0], [POST + 7, 5], [POST + 1, 9], [POST + 1, 16]], BRASS, { nu: raw([16, 12, 8][R]) })); bx(l, e * (X - POST - 0.6), 18, out - 2.4, e * (X - POST + 1), H - POST, out + 2.4, mul(CREAM, 1)); } bx(l, -X + POST, h - 0.8, out - 2.4, X - POST, h + 1, out + 2.4, mul(CREAM, 1));
    // the net: over your head from the bar back to the wall, and down both sides. Somebody has just scored: the ball is still in the top corner
    const zb = zf - 4, roofY = (t) => mixN(H, y0 - 4, t) - 22 * Math.sin(Math.PI * t), push = (p) => { const d = [p[0] - BALL.o[0], p[1] - BALL.o[1], p[2] - BALL.o[2]], L = G.len(d) || 1, r = BALL.r + 1.5; return L < r ? [BALL.o[0] + (d[0] * r) / L, BALL.o[1] + (Math.abs(d[1]) * r) / L, BALL.o[2] + (d[2] * r) / L] : p; }, over = (x, t) => push([x, roofY(t), mixN(out, zb, t)]), cord = (fn, m, hint) => k.b.put("rope", made("rope", tube((t) => fn(clamp(t, 0, 1)), [1.5, 1.7, 2.1][R], ROPE, { nu: 3, nv: raw(m), caps: false, hint }), 26));
    const nx = [20, 16, 12][R], nz = [4, 4, 3][R]; for (let i = 0; i <= nx; i++) { const x = mixN(-X, X, i / nx); cord((t) => over(x, t), Math.abs(x - BALL.o[0]) < 50 ? 8 : 4, [0, 1, 0]); } for (let j = 1; j <= nz; j++) cord((t) => over(mixN(-X, X, t), j / nz), [30, 24, 12][R], [0, 1, 0]);
    for (const e of [1, -1]) { const low = [6, 5, 4][R]; for (let j = 1; j <= nz; j++) { const t = j / nz, z = mixN(out, zb, t); cord((u) => [e * X, mixN(0, roofY(t), u), z], 1, [e, 0, 0]); } for (let i = 0; i < low; i++) { const u = i / low; cord((t) => [e * X, u * roofY(t), mixN(out, zb, t)], 2, [e, 0, 0]); } }
    football(k, BALL.o, BALL.r, G.turned(WORLD, [24, 40, 10]), R); }
    // the ground under it, the line across its mouth, and the gates: you see the pitch over them
    const up = { out: [0, 1, 0] }, zg = P(0, 0, -206)[2]; f.quad([-OPEN, 1.2, zi - 8], [OPEN, 1.2, zi - 8], [OPEN, 1.2, zg - 20], [-OPEN, 1.2, zg - 20], mul(STONE, 0.95), up); s.quad([-X, 1.6, out - 6], [X, 1.6, out - 6], [X, 1.6, zi - 10], [-X, 1.6, zi - 10], mul(BLUE, 0.9), up); f.quad([-X, 2.2, out - 7], [X, 2.2, out - 7], [X, 2.2, out + 7], [-X, 2.2, out + 7], SNOW, up);
    for (const a of [-1, 0, 1]) for (let j = 0; j < 2; j++) { const z = out - 34 - j * 26, c = a * 150; for (const e of [1, -1]) f.quad([c, 2, z - 16], [c + e * 26, 2, z + 4], [c + e * 26, 2, z + 14], [c, 2, z - 6], mul(GD, 0.9), up); }   // arrows: this way in
    const gates = 8; for (let i = 0; i <= gates; i++) { const x = mixN(-X + 22, X - 22, i / gates), z = zi - 28; bx(s, x - 9, 0, z - 22, x + 9, 74, z + 16, [mul(BLUE, 0.7), BLUE]); bx(f, x - 11, 74, z - 24, x + 11, 79, z + 18, SNOW); bx(l, x - 5, 52, z + 15, x + 5, 64, z + 17.4, i % 4 ? rgb("#7CF0A0") : GLOW); if (i < gates) { const x1 = mixN(-X + 22, X - 22, (i + 1) / gates); for (const y of [28, 52]) bx(f, x + 9, y, z - 3, (x + x1) / 2 - 2, y + 4, z + 1, STEEL); for (const y of [28, 52]) bx(f, (x + x1) / 2 + 2, y, z - 3, x1 - 9, y + 4, z + 1, STEEL); } }
    k.b.put("paint", f).put("lamp", l).put("smooth", clean(g), clean(s));
    // the badge on the roof's edge over it: a ball in a gold ring, riding a wave
    const o = [0, roofAt(0) + 4, rz + ROOF.out - 4], r = 47, F = [[1, 0, 0], [0, 0, 1], [0, -1, 0]], nu = raw([36, 28, 18][R]); k.b.put("metal", lathe(o, [[r - 6, -30], [r - 6, -4], [r, -3], [r, 7], [r - 3, 10], [r - 7, 10], [r - 8, 5]], (u, v) => (v < 0.2 ? NV : GD), { nu, F })); k.b.put("smooth", clean(lathe(o, [[r - 7.6, 5], [0, 5]], mul(BLUE, 0.85), { nu, F }))); orb(k, [o[0], o[1] + 5, o[2] + 5], 22, G.turned(WORLD, [16, 20, 0]), Math.max(1, R));
    const wave = flat(), T = (x, y) => [o[0] + x, o[1] + y, o[2] + 8.4]; for (const [y, c, a, q] of [[-17, SNOW, 4, 0.4], [-26, GD, 3.4, 1.6]]) for (let i = 0; i < 8; i++) { const x = (t) => mixN(-1, 1, t) * Math.sqrt(Math.max(0, 38 * 38 - y * y)) * 0.96, u = [i / 8, (i + 1) / 8], yy = (t) => y + a * Math.sin(t * 9.5 + q); wave.quad(T(x(u[0]), yy(u[0]) - 3), T(x(u[1]), yy(u[1]) - 3), T(x(u[1]), yy(u[1]) + 3), T(x(u[0]), yy(u[0]) + 3), c, { out: [0, 0, 1] }); } k.b.put("smooth", clean(wave));
}

/* ---------- a way out at the ends and the back ---------- */
function exit(k, s, R) {
    const W = spot(s), f = flat(), g = flat(), l = flat(), o = (x, y, z) => W.pt(x, y, z); frame(f, gate(104, 168, 22, 3), gate(84, 148, 14, 3), 30, -60, -20, SNOW, { at: o, out: W.out }); frame(l, gate(84, 148, 14, 3), gate(80, 144, 12, 3), 27, null, null, CREAM, { at: o, out: W.out }); W.box(g, -86, 0, -30, 86, 150, -12, mul(DEEP, 0.8), 0);
    for (const e of [1, -1]) { W.box(g, e * 40 - 36, 6, -12, e * 40 + 36, 132, -9, mul(BLUE, 1.2), 0); W.box(l, e * 40 - 26, 74, -9, e * 40 + 26, 116, -8, mul(GLOW, 0.75), 0); W.box(f, e * 9 - 2, 48, -9, e * 9 + 2, 82, -4, BRASS, 0); } k.b.put("lamp", l).put("smooth", clean(f), clean(g)); void R;
}

/* ---------- the four floodlights: as slim as corner flags, and each flies one ---------- */
function floods(k, R) {
    for (const [x, z, yaw] of masts) {
        const F = G.turned(WORLD, [0, (yaw * 180) / Math.PI, 0]), at = (a, y, c) => G.at([x, 0, z], F, a, y, c), T = G.turned(F, [24, 0, 0]), lean = 46, top = at(0, mast, lean), f = flat(), foot = at(0, 0, 0); k.b.put("stone", lathe(foot, [[30, -4], [30, 12], [25, 18], [16, 18]], mul(STONE, 1.05), { nu: raw([14, 12, 8][R]) }));
        k.b.put("smooth", clean(tube((t) => at(0, mast * t, lean * t * t), (t) => 13 - 7.5 * t, SNOW, { nu: raw([12, 9, 6][R]), nv: raw([6, 5, 4][R]), hint: [0.01, 0, 1] }))); for (const y of [46, 60]) k.b.put("smooth", clean(lathe(at(0, y, 0), [[13.6, 0], [13.6, 8]], y > 50 ? GD : DEEP, { nu: raw([12, 9, 6][R]) })));
        // the head: three rows of lamps in a white frame, tipped down at the grass
        const H = (a, y, c) => G.at(G.at(top, T, 0, -10, 20), T, a, y, c), hw = 62, hh = 40; f.beam(H(0, 0, 0), T, [hw, hh, 5], DEEP, 0); for (const e of [1, -1]) { f.beam(H(0, e * (hh + 3), 0), T, [hw + 6, 3, 7], STEEL, 0); f.beam(H(e * (hw + 3), 0, 0), T, [3, hh, 7], STEEL, 0); if (R < 2) { f.beam(H(e * 26, 0, -8), T, [2.4, hh, 3], STEEL, 0); f.beam(H(0, e * 13, -8), T, [hw, 1.8, 2.4], STEEL, 0); } } k.b.put("paint", f); const n = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) k.b.put("lamp", ell(H(mixN(-hw + 13, hw - 13, i / (n - 1)), (j - 1) * 26, 8.4), [10.5, 10.5, 4], [1.25, 1.2, 1.08], { nu: raw([9, 7, 6][R]), nv: raw([4, 3, 3][R]), F: T })); k.shines.push([...H(0, 0, 26), 330, mul(CREAM, 0.34), 30]);
        // its flag: the corner's own, one long point
        const c = flat(), y1 = mast - 84, L = 118, h = 62, m = R > 1 ? 4 : 8, P2 = (u, v) => { const [a, y, b] = at(0, y1 - h * v, lean * 0.8); return [a + 4 + u * L, y + (v - 0.5) * h * u * 0.86 + 0, b]; }, col = x * z > 0 ? FLAGS[0] : FLAGS[1]; for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) c.quad(P2(i / m, (j + 1) / 2), P2((i + 1) / m, (j + 1) / 2), P2((i + 1) / m, j / 2), P2(i / m, j / 2), col, { out: [0, 0, 1] });
        const q = c.done(), x0 = at(0, 0, 0)[0] + 4; for (let i = 0; i < q.t.length / 2; i++) { const u = clamp((q.p[i * 3] - x0) / L, 0, 1); q.t[i * 2] = u * 2; q.t[i * 2 + 1] = u; } k.flags.push(q);
    }
}

export function house(k, uv, own = null) { OWN = own || {}; paint({ ...SEA, ...OWN.colors }); try { build(k, uv); } finally { OWN = {}; paint(SEA); } }
function build(k, uv) {
    FINE = G.points(1000, 1) / 1000; const R = FINE > 0.7 ? 0 : FINE > 0.42 ? 1 : 2; walls(k, R); roof(k, R); inside(k, uv, R); front(k, uv, R); for (const s of [0.25, 0.5, 0.75]) exit(k, s, R); floods(k, R);
    // light in the air: from the goal's mouth, over the name, along the foot of the wall, and out of the bowl itself; real ones where a student stands
    k.shines.push([0, 120, door.out - 30, 620, mul(WARM, 0.1)], [0, 305, 640, 560, mul(WARM, 0.1)], [0, 330, 0, 1300, mul(CREAM, 0.05)]); for (const s of [GAP * 1.5, 0.145, 0.195]) for (const e of [1, -1]) { const p = P(e > 0 ? s : 1 - s, 60, 20); k.shines.push([p[0], p[1], p[2], 300, mul(WARM, 0.11)]); }
    k.lights.push([0, 170, 650, 1], [-230, 150, 690, 0.8], [230, 150, 690, 0.8], [0, 150, 740, 0.6]);
}

/* ==========================================
   Anchor Board — the town's harbor (Dec 24 2026, Anchor Harbor piece 2): the dock out over the water with its gateway, two arches of lanterns, the ticket kiosk on its own
   deck, the berth with its bollard and mooring lines, the gangway to the ferry, and how all of it looks on a day the ferry isn't running (a brass chain across the
   way with a board on it, the kiosk's shutter down).
   Where things are: js/harborPlan.js (DOCK, BERTH). What they are made of: js/coastSkin.js. The gateway, the lanterns, the bulbs and the timbers are the boardwalk's own
   (js/coastWalk.js), so the harbor and the way to the lighthouse look like one place. The ferry is js/ferry3d.js. On the town's map: +z is out to sea.

   Pure (node runs them, no page needed):
   KIOSK { x, z, yaw, at } (at: where a student stands to look in at its window), GANG { x0, y0, x1, y1, z, half }, BOARD { x, z, r } where a student boards, CHAIN { z }.
   onDock(x, z, pad = 0): on the dock or the kiosk's deck (for cutting away the ground, or keeping plants off).
   walls(running) -> { floors: [{ x0, x1, z0, z1 }], solids: [[x, z, r]] }: where a student's own middle may be, and round things to walk round (r is the thing alone).
        Not running: the floors end at the chain. js/hallKit.js ground() takes both as they are (rooms, solids).
   open(x, z, running, me = 14): could a student that wide stand there?
   blocks(running) -> [[x, z, r]]: the same for js/townMap.js floor(solid), whose dock is a plain rectangle.
   harborShapes(level = 0, uv) -> { solid, fine, lamp, faces, flags, lines: { solid }, open: { solid }, shut: { solid, faces }, foam, lights, shines }: everything still, joined. level: 0 High,
        1 Medium, 2 Low. uv: where the signs are on their sheet (signsOn); left out, the faces are there with no picture.
   signsOn(names) -> uv: room for every sign and picture on a js/hallKit.js sheet (about 1300 x 800 of it).
   makeHarbor(T, { S, names, level, rest }) -> { group, moves, hide, set({ running, away, up }), sign(material), tick(dt, t, lift), tier(k), lights, shines, foam, end }
        sign(material): call it once the sheet is painted, with S.paint(names.tex()). moves and hide get the signs' meshes too, so read them after sign(). The ferry at its berth, and the ride off from here: js/harborFerry.js.
        set(): away is while the ferry is out on the water: no lines; up (0 to 1) is how far the gangway is pulled up. js/harborFerry.js sees to both. tick's lift: how far the ferry's deck is above where it lies in still water, so the
        gangway's foot stays on it (left out: 0).
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, place, bag } from "./coastSkin.js?v=10";
import { CEDAR, GREY, POST, IRON, BRASS, ROPE, WARM, CREAM, dice, timber, bent, lights as bulbs, lantern, gateway } from "./coastWalk.js?v=12";
import { DOCK, BERTH, SEA, BOOTH, ARCHWAYS, CHAINED } from "./harborPlan.js?v=20";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN } = G;
const WHITE = rgb("#EDE8DE"), NAVY = mul(rgb("#1E3E7E"), 0.85), INK = mul(rgb("#1E3E7E"), 0.5), AMBER = rgb("#E3A32B"), ROOF = rgb("#4A5470"), GOLD = rgb("#F2B33D"), GLASSY = tint(WARM, CREAM, 0.4);
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', CLOTH = ["#E3A32B", "#5FA4DC", "#E2584C", "#3DB277", "#8F74E0", "#F4F1EA"].map(rgb);

/* ---------- places ---------- */
const HW = DOCK.w, Z0 = DOCK.z0, Z1 = DOCK.z1, KZ = BOOTH.z, SIDE = { x0: -HW - 98, x1: -HW, z0: KZ - 50, z1: KZ + 50 };   // the kiosk's own deck
/** The arches stand on the boards, not beside them: the ferry lies too close on that side for a post out there. */
const ARCH = { z: ARCHWAYS, w: HW - 7 };
const YAW = 125, KF = turned(WORLD, [0, YAW, 0]), KO = [BOOTH.x, 0, BOOTH.z];
export const KIOSK = { x: KO[0], z: KO[2], yaw: YAW * D2R, at: { x: KO[0] + KF[2][0] * 70, z: KO[2] + KF[2][2] * 70 } };
/** The gangway: from the dock's edge down onto the ferry's deck (30 above its waterline), through the gate in its rail. */
export const GANG = { x0: HW - 3, y0: 1.6, x1: BERTH.x - 17, y1: SEA + 30 + 1.8, z: BERTH.z, half: 15 };
export const BOARD = { x: 38, z: BERTH.z, r: 26 }, CHAIN = { z: CHAINED };

export const onDock = (x, z, pad = 0) => (Math.abs(x) <= HW + 3 + pad && z >= Z0 - pad && z <= Z1 + 6 + pad) || (x >= SIDE.x0 - 4 - pad && x <= SIDE.x1 + pad && z >= SIDE.z0 - 4 - pad && z <= SIDE.z1 + 4 + pad);
export function walls(running = true) {
    const by = 14, end = running ? Z1 - by - 4 : CHAIN.z - 26;
    return { floors: [{ x0: -HW + by, x1: HW - by, z0: Z0, z1: end }, { x0: SIDE.x0 + by + 4, x1: -HW + by, z0: SIDE.z0 + by + 4, z1: SIDE.z1 - by - 4 }],
        solids: [[KIOSK.x, KIOSK.z, 40], ...ARCH.z.flatMap((z) => [[ARCH.w, z, 9], [-ARCH.w, z, 9]]), ...BITTS.map(([x, z]) => [x, z, 8]), [DOCK.x + HW + 32, DOCK.gate, 13], [DOCK.x - HW - 32, DOCK.gate, 13]] };
}
const BITTS = [[HW - 11, BERTH.z + 46], [HW - 11, BERTH.z - 116]];
/** What js/townMap.js floor(solid) needs to know of the harbor: [[x, z, r]]. Not running: a wide round of water beyond the chain, so you stop in front of its board. */
export const blocks = (running = true) => { const s = walls(running).solids; return running ? s : [...s, [DOCK.x, CHAIN.z + 296, 300]]; };
export function open(x, z, running = true, me = 14) { const w = walls(running); return w.floors.some((f) => x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) && w.solids.every(([a, b, r]) => Math.hypot(x - a, z - b) >= r + me); }

/* ---------- small makers ---------- */
const sag = (a, b, d) => (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - d * 4 * t * (1 - t), mixN(a[2], b[2], t)];
const BACK = turned(WORLD, [0, 180, 0]), NONE = { u0: 0, u1: 1, v0: 0, v1: 1 };
/** What a board looks like after some years out here. */
const worn = (r) => { const k = r(); return mul(k > 0.93 ? light(CEDAR, 0.12) : tint(CEDAR, GREY, clamp(k * 0.9, 0.1, 0.75)), 0.72 + 0.42 * r()); };
/** A picture from the sheet, w by h, its middle at o, facing along F's front. */
function pic(uv, o, F, w, h) { const f = flat(), P = (x, y) => G.at(o, F, x * w / 2, y * h / 2, 0); f.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [1, 1, 1]); const g = f.done(); [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]].forEach((p, i) => { g.t[i * 2] = p[0]; g.t[i * 2 + 1] = p[1]; }); return g; }
/** A box from corner to corner, its edges taken off. */
const box = (f, x0, y0, z0, x1, y1, z1, c, e = 0.8, o = {}) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, e, o);
/** A shape kept round at every level: it is looked at on its own. */
const round = (fn) => { const was = G.detail(1); try { return fn(); } finally { G.detail(was); } };
const warm = (g) => ({ ...g, c: g.c.map((_, i) => GLASSY[i % 3]) });

/** Everything the harbor is made of. How: q is the level's own numbers. */
function build(level, uv) {
    const q = [{ nails: true, e: 0.55, wind: 3, rows: 2, bulb: 21, bend: 24 }, { nails: false, e: 0, wind: 2, rows: 2, bulb: 29, bend: 14 }, { nails: false, e: 0, wind: 0, rows: 1, bulb: 44, bend: 9 }][level], low = level === 2;
    const b = bag(), fine = bag(), f = flat(), nails = flat(), faces = [], flags = [], foam = [], lit = [], shines = [], r = dice(7), beams = { low: false };
    const piling = (x, z, top = -6, R = 5.4) => { b.put("wood", tube([[x, SEA - 40, z], [x, SEA + 16, z], [x, top, z]], R, (u, v) => (v < 0.68 ? mul(tint(POST, rgb("#3F4A3C"), 0.5), 0.6) : mul(POST, 0.86)), { nu: 10, nv: 6, caps: false })); for (let i = 0; i < q.wind; i++) fine.put("rope", ring([x, top - 9 - i * 2.3, z], WORLD, R + 0.7, 1.15, ROPE, { nu: 4, nv: 12 })); foam.push(tube([[x, SEA - 30, z], [x, SEA + 30, z]], R, POST, { nu: 8, nv: 3, caps: false })); };
    const post = (x, z, y1 = 41, y0 = -12) => { const R = 3.9, c = mul(POST, 0.9 + 0.16 * Math.sin(x * 7 + z)); f.beam([x, (y0 + y1) / 2, z], WORLD, [R, (y1 - y0) / 2, R], [dark(c, 0.8), c], low ? 0 : 0.8, beams); f.beam([x, y1 + 1.1, z], WORLD, [R + 1.5, 1.2, R + 1.5], light(c, 0.05), low ? 0 : 0.6); fine.put("metal", lathe([x, y1 + 2.2, z], level ? [[3, 0], [1.2, 1.4], [2.7, 3.6], [2.3, 5.8], [0, 6.9]] : [[3.1, 0], [3.1, 0.7], [1.3, 1.3], [1.2, 2], [2.4, 3], [2.75, 4.4], [2.3, 5.8], [1, 6.7], [0, 6.9]], BRASS, { nu: 10 })); };
    /** A rail from a to c ([x, z]): posts, a handrail, two ropes, and bulbs if it has light. ends: [first, last] posts wanted. */
    function rail(a, c, { light: on = true, ends = [true, true], gap = 58 } = {}) {
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / gap)), at = (i) => [mixN(a[0], c[0], i / n), mixN(a[1], c[1], i / n)];
        for (let i = 0; i <= n; i++) {
            const [x, z] = at(i); if ((i || ends[0]) && (i < n || ends[1])) post(x, z); if (i === n) break; const [u, v] = at(i + 1), k = mul(worn(r), 1.02);
            timber(f, [x, 38.4, z], [u, 38.4, v], 4.2, 1.3, k, low ? 0 : 0.5, { ends: false }); timber(f, [x, 34.6, z], [u, 34.6, v], 1.2, 2.4, mul(POST, 0.9), 0, { ends: false });
            for (let j = 0; j < q.rows; j++) fine.put("rope", tube(sag([x, 24 - j * 12, z], [u, 24 - j * 12, v], 5.5 - j), 1.35, j ? dark(ROPE, 0.92) : ROPE, { nu: 5, nv: 8, caps: false }));
            if (on && !(low && i % 2)) bulbs(b, [x, 33, z], [u, 33, v], 3.4, q.bulb);
        }
    }
    /** Boards laid side by side along z (across: they run along x) or along x. */
    function boards(x0, x1, z0, z1, along) {
        const A = along ? [x0, x1] : [z0, z1], n = Math.round((A[1] - A[0]) / 11.4), st = (A[1] - A[0]) / n, mid = along ? (z0 + z1) / 2 : (x0 + x1) / 2, half = (along ? z1 - z0 : x1 - x0) / 2, F0 = along ? turned(WORLD, [0, 90, 0]) : WORLD;
        for (let i = 0; i < n; i++) {
            const t = A[0] + (i + 0.5) * st, y = -1.7 - r() * 0.5, F = turned(F0, [0, (r() - 0.5) * 0.6, 0]), h = half + (along ? 0 : 1 + r() * 2), o = (r() - 0.5) * (along ? 0 : 2); f.beam(along ? [t, y, mid] : [mid + o, y, t], F, [h, 1.7, st * 0.5 - 0.42], worn(r), q.e, beams);
            if (q.nails) for (const s of [-0.86, -0.3, 0.3, 0.86]) for (const e of [-0.24, 0.24]) { const p = (d, w) => (along ? [t + e * st + d, y + 1.78, mid + s * half + w] : [mid + s * half + d, y + 1.78, t + e * st + w]); nails.quad(p(-0.42, -0.42), p(0.42, -0.42), p(0.42, 0.42), p(-0.42, 0.42), mul(IRON, 1.5), { out: [0, 1, 0] }); }
        }
        foam.push(flat().quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], mul(CEDAR, 0.8), { out: [0, 1, 0] }).done());   // the water mirrors the deck from this
    }

    /* the dock: boards, the long timbers under them, pilings with braces between, a face along each edge */
    boards(-HW, HW, Z0, Z1); for (const s of [1, 0, -1]) timber(f, [s * (HW - 9), -9.4, Z0], [s * (HW - 9), -9.4, Z1], 3.4, 5.6, mul(POST, 0.7), 0, { ends: false });
    for (const s of [1, -1]) timber(f, [s * (HW - 1), -7, Z0 + 20], [s * (HW - 1), -7, Z1], 1.6, 3.6, mul(POST, 0.92), 0, { ends: false });
    for (let i = 0; i < 8; i++) { const z = Z0 + 26 + i * 58; for (const s of [1, -1]) piling(s * (HW - 9), z, -13); timber(f, [HW - 9, -17, z], [9 - HW, -17, z], 3.4, 3.4, mul(POST, 0.66), 0); timber(f, [HW - 9, -18, z + 3], [9 - HW, SEA + 5, z + 3], 1.6, 3, mul(POST, 0.62), 0); timber(f, [9 - HW, -18, z - 3], [HW - 9, SEA + 5, z - 3], 1.6, 3, mul(POST, 0.56), 0); }
    f.beam([0, -4.5, Z1 + 3], WORLD, [HW + 2, 4.5, 3], mul(POST, 0.86), low ? 0 : 0.6);
    /* the kiosk's deck */
    boards(SIDE.x0, SIDE.x1 - 3.4, SIDE.z0, SIDE.z1, true); for (const z of [SIDE.z0 + 7, KZ, SIDE.z1 - 7]) { timber(f, [SIDE.x0 + 2, -7.6, z], [SIDE.x1, -7.6, z], 3.2, 4.2, mul(POST, 0.72), 0); for (const x of z === KZ ? [SIDE.x0 + 9] : [SIDE.x0 + 9, SIDE.x1 - 18]) piling(x, z, -11, 5.2); }
    for (const z of [SIDE.z0 - 1.6, SIDE.z1 + 1.6]) f.beam([(SIDE.x0 + SIDE.x1) / 2, -4.6, z], WORLD, [(SIDE.x1 - SIDE.x0) / 2, 4.4, 1.6], mul(POST, 0.88), low ? 0 : 0.5); f.beam([SIDE.x0 - 1.6, -4.6, KZ], WORLD, [1.6, 4.4, 53], mul(POST, 0.88), low ? 0 : 0.5);
    /* rails: open at the gangway and where the kiosk's deck joins on, and swung out to the gateway's posts at the land end */
    const X = HW + 1, xr = 90, SW = SIDE.x0 + 3; rail([xr, DOCK.gate + 2], [X, DOCK.gate + 34], { light: false, ends: [false, true] }); rail([X, DOCK.gate + 34], [X, GANG.z - 21], { ends: [false, true] }); rail([X, GANG.z + 21], [X, Z1], { gap: 40, ends: [true, false] }); rail([X, Z1], [-X, Z1]); rail([-X, Z1], [-X, SIDE.z1 - 2], { ends: [false, true] });
    rail([-X, SIDE.z1 - 2], [SW, SIDE.z1 - 2], { light: false, ends: [false, true], gap: 48 }); rail([SW, SIDE.z1 - 2], [SW, SIDE.z0 + 2], { light: false, ends: [false, true], gap: 50 }); rail([SW, SIDE.z0 + 2], [-xr, SIDE.z0 + 2], { light: false, ends: [false, true], gap: 76 }); rail([-xr, SIDE.z0 + 2], [-xr, DOCK.gate + 2], { light: false, ends: [false, false] });
    /* the gateway: the way out on the side a student sees from town, the way home on the other */
    { const g = bag(), gw = gateway(g, NONE, HW + 6), o = [DOCK.x, 0, DOCK.gate]; [uv.home, uv.out].forEach((u, s) => [[u.u0, u.v0], [u.u1, u.v0], [u.u1, u.v1], [u.u0, u.v1]].forEach((p, j) => { gw.face.t[(s * 4 + j) * 2] = p[0]; gw.face.t[(s * 4 + j) * 2 + 1] = p[1]; }));
        // gateway() makes its bulbs' wire and brass in the same bag as its timbers: rope and metal go with the fine things
        for (const x of g.by.solid) (Math.round(x.k[2]) === 9 ? fine : b).by.solid.push(place(x, o)); g.by.lamp.forEach((x) => { const pane = x.c[0] === 1 && x.c[2] === 1; b.by.lamp.push(G.place(pane ? warm(x) : x, o)); }); faces.push(place(gw.face, o)); gw.lamps.forEach(([x, y, z]) => shines.push([o[0] + x, y, o[2] + z, 60, mul(GOLD, 0.26), 27])); lit.push([o[0], 118, o[2] + 14, 0.4]);
        foam.push(...[1, -1].map((s) => tube([[s * (HW + 32), SEA - 30, o[2]], [s * (HW + 32), SEA + 30, o[2]]], 9, POST, { nu: 8, nv: 3, caps: false }))); }

    /* the arches: posts on the boards, a curved beam in layers, a lantern on each post and a big one in the middle, pennants under the beam */
    // (a lantern's soft light stands this far toward the eye, or a post beside it would cut it off in a hard line)
    ARCH.z.forEach((z, ai) => {
        const w = ARCH.w, top = 168, rise = 42, at = (t, y = 0) => [w * Math.cos(Math.PI * t), top + rise * Math.sin(Math.PI * t) + y, z], c = mul(POST, 1.02), e = low ? 0 : 1, apex = at(0.5), lamp = (p, s) => b.put("lamp", warm(lantern(fine, p, s)));
        for (const s of [1, -1]) {
            const x = s * w, P = (a, y) => [x + a * s, y, z]; f.beam([x, 82, z], WORLD, [5.4, 88, 5.4], [mul(c, 0.8), c], e); f.beam([x, 9, z], WORLD, [8, 9.5, 8], mul(c, 0.82), e, beams); f.beam([x, 19.6, z], WORLD, [7, 1.4, 7], mul(c, 0.95), e * 0.7); f.beam([x, 170.6, z], WORLD, [7.6, 2.2, 7.6], c, e * 0.8); f.beam([x, 165, z], WORLD, [6.5, 2, 6.5], mul(c, 0.86), e * 0.6);
            for (const y of [30, 152]) f.beam([x, y, z], WORLD, [5.9, 1.7, 5.9], mul(IRON, 0.8), 0);
            fine.put("metal", tube([P(5, 126), P(11, 134), P(17, 133), P(16, 127), P(13, 128)], 1.1, IRON, { nu: 6, nv: 16 }), tube([P(5, 114), P(7, 123), P(12, 131.6)], 0.9, IRON, { nu: 5, nv: 8 }), tube([P(16.4, 132), P(16.4, 125)], 0.5, IRON, { nu: 4, nv: 1 })); const l = P(16.4, 125); lamp(l, 0.9); shines.push([l[0], l[1] - 21, l[2], 60, mul(WARM, 0.3), 27]);
        }
        for (const [d, y, hw, hh, m] of [[4.2, 0, 1.9, 5, 0.94], [-4.2, 0, 1.9, 5, 0.88], [0, 6.6, 7.4, 1.3, 1.06]]) b.put("wood", ...bent((t) => { const a = at(t, y); return [a[0], a[1], a[2] + d]; }, hw, hh, q.bend, mul(c, m), [0, 0, 1])); for (let i = 1; i < 8; i++) f.beam(at(i / 8), WORLD, [2.4, 3.4, 2.6], mul(c, 0.7), 0);
        fine.put("metal", tube([[0, apex[1] - 4, z], [0, apex[1] - 9, z]], 0.6, IRON, { nu: 5, nv: 1 })); lamp([0, apex[1] - 8, z], 0.95); shines.push([0, apex[1] - 30, z, 76, mul(WARM, 0.34), 24]); lit.push([0, apex[1] - 34, z, 0.6]); bulbs(b, at(0.03, 12), at(0.5, 14), -14, low ? 30 : 18); bulbs(b, at(0.5, 14), at(0.97, 12), -14, low ? 30 : 18);
        const y = flat(), rows = low ? 1 : 3; for (let i = 1; i < 12; i++) { if (i === 6) continue; const a = at((i - 0.36) / 12, -6), d = at((i + 0.36) / 12, -6), m = at(i / 12, -6), h = 18; for (let k = 0; k < rows; k++) { const p = (s, u) => { const v = s < 0 ? a : d; return [mixN(v[0], m[0], u), mixN(v[1], m[1], u) - h * u, z]; }; y.quad(p(-1, (k + 1) / rows), p(1, (k + 1) / rows), p(1, k / rows), p(-1, k / rows), CLOTH[(i + ai * 3) % 6], { out: [0, 0, 1] }); } }
        const g = y.done(); for (let i = 0; i < g.t.length / 8; i++) { const k = i % rows, ys = [0, 1, 2, 3].map((v) => g.p[(i * 4 + v) * 3 + 1]), mid = (ys[0] + ys[1] + ys[2] + ys[3]) / 4; for (let j = 0; j < 4; j++) { g.t[(i * 4 + j) * 2] = j * 0.2 + i * 0.37; g.t[(i * 4 + j) * 2 + 1] = ((ys[j] < mid ? k + 1 : k) / rows) * 0.55; } } flags.push(g);   // how far from its rope each point is: js/coastSkin.js flag
    });

    /* the berth: an iron bollard, a coil of rope, a life ring on the far rail */
    for (const [x, z] of BITTS) b.put("metal", round(() => lathe([x, 0, z], [[7, 0], [7, 2.4], [5.2, 4], [4.6, 13], [7.6, 16], [7.8, 19], [6, 21], [0, 21.8]], mul(IRON, 1.1), { nu: low ? 9 : 14 })));
    for (let i = 0; i < (low ? 2 : 4); i++) fine.put("rope", ring([-40, 1.6 + i * 2.4, Z1 - 30], WORLD, 10.5 - i * 0.9, 1.5, ROPE, { nu: 5, nv: 20 })); { const o = [-HW + 5.5, 24, BERTH.z + 40], F = [[0, 0, 1], [1, 0, 0], [0, 1, 0]]; b.put("paint", round(() => ring(o, F, 10.4, 3, (u, v) => (Math.floor(v * 8 + 0.001) % 2 ? rgb("#D8492F") : rgb("#F4F7FB")), { nu: low ? 5 : 7, nv: low ? 16 : 24 }))); fine.put("rope", ring(o, F, 14, 0.6, ROPE, { nu: 4, nv: 20 })); }

    /* the ticket kiosk, made facing +z with its middle at 0, 0, then turned and stood on its deck */
    const k = bag(), kf = bag(), kfaces = [], K = (list) => list.map((g) => place(g, KO, KF)), W = 32, D = 26, H = 132, Y = 58;
    { const p = flat(), wood = flat(), e = low ? 0 : 0.7;
        box(p, -W - 2, 0, -D - 2, W + 2, 7, D + 2, INK, e); box(p, -W, 7, -D, W, Y - 4, D, NAVY, e, { low: false });   // the lower half, with framed panels in it
        if (!low) for (const [F, w, n] of [[WORLD, D, 2], [turned(WORLD, [0, 90, 0]), W, 2], [turned(WORLD, [0, -90, 0]), W, 2]]) { const wide = w === D ? W : D; for (let i = 0; i < n; i++) { const c = -wide + 5 + ((i + 0.5) * (2 * wide - 10)) / n, h2 = (2 * wide - 10) / n / 2 - 2; p.beam(G.at([0, 30, 0], F, c, 0, w + 0.4), F, [h2, 18, 0.9], mul(NAVY, 1.35), 0.6); p.beam(G.at([0, 30, 0], F, c, 0, w + 1.2), F, [h2 - 3, 15, 0.7], mul(NAVY, 0.92), 0.5); } }
        for (const x of [-W, W]) for (const z of [-D, D]) box(p, x - 3, 7, z - 3, x + 3, H, z + 3, WHITE, e, { low: false });
        const n = low ? 1 : 4, bd = low ? 0 : 0.5; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const z0 = -D + 3 + (i * (2 * D - 6)) / n, z1 = -D + 3 + ((i + 1) * (2 * D - 6)) / n; box(p, s > 0 ? W - 2 : -W, Y - 4, z0, s > 0 ? W : -W + 2, H, z1, mul(NAVY, 0.95 + 0.12 * r()), bd); } for (let i = 0; i < n + 1; i++) { const x0 = -W + 3 + (i * (2 * W - 6)) / (n + 1), x1 = -W + 3 + ((i + 1) * (2 * W - 6)) / (n + 1); box(p, x0, Y - 4, -D, x1, H, -D + 2, mul(NAVY, 0.95 + 0.12 * r()), bd); }
        box(p, -W + 3, 122, D - 2.6, W - 3, H, D + 1.4, WHITE, e); for (const s of [1, -1]) box(p, s > 0 ? W - 6 : -W + 3, Y, D - 2, s > 0 ? W - 3 : -W + 6, 122, D + 1, WHITE, low ? 0 : 0.4);   // the window's frame
        box(wood, -W - 4, Y - 4, D - 14, W + 4, Y, D + 9, mul(CEDAR, 1.08), e); for (const s of [1, -1]) timber(wood, [s * 22, Y - 4, D + 6], [s * 22, Y - 15, D + 0.8], 1.3, 1.5, mul(CEDAR, 0.8), 0); kf.put("metal", tube([[-W - 2, Y + 0.8, D + 8], [W + 2, Y + 0.8, D + 8]], 0.7, BRASS, { nu: 5, nv: 1 }));   // the counter, with a brass edge
        // inside: a warm painted room with real depth, and what lies on the counter
        const back = -D + 5, top = 124, mid = (Y + top) / 2, wide = 2 * W - 6; kfaces.push(pic(uv.inside, [0, mid - 0.3, back], WORLD, wide, top - Y + 0.6)); for (const s of [1, -1]) kfaces.push(pic(uv.wall, [s * (W - 3.2), mid, (back + D - 2) / 2], turned(WORLD, [0, -90 * s, 0]), D - 2 - back, top - Y)); kfaces.push(pic(uv.wall, [0, top - 0.6, (back + D - 2) / 2], turned(WORLD, [90, 0, 0]), wide, D - 2 - back)); box(wood, -W + 3, Y - 4, back, W - 3, Y - 0.2, D - 13, mul(CEDAR, 0.75), 0);
        const roll = (x, z, R, w, c) => { const F = [[0, 1, 0], [1, 0, 0], [0, 0, -1]]; k.put("smooth", lathe([x - w / 2, Y + R, z], [[1.6, 0], [R, 0], [R, w], [1.6, w]], c, { nu: 16, F })); k.put("wood", lathe([x - w / 2 - 0.3, Y + R, z], [[0, 0], [1.7, 0], [1.7, w + 0.6], [0, w + 0.6]], mul(CEDAR, 0.7), { nu: 8, F })); };
        roll(-15, D - 8, 5.2, 6, AMBER); if (!low) { roll(-15, D - 18, 4.4, 6, rgb("#8FBDE8")); wood.beam([-15, Y + 0.6, D - 1.4], WORLD, [2.8, 0.25, 4.2], AMBER, 0); } kf.put("metal", lathe([15, Y, D - 4], [[5.4, 0], [5.4, 1.1], [4.7, 1.4], [4.7, 1.7], [4.5, 3.4], [3.6, 4.9], [2, 5.8], [0.6, 6], [0.6, 7.1], [1.1, 7.2], [1.1, 7.9], [0, 8.1]], (u, v) => (v < 0.24 ? mul(NAVY, 0.6) : BRASS), { nu: 14 }));   // a ticket roll with its end pulled out, another behind it, a brass bell
        kf.put("metal", tube([[0, 124, 4], [0, 121, 4]], 0.4, IRON, { nu: 4, nv: 1, caps: false }), lathe([0, 115.4, 4], [[7, 0], [6, 2.4], [2, 5], [1, 6.4], [0, 6.6]], NAVY, { nu: 12 })); k.put("lamp", ell([0, 115.2, 4], [3, 3, 3], WARM, { nu: 8, nv: 6 }));
        // the way in at the back, and a chart of the crossing on the side toward the dock
        box(p, -13, 7, -D - 1, 13, 104, -D, WHITE, 0.3); box(p, -10.5, 7, -D - 1.8, 10.5, 101, -D - 0.6, mul(NAVY, 1.3), 0.4); kf.put("metal", ell([-7, 52, -D - 3], [1.5, 1.5, 1.5], BRASS, { nu: 8, nv: 6 }), ring([0, 80, -D - 1.9], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 6.6, 1, BRASS, { nu: 5, nv: 18 })); k.put("lamp", round(() => lathe([0, 80, -D - 1.9], [[6.4, 0], [0, 0.4]], tint(WARM, CREAM, 0.2), { nu: 14, F: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] })));
        for (const s of [1, -1]) { box(p, s > 0 ? W - 0.4 : -W - 1.6, 68, -19, s > 0 ? W + 1.6 : -W + 0.4, 112, 19, mul(CEDAR, 0.9), low ? 0 : 0.5); kfaces.push(pic(uv.chart, [s * (W + 1.8), 90, 0], turned(WORLD, [0, 90 * s, 0]), 34, 40)); }
        // the roof: shingles, a white edge, a gold line
        box(p, -W - 9, H, -D - 9, W + 9, H + 5, D + 11, WHITE, e); box(p, -W - 10, H + 4.4, -D - 10, W + 10, H + 7, D + 12, AMBER, low ? 0 : 0.4); { const y0 = H + 7, y1 = H + 24, a = W + 9.4, zb = -D - 9.4, zf = D + 11.4, c = mul(ROOF, 1.05), R = [-9, y1, 1], L = [9, y1, 1], s = flat(); s.quad([-a, y0, zf], [a, y0, zf], L, R, c, { out: [0, 1, 1] }).quad([a, y0, zb], [-a, y0, zb], R, L, c, { out: [0, 1, -1] }).quad([a, y0, zf], [a, y0, zb], L, L, c, { out: [1, 1, 0] }).quad([-a, y0, zb], [-a, y0, zf], R, R, c, { out: [-1, 1, 0] }); k.put("shingle", s); }
        // the sign on the roof, bulbs round its edge
        const sw = 60, sy = 168, sh = 12.7, zs = D + 4; for (const s of [1, -1]) { timber(p, [s * 34, H + 6, zs - 3], [s * 34, sy - sh - 1, zs - 3], 2, 2, mul(IRON, 1.1), 0); timber(p, [s * 34, H + 6, -4], [s * 34, sy - sh - 2.4, zs - 3], 1.2, 1.2, mul(IRON, 1.1), 0); } box(p, -sw - 5.6, sy - sh - 5.6, zs - 2, sw + 5.6, sy + sh + 5.6, zs + 2, INK, low ? 0 : 1); kfaces.push(pic(uv.kiosk, [0, sy, zs + 2.3], WORLD, sw * 2, sh * 2), pic(uv.kiosk, [0, sy, zs - 2.3], BACK, sw * 2, sh * 2));
        const nb = low ? 8 : 14, dot = (x, y, i) => k.put("lamp", ell([x, y, zs + 2.8], [1.8, 1.8, 1.8], i % 2 ? WARM : CREAM, { nu: 6, nv: 4 })); for (let i = 0; i <= nb; i++) for (const s of [1, -1]) dot(-sw - 2.8 + ((2 * sw + 5.6) * i) / nb, sy + s * (sh + 2.8), i); for (const s of [1, -1]) for (const y of [-5, 5]) dot(s * (sw + 2.8), sy + y, y > 0 ? 1 : 2);
        for (const s of [1, -1]) { kf.put("metal", tube([[s * (W + 3), 124, D + 2], [s * (W + 7), 129, D + 5], [s * (W + 7), 126, D + 8]], 0.8, IRON, { nu: 5, nv: 6 })); k.put("lamp", warm(lantern(kf, [s * (W + 7), 126, D + 8], 0.72))); }
        k.put("paint", p); k.put("wood", wood); b.by.solid.push(...K(k.by.solid)); b.by.lamp.push(...k.by.lamp.map((g) => G.place(g, KO, KF))); fine.by.solid.push(...K(kf.by.solid)); faces.push(...kfaces.map((g) => place(g, KO, KF)));
        const P = (x, y, z) => G.at(KO, KF, x, y, z); shines.push([...P(0, 170, 34), 150, mul(GOLD, 0.15), 0], [...P(0, 92, 24), 90, mul(WARM, 0.16), 6], ...[1, -1].map((s) => [...P(s * (W + 7), 111, D + 8), 44, mul(WARM, 0.28), 20])); lit.push([...P(0, 100, 44), 0.6]); }

    /* the mooring lines, over the ferry's side and down to its deck: from the two bollards. Tied up whether it is running or not */
    const lines = () => [[...BITTS[0], [BERTH.x - 37, 5, BERTH.z + 72], [BERTH.x - 27, -13, BERTH.z + 74], 11], [...BITTS[1], [BERTH.x - 41, 3.6, BERTH.z - 84], [BERTH.x - 35, -14.6, BERTH.z - 82], 11]].flatMap(([x, z, cap, end, y]) => [tube(sag([x + 4, y + 5, z], cap, 1.2), 1.2, ROPE, { nu: 5, nv: 8, caps: false }), tube([cap, [cap[0] + 3, cap[1] - 1, cap[2]], end], 1.2, ROPE, { nu: 5, nv: 7, caps: false }), ...[0, 1, 2].map((j) => ring([x, y + j * 2.4, z], WORLD, 5.9, 1.2, ROPE, { nu: 5, nv: 14 }))]);
    /* the gangway: a ramp with cleats to walk on, brass posts, rope to hold */
    const go = bag(); { const g = flat(), A = [GANG.x0, GANG.y0, GANG.z], B = [GANG.x1, GANG.y1, GANG.z], at = (t, y, z) => [mixN(A[0], B[0], t), mixN(A[1], B[1], t) + y, GANG.z + z], n = 5, w = (2 * GANG.half) / n; for (let i = 0; i < n; i++) timber(g, at(0, 0, -GANG.half + (i + 0.5) * w), at(1, 0, -GANG.half + (i + 0.5) * w), w / 2 - 0.2, 1, mul(worn(r), 1.08), low ? 0 : 0.4); for (const s of [1, -1]) timber(g, at(0, -0.2, s * (GANG.half + 1)), at(1, -0.2, s * (GANG.half + 1)), 1.2, 2.1, mul(POST, 0.95), low ? 0 : 0.4);
        const slope = Math.atan2(A[1] - B[1], B[0] - A[0]) / D2R, F = turned(WORLD, [0, 0, -slope]); for (let i = 0; i < 6; i++) g.beam(at((i + 0.8) / 6.6, 1.5, 0), F, [0.9, 0.7, GANG.half - 1], mul(CEDAR, 0.62), 0); go.put("wood", g); const m = flat(); m.beam([GANG.x0 - 3.4, 0.55, GANG.z], WORLD, [4.4, 0.45, GANG.half], mul(IRON, 1.4), 0); go.put("metal", m);
        for (const s of [1, -1]) { const top = [0.07, 0.52, 0.95].map((t) => at(t, 34, s * (GANG.half + 0.6))); for (const [x, y, z] of top) go.put("metal", lathe([x, y - 34, z], [[2.2, 0], [2.2, 2], [1.1, 3], [1.1, 32.4], [2, 33.4], [2.4, 35], [1.8, 36.6], [0, 37.2]], BRASS, { nu: 8 })); for (let i = 0; i < 2; i++) for (const d of [1, 15]) go.put("rope", tube(sag([top[i][0], top[i][1] - d, top[i][2]], [top[i + 1][0], top[i + 1][1] - d, top[i + 1][2]], 2.2), 1.1, ROPE, { nu: 5, nv: 6, caps: false })); }
    }
    const tied = bag(); tied.put("rope", ...lines());
    /* not running: a brass chain from post to post of the second arch with a board hung from it, high enough to be read over the head of whoever stands there, and another chain in the way below it, the kiosk's shutter down with the same board */
    const no = bag(), nope = []; { const z = CHAIN.z, x = ARCH.w - 5, g = flat(), wood = flat(), links = (a, c, d, n, s) => { const P = sag(a, c, d); if (low) return no.put("metal", tube(P, 1.1 * s, BRASS, { nu: 5, nv: 10, caps: false })); for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n), u = G.unit(G.sub(P((i + 0.9) / n), P((i + 0.1) / n))), side = i % 2 ? [0, 0, 1] : G.unit(G.cross(u, [0, 0, 1])); no.put("metal", ring(p, [u, G.cross(side, u), side], 1.9 * s, 0.62 * s, BRASS, { nu: 4, nv: level ? 6 : 8, rx: 1.75, rz: 1 })); } };
        const many = [28, 16, 1][level], big = level ? 1.75 : 1.1; for (const [y, d] of [[131, 5], [54, 9]]) { for (const s of [1, -1]) { box(g, s > 0 ? x - 1 : -x - 0.6, y - 6, z - 3, s > 0 ? x + 0.6 : -x + 1, y + 6, z + 3, mul(BRASS, 0.9), 0.4); no.put("metal", ring([s * (x - 3), y, z], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 2.6, 0.8, BRASS, { nu: 5, nv: 12 })); } links([-x + 5, y - 1, z], [x - 5, y - 1, z], d, many, big); }
        no.put("metal", g); const c = 98, w = 44, h = 14.7; for (const s of [1, -1]) links([s * 30, 128, z], [s * 30, c + h + 1.6, z], 0, 4, 0.9);
        box(wood, -w - 2, c - h - 2, z - 1.4, w + 2, c + h + 2, z + 1.4, INK, low ? 0 : 0.8); nope.push(pic(uv.off, [0, c, z - 1.8], BACK, w * 2, h * 2), pic(uv.off, [0, c, z + 1.8], WORLD, w * 2, h * 2));
        const s = flat(), n = low ? 4 : 9, T = (122 - Y) / n; for (let i = 0; i < n; i++) box(s, -W + 5.4, Y + i * T + 0.2, D - 1.8, W - 5.4, Y + (i + 1) * T, D - 0.4, mul(rgb("#8FB2D8"), 0.62 + 0.06 * (i % 2)), low ? 0 : 0.5); box(s, -W + 5.4, Y, D - 1.8, W - 5.4, Y + 3, D + 0.4, WHITE, 0.4);
        box(s, -27, 80, D + 0.2, 27, 101, D + 1.6, INK, low ? 0 : 0.6); nope.push(place(pic(uv.off, [0, 90.5, D + 1.9], WORLD, 51, 17), KO, KF)); const kb = bag(); kb.put("paint", s); no.put("paint", wood); no.by.solid.push(...K(kb.by.solid)); }

    b.put("wood", f); if (q.nails) fine.put("metal", nails);
    return { solid: b.solid(), fine: fine.solid(), lamp: b.lamp(), faces: G.merge(faces), flags: G.merge(flags), lines: { solid: tied.solid() }, open: { solid: go.solid() }, shut: { solid: no.solid(), faces: G.merge(nope) }, foam, lights: lit, shines };
}
const BLANK = { out: NONE, home: NONE, kiosk: NONE, off: NONE, inside: NONE, wall: NONE, chart: NONE };
export function harborShapes(level = 0, uv = BLANK) { const was = G.detail([1, 0.62, 0.3][level]); try { return build(level, uv); } finally { G.detail(was); } }

/* ---------- the signs and the pictures ---------- */
export const WORDS = { out: "To My Path", home: "Main Lobby", kiosk: "Ferry to My Path", off: "Not running today" };
/** A navy board with a name on it in light. */
const name = (text, { size, edge = false, glow = true, bg = ["#14387E", "#081B45"] }) => (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1]); g.fillStyle = q; g.fillRect(0, 0, w, h); if (edge) { g.strokeStyle = "#F2B33D"; g.lineWidth = h * 0.045; g.beginPath(); g.roundRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84, h * 0.14); g.stroke(); }
    g.textAlign = "center"; g.textBaseline = "middle"; let s = h * size; do { g.font = "800 " + s + "px " + FT; s -= 2; } while (g.measureText(text).width > w * 0.87); if (glow) { g.shadowColor = g.fillStyle = "#F2B33D"; for (const b of [0.22, 0.09]) { g.shadowBlur = h * b; g.fillText(text, w / 2, h * 0.53); } g.shadowBlur = 0; } g.fillStyle = "#FFF3D6"; g.fillText(text, w / 2, h * 0.53);
};
/** Warm planks in lamplight: the kiosk's walls inside. */
function planks(g, w, h, n, lampX = w / 2) { for (let i = 0; i < n; i++) { g.fillStyle = ["#C98B4C", "#D49A58", "#C28345", "#CF9250"][(i * 7) % 4]; g.fillRect((i * w) / n, 0, w / n + 1, h); g.fillStyle = "rgba(70,34,12,.55)"; g.fillRect((i * w) / n, 0, 2, h); } const q = g.createRadialGradient(lampX, h * 0.16, h * 0.04, lampX, h * 0.2, h * 0.95); [[0, "rgba(255,244,205,.95)"], [0.22, "rgba(255,216,140,.55)"], [0.6, "rgba(150,80,30,.12)"], [1, "rgba(60,26,14,.62)"]].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
/** A lighthouse, small: x its middle, y its foot. */
function light0(g, x, y, s) { g.fillStyle = "#FFF6E4"; g.beginPath(); g.moveTo(x - 9 * s, y); g.lineTo(x - 5 * s, y - 40 * s); g.lineTo(x + 5 * s, y - 40 * s); g.lineTo(x + 9 * s, y); g.fill(); g.fillStyle = "#1E3E7E"; g.fillRect(x - 7.7 * s, y - 18 * s, 15.4 * s, 9 * s); g.fillRect(x - 6 * s, y - 34 * s, 12 * s, 8 * s); g.fillStyle = "#F2B33D"; g.fillRect(x - 4 * s, y - 49 * s, 8 * s, 9 * s); g.fillStyle = "#1E3E7E"; g.beginPath(); g.moveTo(x - 7 * s, y - 49 * s); g.lineTo(x, y - 57 * s); g.lineTo(x + 7 * s, y - 49 * s); g.fill(); }
/** A chart of the way over: the town at the bottom, the lighthouse at the top, dots between. */
function chart(g, w, h) {
    g.fillStyle = "#F3E6C8"; g.fillRect(0, 0, w, h); g.fillStyle = "#A9CBE4"; g.fillRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = w * 0.008; for (let i = 0; i < 7; i++) { g.beginPath(); for (let x = 0; x <= 12; x++) { const X = w * (0.07 + 0.072 * x), Y = h * (0.14 + 0.115 * i) + Math.sin(x * 1.3 + i * 2) * h * 0.008; if (x) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); }
    const land = (x, y, a, b) => { g.fillStyle = "#E9D29B"; g.beginPath(); g.ellipse(x, y, a * 1.16, b * 1.22, 0, 0, TAU); g.fill(); g.fillStyle = "#7FA65A"; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); }; land(w * 0.34, h * 0.85, w * 0.2, h * 0.07); land(w * 0.66, h * 0.27, w * 0.17, h * 0.055); land(w * 0.24, h * 0.36, w * 0.08, h * 0.028); land(w * 0.8, h * 0.55, w * 0.07, h * 0.026);
    g.fillStyle = "#1E3E7E"; g.fillRect(w * 0.25, h * 0.79, w * 0.17, h * 0.055); g.fillStyle = "#F2B33D"; g.fillRect(w * 0.315, h * 0.745, w * 0.04, h * 0.05); light0(g, w * 0.67, h * 0.27, w * 0.0042); g.strokeStyle = "#D8492F"; g.lineWidth = w * 0.022; g.lineCap = "round"; g.setLineDash([w * 0.004, w * 0.05]); g.beginPath(); g.moveTo(w * 0.52, h * 0.79); g.quadraticCurveTo(w * 0.82, h * 0.62, w * 0.62, h * 0.35); g.stroke(); g.setLineDash([]); g.strokeStyle = "#1E3E7E"; g.lineWidth = w * 0.018; g.strokeRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92);
}
/** What a student sees through the kiosk's window: planks in lamplight, a shelf of ticket rolls, a clock, the chart, and drawers under them. */
function inside(g, w, h) {
    planks(g, w, h, 9); const u = w / 58, wood = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x * u, y * u, a * u, b * u); };
    // a clock with a brass rim
    { const x = 46.5 * u, y = 15.5 * u, r = 7.2 * u; g.fillStyle = "rgba(60,26,14,.35)"; g.beginPath(); g.arc(x + u * 0.7, y + u * 0.9, r, 0, TAU); g.fill(); g.fillStyle = "#B98530"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = "#FFF8E6"; g.beginPath(); g.arc(x, y, r * 0.84, 0, TAU); g.fill(); g.strokeStyle = "#1E3E7E"; g.lineCap = "round"; for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; g.lineWidth = (i % 3 ? 0.35 : 0.75) * u; g.beginPath(); g.moveTo(x + Math.sin(a) * r * 0.74, y - Math.cos(a) * r * 0.74); g.lineTo(x + Math.sin(a) * r * 0.6, y - Math.cos(a) * r * 0.6); g.stroke(); } const hand = (a, l, t) => { g.lineWidth = t * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l * r, y - Math.cos(a) * l * r); g.stroke(); }; hand(TAU * 0.29, 0.4, 0.95); hand(TAU * 0.5, 0.62, 0.65); g.fillStyle = "#D8492F"; g.beginPath(); g.arc(x, y, u * 0.6, 0, TAU); g.fill(); }
    // the chart, in a frame
    wood(20.4, 11.4, 18, 24, "rgba(60,26,14,.35)"); wood(19.6, 10.4, 18, 24, "#6B4022"); g.save(); g.translate(20.9 * u, 11.7 * u); chart(g, 15.4 * u, 21.4 * u); g.restore();
    // shelves: ticket rolls standing in a row, a tin, two books
    const shelf = (x, y, a) => { wood(x, y + 1.6, a, 1.6, "rgba(50,22,10,.35)"); wood(x, y, a, 1.7, "#8A5630"); wood(x, y, a, 0.4, "#B67A45"); }, roll = (x, y, r, c, d) => { x *= u; y *= u; r *= u; g.fillStyle = d; g.beginPath(); g.arc(x + r * 0.16, y, r, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = d; g.lineWidth = r * 0.07; for (const k of [0.82, 0.64]) { g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.stroke(); } g.fillStyle = "#5A3419"; g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.fill(); };
    shelf(2.4, 17, 14.6); roll(5.6, 13.7, 3.2, "#F6BE4E", "#C98A22"); roll(12.6, 13.9, 3, "#9CC7EC", "#5E8FBE"); shelf(2.4, 30, 14.6); roll(5.4, 27, 2.9, "#F08A76", "#BC5442"); wood(9.6, 23, 2, 7, "#1E3E7E"); wood(11.8, 23.8, 1.8, 6.2, "#3DB277"); wood(13.8, 22.6, 2.2, 7.4, "#F4E8CC"); wood(9.6, 24.4, 2, 0.7, "#F2B33D"); wood(13.8, 24, 2.2, 0.7, "#D8492F"); shelf(41, 32, 14.4); wood(43, 25.6, 6, 6.4, "#2F5FA8"); wood(43, 27.4, 6, 1, "#F2B33D"); wood(42.6, 24.8, 6.8, 1.1, "#23487F"); wood(51, 27.4, 2.6, 4.6, "#F4E8CC"); g.strokeStyle = "#3DB277"; g.lineWidth = 0.6 * u; for (const a of [-0.5, -0.1, 0.4]) { g.beginPath(); g.moveTo(52.3 * u, 27.4 * u); g.lineTo((52.3 + 4 * Math.sin(a)) * u, (27.4 - 5 * Math.cos(a)) * u); g.stroke(); }
    // the back counter and its drawers
    const top = 43; wood(0, top - 0.4, 58, 2.6, "#B8763F"); wood(0, top - 0.4, 58, 0.6, "#F0B26C"); wood(0, top + 2.2, 58, 30, "#7A4827"); wood(0, top + 2.2, 58, 1.2, "rgba(40,16,8,.5)"); for (let i = 0; i < 4; i++) { const x = 2 + i * 13.8; wood(x, top + 5, 12.4, 6.6, "#8F5833"); wood(x, top + 5, 12.4, 0.5, "#BC7E4B"); wood(x + 4.6, top + 7.6, 3.2, 1, "#F2C063"); wood(x, top + 13, 12.4, 8, "#87522F"); wood(x + 4.6, top + 16, 3.2, 1, "#E0AE55"); } wood(23, top - 5.4, 12, 5, "#1E3E7E"); wood(23, top - 5.4, 12, 0.7, "#4C77BE"); wood(24.4, top - 3.6, 9.2, 0.9, "#0D224F"); g.fillStyle = "#FFC766"; g.fillRect(26 * u, (top - 8) * u, 3 * u, 4.4 * u); g.fillStyle = "rgba(255,226,160,.14)"; g.fillRect(0, 0, w, h);
}
export function signsOn(names) {
    return { out: names.put(620, 186, name(WORDS.out, { size: 0.62 })), home: names.put(620, 186, name(WORDS.home, { size: 0.62 })), kiosk: names.put(740, 156, name(WORDS.kiosk, { size: 0.66 })), off: names.put(540, 180, name(WORDS.off, { size: 0.5, edge: true, glow: false, bg: ["#1B4897", "#0A1F4F"] })), inside: names.put(420, 478, inside), wall: names.put(180, 300, (g, w, h) => planks(g, w, h, 5)), chart: names.put(238, 280, chart) };
}

/* ---------- on the screen ---------- */
export async function makeHarbor(T, { S, names, level = 0, rest = async () => {} }) {
    const uv = signsOn(names); await rest(); const g = harborShapes(level, uv); await rest();
    const group = new T.Group(), moves = [], hide = [], put = (x, still = false) => { group.add(x); if (!still) { moves.push(x); hide.push(x); } return x; }, state = { running: true, away: false, up: 0 }, P = [GANG.x0, GANG.y0], far = 1100; let lean = null;
    put(S.mesh(g.solid, S.solid), true); const fine = put(S.mesh(g.fine, S.solid), true); fine.userData.reach = far; put(S.mesh(g.lamp, S.lamp), true); put(S.mesh(g.flags, S.flag), true); await rest();
    const tied = put(S.mesh(g.lines.solid, S.solid)), ramp = put(S.mesh(g.open.solid, S.solid)), no = put(S.mesh(g.shut.solid, S.solid)); let board = null;
    const show = () => { tied.visible = !state.away; ramp.visible = state.running; no.visible = !state.running; if (board) board.visible = !state.running; }, turn = (a) => { if (lean !== null && Math.abs(a - lean) < 1e-4) return; lean = a; const c = Math.cos(a), s = Math.sin(a); ramp.rotation.z = a; ramp.position.set(P[0] - (c * P[0] - s * P[1]), P[1] - (s * P[0] + c * P[1]), 0); }; show();
    return {
        group, moves, hide, lights: g.lights, shines: g.shines, foam: g.foam,
        set(s) { Object.assign(state, s); show(); },
        sign(material) { put(S.mesh(g.faces, material), true); board = put(S.mesh(g.shut.faces, material)); show(); },
        tick(dt, t, lift = 0) { if (ramp.visible) turn(state.up > 0 ? state.up * UP + (1 - state.up) * lean0(lift) : lean0(lift)); },
        /** Every shape was made for the level it started at. Stepping down later only leaves rope, nails and brass out from nearer by (js/onlySeen.js reads reach). */
        tier(k) { fine.userData.reach = far * [1, 0.7, 0.45][k]; },
        end() { group.removeFromParent(); },   // the shapes themselves go with js/coastSkin.js skins().end()
    };
}
/** The gangway turns a little where it is fixed to the dock, so its foot goes up and down with the ferry's deck; UP: how far it is pulled up while the ferry is out. */
const lean0 = (lift) => clamp(lift, -8, 8) / (GANG.x1 - GANG.x0), UP = 1.45;

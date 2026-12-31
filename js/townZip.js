/* ==========================================
   Anchor Board — the zip line's end in Anchor Harbor (Dec 24 2026, QUEUE 387): the station at the east end of the seaside walk, the lines out over the water, the fair's island far off, the empty seat, and
   the ride out and in as the student sees it from the seat. js/town3d.js loads this file (and with it js/fairZip.js, js/fairFar.js and js/fairRide.js) only for a class that has the fair (you.fair is true or
   false, not left out). The station itself is js/fairZip.js's, the same one that stands on the fair's pier; where the seat and the eyes are at every moment is js/fairRide.js's, so the town and the fair draw
   two halves of one ride. Where it stands: js/townMap.js ZIPLINE. Everything given back is on the town's map, but the two cameras, which are on the hall's, as js/hall3d.js wants them.

   makeZip(T, { S, rank, calm, rest, ink(sheet) (paint a picture sheet a little at a time), fine(f) (makes a shape as finely as this level wants it) }) -> {
     group              all of it, to stand in the town; moves: it draws itself plainer from far off, so js/onlySeen.js leaves it alone
     flags              pennants, for the town's own joined ones        shines, lights, solid       as a js/townKit.js kit has them
     stand, away        its shapes: the station; the island and the lines as they look from the ground             air   what casts no shadow   foam   what stands in the water (js/seaWater.js shapes)
     OUT, IN            how long each way is drawn here, in seconds
     board(k)           k 0 to 1 of the way out: from the foot of the stair up to the seat, and away till the town is behind them -> { x, y, z, yaw, pitch, fov }. board(null): nobody rides
     land(k)            the same for coming in, till they stand at js/townMap.js ZIPASHORE. land(null)
     on(yes)            true: only what is in view is drawn, as finely as it can be made out from there (js/onlySeen.js on())
     tick(t, x, z)      one moment, seen from there        end() }
   Nothing in here saves or fetches a thing.
========================================== */
import * as G from "./shape3d.js?v=2";
import { bag, lathe, tube, made } from "./coastSkin.js?v=10";
import { kit, into, dice, STONE, SAND, COOL, WHITE } from "./townKit.js?v=9";
import { sheet } from "./hallKit.js?v=5";
import { flat, lodJoin, boxOf } from "./fairSkin.js?v=7";
import { station, swing, art } from "./fairZip.js?v=7";
import { fairFar, toTown, AT } from "./fairFar.js?v=7";
import { on, line, seat, climb, eyes, when, BOARD, ASHORE, LEAVE, ARRIVE, CLIMB } from "./fairRide.js?v=1";
import { ZIPLINE, ZIPROUND, PROMENADE, toHall } from "./townMap.js?v=20";
import { slab } from "./townSquare.js?v=23";
const { rgb, mul, tint, mixN, clamp, TAU } = G, EYE = 94, SIT = 0.5, OFF = 1.1, OUT = CLIMB + SIT + LEAVE, IN = ARRIVE + OFF, soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/** How far from the true shape the station may be drawn (js/fairSkin.js), and from how far off it is: High, Medium, Low. The island is only ever seen from far. */
const LOOSE = [[0.4, 1, 3, 9, 16, 24], [0.5, 1.2, 3.4, 11, 16, 24], [0.9, 2, 4.2, 14, 18, 24]], BULBS = [0.4, 1, 1.5, 2, 99, 99], FROM = [[240, 560, 1050, 1500, 2300], [200, 480, 900, 1250, 2200], [150, 400, 760, 1050, 2000]], AWAY = [3, 4, 6];

/** The round place in front of the stair: rings of cut stone like the ones at the town's front doors (js/townSquare.js). */
function round(k) {
    const { x, z, r } = ZIPROUND, rnd = dice(77), f = flat(), at = (a, d) => [x + d * Math.sin(a), z + d * Math.cos(a)], lay = (q, y, c, e) => { if ((q[0][1] + q[2][1]) / 2 < PROMENADE.z0 - 3) slab(f, q, y, c, e); }, tone = () => mul(tint(STONE, rnd() > 0.52 ? SAND : COOL, 0.5 * rnd()), mixN(0.84, 1.14, rnd()));
    for (let i = 0, n = Math.round((r - 32) / 26); i < n; i++) { const a = 26 + ((r - 32) * i) / n + 0.5, c = 26 + ((r - 32) * (i + 1)) / n - 0.5, m = Math.round((TAU * (a + c)) / 2 / 38), s = i % 2 ? 0.5 : 0; for (let j = 0; j < m; j++) { const a0 = (TAU * (j + s)) / m + 0.5 / a, a1 = (TAU * (j + 1 + s)) / m - 0.5 / a; lay([at(a0, a), at(a1, a), at(a1, c), at(a0, c)], 0.4 + 0.3 * rnd(), tone()); } }
    for (let i = 0, n = Math.round((TAU * r) / 44); i < n; i++) { const a0 = (TAU * i) / n + 0.4 / r, a1 = (TAU * (i + 1)) / n - 0.4 / r; lay([at(a0, r - 6), at(a1, r - 6), at(a1, r + 2), at(a0, r + 2)], 0.8, mul(tint(STONE, WHITE, 0.32), 0.92 + 0.12 * rnd()), 0.9); }
    k.b.put("stone", f, lathe([x, 0, z], [[25, -0.6], [25, 0.3], [24, 0.8], [0, 0.8]], mul(tint(STONE, WHITE, 0.25), 0.95), { nu: 20 }), lathe([x, 0, z], [[r + 2.6, -1.4], [r + 2.6, -0.48], [0, -0.48]], mul(STONE, 0.5), { nu: 36 }));
}

export async function makeZip(T, { S, rank = 0, calm = false, rest = async () => {}, ink = async (q) => q.work(), fine = (f) => f() }) {
    const names = sheet(640), uv = art(names), group = new T.Group(), k = Object.assign(kit(), { plants: [] }), all = [], fair = (x, y, z) => { const [a, c] = toTown(x, z); return [a, y, c]; };
    fine(() => { into(k, station(uv, { name: "z-fair", base: 84 }), [ZIPLINE.x, 0, ZIPLINE.z], ZIPLINE.yaw); round(k); }); await rest();
    /** What of it is in view is asked as each picture is made (js/onlySeen.js does the same for the rest of the town): a shape none of whose boxes the camera sees isn't drawn, and from further off its plainer
        versions are. Until live, all of it is there, for the shadows. boxes: [x0, y0, z0, x1, y1, z1] on the town's map. */
    const M4 = new T.Matrix4(), V = new T.Vector3(), W = new Float32Array(24); let live = false, riding = false;
    const walls = (cam, x) => { const e = M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(x.matrixWorld).elements; for (let q = 0; q < 6; q++) { const r = q >> 1, n = q & 1 ? -1 : 1; for (let c = 0; c < 4; c++) W[q * 4 + c] = e[c * 4 + 3] + n * e[c * 4 + r]; } }, inView = (b) => { for (let q = 0; q < 24; q += 4) if (W[q] * b[W[q] > 0 ? 3 : 0] + W[q + 1] * b[W[q + 1] > 0 ? 4 : 1] + W[q + 2] * b[W[q + 2] > 0 ? 5 : 2] + W[q + 3] < 0) return false; return true; };
    const watch = (x, runs, boxes, from) => { x.frustumCulled = false; const r = x.geometry.drawRange; x.onBeforeRender = (a, b, cam) => { let n = 0; if (live) { walls(cam, x); if (!boxes.some(inView)) { r.start = 0; r.count = -1; return; } V.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M4.copy(x.matrixWorld).invert()); const b0 = boxes[0], d = Math.hypot(Math.max(0, b0[0] - V.x, V.x - b0[3]), Math.max(0, b0[1] - V.y, V.y - b0[4]), Math.max(0, b0[2] - V.z, V.z - b0[5])); while (n < from.length && d > from[n]) n++; } const q = runs[Math.min(n, runs.length - 1)]; r.start = q[0]; r.count = q[1] || -1; }; return x; };
    const add = (shapes, m, loose, from = [], boxes = null) => { const g = lodJoin(shapes, loose), x = S.mesh(g, m); x.matrixAutoUpdate = false; all.push(x); group.add(x); x.geometry.setDrawRange(...g.runs[0]); watch(x, g.runs, boxes || [g.box], from); return { g, x }; };
    const body = add(k.b.by.solid, S.solid, LOOSE[rank], FROM[rank]), bulb = add(k.b.by.lamp, S.lamp, BULBS, FROM[rank], [body.g.box]); await rest(); await ink(names); const signs = S.mesh(G.merge(k.faces), S.paint(names.tex(), 0.95)); signs.matrixAutoUpdate = false; group.add(signs); all.push(signs); watch(signs, [[0, Infinity], [0, 0]], [body.g.box], [FROM[rank][3]]);
    // far off: the island as it looks from here, and the two lines all the way to it
    const far = bag(); fine(() => fairFar(far, rank)); const isle = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], lines = []; far.by.solid.forEach((g) => boxOf(g.p, isle)); const ropes = [];
    for (const way of ["out", "home"]) { ropes.push(made("metal", tube((t) => fair(...line(way, t)), 1.9, mul(rgb("#8D97A8"), 0.55), { nu: 4, nv: [30, 22, 14][rank], caps: false }))); for (let i = 0; i < 6; i++) { const a = fair(...line(way, i / 6)), c = fair(...line(way, (i + 1) / 6)); lines.push([0, 1, 2].map((q) => Math.min(a[q], c[q]) - (q === 1 ? 12 : 2)).concat([0, 1, 2].map((q) => Math.max(a[q], c[q]) + 2))); } }
    far.by.solid.push(...ropes); const gone = [2000, ...(rank > 1 ? [4000] : [])], sea = add(far.by.solid, S.solid, [0, 12, 1e9], gone, [isle]), dots = add(far.by.lamp, S.lamp, [AWAY[rank], 24, 1e9], gone, [isle]), away = [sea.x, dots.x], all0 = sea.g.runs[0][1], land = all0 - lodJoin(ropes, [0]).runs[0][1], out = () => riding && way === "out"; await rest();
    // The island and the lines are one shape, the lines last: either can be left out. From Harbor Park the island is plainer (its second version, without the lines), and at Low it isn't drawn from the park's far end
    { const r = sea.x.geometry.drawRange, was = sea.x.onBeforeRender; sea.x.onBeforeRender = (a, b, cam) => { was(a, b, cam); if (!live || r.start) return; const yes = r.count > 0 && !out(), l = (riding || Math.hypot(V.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M4.copy(sea.x.matrixWorld).invert()).x - ZIPLINE.x, V.z - ZIPLINE.z) < 1500) && lines.some(inView); r.start = yes ? 0 : land; r.count = (yes ? land : 0) + (l ? all0 - land : 0) || -1; }; }
    { const r = dots.x.geometry.drawRange, was = dots.x.onBeforeRender; dots.x.onBeforeRender = (a, b, cam) => { was(a, b, cam); if (live && out()) r.count = -1; }; }
    // The island as they see it from the seat, going out: the finer one (js/fairFar.js seat), at every level, since the whole town is behind them then. Only then is it drawn, and what stands for it from the ground isn't.
    const seen = bag(); fairFar(seen, 0, undefined, true); await rest(); const whole = seen.solid(); await rest(); const close = [[whole, S.solid], [seen.lamp(), S.lamp]].map(([g, m]) => { const x = S.mesh(g, m); x.matrixAutoUpdate = x.visible = false; all.push(x); group.add(x); return x; }); await rest();
    // the empty seat: a thing of its own, since it flies
    const hung = add(fine(() => swing()).b.by.solid, S.solid, [LOOSE[rank][0], LOOSE[rank][1], LOOSE[rank][2]], FROM[rank].slice(0, 2)).x; hung.matrixAutoUpdate = true; hung.rotation.order = "YXZ";
    let way = "out", u = 0; const hang = (sway = 0) => { const s = seat(way, u), [x, y, z] = fair(s.x, s.y, s.z); hung.position.set(x, y, z); hung.rotation.set(s.tilt + sway, s.yaw + (AT.yaw * Math.PI) / 180, 0); }; hang();

    /** A camera on the fair's map as js/hall3d.js wants it: on the hall's, with the way it looks. */
    const view = (p, t, fov) => { const [x, z] = toHall(...toTown(p[0], p[2])), [a, c] = toHall(...toTown(t[0], t[2])); return { x, y: p[1], z, yaw: Math.atan2(x - a, z - c), pitch: Math.atan2(t[1] - p[1], Math.hypot(x - a, z - c)), fov }; };
    /** Standing on the station's own map with the eyes at y, looking yaw round and pitch up. */
    const from = (x, y, z, yaw, pitch) => ({ p: on("town", x, y, z), t: on("town", x + 300 * Math.sin(yaw), y + 300 * Math.tan(pitch), z + 300 * Math.cos(yaw)), fov: 66 }), blend = (a, b, n) => ({ p: G.lerp(a.p, b.p, n), t: G.lerp(a.t, b.t, n), fov: mixN(a.fov, b.fov, n) }), show = (q) => view(q.p, q.t, q.fov);
    /** Up the winding stair. They look out at the fair the whole way, not round and round with the steps. */
    const up = (n) => { const c = climb(n), s = soft(n); return from(c.x, c.y + EYE, c.z, BOARD.yaw * (1 - s), mixN(0.2, -0.07, s)); };
    const ride = (w, n) => { way = w; u = n; riding = true; hang(); close.forEach((x) => { x.visible = out(); }); return eyes(w, n); }, done = () => { riding = false; close.forEach((x) => { x.visible = false; }); return null; }, near = () => { way = "out"; u = 0; hang(); };
    return {
        group, flags: k.flags, shines: k.shines, lights: k.lights, solid: k.solid, OUT, IN, stand: [body.x, bulb.x, signs], away, air: [...away, ...close, hung], foam: { ...body.g, i: body.g.i.subarray(0, body.g.runs[0][1]) }, on(yes) { live = yes; },
        board(n) { if (n == null) { near(); return done(); } const t = clamp(n, 0, 1) * OUT; if (t < CLIMB) { ride("out", 0); return show(up(t / CLIMB)); } if (t < CLIMB + SIT) return show(blend(up(1), ride("out", 0), soft((t - CLIMB) / SIT))); return show(ride("out", when("leave", (t - CLIMB - SIT) / LEAVE))); },
        land(n) { if (n == null) return done(); const t = clamp(n, 0, 1) * IN; if (t < ARRIVE) return show(ride("home", when("arrive", t / ARRIVE))); return show(blend(ride("home", 1), from(ASHORE.x, EYE, ASHORE.z, ASHORE.yaw, 0), soft((t - ARRIVE) / OFF))); },   // the seat stays where they got out, till they have walked off
        tick(t, x, z) {
            const d = Math.hypot(x - ZIPLINE.x, z - ZIPLINE.z); hung.visible = d < 1500 || riding; if (riding) return;
            if (way === "home" && d > 700) near(); hang(calm ? 0 : 0.035 * Math.sin(t * 1.1));
        },
        end() { all.forEach((x) => x.geometry.dispose()); names.end(); },
    };
}

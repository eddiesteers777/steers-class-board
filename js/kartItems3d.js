/* ==========================================
   Anchor Board — how item boxes and what comes out of them look (Dec 26 2026, QUEUE 406): a rope-bound crate floating in a life ring with a pennant on top, and what each item puts on a kart that uses it. The rules are
   js/kartItems.js. Our own shapes: a harbor's things, nobody else's game.
     SHAPES     { name(b) }: solid shapes for js/kartFun3d.js's one draw, beside its own (MAKE there), so all of this costs no draw of its own and at most about 3,000 triangles
     COPIES     how many of each can be there at once
     makeShow({ calm, world }) -> show
       show.recs                         [{ kind, x, y, z, size, q: [4], on, tint }]: js/kartFun3d.js draws those that are on
       show.set(mode, t, frameOf) -> did what is there change?     each picture. frameOf(id): the kart's own frame as 16 numbers (js/kartCars3d.js car.at.elements), or null
       show.spots                        the light on the road under each box: [{ x, y, z, corners: 12 numbers, on }]
   Two sails, one to each side, so the road ahead stays in view.
========================================== */
import * as G from "./shape3d.js?v=2";
import { tube, ell, ring, surf, lathe } from "./coastSkin.js?v=10";
import { flat } from "./fairSkin.js?v=7";
import { BRASS, ROPE } from "./townKit.js?v=9";
const { rgb, mul, turned, WORLD, TAU, clamp, mixN } = G, WOOD = rgb("#B07A45"), PALE = rgb("#D2A26A"), DEEP = rgb("#7E5230"), NAVY = rgb("#1E3E7E"), GOLD = rgb("#F2B33D"), CORAL = rgb("#DD5648"), IVORY = rgb("#F1E8D3");
/** A life ring: four stripes of canvas and the rope round it. rx, rz: how wide and how long. */
function float(b, y, rx, rz, r, n = 8) {
    const R = (rx + rz) / 2, ex = { rx: rx / R, rz: rz / R }, d = 360 / n; for (let i = 0; i < n; i++) b.put("smooth", ring([0, y, 0], WORLD, R, r, i % 2 ? IVORY : CORAL, { nu: 10, nv: Math.max(4, Math.round(32 / n)), from: i * d, to: (i + 1) * d, ...ex }));
    for (let i = 0; i < n; i += 2) { const a = (i + 0.5) * d * G.D2R; b.put("rope", ring([Math.sin(a) * rx, y, Math.cos(a) * rz], turned(turned(WORLD, [0, a / G.D2R, 0]), [0, 0, 90]), r + 0.6, 1.6, ROPE, { nu: 4, nv: 12 })); }
}
export const SHAPES = {
    /** Its middle is at 0. */
    ibox(b) {
        const f = flat(), m = flat(), r = 25, h = 25; f.box(-r, -h, -r, r, h, r, [mul(WOOD, 0.78), mul(PALE, 1.05)], { low: false }); for (const x of [1, -1]) for (const z of [1, -1]) f.beam([x * r, 0, z * r], WORLD, [4, h + 1.5, 4], [mul(DEEP, 0.95), WOOD], 0.8); for (const y of [-h + 3, h - 3]) for (const s of [1, -1]) { f.beam([0, y, s * (r + 0.4)], WORLD, [r - 3, 4, 2], WOOD, 0, { ends: false }); f.beam([s * (r + 0.4), y, 0], WORLD, [2, 4, r - 3], WOOD, 0, { ends: false }); } b.put("wood", f);
        for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) m.beam([x * (r + 1.4), y * (h - 1.4), z * (r + 1.4)], WORLD, [4.2, 4.6, 4.2], BRASS, 1); b.put("metal", m); b.put("rope", tube([[0, -h - 1, r + 3], [0, h + 1, r + 3], [0, h + 2.4, 0], [0, h + 1, -r - 3], [0, -h - 1, -r - 3]], 2.2, ROPE, { nu: 5, nv: 10 }));
        float(b, -6, 50, 50, 11); b.put("smooth", tube([[0, h, 0], [0, h + 62, 0]], 1.8, IVORY, { nu: 6, nv: 1 })); b.put("metal", ell([0, h + 63, 0], [3.4, 3.4, 3.4], BRASS, { nu: 8, nv: 6 })); const p = flat(); for (const s of [1, -1]) p.quad([1, h + 60, 0], [1, h + 26, 0], [50, h + 43, 0], [50, h + 43, 0], GOLD, { out: [0, 0, s] }); b.put("cloth", p);
    },
    /** Round the kart, low. */
    iring(b) { float(b, 24, 54, 74, 12, 10); },
    /** On two little masts behind the seat, spread like wings, full of wind. */
    isail(b) {
        for (const s of [1, -1]) { b.put("wood", tube([[s * 26, 26, -34], [s * 40, 150, -30]], 2.4, PALE, { nu: 6, nv: 1 }), tube([[s * 30, 52, -33], [s * 106, 64, -30]], 1.9, PALE, { nu: 6, nv: 1 }));
            for (let i = 0; i < 4; i++) for (const flip of [true, false]) b.put("cloth", surf(4, 5, (u, v) => { const a = (i + u) / 4, w = v, x0 = mixN(32, 104, a), top = mixN(148, 66, a), y = mixN(54 + 11 * a, top, w), x = mixN(x0, mixN(39, 98, a), w), puffed = 26 * Math.sin(Math.PI * clamp(a * 0.9 + 0.05, 0, 1)) * Math.sin(Math.PI * clamp(w * 0.85 + 0.08, 0, 1)); return [s * x, y, -32 + puffed]; }, i % 2 ? CORAL : IVORY, { round: false, flip, keep: "all" })); b.put("rope", tube([[s * 106, 64, -30], [s * 30, 30, 20]], 0.9, ROPE, { nu: 4, nv: 1 })); }
    },
    /** Two boards and pleated leather between them, on the back of the kart, the brass nose pointing back. */
    ibell(b) { const Y = 48, Z = -66, f = flat(), m = flat(); for (const s of [1, -1]) { const F = turned(WORLD, [s * 9, 0, 0]); f.beam([0, Y + s * 13, Z], F, [21, 1.8, 16], [WOOD, PALE], 1); m.beam([0, Y + s * 15.4, Z], F, [22, 1, 2.6], BRASS, 0.5); } f.beam([0, Y + 18, Z + 24], WORLD, [3, 3, 12], DEEP, 1); b.put("wood", f); b.put("metal", m); for (let i = 0; i < 6; i++) b.put("cloth", ring([0, Y - 10 + i * 4, Z], WORLD, i % 2 ? 11.5 : 17, 2.6, i % 2 ? mul(NAVY, 0.7) : NAVY, { nu: 6, nv: 14, rx: 1.12, rz: 0.88 })); b.put("metal", lathe([0, Y, Z - 14], [[7.4, 0], [6, 6], [3.4, 17], [5.6, 24], [0, 24]], BRASS, { nu: 12, F: turned(WORLD, [-90, 0, 0]) })); },
    /** The little crane the tow line runs from: over the helmet, so the driver sees where it goes. */
    imast(b) { b.put("wood", tube([[0, 30, -46], [0, 132, -40], [0, 156, -8]], 2.6, PALE, { nu: 7, nv: 6 })); b.put("rope", tube([[0, 64, -44], [0, 154, -6]], 1, ROPE, { nu: 4, nv: 1 })); b.put("metal", ring([0, 154, -4], turned(WORLD, [0, 0, 90]), 8, 2.8, BRASS, { nu: 6, nv: 14 }), ell([0, 30, -46], [6, 4, 6], BRASS, { nu: 8, nv: 5 })); },
    /** A length of the tow line and one of its floats, along z from 0 to 62. */
    ilink(b) { b.put("rope", tube([[0, 0, 0], [0, -2.5, 31], [0, 0, 62]], 2.6, ROPE, { nu: 5, nv: 4 })); b.put("smooth", ell([0, -2.5, 31], [9, 9, 12.5], CORAL, { nu: 10, nv: 7 }), ring([0, -2.5, 31], turned(WORLD, [90, 0, 0]), 8.2, 1.9, IVORY, { nu: 4, nv: 10 })); },
};
export const COPIES = { ibox: 4, iring: 3, isail: 3, ibell: 4, imast: 3, ilink: 28 };
const LINKS = 13, BACK = 1.6;   // BACK: seconds before a box the student took is there again

export function makeShow({ calm = false, world }) {
    const recs = [], pool = {}, spots = [], W = {}, none = [1, 1, 1]; for (const kind in COPIES) pool[kind] = Array.from({ length: COPIES[kind] }, () => { const r = { kind, x: 0, y: 0, z: 0, size: 1, q: [0, 0, 0, 1], on: false, tint: none }; recs.push(r); return r; }); let had = "", row = null;
    /** A frame's turn as four numbers. */
    function turnOf(e, q) { const t = e[0] + e[5] + e[10]; let x, y, z, w; if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (e[6] - e[9]) / s; y = (e[8] - e[2]) / s; z = (e[1] - e[4]) / s; } else if (e[0] > e[5] && e[0] > e[10]) { const s = Math.sqrt(1 + e[0] - e[5] - e[10]) * 2; w = (e[6] - e[9]) / s; x = s / 4; y = (e[4] + e[1]) / s; z = (e[8] + e[2]) / s; } else if (e[5] > e[10]) { const s = Math.sqrt(1 + e[5] - e[0] - e[10]) * 2; w = (e[8] - e[2]) / s; x = (e[4] + e[1]) / s; y = s / 4; z = (e[9] + e[6]) / s; } else { const s = Math.sqrt(1 + e[10] - e[0] - e[5]) * 2; w = (e[1] - e[4]) / s; x = (e[8] + e[2]) / s; y = (e[9] + e[6]) / s; z = s / 4; } q[0] = x; q[1] = y; q[2] = z; q[3] = w; }
    const yaw = (q, a) => { q[0] = q[2] = 0; q[1] = Math.sin(a / 2); q[3] = Math.cos(a / 2); }, grow = (u) => (u < 1 ? 1 + 0.35 * Math.sin(u * Math.PI) - (1 - u) * (1 - u) : 1);
    /** Rides on a kart. */
    function on(kind, e, size) { const r = pool[kind].find((q) => !q.on); if (!r) return; r.on = true; r.x = e[12]; r.y = e[13]; r.z = e[14]; r.size = size; turnOf(e, r.q); }
    function lay(items) { row = items.row; spots.length = 0; for (const b of row) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), R = 74, k = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = b.x + c * i * R + s * j * R, Z = b.z - s * i * R + c * j * R; k.push(X, world.surface(X, Z, b.y + 40, W).y + 3, Z); } spots.push({ x: b.x, y: b.y, z: b.z, corners: k, on: true }); } }
    function set(mode, t, frameOf) {
        const items = mode.items || null; for (const r of recs) r.on = false; if (!items) { for (const s of spots) s.on = false; row = null; const was = had; had = ""; return was !== ""; } if (row !== items.row) lay(items); const y = calm ? 0 : t;
        items.row.forEach((b, i) => { const r = pool.ibox[i], u = (b.pop - BACK) / 0.35; spots[i].on = u > 0; if (u <= 0) return; r.on = true; r.x = b.x; r.z = b.z; r.y = b.y + 56 + Math.sin(y * 2.1 + i * 1.3) * 6 + (b.nod < 0.6 ? Math.sin((b.nod / 0.6) * Math.PI) * 60 : 0); r.size = clamp(grow(u), 0.05, 1.4); yaw(r.q, b.yaw + 0.5 + i * 0.7 + y * 0.7); });
        for (const c of mode.cars) {
            const k = c.k, q = k.using; if (!q && !(k.item && k.item.id === "puff") && !(c.blown > 0)) continue; const e = frameOf(c.rider.id); if (!e) continue;
            if (q) { const u = q.t / 0.3, s = q.u < 0.06 ? Math.max(0.05, q.u / 0.06) : clamp(grow(u), 0.05, 1.4); if (q.id === "ring") on("iring", e, s); else if (q.id === "sail") on("isail", e, s); else if (q.id === "line") { on("imast", e, s); if (k.rope) rope(e, k.rope, q.t); } }
            if ((k.item && k.item.id === "puff") || c.blown > 0) on("ibell", e, c.blown > 0.75 ? 1 + 0.3 * Math.sin(((1.15 - c.blown) / 0.4) * Math.PI) : 1);
        }
        let now = ""; for (const r of recs) now += r.on ? "1" : "0"; const was = had; had = now; return now !== was;
    }
    /** From the little crane to the far end, hanging a little, in lengths. */
    function rope(e, to, t) {
        const x0 = e[12] + e[8] * -4 + e[4] * 149, y0 = e[13] + e[9] * -4 + e[5] * 149, z0 = e[14] + e[10] * -4 + e[6] * 149, dx = to.x - x0, dy = to.y + 58 - y0, dz = to.z - z0, all = Math.hypot(dx, dy, dz), d = all * clamp(t / 0.35, 0.1, 1), n = Math.min(LINKS, Math.max(1, Math.round(d / 62))); if (all < 30) return; let px = x0, py = y0, pz = z0;
        for (let i = 1; i <= n; i++) { const u = (i / n) * (d / all), v = i / n, X = x0 + dx * u, Z = z0 + dz * u, Y = y0 + dy * u - 20 * Math.sin(Math.PI * v) * Math.min(1, d / 500), r = pool.ilink.find((q) => !q.on); if (!r) return; const ax = X - px, ay = Y - py, az = Z - pz, l = Math.hypot(ax, ay, az) || 1, h = Math.atan2(ax, az), p = -Math.asin(clamp(ay / l, -1, 1)); r.on = true; r.x = px; r.y = py; r.z = pz; r.size = l / 62; const a = Math.sin(h / 2), b = Math.cos(h / 2), c = Math.sin(p / 2), g = Math.cos(p / 2); r.q[0] = b * c; r.q[1] = a * g; r.q[2] = -a * c; r.q[3] = b * g; px = X; py = Y; pz = Z; }
    }
    return { recs, spots, set };
}

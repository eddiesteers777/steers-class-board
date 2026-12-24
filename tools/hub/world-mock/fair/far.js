/* Mock-up only (Dec 24 2026): the fair as you see it from Anchor Harbor, across the water. Plain joined shapes, for js/town3d.js faraway(): no more draws there, few triangles.
   AT: the island's place on the town's map (js/townMap.js) and how it is turned: the pier points at the town square, so the big wheel shows as a full circle from there.
   check.mjs measures the gaps to the town's shore, the ferry's way and the nearest My Path island. toTown(x, z): from the fair's map to the town's. */
import * as G from "../../../../js/shape3d.js?v=2";
import { flat, tube, lathe, ell, surf } from "../../../../js/coastSkin.js?v=4";
import { ISLE, landD, WHEEL, CAROUSEL, PIER, GATE, BOOTHS, ZONES, ZIP, END } from "./plan.js";
const { rgb, mul, TAU, D2R } = G;
export const AT = { x: 3597, z: 2161, yaw: -125 }, SEA = -46;
const C = Math.cos(AT.yaw * D2R), S = Math.sin(AT.yaw * D2R);
export const toTown = (x, z) => [AT.x + x * C + z * S, AT.z - x * S + z * C], fromTown = (X, Z) => [(X - AT.x) * C - (Z - AT.z) * S, (X - AT.x) * S + (Z - AT.z) * C];
/** The zip line's station in town, on the town's map: the end of the seaside walk. */
export const TOWNSTOP = { x: toTown(ZIP.x, ZIP.far)[0], z: toTown(ZIP.x, ZIP.far)[1], yaw: AT.yaw + 180 };
const NAVY = rgb("#1E3E7E"), CREAM = rgb("#F3E7CF"), CORAL = rgb("#D9573F"), GOLD = rgb("#F2B33D"), SEAF = rgb("#4FA59A"), SAND = rgb("#CDB48C"), GRASS = rgb("#4E6E38"), PINE = rgb("#2C4A2E"), WOOD = rgb("#8A6A4C"), WARM = rgb("#FFC766"), WHITE = rgb("#EDE6DA");
/** Adds it to b (a js/coastSkin.js bag). level 2 (Low) leaves out the trees and half the wheel's spokes. slide: where the lighthouse slide stands. */
export function fairFar(b, level = 0, slide = [1205, -610]) {
    const P = (x, y, z) => { const q = toTown(x, z); return [q[0], y, q[1]]; }, f = flat(), glow = flat(), low = level > 1;
    { const edge = (a, d) => { let lo = 100, hi = 3000; const s = Math.sin(a), c = Math.cos(a); for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (landD(ISLE.x + s * m, ISLE.z + c * m) < d) lo = m; else hi = m; } return [s * lo, c * lo]; }, N = low ? 28 : 48, ringAt = (d, y) => (u) => { const [x, z] = edge(u * TAU, d); return P(x, y, z); }, rows = [ringAt(-240, 3), ringAt(-90, 2), ringAt(-30, -20), ringAt(40, -64)];
      b.put("sand", surf(N, 2, (u, v) => rows[1 + Math.round(v * 2)](u), (u, v) => mul(SAND, 1 - 0.3 * v), { flip: true, keep: "all" })); b.put("turf", surf(N, 1, (u, v) => (v ? rows[1](u) : P(0, 5, 0)), GRASS, { flip: true, keep: "all" })); }
    // the big wheel: two rims, spokes, cars, its legs
    { const { x, z, r, hub } = WHEEL, at = (a, q, o) => P(x + q * Math.sin(a), hub + q * Math.cos(a), z + o), n = low ? 24 : 40, spokes = low ? 8 : 16; for (const o of low ? [0] : [-34, 34]) b.put("paint", tube((t) => at(t * TAU, r, o), 9, WHITE, { nu: 5, nv: n, caps: false })); b.put("lamp", tube((t) => at(t * TAU, r + 4, 44), 5, mul(WARM, 0.95), { nu: 4, nv: n, caps: false }));
      for (let i = 0; i < spokes; i++) { const a = (i * TAU) / spokes; b.put("paint", tube([at(a, 0, 0), at(a, r, 0)], 4.5, i % 2 ? WHITE : NAVY, { nu: 4, nv: 1, caps: false })); b.put("paint", ell(at(a, r + 6, 0).map((v, k) => (k === 1 ? v - 26 : v)), [27, 25, 27], [CORAL, GOLD, SEAF, NAVY][i % 4], { nu: 7, nv: 5 })); }
      b.put("paint", ell(P(x, hub, z), [34, 34, 34], GOLD, { nu: 8, nv: 6 })); for (const s of [1, -1]) for (const o of [-74, 74]) b.put("paint", tube([P(x, hub, z + o * 0.6), P(x + s * 200, 0, z + o * 1.6)], 13, WHITE, { nu: 5, nv: 1, caps: false })); }
    // the lighthouse slide, in the fair's stripes
    { const [x, z] = slide, h = 470, rr = (y) => 88 - (34 * y) / h, bands = 7; for (let i = 0; i < bands; i++) b.put("paint", lathe(P(x, 0, z), [[rr((i * h) / bands), (i * h) / bands], [rr(((i + 1) * h) / bands), ((i + 1) * h) / bands]], i % 2 ? CREAM : CORAL, { nu: 12 })); b.put("paint", lathe(P(x, 0, z), [[74, h], [74, h + 9], [0, h + 9]], NAVY, { nu: 12 }), lathe(P(x, 0, z), [[52, h + 62], [0, h + 128]], CORAL, { nu: 12 })); b.put("lamp", lathe(P(x, 0, z), [[42, h + 9], [42, h + 62]], mul(WARM, 1.05), { nu: 10 })); }
    // the zip line's tower on the pier: two crossed panels of legs, the deck, the striped roof
    { const x = ZIP.x + ZIP.off, z = ZIP.z, y = ZIP.high; for (const [a, c] of [[-50, -50], [50, -50], [50, 50], [-50, 50]]) b.put("paint", tube([P(x + a, 0, z + c), P(x + a * 0.9, y + 60, z + c * 0.9)], 7, WOOD, { nu: 4, nv: 1, caps: false })); b.put("paint", lathe(P(x, 0, z), [[78, y - 128], [78, y - 114], [0, y - 114]], WOOD, { nu: 6 }), lathe(P(x, 0, z), [[86, y + 60], [0, y + 136]], CORAL, { nu: 8 })); b.put("lamp", ell(P(x, y + 44, z), [13, 13, 13], WARM, { nu: 6, nv: 4 })); }
    // tents: the carousel, the booths, the kart and putt-putt houses
    const tent = (x, z, r, h, top, c) => { b.put("paint", lathe(P(x, 0, z), [[r * 0.92, 0], [r * 0.92, h]], CREAM, { nu: 8 }), lathe(P(x, 0, z), [[r * 1.12, h - 6], [r * 0.5, h + top * 0.42], [0, h + top]], c, { nu: 8 })); }; tent(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r, 150, 130, CORAL); b.put("lamp", lathe(P(CAROUSEL.x, 0, CAROUSEL.z), [[CAROUSEL.r * 1.02, 128], [CAROUSEL.r * 1.02, 150]], mul(WARM, 0.9), { nu: 14 }));
    BOOTHS.forEach((q, i) => tent(q.x, q.z, 118, 140, 88, [CORAL, NAVY, GOLD, SEAF][i % 4])); tent(ZONES.kart.x[1] - 150, 640, 130, 130, 90, NAVY); tent(ZONES.putt.x[0] + 130, 560, 90, 120, 80, SEAF);
    // the gate and the pier
    { const box = (x0, x1, z0, z1, y0, y1, c) => { const q = [P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)].map((p) => [p[0], p[2]]), out = [[0, -1], [1, 0], [0, 1], [-1, 0]]; for (let i = 0; i < 4; i++) { const a = q[i], e = q[(i + 1) % 4], n = [out[i][0] * C + out[i][1] * S, 0, -out[i][0] * S + out[i][1] * C]; f.quad([a[0], y0, a[1]], [e[0], y0, e[1]], [e[0], y1, e[1]], [a[0], y1, a[1]], c, { out: n }); } f.quad(...q.map((a) => [a[0], y1, a[1]]), c, { out: [0, 1, 0] }); };
      for (const s of [1, -1]) { box(s * GATE.half - 34, s * GATE.half + 34, GATE.z - 34, GATE.z + 34, 0, 250, NAVY); b.put("paint", lathe(P(s * GATE.half, 250, GATE.z), [[50, 0], [0, 84]], GOLD, { nu: 8 })); } box(-GATE.half, GATE.half, GATE.z - 12, GATE.z + 12, 178, 236, CORAL); box(-PIER.w, PIER.w, PIER.z0, PIER.z1, -12, 0, WOOD); box(END.x0, END.x1, END.z0, END.z1, -12, 0, WOOD);
      glow.quad([...P(-120, 192, GATE.z + 14)], [...P(120, 192, GATE.z + 14)], [...P(120, 222, GATE.z + 14)], [...P(-120, 222, GATE.z + 14)], mul(WARM, 0.95), { out: [S, 0, C] }); for (let z = PIER.z0 + 40; z < PIER.z1; z += 105) for (const s of [1, -1]) b.put("lamp", ell(P(s * PIER.w, 92, z), [9, 10, 9], WARM, { nu: 5, nv: 4 })); }
    if (!low) for (let i = 0; i < 44; i++) { const a = i * 2.39996, k = 0.86 + 0.1 * ((i * 0.37) % 1), x = Math.sin(a) * 1480 * k, z = Math.cos(a) * 1080 * k; if (z > 500 && Math.abs(x) < 430) continue; const h = 100 + 70 * ((i * 0.61) % 1); b.put("turf", lathe(P(x, 0, z), [[h * 0.34, h * 0.1], [h * 0.3, h * 0.5], [0, h]], PINE, { nu: 6 })); }
    b.put("paint", f); b.put("lamp", glow); return b;
}

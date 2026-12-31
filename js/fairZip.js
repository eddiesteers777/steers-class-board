/* Anchor Board (Dec 24 2026, QUEUE 387). Eddie: "make the way you get to it a zip line". Two lines side by side between the end of the town's seaside walk and the fair's pier: one flies out, one flies home. Each end is the
   same station: a tower you launch from, and beside it the deck the other line lands on. Riders sit in a swing seat with a strap across, so nobody hangs by their hands.
   station(uv, o) -> kit in its own frame: 0, 0 is its middle on the ground, +z points at the other station. o: { base (how far its posts go down), long (draw the lines too, that many units to the other end) }.
   line(way, u) -> [x, y, z] on the fair's map: way "out" (town to fair) or "home", u 0 at the launch to 1 at the landing. rider(k, way, u, col): the trolley, ropes and seat there; it returns where the student sits.
   js/fairWorld.js puts it on the island, and the town (js/town3d.js) has the same station at the end of its seaside walk while the fair is open. */
import * as G from "./shape3d.js?v=2";
import { tube, lathe, ell, ring } from "./coastSkin.js?v=10";
import { flat, atOnce } from "./fairSkin.js?v=7";
import { kit, into, signArt, pic, post, worn, dice, bulbs, timber, flagpole, bunting, CEDAR, POST, ROPE, IRON, BRASS, WARM, CREAM, WHITE, NAVY } from "./townKit.js?v=9";
import { ZIP } from "./fairPlan.js?v=1";
const { rgb, mul, light, dark, turned, WORLD, TAU, D2R, mixN } = G, CORAL = rgb("#E2584C"), GOLD = rgb("#F2B33D"), STEEL = rgb("#8D97A8"), H = ZIP.high, Z = ZIP, HALF = 50, ROOF = H + Z.hang + 26;
const LONG = Z.far - Z.z;
/** Along the line: from the launch (0) to the landing (1), as steps toward the other station: [along, y]. */
const dip = (u) => mixN(H + Z.hang, Z.low + Z.hang, u) - Z.sag * 4 * u * (1 - u);
export function line(way, u) { const s = u * LONG, out = way === "out"; return [Z.x + (out ? -Z.off : Z.off), dip(u), out ? Z.far - s : Z.z + s]; }

export function art(names) {
    const board = (t, sub) => signArt(names, 620, 190, t, { edge: "#F2B33D", sub, size: 0.6 });
    return { "z-fair": board("To the Fair", "Zip line"), "z-town": board("To Town", "Zip line"), "z-land": signArt(names, 420, 110, "Nice landing!", { bg: ["#D9573F", "#A83A2A"], glow: null, size: 0.62 }) };
}

/** A swing seat on the line. at: the line's own point; dir: +1 or -1 along z; tilt: leaning back a little as it flies. */
function seat(k, at, dir, col, tilt = 0) {
    const F = turned(WORLD, [0, dir > 0 ? 0 : 180, 0]), R = turned(F, [tilt, 0, 0]), P = (x, y, z) => G.at(at, R, x, y, z), m = flat(), w = flat(), p = flat(), Y = -Z.hang;
    // the trolley: two wheels on the line between two plates
    for (const s of [1, -1]) { m.beam(P(s * 2.6, -3, 0), R, [0.6, 5, 12], STEEL, 0.4); k.b.put("metal", lathe(P(-2, 1.9, s * 7), [[1, 0], [4.6, 0], [4.6, 1.2], [3.4, 2], [4.6, 2.8], [4.6, 4], [1, 4]], BRASS, { nu: 12, F: [R[1], R[0], R[2]] })); }
    m.beam(P(0, -13, 0), R, [1.2, 6, 1.2], STEEL, 0.3); m.beam(P(0, -19, 0), R, [29, 1.7, 1.7], mul(NAVY, 0.9), 0.6); for (const s of [1, -1]) k.b.put("metal", ell(P(s * 29.6, -19, 0), [2.5, 2.5, 2.5], BRASS, { nu: 8, nv: 6 }));
    // two ropes with grips, a seat, a strap across the lap, a back rest
    for (const s of [1, -1]) { k.b.put("rope", tube([P(s * 27, -20, 0), P(s * 27, Y + 33, 0)], 1.15, ROPE, { nu: 6, nv: 1 }), tube([P(s * 27, Y + 74, 0), P(s * 23, Y + 56, -12)], 0.8, ROPE, { nu: 5, nv: 1 })); k.b.put("cloth", tube([P(s * 27, Y + 54, 0), P(s * 27, Y + 74, 0)], 2.3, col, { nu: 8, nv: 1 })); k.b.put("metal", ell(P(s * 27, Y + 32, 0), [2, 2, 2], BRASS, { nu: 8, nv: 6 })); }
    w.beam(P(0, Y + 31, 2), R, [29, 1.5, 11], light(CEDAR, 0.06), 0.8); p.beam(P(0, Y + 31, 13.4), R, [29.4, 2.2, 0.9], col, 0.5); p.beam(P(0, Y + 53, -12.6), R, [20, 5, 1.2], col, 0.6); k.b.put("cloth", tube([P(-27, Y + 40, 1), P(-10, Y + 46.5, 6), P(10, Y + 46.5, 6), P(27, Y + 40, 1)], 1.3, mul(NAVY, 0.8), { nu: 6, nv: 10 }));
    // a pennant that streams out behind
    k.b.put("wood", w); k.b.put("paint", p); k.b.put("metal", m); const f = flat(); f.quad(P(0, -14, -3), P(0, -14, -3), P(3, -21, -34), P(0, -26, -3), col, { out: R[0] }).quad(P(0, -14, -3), P(0, -14, -3), P(3, -21, -34), P(0, -26, -3), col, { out: R[0].map((v) => -v) }); k.b.put("cloth", f);
}
/** The seat at u on a line, and where its student sits: { x, y, z, yaw }. */
export function rider(k, way, u, col) { const at = line(way, u), dir = way === "out" ? -1 : 1, tilt = u > 0.02 && u < 0.97 ? -7 : 0, yaw = dir > 0 ? 0 : Math.PI, p = G.at(at, turned(turned(WORLD, [0, yaw / D2R, 0]), [tilt, 0, 0]), 0, -Z.hang - 1, 0); seat(k, at, dir, col, tilt); return { x: p[0], y: p[1], z: p[2], yaw, tilt: tilt * D2R }; }

/** One seat by itself, to move along the line (js/fairRide.js seat): 0, 0, 0 is the line's own point and it flies toward +z. Its student's feet are ZIP.hang + 1 under that, sitting in the pose SIT. */
export function swing(col = GOLD) { const k = kit(); seat(k, [0, 0, 0], 1, col, 0); return k; }

export function station(uv, { name = "z-town", base = 24, long = 0 } = {}) {
    const k = Object.assign(kit(), { plants: [] }), r = dice(23), w = flat(), p = flat(), c = Z.off, box = (f, x0, y0, z0, x1, y1, z1, col, e = 0.8) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], col, e), wood = () => mul(worn(r), 0.96), LEG = mul(POST, 1.02);
    const deck = (x0, x1, z0, z1, y) => { const n = Math.round((z1 - z0) / 11.4), d = (z1 - z0) / n; for (let i = 0; i < n; i++) box(w, x0 - r(), y - 3.2 - r() * 0.4, z0 + i * d + 0.4, x1 + r(), y, z0 + (i + 1) * d - 0.4, wood(), 0.5); for (const x of [x0 + 6, x1 - 6]) box(w, x - 3, y - 13, z0, x + 3, y - 3.3, z1, mul(POST, 0.85), 0.6); for (const z of [z0 + 5, z1 - 5]) box(w, x0, y - 13, z - 3, x1, y - 3.3, z + 3, mul(POST, 0.9), 0.6); };
    const rail = (a, b, y) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 50)); for (let i = 0; i <= n; i++) { const x = mixN(a[0], b[0], i / n), z = mixN(a[1], b[1], i / n); if (i && i < n) box(w, x - 2.2, y, z - 2.2, x + 2.2, y + 38, z + 2.2, LEG, 0.6); } timber(w, [a[0], y + 39, a[1]], [b[0], y + 39, b[1]], 3.6, 1.5, light(CEDAR, 0.05), 0.6); for (const h of [13, 25]) k.b.put("rope", tube([[a[0], y + h, a[1]], [b[0], y + h, b[1]]], 1.1, ROPE, { nu: 5, nv: 1 })); bulbs(k.b, [a[0], y + 34, a[1]], [b[0], y + 34, b[1]], 2.4, 15); };

    /* ---------- the tower you launch from ---------- */
    { const x0 = c - HALF, x1 = c + HALF, top = ROOF;
      for (const x of [x0, x1]) for (const z of [-HALF, HALF]) { w.beam([x, (top - base) / 2, z], WORLD, [5.4, (top + base) / 2, 5.4], [mul(LEG, 0.72), LEG], 1.1); box(w, x - 9, -1, z - 9, x + 9, 13, z + 9, mul(LEG, 0.85), 1.4); for (const y of [H * 0.48, H - 18]) box(w, x - 6.2, y - 2.4, z - 6.2, x + 6.2, y + 2.4, z + 6.2, mul(IRON, 0.8), 0.4); }
      // braces: a cross on each side at two heights, a belt between them; the one side the board hangs on keeps only the lower cross
      const cross = (a, b, y0, y1) => { timber(w, [a[0], y0, a[1]], [b[0], y1, b[1]], 2.8, 3.4, mul(POST, 0.92), 0.6); timber(w, [a[0], y1, a[1]], [b[0], y0, b[1]], 2.6, 3.2, mul(POST, 0.84), 0.6); }, S = [[[x0, -HALF], [x1, -HALF], 1], [[x0, HALF], [x1, HALF], 1], [[x0, -HALF], [x0, HALF]], [[x1, -HALF], [x1, HALF]]];
      for (const [a, b, sign] of S) { cross(a, b, 18, H * 0.46); timber(w, [a[0], H * 0.48, a[1]], [b[0], H * 0.48, b[1]], 3, 5, LEG, 0.7); if (!sign) cross(a, b, H * 0.5, H - 20); }
      deck(x0 - 9, x1 + 9, -HALF - 12, HALF + 26, H); rail([x0, -HALF], [x1, -HALF], H); rail([x0, -HALF], [x0, HALF], H); rail([x1, 14], [x1, HALF], H);   // open toward the line, and where the stair comes up
      // a gold lip where you push off
      box(p, x0 - 9, H - 3, HALF + 26, x1 + 9, H + 1.2, HALF + 30, GOLD, 0.5);
      // the board on both sides
      for (const s of [1, -1]) { const z = s * (HALF + 8), y = H - 58; box(p, c - 82, y - 27, Math.min(z, z + s * 4), c + 82, y + 27, Math.max(z, z + s * 4), mul(NAVY, 0.7), 1); const q = z + s * 4.8; pic(k.faces, uv[name], [c - s * 78, y - 24, q], [c + s * 78, y - 24, q], [c + s * 78, y + 24, q], [c - s * 78, y + 24, q], [0, 0, s]); const n = 14; for (let i = 0; i <= n; i++) for (const e of [1, -1]) k.b.put("lamp", ell([c - 82 + (164 * i) / n, y + e * 30, z + s * 2], [2.5, 2.5, 2.5], i % 2 ? WARM : CREAM, { nu: 8, nv: 6 })); k.shines.push([c, y, z + s * 24, 190, mul(WARM, 0.14)]); }
      // the roof: a striped awning with a scalloped edge, a gold ball and a flag
      { const n = 8, R = HALF * 1.52, y0 = top, y1 = top + 66, tip = [c, y1, 0], corner = (i) => { const a = ((i + 0.5) / n) * TAU; return [c + R * Math.sin(a), y0, R * Math.cos(a)]; }, f = flat(), g = flat(); for (let i = 0; i < n; i++) { const a = corner(i), b = corner(i + 1), m = 4; for (let j = 0; j < m; j++) { const A = G.lerp(a, b, j / m), B = G.lerp(a, b, (j + 1) / m), col = j % 2 ? CREAM : CORAL, up = [(A[0] + B[0]) / 2 - c, 60, (A[2] + B[2]) / 2]; f.quad(A, B, tip, tip, [col, col, mul(col, 0.92), mul(col, 0.92)], { out: up }); f.quad([A[0], y0 - 1, A[2]], [B[0], y0 - 1, B[2]], [c, y1 - 4, 0], [c, y1 - 4, 0], mul(col, 0.62), { out: up.map((v) => -v) }); const lo = (q, d) => [q[0], y0 - d, q[2]], M = G.lerp(A, B, 0.5); for (const s of [1, -1]) g.quad(A, B, lo(B, 9), lo(A, 9), col, { out: [up[0] * s, 0, up[2] * s] }).quad(lo(A, 9), lo(B, 9), lo(M, 17), lo(M, 17), col, { out: [up[0] * s, 0, up[2] * s] }); } } k.b.put("cloth", f, g);
        for (let i = 0; i < n; i++) { const a = corner(i), b = corner(i + 1); timber(w, a, b, 1.8, 2.4, LEG, 0.4); bulbs(k.b, [a[0], y0 - 3, a[2]], [b[0], y0 - 3, b[2]], 2, 14); } k.b.put("metal", lathe([c, y1 - 3, 0], [[5, 0], [5, 3], [2.4, 6], [6.4, 13], [6.4, 16], [2.2, 22], [1.2, 24], [1.2, 78], [0, 79]], BRASS, { nu: 12 })); { const f2 = flat(); const y = y1 + 72; f2.quad([c + 1.4, y, 0], [c + 44, y - 13, 7], [c + 1.4, y - 26, 0], [c + 1.4, y - 26, 0], GOLD, { out: [0, 0, 1] }).quad([c + 1.4, y, 0], [c + 44, y - 13, 7], [c + 1.4, y - 26, 0], [c + 1.4, y - 26, 0], GOLD, { out: [0, 0, -1] }); k.b.put("cloth", f2); } }
      // where the line is made fast: a beam across the back posts, an iron eye
      box(w, x0 - 4, H + Z.hang - 6, -HALF - 5, x1 + 4, H + Z.hang + 6, -HALF + 5, mul(LEG, 0.95), 1); k.b.put("metal", lathe([c, H + Z.hang, -HALF + 5], [[7, 0], [7, 2], [3, 5], [3, 12], [0, 13]], mul(IRON, 1.3), { nu: 12, F: [[1, 0, 0], [0, 0, 1], [0, 1, 0]] }));
      k.shines.push([c, H + 120, 0, 230, mul(WARM, 0.24), 20]); k.lights.push([c, H + 118, 10, 0.6], [c, 90, -70, 0.7]); { const tmp = lathe([c, ROOF - 34, 0], [[0, 0], [7, 4], [8, 16], [5, 24], [0, 26]], WARM, { nu: 10 }); k.b.put("lamp", tmp); k.b.put("metal", tube([[c, ROOF - 8, 0], [c, ROOF + 50, 0]], 0.8, IRON, { nu: 5, nv: 1 })); } k.solid.push([c, 0, 70]); }
    /* ---------- the stair: it winds up a mast at the tower's side ---------- */
    { const ox = c + HALF + 74, oz = -26, R = 60, n = 27, a0 = 200, turn = 500, ang = (i) => (a0 + (turn * i) / n) * D2R; k.b.put("wood", lathe([ox, -base, oz], [[8.5, 0], [7.4, base + H + 46], [0, base + H + 46]], [0.36, 0.25, 0.17].map((v) => v * 1.02), { nu: 12 })); k.b.put("metal", lathe([ox, H + 46, oz], [[9, 0], [9, 3], [4, 6], [7, 13], [4, 21], [0, 23]], BRASS, { nu: 12 }));
      for (let i = 1; i <= n; i++) { const a = ang(i), y = (H * i) / n, A = [Math.sin(a), Math.cos(a)], F = turned(WORLD, [0, a / D2R, 0]); w.beam([ox + A[0] * (R / 2 + 4), y - 1.8, oz + A[1] * (R / 2 + 4)], F, [10.5, 1.8, R / 2 - 3], wood(), 0.5); if (i % 2) { const q = [ox + A[0] * R, oz + A[1] * R]; w.beam([q[0], y + 18, q[1]], F, [1.5, 19, 1.5], LEG, 0.4); } }
      const helix = (r2, dy) => (t) => { const i = 1 + t * (n - 1), a = ang(i); return [ox + Math.sin(a) * r2, (H * i) / n + dy, oz + Math.cos(a) * r2]; }; k.b.put("wood", tube(helix(R, 38), 2.1, light(CEDAR, 0.05), { nu: 6, nv: 64 })); k.b.put("rope", tube(helix(R, 20), 1, ROPE, { nu: 5, nv: 64 })); k.b.put("wood", tube(helix(R - 4, -5), 2.6, mul(POST, 0.85), { nu: 6, nv: 64 })); for (let i = 0; i < 26; i++) { const q = helix(R, 32)(i / 25); k.b.put("lamp", ell(q, [2, 2.3, 2], WARM, { nu: 6, nv: 5 })); } k.shines.push([ox, H * 0.5, oz, 210, mul(WARM, 0.12)]);
      // the bridge from its top step to the tower
      { const a = ang(n), q = [ox + Math.sin(a) * (R - 6), oz + Math.cos(a) * (R - 6)]; deck(c + HALF + 8, Math.max(q[0] + 14, c + HALF + 30), q[1] - 20, q[1] + 22, H); } k.solid.push([ox, oz, 62]); }
    /* ---------- the deck the other line lands on ---------- */
    { const x0 = -c - 50, x1 = -c + 50, z0 = -62, z1 = 150, L = Z.low; deck(x0, x1, z0, z1, L); for (const x of [x0 + 5, x1 - 5]) for (const z of [z0 + 6, 46, z1 - 6]) box(w, x - 5, -base, z - 5, x + 5, L - 4, z + 5, mul(LEG, 0.8), 1);
      rail([x0, z0 + 40], [x0, z1], L); rail([x1, z0 + 40], [x1, z1], L); for (const x of [x0, x1]) for (const z of [z0 + 40, z1]) box(w, x - 3, L, z - 3, x + 3, L + 44, z + 3, LEG, 0.8);
      for (let i = 0; i < 3; i++) box(w, x0 + 4, L - 10 * (i + 1) - 3, z0 - 17 * (i + 1), x1 - 4, L - 10 * (i + 1), z0 - 17 * i, wood(), 0.6); for (const x of [x0 + 5, x1 - 5]) timber(w, [x, L - 9, z0], [x, -8, z0 - 56], 2.4, 5, mul(POST, 0.9), 0.5);
      // a target painted where you touch down
      for (const [rr, col] of [[40, CORAL], [28, CREAM], [15, GOLD]]) k.b.put("paint", lathe([-c, L + 0.3 + (40 - rr) * 0.022, 74], [[rr, 0], [0, 0]], col, { nu: 32 }));
      // the hoop of lights you fly through, and the frame the line ends on
      { const y = L + 92, q = [-c, y, z1 - 4], R = 88; k.b.put("paint", ...Array.from({ length: 16 }, (_, i) => tube((t) => { const a = ((i + t) / 16) * TAU; return [q[0] + R * Math.sin(a), q[1] + R * Math.cos(a), q[2]]; }, 5.6, i % 2 ? CREAM : CORAL, { nu: 8, nv: 4, caps: false }))); for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; for (const s of [1, -1]) k.b.put("lamp", ell([q[0] + R * Math.sin(a), q[1] + R * Math.cos(a), q[2] + s * 5.6], [2.7, 2.7, 2.7], i % 2 ? WARM : CREAM, { nu: 8, nv: 6 })); } k.shines.push([q[0], q[1], q[2] + 8, 330, mul(WARM, 0.15)]); k.lights.push([q[0], q[1], q[2], 0.8]); for (const s of [1, -1]) box(w, q[0] + s * 62 - 4.4, -base, q[2] - 4.4, q[0] + s * 62 + 4.4, y - 58, q[2] + 4.4, LEG, 0.9); }
      { const y = L + Z.hang; for (const s of [1, -1]) { box(w, -c + s * 46 - 5, L - 4, -45, -c + s * 46 + 5, y + 20, -35, LEG, 1.1); timber(w, [-c + s * 46, y + 4, -44], [-c + s * 46, 2, -112], 3.4, 3.8, mul(POST, 0.9), 0.7); } box(w, -c - 58, y - 6, -47, -c + 58, y + 7, -33, mul(LEG, 0.96), 1.2); k.b.put("metal", ell([-c, y, -31], [5, 5, 5], IRON, { nu: 10, nv: 8 }));
        const f = flat(); box(f, -c - 56, y + 11, -42, -c + 56, y + 41, -38, mul(CORAL, 0.6), 0.8); k.b.put("paint", f); for (const s of [1, -1]) pic(k.faces, uv["z-land"], [-c - s * 53, y + 13, -40 + s * 2.8], [-c + s * 53, y + 13, -40 + s * 2.8], [-c + s * 53, y + 39, -40 + s * 2.8], [-c - s * 53, y + 39, -40 + s * 2.8], [0, 0, s]);
        // the soft stop: two springs and a padded bar
        for (const s of [1, -1]) k.b.put("metal", tube((t) => [-c + s * 16 + 4.4 * Math.cos(t * TAU * 8), y - 34 + 4.4 * Math.sin(t * TAU * 8), -33 + t * 30], 0.9, STEEL, { nu: 5, nv: 90 })); k.b.put("cloth", tube([[-c - 27, y - 34, 0], [-c + 27, y - 34, 0]], 6, NAVY, { nu: 12, nv: 1 })); box(w, -c - 24, y - 40, -38, -c + 24, y - 28, -33, LEG, 0.8); for (const s of [1, -1]) box(w, -c + s * 21 - 2.4, y - 30, -41, -c + s * 21 + 2.4, y - 4, -36, LEG, 0.5); }
      k.solid.push([-c, -30, 60]); }
    // pennants from the tower's roof to the landing frame
    bunting(k, [c - HALF, ROOF - 6, -HALF], [-c + 50, Z.low + Z.hang + 20, -40], 14, 16, 2);
    k.b.put("wood", w); k.b.put("paint", p);
    if (long) for (const way of ["a", "b"]) k.b.put("metal", tube((t) => { const u = way === "a" ? t : 1 - t; return [way === "a" ? c : -c, dip(u), mixN(way === "a" ? -HALF + 10 : -31, long + (way === "a" ? 31 : HALF - 10), t)]; }, 1.9, mul(STEEL, 0.55), { nu: 5, nv: 48, caps: false }));
    void dark; void WHITE; void post; void flagpole; void ring; return k;
}

/** The fair's own piece: its station, the lines, and the station in town across the water. */
/** Built a piece at a time (js/fairWorld.js lets the page breathe at every yield); build() does it at once. */
export function* pieces(uv) { const k = station(uv, { name: "z-town", base: 74, long: LONG }), all = Object.assign(kit(), { plants: [] }); into(all, k, [Z.x, 0, Z.z], 0); yield; into(all, station(uv, { name: "z-fair", base: 30 }), [Z.x, 0, Z.far], 180); return all; }
export const build = (uv) => atOnce(pieces(uv));
const LOOKS = [["out", 0.36, "Maya", GOLD], ["out", 0.72, "Theo", CORAL], ["home", 0.2, "Wren", rgb("#3DB277")]];
export const SIT = { pos: [0, 3.6, -3], root: [0, 0, 0], spine: [-4, 0, 0], lFt: [5.2, 23.5, 17], rFt: [-5.2, 25, 16], lToe: 12, rToe: 12, lSh: [-30, 0, 45], rSh: [-30, 0, -45], lEl: [0, 0, 95], rEl: [0, 0, -95], neck: [4, 0, 0], mouth: 1, brow: 0.7 };
export function life(L) {
    for (const [way, u, who, col] of LOOKS) { const q = rider(L.kit, way, u, col); const b = L.kid(L.look(who, { b: 1 }), L.pose(SIT), q.x, q.z, q.yaw, q.y); b.mesh.rotation.order = "YXZ"; b.mesh.rotation.set(q.tilt, q.yaw, 0); }
    L.kid("Bo", L.pose({ neck: [-6, -20, 0], mouth: 1 }), Z.x + Z.off - 14, Z.z - 18, 0.1, H); L.kid("June", L.at("cheer", 0.46), Z.x - Z.off - 84, Z.z - 60, 0.5); L.kid("Cole", L.at("wave", 0.95), Z.x - Z.off - 118, Z.z - 104, 0.55);
}
export const VIEWS = {
    zipRide: (() => { const a = line("out", 0.36); return { p: [a[0] - 104, a[1] - 40, a[2] + 206], t: [a[0] - 20, a[1] - 22, a[2] - 760], fov: 62 }; })(),
    zipOver: (() => { const a = line("out", 0.36); return { p: [a[0] + 70, a[1] + 92, a[2] + 250], t: [a[0] - 60, a[1] - 90, a[2] - 700], fov: 60 }; })(),
    zipSide: (() => { const a = line("out", 0.72); return { p: [a[0] - 330, a[1] - 60, a[2] + 90], t: [a[0] + 60, a[1] - 70, a[2] - 70], fov: 52 }; })(),
    zipLand: { p: [-60, 112, 1210], t: [140, 210, 1600], fov: 66 }, zipLaunch: { p: [Z.x + Z.off - 44, H + 104, 1548], t: [Z.x - 40, 232, 2700], fov: 68 }, zipHome: (() => { const a = line("home", 0.3); return { p: [a[0] - 96, a[1] - 34, a[2] - 206], t: [a[0] - 60, a[1] - 60, a[2] + 700], fov: 60 }; })(), zipFar: { p: [980, 260, 2300], t: [150, 210, 1900], fov: 60, haze: 11000 },
};

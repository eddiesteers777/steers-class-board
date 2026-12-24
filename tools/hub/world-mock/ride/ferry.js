/* Mock-up only (Dec 24 2026, not used by the site). The ferry to My Path: js/coastWalk.js rowboat() grown up into a small harbor launch.
   Lapped wooden hull (navy sheer strake, varnished planks, cream boot stripe), a gold rub rail, a striped navy-and-cream awning on white posts,
   benches down both sides and across the stern, a brass lantern at the bow, a small navy flag with the gold ring at the stern, the gold
   anchor-ring on both bows, fenders and a life ring. Facing +z, its waterline at y = 0. About 3.5 students long (a student is 97 tall).
   ferry() -> { b (a js/coastSkin.js bag), L, deck (deck height), bow (where to stand at the bow), seats: [[x, y, z]] } */
import * as G from "/js/shape3d.js?v=2";
import { bag, flat, tube, lathe, ell, ring, surf } from "/js/coastSkin.js?v=2";
import { two } from "./util.js";
import { CEDAR, POST, IRON, BRASS, ROPE, lantern, timber } from "/js/coastWalk.js?v=4";
const { rgb, tint, light, dark, mul, WORLD, TAU, mixN } = G;
const NAVY = rgb("#16306E"), DEEP = rgb("#0E2152"), GOLD = rgb("#E9AE3E"), CREAM = rgb("#F3E9D2"), WHITE = rgb("#EEEAE2"), RED = rgb("#8E2F22"), VARN = light(CEDAR, 0.06);
const spow = (x, e) => (x < 0 ? -Math.pow(-x, e) : Math.pow(x, e));

export function ferry() {
    const b = bag(), L = 340, W = 60, z0 = -L / 2, DECK = 16;
    /** t: 0 at the transom, 1 at the stem. */
    const half = (t) => (t <= 0.5 ? W * (0.8 + 0.2 * Math.sin((Math.PI / 2) * (t / 0.5))) : W * Math.pow(Math.max(0, 1 - Math.pow((t - 0.5) / 0.5, 2)), 0.56)) + 0.4;
    const sheer = (t) => 32 + 18 * Math.pow(Math.max(0, (t - 0.5) / 0.5), 2.2) + 5 * Math.pow(Math.max(0, (0.25 - t) / 0.25), 2);
    const keel = (t) => -24 + 30 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2.2) + 8 * Math.pow(Math.max(0, (0.15 - t) / 0.15), 1.5);
    const Z = (t) => z0 + t * L;
    /** A point on the hull: a from -pi/2 (port gunwale) through 0 (keel) to pi/2 (starboard gunwale). */
    const P = (t, a, k = 1) => { const w = half(t) * k, s = Math.sin(a), c = Math.cos(a); return [w * spow(s, 0.62), sheer(t) - (sheer(t) - keel(t)) * Math.pow(Math.abs(c), 1.25), Z(t)]; };
    const hullCol = (p, strake) => (p[1] < 0.5 ? mul(RED, 0.8) : p[1] < 5.5 ? CREAM : strake);
    // the planks: each one lapped over the one below it
    const n = 8;
    for (const side of [1, -1]) for (let s = 0; s < n; s++) {
        const a0 = (s * Math.PI) / 2 / n, a1 = ((s + 1) * Math.PI) / 2 / n, top = s === n - 1, col = top ? NAVY : s === n - 2 ? mul(VARN, 1.02) : mul(VARN, 0.92 + 0.08 * ((s * 7) % 3) / 2);
        b.put(top ? "paint" : "wood", two(surf(40, 4, (u, v) => { const a = side * mixN(a0, a1, v), q = P(u, a), lap = (1 - v) * 0.9; return [q[0] + side * lap * (half(u) > 4 ? 1 : 0), q[1] - lap * 0.3, q[2]]; }, (u, v, p) => mul(hullCol(p, col), 0.9 + 0.1 * v), { round: false })));
    }
    // the transom: a flat varnished board with a navy band
    b.put("wood", two(surf(24, 12, (u, v) => { const a = -Math.PI / 2 + Math.PI * u, q = P(0, a), c = [0, sheer(0), z0]; return [mixN(c[0], q[0], v), mixN(c[1], q[1], v), z0 - 0.2]; }, (u, v, p) => (p[1] < 0.5 ? mul(RED, 0.8) : p[1] < 5.5 ? CREAM : p[1] > sheer(0) - 7 ? NAVY : VARN), { round: false })));
    // inside: the bulwarks, the deck, the cap rail and the gold rub rail
    for (const side of [1, -1]) {
        b.put("paint", two(surf(40, 2, (u, v) => { const t = 0.004 + u * 0.985, w = Math.max(0.5, half(t) - 3.2); return [side * w, mixN(DECK - 1, sheer(t) - 0.6, v), Z(t)]; }, (u, v) => mul(WHITE, 0.82 + 0.12 * v), { round: false, flip: side < 0 })));
        b.put("wood", tube((t) => { const tt = 0.004 + t * 0.99, w = half(tt) - 1.4; return [side * w, sheer(tt) + 1.2, Z(tt)]; }, [3.4, 2], mul(VARN, 1.08), { nu: 6, nv: 40 }));
        b.put("metal", tube((t) => { const tt = 0.002 + t * 0.994, q = P(tt, side * 1.42); return [q[0] + side * 1.6, q[1], q[2]]; }, 1.5, GOLD, { nu: 5, nv: 40 }));
    }
    b.put("wood", tube([[0, sheer(1) - 1, Z(1) - 6], [0, sheer(1) + 1.5, Z(1) + 1]], 3, mul(VARN, 1.05), { nu: 6, nv: 2 }));   // the stem head
    { const f = flat(); for (let x = -W + 8; x <= W - 8; x += 10.4) { let a = -1, c = -1; for (let i = 0; i <= 200; i++) { const t = i / 200; if (half(t) - 4.5 > Math.abs(x) + 5) { if (a < 0) a = t; c = t; } } if (a < 0) continue; const za = Z(a) + 1, zc = Z(c) - 1; f.beam([x, DECK - 1.2, (za + zc) / 2], WORLD, [4.9, 1.2, (zc - za) / 2], mul(VARN, 0.86 + 0.14 * Math.abs(Math.sin(x * 3.1))), 0.4, { low: false }); } b.put("wood", f); }
    // the awning: white posts, a striped roof in a gentle arch, a scalloped valance and a gold rim
    const R0 = -150, R1 = 34, RY = DECK + 132, hw = (z) => half((z - z0) / L) - 5, roofY = (x, wz) => RY + 11 * Math.cos(((x / wz) * Math.PI) / 2);
    for (const z of [R0 + 6, (R0 + R1) / 2, R1 - 8]) for (const s of [1, -1]) { const x = s * (hw(z) - 3); b.put("paint", tube([[x, DECK, z], [x, RY + 2, z]], 2.6, WHITE, { nu: 8, nv: 2 })); b.put("metal", lathe([x, DECK, z], [[4.6, 0], [4.6, 2], [3, 3.6]], BRASS, { nu: 10 })); }
    { const wz = Math.max(hw(R0), hw(R1)) + 4, stripes = 9; for (let i = 0; i < stripes; i++) { const xa = -wz + (2 * wz * i) / stripes, xb = -wz + (2 * wz * (i + 1)) / stripes, c = i % 2 ? CREAM : NAVY; b.put("paint", two(surf(3, 12, (u, v) => { const x = mixN(xa, xb, u), z = mixN(R0 - 6, R1 + 6, v); return [x, roofY(x, wz) + 0.6 * Math.sin(v * TAU * 3), z]; }, c, { round: false, flip: false })), two(surf(3, 12, (u, v) => { const x = mixN(xa, xb, u), z = mixN(R0 - 6, R1 + 6, v); return [x, roofY(x, wz) - 1.2, z]; }, mul(c, 0.8), { round: false, flip: true }))); }
        for (const e of [R0 - 6, R1 + 6]) b.put("paint", two(surf(36, 1, (u, v) => { const x = mixN(-wz, wz, u), sc = 9 + 5 * Math.abs(Math.sin(u * Math.PI * 9)); return [x, roofY(x, wz) - v * sc, e + (e > 0 ? 0.3 : -0.3)]; }, (u) => (Math.floor(u * 9) % 2 ? CREAM : NAVY), { round: false })));
        for (const s of [1, -1]) b.put("paint", two(surf(1, 30, (u, v) => { const z = mixN(R0 - 6, R1 + 6, v), sc = 9 + 5 * Math.abs(Math.sin(v * Math.PI * 12)); return [s * (wz + 0.3), roofY(s * wz, wz) - u * sc, z]; }, mul(NAVY, 0.95), { round: false })));
        for (const k of [1, -1]) b.put("metal", tube([[k * wz, RY - 0.4, R0 - 6], [k * wz, RY - 0.4, R1 + 6]], 1.2, GOLD, { nu: 5, nv: 1 })); for (const e of [R0 - 6, R1 + 6]) b.put("metal", tube((t) => { const x = mixN(-wz, wz, t); return [x, roofY(x, wz) + 0.3, e]; }, 1.2, GOLD, { nu: 5, nv: 24 }));
        b.put("metal", ell([0, RY + 13, (R0 + R1) / 2], [3, 3, 3], BRASS, { nu: 8, nv: 6 })); }
    // benches down both sides under the awning, one across the stern, and one facing forward on the foredeck
    const seats = [], bench = (x0, x1, z0b, z1b) => { const f = flat(), sy = DECK + 22; f.beam([(x0 + x1) / 2, sy, (z0b + z1b) / 2], WORLD, [(x1 - x0) / 2, 1.8, (z1b - z0b) / 2], mul(VARN, 1.05), 0.7); for (const [px, pz] of [[x0 + 3, z0b + 3], [x1 - 3, z0b + 3], [x0 + 3, z1b - 3], [x1 - 3, z1b - 3]]) f.beam([px, (DECK + sy) / 2, pz], WORLD, [1.6, (sy - DECK) / 2, 1.6], mul(POST, 0.9), 0.4); b.put("wood", f); };
    for (const s of [1, -1]) { const x = s * (hw(-40) - 14); bench(Math.min(x - 9, x + 9), Math.max(x - 9, x + 9), -124, 10); for (const z of [-100, -58, -16]) seats.push([x, DECK + 24, z]); }
    bench(-hw(-150) + 6, hw(-150) - 6, -160, -146); seats.push([0, DECK + 24, -153]);
    // the helm: a little white stand with a wooden top and a brass-rimmed wheel, forward on the starboard side
    { const hx = hw(22) - 22, hz = 24, f = flat(); f.box(hx - 10, DECK, hz - 8, hx + 10, DECK + 42, hz + 8, WHITE); f.box(hx - 12, DECK + 42, hz - 10, hx + 12, DECK + 45, hz + 10, mul(VARN, 1.1)); b.put("paint", f); const F = [[1, 0, 0], [0, 0.42, -0.9], [0, 0.9, 0.42]], o = [hx, DECK + 54, hz - 12]; b.put("metal", ring(o, F, 11, 1.3, BRASS, { nu: 6, nv: 28 }), ell(o, [2.4, 2.4, 2.4], BRASS, { nu: 8, nv: 6 })); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, p = (k) => G.at(o, F, Math.sin(a) * k, 0, Math.cos(a) * k); b.put("wood", tube([p(2), p(14.5)], 0.9, mul(VARN, 1.1), { nu: 4, nv: 1 })); } }
    // the bow: a short brass rail on posts round the foredeck, the lantern on its post, the gold anchor-rings
    for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 10; i++) { const t = mixN(0.72, 0.985, i / 10), w = half(t) - 2; pts.push([s * w, sheer(t) + 16, Z(t)]); } b.put("metal", tube(pts, 0.9, BRASS, { nu: 5, nv: 16 })); for (let i = 0; i <= 10; i += 2) { const p = pts[i]; b.put("metal", tube([[p[0], p[1] - 16, p[2]], p], 0.8, BRASS, { nu: 4, nv: 1 })); } }
    { const p = [0, sheer(0.97), Z(0.97)]; b.put("metal", tube([p, [p[0], p[1] + 24, p[2]]], 1.6, BRASS, { nu: 6, nv: 1 })); b.put("lamp", { ...lantern(b, [p[0], p[1] + 60, p[2]], 0.9), c: null }); { const l = b.by.lamp[b.by.lamp.length - 1]; l.c = new Float32Array(l.p.length).map((_, i) => [1, 0.66, 0.3][i % 3]); } }
    for (const s of [1, -1]) { const t = 0.84, q = P(t, s * 1.18), o = [q[0] + s * 2.6, q[1] + 1, q[2]], F = [[0, 1, 0], [s, 0, 0], [0, 0, 1]], R = 9.5, GD = light(GOLD, 0.08);
        b.put("metal", ring(o, F, R, 1.5, GD, { nu: 6, nv: 30 }));
        const A = (x, y) => G.at(o, [[0, 0, 1], [0, 1, 0], [s, 0, 0]], x, y, 0);   // x along the hull (forward), y up
        b.put("metal", tube([A(0, 5.6), A(0, -5.4)], 0.9, GD, { nu: 5, nv: 1 }), tube([A(-3.6, 3), A(3.6, 3)], 0.8, GD, { nu: 5, nv: 1 }), ring(A(0, 7), [[0, 1, 0], [s, 0, 0], [0, 0, 1]], 1.3, 0.55, GD, { nu: 4, nv: 10 }), tube([A(-4.6, -1.8), A(-3.6, -4.6), A(0, -6), A(3.6, -4.6), A(4.6, -1.8)], 0.85, GD, { nu: 5, nv: 10 })); }
    // the stern: a flagstaff with a small navy flag and the gold ring on it, a life ring, fenders on the sides
    { const fx = 0, fz = z0 + 6, fy = sheer(0); b.put("paint", tube([[fx, fy - 4, fz], [fx, fy + 92, fz]], 1.5, WHITE, { nu: 6, nv: 2 })); b.put("metal", ell([fx, fy + 94, fz], [2.6, 2.6, 2.6], BRASS, { nu: 8, nv: 6 }));
        const fw = 40, fh = 26, nu = 44, nv = 28; b.put("paint", two(surf(nu, nv, (u, v) => { const x = -u * fw, y = fy + 64 + v * fh; return [fx + 4.6 * Math.sin(u * 5.2) * u, y - 2 * u * u, fz + x]; }, (u, v) => { const dx = (u - 0.5) * fw, dy = (v - 0.5) * fh, r = Math.hypot(dx, dy); return mul(G.lerp(NAVY, GOLD, Math.max(0, Math.min(1, 1.6 - Math.abs(r - 7.6) * 1.1))), 1); }, { round: false }))); }
    { const o = [0, sheer(0) - 14, z0 - 2.4], F = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]; b.put("paint", ring(o, F, 9, 3, (u) => (Math.floor(u * 8) % 2 ? WHITE : rgb("#C8442E")), { nu: 8, nv: 32 })); }
    for (const s of [1, -1]) for (const t of [0.3, 0.52, 0.7]) { const w = half(t), z = Z(t), y = sheer(t); b.put("rope", tube([[s * (w - 1), y + 2, z], [s * (w + 3), y - 2, z], [s * (w + 4.4), y - 10, z]], 0.45, ROPE, { nu: 4, nv: 4, caps: false })); b.put("paint", ell([s * (w + 5.4), y - 20, z], [4.6, 10, 4.6], WHITE, { nu: 10, nv: 8 })); }
    // cleats and a coil of rope at the bow
    for (const s of [1, -1]) { const t = 0.9, w = half(t) - 6; b.put("metal", tube([[s * w, DECK + 0.5, Z(t) - 5], [s * w, DECK + 3, Z(t)], [s * w, DECK + 0.5, Z(t) + 5]], 1.1, BRASS, { nu: 5, nv: 4 })); }
    b.put("rope", ring([0, DECK + 1.6, Z(0.86)], WORLD, 6, 1.4, ROPE, { nu: 5, nv: 16 }), ring([0, DECK + 3.8, Z(0.86)], WORLD, 4.6, 1.4, dark(ROPE, 0.9), { nu: 5, nv: 14 }));
    void timber; void IRON; void DEEP; void tint; void lathe;
    return { b, L, deck: DECK, bow: [0, DECK, Z(0.8)], half, sheer, Z, seats };
}

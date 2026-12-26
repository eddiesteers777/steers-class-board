/* ==========================================
   Anchor Board — the town, far off across the water (Dec 24 2026, QUEUE 375): Anchor Harbor as you see it from the lighthouse, a low skyline of warm lights at the very
   place the ferry comes from. Every wall stands where js/townMap.js has it, so what you see from here is what you walk round over there: the Arcade on the left with its
   sign glowing on the square, the main lobby with its bowed front and clock tower in the middle, the Wardrobe's violet roof on the right, the beach, the dock and its lamps.
   It is never nearer than about 4,000 (a student is 97 tall), so it is plain shapes with no small parts: one draw for what is solid, one for what shines.

   townFar(b) -> { shines [[x, y, z, size, color]] } ; the shapes go into b, a bag() (js/coastSkin.js), on My Path's own map (js/townMap.js toPath).
   marks(b, list) -> { shines } : the lit posts in the water that show the way there (js/coastMap.js MARKS).
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, surf } from "./coastSkin.js?v=10";
import { SEA } from "./pathIsles.js?v=4";
import { ISLE, landD, heightAt, FLAT, LOBBYBOX, BOWED, COLUMNS, ARCADEBOX, BAYBOX, WARDBOX, ARCADEDOOR, WARDDOOR, PROMENADE, DOCK, SQUARE, toPath } from "./townMap.js?v=18";
import { arenaFar, bowlFar, FARPALMS } from "./arenaFar.js?v=3";
const { rgb, mul, light, dark, mixN, TAU, WORLD } = G;
const NAVY = rgb("#1E3E7E"), WHITE = rgb("#EDE8DE"), SLATE = rgb("#3A4458"), BLUE = rgb("#2F5296"), PLUM = rgb("#5A3E9A"), PLUMROOF = rgb("#4A3488"), SAND = rgb("#D3B88C"), GRASS = rgb("#5B7A38"), STONE = rgb("#B4AA98"), WOOD = rgb("#8A6A4C"), LEAF = rgb("#3E6A2C"), WARM = rgb("#FFC766"), LAMP = rgb("#FFB55A"), GOLD = rgb("#F2B33D"), VIOLET = rgb("#C9B6FF");

export function townFar(b) {
    const f = flat(), glow = flat(), shines = [], at = (x, y, z) => { const [a, c] = toPath(x, z); return [a, y, c]; };
    const shine = (x, y, z, s, k = 0.5, c = WARM) => shines.push([...at(x, y, z), s, mul(c, k)]);
    /** A block of a building, darker at its foot; and one with a flat trim round its top. */
    const box = (x0, x1, z0, z1, y0, y1, c) => { const p = at(x0, y0, z0), q = at(x1, y1, z1); f.box(p[0], p[1], p[2], q[0], q[1], q[2], y1 - y0 > 60 ? [mul(c, 0.74), c] : c); };
    const block = (B, h, c) => { box(B.x0, B.x1, B.z0, B.z1, 0, h, c); box(B.x0 - 7, B.x1 + 7, B.z0 - 7, B.z1 + 7, h, h + 15, WHITE); };
    /** A roof with four slopes. */
    const hip = (B, y, h, c, o = 12) => { const x0 = B.x0 - o, x1 = B.x1 + o, z0 = B.z0 - o, z1 = B.z1 + o, wide = x1 - x0 >= z1 - z0, d = Math.min(x1 - x0, z1 - z0) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r0 = wide ? [x0 + d, cz] : [cx, z0 + d], r1 = wide ? [x1 - d, cz] : [cx, z1 - d], P = (x, z) => at(x, y, z), R = (r) => at(r[0], y + h, r[1]); if (wide) { f.quad(P(x0, z1), P(x1, z1), R(r1), R(r0), c, { out: [0, 1, 1] }).quad(P(x1, z0), P(x0, z0), R(r0), R(r1), c, { out: [0, 1, -1] }).quad(P(x1, z1), P(x1, z0), R(r1), R(r1), c, { out: [1, 1, 0] }).quad(P(x0, z0), P(x0, z1), R(r0), R(r0), c, { out: [-1, 1, 0] }); } else { f.quad(P(x0, z1), P(x1, z1), R(r1), R(r1), c, { out: [0, 1, 1] }).quad(P(x1, z0), P(x0, z0), R(r0), R(r0), c, { out: [0, 1, -1] }).quad(P(x1, z1), P(x1, z0), R(r0), R(r1), c, { out: [1, 1, 0] }).quad(P(x0, z0), P(x0, z1), R(r1), R(r0), c, { out: [-1, 1, 0] }); } };
    /** Lit windows in a wall that looks along z (axis "z") or x, s: which way. n of them, w wide, from y0 up h; halo: a soft light on each. */
    const row = (axis, s, a0, a1, wall, y0, h, n, w, k = 0.85, halo = 0) => { for (let i = 0; i < n; i++) { const m = mixN(a0, a1, (i + 0.5) / n), o = wall + s * 1.5, P = (u, y) => (axis === "z" ? at(u, y, o) : at(o, y, u)); glow.quad(P(m - w / 2, y0), P(m + w / 2, y0), P(m + w / 2, y0 + h), P(m - w / 2, y0 + h), mul(LAMP, k), { out: axis === "z" ? [0, 0, s] : [s, 0, 0] }); if (halo) { const [x, z] = axis === "z" ? [m, o + s * 8] : [o + s * 8, m]; shine(x, y0 + h / 2, z, halo, 0.2); } } };

    /* the island: its real shore (landD), a beach, grass on top */
    { const nu = 120, rim = (a, d) => { const dx = Math.cos(a), dz = Math.sin(a); let lo = 0, hi = 3900; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (landD(ISLE.x + dx * m, ISLE.z + dz * m) < d) lo = m; else hi = m; } return [ISLE.x + dx * lo, ISLE.z + dz * lo]; }, rows = [60, 26, -12, -44, FLAT];
        b.put("sand", surf(nu, 4, (u, v) => { const d = rows[Math.round(v * 4)], [x, z] = rim(TAU * u, d); return at(x, heightAt(d), z); }, (u, v) => mul(SAND, 0.78 + 0.22 * v), { round: true, flip: false, keep: "all" }), surf(nu, 4, (u, v) => { const d = rows[Math.round(v * 4)], [x, z] = rim(TAU * u, d); return at(x, heightAt(d), z); }, (u, v) => mul(SAND, 0.78 + 0.22 * v), { round: true, flip: true, keep: "all" }));
        for (const flip of [false, true]) b.put("turf", surf(nu, 1, (u, v) => { const [x, z] = rim(TAU * u, FLAT); return at(mixN(x, ISLE.x, v), 0.5, mixN(z, ISLE.z, v)); }, mul(GRASS, 0.95), { round: true, flip, keep: "all" })); }
    box(PROMENADE.x0, PROMENADE.x1, PROMENADE.z0, PROMENADE.z1, -30, 3, STONE); b.put("stone", lathe(at(SQUARE.x, 0, SQUARE.z), [[SQUARE.r, 0], [SQUARE.r, 3], [0, 3]], mul(STONE, 0.95), { nu: 24 }));
    /* the dock: its boards, posts with a lamp on each, and the gateway of lights over it */
    { const w = DOCK.w; box(-w, w, DOCK.z0, DOCK.z1, -12, 0, WOOD); for (let z = DOCK.z0 + 50; z <= DOCK.z1; z += 98) for (const s of [1, -1]) { b.put("wood", tube([at(s * w, SEA - 20, z), at(s * w, 74, z)], 4.5, dark(WOOD, 0.75), { nu: 5, nv: 1 })); b.put("lamp", ell(at(s * w, 80, z), [7, 9, 7], WARM, { nu: 6, nv: 4 })); shine(s * w, 80, z, 64, 0.42); }
        for (const s of [1, -1]) box(s * (w + 8) - 6, s * (w + 8) + 6, DOCK.gate - 6, DOCK.gate + 6, 0, 190, WHITE); b.put("paint", tube((t) => at(mixN(-w - 8, w + 8, t), 190 + 28 * Math.sin(Math.PI * t), DOCK.gate), 6, NAVY, { nu: 5, nv: 10 })); box(-w + 4, w - 4, DOCK.gate - 4, DOCK.gate + 4, 146, 182, NAVY); shine(0, 206, DOCK.gate + 6, 130, 0.36); }

    /* the main lobby: the box behind, the bowed front with its ring of columns, the strip of glass under the roof, and the clock tower over the middle */
    { const L = LOBBYBOX, H = 400, o = at(BOWED.x, 0, BOWED.z), half = (r, y0, y1, c, k0 = 1) => b.put("paint", surf(28, 1, (u, v) => { const a = mixN(-1.42, 1.42, u); return [o[0] + r * Math.sin(a), mixN(y0, y1, v), o[2] + r * Math.cos(a)]; }, (u, v) => mul(c, mixN(k0, 1, v)), { round: false, flip: false })), disc = (r, y, c) => b.put("paint", surf(28, 1, (u, v) => { const a = mixN(-1.57, 1.57, u); return [o[0] + r * v * Math.sin(a), y, o[2] + r * v * Math.cos(a)]; }, c, { round: false, flip: true }), surf(28, 1, (u, v) => { const a = mixN(-1.57, 1.57, u); return [o[0] + r * v * Math.sin(a), y, o[2] + r * v * Math.cos(a)]; }, c, { round: false, flip: false }));
        block(L, H, NAVY); hip(L, H + 15, 96, SLATE); half(BOWED.r, 0, H, NAVY, 0.72); half(COLUMNS.r + 14, 232, 268, WHITE); disc(COLUMNS.r + 14, 268, mul(SLATE, 1.1)); half(BOWED.r + 8, H, H + 15, WHITE); disc(BOWED.r + 8, H + 15, SLATE);
        for (const a of COLUMNS.at) { const t = (a * Math.PI) / 180, p = [o[0] - COLUMNS.r * Math.sin(t), 0, o[2] + COLUMNS.r * Math.cos(t)]; b.put("paint", tube([p, [p[0], 234, p[2]]], COLUMNS.thick, WHITE, { nu: 8, nv: 1 })); }
        const lit = (a0, a1, y0, y1, k) => { const n = 3, r = BOWED.r + 3, P = (a, y) => [o[0] + r * Math.sin(a), y, o[2] + r * Math.cos(a)]; for (let i = 0; i < n; i++) { const p = mixN(a0, a1, i / n), q = mixN(a0, a1, (i + 1) / n), m = (p + q) / 2; glow.quad(P(p, y0), P(q, y0), P(q, y1), P(p, y1), mul(LAMP, k), { out: [Math.sin(m), 0, Math.cos(m)] }); } };
        lit(-1.3, 1.3, 282, 356, 0.72); for (const s of [1, -1]) { lit(s * 0.62, s * 0.86, 14, 196, 1); lit(s * 0.96, s * 1.12, 50, 214, 0.8); lit(s * 1.2, s * 1.4, 14, 196, 1); } lit(-0.4, 0.4, 30, 190, 0.62);
        for (const a of [-1.3, -0.74, 0, 0.74, 1.3]) shines.push([o[0] + (BOWED.r + 70) * Math.sin(a), 130, o[2] + (BOWED.r + 70) * Math.cos(a), a ? 230 : 300, mul(WARM, 0.3)]);
        row("x", -1, L.z0 + 60, L.z1 - 20, L.x0, 262, 90, 5, 60, 0.6); row("x", 1, L.z0 + 60, L.z1 - 20, L.x1, 262, 90, 5, 60, 0.6);
        // the sign on the roof's edge, and the tower
        const z1 = BOWED.z + BOWED.r - 40; box(-250, 250, z1 - 8, z1 + 6, H + 22, H + 96, mul(NAVY, 0.8)); row("z", 1, -226, 226, z1 + 6, H + 36, 46, 10, 30, 1.05); shine(0, H + 60, z1 + 24, 420, 0.24);
        const X = 0, Zt = -430, w = 74; box(X - w, X + w, Zt - w, Zt + w, H, 650, WHITE); box(X - w - 8, X + w + 8, Zt - w - 8, Zt + w + 8, 650, 664, NAVY); box(X - w + 10, X + w - 10, Zt - w + 10, Zt + w - 10, 664, 730, WHITE);
        for (const [nx, nz] of [[0, 1], [1, 0], [-1, 0]]) { const p = at(X + nx * (w + 2), 590, Zt + nz * (w + 2)), F = nz ? [[1, 0, 0], [0, 0, 1], [0, 1, 0]] : [[0, 0, 1], [nx, 0, 0], [0, 1, 0]]; b.put("metal", lathe(p, [[46, -2], [46, 2], [37, 2]], GOLD, { nu: 20, F })); b.put("lamp", lathe(G.at(p, F, 0, 1, 0), [[38, 0], [0, 0.4]], light(WARM, 0.5), { nu: 16, F })); shines.push([p[0] + nx * 10, 590, p[2] + nz * 10, 170, mul(WARM, 0.34)]); row(nz ? "z" : "x", nz || nx, (nz ? X : Zt) - 40, (nz ? X : Zt) + 40, (nz ? Zt : X) + (nz || nx) * (w - 10), 674, 44, 2, 24, 0.9); }
        b.put("paint", lathe(at(X, 730, Zt), [[w + 4, 0], [w - 8, 34], [38, 84], [9, 118], [0, 122]], NAVY, { nu: 8 })); b.put("metal", tube([at(X, 846, Zt), at(X, 884, Zt)], 3, GOLD, { nu: 4, nv: 1 }), ell(at(X, 890, Zt), [9, 9, 9], GOLD, { nu: 8, nv: 6 })); }

    /* the Arcade: the hall as it really is, its game rooms behind, and its sign in lights over the door on the square */
    { const A = ARCADEBOX, H = 336; block(A, H, BLUE); box(A.x0 + 40, A.x1 - 40, A.z0 + 40, A.z1 - 40, H + 15, H + 46, SLATE); block(BAYBOX, 250, mul(BLUE, 0.86)); for (let x = A.x0 + 10; x <= A.x1; x += 171) box(x - 9, x + 9, A.z1 - 1, A.z1 + 6, 0, H, WHITE); row("z", 1, A.x0 + 30, A.x1 - 30, A.z1, 206, 82, 7, 96, 0.85, 200); row("z", 1, A.x0 + 30, A.x1 - 30, A.z1, 40, 96, 7, 62, 0.42);
        const x = ARCADEDOOR.x, z = ARCADEDOOR.z; box(x, x + 26, z - 190, z + 190, 214, 330, mul(NAVY, 0.7)); glow.quad(at(x + 28, 232, z + 168), at(x + 28, 232, z - 168), at(x + 28, 312, z - 168), at(x + 28, 312, z + 168), mul(GOLD, 1.1), { out: [1, 0, 0] }); glow.quad(at(x + 27, 232, z + 191.5), at(x - 1, 232, z + 191.5), at(x - 1, 312, z + 191.5), at(x + 27, 312, z + 191.5), mul(GOLD, 1.1), { out: [0, 0, 1] }); row("x", 1, z - 60, z + 60, x, 2, 190, 1, 120, 1); shine(x + 60, 270, z + 60, 520, 0.42, GOLD); shine(x + 50, 100, z, 260, 0.3); }
    /* the Wardrobe: violet, its long roof, its lit shop windows */
    { const D = WARDBOX, H = 292; block(D, H, PLUM); hip(D, H + 15, 128, PLUMROOF, 18); row("z", 1, D.x0 + 40, D.x1 - 40, D.z1, 44, 150, 3, 110, 0.9, 200); const x = WARDDOOR.x, z = WARDDOOR.z; box(x - 22, x, z - 150, z + 150, 214, 286, mul(PLUM, 0.6)); glow.quad(at(x - 24, 226, z - 130), at(x - 24, 226, z + 130), at(x - 24, 274, z + 130), at(x - 24, 274, z - 130), VIOLET, { out: [-1, 0, 0] }); row("x", -1, z - 60, z + 60, x, 2, 190, 1, 120, 1); shine(x - 50, 240, z + 40, 380, 0.3, VIOLET); shine(x - 50, 100, z, 240, 0.28); }

    /* the garden behind, the palms along the water, and the lamps on the seaside walk */
    { let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, two = (fn, c) => { for (const flip of [false, true]) b.put("turf", surf(3, 1, fn, c, { round: false, flip })); };
        const palm = (x, z, h) => { const lx = (rnd() - 0.5) * h * 0.3, lz = rnd() * h * 0.15, top = [x + lx, h, z + lz]; b.put("bark", tube([at(x, -8, z), at(x + lx * 0.4, h * 0.5, z + lz * 0.4), at(...top)], (t) => 8 - 3 * t, rgb("#7A6248"), { nu: 4, nv: 3, caps: false })); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + rnd() * 0.5, dx = Math.sin(a), dz = Math.cos(a), c = mul(LEAF, 0.8 + 0.3 * rnd()); two((u, v) => { const r = u * 104, wd = (v - 0.5) * 38 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 1.1)); return at(top[0] + dx * r + dz * wd, h + 22 * Math.sin(u * 2.2) - 46 * u * u, top[2] + dz * r - dx * wd); }, c); } };
        for (let i = 0; i < 17; i++) { const x = mixN(-1880, 1300, i / 16) + (rnd() - 0.5) * 70; if (Math.abs(x) > 150) palm(x, 626 + rnd() * 30, 210 + 90 * rnd()); }
        for (const [x, z, h] of FARPALMS) palm(x, z, h);
        for (const [x, z] of [[-2010, -560], [-1700, -760], [-1360, -780], [-960, -740], [-700, -640], [700, -640], [960, -560], [1230, -420], [1420, -160], [-2040, 200]]) b.put("turf", ell(at(x, 120, z), [120 + 40 * rnd(), 110 + 50 * rnd(), 100], mul(LEAF, 0.75 + 0.3 * rnd()), { nu: 9, nv: 6 }));
        for (let x = PROMENADE.x0 + 70; x < PROMENADE.x1; x += 196) { if (Math.abs(x) < 90) continue; b.put("metal", tube([at(x, 0, PROMENADE.z1), at(x, 128, PROMENADE.z1)], 3.4, rgb("#3A3F4C"), { nu: 4, nv: 1, caps: false })); b.put("lamp", ell(at(x, 134, PROMENADE.z1), [9, 11, 9], WARM, { nu: 6, nv: 4 })); shine(x, 134, PROMENADE.z1, 84, 0.42); } }
    shines.push(...arenaFar(b, toPath(0, 0)), ...bowlFar(b, toPath(0, 0), true));   // the arena on its own island, over the bridge; the soccer stadium on the other side
    b.put("paint", f); b.put("lamp", glow); void WORLD; return { shines };
}

/** The posts that mark the deep water: a pile with a board and a lamp on it. On the right as you go out to the lighthouse the board is a red point, on the left a green square, so the shape says it as well as the color. */
export function marks(b, list) {
    const shines = []; for (const [x, z, side] of list) {
        const c = side > 0 ? rgb("#B83A2C") : rgb("#2F7F56"), f = flat(), y = 84; for (const [dx, dz] of [[0, 11], [-9.5, -5.5], [9.5, -5.5]]) b.put("wood", tube([[x + dx * 1.7, SEA - 40, z + dz * 1.7], [x + dx * 0.5, 40, z + dz * 0.5]], 6, dark(WOOD, 0.7), { nu: 6, nv: 1 })); b.put("rope", lathe([x, 26, z], [[13, 0], [14, 4], [13, 8]], rgb("#CDB48A"), { nu: 10 })); b.put("wood", tube([[x, 30, z], [x, y + 46, z]], 4.4, dark(WOOD, 0.85), { nu: 6, nv: 1 }));
        for (const s of [1, -1]) for (const [w, k, q] of [[27, WHITE, 4.6], [22, c, 5.4]]) { const P = (a, u) => [x + a, y + u, z + s * q], o = { out: [0, 0, s] }; if (side > 0) f.quad(P(-w, -w * 0.8), P(w, -w * 0.8), P(0, w), P(0, w), k, o); else f.quad(P(-w * 0.86, -w * 0.86), P(w * 0.86, -w * 0.86), P(w * 0.86, w * 0.86), P(-w * 0.86, w * 0.86), k, o); }
        b.put("paint", f); b.put("metal", lathe([x, y + 44, z], [[9, 0], [9, 3], [6, 5]], rgb("#3A3F4C"), { nu: 10 })); const l = side > 0 ? rgb("#FF7A5C") : rgb("#7CF0B0"); b.put("lamp", ell([x, y + 56, z], [7, 9, 7], l, { nu: 8, nv: 6 })); shines.push([x, y + 56, z, 78, mul(l, 0.42), 9]);
    } return { shines };
}

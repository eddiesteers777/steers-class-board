/* ==========================================
   Anchor Board — Tip Tide Arena and its bridge, far off across the water (Dec 26 2026): what js/arenaHouse.js, js/arenaBridge.js and js/arenaIsle.js build, as it looks from My Path's lighthouse, from the
   ferry and from the fair. Never nearer than about 3,000 (a student is 97 tall), so it is plain shapes: the ball in its hoop, the net, the lit windows, the island and the bridge's arches. It goes into the same two draws as the rest
   of the far town. Every number is js/parkMap.js's.
   arenaFar(b, move) -> shines [[x, y, z, size, color]]: the shapes go into b (js/coastSkin.js bag). move: [x, z] added to everything, for a map whose middle is somewhere else.
========================================== */
import * as G from "./shape3d.js?v=2";
import { bag, flat, tube, lathe, ell, surf, place } from "./coastSkin.js?v=9";
import { ARENA, isleD } from "./parkMap.js?v=14";
import { heightAt } from "./townMap.js?v=17";
const { rgb, mul, tint, mixN, unit, WORLD, TAU } = G, { x: AX, z: AZ, rx, rz, high, ball, door, isle: I, span: S } = ARENA;
const ORANGE = rgb("#D9702A"), HOOP = rgb("#FF7A1E"), SEAM = rgb("#2A1710"), SNOW = rgb("#EDE8DE"), NAVY = rgb("#1E3E7E"), GOLD = rgb("#F2B33D"), WARM = rgb("#FFC766"), LAMP = rgb("#FFB55A"), SAND = rgb("#D3B88C"), GRASS = rgb("#5B7A38"), LEAF = rgb("#3E6A2C"), WOOD = rgb("#8A6A4C");
export function arenaFar(b, move = [0, 0]) {
    const k = bag(), f = flat(), glow = flat(), shines = [], shine = (x, y, z, s, v = 0.4, c = WARM) => shines.push([x + move[0], y, z + move[1], s, mul(c, v)]), P = (a, y, d = 0) => [AX + (rz + d) * Math.sin(a), y, AZ + (rx + d) * Math.cos(a)];
    /* the island */
    { const rim = (a, d) => { const s = Math.sin(a), c = Math.cos(a); let lo = 0, hi = 2000; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (isleD(I.x + s * m, I.z + c * m) < d) lo = m; else hi = m; } return [I.x + s * lo, I.z + c * lo]; }, D = [-140, -78, -30, 10, 60];
        k.put("sand", surf(40, 4, (u, v) => { const d = D[Math.round(v * 4)], [x, z] = rim(u * TAU, d); return [x, heightAt(d) - 1, z]; }, (u, v) => mul(SAND, 1 - 0.22 * v), { flip: true, keep: "all" })); k.put("turf", surf(40, 1, (u, v) => { const [x, z] = v ? rim(u * TAU, -120) : [I.x, I.z]; return [x, 1, z]; }, mul(GRASS, 0.92), { flip: true, keep: "all" })); }
    /* the wall, its lit windows, and the net round it: wider at the hoop than at the ground */
    const oval = { rx: rz, rz: rx, nu: 32 }, o = [AX, 0, AZ]; k.put("paint", lathe(o, [[0.93, 0], [0.93, 26], [0.95, 158], [0.97, high]], (u, v) => (v < 0.3 ? mul(NAVY, 0.7) : NAVY), oval), lathe(o, [[0.955, 158], [0.96, 178]], SNOW, oval), lathe(o, [[0.975, high - 40], [1.03, high]], SNOW, oval));
    for (let i = 0; i < 30; i++) { const a0 = ((i + 0.12) / 30) * TAU, a1 = ((i + 0.88) / 30) * TAU, m = (a0 + a1) / 2, d = -0.045 * 640, q = (a, y) => P(a, y, d); glow.quad(q(a0, 34), q(a1, 34), q(a1, 146), q(a0, 146), mul(LAMP, 0.8), { out: [Math.sin(m), 0, Math.cos(m)] }); }
    { const M = 22, net = (y) => mixN(-34, 34, Math.pow(y / high, 1.3)); for (let i = 0; i < M; i++) for (const e of [1, -1]) k.put("paint", tube((t) => { const y = mixN(14, high - 6, t); return P(((i + e * t * 1.5) / M) * TAU, y, net(y)); }, 7, SNOW, { nu: 3, nv: 3, caps: false, hint: [0.01, 1, 0.02] })); }
    /* the hoop, and half a ball in it, its seams as the real one has them */
    k.put("lamp", tube((t) => P(t * TAU, high + 4, 34), 17, HOOP, { nu: 4, nv: 40, loop: true, hint: [0, 1, 0] })); for (const a of [0, 0.9, -0.9, 1.9, -1.9, 3.1]) { const p = P(a, high - 6, 60); shine(p[0], p[1], p[2], 240, 0.12, HOOP); }
    const on = (d, u = 0) => [AX + d[0] * (rz + u), high + 2 + d[1] * (ball + u), AZ + d[2] * (rx + u)]; k.put("paint", surf(28, 7, (u, v) => { const e = (v * TAU) / 4, a = u * TAU; return on([Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]); }, (u, v) => tint(mul(ORANGE, 0.74), tint(ORANGE, rgb("#FF9A4A"), 0.22), Math.min(1, v * 2)), { flip: false, keep: "all" }));
    { const was = G.detail(1), T = G.turned(G.turned(WORLD, [0, 34 + 90, 0]), [0, 0, 24]), way = [(t) => [0, Math.cos(t), Math.sin(t)], (t) => [Math.cos(t), 0, Math.sin(t)], ...[1, -1].map((s) => (t) => [s * (0.6 + 0.13 * Math.cos(2 * t)), 0.8 * Math.sin(t), 0.8 * Math.cos(t)])];
        for (const g of way) { const N = 72, pts = Array.from({ length: N }, (_, i) => unit(G.at([0, 0, 0], T, ...g((i / N) * TAU)))), up = pts.map((d) => d[1] > 0), st = Math.max(0, up.findIndex((v, i) => v && !up[(i + N - 1) % N])); let n = 0; while (n < N && up[(st + n) % N]) n++; if (n < 3) continue; k.put("paint", tube((t) => { const x = t * (n - 1), i = Math.min(n - 2, Math.floor(x)); return on(unit(G.lerp(pts[(st + i) % N], pts[(st + i + 1) % N], x - i)), 5); }, 11, SEAM, { nu: 3, nv: Math.max(6, n >> 1), caps: false, hint: [0.01, 1, 0.02] })); } G.detail(was); }   // on a slow device too: with fewer steps they would sink into the ball
    /* its front door, looking at the bridge, and the sign over it */
    { const x = AX - door.out, w = door.w; f.box(x, 0, AZ - w - 60, AX - rz * 0.8, high - 30, AZ + w + 60, [mul(NAVY, 0.7), NAVY]); for (const s of [1, -1]) f.box(x - 6, 0, AZ + s * (w + 12) - 14, x + 20, 246, AZ + s * (w + 12) + 14, GOLD); f.box(x - 6, 222, AZ - w - 26, x + 20, 250, AZ + w + 26, GOLD);
        glow.quad([x - 1, 4, AZ - w], [x - 1, 4, AZ + w], [x - 1, 220, AZ + w], [x - 1, 220, AZ - w], mul(LAMP, 1), { out: [-1, 0, 0] }).quad([x - 2, 276, AZ - 150], [x - 2, 276, AZ + 150], [x - 2, 340, AZ + 150], [x - 2, 340, AZ - 150], mul(GOLD, 1), { out: [-1, 0, 0] }); shine(x - 60, 130, AZ, 420, 0.34); shine(x - 50, 306, AZ, 360, 0.26, GOLD); }
    /* the bridge: its deck, two white arches with their hangers, and a light at each step */
    { const L = S.x1 - S.x0; f.box(S.x0 - 10, -12, S.z - S.w, S.x1 + 10, 1, S.z + S.w, WOOD); for (const s of [1, -1]) { const z = S.z + s * (S.w + 4), arch = (t) => [mixN(S.x0 + 14, S.x1 - 14, t), 6 + 176 * Math.sin(Math.PI * t), z]; k.put("paint", tube(arch, 8, SNOW, { nu: 3, nv: 12 })); f.box(S.x0, 38, z - 2.5, S.x1, 44, z + 2.5, SNOW); for (let i = 1; i < 10; i++) { const p = arch(i / 10); k.put("paint", tube([[p[0], 0, z], p], 2.6, GOLD, { nu: 3, nv: 1, caps: false })); } for (const x of [S.x0 + L * 0.3, S.x0 + L * 0.7]) f.box(x - 8, -70, z - 8, x + 8, -8, z + 8, SNOW); }
        for (let i = 0; i < 5; i++) shine(mixN(S.x0 + 60, S.x1 - 60, i / 4), 60, S.z, 90, 0.34); for (const s of [1, -1]) f.box(S.x0 - 34, 0, S.z + s * 86 - 14, S.x0 - 6, 236, S.z + s * 86 + 14, SNOW); f.box(S.x0 - 30, 216, S.z - 100, S.x0 - 10, 262, S.z + 100, NAVY); k.put("lamp", tube((t) => [S.x0 - 20, 108 + 104 * Math.sin(t * TAU), S.z + 104 * Math.cos(t * TAU)], 7, HOOP, { nu: 4, nv: 22, loop: true, hint: [1, 0, 0] })); }
    /* a few round trees and bushes */
    for (const [x, z, r] of [[2560, -640, 60], [2500, -1500, 66], [2640, -1760, 58], [2980, -260, 62], [2700, -430, 50], [4080, -340, 56], [3300, -1960, 60]]) k.put("turf", ell([x, r * 1.05, z], [r, r * 1.05, r], mul(LEAF, 0.85), { nu: 7, nv: 5 }));
    k.put("paint", f); k.put("lamp", glow); const to = [move[0], 0, move[1]]; b.by.solid.push(...k.by.solid.map((g) => place(g, to))); b.by.lamp.push(...k.by.lamp.map((g) => G.place(g, to))); return shines;
}
/** Where palms stand along its beach, for whoever has a palm to put there: [x, z, high]. */
export const FARPALMS = [[2440, -720, 190], [2436, -1440, 200], [2920, -190, 205], [4130, -560, 195]];

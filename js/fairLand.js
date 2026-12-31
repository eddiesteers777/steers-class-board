/* ==========================================
   Anchor Board — the ground of Fairwinds, the fair's island (Dec 24 2026, QUEUE 387): turf, the beach all round, the midway's boards, the stone plazas and walks, the pier, the rocks on the shore, and where
   things grow. The places that stand on it are files of their own (js/fairGate.js and the rest); js/fairWorld.js puts it together. On the FAIR's map (js/fairPlan.js).

   openLand(places) -> { kit, floorAt, plant, lawn }      places: { id: the place's module (covers, floor) }
     kit                 a js/townKit.js kit(): the ground and everything on it that belongs to no place
     floorAt(x, z)       the ground's height there (a pond or a hollow is its place's own)
     plant(kits)         palms, trees, bushes and flowers wherever nothing stands -> [[kind, x, z, height, y, lean]]
     lawn                where grass grows, for js/outsidePlants.js
   laying(places)        the same a piece at a time: js/fairWorld.js lets the page breathe at every yield
========================================== */
import * as G from "./shape3d.js?v=2";
import { lathe, tube, ground } from "./coastSkin.js?v=10";
import { flat, atOnce } from "./fairSkin.js?v=7";
import { boulder } from "./coastTower.js?v=12";
import { heightAt } from "./coastMap.js?v=10";
import { kit, lampPost, bench, bunting, piling, post, worn, sag, STONE, COOL, SAND, NAVY, WARM, POST, ROPE, dice, bulbs, timber, bent } from "./townKit.js?v=9";
import * as P from "./fairPlan.js?v=1";
const { rgb, tint, mul, turned, WORLD, TAU, D2R, clamp, mixN, smooth } = G;

export const openLand = (use) => atOnce(laying(use));
export function* laying(use) {
    const each = Object.values(use), covers = (x, z, p = 0) => each.some((q) => q.covers && q.covers(x, z, p));
    const rnd = dice(41), land = kit(), D = P.landD, hole = (x, z) => { for (const q of each) if (q.floor) { const y = q.floor(x, z); if (y != null) return y; } return null; }, floorAt = (x, z) => { const y = hole(x, z); return y != null ? y : D(x, z) < -78 ? 0 : heightAt(D(x, z)); };
    /* ---------- the ground: turf, a beach all round, wet sand at the water ---------- */
    {
        const x0 = -2050, x1 = 2050, z0 = -1650, z1 = 1650, fine = Math.max(0.55, Math.sqrt(G.detail(0))), nu = Math.round(210 * fine), nv = Math.round(170 * fine), W = nu + 1, Y = new Float32Array(W * (nv + 1)), sandy = new Float32Array(Y.length);
        for (let j = 0, k = 0; j <= nv; j++) { if (j % 8 === 7) yield; for (let i = 0; i <= nu; i++, k++) { const x = mixN(x0, x1, i / nu), z = mixN(z0, z1, j / nv), d = D(x, z), h = hole(x, z), dune = smooth(clamp((d + 150) / 60, 0, 1)) * smooth(clamp((-10 - d) / 40, 0, 1)) * (2.2 * Math.sin(x * 0.041 + 2 * Math.sin(z * 0.017)) * Math.sin(z * 0.047) + 1.5 * Math.sin(x * 0.09 - z * 0.07)), y = Math.max(-150, heightAt(d)) + dune; Y[k] = h != null ? h - 3 : P.onPave(x, z, 16) || covers(x, z, 16) ? Math.min(y, -6) : y; sandy[k] = clamp((d + 142 + 12 * Math.sin(x * 0.031) * Math.sin(z * 0.027)) / 52, 0, 1); } } yield;
        const g = ground(nu, nv, (u, v) => [mixN(x0, x1, u), Y[Math.round(v * nv) * W + Math.round(u * nu)], mixN(z0, z1, v)], SAND, { round: false, flip: true, keep: "all" }); g.b = sandy; land.b.put("land", g);
    }
    yield;
    /* ---------- the midway: wide boards, with round stone plazas at the carousel and the big wheel ---------- */
    {
        const f = flat(), hw = P.MIDWAY.half, step = 15.5, stone = (cx, cz, R, r0 = 30) => { land.b.put("stone", lathe([cx, 0, cz], [[R, -22], [R, -1.2], [0, -1.2]], mul(STONE, 0.62), { nu: 72 })); const q = flat(), polar = (a, r, y) => [cx + r * Math.sin(a), y, cz + r * Math.cos(a)]; for (let r = r0, k = 0; r < R - 4; r += 27, k++) { const n = Math.round((TAU * (r + 13)) / 42), e = r > R - 40; for (let i = 0; i < n; i++) { const r2 = Math.min(R - 1, r + 26.3), a0 = ((i + (k % 2) / 2) * TAU) / n + 0.7 / (r + 13), a1 = ((i + 1 + (k % 2) / 2) * TAU) / n - 0.7 / (r + 13), c = mul(tint(STONE, e ? NAVY : rnd() > 0.5 ? SAND : COOL, e ? 0.35 : 0.5 * rnd()), 0.84 + 0.3 * rnd()), y = 0.3 + 0.5 * rnd(); q.quad(polar(a0, r + 0.5, y), polar(a1, r + 0.5, y), polar(a1, r2, y), polar(a0, r2, y), c, { out: [0, 1, 0] }); } } land.b.put("stone", q); };
        const inP = (z) => { const a = Math.abs(z - P.CAROUSEL.z) < P.CAROUSEL.plaza ? Math.sqrt(P.CAROUSEL.plaza ** 2 - (z - P.CAROUSEL.z) ** 2) : 0; return Math.max(a, Math.hypot(0, z - P.WHEEL.z) < P.WHEEL.plaza ? Math.sqrt(P.WHEEL.plaza ** 2 - (z - P.WHEEL.z) ** 2) : 0); };
        for (let z = P.MIDWAY.z0; z < P.MIDWAY.z1 + 130; z += step) { const w = z > P.MIDWAY.z1 ? 118 : hw, cut = inP(z + step / 2); if (cut >= w) continue; const segs = cut > 0 ? [[-w, -cut], [cut, w]] : [[-w, -w / 3 + (rnd() - 0.5) * 40], null, [w / 3 + (rnd() - 0.5) * 40, w]]; if (segs.length === 3) segs[1] = [segs[0][1], segs[2][0]]; for (const [a, b] of segs) if (b - a > 3) f.beam([(a + b) / 2, -1.7 + 0.5 * rnd(), z + step / 2], WORLD, [(b - a) / 2 - 0.4, 2, step / 2 - 0.45], mul(worn(rnd), 0.92), 0.6, { low: false }); }
        { const e = Math.sqrt(P.CAROUSEL.plaza ** 2 - hw ** 2); for (const s of [1, -1]) for (const [z0, z1] of [[P.MIDWAY.z0 - 20, P.CAROUSEL.z - e], [P.CAROUSEL.z + e, P.MIDWAY.z1]]) f.beam([s * (hw + 3), -3, (z0 + z1) / 2], WORLD, [3, 5, (z1 - z0) / 2], mul(POST, 0.8), 0.8); } land.b.put("wood", f);
        yield; stone(P.CAROUSEL.x, P.CAROUSEL.z, P.CAROUSEL.plaza); yield; stone(P.WHEEL.x, P.WHEEL.z, P.WHEEL.plaza);
        yield; for (const { a, b, w, to } of P.WALKS) { if (to === "pier") continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, F = turned(WORLD, [0, Math.atan2(-dz, dx) / D2R, 0]), q = flat(); for (let i = 0; i < L / 36; i++) for (let j = 0; j < 4; j++) { const u = (i + 0.5 + (j % 2) * 0.5) * 36, v = -w + (j + 0.5) * (w / 2); if (u > L) continue; q.beam([a[0] + dx * u - dz * v, -0.6, a[1] + dz * u + dx * v], F, [17.4, 0.8 + 0.3 * rnd(), w / 4 - 0.7], mul(tint(STONE, rnd() > 0.5 ? SAND : COOL, 0.45 * rnd()), 0.82 + 0.3 * rnd()), 0.5, { low: false }); } land.b.put("stone", q); }
        yield;
        // lamps along the walk, strings of bulbs over it from side to side, pennants along it
        const spots = []; for (const z of [900, 640, 380 + 230, -190, -430]) for (const s of [1, -1]) { if (z === 610) continue; lampPost(land, s * (hw + 14), z); spots.push([s, z]); }
        const pole = (x, z, h = 236) => { land.b.put("metal", lathe([x, 0, z], [[8, 0], [8, 4], [4, 8], [3.4, h - 4], [5, h - 2], [0, h + 5]], mul(rgb("#2B3A57"), 0.8), { nu: 10 })); land.solid.push([x, z, 9]); }, Z = [880, 640, -60, -180, -420].filter(Boolean); void Z;
        const rows = [912, 645, 424, 22, -184, -456];   // between the booths, never in front of a counter
         rows.forEach((z) => { for (const s of [1, -1]) pole(s * (hw + 8), z); }); rows.forEach((z, i) => { bulbs(land.b, [-(hw + 8), 232, z], [hw + 8, 232, z], 30, 20); const n = rows[i + 1]; if (n != null && Math.abs(n - z) < 300) { bulbs(land.b, [-(hw + 8), 232, z], [hw + 8, 232, n], 34, 22); for (const s of [1, -1]) if (!P.BOOTHS.some((b) => Math.sign(b.x) === s && Math.abs(b.z - (z + n) / 2) < 90 && b.z < 0)) bunting(land, [s * (hw + 8), 222, z], [s * (hw + 8), 222, n], 12, 22, i); } for (const s of [-0.5, 0, 0.5]) land.shines.push([s * hw, 232 - 30 * 4 * 0.25 * (1 - s * s * 1.2), z, 40, mul(WARM, 0.05)]); land.lights.push([0, 200, z, 0.5]); });
        yield; for (const a of [40, 140, 220, 320]) { const r = P.CAROUSEL.plaza - 34, x = P.CAROUSEL.x + r * Math.sin(a * D2R), z = P.CAROUSEL.z + r * Math.cos(a * D2R); bench(land, x, z, a + 180); } for (const a of [62, 118, 242, 298]) { const r = P.CAROUSEL.plaza - 16; lampPost(land, P.CAROUSEL.x + r * Math.sin(a * D2R), P.CAROUSEL.z + r * Math.cos(a * D2R)); }
        for (const a of [60, 120, 240, 300, 150, 210]) { const r = P.WHEEL.plaza - 16; lampPost(land, P.WHEEL.x + r * Math.sin(a * D2R), P.WHEEL.z + r * Math.cos(a * D2R)); }
    }
    yield;
    /* ---------- the pier, with the zip line's landing at its wide end (zip.js) ---------- */
    {
        const { w, z0, z1 } = P.PIER, E = P.END, f = flat(), r = dice(7), planks = (x0, x1, a, b) => { const n = Math.round((b - a) / 11.4), step = (b - a) / n, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2; for (let i = 0; i < n; i++) { const c = hw > 100 ? mixN(-0.4, 0.4, r()) * hw : null, z = a + (i + 0.5) * step, y = () => -1.7 - r() * 0.5; if (c == null) f.beam([cx + (r() - 0.5) * 2, y(), z], WORLD, [hw + 1 + r() * 2, 1.7, step * 0.5 - 0.42], worn(r), 0.55, { low: false }); else for (const [p, q] of [[-hw, c], [c, hw]]) f.beam([cx + (p + q) / 2, y(), z], WORLD, [(q - p) / 2 - 0.4, 1.7, step * 0.5 - 0.42], worn(r), 0.55, { low: false }); } };
        planks(-w, w, z0, z1); planks(E.x0, E.x1, E.z0 + 10, E.z1); f.beam([(E.x0 + E.x1) / 2, -1.9, E.z0 + 4], WORLD, [(E.x1 - E.x0) / 2, 1.9, 5], mul(worn(r), 0.8), 0.6);
        yield; for (const s of [1, 0, -1]) timber(f, [s * (w - 9), -9.4, z0], [s * (w - 9), -9.4, z1], 3.4, 5.6, mul(POST, 0.7), 0.6, { ends: false }); for (let z = z0 + 30; z <= z1 - 20; z += 56) for (const s of [1, -1]) if (D(s * (w - 9), z) > -30) piling(land, s * (w - 9), z, -14, 5.4);
        for (const x of [E.x0 + 8, E.x0 + 100, 60, E.x1 - 100, E.x1 - 8]) { timber(f, [x, -9.4, E.z0 + 2], [x, -9.4, E.z1 - 2], 3.4, 5.6, mul(POST, 0.7), 0.6, { ends: false }); for (let z = E.z0 + 10; z <= E.z1; z += 88) piling(land, x, z, -14, 6.2); } for (const z of [E.z0 + 1, E.z1 - 1]) f.beam([(E.x0 + E.x1) / 2, -8, z], WORLD, [(E.x1 - E.x0) / 2, 5, 2], mul(POST, 0.75), 0.6);
        yield;
        // the rail: along both sides of the walk and round the wide end, open only where the lines come in
        const rail = (ax, az, bx, bz, lit = true) => { const L = Math.hypot(bx - ax, bz - az); if (L < 20) return; const n = Math.max(1, Math.round(L / 56)), at = (t) => [mixN(ax, bx, t), mixN(az, bz, t)]; for (let i = 0; i < n; i++) { const [x, z] = at(i / n), [u, v] = at((i + 1) / n); post(land, f, x, z, -12, 41, 0); if (i === n - 1) post(land, f, u, v, -12, 41, 0); land.b.put("wood", ...bent((t) => [mixN(x, u, t), 38.4, mixN(z, v, t)], 4.2, 1.3, 4, mul(worn(r), 1.02))); land.b.put("rope", tube(sag([x, 24, z], [u, 24, v], 5.5), 1.35, ROPE, { nu: 6, nv: 8, caps: false })); if (lit) bulbs(land.b, [x, 33, z], [u, 33, v], 3.4, 24); } };
        for (const s of [1, -1]) { rail(s * (w + 2), z0 + 26, s * (w + 2), E.z0 + 3); rail(s * (w + 2), E.z0 + 3, s > 0 ? E.x1 - 3 : E.x0 + 3, E.z0 + 3); } rail(E.x0 + 3, E.z0 + 3, E.x0 + 3, E.z1 - 3); rail(E.x1 - 3, E.z0 + 3, E.x1 - 3, E.z1 - 3); rail(P.ZIP.x - 16, E.z1 - 3, E.x1 - 3, E.z1 - 3); rail(E.x0 + 3, E.z1 - 3, P.ZIP.x - 128, E.z1 - 3);
        for (const [x, z] of [[w - 12, 1180], [12 - w, 1180], [w - 12, 1340], [12 - w, 1340], [E.x0 + 16, E.z1 - 16], [E.x1 - 16, E.z1 - 16], [E.x1 - 16, E.z0 + 18]]) lampPost(land, x, z, 0, 0.9); land.b.put("wood", f);
    }
    yield;
    // rocks along the beach, never by the pier
    for (let i = 0, k = 0; i < 100 && k < 4000; k++) { const x = mixN(-1900, 1900, rnd()), z = mixN(-1500, 1500, rnd()), d = D(x, z); if (d < -40 || d > 40 || P.onPier(x, z, 160)) continue; const n = 1 + Math.floor(rnd() * 3); for (let j = 0; j < n; j++) { const r = (7 + rnd() ** 2 * 26) * (j ? 0.55 : 1), a = rnd() * TAU, X = x + j * 20 * Math.sin(a), Z = z + j * 20 * Math.cos(a); land.b.put("rock", boulder(X, heightAt(D(X, Z)) - r * 0.1, Z, r, rnd)); } i++; }
    /** Palms on the shore, round trees and bushes wherever nothing stands. */
    function plant(kits) {
        const more = []; const planted = kits.flatMap((k) => (k.plants || []).map(([, x, z]) => [x, z, 24])), inZone = (x, z, p) => Object.entries(P.ZONES).some(([id, q]) => use[id] && x > q.x[0] - p && x < q.x[1] + p && z > q.z[0] - p && z < q.z[1] + p) || P.BOOTHS.some((b) => Math.abs(x - b.x) < 120 + p && Math.abs(z - b.z) < 145 + p) || (Math.abs(x) < 260 && z > 880), free = (x, z, r) => planted.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + r), plant = (n, lo, hi, pad, make) => { for (let i = 0, k = 0; i < n && k < 5000; k++) { const x = mixN(-1700, 1700, rnd()), z = mixN(-1300, 1300, rnd()), d = D(x, z); if (d < lo || d > hi || inZone(x, z, pad) || P.onPave(x, z, pad) || covers(x, z, pad) || P.onPier(x, z, pad) || !free(x, z, pad)) continue; make(x, z); i++; } };
        plant(44, -190, -84, 30, (x, z) => { more.push(["palm", x, z, 150 + rnd() * 70, 0, Math.atan2(x, z) + (rnd() - 0.5)]); planted.push([x, z, 34]); }); plant(40, -900, -170, 34, (x, z) => { const h = 90 + rnd() * 60; more.push(["tree", x, z, h, 0]); planted.push([x, z, 44]); }); plant(110, -900, -108, 12, (x, z) => more.push(["bush", x, z, 12 + rnd() * 12, 0])); plant(110, -900, -108, 8, (x, z) => more.push(["flowers", x, z, 12 + rnd() * 8, 0]));
        return more;
    }
    /* ---------- how thick the grass grows, looked up once on a grid (a hundred thousand tufts ask) ---------- */
    const STEP = 10, X0 = -1700, Z0 = -1300, NX = 341, NZ = 261, grown = new Float32Array(NX * NZ); for (let j = 0, k = 0; j < NZ; j++) { if (j % 12 === 11) yield; for (let i = 0; i < NX; i++, k++) { const x = X0 + i * STEP, z = Z0 + j * STEP, d = D(x, z), t = 1 - smooth((d + 142) / 44); grown[k] = t <= 0 || P.onPave(x, z, 12) || covers(x, z, 6) || P.onPier(x, z, 12) ? 0 : t; } }
    const lawn = { soil: [0.075, 0.12, 0.03], boxes: [[X0, Z0, -X0, -Z0]], floor: floorAt, thick(x, z) { const u = clamp((x - X0) / STEP, 0, NX - 1.001), v = clamp((z - Z0) / STEP, 0, NZ - 1.001), k = (v | 0) * NX + (u | 0); return Math.min(grown[k], grown[k + 1], grown[k + NX], grown[k + NX + 1]); } };
    return { kit: land, floorAt, plant, lawn };
}

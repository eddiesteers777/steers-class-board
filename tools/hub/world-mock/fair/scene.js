/* Mock-up only (Dec 24 2026, not hosted): the fair island as it could really look, for pictures (shoot.mjs). The light, sky, sea, plants, materials, characters and the town across the water are the site's own
   modules, imported as they are; nothing in js/ is changed. The island itself (ground, beach, midway, plazas, pier) is here; each place on it is a file of its own (PIECES):
     art(names)     paints its signs on the shared sheet (js/hallKit.js sheet), returns the uv map its build() gets
     build(uv, o)   -> js/townKit.js kit() on the FAIR's map (plan.js), plus .plants [[kind, x, z, height, y, lean]]
     covers(x,z,p)  true where nothing grows (track, felt, floors), p: how much room round it
     floor(x,z)     the ground's height there if it is not the island's own (a pond, a hollow), or null
     life(L)        students: L.kid(look, pose, x, z, yaw (radians), y); L.kit: a kit for what they hold
     VIEWS          { name: { p: camera, t: looking at, fov } } */
import * as T from "/js/vendor/three.min.js?v=3";
import * as M from "/js/vendor/three.more.min.js?v=1";
import * as G from "/js/shape3d.js?v=2";
import * as Buddy from "/js/buddy.js?v=3";
import { makeStage } from "/js/stage3d.js?v=2";
import { sheet, halos } from "/js/hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMPS } from "/js/coastLight.js?v=4";
import { skins, flat, lathe, tube, ell, ground, guess, join } from "/js/coastSkin.js?v=4";
import { boulder, tower } from "/js/coastTower.js?v=6";
import { bag } from "/js/coastSkin.js?v=4";
import { heightAt } from "/js/coastMap.js?v=10";
import { makeSea } from "/js/seaWater.js?v=3";
import { createPlants } from "/js/outsidePlants.js?v=4";
import { makeCrowd } from "/js/crowd3d.js?v=3";
import { lookOf } from "/js/hubLook.js?v=4";
import { geo } from "/js/kid3d.js?v=5";
import { skyline } from "/js/rideFar.js?v=3";
import { kit, into, lampPost, bench, bunting, piling, post, worn, sag, STONE, COOL, SAND, NAVY, BRASS, WARM, CREAM, CEDAR, POST, ROPE, IRON, WHITE, dice, bulbs, timber, bent } from "/js/townKit.js?v=3";
import * as P from "./plan.js";
import * as F3 from "./far.js";
import { LIGHT } from "/js/townMap.js?v=3";
const { rgb, tint, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN, smooth } = G, SEA = -46;
export const PIECES = ["gate", "midway", "rides", "wheel", "kart", "putt", "zip"];

export async function buildFair(canvas, o = {}) {
    const rest = async () => {}, W = o.w || innerWidth, H = o.h || innerHeight, dusk = !!o.dusk, S0 = makeStage(T, canvas, { shadows: false }), ren = S0.renderer, scene = new T.Scene(), world = new T.Group(); scene.add(world);
    ren.setPixelRatio(o.dpr || 1); ren.setSize(W, H, false); ren.info.autoReset = true; const cam = new T.PerspectiveCamera(50, W / H, 4, 26000);
    const want = o.only ? o.only.split(",") : PIECES, use = {}; for (const id of want) { try { use[id] = await import(`./${id}.js`); } catch (e) { if (!/Failed to fetch dynamically|Cannot find module/.test(String(e))) throw e; console.log("no piece yet: " + id); } } Object.assign(use, o.more || {});
    const each = Object.values(use), covers = (x, z, p = 0) => each.some((q) => q.covers && q.covers(x, z, p));
    const A = await makeLight(T, M, dusk ? 0.06 : 0.82, { flat: true, box: [[-1720, -70, -1320], [1720, 900, 1620]], ao: 2048 }); A.sunD.value.set(...G.unit(dusk ? [-0.86, 0.15, 0.36] : [0.56, 0.3, 0.76])); A.haze.value = 8200;
    const S = await skins(T, M, A, rest), stood = [], all = { lights: [], shines: [], plants: [] };
    const draw = (k, matS, keep = true) => { const s = k.b.solid(); if (s) { world.add(S.mesh(s, S.solid)); if (keep) stood.push(s); } const l = k.b.lamp(); if (l) world.add(S.mesh(l, S.lamp)); if (k.faces.length && matS) world.add(S.mesh(G.merge(k.faces), matS)); if (k.flags.length) world.add(S.mesh(G.merge(k.flags), S.flag)); all.shines.push(...k.shines); all.lights.push(...k.lights); all.plants.push(...(k.plants || [])); };
    const names = sheet(4096), uvs = {}; for (const [id, q] of Object.entries(use)) uvs[id] = q.art ? q.art(names) : {};

    /* ---------- the ground: turf, a beach all round, wet sand at the water ---------- */
    const rnd = dice(41), land = kit(), D = P.landD, hole = (x, z) => { for (const q of each) if (q.floor) { const y = q.floor(x, z); if (y != null) return y; } return null; }, floorAt = (x, z) => { const y = hole(x, z); return y != null ? y : D(x, z) < -78 ? 0 : heightAt(D(x, z)); };
    {
        const x0 = -2050, x1 = 2050, z0 = -1650, z1 = 1650, nu = 210, nv = 170;
        const g = ground(nu, nv, (u, v) => { const x = mixN(x0, x1, u), z = mixN(z0, z1, v), d = D(x, z), h = hole(x, z), dune = smooth(clamp((d + 150) / 60, 0, 1)) * smooth(clamp((-10 - d) / 40, 0, 1)) * (2.2 * Math.sin(x * 0.041 + 2 * Math.sin(z * 0.017)) * Math.sin(z * 0.047) + 1.5 * Math.sin(x * 0.09 - z * 0.07)), y = Math.max(-150, heightAt(d)) + dune; return [x, h != null ? h - 3 : P.onPave(x, z, 16) || covers(x, z, 16) ? Math.min(y, -6) : y, z]; }, SAND, { round: false, flip: true });
        g.b = new Float32Array(g.p.length / 3).map((_, i) => clamp((D(g.p[i * 3], g.p[i * 3 + 2]) + 142 + 12 * Math.sin(g.p[i * 3] * 0.031) * Math.sin(g.p[i * 3 + 2] * 0.027)) / 52, 0, 1)); land.b.put("land", g);
    }
    /* ---------- the midway: wide boards, with round stone plazas at the carousel and the big wheel ---------- */
    {
        const f = flat(), hw = P.MIDWAY.half, step = 15.5, stone = (cx, cz, R, r0 = 30) => { land.b.put("stone", lathe([cx, 0, cz], [[R, -22], [R, -1.2], [0, -1.2]], mul(STONE, 0.62), { nu: 72 })); const q = flat(), polar = (a, r, y) => [cx + r * Math.sin(a), y, cz + r * Math.cos(a)]; for (let r = r0, k = 0; r < R - 4; r += 27, k++) { const n = Math.round((TAU * (r + 13)) / 42), e = r > R - 40; for (let i = 0; i < n; i++) { const r2 = Math.min(R - 1, r + 26.3), a0 = ((i + (k % 2) / 2) * TAU) / n + 0.7 / (r + 13), a1 = ((i + 1 + (k % 2) / 2) * TAU) / n - 0.7 / (r + 13), c = mul(tint(STONE, e ? NAVY : rnd() > 0.5 ? SAND : COOL, e ? 0.35 : 0.5 * rnd()), 0.84 + 0.3 * rnd()), y = 0.3 + 0.5 * rnd(); q.quad(polar(a0, r + 0.5, y), polar(a1, r + 0.5, y), polar(a1, r2, y), polar(a0, r2, y), c, { out: [0, 1, 0] }); } } land.b.put("stone", q); };
        const inP = (z) => { const a = Math.abs(z - P.CAROUSEL.z) < P.CAROUSEL.plaza ? Math.sqrt(P.CAROUSEL.plaza ** 2 - (z - P.CAROUSEL.z) ** 2) : 0; return Math.max(a, Math.hypot(0, z - P.WHEEL.z) < P.WHEEL.plaza ? Math.sqrt(P.WHEEL.plaza ** 2 - (z - P.WHEEL.z) ** 2) : 0); };
        for (let z = P.MIDWAY.z0; z < P.MIDWAY.z1 + 130; z += step) { const w = z > P.MIDWAY.z1 ? 118 : hw, cut = inP(z + step / 2); if (cut >= w) continue; const segs = cut > 0 ? [[-w, -cut], [cut, w]] : [[-w, -w / 3 + (rnd() - 0.5) * 40], null, [w / 3 + (rnd() - 0.5) * 40, w]]; if (segs.length === 3) segs[1] = [segs[0][1], segs[2][0]]; for (const [a, b] of segs) if (b - a > 3) f.beam([(a + b) / 2, -1.7 + 0.5 * rnd(), z + step / 2], WORLD, [(b - a) / 2 - 0.4, 2, step / 2 - 0.45], mul(worn(rnd), 0.92), 0.6, { low: false }); }
        { const e = Math.sqrt(P.CAROUSEL.plaza ** 2 - hw ** 2); for (const s of [1, -1]) for (const [z0, z1] of [[P.MIDWAY.z0 - 20, P.CAROUSEL.z - e], [P.CAROUSEL.z + e, P.MIDWAY.z1]]) f.beam([s * (hw + 3), -3, (z0 + z1) / 2], WORLD, [3, 5, (z1 - z0) / 2], mul(POST, 0.8), 0.8); } land.b.put("wood", f);
        stone(P.CAROUSEL.x, P.CAROUSEL.z, P.CAROUSEL.plaza); stone(P.WHEEL.x, P.WHEEL.z, P.WHEEL.plaza);
        for (const { a, b, w, to } of P.WALKS) { if (to === "pier") continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, F = turned(WORLD, [0, Math.atan2(-dz, dx) / D2R, 0]), q = flat(); for (let i = 0; i < L / 36; i++) for (let j = 0; j < 4; j++) { const u = (i + 0.5 + (j % 2) * 0.5) * 36, v = -w + (j + 0.5) * (w / 2); if (u > L) continue; q.beam([a[0] + dx * u - dz * v, -0.6, a[1] + dz * u + dx * v], F, [17.4, 0.8 + 0.3 * rnd(), w / 4 - 0.7], mul(tint(STONE, rnd() > 0.5 ? SAND : COOL, 0.45 * rnd()), 0.82 + 0.3 * rnd()), 0.5, { low: false }); } land.b.put("stone", q); }
        // lamps along the walk, strings of bulbs over it from side to side, pennants along it
        const spots = []; for (const z of [900, 640, 380 + 230, -190, -430]) for (const s of [1, -1]) { if (z === 610) continue; lampPost(land, s * (hw + 14), z); spots.push([s, z]); }
        const pole = (x, z, h = 236) => { land.b.put("metal", lathe([x, 0, z], [[8, 0], [8, 4], [4, 8], [3.4, h - 4], [5, h - 2], [0, h + 5]], mul(rgb("#2B3A57"), 0.8), { nu: 10 })); land.solid.push([x, z, 9]); }, Z = [880, 640, -60, -180, -420].filter(Boolean); void Z;
        const rows = [912, 645, 424, 22, -184, -456];   // between the booths, never in front of a counter
         rows.forEach((z) => { for (const s of [1, -1]) pole(s * (hw + 8), z); }); rows.forEach((z, i) => { bulbs(land.b, [-(hw + 8), 232, z], [hw + 8, 232, z], 30, 20); const n = rows[i + 1]; if (n != null && Math.abs(n - z) < 300) { bulbs(land.b, [-(hw + 8), 232, z], [hw + 8, 232, n], 34, 22); for (const s of [1, -1]) if (!P.BOOTHS.some((b) => Math.sign(b.x) === s && Math.abs(b.z - (z + n) / 2) < 90 && b.z < 0)) bunting(land, [s * (hw + 8), 222, z], [s * (hw + 8), 222, n], 12, 22, i); } for (const s of [-0.5, 0, 0.5]) land.shines.push([s * hw, 232 - 30 * 4 * 0.25 * (1 - s * s * 1.2), z, 40, mul(WARM, 0.05)]); land.lights.push([0, 200, z, 0.5]); });
        for (const a of [40, 140, 220, 320]) { const r = P.CAROUSEL.plaza - 34, x = P.CAROUSEL.x + r * Math.sin(a * D2R), z = P.CAROUSEL.z + r * Math.cos(a * D2R); bench(land, x, z, a + 180); } for (const a of [62, 118, 242, 298]) { const r = P.CAROUSEL.plaza - 16; lampPost(land, P.CAROUSEL.x + r * Math.sin(a * D2R), P.CAROUSEL.z + r * Math.cos(a * D2R)); }
        for (const a of [60, 120, 240, 300, 150, 210]) { const r = P.WHEEL.plaza - 16; lampPost(land, P.WHEEL.x + r * Math.sin(a * D2R), P.WHEEL.z + r * Math.cos(a * D2R)); }
    }
    /* ---------- the pier, with the zip line's landing at its wide end (zip.js) ---------- */
    {
        const { w, z0, z1 } = P.PIER, E = P.END, f = flat(), r = dice(7), planks = (x0, x1, a, b) => { const n = Math.round((b - a) / 11.4), step = (b - a) / n, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2; for (let i = 0; i < n; i++) { const c = hw > 100 ? mixN(-0.4, 0.4, r()) * hw : null, z = a + (i + 0.5) * step, y = () => -1.7 - r() * 0.5; if (c == null) f.beam([cx + (r() - 0.5) * 2, y(), z], WORLD, [hw + 1 + r() * 2, 1.7, step * 0.5 - 0.42], worn(r), 0.55, { low: false }); else for (const [p, q] of [[-hw, c], [c, hw]]) f.beam([cx + (p + q) / 2, y(), z], WORLD, [(q - p) / 2 - 0.4, 1.7, step * 0.5 - 0.42], worn(r), 0.55, { low: false }); } };
        planks(-w, w, z0, z1); planks(E.x0, E.x1, E.z0 + 10, E.z1); f.beam([(E.x0 + E.x1) / 2, -1.9, E.z0 + 4], WORLD, [(E.x1 - E.x0) / 2, 1.9, 5], mul(worn(r), 0.8), 0.6);
        for (const s of [1, 0, -1]) timber(f, [s * (w - 9), -9.4, z0], [s * (w - 9), -9.4, z1], 3.4, 5.6, mul(POST, 0.7), 0.6, { ends: false }); for (let z = z0 + 30; z <= z1 - 20; z += 56) for (const s of [1, -1]) if (D(s * (w - 9), z) > -30) piling(land, s * (w - 9), z, -14, 5.4);
        for (const x of [E.x0 + 8, E.x0 + 100, 60, E.x1 - 100, E.x1 - 8]) { timber(f, [x, -9.4, E.z0 + 2], [x, -9.4, E.z1 - 2], 3.4, 5.6, mul(POST, 0.7), 0.6, { ends: false }); for (let z = E.z0 + 10; z <= E.z1; z += 88) piling(land, x, z, -14, 6.2); } for (const z of [E.z0 + 1, E.z1 - 1]) f.beam([(E.x0 + E.x1) / 2, -8, z], WORLD, [(E.x1 - E.x0) / 2, 5, 2], mul(POST, 0.75), 0.6);
        // the rail: along both sides of the walk and round the wide end, open only where the lines come in
        const rail = (ax, az, bx, bz, lit = true) => { const L = Math.hypot(bx - ax, bz - az); if (L < 20) return; const n = Math.max(1, Math.round(L / 56)), at = (t) => [mixN(ax, bx, t), mixN(az, bz, t)]; for (let i = 0; i < n; i++) { const [x, z] = at(i / n), [u, v] = at((i + 1) / n); post(land, f, x, z, -12, 41, 0); if (i === n - 1) post(land, f, u, v, -12, 41, 0); land.b.put("wood", ...bent((t) => [mixN(x, u, t), 38.4, mixN(z, v, t)], 4.2, 1.3, 4, mul(worn(r), 1.02))); land.b.put("rope", tube(sag([x, 24, z], [u, 24, v], 5.5), 1.35, ROPE, { nu: 6, nv: 8, caps: false })); if (lit) bulbs(land.b, [x, 33, z], [u, 33, v], 3.4, 24); } };
        for (const s of [1, -1]) { rail(s * (w + 2), z0 + 26, s * (w + 2), E.z0 + 3); rail(s * (w + 2), E.z0 + 3, s > 0 ? E.x1 - 3 : E.x0 + 3, E.z0 + 3); } rail(E.x0 + 3, E.z0 + 3, E.x0 + 3, E.z1 - 3); rail(E.x1 - 3, E.z0 + 3, E.x1 - 3, E.z1 - 3); rail(P.ZIP.x - 16, E.z1 - 3, E.x1 - 3, E.z1 - 3); rail(E.x0 + 3, E.z1 - 3, P.ZIP.x - 128, E.z1 - 3);
        for (const [x, z] of [[w - 12, 1180], [12 - w, 1180], [w - 12, 1340], [12 - w, 1340], [E.x0 + 16, E.z1 - 16], [E.x1 - 16, E.z1 - 16], [E.x1 - 16, E.z0 + 18]]) lampPost(land, x, z, 0, 0.9); land.b.put("wood", f);
    }
    // rocks along the beach, never by the pier
    for (let i = 0, k = 0; i < 100 && k < 4000; k++) { const x = mixN(-1900, 1900, rnd()), z = mixN(-1500, 1500, rnd()), d = D(x, z); if (d < -40 || d > 40 || P.onPier(x, z, 160)) continue; const n = 1 + Math.floor(rnd() * 3); for (let j = 0; j < n; j++) { const r = (7 + rnd() ** 2 * 26) * (j ? 0.55 : 1), a = rnd() * TAU, X = x + j * 20 * Math.sin(a), Z = z + j * 20 * Math.cos(a); land.b.put("rock", boulder(X, heightAt(D(X, Z)) - r * 0.1, Z, r, rnd)); } i++; }
    /* ---------- the places ---------- */
    const kits = []; for (const [id, q] of Object.entries(use)) if (q.build) { const t0 = performance.now(), k = q.build(uvs[id], { dusk }); kits.push(...(Array.isArray(k) ? k : [k])); console.log(id, Math.round(performance.now() - t0) + "ms", (Array.isArray(k) ? k : [k]).reduce((n, x) => n + x.b.by.solid.reduce((m, g) => m + g.i.length / 3, 0) + x.b.by.lamp.reduce((m, g) => m + g.i.length / 3, 0), 0) + " tris"); }
    // palms on the shore, round trees and bushes wherever nothing stands
    { const planted = kits.flatMap((k) => (k.plants || []).map(([, x, z]) => [x, z, 24])), inZone = (x, z, p) => Object.entries(P.ZONES).some(([id, q]) => use[id] && x > q.x[0] - p && x < q.x[1] + p && z > q.z[0] - p && z < q.z[1] + p) || P.BOOTHS.some((b) => Math.abs(x - b.x) < 120 + p && Math.abs(z - b.z) < 145 + p) || (Math.abs(x) < 260 && z > 880), free = (x, z, r) => planted.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + r), plant = (n, lo, hi, pad, make) => { for (let i = 0, k = 0; i < n && k < 5000; k++) { const x = mixN(-1700, 1700, rnd()), z = mixN(-1300, 1300, rnd()), d = D(x, z); if (d < lo || d > hi || inZone(x, z, pad) || P.onPave(x, z, pad) || covers(x, z, pad) || P.onPier(x, z, pad) || !free(x, z, pad)) continue; make(x, z); i++; } };
        plant(44, -190, -84, 30, (x, z) => { all.plants.push(["palm", x, z, 150 + rnd() * 70, 0, Math.atan2(x, z) + (rnd() - 0.5)]); planted.push([x, z, 34]); }); plant(40, -900, -170, 34, (x, z) => { const h = 90 + rnd() * 60; all.plants.push(["tree", x, z, h, 0]); planted.push([x, z, 44]); }); plant(110, -900, -108, 12, (x, z) => all.plants.push(["bush", x, z, 12 + rnd() * 12, 0])); plant(110, -900, -108, 8, (x, z) => all.plants.push(["flowers", x, z, 12 + rnd() * 8, 0])); }
    await names.work(Infinity); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; draw(land, matS); kits.forEach((k) => draw(k, matS));

    /* ---------- the sea and the sky ---------- */
    const sea = await makeSea(T, A, { y: SEA, rest, shapes: stood, calm: true, air: { AIR, SUNNY }, close: [-260, 1000, 300, 1700], deck: dark(CEDAR, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"), towers: [], blocks: [] }); world.add(sea.x); sea.tier(0);
    const sky = heaven3(T, A); scene.add(sky.x);
    /* ---------- what you see across the water: Anchor Harbor as js/rideFar.js draws it for the ferry, and the lighthouse, each where it really is from here (far.js) ---------- */
    if (!o.only || use.zip) {
        const town = new T.Group(), y = -F3.AT.yaw * D2R, [tx, tz] = F3.fromTown(0, 0), sky2 = skyline(); town.position.set(tx, 0, tz); town.rotation.y = y; world.add(town); const lit = (x, y2, z) => { const [a, c] = F3.fromTown(x, z); return [a, y2, c]; }, s = sky2.b.solid(), l = sky2.b.lamp(); if (s) town.add(S.mesh(s, S.solid)); if (l) town.add(S.mesh(l, S.lamp)); all.shines.push(...sky2.shines.map(([a, b, c, q, v, off]) => [...lit(a, b, c), q, v, off]));
        const g = new T.Group(), [lx, lz] = F3.fromTown(LIGHT.x, LIGHT.z); g.position.set(lx, 0, lz); world.add(g); const lb = bag(), own = bag(); tower(lb, [{ yaw: 0, tint: "#F2B33D", lit: 1 }], { u0: 0, u1: 0.001, v0: 0, v1: 0.001 }, own); for (const b of [lb, own]) { const s3 = b.solid(); if (s3) g.add(S.mesh(s3, S.solid)); const l3 = b.lamp(); if (l3) g.add(S.mesh(l3, S.lamp)); } all.shines.push([lx, 679, lz, 520, mul(WARM, 0.5), 0]);
    }

    /* ---------- what grows (js/outsidePlants.js) ---------- */
    const KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, spots = all.plants.map(([kd, x, z, h, y = 0, lean]) => ({ kind: KIND[kd] || kd, x, y: y || floorAt(x, z), z, h: h * ({ palm: 1.25, tree: 1.2, pine: 1.15 }[kd] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: false }));
    const lawn = { soil: [0.075, 0.12, 0.03], boxes: [[-1700, -1300, 1700, 1300]], floor: floorAt, thick(x, z) { const d = D(x, z), k = 1 - smooth((d + 142) / 44); return k <= 0 || P.onPave(x, z, 14) || covers(x, z, 8) || P.onPier(x, z, 14) ? 0 : k; } };
    const plants = await createPlants(T, { spots, lawn, air: A, look: { AIR, SUNNY }, quality: o.plants || "high", calm: true, art: "/art/hall/" }); world.add(plants.group);

    /* ---------- students (js/crowd3d.js), made-up first names ---------- */
    const crowd = makeCrowd(T), sun = new T.DirectionalLight(dusk ? "#FF9E78" : "#FFD2A0", dusk ? 1.5 : 2.6), fill = new T.HemisphereLight(dusk ? "#8FA0E8" : "#B9CBF2", dusk ? "#B07A55" : "#8A6A5C", dusk ? 1.7 : 1.5); sun.position.set(A.sunD.value.x * 800, A.sunD.value.y * 800, A.sunD.value.z * 800); scene.add(sun, fill); scene.environment = S0.scene.environment; scene.environmentIntensity = 0.45;
    const L = { kit: kit(), Buddy, G, lookOf, look(seed, over = {}) { const q = Buddy.parse(Buddy.seedLook(seed)); return Buddy.stringify(Object.assign(q, over)); }, pose: (d = {}) => Object.assign(Buddy.poseAt("", 0, 1.2), d), at: (move, t = 0.5) => Buddy.poseAt(move, t, 1.2),
        kid(look, pose, x, z, yaw, y = 0) { const b = crowd.body(Buddy.validLook(look || "") ? look : lookOf(look), 0.4); b.set(pose || L.pose(), 1.2); b.mesh.position.set(x, y + 1, z); b.mesh.rotation.set(0, yaw, 0); world.add(b.mesh); return b; } };
    for (const q of each) if (q.life) q.life(L); if (!o.empty && !o.only) (await import("./life.js").catch(() => ({ life() {} }))).life(L); draw(L.kit, matS, false); world.updateMatrixWorld(true);

    /* ---------- soft lights in the air, light lying on the ground at dusk, the few real ones nearest the eye ---------- */
    const shine = halos(all.shines.length + 4); scene.add(shine.x); const glow = ([x, y, z]) => { all.shines.forEach(([a, b, c, s, v, off = 0], i) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), q = Math.min(off, d * 0.5) / d, u = dusk ? mul(v, 1.7) : v; shine.put(i, a + (x - a) * q, b + (y - b) * q, c + (z - c) * q, s * (0.35 + 0.65 * k) * (dusk ? 1.25 : 1), k < 1 ? mul(u, k) : u); }); shine.done(); };
    const poolX = dusk && (() => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;varying float k;void main(){p=uv*2.-1.;k=instanceMatrix[1][1];gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying float k;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.62,.3)*.3*k*pow(1.-r,1.8),1.);}" }), x = new T.InstancedMesh(geo(T, G.surf(1, 1, (u, v) => [u - 0.5, 0, 0.5 - v], [1, 1, 1], { round: false, flip: false })), m, all.lights.length), q = new T.Matrix4(); all.lights.forEach(([a, b, c, s], i) => { const r = 330 * Math.sqrt(s); void b; q.set(r, 0, 0, a, 0, s, 0, 2.6, 0, 0, r, c, 0, 0, 0, 1); x.setMatrixAt(i, q); }); x.frustumCulled = false; x.renderOrder = 5; scene.add(x); return x; })();
    const near = (x, z) => { const l = all.lights.map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3] * (dusk ? 1.5 : 0.7); } else A.lampK.value[i] = 0; } };
    await A.bake(ren, scene, world, [sky.x, sea.x, shine.x, ...(poolX ? [poolX] : [])], rest);

    /* ---------- the pictures ---------- */
    const VIEWS = Object.assign({
        aerial: { p: [700, 1500, 2750], t: [60, -80, 330], fov: 43, haze: 16000 }, top: { p: [0, 5200, 900], t: [0, 0, 20], fov: 40, haze: 26000 },
        arrive: { p: [-250, 190, 2230], t: [60, 215, 900], fov: 50 }, midway: { p: [30, 128, 900], t: [0, 190, -300], fov: 66 }, back: { p: [0, 520, -1500], t: [0, 60, 200], fov: 60 },
    }, ...each.map((q) => q.VIEWS || {}));
    function view(name, more = {}) {
        const v = Object.assign({}, typeof name === "string" ? VIEWS[name] : name, more); if (!v.p) throw new Error("no view called " + name + ": " + Object.keys(VIEWS)); A.haze.value = v.haze || 8200; cam.fov = v.fov || 56; cam.position.set(...v.p); cam.up.set(...(v.up || [0, 1, 0])); cam.lookAt(...v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const dx = v.t[0] - v.p[0], dz = v.t[2] - v.p[2], dl = Math.hypot(dx, dz) || 1, ahead = Math.min(dl * 0.5, 260); near(v.p[0] + (dx / dl) * ahead, v.p[2] + (dz / dl) * ahead); glow(v.p); plants.update(1.2, { x: v.p[0], z: v.p[2], yaw: Math.atan2(dx, dz) }); sea.tick(0, 7.3, { x: v.p[0], y: v.p[1], z: v.p[2] }, { here: true }); S.flag.uniforms.wt.value = 1.7;
        ren.render(scene, cam); const i = ren.info; return { calls: i.render.calls, tris: i.render.triangles };
    }
    const project = (at) => { const q = new T.Vector3(...at).project(cam); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H, q.z]; };
    return { view, VIEWS, project, cam, ren, scene };
}
void into; void NAVY; void BRASS; void CREAM; void IRON; void WHITE; void ell; void join; void guess;

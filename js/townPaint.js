/* ==========================================
   Anchor Board — the painting place in Anchor Harbor (Dec 27 2026, QUEUE 411). Eddie: "somewhere on the main island area where there is a painting station looking out to a pretty view
   where students can draw". At the west end of the seaside walk a small raised deck of cedar boards stands out over the beach on pilings, with a white rail round it and a light pergola hung
   with string lights. On it: an easel with a canvas, a sunset over the harbor half painted on it; a stool; a little table with jars of brushes, a palette and a finished small painting; boxes of
   flowers either side of the steps; and over the steps a hanging sign, "Art Studio". Walk up to the easel (the stop "paint", js/townMap.js TOWN) and the view goes into its canvas, where the
   Art Studio opens. Where it stands: js/townMap.js DECK and EASEL. Everything here is on the town's map; js/town3d.js puts it in the town.

   art(names) -> uv          paints the canvas, the little painting and the sign on a js/hallKit.js sheet of its own (512: the town's is full)
   makePaint(T, { S, rank, uv, paint (the material of that sheet, painted) }) -> {
     group          its shapes: near, all of it (three draws: wood and paint, the bulbs, the pictures); farther off a plain one of a few hundred triangles; farther still nothing at all
     plants, solid, shines, lights, flags   as a js/townKit.js kit has them
     foam           the pilings, where they stand in the water (js/seaWater.js shapes)
     tick(x, z)     the camera is there: which of them is drawn               tier(k)   draw for another level       end() }
   Nothing in here saves or fetches a thing.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, bag } from "./coastSkin.js?v=10";
import { kit, pic, signArt, piling, bulbs, worn, dice, WHITE, NAVY, BRASS, WARM, CREAM, CEDAR } from "./townKit.js?v=9";
import { DECK, STEPS, EASEL } from "./townMap.js?v=18";
const { rgb, light, mul, turned, WORLD, TAU, mixN } = G;
/** How far off all of it is drawn, and the plain one: High, Medium, Low. */
const NEAR = [950, 800, 650], FAR = [2600, 2100, 1600];
const WOOD = rgb("#B07A4E"), DARK = rgb("#6E4A2E"), GLASS = rgb("#CFE3F2"), PAINTS = ["#E2584C", "#F2B33D", "#3DB277", "#5FA4DC", "#8F74E0", "#FF7FA8", "#FFFFFF", "#16306E"].map(rgb);

/* ---------- the pictures ---------- */
/** The canvas on the easel: the harbor at sunset from right here, the lighthouse on the left and the sun low on the right, as far as the painter has got. The rest is still pencil on bare canvas. */
function sunset(g, w, h) {
    const H = h * 0.57, sx = w * 0.7, sy = H - h * 0.09, edge = w * 0.78, LX = w * 0.27, rnd = dice(5);
    g.fillStyle = "#F3EDDD"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,52,44,.5)"; g.lineWidth = 1.4; g.lineCap = "round";   // the pencil drawing, which the paint covers as it goes
    g.beginPath(); g.moveTo(0, H); g.lineTo(w, H); g.stroke(); g.beginPath(); g.arc(sx, sy, h * 0.07, 0, TAU); g.stroke(); for (const [a, b, r] of [[0.86, 0.2, 0.09], [0.94, 0.26, 0.07], [0.82, 0.36, 0.06]]) { g.beginPath(); g.ellipse(w * a, h * b, w * r, h * r * 0.5, 0, Math.PI, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(w * 0.84, H); g.quadraticCurveTo(w * 0.9, H - h * 0.05, w * 0.97, H); g.stroke(); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(sx - 30 + i * 4, H + 12 + i * 14); g.lineTo(sx + 30 - i * 4, H + 12 + i * 14); g.stroke(); }
    g.save(); g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= h; y += 6) g.lineTo(edge + 14 * Math.sin(y * 0.08) + 8 * Math.sin(y * 0.29 + 1), y); g.lineTo(0, h); g.closePath(); g.clip();
    let q = g.createLinearGradient(0, 0, 0, H); [[0, "#2B4A96"], [0.4, "#7E68B6"], [0.7, "#EE8C86"], [0.9, "#FFB870"], [1, "#FFD68A"]].forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, w, H + 1);
    q = g.createRadialGradient(sx, sy, 2, sx, sy, h * 0.5); q.addColorStop(0, "rgba(255,236,170,.95)"); q.addColorStop(0.25, "rgba(255,190,120,.45)"); q.addColorStop(1, "rgba(255,160,120,0)"); g.fillStyle = q; g.fillRect(0, 0, w, H);
    for (const [a, b, r, c] of [[0.12, 0.16, 0.12, "#F2A6B4"], [0.3, 0.1, 0.09, "#E59BC0"], [0.5, 0.24, 0.1, "#F7B79A"], [0.66, 0.14, 0.08, "#F4A9A4"], [0.2, 0.34, 0.08, "#FFC79A"]]) { for (let i = 0; i < 9; i++) { g.fillStyle = c; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(w * (a + (i - 4) * r * 0.22), h * b + Math.sin(i * 1.7) * 4, w * r * 0.32, h * r * 0.26, 0, 0, TAU); g.fill(); } g.globalAlpha = 0.55; g.fillStyle = "#FFE6C2"; g.beginPath(); g.ellipse(w * a, h * b + h * r * 0.2, w * r * 0.9, h * r * 0.12, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = "#FFF4CF"; g.beginPath(); g.arc(sx, sy, h * 0.07, 0, TAU); g.fill();
    q = g.createLinearGradient(0, H, 0, h); [[0, "#E0977A"], [0.18, "#6C78A8"], [0.6, "#2E5487"], [1, "#183767"]].forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, H, w, h - H);
    for (let i = 0; i < 26; i++) { const y = H + 3 + Math.pow(i / 26, 1.5) * (h - H), k = 0.25 + (i / 26) * 1.2; g.fillStyle = i % 2 ? "rgba(255,230,160,.85)" : "rgba(255,190,110,.7)"; g.fillRect(sx - (10 + 26 * k) * (0.6 + 0.4 * rnd()), y, (20 + 52 * k) * (0.6 + 0.4 * rnd()), 2 + k * 2); }
    for (const [a, r, t] of [[0.06, 0.07, 3], [0.46, 0.05, 2], [0.58, 0.035, 1]]) { g.fillStyle = "#3D3A5E"; g.beginPath(); g.ellipse(w * a, H, w * r, h * 0.025, 0, Math.PI, TAU); g.fill(); for (let i = 0; i < t; i++) { const x = w * (a - r * 0.4 + i * r * 0.35); g.beginPath(); g.moveTo(x - 4, H - h * 0.015); g.lineTo(x, H - h * 0.06); g.lineTo(x + 4, H - h * 0.015); g.fill(); } }
    { const top = H - h * 0.3, r = (y) => mixN(9, 6, (H - y) / (H - top)), band = (y0, y1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(LX - r(y0), y0); g.lineTo(LX + r(y0), y0); g.lineTo(LX + r(y1), y1); g.lineTo(LX - r(y1), y1); g.fill(); };   // the lighthouse, and its light
        g.fillStyle = "#6E6A78"; g.beginPath(); g.ellipse(LX, H, 22, 4, 0, Math.PI, TAU); g.fill(); const s = (H - top) / 5; for (let i = 0; i < 5; i++) band(H - i * s, H - (i + 1) * s, i % 2 ? "#1C3A78" : "#F6EFE4"); g.fillStyle = "#1C3A78"; g.fillRect(LX - 9, top - 3, 18, 3); g.fillStyle = "#FFD36B"; g.fillRect(LX - 5, top - 12, 10, 9); g.fillStyle = "#1C3A78"; g.beginPath(); g.moveTo(LX - 7, top - 12); g.lineTo(LX, top - 20); g.lineTo(LX + 7, top - 12); g.fill();
        q = g.createRadialGradient(LX, top - 8, 1, LX, top - 8, 26); q.addColorStop(0, "rgba(255,230,150,.8)"); q.addColorStop(1, "rgba(255,230,150,0)"); g.fillStyle = q; g.fillRect(LX - 30, top - 36, 60, 56); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(246,239,228,.55)" : "rgba(28,58,120,.5)"; g.fillRect(LX - 7 + Math.sin(i * 2.1) * 3, H + 4 + i * 5, 14 - i, 2.4); } }
    g.lineCap = "round"; for (let i = 0; i < 260; i++) { const x = rnd() * edge, y = rnd() * h, d = (rnd() - 0.5) * 0.5, l = 6 + rnd() * 16; g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,.08)" : "rgba(20,20,60,.07)"; g.lineWidth = 2 + rnd() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * d); g.stroke(); }   // brush marks, so it reads as paint
    g.restore();
    for (const [y, c] of [[h * 0.3, "#EE8C86"], [h * 0.44, "#FFB870"], [H + h * 0.12, "#5C6FA6"]]) { g.strokeStyle = c; g.globalAlpha = 0.9; g.lineWidth = 7; g.beginPath(); g.moveTo(edge - 8, y); g.quadraticCurveTo(edge + 14, y - 3, edge + 30, y + 2); g.stroke(); } g.globalAlpha = 1;   // the last strokes, still wet
}
/** The finished little painting by the table: a sailboat on a bright day. */
function sail(g, w, h) {
    let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#7FC4FF"); q.addColorStop(0.6, "#CFE9FF"); q.addColorStop(0.61, "#2E8FC4"); q.addColorStop(1, "#1B5E8E"); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = "#FFF6D8"; g.beginPath(); g.arc(w * 0.8, h * 0.2, h * 0.1, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; for (const [a, b] of [[0.25, 0.2], [0.34, 0.17], [0.42, 0.22]]) { g.beginPath(); g.arc(w * a, h * b, h * 0.08, 0, TAU); g.fill(); }
    g.fillStyle = "#F4F1EA"; g.beginPath(); g.moveTo(w * 0.47, h * 0.62); g.lineTo(w * 0.47, h * 0.2); g.lineTo(w * 0.66, h * 0.6); g.fill(); g.fillStyle = "#E2584C"; g.beginPath(); g.moveTo(w * 0.45, h * 0.6); g.lineTo(w * 0.45, h * 0.3); g.lineTo(w * 0.33, h * 0.6); g.fill(); g.fillStyle = "#1E3E7E"; g.beginPath(); g.moveTo(w * 0.3, h * 0.64); g.lineTo(w * 0.7, h * 0.64); g.lineTo(w * 0.63, h * 0.72); g.lineTo(w * 0.36, h * 0.72); g.fill();
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w * (0.1 + i * 0.15), h * (0.78 + (i % 2) * 0.08)); g.lineTo(w * (0.18 + i * 0.15), h * (0.78 + (i % 2) * 0.08)); g.stroke(); }
}
export function art(names) {
    return {
        "p-canvas": names.put(336, 248, sunset), "p-small": names.put(150, 112, sail),
        "p-sign": signArt(names, 360, 92, "Art Studio", { bg: ["#1E3E7E", "#081B45"], glow: "#FF7FA8", ink: "#FFF3D6", edge: "#F2B33D", size: 0.6 }),
    };
}

/* ---------- the shapes ---------- */
export function makePaint(T, { S, rank = 0, uv, paint }) {
    const k = Object.assign(kit(), { plants: [] }), b = k.b, rnd = dice(411), { x0, x1, z0, z1, y } = DECK, cx = (x0 + x1) / 2, W = x1 - x0, foamBag = bag();
    const F = turned(WORLD, [0, EASEL.yaw, 0]), at = (a, v, d) => G.at([EASEL.x, 0, EASEL.z], F, a, v, d), box = (f, a0, v0, d0, a1, v1, d1, c, e = 0.6) => f.beam([(a0 + a1) / 2, (v0 + v1) / 2, (d0 + d1) / 2], WORLD, [(a1 - a0) / 2, (v1 - v0) / 2, (d1 - d0) / 2], c, e);

    /* the deck: boards across, a fascia round them, joists and beams under, pilings down into the sand and the water */
    const wd = flat(); for (let z = z0, i = 0; z < z1 - 1; z += 11.6, i++) wd.beam([cx, y - 0.7, Math.min(z + 5.8, z1 - 5.8)], WORLD, [W / 2 - 0.6, 0.7, 5.5], worn(rnd), 0.5, { low: false });
    for (const [a0, a1, d0, d1] of [[x0 - 1.4, x0 + 0.6, z0, z1], [x1 - 0.6, x1 + 1.4, z0, z1], [x0 - 1.4, x1 + 1.4, z1 - 0.6, z1 + 1.4], [x0, x1, z0 - 1.6, z0 + 0.4]]) box(wd, a0, y - 7, d0, a1, y + 0.4, d1, mul(CEDAR, 0.8), 0.4);
    for (const x of [x0 + 8, x1 - 8]) box(wd, x - 3, y - 12, z0 + 6, x + 3, y - 2, z1 - 3, mul(DARK, 0.9), 0.5); for (const z of [870, 922, z1 - 8]) box(wd, x0 + 2, y - 15, z - 3.5, x1 - 2, y - 9, z + 3.5, mul(DARK, 0.85), 0.5);
    for (const z of [870, 922, z1 - 8]) for (const x of z > 900 ? [x0 + 8, cx, x1 - 8] : [x0 + 8, x1 - 8]) { const p = kit(); piling(p, x, z, y - 9, 5.4, z > 950 && x !== cx); b.by.solid.push(...p.b.by.solid); foamBag.by.solid.push(...p.b.by.solid); }
    // the two steps up from the walk, cedar on stone
    const st = flat(); for (let i = 0; i < 2; i++) { const d0 = z0 - STEPS + (i * STEPS) / 2, d1 = z0, top = (y * (i + 1)) / 3; box(st, x0 + 34, 0, d0, x1 - 34, top - 1.4, d1, mul(rgb("#A9A294"), 0.86 + 0.06 * i), 0.6); for (let j = 0; j < 2; j++) st.beam([cx, top - 0.7, d0 + 3 + j * 6], WORLD, [W / 2 - 34.6, 0.7, 2.9], worn(rnd), 0.4, { low: false }); }
    b.put("wood", wd, st);

    /* the rail: white posts, two rails and a cedar cap to lean on, along both sides and the far end */
    const rl = flat(), cap = flat(), side = (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 30)), ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, along = Math.abs(ux) > 0.5, half = (q, t) => (along ? [L / 2 + q, t, 1.4] : [1.4, t, L / 2 + q]), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        for (let i = 0; i <= n; i++) rl.beam([mixN(a[0], c[0], i / n), y + 21, mixN(a[1], c[1], i / n)], WORLD, [1.9, 21, 1.9], WHITE, 0.5, { low: false });
        for (const v of [y + 12, y + 27]) rl.beam([m[0], v, m[1]], WORLD, half(0, 1.3), WHITE, 0.3); cap.beam([m[0], y + 43.4, m[1]], WORLD, along ? [L / 2 + 3, 1.4, 3.6] : [3.6, 1.4, L / 2 + 3], light(CEDAR, 0.08), 0.7); };
    side([x0 + 2.5, 830], [x0 + 2.5, z1 - 2.5]); side([x1 - 2.5, 830], [x1 - 2.5, z1 - 2.5]); side([x0 + 2.5, z1 - 2.5], [x1 - 2.5, z1 - 2.5]); b.put("paint", rl).put("wood", cap);

    /* flower boxes either side of the steps */
    const pb = flat(); for (const s of [-1, 1]) { const a = s < 0 ? x0 + 2 : x1 - 32, c = a + 30; box(pb, a, y, z0 + 1, c, y + 24, z0 + 29, mul(CEDAR, 0.9), 0.8); box(pb, a - 1, y + 22.5, z0, c + 1, y + 25, z0 + 30, light(CEDAR, 0.1), 0.6); pb.quad([a + 2, y + 21, z0 + 3], [c - 2, y + 21, z0 + 3], [c - 2, y + 21, z0 + 27], [a + 2, y + 21, z0 + 27], rgb("#4A3A28"), { out: [0, 1, 0] }); const mx = (a + c) / 2; k.plants.push(["bush", mx, z0 + 15, 20, y + 21], ["flowers", mx - 8, z0 + 7, 16, y + 21], ["flowers", mx + 8, z0 + 22, 15, y + 21], ["flowers", mx + 8, z0 + 7, 14, y + 21]); k.solid.push([mx, z0 + 15, 19]); }
    b.put("wood", pb);

    /* the pergola: four white posts, two beams along, rafters across, and string lights hung under them */
    const pg = flat(), top = y + 198, posts = [[x0 + 10, 838], [x1 - 10, 838], [x0 + 10, z1 - 10], [x1 - 10, z1 - 10]];
    for (const [x, z] of posts) { pg.beam([x, y + 3, z], WORLD, [6, 3, 6], mul(CEDAR, 0.85), 1); pg.beam([x, (y + top) / 2 + 3, z], WORLD, [3.6, (top - y) / 2 - 3, 3.6], WHITE, 0.8, { low: false }); k.solid.push([x, z, 7]); }
    const tm = flat(); for (const x of [x0 + 10, x1 - 10]) tm.beam([x, top + 6, (838 + z1 - 10) / 2], WORLD, [3, 6, (z1 - 838) / 2 + 12], mul(CEDAR, 0.95), 0.7); for (let i = 0; i < 7; i++) tm.beam([cx, top + 14.4, mixN(828, z1 + 2, i / 6)], WORLD, [W / 2 + 4, 2.6, 1.8], light(CEDAR, 0.06), 0.5);
    b.put("paint", pg).put("wood", tm); for (const z of [862, 902, 942]) bulbs(b, [x0 + 12, top - 1, z], [x1 - 12, top - 1, z], 16, 22); for (const s of [-1, 1]) bulbs(b, [s < 0 ? x0 + 12 : x1 - 12, top - 1, 846], [s < 0 ? x0 + 12 : x1 - 12, top - 1, z1 - 14], 14, 24);
    k.shines.push([cx, top - 16, 902, 150, mul(WARM, 0.1), 20]); k.lights.push([cx, top - 30, 902, 0.45]);
    // the sign, hung from the first rafter over the steps, its name toward the walk
    { const sg = flat(), w = 47, h = 12, sy = top - 40, z = 826; box(sg, cx - w - 2, sy - h - 2, z - 1.6, cx + w + 2, sy + h + 2, z + 1.6, mul(NAVY, 0.7), 0.6); b.put("paint", sg); for (const s of [-1, 1]) b.put("metal", tube([[cx + s * (w - 6), sy + h + 2, z], [cx + s * (w - 6), top + 12, 828]], 0.5, BRASS, { nu: 4, nv: 1 })); pic(k.faces, uv["p-sign"], [cx + w, sy - h, z - 1.8], [cx - w, sy - h, z - 1.8], [cx - w, sy + h, z - 1.8], [cx + w, sy + h, z - 1.8], [0, 0, -1]); }

    /* the easel, on its own map (js/townMap.js EASEL): its canvas 84 by 62, its middle at y 92 and 2 in front of the stop, which is where js/hall3d.js dives into it */
    const ez = flat(), leg = (p, q, r = 1.7) => b.put("wood", tube([p, q], [r, r * 0.8], WOOD, { nu: 6, nv: 1 }));
    for (const s of [1, -1]) leg(at(s * 31, y, 4), at(s * 7, 134, -6)); leg(at(0, y, -34), at(0, 131, -8)); leg(at(-26, 40, 0.6), at(26, 40, 0.6), 1.3);
    ez.beam(at(0, 92, 0.2), F, [42.4, 31.4, 1.6], mul(CREAM, 0.82), 0.3); ez.beam(at(0, 58.8, 3), F, [45, 1.8, 5.2], WOOD, 0.5); ez.beam(at(0, 62, 7.6), F, [45, 2.2, 0.8], WOOD, 0.3); ez.beam(at(0, 126, 0.8), F, [5, 3, 3.2], DARK, 0.5); b.put("wood", ez);
    pic(k.faces, uv["p-canvas"], at(-42, 61, 2), at(42, 61, 2), at(42, 123, 2), at(-42, 123, 2), F[2]);
    for (const [a, c] of [[-24, 3], [-12, 5]]) { b.put("wood", tube([at(a, 61.6, 4.2), at(a + 15, 61.6, 4.6)], [0.75, 0.45], i0(c) ? DARK : WOOD, { nu: 5, nv: 1 })); b.put("metal", tube([at(a - 2, 61.6, 4.2), at(a, 61.6, 4.2)], 0.9, rgb("#C8CCD4"), { nu: 6, nv: 1 })); b.put("cloth", ell(at(a - 3.6, 61.6, 4.2), [2.4, 1, 1], PAINTS[c], { nu: 7, nv: 4 })); }
    k.solid.push([...xz(at(0, 0, -12)), 26]);

    /* the stool beside it, for anyone who would rather sit */
    { const [sx, sz] = xz(at(46, 0, 34)); b.put("wood", lathe([sx, y + 42, sz], [[11.5, 0], [12, 2.4], [11.4, 4.4], [0, 4.6]], light(CEDAR, 0.1), { nu: 16 })); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 + 0.4; b.put("wood", tube([[sx + 10 * Math.sin(a), y, sz + 10 * Math.cos(a)], [sx + 6 * Math.sin(a), y + 42, sz + 6 * Math.cos(a)]], 1.3, WOOD, { nu: 5, nv: 1 })); } b.put("metal", ring([sx, y + 16, sz], WORLD, 8.6, 0.6, BRASS, { nu: 4, nv: 14 })); k.solid.push([sx, sz, 12]); }

    /* the little table on the left: jars of brushes, a palette, tubes of paint, and a finished painting leaning on its foot */
    { const [tx, tz] = xz(at(-64, 0, 6)), ty = y + 40; b.put("wood", lathe([tx, y, tz], [[11, 0], [11, 1.4], [3, 3], [2.4, 24], [3, ty - y - 3], [15.6, ty - y - 3], [16, ty - y - 1.6], [16, ty - y - 0.4], [15.4, ty - y], [0, ty - y]], (u, v, p) => (p[1] > ty - 4 ? WOOD : DARK), { nu: 16 })); k.solid.push([tx, tz, 18]);
        const T2 = (a, c) => [tx + a * F[0][0] + c * F[2][0], tz + a * F[0][2] + c * F[2][2]];
        [[-6, -3, 0], [5, -5, 1]].forEach(([a, c, n]) => { const [jx, jz] = T2(a, c); b.put("glass", lathe([jx, ty, jz], [[3.6, 0], [3.9, 10], [3.6, 10.4]], GLASS, { nu: 12 })); b.put("paint", lathe([jx, ty, jz], [[3.3, 0.3], [3.4, 3.6], [0, 3.6]], mul(rgb("#7FB3D6"), 0.9), { nu: 10 }));
            for (let i = 0; i < 4; i++) { const r = (i - 1.5) * 9 + n * 5, tilt = turned(WORLD, [r * 0.6, i * 40 + n * 20, r]), q = (v) => G.at([jx, ty + 1, jz], tilt, 0, v, 0); b.put("wood", tube([q(0), q(17 + (i % 2) * 3)], [0.7, 0.5], i % 2 ? WOOD : mul(NAVY, 1.4), { nu: 5, nv: 1 })); b.put("metal", tube([q(17 + (i % 2) * 3), q(19.6 + (i % 2) * 3)], 0.8, rgb("#C8CCD4"), { nu: 5, nv: 1 })); b.put("cloth", ell(q(21.4 + (i % 2) * 3), [1, 2.2, 1], PAINTS[(i + n * 4) % 8], { nu: 6, nv: 4, F: tilt })); } });
        { const [px, pz] = T2(2, 7), P = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, r = 1 + 0.08 * Math.cos(a * 2) - 0.28 * Math.exp(-Math.pow((((a - 1.2 + Math.PI) % TAU) - Math.PI) / 0.32, 2)); return [11 * r * Math.sin(a), 8 * r * Math.cos(a)]; }), L = turned(WORLD, [90, EASEL.yaw + 20, 0]); b.put("wood", G.plate([px, ty + 0.8, pz], L, P, 1, rgb("#C98B54"), { bevel: 0.1 }));
            [[-6, 2], [-3, 5], [1, 6], [5, 4], [7, 0], [5, -4]].forEach(([a, c], i) => b.put("cloth", ell(G.at([px, ty + 1.6, pz], L, a, c, 0), [1.8, 1.8, 0.8], PAINTS[i], { nu: 7, nv: 4, F: L }))); }
        for (let i = 0; i < 3; i++) { const [qx, qz] = T2(-9 + i * 4, 9 + (i % 2) * 2); b.put("cloth", ell([qx, ty + 1, qz], [1.4, 1, 4.4], PAINTS[(i * 3 + 1) % 8], { nu: 7, nv: 4, F: turned(WORLD, [0, EASEL.yaw + 30 - i * 25, 0]) })); }
        { const L = turned(WORLD, [-14, EASEL.yaw - 10, 0]), [lx, lz] = T2(-6, 18), o = [lx, y, lz], p = (a, v) => G.at(o, L, a, v, 1.4), fr = flat(); fr.beam(G.at(o, L, 0, 12.5, 0), L, [17.4, 12.9, 1], light(rgb("#D9B26A"), 0.1), 0.5); b.put("wood", fr); pic(k.faces, uv["p-small"], p(-15.5, 1.5), p(15.5, 1.5), p(15.5, 23.5), p(-15.5, 23.5), L[2]); } }

    /* a plain one, for seeing it from across the square: the deck, its posts and beams, the rail as panels, the easel */
    const far = bag(), pf = flat(); box(pf, x0, y - 7, z0, x1, y, z1, mul(CEDAR, 0.78), 0); box(pf, x0 + 34, 0, z0 - STEPS, x1 - 34, y * 0.66, z0, mul(rgb("#A9A294"), 0.86), 0);
    for (const [x, z] of posts) box(pf, x - 3.6, y, z - 3.6, x + 3.6, top, z + 3.6, WHITE, 0); for (const x of [x0 + 10, x1 - 10]) box(pf, x - 3, top, 826, x + 3, top + 17, z1 + 2, mul(CEDAR, 0.95), 0); for (const z of [828, 902, z1]) box(pf, x0 - 4, top + 12, z - 1.8, x1 + 4, top + 17, z + 1.8, mul(CEDAR, 1.05), 0);
    for (const [a0, a1, d0, d1] of [[x0 + 1, x0 + 4, 830, z1 - 1], [x1 - 4, x1 - 1, 830, z1 - 1], [x0 + 1, x1 - 1, z1 - 4, z1 - 1]]) { for (const [v0, v1] of [[y + 41, y + 45], [y + 25, y + 28]]) box(pf, a0, v0, d0, a1, v1, d1, WHITE, 0); for (const [a, d] of [[a0, d0], [a1, d1]]) box(pf, a - 1.6, y, d - 1.6, a + 1.6, y + 42, d + 1.6, WHITE, 0); } for (const x of [x0 + 8, cx, x1 - 8]) box(pf, x - 4, -90, z1 - 12, x + 4, y - 7, z1 - 4, mul(rgb("#5B4A3A"), 0.8), 0);
    pf.beam(at(0, 92, 0.2), F, [42.4, 31.4, 1.6], CREAM, 0); for (const s of [1, -1]) pf.beam(G.lerp(at(s * 31, y, 4), at(s * 7, 134, -6), 0.5), turned(F, [0, 0, s * 11]), [1.6, 60, 1.6], WOOD, 0); far.put("wood", pf);

    /* into the town: all of it near (and for the shadows, which are made with it showing), the plain one farther off */
    const all = [], add = (g, m) => { const x = S.mesh(g, m); x.matrixAutoUpdate = false; x.updateMatrix(); x.name = "paint"; all.push(x); return x; }, group = new T.Group(); group.name = "paint";
    const body = add(b.solid(), S.solid), glow = b.by.lamp.length ? add(b.lamp(), S.lamp) : null, plain = add(far.solid(), S.solid), pics = add(G.merge(k.faces), paint); plain.visible = false; group.add(...all);
    let lvl = rank; const tick = (x, z) => { const d = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - STEPS - z, z - z1)), near = d < NEAR[lvl]; body.visible = near; if (glow) glow.visible = near; plain.visible = !near && d < FAR[lvl]; pics.visible = near || plain.visible; };
    return { group, plants: k.plants, solid: k.solid, shines: k.shines, lights: k.lights, flags: [], foam: foamBag.solid(), tick, tier(q) { lvl = q; }, info: () => ({ tris: all.map((m) => m.geometry.index.count / 3) }), end() { all.forEach((m) => m.geometry.dispose()); paint.dispose(); } };
}
const xz = (p) => [p[0], p[2]], i0 = (c) => c === 3;

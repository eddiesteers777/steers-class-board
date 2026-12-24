/* What stands still in the middle of the Wardrobe, and the pane of glass over the mirror (js/wardShow.js brings them to life).
   makeStage(T, x) -> { dish (the plate that turns, as shapes), letter(title) (their title in lights, on a sign that stands on the rim toward the doors; painted again when it changes) }. x: js/ward3d.js.
   makePane(T) -> { x (the mesh), set(c) (0 clear glass, 1 covered: a still, silvery picture in place of the live one), end() }. */
import * as G from "./shape3d.js?v=2";
import { geo, starPts } from "./kid3d.js?v=5";
import { bulb } from "./hallShapes.js?v=3";
import { neon } from "./hallSigns.js?v=10";
import { shade } from "./hallPlace.js?v=15";
import { W, GLASS } from "./hallStops.js?v=10";
const { D2R, TAU, WORLD, rgb, tint, mul, light, lathe, ring, tube, surf, frameOf, mixN, smooth } = G, ST = W.STAGE;
/** How far out the turning plate goes, and the step round the stage. LAMP: how high the ring of bulbs hangs, over everybody's head from every side. */
export const DISH = 29, STEP = 58; const LAMP = 197;

export async function makeStage(T, x) {
    const { C, put, ns } = x, brass = rgb("#E2B04C"), warm = light(C.am, 0.42), cream = rgb("#FFF1CF"), plum = tint(C.nv, rgb("#6A3F8C"), 0.4), O = [ST.x, 0, ST.z], K = { nu: 60 };
    const by = (...c) => (u, v) => c[Math.round(v * (c.length - 1))], lamp = (o, r, c, F) => lathe(o, [[r, 0], [r * 0.93, r * 0.45], [r * 0.62, r * 0.82], [0, r]], c, { nu: 9, F }), round = (a, r, y) => [O[0] + r * Math.sin(a), y, O[2] - r * Math.cos(a)];   // a: 0 is the side toward the doors
    /* a low step, a drum with a lit band round it, a brass edge */
    put("gloss", lathe(O, [[STEP, 0], [STEP, 2.6], [STEP, 2.6], [STEP - 1, 3.6], [STEP - 1, 3.6], [47.6, 3.8]], (u, v) => mul(tint(C.nv, C.bl, 0.42), 0.5 + 0.6 * v), K)); put("metal", ring([O[0], 3.1, O[2]], WORLD, STEP - 0.4, 0.6, brass, { nu: 4, nv: 48 }));
    put("gloss", lathe(O, [[49.6, 3.7], [49.8, 4.6], [49.8, 4.6], [47.5, 5], [47.5, 5], [47.3, 8.5], [47.5, 12], [49.8, 12.4]], by(mul(plum, 0.7), plum, plum, plum, plum, mul(C.nv, 0.5), mul(C.nv, 0.3), mul(C.nv, 0.5), mul(brass, 0.5)), K));
    put("metal", lathe(O, [[49.8, 12.4], [50.2, 13], [50, 13.9], [50, 13.9], [48.6, 14.3], [46.8, 14.3]], (u, v) => mul(brass, 0.75 + 0.4 * v), K)); put("glow", ring([O[0], 12.2, O[2]], WORLD, 49.6, 0.55, C.am, { nu: 4, nv: 48 }));
    const deck = tint(plum, C.bl, 0.35), gilt = mul(brass, 0.8); put("gloss", lathe(O, [[46.8, 14.25], [43.8, 14.25], [43.8, 14.25], [43, 14.25], [43, 14.25], [DISH + 1.5, 14.25], [DISH + 1.5, 14.25], [DISH + 0.4, 14.25]], by(mul(deck, 0.75), mul(deck, 0.95), gilt, gilt, mul(deck, 1.05), mul(deck, 0.6), gilt, gilt), K));
    for (let i = 0; i < 22; i++) { const a = (TAU * (i + 0.5)) / 22; put("glow", lamp(round(a, 47.3, 8.5), 1.8, i % 2 ? warm : cream, frameOf([Math.sin(a), 0, -Math.cos(a)], [0, 1, 0]))); } await x.rest();
    /* the ring of warm bulbs over it, on three cables */
    put("metal", lathe(O, [[39.2, LAMP - 2], [42.4, LAMP - 2], [42.4, LAMP - 2], [43, LAMP + 1.6], [42.4, LAMP + 3], [42.4, LAMP + 3], [38.6, LAMP + 3], [38.6, LAMP + 3], [39.2, LAMP - 2]], (u, v) => mul(brass, 0.7 + 0.5 * v), { nu: 40 })); put("glow", ring([O[0], LAMP - 2, O[2]], WORLD, 40.8, 1.1, cream, { nu: 5, nv: 40 }));
    for (let i = 0; i < 18; i++) { const a = (TAU * (i + 0.5)) / 18; put("glow", bulb(round(a, 42.6, LAMP + 0.6), 2.1, i % 2 ? warm : cream, frameOf([Math.sin(a), -0.35, -Math.cos(a)], [0, 1, 0]))); if (i % 3 === 0) x.halos.push([...round(a, 44, LAMP - 1), 34, mul(C.am, 0.3)]); if (i % 6 === 0) put("metal", tube([round(a, 40.8, LAMP + 3), round(a, 21, LAMP + 27), round(a, 3, W.TOP - 5)], 0.4, mul(brass, 0.7), { nu: 5, nv: 3, caps: false })); }
    put("metal", lathe(O, [[0, W.TOP - 7], [4.6, W.TOP - 6], [7.4, W.TOP - 2.4], [7.8, W.TOP]], mul(brass, 0.8), { nu: 24 })); x.lamps.push({ o: [O[0], LAMP - 3, O[2]], R: 40, c: warm, r: 70, k: 0.42 }); await x.rest();

    /* the plate that turns: a compass star, every point of it half light and half dark, so you can see it move */
    const P = [], N = [], c = [], I = [], pt = (a, r) => [r * Math.sin(a), 0.5, r * Math.cos(a)], tri = (a, b, d, q) => { const k = P.length / 3; for (const p of [a, b, d]) { P.push(...p); N.push(0, 1, 0); c.push(...q); } I.push(k, k + 1, k + 2); };
    for (const [long, turn, hi, lo] of [[18, TAU / 8, mul(C.lt, 0.62), mul(C.bl, 1.1)], [25.5, 0, light(C.am, 0.12), mul(C.am, 0.5)]]) for (let i = 0; i < 4; i++) { const a = turn + (i * TAU) / 4; tri([0, 0.5, 0], pt(a - TAU / 8, 6), pt(a, long), hi); tri([0, 0.5, 0], pt(a, long), pt(a + TAU / 8, 6), lo); }
    const plate = tint(plum, C.bl, 0.75), dish = [["gloss", lathe([0, 0, 0], [[DISH, -0.3], [DISH, 0.2], [DISH, 0.2], [DISH - 1.2, 0.35], [DISH - 1.2, 0.35], [16, 0.35], [0, 0.35]], by(gilt, gilt, gilt, brass, plate, mul(plate, 0.85), mul(plate, 1.1)), { nu: 48 })], ["gloss", { p: new Float32Array(P), n: new Float32Array(N), c: new Float32Array(c), t: new Float32Array((P.length / 3) * 2), i: new Uint32Array(I) }]];
    for (const [, g] of dish) { const w = G.place(g, [O[0], ST.y, O[2]]); w.c = g.c.slice(); g.c = shade(w, [], x.lamps).c; }

    /* their title in lights: a low curved sign that stands on the rim on the side toward the doors and leans back a little, so it reads from the doorway and beside the page's panel, and never hides their feet. A star and a row of small lights when they have none */
    const HA = 29 * D2R, up = (a, v, d = 0) => round(a, 49.4 - 2.6 * v + d, 14.4 + 11 * v), sheetOf = (d, col, flip) => surf(16, 1, (u, v) => up((0.5 - u) * 2 * HA, v, d), col, { round: false, flip });
    put("gloss", sheetOf(0, mul(C.nv, 0.34), false)); put("gloss", sheetOf(-0.9, mul(plum, 0.8), true)); for (const v of [0, 1]) put("metal", ring([O[0], up(0, v)[1], O[2]], WORLD, 48.95 - 2.6 * v, 0.6, brass, { nu: 6, nv: 18, from: 180 - 29.6, to: 180 + 29.6 })); for (const a of [HA, -HA]) put("metal", tube([up(a, 0, -0.45), up(a, 0.5, -0.45), up(a, 1, -0.45)], 0.6, brass, { nu: 6, nv: 3 }));
    const TW = 500, TH = 110, tone = "#FFC45A", dots = (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.shadowColor = tone; g.shadowBlur = 16; g.fillStyle = "#FFE3AC"; for (let i = -4; i <= 4; i++) { g.beginPath(); if (i) g.arc(w / 2 + i * 48, h / 2, 6.5, 0, TAU); else starPts(24, 0.45).forEach(([a, b]) => g.lineTo(w / 2 + a, h / 2 - b)); g.closePath(); g.fill(); } };
    let words = String((x.you && x.you.title) || "").trim(); const spot = words ? neon(ns, words, tone, TW, TH, 74) : ns.put(TW, TH, dots), half = (4.5 * TW) / TH / 48.4;
    const g = surf(22, 1, (u, v) => up((0.5 - u) * 2 * half, 0.09 + 0.82 * v, 0.25), [1, 1, 1], { round: false, flip: false }); for (let i = 0; i < g.t.length; i += 2) { g.t[i] = mixN(spot.u0, spot.u1, g.t[i]); g.t[i + 1] = mixN(spot.v0, spot.v1, g.t[i + 1]); } x.lit.push(g);
    return { dish, letter(v) { v = String(v || "").trim(); if (v === words) return; words = v; if (v) neon({ put: (w, h, draw) => ns.again(spot, draw) }, v, tone, TW, TH, 74); else ns.again(spot, dots); ns.work(); } };
}

export function makePane(T) {
    const { x: cx, z, w, y0, y1 } = GLASS, h = y1 - y0, P = [], I = [], B = 2.4, NU = 10, NV = 14, cool = rgb("#CFE4FF"), top = rgb("#3B3A6B"), low = rgb("#23264F"), pale = rgb("#8D9CD6"), base = [], full = [];
    /** Light across the glass on a slant: two soft bands. */
    const band = (u, v) => { const s = u * 0.62 + v * 1.05, f = (m, k) => Math.exp(-Math.pow((s - m) / k, 2)); return 0.8 * f(1.06, 0.1) + 0.45 * f(0.78, 0.045); };
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU, v = j / NV, k = band(u, v); P.push(cx - w + 2 * w * u, y0 + h * v, z - 0.5); base.push([...cool, 0.045 + 0.1 * k]); full.push([...tint(tint(low, top, smooth(v * 1.1)), pale, 0.3 * k), 1]); if (i < NU && j < NV) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; I.push(a, c, b, b, c, d); } }
    // the slim bevel: the top and one side catch the light
    const E = [[cx - w, y0], [cx + w, y0], [cx + w, y1], [cx - w, y1]], M = [[cx - w + B, y0 + B], [cx + w - B, y0 + B], [cx + w - B, y1 - B], [cx - w + B, y1 - B]]; [0.2, 0.5, 0.62, 0.32].forEach((k, i) => { const n = (i + 1) % 4, a = P.length / 3; for (const [q, t] of [[E[i], 0.9], [E[n], 0.9], [M[n], 0.35], [M[i], 0.35]]) { P.push(q[0], q[1], z - 0.7); const c = [...cool, k * t]; base.push(c); full.push(c); } I.push(a, a + 2, a + 1, a, a + 3, a + 2); });
    const g = new T.BufferGeometry(), col = new T.BufferAttribute(new Float32Array(base.flat()), 4); g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("color", col); g.setIndex(I);
    const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; let was = 0;
    return { x: mesh, set(c) { if (c === was) return; was = c; base.forEach((b, i) => { const f = full[i], a = b[3] + (f[3] - b[3]) * c, k = a ? (f[3] * c) / a : 0; col.setXYZW(i, b[0] + (f[0] - b[0]) * k, b[1] + (f[1] - b[1]) * k, b[2] + (f[2] - b[2]) * k, a); }); col.needsUpdate = true; }, end() { g.dispose(); m.dispose(); } };
}

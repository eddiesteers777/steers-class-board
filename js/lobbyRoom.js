/* ==========================================
   Anchor Board — the Student hub's main lobby (DESIGN DRAFT, Dec 23 2026; nothing loads this yet). The room students land in: the week's agenda
   straight ahead, a door on each side for what their teacher has open. Made from the Arcade hall's own parts: its floor (js/lobby3d.js), doors
   (js/hallDoors.js), shapes, sign sheet and lights, and the picture of the way to the lighthouse for its windows.
   The wall ahead bends round you, so the board and every door are in view from where you start.
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeMats, geo } from "./kid3d.js?v=5";
import { floor } from "./lobby3d.js?v=5";
import { flat, sheet, stand } from "./hallKit.js?v=5";
import { UP, OUT, sweep, slab, face, edge, along, bulb } from "./hallShapes.js?v=3";
import { makeDoors, porch } from "./hallDoors.js?v=4";
import { neonLogo, lights } from "./hallSigns.js?v=6";
import { grid, shade } from "./hallPlace.js?v=9";
import { makeThing } from "./pets3d.js?v=4";
import { paintAgenda, AW, AH } from "./lobbyBoard.js";
const { rgb, tint, light, dark, tube, lathe, place, mul, merge, D2R, TAU, smooth, clamp } = G;
/** The same shape, its colors turned down. */
const dimmed = (g, k) => { for (let i = 0; i < g.c.length; i++) g.c[i] *= k; return g; };
export const R = 520, HI = 384, SIDE = 470, BACK = 330, HOME = { x: 0, y: 104, z: 262 };
/** The bend in the wall: [what is there, degrees round from straight ahead, how wide]. */
export const WALL = [["arcade", -53.6, 176], ["work", -34.4, 176], ["board", 0, 482], ["mypath", 34.4, 176], ["ward", 53.6, 176]];
export const spot = (id) => { const [, a, w] = WALL.find((q) => q[0] === id), t = a * D2R; return { x: R * Math.sin(t), z: -R * Math.cos(t), yaw: -a, w }; };

export async function openLobby(canvas, o) {
    const S = makeStage(T, canvas), ren = S.renderer, scene = S.scene, cam = S.cam, C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") }, mats = makeMats(T); ren.info.autoReset = false;
    const by = {}, signs = [], glows = [], lamps = [], put = (k, g) => (by[k] = by[k] || []).push(g), sh = sheet(2048), ns = sheet(1024), E = lights(ns), logo = neonLogo(ns, 300), white = [1, 1, 1];
    const kit = (s) => stand({ x: s.x, z: s.z }, s.yaw, { put, signs, lit: glows }), navy = tint(C.nv, C.bl, 0.4), wallC = tint(C.nv, C.bl, 0.34), trim = tint(C.nv, C.bl, 0.66), warm = light(C.am, 0.42), cream = rgb("#FFF6DF"), steel = rgb("#9FB4CE");
    const wood = rgb("#5B3A26"), live = o.live || null, shut = o.shut || {};
    const FT = '"Bricolage Grotesque"', words = (t, w, h, s, c = "#FFF6DF", bg = "") => sh.put(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "alphabetic"; let q = s; do { g.font = "800 " + q + "px " + FT; q -= 2; } while (g.measureText(t).width > w - 40); g.fillText(t, w / 2, h / 2 + g.measureText("H").actualBoundingBoxAscent / 2); });

    /* ---------- the wall: panels below, glass above with the harbor in it ---------- */
    const SILL = 262, HEAD = 356;
    const wall = (s, w, { door = false, glass = true, n = Math.max(3, Math.round(w / 40)) } = {}) => {
        const K = kit(s), h = w / 2, bk = dark(C.nv, 0.45), q = (a, b, y0, y1, d, c, nu = Math.max(1, Math.round((b - a) / 26)), nv = Math.max(1, Math.round((y1 - y0) / 34))) => K.put("cloth", grid([a, y0, d], [b, y0, d], [a, y1, d], nu, nv, c, [0, 0, 1]));
        const box = (a, b, y0, y1, d, c) => { q(a, b, y0, y1, d, c); K.put("cloth", grid([a, y1, 0], [b, y1, 0], [a, y1, d], 4, 1, light(c, 0.08), [0, 1, 0])); K.put("cloth", grid([a, y0, 0], [b, y0, 0], [a, y0, d], 4, 1, dark(c, 0.6), [0, -1, 0])); };
        const plate = (a, b, y0, y1) => { const c = mul(wallC, 1.04); q(a, b, y0, y1, 0.6, dark(wallC, 0.55)); q(a + 2.4, b - 2.4, y0 + 2.4, y1 - 2.4, 3, c); };
        if (door) { for (const e of [[-h, -53], [53, h]]) q(...e, 0, SILL, 0, bk); q(-53, 53, 155, SILL, 0, bk); } else { const N = Math.max(1, Math.round(w / 96)); for (let i = 0; i < N; i++) { const a = -h + (w * i) / N, b = a + w / N; plate(a + 3, b - 3, 78, 232); q(a + 3, b - 3, 18, 70, 2, mul(wood, 0.8)); } q(-h, h, 0, SILL, 0, bk); box(-h, h, 70, 76, 6, mul(wood, 1.3)); }
        box(-h, h, 0, 14, 5, trim); box(-h, h, 240, SILL, 10, trim); K.put("glow", tube([[-h, 238.4, 6], [h, 238.4, 6]], 1.5, C.am, { nu: 6, nv: 1 })); lamps.push({ a: G.at(K.O, K.F, -h, 236, 10), b: G.at(K.O, K.F, h, 236, 10), c: C.am, r: 20, k: 0.5 });
        box(-h, h, HEAD, HI, 10, trim); if (!glass) q(-h, h, SILL, HEAD, 0, bk);
        else for (let i = 0; i <= n; i++) { const x = -h + (w * i) / n, t = i === 0 || i === n ? 5 : 1.6; box(Math.max(-h, x - t), Math.min(h, x + t), SILL, HEAD, 6, trim); }
        for (const e of [-1, 1]) { box(e < 0 ? -h : h - 8, e < 0 ? -h + 8 : h, 0, HI, 13, mul(trim, 0.9)); K.put("glow", tube([[e * (h - 4), 60, 13.4], [e * (h - 4), 224, 13.4]], 0.7, tint(C.bl, C.lt, 0.45), { nu: 5, nv: 1 })); }
        return K;
    };
    const doors = {}; for (const [id, a, w] of WALL) {
        const s = spot(id); if (id === "board") { wall(s, w, { n: 8 }); continue; } const K = wall(s, w, { door: true, n: 4 }), off = !!shut[id]; porch(K, C, [], id);
        const c = { arcade: C.am, work: rgb("#46D08A"), mypath: rgb("#3FD6C8"), ward: rgb("#A98BFF") }[id], k = off ? 0.12 : 1;
        lamps.push({ a: G.at(K.O, K.F, -60, 200, 26), b: G.at(K.O, K.F, 60, 200, 26), c, r: 34, k: 0.75 * k }, { a: G.at(K.O, K.F, -62, 20, 20), b: G.at(K.O, K.F, -62, 150, 20), c: C.am, r: 16, k: 0.6 * k }, { a: G.at(K.O, K.F, 62, 20, 20), b: G.at(K.O, K.F, 62, 150, 20), c: C.am, r: 16, k: 0.6 * k });
        const d = (doors[id] = makeDoors(T, { C, calm: true, id })), g = new T.Group(), g2 = new T.Group(); d.shut(off); d.want = 0; g2.rotation.y = Math.PI; g2.position.z = 476; g2.add(d.x); g.add(g2); g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw * D2R; scene.add(g); d.step(0.01); d.quick(); d.step(1);
        // a colored line on the floor to each open door
        if (!off) { const f = flat(), a0 = a * D2R, dir = [Math.sin(a0), -Math.cos(a0)], side = [dir[1], -dir[0]], P = (r, t) => [dir[0] * r + side[0] * t, 0.7, dir[1] * r + side[1] * t]; for (let i = 0; i < 9; i++) { const r = 214 + i * 30; f.quad(P(r, -2.6), P(r, 2.6), P(r + 21, 2.6), P(r + 21, -2.6), mul(c, 0.35 + 0.07 * i), { out: [0, 1, 0] }); } put("glow", f.done()); }
    }
    // the two side walls and the one behind
    const e = WALL[4], ea = (e[1] + Math.atan(88 / R) / D2R) * D2R, er = R / Math.cos(Math.atan(88 / R)), ex = er * Math.sin(ea), ez = -er * Math.cos(ea); for (const q of [-1, 1]) for (const z of [-120, 60, 240]) { const x = q * (ex - 7); put('glow', G.ell([x - q * 3, 176, z], [7, 13, 7], light(C.am, 0.5), { nu: 16, nv: 12 })); put('metal', tube([[x + q * 8, 158, z], [x, 158, z]], 2, steel, { nu: 5, nv: 1 })); lamps.push({ a: [x - q * 16, 176, z], c: C.am, r: 74, k: 1.7 }, { a: [x - q * 20, 40, z], c: C.lt, r: 60, k: 0.35 }); } for (const q of [-1, 1]) wall({ x: q * ex, z: (ez + BACK) / 2, yaw: -q * 90 }, BACK - ez, { n: 8 }); wall({ x: 0, z: BACK, yaw: 180 }, 2 * ex, { glass: false });

    /* ---------- the agenda board: the biggest, brightest thing in the room ---------- */
    const bs = spot("board"), B = stand({ x: bs.x, z: bs.z + 26 }, 0, { put, signs, lit: glows }), BWD = 420, BHT = (BWD * AH) / AW, cy = 218, W = BWD + 26, H = BHT + 26;
    B.put("gloss", sweep(W, H, 10, [[0, -14], [0, 2], [0, 2], [-2.5, 6], [-2.5, 6], [-9, 6], [-9, 6], [-12.4, -2]], (a, b, z, k) => (k < 3 ? mul(navy, 0.8) : k < 5 ? tint(C.bl, C.lt, 0.14) : k < 7 ? tint(C.nv, C.bl, 0.75) : tint(C.nv, C.bl, 0.18)), { n: 7 }), [0, cy, 0]); B.put("glow", edge(W, H, 10, 0.6, 1, 1.7, C.am), [0, cy, 0]);
    along(W, H, 10, -5.75, 17).forEach(([a, b], i) => { B.put("glow", bulb([a, cy + b, 6], 2.2, i % 2 ? warm : cream)); B.glow(i % 2 ? E.am : E.cr, [a, cy + b, 7.6], 17, 17); });
    for (const q of [-1, 1]) for (const y of [cy - 60, cy + 60]) B.put("metal", tube([[q * (W / 2 - 40), y, -14], [q * (W / 2 - 40), y, -30]], 4, steel, { nu: 6, nv: 1 })); lamps.push({ a: [-W / 2, cy - H / 2 - 6, bs.z + 40], b: [W / 2, cy - H / 2 - 6, bs.z + 40], c: C.am, r: 40, k: 1 });
    const ac = document.createElement("canvas"); ac.width = AW; ac.height = AH; paintAgenda(ac.getContext("2d"), o.agenda); const at = new T.CanvasTexture(ac); at.colorSpace = T.SRGBColorSpace; at.anisotropy = 16; const af = flat(); af.quad([-BWD / 2, cy - BHT / 2, bs.z + 25.4], [BWD / 2, cy - BHT / 2, bs.z + 25.4], [BWD / 2, cy + BHT / 2, bs.z + 25.4], [-BWD / 2, cy + BHT / 2, bs.z + 25.4], white); const am = new T.Mesh(geo(T, af.done()), new T.MeshBasicMaterial({ map: at, toneMapped: false })); scene.add(am);

    /* ---------- the start desk under it: one big button for what the class is doing now ---------- */
    const D = stand({ x: 0, z: bs.z + 70 }, 0, { put, signs, lit: glows }), BODY = [[0, 0], [0, 86], [12, 90], [58, 48], [60, 42], [50, 9], [44, 0]], pf = flat(); pf.prism(BODY, -122, 122, (y) => mul(tint(C.nv, C.bl, 0.3 + 0.4 * clamp(y / 70, 0, 1)), 0.5 + 0.6 * smooth(y / 40))); D.put("cloth", pf);
    const tone = live ? C.am : rgb("#46D08A"), hot = live ? "#F2B33D" : "#46D08A", lab = words(live ? live.go : "Start with My work", 760, 150, 84, "#1B1300", hot), F = [[1, 0, 0], [0, 0.956, 0.292], [0, -0.292, 0.956]].map((v) => v), tilt = [[1, 0, 0], [0, 0.674, -0.739], [0, 0.739, 0.674]];
    D.put("gloss", sweep(214, 47, 13, [[0, 0], [0, 4], [0, 4], [-3, 7], [-3, 7], [null, 7]], (a, b, z, k) => mul(tone, k < 3 ? 0.6 : 1), { n: 6 }), [0, 69.6, 35.6], tilt); D.sign(face(200, 39.5, 8, lab), [0, 74.95, 40.5], tilt); D.put("glow", edge(226, 58, 16, 0, 1.4, 1.2, tone), [0, 69.6, 35.6], tilt);
    D.sign(face(150, 26, 4, words(live ? live.t : "Nothing running yet", 690, 120, 62, "#FFF6DF", "#0B2459")), [0, 25, 57.4], [[1, 0, 0], [0, 0.957, 0.29], [0, -0.29, 0.957]]); lamps.push({ a: [-90, 80, bs.z + 120], b: [90, 80, bs.z + 120], c: tone, r: 40, k: live ? 1.2 : 0.5 });
    // the way straight ahead
    { const f = flat(), n = 9; for (let i = 0; i < n; i++) { const z = 170 - i * 58, k = live ? 1 : 0.4; for (const q of [-1, 1]) f.quad([q * 3, 0.7, z - 24], [q * 24, 0.7, z], [q * 24, 0.7, z + 9], [q * 3, 0.7, z - 15], mul(tone, k * (0.35 + 0.075 * i)), { out: [0, 1, 0] }); } put("glow", f.done()); }

    /* ---------- the ceiling: beams that fan out from over your head, and a ring of light ---------- */
    { const f = flat(), cz = -60; f.quad([-SIDE - 60, HI, BACK], [SIDE + 60, HI, BACK], [SIDE + 60, HI, -R - 60], [-SIDE - 60, HI, -R - 60], mul(C.am, 0), { out: [0, -1, 0] }); void f; for (let i = -17; i <= 17; i++) { const a = i * 5.6 * D2R, b = (i + 1) * 5.6 * D2R, q = flat(), P = (t, r2) => [Math.sin(t) * r2, HI - 1, BACK * 0 - Math.cos(t) * r2]; q.quad(P(a, 20), P(b, 20), P(b, R + 40), P(a, R + 40), [mul(wood, 0.95 + 0.25 * (i & 1)), mul(wood, 0.95 + 0.25 * (i & 1)), mul(wood, 0.5), mul(wood, 0.5)], { out: [0, -1, 0] }); put("glow", dimmed(q.done(), 0.34)); } { const q = flat(); q.quad([-SIDE - 60, HI, BACK], [SIDE + 60, HI, BACK], [SIDE + 60, HI, -20], [-SIDE - 60, HI, -20], mul(wood, 0.26), { out: [0, -1, 0] }); put("glow", q.done()); }
        for (let i = -5; i <= 5; i++) { const a = i * 17 * D2R, p = (r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r]; put("cloth", tube([p(40, HI - 8), p(R + 20, HI - 8)], 7, mul(wood, 1.05), { nu: 4, nv: 6 })); put("glow", tube([p(170, HI - 16), p(R - 40, HI - 16)], 1.1, mul(C.lt, 0.9), { nu: 5, nv: 1 })); }
        for (const [r, c, y] of [[128, C.am, 330], [92, C.lt, 338]]) { put("gloss", G.ring([0, y + 3, cz], G.WORLD, r, 6, navy, { nu: 7, nv: 56 })); put("glow", G.ring([0, y - 3.4, cz], G.WORLD, r, 2.6, light(c, 0.35), { nu: 6, nv: 56 })); lamps.push({ o: [0, y - 10, cz], R: r, c, r: 60, k: 0.9 }); } for (let i = 0; i < 4; i++) { const a = (i + 0.5) * TAU / 4; put("metal", tube([[Math.sin(a) * 128, 333, cz + Math.cos(a) * 128], [Math.sin(a) * 60, HI, cz + Math.cos(a) * 60]], 0.9, steel, { nu: 5, nv: 1 })); } }
    // plants where the bend starts, and between the doors and the board
    const plant = (x, z, tall) => { const K = kit({ x, z, yaw: 0 }), leaf = [rgb("#2F8F63"), rgb("#46A877"), rgb("#26744F")]; K.put("gloss", lathe([0, 0, 0], [[11, 0], [15.6, 26], [16.6, 26.4], [16.6, 31], [14.8, 30.6], [0, 29]], (u, v, q) => (v > 0.7 ? mul(C.nv, 0.5) : tint(C.bl, C.lt, 0.16)), { nu: 14 }));
        for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, up = tall * (1 - 0.06 * i) - 24, out = 9 + 2.9 * i, Q = G.turned(G.WORLD, [0, a / D2R, 0]), c = leaf[i % 3], wide = 7; for (const s2 of [1, -1]) K.put("cloth", G.surf(2, 4, (u, v) => { const k = Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v)) ** 0.7 * wide * (v > 0.99 ? 0 : 1), s = (u - 0.5) * 2; return [s * k, 28 + up * (v - 0.2 * v * v * (i / 9)), 1.5 + out * v * v + Math.abs(s) * k * 0.34]; }, (u, v) => mul(light(c, 0.1 * v), 0.5 + 0.7 * v), { round: false, flip: s2 < 0 }), [0, 0, 0], Q); } };
    plant(-236, -396, 92); plant(236, -396, 92);

    /* ---------- the view: the harbor picture, bent round outside the glass ---------- */
    { const c = document.createElement("canvas"); c.width = 1600; c.height = 533; const im = new Image(); im.src = new URL("../art/hall/seaview.webp", import.meta.url).href; await im.decode(); c.getContext("2d").drawImage(im, 0, 0, 1600, 533); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = 1000;
        const g = geo(T, G.surf(48, 1, (u, v) => { const a = (u - 0.5) * Math.PI * 1.5; return [1250 * Math.sin(a), 219 + v * 1040, -1250 * Math.cos(a)]; }, white, { round: false, flip: false })), uv = g.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) { uv[i] = -0.02 + (uv[i] - 0.5) * 3.78; uv[i + 1] *= 2; } const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, toneMapped: false, side: T.DoubleSide })); m.renderOrder = -5; scene.add(m); }

    /* ---------- the floor, and everything that stands on it once more upside down under it ---------- */
    const tiles = floor(C, { COLS: 18, ROWS: 16, FZ: -100 }); tiles.see(true); const fm = tiles.x.material; fm.roughness = 0.7; fm.envMapIntensity = 0.06; fm.color.setRGB(0.6, 0.7, 0.92); tiles.tick(0.016, 2, false); scene.add(tiles.x);
    const ug = new T.Mesh(geo(T, G.surf(1, 1, (u, v) => [(u - 0.5) * 2400, 0, (0.5 - v) * 2400], [1, 1, 1], { round: false, flip: false })), new T.MeshBasicMaterial({ color: 0x040b20, side: T.DoubleSide })); ug.position.y = -HI - 20; scene.add(ug);
    // the rug: the ring logo, where you stand
    { const f = []; for (const [r, w2, c] of [[108, 5, C.am], [92, 1.6, C.lt], [58, 1.4, C.lt]]) f.push(G.ring([0, 0.6, 150], G.WORLD, r, w2 / 2, mul(c, 0.8), { nu: 4, nv: 64 })); put("glow", merge(f)); put("cloth", lathe([0, 0.2, 150], [[0, 0.35], [106, 0.35]], tint(C.nv, C.bl, 0.2), { nu: 48 })); }
    sh.work(); ns.work(); const paint = new T.MeshBasicMaterial({ map: sh.tex(), vertexColors: true, toneMapped: false }), lit = new T.MeshBasicMaterial({ map: ns.tex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), stills = [am];
    const L = (k, i) => { const kk = k === "glow"; if (kk) return; }; for (const k in by) { const s = merge(by[k]); if (k !== "glow") shade(s, [], lamps); const m = new T.Mesh(geo(T, s), mats(k)); m.receiveShadow = m.castShadow = k !== "glow"; scene.add(m); stills.push(m); }
    for (const [list, mat, ro] of [[signs, paint, 0], [glows, lit, 5]]) { const m = new T.Mesh(geo(T, merge(list)), mat); m.renderOrder = ro; scene.add(m); stills.push(m); }
    for (const m of stills) { const q = new T.Mesh(m.geometry, m.material); q.scale.y = -1; q.renderOrder = m.renderOrder ? 0 : -1; scene.add(q); } const dg = []; scene.children.filter((x) => x.isGroup).forEach((g) => { const q = g.clone(true); q.scale.y = -1; q.traverse((x) => { x.renderOrder = -1; }); scene.add(q); dg.push(q); });
    // their pet, by the desk, with what is due
    const pet = makeThing(T, mats, "pe-slime"); if (pet) { pet.root.position.set(-168, 0, -250); pet.root.scale.setScalar(1.5); pet.root.rotation.y = 0.35; pet.tick(0.6); scene.add(pet.root); }
    // lights
    const hemi = scene.children.find((x) => x.isHemisphereLight); hemi.color.setRGB(...rgb("#8FA6DC")); hemi.groundColor.setRGB(...rgb("#8FB6FF")); hemi.intensity = 0.95; S.key.color.setRGB(...rgb("#FFD9B0")); S.key.intensity = 1.15; S.key.position.set(180, 900, 700); S.key.target.position.set(0, 0, -200); const sc = S.key.shadow.camera; sc.left = sc.bottom = -620; sc.right = sc.top = 620; sc.near = 100; sc.far = 1900; S.key.shadow.normalBias = 3; S.key.shadow.intensity = 0.5; S.back.intensity = 0.35; S.warm.color.setRGB(...rgb("#C9D6FF")); S.warm.position.set(0, 60, 400); S.warm.intensity = 1.1; scene.environmentIntensity = 0.22;
    return { draw(w, h, v) { ren.setPixelRatio(1); ren.setSize(w, h, false); cam.fov = v.fov || 66; cam.aspect = w / h; cam.near = 6; cam.far = 4000; cam.position.set(v.x || 0, v.y || 104, v.z); cam.rotation.set(v.pitch || 0, v.yaw || 0, 0, "YXZ"); cam.updateProjectionMatrix(); if (v.off) cam.setViewOffset(w, h, v.off[0] * w, v.off[1] * h, w, h); else cam.clearViewOffset(); ren.info.reset(); ren.setClearColor(0x050c22, 1); ren.render(scene, cam); return { draws: ren.info.render.calls, tris: ren.info.render.triangles }; } };
}

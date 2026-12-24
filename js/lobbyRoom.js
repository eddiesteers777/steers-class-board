/* ==========================================
   Anchor Board — the Student hub's main lobby, the room itself (Dec 23 2026; Dec 24, QUEUE 375: the inside of the Main Lobby building in Anchor Harbor). Eddie: "I'd rather
   have a main lobby room and then everything disperses from there", and then: "the inside of where doors and such should make sense to the exterior. It should all make sense".
   So the curved wall ahead of you IS the front of the building. Its seven pieces come from js/townMap.js BAYS, the same numbers js/townLobby.js builds the outside from:
     Wardrobe door, window, My work desk, the week's board, Ferry door, window, Arcade door
   Every window has the same glass and the same bars as outside, and shows the real town (js/lobbyView.js). The porch's columns stand before them, and the sun comes in where it
   does out there. My work is a desk (js/lobbyDesk.js). Made from the Arcade hall's own parts: its floor (js/lobby3d.js), doors (js/hallDoors.js), shapes and sign sheet. Nobody
   walks about in here: a tap on a door takes you through it. Nothing in here saves or fetches; the page round it is js/lobbyPage.js.

   openLobby(canvas, o) -> { size(w, h, dpr), look(where, now), through(id, done), enter(id), set({ agenda, shut, live, todo }), spots() (where each door, the desk and the board
     are on screen, 0 to 1), info(), end() }
   o: { agenda (js/lobbyCore.js boardOf, or null), shut: { arcade, ferry, ward }, live (words, or ""), todo (words), path (false: this class has no My Path, so a plain wall where the
        ferry's door is, as outside), from (the door they come in by, or ""), pet (js/pets3d.js id, or ""), calm (less motion), gone("lost" | "slow"), rest() (let the page breathe) }
   enter(id): you are at that door looking in, and turn round to where look() last said.
   where: { x, y, z, yaw, pitch, fov, off: [how far the picture sits to the side, down] }.
   VIEW: where the picture in the windows is taken from (js/lobbyView.js).
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeMats, geo } from "./kid3d.js?v=5";
import { floor } from "./lobby3d.js?v=5";
import { flat, sheet, stand } from "./hallKit.js?v=5";
import { sweep, face, edge, along, bulb } from "./hallShapes.js?v=3";
import { makeDoors, porch, HALF, HIGH } from "./hallDoors.js?v=12";
import { neonLogo, lights } from "./hallSigns.js?v=13";
import { grid, shade } from "./hallPlace.js?v=18";
import { makeThing } from "./pets3d.js?v=4";
import { BAYS, LOBBY, COLUMNS, SIDE, CORNER, outside } from "./townMap.js?v=10";
import { VIEW, SUNWAY, townShape, sunOn } from "./lobbyView.js?v=10";
import { makeDesk } from "./lobbyDesk.js?v=7";
import { paintAgenda, AW, AH } from "./lobbyBoard.js?v=1";
const { rgb, tint, light, dark, tube, lathe, mul, merge, D2R, TAU, smooth, clamp, mixN } = G;
export { VIEW };
const { HI, BACK } = LOBBY;
/** The high strip of glass goes all along the front and the sides, and each window piece has a tall window in its middle: from, to, how wide (js/townLobby.js has the same three from outside). */
const SILL = 262, HEAD = 356, TALL = [44, 236, 104], IN = -LOBBY.THICK;
/** js/lobbyPage.js's places were set for the first room, whose board hung 28 farther off. */
const NEARER = 28;
/** What each door is called under its name, and the color of its line on the floor. */
const SUB = { ward: "\u2039 across the square", ferry: "to My Path", arcade: "across the square \u203A" }, TONE = { ward: "#A98BFF", work: "#46D08A", ferry: "#3FD6C8", arcade: "#F2B33D" };

export async function openLobby(canvas, o) {
    let dead = false; const ends = [], breathe = async () => { if (o.rest) await o.rest(); if (dead) throw new Error("the graphics were taken away"); };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (dead) return; end(); if (o.gone) o.gone("lost"); });
    const S = makeStage(T, canvas), ren = S.renderer, scene = S.scene, cam = S.cam, C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") }, mats = makeMats(T); ren.info.autoReset = false;
    const by = {}, signs = [], glows = [], lamps = [], put = (k, g) => (by[k] = by[k] || []).push(g.done ? g.done() : g), sh = sheet(2048), ns = sheet(1024), E = lights(ns), logo = neonLogo(ns, 300), plain = ns.put(12, 12, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(-4, -4, w + 8, h + 8); }), white = [1, 1, 1];
    const kit = (s) => stand({ x: s.x, z: s.z }, s.yaw, { put, signs, lit: glows }), navy = tint(C.nv, C.bl, 0.4), wallC = tint(C.nv, C.bl, 0.34), trim = tint(C.nv, C.bl, 0.66), warm = light(C.am, 0.42), cream = rgb("#FFF6DF"), steel = rgb("#9FB4CE"), honey = rgb("#C99A5E");
    const wood = rgb("#5B3A26"), path = o.path !== false; let live = o.live || "", todo = o.todo || "", shut = Object.assign({}, o.shut);
    const FT = '"Bricolage Grotesque"', isDoor = (b) => b.kind === "door" && (b.id !== "ferry" || path);

    /* ---------- the walls: panels below, the high strip of glass above ---------- */
    /** A box with a front, a top, a foot and two ends: what is seen from the side too. */
    const solidBox = (K) => (a, y0, z0, b, y1, z1, c, kind = "cloth") => { const f = flat(); f.box(a, y0, z0, b, y1, z1, [mul(c, 0.82), c]); K.put(kind, f); };
    /** One straight piece of wall, w wide, s: where the middle of it stands and the way it looks. hole: [from, to, foot, top] or null. bars: how many panes across the high strip. bright: the honey panels of the walls behind you. */
    const wall = (s, w, { hole = null, glass = true, bars = 4, bright = false, ribs = [] } = {}) => {
        const K = kit(s), h = w / 2, bk = dark(C.nv, 0.45), solid = solidBox(K), q = (a, b, y0, y1, d, c, nu = Math.max(1, Math.round((b - a) / 26)), nv = Math.max(1, Math.round((y1 - y0) / 34))) => { if (b - a > 0.5 && y1 - y0 > 0.5) K.put("cloth", grid([a, y0, d], [b, y0, d], [a, y1, d], nu, nv, c, [0, 0, 1])); };
        const box = (a, b, y0, y1, d, c) => { if (b - a < 0.5) return; q(a, b, y0, y1, d, c); K.put("cloth", grid([a, y1, 0], [b, y1, 0], [a, y1, d], 4, 1, light(c, 0.08), [0, 1, 0])); K.put("cloth", grid([a, y0, 0], [b, y0, 0], [a, y0, d], 4, 1, dark(c, 0.6), [0, -1, 0])); };
        const plate = (a, b, y0, y1) => { const c = bright ? honey : mul(wallC, 1.04); q(a, b, y0, y1, 0.6, bright ? mul(honey, 0.5) : dark(wallC, 0.55)); q(a + 2.4, b - 2.4, y0 + 2.4, y1 - 2.4, 3, c); };
        const [h0, h1, y0, y1] = hole || [0, 0, 0, 0], parts = hole ? [[-h, h0], [h1, h]] : [[-h, h]]; if (hole) { q(-h, h0, 0, SILL, 0, bk); q(h1, h, 0, SILL, 0, bk); q(h0, h1, y1, SILL, 0, bk); q(h0, h1, 0, y0, 0, bk); } else q(-h, h, 0, SILL, 0, bk);
        for (const [a0, b0] of parts) { const N = Math.max(1, Math.round((b0 - a0) / 96)); for (let i = 0; i < N; i++) { const a = a0 + ((b0 - a0) * i) / N, b = a + (b0 - a0) / N; if (b - a > 60) { plate(a + 3, b - 3, 78, 232); q(a + 3, b - 3, 18, 70, 2, bright ? tint(C.nv, C.bl, 0.5) : mul(wood, 0.8)); } } if (b0 - a0 > 60) box(a0, b0, 70, 76, 6, mul(wood, 1.3)); }
        if (!hole || y0 > 14) box(-h, h, 0, 14, 5, trim); else { box(-h, h0, 0, 14, 5, trim); box(h1, h, 0, 14, 5, trim); } box(-h, h, 240, SILL, 10, trim); K.put("glow", tube([[-h, 238.4, 6], [h, 238.4, 6]], 1.5, C.am, { nu: 6, nv: 1 })); lamps.push({ a: G.at(K.O, K.F, -h, 236, 10), b: G.at(K.O, K.F, h, 236, 10), c: C.am, r: 20, k: 0.5 });
        box(-h, h, HEAD, HI, 10, trim); if (!glass) q(-h, h, SILL, HEAD, 0, bk);
        else { for (let i = 1; i < bars; i++) { const x = -h + (w * i) / bars; if (!ribs.some((r) => Math.abs(r - x) < 14)) solid(x - 1.4, SILL, -12, x + 1.4, HEAD, -8, trim); } solid(-h, 322.9, -12, h, 325.1, -8.4, trim); }   // the bars are where they are outside: up the middle of the wall, one across
        for (const x of ribs) { box(x - 9, x + 9, 0, HI, 12, mul(trim, 0.9)); K.put("glow", tube([[x, 60, 12.4], [x, 224, 12.4]], 0.7, tint(C.bl, C.lt, 0.45), { nu: 5, nv: 1 })); }
        for (const e of [-1, 1]) { box(e < 0 ? -h : h - 8, e < 0 ? -h + 8 : h, 0, HI, 13, mul(trim, 0.9)); K.put("glow", tube([[e * (h - 4), 60, 13.4], [e * (h - 4), 224, 13.4]], 0.7, tint(C.bl, C.lt, 0.45), { nu: 5, nv: 1 })); }
        return K;
    };
    /** Panes across the high strip of a piece of the front, as js/townLobby.js cuts it. */
    const across = (id) => { const b = outside(id); return Math.max(2, Math.round((b.l + b.r - 18) / 42)); };
    /** A tall window: its deep frame, the same bars as outside, and before it the bench and the white pot you can see from the square. */
    const tall = (K) => {
        const [y0, y1, w] = TALL, h = w / 2, B = solidBox(K), pale = light(trim, 0.12); for (const s of [1, -1]) B(Math.min(s * h, s * (h + 5)), y0, IN, Math.max(s * h, s * (h + 5)), y1, 6, pale); B(-h - 7, y0 - 6, IN, h + 7, y0, 13, light(trim, 0.2), "gloss"); B(-h - 5, y1, IN, h + 5, y1 + 4, 7, pale);
        for (const x of [-h / 3, h / 3]) B(x - 1.2, y0, -13, x + 1.2, y1, -9, pale); for (const k of [0.3, 0.72]) { const y = y0 + (y1 - y0) * k; B(-h, y - 1.3, -13, h, y + 1.3, -9.4, pale); }
        const nv = tint(C.nv, C.bl, 0.7); B(-16, 12, 24, 46, 26, 56, nv); B(-16, 26, 52, 46, 58, 62, mul(nv, 0.9)); B(-15, 26, 25, 45, 29, 52, rgb("#C9773A")); for (const x of [-12, 42]) B(x - 2, 0, 26, x + 2, 12, 54, rgb("#C98F34"), "gloss");
        K.put("gloss", lathe([-36, 0, 36], [[8, 0], [12, 3], [14, 22], [15, 24], [12, 25], [0, 24]], rgb("#E9E2D2"), { nu: 14 })); leaves(K, -36, 36, 24, 54, 0.8); lamps.push({ a: G.at(K.O, K.F, 0, 130, 50), c: rgb("#FFD9A0"), r: 110, k: 0.8 });
    };
    /** Long leaves out of a pot. */
    const LEAF = [rgb("#2F8F63"), rgb("#46A877"), rgb("#26744F")]; function leaves(K, x, z, y, tallest, wide = 1) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, up = tallest * (1 - 0.06 * i), out = (9 + 2.9 * i) * wide, Q = G.turned(G.WORLD, [0, a / D2R, 0]), c = LEAF[i % 3]; for (const s2 of [1, -1]) K.put("cloth", G.surf(2, 4, (u, v) => { const k = Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v)) ** 0.7 * 7 * wide * (v > 0.99 ? 0 : 1), s = (u - 0.5) * 2; return [s * k, up * (v - 0.2 * v * v * (i / 9)), 1.5 + out * v * v + Math.abs(s) * k * 0.34]; }, (u, v) => mul(light(c, 0.1 * v), 0.5 + 0.7 * v), { round: false, flip: s2 < 0 }), [x, y, z], Q); } }
    /** A shape of its own that can be put away or made again: a door's line on the floor, the green letters. */
    const solo = (g, kind = "glow") => { const m = new T.Mesh(geo(T, g), mats(kind)); m.frustumCulled = false; scene.add(m); return m; };

    /* ---------- the front: seven pieces ---------- */
    const doors = {}, lines = {}; let work = null; for (const b of BAYS) {
        const { id, w } = b, at = { x: b.x, z: b.z, yaw: b.yaw }, door = isDoor(b), h = TALL[2] / 2, K = wall(b, w, { bars: across(id), hole: door || b.kind === "desk" ? [-HALF, HALF, 0, HIGH] : b.kind === "window" ? [-h, h, TALL[0], TALL[1]] : null });
        if (b.kind === "window") tall(K); if (b.kind === "desk") work = makeDesk(K, { C, sh, ns, E, lamps, at, todo });
        if (door) { porch(K, C, lamps, id, at); const d = (doors[id] = makeDoors(T, { C, calm: true, id, at, sub: SUB[id], day: true })), g = new T.Group(); g.add(d.x); scene.add(g); d.g = g; d.step(0.01); ends.push(() => d.end()); lamps.push({ a: G.at(K.O, K.F, -60, 200, 26), b: G.at(K.O, K.F, 60, 200, 26), c: rgb(TONE[id]), r: 34, k: 0.55 }); }
        if (door || b.kind === "desk") { for (const e of [-62, 62]) lamps.push({ a: G.at(K.O, K.F, e, 20, 20), b: G.at(K.O, K.F, e, 150, 20), c: C.am, r: 16, k: 0.45 });   // and a colored line on the floor to it
            const f = flat(), a0 = b.a * D2R, dir = [Math.sin(a0), -Math.cos(a0)], side = [dir[1], -dir[0]], P = (r, t) => [dir[0] * r + side[0] * t, 0.7, dir[1] * r + side[1] * t]; for (let i = 0; i < 8; i++) { const r = 214 + i * 30; f.quad(P(r, -2.6), P(r, 2.6), P(r + 21, 2.6), P(r + 21, -2.6), mul(rgb(TONE[id]), 0.35 + 0.07 * i), { out: [0, 1, 0] }); } lines[id] = solo(f.done()); }
        await breathe();
    }
    // the side walls: the same high strip in three parts, as outside; and the wall behind you, which has nothing in it because the building has nothing at its back
    const long = BACK - CORNER.z; for (const q of [-1, 1]) wall({ x: q * SIDE, z: (CORNER.z + BACK) / 2, yaw: -q * 90 }, long, { bars: 12, bright: true, ribs: [-long / 6, long / 6] }); const RK = wall({ x: 0, z: BACK, yaw: 180 }, 2 * SIDE, { glass: false, bright: true, ribs: [-150, 150] });
    { const m = [0, 158, 4]; RK.put("gloss", sweep(150, 150, 75, [[0, 0], [0, 3], [-3, 5], [-8, 5], [-10, 3], [null, 3]], (a, b, z, k) => (k < 4 ? rgb("#D99A35") : tint(C.nv, C.bl, 0.35)), { n: 12 }), m); RK.glow(logo, [0, 158, 8], 128, 128); lamps.push({ a: G.at(RK.O, RK.F, 0, 158, 60), c: rgb("#FFD9A0"), r: 120, k: 0.8 }); }
    const sconce = (x, z, q, s) => { put("glow", G.ell([x - q * 3, 176, z - s * 3], [5.4, 10, 5.4], light(C.am, 0.16), { nu: 14, nv: 10 })); put("metal", tube([[x + q * 8, 162, z + s * 8], [x - q * 3, 162, z - s * 3]], 2, steel, { nu: 5, nv: 1 })); lamps.push({ a: [x - q * 16, 176, z - s * 16], c: C.am, r: 74, k: 1.5 }); }; for (const q of [-1, 1]) { for (const z of [3, 166]) sconce(q * (SIDE - 4), z, q, 0); sconce(q * 250, BACK - 4, 0, 1); }

    /* ---------- the agenda board: the biggest, brightest thing in the room ---------- */
    const bs = BAYS.find((b) => b.kind === "board"), B = stand({ x: bs.x, z: bs.z + 26 }, 0, { put, signs, lit: glows }), BWD = 420, BHT = (BWD * AH) / AW, cy = 218, W0 = BWD + 26, H0 = BHT + 26;
    B.put("gloss", sweep(W0, H0, 10, [[0, -14], [0, 2], [0, 2], [-2.5, 6], [-2.5, 6], [-9, 6], [-9, 6], [-12.4, -2]], (a, b, z, k) => (k < 3 ? mul(navy, 0.8) : k < 5 ? tint(C.bl, C.lt, 0.14) : k < 7 ? tint(C.nv, C.bl, 0.75) : tint(C.nv, C.bl, 0.18)), { n: 7 }), [0, cy, 0]); B.put("glow", edge(W0, H0, 10, 0.6, 1, 1.7, C.am), [0, cy, 0]);
    along(W0, H0, 10, -5.75, 17).forEach(([a, b], i) => { B.put("glow", bulb([a, cy + b, 6], 2.2, i % 2 ? warm : cream)); B.glow(i % 2 ? E.am : E.cr, [a, cy + b, 7.6], 17, 17); });
    for (const q of [-1, 1]) for (const y of [cy - 60, cy + 60]) B.put("metal", tube([[q * (W0 / 2 - 40), y, -14], [q * (W0 / 2 - 40), y, -30]], 4, steel, { nu: 6, nv: 1 })); lamps.push({ a: [-W0 / 2, cy - H0 / 2 - 6, bs.z + 40], b: [W0 / 2, cy - H0 / 2 - 6, bs.z + 40], c: C.am, r: 40, k: 1 });
    const ac = document.createElement("canvas"); ac.width = AW; ac.height = AH; paintAgenda(ac.getContext("2d"), o.agenda || null); const at = new T.CanvasTexture(ac); at.colorSpace = T.SRGBColorSpace; at.anisotropy = 16; const af = flat(); af.quad([-BWD / 2, cy - BHT / 2, bs.z + 25.4], [BWD / 2, cy - BHT / 2, bs.z + 25.4], [BWD / 2, cy + BHT / 2, bs.z + 25.4], [-BWD / 2, cy + BHT / 2, bs.z + 25.4], white); const am = new T.Mesh(geo(T, af.done()), new T.MeshBasicMaterial({ map: at, toneMapped: false })); scene.add(am);


    /* ---------- the stand under it: one big sign for what the class is doing now, the lobby's name the rest of the time ---------- */
    const D = stand({ x: 0, z: bs.z + 70 }, 0, { put, signs, lit: glows }), BODY = [[0, 0], [0, 86], [12, 90], [58, 48], [60, 42], [50, 9], [44, 0]], pf = flat(); pf.prism(BODY, -122, 122, (y) => mul(tint(C.nv, C.bl, 0.3 + 0.4 * clamp(y / 70, 0, 1)), 0.5 + 0.6 * smooth(y / 40))); D.put("cloth", pf);
    const tilt = [[1, 0, 0], [0, 0.674, -0.739], [0, 0.739, 0.674]], label = (t) => (g, w, h) => { g.fillStyle = t ? "#F2B33D" : "#0F2F6B"; g.fillRect(0, 0, w, h); g.fillStyle = t ? "#1B1300" : "#B9D3EE"; g.textAlign = "center"; g.textBaseline = "alphabetic"; let q = t ? 84 : 66; do { g.font = "800 " + q + "px " + FT; q -= 2; } while (g.measureText(t || "Main Lobby").width > w - 40); g.fillText(t || "Main Lobby", w / 2, h / 2 + g.measureText("H").actualBoundingBoxAscent / 2); };
    /** The sign's frame, twice: amber with arrows to it while something is on, plain blue the rest of the time. */
    const desk = [["#F2B33D", true], ["#2F5DA8", false]].map(([hot, on]) => {
        const tone = rgb(hot), mine = [[], []], D2 = stand({ x: 0, z: bs.z + 70 }, 0, { put: (kind, g) => mine[kind === "glow" ? 1 : 0].push(g), signs: [], lit: [] }); D2.put("gloss", sweep(214, 47, 13, [[0, 0], [0, 4], [0, 4], [-3, 7], [-3, 7], [null, 7]], (a, b, z, q) => mul(tone, q < 3 ? 0.6 : 1), { n: 6 }), [0, 69.6, 35.6], tilt); D2.put("glow", edge(226, 58, 16, 0, 1.4, 1.2, mul(tone, on ? 1 : 0.8)), [0, 69.6, 35.6], tilt);
        if (on) { const f = flat(); for (let i = 0; i < 9; i++) { const z = 176 - i * 58; for (const q of [-1, 1]) f.quad([q * 3, 0.7, z - 24], [q * 24, 0.7, z], [q * 24, 0.7, z + 9], [q * 3, 0.7, z - 15], mul(tone, 0.35 + 0.075 * i), { out: [0, 1, 0] }); } mine[1].push(f.done()); }
        return [solo(merge(mine[0]), "gloss"), solo(merge(mine[1]))];
    }), lab = sh.put(760, 150, label(live)); D.sign(face(200, 39.5, 8, lab), [0, 74.95, 40.5], tilt); lamps.push({ a: [-90, 80, bs.z + 120], b: [90, 80, bs.z + 120], c: C.lt, r: 40, k: 0.5 });
    await breathe();

    /* ---------- the ceiling: beams from over your head to where the pieces of the front meet, where the columns stand outside, and the lamps you can see from the square ---------- */
    // honey squares, warm in the middle, as you see it through the glass from the square: each a frame with a panel in it
    { const R1 = LOBBY.R + 20, frame = rgb("#B98A50"), panel = rgb("#8E5A2A"), lit = rgb("#C98A42"), coffer = (c, y = HI - 1) => { const q = flat(), m = [0, 1].map((k) => c.reduce((n, p) => n + p[k], 0) / 4), at = (p, k, d) => [mixN(m[0], p[0], k), y - d, mixN(m[1], p[1], k)], ring = (a, da, b, db, co) => { for (let k = 0; k < 4; k++) { const e = c[k], f = c[(k + 1) % 4]; q.quad(at(e, a, da), at(f, a, da), at(f, b, db), at(e, b, db), co, { out: [0, -1, 0] }); } }; ring(1, 0, 0.84, 0, mul(frame, 0.72)); ring(0.84, 0, 0.76, 0.3, mul(panel, 0.5)); ring(0.76, 0.3, 0.02, 0.3, [mul(panel, 0.8), mul(panel, 0.8), mul(lit, 0.86), mul(lit, 0.86)]); put("glow", q); };
        const W = 7.5, N = 26, P = (i, r) => { const t = (-N / 2 + i) * W * D2R; return [Math.sin(t) * r, -Math.cos(t) * r]; }, RR = [40, 150, 260, 370, 465, R1]; for (let i = 0; i < N; i++) for (let k = 0; k < RR.length - 1; k++) coffer([P(i, RR[k]), P(i + 1, RR[k]), P(i + 1, RR[k + 1]), P(i, RR[k + 1])]); for (let i = 0; i < 10; i++) for (let k = 0; k < 4; k++) { const x = (n) => -SIDE - 9 + ((2 * SIDE + 18) * n) / 10, z = (n) => ((BACK + 9) * n) / 4; coffer([[x(i), z(k)], [x(i + 1), z(k)], [x(i + 1), z(k + 1)], [x(i), z(k + 1)]], HI - 1.6); }
        for (const d of [...COLUMNS.at, 90, -90]) { const a = d * D2R, p = (r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r], far = Math.min(LOBBY.R - 6, SIDE / Math.max(0.001, Math.abs(Math.sin(a)))); put("cloth", tube([p(40, HI - 8), p(far, HI - 8)], 7, mul(wood, 1.05), { nu: 4, nv: 6 })); put("glow", tube([p(150, HI - 16), p(far - 40, HI - 16)], 1.1, mul(C.lt, 0.7), { nu: 5, nv: 1 })); }
        for (const x of [-250, 0, 250]) put("cloth", tube([[x, HI - 8, 40], [x, HI - 8, BACK]], 7, mul(wood, 1.05), { nu: 4, nv: 4 }));
        for (const [r, c, y] of [[96, C.am, 322], [58, C.lt, 337]]) { put("gloss", G.ring([0, y + 3, 0], G.WORLD, r, 6, navy, { nu: 7, nv: 48 })); put("glow", G.ring([0, y - 3.4, 0], G.WORLD, r, 2.6, light(c, 0.35), { nu: 6, nv: 48 })); lamps.push({ o: [0, y - 10, 0], R: r, c, r: 60, k: 0.9 }); } for (let i = 0; i < 4; i++) { const a = ((i + 0.5) * TAU) / 4; put("metal", tube([[Math.sin(a) * 96, 325, Math.cos(a) * 96], [Math.sin(a) * 40, HI, Math.cos(a) * 40]], 0.9, steel, { nu: 5, nv: 1 })); }
        for (const a of [26, -26, 52, -52, 92, -92, 128, -128]) { const r = Math.abs(a) < 60 ? 396 : 330, x = r * Math.sin(a * D2R), z = -r * Math.cos(a * D2R); put("glow", G.ell([x, 334, z], [15, 6.4, 15], light(C.am, 0.5), { nu: 14, nv: 8 })); put("metal", lathe([x, 336, z], [[16, 0], [12, 6], [3, 9], [0, 9]], rgb("#C98F34"), { nu: 14 })); put("metal", tube([[x, 344, z], [x, HI, z]], 1, steel, { nu: 5, nv: 1 })); glows.push(...glowAt(x, 330, z)); lamps.push({ a: [x, 316, z], c: rgb("#FFD08A"), r: 70, k: 0.8 }); } }
    function glowAt(x, y, z) { const f = flat(), s = 44, d = Math.hypot(x - VIEW.x, z - VIEW.z) || 1, u = [(VIEW.z - z) / d, -(VIEW.x - x) / d]; f.quad([x - u[0] * s, y - s, z - u[1] * s], [x + u[0] * s, y - s, z + u[1] * s], [x + u[0] * s, y + s, z + u[1] * s], [x - u[0] * s, y + s, z - u[1] * s], white, { uv: E.am }); return [f.done()]; }
    // a tall plant where the bow meets each side wall
    for (const q of [-1, 1]) { const K = kit({ x: q * (SIDE - 44), z: CORNER.z + 34, yaw: 0 }); K.put("gloss", lathe([0, 0, 0], [[13, 0], [18.4, 30], [19.6, 30.6], [19.6, 36], [17.4, 35.4], [0, 34]], (u, v) => (v > 0.7 ? mul(C.nv, 0.5) : tint(C.bl, C.lt, 0.16)), { nu: 16 })); leaves(K, 0, 0, 33, 96, 1.2); }

    /* ---------- outside: the porch's columns and its edge, a stone step at each door, and the town itself ---------- */
    { const pale = rgb("#E6DECB"); for (const d of COLUMNS.at) { const a = d * D2R, x = COLUMNS.r * Math.sin(a), z = -COLUMNS.r * Math.cos(a), t = COLUMNS.thick; put("cloth", lathe([x, 0, z], [[t + 6, 0], [t + 6, 10], [t, 16], [t * 0.86, 388], [t + 5, 396], [t + 5, 410]], pale, { nu: 12 })); }
        const f = flat(), n = 28, e = 74, P = (d, r, y) => [r * Math.sin(d * D2R), y, -r * Math.cos(d * D2R)]; for (let i = 0; i < n; i++) { const a = -e + (2 * e * i) / n, b = -e + (2 * e * (i + 1)) / n, m = ((a + b) / 2) * D2R; f.quad(P(a, 540, 410), P(b, 540, 410), P(b, 662, 410), P(a, 662, 410), rgb("#A9C8E2"), { out: [0, -1, 0] }); f.quad(P(a, 652, 398), P(b, 652, 398), P(b, 652, 424), P(a, 652, 424), pale, { out: [-Math.sin(m), 0, Math.cos(m)] }); } put("cloth", f);
        for (const b of BAYS) if (isDoor(b)) { const K = kit(b), q = flat(); q.quad([-78, -0.6, -150], [78, -0.6, -150], [78, -0.6, IN + 0.5], [-78, -0.6, IN + 0.5], rgb("#A79C88"), { out: [0, 1, 0] }); K.put("cloth", q); } }
    const town = await (async () => { const g = geo(T, townShape()); let m; try { const im = new Image(); im.src = new URL("../art/harbor/lobbyview.webp?v=1", import.meta.url).href; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; ends.push(() => t.dispose()); m = new T.MeshBasicMaterial({ map: t, toneMapped: false, side: T.DoubleSide }); } catch (e) { m = new T.MeshBasicMaterial({ color: 0x8fb4de, side: T.DoubleSide }); }   // no picture: a plain evening sky
        const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = -5; scene.add(q); return q; })(); await breathe();
    // the sun comes in through the window that faces it, bars and all
    for (const b of BAYS) if (b.kind === "window") { const K = kit(b), [y0, y1, w] = TALL, h = w / 2, X = [-h, -h / 3, h / 3, h], Y = [y0, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.72, y1], panes = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) panes.push([X[i] + 1.4, X[i + 1] - 1.4, Y[j] + 1.5, Y[j + 1] - 1.5]);
        const front = G.at([0, 0, 0], K.F, 0, 0, 1), room = (x, z) => Math.abs(x) < SIDE - 6 && z < BACK - 6 && (z > CORNER.z || Math.hypot(x, z) < LOBBY.R - 30); if (front[0] * SUNWAY[0] + front[2] * SUNWAY[2] < 0.2) continue; for (const [p, k] of sunOn((a, y) => G.at(K.O, K.F, a, y, -11), panes, room)) { const f = flat(); f.quad(...p, mul(rgb("#FFC47A"), 0.3 * k), { uv: plain, out: [0, 1, 0] }); glows.push(f.done()); } }

    /* ---------- the floor, and everything that stands on it once more upside down under it ---------- */
    const tiles = floor(C, { COLS: 19, ROWS: 16, FZ: -100 }); tiles.see(true); const fm = tiles.x.material; fm.roughness = 0.7; fm.envMapIntensity = 0.06; fm.color.setRGB(0.6, 0.7, 0.92); tiles.tick(0.016, 2, false); scene.add(tiles.x);
    const ug = new T.Mesh(geo(T, G.surf(1, 1, (u, v) => [(u - 0.5) * 2400, 0, (0.5 - v) * 2400], [1, 1, 1], { round: false, flip: false })), new T.MeshBasicMaterial({ color: 0x040b20, side: T.DoubleSide })); ug.position.y = -HI - 20; scene.add(ug);
    // the rug: the ring logo, where you stand
    { const f = []; for (const [r, w2, c] of [[108, 5, C.am], [92, 1.6, C.lt], [58, 1.4, C.lt]]) f.push(G.ring([0, 0.6, 150], G.WORLD, r, w2 / 2, mul(c, 0.8), { nu: 4, nv: 64 })); put("glow", merge(f)); put("cloth", lathe([0, 0.2, 150], [[0, 0.35], [106, 0.35]], tint(C.nv, C.bl, 0.2), { nu: 48 })); }
    sh.work(); ns.work(); const paint = new T.MeshBasicMaterial({ map: sh.tex(), vertexColors: true, toneMapped: false }), lit = new T.MeshBasicMaterial({ map: ns.tex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, vertexColors: true }), stills = [am, town];
    for (const k in by) { const s = merge(by[k]); if (k !== "glow") shade(s, [], lamps); const m = new T.Mesh(geo(T, s), mats(k)); m.receiveShadow = m.castShadow = k !== "glow"; scene.add(m); stills.push(m); }
    for (const [list, mat, ro] of [[signs, paint, 0], [glows, lit, 5]]) { const m = new T.Mesh(geo(T, merge(list)), mat); m.renderOrder = ro; scene.add(m); stills.push(m); }
    const twins = []; for (const m of stills) { const q = new T.Mesh(m.geometry, m.material); q.scale.y = -1; q.renderOrder = m.renderOrder ? 0 : -1; scene.add(q); twins.push(q); } await breathe();
    // their pet, by the desk
    const pet = o.pet ? makeThing(T, mats, o.pet) : null; if (pet) { pet.root.position.set(-150, 0, -300); pet.root.scale.setScalar(1.5); pet.root.rotation.y = 0.35; pet.tick(0.6); scene.add(pet.root); ends.push(() => pet.dispose()); }
    // light: late sun, from behind you
    const hemi = scene.children.find((x) => x.isHemisphereLight); hemi.color.setRGB(...rgb("#8FA6DC")); hemi.groundColor.setRGB(...rgb("#8FB6FF")); hemi.intensity = 0.95; S.key.color.setRGB(...rgb("#FFD9B0")); S.key.intensity = 1.15; S.key.position.set(180, 900, 700); S.key.target.position.set(0, 0, -200); const sc = S.key.shadow.camera; sc.left = sc.bottom = -620; sc.right = sc.top = 620; sc.near = 100; sc.far = 1900; S.key.shadow.normalBias = 3; S.key.shadow.intensity = 0.5; S.back.intensity = 0.35; S.warm.color.setRGB(...rgb("#C9D6FF")); S.warm.position.set(0, 60, 400); S.warm.intensity = 1.1; scene.environmentIntensity = 0.22; ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = true; ren.setClearColor(0x050c22, 1);

    /* ---------- what is open, what is on, and what is still to do ---------- */
    /** The doors as the floor shows them: made again when one changes. */
    const shine = {}; function twin(id) { if (shine[id]) scene.remove(shine[id]); const q = doors[id].g.clone(true); q.scale.y = -1; q.traverse((x) => { x.renderOrder = -1; }); q.visible = mirror; scene.add(q); shine[id] = q; }
    let mirror = true, letters = null; const post = () => { if (letters) { scene.remove(letters); letters.geometry.dispose(); letters = null; } const g = work && work.mail(todo); if (g) letters = solo(g); };
    function dress(first) {
        for (const id in doors) { const off = !!shut[id], d = doors[id]; if (first || d.closed !== off) { d.shut(off); d.quick(); d.step(1); twin(id); } lines[id].visible = !off; }
        desk[0].forEach((m) => { m.visible = !!live; }); desk[1].forEach((m) => { m.visible = !live; }); dirty = true;
    }
    function set(q) {
        if (dead) return; if ("agenda" in q) { paintAgenda(ac.getContext("2d"), q.agenda || null); at.needsUpdate = true; } if (q.shut) shut = Object.assign({}, q.shut);
        const was = live, had = todo; if ("live" in q) live = q.live || ""; if ("todo" in q) todo = q.todo || ""; if (live !== was) sh.again(lab, label(live)); if (todo !== had && work) { work.say(todo); post(); } sh.work(); dress();
    }

    /* ---------- where you are looking from ---------- */
    const V = { x: 0, y: VIEW.y, z: VIEW.z, yaw: 0, pitch: 0, fov: 66, ox: 0, oy: 0 }, full = (v) => ({ x: v.x || 0, y: v.y || VIEW.y, z: v.z == null ? VIEW.z : v.z, yaw: v.yaw || 0, pitch: v.pitch || 0, fov: v.fov || 66, ox: v.off ? v.off[0] : 0, oy: v.off ? v.off[1] : 0 });
    let W = 0, H = 0, DP = 1, go = null, dirty = true, raf = 0, last = 0, t = 0, drawn = 0, sharp = 1, slow = 0, n = 0, sum = 0, rests = full({});
    function aim() { cam.fov = V.fov; cam.aspect = W / H; cam.near = 6; cam.far = 6000; cam.position.set(V.x, V.y, V.z); cam.rotation.set(V.pitch, V.yaw, 0, "YXZ"); cam.setViewOffset(W, H, V.ox * W, V.oy * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
    function size(w, h, dpr = 1) { if (dead || !w || !h) return; W = w; H = h; DP = Math.min(dpr, 1.5, Math.sqrt(17e5 / (w * h))); ren.setPixelRatio(DP * sharp); ren.setSize(w, h, false); aim(); dirty = true; }
    /** Move the view. now: at once. */
    function look(v, now) { const to = (rests = full(v.z == null ? v : { ...v, z: v.z + NEARER })); if (now || o.calm) { go = null; Object.assign(V, to); aim(); dirty = true; return; } go = { from: Object.assign({}, V), to, k: 0, dur: 1.15 }; }
    /** Where you are when you are at a door or the desk, so many steps from it: looking out, or (back) looking in. */
    const by_ = (id, far, back) => { const b = BAYS.find((q) => q.id === id), a = b.a * D2R; return full({ x: b.x - Math.sin(a) * far, z: b.z + Math.cos(a) * far, y: 98, fov: back ? 66 : 62, yaw: back ? (b.a > 0 ? Math.PI : -Math.PI) - a : -a }); };
    /** Through a door: it opens and you go out. The desk: up to it. done runs as you get there. */
    function through(id, done) {
        const d = doors[id]; if (dead || o.calm || (id !== "work" && (!d || d.closed))) { done(); return; }
        if (d) d.want = 1; go = { from: Object.assign({}, V), to: by_(id, id === "work" ? 118 : 26), k: 0, dur: 1.25, done, door: d ? id : "" };
    }
    /** In at a door: you start just inside it with the room before you, and turn round to where look() last said. */
    function enter(id) { if (dead || o.calm || !BAYS.some((b) => b.id === id && (b.kind === "door" || b.kind === "desk"))) return; const from = by_(id, 90, true); Object.assign(V, from); aim(); dirty = true; go = { from, to: rests, k: 0, dur: 1.9 }; }
    const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10), mix = (a, b, k) => a + (b - a) * k;
    function frame(ms) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (document.hidden || !W) { last = 0; return; }
        const idle = !go && !dirty; if (idle && (o.calm || !pet || ms - drawn < 48)) return;   // standing still: about 20 pictures a second for the pet; none without one, or with less motion
        const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0.016, gap = last ? ms - last : 0; last = ms; step(dt); if (go && gap) { sum += gap; n++; if (n === 12) { const f = sum / n; n = sum = 0; if (f > 70) slower(); } }
    }
    /** Too slow while moving: first a softer picture, then no reflections, then the plain page. */
    function slower() { slow++; if (slow === 1) { sharp = 0.7; size(W, H, DP); } else if (slow === 2) { mirror = false; twins.forEach((m) => { m.visible = false; }); Object.values(shine).forEach((g) => { g.visible = false; }); tiles.see(false); } else if (slow > 4) { end(); if (o.gone) o.gone("slow"); } }
    function step(dt) {
        t += dt; if (go) { go.k = Math.min(1, go.k + dt / go.dur); const k = ease(go.k), a = go.from, b = go.to; for (const q in V) V[q] = mix(a[q], b[q], k); aim(); if (go.door) { doors[go.door].step(dt); } if (go.k >= 1) { const f = go.done; go = null; if (f) f(); if (dead) return; } }
        if (pet) pet.tick(t); draw();
    }
    function draw() { dirty = false; drawn = performance.now(); ren.info.reset(); ren.render(scene, cam); }
    /** Where the doors, the desk and the board are in the picture: { id: [left, top, right, bottom] }, each 0 to 1. */
    function spots() {
        const out = {}, p = new T.Vector3(), box = (pts) => { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const q of pts) { p.set(...q).project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return [(x0 + 1) / 2, (1 - y1) / 2, (x1 + 1) / 2, (1 - y0) / 2]; };
        aim(); for (const b of BAYS) if (isDoor(b) || b.kind === "desk") { const F = G.turned(G.WORLD, [0, b.yaw, 0]); out[b.id] = box([[-72, 0], [72, 0], [-82, 238], [82, 238]].map(([a, y]) => G.at([b.x, 0, b.z], F, a, y, b.kind === "desk" && !y ? 50 : 14))); } out.board = box([[-W2, cy - H2, bs.z + 26], [W2, cy + H2, bs.z + 26]]); return out;
    }
    const W2 = W0 / 2, H2 = H0 / 2; post(); dress(true); if (o.from) enter(o.from);
    function end() { if (dead) return; dead = true; cancelAnimationFrame(raf); ends.splice(0).forEach((f) => { try { f(); } catch (e) { /* already gone */ } }); scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); if (scene.environment) scene.environment.dispose(); sh.end(); ns.end(); at.dispose(); ren.dispose(); ren.forceContextLoss(); }
    raf = requestAnimationFrame(frame);
    return { size, look, through, enter, set, spots, end, info: () => ({ draws: ren.info.render.calls, tris: ren.info.render.triangles, slow }), shot() { step(0); }, get moving() { return !!go; } };
}

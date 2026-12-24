/* ==========================================
   Anchor Board — the board game room off the Arcade's hall (Dec 24 2026; Eddie: "a table where you can sit and play chess or checkers. Board games on another table and
   cards ... make it like its own room, like its own experience ... maybe it's colored a little bit different. Make it still merge with the arcade theme").
   A lamplit lodge: plank walls and floor, a hearth, shelves of games, and tall windows over the city at night. Three tables: a long one for chess and checkers, one for
   four in a row, a round one for cards. Which games and where they are is js/hallStops.js (kind "table"); this is only what it looks like. The brass lamps, the ring anchor on
   the cards and the lit edge round the opening are the Arcade's own.

   denArt(sheet) -> where each picture is on the room's own picture sheet.
   makeDen(x) -> { art: [] (shapes that wear that sheet), fire(T) -> a mesh, flick(t, mesh) }. x: { b (the room: js/hallStops.js ROOMY), C, put(kind, shape), bar, lamps, bulbs (js/hallPlace.js), R (denArt's) }
   Like the rest of the hall: made once, light painted onto the points, nothing worked out while you walk but the fire's flicker.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, stand } from "./hallKit.js?v=5";
import { UP, slab, edge, pad, block } from "./hallShapes.js?v=3";
import { STOPS, X, EAST, WALL, TOP, OPEN_Y, TABLE_Y } from "./hallStops.js?v=12";
import { FOOT, MAN, SUIT } from "./tableArt.js?v=1";
const { rgb, tint, light, tube, lathe, ring, place, turned, WORLD, mul, D2R, TAU, smooth } = G;

/* ---------- the pictures: boards, cards, game boxes, and what hangs on the walls ---------- */
const INK = "#152347", CORAL = "#E8573F", IVORY = "#F3E4C1", BRASS = "#E8B65A", TEAL = "#2BB6A0", GOLD = "#F2B02F";
const paths = (s) => [...s.matchAll(/<path d="([^"]+)"([^>]*)>|<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"([^>]*)>/g)].map((m) => { let p; if (m[1]) p = new Path2D(m[1]); else { p = new Path2D(); p.arc(+m[3], +m[4], +m[5], 0, TAU); } return [p, /line/.test(m[2] || m[6] || "") ? "line" : /cut/.test(m[2] || m[6] || "") ? "cut" : ""]; });
const man = (g, v, x, y, k, fill, line) => { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-22.5, -22.5); g.lineJoin = g.lineCap = "round"; for (const [p, w] of paths(FOOT + MAN[v])) { if (w === "line") { g.strokeStyle = line; g.lineWidth = 1.6; g.stroke(p); } else { g.fillStyle = w === "cut" ? line : fill; g.fill(p); } } g.restore(); };
const suit = (g, n, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.translate(-12, -12); g.fillStyle = c; for (const [p] of paths(SUIT[n])) g.fill(p); g.restore(); };
const rr = (g, x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); }, txt = (g, t, x, y, s, c, a = "center", f = '"Bricolage Grotesque",sans-serif', w = 800) => { g.font = w + " " + s + "px " + f; g.textAlign = a; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(t, x, y); };
const grain = (g, w, h, c, n = 60) => { g.fillStyle = c; g.fillRect(-4, -4, w + 8, h + 8); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,.07)" : "rgba(255,225,180,.05)"; g.fillRect(-4, ((i * 37) % 101) / 101 * h, w + 8, 1 + (i % 3)); } };
/** A board as it lies on the table, its frame round it. a, b: the two kinds of square. */
const board = (a, b) => (g, w, h) => { grain(g, w, h, "#3B1F14"); const m = w * 0.055, s = (w - 2 * m) / 8; g.fillStyle = BRASS; g.fillRect(m - 3, m - 3, 8 * s + 6, 8 * s + 6); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? a : b; g.fillRect(m + c * s, m + r * s, s + 0.5, s + 0.5); } };
const cardFace = (r, n) => (g, w, h) => { const red = n === 1 || n === 2, c = red ? "#C8372F" : INK; rr(g, 0, 0, w, h, w * 0.1, r === "8" ? "#FFF0C2" : "#FFFDF6"); if (r === "8") { g.strokeStyle = "#E7A92B"; g.lineWidth = w * 0.06; g.beginPath(); g.roundRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08, w * 0.08); g.stroke(); } txt(g, r, w * 0.24, h * 0.15, w * 0.32, c); suit(g, n, w * 0.24, h * 0.35, w * 0.22, c); suit(g, n, w * 0.62, h * 0.68, w * 0.52, c); };
const cardBack = (g, w, h) => { rr(g, 0, 0, w, h, w * 0.1, "#F7F1E3"); rr(g, w * 0.07, w * 0.07, w * 0.86, h - w * 0.14, w * 0.07, "#143A80"); g.strokeStyle = "#F2C66B"; g.lineWidth = w * 0.035; g.lineCap = "round"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.25, 0, TAU); g.moveTo(w / 2, h / 2 - w * 0.18); g.lineTo(w / 2, h / 2 + w * 0.17); g.moveTo(w * 0.4, h / 2 - w * 0.07); g.lineTo(w * 0.6, h / 2 - w * 0.07); g.moveTo(w * 0.35, h / 2 + w * 0.05); g.quadraticCurveTo(w * 0.37, h / 2 + w * 0.18, w / 2, h / 2 + w * 0.17); g.quadraticCurveTo(w * 0.63, h / 2 + w * 0.18, w * 0.65, h / 2 + w * 0.05); g.stroke(); };
/** The rack from the front, part way through a game. on: { "column,row": 0 or 1 }, row 0 at the bottom. */
const RACK = { "0,0": 1, "1,0": 0, "2,0": 1, "3,0": 0, "4,0": 0, "5,0": 1, "2,1": 0, "3,1": 1, "4,1": 1, "5,1": 0, "3,2": 0, "4,2": 0, "3,3": 1, "6,0": 0 };
const rack = (g, w, h) => { grain(g, w, h, "#A86B38"); g.strokeStyle = "#E8B65A"; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); const u = (w - 24) / 7; for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { const x = 12 + (c + 0.5) * u, y = h - 12 - (r + 0.5) * ((h - 24) / 6), v = RACK[c + "," + r]; g.beginPath(); g.arc(x, y, u * 0.41, 0, TAU); g.fillStyle = v == null ? "#1A0D08" : v ? TEAL : GOLD; g.fill(); g.strokeStyle = "#6E3F1F"; g.lineWidth = 3; g.stroke(); if (v != null) { g.beginPath(); g.arc(x, y, u * 0.25, 0, TAU); g.strokeStyle = v ? "#0F7D6C" : "#BF7C0E"; g.stroke(); } } };
/** The end of a game's box, on a shelf. */
const spine = (t, a, b, pic) => (g, w, h) => { g.fillStyle = a; g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = b; g.fillRect(-4, h * 0.8, w + 8, h * 0.08); g.fillRect(-4, h * 0.08, w + 8, h * 0.05); let s = h * 0.44; g.font = "800 " + s + 'px "Bricolage Grotesque",sans-serif'; s *= Math.min(1, (w - h * 1.15) / g.measureText(t).width); txt(g, t, h * 0.92 + (w - h) / 2, h * 0.47, s, "#FFFFFF"); pic(g, h * 0.5, h * 0.46, h); };
const SPINES = [
    ["CHESS", "#1E3A66", BRASS, (g, x, y, h) => man(g, 2, x, y, h / 58, "#FFF6E0", "#1E3A66")], ["CHECKERS", "#A83A2A", IVORY, (g, x, y, h) => { for (const [d, c] of [[0.1, "#5E1B12"], [0, IVORY]]) { g.beginPath(); g.arc(x, y + d * h, h * 0.26, 0, TAU); g.fillStyle = c; g.fill(); } }], ["FOUR IN A ROW", "#17655C", GOLD, (g, x, y, h) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - h * 0.22 + (i % 2) * h * 0.44, y - h * 0.2 + (i >> 1) * h * 0.4, h * 0.17, 0, TAU); g.fillStyle = i % 3 ? GOLD : "#8FF0DA"; g.fill(); } }], ["CRAZY EIGHTS", "#4A2E6B", "#F2C66B", (g, x, y, h) => suit(g, 2, x, y, h * 0.62, "#FF8A7A")],
    ["DOMINOES", "#23262F", "#D8DDE6", (g, x, y, h) => { rr(g, x - h * 0.17, y - h * 0.32, h * 0.34, h * 0.64, h * 0.06, "#F7F1E3"); for (const [a, b] of [[0, -0.17], [-0.08, 0.1], [0.08, 0.24]]) { g.beginPath(); g.arc(x + a * h, y + b * h, h * 0.045, 0, TAU); g.fillStyle = "#23262F"; g.fill(); } }], ["BACKGAMMON", "#6B4A1E", "#FFE9BE", (g, x, y, h) => { g.fillStyle = "#FFE9BE"; g.beginPath(); g.moveTo(x - h * 0.2, y + h * 0.28); g.lineTo(x, y - h * 0.3); g.lineTo(x + h * 0.2, y + h * 0.28); g.fill(); }], ["MANCALA", "#7A3E52", "#F2C66B", (g, x, y, h) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.26) * h * 0.18, y + Math.sin(i * 1.26) * h * 0.18, h * 0.1, 0, TAU); g.fillStyle = ["#8FD8FF", "#FFD166", "#9BE26B", "#FF9F9F", "#fff"][i]; g.fill(); } }], ["GO", "#2F4A2E", "#E6CFA4", (g, x, y, h) => { for (const [a, c] of [[-0.12, "#0E1118"], [0.13, "#fff"]]) { g.beginPath(); g.arc(x + a * h, y, h * 0.2, 0, TAU); g.fillStyle = c; g.fill(); } }],
];
/** A framed picture: a piece on a soft ground, in the room's colors. */
const print = (bg, hi, draw) => (g, w, h) => { const q = g.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.5, w * 0.85); q.addColorStop(0, hi); q.addColorStop(1, bg); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); draw(g, w, h); };
export function denArt(sh) {
    const R = { chess: sh.put(300, 300, board("#4C7A86", "#EAD9B8")), checkers: sh.put(300, 300, board("#1B3155", "#E6CFA4")), rack: sh.put(300, 262, rack), back: sh.put(80, 112, cardBack), cards: [["8", 2], ["K", 1], ["5", 0], ["Q", 3], ["A", 2], ["9", 1], ["J", 0], ["3", 3]].map(([r, n]) => sh.put(80, 112, cardFace(r, n))), spines: SPINES.map((s) => sh.put(232, 58, spine(...s))) };
    R.knight = sh.put(190, 240, print("#0E2C4A", "#2F6E86", (g, w, h) => man(g, 2, w / 2, h * 0.52, w / 52, "#FFF1D0", "#1D4A60"))); R.queen = sh.put(190, 240, print("#5A2318", "#B45A38", (g, w, h) => man(g, 5, w / 2, h * 0.52, w / 52, "#FFE7B0", "#7E3A24")));
    R.hands = sh.put(330, 200, print("#0B3A3C", "#1F7470", (g, w, h) => { [["10", 3], ["J", 1], ["8", 2], ["A", 0]].forEach(([r, n], i) => { g.save(); g.translate(w / 2 + (i - 1.5) * 48, h * 0.62 + Math.abs(i - 1.5) * 8); g.rotate((i - 1.5) * 0.2); g.translate(-40, -58); cardFace(r, n)(g, 80, 112); g.restore(); }); }));
    R.rules = sh.put(300, 200, (g, w, h) => { grain(g, w, h, "#1B2A33", 24); txt(g, "Tonight's tables", w / 2, 34, 30, "#FFE3A3"); [["Chess", "#EAD9B8"], ["Checkers", "#FF9B80"], ["Four in a Row", "#8FF0DA"], ["Crazy Eights", "#FFD25E"]].forEach(([t, c], i) => txt(g, t, w / 2, 76 + i * 33, 25, c, "center", '"Instrument Sans",sans-serif', 700)); });
    return R;
}

export function makeDen(x) {
    const { b, C, put, bar, lamps, bulbs, R } = x, W0 = X + WALL, X0 = W0 + 2, X1 = EAST, Z0 = b.z0, Z1 = b.z1, xm = (W0 + X1) / 2, zm = (b.o0 + b.o1) / 2, art = [], warm = rgb("#FFC27A"), fireC = rgb("#FF8A3C"), brass = rgb("#E2A84C"), oak = rgb("#96582C"), walnut = rgb("#7A3F1C"), deep = rgb("#3A2116"), plaster = rgb("#1C4A4A"), group = rgb(b.c);
    let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, vary = (c, k = 0.22) => mul(c, 1 - k / 2 + k * rnd()), lampAt = (a, k = 1, reach = 74) => { lamps.push({ a, c: warm, r: reach, k }); };

    /* ---------- the shell: planks, wainscot, beams, three tall windows ---------- */
    const WIN = { y0: 58, y1: 196, at: [[Z0 + 34, Z0 + 124], [Z0 + 134, Z1 - 134], [Z1 - 124, Z1 - 34]] };
    {
        const f = flat(), g = flat();
        for (let z = Z0; z < Z1 - 0.1; z += 14.5) { let a = X0 - 20 * ((z / 14.5) % 3); while (a < X1) { const e = a + 92 + rnd() * 50, p = Math.max(X0, a), q = Math.min(X1, e); if (q > p) g.quad([p + 0.4, 0.42, z + 14.1], [q - 0.4, 0.42, z + 14.1], [q - 0.4, 0.42, z + 0.4], [p + 0.4, 0.42, z + 0.4], vary(rgb("#8A5330"), 0.42), { out: [0, 1, 0] }); a = e; } }
        g.quad([X0, 0.36, Z1], [X1, 0.36, Z1], [X1, 0.36, Z0], [X0, 0.36, Z0], mul(deep, 0.5), { out: [0, 1, 0] }); put("cloth", g.done());
        // the ceiling: dark boards and four beams
        for (let q = X0; q < X1; q += 36) f.quad([q, TOP - 6, Z0], [Math.min(X1, q + 35), TOP - 6, Z0], [Math.min(X1, q + 35), TOP - 6, Z1], [q, TOP - 6, Z1], vary(mul(walnut, 0.5), 0.3), { out: [0, -1, 0] });
        for (let i = 0; i < 4; i++) { const z = Z0 + ((i + 0.5) * (Z1 - Z0)) / 4; block(f, X0, TOP - 26, z - 8, X1, TOP - 6, z + 8, (a, y) => mul(walnut, y > TOP - 20 ? 0.62 : 0.85)); }
        /** A wall of upright planks. M(u, y, d): along it, up, out from it. holes: [from, to] where the windows are. */
        const wall = (M, u0, u1, out, holes = []) => {
            const Q = (a, e, y0, y1, d, c) => f.quad(M(a, y0, d), M(e, y0, d), M(e, y1, d), M(a, y1, d), c, { out });
            for (let u = u0; u < u1 - 0.1; u += 15) { const e = Math.min(u1, u + 15), c = vary(oak, 0.3), m = (u + e) / 2, h = holes.find(([p, q]) => m > p && m < q), low = [mul(c, 0.5), mul(c, 0.5), mul(c, 0.86), mul(c, 0.86)]; Q(u + 0.5, e - 0.5, 0, h ? WIN.y0 : 74, 1.6, low); const p = vary(plaster, 0.1); if (!h) Q(u, e, 78, TOP - 6, 0.4, [p, p, mul(p, 0.8), mul(p, 0.8)]); else Q(u, e, WIN.y1, TOP - 6, 0.4, mul(p, 0.85)); }
            Q(u0, u1, 0, h0(holes), 0.2, mul(deep, 0.4)); const rail = (y0, y1, d, c, a = u0, e = u1) => { Q(a, e, y0, y1, d, c); f.quad(M(a, y1, 0), M(e, y1, 0), M(e, y1, d), M(a, y1, d), light(c, 0.12), { out: [0, 1, 0] }); f.quad(M(a, y0, 0), M(e, y0, 0), M(e, y0, d), M(a, y0, d), mul(c, 0.5), { out: [0, -1, 0] }); };
            rail(0, 10, 3.4, mul(walnut, 0.9)); let p = u0; for (const [a, e] of [...holes, [u1, u1]]) { if (a > p) rail(73, 79, 4.4, mul(walnut, 1.10), p, a); p = e; } rail(TOP - 20, TOP - 12, 5, mul(walnut, 0.85));
        }, h0 = (holes) => (holes.length ? WIN.y0 : 74);
        wall((u, y, d) => [X1 - d, y, u], Z0, Z1, [-1, 0, 0], WIN.at); wall((u, y, d) => [u, y, Z0 + d], X0, X1, [0, 0, 1]); wall((u, y, d) => [u, y, Z1 - d], X0, X1, [0, 0, -1]); wall((u, y, d) => [X0 + d, y, u], Z0, b.o0 - 7, [1, 0, 0]); wall((u, y, d) => [X0 + d, y, u], b.o1 + 7, Z1, [1, 0, 0]);
        f.quad([X0 + 1, OPEN_Y + 7, b.o0 - 7], [X0 + 1, OPEN_Y + 7, b.o1 + 7], [X0 + 1, TOP, b.o1 + 7], [X0 + 1, TOP, b.o0 - 7], mul(plaster, 0.8), { out: [1, 0, 0] });
        for (const [a, e] of WIN.at) {   // each window: a deep frame, a sill to put things on, glazing bars; the night is really out there
            const wood = mul(walnut, 1.08); block(f, X1 - 7, WIN.y0 - 7, a - 7, X1 + 3, WIN.y0, e + 7, wood); block(f, X1 - 12, WIN.y0 - 3, a - 9, X1 + 2, WIN.y0 + 1, e + 9, mul(walnut, 1.22)); block(f, X1 - 6, WIN.y1, a - 7, X1 + 3, WIN.y1 + 8, e + 7, wood); for (const z of [a - 7, e]) block(f, X1 - 6, WIN.y0, z, X1 + 3, WIN.y1, z + 7, wood);
            const n = Math.round((e - a) / 32); for (let i = 1; i < n; i++) { const z = a + ((e - a) * i) / n; block(f, X1 - 3, WIN.y0, z - 1.3, X1 + 1, WIN.y1, z + 1.3, wood); } for (const y of [WIN.y0 + 46, WIN.y0 + 92]) block(f, X1 - 3, y - 1.3, a, X1 + 1, y + 1.3, e, wood);
        }
        put("cloth", f.done());
    }
    /* ---------- light: a brass lamp over every table, the fire, and the opening's own glow ---------- */
    const hang = (px, pz, y = 196, R0 = 22) => {
        put("metal", lathe([px, y, pz], [[R0, 0], [R0 + 1, 1.6], [R0 * 0.86, 9], [R0 * 0.5, 17], [6, 21], [2.4, 24]], (u, v) => tint(brass, rgb("#5A3512"), 0.12 + 0.5 * (1 - v) * 0.4), { nu: 20 })); put("glow", lathe([px, y, pz], [[0, -4], [R0 * 0.5, -3], [R0 * 0.9, 0.6]], (u, v) => light(warm, 0.55 - 0.4 * v), { nu: 18 })); put("glow", ring([px, y + 0.8, pz], WORLD, R0 + 0.6, 0.9, group, { nu: 4, nv: 28 })); bar([px, y + 22, pz], [px, TOP - 6, pz], 0.8, mul(brass, 0.6), "metal", 5);
        bulbs.push([px, y - 5, pz, 130, mul(warm, 0.3)]); lampAt([px, y - 8, pz], 1.35, 62);
    };

    /* ---------- the tables ---------- */
    const Y = TABLE_Y, at = (id) => STOPS.find((s) => s.id === id), wood = (k = 1) => (a, y) => mul(mul(walnut, 1.08), k * (0.45 + 0.55 * smooth(y / Y)));
    /** The boards a square table's top is made of. */
    const boards = (K, w, d) => { const q = flat(), n = Math.round(d / 9); for (let i = 0; i < n; i++) { const z0 = -d / 2 + 2.4 + ((d - 4.8) * i) / n, z1 = -d / 2 + 2.4 + ((d - 4.8) * (i + 1)) / n, cut = -w / 2 + 2.4 + (w - 4.8) * (0.25 + 0.5 * rnd()); for (const [a, e] of [[-w / 2 + 2.4, cut], [cut, w / 2 - 2.4]]) q.quad([a + 0.15, Y + 0.06, z1 - 0.15], [e - 0.15, Y + 0.06, z1 - 0.15], [e - 0.15, Y + 0.06, z0 + 0.15], [a + 0.15, Y + 0.06, z0 + 0.15], vary(rgb("#8A4A22"), 0.5), { out: [0, 1, 0] }); } K.put("cloth", q); };
    const leg = (K, px, pz) => K.put("cloth", lathe([px, 0, pz], [[2.6, 0], [3.4, 3], [2.2, 7], [3.6, 16], [2.4, 22], [3.4, 34], [3.4, Y - 5]], (u, v) => mul(mul(walnut, 1.06), 0.4 + 0.6 * v), { nu: 8 }));
    /** A round stool with a padded seat, or with back: 1 a chair. */
    const stool = (K, px, pz, turn, col, back = 0) => {
        const f = turned(WORLD, [0, turn, 0]), P = (q, o = [0, 0, 0], F = WORLD) => K.put("cloth", place(place(q.done ? q.done() : q, o, F), [0, 0, 0], f), [px, 0, pz]); for (const [a, c] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) P(tube([[a * 1.15, 0, c * 1.15], [a * 0.85, 27, c * 0.85]], 1.5, (u, v) => mul(walnut, 0.45 + 0.5 * v), { nu: 6, nv: 2 })); P(ring([0, 11, 0], WORLD, 10.6, 0.9, mul(walnut, 0.7), { nu: 5, nv: 16 }));
        P(lathe([0, 27, 0], [[12.6, 0], [13.4, 1.4], [13.4, 3], [12.4, 5.2], [8, 6.6], [0, 7]], (u, v) => (v < 0.35 ? mul(walnut, 0.8) : mul(col, 0.7 + 0.45 * v)), { nu: 20 })); if (back) { for (const a of [-9, 0, 9]) P(tube([[a, 31, -11], [a * 1.06, 64, -15]], 1.1, mul(walnut, 0.9), { nu: 5, nv: 1 })); P(pad(29, 11, 4, 5, (a, y) => mul(mul(walnut, 1.13), 0.8 + 0.02 * y)), [0, 66, -17], turned(WORLD, [-8, 0, 0])); }
    };
    const piece = (K, v, px, pz, lt, F) => {   // a small turned man: what it is shows in its height and its top
        const c = lt ? rgb("#F6E3BC") : rgb("#262D42"), H = [0, 5.2, 7, 7.4, 6.4, 9, 10][v], w = [0, 1.7, 2, 1.9, 2.1, 2.2, 2.3][v], sh = (u, q) => mul(c, 0.62 + 0.5 * q); K.put("gloss", lathe([px, Y + 1.6, pz], v === 4 ? [[w, 0], [w, 0.8], [w * 0.6, 1.8], [w * 0.62, H - 2.2], [w * 0.95, H - 2], [w * 0.95, H], [0, H]] : [[w, 0], [w, 0.8], [w * 0.5, 2], [w * 0.36, H * 0.62], [w * 0.7, H * 0.66], [w * (v === 1 ? 0.62 : 0.56), H * 0.8], [w * (v >= 5 ? 0.86 : 0.4), H * 0.93], [0, H]], sh, { nu: 8 }));
        if (v === 2) K.put("gloss", G.ell([px, Y + 1.6 + H * 0.86, pz + (lt ? -1 : 1) * 0.9], [0.95, 1.4, 2.1], c, { nu: 6, nv: 5 })); if (v === 6) { const q = flat(); block(q, px - 0.3, Y + H + 1.2, pz - 0.3, px + 0.3, Y + H + 3.6, pz + 0.3, c); block(q, px - 0.95, Y + H + 2.1, pz - 0.3, px + 0.95, Y + H + 2.7, pz + 0.3, c); K.put("cloth", q); }
    };
    const lie = (K, uv, px, pz, w, h, y, turn = 0) => { const F = turned(WORLD, [0, turn, 0]); K.pic(uv, [px, y, pz], w, h, [1, 0.96, 0.88], [F[0], [-F[2][0], -F[2][1], -F[2][2]], [0, 1, 0]]); };   // flat on the table, its top away from you when turn is 0
    const A = at("chess"), B2 = at("checkers");
    if (A || B2) {   // the long table: chess at one end, checkers at the other
        const s = A || B2, mid = A && B2 ? { x: s.x, z: (A.z + B2.z) / 2 } : s, K = stand(mid, s.yaw, { put, signs: art, lit: [] }), L = 176, D = 54, q = flat(); block(q, -L / 2 + 6, Y - 9, -D / 2 + 5, L / 2 - 6, Y - 3, D / 2 - 5, wood(0.8)); K.put("cloth", q); K.put("cloth", slab(L, D, 3.4, 5, (a, c, z) => mul(mul(walnut, 1.16), z > 2.6 ? 0.95 + 0.1 * Math.sin(c * 1.7 + a * 0.05) : 0.6), 0.9, 4), [0, Y - 3.4, 0], UP); K.put("metal", edge(L, D, 5, 0, 1.7, 0.7, brass, 4, 4), [0, Y - 3.4, 0], UP); boards(K, L, D); for (const a of [-L / 2 + 12, 0, L / 2 - 12]) for (const c of [-D / 2 + 10, D / 2 - 10]) leg(K, a, c);
        for (const [t, id] of [[A, "chess"], [B2, "checkers"]]) {
            if (!t) continue; const K2 = stand(t, t.yaw, { put, signs: art, lit: [] }), S = 40, k = flat(); block(k, -S / 2, Y, -S / 2, S / 2, Y + 1.5, S / 2, mul(deep, 0.9)); K2.put("cloth", k); lie(K2, R[id], 0, 0, S, S, Y + 1.56); const sq = (S * 0.89) / 8, p = (c, w) => [(c - 3.5) * sq, (w - 3.5) * sq];
            if (id === "chess") { const back = [4, 2, 3, 5, 6, 3, 2, 4]; for (let c = 0; c < 8; c++) { piece(K2, back[c], ...p(c, 0), 0); piece(K2, back[c], ...p(c, 7), 1); if (c !== 4) piece(K2, 1, ...p(c, 6), 1); if (c !== 3) piece(K2, 1, ...p(c, 1), 0); } piece(K2, 1, ...p(4, 4), 1); piece(K2, 1, ...p(3, 3), 0); }
            else for (let w = 0; w < 8; w++) for (let c = 0; c < 8; c++) { if ((w + c) % 2 === 0 || (w > 2 && w < 5)) continue; const lt = w < 3, [a, d] = p(c, w), col = rgb(lt ? IVORY : CORAL); K2.put("gloss", lathe([a, Y + 1.6, d], [[1.85, 0], [1.9, 0.9], [1.6, 1.25], [1.2, 1.05], [0, 1.05]], (u, v) => mul(col, v < 0.3 ? 0.6 : 1), { nu: 10 })); }
            stool(K2, 0, 41, 0, rgb(id === "chess" ? "#2D6E86" : "#C9553C")); stool(K2, 0, -43, 0, rgb(id === "chess" ? "#2D6E86" : "#C9553C"), 1); const w = t.x, z = t.z; hang(w, z, 190);
        }
        const q2 = flat(), F = stand(mid, s.yaw, { put, signs: art, lit: [] }), rug = (a, c, y, k) => q2.quad([-a, y, c], [a, y, c], [a, y, -c], [-a, y, -c], k, { out: [0, 1, 0] }); rug(122, 74, 0.6, rgb("#8E3B2B")); rug(117, 69, 0.7, rgb("#E2B063")); rug(113, 65, 0.8, rgb("#1D3F5E")); rug(100, 52, 0.9, rgb("#24506F")); F.put("cloth", q2);
    }
    const fo = at("four");
    if (fo) {   // the rack stands on a table of its own
        const K = stand(fo, fo.yaw, { put, signs: art, lit: [] }), w = 72, d = 50, q = flat(); block(q, -w / 2 + 5, Y - 9, -d / 2 + 5, w / 2 - 5, Y - 3, d / 2 - 5, wood(0.8)); K.put("cloth", slab(w, d, 3.4, 5, (a, c, z) => mul(mul(walnut, 1.16), z > 2.6 ? 1 : 0.6), 0.9, 4), [0, Y - 3.4, 0], UP); K.put("metal", edge(w, d, 5, 0, 1.7, 0.7, brass, 4, 4), [0, Y - 3.4, 0], UP); boards(K, w, d); for (const a of [-w / 2 + 9, w / 2 - 9]) for (const c of [-d / 2 + 9, d / 2 - 9]) leg(K, a, c);
        const o = 27, H = 34, yb = Y + 3; block(q, -o, yb - 1.4, -2.6, o, yb + H - 1.4, 2.6, (a, y) => mul(rgb("#A86B38"), 0.7 + 0.3 * smooth((y - Y) / 30))); for (const s of [1, -1]) { block(q, s * o - 2, Y, -9, s * o + 2, Y + 3, 9, rgb("#7B4625")); block(q, s * (o + 1.4) - 1.4, Y, -3.4, s * (o + 1.4) + 1.4, yb + H + 1, 3.4, rgb("#7B4625")); } K.put("cloth", q); for (const s of [1, -1]) K.pic(R.rack, [0, yb + H / 2 - 1.4, s * 2.75], 54, 34, [1, 0.96, 0.9], s > 0 ? WORLD : [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]);
        for (const [a, c, n, k] of [[-20, 17, 5, GOLD], [-13, 20, 3, GOLD], [20, -16, 4, TEAL], [13, -19, 6, TEAL], [22, 18, 1, TEAL]]) for (let i = 0; i < n; i++) K.put("gloss", lathe([a + (i % 2) * 0.5, Y + i * 1.3, c], [[3, 0], [3, 1.1], [2.4, 1.25], [0, 1.1]], mul(rgb(k), 0.8 + 0.05 * i), { nu: 12 }));
        stool(K, 0, 41, 0, rgb("#D99A2B")); stool(K, 0, -43, 0, rgb("#2B9C8A"), 1); hang(fo.x, fo.z, 194);
    }
    const ei = at("eights");
    if (ei) {   // a round table with a green top, four seats, a game on it
        const K = stand(ei, ei.yaw, { put, signs: art, lit: [] }), Rr = 33; K.put("cloth", lathe([0, 0, 0], [[15, 0], [15, 2.4], [6, 5], [4.4, 14], [6.6, 24], [4.6, 34], [12, Y - 4], [Rr - 2, Y - 3.6]], (u, v) => mul(mul(walnut, 1.08), 0.42 + 0.5 * v), { nu: 18 })); K.put("cloth", lathe([0, Y - 3.6, 0], [[Rr, 0], [Rr + 1.4, 1.4], [Rr + 1, 3.6], [Rr - 3.4, 3.9], [Rr - 3.4, 3.3], [0, 3.3]], (u, v, p) => (Math.hypot(p[0], p[2]) < Rr - 3 ? rgb("#1C6A64") : mul(walnut, 1.19)), { nu: 40 })); K.put("metal", ring([0, Y + 0.3, 0], WORLD, Rr - 2.6, 0.45, brass, { nu: 4, nv: 40 }));
        const y = Y - 0.2, w = 7.4, h = 10.4; [[24, 0], [24, 180]].forEach(([d0, turn], j) => { for (let i = 0; i < 5; i++) { const a = (turn + (i - 2) * 15) * D2R, px = Math.sin(a) * d0, pz = Math.cos(a) * d0; lie(K, j ? R.back : R.cards[i + 1], px, pz, w, h, y + 0.12 + i * 0.12, turn + (i - 2) * 15); } }); const p = flat(); block(p, -9.4, y, -h / 2, -2, y + 2.6, h / 2, (a, yy) => mul(rgb("#F0E8D6"), 0.75 + 0.06 * (yy - y))); K.put("cloth", p); lie(K, R.back, -5.7, 0, w, h, y + 2.66); lie(K, R.cards[5], 5.4, 0.4, w, h, y + 0.1, -9); lie(K, R.cards[0], 5.6, 0, w, h, y + 0.24, 4);
        for (const [a, col] of [[0, "#1C6A64"], [90, "#B4482F"], [180, "#1C6A64"], [270, "#B4482F"]]) stool(K, Math.sin(a * D2R) * 45, Math.cos(a * D2R) * 45, a, rgb(col)); hang(ei.x, ei.z, 194, 25); const q2 = flat(), disc = (r0, yy, k) => { for (let i = 0; i < 40; i++) { const P = (n) => [r0 * Math.sin((n / 40) * TAU), yy, r0 * Math.cos((n / 40) * TAU)]; q2.quad([0, yy, 0], P(i), P(i + 1), [0, yy, 0], k, { out: [0, 1, 0] }); } }; disc(66, 0.6, rgb("#C98A3E")); disc(63, 0.7, rgb("#5E2A22")); disc(50, 0.8, rgb("#7A3529")); K.put("cloth", q2);
    }

    /* ---------- round the walls ---------- */
    const frame = (px, y, pz, yaw, uv, w, h) => { const K = stand({ x: px, z: pz }, yaw, { put, signs: art, lit: [] }), q = flat(), k = light(brass, 0.02); q.box(-w / 2 - 3, y - h / 2 - 3, 0, w / 2 + 3, y - h / 2, 3, k); q.box(-w / 2 - 3, y + h / 2, 0, w / 2 + 3, y + h / 2 + 3, 3, k); q.box(-w / 2 - 3, y - h / 2, 0, -w / 2, y + h / 2, 3, k); q.box(w / 2, y - h / 2, 0, w / 2 + 3, y + h / 2, 3, k); K.put("cloth", q); K.pic(uv, [0, y, 1], w, h, [0.96, 0.92, 0.86]); return K; };
    {   // the north wall: shelves of games either side of a picture
        for (const [cx, w, first] of [[W0 + 62, 96, 0], [X1 - 74, 112, 3]]) {
            const K = stand({ x: cx, z: Z0 + 2 }, 0, { put, signs: art, lit: [] }), q = flat(), h = 178, d = 24, c = mul(walnut, 1.13); block(q, -w / 2, 0, 0, w / 2, h, 2, mul(deep, 0.75)); for (const s of [1, -1]) block(q, s * (w / 2) - 2, 0, 0, s * (w / 2) + 2, h + 4, d, (a, y) => mul(c, 0.55 + 0.45 * smooth(y / 80))); block(q, -w / 2 - 4, h, 0, w / 2 + 4, h + 5, d + 3, mul(walnut, 1.22)); block(q, -w / 2, 0, 0, w / 2, 9, d - 1, mul(c, 0.7)); let n = first;
            for (let i = 0; i < 4; i++) { const y = 9 + i * 42; if (i) block(q, -w / 2, y - 2.4, 0, w / 2, y, d - 1, c); K.put("glow", tube([[-w / 2 + 4, y + 38.4, 4], [w / 2 - 4, y + 38.4, 4]], 0.5, mul(warm, 0.9), { nu: 4, nv: 1, caps: false })); let yy = y; const boxes = i === 3 ? 1 : 2 + ((i + first) % 2); for (let j = 0; j < boxes; j++) { const bw = Math.min(w - 10, 62 + 12 * rnd()), bh = bw / 4 * 0.86, bx = (rnd() - 0.5) * (w - 8 - bw), uv = R.spines[n++ % R.spines.length]; if (yy + bh > y + 38) break; const col = rgb(SPINES[(n - 1) % SPINES.length][1]); block(q, bx - bw / 2, yy, 3, bx + bw / 2, yy + bh, d - 3.4, mul(col, 0.8)); K.pic(uv, [bx, yy + bh / 2, d - 3.3], bw, bh, [0.94, 0.9, 0.84]); yy += bh; }
                if (yy < y + 24) { const px = (rnd() - 0.5) * (w - 40), v = [2, 5, 6, 4][(i + first) % 4]; K.put("gloss", lathe([px, yy, 12], v === 4 ? [[4, 0], [4, 2], [2.6, 4], [2.6, 11], [4, 11.5], [4, 15], [0, 15]] : [[4, 0], [4, 2], [2, 4], [1.5, 10], [2.8, 10.8], [2.3, 13.4], [3.2, 15.5], [0, 17]], (u, k) => mul(i % 2 ? rgb("#F6E3BC") : brass, 0.6 + 0.5 * k), { nu: 10 })); } }
            K.put("cloth", q); lamps.push({ a: [cx - w / 2, 150, Z0 + 30], b: [cx + w / 2, 150, Z0 + 30], c: warm, r: 30, k: 0.5 });
        }
        frame(xm - 8, 132, Z0 + 2, 0, R.hands, 118, 72); lamps.push({ a: [xm - 40, 176, Z0 + 14], b: [xm + 24, 176, Z0 + 14], c: warm, r: 24, k: 0.7 }); put("metal", tube([[xm - 38, 176, Z0 + 12], [xm + 22, 176, Z0 + 12]], 1.8, brass, { nu: 6, nv: 1 }));
    }
    const H = { x: ei ? ei.x + 4 : xm - 60, z: Z1 - 2 };
    {   // the south wall: the hearth, facing whoever plays cards
        const K = stand(H, 180, { put, signs: art, lit: [] }), q = flat(), brick = (x0, y0, x1, y1, z0, z1) => { for (let y = y0, i = 0; y < y1 - 0.1; y += 7, i++) for (let a = x0 - (i % 2) * 8; a < x1; a += 16) { const p = Math.max(x0, a), e = Math.min(x1, a + 15.2); if (e - p > 1) block(q, p, y, z0, e, Math.min(y1, y + 6.3), z1, vary(rgb("#8C4A38"), 0.34)); } block(q, x0, y0, z0, x1, y1, z1 - 0.7, mul(rgb("#5B463C"), 0.6)); };
        brick(-58, 0, -34, 84, 0, 26); brick(34, 0, 58, 84, 0, 26); brick(-34, 60, 34, 84, 0, 26); block(q, -34, 0, 0, 34, 60, 1, rgb("#1A0E0A")); block(q, -66, 0, 24, 66, 3.4, 48, rgb("#5C5A60")); block(q, -66, 84, -1, 66, 91, 33, mul(walnut, 1.19)); block(q, -60, 80, -1, 60, 84, 29, walnut); brick(-40, 91, 40, 292, 0, 12); K.put("cloth", q);
        for (const [a, y, z, t] of [[-10, 6, 12, 12], [11, 6, 13, -10], [0, 11, 11, 4]]) K.put("cloth", tube([[a - 17, y, z - t / 4], [a + 17, y + 1, z + t / 4]], 3.6, (u, v) => mul(rgb("#6A3A20"), 0.6 + 0.4 * Math.abs(2 * v - 1)), { nu: 7, nv: 2 })); K.put("glow", lathe([0, 4, 11], [[22, 0], [14, 2], [0, 3]], (u, v) => tint(fireC, rgb("#FFE08A"), v), { nu: 14, rz: 0.4 }));
        frameOn(K, R.knight, -0, 150, 52, 66, 12.4); for (const [a, v] of [[-46, 6], [46, 5]]) K.put("metal", lathe([a, 91, 15], v === 6 ? [[6, 0], [6, 2.4], [3, 5], [2.3, 15], [4.6, 16.4], [3.6, 21], [5, 25], [0, 27], [0.8, 30], [0, 32]] : [[6, 0], [6, 2.4], [3, 5], [2.3, 14], [4.4, 15.4], [3.4, 20], [5.2, 24], [0, 23], [1.4, 25], [0, 27]], (u, k) => mul(brass, 0.6 + 0.5 * k), { nu: 12 }));
        const g0 = (a, y, z) => G.at(K.O, K.F, a, y, z); lamps.push({ a: g0(0, 22, 30), c: fireC, r: 58, k: 1.9 }, { a: g0(0, 170, 26), c: warm, r: 22, k: 0.7 }); bulbs.push([...g0(0, 24, 22), 190, mul(fireC, 0.42)]);
        for (const [a, c] of [[86, 1]]) { const q3 = flat(); for (let i = 0; i < 6; i++) block(q3, a - 12 + (i % 3) * 8, 2 + Math.floor(i / 3) * 7, 5, a - 5 + (i % 3) * 8, 8.4 + Math.floor(i / 3) * 7, 27, vary(rgb("#8A5A34"), 0.4)); K.put("cloth", q3); }
    }
    function frameOn(K, uv, a, y, w, h, z) { const q = flat(); q.box(a - w / 2 - 3, y - h / 2 - 3, z, a + w / 2 + 3, y + h / 2 + 3, z + 2, brass); K.put("cloth", q); K.pic(uv, [a, y, z + 2.4], w, h, [0.96, 0.92, 0.86]); }
    frame(X1 - 66, 140, Z1 - 2, 180, R.queen, 50, 63); lampAt([X1 - 66, 186, Z1 - 18], 0.6, 22);
    if (b.o0 - Z0 > 60) { frame(X0, 138, (Z0 + b.o0 - 7) / 2, 90, R.rules, 60, 40); lampAt([X0 + 16, 172, (Z0 + b.o0) / 2], 0.6, 22); }
    {   // a deep chair in the corner by the windows, and a lamp to read the rules by
        const K = stand({ x: X1 - 56, z: Z1 - 52 }, -132, { put, signs: art, lit: [] }), hide = rgb("#7A2F22"), soft = (k) => (a, c, z) => mul(hide, k * (0.8 + 0.05 * z)); K.put("cloth", pad(44, 40, 12, 9, soft(1)), [0, 14, 2], UP); K.put("cloth", pad(46, 46, 12, 11, soft(0.9)), [0, 40, -22], turned(WORLD, [-10, 0, 0])); for (const s of [1, -1]) { K.put("cloth", slab(9, 40, 22, 4, soft(0.72), 0.8, 3), [s * 24, 10, 2], UP); K.put("cloth", pad(13, 44, 8, 6, soft(1)), [s * 24, 31, 2], UP); } const q = flat(); block(q, -26, 0, -20, 26, 14, 20, mul(walnut, 0.7)); K.put("cloth", q);
        const L = [X1 - 24, Z1 - 96]; put("metal", tube([[L[0], 0, L[1]], [L[0], 128, L[1]]], 1.2, brass, { nu: 6, nv: 1 })); put("metal", lathe([L[0], 0, L[1]], [[10, 0], [10, 1.4], [2, 3]], brass, { nu: 16 })); put("glow", lathe([L[0], 122, L[1]], [[15, 0], [9, 20]], (u, v) => tint(rgb("#FFD9A0"), rgb("#E8955A"), Math.abs(2 * v - 1) * 0.6), { nu: 18 })); bulbs.push([L[0], 130, L[1], 120, mul(warm, 0.22)]); lampAt([L[0] - 8, 128, L[1] - 6], 0.9, 44);
    }
    for (const [z, y] of [[Z0 + 60, 0], [Z1 - 146, 1]]) { const K = stand({ x: X1 - 6, z }, -90, { put, signs: [], lit: [] }); K.put("cloth", lathe([0, WIN.y0 + 1, 0], [[4, 0], [5.4, 9], [4.6, 9.4], [0, 8.6]], mul(rgb("#B4583A"), 0.9), { nu: 12 })); for (let i = 0; i < 9; i++) { const a = i * 2.4; K.put("cloth", G.ell([Math.sin(a) * 4.4, WIN.y0 + 13 + (i % 3) * 3.4, Math.cos(a) * 3], [3.1, 3.4, 2.6], mul(rgb(i % 3 ? "#3E9A62" : "#2B7A50"), 0.8 + 0.1 * (i % 3)), { nu: 7, nv: 5 })); } }
    return { art, hearth: H };
}
/** The fire: three small flames that lean and stretch. */
export const FLAMES = [[-9, 15, 6.4, 0], [8, 19, 7, 2.1], [0, 25, 8, 4.2]];
export const flame = (h, r) => lathe([0, 0, 0], [[0, 0], [r * 0.85, h * 0.14], [r, h * 0.3], [r * 0.62, h * 0.62], [0, h]], (u, v) => tint(rgb("#FFE9A0"), rgb("#FF7A2E"), smooth(v)), { nu: 9 });

/* ==========================================
   Anchor Board — the My work desk in the main lobby (Dec 24 2026, QUEUE 374). My work is a list, not a place, so it has no door: it is a counter against the same piece of
   the curved wall that has the navy panel with the brass letter slot outside (js/townLobby.js). The slot is the same slot: what is put in out there drops into the tray in here.
   Over it is a sign like the doors have, and pigeonholes for the letters. The green ones are what this student still has to do: as many as there are, up to twelve.

   makeDesk(K, o) -> { mail(todo) -> a shape of the green letters (null when there are none), say(todo) (the words on the counter's plate) }
     K: js/hallKit.js stand() at the middle of the bay, looking into the room. o: { C, sh (sign sheet), ns (light sheet), E (its glows), lamps, at: { x, z, yaw } }
   It never closes, whatever the teacher closes.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat } from "./hallKit.js?v=5";
import { face, along, bulb } from "./hallShapes.js?v=3";
import { neon } from "./hallSigns.js?v=7";
import { HALF, HIGH, porch, round } from "./hallDoors.js?v=6";
const { rgb, tint, mul, light, tube, lathe } = G;
const FT = '"Bricolage Grotesque"', GREEN = rgb("#46D08A"), OAK = rgb("#8A5A34"), PAPER = rgb("#F3E6C8"), BRASS = rgb("#D99A35");
/** The pigeonholes: six across, two rows, over the letter slot. */
const NX = 6, NY = 2, X0 = -45, X1 = 45, Y0 = 115, Y1 = 151, CW = (X1 - X0) / NX, CH = (Y1 - Y0) / NY;
/** Which holes the green letters go in first, so a few of them are spread about; the rest have old papers in them. */
const FIRST = [7, 4, 0, 9, 2, 11, 5, 6, 3, 10, 1, 8];
const many = (todo) => { const n = parseInt(todo, 10); return n > 0 ? Math.min(12, n) : 0; };

export function makeDesk(K, o) {
    const { C, sh, ns, E, lamps, at } = o, box = (a, y0, z0, b, y1, z1, c, kind = "cloth") => { const f = flat(); f.box(a, y0, z0, b, y1, z1, [mul(c, 0.8), c]); K.put(kind, f); }, deep = mul(OAK, 0.42);
    porch(K, C, lamps, "work", at);
    // the sign: the name in light, bulbs round it and down both sides, as over a door
    { const spots = [...round(HALF + 8.6, 9, HIGH + 8.6, 12.2).map(([a, b]) => [a, b, 11.2]), ...along(158, 62, [9, 25, 25, 9], -4.2, 12.4).map(([a, b]) => [a, 205 + b, 15])]; for (const [a, b, c] of spots) { K.put("glow", bulb([a, b, c], 2.35, (u, v) => G.lerp(rgb("#FFC25E"), rgb("#FFF3D6"), v))); K.glow(E.am, [a, b, c + 2.4], 17, 17); } }
    K.glow(neon(ns, "My work", "#46D08A", 560, 150, 118), [0, 211, 15.8], 132, 35.4); K.glow(ns.put(560, 70, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 52px \"Instrument Sans\", system-ui, sans-serif"; g.shadowColor = "#46D08A"; g.shadowBlur = 14; g.fillStyle = "#FFF3D6"; g.globalAlpha = 0.92; g.fillText("assignment desk", w / 2, h / 2); }), [0, 188, 15.8], 118, 14.8);
    // the wall behind the counter, the pigeonholes, and the inside of the letter slot
    box(-HALF, 0, 0, HALF, HIGH, 1, deep); box(X0 - 3, Y0 - 3, 1, X1 + 3, Y1 + 3, 2, mul(OAK, 0.6));
    for (let i = 0; i <= NX; i++) box(X0 + i * CW - 0.8, Y0, 2, X0 + i * CW + 0.8, Y1, 11, OAK, "gloss"); for (let j = 0; j <= NY; j++) box(X0 - 0.8, Y0 + j * CH - 0.8, 2, X1 + 0.8, Y0 + j * CH + 0.8, 11, OAK, "gloss");
    for (const k of [1, 3, 6, 8, 10]) { const [a, b, y] = hole(k); box(a, y, 3, b, y + CH * (k % 2 ? 0.5 : 0.7), 7, PAPER); }
    box(-30, 93, 1, 30, 112, 2.6, BRASS, "gloss"); box(-25, 99, 2.4, 25, 109, 3, mul(deep, 0.4)); { const f = flat(); f.quad([-25.4, 110, 3.2], [25.4, 110, 3.2], [25.4, 103, 8], [-25.4, 103, 8], BRASS, { out: [0, 0.5, 1] }); K.put("gloss", f); }
    // the counter, with a tray under the slot, a jar of pencils, a bell and a lamp on it
    const navy = tint(C.nv, C.bl, 0.42); box(-66, 0, 14, 66, 70, 50, navy); for (const x of [-44, 0, 44]) box(x - 19, 10, 50, x + 19, 24, 51.2, tint(C.nv, C.bl, 0.66)); box(-66, 62, 50, 66, 64.6, 50.8, GREEN, "glow"); box(-71, 70, 4, 71, 75, 56, mul(OAK, 1.25), "gloss");
    box(-27, 75, 8, 27, 76.4, 30, mul(OAK, 0.8)); for (const [a, b, c, d] of [[-27, 8, -25.4, 30], [25.4, 8, 27, 30], [-27, 28.6, 27, 30]]) box(a, 75, b, c, 82, d, mul(OAK, 0.8)); box(-18, 76.4, 11, 8, 78, 26, PAPER); box(-10, 78, 13, 20, 79.4, 27, mul(PAPER, 0.94));
    K.put("gloss", lathe([42, 75, 32], [[0, 0.1], [6.5, 0.1], [6.5, 1.6], [5, 4.5], [2, 6.6], [0.6, 7.2], [0, 9]], light(BRASS, 0.12), { nu: 14 })); K.put("gloss", lathe([56, 75, 22], [[5, 0], [5.4, 14], [4.4, 14], [0, 3]], light(C.bl, 0.2), { nu: 12 })); for (const [x, z, c] of [[54, 21, C.am], [57, 23.5, rgb("#E4574B")], [56, 19.5, GREEN]]) K.put("cloth", tube([[x, 78, z], [x + (x - 55.6) * 1.2, 98, z - 1]], 0.9, c, { nu: 5, nv: 1 }));
    K.put("gloss", lathe([-52, 75, 26], [[0, 0], [7.4, 0], [7.4, 1.4], [1.4, 2.6], [1.1, 24], [0, 24]], light(BRASS, 0.05), { nu: 14 })); K.put("glow", lathe([-52, 96, 26], [[11.5, 0], [9.4, 7], [4, 10.6], [0, 11]], tint(GREEN, C.nv, 0.25), { nu: 16 })); K.glow(E.cr, [-52, 95, 30], 54, 44); lamps.push({ a: G.at(K.O, K.F, -52, 92, 34), c: rgb("#FFE0A0"), r: 34, k: 1.2 }, { a: G.at(K.O, K.F, -30, 150, 16), b: G.at(K.O, K.F, 30, 150, 16), c: rgb("#FFD08A"), r: 42, k: 1 }, { a: G.at(K.O, K.F, 0, 60, 62), c: GREEN, r: 40, k: 0.5 });
    const words = (t) => (g, w, h) => { g.fillStyle = "#0B2A57"; g.fillRect(0, 0, w, h); g.fillStyle = "#46D08A"; g.fillRect(0, h - 12, w, 12); g.fillStyle = "#FFF6DF"; g.textAlign = "center"; g.textBaseline = "alphabetic"; let s = 84; do { g.font = "800 " + s + "px " + FT; s -= 2; } while (g.measureText(t).width > w - 40); g.fillText(t, w / 2, (h - 10) / 2 + g.measureText("H").actualBoundingBoxAscent / 2); }, plate = sh.put(560, 150, words(o.todo || "All caught up"));
    K.sign(face(98, 26.2, 3, plate), [0, 43, 50.9]);
    return {
        say(todo) { sh.again(plate, words(todo || "All caught up")); },
        mail(todo) { const n = many(todo); if (!n) return null; const f = flat(), F = K.F; for (let i = 0; i < n; i++) { const [a, b, y] = hole(FIRST[i]); f.box(a, y, 7.4, b, y + CH * 0.78, 9.4, [mul(GREEN, 0.75), light(GREEN, 0.25)]); f.box(b - 4, y + CH * 0.78 - 4.4, 9.4, b - 1.2, y + CH * 0.78 - 1.4, 9.8, C.am); } return G.place(f.done(), K.O, F); },
    };
}
/** One pigeonhole: [left, right, its floor] of what lies in it. */
function hole(k) { const x = X0 + (k % NX) * CW, y = Y0 + (1 - Math.floor(k / NX)) * CH + 0.8; return [x + 2.2, x + CW - 2.2, y]; }

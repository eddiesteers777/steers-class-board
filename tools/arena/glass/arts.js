// Made-up windows for the trial page, the tests and the pictures: hand-drawn-looking strokes from a seed, with moves on them.
import * as A from "../../../js/glassArt.js?v=1";
const rng = (n) => { let r = (n * 48271 + 11) % 2147483647; return () => (r = (r * 48271) % 2147483647) / 2147483647; };
const line = (f, n = 16) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), P = (x, y) => [Math.max(0, Math.min(1200, x)), Math.max(0, Math.min(1200, y))];
/** A shape round (x, y): r(angle) gives how far out. */
const blob = (x, y, r, turn = 0, n = 22) => line((t) => { const a = t * Math.PI * 2 + turn, q = r(a - turn); return P(x + Math.cos(a) * q, y + Math.sin(a) * q); }, n).slice(0, -1);
const curl = (x, y, s, a, dir = 1) => line((t) => { const b = a + dir * t * 5.2, q = s * (1 - t * 0.86); return P(x + Math.cos(b) * q, y + Math.sin(b) * q); }, 20);
const arc = (x1, y1, x2, y2, b) => line((t) => { const nx = -(y2 - y1), ny = x2 - x1; return P(x1 + (x2 - x1) * t + nx * b * Math.sin(Math.PI * t), y1 + (y2 - y1) * t + ny * b * Math.sin(Math.PI * t)); }, 12);
const leaf = (x, y, L, a, w = 0.3) => line((t) => { const u = t < 0.5 ? t * 2 : 2 - t * 2, v = (t < 0.5 ? 1 : -1) * Math.sin(Math.PI * u) * w; return P(x + (Math.cos(a) * u - Math.sin(a) * v) * L, y + (Math.sin(a) * u + Math.cos(a) * v) * L); }, 18).slice(0, -1);
const heart = (x, y, s, a) => line((t) => { const b = t * Math.PI * 2, u = 16 * Math.pow(Math.sin(b), 3), v = -(13 * Math.cos(b) - 5 * Math.cos(2 * b) - 2 * Math.cos(3 * b) - Math.cos(4 * b)); return P(x + (Math.cos(a) * u - Math.sin(a) * v) * s, y + (Math.sin(a) * u + Math.cos(a) * v) * s); }, 26).slice(0, -1);
const star = (x, y, s, k = 5, a = 0) => Array.from({ length: k * 2 }, (_, i) => { const b = a - Math.PI / 2 + (i * Math.PI) / k, q = i % 2 ? s * 0.46 : s; return P(x + Math.cos(b) * q, y + Math.sin(b) * q); });

/** Each kind: the moves, and what gets drawn [brush, color, width, points, mask]. mask left out: every move. */
const KINDS = [
    (R) => ({ mv: "s", l: [["g", 6, 0, leaf(500, 470, 380, -1.2, 0.2)], ["g", 2, 0, leaf(520, 400, 200, -1.1, 0.24)], ["g", 1, 0, blob(500, 330, () => 34)], ["b", 0, 0, arc(560, 250, 700, 170, 0.2)], ["p", 1, 0, curl(640, 330, 70, 2)], ["g", 3, 0, blob(500, 500, (a) => 62 + 14 * Math.cos(6 * a)), 0]] }),
    (R) => ({ mv: "q", l: [["g", 5, 1, arc(500, 500, 860, 300, -0.35).concat(arc(860, 300, 500, 500, -0.05))], ["g", 6, 1, arc(560, 470, 900, 470, 0.28).concat(arc(900, 470, 560, 470, 0.1))], ["r", 9, 1, arc(530, 470, 820, 180, 0.3)], ["l", 4, 0, arc(560, 560, 800, 800, -0.2)], ["g", 1, 0, blob(500, 500, () => 58), 0], ["p", 8, 1, blob(500, 500, () => 26), 0]] }),
    (R) => ({ mv: "h", l: [["g", 7, 1, [[505, 470], [560, 330], [700, 200], [880, 170], [900, 300], [820, 420], [660, 500]]], ["g", 10, 1, [[505, 500], [650, 520], [800, 560], [780, 700], [650, 760], [540, 640]]], ["g", 1, 0, blob(780, 290, (a) => 52 + 6 * Math.sin(3 * a))], ["g", 8, 0, blob(780, 290, () => 22)], ["g", 2, 0, blob(680, 630, () => 40)], ["p", 0, 0, curl(720, 420, 60, 1)], ["g", 8, 1, leaf(500, 320, 400, Math.PI / 2, 0.11), 0], ["p", 1, 1, arc(505, 330, 610, 180, -0.25)], ["s", 0, 0, arc(560, 860, 860, 720, 0.1)]] }),
    (R) => ({ mv: "p", l: [["g", 2, 1, heart(500, 270, 8.4, 0)], ["g", 3, 0, heart(500, 280, 4.6, 0)], ["l", 4, 1, arc(560, 430, 690, 130, -0.22)], ["b", 1, 0, arc(420, 180, 300, 210, 0.2)], ["g", 1, 0, star(500, 500, 78, 5), 0]] }),
    (R) => ({ mv: "w", l: [["g", 11, 1, [[520, 120], [700, 90], [860, 200], [760, 260], [640, 220], [560, 260]]], ["r", 13, 1, arc(500, 90, 860, 330, -0.3)], ["p", 1, 1, arc(540, 170, 780, 190, -0.2)], ["s", 0, 1, arc(300, 90, 500, 60, 0.2)]] }),
    (R) => ({ mv: "k", l: [["r", 9, 0, arc(500, 470, 560, 60, 0.12)], ["g", 13, 0, leaf(505, 330, 170, -1.45, 0.16)], ["g", 6, 0, star(535, 165, 40, 4)], ["p", 0, 0, arc(505, 420, 600, 300, 0.3)], ["b", 12, 0, arc(520, 90, 640, 120, -0.1)], ["g", 0, 0, blob(500, 500, (a) => 44 + 8 * Math.cos(8 * a)), 0]] }),
    (R) => ({ mv: "v", l: [["g", 6, 1, [[0, 505], [180, 450], [330, 500], [520, 430], [700, 495], [860, 440], [1000, 490], [1000, 505]]], ["g", 2, 1, [[420, 400], [660, 400], [610, 465], [470, 465]]], ["g", 0, 1, [[540, 130], [545, 380], [700, 370]]], ["g", 1, 1, [[525, 190], [525, 380], [420, 372]]], ["g", 0, 0, blob(790, 210, () => 62)], ["s", 0, 1, arc(120, 250, 420, 130, -0.2)], ["p", 0, 0, arc(130, 330, 210, 330, 0.35)], ["p", 0, 0, arc(210, 330, 290, 330, 0.35)]] }),
    (R) => ({ mv: "g", l: [["g", 4, 0, leaf(440, 540, 150, -0.9, 0.3)], ["g", 3, 0, blob(545, 440, (a) => 38 + 14 * Math.cos(5 * a))], ["g", 1, 0, blob(545, 440, () => 14)], ["p", 5, 0, arc(420, 590, 590, 560, 0.2)]] }),
    (R) => ({ mv: "de", l: [["g", 5, 1, leaf(500, 440, 400, -1.75, 0.22)], ["g", 7, 1, leaf(500, 440, 330, -1.05, 0.2)], ["p", 12, 1, arc(500, 440, 430, 90, 0.1)], ["b", 1, 1, arc(610, 260, 760, 230, -0.3)]] }),
    (R) => ({ mv: "", l: [["g", 5, 1, [[190, 520], [330, 340], [560, 300], [730, 420], [780, 500], [900, 380], [910, 650], [770, 570], [600, 690], [370, 690]]], ["g", 11, 0, [[400, 325], [470, 170], [590, 190], [600, 305]]], ["g", 0, 0, blob(330, 480, () => 52)], ["g", 8, 0, blob(318, 484, () => 24)], ["p", 1, 1, arc(450, 400, 460, 620, 0.2)], ["p", 1, 1, arc(540, 380, 550, 640, 0.2)], ["p", 1, 1, arc(630, 390, 640, 610, 0.2)], ["p", 0, 1, arc(220, 580, 320, 610, -0.2)], ["b", 0, 0, arc(170, 440, 110, 180, -0.2)], ["l", 4, 1, arc(120, 930, 260, 700, 0.15)], ["l", 4, 1, arc(860, 920, 790, 720, -0.2)]] }),
];
export const KIND_N = KINDS.length;
/** One made-up window. i: which kind, seed: its colors and wobble. plain: only the colors and brushes everyone starts with. */
export function made(i, seed, plain) {
    const R = rng(seed + 3), k = KINDS[i % KINDS.length](R), moves = [...k.mv], full = (1 << moves.length) - 1, shift = seed % 7, wob = (p) => p.map(([x, y]) => [x + (R() - 0.5) * 5, y + (R() - 0.5) * 5]);
    return { moves, strokes: k.l.map(([b, c, w, p, m]) => ({ b: plain && !"pg".includes(b) ? "p" : b, c: c >= 9 ? (plain ? 1 + (c % 7) : c) : c === 8 || c === 0 ? c : ((c - 1 + shift) % 7) + 1, w, m: m == null ? full : m, p: wob(p) })) };
}

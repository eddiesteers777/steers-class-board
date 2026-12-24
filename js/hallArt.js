/* The Arcade Hall's painted parts, all on one picture sheet: each machine's side art, lit sign, control deck, front, how-to-play strip,
   FREE PLAY slots and ticket label, and what they share: the speaker holes and the button tops.
   cabArts(sh, list) -> { [stop id]: { side, top, deck, front, strip, holes, free, play, tick, caps: { [mark]: place } } }, each a place on the
   sheet. A wide machine's front is only its left half: the right half is the same one turned over.
   controls(s) -> { sticks, buttons, starts }: where each one sits on the deck, so the paint and the parts always line up. A machine for two (s.wide)
   has two of everything, player one's first. DECK: the deck's slope. */
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', PX = '"Press Start 2P", ui-monospace, monospace';
const INK = "#050B1F", NAVY = "#081B45", CREAM = "#FFF6DF", AMBER = "#F2B33D", SKY = "#7FC4FF", PALE = "#DCEBFF", TAU = Math.PI * 2;
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const fade = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const fitText = (g, t, w, size, font, wt = 800) => { let s = size; do { g.font = wt + " " + s + "px " + font; s -= 1; } while (g.measureText(t).width > w && s > 8); return s + 1; };

/* ---------- where the controls sit: x across, z toward the player ---------- */
export const DECK = { z0: 10.2, y0: 75.6, z1: 31, y1: 70.3 };
const SETS = {   // [x, z, size, mark on the button, its color: 0 cream, 1 the machine's own, 2 amber]
    depth: [[-4.8, 16.6, 1, "x", 0], [2.2, 19, 1, "=", 0], [9.2, 21.4, 1, "\u2212", 0], [18.2, 23.2, 1.5, "down", 2]],   // a step deeper each time, then Dive
    blitz: [[17, 20.6, 1.75, "GO", 1], [3.5, 17.4, 1, "x\u00B2", 0], [3.5, 25, 1, "\u221A", 0], [-4.6, 17.4, 1, "\u00D7", 1], [-4.6, 25, 1, "\u00F7", 1]],
    golf: [[17.6, 20.6, 1.5, "GO", 1], [0, 19.6, 1, "\u2212", 0], [7.6, 21.8, 1, "/", 0]],
    bridge: [[1.6, 21, 1, "+", 1], [9, 17.4, 1, "\u2212", 1], [9, 25, 1, "\u00D7", 0], [16.6, 21, 1, "\u00F7", 0]],
    drop: [[-1.6, 21.7, 1, "left", 0], [6.2, 21.7, 1, "right", 0], [14.6, 17.9, 1, "turn", 1], [14.6, 25.6, 1, "down", 1]],
    merge: [[9, 16.9, 1, "up", 1], [9, 25.5, 1, "down", 1], [1.4, 21.2, 1, "left", 0], [16.6, 21.2, 1, "right", 0]],
    grid: [[2, 19.6, 1.12, "dig", 0], [11.4, 21, 1.3, "flag", 1]],
    duel: [[0, 18, 1, "x\u00B2", 0], [7.4, 18, 1, "\u221A", 0], [2.6, 25.4, 1, "\u00D7", 1], [10, 25.4, 1, "\u00F7", 1]],   // from the middle of each player's own half
    mast: [[-0.4, 21.6, 1, "left", 0], [7.4, 21.6, 1, "right", 0], [16.8, 20.8, 1.45, "up", 1]],   // run and jump
    glass: [[-0.4, 21.2, 1, "\u25CF", 0], [7.2, 17.3, 1, "\u25B2", 2], [7.2, 25.1, 1, "\u25C6", 1], [16.6, 21.2, 1.4, "check", 0]],
    stead: [[-0.4, 21.4, 1, "\u25A0", 0], [7.4, 21.4, 1, "+", 1], [16.8, 20.8, 1.45, "up", 2]],
    cove: [[-0.4, 21.2, 1, "\u2212", 1], [7.2, 17.3, 1, "+", 0], [7.2, 25.1, 1, "\u00F7", 0], [16.6, 21.2, 1.4, "0", 2]],   // the towers' math, and where every number is headed
};
/** The class games' machines (js/hallStops.js solo), which came later: they are painted on a sheet of their own. */
const LATER = ["mast", "glass", "stead", "cove"];
const NOSTART = ["depth", "blitz", "golf"];   // their buttons fill the corner where the start button goes
/** Whose half is whose on a wide machine: [its middle, their color, their start button]. Player one is the blue one on the left, player two has the machine's own color. */
const HALVES = (s) => [[-25, SKY, "1P"], [25, s.c, "2P"]];
export function controls(s) {
    const set = (dx, c) => SETS[s.id].map(([x, z, r, m, k]) => ({ x: dx + x, z, r, m, c: ["#F8F6F0", c, AMBER][k] }));
    if (!s.wide) return { sticks: [{ x: -16.5, z: 21, c: s.c }], buttons: set(0, s.c), starts: NOSTART.includes(s.id) ? [] : [{ x: 24.4, z: 13.4, m: "1P", c: AMBER }] };
    return { sticks: HALVES(s).map(([m, c]) => ({ x: m - 13.4, z: 20.6, c })), buttons: HALVES(s).flatMap(([m, c]) => set(m, c)), starts: HALVES(s).map(([m, c, p]) => ({ x: m + 17.6, z: 13.6, m: p, c })) };
}

/* ---------- small drawing helpers ---------- */
const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const seg = (g, p, c, w, dash) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; if (dash) g.setLineDash(dash); g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); if (dash) g.setLineDash([]); };
const put = (g, t, x, y, s, c, font = FT, wt = 800) => { g.font = wt + " " + s + "px " + font; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = c; const m = g.measureText(t); g.fillText(t, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
const down = (g, h, ...s) => { const a = g.createLinearGradient(0, 0, 0, h); s.forEach(([k, c]) => a.addColorStop(k, c)); return a; };
/** A chunky block with a lit top and a dark foot. */
const block = (g, x, y, s, c, t) => { const b = s * 0.11; rr(g, x + b * 0.7, y + b * 1.3, s, s, b * 1.4, "rgba(3,7,22,.5)"); rr(g, x, y, s, s, b * 1.4, mix(c, INK, 0.45)); rr(g, x, y, s, s - b * 1.3, b * 1.4, mix(c, "#FFFFFF", 0.45)); rr(g, x + b * 0.4, y + b, s - b * 0.8, s - b * 2.3, b, c); if (t) put(g, t, x + s / 2, y + s * 0.49, s * (t.length > 1 ? 0.52 : 0.62), INK); };
const flag = (g, x, y, h, c, pole = CREAM) => { seg(g, [[x, y], [x, y - h]], pole, h * 0.09); g.fillStyle = c; g.beginPath(); g.moveTo(x + h * 0.03, y - h); g.quadraticCurveTo(x + h * 0.3, y - h * 1.06, x + h * 0.62, y - h * 0.76); g.quadraticCurveTo(x + h * 0.3, y - h * 0.66, x + h * 0.03, y - h * 0.52); g.fill(); };
const BOLT = [[60, 0], [16, 57], [45, 57], [33, 100], [86, 38], [56, 38]];
const bolt = (g, x, y, k, c) => { const at = (dx, dy) => BOLT.map(([a, b]) => [x + a * k + dx, y + b * k + dy]); poly(g, at(5 * k, 6 * k), "rgba(3,7,22,.55)"); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9 * k; g.stroke(); poly(g, at(0, 0), c); g.lineWidth = 9 * k; g.stroke(); poly(g, at(0, 0), c); poly(g, [[60, 0], [16, 57], [30, 52], [56, 13]].map(([a, b]) => [x + a * k, y + b * k]), mix(c, "#FFFFFF", 0.6)); poly(g, [[86, 38], [33, 100], [41, 80], [70, 43]].map(([a, b]) => [x + a * k, y + b * k]), mix(c, "#8A3A00", 0.4)); };
/** Water from the bright top to the dark, and the little yellow sub that goes down it: its middle at (x, y), k: 1 is 104 long. It looks to the right (way -1: to the left). */
const SEA = ["#2B9FBE", "#12599A", "#071A44"];
const diver = (g, x, y, k, way = 1) => {
    const oval = (a, b, r, q, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, b, r, q, 0, 0, TAU); g.fill(); }; g.save(); g.translate(x, y); g.scale(k * way, k); g.rotate(0.1);
    let a = g.createLinearGradient(40, 0, 130, 0); a.addColorStop(0, "rgba(255,240,196,.72)"); a.addColorStop(1, "rgba(255,240,196,0)"); poly(g, [[38, 2], [130, -20], [130, 62], [36, 14]], a);
    const FIN = [[-34, -8], [-55, -24], [-51, 0], [-55, 24], [-34, 8]], TOWER = [[-30, -12], [-26, -29], [-6, -29], [-2, -12]]; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; for (const p of [FIN, TOWER]) { poly(g, p, INK); g.stroke(); } seg(g, [[-16, -30], [-16, -42], [-7, -42]], INK, 9); seg(g, [[-24, 26], [18, 26]], INK, 10); oval(0, 0, 46, 26, INK); oval(22, -7, 22.5, 22.5, INK); oval(-57, 0, 4.4, 17, INK);   // the dark edge first
    poly(g, FIN, "#2F66C4"); poly(g, TOWER, "#D9982C"); seg(g, [[-16, -30], [-16, -42], [-7, -42]], "#D9982C", 4.4); seg(g, [[-24, 26], [18, 26]], "#2F66C4", 5); oval(-57, 0, 2, 14, CREAM);
    a = g.createLinearGradient(0, -21, 0, 21); a.addColorStop(0, "#FFDD94"); a.addColorStop(0.45, AMBER); a.addColorStop(1, "#A9660F"); oval(0, 0, 41.5, 21.5, a); g.strokeStyle = "rgba(255,246,223,.75)"; g.lineWidth = 2.6; g.beginPath(); g.ellipse(-2, 0, 35, 16.5, 0, Math.PI * 1.08, Math.PI * 1.5); g.stroke();
    oval(22, -7, 18.6, 18.6, CREAM); a = g.createRadialGradient(16, -14, 1, 22, -7, 16); a.addColorStop(0, "#F2FCFF"); a.addColorStop(0.5, "#8FD6F0"); a.addColorStop(1, "#1B6296"); oval(22, -7, 15, 15, a); seg(g, [[12, -11], [15, -16], [20, -18.5]], "#FFFFFF", 3); for (const [q, r] of [[-7, 5.6], [-23, 4.6]]) { oval(q, 1, r + 2.4, r + 2.4, "#8A5310"); oval(q, 1, r, r, "#0B2559"); oval(q - r * 0.3, 1 - r * 0.35, r * 0.34, r * 0.34, "#FFFFFF"); } dot(g, 41, 8, 4.6, "#FFF3C9"); g.restore();
};
/** A fish with its own light, r across, looking to the left. */
const angler = (g, x, y, r) => { g.save(); g.translate(x, y); g.scale(r / 100, r / 100); const a = g.createRadialGradient(-62, -34, 2, -62, -34, 46); a.addColorStop(0, "rgba(159,245,228,.85)"); a.addColorStop(1, "rgba(159,245,228,0)"); g.fillStyle = a; g.beginPath(); g.arc(-62, -34, 46, 0, TAU); g.fill(); g.fillStyle = "#030A1E"; g.beginPath(); g.ellipse(6, 4, 38, 29, 0, 0, TAU); g.fill(); poly(g, [[36, 0], [68, -22], [60, 4], [68, 30]], "#030A1E"); g.strokeStyle = "#5C86B8"; g.lineWidth = 4; g.beginPath(); g.moveTo(-8, -24); g.quadraticCurveTo(-30, -62, -60, -38); g.stroke(); dot(g, -62, -34, 7, "#D9FFF6"); dot(g, -14, -4, 5.4, "#9FF5E4"); poly(g, [[-32, 8], [-24, 20], [-18, 9], [-10, 21], [-3, 10], [4, 18], [2, 6]], "#C6E9F5"); g.restore(); };
/** A player from the front, their face in the middle at (x, y). Two shapes as well as two colors: player one wears a cap, player two has a bun and a hair band. */
const kid = (g, x, y, k, c, two) => {
    const body = (a, b, t) => { g.fillStyle = t; g.beginPath(); g.moveTo(x - a * k, y + 62 * k); g.quadraticCurveTo(x - a * k, y + b * k, x, y + b * k); g.quadraticCurveTo(x + a * k, y + b * k, x + a * k, y + 62 * k); g.fill(); }, edge = mix(c, INK, 0.35), face = mix(c, "#FFFFFF", 0.25);
    body(27, 22, edge); body(23, 27, c); if (two) { dot(g, x, y - 23 * k, 10.5 * k, edge); dot(g, x, y - 24 * k, 7.8 * k, c); } dot(g, x, y, 20 * k, edge); dot(g, x, y - k, 17 * k, face); dot(g, x - 6 * k, y, 2.6 * k, INK); dot(g, x + 6 * k, y, 2.6 * k, INK); g.strokeStyle = INK; g.lineWidth = 2.4 * k; g.lineCap = "round"; g.beginPath(); g.arc(x, y + 3 * k, 6 * k, 0.5, Math.PI - 0.5); g.stroke();
    if (two) { g.strokeStyle = CREAM; g.lineWidth = 5 * k; g.lineCap = "butt"; g.beginPath(); g.ellipse(x, y - 5 * k, 17.6 * k, 8.4 * k, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); dot(g, x + 11 * k, y - 12.6 * k, 5 * k, edge); dot(g, x + 11 * k, y - 12.6 * k, 3.8 * k, AMBER); return; }
    g.fillStyle = CREAM; g.beginPath(); g.arc(x, y - 3 * k, 20.5 * k, Math.PI * 1.06, Math.PI * 1.94); g.fill(); rr(g, x - 21 * k, y - 11.5 * k, 47 * k, 5.6 * k, 2.8 * k, AMBER); dot(g, x, y - 23 * k, 2.6 * k, AMBER);
};
/** Lettering drawn a letter at a time, so each game can move its own: a thick edge, a dark outline, then a face lit from above. move(i, n) -> [dy, turn]. */
function word(g, t, x, y, size, c, move = () => [0, 0], deep = 0.1) {
    g.font = "800 " + size + "px " + FT; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; const sp = size * 0.045, all = g.measureText(t).width + sp * (t.length - 1), cap = g.measureText("H").actualBoundingBoxAscent, L = [...t].map((ch, i) => { const [dy, r] = move(i, t.length); return { ch, x: x - all / 2 + g.measureText(t.slice(0, i)).width + sp * i + g.measureText(ch).width / 2, y: y + dy, r }; });
    const each = (dx, dy, f) => L.forEach((l) => { if (l.ch === " ") return; g.save(); g.translate(l.x + dx, l.y + dy); g.rotate(l.r); f(l.ch); g.restore(); }), n = Math.max(2, Math.round(size * deep));
    g.lineWidth = size * 0.25; g.strokeStyle = INK; for (let k = n + 3; k >= 0; k -= 2) each(0, k, (ch) => g.strokeText(ch, 0, cap / 2)); g.lineWidth = size * 0.1; g.strokeStyle = g.fillStyle = c; for (let k = n; k > 0; k -= 2) each(0, k, (ch) => g.strokeText(ch, 0, cap / 2));
    g.lineWidth = size * 0.055; g.strokeStyle = INK; each(0, 0, (ch) => g.strokeText(ch, 0, cap / 2)); const a = g.createLinearGradient(0, -cap / 2, 0, cap / 2); a.addColorStop(0, "#FFFFFF"); a.addColorStop(0.5, CREAM); a.addColorStop(0.52, mix(CREAM, c, 0.28)); a.addColorStop(1, mix(CREAM, c, 0.12)); g.fillStyle = a; each(0, 0, (ch) => g.fillText(ch, 0, cap / 2));
}

/* ---------- the big picture on each side, in a space 100 wide and 100 tall ---------- */
const PIC = {
    depth(g) {   // the sub on its way down, from the bright water to a fish with its own light. Each foot mark on the line is a step deeper.
        for (const [x, w, a] of [[-22, 15, 0.2], [14, 9, 0.16], [40, 18, 0.2], [84, 11, 0.15]]) poly(g, [[x, -40], [x + w, -40], [x + w - 26, 70], [x - 34, 70]], `rgba(255,255,255,${a})`);
        seg(g, [[-12, -6], [-12, 100]], CREAM, 2.4); for (let i = 0; i <= 5; i++) seg(g, [[-12, -6 + i * 21.2], [i % 2 ? -5 : 0, -6 + i * 21.2]], CREAM, 2.4); dot(g, -12, 30, 5.4, INK); dot(g, -12, 30, 4, AMBER); angler(g, 88, 78, 44); diver(g, 50, 30, 0.86);
        for (const [x, y, r] of [[8, 4, 3.4], [2, -9, 2.4], [12, -16, 2.8], [6, -28, 1.9]]) { g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
    },
    blitz(g, c) { [["7 \u00D7 8", 10, 20, -0.16], ["56", 88, 14, 0.14], ["\u221A81", 12, 84, 0.12], ["9", 90, 82, -0.12]].forEach(([t, x, y, r]) => { g.save(); g.translate(x, y); g.rotate(r); put(g, t, 1.6, 2, 21, INK); put(g, t, 0, 0, 21, CREAM); g.restore(); }); bolt(g, -4, -8, 1.12, c); },
    golf(g, c) {   // 5 squares across and 3 up: a slope of 3/5
        const X = (i) => 6 + i * 17, Y = (j) => 82 - j * 17; for (let i = 0; i <= 5; i++) seg(g, [[X(i), Y(0)], [X(i), Y(4)]], "rgba(255,255,255,.2)", 1); for (let j = 0; j <= 4; j++) seg(g, [[X(0), Y(j)], [X(5), Y(j)]], "rgba(255,255,255,.2)", 1);
        poly(g, [[X(0), Y(0)], [X(5), Y(0)], [X(5), Y(3)]], mix(c, INK, 0.4)); seg(g, [[X(0), Y(0)], [X(5), Y(0)]], AMBER, 3); seg(g, [[X(5), Y(0)], [X(5), Y(3)]], AMBER, 3); seg(g, [[X(0), Y(0)], [X(5), Y(3)]], mix(c, "#FFFFFF", 0.35), 5); put(g, "5", X(2.5), Y(0) + 11, 15, AMBER); put(g, "3", X(5) + 8, Y(1.5), 15, AMBER);
        flag(g, X(5), Y(3), 34, AMBER); for (let i = 1; i < 6; i++) { const u = i / 6; dot(g, X(0) + (X(5) - X(0)) * u - 5, Y(0) + (Y(3) - Y(0)) * u - 9 - 20 * Math.sin(u * Math.PI), 1.9, CREAM); } dot(g, X(0) + 1.5, Y(0) - 7, 9.5, INK); dot(g, X(0), Y(0) - 9, 9, "#FFFFFF"); [[-3, -12], [2, -13], [-1, -8], [4, -8], [-5, -7], [1, -4]].forEach(([a, b]) => dot(g, X(0) + a, Y(0) + b, 1.1, "#B9C6DA"));
    },
    bridge(g, c) {   // two x's level with 8
        poly(g, [[50, 26], [30, 94], [70, 94]], mix(c, INK, 0.55)); poly(g, [[50, 26], [36, 94], [64, 94]], CREAM); rr(g, 20, 91, 60, 8, 4, mix(c, INK, 0.2)); seg(g, [[3, 25], [97, 25]], INK, 11); seg(g, [[3, 25], [97, 25]], CREAM, 6.5); dot(g, 50, 25, 8, INK); dot(g, 50, 25, 5.4, AMBER);
        [[16, 1], [84, 0]].forEach(([x, l]) => { seg(g, [[x, 25], [x - 15, 66]], PALE, 1.6); seg(g, [[x, 25], [x + 15, 66]], PALE, 1.6); g.fillStyle = l ? AMBER : c; g.beginPath(); g.moveTo(x - 19, 66); g.lineTo(x + 19, 66); g.quadraticCurveTo(x + 14, 78, x, 78); g.quadraticCurveTo(x - 14, 78, x - 19, 66); g.fill(); }); block(g, 1, 49, 15, AMBER, "x"); block(g, 17, 49, 15, AMBER, "x"); block(g, 72, 42, 23, c, "8");
    },
    drop(g, c) { const q = (x, y, k) => block(g, x * 19 + 2, y * 19 + 3, 18, k); [[0, 4, SKY], [1, 4, SKY], [2, 4, AMBER], [4, 4, "#46D08A"], [0, 3, AMBER], [1, 3, "#46D08A"], [4, 3, "#46D08A"], [0, 2, SKY]].forEach((a) => q(...a)); for (const x of [2.18, 2.5, 2.82, 3.18, 3.5, 3.82]) seg(g, [[x * 19 + 1, -34], [x * 19 + 1, -14 + (x % 1 > 0.4 && x % 1 < 0.6 ? 6 : 0)]], fade(c, 0.75), 2.6); q(2, 0, c); q(3, 0, c); q(3, 1, c); q(3, -1 + 0, c); rr(g, 3 * 19 + 2, 79, 18, 18, 3, "rgba(255,255,255,.1)"); g.strokeStyle = fade(CREAM, 0.7); g.lineWidth = 1.4; g.setLineDash([3, 3]); g.strokeRect(3 * 19 + 3, 80, 16, 16); g.setLineDash([]); },
    merge(g, c) { block(g, -3, 56, 44, SKY, "8"); block(g, 59, 56, 44, SKY, "8"); put(g, "+", 50, 78, 26, CREAM); poly(g, [[36, 49], [64, 49], [50, 58]].map(([x, y]) => [x, 108 - y]), CREAM); block(g, 21, -12, 58, c, "16"); },
    grid(g, c) {   // one flagged square, so every square that touches it says 1
        const s = 33; [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(([i, j]) => { const x = i * s + 1, y = j * s + 1; if (i === 2 && j === 1) { block(g, x, y, s - 3, c); flag(g, x + 11, y + 25, 21, AMBER, INK); } else { rr(g, x, y, s - 3, s - 3, 4, mix(c, INK, 0.7)); rr(g, x + 1.6, y + 2.6, s - 6.2, s - 6.2, 3, mix(c, INK, 0.82)); if (i) put(g, "1", x + (s - 3) / 2, y + (s - 3) / 2, 19, CREAM); } });
    },
    mast(g, c) {   // block to block up to the nest
        rr(g, 45, -34, 11, 136, 4, INK); rr(g, 47.5, -34, 6, 136, 3, "#C98A4B"); poly(g, [[22, 2], [79, 2], [71, 32], [30, 32]], INK); poly(g, [[26, 6], [75, 6], [68, 28.5], [33, 28.5]], CREAM); for (const x of [38, 50, 62]) seg(g, [[x, 8], [x + (x - 50) * -0.14, 27]], "#C98A4B", 2); rr(g, 19, -1, 63, 8, 4, INK); rr(g, 21.5, 1, 58, 4, 2, c); flag(g, 50.5, 2, 40, c);
        for (const [x, y] of [[-6, 84], [66, 68], [4, 50]]) { rr(g, x - 2.5, y - 2.5, 37, 13, 4, INK); rr(g, x, y, 32, 8, 3, "#C98A4B"); rr(g, x, y, 32, 3, 1.5, "#FFE3C0"); } const arc = (a, b, k) => { for (let i = 1; i < 7; i++) { const u = i / 7; dot(g, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - k * Math.sin(u * Math.PI), 2, CREAM); } }; arc([14, 76], [80, 58], 20); arc([80, 58], [22, 38], 16); kid(g, 84, 38, 0.44, SKY);
    },
    glass(g) {   // a round window, every color in it
        dot(g, 51, 45, 57, INK); dot(g, 50, 42, 54, "#8A5310"); dot(g, 50, 42, 51.5, "#E9B765"); dot(g, 50, 42, 46.5, INK); const a = g.createRadialGradient(50, 42, 4, 50, 42, 45); a.addColorStop(0, "#BFEFFF"); a.addColorStop(0.35, "#3F8BE8"); a.addColorStop(1, "#123A8C"); dot(g, 50, 42, 44.5, a);
        g.lineJoin = "round"; const P = (t, d, q) => [50 + d * Math.sin(t + q), 42 - d * Math.cos(t + q)], leaf = (t, x, y, k, c) => { poly(g, [P(t, x, 0), P(t, (x + y) / 2, k), P(t, y, 0), P(t, (x + y) / 2, -k)], c); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); }; for (let i = 0; i < 6; i++) { leaf((i * TAU) / 6 + TAU / 12, 14, 42, 0.17, ["#7FE8FF", "#5BE0A5"][i % 2]); leaf((i * TAU) / 6, 6, 36, 0.36, ["#FF6B8A", "#FFC94D"][i % 2]); } dot(g, 50, 42, 7.5, INK); dot(g, 50, 42, 5, "#FFF3C9");
        for (let i = 0; i < 8; i++) { const t = (i * TAU) / 8 + TAU / 16; dot(g, 50 + 49.2 * Math.sin(t), 42 - 49.2 * Math.cos(t), 1.8, "#6B3F0A"); }
    },
    stead(g) {   // a house on an island in the sky
        for (const [x, y, r] of [[-4, 8, 9], [8, 2, 12], [20, 9, 8], [84, 76, 8], [95, 71, 11], [106, 78, 7]]) dot(g, x, y, r, "rgba(255,255,255,.4)"); poly(g, [[-6, 58], [106, 58], [70, 92], [54, 106], [28, 88]], INK); poly(g, [[0, 58], [50, 78], [54, 101], [30, 84]], "#8A6A4A"); poly(g, [[100, 58], [50, 78], [54, 101], [68, 88]], "#6B4F38"); poly(g, [[50, 31], [107, 57], [50, 83], [-7, 57]], INK); poly(g, [[50, 35], [100, 57], [50, 79], [0, 57]], "#6CC05A");
        const cube = (x, y, s, a, b, d) => { poly(g, [[x, y - s * 0.5], [x + s, y], [x, y + s * 0.5], [x - s, y]], a); poly(g, [[x - s, y], [x, y + s * 0.5], [x, y + s * 1.6], [x - s, y + s * 1.1]], b); poly(g, [[x + s, y], [x, y + s * 0.5], [x, y + s * 1.6], [x + s, y + s * 1.1]], d); }; cube(50, 36, 22, "#F4E7C8", "#D8BE8A", "#B48F58"); cube(50, 14, 22, "#F4E7C8", "#D8BE8A", "#B48F58");
        poly(g, [[50, -27], [81, 10], [50, 27], [19, 10]], INK); poly(g, [[50, -22], [77, 10], [50, 23.5]], "#3E63B8"); poly(g, [[50, -22], [50, 23.5], [23, 10]], "#6E92E6"); poly(g, [[34, 44], [43, 48.5], [43, 67], [34, 62.5]], "#5A3A20"); poly(g, [[57, 33], [66, 28.5], [66, 40], [57, 44.5]], "#FFE08A"); block(g, 84, -20, 17, "#9BE26B"); 
    },
    cove(g, c) {   // the lighthouse, a cannon beside it, and a number on its way to 0
        poly(g, [[40, 2], [-26, -26], [-26, 22]], "rgba(255,236,170,.5)"); poly(g, [[40, 2], [108, -30], [108, 10]], "rgba(255,236,170,.35)"); poly(g, [[4, 88], [22, 70], [70, 68], [96, 84], [104, 106], [-6, 106]], INK); poly(g, [[10, 88], [26, 75], [68, 73], [90, 86], [97, 102], [2, 102]], "#7C8CA8"); poly(g, [[10, 88], [26, 75], [68, 73], [60, 82], [28, 86], [14, 100], [2, 102]], "#A9B7CD");
        poly(g, [[26, 86], [74, 86], [64, 10], [36, 10]], INK); for (let i = 0; i < 5; i++) { const y = 13 + i * 14, a = 11.6 + i * 1.75, b = a + 1.75; poly(g, [[50 - a, y], [50 + a, y], [50 + b, y + 14], [50 - b, y + 14]], i % 2 ? CREAM : "#F0573E"); poly(g, [[50 + a * 0.35, y], [50 + a, y], [50 + b, y + 14], [50 + b * 0.35, y + 14]], "rgba(3,7,22,.22)"); } rr(g, 42, 70, 16, 15, 7, INK);
        rr(g, 28, 6, 44, 8, 3, INK); rr(g, 34, -14, 32, 23, 4, INK); rr(g, 37.5, -11, 25, 17, 3, "#FFE9A8"); rr(g, 45, -9, 10, 13, 5, "#FFFFFF"); poly(g, [[30, -12], [70, -12], [50, -34]], INK); poly(g, [[36, -14.5], [64, -14.5], [50, -30]], "#2F66C4"); dot(g, 50, -35, 4, AMBER);
        for (const [x, y, t, k, r] of [[-6, 58, "8", "#1FA64A", 15], [104, 62, "\u22126", "#D3222A", 14]]) { dot(g, x + 1.5, y + 2.5, r + 3.4, INK); poly(g, [[x - 4, y + r + 6], [x + 4, y + r + 6], [x, y + r - 2]], k); dot(g, x, y, r + 2.2, "#FFFFFF"); dot(g, x, y, r, k); put(g, t, x, y, r * 1.25, "#FFFFFF"); }
    },
    duel(g, c) { kid(g, 18, 36, 0.96, SKY); kid(g, 82, 36, 0.96, c, 1); const p = Array.from({ length: 20 }, (_, i) => { const r = i % 2 ? 15 : 23, a = (i / 20) * TAU; return [50 + r * Math.sin(a), 38 - r * Math.cos(a)]; }); poly(g, p.map(([x, y]) => [x + 1.5, y + 2.5]), INK); poly(g, p, AMBER); put(g, "VS", 50, 38, 17, INK); },
};
function side(g, w, h, s) {
    const c = s.c, X = w / 2, Y = h * 0.63; const B = s.id === "depth" ? SEA : [mix(c, NAVY, 0.52), mix(c, "#0A1638", 0.62), mix(c, INK, 0.86)];
    g.fillStyle = down(g, h, [0, B[0]], [0.5, B[1]], [1, B[2]]); g.fillRect(0, 0, w, h);
    if (s.id === "blitz" || s.id === "drop" || s.wide) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.08, b = a + TAU / 36, R = h; poly(g, [[X, Y], [X + R * Math.sin(a), Y - R * Math.cos(a)], [X + R * Math.sin(b), Y - R * Math.cos(b)]], fade(s.wide && i > 8 ? SKY : c, 0.3)); }   // a machine for two: each player's side in their own color
    else [470, 390, 312, 236, 162].forEach((r, i) => { g.strokeStyle = fade(i % 2 ? mix(c, "#FFFFFF", 0.15) : c, 0.36 - i * 0.02); g.lineWidth = 30; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.stroke(); });
    const a = g.createRadialGradient(X, Y - 10, 10, X, Y - 10, w * 0.62); a.addColorStop(0, fade(mix(c, "#FFFFFF", 0.35), 0.5)); a.addColorStop(1, fade(c, 0)); g.fillStyle = a; g.fillRect(0, 0, w, h);   // a glow behind the picture
    g.save(); g.globalAlpha = 1; for (let i = 0; i < 3; i++) poly(g, [[-5, h - 86 + i * 26], [w + 5, h - 176 + i * 26], [w + 5, h - 176 + i * 26 + 13 - i * 3], [-5, h - 86 + i * 26 + 13 - i * 3]], [fade(mix(c, INK, 0.72), 0.9), fade(c, 0.8), fade(c, 0.35)][i]); g.restore();
    g.save(); g.translate(X - w * 0.31, Y - w * 0.36); g.scale(w * 0.0062, w * 0.0062); PIC[s.id](g, c); g.restore();
    const L = (s.wide ? "Play a|classmate" : s.t.replace(" ", "|")).toUpperCase().split("|"); g.save(); g.translate(X, h - 86); g.rotate(-0.13); L.forEach((t, i) => { const z = Math.min(56, fitText(g, t, w - 78, 56, FT)); word(g, t, 0, i ? 26 : -26, z, mix(c, INK, 0.25)); }); g.restore();
    g.fillStyle = down(g, h, [0, "rgba(3,7,22,0)"], [0.86, "rgba(3,7,22,0)"], [1, "rgba(3,7,22,.72)"]); g.fillRect(0, 0, w, h);
}

/* ---------- the lit sign: each game has its own scene and its own way of standing its letters ---------- */
const SCENE = {
    depth(g, w, h) {   // under the waves, the light coming down from the left
        for (const [x, q, a] of [[30, 40, 0.2], [150, 26, 0.15], [300, 44, 0.14], [430, 24, 0.12]]) poly(g, [[x, 0], [x + q, 0], [x + q - 70, h], [x - 90, h]], `rgba(255,255,255,${a})`); g.fillStyle = "#BFF1F5"; g.beginPath(); g.moveTo(0, -4); for (let x = 0; x <= w; x += 6) g.lineTo(x, 9 + 4.5 * Math.sin(x / 21)); g.lineTo(w, -4); g.fill();
        diver(g, 66, 116, 0.84); angler(g, w - 56, 52, 74); for (const [x, y, r] of [[118, 34, 6], [136, 22, 4], [w - 150, 138, 5], [w - 132, 126, 3.4], [30, 60, 4.4]]) { g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
    },
    blitz(g, w, h, c) { for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; poly(g, [[w / 2, h / 2], [w / 2 + w * Math.cos(a), h / 2 + w * Math.sin(a)], [w / 2 + w * Math.cos(a + 0.11), h / 2 + w * Math.sin(a + 0.11)]], fade(c, 0.36)); } bolt(g, 6, 16, 1.2, c); bolt(g, w - 118, 16, 1.2, c); },
    golf(g, w, h, c) { poly(g, [[0, h], [0, h * 0.78], [w * 0.3, h * 0.62], [w * 0.62, h * 0.74], [w, h * 0.46], [w, h]], fade(c, 0.5)); poly(g, [[0, h], [0, h * 0.92], [w * 0.45, h * 0.8], [w, h * 0.74], [w, h]], mix(c, NAVY, 0.25)); flag(g, w - 58, h * 0.58, 70, AMBER); const arc = (u) => [24 + (w - 82) * u, h * 0.64 - 104 * Math.sin(u * Math.PI)]; for (let i = 0; i < 13; i++) dot(g, ...arc(i / 20), 3.4, fade(CREAM, 0.35 + i * 0.05)); const [x, y] = arc(0.68); dot(g, x + 1.5, y + 2.5, 14, INK); dot(g, x, y, 12.5, "#FFFFFF"); [[-4, -3], [3, -5], [0, 1], [6, 2], [-6, 4], [1, 7]].forEach(([a, b]) => dot(g, x + a, y + b, 1.5, "#B9C6DA")); },
    bridge(g, w, h, c) { for (let i = 0; i < 12; i++) { const x = (i / 12) * w, d = w / 12; seg(g, [[x, h * 0.86], [x + d / 2, h * 0.12], [x + d, h * 0.86]], fade(c, 0.3), 5); } seg(g, [[0, h * 0.12], [w, h * 0.12]], fade(c, 0.42), 8); g.fillStyle = mix(c, NAVY, 0.15); g.fillRect(0, h * 0.84, w, 9); for (let x = 6; x < w; x += 40) rr(g, x, h * 0.84 + 12, 32, 11, 3, mix(c, NAVY, 0.45)); },
    drop(g, w, h, c) { const s = 32; [[0, 4, SKY], [1, 4, AMBER], [0, 3, "#46D08A"], [0, 2, SKY], [2, 4, "#46D08A"], [13.9, 4, SKY], [14.9, 4, "#46D08A"], [15.9, 4, AMBER], [15.9, 3, SKY], [14.9, 3, AMBER], [15.9, 2, "#46D08A"]].forEach(([x, y, k]) => block(g, x * (s + 1) + 2, h - (5 - y) * (s + 1) + 1, s, mix(k, NAVY, 0.12))); for (let i = 0; i < 18; i++) seg(g, [[16 + i * 31, 6], [16 + i * 31, 20 + ((i * 37) % 46)]], fade(c, 0.45), 6); },
    merge(g, w, h, c) { for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) rr(g, i * 62 - 6, j * 62 - 8, 56, 56, 9, fade((i + j) % 2 ? c : SKY, 0.2)); poly(g, [[6, h / 2 - 26], [30, h / 2], [6, h / 2 + 26]], CREAM); poly(g, [[w - 6, h / 2 - 26], [w - 30, h / 2], [w - 6, h / 2 + 26]], CREAM); },
    grid(g, w, h, c) { for (let i = -10; i <= 10; i++) seg(g, [[w / 2 + i * 20, h * 0.3], [w / 2 + i * 72, h]], fade(c, 0.5), 3); for (const y of [0.3, 0.37, 0.47, 0.61, 0.8]) seg(g, [[0, h * y], [w, h * y]], fade(c, 0.5), 3); block(g, 14, h - 62, 44, c); flag(g, 32, h - 26, 32, AMBER, INK); block(g, w - 60, h - 62, 44, mix(c, INK, 0.62), ""); put(g, "1", w - 38, h - 41, 28, CREAM); },
    duel(g, w, h, c) {   // a side each, player one's blue and player two's pink
        poly(g, [[0, 0], [w * 0.54, 0], [w * 0.46, h], [0, h]], mix(SKY, NAVY, 0.45)); poly(g, [[w * 0.54, 0], [w, 0], [w, h], [w * 0.46, h]], mix(c, "#2A0B2E", 0.4)); for (let i = 0; i < 7; i++) { seg(g, [[i * 34 - 20, h], [i * 34 + 40, 0]], fade(SKY, 0.35), 9); seg(g, [[w - i * 34 + 20, 0], [w - i * 34 - 40, h]], fade(c, 0.4), 9); }
        seg(g, [[w * 0.54, -4], [w * 0.46, h + 4]], CREAM, 5); kid(g, 66, 66, 1.5, SKY); kid(g, w - 66, 66, 1.5, c, 1);
    },
};
const STAND = {   // how the letters stand: [how far down, how far turned]
    depth: (i, n) => [-17 + 34 * (i / (n - 1)), 0.02], blitz: (i) => [i % 2 ? 4 : -4, i % 2 ? 0.03 : -0.03], golf: (i, n) => [10 - 22 * (i / (n - 1)), -0.045], bridge: (i, n) => [-11 * Math.sin((i / (n - 1)) * Math.PI) + 2, (i / (n - 1) - 0.5) * 0.1], drop: (i) => [i > 5 ? (i - 7.5) * 9 : -3, i > 5 ? (i % 2 ? 0.06 : -0.05) : 0], grid: () => [-4, 0], merge: (i, n) => [-3, 0], duel: () => [0, 0],
};
function sign(g, w, h, s) {
    const c = s.c, t = s.t.toUpperCase().replace(/ /g, s.wide ? "  " : " "); const B = s.id === "depth" ? SEA : [mix(c, NAVY, 0.3), mix(c, NAVY, 0.55), mix(c, INK, 0.78)]; g.fillStyle = down(g, h, [0, B[0]], [0.55, B[1]], [1, B[2]]); g.fillRect(0, 0, w, h); g.save(); SCENE[s.id](g, w, h, c); g.restore();
    const a = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.55); a.addColorStop(0, fade(mix(c, "#FFFFFF", 0.4), 0.42)); a.addColorStop(0.6, fade(c, 0.1)); a.addColorStop(1, "rgba(3,7,22,.42)"); g.fillStyle = a; g.fillRect(0, 0, w, h);   // brighter in the middle, where the lamp is
    const room = w - (s.room || { depth: 150, drop: 96, merge: 92, blitz: 150, golf: 126, grid: 150, duel: 244 }[s.id] || 62), z = fitText(g, t, room / 1.075, 92, FT); word(g, t, w / 2, h / 2 + 1, z, mix(c, INK, 0.12), STAND[s.id], 0.12);
}

/** The lit sign and the brushes it is painted with, for the machines on the Arcade page (js/cabScreens.js). */
export const paint = { word, sign, SCENE, STAND, mix, fade, rr, poly, dot, seg, put, flag, INK, NAVY, CREAM, AMBER, SKY };

/* ---------- the control deck: rings round the stick, soft shadows under the buttons, the screen's light along the back ---------- */
function deck(g, w, h, s) {
    const c = s.c, X = (x) => w / 2 + (x * w) / (s.wide ? 97.6 : 57.6), Y = (z) => ((z - DECK.z0) / (DECK.z1 - DECK.z0)) * h, k = h / 21.5, L = controls(s), n = L.buttons.length / L.sticks.length;
    g.fillStyle = mix(c, "#081230", 0.84); g.fillRect(0, 0, w, h);
    L.sticks.forEach((q, i) => {   // each player's half: rings round the stick, then a plate under the buttons, outlined
        const half = w / L.sticks.length; g.save(); g.beginPath(); g.rect(half * i, 0, half, h); g.clip(); for (let r = 9; r > 0; r--) { g.strokeStyle = fade(q.c, 0.5 - r * 0.035); g.lineWidth = 2.1 * k; g.beginPath(); g.arc(X(q.x), Y(q.z), (3.4 + r * 5) * k, 0, TAU); g.stroke(); } g.restore();
        const own = L.buttons.slice(i * n, i * n + n), x0 = Math.min(...own.map((b) => b.x - 4.4 * b.r)), x1 = Math.max(...own.map((b) => b.x + 4.4 * b.r)), z0 = Math.min(...own.map((b) => b.z - 4.2 * b.r)), z1 = Math.max(...own.map((b) => b.z + 4.2 * b.r)); rr(g, X(x0), Y(z0), X(x1) - X(x0), Y(z1) - Y(z0), 14, fade("#050B1F", 0.72)); g.strokeStyle = fade(q.c, 0.95); g.lineWidth = 2.4; g.stroke();
    });
    if (s.wide) seg(g, [[w / 2, 0], [w / 2, h]], fade(CREAM, 0.8), 3);
    const soft = (x, z, r, a) => { const G0 = g.createRadialGradient(X(x) + 2, Y(z) + 4, r * k * 0.55, X(x) + 2, Y(z) + 4, r * k * 1.28); G0.addColorStop(0, `rgba(2,5,16,${a})`); G0.addColorStop(1, "rgba(2,5,16,0)"); g.fillStyle = G0; g.beginPath(); g.arc(X(x) + 2, Y(z) + 4, r * k * 1.3, 0, TAU); g.fill(); };
    for (const q of L.sticks) { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, r = 6.9 * k; g.save(); g.translate(X(q.x) + r * Math.sin(a), Y(q.z) - r * Math.cos(a)); g.rotate(a); poly(g, [[-5, 3], [5, 3], [0, -5]], CREAM); g.restore(); } soft(q.x, q.z, 5, 0.95); } L.buttons.forEach((b) => soft(b.x, b.z, 3.5 * b.r, 0.95)); L.starts.forEach((b) => soft(b.x, b.z, 2.4, 0.9));
    let a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, fade(mix(c, "#FFFFFF", 0.25), 0.62)); a.addColorStop(0.1, fade(c, 0.34)); a.addColorStop(0.5, fade(c, 0.07)); a.addColorStop(1, "rgba(3,7,22,.16)"); g.fillStyle = a; g.fillRect(0, 0, w, h);
    a = g.createLinearGradient(0, 0, w, 0); const e = s.wide ? 0.035 : 0.06; a.addColorStop(0, "rgba(3,7,22,.7)"); a.addColorStop(e, "rgba(3,7,22,0)"); a.addColorStop(1 - e, "rgba(3,7,22,0)"); a.addColorStop(1, "rgba(3,7,22,.7)"); g.fillStyle = a; g.fillRect(0, 0, w, h);
}

/* ---------- the front under the deck: rings from the logo round the ticket slot, dark up under the deck and down by the floor ---------- */
function front(g, w, h, s) {
    const c = s.c, k = h / 52, Y = (y) => h - (y - 8) * k; g.fillStyle = down(g, h, [0, mix(c, INK, 0.88)], [0.3, mix(c, NAVY, 0.8)], [1, mix(c, INK, 0.9)]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < (s.wide ? 7 : 4); i++) { g.strokeStyle = fade(i % 2 ? CREAM : c, i % 2 ? 0.1 : 0.42 - i * 0.03); g.lineWidth = 3.1 * k; g.beginPath(); g.arc(w / 2, Y(33), (15.5 + i * 7) * k, 0, TAU); g.stroke(); }
    g.strokeStyle = fade(c, 0.85); g.lineWidth = 2; g.beginPath(); g.roundRect(8, 9, w - 16, h - 18, 10); g.stroke();
    const soft = (x, y, a, b, q) => { g.save(); g.shadowColor = `rgba(2,5,16,${q})`; g.shadowBlur = 16; g.shadowOffsetY = 5; rr(g, w / 2 + x * k, Y(y), a * k, b * k, 6, "#040916"); g.restore(); }; soft(-15, 58, 30, 18.6, 1); soft(-11, 38, 22, 8.6, 1); soft(-16, 27, 32, 9, 0.9);
    g.fillStyle = down(g, h, [0, "rgba(2,5,16,.9)"], [0.13, "rgba(2,5,16,.42)"], [0.34, "rgba(2,5,16,0)"], [0.7, "rgba(2,5,16,0)"], [1, "rgba(2,5,16,.7)"]); g.fillRect(0, 0, w, h);
    const a = g.createLinearGradient(0, 0, w, 0), e = s.wide ? 0.06 : 0.1; a.addColorStop(0, "rgba(2,5,16,.75)"); a.addColorStop(e, "rgba(2,5,16,0)"); a.addColorStop(1 - e, "rgba(2,5,16,0)"); a.addColorStop(1, "rgba(2,5,16,.75)"); g.fillStyle = a; g.fillRect(0, 0, w, h);
}

/* ---------- the small print ---------- */
const HOW = { depth: ["Right answers take you down. Harder math goes deeper."], blitz: ["One minute. How many facts can you get right?"], golf: ["Type the slope that sends the ball to the flag."], bridge: ["Find the x that keeps both sides even."], drop: ["Right answers bring in pieces. Clear the rows."], merge: ["Right answers earn slides. Join matching tiles."], grid: ["Right answers open squares. Read the numbers."], duel: ["Start a room and share your code.", "Most facts right wins."],
    mast: ["Right answers earn jumps. Climb to the nest."], glass: ["Draw a window. Right answers win powers."], stead: ["Right answers bring blocks. Build your island."], cove: ["Build your defense. Pop every balloon."] };
/** How to play, printed where the sticks don't hide it. */
function strip(g, w, h, s) {
    g.fillStyle = "#060C1E"; g.fillRect(0, 0, w, h); g.fillStyle = fade(s.c, 0.9); g.fillRect(0, h - 2.5, w, 2.5); const k = w / (s.wide ? 92.4 : 52.4), at = s.wide ? [-31, 18] : [-12];   // at: where each line starts
    HOW[s.id].forEach((t, i) => {
        const room = (i ? 24 : 34) * k, z = fitText(g, t, room, h * 0.6, FB, 700), x = w / 2 + at[i] * k + (room - g.measureText(t).width) / 2 + 3 * k;
        poly(g, [[x - 2.4 * k, h * 0.26], [x - 0.9 * k, h * 0.48], [x - 2.4 * k, h * 0.7]], s.c); g.font = "700 " + z + "px " + FB; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = CREAM; g.fillText(t, x, h * 0.5);
    });
}
/** Speaker holes, painted light so each machine can tint them. The bottom edge is the one by the screen. */
function holes(g, w, h) { g.fillStyle = down(g, h, [0, "#6B7488"], [0.35, "#3A4156"], [1, "#171B28"]); g.fillRect(0, 0, w, h); const R = 68; for (let q = 0; q < 2; q++) { const x0 = (w * (q + 0.5)) / 2; g.save(); g.translate(x0, h * 0.52); g.scale(1, 0.56); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-R * 1.62, -R * 0.94, R * 3.24, R * 1.88, 34); g.fill(); g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 3; g.stroke(); for (let j = -3; j <= 3; j++) for (let i = -7; i <= 7; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * 13.6, y = j * 16.6; if (Math.abs(x) > 98) continue; dot(g, x, y + 1.8, 5, "rgba(255,255,255,.4)"); dot(g, x, y, 5, "#000000"); } g.restore(); } }
/** A lit slot in the coin door. */
function slot(g, w, h, s, t) { const a = g.createRadialGradient(w / 2, h * 0.36, 4, w / 2, h * 0.36, h * 0.72); a.addColorStop(0, mix(s.c, "#FFFFFF", 0.55)); a.addColorStop(0.6, s.c); a.addColorStop(1, mix(s.c, INK, 0.5)); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.font = "15px " + PX; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, w / 2 + 1, 21); rr(g, w / 2 - 9, 36, 18, 44, 9, fade(INK, 0.35)); rr(g, w / 2 - 4, 40, 8, 36, 4, "#02040C"); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(w / 2 + 4.5, 42, 1.6, 32); }
function tick(g, w, h, s) { g.fillStyle = mix(s.c, INK, 0.82); g.fillRect(0, 0, w, h); g.font = "12px " + PX; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = mix(s.c, "#FFFFFF", 0.5); g.fillText("TICKETS", w / 2 + 1, h / 2 + 1); for (const x of [9, w - 9]) poly(g, [[x - 6, h / 2 - 4], [x + 6, h / 2 - 4], [x, h / 2 + 5]], AMBER); }
/** The top of a button: lit from inside, dished, with a mark on it. White, so each button can have its own color. */
function cap(g, w, h, m) {
    const R = w / 2; let a = g.createRadialGradient(R, R * 1.24, 2, R, R, R); a.addColorStop(0, "#FFFFFF"); a.addColorStop(0.7, "#E4E4E4"); a.addColorStop(1, "#8E8E8E"); g.fillStyle = a; g.fillRect(0, 0, w, h); a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, "rgba(0,0,0,.34)"); a.addColorStop(0.5, "rgba(0,0,0,0)"); g.fillStyle = a; g.fillRect(0, 0, w, h);
    const turn = { up: 0, right: 1, down: 2, left: 3 }[m], I = "#0A1024"; if (turn != null) { g.save(); g.translate(R, R); g.rotate((turn * TAU) / 4); poly(g, [[0, -19], [17, 1], [7, 1], [7, 17], [-7, 17], [-7, 1], [-17, 1]], I); g.restore(); }
    else if (m === "turn") { g.strokeStyle = I; g.lineWidth = 7; g.lineCap = "butt"; g.beginPath(); g.arc(R, R + 1, 13, -0.2, 4.5); g.stroke(); poly(g, [[R - 5, R - 22], [R + 11, R - 13], [R - 4, R - 2]], I); }
    else if (m === "check") seg(g, [[R - 15, R + 1], [R - 4, R + 12], [R + 15, R - 12]], I, 8.5); else if (m === "flag") flag(g, R - 8, R + 18, 35, I, I); else if (m === "dig") { g.strokeStyle = I; g.lineWidth = 6; g.strokeRect(R - 14, R - 14, 28, 28); dot(g, R, R, 5, I); } else put(g, m, R, R, m.length > 1 ? 32 : 46, I);
}

/* ---------- where every picture goes on the 2048 sheet: [x, y] of its corner, 8 dots from the next one. Eight machines fill it right up, so each has a place
   of its own here, by its number in SETS, and one that isn't in the hall leaves its places empty. Move a machine's art by eights (8, 16, 24 ...) and
   its smaller copies stay dot for dot the same ---------- */
const run = (n, x, y, dx) => Array.from({ length: n }, (_, k) => [x + dx * k, y]);
const PLACE = {
    side: [...run(7, 4, 4, 292), [1648, 593]], top: [...run(3, 4, 593, 548), ...run(3, 4, 767, 548), [4, 941], [1092, 1663]], holes: [[552, 941]],
    deck: [[1120, 941], ...run(4, 4, 1131, 508), ...run(2, 4, 1321, 508), [1092, 1837]], front: [...run(3, 1020, 1321, 272), ...run(4, 4, 1565, 272), [1836, 1321]],
    free: [...run(7, 1092, 1565, 80), [1880, 1837]], play: [...run(5, 1652, 1565, 80), ...run(2, 4, 1809, 80), [1960, 1837]],
    strip: [...run(2, 4, 1907, 508), ...run(2, 4, 1949, 508), ...run(2, 4, 1517, 508), [4, 1991], [1092, 2009]], tick: [[1908, 881], [1908, 921], ...run(4, 516, 1995, 128), [1908, 963], [1908, 1003]],
    cap: [...run(12, 164, 1809, 72), [1020, 1913], ...run(2, 1884, 1937, 72), ...[593, 665, 737, 809].flatMap((y) => run(2, 1908, y, 72))],
};
/** The same for the class games' own sheet, 1536 across: room for four. */
const PLACE2 = {
    side: run(4, 4, 4, 292), top: [...run(2, 4, 593, 548), ...run(2, 4, 767, 548)], deck: [...run(3, 4, 941, 508), [4, 1131]], front: [[1176, 4], [1176, 248], [1100, 593], [1020, 1131]], holes: [[4, 1321]], strip: [1131, 1173, 1215, 1257].map((y) => [512, y]),
    free: [[1372, 593], [1372, 691], [1372, 789], [1292, 1131]], play: [[1452, 593], [1452, 691], [1452, 789], [1372, 1131]], tick: [1229, 1267, 1305, 1343].map((y) => [1292, y]), cap: run(21, 4, 1419, 72),
};
/** How big each one is: [across, down]. The wide machine's own come second. */
const SIZE = { side: [[284, 581], [252, 530]], top: [[540, 166], [944, 166]], holes: [[560, 90]], deck: [[500, 182], [780, 164]], front: [[264, 236], [208, 236]], free: [[72, 90]], play: [[72, 90]], strip: [[500, 34], [900, 34]], tick: [[120, 30]], cap: [[64, 64]] };
/** All the machines' art. A list is all the first machines or all the later ones, never both: each kind has its own sheet. */
export function cabArts(sh, list) {
    const S = sh.canvas.width, e = 0.7 / S, caps = {}, out = {}, later = list.length > 0 && LATER.includes(list[0].id), order = later ? LATER : Object.keys(SETS), spots = later ? PLACE2 : PLACE, one = (k, n, wide, f) => { const [x, y] = spots[k][n], [w, h] = SIZE[k][wide ? 1 : 0] || SIZE[k][0]; sh.again({ box: [x, y, w, h] }, (g) => f(g, w, h)); return { u0: x / S + e, u1: (x + w) / S - e, v0: 1 - (y + h) / S + e, v1: 1 - y / S - e }; };
    const each = (k, f) => list.forEach((s) => { (out[s.id] = out[s.id] || {})[k] = one(k, order.indexOf(s.id), s.wide, (g, w, h) => f(g, w, h, s)); });
    each("side", side); each("top", sign); const speaker = one("holes", 0, 0, holes); each("deck", deck); each("front", (g, w, h, s) => front(g, s.wide ? w * 2 : w, h, s)); each("free", (g, w, h, s) => slot(g, w, h, s, "FREE")); each("play", (g, w, h, s) => slot(g, w, h, s, "PLAY"));
    let n = 0; list.forEach((s) => { const L = controls(s); [...L.buttons, ...L.starts].forEach((b) => { if (!caps[b.m]) caps[b.m] = one("cap", n++, 0, (g, w, h) => cap(g, w, h, b.m)); }); out[s.id].caps = caps; out[s.id].holes = speaker; });
    each("tick", tick); each("strip", strip); return out;
}

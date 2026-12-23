/* What plays on each cabinet while nobody is at it: 160 x 120 pictures, drawn small on purpose so they look like old games
   (and cost next to nothing). Every machine goes round the same way: its title, a little real play, then "walk up to play".
   Block Drop, Number Merge and Safe Grid play themselves with the hub's own rules (js/arcadeBoards.js) and the hub's own colors.
   The glass curves, so everything that matters stays 10 pixels in from the edge. Every fact, slope and equation here is true.
   Play a classmate has a wider glass, so its run() makes its own picture WIDE; everything here measures the picture it is given.
   MAKERS[stop id](color) -> run(g, t): draws the picture at t seconds. at(yes): someone is standing at the next one drawn.
   ready(g, k, title, color, t): the push into a screen, k 0..1. won(g, t, n, fed, color): after a game, n XP and the tickets out so far. */
import * as B from "./arcadeBoards.js?v=6";
import { namesOf } from "./sameValue.js?v=1";
export const W = 160, H = 120, PX = '"Press Start 2P", ui-monospace, monospace';
const WIDE = 296;   // the two-player machine's picture: as wide as its glass, or its letters would stretch
const NAVY = "#0B2559", PALE = "#DCEBFF", DIM = "#5C7CC0", SKY = "#7FAEDD", LIGHT = "#B9D3EE", AMBER = "#F2B33D", GREEN = "#46D08A", PINK = "#F28CB8";
const { floor, round, max, min, sin, cos, sqrt, abs, PI } = Math, c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (k) => 1 - (1 - c01(k)) ** 3, back = (k) => { const q = c01(k) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };

/* ---------- the small tools: boxes, colors, rings, text ---------- */
const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); };
const clear = (g, c = "#000") => { g.fillStyle = c; g.fillRect(0, 0, g.canvas.width, H); };
const mix = (a, b, t) => { let o = "#"; for (const i of [1, 3, 5]) { const x = parseInt(a.slice(i, i + 2), 16); o += round(x + (parseInt(b.slice(i, i + 2), 16) - x) * t).toString(16).padStart(2, "0"); } return o; };
const page = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); };
const PAL = new Map(), pal = (c) => { let p = PAL.get(c); if (!p) PAL.set(c, (p = { c, hi: mix(c, "#FFFFFF", 0.55), lo: mix(c, "#000000", 0.35), dk: mix(c, "#000000", 0.62), dim: mix(c, "#000000", 0.8), deep: mix(c, "#000000", 0.9) })); return p; };
/** Plain words in the arcade font (8, 16 or 24 tall, so every dot lands on a pixel). */
const say = (g, t, x, y, c = PALE, s = 8, al = "center") => { g.font = s + "px " + PX; g.textAlign = al; g.textBaseline = "top"; g.fillStyle = c; g.fillText(t, round(x), round(y)); };
/** A square block with a lit top and a shaded foot. */
const block = (g, x, y, s, c) => { const p = pal(c); px(g, x, y, s, s, p.c); px(g, x, y, s, 1, p.hi); px(g, x, y, 1, s - 1, p.hi); px(g, x + 1, y + s - 1, s - 1, 1, p.lo); };
/** A ring w thick, in whole pixels (w = r fills it in). */
const hoop = (g, cx, cy, r, w, c) => { g.fillStyle = c; r = round(r); const q = r - w; for (let y = max(-r, -cy); y <= r && cy + y < H; y++) { const a = round(sqrt(r * r + r - y * y)), b = abs(y) < q ? round(sqrt(q * q + q - y * y)) : 0; if (b > 0) { g.fillRect(cx - a, cy + y, a - b, 1); g.fillRect(cx + b + 1, cy + y, a - b, 1); } else g.fillRect(cx - a, cy + y, a * 2 + 1, 1); } };
/** A faint ring for the background, drawn in one go (w = r fills it in). */
const soft = (g, cx, cy, r, w, c) => { if (r <= 0) return; g.beginPath(); if (w >= r) { g.fillStyle = c; g.arc(cx + 0.5, cy + 0.5, r, 0, 7); g.fill(); } else { g.strokeStyle = c; g.lineWidth = w; g.arc(cx + 0.5, cy + 0.5, r - w / 2, 0, 7); g.stroke(); } };
/** Part of a ring, k0..k1 of the way round from the top, in 48 pieces like a row of lamps. */
const ARCS = new Map(), ARC = 48;
const arc = (g, cx, cy, r, w, k0, k1, c) => {
    const id = r * 100 + w; let a = ARCS.get(id); if (!a) { ARCS.set(id, (a = Array.from({ length: ARC }, () => []))); const q = r - w; for (let y = -r; y <= r; y++) { let was = -1, x0 = 0; for (let x = -r - 1; x <= r + 1; x++) { const d = x * x + y * y, s = d <= r * r + r && d > q * q + q ? floor((((Math.atan2(x, -y) / PI / 2 + 1) % 1) * ARC + 0.0001) % ARC) : -1; if (s !== was) { if (was >= 0) a[was].push(x0, y, x - x0); was = s; x0 = x; } } } }
    g.fillStyle = c; for (let i = floor(k0 * ARC); i < k1 * ARC; i++) { const s = a[((i % ARC) + ARC) % ARC]; for (let j = 0; j < s.length; j += 3) g.fillRect(cx + s[j], cy + s[j + 1], s[j + 2], 1); }
};
/** The picture seen through a round hole: how one part of the show gives way to the next. */
const iris = (g, r, c) => { const cx = g.canvas.width >> 1; g.fillStyle = "#000"; for (let y = 0; y < H; y++) { const d = r * r - (y - 60) * (y - 60), a = d > 0 ? round(sqrt(d)) : 0; if (a < cx) { g.fillRect(0, y, cx - a, 1); g.fillRect(cx + a, y, cx - a, 1); } } if (r > 3) hoop(g, cx, 60, r + 2, 3, c); };
/** Little sparks flying out from a spot: u is how long ago it happened, in seconds. */
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const sparks = (g, x, y, u, c, n = 10, far = 22) => { if (CALM || u < 0 || u > 0.6) return; const e = ease(u / 0.6), s = u < 0.3 ? 2 : 1; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + 0.3, d = far * e * (i % 2 ? 1 : 0.65); px(g, x + cos(a) * d - 1, y + sin(a) * d + 10 * u * u - 1, s, s, i % 3 ? c : "#fff"); } };

/* ---------- our own block letters, 8 cells tall ---------- */
const FONT = new Map(); { const F = "A678fcccccfcfcccccB6f8fcccf8f8ccfcf8C67cfcc0c0c0c0fc7cD6f8fcccccccccfcf8E6fcfcc0f8f8c0fcfcF6fcfcc0f8f8c0c0c0G67cfcc0c0dcccfc7cH6ccccccfcfcccccccI2c0c0c0c0c0c0c0c0J60c0c0c0cccccfc78K6ccccd8f0f0d8ccccL6c0c0c0c0c0c0fcfcM8c3e7ffffdbc3c3c3N7c6e6f6fedecec6c6O678fcccccccccfc78P6f8fcccccfcf8c0c0Q678fcccccccdcfc7cR6f8fcccccf8f8ccccS67cfcc0f87c0cfcf8T6fcfc303030303030U6ccccccccccccfc78V6ccccccccccfc7830W8c3c3c3dbffffe7c3X6cccc78303078ccccY6ccccccfc78303030Z6fcfc1c3870e0fcfc0678fcccccccccfc78143070f0303030303026f8fc0c1c78e0fcfc36f8fc0c38380cfcf846ccccccfcfc0c0c0c56fcfcc0f8fc0cfcf86678f8c0f8fcccfc7876fcfc0c18383030308678fccc7878ccfc789678fcccfc7c0c7c78+6003030fcfc303000-5000000f8f8000000*600ccfc7878fccc00:6303000fcfc003030=50000f8f800f8f800^4f030f0c0f0000000~60c0c1818d8f07020/5181830306060c0c0?6f8fc0c3c30003030!2c0c0c0c0c000c0c0x60000cc78303078cc(43060c0c0c0c06030)4c0603030303060c0,3000000000060c0c0%7c6cc0c18306066c6"; for (let i = 0; i < F.length; i += 18) FONT.set(F[i], { w: +F[i + 1], r: Array.from({ length: 8 }, (_, k) => parseInt(F.substr(i + 2 + k * 2, 2), 16)) }); FONT.set(" ", { w: 3, r: new Array(8).fill(0) }); }
/** How a set of letters is painted. f: 8 colors from top to foot, e: the dark edge, side: the block's side, d: how deep. */
const paint = (f, e = "", side = "", d = 0) => ({ f, e, side, d, m: [] });
const flat = (c) => paint([c, c, c, c, c, mix(c, "#000000", 0.16), mix(c, "#000000", 0.16), mix(c, "#000000", 0.16)]);
const logo = (c, d = 3) => { const w = "#FFFFFF", k = "#000000"; return paint([mix(c, w, 0.86), mix(c, w, 0.5), mix(c, w, 0.24), mix(c, w, 0.08), mix(c, k, 0.24), mix(c, k, 0.14), c, mix(c, w, 0.3)], "#02040C", mix(c, k, 0.66), d); };
const WHITE = flat("#FFFFFF"), LEMON = flat(AMBER), MINT = flat(GREEN), CLOUD = flat(LIGHT);
function letter(ch, s, st) {   // one letter, painted once and kept
    const m = st.m[s] || (st.m[s] = new Map()); let q = m.get(ch); if (q) return q; const G = FONT.get(ch) || FONT.get("?"), w = G.w * s, h = 8 * s, on = new Uint8Array(w * h), cell = (x, y) => (x >= 0 && x < G.w && y >= 0 && y < 8 ? (G.r[y] >> (7 - x)) & 1 : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = floor(x / s), j = floor(y / s), dx = x % s === 0 ? -1 : x % s === s - 1 ? 1 : 0, dy = y % s === 0 ? -1 : y % s === s - 1 ? 1 : 0; let v = cell(i, j); if (s > 1 && dx && dy) { const a = cell(i + dx, j), b = cell(i, j + dy); if (v && !a && !b) v = 0; else if (!v && a && b) v = 1; } on[y * w + x] = v; }
    const at = (x, y) => x >= 0 && x < w && y >= 0 && y < h && on[y * w + x], put = (test, col) => { const g = page(w + 4, h + 4 + st.d); for (let y = 0; y < h + 4 + st.d; y++) for (let x = 0; x < w + 4; x++) if (test(x - 2, y - 2)) { g.fillStyle = typeof col === "string" ? col : col(x - 2, y - 2); g.fillRect(x, y, 1, 1); } return g.canvas; };
    const deep = (x, y) => { for (let k = 0; k <= st.d; k++) if (at(x, y - k)) return true; return false; };
    q = { w, face: put(at, (x, y) => st.f[floor(y / s)]), glint: put(at, "#FFFFFF"), back: null };
    if (st.e) { const g = page(w + 4, h + 4 + st.d); g.drawImage(put((x, y) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (deep(x + a, y + b)) return true; return false; }, st.e), 0, 0); g.drawImage(put(deep, st.side), 0, 0); q.back = g.canvas; } m.set(ch, q); return q;
}
const wide = (t, s, gap = s) => { let w = -gap; for (const ch of t) w += (FONT.get(ch) || FONT.get("?")).w * s + gap; return w; };
/** Block letters. al: 0 from the left, 0.5 centered, 1 from the right. hop(i) -> how far letter i is off its line. */
function big(g, t, x, y, s, st, al = 0, gap = s, hop = null) {
    x = round(x - wide(t, s, gap) * al); y = round(y); if (st.e) { let a = x, i = 0; for (const ch of t) { const q = letter(ch, s, st); g.drawImage(q.back, a - 2, y - 2 + (hop ? round(hop(i)) : 0)); a += q.w + gap; i++; } }
    let i = 0; for (const ch of t) { const q = letter(ch, s, st); g.drawImage(q.face, x - 2, y - 2 + (hop ? round(hop(i)) : 0)); x += q.w + gap; i++; } return x - gap;
}
/** A bright bar passing over letters that are already there: at is where it is now. */
function gleam(g, t, x, y, s, st, gap, at) { x = round(x - wide(t, s, gap) / 2); for (const ch of t) { const q = letter(ch, s, st); for (let k = 0; k < 4; k++) { const a = round(at - k * 3) - x, b = max(0, a), e = min(q.w, a + 7); if (e > b) g.drawImage(q.glint, b + 2, 2 + k * 2 * s, e - b, 2 * s, x + b, round(y) + k * 2 * s, e - b, 2 * s); } x += q.w + gap; } }
/** Narrow little letters, 4 x 7, for the numbers beside a grid and for a phone held upright. */
const THIN = new Map(); { const F = "A4699F999B4E99E99EC46988896D4E99999EE4F88E88FF4F88E888G4698B996H4999F999I3E44444EJ41111996K49ACCA99L4888888FM49FF9999N49DDBB99O46999996P4E99E888Q469999A5R4E99EA99S4788611ET3E444444U49999996V49999966W49999FF9X49966699Y3AAA4444Z4F12448F046999996134C4444E24691248F34E11611E44999F11154F88E11E64688E99674F112244846996996946997116-3000E000/32244488!18888808+3004E400.10000008%3A24448A"; for (let i = 0; i < F.length; i += 9) THIN.set(F[i], { w: +F[i + 1], r: Array.from({ length: 7 }, (_, k) => parseInt(F[i + 2 + k], 16)) }); }
const thinW = (t) => { let w = -1; for (const ch of t) w += (THIN.has(ch) ? THIN.get(ch).w : 2) + 1; return w; };
function thin(g, t, x, y, c, al = 0) { x = round(x - thinW(t) * al); y = round(y); g.fillStyle = c; for (const ch of t) { const q = THIN.get(ch); if (!q) { x += 3; continue; } for (let r = 0; r < 7; r++) for (let k = 0; k < q.w; k++) if ((q.r[r] >> (3 - k)) & 1) { let n = 1; while (k + n < q.w && (q.r[r] >> (3 - k - n)) & 1) n++; g.fillRect(x + k, y + r, n, 1); k += n; } x += q.w + 1; } }

let NEAR = false, FLAT = false;   // someone is standing at this cabinet; it is a card on the Arcade page, so nobody walks up to it
export const at = (yes, flat = false) => { NEAR = yes; FLAT = flat; };

/* ---------- the round every machine goes: title, real play, "walk up to play" ---------- */
const TITLE = 2.8, CALL = 2.4;
/** name: the title's two lines. art(g, x, y, u): its emblem. play(g, u, dt, n): the demo, n = which time round. at0: where to start. w: how wide its picture is. */
function show(c, name, art, play, len, at0, w = W) {
    const all = TITLE + len + CALL, st = logo(c), call = logo(AMBER), p = pal(c), S = name.map((t) => { for (const gap of [3, 2, 1]) if (wide(t, 3, gap) <= w - 22) return gap; return 1; }); let u = at0, last = null, was = false, away = 9, n = 0;
    return (g, t) => {
        let dt = last == null ? 0 : t - last; if (!(dt >= 0 && dt < 1.5)) dt = 0.1; last = t; if (NEAR && !was && away > 4 && u > TITLE) { u = 0; n++; } was = NEAR; away = NEAR ? 0 : away + dt; u += dt; if (u >= all) { u -= all; n++; }
        const cx = w >> 1; clear(g);
        if (u < TITLE) {   // the title: rings open up, the emblem plays, the letters drop in and a gleam runs over them
            const k = ease(u / 0.9); for (let i = 0; i < 4; i++) soft(g, cx, 30, 14 + k * (12 + i * 22), 3, i % 2 ? p.deep : p.dim); art(g, cx, 28, u);
            let i0 = 0; name.forEach((t2, r) => { const base = i0; big(g, t2, cx, 53 + r * 28, 3, st, 0.5, S[r], (i) => { const q = c01((u - 0.12 - (base + i) * 0.055) / 0.42); return q <= 0 ? -140 : -(1 - back(q)) * 46; }); if (u > 1.35) gleam(g, t2, cx, 53 + r * 28, 3, st, S[r], cx - 90 + (u - 1.35) * 190 - r * 14); i0 += t2.length; });
        } else if (u < TITLE + len) play(g, u - TITLE, dt, n); else {   // the call: come and play
            const v = u - TITLE - len, near = NEAR || FLAT, a = near ? "PRESS" : "WALK UP", b = near ? "PLAY" : "TO PLAY", s = 3, y = 30; for (let i = 0; i < 3; i++) { const r = 30 + ((v * 26 + i * 24) % 72); soft(g, cx, 60, r, 2, r > 80 ? p.deep : p.dim); }
            const hop = (i) => (near ? 0 : -2.4 * max(0, sin(v * 6 - i * 0.55))); big(g, a, cx, y, s, st, 0.5, 2, hop); big(g, b, cx, y + 31, s, call, 0.5, 2, hop);
            const d = floor(v * 4) % 4; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const q = i === d ? AMBER : p.dk, x = cx - 17 + i * 17, h = near ? 99 + j : 103 - j; px(g, x - 5 + j, h, 3, 1, q); px(g, x + 3 - j, h, 3, 1, q); }   // arrows: up to the machine, or down to the buttons
        }
        const e = min(u, abs(u - TITLE), abs(u - TITLE - len), all - u); if (e < 0.28) iris(g, (e / 0.28) * (cx + 8), c);
    };
}
/* A question and its answer being typed, for the board games: right answers are what makes the board move. */
const ASK = 1.5;
const quiz = (list) => { let i = 0; return { next() { i = (i + 1) % list.length; }, draw(g, x, y, u) { const [a, b] = list[i]; ask(g, a, x, y, 2); const n = floor((u - 0.5) / 0.2); if (n >= 0) big(g, ("=" + b).slice(0, n + 1), x, y + 20, 2, n > b.length ? MINT : LEMON); else if (u % 0.5 < 0.32) px(g, x, y + 33, 10, 2, AMBER); } }; };
/** A fact in block letters; a square root gets its bar over the number. */
const ask = (g, t, x, y, s, st = WHITE, al = 0) => { x = round(x - wide(t, s) * al); big(g, t, x, y, s, st); if (t[0] === "~") px(g, x + 5 * s, y, wide(t, s) - 5 * s + (s > 2 ? 1 : 0), s - (s > 2 ? 1 : 0), "#fff"); };

/* ---------- Slope Golf: type the slope, and the ball rolls up (or down) its own staircase ---------- */
const pin = (g, x, y, h, u, c = AMBER) => { px(g, x, y - h, 1, h + 1, "#fff"); for (let i = 0; i < 9; i++) { const d = round(sin(u * 7 - i * 0.7) * (i / 9)), k = 7 - floor(i * 0.75); px(g, x + 1 + i, y - h + d + floor(i * 0.35), 1, k, i < 2 ? "#FFD98A" : c); } };
const golfBall = (g, x, y) => { x = round(x); y = round(y); px(g, x - 3, y - 2, 7, 5, "#fff"); px(g, x - 2, y - 3, 5, 7, "#fff"); px(g, x - 1, y + 2, 4, 1, LIGHT); px(g, x + 2, y + 1, 2, 1, LIGHT); px(g, x + 3, y - 1, 1, 2, LIGHT); };
const STEP1 = flat(SKY), STEP2 = flat(PINK);
function golf(c) {
    // [ball, hole, the slope typed, one step across, one step up]: slope = (hole y - ball y) / (hole x - ball x)
    const HOLES = [[[0, 0], [8, 6], "3/4", 4, 3], [[1, 6], [10, 0], "-2/3", 3, -2], [[0, 1], [8, 5], "1/2", 2, 1], [[6, 0], [8, 6], "3", 1, 3]], X = (x) => 24 + x * 10, Y = (y) => 98 - y * 10, p = pal(c), T = 5.4;
    const bg = page(W, H); clear(bg); for (let x = 1; x <= 12; x++) px(bg, X(x), Y(6) - 4, 1, 64, "#0B3323"); for (let y = 1; y <= 6; y++) px(bg, X(0), Y(y), 124, 1, "#0B3323"); px(bg, X(0), Y(6) - 4, 1, 65, p.lo); px(bg, X(0), Y(0), 124, 1, p.lo); for (let x = 2; x <= 12; x += 2) thin(bg, String(x), X(x) + 0.5, 101, p.lo, 0.5); for (let y = 2; y <= 6; y += 2) thin(bg, String(y), 20, Y(y) - 3, p.lo, 1);
    const art = (g, x, y, u) => { const q = c01((u - 0.5) / 0.7); for (let i = 0; i < 9; i++) { const a = round(38 * sqrt(1 - ((9 - i) / 9.6) ** 2)); px(g, x - a, y + 9 + i, a * 2, 1, i < 2 ? p.hi : i < 5 ? c : p.lo); } px(g, x + 8, y + 12, 13, 3, "#02110A"); pin(g, x + 14, y + 12, 26, u); if (q < 1) golfBall(g, x - 24 + 38 * q, y + 7 - abs(sin(q * PI * 2)) * 14 * (1 - q * 0.6)); else sparks(g, x + 14, y + 10, u - 1.2, AMBER, 10, 18); };
    return show(c, ["SLOPE", "GOLF"], art, (g, u, dt, n) => {
        const h = HOLES[(n * 2 + floor(u / T)) % HOLES.length], v = u % T, [a, b, t, run, rise] = h, k = c01((v - 2.4) / 1.5), dx = b[0] - a[0], dy = b[1] - a[1], m = dx / run; g.drawImage(bg.canvas, 0, 0);
        say(g, "SLOPE", 14, 14, c, 8, "left"); const q = floor((v - 0.9) / 0.32); if (q < 0) { if (v % 0.5 < 0.32) big(g, "?", 62, 10, 2, LEMON); } else big(g, t.slice(0, q + 1), 62, 10, 2, k > 0 ? WHITE : LEMON);
        px(g, X(b[0]) - 4, Y(b[1]) - 1, 9, 3, "#000"); px(g, X(b[0]) - 3, Y(b[1]) + 1, 7, 1, p.lo); pin(g, X(b[0]), Y(b[1]), 13, k < 1 ? 0.6 : v);
        // the staircase: across by the bottom number, up (or down) by the top number, again and again
        for (let i = 0; i < m && k > 0; i++) { const x0 = a[0] + i * run, y0 = a[1] + i * rise, r = c01((k * m - i) * 1.6), s = c01((k * m - i) * 1.6 - 0.6); if (r <= 0) break; for (let j = 1; j < run * 10 * r; j++) { const l = (abs(rise) / run) * j; px(g, X(x0) + j, rise > 0 ? Y(y0) - l : Y(y0), 1, l + 1, "#0F4A33"); } px(g, X(x0), Y(y0) - (rise > 0 ? 0 : 1), run * 10 * r + 1, 2, SKY); if (s > 0) { const l = abs(rise) * 10 * s; px(g, X(x0 + run) - 1, rise > 0 ? Y(y0) - l : Y(y0), 2, l + 1, PINK); } }
        if (k * m > 0.9) { const x = X(a[0] + run / 2), up = rise > 0; big(g, String(run), x + 0.5, Y(a[1]) - (up ? 10 : 11), 1, STEP1, 0.5); big(g, String(rise), X(a[0] + run) + 4, Y(a[1] + rise / 2) - 4, 1, STEP2); }
        if (k > 0) for (let i = 0; i <= 14 * k; i++) { const s = i / 14; px(g, X(a[0] + dx * s) - 1, Y(a[1] + dy * s) - 1, 2, 2, "#fff"); }
        if (k < 1) golfBall(g, X(a[0] + dx * k), Y(a[1] + dy * k) - (v < 0.5 ? abs(cos(v * 9)) * 9 * (1 - v * 2) : 0)); else { sparks(g, X(b[0]), Y(b[1]) - 2, v - 3.9, AMBER, 12, 20); big(g, "IN!", 150, 10, 2, MINT, 1, 2, (i) => -(1 - back((v - 3.9 - i * 0.08) / 0.3)) * 14); }
    }, T * 2, 0.6);
}

/* ---------- Depth Finder: a right answer takes the sub down, and harder math goes deeper. One question with one answer, one they make up (a good answer, then a
   deeper one, which is the one that counts), then the rest of the dive. ---------- */
/** What the show types, and how deep the real game goes for it (js/depthCore.js; tools/hub/depth.test.mjs checks every one). end: a whole dive of seven. */
export const DIVE = { one: { std: "7.9", q: "4(x-6)=-40", a: "-4", ft: 2500 }, make: { n: -12, first: ["-3*4", 2500], deeper: ["-2(3+3)", 4000] }, end: 21500 };
const FLOOR = 35876, WATER = [[0, "#1B7C9E"], [700, "#115A8C"], [3300, "#0B2F68"], [13100, "#071A42"], [21000, "#030A1F"]], water = (ft) => { let i = 1; while (i < WATER.length - 1 && ft > WATER[i][0]) i++; const [a, p] = WATER[i - 1], [b, q] = WATER[i]; return mix(p, q, c01((ft - a) / (b - a))); };
const feet = (n) => String(round(n / 50) * 50).replace(/(\d)(\d{3})$/, "$1,$2"), zone = (ft) => (ft < 660 ? "SUNLIGHT ZONE" : ft < 3300 ? "TWILIGHT ZONE" : ft < 13100 ? "MIDNIGHT ZONE" : ft < 19700 ? "THE ABYSS" : "THE TRENCHES");
/** A filled oval in whole pixels. c: a color, or (how far down it, -1 to 1) -> color. */
const oval = (g, x, y, a, b, c) => { for (let j = -b; j <= b; j++) { const w = round(a * sqrt(max(0, 1 - (j / (b + 0.5)) ** 2))); px(g, x - w, y + j, w * 2 + 1, 1, typeof c === "string" ? c : c(j / b)); } };
/** The sub, looking left, its middle at (x, y). go: its propeller spins. lamp: how far its light reaches. */
const boat = (g, x, y, u, go, lamp = 26) => {
    x = round(x); y = round(y); for (let i = 0; i < lamp; i += 2) { const h = 2 + i * 0.42; g.fillStyle = "rgba(255,236,180," + (0.34 * (1 - i / lamp)).toFixed(3) + ")"; g.fillRect(x - 19 - i, round(y + 3 + i * 0.34 - h / 2), 2, round(h)); }
    const f = go ? floor(u * 16) % 3 : 0; px(g, x + 18, y - [5, 2, 4][f], 2, [11, 5, 9][f], "#fff"); for (let i = 0; i < 6; i++) { px(g, x + 12 + i, y - 3 - i, 3, 2, "#3F7BE0"); px(g, x + 12 + i, y + 2 + i, 3, 2, "#2A57A8"); }
    px(g, x + 1, y - 10, 7, 5, "#C98722"); px(g, x + 1, y - 10, 7, 1, "#FFD98A"); px(g, x + 3, y - 14, 1, 4, "#FFD98A"); px(g, x + 1, y - 14, 3, 1, "#FFD98A"); oval(g, x, y, 16, 7, (v) => (v < -0.5 ? "#FFDF9C" : v < 0.25 ? AMBER : v < 0.7 ? "#C98722" : "#2F66C4")); px(g, x - 8, y + 9, 17, 1, "#3F7BE0"); px(g, x - 5, y + 8, 1, 1, "#3F7BE0"); px(g, x + 5, y + 8, 1, 1, "#3F7BE0");
    oval(g, x - 7, y - 3, 7, 6, "#fff"); oval(g, x - 7, y - 3, 6, 5, (v) => (v < 0 ? "#A9E4F6" : "#4FA3CC")); px(g, x - 10, y - 6, 3, 1, "#fff"); px(g, x - 11, y - 5, 1, 2, "#fff"); for (const a of [4, 10]) { oval(g, x + a, y, 2, 2, "#fff"); px(g, x + a - 1, y - 1, 3, 3, "#0B2559"); } px(g, x - 17, y + 2, 2, 3, "#FFF6DF");
};
const bubble = (g, x, y, r, c = "#BFEFF5") => { if (r < 2) { px(g, x, y, 1, 1, c); return; } px(g, x - 1, y - 2, 3, 1, c); px(g, x - 1, y + 2, 3, 1, c); px(g, x - 2, y - 1, 1, 3, c); px(g, x + 2, y - 1, 1, 3, c); };
const jelly = (g, x, y, u) => { x = round(x); y = round(y); oval(g, x, y, 7, 4, (v) => (v < -0.4 ? "#F7A9CB" : "#B8558F")); for (let i = -2; i <= 2; i++) for (let k = 0; k < 11; k += 1) px(g, x + i * 3 + sin(u * 3 + k * 0.6 + i) * 1.4, y + 5 + k, 1, 1, k % 3 ? "#B8558F" : "#F7A9CB"); };
const glowfish = (g, x, y, u) => { x = round(x); y = round(y); oval(g, x, y, 11, 8, "#0E2247"); for (let i = 0; i < 6; i++) px(g, x + 10 + i, y - i, 1, 2 * i + 1, "#0E2247"); px(g, x - 5, y - 3, 2, 2, "#9FF5E4"); for (let i = 0; i < 4; i++) px(g, x - 10 + i * 3, y + 3 - (i > 2 ? 1 : 0), 1, 3, "#C6E9F5"); const a = 0.35 + 0.2 * sin(u * 4); soft(g, x - 15, y - 12, 7, 7, "rgba(159,245,228," + a.toFixed(2) + ")"); px(g, x - 16, y - 13, 3, 3, "#E6FFF9"); for (let i = 0; i < 5; i++) px(g, x - 12 + i * 2, y - 13 + round(i * i * 0.25), 2, 1, "#3A5F92"); };
function depth(c) {
    const p = pal(c), T1 = 5, T2 = 8.2, T3 = 4.8, X0 = 118, Y0 = 62, { one, make, end } = DIVE, SPECK = Array.from({ length: 26 }, (_, i) => [(i * 61) % 157, (i * 47) % 140, i % 5 ? 1 : 2]);
    /** The sea with the sub ft down: 34 feet a dot, so a question's worth goes by in a rush. fast: 0 to 1, how hard it is dropping. */
    const sea = (g, u, ft, fast) => {
        for (let y = 0; y < H; y += 5) px(g, 0, y, W, 5, water(max(0, ft + (y - Y0) * 34))); const top = Y0 - ft / 34;
        if (top > -8) { px(g, 0, 0, W, max(0, top), "#0A2A63"); for (let x = 0; x < W; x += 2) px(g, x, top + sin(x * 0.16 + u * 2.4) * 1.6, 2, 2, "#BFEFF5"); }
        if (ft < 5200) { g.fillStyle = "rgba(191,239,245," + (0.13 * (1 - ft / 5200)).toFixed(3) + ")"; for (const [x, w] of [[30, 14], [70, 9], [108, 16]]) { g.beginPath(); g.moveTo(x, max(0, top)); g.lineTo(x + w, max(0, top)); g.lineTo(x + w - 40, H); g.lineTo(x - 50, H); g.fill(); } }
        for (const [x, y, r] of SPECK) { const a = (((y - (ft / 34) * (0.5 + r * 0.2)) % 140) + 140) % 140 - 10; if (a > top + 3) px(g, x, a, 1, r === 2 || fast > 0.3 ? 1 + round(fast * 7) : 1, ft > 12000 ? (x % 3 ? "#2C4C86" : "#6FD8C8") : "#5FA6CB"); }
        const at = (d, k = 1) => Y0 + ((d - ft) / 34) * k; if (at(7600) < 150 && at(7600) > -30) jelly(g, 104, at(7600), u); if (at(12000, 0.5) < 150 && at(12000, 0.5) > -30) jelly(g, 40, at(12000, 0.5), u + 2);
        px(g, 149, 14, 1, 92, "#9FC4E6"); for (let i = 0; i <= 7; i++) px(g, 146, 14 + i * 12.8, 3, 1, "#9FC4E6"); const b = 14 + (92 * ft) / FLOOR; px(g, 149, 14, 1, b - 14, AMBER); px(g, 147, b - 2, 5, 5, "#fff"); px(g, 148, b - 1, 3, 3, AMBER);   // how far down the whole ocean
    };
    const ride = (g, u, dt, ft, fast) => { boat(g, X0, Y0 + 12 + (fast > 0.02 ? 5 * fast : sin(u * 2) * 1.6), u, true); if (fast > 0.05) for (let i = 0; i < 9; i++) { const q = (u * 1.9 + i * 0.37) % 1; bubble(g, X0 - 16 + ((i * 29) % 36), Y0 + 4 - q * 62, i % 3 ? 1 : 2); } }, read = (g, ft) => { thin(g, zone(ft), 10, 84, LIGHT); const x = big(g, feet(ft), 10, 94, 2, WHITE); big(g, "FT", x + 5, 101, 1, LEMON); };
    const art = (g, x, y, u) => { const q = c01((u - 0.2) / 0.8), a = y + 3 - (1 - back(q)) * 34 + sin(u * 2.6) * 1.5; for (let i = 0; i < 7; i++) { const r = (u * 0.7 + i * 0.31) % 1; bubble(g, x + 22 + ((i * 17) % 26), y + 14 - r * 34, i % 2 ? 1 : 2, i % 3 ? c : "#BFEFF5"); } boat(g, x + 6, a, u, true, 34); };
    const answer = (g, t, x, y, v, from, ok) => { const n = floor((v - from) / 0.2); if (n < 0) { if (v % 0.5 < 0.32) px(g, x, y + 14, 10, 2, AMBER); } else big(g, t.slice(0, n + 1), x, y, 2, ok > 0 ? MINT : LEMON); }, won = (g, t, y, k) => big(g, t, 10, y, 1, MINT, 0, 1, (j) => (1 - back((k - j * 0.04) / 0.3)) * 10);
    return show(c, ["DEPTH", "FINDER"], art, (g, u, dt) => {
        if (u < T1) {   // one right answer
            const v = u, done = 0.9 + one.a.length * 0.2 + 0.35, k = v - done, d = c01((k - 0.3) / 1.5), ft = one.ft * d * d * (3 - 2 * d), fast = d > 0 && d < 1 ? sin(d * PI) : 0; sea(g, u, ft, fast); ride(g, u, dt, ft, fast); big(g, one.q, 10, 11, 2, WHITE); big(g, "x=", 10, 32, 2, CLOUD); answer(g, one.a, 38, 32, v, 0.9, k); if (k > 0.75) won(g, "+" + feet(one.ft) + " FT", 53, k - 0.75); read(g, ft); return;
        }
        if (u < T1 + T2) {   // one they make up: a right answer, then a deeper one
            const v = u - T1, [a, fa] = make.first, [b, fb] = make.deeper, t1 = 0.8 + a.length * 0.2 + 0.3, t2 = t1 + 2.3 + b.length * 0.2 + 0.3, d1 = c01((v - t1 - 0.25) / 1.1), d2 = c01((v - t2 - 0.25) / 1.1), e = (d) => d * d * (3 - 2 * d), ft = one.ft + fa * e(d1) + (fb - fa) * e(d2), fast = max(d1 < 1 ? sin(d1 * PI) : 0, d2 < 1 ? sin(d2 * PI) : 0), two = v > t1 + 1.7;
            sea(g, u, ft, fast); ride(g, u, dt, ft, fast); big(g, "MAKE " + make.n, 10, 11, 2, WHITE); if (!two) { answer(g, a, 10, 32, v, 0.8, v - t1); if (v > t1 + 0.15) won(g, "+" + feet(fa) + " FT", 53, v - t1 - 0.15); } else { answer(g, b, 10, 32, v, t1 + 2.3, v - t2); if (v < t2) big(g, "GO DEEPER?", 10, 53, 1, LEMON); else if (v > t2 + 0.15) won(g, "+" + feet(fb - fa) + " MORE", 53, v - t2 - 0.15); } read(g, ft); return;
        }
        const v = u - T1 - T2, from = one.ft + make.deeper[1], d = c01((v - 0.5) / 2.3), ft = from + (end - from) * d * d * (3 - 2 * d), fast = d > 0 && d < 1 ? sin(d * PI) : 0; sea(g, u, ft, fast);
        const q = c01((v - 2.1) / 0.9); if (q > 0) glowfish(g, 38 - (1 - ease(q)) * 60, 72, u); ride(g, u, dt, ft, fast); if (d < 1) { big(g, "5 MORE", 10, 11, 2, WHITE); big(g, "PROMPTS", 10, 30, 2, LEMON); } else { big(g, "NEW", 10, 11, 2, MINT, 0, 2, (j) => -(1 - back((v - 2.8 - j * 0.06) / 0.3)) * 14); big(g, "BEST!", 10, 30, 2, LEMON, 0, 2, (j) => (1 - back((v - 3 - j * 0.06) / 0.3)) * 14); sparks(g, X0, Y0 + 8, v - 2.9, AMBER, 14, 30); } read(g, ft);
    }, T1 + T2 + T3, 18);
}

/* ---------- Balance Bridge: the same move on both sides keeps it level; every step lays a plank ---------- */
const kid = (g, x, y, step, up = 0) => { x = round(x); y = round(y - up); px(g, x - 2, y - 11, 5, 2, AMBER); px(g, x + 2, y - 10, 2, 1, AMBER); px(g, x - 2, y - 9, 5, 3, "#C98D62"); px(g, x + 1, y - 8, 1, 1, "#1A0F08"); px(g, x - 2, y - 6, 5, 4, "#4F8BE8"); if (up > 0) { px(g, x - 4, y - 8, 2, 2, "#C98D62"); px(g, x + 3, y - 8, 2, 2, "#C98D62"); } const s = step % 2 ? 1 : 0; px(g, x - 2 + s, y - 2, 2, 2, "#22335C"); px(g, x + 1 - s, y - 2, 2, 2, "#22335C"); };
const four = (n) => Math.ceil(n / 4), NONE = { n: 0, k: 0 }, CORAL = paint(new Array(8).fill("#FF9DB8"), "#000000", "#000000", 0);
const xBox = (g, x, y) => { block(g, x, y, 9, AMBER); for (let i = 0; i < 5; i++) { px(g, x + 2 + i, y + 2 + i, 1, 1, "#3A2600"); px(g, x + 6 - i, y + 2 + i, 1, 1, "#3A2600"); } };
function bridge(c) {
    // a x + b = r, and the x that makes it true: 2(4)+3 = 11, 3(5)+4 = 19, 4(3)+2 = 14, 2(6)+5 = 17
    const EQ = [[2, 3, 11, 4], [3, 4, 19, 5], [4, 2, 14, 3], [2, 5, 17, 6]], p = pal(c), T = 8.4;
    const units = (g, x, y, n, fade, col) => { for (let i = 0; i < n; i++) { const gone = i >= n - fade.n, lift = gone ? fade.k * 26 : 0; if (gone && fade.k > 0.8) continue; const a = floor(i / 4), b = i % 4; px(g, x + a * 5, y - 5 - b * 5 - lift, 4, 4, gone && fade.k > 0 ? PINK : col); px(g, x + a * 5, y - 5 - b * 5 - lift, 4, 1, "#fff"); } };
    const art = (g, x, y, u) => { const d = sin(u * 6) * 9 * Math.exp(-u * 1.6); px(g, x - 1, y - 16, 3, 32, LIGHT); for (let i = 0; i < 5; i++) px(g, x - 3 - i * 2, y + 14 + i, 7 + i * 4, 1, i ? SKY : "#fff"); for (let i = -34; i <= 34; i++) px(g, x + i, y - 14 + (i / 34) * d, 1, 3, abs(i) < 3 ? "#fff" : p.hi); for (const s of [-1, 1]) { const Y0 = y - 12 + s * d; for (let i = 0; i < 10; i++) { px(g, x + s * 34 - i, Y0 + i, 1, 1, SKY); px(g, x + s * 34 + i, Y0 + i, 1, 1, SKY); } px(g, x + s * 34 - 12, Y0 + 10, 25, 3, s < 0 ? AMBER : c); px(g, x + s * 34 - 9, Y0 + 13, 19, 2, s < 0 ? pal(AMBER).lo : p.lo); } hoop(g, x, y - 13, 4, 2, AMBER); };
    return show(c, ["BALANCE", "BRIDGE"], art, (g, u, dt, n) => {
        const [a, b, r, x] = EQ[(n + floor(u / T)) % EQ.length], s = u < 2.3 ? 0 : u < 4.6 ? 1 : 2, f1 = c01((u - 1.5) / 0.8), f2 = c01((u - 3.8) / 0.8), tip = s < 2 ? sin(max(0, u - (s ? 3.8 : 1.5)) * 11) * 2.4 * (s ? f2 * (1 - f2) * 4 : f1 * (1 - f1) * 4) : 0;
        // the equation, one line that gets simpler
        const L = s === 0 ? a + "x+" + b : s === 1 ? a + "x" : "x", R = s === 0 ? String(r) : s === 1 ? String(r - b) : String(x), w = wide(L, 2) + 26 + wide(R, 2); let at = round(80 - w / 2), y = 11 - (s === 2 ? 2 * max(0, sin((u - 4.6) * 7)) * (u < 6 ? 1 : 0) : 0); for (const ch of L) at = big(g, ch, at, y, 2, ch === "x" ? LEMON : WHITE) + 2; at = big(g, "=", at + 5, y, 2, CLOUD) + 7; big(g, R, at, y, 2, s === 2 ? MINT : WHITE);
        // the balance, with an amber box for every x and a small square for every one
        px(g, 79, 36, 3, 46, p.lo); px(g, 79, 36, 1, 46, c); for (let i = 0; i < 4; i++) px(g, 75 - i * 2, 80 + i, 11 + i * 4, 1, i ? p.lo : c); for (let i = -46; i <= 46; i++) px(g, 80 + i, 34 + (i / 46) * tip, 1, 3, abs(i) < 3 ? "#fff" : p.hi); hoop(g, 80, 35, 4, 2, AMBER);
        for (const q of [-1, 1]) { const cx = 80 + q * 46, py = 72 + q * tip; for (let i = 0; i < 18; i++) { px(g, cx - i * 1.2, py - 34 + i * 1.9, 1, 2, "#4A74BE"); px(g, cx + i * 1.2, py - 34 + i * 1.9, 1, 2, "#4A74BE"); } px(g, cx - 24, py, 49, 3, q < 0 ? AMBER : c); px(g, cx - 21, py + 3, 43, 2, q < 0 ? pal(AMBER).lo : p.lo);
            if (q < 0) { const m = s === 2 ? 1 : a, l = m * 10 + (s === 0 ? 1 + four(b) * 5 : 0), x0 = round(cx - l / 2); for (let i = 0; i < m; i++) { const gone = s === 1 && i > 0 && u > 3.8, up = gone ? f2 * 26 : 0; if (gone && f2 > 0.8) continue; xBox(g, x0 + i * 10, py - 9 - up); } if (s === 0) units(g, x0 + a * 10 + 1, py, b, { n: b, k: f1 }, LIGHT); }
            else { const m = s === 0 ? r : s === 1 ? r - b : x; units(g, round(cx - four(m) * 2.5), py, m, s === 0 ? { n: b, k: f1 } : s === 1 ? { n: r - b - x, k: f2 } : NONE, s === 2 ? GREEN : LIGHT); } }
        if (s < 2 && (s ? f2 : f1) > 0) { const k = s ? f2 : f1, t = s ? ":" + a : "-" + b; if (k < 1) for (const q of [-1, 1]) big(g, t, 80 + q * 46, 44 - 5 * ease(k * 3), 2, CORAL, 0.5); }
        // the bridge underneath: a plank for every step
        const done = s + (u > 5 ? 1 : 0); px(g, 10, 97, 24, 13, "#1B3A78"); px(g, 10, 97, 24, 2, p.hi); px(g, 126, 97, 24, 13, "#1B3A78"); px(g, 126, 97, 24, 2, p.hi); for (let i = 0; i < 23; i++) px(g, 34 + i * 4, 107 + round(sin(u * 3 + i * 0.9)), 3, 1, "#24509F"); for (let i = 0; i < 3; i++) { const on = i < done; px(g, 35 + i * 30 + (on ? 0 : 2), 97, on ? 30 : 26, on ? 3 : 1, on ? AMBER : "#24385F"); if (on) px(g, 35 + i * 30, 99, 30, 1, pal(AMBER).lo); }
        const goal = done === 0 ? 24 : done < 3 ? 20 + done * 30 : 138, from = done <= 1 ? 24 : 20 + (done - 1) * 30, since = done === 0 ? 0 : u - [2.3, 4.6, 5][done - 1], kx = min(goal, (done === 3 && since < 0 ? goal : from) + max(0, since - 0.2) * 42), arrived = kx >= goal; kid(g, kx, 97, arrived ? 0 : floor(u * 8), done === 3 && arrived ? abs(sin(u * 6)) * 6 : 0);
        if (done === 3 && arrived) sparks(g, 138, 84, u - 6.7, AMBER, 12, 18);
    }, T, 6.2);
}

/* ---------- Fact Blitz: the first seconds of a one-minute run ---------- */
function blitz(c) {
    const F = [["7*8", "56"], ["12^", "144"], ["~81", "9"], ["6*9", "54"], ["-4+9", "5"], ["5^", "25"], ["72:8", "9"], ["~49", "7"]], T = 1.45, p = pal(c), BOLT = [[9, 4], [8, 5], [7, 5], [6, 6], [5, 6], [4, 7], [3, 7], [2, 8], [1, 13], [0, 13], [0, 12], [6, 5], [5, 5], [5, 4], [4, 4], [4, 3], [3, 3], [3, 2], [2, 2], [2, 1]];
    const bolt = (g, x, y, k, a, b2) => { BOLT.forEach(([i, w], j) => { px(g, x + (i - 6) * k, y + (j - 10) * k, w * k, k, j < 9 ? a : b2); px(g, x + (i - 6) * k, y + (j - 10) * k, k, k, "#fff"); }); };
    const art = (g, x, y, u) => { const j = u < 0.5 ? -(1 - back(u / 0.5)) * 40 : 0; bolt(g, x, y + j, 2, p.hi, c); if (u > 0.5) sparks(g, x, y + 16, u - 0.5, c, 14, 40); };
    return show(c, ["FACT", "BLITZ"], art, (g, u, dt, n) => {
        const i = min(F.length - 1, floor(u / T)), v = u - i * T, [a, b] = F[(i + n * 3) % F.length], typed = floor((v - 0.5) / 0.13), ok = v - 0.5 - b.length * 0.13, right = i + (ok > 0 ? 1 : 0), sec = 60 - floor(u);
        ask(g, a, 56, 15 - (v < 0.16 ? (1 - v / 0.16) * 10 : 0), 3, WHITE, 0.5); const t = "=" + b, w = wide(t, 3); if (ok > 0) sparks(g, 56, 61, ok, GREEN, 14, 46); if (typed >= 0) big(g, t.slice(0, typed + 1), 56 - w / 2, 49, 3, ok > 0 ? MINT : LEMON, 0, 3, ok > 0 ? () => -3 * sin(c01(ok / 0.25) * PI) : null); else if (v % 0.5 < 0.32) px(g, 48, 70, 15, 3, AMBER);
        // a ring of time, and how many are right
        soft(g, 126, 38, 24, 5, p.dim); arc(g, 126, 38, 24, 5, 0, 1 - u / 60, c); big(g, String(sec), 126.5, 30, 2, WHITE, 0.5); say(g, "RIGHT", 126, 71, DIM); big(g, String(right), 126.5, 83 - (ok > 0 ? 4 * sin(c01(ok / 0.3) * PI) : 0), 3, MINT, 0.5);
        for (let k = 0; k < 20; k++) { const x = 11 + (k % 10) * 9, y = 91 + floor(k / 10) * 8; px(g, x, y, 7, 6, k < right ? (k === right - 1 && ok > 0 && ok < 0.3 ? "#fff" : AMBER) : p.dim); }
    }, T * 8, 13.6);
}

/* ---------- Block Drop: a right answer brings in the next piece ---------- */
const PIECE = { I: "#F2B33D", O: "#7FAEDD", T: "#B9D3EE", S: "#3A7BD5", Z: "#2E9A69", J: "#F4F7FB", L: "#F28CB8" };
function drop(c) {
    const MID = { s: 1400551197, bag: "TL", q: ["O", "I"], rows: 6, here: 6, pts: 60, best: 6, pieces: 24 }, LOW = ["S.OO......", "SSOOJJ....", "TSLLJJJZZ.", "TZZLSJOOT.", "IZSSJS.LTZ"];   // a real game, 24 pieces in, so it never opens on an empty board
    let b = B.newBoard("drop", 5); b = { ...b, ...MID, g: b.g.slice(LOW.length).concat(LOW) }; let part = "ask", v = 0, tick = 0, goal = null, best = null, rot = 0, was = null, rows = B.dropView(b), full = []; const Q = quiz([["6*7", "42"], ["9^", "81"], ["8*4", "32"], ["~64", "8"], ["7*9", "63"], ["56:8", "7"]]), p = pal(c), S = 6, X0 = 86, Y0 = 12;
    /** Look at the landings for one way of turning the piece, to its left or its right (a few each picture, so none is slow): the lowest, tidiest one wins. */
    function look(r) { let q0 = b; const d = r & 1 ? 1 : -1; r >>= 1; for (let k = 0; k < r; k++) q0 = B.dropTurn(q0); { let q = q0; for (let k = 0; k < 10; k++) { const l = B.dropLand(q); let hole = 0, high = 0, bump = 0, last = null; for (let i = 0; i < b.w; i++) { let top = b.h; for (let j = 0; j < b.h; j++) if (l.g[j][i] !== ".") { if (top === b.h) top = j; } else if (top < b.h) hole++; const t = b.h - top; high += t; if (last != null) bump += abs(t - last); last = t; } const s = l.last.rows * 9 - hole * 7 - high * 0.5 - bump * 0.4; if (!best || s > best.s) best = { s, r, x: q.cur.x }; const m = B.dropShift(q, d); if (m === q) break; q = m; } } }
    const art = (g, x, y, u) => { [[-1, 1], [0, 1], [1, 1], [0, 0]].forEach(([i, j], k) => { const q = c01((u - 0.1 - k * 0.16) / 0.3), h = -(1 - q * q) * 50; if (q > 0) block(g, x - 6 + i * 13, y + (j - 1) * 13 + 2 + h, 12, [c, AMBER, c, SKY][k]); }); sparks(g, x, y + 14, u - 0.9, c, 12, 34); };
    return show(c, ["BLOCK", "DROP"], art, (g, u, dt) => {
        v += dt; tick += dt; if (part === "ask") { if (!b.cur) { b = B.earn(b, false); best = null; rot = 0; } for (let i = dt > 0.2 ? 3 : 1; i-- && rot < 8;) look(rot++); goal = best; if (v > ASK && rot > 7) { part = "fall"; v = tick = 0; rows = B.dropView(b); Q.next(); } }
        else if (part === "fall") { for (let k = 0; k < 6 && tick > 0.075 && part === "fall"; k++) { tick -= 0.075; if (goal.r > 0) { b = B.dropTurn(b); goal.r--; } else if (b.cur.x !== goal.x && b.cur.y > 0) { const m = B.dropShift(b, goal.x - b.cur.x); if (m === b) goal.x = b.cur.x; b = m; } was = B.dropView(b); const f = B.dropFall(b); if (!f.cur) { full = f.last.cleared; rows = was.map((r) => r.replace(/[a-z]/g, (q) => q.toUpperCase()).replace(/:/g, ".")); part = "land"; v = 0; } b = f; if (b.cur) rows = B.dropView(b); } }
        else if (v > (full.length ? 0.6 : 0.16)) { part = "ask"; v = 0; rows = B.dropView(b); full = []; }
        px(g, X0 - 3, Y0 - 1, S * 10 + 5, S * 16 + 3, p.lo); px(g, X0 - 1, Y0, S * 10 + 1, S * 16 + 1, "#040103"); for (let x = 1; x < 10; x++) px(g, X0 + x * S - 1, Y0, 1, S * 16, "#160A0C");
        for (let y = 0; y < 16; y++) { const hot = full.includes(y); for (let x = 0; x < 10; x++) { const q = rows[y][x], a = X0 + x * S, d = Y0 + y * S; if (q === ".") continue; if (part === "ask" && (q === ":" || q > "Z")) continue; if (q === ":") { px(g, a, d, 5, 1, p.dk); px(g, a, d + 4, 5, 1, p.dk); px(g, a, d, 1, 5, p.dk); px(g, a + 4, d, 1, 5, p.dk); } else if (hot) { const k = c01(v / 0.45) * 13 - x; if (k < 0) block(g, a, d, 5, PIECE[q]); else if (k < 3) px(g, a, d, 5, 5, "#fff"); } else block(g, a, d, 5, PIECE[q.toUpperCase()]); } }
        const up = part === "ask" ? v : 9; if (part === "ask" || part === "fall" && v < 0.5) { if (part === "ask") Q.draw(g, 11, 12, up); else big(g, "YES!", 11, 22, 2, MINT); }
        say(g, "NEXT", 11, 58, DIM, 8, "left"); { const t = b.cur && part === "ask" ? b.cur.t : b.q[0]; for (const [x, y] of B.shapeCells(t)) block(g, 50 + x * 6, 56 + (y - (t === "I" ? 1 : 0)) * 6, 5, PIECE[t]); } say(g, "ROWS", 11, 88, DIM, 8, "left"); big(g, String(b.rows), 50, 84, 2, WHITE);
    }, 12, 7.2);
}

/* ---------- Number Merge: a right answer earns 3 slides, and tiles worth the same join (Dec 23: each wears a name of its number, js/sameValue.js) ---------- */
const TILES = ["#0A1838", "#2A5BB8", "#1F7D53", "#B9D3EE", "#F2B33D", "#F28C28", "#F4F7FB", "#F2D58C", "#7FAEDD", "#E6B422", "#F28CB8"], TW = 21;
const parts = (t) => /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(t), nameW = (t) => { const m = parts(t); return m ? (m[1] ? thinW(m[1]) + 2 : 0) + max(thinW(m[2]), thinW(m[3])) : thinW(t.replace("^", "")); };
/** The tile's name when it fits on a tile this small, else the first of its other names that does. */
const fitName = (fam, v, t) => (nameW(t) <= TW - 2 ? t : namesOf(fam, v).find((x) => nameW(x) <= TW - 2) || t);
function tileAt(g, x, y, v, t, k = 1) {
    const p = pal(TILES[min(10, B.tilePower(v))]), s = round(TW * k), o = (TW - s) / 2; x = round(x + o); y = round(y + o); px(g, x + 1, y, s - 2, s, p.c); px(g, x, y + 1, s, s - 2, p.c); px(g, x + 1, y, s - 2, 1, p.hi); px(g, x + 1, y + s - 2, s - 2, 2, p.lo); if (k <= 0.7) return;
    const d = B.tilePower(v) > 2 ? "#081B45" : "#FFFFFF", m = parts(t), cx = x + s / 2, cy = y + s / 2, pw = t.split("^");
    if (m) { const w = max(thinW(m[2]), thinW(m[3])) + 2, a = m[1] ? cx + (thinW(m[1]) + 1) / 2 : cx; if (m[1]) thin(g, m[1], a - w / 2 - 1, cy - 4, d, 1); thin(g, m[2], a, cy - 9, d, 0.5); px(g, round(a - w / 2), round(cy - 1), w, 1, d); thin(g, m[3], a, cy + 1, d, 0.5); }
    else if (pw[1]) { const w = thinW(pw[0]) + 1 + thinW(pw[1]); thin(g, pw[0], cx - w / 2, cy - 3, d); thin(g, pw[1], cx + w / 2, cy - 7, d, 1); }
    else if (t.length < 3 && !/%/.test(t)) say(g, t, cx + 0.5, cy - 4, d); else thin(g, t, cx, cy - 4, d, 0.5);
}
function merge(c) {
    let b = B.newBoard("merge", 77), part = "ask", v = 0, moves = [], way = "D"; const Q = quiz([["9*4", "36"], ["8^", "64"], ["7*3", "21"], ["~36", "6"]]), p = pal(c), X0 = 61, Y0 = 16, P = 22, WT = [3, 2, 1, 0, 4, 5, 6, 7, 11, 10, 9, 8, 12, 13, 15, 18];
    const lines = (d) => [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => { const k = d === "L" || d === "U" ? j : 3 - j; return d === "L" || d === "R" ? i * 4 + k : k * 4 + i; }));
    /** The best way to slide, and where every tile goes, so it can be seen moving. */
    function slide() { let top = null, d0 = ""; for (const d of ["D", "R", "L", "U"]) { const q = B.mergeSlide(b, d); if (q === b) continue; let s = q.last.gain * 2; q.t.forEach((x, i) => { s += x ? x * WT[i] * 0.12 : 4; }); if (!top || s > top.s) { top = { s, q }; d0 = d; } } if (!top) return false; way = d0; moves = []; for (const l of lines(d0)) { let to = -1, last = 0; for (const i of l) { const x = b.t[i]; if (!x) continue; const t = fitName(b.y, x, b.f[i]); if (x === last) { moves.push(x, i, l[to], t); last = 0; } else { to++; moves.push(x, i, l[to], t); last = x; } } } b = top.q; return true; }
    for (let i = 0; i < 46; i++) { if (b.stuck) b = B.mergeFresh(b); if (!b.mv) b = B.earn(b, false); slide(); }
    const art = (g, x, y, u) => { const k = c01((u - 0.5) / 0.35), o = 26 * (1 - k * k); if (k < 1) { tileAt(g, x - 10 - o, y - 10, 8, "1/2"); tileAt(g, x - 10 + o, y - 10, 8, "50%"); } else { tileAt(g, x - 10, y - 10, 16, "1", 1 + 0.5 * Math.exp(-(u - 0.85) * 5)); sparks(g, x, y, u - 0.85, c, 14, 36); } };
    return show(c, ["NUMBER", "MERGE"], art, (g, u, dt) => {
        v += dt; if (part === "ask" && v > ASK) { if (b.stuck) b = B.mergeFresh(b); while (b.mv < 3) b = B.earn(b, false); Q.next(); part = slide() ? "go" : "ask"; v = 0; } else if (part === "go" && v > 0.62) { v = 0; if (b.mv % 3 === 0 || b.stuck || !slide()) part = "ask"; }
        px(g, X0 - 3, Y0 - 3, P * 4 + 5, P * 4 + 5, p.lo); px(g, X0 - 2, Y0 - 2, P * 4 + 3, P * 4 + 3, "#05030C"); for (let i = 0; i < 16; i++) px(g, X0 + (i % 4) * P + 1, Y0 + floor(i / 4) * P + 1, TW - 2, TW - 2, "#120D24");
        const k = part === "go" ? c01(v / 0.2) : 1; if (k < 1) for (let i = 0; i < moves.length; i += 4) { const a = moves[i + 1], z = moves[i + 2]; tileAt(g, X0 + P * ((a % 4) * (1 - k) + (z % 4) * k), Y0 + P * (floor(a / 4) * (1 - k) + floor(z / 4) * k), moves[i], moves[i + 3]); }
        else b.t.forEach((x, i) => { if (!x) return; const L = b.last || NONE, q = part === "go" ? v - 0.2 : 9, pop = L.joined && L.joined.includes(i) ? 1 + 0.22 * max(0, 1 - q / 0.2) : L.spawn === i && q < 0.2 ? 0.3 + 3.5 * q : 1; tileAt(g, X0 + (i % 4) * P, Y0 + floor(i / 4) * P, x, fitName(b.y, x, b.f[i]), pop); if (pop > 1) px(g, X0 + (i % 4) * P + 1, Y0 + floor(i / 4) * P - 1, TW - 2, 1, "#fff"); });
        if (part === "ask") Q.draw(g, 10, 13, v); else { const o = 3 * (1 - c01(v / 0.25)); for (let j = 0; j < 13; j++) { const l = j < 9 ? 1 + j * 2 : 7, f = way === "U" || way === "L" ? 1 : -1, a = 28 - (l >> 1), m = 28 - f * (10 - j) + f * o; if (way === "U" || way === "D") for (let e = 0; e < (j < 9 ? 1 : 2); e++) px(g, a, m + (j < 9 ? 0 : f * (j - 9 + e)), l, 1, AMBER); else for (let e = 0; e < (j < 9 ? 1 : 2); e++) px(g, m + (j < 9 ? 0 : f * (j - 9 + e)), a, 1, l, AMBER); } } for (let i = 0; i < 3; i++) { const on = part === "go" && i < b.mv % 3 + (v < 0.2 ? 1 : 0); for (let j = 0; j < 5; j++) px(g, 11 + i * 14 + j, 53 + j, 2, 11 - j * 2, on ? AMBER : p.dk); }
        say(g, "BEST", 10, 76, DIM, 8, "left"); const t = String(b.best); big(g, t, 10, 87, 2, WHITE); thin(g, "POINTS", 10, 106, p.c);
    }, 11.5, 2);
}

/* ---------- Safe Grid: a right answer opens a square, and the numbers tell you which ones are safe ---------- */
const NUM = ["", "#7FAEDD", "#5FD39C", "#F2B33D", "#F28CB8", "#FF8A8A", "#FF8A8A", "#FF8A8A", "#FF8A8A"], flag = (g, x, y) => { px(g, x + 3, y + 2, 1, 7, "#fff"); px(g, x + 4, y + 2, 2, 4, AMBER); px(g, x + 6, y + 3, 2, 2, AMBER); };
function grid(c) {
    let b = B.newBoard("grid", 4242), part = "ask", v = 0, cur = 27, from = 27, to = 27, flash = [], face = b.c; const Q = quiz([["5*9", "45"], ["7^", "49"], ["~25", "5"], ["8*6", "48"]]), p = pal(c), S = 11, X0 = 62, Y0 = 16, open = (q) => q >= "0" && q <= "8", tile = pal("#2450A0"), low = page(S * 8, S * 8); let kept = "", lit = false, won = false;
    /** What the open numbers prove: want "f" gives a square that must be a mine, "s" a square that must be safe. */
    function prove(want) { let best = -1, d = 99; for (let i = 0; i < 64; i++) { if (!open(b.c[i]) || b.c[i] === "0") continue; const n = +b.c[i], a = B.around(b, i), hid = a.filter((j) => !open(b.c[j])), fl = hid.filter((j) => b.c[j] === "f"); if (want === "f" ? hid.length === n && fl.length < n : fl.length === n && hid.length > n) for (const j of hid) if (b.c[j] === ".") { const e = abs((j % 8) - (cur % 8)) + abs(floor(j / 8) - floor(cur / 8)); if (e < d) { d = e; best = j; } } } return best; }
    const reveal = (i) => { const was = b.c; b = i < 0 ? B.gridProbe({ ...b, p: 1 }) : B.gridReveal({ ...b, mv: 1 }, i); const now = b.last && b.last.clear ? b.last.c : b.c; flash = []; for (let k = 0; k < 64; k++) if (open(now[k]) && !open(was[k])) flash.push(k); face = now; return !!(b.last && b.last.clear); };
    reveal(-1); for (let i = 0; i < 3; i++) { let f; while ((f = prove("f")) >= 0) b = B.gridFlag(b, f); reveal(prove("s")); } face = b.c;
    const art = (g, x, y, u) => { const C = ["1", "1", "1", "1", "f", "1", "1", "1", "1"]; for (let i = 0; i < 9; i++) { const q = c01((u - 0.1 - i * 0.07) / 0.25); if (q <= 0) continue; const a = x - 19 + (i % 3) * 13, d = y - 19 + floor(i / 3) * 13; if (C[i] === "f") { block(g, a, d, 12, c); if (u > 1) { pin(g, a + 4, d + 9, 13, u); } } else { px(g, a, d, 12, 12, p.dim); if (q === 1) big(g, C[i], a + 6.5, d + 2, 1, CLOUD, 0.5); } } sparks(g, x, y, u - 1, AMBER, 12, 30); };
    return show(c, ["SAFE", "GRID"], art, (g, u, dt) => {
        v += dt; if (part === "ask" && v > ASK) { Q.next(); from = cur; to = prove("s"); if (to < 0) { const was = b; const q = B.gridProbe({ ...b, p: 1 }); to = q.last ? q.last.at : cur; b = was; } part = "go"; v = 0; } else if (part === "go" && v > 0.5) { cur = to; part = reveal(to) ? "won" : "see"; v = 0; } else if (part === "see" && v > 0.55) { const f = prove("f"); v = 0; if (f >= 0) { b = B.gridFlag(b, f); face = b.c; cur = f; v = 0.2; } else part = "ask"; } else if (part === "won" && v > 2.2) { cur = 27; reveal(-1); part = "see"; v = 0; }
        px(g, X0 - 3, Y0 - 3, S * 8 + 5, S * 8 + 5, p.lo); px(g, X0 - 2, Y0 - 2, S * 8 + 3, S * 8 + 3, "#02080A");
        const hot = (part === "see" || part === "won") && v < 0.22; if (kept !== face || lit !== hot || won !== (part === "won")) { kept = face; lit = hot; won = part === "won"; for (let i = 0; i < 64; i++) { const q = face[i], x = (i % 8) * S, y = floor(i / 8) * S; if (open(q)) { px(low, x, y, 10, 10, hot && flash.includes(i) ? "#fff" : "#0A1A2C"); if (q !== "0") big(low, q, x + 5.5, y + 1, 1, NUMS[+q], 0.5); } else { px(low, x, y, 10, 10, tile.c); px(low, x, y, 10, 1, tile.hi); px(low, x, y + 9, 10, 1, tile.lo); if (q === "f" || won) flag(low, x, y); } } } g.drawImage(low.canvas, X0, Y0);
        const k = part === "go" ? ease(v / 0.35) : 1, a = part === "go" ? from : cur, z = part === "go" ? to : cur, x = X0 + S * ((a % 8) * (1 - k) + (z % 8) * k) - 1, y = Y0 + S * (floor(a / 8) * (1 - k) + floor(z / 8) * k) - 1; if (part !== "won") { px(g, x, y, 12, 1, AMBER); px(g, x, y + 11, 12, 1, AMBER); px(g, x, y, 1, 12, AMBER); px(g, x + 11, y, 1, 12, AMBER); } else sparks(g, X0 + 44, Y0 + 44, v % 0.8, v < 0.8 ? AMBER : GREEN, 16, 46);
        if (part === "ask") Q.draw(g, 10, 13, v); else if (part === "won") { big(g, "ALL", 10, 13, 2, MINT); big(g, "SAFE", 10, 33, 1, MINT, 0, 2); } else big(g, "YES", 10, 23, 2, MINT); say(g, "SAFE", 10, 62, DIM, 8, "left"); big(g, String(part === "won" ? 54 : b.here), 10, 73, 2, WHITE); thin(g, "OF 54", 10, 94, p.c);
    }, 12, 10.1);
}
const NUMS = NUM.map((q) => flat(q || "#FFFFFF"));

/* ---------- Play a classmate: the last 12 seconds of a race. Both get the same facts at the same time, and a high five at the end whoever is ahead.
   The two are told apart by more than their color: 1P has a cap and fills squares, 2P has a bun and a hair band and fills diamonds. ---------- */
const BLUE = "#7FC4FF", INKY = "#081230", CREAM = "#FFF6DF";
/** A player from the front, their face in the middle at (x, y), looking to one side (dir). */
const buddy = (g, x, y, c, dir, hop = 0) => {
    const p = pal(c); x = round(x); y = round(y - hop); for (let i = 0; i < 9; i++) { const a = round(13 * sqrt(1 - ((8 - i) / 9) ** 2)); px(g, x - a, y + 12 + i, a * 2 + 1, 1, i < 2 ? p.hi : i < 6 ? c : p.lo); }
    if (dir < 0) { hoop(g, x, y - 12, 5, 5, c); hoop(g, x, y - 12, 5, 1, p.lo); } hoop(g, x, y, 10, 10, c); hoop(g, x, y, 10, 1, p.lo);
    if (dir > 0) { for (let i = 0; i < 7; i++) { const a = [5, 7, 8, 9, 10, 10, 10][i]; px(g, x - a, y - 11 + i, a * 2 + 1, 1, CREAM); } px(g, x - 10, y - 5, 25, 2, AMBER); px(g, x - 1, y - 12, 3, 1, AMBER); }   // the cap, its brim out in front
    else { for (let i = -9; i <= 9; i++) px(g, x + i, y - 8 + (i * i) / 27, 1, 3, CREAM); px(g, x - 6, y - 8, 4, 4, AMBER); }   // the hair band
    px(g, x + dir * 3 - 2, y - 2, 2, 4, INKY); px(g, x + dir * 3 + 2, y - 2, 2, 4, INKY); px(g, x + dir * 3 - 2, y + 4, 1, 1, INKY); px(g, x + dir * 3 - 1, y + 5, 4, 1, INKY); px(g, x + dir * 3 + 3, y + 4, 1, 1, INKY);
};
const VS = logo(AMBER, 2), GEM = [1, 3, 5, 7, 7, 7, 5, 3, 1];
function duel(c) {
    // two sets of eight facts, turn about. HIT: how long each player takes over each one (9: they didn't get to it), the other way round the next time
    const SETS = [[["8*7", "56"], ["11^", "121"], ["45:9", "5"], ["9*6", "54"], ["~100", "10"], ["12*4", "48"], ["6^", "36"], ["-7+10", "3"]], [["7*9", "63"], ["9^", "81"], ["56:7", "8"], ["6*8", "48"], ["~64", "8"], ["11*5", "55"], ["8^", "64"], ["-3+9", "6"]]];
    const HIT = [[0.62, 0.8], [0.9, 0.7], [0.6, 9], [0.7, 0.95], [0.95, 0.75], [0.6, 0.7], [0.8, 0.62], [0.66, 0.9]], T = 1.45, FIVE = 2.4, RUN = T * 8, cx = WIDE >> 1, WHO = [BLUE, c].map((col, j) => ({ col, p: pal(col), st: logo(col, 2), name: flat(col), t: j + 1 + "P", dir: j ? -1 : 1 }));
    const art = (g, x, y, u) => { const o = 26 + (1 - back(c01((u - 0.1) / 0.5))) * 90, up = (k) => (u > 1 ? 4 * abs(sin(u * 7 + k)) : 0); buddy(g, x - o, y, BLUE, 1, up(0)); buddy(g, x + o, y, c, -1, up(1.5)); if (u > 0.6) { big(g, "VS", x + 0.5, y - 9, 2, VS, 0.5); sparks(g, x, y, u - 0.6, AMBER, 14, 40); } };
    const run = show(c, ["PLAY A", "CLASSMATE"], art, (g, u, dt, n) => {
        const F = SETS[n % 2], i = min(F.length - 1, floor(u / T)), v = u - i * T, [a, b] = F[i], when = (k, j) => HIT[k][n % 2 ? 1 - j : j], score = (j) => { let s = 12; for (let k = 0; k <= i; k++) if (when(k, j) < 9 && (k < i || v > when(k, j))) s++; return s; };
        if (u >= RUN) {   // time: the two of them meet in the middle
            const w = u - RUN, k = ease(w / 0.5), hop = w < 0.5 ? 0 : 9 * abs(sin((w - 0.5) * 6.2)) * max(0, 1 - (w - 0.5) / 1.6), clap = w - 0.62; for (let q = 0; q < 3; q++) soft(g, cx, 66, 34 + q * 26, 3, q % 2 ? "#0D1A3A" : "#101F45");
            WHO.forEach(({ col, p, st, t, name, dir }, j) => { const x = cx - dir * (110 - 92 * k); buddy(g, x, 74, col, dir, hop); if (k === 1) for (let q = 0; q < 9; q++) px(g, x + dir * (9 + q) - 1, 84 - q * 2.2 - hop, 4, 4, q > 6 ? p.hi : col); big(g, t, cx - dir * 104, 46, 2, name, 0.5); big(g, String(score(j)), cx - dir * 104, 66, 4, st, 0.5, 3); });   // an arm up each, hand to hand
            big(g, "GOOD GAME", cx, 16, 3, VS, 0.5, 2, (q) => { const e = (w - 0.55 - q * 0.05) / 0.3; return e <= 0 ? -99 : -(1 - back(e)) * 30; }); sparks(g, cx, 62, clap, AMBER, 16, 44); return;
        }
        WHO.forEach(({ col, p, st, t, name, dir }, j) => {
            const h = when(i, j), s = score(j), hot = v > h && v < h + 0.35, up = hot ? sin(((v - h) / 0.35) * PI) : 0, x0 = j ? WIDE - 106 : 14, at = (x) => (j ? x0 + 91 - x : x0 + x), d = at(61); px(g, x0, 12, 92, 96, hot ? p.dim : p.deep); px(g, x0, 12, 92, 2, col);
            big(g, t, at(17), 17, 1, name, 0.5, 2); buddy(g, at(17), 48, col, dir, up * 6); if (hot) sparks(g, d, 44, v - h, col, 12, 32); big(g, String(s), d, 28 - up * 3, 4, st, 0.5, 3);
            for (let k = 0; k < 20; k++) { const x = x0 + 6 + (j ? 9 - (k % 10) : k % 10) * 8, y = 79 + floor(k / 10) * 13, q = k < s ? (k === s - 1 && hot ? "#fff" : col) : p.dim; if (j) GEM.forEach((w, r) => px(g, x + (7 - w) / 2, y + r, w, 1, q)); else px(g, x, y, 7, 9, q); }
        });
        soft(g, cx, 40, 26, 5, "#1A1530"); arc(g, cx, 40, 26, 5, 0, (12 - u) / 60, AMBER); big(g, String(12 - floor(u)), cx + 0.5, 32, 2, u > 7 ? LEMON : WHITE, 0.5); ask(g, a, cx, 74 - (v < 0.14 ? 6 : 0), 2, WHITE, 0.5); if (v > min(...HIT[i])) big(g, "=" + b, cx, 94, 2, MINT, 0.5);   // the answer, once one of them has it
    }, RUN + FIVE, 5, WIDE);
    return (g, t) => { if (g.canvas.width !== WIDE) g.canvas.width = WIDE; run(g, t); };
}

export const MAKERS = { depth, golf, bridge, blitz, drop, merge, grid, duel };
/** The same show and brushes, for the machines that are only on the Arcade page (js/cabScreens.js). */
export const kit = { show, page, clear, px, big, say, thin, soft, hoop, sparks, pin, flat, pal, mix, c01, ease, back };

/* ---------- when a student picks a game: k runs 0..1 while the view moves in ---------- */
/** How much of the picture the page will still show when the view has landed: [wide, tall] in picture dots. */
const seen = (g) => { const w = g.canvas.width, u = w > W ? 91 : 51, as = typeof innerWidth === "number" && innerHeight > 0 ? innerWidth / innerHeight : 1.78, tall = min(34.2, (u * 0.93) / as); return (tall * as * w) / u; };
const READY = flat("#FFFFFF"), WAIT = flat("#24407E"), GO = logo(AMBER, 3), NAME = flat(PALE), START = 0.68;
/** The game's name on one line, or its words one over the other when the page is tall and narrow. */
const name = (g, t, cx, y, slim) => { if (!slim) { big(g, t, cx, y, 1, NAME, 0.5, wide(t, 1, 2) > 134 ? 1 : 2); return; } const i = t.lastIndexOf(" "); thin(g, i < 0 ? t : t.slice(0, i), cx, y - 2, PALE, 0.5); if (i > 0) thin(g, t.slice(i + 1), cx, y + 7, PALE, 0.5); };
export function ready(g, k, title, c, t) {
    const w = g.canvas.width, cx = w >> 1, p = pal(c), slim = seen(g) < 134, r1 = slim ? 38 : 47; title = title.toUpperCase(); clear(g);
    if (k < 0.09) {   // the tube warms up: a bright line that opens into the picture
        const a = ease(k / 0.045), b = ease((k - 0.045) / 0.045); px(g, cx - (w / 2) * a, 59 - 59 * b, w * a, 118 * b + 2, b > 0 ? p.dim : c); if (b > 0) { px(g, 0, 59 - 59 * b, w, 2, c); px(g, 0, 59 + 59 * b, w, 2, c); } return;
    }
    if (k < START) {   // charging: the ring fills like a gauge, sparks fall into it, and the word lights up a letter at a time
        const up = c01((k - 0.11) / (START - 0.14)), spin = up * up * 1.6, word = "READY", s = slim ? 1 : 2; if (!CALM) for (let i = 0; i < 14; i++) { const q = (k * 5.5 + i * 0.37) % 1, a = i * 2.4, r = r1 + 6 + (1 - q) * 44; px(g, cx + cos(a) * r, 60 + sin(a) * r, q > 0.6 ? 2 : 1, q > 0.6 ? 2 : 1, i % 3 ? c : AMBER); }
        soft(g, cx, 60, r1, 5, p.dim); arc(g, cx, 60, r1, 5, 0, up, AMBER); for (const q of [0, 1 / 3, 2 / 3]) arc(g, cx, 60, r1 - 7, 2, q - spin, q + 0.24 - spin, c);
        let x = cx - (wide(word, s, 1) >> 1); for (let i = 0; i < 5; i++) x = big(g, word[i], x, slim ? 47 : 41, s, up * 5.4 > i ? READY : WAIT, 0, 1) + 1;
        if (!slim) { px(g, cx - 74, 65, 149, 16, "#000"); px(g, cx - 74, 65, 149, 1, c); px(g, cx - 74, 80, 149, 1, c); } name(g, title, cx, slim ? 63 : 69, slim); return;
    }
    // go: the ring bursts and leaves the page's own quiet navy, then everything holds still while the view lands
    const v = (k - START) / 0.2, far = r1 + (cx + 90 - r1) * ease(v), q = c01((k - START) / 0.08); if (v < 1) { soft(g, cx, 60, far, far, NAVY); } else clear(g, NAVY); for (let i = 0; i < 4; i++) { const r = 50 + i * 26; if (r < far) soft(g, cx, 60, r, 3, i % 2 ? "#0D2A64" : "#103070"); } if (v < 1) { hoop(g, cx, 60, far, 4, AMBER); hoop(g, cx, 60, far - 8, 2, c); sparks(g, cx, 50, (k - START) * 3.4, AMBER, 16, 60); }
    const s = slim ? 2 : 3; big(g, "GO!", cx + 0.5, (slim ? 40 : 35) + (1 - back(q)) * 10, s, GO, 0.5); name(g, title, cx, slim ? 63 : 70, slim);
}
/* ---------- after a game: the number climbs as the tickets come out ---------- */
let paid = { t: 9, f: 0, at: -9, end: -1 };
export function won(g, t, n, fed, c) {
    const cx = g.canvas.width >> 1, p = pal(c), gold = styleOf(AMBER), own = styleOf(c); if (t < paid.t) { paid.f = 0; paid.at = -9; paid.end = -1; } paid.t = t; if (fed > paid.f) { paid.at = t; paid.f = fed; } if (fed >= n && paid.end < 0) paid.end = t; clear(g);
    const all = fed >= n, v = all ? t - paid.end : 0, word = "+" + fed, hit = t - paid.at, s = n < 100 ? 4 : 3, pop = 4 * sin(c01(hit / 0.16) * PI);
    if (!fed && !all) {   // before the first ticket
        for (let i = 0; i < 4; i++) soft(g, cx, 60, 20 + ease(t / 0.8) * (8 + i * 22), 3, i % 2 ? p.deep : p.dim); ["NICE", "WORK"].forEach((a, r) => big(g, a, cx, 31 + r * 31, 3, r ? gold : own, 0.5, 3, (i) => { const q = (t - 0.1 - (i + r * 4) * 0.06) / 0.4; return q <= 0 ? -140 : -(1 - back(q)) * 40; })); return;
    }
    if (!all || v < 0.5) { const r = all ? 52 + ease(v / 0.5) * 70 : 52, y = 60; if (!all) { soft(g, cx, y, 52, 6, p.dim); arc(g, cx, y, 52, 6, 0, fed / n, c); } else { hoop(g, cx, y, r, 5, c); hoop(g, cx, y, max(8, r - 14), 3, AMBER); } if (!all) sparks(g, cx, y - 6, hit, AMBER, 10, 40); }
    if (all) { for (let i = 0; i < 4; i++) { const r = 26 + i * 24; if (v > 0.5 || r < 50 * v * 2 + 20) soft(g, cx, 60, r, 2, i % 2 ? p.deep : p.dim); } sparks(g, cx - 40, 34, v - 0.25, c, 12, 26); sparks(g, cx + 40, 40, v - 0.5, AMBER, 12, 26); sparks(g, cx, 26, v - 0.8, "#FFFFFF", 12, 26); big(g, "NICE WORK", cx, 13, 2, own, 0.5, 2, (i) => { const q = (v - 0.15 - i * 0.05) / 0.35; return q <= 0 ? -99 : -(1 - back(q)) * 34; }); }
    const y = all ? 44 : 38; big(g, word, cx, y - pop + (4 - s) * 4, s, WINS, 0.5, 3); big(g, "XP", cx, y + 40 - (all ? 0 : 1), 2, gold, 0.5);
}
const STYLES = new Map(), styleOf = (c) => { let q = STYLES.get(c); if (!q) STYLES.set(c, (q = logo(c, 2))); return q; }, WINS = paint(["#FFFFFF", "#FFFFFF", "#F4F7FB", "#E4EEFB", "#C5D9F2", "#D3E3F6", "#E4EEFB", "#FFFFFF"], "#02040C", "#24407E", 3);

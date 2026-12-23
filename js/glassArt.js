/* ==========================================
   Anchor Board — Harbor Glass: one stained glass window, as data. Dec 23 2026. No page, no database.
   A window is a round pane 1000 units across. It holds the moves the student picked (a mirror, a pinwheel…) and their strokes.
   Copies are never stored: a stroke is kept once, with which moves repeat it, so a snowflake of 12 costs the same as one line.
   Windows travel as short text (write / read). read() is strict: a made-up string gives null, never a broken board.
   js/glassDraw.js draws them. Tested by tools/arena/glass.test.mjs.
========================================== */
export const SIZE = 1000, MID = 500;
export const ART_MAX = 4600;      // characters: with its answers a window still fits one save (js/wickCore.js LIST_MAX)
export const STROKES_MAX = 140, PTS_MAX = 260, COPIES_MAX = 48, MOVES_MAX = 6;

const TAU = Math.PI * 2, turns = (n) => Array.from({ length: n }, (_, i) => ({ r: (TAU * i) / n })), both = (l) => l.concat(l.map((x) => ({ r: x.r, fx: 1 })));
/** The moves. to: every copy a move makes, the drawing itself first. r: turn, fx / fy: flip across the up-down / left-right line, k: size, x / y: slide. */
export const MOVES = {
    h: { n: "Mirror", say: "Your drawing, flipped left to right", to: [{}, { fx: 1 }] },
    v: { n: "Reflection", say: "Flipped top to bottom, like water", to: [{}, { fy: 1 }] },
    t: { n: "Half turn", say: "One more, upside down", to: turns(2) },
    d: { n: "Triple spin", say: "3 around the middle", to: turns(3) },
    q: { n: "Pinwheel", say: "4 around the middle", to: turns(4) },
    p: { n: "Star spin", say: "5 around the middle", to: turns(5) },
    s: { n: "Snowflake", say: "6 spokes, each one mirrored", to: both(turns(6)), rare: 1 },
    k: { n: "Kaleidoscope", say: "8 spokes, each one mirrored", to: both(turns(8)), rare: 1 },
    e: { n: "Echo", say: "Smaller and smaller inside", to: [{}, { k: 0.66 }, { k: 0.43 }, { k: 0.27 }] },
    w: { n: "Whirlpool", say: "Turning and shrinking", to: Array.from({ length: 10 }, (_, i) => ({ r: (TAU * i) / 6.5, k: Math.pow(0.85, i) })), rare: 1 },
    r: { n: "Row", say: "3 side by side", to: [{}, { x: -300 }, { x: 300 }] },
    g: { n: "Tiles", say: "9 in a grid", to: [0, -290, 290].flatMap((y) => [0, -290, 290].map((x) => ({ x, y }))) },
};
export const MOVE_KEYS = Object.keys(MOVES);
/** One copy as a matrix [a, b, c, d, e, f] about the middle of the pane. t: how far along the move it is, 0 to 1. */
export function matOf(c, t = 1) {
    const k = 1 + ((c.k == null ? 1 : c.k) - 1) * t, a = (c.r || 0) * t, sx = k * (c.fx ? 1 - 2 * t : 1), sy = k * (c.fy ? 1 - 2 * t : 1), C = Math.cos(a), S = Math.sin(a);
    const m = [C * sx, S * sx, -S * sy, C * sy, 0, 0]; m[4] = MID + (c.x || 0) * t - m[0] * MID - m[2] * MID; m[5] = MID + (c.y || 0) * t - m[1] * MID - m[3] * MID; return m;
}
export const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const memo = new Map();
/** Every place a stroke is drawn: the moves in its mask, in the order they were picked, each one acting on all the copies so far. */
export function copiesOf(moves, mask) {
    const key = moves.map((k, i) => (mask & (1 << i) ? k : "")).join(""); if (memo.has(key)) return memo.get(key);
    let l = [[1, 0, 0, 1, 0, 0]]; const seen = new Set();
    for (const k of key) { const g = MOVES[k].to.map((c) => matOf(c)); l = g.flatMap((m) => l.map((n) => mul(m, n))); }
    l = l.filter((m) => { const id = m.map((v, i) => Math.round(v * (i < 4 ? 200 : 0.5))).join(); if (seen.has(id)) return false; seen.add(id); return true; }).slice(0, COPIES_MAX);
    memo.set(key, l); return l;
}

/** The colors. The first nine are always there; the rest are won. */
export const COLORS = [
    { n: "Moonlight", c: ["#FFFFFF", "#CFE2F7"] }, { n: "Amber", c: ["#FFD978", "#F0A020"] }, { n: "Ruby", c: ["#FF7A7A", "#C9203B"] }, { n: "Rose", c: ["#FFB3D1", "#EC5C9A"] },
    { n: "Leaf", c: ["#A9F08A", "#2FA35A"] }, { n: "Lagoon", c: ["#7FF0DC", "#119C9A"] }, { n: "Sky", c: ["#9ADCFF", "#2F86E8"] }, { n: "Violet", c: ["#D3B5FF", "#7C4FE0"] }, { n: "Lead", c: ["#26345F", "#0C1534"] },
    { n: "Gold leaf", c: ["#8A5A10", "#FFE9A8", "#D99A22", "#FFF6D0", "#B87A14", "#FFE08A"], won: "gold" },
    { n: "Opal", c: ["#FFD6F2", "#BFE9FF", "#D8FFE6", "#FFF3C9", "#E5CEFF", "#BFF5FF"], won: "opal" },
    { n: "Ember", c: ["#FFF3A6", "#FF9A2E", "#F0411F", "#8E1330"], won: "ember", glow: 1 },
    { n: "Frost", c: ["#FFFFFF", "#CDEEFF", "#8CC8F5", "#EAF8FF"], won: "frost" },
    { n: "Northern lights", c: ["#5CFFB0", "#2BD6D0", "#5B7CFF", "#C45CFF", "#FF6FC4"], won: "aurora", glow: 1 },
];
export const BRUSHES = [
    { k: "p", n: "Pen", w: [7, 14, 28] }, { k: "g", n: "Glass piece", w: [7, 11, 16] },
    { k: "r", n: "Ribbon", w: [22, 40, 66], won: "ribbon" }, { k: "b", n: "Beads", w: [18, 30, 48], won: "beads" }, { k: "s", n: "Stardust", w: [44, 78, 120], won: "dust" }, { k: "l", n: "Vine", w: [26, 42, 64], won: "vine" },
];
export const brushOf = (k) => BRUSHES.find((b) => b.k === k);
/** What a right answer can win for the rest of the game. */
export const KEEPS = {
    gold: { n: "Gold leaf", say: "A new color that shines", col: 9 }, opal: { n: "Opal", say: "A new color with every tint in it", col: 10 }, ember: { n: "Ember", say: "A new color that glows", col: 11 },
    frost: { n: "Frost", say: "A new icy color", col: 12 }, aurora: { n: "Northern lights", say: "A new color that glows", col: 13, rare: 1 },
    ribbon: { n: "Ribbon brush", say: "Thick and thin, like a ribbon", br: "r" }, beads: { n: "Bead brush", say: "A string of glass beads", br: "b" }, dust: { n: "Stardust brush", say: "A trail of little stars", br: "s", rare: 1 }, vine: { n: "Vine brush", say: "Leaves grow along your line", br: "l" },
};
export const KEEP_KEYS = Object.keys(KEEPS);

/* ---------- a window as text ----------
   "1" + the moves' letters + "~" + strokes joined by "~". A stroke: brush, color, width, mask (2), first point (2 + 2), then steps of 2.
   Points sit on a grid of 3 units; a step is at most 31 grid squares each way (longer ones are split). */
const AB = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", G = 3, num = (c) => AB.indexOf(c);
export function writeStroke(s) {
    const pts = s.p.map(([x, y]) => [Math.round(x / G), Math.round(y / G)]), cl = (v) => Math.max(0, Math.min(400, v)); let [x, y] = [cl(pts[0][0]), cl(pts[0][1])];
    let t = s.b + AB[s.c] + s.w + AB[s.m >> 6] + AB[s.m & 63] + AB[x >> 6] + AB[x & 63] + AB[y >> 6] + AB[y & 63];
    for (let i = 1; i < pts.length; i++) {
        const X = cl(pts[i][0]), Y = cl(pts[i][1]), n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y)) / 31)), x0 = x, y0 = y;
        for (let j = 1; j <= n; j++) { const u = Math.round(x0 + ((X - x0) * j) / n), v = Math.round(y0 + ((Y - y0) * j) / n); if (u === x && v === y) continue; t += AB[u - x + 31] + AB[v - y + 31]; x = u; y = v; }
    }
    return t;
}
export const write = (a) => "1" + a.moves.join("") + a.strokes.map((s) => "~" + (s.t || (s.t = writeStroke(s)))).join("");
/** The same window back, or null when the text isn't one. */
export function read(text) {
    if (typeof text !== "string" || text.length > ART_MAX || text[0] !== "1") return null;
    const [head, ...rest] = text.split("~"), moves = [...head.slice(1)]; if (moves.length > MOVES_MAX || new Set(moves).size !== moves.length || !moves.every((k) => Object.hasOwn(MOVES, k)) || rest.length > STROKES_MAX) return null;
    const strokes = [];
    for (const t of rest) {
        if (t.length < 9 || t.length % 2 !== 1 || !/^[0-9A-Za-z_-]+$/.test(t)) return null; const b = t[0], c = num(t[1]), w = +t[2], m = num(t[3]) * 64 + num(t[4]);
        if (!brushOf(b) || !COLORS[c] || !(w >= 0 && w <= 2) || m >> moves.length || (t.length - 9) / 2 > PTS_MAX * 3) return null;
        let x = num(t[5]) * 64 + num(t[6]), y = num(t[7]) * 64 + num(t[8]); const p = [[x * G, y * G]]; for (let i = 9; i < t.length; i += 2) { x += num(t[i]) - 31; y += num(t[i + 1]) - 31; if (x < 0 || y < 0 || x > 400 || y > 400) return null; p.push([x * G, y * G]); }
        strokes.push({ b, c, w, m, p, t });
    }
    return { moves, strokes };
}
/** What a window uses that has to be won: checked against what the student has. */
export function needs(a) { const s = new Set(); a.strokes.forEach((x) => { const c = COLORS[x.c].won, b = brushOf(x.b).won; if (c) s.add(c); if (b) s.add(b); }); return [...s]; }

/** Fewer points, the same line: drops the ones that sit on a straight run (Ramer, Douglas and Peucker). */
export function thin(p, e = 2.2) {
    if (p.length < 3) return p.slice(); const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
    while (st.length) { const [a, b] = st.pop(); let best = 0, at = 0; const [x1, y1] = p[a], [x2, y2] = p[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = L ? Math.abs((p[i][0] - x1) * dy - (p[i][1] - y1) * dx) / L : Math.hypot(p[i][0] - x1, p[i][1] - y1); if (d > best) { best = d; at = i; } } if (best > e) { keep[at] = 1; st.push([a, at], [at, b]); } }
    return p.filter((_, i) => keep[i]);
}
/** How long the lines are, in units: enough to call it a drawing. */
export const inkOf = (a) => a.strokes.reduce((n, s) => n + s.p.slice(1).reduce((d, q, i) => d + Math.hypot(q[0] - s.p[i][0], q[1] - s.p[i][1]), 0), 0);
export const INK_MIN = 260;

/** Ideas for a window. g: a shape to trace, for a student who wants a start (js/glassDraw.js GUIDES). */
export const IDEAS = [
    ["A fish nobody has ever seen", "fish"], ["Something growing at night", "leaf"], ["A creature with too many eyes", "moon"], ["A storm out at sea", "wave"], ["Your favorite food as a jewel", "drop"], ["Wings", "wing"], ["A planet with weather", "moon"],
    ["What music looks like", "wave"], ["A flower from another world", "petal"], ["Something hiding in a cave", "drop"], ["A crown for an animal", "crown"], ["The inside of a shell", "shell"], ["A dragon's scale", "petal"], ["Fireworks over water", "star"], ["A mask for a festival", "leaf"], ["A creature made of leaves", "leaf"], ["Your own secret symbol", "star"], ["A lighthouse in the fog", "crown"],
];

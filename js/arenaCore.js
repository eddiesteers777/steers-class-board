/* ==========================================
   Anchor Board — Live Arena, the rules only (no page, no database). Dec 17 2026.
   Eddie: "Add a Live Multiplayer Arena mode ... Block Drop, 2048 Merge, and Minesweeper (Safe Grid) live against each
   other—1v1 head-to-head or on Teams". The Remote (js/arenaLive.js) is the referee and runs every move through this
   file; the student page (js/arenaPlay.js) uses the same rules to draw the board and show a move before the referee
   answers. Nothing here saves anything. Tested by tools/arena/core.test.mjs.

   Right answers earn moves (PER_RIGHT): a piece to place, swipes, or digs. Scores only go up (CLAUDE.md): a full board
   starts fresh and keeps its score, a dug mine just uses up that dig, and nothing is ever taken away. No clocks on a
   move: a student places a piece when they are ready.

   Boards are short strings so a student's view stays small:
     Block Drop  DW x DH cells, row by row from the top: "." empty, "1"-"7" a piece's colour, "8" a garbage line.
     Number Merge  4 x 4 cells, each the tile's power of 2 in base 36: "0" empty, "1" = 2, "2" = 4 … "b" = 2048.
     Safe Grid   8 x 8 cells as the students see them: "." covered, "f" flag, "0"-"8" open, "x" a mine that was dug.
                 Where the mines are is a separate 64-character "0"/"1" string that only the referee keeps.
========================================== */

// Dec 18: "Number Merge" was "2048 Merge"; now the same name as the Student Hub Arcade (js/arcadeBoards.js).
// Dec 23: Crow's Nest, a climb up a ship (js/mastCore.js has its rules; js/mastPlay.js and js/mastStage.js draw it).
// Dec 23: Cloudstead, a 3D island for each student to build on (js/steadCore.js has its rules; js/steadPlay.js and js/steadStage.js show it).
// Dec 23: Harbor Glass, drawing stained glass windows (js/glassCore.js has its rules; js/glassPlay.js and js/glassStage.js show it).
// Dec 21: Wickwood, a valley to walk round (js/wickCore.js has its rules; js/wickPlay.js and js/wickStage.js draw it).
// Dec 27: Paint Pier, first-person paintball (js/paintCore.js has its rules; js/paintPlay.js and js/paintStage.js show it).
// Dec 23: Lighthouse Defense, a tower defense game (js/coveCore.js has its rules; js/covePlay.js and js/coveStage.js show it).
export const GAMES = [["drop", "Block Drop", "🧱"], ["merge", "Number Merge", "🔢"], ["grid", "Safe Grid", "💣"], ["wick", "Wickwood", "✦"], ["mast", "Crow's Nest", "▲"], ["glass", "Harbor Glass", "◈"], ["stead", "Cloudstead", "◆"], ["cove", "Lighthouse Defense", "≈"], ["paint", "Paint Pier", "●"]];
export const FORMATS = [["ffa", "Free-for-All"], ["duel", "1v1"], ["teams", "Teams"]];
/** The formats a game has: Wickwood, Crow's Nest, Harbor Glass and Cloudstead are everyone together (each student's own score, or teams), never head to head. */
export const formatsOf = (g) => (g === "wick" || g === "mast" || g === "glass" || g === "stead" || g === "paint" ? FORMATS.filter((f) => f[0] !== "duel") : FORMATS);
export const gameName = (g) => (GAMES.find((x) => x[0] === g) || GAMES[0])[1];
export const gameIcon = (g) => (GAMES.find((x) => x[0] === g) || GAMES[0])[2];
export const fmtName = (f) => (FORMATS.find((x) => x[0] === f) || FORMATS[0])[1];
/** Shared boards: in Teams, Number Merge and Safe Grid give each team one board. Block Drop is always one board each. */
export const shared = (game, fmt) => fmt === "teams" && (game === "merge" || game === "grid");

/** Moves a right answer earns. */
export const PER_RIGHT = { drop: 1, merge: 3, grid: 2, wick: 4, mast: 6, glass: 1, stead: 24, cove: 10, paint: 30 };
export const LINE_PTS = [0, 10, 25, 40, 60];   // Block Drop: points for clearing 1, 2, 3 or 4 rows at once
export const SENT = [0, 1, 1, 2, 4];           // garbage lines a clear sends (1v1 and Teams)
export const PIECE_PTS = 1, KO_PTS = 30, CLEAR_PTS = 20;
export const COOL_S = 15;                       // two misses in a row: a short wait before the next answer
/** Same eight sea animals as Vault Raid's teams (js/liveRoom.js TEAMS). Never student names. */
export const TEAMS = [["🦑", "Krakens"], ["🦈", "Sharks"], ["🐋", "Whales"], ["🐙", "Octopi"], ["🐬", "Dolphins"], ["🦀", "Crabs"], ["🐢", "Turtles"], ["🐡", "Pufferfish"]];
export const TEAM_MAX = 4;

/* ---------- random numbers that can be saved ----------
   The referee keeps each random stream as { r: a 32-bit number }, so a Remote that takes the game over carries on
   with the same stream (mulberry32). */
export const seed = () => (Math.random() * 4294967296) >>> 0;
export function rnd(o) {
    let t = (o.r = ((+o.r || 0) + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (o, n) => Math.floor(rnd(o) * n);
function shuffle(list, o) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(o, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ======================= Block Drop ======================= */
export const DW = 8, DH = 14;
export const PIECES = "IOTSZJL";
/** Each piece's four turns: cells [x, y] in a 4 x 4 box, y down. */
const SHAPES = {
    I: [[[0, 1], [1, 1], [2, 1], [3, 1]], [[2, 0], [2, 1], [2, 2], [2, 3]], [[0, 2], [1, 2], [2, 2], [3, 2]], [[1, 0], [1, 1], [1, 2], [1, 3]]],
    O: [[[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]]],
    T: [[[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [1, 2]]],
    S: [[[1, 0], [2, 0], [0, 1], [1, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]], [[1, 1], [2, 1], [0, 2], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]]],
    Z: [[[0, 0], [1, 0], [1, 1], [2, 1]], [[2, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [1, 2], [2, 2]], [[1, 0], [0, 1], [1, 1], [0, 2]]],
    J: [[[0, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [0, 2], [1, 2]]],
    L: [[[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 2]], [[0, 1], [1, 1], [2, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]]],
};
export const emptyDrop = () => ".".repeat(DW * DH);
export const cellsOf = (p, r) => (SHAPES[p] ? SHAPES[p][((+r % 4) + 4) % 4] : null);
/** The piece's colour character ("1"-"7"). */
export const colorOf = (p) => String(PIECES.indexOf(p) + 1);
/** Where a piece's box can go across: { min, max } for its left edge. */
export function xRange(p, r) {
    const c = cellsOf(p, r); if (!c) return { min: 0, max: -1 };
    const lo = Math.min(...c.map((x) => x[0])), hi = Math.max(...c.map((x) => x[0]));
    return { min: -lo, max: DW - 1 - hi };
}
/** Where a piece spawns: its box centred. */
export const spawnX = (p, r = 0) => { const g = xRange(p, r); return Math.max(g.min, Math.min(g.max, Math.floor((DW - 4) / 2))); };
function fits(b, cells, x, y) {
    for (const [cx, cy] of cells) {
        const X = x + cx, Y = y + cy;
        if (X < 0 || X >= DW || Y >= DH) return false;
        if (Y >= 0 && b[Y * DW + X] !== ".") return false;
    }
    return true;
}
/** Hard drop from above the board: the box's top row where the piece comes to rest, or null when x is off the board. */
export function dropY(b, p, r, x) {
    const cells = cellsOf(p, r); if (!cells || !Number.isInteger(x)) return null;
    let y = -4; if (!fits(b, cells, x, y)) return null;
    while (fits(b, cells, x, y + 1)) y++;
    return y;
}
/** Remove full rows. { b, n }. */
export function clearRows(b) {
    const keep = [];
    for (let y = 0; y < DH; y++) { const row = b.slice(y * DW, (y + 1) * DW); if (row.includes(".")) keep.push(row); }
    const n = DH - keep.length;
    return { b: ".".repeat(n * DW) + keep.join(""), n };
}
/**
 * Drop piece p, turned r, with its box's left edge at x. null when that isn't a place it can go.
 * { b, lines, top }: top is true when it can't fit inside the board (the stack is too high): the board is unchanged.
 */
export function place(b, p, r, x) {
    const y = dropY(b, p, r, x); if (y == null) return null;
    const cells = cellsOf(p, r);
    if (cells.some(([, cy]) => y + cy < 0)) return { b, lines: 0, top: true };
    const a = b.split(""), ch = colorOf(p);
    cells.forEach(([cx, cy]) => { a[(y + cy) * DW + x + cx] = ch; });
    const c = clearRows(a.join(""));
    return { b: c.b, lines: c.n, top: false };
}
/** The cells a piece would fill (for the ghost on the student's board), or []. */
export function landing(b, p, r, x) {
    const y = dropY(b, p, r, x); if (y == null) return [];
    return cellsOf(p, r).map(([cx, cy]) => [x + cx, y + cy]).filter(([, Y]) => Y >= 0);
}
/** n garbage rows pushed up from the bottom, all with the same gap. top is true when that pushes blocks off the top. */
export function addGarbage(b, n, gap) {
    n = Math.max(0, Math.min(DH, Math.floor(+n || 0))); if (!n) return { b, top: false };
    const top = /[^.]/.test(b.slice(0, n * DW)), g = ((Math.floor(+gap || 0) % DW) + DW) % DW;
    const row = "8".repeat(g) + "." + "8".repeat(DW - g - 1);
    return { b: b.slice(n * DW) + row.repeat(n), top };
}
/** The next seven pieces, each once, in a shuffled order (a "bag"). */
export const bag = (o) => shuffle(PIECES.split(""), o).join("");
/** How tall the stack is, in rows (0 to DH). */
export function height(b) { const i = b.search(/[^.]/); return i < 0 ? 0 : DH - Math.floor(i / DW); }

/* ======================= Number Merge ======================= */
export const MN = 4;
export const tileOf = (e) => (e ? 2 ** e : 0);
const expAt = (b, i) => parseInt(b[i], 36) || 0;
export const emptyMerge = () => "0".repeat(MN * MN);
/** One row slid to the left: { row, gain }. */
function slideLeft(row) {
    const t = row.filter((v) => v), out = []; let gain = 0;
    for (let i = 0; i < t.length; i++) {
        if (i + 1 < t.length && t[i] === t[i + 1]) { out.push(t[i] + 1); gain += 2 ** (t[i] + 1); i++; }
        else out.push(t[i]);
    }
    while (out.length < MN) out.push(0);
    return { row: out, gain };
}
const DIRS = { l: [0, 1, 2, 3], r: [3, 2, 1, 0], u: [0, 1, 2, 3], d: [3, 2, 1, 0] };
/** Swipe l, r, u or d. null for anything else. { b, gain (score), moved, top (best power of 2 on the board) }. */
export function slide(b, dir) {
    if (!DIRS[dir] || typeof b !== "string" || b.length !== MN * MN) return null;
    const a = Array.from({ length: MN * MN }, (_, i) => expAt(b, i)), out = a.slice(); let gain = 0;
    for (let k = 0; k < MN; k++) {
        const idx = DIRS[dir].map((j) => (dir === "l" || dir === "r" ? k * MN + j : j * MN + k));
        const s = slideLeft(idx.map((i) => a[i])); gain += s.gain;
        idx.forEach((i, j) => { out[i] = s.row[j]; });
    }
    const nb = out.map((v) => v.toString(36)).join("");
    return { b: nb, gain, moved: nb !== b, top: Math.max(...out) };
}
/** A new 2 (or, one time in ten, a 4) in an empty cell. */
export function spawn(b, o) {
    const free = []; for (let i = 0; i < b.length; i++) if (b[i] === "0") free.push(i);
    if (!free.length) return b;
    const i = free[ri(o, free.length)], v = rnd(o) < 0.9 ? "1" : "2";
    return b.slice(0, i) + v + b.slice(i + 1);
}
export const newMerge = (o) => spawn(spawn(emptyMerge(), o), o);
/** No swipe can change the board. */
export const stuck = (b) => ["l", "r", "u", "d"].every((d) => !slide(b, d).moved);
export const bestTile = (b) => { let m = 0; for (let i = 0; i < b.length; i++) m = Math.max(m, expAt(b, i)); return m; };

/* ======================= Safe Grid ======================= */
export const GW = 8, GN = GW * GW, MINES = 10;
export const emptyGrid = () => ".".repeat(GN);
export function nbrs(i) {
    const x = i % GW, y = Math.floor(i / GW), out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const X = x + dx, Y = y + dy;
        if (X >= 0 && X < GW && Y >= 0 && Y < GW) out.push(Y * GW + X);
    }
    return out;
}
/** Mines for a new grid, laid after the first dig so the first dig (and the cells around it) are always safe. */
export function layMines(o, avoid) {
    const keep = new Set([avoid].concat(avoid >= 0 ? nbrs(avoid) : []));
    const spots = shuffle(Array.from({ length: GN }, (_, i) => i).filter((i) => !keep.has(i)), o).slice(0, MINES);
    const a = Array(GN).fill("0"); spots.forEach((i) => { a[i] = "1"; });
    return a.join("");
}
const countAround = (mines, i) => nbrs(i).filter((j) => mines[j] === "1").length;
const isOpen = (ch) => ch >= "0" && ch <= "8";
/** Every safe cell is open. */
export function cleared(pub, mines) {
    if (!mines) return false;
    for (let i = 0; i < GN; i++) if (mines[i] !== "1" && !isOpen(pub[i])) return false;
    return true;
}
/**
 * Dig cell i. null when there is nothing to dig there (open, flagged or off the grid): no move used.
 * { pub, mines, got (safe cells opened), boom (it was a mine), clear (every safe cell is open now) }
 */
export function dig(pub, mines, i, o) {
    if (!Number.isInteger(i) || i < 0 || i >= GN || pub[i] !== ".") return null;
    if (!mines) mines = layMines(o, i);
    const a = pub.split("");
    if (mines[i] === "1") { a[i] = "x"; return { pub: a.join(""), mines, got: 0, boom: true, clear: cleared(a.join(""), mines) }; }
    let got = 0; const todo = [i], seen = new Set([i]);
    while (todo.length) {
        const j = todo.pop(); if (a[j] !== ".") continue;   // a flag stays where a student put it
        const n = countAround(mines, j); a[j] = String(n); got++;
        if (n === 0) nbrs(j).forEach((k) => { if (!seen.has(k) && mines[k] !== "1") { seen.add(k); todo.push(k); } });
    }
    const p2 = a.join("");
    return { pub: p2, mines, got, boom: false, clear: cleared(p2, mines) };
}
/** Put a flag on a covered cell, or take one off. null when the cell is open, or every flag is out already. */
export function flag(pub, i) {
    if (!Number.isInteger(i) || i < 0 || i >= GN) return null;
    if (pub[i] === "f") return pub.slice(0, i) + "." + pub.slice(i + 1);
    if (pub[i] !== ".") return null;
    if ((pub.match(/f/g) || []).length >= MINES) return null;
    return pub.slice(0, i) + "f" + pub.slice(i + 1);
}
export const safeOpen = (pub) => (pub.match(/[0-8]/g) || []).length;

/* ======================= moves, as the student sends them =======================
   A student's entry holds their last few moves as one short string with the number of the newest: mv { n, d }.
   Several quick moves can arrive as one write, so the referee applies each one whose number it hasn't seen yet. */
export const ABC64 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-";
export const MOVE_W = { drop: 3, merge: 1, grid: 2 };
export const KEEP_MOVES = 12;
/** One move as text. drop { p, r, x } · merge { d } · grid { a: "d" | "f", i }. "" when it can't be written. */
export function encMove(game, m) {
    if (game === "drop") { const x = (+m.x) + 3; return SHAPES[m.p] && x >= 0 && x < 64 && Number.isInteger(+m.r) ? m.p + String(((+m.r % 4) + 4) % 4) + ABC64[x] : ""; }
    if (game === "merge") return DIRS[m.d] ? m.d : "";
    if (game === "grid") return (m.a === "d" || m.a === "f") && Number.isInteger(m.i) && m.i >= 0 && m.i < 64 ? m.a + ABC64[m.i] : "";
    return "";
}
/** The moves in mv.d, numbered so the last one is n: [{ n, ...move }]. Bad pieces are skipped. */
export function decMoves(game, d, n) {
    const w = MOVE_W[game], s = String(d || ""); if (!w || !s.length || s.length % w) return [];
    const k = s.length / w, out = [];
    for (let j = 0; j < k; j++) {
        const t = s.slice(j * w, (j + 1) * w), num = n - k + 1 + j;
        if (game === "drop") { const x = ABC64.indexOf(t[2]) - 3; if (SHAPES[t[0]] && /^[0-3]$/.test(t[1]) && x > -4) out.push({ n: num, p: t[0], r: +t[1], x }); }
        else if (game === "merge") { if (DIRS[t]) out.push({ n: num, d: t }); }
        else if (game === "grid") { const i = ABC64.indexOf(t[1]); if ((t[0] === "d" || t[0] === "f") && i >= 0 && i < GN) out.push({ n: num, a: t[0], i }); }
    }
    return out;
}

/* ======================= who plays whom ======================= */
/**
 * 1v1 pairs, closest levels together (lv: id -> a number, higher is further along). An odd one out joins the last pair
 * as a three-way match; one student alone is a match of one until someone joins.
 */
export function pairUp(ids, lv, o) {
    const order = shuffle(ids, o).map((id, k) => [id, +lv(id) || 0, k]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
    const out = [];
    for (let i = 0; i + 1 < order.length; i += 2) out.push([order[i], order[i + 1]]);
    if (order.length % 2) { if (out.length) out[out.length - 1].push(order[order.length - 1]); else out.push([order[0]]); }
    return out;
}
const pairKey = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
/** New pairs for the same students, with as few of the old pairs as can be helped (Re-pair). */
export function rePair(ids, old, o) {
    const was = new Set(); (old || []).forEach((m) => { for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) was.add(pairKey(m[i], m[j])); });
    let best = null, bestN = Infinity;
    for (let t = 0; t < 40 && bestN > 0; t++) {
        const cand = pairUp(ids, () => 0, o);
        let n = 0; cand.forEach((m) => { for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (was.has(pairKey(m[i], m[j]))) n++; });
        if (n < bestN) { best = cand; bestN = n; }
    }
    return best || [];
}
/** A late student: into a match of one, else a new match of one (the next late student pairs with them). */
export function joinMatch(matches, id) {
    const out = (matches || []).map((m) => m.filter((x) => x !== id)).filter((m) => m.length);
    const lone = out.find((m) => m.length === 1);
    if (lone) lone.push(id); else out.push([id]);
    return out;
}
export const leaveMatch = (matches, id) => (matches || []).map((m) => m.filter((x) => x !== id)).filter((m) => m.length);
/** Swap two students between matches (or within one: nothing changes). */
export function swapIn(matches, a, b) {
    return (matches || []).map((m) => m.map((x) => (x === a ? b : x === b ? a : x)));
}
export const matchOf = (matches, id) => (matches || []).find((m) => m.includes(id)) || null;

/** Teams of up to 4, mixed by level (snake order, so each team gets a mix). At least 2 teams once there are 2 players. */
export function mixTeams(ids, lv, o) {
    const n = ids.length, tn = n < 2 ? 1 : Math.max(2, Math.min(TEAMS.length, Math.ceil(n / TEAM_MAX))), tm = {};
    shuffle(ids, o).map((id, k) => [id, +lv(id) || 0, k]).sort((a, b) => b[1] - a[1] || a[2] - b[2])
        .forEach(([id], i) => { const r = Math.floor(i / tn), c = i % tn; tm[id] = r % 2 ? tn - 1 - c : c; });
    return { tn, tm };
}
/** A late student: the smallest team, or a new team when every team is full (or there is only one team with someone on it). */
export function joinTeam(tm, tn) {
    const sizes = Array.from({ length: Math.max(1, tn || 0) }, (_, t) => Object.values(tm || {}).filter((x) => +x === t).length);
    if (!tn || (tn < 2 && sizes[0] >= 1) || (Math.min(...sizes) >= TEAM_MAX && tn < TEAMS.length)) return { tn: (tn || 0) + 1, t: tn || 0 };
    return { tn, t: sizes.indexOf(Math.min(...sizes)) };
}
/** Of the boards that could take a garbage line, the one that has had the fewest (ties: the first). */
export function pickTarget(ids, received) {
    let best = null, bn = Infinity;
    (ids || []).forEach((id) => { const n = +received(id) || 0; if (n < bn) { best = id; bn = n; } });
    return best;
}

/** Best first: score, then right answers, then name. list: [{ sc, r, nm }]. */
export const ranked = (list) => list.slice().sort((a, b) => (+b.sc || 0) - (+a.sc || 0) || (+b.r || 0) - (+a.r || 0) || String(a.nm || "").localeCompare(String(b.nm || "")));

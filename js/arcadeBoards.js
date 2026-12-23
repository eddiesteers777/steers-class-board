/* ==========================================
   Anchor Board — Arcade board games, the rules only (no page). Dec 17 2026 (Eddie: "Yes" to Phase 1 of the board
   modes, with the recommended picks). Block Drop, Number Merge and Safe Grid are turn-based: the board waits while the
   student solves a problem, and each right answer earns one move. There is no clock on the questions (accuracy, not
   speed). Dec 18 (Eddie: "The block should be slowly drop so there is some skill in placing the block"): once a Block
   Drop piece is out, it falls one row at a time on its own (dropFall, dropMs ms a row) and locks where it lands.
   Dec 21 (Eddie: "right now it is too easy"): the fall speeds up a level every 2 rows cleared on a grid (dropLevel). Only
   the piece is faster; the questions still have no clock. The same day ("Same thing for the block slide game"): each
   Number Merge slide has a countdown, shorter as the best tile on the board grows (mergeMs); at 0 the slide is used up and
   a new tile drops in (mergeLate).
   Dec 19 (Eddie: "make the tile start moving as soon as they answer the question so they don't get a choice on what
   tile they use each time"): every right answer sends the next piece in line straight in; Block Drop has no pick.

   Pure and seeded, like js/vaultCore.js: every function takes a board and returns a new one (the board passed in is
   never changed). A board is plain data (JSON-safe, so the page can keep a game in progress in localStorage), and its
   random numbers live inside it (b.s), so the same seed gives the same pieces, tiles and mines (a class race later).
   Nothing here saves anything or knows about XP. Tested by tools/hub/arcade-boards.test.mjs.

   earn(board, first) is a right answer. Every right answer earns one move (Number Merge: 3 slides, since Dec 21); right on the 1st try also earns the perk
   (Eddie's picks, Dec 17): Number Merge, an Undo, saved up to 3; Safe Grid, a Safe Probe, saved up to 3. Block Drop
   has no perk since Dec 19 (the pick of 2 pieces is gone; dropPick only finishes a pick kept from before). Scores only go up (CLAUDE.md): a full grid or a stuck board starts a fresh
   board, and points, rows and bests are kept.
   Dec 23 (the last part of the games audit, so both boards need math and thinking, not just tapping): Number Merge's tiles
   wear equal names, 1/2, 0.5, 50% (js/sameValue.js), and Safe Grid's boards can always be solved from the numbers, with a mine
   costing that turn and not the board.
========================================== */
import { FAMILIES, namesOf } from "./sameValue.js?v=1";
export const KINDS = ["drop", "merge", "grid"];
export const SAVE_MAX = 3;   // Undos and Safe Probes saved up
/** Moves one right answer earns. Dec 21 (Eddie: "slide 3 times and then answer rather than only getting one slide per
    right answer"): Number Merge gives 3 slides, the same as in the Live Arena (js/arenaCore.js PER_RIGHT). */
export const PER_RIGHT = { drop: 1, merge: 3, grid: 1 };

/* ---------- random numbers kept on the board (Park–Miller, the same maker as js/arcadeCore.js rng) ---------- */
const MOD = 2147483647;
const seedOf = (seed) => { let s = Math.floor(Math.abs(+seed) || 1) % MOD; if (s <= 0) s += MOD - 1; return s; };
/** One random number in [0, 1) from seed s: [number, next seed]. */
const roll = (s) => { const n = (s * 16807) % MOD; return [(n - 1) / (MOD - 1), n]; };

/** A new board of one kind ("drop", "merge" or "grid"). Number Merge: y = its number family, up = 8th grade or more (square roots too). */
export function newBoard(kind, seed, { y = 0, up = false } = {}) {
    if (kind === "drop") return dropNew(seed);
    if (kind === "merge") return mergeNew(seed, y, up);
    if (kind === "grid") return gridNew(seed);
    throw new Error("unknown board " + kind);
}
/** A right answer: its moves (PER_RIGHT), plus the perk when it was right on the 1st try. */
export function earn(b, first) {
    if (b.k === "drop") return dropEarn(b);
    const more = Math.min(SAVE_MAX, (b.k === "merge" ? b.u : b.p) + (first ? 1 : 0));
    return b.k === "merge" ? { ...b, mv: b.mv + PER_RIGHT.merge, u: more, last: null } : { ...b, mv: b.mv + PER_RIGHT.grid, p: more, last: null };
}
/** What the page shows and, later, saves: moves used, the best on one board, points so far, and a running total. */
export function summary(b) {
    if (b.k === "drop") return { k: b.k, moves: b.pieces, best: b.best, score: b.pts, total: b.rows };
    if (b.k === "merge") return { k: b.k, moves: b.slides, best: b.best, score: b.pts, total: b.boards };
    return { k: b.k, moves: b.reveals, best: b.best, score: b.safe, total: b.clears };
}

/* ==========================================
   Block Drop: a 10 × 16 grid. A right answer brings in one piece; it falls one row every dropMs ms on its own while
   the student slides and turns it, and it locks when it can't fall further (or right away on Drop). Landing uses the
   move. Full rows clear for points (1 row 10, 2 rows 30, 3 rows 60, 4 rows 100). A
   piece with no room at the top starts a fresh grid; points and rows so far are kept.
   b.g: the grid, one string per row, "." empty or the letter of the piece that filled it. b.cur: the piece in play
   { t, r, x, y } (r = quarter turns clockwise, x/y = top left of its box). b.offer: the 2 pieces to pick from.
   b.q: the pieces coming next; b.bag: what is left of the current shuffled set of all 7 (no long waits for one shape).
========================================== */
export const DROP = { w: 10, h: 16, kinds: "IOTSZJL", pts: [0, 10, 30, 60, 100], falls: [700, 600, 510, 430, 360, 300, 250, 210, 180, 150], step: 2 };
// falls: ms a row at each level (level 1 is about 11 s top to bottom, level 10 about 2.4 s); step: rows cleared on this grid for each level
const SHAPES = {   // [box size, squares at no turn]
    I: [4, [[0, 1], [1, 1], [2, 1], [3, 1]]], O: [2, [[0, 0], [1, 0], [0, 1], [1, 1]]],
    T: [3, [[1, 0], [0, 1], [1, 1], [2, 1]]], S: [3, [[1, 0], [2, 0], [0, 1], [1, 1]]],
    Z: [3, [[0, 0], [1, 0], [1, 1], [2, 1]]], J: [3, [[0, 0], [0, 1], [1, 1], [2, 1]]],
    L: [3, [[2, 0], [0, 1], [1, 1], [2, 1]]],
};
// Turning: try in place, then a step left or right, up one, two steps left or right, down one.
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, 1]];
const blankRows = (w, h) => Array.from({ length: h }, () => ".".repeat(w));

/** The squares a piece covers on the grid: [[x, y], ...]. */
export function pieceCells(p) {
    const [n, c0] = SHAPES[p.t]; let c = c0;
    for (let k = 0; k < (((p.r || 0) % 4) + 4) % 4; k++) c = c.map(([x, y]) => [n - 1 - y, x]);
    return c.map(([x, y]) => [p.x + x, p.y + y]);
}
/** The squares of a piece shape by itself (for the "pick a piece" buttons): [[x, y], ...] from 0. */
export const shapeCells = (t) => SHAPES[t][1].map(([x, y]) => [x, y]);
const fits = (b, p) => pieceCells(p).every(([x, y]) => x >= 0 && x < b.w && y >= 0 && y < b.h && b.g[y][x] === ".");

function fill(b) {   // at least 2 pieces waiting in b.q
    let q = b.q.slice(), bag = b.bag, s = b.s;
    while (q.length < 2) {
        if (!bag.length) {
            const a = DROP.kinds.split("");
            for (let i = a.length - 1; i > 0; i--) { let r; [r, s] = roll(s); const j = Math.floor(r * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
            bag = a.join("");
        }
        q.push(bag[0]); bag = bag.slice(1);
    }
    return { ...b, q, bag, s };
}
function spawn(b, t) {
    const [n, c] = SHAPES[t], p = { t, r: 0, x: Math.floor((b.w - n) / 2), y: -Math.min(...c.map((x) => x[1])) };
    if (fits(b, p)) return { ...b, cur: p, offer: null, mv: 1 };
    // no room at the top: a fresh grid (points and rows kept)
    return { ...b, g: blankRows(b.w, b.h), here: 0, tops: b.tops + 1, cur: p, offer: null, mv: 1, last: { top: true } };
}
function dropNew(seed) {
    return fill({ k: "drop", w: DROP.w, h: DROP.h, g: blankRows(DROP.w, DROP.h), s: seedOf(seed), bag: "", q: [], cur: null, offer: null, mv: 0,
        pts: 0, rows: 0, here: 0, best: 0, pieces: 0, tops: 0, last: null });
}
function dropEarn(b) {
    if (b.cur || b.offer) return b;   // a piece is already waiting to be dropped
    const t = b.q[0];   // the next piece in line, 1st try or not: no pick (Dec 19)
    return spawn(fill({ ...b, q: b.q.slice(1), last: null }), t);
}
/** A pick of 2 kept from before Dec 19: take piece 0 or 1; the other one comes next. New boards never offer one. */
export function dropPick(b, i) {
    if (!b.offer) return b;
    const t = b.offer[i ? 1 : 0], other = b.offer[i ? 0 : 1];
    return spawn({ ...b, q: [other, ...b.q] }, t);
}
/** Slide the piece left (-1) or right (+1). A wall or a filled square stops it. Free: no move used. */
export function dropShift(b, dx) {
    if (!b.cur) return b;
    const p = { ...b.cur, x: b.cur.x + (dx < 0 ? -1 : 1) };
    return fits(b, p) ? { ...b, cur: p } : b;
}
/** Move the piece down one square (to slide it under a ledge). Free: no move used. */
export function dropStep(b) {
    if (!b.cur) return b;
    const p = { ...b.cur, y: b.cur.y + 1 };
    return fits(b, p) ? { ...b, cur: p } : b;
}
/** The level: 1 on a fresh grid, one more every DROP.step rows cleared on it, up to 10. A fresh grid starts back at 1. */
export const dropLevel = (b) => Math.min(DROP.falls.length, 1 + Math.floor((b.here || 0) / DROP.step));
/** How long the piece in play rests on each row, in ms. */
export const dropMs = (b) => DROP.falls[dropLevel(b) - 1];
/** The piece falls one row on its own (the page calls this every dropMs ms). Resting on something: it locks there,
 *  exactly like Drop (rows clear and the move is used). */
export function dropFall(b) {
    if (!b.cur) return b;
    const p = { ...b.cur, y: b.cur.y + 1 };
    return fits(b, p) ? { ...b, cur: p } : dropLand(b);
}
/** Turn the piece a quarter clockwise (+1) or back (-1), stepping aside if it would hit something. Free. */
export function dropTurn(b, dir = 1) {
    if (!b.cur) return b;
    const r = (((b.cur.r + (dir < 0 ? -1 : 1)) % 4) + 4) % 4;
    for (const [dx, dy] of KICKS) { const p = { ...b.cur, r, x: b.cur.x + dx, y: b.cur.y + dy }; if (fits(b, p)) return { ...b, cur: p }; }
    return b;
}
/** Where the piece would land if dropped now (the faint outline), or null. */
export function dropGhost(b) {
    if (!b.cur) return null;
    let p = b.cur;
    while (fits(b, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
    return p;
}
/** Drop the piece: it lands, full rows clear, and the move is used. */
export function dropLand(b) {
    const p = dropGhost(b); if (!p) return b;
    const g = b.g.map((row) => row.split(""));
    pieceCells(p).forEach(([x, y]) => { g[y][x] = p.t; });
    const full = []; g.forEach((row, y) => { if (row.every((c) => c !== ".")) full.push(y); });
    const kept = g.filter((row, y) => !full.includes(y)).map((row) => row.join(""));
    const n = full.length, pts = DROP.pts[n], here = b.here + n;
    return { ...b, g: blankRows(b.w, n).concat(kept), cur: null, mv: 0, pts: b.pts + pts, rows: b.rows + n, here, best: Math.max(b.best, here),
        pieces: b.pieces + 1, last: { rows: n, pts, cleared: full, landed: pieceCells(p) } };
}
/** The grid as text: letters for filled squares, the piece in play in lower case, ":" where it would land. */
export function dropView(b) {
    const g = b.g.map((row) => row.split(""));
    const gh = dropGhost(b);
    if (gh) pieceCells(gh).forEach(([x, y]) => { if (g[y][x] === ".") g[y][x] = ":"; });
    if (b.cur) pieceCells(b.cur).forEach(([x, y]) => { g[y][x] = b.cur.t.toLowerCase(); });
    return g.map((row) => row.join(""));
}

/* ==========================================
   Number Merge: a 4 × 4 board of number tiles. A right answer earns 3 slides (one before Dec 21); on each, every tile slides that way, and two
   equal tiles that meet join into one tile worth their sum (a tile joins once a swipe). Then a new 2 (sometimes a 4)
   appears. A swipe that moves nothing is not used up. 1st-try perk: an Undo (saved up to 3) takes the last swipe back
   and gives the move back. A board with no swipe left can be taken back with an Undo or started fresh; points and
   the best tile are kept.
   Dec 23: a tile shows a name of its number, not its points: 2 is 1/8 in the first family, so it can say 1/8, 0.125, 12.5% or
   2/16, and it joins any other tile worth 1/8. A new tile takes the name its value wears least on the board, so a pair mostly
   looks different. On level 1 the page gives equal values the same color; from level 2 it does not (mergeColors). Each fresh
   board starts from the next family. A board kept from before gets its names the first time it is touched (named).
   b.t: 16 tiles as points, row by row, 0 = empty. b.f: their names, "" = empty. b.y: the family. b.u: Undos saved. b.prev: the
   tiles before the last swipe. last.eq: the joins just made, [name, name, the new tile's name].
========================================== */
export const MERGE = { n: 4, four: 0.1, ms: [8000, 7000, 6000, 5000, 4200, 3500], first: 2000 };   // Dec 23: 1 to 2 s longer than before, now there is something to read
// ms: the countdown for one slide at each level; first: extra on the first slide of a set, to look over from the question
const LINES = (() => {   // for each way, the 4 lines of tiles, the first one in each line at the edge they move to
    const rows = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)), cols = [0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c));
    return { L: rows, R: rows.map((l) => l.slice().reverse()), U: cols, D: cols.map((l) => l.slice().reverse()) };
})();
/** One line slid toward its first square: { out, gain, joined } (joined = places in the line where two tiles became one). */
export function slideLine(vals) {
    const a = vals.filter((v) => v > 0), out = [], joined = []; let gain = 0;
    for (let i = 0; i < a.length; i++) {
        if (i + 1 < a.length && a[i] === a[i + 1]) { joined.push(out.length); out.push(a[i] * 2); gain += a[i] * 2; i++; } else out.push(a[i]);
    }
    while (out.length < vals.length) out.push(0);
    return { out, gain, joined };
}
const topOf = (t) => Math.max(0, ...t);
/** True when some swipe would still move a tile. */
export function canSlide(t) {
    for (let i = 0; i < 16; i++) {
        if (!t[i]) return true;
        if (i % 4 < 3 && t[i] === t[i + 1]) return true;
        if (i < 12 && t[i] === t[i + 4]) return true;
    }
    return false;
}
/** A name for a tile worth v: one its value wears least in f, picked by the board's seed. */
function nameFor(b, v, f, i) {
    const all = namesOf(b.y || 0, v, b.up), used = all.map((x) => f.filter((q) => q === x).length), few = Math.min(...used), pool = all.filter((x, k) => used[k] === few);
    return pool[Math.floor(roll(seedOf(b.s + i * 977 + v * 31))[0] * pool.length)];
}
/** The board with a name on every tile (a board kept from before Dec 23 has none). */
export function named(b) {
    const old = Array.isArray(b.f) ? b.f : [], fits = (v, i) => (v ? namesOf(b.y || 0, v, true).includes(old[i]) : old[i] === "");
    if (old.length === 16 && b.t.every(fits)) return b;
    const f = b.t.map((v, i) => (v && fits(v, i) ? old[i] : "")); b.t.forEach((v, i) => { if (v && !f[i]) f[i] = nameFor(b, v, f, i); });
    return { ...b, y: b.y || 0, f };
}
function addTile(b) {
    const open = []; b.t.forEach((v, i) => { if (!v) open.push(i); });
    if (!open.length) return { b, at: -1 };
    let [r, s] = roll(b.s); const at = open[Math.floor(r * open.length)];
    let r2; [r2, s] = roll(s);
    const t = b.t.slice(), f = b.f.slice(); t[at] = r2 < MERGE.four ? 4 : 2; f[at] = nameFor(b, t[at], f, at);
    return { b: { ...b, t, f, s }, at };
}
function mergeBoard(b) {   // two starting tiles
    let f = { ...b, t: new Array(16).fill(0), f: new Array(16).fill(""), prev: null };
    f = addTile(f).b; f = addTile(f).b;
    return { ...f, top: topOf(f.t), best: Math.max(b.best || 0, topOf(f.t)), stuck: false };
}
function mergeNew(seed, y, up) {
    return mergeBoard({ k: "merge", n: MERGE.n, y: (Math.floor(+y) || 0) % FAMILIES.length, up: !!up, t: [], f: [], s: seedOf(seed), mv: 0, u: 0, prev: null, pts: 0, top: 0, best: 0, slides: 0, boards: 1, stuck: false, last: null });
}
/** Swipe "L", "R", "U" or "D". Uses the move only when a tile moves. */
export function mergeSlide(b, dir) {
    if (!(b.mv > 0) || !LINES[dir]) return b;
    const was = named(b), t = b.t.slice(), f = was.f.slice(), pairs = []; let gain = 0;
    LINES[dir].forEach((line) => {
        const r = slideLine(line.map((i) => b.t[i])), from = line.filter((i) => b.t[i]); let k = 0;
        line.forEach((i, at) => {
            t[i] = r.out[at]; f[i] = "";
            if (!t[i]) return;
            if (r.joined.includes(at)) { pairs.push({ i, a: was.f[from[k]], b: was.f[from[k + 1]] }); k += 2; } else f[i] = was.f[from[k++]];
        });
        gain += r.gain;
    });
    if (t.every((v, i) => v === b.t[i])) return b;   // nothing moved: the move is kept
    pairs.sort((x, z) => x.i - z.i).forEach((q) => { f[q.i] = nameFor(was, t[q.i], f, q.i); });
    const added = addTile({ ...was, t, f }), g = added.b, top = topOf(g.t);
    return { ...g, prev: { t: b.t, f: was.f }, mv: b.mv - 1, pts: b.pts + gain, top, best: Math.max(b.best, top), slides: b.slides + 1,
        stuck: !canSlide(g.t), last: { dir, gain, joined: pairs.map((q) => q.i), eq: pairs.map((q) => [q.a, q.b, f[q.i]]), spawn: added.at } };
}
/** The level: 1 until this board has a 32, then one more for each doubling (64, 128, ...), up to 6. */
export const mergeLevel = (b) => Math.min(MERGE.ms.length, Math.max(1, tilePower(b.top) - 3));
/** Level 1: tiles worth the same wear the same color, so the names can be learned. After that, the names are all there is to go by. */
export const mergeColors = (b) => mergeLevel(b) === 1;
/** How long the next slide's countdown is, in ms. */
export const mergeMs = (b) => MERGE.ms[mergeLevel(b) - 1] + (b.mv === PER_RIGHT.merge ? MERGE.first : 0);
/** The countdown ran out: the slide is used up and a new tile drops in, with nothing slid. An Undo takes it back. */
export function mergeLate(b) {
    if (!(b.mv > 0) || b.stuck) return b;
    const was = named(b), added = addTile(was), f = added.b, top = topOf(f.t);
    return { ...f, prev: { t: b.t, f: was.f }, mv: b.mv - 1, top, best: Math.max(b.best, top), stuck: !canSlide(f.t), last: { late: true, spawn: added.at } };
}
/** 1st-try perk: take back the last swipe (the board goes back, the move comes back). Points stay: scores only go up. */
export function mergeUndo(b) {
    if (!(b.u > 0) || !b.prev) return b;
    return named({ ...b, t: b.prev.t.slice(), f: b.prev.f, prev: null, u: b.u - 1, mv: b.mv + 1, top: topOf(b.prev.t), stuck: !canSlide(b.prev.t), last: { undo: true } });
}
/** A fresh board after a stuck one, in the next family. Points, the best tile, Undos and any move waiting are kept. */
export function mergeFresh(b) {
    return { ...mergeBoard({ ...b, y: ((b.y || 0) + 1) % FAMILIES.length }), boards: b.boards + 1, last: { fresh: true } };
}
/** The biggest tile as a power of 2 (2048 → 11), small enough for the server's 0–99 best. */
export const tilePower = (v) => (v > 1 ? Math.round(Math.log2(v)) : 0);

/* ==========================================
   Safe Grid: an 8 × 8 grid with 10 hidden mines. A right answer earns one square to open. The number on an open
   square says how many of the 8 around it hide a mine; a 0 opens the squares around it too. Flags are free. The first
   square opened is never a mine (nor are the 8 around it), so every board starts with room to think. 1st-try perk: a
   Safe Probe (saved up to 3) opens a square that is sure to be safe, next to what is already open. Opening every safe
   square clears the board. Points and bests are kept.
   Dec 23: no board needs a guess. The mines are laid again until the numbers alone can open the whole board from the first
   square (solves), so after it there is always a square the numbers prove safe. The 1st board takes one number at a time (A
   below), the 2nd may take two numbers together (B), and from the 3rd on it does. A mine costs that turn: it stays on the board, shown ("x"), and
   the board goes on. The best is the most safe squares in a row on one board with no mine, which is what it always was, since a
   mine used to end the board. last.how: what proved the square just opened, or null.
     A  A number that already has all its mines: every other square it touches is safe. A number that touches only as many
        squares without a number as it says: each one is a mine.
     B  Two numbers near each other: when one needs d more mines than the other, and just d of its squares are not shared, those
        are all mines, and the other's own squares are all safe.
   b.c: one character a square, row by row: "." hidden, "f" flagged, "x" a mine that was hit, "0"–"8" open. b.mines: the mine
   squares, or null before the first square is opened. b.p: Safe Probes saved. b.run: safe squares in a row.
========================================== */
export const GRID = { w: 8, h: 8, m: 10, tries: 500 };   // tries: how often the mines may be laid again (of 4,000 random boards, 30% need rule A only, 33% rule B too, the rest more)
/** The squares around square i (up to 8). */
export function around(b, i) {
    const x = i % b.w, y = Math.floor(i / b.w), out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < b.w && ny >= 0 && ny < b.h) out.push(ny * b.w + nx);
    }
    return out;
}
function gridBoard(b) { return { ...b, c: ".".repeat(b.w * b.h), mines: null, here: 0, run: 0 }; }
function gridNew(seed) {
    return gridBoard({ k: "grid", w: GRID.w, h: GRID.h, m: GRID.m, c: "", mines: null, s: seedOf(seed), mv: 0, p: 0,
        safe: 0, here: 0, run: 0, best: 0, clears: 0, booms: 0, reveals: 0, last: null });
}
const isNum = (ch) => ch >= "0" && ch <= "8";
/** What the open numbers prove, from what the student can see (flags are only their marks): a Map of square -> { mine, by: the
    numbers that show it }. two: rule B as well as rule A. */
export function proves(b, two = true) {
    const known = new Map(), nums = []; let more = true;
    for (let i = 0; i < b.c.length; i++) if (b.c[i] === "x") known.set(i, { mine: true, by: [] });
    for (let i = 0; i < b.c.length; i++) if (isNum(b.c[i])) nums.push({ i, n: +b.c[i], a: around(b, i).filter((j) => !isNum(b.c[j])) });
    const put = (list, mine, by) => { for (const j of list) if (!known.has(j)) { known.set(j, { mine, by }); more = true; } };
    while (more) {
        more = false;
        const edge = [];
        for (const q of nums) {
            const left = q.a.filter((j) => !known.has(j)); if (!left.length) continue;
            const need = q.n - q.a.filter((j) => known.has(j) && known.get(j).mine).length;
            if (need === 0) put(left, false, [q.i]); else if (need === left.length) put(left, true, [q.i]); else edge.push({ i: q.i, need, left });
        }
        if (more || !two) continue;   // one number first: two together only when no single number helps
        for (const p of edge) for (const q of edge) {
            if (p === q || !p.left.some((j) => q.left.includes(j))) continue;
            const mine = p.left.filter((j) => !q.left.includes(j)); if (mine.length !== p.need - q.need) continue;
            put(mine, true, [p.i, q.i]); put(q.left.filter((j) => !p.left.includes(j)), false, [p.i, q.i]);
            if (more) break;
        }
    }
    return known;
}
/** Open square i and, from a 0, the squares around it: [the squares as text, how many opened]. */
function flood(b, i) {
    const c = b.c.split(""), todo = [i]; let opened = 0;
    while (todo.length) {
        const j = todo.pop();
        if (c[j] !== "." && c[j] !== "f") continue;
        const n = countAt(b, j); c[j] = String(n); opened++;
        if (n === 0) around(b, j).forEach((k) => { if ((c[k] === "." || c[k] === "f") && !b.mines.includes(k)) todo.push(k); });
    }
    return [c.join(""), opened];
}
/** True when the numbers alone open every safe square that is still covered. */
function finishes(b, two) {
    let f = { ...b, c: b.c.replace(/f/g, ".") }, left = [...f.c].filter((ch, i) => ch === "." && !b.mines.includes(i)).length;
    while (left) {
        const go = []; proves(f, two).forEach((k, j) => { if (!k.mine) go.push(j); }); if (!go.length) return false;
        for (const j of go) if (f.c[j] === ".") { const [c, n] = flood(f, j); f = { ...f, c }; left -= n; }
    }
    return true;
}
/** The same, starting from square i on a covered board. */
export const solves = (b, i, two) => finishes({ ...b, c: flood({ ...b, c: ".".repeat(b.c.length) }, i)[0] }, two);
/** A board kept from before Dec 23 may still need a guess. If it does, a fresh one takes its place; every total stays. */
export const gridFair = (b) => (b.mines && !finishes(b, true) ? { ...gridBoard(b), last: null } : b);
function placeMines(b, first) {
    const keep = new Set([first, ...around(b, first)]), spots = [];
    for (let i = 0; i < b.w * b.h; i++) if (!keep.has(i)) spots.push(i);
    let s = b.s, f = b;
    for (let t = 0; t < GRID.tries; t++) {
        for (let k = 0; k < b.m; k++) { let r; [r, s] = roll(s); const j = k + Math.floor(r * (spots.length - k)); [spots[k], spots[j]] = [spots[j], spots[k]]; }
        f = { ...b, s, mines: spots.slice(0, b.m).sort((x, y) => x - y) };
        const one = solves(f, first, false);
        if (b.clears < 1 ? one : b.clears < 2 ? one || solves(f, first, true) : !one && solves(f, first, true)) break;
    }
    return f;
}
const countAt = (b, i) => around(b, i).filter((j) => b.mines.includes(j)).length;
function openFrom(b, i, why) {
    const how = b.mines && why === "move" ? proves(b).get(i) || null : null, f = b.mines ? b : placeMines(b, i);
    const run = Number.isFinite(f.run) ? f.run : f.here;   // a board kept from before Dec 23: no mine had been hit on it
    if (f.mines.includes(i)) return { ...f, c: f.c.slice(0, i) + "x" + f.c.slice(i + 1), run: 0, booms: f.booms + 1, last: { boom: i, how, why } };   // a mine: that turn is gone, nothing else
    const [c, opened] = flood(f, i), here = f.here + opened, safe = f.safe + opened, best = Math.max(f.best, run + opened);
    if (here === f.w * f.h - f.m) {   // every safe square open: the board is cleared
        return { ...gridBoard(f), safe, best, clears: f.clears + 1, last: { clear: true, at: i, open: opened, mines: f.mines, c, how, why } };
    }
    return { ...f, c, here, safe, run: run + opened, best, last: { at: i, open: opened, how, why } };
}
/** Open square i. Uses the move; a flagged or open square does nothing and keeps the move. */
export function gridReveal(b, i) {
    if (!(b.mv > 0) || !(i >= 0 && i < b.w * b.h) || b.c[i] !== ".") return b;
    return openFrom({ ...b, mv: b.mv - 1, reveals: b.reveals + 1 }, i, "move");
}
/** Put a flag on a hidden square, or take it off. Free. */
export function gridFlag(b, i) {
    const ch = b.c[i]; if (ch !== "." && ch !== "f") return b;
    return { ...b, c: b.c.slice(0, i) + (ch === "." ? "f" : ".") + b.c.slice(i + 1) };   // last stays, so the reason under the board can still be read while they flag
}
/** 1st-try perk: open a square that is sure to be safe, next to the open ones when there are any. Uses a Probe, not the move. */
export function gridProbe(b) {
    if (!(b.p > 0)) return b;
    let s = b.s, r;
    if (!b.mines) { [r, s] = roll(s); return openFrom({ ...b, s, p: b.p - 1 }, Math.floor(r * b.w * b.h), "probe"); }
    const safeAt = (ch) => { const out = []; for (let i = 0; i < b.c.length; i++) if (b.c[i] === ch && !b.mines.includes(i)) out.push(i); return out; };
    let pool = safeAt(".");
    const edge = pool.filter((i) => around(b, i).some((j) => /\d/.test(b.c[j])));
    if (edge.length) pool = edge; else if (!pool.length) pool = safeAt("f");
    if (!pool.length) return b;
    [r, s] = roll(s);
    return openFrom({ ...b, s, p: b.p - 1 }, pool[Math.floor(r * pool.length)], "probe");
}

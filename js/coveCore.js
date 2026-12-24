/* ==========================================
   Anchor Board — Lighthouse Defense, the rules only (no page, no database). Called Countdown Cove until Dec 24, so its files, art and
   saved games still say "cove". Dec 23 2026; made over Dec 24 (asked for: "I want the details of
   the game to be better and the defenses to be cooler … You don't have to overdo incorporating math").
   A tower defense game for any question set. Balloons carry numbers up the channel toward the lamp; the defenses bring each number
   to 0, where it pops (js/coveSim.js). Names, balloons, coves and rules are Anchor Board's own.
     A right answer pays coins and opens the next two waves. Popping pays too, up to what a wave holds (purse).
     The cove picked at the start is theirs for the whole game, and so is everything built there.
     Everything stands still while a question is up, so nobody pays for thinking.
     If the lamp goes out, a right answer lights it and the same wave comes again. Points only go up, and nobody is ever out.
   The questions, streaks, missed questions, the list a save carries and the hidden answers are Wickwood's (js/wickCore.js),
   used as they are. The teacher's Remote (js/arenaLive.js) runs the same list through this file and works out every coin, price
   and point again. How a wave went is the student's own page's word, but it is worth the same small amount to everyone and two
   waves take a right answer, so points can't run ahead of the math (never over 40 for each right answer, the hub's own limit).
   ru: which rules a saved game is on. One from before Dec 24 is brought over by up(), the same way on both sides.
   Tested by tools/arena/cove.test.mjs; waves kept fair with tools/arena/cove-sim.mjs.
========================================== */
import * as K from "./wickCore.js?v=6";
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import * as MAP from "./coveMap.js?v=2";
import { TOWERS, KEYS, LEVEL, canUp, purse } from "./coveSim.js?v=2";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, LOOK_S, COOL_S } from "./wickCore.js?v=6";
export { LEVEL } from "./coveSim.js?v=2";

export const RU = 2;
export const RIGHT = 10, AGAIN = 4;                        // points: a right answer, one they had missed before
export const START = 45, LIGHT = 20;                       // coins to begin with (two cannons), and how bright the lamp is
export const PAY = 20, OPENS = 2, READY_MAX = 4;           // coins for a right answer to begin with, the waves it opens, and the most that can be waiting
export const HELD = 6, CLEAN = 2, LEVEL_PTS = 20;          // points: a wave held, one where nothing got through, a Grand Balloon's wave
export const BIG = 20, BIG_CO = 40, BIG_S = 45;            // a Big Question: points, coins, and the most seconds it stays up
export const TOWERS_MAX = 27;
export const bonusOf = (st) => 2 * K.bonusOf(st);          // 3 in a row +2, 6 in a row +4, 10 in a row +6
export const worth = (st) => RIGHT + bonusOf(st + 1);
/** Coins the next right answer pays: more in a streak, and more the farther they are. */
export const pay = (s) => PAY + 2 * Math.min(30, s.wv) + 2 * bonusOf(s.st + 1);

/** o: { neg: numbers below zero too (yes unless told not to), big: how many Big Questions, bk: a number the whole room shares, so everyone gets the same ones, own: they stand after the set's own questions (the Arcade), secs: how long the game is }. */
export function fresh(nq, seed, o) { const x = o || {}; return Object.assign(K.fresh(nq, seed), { ru: RU, co: START, tw: [], mp: 0, wv: 0, lt: LIGHT, gt: 1, pc: 0, on: 0, out: 0, bq: 0, bg: Math.max(0, Math.min(4, +x.big || 0)), bk: (+x.bk || 1) >>> 0, bx: x.own ? 1 : 0, ng: x.neg === false ? 0 : 1, sx: Math.max(0, +x.secs || 0), md: 0, lb: 0, dm: 0 }); }   // gt: 1, so the first wave is free
/** A game saved under the first rules (five towers with one level each, a new cove every 8 waves), brought over: the same points and waves, every tower where it stood. */
export function up(s) {
    if (!s || s.ru === RU || !Array.isArray(s.tw)) return s; s.ru = RU; s.mp = MAP.mapOf(Math.floor((+s.wv || 0) / 8)) % 3; s.pc = 0; s.co = 2 * (+s.co || 0) + 20; s.gt = s.gt ? OPENS : s.dm ? 0 : 1;
    s.tw = s.tw.slice(0, TOWERS_MAX).map((t) => (Array.isArray(t) && TOWERS[t[0]] ? [t[0], t[1], t[2], ...([[0, 0], [1, 0], [2, 0], [3, 0], [2, 1]][t[3] - 1] || [0, 0]), 0] : 0)); return s;
}
export const levelOf = (wv) => Math.floor(wv / LEVEL);
export const coveOf = (s) => MAP.mapOf(+s.mp || 0);
export const coveName = (m) => MAP.MAPS[MAP.mapOf(+m || 0)].n;
/** What a defense has cost so far: picking it up gives all of it back. */
export const spent = (t) => { const T = TOWERS[t[0]]; let n = T.cost; for (let i = 0; i < t[3]; i++) n += T.a[i][2]; for (let i = 0; i < t[4]; i++) n += T.b[i][2]; return n; };
/** The next step up a path ("a" or "b"): [name, what it says, coins], or null when it can't go on. */
export const nextOf = (t, w) => (canUp(t[3], t[4], w) ? TOWERS[t[0]][w][w === "a" ? t[3] : t[4]] : null);
/** The kinds a student can build: no Plus Cannon in a game with no numbers below zero. */
export const kindsOf = (s) => KEYS.filter((k) => k !== "p" || s.ng);
/** Which question a Big Question is, by its place in the set. */
export function bigIx(s, j) { if (s.bx) return s.nq + j; let h = (s.bk ^ Math.imul(j + 1, 2654435761)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % Math.max(1, s.nq); }
/** When Big Question j comes, in seconds from the end: evenly spread, never in the first or the last stretch. */
export const bigAt = (s, j) => Math.round(s.sx * (1 - (j + 1) / (s.bg + 1)));

/**
 * One thing that happened, applied to s (changed in place). Null when it can't happen, else what came of it:
 *   ["a", q, text]      an answer                                    { k: "a", ok, q, add: points, co: coins }
 *   ["m", map]          which cove, before anything is built         { k: "m" }
 *   ["b", kind, x, y]   a defense                                    { k: "b", i }
 *   ["u", i, path]      one step up path "a" or "b"                  { k: "u", i }
 *   ["g", i, aim]       who it goes for first                        { k: "g", i }
 *   ["x", i]            a defense picked up, between waves           { k: "x", back }
 *   ["s"]               the next wave let in                         { k: "s" }
 *   ["c", n]            coins from popping, up to what the wave holds { k: "c" }
 *   ["w", lost]         how it went: light lost                      { k: "w", held, out, level }
 *   ["q", j, text, ds]  Big Question j, in tenths of a second        { k: "q", ok, q, j, ds }
 *   ["p", j, what]      what the quickest picked: "s" send, "f" fast { k: "p", j, what }
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; up(s); const [k, x, y, z] = ev, t = Number.isInteger(x) && (k === "u" || k === "g" || k === "x") ? s.tw[x] : null;
    if (k === "a") {
        const co = pay(s), r = K.apply(s, ev, qs); if (!r) return null; s.sp = 0;   // Wickwood's sparks aren't used here
        if (r.ok) { r.add = r.again ? AGAIN : worth(s.st - 1); r.co = r.again ? Math.round(co / 2) : co; s.co += r.co; s.sc += r.add; s.gt = Math.min(READY_MAX, s.gt + OPENS); s.dm = 0; } return r;
    }
    if (k === "m") { if (!Number.isInteger(x) || !MAP.MAPS[x] || s.wv || s.on || s.tw.some(Boolean)) return null; s.en++; s.mp = x; return { k }; }
    if (k === "b") {
        const T = typeof x === "string" && KEYS.includes(x) ? TOWERS[x] : null; if (!T || !kindsOf(s).includes(x) || s.co < T.cost || s.tw.filter(Boolean).length >= TOWERS_MAX || !MAP.canStand(coveOf(s), y, z, s.tw)) return null;
        s.en++; s.co -= T.cost; let i = s.tw.findIndex((q) => !q); if (i < 0) i = s.tw.length; s.tw[i] = [x, y, z, 0, 0, 0]; return { k, i };
    }
    if (k === "u") { const n = t && (y === "a" || y === "b") ? nextOf(t, y) : null; if (!n || s.co < n[2]) return null; s.en++; s.co -= n[2]; t[y === "a" ? 3 : 4]++; return { k, i: x }; }
    if (k === "g") { if (!t || !TOWERS[t[0]].aim || !Number.isInteger(y) || y < 0 || y > 3) return null; s.en++; t[5] = y; return { k, i: x }; }
    if (k === "x") { if (!t || s.on) return null; const back = spent(t); s.en++; s.co += back; s.tw[x] = 0; return { k, back }; }
    if (k === "s") { if (!s.gt || s.on || s.dm) return null; s.en++; s.gt--; s.on = 1; return { k }; }
    if (k === "c") { if (!s.on || !Number.isInteger(x) || x < 1 || s.pc + x > purse(s.wv + 1)) return null; s.en++; s.pc += x; s.co += x; return { k }; }
    if (k === "w") {
        if (!s.on || !Number.isInteger(x) || x < 0) return null; s.en++; s.on = 0;
        if (x >= s.lt) { s.lt = LIGHT; s.dm = 1; s.gt = 0; s.out++; return { k, held: 0, out: 1 }; }
        s.lt -= x; s.wv++; s.z = s.wv; s.pc = 0; s.sc += HELD + (x ? 0 : CLEAN); const level = s.wv % LEVEL === 0; if (level) { s.sc += LEVEL_PTS; s.lt = LIGHT; } return { k, held: 1, out: 0, level };
    }
    if (k === "q") {
        if (!Number.isInteger(x) || x < s.bq || x >= s.bg) return null; const i = bigIx(s, x), q = qs[i]; if (!q) return null; const typed = CK.readText(String(y == null ? "" : y).slice(0, K.TEXT_MAX), q.ch), r = { ok: V.checkAnswer(q, typed), typed }; s.en++; s.n++; s.bq = x + 1;
        if (r.ok) { s.r++; s.co += BIG_CO; s.sc += BIG; s.gt = Math.min(READY_MAX, s.gt + 1); s.dm = 0; } const ds = Math.max(0, Math.min(998, Math.floor(+z) || 0)); s.lb = packBig({ j: x, ok: r.ok, ds }); return { k, ok: r.ok, q: i, j: x, typed: r.typed, ds };
    }
    if (k === "p") { if (!Number.isInteger(x) || x !== s.bq - 1 || s.md > x || (y !== "s" && y !== "f")) return null; s.en++; s.md = x + 1; { const b = readBig(s.lb); if (b && b.j === x) s.lb = packBig({ ...b, what: y }); } return { k, j: x, what: y }; }
    return null;
}
/** The Remote: apply what s hasn't had yet (the same as Wickwood's, with this game's rules). */
export function catchUp(s, t, qs, each) {
    const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false;
    for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); }
    return true;
}

/* ---------- the other side of a duel ----------
   A cove in a few letters, so the classmate across from you can see it: one letter for the lamp, one for which cove, and four for each defense. */
const A64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", XY = 81 * 61;
const LETTERS = TOWERS_MAX * 4 + 2;   // 110, under the hub's 113
export const writeCove = (s0) => { const s = up(s0); return (A64[Math.max(0, Math.min(63, s.dm ? 0 : s.lt))] + A64[coveOf(s)] + s.tw.filter(Boolean).slice(0, TOWERS_MAX).map(([t, x, y, a, b, g]) => { let n = ((KEYS.indexOf(t) * 25 + a * 5 + b) * 4 + (g || 0)) * XY + (x / MAP.GRID) * 61 + y / MAP.GRID, o = ""; for (let i = 0; i < 4; i++) { o += A64[n % 64]; n = Math.floor(n / 64); } return o; }).join("")).slice(0, LETTERS); };
/** -> { lt, m, tw }. Anything that isn't one reads as an empty cove. */
export function readCove(s) {
    const str = String(s || ""), out = { lt: str ? Math.min(LIGHT, Math.max(0, A64.indexOf(str[0]))) : LIGHT, m: Math.max(0, A64.indexOf(str[1] || "0")) % MAP.MAPS.length, tw: [] };
    for (let i = 2; i + 4 <= str.length; i += 4) {
        let n = 0; for (let j = 3; j >= 0; j--) { const d = A64.indexOf(str[i + j]); if (d < 0) return { ...out, tw: [] }; n = n * 64 + d; }
        const at = n % XY, k = Math.floor(n / XY), g = k % 4, q = Math.floor(k / 4), t = KEYS[Math.floor(q / 25)], a = Math.floor((q % 25) / 5), b = q % 5; if (!t || (a > 2 && b > 2)) return { ...out, tw: [] }; out.tw.push([t, Math.floor(at / 61) * MAP.GRID, (at % 61) * MAP.GRID, a, b, g]);
    } return out;
}
/** A Big Question's result as one whole number, for the short row everyone's page gets: which one, what they picked, right or not, and how long it took. */
export const packBig = (b) => (b ? (b.j + 1) * 4000 + (b.what === "s" ? 1000 : b.what === "f" ? 2000 : 0) + (b.ok ? Math.min(998, b.ds) : 999) : 0);
export function readBig(n) { const v = Math.floor(+n) || 0; if (v < 4000) return null; const r = v % 4000, t = r % 1000; return { j: Math.floor(v / 4000) - 1, what: ["", "s", "f"][Math.floor(r / 1000)] || "", ok: t < 999, ds: t < 999 ? t : 0 }; }
/** What gets sent across: a balloon that suits how far the other side has come. */
export const sentFor = (wv) => { const n = Math.max(8, Math.min(160, 6 * (Math.floor(wv / 2) + 2))); return { v: n, k: n < 24 ? "reg" : "bunch" }; };

/* ---------- the class ---------- */
/** How many waves, all together, light the whole harbor: about GOAL for every minute a student plays. A mixed class of made-up students gets there with a minute or so to go. */
export const GOAL = 1.4;
export const goalFor = (players, mins) => Math.max(4, Math.round(Math.max(1, players) * Math.max(3, Math.min(30, +mins || 10)) * GOAL));
export const LAMPS = 10;
export const litOf = (total, goal) => Math.max(0, Math.min(LAMPS, Math.floor((LAMPS * total) / Math.max(1, goal) + 1e-9)));

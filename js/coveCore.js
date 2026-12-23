/* ==========================================
   Anchor Board — Countdown Cove, the rules only (no page, no database). Dec 23 2026.
   A tower defense game for any question set. Numbers swim up the channel toward the lamp; towers add, subtract and divide them,
   and at exactly 0 a number swims home (js/coveSim.js). Names, animals, coves and rules are Anchor Board's own.
     Right answers are the only coins there are: towers and upgrades cost coins, and every wave needs one right answer first.
     Everything stands still while a question is up, so nobody pays for thinking.
     If the lamp goes out, a right answer lights it and the same wave comes again. Points only go up, and nobody is ever out.
   The questions, streaks, missed questions, the list a save carries and the hidden answers are Wickwood's (js/wickCore.js),
   used as they are. The teacher's Remote (js/arenaLive.js) runs the same list through this file and works out every coin, price
   and point again. How a wave went is the student's own page's word, but it is worth the same small amount to everyone and each
   wave takes a right answer, so points can't run ahead of the math.
   Tested by tools/arena/cove.test.mjs; waves kept fair with tools/arena/cove-sim.mjs.
========================================== */
import * as K from "./wickCore.js?v=5";
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import * as MAP from "./coveMap.js?v=1";
import { TOWERS, KEYS, LEVEL } from "./coveSim.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, LOOK_S, COOL_S } from "./wickCore.js?v=5";
export { LEVEL } from "./coveSim.js?v=1";

export const RIGHT = 10, AGAIN = 4;                        // coins and points: a right answer, one they had missed before
export const START = 10, LIGHT = 20;                       // coins to begin with (one cannon), and how bright the lamp is
export const HELD = 10, CLEAN = 5, LEVEL_PTS = 40;         // points: a wave held, one where nothing got through, a whole level
export const BIG = 20, BIG_CO = 15, BIG_S = 45;            // a Big Question: points, coins, and the most seconds it stays up
export const TOWERS_MAX = 30;
export const bonusOf = (st) => 2 * K.bonusOf(st);          // 3 in a row +2, 6 in a row +4, 10 in a row +6
export const worth = (st) => RIGHT + bonusOf(st + 1);

/** o: { neg: numbers below zero too (yes unless told not to), big: how many Big Questions, bk: a number the whole room shares, so everyone gets the same ones, own: they stand after the set's own questions (the Arcade), secs: how long the game is }. */
export function fresh(nq, seed, o) { const x = o || {}; return Object.assign(K.fresh(nq, seed), { co: START, tw: [], wv: 0, lt: LIGHT, gt: 0, on: 0, out: 0, bq: 0, bg: Math.max(0, Math.min(4, +x.big || 0)), bk: (+x.bk || 1) >>> 0, bx: x.own ? 1 : 0, ng: x.neg === false ? 0 : 1, sx: Math.max(0, +x.secs || 0), md: 0, lb: 0, dm: 0 }); }
export const levelOf = (wv) => Math.floor(wv / LEVEL);
export const coveOf = (s) => MAP.mapOf(levelOf(s.wv));
export const coveName = (wv) => MAP.MAPS[MAP.mapOf(levelOf(wv))].n;
/** What a tower has cost so far: picking it up gives all of it back. */
export const spent = (t) => TOWERS[t[0]].cost + TOWERS[t[0]].up.slice(0, Math.min(3, t[3] - 1)).reduce((a, b) => a + b, 0);
/** The next step for a tower: its price and where it can go (level 3 picks one of two). Null at the top. */
export const nextOf = (t) => (t[3] > 3 ? null : { cost: TOWERS[t[0]].up[t[3] - 1], to: t[3] === 3 ? [4, 5] : [t[3] + 1] });
/** The kinds a student can build: no Plus Cannon in a game with no numbers below zero. */
export const kindsOf = (s) => KEYS.filter((k) => k !== "p" || s.ng);
/** Which question a Big Question is, by its place in the set. */
export function bigIx(s, j) { if (s.bx) return s.nq + j; let h = (s.bk ^ Math.imul(j + 1, 2654435761)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % Math.max(1, s.nq); }
/** When Big Question j comes, in seconds from the end: evenly spread, never in the first or the last stretch. */
export const bigAt = (s, j) => Math.round(s.sx * (1 - (j + 1) / (s.bg + 1)));

/**
 * One thing that happened, applied to s (changed in place). Null when it can't happen, else what came of it:
 *   ["a", q, text]      an answer                                    { k: "a", ok, q, add }
 *   ["b", kind, x, y]   a tower                                      { k: "b", i }
 *   ["u", i, level]     an upgrade                                   { k: "u", i }
 *   ["x", i]            a tower picked up, between waves             { k: "x", back }
 *   ["s"]               the next wave let in                         { k: "s" }
 *   ["w", lost]         how it went: light lost                      { k: "w", held, out, level }
 *   ["q", j, text, ds]  Big Question j, in tenths of a second        { k: "q", ok, q, j, ds }
 *   ["p", j, what]      what the quickest picked: "s" send, "f" fast { k: "p", j, what }
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x, y, z] = ev;
    if (k === "a") {
        const r = K.apply(s, ev, qs); if (!r) return null; s.sp = 0;   // Wickwood's sparks aren't used here
        if (r.ok) { r.add = r.again ? AGAIN : worth(s.st - 1); s.co += r.add; s.sc += r.add; s.gt = 1; s.dm = 0; } return r;
    }
    if (k === "b") {
        const T = TOWERS[x]; if (!T || !kindsOf(s).includes(x) || s.co < T.cost || s.tw.filter(Boolean).length >= TOWERS_MAX || !MAP.canStand(coveOf(s), y, z, s.tw)) return null;
        s.en++; s.co -= T.cost; let i = s.tw.findIndex((t) => !t); if (i < 0) i = s.tw.length; s.tw[i] = [x, y, z, 1]; return { k, i };
    }
    if (k === "u") {
        const t = Number.isInteger(x) ? s.tw[x] : null, n = t && nextOf(t); if (!n || !n.to.includes(y) || s.co < n.cost) return null;
        s.en++; s.co -= n.cost; t[3] = y; return { k, i: x };
    }
    if (k === "x") { const t = Number.isInteger(x) ? s.tw[x] : null; if (!t || s.on) return null; const back = spent(t); s.en++; s.co += back; s.tw[x] = 0; return { k, back }; }
    if (k === "s") { if (!s.gt || s.on) return null; s.en++; s.gt = 0; s.on = 1; return { k }; }
    if (k === "w") {
        if (!s.on || !Number.isInteger(x) || x < 0) return null; s.en++; s.on = 0;
        if (x >= s.lt) { s.lt = LIGHT; s.dm = 1; s.out++; return { k, held: 0, out: 1 }; }
        s.lt -= x; s.wv++; s.z = s.wv; s.sc += HELD + (x ? 0 : CLEAN); const level = s.wv % LEVEL === 0;
        if (level) { s.sc += LEVEL_PTS; s.lt = LIGHT; s.co += s.tw.reduce((a, t) => a + (t ? spent(t) : 0), 0); s.tw = []; } return { k, held: 1, out: 0, level };   // on to the next cove: every coin comes along
    }
    if (k === "q") {
        if (!Number.isInteger(x) || x < s.bq || x >= s.bg) return null; const i = bigIx(s, x), q = qs[i]; if (!q) return null; const typed = CK.readText(String(y == null ? "" : y).slice(0, K.TEXT_MAX), q.ch), r = { ok: V.checkAnswer(q, typed), typed }; s.en++; s.n++; s.bq = x + 1;
        if (r.ok) { s.r++; s.co += BIG_CO; s.sc += BIG; s.gt = 1; s.dm = 0; } const ds = Math.max(0, Math.min(998, Math.floor(+z) || 0)); s.lb = packBig({ j: x, ok: r.ok, ds }); return { k, ok: r.ok, q: i, j: x, typed: r.typed, ds };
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
   A cove in a few letters, so the classmate across from you can see it: one letter for the lamp and four for each tower. */
const A64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const LETTERS = 28 * 4 + 1;   // the longest one: 28 towers, and one letter for the lamp
export const writeCove = (s) => (A64[Math.max(0, Math.min(63, s.lt))] + s.tw.filter(Boolean).slice(0, 28).map(([t, x, y, lv]) => { const c = (x / MAP.GRID) * 61 + y / MAP.GRID; return A64[KEYS.indexOf(t) * 5 + lv - 1] + A64[Math.floor(c / 64) % 64] + A64[c % 64] + A64[Math.floor(c / 4096)]; }).join("")).slice(0, LETTERS);
/** -> { lt, tw }. Anything that isn't one reads as an empty cove. */
export function readCove(s) {
    const str = String(s || ""), out = { lt: str ? Math.min(LIGHT, Math.max(0, A64.indexOf(str[0]))) : LIGHT, tw: [] };
    for (let i = 1; i + 4 <= str.length; i += 4) { const [a, b, c, d] = [0, 1, 2, 3].map((j) => A64.indexOf(str[i + j])), t = KEYS[Math.floor(a / 5)], n = d * 4096 + b * 64 + c, x = Math.floor(n / 61) * MAP.GRID, y = (n % 61) * MAP.GRID; if (a < 0 || b < 0 || c < 0 || d < 0 || !t || x > MAP.W || y > MAP.H) return { lt: out.lt, tw: [] }; out.tw.push([t, x, y, (a % 5) + 1]); } return out;
}
/** A Big Question's result as one whole number, for the short row everyone's page gets: which one, what they picked, right or not, and how long it took. */
export const packBig = (b) => (b ? (b.j + 1) * 4000 + (b.what === "s" ? 1000 : b.what === "f" ? 2000 : 0) + (b.ok ? Math.min(998, b.ds) : 999) : 0);
export function readBig(n) { const v = Math.floor(+n) || 0; if (v < 4000) return null; const r = v % 4000, t = r % 1000; return { j: Math.floor(v / 4000) - 1, what: ["", "s", "f"][Math.floor(r / 1000)] || "", ok: t < 999, ds: t < 999 ? t : 0 }; }
/** What gets sent across: a number that suits how far the other side has come. */
export const sentFor = (wv) => { const n = Math.max(8, Math.min(120, 6 * (Math.floor(wv / 2) + 2))); return { v: n, k: n < 20 ? "turtle" : n < 50 ? "shark" : "whale" }; };

/* ---------- the class ---------- */
/** How many waves, all together, light the whole harbor: about eight for every 10 minutes a student plays. A mixed class of made-up students gets there with a minute or so to go. */
export const goalFor = (players, mins) => Math.max(4, Math.round(Math.max(1, players) * Math.max(3, Math.min(30, +mins || 10)) * 0.8));
export const LAMPS = 10;
export const litOf = (total, goal) => Math.max(0, Math.min(LAMPS, Math.floor((LAMPS * total) / Math.max(1, goal) + 1e-9)));

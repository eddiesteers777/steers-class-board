/* ==========================================
   Anchor Board — Wickwood, the rules only (no page, no database). Dec 21 2026.
   A walk-around class game that saves very little. Theme, names, map and rules are Anchor Board's own.

   The lights of Wickwood have gone out. Students answer questions at spark stones to earn sparks, walk into the dark to
   gather glow (one spark each), carry it to the Beacon, and spend what they delivered on upgrades at the Workshop. The
   class's glow lights the valley lamp by lamp; at 100% the sun comes up.

   Few saves: a student's Chromebook plays on its own with this file. It writes down what happened (answers, finds, drop-offs,
   upgrades) and sends the list once, when they drop off glow. The teacher's Remote (js/arenaLive.js) runs the same list
   through this same file, so it checks every answer, spark, find and price itself. Both sides get the same result because
   everything here, luck included, comes from the state and the list.
   Scores only go up (CLAUDE.md): points are all the glow ever delivered; upgrades spend coins, never points.
   Tested by tools/arena/wick.test.mjs.
========================================== */
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import { rnd } from "./arenaCore.js?v=6";

/** The four areas, nearest first. Area n needs Lantern n. v: glow in one find. */
export const AREAS = [
    { k: "cap", n: "Fernhollow", one: "glowcap", many: "glowcaps", v: 1 },
    { k: "gem", n: "Crystal Steps", one: "crystal", many: "crystals", v: 2 },
    { k: "lily", n: "Moonwater", one: "moon lily", many: "moon lilies", v: 4 },
    { k: "star", n: "Starfall Ridge", one: "fallen star", many: "fallen stars", v: 7 },
];
/** The Workshop. at[i]: what level i+1 gives. cost[i]: coins to go from level i+1 to i+2. */
export const UPS = {
    l: { n: "Lantern", at: [1, 2, 3, 4], cost: [10, 40, 140], say: (v) => (v < 2 ? "Lights your way in Fernhollow" : "Opens " + AREAS[v - 1].n) },
    p: { n: "Pack", at: [8, 12, 18, 26], cost: [12, 40, 110], say: (v) => "Carries " + v + " finds" },
    j: { n: "Spark jar", at: [4, 5, 6, 8], cost: [14, 45, 130], say: (v) => v + " sparks for a right answer" },
    b: { n: "Boots", at: [195, 235, 275, 320], cost: [8, 30, 90], say: (v, i) => ["Walking pace", "20% faster", "40% faster", "65% faster"][i] },
};
export const UP_KEYS = ["l", "p", "j", "b"];
export const STREAKS = [[10, 3], [6, 2], [3, 1]];   // right answers in a row: 3 or more add a spark each, 6 or more add two, 10 or more add three
export const bonusOf = (st) => (STREAKS.find((x) => st >= x[0]) || [0, 0])[1];
export const AGAIN_SP = 1, AGAIN_N = 3;         // a question they missed (its answer was shown) pays this the next AGAIN_N times they get it, and doesn't build a streak
export const GOLD = 0.07, GOLD_X = 4;            // one find in 14 or so is golden: worth 4
export const LAMPS = 20;
export const BACK = 3;                           // a missed question comes back after 3 others
export const LOOK_S = 8, COOL_S = 15;            // the wait to read the answer after a miss, and after two misses in a row (js/arenaCore.js COOL_S, the same as the other games)
export const TEXT_MAX = 80;
export const EVENTS_MAX = 400, LIST_MAX = 6000;  // most a single save can hold (database.rules.json has the same length)

const shuffled = (n, o) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** A student at the start. nq: how many questions the set has. */
export function fresh(nq, seed) {
    const s = { nq, r32: seed >>> 0, up: { l: 1, p: 1, j: 1, b: 1 }, sp: 0, held: 0, load: 0, bag: [0, 0, 0, 0], gd: 0, co: 0, sc: 0, st: 0, ms: [], best: 0, r: 0, n: 0, tot: [0, 0, 0, 0], z: 0, dr: 0, en: 0, dk: [] };
    deal(s); return s;
}
const rngOf = (s) => ({ get r() { return s.r32; }, set r(v) { s.r32 = v; } });
/** Every question once more, in a new order. last: the one just answered, never first again (unless it's the only one). */
function deal(s, last) { s.dk = shuffled(s.nq, rngOf(s)); if (s.dk.length > 1 && s.dk[0] === last) s.dk.push(s.dk.shift()); }
/** A missed question goes back in line, always with BACK others in front of it (near the end of the line, others are added). */
function putBack(s, x) {
    if (s.dk.length < BACK) { const have = new Set(s.dk); have.add(x); shuffled(s.nq, rngOf(s)).forEach((q) => { if (s.dk.length < BACK && !have.has(q)) s.dk.push(q); }); }
    s.dk.splice(Math.min(BACK, s.dk.length), 0, x);
}
export const level = (s, k) => Math.max(1, Math.min(4, +(s.up && s.up[k]) || 1));
export const has = (s, k) => UPS[k].at[level(s, k) - 1];
export const priceOf = (s, k) => (level(s, k) < 4 ? UPS[k].cost[level(s, k) - 1] : 0);
export const canBuy = (s, k) => level(s, k) < 4 && s.co >= priceOf(s, k);
export const room = (s) => Math.max(0, has(s, "p") - s.held);
/** The question on the card now (its place in the set). */
export const nowQ = (s) => s.dk[0];

/**
 * One thing that happened, applied to s (changed in place). qs: the set. Returns null when it can't happen (nothing
 * changes), else what came of it:
 *   ["a", q, text]   an answer        { k: "a", ok, q, add }
 *   ["g", area, n]   n finds          { k: "g", n, gain, gold }
 *   ["d"]            the Beacon       { k: "d", n, gain }
 *   ["b", key]       an upgrade       { k: "b", up, lv }
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null;
    const [k, x, y] = ev;
    if (k === "a") {
        const q = Number.isInteger(x) ? qs[x] : null; if (!q || x !== s.dk[0] || (y != null && typeof y === "object")) return null;
        const typed = CK.readText(String(y == null ? "" : y).slice(0, TEXT_MAX), q.ch), ok = V.checkAnswer(q, typed);
        s.en++; s.n++; s.dk.shift(); let add = 0; const again = (s.ms || (s.ms = [])).indexOf(x), shown = s.ms.filter((q) => q === x).length === AGAIN_N;   // shown: they missed it the last time
        if (ok) { s.r++; if (again < 0) s.st++; s.best = Math.max(s.best, s.st); add = again >= 0 ? AGAIN_SP : has(s, "j") + bonusOf(s.st); s.sp += add; if (again >= 0) s.ms.splice(again, 1); }
        else { s.st = 0; for (let i = s.ms.filter((q) => q === x).length; i < AGAIN_N; i++) s.ms.push(x); putBack(s, x); }
        if (!s.dk.length) deal(s, x);
        return { k, ok, q: x, add, typed, again: again >= 0, shown };
    }
    if (k === "g") {
        const n = Number.isInteger(y) ? y : 0, a = Number.isInteger(x) ? AREAS[x] : null; if (!a || !(n > 0) || n > 40 || x + 1 > level(s, "l") || s.sp < n || room(s) < n) return null;
        let gain = 0, gold = 0; const o = rngOf(s);
        for (let i = 0; i < n; i++) { const g = rnd(o) < GOLD; if (g) gold++; gain += a.v * (g ? GOLD_X : 1); }
        s.en++; s.sp -= n; s.held += n; s.load += gain; s.bag[x] += n; s.gd += gold; s.z = x; return { k, n, gain, gold };
    }
    if (k === "d") {
        if (!s.held) return null;
        const n = s.held, gain = s.load; s.en++; s.dr++; s.sc += gain; s.co += gain; s.bag.forEach((v, i) => { s.tot[i] += v; }); s.bag = [0, 0, 0, 0]; s.gd = 0; s.held = 0; s.load = 0; return { k, n, gain };
    }
    if (k === "b") {
        if (!UP_KEYS.includes(x) || !canBuy(s, x)) return null;
        s.en++; s.co -= priceOf(s, x); s.up[x] = level(s, x) + 1; return { k, up: x, lv: s.up[x] };
    }
    return null;
}

/* ---------- the list a save carries ---------- */
/** The saved text: { n, d: events }. from: how many events the Remote already has; n counts every event up to the last one in
    here, so a list sent twice is only counted once. A list too long for one save (the Remote was away a long time) sends its
    oldest part first; the rest follows once that part is in. */
export function pack(from, list) {
    let l = list.slice(0, EVENTS_MAX), d = JSON.stringify(l);
    while (d.length > LIST_MAX && l.length > 1) { l = l.slice(0, Math.max(1, Math.floor(l.length * Math.min(0.95, LIST_MAX / d.length)))); d = JSON.stringify(l); }
    return { n: from + l.length, d };
}
export function unpack(t) {
    if (!t || !(+t.n > 0) || typeof t.d !== "string" || t.d.length > LIST_MAX) return null;
    try { const l = JSON.parse(t.d); return Array.isArray(l) && l.length && l.length <= Math.min(EVENTS_MAX, +t.n) ? { from: +t.n - l.length, list: l } : null; } catch (e) { return null; }
}
/** The Remote: apply what s hasn't had yet. each(result) hears every one. False when the list doesn't fit, or the page started over from an old copy (the student's page starts again from the Remote's copy). */
export function catchUp(s, t, qs, each) {
    const u = unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false;
    for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); }
    return true;
}

/** The most answers a student can have given after this many seconds of play. Far more than anyone reads and types (about one
    every 2 seconds from the first to the last), so only a made-up list goes over it. */
export const answersBy = (secs) => 15 + Math.floor(Math.max(0, secs) / 2);
/** How many answers a save would bring a student to. */
export const answersIn = (s, t) => { const u = unpack(t); return u ? s.n + u.list.slice(Math.max(0, s.en - u.from)).filter((e) => Array.isArray(e) && e[0] === "a").length : 0; };

/* ---------- questions for a student's page ----------
   To check an answer without a save, the page needs the key. It travels scrambled, so it can't be read by looking at the
   page or its traffic; a student who takes this file apart could still work it out (the Remote re-checks points, not honesty). */
const mix = (t, k) => { let r = (k >>> 0) || 1; const b = new TextEncoder().encode(t), out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; out[i] = b[i] ^ ((r >>> 16) & 255); } return out; };
const b64 = (u) => { let s = ""; u.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); };
const un64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
export function hide(q, i, form) { const o = { t: q.q, f: form || "", k: b64(mix(JSON.stringify([q.a, q.al || 0]), 7919 * (i + 11))) }; if (q.c) o.c = q.c; if (q.ch) o.ch = q.ch; return o; }
export function show(p, i) {
    const u = un64(p.k); let r = (7919 * (i + 11)) >>> 0; for (let j = 0; j < u.length; j++) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; u[j] ^= (r >>> 16) & 255; }
    const [a, al] = JSON.parse(new TextDecoder().decode(u)); return { q: p.t, c: p.c || "", ch: p.ch || null, f: p.f, a, ...(al ? { al } : {}) };
}

/* ---------- the class ---------- */
/** How much glow lights the whole valley: about what a mixed class brings in four fifths of the game (tools/arena/wick-sim.mjs). */
export function goalFor(players, mins) { const m = Math.max(3, Math.min(30, +mins || 10)); return Math.max(20, Math.round((Math.max(1, players) * PER_KID(m)) / 10) * 10); }
export const PER_KID = (m) => 1.3 * Math.pow(m, 2.03);
/** A student who comes in late adds only what they can bring in the minutes left. */
export const lateShare = (left) => Math.round(PER_KID(Math.max(0, Math.min(30, left))));
export const litOf = (total, goal) => Math.max(0, Math.min(LAMPS, Math.floor((LAMPS * total) / Math.max(1, goal) + 1e-9)));

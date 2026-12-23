/* ==========================================
   Anchor Board — Crow's Nest, the rules only (no page, no database). Dec 23 2026.
   A climbing game for the whole class: right answers earn jumps, and jumps take a student up the ship (js/mastCourse.js).
   The questions, streaks, missed questions, the list a save carries and the hidden answers are Wickwood's (js/wickCore.js),
   used as they are, so both games stay fair in the same way. This file adds jumps, height, pearls and the bell.

   Few saves: a student's Chromebook plays on its own and writes down what happened. The list goes in one save when they reach
   a new deck. The teacher's Remote (js/arenaLive.js) runs the same list through this file and works every point out again.
   Points only go up: a fall costs time and jumps, never points.
     1 point a foot, the first time this climb · PEARL for a pearl · BELL for ringing the bell, then a new climb starts.
   Tested by tools/arena/mast.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=2";
import { COURSE, DECK, FT } from "./mastCourse.js?v=1";
import { NEED } from "./mastRoute.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=2";

export const JUMPS = 6, START = 8, AGAIN = 2, PEARL = 10, BELL = 100;   // jumps for a right answer; to begin with; for a question they had missed. Points for a pearl and for the bell
export const TOP = COURSE.top * FT, LEVEL_FT = DECK * FT, LEVELS_N = TOP / LEVEL_FT;
export const LEAST = 0.6;   // the Remote takes a height only with this share of the fewest jumps it can be done in (a clever student may beat the count a little)
/** How many jumps the next right answer is worth. */
export const worth = (st) => JUMPS + K.bonusOf(st + 1);

export function fresh(nq, seed) { return Object.assign(K.fresh(nq, seed), { jp: START, hi: 0, lap: 0, z: 0, ju: 0, all: 0, pl: [], np: 0 }); }

/**
 * One thing that happened, applied to s (changed in place). Null when it can't happen, else what came of it:
 *   ["a", q, text]   an answer                                        { k: "a", ok, q, add (jumps) }
 *   ["m", jumps, ft] jumps spent, and the highest they have stood     { k: "m", gain, deck (a new one) }
 *   ["p", i]         a pearl                                          { k: "p" }
 *   ["t"]            the bell at the top; a new climb starts          { k: "t" }
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x, y] = ev;
    if (k === "a") {
        const r = K.apply(s, ev, qs); if (!r) return null;
        if (r.ok) { r.add = r.again ? AGAIN : JUMPS + K.bonusOf(s.st); s.jp += r.add; } s.sp = 0; return r;   // Wickwood's sparks aren't used here
    }
    if (k === "m") {
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x > s.jp || y < 0 || y > TOP) return null;
        const hi = Math.max(s.hi, y), z = Math.floor(hi / LEVEL_FT); if (s.ju + x < Math.floor(NEED[z] * LEAST)) return null;
        const gain = hi - s.hi, deck = z > s.z ? z : 0; s.en++; s.jp -= x; s.ju += x; s.hi = hi; s.z = z; s.sc += gain; s.all += gain; return { k, gain, deck };
    }
    if (k === "p") {
        const g = Number.isInteger(x) ? COURSE.pearls[x] : null; if (!g || s.pl.includes(x) || g.z > s.z) return null;
        s.en++; s.pl.push(x); s.np++; s.sc += PEARL; return { k, gain: 0 };
    }
    if (k === "t") {
        if (s.hi !== TOP) return null;
        s.en++; s.sc += BELL; s.lap++; s.hi = 0; s.z = 0; s.ju = 0; s.pl = []; return { k, gain: 0, lap: s.lap };
    }
    return null;
}
/** The Remote: apply what s hasn't had yet (the same as Wickwood's, with this game's rules). */
export function catchUp(s, t, qs, each) {
    const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false;
    for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); }
    return true;
}

/* ---------- the class, climbing together ----------
   Every foot anyone climbs adds up. Heights: nps.gov (Gateway Arch page: the arch, the statue, the monument, the tower),
   and the ones js/depthPlaces.js already has sources for (Burj Khalifa, the Grand Canyon, Everest). */
export const MARKS = [["the Statue of Liberty", 305], ["the Washington Monument", 555], ["the Gateway Arch", 630], ["the Burj Khalifa", 2717], ["the Grand Canyon, bottom to rim", 6000], ["Denali", 20310], ["Mount Everest", 29032]];
/** How many of them the class has out-climbed. */
export const litOf = (total) => MARKS.filter((m) => total >= m[1]).length;
export const nextMark = (total) => MARKS.find((m) => total < m[1]) || null;
/** The deck a height is on, in words. */
export const placeName = (ft, lap) => (ft >= TOP ? "the Crow's Nest" : COURSE.levels[Math.floor(ft / LEVEL_FT)].n) + (lap ? ", climb " + (lap + 1) : "");

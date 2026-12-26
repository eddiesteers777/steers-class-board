/* ==========================================
   Anchor Board — Harbor Hoops, what is kept and counted (no page, no 3D). Dec 26 2026.
   The questions, streaks, missed questions that come back, and the list a save carries are Wickwood's (js/wickCore.js), used as they are, so it is fair in the same way as the other games.
   This adds: baskets, games won, the best contest. Points only go up. The Arcade gives XP for right answers, never for baskets: this file's points only say how good a game was.
     ["b", n] a basket of mine worth 1 to 3      ["w", mode, rival] a game won      ["c", n] a three point contest finished with n
   Tested by tools/arena/hoops.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=6";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=6";

/** The computer's players, from friendly to very good. A win moves you on. Looks: seeds for js/buddy.js. */
export const RIVALS = [
    { nm: "Pebble", skill: 0.22, say: "Just learning. Go easy." }, { nm: "Breaker", skill: 0.38, say: "Likes to drive." }, { nm: "Gale", skill: 0.52, say: "Quick hands. Protect the ball." },
    { nm: "Riptide", skill: 0.66, say: "Shoots from anywhere." }, { nm: "Beacon", skill: 0.8, say: "Reads every move." }, { nm: "The Admiral", skill: 0.94, say: "Nobody has kept up yet." },
];
export const MATES = ["Skipper", "Juniper", "Mako", "Coral", "Dune"];
export const fresh = (nq, seed) => Object.assign(K.fresh(nq, seed), { pts: 0, wins: 0, lv: 0, best: 0, bk: 0 });
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x, y] = ev;
    if (k === "a") { const r = K.apply(s, ev, qs); if (r) s.sp = 0; return r; }   // Wickwood's sparks aren't used here
    if (k === "b") { if (![1, 2, 3].includes(x)) return null; s.en++; s.sc += x; s.pts += x; s.bk++; return { k, gain: x }; }
    if (k === "w") { if (!["one", "two", "full"].includes(x) || !Number.isInteger(y) || y < 0 || y >= RIVALS.length) return null; s.en++; s.wins++; s.sc += 5; if (y >= s.lv) s.lv = Math.min(RIVALS.length - 1, y + 1); return { k }; }
    if (k === "c") { if (!Number.isInteger(x) || x < 0 || x > 50) return null; s.en++; s.best = Math.max(s.best, x); return { k }; }
    return null;
}
export function catchUp(s, t, qs, each) { const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false; for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); } return true; }

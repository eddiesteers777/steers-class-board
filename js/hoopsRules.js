/* ==========================================
   Anchor Board — Harbor Hoops, what is kept and counted (no page, no 3D). Dec 26 2026.
   The questions, streaks, missed questions that come back, and the list a save carries are Wickwood's (js/wickCore.js), used as they are, so it is fair in the same way as the other games.
   This adds: baskets, games won, the best contest. Points only go up. The Arcade gives XP for right answers, never for baskets: this file's points only say how good a game was.
     ["m", 1 or 0] an answer to a question made from my own numbers (js/statMath.js)      ["b", n] a basket of mine worth 1 to 3      ["w", mode, rival] a game won      ["c", n] a three point contest finished with n
   Tested by tools/arena/hoops.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=7";
import { count } from "./statMath.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=7";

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
    if (k === "m") return count(s, ev);
    if (k === "b") { if (![1, 2, 3].includes(x)) return null; s.en++; s.sc += x; s.pts += x; s.bk++; return { k, gain: x }; }
    if (k === "w") { if (!["one", "two", "full"].includes(x) || !Number.isInteger(y) || y < 0 || y >= RIVALS.length) return null; s.en++; s.wins++; s.sc += 5; if (y >= s.lv) s.lv = Math.min(RIVALS.length - 1, y + 1); return { k }; }
    if (k === "c") { if (!Number.isInteger(x) || x < 0 || x > 50) return null; s.en++; s.best = Math.max(s.best, x); return { k }; }
    return null;
}
export function catchUp(s, t, qs, each) { const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false; for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); } return true; }

/* ---------- what has really happened, for the math made from it (js/statMath.js) ---------- */
/** When the game stops for one: the middle of a game to 11, twice in a game to 15, and before the third and the last rack. i: how many they have had this game, rack: which rack is next (0 to 4). */
export const timeOut = (way, score, i, rack) => (way === "racks" ? rack === 2 || rack === 4 : i < (way === "one" ? 1 : 2) && Math.max(score[0], score[1]) >= (i ? 10 : 5));
/** g: a game (js/hoopsCore.js). left: racks still to come. The student is the first player; a shot that was blocked counts as a shot, as in any box score. */
export function numbers(g, way, left = 0) {
    const p = g.players[0], n = p.took, k = p.made, them = g.players.filter((q) => q.team === 1), us = g.players.filter((q) => q.team === 0), sum = (l, w) => l.reduce((t, q) => t + q[w], 0), alone = way === "one", riv = them[0] ? them[0].nm : "", rows = (a, x, y) => [a, x, y - x];
    const shots = { n, k, fact: "You took " + n + " shots and made " + k + ".", pct: "What percent of your shots did you make?", miss: "What percent of your shots did you miss?", ratio: "What is the ratio of shots you made to shots you missed?", scale: (t) => "At that rate, how many would you make out of " + t + " shots?", more: (c) => "How many shots in a row do you have to make now to get to exactly " + c + "?", chance: "Going by that, what is the probability that you make your next shot?", cry: "You're making " };
    if (way === "racks") return { tiles: [["Shots", n], ["Made", k]], shares: [shots], line: { have: k, each: k >= 6 ? 4 : 3, xs: [2, 3], most: left, fact: "You have made " + k + " shots. Say you make " + (k >= 6 ? 4 : 3) + " on every rack from here.", eq: "Which equation gives the shots you have made, y, after x more racks?", rule: (e) => "Then " + e + " gives the shots you have made, y, after x more racks.", x: (x) => "What is y after " + x + " more racks?" } };
    const have = alone ? p.pts : g.score[0], other = g.score[1], who = alone ? "You have " : "Your team has ", each = n % 2 ? 3 : 2, need = (w) => Math.ceil((g.to - have) / w), three = p.took3;
    return {
        tiles: [["Shots", n], ["Made", k], ["Points", p.pts], ["Score", g.score[0] + " to " + other]],
        shares: [shots, { n: three, k: p.made3, tiles: [["Threes", three], ["Threes made", p.made3], ["Points", p.pts]], fact: "You took " + three + " threes and made " + p.made3 + ".", pct: "What percent of your threes did you make?", miss: "What percent of your threes did you miss?", ratio: "What is the ratio of threes you made to threes you missed?", scale: (t) => "At that rate, how many would you make out of " + t + " threes?", more: (c) => "How many threes in a row do you have to make now to get to exactly " + c + "?", chance: "Going by that, what is the probability that you make your next three?" },
            { n: have + other >= 5 ? have + other : 0, k: have, two: true, fact: who + have + " points and " + (alone ? riv + " has " : "the other team has ") + other + ".", pct: "What percent of all the points in this game are " + (alone ? "yours?" : "your team's?"), ratio: "What is the ratio of " + (alone ? "your points to " + riv + "'s points?" : "your team's points to theirs?") }],
        rates: [{ a: p.pts, b: n, fact: "You took " + n + " shots and scored " + p.pts + " points.", per: "How many points is that per shot?", one: "points per shot", eq: "At that rate, which equation gives your points y from x shots?", at: [10, 12, 15, 20].map((t) => [t, "At that rate, how many points would you score with " + t + " shots?"]) }],
        goal: { have, to: g.to, each, fact: who + have + " points and the game goes to " + g.to + ".", ask: "If every basket from here is worth " + each + " points, what is the fewest baskets " + (alone ? "you need" : "your team needs") + " to win?", part: "You can't make part of a basket. How many whole ones does it take?" },
        line: { have, each, xs: [2, 3, 4], most: need(each), fact: who + have + " points. Say every basket " + (alone ? "you make" : "your team makes") + " from here is worth " + each + ".", eq: "Which equation gives the points y after x more baskets?", rule: (e) => "Then " + e + " gives the points y after x more baskets.", x: (x) => "What is y after " + x + " more baskets?" },
        tables: [{ cols: ["Made", "Missed"], rows: [rows(alone ? "You" : "Your team", sum(us, "made"), sum(us, "took")), rows(alone ? riv : "Their team", sum(them, "made"), sum(them, "took"))], fact: "The table shows every shot in this game.", ask: ["What percent of " + (alone ? "your" : "your team's") + " shots went in?", "What percent of " + (alone ? riv + "'s" : "their team's") + " shots went in?"] },
            { cols: ["Made", "Missed"], rows: [rows("Twos", k - p.made3, n - three), rows("Threes", p.made3, three)], fact: "The table shows every shot you took.", ask: ["What percent of your twos went in?", "What percent of your threes went in?"] }],
    };
}

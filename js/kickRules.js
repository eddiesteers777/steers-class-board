/* ==========================================
   Anchor Board — Harbor Kickoff, what is kept and counted (no page, no 3D). Dec 26 2026. The twin of js/hoopsRules.js.
   The questions, streaks, missed questions that come back, and the list a save carries are Wickwood's (js/wickCore.js), used as they are, so it is fair in the same way as the other games.
   This adds: points from the match, matches won, the best shootout, the rival clubs, and the student's own team. Points only go up. The Arcade gives XP for right answers, never for goals:
   this file's points only say how good a game was.
     ["b", n] n points of mine (1 to 5 at once: see PTS)      ["w", way, rival] a match won      ["c", n] a penalty shootout finished with n goals
   Exports: RIVALS, CLUB, MATES, EXTRA, PTS, CAP, WAYS, clash, fresh, apply, catchUp, purse, side, teamsFor, kitsFor (and Wickwood's hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S).
   Tested by tools/arena/kick.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=6";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=6";

/** The other clubs, from friendly to very good. A win moves you on. home, away: their shirt colors (away when home is too close to yours). names: the keeper is last. All made up. */
export const RIVALS = [
    { nm: "Cove Rovers", short: "Rovers", skill: 0.22, say: "A new team. A good place to start.", home: "#1F9E8F", away: "#F4F1E8", names: ["Pip", "Wren", "Moss", "Teal", "Bramble"] },
    { nm: "Driftwood", short: "Driftwood", skill: 0.38, say: "They like to run with the ball.", home: "#8A5A36", away: "#E9D3A6", names: ["Rowan", "Sorrel", "Birch", "Tansy", "Alder"] },
    { nm: "Lantern Bay", short: "Lantern", skill: 0.52, say: "Quick passes. Stay close.", home: "#E8890C", away: "#2B2F38", names: ["Ember", "Sol", "Flint", "Lux", "Ash"] },
    { nm: "Breakwater", short: "Breakwater", skill: 0.66, say: "Hard to get past at the back.", home: "#2456C4", away: "#DDE7F5", names: ["Cliff", "Slate", "Brook", "Heath", "Stone"] },
    { nm: "Stormline", short: "Stormline", skill: 0.8, say: "They shoot from a long way out.", home: "#5B3FA8", away: "#C9F04B", names: ["Gale", "Rain", "Misty", "Sky", "Thorne"] },
    { nm: "Full Tide", short: "Full Tide", skill: 0.94, say: "Champions. Nobody has kept up yet.", home: "#101820", away: "#35C3E8", names: ["Neptune", "Kai", "Ripple", "Delta", "Harbor"] },
];
/** The student's own club and the first names of their team mates, the keeper last. */
export const CLUB = { nm: "Harbor United", short: "Harbor", home: "#C8293F", away: "#F2B33D" };
export const MATES = ["Skipper", "Juniper", "Mako", "Coral", "Dune", "Reef", "Marina", "Finn", "Pearl", "Sandy"];
/** A rival has five names; eleven a side needs six more, shared by all of them. */
export const EXTRA = ["Bay", "Cedar", "Ocean", "Reed", "Sage", "Vale"];
/** How many points each good thing is worth, and the most that can be earned between one right answer and the next: the server allows 12 a right answer and 12 to start with (functions-hub/core.js SOLO kick). */
export const PTS = { goal: 5, shot: 1, win: 1, save: 1 }, CAP = 12, WAYS = ["five", "match", "pens"];
/** The points still on offer. A right answer fills it again; a miss leaves what was left, so misses never open a new 12. Kept with the game (o is a plain object). */
export function purse(o) {
    if (!Number.isInteger(o.left) || o.left < 0 || o.left > CAP) o.left = CAP;
    return { left: () => o.left, right() { o.left = CAP; }, take(n) { const g = Math.max(0, Math.min(o.left, Math.floor(+n) || 0)); o.left -= g; return g; } };
}
export const fresh = (nq, seed) => Object.assign(K.fresh(nq, seed), { pts: 0, wins: 0, lv: 0, best: 0, bk: 0 });
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x, y] = ev;
    if (k === "a") { const r = K.apply(s, ev, qs); if (r) s.sp = 0; return r; }   // Wickwood's sparks aren't used here
    if (k === "b") { if (!Number.isInteger(x) || x < 1 || x > 5) return null; s.en++; s.sc += x; s.pts += x; s.bk++; return { k, gain: x }; }
    if (k === "w") { if (!WAYS.includes(x) || !Number.isInteger(y) || y < 0 || y >= RIVALS.length) return null; s.en++; s.wins++; s.sc += 5; if (y >= s.lv) s.lv = Math.min(RIVALS.length - 1, y + 1); return { k }; }
    if (k === "c") { if (!Number.isInteger(x) || x < 0 || x > 50) return null; s.en++; s.best = Math.max(s.best, x); return { k }; }
    return null;
}
export function catchUp(s, t, qs, each) { const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false; for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); } return true; }

/* ---------- who is on the pitch ---------- */
/** How many a side for each way to play, keeper and all. walk: the student and three mates against one keeper. */
export const side = (way) => (way === "match" ? 11 : way === "five" ? 5 : way === "pens" ? 2 : 4);
const SHIRTS = [9, 10, 7, 8, 11, 6, 4, 5, 3, 2, 1];
/** The two lists js/kickCore.js makeGame takes: a striker first (ours is the student), the keeper last. you: { nm, lk }. look(name, team) -> a character. */
export function teamsFor(way, rival, you, look) {
    const R = RIVALS[rival] || RIVALS[0], n = side(way), mine = 0.6;
    const man = (nm, i, n_, team, skill) => ({ nm, no: i === n_ - 1 ? 1 : SHIRTS[i], lk: team === 0 && i === 0 ? you.lk : look(nm, team), skill });
    const ours = [you.nm, ...MATES.slice(0, Math.max(0, n - 2)), MATES[MATES.length - 1]].slice(0, n);
    const five = R.names, theirs = [five[0], ...five.slice(1, 4), ...EXTRA].slice(0, Math.max(1, n - 1)).concat(five[4]);
    if (way === "walk") return [ours.map((nm, i) => man(nm, i, ours.length, 0, mine)), [man(five[4], 0, 1, 1, R.skill)]];
    return [ours.map((nm, i) => man(nm, i, ours.length, 0, mine)), theirs.map((nm, i) => man(nm, i, theirs.length, 1, i === theirs.length - 1 ? Math.min(0.95, R.skill + 0.05) : i ? Math.max(0.2, R.skill - 0.08) : R.skill))];
}
/** Are two shirt colors too alike to tell apart on the pitch? */
export const clash = (a, b) => { const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) < 120; };
export const kitsFor = (rival) => { const R = RIVALS[rival] || RIVALS[0]; return [CLUB.home, clash(CLUB.home, R.home) ? R.away : R.home]; };

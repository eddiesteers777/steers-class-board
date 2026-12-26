/* ==========================================
   Anchor Board — Harbor Kickoff, what is kept and counted (no page, no 3D). Dec 26 2026. The twin of js/hoopsRules.js.
   The questions, streaks, missed questions that come back, and the list a save carries are Wickwood's (js/wickCore.js), used as they are, so it is fair in the same way as the other games.
   This adds: points from the match, matches won, the best shootout, the rival clubs, and the student's own team. Points only go up. The Arcade gives XP for right answers, never for goals:
   this file's points only say how good a game was.
     ["m", 1 or 0] an answer to a question made from my own numbers (js/statMath.js)
     ["b", n] n points of mine (1 to 5 at once: see PTS)      ["w", way, rival] a match won      ["c", n] a penalty shootout finished with n goals
   Exports: RIVALS, CLUB, MATES, EXTRA, PTS, CAP, WAYS, clash, fresh, apply, catchUp, purse, side, teamsFor, kitsFor (and Wickwood's hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S).
   Tested by tools/arena/kick.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=6";
import { count } from "./statMath.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=6";

/** The other clubs, from friendly to very good. A win moves you on. home, away: their shirt colors (away when home is too close to yours). names: the keeper is last. All made up. */
export const RIVALS = [
    { nm: "Cove Rovers", short: "Rovers", skill: 0.22, say: "A new team. A good place to start.", home: "#F4F1E8", away: "#1F9E8F", names: ["Pip", "Wren", "Moss", "Teal", "Bramble"] },
    { nm: "Driftwood", short: "Driftwood", skill: 0.38, say: "They like to run with the ball.", home: "#A81E3C", away: "#8A5A36", names: ["Rowan", "Sorrel", "Birch", "Tansy", "Alder"] },
    { nm: "Lantern Bay", short: "Lantern", skill: 0.52, say: "Quick passes. Stay close.", home: "#E8890C", away: "#2B2F38", names: ["Ember", "Sol", "Flint", "Lux", "Ash"] },
    { nm: "Breakwater", short: "Breakwater", skill: 0.66, say: "Hard to get past at the back.", home: "#2456C4", away: "#DDE7F5", names: ["Cliff", "Slate", "Brook", "Heath", "Stone"] },
    { nm: "Stormline", short: "Stormline", skill: 0.8, say: "They shoot from a long way out.", home: "#5B3FA8", away: "#C9F04B", names: ["Gale", "Rain", "Misty", "Sky", "Thorne"] },
    { nm: "Full Tide", short: "Full Tide", skill: 0.94, say: "Champions. Nobody has kept up yet.", home: "#101820", away: "#35C3E8", names: ["Neptune", "Kai", "Ripple", "Delta", "Harbor"] },
];
/** The student's own club and the first names of their team mates, the keeper last. */
export const CLUB = { nm: "Harbor United", short: "Harbor", home: "#F2B33D", away: "#C8293F" };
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
    if (k === "m") return count(s, ev);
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

/* ---------- what has really happened, for the math made from it (js/statMath.js) ---------- */
/** When a match stops for one: at half time, and once more late in the second half. A race has no half time: after 80 seconds of play, and every 100 from there. In a shootout, once, after three kicks each. g: a match (js/kickCore.js), i: how many they have had in it, at: g.t at the last one. */
export const statTime = (g, way, i, at, race) => (way === "pens" ? !i && g.pens.shots[0].length >= 3 && g.pens.shots[1].length >= 3 : race ? g.t - at >= (i ? 100 : 80) : g.why === "half" ? !i : i < 2 && g.clock.half === 2 && (i ? g.clock.min >= 70 && g.t - at >= 45 : g.clock.min >= 55));
/** The student plays every one of their team in turn, so the numbers are the team's. riv: the other club's name. */
export function numbers(g, way, riv) {
    const share = (n, k, f) => Object.assign({ n, k }, f), row = (who, k, n) => [who, k, n - k];
    if (way === "pens") {
        const [a, b] = g.pens.shots, n = a.length, k = a.filter(Boolean).length, m = b.length, j = b.filter(Boolean).length;
        return { tiles: [["Your kicks", n], ["Scored", k]], shares: [share(n, k, { fact: "You took " + n + " penalty kicks and scored " + k + ".", pct: "What percent of your kicks did you score?", miss: "What percent of your kicks did you not score?", ratio: "What is the ratio of kicks you scored to kicks you did not?", scale: (t) => "At that rate, how many would you score out of " + t + " kicks?", more: (c) => "How many kicks in a row do you have to score now to get to exactly " + c + "?", chance: "Going by that, what is the probability that you score your next kick?", cry: "You're scoring " })],
            tables: [{ cols: ["Scored", "Not scored"], rows: [row("You", k, n), row(riv, j, m)], fact: "The table shows every kick so far.", ask: ["What percent of your kicks went in?", "What percent of " + riv + "'s kicks went in?"] }] };
    }
    const s = g.stat, min = g.clock.min >= 30 ? Math.round(g.clock.min) : 0, [n, them] = s.pass, [k, tk] = s.ok, sh = s.shots, on = s.on, [us, their] = g.score, each = k % 2 ? 2 : 3, half = min === 45;
    return {
        tiles: [["Passes", n], ["Complete", k], ["Shots", sh[0]], ["On goal", on[0]], ...(min ? [["Minutes", min]] : [])],
        shares: [share(n, k, { fact: "Your team tried " + n + " passes and completed " + k + ".", pct: "What percent of your team's passes were completed?", miss: "What percent of your team's passes were not completed?", ratio: "What is the ratio of completed passes to passes that were not completed?", scale: (t) => "At that rate, how many would your team complete out of " + t + " passes?", more: (c) => "How many passes in a row does your team have to complete now to get to exactly " + c + "?", chance: "Going by that, what is the probability that your team completes its next pass?", cry: "Your team is completing " }),
            share(sh[0], on[0], { fact: "Your team took " + sh[0] + " shots and " + on[0] + (on[0] === 1 ? " was" : " were") + " on goal.", pct: "What percent of your team's shots were on goal?", miss: "What percent of your team's shots were not on goal?", ratio: "What is the ratio of shots on goal to shots that were not on goal?", scale: (t) => "At that rate, how many would be on goal out of " + t + " shots?", more: (c) => "How many shots in a row does your team have to put on goal now to get to exactly " + c + "?", chance: "Going by that, what is the probability that your team's next shot is on goal?" }),
            share(us + their >= 4 ? us + their : 0, us, { two: true, tiles: [["Your goals", us], ["Their goals", their], ["Shots", sh[0]], ["On goal", on[0]]], fact: "Your team has " + us + (us === 1 ? " goal" : " goals") + " and the other team has " + their + ".", pct: "What percent of all the goals in this match are your team's?", ratio: "What is the ratio of your team's goals to theirs?" })],
        rates: min ? [{ a: k, b: min, fact: "Your team completed " + k + " passes in " + (half ? "the first " : "") + min + " minutes.", per: "How many completed passes is that per minute?", one: "passes a minute", eq: "At that rate, which equation gives the completed passes y in x minutes?", at: [15, 30, 60, 90].map((t) => [t, "At that rate, how many would your team complete in " + t + " minutes?"]) }] : [],
        line: { have: k, each, xs: [3, 4, 5, 6, 8, 10], most: min ? 90 - min : 10, fact: "Your team has completed " + k + " passes. Say it completes " + each + " more every minute from here.", eq: "Which equation gives the completed passes y after x more minutes?", rule: (e) => "Then " + e + " gives the completed passes y after x more minutes.", x: (x) => "What is y after " + x + " more minutes?" },
        tables: [{ cols: ["Completed", "Not completed"], rows: [row("Your team", k, n), row(riv, tk, them)], fact: "The table shows every pass in this match.", ask: ["What percent of your team's passes were completed?", "What percent of " + riv + "'s passes were completed?"] },
            { cols: ["On goal", "Not on goal"], rows: [row("Your team", on[0], sh[0]), row(riv, on[1], sh[1])], fact: "The table shows every shot in this match.", ask: ["What percent of your team's shots were on goal?", "What percent of " + riv + "'s shots were on goal?"] }],
    };
}

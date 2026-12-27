/* ==========================================
   Anchor Board — Harbor Gridiron, what is kept and counted (no page, no 3D). Dec 27 2026. The twin of js/kickRules.js.
   The questions, streaks, missed questions that come back, and the list a save carries are Wickwood's (js/wickCore.js), used as they are, so it is fair in the same way as the other games.
   This adds: points from the game, games won, the longest play, the rival teams, the student's own team, and what Coach would call. Points only go up. The Arcade gives XP for right answers, never for touchdowns:
   this file's points only say how good a game was.
     ["m", 1 or 0] an answer to a question made from my own numbers (js/statMath.js, and sumQ here)
     ["b", n] n points of mine (1 to 5 at once: see PTS)      ["w", way, rival] a game won      ["c", n] a game finished, its longest play n yards
   Exports: RIVALS, CLUB, MATES, EXTRA, PTS, CAP, WAYS, NOS, clash, fresh, apply, catchUp, purse, teamsFor, kitsFor, coach, defCoach, wide, statTime, numbers, sumPlan, sumQ, OWNQ (and Wickwood's hide, show, nowQ, pack, unpack,
   answersBy, answersIn, bonusOf, LOOK_S, COOL_S).
   Tested by tools/arena/snap.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=6";
import { count, right, nudge, board, OWN, CHIP } from "./statMath.js?v=1";
import { playOf } from "./snapBook.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=6";

/** The other teams, from friendly to very good. A win moves you on. home, away: their jersey colors (away when home is too close to yours). style: who on the team is better than the rest (STYLE). All made up. */
export const RIVALS = [
    { nm: "Pebble Cove", short: "Pebble", skill: 0.2, style: "even", say: "A new team. A good place to start.", home: "#0EA5B7", away: "#F4F1E8", names: ["Pip", "Wren", "Moss", "Teal", "Bramble"] },
    { nm: "Driftwood", short: "Driftwood", skill: 0.36, style: "ground", say: "They like to run the ball. Stop the Run helps.", home: "#8A4B2A", away: "#E9DCC3", names: ["Rowan", "Sorrel", "Birch", "Tansy", "Alder"] },
    { nm: "Lantern Bay", short: "Lantern", skill: 0.5, style: "air", say: "They throw a lot. Keep somebody deep.", home: "#6A3FB0", away: "#F0E9FF", names: ["Ember", "Sol", "Flint", "Lux", "Ash"] },
    { nm: "Breakwater", short: "Breakwater", skill: 0.64, style: "front", say: "Big up front. Throw it quick.", home: "#2456C4", away: "#DDE7F5", names: ["Cliff", "Slate", "Brook", "Heath", "Stone"] },
    { nm: "Stormline", short: "Stormline", skill: 0.78, style: "hawks", say: "They steal passes. Throw to the green numbers.", home: "#A81E3C", away: "#F6E3E6", names: ["Gale", "Rain", "Misty", "Sky", "Thorne"] },
    { nm: "Riptide", short: "Riptide", skill: 0.92, style: "all", say: "Champions. Nobody has kept up yet.", home: "#101820", away: "#35C3E8", names: ["Neptune", "Kai", "Ripple", "Delta", "Harbor"] },
];
/** Which places in the list (js/snapBook.js OFF and DEF) are better than the rest of the team. */
const STYLE = { even: [], ground: [1, 6, 7, 8, 9, 10], air: [0, 2, 3, 4, 5], front: [6, 7, 8, 9, 10], hawks: [0, 2, 3, 4, 8], all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
/** The student's own team and the first names of their team mates. */
export const CLUB = { nm: "Harbor", short: "Harbor", home: "#F2B33D", away: "#C8293F" };
export const MATES = ["Juniper", "Mako", "Coral", "Skipper", "Dune", "Reef", "Marina", "Finn", "Pearl", "Sandy"];
/** A rival has five names; eleven a side needs six more, shared by all of them. */
export const EXTRA = ["Bay", "Cedar", "Ocean", "Reed", "Sage", "Vale"];
/** The numbers on the jerseys, in the order of the list. */
export const NOS = [7, 22, 81, 88, 11, 85, 72, 64, 55, 66, 78];
/** How many points each good thing is worth, and the most that can be earned between one right answer and the next: the server allows 12 a right answer and 12 to start with (functions-hub/core.js SOLO snap). */
export const PTS = { td: 5, fg: 3, take: 2, sack: 1, first: 1 }, CAP = 12, WAYS = ["game", "drill", "ot"];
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
    if (k === "c") { if (!Number.isInteger(x) || x < 0 || x > 110) return null; s.en++; s.best = Math.max(s.best, x); return { k }; }
    return null;
}
export function catchUp(s, t, qs, each) { const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false; for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); } return true; }

/* ---------- who is on the field ---------- */
/** The two lists js/snapCore.js makeGame takes, eleven each: ours starts with the student. you: { nm, lk }. look(name, team) -> a character. In practice the other side is slow. */
export function teamsFor(way, rival, you, look) {
    const R = RIVALS[rival] || RIVALS[0], base = way === "walk" ? 0.12 : R.skill, good = STYLE[R.style] || [], own = you.nm, mates = [...MATES, ...EXTRA].filter((n) => n !== own);   // a student called Finn doesn't play beside another Finn
    const ours = [own, ...mates].slice(0, 11), theirs = [...R.names, ...EXTRA].slice(0, 11), clamp = (v) => Math.max(0.05, Math.min(0.97, +v.toFixed(3)));
    return [ours.map((nm, i) => ({ nm, no: NOS[i], lk: i ? look(nm, 0) : you.lk, skill: 0.6 })), theirs.map((nm, i) => ({ nm, no: NOS[(i * 3 + 2) % 11], lk: look(nm, 1), skill: clamp(base + (R.style === "even" || way === "walk" ? 0 : good.includes(i) ? 0.07 : -0.06)) }))];
}
/** Are two jersey colors too alike to tell apart on the field? */
export const clash = (a, b) => { const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) < 120; };
export const kitsFor = (rival) => { const R = RIVALS[rival] || RIVALS[0]; return [CLUB.home, clash(CLUB.home, R.home) ? R.away : R.home]; };

/* ---------- what Coach would call: always sensible, and not the same one twice running ---------- */
/** Which side of the field has more room: flip a play (written strong side right) when the ball is right of the middle. z: the ball's, in units (55 a yard). */
export const wide = (z) => (+z || 0) > 110;
/** The offense's cards, best first, kicks among them when they are the sensible thing. g: the game (js/snapCore.js), used: the plays called lately, newest last. -> ids */
export function coach(g, used = []) {
    const d = g.drive || {}, kicks = g.kicks || [], can = (k) => kicks.includes(k), late = !!g.clock && g.clock.q >= 4 && g.clock.left < 45, need = g.score ? g.score[1] - g.score[0] : 0, lately = used.slice(-3), left = g.clock ? g.clock.left : Infinity;
    /* the ones just called go behind the rest of the good ones, and the first three aren't all of one kind */
    const all = (g.menu || []).filter((id) => playOf(id) && playOf(id).kind !== "special"), top = all.slice(0, 6), rest = all.slice(6), l = [...top.filter((id) => !lately.includes(id)), ...top.filter((id) => lately.includes(id)), ...rest];
    const kind = (id) => playOf(id).kind; if (l.length > 3 && kind(l[0]) === kind(l[1]) && kind(l[1]) === kind(l[2])) { const i = l.findIndex((id, j) => j > 2 && j < 9 && kind(id) !== kind(l[0])); if (i > 0) l.splice(2, 0, l.splice(i, 1)[0]); }
    if (can("xp")) { const two = late && need === 2; return two ? [...l.slice(0, 2), "xp", ...l.slice(2)] : ["xp", ...l]; }
    const threeHelps = g.mode !== "drill" && !(late && need > 3) && !(g.mode === "ot" && g.ot && g.ot.turn === 1 && need > 3), lastPlay = can("fg") && left < 7 && !!g.clock && (g.clock.q === 2 || g.clock.q === 4) && threeHelps && (g.clock.q === 2 || need >= 0); if (lastPlay) return ["fg", ...l];
    if (d.down !== 4) return l; const must = g.mode === "drill" || g.mode === "ot" || (late && need > 0), short = d.togo <= 1 && d.yard >= 55;
    if (can("fg") && threeHelps && !(short && d.yard > 95)) return ["fg", ...l]; if (must || short) return [...l.slice(0, 2), ...(can("fg") && threeHelps ? ["fg"] : can("punt") && !must ? ["punt"] : []), ...l.slice(2)]; if (can("punt")) return ["punt", ...l]; return can("fg") ? [...l.slice(0, 2), "fg", ...l.slice(2)] : l;
}
/** The defense's cards, best first: the game's own list, with the one just called moved back a place so it isn't every play. */
export function defCoach(g, used = []) { const l = (g.menu || []).slice(), last = used.slice(-2); if (l.length > 2 && last.length === 2 && last[0] === l[0] && last[1] === l[0]) l.splice(1, 0, l.shift()); return l; }

/* ---------- what has really happened, for the math made from it (js/statMath.js) ---------- */
/** When the game stops for one: at half time, and once more late. A race has no half time: after 80 seconds of play, and every 100 from there. The drill and overtime: once, after eight plays. g: a game, i: how many they have had in it, at: g.t at the last one. */
export const statTime = (g, way, i, at, race) => (race ? g.t - at >= (i ? 100 : 80) : way !== "game" ? !i && (g.log || []).length >= 8 : g.why === "half" ? !i : i < 2 && g.clock.q === 4 && (!i || g.t - at >= 45));
/** The student leads every play of their team, so the numbers are the team's. riv: the other team's name. drives: how many times they have had the ball. */
export function numbers(g, way, riv, drives = 0) {
    const share = (n, k, f) => Object.assign({ n, k }, f), row = (who, k, n) => [who, k, n - k], s = g.stat, two = (l) => (Array.isArray(l) ? l : [0, 0]), [n, them] = two(s.att), [k, tk] = two(s.cmp), [runs] = two(s.runs), [ry] = two(s.runY), [py] = two(s.passY), [third] = two(s.third), [ok3] = two(s.thirdOk), [firsts] = two(s.firsts), log = g.log || [], plays = log.length, gain = log.reduce((a, b) => a + b, 0), up = log.filter((y) => y > 0).length, yd = (v) => v + (v === 1 ? " yard" : " yards");
    return {
        tiles: [["Passes", n], ["Caught", k], ["Pass yards", py], ["Runs", runs], ["Run yards", ry]],
        shares: [share(n, k, { fact: "Your team threw " + n + " passes and " + k + (k === 1 ? " was" : " were") + " caught.", pct: "What percent of your team's passes were caught?", miss: "What percent of your team's passes were not caught?", ratio: "What is the ratio of passes caught to passes not caught?", scale: (t) => "At that rate, how many would be caught out of " + t + " passes?", more: (c) => "How many passes in a row does your team have to complete now to get to exactly " + c + "?", chance: "Going by that, what is the probability that your team's next pass is caught?", cry: "Your team is completing " }),
            share(third, ok3, { tiles: [["Third downs", third], ["Made it", ok3]], fact: "Your team had " + third + " third downs and made a first down on " + ok3 + ".", pct: "What percent of your team's third downs did you make?", miss: "What percent of your team's third downs did you not make?", ratio: "What is the ratio of third downs you made to third downs you did not?", scale: (t) => "At that rate, how many would you make out of " + t + " third downs?", chance: "Going by that, what is the probability that you make the next third down?" }),
            share(plays, up, { tiles: [["Plays", plays], ["Gained yards", up]], fact: "Your team ran " + plays + " plays, and " + up + (up === 1 ? " play" : " plays") + " gained yards.", pct: "What percent of your team's plays gained yards?", miss: "What percent of your team's plays did not gain yards?", ratio: "What is the ratio of plays that gained yards to plays that did not?", scale: (t) => "At that rate, how many would gain yards out of " + t + " plays?" })],
        rates: [...(ry > 0 ? [{ a: ry, b: runs, fact: "Your team ran the ball " + runs + " times for " + yd(ry) + ".", per: "How many yards is that per run?", one: "yards a run", eq: "At that rate, which equation gives the yards y after x runs?", at: [10, 12, 15, 20].map((t) => [t, "At that rate, how many yards would " + t + " runs gain?"]) }] : []),
            ...(gain > 0 ? [{ a: gain, b: plays, fact: "Your team gained " + yd(gain) + " in " + plays + " plays.", per: "How many yards is that per play?", one: "yards a play", eq: "At that rate, which equation gives the yards y after x plays?", at: [10, 20, 30].map((t) => [t, "At that rate, how many yards would " + t + " plays gain?"]) }] : []),
            ...(drives >= 3 && firsts > 0 ? [{ a: firsts, b: drives, fact: "Your team has had the ball " + drives + " times and made " + firsts + " first downs.", per: "How many first downs is that per drive?", one: "first downs a drive" }] : [])],
        line: { have: Math.max(0, gain), each: gain % 5 ? 5 : 6, xs: [3, 4, 5, 6, 8, 10], most: 10, fact: "Your team has gained " + yd(gain) + ". Say it gains " + (gain % 5 ? 5 : 6) + " more on every play from here.", eq: "Which equation gives the total yards y after x more plays?", rule: (e) => "Then " + e + " gives the total yards y after x more plays.", x: (x) => "What is y after " + x + " more plays?" },
        tables: [{ cols: ["Caught", "Not caught"], rows: [row("Your team", k, n), row(riv, tk, them)], fact: "The table shows every pass in this game.", ask: ["What percent of your team's passes were caught?", "What percent of " + riv + "'s passes were caught?"] }],
    };
}
const gradeOf = (s) => { const m = /^(\d+)\.\d/.exec(String(s)); return m ? +m[1] : /^Alg/.test(String(s)) ? 9 : 0; };
/** Football has one kind of question no other sport has: yards lost are negative numbers. It tests 7.4 (adding and subtracting rational numbers), and who may be asked is js/statMath.js planFor's rule: never with a teacher's own set; game work only on that very standard; review from the grades below. o: U.math -> the standard it counts for, or "". */
export function sumPlan(o) { if (!o || (Array.isArray(o.sets) && o.sets.length)) return ""; const code = (l) => (l || []).find((s) => String(s) === "7.4" || String(s).startsWith("7.4 ")) || "", all = [...(o.now || []), ...(o.old || [])]; return code(o.now) || code(o.old) || (!o.work && Math.max(0, ...all.map(gradeOf)) > 7 ? OWN : ""); }
/** Their last few plays with a loss among them: what do they add up to? std: from sumPlan. -> a question like js/statMath.js make gives, or null. */
export function sumQ(g, std) {
    const log = g.log || []; if (!std) return null; let best = null; for (const n of [4, 3, 5]) { const l = log.slice(-n); if (l.length === n && l.some((y) => y < 0) && l.some((y) => y > 0)) { best = l; break; } } if (!best) return null;
    const t = best.reduce((a, b) => a + b, 0), w = (v) => String(v).replace("-", "\u2212"), said = best.map((y) => (y < 0 ? "a loss of " + -y : y ? "a gain of " + y : "no gain")).join(", then "), sum = best.map((y, i) => (i ? (y < 0 ? " + (" + w(y) + ")" : " + " + y) : w(y))).join("");
    return { f: "", ch: null, c: CHIP, k: "sum", std, lv: 2, q: "Your team's last " + best.length + " plays, in yards: " + said + ". How many yards is that in all? Use a negative number for a loss.", a: w(t), chk: { t: "num", n: t, d: 1, p: -1 }, why: "A loss is a negative number: " + sum + " = " + w(t) + ".", tiles: best.map((y, i) => ["Play " + (i + 1), w(y)]) };
}
/** How a question from their own game is checked and shown, for js/soloGame.js: js/statMath.js for all but sums, which can be negative. */
const whole = (t) => { const m = /^([+-]?)(\d{1,5})(?:\.0+)?(?: ?(?:yards?|yds?))?$/.exec(String(t == null ? "" : t).trim().toLowerCase().replace(/[\u2212\u2013\u2014]/g, "-").replace(/^([+-]) /, "$1")); return m ? (m[1] === "-" ? -m[2] : +m[2]) : null; };
export const OWNQ = { right: (q, t) => (q.k === "sum" ? whole(t) !== null && whole(t) === q.chk.n : right(q, t)), nudge: (q, t) => (q.k === "sum" ? (whole(t) === null ? "Type a whole number. Put a minus sign in front for a loss." : "") : nudge(q, t)), board };

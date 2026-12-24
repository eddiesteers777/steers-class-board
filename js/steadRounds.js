/* ==========================================
   Anchor Board — Cloudstead's Rounds: the rules only (no page, no database). Dec 23 2026.
   One to four rounds, each a different way to play, in one room: students join once and their score carries over.

   Every round is worth 100, whatever it is. A set number of its problems count, each one once: right the first time is a full
   share, right after a miss is 40% of a share, and problems past that number add blocks to the class tower but no points. So
   rushing through more of them never beats getting them right, and a long round is never worth more than a short one.

   s.of: how many problems count this round (0 outside Rounds). s.ct: each one so far, [which, how it went]: 1 right the first
   time, 2 right after a miss, 0 missed once and still open, 3 missed twice. js/steadCore.js keeps both, so the student's page and
   the Remote work out the same score from the same list. Build Battle always goes last, because the teacher judges it.
   Tested by tools/arena/steadRounds.test.mjs.
========================================== */
import * as BP from "./steadPrints.js?v=7";
import * as BT from "./steadBattle.js?v=6";

export const MOST = 4, WORTH = 100, AGAIN = 0.4;
/** Each round's list is counted from its own place, so a save that comes in late is never taken for the next round's.
    Four rounds stay under the 20,000 the database allows (database.rules.json, rooms/…/tl/n). */
export const SPACE = 4000;
export const roundOf = (n) => Math.floor((n - 1) / SPACE);
export const WAYS = {
    free: { n: "Build anything", one: "question", many: "questions", tip: "Answer questions to earn blocks, and build anything you like." },
    print: { n: "Blueprints", one: "blueprint", many: "blueprints", tip: "Solve each problem by building the answer." },
    battle: { n: "Build Battle", one: "math rule", many: "math rules", tip: "Build the theme, and make every math rule true." },
};
export const nameOf = (way) => (WAYS[way] || WAYS.free).n;
export const say = (n, way) => n + " " + (WAYS[way] || WAYS.free)[n === 1 ? "one" : "many"];
export const MINS = [5, 8, 10, 12, 15];
/** How many can count, for the teacher to pick from. */
export const COUNTS = { free: [5, 10, 20], print: [2, 3, 5, 10] };
/** How many count when the teacher doesn't say: about what a careful, slower worker finishes (steadRounds.test.mjs plays them all). */
export const countFor = (way, mins) => (way === "print" ? (mins < 8 ? 2 : mins < 10 ? 3 : 5) : mins < 10 ? 5 : 10);
/** A set too small for that many: all of it. */
export const fitTo = (n, have) => Math.max(1, Math.min(n, have));

/** A new round's own part of a student's game. */
export const begin = (s, o) => { s.of = Math.max(1, Math.floor(+o.of || 1)); s.ct = []; s.en = Math.max(0, Math.min(MOST - 1, Math.floor(+o.rn || 0))) * SPACE; return s; };
/** Problem x was just tried. open: it can still be fixed after two misses (a math rule comes back with new numbers). */
export function count(s, x, ok, open) {
    const c = s.ct.find((q) => q[0] === x); if (!c) { if (s.ct.length < s.of) s.ct.push([x, ok ? 1 : 0]); } else if (!c[1]) c[1] = ok ? 2 : open ? 0 : 3;
    const was = s.sc; s.sc = points(s.ct, s.of); return s.sc - was;
}
const share = (c) => (c[1] === 1 ? 1 : c[1] === 2 ? AGAIN : 0);
export const points = (ct, of) => Math.round((WORTH * (ct || []).reduce((a, c) => a + share(c), 0)) / Math.max(1, of) + 1e-9);
/** What each one added, and the ones not reached (null). They always add up to the points. */
export function tiles(ct, of) { let sum = 0, was = 0; const l = (ct || []).map((c) => { sum += share(c); const now = Math.round((WORTH * sum) / Math.max(1, of) + 1e-9), v = now - was; was = now; return { v, how: c[1] }; }); while (l.length < of) l.push(null); return l; }
/** How many are decided so far. */
export const decided = (s) => s.ct.filter((c) => c[1]).length;
/** All of them are decided: nothing left this round can change the score. */
export const settled = (s) => !!s.of && s.ct.length >= s.of && s.ct.every((c) => c[1]);
/** "4 blueprints right the first time, 1 after a miss." */
export function inWords(ct, of, way) {
    const n = (k) => (ct || []).filter((c) => c[1] === k).length, a = n(1), b = n(2); if (!(ct || []).length) return "You didn't get to a " + WAYS[way].one + " this round.";
    return a === of ? (of === 1 ? "Right the first time." : "All " + of + " right the first time!") : !a && !b ? "None right yet. Every " + WAYS[way].one + " you worked on is practice for the next round." : [a ? say(a, way) + " right the first time" : "", b ? (a ? b : say(b, way)) + " right after a miss" : ""].filter(Boolean).join(", ") + ".";
}

/* ---------- the whole game ---------- */
/** Total so far. rs: a score for each round, null for one they weren't there for. */
export const total = (rs) => (rs || []).reduce((a, x) => a + (+x || 0), 0);
/** A team's score is its average, so a team of four never beats a team of three just by being bigger. It is worked out round by round: someone who joined
    late counts from the round they joined, and someone who hasn't tried a problem all game isn't counted. l: [[their score for each round, problems tried]] */
export function teamScore(l) {
    const on = l.filter((x) => x[1] > 0).map((x) => x[0]); let sum = 0;
    for (let k = 0; k < Math.max(0, ...on.map((s) => s.length)); k++) { const here = on.map((s) => s[k]).filter((x) => x != null); if (here.length) sum += total(here) / here.length; } return Math.round(sum);
}
/** Minutes for all of it: the rounds, a minute to look at the scores after each one, and three more to judge a Build Battle. */
export const wholeTime = (l) => (l.length ? l.reduce((a, r) => a + r.mins, 0) + l.length - 1 + (l.some((r) => r.way === "battle") ? 3 : 0) : 0);
/** In the order they are played: a Build Battle goes last, and there is only ever one. */
export function inOrder(l) { const b = l.filter((r) => r.way === "battle").slice(0, 1); return l.filter((r) => r.way !== "battle").slice(0, MOST - b.length).concat(b); }
/** One round later; the last one that can move goes first. */
export function moved(l, i) { const n = l.filter((r) => r.way !== "battle").length; if (i >= n || n < 2) return l; const out = l.slice(), [r] = out.splice(i, 1); out.splice(i === n - 1 ? 0 : i + 1, 0, r); return out; }
/** "Function towers 8.14 and Two prices 8.12": what a round's problems are. */
export function kindsIn(way, ks) { const B = way === "battle" ? BT : BP, l = (ks || []).filter((k) => B.KINDS[k]).map((k) => B.KINDS[k].n + " " + B.stdOf(k)); return l.length < 2 ? l.join("") : l.length > 3 ? l.slice(0, 2).join(", ") + " and " + (l.length - 2) + " more" : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]; }
/** "A lighthouse" wins as "Best lighthouse"; any other theme, or none, as "Best build". */
export const bestOf = (theme) => { const m = /^\s*(?:an?|the)\s+(\S.*?)\s*$/i.exec(theme || ""); return m ? "Best " + m[1] : "Best build"; };
/** What a problem is worth, for the sign a round opens with: "The first 5 count, 20 points each". */
export function worth(way, of) { const each = Math.round(WORTH / of), w = WAYS[way]; return (way === "battle" ? (of === 1 ? "1 math rule" : of + " math rules") : of === 1 ? "The first " + w.one + " counts" : "The first " + of + " " + w.many + " count") + ", " + (WORTH % of ? "about " : "") + each + (each === 1 ? " point" : " points") + (of === 1 ? "" : " each") + "."; }
/** A round's name with its theme: "Build Battle: a lighthouse". */
export const titled = (r) => nameOf(r.way) + (r.way === "battle" && r.build ? ": " + r.build.replace(/^(An?|The)(?= )/, (x) => x.toLowerCase()) : "");
/** What every screen may know about the rounds: [name, minutes, name with its theme]. */
export const brief = (l) => l.map((r) => [nameOf(r.way), r.mins, titled(r)]);

/* ---------- one student, over the whole game (the Remote keeps this: G.players[id]) ----------
   b: the round that is on. o: everything before it, added up. rp: points for each finished round, null for one they weren't there for.
   old: their answers from finished rounds, each with its place in the whole game's list. jr: joined during the break, so the round that just ended isn't theirs. */
const NONE = { sc: 0, r: 0, n: 0, best: 0 };
export function sums(p) { const o = p.o || NONE, b = p.b; p.sc = o.sc + b.sc; p.r = o.r + b.r; p.n = o.n + b.n; p.st = b.st; p.best = Math.max(o.best, b.best); }
/** The round that just ended is put away. from: where its problems start in the whole game's list. */
export function bank(p, from) {
    p.old = answers(p, from); p.lg = []; p.rp = scores(p); const o = p.o || NONE, b = p.b; p.o = { sc: o.sc + b.sc, r: o.r + b.r, n: o.n + b.n, best: Math.max(o.best, b.best) }; delete p.jr;
}
/** Every answer of the game so far, by its place in the whole game's list. The drawing of a miss (b) is only needed while its round is on. */
export const answers = (p, from) => (p.old || []).concat((p.lg || []).map(({ b, ...x }) => ({ ...x, i: x.i + from })));
/** Points for each round so far, the one on now included. */
export const scores = (p) => (p.rp || []).concat([p.jr ? null : p.b.sc]);
/** How round k's problems went the first time, weakest first: [{ n, ok, of, q: the one missed most }]. qs: the whole game's list. now: the round that is on. */
export function firstTries(players, rds, qs, k, now) {
    const r = rds[k], by = new Map(); players.forEach((p) => { if (p.tc) return; const seen = new Set(); (k === now ? (p.lg || []) : (p.old || []).filter((x) => x.i >= r.from && x.i < r.from + r.n).map((x) => ({ ...x, i: x.i - r.from }))).forEach((x) => {
        if (r.way !== "print") { if (seen.has(x.i)) return; seen.add(x.i); } const q = qs[r.from + x.i]; if (!q) return; const n = r.way === "free" ? q.c || "Questions" : q.q + " " + q.c, g = by.get(n) || by.set(n, { n, ok: 0, of: 0, m: new Map() }).get(n); g.of++; if (x.ok) g.ok++; else g.m.set(x.i, (g.m.get(x.i) || 0) + 1); }); });
    return [...by.values()].map(({ m, ...g }) => { const w = [...m].sort((a, b) => b[1] - a[1])[0]; return { ...g, q: r.way === "free" && w && w[1] > 1 ? { t: qs[r.from + w[0]].q, n: w[1] } : null }; }).sort((a, b) => a.ok / a.of - b.ok / b.of || b.of - a.of);
}

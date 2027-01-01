/* ==========================================
   Anchor Board — Game work: a standard a teacher gives a class, and the games that count for it (Dec 25 2026, QUEUE 391). Eddie: "an easy way to
   assign students work and sometimes they can play the game of their choice while doing it. Some games though are to specific standards".

   The one list of games, and which standards each can ask. The teacher's page (js/gameWorkPage.js), the student's card (js/gameWorkCard.js), the Arcade
   (js/hubArcade.js) and the hub server (functions-hub/games.js, which gets its own copy of this file) all read it here, so they can't disagree.
   tools/hub/game-work.test.mjs checks every line against the games' own question makers. Rules only: no page, no network.

   A piece of game work: { id, s: standard, gs: [games], n: right answers to be done, lk: everything else waits until they finish, at: when it was given }.
   A student's part of it: { id, r: right answers, n: tries, g: the last game, at: the last save }. It only goes up.
   Practice: nothing here is a grade, and nothing reads it for one.
========================================== */
import { DIVE_STDS, BANK_STDS } from "./diveStds.js?v=4";

const G = (g, l) => l.split(" ").map((n) => g + n);
/** Standards with fresh questions (js/freshAll.js). */
export const FRESH_STDS = [...G("7.", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22"), ...G("8.", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30"), ...G("Alg I.", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41")];
/** What the games that ask any question can ask: fresh ones, and the question bank's own problems where there are none (js/gameBank.js). */
const ANY = [...FRESH_STDS, ...BANK_STDS];
/** Do games ask this one from the question bank? Then a problem can come back, and a quiz can hold the same one. */
export const fromBank = (std) => BANK_STDS.includes(std);
/** Spot the Slip's (js/hubHunt.js SLIP_STDS). */
const SLIPS = [...G("7.", "3 4 5 6 8 9"), ...G("8.", "3 4 5 6 9 11 14 16 25 28"), "Alg I.8", "Alg I.11"];

/** Every game a student can play alone. t: its name. any: it works with nearly any standard. on: the standards it can ask; none: it never asks one standard (why, in a few words). d: one line for a student. */
export const GAMES = {
    climb: { t: "The Climb", any: true, on: ANY, d: "Ten questions up a mountain" },
    depth: { t: "Depth Finder", any: true, on: DIVE_STDS, d: "Seven prompts, deeper each time" },
    mast: { t: "Crow's Nest", any: true, on: ANY, d: "Jump to the top of a tall ship" },
    cove: { t: "Lighthouse Defense", any: true, on: ANY, d: "Build defenses and pop balloons" },
    stead: { t: "Cloudstead", any: true, on: ANY, d: "Build your own sky island" },
    glass: { t: "Harbor Glass", any: true, on: ANY, d: "Draw a stained glass window" },
    hoops: { t: "Harbor Hoops", any: true, on: ANY, d: "Right answers win you the ball" },
    kick: { t: "Harbor Kickoff", any: true, on: ANY, d: "Soccer: right answers win you the ball" },
    paint: { t: "Paint Pier", any: true, on: ANY, d: "Paintball: right answers keep you in it" },
    snap: { t: "Harbor Gridiron", any: true, on: ANY, d: "Football: right answers win you a big return" },
    four: { t: "Four in a Row", any: true, on: ANY, d: "Drop discs and line up four" },
    chess: { t: "Chess", any: true, on: ANY, d: "Right answers earn your moves" },
    checkers: { t: "Checkers", any: true, on: ANY, d: "Jump pieces and get crowned" },
    eights: { t: "Crazy Eights", any: true, on: ANY, d: "Be first out of cards" },
    drop: { t: "Block Drop", any: true, on: ANY, d: "Right answers bring falling pieces" },
    merge: { t: "Number Merge", any: true, on: ANY, d: "Right answers slide the tiles" },
    grid: { t: "Safe Grid", any: true, on: ANY, d: "Right answers open safe squares" },
    slip: { t: "Spot the Slip", on: SLIPS, d: "Find the step that went wrong" },
    hoop: { t: "Shot Range", on: ["8.27", "8.28"], d: "Work out how far the shot is" },
    field: { t: "Set the Play", on: ["8.22", "8.23"], d: "Slide, flip and turn the play" },
    bank: { t: "Bank Shot", on: ["8.22", "8.23"], d: "Bank the ball off a mirror image" },
    pace: { t: "Pace Light", on: ["8.16"], d: "Write the rule and run the lights" },
    serve: { t: "Thread the Serve", on: ["8.14"], d: "Use the rule to set the hoop" },
    fast: { t: "Fast Break", on: ["8.12"], d: "Find where two rules meet" },
    stripe: { t: "Stripe Pass", on: ["7.21", "8.25"], d: "Find the missing angle" },
    key: { t: "Paint the Key", on: ["7.20", "7.22"], d: "Work out the paint for the court" },
    keeper: { t: "Read the Keeper", on: ["7.14", "7.15"], d: "Work out the chance, then kick" },
    bounce: { t: "Bounce Test", on: ["7.2"], d: "Find how much of the drop comes back" },
    golf: { t: "Slope Golf", on: ["8.9"], d: "Type the slope and sink the putt" },
    bridge: { t: "Balance Bridge", on: ["7.9", "8.11"], d: "Solve for x and cross the bridge" },
    coach: { t: "Coach's Map", on: ["7.17"], d: "Turn map inches into real feet" },
    blitz: { t: "Fact Blitz", none: "facts, not a standard" }, signal: { t: "Signal Finder", none: "integers only" }, kart: { t: "Kart Country", none: "played at the fair" },
};
export const IDS = Object.keys(GAMES), GOALS = [10, 15, 20];
/** A student to check in with: this many tries and under half of them right. */
export const CHECK = { n: 8, acc: 0.5 };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** Can this game ask this standard? */
export const fits = (g, std) => has(GAMES, g) && !!GAMES[g].on && GAMES[g].on.includes(std);
/** The games for a standard: { made: made for it, any: work with nearly any, no: the rest }. */
export function gamesFor(std) { const out = { made: [], any: [], no: [] }; IDS.forEach((g) => out[!fits(g, std) ? "no" : GAMES[g].any ? "any" : "made"].push(g)); return out; }
/** Why a game doesn't fit, for the teacher: "only 8.27, 8.28". */
export function whyNot(g) { const x = GAMES[g]; return x.none || (x.any || x.on.length > 6 ? "no questions for it" : "only " + x.on.join(", ")); }

export const okId = (s) => typeof s === "string" && /^[a-z0-9]{6,16}$/.test(s);
const whole = (v, max) => { const n = Math.floor(+v); return isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
/** A piece of game work made safe, or null when it isn't one: a game that can't ask the standard is left out. */
export function cleanWork(w) {
    if (!w || typeof w !== "object" || !okId(w.id) || typeof w.s !== "string" || !Array.isArray(w.gs)) return null;
    const gs = IDS.filter((g) => w.gs.includes(g) && fits(g, w.s)); if (!gs.length) return null;
    return { id: w.id, s: w.s, gs, n: GOALS.includes(w.n) ? w.n : 15, lk: w.lk === true, at: whole(w.at, 9e15) };
}
/** Step 3 (Dec 25): a few students in a class can have work of their own instead of the class's: a list of works, each with who has it (their names, which never leave the server and the teacher's page) and k, the group's own mark. Its id is the count's: a group on the class's standard has the class's id, so a smaller goal for a few sets nobody back. At most this many a class. */
export const FEW = 4, WAS = 6;
export function cleanGroups(l) {
    const seen = new Set(), out = []; (Array.isArray(l) ? l : []).forEach((x) => { const w = cleanWork(x); const k = w && (okId(x.k) ? x.k : w.id); if (!w || out.length >= FEW || out.some((g) => g.k === k)) return; const who = (Array.isArray(x.who) ? x.who : []).filter((nm) => typeof nm === "string" && nm && nm.length <= 40 && !seen.has(nm)); who.forEach((nm) => seen.add(nm)); if (who.length) out.push({ ...w, k, who: [...new Set(who)] }); });
    return out;
}
/** A group as it was when the teacher's page last heard: a change made on another screen since then is never written over. */
export const mark = (g) => [g.s, g.gs.join(), g.n, g.lk ? 1 : 0, g.who.join()].join("|");
/** What this student has: their own, or the class's. */
export const workFor = (w, groups, nm) => { const g = groups.find((x) => x.who.includes(nm)); return g ? cleanWork(g) : w; };

/** A student's part of the work w, from what is saved on their record. Another piece of work's counts for nothing here. was: the counts they had on the ones before, newest first, for a student who goes back to one. */
export function cleanDone(had, w) {
    const x = had && typeof had === "object" && w && had.id !== w.id ? (Array.isArray(had.was) ? had.was : []).find((y) => y && y.id === w.id) : had, mine = !!x && typeof x === "object" && !!w && x.id === w.id, n = mine ? whole(x.n, 1e5) : 0;
    return { id: w ? w.id : "", r: mine ? Math.min(n, whole(x.r, 1e5)) : 0, n, g: mine && has(GAMES, x.g) ? x.g : "", at: mine ? whole(x.at, 9e15) : 0 };
}
/** An answer's standard as the class knows it: Depth Finder and Spot the Slip keep theirs apart ("Depth 8.11"). */
export const plainStd = (s) => String(s).replace(/^(Depth|Slip) /, "");
/** Does this finished round count for w? The page marks it (run.w) when it is played; answers on any other standard are left out by the count. */
export const counts = (w, run) => !!w && !!run && run.w === w.id && fits(run.g, w.s) && Array.isArray(run.q);
/** Right answers and tries in the rounds that count: { r, n, g: the last game }. */
export function tally(w, runs) {
    const out = { r: 0, n: 0, g: "" };
    (Array.isArray(runs) ? runs : []).forEach((x) => { if (!counts(w, x)) return; const q = x.q.filter((a) => Array.isArray(a) && plainStd(a[0]) === w.s); if (!q.length) return; out.n += q.length; out.r += q.filter((a) => a[2] === 1).length; out.g = x.g; });
    return out;
}
/** Their part after these rounds, or null when none of them counted. */
export function addDone(x, w, runs, at) { const t = tally(w, runs); if (!t.n) return null; const had = cleanDone(x, w), part = (y) => (y && typeof y === "object" && okId(y.id) && y.id !== w.id && whole(y.n, 1e5) ? { id: y.id, r: whole(y.r, 1e5), n: whole(y.n, 1e5), g: has(GAMES, y.g) ? y.g : "", at: whole(y.at, 9e15) } : null), was = [x].concat(x && Array.isArray(x.was) ? x.was : []).map(part).filter((y, i, l) => y && l.findIndex((z) => z && z.id === y.id) === i).slice(0, WAS); return { id: w.id, r: had.r + t.r, n: had.n + t.n, g: t.g, at, ...(was.length && { was }) }; }
export const isDone = (w, r) => !!w && r >= w.n;
/** Check in with this student? Enough tries to tell, and under half right, and not done yet. */
export const needsHelp = (w, x) => !isDone(w, x.r) && x.n >= CHECK.n && x.r < x.n * CHECK.acc;

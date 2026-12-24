/* ==========================================
   Anchor Board — Cloudstead, the rules only (no page, no database, no 3D). Dec 23 2026.
   A 3D building game for any question set. Every student has an island of their own. Walking, digging and placing blocks are
   always free. A right answer sends down a crate, and they pick one of three sets of blocks from it; more right answers bring
   wings, a fill tool, a mirror, animals and a bigger island. How a build looks never changes the score.

   The questions, streaks, missed questions, the list a save carries and the hidden answers are Wickwood's (js/wickCore.js),
   used as they are. The Remote (js/arenaLive.js) runs the same list through this file and works every point out again. The
   build itself is never part of the list, because it isn't worth points: it goes as one short text (js/steadBlocks.js) when a
   student sends it to the teacher, and when time is up.

   Two ways to play. "free": build anything; points are the blocks earned. "plan": a see-through plan to fill in, the same one
   for everyone; right answers bring the blocks, and points are the blocks of the plan that are in place (a race that nobody
   has to judge). A finished plan brings the next one. Points only go up. Tested by tools/arena/stead.test.mjs.

   "print": Blueprints (Dec 23). No questions: the build itself is the answer (js/steadPrints.js). Two tries at each. Points are for
   being right, more for the first time, and never for being fast. A right build brings a harder one of its kind; two misses bring an
   easier one of the same kind back soon, with new numbers.

   "battle": Build Battle (Dec 23). Build the teacher's theme with every block there is, and make one to four math rules true along the
   way (js/steadBattle.js). Two tries at each rule, then new numbers. Points are for the math only. The teacher's stars for the look are
   kept apart from them, on the Remote (js/steadJudge.js).

   Rounds (Dec 23, js/steadRounds.js): any of these three as one round of a longer game. The game plays the same; its score is out of
   100 (s.of, s.ct), and what a right answer builds on the class tower (gain) stays as it was.
========================================== */
import * as K from "./wickCore.js?v=6";
import { rnd } from "./arenaCore.js?v=8";
import { ID, BLOCKS } from "./steadBlocks.js?v=2";
import * as BP from "./steadPrints.js?v=8";
import * as BT from "./steadBattle.js?v=7";
import * as RD from "./steadRounds.js?v=6";
export { KINDS, KEYS, kindsFor, kindsOf, stdOf, task, inWords, asks } from "./steadPrints.js?v=8";
export { hide, show, nowQ, pack, unpack, answersBy, bonusOf, LOOK_S, COOL_S } from "./wickCore.js?v=6";

export const SIZE = [24, 28, 34, 42], AGAIN = 12;          // blocks in a crate: a right answer; 3, 6 and 10 in a row; and a question they had missed before
export const PLAN_START = 16, PLAN_ADD = 14, PLAN_AGAIN = 7;   // the race: blocks to begin with, for a right answer (and 3 more for each streak step), for one they had missed
export const PLAN_SIZES = [164, 213, 122, 192, 193, 166];   // how many blocks each plan in js/steadPlans.js takes (the test holds the two together)
const sizeOf = (tier) => (tier < 0 ? AGAIN : SIZE[Math.min(3, tier)]);
export const PRINT = 20, PRINT_STEP = 4, PRINT_AGAIN = 8;   // a blueprint built right the first time, more for each streak step, and right on the second try
/** How many blocks the next right answer brings. */
export const worth = (s) => (s.md === "plan" ? PLAN_ADD + 3 * K.bonusOf(s.st + 1) : SIZE[K.bonusOf(s.st + 1)]);

const I = ID;
/** What a crate can hold, for 24 blocks. rare: only from a streak. */
export const KITS = [
    { n: "Timber", b: [[I.plank, 12], [I.dplank, 6], [I.log, 6]] }, { n: "Blue roof", b: [[I.slatet, 12], [I.slate, 7], [I.slateh, 5]] }, { n: "Brickwork", b: [[I.brick, 17], [I.fieldh, 7]] }, { n: "Stone and steps", b: [[I.field, 12], [I.fieldt, 7], [I.fieldh, 5]] },
    { n: "Marble hall", b: [[I.marble, 14], [I.marbleh, 10]] }, { n: "Windows", b: [[I.glass, 14], [I.white, 10]] }, { n: "Colored glass", b: [[I.glasst, 8], [I.glassr, 8], [I.glassa, 8]] }, { n: "Warm colors", b: [[I.red, 8], [I.orange, 8], [I.yellow, 8]] },
    { n: "Cool colors", b: [[I.blue, 8], [I.teal, 8], [I.green, 8]] }, { n: "Candy colors", b: [[I.pink, 8], [I.purple, 8], [I.white, 8]] }, { n: "Garden", b: [[I.leaf, 8], [I.flowerr, 4], [I.flowery, 4], [I.flowerb, 4], [I.shroom, 4]] }, { n: "Lights and fences", b: [[I.post, 12], [I.lamp, 8], [I.sun, 4]] },
    { n: "Porch", b: [[I.plankt, 9], [I.plankh, 7], [I.dpost, 8]] }, { n: "Desert", b: [[I.sandst, 15], [I.sand, 9]] }, { n: "Night sky", b: [[I.black, 15], [I.white, 5], [I.crystal, 4]] }, { n: "Water garden", b: [[I.water, 10], [I.field, 8], [I.tuft, 6]] }, { n: "Blossom trees", b: [[I.leafb, 12], [I.log, 6], [I.turfb, 6]] },
    { n: "Treasure", rare: 1, b: [[I.gold, 10], [I.crystal, 8], [I.sun, 6]] },
];
export const START = [[I.plank, 14], [I.post, 4], [I.glass, 4], [I.lamp, 2]];   // everyone begins with these
/** The three sets in a crate: [kit, ...]. The same crate always offers the same three. */
export function offer(crate) {
    const o = { r: crate[1] >>> 0 }, l = KITS.map((_, i) => i).filter((i) => !KITS[i].rare), out = []; if (crate[0] >= 2 && rnd(o) < 0.6) out.push(KITS.findIndex((k) => k.rare));
    while (out.length < 3) out.push(l.splice(Math.floor(rnd(o) * l.length), 1)[0]); return out;
}
/** What one set holds in a crate this big: [[block, how many]]. */
export function inside(kit, tier) { const n = sizeOf(tier), b = KITS[kit].b.map(([id, k]) => [id, Math.floor((k * n) / 24)]); let left = n - b.reduce((s, x) => s + x[1], 0); for (let i = 0; left > 0; i = (i + 1) % b.length, left--) b[i][1]++; return b; }

/** What more right answers bring, in order. */
export const GIFTS = [
    { r: 2, k: "fly", n: "Wings", say: "Press Space twice to fly." }, { r: 3, k: "pet", n: "A new friend", say: "Someone has moved in on your island." }, { r: 4, k: "fill", n: "The Fill tool", say: "Pick two corners and build it all at once." }, { r: 6, k: "grow", n: "More land", say: "Your island just got bigger." },
    { r: 8, k: "pet", n: "Another friend", say: "Someone else has moved in." }, { r: 9, k: "mirror", n: "The Mirror tool", say: "Build one side and get both." }, { r: 12, k: "grow", n: "Even more land", say: "Your island is as big as they come." }, { r: 15, k: "pet", n: "A third friend", say: "Your island is getting popular." },
];
export const gifts = (s, k) => GIFTS.filter((g) => g.k === k && s.r >= g.r).length;
export const has = (s, k) => (s.md === "battle" ? k !== "pet" && k !== "grow" : s.md === "plan" ? k === "fly" : s.md === "print" ? k === "fly" || k === "fill" : gifts(s, k) > 0);   // no mirror for blueprints: it would do the reflections
export const stageOf = (s) => (s.md === "free" ? gifts(s, "grow") : s.md === "battle" ? 2 : 0);   // a battle has all the land from the start
export const nextGift = (s) => (s.md !== "free" ? null : GIFTS.find((g) => g.r > s.r) || null);

/** sd: the island's number. cr: crates waiting [[size step, number]]. gv: blocks picked so far { block: how many }. The race: bl: blocks for this plan so far, pd: how many of its places are counted, pn, ps: which plan, and how many blocks it takes, lap: plans finished.
    Blueprints: ks: the kinds in this game, lv: the level each is at, tk: the one now [which kind, level, number], tn: how many so far, tr: tries used on it, pq: the kinds waiting, bd: built right.
    Rounds: of, ct: how many problems count, and how each went (js/steadRounds.js).
    Build Battle: ks: its rules, l0: the level each began at, lv: the level each is at, sn: each one's number, tr: tries used on each, ok: 1 for each that is met, bd: how many are. */
export function fresh(nq, seed, o) {
    const s = Object.assign(K.fresh(nq, seed), { sd: (seed ^ 0x5bd1e995) >>> 0, md: o && ["plan", "print", "battle"].includes(o.md) ? o.md : "free", cr: [], cn: 0, op: 0, gv: {}, bl: 0, pd: 0, pn: 0, ps: 0, lap: 0, gx: 0 });
    if (o && o.of) RD.begin(s, o);
    if (s.md === "print") { s.ks = (o.ks || []).filter((k) => BP.KINDS[k]); if (!s.ks.length) s.ks = BP.KEYS.slice(); s.lv = s.ks.map((_, i) => Math.max(1, Math.min(3, +(o.lv || [])[i] || 1))); s.pq = []; s.tn = s.tr = s.bd = 0; nextPrint(s); return s; }
    if (s.md === "battle") { s.ks = (o.ks || []).filter((k) => BT.KINDS[k]).slice(0, BT.MOST); s.l0 = s.ks.map((_, i) => Math.max(1, Math.min(3, +(o.lv || [])[i] || 1))); s.lv = s.l0.slice(); s.sn = s.ks.map(() => num(s)); s.tr = s.ks.map(() => 0); s.ok = s.ks.map(() => 0); s.bd = 0; return s; }
    if (s.md === "plan") { s.bl = PLAN_START; s.pn = (o.pn != null ? +o.pn : seed >>> 0) % PLAN_SIZES.length; s.ps = PLAN_SIZES[s.pn]; } else START.forEach(([id, n]) => { s.gv[id] = n; }); return s;
}
/* ---------- blueprints ---------- */
/** The next blueprint. missed: the kind just missed twice comes back after two others. */
function nextPrint(s, missed) {
    const o = { r: s.r32 }, was = s.tk ? s.tk[0] : -1; if (missed) s.pq.splice(Math.min(2, s.pq.length), 0, was);
    if (!s.pq.length) { const l = s.ks.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd(o) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } if (l.length > 1 && l[0] === was) l.push(l.shift()); s.pq = l; }
    const i = s.pq.shift(); s.tk = [i, s.lv[i], 1 + Math.floor(rnd(o) * 2e9)]; s.tn++; s.tr = 0; s.r32 = o.r;
}
export const nowPrint = (s) => BP.task(s.ks[s.tk[0]], s.tk[1], s.tk[2]);
function check(s, x, y) {
    if (s.md !== "print" || x !== s.tn || !BP.isReading(y)) return null; const i = s.tk[0], first = !s.tr, t = nowPrint(s), v = BP.judge(t, y), r = { k: "b", q: i, ok: v.ok, say: v.say, first, shown: false, typed: y, t: [s.ks[i], s.tk[1], s.tk[2]], gain: 0 }; s.en++;
    if (first) { s.n++; if (v.ok) { s.r++; s.st++; s.best = Math.max(s.best, s.st); } else s.st = 0; }
    if (!v.ok && first) { s.tr = 1; tally(s, r, x); return r; }
    if (v.ok) { r.gain = first ? PRINT + PRINT_STEP * K.bonusOf(s.st) : PRINT_AGAIN; if (!s.of) s.sc += r.gain; s.bd++; if (first) s.lv[i] = Math.min(3, s.lv[i] + 1); } else { r.shown = true; s.lv[i] = Math.max(1, s.lv[i] - 1); }
    tally(s, r, x); nextPrint(s, !v.ok); return r;
}
/** Rounds: this problem's share of the round's 100 (js/steadRounds.js). r.pts: what it added. */
const tally = (s, r, x, open) => { if (s.of) r.pts = RD.count(s, x, r.ok, open); };
/* ---------- build battle ---------- */
const num = (s) => { const o = { r: s.r32 }, n = 1 + Math.floor(rnd(o) * 2e9); s.r32 = o.r; return n; };
/** Rule i the way a record keeps it: [kind, level, number, colors]. The colors go by the level the game began at, so they never change. */
export const ruleOf = (s, i) => [s.ks[i], s.lv[i], s.sn[i], BT.share(s.ks, s.l0)[i]];
export const nowRule = (s, i) => BT.task(...ruleOf(s, i));
/** Any record's task: a blueprint has three parts, a battle's rule four. */
export const taskOf = (t) => (t.length > 3 ? BT.task(...t) : BP.task(...t));
export const wordsOf = (t, r) => (t.length > 3 ? BT : BP).inWords(taskOf(t), r);
function meet(s, i, y) {
    if (!Number.isInteger(i) || !s.ks[i] || s.ok[i] || !BT.isReading(y)) return null; const first = !s.tr[i], t = ruleOf(s, i), v = BT.judge(nowRule(s, i), y), r = { k: "b", q: i, ok: v.ok, say: v.say, first, shown: false, typed: y, t, gain: 0 }; s.en++; tally(s, r, i, true);
    if (first) { s.n++; if (v.ok) { s.r++; s.st++; s.best = Math.max(s.best, s.st); } else s.st = 0; }
    if (v.ok) { r.gain = first ? PRINT + PRINT_STEP * K.bonusOf(s.st) : PRINT_AGAIN; if (!s.of) s.sc += r.gain; s.ok[i] = 1; s.bd++; return r; }
    if (first) { s.tr[i] = 1; return r; }
    r.shown = true; s.tr[i] = 0; s.lv[i] = Math.max(1, s.lv[i] - 1); s.sn[i] = num(s); return r;
}
/**
 * One thing that happened, applied to s (changed in place). Null when it can't happen, else what came of it:
 *   ["a", q, text]   an answer                                      { k: "a", ok, q, add (blocks), gift }
 *   ["c", i]         one of the three sets in the oldest crate      { k: "c", kit, got: [[block, n]] }
 *   ["b", n, text]   blueprint n, checked: what they built (js/steadPrints.js)   { k: "b", q (which kind), ok, say, first, shown (the second miss), t: [kind, level, number], gain }
 *                    Build Battle: rule n (0 is the first), checked.   The same, with t: [kind, level, number, colors]
 *   ["p", n]         n blocks of the plan are in place (the race)   { k: "p", gain, full }; the last one brings the next plan
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x] = ev;
    if (k === "b") return s.md === "battle" ? meet(s, x, ev[2]) : check(s, x, ev[2]);
    if (s.md === "print" || s.md === "battle") return null;
    if (k === "a") {
        const r = K.apply(s, ev, qs); if (!r) return null; s.sp = 0; tally(s, r, x); if (!r.ok) return r;   // Wickwood's sparks aren't used here
        if (s.md === "plan") { r.add = r.again ? PLAN_AGAIN : PLAN_ADD + 3 * K.bonusOf(s.st); s.bl += r.add; r.gain = 0; return r; }
        const tier = r.again ? -1 : Math.min(3, K.bonusOf(s.st)); s.cr.push([tier, Math.imul((s.sd ^ (++s.cn * 2654435761)) >>> 0, 1597334677) >>> 0]); r.add = r.gain = sizeOf(tier); if (!s.of) s.sc += r.add; s.gx += r.add; r.gift = GIFTS.find((g) => g.r === s.r) || null; return r;
    }
    if (k === "c") {
        const c = s.cr[0], kit = c && Number.isInteger(x) ? offer(c)[x] : undefined; if (kit === undefined || s.md === "plan") return null;
        const got = inside(kit, c[0]); s.en++; s.cr.shift(); s.op++; got.forEach(([id, n]) => { s.gv[id] = (s.gv[id] || 0) + n; }); return { k, kit, got };
    }
    if (k === "p") {
        if (s.md !== "plan" || !Number.isInteger(x) || x <= s.pd || x > s.ps || x > s.bl) return null;
        const gain = x - s.pd, full = x === s.ps; s.en++; s.pd = x; s.sc += gain; if (full) { s.lap++; s.bl -= s.ps; s.pd = 0; s.pn = (s.pn + 1) % PLAN_SIZES.length; s.ps = PLAN_SIZES[s.pn]; } return { k, gain, full };
    }
    return null;
}
/** The Arcade, alone: a new visit has new questions, but the island, its blocks and its gifts carry on. s: just made; was: the last visit's. */
export function carry(s, was) { if (!was || was.md !== "free" || s.md !== "free") return s; for (const k of ["sd", "cr", "cn", "op", "gv", "r", "n", "sc", "gx"]) if (was[k] != null) s[k] = JSON.parse(JSON.stringify(was[k])); return s; }
export const OWN_GOAL = 2400;   // alone, the tower in the sky is theirs: about 80 right answers, over as many visits as it takes
/** The Remote: apply what s hasn't had yet (the same as Wickwood's, with this game's rules). */
export function catchUp(s, t, qs, each) {
    const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false;
    for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); }
    return true;
}
/** How many answers a save would bring a student to: questions and blueprints. */
export const answersIn = (s, t) => { const u = K.unpack(t); return u ? s.n + u.list.slice(Math.max(0, s.en - u.from)).filter((e) => Array.isArray(e) && (e[0] === "a" || e[0] === "b")).length : 0; };
/** How many of a kind they hold: picked, plus dug up, minus built with. first and now: tally() of the untouched island and of theirs. */
export const held = (s, id, first, now) => (s.gv[id] || 0) + first[id] - now[id];
export const nameOf = (id) => BLOCKS[id].n;

/* ---------- the class ----------
   Every block anyone earns raises the class's tower on the board. About what a mixed class earns in four fifths of the game
   (tools/arena/stead-sim.mjs). */
export const PER_MIN = 17, PRINT_MIN = 12;   // blueprints take longer than questions
/** way "battle": n rules each, so what a class can earn depends on them and not on the time. */
export const goalFor = (players, mins, o) => o && o.way === "battle" ? Math.max(40, Math.round((Math.max(1, players) * Math.max(1, +o.n || 1) * PRINT * 0.8) / 10) * 10) : Math.max(60, Math.round((Math.max(1, players) * Math.max(3, Math.min(30, +mins || 10)) * (o && o.way === "print" ? PRINT_MIN : PER_MIN)) / 10) * 10);
export const LAMPS = 10;
export const litOf = (total, goal) => Math.max(0, Math.min(LAMPS, Math.floor((LAMPS * total) / Math.max(1, goal) + 1e-9)));

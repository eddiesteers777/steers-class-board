/* ==========================================
   Anchor Board — Assignments: the rules, with no page, no sign-in and no network (tested in Node).
   Used by the teacher's page (assign.html, js/assignPage.js) and the student's page (do.html, js/do.js).

   Four kinds:
     practice  Mastery to a target. Each skill asks for N right; a miss or a "Still stuck?" just serves a fresh
               problem from that skill's pool. Instant feedback, a few tries per problem, worked steps.
     quiz/test One question per skill, 1 try, no feedback. Answers are checked on the TEACHER's page with the
               private key, and students see results only when the teacher releases them.
     fix       Test corrections: each student gets back only the questions they missed, with feedback,
               and part of the points they win back raises the original test score (70% → 85%).

   Two numbers, kept apart everywhere:
     grade     points earned (scores only go up: a right answer is never taken away, a miss costs nothing)
     complete  how much was attempted
   Misses, tries and time are a separate effort signal. They never lower a grade.

   Where the data lives (see firestore.rules):
     teacher/{uid}/asg/index        the list
     teacher/{uid}/asg/a_<id>       one assignment with its answer key (private)
     asg/{code}                     what students can read (no key for quizzes and tests)
     asg/{code}/p/{guest}           one student's own entry: who they are and every attempt
     asg/{code}/r/{guest}           a released quiz or test result, written by the teacher
========================================== */
import { sameAnswer, stepsFor, answerKind } from "./vaultCore.js?v=80";
import { build as freshBuild, template as freshTemplate } from "./freshAll.js?v=4";   // Phase 6a: text and picture templates

export const TYPES = {
    practice: { label: "Practice", word: "practice", blurb: "Mastery: each skill asks for a number right. Instant feedback and fresh problems after a miss." },
    quiz: { label: "Quiz", word: "quiz", blurb: "One question per skill, one try, no feedback until you release results." },
    test: { label: "Test", word: "test", blurb: "One question per skill, one try, no feedback until results come out. Use it for quizzes too. A passcode is optional." },
    fix: { label: "Test corrections", word: "corrections", blurb: "Each student redoes only what they missed. Part of what they fix raises the test score." },
};
export const isTest = (t) => t === "quiz" || t === "test";
export const LEVEL_MIN = { 1: 1, 2: 1.5, 3: 2.5 };   // rough minutes per problem, for the builder's time estimate
// Dec 5: need 4 is the Required default saved in Eddie's DeltaMath account (spec 1.2). It only reaches NEW drafts:
// every saved assignment keeps the need it was made with (its opts.need is saved and sent to students).
export const DEFAULTS = { need: 4, tries: 2, cap: 0, example: true, stuck: true, pass: "", release: "none", shuffle: true, lock: false, back: 0.5, penalty: 0 };

/* ---------- Dec 5: settings from the DeltaMath + Magma audit (assignments-build-spec-2026-12-04) ----------
   Penalty: DeltaMath's list, without "Back to Zero" (Eddie, Dec 5). Results shown: DeltaMath's list, without "After each
   question" (that needs the answer key on the student's device during a test). Solutions shown: DeltaMath's four.
   New tests and corrections get the spec's defaults (3.4); old ones keep what they were made with. */
export const PENALTIES = [0, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5];
const H = 3600e3;
export const SHOWN = [
    { v: "done", label: "At test completion", after: null }, { v: "due", label: "After due date", after: 0 }, { v: "none", label: "Not for now (you release them)", after: null },
    { v: "2h", label: "2 hours after due", after: 2 * H }, { v: "6h", label: "6 hours after due", after: 6 * H }, { v: "12h", label: "12 hours after due", after: 12 * H },
    { v: "1d", label: "1 day after due", after: 24 * H }, { v: "2d", label: "2 days after due", after: 48 * H }, { v: "3d", label: "3 days after due", after: 72 * H }, { v: "1w", label: "1 week after due", after: 168 * H },
];
export const SOLUTIONS = [{ v: "yes", label: "Yes (with results)" }, { v: "wrong", label: "On incorrect only" }, { v: "right", label: "On correct only" }, { v: "no", label: "No" }];
export const TEST_NEW = { shown: "done", sol: "yes", pts: 10 };   // spec 3.4: Results Shown at test completion, Solutions Yes, 10 points a question
export const FIX_NEW = { fixNeed: 4, back: 0.5 };                  // spec 3.4: Correction Required 4, Credit Back 50%
/* Dec 5 (spec section 4, item 9: Magma's per-assignment calculator, not DeltaMath's class-level one). Off unless the
   teacher turns it on for that assignment: the spec gives no default, so nothing changes for assignments made before. */
/* Dec 5 (spec 3.6: Magma's START / PAUSE / END, Freeze student screens, Pace students). Not Hide results: tests already
   show nothing until released, and practice needs right or wrong to work (tries, mastery).
   def.live, set from the results page for one period while a class works on it; null when live controls are off.
     per   the period it is for (other periods carry on as normal)
     st    "wait" (not started yet) · "go" · "pause" · "end"
     fz    screens frozen (the work stays in view but can't be touched)
     pace  how far students may go: tests, the first `pace` questions; practice, the first `pace` skills (0 = no limit)
     ended (Dec 10, test audit #9) other periods whose session was ended: they stay on "Class is over" while the teacher
           runs another period, until the teacher runs that period again or turns live off there
   Students' pages follow it on the same listener they already have on asg/{code}; nothing else is read. */
export const LIVE_STATES = ["wait", "go", "pause", "end"];
export function liveClean(l) {
    if (!l || typeof l !== "object" || !l.per || !LIVE_STATES.includes(l.st)) return null;
    const per = String(l.per).slice(0, 12), out = { per, st: l.st, fz: !!l.fz, pace: Math.max(0, Math.min(200, Math.floor(+l.pace || 0))), at: +l.at || 0 };
    const ended = Array.isArray(l.ended) ? [...new Set(l.ended.map((p) => String(p).slice(0, 12)))].filter((p) => p && p !== per).slice(0, 12) : [];
    if (ended.length) out.ended = ended;
    return out;
}
/** Dec 10 (test audit #9): the next live state when the teacher taps a control for period `per` (patch null = Turn off
    live for it). A period whose session was ended stays ended when the teacher moves on to another period. */
export function liveNext(cur, per, patch, now = Date.now()) {
    const L = liveClean(cur), mine = L && L.per === per ? L : null, ended = new Set((L && L.ended) || []);
    // Turn off live for an ended period that isn't the one running: reopen just that period; the running one carries on
    if (patch === null && L && !mine) { ended.delete(per); return liveClean(Object.assign({}, L, { ended: [...ended] })); }
    if (L && L.per !== per && L.st === "end") ended.add(L.per);
    ended.delete(per);
    const rest = [...ended];
    if (patch === null) return rest.length ? liveClean({ per: rest[0], st: "end", at: now, ended: rest.slice(1) }) : null;
    return liveClean(Object.assign({}, mine || { per, st: "wait", fz: false, pace: 0 }, patch, { per, at: now, ended: rest }));
}
/** The live state for a student in period `per`, or null (no live controls for them). */
export const liveFor = (pub, per) => {
    const l = liveClean(pub && pub.live); if (!l || !per) return null;
    if (l.per === per) return l;
    return (l.ended || []).includes(per) ? { per, st: "end", fz: false, pace: 0, at: l.at } : null;
};
/** May a student open item j (test question in shown order, or practice skill) under this live state? */
export const livePaced = (l, j) => !l || !l.pace || j < l.pace;
export const CALCS = [{ v: "", label: "No calculator" }, { v: "basic", label: "Basic calculator" }, { v: "sci", label: "Scientific calculator" }];
export const calcOf = (o) => (o && (o.calc === "basic" || o.calc === "sci") ? o.calc : "");
/** Dec 15 (Eddie): a formula sheet students can open on this assignment (the sheets are in js/testTools.js). */
export const REFS = [{ v: "", label: "No formula sheet" }, { v: "g7", label: "Grade 7 formula sheet" }, { v: "g8", label: "Grade 8 formula sheet" }];
export const refOf = (o) => (o && (o.ref === "g7" || o.ref === "g8") ? o.ref : "");
/** Dec 11: a quiz or test's time limit in minutes (0 = no limit). */
export const TIME_LIMITS = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 75, 90];
export const timeLimit = (o) => { const m = Math.round(+(o && o.tl) || 0); return m > 0 && m <= 240 ? m : 0; };
export const WORK_NEW = { work: true };                            // spec 3.4/3.5: Show work on for new assignments (Magma's default)
export const PAPER_NEW = { fixNeed: 4, fixAdd: 2, back: 0.5 };     // spec 3.4: Correction Required 4, Add 2, Credit Back 50%
export const MAX_LOG = 600;        // attempts kept per student entry (the rules allow no more)

/* ---------- small helpers ---------- */
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/** A repeatable random stream from a text seed (mulberry32). */
export function rng(seed) {
    let a = hash(seed);
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffled(n, seed) { const r = rng(seed), a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** The seed for one student: the same on any Chromebook they use, so their problems don't change if they move. */
export const seedOf = (code, per, who) => code + "|" + per + "|" + who;
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
/** Dec 10 (test audit #13): 0.575 × 100 is 57.4999… in floating point, so 57.5% showed as 57%. Round the percent
    itself half up (to dp decimals) after trimming that floating-point dust. */
export const pctNum = (v, dp = 0) => { const k = 10 ** dp; return Math.round(+(v * 100 * k).toFixed(6)) / k; };
export const pct = (v) => (v == null || !isFinite(v) ? "–" : pctNum(v) + "%");
export const newCode = (rand = Math.random) => String(100000 + Math.floor(rand() * 900000));
export const validCode = (s) => /^[1-9]\d{5}$/.test(String(s || ""));
export const today = (d = new Date()) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);

/** One problem, from the standards bank, a question set clue, or a saved assignment: { id, std, q, a, al, ch, st, lvl }. */
const money = (s) => String(s == null ? "" : s).replace(/§/g, "$");   // the bank writes § for a dollar sign
export const ANS_MAX = 240;
export function cleanItem(x) {
    const clip = (s, n) => money(s).slice(0, n);
    const list = (v, n, m) => (Array.isArray(v) ? v.map((s) => clip(s, m).trim()).filter(Boolean).slice(0, n) : []);
    // Dec 5: choices and answers keep up to 240 characters (the bank's longest choice is 235). They were cut at 80,
    // so a long right choice no longer matched its answer and was marked wrong.
    const ch = list(x.ch || x.choices, 5, ANS_MAX);
    return { id: clip(x.id || "", 40), std: clip(x.std || "", 12), q: clip(x.q, 600), a: clip(x.a, ANS_MAX), al: list(x.al || x.also, 8, ANS_MAX),
        ch: ch.length >= 2 ? ch : [], st: list(x.st || x.steps, 4, 200), lvl: [1, 2, 3].includes(+x.lvl) ? +x.lvl : 2 };
}
/** Is this typed answer right for this problem? Multiple choice compares the choice; everything else uses the game checker. */
export function isRight(item, typed) {
    const t = String(typed == null ? "" : typed).trim(); if (!t || !item) return false;
    if (item.ch && item.ch.length >= 2) { if (t === String(item.a).trim()) return true; if ((item.al || []).includes(t)) return true;
        // Dec 5: assignments made before then hold choices (and saved answers) cut at 80 characters. A cut answer still
        // counts when it is the start of the right answer and no other choice starts the same way.
        const cut = (s) => String(s).trim().slice(0, 80).trim(), a80 = cut(item.a);
        if (String(item.a).trim().length > 80 && t.length <= 80 && cut(t) === a80 && item.ch.filter((c) => cut(c) === a80).length <= 1) return true;
        // Dec 10 audit: a tapped choice that is another listed choice is wrong, even when it tidies up to the key ("5" for "x = 5")
        // (only when the key itself is one of the choices: a key typed differently from its choice still matches that choice)
        if (item.ch.some((c) => String(c).trim() === String(item.a).trim()) && item.ch.some((c) => String(c).trim() === t)) return false;
        return sameAnswer(t, item.a, item.al, undefined, item.ch); }   // Dec 4: a tapped wrong choice is wrong, whatever else it looks like
    return sameAnswer(t, item.a, item.al);
}
/** The answer box a problem wants on the student's page. */
export const boxOf = (item) => (item && item.ch && item.ch.length >= 2 ? "mc" : answerKind(item && item.a));
/** Worked steps for a problem (its own, else the automatic ones the games use). */
export const stepsOf = (item) => stepsFor({ q: item && item.q, st: item && item.st });

/* ---------- fresh numbers (Dec 4): problems built from templates, new numbers every time ----------
   A practice skill can carry gen: [template ids] and mix: "mix" (bank and fresh numbers take turns, the default),
   "fresh" (fresh numbers only) or "bank" (the bank only). A problem index from FRESH up is a fresh problem: the index
   says which template and which numbers, so the student's Chromebook and the teacher's page build the same problem.
   Each student starts from their own place (from their seed), so two students side by side get different numbers.
   Quizzes and tests (Dec 4, Phase 2): a question set to mix: "fresh" gives each student on the roster their own numbers.
   The teacher's page builds every student's problem and publishes only the question and choices (fq in the public doc);
   the templates never reach a student's device during a test, so the answers can't be worked out there. Everyone gets
   the same problem type on a question (fair), with different numbers. The bank is the default for tests. */
export const FRESH = 1e6;
export const isFresh = (i) => +i >= FRESH;
export const freshOn = (skill) => !!(skill && (skill.gen || []).length && skill.mix !== "bank" && !(skill.pin != null && skill.pin >= 0));
const built = new Map();
/** The problem at index i of a skill: from its pool, or built fresh from its templates. */
/** Dec 10: fresh problems are built on the device, so they skip cleanItem: turn the bank's § into $ here too (students
    saw "§20"). Answers still match either way (the checker reads § as $). */
function dollars(it) {
    if (!it) return it;
    const m = (v) => (typeof v === "string" ? money(v) : v), ml = (v) => (Array.isArray(v) ? v.map(m) : v);
    return Object.assign({}, it, { q: m(it.q), a: m(it.a), ch: ml(it.ch), st: ml(it.st), al: ml(it.al) });
}
export function itemAt(skill, i) {
    i = +i; if (!skill || !Number.isInteger(i) || i < 0) return null;
    if (i < FRESH) return (skill.pool || [])[i] || null;
    const g = skill.gen || []; if (!g.length) return null;
    const n = i - FRESH, tid = g[n % g.length], key = tid + "|" + (skill.k || "") + "|" + n;
    if (!built.has(key)) { if (built.size > 800) built.clear(); built.set(key, dollars(freshBuild(tid, (skill.k || "") + "|" + n))); }
    return built.get(key);
}
/** Where this student's fresh problems start: their own block of 1,000 indexes. */
const freshBase = (skill, seed) => FRESH + (hash(seed + "|" + (skill.k || "") + "|fresh") % 900000) * 1000;
/** A quiz or test question with fresh numbers (the teacher chose it; the bank is the default). */
export const testFreshOn = (skill) => !!(skill && (skill.gen || []).length && skill.mix === "fresh" && !(skill.pin != null && skill.pin >= 0));
/** The problem type every student gets on this question (the same for everyone, so it's fair): the teacher's pick (ft), else one from the skill. */
export function testFreshType(skill) {
    const g = (skill.gen || []).length || 1, ft = +skill.ft;
    return Number.isInteger(ft) && ft >= 0 && ft < g ? ft : hash((skill.k || "") + "|type") % g;
}
/** One rostered student's fresh problem on one test question: their own numbers, the question's problem type. */
export function testFreshIndex(code, per, ni, skill) {
    const g = (skill.gen || []).length; if (!g || !(ni >= 0)) return -1;
    return FRESH + (hash(code + "|" + per + "|#" + ni + "|" + (skill.k || "") + "|q") % 800000) * g + testFreshType(skill);
}
/** Each rostered student's fresh questions, built on the teacher's page: { "per|ni": { "<k>": { i, q, ch, b } } }. No answers. */
export function freshQuestions(def, names) {
    const out = {}, ks = (def.skills || []).map((sk, k) => (testFreshOn(sk) ? k : -1)).filter((k) => k >= 0);
    if (!ks.length) return null;
    Object.entries(names || {}).forEach(([per, list]) => (list || []).forEach((nm, ni) => {
        if (!nm) return; const row = {};
        ks.forEach((k) => { const sk = def.skills[k], i = testFreshIndex(def.code, per, ni, sk), it = itemAt(sk, i); if (it) row[k] = { i, q: it.q, ch: it.ch || [], b: boxOf(it) }; });
        out[per + "|" + ni] = row;
    }));
    if (JSON.stringify(out).length > 700000) throw Object.assign(new Error("too many fresh questions"), { code: "too-big" });
    return out;
}
/** The template a fresh problem came from (its name, for the teacher's page). */
export const freshName = (skill, i) => { const it = isFresh(i) ? itemAt(skill, i) : null, t = it && freshTemplate(it.t); return t ? t.name : ""; };

/* ---------- the builder ---------- */
/** Minutes a student would likely spend: practice counts N problems a skill plus a few misses; a test, one each. */
export function estimateMins(def) {
    const o = Object.assign({}, DEFAULTS, def.opts || {});
    const per = (sk) => { const p = sk.pool || []; const lv = p.length ? p.reduce((s, x) => s + (LEVEL_MIN[x.lvl] || 1.5), 0) / p.length : 1.5; return lv; };
    const total = (def.skills || []).reduce((s, sk) => s + (def.type === "practice" ? (sk.need || o.need) * 1.3 : 1) * per(sk), 0);
    return Math.max(1, Math.round(total));
}
/** What a student's device may read: the title, the names to pick from and the problems.
    Practice and corrections carry the key (instant feedback needs it on the device). Quizzes and tests never do. */
/** Dec 9 (Eddie): test corrections made ahead of time, with the test. Their public doc carries no key and no templates;
    each student's own missed questions (with the key) go to asg/{code}/r/{guest} once the teacher's page has graded
    their test, so a period still taking the test never has the answers. */
export const fixAhead = (def) => !!(def && def.type === "fix" && def.fix && def.fix.auto);
/** Dec 22 (phase 3 of the student screens audit): Show work is on for the assignment, and the teacher can turn it off for
    one question (nk: 1), like "Is √50 rational?". Works on the teacher's copy and on what a student's page gets. */
export const needsWork = (def, sk) => !!(def && def.opts && def.opts.work) && !(sk && sk.nk);
/** One skill as a student's device sees it. keyed: with the answers, steps and fresh-number templates. */
function skillPub(def, sk, keyed) {
    const o = Object.assign({}, DEFAULTS, def.opts || {});
    const item = (x) => { const it = { q: x.q, ch: x.ch && x.ch.length >= 2 ? x.ch : [], b: boxOf(x) }; if (keyed) { it.a = x.a; it.al = x.al || []; it.st = stepsOf(x); } return it; };
    return { k: sk.k, name: clip(sk.name, 80), std: sk.std || "", need: sk.need || o.need, w: sk.w || 1, pin: sk.pin != null && sk.pin >= 0 ? sk.pin : -1, pool: (sk.pool || []).map(item), ...(isTest(def.type) && isBonus(sk) ? { bx: 1 } : {}), ...(sk.nk ? { nk: 1 } : {}),
        gen: keyed && ((def.type === "practice" && sk.mix !== "bank") || def.type === "fix") ? (sk.gen || []).slice(0, 40) : [], mix: sk.mix === "fresh" ? "fresh" : "mix" };
}
/** A student's own corrections, for corrections made ahead: the questions they missed (their exact problem first),
    their test grade, and just those skills with the key. mine: one entry of missedByStudent, or null (nothing missed). */
export function fixDoc(def, mine, now = Date.now(), hold = 0) {
    if (!mine) return { q: [], i: [], at: now };
    const sk = {}; mine.q.forEach((k) => { if (def.skills[k]) sk[k] = skillPub(def, def.skills[k], true); });
    const out = { q: mine.q.slice(), i: mine.i.slice(), g: mine.g, of: mine.of, sk, at: now };
    if (Array.isArray(mine.n)) out.n = mine.n.slice();
    if (Array.isArray(mine.y)) out.y = mine.y.map((v) => clip(String(v || ""), 60));
    if (Array.isArray(mine.l)) out.l = mine.l.slice();   // Dec 10 audit: the student's page works out the same new test grade as the teacher's (winBack)
    if (hold) out.h = hold;
    return out;
}
/** Dec 10 (audit, batch 1): a student's corrections made ahead go to their device only once their test result is
    released (Results shown), so corrections never tell a score or which questions were wrong before results do. */
export const fixReady = (test, r, now = Date.now()) => releaseDue(test, r, now) || (!!test.rel && test.rel !== "none");
/** While the test's solutions are held (an early period can't pass answers on), corrections still say right or not
    yet, but show no worked steps, answer or "Still stuck?". 1 = until the test is closed; a time = until then; 0 = off. */
export const fixHold = (test, now = Date.now()) => (solHeld(test, now) ? (+test.due > now ? +test.due : 1)
    : shownOf(test) === "none" && test.rel === "score" ? 1 : 0);   // Dec 10 audit: "Release scores" (not answers) holds them too, until "Release answers too"
export const fixHeld = (res, now = Date.now()) => !!(res && res.h && (res.h === 1 || +res.h > now));
/** Dec 16 (Eddie, student data safety): a code's public doc keeps its name list only while it is open. Anyone with the
    6-digit code can read that doc, and nobody needs to pick a name once it is closed. Same periods, empty lists, so
    pages that only need which periods it is for (Student view) still work. Reopening puts the names back. */
export function hideNames(names) { const out = {}; Object.keys(names || {}).forEach((p) => { out[p] = []; }); return out; }
/** The name list a code's public doc should carry for this status. */
export const namesWhile = (status, names) => (status === "open" ? (names || {}) : hideNames(names));
export function publicDoc(def, names, owner) {
    const o = Object.assign({}, DEFAULTS, def.opts || {}), keyed = !isTest(def.type) && !fixAhead(def), ahead = fixAhead(def);
    return {
        owner, kind: "asg", v: 1, title: clip(def.title, 80), type: def.type, status: def.status === "open" ? "open" : "closed",
        // Dec 5: "due" is when answers stop (the rules read it when lock is on): the last late date if there are late dates.
        // due0 is the real due time, late the late dates (the student's page shows them and its own score with them).
        due: o.lock && def.due ? cutoffOf(def) : +def.due || 0, due0: +def.due || 0, late: lateTiers(def), lock: !!(o.lock && def.due), names: namesWhile(def.status === "open" ? "open" : "closed", names), one: !!(def.only || def.grp || isPick(def)),
        opts: { need: o.need, tries: o.tries, cap: o.cap, example: !!o.example, stuck: !!o.stuck, shuffle: !!o.shuffle, back: o.back, work: !!o.work, calc: calcOf(o), ref: refOf(o), mult: !!o.mult, fs: o.fs !== false && !isPaper(def), penalty: penaltyOf(o), fixNeed: def.type === "fix" ? fixNeed(def) : 1, fixAdd: fixAdd(def),
            pass: o.pass ? String(hash("ab|" + def.code + "|" + String(o.pass).trim().toLowerCase())) : "",
            // Dec 11 (Eddie): a quiz or test's time limit in minutes (0 = none) and what happens when it runs out
            tl: isTest(def.type) ? timeLimit(o) : 0, te: isTest(def.type) && timeLimit(o) && o.tlEnd === "go" ? "go" : "turn" },
        rel: isTest(def.type) ? (def.rel || "none") : "", live: liveClean(def.live),
        skills: (def.skills || []).map((sk) => skillPub(def, sk, keyed)),
        fix: def.type === "fix" ? (ahead ? { auto: 1, test: def.fix.test || "" } : noAnswers(def.fix || {})) : null,
        fx: isTest(def.type) && def.fixCode ? String(def.fixCode) : "",
        paper: isPaper(def) ? { qs: def.paper.qs.map((q) => Object.assign({ pts: +q.pts || 0, std: q.std || "", k: q.bx ? -1 : paperSkill(def, q) }, q.bx ? { bx: 1 } : {})), le: def.paper.le === "earned" ? "earned" : "lost", pov: {} } : null,   // Dec 10 (#10): the teacher's fixes go to each student's own doc (privDoc)
        fq: isTest(def.type) ? freshQuestions(def, names) : null,
        at: Date.now(),
    };
}
/** Button-made corrections keep on the public doc only what a student needs to start: which questions (q), which problem
    (i) and the number it had on their test (n). Dec 10 (#15): no test answers. Dec 10 (#10): no test grade or points
    either (g, of, l): those go to each student's own doc (privDoc), so classmates can't read them.
    Dec 10 (audit #4): once a student's own doc has reached one of their Chromebooks (fix.pv[key], set by the teacher's
    page), the public doc keeps only a 1 for them: which questions they missed is in their own doc too, so classmates
    can't see it. A student with no Chromebook reached yet (a result from paper or another app) keeps q/i/n here, so
    they can start before the teacher's page has sent anything. */
const PUB_WHO = ["q", "i", "n"];
function noAnswers(fix) {
    if (!fix.who) return fix;
    const pv = fix.pv || {}, who = {};
    Object.entries(fix.who).forEach(([k, v]) => { if (v && typeof v === "object") { if (pv[k]) { who[k] = 1; return; } const c = {}; PUB_WHO.forEach((f) => { if (v[f] !== undefined) c[f] = v[f]; }); who[k] = c; } else who[k] = v; });
    const out = Object.assign({}, fix, { who }); delete out.pv; return out;
}
/** Dec 10 (#10): one student's own doc (asg/{code}/r/{guest}) for corrections made with the button or for a paper test:
    their test grade (button-made), or the teacher's fix of the numbers they typed (paper; null = their own numbers).
    Only that student and the teacher can read it. Not for corrections made with the test (fixDoc does those). */
export function privDoc(def, key, r) {   // Dec 17: r (the student's row) finds a fix saved by name
    if (isPaper(def)) { const p = r ? markOf(def.pov, r) : (def.pov || {})[key]; return { pov: p && typeof p === "object" ? { t: p.t, q: Array.isArray(p.q) ? p.q.slice() : [] } : null }; }
    const m = ((def.fix || {}).who || {})[key];
    const arr = (f) => (m && Array.isArray(m[f]) ? m[f].slice() : null);
    // l: Dec 10 audit (same grade as the teacher's). q, i, n: Dec 10 audit #4 (which questions they missed, kept off the public doc)
    return { g: m && m.g != null ? m.g : null, of: m && m.of != null ? m.of : null, l: arr("l"), q: arr("q") || [], i: arr("i") || [], n: arr("n") || [] };
}
/** Does this assignment hand out privDoc? */
export const usesPriv = (def) => !!(def && def.type === "fix" && !fixAhead(def));
/** Dec 10 (audit #4): a student's list on button-made corrections: their own doc when it has one, else the public doc's
    entry (from before, or not sent to them yet). null = not on the list; 1 = on it, own doc not here yet. */
export function fixMine(A, res, key) {
    if (res && Array.isArray(res.q) && res.q.length) return { q: res.q, i: Array.isArray(res.i) ? res.i : [], n: Array.isArray(res.n) ? res.n : [] };
    const pub = ((A && A.fix) || {}).who ? A.fix.who[key] : null;
    if (pub && typeof pub === "object" && Array.isArray(pub.q)) return pub;
    return pub ? 1 : null;
}
/* ---------- Dec 10 (#15): "What went wrong?" before a corrections question ----------
   The student names what went wrong on the test and what they'll do next time, before their first try. It is kept in
   their entry's ans as "w<question>": { c: a WHY code, t: their sentence, at } (ans already holds a student's own
   answers, so no change to the database rules). */
export const WHY = [
    { c: "sign", t: "I mixed up a sign" }, { c: "op", t: "I used the wrong operation" }, { c: "slip", t: "I made a math slip" },
    { c: "read", t: "I misread the question" }, { c: "start", t: "I didn't know how to start" }, { c: "other", t: "Something else" },
];
export const WHY_MIN_WORDS = 4, WHY_MAX = 140;
export const whyKey = (k) => "w" + k;
export const whyText = (c) => (WHY.find((x) => x.c === c) || {}).t || "";
/** Is a "What went wrong?" answer complete? c must be a listed reason; t needs 4+ words with letters in them. */
export function whyOk(c, t) {
    if (!WHY.some((x) => x.c === c)) return false;
    return String(t || "").trim().split(/\s+/).filter((w) => /[a-z]/i.test(w)).length >= WHY_MIN_WORDS;
}
/** A student's "What went wrong?" for question k, or null. */
export const whyOf = (ans, k) => { const w = (ans || {})[whyKey(k)]; return w && typeof w === "object" && WHY.some((x) => x.c === w.c) ? w : null; };
/** The teacher's tally for corrections: per question, how many chose each reason, and each student's sentence. */
export function whyTally(rows, nQ) {
    const out = [];
    for (let k = 0; k < nQ; k++) {
        const n = {}, said = [];
        (rows || []).forEach((r) => { const w = whyOf(r.ans, k); if (!w) return; n[w.c] = (n[w.c] || 0) + 1; said.push({ nm: r.nm, c: w.c, t: clip(String(w.t || ""), WHY_MAX) }); });
        if (said.length) out.push({ k, n, said });
    }
    return out;
}
/* ---------- Dec 10 (#15 Phase 2): "Send back, show more work" ----------
   The teacher sends one corrections question back to a student with a note. It goes in the student's feedback doc
   (asg/{code}/f/{guest}, which already holds the teacher's notes) as sb: { "<question>": { t: note, at, off? } }.
   The student redoes it: one more right answer on a new problem after the send-back time clears it. Nothing is taken
   away: points already earned stay (scores only go up). off: the teacher took it back. */
export const SB_MAX = 200;
export const SB_DEFAULT = "Show every step on its own line, then check again.";
/** The latest send-back per question across a student's devices' feedback docs. */
export function mergeSb(docs) {
    const out = {};
    (docs || []).forEach((x) => Object.entries((x && x.sb) || {}).forEach(([k, v]) => {
        if (v && typeof v === "object" && +v.at > 0 && (!out[k] || +v.at > +out[k].at)) out[k] = v; }));
    return out;
}
/** Question k's send-back for one student, or null: { t, at, done } (done: when it was redone, or 0 = still waiting).
    check(i, y): is that answer right (the student's own key, or the teacher's private one). */
export function sentBack(sb, k, log, check) {
    const v = (sb || {})[k]; if (!v || typeof v !== "object" || v.off || !(+v.at > 0)) return null;
    const T = +v.at, hit = (log || []).find((x) => x && +x.k === +k && (+x.at || 0) > T && +x.o !== 3 && !!check(+x.i, x.y));
    return { t: clip(String(v.t || ""), SB_MAX), at: T, done: hit ? +hit.at : 0 };
}
export const passOk = (pub, code, typed) => !pub.opts.pass || String(hash("ab|" + code + "|" + String(typed || "").trim().toLowerCase())) === pub.opts.pass;

/* ---------- practice: mastery to a target ---------- */
/**
 * One skill's state for one student, from their attempts in order.
 * log entries: { k: skill index, i: pool index, y: typed, o: 1 right · 0 wrong · 3 viewed the solution, t: seconds }
 * check(i, y) says if an answer is right (the student's device uses the key it has; the teacher's page re-checks with
 * the private key, so a changed or forged "o" never earns credit).
 * Returns { runs: [{ i, tries, ok, viewed, ended }], right, served, cur (open run or null), mastered, capped, done }.
 */
export function skillState(skill, kIdx, log, opts, check, credit) {
    const o = Object.assign({}, DEFAULTS, opts || {}), need = skill.need || o.need, pen = penaltyOf(o);
    const mine = (log || []).filter((x) => x && +x.k === kIdx), runs = [];
    mine.forEach((x) => {
        let r = runs[runs.length - 1];
        if (!r || r.ended || r.i !== +x.i) { r = { i: +x.i, tries: [], ok: false, viewed: false, ended: false, secs: 0, at: 0 }; runs.push(r); }
        r.at = +x.at || 0;   // when the run's last entry happened (the end time once it has ended)
        if (+x.o === 3) { r.viewed = true; r.ended = true; return; }
        r.tries.push(String(x.y || "")); r.secs += Math.max(0, Math.min(900, +x.t || 0));
        const ok = check ? check(r.i, x.y) : +x.o === 1;
        if (ok) { r.ok = true; r.ended = true; }
        else if (r.tries.length >= triesFor(itemAt(skill, r.i), o)) r.ended = true;
    });
    // Dec 5 (spec 1.3): the score walks up 1 for a right problem and down by the penalty for a problem missed on every
    // try (never below 0; "Still stuck?" costs nothing). The grade is the HIGH score over Required, so a miss never lowers
    // the grade. Each rise in the high score earns the late credit of when it happened (spec 3.2). No penalty and no late
    // dates is exactly the old rule: grade = right / need. (How DeltaMath applies a penalty is our reading of its help
    // center: "Incorrect responses only affect the student's current Score".)
    let score = 0, high = 0, earned = 0, wrong = 0;
    runs.forEach((r) => {
        wrong += r.tries.length - (r.ok ? 1 : 0);
        if (!r.ended) return;
        if (r.ok) score += 1; else if (!r.viewed) score = Math.max(0, score - pen);
        if (score > high) { const up = Math.min(score, need) - Math.min(high, need); if (up > 0) earned += up * (credit ? credit(r.at) : 1); high = score; }
    });
    const right = runs.filter((r) => r.ok).length, served = runs.length, cur = runs.length && !runs[runs.length - 1].ended ? runs[runs.length - 1] : null;
    const mastered = high >= need, capped = !mastered && o.cap > 0 && served >= o.cap && !cur;
    // complete follows the high score (late or not); hitting Max Problems makes it 100% (spec 1.3: Required 3, high 2 → 67% grade, 100% complete)
    const grade = Math.min(1, earned / need), comp = capped ? 1 : Math.min(high, need) / need;
    return { runs, right, need, served, cur, mastered, capped, done: mastered || capped, score, high, wrong, grade, comp };
}
/** The penalty a miss costs (0 when off or unknown). */
export const penaltyOf = (o) => (PENALTIES.includes(+(o && o.penalty)) ? +o.penalty : 0);
/** Tries a problem allows: multiple choice gets 1 (guessing between 4 is not practice), others the teacher's number. */
export const triesFor = (item, o) => (item && item.ch && item.ch.length >= 2 ? 1 : Math.max(1, +(o || DEFAULTS).tries || 2));
/** The next problem in a skill: the student's own shuffled order, skipping ones already served; once the pool runs out,
    the ones they haven't got right come back. Never the same one twice in a row when there is another. */
export function nextProblem(skill, state, seed, shuffle = true) {
    const n = (skill.pool || []).length;
    if (skill.pin != null && skill.pin >= 0 && (skill.pin < n || isFresh(skill.pin))) {
        // corrections: the exact problem first, fresh or bank. With Correction Required 1 (before Dec 5) it is the only
        // one; with more, the rest come from the skill's pool and fresh numbers like practice.
        if (!((+skill.need || 1) > 1) || !state.runs.some((r) => r.i === skill.pin)) return skill.pin;
        return nextProblem(Object.assign({}, skill, { pin: -1 }), state, seed, shuffle);
    }
    if (freshOn(skill)) {
        // fresh numbers: always a new one (never a repeat). Mixed: the bank and fresh numbers take turns, and once
        // the bank's problems have all been served, fresh numbers carry on.
        const usedFresh = state.runs.filter((r) => isFresh(r.i)).map((r) => r.i), base = freshBase(skill, seed);
        const nextFresh = usedFresh.length ? Math.max(...usedFresh) + 1 : base;
        const usedBank = new Set(state.runs.filter((r) => !isFresh(r.i)).map((r) => r.i));
        if (skill.mix === "fresh" || !n || state.runs.length % 2 === 1 || usedBank.size >= n) return nextFresh;
    }
    if (!n) return -1;
    const order = shuffle ? shuffled(n, seed + "|" + skill.k) : Array.from({ length: n }, (_, i) => i);
    const used = new Set(state.runs.map((r) => r.i)), solved = new Set(state.runs.filter((r) => r.ok).map((r) => r.i));
    const last = state.runs.length ? state.runs[state.runs.length - 1].i : -1;
    const pick = (list) => list.find((i) => i !== last) ?? list[0];
    const fresh = order.filter((i) => !used.has(i)); if (fresh.length) return fresh[0];
    const again = order.filter((i) => !solved.has(i)); if (again.length) return pick(again);
    return pick(order);
}
/** A worked example for a skill: a problem the student won't be served first (the last one in their order). */
export function exampleFor(skill, seed, shuffle = true) {
    const n = (skill.pool || []).length; if (!n) return freshOn(skill) ? freshBase(skill, seed) + 999 : -1;   // fresh only: one kept back, never served
    const order = shuffle ? shuffled(n, seed + "|" + skill.k) : Array.from({ length: n }, (_, i) => i);
    return order[order.length - 1];
}
/** Grade and complete for practice: each skill's grade (high score over Required, with late credit) and complete, weighted. */
export function practiceScore(skills, log, opts, check, credit) {
    let w = 0, g = 0, c = 0; const parts = skills.map((sk, k) => {
        const s = skillState(sk, k, log, opts, check ? (i, y) => check(k, i, y) : null, credit), wt = +sk.w || 1;
        w += wt; g += wt * s.grade; c += wt * s.comp; return Object.assign(s, { k });
    });
    return { grade: w ? g / w : 0, complete: w ? c / w : 0, parts };
}

/* ---------- late dates (Dec 5, spec 1.2 and 3.2) ----------
   def.due is the due time; def.late is [{ at, pct }]: work finished after the due time and by a late date earns pct% of
   its credit; after the last late date it earns nothing (complete still counts). No late dates keeps the old rule:
   late work counts in full. The student's device stamps each answer with its own clock (at). */
export function lateTiers(def) {
    const due = +(def && (def.due0 || def.due)) || 0; if (!due) return [];
    return (Array.isArray(def.late) ? def.late : []).filter((x) => x && x.pct !== "" && x.pct != null && Number.isFinite(+x.pct) && +x.at > due)
        .map((x) => ({ at: +x.at, pct: Math.max(0, Math.min(100, Math.round(+x.pct))) })).sort((a, b) => a.at - b.at).slice(0, 5);
}
/** Dec 10 (test audit #8): when an answer was saved. The server's own time (st, set by Firestore when the save arrives)
    when there is one, so a Chromebook clock set back doesn't earn on-time credit; else the device's time (answers saved
    before Dec 10, and paper or other-app results). */
export function ansTime(a) {
    if (!a) return 0; const s = a.st;
    const ms = s ? (typeof s.toMillis === "function" ? s.toMillis() : s.seconds != null ? s.seconds * 1000 + Math.floor((+s.nanoseconds || 0) / 1e6) : +s || 0) : 0;
    return ms > 0 ? ms : (+a.at || 0);
}
/** credit(t): 1 on time (or with no time), the late tier's share after the due time, 0 after the last late date. */
export function creditOf(def) {
    const due = +(def && (def.due0 || def.due)) || 0, tiers = lateTiers(def);
    if (!due || !tiers.length) return () => 1;
    return (t) => { t = +t || 0; if (!t || t <= due) return 1; const x = tiers.find((y) => t <= y.at); return x ? x.pct / 100 : 0; };
}
/** When answers stop being taken (with "lock"): the last late date, else the due time. */
export const cutoffOf = (def) => { const t = lateTiers(def); return t.length ? t[t.length - 1].at : +def.due || 0; };

/* ---------- quizzes and tests ---------- */
/** The problem each question shows this student: the pinned one, else one picked from the pool with their seed. */
export function testItems(skills, seed, who) {
    return skills.map((sk) => {
        // a fresh-numbers question: a rostered student's own problem (a typed-in name gets the bank's)
        if (who && testFreshOn(sk) && who.ni >= 0) return testFreshIndex(who.code, who.per, who.ni, sk);
        const n = (sk.pool || []).length; if (!n) return -1; if (sk.pin != null && sk.pin >= 0 && sk.pin < n) return sk.pin; return Math.floor(rng(seed + "|t|" + sk.k)() * n);
    });
}
/** On the student's device: each question's problem index and what it shows (fresh ones from fq, no answer in them). */
export function testView(pub, per, ni, seed) {
    const mine = (pub.fq || {})[per + "|" + ni] || {};
    return (pub.skills || []).map((sk, k) => {
        if (sk.mix === "fresh" && mine[k]) return { i: +mine[k].i, it: mine[k] };
        const n = (sk.pool || []).length; if (!n) return { i: -1, it: null };
        const i = sk.pin != null && sk.pin >= 0 && sk.pin < n ? sk.pin : Math.floor(rng(seed + "|t|" + sk.k)() * n);
        return { i, it: sk.pool[i] };
    });
}
/** The problem index each question showed one student (their answer's, or their seed's pick for a blank). */
export function shownFor(def, r) {
    const si = seedNi(r), seedPick = testItems(def.skills, seedOf(def.code, r.per, si >= 0 ? "#" + si : String(r.nm).toLowerCase()), { code: def.code, per: r.per, ni: si });
    // a fresh question is always the one built for this student (never the index their device sent)
    return def.skills.map((sk, k) => { const a = (r.ans || {})[k]; return testFreshOn(sk) && si >= 0 ? seedPick[k] : a && +a.i >= 0 ? +a.i : seedPick[k]; });
}
/** The order the questions show in (shuffled per student when the teacher asks). */
export const testOrder = (n, seed, shuffle) => (shuffle ? shuffled(n, seed + "|order") : Array.from({ length: n }, (_, i) => i));
/** Score a turned-in test with the private key. ans: { "<q>": { i, y, at } }.
    Dec 5: a late answer earns its late credit; ov is the teacher's points for a question ({ "<q>": pts }, spec 1.4
    manual override). A question never adds more than its Points to the grade (spec 1.5: the "20/10" row — an
    INFERENCE from DeltaMath's data table, not stated on screen). */
/* Dec 11 (Eddie): bonus questions on a quiz or test (sk.bx). A right one adds its Points; it never adds to the total, so a
   wrong or blank one costs nothing. The grade stops at 100% (Eddie: "b"). Not for practice, corrections or paper. */
export const isBonus = (sk) => !!(sk && sk.bx);
/** A quiz or test's total points: the regular questions only. */
export const testTotal = (skills) => (skills || []).reduce((s, sk) => s + (isBonus(sk) ? 0 : +sk.w || 1), 0);
/** Bonus points a quiz or test can add. */
export const bonusTotal = (skills) => (skills || []).reduce((s, sk) => s + (isBonus(sk) ? +sk.w || 1 : 0), 0);
export function testScore(skills, ans, check, credit, ov) {
    let w = 0, got = 0, bonus = 0, answered = 0; const parts = skills.map((sk, k) => {
        const a = (ans || {})[k], wt = +sk.w || 1, y = a ? String(a.y || "") : "", ok = !!(a && y && check(k, +a.i, y));
        const set = ov && ov[k] != null && ov[k] !== "" && Number.isFinite(+ov[k]) ? Math.max(0, Math.min(wt, +ov[k])) : null;
        const pts = set != null ? set : ok ? wt * (credit ? credit(ansTime(a)) : 1) : 0;
        const bx = isBonus(sk);
        if (bx) bonus += pts; else { w += wt; got += pts; } if (y) answered++;
        return Object.assign({ i: a ? +a.i : -1, y, ok, w: wt, pts: Math.round(pts * 100) / 100, ov: set != null }, bx ? { bx: 1 } : {});
    });
    // points: the regular questions; bonus: what bonus questions added; grade: both over the regular total, at most 100%
    const reg = skills.filter((sk) => !isBonus(sk)).length;
    return { grade: w ? Math.min(1, (got + bonus) / w) : 0, points: Math.round(got * 100) / 100, bonus: Math.round(bonus * 100) / 100, of: w,
        complete: reg ? skills.filter((sk, k) => !isBonus(sk) && parts[k].y).length / reg : skills.length ? answered / skills.length : 0, parts };
}
/** Test corrections raise the test score by part of what was missed and then fixed: 70% with back 0.5 and every miss fixed is 85%. */
export function withCorrections(testGrade, fixedPts, totalPts, back) {
    if (testGrade == null) return null;
    const up = totalPts ? Math.max(0, fixedPts) / totalPts * (back == null ? DEFAULTS.back : back) : 0;
    return Math.min(1, testGrade + up);
}
/** Dec 5, spec 1.6 (checked by Eddie on 9 live rows): New Test = Test + Correction grade × (1 − Test) × Credit Back.
    Every grade is 0–1 here. With every miss fixed it is the same as withCorrections. */
export function newTestGrade(testGrade, fixGrade, back) {
    if (testGrade == null) return null;
    const b = back == null ? DEFAULTS.back : +back;
    return Math.min(1, testGrade + Math.max(0, Math.min(1, +fixGrade || 0)) * Math.max(0, 1 - testGrade) * b);
}

/* ---------- the teacher's results ---------- */
/**
 * Join the student entries (one per device) into one row per student.
 * entries: [{ id, data: { per, ni, nm, lg, ans, done, at } }]; names: { period: ["Ava R.", …] }.
 * Two devices that picked the same name are merged (their attempts in time order) and flagged.
 */
/** Dec 16 (Eddie: 5th period corrections showed Jaycob's work as Kenli's): a student's entry keeps the spot (ni) on the
    name list they picked from. When a name comes off the roster above them, every spot after it moves up one, so the
    teacher's page read each entry as the student one place up. An entry whose own name (nm) isn't at its spot any more
    is moved to the spot that name has now; sni keeps the spot it was picked at (their problems and order were built
    from it). A name not on the list now keeps its spot, as before. */
export function renumber(entries, names) {
    return (entries || []).map((e) => {
        const d = e && e.data; if (!d || !d.per || !Number.isInteger(+d.ni) || +d.ni < 0) return e;
        const nm = typeof d.nm === "string" ? d.nm.trim() : "", list = (names || {})[d.per] || [];
        if (!nm || String(list[+d.ni] || "").trim() === nm) return e;
        let j = list.findIndex((x) => String(x || "").trim() === nm);
        if (j < 0) j = list.findIndex((x) => String(x || "").trim().toLowerCase() === nm.toLowerCase());
        if (j < 0) return e;
        return Object.assign({}, e, { data: Object.assign({}, d, { ni: j, sni: +d.ni }) });
    });
}
/** The spot a row's problems and question order were built from (the spot they picked, before renumber moved it). */
export const seedNi = (r) => (r && Number.isInteger(r.sni) && r.sni >= 0 ? r.sni : r ? r.ni : -1);
/* Dec 17 (Eddie, 4th period: "whenever I change the order of the students, their score did not move with them. now the
   scores are paired up with the wrong student"). The teacher's marks for one student: points typed for a test question
   (def.ov), the numbers fixed on a paper test (def.pov), counted as turned in (def.tin). They were saved under the
   student's roster spot ("4th|#1"); after names moved on the Rosters page that spot was someone else's, so Ben's typed
   points showed on Cal. Now a mark is saved under the student's name ("4th|ben", the key a student off the roster always
   had) and read by name. A mark saved the old way is read at the spot the student picked the assignment from (seedNi):
   that is where the page saved it before any move. marksByName moves old marks to names once the students are known. */
const spotKey = (r) => (r && r.per && Number.isInteger(+r.ni) && +r.ni >= 0 ? r.per + "|#" + seedNi(r) : "");
export const markKey = (r) => { const nm = r && typeof r.nm === "string" ? r.nm.trim().toLowerCase() : ""; return r && r.per && nm ? r.per + "|" + nm : (r && r.key) || ""; };
/** This student's mark in a map (def.ov, def.pov, def.tin), saved by name or the old way. */
export function markOf(map, r) {
    if (!map || typeof map !== "object" || !r) return undefined;
    const nk = markKey(r); if (nk && map[nk] !== undefined) return map[nk];
    const old = spotKey(r); if (old) return map[old];
    return r.key ? map[r.key] : undefined;
}
/** The map with this student's mark set (v) or taken off (v == null), under their name; their old-way key goes. */
export function setMark(map, r, v) {
    const out = Object.assign({}, map && typeof map === "object" ? map : {}), nk = markKey(r), old = spotKey(r);
    if (old) delete out[old];
    if (v == null) delete out[nk]; else out[nk] = v;
    return out;
}
/** Move a def's old-way marks (saved under a roster spot) to the student's name. rows: the joined rows (joinEntries,
    after renumber). A spot only one student picked from goes to that student; otherwise it stays as it was. true = changed. */
export function marksByName(def, rows) {
    let any = false;
    ["ov", "pov", "tin"].forEach((f) => {
        const map = def && def[f]; if (!map || typeof map !== "object") return;
        let changed = false; const out = {};
        Object.entries(map).forEach(([k, v]) => { if (!/\|#\d+$/.test(k) && out[k] === undefined) out[k] = v; });
        Object.entries(map).forEach(([k, v]) => {
            const m = /^(.+)\|#(\d+)$/.exec(k); if (!m) return;
            const at = (rows || []).filter((r) => r && r.per === m[1] && r.ni >= 0 && seedNi(r) === +m[2] && markKey(r));
            const moved = at.filter((r) => Number.isInteger(r.sni) && r.sni === +m[2]);
            const own = at.length === 1 ? at[0] : moved.length === 1 ? moved[0] : null;
            if (!own) { out[k] = v; return; }
            changed = true; const nk = markKey(own); if (out[nk] === undefined) out[nk] = v;   // a mark already saved by name wins
        });
        if (changed) { def[f] = out; any = true; }
    });
    return any;
}
/** Dec 16: corrections lists made before renumber are keyed by the spot each student picked. moves: { oldKey: newKey }
    from the test's entries; a spot that two entries would send to different places is left where it is. */
export function whoMoves(entries) {
    const mv = {}, bad = new Set();
    (entries || []).forEach((e) => { const d = e && e.data; if (!d || !d.per || !Number.isInteger(d.sni) || !(d.ni >= 0)) return;
        const from = d.per + "|#" + d.sni, to = d.per + "|#" + d.ni; if (mv[from] && mv[from] !== to) bad.add(from); else mv[from] = to; });
    bad.forEach((k) => delete mv[k]);
    return mv;
}
export function rekeyWho(who, moves) {
    const out = {}, mv = moves || {};
    Object.keys(who || {}).forEach((k) => { if (!mv[k]) out[k] = who[k]; });
    Object.keys(who || {}).forEach((k) => { if (mv[k]) out[mv[k]] = who[k]; });
    return out;
}
export function joinEntries(entries, names, opts) {
    const by = new Map(), test = !!(opts && opts.test);
    const who = (d) => {
        if (!d || !d.per) return null;
        const list = (names || {})[d.per] || [], ni = Number.isInteger(+d.ni) && +d.ni >= 0 && +d.ni < list.length ? +d.ni : -1;
        const nm = ni >= 0 ? list[ni] : clip(d.nm, 24).trim(); if (!nm) return null;
        return { ni, nm, key: d.per + "|" + (ni >= 0 ? "#" + ni : nm.toLowerCase()) };
    };
    /* Dec 10 (audit, batch 1): on a test, once a student turns it in on one device, an answer saved after that from any
       device (a second Chromebook, an incognito window, someone picking their name) doesn't count. Answers saved before
       the turn-in still count, so a student whose Chromebook died can finish on another one. Results brought in from
       paper or another app (ids "ext-…", see extTest.js) are never cut. cut: key -> the first turn-in time. */
    const cut = new Map();
    if (test) (entries || []).forEach(({ id, data: d }) => {
        const w = who(d); if (!w || !d.done || !(+d.sub > 0) || String(id || "").startsWith("ext-")) return;
        cut.set(w.key, Math.min(cut.get(w.key) || Infinity, +d.sub));
    });
    (entries || []).forEach(({ id, data: d }) => {
        const w = who(d); if (!w) return;
        const { ni, nm, key } = w, T = String(id || "").startsWith("ext-") ? 0 : cut.get(key) || 0;
        if (!by.has(key)) by.set(key, { key, per: d.per, ni, nm, ids: [], lg: [], ans: {}, done: false, at: 0, sub: 0, cutN: 0 });
        const r = by.get(key); r.ids.push(id);
        if (ni >= 0 && Number.isInteger(d.sni) && r.sni == null) r.sni = d.sni;   // Dec 16: the spot they picked (renumber)
        (Array.isArray(d.lg) ? d.lg : []).forEach((x) => r.lg.push(Object.assign({ dev: id }, x)));
        Object.entries(d.ans || {}).forEach(([q, a]) => {
            if (a && T && (+a.at || 0) > T) { r.cutN++; return; }   // the turning-in device saves its last answer before sub is set
            const cur = r.ans[q]; if (a && (!cur || (+a.at || 0) >= (+cur.at || 0))) r.ans[q] = a; });
        r.done = r.done || !!d.done; r.at = Math.max(r.at, +d.at || 0); r.sub = Math.max(r.sub, +d.sub || 0);
        if (typeof d.fs === "string" && d.fs) (r.fsl || (r.fsl = [])).push(d.fs);   // Dec 15: times out of full screen, per device (js/fsCount.js)
    });
    const rows = [...by.values()];
    rows.forEach((r) => { if (r.ids.length > 1) r.lg.sort((a, b) => (+a.at || 0) - (+b.at || 0)); r.devices = r.ids.length; });
    return rows;
}
/** The key check the teacher's page uses: the private pool, plus any answer the teacher counted. */
export const keyCheck = (def) => (k, i, y) => { const sk = def.skills[k], it = sk && (isFresh(i) && isTest(def.type) ? null : itemAt(sk, i)); return !!(it && isRight(it, y)); };

/** Score every row of an assignment. Returns rows with { grade, complete, tries, missed, viewed, mins, per }. */
export function scoreRows(def, rows, extra = {}) {
    const check = keyCheck(def), o = Object.assign({}, DEFAULTS, def.opts || {}), credit = creditOf(def);
    return rows.map((r) => {
        const tries = r.lg.filter((x) => +x.o !== 3).length, viewed = r.lg.filter((x) => +x.o === 3).length;
        const secs = r.lg.reduce((s, x) => s + Math.max(0, Math.min(900, +x.t || 0)), 0);
        let s, chk = check;
        if (isTest(def.type)) {
            const shown = shownFor(def, r);
            s = testScore(def.skills, r.ans, (k, i, y) => (isFresh(i) ? i === shown[k] && testFreshOn(def.skills[k]) && isRight(itemAt(def.skills[k], i), y) : check(k, i, y)), credit, markOf(def.ov, r));
        } else if (isPaper(def)) {
            s = paperScore(def, r, check);
        } else if (def.type === "fix") {
            const mine = ((def.fix || {}).who || {})[r.key] || null;
            // corrections: a fresh problem counts only if it's the exact one this student missed on that question
            // with Correction Required over 1 (Dec 5), the problems after the exact one come from the pool or fresh numbers
            const own = (k, i) => !!mine && (mine.q.some((kk, j) => kk === k && +mine.i[j] === i) || (fixNeed(def) > 1 && mine.q.includes(k) && ((def.skills[k] || {}).gen || []).length > 0));
            chk = (k, i, y) => (isFresh(i) ? own(k, i) && isRight(itemAt(def.skills[k], i), y) : check(k, i, y));
            s = fixScore(def, mine, r.lg, chk);
        } else s = practiceScore(def.skills, r.lg, o, check, credit);
        const missed = r.lg.filter((x) => +x.o !== 3 && !chk(+x.k, +x.i, x.y)).length;
        return Object.assign({}, r, s, { tries, viewed, missed, mins: Math.round(secs / 6) / 10, started: tries + viewed > 0 || Object.keys(r.ans).length > 0 }, extra);
    });
}
/** Correction Required: how many right each missed question asks for. Corrections made before Dec 5 ask for 1. */
export const fixNeed = (def) => Math.max(1, Math.min(10, Math.round(+((def && def.opts) || {}).fixNeed || 1)));
/** Corrections: one "skill" per test question; a student works only the ones listed for them, needing Correction Required
    right each (the first is the exact problem they missed). Correction grade = the points-weighted average of those
    questions' grades; the new test grade uses newTestGrade (spec 1.6). "Add" is not used: each question is its own skill. */
export function fixScore(def, mine, log, check) {
    const qs = (mine && mine.q) || [], need = fixNeed(def), o = Object.assign({}, DEFAULTS, def.opts || {}, { need, cap: 0 });
    let fixed = 0, pts = 0, served = 0, w = 0, g = 0, c = 0; const credit = creditOf(def);
    const parts = qs.map((k) => {
        const sk = def.skills[k], wt = +(sk || {}).w || 1; const s = skillState(Object.assign({}, sk, { need }), k, log, o, (i, y) => check(k, i, y), credit);
        if (s.mastered) fixed++; pts += wt * s.grade; if (s.served) served++; w += wt; g += wt * s.grade; c += wt * s.comp;
        return Object.assign(s, { k });
    });
    const missedPts = w, grade = w ? g / w : 1, back = def.opts && def.opts.back;
    return { grade, complete: w ? c / w : 1, parts, fixed, fixedPts: pts, missedPts, before: mine ? mine.g : null,
        after: mine ? (Array.isArray(mine.l) && mine.l.length === qs.length && +mine.of > 0 ? winBack(mine, parts, back) : newTestGrade(mine.g, grade, back)) : null };
}
/** Dec 10 (test audit #4, #8): the new test grade from the points actually lost on each corrected question. With no late
    penalty and no hand-set scores this is exactly newTestGrade (spec 1.6); a right-but-late answer's lost points are not
    won back. Corrections made before Dec 10 have no l and keep newTestGrade. */
/** Dec 10 audit: the new test grade the student's page shows, worked out exactly as fixScore does for the teacher.
    mine: { g, of, l }; q: the question numbers in mine's order; gradeOf(k): that question's corrections grade (0–1);
    fixGrade: the whole corrections grade (used when there is no l, as before Dec 10). */
export function afterFor(mine, q, gradeOf, fixGrade, back) {
    if (!mine || mine.g == null) return null;
    if (Array.isArray(mine.l) && Array.isArray(q) && mine.l.length === q.length && +mine.of > 0) return winBack(mine, q.map((k) => ({ grade: gradeOf(k) })), back);
    return newTestGrade(mine.g, fixGrade, back);
}
export function winBack(mine, parts, back) {
    const b = back == null ? DEFAULTS.back : +back;
    const up = parts.reduce((s, x, j) => s + Math.max(0, Math.min(1, +x.grade || 0)) * Math.max(0, +mine.l[j] || 0), 0) / +mine.of;
    return Math.min(1, +mine.g + up * b);
}
/** Dec 10 (test audit #4): corrections made with the "Start test corrections" button keep each student's list from when
    they were made. When the teacher later changes a score (by hand or "Count it"), refresh the students already on it:
    old: the saved who; cur: missedByStudent now; rows: the test's scored rows. A student with nothing left to correct
    keeps an entry with no questions (their test grade still shows). Dec 10 audit: a student who turns the test in later
    (a makeup) is added too, once turned in; before, they were told "nothing to correct". */
export function liveWho(old, cur, rows) {
    const out = {};
    Object.keys(old || {}).forEach((key) => {
        const r = (rows || []).find((x) => x.key === key);
        out[key] = cur[key] ? cur[key] : r ? { q: [], i: [], g: Math.round(r.grade * 1e4) / 1e4, of: r.of, l: [] } : old[key];
    });
    Object.keys(cur || {}).forEach((key) => { if (out[key]) return; const r = (rows || []).find((x) => x.key === key); if (r && r.done) out[key] = cur[key]; });
    return out;
}
/* ---------- corrections for a paper test (Dec 5, spec 1.6 "Unlinked") ----------
   The teacher lists the test's questions (points and a standard each). Each student types their test score and the
   points they lost (or earned) on each question; the numbers must add up (spec: "a mismatch with the total shows a retry
   notice"). Each standard they lost points on becomes a skill to practice: Correction Required right for one missed
   question, plus Add for each more question on that standard (spec 1.6: Required 3, Add 2 → 3, 5, 7). The correction
   grade is the average of those skills' grades (spec 1.3) and New Test = Test + Correction × (1 − Test) × Credit Back.
   def.paper = { qs: [{ pts, std }], le: "lost" | "earned" }; def.pov = { "<row key>": { t, q: [..] } } (the teacher's fix
   of a student's entry). The student's numbers live in their entry's ans: t (score) and q0, q1, … */
export const isPaper = (def) => !!(def && def.type === "fix" && def.paper && Array.isArray(def.paper.qs));
export const fixAdd = (def) => Math.max(0, Math.min(10, Math.round(+((def && def.opts) || {}).fixAdd || 0)));
/* Dec 11 (Eddie, bonus Phase 2): a paper question can be a bonus (q.bx). Its points aren't in the total, the score may go
   past the total by what the student earned on it, the test grade stops at 100%, and it is never corrected. */
export const paperTotal = (def) => (def.paper.qs || []).reduce((s, q) => s + (q.bx ? 0 : Math.max(0, +q.pts || 0)), 0);
export const paperBonus = (def) => (def.paper.qs || []).reduce((s, q) => s + (q.bx ? Math.max(0, +q.pts || 0) : 0), 0);
/** Which skill a paper question's standard practices (-1 when none). */
export const paperSkill = (def, q) => (def.skills || []).findIndex((sk) => sk.std && sk.std === q.std);
const numOf = (v) => { const t = String(v == null ? "" : v).trim(); return t === "" || !Number.isFinite(+t) ? null : +t; };
/** Check a student's numbers. vals are points lost (or earned, by def.paper.le) per question. */
export function paperCheck(def, score, vals) {
    const qs = def.paper.qs || [], total = paperTotal(def), bonus = paperBonus(def), earned = def.paper.le === "earned", lost = [];
    const sc = numOf(score); if (sc == null || sc < 0 || sc > total + bonus) return { ok: false, err: "score", lost: [] };
    let left = total;
    for (let j = 0; j < qs.length; j++) {
        const v = numOf((vals || [])[j]), pts = Math.max(0, +qs[j].pts || 0);
        if (v == null || v < 0 || v > pts) return { ok: false, err: "q", at: j, lost: [] };
        const l = earned ? pts - v : v;
        if (qs[j].bx) { left += pts - l; lost.push(0); } else { left -= l; lost.push(l); }   // a bonus adds what was earned; nothing on it is "lost"
    }
    if (Math.abs(left - sc) > 0.01) return { ok: false, err: "total", lost, left };
    return { ok: true, err: "", lost, score: sc, total, T: total ? Math.min(1, sc / total) : 0 };
}
/** A student's entry: the teacher's fix if there is one, else what they typed. */
export function paperEntry(def, r) {
    const pov = markOf(def.pov || (def.paper && def.paper.pov), r);   // Dec 17: by name
    if (pov) return Object.assign(paperCheck(def, pov.t, pov.q), { by: "teacher", t: pov.t, q: pov.q });
    const a = r.ans || {}, get = (k) => (a[k] && a[k].y != null ? a[k].y : "");
    if (!a.t) return { ok: false, err: "none", by: "", lost: [] };
    const q = (def.paper.qs || []).map((_, j) => get("q" + j));
    return Object.assign(paperCheck(def, get("t"), q), { by: "student", t: get("t"), q });
}
/** The skills to practice and how many right each needs: [{ k, n (questions missed), need }]. */
export function paperPlan(def, lost) {
    const by = new Map();
    (def.paper.qs || []).forEach((q, j) => { const k = paperSkill(def, q); if (k < 0 || !(lost[j] > 0)) return; by.set(k, (by.get(k) || 0) + 1); });
    const need = fixNeed(def), add = fixAdd(def);
    return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([k, n]) => ({ k, n, need: Math.min(30, need + add * (n - 1)) }));
}
/** Dec 11 (Eddie): what a paper-test student practices; nothing when their test is already 100% (a bonus can do that). */
export const paperPlanFor = (def, e) => (e && e.ok && e.T < 1 ? paperPlan(def, e.lost) : []);
/** Score one student's paper-test corrections. */
export function paperScore(def, r, check) {
    const e = paperEntry(def, r);
    if (!e.ok) return { grade: 0, complete: 0, parts: [], fixed: 0, before: null, after: null, paper: e };
    const o = Object.assign({}, DEFAULTS, def.opts || {}, { cap: 0 }), credit = creditOf(def), plan = paperPlanFor(def, e);
    const parts = plan.map((p) => Object.assign(skillState(Object.assign({}, def.skills[p.k], { need: p.need }), p.k, r.lg, o, (i, y) => check(p.k, i, y), credit), { k: p.k, n: p.n }));
    const G = parts.length ? parts.reduce((s, x) => s + x.grade, 0) / parts.length : 1;
    const comp = parts.length ? parts.reduce((s, x) => s + x.comp, 0) / parts.length : 1;
    return { grade: G, complete: comp, parts, fixed: parts.filter((x) => x.mastered).length, before: e.T, after: newTestGrade(e.T, G, def.opts && def.opts.back), paper: e };
}

/** For test corrections: which questions each student missed, with the exact problem they saw. */
export function missedByStudent(def, scored) {
    const who = {};
    scored.forEach((r) => {
        if (!r.done && !Object.keys(r.ans).length) return;
        // Dec 10 (test audit #4): a score the teacher set by hand decides it. Full points: nothing to correct. Less than
        // full on a right answer: it can be corrected. Otherwise a wrong or blank answer is missed (a right answer that
        // lost points for being late is not: there is nothing to fix).
        // Dec 11: a missed bonus question has nothing to win back, so it isn't in corrections
        // Dec 11 (Eddie: "skip corrections for students at 100%"): a bonus that brings the test to 100% leaves nothing to win back
        if (r.grade >= 1) return;
        const miss = r.parts.map((x, k) => (!x.bx && (x.ov ? x.pts < x.w : !x.ok) ? k : -1)).filter((k) => k >= 0); if (!miss.length) return;
        // A blank question gets the problem that student was shown (their own seed), so it is the same one.
        const shown = shownFor(def, r);
        // l: the points lost on each missed question. Corrections win back part of those, not points lost for lateness (#8).
        // n (Dec 10, test audit #12): the number each question had on this student's test (it may have been shuffled)
        // Dec 10 audit: a student who took it on paper (only paper/other-app results, ids "ext-…") had the printed order 1..n
        const onPaper = (r.ids || []).length > 0 && r.ids.every((id) => String(id).startsWith("ext-"));
        const order = onPaper ? def.skills.map((_, k) => k) : testOrder(def.skills.length, seedOf(def.code, r.per, seedNi(r) >= 0 ? "#" + seedNi(r) : String(r.nm || "").toLowerCase()), Object.assign({}, DEFAULTS, def.opts || {}).shuffle);
        who[r.key] = { q: miss, i: miss.map((k) => shown[k]), g: Math.round(r.grade * 1e4) / 1e4, of: r.of, l: miss.map((k) => Math.round((r.parts[k].w - r.parts[k].pts) * 100) / 100), n: miss.map((k) => order.indexOf(k) + 1),
            // y (Dec 10, #15): what they answered on the test, for "What went wrong?" (only on their own doc, never the public one)
            y: miss.map((k) => clip(String(((r.ans || {})[k] || {}).y || ""), 60)) };
    });
    return who;
}

/* ---------- Results Shown (Dec 5, spec 1.5) ----------
   There is no server, so the teacher's page writes a student's released result (asg/{code}/r/{guest}) when the time
   comes, while assign.html is open. opts.shown missing or "none" keeps the old way: the teacher's Release buttons. */
export const shownOf = (def) => { const v = ((def && def.opts) || {}).shown; return SHOWN.some((x) => x.v === v) ? v : "none"; };
/** Is this student's result due to be shown now? */
/** Dec 10 audit: has this student finished the test? Turned in, or answers saved and the teacher has closed the test
    (the student's page then shows the result too). Before, a student the bell caught before they tapped Turn in never
    got results or corrections. */
export const answered = (r) => Object.values((r && r.ans) || {}).some((a) => a && typeof a === "object" && String(a.y == null ? "" : a.y).trim() !== "");
export function finished(def, r, now = Date.now()) {
    if (!r) return false; if (r.done) return true;
    // Dec 16 (Eddie: a student "hasn't finished the test so it wont let her do the corrections"): she answered every
    // question days ago but never tapped Turn in, and the test was still open. The teacher can count one student as
    // turned in (def.tin, teacher's copy only) without closing the test for everyone.
    if (answered(r) && def && def.tin && markOf(def.tin, r)) return true;   // Dec 17: by name
    return answered(r) && !!def && def.status !== "open" && def.status !== "draft";
}
/** Dec 16: answers saved, never turned in, test still open (corrections and results wait for them). */
export const stuckOpen = (def, r) => !!r && !r.done && answered(r) && !finished(def, r);
export function releaseDue(def, r, now = Date.now()) {
    const v = shownOf(def); if (v === "none") return false;
    if (v === "done") return finished(def, r, now);
    const x = SHOWN.find((y) => y.v === v), due = +def.due || 0;
    return !!due && now >= due + x.after;
}
/** When the next timed release happens (for a timer on the teacher's page), or 0. */
export function nextRelease(def, now = Date.now()) {
    const v = shownOf(def), x = SHOWN.find((y) => y.v === v);
    if (v === "done") return def.due && +def.due > now ? +def.due : 0;   // Dec 5: the solutions come out at the due time
    if (!x || x.after == null || !def.due) return 0;
    const t = +def.due + x.after; return t > now ? t : 0;
}
/** Dec 5 (Eddie): with Results shown "At test completion", a student sees their score when they finish, and the
    solutions wait until the due time passes (or the test is closed), so an early period can't pass answers to a later one. */
export function solHeld(def, now = Date.now()) {
    if (shownOf(def) !== "done" || def.status === "closed") return false;
    return !def.due || now < +def.due;
}
/** One student's released result: points, and (by Solutions shown) each question with the key. rel: "score" | "answers". */
export function resultDoc(def, r, rel, now = Date.now()) {
    const res = { pts: r.points, of: r.of, at: now };
    if (r.bonus) res.bx = r.bonus;   // Dec 11: bonus points (the student's page adds them, at most 100%)
    if (r.withFix != null) res.fix = Math.round(r.withFix * 1e4) / 1e4;   // Dec 10 audit: the same rounding as the teacher's page and the gradebook
    let sol = rel === "answers" ? "yes" : rel === "score" ? "none" : (def.opts || {}).sol || "yes";
    if (rel == null && solHeld(def, now)) { sol = "none"; if (((def.opts || {}).sol || "yes") !== "no") res.later = 1; }
    if (sol !== "none") {
        const shown = shownFor(def, r);
        res.q = r.parts.map((x, k) => { const it = itemAt(def.skills[k], shown[k]), give = sol === "yes" || (sol === "wrong" && !x.ok) || (sol === "right" && x.ok);
            return Object.assign({ q: it ? it.q : "", y: x.y, ok: x.ok, a: it && give && sol !== "no" ? it.a : "" }, x.bx ? { bx: 1 } : {}); });
    }
    return res;
}

/* ---------- the heatmap (Dec 5, spec 2.2 and 3.6: Magma's colors) ----------
   One column per question (tests, corrections) or skill (practice), one row per student.
     g  green   right the first time (practice: Required reached with no misses)
     o  orange  right after misses (practice: reached after misses); n = misses
     r  red     still not right (practice: started, not reached); n = tries
     e  grey    not tried
     x  not this student's (corrections: a question they didn't miss)
   Each column has its % right (tests) or % reached (practice) among students who tried it, and "ace" when everyone
   who tried it got it (Magma's "Discussion opportunity"). The class average is the average grade of students who started. */
export function heatmap(def, scored, names) {
    const test = isTest(def.type), fix = def.type === "fix";
    const cols = def.skills.map((sk, k) => Object.assign({ k, label: test || (fix && !isPaper(def)) ? "Q" + (k + 1) : sk.name, std: sk.std || "", tried: 0, good: 0 }, test && isBonus(sk) ? { bx: 1 } : {}));   // Dec 11: bx marks a bonus question
    const cell = (r, k) => {
        if (!r || !r.started) return { c: "e" };
        if (test) { const x = r.parts[k]; if (!x || !x.y) return { c: "e" }; return x.ov ? { c: x.pts >= x.w ? "g" : x.pts > 0 ? "o" : "r", pts: x.pts, w: x.w } : { c: x.ok ? "g" : "r", n: x.ok ? 0 : 1 }; }
        const x = fix ? r.parts.find((p) => p.k === k) : r.parts[k];
        if (!x) return { c: fix ? "x" : "e" }; if (!x.served) return { c: "e" };
        if (x.mastered) return x.wrong ? { c: "o", n: x.wrong } : { c: "g", n: 0 };
        return { c: "r", n: x.tries != null ? x.tries : x.runs.reduce((s, run) => s + run.tries.length, 0) };
    };
    const rows = [];
    Object.entries(names || {}).forEach(([per, list]) => (list || []).forEach((nm, ni) => { if (!nm) return; const r = scored.find((y) => y.per === per && y.ni === ni); rows.push({ per, ni, nm, r }); }));
    scored.filter((r) => r.ni < 0 && r.started).forEach((r) => rows.push({ per: r.per, ni: -1, nm: r.nm, r }));
    rows.forEach((row) => { row.cells = cols.map((c) => cell(row.r, c.k)); row.g = row.r && row.r.started ? (row.r.withFix != null ? row.r.withFix : row.r.grade) : null; row.bx = test && row.g != null ? +row.r.bonus || 0 : 0; });
    cols.forEach((c, j) => { rows.forEach((row) => { const x = row.cells[j]; if (x.c === "e" || x.c === "x") return; c.tried++; if (x.c === "g" || x.c === "o") c.good++; }); c.pct = c.tried ? c.good / c.tried : null; c.ace = c.tried > 0 && c.good === c.tried; });
    const gs = rows.filter((x) => x.g != null).map((x) => x.g);
    return { cols, rows, avg: gs.length ? gs.reduce((a, b) => a + b, 0) / gs.length : null };
}

/* ---------- follow-up groups (Dec 5, spec 2.5 and 3.1: Magma's follow-up trios) ----------
   Magma doesn't show the cutoffs it uses, so these are Anchor Board's, the same as ACAP readiness (Secure 80%+,
   Developing 50–79%, Not yet under 50%). The names are Eddie's to pick (he didn't want Challenge / Repetition /
   Fundamentals). A follow-up is an ordinary practice assignment for some students: made as a DRAFT, never assigned
   until the teacher taps Assign. Every group works the same standards; the problems differ by level:
     top  stretch problems (level 3)            mid  on-level problems (level 2)      low  on-ramp and on-level (1–2)
   (a group with no problems at its level gets the whole pool). def.grp = { band, from, who: { "<period>": [ni, …] } }. */
export const FOLLOW = [
    { v: "top", label: "Secure", min: 0.8, lv: [3], range: "80% and up" },
    { v: "mid", label: "Developing", min: 0.5, lv: [2], range: "50–79%" },
    { v: "low", label: "Not yet", min: 0, lv: [1, 2], range: "under 50%" },
];
export const followBand = (g) => FOLLOW.find((b) => g >= b.min - 1e-9) || FOLLOW[FOLLOW.length - 1];
/** Sort the students who started (on the class list) into the three groups by their grade (with corrections). */
export function followGroups(def, scored) {
    const out = FOLLOW.map((b) => Object.assign({}, b, { who: [] }));
    (scored || []).filter((r) => r.started && r.ni >= 0).forEach((r) => {
        const g = r.withFix != null ? r.withFix : r.grade; out.find((b) => b.v === followBand(g).v).who.push({ key: r.key, per: r.per, ni: r.ni, nm: r.nm, g });
    });
    out.forEach((b) => b.who.sort((x, y) => x.per.localeCompare(y.per) || x.ni - y.ni));
    return out;
}
/** A draft practice assignment for one group: the source's standards (one skill each), problems at the group's level. */
export function followDraft(def, band, id, now = Date.now()) {
    const b = FOLLOW.find((x) => x.v === band.v) || FOLLOW[2], seen = new Set(), skills = [];
    (def.skills || []).forEach((sk) => {
        const key = sk.std || sk.name; if (seen.has(key)) return; seen.add(key);
        const pool = (sk.pool || []).filter((x) => b.lv.includes(+x.lvl || 2));
        skills.push(Object.assign({ k: "f" + skills.length + "_" + id, name: sk.name, std: sk.std || "", w: 1, pin: -1, src: sk.src || "", pool: pool.length ? pool : (sk.pool || []).slice() },
            (sk.gen || []).length ? { gen: sk.gen.slice(), mix: (pool.length || (sk.pool || []).length) ? "mix" : "fresh" } : {}));
    });
    const who = {}; band.who.forEach((x) => { (who[x.per] = who[x.per] || []).push(x.ni); });
    return { id, at: now, title: clip(def.title, 60) + " · " + b.label, type: "practice", cls: def.cls, periods: Object.keys(who), skills,
        opts: Object.assign({}, DEFAULTS), due: 0, status: "draft", grp: { band: b.v, from: def.id, who } };
}
/** The class list a follow-up shows: only its group's names (blank lines keep everyone's place). */
export function followNames(def, rosterShort) {
    const out = {}; Object.entries((def.grp && def.grp.who) || {}).forEach(([per, nis]) => { const list = rosterShort[per] || []; out[per] = list.map((n, i) => (nis.includes(i) ? n : "")); });
    return out;
}
/* Dec 10 (Eddie: "select specific students to assign something to ... for online test or printed"):
   an assignment for some students, picked by name in the builder. def.pick = { "<period>": [ni, …] }, roster
   positions in each period's class list (as def.grp.who). No def.pick means everyone in the periods. */
export const isPick = (def) => !!(def && def.pick && typeof def.pick === "object" && !def.only && !def.grp);
/** The picked roster positions in one period, as a Set (null when the assignment is for everyone). */
export function pickIn(def, per) { return isPick(def) ? new Set(((def.pick || {})[per] || []).map(Number)) : null; }
/** How many students are picked, over the assignment's periods. */
export const pickCount = (def) => (isPick(def) ? (def.periods || []).reduce((s, p) => s + ((def.pick[p] || []).length), 0) : 0);
/** The class list a picked assignment shows: only the picked names (blank lines keep everyone's place), and only
    the periods with someone picked. */
export function pickNames(def, rosterShort) {
    const out = {}; (def.periods || []).forEach((per) => { const on = pickIn(def, per); if (!on || !on.size) return; out[per] = (rosterShort[per] || []).map((n, i) => (on.has(i) ? n : "")); });
    return out;
}
/** Before saving: picks only for the assignment's periods; once assigned (drop), the periods with nobody picked left off. */
export function pickTidy(def, drop) {
    if (!isPick(def)) { delete def.pick; return def; }
    const keep = {}; (def.periods || []).forEach((p) => { const a = [...new Set((def.pick[p] || []).map(Number))].filter((i) => i >= 0).sort((x, y) => x - y); if (a.length) keep[p] = a; });
    def.pick = keep; if (drop) def.periods = (def.periods || []).filter((p) => keep[p]);
    return def;
}
export const followLabel = (band) => (FOLLOW.find((b) => b.v === band) || {}).label || "";

/* ---------- Student Progress (js/progress.js reads these, no separate store) ---------- */
/**
 * For one period: a Class Data set (data/i_<id>) with the grade first and one column per skill (with its standard),
 * and an effort record (progress/g_<id>) with every attempt as "qi:o:t:h", the same shape Vault Raid writes.
 * roster: the period's Rosters lines. Students show by their roster line, never more.
 */
export function toProgress(def, per, scored, roster) {
    const rows = scored.filter((r) => r.per === per && r.started);
    const rosterName = (r) => (r.ni >= 0 && roster && roster[r.ni] ? roster[r.ni] : r.nm);
    const id = "as" + def.id + "_" + per.replace(/[^A-Za-z0-9]/g, ""), date = today(new Date(def.opened || def.at || Date.now()));
    const title = TYPES[def.type].label + ": " + def.title;
    const cols = def.type === "fix" ? [] : def.skills;
    const imp = def.type === "fix" ? null : { id, title, std: "", skill: "", date, source: "Assignment", period: per, asg: def.id, kind: def.type,
        items: ["Grade"].concat(cols.map((sk) => sk.name)), istd: [""].concat(cols.map((sk) => sk.std || "")),
        rows: rows.map((r) => ({ s: rosterName(r), v: [r.withFix != null ? r.withFix : r.grade].concat(cols.map((sk, k) => (r.parts[k] ? (isTest(def.type) ? (r.parts[k].y ? (r.parts[k].ok ? 1 : 0) : null) : r.parts[k].grade) : null))) })),
        at: Date.now() };
    // Effort: every problem a student met (bank or fresh numbers), numbered in the order they first came up.
    const qs = [], qmap = new Map();
    const qOf = (k, i) => {
        const key = k + ":" + i; if (qmap.has(key)) return qmap.get(key);
        const sk = def.skills[k], x = sk && itemAt(sk, i); if (!x) return -1;
        qmap.set(key, qs.length); qs.push({ q: clip(x.q, 160), a: clip(x.a, 60), std: x.std || sk.std || "", c: sk.name, n: 0, ok: 0, w: [] }); return qs.length - 1;
    };
    const st = rows.map((r) => {
        const lg = [];
        if (isTest(def.type)) r.parts.forEach((x, k) => { if (x.i < 0 || !x.y) return; const qi = qOf(k, x.i); if (qi < 0) return; lg.push(qi + ":" + (x.ok ? 1 : 0) + ":0:0"); const q = qs[qi]; q.n++; if (x.ok) q.ok++; else bumpWrong(q, x.y); });
        else r.parts.flatMap((s) => s.runs.map((run) => Object.assign({ k: s.k }, run))).forEach((run) => {
            const qi = qOf(run.k, run.i), o = run.ok ? (run.tries.length > 1 || run.tries.length === 0 ? 2 : 1) : 0;
            const q = qs[qi]; if (!q) return; q.n++; if (run.ok && run.tries.length === 1) q.ok++; else if (run.tries[0]) bumpWrong(q, run.tries[0]);
            lg.push(qi + ":" + o + ":" + Math.round(run.secs || 0) + ":" + (run.viewed ? 1 : 0));
        });
        const right = lg.filter((x) => x.split(":")[1] === "1").length;
        return { s: rosterName(r), ta: lg.length, r: right, n: lg.length, best: 0, cr: 0, mins: r.mins || 0, lg: lg.slice(0, 400), rd: [], ex: null };
    }).filter((x) => x.lg.length);
    const det = { id, date, at: Date.now(), period: per, game: "Assignment", kind: def.type, title, setId: def.id, vr: true, qs, st };
    return { imp, det };
}
// Dec 6 (glitch audit #5): { y, n }, the shape Vault Raid saves and Student Progress reads (it was { a, n })
function bumpWrong(q, y) { const t = clip(y, 40); if (!t) return; const w = q.w.find((x) => x.y === t); if (w) w.n++; else q.w.push({ y: t, n: 1 }); q.w.sort((a, b) => b.n - a.n); q.w = q.w.slice(0, 3); }

/* ---------- the grade table ---------- */
/** One row per roster student, one column per assignment: { cols: [{ id, title, type }], rows: [{ s, cells: [{ g, c, before }] }] }. */
export function gradeTable(list, roster) {
    const cols = list.map((x) => ({ id: x.def.id, title: x.def.title, type: x.def.type, date: today(new Date(x.def.opened || x.def.at || Date.now())) }));
    const names = (roster || []).slice(); const extra = [];
    list.forEach((x) => x.rows.forEach((r) => { if (r.ni < 0 && !names.includes(r.nm) && !extra.includes(r.nm)) extra.push(r.nm); }));
    const rows = names.concat(extra).map((s, idx) => ({ s, cells: list.map((x) => {
        const r = x.rows.find((y) => (idx < names.length ? y.ni === idx : y.ni < 0 && y.nm === s));
        if (!r || !r.started) return null;
        return { g: r.withFix != null ? r.withFix : r.grade, c: r.complete, before: r.withFix != null ? r.grade : null, bx: +r.bonus || 0 };   // Dec 11: bonus points in the grade
    }) }));
    // Dec 5 (spec 1.3 Grade Table): each student's Avg across assignments, and the class average for each assignment
    const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    rows.forEach((r) => { r.avg = mean(r.cells.filter(Boolean).map((c) => c.g)); });
    cols.forEach((c, j) => { c.avg = mean(rows.map((r) => r.cells[j]).filter(Boolean).map((x) => x.g)); });
    return { cols, rows, avg: mean(rows.filter((r) => r.avg != null).map((r) => r.avg)) };
}
export function tableCsv(t) {
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const head = ["Student", "Avg"].concat(t.cols.flatMap((c) => [c.title + " grade", c.title + " complete"]));
    const p = (v) => (v == null ? "" : pctNum(v));
    const avgRow = [q("Class average"), p(t.avg)].concat(t.cols.flatMap((c) => [p(c.avg), ""])).join(",");
    return [head.map(q).join(","), avgRow].concat(t.rows.map((r) => [q(r.s), p(r.avg)].concat(r.cells.flatMap((c) => (c ? [pctNum(c.g), pctNum(c.c)] : ["", ""]))).join(","))).join("\n");
}

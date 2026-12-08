/* ==========================================
   Anchor Board — build a week on the site, from the plan and the question bank (Nov 28, Eddie: "Why does the guided notes,
   study guide and homework need Claude? Can we work on it not needing it now").

   buildWeekFromPlan(plan) -> a week file in the same shape Claude's save_week_file writes (tools/weekly_kit/README.md),
   so Week Review checks it, prints it, saves it to Drive and approves it exactly the same way.
   Phase 1: every day (agenda line, target, supplies, reminders, bellringers), speed dating, the homework packet or
   extra practice (8th also the modified packet), and the quiz or test (8th also the modified quiz with 3 choices and
   6 bonus questions).
   Phase 2: the study guide (worked examples, two practice pages grouped by the standard each part really practises,
   Error Detectives from the bank's wrong choices, a checklist) and, for 8th, the modified group's 3-part guide.
   A guide never repeats a quiz or homework problem; when the bank runs short it may reuse a speed dating card.
   Phase 3: guided notes on each "Guided notes" day (8th also the modified notes): targets, vocabulary, big idea, steps and
   common mistakes come from data/stdNotes.js (written once per standard); warm-up, worked examples, guided practice,
   practice, Error Detectives and the exit ticket come from the bank. Exit ticket answers stay off the week.
   Content bank (Nov 28, data/stdContent/ via js/stdContent.js): learning targets, "Where it's used", the "Start here"
   worked example with its check, vocabulary where stdNotes has none, and the modified key's likely errors come from the
   per-standard content bank. Eddie's own words (data/stdExamples.js, any line in data/stdNotes.js) always win.

   Every problem is a standards-bank problem (checked when the bank was built), so every answer is the bank's key.
   Worked examples and "work" lines come from Show Steps (js/walk.js), which checks each line against the key.
   Nothing here invents a problem or an answer. Picks are seeded by week and class, so building again gives the same week.
   8th Accelerated never shares a quiz, homework or speed dating problem with 8th Grade.
========================================== */
import { loadWalkItems, walkOf } from "./walkBank.js?v=15";
import { inClass } from "./stdBank.js?v=7";
import { STD_EXAMPLES } from "../data/stdExamples.js?v=1";
import { STANDARDS } from "../data/standards.js?v=60";
import { STD_NOTES } from "../data/stdNotes.js?v=3";
import { targetsOf, icanOf, vocabOf, wordsOf, mistakesOf, hookOf, exampleOf } from "./stdContent.js?v=2";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const DK = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const LABEL = { "8th": "8th Grade", "7th": "7th Grade", "8th-acc": "8th Accelerated" };
const ORDER = ["8th", "7th", "8th-acc"];
const NEW = ["Guided notes", "Practice", "Reteach + practice", "Stations", "Gallery walk", "Partner challenge"];

/* ---------- Show Steps as text ---------- */
/** A Show Steps line in the site's own markup: {a/b} stacked fractions, ^{n} exponents. */
export function markOf(d) {
    if (d == null) return "";
    if (typeof d === "string") return d;
    if (d.f) return "{" + markOf(d.f[0]) + "/" + markOf(d.f[1]) + "}";
    if (d.sup) return "^{" + markOf(d.sup) + "}";
    let out = "";
    (d.r || []).forEach((x) => { const t = markOf(x); if (t.startsWith("{") && /\d$/.test(out)) out += " "; out += t; });
    return out;
}
const firstSentence = (t) => { const m = /^(.+?[.!?])(\s|$)/.exec(String(t || "").trim()); return (m ? m[1] : String(t || "")).trim(); };
/** The walkthrough as [{ m, why }]: one written line per step that writes one (math on the left, why on the right). */
export function walkLines(item) {
    const w = item && walkOf(item); if (!w || !w.ok) return null;
    const out = []; let lhs = "";
    w.steps.forEach((s) => {
        if (s.move === "answer") return;
        // A row is [left, relation, right]; [left, null, null] is the starting expression; [x, null, x] is a note beside both sides ("−2x  −2x"), skipped.
        const rows = (s.seq || []).filter((a) => a.a === "row" && a.row && Array.isArray(a.row.cells) && !(a.row.cells[1] == null && a.row.cells[2] != null));
        const r = rows[rows.length - 1]; if (!r) return;
        const [a, rel, b] = r.row.cells, left = a == null ? lhs : markOf(a);
        if (a != null) lhs = left;
        const m = [left, markOf(rel), markOf(b)].filter((x) => String(x).trim()).join(" ").replace(/\s+/g, " ").trim();
        if (m && (!out.length || out[out.length - 1].m !== m)) out.push({ m, why: firstSentence(s.why) });
    });
    return out.length ? out : null;
}
const workOf = (item) => { const l = walkLines(item); return l ? l.slice(1).map((x) => x.m).join(";  ") : ""; };
const goodExample = (x) => x.lvl <= 2 && !/^\s*which\b/i.test(x.q) && String(x.q).length <= 160 && cardOk(x) && (walkLines(x) || []).length >= 3 && !String(walkLines(x)[0].m).startsWith("=");

/* ---------- picking ---------- */
function seeded(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
function shuffle(list, rnd) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const cardOk = (x) => !/\[\[|\bgraph\b|table below|shown below|diagram/i.test(x.q) && String(x.q).length <= 120;   // fits a card, no picture needed
const mcOk = (x) => Array.isArray(x.choices) && x.choices.length >= 3 && String(x.a).split(/\s*;\s*/).every((v) => x.choices.includes(v));   // Week Review reads "a; b" as two answers
/**
 * n problems spread over the standards in turn, preferring the levels in `lv` (in order), skipping `used`.
 * `ok` filters the pool. Marks what it takes as used.
 */
function take(pool, codes, n, used, rnd, lv = [2, 1, 3], ok = () => true) {
    const by = codes.map((c) => { const l = shuffle(pool.filter((x) => x.std === c && !used.has(x.id) && ok(x)), rnd); return l.sort((a, b) => lv.indexOf(a.lvl) - lv.indexOf(b.lvl)); });
    const out = []; let k = 0, idle = 0;
    while (out.length < n && idle < by.length) { const l = by[k % by.length]; k++; if (!l.length) { idle++; continue; } idle = 0; const x = l.shift(); if (used.has(x.id)) continue; used.add(x.id); out.push(x); }
    return out;
}
/** Choices kept to three: the answer plus two wrong ones, answer position from the bank's own order where it can. */
function three(x, rnd) {
    if (!mcOk(x)) return null;
    if (x.choices.length <= 3) return x.choices.slice();
    const wrong = shuffle(x.choices.filter((c) => c !== x.a), rnd).slice(0, 2), at = Math.min(2, x.choices.indexOf(x.a)), out = wrong.slice();
    out.splice(at, 0, x.a); return out;
}
const wrongOf = (x) => (Array.isArray(x.choices) ? x.choices.filter((c) => c !== x.a).slice(0, 3).map((a) => ({ a, why: "" })) : []);
const mcOnly = (x) => /^\s*which\b/i.test(x.q);   // "Which of these…" reads wrong without its choices
/** The question as printed: a "Which…" question carries its choices when the paper has no choice boxes of its own. */
const asked = (x) => (mcOnly(x) && Array.isArray(x.choices) && x.choices.length ? x.q + "   " + x.choices.map((c, k) => "ABCD"[k] + ") " + c).join("   ") : x.q);
/** Good for Error Detectives: a short answer a student could have written down (not a "which" or an "explain"). */
const detectiveOk = (x) => mcOk(x) && !mcOnly(x) && String(x.a).length <= 24 && !/\b(explain|why|justify|describe)\b/i.test(x.q);
const prob = (x, extra) => Object.assign({ q: extra && extra.choices ? x.q : asked(x), a: x.a, work: workOf(x), std: x.std, src: "bank", bankId: x.id }, extra || {});

/* ---------- words ---------- */
const topicShort = (t) => String(t || "").replace(/^(Topic|Unit)\s+[\w.]+:\s*/i, "").trim() || "Review";
const skillOf = (code) => { const s = STD_EXAMPLES[code] && STD_EXAMPLES[code].skill; return s && !/\?$/.test(s) ? s : ""; };
/** A short heading: Eddie's skill name (may be a question, "Is it a function?"), else the standard's first clause. */
const headOf = (code) => {
    if (STD_EXAMPLES[code] && STD_EXAMPLES[code].skill) return STD_EXAMPLES[code].skill;
    const s = Object.values(STANDARDS).flatMap((g) => (g && g.standards) || []).find((x) => x.code === code); if (!s) return code;
    let t = String(s.text || "").replace(/^(?:solve|use)\s+(?:multi-step\s+)?(?:real-world\s+and\s+mathematical\s+)?problems\s+(?:involving|with)\s+(?:the\s+)?/i, "");
    t = t.charAt(0).toUpperCase() + t.slice(1);
    t = t.split(/,|;|\s\(|\s(?:including|using|and explain)\s/)[0].trim();
    if (t.length > 64) { t = t.slice(0, 64).replace(/\s+\S*$/, "").replace(/\s+(of|the|and|to|a|in|with|for|involving)$/i, ""); }
    return t || code;
};
function ican(code, cls) {
    const ex = STD_EXAMPLES[code]; if (ex && ex.plain) return ex.plain.replace(/,? because.*$/i, ".").replace(/\.\.$/, ".");
    const own = icanOf(code); if (own) return own;   // the content bank's first student target
    const s = ((STANDARDS[cls] || {}).standards || []).find((x) => x.code === code); if (!s) return "";
    const t = String(s.text || "").replace(/\.$/, "").split(/[,;]/)[0]; return "I can " + t.charAt(0).toLowerCase() + t.slice(1) + ".";
}
const DUE = /\bdue\s+(?:on\s+)?(mon|tues|wednes|thurs|fri)day\b/i;
function homeworkPlan(line, cid, school) {
    const t = String(line || ""); if (!t.trim() || /\bnone\b|no homework/i.test(t)) return null;
    const m = /(mon|tues|wednes|thurs|fri)day\s+(?:to|through|-|–)\s+(mon|tues|wednes|thurs|fri)day/i.exec(t), ix = (w) => DK.findIndex((d) => d.toLowerCase() === w.slice(0, 3).toLowerCase());
    let days = m ? DAYS.map((d, i) => i).filter((i) => i >= ix(m[1]) && i <= ix(m[2])) : [0, 1, 2];
    days = days.filter((i) => school[i]);
    const due = DUE.exec(t), per = /(\d+)\s+problems?\s+a\s+day/i.exec(t);
    return { days, due: due ? due[1][0].toUpperCase() + due[1].slice(1).toLowerCase() + "day" : cid === "7th" ? "" : "Thursday", per: per ? +per[1] : cid === "7th" ? 3 : 4 };
}
function agendaFor(kind, focus, cls, topic, pd) {
    // focus: the day's standard, or its list of standards (each one's skill name, joined: "Slope and Functions: Guided Notes")
    const fl = Array.isArray(focus) ? focus : [focus], sks = fl.map((x) => skillOf(x, cls)).filter(Boolean);
    const sk = (sks.length === fl.length ? (sks.length < 3 ? sks.join(" and ") : sks.slice(0, -1).join(", ") + " and " + sks[sks.length - 1]) : "") || topicShort(topic), tp = topicShort(topic);   // a standard with no short skill name: the topic, as before
    switch (kind) {
        case "Guided notes": return sk + ": Guided Notes";
        case "Practice": return sk + " Practice";
        case "Speed dating": return "Speed Dating Activity";
        case "Review game": return "Review Game" + (pd && pd.set && pd.set.title ? ": " + pd.set.title : "");
        case "Stations": return tp + " Stations";
        case "Gallery walk": return tp + " Gallery Walk";
        case "Partner challenge": return tp + " Partner Challenge";
        case "Practice + study guide": return tp + " Practice + Study Guide";
        case "Reteach + practice": return "Reteach + Practice: " + sk;
        case "Review": return tp + " Review";
        case "Quiz": return "Quiz: " + tp;
        case "Test": return "Test: " + tp;
        default: return kind || tp;
    }
}
const SUPPLY = { "Guided notes": "Guided Notes", "Speed dating": "Recording Sheet", "Practice + study guide": "Study Guide", "Quiz": "Quiz", "Test": "Test", "Practice": "Practice", "Reteach + practice": "Practice", "Review": "Review" };
const fmtDate = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric" }); };

/* ---------- study guide (phase 2) ---------- */
const NAMES = ["Maya", "Jordan", "Luis", "Ava", "Noah", "Zoe"];   // made-up students for Error Detectives
const LET = ["A", "B", "C", "D"];
/** A worked example for a standard: Eddie's own plain-words example (data/stdExamples.js) when there is one, else Show Steps. */
function exampleFor(code, grab) {
    const ex = STD_EXAMPLES[code];
    if (ex && ex.problem && (ex.steps || []).length) return { q: ex.problem, lines: ex.steps.map((st) => (st.show ? st.show + "  (" + String(st.say || "").replace(/\.$/, "") + ")" : st.say)).filter(Boolean), answer: "" };
    const cb = contentExample(code);   // the content bank's worked example
    if (cb) return { q: cb.q, lines: cb.steps.map((l) => l.m + (l.why ? "  (" + l.why + ")" : "")).concat(["Check: " + cb.check]), answer: cb.answer };
    const x = grab([code], 1, [1, 2], goodExample)[0]; if (!x) return null;
    return { q: x.q, lines: walkLines(x).map((l) => l.m + (l.why ? "  (" + l.why.replace(/\.$/, "") + ")" : "")), answer: x.a, item: x };
}
const shortQ = (n) => (x) => cardOk(x) && String(x.q).length <= n;
/**
 * take() for a study guide: unused problems first, then (when the bank runs short) speed dating cards.
 * `soft` holds everything the guide must never repeat (quiz, homework) plus its own picks.
 */
const grabber = (mine, used, soft, rnd) => (list, n, lv, ok) => {
    const got = take(mine, list, n, used, rnd, lv, ok); got.forEach((x) => soft.add(x.id));
    if (got.length < n) { const more = take(mine, list, n - got.length, soft, rnd, lv, ok); more.forEach((x) => used.add(x.id)); got.push(...more); }
    return got;
};
function studyGuideFor(cid, c, codes, grab, rnd, assess, dateOf) {
    const tp = topicShort(c.topic), label = LABEL[cid] || cid, skill = headOf;
    const when = assess && assess.day >= 0 ? " • " + (assess.kind === "test" ? "Test " : "Quiz ") + DAYS[assess.day] + " " + dateOf(assess.day) : "";
    const icans = codes.map((x) => ican(x, cid)).filter(Boolean);
    const g = { title: "Study Guide: " + tp, subtitle: label + " Math" + when, words: wordsOf(codes, 2, 6), ican: icans.map((t) => t.replace(/^I can\s*/i, "").replace(/\.$/, "")).join("; ") + ".", examples: [], practice: [], errors: [], checklist: icans };
    // Page 1: one worked example per standard (up to 3)
    codes.slice(0, 3).forEach((code, k) => {
        const ex = exampleFor(code, grab); if (!ex) return;
        g.examples.push({ heading: "Part " + (k + 1) + ": " + skill(code), boxes: [["Example: " + ex.q].concat(ex.lines.slice(0, 6), ex.answer ? ["Answer: " + ex.answer] : [])] });
    });
    // Pages 2 and 3: practice
    const unit = (((STANDARDS[cid] || {}).units || []).find((u) => u.standards.some((x) => codes.includes(x.code))) || { standards: [] }).standards.map((x) => x.code).filter((x) => !codes.includes(x));
    // 16 problems spread over the week's standards (topped up from the rest of the unit), then grouped by the standard they
    // really practise, so a part's heading always matches its problems. Groups of 2-4 become parts; the rest is mixed review.
    let picks = grab(codes, 12, [1, 2, 3], shortQ(150)); if (picks.length < 12 && unit.length) picks = picks.concat(grab(unit, 12 - picks.length, [1, 2, 3], shortQ(150)));
    const order = codes.concat(unit), by = new Map(); picks.forEach((x) => { if (!by.has(x.std)) by.set(x.std, []); by.get(x.std).push(x); });
    const parts = [], mixed = [];
    order.filter((c2) => by.has(c2)).concat([...by.keys()].filter((c2) => !order.includes(c2))).forEach((c2) => { const l = by.get(c2);
        if (l.length >= 2 && parts.length < 3) { parts.push({ label: skill(c2), problems: l.slice(0, 4) }); mixed.push(...l.slice(4)); } else mixed.push(...l); });
    const want = 16 - parts.reduce((t, x) => t + x.problems.length, 0) - mixed.length;
    if (want > 0) { mixed.push(...grab(codes, want, [2, 3, 1], shortQ(150))); const left = 16 - parts.reduce((t, x) => t + x.problems.length, 0) - mixed.length; if (left > 0 && unit.length) mixed.push(...grab(unit, left, [2, 3, 1], shortQ(150))); }
    if (mixed.length) parts.push({ label: "Mixed review", problems: mixed.slice(0, Math.max(4, 16 - parts.reduce((t, x) => t + x.problems.length, 0))) });
    parts.forEach((x, k) => { x.label = "Part " + LET[k] + ": " + x.label; x.problems = x.problems.sort((m, n) => m.lvl - n.lvl).map((y) => prob(y)); });
    let cut = 0, run = 0; parts.forEach((x, k) => { if (run < 8) { run += x.problems.length; cut = k + 1; } });   // about 8 problems a page
    if (cut >= parts.length && parts.length > 1) cut = parts.length - 1;
    g.practice.push({ title: "Practice 1", directions: "Show your work in each box.", height: 0.7, parts: parts.slice(0, cut) });
    if (parts.slice(cut).length) g.practice.push({ title: "Practice 2", directions: "Show your work in each box.", height: 0.7, parts: parts.slice(cut) });
    // Page 4: Error Detectives from the bank's wrong choices (three mistakes, one correct), then the checklist
    let errs = grab(codes, 4, [2, 1], (x) => detectiveOk(x) && shortQ(130)(x));
    if (errs.length < 4 && unit.length) errs = errs.concat(grab(unit, 4 - errs.length, [2, 1], (x) => detectiveOk(x) && shortQ(130)(x)));
    g.errors = errs.map((x, k) => { const wrong = x.choices.filter((v) => v !== x.a), right = k === 2 || !wrong.length;
        return { name: NAMES[k % NAMES.length], q: x.q, shown: "My answer: " + String(right ? x.a : wrong[Math.floor(rnd() * wrong.length)]).replace(/\.$/, ""), correct: right, fix: right ? "Correct: " + x.a + "." : "The answer is " + x.a + ". " + (firstSentence((walkLines(x) || [])[1] && walkLines(x)[1].why) || ""), std: x.std, bankId: x.id, src: "bank" }; });
    return g;
}
/** The modified group's study guide: exactly 3 parts (one page each), on-ramp problems with a worked example. */
function modStudyGuideFor(cid, c, codes, grab) {
    const list = codes.length >= 3 ? codes.slice(0, 3) : codes.length === 2 ? [codes[0], codes[1], codes[0]] : [codes[0], codes[0], codes[0]];
    const parts = list.map((code) => {
        const ex = exampleFor(code, grab);
        let ps = grab([code], 3, [1, 2], shortQ(110)); if (ps.length < 3) ps = ps.concat(grab([code], 3 - ps.length, [1, 2, 3], shortQ(160)));   // the page's own standard only, to match its example
        return { heading: headOf(code), check: headOf(code), example: ex ? { q: ex.q, steps: ex.lines.slice(0, 5), answer: ex.answer } : undefined,
            problems: ps.map((p) => prob(p)), scoreNote: "1 point each." };
    });
    return { title: "Study Guide: " + topicShort(c.topic), ican: codes.map((x) => ican(x, cid)).filter(Boolean)[0]?.replace(/^I can\s*/i, "") || "", words: wordsOf(list.filter((x, k) => list.indexOf(x) === k), 2, 4), chart: [], parts };
}

/* ---------- guided notes (phase 3) ---------- */
// On paper a problem may carry its own picture ([[graph …]], [[map …]], [[table …]] draw in js/figures.js); it may not point at one it lacks.
const paperOk = (n) => (x) => String(x.q).length <= n && (/\[\[/.test(x.q) || !/\b(graph|table|diagram|mapping|figure|shown|below|above)\b/i.test(x.q));
const notesExample = (x) => { const w = walkLines(x) || []; return paperOk(200)(x) && !/^\s*which\b/i.test(x.q) && !String((w[0] || {}).m || "").startsWith("=") && (w.length >= 3 || (w.length === 2 && !!w[1].why)); };
/** Eddie's own example for a standard (data/stdExamples.js) as a notes example: the math when there is some, his words as the why. */
const ownExample = (code) => { const e = STD_EXAMPLES[code]; if (!e || !e.problem || !(e.steps || []).length) return null;
    return { title: "Start here", q: e.problem, steps: e.steps.map((st) => ({ m: st.show || st.say, why: st.show ? st.say : "" })), src: "teacher" }; };
/** The content bank's worked example, when it fits a notes page (question and rows short enough). */
const contentExample = (code) => { const e = exampleOf(code, 8); return e && e.q.length <= 320 ? e : null; };
const stepsOf = (x) => (walkLines(x) || []).slice(1).map((l) => ({ m: l.m, why: l.why || "" }));
const stdText = (code) => { const s = Object.values(STANDARDS).flatMap((g) => (g && g.standards) || []).find((x) => x.code === code); return s ? code + " " + s.text : code; };
/**
 * One day's guided notes in the week-file shape (tools/weekly_kit/README.md): the words from data/stdNotes.js, every problem
 * and answer from the bank. Exit ticket answers stay off the week (Week Review's rule); the key names their bank problems.
 */
const vocabFor = (code) => { const W = STD_NOTES[code]; return W && W.vocab ? { bank: W.bank.slice(), items: W.vocab.slice() } : vocabOf(code); };
function notesFor(cid, codes, dayName, dateStr, pick, warmCodes, rnd) {
    // codes: the day's standard, or its standards (Dec 6). One set of notes covers them all: the first leads (its hook,
    // "Start here" example and guided practice); targets, words, big ideas and the bank problems come from every one.
    const list = Array.isArray(codes) ? codes : [codes], code = list[0], many = list.length > 1, others = list.slice(1);
    const W = STD_NOTES[code], title = many ? list.map(headOf).join(" & ") : headOf(code);
    const n = { title, subtitle: (LABEL[cid] || cid) + " Math • " + dayName + " " + dateStr, standard: list.map(stdText).join("; "), src: "site" };
    const tgOf = (x) => { const t = (STD_NOTES[x] && STD_NOTES[x].targets) || targetsOf(x); return t.length ? t.slice() : [String(ican(x, cid)).replace(/^I can\s*/i, "")].filter(Boolean); };
    n.targets = many ? list.flatMap((x) => tgOf(x).slice(0, 2)) : tgOf(code);
    const hook = hookOf(code); if (hook) n.hook = hook;   // "Where it's used", from the content bank
    n.warmup = pick(warmCodes, 3, [1, 2], (x) => cardOk(x) && !mcOnly(x) && String(x.q).length <= 70 && String(x.a).length <= 24).map((x) => ({ q: x.q, a: x.a, src: "bank", bankId: x.id, std: x.std }));
    // Vocabulary: the content bank's definitions as fill-ins (Nov 28, Eddie: "Do it"); a bank/vocab pair written in stdNotes still wins.
    // Several standards: each one's words, no repeats, up to 8 (the vocabulary box's room).
    let v = vocabFor(code);
    if (many) { const vs = list.map(vocabFor).filter(Boolean), items = [], seen = new Set();
        const per = Math.max(2, Math.floor(8 / Math.max(1, vs.length)));
        vs.forEach((x) => x.items.slice(0, per).forEach((it) => { const k = String(it).toLowerCase(); if (!seen.has(k)) { seen.add(k); items.push(it); } }));
        v = vs.length ? { bank: [...new Set(vs.flatMap((x) => x.bank || []))].filter((w) => items.some((it) => String(it).includes(w))), items: items.slice(0, 8) } : null;
        if (v && !v.bank.length) delete v.bank; }
    if (v) n.vocab = v;
    if (W) { n.bigIdea = W.big.slice(); n.steps = W.steps.slice(); }
    if (many) { const big = list.filter((x) => STD_NOTES[x]).flatMap((x) => STD_NOTES[x].big.slice(0, 2)); if (big.length) n.bigIdea = big; }
    const cb = contentExample(code), own = ownExample(code) || (cb && { title: "Start here", q: cb.q, steps: cb.steps.concat([{ m: cb.check, why: "Check" }]), src: "content", std: code });
    // With a "Start here" for the first standard, the bank examples start with the others, so every standard gets one.
    n.examples = (own ? [own] : []).concat(pick(own && many ? others.concat(code) : list, own ? 2 : 3, [1, 2, 3], notesExample).sort((a, b) => a.lvl - b.lvl)
        .map((x) => ({ title: ["Start here", "On level", "Stretch"][x.lvl - 1] || "", q: x.q, steps: stepsOf(x), src: "bank", bankId: x.id })));
    // Guided practice: a problem with Show Steps, first step given; a concept standard (few multi-step problems) gets one blank line for the answer.
    const g = pick(list, 1, [2, 1, 3], notesExample)[0] || pick(list, 1, [2, 1], (x) => paperOk(160)(x) && !mcOnly(x))[0];
    if (g) { const st = stepsOf(g); n.guided = { q: g.q, steps: st.length >= 2 ? st.map((x, k) => (k === 0 ? { m: x.m, full: x.m, why: x.why } : { m: "", full: x.m, why: x.why })) : [{ m: "", full: g.a, why: (st[0] && st[0].why) || "" }], src: "bank", bankId: g.id }; }
    const pa = pick(list, 3, [1, 2], paperOk(180)), pb = pick(list, 3, [2, 3], paperOk(180));
    n.practiceDirections = "Show your work.";
    n.practice = [["Part A: Practice together", pa], ["Part B: On your own", pb]].filter(([, l]) => l.length).map(([label, l], k) => ({ label, space: 2, showWork: k === 0,
        problems: l.sort((a, b) => a.lvl - b.lvl).map((x, j) => Object.assign(prob(x), { n: "AB"[k] + (k * 3 + j + 1) })) }));
    const errs = pick(list, 2, [2, 1], (x) => detectiveOk(x) && paperOk(140)(x));   // a "which" question (choices written in) only when short of others
    if (errs.length < 2) errs.push(...pick(list, 2 - errs.length, [2, 1], (x) => mcOk(x) && mcOnly(x) && asked(x).length <= 170 && String(x.a).length <= 40));
    n.errors = errs.map((x, k) => { const wrong = x.choices.filter((v) => v !== x.a), right = k === 1 || !wrong.length, nm = NAMES[(k + 2) % NAMES.length];
        return { q: nm + " solved: " + asked(x) + "  " + nm + "'s answer: " + String(right ? x.a : wrong[Math.floor(rnd() * wrong.length)]).replace(/\.$/, "") + ".", correct: right,
            fix: right ? "Correct: " + x.a + "." : "The answer is " + x.a + ". " + (firstSentence((walkLines(x) || [])[1] && walkLines(x)[1].why) || ""), src: "bank", bankId: x.id, std: x.std }; });
    const ex = pick(list, 2, [2, 1], paperOk(140));
    n.exit = ex.map((x) => ({ q: asked(x), src: "bank", bankId: x.id, std: x.std }));   // no answers on the exit items themselves (the board shows these)
    n.exitKey = ex.map((x) => x.a);   // the paper key only; the week file lives in the teacher's Firestore, not the public repo
    return n;
}
/** The modified group's notes (8th): plain idea and steps, two examples each with a "your turn", 4 on-ramp problems, the common mistakes. */
function modNotesFor(codes, pick) {
    // codes: the day's standard, or its standards (Dec 6): the first leads the idea and steps; examples and practice cover every one.
    const list = Array.isArray(codes) ? codes : [codes], code = list[0], many = list.length > 1;
    const W = STD_NOTES[code];
    const ex = pick(list, 2, [1, 2], (x) => x.lvl <= 2 && paperOk(140)(x) && !mcOnly(x) && (walkLines(x) || []).length >= 2);
    const own = ownExample(code), exs = (own && ex.length < 2 ? [{ q: own.q, steps: own.steps.slice(0, 4).map((st) => st.m), answer: "", src: "teacher" }] : [])
        .concat(ex.map((x) => ({ q: x.q, steps: stepsOf(x).slice(0, 4).map((st) => st.m), answer: x.a, src: "bank", bankId: x.id })));
    const turns = pick(list, exs.length, [1, 2], (x) => paperOk(120)(x) && x.lvl <= 2 && !mcOnly(x));
    const practice = pick(list, 4, [1, 2], (x) => paperOk(110)(x) && x.lvl <= 2);
    const tgOf = (x) => { const t = (STD_NOTES[x] && STD_NOTES[x].targets) || targetsOf(x); return t.length ? t.slice(0, 2) : [String(ican(x, "8th")).replace(/^I can\s*/i, "")].filter(Boolean); };
    const tg = many ? list.flatMap((x) => tgOf(x).slice(0, 1)) : tgOf(code);
    return { title: many ? list.map(headOf).join(" & ") : headOf(code), src: "site", ican: tg,
        idea: W ? W.mod : firstSentence(STD_EXAMPLES[code] && STD_EXAMPLES[code].plain) || "", steps: W ? W.steps.slice(0, 3) : [],
        examples: exs.map((x, k) => { const t = turns[k]; return Object.assign(x, { title: ["Start here", "Try another"][k] || "", turn: t ? { q: asked(t), a: t.a, work: workOf(t), src: "bank", bankId: t.id } : undefined }); }),
        practice: practice.map((x) => ({ q: asked(x), a: x.a, work: workOf(x), src: "bank", bankId: x.id, std: x.std })),
        errors: (W && W.mistakes) || mistakesOf(code, 2) };
}

/* ---------- which standard each day teaches ---------- */
/**
 * plans: the day plans ("Guided notes", "Practice", …), codes: the week's standards in order, picks: the teacher's
 * per-day standard (Plan the Week's day panel; anything not in codes is ignored), school: which days are school days.
 * Notes days without a pick take the next standard nobody has taught or picked yet; every other day follows the
 * latest notes day (before any notes, the first standard). Returns the focus per day and the standards with no notes day.
 */
export function dayFocus(plans, codes, picks, school) {
    // A pick is one code (older plans) or a list of codes (Dec 6: several standards on one day). focusAll[i] lists the day's
    // standards (the first leads); focus[i] is that first one, as before.
    const pk = (picks || []).map((p) => { const l = Array.isArray(p) ? p : p ? [p] : []; return codes.filter((x) => l.includes(x)); });
    const isNotes = (i) => plans[i] === "Guided notes" && (!school || school[i]);
    const reserved = new Set(pk.flatMap((p, i) => (isNotes(i) ? p : []))), taught = new Set(), focusAll = [];
    let last = [], cyc = 0;
    plans.forEach((k, i) => {
        let f = (pk[i] || []).slice();
        if (!f.length && isNotes(i)) {
            let one = codes.find((x) => !taught.has(x) && !reserved.has(x)) || "";
            if (!one && codes.length) { const at = codes.indexOf(last[0]); one = codes[(at + 1 + cyc++) % codes.length]; }   // more notes days than standards: go round again
            if (one) f = [one];
        }
        if (!f.length) f = last.length ? last.slice() : codes[0] ? [codes[0]] : [];
        if (isNotes(i) && f.length) { f.forEach((x) => taught.add(x)); last = f; }
        focusAll.push(f);
    });
    const anyNotes = plans.some((k, i) => isNotes(i));
    return { focus: focusAll.map((f) => f[0] || ""), focusAll, untaught: anyNotes ? codes.filter((x) => !taught.has(x)) : [] };
}
/** A plan day's picked standards as Plan the Week saves them: d.stds, or an older plan's single d.std. */
const dayPicks = (d) => (d ? (Array.isArray(d.stds) && d.stds.length ? d.stds : d.std ? [d.std] : []) : []);

/* ---------- one class ---------- */
function buildClass(plan, cid, pool, taken, avoid) {
    const c = plan.classes[cid], rnd = seeded(plan.id + ":" + cid), used = new Set(avoid || []), school = plan.days.map((d) => !!d.school);
    const codes = (c.standards || []).slice(), review = (c.spiral || []).filter((x) => !codes.includes(x));
    const mine = pool.filter((x) => inClass(x, cid) && !taken.has(x.id));
    const plans = (c.plans || []).slice(0, 5), notes = [], noteIds = new Set();
    const assess = c.assess && c.assess.kind && c.assess.kind !== "none" ? { kind: c.assess.kind, day: DK.indexOf(c.assess.day) } : null;
    const hw = homeworkPlan(c.homework, cid, school);
    // Each day's standard: the teacher's pick, else notes days take the next one not yet taught and other days follow the latest notes.
    const { focus, focusAll, untaught } = dayFocus(plans, codes, plans.map((k, i) => dayPicks((c.day || [])[i])), school);
    if (untaught.length) notes.push(LABEL[cid] + ": " + untaught.join(", ") + (untaught.length === 1 ? " has" : " have") + " no guided notes day this week. Pick it on a day in Plan the Week, or teach it another way.");
    // Bellringers: the teacher's picks as picked; days without picks get 2 from the week and 2 review.
    const bells = plan.days.map((d, i) => {
        if (!school[i]) return [];
        const pd = (c.day || [])[i] || {}, picks = (pd.bell || []).filter((b) => b && b.q);
        picks.forEach((b) => { if (b.id) used.add(b.id); });
        // A "Which…" bellringer carries its choices (it was printed without them before Nov 30, so it could not be answered).
        if (picks.length) return picks.map((b) => { const x = b.id && mine.find((y) => y.id === b.id); return { q: x && x.q === b.q ? asked(x) : b.q, a: b.a, std: b.std, src: "bank", bankId: b.id }; });
        // Review problems: short ones first, so the week fits the bellringer sheet with room to work (Nov 30); longer ones only when the bank runs short.
        const answerable = (x) => !mcOnly(x) || (Array.isArray(x.choices) && x.choices.length >= 2);   // never a "Which…" with no choices to print
        const quick = (x) => answerable(x) && String(x.q).length <= 110 && String(asked(x)).length <= 170 && paperOk(110)(x);
        const two = (codes2, lv) => { const l = take(mine, codes2, 2, used, rnd, lv, quick); return l.length < 2 ? l.concat(take(mine, codes2, 2 - l.length, used, rnd, lv, answerable)) : l; };
        // (this week's standards keep their usual pick: their short problems are the notes' error detectives and exit tickets)
        const got = take(mine, codes, 2, used, rnd, undefined, answerable).concat(review.length ? two(review, [1, 2, 3]) : take(mine, codes, 2, used, rnd, [1, 2, 3], answerable));
        return got.map((x) => ({ q: asked(x), a: x.a, std: x.std, src: "bank", bankId: x.id }));
    });
    const out = { label: LABEL[cid] || c.label || cid, cls: LABEL[cid] || cid, weekLT: "", bellSeconds: 300, links: [], days: [] };
    const sdDay = c.activity && c.activity.type === "Speed dating" ? DK.indexOf(c.activity.day) : -1;
    // Every quiz or test day (Dec 6: a class can have a quiz Tuesday and a test Friday). The main one (assess) gets the printed paper.
    const qDays = plans.map((k, i) => (school[i] && /^(Quiz|Test)$/.test(k) ? i : -1)).filter((i) => i >= 0);
    if (!qDays.length && assess && assess.day >= 0) qDays.push(assess.day);
    const qWord = (k) => (plans[k] === "Test" || (plans[k] !== "Quiz" && assess && assess.kind === "test") ? "Test" : "Quiz");
    plan.days.forEach((d, i) => {
        const pd = (c.day || [])[i] || {}, name = DAYS[i], date = fmtDate(d.date);
        if (!school[i]) { out.days.push({ name, title: name, date, agendaLine: "No School" + (d.event ? ": " + d.event : ""), short: "No school", bell: "", agenda: ["No School"], supplies: [], reminders: [], lt: "", problems: [] }); return; }
        const kind = d.type === "out" ? "Sub day" : plans[i] || "Practice";
        let line = d.type === "out" ? "Sub Day: Review Worksheet" : agendaFor(kind, focusAll[i], cid, c.topic, pd);
        if (hw && hw.due && name === hw.due) line += " (" + (cid === "7th" ? "Extra Practice" : "Homework Packet") + " due)";
        if (d.type === "half") line += " (Half Day)";
        const sup = ["Bellringer"]; if (SUPPLY[kind]) sup.push(SUPPLY[kind]); if (hw && (hw.days.includes(i) || name === hw.due)) sup.push(cid === "7th" ? "Extra Practice" : "Homework"); sup.push("Pencil");
        const rem = [];
        const nx = qDays.find((k) => k >= i);
        if (nx != null) rem.push(qWord(nx) + " " + (nx === i ? "today" : nx === i + 1 ? "tomorrow" : DAYS[nx]));
        if (hw && hw.due) { const di = DAYS.indexOf(hw.due); if (di === i) rem.push("Turn in your " + (cid === "7th" ? "Extra Practice" : "Homework Packet")); else if (di > i) rem.push((cid === "7th" ? "Extra Practice" : "Homework Packet") + " due " + hw.due); }
        if (sdDay === i + 1) rem.push("Speed Dating tomorrow");
        const tl = topicShort(c.topic).toLowerCase();
        const lt = (pd.lt || "").trim() || (qDays.includes(i) ? "I can show what I know about " + tl + "." : kind === "Speed dating" ? "I can solve " + tl + " problems and check a partner's work." : NEW.includes(kind) ? ican(focus[i], cid) || "I can practice " + tl + "." : "I can review " + tl + " and fix my mistakes.");
        out.days.push({ name, title: name, date, agendaLine: line, short: kind.toLowerCase(), bell: "Bellringer Sheet", agenda: line.replace(/\s*\([^)]*\)$/, "").split(/\s+\+\s+/), supplies: sup, reminders: rem.slice(0, 2), lt, problems: bells[i] });
    });
    out.weekLT = ican(codes.find((x) => STD_EXAMPLES[x]) || codes[0], cid) || "I can " + topicShort(c.topic).toLowerCase() + ".";
    // Guided notes on each "Guided notes" day, first: the teaching day gets the bank's best worked examples, and the quiz,
    // homework, cards and study guide then skip whatever the notes used. Notes may match the other 8th class's notes
    // (different students), so they draw from the whole class pool and never block 8th Accelerated's quiz or homework.
    const noteDays = plans.map((k, i) => (k === "Guided notes" && school[i] && plan.days[i].type !== "out" ? i : -1)).filter((i) => i >= 0);
    if (noteDays.length) {
        // Notes take problems without choices first, so the quiz and the cards keep the multiple choice ones (their wrong
        // choices fill the keys' likely wrong answers).
        const all = pool.filter((x) => inClass(x, cid)), take2 = (list, k, set, lv, ok = () => true) => { const got = take(all, list, k, set, rnd, lv, (x) => ok(x) && !mcOk(x)); if (got.length < k) got.push(...take(all, list, k - got.length, set, rnd, lv, ok)); return got; };
        const pick = (list, k, lv, ok) => { const got = take2(list, k, used, lv, ok); got.forEach((x) => noteIds.add(x.id)); return got; };
        // The modified group gets its own notes, so they may repeat the regular notes' problems (never a bellringer).
        const modUsed = new Set(used), modPick = (list, k, lv, ok) => { const got = take2(list, k, modUsed, lv, ok); got.forEach((x) => { noteIds.add(x.id); used.add(x.id); }); return got; };
        const lw = (plan.brief && plan.brief.classes && plan.brief.classes[cid] && plan.brief.classes[cid].lastWeek) || {};
        const warm = review.length ? review : (lw.standards || []).filter((x) => !codes.includes(x));
        noteDays.forEach((i) => {
            const code = focus[i], list = focusAll[i]; if (!code) return;
            const [, m, d] = String(plan.days[i].date).split("-").map(Number);
            const nt = notesFor(cid, list, DAYS[i], m + "/" + d, pick, warm.length ? warm : codes, rnd);
            if ((nt.examples || []).length < 2) notes.push(LABEL[cid] + ", " + DAYS[i] + ": the bank had only " + nt.examples.length + " worked example" + (nt.examples.length === 1 ? "" : "s") + " for " + list.join(" and ") + ", so look over the notes.");
            list.filter((x) => !STD_NOTES[x]).forEach((x) => notes.push(LABEL[cid] + ", " + DAYS[i] + ": no big idea or steps are written for " + x + " yet (data/stdNotes.js), so " + (list.length > 1 ? "its part of the notes has" : "those notes have") + " no big idea box."));
            out.days[i].notes = nt;
            if (cid === "8th") out.days[i].modNotes = modNotesFor(list, modPick);
        });
    }
    // Quiz or test: multiple choice from the bank, about 3 on-ramp, 5 on level, 2 stretch in every 10.
    if (assess && assess.day >= 0 && !c.assess.teacherWrites && school[assess.day]) {
        const n = assess.kind === "test" ? 20 : 10, want = [[1, Math.round(n * 0.3)], [2, Math.round(n * 0.5)], [3, n - Math.round(n * 0.3) - Math.round(n * 0.5)]];
        let items = []; want.forEach(([lv, k]) => { items = items.concat(take(mine, codes, k, used, rnd, [lv], (x) => x.lvl === lv && mcOk(x))); });
        if (items.length < n) items = items.concat(take(mine, codes, n - items.length, used, rnd, [2, 1, 3], mcOk));
        items.sort((a, b) => a.lvl - b.lvl || codes.indexOf(a.std) - codes.indexOf(b.std));
        const word = assess.kind === "test" ? "Test" : "Quiz";
        if (items.length) {
            out.quiz = { kind: assess.kind, title: word + ": " + topicShort(c.topic), day: assess.day, calculator: false, directions: "Read each question carefully. Circle the best answer. Show your work.",
                items: items.map((x) => Object.assign(prob(x), { choices: x.choices.slice(), pts: 2, wrong: wrongOf(x) })), scoring: "" };
            if (cid === "8th") {   // the modified group: 3 choices, on-ramp problems, 6 bonus questions from earlier topics
                const short = (n) => (x) => mcOk(x) && cardOk(x) && String(x.q).length <= n;   // the modified quiz has fixed boxes: short on-ramp problems
                const mi = take(mine, codes, 6, used, rnd, [1, 2], (x) => short(90)(x) && x.lvl <= 2).map((x) => Object.assign(prob(x), { choices: three(x, rnd) }));
                const lw = (plan.brief && plan.brief.classes && plan.brief.classes[cid] && plan.brief.classes[cid].lastWeek) || {}, earlier = (review.length ? review : (lw.standards || [])).filter((x) => !codes.includes(x));
                let bonus = take(mine, earlier.length ? earlier : codes, 6, used, rnd, [1, 2], short(110));
                if (bonus.length < 6) bonus = bonus.concat(take(mine, codes, 6 - bonus.length, used, rnd, [1, 2], short(110)));
                out.quiz.modified = { title: word + ": " + topicShort(c.topic) + " (A)", items: mi, bonus: bonus.map((x) => Object.assign(prob(x), { choices: three(x, rnd) })) };
            }
            if (items.length < n) notes.push(LABEL[cid] + ": the bank had " + items.length + " multiple choice problems for this " + word.toLowerCase() + " (wanted " + n + ").");
        }
    }
    // Homework packet (8th) or extra practice (7th): the day's standard, on-ramp and on level, with a Show Steps worked example.
    if (hw && hw.days.length) {
        const word = cid === "7th" ? "Extra Practice" : "Homework Packet";
        const fOf = (n) => (codes.length ? codes[n % codes.length] : ""), rest = (f) => [f].concat(codes.filter((x) => x !== f));
        const days = hw.days.map((i, n) => {
            const f = focus[i] || fOf(n), fl = focus[i] ? focusAll[i] : [f], ex = take(mine, [f], 1, used, rnd, [1, 2], goodExample)[0];   // that night's standards (the day's own; the first gets the example), or none
            const steps = ex ? walkLines(ex).map((l) => l.m + (l.why ? "  (" + l.why.replace(/\.$/, "") + ")" : "")) : [];
            const ps = take(mine, fl, hw.per, used, rnd, [1, 2], (x) => x.lvl <= 2); if (ps.length < hw.per) ps.push(...take(mine, rest(f), hw.per - ps.length, used, rnd, [1, 2, 3]));
            const sks = fl.map((x) => skillOf(x)).filter(Boolean);
            return { day: DAYS[i], heading: DAYS[i] + " Problems" + (sks.length && sks.length === fl.length ? ": " + sks.join(" and ") : ""), example: ex ? { q: ex.q, steps: steps.concat(["Answer: " + ex.a]) } : undefined, problems: ps.map((x) => prob(x)) };
        });
        out.homework = { title: cid === "7th" ? "Weekly Extra Practice" : "Weekly Homework Packet", subtitle: LABEL[cid] + " Mathematics" + (hw.due ? " • Due " + hw.due : ""),
            directions: "Do each day's problems that night. Read the worked example first, then show your work.", file: cid === "7th" ? "Extra Practice" : word + " (Due " + (hw.due || "Thursday") + ")", days };
        if (cid === "8th") out.modHomework = { title: "Modified Homework Packet", file: "Modified Homework Packet (Due " + (hw.due || "Thursday") + ")", errors: [],
            days: hw.days.map((i, n) => { const f = focus[i] || fOf(n), fl = focus[i] ? focusAll[i] : [f], ex = take(mine, [f], 1, used, rnd, [1, 2], goodExample)[0];
                const ps = take(mine, fl.concat(rest(f).filter((x) => !fl.includes(x))), 3, used, rnd, [1, 2], (x) => x.lvl <= 2);
                return { day: i, example: ex ? { q: ex.q, steps: walkLines(ex).map((l) => l.m), answer: ex.a } : undefined, problems: ps.map((x) => prob(x)) }; }) };
    }
    // Speed dating (after the quiz and homework, before the study guide): 40 different short problems, week standards first, then review, then the rest of the unit.
    const beforeCards = new Set([...used].filter((x) => !noteIds.has(x)));   // when short, the study guides may reuse a card or a notes problem, never a quiz or homework problem
    if (sdDay >= 0 && school[sdDay]) {
        const unit = ((STANDARDS[cid] || {}).units || []).find((u) => u.standards.some((x) => codes.includes(x.code)));
        const tiers = [codes, review, unit ? unit.standards.map((x) => x.code).filter((x) => !codes.includes(x) && !review.includes(x)) : []];
        let cards = [];   // cards with multiple choice first: their wrong choices become the key's likely wrong answers
        [(x) => cardOk(x) && mcOk(x) && !mcOnly(x), (x) => cardOk(x) && !mcOnly(x), (x) => cardOk(x) && asked(x).length <= 120].forEach((ok) => tiers.forEach((t) => { if (cards.length < 40 && t.length) cards = cards.concat(take(mine, t, 40 - cards.length, used, rnd, [2, 1, 3], ok)); }));
        if (cards.length < 40) {   // still short: a review day may bring back a problem from this week's notes (never a quiz or homework one)
            const soft = new Set([...used].filter((x) => !noteIds.has(x)));
            tiers.forEach((t) => { if (cards.length < 40 && t.length) { const got = take(mine, t, 40 - cards.length, soft, rnd, [2, 1, 3], (x) => cardOk(x) && (!mcOnly(x) || asked(x).length <= 120)); got.forEach((x) => used.add(x.id)); cards = cards.concat(got); } });
        }
        const seen = new Set(); cards = cards.filter((x) => { const k = String(x.q).trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
        if (cards.length >= 40) out.speedDating = { title: topicShort(c.topic), prefix: (sdDay + 1) + " " + DAYS[sdDay], rounds: 8, standardNote: "Built on Anchor Board from the standards bank: " + codes.join(", ") + ".",
            cards: cards.slice(0, 40).map((x) => Object.assign(prob(x), { skill: skillOf(x.std, cid) || x.std, wrong: wrongOf(x) })) };
        else notes.push(LABEL[cid] + ": only " + cards.length + " bank problems fit on speed dating cards, so there is no speed dating set.");
    }
    // Study guide (last: it takes what is left): on a "Practice + study guide" or test week; 8th also gets the modified group's 3-part guide.
    if ((plans.includes("Practice + study guide") || (assess && assess.kind === "test")) && codes.length) {
        const sgDay = plans.indexOf("Practice + study guide");
        // The modified group gets its own guide and its own homework, so its guide may share with the regular guide and
        // the regular homework packet (never a quiz problem or its own homework).
        const regHw = new Set(); JSON.stringify(out.homework || {}, (k, v) => { if (k === "bankId") regHw.add(v); return v; });
        const modSoft = new Set([...beforeCards].filter((id) => !regHw.has(id)));
        out.studyGuide = Object.assign(studyGuideFor(cid, c, codes, grabber(mine, used, beforeCards, rnd), rnd, assess, (i) => { const [, m, d] = String(plan.days[i].date).split("-").map(Number); return m + "/" + d; }), sgDay >= 0 ? { prefix: "0 Weekly" } : {});
        if (cid === "8th") out.modStudyGuide = modStudyGuideFor(cid, c, codes, grabber(mine, used, modSoft, rnd));
    }
    used.forEach((x) => { if (!noteIds.has(x)) taken.add(x); });
    return { cls: out, notes };
}

/** The whole week from a saved plan (teacher/{uid}/plans/<id>). Resolves { week, notes }.
    opts.avoid: bank ids already on paper (a mid-week replan keeps the taught days), never picked again. */
export async function buildWeekFromPlan(plan, opts = {}) {
    if (!plan || !Array.isArray(plan.days) || !plan.classes) throw new Error("There is no plan for this week yet.");
    const pool = await loadWalkItems(), taken = new Set(), notes = [];
    const week = { id: plan.id, label: plan.label, dates: plan.dates, monday: plan.monday, built: { by: "site", at: Date.now() }, classes: {} };
    // 8th first, so 8th Accelerated (built after it) never gets the same quiz, homework or card problem.
    const ids = ORDER.filter((k) => plan.classes[k]).concat(Object.keys(plan.classes).filter((k) => !ORDER.includes(k)));
    const acc = new Set();
    for (const cid of ids) {
        const r = buildClass(plan, cid, pool, cid === "8th-acc" ? acc : new Set(), opts.avoid);
        week.classes[cid] = r.cls; notes.push(...r.notes);
        if (cid === "8th") [r.cls.quiz && r.cls.quiz.items, r.cls.quiz && r.cls.quiz.modified && r.cls.quiz.modified.items, r.cls.speedDating && r.cls.speedDating.cards, ...((r.cls.homework && r.cls.homework.days) || []).map((d) => d.problems)].forEach((l) => (l || []).forEach((x) => x.bankId && acc.add(x.bankId)));
    }
    let n = 0; Object.values(week.classes).forEach((c) => { c.days.forEach((d) => (n += d.problems.length)); n += ((c.studyGuide && c.studyGuide.practice) || []).reduce((a, p) => a + p.parts.reduce((b, x) => b + x.problems.length, 0), 0) + ((c.quiz && c.quiz.items) || []).length + ((c.speedDating && c.speedDating.cards) || []).length + ((c.homework && c.homework.days) || []).reduce((a, d) => a + d.problems.length, 0); });
    week.checked = { n, at: Date.now(), src: "bank" };
    return { week, notes };
}

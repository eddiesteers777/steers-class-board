/* ==========================================
   Anchor Board — build a week on the site, from the plan and the question bank (Nov 28, Eddie: "Why does the guided notes,
   study guide and homework need Claude? Can we work on it not needing it now").

   buildWeekFromPlan(plan) -> a week file in the same shape Claude's save_week_file writes (tools/weekly_kit/README.md),
   so Week Review checks it, prints it, saves it to Drive and approves it exactly the same way.
   Phase 1: every day (agenda line, target, supplies, reminders, bellringers), speed dating, the homework packet or
   extra practice (8th also the modified packet), and the quiz or test (8th also the modified quiz with 3 choices and
   6 bonus questions). Guided notes and the study guide still come from Claude until phases 2 and 3.

   Every problem is a standards-bank problem (checked when the bank was built), so every answer is the bank's key.
   Worked examples and "work" lines come from Show Steps (js/walk.js), which checks each line against the key.
   Nothing here invents a problem or an answer. Picks are seeded by week and class, so building again gives the same week.
   8th Accelerated never shares a quiz, homework or speed dating problem with 8th Grade.
========================================== */
import { loadWalkItems, walkOf } from "./walkBank.js?v=14";
import { inClass } from "./stdBank.js?v=6";
import { STD_EXAMPLES } from "../data/stdExamples.js?v=1";
import { STANDARDS } from "../data/standards.js?v=60";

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
const prob = (x, extra) => Object.assign({ q: x.q, a: x.a, work: workOf(x), std: x.std, src: "bank", bankId: x.id }, extra || {});

/* ---------- words ---------- */
const topicShort = (t) => String(t || "").replace(/^(Topic|Unit)\s+[\w.]+:\s*/i, "").trim() || "Review";
const skillOf = (code) => { const s = STD_EXAMPLES[code] && STD_EXAMPLES[code].skill; return s && !/\?$/.test(s) ? s : ""; };
function ican(code, cls) {
    const ex = STD_EXAMPLES[code]; if (ex && ex.plain) return ex.plain.replace(/,? because.*$/i, ".").replace(/\.\.$/, ".");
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
    const sk = skillOf(focus, cls) || topicShort(topic), tp = topicShort(topic);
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

/* ---------- one class ---------- */
function buildClass(plan, cid, pool, taken) {
    const c = plan.classes[cid], rnd = seeded(plan.id + ":" + cid), used = new Set(), school = plan.days.map((d) => !!d.school);
    const codes = (c.standards || []).slice(), review = (c.spiral || []).filter((x) => !codes.includes(x));
    const mine = pool.filter((x) => inClass(x, cid) && !taken.has(x.id));
    const plans = (c.plans || []).slice(0, 5), notes = [];
    const assess = c.assess && c.assess.kind && c.assess.kind !== "none" ? { kind: c.assess.kind, day: DK.indexOf(c.assess.day) } : null;
    const hw = homeworkPlan(c.homework, cid, school);
    // New-content days take the week's standards in order; the rest look at the whole week.
    let nk = 0; const focus = plans.map((k) => (NEW.includes(k) && codes.length ? codes[nk++ % codes.length] : ""));
    focus.forEach((f, i) => { if (!f) focus[i] = codes[Math.max(0, Math.min(codes.length - 1, nk - 1))] || codes[0] || ""; });
    // Bellringers: the teacher's picks as picked; days without picks get 2 from the week and 2 review.
    const bells = plan.days.map((d, i) => {
        if (!school[i]) return [];
        const pd = (c.day || [])[i] || {}, picks = (pd.bell || []).filter((b) => b && b.q);
        picks.forEach((b) => { if (b.id) used.add(b.id); });
        if (picks.length) return picks.map((b) => ({ q: b.q, a: b.a, std: b.std, src: "bank", bankId: b.id }));
        const got = take(mine, codes, 2, used, rnd).concat(take(mine, review.length ? review : codes, 2, used, rnd, [1, 2, 3]));
        return got.map((x) => ({ q: x.q, a: x.a, std: x.std, src: "bank", bankId: x.id }));
    });
    const out = { label: LABEL[cid] || c.label || cid, cls: LABEL[cid] || cid, weekLT: "", bellSeconds: 300, links: [], days: [] };
    const sdDay = c.activity && c.activity.type === "Speed dating" ? DK.indexOf(c.activity.day) : -1;
    plan.days.forEach((d, i) => {
        const pd = (c.day || [])[i] || {}, name = DAYS[i], date = fmtDate(d.date);
        if (!school[i]) { out.days.push({ name, title: name, date, agendaLine: "No School" + (d.event ? ": " + d.event : ""), short: "No school", bell: "", agenda: ["No School"], supplies: [], reminders: [], lt: "", problems: [] }); return; }
        const kind = d.type === "out" ? "Sub day" : plans[i] || "Practice";
        let line = d.type === "out" ? "Sub Day: Review Worksheet" : agendaFor(kind, focus[i], cid, c.topic, pd);
        if (hw && hw.due && name === hw.due) line += " (" + (cid === "7th" ? "Extra Practice" : "Homework Packet") + " due)";
        if (d.type === "half") line += " (Half Day)";
        const sup = ["Bellringer"]; if (SUPPLY[kind]) sup.push(SUPPLY[kind]); if (hw && (hw.days.includes(i) || name === hw.due)) sup.push(cid === "7th" ? "Extra Practice" : "Homework"); sup.push("Pencil");
        const rem = [];
        if (assess && assess.day >= i) rem.push(assess.day === i ? (assess.kind === "test" ? "Test today" : "Quiz today") : (assess.kind === "test" ? "Test " : "Quiz ") + (assess.day === i + 1 ? "tomorrow" : DAYS[assess.day]));
        if (hw && hw.due) { const di = DAYS.indexOf(hw.due); if (di === i) rem.push("Turn in your " + (cid === "7th" ? "Extra Practice" : "Homework Packet")); else if (di > i) rem.push((cid === "7th" ? "Extra Practice" : "Homework Packet") + " due " + hw.due); }
        if (sdDay === i + 1) rem.push("Speed Dating tomorrow");
        const tl = topicShort(c.topic).toLowerCase();
        const lt = (pd.lt || "").trim() || (assess && assess.day === i ? "I can show what I know about " + tl + "." : kind === "Speed dating" ? "I can solve " + tl + " problems and check a partner's work." : NEW.includes(kind) ? ican(focus[i], cid) || "I can practice " + tl + "." : "I can review " + tl + " and fix my mistakes.");
        out.days.push({ name, title: name, date, agendaLine: line, short: kind.toLowerCase(), bell: "Bellringer Sheet", agenda: line.replace(/\s*\([^)]*\)$/, "").split(/\s+\+\s+/), supplies: sup, reminders: rem.slice(0, 2), lt, problems: bells[i] });
    });
    out.weekLT = ican(codes.find((x) => STD_EXAMPLES[x]) || codes[0], cid) || "I can " + topicShort(c.topic).toLowerCase() + ".";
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
            const f = fOf(n), ex = take(mine, [f], 1, used, rnd, [1, 2], goodExample)[0];   // the example is always the day's own standard, or none
            const steps = ex ? walkLines(ex).map((l) => l.m + (l.why ? "  (" + l.why.replace(/\.$/, "") + ")" : "")) : [];
            const ps = take(mine, [f], hw.per, used, rnd, [1, 2], (x) => x.lvl <= 2); if (ps.length < hw.per) ps.push(...take(mine, rest(f), hw.per - ps.length, used, rnd, [1, 2, 3]));
            return { day: DAYS[i], heading: DAYS[i] + " Problems" + (skillOf(f) ? ": " + skillOf(f) : ""), example: ex ? { q: ex.q, steps: steps.concat(["Answer: " + ex.a]) } : undefined, problems: ps.map((x) => prob(x)) };
        });
        out.homework = { title: cid === "7th" ? "Weekly Extra Practice" : "Weekly Homework Packet", subtitle: LABEL[cid] + " Mathematics" + (hw.due ? " • Due " + hw.due : ""),
            directions: "Do each day's problems that night. Read the worked example first, then show your work.", file: cid === "7th" ? "Extra Practice" : word + " (Due " + (hw.due || "Thursday") + ")", days };
        if (cid === "8th") out.modHomework = { title: "Modified Homework Packet", file: "Modified Homework Packet (Due " + (hw.due || "Thursday") + ")", errors: [],
            days: hw.days.map((i, n) => { const f = fOf(n), ex = take(mine, [f], 1, used, rnd, [1, 2], goodExample)[0];
                const ps = take(mine, rest(f), 3, used, rnd, [1, 2], (x) => x.lvl <= 2);
                return { day: i, example: ex ? { q: ex.q, steps: walkLines(ex).map((l) => l.m), answer: ex.a } : undefined, problems: ps.map((x) => prob(x)) }; }) };
    }
    // Speed dating (last, so the quiz and homework get first pick): 40 different short problems, week standards first, then review, then the rest of the unit.
    if (sdDay >= 0 && school[sdDay]) {
        const unit = ((STANDARDS[cid] || {}).units || []).find((u) => u.standards.some((x) => codes.includes(x.code)));
        const tiers = [codes, review, unit ? unit.standards.map((x) => x.code).filter((x) => !codes.includes(x) && !review.includes(x)) : []];
        let cards = [];   // cards with multiple choice first: their wrong choices become the key's likely wrong answers
        [(x) => cardOk(x) && mcOk(x), cardOk].forEach((ok) => tiers.forEach((t) => { if (cards.length < 40 && t.length) cards = cards.concat(take(mine, t, 40 - cards.length, used, rnd, [2, 1, 3], ok)); }));
        const seen = new Set(); cards = cards.filter((x) => { const k = String(x.q).trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
        if (cards.length >= 40) out.speedDating = { title: topicShort(c.topic), prefix: (sdDay + 1) + " " + DAYS[sdDay], rounds: 8, standardNote: "Built on Anchor Board from the standards bank: " + codes.join(", ") + ".",
            cards: cards.slice(0, 40).map((x) => Object.assign(prob(x), { skill: skillOf(x.std, cid) || x.std, wrong: wrongOf(x) })) };
        else notes.push(LABEL[cid] + ": only " + cards.length + " bank problems fit on speed dating cards, so there is no speed dating set.");
    }
    used.forEach((x) => taken.add(x));
    return { cls: out, notes };
}

/** The whole week from a saved plan (teacher/{uid}/plans/<id>). Resolves { week, notes }. */
export async function buildWeekFromPlan(plan) {
    if (!plan || !Array.isArray(plan.days) || !plan.classes) throw new Error("There is no plan for this week yet.");
    const pool = await loadWalkItems(), taken = new Set(), notes = [];
    const week = { id: plan.id, label: plan.label, dates: plan.dates, monday: plan.monday, built: { by: "site", at: Date.now() }, classes: {} };
    // 8th first, so 8th Accelerated (built after it) never gets the same quiz, homework or card problem.
    const ids = ORDER.filter((k) => plan.classes[k]).concat(Object.keys(plan.classes).filter((k) => !ORDER.includes(k)));
    const acc = new Set();
    for (const cid of ids) {
        const r = buildClass(plan, cid, pool, cid === "8th-acc" ? acc : new Set());
        week.classes[cid] = r.cls; notes.push(...r.notes);
        if (cid === "8th") [r.cls.quiz && r.cls.quiz.items, r.cls.quiz && r.cls.quiz.modified && r.cls.quiz.modified.items, r.cls.speedDating && r.cls.speedDating.cards, ...((r.cls.homework && r.cls.homework.days) || []).map((d) => d.problems)].forEach((l) => (l || []).forEach((x) => x.bankId && acc.add(x.bankId)));
    }
    let n = 0; Object.values(week.classes).forEach((c) => { c.days.forEach((d) => (n += d.problems.length)); n += ((c.quiz && c.quiz.items) || []).length + ((c.speedDating && c.speedDating.cards) || []).length + ((c.homework && c.homework.days) || []).reduce((a, d) => a + d.problems.length, 0); });
    week.checked = { n, at: Date.now(), src: "bank" };
    return { week, notes };
}

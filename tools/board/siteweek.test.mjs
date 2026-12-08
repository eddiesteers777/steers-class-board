// Build the week on the site (js/siteWeek.js, Nov 28): a made-up plan in Plan the Week's shape goes in, a week file comes out
// that Week Review accepts. No browser, nothing saved. node tools/board/siteweek.test.mjs
import assert from "node:assert/strict";
const { buildWeekFromPlan, walkLines, dayFocus } = await import("../../js/siteWeek.js");
const { loadStdBank } = await import("../../js/stdBank.js?v=6");
const bank = new Map((await loadStdBank()).map((x) => [x.id, x]));
let checks = 0; const ok = (c, m) => { assert.ok(c, m); checks++; };

const days = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].map((date) => ({ date, school: true, event: "", type: "" }));
const cls = (topic, standards, plans, homework, quizDay) => ({ topic, standards, plans, homework, notes: "", spiral: [], day: [], assess: { kind: "quiz", day: quizDay, teacherWrites: false }, activity: { type: "Speed dating", day: "Tue" } });
const plan = { id: "week6", label: "Week 6", dates: "November 30–December 4", monday: "2026-11-30", nineWeeks: 2, days, status: "sent",
    classes: {
        "8th": cls("Topic 3: Functions", ["8.13", "8.25", "8.14"], ["Guided notes", "Speed dating", "Practice + study guide", "Practice", "Quiz"], "Homework Packet, Monday to Wednesday problems, due Friday", "Fri"),
        "7th": cls("Topic 2: Expressions", ["7.5", "7.7", "7.6"], ["Guided notes", "Speed dating", "Practice + study guide", "Quiz", "Review"], "Extra Practice, Monday to Wednesday, 3 problems a day", "Thu"),
        "8th-acc": cls("Unit 3: Inequalities", ["8.25", "Alg I.11", "8.13"], ["Guided notes", "Speed dating", "Practice + study guide", "Practice + study guide", "Quiz"], "Homework Packet, Monday to Wednesday problems, due Thursday", "Fri") } };
// the teacher's own picks on Monday stay exactly as picked
const pick = [...bank.values()].find((x) => x.std === "8.14" && x.lvl === 1);
plan.classes["8th"].day[0] = { bell: [{ id: pick.id, q: pick.q, a: pick.a, std: pick.std }], lt: "I can evaluate a function." };

const { week, notes } = await buildWeekFromPlan(plan), again = (await buildWeekFromPlan(plan)).week;
ok(JSON.stringify(week.classes) === JSON.stringify(again.classes), "building again gives the same week");
ok(week.id === "week6" && week.monday === "2026-11-30" && week.checked.src === "bank" && week.checked.n > 100, "id, Monday and the bank stamp");
ok(Array.isArray(notes), "notes come back");
const C = week.classes;
ok(Object.keys(C).join() === "8th,7th,8th-acc", "three classes in board order");
Object.entries(C).forEach(([k, c]) => {
    ok(c.days.length === 5 && c.days.every((d) => d.agendaLine && d.lt && d.problems.length >= 1), k + ": 5 days, each with an agenda line, a target and bellringers");
    ok(c.days[0].date === "November 30" && c.days[4].date === "December 4", k + ": dates match the calendar");
    const all = [...c.days.flatMap((d) => d.problems), ...c.quiz.items, ...c.speedDating.cards, ...c.homework.days.flatMap((d) => d.problems)];
    ok(all.every((x) => x.bankId && bank.get(x.bankId) && bank.get(x.bankId).a === x.a && x.q.startsWith(bank.get(x.bankId).q)), k + ": every problem and answer is the bank's own");
    ok(c.quiz.items.length === 10 && c.quiz.items.every((x) => String(x.a).split(/\s*;\s*/).every((v) => x.choices.includes(v))), k + ": 10 quiz questions, each answer among its choices");
    ok(c.quiz.items.every((x) => (x.wrong || []).every((w) => w.a !== x.a)), k + ": no likely wrong answer equals the answer");
    const qs = c.speedDating.cards.map((x) => String(x.q).trim().toLowerCase());
    ok(qs.length === 40 && new Set(qs).size === 40, k + ": 40 different speed dating cards");
    ok(c.speedDating.cards.every((x) => String(x.q).length <= 120), k + ": every card is short enough for page 1");
    ok(c.homework.days.length === 3 && c.homework.days.every((d) => d.problems.length === (k === "7th" ? 3 : 4)), k + ": homework Monday to Wednesday, the right count a day");
    const lines = c.homework.days.filter((d) => d.example).flatMap((d) => d.example.steps);
    ok(lines.every((l) => !/undefined|\[object|NaN/.test(l)), k + ": worked example lines read cleanly");
});
ok(C["8th"].homework.file === "Homework Packet (Due Friday)" && C["8th-acc"].homework.file === "Homework Packet (Due Thursday)", "the homework name carries each class's due day");
ok(C["8th"].days[4].agendaLine.includes("Homework Packet due") && C["8th"].days[4].reminders.includes("Quiz today"), "Friday says quiz today and homework due");
ok(C["7th"].quiz.day === 3 && C["7th"].days[3].agendaLine.startsWith("Quiz"), "7th's quiz sits on Thursday as planned");
ok(C["8th"].days[0].problems[0].bankId === pick.id && C["8th"].days[0].lt === "I can evaluate a function.", "the teacher's picks and target are kept");
const m = C["8th"].quiz.modified;
ok(m && m.items.length === 6 && m.items.every((x) => x.choices.length === 3 && x.choices.includes(x.a)), "8th modified quiz: 6 questions with exactly 3 choices");
ok(m.bonus.length === 6 && m.bonus.every((x) => x.choices.length <= 3 && x.choices.includes(x.a)), "8th modified quiz: 6 bonus questions");
ok(C["8th"].modHomework && C["8th"].modHomework.days.length === 3, "8th modified homework packet");
ok(!C["7th"].quiz.modified && !C["8th-acc"].quiz.modified, "only 8th has a modified quiz");
const ids = (c) => new Set([...c.quiz.items, ...c.speedDating.cards, ...c.homework.days.flatMap((d) => d.problems)].map((x) => x.bankId));
const a = ids(C["8th"]), b = ids(C["8th-acc"]);
ok([...b].every((x) => !a.has(x)), "8th Accelerated shares no quiz, card or homework problem with 8th Grade");
const w = walkLines(bank.get("7.6-07"));
ok(w && w[0].m.includes("(2x + 7) − (5x − 1)") && w[w.length - 1].m.includes("−3x + 8"), "Show Steps lines read as math, start to answer");
// Study guide (phase 2): 4 pages, every part's problems match its heading, never a quiz or homework problem
const bankIds = (o) => { const l = []; JSON.stringify(o || {}, (k, v) => { if (k === "bankId") l.push(v); return v; }); return l; };
for (const [k, c] of Object.entries(C)) {
    const g = c.studyGuide;
    ok(g && g.examples.length === 3 && g.practice.length === 2 && g.errors.length === 4, k + ": study guide has 3 examples, 2 practice pages and 4 error detectives");
    const ps = g.practice.flatMap((p) => p.parts.flatMap((x) => x.problems));
    ok(ps.length >= 12 && ps.every((x) => bank.get(x.bankId).a === x.a), k + ": at least 12 practice problems, answers from the bank");
    ok(g.practice.flatMap((p) => p.parts).filter((x) => !/Mixed review/.test(x.label)).every((x) => new Set(x.problems.map((y) => y.std)).size === 1), k + ": each named part practises one standard");
    ok(g.errors.filter((e) => e.correct).length === 1 && g.errors.every((e) => e.correct || !e.shown.endsWith(": " + e.fix.replace(/^The answer is (.*?)\. .*$/, "$1"))), k + ": one correct detective, the rest show a wrong answer");
    const never = new Set(bankIds(c.quiz).concat(bankIds(c.homework))), mine = bankIds(g);
    ok(mine.every((x) => !never.has(x)) && new Set(mine).size === mine.length, k + ": the study guide repeats no quiz or homework problem, nor itself");
}
const mg = C["8th"].modStudyGuide;
ok(mg && mg.parts.length === 3 && mg.parts.every((p) => p.example && p.problems.length === 3), "8th modified study guide: 3 parts, each with an example and 3 problems");
ok(mg.parts.every((p, i) => p.problems.every((x) => x.std === ["8.13", "8.25", "8.14"][i])), "8th modified study guide: each page's problems match its example's standard");
const modNever = new Set(bankIds(C["8th"].quiz).concat(bankIds(C["8th"].modHomework)));
ok(bankIds(mg).every((x) => !modNever.has(x)), "8th modified study guide repeats no quiz or modified homework problem");
ok(!C["7th"].modStudyGuide && !C["8th-acc"].modStudyGuide, "only 8th has a modified study guide");
// Guided notes (phase 3): Monday is "Guided notes" in every class
const { STD_NOTES } = await import("../../data/stdNotes.js?v=3");
for (const [code, e] of Object.entries(STD_NOTES)) {
    if (e.vocab) { const br = e.vocab.flatMap((v) => [...v.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].toLowerCase()));
        assert.ok(br.length === e.bank.length && e.bank.every((w) => br.filter((b) => b === w.toLowerCase()).length === 1), code + ": every word-bank word is one blank"); }
    assert.ok(e.big.length && e.steps.length && e.mod, code + ": big idea, steps, modified line");
}
ok(Object.keys(STD_NOTES).length >= 52, "notes words written for every 7th and 8th standard");
for (const [k, c] of Object.entries(C)) {
    const n = c.days[0].notes;
    ok(n && n.vocab && n.bigIdea.length && n.steps.length && n.targets.length, k + ": Monday notes have targets, vocabulary, big idea and steps");
    ok(n.warmup.length === 3 && n.examples.length >= 2 && n.guided && n.practice.reduce((t, p) => t + p.problems.length, 0) >= 4 && n.errors.length === 2 && n.exit.length === 2, k + ": warm-up, 2+ examples, guided practice, practice, 2 error detectives, 2 exit problems");
    ok(n.exit.every((x) => !x.a) && n.exitKey.length === 2 && n.exitKey.every(Boolean), k + ": exit answers only in the paper key");
    const bp = [...n.warmup, ...n.practice.flatMap((p) => p.problems)];
    ok(bp.every((x) => bank.get(x.bankId) && bank.get(x.bankId).a === x.a), k + ": notes answers are the bank's own");
    const qz = new Set(bankIds(c.quiz).concat(bankIds(c.homework)));
    ok(bankIds(n).every((x) => !qz.has(x)), k + ": the notes share no problem with the quiz or homework");
    ok(n.errors.filter((e) => e.correct).length === 1, k + ": one correct error detective");
    ok(!c.days.slice(1).some((d) => d.notes), k + ": notes only on the Guided notes day");
}
const mn = C["8th"].days[0].modNotes;
ok(mn && mn.idea && mn.steps.length && mn.examples.length >= 1 && mn.examples.every((e) => e.turn && e.turn.a) && mn.practice.length === 4 && mn.errors.length === 2, "8th modified notes: idea, steps, examples with a your-turn, 4 problems, 2 watch-outs");
ok(!C["7th"].days[0].modNotes && !C["8th-acc"].days[0].modNotes, "only 8th has modified notes");
// Content bank (Nov 28): every site standard has content; targets, hook, the Start here example and likely errors come from it
const SC = await import("../../js/stdContent.js?v=2"), { STANDARDS } = await import("../../data/standards.js?v=60");
for (const c of SC.COURSES) await SC.loadContent(c);
const siteCodes = [...new Set(Object.values(STANDARDS).flatMap((g) => (g.standards || []).map((x) => x.code)))];
ok(siteCodes.length === 393 && siteCodes.every((c) => { const e = SC.contentOf(c); return e && e.teacher.length === 2 && e.student.length === 2 && e.vocab.length && e.mistakes.length >= 2 && e.example.steps.length >= 3 && e.hook; }), "content bank: all 393 site standards, every field filled");
ok(SC.fx("(3/8) × (4/3) = 12/24") === "{3/8} × {4/3} = {12/24}" && SC.fx("(−3/4) ÷ 2") === "(−{3/4}) ÷ 2" && SC.fx("1/3³ and 0.5/2") === "1/3³ and 0.5/2", "content fractions stack, powers and decimals stay");
for (const [k, c] of Object.entries(C)) {
    const n = c.days[0].notes, code = plan.classes[k].standards[0];
    ok(JSON.stringify(n.targets) === JSON.stringify(SC.targetsOf(code)) && n.hook === SC.hookOf(code), k + ": notes targets and Where it's used come from the content bank");
    ok(n.examples[0].src === "content" || n.examples[0].src === "teacher", k + ": Start here is Eddie's own example or the content bank's");
    ok(c.days.filter((d) => d.lt && !d.notes).length >= 0 && c.days[0].lt.length > 10, k + ": Monday has a learning target");
}
for (const [k, c] of Object.entries(C)) {
    const n = c.days[0].notes, v = SC.vocabOf(plan.classes[k].standards[0]);
    ok(JSON.stringify(n.vocab) === JSON.stringify(v) && n.vocab.items.length >= 3 && n.vocab.items.every((x, j) => x.startsWith("[" + n.vocab.bank[j] + "]: ")), k + ": notes vocabulary is the content bank's, one blank per word");
    const w = c.studyGuide.words;
    ok(w.length >= 4 && w.length <= 6 && new Set(w.map((x) => x[0].toLowerCase())).size === w.length && w.every(([t, d]) => t && d && !d.toLowerCase().includes(t.toLowerCase())), k + ": study guide has 4 to 6 key words, no repeats, no giveaways");
}
ok(C["8th"].modStudyGuide.words.length >= 3 && C["8th"].modStudyGuide.words.length <= 4, "8th modified study guide: 3 or 4 key words");
const ce = C["7th"].days[0].notes.examples[0];
ok(ce.src === "content" && ce.steps.at(-1).why === "Check" && ce.steps.every((r) => !/\d\/\d/.test(r.m.replace(/\{[^}]*\}/g, "").replace(/\/\(/g, ""))), "7th Start here: the content example, fractions stacked, ends with its check");
ok(JSON.stringify(mn.errors) === JSON.stringify(SC.mistakesOf("8.13", 2)), "8th modified notes key: likely errors are the content bank's misconceptions");
// A standard with no stdNotes words (Alg I.20) still gets vocabulary from the content bank, and Week Review is told
const p2 = JSON.parse(JSON.stringify(plan)); p2.classes["8th-acc"].standards = ["Alg I.20", "Alg I.21"]; p2.classes["8th-acc"].topic = "Unit 4: Inequalities in two variables";
const r2 = await buildWeekFromPlan(p2), n2 = r2.week.classes["8th-acc"].days[0].notes;
ok(!STD_NOTES["Alg I.20"] && n2.vocab && n2.vocab.items.length >= 3 && n2.vocab.items.every((v) => /^\[[^\]]+\]: /.test(v)) && !n2.bigIdea, "Alg I.20: vocabulary from the content bank, no big idea box");
ok(r2.notes.some((x) => x.includes("Alg I.20") && x.includes("no big idea")), "Week Review notes say the Alg I.20 big idea is not written yet");
// Which standard each day teaches (Nov 29, Eddie: "Can there be a way to choose which standards are on those days")
const S3 = ["8.13", "8.25", "8.14"], ALL = [true, true, true, true, true];
let f = dayFocus(["Guided notes", "Practice", "Guided notes", "Speed dating", "Quiz"], S3, [], ALL);
ok(f.focus.join() === "8.13,8.13,8.25,8.25,8.25" && f.untaught.join() === "8.14", "notes days take untaught standards, practice follows the latest notes, the leftover is named");
f = dayFocus(["Guided notes", "Practice", "Guided notes", "Speed dating", "Quiz"], S3, ["8.14", "", "8.13"], ALL);
ok(f.focus.join() === "8.14,8.14,8.13,8.13,8.13" && f.untaught.join() === "8.25", "the teacher's picks win and steer the days after them");
f = dayFocus(["Guided notes", "Guided notes", "Guided notes", "Practice", "Quiz"], S3, ["", "", "8.13"], ALL);
ok(f.focus.join() === "8.25,8.14,8.13,8.13,8.13" && !f.untaught.length, "a later picked notes day is kept for its own day");
f = dayFocus(["Guided notes", "Guided notes", "Guided notes", "Practice", "Quiz"], ["7.6", "7.7"], [], ALL);
ok(f.focus.slice(0, 3).join() === "7.6,7.7,7.6" && !f.untaught.length, "more notes days than standards goes round again");
f = dayFocus(["Practice", "Speed dating", "Review", "Quiz", "Review"], S3, ["", "8.25"], ALL);
ok(f.focus[0] === "8.13" && f.focus[1] === "8.25" && !f.untaught.length, "no notes days: no leftover message, picks still kept");
ok(dayFocus(["Guided notes"], S3, ["9.99"], [true]).focus[0] === "8.13", "a pick that is not this week's standard is ignored");
{   // a built week follows the picks: Wednesday notes on 8.14 when the teacher picks it
    const p2 = JSON.parse(JSON.stringify(plan)); p2.id = "week6b";
    p2.classes["8th"].plans = ["Guided notes", "Practice", "Guided notes", "Speed dating", "Quiz"];
    p2.classes["8th"].day = [{ std: "8.25" }, {}, { std: "8.14" }, {}, {}];
    const r = await buildWeekFromPlan(p2), c8 = r.week.classes["8th"];
    ok(c8.days[0].notes && /8\.25/.test(c8.days[0].notes.standard) && /8\.14/.test(c8.days[2].notes.standard), "the built notes follow the teacher's picks");
    ok(c8.homework.days[0].problems.some((x) => x.std === "8.25") && c8.homework.days[2].problems.some((x) => x.std === "8.14"), "each homework night practises that day's standard");
    ok(r.notes.some((t) => /8\.13 has no guided notes day/.test(t)), "Week Review is told 8.13 has no notes day");
}
// Several standards on one day (Dec 6, Eddie: "Can you make it where I can select more than 1 standard for that day")
f = dayFocus(["Guided notes", "Practice", "Guided notes", "Practice", "Quiz"], S3, [["8.14", "8.13"], "", []], ALL);
ok(f.focusAll[0].join() === "8.13,8.14" && f.focus[0] === "8.13" && f.focusAll[1].join() === "8.13,8.14", "a day with two picks keeps both, in the week's order, and the next day follows both");
ok(f.focusAll[2].join() === "8.25" && !f.untaught.length, "the next notes day takes the standard nobody picked");
{
    const p3 = JSON.parse(JSON.stringify(plan)); p3.id = "week6c";
    p3.classes["8th"].plans = ["Guided notes", "Practice", "Guided notes", "Speed dating", "Quiz"];
    p3.classes["8th"].day = [{ std: "8.13", stds: ["8.13", "8.14"] }, {}, { std: "8.25" }, {}, {}];
    const r = await buildWeekFromPlan(p3), c8 = r.week.classes["8th"], n0 = c8.days[0].notes;
    ok(/8\.13/.test(n0.standard) && /8\.14/.test(n0.standard), "Monday's notes name both standards");
    const ids = [...n0.examples, ...n0.practice.flatMap((x) => x.problems), ...n0.exit].map((x) => x.bankId && bank.get(x.bankId)).filter(Boolean).map((x) => x.std);
    ok(ids.includes("8.13") && ids.includes("8.14"), "Monday's examples and practice come from both standards");
    ok(c8.days[0].modNotes && c8.days[0].modNotes.practice.some((x) => x.std === "8.13") && c8.days[0].modNotes.practice.some((x) => x.std === "8.14"), "the modified notes cover both");
    ok(c8.homework.days[0].problems.some((x) => x.std === "8.13") && c8.homework.days[0].problems.some((x) => x.std === "8.14"), "Monday night's homework practises both");
    ok(/ and /.test(c8.days[0].agendaLine) || c8.days[0].agendaLine.includes("Guided Notes"), "Monday's agenda line: " + c8.days[0].agendaLine);
    ok(/8\.25/.test(c8.days[2].notes.standard) && !/8\.13/.test(c8.days[2].notes.standard), "an older single pick still works");
    console.log("  agenda:", c8.days[0].agendaLine, "| title:", n0.title, "| hw:", c8.homework.days[0].heading);
}
// Dec 6: a quiz Tuesday and a test Friday in one class. Each day keeps its own plan; the test is the printed one.
{
    const p4 = JSON.parse(JSON.stringify(plan)); p4.id = "week6d";
    p4.classes["8th"].plans = ["Guided notes", "Quiz", "Speed dating", "Review game", "Test"];
    p4.classes["8th"].assess = { kind: "test", day: "Fri", teacherWrites: false, also: [{ kind: "quiz", day: "Tue" }] };
    const c8 = (await buildWeekFromPlan(p4)).week.classes["8th"];
    ok(c8.days[0].reminders.includes("Quiz tomorrow"), "Monday reminds about Tuesday's quiz: " + c8.days[0].reminders.join(" | "));
    ok(/show what I know/.test(c8.days[1].lt), "Tuesday's target is a quiz target");
    ok(c8.days[2].reminders.includes("Test Friday"), "Wednesday reminds about Friday's test: " + c8.days[2].reminders.join(" | "));
    ok(c8.days[4].reminders.includes("Test today") && /show what I know/.test(c8.days[4].lt), "Friday is the test");
    ok(c8.quiz && c8.quiz.kind === "test" && c8.quiz.day === 4, "the printed paper is Friday's test");
}
console.log("site-built week: " + checks + " checks passed");

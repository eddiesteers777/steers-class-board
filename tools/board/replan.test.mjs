// Change the rest of an approved week (js/replan.js, Nov 30): taught days and printed papers stay, the rest follows the new plan.
// No browser, nothing saved. node tools/board/replan.test.mjs
import assert from "node:assert/strict";
const { buildWeekFromPlan } = await import("../../js/siteWeek.js");
const R = await import("../../js/replan.js");
let checks = 0; const ok = (c, m) => { assert.ok(c, m); checks++; };
const J = (x) => JSON.stringify(x);

const days = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].map((date) => ({ date, school: true, event: "", type: "" }));
const cls = (topic, standards, plans, homework, quizDay) => ({ topic, standards, plans, homework, notes: "", spiral: [], day: [], assess: { kind: "quiz", day: quizDay, teacherWrites: false }, activity: { type: "Speed dating", day: "Thu" } });
const plan = { id: "week6", label: "Week 6", dates: "November 30–December 4", monday: "2026-11-30", days, status: "sent",
    classes: {
        "8th": cls("Topic 3: Functions", ["8.13", "8.25", "8.14"], ["Guided notes", "Guided notes", "Guided notes", "Speed dating", "Quiz"], "Homework Packet, Monday to Wednesday problems, due Friday", "Fri"),
        "7th": cls("Topic 2: Expressions", ["7.5", "7.7", "7.6"], ["Guided notes", "Guided notes", "Guided notes", "Speed dating", "Quiz"], "Extra Practice, Monday to Wednesday, 3 problems a day", "Fri") } };
const old = (await buildWeekFromPlan(plan)).week;

// taught days from the clock
ok(J(R.taughtDays(plan, new Date(2026, 11, 1, 10))) === J([true, false, false, false, false]), "Tuesday 10 AM: Monday is taught");
ok(J(R.taughtDays(plan, new Date(2026, 11, 1, 15, 30))) === J([true, true, false, false, false]), "Tuesday 3:30 PM: today counts as taught");
ok(J(R.taughtDays(plan, new Date(2026, 10, 29, 20))) === J([false, false, false, false, false]), "the Sunday before: nothing taught");
ok(J(R.taughtDays(plan, new Date(2026, 11, 7, 8))) === J([true, true, true, true, true]), "the next Monday: all taught");

// Eddie slows down: Tuesday's notes ran long, so Wednesday reteaches, the quiz moves to... still Friday, speed dating stays Thursday.
const next = JSON.parse(J(plan));
next.classes["8th"].plans = ["Guided notes", "Guided notes", "Practice", "Speed dating", "Quiz"];
next.classes["8th"].day[2] = { lt: "I can fix my mistakes with functions." };
next.classes["7th"].plans = ["Guided notes", "Guided notes", "Practice", "Guided notes", "Quiz"];
next.classes["7th"].activity = { type: "", day: "" };
const taught = [true, true, false, false, false];
const papers = R.papersOf(old, next, taught), pk = Object.fromEntries(papers.map((p) => [p.key, p.printed]));
ok(pk.bell === true && pk.homework === true, "bellringer sheet and homework packet count as printed once Monday is taught");
ok(pk.quiz === false && pk.speedDating === false && pk.notes === false, "quiz, cards and later notes are not printed yet");

const keep = { bell: true, homework: true };
const built = (await buildWeekFromPlan(Object.assign({ id: "week6" }, next), { avoid: R.keptIds(old, taught, keep) })).week;
const W = R.mergeWeek(old, built, taught, keep, 1);
for (const cid of ["8th", "7th"]) {
    const o = old.classes[cid], w = W.classes[cid];
    ok(J(w.days[0]) === J(o.days[0]) && J(w.days[1]) === J(o.days[1]), cid + ": Monday and Tuesday are exactly as taught");
    ok([2, 3, 4].every((i) => J(w.days[i].problems) === J(o.days[i].problems)), cid + ": later bellringers match the printed sheet");
    ok(J(w.homework) === J(o.homework) && J(w.modHomework) === J(o.modHomework), cid + ": homework packet stays as printed");
    ok(w.quiz && w.quiz.items.length, cid + ": the quiz is made again");
    const kept = R.keptIds(old, taught, keep), fresh = [...w.quiz.items, ...(J(w.speedDating) === J(o.speedDating) ? [] : (w.speedDating && w.speedDating.cards) || [])].map((x) => x.bankId);
    ok(fresh.every((id) => !kept.has(id)), cid + ": new papers never repeat a problem the class already has on paper");
}
ok(/practice/i.test(W.classes["8th"].days[2].agendaLine) && !W.classes["8th"].days[2].notes, "8th Wednesday follows the new plan (practice, no notes)");
ok(W.classes["8th"].days[2].lt === "I can fix my mistakes with functions.", "8th Wednesday takes the new target");
ok(W.classes["7th"].days[3].notes && !W.classes["7th"].speedDating, "7th Thursday is now notes, and the speed dating set is gone");
ok(J(W.built.replan.taught) === J([0, 1]) && W.built.replan.kept.join() === "bell,homework", "the week records what was kept");
ok(W.id === "week6" && W.monday === old.monday && Object.keys(W.classes).join() === Object.keys(old.classes).join(), "same week, same classes");

// nothing printed: later bellringers and homework follow the new plan too, still never repeating Monday/Tuesday
const W2 = R.mergeWeek(old, (await buildWeekFromPlan(Object.assign({ id: "week6" }, next), { avoid: R.keptIds(old, taught, {}) })).week, taught, {}, 1);
const kept2 = R.keptIds(old, taught, {});
ok([2, 3, 4].every((i) => W2.classes["8th"].days[i].problems.every((p) => !kept2.has(p.bankId))), "fresh bellringers never repeat a taught day's problem");
ok(J(W2.classes["8th"].days[0]) === J(old.classes["8th"].days[0]), "taught days stay even with nothing ticked");

// a taught speed dating day keeps its cards whatever the boxes say
const t3 = [true, true, true, true, false];
const W3 = R.mergeWeek(old, built, t3, {}, 1);
ok(J(W3.classes["8th"].speedDating) === J(old.classes["8th"].speedDating), "cards used on a taught day stay");
// the bank runs short once kept papers are set aside, but Thursday is still speed dating: the old cards stay
const noCards = JSON.parse(J(built)); delete noCards.classes["8th"].speedDating;
const W4 = R.mergeWeek(old, noCards, taught, keep, 1);
ok(J(W4.classes["8th"].speedDating) === J(old.classes["8th"].speedDating), "a speed dating day with no new set keeps the old cards");
const nn = R.liveNotes(["8th Grade, Monday: the bank had only 1 worked example for 8.13, so look over the notes.", "8th Grade: only 33 bank problems fit on speed dating cards, so there is no speed dating set.", "7th Grade, Friday: look."], taught, W4);
ok(nn.length === 1 && nn[0] === "7th Grade, Friday: look", "notes about taught days and sets the old week still supplies are dropped");
ok(R.redoWords([true, false, false, false, false]) === "Tuesday to Friday" && R.redoWords([true, false, true, false, true]) === "Tuesday, Thursday" && R.redoWords([true, true, true, true, true]) === "", "button words");
console.log("replan: " + checks + " checks passed");

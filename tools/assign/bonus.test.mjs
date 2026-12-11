// Dec 11 (Eddie): bonus questions on quizzes and tests. A right bonus answer adds its points; it never adds to the total;
// the grade stops at 100% (Eddie: "b"); a missed bonus question isn't in corrections. Online quizzes and tests only.
// Every expected number is worked by hand in the comment next to it.
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";

let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
const item = (q, a) => ({ q, a, ch: [] });
// Q1 10 pts, Q2 10 pts, Q3 a 5-point bonus. Each pins one problem so everyone sees the same one.
const skills = [
    { k: "a", w: 10, pin: 0, pool: [item("2 + 3", "5")] },
    { k: "b", w: 10, pin: 0, pool: [item("4 × 6", "24")] },
    { k: "c", w: 5, pin: 0, bx: 1, pool: [item("−3 − 4", "−7")] },
];
const def = { id: "t1", code: "123456", type: "test", title: "Bonus test", skills, opts: {} };
const names = { "5th": ["Ava R.", "Ben S.", "Cal T.", "Dee W."] };
const score = (ni, ans, d = def) => C.scoreRows(d, C.joinEntries([{ id: "u" + ni, data: { per: "5th", ni, done: true, ans } }], names, { test: true }))[0];
const A = (y) => ({ i: 0, y, at: 1 });

t("totals: regular points only; bonus counted apart", () => {
    assert.equal(C.testTotal(skills), 20);   // 10 + 10
    assert.equal(C.bonusTotal(skills), 5);
    assert.equal(C.isBonus(skills[2]), true); assert.equal(C.isBonus(skills[0]), false);
});
t("all right: 20 + 5 = 25 of 20, which stops at 100%", () => {
    const r = score(0, { 0: A("5"), 1: A("24"), 2: A("−7") });
    assert.equal(r.points, 20); assert.equal(r.bonus, 5); assert.equal(r.of, 20); assert.equal(r.grade, 1);
});
t("one regular miss made up by the bonus: (10 + 5) / 20 = 75%", () => {
    const r = score(1, { 0: A("5"), 1: A("23"), 2: A("−7") });
    assert.equal(r.points, 10); assert.equal(r.bonus, 5); assert.equal(r.grade, 0.75);
});
t("a wrong or blank bonus costs nothing: 10 / 20 = 50% either way", () => {
    assert.equal(score(2, { 0: A("5"), 1: A("23"), 2: A("7") }).grade, 0.5);
    const blank = score(2, { 0: A("5"), 1: A("23") });
    assert.equal(blank.grade, 0.5); assert.equal(blank.bonus, 0);
    assert.equal(blank.complete, 1, "a blank bonus doesn't make the test incomplete");
});
t("the bonus can only make up missed points: 15 + 5 of 20 = 100%, not more", () => {
    // Q1 right (10), Q2 hand-set to 5 of 10, bonus right (5): (10 + 5 + 5) / 20 = 1
    const d = Object.assign({}, def, { ov: { "5th|#3": { 1: 5 } } });
    const r = score(3, { 0: A("5"), 1: A("23"), 2: A("−7") }, d);
    assert.equal(r.points, 15); assert.equal(r.bonus, 5); assert.equal(r.grade, 1);
});
t("hand-set points on a bonus question count as bonus: (10 + 3) / 20 = 65%", () => {
    const d = Object.assign({}, def, { ov: { "5th|#0": { 2: 3 } } });
    const r = score(0, { 0: A("5"), 1: A("23"), 2: A("1") }, d);
    assert.equal(r.bonus, 3); assert.equal(r.grade, 0.65);
});
t("late credit applies to a bonus answer: half credit on 5 = 2.5; (10 + 2.5) / 20 = 62.5%", () => {
    // Q1 on time (at 1, full credit), Q2 wrong, the bonus late (at 2, half credit)
    const ans = { 0: A("5"), 1: A("23"), 2: { i: 0, y: "−7", at: 2 } };
    const s = C.testScore(skills, ans, (k, i, y) => C.isRight(skills[k].pool[i], y), (at) => (at === 2 ? 0.5 : 1));
    assert.deepEqual(s.parts.map((p) => p.pts), [10, 0, 2.5]);
    assert.equal(s.points, 10); assert.equal(s.bonus, 2.5); assert.equal(s.grade, 0.625);
});
t("a missed bonus question is not in corrections", () => {
    const rows = [score(2, { 0: A("5"), 1: A("23"), 2: A("7") })];
    const who = C.missedByStudent(def, rows)["5th|#2"];
    assert.deepEqual(who.q, [1], "only Q2");
    assert.deepEqual(who.l, [10]); assert.equal(who.g, 0.5); assert.equal(who.of, 20);
});
t("only the bonus missed: nothing to correct", () => {
    const rows = [score(0, { 0: A("5"), 1: A("24"), 2: A("1") })];
    assert.equal(C.missedByStudent(def, rows)["5th|#0"], undefined);
});
t("corrections win back on top of the bonus, still at most 100%", () => {
    // 75% with the bonus, missed Q2 (10 of 20), all fixed, half back: 0.75 + 10/20 × 0.5 = 1.0
    assert.equal(C.winBack({ g: 0.75, of: 20, l: [10] }, [{ grade: 1 }], 0.5), 1);
    // 50% (bonus missed), Q2 fixed, half back: 0.5 + 0.25 = 0.75
    assert.equal(C.winBack({ g: 0.5, of: 20, l: [10] }, [{ grade: 1 }], 0.5), 0.75);
});
t("the student's result: regular points, the bonus apart, and each bonus question marked", () => {
    const r = score(1, { 0: A("5"), 1: A("23"), 2: A("−7") });
    const res = C.resultDoc(Object.assign({}, def, { opts: { shown: "done", sol: "yes" }, status: "closed" }), r, null, 5);
    assert.equal(res.pts, 10); assert.equal(res.of, 20); assert.equal(res.bx, 5);
    assert.deepEqual(res.q.map((x) => !!x.bx), [false, false, true]);
    const none = C.resultDoc(def, score(2, { 0: A("5"), 1: A("23") }), "score", 5);
    assert.equal("bx" in none, false, "no bonus earned: nothing extra in the doc");
});
t("the public doc marks bonus questions on a test, never on practice", () => {
    const pub = C.publicDoc(Object.assign({}, def, { status: "open" }), names, "teacher");
    assert.deepEqual(pub.skills.map((x) => !!x.bx), [false, false, true]);
    assert.equal(pub.skills[2].pool[0].a, undefined, "still no answers in a test's public doc");
    const pr = C.publicDoc(Object.assign({}, def, { type: "practice", status: "open" }), names, "teacher");
    assert.deepEqual(pr.skills.map((x) => !!x.bx), [false, false, false]);
});
t("practice ignores the flag (weights, as before)", () => {
    const pdef = Object.assign({}, def, { type: "practice", opts: { need: 1 } });
    const log = [{ k: 0, i: 0, y: "5", o: 1, at: 1 }, { k: 2, i: 0, y: "−7", o: 1, at: 2 }];
    const r = C.scoreRows(pdef, C.joinEntries([{ id: "p", data: { per: "5th", ni: 0, lg: log } }], names))[0];
    assert.equal(Math.round(r.grade * 1000) / 1000, Math.round(15 / 25 * 1000) / 1000);   // (10 + 5) of weights 10 + 10 + 5
});
t("no bonus questions: exactly as before", () => {
    const plain = skills.slice(0, 2), s = C.testScore(plain, { 0: A("5"), 1: A("23") }, (k, i, y) => C.isRight(plain[k].pool[i], y));
    assert.equal(s.grade, 0.5); assert.equal(s.points, 10); assert.equal(s.bonus, 0); assert.equal(s.of, 20);
    assert.equal(s.parts.some((p) => "bx" in p), false);
});
console.log(n + " passed");

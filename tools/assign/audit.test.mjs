// Dec 10 audit of tests and corrections: the fixes, run on the real functions.
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";
import * as W from "../../js/padWork.js";
import { matchRoster } from "../../js/progress.js";
let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };

t("student's new test grade = teacher's (late credit, hand-set points)", () => {
    // 2 questions x 10 pts; Q1 right but late (5 of 10), Q2 wrong: g 0.25, l [10]; Q2 fully fixed, back 0.5
    const mine = { q: [1], i: [0], g: 0.25, of: 20, l: [10] };
    const fix = { type: "fix", opts: Object.assign({}, C.DEFAULTS, { back: 0.5, fixNeed: 1 }), skills: [{ w: 10, pool: [{ q: "a", a: "1" }] }, { w: 10, pool: [{ q: "b", a: "2" }] }] };
    const teacher = C.fixScore(fix, mine, [{ k: 1, i: 0, y: "2", o: 1, at: 1 }], (k, i, y) => y === "2").after;
    const student = C.afterFor(mine, mine.q, () => 1, 1, 0.5);
    assert.equal(teacher, 0.5); assert.equal(student, 0.5);
    assert.equal(C.afterFor({ g: 0.5, of: 20 }, [1], () => 1, 1, 0.5), C.newTestGrade(0.5, 1, 0.5), "no l: the old formula, as before");
    const doc = C.fixDoc({ skills: fix.skills }, mine); assert.deepEqual(doc.l, [10], "fixDoc carries l to the student");
});
t("finished: turned in, or answers saved and the test closed", () => {
    const open = { status: "open" }, closed = { status: "closed" };
    assert.equal(C.finished(open, { done: true, ans: {} }), true);
    assert.equal(C.finished(open, { ans: { 0: { y: "4" } } }), false, "still taking it");
    assert.equal(C.finished(closed, { ans: { 0: { y: "4" } } }), true, "the bell rang before Turn in");
    assert.equal(C.finished(closed, { ans: {} }), false, "nothing answered");
    assert.equal(C.finished(closed, { ans: { 0: { y: " " } } }), false);
    assert.equal(C.releaseDue({ status: "closed", opts: { shown: "done" } }, { ans: { 1: { y: "x" } } }), true);
});
t("makeup student who turned in is added to button-made corrections", () => {
    const lw = C.liveWho({ a: { q: [0], i: [1], g: 0.5, of: 2 } }, { a: { q: [0], i: [1], g: 0.5, of: 2 }, b: { q: [1], i: [0], g: 0.5, of: 2 } }, [{ key: "a", grade: 0.5, of: 2 }, { key: "b", grade: 0.5, of: 2, done: true }]);
    assert.ok(lw.b && lw.b.q[0] === 1);
});
t("Release scores (not answers) holds corrections' worked answers", () => {
    assert.equal(C.fixHold({ status: "open", opts: { shown: "none" }, rel: "score" }), 1);
    assert.equal(C.fixHold({ status: "open", opts: { shown: "none" }, rel: "answers" }), 0);
});
t("answer checker: a space between digits matters", () => {
    const typed = (a, y) => C.isRight({ a, ch: [], al: [] }, y);
    assert.equal(typed("1 1/2", "11/2"), false); assert.equal(typed("1{1/2}", "11/2"), false); assert.equal(typed("45", "4 5"), false);
    assert.equal(typed("4{2/3}", "42/3"), false); assert.equal(typed("-2 1/3", "-21/3"), false);
    assert.equal(typed("1 1/2", "1 1/2"), true); assert.equal(typed("1{1/2}", "3/2"), true); assert.equal(typed("x = 5", "x=5"), true); assert.equal(typed("3x + 2", "3x+2"), true); assert.equal(typed("15 toys", "15"), true);
});
t("multiple choice: another listed choice is wrong even when it tidies to the key", () => {
    assert.equal(C.isRight({ a: "x = 5", ch: ["x = 5", "5", "y = 5"], al: [] }, "5"), false);
    assert.equal(C.isRight({ a: "$5", ch: ["$5", "5", "6"], al: [] }, "5"), false);
    assert.equal(C.isRight({ a: "$5", ch: ["$5", "5", "6"], al: [] }, "$5"), true);
    assert.equal(C.isRight({ a: "$5", ch: ["$5", "5", "6"], al: ["5"] }, "5"), true, "unless the teacher counted it");
    assert.equal(C.isRight({ a: "x = 5", ch: ["x=5", "x = 6", "y = 5"], al: [] }, "x=5"), true, "a key typed differently from its choice still matches it");
});
t("paper student's question numbers are the printed order", () => {
    const def = { code: "123456", skills: [{ w: 1 }, { w: 1 }, { w: 1 }], opts: Object.assign({}, C.DEFAULTS, { shuffle: true }) };
    const row = { key: "1st|#0", per: "1st", ni: 0, done: true, ans: {}, ids: ["ext-1st-0"], grade: 0, of: 3, parts: [{ ok: false, w: 1, pts: 0 }, { ok: true, w: 1, pts: 1 }, { ok: false, w: 1, pts: 0 }] };
    const who = C.missedByStudent(def, [row]); assert.deepEqual(who["1st|#0"].n, [1, 3]);
});
t("roster matching doesn't guess between two last names", () => {
    assert.equal(matchRoster("Garcia Lopez, Maria", ["Maria G.", "Maria L."]), -1);
    assert.equal(matchRoster("Maria Garcia Lopez", ["Maria G.", "Maria L."]), -1);
    assert.equal(matchRoster("Jaylen Smith Jr.", ["Jaylen S.", "Jaylen J."]), 0);
    assert.equal(matchRoster("Ava Rodriguez", ["Ava R.", "Ben S."]), 0);
    assert.equal(matchRoster("Rodriguez, Ava", ["Ava Ro.", "Ava Ra."]), 0);
});
t("pad replay: same strokes, fast on a huge log", () => {
    const ops = [{ s: { id: 1 } }, { s: { id: 2 } }, { u: 1 }, { x: 1 }, { s: { id: 3 } }, { u: 1 }, { u: 1 }, { s: { id: 4 } }];
    assert.deepEqual(W.strokesAt(ops).map((s) => s.id), [1, 4]); assert.deepEqual(W.strokesAt(ops, 4).map((s) => s.id), []); assert.deepEqual(W.strokesAt(ops, 2).map((s) => s.id), [1, 2]);
    const big = Array.from({ length: 40000 }, (_, j) => ({ s: { p: [[j, j]] } })), t0 = Date.now(); assert.equal(W.strokesAt(big).length, 40000); assert.ok(Date.now() - t0 < 1000);
});
// Dec 10 audit #4: which questions a student missed leaves the public doc once their own doc has reached them
t("audit #4: which questions a student missed leaves the public doc once their own doc reached them", () => {
    const skills = [{ k: "a", std: "7.1", pool: [{ q: "1+1", a: "2" }] }, { k: "b", std: "7.2", pool: [{ q: "2+2", a: "4" }] }];
    const who = { "1st|#0": { q: [1], i: [0], n: [2], g: 0.5, of: 20, l: [10], y: ["5"] }, "1st|#1": { q: [0], i: [0], n: [1], g: 0.5, of: 20, l: [10] } };
    const btn = { type: "fix", code: "555555", title: "C", status: "open", periods: ["1st"], skills, opts: Object.assign({}, C.DEFAULTS), fix: { who, test: "t", pv: { "1st|#0": 1 } } };
    const pub = C.publicDoc(btn, { "1st": ["Ava R.", "Ben S."] }, "u");
    assert.equal(pub.fix.who["1st|#0"], 1, "reached: only a 1 on the public doc");
    assert.equal(JSON.stringify(pub.fix.who["1st|#1"]), JSON.stringify({ q: [0], i: [0], n: [1] }), "not reached yet (paper / other app): their list stays so they can start");
    assert.equal("pv" in pub.fix, false, "the reached marks themselves aren't published");
    assert.equal(/"(g|of|l|y)":/.test(JSON.stringify(pub.fix)), false, "still no grades or answers");
    const own = C.privDoc(btn, "1st|#0");
    assert.equal(JSON.stringify(C.fixMine(pub, own, "1st|#0")), JSON.stringify({ q: [1], i: [0], n: [2] }), "the student's page reads the list from their own doc");
    assert.equal(C.fixMine(pub, null, "1st|#0"), 1, "own doc not here yet: on the list, waiting");
    assert.equal(JSON.stringify(C.fixMine(pub, null, "1st|#1")), JSON.stringify({ q: [0], i: [0], n: [1] }), "falls back to the public list");
    assert.equal(C.fixMine(pub, null, "1st|#7"), null, "not on the list");
    assert.equal(C.fixMine(pub, C.privDoc(btn, "1st|#7"), "1st|#7"), null, "own doc with no questions and not on the list: nothing to correct");
    const old = C.publicDoc(Object.assign({}, btn, { fix: { who, test: "t" } }), { "1st": ["Ava R.", "Ben S."] }, "u");
    assert.equal(JSON.stringify(C.fixMine(old, null, "1st|#0")), JSON.stringify({ q: [1], i: [0], n: [2] }), "corrections from before the change still work");
});
console.log(n + " passed");


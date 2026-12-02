// Each week's own Vault Raid sets (js/weekSets.js). Run: node tools/board/weeksets.test.mjs. Made-up week only.
import assert from "node:assert/strict";
import { weekSets, staleMade, weekSetDoc, toQuestion, inlineChoices, weeksToOffer, weekSetId, MAX_QS } from "../../js/weekSets.js";
let n = 0; const t = (name, fn) => { fn(); n++; };
const day = (problems, notes) => ({ problems: problems || [], notes });
const PER = [["1st", "8th"], ["2nd", "8th"], ["4th", "8th"], ["5th", "7th"], ["6th", "8th-acc"]];
const evals = (std, k) => Array.from({ length: k }, (_, i) => ({ q: std + " problem " + i + ": find 2 + " + i + ".", a: String(2 + i), std }));
const week = { id: "week9", label: "Week 9", monday: "2026-12-21", classes: {
    "8th": { label: "8th Grade", days: [day(evals("8.25", 4)), day(), day(), day(), day()],
        speedDating: { cards: evals("8.16", 20) }, homework: { days: [{ problems: evals("8.13", 6) }] },
        quiz: { items: [{ q: "QUIZ only", a: "1", std: "8.13" }] } },
    "7th": { label: "7th Grade", days: [day(evals("7.5", 2), { practice: [{ problems: evals("7.6", 3) }] }), day(), day(), day(), day()] },
    "8th-acc": { label: "8th Accelerated", days: [day([{ q: "Explain why.", a: "Because each input has one output.", std: "8.13" }]), day(), day(), day(), day()] } } };

t("ids are safe document ids", () => assert.equal(weekSetId("week6", "8th-acc"), "wk_week6_8th-acc"));
t("a set holds at most 30 questions, the week's own standards first and twice as often", () => {
    const d = weekSetDoc(week, "8th", ["1st"], null, 5);
    const all = d.cats.flatMap((c) => c.clues);
    assert.equal(all.length, MAX_QS);
    assert.deepEqual(d.cats.map((c) => c.n), ["AL 8.13", "AL 8.16", "AL 8.25"]);
    assert.equal(d.cats[0].clues.length, 6, "all of the homework standard");
    assert.ok(!all.some((q) => /QUIZ/.test(q.q)), "never the quiz");
    assert.equal(d.title, "Week 9 Review, 8th Grade"); assert.equal(d.auto, "week9");
});
t("a new teacher's categories show their own codes, with no AL in front", () => assert.deepEqual(weekSetDoc(week, "8th", ["1st"], null, 5, "").cats.map((c) => c.n), ["8.13", "8.16", "8.25"]));
t("notes practice and bellringers count; 7th gets 5", () => assert.equal(weekSetDoc(week, "7th", ["5th"]).cats.flatMap((c) => c.clues).length, 5));
t("fewer than 3 playable questions makes no set", () => assert.equal(weekSetDoc(week, "8th-acc", ["6th"]), null));
t("a sentence answer with no choices is left out; with bank choices it is multiple choice", () => {
    const p = { q: "Is it a function? Explain.", a: "Yes, because each input has one output.", bankId: "x" };
    assert.equal(toQuestion(p, null), null);
    const q = toQuestion(p, { choices: ["No, because two outputs match.", "Yes, because each input has one output."], steps: ["Look at the inputs."] });
    assert.deepEqual(q.ch, ["No, because two outputs match.", "Yes, because each input has one output."]); assert.equal(q.a, q.ch[1]); assert.deepEqual(q.st, ["Look at the inputs."]);
});
t("a short answer stays typed, with the bank's other right answers and § as $", () => {
    const q = toQuestion({ q: "C(t) = 12t + 15. Find C(6).", a: "87" }, { choices: ["87", "72", "90"], also: ["§87"] });
    assert.equal(q.ch, undefined); assert.equal(q.a, "87"); assert.deepEqual(q.al, ["$87"]);
    assert.equal(toQuestion({ q: "Simplify {3/4} + {1/4}", a: "1{1/2}" }).a, "1 1/2");
});
t("a Which question with no choices is left out; its likely wrong answers make choices", () => {
    assert.equal(toQuestion({ q: "Which relation is NOT a function?", a: "x = 5" }), null);
    const q = toQuestion({ q: "Which is 2 + 2?", a: "4", wrong: [{ a: "5" }, { a: "22" }] });
    assert.equal(q.ch.length, 3); assert.ok(q.ch.includes("4")); assert.equal(q.a, "4");
});
t("choices typed into the question become buttons; a letter answer becomes its choice", () => {
    assert.deepEqual(inlineChoices("Which is the same as a + 0.05a?  A. 0.05a  B. 1.05a  C. 1.5a  D. a + 5"), { q: "Which is the same as a + 0.05a?", ch: ["0.05a", "1.05a", "1.5a", "a + 5"] });
    const q = toQuestion({ q: "Which is the same as a + 0.05a?  A. 0.05a  B. 1.05a  C. 1.5a  D. a + 5", a: "B" });
    assert.equal(q.q, "Which is the same as a + 0.05a?"); assert.equal(q.a, "1.05a");
});
t("the week on the Remote and the week running today are offered", () => {
    const w8 = { id: "week8", monday: "2026-12-14", classes: {} };
    assert.deepEqual(weeksToOffer([w8, week], "week8", "2026-12-21").map((w) => w.id), ["week8", "week9"]);
    assert.deepEqual(weeksToOffer([w8, week], "week9", "2026-12-15").map((w) => w.id), ["week9", "week8"]);
});
t("each class gets its own periods; a saved set with the same id or title wins", () => {
    const out = weekSets([week], "week9", "2026-12-21", PER, [], null);
    assert.deepEqual(out.map((x) => x.meta.id + ":" + x.meta.per.join("/")), ["wk_week9_8th:1st/2nd/4th", "wk_week9_7th:5th"]);
    assert.equal(out[0].meta.clues, 30); assert.equal(out[0].meta.at, Date.parse("2026-12-21T06:00:00"));
    assert.deepEqual(weekSets([week], "week9", "2026-12-21", PER, [{ id: "wk_week9_8th" }, { id: "z", title: "Week 9 Review, 7th Grade" }], null), []);
});
// Dec 1: Eddie changed 7th grade's week, but the saved "Week 9 Review, 7th Grade" kept the old questions.
t("a made set saved before the week changed is made again; one edited by hand stays", () => {
    const w = Object.assign({}, week, { _at: 2000 });
    const savedOld = { id: "wk_week9_7th", title: "Week 9 Review, 7th Grade", auto: "week9", at: 1000 };
    const out = weekSets([w], "week9", "2026-12-21", PER, [savedOld], null);
    assert.deepEqual(out.map((x) => x.meta.id + ":" + (x.upd || 0)), ["wk_week9_8th:0", "wk_week9_7th:1"]);
    assert.equal(out[1].doc.cats.flatMap((c) => c.clues).length, 5, "built from the week as it is now");
    // saved after the week's last change: the saved copy stays
    assert.deepEqual(weekSets([w], "week9", "2026-12-21", PER, [Object.assign({}, savedOld, { at: 3000 })], null).map((x) => x.meta.id), ["wk_week9_8th"]);
    // edited in the Question Maker (no auto on its list entry): kept even though the week changed
    const edited = { id: "wk_week9_7th", title: "Week 9 Review, 7th Grade", at: 1000 };
    assert.deepEqual(weekSets([w], "week9", "2026-12-21", PER, [edited], null).map((x) => x.meta.id), ["wk_week9_8th"]);
    // a hand-made set with the same title still wins
    assert.deepEqual(weekSets([w], "week9", "2026-12-21", PER, [savedOld, { id: "z", title: "Week 9 Review, 7th Grade", at: 1 }], null).map((x) => x.meta.id), ["wk_week9_8th"]);
    // a published week (no save time) never counts as changed
    assert.equal(staleMade(savedOld, week), false); assert.equal(staleMade(savedOld, w), true);
});
console.log(n + " checks passed");

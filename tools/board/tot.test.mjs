// This or That (js/totCore.js): the walk-in vote, its fairness rules, the percents, and the bell ringer questions.
// Run: node tools/board/tot.test.mjs
import assert from "node:assert/strict";
import * as T from "../../js/totCore.js";
import * as M from "../../js/manipCore.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };

t("a fresh panel is a 2-choice vote in setup", () => {
    const s = T.cleanTot({}); assert.equal(s.st, "set"); assert.equal(s.ch.length, 2); assert.deepEqual(s.c, [0, 0]); assert.equal(s.how, "board");
});
t("saved state from another screen is kept in range", () => {
    const s = T.cleanTot({ q: "x".repeat(300), ch: [1, 2, 3, 4, 5, 6].map((i) => ({ n: "C" + i, i: "nope" })), c: [-4, "9", 3.6], how: "fax", g: "3d", nq: 40, lv: 9, ks: ["zzz"], pop: -1, hist: Array(40).fill({ d: "2026-12-12", p: "1st", q: "Q", ch: ["a", "b"], c: [1, 2] }) });
    assert.ok(s.q.length <= 80); assert.equal(s.ch.length, T.TOT_MAX); assert.equal(s.c.length, T.TOT_MAX); assert.ok(s.c.every((v) => Number.isInteger(v) && v >= 0));
    assert.equal(s.how, "board"); assert.equal(s.g, "bar"); assert.ok(s.nq >= 1 && s.nq <= 6); assert.ok([1, 2, 3].includes(s.lv)); assert.ok(s.ks.length >= 1); assert.ok(s.pop >= 10); assert.ok(s.hist.length <= 24);
    assert.ok(s.ch.every((c) => c.i === "" || T.ICONS[c.i]));
});
t("the board's taps: one at a time, never past the class size, never when closed", () => {
    const v = T.cleanTot({ st: "vote", how: "board" });
    assert.equal(T.tap(v, 0, 1000, 0, 2), "");
    assert.equal(T.tap(v, 0, 2000, 1000, 2), "wait");
    assert.equal(T.tap(v, 1, 3500, 1000, 2), "");
    assert.equal(T.tap(v, 1, 6000, 3500, 2), "full");
    assert.deepEqual(v.c, [1, 1]);
    assert.equal(T.tap(v, 5, 9000, 0, 0), "bad");
    v.how = "cb"; assert.equal(T.tap(v, 0, 9000, 0, 0), "closed");
    v.how = "board"; v.st = "res"; assert.equal(T.tap(v, 0, 9000, 0, 0), "closed");
});
t("undo takes back the last tap only", () => {
    const v = T.cleanTot({ st: "vote" }); T.addOne(v, 0); T.addOne(v, 1); T.addOne(v, 1);
    assert.equal(T.undoLast(v), 1); assert.deepEqual(v.c, [1, 1]); T.undoLast(v); T.undoLast(v); assert.equal(T.undoLast(v), -1); assert.deepEqual(v.c, [0, 0]);
});
t("percents always add to 100", () => {
    assert.deepEqual(T.pcts([16, 10]), [62, 38]); assert.deepEqual(T.pcts([12, 8, 4]), [50, 33, 17]); assert.deepEqual(T.pcts([1, 1, 1]), [34, 33, 33]);
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) for (let c = 0; c < 5; c++) { const p = T.pcts([a, b, c]); if (a + b + c) assert.equal(p.reduce((x, y) => x + y, 0), 100, [a, b, c].join()); }
});
t("fractions simplify and zero reads 0", () => { assert.equal(T.frac(16, 26), "8/13"); assert.equal(T.frac(0, 26), "0"); assert.equal(T.frac(5, 0), "0"); });
t("no votes, no questions", () => { assert.deepEqual(T.questions(T.cleanTot({ st: "res" }), null), []); });
t("the questions match the counts at every level and stop at the number asked", () => {
    const s = T.cleanTot({}); T.startVote(s, "2nd", 1); s.c = [16, 10]; s.ks = T.KINDS.map((k) => k[0]);
    for (const lv of [1, 2, 3]) for (let nq = 1; nq <= 6; nq++) {
        s.lv = lv; s.nq = nq; const qs = T.questions(s, null);
        assert.ok(qs.length >= 1 && qs.length <= nq, lv + "/" + nq);
        qs.forEach((q) => { assert.ok(q.q && q.a); assert.notEqual(q.k, "cmp"); assert.notEqual(q.k, "or"); assert.doesNotMatch(q.q + q.a, /NaN|undefined|Infinity/); });
    }
    s.lv = 1; s.nq = 6; s.ks = ["frac"]; assert.equal(T.questions(s, null)[0].a, "16/26");
    s.lv = 2; assert.match(T.questions(s, null)[0].a, /8\/13/);
    s.ks = ["pred"]; s.pop = 100; assert.match(T.questions(s, null)[0].a, /8\/13 × 100 ≈ 62/);
});
t("Either needs 3 choices; Compare needs another period's vote on the same question", () => {
    const o = T.cleanTot({ q: "Dog, Cat or Fish?", ch: [{ n: "Dog", i: "dog" }, { n: "Cat", i: "cat" }, { n: "Fish", i: "fish" }], c: [12, 8, 4], ks: ["or", "cmp"], nq: 6, per: "4th", st: "res",
        hist: [{ d: "2026-12-12", p: "1st", q: "Dog, Cat or Fish?", ch: ["Dog", "Cat", "Fish"], c: [10, 10, 4] }] });
    const other = T.otherPeriod(o, "2026-12-12"); assert.equal(other.p, "1st");
    const qs = T.questions(o, other); assert.ok(qs.some((q) => q.k === "or")); assert.ok(qs.some((q) => q.k === "cmp"));
    assert.equal(T.otherPeriod(Object.assign({}, o, { q: "Other?" }), "2026-12-12"), null);
});
t("showing results keeps today's counts once per period and question, never names", () => {
    const s = T.cleanTot({}); T.startVote(s, "2nd", 1); s.c = [3, 4]; T.showResults(s, "2026-12-12"); T.reopen(s); s.c = [5, 4]; T.showResults(s, "2026-12-12");
    assert.equal(s.hist.length, 1); assert.deepEqual(s.hist[0].c, [5, 4]); assert.deepEqual(Object.keys(s.hist[0]).sort(), ["c", "ch", "d", "p", "q"]);
});
t("the bell time for this period today", () => {
    const at = T.bellAt({ "2nd": { start: "9:05" } }, "2nd", new Date(2026, 11, 12, 8, 0).getTime());
    assert.equal(new Date(at).getHours(), 9); assert.equal(new Date(at).getMinutes(), 5); assert.equal(T.bellAt(null, "2nd", 1), 0); assert.equal(T.bellAt({}, "2nd", 1), 0);
});
t("nothing school-specific in the wording or the ideas", () => {
    const words = JSON.stringify(T.IDEAS) + JSON.stringify(T.questions(Object.assign(T.cleanTot({ st: "res", c: [3, 4] }), { ks: T.KINDS.map((k) => k[0]), nq: 6 }), null));
    assert.doesNotMatch(words, /Calera|Shelby|Alabama|Steers|Eddie/i);
});
t("it is a Math tool: saved, cleaned and shown as a chip like the others", () => {
    assert.ok(M.isMt("tot")); const c = M.cleanMt({ tot: { st: "vote", c: [2, 1] } }); assert.equal(c.tot.st, "vote");
    assert.equal(M.mtChip("tot", { mt: c }).v, "3 votes");
});
console.log("tot: " + n + " checks passed");

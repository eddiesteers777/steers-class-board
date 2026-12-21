// edTPA evidence rules: node tools/edtpa/core.test.mjs
import assert from "node:assert/strict";
import * as P from "../../js/edtpaCore.js";
import * as C from "../../js/assignCore.js?v=51";
// lessons: 3 to 5 in a row, a weekend or a day off is not a gap, a skipped school day is
const wk = (id, monday) => ({ id, monday, classes: { "8th": { days: Array.from({ length: 5 }, (_, i) => ({ short: id + i, lt: "x" })) } } });
const all = P.lessonsOf([wk("b", "2026-12-07"), wk("a", "2026-11-30")], { a: { classes: { "8th": { standards: ["8.14"], day: [{ stds: ["8.13"] }] } } } }, "8th", (d) => d !== "2026-12-07");
assert.equal(all.length, 9); assert.deepEqual([all[0].id, all[4].iso, all[5].id], ["a|0", "2026-12-04", "b|1"]);
assert.deepEqual([all[0].stds, all[0].own, all[1].stds, all[1].own], [["8.13"], true, ["8.14"], false]);
assert.equal(P.checkRun(["a|3", "b|1", "a|4"], all).ok, true); assert.equal(P.checkRun(["a|0", "a|1", "a|3"], all).gap, true);
assert.equal(P.checkRun(["a|0", "a|1"], all).ok, false); assert.equal(P.checkRun([], all).n, 0); assert.equal(P.checkRun(["zz|1", "a|0"], all).n, 1);
// the test
const sk = (q, ch, a, x) => Object.assign({ k: q, std: "8.14", w: 2, pin: 0, pool: [{ q, ch, a }] }, x);
const def = { id: "t", type: "test", code: "1", status: "open", periods: ["2nd"], opts: {}, skills: [sk("one", ["1", "2", "3"], "1"), sk("two", ["4", "5"], "4"), sk("three", ["6", "7"], "6", { bx: 1 })],
    res: { rows: [{ per: "2nd", nm: "Bo", ni: 1, fx: 0.75 }] } };
const e = (ni, nm, ys, done = true, per = "2nd") => ({ id: "g" + per + ni, data: { per, ni, nm, done, sub: 5, ans: Object.fromEntries(ys.map((y, k) => [k, { i: 0, y, at: 1 }]).filter(([, v]) => v.y)) } });
const rows = C.scoreRows(def, C.joinEntries([e(0, "Al", ["1", "4", "7"]), e(1, "Bo", ["2", "4", "6"].slice(0, 2)), e(2, "Cy", ["2", "", ""]), e(3, "Di", ["1", "4", ""], false), e(0, "Zed", ["1", "4", "6"], true, "4th")], { "2nd": ["Al", "Bo", "Cy", "Di"], "4th": ["Zed"] }, { test: true }));
const A = P.analyze(def, rows, "2nd", { 0: "c", 1: "r" });
assert.deepEqual([A.n, A.open, A.avg], [3, 1, 0.5], "only this period's finished students count");
assert.deepEqual(A.qs.map((q) => [q.right, q.blank, q.n]), [[1, 0, 3], [2, 1, 3], [0, 2, 3]]); assert.deepEqual(A.qs[0].wrong.map((w) => [w.y, w.n]), [["2", 2]]);
assert.deepEqual(A.band, { top: 1, mid: 1, low: 1 }); assert.deepEqual(A.kinds.map((k) => k.qs), [1, 0, 1]); assert.equal(A.kinds[1].pct, null); assert.equal(A.untagged, 0, "a bonus question isn't asked for");
assert.equal(A.after.up, 1); assert.ok(Math.abs(A.after.avg - (1 + 0.75 + 0) / 3) < 1e-9);
assert.ok(!/Al|Bo|Cy/.test(JSON.stringify(A)), "no names in the class results"); assert.equal(P.analyze(def, rows, "1st").avg, null);
// half credit by hand is not a right answer, and a right answer marked down isn't listed as wrong
const half = C.scoreRows(Object.assign({}, def, { ov: { "2nd|al": { 0: 1 } } }), C.joinEntries([e(0, "Al", ["1", "4", ""])], { "2nd": ["Al"] }, { test: true })), H = P.analyze(def, half, "2nd");
assert.deepEqual([H.qs[0].right, H.qs[0].part, H.qs[0].wrong.length], [0, 1, 0]);
assert.deepEqual(P.testsFor([{ id: "a", type: "test", periods: ["2nd"] }, { id: "b", type: "practice", periods: ["2nd"] }, { id: "c", type: "test", periods: ["2nd"], only: {} }, { id: "d", type: "quiz", status: "draft", periods: ["2nd"] }], "2nd").map((x) => x.id), ["a"]);
// names in notes
assert.equal(P.scrub("Ann, check Ann's sign. Annual. AL B. too", ["Ann P.", "Al B."]), "[name], check [name]'s sign. Annual. [name] too"); assert.equal(P.scrub("will you try?", ["Will"]), "will you try?");
// one student's work: notes on the test, a taken-back send-back stays out, corrections
const S = P.studentWork({ def, row: rows.find((r) => r.nm === "Bo"), w: { "0_0": { o: [], at: 1 } }, m: { "0_0": { t: "Look again", at: 5 } } }, { row: { parts: [{ k: 0, mastered: true }], ans: { w0: { c: "sign", t: "check my signs every time" } } }, w: {}, m: {}, sb: { 0: { t: "old", at: 2, off: 1 }, 1: { t: "Show it", at: 9 } } });
assert.deepEqual(S.map((q) => [q.ok, q.fb.map((f) => f.t).join(), q.fixed]), [[false, "Look again", true], [true, "Show it", null], [false, "", null]]); assert.equal(S[0].why.c, "I mixed up a sign");
const d = P.cleanDoc({ seg: ["a|0", "a|0", "bad", "a|9"], tags: { t: { 0: "c", x: "p", 1: "zz" } }, focus: { k: ["1"] }, per: 5 }); assert.deepEqual([d.seg, d.tags, d.focus, d.per], [["a|0"], { t: { 0: "c" } }, { k: ["1", "", ""] }, "5"]); P.cleanDoc(null);
console.log("edTPA rules: ok");

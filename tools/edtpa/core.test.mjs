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
assert.deepEqual([d.again, d.words, d.used], [{}, [], {}], "an older saved document opens");
const d2 = P.cleanDoc({ again: { t: "x", u: 4 }, words: [" slope ", "Slope", "", "f(x)"], used: { "t|2nd": { "2nd|bo": ["slope", 3] } } }); assert.deepEqual([d2.again, d2.words, d2.used], [{ t: "x" }, ["slope", "f(x)"], { "t|2nd": { "2nd|bo": ["slope", "3"] } }]);
// after reteaching: the same students, shared standards only, no bonus, nobody who missed one of the two
const q = (std, x) => Object.assign({ k: std, name: std, std, w: 2, pin: 0, pool: [{ q: std, ch: ["1", "2"], a: "1" }] }, x);
const dA = { id: "A", status: "open", type: "test", periods: ["2nd"], opts: {}, skills: [q("8.13"), q("8.14"), q("8.15")] }, dB = { id: "B", status: "open", type: "quiz", periods: ["2nd"], opts: {}, skills: [q("8.14"), q("8.14"), q("8.2"), q("8.15", { bx: 1 })] }, ros = { "2nd": ["Al", "Bo", "Cy", "Di"] };
const rA = C.scoreRows(dA, C.joinEntries([e(0, "Al", ["1", "2", "1"]), e(1, "Bo", ["1", "1", "1"]), e(2, "Cy", ["2", "2", "2"])], ros, { test: true })), rB = C.scoreRows(dB, C.joinEntries([e(0, "Al", ["1", "1", "2", "2"]), e(1, "Bo", ["1", "2", "1", "2"]), e(3, "Di", ["1", "1", "1", "1"]), e(2, "Cy", ["1", "", "", ""], false)], ros, { test: true }));
const K = P.compare(dA, rA, dB, rB, "2nd"); assert.deepEqual([K.n, K.stds, K.a, K.b, K.up, K.same, K.down, K.only], [2, [{ std: "8.14", qa: 1, qb: 2, a: 0.5, b: 0.75 }], 0.5, 0.75, 1, 0, 1, { a: 1, b: 1 }]);
assert.equal(P.compare(dA, rA, { skills: [q("7.1")], opts: {}, type: "quiz" }, [], "2nd").n, 0);
assert.deepEqual(P.laterTests([{ id: "A", type: "test", periods: ["2nd"], opened: 5 }, { id: "o", type: "test", periods: ["2nd"], opened: 4 }, { id: "s", type: "quiz", periods: ["2nd"], opened: 6, only: {} }, { id: "p", type: "practice", periods: ["2nd"], opened: 7 }, { id: "z", type: "quiz", periods: ["4th"], opened: 8 }], "2nd", { id: "A", opened: 5 }).map((x) => x.id), ["s"]);
const log = (f, x) => Object.assign({ k: "log", at: 1, p: "2nd", f }, x);
assert.deepEqual(P.reteachNotes({ "2026-12-02": { ev: { a: log({ reteach: "Signs", when: "Next day", who: "Small group" }), b: log({ reteach: "x" }, { x: 1 }), c: log({ reteach: "y" }, { p: "4th" }) } }, "2026-12-01": { ev: { a: log({ reteach: "Nothing today" }), b: { k: "note", p: "2nd", t: "z" } } }, "2026-12-03": {}, "2026-12-04": null }, "2nd").map((n) => [n.day, n.t, n.who]), [["2026-12-02", "Signs", "Small group"]]);
// key words: whole words and plain plurals, symbols with spaces ignored, never a tapped choice or a bare number
assert.deepEqual(["function", "input", "put", "f(x)", "rate of change", "non-linear functions", "linear functions"].map((w) => P.usesWord(["Functions have one Input", "F( x ) is it", "a non-linear function"], w)), [true, true, false, true, false, true, false]);
assert.deepEqual(P.typedText({ type: "test", opts: {}, skills: [sk("mc", ["slope", "b"], "b"), sk("own", null, "x"), sk("num", null, "4")] }, { ans: { 0: { i: 0, y: "slope" }, 1: { i: 0, y: "the slope is 2" }, 2: { i: 0, y: "x = 4" } }, parts: [{ y: "slope" }, { y: "the slope is 2" }, { y: "x = 4" }] }, { ans: { w0: { c: "sign", t: "check the rate" } } }), ["check the rate", "the slope is 2"]);
// video: counts only, times as typed, 1 or 2 clips and 3 to 15 minutes
assert.deepEqual(["12:30", "1:02:30", "12", "12:75", "abc", "", "75:10", "1:75:10"].map(P.secsOf), [750, 3750, 720, null, null, null, 4510, null]); assert.deepEqual([P.clockOf(750), P.clockOf(3750)], ["12:30", "1:02:30"]);
const cl = (a, b, n = []) => ({ a, b, n }); assert.deepEqual([P.clipLen(cl("1:00", "4:00")).n, P.clipLen(cl("4:00", "1:00")).n, P.clipLen(cl("x", "")).say], [180, null, "Write times like 12:30."]);
assert.deepEqual([[cl("0:00", "2:59")], [cl("0:00", "3:00")], [cl("0:00", "8:00"), cl("0:00", "7:00")], [cl("0:00", "8:00"), cl("0:00", "7:01")], [cl("0:00", "8:00"), cl("", "")], []].map((l) => P.clipsTotal(l).ok), [false, true, true, false, false, false]);
assert.deepEqual(P.notesInOrder(cl("", "", [{ t: "?", x: "z" }, { t: "2:00", x: "b" }, { t: "1:00", x: "a" }, { t: "", x: " " }])).map((x) => x.x), ["a", "b", "z"]);
assert.equal(P.permCounts({ sent: 20, yes: 15, no: 2 }, 20).out, 3); assert.match(P.permCounts({ sent: 5, yes: 5, no: 1 }, 5).say, /More forms/); assert.match(P.permCounts({ sent: 5 }, 8).say, /3 of 8/); assert.equal(P.permCounts(undefined, 0).say, "");
const d3 = P.cleanDoc({ perm: { "2nd": { sent: "7", yes: -1, who: "Bo" } }, clips: [{ id: "a", n: [{ t: "1:00", x: "hi " }] }, null, {}] }); assert.deepEqual(d3.perm, { "2nd": { sent: 7, yes: 0, no: 0 } }); assert.equal(d3.clips.length, 2); assert.equal(d3.clips[0].n[0].x, "hi ");
// students with different numbers: a worded answer is counted together, a number stays beside its own question
const two = { q: "f(x) = 2x, f(3)?", a: "6" }, tri = { q: "f(x) = 3x, f(3)?", a: "9" }, dv = { id: "V", type: "test", status: "closed", periods: ["2nd"], opts: {}, skills: [{ k: "v", std: "8.14", w: 1, pool: [two, tri] }] };
const ev = (ni, nm, i, y) => ({ id: "v" + ni, data: { per: "2nd", ni, nm, done: true, sub: 5, ans: { 0: { i, y, at: 1 } } } }), wr = (l) => P.analyze(dv, C.scoreRows(dv, C.joinEntries(l, ros), ros["2nd"] && { test: true }), "2nd").qs[0].wrong;
assert.deepEqual(wr([ev(0, "Al", 0, "Linear: goes up"), ev(1, "Bo", 1, "linear: goes up")]).map((w) => [w.n, w.item]), [[2, null]]); assert.deepEqual(wr([ev(0, "Al", 0, "5"), ev(1, "Bo", 1, "5")]).map((w) => [w.n, w.item.a]).sort(), [[1, "6"], [1, "9"]]);
assert.deepEqual([P.fewOf({ periods: ["2nd"], pick: 1 }, ros), P.fewOf({ periods: ["2nd"], pick: 3 }, ros), P.fewOf({ periods: ["2nd"] }, ros)], ["1 student", "", ""]);
// a retyped title or target is used over the plan's; blank goes back to the plan
const lw = { id: "q", monday: "2026-11-30", classes: { "8th": { days: [{ short: "quiz", agendaLine: "Quiz: Functions", lt: "plan" }, { short: "guided notes", notes: { title: "Is it a function?" }, lt: "plan" }] } } }, lf = P.cleanDoc({ les: { "q|0": { t: "  ", lt: "mine" }, x: 5 } }).les, ls = P.lessonsOf([lw], {}, "8th", null, lf);
assert.deepEqual(ls.map((x) => [x.title, x.lt, x.plan.lt]), [["Quiz: Functions", "mine", "plan"], ["Is it a function?", "plan", "plan"]]);
assert.deepEqual(P.lessonsOf([{ id: "q", monday: "2026-11-30", classes: { "8th": { days: [{ agendaLine: "Quiz: Angles (due)", agenda: ["Quiz: Angles", "Exit"] }] } } }], {}, "8th", null, { "q|0": { t: "Quiz: Functions" } })[0].agenda, ["Quiz: Functions", "Exit"], "the agenda follows a retyped title");
console.log("edTPA rules: ok");

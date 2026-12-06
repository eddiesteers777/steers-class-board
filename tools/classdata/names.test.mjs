// Dec 6 (glitch audit #5, #6): one row per student in Class Data; assignment wrong answers read in Student Progress.
// Run: node tools/classdata/names.test.mjs
import assert from "node:assert/strict";
import { summarise, byStandard } from "../../js/classData.js";
import { matchRoster, heatmap, missedOn } from "../../js/progress.js";

const roster = ["Ava R.", "Ethan T.", "Mason S."];
const keyOf = (s) => { const i = matchRoster(s, roster); return i >= 0 ? "#" + (i + 1) : s; };
const vault = { id: "v", title: "Vault Raid", items: ["All"], istd: ["8.13"], rows: [{ s: "Ethan Taylor", v: [1] }, { s: "Mason Smith", v: [0.5] }] };
const asg = { id: "a", title: "Practice", items: ["Grade"], istd: ["8.13"], rows: [{ s: "Ethan T.", v: [0] }, { s: "Test", v: [0.25] }] };
const { people } = summarise([vault, asg], 0.7, keyOf);
assert.deepEqual(people.map((p) => p.s).sort(), ["#2", "#3", "Test"], "Ethan Taylor and Ethan T. are one student");
assert.equal(people.find((p) => p.s === "#2").n, 2);
assert.equal(people.find((p) => p.s === "#2").avg, 0.5);
assert.equal(summarise([vault, asg], 0.7).people.length, 4, "without keyOf, names stay as saved");
assert.equal(byStandard([vault, asg], 0.7, keyOf).list[0].n, 3, "by standard counts each student once");

const g = { qs: [{ q: "q1", a: "1", n: 2, ok: 0, std: "8.13", w: [{ a: "Function", n: 2 }] }, { q: "q2", a: "2", n: 1, ok: 0, std: "8.14", w: [{ y: "7", n: 1 }] }], st: [] };
const H = heatmap(g, roster);
assert.deepEqual(H.qs.map((q) => q.w[0].y).sort(), ["7", "Function"], "old { a } and Vault Raid { y } both read");
assert.equal(missedOn([g])("8.13").w.y, "Function");
console.log("ok names + wrong answers");

// assignments now save wrong answers as { y, n }
const C = await import("../../js/assignCore.js");
const def = { id: "x", title: "T", type: "quiz", opened: Date.now(), skills: [{ k: "a", name: "S", std: "8.13", pool: [{ q: "2+2", a: "4" }] }] };
const rows = [{ per: "1st", ni: 0, nm: "Ava R.", started: true, grade: 0, parts: [{ i: 0, y: "5", ok: false }] }];
const { det } = C.toProgress(def, "1st", rows, roster);
assert.deepEqual(det.qs[0].w, [{ y: "5", n: 1 }]);
console.log("ok assignment wrong answers saved as { y, n }");

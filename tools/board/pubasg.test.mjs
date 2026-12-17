// Open assignments for the Class Page (js/pubAsg.js). Run: node tools/board/pubasg.test.mjs
import assert from "node:assert/strict";
import { pubList, pubKey, forClass, dueWords } from "../../js/pubAsg.js";

const now = new Date(2026, 11, 7, 10, 0).getTime(), H = 36e5;
const index = [
    { id: "a", title: "Slope practice", type: "practice", cls: "8th", periods: ["1st", "2nd"], code: "424242", status: "open", due: now + 5 * H },
    { id: "b", title: "Unit test", type: "test", cls: "8th", periods: ["1st"], code: "111111", status: "open", due: now + 50 * H },
    { id: "c", title: "Old practice", type: "practice", cls: "8th", periods: ["1st"], code: "222222", status: "open", due: now - 30 * H },
    { id: "d", title: "No date", type: "practice", cls: "8th", periods: ["2nd"], code: "333333", status: "open", due: 0 },
    { id: "e", title: "Draft", type: "practice", cls: "8th", status: "draft", due: now + H },
    { id: "f", title: "Closed", type: "practice", cls: "8th", status: "closed", due: now + H },
    { id: "g", title: "Follow-up: Not yet", type: "practice", cls: "8th", status: "open", grp: "n", due: now + H },
    { id: "h", title: "For one kid", type: "practice", cls: "8th", status: "open", only: ["x"], due: now + H },
    { id: "i", title: "Building blocks", type: "practice", cls: "8th", status: "open", fnd: 1, due: now + H },
    { id: "j", title: "Ratios", type: "quiz", cls: "7th", periods: ["5th"], code: "444444", status: "open", due: now + 3 * H },
    { id: "k", title: "Corrections", type: "fix", cls: "8th", periods: ["1st"], status: "open", fix: { who: ["x"] }, due: now + 24 * H },
];
const list = pubList(index);
assert.deepEqual(list.map((x) => x.t), ["Old practice", "Ratios", "Slope practice", "Corrections", "Unit test", "No date"]);
const raw = JSON.stringify(list);
for (const bad of ["424242", "111111", "code", "\"id\"", "\"x\"", "who", "skills"]) assert.ok(!raw.includes(bad), "public list leaks " + bad);
assert.deepEqual(Object.keys(list[0]).sort(), ["cls", "due", "pers", "t", "ty"]);
assert.equal(pubKey(pubList(index)), pubKey(list));

const g = forClass(list, "8th", now);
assert.deepEqual(g.today.map((x) => x.t), ["Slope practice"]);
assert.deepEqual(g.soon.map((x) => x.t), ["Corrections", "Unit test", "No date"]);
assert.deepEqual(g.past.map((x) => x.t), ["Old practice"]);
assert.deepEqual(forClass(list, "7th", now).today.map((x) => x.t), ["Ratios"]);
assert.deepEqual(forClass(null, "8th", now), { today: [], soon: [], past: [] });
assert.match(dueWords(now + 5 * H), /^Due Mon, Dec 7, 3:00\s?PM$/);
assert.equal(dueWords(0), "No due date");
console.log("pubasg: all checks passed");
// Dec 10: work for students picked in the builder stays off the public list
{ const { pubList: pl } = await import("../../js/pubAsg.js"); const l = pl([{ status: "open", cls: "7", title: "Quiz", type: "quiz", pick: 3 }, { status: "open", cls: "7", title: "All", type: "quiz" }]);
  if (l.length !== 1 || l[0].t !== "All") throw new Error("picked work on the public list"); console.log("ok picked off the public list"); }

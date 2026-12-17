// Dec 11: js/carry.js (a student's corrections follow her to any Chromebook). Run: node tools/assign/carry.test.mjs
import assert from "node:assert/strict";
const CY = await import("../../js/carry.js");
const ents = [
    { id: "A", data: { per: "5th", ni: 0, lg: [{ k: 0, i: 0, y: "5", o: 0, at: 10 }], ans: { w0: { c: "op", t: "check it", at: 9, st: { seconds: 1 } } } } },
    { id: "B", data: { per: "5th", ni: 0, lg: [{ k: 0, i: 0, y: "7", o: 1, at: 20 }], ans: {} } },
];
const wDocs = { A: { w: { "0_0": { o: ["s1.0.2.0.1,1;2,2"], at: 11, cut: false } } }, B: { w: { "0_0": { o: ["s1.0.2.0.1,1;2,2", "s2.0.2.0.3,3"], at: 21 } } } };
const forB = CY.carryFor(ents, "B", (id) => wDocs[id]);
assert.deepEqual(forB.lg.map((x) => x.o), [0], "B gets only A's tries");
assert.equal(forB.ans.w0.t, "check it"); assert.equal(forB.ans.w0.st, undefined, "server time stamp dropped");
assert.equal(forB.w.length, 1); assert.deepEqual(forB.w[0].o, ["s1.0.2.0.1,1;2,2"]);
const forA = CY.carryFor(ents, "A", (id) => wDocs[id]);
assert.deepEqual(forA.lg.map((x) => x.o), [1]); assert.equal(forA.w[0].o.length, 2);
assert.deepEqual(CY.withCarry([{ at: 30, o: 0 }], forA).map((x) => x.at), [20, 30], "merged in time order");
assert.deepEqual(CY.withCarry([{ at: 1 }], null), [{ at: 1 }]);
assert.equal(CY.ansCarry({}, forB).w0.t, "check it");
assert.equal(CY.ansCarry({ w0: { t: "mine", at: 99 } }, forB).w0.t, "mine", "a newer answer here wins");
// board work: only longer work that starts with what is here
assert.equal(CY.takeWork([], [{ a: 1 }]), true);
assert.equal(CY.takeWork([{ a: 1 }], [{ a: 1 }, { a: 2 }]), true);
assert.equal(CY.takeWork([{ a: 9 }], [{ a: 1 }, { a: 2 }]), false, "work drawn here is never replaced");
assert.equal(CY.takeWork([{ a: 1 }, { a: 2 }], [{ a: 1 }]), false);
// size cap
const big = { X: { w: Object.fromEntries(Array.from({ length: 40 }, (_, j) => [j + "_0", { o: ["s" + "x".repeat(20000)], at: j }])) } };
const capped = CY.carryFor([{ id: "X", data: { lg: [] } }, { id: "Y", data: {} }], "Y", (id) => big[id]);
assert.ok(capped.w.length < 40 && capped.w.length > 0 && capped.w[0].at === 39, "newest work first, under the cap");
console.log("carry checks passed");
// Dec 16 (exam day 2): a test turned in on another Chromebook says so (the turn-in time); not when it wasn't
{
    const t = [{ id: "A", data: { per: "1st", ni: 3, ans: { 0: { i: 1, y: "7", at: 5 } }, done: true, sub: 50 } }, { id: "B", data: { per: "1st", ni: 3, ans: {} } }];
    assert.equal(CY.carryFor(t, "B").done, 50); assert.equal(CY.carryFor(t, "A").done, undefined);
    assert.equal(CY.ansCarry({}, CY.carryFor(t, "B"))[0].y, "7", "test answers carried");
    const u = [{ id: "A", data: { per: "1st", ni: 3, ans: { 0: { y: "7", at: 5 } }, done: false } }, { id: "B", data: { per: "1st", ni: 3 } }];
    assert.equal(CY.carryFor(u, "B").done, undefined);
    console.log("test carry checks passed");
}

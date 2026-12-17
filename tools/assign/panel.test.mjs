// Dec 11: the student test panel's helpers (js/asgPanel.js)
import assert from "node:assert/strict";
import { qState, filterQs, stepOf, pickOf, scoreLine, tally } from "../../js/asgPanel.js";
const P = (o) => Object.assign({ y: "", ok: false, pts: 0, w: 10, ov: false }, o);
assert.equal(qState(P({ y: "6", ok: true, pts: 10 })), "ok");
assert.equal(qState(P({ y: "7" })), "no");
assert.equal(qState(P({})), "blank");
assert.equal(qState(P({ y: "6", ok: true, pts: 8 })), "mid", "right but late: part credit");
assert.equal(qState(P({ y: "7", ov: true, pts: 5 })), "mid", "points set by the teacher");
assert.equal(qState(P({ y: "7", ov: true, pts: 10 })), "ok");
assert.equal(qState(P({ y: "", ov: true, pts: 0 })), "no", "a set 0 on a blank is wrong, not blank");
assert.equal(qState(undefined), "blank");
const parts = [P({ y: "a", ok: true, pts: 10 }), P({ y: "b" }), P({}), P({ y: "c", ok: true, pts: 5, w: 5 })];
assert.deepEqual(filterQs(parts, "all"), [0, 1, 2, 3]);
assert.deepEqual(filterQs(parts, "miss"), [1, 2]);
assert.deepEqual(filterQs(parts, "right"), [0, 3]);
assert.equal(stepOf(["a", "b", "c"], "b", -1), "a"); assert.equal(stepOf(["a", "b", "c"], "b", 1), "c");
assert.equal(stepOf(["a", "b", "c"], "c", 1), ""); assert.equal(stepOf(["a"], "x", 1), "");
assert.equal(pickOf(["7", "1", "6", "4"], "6"), 2); assert.equal(pickOf(["7", "1", "6", "4"], " 6 "), 2);
assert.equal(pickOf(["{1/2}", "2"], "0.5", (a, b) => a === "{1/2}" && b === "0.5"), 0, "same value, other spelling");
assert.equal(pickOf(["7", "1"], "9"), -1); assert.equal(pickOf(["7", "1"], ""), -1);
assert.equal(scoreLine({ points: 25, bonus: 5, of: 50 }), "30 of 50");
assert.equal(scoreLine({ points: 7.5, bonus: 0, of: 20 }), "7.5 of 20");
// Phase 2: the period on one question
{ const ch = ["3", "5", "7", "9"], t = tally([P({ y: "5", ok: true, pts: 10 }), P({ y: "3" }), P({ y: "3" }), P({}), P({ y: "4" }), P({ y: "5", ok: true, pts: 8 }), undefined], ch);
  assert.equal(t.n, 6, "a missing part is skipped"); assert.equal(t.ok, 1); assert.equal(t.mid, 1); assert.equal(t.no, 3); assert.equal(t.blank, 1);
  assert.equal(t.answered, 5); assert.deepEqual(t.picks, [2, 2, 0, 0]); assert.equal(t.other, 1, "4 is not a choice");
  assert.equal(t.picks.reduce((a, b) => a + b, 0) + t.other, t.answered, "every answer counted once"); }
{ const t = tally([P({ y: "x+1" }), P({ y: "x+1", ok: true, pts: 10 })], null); assert.deepEqual(t.picks, []); assert.equal(t.other, 0, "typed: no choices"); assert.equal(t.answered, 2); }
assert.equal(tally([], ["1", "2"]).n, 0);
console.log("panel tests passed");

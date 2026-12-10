// Dec 10 (test audit #9): ending a live session for one period keeps it ended while the teacher runs another period.
// Run: node tools/assign/live.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";

const T = 1000;
let live = C.liveNext(null, "4th", { st: "wait", fz: false, pace: 0 }, T);
assert.equal(live.per, "4th"); assert.equal(live.st, "wait"); assert.equal(live.ended, undefined);
live = C.liveNext(live, "4th", { st: "go" }, T);
live = C.liveNext(live, "4th", { st: "end", fz: false, pace: 0 }, T);
assert.equal(C.liveFor({ live }, "4th").st, "end");
// next period: run it live; 4th stays ended
live = C.liveNext(live, "5th", { st: "wait", fz: false, pace: 0 }, T);
assert.equal(live.per, "5th"); assert.deepEqual(live.ended, ["4th"]);
assert.equal(C.liveFor({ live }, "4th").st, "end", "4th still sees Class is over");
assert.equal(C.liveFor({ live }, "5th").st, "wait");
assert.equal(C.liveFor({ live }, "6th"), null, "a period never run live carries on as normal");
// 5th pauses: 4th still ended
live = C.liveNext(live, "5th", { st: "go" }, T); live = C.liveNext(live, "5th", { st: "pause" }, T);
assert.equal(C.liveFor({ live }, "4th").st, "end"); assert.equal(C.liveFor({ live }, "5th").st, "pause");
// moving on from a period that was NOT ended frees it (as before)
live = C.liveNext(live, "6th", { st: "wait", fz: false, pace: 0 }, T);
assert.equal(C.liveFor({ live }, "5th"), null); assert.deepEqual(live.ended, ["4th"]);
// Turn off live for 4th (picked on the teacher's page) reopens only 4th; 6th carries on
live = C.liveNext(live, "4th", null, T);
assert.equal(C.liveFor({ live }, "4th"), null); assert.equal(live.per, "6th"); assert.equal(live.ended, undefined);
// Start again for an ended period takes it back
live = C.liveNext(live, "6th", { st: "end", fz: false, pace: 0 }, T);
live = C.liveNext(live, "1st", { st: "wait" }, T); assert.deepEqual(live.ended, ["6th"]);
live = C.liveNext(live, "6th", { st: "go" }, T);
assert.equal(live.per, "6th"); assert.equal(live.st, "go"); assert.equal(C.liveFor({ live }, "1st"), null);
// Turn off live on the running period: the ended ones stay ended
live = C.liveNext(live, "6th", { st: "end" }, T); live = C.liveNext(live, "2nd", { st: "go" }, T); live = C.liveNext(live, "2nd", { st: "end" }, T);
live = C.liveNext(live, "3rd", { st: "go" }, T);
assert.deepEqual([...live.ended].sort(), ["2nd", "6th"]);
live = C.liveNext(live, "3rd", null, T);
assert.equal(C.liveFor({ live }, "3rd"), null); assert.equal(C.liveFor({ live }, "2nd").st, "end"); assert.equal(C.liveFor({ live }, "6th").st, "end");
// the public doc carries it, cleaned
const pub = C.publicDoc({ id: "x", type: "practice", title: "P", periods: ["2nd"], status: "open", skills: [], opts: {}, code: "123456", live: Object.assign({}, live, { ended: live.ended.concat(["", "x".repeat(40)]) }) }, {}, "u");
assert.ok(pub.live.ended.every((p) => p && p.length <= 12));
console.log("live ok");

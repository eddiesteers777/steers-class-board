// Dec 15 (Eddie: full screen for student activities). Unit checks for js/fsCount.js and the assignments join (fsl).
// Run: node tools/fullscreen/fs.test.mjs
import assert from "node:assert/strict";
const F = await import("../../js/fsCount.js");
const C = await import("../../js/assignCore.js");
assert.deepEqual(F.parse("3.95"), { n: 3, s: 95 });
assert.equal(F.parse("0.0"), null, "never left");
assert.equal(F.parse(""), null); assert.equal(F.parse(null), null); assert.equal(F.parse("x.1"), null); assert.equal(F.parse("1234.5"), null);
assert.deepEqual(F.add(["1.10", "2.5", "", null]), { n: 3, s: 15 }, "two Chromebooks add up");
assert.equal(F.add([]), null);
assert.deepEqual(F.most(["1.10", "3.40", "2.99"]), { n: 3, s: 40 }, "Fact Blitz: the latest running total");
assert.equal(F.line({ n: 1, s: 40 }), "Left full screen once, 40 s away.");
assert.equal(F.line({ n: 3, s: 95 }), "Left full screen 3 times, 1 min 35 s away in all.");
assert.equal(F.chip({ n: 2, s: 5 }), "⛶ Left 2×");
assert.equal(F.secs(120), "2 min");
// assignments: each device's fs is kept on the joined row
const names = { "5th": ["Ava R.", "Ben S."] };
const rows = C.joinEntries([
    { id: "g1", data: { per: "5th", ni: 0, lg: [], ans: {}, fs: "2.30" } },
    { id: "g2", data: { per: "5th", ni: 0, lg: [], ans: {}, fs: "1.4" } },
    { id: "g3", data: { per: "5th", ni: 1, lg: [], ans: {} } },
], names);
const ava = rows.find((r) => r.nm === "Ava R."), ben = rows.find((r) => r.nm === "Ben S.");
assert.deepEqual(F.add(ava.fsl), { n: 3, s: 34 });
assert.equal(ben.fsl, undefined, "nothing for a student who stayed in");
// the teacher's switch reaches the student's copy; paper tests never ask
const base = { id: "x", code: "123456", title: "T", type: "practice", periods: ["5th"], skills: [], status: "open", opts: Object.assign({}, C.DEFAULTS) };
assert.equal(C.publicDoc(base, names, "o").opts.fs, true, "on by default");
assert.equal(C.publicDoc(Object.assign({}, base, { opts: Object.assign({}, C.DEFAULTS, { fs: false }) }), names, "o").opts.fs, false, "off when the teacher turns it off");
console.log("fs.test: ALL PASS");

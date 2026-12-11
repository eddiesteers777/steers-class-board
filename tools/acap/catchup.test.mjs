// catchUp and corrections made ahead (Dec 9): a test whose corrections exist but nobody has started them still copies;
// once anyone starts the corrections, the Assignments page owns it. Run: node tools/acap/catchup.test.mjs
import assert from "node:assert/strict";
const { catchUp } = await import("../../js/asgSync.js");
const now = Date.now();
const def = (id, extra) => Object.assign({ id, code: "C" + id, type: "test", status: "open", opened: now, periods: ["2nd"], skills: [{ std: "8.5", items: [{ q: "1+1", a: "2" }] }], items: [{ q: "1+1", a: "2" }], opts: {} }, extra);
const defs = { a_t1: def("t1"), a_t2: def("t2", { fixId: "f2", fixCode: "F2" }), a_t3: def("t3", { fixId: "f3", fixCode: "F3" }) };
const index = Object.values(defs).map((d) => ({ id: d.id, code: d.code, status: "open", type: "test", opened: now }));
const asked = [];
const io = { get: async (p) => defs[p.replace("asg/", "")] || null, save: async () => {} };
const entriesOf = async (code) => { asked.push(code); return code === "F3" ? [{ id: "x" }] : []; };
await catchUp(io, index, { "2nd": ["Ava R."] }, entriesOf);
assert.ok(asked.includes("Ct1"), "plain test is read");
assert.ok(asked.includes("F2") && asked.includes("Ct2"), "test with unstarted corrections is read");
assert.ok(asked.includes("F3") && !asked.includes("Ct3"), "test with started corrections is left alone");
console.log("catchup test: passed");

// Dec 10: the names match the Assignments page for picked students and follow-up groups (not the whole class list).
const { namesFor } = await import("../../js/asgSync.js");
const ros = { "2nd": ["Ava R.", "Ben S.", "Cam T."], "4th": ["Dee U."] };
const picked = namesFor(ros, { periods: ["2nd", "4th"], pick: { "2nd": [1] } });
assert.deepEqual(Object.keys(picked), ["2nd"], "only periods with someone picked");
assert.deepEqual(picked["2nd"].map(Boolean), [false, true, false], "only the picked student, places kept");
const grp = namesFor(ros, { periods: ["2nd"], grp: { who: { "2nd": [0, 2] } } });
assert.deepEqual(grp["2nd"].map(Boolean), [true, false, true], "follow-up group names only");
assert.equal(namesFor(ros, { periods: ["2nd"] })["2nd"].filter(Boolean).length, 3, "everyone otherwise");
console.log("catchup names test: passed");

// Dec 11: student codes. With codes on, a quiz/test only counts Chromebooks whose code matched; no server answer = skip.
{
    const seen = [];
    const q = def("q1", { type: "quiz", periods: ["2nd"] });
    const io2 = (codes) => ({ get: async (p) => (p === "asg/a_q1" ? q : p === "codes/all" ? codes : p === "codes/a_q1" ? null : null), save: async (p, x) => { if (p.startsWith("data/i_")) seen.push(x); } });
    const list = [{ id: "g1", data: { per: "2nd", ni: 0, pin: "1111", at: now } }, { id: "g2", data: { per: "2nd", ni: 1, pin: "9999", at: now } }];
    const ix = [{ id: "q1", code: "Cq1", status: "open", type: "quiz", opened: now }];
    const ros2 = { "2nd": ["Ava R.", "Ben S."] };
    const codes = { on: true, c: { "2nd|ava r.": "1111", "2nd|ben s.": "2222" } };
    const { namesFor: nf } = await import("../../js/asgSync.js");
    const SC = await import("../../js/stuCodes.js");
    const ok = SC.split(q, list, nf(ros2, q), codes, {}).ok.map((e) => e.id);
    assert.deepEqual(ok, ["g1"], "the wrong code is held");
    let n = await catchUp(io2(undefined), ix, ros2, async () => list);
    assert.equal(n, 0, "no answer about codes: nothing sent");
    n = await catchUp(io2(codes), ix, ros2, async () => list);
    assert.equal(n, 1, "codes known: sent");
}
console.log("catchup codes test: passed");

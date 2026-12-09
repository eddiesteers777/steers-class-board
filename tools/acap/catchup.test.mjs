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

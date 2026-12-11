// Dec 11 (Eddie): the same-name check is OFF. Nothing is held for any assignment type; every entry counts.
import assert from "node:assert/strict";
import * as SN from "../../js/sameName.js";
for (const type of ["practice", "quiz", "test", "fix"]) assert.equal(SN.gated({ type }), false, type);
const def = { type: "test" }, entries = [{ id: "g1", data: { per: "5th", ni: 0, nm: "Ava R." } }, { id: "g2", data: { per: "5th", ni: 0, nm: "Ava R." } }];
const sp = SN.split(def, entries, { "5th": ["Ava R."] }, {});
assert.equal(sp.held.length, 0); assert.equal(sp.ok.length, 2, "both Chromebooks count, as one student");
assert.deepEqual(SN.tells(def, entries, { "5th": ["Ava R."] }, {}), []);
console.log("same-name check is off: ok");

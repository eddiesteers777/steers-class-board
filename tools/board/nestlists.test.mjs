/* Dec 22: the board state must be something Firestore will save, whatever panel is open (js/nestLists.js).
   node tools/board/nestlists.test.mjs */
import assert from "node:assert/strict";
import { packLists, unpackLists } from "../../js/nestLists.js";
import { MT_KEYS, mtDefault } from "../../js/manipCore.js";
const nested = (x) => Array.isArray(x) ? x.some((y) => Array.isArray(y) || nested(y)) : !!x && typeof x === "object" && Object.values(x).some(nested);
let risky = 0;
for (const k of MT_KEYS) {
    const s = JSON.parse(JSON.stringify(mtDefault(k))); if (nested(s)) risky++;
    const p = packLists(s);
    assert.equal(nested(p), false, k + " still holds a list inside a list");
    assert.deepEqual(unpackLists(p), s, k + " does not come back the same");
}
assert.ok(risky >= 5, "the panels this guards against are gone: check the test");
const deep = { a: [[1, [2, [3]]], []], b: null, c: "x", d: [{ e: [[0, false]] }] };
assert.equal(nested(packLists(deep)), false); assert.deepEqual(unpackLists(packLists(deep)), deep);
assert.deepEqual(unpackLists({ s: 1, l: [1, 2] }), { s: 1, l: [1, 2] });   // a board saved before this reads the same
console.log("nestlists ok:", MT_KEYS.length, "panels,", risky, "with a list inside a list");

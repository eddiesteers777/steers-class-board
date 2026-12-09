// Dec 9: corrections made with the test. Run: node tools/assign/fixahead.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";

const pool = [{ q: "2 + 2", a: "4" }, { q: "3 + 3", a: "6" }, { q: "5 + 5", a: "10" }];
const skills = [{ k: "a", name: "8.1 Add", std: "8.1", w: 10, pin: -1, pool }, { k: "b", name: "8.2 More", std: "8.2", w: 10, pin: -1, pool }];
const fix = { id: "f", type: "fix", title: "T corrections", periods: ["1st"], status: "open", skills, opts: Object.assign({}, C.DEFAULTS, C.FIX_NEW), fix: { who: { "1st|#0": { q: [1], i: [2], g: 0.5, of: 20 } }, test: "t", auto: 1 }, fixOf: "t", code: "222222" };

assert.ok(C.fixAhead(fix));
const pub = C.publicDoc(fix, { "1st": ["Ava R."] }, "u");
assert.deepEqual(pub.fix, { auto: 1, test: "t" }, "no one's missed list on the public doc");
pub.skills.forEach((sk) => { sk.pool.forEach((it) => assert.equal(it.a, undefined, "no key on the public doc")); assert.deepEqual(sk.gen, []); });

const mine = C.fixDoc(fix, fix.fix.who["1st|#0"]);
assert.deepEqual(mine.q, [1]); assert.deepEqual(mine.i, [2]); assert.equal(mine.g, 0.5);
assert.deepEqual(Object.keys(mine.sk), ["1"], "only the missed skill");
assert.equal(mine.sk[1].pool[2].a, "10", "the student's own doc has the key");
assert.deepEqual(C.fixDoc(fix, null).q, [], "nothing missed");

// Old corrections (made from the button) are unchanged: keyed, with the who list.
const old = Object.assign({}, fix, { fix: { who: fix.fix.who, test: "t" } });
assert.ok(!C.fixAhead(old));
const op = C.publicDoc(old, { "1st": ["Ava R."] }, "u");
assert.equal(op.skills[0].pool[0].a, "4"); assert.ok(op.fix.who["1st|#0"]);

// The test's public doc names the corrections code, and still has no key.
const test = { id: "t", type: "test", title: "T", periods: ["1st"], status: "open", skills, opts: Object.assign({}, C.DEFAULTS, C.TEST_NEW), fixCode: "222222", code: "111111" };
const tp = C.publicDoc(test, { "1st": ["Ava R."] }, "u");
assert.equal(tp.fx, "222222"); assert.equal(tp.skills[0].pool[0].a, undefined);
assert.equal(C.publicDoc(Object.assign({}, test, { fixCode: "" }), {}, "u").fx, "");
console.log("fix ahead ok");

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
// Dec 10 (test audit, batch 1 #1): after a turn-in, later answers from any device don't count on a test.
{
    const names = { "1st": ["Ava R.", "Ben S."] }, T = 1_000_000;
    const ent = [
        { id: "dev1", data: { per: "1st", ni: 0, done: true, sub: T, at: T, ans: { a: { i: 0, y: "4", at: T - 60000 }, b: { i: 0, y: "6", at: T - 50000 } } } },
        // a second device after the turn-in: changes b and answers nothing new that counts
        { id: "dev2", data: { per: "1st", ni: 0, done: false, at: T + 90000, ans: { b: { i: 0, y: "7", at: T + 90000 } } } },
        // a dead device before the turn-in: its earlier answers still count
        { id: "dev0", data: { per: "1st", ni: 1, done: false, at: T - 99000, ans: { a: { i: 0, y: "4", at: T - 99000 } } } },
        { id: "dev3", data: { per: "1st", ni: 1, done: true, sub: T, at: T, ans: { b: { i: 0, y: "6", at: T } } } },
        // one second after Ava's turn-in, on another device: cut (no grace window)
        { id: "dev4", data: { per: "1st", ni: 0, done: false, at: T + 1000, ans: { a: { i: 0, y: "5", at: T + 1000 } } } },
        // paper results are never cut
        { id: "ext-1", data: { per: "1st", ni: 1, done: true, at: T + 500000, ans: { b: { i: 0, y: "6", at: T + 500000 } } } },
    ];
    const rows = C.joinEntries(ent, names, { test: true }), ava = rows.find((r) => r.ni === 0), ben = rows.find((r) => r.ni === 1);
    assert.equal(ava.ans.b.y, "6", "the turned-in answer stands"); assert.equal(ava.ans.a.y, "4"); assert.equal(ava.after, 2); assert.equal(ava.devices, 3);
    assert.equal(ben.ans.a.y, "4", "answers from a dead device before turn-in count"); assert.equal(ben.ans.b.y, "6", "an answer saved at the turn-in time counts");
    assert.equal(ben.after, 0, "ext rows are not cut");
    const plain = C.joinEntries(ent, names).find((r) => r.ni === 0);
    assert.equal(plain.ans.b.y, "7", "practice (not a test) keeps newest-wins"); assert.equal(plain.ans.a.y, "5"); assert.equal(plain.after, 0);
}
// Dec 10 (#2, #3): corrections open with the results; worked answers wait while the test's solutions are held.
{
    const now = 5_000_000, due = now + 3600000;
    const t = (shown, extra) => Object.assign({}, test, { opts: Object.assign({}, test.opts, { shown }) }, extra || {});
    assert.equal(C.fixReady(t("none"), { done: true }, now), false, "Results shown: none -> wait");
    assert.equal(C.fixReady(t("none", { rel: "score" }), { done: true }, now), true, "released by hand");
    assert.equal(C.fixReady(t("done"), { done: true }, now), true, "at completion");
    assert.equal(C.fixReady(t("done"), { done: false }, now), false, "not turned in");
    assert.equal(C.fixHold(t("done", { due }), now), due, "held until due");
    assert.equal(C.fixHold(t("done", { due: 0 }), now), 1, "no due: held until closed");
    assert.equal(C.fixHold(t("done", { due, status: "closed" }), now), 0, "closed: not held");
    assert.equal(C.fixHold(t("done", { due: now - 1 }), now), 0, "past due: not held");
    assert.equal(C.fixHold(t("none", { due }), now), 0);
    assert.equal(C.fixHeld({ h: due }, now), true); assert.equal(C.fixHeld({ h: due }, due + 1), false, "the hold ends on its own at the due time");
    assert.equal(C.fixHeld({ h: 1 }, now), true); assert.equal(C.fixHeld({}, now), false); assert.equal(C.fixHeld(null, now), false);
    assert.equal(C.fixDoc(fix, fix.fix.who["1st|#0"], now, due).h, due);
    assert.equal(C.fixDoc(fix, fix.fix.who["1st|#0"], now).h, undefined, "no hold field when not held");
}
console.log("fix ahead ok");

// Dec 10 (#15 Phase 2): send back, show more work. Run: node tools/assign/sendback.test.mjs (no browser, no network).
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";

const pool = [{ q: "2 + 2", a: "4" }, { q: "3 + 3", a: "6" }, { q: "5 + 5", a: "10" }, { q: "7 + 7", a: "14" }, { q: "8 + 8", a: "16" }, { q: "9 + 9", a: "18" }];
const sk = { k: "a", name: "8.1", w: 10, pin: 0, need: 2, pool };
const check = (i, y) => C.isRight(C.itemAt(sk, i), y);
const log = [{ k: 0, i: 0, y: "4", o: 1, at: 100 }, { k: 0, i: 1, y: "6", o: 1, at: 200 }];

// nothing sent back
assert.equal(C.sentBack({}, 0, log, check), null);
assert.equal(C.sentBack(null, 0, log, check), null);
// sent back after mastery: waiting until a right answer after the send-back time
let sb = { 0: { t: "Show each step", at: 300 } };
assert.deepEqual(C.sentBack(sb, 0, log, check), { t: "Show each step", at: 300, done: 0 });
assert.equal(C.sentBack(sb, 1, log, check), null, "other questions untouched");
// a wrong try or a viewed solution doesn't clear it; a right one does
let log2 = log.concat([{ k: 0, i: 2, y: "11", o: 0, at: 400 }, { k: 0, i: 3, y: "", o: 3, at: 450 }]);
assert.equal(C.sentBack(sb, 0, log2, check).done, 0);
log2 = log2.concat([{ k: 0, i: 4, y: "16", o: 1, at: 500 }]);
assert.equal(C.sentBack(sb, 0, log2, check).done, 500);
// a forged o:1 on a wrong answer doesn't clear it (the key decides)
assert.equal(C.sentBack(sb, 0, log.concat([{ k: 0, i: 4, y: "99", o: 1, at: 600 }]), check).done, 0);
// a right answer before the send-back doesn't count
assert.equal(C.sentBack({ 0: { t: "x", at: 250 } }, 0, log, check).done, 0);
// taken back
assert.equal(C.sentBack({ 0: { t: "x", at: 300, off: 1 } }, 0, log, check), null);
// junk
assert.equal(C.sentBack({ 0: "x" }, 0, log, check), null);
assert.equal(C.sentBack({ 0: { t: "x" } }, 0, log, check), null);
assert.equal(C.sentBack({ 0: { t: "y".repeat(500), at: 1 } }, 0, [], check).t.length, C.SB_MAX);

// the latest per question wins across devices (a take-back after a send-back, or a later send-back)
assert.deepEqual(C.mergeSb([{ sb: { 0: { t: "a", at: 1 } } }, { sb: { 0: { t: "b", at: 2 }, 1: { t: "c", at: 1 } } }, null, { m: {} }]), { 0: { t: "b", at: 2 }, 1: { t: "c", at: 1 } });
assert.deepEqual(C.mergeSb([{ sb: { 0: { t: "a", at: 5 } } }, { sb: { 0: { t: "a", at: 9, off: 1 } } }]), { 0: { t: "a", at: 9, off: 1 } });

// scores only go up: redoing a mastered question, wrong tries included, never lowers its grade
const o = Object.assign({}, C.DEFAULTS, { need: 2, cap: 0 });
for (const penalty of [0, 0.5, 1]) {
    const oo = Object.assign({}, o, { penalty });
    const before = C.skillState(sk, 0, log, oo, check);
    const after = C.skillState(sk, 0, log.concat([{ k: 0, i: 2, y: "11", o: 0, at: 400 }, { k: 0, i: 2, y: "12", o: 0, at: 410 }, { k: 0, i: 3, y: "1", o: 0, at: 420 }]), oo, check);
    assert.equal(before.grade, 1); assert.equal(after.grade, before.grade, "penalty " + penalty + ": grade stays");
    assert.equal(after.mastered, true);
}
// and on corrections' own score
const def = { type: "fix", skills: [sk], opts: Object.assign({}, C.DEFAULTS, C.FIX_NEW, { fixNeed: 2 }) };
const mine = { q: [0], i: [0], g: 0.5, of: 10, l: [5] };
const k = C.keyCheck(def);
const f1 = C.fixScore(def, mine, log, k), f2 = C.fixScore(def, mine, log.concat([{ k: 0, i: 2, y: "11", o: 0, at: 400 }, { k: 0, i: 2, y: "0", o: 0, at: 410 }]), k);
assert.equal(f2.grade, f1.grade); assert.equal(f2.after, f1.after);
console.log("send back ok");

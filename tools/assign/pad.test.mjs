// Saved pad work check: node tools/assign/pad.test.mjs (no browser, no network).
import * as W from "../../js/padWork.js";
import assert from "node:assert/strict";
const line = (c, pts, extra = {}) => ({ c, w: 3, p: pts, ...extra });
const a = line("#14213D", [[0, 0], [40, 0], [80, 0]]), b = line("#C62828", [[10, 10], [10, 90]]), h = line("#F2B33D", [[5, 5], [50, 5]], { h: 1 }), e = line("#000", [[1, 1], [2, 2]], { e: 1 });
const ops = [{ s: a, t: 0 }, { s: b, t: 1200 }, { u: 1, t: 1500 }, { a: 1, t: 2000 }, { s: h, t: 3000 }, { x: 1, t: 4000 }, { s: e, t: 4500 }, { u: 1, t: 5000 }, { a: 2, t: 6000 }];
// round trip
const enc = W.encode(ops); assert.equal(enc.cut, false);
assert.ok(enc.o.every((s) => typeof s === "string"));
const dec = W.decode(enc.o);
assert.deepEqual(dec, ops.map((o) => (o.s ? { s: Object.assign({ c: o.s.c, w: o.s.w, p: o.s.p }, o.s.h ? { h: 1 } : {}, o.s.e ? { e: 1 } : {}), t: o.t } : o)));
assert.equal(W.decodeOp("zzz"), null); assert.equal(W.decodeOp(""), null);
assert.deepEqual(W.decode("not a list"), []);
// replay: undo and clear the way the pad does them
assert.deepEqual(W.strokesAt(ops, 1).length, 1);
assert.deepEqual(W.strokesAt(ops, 2).length, 2);
assert.deepEqual(W.strokesAt(ops, 3).map((s) => s.c), ["#14213D"]);        // undo took the red line
assert.deepEqual(W.strokesAt(ops, 5).length, 2);
assert.deepEqual(W.strokesAt(ops, 6).length, 0);                            // clear
assert.deepEqual(W.strokesAt(ops, 7).length, 1);
assert.deepEqual(W.strokesAt(ops, 8).length, 0);                            // undo the eraser line, back to the cleared pad
assert.deepEqual(W.strokesAt([{ u: 1, t: 0 }, { x: 1, t: 1 }]), []);         // nothing to undo or clear
// clear then undo brings the lines back
assert.equal(W.strokesAt([{ s: a, t: 0 }, { s: b, t: 1 }, { x: 1, t: 2 }, { u: 1, t: 3 }]).length, 2);
// Dec 22: whole-line eraser ({ d: which line }), and undoing it puts the line back in its old place
{ const c = line("#14213D", [[0, 200], [80, 200]]), L = [{ s: a, t: 0 }, { s: b, t: 1 }, { s: c, t: 2 }, { d: 1, t: 3 }];
  assert.deepEqual(W.strokesAt(L), [a, c]); assert.deepEqual(W.strokesAt([...L, { u: 1, t: 4 }]), [a, b, c]);
  assert.deepEqual(W.strokesAt([...L, { u: 1, t: 4 }, { d: 1, t: 5 }]), [a, c], "redo is the same op again"); assert.deepEqual(W.strokesAt([...L, { d: 9, t: 4 }, { u: 1, t: 5 }]), [a, b, c], "a line that isn't there changes nothing");
  assert.deepEqual(W.strokesAt(W.decode(W.encode([...L, { d: 0, t: 9 }]).o)).map((s) => s.p), [c.p], "and it survives saving"); }
// time and attempts
assert.equal(W.countAt(ops, 0), 1); assert.equal(W.countAt(ops, 1499), 2); assert.equal(W.countAt(ops, 99999), ops.length);
assert.equal(W.duration(ops), 6000); assert.equal(W.duration([]), 0);
assert.deepEqual(W.attempts(ops).map((x) => [x.n, x.at]), [[1, 4], [2, 9]]);
// real work, not a tap or eraser only
assert.equal(W.shown([{ s: a, t: 0 }]), true);              // 80 long
assert.equal(W.shown([{ s: line("#000", [[0, 0], [20, 0]]), t: 0 }]), false);
assert.equal(W.shown([{ s: line("#000", [[0, 0], [200, 0]], { e: 1 }), t: 0 }]), false);
// long work keeps its first part
const many = Array.from({ length: 3000 }, (_, i) => ({ s: line("#14213D", [[i % 900, 10], [i % 900 + 30, 40], [i % 900 + 60, 90]]), t: i * 50 }));
const big = W.encode(many); assert.equal(big.cut, true);
assert.ok(W.size(big) <= W.MAX_CHARS); assert.ok(big.o.length > 100);
assert.deepEqual(W.decode(big.o)[0].s.p, many[0].s.p);
// other bits
assert.equal(W.keyOf("s0", 3), "s0_3");
assert.equal(W.cleanMsg("  Nice   work\n on step 2 "), "Nice work on step 2");
assert.equal(W.cleanMsg("x".repeat(400)).length, W.MAX_MSG); assert.equal(W.cleanMsg(null), "");
console.log("pad work checks passed");

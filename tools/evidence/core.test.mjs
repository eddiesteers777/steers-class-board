// My Evidence rules: node tools/evidence/core.test.mjs (no browser, no network). Made-up names and scores only.
import * as E from "../../js/evidenceCore.js";
import assert from "node:assert/strict";
const roster = ["Ava R.", "Ben S.", "Cora D.", "Dev P.", "Eli T."];
const vr = { source: "Vault Raid", title: "Review (Week 7)", date: "2026-12-10", items: ["All questions", "AL 8.2", "AL 8.15a"], rows: [
    { s: "Ava R.", v: [0.5, 0, 1] }, { s: "Ben S.", v: [0.75, 1, null] }, { s: "Cora Diaz", v: [0.25, 0, 0] }, { s: "Dev P.", v: [0, 0, 0] }, { s: "Zed Q.", v: [1, 1, 1] }] };
const test = { source: "Assignment", asg: "t1", title: "Test", date: "2026-12-11", items: ["Grade", "8.15 (1) Compare"], istd: ["", "8.15"], rows: [
    { s: "Ava R.", v: [0.75, 1] }, { s: "Ben S.", v: [0.875, 1] }, { s: "Cora D.", v: [0.6, 1] }, { s: "Eli T.", v: [1, 1] }, { s: "Dev P.", v: [null, null] }] };
const A = E.scoresOf(vr, roster), B = E.scoresOf(test, roster);
assert.equal(A.size, 5); assert.equal(A.get("#0"), 0.5, "the overall column, not the mean"); assert.equal(B.size, 4, "no score, no row");
assert.equal(E.scoresOf({ source: "Magma Math", rows: [{ s: "Ava R.", v: [1, 0.5, null] }] }, roster).get("#0"), 0.75);
const c = E.compare(A, B);
assert.deepEqual([c.n, c.up, c.same, c.down, c.onlyA, c.onlyB], [3, 3, 0, 0, 2, 1]);
assert.deepEqual([c.b.hi, c.b.mid, c.b.lo], [1, 2, 0]);
// bands use the whole percent the gradebook shows
assert.deepEqual((({ hi, mid, lo }) => [hi, mid, lo])(E.bands([0.795, 0.8, 0.5949, 0.6])), [2, 1, 1]);
assert.equal(E.pct1(0.81173), "81.2%"); assert.equal(E.pct1(0.5), "50%");
// first tries come from the assignment, corrections kept apart
const def = { res: { rows: [{ per: "2nd", ni: 0, nm: "Ava R.", s: 1, g: 0.5, fx: 0.75 }, { per: "2nd", ni: 1, nm: "Ben S.", s: 1, g: 0.75, fx: 0.875 }, { per: "2nd", ni: 2, nm: "Cora D.", s: 1, g: 0.6, fx: null }, { per: "2nd", ni: 3, nm: "Dev P.", s: 0, g: 0 }, { per: "1st", ni: 0, nm: "Zed Q.", s: 1, g: 1 }] } };
const F = E.firstTries(def, "2nd", roster);
assert.equal(F.map.size, 3); assert.equal(F.fixed, 2); assert.equal(F.map.get("#0"), 0.5);
const f = E.compare(A, F.map); assert.deepEqual([f.n, f.up, f.same], [3, 1, 2]);
const order = ["8.1", "8.2", "8.15"];
assert.deepEqual(E.codesOf(vr, order), ["8.2", "8.15"]); assert.deepEqual(E.codesOf(test, order), ["8.15"]);
const s = E.sentences({ per: "2nd", A, B: F.map, metaA: vr, metaB: test, codesA: ["8.2", "8.15"], codesB: ["8.15"], fixedB: 2, useFix: false }).join(" ");
assert.ok(!E.hasParens(s), s); assert.ok(/first try, before corrections/.test(s)); assert.ok(/Only the first one covered 8\.2\./.test(s)); assert.deepEqual(E.namesIn(s, { "2nd": roster }), []);
assert.ok(/after corrections/.test(E.sentences({ per: "2nd", B, metaB: test, fixedB: 2, useFix: true }).join(" ")));
assert.deepEqual(E.namesIn("I worked with Ava's group. Will you devote time?", { a: roster.concat(["Will H."]) }), ["Ava", "Will"]);
assert.equal(E.toBrackets("a (b)"), "a [b]");
const ind = E.INDICATORS[1], d = E.cleanDoc({ f: { desc: "x", bad: "no" }, rate: "Best" }, ind);
assert.equal(d.f.bad, undefined); assert.equal(d.rate, ""); assert.equal(d.s.on, 1); assert.equal(E.filled(d, ind.form), 1);
console.log("evidence core: ok");

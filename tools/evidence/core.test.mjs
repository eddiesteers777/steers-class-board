// STEM Evidence, score rules: node tools/evidence/core.test.mjs (no browser, no network). Made-up names and scores only.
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
assert.match(E.oneLine({ map: F.map, meta: test, fixed: 2, unsure: 0 }), /3 students, first try, before corrections: 61\.7% average/);
// wrong answers and a reteach: first tries only, counts only
const det = (id, lg) => ({ id, title: "Game (A)", date: "2026-12-10", qs: [{ q: "Q0?", a: "1", c: "AL 8.2", w: [{ y: "2", n: 3 }, { y: "x".repeat(40), n: 1 }] }, { q: "Q1?", a: "1", std: "8.15", w: [{ y: "9", n: 2 }] }, { q: "Q2", a: "1", c: "Review", w: [] }], st: roster.slice(0, lg.length).map((x, i) => ({ s: x, lg: lg[i] })) });
const g1 = det("a", [["0:0:5:0", "0:1:5:0", "1:1:3:0"], ["0:2:9:0", "1:0:2:0"], ["0:1:1:0", "2:1:1:0"], []]), P = E.patterns(g1, roster, order);
assert.equal(P.n, 3, "no answers, not counted"); assert.deepEqual(P.stds.map((x) => [x.std, x.right, x.n, x.kids]), [["8.2", 1, 3, 3], ["8.15", 1, 2, 2], ["Other", 1, 1, 1]], "a repeat and a second try don't count as first tries");
assert.deepEqual(P.missed.map((x) => [x.i, x.n - x.right]), [[0, 2]]);
const pl = E.patternLines(g1, "2nd", P, P.missed).join(" "); assert.match(pl, /Missed by 2 of 3: Q0\? Answer: 1\. Common wrong answers: 2, 3 times; x{40}…, 1 time\./); assert.ok(!E.hasParens(pl)); assert.deepEqual(E.namesIn(pl, { a: roster }), []);
const g2 = det("b", [["0:1:5:0"], ["0:1:5:0", "1:1:1:0"], ["1:1:1:0"], ["0:1:1:0"]]), R = E.afterReteach(g1, g2, roster, order, ["8.2"]);
assert.deepEqual([R.shared, R.use, R.n, R.a, R.b, R.up, R.same, R.down], [["8.2", "8.15"], ["8.2"], 2, 0, 1, 2, 0, 0], "only students with that standard both times");
const rl = E.reteachLines("2nd", g1, g2, R, { day: "2026-12-11", what: "Substitution (again)." }); assert.equal(rl[2], "I retaught this on Dec 11, 2026: Substitution [again]."); assert.match(E.reteachLines("2nd", g1, g2, R, null)[2], /No reteach is confirmed/);
assert.ok(E.isCorrections({ title: "Test corrections: Week 7" })); assert.ok(!E.isCorrections({ title: "Test: Week 7" })); assert.equal(E.patterns(null, [], []).n, 0);
console.log("evidence core: ok");

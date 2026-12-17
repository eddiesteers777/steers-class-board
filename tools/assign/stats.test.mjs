// Assignment Stats check: node tools/assign/stats.test.mjs (no browser, no network).
import * as St from "../../js/asgStats.js";
import assert from "node:assert/strict";
const H = { cols: [{ k: 0, std: "8.11" }, { k: 1, std: "8.11" }, { k: 2, std: "8.12" }, { k: 3, std: "" }],
    rows: [{ nm: "Ava R.", per: "1st", ni: 0, r: { started: true }, cells: [{ c: "g" }, { c: "o", n: 2 }, { c: "r", n: 3 }, { c: "e" }] },
           { nm: "Ben S.", per: "1st", ni: 1, r: { started: true }, cells: [{ c: "r" }, { c: "e" }, { c: "g", pts: 5, w: 10 }, { c: "g" }] },
           { nm: "Cora D.", per: "1st", ni: 2, r: null, cells: [{ c: "e" }, { c: "e" }, { c: "e" }, { c: "x" }] }] };
const S = St.byStandard(H);
assert.deepEqual(S.stds.map((s) => s.std), ["8.11", "8.12", "Other"]);
assert.deepEqual(S.stds[0].ks, [0, 1]);
assert.equal(S.rows[0].cells[0].pct, 1);         // two right (one after misses)
assert.equal(S.rows[0].cells[1].pct, 0);         // not right yet
assert.equal(S.rows[0].cells[2], null);          // not tried
assert.equal(S.rows[1].cells[0].pct, 0);         // one tried, wrong; the other not tried
assert.equal(S.rows[1].cells[1].pct, 0.5);       // teacher points 5 of 10
assert.deepEqual(S.rows[2].cells, [null, null, null]);
assert.equal(S.stds[0].pct, 2 / 3); assert.equal(S.stds[1].pct, 0.25); assert.equal(S.stds[2].pct, 1);
assert.deepEqual(St.byStandard(null), { stds: [], rows: [] });
assert.equal(St.band(0.8), "top"); assert.equal(St.band(0.79), "mid"); assert.equal(St.band(0.5), "mid"); assert.equal(St.band(0.49), "low"); assert.equal(St.band(null), "");
const pool = [{ lvl: 1 }, { lvl: 2 }, { lvl: 2 }, { lvl: 3 }, { lvl: 2 }];
assert.equal(St.exampleAt(pool, 1), 0); assert.equal(St.exampleAt(pool, 3, [3]), 3);   // only one Spicy: same one again
assert.ok([1, 2, 4].includes(St.exampleAt(pool, 2, [], 7)));
assert.notEqual(St.exampleAt(pool, 2, [1], 0), 1);
assert.equal(St.exampleAt(pool, 2, [1, 2, 4], 1) >= 0, true);
assert.equal(St.exampleAt([], 1), -1); assert.equal(St.exampleAt(pool, 3, [], 0), 3);
// practice: count answers instead of cells
const C2 = St.byStandard(H, (r, k) => (r === H.rows[0].r ? [{ good: 3, tried: 4 }, { good: 1, tried: 1 }, { good: 0, tried: 2 }, { good: 0, tried: 0 }][k] : { good: 0, tried: 0 }));
assert.equal(C2.rows[0].cells[0].pct, 0.8); assert.equal(C2.rows[0].cells[0].tried, 5); assert.equal(C2.rows[0].cells[1].pct, 0);
assert.equal(C2.rows[1].cells[0], null); assert.deepEqual(C2.rows[2].cells, [null, null, null]);
// Dec 12: the Stats tab list, a row per question grouped by standard
const Q = St.byQuestion(H);
assert.deepEqual(Q.map((q) => [q.j, q.std, q.good, q.tried]), [[0, "8.11", 1, 2], [1, "8.11", 1, 1], [2, "8.12", 0.5, 2], [3, "", 1, 1]]);
assert.equal(Q[2].pct, 0.25); assert.equal(St.byQuestion(null).length, 0);
const G = St.questionGroups(Q);
assert.deepEqual(G.groups.map((g) => [g.std, g.qs.length, g.good, g.tried]), [["8.11", 2, 2, 3], ["8.12", 1, 0.5, 2], ["Other", 1, 1, 1]]);
G.groups.forEach((g, i) => assert.equal(g.pct, S.stds[i].pct));   // a standard's total matches its column in the table
assert.equal(G.good, 3.5); assert.equal(G.tried, 6); assert.equal(G.low.j, 2);
const none = St.questionGroups([{ j: 0, std: "7.1", good: 0, tried: 0, pct: null }]); assert.equal(none.low, null); assert.equal(none.pct, null);
// Eddie's Dec 12 screenshot: right / answered per question; 8.13 38 of 75, 8.14 31 of 57, 8.15 23 of 56, 92 of 188 overall, Q10 lowest
const E = [["8.13", 11, 19], ["8.13", 11, 19], ["8.13", 7, 18], ["8.13", 9, 19], ["8.14", 13, 19], ["8.14", 11, 19], ["8.14", 7, 19], ["8.15", 11, 19], ["8.15", 10, 18], ["8.15", 2, 19]]
    .map(([std, good, tried], j) => ({ j, std, good, tried, pct: good / tried }));
const EG = St.questionGroups(E);
assert.deepEqual(EG.groups.map((g) => [g.std, g.good, g.tried]), [["8.13", 38, 75], ["8.14", 31, 57], ["8.15", 23, 56]]);
assert.equal(EG.good, 92); assert.equal(EG.tried, 188); assert.equal(EG.low.j, 9);
assert.deepEqual(St.lowestFirst(E).map((q) => q.j + 1), [10, 7, 3, 4, 9, 1, 2, 6, 8, 5]);
assert.deepEqual(St.lowestFirst([{ j: 0, pct: null }, { j: 1, pct: 0.5 }, { j: 2, pct: 0.5 }]).map((q) => q.j), [1, 2, 0]);
console.log("assignment stats checks passed");

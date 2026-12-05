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
console.log("assignment stats checks passed");

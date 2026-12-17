// Arcade XP after 60 a day (Eddie, Dec 17 2026: "Keep earning, slower after 60"). Run: node tools/hub/arcade-xp.test.mjs
// The page (js/arcadeCore.js) and the server (functions-hub/core.js) must give the same XP.
import assert from "node:assert/strict";
import * as A from "../../js/arcadeCore.js";
import * as K from "../../functions-hub/core.js";
const cases = [[0, 0, 0, 0], [7, 0, 0, 0], [12, 0, 0, 0], [13, 3, 0, 0], [11, 0, 35, 0], [9, 0, 60, 6], [9, 40, 10, 0], [3, 2, 58, 0], [500, 900, 60, 900], [2, 0, 57, 0]];
for (const c of cases) assert.deepEqual(A.arcadeXp(...c), K.arcadeXp(...c), "page and server agree for " + c);
assert.deepEqual(A.arcadeXp(12, 0, 0, 0), { xp: 60, full: 60, slow: 0 });            // 12 right fill the 60
assert.deepEqual(A.arcadeXp(13, 0, 0, 0), { xp: 61, full: 60, slow: 1 });            // the 13th earns 1
assert.deepEqual(A.arcadeXp(9, 0, 60, 6), { xp: 9, full: 0, slow: 9 });              // after the 60: 1 a right answer
assert.deepEqual(A.arcadeXp(2, 0, 57, 0), { xp: 4, full: 3, slow: 1 });              // one right fills the last 3, the next earns 1
assert.deepEqual(A.arcadeXp(0, 10, 55, 0), { xp: 10, full: 5, slow: 5 });            // Fact Blitz is 1 a right answer either way
assert.deepEqual(A.arcadeXp(500, 900, 60, 900), { xp: 100, full: 0, slow: 100 });    // safety limit: 1,000 slow XP a day
console.log("arcade XP: all checks pass");

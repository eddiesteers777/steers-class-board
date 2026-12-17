// Class order check: node tools/grades/order.test.mjs (no browser, no network). Made-up names only.
import * as O from "../../js/classOrder.js";
import { sortRows } from "../../js/asgSort.js";
import { matchStudents } from "../../js/gradeImport.js";
import assert from "node:assert/strict";

const roster = ["Ana", "Ben", "Cora", "Dev", "Eli"];   // the stored roster (A–Z by first name)
const file = ["Dev", "Ana", "Eli", "Ben", "Cora"];     // the PowerSchool order (by last name)

// the order puts roster spots in file order, and never moves the roster itself
assert.deepEqual(O.orderOf(roster, file), [3, 0, 4, 1, 2]);
assert.deepEqual(roster, ["Ana", "Ben", "Cora", "Dev", "Eli"]);
// no saved order: roster order
assert.deepEqual(O.orderOf(roster, null), [0, 1, 2, 3, 4]);
// a student added after the order was saved goes last; a student who left is skipped
assert.deepEqual(O.orderOf(["Ana", "Ben", "Cora", "Dev", "Eli", "Fay"], file), [3, 0, 4, 1, 2, 5]);
assert.deepEqual(O.orderOf(["Ana", "Ben", "Dev", "Eli"], file), [2, 0, 3, 1]);
// saved "Ava R." still finds "Ava" after the switch to first names; two Avas with the same initial don't guess
assert.deepEqual(O.orderOf(["Ava", "Ben"], ["Ben S.", "Ava R."]), [1, 0]);
assert.deepEqual(O.orderOf(["Ava R.", "Ava S.", "Ben"], ["Ava S.", "Ben", "Ava R."]), [1, 2, 0]);
// blank spots are left out
assert.deepEqual(O.orderOf(["Ana", "", "Cora"], ["Cora", "Ana"]), [2, 0]);

// rank: place in the order; off-roster (ni -1) last
const rk = O.rankOf(roster, file);
assert.equal(rk(3), 0); assert.equal(rk(0), 1); assert.equal(rk(2), 4); assert.ok(rk(-1) > 4);

// sortRows "roster" follows the rank; other sorts don't care
const rows = roster.map((nm, ni) => ({ nm, ni, g: [0.5, 0.9, 0.7, 0.2, 1][ni] }));
assert.deepEqual(sortRows(rows, "roster", (r) => r.nm, (r) => r.g, (r) => rk(r.ni)).map((r) => r.nm), file);
assert.deepEqual(sortRows(rows, "roster", (r) => r.nm, (r) => r.g).map((r) => r.nm), roster);
assert.deepEqual(sortRows(rows, "high", (r) => r.nm, (r) => r.g, (r) => rk(r.ni)).map((r) => r.nm), ["Eli", "Ben", "Cora", "Ana", "Dev"]);

// from a PowerSchool file: "Last, First" rows matched to roster lines, saved as roster names in file order
const shortRoster = ["Ana R.", "Ben S.", "Cora D.", "Dev P."];
const students = [{ name: "Diaz, Cora" }, { name: "Patel, Dev" }, { name: "Rivera, Ana" }, { name: "Nobody, Zed" }, { name: "Shaw, Ben" }];
const m = matchStudents(students, shortRoster);
assert.deepEqual(O.fileOrder(m.map, shortRoster), ["Cora D.", "Dev P.", "Ana R.", "Ben S."]);

// the saved doc: one period set or cleared, others kept
const d1 = O.withPeriod(null, "1st", ["B", "A"]); assert.deepEqual(d1.per, { "1st": ["B", "A"] });
const d2 = O.withPeriod(d1, "2nd", ["C"]); assert.deepEqual(d2.per, { "1st": ["B", "A"], "2nd": ["C"] });
assert.deepEqual(O.withPeriod(d2, "1st", null).per, { "2nd": ["C"] });
assert.ok(O.hasOrder(d2, "2nd") && !O.hasOrder(d2, "5th"));
// Dec 17 (Eddie: "the exact order that is on the roster page ... even after I edit it"): the pages rank Roster order by
// the roster as it is now (no saved order passed), and PowerSchool order by the saved file order
const shown = (names, how, saved) => { const r = O.rankOf(names, how === "file" ? saved : null); return sortRows(names.map((nm, ni) => ({ nm, ni })), how, (x) => x.nm, null, (x) => r(x.ni)).map((x) => x.nm); };
assert.deepEqual(shown(roster, "roster", file), roster, "Roster order is the roster, even with a PowerSchool order saved");
assert.deepEqual(shown(roster, "file", file), file, "PowerSchool order is the file's");
const edited = ["Eli", "Ana", "Fay", "Ben", "Dev"];   // the Rosters page after an edit: Eli moved up, Fay added, Cora gone
assert.deepEqual(shown(edited, "roster", file), edited, "Roster order follows the edit, new name in its spot");
assert.deepEqual(shown(edited, "file", file), ["Dev", "Ana", "Eli", "Ben", "Fay"], "PowerSchool order: a name the file lacks goes last");
console.log("class order: all checks passed");

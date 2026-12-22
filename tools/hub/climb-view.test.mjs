// The Climb on Student Progress (js/climbView.js): who has a record, and the class by standard. node tools/hub/climb-view.test.mjs
import assert from "node:assert/strict";
import { climbOf, climbClass } from "../../js/climbView.js";
import { kidKey } from "../../js/profileCore.js";
const rec = (h, lv) => ({ lv, up: 0, dn: 0, n: h.length, r: [...h].filter((x) => x === "1").length, h, d: "2026-12-18" });
const doc = { kids: { [kidKey("Avery")]: { cl: { "8.14": rec("0010", 1), "8.9": rec("111", 2) } }, [kidKey("Jordan")]: { cl: { "8.14": rec("011111", 3) } }, [kidKey("Riley")]: { xp: 5 } } };
const recs = climbOf(doc, ["Avery", "Jordan", "Riley", "Mason"]);
assert.deepEqual([...recs.keys()], ["Avery", "Jordan"], "only students who have played");
const rows = climbClass(recs, ["8.9", "8.14"]);
assert.deepEqual(rows.map((r) => [r.code, r.kids, r.r, r.n, r.lv]), [["8.9", 1, 3, 3, [0, 1, 0]], ["8.14", 2, 6, 10, [1, 0, 1]]]);
assert.deepEqual(rows[1].stuck, [["Avery", 1, 4]]); assert.deepEqual(rows[0].stuck, [], "three answers are too few to say");
assert.deepEqual(climbClass(new Map([["Avery", { "Slip 8.9": rec("1", 1), "Signal Finder": rec("11", 1), "Depth 8.9": rec("1", 1), "8.14": rec("1", 1), "8.9": rec("1", 1) }]]), ["8.9", "8.14"]).map((r) => r.code), ["8.9", "8.14", "Depth 8.9", "Signal Finder", "Slip 8.9"], "The Climb, Depth Finder, then Signal Finder, then Spot the Slip");
assert.equal(climbOf(null, ["Avery"]).size, 0); assert.deepEqual(climbClass(new Map(), []), []);
console.log("climb view: all checks pass");

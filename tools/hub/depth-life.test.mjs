// The Depth Finder's animals and places (js/depthLife.js, js/depthPlaces.js): every entry whole, short and in order. node tools/hub/depth-life.test.mjs [show]
import assert from "node:assert/strict";
import { LIFE } from "../../js/depthLife.js";
import { PLACES } from "../../js/depthPlaces.js";
import { MARKS } from "../../js/depthCore.js";
// The aim is something about every 1,600 ft. Below the abyss confirmed records are thin, and the widest hole (dumbo octopus
// to deep-sea prawn) is 2,447 ft, about two screens. A true depth beats a filled gap, so the limit is 2,500.
const FLOOR = 35876, GAP = 2500, ids = new Set();
let last = 0, wide = 0, after = "";
for (const e of LIFE) {
    for (const k of ["id", "name", "fact", "src"]) assert.ok(typeof e[k] === "string" && e[k].trim(), (e.id || "?") + " has " + k);
    assert.ok(e.kind === "animal" || e.kind === "place", e.id + " kind");
    assert.ok(e.w > 0, e.id + " has a width");
    assert.ok(!ids.has(e.id), e.id + " is used twice"); ids.add(e.id);
    assert.ok(e.fact.length < 90, e.id + " fact is " + e.fact.length + " characters");
    assert.ok(!/[—–]/.test(e.name + e.fact), e.id + " has a long dash");
    assert.ok(Number.isInteger(e.ft) && e.ft > 0 && e.ft <= FLOOR, e.id + " depth " + e.ft);
    assert.ok(e.ft >= last, e.id + " is out of order");
    if (e.ft - last > wide) { wide = e.ft - last; after = e.id; }
    last = e.ft;
}
assert.ok(PLACES.every((p) => ids.has(p.id)), "every place is in LIFE");
assert.ok(wide <= GAP, "nothing to meet for " + wide + " ft before " + after);
assert.ok(FLOOR - last <= GAP, "nothing near the bottom");
// a mark drawn on the dive agrees with the thing met beside it (marks are rounded)
for (const [mark, id] of [["Grand Canyon deep", "p-canyon"], ["Titanic wreck", "p-titanic"], ["Deepest fish filmed", "snailfish"]]) assert.ok(Math.abs(MARKS.find((m) => m[0] === mark)[1] - LIFE.find((e) => e.id === id).ft) <= 100, mark + " matches " + id);
if (process.argv[2]) for (const e of LIFE) console.log(String(e.ft).padStart(6), e.name + ": " + e.fact);
console.log("depth life: " + LIFE.length + " to meet, widest gap " + wide + " ft, all sound");

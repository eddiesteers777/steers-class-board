// Dec 11: the students' order on an assignment's results (js/asgSort.js)
import assert from "node:assert/strict";
import { sortRows, okSort } from "../../js/asgSort.js";
const rows = [{ nm: "Cal T.", g: 0.5 }, { nm: "Ava S.", g: null }, { nm: "Ben R.", g: 0.9 }, { nm: "ava B.", g: 0.5 }, { nm: "Dee", g: 0.2 }];
const run = (how) => sortRows(rows, how, (r) => r.nm, (r) => r.g).map((r) => r.nm).join(", ");
assert.equal(run("roster"), "Cal T., Ava S., Ben R., ava B., Dee");
assert.equal(run("first"), "ava B., Ava S., Ben R., Cal T., Dee");
assert.equal(run("last"), "Dee, ava B., Ben R., Ava S., Cal T.", "last initial; no initial first");
assert.equal(run("low"), "Dee, ava B., Cal T., Ben R., Ava S.", "lowest first, ties by first name, not started last");
assert.equal(run("high"), "Ben R., ava B., Cal T., Dee, Ava S.", "highest first, not started last");
assert.equal(okSort("nope"), "roster"); assert.equal(okSort("low"), "low");
assert.deepEqual(rows.map((r) => r.nm), ["Cal T.", "Ava S.", "Ben R.", "ava B.", "Dee"], "the input is not changed");
console.log("sort tests passed");

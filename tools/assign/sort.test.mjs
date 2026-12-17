// Dec 11: the students' order on an assignment's results (js/asgSort.js)
import assert from "node:assert/strict";
import { sortRows, okSort, sortsFor, sortNow, SORTS } from "../../js/asgSort.js";
const rows = [{ nm: "Cal T.", g: 0.5 }, { nm: "Ava S.", g: null }, { nm: "Ben R.", g: 0.9 }, { nm: "ava B.", g: 0.5 }, { nm: "Dee", g: 0.2 }];
const run = (how) => sortRows(rows, how, (r) => r.nm, (r) => r.g).map((r) => r.nm).join(", ");
assert.equal(run("roster"), "Cal T., Ava S., Ben R., ava B., Dee");
assert.equal(run("first"), "ava B., Ava S., Ben R., Cal T., Dee");
assert.equal(run("last"), "Dee, ava B., Ben R., Ava S., Cal T.", "last initial; no initial first");
assert.equal(run("low"), "Dee, ava B., Cal T., Ben R., Ava S.", "lowest first, ties by first name, not started last");
assert.equal(run("high"), "Ben R., ava B., Cal T., Dee, Ava S.", "highest first, not started last");
assert.equal(okSort("nope"), "roster"); assert.equal(okSort("low"), "low");
assert.deepEqual(rows.map((r) => r.nm), ["Cal T.", "Ava S.", "Ben R.", "ava B.", "Dee"], "the input is not changed");
// Dec 17: "PowerSchool order" is its own choice, listed only for a period with one saved; picked on a period with none it is Roster order
assert.equal(okSort("file"), "file");
assert.deepEqual(sortsFor(false).map(([k]) => k), ["roster", "first", "last", "low", "high"]);
assert.deepEqual(sortsFor(true).map(([k]) => k), ["roster", "file", "first", "last", "low", "high"]);
assert.equal(SORTS.find(([k]) => k === "roster")[1], "Roster order"); assert.equal(SORTS.find(([k]) => k === "file")[1], "PowerSchool order");
assert.equal(sortNow("file", false), "roster"); assert.equal(sortNow("file", true), "file"); assert.equal(sortNow("low", false), "low"); assert.equal(sortNow(null, true), "roster");
console.log("sort tests passed");

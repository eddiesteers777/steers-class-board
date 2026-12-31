// Names in a score file: node tools/grades/file-names.test.mjs (no browser, no network). Made-up names only.
import assert from "node:assert/strict";
import { findStudent, matchNames, savedNames, placeRows, ownRecord, unclear, everyone, whyText } from "../../js/fileNames.js";

const find = (n, r) => { const f = findStudent(n, r); return [f.i, f.why]; };
const R = ["Ava", "Ben", "Cal"];
// full names in every shape a gradebook writes them
for (const n of ["Rivera, Ava", "Ava Rivera", "RIVERA, AVA", "Rivera, Ava Marie", "Ava Marie Rivera", "Rivera Lopez, Ava", "Rivera Jr., Ava", "Ava Rivera Jr.", "Ava Rivera, Jr.", "Rivera, Ava M.", "Ava R.", "ava r"]) assert.deepEqual(find(n, R), [0, "first"], n);
assert.deepEqual(find("Ava", R), [0, ""]); assert.deepEqual(find("#2", R), [1, ""]); assert.deepEqual(find("#9", R), [-1, "none"]);
assert.deepEqual(find("Pretend, Zed", R), [-1, "none"]); assert.deepEqual(find("", R), [-1, "none"]); assert.deepEqual(find("Ava Rivera", []), [-1, "none"]);
assert.deepEqual(find("Rivera, Ben", ["Ben", "Rivera"]), [0, "first"], "a last name that is another student's first name");

// more than one student could be it: never guessed
assert.deepEqual(find("Ava Rivera", ["Ava", "Ava S."]), [-1, "many"], "two Avas in the class");
assert.deepEqual(find("Ava Smith", ["Ava", "Ava S."]), [1, ""], "the last initial says which");
assert.deepEqual(find("Ava Jones", ["Ava", "Ava S."]), [-1, "many"], "one Ava left, but two in the class: the teacher picks");
assert.deepEqual(find("Layla Smith", ["Layla", "Lay"]), [-1, "many"], "the teacher's short name for the second Layla");
assert.deepEqual(find("Layla Smith", ["Lay", "Ben"]), [-1, "many"]); assert.deepEqual(findStudent("Layla Smith", ["Ben", "Lay"]).could, [1], "offered, not guessed");
assert.deepEqual(find("Mary Ann Jones", ["Mary Ann", "Cal"]), [0, "first"]); assert.deepEqual(find("Jones, Mary", ["Mary Ann", "Cal"]), [-1, "many"]);
assert.deepEqual(find("Mary Ann Jones", ["Mary", "Mary Ann"]), [-1, "many"]);

// rosters that still have last initials work as before
const O = ["Ava R.", "Ava S.", "Ben T."];
assert.deepEqual(find("Rivera, Ava", O), [0, ""]); assert.deepEqual(find("Ava Smith", O), [1, ""]); assert.deepEqual(find("Ava Jones", O), [-1, "none"]);
assert.deepEqual(find("Ava", O), [-1, "many"]); assert.deepEqual(find("Ben", O), [2, ""]); assert.deepEqual(find("Ben Adams", O), [-1, "none"]);
assert.deepEqual(find("José Núñez", ["José"]), [0, "first"]); assert.deepEqual(find("D’Andre Hill", ["D'Andre"]), [0, "first"]);

// a whole file
let m = matchNames(["Rivera, Ava", "Tate, Ben", "Pretend, Zed"], R);
assert.deepEqual(m.map, [0, 1, -1]); assert.deepEqual(m.misses, [2]); assert.deepEqual(m.first, [0, 1]);
m = matchNames(["Rivera, Ava", "Stone, Ava"], R); assert.deepEqual(m.map, [-1, -1], "two names for one Ava: neither"); assert.deepEqual(m.why, ["two", "two"]); assert.deepEqual(m.first, []);
m = matchNames(["Rivera, Ava", "Stone, Ava"], R, { 0: 0 }); assert.deepEqual(m.map, [0, -1], "the teacher's pick wins"); assert.deepEqual(m.misses, [1]);
m = matchNames(["Rivera, Ava", "Stone, Ava"], R, { 0: 0, 1: -1 }); assert.deepEqual(m.misses, []);
m = matchNames(["Rivera, Ava", "Rivera, Ava"], R); assert.deepEqual(m.map, [-1, -1]);
m = matchNames(["Rivera, Ava", "rivera, ava "], R, {}, { sameOk: true }); assert.deepEqual(m.map, [0, 0], "one student with two rows");
m = matchNames(["Rivera, Ava", "Stone, Ava"], R, {}, { sameOk: true }); assert.deepEqual(m.map, [-1, -1]);
assert.match(whyText("Ava Stone", "two", "1st"), /same student/); assert.match(whyText("Ava Stone", "many", "1st"), /Pick which one/); assert.match(whyText("Zed", "none", "1st"), /isn't on your 1st period roster/);

// no roster yet: first names only, an initial only where one repeats
assert.deepEqual(savedNames(["Rivera, Ava", "Stone, Ava", "Ben Tate", "Ben Tate"]), ["Ava R.", "Ava S.", "Ben", "Ben"]);

// a school file that covers every class: 2nd and 5th both have a Tim
const RS = { "2nd": ["Tim", "Ava"], "5th": ["Tim", "Lay", "Layla"], "6th": ["Gia"] };
let p = placeRows([{ nm: "Tim H." }, { nm: "Ava R." }, { nm: "Gia" }, { nm: "Zed P." }, { nm: "Layla S." }], RS);
assert.deepEqual(p[0], { ask: [{ per: "2nd", nm: "Tim" }, { per: "5th", nm: "Tim" }] }); assert.deepEqual(p[1], { per: "2nd", nm: "Ava" }); assert.deepEqual(p[2], { per: "6th", nm: "Gia" });
assert.deepEqual(p[3], { off: true }); assert.deepEqual(p[4].ask.map((x) => x.nm), ["Lay", "Layla"]);
p = placeRows([{ nm: "Tim H." }, { nm: "Tim D." }], RS, { 0: "2nd|Tim", 1: "" }); assert.deepEqual(p, [{ per: "2nd", nm: "Tim" }, { out: true }]);
p = placeRows([{ nm: "Tim H.", per: "2nd" }, { nm: "Tim D.", per: "5th" }, { nm: "Gia L.", per: "2nd" }], RS); assert.deepEqual(p, [{ per: "2nd", nm: "Tim" }, { per: "5th", nm: "Tim" }, { per: "6th", nm: "Gia" }], "the file's class first, then a student who changed classes");
p = placeRows([{ nm: "Ava R." }, { nm: "Ava S." }], RS); assert.deepEqual(p, [{ ask: [{ per: "2nd", nm: "Ava" }] }, { ask: [{ per: "2nd", nm: "Ava" }] }], "two rows for one Ava: ask");
p = placeRows([{ nm: "Ava R." }, { nm: "Ava S." }], RS, { 0: "2nd|Ava" }); assert.deepEqual(p, [{ per: "2nd", nm: "Ava" }, { ask: [{ per: "2nd", nm: "Ava" }] }]);
assert.equal(everyone(RS).length, 6);

// whose record: never another student's
const two = [{ nm: "Tim", per: "2nd", v: 1 }, { nm: "Tim", per: "5th", v: 2 }];
assert.equal(ownRecord(two, "Tim", "2nd", RS).v, 1); assert.equal(ownRecord(two, "Tim", "5th", RS).v, 2);
const old = [{ nm: "Tim", v: 1 }, { nm: "Tim", v: 2 }, { nm: "Ava", v: 3 }];   // saved before today, no class on it
assert.equal(ownRecord(old, "Tim", "5th", RS), null); assert.equal(unclear(old, "Tim", "5th", RS), true); assert.equal(ownRecord(old, "Ava", "2nd", RS).v, 3); assert.equal(unclear(old, "Ava", "2nd", RS), false);
assert.equal(ownRecord([{ nm: "Tim", v: 1 }], "Tim", "5th", RS), null, "one record, two Tims: can't tell"); assert.equal(ownRecord([{ nm: "Tim", per: "2nd", v: 1 }], "Tim", "5th", RS), null);
assert.equal(unclear([{ nm: "Tim", per: "2nd" }], "Tim", "5th", RS), false, "the other Tim's record is known, this one just has none");
assert.equal(ownRecord([{ nm: "Ava", per: "2nd", v: 4 }], "Ava", "6th", { "2nd": ["Tim"], "6th": ["Ava"] }).v, 4, "a student who changed classes");
assert.equal(ownRecord([{ nm: "Zed", off: true, v: 9 }], "Zed", "2nd", { "2nd": ["Zed"] }), null, "a student who wasn't on a roster is never handed to a new one"); assert.equal(ownRecord(null, "Tim", "2nd", RS), null);
console.log("file names: all checks passed");

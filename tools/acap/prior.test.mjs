// Last spring's ACAP scores (school data) check: node tools/acap/prior.test.mjs (no browser, no network). Made-up names only.
import * as A from "../../js/acapPrior.js";
import assert from "node:assert/strict";

const file = { doc: { test: "ACAP Math 2026", cuts: { 2: 470, 3: 555, 4: 610 }, kids: [
    { nm: "Ava Q.", perf: 1, growth: 4, scale: 468, quadrant: "improving", bubble: { dir: "below", cut: 470, pts: 2, to: 2 }, section: "21", extra: "dropped" },
    { nm: "Ben Q.", perf: 1, growth: 1, scale: 300, quadrant: "needSupport", bubble: null },
    { nm: "Cal Q.", perf: 3, growth: 4, scale: 559, quadrant: "star", bubble: { dir: "above", cut: 555, pts: 4, to: 2 } },
    { nm: "Dee Q.", perf: 1, growth: 3, scale: 484, quadrant: "improving", bubble: null },          // score says Level 2
    { nm: "Eli Q.", perf: 2, growth: 1, scale: 512, quadrant: "needSupport", bubble: "unknown" },
    { nm: "Fay Q.", perf: 1, growth: null, scale: 458, quadrant: null, bubble: { dir: "below", cut: 470, pts: 12, to: 2 } },
    { nm: "Gus Quincy", perf: 2, growth: 2, scale: 500 },                                           // full name: refused
    { nm: "Ava Q.", perf: 2, growth: 2, scale: 500 },                                               // twice
    { nm: "Hal Q.", perf: 7, scale: 500 },                                                          // no level
    { nm: "Ivy Q.", perf: 1, growth: 2, scale: 430, quadrant: "needSupport", bubble: null },
] } };

const { doc, problems } = A.cleanImport(file);
assert.equal(doc.kids.length, 7);
assert.ok(!doc.kids.some((k) => k.nm === "Gus Quincy"), "full names never saved");
assert.ok(problems.some((p) => /first name and last initial/.test(p)));
assert.ok(problems.some((p) => /twice/.test(p)));
assert.ok(problems.some((p) => /Hal Q\..*performance level/.test(p)));
assert.equal(A.recOf(doc, "Ava Q.").extra, undefined, "unknown fields dropped");
assert.equal(A.recOf(doc, "Ava Q.").section, "21");
assert.equal(A.recOf(doc, "Dee Q.").check, true, "484 is above the 470 cut but Level 1: marked to check");
assert.equal(A.recOf(doc, "Ava Q.").check, undefined);
assert.equal(A.recOf(doc, "Cal Q.").check, undefined, "559 is Level 3: fine");
assert.ok(problems.some((p) => /1 score sits/.test(p)));
assert.equal(A.cleanImport({}).doc, null);
assert.equal(A.cleanImport({ kids: [{ nm: "Jo Smith", perf: 1 }] }).doc, null);

assert.equal(A.levelOfScale(470, doc.cuts), 2); assert.equal(A.levelOfScale(469, doc.cuts), 1);
assert.equal(A.levelOfScale(555, doc.cuts), 3); assert.equal(A.levelOfScale(610, doc.cuts), 4);
assert.equal(A.levelOfScale(500, {}), null);

assert.equal(A.bubbleWord(A.recOf(doc, "Ava Q.").bubble), "2 below Level 2");
assert.equal(A.bubbleWord(A.recOf(doc, "Cal Q.").bubble), "4 above the Level 3 cut");
assert.equal(A.bubbleWord("unknown"), "");
assert.equal(A.lineFor(doc, A.recOf(doc, "Ava Q.")), "ACAP Math 2026: Level 1 · growth Level 4 · score 468 · 2 below Level 2");
assert.equal(A.lineFor(doc, A.recOf(doc, "Fay Q.")), "ACAP Math 2026: Level 1 · score 458 · 12 below Level 2");
assert.match(A.lineFor(doc, A.recOf(doc, "Dee Q.")), /484 \(check on the dashboard\)/);

const v = A.periodView(doc, ["Ava Q.", "Ben Q.", "Cal Q.", "Dee Q.", "Eli Q.", "Fay Q.", "Ivy Q.", "New Q."], ["Ivy Q."]);
assert.deepEqual(v.none, ["New Q."]);
assert.deepEqual(v.levels, [5, 1, 1, 0]);
assert.equal(v.quads.needSupport, 3); assert.equal(v.quads.star, 1);
assert.deepEqual(v.bubbles.map((k) => k.nm), ["Ava Q.", "Fay Q.", "Cal Q."], "below the cut first, closest first, then above");
assert.deepEqual(v.unknown, ["Eli Q."]);
assert.deepEqual(v.consider, ["Ben Q."], "Level 1 + need support, not already placed (Ivy is placed), Level 2 never");
// Dec 31: the file's names go to the rosters' first names (js/fileNames.js)
assert.deepEqual(A.placeDoc(doc, { "1st": ["Ava Q.", "Ben Q."], "2nd": ["Cal Q.", "Dee Q.", "Eli Q.", "Fay Q."] }).off, ["Ivy"], "on no roster");
{
    const RS = { "1st": ["Ava", "Ben", "Mary Ann"], "2nd": ["Cal", "Dee"], "5th": ["Cal"] };
    const f = A.cleanImport({ kids: [{ nm: "Ava Q.", perf: 1 }, { nm: "Ben", perf: 2 }, { nm: "Cal Q.", perf: 3, scale: 559, section: "21" }, { nm: "Mary Ann", perf: 2 }, { nm: "Gus Quincy", perf: 2 }, { nm: "Zed Q.", perf: 4 }, { nm: "José R.", perf: 1 }] }, new Set(Object.values(RS).flat()));
    assert.deepEqual(f.doc.kids.map((k) => k.nm), ["Ava Q.", "Ben", "Cal Q.", "Mary Ann", "Zed Q.", "José R."], "a first name alone is fine; a full name still isn't");
    const at = A.placeDoc(f.doc, RS);
    assert.deepEqual(at.asks, [{ k: 2, could: [{ per: "2nd", nm: "Cal" }, { per: "5th", nm: "Cal" }], label: "Cal Q. (Level 3, score 559, section 21)" }]);
    assert.ok(!at.doc.kids.some((k) => k.nm === "Cal"), "left out until the teacher picks"); assert.deepEqual(at.off, ["Zed", "José"]);
    assert.ok(!JSON.stringify(at.doc).match(/[A-Z]\./), "no last initial saved");
    const done = A.placeDoc(f.doc, RS, { 2: "5th|Cal" }).doc;
    assert.equal(A.recOf(done, "Cal", "5th", RS).perf, 3); assert.equal(A.recOf(done, "Cal", "2nd", RS), null, "the other Cal never gets this score");
    assert.equal(A.recOf(done, "Zed", "1st", { "1st": ["Zed"] }), null);
    // a file saved before today: two students now share a first name, so neither score is shown
    const old = { kids: [{ nm: "Cal", perf: 3 }, { nm: "Cal", perf: 1 }, { nm: "Ava", perf: 2 }] }, w = A.periodView(old, RS["2nd"], [], "2nd", RS);
    assert.deepEqual(w.twins, ["Cal"]); assert.deepEqual(w.none, ["Dee"]); assert.deepEqual(w.have, []); assert.equal(A.recOf(old, "Ava", "1st", RS).perf, 2);
}

console.log("acap prior: all passed");

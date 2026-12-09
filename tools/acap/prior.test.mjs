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
assert.deepEqual(A.offRoster(doc, { "1st": ["Ava Q.", "Ben Q."], "2nd": ["Cal Q.", "Dee Q.", "Eli Q.", "Fay Q."] }), ["Ivy Q."]);

console.log("acap prior: all passed");

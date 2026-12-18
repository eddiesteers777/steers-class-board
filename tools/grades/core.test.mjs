// Grades rules check: node tools/grades/core.test.mjs (no browser, no network). Made-up names and scores only.
import * as G from "../../js/gradeCore.js";
import assert from "node:assert/strict";
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, (m || "") + ": " + a + " vs " + b);
const terms = [{ n: 1, start: "2026-08-13", end: "2026-10-09" }, { n: 2, start: "2026-10-14", end: "2026-12-18" }, { n: 3, start: "2027-01-05", end: "2027-03-05" }];
assert.equal(G.termOf("2026-11-19", terms), 2); assert.equal(G.termOf("2026-10-12", terms), 1); assert.equal(G.termOf("2027-01-05", terms), 3);

const setup = G.cleanSetup(null);
assert.equal(setup.cats.length, 3); assert.equal(G.weighted(setup), false);
assert.equal(G.letter(0.8995, setup.scale), "A"); assert.equal(G.letter(0.899, setup.scale), "B"); assert.equal(G.letter(0.42, setup.scale), "F"); assert.equal(G.letter(null, setup.scale), "");

const roster = ["Ava R.", "Ben S.", "Cora D.", "Dev P."];
const asg = new Map([["a1", { id: "a1", res: { rows: [
    { per: "1st", ni: 0, nm: "Ava R.", s: 1, g: 0.7, c: 1, fx: 0.85 },
    { per: "1st", ni: 1, nm: "Ben S.", s: 1, g: 0.83, c: 1, fx: null },
    { per: "1st", ni: 2, nm: "Cora D.", s: 0, g: 0, c: 0, fx: null },
    { per: "2nd", ni: 0, nm: "Zed Q.", s: 1, g: 1, c: 1 } ] } }]]);
const imports = new Map([["i1", { id: "i1", source: "DeltaMath", rows: [{ s: "Ava Rodriguez", v: [1, 0.5] }, { s: "Ben S", v: [0.6, null] }, { s: "Nobody Here", v: [1] }] }]]);
const hand = new Map([["h1", { sc: { "1st|Ava R.": { p: 8 }, "1st|Ben S.": { x: "m" }, "1st|Cora D.": { x: "ex" }, "2nd|Ava R.": { p: 1 } } }],
    ["a1", { sc: { "1st|Ben S.": { p: 90 }, "1st|Dev P.": { x: "m" } } }]]);
const ctx = { asg, imports, hand };
const itA = G.makeItem({ title: "Unit 4 Test", date: "2026-11-12", cat: "qt", periods: ["1st", "2nd"], src: { k: "asg", id: "a1" } }, "a1");
const itD = G.makeItem({ title: "DeltaMath 4.2", date: "2026-11-10", cat: "cw", periods: ["1st"], src: { k: "data", ids: { "1st": "i1" } } }, "d1");
const itH = G.makeItem({ title: "HW 12", date: "2026-11-16", cat: "hw", pts: 10, periods: ["1st"], src: { k: "hand" } }, "h1");
assert.equal(itA.pts, 100); assert.equal(itH.pts, 10);

const cA = G.cellsFor(itA, "1st", roster, ctx);
near(cA.get(0).f, 0.85, "corrections after"); near(cA.get(0).before, 0.7, "before"); assert.equal(cA.get(0).c, 1);
assert.equal(cA.get(1).by, "hand"); assert.equal(cA.get(1).edited, true); near(cA.get(1).f, 0.9, "typed override");
assert.equal(cA.has(2), false, "not started = no score"); assert.equal(cA.get(3).x, "m");
// Dec 11 (bonus Phase 2): a test's bonus points ride along to the Gradebook cell; a typed score drops them
{ const ab = new Map([["b1", { id: "b1", res: { rows: [{ per: "1st", ni: 0, nm: "Ava R.", s: 1, g: 1, c: 1, fx: null, bx: 5 }, { per: "1st", ni: 1, nm: "Ben S.", s: 1, g: 0.5, c: 1, fx: null, bx: 5 }, { per: "1st", ni: 2, nm: "Cora D.", s: 1, g: 1, c: 1, fx: null }] } }]]);
  const itB = G.makeItem({ title: "Bonus quiz", date: "2026-12-11", cat: "qt", periods: ["1st"], src: { k: "asg", id: "b1" } }, "b1");
  const cB = G.cellsFor(itB, "1st", roster, { asg: ab, imports: new Map(), hand: new Map([["b1", { sc: { "1st|Ben S.": { p: 70 } } }]]) });
  assert.equal(cB.get(0).bx, 5); near(cB.get(0).f, 1, "capped grade"); assert.equal(cB.get(1).bx, 0, "typed over: no bonus note"); near(cB.get(1).f, 0.7, "typed"); assert.equal(cB.get(2).bx, 0); }
const cD = G.cellsFor(itD, "1st", roster, ctx);
near(cD.get(0).f, 0.75, "full name matched to roster, mean"); near(cD.get(1).f, 0.6, "blank column ignored"); assert.equal(cD.size, 2, "unmatched name dropped");
const cH = G.cellsFor(itH, "1st", roster, ctx);
near(cH.get(0).f, 0.8); assert.equal(cH.get(1).x, "m"); assert.equal(cH.get(2).x, "ex");

// total points (no weights): Ava 85 + 75 + 8 of 210
const T = G.gradeTable([itA, itD, itH], "1st", roster, ctx, setup, 2, terms);
assert.deepEqual(T.cols.map((c) => c.item.id), ["h1", "a1", "d1"], "newest first");
near(T.rows[0].grade.v, (85 + 75 + 8) / 210, "Ava total points");
// Ben: 90 + 60 + missing 0 of 210
near(T.rows[1].grade.v, (90 + 60) / 210, "Ben missing counts 0"); assert.equal(T.rows[1].grade.missing, 1);
// Cora: excused, nothing else: no grade
assert.equal(T.rows[2].grade.v, null);
// Dev: only missing on the test -> 0
near(T.rows[3].grade.v, 0);
// missing as blank
const blank = G.cleanSetup({ missing: "blank" });
assert.equal(G.gradeTable([itA, itD, itH], "1st", roster, ctx, blank, 2, terms).rows[3].grade.v, null);
// weighted: qt 50, cw 30, hw 20
const w = G.cleanSetup({ cats: [{ id: "hw", name: "Homework", w: 20 }, { id: "cw", name: "Class Work", w: 30 }, { id: "qt", name: "Quizzes & Tests", w: 50 }] });
const TW = G.gradeTable([itA, itD, itH], "1st", roster, ctx, w, 2, terms);
near(TW.rows[0].grade.v, 0.5 * 0.85 + 0.3 * 0.75 + 0.2 * 0.8, "Ava weighted");
// a category with nothing graded shares out its weight: Dev has only qt (0) -> 0; Cora has none
near(TW.rows[1].grade.v, 0.5 * 0.9 + 0.3 * 0.6 + 0.2 * 0, "Ben weighted");
const onlyCW = G.gradeOf([{ item: itD, cell: cD.get(0) }], w); near(onlyCW.v, 0.75, "renormalized");
// not-counted item
const off = Object.assign({}, itH, { off: true });
near(G.gradeTable([itA, itD, off], "1st", roster, ctx, setup, 2, terms).rows[0].grade.v, (85 + 75) / 200);
// other period / other term
assert.equal(G.gradeTable([itA, itD, itH], "2nd", roster, ctx, setup, 2, terms).cols.length, 1);
assert.equal(G.gradeTable([itA, itD, itH], "1st", roster, ctx, setup, 1, terms).cols.length, 0);
// class averages per column
near(T.cols[1].avg, (0.85 + 0.9) / 2, "test class average");
// a score arriving clears missing
const h2 = new Map([["h1", { sc: { "1st|Ben S.": { p: 7, x: "m" } } }]]);
assert.equal(G.cellsFor(itH, "1st", roster, { hand: h2 }).get(1).x, "");
// trajectory
const tr = G.trajectory([itA, itD, itH], (it) => G.cellsFor(it, "1st", roster, ctx).get(0) || null, setup);
assert.deepEqual(tr.map((p) => p.d), ["2026-11-10", "2026-11-12", "2026-11-16"]); near(tr[0].v, 0.75);
// CSV: oldest first, points, M / EX, no full names
const csv = G.tableCsv(T, setup).split("\n");
assert.ok(csv[0].startsWith('"Student","Term grade %","Letter","DeltaMath 4.2'));
assert.ok(csv[2].includes(",M"), csv[2]); assert.ok(csv[3].includes("EX")); assert.ok(!csv.join().includes("Rodriguez"));
// candidates
const cands = G.candidates([{ id: "a1", title: "Unit 4 Test", type: "test", periods: ["1st"], at: 1 }, { id: "a2", title: "Slope practice", type: "practice", periods: ["1st"], at: 2 }, { id: "a3", type: "fix", title: "x" }, { id: "a4", status: "draft", title: "y" }],
    [{ id: "i1", title: "DeltaMath 4.2", date: "2026-11-10", period: "1st" }, { id: "i2", title: "Magma Quiz 3", date: "2026-11-11", period: "1st" }, { id: "i3", title: "Magma Quiz 3", date: "2026-11-11", period: "2nd" }, { id: "x", title: "Assignment: T", source: "Assignment", period: "1st" }],
    [itA, itD], ["asg:a9"], setup);
assert.deepEqual(cands.map((c) => c.title), ["Magma Quiz 3", "Slope practice"]);
assert.deepEqual(cands[0].src.ids, { "1st": "i2", "2nd": "i3" }); assert.equal(cands[0].cat, "qt"); assert.equal(cands[1].cat, "cw");
// Dec 6: a column picked in the builder wins; one the setup doesn't have falls back to the guess
const picked = G.candidates([{ id: "b1", title: "Slope practice", type: "practice", periods: ["1st"], at: 1, cat: "hw" }, { id: "b2", title: "Unit test", type: "test", periods: ["1st"], at: 2, cat: "gone" }], [], [], [], setup);
assert.equal(picked.find((c) => c.title === "Slope practice").cat, "hw"); assert.equal(picked.find((c) => c.title === "Unit test").cat, "qt");
// Dec 6: work in Deleted is not offered to the Gradebook
assert.equal(G.candidates([{ id: "d1", title: "Gone", type: "practice", periods: ["1st"], at: 1, status: "closed", del: 5 }], [], [], [], setup).length, 0);
// typed scores
assert.equal(G.parseScore("8", 10), 8); assert.equal(G.parseScore("85%", 10), 8.5); assert.equal(G.parseScore("4/5", 10), 8); assert.equal(G.parseScore("", 10), null); assert.equal(G.parseScore("abc", 10), null);
console.log("grades core: all checks passed");

// ---------- Dec 15: scale to the top score ----------
{
    const asg2 = new Map([["s1", { id: "s1", res: { rows: [
        { per: "1st", ni: 0, nm: "Ava R.", s: 1, g: 0.8, c: 1, fx: null },
        { per: "1st", ni: 1, nm: "Ben S.", s: 1, g: 0.6, c: 1, fx: 0.7 },
        { per: "1st", ni: 2, nm: "Cora D.", s: 1, g: 0.4, c: 1, fx: 0.9 },
        { per: "2nd", ni: 0, nm: "Ava R.", s: 1, g: 0.5, c: 1 } ] } }]]);
    const c2 = { asg: asg2, imports: new Map(), hand: new Map([["s1", { sc: { "1st|Dev P.": { x: "m" } } }]]) };
    const it = G.makeItem({ title: "Unit 5 Test", date: "2026-12-10", cat: "qt", periods: ["1st", "2nd"], src: { k: "asg", id: "s1" } }, "s1");
    const t = G.topScore(it, "1st", roster, c2);
    near(t.top, 0.8, "top uses first try (Cora's 90% after corrections does not count)"); assert.equal(t.i, 0);
    assert.equal(G.scaleOf(it, "1st"), null, "off by default");
    it.scl = { "1st": { top: t.top, at: 1 } };
    const s = G.cellsFor(it, "1st", roster, c2);
    near(s.get(0).f, 1, "top becomes 100%"); near(s.get(0).raw, 0.8, "raw kept");
    near(s.get(1).f, 0.875, "0.7 after corrections / 0.8"); near(s.get(1).raw, 0.7);
    near(s.get(2).f, 1, "capped at 100%");
    assert.equal(s.get(3).f, null, "missing stays missing"); assert.equal(s.get(3).raw, undefined);
    const g = G.gradeOf([{ item: it, cell: s.get(3) }], setup); near(g.v, 0, "missing still 0");
    near(G.cellsFor(it, "2nd", roster, c2).get(0).f, 0.5, "other period untouched");
    assert.equal(G.topScore(it, "1st", roster, c2).top, 0.8, "topScore reads raw even while scaled");
    assert.equal(G.scaleOf(Object.assign({}, it, { xc: true }), "1st"), null, "extra credit never scaled");
    assert.equal(G.scaleOf(Object.assign({}, it, { scl: { "1st": { top: 1 } } }), "1st"), null, "top 100% = nothing to do");
    assert.equal(G.scaleBy(0.8), 1.25);
    delete it.scl; near(G.cellsFor(it, "1st", roster, c2).get(1).f, 0.7, "undo gives raw back");
}
console.log("scaling checks passed");

// Mastery replacements require an existing quiz score and the test's first, unscaled score.
{
    const quiz = { id: "q", pts: 100, std: "8.11", src: { k: "hand" }, scl: null };
    const test = { id: "t", pts: 100, src: { k: "asg", id: "t" }, scl: { "1st": { top: 0.8 } } };
    const c = { hand: new Map([["q", { sc: { "1st|Ava R.": { p: 50 }, "1st|Ben S.": { x: "m" }, "1st|Cora D.": { p: 20, x: "ex" }, "1st|Dev P.": { p: 90 } } }]]),
        asg: new Map([["t", { skills: [{ std: "8.11" }], res: { rows: roster.map((nm, ni) => ({ per: "1st", ni, nm, s: 1, g: 0.75, fx: 0.95 })) } }]]) };
    assert.deepEqual(G.overlapStandards(quiz, test, c, "1st"), ["8.11"]);
    const candidates = G.replacementCandidates(quiz, test, "1st", roster, c);
    assert.deepEqual(candidates, [{ name: "Ava R.", quiz: 0.5, test: 0.75, value: 0.75 }]);
    const key = G.keyOf("1st", "Ava R."), records = G.applyReplacement({}, key, candidates[0], "t");
    const withReplacement = { ...c, mastery: { q: records } };
    near(G.cellsFor(quiz, "1st", roster, withReplacement).get(0).f, 0.75);
    near(G.cellsFor(quiz, "1st", roster, withReplacement).get(0).replaced, 0.5);
    assert.equal(G.applyReplacement(records, key, { quiz: 0.5, value: 0.6 }, "t"), records, "never lower");
    assert.deepEqual(G.undoReplacement(records, key), {});
    near(G.cellsFor(quiz, "1st", roster, c).get(0).f, 0.5, "original untouched");
    const revisedTest = { ...withReplacement, asg: new Map([["t", { res: { rows: [{ per: "1st", ni: 0, nm: roster[0], s: 1, g: 0.6 }] } }]]) };
    near(G.cellsFor(quiz, "1st", roster, revisedTest).get(0).f, 0.75, "a later test edit does not silently change the approved score");
    const changed = { ...c, hand: new Map([["q", { sc: { [key]: { p: 90 } } }]]), mastery: { q: records } };
    near(G.cellsFor(quiz, "1st", roster, changed).get(0).f, 0.9, "a higher source score wins");
    const lowerCorrection = { ...c, asg: new Map([["t", { skills: [{ std: "8.11" }], res: { rows: [{ per: "1st", ni: 0, nm: roster[0], s: 1, g: 0.8, fx: 0.6 }] } }]]) };
    near(G.replacementCandidates(quiz, test, "1st", roster, lowerCorrection)[0].value, 0.8, "always use first score, even if correction is lower");
    lowerCorrection.asg.get("t").res.rows[0].g = null;
    assert.deepEqual(G.replacementCandidates(quiz, test, "1st", roster, lowerCorrection), [], "no known first score");
    assert.deepEqual(G.overlapStandards({ std: "8.10, 8.11", src: { k: "hand" } }, test, c, "1st"), ["8.11"]);
}

// Dec 17 (Eddie: roster order = the Rosters page, even after an edit): a saved assignment row goes by its name, not by
// the roster spot it was saved with, so moving names on the Rosters page never puts a score under the wrong student
{
    const R = ["Ana", "Ben", "Cora", "Dev"];
    assert.deepEqual(G.spotsOf([{ ni: 0, nm: "Ana" }, { ni: 1, nm: "Ben" }], R), [0, 1], "unchanged roster: same spots");
    assert.deepEqual(G.spotsOf([{ ni: 0, nm: "Dev" }, { ni: 3, nm: "Ana" }], R), [3, 0], "names moved: each goes to its name");
    assert.deepEqual(G.spotsOf([{ ni: 2, nm: "Zed" }, { ni: 3, nm: "Cora" }], R), [-1, 2], "a name taken off: no one gets that score; Cora moved up keeps hers");
    assert.deepEqual(G.spotsOf([{ ni: 1, nm: "Benny" }], R), [1], "renamed in place (nobody else's name there): its old spot");
    assert.deepEqual(G.spotsOf([{ ni: 1, nm: "Benny" }, { ni: 3, nm: "Ben" }], R), [-1, 1], "the old spot now has another saved row's name: not a guess");
    assert.deepEqual(G.spotsOf([{ ni: 0, nm: "Ava R." }], ["Ben", "Ava"], (n, r) => r.indexOf(n.split(" ")[0])), [1], "Ava R. saved before first names only: finds Ava");
    assert.deepEqual(G.spotsOf([{ ni: 2 }], R), [2], "an old row with no name keeps its spot");
    assert.deepEqual(G.spotsOf([{ ni: 0, nm: "Ana" }, { ni: 0, nm: "ana" }], R), [0, -1], "one student per spot");
    // the gradebook cell: the 1st period roster edited (Dev moved to the top, Fay added), scores stay with their names
    const moved = ["Dev P.", "Ava R.", "Fay K.", "Ben S.", "Cora D."], cM = G.cellsFor(itA, "1st", moved, ctx);
    near(cM.get(1).f, 0.85, "Ava's test (with corrections) under Ava"); near(cM.get(3).f, 0.9, "Ben's typed score under Ben"); assert.equal(cM.get(0).x, "m", "Dev's missing under Dev");
    assert.equal(cM.has(2), false, "Fay (new) has nothing"); assert.equal(cM.has(4), false, "Cora not started");
}
console.log("roster moves: scores follow the name");

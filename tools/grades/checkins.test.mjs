// Check-ins rules check: node tools/grades/checkins.test.mjs (no browser, no network). Made-up names and scores only.
import * as G from "../../js/gradeCore.js";
import * as C from "../../js/checkinCore.js";
import assert from "node:assert/strict";

const setup = G.cleanSetup(null);
assert.equal(C.passLine(setup), 0.6);
const it = (id, pts, extra) => Object.assign({ id, title: "Item " + id, date: "2026-11-1" + id.length, cat: "cw", pts, periods: ["1st"] }, extra || {});
const cell = (f, x) => ({ f, c: null, before: null, x: x || "", by: "hand", edited: false, n: "" });

// failing, with one missing item: 10/20 + missing 0/10 = 33%
const A = [{ item: it("a", 20), cell: cell(0.5) }, { item: it("bb", 10, { title: "HW 3" }), cell: cell(null, "m") }];
const fa = C.studentFacts("Ava R.", A, setup, []);
assert.equal(fa.grp, "fail"); assert.equal(fa.missing.length, 1); assert.equal(fa.missing[0].title, "HW 3");
assert.equal(fa.low.length, 1);   // 50% is under the passing line; a missing item is not a "low score"
assert.ok(Math.abs(fa.whatIf - (10 + 7) / 30) < 1e-9, "what-if fills missing work at 70%");

// close: 65%
const fb = C.studentFacts("Ben S.", [{ item: it("a", 100), cell: cell(0.65) }], setup, []);
assert.equal(fb.grp, "close"); assert.equal(fb.whatIf, null);
// passing with missing work (missing counted as blank: setup.missing = blank)
const blank = Object.assign({}, setup, { missing: "blank" });
const fc = C.studentFacts("Cora D.", [{ item: it("a", 100), cell: cell(0.9) }, { item: it("bb", 10), cell: cell(null, "m") }], blank, []);
assert.equal(fc.grp, "missing"); assert.equal(fc.whatIf, null, "blank missing does not lower the grade, so no what-if");
// improving since the last check-in
const fd = C.studentFacts("Dev P.", [{ item: it("a", 100), cell: cell(0.82) }], setup, [{ at: 1, d: "2026-11-01", v: 0.7 }]);
assert.equal(fd.grp, "up"); assert.equal(fd.since, 12);
assert.equal(C.toneFor("up"), "good"); assert.equal(C.toneFor("fail"), "concern");
// excused and extra credit never show as missing or low
const fe = C.studentFacts("Eli T.", [{ item: it("a", 100), cell: cell(0.95) }, { item: it("bb", 10), cell: cell(null, "ex") }, { item: it("ccc", 5, { xc: true }), cell: cell(null, "m") }], setup, []);
assert.equal(fe.grp, "ok"); assert.equal(fe.missing.length, 0);
// no grade yet
const ff = C.studentFacts("Fay U.", [], setup, []);
assert.equal(ff.grp, "ok"); assert.equal(ff.v, null);

// sort: failing first, lowest first
const list = [fd, fb, fa, fc, fe, ff].sort(C.sortFacts);
assert.deepEqual(list.map((x) => x.name), ["Ava R.", "Ben S.", "Cora D.", "Dev P.", "Eli T.", "Fay U."]);

// the draft: first name only, the teacher's own words, no student last initial
const d = C.draft(fa, { teacher: "Ms. Rivera", cls: "8th Grade", term: "2nd nine weeks", next: "Tutoring is Tuesday after school." });
assert.equal(d.subject, "Update on Ava's grade in 8th Grade"); assert.ok(d.body.includes("so far in the 2nd nine weeks"));
assert.ok(d.body.includes("This is Ms. Rivera, Ava's 8th Grade teacher."));
assert.ok(d.body.includes("Current grade: 33.3% (F)"));
assert.ok(d.body.includes("• HW 3 ("));
assert.ok(d.body.includes("the grade would be about 56.7%"));
assert.ok(d.body.includes("Tutoring is Tuesday after school."));
assert.ok(!d.body.includes("R."), "no last initial in the message");
assert.ok(d.body.trim().endsWith("Ms. Rivera"));
// no teacher name saved: no "This is" line and no sign-off
const d2 = C.draft(fb, { cls: "8th Grade", term: "2nd nine weeks", full: false });
assert.ok(!d2.body.includes("This is")); assert.ok(d2.body.includes("Current grade: 65% (D)"));
// good news
const d3 = C.draft(fd, { teacher: "Ms. Rivera", term: "2nd nine weeks" });
assert.ok(d3.subject.startsWith("Good news about Dev")); assert.ok(d3.body.includes("up 12 points since my last update on Nov 1"));
// mailto has no recipient
assert.ok(C.mailto(d).startsWith("mailto:?subject="));

// the log
let doc = C.addLog(null, "1st|Ava R.", { at: 5, d: "2026-12-12", term: 2, v: 0.33, tone: "concern" });
assert.equal(doc.log["1st|Ava R."].length, 1);
doc = C.undoLog(doc, "1st|Ava R."); assert.equal(doc.log["1st|Ava R."], undefined);
for (let i = 0; i < 20; i++) doc = C.addLog(doc, "k", { at: i + 1 }); assert.equal(doc.log.k.length, C.LOG_KEEP);
console.log("checkins rules: all passed");

// doing well (Dec 12): top letter, nothing missing, at least WELL_MIN graded items; good news draft with no tutoring line
{
    const its = ["w1", "w2", "w3"].map((t) => ({ item: it(t, 10), cell: cell(0.95) }));
    const fw = C.studentFacts("Gia L.", its, setup, []);
    assert.equal(fw.grp, "well");
    assert.equal(C.toneFor("well"), "good");
    const two = C.studentFacts("Hal M.", its.slice(0, 2), setup, []);
    assert.equal(two.grp, "ok", "too few graded items to call it doing well");
    const dw = C.draft(fw, { teacher: "Ms. Rivera", cls: "8th Grade", term: "2nd nine weeks", next: "Tutoring is Tuesday after school." });
    assert.equal(dw.subject, "Good news about Gia in 8th Grade");
    assert.ok(dw.body.includes("Gia has turned in every assignment so far."));
    assert.ok(!dw.body.includes("Tutoring"), "no tutoring line in good news");
    const order = [fw, C.studentFacts("Ike N.", [{ item: it("z", 10), cell: cell(0.75) }], setup, [])].sort(C.sortFacts).map((x) => x.grp);
    assert.deepEqual(order, ["well", "ok"]);
    console.log("checkins doing well: all passed");
}

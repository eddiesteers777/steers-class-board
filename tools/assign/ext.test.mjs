// A test given in another app: node tools/assign/ext.test.mjs (no browser, no network).
import * as E from "../../js/extTest.js";
import * as C from "../../js/assignCore.js";
import assert from "node:assert/strict";

// cells
assert.equal(E.cellOk("Correct"), 1); assert.equal(E.cellOk("correct after 2 attempts"), 1); assert.equal(E.cellOk("Incorrect"), 0);
assert.equal(E.cellOk("✓"), 1); assert.equal(E.cellOk("✗"), 0); assert.equal(E.cellOk(""), null); assert.equal(E.cellOk("—"), null);
assert.equal(E.cellOk("1"), 1); assert.equal(E.cellOk("0"), 0); assert.equal(E.cellOk("2", 2), 1); assert.equal(E.cellOk("1", 2), 0);
assert.equal(E.cellOk("1/1"), 1); assert.equal(E.cellOk("0/1"), 0); assert.equal(E.cellOk("100%"), 1); assert.equal(E.cellOk("50%"), 0);
assert.equal(E.cellOk("Not started"), null); assert.equal(E.cellOk("banana"), null);
// headers
assert.equal(E.headerQ("Problem 3"), 3); assert.equal(E.headerQ("Q12"), 12); assert.equal(E.headerQ("4"), 4); assert.equal(E.headerQ("#2"), 2);
assert.equal(E.headerQ("Score"), 0); assert.equal(E.headerQ("Total"), 0); assert.equal(E.headerQ("Problem 1 time"), 0);

// a report with title lines, full names, a score column and an average row
const rep = [["Unit 3 Test"], ["Exported Dec 10"], ["Student", "Score", "Problem 1", "Problem 2", "Problem 3", "Problem 4"],
    ["Avery Turner", "75%", "Correct", "Incorrect", "Correct", "Correct"],
    ["Turner, Blake", "25%", "Incorrect", "Incorrect", "", "Correct"],
    ["Class average", "50%", "", "", "", ""]];
const r = E.readReport(rep, 4);
assert.ok(r.ok, r.why); assert.equal(r.rows.length, 2); assert.deepEqual(r.cols.map((x) => x.q), [0, 1, 2, 3]);
assert.deepEqual(r.rows[0].ok, [1, 0, 1, 1]); assert.deepEqual(r.rows[1].ok, [0, 0, null, 1]); assert.equal(r.rows[1].nm, "Turner, Blake");
// first and last name columns, 1/0, a question the test doesn't have
const r2 = E.readReport(E.splitText("First Name,Last Name,Q1,Q2,Q3\nAvery,Turner,1,0,1\nBlake,Turner,0,1,1"), 2);
assert.ok(r2.ok); assert.equal(r2.rows[0].nm, "Avery Turner"); assert.deepEqual(r2.rows[0].ok, [1, 0]); assert.equal(r2.cols.length, 2);
// no numbered headers: columns right of the name, in order
const r3 = E.readReport([["Name", "a", "b"], ["Avery T.", "✓", "✗"]], 2); assert.ok(r3.ok); assert.deepEqual(r3.rows[0].ok, [1, 0]);
assert.equal(E.readReport([["x"]], 3).ok, false);

// as test entries: scored like a test taken here, and corrections get the missed questions with the printed problem
const sk = (k, pool, pin) => ({ k, name: "S" + k, std: "7." + k, w: 10, pin: pin == null ? -1 : pin, pool: pool.map(([q, a]) => ({ q, a })) });
const def = { id: "t", type: "test", code: "", periods: ["1st"], opts: {}, skills: [sk("a", [["1+1", "2"], ["2+2", "4"]], 1), sk("b", [["3+3", "6"]]), sk("c", [["5+5", "10"]])] };
assert.deepEqual(E.extPicks(def), [1, 0, 0]);
def.ext = { app: "Magma Math", i: E.extPicks(def), got: { "1st": { at: 5, rows: [{ ni: 0, nm: "Avery T.", ok: [1, 0, null] }, { ni: 1, nm: "Blake T.", ok: [1, 1, 1] }] } } };
assert.deepEqual(E.extSheet(def).map((x) => x.q), ["2+2", "3+3", "5+5"]);
const rows = C.scoreRows(def, C.joinEntries(E.extEntries(def), { "1st": ["Avery T.", "Blake T."] }));
assert.equal(rows.length, 2); assert.ok(rows.every((x) => x.done && x.started));
const av = rows.find((x) => x.ni === 0); assert.equal(Math.round(av.grade * 100), 33); assert.equal(Math.round(av.complete * 100), 67);
const who = C.missedByStudent(def, rows);
assert.deepEqual(Object.keys(who), ["1st|#0"]); assert.deepEqual(who["1st|#0"].q, [1, 2]); assert.deepEqual(who["1st|#0"].i, [0, 0]);
assert.ok(E.extEntries(def).every((e) => E.isExtId(e.id)));
assert.deepEqual(E.extProblemsMissing({ skills: [sk("a", [["1", "1"]]), { k: "z", pool: [] }] }), [2]);
// Magma Math's "Download Heatmap" (.xlsx, Dec 10 sample): blank A1 and B1, problems "1".."n" from C, 1 or 0 per problem,
// a blank row and two rows of formulas under it (they read as empty), names in A ("Student 1" when anonymized), B blank
const mh = [["", "", ...Array.from({ length: 6 }, (_, i) => String(i + 1))],
    ["Student 1", "", "1", "1", "0", "1", "1", "0", "", "", ""], ["Student 2", "", "1", "1", "1", "1", "1", "1"], ["Ava Rivera", "", "0", "1", "1", "1", "0", "0"]];
const m = E.readReport(mh, 5);
assert.ok(m.ok, m.why); assert.deepEqual(m.nameCols, [0]); assert.equal(m.rows.length, 3); assert.equal(m.cols.length, 5);
assert.deepEqual(m.rows[0].ok, [1, 1, 0, 1, 1]); assert.deepEqual(m.rows[2].ok, [0, 1, 1, 1, 0]); assert.equal(m.rows[2].nm, "Ava Rivera"); assert.equal(m.unread, 0);
// partial credit, and a first/last split across A and B
const m2 = E.readReport([["", "", "1", "2"], ["Ava", "Rivera", "1", "0.5"], ["Ben", "Shaw", "0", "1"]], 2);
assert.deepEqual(m2.nameCols, [0, 1]); assert.equal(m2.rows[0].nm, "Ava Rivera"); assert.deepEqual(m2.rows[0].ok, [1, 0]);
// Dec 10: a test taken here with paper copies for some students (def.pp): the paper row stands in for the device
{
    const t = { id: "m", type: "test", code: "ABC123", periods: ["1st"], due: 1000, late: [], opts: { late: [] }, skills: [sk("a", [["1+1", "2"], ["2+2", "4"]]), sk("b", [["3+3", "6"]])] };
    assert.equal(E.hasPaperSome(t), false); assert.equal(E.canPaperSome(t), true); assert.deepEqual(E.extEntries(t), []);
    assert.equal(E.canPaperSome(Object.assign({}, t, { only: { per: "1st" } })), false); assert.equal(E.canPaperSome(Object.assign({}, t, { type: "practice" })), false);
    assert.deepEqual(E.paperUnprintable(t), []);
    assert.deepEqual(E.paperUnprintable({ skills: [sk("a", [["1", "1"]]), { k: "f", pool: [{ q: "x", a: "1" }], gen: [{}], mix: "fresh", pin: -1 }, { k: "z", pool: [] }] }), [2, 3]);
    t.pp = { i: [0, 0], got: { "1st": { at: 99999, rows: [{ ni: 1, nm: "Blake T.", ok: [0, 1], y: ["B", "A"] }] } } };
    assert.ok(E.hasPaperSome(t)); assert.equal(E.paperOf(t), t.pp); assert.deepEqual([...E.paperKeys(t)], ["1st|1"]);
    const pe = E.extEntries(t); assert.equal(pe.length, 1); assert.ok(E.isExtId(pe[0].id));
    assert.equal(pe[0].data.ans[0].y, E.MISS_PAPER); assert.equal(pe[0].data.ans[1].y, "6"); assert.equal(pe[0].data.ans[0].at, 0);   // never late
    // the device entry for Blake is dropped by the results page (paperKeys); Avery stays on her device
    const devs = [{ id: "u1", data: { per: "1st", ni: 0, ans: { 0: { i: 1, y: "4", at: 500 }, 1: { i: 0, y: "6", at: 500 } }, done: true, at: 500 } },
        { id: "u2", data: { per: "1st", ni: 1, ans: { 0: { i: 0, y: "2", at: 500 } }, done: true, at: 500 } }];
    const pk = E.paperKeys(t), kept = devs.filter((e) => !pk.has(e.data.per + "|" + e.data.ni));
    const rr = C.scoreRows(t, C.joinEntries(kept.concat(pe), { "1st": ["Avery T.", "Blake T."] }));
    const bl = rr.find((x) => x.ni === 1), avy = rr.find((x) => x.ni === 0);
    assert.deepEqual(bl.ids, [pe[0].id]); assert.equal(Math.round(bl.grade * 100), 50); assert.equal(avy.grade, 1);
    const w2 = C.missedByStudent(t, rr); assert.deepEqual(Object.keys(w2), ["1st|#1"]); assert.deepEqual(w2["1st|#1"].q, [0]); assert.deepEqual(w2["1st|#1"].i, [0]);
}
console.log("other-app test checks passed");

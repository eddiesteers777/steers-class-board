// Dec 17 (Eddie, 4th period: "whenever I change the order of the students, their score did not move with them. now the
// scores are paired up with the wrong student"). The teacher's marks for one student (points typed: def.ov, a paper fix:
// def.pov, counted as turned in: def.tin) and paper or imported results follow the student's name, not their roster spot.
// Run: node tools/assign/marks.test.mjs (no browser, no network). Made-up names only.
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";
import * as E from "../../js/extTest.js";

// 4th period was Ava, Ben, Cal, Dee when they took the test; the Rosters page now says Dee, Cal, Ava, Ben
const now = { "4th": ["Dee", "Cal", "Ava", "Ben"] };
const entries = ["Ava", "Ben", "Cal"].map((nm, ni) => ({ id: "u" + ni, data: { per: "4th", ni, nm, ans: {}, lg: [], done: true } }));
const moved = C.renumber(entries, now);
assert.deepEqual(moved.map((e) => [e.data.nm, e.data.ni, e.data.sni]), [["Ava", 2, 0], ["Ben", 3, 1], ["Cal", 1, 2]], "entries follow their names");
const rows = C.joinEntries(moved, now, { test: true });
const row = (nm) => rows.find((r) => r.nm === nm);

// a mark saved the old way (under the spot Ben picked from) is Ben's, not Cal's (Cal sits in that spot now)
const ov = { "4th|#1": { 0: 3 } };
assert.deepEqual(C.markOf(ov, row("Ben")), { 0: 3 }, "Ben's old-way points");
assert.equal(C.markOf(ov, row("Cal")), undefined, "Cal doesn't get them");
assert.equal(C.markOf(ov, row("Ava")), undefined);
// saved by name from now on; Ben's old-way key goes, nobody else's
const ov2 = C.setMark(Object.assign({ "4th|#0": { 1: 2 } }, ov), row("Ben"), { 0: 4 });
assert.deepEqual(ov2, { "4th|#0": { 1: 2 }, "4th|ben": { 0: 4 } });
assert.deepEqual(C.markOf(ov2, row("Ben")), { 0: 4 }); assert.deepEqual(C.markOf(ov2, row("Ava")), { 1: 2 }, "Ava's old-way mark still hers");
assert.deepEqual(C.setMark(ov2, row("Ben"), null), { "4th|#0": { 1: 2 } }, "taken off");
// a name mark survives any later move
assert.deepEqual(C.markOf({ "4th|ben": 1 }, Object.assign({}, row("Ben"), { ni: 0, sni: 3 })), 1);
// the student's own page (no period or name on hand) still finds its key
assert.equal(C.markOf({ k1: 5 }, { key: "k1" }), 5);

// marksByName: old-way marks move to names once the students are known
{
    const d = { ov: { "4th|#1": { 0: 3 }, "4th|#7": { 0: 1 }, "4th|dee": { 1: 1 } }, tin: { "4th|#2": 99 } };
    assert.equal(C.marksByName(d, rows), true);
    assert.deepEqual(d.ov, { "4th|ben": { 0: 3 }, "4th|#7": { 0: 1 }, "4th|dee": { 1: 1 } }, "a spot nobody picked from stays as it was");
    assert.deepEqual(d.tin, { "4th|cal": 99 }, "Cal picked from spot 2");
    assert.equal(C.marksByName(d, rows), false, "nothing left to move");
    // a name mark already there wins over an old-way one
    const d2 = { ov: { "4th|#1": { 0: 3 }, "4th|ben": { 0: 9 } } }; C.marksByName(d2, rows); assert.deepEqual(d2.ov, { "4th|ben": { 0: 9 } });
    // two students who could own a spot: the one whose entry was picked there before a move
    const late = C.joinEntries(C.renumber(entries.concat([{ id: "u9", data: { per: "4th", ni: 1, nm: "Cal", ans: {}, lg: [], done: true } }]), now), now, { test: true });
    const d3 = { ov: { "4th|#1": { 0: 3 } } }; C.marksByName(d3, late); assert.deepEqual(d3.ov, { "4th|ben": { 0: 3 } });
}

// scoring uses them: Ben's typed points count for Ben after the move, not for Cal
{
    const sk = { std: "8.1", w: 10, pool: [{ q: "1+1", a: "2", ch: ["2", "3", "4", "5"] }], pin: 0 };
    const def = { type: "test", code: "123456", skills: [sk], periods: ["4th"], ov: { "4th|#1": { 0: 3 } }, status: "closed" };
    const e2 = ["Ava", "Ben", "Cal"].map((nm, ni) => ({ id: "u" + ni, data: { per: "4th", ni, nm, ans: { 0: { i: 0, y: nm === "Ava" ? "2" : "3", at: 1 } }, lg: [], done: true, sub: 2 } }));
    const sc = C.scoreRows(def, C.joinEntries(C.renumber(e2, now), now, { test: true }));
    const g = Object.fromEntries(sc.map((r) => [r.nm, Math.round(r.grade * 100)]));
    assert.deepEqual(g, { Ava: 100, Ben: 30, Cal: 0 }, "scores by name after the move: " + JSON.stringify(g));
    // counted as turned in, saved the old way at Cal's pick spot (2): Cal, not Ava (who sits at 2 now)
    const open = Object.assign({}, def, { status: "open", tin: { "4th|#2": 1 } }), e3 = e2.map((e) => ({ id: e.id, data: Object.assign({}, e.data, { done: false, sub: 0 }) }));
    const r3 = C.scoreRows(open, C.joinEntries(C.renumber(e3, now), now, { test: true }));
    assert.equal(C.finished(open, r3.find((r) => r.nm === "Cal")), true); assert.equal(C.finished(open, r3.find((r) => r.nm === "Ava")), false);
}

// paper copies: Dee's paper row (saved at her old spot, 3) follows her name; Ben (now at 3) keeps his Chromebook entry
{
    const def = { type: "test", skills: [{ pool: [{ q: "x", a: "1" }], pin: 0 }], pp: { i: [0], got: { "4th": { at: 5, rows: [{ ni: 3, nm: "Dee", ok: [1] }] } } } };
    const ext = C.renumber(E.extEntries(def), now);
    assert.equal(ext[0].data.ni, 0, "Dee's paper goes to her spot now");
    assert.deepEqual([...E.paperKeysAt(def, ext)], ["4th|0"]);
    assert.deepEqual([...E.paperKeys(def)], ["4th|3"], "(the saved spot, which is Ben's now)");
}
console.log("marks follow names: all checks passed");

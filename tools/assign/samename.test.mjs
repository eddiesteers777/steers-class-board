// Dec 11 (test audit #1, Option B): a name picked on two Chromebooks (js/sameName.js) and the Remote's list (js/codesRemote.js).
import assert from "node:assert/strict";
import * as SN from "../../js/sameName.js";

let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
const names = { "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": ["Ben S."] };
const ent = (id, ni, extra, per = "5th") => ({ id, data: Object.assign({ per, ni, nm: (names[per] || [])[ni] || "", lg: [], ans: {}, at: 0 }, extra || {}) });
const test = { type: "test" }, quiz = { type: "quiz" }, fix = { type: "fix" }, practice = { type: "practice" };
const ids = (l) => l.map((x) => (x.entry || x).id);

t("only quizzes, tests and corrections are checked (Eddie, Dec 11)", () => {
    assert.equal(SN.gated(test), true); assert.equal(SN.gated(quiz), true); assert.equal(SN.gated(fix), true); assert.equal(SN.gated(practice), false); assert.equal(SN.gated(null), false);
});
t("one Chromebook per name: everyone counts, nothing to tell", () => {
    const e = [ent("a", 0), ent("b", 1), ent("c", 2), ent("b6", 0, null, "6th")];
    const sp = SN.split(test, e, names, {});
    assert.deepEqual(ids(sp.ok), ["a", "b", "c", "b6"], "Ben S. in 5th and Ben S. in 6th are different students");
    assert.equal(sp.held.length, 0);
    assert.deepEqual(SN.tells(test, e, names, {}), [], "nothing written when no one shares a name");
});
t("practice is never held", () => {
    assert.equal(SN.split(practice, [ent("b1", 1), ent("b2", 1)], names, {}).ok.length, 2);
    assert.deepEqual(SN.tells(practice, [ent("b1", 1), ent("b2", 1)], names, {}), []);
});
t("two Chromebooks on Ben: neither counts, both told to wait", () => {
    const e = [ent("a", 0), ent("b1", 1, { ans: { 0: {}, 1: {} }, at: 5 }), ent("cal", 1, { at: 9 })];
    const sp = SN.split(quiz, e, names, {});
    assert.deepEqual(ids(sp.ok), ["a"]);
    assert.deepEqual(sp.held.map((h) => [h.entry.id, h.st]), [["b1", "two"], ["cal", "two"]]);
    assert.deepEqual(SN.tells(quiz, e, names, {}), [{ id: "b1", ck: "held" }, { id: "cal", ck: "held" }]);
    const w = SN.waitingNames(quiz, e, names, {});
    assert.equal(w.length, 1); assert.equal(w[0].nm, "Ben S.");
    assert.deepEqual(w[0].devs.map((x) => [x.entry.id, x.n, x.picked]), [["b1", 2, false], ["cal", 0, false]]);
});
t("a typed name ('My name isn't here') matches the list name the same way", () => {
    const e = [ent("b1", 1), { id: "typed", data: { per: "5th", ni: -1, nm: " ben s. ", ans: {} } }];
    assert.deepEqual(SN.split(test, e, names, {}).held.map((h) => h.entry.id), ["b1", "typed"]);
});
t("results from paper or another app are never held or counted as a second Chromebook", () => {
    const e = [ent("b1", 1), { id: "ext-5th-1", data: { per: "5th", ni: 1 } }];
    assert.deepEqual(ids(SN.split(test, e, names, {}).ok), ["b1", "ext-5th-1"]);
    assert.deepEqual(SN.tells(test, e, names, {}), []);
});
t("This one is Ben: it counts, the other is told it isn't Ben", () => {
    const e = [ent("b1", 1), ent("cal", 1)], w = SN.waitingNames(test, e, names, {})[0];
    const d = SN.pickWrites(w, "b1");
    assert.deepEqual(d, { b1: { k: "5th|ben s.", v: 1 }, cal: { k: "5th|ben s.", v: 0 } });
    const dec = { d, c: { b1: "held", cal: "held" } }, sp = SN.split(test, e, names, dec);
    assert.deepEqual(ids(sp.ok), ["b1"]); assert.deepEqual(sp.held.map((h) => [h.entry.id, h.st]), [["cal", "no"]]);
    assert.deepEqual(SN.tells(test, e, names, dec), [{ id: "b1", ck: "ok" }, { id: "cal", ck: "no" }]);
    assert.equal(SN.waitingNames(test, e, names, dec).length, 0, "nothing left to check");
});
t("Cal picks his own name after: he counts as Cal, Ben stays Ben", () => {
    const e = [ent("b1", 1), ent("cal", 2)], dec = { d: { b1: { k: "5th|ben s.", v: 1 }, cal: { k: "5th|ben s.", v: 0 } }, c: { b1: "ok", cal: "no" } };
    assert.deepEqual(ids(SN.split(test, e, names, dec).ok), ["b1", "cal"]);
    assert.deepEqual(SN.tells(test, e, names, dec), [{ id: "cal", ck: "ok" }], "Cal's page is told he's fine now");
});
t("Ben moves to a new Chromebook after the pick: the new one waits, the picked one still counts", () => {
    const e = [ent("b1", 1), ent("cal", 1), ent("b2", 1)], dec = { d: { b1: { k: "5th|ben s.", v: 1 }, cal: { k: "5th|ben s.", v: 0 } } };
    const sp = SN.split(test, e, names, dec);
    assert.deepEqual(ids(sp.ok), ["b1"]);
    assert.deepEqual(sp.held.map((h) => [h.entry.id, h.st]), [["cal", "no"], ["b2", "two"]]);
    const w = SN.waitingNames(test, e, names, dec)[0];
    assert.deepEqual(w.devs.map((x) => [x.entry.id, x.picked]), [["b1", true], ["b2", false]], "the one shut out isn't offered again");
    const d2 = SN.pickWrites(w, "b2");
    assert.deepEqual(d2, { b1: { k: "5th|ben s.", v: 0 }, b2: { k: "5th|ben s.", v: 1 } });
    assert.deepEqual(ids(SN.split(test, e, names, { d: Object.assign({}, dec.d, d2) }).ok), ["b2"]);
});
t("one Chromebook left on a name after the other leaves it: it counts again", () => {
    const e = [ent("b1", 1)];
    assert.deepEqual(SN.tells(test, e, names, { c: { b1: "held" } }), [{ id: "b1", ck: "ok" }]);
});
t("a decision for another name doesn't stick to a Chromebook", () => {
    const e = [ent("x", 0)], dec = { d: { x: { k: "5th|ben s.", v: 0 } } };
    assert.deepEqual(ids(SN.split(test, e, names, dec).ok), ["x"]);
});
t("the tag is short and the same on both screens", () => {
    assert.equal(SN.tagOf("Xk9aZ7q"), "Z7Q"); assert.equal(SN.tagOf(""), "?");
});
t("Both are Ben (switched Chromebooks): both count, so their answers join up", () => {
    const e = [ent("b1", 1, { ans: { 0: {} } }), ent("b2", 1, { ans: { 1: {} } })], w = SN.waitingNames(test, e, names, {})[0];
    const d = SN.pickWrites(w, null);
    assert.deepEqual(d, { b1: { k: "5th|ben s.", v: 1 }, b2: { k: "5th|ben s.", v: 1 } });
    assert.deepEqual(ids(SN.split(test, e, names, { d }).ok), ["b1", "b2"]);
    assert.equal(SN.waitingNames(test, e, names, { d }).length, 0);
});
console.log(n + " passed");

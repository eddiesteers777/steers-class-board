// Dec 11 (test audit #1): student codes (js/stuCodes.js) and the Remote's waiting list (js/codesRemote.js).
import assert from "node:assert/strict";
import * as SC from "../../js/stuCodes.js";

let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
const names = { "5th": ["Ava R.", "Ben S.", "Cal T."] };
const codes = { on: true, c: { "5th|ava r.": "1111", "5th|ben s.": "2222", "5th|cal t.": "3333" } };
const ent = (id, ni, pin, extra) => ({ id, data: Object.assign({ per: "5th", ni, nm: names["5th"][ni] || "", lg: [], ans: {} }, pin != null ? { pin } : {}, extra || {}) });
const test = { type: "test" }, quiz = { type: "quiz" }, fix = { type: "fix" }, practice = { type: "practice" };

t("only quizzes, tests and corrections ask (Eddie, Dec 11)", () => {
    assert.equal(SC.gated(test), true); assert.equal(SC.gated(quiz), true); assert.equal(SC.gated(fix), true); assert.equal(SC.gated(practice), false);
    assert.equal(SC.isOn(codes, practice), false); assert.equal(SC.isOn({ on: false, c: codes.c }, test), false); assert.equal(SC.isOn(codes, test), true);
});
t("codes off or practice: every Chromebook counts", () => {
    const e = [ent("a", 0), ent("b", 1, "9999")];
    assert.equal(SC.split(test, e, names, { on: false, c: codes.c }, {}).ok.length, 2);
    assert.equal(SC.split(practice, e, names, codes, {}).ok.length, 2);
});
t("right code counts; wrong, missing or someone else's code is held", () => {
    const e = [ent("a", 0, "1111"), ent("cal-as-ben", 1, "3333"), ent("b2", 1), ent("c", 2, "33 33")];
    const sp = SC.split(test, e, names, codes, {});
    assert.deepEqual(sp.ok.map((x) => x.id), ["a", "c"], "Ava's code, and Cal's with a space typed");
    assert.deepEqual(sp.held.map((h) => [h.entry.id, h.st]), [["cal-as-ben", "bad"], ["b2", "wait"]]);
    assert.equal(sp.held[0].key, "5th|ben s.");
});
t("results from paper or another app are never held", () => {
    assert.equal(SC.split(test, [{ id: "ext-5th-1", data: { per: "5th", ni: 1 } }], names, codes, {}).ok.length, 1);
});
t("a name with no code (typed under 'My name isn't here') waits for the teacher", () => {
    const e = { id: "x", data: { per: "5th", ni: -1, nm: "Dee W.", pin: "1234" } };
    assert.equal(SC.stateOf(e, names, codes, {}), "held");
});
t("the teacher's call wins, but only for the name it was made for", () => {
    const e = ent("dev1", 1, "0000");
    assert.equal(SC.stateOf(e, names, codes, { d: { dev1: { k: "5th|ben s.", v: 1 } } }), "ok", "It's Ben");
    assert.equal(SC.stateOf(ent("dev1", 1, "2222"), names, codes, { d: { dev1: { k: "5th|ben s.", v: 0 } } }), "no", "Not Ben, even with Ben's code later");
    assert.equal(SC.stateOf(ent("dev1", 0, "1111"), names, codes, { d: { dev1: { k: "5th|ben s.", v: 0 } } }), "ok", "the same Chromebook picking its own name with its own code");
});
t("three wrong codes: held until the teacher says, even with the right one after", () => {
    let dec = {}; const e = (pin) => ent("g", 1, pin);
    ["1234", "4321", "5555"].forEach((pin) => { const nt = SC.nextTry(e(pin), names, dec); assert.ok(nt); dec = { b: { g: nt } }; });
    assert.equal(dec.b.g.n, 3);
    assert.equal(SC.nextTry(e("5555"), names, dec), null, "the same wrong code isn't counted twice");
    assert.equal(SC.stateOf(e("2222"), names, codes, dec), "held");
    assert.equal(SC.stateOf(e("2222"), names, codes, { b: { g: { k: "5th|ben s.", n: 2, last: "5555" } } }), "ok", "two wrong, then right: fine");
    assert.equal(SC.stateOf(e("2222"), names, codes, Object.assign({}, dec, { d: { g: { k: "5th|ben s.", v: 1 } } })), "ok", "the teacher can still say it's Ben");
});
t("what the teacher is asked about", () => {
    const sp = SC.split(test, [ent("w", 1), ent("w2", 2, null, { lg: [{ k: 0 }] }), ent("b", 0, "0000"), ent("no", 0, "1111")], names, codes, { d: { no: { k: "5th|ava r.", v: 0 } } });
    const ask = sp.held.filter(SC.needsYou).map((h) => h.entry.id);
    assert.deepEqual(ask, ["w2", "b"], "no code but working, and a wrong code; not someone still on the code screen, not one already shut out");
    assert.equal(SC.why(sp.held.find((h) => h.entry.id === "b")), "wrong code");
});
t("every student gets a code, all different, and existing codes stay", () => {
    const filled = SC.fill({ "5th|ava r.": "1111" }, { "5th": ["Ava R.", "Ben S.", ""], "6th": ["Dee W."] });
    assert.equal(filled["5th|ava r."], "1111"); assert.equal(Object.keys(filled).length, 3);
    assert.ok(Object.values(filled).every((c) => /^\d{4}$/.test(c))); assert.equal(new Set(Object.values(filled)).size, 3);
    assert.equal(SC.fill(filled, { "5th": ["Ava R.", "Ben S."], "6th": ["Dee W."] }), null, "nothing new: no save");
    let i = 0; const seq = [0.1, 0.1, 0.5]; assert.notEqual(SC.newCode({ a: "1900" }, () => seq[i++]), "1900", "skips a taken code");
});
t("what the student's page is told", () => {
    assert.equal(SC.ckOf("ok"), "ok"); assert.equal(SC.ckOf("wait"), null); assert.equal(SC.ckOf("held"), "held"); assert.equal(SC.ckOf("no"), "no");
});

// The Remote's list
const R = await import("../../js/codesRemote.js");
t("the Remote lists held Chromebooks across open assignments, newest first, and none before decisions load", () => {
    const w1 = { type: "test", title: "Unit test", names, ents: [ent("a", 0, "1111"), ent("x", 1, "0000", { at: 5 })], dec: {} };
    const w2 = { type: "fix", title: "Corrections", names, ents: [ent("y", 2, null, { at: 9, ans: { 0: { y: "4" } } })], dec: {} };
    const w3 = { type: "quiz", title: "Loading", names, ents: [ent("z", 1, "0000")], dec: null };
    const out = R.waiting([w1, w2, w3], codes);
    assert.deepEqual(out.map((o) => [o.w.title, o.h.entry.id]), [["Corrections", "y"], ["Unit test", "x"]]);
});
console.log(n + " passed");

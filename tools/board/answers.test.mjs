// The answer checker (js/vaultCore.js sameAnswer), Dec 1: accepted-answer lists (data/stdbank/accepted.js), the classroom
// misses Eddie saw in live notes, and no wrong choice ever marked right. Runs on the whole live bank. node tools/board/answers.test.mjs
import assert from "node:assert/strict";
import { sameAnswer } from "../../js/vaultCore.js";
import ACC from "../../data/stdbank/accepted.js";
import { notesFrames } from "../../js/notesFrames.js";
const files = await Promise.all(["g6", "g7", "g8", "alg1"].map((f) => import("../../data/stdbank/" + f + ".js").then((m) => m.default)));
const items = files.flatMap((f) => f.items), byId = Object.fromEntries(items.map((x) => [x.id, x]));
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };
const wrongOf = (x) => (x.choices || []).filter((c) => c !== x.a && !/^[A-E]$/.test(String(c).trim()));

t("classroom misses are now right", () => {
    [["1.5", "1{1/2} meters per hour"], ["1.5 meters per hour", "1{1/2} meters per hour"], ["1 1/2 m per hour", "1{1/2} meters per hour"], ["6/4", "1{1/2}"], ["1 2/4", "1{1/2}"],
        ["Yes", "Yes, because each input has one output"], ["yes because no x repeats", "Yes, because each input has one output"], ["No", "No, because x = 1 has two outputs"],
        ["0.5", "50%"], ["1/2", "50%"], ["4.5", "§4.50"], ["$4.50", "§4.50"], ["x = 2, y = 3", "(2, 3)"], ["2 to 3", "2:3"], ["sqrt(18)", "√18"], ["1 cm = 40 m", "1 cm = 40 m"], ["320 to 400", "320 to 400 shoppers"]]
        .forEach(([typed, key]) => assert.ok(sameAnswer(typed, key), typed + " for " + key));
});
t("and the near misses stay wrong", () => {
    [["2 meters per hour", "1{1/2} meters per hour"], ["No", "Yes, because each input has one output"], ["one solution", "No solution"], ["5", "50%"], ["4.05", "§4.50"],
        ["x = 3, y = 2", "(2, 3)"], ["3 to 2", "2:3"], ["6 to 17", "17 to 6"], ["−3, −7, 0, 4", "−7, −3, 0, 4"], ["3(8y + 6)", "6(4y + 3)"], ["y = 5", "x = 5"], ["10", "10i"]]
        .forEach(([typed, key]) => assert.ok(!sameAnswer(typed, key), typed + " is not " + key));
});
t("word answers match with or without hyphens and spaces (Dec 10)", () => {
    [["non linear", "non-linear"], ["nonlinear", "Non-linear"], ["Non Linear", "non-linear"], ["non-linear", "Nonlinear"], ["y intercept", "y-intercept"], ["nonproportional", "non-proportional"]]
        .forEach(([typed, key]) => assert.ok(sameAnswer(typed, key), typed + " for " + key));
    [["linear", "non-linear"], ["proportional", "non-proportional"], ["x - y", "xy"], ["x-3", "x3"], ["non-linear", "linear"]]
        .forEach(([typed, key]) => assert.ok(!sameAnswer(typed, key), typed + " is not " + key));
});
t("every bank answer matches itself, with and without its list", () => items.forEach((x) => {
    assert.ok(sameAnswer(x.a, x.a, x.also, null, wrongOf(x)), x.id);
    if (ACC[x.id]) assert.ok(sameAnswer(x.a, x.a, x.also, ACC[x.id], wrongOf(x)), x.id + " with list");
}));
t("no wrong choice is ever marked right when the choices are known (9,797 wrong choices)", () => {
    const bad = []; items.forEach((x) => wrongOf(x).forEach((c) => { if (sameAnswer(c, x.a, x.also, ACC[x.id] || null, wrongOf(x))) bad.push(x.id + ": " + c); }));
    assert.deepEqual(bad, []);
});
t("every listed form is accepted with its list (2,005 problems, 8,422 forms)", () => {
    const ids = Object.keys(ACC); assert.equal(ids.length, 2005);
    let forms = 0; ids.forEach((id) => { const x = byId[id]; assert.ok(x, "a bank problem: " + id); ACC[id].forEach((v) => { forms++; assert.ok(sameAnswer(v, x.a, x.also, ACC[id], wrongOf(x)), id + ": " + v); }); });
    assert.equal(forms, 8422);
});
t("a listed problem is an exact match: no near misses", () => {
    const id = Object.keys(ACC).find((k) => /^-?\d+$/.test(byId[k].a)), x = byId[id];
    assert.ok(!sameAnswer(String(+x.a + 1), x.a, x.also, ACC[id], wrongOf(x)));
    assert.ok(!sameAnswer(x.a + "0", x.a, x.also, ACC[id], wrongOf(x)) || x.a + "0" === x.a);
});
t("no listed form is a wrong choice", () => Object.entries(ACC).forEach(([id, L]) => { const w = wrongOf(byId[id]).map((c) => c.trim().toLowerCase()); L.forEach((v) => assert.ok(!w.includes(v.trim().toLowerCase()), id + ": " + v)); }));
t("Set 4 and the problems left out have no list", () => { ["7.5-01", "AlgI.3-01"].forEach((id) => assert.equal(ACC[id], undefined)); });
t("notes cards from bank problems carry the bank id (for the lists and Show Steps)", () => {
    const fr = notesFrames({ notes: { warmup: [{ q: "2 + 2", a: "4", bankId: "6.1-01" }], practice: [{ kind: "Practice", problems: [{ q: "3 + 3", a: "6", bankId: "6.1-02" }, { q: "own", a: "1" }] }] } });
    assert.deepEqual(fr.filter((f) => "bid" in f).map((f) => f.bid), ["6.1-01", "6.1-02", ""]);
});
console.log("answers: " + n + " checks passed");

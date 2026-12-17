// Test accommodations (Dec 11): node tools/assign/accom.test.mjs (no browser, no network).
import * as C from "../../js/assignCore.js";
import * as AC from "../../js/accom.js";
import assert from "node:assert/strict";
const item = { q: "2+2?", a: "4", ch: ["3", "4", "5", "22"] };
for (let s = 0; s < 40; s++) {
    const d = AC.dropsFor(C, item, "seed" + s);
    assert.equal(d.length, 1); assert.ok(!d.includes("4"), "never the right choice");
    assert.deepEqual(AC.dropsFor(C, item, "seed" + s), d, "same pick every time");
}
assert.deepEqual(AC.dropsFor(C, { a: "4", ch: ["3", "4", "5"] }, "x"), [], "3 choices already");
assert.deepEqual(AC.dropsFor(C, { a: "", ch: ["3", "4", "5", "6"] }, "x"), [], "no key");
assert.deepEqual(AC.dropsFor(C, { a: "4", ch: ["4", "4", "5", "6"] }, "x"), [], "can't tell which is right");
assert.equal(AC.dropsFor(C, { a: "4", ch: ["1", "4", "5", "6", "7"] }, "x").length, 2, "5 choices: 2 taken away");
// the words the student's page shows are what's sent
assert.deepEqual(AC.dropsFor(C, { a: "§4", ch: ["§3", "§4", "§5", "§6"] }, "x", { ch: ["$3", "$4", "$5", "$6"] }).every((t) => t.startsWith("$") && t !== "$4"), true);
// flags
const acc = { s: { "1st|Ben S.": { c3: 1, br: 1 }, "1st|Ava R.": {} } }, setup = { xt: { "1st|Ava R.": 1.5, "1st|Dev P.": 1 } };
assert.deepEqual(AC.flagsOf(acc, setup, "1st", "Ben S."), { c3: 1, br: 1 });
assert.deepEqual(AC.flagsOf(acc, setup, "1st", "Ava R."), { xt: 1.5 });
assert.equal(AC.flagsOf(acc, setup, "1st", "Dev P."), null);
assert.equal(AC.countIn(acc, setup, "1st", ["Ava R.", "Ben S.", "Dev P.", ""]), 2);
// a whole test: only students with an accommodation get a doc, keyed period|roster number
const def = { code: "123456", type: "test", opts: {}, skills: [{ k: "a", name: "Q1", pool: [item, { q: "3+3?", a: "6", ch: ["6", "7", "8", "9"] }] }, { k: "b", name: "Q2", pool: [{ q: "Type it", a: "5" }] }] };
const names = { "1st": ["Ava R.", "Ben S.", "Dev P."] }, pub = C.publicDoc(Object.assign({ id: "x", title: "T", periods: ["1st"], status: "open" }, def), names, "uid");
const docs = AC.studentDocs(C, def, pub, acc, setup);
assert.deepEqual(Object.keys(docs).sort(), ["1st|0", "1st|1"]);
assert.equal(docs["1st|0"].xt, 1.5); assert.ok(!docs["1st|0"].drop);
assert.ok(docs["1st|1"].drop && docs["1st|1"].drop[0].length === 1 && !docs["1st|1"].drop[1], "3 choices on the multiple choice question only");
// the dropped choice is one Ben's page shows, and never the right one
const view = C.testView(pub, "1st", 1, C.seedOf("123456", "1st", "#1"));
assert.ok(view[0].it.ch.includes(docs["1st|1"].drop[0][0])); assert.ok(!C.isRight(def.skills[0].pool[view[0].i], docs["1st|1"].drop[0][0]));
assert.deepEqual(AC.studentDocs(C, Object.assign({}, def, { opts: { noAcc: true } }), pub, acc, setup), {}, "turned off for this test");
assert.deepEqual(AC.studentDocs(C, Object.assign({}, def, { type: "practice" }), pub, acc, setup), {}, "tests and quizzes only");
// time limit on the shared assignment
assert.equal(C.publicDoc(Object.assign({ id: "x", title: "T", periods: ["1st"], status: "open" }, def, { opts: { tl: 30, tlEnd: "go" } }), names, "u").opts.tl, 30);
assert.equal(C.publicDoc(Object.assign({ id: "x", title: "T", periods: ["1st"], status: "open" }, def, { opts: { tl: 30, tlEnd: "go" } }), names, "u").opts.te, "go");
assert.equal(C.publicDoc(Object.assign({ id: "x", title: "T", periods: ["1st"], status: "open" }, def, { type: "practice", opts: { tl: 30 } }), names, "u").opts.tl, 0);
assert.equal(C.timeLimit({ tl: 999 }), 0);
console.log("accommodation checks passed");

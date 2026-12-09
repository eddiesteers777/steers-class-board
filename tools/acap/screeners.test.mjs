// Magma screeners (BOY vs MOY) check: node tools/acap/screeners.test.mjs (no browser, no network). Made-up names only.
import * as S from "../../js/screeners.js";
import assert from "node:assert/strict";

const file = { doc: { title: "Magma screeners", boyDate: "2026-08-20", moyDate: "2026-12-03", periods: {
    "1st": { cls: "8th", boy: { overall: 0.24, tested: 3, std: { "8.4.A": 0.48, "8.6": 0.5, "8.1": 0.2, "bad code": 0.3 } }, moy: { overall: 0.36, tested: 3, std: { "8.4.A": 0.85, "8.6": 0.15, "8.30": 0 } },
        kids: [{ nm: "Ava Q.", boy: 0.3, moy: 0.7273, group: "repetition" }, { nm: "Ben Q.", boy: 0.6, moy: 0.4545, group: "fundamentals" }, { nm: "Cal Q.", boy: null, moy: 0.3182, group: "fundamentals", boyNote: "BOY taken in 2nd period" },
            { nm: "Dee Q.", boy: 0.07, moy: null, group: null }, { nm: "Eve Quincy", boy: 0.5, moy: 0.5 }, { nm: "Fay Q.", boy: 2, moy: 0.5 }] },
    "period 9": { kids: [] },
} } };
const { doc, problems } = S.cleanScreeners(file);
assert.deepEqual(Object.keys(doc.periods), ["1st"]);
assert.equal(doc.periods["1st"].kids.length, 4);
assert.ok(problems.some((p) => /first name and last initial/.test(p)), "full names refused");
assert.ok(problems.some((p) => /Fay Q\..*between 0 and 1/.test(p)));
assert.equal(doc.periods["1st"].boy.std["bad code"], undefined);
assert.equal(S.cleanScreeners({}).doc, null);

assert.equal(S.change(0.3, 0.7273), 43); assert.equal(S.change(0.6, 0.4545), -15); assert.equal(S.change(null, 0.5), null);
assert.equal(S.ptsTxt(12), "+12 pts"); assert.equal(S.ptsTxt(-3), "−3 pts"); assert.equal(S.ptsTxt(0), "±0 pts");

const v = S.periodScreen(doc, "1st");
assert.equal(v.pts, 12);
assert.deepEqual(v.up.map((x) => x.code), ["8.4.A"]); assert.deepEqual(v.down.map((x) => x.code), ["8.6"]);
assert.equal(v.stds.find((x) => x.code === "8.30").boy, null, "MOY-only standard kept, no change");
assert.equal(v.stds.find((x) => x.code === "8.1").moy, null, "BOY-only standard kept");
assert.deepEqual(v.kids.map((k) => k.nm), ["Ava Q.", "Ben Q.", "Cal Q.", "Dee Q."], "highest MOY first, not taken last");
assert.equal(v.grew, 1); assert.equal(v.fell, 1); assert.deepEqual(v.missing, ["Dee Q."]);
assert.equal(v.groups.repetition, 1); assert.equal(v.groups.fundamentals, 2);
assert.equal(S.periodScreen(doc, "2nd"), null);

assert.equal(S.kidLine(S.kidScreen(doc, "Ava Q.")), "Magma screener: BOY 30% → MOY 73% (+43 pts) · Repetition group");
assert.equal(S.kidLine(S.kidScreen(doc, "Cal Q.")), "Magma screener: BOY – → MOY 32% · Fundamentals group · BOY taken in 2nd period");
assert.equal(S.kidScreen(doc, "Nobody Q."), null);
console.log("screeners: all passed");

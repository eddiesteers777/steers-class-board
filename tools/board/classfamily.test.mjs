// The Class Page's "For families" and "Standards this week" (js/classFamily.js). Run: node tools/board/classfamily.test.mjs
import assert from "node:assert/strict";
import { weekCodes, familyOf } from "../../js/classFamily.js";
import * as api from "../../js/stdContent.js";
import { STANDARDS } from "../../data/standards.js";
import WEEK5 from "../../data/week5.js";
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };

t("the plan's standards win, in order, at most 4", () => assert.deepEqual(weekCodes({}, { standards: ["8.25", "8.11", "8.25", "8.2", "8.3", "8.4"] }), ["8.25", "8.11", "8.2", "8.3"]));
t("no plan: the quiz's standards", () => assert.deepEqual(weekCodes({ quiz: { items: [{ std: "7.5" }, { std: "7.5, 7.6" }] } }, null), ["7.5", "7.6"]));
t("Algebra I codes keep their space", () => assert.deepEqual(weekCodes({}, { standards: ["Alg I.11"] }), ["Alg I.11"]));
t("nothing to go on: no codes, no card", () => { assert.deepEqual(weekCodes({ days: [{}] }, null), []); assert.equal(familyOf([], api, STANDARDS), undefined); });
t("unknown codes make no card", () => assert.equal(familyOf(["9.99"], api, STANDARDS), undefined));

const fam = familyOf(["8.25", "8.11"], api, STANDARDS);
t("8th Week 5: both standards with official wording and an I can line", () => {
    assert.deepEqual(fam.stds.map((x) => x.c), ["8.25", "8.11"]);
    assert.match(fam.stds[0].t, /parallel lines cut by a transversal/i);
    fam.stds.forEach((x) => assert.match(x.i, /^I can /));
});
t("words, an ask-tonight question with its answer, a mistake and a hook", () => {
    assert.ok(fam.words.length >= 2 && fam.words.length <= 4);
    assert.ok(fam.words.every((w) => w && typeof w.t === "string" && typeof w.d === "string" && !Array.isArray(w)), "words are { t, d }: Firestore refuses a list inside a list");
    assert.ok(fam.ask && fam.ask.q && fam.ask.a);
    assert.ok(fam.oops && fam.oops.w && fam.oops.f);
    assert.ok(fam.hook.length > 20);
});
t("nothing from the week's own problems (quiz, homework, bellringers) reaches the card", () => {
    const c = WEEK5.classes["8th"], s = JSON.stringify(fam);
    const own = [...(c.days || []).flatMap((d) => d.problems || []), ...((c.quiz && c.quiz.items) || []), ...((c.homework && c.homework.days) || []).flatMap((d) => d.problems || [])];
    own.filter((p) => p && p.q && p.q.length > 25).forEach((p) => assert.ok(!s.includes(p.q), "leaked: " + p.q));
});
t("small enough to ride in the week document", () => assert.ok(JSON.stringify(fam).length < 6000, String(JSON.stringify(fam).length)));
t("every 7th and 8th standard gives a card", () => {
    for (const g of ["7th", "8th"]) for (const s of STANDARDS[g].standards) { const f = familyOf([s.code], api, STANDARDS); assert.ok(f && f.stds.length === 1, s.code); }
});
// Dec 1: Firestore refuses a list inside a list, and one such field kept every week from posting its family card.
const nested = (x, inList) => Array.isArray(x) ? (inList || x.some((y) => nested(y, true))) : (x && typeof x === "object" ? Object.values(x).some((y) => nested(y, false)) : false);
t("no list inside a list anywhere in a family card (every class, many standards)", () => {
    Object.entries(STANDARDS).filter(([k]) => ["7th", "8th", "8th-acc"].includes(k)).forEach(([, c]) => {
        for (let i = 0; i < c.standards.length; i += 3) { const f = familyOf(c.standards.slice(i, i + 3).map((x) => x.code), api, STANDARDS); assert.equal(nested(f, false), false, JSON.stringify(f && f.words)); }
    });
});
console.log("classfamily.test: " + n + " checks passed");

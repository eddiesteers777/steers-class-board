// Pictures in assignments (Phase 6a, Dec 4, 2026), no page. Every picture template goes through the assignment rules
// (js/assignCore.js): the problem a skill builds at an index, the answer checker that grades it (the right choice taken,
// every wrong choice turned down), and a quiz or test question built per rostered student with its picture and no answer.
// Also: text and picture template ids never clash, and the builder's list offers both. node tools/fresh/assign-pics.test.mjs
import assert from "node:assert/strict";
const root = new URL("../../", import.meta.url).href;
const C = await import(root + "js/assignCore.js"), A = await import(root + "js/freshAll.js"), T = await import(root + "js/fresh.js"), P = await import(root + "js/freshPics.js");
const bad = []; let n = 0;
const textIds = new Set(T.TEMPLATES.map((t) => t.id)); P.TEMPLATES.forEach((t) => { if (textIds.has(t.id)) bad.push("id clash: " + t.id); });
for (const std of ["7.4", "Alg I.11", "Alg I.13"]) {
    const all = A.templatesFor(std), pics = all.filter((t) => t.pic);
    if (pics.length !== P.templatesFor(std).length || all.length !== T.templatesFor(std).length + pics.length) bad.push(std + ": builder list is not text + picture");
}
for (const t of P.TEMPLATES) {
    const skill = { k: "s" + t.id, std: t.std, gen: [t.id], mix: "fresh", pool: [] };
    for (let j = 0; j < 150; j++) {
        const i = C.FRESH + j * 37, it = C.itemAt(skill, i); n++;
        if (!it || !/\[\[(graph|nline|table|map|dots|box|scatter|angle|solid) /.test(it.q)) { bad.push(t.id + " @" + i + ": no picture problem"); continue; }
        if (C.boxOf(it) !== "mc") bad.push(t.id + ": not multiple choice on the student page");
        if (!C.isRight(it, it.a)) bad.push(t.id + ": right answer turned down: " + it.a);
        it.ch.filter((c) => c !== it.a).forEach((c) => { if (C.isRight(it, c)) bad.push(t.id + ": wrong choice taken: " + c + " (answer " + it.a + ")"); });
        if (JSON.stringify(C.itemAt(skill, i)) !== JSON.stringify(it)) bad.push(t.id + ": not the same problem twice");
        if (C.freshName(skill, i) !== t.name) bad.push(t.id + ": teacher's page name");
    }
}
// a test: two fresh picture questions, each rostered student their own, no answers in what students read
const def = { code: "123456", type: "test", title: "t", skills: [{ k: "a", std: "Alg I.13", gen: P.templatesFor("Alg I.13").map((t) => t.id), mix: "fresh", ft: 0, pool: [] }, { k: "b", std: "Alg I.11", gen: P.templatesFor("Alg I.11").map((t) => t.id), mix: "fresh", ft: 0, pool: [] }] };
const names = { "6th": Array.from({ length: 30 }, (_, j) => "Kid" + j + " K.") };
const pub = C.publicDoc(def, names, "uid"), fq = pub.fq, rows = Object.values(fq);
if (rows.length !== 30 || !rows.every((r) => /\[\[graph/.test(r[0].q) && /\[\[nline/.test(r[1].q))) bad.push("test: every student's questions carry their pictures");
if (new Set(rows.map((r) => r[0].q)).size < 25) bad.push("test: students should get their own graphs");
if (/"a":|"st":|"al":/.test(JSON.stringify(pub))) bad.push("test: an answer reached what students read");
rows.forEach((r, ni) => { const it = C.itemAt(def.skills[0], r[0].i); if (!it || it.q !== r[0].q) bad.push("test: the teacher's page can't rebuild student " + ni + "'s graph"); });
assert.deepEqual(bad.slice(0, 10), [], bad.slice(0, 10).join("\n"));
console.log("picture problems through the assignment rules:", n, "(" + P.TEMPLATES.length + " types × 150): built, graded right, every wrong choice turned down; a 30-student test built with pictures and no answers");
console.log("pictures in assignments: all checks passed");

// What a posted week sends to the public area (js/publish.js) must be data Firestore accepts (Dec 1: a list inside a list in
// the family card made Firestore refuse every week, so no Class Page showed "For families"). Posts Week 5 and the Worksheets
// test week through a stand-in store that checks each document with Firestore's own rules, offline (a throwaway app with no
// network), so nothing is saved anywhere. node tools/board/publish-shape.test.mjs
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict"; import { fileURLToPath } from "node:url";
const fixture = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "word-fixture.json"), "utf8"));
const browser = await chromium.launch(), ctx = await browser.newContext(), errs = [];
await ctx.route("https://firestore.googleapis.com/**", (r) => r.abort());   // never reach the real database
const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
await p.goto("http://127.0.0.1:5000/review.html?demo"); await p.waitForTimeout(800);
const res = await p.evaluate(async (fx) => {
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const db = F.getFirestore(A.initializeApp({ projectId: "demo-offline-check", apiKey: "x" }, "check"));
    const { publishWeek, PUB_V, unpackLists } = await import("/js/publish.js?v=66"), W5 = (await import("/data/week5.js")).default;
    const saved = {}, out = [];
    const store = { rooms: { get: async (p) => saved[p] || null, save: async (p, d) => { F.setDoc(F.doc(db, "check/" + p.replace(/\//g, "_")), d).catch(() => {}); saved[p] = d; } } };   // setDoc refuses bad data at once
    for (const [week, plan] of [[W5, { classes: { "8th": { standards: ["8.25", "8.11"], topic: "Topic 2" }, "7th": { standards: ["7.4", "7.5"] }, "8th-acc": { standards: ["8.11", "Alg I.11"] } } }], [fx, { classes: { "8th": { standards: ["8.3", "8.5"] } } }]]) {
        try {
            await publishWeek(store, "u1", week, plan); const raw = saved["pub/u1/weeks/" + week.id], d = unpackLists(raw);
            const sg = d.classes["8th"] && d.classes["8th"].studyGuide, src = week.classes["8th"] && week.classes["8th"].studyGuide;
            let sgPaper = null; if (sg) { const S = await import("/js/weekSheets.js?v=66"); const el = S.studyGuideSheet({ id: d.id, label: d.label, dates: d.dates, monday: d.monday, classes: { "8th": d.classes["8th"] } }, "8th"); sgPaper = el.textContent.length; }
            out.push({ id: week.id, ok: true, pv: d.pv, fam: Object.values(d.classes).filter((c) => c.fam).length, words: Object.values(d.classes).map((c) => c.fam && c.fam.words && c.fam.words[0]),
                sgSame: !src || JSON.stringify((sg.examples || []).map((e) => e.boxes)) === JSON.stringify((src.examples || []).map((e) => e.boxes)), sgPaper });
        }
        catch (e) { out.push({ id: week.id, ok: false, err: e.message.slice(0, 160) }); }
    }
    return { out, PUB_V };
}, fixture);
let checks = 0;
res.out.forEach((w) => { assert.equal(w.ok, true, w.id + ": " + w.err); assert.equal(w.pv, res.PUB_V); checks++; });
assert.equal(res.out[0].fam, 3, "Week 5: every class has its family card"); checks++;
assert.ok(res.out[0].words.every((x) => x && typeof x.t === "string" && typeof x.d === "string"), "words are { t, d }"); checks++;
assert.equal(res.out[1].sgSame, true, "the study guide's example boxes come back exactly"); assert.ok(res.out[1].sgPaper > 200, "the Class Page can print the study guide"); checks++;
assert.deepEqual(errs, []);
console.log("publish shape: " + checks + " checks passed (PUB_V " + res.PUB_V + ")");
await browser.close();

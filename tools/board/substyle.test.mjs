// Sub day worksheet (Dec 1): on a week with a sub day, Week Review's paper list adds a self-checking Worksheet Styles sheet
// and its key, built from the question bank on the week's standards (js/subStyle.js), and the sub plan tells the guest
// teacher about it. Made-up week (tools/board/word-fixture.json), demo, nothing saved. node tools/board/substyle.test.mjs <shots>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict"; import { fileURLToPath } from "node:url";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const week = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "word-fixture.json"), "utf8")), CID = Object.keys(week.classes)[0];
const browser = await chromium.launch(), errs = [], p = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
p.on("pageerror", (e) => errs.push(e.message));
let checks = 0;

await p.goto("http://127.0.0.1:5000/review.html?week=" + week.id + "&demo"); await p.waitForTimeout(1500);
// the helper itself: the same sheet every time, a style that checks itself, nothing for a week without a sub day
const h = await p.evaluate(async (w) => {
    const S = await import("/js/subStyle.js?v=1"), B = await import("/js/stdBank.js?v=6"), bank = await B.loadStdBank(), cid = Object.keys(w.classes)[0];
    const a = S.subStylePaper(w, cid, bank, B.inClass), b = S.subStylePaper(w, cid, bank, B.inClass);
    const noSub = JSON.parse(JSON.stringify(w)); delete noSub.classes[cid].sub;
    const other = Object.assign({}, w, { id: "week7" });
    const c = S.subStylePaper(other, cid, bank, B.inClass);
    return { style: a && a.style, name: a && a.name, same: !!a && a.sheet().textContent === b.sheet().textContent, key: !!a && a.key().classList.contains("key"),
        none: S.subStylePaper(noSub, cid, bank, B.inClass), codes: S.weekStds(w.classes[cid]), other: c && c.style };
}, week);
assert.ok(["quest", "maze", "riddle", "chart", "pixel"].includes(h.style), "a self-checking style: " + h.style); checks++;
assert.equal(h.same, true, "the same sheet every time it is printed or saved"); assert.equal(h.key, true); checks++;
assert.equal(h.none, null, "no sub day, no sheet"); checks++;
assert.ok(h.codes.length > 0, "the week's standards come from its papers"); checks++;

// Week Review: the paper list and the sub plan
await p.click("text=Paste a week"); await p.fill(".rv-paste textarea", JSON.stringify(week)); await p.click(".rv-paste .btn.go");
await p.waitForSelector('#paper [data-menu$="|more"]', { state: "attached", timeout: 30000 }); await p.$eval('#paper [data-menu$="|more"]', (b) => b.click());   // Dec 31: file names are under More
await p.waitForFunction(() => [...document.querySelectorAll("#paper .pk-list li")].some((li) => /Sub Day - /.test(li.textContent)), null, { timeout: 30000 });
const files = await p.$$eval("#paper .pk-list li", (x) => x.map((y) => y.textContent));
const sheetF = files.find((f) => /^\d \w+ - Sub Day - /.test(f) && !/TEACHER KEY/.test(f)), keyF = files.find((f) => /TEACHER KEY - Sub Day - /.test(f));
assert.ok(sheetF && keyF, "the sheet and its key are in the paper list: " + files.filter((f) => /Sub/.test(f)).join(" | ")); checks++;
assert.ok(sheetF.includes(h.name), "named for its style (" + h.name + ")"); checks++;
const plan = await p.evaluate(async (w) => {
    const M = await import("/js/moreSheets.js?v=69"), cid = Object.keys(w.classes)[0];
    const sh = M.subPlanSheet(w, cid, { funName: "Anchor Quest" }); document.body.appendChild(sh); const t = sh.textContent; sh.remove(); return t;
}, week);
assert.match(plan, /the Anchor Quest sheet\. It checks itself, so no answer key is needed\./); assert.match(plan, /one copy per student of the Anchor Quest sheet \(1 page\)/i); checks++;

assert.deepEqual(errs, []);
console.log("sub day worksheet: " + checks + " checks passed (this week: " + h.name + ")");
await browser.close();

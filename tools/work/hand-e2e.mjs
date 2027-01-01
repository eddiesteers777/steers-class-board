// Sort page by page (step 4), the whole path: node tools/work/hand-e2e.mjs <shots>. Nothing saved anywhere (?demo).
// Four of a made-up week's papers (tools/board/word-fixture.json), printed the ordinary way (no codes), are put
// together like a class stack in alphabetical order: Ava all four, Ben with no homework, Cy all four (every paper is
// 2 pages). In Student Work: Sort page by page, name the papers, mark where Ben and Cy start, pick Ben's 3 papers;
// the table must show only Ben's homework Missing; filing makes 4 assignments and the Gradebook gets 4 columns.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict"; import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const week = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../board/word-fixture.json"), "utf8"));
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => { window.print = () => { window.__h = document.getElementById("packPrint").innerHTML; }; });
const r = await ctx.newPage();
await r.goto("http://127.0.0.1:5000/review.html?week=" + week.id + "&step=print&demo"); await r.waitForTimeout(1500);
const IDS = ["sheet", "hw", "notes1", "quiz"], LABEL = { sheet: "Bellringer", hw: "Homework packet", notes1: "Tuesday notes", quiz: "Quiz" };
const pdfOf = {};
for (const id of IDS) {
    await r.evaluate(async ([w, id]) => { const W = await import("/js/weekPapers.js?v=9"), K = await import("/js/weekPack.js?v=12"); await K.printPapers(w, W.papersFor(w, Object.keys(w.classes)[0], {}).filter((p) => p.id === id), "x"); }, [week, id]);
    await r.evaluate(() => { const s = document.getElementById("packPrint"); s.innerHTML = window.__h; document.body.dataset.print = "pack"; });
    await r.emulateMedia({ media: "print" }); await r.waitForTimeout(300);
    const f = path.join(OUT, "plain_" + id + ".pdf"); fs.writeFileSync(f, await r.pdf({ format: "Letter", preferCSSPageSize: true, printBackground: true })); pdfOf[id] = f;
    await r.emulateMedia({ media: "screen" }); await r.evaluate(() => { document.getElementById("packPrint").textContent = ""; delete document.body.dataset.print; });
}
await r.close();
// the stack: Ava sheet hw notes quiz · Ben sheet notes quiz · Cy hw sheet quiz notes (his own order)
const plan = [["Ava R.", ["sheet", "hw", "notes1", "quiz"]], ["Ben T.", ["sheet", "notes1", "quiz"]], ["Cy L.", ["hw", "sheet", "quiz", "notes1"]]];
const parts = plan.flatMap(([, ps]) => ps.map((id) => pdfOf[id]));
const stack = path.join(OUT, "hand-stack.pdf");
execFileSync("python3", ["-I", "-c", "import sys,pypdf\nw=pypdf.PdfWriter()\nfor f in sys.argv[2:]:\n  for p in pypdf.PdfReader(f).pages: w.add_page(p)\nw.write(sys.argv[1])", stack, ...parts]);
const pages = execFileSync("python3", ["-I", "-c", "import sys,pypdf;print(len(pypdf.PdfReader(sys.argv[1]).pages))", stack]).toString().trim();
assert.equal(+pages, 22, "11 papers × 2 pages");

const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
await p.goto("http://127.0.0.1:5000/work.html?demo"); await p.waitForTimeout(2000);
await p.evaluate(async () => { const S = await import("/js/localStore.js?v=57"); await S.save("rosters/all", { periods: { "1st": ["Ava R.", "Ben T.", "Cy L.", "Dee M."] } }); });
await p.$eval("[data-v=in]", (b) => b.click()); await p.waitForTimeout(300);
await p.setInputFiles("#stackFile", stack);
await p.waitForFunction(() => /22 pages/.test(document.getElementById("dropSub").textContent));
await p.waitForSelector("#inForm:not([hidden])", { timeout: 60000 });   // Dec 31: no codes, so the form opens
await p.fill("#iDate", "2026-12-11"); await p.selectOption("#iPeriod", "1st");
await p.selectOption("#iPer", "4");
await p.$eval("#iHand", (b) => b.click()); await p.waitForSelector("#sortView:not([hidden])");
// name the 4 papers, in the order Ava's are in
const names = ["Bellringer", "Homework packet", "Tuesday notes", "Quiz"];
for (let i = 0; i < names.length; i++) {
    if (i) await p.click("#hAdd");
    const ins = await p.$$("#hPapers input"); await ins[i].fill(names[i]);
}
await p.waitForTimeout(600);
const click = async (page, text) => { await p.evaluate(([pg, t]) => { const c = [...document.querySelectorAll(".wk-hpage")].find((x) => x.querySelector("small").textContent === "Page " + pg); const b = c.querySelector(".wk-hnew"); if (b.textContent !== t) throw new Error("page " + pg + " says " + b.textContent); b.click(); }, [page, text]); await p.waitForTimeout(80); };
// started every 4 pages: 1, 5, 9, 13, 17, 21. Ava is 1-8, Ben 9-14, Cy 15-22
await click(5, "Same student as before"); await click(13, "Same student as before"); await click(15, "New student from here"); await click(17, "Same student as before"); await click(21, "Same student as before");
const groups = await p.$$eval(".wk-hg", (gs) => gs.map((g) => [g.querySelector("select").value, g.querySelectorAll(".wk-hpage").length]));
console.log("groups:", JSON.stringify(groups));
assert.deepEqual(groups, [["Ava R.", 8], ["Ben T.", 6], ["Cy L.", 8]]);
// Ava's 8 pages guessed front/back in order; Cy's 8 too, but his order differs: fix his 4 fronts
const pick = async (page, label) => { await p.evaluate(([pg, l]) => { const c = [...document.querySelectorAll(".wk-hpage")].find((x) => x.querySelector("small").textContent === "Page " + pg); const s = c.querySelector("select"); s.value = [...s.options].find((o) => o.textContent === l).value; s.dispatchEvent(new Event("change")); }, [page, label]); await p.waitForTimeout(60); };
await pick(15, "Homework packet"); await pick(17, "Bellringer"); await pick(19, "Quiz"); await pick(21, "Tuesday notes");
// Ben's 6 pages: no guess (3 papers for 4 names)
console.log("flags:", await p.$eval("#hFlags", (e) => e.textContent));
await pick(9, "Bellringer"); await pick(10, "Same paper, next page"); await pick(11, "Tuesday notes"); await pick(12, "Same paper, next page"); await pick(13, "Quiz"); await pick(14, "Same paper, next page");
assert.equal(await p.$eval("#hFlags", (e) => e.textContent), "", "nothing left to pick");
await p.screenshot({ path: path.join(OUT, "hand-sort.png"), fullPage: true });
await p.click("#hGo"); await p.waitForSelector("#codeView:not([hidden])");
const grid = await p.$$eval("#cGrids tr", (rs) => rs.map((r) => [...r.children].map((c) => c.textContent)));
console.log(grid.map((r) => r.join(" | ")).join("\n"));
assert.deepEqual(grid[0].slice(1, -1), names);
assert.deepEqual(grid.slice(1).map((r) => r.slice(1, -1).join(",")), ["✓,✓,✓,✓", "✓,Missing,✓,✓", "✓,✓,✓,✓", "Missing,Missing,Missing,Missing"]);
assert.equal(await p.$eval("#cHead", (e) => e.textContent), "Sorted page by page");
const gbRows = await p.$$eval(".wk-gbt tr", (rs) => rs.slice(1).map((r) => [...r.children].map((c) => c.textContent)));
assert.match(gbRows.find((x) => x[1] === "Quiz")[4], /^Not sent/, "the quiz is not sent as completion");
await p.$eval("#cFile", (b) => b.click());
await p.waitForFunction(() => /Filed \d+ assignment/.test(document.getElementById("status").textContent), null, { timeout: 60000 });
console.log("status:", await p.$eval("#status", (e) => e.textContent));
const got = await p.evaluate(async () => {
    const S = await import("/js/localStore.js?v=57"), G = await import("/js/gradeCore.js?v=10"), get = (q) => new Promise((ok) => S.watch(q, (s) => ok(s.data)));
    const ix = await get("work/index"), sets = []; for (const m of ix.sets) sets.push(await get("work/s_" + m.id));
    const items = (await get("gb/items")).list, hand = new Map(); for (const it of items) hand.set(it.id, await get("gb/s_" + it.id));
    const names = ["Ava R.", "Ben T.", "Cy L.", "Dee M."];
    return { sets: sets.map((s) => ({ t: s.title, n: s.pages.length, who: [...new Set(s.pages.map((x) => x.s))].join(",") })),
        gb: items.map((it) => { const c = G.cellsFor(it, "1st", names, { hand, asg: new Map(), imports: new Map() }); return it.title + ": " + names.map((n, i) => { const x = c.get(i) || {}; return x.x === "m" ? "M" : x.f == null ? "-" : Math.round(x.f * 100); }).join(" "); }) };
});
console.log(JSON.stringify(got, null, 1));
assert.deepEqual(got.sets.map((s) => s.t + ":" + s.n).sort(), ["Bellringer:6", "Homework packet:4", "Quiz:6", "Tuesday notes:6"]);
assert.ok(got.sets.find((s) => s.t === "Homework packet").who === "Ava R.,Cy L.");
assert.deepEqual(got.gb.sort(), ["Bellringer: 100 100 100 M", "Homework packet: 100 M 100 M", "Tuesday notes: 100 100 100 M"]);
// the same stack again, sorted by a pasted list instead of taps: the same table
await p.$eval("[data-v=in]", (b) => b.click()); await p.waitForTimeout(300);
await p.setInputFiles("#stackFile", stack);
await p.waitForFunction(() => /22 pages/.test(document.getElementById("dropSub").textContent));
await p.waitForSelector("#inForm:not([hidden])", { timeout: 60000 });   // Dec 31: no codes, so the form opens
await p.fill("#iDate", "2026-12-12"); await p.selectOption("#iPeriod", "1st");
await p.$eval("#iHand", (b) => b.click()); await p.waitForSelector("#sortView:not([hidden])");
await p.$eval("#hPasteBox", (d) => { d.open = true; });
await p.fill("#hList", ["1-2; Ava; Bellringer", "3-4; Ava R.; Homework packet", "5-6; Ava R.; Tuesday notes", "7-8; Ava R.; Quiz", "9-10; Ben; Bellringer", "11-12; Ben T.; Tuesday notes", "13-14; Ben T.; Quiz",
    "15-16; Cy L.; Homework packet", "17-18; Cy L.; Bellringer", "19-20; Cy L.; Quiz", "21; Cy L.; Tuesday notes"].join("\n"));
await p.click("#hFill"); await p.waitForTimeout(300);
const fillNote = await p.$eval("#hListNote", (e) => e.textContent); console.log("paste:", fillNote);
assert.match(fillNote, /^Filled 21 of 22 pages\. 1 not on the list/);
assert.equal(await p.$eval("#hFlags", (e) => e.textContent), "1 page to pick a paper for", "page 22 is not guessed after a paste");
await pick(22, "Same paper, next page");
assert.equal(await p.$eval("#hFlags", (e) => e.textContent), "");
await p.click("#hGo"); await p.waitForSelector("#codeView:not([hidden])");
const grid2 = await p.$$eval("#cGrids tr", (rs) => rs.map((r) => [...r.children].map((c) => c.textContent)));
assert.deepEqual(grid2[0].slice(1, -1), ["Bellringer", "Homework packet", "Tuesday notes", "Quiz"]);
assert.deepEqual(grid2.slice(1).map((r) => r.slice(1, -1).join(",")), ["✓,✓,✓,✓", "✓,Missing,✓,✓", "✓,✓,✓,✓", "Missing,Missing,Missing,Missing"], "the pasted list gives the same table");
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("hand e2e passed");

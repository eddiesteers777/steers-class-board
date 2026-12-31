// Bring in a stack printed with scan codes, the whole path: node tools/work/stack-e2e.mjs <shots>
// Uses the PDF and run that tools/work/tag-e2e.mjs printed (run it first, same <shots>). Dec 31: the stack is shuffled
// page by page, a third of the pages are upside down, one student's study guide and one last page are left out, one
// page has both its codes painted over, and blank sheets are mixed in. Work.html (?demo, nothing saved anywhere) must
// open the sorted table with no extra tap, show exactly that one Missing and that one short paper, ask about the
// painted page and the spares only, and file one assignment per paper with every page under its student, up the right way.
// OLD=1: a print from before Dec 31 (code on page 1 only, in order), which must still sort.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict"; import { execFileSync } from "node:child_process";
const OUT = process.argv[2] || "./shots";
const T = JSON.parse(fs.readFileSync(path.join(OUT, "tagged.json"), "utf8")), runs = T.runs;
// copies in the printed PDF: [{ paper, name, spare, pages: [i…] }]
const OLD = process.env.OLD === "1"; if (OLD) runs.forEach((r) => r.pp.forEach((p) => delete p.n));
const copies = []; T.pages.forEach((p, i) => { if (p.blank) return; if (p.first) copies.push({ paper: p.paper, name: p.name, spare: p.spare, pages: [i] }); else copies[copies.length - 1].pages.push(i); });
// Dec 14: a run with a modified group (MOD=1 in tag-e2e): a modified copy counts in its regular paper's column
const SW = runs[0].sw || {}, MODLBL = new Set(runs[0].pp.filter((p) => SW[p.id]).map((p) => p.label)), MD = ((runs[0].md || {})[T.per]) || [];
const papers = [...new Set(copies.map((c) => c.paper))].filter((l) => !MODLBL.has(l)), SG = "Study guide", GONE = { paper: SG, name: T.names.find((n, i) => i >= 1 && !MD.includes(n)) };
const order = [], blanks = OLD ? 0 : 3, short = copies.find((c) => c.paper === "Guided notes, Monday" && c.name === T.names[0]);
const stray = copies.find((c) => c.paper === (OLD ? "Guided notes, Monday" : "Guided notes, Tuesday") && !c.spare).pages[1];   // old print: a later page on top. new print: its code is painted over
const inStack = copies.filter((c) => !(c.paper === SG && c.name === GONE.name && !c.spare));
if (OLD) { order.push(stray); inStack.filter((c) => c.paper === SG).forEach((c) => order.push(...c.pages)); inStack.filter((c) => c.paper !== SG).forEach((c) => order.push(...c.pages)); }
else {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    inStack.forEach((c) => { if (!c.spare) order.push(...(c === short ? c.pages.slice(0, -1) : c.pages)); });
    for (let i = order.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
    order.splice(order.indexOf(stray), 1); order.push(stray);            // no order to lean on: it sits after some other paper
    inStack.forEach((c) => { if (c.spare) order.push(...c.pages); });    // spares have no name to go by, so their pages stay together
    order.splice(5, 0, -1, -1, -1);
}
const stackPdf = path.join(OUT, "stack.pdf");
execFileSync("python3", ["-I", "-c", `import sys,pypdf
from pypdf.generic import DecodedStreamObject
r=pypdf.PdfReader(sys.argv[1]);w=pypdf.PdfWriter();old=sys.argv[4]=="1";stray=int(sys.argv[5]);firsts=set(sys.argv[6].split(","))
for k,i in enumerate(int(x) for x in sys.argv[3].split(",")):
    if i<0: w.add_blank_page(612,792); continue
    p=w.add_page(r.pages[i]); cover=(old and i>=0) or i==stray
    if cover:
        o=pypdf.PageObject.create_blank_page(w,612,792); st=DecodedStreamObject(); st.set_data(b"1 g 0 0 612 46 re f"); o[pypdf.generic.NameObject("/Contents")]=w._add_object(st); p.merge_page(o)
    if not old and k%3==0: p.rotate(180)
w.write(sys.argv[2])`, path.join(OUT, "tagged.pdf"), stackPdf, order.join(","), OLD ? "1" : "0", String(stray), "0"]);
console.log("stack:", order.length, "pages", OLD ? "(old print)" : "(shuffled)");

const browser = await chromium.launch(), errs = [];
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on("pageerror", (e) => errs.push(e.message));
await page.goto("http://127.0.0.1:5000/work.html?demo"); await page.waitForTimeout(2000);
await page.evaluate(async ([runs, per, names]) => { const S = await import("/js/localStore.js?v=57"); await S.save("work/tags", { runs }); await S.save("rosters/all", { periods: { [per]: names } }); }, [runs, T.per, T.names]);
// the Gradebook already has a typed Study Guide column for this day, with one student Excused: it must be added to, not doubled
await page.evaluate(async ([per, name]) => { const S = await import("/js/localStore.js?v=57");
    await S.save("gb/items", { list: [{ id: "typed1", title: "Study Guide", date: "2026-12-04", cat: "hw", pts: 100, periods: [per], src: { k: "hand" }, std: "", off: false, xc: false, at: 1 }], skip: [] });
    await S.save("gb/s_typed1", { sc: { [per + "|" + name]: { p: null, x: "ex", n: "out sick" } } }); }, [T.per, T.names[3]]);
await page.$eval("[data-v=in]", (b) => b.click()); await page.waitForTimeout(300);
assert.equal(await page.$eval("#inForm", (e) => e.hidden), true, "no form to fill before the stack");
const t0 = Date.now();
await page.setInputFiles("#stackFile", stackPdf);
await page.waitForFunction(() => { const v = document.getElementById("cGrids"); return v && v.querySelector("tr") && v.offsetParent; }, null, { timeout: 600000 });   // no tap in between
console.log("read in", Math.round((Date.now() - t0) / 1000), "s:", await page.$eval("#cMeta", (e) => e.textContent));
await page.$eval("#cDate", (d) => { d.value = "2026-12-04"; d.dispatchEvent(new Event("change")); }); await page.waitForTimeout(200);
const flags = await page.$$eval("#cFlags .pill", (p) => p.map((x) => x.textContent)); console.log("flags:", flags.join(" | "));
const nPapers = papers.length, spares = copies.filter((c) => c.spare).length;   // one spare copy of each paper, all still in the stack
assert.ok(flags.includes("1 missing"), "exactly one Missing");
assert.ok(flags.includes((1 + spares) + " to pick"), "the stray page and the spares, nothing else");
const grid = await page.$$eval("#cGrids tr", (rs) => rs.map((r) => [...r.children].map((c) => c.textContent)));
assert.equal(grid.length, 1 + T.names.length);
assert.deepEqual(grid[0].slice(1, -1).sort(), papers.slice().sort(), "a column for each paper");
const sgCol = grid[0].indexOf(SG);
grid.slice(1).forEach((r) => { const want = r[0] === GONE.name; r.slice(1, -1).forEach((v, k) => assert.equal(v, want && k + 1 === sgCol ? "Missing" : !OLD && r[0] === T.names[0] && grid[0][k + 1] === short.paper ? "3 of 4 pages" : !OLD && r[0] === T.names[0] && grid[0][k + 1] === "Guided notes, Tuesday" ? "1 of 2 pages" : "✓", r[0] + " / " + grid[0][k + 1])); });
await page.screenshot({ path: path.join(OUT, "stack-grid.png"), fullPage: true });
// pick: the stray page is one more page of nothing (skip it); the first spare is the left-out student's study guide
const cards = await page.$$("#cPick .wk-mp"); assert.equal(cards.length, 1 + spares);
await page.$eval("#cPick .wk-mp select", (s, v) => { s.value = v; s.dispatchEvent(new Event("change")); }, "Not a paper");
const firstSpare = await page.$$("#cPick .wk-mp");
await page.evaluate(([per, name]) => {
    const card = [...document.querySelectorAll("#cPick .wk-mp")].find((c) => /Spare copy/.test(c.textContent) && c.querySelectorAll("select")[1] && c.querySelectorAll("select")[1].selectedOptions[0].textContent === "Study guide");
    const s = card.querySelector("select"); s.value = per + "\u0001" + name; s.dispatchEvent(new Event("change"));
}, [T.per, GONE.name]);
await page.waitForTimeout(200);
const flags2 = await page.$$eval("#cFlags .pill", (p) => p.map((x) => x.textContent)); console.log("after picks:", flags2.join(" | "));
assert.ok(!flags2.some((f) => /^\d+ missing/.test(f)), "the spare filled the Missing");
assert.ok(flags2.includes((spares - 1) + " to pick"));
const gbRows = await page.$$eval(".wk-gbt tr", (rs) => rs.slice(1).map((r) => [...r.children].map((c) => c.textContent)));
assert.equal(gbRows.length, nPapers, "a Gradebook line per paper");
const row = (t) => gbRows.find((r) => r[1] === t);
assert.ok(row("Study Guide")[4].startsWith("Adds to its column"));
assert.match(row("Quiz - Exponents and Scientific Notation")[4], /^Not sent: a quiz or test/, "a quiz is not sent as completion");
assert.equal(gbRows.filter((r) => r[4].startsWith("New column")).length, nPapers - 2);
// untick one more (Sudoku): it is not sent either
await page.evaluate(() => { const r = [...document.querySelectorAll(".wk-gbt tr")].find((x) => x.children[1] && x.children[1].textContent === "Early Finishers - Sudoku"); const c = r.querySelector("input"); c.checked = false; c.dispatchEvent(new Event("change")); });
await page.screenshot({ path: path.join(OUT, "stack-gb.png"), fullPage: true });
console.log(await page.$eval("#cFile", (b) => b.textContent));
await page.$eval("#cFile", (b) => b.click());
await page.waitForFunction(() => /Filed \d+ assignment/.test(document.getElementById("status").textContent), null, { timeout: 120000 });
console.log("status:", await page.$eval("#status", (e) => e.textContent));
const idx = await page.evaluate(async () => { const S = await import("/js/localStore.js?v=57"); const get = (p) => new Promise((ok) => S.watch(p, (s) => ok(s.data))); const ix = await get("work/index"); const out = []; for (const m of ix.sets) out.push(await get("work/s_" + m.id)); return out; });
const named = idx.filter((s) => s.title !== "Not sorted (scan codes)");
assert.equal(named.length, nPapers, "one assignment per paper");
let filedPages = 0;
for (const set of named) {
    const label = runs[0].pp.find((p) => set.title.length && p.label && (p.file || "").includes(set.title.split(" - ")[0]))?.label;
    const who = {}; set.pages.forEach((p) => { who[p.s] = (who[p.s] || 0) + 1; }); filedPages += set.pages.length;
    T.names.forEach((n) => assert.ok(who[n] > 0, set.title + ": " + n + " has pages"));
    assert.equal(set.period, T.per); assert.equal(set.date, "2026-12-04");
}
const unsorted = named.reduce((a, s) => a + s.pages.filter((p) => !p.s).length, 0);
console.log("filed:", named.length, "assignments,", filedPages, "pages,", unsorted, "to Not sorted (the unpicked spares)");
assert.equal(filedPages, order.length - 1 - blanks, "every page but the skipped one and the blank sheets");
// step 3: the Gradebook got one completion column per paper (the Study Guide one added to the column already there)
const gb = await page.evaluate(async ([per, names]) => {
    const S = await import("/js/localStore.js?v=57"), G = await import("/js/gradeCore.js?v=10"), get = (p) => new Promise((ok) => S.watch(p, (s) => ok(s.data)));
    const items = (await get("gb/items")).list, hand = new Map(), out = [];
    for (const it of items) hand.set(it.id, await get("gb/s_" + it.id));
    for (const it of items) { const cells = G.cellsFor(it, per, names, { hand, asg: new Map(), imports: new Map() }); out.push({ title: it.title, id: it.id, pts: it.pts, cat: it.cat, cells: names.map((n, i) => { const c = cells.get(i) || {}; return c.x === "m" ? "M" : c.x === "ex" ? "EX" : c.f == null ? "" : Math.round(c.f * 100); }) }); }
    return out;
}, [T.per, T.names]);
gb.forEach((c) => console.log("  gb:", c.title.padEnd(44), c.cat, c.cells.join(" ")));
assert.equal(gb.length, nPapers - 2, "one column per paper sent, the typed Study Guide column reused; no quiz, no Sudoku");
assert.ok(!gb.some((c) => /Quiz|Sudoku/.test(c.title)));
const sgc = gb.find((c) => c.title === "Study Guide");
assert.equal(sgc.id, "typed1"); assert.equal(sgc.cat, "hw");
assert.deepEqual(sgc.cells, [100, 100, 100, "EX"], "Ben's paper came in from the spare; Dee stays Excused");
gb.filter((c) => c.id !== "typed1").forEach((c) => { assert.deepEqual(c.cells, [100, 100, 100, 100], c.title); assert.equal(c.pts, 100); });
assert.ok(gb.some((c) => c.cat === "hw" && c.id !== "typed1"), "the homework packet goes to Homework");
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("stack e2e passed");

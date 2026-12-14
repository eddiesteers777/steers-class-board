// Named copies with scan codes, the whole path in a browser: node tools/work/tag-e2e.mjs <shots>
// A made-up week (tools/board/word-fixture.json) and made-up names go into Week Review (?demo, nothing saved anywhere).
// "Print named copies" is pressed; the print job is caught, printed to a PDF, and every PDF page is read back with
// js/paperRead.js readTag, the same way a scanned stack will be. Every copy must read as its own student and paper,
// in order, and every page without a band must be a later page of the paper before it. Then the same pages are read
// again from a rotated, blurred, darker "phone photo" of each first page.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), "../board/word-fixture.json");
const week = JSON.parse(fs.readFileSync(FIX, "utf8")), CID = Object.keys(week.classes)[0];
const NAMES = ["Ava R.", "Ben T.", "Cy L.", "Dee M."];
const MOD = process.env.MOD === "1";   // Dec 14: Ben T. in the modified group gets the modified papers with his name
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
await ctx.addInitScript(() => { window.print = () => { const s = document.getElementById("packPrint"); window.__job = { html: s.innerHTML, n: s.querySelectorAll(".pk-tagged").length }; }; });
const r = await ctx.newPage(); r.on("pageerror", (e) => errs.push(e.message));
await r.goto("http://127.0.0.1:5000/review.html?week=" + week.id + "&step=print&demo"); await r.waitForTimeout(1500);
await r.$eval("button:text-is('Paste a week')", (b) => b.click()); await r.waitForSelector(".rv-paste textarea", { state: "attached" });
await r.$eval(".rv-paste textarea", (t, v) => { t.value = v; t.dispatchEvent(new Event("input", { bubbles: true })); }, JSON.stringify(week));
await r.$eval(".rv-paste .btn.go", (b) => b.click()); await r.waitForTimeout(2500);
const pers = await r.evaluate(async (cid) => (await import("/data/weeks.js?v=64")).PERIODS.filter((p) => p[1] === cid).map((p) => p[0]), CID);
assert.ok(pers.length, "a period for the class");
const per = pers[0];
await r.evaluate(async ([p, names]) => { const S = await import("/js/localStore.js?v=58"); await S.save("rosters/all", { periods: { [p]: names } }); }, [per, NAMES]);
if (MOD) await r.evaluate(async (p) => { const S = await import("/js/localStore.js?v=58"), CU = await import("/js/catchupCore.js?v=3"), { perKey } = await import("/js/profileCore.js?v=2"); await S.save("modgroup/" + perKey(p), CU.modWrite("Ben T.", true)); }, per);
await r.waitForSelector(".pk-tag", { state: "attached", timeout: 10000 });
await r.$eval(".pk-tag", (d) => { d.open = true; d.dispatchEvent(new Event("toggle")); });
const labels = await r.$$eval(".pk-tag .pk-tagpapers label", (ls) => ls.map((l) => l.textContent.trim()));
console.log("papers:", labels.join(" | "));
// leave one paper out, add one spare copy
await r.$eval(".pk-tag .pk-tagpapers input", (c) => { c.checked = false; c.dispatchEvent(new Event("change")); });
await r.$eval(".pk-tag .pk-tagrow select:nth-of-type(1)", () => {});
await r.$$eval(".pk-tag .pk-tagrow select", (s) => { s[1].value = "1"; s[1].dispatchEvent(new Event("change")); });
await r.waitForTimeout(300);
const note = await r.$eval(".pk-tag .pk-tagsum", (e) => e.textContent); console.log(note);
const nPapers = labels.length - 1, nCopies = NAMES.length + 1;
assert.equal(note, "Named copies: " + per + " period · " + nPapers + " papers · " + nPapers * nCopies + " copies");
if (MOD) console.log(await r.$eval(".pk-tag .pk-tagmod", (e) => e.textContent));
// the button sits beside Print class set
const row = await r.$$eval(".pk-class .rv-acts button", (bs) => bs.map((b) => b.textContent));
assert.equal(row[0], "Print class set"); assert.equal(row[1], "Print named copies");
await r.$eval(".pk-class .rv-acts button:nth-child(2)", (b) => b.click());
await r.waitForFunction(() => window.__job && /named copies sent|cut off/.test(document.getElementById("status").textContent), null, { timeout: 30000 });
const status = await r.$eval("#status", (e) => e.textContent); console.log("status:", status);
const job = await r.evaluate(() => window.__job);
assert.equal(job.n, nPapers * nCopies, "one sheet per paper per copy");
const runs = await r.evaluate(async () => { const S = await import("/js/localStore.js?v=58"); return await new Promise((ok) => S.watch("work/tags", (s) => ok(s.data && s.data.runs))); });
assert.ok(runs && runs.length === 1, "the run is saved before printing");
assert.deepEqual(runs[0].nm[per], NAMES);
const lines = runs[0].pp.map((p) => p.label), sw = runs[0].sw || {};
if (MOD) assert.ok(Object.keys(sw).length >= 1, "modified papers in the run");

// print the caught job to a PDF exactly as the print window would
await r.evaluate((h) => { const s = document.getElementById("packPrint"); s.innerHTML = h; document.body.dataset.print = "pack"; }, job.html);
await r.emulateMedia({ media: "print" }); await r.waitForTimeout(400);
const pdf = await r.pdf({ format: "Letter", preferCSSPageSize: true, printBackground: true });
fs.writeFileSync(path.join(OUT, "tagged.pdf"), pdf);
await r.emulateMedia({ media: "screen" });
await r.evaluate(() => { document.getElementById("packPrint").textContent = ""; delete document.body.dataset.print; });

// read every page back with the stack reader
const res = await r.evaluate(async ([b64, runs]) => {
    const R = await import("/js/paperRead.js?v=4"), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const file = new File([u], "stack.pdf", { type: "application/pdf" }), out = [];
    for await (const pic of R.picturesOf(file)) {
        const a = R.readTag(pic.c, runs);
        let b = null;
        if (a.ok) {   // a "phone photo": turned 7 degrees and upside down, blurred, greyer and darker
            const c = document.createElement("canvas"); c.width = Math.round(pic.c.width * 0.6); c.height = Math.round(pic.c.height * 0.6);
            const x = c.getContext("2d"); x.fillStyle = "#cfcac0"; x.fillRect(0, 0, c.width, c.height);
            x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI + 0.12); x.scale(0.55, 0.55); x.filter = "blur(1.2px) brightness(0.8) contrast(0.85)";
            x.drawImage(pic.c, -pic.c.width / 2, -pic.c.height / 2);
            b = R.readTag(c, runs);
        }
        out.push({ n: pic.n, ok: a.ok, why: a.why, paper: a.paper && a.paper.label, name: a.name, per: a.per, spare: !!a.spare, photo: b && (b.ok ? b.name + "|" + b.paper.label : "x:" + b.why), img: a.n === 1 ? a.img : null });
    }
    return out;
}, [pdf.toString("base64"), runs]);
const coded = res.filter((x) => x.ok), plain = res.filter((x) => !x.ok);
console.log("pdf pages:", res.length, "coded:", coded.length, "later pages:", plain.length, plain.length ? "(" + [...new Set(plain.map((x) => x.why))].join(",") + ")" : "");
assert.equal(coded.length, nPapers * nCopies, "every copy's first page reads (a modified copy takes the place of a regular one)");
assert.ok(plain.every((x) => x.why === "nomarks"), "a page without a band is a later page, never a misread band");
assert.ok(res[0].ok, "the stack starts with a coded page");
const want = [], mdN = MOD ? ["Ben T."] : [], swOf = (id) => Object.keys(sw).some((k) => sw[k] === id);
runs[0].pp.forEach((p) => { NAMES.forEach((n) => { const ok = sw[p.id] ? mdN.includes(n) : swOf(p.id) ? !mdN.includes(n) : true; if (ok) want.push(p.label + "|" + n); }); if (!sw[p.id]) want.push(p.label + "|"); });
assert.deepEqual(coded.map((x) => x.paper + "|" + x.name), want, "in order: paper by paper, roster order, then the spare");
assert.ok(coded.every((x) => x.per === per));
assert.equal(coded.filter((x) => x.spare).length, nPapers);
if (MOD) assert.ok(coded.some((x) => x.name === "Ben T." && /^Modified/.test(x.paper)), "Ben T. gets a modified paper");
const photoBad = coded.filter((x) => x.photo !== x.name + "|" + x.paper);
console.log("phone-photo reads:", coded.length - photoBad.length, "of", coded.length, photoBad.length ? JSON.stringify(photoBad.slice(0, 3).map((x) => x.photo)) : "");
assert.equal(photoBad.length, 0, "every band reads from a turned, blurred photo too");
// pages per paper: each paper's copies all have the same page count
const runsOfPages = []; res.forEach((x) => { if (x.ok) runsOfPages.push({ p: x.paper, n: 1 }); else runsOfPages[runsOfPages.length - 1].n++; });
const per1 = {}; runsOfPages.forEach((x) => { (per1[x.p] = per1[x.p] || new Set()).add(x.n); });
Object.entries(per1).forEach(([p, s]) => { console.log("  " + p + ": " + [...s].join("/") + " page(s) a copy"); assert.equal(s.size, 1, p + ": every copy the same length"); });
assert.equal(coded.length, want.length);
assert.deepEqual(errs, [], "no page errors");
// pictures of the first pages for a look
// for tools/work/stack-e2e.mjs: the saved run and what each PDF page is
fs.writeFileSync(path.join(OUT, "tagged.json"), JSON.stringify({ runs, per, names: NAMES, pages: res.map((x) => ({ ok: x.ok, paper: x.paper || "", name: x.name || "", spare: x.spare })) }));
await browser.close();
console.log("tag e2e passed");

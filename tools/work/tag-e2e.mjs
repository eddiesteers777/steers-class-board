// Named copies with scan codes, the whole path in a browser: node tools/work/tag-e2e.mjs <shots>
// A made-up week (tools/board/word-fixture.json) and made-up names go into Week Review (?demo, nothing saved anywhere).
// "Print N named copies" is pressed; the print job is caught, printed to a PDF, and every PDF page is read back with
// js/paperRead.js readTag, the same way a scanned stack will be. Dec 31: every page must read as its own student and
// paper (page 1 by its band, later pages by the foot code), in order, and the blank back an odd
// paper gets in a two-sided print must be seen as blank (its code still says whose it is). SIDES=1 prints one-sided (no blank backs); ODD=1 shortens two papers to an odd page count; MOD=1 has a modified group. Each page is read again from a turned, blurred, darker photo.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), "../board/word-fixture.json");
const week = JSON.parse(fs.readFileSync(FIX, "utf8")), CID = Object.keys(week.classes)[0];
if (process.env.ODD === "1") { const c = week.classes[CID]; c.quiz.items = c.quiz.items.slice(0, 2); c.homework.days = c.homework.days.slice(0, 1); }   // short papers: an odd number of pages
const NAMES = ["Ava R.", "Ben T.", "Cy L.", "Dee M."];
const MOD = process.env.MOD === "1";   // Dec 14: Ben T. in the modified group gets the modified papers with his name
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
await ctx.addInitScript(() => { window.print = () => { const s = document.getElementById("packPrint"); window.__job = { html: s.innerHTML, css: document.getElementById("packPages").textContent, n: s.querySelectorAll(".pk-tagged").length }; }; });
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
await r.waitForSelector(".pk-go:not([disabled])", { state: "attached", timeout: 10000 });
const SIDES = process.env.SIDES === "1" ? 1 : 2, open = (k) => r.$eval('.pk-class [data-menu$="|' + k + '"]', (b) => { if (b.getAttribute("aria-expanded") !== "true") b.click(); });
// one class card shows one amber button, one period list and three drop-downs, nothing else
assert.deepEqual(await r.$$eval(".pk-class .pk-acts > *", (n) => n.map((x) => x.tagName + ":" + x.className.split(" ").pop())), ["SELECT:pk-per", "DIV:pk-papers", "DIV:pk-opts", "BUTTON:pk-go", "DIV:pk-more"]);
await open("papers");
const labels = await r.$$eval(".pk-tagpapers label", (ls) => ls.map((l) => l.textContent.trim()));
console.log("papers:", labels.join(" | "));
// leave one paper out, add one spare copy
await r.$eval(".pk-tagpapers input", (c) => { c.checked = false; c.dispatchEvent(new Event("change")); });
await open("opts");
await r.$eval('[aria-label="Spare copies"]', (s) => { s.value = "1"; s.dispatchEvent(new Event("change")); });
await r.$eval('[aria-label="Sides"]', (s, v) => { s.value = v; s.dispatchEvent(new Event("change")); }, String(SIDES));
await r.keyboard.press("Escape"); await r.waitForTimeout(200);
assert.equal(await r.$(".pk-panel"), null, "Escape closes the drop-down");
const nPapers = labels.length - 1, nCopies = NAMES.length + 1;
assert.equal(await r.$eval(".pk-go", (e) => e.textContent), "Print " + nPapers * nCopies + " named copies");
if (MOD) console.log(await r.$eval(".pk-tagmod", (e) => e.textContent));
await r.$eval(".pk-go", (b) => b.click());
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
assert.ok(job.css, "the foot codes are in the print job");
await r.evaluate((j) => { const s = document.getElementById("packPrint"); s.innerHTML = j.html; let c = document.getElementById("packPages"); if (!c) { c = document.createElement("style"); c.id = "packPages"; document.head.appendChild(c); } c.textContent = j.css; document.body.dataset.print = "pack"; }, job);
await r.emulateMedia({ media: "print" }); await r.waitForTimeout(400);
const pdf = await r.pdf({ format: "Letter", preferCSSPageSize: true, printBackground: true });
fs.writeFileSync(path.join(OUT, "tagged.pdf"), pdf);
await r.emulateMedia({ media: "screen" });
await r.evaluate(() => { document.getElementById("packPrint").textContent = ""; delete document.body.dataset.print; });

// read every page back with the stack reader
const res = await r.evaluate(async ([b64, runs]) => {
    const R = await import("/js/paperRead.js?v=5"), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const file = new File([u], "stack.pdf", { type: "application/pdf" }), out = [];
    for await (const pic of R.picturesOf(file)) {
        const a = R.readTag(pic.c, runs), blank = !a.first && R.isBlank(pic.c, a.ok ? a.turn : null);
        let b = null;
        if (a.ok) {   // a "phone photo": turned 7 degrees and upside down, blurred, greyer and darker
            const c = document.createElement("canvas"); c.width = Math.round(pic.c.width * 0.6); c.height = Math.round(pic.c.height * 0.6);
            const x = c.getContext("2d"); x.fillStyle = "#cfcac0"; x.fillRect(0, 0, c.width, c.height);
            x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI + 0.12); x.scale(0.55, 0.55); x.filter = "blur(1.2px) brightness(0.8) contrast(0.85)";
            x.drawImage(pic.c, -pic.c.width / 2, -pic.c.height / 2);
            b = R.readTag(c, runs);
        }
        out.push({ n: pic.n, ok: a.ok, first: !!a.first, foot: !!a.foot, blank, turn: a.turn, pturn: b && b.turn, id: a.paper && a.paper.id, why: a.why, paper: a.paper && a.paper.label, name: a.name, per: a.per, spare: !!a.spare, photo: b && (b.ok ? b.name + "|" + b.paper.label : "x:" + b.why), img: a.n === 1 ? a.img : null });
    }
    return out;
}, [pdf.toString("base64"), runs]);
const coded = res.filter((x) => x.ok && x.first), backs = res.filter((x) => x.blank), read = res.filter((x) => x.ok);
console.log("pdf pages:", res.length, "read:", read.length, "copies:", coded.length, "blank backs:", backs.length);
assert.equal(coded.length, nPapers * nCopies, "every copy's first page reads (a modified copy takes the place of a regular one)");
assert.ok(read.every((x) => x.foot), "every printed page has its foot code");
assert.equal(read.length, res.length, "blank backs too, so work written on one still files");
assert.ok(read.every((x) => x.turn === 0), "a page that is up stays up");
if (process.env.ODD === "1" && SIDES === 2) assert.ok(backs.length > 0, "an odd paper gets a blank back");
if (SIDES === 1) assert.equal(backs.length, 0, "one-sided adds no blank pages");
assert.ok(res[0].ok, "the stack starts with a coded page");
const want = [], mdN = MOD ? ["Ben T."] : [], swOf = (id) => Object.keys(sw).some((k) => sw[k] === id);
runs[0].pp.forEach((p) => { NAMES.forEach((n) => { const ok = sw[p.id] ? mdN.includes(n) : swOf(p.id) ? !mdN.includes(n) : true; if (ok) want.push(p.label + "|" + n); }); if (!sw[p.id]) want.push(p.label + "|"); });
assert.deepEqual(coded.map((x) => x.paper + "|" + x.name), want, "in order: paper by paper, roster order, then the spare");
assert.ok(coded.every((x) => x.per === per));
assert.equal(coded.filter((x) => x.spare).length, nPapers);
if (MOD) assert.ok(coded.some((x) => x.name === "Ben T." && /^Modified/.test(x.paper)), "Ben T. gets a modified paper");
const photoBad = read.filter((x) => x.photo !== x.name + "|" + x.paper);
console.log("phone-photo reads:", read.length - photoBad.length, "of", read.length, photoBad.length ? JSON.stringify(photoBad.slice(0, 3).map((x) => x.photo)) : "");
assert.equal(photoBad.length, 0, "every page reads from a turned, blurred photo too");
assert.ok(read.every((x) => x.pturn === 2), "an upside-down page is known to be upside down");
// pages per paper: each paper's copies all have the same page count
const runsOfPages = []; res.forEach((x, i) => { if (x.ok && x.first) { runsOfPages.push({ p: x.paper, id: x.id, who: x.name, n: 1, at: i }); return; } const c = runsOfPages[runsOfPages.length - 1]; if (x.blank) return; assert.equal(x.paper + "|" + x.name, c.p + "|" + c.who, "a later page carries its own student's code"); c.n++; });
if (SIDES === 2) assert.ok(runsOfPages.every((c) => c.at % 2 === 0), "every student starts on the front of a sheet");
const said = Object.fromEntries(runs[0].pp.map((p) => [p.id, p.n])); runsOfPages.forEach((c) => assert.equal(said[c.id], c.n, c.p + ": the saved page count is the printed one"));
const per1 = {}; runsOfPages.forEach((x) => { (per1[x.p] = per1[x.p] || new Set()).add(x.n); });
Object.entries(per1).forEach(([p, s]) => { console.log("  " + p + ": " + [...s].join("/") + " page(s) a copy"); assert.equal(s.size, 1, p + ": every copy the same length"); });
assert.equal(coded.length, want.length);
assert.deepEqual(errs, [], "no page errors");
// pictures of the first pages for a look
// for tools/work/stack-e2e.mjs: the saved run and what each PDF page is
fs.writeFileSync(path.join(OUT, "tagged.json"), JSON.stringify({ runs, per, names: NAMES, pages: res.map((x) => ({ ok: x.ok, id: x.id, first: x.first, blank: x.blank, paper: x.paper || "", name: x.name || "", spare: x.spare })) }));
await browser.close();
console.log("tag e2e passed");

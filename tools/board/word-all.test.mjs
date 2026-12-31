// Download as Word, phase 2 (Nov 28, Eddie: "Go to phase 2"): every paper type as a .docx.
// A made-up week with every paper type (tools/board/word-fixture.json, one class) goes into Week Builder, where every
// paper's Word button must download a readable .docx, and into Week Review, whose "Word files" button must download
// one .zip with every paper and key. Checks per paper: the zip and its XML read, every fraction drawn on the page is
// a Word fraction, every picture is a PNG, no "undefined" or raw {a/b} markup. Nothing saved anywhere.
// node tools/board/word-all.test.mjs <shots>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), "word-fixture.json");
const week = JSON.parse(fs.readFileSync(FIX, "utf8")), CID = Object.keys(week.classes)[0];
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
let checks = 0;

function unzip(buf) {   // a stored zip's files, by name
    const files = {}; let end = buf.length - 22; while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
    assert.ok(end >= 0, "a zip end record");
    let at = buf.readUInt32LE(end + 16); const n = buf.readUInt16LE(end + 10);
    for (let i = 0; i < n; i++) {
        assert.equal(buf.readUInt32LE(at), 0x02014b50); const size = buf.readUInt32LE(at + 20), nl = buf.readUInt16LE(at + 28), off = buf.readUInt32LE(at + 42);
        const name = buf.slice(at + 46, at + 46 + nl).toString(); const ln = buf.readUInt16LE(off + 26), le = buf.readUInt16LE(off + 28);
        files[name] = buf.slice(off + 30 + ln + le, off + 30 + ln + le + size); at += 46 + nl;
    }
    return files;
}
const count = (s, x) => s.split(x).length - 1;
/** Check one .docx's bytes; fr / pics: how many fractions and pictures the page drew. */
async function checkDocx(page, label, buf, fr, pics) {
    const f = unzip(buf), x = f["word/document.xml"]; assert.ok(x, label + ": has a document");
    const xml = x.toString();
    const bad = await page.evaluate((s) => !!new DOMParser().parseFromString(s, "application/xml").querySelector("parsererror"), xml);
    assert.equal(bad, false, label + ": the Word XML reads");
    assert.equal(count(xml, "<m:f>"), fr, label + ": " + fr + " fractions on the page, the same number of Word fractions");
    const imgs = Object.keys(f).filter((k) => k.startsWith("word/media/"));
    assert.equal(imgs.length, pics, label + ": every picture is in the file");
    imgs.forEach((k) => assert.equal(f[k].slice(1, 4).toString(), "PNG", label + ": " + k + " is a PNG"));
    const text = xml.replace(/<[^>]+>/g, "");
    assert.ok(!/\[object|\bNaN\b/.test(text), label + ": no [object] or NaN text");   // "undefined" can be real math (an undefined slope)
    assert.ok(!/\{[^{}]*\/[^{}]*\}/.test(text), label + ": no raw {a/b} markup");
    assert.ok(text.trim().length > 20, label + ": has words");
}

/* ---------- Week Builder: every Word button ---------- */
let p = null, onPage = 0;
async function openBuilder() {   // Chrome holds back an 11th file from one page until the teacher allows more; a fresh page each 8
    if (p) await p.close();
    p = await ctx.newPage(); p.on("pageerror", (e) => errs.push("builder: " + e.message)); onPage = 0;
    await p.goto("http://127.0.0.1:5000/builder.html?demo"); await p.waitForSelector("#weekSel option", { state: "attached" }); await p.waitForTimeout(800);
    const asPublished = Object.assign({}, week, { id: "week5" });   // Week Builder only opens a week the site has
    await p.setInputFiles("#import", { name: "week.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(asPublished)) });
    await p.waitForTimeout(1500);
    assert.match(await p.$eval("#status", (e) => e.textContent), /loaded/);
}
await openBuilder(); checks++;
const which = await p.$$eval("button[id^=word_], #wordSheet, #wordKey", (bs) => bs.filter((b) => b.offsetParent).map((b) => b.id));
// every notes day: the notes pair is downloaded for each day that has notes
const noteDays = await p.$$eval("#notesDay option", (o) => o.map((x) => x.value));
const got = [];
async function grab(id, day) {
    if (onPage >= 8) { await openBuilder(); }
    if (day != null) { await p.selectOption("#notesDay", day); await p.waitForTimeout(500); }
    onPage++;
    const box = await p.evaluate((id) => {
        const map = { wordSheet: "paperSheet", wordKey: "paperKey", word_notes: "paperNotes", word_noteskey: "paperNotesKey", word_sg: "paperSG", word_sgkey: "paperSGKey", word_sd: "paperSD", word_sdkey: "paperSDKey" };
        const b = document.getElementById(map[id] || "paper_" + id.replace(/^word_/, "")), sh = b && b.querySelector(".sheet");
        return sh ? { fr: sh.querySelectorAll(".frac").length, pics: sh.querySelectorAll("svg").length } : null;
    }, id);
    assert.ok(box, id + ": its paper is on the page");
    const [d] = await Promise.all([p.waitForEvent("download", { timeout: 60000 }), p.click("#" + id)]);
    const name = d.suggestedFilename(), f = path.join(OUT, "wb-" + name); await d.saveAs(f);
    assert.ok(name.endsWith(".docx") && name.includes("(" + week.classes[CID].label), id + ": named like the printed paper (" + name + ")");
    await checkDocx(p, id + " (" + name + ")", fs.readFileSync(f), box.fr, box.pics); got.push(name); if (process.env.WORD_LOG) console.log("ok", id, name);
}
for (const id of which.filter((x) => x !== "word_notes" && x !== "word_noteskey")) await grab(id);
for (const v of noteDays) { await grab("word_notes", v); await grab("word_noteskey", v); }
checks += got.length;
const expectIds = ["wordSheet", "wordKey", "word_sg", "word_sgkey", "word_sd", "word_sdkey", "word_quiz", "word_quizkey", "word_mod", "word_modkey", "word_modsg", "word_modsgkey", "word_modhw", "word_modhwkey", "word_subplan", "word_subws", "word_subwskey", "word_sudoku", "word_sudokukey", "word_hw", "word_hwkey"];
expectIds.forEach((id) => assert.ok(which.includes(id), "Week Builder has a Word button for " + id)); checks++;
assert.ok(which.some((x) => /^word_modnotes\d$/.test(x)), "a Word button for modified notes"); checks++;
assert.equal(new Set(got).size, got.length, "every Word file has its own name"); checks++;

/* ---------- Week Review: one Word file per paper (Nov 30, Eddie: "download each individual document separately") ----------
   The page saves each file with a link click; this test records those saves (name and file) instead of letting the browser
   download 29 files, so Chrome's "allow multiple downloads" question never gets in the way. */
const rctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
await rctx.addInitScript(() => {
    const blobs = new Map(), make = URL.createObjectURL.bind(URL); window.__dl = [];
    URL.createObjectURL = (b) => { const u = make(b); blobs.set(u, b); return u; };
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download && blobs.has(this.href)) { window.__dl.push({ name: this.download, blob: blobs.get(this.href) }); return; } return click.call(this); };
});
const r = await rctx.newPage(); r.on("pageerror", (e) => errs.push("review: " + e.message));
await r.goto("http://127.0.0.1:5000/review.html?week=" + week.id + "&step=print&demo"   /* Dec 1 (#204): the papers live on the Print step */); await r.waitForTimeout(1500);
// Paste a week is on the Check step's bar, hidden on Print: press it from script, then paste
await r.$eval("button:text-is('Paste a week')", (b) => b.click()); await r.waitForSelector(".rv-paste textarea", { state: "attached" });
await r.$eval(".rv-paste textarea", (t, v) => { t.value = v; t.dispatchEvent(new Event("input", { bubbles: true })); }, JSON.stringify(week));
await r.$eval(".rv-paste .btn.go", (b) => b.click()); await r.waitForTimeout(2500);
const want = await r.evaluate(async (w) => { const B = await import("/js/stdBank.js?v=6"), bank = await B.loadStdBank();   // the same list Week Review shows (a sub day adds its Worksheet Styles sheet)
    return (await import("/js/weekPapers.js?v=7")).papersFor(w, Object.keys(w.classes)[0], { bank, inClass: B.inClass }).map((x) => x.file); }, week);
await r.waitForSelector('#paper [data-menu$="|more"]', { state: "attached", timeout: 30000 }); await r.$eval('#paper [data-menu$="|more"]', (b) => b.click());   // Dec 31: under More
await r.waitForFunction((n) => document.querySelectorAll("#paper .pk-list li").length >= n, want.length, { timeout: 30000 });
await r.click('.pk-item:has-text("Word files")');
await r.waitForFunction((n) => window.__dl.length >= n && /Word files downloaded/.test(document.getElementById("status").textContent), want.length, { timeout: 240000 });
const files = await r.evaluate(async () => Promise.all(window.__dl.map(async (f) => ({ name: f.name, type: f.blob.type, bytes: Array.from(new Uint8Array(await f.blob.arrayBuffer())) }))));
const names = files.map((f) => f.name);
assert.equal(files.length, want.length, "one Word file per paper and key (" + want.length + ")"); checks++;
want.forEach((w) => assert.ok(names.includes(w + ".docx"), "downloaded: " + w)); checks++;
assert.equal(new Set(names).size, names.length, "every file has its own name"); checks++;
for (const f of files) {
    assert.equal(f.type, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", f.name + " is a Word file");
    const parts = unzip(Buffer.from(f.bytes)); assert.ok(parts["word/document.xml"], f.name + " reads");
}
checks++;
assert.match(await r.$eval("#status", (e) => e.textContent), new RegExp(want.length + " Word files downloaded, one per paper")); checks++;
await rctx.close();

assert.deepEqual(errs, []);
console.log("word, every paper: " + checks + " checks passed (" + got.length + " papers from Week Builder, " + names.length + " from Week Review)");
await browser.close();

// Download as Word, phase 1 (Nov 28, Eddie: "Can I download them as word docs just in case I need to edit them"; "Go").
// Week Builder's bellringer sheet and key come down as .docx files made in the browser (js/wordDoc.js): real stacked
// fractions (Word equations), superscripts, tables and pictures. Published Week 5 and a made-up week, nothing saved.
// node tools/board/word.test.mjs <shots>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true }), p = await ctx.newPage();
p.on("pageerror", (e) => errs.push(e.message));

/** The files inside a stored (uncompressed) zip, read from its central directory. */
function unzip(buf) {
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
let checks = 0;

await p.goto("http://127.0.0.1:5000/builder.html?demo"); await p.waitForSelector("#weekSel option", { state: "attached" }); await p.waitForTimeout(800);
await p.$eval("#weekSel", (s) => { s.value = "week5"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await p.waitForTimeout(800);   // Dec 1 (#204): the Plan row picks the week, so the page's own picker is hidden
await p.selectOption("#classSel", "7th"); await p.waitForTimeout(800);
const got = {};
for (const id of ["wordSheet", "wordKey"]) {
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("#" + id)]);
    const f = path.join(OUT, d.suggestedFilename()); await d.saveAs(f); got[id] = { name: d.suggestedFilename(), files: unzip(fs.readFileSync(f)) };
}
assert.equal(got.wordSheet.name, "0 Weekly - Bellringer (Mon-Fri) (7th Grade).docx"); checks++;
assert.equal(got.wordKey.name, "0 Weekly - TEACHER KEY - Bellringer (7th Grade).docx"); checks++;
for (const g of Object.values(got)) {
    for (const part of ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml", "word/_rels/document.xml.rels"]) assert.ok(g.files[part], g.name + " has " + part);
}
checks++;
const sheet = got.wordSheet.files["word/document.xml"].toString(), key = got.wordKey.files["word/document.xml"].toString();
// Week 5, 7th Grade: the student sheet has 17 fraction pieces drawn on the page; every one is a Word equation
const onPage = await p.$$eval("#paperSheet .sheet .frac", (f) => f.length);
assert.ok(onPage > 0); assert.equal(count(sheet, "<m:f>"), onPage, "every fraction on the sheet is a stacked Word fraction"); checks++;
assert.ok(!/\{\d+\/\d+\}/.test(sheet), "no raw {a/b} markup left in the Word file"); checks++;
assert.equal(count(sheet, "Answer: "), 15, "15 problems, 15 answer lines"); checks++;
assert.ok(sheet.includes("Monday 11/16/26") && sheet.includes("Friday 11/20/26"), "day headings"); checks++;
assert.ok(count(key, "<w:tbl>") === 1 && count(key, "<w:tr>") === 6, "the key's answer table: a header and five days"); checks++;
assert.equal(count(key, "<m:f>"), await p.$$eval("#paperKey .sheet .frac", (f) => f.length), "the key's fractions are Word fractions too"); checks++;
assert.equal(await p.$eval("#status", (e) => e.textContent), "Word file saved to your Downloads"); checks++;

// a made-up week: an exponent, a fraction inside a fraction, a graph and a table picture
const syn = await p.evaluate(async () => {
    const S = await import("/js/weekSheets.js?v=66"), W = await import("/js/wordDoc.js?v=5");
    const week = { monday: "2026-11-30", dates: "November 30–December 4", label: "Week 6", classes: { "8th": { label: "8th Grade", days: [
        { problems: [{ q: "Simplify 3^{2} × 3^{−4}.", a: "{1/9}" }, { q: "Which point is on the line? [[graph {\"x\":[-5,5],\"y\":[-5,5],\"pts\":[[1,2],[3,-1]]}]]", a: "(1, 2)" }] },
        { problems: [{ q: "Find {{2/3}/{5/6}}.", a: "{4/5}" }, { q: "Is this a function? [[table {\"cols\":[\"x\",\"y\"],\"rows\":[[1,3],[2,5]]}]]", a: "Yes" }] }, { problems: [] }, { problems: [] }, { problems: [] }] } } };
    const host = document.createElement("div"); document.querySelector("main").appendChild(host);
    const sh = S.bellringerSheet(week, "8th"); host.appendChild(sh); await new Promise((r) => setTimeout(r, 200));
    const b = await W.sheetToDocx(sh, { title: "test" }); host.remove(); return Array.from(new Uint8Array(await b.arrayBuffer()));
});
fs.writeFileSync(path.join(OUT, "word-made-up.docx"), Buffer.from(syn));
const sf = unzip(Buffer.from(syn)), sx = sf["word/document.xml"].toString();
assert.equal(count(sx, "<m:f>"), 3, "a fraction inside a fraction is three Word fractions"); checks++;
assert.ok(/<w:vertAlign w:val="superscript"\/><\/w:rPr><w:t xml:space="preserve">2</.test(sx) && sx.includes(">−4<"), "exponents are superscripts"); checks++;
assert.ok(sf["word/media/image1.png"] && sf["word/media/image1.png"].slice(1, 4).toString() === "PNG", "the graph is a PNG picture"); checks++;
assert.ok(sx.includes("<w:drawing>") && sf["word/_rels/document.xml.rels"].toString().includes("media/image1.png"), "the picture is placed in the page"); checks++;
assert.equal(count(sx, "<w:tbl>"), 3, "the x/y table picture is a Word table (inside the 2 days' question/work tables, Nov 30)"); checks++;

assert.deepEqual(errs, []);
console.log("word: " + checks + " checks passed");
await browser.close();

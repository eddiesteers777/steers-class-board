// Download as Word, phase 3 (Nov 28, Eddie: "Phase 3 go"): "Save the whole week to Google Drive" sends each paper as
// the Word file the Word buttons make, for Google to turn into a Doc (stacked fractions survive). Google is played by
// this test (no account, no network): every request to googleapis.com is answered here and the uploads are read back.
// Also: if Google turns down a Word file, that paper goes up the older way (a web page) and the save carries on.
// Made-up week (tools/board/word-fixture.json). node tools/board/word-drive.test.mjs <shots>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const week = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "word-fixture.json"), "utf8"));
const browser = await chromium.launch(), errs = [];
let checks = 0;

async function run(refuseWord) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => sessionStorage.setItem("anchorboard-drive-token", JSON.stringify({ token: "test-token", until: Date.now() + 3600e3 })));
    const ups = [], folders = []; let n = 0;
    await ctx.route("https://www.googleapis.com/**", async (route) => {
        const req = route.request(), url = req.url(), body = req.postDataBuffer();
        assert.equal(req.headers()["authorization"], "Bearer test-token");
        const reply = (o, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(o) });
        if (url.includes("/upload/drive/v3/files")) {
            const text = body.toString("latin1"), meta = JSON.parse(/\r\n\r\n(\{.*?\})\r\n--/s.exec(text)[1]);
            const type = /\r\n--[^\r]+\r\nContent-Type: ([^\r]+)\r\n\r\n(?!\{)/.exec(text)[1];
            const isWord = type.includes("wordprocessingml");
            if (isWord && refuseWord) return reply({ error: { message: "Unsupported conversion", errors: [{ reason: "badContent" }] } }, 400);
            ups.push({ name: meta.name, as: meta.mimeType, type, parents: meta.parents, bytes: body.length, fracs: isWord ? null : (text.match(/⁄/g) || []).length });
            return reply({ id: "doc" + (++n), name: meta.name, webViewLink: "https://docs.google.com/d/doc" + n });
        }
        if (req.method() === "POST" && /\/drive\/v3\/files\?fields=id/.test(url)) { const m = JSON.parse(body.toString()); folders.push(m.name); return reply({ id: "folder-" + m.name }); }
        if (req.method() === "GET" && /\/drive\/v3\/files\?/.test(url)) return reply({ files: [] });   // no folder there yet
        if (req.method() === "GET" && /\/drive\/v3\/files\/[^?]+/.test(url)) return reply({ id: "x", trashed: false });
        return reply({ error: { message: "not in the test: " + url } }, 500);
    });
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await p.goto("http://127.0.0.1:5000/review.html?demo"); await p.waitForTimeout(1200);
    const res = await p.evaluate(async (w) => {
        const { saveToDrive } = await import("/js/weekPack.js?v=7"), { allPapers } = await import("/js/weekPapers.js?v=6");
        const kept = []; const backup = { driveRoot: async () => ({ S: {}, root: "root-folder" }), keepDrive: async (S) => { kept.push(Object.keys(S.lessons || {}).length); } };
        const steps = []; const r = await saveToDrive(w, allPapers(w), backup, (t) => steps.push(t));
        return { r, kept, steps: steps.length };
    }, week);
    await ctx.close();
    return { res, ups, folders };
}

/* Google takes the Word files */
const a = await run(false), papers = 29;
assert.equal(a.res.r.made, papers, "every paper saved"); checks++;
assert.equal(a.res.r.plain, 0, "none needed the older way"); checks++;
assert.deepEqual(a.res.r.failed, []); checks++;
assert.equal(a.ups.length, papers); checks++;
a.ups.forEach((u) => {
    assert.equal(u.type, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", u.name + " goes up as a Word file");
    assert.equal(u.as, "application/vnd.google-apps.document", u.name + " is turned into a Google Doc");
    assert.ok(u.bytes > 3000, u.name + " has content");
});
checks++;
assert.ok(a.ups.every((u) => !u.name.endsWith(".docx")), "Doc names have no .docx on the end"); checks++;
assert.ok(a.folders.includes("Lessons") && a.folders.includes("8th Grade") && a.folders.includes("Alternate Assignments"), "the usual folders: " + a.folders.join(" > ")); checks++;
const alt = a.ups.filter((u) => /Modified/.test(u.name));
assert.ok(alt.length > 0 && alt.every((u) => u.parents[0] === "folder-Alternate Assignments"), "modified papers in Alternate Assignments"); checks++;
assert.ok(a.res.kept.at(-1) === papers, "Drive settings remember every saved Doc"); checks++;

/* Google turns the Word files down: the older way, and the save still finishes */
const b = await run(true);
assert.equal(b.res.r.made, papers); assert.equal(b.res.r.plain, papers, "each fell back to the older way"); assert.deepEqual(b.res.r.failed, []); checks++;
assert.ok(b.ups.every((u) => u.type === "text/html" && u.as === "application/vnd.google-apps.document"), "the older way is a web page turned into a Doc"); checks++;

assert.deepEqual(errs, []);
console.log("word to Drive: " + checks + " checks passed (" + papers + " papers as Word files; fallback checked)");
await browser.close();

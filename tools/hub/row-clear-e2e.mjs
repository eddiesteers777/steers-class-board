// Block Drop's row clear (Dec 22 2026; js/rowClear.js) in the real game on the sample page: full rows burst, the grid comes
// back exactly as the rules say, the next piece waits, and calm devices get a plain fade. node tools/hub/row-clear-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || ""; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch(), errs = [];
async function clear(viewport, tag, rows, calm) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: calm ? "reduce" : "no-preference" }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(BASE + "/hub.html?demo&view=arcade"); await page.click(".ar-cabbd:not(.cl-cab) .ar-play"); await page.waitForSelector(".bd-pick");
    await page.click(".bd-pill:has-text('Multiplication')"); await page.click(".bd-mode:has-text('Block Drop')"); await page.click(".bd-playbtn"); await page.waitForSelector(".bd-dgrid"); await page.click(".ar-gx"); await page.waitForSelector(".bd-pick");
    // nine of ten squares full in the bottom rows, two loose blocks above, and a long piece on its way
    await page.evaluate((rows) => { const k = Object.keys(localStorage).find((x) => x.endsWith(":board:drop")), v = JSON.parse(localStorage.getItem(k)), L = "OTSZJLOTS"; v.b.g = v.b.g.map((_, y) => (y >= 16 - rows ? [...L].map((c, i) => L[(i + y) % 9]).join("") + "." : y >= 14 - rows ? "ZZ...JJ..." : ".........." )); v.b.q = ["I"].concat(v.b.q); localStorage.setItem(k, JSON.stringify(v)); }, rows);
    await page.click(".bd-playbtn"); await page.waitForSelector(".bd-dgrid");
    const a = await page.evaluate(async () => { const k = Object.keys(localStorage).find((x) => x.endsWith(":board:drop")), s = JSON.parse(localStorage.getItem(k)), A = await import("/js/arcadeCore.js?v=4"), F = await import("/js/factCore.js?v=3"); void A; return F.answerOf(F.deck("mul", 12, s.seed, 200)[s.n % 200]); });
    for (const d of String(a)) await page.keyboard.press(d); await page.keyboard.press("Enter"); await page.waitForSelector(".bd-dgrid i.cur");
    await page.keyboard.press("ArrowUp"); for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    const t0 = Date.now(); await page.keyboard.press(" "); await page.waitForSelector(".bd-clr"); assert.equal(await page.locator(".bd-dwrap.clr").count(), 1, "the grid waits underneath"); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".bd-board")).opacity !== "0"), true);
    if (SHOTS) for (let i = 0; i < 4; i++) await page.screenshot({ path: path.join(SHOTS, tag + i + ".png") });
    await page.waitForSelector(".bd-dwrap:not(.clr)"); await page.waitForFunction(() => !document.querySelector(".bd-clr")); assert.ok(Date.now() - t0 < 6000);
    const st = await page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.endsWith(":board:drop")), b = JSON.parse(localStorage.getItem(k)).b; return { g: b.g.join(""), rows: b.rows, view: [...document.querySelectorAll(".bd-dgrid i")].map((i) => (/^p([A-Z])/.exec(i.className) || [0, "."])[1]).join("") }; });
    assert.equal(st.rows, rows); assert.equal(st.view, st.g, "the grid on screen is the grid the rules left"); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".bd-dgrid i")).visibility), "visible");
    assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), "no sideways scroll"); ok(tag + ": " + rows + (rows > 1 ? " rows clear" : " row clears") + ", then the grid is right"); await ctx.close();
}
await Promise.all([clear({ width: 1366, height: 768 }, "chromebook", 4), clear({ width: 390, height: 844 }, "phone", 1), clear({ width: 1366, height: 768 }, "calm", 2, true)]);
assert.deepEqual(errs, []); ok("no page errors"); await browser.close(); server.close();

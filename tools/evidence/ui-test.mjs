// My Evidence in a real browser, sample data only: node tools/evidence/ui-test.mjs [screenshot folder]
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs/promises"; import path from "node:path"; import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(new URL("../..", import.meta.url).pathname), shots = process.argv[2];
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer(async (q, r) => { try { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": T[path.extname(f)] || "text/plain" }).end(await readFile(f)); } catch { r.writeHead(404).end(); } }).listen(0);
const url = "http://localhost:" + srv.address().port + "/evidence.html?demo", b = await chromium.launch();
for (const [name, vp] of [["chromebook", { width: 1366, height: 768 }], ["phone", { width: 390, height: 844 }]]) {
    const cx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] }), p = await cx.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(String(e))); await p.goto(url);
    await p.addInitScript(() => {}); await p.evaluate(() => { window.printed = 0; window.print = () => { window.printed++; }; });
    await p.getByRole("button", { name: /Indicator 22/ }).click();
    await p.locator('[data-k="a"]').selectOption("v1"); await p.locator('[data-k="b"]').selectOption("t1");
    const say = p.locator(".evSay"); await say.waitFor();
    assert.match(await say.textContent(), /8 students took both/); assert.match(await say.textContent(), /first try, before corrections: 62\.5% average, 2 at 80% or higher, 5 from 60% to 79%|first try, before corrections: 62\.5% average/);
    assert.match(await say.textContent(), /Only the first one covered 8\.4\./);
    await p.getByRole("button", { name: "After corrections" }).click(); assert.match(await say.textContent(), /grades after corrections: 81\.3% average/); await p.getByRole("button", { name: "First try" }).click();
    await p.locator("#f_ctx").fill("My class (2nd) with Avery."); const w = p.locator(".evBox", { has: p.locator("#f_ctx") });
    assert.match(await w.locator(".evWarn").textContent(), /Avery/); await w.getByRole("button", { name: "Change to [ ]" }).click(); assert.equal(await p.locator("#f_ctx").inputValue(), "My class [2nd] with Avery.");
    await w.getByRole("button", { name: "Copy" }).click(); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), "My class [2nd] with Avery.");
    await p.getByRole("button", { name: "Make the evidence PDF" }).click(); assert.equal(await p.evaluate(() => window.printed), 0, "nothing filled, no PDF");
    await p.locator("#f_desc").fill("Sample text: a review game the day before the unit test."); await p.locator("#f_noI").fill("Sample text: what I did next.");
    await p.getByRole("button", { name: "Make the evidence PDF" }).click(); assert.equal(await p.evaluate(() => window.printed), 1);
    const sheet = await p.locator("#sheet").textContent(); assert.ok(!/Avery|Jordan/.test(sheet)); assert.match(sheet, /Class results/);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no sideways scroll on " + name);
    // the words survive switching indicators
    await p.waitForTimeout(1400); await p.getByRole("button", { name: /Indicator 21/ }).click(); assert.equal(await p.locator("#f_before").count(), 1);
    await p.getByRole("button", { name: /Indicator 22/ }).click(); assert.match(await p.locator("#f_desc").inputValue(), /review game/);
    const small = await p.evaluate(() => [...document.querySelectorAll("main button, main select, main textarea")].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.slice(0, 30) + x.getBoundingClientRect().height)); assert.deepEqual(small, []);
    assert.deepEqual(errs, []);
    if (shots) { await p.locator("#f_ctx").fill(""); await p.waitForTimeout(300); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: shots + "/" + name + "-top.png" }); await p.screenshot({ path: shots + "/" + name + "-full.png", fullPage: true }); if (name === "chromebook") await p.pdf({ path: shots + "/sample-evidence.pdf", preferCSSPageSize: true }); }
    await cx.close();
}
await b.close(); srv.close(); console.log("evidence page: ok");

import assert from "node:assert/strict";
import { execSync } from "node:child_process";
const pw = await import(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/@playwright/mcp/node_modules/playwright/index.js");
const { chromium } = pw.default || pw;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined }), page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
page.on("pageerror", (e) => { throw e; });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
await page.goto("http://127.0.0.1:5000/assign.html?demo");
await page.waitForSelector(".asCard", { timeout: 30000 });

await page.evaluate(async () => {
    const store = await import("/js/localStore.js?v=57");
    const read = (path) => new Promise((resolve) => {
        const un = store.watch(path, (s) => { if (!s.pending) { un(); resolve(s.data); } });
    });
    const original = await read("asg/a_demo1"), index = await read("asg/index");
    const second = Object.assign({}, original, { id: "demo2", code: "434343", title: "Another open assignment" });
    await store.save("asg/a_demo2", second);
    await store.save("asg/index", Object.assign({}, index, {
        list: index.list.concat([{ id: "demo2", title: second.title, type: second.type, cls: second.cls, periods: second.periods, code: second.code, status: second.status, at: second.at, due: second.due, n: second.skills.length }]),
    }));
});
await page.waitForSelector(".asCard:has-text('Another open assignment')", { timeout: 10000 });
await page.click(".asCard:has-text('Slope and rate of change practice')");
await page.waitForSelector(".asResTabs", { timeout: 10000 });

await page.evaluate(() => { document.querySelector("#out .asHead").dataset.redrawCheck = "keep"; });
await page.evaluate(() => window.__asgDemoRooms._set("asg/434343/p/student", { per: "1st", ni: 0, nm: "Ava", at: Date.now(), lg: [], ans: {}, done: false }));
await page.waitForTimeout(250);
assert.equal(await page.locator("#out .asHead").getAttribute("data-redraw-check"), "keep", "an unrelated assignment entry must not rebuild the open results page");

await page.evaluate(async () => {
    const store = await import("/js/localStore.js?v=57");
    const def = await new Promise((resolve) => {
        const un = store.watch("asg/a_demo2", (s) => { if (!s.pending) { un(); resolve(s.data); } });
    });
    await store.save("asg/a_demo2", Object.assign({}, def, { title: "Another open assignment, updated" }));
});
await page.waitForTimeout(250);
assert.equal(await page.locator("#out .asHead").getAttribute("data-redraw-check"), "keep", "an unrelated assignment definition must not rebuild the open results page");

await page.evaluate(() => window.__asgDemoRooms._set("asg/424242/p/dev0", { per: "1st", ni: 0, nm: "Ava", at: Date.now(), lg: [], ans: {}, done: false }));
await page.waitForTimeout(250);
assert.equal(await page.locator("#out .asHead").getAttribute("data-redraw-check"), null, "the selected assignment's new entries still rebuild its results");
await browser.close();
console.log("irrelevant assignment entry redraw test passed");

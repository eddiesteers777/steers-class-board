import assert from "node:assert/strict";
import { execSync } from "node:child_process";
const pw = await import(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/@playwright/mcp/node_modules/playwright/index.js");
const { chromium } = pw.default || pw;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined }), page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
page.on("pageerror", (e) => { throw e; });
await page.addInitScript(() => {
    window.__watchCounts = { active: 0, peak: 0 };
    Object.defineProperty(window, "__asgDemoRooms", { configurable: true, set(rooms) {
        const watchAll = rooms.watchAll.bind(rooms);
        rooms.watchAll = (path, ...args) => {
            const un = watchAll(path, ...args);
            if (!/\/p$/.test(path) || !path.startsWith("asg/")) return un;
            window.__watchCounts.active++; window.__watchCounts.peak = Math.max(window.__watchCounts.peak, window.__watchCounts.active);
            let stopped = false;
            return () => { if (!stopped) { stopped = true; window.__watchCounts.active--; un(); } };
        };
        Object.defineProperty(window, "__asgDemoRooms", { value: rooms, writable: true, configurable: true });
    } });
});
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
    const many = Array.from({ length: 49 }, (_, i) => {
        const n = i + 3;
        return Object.assign({}, original, { id: "demo" + n, code: String(400000 + n), title: "Assignment " + String(n).padStart(2, "0"), at: Date.now() - n });
    });
    await store.save("asg/a_demo2", second);
    await Promise.all(many.map((d) => store.save("asg/a_" + d.id, d)));
    await store.save("asg/index", Object.assign({}, index, {
        list: index.list.concat([second, ...many].map((d) => ({ id: d.id, title: d.title, type: d.type, cls: d.cls, periods: d.periods, code: d.code, status: d.status, at: d.at, due: d.due, n: d.skills.length }))),
    }));
});
await page.waitForSelector(".asCard:has-text('Another open assignment')", { timeout: 10000 });
await page.waitForFunction(() => window.__watchCounts.active > 0);
await page.waitForTimeout(300);
const initialWatches = await page.evaluate(() => window.__watchCounts.active);
assert.ok(initialWatches <= 15, "entry listeners stay limited to cards near the viewport (" + initialWatches + ")");
const listRenderMarker = await page.locator("#out").evaluate((e) => { e.dataset.listRender = "same"; return e.dataset.listRender; });
const firstCard = page.locator(".asCard").first();
const visibleCode = await firstCard.evaluate(async (e) => {
    e.dataset.cardRefresh = "old";
    const id = e.closest("[data-asg-id]").dataset.asgId;
    const store = await import("/js/localStore.js?v=57");
    return await new Promise((resolve) => {
        const un = store.watch("asg/a_" + id, (s) => { if (!s.pending) { un(); resolve(s.data.code); } });
    });
});
await page.evaluate((code) => window.__asgDemoRooms._set("asg/" + code + "/p/dev0", { per: "1st", ni: 0, nm: "Ava", at: Date.now(), lg: [], ans: {}, done: false }), visibleCode);
await page.waitForTimeout(200);
assert.equal(await page.locator("#out").getAttribute("data-list-render"), listRenderMarker, "an entry update must not rebuild the full list");
assert.equal(await page.locator(".asCard[data-card-refresh]").count(), 0, "the affected card is refreshed on its own");
const filterMs = await page.evaluate(() => {
    const b = [...document.querySelectorAll(".asFilt button")].find((x) => x.textContent.trim() === "Open");
    const t = performance.now(); b.click(); return performance.now() - t;
});
console.log("51-assignment list filter redraw:", filterMs.toFixed(1), "ms");
assert.ok(filterMs < 500, "a 51-card list click stays below 500 ms (" + filterMs.toFixed(1) + " ms)");

await page.click(".asCard:has-text('Slope and rate of change practice')");
await page.waitForSelector(".asResTabs", { timeout: 10000 });
await page.waitForFunction(() => window.__watchCounts.active === 1);
await page.waitForTimeout(300);
assert.equal(await page.evaluate(() => window.__watchCounts.active), 1, "leaving the list releases its other entry listeners");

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

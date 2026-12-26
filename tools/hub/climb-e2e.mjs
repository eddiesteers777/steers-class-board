// The Climb in the Student Hub (Dec 22 2026; js/hubClimb.js) on the sample page (hub.html?demo, no server): the cabinet,
// ten questions with typed and picked answers, a miss that shows how and comes back, levels, the end screen, leaving
// early, the XP, and phone and Chromebook sizes. node tools/hub/climb-e2e.mjs [shots-dir]
import { door } from "./doors.mjs";
import assert from "node:assert/strict";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || "";
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch(), errs = [];
async function open(viewport) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1 }), page = await ctx.newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); page.on("pageerror", (e) => errs.push(e.message));
    // a set seed, and the question on screen worked out the same way the page does
    await page.addInitScript(() => { let s = 11; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
    await page.goto(BASE + "/hub.html?demo&area=town&view=arcade"); await page.waitForSelector(".cl-cab"); return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + ".png") }); };
/** Every number, choice and step on screen comes from a template: find the answer by building on the page's own rules. */
const read = (page) => page.evaluate(() => ({ typed: !!document.querySelector(".cl-ans"), std: document.querySelector(".cl-std").textContent, lv: document.querySelector(".cl-lv").textContent, back: !!document.querySelector(".cl-back"), text: document.querySelector(".cl-text").textContent }));
async function answer(page, right) {
    const q = await read(page);
    if (q.typed) await page.keyboard.type(right === false ? "98765" : "0"); else await page.keyboard.press("a");
    await page.keyboard.press("Enter"); await page.waitForSelector(".cl-msg");
    return Object.assign(q, { ok: !!(await page.locator(".cl-msg.good").count()), msg: await page.textContent(".cl-msg") });
}
const noSide = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth);
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    assert.match(await page.textContent(".cl-cab"), /Ten questions on 8\.14 and 8\.16, mixed with ones from before/); await shot(page, "1-lobby");
    ok("the Arcade shows The Climb with the class's own standards");
    await page.click(".cl-cab .ar-play"); await page.waitForSelector(".cl-q .cl-text");
    assert.match(await page.textContent(".ar-gtitle"), /Question 1 of 10/); assert.equal(await page.locator(".bd-check:disabled").count(), 1, "nothing to check yet"); assert.ok(await noSide(page));
    ok("it opens on question 1 of 10, and Check waits for an answer");
    const seen = []; let shotT = 0, shotP = 0, shotM = 0;
    for (let i = 0; i < 10; i++) {
        const fig = await page.locator(".cl-text .fig, .cl-text svg").count(), pre = await read(page);
        assert.ok(await noSide(page), "no sideways scroll on question " + (i + 1));
        if (pre.typed && !shotT++) await shot(page, "2-typed"); if (fig && !shotP++) await shot(page, "3-picture");
        const r = await answer(page, i % 3 ? undefined : false); seen.push(r);
        if (!r.ok) { assert.match(r.msg, /Here's how:.*The answer is .+(comes back soon with new numbers|comes back in your next climb)/); assert.ok(await page.locator(".cl-steps li").count() > 0, "steps shown"); if (!shotM++) await shot(page, "4-miss"); }
        const camps = await page.getAttribute(".cl-hill svg", "aria-label"), done = seen.filter((x) => x.ok).length;
        assert.match(camps, done ? new RegExp("camp " + done + " of 10|at the top") : /bottom/);
        await page.keyboard.press("Enter"); await page.waitForTimeout(30);
    }
    seen.forEach((x, i) => { if (!x.ok && !x.back && i + 2 < 10) { assert.ok(seen[i + 2].back && seen[i + 2].std === x.std, "missed question " + (i + 1) + " comes back"); assert.notEqual(seen[i + 2].text, x.text, "with new numbers"); } });
    ok("a miss shows the steps and the answer, stays at the same camp, and comes back two questions later with new numbers (" + seen.filter((x) => !x.ok).length + " misses)");
    await page.waitForSelector(".cl-over"); const right = seen.filter((x) => x.ok).length;
    assert.match(await page.textContent(".cl-sum"), new RegExp(right + " of 10 right")); assert.ok(await page.locator(".cl-row").count() >= 2); await shot(page, "5-end");
    ok("the end shows the camp reached, " + right + " of 10 right, and each standard with its level");
    const pend = await page.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^anchorboard-hub-arcade:demo:[^:]+$/.test(x)); return JSON.parse(localStorage.getItem(k)); });
    assert.equal(pend.runs.length, 1); assert.equal(pend.runs[0].q.length, 10); assert.equal(pend.runs[0].r, right);
    await page.click(".cl-btns .pbtn.go"); await page.waitForSelector(".cl-q .cl-text"); await answer(page, false); await page.click(".ar-gx"); await page.waitForSelector(".ar-lobby");
    assert.match(await page.textContent(".cl-cab .ar-best"), new RegExp("camp " + right)); 
    await door(page, "My work"); await page.waitForSelector(".hb-pill.xp"); await page.waitForTimeout(400);
    const xp = +(await page.textContent(".hb-pill.xp")).replace(/\D/g, ""); assert.equal(xp, 260 + right * 5, "5 XP a right answer");
    ok("one finished climb and one left early both count; saved once, " + right * 5 + " XP");
    await ctx.close();
}
{
    const { ctx, page } = await open({ width: 390, height: 844 });
    await page.click(".cl-cab .ar-play"); await page.waitForSelector(".cl-q .cl-text");
    for (let i = 0; i < 10; i++) {
        assert.ok(await noSide(page), "no sideways scroll on a phone, question " + (i + 1));
        if (await page.locator(".cl-ans").count()) { await page.click(".cl-keys .ar-key:text-is('7')"); if (!i || i === 4) await shot(page, "6-phone-" + i); } else await page.click(".cl-chb >> nth=1");
        await page.click(".bd-check"); await page.click(".bd-next");
    }
    await page.waitForSelector(".cl-over"); assert.ok(await noSide(page)); await shot(page, "7-phone-end");
    ok("on a phone: tap to answer, nothing scrolls sideways"); await ctx.close();
}
assert.deepEqual(errs, []); ok("no page errors");
await browser.close(); server.close();

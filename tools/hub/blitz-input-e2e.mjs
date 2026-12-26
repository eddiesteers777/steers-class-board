// Fact Blitz in the Arcade: typing the answer (Dec 17 fix). Before: typing 7 and then −/+ for −42 ÷ 6 showed "−7" and
// waited forever (only a digit checked the answer, and there was no Enter). Now −/+ checks a finished answer, and Enter or
// the Check key checks whatever is typed. Runs the sample page (hub.html?demo, no server, nothing saved) in Chromium.
// node tools/hub/blitz-input-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || "";
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch(), errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(viewport, set) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: SHOTS ? 2 : 1 });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(BASE + "/hub.html?demo&area=town&view=arcade");
    await page.click(".ar-cabfb .ar-play");
    await page.click(".fbz-set:has-text('" + set + "')");
    await page.waitForSelector(".fbz-f", { timeout: 15000 });
    // every fact of the set as it reads on screen -> its answer (the game's own rules, js/factCore.js)
    const key = await page.evaluate(async () => { const F = await import("/js/factCore.js?v=3"), o = {}; ["imd", "mul"].forEach((s) => F.factsOf(s, 12).forEach((f) => { o[F.showFact(f)] = F.answerOf(f); })); return o; });
    return { page, key };
}
const fact = (page) => page.textContent(".fbz-f");
const right = async (page) => +(/(\d+)$/.exec(await page.textContent(".ar-gtitle span")) || [0, -1])[1];
/** Answer facts the plain way until one comes up whose answer fits want(), and return it. */
async function until(page, key, want) {
    for (let k = 0; k < 60; k++) {
        const f = await fact(page), a = key[f]; assert.ok(a != null, "known fact: " + f);
        if (want(a)) return { f, a };
        await page.keyboard.type(String(a)); await page.keyboard.press("Enter"); await sleep(120);
    }
    throw new Error("no fact like that came up");
}

// ---- Chromebook, keyboard ----
{
    const { page, key } = await open({ width: 1366, height: 768 }, "Integers × ÷");
    let x = await until(page, key, (a) => a < 0), r0 = await right(page);
    for (const d of String(-x.a)) await page.keyboard.press(d);
    assert.equal(await fact(page), x.f, "digits alone do not check a negative answer yet");
    await page.keyboard.press("-"); await sleep(250); assert.equal(await fact(page), x.f, "still waiting for Check");
    await page.keyboard.press("Enter"); await sleep(250);
    assert.notEqual(await fact(page), x.f); assert.equal(await right(page), r0 + 1);
    ok("digits, then the minus key, then Enter: " + x.f + " = " + x.a + " counts right");

    x = await until(page, key, (a) => a < 0); r0 = await right(page);
    await page.keyboard.press("-"); for (const d of String(-x.a)) await page.keyboard.press(d); await page.keyboard.press("Enter"); await sleep(250);
    assert.notEqual(await fact(page), x.f); assert.equal(await right(page), r0 + 1);
    ok("minus first, then the digits, then Enter counts right");

    x = await until(page, key, (a) => a > 0); r0 = await right(page);
    for (const d of String(x.a)) await page.keyboard.press(d); await sleep(250);
    assert.equal(await fact(page), x.f, "a positive answer waits too, so waiting says nothing about the sign");
    await page.keyboard.press("Enter"); await sleep(250); assert.notEqual(await fact(page), x.f); assert.equal(await right(page), r0 + 1);
    ok("a positive answer in an integer set waits for Check too: the box never gives away the sign (Dec 21)");

    x = await until(page, key, (a) => a < 0); r0 = await right(page);
    await page.keyboard.press("-"); await page.keyboard.press("Enter"); await sleep(250);
    assert.equal(await fact(page), x.f); assert.equal(await page.textContent(".fbz-a"), "−");
    ok("Enter with only a minus sign typed does nothing");
    for (const d of String(-x.a)) await page.keyboard.press(d); await page.keyboard.press("Enter");   // finishes it: right
    await sleep(250); assert.equal(await right(page), r0 + 1);

    x = await until(page, key, (a) => a < 0); r0 = await right(page);
    for (const d of String(-x.a)) await page.keyboard.press(d);
    await page.keyboard.press("Enter"); await sleep(150);
    assert.match(await page.textContent(".fbz-hint"), new RegExp("The answer is " + String(x.a).replace("-", "−") + ". It comes back soon."));
    assert.ok(await page.locator(".fbz-q.miss").count());
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "blitz-enter-miss.png") });
    await sleep(1400); assert.notEqual(await fact(page), x.f); assert.equal(await right(page), r0);
    ok("Enter checks a shorter answer (" + String(-x.a) + " for " + x.f + "): counted as not right, the answer shows, then the next fact");
    await page.close();
}

// ---- Chromebook, tapping the keypad ----
{
    const { page, key } = await open({ width: 1366, height: 768 }, "Integers × ÷");
    const go = page.locator(".fbz-go");
    assert.equal(await go.textContent(), "Check"); assert.ok(await go.isDisabled(), "Check is off with nothing typed");
    let x = await until(page, key, (a) => a < 0), r0 = await right(page);
    for (const d of String(-x.a)) await page.click(".ar-key:text-is('" + d + "')");
    assert.ok(!(await go.isDisabled()), "Check is on once a digit is typed");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "blitz-chromebook-typed.png") });
    await page.click(".ar-key[aria-label='Make it negative or positive']"); await go.click(); await sleep(250);
    assert.notEqual(await fact(page), x.f); assert.equal(await right(page), r0 + 1);
    ok("tapping the digits, then −/+, then Check counts right");

    x = await until(page, key, (a) => a < 0); r0 = await right(page);
    for (const d of String(-x.a)) await page.click(".ar-key:text-is('" + d + "')");
    await go.click(); await sleep(150);
    assert.match(await page.textContent(".fbz-hint"), /The answer is −\d+\. It comes back soon\./);
    await sleep(1400); assert.notEqual(await fact(page), x.f); assert.equal(await right(page), r0);
    ok("the Check key checks a shorter answer, counted as not right");

    // the keypad still fits a Chromebook screen without scrolling
    const fit = await page.evaluate(() => { const b = document.querySelector(".fbz-go").getBoundingClientRect(); return { bottom: b.bottom, h: b.height, vh: innerHeight, sx: document.documentElement.scrollWidth > innerWidth }; });
    assert.ok(fit.bottom <= fit.vh && fit.h >= 44 && !fit.sx, JSON.stringify(fit));
    ok("Chromebook 1366 × 768: Check sits on screen (" + Math.round(fit.bottom) + " of " + fit.vh + " px), " + Math.round(fit.h) + " px tall, no sideways scroll");

    // stopping early: the run-done card counts the right answers
    const before = await right(page);
    await page.click(".ar-gx"); await page.waitForSelector(".fbz-over");
    assert.match(await page.textContent(".fbz-over h2"), new RegExp("^" + before + " right before you stopped"));
    ok("stopping early: the run-done card says " + before + " right");
    await page.close();
}

// ---- phone ----
{
    const { page, key } = await open({ width: 390, height: 844 }, "Integers × ÷");
    const x = await until(page, key, (a) => a < 0), r0 = await right(page);
    for (const d of String(-x.a)) await page.click(".ar-key:text-is('" + d + "')");
    const fit = await page.evaluate(() => { const b = document.querySelector(".fbz-go").getBoundingClientRect(), keys = [...document.querySelectorAll(".fbz-side .ar-key")].map((k) => k.getBoundingClientRect().height); return { h: b.height, w: b.width, minKey: Math.min(...keys), sx: document.documentElement.scrollWidth > innerWidth }; });
    assert.ok(fit.h >= 44 && fit.minKey >= 44 && !fit.sx, JSON.stringify(fit));
    if (SHOTS) { await page.locator(".fbz-go").scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(SHOTS, "blitz-phone-typed.png") }); }
    await page.click(".ar-key[aria-label='Make it negative or positive']"); await page.click(".fbz-go"); await sleep(250);
    assert.equal(await right(page), r0 + 1);
    ok("phone 390 × 844: every key at least 44 px tall (Check " + Math.round(fit.w) + " × " + Math.round(fit.h) + "), no sideways scroll, −/+ after the digits counts right");
    await page.close();
}

// ---- Times tables: answers check themselves as before ----
{
    const { page, key } = await open({ width: 1366, height: 768 }, "Multiplication");
    for (let k = 0; k < 5; k++) { const f = await fact(page), r0 = await right(page); await page.keyboard.type(String(key[f])); await sleep(200); assert.equal(await right(page), r0 + 1, f); }
    ok("Multiplication: 5 answers in a row check themselves and count right");
    await page.close();
}

// ---- Dec 21 (games audit): misses come back, Fix these, and the next run leads with them ----
{
    const { page, key } = await open({ width: 1366, height: 768 }, "Multiplication");
    await page.waitForFunction(() => performance.getEntriesByType("resource").some((r) => /factMemory/.test(r.name))); await sleep(400);
    const miss = async () => { const f = await fact(page); await page.keyboard.type("1"); await page.keyboard.press("Enter"); await sleep(1400); return f; };
    const good = async () => { const f = await fact(page); await page.keyboard.type(String(key[f])); await sleep(170); return f; };
    const m1 = await miss(), seen = []; for (let k = 0; k < 4; k++) seen.push(await good());
    assert.equal(seen[3], m1, "the missed fact is back 4 facts later: " + m1 + " / " + seen);
    ok("a missed fact comes back 4 facts later in the same run (" + m1 + ")");
    const m2 = await miss();
    await page.click(".ar-gx"); await page.waitForSelector(".fbz-fixbtn");
    assert.equal(await page.textContent(".fbz-fixbtn"), "Fix these 2"); assert.match(await page.textContent(".ar-overnote"), /80% right to count on the leaderboard\. You got 4 of 6/);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "blitz-over-fix.png") });
    await page.click(".fbz-fixbtn"); assert.equal(await fact(page), m1); assert.equal(await page.locator(".fbz-clock").count(), 0, "no clock");
    await page.keyboard.type("1"); await page.keyboard.press("Enter"); await sleep(80);
    assert.match(await page.textContent(".fbz-hint"), new RegExp("The answer is " + key[m1] + "\\."));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "blitz-fix.png") });
    await page.keyboard.press("Enter"); await sleep(80); assert.equal(await fact(page), m2, "the one they missed goes behind the other");
    await page.keyboard.type(String(key[m2])); await sleep(80); assert.equal(await fact(page), m2, "waits for Check");
    await page.keyboard.press("Enter"); await sleep(80); assert.equal(await fact(page), m1);
    await page.keyboard.type(String(key[m1])); await page.keyboard.press("Enter"); await page.waitForSelector(".fbz-fixed");
    assert.equal(await page.locator(".fbz-fixed li").count(), 2); assert.equal(await page.textContent(".fbz-over h2"), "You fixed both");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "blitz-fixed.png") });
    ok("Fix these: no clock, a wrong answer shows and comes back after the others, both fixed before the done card");
    await page.click(".fbz-over .pbtn.go"); await page.waitForSelector(".fbz-f", { timeout: 15000 });
    const lead = [await good(), await good()]; assert.deepEqual(lead.slice().sort(), [m1, m2].sort());
    ok("the next practice run starts with the facts they missed");
    await page.close();
}

assert.deepEqual(errs, []); ok("no page errors");
await browser.close(); server.close(); console.log("1.." + n);

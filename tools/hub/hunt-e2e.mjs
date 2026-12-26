// Signal Finder and Spot the Slip in the Student Hub (Dec 22 2026; js/hubHunt.js) on the sample page (hub.html?demo, no
// server), played with the right answers and with wrong ones, on Chromebook and phone sizes. node tools/hub/hunt-e2e.mjs [shots-dir]
import { door } from "./doors.mjs";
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
async function open(viewport, keep) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1 }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); page.on("pageerror", (e) => errs.push(e.message)); if (keep) await keepRound(page);
    await page.addInitScript(() => { let s = 11; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
    await page.goto(BASE + "/hub.html?demo&area=town&view=arcade"); await page.waitForSelector(".hn-cab-slip"); return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(750); await page.screenshot({ path: path.join(SHOTS, name + ".png") }); } };
const noSide = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth);
const fits = (page) => page.evaluate(() => { const b = document.querySelector(".bd-check, .bd-next").getBoundingClientRect(); return b.bottom <= innerHeight; });
const val = (q) => Function("return " + q.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/"))();
/** Work out the answer from the words on the screen only. */
async function diveAnswer(page) { const q = await page.textContent(".dv-ex"); if (!q.includes("?")) return val(q); const [a, b] = q.split("="); return val(b) - val(a.replace("+ ?", "")); }
/** Spot the Slip: the problem on the screen, from the page's own round (the test's copy of the rules file keeps it in reach). */
async function keepRound(page) { const src = fs.readFileSync(path.join(ROOT, "js/climbCore.js"), "utf8"); let body = src;
    ["newClimb", "climbNext"].forEach((f) => { assert.ok(body.includes("export function " + f + "(")); body = body.replace("export function " + f + "(", "export function " + f + "(...a) { const c = " + f + "0(...a); if (c) globalThis.__c = c; return c; }\nfunction " + f + "0("); });
    await page.route(/climbCore\.js/, (r) => r.fulfill({ contentType: "text/javascript", body })); }
async function dive(viewport, tag, wrongAt) {
    const { ctx, page } = await open(viewport); await page.locator(".hn-cab-signal").scrollIntoViewIfNeeded(); await shot(page, tag + "-lobby"); await page.click(".hn-cab-signal .ar-play"); await page.waitForSelector(".dv-ex");
    assert.equal(await page.locator(".bd-check:disabled").count(), 1); let right = 0; const lv = [];
    for (let i = 0; i < 10; i++) {
        const a = await diveAnswer(page), miss = wrongAt.includes(i); lv.push(+(await page.textContent(".cl-lv")).slice(-1));
        assert.ok(await noSide(page)); if (viewport.width > 1000) assert.ok(await fits(page), "Check is on the screen");
        for (const k of String(miss ? -a : a)) if (viewport.width > 1000) await page.keyboard.press(k); else await page.click(k === "-" ? ".cl-keys .ar-key:text-is('−/+')" : ".cl-keys .ar-key:text-is('" + k + "')");
        if (i === 0) await shot(page, tag + "-1ask"); await page.click(".bd-check"); await page.waitForSelector(".cl-msg");
        assert.equal(await page.locator(".cl-msg.good").count(), miss ? 0 : 1, "question " + i); if (!miss) right++;
        else assert.match(await page.textContent(".cl-msg"), /The drone went to .*The answer is/);
        if (miss || i === 7) await shot(page, tag + (miss ? "-2miss" : "-3right")); await page.click(".bd-next");
    }
    assert.ok(lv.includes(3), "it got harder: " + lv); await page.waitForSelector(".cl-over"); assert.match(await page.textContent(".cl-over"), new RegExp("You found " + right + " of 10")); await shot(page, tag + "-4end");
    await page.click(".pbtn.ghost"); await page.waitForSelector(".hn-cab-signal"); assert.match(await page.textContent(".hn-cab-signal .ar-best"), new RegExp("Best: " + right + " of 10"));
    ok("Signal Finder at " + viewport.width + " wide: right answers find the signal, the wrong sign shows where the drone went, levels go up (" + lv.join("") + ")"); return { ctx, page, right };
}
{ const { ctx, page, right } = await dive({ width: 1366, height: 768 }, "signal", [3]);
    await door(page, "My work"); await page.waitForSelector(".hb-pill.xp"); await page.waitForTimeout(400); assert.equal(+(await page.textContent(".hb-pill.xp")).replace(/\D/g, ""), 260 + right * 5); ok("it saves: 5 XP a right answer"); await ctx.close(); }
{ const { ctx } = await dive({ width: 390, height: 844 }, "signal-phone", [1]); await ctx.close(); }
async function slip(viewport, tag) {
    const { ctx, page } = await open(viewport, true);
    await page.click(".hn-cab-slip .ar-play"); await page.waitForSelector(".sl-line"); let right = 0; const seen = [];
    for (let i = 0; i < 6; i++) {
        assert.ok(await noSide(page), "no sideways scroll"); if (viewport.width > 1000) assert.ok(await fits(page), "Check is on the screen, problem " + (i + 1));
        // problem 1: the wrong line; problem 2: the right line, the wrong fix; the rest: all right
        const it = await page.evaluate(() => ({ at: __c.item.at, fix: __c.item.fix, good: __c.item.good })), none = it.at < 0, find = i > 0, mend = i > 1, line = find ? it.at : it.at === 0 ? 1 : 0;
        await page.click(line < 0 ? ".sl-none" : ".sl-lines .sl-line >> nth=" + line); if (i === 0) await shot(page, tag + "-1ask"); await page.click(".bd-check");
        if (!none) {
            await page.waitForSelector(".sl-fix"); assert.match(await page.textContent(".sl-fix .hn-ask"), find ? /You found it/ : /For practice/); if (i < 2) await shot(page, tag + "-2fix" + i);
            const k = it.fix.findIndex((x) => (x === it.good[it.at]) === mend); await page.click(".sl-fix .cl-chb >> nth=" + k); await page.click(".bd-check");
        }
        await page.waitForSelector(".cl-msg"); const good = await page.locator(".cl-msg.good").count(), want = none ? find : find && mend; assert.equal(good, want ? 1 : 0, "problem " + (i + 1)); right += good; seen.push(none ? "none" : it.at + 1);
        const m = await page.textContent(".cl-msg"); if (!none) { assert.match(m, /Worked right:/); assert.equal(await page.locator(".sl-fix .cl-chb.ok").count(), 1); }
        await shot(page, tag + "-3shown" + i); await page.click(".bd-next");
    }
    await page.waitForSelector(".cl-over"); assert.match(await page.textContent(".cl-over"), right === 6 ? /every one/ : new RegExp(right + " of 6")); await shot(page, tag + "-4end");
    ok("Spot the Slip at " + viewport.width + " wide: six worked problems, find then fix, the slip explained (" + right + " of 6; slips on lines " + seen.join(" ") + ")"); await ctx.close();
}
await slip({ width: 1366, height: 768 }, "slip"); await slip({ width: 390, height: 844 }, "slip-phone");
assert.deepEqual(errs, []); ok("no page errors"); await browser.close(); server.close();

// Depth Finder in the Student Hub (Dec 22 2026; js/hubDepth.js) on the sample page (hub.html?demo, no server), played with
// right, wrong and unreadable answers, on Chromebook and phone sizes. node tools/hub/depth-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { createRequire } from "node:module"; import * as D from "../../js/depthCore.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || ""; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch(), errs = [];
// the page's own dive, so the test knows the prompts (the test's copy of the rules file keeps it in reach)
const body = fs.readFileSync(path.join(ROOT, "js/depthCore.js"), "utf8").replace("export function newDive(", "export function newDive(o) { return (globalThis.__d = newDive0(o)); }\nfunction newDive0("); assert.match(body, /newDive0\(o\); *|newDive0\(o\)\)/);
async function play(viewport, tag, phone) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: !!phone, isMobile: !!phone }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); await page.route(/depthCore\.js/, (r) => r.fulfill({ contentType: "text/javascript", body })); page.on("pageerror", (e) => errs.push(e.message));
    await page.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
    const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: path.join(SHOTS, tag + "-" + name + ".png"), fullPage: !!phone }); } };
    const press = async (t) => { for (const c of D.typed(t).replace(/\s/g, "")) { const k = c === "^" ? "aⁿ" : c; await page.click(".dp-keys .ar-key:text-is('" + k + "')"); } };
    const enter = async (t) => { await page.fill(".dp-in", ""); if (phone) await press(t); else await page.keyboard.type(D.typed(t).replace(/−/g, "-").replace(/×/g, "*")); await page.click(".bd-check"); };
    const feet = async () => +(await page.textContent(".dp-ft b")).replace(/\D/g, ""), side = () => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth);
    await page.goto(BASE + "/hub.html?demo&view=arcade"); await page.waitForSelector(".hn-cab-depth"); await page.locator(".hn-cab-depth").scrollIntoViewIfNeeded(); await shot("0lobby"); await page.click(".hn-cab-depth .ar-play"); await page.waitForSelector(".dp-in");
    const plan = await page.evaluate(() => __d.plan.map((p) => ({ q: p.q, kind: p.kind, ex: p.ex }))); assert.equal(plan.length, 7); if (!phone) assert.ok(await page.evaluate(() => document.activeElement.className === "dp-in"), "ready to type");
    let total = 0;
    for (let i = 0; i < 7; i++) {
        const ex = plan[i].ex, best = ex[ex.length - 1]; assert.ok(await side(), "no sideways scroll"); assert.equal(await page.locator(".bd-check:disabled").count(), 1);
        if (!phone) assert.ok(await page.evaluate(() => document.querySelector(".bd-check").getBoundingClientRect().bottom <= innerHeight), "Dive is on the screen: " + plan[i].kind);
        await shot("1ask" + i);
        if (i === 0) {   // unreadable: no try used; wrong three times: examples, no depth, never sinks
            await enter("("); assert.equal(await page.locator(".cl-msg.show").count(), 0); await enter(wrong(plan[i])); assert.match(await page.textContent(".cl-msg"), /still at 0 ft.*2 tries left/s); await shot("2wrong"); await enter(wrong(plan[i])); await enter(wrong(plan[i])); await page.waitForSelector(".dp-ex"); assert.ok(await page.locator(".dp-ex div").count() >= 3); await shot("3stuck"); assert.equal(await feet(), 0); await page.click(".bd-next"); continue;
        }
        if (i === 1) {   // shallow, then deeper
            await enter(ex[0]); await page.waitForSelector(".cl-msg.good"); const a = await feet(); assert.ok(a > 0); await shot("4shallow"); await page.click(".dp-more"); await enter(best); const b = await feet(); assert.ok(b > a, "deeper"); assert.match(await page.textContent(".cl-msg"), /Deeper!/); assert.equal(await page.locator(".dp-more").count(), 0); await shot("5deeper"); total = b; await page.click(".bd-next"); continue;
        }
        if (i === 2) {   // a wrong second try keeps the first
            await enter(best); const a = await feet(); if (await page.locator(".dp-more").count()) { await page.click(".dp-more"); await enter(wrong(plan[i])); assert.match(await page.textContent(".cl-msg"), /You keep your first answer/); } assert.equal(await feet(), a); total = a; await page.click(".bd-next"); continue;
        }
        await enter(best); await page.waitForSelector(".cl-msg.good"); const f = await feet(); assert.ok(f > total); total = f; if (i === 4) await shot("6right"); if (phone) await page.click(".bd-next"); else { await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press("Enter"); }
    }
    await page.waitForSelector(".cl-over"); assert.match(await page.textContent(".cl-over h2"), new RegExp("You reached " + total.toLocaleString("en-US") + " ft")); assert.equal(await page.locator(".dp-row").count(), 7); assert.ok(await side()); await shot("7end");
    await page.click(".pbtn.ghost"); await page.waitForSelector(".hn-cab-depth"); assert.match(await page.textContent(".hn-cab-depth .ar-best"), new RegExp("Deepest: " + total.toLocaleString("en-US")));
    ok("a dive at " + viewport.width + " wide: " + plan.map((p) => p.kind).join(", ") + "; wrong tells why and never sinks, deeper keeps the better, ends at " + total.toLocaleString("en-US") + " ft");
    if (!phone) { await page.click(".hb-view:has-text('My work')"); await page.waitForSelector(".hb-pill.xp"); await page.waitForTimeout(400); assert.equal(+(await page.textContent(".hb-pill.xp")).replace(/\D/g, ""), 260 + 30); ok("it saves: 5 XP for each prompt right on the first try"); }
    await ctx.close();
}
const wrong = (p) => ({ tri: "3, 4, 6", point: "(2, 77)", prop: "(2, 77)", roots: "x^2 = 7", eqn: "x = 77", rule: "x + 77", abs: "|x| = 1", pct: "50, 3", equiv: "x + 99", powx: "x^2 × x", gap: "7", irr: "0.5", ineq: "x > 88" })[p.kind] || "2^3 + 1 × 10^1";
await play({ width: 1366, height: 768 }, "depth"); await play({ width: 390, height: 844 }, "depth-phone", true);
assert.deepEqual(errs, []); ok("no page errors"); await browser.close(); server.close();

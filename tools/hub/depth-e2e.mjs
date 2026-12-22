// Depth Finder, the full screen dive (Dec 22 2026; js/hubDepth.js, js/depthDive.js) on the sample page (hub.html?demo, no
// server): played start to finish on Chromebook and phone sizes with right, wrong and unreadable answers, with the keyboard
// only on a Chromebook; one real animated dive; Esc, leaving halfway, and what gets saved.
// node tools/hub/depth-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { createRequire } from "node:module"; import * as D from "../../js/depthCore.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || ""; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); }, num = (x) => x.toLocaleString("en-US");
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch(), errs = [];
// the page's own dive, so the test knows the prompts (the test's copy of the rules file keeps it in reach)
const body = fs.readFileSync(path.join(ROOT, "js/depthCore.js"), "utf8").replace("export function newDive(", "globalThis.__judge = judge;\nexport function newDive(o) { return (globalThis.__d = newDive0(o)); }\nfunction newDive0("); assert.match(body, /newDive0\(o\)\)/);
const MISSES = ["77", "2, 77", "(2, 77)", "3, 4, 6", "1, 1", "x + 77", "77x", "x = 77", "x^2 = 7", "|x| = 1", "x > 88", "2^3 + 1", "3 - 77", "7 ÷ 1", "10^2 × 3", "√2 + 77", "0.5", "50, 3", "0 - (-77)"];   // for any prompt, one of these reads fine and is wrong

/** A page with the game open on its first screen. */
async function open(viewport, { phone = false, still = true } = {}) {
    const ctx = await browser.newContext({ viewport, hasTouch: phone, isMobile: phone, reducedMotion: still ? "reduce" : "no-preference" }), page = await ctx.newPage(); page.setDefaultTimeout(10000);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); await page.route(/depthCore\.js/, (r) => r.fulfill({ contentType: "text/javascript", body })); page.on("pageerror", (e) => errs.push(e.message));
    await page.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
    await page.goto(BASE + "/hub.html?demo&view=arcade"); await page.waitForSelector(".hn-cab-depth"); await page.locator(".hn-cab-depth").scrollIntoViewIfNeeded(); await page.click(".hn-cab-depth .ar-play"); await page.waitForSelector(".dv-launch");
    const live = (q) => ".dv-scene:not(.out)" + q;
    const g = { ctx, page, live, press: (k) => page.keyboard.press(k), text: (q) => page.textContent(live(" " + q)), plan: () => page.evaluate((m) => __d.plan.map((p) => ({ q: p.q, kind: p.kind, ex: p.ex, wrong: m.find((x) => __judge(p, x).ok === false && [...x.replace(/\s/g, "")].every((c) => /\d/.test(c) || p.keys.includes(c))) })), MISSES),
        shot: async (name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOTS, (phone ? "phone-" : viewport.width + "-") + name + ".png") }); } },
        feet: () => page.evaluate(() => +[...document.querySelectorAll(".dv-dig i:not([hidden])")].map((c) => c.textContent).join("").replace(/\D/g, "")),
        focus: () => page.evaluate(() => document.activeElement.className), side: () => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth && document.querySelector(".dive").scrollWidth <= innerWidth),
        /** Typed on a Chromebook, tapped on a phone; Enter or the Dive button. */
        async answer(t) { const x = D.typed(t); await page.fill(live(" .dv-in"), ""); if (phone) { for (const c of x.replace(/\s/g, "")) await page.click(live(" ") + (c === "^" ? ".dv-key[aria-label=Power]" : ".dv-key:text-is('" + (c === "-" ? "−" : c) + "')")); await page.click(live(" .dv-go")); } else { await page.keyboard.type(x.replace(/−/g, "-").replace(/×/g, "*")); await g.press("Enter"); } },
        landed: () => page.waitForSelector(".dv-landed:not(.out)"), asked: () => page.waitForSelector(".dv-ask:not(.out)"), on: async () => (phone ? page.click(live(" .dv-go")) : g.press("Enter")) };
    return g;
}
/** Everything a finger or key needs is on the screen, big enough, and apart. */
const fits = (page) => page.evaluate(() => { const out = [], s = document.querySelector(".dv-scene:not(.out)"), all = [...s.querySelectorAll("button,input"), ...document.querySelectorAll(".dv-top button")].filter((b) => b.offsetWidth).map((b) => ({ n: b.getAttribute("aria-label") || b.textContent, r: b.getBoundingClientRect() }));
    all.forEach((a, i) => { if (a.r.top < -1 || a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.bottom > innerHeight + 1) out.push(a.n + " is off the screen"); if (a.r.height < 43.5 || a.r.width < 39) out.push(a.n + " is small: " + a.r.width.toFixed() + "x" + a.r.height.toFixed()); all.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) out.push(a.n + " is over " + b.n); }); });
    const q = s.querySelector(".dv-q,.dv-rank"), t = document.querySelector(".dv-top").getBoundingClientRect(); if (q && q.getBoundingClientRect().top < t.bottom - 14) out.push("the words are under the top buttons"); return out; });

async function play(viewport, phone) {
    const g = await open(viewport, { phone }), { page } = g;
    const box = await page.evaluate(() => { const r = document.querySelector(".dive").getBoundingClientRect(); return [r.x, r.y, r.width - innerWidth, r.height - innerHeight, document.getElementById("main").inert]; }); assert.deepEqual(box, [0, 0, 0, 0, true], "edge to edge, with the page behind out of reach");
    assert.equal(await g.focus(), "dv-go"); assert.deepEqual(await fits(page), []); await g.shot("0launch"); await g.on(); await g.asked(); const plan = await g.plan(); assert.equal(plan.length, 7); plan.forEach((p) => assert.ok(p.wrong, "a wrong answer for " + p.kind)); assert.equal(await g.focus(), "dv-in", "ready to type");
    let total = 0;
    for (let i = 0; i < 7; i++) {
        const ex = plan[i].ex, best = ex[ex.length - 1]; assert.ok(await g.side(), "no sideways scroll"); assert.deepEqual(await fits(page), [], plan[i].kind); assert.equal(await page.locator(g.live(" .dv-go:disabled")).count(), 1); assert.equal(await page.locator(g.live(" .dv-pow .on")).count(), 0); await g.shot("1ask" + i);
        if (i === 0) {   // unreadable: no try used; wrong three times: examples, no depth, never sinks
            await page.evaluate(() => document.getElementById("main").replaceChildren());   // the hub drawing its own page again: the dive doesn't notice
            await g.answer("("); assert.doesNotMatch(await g.text(".dv-note"), /tries left/); await g.answer(plan[i].wrong); assert.match(await g.text(".dv-note"), /2 tries left/); assert.ok(await page.inputValue(g.live(" .dv-in")), "what they typed stays"); assert.equal(await g.focus(), "dv-in"); await g.shot("2wrong");
            await g.answer(plan[i].wrong); await g.answer(plan[i].wrong); await g.landed(); assert.ok(await page.locator(g.live(" .dv-ex li")).count() >= 3); await g.shot("3examples"); assert.equal(await g.feet(), 0); await g.on(); await g.asked(); continue;
        }
        if (i === 1) {   // shallow, then deeper
            await g.answer(ex[0]); await g.landed(); const a = await g.feet(); assert.ok(a > 0); assert.match(await g.text(".dv-hint"), /To go deeper/); assert.deepEqual(await fits(page), []); await g.shot("4shallow"); await page.click(g.live(" .dv-more")); await g.asked(); assert.ok(await page.inputValue(g.live(" .dv-in")));
            await g.answer(best); await g.landed(); total = await g.feet(); assert.ok(total > a, "deeper"); assert.match(await g.text(".dv-big"), /ft deeper/); assert.equal(await page.locator(g.live(" .dv-more")).count(), 0); await g.shot("5deeper"); await g.on(); await g.asked(); continue;
        }
        await g.answer(best); await g.landed(); const f = await g.feet(); assert.ok(f > total); total = f;
        if (i === 2 && await page.locator(g.live(" .dv-more")).count()) { await page.click(g.live(" .dv-more")); await g.asked(); await g.answer(plan[i].wrong); await g.landed(); assert.match(await g.text(".dv-why"), /You keep your first answer/); assert.equal(await g.feet(), total); }
        if (i === 4) await g.shot("6landed"); await g.on(); if (i < 6) await g.asked();
    }
    await page.waitForSelector(".dv-end"); assert.match(await page.textContent(".dv-end .dv-big"), new RegExp("^" + num(total))); assert.equal(await page.locator(".dv-stop").count(), 7); assert.ok(await g.side()); await g.shot("7end");
    await page.click(".dv-stop >> nth=1"); assert.ok(await page.locator(".dv-pick .dv-ex li").count() >= 3); assert.match(await page.textContent(".dv-pick"), /Yours/); await g.shot("8stop"); await page.click(".dv-pick .dv-ib"); assert.equal(await page.locator(".dv-pick").count(), 0);
    await page.click(".dv-end .dv-log"); await page.waitForSelector(".dv-bz li.got canvas"); const got = await page.locator(".dv-bz li.got").count(); assert.ok(got >= 3, "met on the way: " + got); assert.ok(await page.locator(".dv-bz li:not(.got)").count() >= 1); assert.ok(await g.side()); await g.shot("9log"); await page.click(".dv-bx");
    await page.click(".dv-end .dv-ghost:has-text('Back to the Arcade')"); await page.waitForSelector(".hn-cab-depth"); assert.equal(await page.locator(".dive").count(), 0); assert.match(await page.textContent(".hn-cab-depth .ar-best"), new RegExp("Deepest: " + num(total)));
    await page.waitForFunction(() => !document.fullscreenElement); assert.deepEqual(await page.evaluate(() => [document.getElementById("main").inert, document.documentElement.style.overflow, document.activeElement.className]), [false, "", "ar-play"], "the page behind is as it was");
    ok("a dive at " + viewport.width + "x" + viewport.height + ": " + plan.map((p) => p.kind).join(", ") + "; wrong says why and never sinks, deeper keeps the better, ends at " + num(total) + " ft with " + got + " finds");
    if (!phone) { await xp(page, 260 + 30); ok("it saves: 5 XP for each prompt right on the first try"); } await g.ctx.close();
}
async function xp(page, want) { await page.click(".hb-view:has-text('My work')"); await page.waitForSelector(".hb-pill.xp"); await page.waitForTimeout(400); assert.equal(+(await page.textContent(".hb-pill.xp")).replace(/\D/g, ""), want); }

/** The real thing, moving: the words leave, the counter rolls, the sub arrives. Then Esc, a second Esc, and leaving halfway. */
async function moving() {
    const g = await open({ width: 1366, height: 650 }, { still: false }), { page } = g; assert.ok(await page.evaluate(() => !!document.fullscreenElement), "the Play tap goes full screen"); await g.on(); await g.asked(); const plan = await g.plan(), ex = plan[0].ex;
    await page.waitForTimeout(700); await page.evaluate(() => { window.__ft = []; const read = () => { const t = [...document.querySelectorAll(".dv-dig i:not([hidden])")].map((c) => c.textContent).join(""); if (document.querySelector(".dive").dataset.st === "dive") window.__ft.push(+t.replace(/\D/g, "")); if (!document.querySelector(".dv-landed")) requestAnimationFrame(read); }; read(); });
    const t0 = Date.now(); await g.answer(ex[0]); await page.waitForTimeout(650); assert.equal(await page.locator(".dv-scene").count(), 0, "nothing but the ocean and the depth on the way down"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "dive.png") }); await g.landed(); const ms = Date.now() - t0, rolled = await page.evaluate(() => window.__ft), ft = await g.feet();
    assert.ok(new Set(rolled).size > 5 && rolled.every((v, i) => !i || v >= rolled[i - 1]), "the counter rolls down: " + rolled.length); assert.ok(ms > 1300, "it takes its time: " + ms); assert.ok(ft > 0); ok("a real dive to " + num(ft) + " ft: words clear, the depth rolls " + new Set(rolled).size + " steps in " + (ms / 1000).toFixed(1) + " s");
    await page.evaluate(() => document.exitFullscreen()); await page.waitForTimeout(150); assert.equal(await page.locator(".dv-landed").count(), 1, "Esc out of full screen: the dive carries on"); await page.waitForTimeout(700); await page.focus(g.live(" .dv-go")); await g.press("Enter"); await g.asked(); await page.keyboard.type("12");
    await g.press("Escape"); await page.waitForSelector(".dv-leave"); assert.match(await page.textContent(".dv-leave"), /finished prompts count/); await g.shot("leave"); await g.press("Escape"); assert.equal(await page.locator(".dv-leave").count(), 0); assert.equal(await g.focus(), "dv-in"); assert.equal(await page.inputValue(g.live(" .dv-in")), "12");
    await page.waitForTimeout(700); await page.click(".dv-shut"); await page.click(".dv-leave .dv-out"); await page.waitForSelector(".hn-cab-depth"); assert.equal(await page.locator(".dive").count(), 0); await xp(page, 260 + 5); ok("Esc asks before leaving, keeps what they typed, and the one finished prompt counts"); await g.ctx.close();
}
await play({ width: 1366, height: 650 }); await play({ width: 360, height: 640 }, true); await moving();
assert.deepEqual(errs, []); ok("no page errors"); await browser.close(); server.close();

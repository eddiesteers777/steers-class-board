// STEM Evidence in a real browser, sample class only: node tools/evidence/ui-test.mjs [screenshot folder]
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs/promises"; import path from "node:path"; import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(new URL("../..", import.meta.url).pathname), shots = process.argv[2];
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer(async (q, r) => { try { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": T[path.extname(f)] || "text/plain" }).end(await readFile(f)); } catch { r.writeHead(404).end(); } }).listen(0);
const url = "http://localhost:" + srv.address().port + "/evidence.html?demo", b = await chromium.launch();
await Promise.all([["phone", { width: 390, height: 844 }, 2], ["chromebook", { width: 1366, height: 768 }, 2], ["board", { width: 1920, height: 1080 }, 1]].map(async ([name, vp, dpr]) => {
    const cx = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, permissions: ["clipboard-read", "clipboard-write"] }), p = await cx.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(String(e))); await p.clock.install({ time: new Date("2026-12-22T09:05:00") }); await p.goto(url);
    const tap = (n, o) => p.getByRole("button", Object.assign({ name: n, exact: true }, o)).click(), k = (x) => p.locator('[data-k="' + x + '"]').click(), snap = async (n) => { if (shots) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: shots + "/" + name + "-" + n + ".png" }); } };
    const fits = async (where) => {
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll: " + name + " " + where);
        assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("main button, main select, main textarea, main input")].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.slice(0, 30) + x.getBoundingClientRect().height)), [], "tap targets: " + name + " " + where);
        assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("main *")].filter((x) => x.children.length === 0 && x.offsetParent && x.textContent.trim() && !x.closest(".seatroom") && parseFloat(getComputedStyle(x).fontSize) < 12).map((x) => x.textContent.slice(0, 30))), [], "text size: " + name + " " + where);
    };
    assert.ok(!/indicator|NISE/i.test(await p.locator("body").textContent()), "no certificate names in the app");
    // set up: no bell times in the sample, so no period is claimed
    await p.locator('[data-k="per2nd"]').waitFor(); assert.ok(await p.locator('[data-k="start"]').isDisabled()); await k("per2nd");
    assert.equal(await p.locator('[data-k="topic"]').inputValue(), "Is It a Function?"); assert.equal(await p.locator('[data-k="std8.13"]').getAttribute("aria-pressed"), "false", "a mixed bellringer doesn't pick the standard"); await k("std8.13");
    await fits("setup"); await snap("1-start"); await k("start");
    // wait time: three taps, timed
    await k("wait"); await p.clock.runFor(4000); await k("wait"); await p.clock.runFor(2000); await k("wait");
    // who answered: two students, one twice, then undo the repeat
    const seat = (id) => p.locator('[data-k="s' + id + '"]').click(); await seat("d0:0"); await seat("d1:0"); await seat("d1:0"); assert.match(await p.locator(".evSeatTop").textContent(), /2 of 12 answered17%/);
    await k("undo"); assert.equal(await p.locator('[data-k="sd1:0"] .evTimes').textContent(), "1");
    await fits("running"); await snap("2-running");
    // other tools under More
    await k("mblock"); await k("block"); await k("blockhGave a hint"); await k("block"); if (name === "phone") await snap("3-roadblock");
    await k("mact"); await k("actteach"); await p.clock.runFor(120000); await k("actpractice"); await p.clock.runFor(60000);
    await k("mtech"); await k("tech"); await p.clock.runFor(60000); await tap("One more student"); await k("tech");
    await k("mq"); await k("q3"); await k("mcheck"); await k("ckpairs"); await k("ac1"); await k("mgroup"); await k("gconflict"); await k("grouphReset the task");
    await k("mexp"); await k("xclaim"); await k("xreason"); await k("mresp"); for (let i = 0; i < 10; i++) { await k("rsPartly right"); await k("rfAsked why"); await tap("Next student"); } assert.match(await p.locator('[data-tool="resp"]').textContent(), /which is the most/);
    await p.locator('[data-k="note"]').fill("Avery got it"); assert.match(await p.locator(".evWarn:visible").textContent(), /Avery/); await p.locator('[data-k="note"]').fill("3 students got it"); await tap("Save note");
    // the clock survives a reload in the signed-in page (saved on the device); here it runs out
    await p.clock.runFor(17 * 60000); assert.match(await p.locator(".evTime").textContent(), /Time's up/); await p.getByRole("button", { name: "+5 min" }).waitFor();
    await k("finish"); const sum = await p.locator(".evSum").textContent();
    for (const re of [/2 roadblocks\. How I responded: Gave a hint 1\./, /interacting in 1 of 1 check /, /2 students? affected|2 student-minutes/, /Teacher delivery 2 min, Practice 1[89]/, /after my question 4(\.\d)? seconds average, 1 question; after a response 2(\.\d)? seconds average/, /Strategic 1/, /2 of 12 students answered, 17%/, /10 student responses\. My follow-up: Asked why 10/, /claim in 1, evidence in 0, reasoning in 1/, /1 note/]) assert.match(sum, re);
    await fits("finished"); await snap("4-finished");
    // after class
    await tap("Add the after-class log"); const found = p.locator(".evCard", { hasText: "What Anchor Board has" });
    await found.getByText(/Unit Test, 8 students, first try, before corrections: 62\.5% average/).waitFor(); assert.match(await found.textContent(), /Recorded by app/); assert.match(await found.textContent(), /Planned only/); assert.equal(await p.locator('[data-k="std8.13"]').getAttribute("aria-pressed"), "true", "the capture's standard carries over");
    await k("checkBellringer"); await k("showMost had it"); await p.locator("#as_who").fill("4 students"); await found.locator(".evFound", { hasText: "Unit Test" }).getByRole("button").click(); await found.locator(".evFound", { hasText: "Functions: Guided Notes" }).getByRole("button", { name: "It happened" }).click(); await found.locator(".evFound", { hasText: "Bellringer," }).getByRole("button", { name: "Keep as planned only" }).click();
    assert.equal(await p.locator("#as_who").inputValue(), "4 students"); await p.locator(".evFix").getByRole("button", { name: "Asked a question" }).click(); assert.equal(await p.locator(".evFix").count(), 0);
    await fits("after class"); await snap("5-after-class"); if (shots) await p.screenshot({ path: shots + "/" + name + "-5-after-class-whole.png", fullPage: true });
    // log
    await tap("See it in the log"); await p.locator(".evItem").first().waitFor(); assert.equal(await p.locator(".evItem").count(), 2); const log = await p.locator("#out").textContent();
    for (const re of [/2nd period, after class/, /Is It a Function\? · 8\.13/, /4 students/, /planned, and I confirmed it happened/, /Asked a question 1/]) assert.match(log, re);
    assert.ok(!/Avery|Riley/.test(log), "no names in the log"); await fits("log"); await snap("6-log");
    const del = p.locator(".evItem", { hasText: "live capture" }); await del.getByRole("button", { name: "Delete" }).click(); await p.waitForFunction(() => document.querySelectorAll(".evItem").length === 1); await tap("Put it back"); await p.waitForFunction(() => document.querySelectorAll(".evItem").length === 2);
    assert.match(await p.locator("#out").textContent(), /2 of 12 students answered/, "everything came back");
    await del.getByRole("button", { name: "Edit" }).click(); await p.locator(".evEdit input").fill("Functions and tables"); await tap("Save"); await del.getByRole("button", { name: /Show each tap/ }).click(); assert.match(await del.textContent(), /Functions and tables/); await fits("each tap");
    // scores
    await p.locator('#tabs').getByRole('button', { name: 'Results' }).click();
    await p.locator('[data-k="wper"]').selectOption("2nd"); assert.ok(!/corrections/i.test(await p.locator('[data-k="wid"]').textContent()), "corrections are not a first try"); await p.locator('[data-k="wid"]').selectOption("v1");
    const wa = p.locator(".evCard", { hasText: "Common wrong answers" }); await wa.locator(".evTable").waitFor(); assert.match(await wa.textContent(), /8 students\. First tries only/); assert.ok(await wa.locator(".evMiss").count() >= 2); await wa.getByRole("button", { name: "Save to my evidence" }).click();
    await p.locator('[data-k="rper"]').selectOption("2nd"); await p.locator('[data-k="ra"]').selectOption("v1"); await p.locator('[data-k="rb"]').selectOption("t1"); const ra = p.locator(".evCard", { hasText: "Results after a reteach" }); await k("rs8.14"); await ra.getByText(/The same 8 students, 16 first tries on 8\.14/).first().waitFor();
    assert.match(await ra.locator(".evSay").textContent(), /No reteach is confirmed/); await k("did"); await p.locator("#rtWhat").fill("Substituting negatives, 6 students"); assert.match(await ra.locator(".evSay").textContent(), /I retaught this: Substituting negatives, 6 students\./); await fits("results"); await snap("7-results"); if (shots) await ra.screenshot({ path: shots + "/" + name + "-8-reteach.png" });
    await ra.getByRole("button", { name: "Save to my evidence" }).click(); const cmp = p.locator(".evCard", { hasText: "Compare two assessments" }); await p.locator('[data-k="per"]').selectOption("2nd"); await p.locator('[data-k="a"]').selectOption("v1"); await p.locator('[data-k="b"]').selectOption("t1"); const say = cmp.locator(".evSay"); await say.waitFor();
    assert.match(await say.textContent(), /8 students took both.*first try, before corrections: 62\.5% average.*Only the first one covered 8\.4\./s); await tap("After corrections"); assert.match(await say.textContent(), /grades after corrections: 81\.3% average/); await tap("First try");
    await fits("scores"); await cmp.getByRole("button", { name: "Save to my evidence" }).click(); await tap("Log"); await p.waitForFunction(() => document.querySelectorAll(".evItem").length === 5, null, { timeout: 5000 }).catch(async (e) => { console.log(name, await p.locator("#out").innerText()); throw e; }); assert.match(await p.locator(".evItem", { hasText: "period, scores" }).first().textContent(), /Recorded by app/); const rt = await p.locator('.evItem', { hasText: 'after a reteach' }).textContent(); assert.match(rt, /Recorded by app/); assert.match(rt, /Entered by meI retaught this/); await fits("log with results");
    assert.deepEqual(errs, []); await cx.close();
}));
await b.close(); srv.close(); console.log("evidence page: ok");

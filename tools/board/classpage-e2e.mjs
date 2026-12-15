// The Class Page (class.html) on the real Week 5 week file, with "For families" made by js/classFamily.js, read from
// stubbed Firestore. Run: node tools/board/classpage-e2e.mjs [outDir]. Checks phone and desktop, a day tap, a paper.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import WEEK5 from "../../data/week5.js";
import { familyOf, weekCodes } from "../../js/classFamily.js";
import * as api from "../../js/stdContent.js";
import { STANDARDS } from "../../data/standards.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), OUT = process.argv[2] || "";

// A posted week like js/publish.js makes (answers already out of the week file's student fields for this check's purpose).
const wk = JSON.parse(JSON.stringify(WEEK5));
const PLAN = { "8th": ["8.25", "8.11"], "7th": ["7.5"], "8th-acc": [] };
for (const [k, c] of Object.entries(wk.classes)) {
    c.hw = c.homework ? { title: "Homework Packet", subtitle: "Due Thursday", days: c.homework.days || [] } : undefined; delete c.homework; c.sd = c.speedDating; delete c.speedDating;
    c.topic = k === "8th" ? "Unit 4: Triangles and Equations" : ""; c.homework = k === "8th" ? "Packet, Mon to Wed" : "";
    c.fam = familyOf(weekCodes(c, { standards: PLAN[k] }), api, STANDARDS);
}
wk.classes["8th"].days[0].stds = ["8.11"];   // Dec 15: Monday's picked standard, as js/publish.js posts it
const DOCS = { "pub/T": { weeks: [{ id: "week4", label: "Week 4", dates: "Nov 9–13", monday: "2026-11-09" }, { id: "week5", label: wk.label, dates: wk.dates, monday: wk.monday }] },
    "pub/T/weeks/week5": wk, "pub/T/cv/week5": { v: {} } };

const types = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".html": "text/html", ".png": "image/png" };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": types[path.extname(f)] || "text/plain" }); r.end(d); }); });
await new Promise((ok) => srv.listen(0, ok)); const BASE = "http://localhost:" + srv.address().port;
const b = await chromium.launch(); let n = 0;
const check = (name, fn) => fn().then(() => n++).catch((e) => { console.error("FAIL", name); throw e; });
async function open(vp, cls, date) {
    const pg = await b.newPage({ viewport: vp }), errs = [];
    await pg.clock.setFixedTime(new Date(date));
    await pg.route(/\/js\/firebase\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "export const db = {};" }));
    await pg.route(/gstatic\.com\/firebasejs\/.*firestore\.js/, (r) => r.fulfill({ contentType: "text/javascript",
        body: `const D=${JSON.stringify(DOCS)}; export const doc=(db,p)=>p; export const getDoc=async(p)=>({exists:()=>!!D[p],data:()=>D[p]});` }));
    await pg.route(/fonts\.(googleapis|gstatic)|i\.ytimg/, (r) => r.abort());
    pg.on("pageerror", (e) => errs.push(e.message));
    await pg.goto(BASE + "/class.html?t=T&c=" + cls);
    await pg.waitForSelector(".cd-feed");
    return { pg, errs };
}
try {
    for (const [name, vp] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1280, height: 900 }]]) {
        const { pg, errs } = await open(vp, "8th", "2026-11-18T15:00:00");
        await check(name + ": today is Wednesday's lesson, the test is tomorrow", async () => {
            assert.match(await pg.textContent(".cp-hero .cp-kicker"), /Today · Wednesday 11\/18/);
            assert.match(await pg.textContent(".cp-hero h1"), /Triangle Practice/);
            const tile = await pg.textContent(".cp-tile.hot"); assert.match(tile, /Test/); assert.match(tile, /Tomorrow/);
        });
        await check(name + ": For families, Standards this week, papers", async () => {
            const fam = await pg.textContent(".cp-fam"); assert.match(fam, /For families/); assert.match(fam, /Words to know/); assert.match(fam, /Watch for this mistake/);
            const st = await pg.textContent(".cp-stds"); assert.match(st, /8\.25/); assert.match(st, /8\.11/);
            assert.ok(await pg.locator(".cp-paperbtn").count() >= 3);
        });
        await check(name + ": the page never scrolls sideways", async () => assert.ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)));
        if (OUT) await pg.screenshot({ path: path.join(OUT, "class-page-" + name + ".png"), fullPage: true });
        await check(name + ": I was absent on Monday opens its catch-up", async () => {   // Dec 15: the dashboard's absent catch-up
            await pg.click("text=I was absent on…");
            await pg.click(".cd-pick .cd-dchip >> nth=0");
            const t = await pg.textContent(".cd-bundle");
            assert.match(t, /Missed day · Mon, Nov 16/); assert.match(t, /Get your papers/); assert.match(t, /Bellringer sheet/); assert.match(t, /Practice/);
            await pg.check(".cd-check input >> nth=0");
            const saved = await pg.evaluate(() => JSON.parse(localStorage.getItem("anchorboard-class:T:8th")));
            assert.deepEqual(saved.out, ["week5:0"]); assert.ok(Object.keys(saved.got).length === 1, "picked-up paper kept on the device");
            await pg.click(".cd-bundle >> text=Practice with step hints");
            await pg.waitForFunction(() => /Mon, Nov 16 lesson/.test(document.querySelector(".cd-prac .cp-eyebrow").textContent));
            await pg.waitForSelector(".cd-prac .cd-choice");
            await pg.click("text=Mark this day caught up");
            assert.match(await pg.textContent(".cd-missed"), /✓ Mon, Nov 16/);
        });
        if (OUT && name === "phone") await pg.locator(".cd-out").screenshot({ path: path.join(OUT, "class-page-missed-monday.png") });
        await check(name + ": Mark done moves a card to Done", async () => {
            await pg.click(".cd-item >> nth=0 >> text=Mark done");
            await pg.click(".cd-seg >> text=Done");
            assert.equal(await pg.locator(".cd-item").count(), 1);
            await pg.click(".cd-seg >> text=All");
        });
        await check(name + ": practice gives a problem with choices and step hints", async () => {
            await pg.waitForSelector(".cd-choice");
            assert.equal(await pg.locator(".cd-choice").count(), 4);
            await pg.click(".cp-hero button:text-is(\"Practice\")");   // today (Wednesday) has no picked standard: the week's, 8.11 and 8.25
            await pg.waitForFunction(() => /This week/.test(document.querySelector(".cd-prac .cp-eyebrow").textContent));
            await pg.click(".cd-prac .cd-seg >> text=8.25");   // a picture standard (js/freshAll.js): 8.25 has only picture templates
            await pg.waitForSelector(".cd-q svg"); assert.equal(await pg.locator(".cd-choice").count(), 4);
            await pg.click(".cd-prac >> text=Show step 1 hint");
            assert.equal(await pg.locator(".cd-hints li").count(), 1);
        });
        await check(name + ": a paper opens and closes", async () => {
            await pg.click(".cp-paperbtn >> nth=0"); await pg.waitForSelector("#paper:not([hidden]) .cp-sheet");
            await pg.keyboard.press("Escape"); assert.ok(await pg.isHidden("#paper"));
        });
        await check(name + ": no page errors", async () => assert.deepEqual(errs, []));
        await pg.close();
    }
    // A Saturday before the week: the week's topic, not a day; a week posted before Nov 30 (no fam) still draws.
    const { pg, errs } = await open({ width: 390, height: 844 }, "8th-acc", "2026-11-14T10:00:00");
    await check("weekend: the week's topic leads, no families card without standards", async () => {
        assert.match(await pg.textContent(".cp-hero .cp-kicker"), /Week 5/);
        assert.equal(await pg.locator(".cp-fam").count(), 0); assert.equal(await pg.locator(".cp-stds").count(), 0);
        assert.deepEqual(errs, []);
    });
} finally { await b.close(); srv.close(); }
console.log("classpage-e2e: " + n + " checks passed");

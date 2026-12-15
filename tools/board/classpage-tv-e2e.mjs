// The Class Page's teacher view (Dec 15, Eddie: share the student dashboard with another teacher, with a teacher view).
// class.html?t=T&c=8th#tv=<token>: the same page, a Teacher view banner, and "See the questions" on each open
// assignment, drawn from share/{token} (js/shareAsg.js classDoc). Real Week 5 file, stubbed Firestore.
// Run: node tools/board/classpage-tv-e2e.mjs [outDir]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import WEEK5 from "../../data/week5.js";
const SH = await import("../../js/shareAsg.js"), C = await import("../../js/assignCore.js");
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), OUT = process.argv[2] || "";

const now = new Date(2026, 10, 18, 10, 0).getTime(), H = 36e5;   // Wed of Week 5, 10 AM
const pool = [3, 5, 8, 11, 6].map((n, i) => ({ id: "p" + i, std: "8.9", q: "Solve: 2x + " + n + " = " + (n + 8) + ". What is 3/4 of x?", a: "4", ch: ["4", "3", String(n), "8"], lvl: 2 }));
const idx = [
    { id: "a1", title: "Slope practice", type: "practice", cls: "8th", status: "open", periods: ["1st", "2nd"], due: now + 5 * H },
    { id: "a2", title: "Unit 4 test", type: "test", cls: "8th", status: "open", periods: ["1st"], due: now + 50 * H },
    { id: "a3", title: "Ratios quiz", type: "test", cls: "7th", status: "open", periods: ["5th"], due: now + 3 * H }];
const mk = (id, type, title) => ({ id, type, title, cls: "8th", code: "555555", periods: ["1st"], status: "open", opts: Object.assign({}, C.DEFAULTS),
    skills: type === "test" ? [{ k: "q1", std: "8.9", name: "Q1", pool, w: 2, pin: 1 }, { k: "q2", std: "8.9", name: "Q2", pool, w: 1, pin: -1, bx: 1 }] : [{ k: "s1", std: "8.9", name: "Two-step equations", pool, need: 3 }] });
const defs = new Map([["a1", mk("a1", "practice", "Slope practice")], ["a2", mk("a2", "test", "Unit 4 test")]]);
const TOK = "Tv3dEf6hIj9kLm2nOp5qRs8t", TOK7 = "Sv3dEf6hIj9kLm2nOp5qRs8t";
const LIST = (await import("../../js/pubAsg.js")).pubList(idx);
const DOCS = { "pub/T": { weeks: [{ id: "week5", label: WEEK5.label, dates: WEEK5.dates, monday: WEEK5.monday }] }, "pub/T/weeks/week5": WEEK5, "pub/T/asg/list": { list: LIST, at: now },
    ["share/" + TOK]: SH.classDoc("T", "8th", idx, defs), ["share/" + TOK7]: SH.classDoc("T", "7th", idx, defs) };
const types = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".html": "text/html", ".png": "image/png" };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": types[path.extname(f)] || "text/plain" }); r.end(d); }); });
await new Promise((ok) => srv.listen(0, ok)); const BASE = "http://localhost:" + srv.address().port;
const b = await chromium.launch();
async function open(q, vp = { width: 1280, height: 900 }, scale = 1) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: scale }), pg = await ctx.newPage(), errs = [];
    await pg.clock.setFixedTime(new Date(now));
    await pg.route(/\/js\/firebase\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "export const db = {};" }));
    await pg.route(/gstatic\.com\/firebasejs\/.*firestore\.js/, (r) => r.fulfill({ contentType: "text/javascript",
        body: `const D=${JSON.stringify(DOCS)}; export const doc=(db,p)=>p; export const getDoc=async(p)=>({exists:()=>!!D[p],data:()=>D[p]});` }));
    await pg.route(/fonts\.(googleapis|gstatic)|i\.ytimg/, (r) => r.abort());
    pg.on("pageerror", (e) => errs.push(e.message));
    await pg.goto(BASE + "/class.html?" + q);
    await pg.waitForSelector(".cd-feed");
    return { pg, errs, ctx };
}
try {
    // the teacher view
    let { pg, errs, ctx } = await open("t=T&c=8th#tv=" + TOK, { width: 1280, height: 900 }, 2);
    assert.equal(await pg.locator(".cp-tvbar").count(), 1, "no Teacher view banner");
    const sq = pg.locator(".cd-item:has-text('Slope practice') .cd-tvq");
    assert.equal(await sq.count(), 1, "no See the questions on the practice");
    assert.match(await sq.locator("summary").innerText(), /1 skill/);
    await sq.locator("summary").click(); await pg.waitForSelector(".cd-item:has-text('Slope practice') .shq");
    assert.equal(await pg.locator(".cd-item:has-text('Slope practice') .shitem").count(), 4);
    assert.ok(await pg.locator(".cd-item:has-text('Slope practice') .shtext .frac").count() > 0, "fractions not stacked");
    const tq = pg.locator(".cd-item:has-text('Unit 4 test') .cd-tvq"); await tq.locator("summary").click();
    await pg.waitForSelector(".cd-item:has-text('Unit 4 test') .shq");
    assert.equal(await pg.locator(".cd-item:has-text('Unit 4 test') .shq").count(), 2);
    assert.match(await pg.locator(".cd-item:has-text('Unit 4 test')").innerText(), /Bonus/);
    assert.equal(await pg.locator(".shch li.ok").count(), 0, "answers show");
    const all = await pg.locator("main").innerText();
    assert.ok(!/555555/.test(all), "a join code shows");
    if (OUT) { await pg.locator(".cp-tvbar").scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(OUT, "8-teacher-view-top.png") }); await pg.locator(".cd-item:has-text('Slope practice')").screenshot({ path: path.join(OUT, "9-teacher-view-questions.png") }); }
    // Other weeks links keep the teacher view
    const ow = pg.locator(".cp-weeks a").first(); if (await ow.count()) assert.match(await ow.getAttribute("href"), new RegExp("#tv=" + TOK + "$"));
    assert.deepEqual(errs, []); await ctx.close();
    // phone
    ({ pg, errs, ctx } = await open("t=T&c=8th#tv=" + TOK, { width: 390, height: 844 }, 3));
    await pg.locator(".cd-item:has-text('Slope practice') .cd-tvq summary").click(); await pg.waitForSelector(".shq");
    if (OUT) await pg.locator(".cd-item:has-text('Slope practice')").screenshot({ path: path.join(OUT, "10-teacher-view-phone.png") });
    assert.deepEqual(errs, []); await ctx.close();
    // the plain student link: nothing extra
    ({ pg, errs, ctx } = await open("t=T&c=8th"));
    assert.equal(await pg.locator(".cp-tvbar, .cd-tvq").count(), 0, "student page shows teacher view");
    assert.deepEqual(errs, []); await ctx.close();
    // another class's token, or a link turned off: the plain student page
    for (const h of ["#tv=" + TOK7, "#tv=Xv3dEf6hIj9kLm2nOp5qRs8t", "#tv=short"]) {
        ({ pg, errs, ctx } = await open("t=T&c=8th" + h));
        assert.equal(await pg.locator(".cp-tvbar, .cd-tvq").count(), 0, "teacher view with " + h);
        assert.deepEqual(errs, []); await ctx.close();
    }
    console.log("classpage-tv-e2e: all checks passed");
} finally { await b.close(); srv.close(); }
process.exit(0);

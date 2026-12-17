// The Class Page's Assignments box (Dec 6) on the real Week 5 file, with stubbed Firestore.
// Run: node tools/board/classpage-asg-e2e.mjs [outDir]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import WEEK5 from "../../data/week5.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), OUT = process.argv[2] || "";

const now = new Date(2026, 10, 18, 10, 0).getTime(), H = 36e5;   // Wed of Week 5, 10 AM
const LIST = [
    { t: "Old practice", ty: "Practice", cls: "8th", pers: ["1st"], due: now - 30 * H },
    { t: "Slope practice", ty: "Practice", cls: "8th", pers: ["1st", "2nd"], due: now + 5 * H },
    { t: "Ratios quiz", ty: "Quiz", cls: "7th", pers: ["5th"], due: now + 3 * H },
    { t: "Unit 4 test", ty: "Test", cls: "8th", pers: ["1st"], due: now + 50 * H },
];
const DOCS = { "pub/T": { weeks: [{ id: "week5", label: WEEK5.label, dates: WEEK5.dates, monday: WEEK5.monday }] }, "pub/T/weeks/week5": WEEK5 };
const types = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".html": "text/html", ".png": "image/png" };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": types[path.extname(f)] || "text/plain" }); r.end(d); }); });
await new Promise((ok) => srv.listen(0, ok)); const BASE = "http://localhost:" + srv.address().port;
const b = await chromium.launch();
async function open(cls, docs, vp = { width: 390, height: 844 }) {
    const pg = await b.newPage({ viewport: vp }), errs = [];
    await pg.clock.setFixedTime(new Date(now));
    await pg.route(/\/js\/firebase\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "export const db = {};" }));
    await pg.route(/gstatic\.com\/firebasejs\/.*firestore\.js/, (r) => r.fulfill({ contentType: "text/javascript",
        body: `const D=${JSON.stringify(docs)}; export const doc=(db,p)=>p; export const getDoc=async(p)=>({exists:()=>!!D[p],data:()=>D[p]});` }));
    await pg.route(/fonts\.(googleapis|gstatic)|i\.ytimg/, (r) => r.abort());
    pg.on("pageerror", (e) => errs.push(e.message));
    await pg.goto(BASE + "/class.html?t=T&c=" + cls);
    await pg.waitForSelector(".cd-feed");
    return { pg, errs };
}
try {
    // Dec 15: assignments are cards in the dashboard feed (.cd-feed), with a status; Open goes to do.html, which asks for the code
    const asgText = (pg) => pg.$$eval(".cd-item", (c) => c.map((x) => x.innerText).filter((t) => /Practice|Quiz|Test/.test(t) && /period/.test(t)).join("\n---\n"));
    let { pg, errs } = await open("8th", { ...DOCS, "pub/T/asg/list": { list: LIST, at: now } });
    const txt = await asgText(pg);
    assert.match(txt, /PAST DUE\s+Old practice/i); assert.match(txt, /DUE TODAY\s+Slope practice/i); assert.match(txt, /COMING UP\s+Unit 4 test/i);
    const feed = await pg.locator(".cd-feed").innerText();
    assert.ok(!/Ratios/.test(feed), "7th work shows on 8th page");
    assert.match(feed, /join code in class/);
    assert.ok(!/\d{6}/.test(feed), "a code-like number shows");
    assert.equal(await pg.locator(".cd-item:has-text('Slope practice') a.cp-btn").getAttribute("href"), "do.html");
    // Dec 16: an assignment or test never takes a Done mark of the kid's own (its progress is on Assignments)
    assert.equal(await pg.locator(".cd-item:has-text('Slope practice') button:has-text('Mark done')").count(), 0, "Mark done on an assignment card");
    assert.equal(await pg.locator(".cd-item:has-text('Unit 4 test') button:has-text('Mark done')").count(), 0, "Mark done on a test card");
    assert.ok(await pg.locator(".cd-item button:has-text('Mark done')").count() > 0, "Mark done gone from paper items too");
    assert.deepEqual(errs, []);
    if (OUT) await pg.screenshot({ path: path.join(OUT, "class-asg-phone.png"), fullPage: true });
    await pg.close();
    ({ pg, errs } = await open("7th", { ...DOCS, "pub/T/asg/list": { list: LIST, at: now } }, { width: 1280, height: 900 }));
    assert.match(await asgText(pg), /Ratios quiz/);
    if (OUT) await pg.locator(".cd-feed").screenshot({ path: path.join(OUT, "class-asg-desktop.png") });
    await pg.close();
    ({ pg, errs } = await open("8th-acc", { ...DOCS, "pub/T/asg/list": { list: LIST, at: now } }));
    assert.equal(await asgText(pg), "", "another class's work shows");
    assert.ok(!/join code in class/.test(await pg.locator(".cd-feed").innerText()), "no assignments, no join code line");
    await pg.close();
    ({ pg, errs } = await open("8th", DOCS));   // no list doc yet (before the teacher opens assign.html)
    assert.equal(await asgText(pg), ""); assert.deepEqual(errs, []);
    console.log("classpage-asg-e2e: all checks passed");
} finally { await b.close(); srv.close(); }
process.exit(0);

// Class Page "About this class" (Dec 1) and the syllabus editor (classinfo.html). The public database is played by this
// test (the Class Page's two Firebase modules are swapped for a stand-in that serves pub/ documents made here), so no account
// or network is needed. Published Week 5 (8th Grade) with made-up standards marks; no student data.
// node tools/board/classpage-about.test.mjs <shots>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium, devices } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
import { defaultAbout, outcomesFor, aboutPublic } from "../../js/classAbout.js";
import { STANDARDS } from "../../data/standards.js";
import { lanesFor, timelineNext } from "../../js/timelineCore.js";
import { icanOf } from "../../js/stdContent.js";
import * as contentApi from "../../js/stdContent.js";
import { familyOf } from "../../js/classFamily.js";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const W5 = (await import("../../data/week5.js")).default;
const T = "teacher123", progress = { "8th": { "8.25": { s: "taught", d: "2026-11-17" }, "8.13": { s: "teaching", d: "2026-11-30" } } };
const about8 = aboutPublic(defaultAbout("8th"), "8th", outcomesFor("8th", { progress, lanes: lanesFor("8th", null), since: "2026-10-14", stds: STANDARDS, ican: icanOf, timelineNext }), 1);
about8.pdf = "https://drive.google.com/file/d/example/view";
const PUB = {
    ["pub/" + T]: { weeks: [{ id: W5.id, label: W5.label, dates: W5.dates, monday: W5.monday }], classes: { "8th": { label: "8th Grade" } } },
    ["pub/" + T + "/weeks/" + W5.id]: { id: W5.id, label: W5.label, dates: W5.dates, monday: W5.monday, pv: 4, classes: { "8th": Object.assign({}, W5.classes["8th"], { fam: familyOf(["8.25", "8.11"], contentApi, STANDARDS) }), "7th": W5.classes["7th"] } },
    ["pub/" + T + "/about/8th"]: about8,
    ["pub/" + T + "/about/7th"]: { cls: "7th", off: true },
};
const browser = await chromium.launch(), errs = [];
let checks = 0;
async function page(opts) {
    const ctx = await browser.newContext(opts);
    await ctx.route("**/js/firebase.js", (r) => r.fulfill({ contentType: "text/javascript", body: "export const db = {};" }));
    await ctx.route("https://www.gstatic.com/firebasejs/**/firebase-firestore.js", (r) => r.fulfill({ contentType: "text/javascript", body:
        "export const doc = (db, p) => p; export const getDoc = async (p) => { const d = (window.__PUB || {})[p]; return { exists: () => !!d, data: () => d }; };" }));
    await ctx.addInitScript((pub) => { window.__PUB = pub; }, PUB);
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); return p;
}

/* ---------- 8th Grade, laptop ---------- */
let p = await page({ viewport: { width: 1280, height: 900 } });
await p.goto("http://127.0.0.1:5000/class.html?t=" + T + "&c=8th&w=" + W5.id); await p.waitForSelector("#about");
assert.equal(await p.$eval("#cp-mail", (a) => a.getAttribute("href")), "mailto:esteers4580@shelbyed.org"); checks++;
assert.match(await p.$eval("#cp-mail", (a) => a.textContent), /Email Mr\. Steers/); checks++;
const ab = await p.$eval("#about", (s) => s.innerText);
["About this class", "esteers4580@shelbyed.org", "Thrillshare (Rooms)", "How grades work", "60%", "Gold", "Late work and retakes", "What we are learning this nine weeks", "SOAR", "Supplies", "Websites we use", "Full syllabus (PDF)"].forEach((x) => assert.ok(ab.toLowerCase().includes(x.toLowerCase()), "About shows " + x));
checks++;
assert.ok(!/Schoology|obond|kkerr|Textbook/.test(ab), "no Schoology, no teammates, no textbook line for 8th"); checks++;
assert.equal(await p.$$eval("#about details[open]", (d) => d.length), 1, "only How grades work starts open"); checks++;
await p.click("#about summary:has-text('What we are learning')");
const learn = await p.$eval("#about details:nth-of-type(3)", (d) => d.innerText);
assert.ok(learn.includes("8.25") && learn.includes("8.13") && learn.includes("Now") && learn.includes("Coming up next"), "so far, now and next"); checks++;
assert.equal(await p.$eval("#about a.cp-btn.go", (a) => a.target + " " + a.href), "_blank https://drive.google.com/file/d/example/view"); checks++;
assert.equal(await p.$eval("a.cp-abopen", (a) => a.href), "https://scs-schools.rooms.thrillshare.com/rooms", "Open Rooms"); checks++;
// For families (Dec 1 fix: words are { t, d }) and Standards this week
const fam = await p.$eval(".cp-fam", (s) => s.innerText).catch(() => "");
assert.ok(/For families/i.test(fam) && /Words to know/i.test(fam) && /Ask tonight/i.test(fam), "the For families card shows, with its words"); assert.ok(await p.$(".cp-stds"), "Standards this week shows"); checks++;
const dts = await p.$$eval(".cp-fam dt", (x) => x.map((y) => y.textContent)); assert.ok(dts.length >= 2 && dts.every((t) => t && !/undefined|object/i.test(t)), "each word reads: " + dts.join(", ")); checks++;
// day titles in the feed (Dec 15: the feed replaced the day strip) start with a capital
const labels = await p.$$eval(".cd-item h3", (s) => s.map((x) => x.textContent));
assert.ok(labels.length && labels.every((l) => !/^[a-z]/.test(l)), "day titles start with a capital: " + labels.join(", ")); checks++;
// the About section sits after the papers and before Other weeks
const order = await p.$$eval("main > section, main > .cd-grid > section", (s) => s.map((x) => x.id || x.className));
assert.ok(order.indexOf("about") > order.findIndex((c) => /cd-feed/.test(c)), "About comes after This week"); checks++;
await p.screenshot({ path: OUT + "/classpage-about-desk.png", fullPage: true });
// Week at a glance
await p.click("text=Print the week"); await p.waitForSelector(".cp-glance");
const g = await p.$eval(".cp-glance", (s) => s.innerText);
assert.ok(g.includes(W5.label) && g.includes("Monday") && g.includes("Friday") && g.includes("Questions? Email esteers4580@shelbyed.org"), "glance: week, days, contact"); checks++;
assert.ok(!/Answer|TEACHER KEY/i.test(g), "no answers on the glance"); checks++;
await p.emulateMedia({ media: "print" });
assert.equal(await p.$eval("main", (m) => getComputedStyle(m).display), "none", "prints the glance alone"); checks++;
await p.screenshot({ path: OUT + "/classpage-glance.png" }); await p.emulateMedia({ media: "screen" });
await p.click(".cp-paperbar >> text=Close");

/* ---------- 7th Grade: About turned off, page as before ---------- */
p = await page({ viewport: { width: 1280, height: 900 } });
await p.goto("http://127.0.0.1:5000/class.html?t=" + T + "&c=7th&w=" + W5.id); await p.waitForSelector(".cd-feed");
assert.equal(await p.$("#about"), null); assert.equal(await p.$("#cp-mail"), null); checks++;

/* ---------- phone ---------- */
p = await page(devices["iPhone 13"]);
await p.goto("http://127.0.0.1:5000/class.html?t=" + T + "&c=8th&w=" + W5.id); await p.waitForSelector("#about");
assert.equal(await p.$eval("#cp-mail", (a) => a.innerText.trim()), "Email"); checks++;
const head = await p.$eval(".cbar", (h) => h.getBoundingClientRect().height);
assert.ok(head < 80, "header stays one row on a phone (" + head + "px)"); checks++;
assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "no sideways scroll"); checks++;
await p.screenshot({ path: OUT + "/classpage-about-phone.png", fullPage: true });

/* ---------- the editor (demo: this device only) ---------- */
const ed = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); ed.on("pageerror", (e) => errs.push("editor: " + e.message));
// Dec 1 (#205): with no class asked, the editor opens the first class (7th), so ask for 8th
await ed.goto("http://127.0.0.1:5000/classinfo.html?demo&cls=8th"); await ed.waitForSelector("#ciSave");
assert.equal(await ed.$eval("#classes [aria-pressed=true]", (b) => b.textContent), "8th Grade"); checks++;
const val = (label) => ed.$eval(`label.ci-field:has(.ci-lab:text-is("${label}")) .ci-in`, (x) => x.value);
assert.equal(await val("Email"), "esteers4580@shelbyed.org"); assert.equal(await val("Message me on"), "Thrillshare (Rooms)"); assert.equal(await val("Textbook (leave empty for none)"), ""); checks++;
assert.ok((await ed.$eval("#ciOut", (b) => b.innerText)).includes("Fills itself in"), "outcomes preview explains itself"); checks++;
await ed.fill('label.ci-field:has(.ci-lab:text-is("Supplies (one per line)")) .ci-in', "Pencils\nCalculator");
await ed.click("#ciSave"); await ed.waitForTimeout(500);
assert.match(await ed.$eval("#status", (s) => s.textContent), /This device only/); checks++;
await ed.click("#classes button:has-text('7th Grade')");
assert.match(await val("Textbook (leave empty for none)"), /enVision/); checks++;
await ed.click("#classes button:has-text('8th Grade')");
assert.equal(await val("Supplies (one per line)"), "Pencils\nCalculator", "the change stays while switching classes"); checks++;
const tot = ed.locator(".ci-sum"); assert.equal(await tot.textContent(), "Total: 100%"); checks++;
await ed.screenshot({ path: OUT + "/classinfo.png", fullPage: true });

// the publish step, with a stand-in store: one public copy per class, outcomes from the marks, a turned-off class stays off
const pub = await ed.evaluate(async () => {
    const { refreshAbout } = await import("/js/aboutPublish.js?v=1"), w = {}, today = new Date().toISOString().slice(0, 10);
    const docs = { "teacher/u1/standards/progress": { "8th": { "8.13": { s: "teaching", d: today } } }, "teacher/u1/settings/about": { classes: { "7th": { off: true } } } };
    const store = { rooms: { get: async (p) => docs[p] || null, save: async (p, d) => { w[p] = d; } } };
    const n = await refreshAbout(store, "u1"), pack = (await import("/data/weeks.js?v=64")).PACK;
    return { n, pack, keys: Object.keys(w).sort(), a8: w["pub/u1/about/8th"], a7: w["pub/u1/about/7th"] };
});
if (pub.pack === "calera") {
    assert.equal(pub.n, 3); assert.deepEqual(pub.keys, ["pub/u1/about/7th", "pub/u1/about/8th", "pub/u1/about/8th-acc"]);
    assert.deepEqual(pub.a7, { cls: "7th", off: true, at: pub.a7.at }); assert.equal(pub.a8.email, "esteers4580@shelbyed.org");
    assert.deepEqual(pub.a8.sofar.map((x) => x.c + (x.now ? "*" : "")), ["8.13*"]); assert.ok(pub.a8.next.length > 0);
    checks++;
} else console.log("(publish step: this browser is not the Calera account, so only a saved syllabus would publish; got " + pub.n + ")");

assert.deepEqual(errs, []);
console.log("class page about: " + checks + " checks passed");
await browser.close();

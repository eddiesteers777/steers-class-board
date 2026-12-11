// Student scans end to end against the Firebase emulators: the teacher opens a scan in Student Work (Collect scans),
// two students join on their own "Chromebooks" (Chrome's fake camera), scan, retake, add a back, turn in; the teacher's
// live list shows who turned in; File into Student Work makes one assignment with the pages under the names they
// tapped, and every student copy is deleted. Also: a third student is refused after the scan closes.
// Needs: firebase emulators (firestore 8080, auth 9099) for project steers-class-board, the repo served at 127.0.0.1:5000,
// and the firebase@12.1.0 npm package (FIREBASE_SDK=path/to/node_modules/firebase/).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/scan/scan-e2e.mjs <shots dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [], logs = [];
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
const list = async (path) => { const r = await fetch(EMU + "/" + path, { headers: H }); const j = await r.json(); return j.documents || []; };
const getDocRaw = async (path) => { const r = await fetch(EMU + "/" + path, { headers: H }); return r.ok ? r.json() : null; };

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
    "--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(w = 1366, h = 768) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, permissions: ["camera"] });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
const watch = (p, tag) => { p.on("console", (m) => { if (m.type() === "error" && !/PERMISSION_DENIED|permission/i.test(m.text())) logs.push(tag + ": " + m.text()); }); p.on("pageerror", (e) => logs.push(tag + " PAGEERROR: " + e.message)); };

// ---------- teacher ----------
const email = "scant" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
const T = await ctx(1366, 900), t = await T.newPage(); watch(t, "teacher");
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "scan" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = c.user.uid;
    await F.setDoc(F.doc(db, "teacher/" + u + "/rosters/all"), { periods: { "1st": ["Ava R.", "Ben S.", "Cara L."], "2nd": [], "4th": [], "5th": [], "6th": [] }, at: Date.now() });
    return u;
}, email);
await t.goto(BASE + "/work.html?emu&per=1st");
await t.waitForSelector("#status[data-state=ok]", { timeout: 30000 });
// Dec 11: Collect scans sits in the Papers menu under Work
const openScans = async () => { await t.click(".sxgp:has-text('Papers') .sxgpC"); await t.click(".sxmenu >> text=Collect scans"); };
await openScans().catch(async () => { await t.click(".sxn >> text=Work"); await t.waitForSelector(".sxgp"); await openScans(); });
await t.waitForSelector("#scOpen");
await t.click("#scOpen"); await t.waitForSelector("text=Name the assignment."); check(true, "won't open without a title");
await t.fill("#scTitle", "Triangle exit ticket"); await t.selectOption("#scPer", "1st");
await t.click("#scOpen");
await t.waitForSelector(".sc-code", { timeout: 20000 });
const code = (await t.textContent(".sc-code")).trim();
check(/^[1-9]\d{5}$/.test(code), "a 6-digit code: " + code);
check((await t.textContent(".sc-count")).startsWith("0 of 3 turned in"), "list starts at 0 of 3");
await t.screenshot({ path: OUT + "/scan-1-teacher-open.png", fullPage: true });

// ---------- students ----------
async function student(name) {
    const c = await ctx(1366, 768), p = await c.newPage(); watch(p, name);
    // a 1280 x 720 front camera, like the student Chromebooks (Dec 3 camera check): each side is two half shots
    await p.addInitScript(() => { const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = () => gum({ video: { width: { exact: 1280 }, height: { exact: 720 } }, audio: false }); });
    await p.goto(BASE + "/scan.html?emu&c=" + code);
    await p.waitForSelector(".pname", { timeout: 20000 });
    await p.click(".pname >> text=" + name);
    await p.waitForSelector("[data-scan='0']");
    return { c, p };
}
const live = (p) => p.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0 && !document.querySelector("#snap").disabled, null, { timeout: 20000 });
/** One whole-page picture (the default), then the page to check. */
async function one(p) { await live(p); if (await p.$(".scstep:has-text('Step 1 of 2')")) throw new Error("expected one picture"); await p.click("#snap"); await p.waitForSelector("#keep"); }
/** Sharper: top half, then bottom half, then the joined page to check. */
async function halves(p) {
    await live(p); await p.waitForSelector("text=Step 1 of 2"); await p.click("#snap");
    await p.waitForSelector("text=Step 2 of 2"); await live(p); await p.click("#snap"); await p.waitForSelector("#keep");
}
const ava = await student("Ava R.");
await ava.p.click("[data-scan='0']"); await one(ava.p); await ava.p.click("#retake");   // retake
await one(ava.p); await ava.p.screenshot({ path: OUT + "/scan-2-student-review.png" });
check(!!(await ava.p.$("#fix")) && !(await ava.p.$("[data-fix='0']")), "by default a 720p Chromebook takes one picture per side");
await ava.p.click("#keep");
await ava.p.click("[data-scan='1']"); await one(ava.p); await ava.p.click("#keep");   // a back
await ava.p.screenshot({ path: OUT + "/scan-3-student-home.png", fullPage: true });
await ava.p.click("#turnin");
await ava.p.waitForSelector("text=Turned in: 2 pages", { timeout: 20000 }); check(true, "Ava turned in 2 pages");

// the teacher turns on Sharper for this scan; the next student takes two halves
await t.check("#scTwoNow"); await t.waitForFunction(() => document.querySelector("#scTwoNow")?.checked);
const ben = await student("Ben S.");
await ben.p.click("[data-scan='0']"); await halves(ben.p);
check(!!(await ben.p.$("[data-fix='0']")) && !!(await ben.p.$("[data-fix='1']")), "with Sharper on, the next student takes two halves (Fix top / Fix bottom)");
await ben.p.click("#keep"); await ben.p.click("#turnin");
await ben.p.waitForSelector("text=Turned in: 1 page", { timeout: 20000 }); check(true, "Ben turned in 1 page");

// a reload remembers they turned in (pages are never read back)
await ben.p.reload(); await ben.p.waitForSelector("text=Turned in: 1 page", { timeout: 20000 }); check(true, "Ben's reload still shows turned in");

await t.waitForFunction(() => document.querySelector(".sc-count")?.textContent.startsWith("2 of 3 turned in · 3 pages"), null, { timeout: 20000 });
check(true, "teacher's live list: 2 of 3, 3 pages");
await t.screenshot({ path: OUT + "/scan-4-teacher-list.png", fullPage: true });
await t.locator(".sc-row", { hasText: "Ava R." }).locator("text=Look").click();
await t.waitForFunction(() => document.querySelectorAll(".sc-lookbody img").length === 2, null, { timeout: 20000 }); check(true, "Look shows Ava's front and back");
await t.keyboard.press("Escape");

const pages = await list("scan/" + code + "/i");
check(pages.length === 3, "3 page documents in the scan (" + pages.length + ")");
check(pages.every((d) => d.fields.img.stringValue.startsWith("data:image/jpeg;base64,") && d.fields.img.stringValue.length <= 900000), "every page is a JPEG under the cap");

// ---------- close: an open student page says so right away ----------
const cara = await student("Cara L.");
await t.click("text=Close the scan");
await cara.p.waitForSelector("text=Your teacher closed this scan.", { timeout: 20000 }); check(true, "closing reaches a student who hasn't turned in");
await t.waitForSelector("text=Reopen");

// ---------- file ----------
await t.click("#scFile");
await t.waitForSelector("#setView:not([hidden])", { timeout: 30000 });
await sleep(800);
await t.screenshot({ path: OUT + "/scan-5-filed.png", fullPage: true });
const idx = await getDocRaw("teacher/" + uid + "/work/index");
const sets = idx.fields.sets.arrayValue.values.map((v) => v.mapValue.fields);
const meta = sets.find((m) => m.title.stringValue === "Triangle exit ticket");
check(!!meta && meta.period.stringValue === "1st" && +meta.pages.integerValue === 3 && +meta.students.integerValue === 2, "Student Work has the assignment: 1st period, 3 pages, 2 students");
const sdoc = await getDocRaw("teacher/" + uid + "/work/s_" + meta.id.stringValue);
const sp = sdoc.fields.pages.arrayValue.values.map((v) => v.mapValue.fields);
check(sp.filter((x) => x.s.stringValue === "Ava R.").length === 2 && sp.filter((x) => x.s.stringValue === "Ben S.").length === 1, "pages filed under the names they tapped");
const p0 = await getDocRaw("teacher/" + uid + "/work/p_" + sp[0].p.stringValue);
check(p0 && p0.fields.img.stringValue.startsWith("data:image/jpeg"), "page images copied into the teacher's private space");
const widths = {};
for (const x of sp) { const d = await getDocRaw("teacher/" + uid + "/work/p_" + x.p.stringValue); (widths[x.s.stringValue] = widths[x.s.stringValue] || []).push(+d.fields.w.integerValue); }
// the clean scan saves the page enlarged to 1400 tall for smooth stroke edges (Dec 3); the camera detail is still
// about 677 px across (one sideways picture) or 1000 (Sharper)
check(widths["Ava R."].every((w) => w >= 1000 && w <= 1100) && widths["Ben S."][0] >= 950, "filed widths: one picture " + widths["Ava R."].join(", ") + " px, Sharper " + widths["Ben S."][0] + " px (720p camera, saved enlarged)");
check(!(await getDocRaw("scan/" + code)) && (await list("scan/" + code + "/i")).length === 0 && (await list("scan/" + code + "/p")).length === 0, "the scan and every student copy are deleted");
const sl = await getDocRaw("teacher/" + uid + "/work/scans");
check(!sl.fields.list.arrayValue.values, "the scan is gone from the teacher's scan list");
check((await t.textContent("#setView")).includes("Ava R."), "the filed assignment opens in Student Work");

// ---------- closed: a late student is turned away ----------
await ava.p.waitForSelector("text=No scan has that code", { timeout: 20000 }).catch(() => {});
const late = await ctx(), lp = await late.newPage(); watch(lp, "late");
await lp.goto(BASE + "/scan.html?emu&c=" + code); await lp.waitForSelector("text=No scan has that code", { timeout: 20000 });
check(true, "after filing, the code no longer opens");

console.log(logs.length ? "console errors:\n" + logs.join("\n") : "no console errors");
await browser.close();
if (fails.length || logs.length) { console.log("FAILED: " + fails.length + " checks, " + logs.length + " console errors"); process.exit(1); }
console.log("scan e2e passed");

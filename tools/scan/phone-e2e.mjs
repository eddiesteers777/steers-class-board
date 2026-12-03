// Scan with my phone (js/teacherScan.js), end to end against the Firebase emulators. Dec 3, 2026. Eddie: tap a name,
// scan, tap which assignment it is (stacks mix a week's papers), next paper or next student; saved as the photo.
// Chrome's fake camera plays a page on a desk (tools/scan/make_page_video.py), so every picture takes itself.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/scan/phone-e2e.mjs <dir>"
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const video = path.join(OUT, "page.y4m"); if (!fs.existsSync(video)) execSync(`python3 tools/scan/make_page_video.py "${video}"`);
const fails = [], logs = [];
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + video,
    "--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const c = await browser.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"], isMobile: true, hasTouch: true });   // a phone-sized screen
await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const t = await c.newPage();
t.on("console", (m) => { if (m.type() === "error" && !/PERMISSION_DENIED|permission/i.test(m.text())) logs.push(m.text()); }); t.on("pageerror", (e) => logs.push("PAGEERROR: " + e.message));

const email = "phone" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "ph" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": ["Ava R.", "Ben S.", "Cara L."], "2nd": ["Gia K."], "4th": [], "5th": [], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/work.html?emu&per=1st&view=phone");
await t.waitForSelector("#status[data-state=ok]", { timeout: 30000 });
await t.waitForSelector("#phoneBody .ps-name", { timeout: 20000 });
check((await t.$$eval("#phoneBody .ps-name", (b) => b.map((x) => x.dataset.name))).join(",") === "Ava R.,Ben S.,Cara L.", "the period's names, first name and last initial");
check(!(await t.$("#vid")), "no camera until a name is tapped");
const today = await t.evaluate(() => new Date().toLocaleDateString("en-CA"));

// Ava: paper 1 -> a new assignment
await t.click(".ps-name[data-name='Ava R.']");
await t.waitForSelector("#psTitle", { state: "attached", timeout: 30000 }); check(true, "tapped a name: the picture took itself, then Which assignment");
const shot = await t.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => {
    const cv = document.createElement("canvas"); cv.width = i.width; cv.height = i.height; const x = cv.getContext("2d"); x.drawImage(i, 0, 0);
    const d = x.getImageData(Math.round(i.width * 0.1), Math.round(i.height * 0.03), Math.round(i.width * 0.15), Math.round(i.height * 0.08)).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k];
    done({ w: i.width, h: i.height, paper: s / (d.length / 4) }); }; i.src = document.querySelector(".ps-shot").src; }));
check(shot.paper < 245 && shot.paper > 180 && Math.abs(shot.w / shot.h - 381 / 566) < 0.05, "saved as the photo, straightened to the page (" + shot.w + "×" + shot.h + ", paper " + shot.paper.toFixed(0) + ", not cleaned to white)");
await t.screenshot({ path: OUT + "/phone-1-which.png", fullPage: true });
await t.click(".ps-new summary"); await t.fill("#psTitle", "Warm-up Monday"); await t.click("#psNewGo");
// Dec 3 "expect the back": straight back to the camera for the back of that paper, no "scan another" tap
await t.waitForSelector("#psDone", { timeout: 20000 });
check((await t.textContent(".ps-bar span")).includes("back of Warm-up Monday") && (await t.textContent(".ps-undo")).includes("Warm-up Monday, page 1"), "saved; the camera opens again for the back, with Undo");
// the fake camera keeps showing the same side: it must wait, not take the front again as its back
await t.waitForTimeout(4000);
check(!!(await t.$("#vid")) && !(await t.$("#psTitle")) && (await t.textContent("#phoneBody")).includes("Flip the paper over"), "the front still in view is not taken again as its back (waits: Flip the paper over)");
await t.screenshot({ path: OUT + "/phone-2-back.png", fullPage: true });
// the back (the fake camera cannot flip, so tap Take picture): saved with no other tap, then ready for the next paper
await t.waitForSelector("#psSnap:not([disabled])"); await t.click("#psSnap");
await t.waitForSelector(".ps-bar span:has-text('Next paper')", { timeout: 30000 });
check((await t.textContent(".ps-undo")).includes("Warm-up Monday, page 2") && !(await t.$("#psDone")), "the back saved by itself as page 2, then the camera waits for the next paper");
// the next paper: a different day's assignment, then Done: one-sided
await t.waitForSelector("#psSnap:not([disabled])"); await t.click("#psSnap"); await t.waitForSelector("#psTitle", { state: "attached", timeout: 30000 });
check((await t.textContent(".ps-list")).includes("Ava R. has 2 pages here"), "the list shows what Ava already has in each assignment");
await t.click(".ps-new summary"); await t.fill("#psTitle", "Exit ticket Tuesday"); await t.click("#psNewGo"); await t.waitForSelector("#psDone", { timeout: 20000 });
await t.click("#psDone"); await t.waitForSelector(".ps-bar span:has-text('Next paper')", { timeout: 20000 }); check(true, "Done: one-sided skips the back, ready for the next paper");
await t.click("#psNext"); await t.waitForSelector(".ps-name[data-name='Ava R.'].done");
check((await t.textContent(".ps-name[data-name='Ava R.']")).includes("3 pages this week"), "Next student: Ava shows 3 pages this week");
await t.screenshot({ path: OUT + "/phone-3-names.png", fullPage: true });
// Ben: an existing assignment, then Undo
await t.click(".ps-name[data-name='Ben S.']"); await t.waitForSelector(".ps-asg", { timeout: 30000 });
const titles = await t.$$eval(".ps-asg b", (b) => b.map((x) => x.textContent)); check(titles.includes("Warm-up Monday") && titles.includes("Exit ticket Tuesday"), "this week's assignments to pick from: " + titles.join(", "));
await t.click(".ps-asg:has-text('Warm-up Monday')"); await t.waitForSelector("#psUndo", { timeout: 20000 });
await t.click("#psUndo"); await t.waitForSelector("#psTitle", { state: "attached", timeout: 30000 }); check(true, "Undo on the camera takes Ben's page back out and asks again which assignment the paper is");
await t.click("#phoneBody .ps-change"); await t.waitForSelector(".ps-name[data-name='Ben S.']:not(.done)", { timeout: 20000 }); check(true, "Ben shows no pages");
// what was saved
const data = await t.evaluate(async (uid) => {
    const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const g = async (p) => { const s = await F.getDoc(F.doc(db, "teacher/" + uid + "/" + p)); return s.exists() ? s.data() : null; };
    const idx = await g("work/index"), sets = [];
    for (const m of idx.sets) { const s = await g("work/s_" + m.id); const pages = []; for (const p of s.pages) { const d = await g("work/p_" + p.p); pages.push({ s: p.s, by: p.by, img: d && d.img ? d.img.slice(0, 23) : "", removed: !!(d && d.removed) }); } sets.push({ title: s.title, period: s.period, date: s.date, pages }); }
    return sets;
}, uid);
const wm = data.find((s) => s.title === "Warm-up Monday"), et = data.find((s) => s.title === "Exit ticket Tuesday");
check(data.length === 2 && wm && et && wm.period === "1st" && wm.date === today, "two assignments in Student Work, 1st period, dated today");
check(wm.pages.length === 2 && wm.pages.every((p) => p.s === "Ava R." && p.by === "phone" && p.img === "data:image/jpeg;base64,"), "Warm-up Monday: Ava's front and back, as pictures (Ben's undone page gone)");
check(et.pages.length === 1 && et.pages[0].s === "Ava R.", "Exit ticket Tuesday: Ava's paper");
// the camera turns off when leaving the tab
await t.click(".ps-name[data-name='Cara L.']"); await t.waitForSelector("#vid", { timeout: 20000 });
await t.evaluate(() => document.querySelector("#viewTabs button[data-v='week']").click());
await t.waitForTimeout(500);
check(await t.evaluate(() => !document.querySelector("#vid") || !document.querySelector("#vid").srcObject || document.querySelector("#vid").srcObject.getTracks().every((k) => k.readyState === "ended")), "leaving the tab turns the camera off");
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("phone scan e2e passed");

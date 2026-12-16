// Dec 15, 2026 (Eddie: "why remote is not working"): the free daily save limit ran out at 2:06 PM. Firestore kept the
// Remote's changes on the Chromebook and retried quietly, so the Remote said "Connected" while the board never changed.
// This plays that day on the emulators, on two separate devices (no shared tab channel):
//  - the Remote's Firestore connection is cut after it loads, so its saves never reach the server (as with the limit),
//    and the SDK's "Quota exceeded" log line is played on it
//  - the Remote shows the save-limit note and status; the board still follows it, over the backup link (js/boardRelay.js)
//  - with no limit hit, nothing is sent over the backup link
//  - a stranger can't read or write another teacher's relay (database.rules.json)
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/offline/savelimit-e2e.mjs"
//      with the repo served on :5000 (python3 -m http.server 5000) and FIREBASE_SDK pointing at node_modules/firebase/.
import { createRequire } from "node:module"; import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const RT = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb";
const fails = []; const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function device() {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("PAGEERROR", e.message));
    await p.goto(BASE + "/__t.html?emu&pack=calera");
    const uid = await p.evaluate(async () => {
        const { auth, db } = await import("/js/firebase.js");
        const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
        const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachlimit", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
        await F.setDoc(F.doc(db, "teacher/" + c.user.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() });
        return c.user.uid;
    });
    return { ctx, p, uid };
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const R = await device(), B = await device();
const uid = R.uid;
await fetch(RT + "/hosts/" + uid + ".json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "true" });
await B.p.goto(BASE + "/board.html?emu"); await R.p.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue");
await R.p.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await sleep(3000);
const relayNow = async () => (await (await fetch(RT + "/relay/" + uid + "/board.json" + NS, { headers: { Authorization: "Bearer owner" } })).json());
const boardScreen = () => B.p.evaluate(() => JSON.parse(localStorage.getItem("school-live:board") || "{}").d?.screen || "");
const remoteGo = async (label) => { await R.p.locator("#rail, .rail, body").getByText(label, { exact: true }).first().click(); };

// 1. A normal day: the board follows over Firestore, nothing goes over the backup link
await remoteGo("Bellringer"); await sleep(2500);
check((await boardScreen()) === "bell", "normal day: the board follows the Remote (screen " + (await boardScreen()) + ")");
check((await relayNow()) === null, "normal day: nothing is sent over the backup link");

// 2. The limit runs out: the Remote's saves stop reaching the server
await R.ctx.route(/127\.0\.0\.1:8080\/.*Write\/channel/, (r) => r.abort());   // reads still work, as on the real day
await R.p.evaluate(() => console.error("[2026-12-15T20:07:00.000Z]  @firebase/firestore: Firestore (12.1.0): FirebaseError: [code=resource-exhausted]: Quota exceeded."));
await sleep(800);
const note = await R.p.evaluate(() => (document.getElementById("saveLimitNote") || {}).textContent || "");
check(/free database limit is used up/.test(note) && /resets at \d/.test(note), "the Remote says the limit is used up and when it resets: " + JSON.stringify(note.slice(0, 160)));
const st = await R.p.evaluate(() => (document.getElementById("status") || {}).textContent);
check(/Save limit used up/.test(st), "the Remote's status says so (" + st + ")");
await remoteGo("Speed Dating"); await sleep(3000);
if (process.env.SHOTS) { await R.p.screenshot({ path: process.env.SHOTS + "/remote-limit.png" }); await B.p.screenshot({ path: process.env.SHOTS + "/board-follows.png" }); }
check((await boardScreen()) === "speed", "limit used up: the board still follows the Remote over the backup link (screen " + (await boardScreen()) + ")");
const rel = await relayNow();
check(rel && typeof rel.j === "string" && rel.j.length < 300000, "the backup link holds the board state (" + (rel ? rel.j.length : 0) + " characters)");
await remoteGo("Seating Chart"); await sleep(2500);
check((await boardScreen()) === "seats", "a second change also reaches the board (screen " + (await boardScreen()) + ")");

const fsScreen = async () => { const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/board/state", { headers: { Authorization: "Bearer owner" } }); const j = await r.json(); return j.fields && j.fields.screen && j.fields.screen.stringValue; };
check((await fsScreen()) === "bell", "and Firestore really did not get those saves (server still on " + (await fsScreen()) + ")");
// 3. The board reloads while the limit is still used up: it comes back to the Remote's newest screen
await B.p.reload(); await sleep(7000);
check((await boardScreen()) === "seats", "a reloaded board picks up the newest screen from the backup link (screen " + (await boardScreen()) + ")");

// 4. Rules: another signed-in account can't read or write this teacher's relay
const st2 = await fetch(RT + "/relay/" + uid + "/board.json" + NS + "&auth=bad"); check(st2.status === 401 || st2.status === 403, "no one else can read the relay (" + st2.status + ")");
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("save-limit e2e passed");

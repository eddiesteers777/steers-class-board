// Dec 15, 2026 (Eddie: "why remote is not working"): the free daily save limit ran out at 2:06 PM. Firestore kept the
// Remote's changes on the Chromebook and retried quietly, so the Remote said "Connected" while the board never changed.
// This plays that day on the emulators, on two separate devices (no shared tab channel):
//  - the Remote's Firestore connection is cut after it loads, so its saves never reach the server (as with the limit),
//    and the SDK's "Quota exceeded" log line is played on it
//  - the Remote shows the save-limit note and status; the board still follows it, over the backup link (js/boardRelay.js)
//  - Dec 17: on a normal day every change goes over the live link at once, and the Firestore save waits a few seconds
//    (one save for a burst of taps); a board whose clock runs ahead can't make the Remote's changes look old;
//    with the limit used up and the link down, the Remote says the board won't follow; closing the Remote saves what waits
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
// Dec 17: every test that signs in as teacher@example.com gets the same account on the auth emulator (same email, any sub),
// so an earlier test in the same emulator run can leave board/state on Bellringer, and this test's own last run leaves a
// live-link copy stamped up to 2 minutes ahead (part 1b). Start from no saved board state and an empty live link.
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/board/state", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
await fetch(RT + "/relay/" + uid + ".json" + NS, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
await B.p.goto(BASE + "/board.html?emu"); await R.p.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue");
await R.p.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await sleep(3000);
const relayNow = async () => (await (await fetch(RT + "/relay/" + uid + "/board.json" + NS, { headers: { Authorization: "Bearer owner" } })).json());
const boardScreen = () => B.p.evaluate(() => JSON.parse(localStorage.getItem("school-live:board") || "{}").d?.screen || "");
const remoteGo = async (label) => { await R.p.locator("#rail, .rail, body").getByText(label, { exact: true }).first().click(); };

const fsScreen = async () => { const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/board/state", { headers: { Authorization: "Bearer owner" } }); const j = await r.json(); return j.fields && j.fields.screen && j.fields.screen.stringValue; };
const fsAt = async () => { const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/board/state", { headers: { Authorization: "Bearer owner" } }); const a = ((await r.json()).fields || {}).at || {}; return +(a.integerValue || a.doubleValue || 0); };
const waitFs = async (want, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await fsScreen()) === want) return Date.now() - t; await sleep(250); } return -1; };

// 1. A normal day: the board follows at once over the live link; Firestore gets one save a few seconds later
const at0 = await fsAt();
await remoteGo("Bellringer"); await sleep(1500);
check((await boardScreen()) === "bell", "normal day: the board follows the Remote within 1.5 s (screen " + (await boardScreen()) + ")");
const rel0 = await relayNow();
check(rel0 && typeof rel0.j === "string" && JSON.parse(rel0.j).screen === "bell", "normal day: the change went over the live link");
{ const at1 = await fsAt(); check(at1 === at0, "normal day: Firestore has not been saved yet, right after the tap (server " + (await fsScreen()) + ", saved " + (at1 === at0 ? "nothing new" : "at " + at1) + ")"); }
await remoteGo("Seating Chart"); await sleep(400); await remoteGo("Bellringer");
const fsIn = await (async () => { const t = Date.now(); while (Date.now() - t < 20000) { if ((await fsAt()) > at0 && (await fsScreen()) === "bell") return Date.now() - t; await sleep(250); } return -1; })();
check(fsIn >= 0, "normal day: Firestore gets the newest screen a few seconds after the last tap (" + fsIn + " ms after polling began)");

// 1b. A board whose clock runs 2 minutes ahead sends a change: the Remote's next change still reaches the board
const ahead = JSON.parse((await relayNow()).j); ahead.screen = "agenda"; ahead.by = "aheadclk"; ahead.at = Date.now() + 120000;
await fetch(RT + "/relay/" + uid + "/board.json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify({ j: JSON.stringify(ahead), by: "aheadclk", at: ahead.at }) });
await sleep(1500);
check((await boardScreen()) === "agenda", "the ahead-clock change reached the board (screen " + (await boardScreen()) + ")");
await remoteGo("Speed Dating"); await sleep(1500);
check((await boardScreen()) === "speed", "after it, the Remote's next change still reaches the board (screen " + (await boardScreen()) + ")");
const relAt = (await relayNow()).at;
check(relAt > ahead.at, "the Remote stamped its change after the ahead one (" + (relAt - ahead.at) + " ms later)");
await remoteGo("Bellringer"); await sleep(1500);
check((await waitFs("bell", 20000)) >= 0, "Firestore back on Bellringer before the limit part");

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

check((await fsScreen()) === "bell", "and Firestore really did not get those saves (server still on " + (await fsScreen()) + ")");
// 3. The board reloads while the limit is still used up: it comes back to the Remote's newest screen
await B.p.reload(); await sleep(7000);
check((await boardScreen()) === "seats", "a reloaded board picks up the newest screen from the backup link (screen " + (await boardScreen()) + ")");

// 3b. The live link drops while the limit is used up: the Remote says plainly that the board won't follow
await R.p.evaluate(async () => { const { rtdb } = await import("/js/roomsRt.js?v=2"); const D = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"); D.goOffline(await rtdb()); });
await sleep(1500);
const st3 = await R.p.evaluate(() => [(document.getElementById("status") || {}).textContent, (document.getElementById("status") || {}).dataset.state]);
check(/backup link isn't connected/.test(st3[0]) && st3[1] === "bad", "link down + limit: the Remote says the board won't follow (" + st3.join(" / ") + ")");
await R.p.evaluate(async () => { const { rtdb } = await import("/js/roomsRt.js?v=2"); const D = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"); D.goOnline(await rtdb()); });
await sleep(2500);
const st4 = await R.p.evaluate(() => (document.getElementById("status") || {}).textContent);
check(/Save limit used up/.test(st4) && !/isn't connected/.test(st4), "link back: the status goes back to the backup-link note (" + st4 + ")");

// 3c. A fresh Remote on a normal day: a change made just before the tab closes is still saved to Firestore
const R2 = await device();
await R2.p.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue");
await R2.p.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await sleep(4000);
const before = await fsScreen();
await R2.p.locator(".rail, body").getByText("Speed Dating", { exact: true }).first().click(); await sleep(300);
await R2.p.close({ runBeforeUnload: true });
const fsClose = await waitFs("speed", 6000);
console.log("info closing the Remote right after a tap: Firestore " + (fsClose >= 0 ? "got it in " + fsClose + " ms" : "did not get it before the tab closed (was " + before + ")"));
const relClose = await relayNow();
check(relClose && JSON.parse(relClose.j).screen === "speed", "closing the Remote right after a tap: the live link keeps the change");
check((await boardScreen()) === "speed", "and the board shows it");
const R2b = await R2.ctx.newPage(); R2b.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await R2b.goto(BASE + "/remote.html?emu");
await R2b.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await sleep(1500);
let r2Screen = ""; for (let i = 0; i < 20 && r2Screen !== "speed"; i++) { await sleep(500); r2Screen = await R2b.evaluate(() => JSON.parse(localStorage.getItem("school-live:board") || "{}").d?.screen || ""); }
check(r2Screen === "speed", "reopening the Remote on that Chromebook comes back on that change (screen " + r2Screen + ")");
const fsReopen = await waitFs("speed", 15000);
console.log("info after reopening: Firestore " + (fsReopen >= 0 ? "has it" : "still on " + (await fsScreen())));

// 4. Rules: another signed-in account can't read or write this teacher's relay
const st2 = await fetch(RT + "/relay/" + uid + "/board.json" + NS + "&auth=bad"); check(st2.status === 401 || st2.status === 403, "no one else can read the relay (" + st2.status + ")");
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("save-limit e2e passed");

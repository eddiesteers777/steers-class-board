// Dec 17, 2026 (Gemini audit, Eddie's item 4): the Remote's drawers and top bar.
//  - Class tally and Live notes: opening one closes the other (js/drawers.js)
//  - the top bar shows one light while connected: the board badge; the connection dot is hidden but still read out
//  - 900 px (half-screen Chromebook) and 1366 px: Show on another screen is reachable (Menu under 1000, Setup tab from 1000)
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/board/drawers-e2e.mjs [shots dir]"
//      with the repo served on :5000 and FIREBASE_SDK pointing at node_modules/firebase/ (as tools/offline/savelimit-e2e.mjs).
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const fails = []; const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function device(name) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("PAGEERROR " + name, e.message));
    const counter = { n: 0 };
    p.on("request", (q) => { if (q.method() === "POST" && /Write\/channel/.test(q.url())) counter.n++; });
    await p.goto(BASE + "/__t.html?emu&pack=calera");
    const uid = await p.evaluate(async () => {
        const { auth, db } = await import("/js/firebase.js");
        const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
        const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachdraw", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
        await F.setDoc(F.doc(db, "teacher/" + c.user.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() });
        return c.user.uid;
    });
    return { ctx, p, uid, counter };
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const SHOTS = process.argv[2] || "";
const R = await device("remote");
await R.p.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue");
await R.p.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await R.p.waitForSelector("#liveStatusBtn", { timeout: 15000 }); await sleep(2500);
const vis = (sel) => R.p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return !e.hidden && cs.display !== "none" && cs.opacity !== "0" && r.width > 2 && r.height > 2; }, sel);
check(await vis("#liveStatusBtn"), "the board badge shows in the top bar");
check(!(await vis("#status")), "connected: the connection dot is hidden beside it");
check((await R.p.evaluate(() => document.getElementById("status").textContent)) === "Connected", "and still says Connected for screen readers");
if (SHOTS) await R.p.locator("header.cbar").screenshot({ path: SHOTS + "/bar-1366.png" });
// drawers
const tabTo = async (k) => { const t = R.p.locator('.rtab[data-k="' + k + '"]'); if (await t.count()) await t.first().click(); await sleep(300); };
await tabTo("class");
await R.p.locator("#notesOpen").click(); await sleep(800);
check(await vis("#notesPanel"), "Live notes opens");
await R.p.locator("#tallyOpen").click(); await sleep(800);
check(await vis("#tally"), "Class tally opens");
check(!(await vis("#notesPanel")), "and Live notes closed");
check((await R.p.getAttribute("#notesOpen", "aria-expanded")) === "false", "Live notes' button says closed");
await tabTo("class");
await R.p.locator("#notesOpen").click(); await sleep(800);
check(await vis("#notesPanel"), "Live notes opens again");
check(!(await vis("#tally")), "and Class tally closed");
check((await R.p.getAttribute("#tallyOpen", "aria-expanded")) === "false", "Class tally's button says closed");
// link.html at both widths
const linkReach = async () => R.p.evaluate(() => {
    const ok = (e) => !!e && getComputedStyle(e).display !== "none" && !e.closest("[hidden]");
    const menu = [...document.querySelectorAll("header.cbar details.menu.acct a[href^='link.html']")].some((a) => ok(a.closest("details")));
    const rail = [...document.querySelectorAll(".rail > a[href^='link.html']")].some((a) => getComputedStyle(a).display !== "none");
    const setupTab = !!document.querySelector('.rtab[data-k="setup"]');
    return { menu, rail, setupTab };
});
await tabTo("setup"); const w1366 = await linkReach();
check(w1366.rail || w1366.menu, "1366 px: Show on another screen is reachable (" + JSON.stringify(w1366) + ")");
await R.p.setViewportSize({ width: 900, height: 700 }); await sleep(1200);
await tabTo("setup");
const w900 = await linkReach();
check(w900.menu || w900.rail, "900 px: Show on another screen is reachable (" + JSON.stringify(w900) + ")");
if (SHOTS) await R.p.locator("header.cbar").screenshot({ path: SHOTS + "/bar-900.png" });
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("drawers e2e passed");

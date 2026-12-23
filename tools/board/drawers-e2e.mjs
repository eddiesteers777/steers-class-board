// Dec 17, 2026 (Gemini audits): the Remote's drawers, top bar and touch fixes.
//  - Class tally and Live notes: opening one closes the other (js/drawers.js)
//  - the top bar shows one light while connected: the board badge; the connection dot is hidden but still read out
//  - 900 px (half-screen Chromebook) and 1366 px: Show on another screen is reachable (Menu under 1000, Setup tab from 1000)
//  - later Dec 17: every left-panel item is in its tab; Class tally taps go in one save and the Tracker link carries the
//    period; the recorder loads only when Record a lesson opens; the update note has a Refresh now button that works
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
// two first names in 1st period for the tally (test names, not students)
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + R.uid + "/rosters/all", { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { periods: { mapValue: { fields: { "1st": { arrayValue: { values: [{ stringValue: "Ava" }, { stringValue: "Ben" }] } } } } } } }) });
let trackSaves = 0;
R.p.on("request", (q) => { if (q.method() === "POST" && /Write\/channel/.test(q.url()) && /track%2F|track\//.test(q.postData() || "")) trackSaves++; });
await R.ctx.route(/\/__vl\.html/, (r) => r.fulfill({ body: '<script type="module">import("./js/boardApp.js?v=1000")</script>', contentType: "text/html" }));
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
// every item of the left panel sits in the tab meant for it (js/railTabs.js tabOf); anything in Setup is listed
const railMap = await R.p.evaluate(() => [...document.querySelectorAll(".cbody > .rail > *")].filter((e) => !e.classList.contains("railtabs") && !e.classList.contains("railtoggle") && !e.classList.contains("railgrip"))
    .map((e) => (e.dataset.rtab || "?") + " " + e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.getAttribute("href") ? "[" + e.getAttribute("href") + "]" : "") + (e.id || e.getAttribute("href") ? "" : "." + e.className.split(" ").join("."))));
const inSetup = railMap.filter((x) => x.startsWith("setup ")).map((x) => x.slice(6)).sort();
check(JSON.stringify(inSetup) === JSON.stringify(["a[link.html]", "details#lookMenu", "details#planMenu", "details#recMenu", "details#soundMenu", "label#seatFirst"]), "Setup holds only the setup items: " + inSetup.join(", "));
check(!railMap.some((x) => x.startsWith("? ")), "every left-panel item has a tab" + (railMap.some((x) => x.startsWith("? ")) ? ": " + railMap.filter((x) => x.startsWith("? ")).join(", ") : ""));
// the recorder loads only when Record a lesson opens
const recLoaded = () => R.p.evaluate(() => performance.getEntriesByType("resource").some((e) => /\/js\/recorder\.js/.test(e.name)));
check(!(await recLoaded()), "the recorder is not loaded when the Remote opens");
await tabTo("setup"); await R.p.locator("#recMenu > summary").click(); await sleep(1500);
check(await recLoaded(), "opening Record a lesson loads it");
check(await R.p.evaluate(() => typeof document.getElementById("recGo").onclick === "function" || document.getElementById("recGo").disabled), "and its Record button is wired");
// Class tally: five quick taps are one save, all five marks are kept, and the Tracker link carries the period
await tabTo("class"); await R.p.locator("#tallyOpen").click(); await sleep(1500);
const marks = R.p.locator("#tallyList .tmark");
check((await marks.count()) >= 6, "the tally lists the two names (" + (await marks.count()) + " mark buttons)");
trackSaves = 0;
for (let i = 0; i < 5; i++) { await marks.nth(i % 3).click(); await sleep(120); }
const shownN = await R.p.evaluate(() => [...document.querySelectorAll("#tallyList .tmark b")].slice(0, 3).reduce((a, b) => a + +b.textContent, 0));
check(shownN === 5, "each tap shows at once (" + shownN + " marks on screen)");
await sleep(2500);
check(trackSaves === 1, "five quick taps went in one save (" + trackSaves + ")");
const day = await R.p.evaluate(() => { const d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); });
const tr = await (await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + R.uid + "/track/" + day, { headers: { Authorization: "Bearer owner" } })).json();
const evN = tr.fields && tr.fields.ev ? Object.keys(tr.fields.ev.mapValue.fields || {}).length : 0;
check(evN === 5, "all five marks are saved (" + evN + ")");
check(/tracker\.html\?per=1st$/.test(await R.p.getAttribute("#tallyFull", "href")), "Open the full Class Tracker carries the period before it is clicked (" + (await R.p.getAttribute("#tallyFull", "href")) + ")");
await R.p.locator("#tallyClose").click(); await sleep(300);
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
// the update note: when the automatic reload didn't take, a Refresh now button opens the page fresh
await R.p.evaluate(async () => { sessionStorage.setItem("anchorboard-update-to", JSON.stringify({ v: 999, at: Date.now() })); const m = await import("/js/versionLock.js?v=2"); m.lockVersion({ store: null, mine: 1, reload: true, page: "/__vl.html" }); });
await sleep(2000);
const pill = await R.p.evaluate(() => { const n = [...document.querySelectorAll(".verlock")].pop(); return n ? { pe: n.style.pointerEvents, btn: !!n.querySelector("button"), text: n.textContent } : null; });
check(pill && pill.pe === "auto" && pill.btn && !/Ctrl/.test(pill.text), "the update note can be tapped and has Refresh now (" + JSON.stringify(pill) + ")");
if (SHOTS) await R.p.screenshot({ path: SHOTS + "/update-note.png", clip: { x: 0, y: 0, width: 900, height: 90 } });
await Promise.all([R.p.waitForNavigation({ timeout: 15000 }).catch(() => null), R.p.locator(".verlock button").last().click()]);
check(/[?&]fresh=\d+/.test(R.p.url()), "Refresh now opens the page at a fresh address (" + R.p.url().replace(BASE, "") + ")");
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("drawers e2e passed");

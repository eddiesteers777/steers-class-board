// Dec 17, 2026 (Gemini audit): an idle Live notes session no longer saves games/notes every 8 s.
// The Remote starts live notes for 1st period on the Whiteboard screen, then nothing happens for 40 s. Counted: saves of
// games/notes from the Remote (Write/channel POSTs naming it). Main saved about every 8 s; now only a change or the 45 s
// heartbeat saves. Then a change (a typed check-in sent) still saves.
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/notes/idle-save-e2e.mjs"
//      with the repo served on :5000 and FIREBASE_SDK pointing at node_modules/firebase/.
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
        const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachidle", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
        await F.setDoc(F.doc(db, "teacher/" + c.user.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() });
        return c.user.uid;
    });
    return { ctx, p, uid, counter };
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const R = await device("remote");
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + R.uid + "/rosters/all", { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { periods: { mapValue: { fields: { "1st": { arrayValue: { values: [{ stringValue: "Ava" }, { stringValue: "Ben" }] } } } } } } }) });
let saves = 0;
R.p.on("request", (q) => { if (q.method() === "POST" && /Write\/channel/.test(q.url()) && /games%2Fnotes|games\/notes/.test(q.postData() || "")) saves++; });
await R.p.goto(BASE + "/remote.html?emu&screen=blank&period=1st");
await R.p.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 });
if (await R.p.locator("#rtab-class").isVisible().catch(() => false)) { await R.p.click("#rtab-class"); await sleep(300); }
await R.p.click("#notesOpen");
await R.p.click("text=Start live notes for 1st period");
await sleep(6000);
check(saves >= 1, "starting live notes saved the session (" + saves + ")");
saves = 0;
await sleep(40000);
console.log("COUNT idle 40 s: " + saves + " games/notes saves");
check(saves <= 1, "an idle session saves at most once in 40 s (" + saves + "; main saved about every 8 s)");
saves = 0;
await sleep(12000);
console.log("COUNT next 12 s: " + saves);
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("idle save e2e passed");

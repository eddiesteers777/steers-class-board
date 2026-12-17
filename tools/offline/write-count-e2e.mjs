// Dec 17, 2026 (Gemini audit, Eddie's items 1 and 2): how many Firestore saves a busy minute on the Remote costs.
// A Remote and a board on two devices. The Remote taps 8 screens in about 4 s, waits, then draws 6 strokes on the
// whiteboard in about 3 s, waits. Counted: Firestore save requests from each device (Write/channel POSTs), and whether
// the board still followed every tap and got the drawing. Run on main and on a branch to compare; prints the counts.
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/offline/write-count-e2e.mjs"
//      with the repo served on :5000 and FIREBASE_SDK pointing at node_modules/firebase/ (as tools/offline/savelimit-e2e.mjs).
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const RT = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb";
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
        const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachcount", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
        await F.setDoc(F.doc(db, "teacher/" + c.user.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() });
        return c.user.uid;
    });
    return { ctx, p, uid, counter };
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const R = await device("remote"), B = await device("board");
await fetch(RT + "/hosts/" + R.uid + ".json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "true" });
await B.p.goto(BASE + "/board.html?emu"); await R.p.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue");
await R.p.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await sleep(9000);   // first check-ins, clock and settling done
const boardScreen = () => B.p.evaluate(() => JSON.parse(localStorage.getItem("school-live:board") || "{}").d?.screen || "");
const go = (label) => R.p.locator(".rail").getByText(label, { exact: true }).first().click();

// taps
R.counter.n = 0; B.counter.n = 0;
const seq = ["Bellringer", "Speed Dating", "Seating Chart", "Bellringer", "Speed Dating", "Seating Chart", "Bellringer", "Speed Dating"];
let followed = 0;
for (const s of seq) { await go(s); await sleep(500); }
await sleep(1200); const want = { "Bellringer": "bell", "Speed Dating": "speed", "Seating Chart": "seats" }[seq[seq.length - 1]];
followed = (await boardScreen()) === want;
await sleep(16000);
const tapR = R.counter.n, tapB = B.counter.n;
console.log("COUNT taps: remote " + tapR + " save requests, board " + tapB);
check(followed, "the board followed the last tap within 1.7 s");

// strokes on the whiteboard (Bellringer has one beside the problem)
await go("Bellringer"); await sleep(9000);
R.counter.n = 0; B.counter.n = 0;
const box = await R.p.locator("#cv canvas:not(.mathlayer)").first().boundingBox();
check(!!box, "the Remote shows a whiteboard");
if (box) for (let i = 0; i < 6; i++) {
    const x = box.x + box.width * (0.2 + i * 0.1), y = box.y + box.height * 0.4;
    await R.p.mouse.move(x, y); await R.p.mouse.down(); await R.p.mouse.move(x + 30, y + 40, { steps: 6 }); await R.p.mouse.up(); await sleep(450);
}
await sleep(2500);
const inkOnBoard = await B.p.evaluate(async () => {
    const c = document.querySelector("#cv canvas:not(.mathlayer)"); if (!c) return -1;
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n;
});
await sleep(14000);
const inkR = R.counter.n, inkB = B.counter.n;
console.log("COUNT strokes: remote " + inkR + " save requests, board " + inkB);
check(inkOnBoard > 0, "the board shows the drawing within 2.5 s of the last stroke (" + inkOnBoard + " inked pixels)");
console.log("COUNT total: " + (tapR + tapB + inkR + inkB));
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("write count e2e passed");

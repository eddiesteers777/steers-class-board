// Dec 17, 2026 (Eddie: "Is it possible for it to show up instant as if I am standing at the board, rather than the pen
// stroke showing up after I stop that stroke?"): live ink. A Remote, a board, and a second board whose live link is
// blocked (as a board on an older version, or with the link down). The Remote presses the pen on the Bellringer
// whiteboard and moves without lifting. Checked:
//  1. the board shows ink before the pen lifts (prints how long it took), and more as the pen keeps moving
//  2. the blocked board shows nothing until the pen lifts, then the stroke (as before live ink)
//  3. once saved, the board draws the stroke once: the same pixels as the blocked board, which only has the saved copy
//  4. Undo right after a quick stroke (before its save) leaves the board matching the saved drawing
//  5. database.rules.json: the teacher can send a live stroke or a "drop" message; a message missing the stroke, with an
//     extra field, or over 60,000 characters is refused; no one else can write it
//  6. no page errors
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/board/liveink-e2e.mjs"
//      with the repo served on :5000, FIREBASE_SDK pointing at node_modules/firebase/ and PLAYWRIGHT at playwright.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const RT = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb";
const fails = [], errs = []; const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function device(name, noLink) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    if (noLink) {   // no Realtime Database at all: no websocket, no long polling
        await ctx.routeWebSocket(/127\.0\.0\.1:9000/, (ws) => ws.close());
        await ctx.route(/127\.0\.0\.1:9000/, (r) => r.abort());
    }
    const p = await ctx.newPage(); p.on("pageerror", (e) => { errs.push(name + ": " + e.message); console.log("PAGEERROR " + name, e.message); });
    await p.goto(BASE + "/__t.html?emu&pack=calera");
    const uid = await p.evaluate(async () => {
        const { auth, db } = await import("/js/firebase.js");
        const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
        const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachlive", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
        await F.setDoc(F.doc(db, "teacher/" + c.user.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() });
        return c.user.uid;
    });
    return { ctx, p, uid };
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const R = await device("remote"), B = await device("board"), O = await device("board, link blocked", true);
await fetch(RT + "/hosts/" + R.uid + ".json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "true" });
await B.p.goto(BASE + "/board.html?emu"); await O.p.goto(BASE + "/board.html?emu"); await R.p.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue");
await R.p.waitForFunction(() => (document.getElementById("status") || {}).textContent === "Connected", null, { timeout: 30000 });
await sleep(9000);
await R.p.locator(".rail").getByText("Bellringer", { exact: true }).first().click();
const CV = "#cv canvas:not(.mathlayer)";
await B.p.waitForSelector(CV, { timeout: 20000 }).catch(() => {});
await O.p.waitForSelector(CV, { timeout: 30000 }).catch(() => {});   // follows over Firestore only (a few seconds)
await sleep(6000);
const ink = (P) => (P.p || P).evaluate((sel) => {
    const c = document.querySelector(sel); if (!c || !c.width) return { n: -1, a: 0 };
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0, a = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { n++; a += d[i]; } return { n, a };
}, CV);
const inkDoc = async () => {
    const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + R.uid + "/ink?pageSize=50", { headers: { Authorization: "Bearer owner" } });
    const j = await r.json(); return (j.documents || []).map((d) => ({ name: d.name.split("/").pop(), n: ((((d.fields || {}).strokes || {}).arrayValue || {}).values || []).length }));
};
const b0 = await ink(B), o0 = await ink(O);
check(b0.n === 0 && o0.n === 0, "both boards show the Bellringer whiteboard, empty (" + b0.n + ", " + o0.n + ")");

// 1. the pen goes down and moves; it does not lift
const box = await R.p.locator(CV).first().boundingBox();
check(!!box, "the Remote shows the whiteboard");
const x0 = box.x + box.width * 0.2, y0 = box.y + box.height * 0.4;
// Timing on the screens' own clocks (same computer): when the Remote's pen went down, and the first frame the board had ink.
await R.p.evaluate(() => { window.__down = 0; addEventListener("pointerdown", () => { if (!window.__down) window.__down = Date.now(); }, true); });
await B.p.evaluate((sel) => { window.__ink = 0; const c = document.querySelector(sel), g = c.getContext("2d");
    const look = () => { if (window.__ink) return; const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) { window.__ink = Date.now(); return; } requestAnimationFrame(look); }; requestAnimationFrame(look); }, CV);
await R.p.mouse.move(x0, y0); await R.p.mouse.down();
await R.p.mouse.move(x0 + 120, y0 + 60, { steps: 12 });
for (let i = 0; i < 120 && !(await B.p.evaluate(() => window.__ink)); i++) await sleep(25);
const tDown = await R.p.evaluate(() => window.__down), tInk = await B.p.evaluate(() => window.__ink), first = tDown && tInk ? tInk - tDown : -1;
console.log("TIME the board showed ink " + first + " ms after the Remote's pen went down (local emulator; school Wi-Fi adds its own delay)");
check(first >= 0 && first < 1000, "1. the board shows the stroke while the pen is still down (" + first + " ms)");
await sleep(300); const b1 = await ink(B);
await R.p.mouse.move(x0 + 260, y0 + 10, { steps: 12 }); await sleep(400);
const b2 = await ink(B), o2 = await ink(O);
check(b2.n > b1.n, "1. the board's stroke grows as the pen keeps moving (" + b1.n + " → " + b2.n + " inked pixels)");
check(o2.n === 0, "2. the board without the link shows nothing before the pen lifts (" + o2.n + ")");

// 2-3. the pen lifts: the blocked board gets the saved copy; the live board swaps to it and draws the stroke once
await R.p.mouse.up(); await sleep(150); const rUp = await ink(R.p);
let oAt = -1; const tUp = Date.now(); for (let i = 0; i < 200; i++) { if ((await ink(O)).n > 0) { oAt = Date.now() - tUp; break; } await sleep(50); }
check(oAt >= 0, "2. the board without the link shows the stroke after the pen lifts (" + oAt + " ms, as before live ink)");
await sleep(2500);
const b3 = await ink(B), o3 = await ink(O), r3 = await ink(R.p);
check(b3.n > 0 && Math.abs(b3.a - o3.a) <= o3.a * 0.01, "3. once saved, the board draws the stroke once: same ink as the saved copy (" + b3.a + " vs " + o3.a + ")");
check(r3.a > 0 && r3.a === rUp.a, "3. the Remote's own stroke is unchanged by its saved copy (" + rUp.a + " → " + r3.a + ")");

// 4. a stroke, a quick second stroke (its save waits), then Undo at once
const s = async (dx) => { await R.p.mouse.move(x0 + dx, y0 + 120); await R.p.mouse.down(); await R.p.mouse.move(x0 + dx + 80, y0 + 200, { steps: 8 }); await R.p.mouse.up(); };
await s(0); await sleep(250); await s(150); await sleep(150);
await R.p.locator('#cv .rb[aria-label="Undo"]').first().click();
await sleep(3500);
const b4 = await ink(B), o4 = await ink(O), docs = await inkDoc(), saved = docs.find((d) => d.n > 0);
check(!!saved && saved.n === 2, "4. after Undo the saved drawing has 2 strokes (" + JSON.stringify(docs) + ")");
check(Math.abs(b4.a - o4.a) <= o4.a * 0.01 && b4.a > b3.a, "4. after Undo the board matches the saved drawing, the undone stroke gone (" + b4.a + " vs " + o4.a + ")");

// 5. the rules for relay/{uid}/ink
const rules = await R.p.evaluate(async (uid) => {
    const { rtdb } = await import("/js/roomsRt.js?v=2"); const d = await rtdb(); const D = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js");
    const r = D.ref(d, "relay/" + uid + "/ink"), t = (v) => D.set(r, v).then(() => "ok", () => "refused");
    return {
        stroke: await t({ k: "test_key", by: "rulescheck", at: 1, id: "s1", j: JSON.stringify({ c: "ink", w: 1, e: 0, p: [1, 2, 3, 4] }), d: 1 }),
        drop: await t({ k: "test_key", by: "rulescheck", at: 1, x: 1 }),
        noStroke: await t({ k: "test_key", by: "rulescheck", at: 1, id: "s1" }),
        extra: await t({ k: "test_key", by: "rulescheck", at: 1, id: "s1", j: "{}", zz: 1 }),
        tooBig: await t({ k: "test_key", by: "rulescheck", at: 1, id: "s1", j: "x".repeat(60001) }),
    };
}, R.uid);
check(rules.stroke === "ok" && rules.drop === "ok", "5. the teacher can send a live stroke and a drop message (" + rules.stroke + ", " + rules.drop + ")");
check(rules.noStroke === "refused" && rules.extra === "refused" && rules.tooBig === "refused", "5. a message missing the stroke, with an extra field, or too long is refused (" + JSON.stringify(rules) + ")");
const st = await fetch(RT + "/relay/" + R.uid + "/ink.json" + NS + "&auth=bad", { method: "PUT", body: JSON.stringify({ k: "x", by: "y", at: 1, x: 1 }) });
check(st.status === 401 || st.status === 403, "5. no one else can write this teacher's live ink (" + st.status + ")");
check(!errs.length, "6. no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("live ink e2e passed");

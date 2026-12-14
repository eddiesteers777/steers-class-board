// Dec 14 (Eddie: "the assignment page, or really any page, is slow to respond to clicks and I have to refresh").
// Pages redraw only once the server confirms a save. This plays a connection that dies with no error (a Chromebook lid,
// a wifi blip): a proxy in front of the Firestore emulator goes silent on the open connection. Without js/boardStore.js
// waking it, the save took 45 s to confirm on the emulator; with it, it must be under 8 s, and the next save is quick.
// Also: coming back to the tab after a minute away, a dead connection is woken.
// Run: firebase emulators:exec --config tools/offline/stall.firebase.json --only firestore,auth --project steers-class-board "node tools/offline/stall-e2e.mjs"
//      (a local server on :5000; the emulator listens on 8081 and this test's proxy on 8080, where the pages look for it)
import net from "node:net"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/playwright");
const FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const fails = []; const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };

// the proxy: 8080 -> 8081; drop() makes every open connection go silent (bytes vanish), new connections work
const socks = new Set();
const proxy = net.createServer((c) => {
    const s = net.connect(8081, "127.0.0.1"); c.dead = false; socks.add(c);
    c.on("data", (d) => { if (!c.dead) s.write(d); }); s.on("data", (d) => { if (!c.dead) c.write(d); });
    const end = () => { socks.delete(c); c.destroy(); s.destroy(); }; c.on("error", end); s.on("error", end); c.on("close", end); s.on("close", end);
}).listen(8080);
const drop = () => socks.forEach((c) => { c.dead = true; });

const EMU = "http://127.0.0.1:8081/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const email = "stall" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const c = await browser.newContext({ viewport: { width: 1366, height: 900 } });
await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const p = await c.newPage();
await p.goto("http://127.0.0.1:5000/__t.html?emu");
await p.evaluate(async (email) => {
    const { auth } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
    await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "stall" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
}, email);
// the real Assignments page, with all its listeners
await p.goto("http://127.0.0.1:5000/assign.html?emu&pack=calera");
await p.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await p.waitForTimeout(1500);
await p.evaluate(async () => {
    const src = [...performance.getEntriesByType("resource")].map((e) => e.name).find((n) => /\/js\/boardStore\.js\?v=/.test(n));
    const store = await import(src); window.__st = store; await store.ready();
    // the pages' way: a watch that skips the snapshot with a pending write, so the screen changes when the server confirms
    let want = 0, done = null;
    store.watch("asg/probe", (s) => { if (s.pending || !s.data || s.data.n !== want) return; if (done) { done(); done = null; } });
    window.probe = async () => { want++; const t0 = performance.now(); const seen = new Promise((ok) => (done = ok));
        store.save("asg/probe", { n: want, at: Date.now() });
        return Promise.race([seen.then(() => Math.round(performance.now() - t0)), new Promise((ok) => setTimeout(() => ok(99999), 60000))]); };
});
const t1 = await p.evaluate(() => window.probe()); check(t1 < 3000, "a save with a good connection shows in " + t1 + " ms");
drop(); const t2 = await p.evaluate(() => window.probe()); check(t2 < 8000, "after the connection silently died, the save shows in " + t2 + " ms (was 45 s)");
const t3 = await p.evaluate(() => window.probe()); check(t3 < 3000, "the next save is quick again (" + t3 + " ms)");
// back to the tab after a minute away, with a dead connection: woken without any save from this page
const uid = await p.evaluate(() => window.__st.rooms.uid());
await p.evaluate(() => { window.__fresh = 0; window.__st.watch("asg/other", (s) => { if (!s.pending && s.data && s.data.x === 2 && !window.__fresh) window.__fresh = performance.now(); }); });
await p.waitForTimeout(1000); drop();
await p.evaluate(() => {   // the tab is hidden for 61 s (the clock is moved on, not waited)
    const real = Date.now.bind(Date); let off = 0; Date.now = () => real() + off;
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange"));
    off = 61000;
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" }); document.dispatchEvent(new Event("visibilitychange"));
    window.__back = performance.now();
});
await fetch(EMU + "/teacher/" + uid + "/asg/other", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { x: { integerValue: "2" } } }) });
let back = 0; for (let i = 0; i < 30 && !back; i++) { await p.waitForTimeout(500); back = await p.evaluate(() => window.__fresh ? Math.round(window.__fresh - window.__back) : 0); }
check(back > 0 && back < 10000, "back after a minute away: a change made elsewhere shows in " + (back || "never (15 s)") + " ms");
await browser.close(); proxy.close();
if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("stall e2e passed");

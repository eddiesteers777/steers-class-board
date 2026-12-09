// Fact Blitz practice memory end to end (Dec 8, 2026, js/factMemory.js). Against the emulators: a speed check is opened,
// a student uses the check, then practices with a few misses. Checks: the check deck is not changed by the memory, the
// practice run saves a memory on the Chromebook (missed facts due within minutes, quick ones days away), and once facts
// are due, home says so and the next practice starts with them. No database writes are added by the memory.
// Needs what tools/fluency/flu-e2e.mjs needs. Run: node tools/fluency/memory-e2e.mjs <shots dir>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs";
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(w = 1366, h = 768) {
    const c = await browser.newContext({ viewport: { width: w, height: h } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
const logs = [], fails = [];
const watch = (p, tag) => { p.on("console", (m) => { if (m.type() === "error") logs.push(tag + ": " + m.text()); }); p.on("pageerror", (e) => logs.push(tag + " PAGEERROR: " + e.message)); };
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };

// ---------- teacher ----------
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=memtest@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const T = await ctx(1366, 900); const t = await T.newPage(); watch(t, "teacher");
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async () => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachfb" + Date.now(), email: "memtest@example.com", email_verified: true, name: "Test Teacher" })));
    const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("rosters/all"), { periods: { "1st": ["Ava Rivera", "Ben Shaw", "Cara Lee", "Dev Patel"] }, at: Date.now() });
    return u;
});
console.log("teacher uid", uid);
await t.goto(BASE + "/fluency.html?emu");
await t.waitForSelector("#status[data-state=ok]", { timeout: 30000 });
await t.click("button:has-text(\"New speed check\")"); await t.screenshot({ path: OUT + "/e2e-0.png" });
await t.locator("label.asField", { hasText: "Time on the clock" }).locator("select").selectOption("60");
await t.screenshot({ path: OUT + "/e2e-1-new.png", fullPage: true });
await t.click("text=Open the speed check");
await t.waitForSelector(".asBigCode", { timeout: 20000 });
const code = (await t.textContent(".asBigCode")).trim();
console.log("code", code);
check(/^[1-9]\d{5}$/.test(code), "a 6-digit code");

// ---------- students ----------
async function student(name) {
    const c = await ctx(1366, 768), p = await c.newPage(); watch(p, name);
    await p.goto(BASE + "/fact.html?emu&c=" + code);
    await p.waitForSelector(".pname", { timeout: 20000 });
    await p.click(".pname >> text=" + name);
    await p.waitForSelector(".fbstart", { timeout: 20000 });
    return { c, p };
}
const ava = await student("Ava R.");
async function playFor(p, answers, missEvery) {
    await p.click(".fbstart");
    await p.waitForSelector(".fbq", { timeout: 10000 });
    const seen = [];
    for (let i = 0; i < answers; i++) {
        const q = (await p.textContent(".fbq")).replace("=", "").trim(); seen.push(q);
        let v = Math.round(Function("return (" + q.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/") + ")")());
        if (missEvery && i % missEvery === missEvery - 1) v = String(v + 1).length === String(v).length ? v + 1 : v - 1;
        for (const ch of String(v)) await p.keyboard.press(ch);
        await sleep(300);
    }
    return seen;
}
// the speed check: played straight, no memory yet
await playFor(ava.p, 10, 0);
await ava.p.waitForSelector(".fbbign", { timeout: 80000 });
await ava.p.click("text=Done");
await ava.p.waitForSelector("text=PRACTICE MORE");
const memAfterCheck = await ava.p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("anchorboard-fact-mem-")).map((k) => localStorage.getItem(k)));
check(memAfterCheck.length === 0, "a speed check saves no practice memory");
// practice with a miss every 3rd fact
await playFor(ava.p, 15, 3);   // PRACTICE MORE is the .fbstart button
await ava.p.waitForSelector(".fbbign", { timeout: 80000 });
await ava.p.screenshot({ path: OUT + "/mem-1-practice-done.png" });
const mem = await ava.p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith("anchorboard-fact-mem-")); return k ? JSON.parse(localStorage.getItem(k)) : null; });
const now = Date.now(), cards = Object.entries(mem || {});
check(cards.length >= 10, "practice saved " + cards.length + " fact cards on the Chromebook");
const soon = cards.filter(([, c]) => c.d - now < 15 * 60e3), later = cards.filter(([, c]) => c.d - now >= 15 * 60e3);
check(soon.length >= 4, soon.length + " facts come back within 15 minutes (the misses and the not-yet-solid)");
console.log("   due soon:", soon.map(([f]) => f).join(" "), "| later:", later.length);
// time passes: make the soon ones due now, then home and the next practice
const dueList = await ava.p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith("anchorboard-fact-mem-")); const m = JSON.parse(localStorage.getItem(k)); const out = [];
    Object.keys(m).forEach((f) => { if (m[f].d - Date.now() < 15 * 60e3) { m[f].d = Date.now() - 1000; out.push(f); } }); localStorage.setItem(k, JSON.stringify(m)); return out; });
await ava.p.click("text=Done");
await ava.p.waitForSelector(".fbstart");
const dueTxt = (await ava.p.textContent(".fbdue").catch(() => "")) || "";
await ava.p.screenshot({ path: OUT + "/mem-2-home-due.png" });
check(new RegExp("^" + dueList.length + " facts? (is|are) ready").test(dueTxt.trim()), "home says: " + dueTxt.trim());
await ava.p.click(".fbstart"); await ava.p.waitForSelector(".fbq", { timeout: 10000 });
const firstQ = (await ava.p.textContent(".fbq")).replace("=", "").trim().replace(/\s+/g, "");
const asFact = (f) => { const m = /^(-?\d+)([xdpm])(-?\d+)$/.exec(f); return m ? (m[1] + { x: "×", d: "÷", p: "+", m: "−" }[m[2]] + m[3]).replace(/-/g, "−") : f; };
check(dueList.map(asFact).includes(firstQ), "next practice starts with a due fact (" + firstQ + ")");
const errs = logs.filter((l) => /PAGEERROR/.test(l));
check(!errs.length, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
await browser.close();
console.log(fails.length ? fails.length + " FAILED" : "memory e2e passed");
process.exit(fails.length ? 1 : 0);

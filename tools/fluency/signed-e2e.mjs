// The graded Speed check with integers (Dec 21, 2026; Eddie, games audit): every answer waits for ENTER, so an empty wait
// never gives away a negative sign; the minus key works before or after the digits. Teacher and student pages against the emulators.
// Needs what tools/fluency/flu-e2e.mjs needs. Run: node tools/fluency/signed-e2e.mjs <shots dir>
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
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=signtest@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const T = await ctx(1366, 900); const t = await T.newPage(); watch(t, "teacher");
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async () => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachfb" + Date.now(), email: "signtest@example.com", email_verified: true, name: "Test Teacher" })));
    const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("rosters/all"), { periods: { "1st": ["Ava Rivera", "Ben Shaw", "Cara Lee", "Dev Patel"] }, at: Date.now() });
    return u;
});
console.log("teacher uid", uid);
await t.goto(BASE + "/fluency.html?emu");
await t.waitForSelector("#status[data-state=ok]", { timeout: 30000 });
await t.click("button:has-text(\"New speed check\")"); await t.screenshot({ path: OUT + "/e2e-0.png" });
await t.locator("label.asField", { hasText: "Facts" }).first().locator("select").selectOption("int");
await t.locator("label.asField", { hasText: "Full screen" }).locator("select").selectOption("off");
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

const p = ava.p, q = async () => (await p.textContent(".fbq")).replace("=", "").trim(), right = async () => +(await p.textContent(".fbright"));
const ansOf = (t) => Math.round(Function("return (" + t.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/") + ")")());
const press = async (s) => { for (const ch of String(s)) await p.keyboard.press(ch); };
check(/press ENTER/.test(await p.textContent("main")), "the start card says to press ENTER");
await p.click(".fbstart"); await sleep(300);
check(/press ENTER/.test(await p.textContent("main")), "the countdown says it too");
await p.waitForSelector(".fbq", { timeout: 10000 });
let neg = 0, pos = 0, wrong = 0, given = 0;
for (let i = 0; i < 24; i++) {
    const f = await q(), a = ansOf(f), r = await right();
    const late = a < 0 && neg % 2 === 1;   // every other negative: digits first, then the minus key
    if (late) { await press(Math.abs(a)); await sleep(60); if (await q() !== f) check(false, "digits alone moved on: " + f); await p.keyboard.press("-"); } else await press(a);
    await sleep(60);
    if (await q() !== f || await right() !== r) check(false, "it moved on without ENTER: " + f + " = " + a);
    if (i === 3) await p.screenshot({ path: OUT + "/signed-typed.png" });
    if (i === 10) { await p.keyboard.press("-"); wrong = 1; }   // the wrong sign, entered
    await p.keyboard.press("Enter"); await sleep(180); given++;
    if (await right() !== r + (i === 10 ? 0 : 1)) check(false, "scored wrong: " + f + " = " + a);
    a < 0 ? neg++ : pos++;
}
check(neg > 2 && pos > 2, "24 integer facts, " + neg + " negative and " + pos + " not: every one waited for ENTER");
check(await right() === given - wrong, "the right ones count and the one with the wrong sign doesn't (" + await right() + " of " + given + ")");
await p.click(".fbkey.neg"); check((await p.textContent(".fbans")) === "−", "the on-screen minus key works"); await p.click(".fbkey.ent"); await sleep(80);
check((await p.textContent(".fbans")) === "−", "ENTER with only a minus sign does nothing");
await p.waitForSelector(".fbbign", { timeout: 80000 });
check((await p.textContent(".fbbign")).trim() === String(given - wrong), "the run ends with " + (given - wrong) + " right");
const bad = logs.filter((l) => /PAGEERROR/.test(l)); check(!bad.length, "no page errors " + bad.join(" | "));
await browser.close(); console.log(fails.length ? fails.length + " FAILED" : "all passed"); process.exit(fails.length ? 1 : 0);

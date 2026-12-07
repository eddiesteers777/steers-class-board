// Pages open on this week, not Week 5 first (Dec 7 2026 simulation #3), against the Firebase emulators.
// Muse's simulation: Home and the Remote flipped between Monday Dec 7 (Week 7, approved, in the database) and Monday Nov 16
// (Week 5, the newest published week) across loads. The first load on a device still waits for the database; every load
// after it starts from the device copy (js/weeksLive.js). This opens Home and the Remote twice each with the clock on
// Monday Dec 7, 2026, watches every change to the page, and checks the second load never shows Week 5 or Nov 16.
// Needs what tools/board/vaultraid-medals-e2e.mjs needs. Run: node tools/board/weeks-copy-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
fs.mkdirSync(OUT, { recursive: true });
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const w5 = (await import("../../data/week5.js")).default;
const w7 = JSON.parse(JSON.stringify(w5).replace(/November 1[6-9]|November 20/g, (m) => "December " + (+m.slice(-2) - 9)));
Object.assign(w7, { id: "week7", label: "Week 7", dates: "December 7–11", monday: "2026-12-07" });
w7.classes["8th"].days[0].agendaLine = "Functions: Guided Notes";
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: "America/Chicago" });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
// Monday Dec 7, 2026, 7:30 AM in Calera, and a watcher that keeps every text the page ever showed.
await ctx.addInitScript(() => {
  const T = new Date("2026-12-07T13:30:00Z").getTime(), D = Date, start = D.now();
  globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T + (D.now() - start)])); } static now() { return T + (D.now() - start); } };
  window.__seen = [];
  const look = () => { const t = (document.body && document.body.innerText) || ""; const sel = document.getElementById("weekSel"); window.__seen.push(t.slice(0, 4000) + " |sel=" + (sel ? sel.value : "")); };
  new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
});
const logs = []; const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); };
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
await t0.evaluate(async ({ w7 }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachwk", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("weekfiles/week7"), { json: JSON.stringify(w7), at: Date.now() });
  await F.setDoc(d("weekfiles/index"), { weeks: [{ id: "week7", label: "Week 7", dates: "December 7–11", monday: "2026-12-07", approved: true, at: Date.now() }], at: Date.now() });
  await F.setDoc(d("board/state"), { week: "week7", day: 0, period: "1st", cls: "8th", screen: "today", stamp: "2026-12-07", at: Date.now() });
}, { w7 });
await t0.close();
// Home: any Nov 16 text. The Remote: the week it shows (its week list names every week, so its text always has "Week 5").
const stale = (s) => /\|sel=week5$|Showing Week 5/.test(s) || (!/\|sel=week\d/.test(s) && /November 16/.test(s));
async function open(url, tag, wait) {
  const pg = await ctx.newPage(); watch(pg, tag);
  await pg.goto(BASE + url); await pg.waitForFunction(wait, null, { timeout: 30000 }); await pg.waitForTimeout(2500);
  const seen = await pg.evaluate(() => window.__seen); await pg.screenshot({ path: OUT + "/" + tag + ".png" }); await pg.close();
  const bad = seen.filter(stale); console.log(tag + ": " + seen.length + " changes watched, " + bad.length + " showed Week 5 / Nov 16");
  return bad;
}
const homeReady = () => /December 7/.test(document.getElementById("todayTitle")?.textContent || "");
const remoteReady = () => document.getElementById("weekSel")?.value === "week7";
await open("/index.html?emu", "home-first", homeReady);
await open("/remote.html?emu", "remote-first", remoteReady);
const h2 = await open("/index.html?emu", "home-second", homeReady);
const r2 = await open("/remote.html?emu", "remote-second", remoteReady);
assert.equal(h2.length, 0, "Home's second load never shows Nov 16 / Week 5: " + (h2[0] || "").slice(0, 200));
assert.equal(r2.length, 0, "the Remote's second load never shows Week 5: " + (r2[0] || "").slice(-200));
const errs = logs.filter((l) => /PAGEERROR/.test(l)); console.log("errors:", errs.join("\n"));
assert.equal(errs.length, 0, "no page errors");
console.log("weeks copy e2e passed");
await browser.close(); process.exit(0);

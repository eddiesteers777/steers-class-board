// Dec 22: the "No lesson for this week yet" note by Back and Next on the Remote, at Chromebook, laptop and phone widths, with the
// Live notes panel closed and open and the left panel at its widest. It was squeezed to one word a line. Made-up names.
// Needs what tools/notes/wall-e2e.mjs needs (Firestore and Auth emulators, http.server on 5000).
// Run: node tools/board/remote-note-e2e.mjs <shots dir>      (OLDCSS=<file> serves that file as css/remote.css, to see it fail)
import fs from "node:fs";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots", FONTS = process.env.FONTS_DIR || "", OLD = process.env.OLDCSS || "";
const H = { Authorization: "Bearer owner", "Content-Type": "application/json" }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [], check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: H, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
async function open(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, timezoneId: "America/Chicago" });
  await ctx.clock.setFixedTime(new Date("2026-12-22T16:00:00Z"));   // a Tuesday no week file covers
  await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => r.fulfill({ path: FB + r.request().url().split("/").pop(), contentType: "text/javascript" }));
  await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => { const u = r.request().url(); return !FONTS ? r.fulfill({ body: "", contentType: "text/css" }) : /googleapis/.test(u) ? r.fulfill({ path: FONTS + "/all.css", contentType: "text/css" }) : r.fulfill({ path: FONTS + "/" + u.split("/").pop(), contentType: "font/woff2", headers: { "access-control-allow-origin": "*" } }); });
  if (OLD) await ctx.route(/css\/remote\.css/, (r) => r.fulfill({ path: OLD, contentType: "text/css" }));
  const t = await ctx.newPage(); await t.goto(BASE + "/__t.html?emu&pack=calera");
  await t.evaluate(async () => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachln", email: "teacher@example.com", email_verified: true, name: "Test Teacher" }))), d = (p) => F.doc(db, "teacher/" + c.user.uid + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: { "1st": ["Ava R.", "Ben T."] }, at: Date.now() });
  });
  await t.close();
  const p = await ctx.newPage(); await p.goto(BASE + "/remote.html?emu&screen=blank&period=1st&week=week5");
  await p.waitForSelector("#notToday:not([hidden]) span", { timeout: 25000 }); await sleep(1500);
  return p;
}
const look = (p) => p.evaluate(() => {
  const q = (s) => document.querySelector(s).getBoundingClientRect(), n = q("#notToday"), sp = document.querySelector("#notToday span"), g = document.createRange(); g.selectNodeContents(sp);
  const t = g.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, bar = q(".flowbar");
  const back = q("#flowBack"), next = q("#flowNext"), days = q("#days");
  return { text: sp.textContent, lines: new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size, barH: Math.round(bar.height), barW: Math.round(bar.width), noteW: Math.round(n.width), rows: Math.abs(n.top + n.height / 2 - (days.top + days.height / 2)) > 20 ? "own line" : "same line",
    clear: ![back, next, days].some((b) => hit(t, b) || hit(n, b)), inside: t.right <= n.right + 1 && n.right <= innerWidth + 1, flow: hit(back, days) || hit(next, days), side: document.documentElement.scrollWidth <= innerWidth };
});
async function at(p, name) {
  await sleep(500); const r = await look(p); await p.screenshot({ path: OUT + "/" + name + ".png" });
  check(/No lesson for this week yet/.test(r.text) && r.lines <= 2 && r.clear && r.inside && !r.flow && r.side, name + ": " + JSON.stringify(r));
}
async function panel(p) { if (await p.locator("#rtab-class").isVisible().catch(() => false)) await p.click("#rtab-class"); await p.click("#notesOpen"); await p.waitForSelector("body.lnpanelopen"); }
const wide = async () => {
  const p = await open({ width: 1366, height: 768 }); await at(p, "1366");
  await panel(p); await at(p, "1366-notes-open");
  for (const w of [1280, 1100, 1536, 1920]) { await p.setViewportSize({ width: w, height: 800 }); await at(p, w + "-notes-open"); }
  await p.setViewportSize({ width: 1366, height: 768 }); await p.evaluate(() => { localStorage.setItem("anchorboard-rail-w", "520"); document.documentElement.style.setProperty("--railw", "520px"); }); await at(p, "1366-notes-open-wide-rail");
  await p.click("#notToday .ntx"); await sleep(400); check(await p.evaluate(() => document.querySelector("#notToday").hidden && document.querySelector(".flowbar").getBoundingClientRect().height < 140), "the X still closes it");
};
const small = async () => { const p = await open({ width: 390, height: 844 }); await at(p, "phone"); };
const plain = async () => { const p = await open({ width: 1200, height: 768 }); await at(p, "1200"); for (const w of [1000, 1536, 1920]) { await p.setViewportSize({ width: w, height: 800 }); await at(p, String(w)); } };
await wide(); await Promise.all([small(), plain()]);
await browser.close();
console.log(fails.length ? fails.length + " FAILED" : "all passed"); process.exit(fails.length ? 1 : 0);

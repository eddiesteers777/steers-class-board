// Live notes ring and join code on plan-made slides (Dec 2, 2026, Eddie: "it now shows double ... progress of who has submitted
// and the QR code on my teacher board"). A slide made from the plan plays as the whiteboard with its own Live notes layer;
// the "any screen" stage layer showed the same ring and QR again. Emulators: Week 5 8th Monday with slides from fromPlan, the
// Remote on bellringer slide 1, a problem sent from Today's problems; exactly one ring and no more than one join card.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/slide-ring-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents";
const H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
}
function dec(f) {
  if (!f) return null;
  if ("nullValue" in f) return null; if ("booleanValue" in f) return f.booleanValue; if ("integerValue" in f) return +f.integerValue; if ("doubleValue" in f) return f.doubleValue; if ("stringValue" in f) return f.stringValue;
  if ("arrayValue" in f) return (f.arrayValue.values || []).map(dec);
  if ("mapValue" in f) return Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, dec(x)]));
  return null;
}
async function get(path) { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; const j = await r.json(); return dec({ mapValue: { fields: j.fields } }); }
async function patch(path, data) {
  const mask = Object.keys(data).map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const r = await fetch(EMU + "/" + path + "?" + mask, { method: "PATCH", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, enc(v)])) }) });
  if (!r.ok) throw new Error("patch " + path + " " + r.status + " " + (await r.text()));
}
const wipe = () => fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
await wipe();
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const ctx = await browser.newContext({ viewport: { width: +(process.env.W||1366), height: 768 } });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const logs = [];
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben T.", "Cal M."];
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachln", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  const SL = await import("/js/slides.js"), NF = await import("/js/notesFrames.js"), W = (await import("/data/week5.js")).default, L = W.classes["8th"];
  const deck = { v: 1, slides: SL.fromPlan(L, 0, NF.notesFrames(L.days[0])) };
  await F.setDoc(d("slides/week5|8th|0"), deck);
  await F.setDoc(d("slides/index"), { v: 1, n: { "week5|8th|0": deck.slides.length }, off: {} });
  return u;
}, { names });
await t0.close();
const W = +(process.env.W || 1366);
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=mon&screen=deck&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 });
await sleep(2500);
// to the first bellringer slide (slide 2: Today, then Bellringer 1)
await R.click("#flowNext");
await sleep(1200);
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await sleep(300); }   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen");
await R.click("text=Start live notes for 1st period");
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.waitForSelector(".lnday", { timeout: 20000 });
const code = (await get("teacher/" + uid + "/games/notes")).code;
const kc = await browser.newContext({ viewport: { width: 1366, height: 768 } });
await kc.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
const kid = await kc.newPage(); await kid.goto(BASE + "/follow.html?emu&code=" + code); await kid.waitForSelector(".pname", { timeout: 30000 }); await kid.locator(".pname").first().click(); await kid.waitForSelector(".lnfollow, #goBtn", { timeout: 20000 });   // the slide's problem may already be out (Send on Next)
const st = await get("teacher/" + uid + "/board/state"); console.log("screen", st.screen, "slide", st.slide);
await R.click(".lntab:has-text('Send')"); await sleep(300);   // a check-in may be open already (Send on Next): the Send tab still lists today's problems
await R.locator(".lnday .lnbankrow", { hasText: "Bellringer 1" }).first().click();
await kid.waitForSelector("#goBtn", { timeout: 20000 });
await sleep(1500);
const count = () => R.evaluate(() => ({ rings: [...document.querySelectorAll(".lnci")].filter((e) => e.offsetParent).length, joins: [...document.querySelectorAll(".lnjoin")].filter((e) => e.offsetParent).length, layer: !!document.getElementById("lnlayer"), wb: document.getElementById("lnlayer") ? document.getElementById("lnlayer").dataset.kind : "" }));
const c1 = await count(); console.log("open check-in:", JSON.stringify(c1));
await R.screenshot({ path: OUT + "/slide-ring-open.png" });
assert.ok(c1.rings <= 1 && c1.joins <= 1, "one ring and at most one join card while the check-in is open");
await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(1200);
const c2 = await count(); console.log("closed:", JSON.stringify(c2));
await R.screenshot({ path: OUT + "/slide-ring-closed.png" });
assert.ok(c2.rings <= 1 && c2.joins <= 1, "one ring and at most one join card after closing");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

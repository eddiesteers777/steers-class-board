// Live notes on a day with no guided notes (Dec 1, 2026, Eddie: "throw problems at my kids' screens… choose problems from
// the problem bank on any day at any time"). Against the Firebase emulators with the real rules: the Remote starts live
// notes on the Blank screen, two follow.html students join, the waiting screen says to wait for a problem (not "paper
// notes"), the teacher searches the bank in the Live notes panel, picks a problem and sends it; the students get it,
// one answers right; the projected board's Find panels are untouched (nothing went up on the board).
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/bank-send-e2e.mjs <shots dir>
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
  return u;
}, { names });
await t0.close();
const W = +(process.env.W || 1366);
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&screen=blank&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 });
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await new Promise((r) => setTimeout(r, 300)); }   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen");
await R.click("text=Start live notes for 1st period");
await R.click(".lntab:has-text('Send')"); await sleep(300); await R.click(".lnways .lnsegb:has-text('Bank')");
await R.waitForSelector("#lnBank", { timeout: 20000 });
const notes = await get("teacher/" + uid + "/games/notes"); const code = notes.code; console.log("code", code);
// two students on follow.html, rules on, guest sign-in
const kids = [];
for (let i = 0; i < 2; i++) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  await pg.goto(BASE + "/follow.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 });
  await pg.locator(".pname").nth(i).click();
  await pg.waitForSelector(".lnfollow", { timeout: 20000 });
}
const waitText = await kids[0].textContent(".lnfollow");
console.log("kid waiting:", waitText.replace(/\s+/g, " ").trim());
assert.ok(/sends a problem/.test(waitText) && !/paper notes/.test(waitText), "no-notes waiting screen talks about problems, not paper notes");
await kids[0].screenshot({ path: OUT + "/kid-waiting.png" });
// search the bank in the panel
await R.fill(".lnbankq", "7.9");
await R.waitForSelector(".lnbankrow", { timeout: 20000 });
const rows = await R.locator(".lnbankrow").count(); console.log("bank rows for 7.9:", rows);
assert.ok(rows > 0, "the bank search shows problems");
await R.locator(".lnbankrow").first().click();
await sleep(400);
const [ta, key] = await R.evaluate(() => { const b = document.querySelector(".lnready"); return [b.querySelector(".gpq").textContent, b.querySelectorAll("small")[1].textContent.replace(/^Key: /, "")]; });
console.log("picked:", ta.slice(0, 90), "| key:", key);
assert.ok(ta.length > 5 && key.length > 0, "the pick fills the problem and its key");
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-bank-picked.png" });
await R.click("#notesPanel button:has-text('Send to every Chromebook')");
await kids[0].waitForSelector("#goBtn", { timeout: 20000 });
const kq = await kids[0].textContent("main"); console.log("kid sees:", kq.replace(/\s+/g, " ").trim().slice(0, 140));
await kids[0].screenshot({ path: OUT + "/kid-problem.png" });
// kid 0 answers with the key (work pad stroke first: work is required by default)
{ const pg = kids[0]; const cv = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); const bb = await cv.boundingBox();
  await pg.mouse.move(bb.x + 60, bb.y + 60); await pg.mouse.down(); await pg.mouse.move(bb.x + 200, bb.y + 120, { steps: 8 }); await pg.mouse.up();
  const inp = pg.locator("main input:visible").first(); await inp.fill(key.replace(/\$/g, "")); await pg.click("#goBtn"); }
await sleep(3500);
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-results.png" });
const st = await get("teacher/" + uid + "/board/state");
const finds = st && st.tools && st.tools.find ? Object.keys(st.tools.find).filter((k) => st.tools.find[k] && st.tools.find[k].id) : [];
console.log("board Find panels with a problem:", finds.length);
assert.equal(finds.length, 0, "nothing went up on the projected board");
const n2 = await get("teacher/" + uid + "/games/notes");
console.log("check-in:", JSON.stringify({ n: n2.ci && n2.ci.n, id: n2.ci && n2.ci.id, res: n2.ci && n2.ci.res }).slice(0, 300));
assert.ok(n2.ci && n2.ci.id && /^7\.9/.test(n2.ci.id), "the check-in carries the bank id (for Show Steps)");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

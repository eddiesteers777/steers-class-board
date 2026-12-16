// A blank whiteboard in Live notes (Dec 2, 2026, Eddie: "push a whiteboard to their screen even if a problem hasn't been
// pushed yet"). Against the Firebase emulators with the real rules: the Remote starts live notes, two follow.html students
// join, the teacher taps "Send a blank whiteboard" before any problem; both get an empty pad with no problem, one draws and
// sends it, the Remote shows that board; closing it and sending a real problem afterwards still works.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/whiteboard-e2e.mjs <shots dir>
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
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await new Promise((r) => setTimeout(r, 2500));
if (await R.locator("#rtab-class").isVisible().catch(() => false)) await R.click("#rtab-class");   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen");
await R.click("text=Start live notes for 1st period");
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.waitForSelector(".lnwbbtn", { timeout: 20000 });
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
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-wb-button.png" });
await R.click(".lnwbbtn");
for (const pg of kids) await pg.waitForSelector("#padhost canvas", { timeout: 20000 });
const kt = (await kids[0].textContent("main")).replace(/\s+/g, " ").trim(); console.log("kid sees:", kt.slice(0, 160));
assert.ok(/Whiteboard/.test(kt) && /Send to my teacher/.test(kt), "the student gets a whiteboard with a Send button");
assert.equal(await kids[0].locator(".pq").count(), 0, "no problem text on a blank whiteboard");
const room = await get("rooms/" + code); console.log("room ci:", JSON.stringify(room.ci));
assert.ok(room.ci && room.ci.wb === 1 && room.ci.q === "" && room.ci.ex === 0, "the room carries a blank whiteboard check-in");
// sending with nothing drawn is refused, kindly
await kids[1].click("#goBtn"); await sleep(300);
const k1 = await kids[1].textContent("#pnote"); console.log("empty send:", k1); assert.ok(/Draw or write/.test(k1));
// kid 0 draws and sends, no text
{ const pg = kids[0]; const cv = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); const bb = await cv.boundingBox();
  await pg.mouse.move(bb.x + 600, bb.y + 300); await pg.mouse.down(); await pg.mouse.move(bb.x + 800, bb.y + 400, { steps: 10 }); await pg.mouse.up();
  await pg.screenshot({ path: OUT + "/kid-whiteboard.png" });
  await pg.click("#goBtn"); }
await kids[0].waitForSelector(".lncheck", { timeout: 20000 });
await sleep(1500);
await R.waitForSelector(".lntile img", { timeout: 20000 });
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-wb-open.png" });
const pt = (await R.textContent("#notesPanel")).replace(/\s+/g, " "); console.log("remote:", pt.slice(0, 220));
assert.ok(/Whiteboard/.test(pt) && /Close/.test(pt), "the Remote names it a whiteboard");
// close it, then a real problem still goes out
await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(800);
await R.click(".lntab:has-text('Send')"); await sleep(300); await R.click(".lnways .lnsegb:has-text('Type one')"); await R.fill("textarea.lnq", "3 + 4"); await R.fill(".lnkey", "7");
await R.click("#notesPanel button:has-text('Send to every Chromebook')");
await kids[1].waitForSelector(".pq", { timeout: 20000 });
const kq = await kids[1].textContent(".pq"); console.log("kid 1 problem:", kq); assert.ok(/3/.test(kq));
const n2 = await get("teacher/" + uid + "/games/notes");
console.log("past:", JSON.stringify((n2.past || []).map((c) => ({ n: c.n, wb: c.wb, q: c.q, res: Object.keys(c.res || {}).length }))));
assert.ok((n2.past || []).some((c) => c.wb === 1 && Object.keys(c.res || {}).length === 1), "the whiteboard is in today's list with one send");
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-after-problem.png" });
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

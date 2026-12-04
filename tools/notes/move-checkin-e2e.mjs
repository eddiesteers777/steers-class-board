// Move, size and fold the board's check-in (Dec 2, 2026, Eddie: "the check in with the percent ... takes up a lot of space ... make
// it smaller or move it around like a panel"). Against the Firebase emulators: the Remote starts live notes on the whiteboard, a
// follow.html student joins, a check-in goes out. On the Remote's board picture the ring card gets smaller (A−), is dragged to the
// lower left, folds to a pill that still shows the number, and opens again with a tap. A board tab on the same computer follows
// at once (localStorage), and both keep the spot after a reload. No database writes for any of it.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/move-checkin-e2e.mjs <shots dir>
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
const code = (await get("teacher/" + uid + "/games/notes")).code;
const kc = await browser.newContext({ viewport: { width: 1366, height: 768 } });
await kc.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await kc.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const kid = await kc.newPage(); watch(kid, "kid");
await kid.goto(BASE + "/follow.html?emu&code=" + code); await kid.waitForSelector(".pname", { timeout: 30000 }); await kid.locator(".pname").first().click();
await kid.waitForSelector(".lnfollow", { timeout: 20000 });
await R.click(".lnways .lnsegb:has-text('Type one')"); await R.fill("textarea.lnq", "3 + 4"); await R.fill(".lnkey", "7");
await R.click("#notesPanel button:has-text('Send to every Chromebook')");
await kid.waitForSelector("#goBtn", { timeout: 20000 });
{ const cv = await kid.$("#padhost canvas:last-of-type") || await kid.$("#padhost canvas"); const bb = await cv.boundingBox();
  await kid.mouse.move(bb.x + 60, bb.y + 60); await kid.mouse.down(); await kid.mouse.move(bb.x + 200, bb.y + 120, { steps: 8 }); await kid.mouse.up(); }
await kid.fill("input.ptext", "7"); await kid.click("#goBtn");
// the board, as its own tab on the same computer
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu&screen=blank&period=1st");
await R.bringToFront();
await R.waitForSelector("#lnlayer .lnci", { timeout: 20000 }); await sleep(1500);
const box = async (pg, sel) => { await pg.waitForSelector(sel, { timeout: 15000 }); await sleep(200); return pg.evaluate((sel) => { const e = document.querySelector(sel), l = document.getElementById("lnlayer"); if (!e || !l) return null; const a = e.getBoundingClientRect(), b = l.getBoundingClientRect(); return { x: Math.round((a.left - b.left) / b.width * 100), y: Math.round((a.top - b.top) / b.height * 100), w: Math.round(a.width), h: Math.round(a.height), area: Math.round(a.width * a.height / (b.width * b.height) * 1000) / 10 }; }, sel); };
const before = await box(R, "#lnlayer .lnci"); console.log("before:", JSON.stringify(before));
await R.screenshot({ path: OUT + "/1-before.png" });
const writes0 = JSON.stringify(await get("teacher/" + uid + "/board/state"));
// smaller twice
await R.click("#lnlayer .lnci .lnctl button[aria-label=Smaller]"); await sleep(300);
await R.click("#lnlayer .lnci .lnctl button[aria-label=Smaller]"); await sleep(300);
const small = await box(R, "#lnlayer .lnci"); console.log("smaller:", JSON.stringify(small));
assert.ok(small.w < before.w * 0.75, "A− makes the ring card smaller");
// drag it to the lower left by its title
{ const h = await R.locator("#lnlayer .lnci .lnlab").boundingBox(), l = await R.locator("#lnlayer").boundingBox();
  await R.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await R.mouse.down();
  await R.mouse.move(l.x + 120, l.y + l.height - 80, { steps: 12 }); await R.mouse.up(); await sleep(400); }
const moved = await box(R, "#lnlayer .lnci"); console.log("moved:", JSON.stringify(moved));
assert.ok(moved.x < 15 && moved.y > 50, "the ring card stays where it was dropped");
await R.screenshot({ path: OUT + "/2-smaller-and-moved.png" });
// the board tab followed
await sleep(500);
const onBoard = await box(B, "#lnlayer .lnci"); console.log("board tab:", JSON.stringify(onBoard));
assert.ok(onBoard && onBoard.x < 15 && onBoard.y > 50, "the board tab on the same computer follows");
await B.screenshot({ path: OUT + "/3-board-tab-follows.png" });
// fold it
await R.click("#lnlayer .lnci .lnctl button[aria-label='Fold it down']"); await sleep(400);
const pillTxt = (await R.textContent("#lnlayer .lnpill.ci")).trim(); console.log("pill:", pillTxt);
assert.equal(await R.locator("#lnlayer .lnci").count(), 0); assert.ok(/\d/.test(pillTxt), "the pill still shows the number");
const pill = await box(R, "#lnlayer .lnpill.ci"); console.log("pill box:", JSON.stringify(pill));
await R.screenshot({ path: OUT + "/4-folded-pill.png" });
// close the check-in: the pill shows the percent
await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(1500);
const pill2 = (await R.textContent("#lnlayer .lnpill.ci")).trim(); console.log("pill after close:", pill2);
await R.screenshot({ path: OUT + "/5-folded-pill-percent.png" });
// reload both: kept
await R.reload(); await R.waitForSelector("#lnlayer .lnpill.ci", { timeout: 30000 });
console.log("after reload, pill still folded:", (await R.textContent("#lnlayer .lnpill.ci")).trim());
// a tap opens it again where it was
await R.click("#lnlayer .lnpill.ci"); await sleep(400);
const back = await box(R, "#lnlayer .lnci"); console.log("opened again:", JSON.stringify(back));
assert.ok(back && back.x < 15, "tapping the pill opens the card in its spot");
await R.screenshot({ path: OUT + "/6-opened-again.png" });
const writes1 = JSON.stringify(await get("teacher/" + uid + "/board/state"));
assert.equal(writes0, writes1, "nothing about it went to the database");
console.log("saved on this computer:", await R.evaluate(() => localStorage.getItem("focal-ln-pos")));
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

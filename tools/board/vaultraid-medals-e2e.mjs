// Vault Raid Bronze / Silver / Gold (Dec 6, 2026, QUEUE #26). Copied from vaultraid-students-e2e.mjs: same emulators and setup.
// A set on standard 8.1 with 15 plain questions (they count as Silver), the medal switch on: the room adds level 1 and 3 bank
// problems on 8.1; each student picks a medal before each question; Silver right pays 10 + 5, Gold right 10 + 10 (+ streak),
// Bronze right 10, a miss costs nothing; answers are read from the Remote's game document.
// Was: Vault Raid with real student pages (Dec 1, 2026 audit). Three play.html students in their own browsers, signed in as
// guests, with the real database rules on (the other Vault Raid tests write student entries with the owner token, which
// skips the rules). Joins, answers with work on the pad, a miss with step help, a Chromebook reload mid-game, a hack that
// cracks a vault, Pause, Game over, Send it back, the exit ticket and Close the room.
// Checks the audit's fix: Send it back and the exit ticket open on the question, not behind an old screen.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/board/vaultraid-students-e2e.mjs <shots dir>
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
const N = +(process.env.BOTS || 4), names = Array.from({ length: N }, (_, i) => String.fromCharCode(65 + i) + "va " + String.fromCharCode(65 + ((i * 7) % 26)) + ".");
const clues = Array.from({ length: 15 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, clues }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachvr", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "AL 8.1", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
// RT=1: the game runs in the Realtime Database emulator (port 9000, rules from database.rules.json); this teacher is a host.
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb";
if (process.env.RT) {
  const r = await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "true" });
  assert.ok(r.ok, "seed the host: " + r.status);
}

const room = () => get("teacher/" + uid + "/games/room");
const A1 = await ctx.newPage(); watch(A1, "A");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=vt1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
await A1.check("label.gpchk:has-text('Bronze / Silver / Gold') input");
await A1.screenshot({ path: OUT + "/remote-setup.png" });
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 });
let G = await room(); const code = G.code;
const lv = (l) => G.qs.filter((q) => (q.lv || 2) === l).length;
console.log("room", code, "med", G.opts.med, "levels 1/2/3:", lv(1), lv(2), lv(3));
assert.equal(G.opts.med, true, "the medal switch is saved on the game");
assert.ok(lv(1) >= 4 && lv(3) >= 4 && lv(2) === 15, "bank problems fill Bronze and Gold; the set's own questions are Silver");
const kids = [];
for (let i = 0; i < 2; i++) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
  if (!(await pg.$(".pname"))) { await pg.click("form.pform button.pbtn.go"); await pg.waitForSelector(".pname", { timeout: 20000 }); }
  await pg.locator(".pname").nth(i).click();
  for (const d of ["1", "2", String(3 + i)]) await pg.click(".pkey:text-is('" + d + "')");
  await pg.click("button:has-text('Join the game')");
}
await sleep(3000);
await A1.click("text=Start the game"); await sleep(3000);
const me = async (i) => { G = await room(); return Object.entries(G.players).find(([, p]) => p.nm === names[i]); };
async function play(i, medal, right) {
  const pg = kids[i];
  await pg.waitForSelector(".pmedbtn", { timeout: 15000 }).catch(async (e) => { await pg.screenshot({ path: OUT + "/stuck.png" }); console.log("stuck:", await pg.evaluate(() => document.querySelector("main")?.innerText.slice(0, 300))); throw e; });
  if (!medal) return;
  const before = (await me(i))[1];
  await pg.click(".pmedbtn:has-text('" + medal + "')");
  await pg.waitForSelector(".pq", { timeout: 15000 });
  const chip = await pg.textContent(".pchip.pmed");
  let p = null; for (let k = 0; k < 20; k++) { p = (await me(i))[1]; if (p.ord && p.ord[p.qn] != null) break; await sleep(500); }   // the Remote saves the game every few seconds
  const q = G.qs[p.ord[p.qn]];
  assert.ok(chip.includes(medal), "the question shows its medal: " + chip);
  assert.equal(q.lv || 2, { Bronze: 1, Silver: 2, Gold: 3 }[medal], medal + " serves a level " + ({ Bronze: 1, Silver: 2, Gold: 3 }[medal]) + " question");
  const box = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); const bb = await box.boundingBox();
  await pg.mouse.move(bb.x + 500 + 100, bb.y + 100); await pg.mouse.down(); await pg.mouse.move(bb.x + 500 + 300, bb.y + 180, { steps: 10 }); await pg.mouse.up();
  const inp = pg.locator(".pafield input:visible").first();
  if (await inp.count()) await inp.fill(right ? q.a : "123456");
  else { const k = q.ch.indexOf(q.a), pick = right ? k : (k + 1) % q.ch.length; await pg.locator(".pachoice").nth(pick).click(); }   // choices show in the key's order
  await pg.click("form.ans button.pbtn.go");
  let after = null; for (let k = 0; k < 20; k++) { await sleep(500); after = (await me(i))[1]; if (after.n > p.n || after.sa > p.sa) break; }
  const got = after.c - before.c; if (process.env.DBG) console.log("q:", JSON.stringify({ q: q.q.slice(0, 80), a: q.a, ch: q.ch }), "fb:", JSON.stringify(after.fb));
  console.log(names[i], medal, right ? "right" : "wrong", "coins +" + got, "streak", after.st);
  if (right) assert.equal(got, 10 + 5 * Math.max(0, after.st - 1) + 5 * ({ Bronze: 0, Silver: 1, Gold: 2 }[medal]), medal + " pays its coins");
  else assert.equal(got, 0, "a miss costs nothing");
  await pg.screenshot({ path: OUT + "/" + i + "-" + medal + "-" + (right ? "right" : "miss") + ".png" });
  for (const t of ["Next question", "Skip it", "Back to questions"]) { const b = pg.locator("button:has-text('" + t + "')"); if (await b.count()) { await b.first().click(); await sleep(1200); } }
  if (!right) { const b = pg.locator("button:has-text('Skip it')"); if (await b.count()) { await b.first().click(); await sleep(1500); } }
}
await play(0, null); await kids[0].screenshot({ path: OUT + "/kid-pick.png" });
await play(0, "Silver", true);
await play(0, "Gold", true);
await play(1, "Bronze", true);
await play(1, "Gold", false);
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log("vault raid medals e2e passed");
await browser.close(); process.exit(0);

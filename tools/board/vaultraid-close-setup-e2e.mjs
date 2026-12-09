// Vault Raid close and setup (Dec 7 2026 simulation #5, #12, #15). Copied from vaultraid-medals-e2e.mjs: same emulators.
// - While this Remote opens a room, its panel never says the game runs "from another Remote".
// - The lobby says how many questions came from the set and how many Bronze / Silver / Gold added from the bank.
// - After Close the room, the side panel goes back to the setup (it stayed on "Closing…").
// - The setup switches are kept after the close and after a reload.
// Run: node tools/board/vaultraid-close-setup-e2e.mjs <shots dir>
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
await A1.addInitScript(() => { window.__said = []; let t = 0; new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; const p = document.getElementById("livePanel"); if (p && /another Remote/.test(p.textContent)) window.__said.push(p.textContent.slice(0, 300)); }, 30); }).observe(document, { subtree: true, childList: true, characterData: true }); });
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=vt1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
const med = A1.locator("label.gpchk:has-text('Bronze / Silver / Gold') input"), teams = A1.locator("label.gpchk:has-text('Teams') input").first();
assert.equal(await med.isChecked(), false, "Bronze / Silver / Gold starts off");
await med.check(); if (await teams.count()) await teams.check(); await sleep(500);
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 }); await sleep(1500);
const said = await A1.evaluate(() => window.__said);
assert.equal(said.filter((t) => /running from another Remote/.test(t)).length, 0, "never 'running from another Remote' while opening");
const lobby = await A1.textContent("#livePanel");
console.log("lobby:", (lobby.match(/\d+\s*questions[^)]*\)?/) || [""])[0]);
assert.ok(/15 from the set, \d+ from the bank/.test(lobby), "the lobby says where the questions came from");
await A1.screenshot({ path: OUT + "/lobby.png" });
await A1.click("text=Close the room");
const yes = A1.locator("button:has-text('Close it'), button:has-text('Yes, close')"); if (await yes.count()) await yes.first().click();
await A1.waitForSelector("text=Open the room", { timeout: 15000 });
await sleep(2500);
const after = await A1.textContent("#livePanel");
assert.ok(!/Closing…/.test(after), "the side panel is not stuck on Closing…");
assert.equal((await room()).status, "none", "the room is closed");
assert.equal(await med.isChecked(), true, "Bronze / Silver / Gold is still on after the close");
await A1.screenshot({ path: OUT + "/after-close.png" });
await A1.reload(); await A1.waitForSelector("text=Open the room", { timeout: 30000 });
assert.equal(await A1.locator("label.gpchk:has-text('Bronze / Silver / Gold') input").isChecked(), true, "still on after a reload");
if (await teams.count()) assert.equal(await A1.locator("label.gpchk:has-text('Teams') input").first().isChecked(), true, "Teams still on after a reload");
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log("vault raid close + setup e2e passed");
await browser.close(); process.exit(0);

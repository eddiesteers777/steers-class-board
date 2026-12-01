// Vault Raid setup on the Remote (Dec 1, 2026): after the panel redraws in place (js/morph.js), the setup switches
// and menus must still take effect. Before the fix the switch showed off but the room opened with work:true.
// Turns off "must show work" and "Step-by-step help", picks 15 minutes, forces a redraw, then opens the room and
// reads its saved options. Needs the emulators + http server like vaultraid-students-e2e.mjs.
// Run: node tools/board/vaultraid-setup-e2e.mjs
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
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
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "Adding", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
const solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t || ""); return m ? String(+m[1] + +m[2]) : "0"; };
const room = () => get("teacher/" + uid + "/games/room");

async function remote(tag) {
  const p = await ctx.newPage(); watch(p, tag);
  await p.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
  await p.waitForSelector("#livePanel", { timeout: 30000 });
  return p;
}
const A1 = await ctx.newPage(); watch(A1, "A");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
const box = (t) => A1.locator("label.gpchk", { hasText: t }).locator("input");
const lenSel = () => A1.locator("#livePanel select").filter({ has: A1.locator("option", { hasText: "Until I end it" }) });
const redraw = () => A1.evaluate(async () => { const m = await import("/js/liveRoom.js?v=96"); m.drawLivePanel(true); });
for (let i = 0; i < 3; i++) { await redraw(); await sleep(150); }   // the setup panel has been redrawn in place
// open the extra options if they are tucked away
const det = A1.locator("#livePanel details").filter({ has: A1.locator("label.gpchk", { hasText: "must show work" }) });
if (await det.count()) await det.first().evaluate((d) => { d.open = true; });
await box("must show work").first().uncheck();
await redraw(); await sleep(150);
await box("Step-by-step help").first().uncheck();
await lenSel().first().selectOption("15");
await redraw(); await sleep(150);
const shown = { work: await box("must show work").first().isChecked(), steps: await box("Step-by-step help").first().isChecked() };
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 20000 });
const r = await room();
console.log("switches show", JSON.stringify(shown), "room opts", JSON.stringify({ work: r.opts.work, steps: r.opts.steps, mins: r.opts.mins }));
const bad = logs.filter((l) => !/favicon|ERR_|net::|404/.test(l));
if (bad.length) console.log(bad.join("\n"));
assert.equal(shown.work, false); assert.equal(shown.steps, false);
assert.equal(r.opts.work, false, "room opened with work on although the switch was off");
assert.equal(r.opts.steps, false, "room opened with step help on although the switch was off");
assert.equal(r.opts.mins, 15, "Length menu did not take");
console.log("PASS setup switches and Length take effect after redraws");
await browser.close(); process.exit(0);

// A long multiple choice answer counts in Vault Raid (Dec 7 2026 simulation). Copied from vaultraid-medals-e2e.mjs: same
// emulators and setup. Muse's simulation: a Gold retry with the right choice ("Only P = 4s is proportional ...", 93
// characters) scored "Still not it". Students' pages sent only the first 80 characters, so the host never matched it.
// Two real play.html students: one taps the long right choice first try, one misses then taps it on the retry.
// Run: node tools/board/vaultraid-long-choice-e2e.mjs <shots dir>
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
const names = ["Ava A.", "Bva H."];
const LONG = "Only P = 4s is proportional because {P/s} is always 4, whereas {A/s} equals s, which changes.";
const CH = ["Both are proportional because each one grows when s grows, so both pass through (0, 0) on a graph.", "Only A = s² is proportional because the area grows faster than the perimeter as the side s grows.", "Neither is proportional because a square's perimeter and area both depend on the side length s.", LONG];
const clues = [0, 1, 2, 3].map((i) => ({ q: "Square " + (i + 1) + ": P = 4s and A = s². Which is proportional to s?", a: LONG, ch: CH }));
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
  await F.setDoc(d("games/s_vt1"), { title: "Long Choices", cats: [{ n: "AL 8.7", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Long Choices", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
const room = () => get("teacher/" + uid + "/games/room");
const A1 = await ctx.newPage(); watch(A1, "A");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=vt1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
const st = A1.locator("label.gpchk:has-text('step') input"); if (await st.count()) await st.first().uncheck().catch(() => {});
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 });
let G = await room(); const code = G.code;
assert.ok(G.qs.every((q) => Array.isArray(q.ch) && q.ch.includes(LONG)), "the set's questions keep their choices");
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
const me = async (i) => { G = await room(); return Object.entries(G.players).find(([, p]) => p.nm === names[i])[1]; };
async function answer(i, pick, tag) {
  const pg = kids[i];
  await pg.waitForSelector(".pachoice", { timeout: 20000 });
  await sleep(1500);
  const box = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); const bb = await box.boundingBox();
  await pg.mouse.move(bb.x + 500 + 100, bb.y + 100 + 20 * tag.length % 60); await pg.mouse.down(); await pg.mouse.move(bb.x + 500 + 320, bb.y + 190, { steps: 12 }); await pg.mouse.up();
  const before = await me(i);
  await pg.locator(".pachoice").nth(pick).click();
  await pg.click("form.ans button.pbtn.go");
  let after = null; for (let k = 0; k < 30; k++) { await sleep(500); after = await me(i); if (after.sa > before.sa && after.fb) break; }
  await pg.waitForTimeout(800); await pg.screenshot({ path: OUT + "/" + i + "-" + tag + ".png" });
  console.log(names[i], tag, JSON.stringify({ ok: after.fb && after.fb.ok, y: after.fb && after.fb.y, r: after.r, c: after.c }));
  return { before, after };
}
// Kid 0: the long right choice first try.
let r = await answer(0, 3, "right-first");
assert.equal(r.after.fb.ok, true, "the long right choice counts on the first try");
assert.equal(r.after.r, r.before.r + 1, "it counts as right");
assert.ok(r.after.c > r.before.c, "it pays coins");
// Kid 1: a miss, then the long right choice on the retry (the simulation's case).
r = await answer(1, 0, "miss");
assert.equal(r.after.fb.ok, false, "a wrong choice is a miss");
{ const t = await kids[1].evaluate(() => document.body.innerText); assert.ok(/You wrote Both are proportional .*\(0, 0\) on a graph\./.test(t) && !/graph\.\./.test(t), "the wrong choice echoes whole, with one period"); }
await kids[1].click("button:has-text('Try again')");
r = await answer(1, 3, "retry-right");
assert.equal(r.after.fb.ok, true, "the long right choice counts on the retry");
assert.ok(r.after.c > r.before.c, "the retry pays half coins");
const txt = await kids[1].evaluate(() => document.querySelector("main")?.innerText || document.body.innerText);
assert.ok(!/Still not it/.test(txt), "no 'Still not it' on a right retry");
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log("vault raid long choice e2e passed");
await browser.close(); process.exit(0);

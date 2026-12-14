// Vault Raid "Check this kid" flags (Eddie, Dec 14 2026). Two students play 7 questions: Ava works each one out on the pad
// and answers right after a few seconds; Ben scribbles and taps the 1st choice at once. Ben's page sends his pad numbers
// and seconds on screen (rules allow a.w and a.sv), the Remote shows one "⚑ Check" chip (Ben) and one row under "Check
// these students" in the report, and the board shows none. Harness copied from vaultraid-followup-e2e.mjs.
// Run (emulators + a static server on :5000): node tools/board/vaultraid-flags-e2e.mjs <shots dir> (draws right of the problem card: PR #307 layout)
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

const names = ["Ava A.", "Ben B."];
// 8 word problems of about 25 words (a fast reader needs about 5 s); the key is always the 2nd choice
const qn = (n) => ({ q: "Q" + n + ": A class collects cans for a food drive. On day one they bring " + n + " boxes, and on day two they bring the same number again. How many boxes is that in all?", a: String(2 * n), ch: [2 * n + 1, 2 * n, 2 * n + 2, 2 * n + 3].map(String) });
const cats = [{ n: "AL 8.1", clues: [1, 2, 3, 4].map(qn) }, { n: "AL 8.2", clues: [5, 6, 7, 8].map(qn) }];
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, cats }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachvr", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  await F.setDoc(d("games/s_fl1"), { title: "Flags check", cats, at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "fl1", title: "Flags check", cats: 2, clues: 8, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, cats });
await t0.close();
const room = () => get("teacher/" + uid + "/games/room");
const A1 = await ctx.newPage(); watch(A1, "A");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=fl1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 });
let G = await room(); const code = G.code;
const kids = [];
for (let i = 0; i < names.length; i++) {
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
async function pad(pg) { const box = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); return box.boundingBox(); }
async function realWork(pg) {   // three lines of short marks, like digits and an equals sign
  const bb = await pad(pg);
  for (const row of [80, 150, 220]) for (let k = 0; k < 4; k++) { const x = bb.x + 540 + k * 40, y = bb.y + row; await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 14, y + 22, { steps: 5 }); await pg.mouse.up(); }
}
async function scribble(pg) {   // one tight back-and-forth coil
  const bb = await pad(pg), x = bb.x + 600, y = bb.y + 150;   // right of the problem card (PR #307 layout)
  await pg.mouse.move(x, y); await pg.mouse.down();
  for (let k = 0; k < 14; k++) await pg.mouse.move(x + (k % 2 ? 40 : 0), y + (k % 3) * 6, { steps: 2 });
  await pg.mouse.up();
}
async function answer(i, honest) {
  const pg = kids[i];
  await pg.waitForSelector(".pvdock .pachoice", { timeout: 40000 });
  const qt = await pg.textContent(".pqleft").catch(() => ""); const n = +(/Q(\d+)/.exec(qt || "") || [0, 0])[1];
  const before = await me(i);
  if (honest) { await realWork(pg); await sleep(6000); await pg.locator(".pvdock .pachoice", { has: pg.locator(".pacht", { hasText: new RegExp("^" + 2 * n + "$") }) }).first().click(); }
  else { await scribble(pg); await pg.locator(".pvdock .pachoice").first().click(); }
  await pg.click(".pvdock form.ans button.pbtn.go");
  for (let k = 0; k < 60; k++) { await sleep(500); const m = await me(i); if (m.n > before.n) break;
    if (k % 6 === 5) { const go = pg.locator(".pvdock form.ans button.pbtn.go:visible"); if (await go.count()) { await scribble(pg); await go.first().click().catch(() => {}); } } }   // a slow-down wait: send again
  await sleep(600);
  for (let k = 0; k < 8; k++) {
    const m = await me(i); if (m.qn > before.qn && (await pg.$(".pachoice"))) break;
    const skip = pg.locator("button:has-text('Skip it'):visible, button:has-text('Next question'):visible"); if (await skip.count()) { await skip.first().click(); await sleep(1200); continue; }
    const nx = pg.locator("button.pbtn.go:visible"); if (await nx.count() && !(await pg.$(".pachoice"))) await nx.first().click().catch(() => {});
    await sleep(900);
  }

  return n;
}
const seen = [];
for (let r = 0; r < 7; r++) { seen.push("A" + await answer(0, true)); seen.push("B" + await answer(1, false)); }
console.log("answered", seen.join(" "));
G = await room();
for (const p of Object.values(G.players)) console.log(p.nm, (p.lg || []).map((x) => x.i + ":" + (x.ok ? "✓" : "✗") + " t" + x.t + " tr" + x.tr + " sv" + x.sv + " w" + x.w).join(" | "));
const A = Object.values(G.players).find((p) => p.nm === names[0]), B = Object.values(G.players).find((p) => p.nm === names[1]);
assert.ok(A.lg.length >= 6 && B.lg.length >= 6, "6+ first tries each");
assert.ok(B.lg.every((x) => typeof x.w === "string" && x.sv != null), "pad numbers and seconds came through");
// the same rules the Remote uses
const GF = await import("../../js/guessFlags.js");
const fa = GF.flagFor(GF.fromVault(A.lg, G.qs, true)), fb = GF.flagFor(GF.fromVault(B.lg, G.qs, true));
console.log("Ava flag:", JSON.stringify(fa)); console.log("Ben flag:", JSON.stringify(fb));
assert.equal(fa, null, "the honest student is not flagged"); assert.ok(fb && fb.signs.length >= 2, "the clicker is flagged");
// Remote: chip in the Players list, then the report after the game
await A1.bringToFront(); await sleep(1500);
const chips = await A1.locator(".vrflag").count(); console.log("chips on the Players list:", chips);
assert.equal(chips, 1, "one Check chip, on the clicker");
await A1.locator(".vrpr", { has: A1.locator(".vrflag") }).first().screenshot({ path: OUT + "/1-remote-players-chip.png" });
await A1.screenshot({ path: OUT + "/1b-remote-players.png" });
await A1.click("button.vrendbtn"); await sleep(400); await A1.click("button.vrendbtn"); await sleep(3000);
const rep = A1.locator("button, [role=tab]", { hasText: /^Report$/ }); if (await rep.count()) { await rep.first().click(); await sleep(1200); }
const sect = await A1.locator(".vrflagrow").count(); console.log("report rows:", sect, await A1.locator(".vrflagrow").first().textContent().catch(() => ""));
await A1.locator(".vrflagrow").first().scrollIntoViewIfNeeded(); await sleep(400);
await A1.screenshot({ path: OUT + "/2-remote-report.png" });
assert.equal(sect, 1, "one student in Check these students");
// the board shows nothing of it
const B1 = await ctx.newPage(); watch(B1, "board"); await B1.goto(BASE + "/board.html?emu"); await sleep(6000);
const onBoard = await B1.locator(".vrflag, .vrflagrow").count(); console.log("flags on the board:", onBoard); assert.equal(onBoard, 0);
await B1.screenshot({ path: OUT + "/3-board.png" });
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log("vault raid flags e2e passed");
await browser.close(); process.exit(0);

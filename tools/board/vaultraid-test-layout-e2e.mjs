// Vault Raid in the test layout (Eddie picked mockup A + C's hack screen, Dec 14 2026).
// 3 students (two Chromebooks, one phone) play: the question screen has the game bar, the floating problem, the pad and the
// answer strip; a right answer shows the vaults to pick right there; a guess works from it. Setup copied from
// vaultraid-followup-e2e.mjs. Run: node tools/board/vaultraid-test-layout-e2e.mjs <shots dir>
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
const names = ["Ava A.", "Ben B.", "Cam C."];
const Q = [
  { q: "Solve for x. 4(x − 3) = 2x + 6", a: "x = 9", ch: ["x = 3", "x = 9", "x = 1.5", "x = 6"] },
  { q: "Solve for x. 5x + 2 = 3x − 8", a: "x = −5", ch: ["x = −5", "x = 5", "x = −3", "x = 3"] },
  { q: "Solve for x. 2(x + 4) = 18", a: "x = 5", ch: ["x = 5", "x = 7", "x = 11", "x = 9"] },
  { q: "Solve for x. 6x − 4 = 2x + 12", a: "x = 4", ch: ["x = 2", "x = 4", "x = 8", "x = 16"] },
  { q: "Solve for x. 3(2x − 1) = 4x + 7", a: "x = 5", ch: ["x = 2", "x = 4", "x = 5", "x = 10"] },
  { q: "Solve for x. −2(x − 6) = x", a: "x = 4", ch: ["x = 4", "x = −4", "x = 6", "x = 12"] },
];
const ans = Object.fromEntries(Q.map((x) => [x.q, x.a]));
const cats = [{ n: "8.11", clues: Q.slice(0, 3) }, { n: "8.11", clues: Q.slice(3) }];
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
  await F.setDoc(d("games/s_tl1"), { title: "Week 7 Review", cats, at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "tl1", title: "Week 7 Review", cats: 2, clues: 6, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, cats });
await t0.close();
const room = () => get("teacher/" + uid + "/games/room");
const A1 = await ctx.newPage(); watch(A1, "A");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=tl1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 });
let G = await room(); const code = G.code;
const kids = [], phone = (pw.devices || (pw.default && pw.default.devices) || {})["iPhone 13"];
for (let i = 0; i < 3; i++) {
  const c = await browser.newContext(i === 2 && phone ? { ...phone } : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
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
await A1.click("text=Start the game"); await sleep(3500);
const me = async (i) => { G = await room(); return Object.entries(G.players).find(([, p]) => p.nm === names[i])[1]; };
const box = async (pg, sel) => { const e = await pg.$(sel); return e ? await e.boundingBox() : null; };
const overlap = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
async function work(pg) {
  const bb = await box(pg, "#padhost canvas"), qc = await box(pg, ".pqcard");
  const x0 = qc && qc.x + qc.width + 40 < bb.x + bb.width - 200 ? qc.x + qc.width + 40 : bb.x + 40, y0 = qc && x0 === bb.x + 40 ? bb.y + 30 : bb.y + 60;
  await pg.mouse.move(x0, y0); await pg.mouse.down(); await pg.mouse.move(x0 + 180, y0 + 50, { steps: 12 }); await pg.mouse.up();
  await pg.mouse.move(x0, y0 + 80); await pg.mouse.down(); await pg.mouse.move(x0 + 150, y0 + 120, { steps: 12 }); await pg.mouse.up();
}
async function submit(i, right) {
  const pg = kids[i];
  await pg.waitForSelector(".pvdock .pachoice", { timeout: 20000 }); await sleep(900);
  const qt = (await pg.textContent(".pqcard .pq")).trim();
  const key = Object.keys(ans).find((k) => qt.includes(k.slice(-10))); assert.ok(key, "known question: " + qt);
  const want = right ? ans[key] : Q.find((x) => x.q === key).ch.find((c) => c !== ans[key]);
  await work(pg);
  const before = await me(i);
  await pg.locator(".pvdock .pachoice", { has: pg.locator(".pacht", { hasText: new RegExp("^" + want.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$") }) }).first().click();
  await pg.click(".pvdock form.ans button.pbtn.go");
  let after = null; for (let k = 0; k < 30; k++) { await sleep(500); after = await me(i); if (after.sa > before.sa && after.fb) break; }
  await sleep(1200);
  return key;
}
// 1. The question screen on a Chromebook
const k0 = kids[0];
await k0.waitForSelector(".pcard.vrq .pqcard", { timeout: 20000 }); await sleep(1200);
assert.ok(await k0.evaluate(() => document.body.classList.contains("vrgame")), "game bar on");
assert.ok(await k0.$("#phtools .pqtools"), "game buttons in the bar");
const qcB = await box(k0, ".pqcard"), padB = await box(k0, "#padhost"), dockB = await box(k0, ".pvdock"), railB = await box(k0, "#padrail");
console.log("card", qcB, "pad", padB, "dock", dockB, "rail", railB);
assert.ok(qcB.x >= padB.x && qcB.y >= padB.y && qcB.width < padB.width * 0.5, "problem floats over the pad's top left");
assert.ok(dockB.y >= padB.y + padB.height - 1, "answer strip under the pad");
assert.ok(!overlap(qcB, railB), "pen bar clear of the problem");
assert.ok(railB.width > railB.height, "pen bar runs across");
const nch = await k0.$$eval(".pvdock .pachoice", (a) => new Set(a.map((e) => Math.round(e.getBoundingClientRect().top))).size); assert.equal(nch, 1, "four short choices in one row");
await work(k0); await sleep(300);
await k0.screenshot({ path: OUT + "/1-question-chromebook.png" });
// Hide folds the problem to one line
await k0.click(".pvfold"); await sleep(300);
const folded = await box(k0, ".pqcard"); assert.ok(folded.height < 95 && !(await k0.isVisible(".pqcard .pq")), "folded card is one line"); await k0.screenshot({ path: OUT + "/2-problem-folded.png" });
await k0.click(".pvfold"); await sleep(300);
// 2. A miss: second chance (a white card, as before)
await submit(0, false);
await k0.screenshot({ path: OUT + "/3-miss.png" });
for (let k = 0; k < 4 && !(await k0.$(".pvdock .pachoice")); k++) { const b = k0.locator("button:has-text('Try again'), button:has-text('Try it with this step'), button:has-text('Back to my work'), button:has-text('Next question')").first(); if (await b.count()) await b.click(); await sleep(1200); }
// the second try, right (half coins, no hack), then on to a fresh question
await submit(0, true); await k0.screenshot({ path: OUT + "/3b-second-try-right.png" });
for (let k = 0; k < 4 && !(await k0.$(".pvdock .pachoice")); k++) { const b = k0.locator("button:has-text('Next question')").first(); if (await b.count()) await b.click(); await sleep(1200); }
// 3. A right answer: the game moment, vaults right there
await submit(0, true);
await k0.waitForSelector(".pcard.pwinmoment", { timeout: 15000 }); await sleep(1500);
assert.ok(await k0.$(".pcard.pwinmoment .pvpick"), "Pick a vault on the Right! screen");
const nT = await k0.$$eval(".pcard.pwinmoment .ptarget", (a) => a.length); assert.equal(nT, 2, "two classmates' vaults");
assert.equal(await k0.locator(".pcard.pwinmoment button:has-text('Hack a vault')").count(), 0, "no extra Hack button when the vaults are shown");
await k0.screenshot({ path: OUT + "/4-right-pick-a-vault.png", fullPage: true });
// 4. Pick one and guess
await k0.locator(".pcard.pwinmoment .ptarget").first().click(); await sleep(800);
assert.ok(await k0.$(".pcard.pheist .pslots"), "guess screen");
for (const d of ["4", "1", "7"]) await k0.click(".pkey:text-is('" + d + "')");
await k0.screenshot({ path: OUT + "/5-guess.png", fullPage: true });
const h0 = (await me(0)).h;
await k0.click("button:has-text('Try it')"); await sleep(3000);
assert.equal((await me(0)).h, h0 - 1, "the guess used a hack");
await k0.screenshot({ path: OUT + "/6-after-guess.png", fullPage: true });
await k0.click("button:has-text('Back to questions')"); await sleep(1500);
await k0.waitForSelector(".pcard.vrq .pvdock .pachoice", { timeout: 15000 });
// 5. The phone
const k2 = kids[2];
await k2.waitForSelector(".pcard.vrq .pqcard", { timeout: 20000 }); await sleep(1200);
const p = { qc: await box(k2, ".pqcard"), pad: await box(k2, "#padhost"), dock: await box(k2, ".pvdock"), bar: await box(k2, ".pbar") };
console.log("phone", JSON.stringify(p));
await k2.screenshot({ path: OUT + "/7a-phone-first.png" });
assert.ok(p.qc.y + p.qc.height <= p.pad.y + 1 && p.pad.y + p.pad.height <= p.dock.y + 1, "phone stacks problem, pad, answer");
assert.ok(p.dock.y + p.dock.height <= 845, "answer strip on screen");
assert.ok(p.pad.height >= 150, "pad keeps room");
await work(k2); await k2.screenshot({ path: OUT + "/7-question-phone.png" });
await submit(2, true); await k2.waitForSelector(".pcard.pwinmoment", { timeout: 15000 }); await sleep(1200);
await k2.screenshot({ path: OUT + "/8-right-phone.png", fullPage: true });
// 6. Ben on a Chromebook keeps playing through it all
await submit(1, true); await kids[1].screenshot({ path: OUT + "/9-ben-right.png" });
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log("vault raid test layout e2e passed");
await browser.close(); process.exit(0);

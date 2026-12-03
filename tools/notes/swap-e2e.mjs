// Swap a problem in Live notes, and This week's standards (Dec 3, 2026, Eddie: "I want to change up some of the problems...
// rather than scrolling ... looking for the right standards in the middle of class"). Emulators, Week 5 8th Monday:
//  1. after Bellringer 1 goes out (7.9), the Now tab shows "Swap this problem · 7.9" with Easier, Another, Harder
//  2. Easier shows an on-ramp 7.9 problem as Up next; Another swaps in a different one; Send now sends it to every Chromebook
//  3. once one student is right, "Only the 1 not yet" sends a new problem only to the student who isn't
//  4. Send > This week lists the week's standards, today's (7.9, 8.11, 8.25) first; a level tap fills Up next
// BEFORE=1 only takes pictures (for the version without the swap). W and HT set the window. Run: node tools/notes/swap-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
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
const ctx = await browser.newContext({ viewport: { width: +(process.env.W||1366), height: +(process.env.HT||768) } });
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
const BEFORE = !!process.env.BEFORE, shot = (pg, name) => pg.screenshot({ path: OUT + "/" + name + ".png" });
const R = await ctx.newPage(); watch(R, "remote");
// the same picks every run (SEED changes them)
await R.addInitScript((seed) => { let t = seed >>> 0; Math.random = () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }, +(process.env.SEED || 7));
await R.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=mon&screen=notes&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2500);
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await sleep(300); }   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen"); await R.click("text=Start live notes for 1st period");
let code = ""; for (let i = 0; i < 40 && !code; i++) { await sleep(500); const g = await get("teacher/" + uid + "/games/notes"); code = g && g.code; }
const kidPage = async (i) => {
  const kc = await browser.newContext({ viewport: { width: 1366, height: 657 } });
  await kc.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  const k = await kc.newPage(); watch(k, "kid" + i); await k.goto(BASE + "/follow.html?emu&code=" + code);
  await k.waitForSelector(".pname", { timeout: 30000 }); await k.locator(".pname").nth(i).click(); await k.waitForSelector(".lnfollow", { timeout: 20000 }); return k;
};
const kids = [await kidPage(0), await kidPage(1)];
await R.bringToFront(); await sleep(1500);
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.waitForSelector(".lnday", { timeout: 20000 });
await R.locator(".lnday .lnbankrow:has-text('Bellringer 1')").click(); await sleep(1500);
const ci = async () => { const n = await get("teacher/" + uid + "/games/notes"); return n.ci || null; };
const c1 = await ci(); console.log("sent:", c1.n, c1.q, "| key", c1.a);
assert.ok(/3x \+ 7 = 22/.test(c1.q), "Bellringer 1 went out");
if (!R.isVisible) {}
await R.click(".lntab:has-text('Now')").catch(() => {}); await sleep(2500);
await shot(R, "remote-now");
if (BEFORE) { await R.click(".lntab:has-text('Send')"); await sleep(600); await shot(R, "remote-send"); console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); await browser.close(); process.exit(0); }
await R.waitForSelector(".lnswap", { timeout: 20000 });
const head = await R.textContent(".lnswaph"); console.log("swap row:", head);
assert.ok(/Swap this problem · 7\.9/.test(head), "the swap row names 7.9");
const btns = await R.$$eval(".lnswapb", (b) => b.map((x) => x.textContent.trim() + (x.disabled ? " (off)" : "")));
console.log("swap buttons:", btns.join(" | "));
// Easier
await R.locator(".lnswapb:has-text('Easier')").click(); await sleep(500);
const up = async () => R.evaluate(() => { const b = document.querySelector(".lnupnext"); return b ? { chip: b.querySelector(".lnlvlchip").textContent, q: b.querySelector(".gpq").textContent, key: b.querySelectorAll("small")[1].textContent, btns: [...b.querySelectorAll(".lnupbtns button")].map((x) => x.textContent) } : null; });
const u1 = await up(); console.log("up next:", JSON.stringify(u1));
assert.ok(u1 && /On-ramp · 7\.9/.test(u1.chip) && u1.q.length > 3, "Easier shows an on-ramp 7.9 problem");
assert.ok(u1.q.replace(/\s+/g, "") !== c1.q.replace(/\s+/g, ""), "never the problem that is already out");
assert.ok(await R.locator(".lnswapb.on:has-text('Easier')").count() === 1 && await R.locator(".lnswapb.on").count() === 1, "only Easier is lit");
await shot(R, "remote-upnext");
await R.locator(".lnupnext .lnupbtns button:has-text('Another')").click(); await sleep(400);
const u2 = await up(); console.log("another:", u2.q);
assert.ok(u2.q !== u1.q && /On-ramp/.test(u2.chip), "Another swaps in a different on-ramp problem");
await R.locator(".lnupnext button:has-text('Send now')").click(); await sleep(2000);
const c2 = await ci(); console.log("swapped in:", c2.n, c2.q, "| key", c2.a, "| id", c2.id);
assert.ok(c2.n === c1.n + 1 && /^7\.9/.test(c2.id) && !c2.to, "the swapped problem went to everyone with its bank id");
assert.equal(await R.locator(".lnupnext").count(), 0, "Up next clears after sending");
await kids[0].waitForFunction((n) => { const c = document.querySelector(".pchip"); return !!c && c.textContent.trim() === "Check-in " + n; }, c2.n, { timeout: 15000 }); await sleep(1200);
await shot(kids[0], "kid-swapped");
// kid 0 answers right; kid 1 waits
{ const pg = kids[0]; const cv = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); if (cv) { const bb = await cv.boundingBox();
  await pg.mouse.move(bb.x + bb.width / 2 - 80, bb.y + 80); await pg.mouse.down(); await pg.mouse.move(bb.x + bb.width / 2 + 80, bb.y + 160, { steps: 8 }); await pg.mouse.up(); }
  const inp = pg.locator("main input:visible").first(); await inp.fill(String(c2.a).replace(/\$/g, "")); await pg.click("#goBtn"); await sleep(800); await shot(pg, "kid-answered"); }
await sleep(3500);
const r0 = (await ci()).res || {}; console.log("results:", JSON.stringify(Object.values(r0)));
assert.ok(Object.values(r0).some((r) => r.ok === true), "the first student is right");
await R.locator(".lnswapb:has-text('Harder')").click(); await sleep(500);
const u3 = await up(); console.log("harder up next:", JSON.stringify(u3));
assert.ok(/On level · 7\.9/.test(u3.chip), "Harder from an on-ramp problem is on level");
assert.ok(u3.btns.some((t) => /Only the 1 not yet/.test(t)), "offers sending only to the one not yet");
await shot(R, "remote-not-yet");
await R.locator(".lnupnext button:has-text('Only the 1 not yet')").click(); await sleep(2000);
const c3 = await ci(); console.log("follow-up:", c3.n, "to", JSON.stringify(c3.to), "again", c3.again);
assert.ok(c3.to && c3.to.length === 1 && c3.again === c2.n, "the follow-up went to one student");
// This week
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.click(".lnways .lnsegb:has-text('This week')"); await sleep(1000);
const wk = await R.$$eval(".lnwkstd", (s) => s.map((x) => x.querySelector(".lnwkt").textContent.replace(/\s+/g, " ").trim()));
console.log("this week:", wk.join(" | "));
const today = wk.slice(0, 3); assert.ok(today.every((t) => /Today/.test(t)) && ["7.9", "8.11", "8.25"].every((c) => today.some((t) => t.startsWith(c))) && !/Today/.test(wk[3] || ""), "This week lists today's 7.9, 8.11 and 8.25 first, then the rest of the week");
await R.locator(".lnwkstd").filter({ hasText: "8.11" }).locator(".lnswapb:has-text('Harder')").click(); await sleep(500);
const u4 = await up(); console.log("week pick:", JSON.stringify(u4));
assert.ok(u4 && /Stretch · 8\.11/.test(u4.chip), "a level tap fills Up next from that standard");
await shot(R, "remote-week");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

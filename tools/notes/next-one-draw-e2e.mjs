// Student Live notes screens: one redraw per Next (Dec 7, 2026, Eddie: "their screen glitches when there is an update like a student
// submits an answer or I change to the next slide"). Emulators, Week 5 8th Monday, Remote + board + 3 real student pages, Send on Next on.
// Before: Next onto a problem slide wrote the notes card first and the check-in ~1 s later, so every page drew the card, then the
// check-in popped over it. Now both go in one write. Checks:
//  1. Next onto a problem: each student's page redraws once, straight to the check-in (never the notes card first)
//  2. Next to reveal the answer: no redraw
//  3. one student submits: classmates' pages don't change
// Run: node tools/notes/next-one-draw-e2e.mjs <shots dir>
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
  const SL = await import("/js/slides.js"), NF = await import("/js/notesFrames.js"), W = (await import("/data/week5.js")).default, L = W.classes["8th"];
  const deck = { v: 1, slides: SL.fromPlan(L, 0, NF.notesFrames(L.days[0])) };
  await F.setDoc(d("slides/week5|8th|0"), deck);
  await F.setDoc(d("slides/index"), { v: 1, n: { "week5|8th|0": deck.slides.length }, off: {} });
  return u;
}, { names });
await t0.close();
const W = +(process.env.W || 1366);
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=mon&screen=deck&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2500);
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await sleep(300); }   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen"); await R.click("text=Start live notes for 1st period");
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.waitForSelector(".lnday", { timeout: 20000 });
const code = (await get("teacher/" + uid + "/games/notes")).code;
const kc = await browser.newContext({ viewport: { width: 1366, height: 768 } });
await kc.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });

const kids = [];
for (let i = 0; i < 3; i++) { const kx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await kx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); }); const k = await kx.newPage(); watch(k, "kid" + i); await k.goto(BASE + "/follow.html?emu&code=" + code); await k.waitForSelector(".pname", { timeout: 30000 }); await k.locator(".pname").nth(i).click(); await k.waitForSelector(".lnfollow", { timeout: 20000 }); kids.push(k); }
const instr = async (k) => k.evaluate(() => { window.__ev = []; const t0 = performance.now();
  new MutationObserver((ms) => { for (const m of ms) { const tg = m.target.id || m.target.className; window.__ev.push(Math.round(performance.now() - t0) + " " + m.type + " " + String(tg).slice(0, 30) + " +" + m.addedNodes.length + " -" + m.removedNodes.length); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "style"] }); });
const dump = async (label) => { const out = []; for (let i = 0; i < kids.length; i++) { const ev = await kids[i].evaluate(() => { const e = window.__ev; window.__ev = []; return e; }); const mains = ev.filter((e) => / childList main \+1/.test(e)).length, follow = ev.some((e) => /lnfollow/.test(e)); console.log("  kid" + i, label, "| page redraws", mains, "| notes card drawn", follow); out.push({ mains, follow, n: ev.length }); } return out; };
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu"); await sleep(5000);
const press = async (key) => { await B.bringToFront(); await B.keyboard.press(key); await sleep(3500); };
for (const k of kids) await instr(k);
await sleep(2000); await dump("idle");
for (let s = 0; s < 4; s++) { await press("ArrowRight"); const g = await get("teacher/" + uid + "/games/notes"); console.log("NEXT", s, "ci", g.ci && g.ci.n, g.ci && g.ci.q); const d = await dump("after next");
  if (s % 2 === 0) assert.ok(d.every((x) => x.mains === 1 && !x.follow), "Next onto a problem: one redraw, straight to the check-in");
  else assert.ok(d.every((x) => x.mains === 0), "Next to the answer: no redraw"); }
// kid 2 answers, if a check-in is up
const k2 = kids[2]; const vis = await k2.locator("#goBtn").count();
console.log("kid2 has check-in:", vis);
if (vis) { { const cv = await k2.$("#padhost canvas:last-of-type") || await k2.$("#padhost canvas"); const bb = await cv.boundingBox(); await k2.mouse.move(bb.x + bb.width / 2 - 80, bb.y + 80); await k2.mouse.down(); await k2.mouse.move(bb.x + bb.width / 2 + 80, bb.y + 160, { steps: 8 }); await k2.mouse.up(); }
  const inp = k2.locator("main input:visible").first(); if (await inp.count()) await inp.fill("5"); await k2.click("#goBtn"); await sleep(1000); console.log("kid2 note:", await k2.textContent("main")); await sleep(2500); const d = await dump("after kid2 answer"); assert.ok(d[0].n === 0 && d[1].n === 0, "classmates' pages don't change when one student submits"); assert.ok(/Sent!/.test(await k2.textContent("main")), "the student's own page says Sent"); }
else assert.fail("the check-in reached the student");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); console.log("PASS");
await browser.close();

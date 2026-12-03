// Every problem slide plays as the whiteboard (Dec 2, 2026, Eddie on the Promethean: "when I hit next ... it shows the slide with
// the problem without the whiteboard, but if I go back the whiteboard shows up ... the slides [should] automatically [show] the
// whiteboard"). Emulators: Week 5 8th TUESDAY's lesson gets slides made from MONDAY's plan, so none of them match the plan word
// for word (as after a plan changes). On the projected board, Next and Back through them: every slide but Today is the whiteboard
// with the slide's own problem on the card, both ways; the answer shows on its step. With live notes running, Send on Next sends
// a bellringer slide's own problem and key.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/slide-whiteboard-e2e.mjs <shots dir>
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
  await F.setDoc(d("slides/week5|8th|1"), deck);
  await F.setDoc(d("slides/index"), { v: 1, n: { "week5|8th|1": deck.slides.length }, off: {} });
  return u;
}, { names });
await t0.close();
const W = +(process.env.W || 1366);
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=tue&screen=deck&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2500);
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await sleep(300); }   // the Remote's Class tab (Dec 3)
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu"); await sleep(5000);
const look = () => B.evaluate(() => ({ cv: !!document.getElementById("cv"), card: (document.querySelector("#wbcard .wbclabel") || {}).textContent || "", q: ((document.querySelector("#wbcard .wbq") || {}).textContent || "").slice(0, 50), ans: ((document.querySelector("#wbcard .wbans") || {}).textContent || ""), plain: !!document.querySelector(".deckx .deckhost") }));
const st = async () => { const s = await get("teacher/" + uid + "/board/state"); return s.slide + "." + s.sstep; };
const press = async (key) => { await B.bringToFront(); await B.keyboard.press(key); await sleep(1500); };
const seen = [];
let l = await look(); console.log(await st(), JSON.stringify(l)); assert.ok(l.plain && !l.card, "Today stays a slide");
for (let i = 0; i < 16; i++) { await press("ArrowRight"); l = await look(); const s = await st(); seen.push([s, l]); console.log("next", s, JSON.stringify(l)); assert.ok(l.cv && l.card && !l.plain, "slide " + s + " plays as the whiteboard going forward"); }
await B.screenshot({ path: OUT + "/board-slide-whiteboard.png" });
for (let i = 0; i < 16; i++) { await press("ArrowLeft"); l = await look(); const s = await st(); if (s === "0.0") break; console.log("back", s, JSON.stringify(l)); assert.ok(l.cv && l.card && !l.plain, "slide " + s + " plays as the whiteboard going back"); }
// a bellringer slide: the answer is hidden on landing, shown on its step
const b1 = seen.find(([s, x]) => s === "1.0"), b1a = seen.find(([s, x]) => s === "1.1");
assert.ok(b1 && /3x \+ 7 = 22/.test(b1[1].q) && !b1[1].ans && b1a && /x = 5/.test(b1a[1].ans), "answer on its step");
// live notes: Send on Next sends the slide's own problem
await R.bringToFront(); await R.click("#notesOpen"); await R.click("text=Start live notes for 1st period"); await R.waitForSelector(".lntabs", { timeout: 20000 });
await patch("teacher/" + uid + "/board/state", { slide: 0, sstep: 0 }); await sleep(2000);
await press("ArrowRight"); await sleep(2500);
const n = await get("teacher/" + uid + "/games/notes"); console.log("live notes ci:", JSON.stringify(n.ci && { q: n.ci.q, a: n.ci.a }));
assert.ok(n.ci && /3x \+ 7 = 22/.test(n.ci.q) && n.ci.a === "x = 5", "Send on Next sends the slide's problem and key");
await B.screenshot({ path: OUT + "/board-slide-live.png" });
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

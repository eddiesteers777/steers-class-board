// Fill in the blanks in Live notes (Dec 3, 2026, Eddie: "Yes" to students typing the missing word on the notes card). Emulators, Week 5 8th Monday:
//  1. the board on Vocabulary 4 of 4 (three blanks): the room says 3 blanks and never has the words; each Chromebook gets 3 boxes
//  2. Check marks each box right or not; a near miss in spelling counts and shows the spelling; right ones stay while the rest get fixed
//  3. the Remote counts who checked, who got every blank, first tries, each word, and who is still fixing; the board shows no names
//  4. leaving the card and coming back keeps their answers; once the board shows the words, the boxes go and each sees how they did
// W/HT set the Remote window, KW/KH the student's. Run: node tools/notes/fill-e2e.mjs <shots dir>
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
const names = ["Ava R.", "Ben T.", "Cal M.", "Dee P."];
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
  const kc = await browser.newContext({ viewport: { width: +(process.env.KW||1366), height: +(process.env.KH||657) } });
  await kc.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  const k = await kc.newPage(); watch(k, "kid" + i); await k.goto(BASE + "/follow.html?emu&code=" + code);
  await k.waitForSelector(".pname", { timeout: 30000 }); await k.locator(".pname").nth(i).click(); await k.waitForSelector(".lnfollow", { timeout: 20000 }); return k;
};
const kids = [await kidPage(0), await kidPage(1), await kidPage(2)];
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu"); await sleep(5000);
await R.bringToFront(); await sleep(1200);

const setBoard = async (st) => { await patch("teacher/" + uid + "/board/state", Object.assign({ screen: "notes", note: 7, step: 0, show: false, at: Date.now() }, st)); await sleep(2500); };
await setBoard({ note: 7 });
await R.bringToFront(); await R.click(".lntab:has-text('Check-in')").catch(() => {}); await sleep(1500);
const room = async () => get("rooms/" + code);
let rm = await room(); console.log("room now:", JSON.stringify(rm.now));
if (BEFORE) {
  for (const k of kids) await k.waitForSelector(".lncard", { timeout: 15000 });
  await kids[0].bringToFront(); await shot(kids[0], "kid"); await R.bringToFront(); await shot(R, "remote"); await B.bringToFront(); await sleep(800); await shot(B, "board");
  console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); await browser.close(); process.exit(0);
}
assert.ok(rm.now && rm.now.f && rm.now.f.n === 3 && rm.now.f.sh === 0, "the room says the card has 3 blanks");
assert.ok(!/acute|obtuse|"right"/.test(JSON.stringify(rm)), "the room never has the words");
for (const k of kids) await k.waitForSelector(".lnblank", { timeout: 15000 });
assert.equal(await kids[0].locator(".lnblank").count(), 3, "three typing boxes");
await kids[0].bringToFront(); await shot(kids[0], "kid-blank");
const fill = async (k, words, enter) => { const b = k.locator(".lnblank"); for (let i = 0; i < words.length; i++) if (words[i] != null && !(await b.nth(i).getAttribute("readonly") != null)) await b.nth(i).fill(words[i]); if (enter) { await b.nth(words.length - 1).press("Enter"); } else await k.click(".lnfillgo"); await sleep(2500); };
const state = (k) => k.evaluate(() => ({ cls: [...document.querySelectorAll(".lnblank")].map((b) => b.className.replace("lnblank", "").trim() || "-"), msg: (document.querySelector(".lnfillmsg") || {}).textContent, sp: (document.querySelector(".lnfillsp") || {}).textContent || "", err: (document.querySelector("#pnote") || {}).textContent || "" }));
// kid 0: all three right, with Enter
await fill(kids[0], ["Acute", "right", "obtuse"], true);
let s0 = await state(kids[0]); console.log("kid0:", JSON.stringify(s0));
assert.deepEqual(s0.cls, ["ok", "ok", "ok"]); assert.equal(s0.msg, "All 3 right!");
await shot(kids[0], "kid-all-right");
// kid 1: one wrong, one misspelled
await fill(kids[1], ["acute", "left", "obtuce"]);
let s1 = await state(kids[1]); console.log("kid1:", JSON.stringify(s1));
assert.deepEqual(s1.cls, ["ok", "no", "ok"]); assert.ok(/2 of 3 right/.test(s1.msg) && /obtuse/.test(s1.sp), "2 of 3, with the spelling");
await kids[1].bringToFront(); await shot(kids[1], "kid-fix");
// kid 2: nothing typed, then one word
await kids[2].click(".lnfillgo"); await sleep(500);
let s2 = await state(kids[2]); console.log("kid2 empty:", JSON.stringify(s2)); assert.ok(/Type in at least one blank/.test(s2.err));
await fill(kids[2], ["acute"]);
s2 = await state(kids[2]); console.log("kid2:", JSON.stringify(s2)); assert.deepEqual(s2.cls, ["ok", "empty", "empty"]);
// Remote while kid 1 is still fixing
await R.bringToFront(); await sleep(1500);
const rf = await R.textContent(".lnfill"); console.log("remote:", rf.replace(/\s+/g, " "));
assert.ok(/3 of 3\s*checked/.test(rf) && /1\s*got every blank/.test(rf) && /1\s*on the first try/.test(rf) && /Still fixing: Ben T\., Cal M\./.test(rf), "the Remote counts");
await shot(R, "remote-fill");
// kid 1 fixes the red one: the right ones stay put
await fill(kids[1], [null, "right", null]);
s1 = await state(kids[1]); console.log("kid1 again:", JSON.stringify(s1)); assert.deepEqual(s1.cls, ["ok", "ok", "ok"]);
await R.bringToFront(); await sleep(1500);
const rf2 = await R.textContent(".lnfill"); console.log("remote:", rf2.replace(/\s+/g, " ")); assert.ok(/2\s*got every blank/.test(rf2) && /1\s*on the first try/.test(rf2));
// the board shows nothing of theirs
await B.bringToFront(); await sleep(800); const bt = await B.textContent("body");
assert.ok(!names.some((n) => bt.includes(n)), "no names on the board"); await shot(B, "board");
// away and back: the next card has its own box; coming back keeps their answers
await setBoard({ note: 6 }); await kids[0].waitForSelector(".lnblank", { timeout: 10000 }); await sleep(800);
let s0b = await state(kids[0]); console.log("kid0 on Vocab 3:", JSON.stringify(s0b)); assert.deepEqual(s0b.cls, ["-"]);
await setBoard({ note: 7 }); await sleep(1500);
s0b = await state(kids[0]); console.log("kid0 back:", JSON.stringify(s0b)); assert.deepEqual(s0b.cls, ["ok", "ok", "ok"]);
// the board shows the words: boxes go, each student sees how they did
await setBoard({ note: 7, show: true }); await sleep(1500);
rm = await room(); assert.equal(rm.now.f.sh, 1);
for (const [i, want] of [[1, /You got all 3\./], [2, /You got 1 of 3\./]]) {
  await kids[i].waitForFunction(() => !document.querySelector(".lnblank"), null, { timeout: 10000 });
  const t = await kids[i].textContent(".lncard"); console.log("kid" + i + " shown:", t.replace(/\s+/g, " ")); assert.ok(want.test(t) && /obtuse/.test(t));
}
await kids[2].bringToFront(); await shot(kids[2], "kid-shown");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

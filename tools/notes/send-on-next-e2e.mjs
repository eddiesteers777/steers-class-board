// Send on Next in Live notes (Dec 2, 2026, Eddie: "have it just go to the next problem when I hit next on my Promethean board
// or my Chromebook on the Remote. It still needs to let me push panels like calculators"). Emulators, Week 5 8th Monday with
// slides made from the plan: live notes running on the Remote, a student joined, Next pressed on the projected board.
//  1. landing on the Bellringer 1 slide sends it (with its key); revealing its answer doesn't resend
//  2. Next to Bellringer 2 sends that; Back to Bellringer 1 doesn't send it again
//  3. a calculator sent on its own stays beside the next problem Next sends
//  4. with the switch off, Next sends nothing
//  5. on the Guided Notes screen, Next onto a warm-up sends it
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/send-on-next-e2e.mjs <shots dir>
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
const kid = await kc.newPage(); watch(kid, "kid"); await kid.goto(BASE + "/follow.html?emu&code=" + code); await kid.waitForSelector(".pname", { timeout: 30000 }); await kid.locator(".pname").first().click(); await kid.waitForSelector(".lnfollow", { timeout: 20000 });
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu"); await sleep(5000);
const ci = async () => { const n = await get("teacher/" + uid + "/games/notes"); return n.ci ? { n: n.ci.n, q: n.ci.q, a: n.ci.a, open: n.ci.open, tool: n.ci.tool } : null; };
const press = async (key) => { await B.bringToFront(); await B.keyboard.press(key); await sleep(3500); };
const st = async () => { const s = await get("teacher/" + uid + "/board/state"); return "slide " + s.slide + " sstep " + s.sstep; };
console.log("start", await st(), JSON.stringify(await ci()));
assert.equal(await ci(), null, "nothing sent on the Today slide");
await press("ArrowRight"); const c1 = await ci(); console.log("next ->", await st(), JSON.stringify(c1));
assert.ok(c1 && c1.n === 1 && /3x \+ 7 = 22/.test(c1.q) && c1.a === "x = 5" && c1.open, "Bellringer 1 sent with its key");
await kid.waitForSelector(".pq", { timeout: 15000 }); console.log("kid sees:", await kid.textContent(".pq"));
await kid.screenshot({ path: OUT + "/kid-after-next.png" });
await press("ArrowRight"); console.log("reveal ->", await st(), JSON.stringify(await ci()));
assert.equal((await ci()).n, 1, "revealing the answer doesn't resend");
await press("ArrowRight"); const c2 = await ci(); console.log("next ->", await st(), JSON.stringify(c2));
assert.ok(c2.n === 2 && /2\(x − 4\) = 10/.test(c2.q), "Bellringer 2 sent");
await press("ArrowLeft"); await press("ArrowLeft"); const c3 = await ci(); console.log("back x2 ->", await st(), JSON.stringify(c3));
assert.equal(c3.n, 2, "Back doesn't send Bellringer 1 again");
// a calculator on its own, then Next: the problem comes with the calculator
await R.bringToFront(); await R.selectOption(".lntoolrow select.lntool, select.lntool", "calc").catch(() => {});
// send the calculator by itself from a clear draft: close the open check-in first
await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(800);
await R.click(".lntab:has-text('Send')"); await sleep(300); await R.click(".lnways .lnsegb:has-text('Type one')"); await sleep(300); await R.fill("textarea.lnq", "x"); await R.fill("textarea.lnq", ""); await R.selectOption("select.lntool", "calc"); await R.click("text=Send the basic calculator to explore"); await sleep(1500);
console.log("tool ->", JSON.stringify(await ci()));
await press("ArrowRight"); await press("ArrowRight"); await press("ArrowRight"); await press("ArrowRight"); const c4 = await ci(); console.log("next x4 ->", await st(), JSON.stringify(c4));
assert.ok(c4.q && c4.tool === "calc", "the problem Next sends keeps the calculator beside it");
await B.screenshot({ path: OUT + "/board-after-next.png" });
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-send-on-next.png" });
// switch off
await R.bringToFront(); await R.click(".lntab:has-text('Class')"); await sleep(300); await R.click("text=Send each problem when I press Next"); await sleep(1000);
const before = (await ci()).n; await press("ArrowRight"); await press("ArrowRight"); await press("ArrowRight");
const c5 = await ci(); console.log("switch off, next x3 ->", await st(), JSON.stringify(c5));
assert.equal(c5.n, before, "nothing sent with the switch off");
// 5. the Guided Notes screen (no slides): switch back on, go to the notes, Next onto Warm-up 1 sends it
await R.bringToFront(); await R.click("text=Send each problem when I press Next"); await sleep(800);
await patch("teacher/" + uid + "/board/state", { screen: "notes", note: 0, step: 0, show: false }); await sleep(2500);
await press("ArrowRight"); const c6 = await ci(); console.log("notes next ->", JSON.stringify(c6));
assert.ok(c6.n === 5 && /2x \+ 10 = 50/.test(c6.q) && c6.a === "x = 20", "Warm-up 1 sent from the Guided Notes screen");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

// "What's the next line?" in Live notes (Dec 3, 2026, Eddie: make live notes more hands-on for the kids). Emulators, Week 5 8th Monday:
//  1. Send > Vote > The next step lists this week's standards with worked steps to stop on; a level tap shows the problem,
//     the work so far and four lines in Up next (one is the key)
//  2. Start the vote: every Chromebook gets the problem, the work so far and the four lines; the room never has the key or the move
//  3. students vote and say how sure; the board shows the work and live bars with no names; the Remote shows the move
//  4. "Show the right line and the move" marks the key and shows the move on the board; Another keeps it a next-step vote; Close shows results
// W/HT set the Remote window, KW/KH the student's. Run: node tools/notes/predict-e2e.mjs <shots dir>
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
const ci = async () => { const n = await get("teacher/" + uid + "/games/notes"); return n.ci || null; };
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.waitForSelector(".lnways", { timeout: 20000 }); await sleep(800);
if (BEFORE) {   // the live version: Send > Vote has no "next step"; pictures of the Vote way, its Up next, the board and a Chromebook
  await R.click(".lnways .lnsegb:has-text('Vote')"); await sleep(1200); await shot(R, "remote-vote-tab");
  await R.locator(".lnwkstd .lnswapb:not([disabled])").first().click(); await sleep(1200); await R.locator(".lnupnext").scrollIntoViewIfNeeded(); await shot(R, "remote-vote-upnext");
  await B.bringToFront(); await shot(B, "board"); await kids[0].bringToFront(); await shot(kids[0], "kid");
  console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); await browser.close(); process.exit(0);
}
await R.click(".lnways .lnsegb:has-text('Vote')"); await sleep(1000);
const kinds = await R.$$eval(".lnvkind .lnsegb", (b) => b.map((x) => x.textContent.trim())); console.log("kinds:", kinds.join(" | "));
assert.deepEqual(kinds, ["The answer", "The next step"]);
await R.click(".lnvkind .lnsegb:has-text('The next step')"); await sleep(400);
await R.waitForSelector(".lnwkstd", { timeout: 20000 }); await sleep(600);
const wk = await R.$$eval(".lnwkstd", (s) => s.map((x) => x.querySelector(".lnwkt").textContent.replace(/\s+/g, " ").trim() + " [" + [...x.querySelectorAll(".lnswapb")].map((b) => b.textContent + (b.disabled ? " off" : "")).join(", ") + "]"));
console.log("next-step standards:\n  " + wk.join("\n  "));
assert.ok(wk.length >= 1, "at least one of this week's standards has worked steps to stop on");
await shot(R, "remote-next-tab");
await R.locator(".lnwkstd .lnswapb:not([disabled])").first().click(); await sleep(1200);
await R.waitForSelector(".lnupnext", { timeout: 10000 });
const up = await R.evaluate(() => { const b = document.querySelector(".lnupnext"); return b ? { q: b.querySelector(".gpq").textContent, work: [...b.querySelectorAll(".lnsofar .lnwl")].map((x) => x.textContent), ch: [...b.querySelectorAll(".lnupc")].map((x) => x.textContent), btns: [...b.querySelectorAll(".lnupbtns button")].map((x) => x.textContent) } : null; });
console.log("up next:", JSON.stringify(up));
assert.ok(up && up.work.length >= 1, "Up next shows the work so far");
assert.ok(up.ch.length === 4 && up.ch.filter((c) => /Key$/.test(c)).length === 1, "Up next lists four lines with one key");
assert.ok(up.btns.includes("Start the vote"), "the button says Start the vote");
await R.locator(".lnupnext").scrollIntoViewIfNeeded(); await shot(R, "remote-next-upnext");
await R.locator(".lnupnext button:has-text('Start the vote')").click(); await sleep(2000);
const c1 = await ci(); console.log("vote:", c1.n, c1.q, "| work", JSON.stringify(c1.ws), "| choices", JSON.stringify(c1.ch), "| key", c1.ak, c1.a, "| move", c1.mv);
assert.ok(c1.vote && Array.isArray(c1.ws) && c1.ws.length === up.work.length && c1.ch.length === 4 && c1.ch[c1.ak] === c1.a && c1.mv && !c1.work, "the vote went out with the work, four lines, the key and the move");
const room = await get("rooms/" + code);
assert.ok(room.ci && Array.isArray(room.ci.ws) && Array.isArray(room.ci.ch) && room.ci.ak === undefined && room.ci.a === undefined && room.ci.mv === undefined && room.ci.wy === undefined, "the room has the work and the lines but not the key or the move");
for (const k of kids) await k.waitForSelector(".lnvopt", { timeout: 15000 });
const kv = await kids[0].evaluate(() => ({ chip: document.querySelector(".lnchip").textContent, work: [...document.querySelectorAll(".lnsofar .lnwl")].map((x) => x.textContent), ask: (document.querySelector(".lnvask") || {}).textContent, ch: [...document.querySelectorAll(".lnvopt")].map((x) => x.textContent) }));
console.log("kid sees:", JSON.stringify(kv));
assert.ok(/^Next step/.test(kv.chip) && kv.work.length === c1.ws.length && kv.ask === "What's the next line?" && kv.ch.length === 4, "the student sees the work so far and four lines");
await shot(kids[0], "kid-next");
const wrong = c1.ak === 0 ? 1 : 0;
const vote = async (k, i, sure) => { await k.locator(".lnvopt").nth(i).click(); await sleep(400); await k.waitForSelector(".lnvs", { timeout: 5000 }); await k.locator(".lnvs", { hasText: sure }).click(); await sleep(500); };
await vote(kids[0], c1.ak, "Sure"); await vote(kids[1], wrong, "Sure"); await vote(kids[2], c1.ak, "Guessing");
await sleep(2500);
await kids[1].bringToFront(); await shot(kids[1], "kid-next-voted");
const rv = Object.values((await ci()).res || {});
assert.equal(rv.filter((r) => r.ok === true).length, 2, "two right"); assert.equal(rv.filter((r) => r.ok === false).length, 1, "one not");
await B.bringToFront(); await B.waitForSelector(".lnvoteb", { timeout: 15000 }); await sleep(1200);
const bt = await B.textContent(".lnvoteb"); console.log("board:", bt.replace(/\s+/g, " "));
assert.ok(/What's the next line\?/.test(bt), "the board says What's the next line?");
assert.equal(await B.locator(".lnvoteb .lnsofar .lnwl").count(), c1.ws.length, "the board shows the work so far");
assert.ok(!names.some((n) => bt.includes(n.split(" ")[0])), "no names on the board");
assert.equal(await B.locator(".lnvoteb .lnvmove").count(), 0, "the move is hidden until shown");
assert.ok(!bt.includes(c1.mv), "the move's words are not on the board yet");
await shot(B, "board-next");
await R.bringToFront(); await R.click(".lntab:has-text('Now')", { timeout: 3000 }).catch(() => {}); await sleep(1500);
await R.waitForSelector(".lnvotes", { timeout: 10000 });
const rt = await R.textContent(".lnvotes"); console.log("remote:", rt.replace(/\s+/g, " "));
assert.ok(/Next-line votes \(3 of 3\)/.test(rt) && rt.includes("Next: " + c1.mv) && /1 sure but not right/.test(rt), "the Remote shows the votes, the move and sure-but-wrong");
await R.evaluate(() => document.querySelector(".lnvotes .lnsofar").scrollIntoView({ block: "center" })); await sleep(300); await shot(R, "remote-next-votes");
await R.click("text=Show the right line and the move on the board"); await sleep(2500);
await B.bringToFront(); await sleep(800);
assert.equal(await B.locator(".lnvrow.right").count(), 1, "the key is marked on the board");
assert.ok((await B.textContent(".lnvoteb .lnvmove")).includes(c1.mv), "the move shows on the board"); await shot(B, "board-next-shown");
// Another from the swap row keeps it a next-step vote
await R.bringToFront(); await sleep(500);
const another = R.locator(".lnswap .lnswapb:has-text('Another')");
if (await another.count()) {
  await another.click(); await sleep(1500);
  const up2 = await R.evaluate(() => { const b = document.querySelector(".lnupnext"); return b ? { work: b.querySelectorAll(".lnsofar .lnwl").length, ch: b.querySelectorAll(".lnupc").length } : null; });
  console.log("another:", JSON.stringify(up2));
  assert.ok(up2 && up2.work >= 1 && up2.ch === 4, "Another picks another next-step vote");
  await R.locator(".lnupnext").scrollIntoViewIfNeeded(); await shot(R, "remote-next-another");
  await R.locator(".lnupx").click(); await sleep(600);
} else console.log("another: no other problem at this level (skipped)");
await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(3000);
await kids[1].bringToFront(); await kids[1].waitForSelector(".lnresult", { timeout: 15000 }); await sleep(800);
const k1 = await kids[1].textContent(".lnresult"); console.log("kid 1 after close:", k1.replace(/\s+/g, " ").slice(0, 160));
assert.ok(/not quite yet/i.test(k1), "the wrong voter sees Not quite yet"); await shot(kids[1], "kid-next-closed");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

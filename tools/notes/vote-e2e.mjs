// A quick vote in Live notes (Dec 3, 2026, Eddie: make live notes more hands-on for the kids). Emulators, Week 5 8th Monday:
//  1. Send > Vote lists this week's standards that have problems with answer choices; a level tap shows the choices in Up next
//  2. Start the vote: every Chromebook gets the choices to tap and a How sure row; the board shows live bars with no names
//  3. students vote and say how sure; the Remote shows each choice's count, how many were sure, and who was sure but wrong
//  4. "Show the right choice" marks the key on the board; Close shows each student their result
// BEFORE=1 only takes pictures of the Send tab (the version without the vote). W/HT set the Remote window, KW/KH the student's.
// Run: node tools/notes/vote-e2e.mjs <shots dir>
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
if (BEFORE) { await shot(R, "remote-send"); await B.bringToFront(); await shot(B, "board"); await kids[0].bringToFront(); await shot(kids[0], "kid"); console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); await browser.close(); process.exit(0); }
const ways = await R.$$eval(".lnways .lnsegb", (b) => b.map((x) => x.textContent.trim())); console.log("ways:", ways.join(" | "));
assert.deepEqual(ways, ["Today's", "This week", "Vote", "Ladder", "Bank", "Type one"]);
await R.click(".lnways .lnsegb:has-text('Vote')"); await sleep(1000);
const wk = await R.$$eval(".lnwkstd", (s) => s.map((x) => x.querySelector(".lnwkt").textContent.replace(/\s+/g, " ").trim() + " [" + [...x.querySelectorAll(".lnswapb")].map((b) => b.textContent + (b.disabled ? " off" : "")).join(", ") + "]"));
console.log("vote standards:\n  " + wk.join("\n  "));
assert.ok(wk.length >= 1, "at least one of this week's standards has vote problems");
await shot(R, "remote-vote-tab");
const first = R.locator(".lnwkstd").first(), lvBtn = first.locator(".lnswapb:not([disabled])").first();
await lvBtn.click(); await sleep(600);
const up = await R.evaluate(() => { const b = document.querySelector(".lnupnext"); return b ? { chip: b.querySelector(".lnlvlchip").textContent, q: b.querySelector(".gpq").textContent, ch: [...b.querySelectorAll(".lnupc")].map((x) => x.textContent), btns: [...b.querySelectorAll(".lnupbtns button")].map((x) => x.textContent) } : null; });
console.log("up next:", JSON.stringify(up));
assert.ok(up && up.ch.length >= 2 && up.ch.filter((c) => /Key$/.test(c)).length === 1, "Up next lists the choices with one key");
assert.ok(up.btns.includes("Start the vote"), "the button says Start the vote");
await shot(R, "remote-vote-upnext");
await R.locator(".lnupnext button:has-text('Start the vote')").click(); await sleep(2000);
const c1 = await ci(); console.log("vote:", c1.n, c1.q, "| choices", JSON.stringify(c1.ch), "| key", c1.ak, c1.a);
assert.ok(c1.vote && c1.ch.length === up.ch.length && c1.ak >= 0 && c1.ch[c1.ak] === c1.a && !c1.work, "the vote went out with its choices and key");
const room = await get("rooms/" + code); assert.ok(room.ci && Array.isArray(room.ci.ch) && room.ci.ak === undefined && room.ci.a === undefined, "the room has the choices but not the key");
// the students see the choices
for (const k of kids) await k.waitForSelector(".lnvopt", { timeout: 15000 });
const shown = await kids[0].$$eval(".lnvopt", (b) => b.map((x) => x.textContent)); console.log("kid sees:", shown.join(" | "));
assert.equal(shown.length, c1.ch.length);
await shot(kids[0], "kid-vote");
// kid 0: the key, sure. kid 1: a wrong one, sure. kid 2: the key, guessing.
const wrong = c1.ak === 0 ? 1 : 0;
const vote = async (k, i, sure) => { await k.locator(".lnvopt").nth(i).click(); await sleep(400); await k.waitForSelector(".lnvs", { timeout: 5000 }); await k.locator(".lnvs", { hasText: sure }).click(); await sleep(500); };
await vote(kids[0], c1.ak, "Sure"); await vote(kids[1], wrong, "Sure"); await vote(kids[2], c1.ak, "Guessing");
await sleep(2500);
await kids[1].bringToFront(); await shot(kids[1], "kid-voted");
const noteTxt = await kids[1].textContent(".lnvote .pnote"); console.log("kid 1 note:", noteTxt);
assert.ok(/Your vote is in/.test(noteTxt), "the student sees the vote is in");
const res = (await ci()).res || {}; console.log("results:", JSON.stringify(Object.values(res)));
const rv = Object.values(res);
assert.equal(rv.filter((r) => r.ok === true).length, 2, "two right"); assert.equal(rv.filter((r) => r.ok === false).length, 1, "one not");
assert.deepEqual(rv.map((r) => r.s).sort(), [1, 3, 3], "how sure was kept");
// a student changes a vote: kid 2 moves to the wrong one, then back
await vote(kids[2], wrong, "Guessing"); await sleep(1500);
assert.equal(Object.values((await ci()).res).filter((r) => r.ok === false).length, 2, "a changed vote counts once");
await vote(kids[2], c1.ak, "Guessing"); await sleep(1500);
// the board: live bars, no names
await B.bringToFront(); await B.waitForSelector(".lnvoteb", { timeout: 15000 }); await sleep(1200);
const bt = await B.textContent(".lnvoteb"); console.log("board:", bt.replace(/\s+/g, " "));
assert.ok(!names.some((n) => bt.includes(n.split(" ")[0])), "no names on the board");
const counts = await B.$$eval(".lnvrow b", (b) => b.map((x) => +x.textContent)); assert.equal(counts[c1.ak], 2); assert.equal(counts[wrong], 1);
assert.ok(/3 of 3 voted/.test(bt), "3 of the 3 who joined voted");
assert.equal(await B.locator(".lnvrow.right").count(), 0, "the key is hidden until shown");
await shot(B, "board-vote");
// the Remote: counts, how sure, the tell line
await R.bringToFront(); await R.click(".lntab:has-text('Now')", { timeout: 3000 }).catch(() => {}); await sleep(1500);
await R.waitForSelector(".lnvotes", { timeout: 10000 });
const rt = await R.textContent(".lnvotes"); console.log("remote:", rt.replace(/\s+/g, " "));
assert.ok(/1 sure but not right/.test(rt) && /1 right but guessing/.test(rt), "the Remote shows sure-but-wrong and right-but-guessing");
await R.locator(".lnvotes").scrollIntoViewIfNeeded(); await shot(R, "remote-votes");
// show the right choice on the board
await R.click("text=Show the right choice on the board"); await sleep(2500);
await B.bringToFront(); await sleep(800);
assert.equal(await B.locator(".lnvrow.right").count(), 1, "the key is marked on the board"); await shot(B, "board-vote-shown");
// close: each student sees a result
await R.bringToFront(); await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(3000);
await kids[1].bringToFront(); await kids[1].waitForSelector(".lnresult", { timeout: 15000 }); await sleep(800);
const k1 = await kids[1].textContent(".lnresult"); console.log("kid 1 after close:", k1.replace(/\s+/g, " ").slice(0, 120));
assert.ok(/not quite yet/i.test(k1), "the wrong voter sees Not quite yet"); await shot(kids[1], "kid-closed");
await kids[0].bringToFront(); await kids[0].waitForSelector(".lnresult", { timeout: 15000 }); assert.ok(/right/i.test(await kids[0].textContent(".lnresult")) && !/not quite/i.test(await kids[0].textContent(".lnresult")), "the right voter sees Right!");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

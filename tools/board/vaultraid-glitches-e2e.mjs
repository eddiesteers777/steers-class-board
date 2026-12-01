// Vault Raid glitches from class (Dec 1, 2026), end to end against the Firebase emulators with 18 bot students:
//  1. going over a missed question after the game must stay on the board (another Remote's check-ins put the final scores back)
//  2. an exit ticket started from a Remote that reloaded after the game must take all 3 answers (it stopped after the first)
//  3. the Remote's panel updates in place during play (it was emptied and rebuilt, so scrolling jumped and the screen stuttered)
// Needs: firebase emulators (firestore 8080, auth 9099) for steers-class-board, the repo served at 127.0.0.1:5000, and
// firebase@12.1.0 from npm (FIREBASE_SDK=path/to/node_modules/firebase/). Run: node tools/board/vaultraid-glitches-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
// Emulator REST with the owner token (skips the rules): bot students write their entries like a Chromebook would.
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
async function getFs(path) { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; const j = await r.json(); return dec({ mapValue: { fields: j.fields } }); }
async function patchFs(path, data) {
  const mask = Object.keys(data).map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const r = await fetch(EMU + "/" + path + "?" + mask, { method: "PATCH", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, enc(v)])) }) });
  if (!r.ok) throw new Error("patch " + path + " " + r.status + " " + (await r.text()));
}
let get = getFs, patch = patchFs;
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
const N = +(process.env.BOTS || 18), names = Array.from({ length: N }, (_, i) => String.fromCharCode(65 + i) + "va " + String.fromCharCode(65 + ((i * 7) % 26)) + ".");
const clues = Array.from({ length: 15 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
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
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "AL 7.5", clues: clues.slice(0, 8) }, { n: "AL 7.6", clues: clues.slice(8) }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
// RT=1: the game runs in the Realtime Database emulator (port 9000); this teacher is a host, and the bots' rooms/
// reads and writes go there (owner token, so the rules are skipped as they are for Firestore here).
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: process.env.RT ? "PUT" : "DELETE", headers: OWN, body: "true" }).catch(() => {});
const fsGet = get, fsPatch = patch;
get = async (path) => { if (!process.env.RT || !/^rooms\//.test(path)) return fsGet(path); const v = await (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json(); if (v == null) return null; if (v.j) return JSON.parse(v.j); return v; };
patch = async (path, data) => { if (!process.env.RT || !/^rooms\//.test(path)) return fsPatch(path, data); const r = await fetch(RTDB + "/" + path + ".json" + NS, { method: "PATCH", headers: OWN, body: JSON.stringify(data) }); if (!r.ok) throw new Error("patch " + path + " " + r.status); };
const solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t || ""); return m ? String(+m[1] + +m[2]) : "0"; };
const room = () => get("teacher/" + uid + "/games/room");

async function remote(tag) {
  const p = await ctx.newPage(); watch(p, tag);
  await p.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
  await p.waitForSelector("#livePanel", { timeout: 30000 });
  return p;
}
const A1 = await remote("A");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
if (process.env.RT) await sleep(4000);   // the Remote's background check of the live game database
// keep steps/second chance on (defaults), turn off "must show work" is not needed: bots send a picture
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 20000 });
const code = (await room()).code; console.log("room", code);
// bots join
const tiny = (i) => "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="#fff"/><text x="20" y="120" font-size="40">' + i + '</text></svg>').toString("base64");
for (let i = 0; i < N; i++) await patch("rooms/" + code + "/p/bot" + i, { ni: i, code: "123", cn: Date.now(), at: Date.now() });
await sleep(2500);
await A1.click("text=Start the game");
let run = true; const answered = {}; let sent = 0;
async function bot(i) {
  while (run) {
    await sleep(1500 + Math.random() * 2500);
    const s = await get("rooms/" + code + "/s/bot" + i); if (!s) continue;
    const q = s.q || (s.exit && s.exit.q); if (!q || answered[i] === q.n) continue;
    const right = Math.random() < 0.75, t = right ? solve(q.t) : "1";
    answered[i] = q.n; sent++;
    await patch("rooms/" + code + "/p/bot" + i, { a: { n: Date.now(), q: q.n, t }, img: tiny(i + "-" + q.n), iq: q.n, it: Date.now() });
  }
}
const bots = Array.from({ length: N }, (_, i) => bot(i));
await sleep(4000);

// ---- 3: scroll the Remote's panel down, then watch it while answers come in
if (process.env.CPU) { const cdp = await ctx.newCDPSession(A1); await cdp.send("Emulation.setCPUThrottlingRate", { rate: +process.env.CPU }); }   // CPU=6 is about a school Chromebook
const longTasks = () => A1.evaluate(() => window.__lt || []);
await A1.evaluate(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: "longtask", buffered: false }); });
await A1.evaluate(() => { const p = document.getElementById("livePanel"); p.scrollTop = p.scrollHeight; window.__st = []; window.__sb = 0; new MutationObserver((m) => { m.filter((r) => r.removedNodes.length).forEach((r) => { window.__sb++; (window.__sbk = window.__sbk || []).push([...r.removedNodes].map((n) => n.className || n.nodeName).join("+").slice(0, 60)); }); }).observe(document.getElementById("screenHost"), { childList: true }); window.__rb = 0; new MutationObserver((m) => { window.__rb += m.filter((r) => r.removedNodes.length >= 8).length; }).observe(p, { childList: true }); });
const sts = [];
for (let i = 0; i < 16; i++) { await sleep(500); sts.push(await A1.evaluate(() => document.getElementById("livePanel").scrollTop)); }
console.log("panel scrollTop while live:", sts.join(","), "panel rebuild mutations:", await A1.evaluate(() => window.__rb), "stage rebuilds:", await A1.evaluate(() => window.__sb), await A1.evaluate(() => [...new Set(window.__sbk || [])].join(" | ")), "answers sent", sent);
// Work tab: scroll down, then watch
await A1.click("#livePanel button:has-text('Work')");
await sleep(1500);
await A1.evaluate(() => { const p = document.getElementById("livePanel"); p.scrollTop = p.scrollHeight; });
const sw = []; for (let i = 0; i < 16; i++) { await sleep(500); sw.push(await A1.evaluate(() => document.getElementById("livePanel").scrollTop)); }
console.log("Work tab scrollTop:", sw.join(","));
assert.equal(await A1.evaluate(() => window.__rb), 0, "the panel is updated in place, never emptied and rebuilt (8+ nodes removed at once)");
assert.ok(Math.min(...sts) > 1000 && Math.min(...sw) > 1000, "the panel keeps its scroll spot while answers come in");
const lt = await longTasks(); console.log("long tasks (ms):", lt.length, "max", Math.max(0, ...lt), "sum", lt.reduce((a, b) => a + b, 0), "in ~16 s");
await A1.screenshot({ path: OUT + "/play-remote.png" });
await A1.click("#livePanel button:has-text('Players')");

// ---- end the game
await A1.click("text=End the game"); await A1.click("text=Tap again to end");
await A1.waitForSelector("text=Game over", { timeout: 10000 });
await sleep(1500);

// ---- 1: a second Remote (another tab or the phone) goes over a missed question; the first keeps checking in
const B = await remote("B");
await B.waitForSelector("text=Go over the missed questions", { timeout: 20000 });
await B.click("text=Go over the missed questions");
const seen = []; for (let i = 0; i < 12; i++) { await sleep(1000); const r = await room(); seen.push(r.review ? "q" + r.review.qi : "scores"); }
console.log("board after going over from the second Remote:", seen.join(" "));
assert.ok(seen.every((x) => x === seen[0] && x !== "scores"), "the question stays on the board (it used to flip back to the final scores)");
await B.close();

// ---- 1b: the projected board taps a missed question (its chips on the whiteboard), and a board write while the Remote slept
const BD = await ctx.newPage(); watch(BD, "board");
await BD.goto(BASE + "/board.html?emu&screen=live&period=1st");
await BD.waitForSelector(".fixchip", { timeout: 30000 });
await BD.screenshot({ path: OUT + "/board-review.png" });
const chips = await BD.locator(".fixchip").count();
await BD.locator(".fixchip").nth(Math.min(1, chips - 1)).click();
const bseen = []; for (let i = 0; i < 10; i++) { await sleep(1000); const r = await room(); bseen.push(r.review ? "q" + r.review.qi : "scores"); }
console.log("board chip tap (" + chips + " chips):", bseen.join(" "));
assert.ok(bseen.slice(-5).every((x) => x === bseen[9] && x !== "scores"), "a tap on the board sticks even with no Remote running the game");
// the Remote's copy is older than a write the board made on its own (as when the Remote was asleep)
const cur = await room(); const pick = cur.qst.findIndex((x, i) => x.n > x.ok && i !== (cur.review || {}).qi);
await patch("teacher/" + uid + "/games/room", { review: { qi: pick, ans: false }, rv: (+cur.rv || 0) + 1 });
const aseen = []; for (let i = 0; i < 12; i++) { await sleep(1000); const r = await room(); aseen.push(r.review ? "q" + r.review.qi : "scores"); }
console.log("board write while Remote asleep (want q" + pick + "):", aseen.join(" "));
assert.ok(aseen.every((x) => x === "q" + pick));
await BD.close();
// back to the final scores from the Remote
await A1.click("#livePanel button:has-text('Back to final scores')").catch((e) => console.log("no back btn", e.message));
await sleep(1500); console.log("after Back to final scores:", (await room()).review);
{ const c2 = await room(); console.log("host is A now:", c2.host !== cur.host); const q = c2.qst.findIndex((x) => x.n > x.ok);
  await patch("teacher/" + uid + "/games/room", { review: { qi: q, ans: false }, rv: (+c2.rv || 0) + 1 });
  const s2 = []; for (let i = 0; i < 11; i++) { await sleep(1000); const r = await room(); s2.push(r.review ? "q" + r.review.qi : "scores"); }
  console.log("board's own write while A hosts (want q" + q + "):", s2.join(" "));
  assert.ok(s2.every((x) => x === "q" + q), "the running Remote keeps the board's pick through its check-ins");
  await A1.click("#livePanel button:has-text('Back to final scores')").catch(() => {}); await sleep(1000); }

// ---- 2: the Remote reloads after the game (it does after a dropped connection), then starts the exit ticket
await A1.reload(); await A1.waitForSelector("#livePanel", { timeout: 30000 });
await A1.waitForSelector("text=Exit ticket", { timeout: 20000 });
await A1.click("#livePanel button:has-text('Exit ticket')");
// Dec 1: the picker. Clear the automatic pick, then pick one question nobody answered (if any) and one from AL 7.6.
await A1.waitForSelector("text=Pick the exit ticket");
await A1.click("#livePanel button:has-text('Clear')");
const nobody = A1.locator("#livePanel .vrexpq.new"), nNew = await nobody.count();
const firstPick = nNew ? nobody.first() : A1.locator("#livePanel .vrexpq").first();
const want = [+(await firstPick.getAttribute("data-id")).slice(1)];
await firstPick.click();
await A1.locator("#livePanel details.vrexpg", { hasText: "AL 7.6" }).evaluate((d) => { d.open = true; });
const second = A1.locator("#livePanel details.vrexpg", { hasText: "AL 7.6" }).locator(".vrexpq:not(.on)").last();
want.push(+(await second.getAttribute("data-id")).slice(1)); await second.click();
// Phase 2: one fresh question from the standards bank (8th Grade in 1st period)
await A1.waitForSelector("#livePanel .vrexpbank .vrexpq.fresh", { timeout: 20000 });
const fresh = A1.locator("#livePanel .vrexpbank .vrexpq.fresh").first(), bankId = (await fresh.getAttribute("data-id")).slice(2);
await fresh.click(); want.push(-1);
await A1.waitForSelector("#livePanel button:has-text('Start the exit ticket (3 questions)')");
await A1.screenshot({ path: OUT + "/exit-picker.png" });
await A1.click("#livePanel button:has-text('Start the exit ticket (3 questions)')");
await sleep(1500); const ex = (await room()).exit;
assert.deepEqual(ex.qis, want, "the exit ticket is the questions picked, in order");
assert.ok(ex.qs[2].c.startsWith("AL 8."), "the bank question keeps its standard"); console.log("bank question", bankId, ex.qs[2].c, ex.qs[2].q.slice(0, 60), ex.qs[2].ch ? "(mc)" : "");
console.log("picked", want, nNew + " nobody answered");
for (const k in answered) delete answered[k];
const prog = []; for (let i = 0; i < 14; i++) { await sleep(1000); const r = await room(); const ex = r.exit; prog.push(ex ? Object.values(ex.res || {}).map((x) => x.length).reduce((a, b) => a + b, 0) : "-"); }
const s0 = await get("rooms/" + code + "/s/bot0");
console.log("exit ticket answers counted over time:", prog.join(","), "| bot0 sees:", s0.exit ? JSON.stringify({ i: s0.exit.i, done: s0.exit.done }) : null);
assert.equal(prog[prog.length - 1], N * 3, "every student answers all 3 picked questions"); assert.equal(s0.exit && s0.exit.done, 1);
await A1.screenshot({ path: OUT + "/exit-remote.png" });
run = false; await Promise.all(bots);
// ---- 4: Close the room on a second Remote while the first is running the game (Dec 1: the game came back a few seconds later)
await A1.click("#livePanel button:has-text('Finish the exit ticket')").catch(() => {});
await sleep(1500);
const C = await remote("C"); await C.waitForSelector("text=Close the room", { timeout: 20000 });
await C.click("#livePanel button:has-text('Close the room')");
const closed = []; for (let i = 0; i < 12; i++) { await sleep(1000); const r = await room(); closed.push(r ? r.status : "gone"); }
console.log("after Close the room on the second Remote:", closed.join(" "));
assert.ok(closed.slice(2).every((x) => x === "none"), "a closed room stays closed");
await C.close();
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l));
await browser.close();
assert.deepEqual(errs, [], "no page errors");
console.log("vault raid glitches e2e passed");

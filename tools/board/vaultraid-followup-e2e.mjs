// Vault Raid follow-up game + more time (Eddie, Dec 14 2026).
// 3 students play a 6-question set; the teacher adds 3 minutes mid-game, ends it, opens "Follow-up game", and starts a
// follow-up round in the same room: same kids and vault codes, coins at 0, only the picked questions. Setup copied from
// vaultraid-no-stuck-check-e2e.mjs. Run: node tools/board/vaultraid-followup-e2e.mjs <shots dir>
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
const qn = (n) => ({ q: "Q" + n + ": What is " + n + " + " + n + "?", a: String(2 * n), ch: [2 * n, 2 * n + 1, 2 * n + 2, 2 * n + 3].map(String) });
const cats = [{ n: "AL 8.1", clues: [1, 2, 3].map(qn) }, { n: "AL 8.2", clues: [4, 5, 6].map(qn) }];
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
  await F.setDoc(d("games/s_fu1"), { title: "Week 7 Review", cats, at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "fu1", title: "Week 7 Review", cats: 2, clues: 6, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, cats });
await t0.close();
const room = () => get("teacher/" + uid + "/games/room");
const A1 = await ctx.newPage(); watch(A1, "A");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=fu1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 });
let G = await room(); const code = G.code;
const kids = [];
for (let i = 0; i < 3; i++) {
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
async function answer(i, right) {
  const pg = kids[i];
  await pg.waitForSelector(".pachoice", { timeout: 20000 }); await sleep(1200);
  const qt = await pg.textContent(".pq, .pqtext, .pqleft").catch(() => "");
  const n = +(/Q(\d+)/.exec(qt || "") || [0, 0])[1];
  const box = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); const bb = await box.boundingBox();
  await pg.mouse.move(bb.x + 500 + 100, bb.y + 100); await pg.mouse.down(); await pg.mouse.move(bb.x + 500 + 320, bb.y + 190, { steps: 12 }); await pg.mouse.up();
  const before = await me(i);
  await pg.locator(".pachoice", { has: pg.locator(".pacht", { hasText: new RegExp("^" + (right ? 2 * n : 2 * n + 1) + "$") }) }).first().click();
  await pg.click("form.ans button.pbtn.go");
  let after = null; for (let k = 0; k < 30; k++) { await sleep(500); after = await me(i); if (after.sa > before.sa && after.fb) break; }
  await sleep(600);
  // on to the next question: a right answer has Next; a miss has Skip it (steps/second chance) or Next
  for (let k = 0; k < 6; k++) {
    const m = await me(i); if (m.qn > before.qn) break;
    const skip = pg.locator("button:has-text('Skip it'):visible"); if (await skip.count()) { await skip.first().click(); await sleep(1500); continue; }
    await sleep(1000);
  }
  for (let k = 0; k < 4 && !(await pg.$(".pachoice")); k++) { const nx = pg.locator("button.pbtn.go:visible"); if (await nx.count()) await nx.first().click(); await sleep(1000); }
  await pg.screenshot({ path: OUT + "/dbg-" + i + "-" + n + ".png" });
  return n;
}
const seen = [];
seen.push("k0:" + await answer(0, false), "k0:" + await answer(0, true));
seen.push("k1:" + await answer(1, false), "k1:" + await answer(1, true));
seen.push("k2:" + await answer(2, true), "k2:" + await answer(2, true));
console.log("answered", seen.join(" "));
// More time on the clock
G = await room(); const ends0 = G.ends;
await A1.waitForSelector(".vraddbtn", { timeout: 10000 });
await A1.screenshot({ path: OUT + "/1-remote-add-time.png" });
await A1.locator(".vraddbtn", { hasText: "+3" }).click(); await sleep(2500);
G = await room();
console.log("clock moved by", Math.round((G.ends - ends0) / 1000), "s");
assert.ok(Math.abs(G.ends - ends0 - 180000) < 2000, "+3 adds three minutes to the clock");
const kidEnds = await get("rooms/" + code + "/s/" + Object.entries(G.players).find(([, p]) => p.nm === names[0])[0]).catch(() => null);
// End the game
await A1.click("button.vrendbtn"); await sleep(400); await A1.click("button.vrendbtn"); await sleep(3000);
G = await room(); assert.equal(G.status, "done");
const stats = G.qst.map((s, i) => G.qs[i].q.slice(0, 3) + " " + s.ok + "/" + s.n); console.log("stats", stats.join(" | "));
await A1.screenshot({ path: OUT + "/2-game-over-follow-up-button.png" });
await A1.click("button.vrfubtn"); await sleep(1200);
await A1.screenshot({ path: OUT + "/3-follow-up-picker.png", fullPage: true });
const panel = A1.locator(".vrpanel").first();
const picked = await A1.locator(".vrexpq.on").count();
console.log("picked for me:", picked);
assert.ok(picked >= 3, "at least 3 picked");
const goTxt = await A1.textContent("button:has-text('Start the follow-up')"); console.log("button:", goTxt);
const codes0 = Object.fromEntries(Object.values(G.players).map((p) => [p.nm, p.code]));
await A1.click("button:has-text('Start the follow-up')"); await sleep(3000);
G = await room();
console.log("after:", G.status, G.title, G.qs.map((q) => q.q.slice(0, 3)).join(","), Object.values(G.players).map((p) => p.nm + " c" + p.c + " code" + p.code).join(" | "));
assert.equal(G.status, "lobby"); assert.equal(G.code, code, "same room code");
assert.equal(G.qs.length, picked, "only the picked questions");
assert.ok(/^Follow-up: Week 7 Review/.test(G.title));
assert.equal(Object.keys(G.players).length, 3, "same kids, nobody joins again");
Object.values(G.players).forEach((p) => { assert.equal(p.c, 0); assert.equal(p.n, 0); assert.equal(p.code, codes0[p.nm], "vault code kept"); });
assert.ok(G.qst.every((s) => s.n === 0));
await sleep(1500);
await kids[0].screenshot({ path: OUT + "/4-student-waiting-for-follow-up.png" });
await A1.screenshot({ path: OUT + "/5-remote-follow-up-lobby.png" });
await A1.click("text=Start the game"); await sleep(3000);
const titles = new Set(G.qs.map((q) => q.q));
await kids[0].waitForSelector(".pachoice", { timeout: 20000 }); await sleep(800);
const qt = await kids[0].textContent(".pqleft"); console.log("kid 0 now sees:", (qt || "").slice(0, 60));
assert.ok([...titles].some((t) => (qt || "").includes(t.slice(0, 4))), "the student's question is a follow-up question");
await kids[0].screenshot({ path: OUT + "/6-student-follow-up-question.png" });
const n2 = await answer(0, true); G = await room();
const p0 = Object.values(G.players).find((p) => p.nm === names[0]); console.log("kid 0 after one answer:", p0.r + "/" + p0.n, "coins", p0.c);
assert.equal(p0.n, 1); assert.equal(p0.r, 1);
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log("vault raid follow-up e2e passed");
await browser.close(); process.exit(0);

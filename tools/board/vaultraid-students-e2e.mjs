// Vault Raid with real student pages (Dec 1, 2026 audit). Three play.html students in their own browsers, signed in as
// guests, with the real database rules on (the other Vault Raid tests write student entries with the owner token, which
// skips the rules). Joins, answers with work on the pad, a miss with step help, a Chromebook reload mid-game, a hack that
// cracks a vault, Pause, Game over, Send it back, the exit ticket and Close the room.
// Checks the audit's fix: Send it back and the exit ticket open on the question, not behind an old screen.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/board/vaultraid-students-e2e.mjs <shots dir>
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
const N = +(process.env.BOTS || 4), names = Array.from({ length: N }, (_, i) => String.fromCharCode(65 + i) + "va " + String.fromCharCode(65 + ((i * 7) % 26)) + ".");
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
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "Adding", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
// RT=1: the game runs in the Realtime Database emulator (port 9000, rules from database.rules.json); this teacher is a host.
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb";
if (process.env.RT) {
  const r = await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "true" });
  assert.ok(r.ok, "seed the host: " + r.status);
}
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
const code = (await room()).code; console.log("room", code, "in", (await room()).be);
if (process.env.RT) {
  assert.equal((await room()).be, "rt", "the room opened in the Realtime Database");
  const d = await (await fetch(RTDB + "/rooms/" + code + "/d.json" + NS, { headers: { Authorization: "Bearer owner" } })).json();
  assert.ok(d && d.j && d.owner === uid, "room document there");
}

// ---- real students: play.html in their own browsers (rules on, anonymous sign-in)
const kids = [];
for (let i = 0; i < 3; i++) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  pg.on("console", (m) => { if (/permission|denied|FirebaseError/i.test(m.text())) logs.push("kid" + i + " " + m.text()); });
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
  if (!(await pg.$(".pname"))) { await pg.click("form.pform button.pbtn.go"); await pg.waitForSelector(".pname", { timeout: 20000 }); }
  await pg.locator(".pname").nth(i).click();
  for (const d of ["1", "2", String(3 + i)]) await pg.click(".pkey:text-is('" + d + "')");
  await pg.click("button:has-text('Join the game')");
}
await sleep(3000);
{ const n = Object.keys((await room()).players || {}).length; console.log("players on Remote:", n); assert.equal(n, 3, "all 3 students joined"); }
await kids[0].screenshot({ path: OUT + "/kid-lobby.png" });
await A1.click("text=Start the game");
await sleep(2500);
const shot = (n) => kids[0].screenshot({ path: OUT + "/" + n + ".png" });
const noQ = [];
async function answer(pg, right, tag) {
  await sleep(500);
  if (!(await pg.$(".pq"))) { const h = await pg.evaluate(() => document.querySelector("h1")?.textContent || ""); console.log(tag, "no question; screen says:", h); noQ.push(tag + ": " + h); await pg.screenshot({ path: OUT + "/noq-" + tag.replace(/\W/g, "") + ".png" });
    const b = pg.locator("button:has-text('Set a new code'), button:has-text('Back to questions')"); if (await b.count()) await b.first().click(); }
  await pg.waitForSelector(".pq", { timeout: 15000 });
  const t = await pg.textContent(".pq");
  const box = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas");
  const bb = await box.boundingBox();
  await pg.mouse.move(bb.x + 500 + 100, bb.y + 100); await pg.mouse.down(); await pg.mouse.move(bb.x + 500 + 300, bb.y + 180, { steps: 10 }); await pg.mouse.move(bb.x + 500 + 120, bb.y + 260, { steps: 10 }); await pg.mouse.up();
  const inp = pg.locator(".pafield input:visible").first();
  await inp.fill(right ? solve(t) : "1");
  await pg.click("form.ans button.pbtn.go");
  await sleep(2500);
  const v = await pg.evaluate(() => ({ h1: document.querySelector(".pcard h1, main h1, h1")?.textContent || "", err: document.getElementById("pnote")?.textContent || "", step: !!document.querySelector("#pstepop, .pstepbar"), btn: document.querySelector("form.ans button.pbtn.go")?.textContent || "" }));
  console.log(tag, (right ? "right" : "wrong"), JSON.stringify(v).slice(0, 220));
  const nx = pg.locator("button:has-text('Next question')"); if (await nx.count()) await nx.first().click();
  await sleep(600);
  return v;
}
await answer(kids[0], true, "A q1"); await shot("kid-q1");
await answer(kids[1], false, "B q1"); await kids[1].screenshot({ path: OUT + "/kid-miss.png" });
await answer(kids[2], true, "C q1");
await answer(kids[0], true, "A q2");
await answer(kids[2], true, "C q2");
// B's Chromebook reloads mid-game (a dropped tab)
{ const pg = kids[1]; await pg.reload(); await sleep(4000);
  const scr = await pg.evaluate(() => [document.querySelector("h1")?.textContent || "", !!document.querySelector(".pq"), [...document.querySelectorAll("button")].map((b) => b.textContent).slice(0, 4).join(" | ")]);
  console.log("B after reload:", JSON.stringify(scr)); await pg.screenshot({ path: OUT + "/kid-reload.png" });
  const me = pg.locator("button:has-text(\"That's me\")"); if (await me.count()) { await me.click(); await sleep(800); }
  if (await pg.$(".pkey")) { for (const d of ["4", "5", "6"]) await pg.click(".pkey:text-is('" + d + "')"); await pg.click("button:has-text('Join the game'), button:has-text('Lock my vault')"); await sleep(3000); }
  const scr2 = await pg.evaluate(() => [document.querySelector("h1")?.textContent || "", !!document.querySelector(".pq"), document.querySelector(".pchip")?.textContent || ""]);
  console.log("B back in:", JSON.stringify(scr2), "players:", Object.keys((await room()).players).length);
  assert.ok(scr2[1], "a reloaded Chromebook gets back to its question"); assert.equal(Object.keys((await room()).players).length, 3, "and doesn't join twice"); }
// C hacks A (A's code is 123)
{ const pg = kids[2];
  const hb = pg.locator("button.pbtn.hack:has-text('Hack')"); console.log("C hack button:", await hb.count());
  if (await hb.count()) { await hb.first().click(); await sleep(800); await pg.screenshot({ path: OUT + "/kid-targets.png" });
    const tgt = pg.locator(".ptarget, .ptgt, button:has-text('Ava'), button:has-text('" + names[0].split(" ")[0] + "')").first();
    if (await tgt.count()) { await tgt.click(); await sleep(600); for (const d of ["1", "2", "3"]) await pg.click(".pkey:text-is('" + d + "')").catch(() => {}); 
      const g = pg.locator("button:has-text('Guess'), button:has-text('Hack it'), button:has-text('Try')").first(); if (await g.count()) await g.click(); await sleep(2500);
      await pg.screenshot({ path: OUT + "/kid-hack.png" }); }
    else console.log("no target button found"); } }
const r1 = await room(); assert.ok((r1.feed || []).some((f) => /cracked/.test(f.txt)), "the hack cracked a vault"); console.log("coins:", Object.values(r1.players).map((p) => p.nm + "=" + p.c + (p.code ? "" : "(no code)")).join(", "), "| feed:", (r1.feed || []).slice(-3).map((f) => f.txt).join(" / "));
await kids[0].screenshot({ path: OUT + "/kid-after-hack.png" });
// pause
await A1.click("#livePanel button:has-text('Pause')").catch((e) => console.log("no pause", e.message)); await sleep(2000);
{ const pc = await kids[0].evaluate(() => !!document.querySelector(".ppause, #ppause, .pausecover")); console.log("A paused cover:", pc); assert.ok(pc, "Pause covers the students' screens"); }
// Dec 14: a paused game is still running, so the Remote keeps checking in (every 8 seconds) while nobody answers
{ const h0 = +(await room()).hb; await sleep(11000); const h1 = +(await room()).hb; console.log("check-in while paused:", h1 > h0 ? "yes" : "no"); assert.ok(h1 > h0, "the Remote checks in while the game is paused"); }
await kids[0].screenshot({ path: OUT + "/kid-paused.png" });
await A1.click("#livePanel button:has-text('Resume')").catch(() => A1.click("#livePanel button:has-text('Pause')").catch(() => {})); await sleep(1500);
// end
await A1.click("text=End the game"); await A1.click("text=Tap again to end");
await sleep(3000); await shot("kid-done");
console.log("A done screen:", await kids[0].evaluate(() => document.querySelector("h1")?.textContent));
// go over + send back blank
const rr = await room(); const miss = (rr.qst || []).findIndex((x) => x.n > x.ok); console.log("missed q:", miss);
if (miss >= 0) {
  await A1.click("text=Go over the missed questions"); await sleep(1500);
  await A1.click("#livePanel button:has-text('Send it back blank')"); await sleep(3000);
  for (let i = 0; i < 3; i++) await answer(kids[i], i !== 1, "redo kid" + i);
  const rd = (await room()).redo; console.log("redo results:", JSON.stringify(rd && rd.res));
  assert.deepEqual(Object.values(rd.res).map((x) => x.ok).sort(), [0, 1, 1], "every Send it back answer counted (2 right, 1 wrong)");
  await A1.click("#livePanel button:has-text('Stop and show')").catch(() => A1.click("text=Stop and show the results").catch((e) => console.log("no stop", e.message))); await sleep(2000);
}
// exit ticket (automatic pick)
await A1.click("#livePanel button:has-text('Back to final scores')").catch(() => {}); await sleep(1000);
await A1.click("#livePanel button:has-text('Exit ticket')"); await sleep(1200);
await A1.click("#livePanel button:has-text('Start the exit ticket')"); await sleep(3000);
for (let i = 0; i < 3; i++) { const pg = kids[i]; if (!(await pg.$(".pq"))) { noQ.push("exit kid" + i); console.log("exit: kid" + i + " sees", await pg.evaluate(() => document.querySelector("h1")?.textContent)); const b = pg.locator("button:has-text('OK'), button:has-text('Back to questions'), button:has-text('Next question')"); if (await b.count()) await b.first().click(); await sleep(800); } }
for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) { const pg = kids[i]; if (!(await pg.$(".pq"))) { console.log("exit q" + k + " kid" + i + " no question:", await pg.evaluate(() => document.querySelector("h1, .plead")?.textContent)); continue; }
  const t = await pg.textContent(".pq"); const inp = pg.locator(".pafield input:visible").first();
  { const box = await pg.$("#padhost canvas:last-of-type"); const bb = await box.boundingBox(); await pg.mouse.move(bb.x + 500 + 100, bb.y + 100); await pg.mouse.down(); await pg.mouse.move(bb.x + 500 + 300, bb.y + 200, { steps: 10 }); await pg.mouse.up(); }
  if (await inp.count()) await inp.fill(solve(t)); else await pg.locator(".pachoice").first().click();
  await pg.click("form.ans button.pbtn.go"); await sleep(1800);
  const er = await pg.evaluate(() => document.getElementById("pnote")?.textContent || ""); if (er) console.log("exit kid" + i + " q" + k + " note:", er); }
await sleep(2000);
const ex = (await room()).exit; console.log("exit answers per kid:", Object.values(ex.res || {}).map((x) => x.length).join(","), "of", ex.qis.length);
assert.deepEqual(Object.values(ex.res || {}).map((x) => x.length), [ex.qis.length, ex.qis.length, ex.qis.length], "every exit ticket answer counted");
await shot("kid-exit-done");
await A1.click("#livePanel button:has-text('Finish the exit ticket')").catch(() => {}); await sleep(1500);
// Dec 14 (the free database's daily saves ran out): after Game over, with no exit ticket or send-back going, the Remote
// stops saving the whole game every 8 seconds (about 450 saves an hour until Close the room)
{ await sleep(3000); const h0 = (await room()).hb; await sleep(20000); const r2 = await room(); console.log("check-ins after Game over:", r2.hb === h0 ? "none in 20 s" : "still saving");
  assert.equal(r2.status, "done", "still on Game over"); assert.equal(r2.hb, h0, "no check-in saves after Game over"); }
// close
await A1.click("#livePanel button:has-text('Close the room')"); await A1.click("#livePanel button:has-text('Tap again')").catch(() => {}); await sleep(4000);
assert.deepEqual(noQ, [], "Send it back and the exit ticket open on the question for everyone");
console.log("kid after close:", await kids[0].evaluate(() => document.querySelector("h1")?.textContent + " | " + (document.getElementById("pnote")?.textContent || "")));
await shot("kid-closed");
assert.match(await kids[0].evaluate(() => document.querySelector("h1")?.textContent || ""), /closed/i, "students see the game closed");
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
if (process.env.RT) assert.equal(await (await fetch(RTDB + "/rooms/" + code + ".json" + NS, { headers: { Authorization: "Bearer owner" } })).json(), null, "Close the room deletes the live room, its entries and replies");
console.log("vault raid students e2e passed" + (process.env.RT ? " (Realtime Database)" : ""));
await browser.close(); process.exit(0);

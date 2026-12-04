// Fresh numbers in Vault Raid (Phase 4a/4b, Dec 4, 2026), end to end against the Firebase emulators with bot students:
//  4a. the Question Maker's "Fresh numbers" makes a 7th grade set (7.4 and 7.5, multiple choice with steps), saved like any
//      set; Vault Raid opens it for 5th period; the bots answer, and the Remote scores every first try exactly as sent
//      (right answers taken, wrong choices turned down); students never get an answer with a question.
//  4b. the exit ticket's "Fresh numbers" picks two new 7.5 problems (New numbers draws again, picked ones stay); the Remote
//      checks them; students get only the question and its choices.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, firebase@12.1.0 from npm
// (FIREBASE_SDK=path/to/node_modules/firebase/). Run: node tools/fresh/games-e2e.mjs <shots dir>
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
const N = +(process.env.BOTS || 8), names = ["Ava R.", "Ben S.", "Cy D.", "Dee M.", "Eli P.", "Fay K.", "Gus T.", "Hal W."].slice(0, N);
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachfg", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "5th": names }, at: Date.now() });
  return u;
}, { names });
await t0.close();
const room = () => get("teacher/" + uid + "/games/room");
const strip = (t) => String(t || "").replace(/[{}\s]/g, "");

// ---- 4a: the Question Maker makes a fresh-numbers set
const M = await ctx.newPage(); watch(M, "maker"); M.on("dialog", (d) => d.accept());
await M.goto(BASE + "/maker.html?emu&pack=calera&per=5th"); await M.waitForSelector("#fresh", { timeout: 30000 }); await sleep(1500);
await M.click("#fresh"); await M.waitForSelector("#freshDlg[open]");
assert.equal(await M.$eval("#frCls", (s) => s.value), "7th", "5th period's class (7th) comes first");
const boxes = await M.$$eval("#frStds label", (l) => l.map((x) => [x.textContent.trim(), x.querySelector("input").checked]));
console.log("standards offered:", JSON.stringify(boxes));
// Phase 7A/7B (Dec 4): every 7th standard with fresh numbers or pictures is offered (all but the explain ones, 7.18 and 7.19); this week's (7.4, 7.5) come ticked
assert.deepEqual(boxes.map((b) => b[0]), ["7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.10", "7.11", "7.12", "7.13", "7.14", "7.15", "7.16", "7.17", "7.20", "7.21", "7.22"].map((c) => "AL " + c));
assert.deepEqual(boxes.filter((b) => b[1]).map((b) => b[0]), [], "none ticked to start");
assert.ok(await M.$eval("#frGo", (b) => b.disabled), "Make is off until a standard is ticked");
for (const code of ["AL 7.4", "AL 7.5"]) { await M.locator("#frStds label", { hasText: new RegExp("^\\s*" + code.replace(".", "\\.") + "$") }).locator("input").click(); await sleep(150); }
await M.selectOption("#frN", "4");
await M.screenshot({ path: OUT + "/fresh-1-maker-dialog.png" });
await M.click("#frGo");
await M.waitForFunction(() => document.querySelectorAll("#list li").length === 8, null, { timeout: 5000 });
const title = await M.$eval("#title", (x) => x.value); assert.match(title, /^7\.4 \+ 7\.5 Fresh Review \(/, title);
await M.screenshot({ path: OUT + "/fresh-2-maker-set.png", fullPage: true });
await M.click("#save"); await sleep(2500);
const idx = await get("teacher/" + uid + "/games/index"), meta = idx.sets[idx.sets.length - 1];
const set = await get("teacher/" + uid + "/games/s_" + meta.id);
assert.deepEqual(set.cats.map((c) => [c.n, c.clues.length]), [["AL 7.4", 4], ["AL 7.5", 4]], "one category per standard");
assert.deepEqual(meta.per, ["5th"], "saved for 7th grade's period");
set.cats.forEach((c) => c.clues.forEach((k) => { assert.ok(k.ch && k.ch.length === 4 && k.ch.includes(k.a), "multiple choice with the answer: " + k.q); assert.ok((k.st || []).length >= 1, "steps: " + k.q); }));
console.log("saved set:", meta.title, "·", set.cats.map((c) => c.n + " x" + c.clues.length).join(", "), "· e.g.", set.cats[1].clues[0].q.slice(0, 70), "→", set.cats[1].clues[0].a);
const clues = set.cats.flatMap((c) => c.clues), clueOf = (t) => clues.find((k) => strip(k.q) === strip(t));
await M.close();

// ---- Vault Raid with the fresh set
const A1 = await ctx.newPage(); watch(A1, "remote");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=5th&vset=" + meta.id);
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
assert.ok((await A1.textContent("#livePanel")).includes(meta.title), "the Remote picks the fresh set for 5th period");
await A1.click("text=Open the room"); await A1.waitForSelector("text=Start the game", { timeout: 20000 });
const code = (await room()).code; console.log("room", code);
for (let i = 0; i < N; i++) await patch("rooms/" + code + "/p/bot" + i, { ni: i, code: "123", cn: Date.now(), at: Date.now() });
await sleep(2500); await A1.click("text=Start the game");
let run = true; const tally = names.map(() => ({ first: 0, firstRight: 0, last: -1, tries: 0 })), leaks = [];
const tiny = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"/>').toString("base64");
async function bot(i) {
  while (run) {
    await sleep(1200 + Math.random() * 1500);
    const s = await get("rooms/" + code + "/s/bot" + i); if (!s || !s.q || !run) continue;
    const q = s.q, T = tally[i];
    if (Object.keys(q).some((k) => !["n", "c", "t", "f", "ch"].includes(k))) leaks.push("bot" + i + " q has " + Object.keys(q).join(","));
    const k = clueOf(q.t); if (!k) { leaks.push("bot" + i + ": a question not in the set: " + q.t); continue; }
    if (q.n === T.last && T.tries >= 2) continue;
    const firstTry = q.n !== T.last; if (firstTry) { T.last = q.n; T.tries = 0; }
    const right = firstTry ? Math.random() < 0.6 : true, t = right ? k.a : k.ch.find((c) => c !== k.a);
    T.tries++; if (firstTry) { T.first++; if (right) T.firstRight++; }
    await patch("rooms/" + code + "/p/bot" + i, { a: { n: Date.now(), q: q.n, t }, img: tiny, iq: q.n, it: Date.now() });
    await sleep(1800);
  }
}
const bots = names.map((_, i) => bot(i));
await sleep(26000); run = false; await Promise.all(bots); await sleep(4000);
const scored = [];
for (let i = 0; i < N; i++) { const s = await get("rooms/" + code + "/s/bot" + i); scored.push([s.r, s.of, tally[i].firstRight, tally[i].first]); }
console.log("per bot [Remote right, Remote first tries, sent right, sent first tries]:", JSON.stringify(scored));
assert.deepEqual(leaks, [], leaks.slice(0, 5).join("\n"));
assert.ok(scored.every(([r, of, sr, sf]) => r === sr && of === sf), "the Remote scored every first try exactly as sent");
assert.ok(scored.reduce((a, s) => a + s[1], 0) >= N * 4, "the bots played (" + scored.reduce((a, s) => a + s[1], 0) + " first tries)");
await A1.screenshot({ path: OUT + "/fresh-3-play-remote.png" });
await A1.click("text=End the game"); await A1.click("text=Tap again to end");
await A1.waitForSelector("text=Game over", { timeout: 10000 }); await sleep(1500);

// ---- 4b: the exit ticket with fresh numbers
await A1.click("#livePanel button:has-text('Exit ticket')");
await A1.waitForSelector("text=Pick the exit ticket"); await A1.click("#livePanel button:has-text('Clear')");
await A1.waitForSelector("#livePanel .vrexpbank select, #livePanel select[aria-label=Standard]", { timeout: 20000 });
await A1.selectOption("#livePanel select[aria-label=Standard]", "7.5");
await A1.waitForSelector("#livePanel .vrexpfresh .vrexpq", { timeout: 20000 });
const fr = A1.locator("#livePanel .vrexpfresh .vrexpq");
console.log("fresh exit choices for 7.5:", await fr.count());
const k1 = await fr.nth(0).getAttribute("data-id"); await fr.nth(0).click();
const k2 = await fr.nth(2).getAttribute("data-id"); await fr.nth(2).click();
const other = await fr.nth(4).getAttribute("data-id");
console.log("New numbers buttons:", await A1.locator("#livePanel button:has-text('New numbers')").count());
await A1.locator("#livePanel .vrexpbar", { hasText: "Fresh numbers for 7.5" }).locator("button:has-text('New numbers')").click(); await sleep(1500);
const after = await A1.$$eval("#livePanel .vrexpfresh .vrexpq", (b) => b.map((x) => x.dataset.id));
console.log("picked", k1, k2, "other", other, "after", after.join(" "));
assert.ok(after.includes(k1) && after.includes(k2) && !after.includes(other), "New numbers: picked problems stay, the rest get new numbers");
await A1.screenshot({ path: OUT + "/fresh-4-exit-picker.png" });
await A1.click("#livePanel button:has-text('Start the exit ticket (2 questions)')");
await sleep(1500); const ex = (await room()).exit;
assert.deepEqual(ex.qis, [-1, -1], "two fresh questions");
const Fr = await import(new URL("../../js/fresh.js", import.meta.url).href), bt = (s) => String(s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").trim();
ex.qs.forEach((q, j) => {
  const k = [k1, k2][j].slice(2), at = k.indexOf("#"), p = Fr.build(k.slice(0, at), k.slice(at + 1));
  assert.equal(q.c, "AL 7.5"); assert.ok(q.ch.includes(q.a), "the answer is a choice"); assert.equal(q.a, bt(p.a), "the ticket's answer is the template's answer");
  console.log("exit question " + (j + 1) + ":", k, "·", q.q.slice(0, 70), "→", q.a);
});
const exitOf = (t) => ex.qs.findIndex((q) => strip(q.q) === strip(t));
const exitSent = {}; let erun = true;
async function exitBot(i) {
  while (erun) {
    await sleep(800 + Math.random() * 800);
    const s = await get("rooms/" + code + "/s/bot" + i); if (!s || !s.exit || !s.exit.q) continue;
    const q = s.exit.q; if (Object.keys(q).some((k) => !["n", "c", "t", "f", "ch"].includes(k))) leaks.push("exit q has " + Object.keys(q).join(","));
    if ((exitSent[i] || []).some((x) => x.n === q.n)) continue;
    const j = exitOf(q.t); if (j < 0) { leaks.push("exit question not on the ticket"); continue; }
    const right = i % 2 === 0, t = right ? ex.qs[j].a : ex.qs[j].ch.find((c) => c !== ex.qs[j].a);
    (exitSent[i] = exitSent[i] || []).push({ n: q.n, ok: right ? 1 : 0 });
    await patch("rooms/" + code + "/p/bot" + i, { a: { n: Date.now(), q: q.n, t } });
  }
}
const ebots = names.map((_, i) => exitBot(i));
for (let w = 0; w < 20; w++) { await sleep(1000); const r = await room(); if (Object.values(r.exit.res || {}).reduce((a, x) => a + x.length, 0) >= N * 2) break; }
erun = false; await Promise.all(ebots);
const res = (await room()).exit.res;
const got = names.map((_, i) => (res["bot" + i] || []).map((x) => x.ok).join("")), wantRes = names.map((_, i) => (i % 2 === 0 ? "11" : "00"));
console.log("exit ticket results per bot:", got.join(" "));
assert.deepEqual(got, wantRes, "the Remote checks fresh exit answers right");
assert.deepEqual(leaks, [], leaks.slice(0, 5).join("\n"));
await A1.screenshot({ path: OUT + "/fresh-5-exit-remote.png" });
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l));
await browser.close();
assert.deepEqual(errs, [], "no page errors: " + errs.slice(0, 4).join(" | "));
console.log("fresh games e2e passed");

// Cloudstead's Build Battle end to end (Dec 23 2026): the real Remote, join page and board, with the real database rules on. Two students
// build, one breaks a rule after it was met, time is up, the Remote reloads in the middle of judging, and the winners go up.
// Checks: no islands on the board before judging, no names with them, a broken rule never sent to it, stars kept over a reload, each student
// sees only their own stars, a student can't read the judging, and Close the room deletes it all.
// Needs what arena-e2e.mjs needs. Run: node tools/arena/battle-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
import * as W from "../../js/steadCore.js"; import { battleIsland } from "./stead/battle.js";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots", KIDS = 2, tag = "battle";
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
const rt = async (path) => (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json();
const rtj = async (path) => { const v = await rt(path); return v && v.j ? JSON.parse(v.j) : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, what) => { const t = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(300); } };
fs.mkdirSync(OUT, { recursive: true });
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
await fetch(RTDB + "/.json" + NS, { method: "DELETE", headers: OWN });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const prep = async (c) => {
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
};
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await prep(ctx);
const logs = [];
const watch = (pg, t) => { pg.on("pageerror", (e) => logs.push(t + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error" && !/favicon|404|ERR_|net::/.test(m.text())) logs.push(t + " " + m.text()); }); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben T.", "Cal M.", "Dee K.", "Eli P.", "Fay S."].slice(0, Math.max(KIDS, 4));
const clues = Array.from({ length: 15 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, clues }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teacharena", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "Adding", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
assert.ok((await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: "PUT", headers: OWN, body: "true" })).ok, "seed the host");
const ptr = async () => {
  const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/games/arena", { headers: { Authorization: "Bearer owner" } });
  if (!r.ok) return null; const j = await r.json(); return j.fields ? Object.fromEntries(Object.entries(j.fields).map(([k, v]) => [k, v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue)])) : null;
};

// ---- the Remote: Cloudstead, Build Battle, a theme and two rules
const R = await ctx.newPage(); watch(R, "remote"); await R.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1"); await R.waitForSelector("#livePanel", { timeout: 30000 }); await R.click("#livePanel .vrgamesw button:has-text('Live Arena')"); await R.waitForSelector("#livePanel .argamesw", { timeout: 20000 });
const pan = (t) => R.click("#livePanel button:has-text(\"" + t + "\")"), said = () => R.evaluate(() => document.getElementById("livePanel").innerText.replace(/\s+/g, " "));
await R.click("#livePanel .argamesw button:has-text('Cloudstead')"); await pan("Build Battle"); await pan("A castle"); const g7 = await R.evaluate(() => [...document.querySelectorAll("#livePanel .sbpick b")].map((x) => x.textContent)); console.log(tag, "rules offered", g7.join()); const two = g7.includes("Color mix") ? ["Color mix", "Solid box"] : ["Two prices", "Function towers"]; for (const t of two) await pan(t); await R.screenshot({ path: OUT + "/battle-setup.png" }); await pan("Open the room"); await R.waitForSelector("#livePanel button:has-text('Start the game')", { timeout: 20000 });
const P0 = await until(ptr, 10000, "the pointer"), code = P0.code; assert.equal(P0.game, "stead"); console.log(tag, "room", code);
const kids = [], enter = async (i) => { const c = await browser.newContext({ viewport: { width: 900, height: 560 } }); await prep(c); const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg; await pg.goto(BASE + "/play.html?emu&code=" + code); await pg.waitForSelector(".pname", { timeout: 20000 }); await pg.locator(".pname:not([disabled])", { hasText: names[i] }).first().click(); await pg.waitForSelector("button:has-text('Join the game')", { timeout: 15000 }); await pg.click("button:has-text('Join the game')"); await pg.waitForSelector(".arlobby, .buddyLobby, .bl3", { timeout: 20000 }).catch(() => {}); };
for (let i = 0; i < KIDS; i++) await enter(i); const host = () => rtj("rooms/" + code + "/s/_host"); await until(async () => { const g = await host(); return g && Object.keys(g.players).length === KIDS; }, 20000, "both students in");
await pan("Start the game"); for (const k of kids) { await k.waitForFunction(() => { const r = document.querySelector(".steadg"), c = document.querySelector(".wkcover"); return r && r.stead && r.stead.state().S && r.querySelector(".sdwar") && (!c || !c.offsetParent); }, null, { timeout: 60000 }); } console.log(tag, "both see the rules card");
/** Build what these readings say, check each rule, and say what the page has. */
const play = async (i, what) => { const S = await kids[i].evaluate(() => JSON.parse(JSON.stringify(document.querySelector(".steadg").stead.state().S))), l = S.ks.map((_, j) => { const t = W.nowRule(S, j); return [t, what[j] === "right" ? t.want : t.traps[0]]; }); return kids[i].evaluate(({ l, go }) => { const D = document.querySelector(".steadg").stead.debug, out = []; D.set({ x: 3, y: 29, z: 27, fly: true }); l.forEach((id, q) => { if (D.a[q] !== id && D.B.SOLID[id || 1]) out.push([q, id]); }); D.lay(out); if (go) document.querySelectorAll(".sdwgo").forEach(() => { const b = document.querySelector(".sdwgo"); if (b) b.click(); }); const s = D.G.S; return { sc: s.sc, ok: s.ok, bd: s.bd }; }, { l: [...battleIsland(S.sd, 2, l, 0)], go: what.go !== 0 }); };
const p0 = await play(0, ["right", "right"]), p1 = await play(1, ["right", "right"]); assert.deepEqual([p0.sc, p1.sc, p0.bd], [40, 40, 2]); for (const k of kids) await k.click("button:has-text(\"I'm finished\")"); await until(async () => Object.values((await host()).players).every((p) => p.sc === 40), 40000, "the Remote to count both"); console.log(tag, "the Remote agrees: 40 and 40");
await sleep(500); await play(1, { 0: "right", 1: "trap", go: 0 }); let v = await rtj("rooms/" + code + "/v"); assert.equal(v.way, "battle"); assert.deepEqual(v.gi, []);
await pan("End the game"); await pan("Tap again to end"); await until(async () => /2 of 2 islands are in/.test(await said()), 40000, "both islands"); await until(async () => /Ben T\. 1 of 2 rules/.test(await said()), 20000, "the island changed after the last answer"); console.log(tag, "time's up: the last changes came in with nothing else to send"); assert.deepEqual((await rtj("rooms/" + code + "/v")).gi, []); await R.screenshot({ path: OUT + "/battle-look.png" });
await pan("Start judging"); await sleep(700); const star = async (n) => { const nm = await R.textContent("#livePanel .sjhead span"); await R.locator("#livePanel .sjpick button").nth(n(nm) - 1).click(); return nm; }, pickStar = (nm) => (/^Ben/.test(nm) ? 5 : 2), first = await star(pickStar); await sleep(1800); v = await rtj("rooms/" + code + "/v"); assert.equal(v.gi.length, 2); assert.ok(v.gi.every((x) => x[1] === "")); assert.equal(v.jd.nm, ""); assert.equal(v.jd.ok.length, /^Ben/.test(first) ? 1 : 2); { const d = JSON.stringify(v); assert.ok(!/Not |not met|traps/.test(d)); } console.log(tag, "judging", first, JSON.stringify(v.jd)); assert.ok(await rtj("rooms/" + code + "/s/_i" + v.gb), "the island is there for the board to fetch");
await R.reload(); await R.waitForSelector("#livePanel .sjpick", { timeout: 40000 }); assert.equal(await R.textContent("#livePanel .sjhead span"), first); assert.equal(await R.locator("#livePanel .sjpick button.on").count(), pickStar(first)); console.log(tag, "the Remote reloaded: same island, same stars"); await R.screenshot({ path: OUT + "/battle-judge.png" });
const board = await ctx.newPage(); watch(board, "board"); await board.goto(BASE + "/board.html?emu&screen=live&period=1st"); await board.waitForSelector(".sdjudge", { timeout: 40000 }); await sleep(5000); const bt = await board.evaluate(() => document.querySelector(".wkst").innerText.replace(/\s+/g, " ")); assert.match(bt, /Build Battle: A castle/); assert.match(bt, /Island 1 of 2/); assert.ok(!/Ava|Ben/.test(bt)); await board.screenshot({ path: OUT + "/battle-board.png" }); console.log(tag, "the board:", bt);
await pan("Next island"); await R.waitForFunction(() => /Island 2 of 2/.test((document.querySelector("#livePanel .sjhead") || {}).textContent || ""), null, { timeout: 10000 }); const second = await star(pickStar); assert.notEqual(second, first); await until(async () => (await R.locator("#livePanel .sjpick button.on").count()) === pickStar(second), 5000, "the second island's stars"); { const h = await until(async () => { const x = await host(); return x.ws.every((w) => w.s) && x; }, 15000, "both islands' stars saved"); assert.deepEqual(Object.fromEntries(h.ws.map((w) => [h.players[w.id].nm.slice(0, 3), w.s])), { Ava: 2, Ben: 5 }, "each student has their own stars"); } await pan("Pick the winners"); await sleep(300); await pan("Show the winners"); v = await until(async () => { const x = await rtj("rooms/" + code + "/v"); return x.wn && x; }, 15000, "the winners"); assert.deepEqual(v.wn.map((x) => x[2]), [2, 5], "right math first, even with fewer stars"); const ends = await Promise.all(kids.map((k) => k.waitForSelector(".ptstars", { timeout: 20000 }).then(() => k.evaluate(() => document.querySelector(".ptiles").innerText.replace(/\s+/g, " "))))); assert.match(ends[0], /2 of 2 math rules.*★★ /); assert.match(ends[1], /1 of 2 math rules.*★★★★★ /); assert.ok(ends.every((x) => /^40 points/.test(x))); console.log(tag, "endings", JSON.stringify(ends)); await kids[1].screenshot({ path: OUT + "/battle-kid.png" });
const peek = await kids[1].evaluate(async (code) => { const { getDatabase, ref, get } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"), { getApp } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js"); const db = getDatabase(getApp("play"), "https://steers-class-board-default-rtdb.firebaseio.com"), t = async (p) => { try { await get(ref(db, "rooms/" + code + "/" + p)); return "ok"; } catch (e) { return "denied"; } }; return [await t("s/_host"), await t("s/_i1"), await t("p")]; }, code); assert.deepEqual(peek, ["denied", "denied", "denied"], "a student can't read the judging, an island or another student's entry");
await pan("Close the room"); await pan("Tap again to close"); await until(async () => !(await rt("rooms/" + code)), 15000, "the room to be gone"); console.log(tag, "closed: islands, stars and names are deleted");
const badLogs = logs.filter((l) => !/Failed to load resource|websocket|WebChannel|transport errored|ERR_CONNECTION|permission_denied|PERMISSION_DENIED/i.test(l)); if (badLogs.length) console.log(badLogs.slice(0, 12).join("\n")); assert.equal(badLogs.length, 0); console.log(tag, "ALL GOOD"); await browser.close(); process.exit(0);

// Paint Pier end to end (Dec 27 2026): the teacher's Remote opens a room, two students join on play.html with the real database
// rules on, share a yard, one freezes the other, the frozen one answers and comes back, and the Remote counts both.
// Needs what arena-e2e.mjs needs. Run: FMT=teams node tools/arena/paint-e2e.mjs <shots dir>      (FMT: ffa | teams)
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const GAME = "paint", FMT = process.env.FMT || "ffa", KIDS = +(process.env.KIDS || 2);
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
const rt = async (path) => (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json();
const rtj = async (path) => { const v = await rt(path); return v && v.j ? JSON.parse(v.j) : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, what) => { const t = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(300); } };
fs.mkdirSync(OUT, { recursive: true });
const tag = GAME + "-" + FMT;
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
await fetch(RTDB + "/.json" + NS, { method: "DELETE", headers: OWN });
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: [...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(" ") : []), "--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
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
const solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t || ""); return m ? String(+m[1] + +m[2]) : "0"; };
const ptr = async () => {
  const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/games/arena", { headers: { Authorization: "Bearer owner" } });
  if (!r.ok) return null; const j = await r.json(); return j.fields ? Object.fromEntries(Object.entries(j.fields).map(([k, v]) => [k, v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue)])) : null;
};

// ---- the Remote: pick Live Arena, the game and the format, then open the room
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
await R.waitForSelector("#livePanel", { timeout: 30000 });
await R.click("#livePanel .vrgamesw button:has-text('Live Arena')");
await R.waitForSelector("#livePanel .argamesw", { timeout: 20000 });
const gname = { drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid", wick: "Wickwood", paint: "Paint Pier" }[GAME], fname = { ffa: "Free-for-All", duel: "1v1", teams: "Teams" }[FMT];
await R.click("#livePanel .argamesw button:has-text('" + gname + "')");
await R.click("#livePanel .arfmtsw button:has-text('" + fname + "')");
await R.waitForSelector("#livePanel button:has-text('Open the room'):not([disabled])", { timeout: 30000 });
await R.screenshot({ path: OUT + "/" + tag + "-remote-setup.png" });
await R.click("#livePanel button:has-text('Open the room')");
await R.waitForSelector("#livePanel button:has-text('Start the game')", { timeout: 20000 });
const P0 = await until(ptr, 10000, "the pointer"); const code = P0.code;
console.log(tag, "room", code, "pointer", JSON.stringify(P0));
assert.equal(P0.kind, "arena"); assert.equal(P0.game, GAME); assert.equal(P0.fmt, FMT);
{ const d = await rtj("rooms/" + code + "/d"); assert.equal(d.kind, "arena"); assert.ok(!JSON.stringify(d).includes("\"qs\""), "no questions in the room doc"); }
{ const q = await rtj("rooms/" + code + "/s/_qs"); assert.ok(q && q.qs.length === 15, "questions saved for the teacher only"); }

// ---- students
const kids = [];
const enter = async (i) => {
  const c = await browser.newContext({ viewport: { width: 900, height: 500 } }); await prep(c);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg;
  await pg.goto(BASE + "/play.html?emu&code=" + code); await pg.waitForSelector(".pname", { timeout: 30000 });
  await pg.locator(".pname:not([disabled])", { hasText: names[i] }).first().click(); await pg.click("button:has-text('Join the game')", { timeout: 20000 });
};
for (let i = 0; i < 2; i++) { await enter(i); await kids[i].waitForSelector(".arlobby", { timeout: 20000 }); }
const host = async () => rtj("rooms/" + code + "/s/_host");
await until(async () => { const g = await host(); return g && Object.keys(g.players).length === 2; }, 20000, "all students in");
await R.click("#livePanel button:has-text('Start the game')");
for (const pg of kids) await pg.waitForFunction(() => { const w = document.querySelector(".paintg"); return w && w.bench && w.bench.match; }, null, { timeout: 90000 });
const uids = [], view = async (i) => rtj("rooms/" + code + "/s/" + uids[i]);
{ const g = await host(); for (let i = 0; i < 2; i++) uids[i] = Object.keys(g.players).find((x) => g.players[x].nm === names[i]); }
{ const v = await view(0); assert.ok(v.pp && v.pp.mt === 1 && v.pp.seats.length === 6, "a yard of six: " + JSON.stringify(v.pp)); assert.ok(v.qs.every((q) => !("a" in q)), "answers are scrambled"); console.log(tag, "yard", JSON.stringify(v.pp.seats.map((s) => s.nm + ":" + s.team))); }
for (const pg of kids) { await pg.click(".ptgo"); }
await until(async () => { const y = await rt("rooms/" + code + "/g/m1"); return y && uids.every((u) => typeof y[u] === "string"); }, 30000, "both students are in the yard");
console.log(tag, "yard lines", JSON.stringify(Object.values(await rt("rooms/" + code + "/g/m1")).map((t) => t.length)));

// each sees the other where they are
const put = (pg, x, z) => pg.evaluate(({ x, z }) => { const b = document.querySelector(".paintg").bench; Object.assign(b.me, { x, z, y: 0, shield: 0 }); }, { x, z });
await put(kids[0], 16, -18); await put(kids[1], 23, -18);
await until(() => kids[0].evaluate((u) => { const p = document.querySelector(".paintg").bench.match.players.find((q) => q.id === u); return Math.abs(p.x - 23) < 0.5; }, uids[1]), 30000, "student 1 sees student 2 move");
// computer players out of the way, then student 1 freezes student 2 by aiming and holding F
for (const pg of kids) await pg.evaluate(() => { for (const p of document.querySelector(".paintg").bench.match.players) if (p.bot) { Object.assign(p, { x: -25, z: 16 }); p.bot.skill = { ...p.bot.skill, react: 999, turn: 0 }; p.bot.path = []; p.bot.goal = { x: -25, z: 16 }; } });
const enemy = await kids[0].evaluate((u) => { const b = document.querySelector(".paintg").bench, p = b.match.players.find((q) => q.id === u); if (b.match.teams && p.team === b.me.team) return false; const d = Math.hypot(p.x - b.me.x, p.z - b.me.z); b.look(Math.atan2(-(p.x - b.me.x), -(p.z - b.me.z)), Math.atan2(0.8 - 1.36 + 1.6 * (d / 46) ** 2, d)); return true; }, uids[1]);
assert.ok(enemy || FMT === "teams", "they can hit each other");
if (enemy) {
  await kids[0].keyboard.down("f");
  await kids[1].waitForFunction(() => document.querySelector(".paintg").bench.me.frozen, null, { timeout: 60000 }); await kids[0].keyboard.up("f"); console.log(tag, "student 2 is frozen on their own screen");
  await kids[1].waitForSelector(".wkq .pform", { timeout: 60000 }); await kids[1].screenshot({ path: OUT + "/" + tag + "-kid-question.png" });
  // a right answer brings them back
  await kids[1].evaluate(() => { const b = document.querySelector(".paintg").bench, S = b.G.S, q = document.querySelector(".wkq .arqt").textContent, m = /(\d+) \+ (\d+)/.exec(q); b.answer = String(+m[1] + +m[2]); });
  const ans = await kids[1].evaluate(() => document.querySelector(".paintg").bench.answer);
  { const r = await kids[1].locator("#padhost").boundingBox(), x = r.x + r.width * 0.75, y = r.y + r.height * 0.35; await kids[1].mouse.move(x, y); await kids[1].mouse.down(); await kids[1].mouse.move(x + 60, y + 30, { steps: 8 }); await kids[1].mouse.up(); }   // this room asks for work on the pad
  await kids[1].fill(".wkq .pform input.ptext", ans); await kids[1].click(".wkq .arsubmit");
  await kids[1].waitForFunction(() => !document.querySelector(".paintg").bench.me.frozen, null, { timeout: 30000 }).catch(async (e) => { await kids[1].screenshot({ path: OUT + "/" + tag + "-stuck.png" }); throw e; }); console.log(tag, "a right answer thawed them");
  await until(async () => { const g = await host(); return g.players[uids[0]].b.tg === 1 && g.players[uids[0]].sc === 100 && g.players[uids[1]].b.r === 1 && g.players[uids[1]].sc === 100; }, 60000, "the Remote counted the freeze and the answer").catch(async (e) => { const g = await host(); console.log(JSON.stringify(uids.map((u) => g.players[u].b))); throw e; });
  console.log(tag, "the Remote agrees");
}
// nobody writes another student's line
const tries = await kids[0].evaluate(async ({ code, other }) => {
  const { getDatabase, ref, set } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"), { getApp } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js"), { getAuth } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
  const app = getApp("play"), me = getAuth(app).currentUser.uid, db = getDatabase(app, "https://steers-class-board-default-rtdb.firebaseio.com");
  const tryIt = async (path, v) => { try { await set(ref(db, "rooms/" + code + "/g/" + path), v); return "ok"; } catch (e) { return "denied"; } };
  return { other: await tryIt("m1/" + other, "x"), tooLong: await tryIt("m1/" + me, "x".repeat(3001)), notText: await tryIt("m1/" + me, { a: 1 }), oddYard: await tryIt("zz/" + me, "x") };
}, { code, other: uids[1] });
console.log(tag, "rules", JSON.stringify(tries)); assert.deepEqual(tries, { other: "denied", tooLong: "denied", notText: "denied", oddYard: "denied" });
await R.screenshot({ path: OUT + "/" + tag + "-remote-play.png" });
// the board's picture
const B = await ctx.newPage(); watch(B, "board"); await B.setViewportSize({ width: 1920, height: 1080 }); await B.goto(BASE + "/board.html?emu"); await B.waitForSelector(".ptboard", { timeout: 40000 }).catch(() => console.log(tag, "board did not show the scoreboard")); await B.screenshot({ path: OUT + "/" + tag + "-board.png" });
await R.click("#livePanel button:has-text('End the game')"); await R.click("#livePanel button:has-text('Tap again to end')");
await kids[0].waitForSelector(".ardone", { timeout: 30000 }); await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-done.png" });
await sleep(1500);
await R.click("#livePanel button:has-text('Close the room')"); await R.click("#livePanel button:has-text('Tap again to close')");
await until(async () => (await rt("rooms/" + code)) === null, 20000, "room deleted");
const badLogs = logs.filter((l) => !/Failed to load resource|websocket|WebChannel|transport errored|ERR_CONNECTION|permission_denied|PERMISSION_DENIED/i.test(l)); if (badLogs.length) console.log(badLogs.slice(0, 12).join("\n"));
assert.equal(badLogs.filter((l) => /PAGEERROR/.test(l)).length, 0, "no page errors");
console.log(tag, "paint e2e: passed"); await browser.close(); process.exit(0);

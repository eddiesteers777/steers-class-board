// Wickwood end to end (Dec 21 2026): the teacher's Remote opens a room, students join on play.html as anonymous guests with the
// real database rules on, play, drop off glow, reload, one joins late, and the game ends.
// Checks: the drop-off list is saved and re-checked by the Remote; nobody can write someone else's list or a list that's too
// long; answers never reach a student in plain text; few saves; Game over; Close the room deletes it all.
// Needs what arena-e2e.mjs needs. Run: FMT=ffa node tools/arena/wick-e2e.mjs <shots dir>      (FMT: ffa | teams)
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const GAME = "wick", FMT = process.env.FMT || "ffa", KIDS = +(process.env.KIDS || 2);
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
const rt = async (path) => (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json();
const rtj = async (path) => { const v = await rt(path); return v && v.j ? JSON.parse(v.j) : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, what) => { const t = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(300); } };
fs.mkdirSync(OUT, { recursive: true });
const tag = GAME + "-" + FMT;
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
await fetch(RTDB + "/.json" + NS, { method: "DELETE", headers: OWN });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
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
const gname = { drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid", wick: "Wickwood" }[GAME], fname = { ffa: "Free-for-All", duel: "1v1", teams: "Teams" }[FMT];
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
  const c = await browser.newContext({ viewport: { width: 480, height: 400 } }); await prep(c); await c.addInitScript(() => localStorage.setItem("anchor-3d", "off"));
  const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg;
  await pg.goto(BASE + "/play.html?emu&code=" + code); await pg.waitForSelector(".pname", { timeout: 20000 });
  await pg.locator(".pname:not([disabled])", { hasText: names[i] }).first().click(); await pg.waitForSelector("button:has-text('Join the game')", { timeout: 15000 }).catch(async (e) => { await pg.screenshot({ path: OUT + "/" + tag + "-stuck.png" }); console.log("stuck at", (await pg.evaluate(() => document.body.innerText)).slice(0, 400)); throw e; }); await pg.click("button:has-text('Join the game')");
};
for (let i = 0; i < KIDS; i++) { await enter(i); await kids[i].waitForSelector(".arlobby", { timeout: 15000 }); }
const host = async () => rtj("rooms/" + code + "/s/_host");
await until(async () => { const g = await host(); return g && Object.keys(g.players).length === KIDS; }, 15000, "all students in");
await R.screenshot({ path: OUT + "/" + tag + "-remote-lobby.png" });
await R.click("#livePanel button:has-text('Start the game')");
const started = (pg) => pg.waitForFunction(() => { const w = document.querySelector(".wickg"); return w && w.wick && w.wick.state().S; }, null, { timeout: 30000 });
await Promise.all(kids.map(started));
const g0 = await host(), idOf = async (i) => { const g = await host(); return Object.keys(g.players).find((x) => g.players[x].nm === names[i]); }, me = await idOf(0), other = await idOf(1);

// what a student is sent: no answers in plain text
{ const v = await rtj("rooms/" + code + "/s/" + me); assert.ok(v.wk && v.qs.length === 15); assert.ok(v.qs.every((q) => !("a" in q) && !("al" in q)), "answers are scrambled"); assert.ok(!v.qs.some((q) => JSON.stringify(q).includes('"' + solve(q.t) + '"')), "no answer in sight"); }

// the database rules for the new field
const tries = await kids[0].evaluate(async ({ code, other }) => {
  const { getDatabase, ref, update, get } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"), { getApp } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js"), { getAuth } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
  const app = getApp("play"), me = getAuth(app).currentUser.uid, db = getDatabase(app, "https://steers-class-board-default-rtdb.firebaseio.com");
  const tryIt = async (fn) => { try { await fn(); return "ok"; } catch (e) { return "denied"; } }, at = (id) => ref(db, "rooms/" + code + "/p/" + id);
  return {
    otherList: await tryIt(() => update(at(other), { tl: { n: 1, d: "[]" } })), tooLong: await tryIt(() => update(at(me), { tl: { n: 1, d: "x".repeat(6001) } })), notText: await tryIt(() => update(at(me), { tl: { n: 1, d: 5 } })), notNumber: await tryIt(() => update(at(me), { tl: { n: "1", d: "[]" } })),
    extra: await tryIt(() => update(at(me), { tl: { n: 1, d: "[]", sc: 9 } })), half: await tryIt(() => update(at(me), { tl: { n: 1 } })), readOther: await tryIt(() => get(at(other))), readHost: await tryIt(() => get(ref(db, "rooms/" + code + "/s/_host"))), readQs: await tryIt(() => get(ref(db, "rooms/" + code + "/s/_qs"))), writeStage: await tryIt(() => update(ref(db, "rooms/" + code + "/v"), { j: "{}" })), readStage: await tryIt(() => get(ref(db, "rooms/" + code + "/v"))),
  };
}, { code, other });
console.log(tag, "rules", JSON.stringify(tries));
assert.deepEqual(tries, { otherList: "denied", tooLong: "denied", notText: "denied", notNumber: "denied", extra: "denied", half: "denied", readOther: "denied", readHost: "denied", readQs: "denied", writeStage: "denied", readStage: "ok" });

// play: right answers, finds, a drop-off, one save each time
const play = (pg, rounds, miss) => pg.evaluate(({ rounds, miss }) => {
  const w = document.querySelector(".wickg").wick, d = w.debug, solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t); return String(+m[1] + +m[2]); };
  for (let k = 0; k < rounds; k++) { for (let i = 0; i < 3; i++) d.happen(["a", w.state().S.dk[0], miss && !i ? "0" : solve(w.debug.qs()[w.state().S.dk[0]].q)]); for (let i = 0; i < 8; i++) d.happen(["g", 0, 1]); d.happen(["d"]); w.save(); }
  const S = w.state().S; return { sc: S.sc, en: S.en, r: S.r, n: S.n };
}, { rounds, miss });
const agrees = async (i, s) => { const id = await until(() => idOf(i), 24000, names[i] + " is in the Remote's copy"); await until(async () => { const p = (await host()).players[id]; return p && p.b.en === s.en; }, 24000, names[i] + "'s list reached the Remote").catch(async (e) => { console.log("sent", JSON.stringify(await rt("rooms/" + code + "/p/" + id)), "\nRemote has", JSON.stringify(((await host()).players[id] || {}).b), "\npage has", JSON.stringify(await kids[i].evaluate(() => { const w = document.querySelector(".wickg"), x = w && w.wick.state(); return x ? [x.S.en, x.list.length, x.base] : document.body.innerText.slice(0, 200); })), "\nRemote panel", (await R.textContent("#livePanel")).slice(0, 300), logs.slice(-6)); throw e; }); const p = (await host()).players[id]; assert.equal(p.sc, s.sc, "same points"); assert.equal(p.r, s.r); assert.equal(p.n, s.n); };
const s0 = await play(kids[0], 3, false), s1 = await play(kids[1], 1, true); assert.ok(s0.sc >= 24 && s1.r === 2 && s1.n === 3); await agrees(0, s0); await agrees(1, s1); console.log(tag, "the Remote agrees", JSON.stringify([s0, s1]));
{ const v = await rtj("rooms/" + code + "/v"); assert.equal(v.kd.length, KIDS); assert.ok(!/"lg"|"y":/.test(JSON.stringify(v)), "no mistakes on the board's scoreboard"); }

// reload in the middle: the same game comes back, and the next drop-off counts
await kids[0].reload(); await started(kids[0]); const back = await kids[0].evaluate(() => { const S = document.querySelector(".wickg").wick.state().S; return { sc: S.sc, en: S.en }; }); assert.deepEqual(back, { sc: s0.sc, en: s0.en }, "the game is still there after a reload"); await agrees(0, await play(kids[0], 1, false));

// someone joins late
await enter(KIDS); await started(kids[KIDS]); await agrees(KIDS, await play(kids[KIDS], 1, false)); console.log(tag, "a late student plays too");

// the Remote reloads: it picks the game up and keeps counting
await R.reload(); await R.waitForSelector("#livePanel button:has-text('Pause')", { timeout: 40000 }); await agrees(1, await play(kids[1], 1, false)); console.log(tag, "the Remote came back");

await R.click("#livePanel button:has-text('Pause')"); await kids[0].waitForSelector("#ppause", { timeout: 10000 }); await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-pause.png" });
await R.click("#livePanel button:has-text('Resume')"); await kids[0].waitForSelector("#ppause", { state: "detached", timeout: 10000 });
await R.screenshot({ path: OUT + "/" + tag + "-remote-play.png" });
// a find still in the pack when time runs out counts
const last = await kids[0].evaluate(() => { const w = document.querySelector(".wickg").wick; w.debug.happen(["g", 0, 1]); const S = w.state().S; return { sc: S.sc, load: S.load }; }); assert.ok(last.load > 0);
await R.click("#livePanel button:has-text('End the game')"); await R.click("#livePanel button:has-text('Tap again to end')");
await kids[0].waitForSelector(".ardone", { timeout: 20000 }); { const p = (await host()).players[me]; assert.equal(p.sc, last.sc + last.load, "the last find counted"); }
await until(async () => (await host()).pfSaved, 15000, "profiles saved"); await sleep(800);
await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-done.png" }); { const f = await R.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), g = () => { n++; performance.now() - t > 1000 ? r(n) : requestAnimationFrame(g); }; g(); })); console.log(tag, "Remote at the end draws", f, "frames a second"); await R.screenshot({ path: OUT + "/" + tag + "-remote-done.png", timeout: 12000 }).catch(() => console.log("no picture of the Remote at the end")); }
await R.click("#livePanel button:has-text('Close the room')"); await R.click("#livePanel button:has-text('Tap again to close')");
await until(async () => (await rt("rooms/" + code)) === null, 15000, "room deleted");
const badLogs = logs.filter((l) => !/Failed to load resource|websocket|WebChannel|transport errored|ERR_CONNECTION|permission_denied|PERMISSION_DENIED/i.test(l)); if (badLogs.length) console.log(badLogs.slice(0, 12).join("\n"));
assert.equal(badLogs.filter((l) => /PAGEERROR/.test(l)).length, 0, "no page errors");
console.log(tag, "wickwood e2e: passed"); await browser.close(); process.exit(0);

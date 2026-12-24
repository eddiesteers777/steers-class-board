// Live Arena end to end (Dec 17 2026): the teacher's Remote opens a Live Arena room, 4 students join on play.html in their
// own browsers (anonymous guests, the real database rules on), answer, make moves, and the board shows the scoreboard.
// Checks: the answers and the mines never reach a student; a student can't write another student's entry or a bad move;
// garbage lines in 1v1 Block Drop; a shared team board; Pause; Game over with profiles; Close the room deletes it all.
// Needs: the emulators (auth 9099, firestore 8080, database 9000: firebase emulators:start --only auth,firestore,database),
// python3 -m http.server 5000 --bind 127.0.0.1 in the repo root, Playwright, and FIREBASE_SDK pointing at firebase@12.1.0's files.
// Run: GAME=drop FMT=duel node tools/arena/arena-e2e.mjs <shots dir>      (GAME: drop | merge | grid · FMT: ffa | duel | teams)
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const GAME = process.env.GAME || "drop", FMT = process.env.FMT || "duel", KIDS = +(process.env.KIDS || 4);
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
const gname = { drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid" }[GAME], fname = { ffa: "Free-for-All", duel: "1v1", teams: "Teams" }[FMT];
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

// ---- the board: the stage follows rooms/{code}/v
// Dec 24: in a browser of its own, like the Promethean. As a second tab beside the Remote it could sign the Remote out for a moment (QUEUE 369).
const bctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await prep(bctx);
{ const p = await bctx.newPage(); await p.goto(BASE + "/__t.html?emu&pack=calera"); await p.evaluate(async () => { const { auth } = await import("/js/firebase.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"); await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teacharena", email: "teacher@example.com", email_verified: true, name: "Test Teacher" }))); }); await sleep(800); await p.close(); }
const B = await bctx.newPage(); watch(B, "board");
await B.goto(BASE + "/board.html?emu&screen=live&period=1st");

// ---- students
const kids = [];
for (let i = 0; i < KIDS; i++) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await prep(c);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 20000 });
  await pg.locator(".pname").nth(i).click();
  await pg.waitForSelector("button:has-text('Join the game')", { timeout: 15000 });
  if (i === 0) await pg.screenshot({ path: OUT + "/" + tag + "-kid-join.png" });
  await pg.click("button:has-text('Join the game')");
  await pg.waitForSelector(".arlobby", { timeout: 15000 });
}
const host = async () => rtj("rooms/" + code + "/s/_host");
await until(async () => { const g = await host(); return g && Object.keys(g.players).length === KIDS; }, 15000, "all students in");
const g0 = await host();
console.log(tag, "players", Object.values(g0.players).map((p) => p.nm + (FMT === "teams" ? "/t" + p.tm : "")).join(", "), FMT === "duel" ? "matches " + JSON.stringify(g0.matches.map((m) => m.map((id) => g0.players[id].nm))) : "");
if (FMT === "duel") assert.equal(g0.matches.length, Math.floor(KIDS / 2), "paired up");
if (FMT === "teams") assert.ok(g0.tn >= 2, "at least 2 teams");
await sleep(1500);
await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-lobby.png" });
await R.screenshot({ path: OUT + "/" + tag + "-remote-lobby.png" });
await B.screenshot({ path: OUT + "/" + tag + "-board-lobby.png" });

// A student can't write another student's entry, a field the rules don't know, or a bad move.
{
  const other = Object.keys(g0.players).find((id) => g0.players[id].nm !== names[0]);
  const res = await kids[0].evaluate(async ({ code, other }) => {
    const { getDatabase, ref, update, connectDatabaseEmulator, get } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js");
    const { getApp } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js");
    const { getAuth } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
    const app = getApp("play"), me = getAuth(app).currentUser.uid, db = getDatabase(app, "https://steers-class-board-default-rtdb.firebaseio.com");
    const tryIt = async (fn) => { try { await fn(); return "ok"; } catch (e) { return "denied"; } };
    return {
      otherEntry: await tryIt(() => update(ref(db, "rooms/" + code + "/p/" + other), { at: 1 })),
      badField: await tryIt(() => update(ref(db, "rooms/" + code + "/p/" + me), { sc: 999 })),
      badMove: await tryIt(() => update(ref(db, "rooms/" + code + "/p/" + me), { mv: { n: 1, d: "<script>" } })),
      longMove: await tryIt(() => update(ref(db, "rooms/" + code + "/p/" + me), { mv: { n: 1, d: "a".repeat(60) } })),
      readOther: await tryIt(() => get(ref(db, "rooms/" + code + "/s/" + other))),
      readHost: await tryIt(() => get(ref(db, "rooms/" + code + "/s/_host"))),
      readQs: await tryIt(() => get(ref(db, "rooms/" + code + "/s/_qs"))),
      readStage: await tryIt(() => get(ref(db, "rooms/" + code + "/v"))),
      writeStage: await tryIt(() => update(ref(db, "rooms/" + code + "/v"), { j: "{}" })),
    };
  }, { code, other }).catch((e) => ({ err: String(e) }));
  console.log(tag, "rules", JSON.stringify(res));
  assert.deepEqual(res, { otherEntry: "denied", badField: "denied", badMove: "denied", longMove: "denied", readOther: "denied", readHost: "denied", readQs: "denied", readStage: "ok", writeStage: "denied" });
}

await R.click("#livePanel button:has-text('Start the game')");
await kids[0].waitForSelector("#arq .pq", { timeout: 15000 });
await sleep(800);

async function answer(pg, right) {
  await pg.waitForSelector("#arq .pq", { timeout: 15000 });
  const t = await pg.textContent("#arq .pq");
  await pg.locator("#arq .pafield input:visible").first().fill(right ? solve(t) : "1");
  await pg.click("#arq .arsubmit");
  await pg.waitForFunction((t) => { const q = document.querySelector("#arq .pq"); return q && q.textContent !== t && document.querySelector("#arq .arfb"); }, t, { timeout: 15000 });
}
async function moves(pg, n) {
  for (let k = 0; k < n; k++) {
    if (GAME === "drop") {
      await pg.waitForSelector("#ardropbtn:not([disabled])", { timeout: 10000 });
      const shift = (k % 5) - 2; for (let s = 0; s < Math.abs(shift); s++) await pg.click(shift < 0 ? ".arctl button[aria-label='Move left']" : ".arctl button[aria-label='Move right']");
      await pg.click("#ardropbtn");
    } else if (GAME === "merge") {
      for (const d of ["Slide left", "Slide down", "Slide right", "Slide up"]) { const before = await pg.evaluate(() => document.getElementById("artk").textContent); await pg.click(".arctl button[aria-label='" + d + "']"); await sleep(150); const after = await pg.evaluate(() => document.getElementById("artk").textContent); if (after !== before) break; }
    } else {
      const cells = await pg.$$("#arboard button.cv:not(.dig)"); if (!cells.length) break;
      await cells[Math.floor(cells.length / 2) + k].click();
    }
    await sleep(350);
  }
}
// Each student: 1 right answer, its moves; student 1 misses once (their answer stays private).
for (let round = 0; round < 3; round++) {
  for (let i = 0; i < KIDS; i++) {
    const pg = kids[i];
    await answer(pg, !(i === 1 && round === 0));
    if (!(i === 1 && round === 0)) await moves(pg, GAME === "drop" ? 1 : 2);
  }
}
await sleep(1500);
await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-play.png" });
await kids[1].screenshot({ path: OUT + "/" + tag + "-kid-miss.png" });
// what a student is sent: no answers, no mines
for (let i = 0; i < KIDS; i++) {
  const id = Object.keys(g0.players).find((x) => g0.players[x].nm === names[i]);
  const v = await rtj("rooms/" + code + "/s/" + id);
  assert.ok(v && v.q && !("a" in v.q), "no answer in the question");
  assert.ok(!JSON.stringify(v.me || {}).includes("\"m\""), "no mines on the student's board");
  if (i === 1) assert.ok(v.r === 2 && v.of === 3, "the miss counted, the next ones right: " + v.r + " of " + v.of);
}
{
  const g = await host(), ps = Object.values(g.players);
  console.log(tag, "scores", ps.map((p) => p.nm + " " + p.sc + " tk" + p.tk + " mn" + p.mn).join(" · "));
  assert.ok(ps.every((p) => p.r >= 2), "answers checked");
  // Dec 24: a few swipes can join nothing (about 1 student in 40), and 0 is the right score then: no tile bigger than a 4
  if (GAME !== "grid") assert.ok(ps.every((p) => p.sc > 0 || (GAME === "merge" && p.mn > 0 && p.b && !/[3-9a-z]/.test(p.b.c))), "every student scored");
  if (AC_shared()) assert.ok(Object.keys(g.tb || {}).length >= 2, "a shared board per team");
  if (GAME === "grid") {
    const boards = AC_shared() ? Object.values(g.tb) : ps.map((p) => p.b);
    assert.ok(boards.some((b) => /[0-8x]/.test(b.c)), "squares dug");
  }
}
function AC_shared() { return FMT === "teams" && (GAME === "merge" || GAME === "grid"); }

// 1v1 and Teams Block Drop: a cleared row sends garbage to an opponent. Kid 0 plays well (a simple placement search,
// through the page's own buttons) until a row clears.
if (GAME === "drop" && FMT !== "ffa") {
  const AC = await import("../../js/arenaCore.js");
  const me = Object.keys(g0.players).find((x) => g0.players[x].nm === names[0]);
  const gotBefore = Object.fromEntries(Object.entries((await host()).players).map(([id, p]) => [id, p.gr || 0]));
  const best = (c, p) => {
    let top = null;
    for (let r = 0; r < 4; r++) { const g = AC.xRange(p, r); for (let x = g.min; x <= g.max; x++) {
      const res = AC.place(c, p, r, x); if (!res || res.top) continue;
      const b = res.b, hs = []; let holes = 0;
      for (let cx = 0; cx < AC.DW; cx++) { let seen = false, h = 0; for (let y = 0; y < AC.DH; y++) { const f = b[y * AC.DW + cx] !== "."; if (f && !seen) { seen = true; h = AC.DH - y; } if (!f && seen) holes++; } hs.push(h); }
      const bump = hs.slice(1).reduce((a, h, i) => a + Math.abs(h - hs[i]), 0), sc = res.lines * 100 - holes * 9 - hs.reduce((a, h) => a + h, 0) * 0.6 - bump;
      if (!top || sc > top.sc) top = { r, x, sc, min: g.min };
    } }
    return top;
  };
  for (let k = 0; k < 24; k++) {
    await answer(kids[0], true);
    await kids[0].waitForSelector("#ardropbtn:not([disabled])", { timeout: 10000 });
    const v = await rtj("rooms/" + code + "/s/" + me), p = v.me.nx[0], pick = best(v.me.c, p);
    for (let i = 0; i < pick.r; i++) await kids[0].click(".arctl button[aria-label='Turn']");
    for (let i = 0; i < 8; i++) await kids[0].click(".arctl button[aria-label='Move left']");
    for (let i = 0; i < pick.x - AC.xRange(p, pick.r).min; i++) await kids[0].click(".arctl button[aria-label='Move right']");
    await kids[0].click("#ardropbtn");
    await until(async () => (await host()).players[me].mn > v.mn, 8000, "the drop applied");
    if (((await host()).players[me].ln || 0) > 0) break;
  }
  const g = await host(), sent = Object.entries(g.players).filter(([id]) => id !== me).reduce((a, [id, p]) => a + (p.gr || 0) - (gotBefore[id] || 0), 0);
  console.log(tag, "rows cleared", g.players[me].ln, "garbage lines sent", g.players[me].gs, "received by others", sent, (g.feed || []).filter((f) => f.k === "line").length, "line events");
  assert.ok(g.players[me].ln > 0, "kid 0 cleared a row");
  if (FMT === "duel") { const opp = g.matches.find((m) => m.includes(me)).filter((x) => x !== me); assert.ok(opp.some((id) => (g.players[id].gr || 0) > (gotBefore[id] || 0)), "the opponent got garbage"); }
  if (FMT === "teams") assert.ok(Object.entries(g.players).some(([id, p]) => p.tm !== g.players[me].tm && (p.gr || 0) > (gotBefore[id] || 0)), "another team got garbage");
  await sleep(1500);
  const oppPage = kids.find((pg, i) => { const id = Object.keys(g.players).find((x) => g.players[x].nm === names[i]); return id !== me && (g.players[id].gr || 0) > (gotBefore[id] || 0); });
  if (oppPage) await oppPage.screenshot({ path: OUT + "/" + tag + "-kid-garbage.png" });
}

await sleep(1500);
await B.screenshot({ path: OUT + "/" + tag + "-board-play.png" });
await R.screenshot({ path: OUT + "/" + tag + "-remote-play.png" });
{ const v = await rtj("rooms/" + code + "/v"); assert.ok(v && v.status === "play", "the board's scoreboard"); assert.ok(!/"y"|"lg"|"a":/.test(JSON.stringify(v)), "no answers or mistakes on the board's scoreboard"); }

// Pause, then end (tap twice)
await R.click("#livePanel button:has-text('Pause')");
await kids[0].waitForSelector("#ppause", { timeout: 10000 });
await R.click("#livePanel button:has-text('Resume')");
await kids[0].waitForSelector("#ppause", { state: "detached", timeout: 10000 });
await R.click("#livePanel button:has-text('End the game')"); await R.click("#livePanel button:has-text('Tap again to end')");
await kids[0].waitForSelector(".ardone", { timeout: 15000 });
console.log(tag, "board done layout", JSON.stringify(await B.evaluate(() => { const e = document.querySelector(".ardone"); if (!e) return null; const r = e.getBoundingClientRect(), pr = e.parentElement.getBoundingClientRect(), cs = getComputedStyle(e.parentElement); return { box: [r.x, r.width], parent: [pr.x, pr.width, cs.display, cs.gridTemplateColumns, e.parentElement.className] }; })));
await until(async () => (await host()).pfSaved, 15000, "profiles saved");
await sleep(2000);
await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-done.png" });
await B.screenshot({ path: OUT + "/" + tag + "-board-done.png" });
await R.screenshot({ path: OUT + "/" + tag + "-remote-done.png" });
{
  const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/rosters", { headers: { Authorization: "Bearer owner" } });
  const j = await r.json(); const docs = (j.documents || []).map((d) => d.name.split("/").pop());
  console.log(tag, "roster docs", docs.join(","));
}
// Close the room: tap twice. Everything under rooms/{code} goes.
await R.click("#livePanel button:has-text('Close the room')"); await R.click("#livePanel button:has-text('Tap again to close')");
await until(async () => (await rt("rooms/" + code)) === null, 15000, "room deleted");
await until(async () => { const p = await ptr(); return p && p.status === "none"; }, 10000, "pointer cleared");
await sleep(1500);
await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-closed.png" });
const bad = logs.filter((l) => !/Failed to load resource|websocket|WebChannel|transport errored|ERR_CONNECTION/i.test(l));
if (bad.length) console.log(tag, "page errors:\n" + bad.slice(0, 20).join("\n"));
assert.equal(bad.filter((l) => /PAGEERROR/.test(l)).length, 0, "no page errors");
console.log(tag, "arena e2e: passed");
await browser.close();

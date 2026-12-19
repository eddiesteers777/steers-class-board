// Live Arena load test (Dec 18 2026): a whole class in one room. The teacher's Remote runs in a real browser slowed to about
// a Chromebook's speed (4x CPU throttle), the board shows the room at 1920 x 1080, 2 students play on play.html in their own
// browsers, and the rest of the class is simulated: each writes exactly what play.html writes to rooms/{code}/p/{them}
// ({ ni } to join, { a: { n, q, t } } to answer, { mv: { n, d } } for moves), reads only its own view, answers in 2 to 5 s
// (about 85% right) and makes its moves. Measures: how long an answer takes to come back (simulated and on the real
// page), how busy the Remote's main thread is, long tasks, the size of what is saved, and that no answer or move is lost.
// Simulated students write with the emulator's owner token (the real rules are checked in arena-e2e.mjs, not here).
// Needs what arena-e2e.mjs needs. Run: GAME=drop FMT=duel KIDS=25 PLAY_S=90 node tools/arena/arena-load-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
import * as AC from "../../js/arenaCore.js";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const GAME = process.env.GAME || "drop", FMT = process.env.FMT || "duel", KIDS = +(process.env.KIDS || 25), REAL = 2, PLAY_S = +(process.env.PLAY_S || 90);
const THROTTLE = +(process.env.THROTTLE || 4);
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
const rt = async (path) => (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json();
const rtj = async (path) => { const v = await rt(path); return v && v.j ? JSON.parse(v.j) : null; };
const patch = (path, body) => fetch(RTDB + "/" + path + ".json" + NS, { method: "PATCH", headers: Object.assign({ "Content-Type": "application/json" }, OWN), body: JSON.stringify(body) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, what) => { const t = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(300); } };
const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
fs.mkdirSync(OUT, { recursive: true });
const tag = "load-" + GAME + "-" + FMT + "-" + KIDS;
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
const watch = (pg, t) => { pg.on("pageerror", (e) => logs.push(t + " PAGEERROR " + e.message)); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const FIRST = ["Ava", "Ben", "Cal", "Dee", "Eli", "Fay", "Gus", "Hal", "Ivy", "Jo", "Kai", "Lea", "Max", "Nia", "Oz", "Pia", "Quin", "Rae", "Sam", "Tia", "Uma", "Vic", "Wes", "Xan", "Yara", "Zed", "Abe", "Bea", "Cy", "Dot"];
const names = FIRST.slice(0, KIDS).map((n, i) => n + " " + "RTMKPSLBCDFGHJNVWZQXYAEOUI"[i] + ".");
const clues = Array.from({ length: 30 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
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

// ---- the Remote, slowed to about a Chromebook's speed
const R = await ctx.newPage(); watch(R, "remote");
const cdp = await ctx.newCDPSession(R);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
await cdp.send("Performance.enable");
await R.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
await R.waitForSelector("#livePanel", { timeout: 60000 });
await R.click("#livePanel .vrgamesw button:has-text('Live Arena')");
await R.waitForSelector("#livePanel .argamesw", { timeout: 30000 });
const gname = { drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid" }[GAME], fname = { ffa: "Free-for-All", duel: "1v1", teams: "Teams" }[FMT];
await R.click("#livePanel .argamesw button:has-text('" + gname + "')");
await R.click("#livePanel .arfmtsw button:has-text('" + fname + "')");
await R.waitForSelector("#livePanel button:has-text('Open the room'):not([disabled])", { timeout: 30000 });
// The Remote before any game is open (Student Game screen, arena setup): what the Remote costs on its own.
const b0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value])); await sleep(10000);
const b1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
console.log(tag, "Remote before any game: busy", ((b1.TaskDuration - b0.TaskDuration) / 10 * 100).toFixed(0) + "% · style recalcs", ((b1.RecalcStyleCount - b0.RecalcStyleCount) / 10).toFixed(0), "a second");
await R.click("#livePanel button:has-text('Open the room')");
await R.waitForSelector("#livePanel button:has-text('Start the game')", { timeout: 30000 });
const code = (await until(ptr, 15000, "the pointer")).code;
console.log(tag, "room", code, "Remote CPU throttle", THROTTLE + "x");

// ---- the board at the Promethean's size
const B = await ctx.newPage(); watch(B, "board"); await B.setViewportSize({ width: 1920, height: 1080 });   // the teacher's signed-in browser, like the Promethean
await B.goto(BASE + "/board.html?emu&screen=live&period=1st");

// ---- 2 real students
const kids = [];
for (let i = 0; i < REAL; i++) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await prep(c);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 });
  await pg.locator(".pname").nth(i).click();
  await pg.click("button:has-text('Join the game')");
  try { await pg.waitForSelector(".arlobby", { timeout: 30000 }); }
  catch (e) {
    await pg.screenshot({ path: OUT + "/" + tag + "-kid" + i + "-stuck.png" }); await R.screenshot({ path: OUT + "/" + tag + "-remote-stuck.png" });
    const ps = await rt("rooms/" + code + "/p"), hs = await rtj("rooms/" + code + "/s/_host"), ss = await rt("rooms/" + code + "/s");
    console.log(tag, "STUCK kid" + i, "· p:", JSON.stringify(ps).slice(0, 300), "· host players:", hs ? Object.keys(hs.players).length : "no host copy", "· views:", ss ? Object.keys(ss).join(",") : "none", "· page:", (await pg.textContent("body")).replace(/\s+/g, " ").slice(0, 200));
    throw e;
  }
}

// ---- the simulated students join together
const sims = [];
const tJoin = Date.now();
for (let i = REAL; i < KIDS; i++) sims.push({ i, id: "simkid" + i, nm: names[i], an: 0, ok: 0, miss: 0, nk: 0, late: [], lost: 0, mvn: 0, hist: [], moves: 0 });
await Promise.all(sims.map((s) => patch("rooms/" + code + "/p/" + s.id, { at: Date.now(), ni: s.i })));
const host = async () => rtj("rooms/" + code + "/s/_host");
await until(async () => { const g = await host(); return g && Object.keys(g.players).length === KIDS; }, 60000, "all " + KIDS + " students in");
await until(async () => { const vs = await Promise.all(sims.map((s) => rtj("rooms/" + code + "/s/" + s.id))); return vs.every((v) => v && v.status === "lobby"); }, 30000, "every simulated student has a view");
const joinMs = Date.now() - tJoin;
const g0 = await host();
console.log(tag, "joined", KIDS, "in", joinMs, "ms", FMT === "duel" ? "· matches " + g0.matches.map((m) => m.length).join("") : FMT === "teams" ? "· teams " + g0.tn : "");

// ---- play
const lt0 = await R.evaluate(() => { window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(e.duration))).observe({ type: "longtask", buffered: false }); } catch (e) {} return true; });
const m0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
await R.click("#livePanel button:has-text('Start the game')");
const tStart = Date.now(), stopAt = tStart + PLAY_S * 1000;
// PROFILE=1: which code on the Remote takes the time (20 s of play, self time by function).
const profiled = process.env.PROFILE ? (async () => {
  await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 }); await cdp.send("Profiler.start"); await sleep(20000);
  const { profile } = await cdp.send("Profiler.stop"), self = {}, dt = profile.timeDeltas || [], byId = {};
  profile.nodes.forEach((n) => { byId[n.id] = n; });
  (profile.samples || []).forEach((id, i) => { const n = byId[id], f = n.callFrame, k = (f.functionName || "(anon)") + " " + (f.url || "").split("/").pop().split("?")[0] + ":" + f.lineNumber; self[k] = (self[k] || 0) + (dt[i] || 0) / 1000; });
  const parent = {}; profile.nodes.forEach((n) => (n.children || []).forEach((c) => { parent[c] = n.id; }));
  const callers = {}; (profile.samples || []).forEach((id, i) => { const nf = byId[id].callFrame; if (nf.url || /^\((program|idle|garbage collector|root)\)$/.test(nf.functionName)) return; let p = parent[id], chain = [];
    while (p && chain.length < 4) { const f = byId[p].callFrame; if (f.url) chain.push((f.functionName || "(anon)") + " " + f.url.split("/").pop().split("?")[0] + ":" + f.lineNumber); p = parent[p]; }
    const k = nf.functionName + " ← " + chain.join(" < "); callers[k] = (callers[k] || 0) + (dt[i] || 0) / 1000; });
  console.log(tag, "who measures the page:\n" + Object.entries(callers).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => "  " + Math.round(v) + " ms  " + k).join("\n"));
  const tot = Object.values(self).reduce((a, x) => a + x, 0);
  console.log(tag, "Remote profile (self time, top 18 of " + Math.round(tot) + " ms):\n" + Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => "  " + (v / tot * 100).toFixed(1) + "%  " + k).join("\n"));
})() : null;
const HIDDEN = AC.emptyGrid()[0];
function pickMove(v, k) {
  const me = v.me; if (!me) return null;
  if (GAME === "drop") { const p = String(me.nx || "")[0]; if (!p) return null; const r = Math.floor(Math.random() * 4), g = AC.xRange(p, r); return { p, r, x: g.min + Math.floor(Math.random() * (g.max - g.min + 1)) }; }
  if (GAME === "merge") return { d: "ldru"[k % 4] };
  const open = []; for (let i = 0; i < me.c.length; i++) if (me.c[i] === HIDDEN) open.push(i);
  return open.length ? { a: "d", i: open[Math.floor(Math.random() * open.length)] } : null;
}
async function simKid(s) {
  const path = "rooms/" + code + "/s/" + s.id, me = "rooms/" + code + "/p/" + s.id;
  while (Date.now() < stopAt) {
    const v = await rtj(path);
    if (!v || v.status !== "play" || !v.q) { await sleep(300); continue; }
    if (v.cd && v.cd > Date.now()) { await sleep(v.cd - Date.now() + 100); continue; }
    const right = Math.random() < 0.85, n = ++s.an, t0 = Date.now();
    await patch(me, { at: Date.now(), a: { n, q: v.q.n, t: right ? solve(v.q.t) : "1" } });
    let back = null;
    while (Date.now() - t0 < 20000) { const w = await rtj(path); if (w && w.fb && +w.fb.n === n) { back = w; break; } await sleep(120); }
    if (!back) { s.lost++; continue; }
    s.late.push(Date.now() - t0);
    if (back.fb.nk) { s.nk++; await sleep(500); continue; }
    if (back.fb.ok) s.ok++; else s.miss++;
    let cur = back;
    for (let k = 0; k < (+cur.tk || 0) && Date.now() < stopAt; k++) {
      const m = pickMove(cur, k); if (!m) break;
      const c = AC.encMove(GAME, m); if (!c) break;
      s.mvn++; s.hist = s.hist.concat([c]).slice(-AC.KEEP_MOVES); s.moves++;
      const before = +cur.mn || 0;
      await patch(me, { at: Date.now(), mv: { n: s.mvn, d: s.hist.join("") } });
      const t1 = Date.now();
      while (Date.now() - t1 < 8000) { const w = await rtj(path); if (w && +w.mn > before) { cur = w; break; } await sleep(150); }
      await sleep(250 + Math.random() * 350);
    }
    await sleep(2000 + Math.random() * 3000);
  }
}
const realLate = [];
async function realKid(pg) {
  while (Date.now() < stopAt - 6000) {
    try {
      await pg.waitForSelector("#arq .pq", { timeout: 15000 });
      const t = await pg.textContent("#arq .pq"), s0 = Date.now();
      await pg.locator("#arq .pafield input:visible").first().fill(solve(t));
      await pg.click("#arq .arsubmit");
      await pg.waitForFunction((t) => { const q = document.querySelector("#arq .pq"); return q && q.textContent !== t && document.querySelector("#arq .arfb"); }, t, { timeout: 20000 });
      realLate.push(Date.now() - s0);
      if (GAME === "drop") { if (await pg.$("#ardropbtn:not([disabled])")) await pg.click("#ardropbtn"); }
      else if (GAME === "merge") { for (const d of ["Slide left", "Slide down", "Slide right"]) { await pg.click(".arctl button[aria-label='" + d + "']"); await sleep(300); } }
      else { const cells = await pg.$$("#arboard button.cv:not(.dig)"); for (let k = 0; k < 2 && cells.length > k; k++) { await cells[Math.floor(Math.random() * cells.length)].click(); await sleep(300); } }
      await sleep(2500 + Math.random() * 2500);
    } catch (e) { logs.push("real kid: " + String(e.message).slice(0, 120)); await sleep(1000); }
  }
}
let fits = null;
const shotAt = sleep(PLAY_S * 600).then(async () => {
  // Every card on the board is fully on screen (Dec 18: 13 matchups on a 1920 x 1080 board cut off the last two rows).
  fits = await B.evaluate(() => { const m = document.querySelector(".arstage .armain"); if (!m) return { cards: 0, cut: ["no board"] }; const box = m.getBoundingClientRect(), cards = [...m.querySelectorAll(".arduel, .arteam, .arcell, .arrow")];
    return { cards: cards.length, font: getComputedStyle(m.firstElementChild).fontSize, cut: cards.filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > box.bottom + 2 || r.right > box.right + 2; }).map((c) => c.textContent.slice(0, 30)) }; });
  await B.screenshot({ path: OUT + "/" + tag + "-board-play.png" }); await R.screenshot({ path: OUT + "/" + tag + "-remote-play.png" }); await kids[0].screenshot({ path: OUT + "/" + tag + "-kid-play.png" }); });
await Promise.all([...sims.map(simKid), ...kids.map(realKid), shotAt, profiled]);
const wall = (Date.now() - tStart) / 1000;
const m1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const lt = await R.evaluate(() => window.__lt || []);
await sleep(5000);   // the last bundled save
// The same Remote with nobody answering for 10 s (still in play): what it costs just to be open.
const i0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value])); await sleep(10000);
const i1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const idle = { busy: (i1.TaskDuration - i0.TaskDuration) / 10, recalcs: (i1.RecalcStyleCount - i0.RecalcStyleCount) / 10 };

// ---- what was measured
const g = await host();
const all = sims.flatMap((s) => s.late);
const busy = (m1.TaskDuration - m0.TaskDuration) / wall, script = (m1.ScriptDuration - m0.ScriptDuration) / wall;
const sizes = { host: JSON.stringify(g).length, v: ((await rt("rooms/" + code + "/v")) || { j: "" }).j.length, view: Math.round((await Promise.all(sims.slice(0, 5).map((s) => rt("rooms/" + code + "/s/" + s.id)))).reduce((a, x) => a + (x && x.j ? x.j.length : 0), 0) / 5) };
const answers = sims.reduce((a, s) => a + s.an, 0), moves = sims.reduce((a, s) => a + s.moves, 0);
console.log(tag, "played", wall.toFixed(0), "s ·", answers, "simulated answers ·", moves, "simulated moves ·", realLate.length, "real-page answers");
console.log(tag, "answer back (simulated, ms): median", pct(all, 0.5), "· 95%", pct(all, 0.95), "· slowest", Math.max(0, ...all), "· no answer back", sims.reduce((a, s) => a + s.lost, 0));
console.log(tag, "answer back on the real page (ms): median", pct(realLate, 0.5), "· slowest", Math.max(0, ...realLate));
console.log(tag, "Remote main thread busy", (busy * 100).toFixed(0) + "% (scripts " + (script * 100).toFixed(0) + "%) at " + THROTTLE + "x slower CPU · long tasks", lt.length, "· longest", Math.round(Math.max(0, ...lt)), "ms");
console.log(tag, "Remote time split: style", ((m1.RecalcStyleDuration - m0.RecalcStyleDuration) / wall * 100).toFixed(0) + "% · layout", ((m1.LayoutDuration - m0.LayoutDuration) / wall * 100).toFixed(0) + "% · style recalcs", m1.RecalcStyleCount - m0.RecalcStyleCount, "· layouts", m1.LayoutCount - m0.LayoutCount, "· DOM nodes", m1.Nodes);
console.log(tag, "Remote with nobody answering: busy", (idle.busy * 100).toFixed(0) + "% · style recalcs", idle.recalcs.toFixed(0), "a second (during play:", ((m1.RecalcStyleCount - m0.RecalcStyleCount) / wall).toFixed(0) + ")");
console.log(tag, "saved sizes (characters): referee copy", sizes.host, "· board scoreboard", sizes.v, "· one student's view", sizes.view);
// Every simulated answer and move reached the referee and counted once.
let wrong = [];
sims.forEach((s) => {
  const p = g.players[s.id];
  if (!p) { wrong.push(s.nm + " missing"); return; }
  if (p.r !== s.ok) wrong.push(s.nm + " right " + p.r + " vs sent " + s.ok);
  if (p.n !== s.ok + s.miss) wrong.push(s.nm + " checked " + p.n + " vs " + (s.ok + s.miss));
  if (p.mn !== s.mvn) wrong.push(s.nm + " moves " + p.mn + " vs " + s.mvn);
});
console.log(tag, "counts match the referee for", sims.length - wrong.length, "of", sims.length, "simulated students", wrong.length ? "· " + wrong.slice(0, 6).join(" · ") : "");
console.log(tag, "cooldown messages", sims.reduce((a, s) => a + s.nk, 0));
console.log(tag, "board at 1920 x 1080:", fits.cards, "cards, text", fits.font, "·", fits.cut.length ? "CUT OFF: " + fits.cut.join(" | ") : "all on screen");

// ---- end, save profiles, close
await R.click("#livePanel button:has-text('End the game')"); await R.click("#livePanel button:has-text('Tap again to end')");
await until(async () => (await host()).status === "done", 20000, "game over");
await until(async () => (await host()).pfSaved, 40000, "profiles saved");
await sleep(2500);
await B.screenshot({ path: OUT + "/" + tag + "-board-done.png" });
await R.click("#livePanel button:has-text('Close the room')"); await R.click("#livePanel button:has-text('Tap again to close')");
await until(async () => (await rt("rooms/" + code)) === null, 20000, "room deleted");
const bad = logs.filter((l) => /PAGEERROR/.test(l));
if (logs.length) console.log(tag, "notes:\n" + logs.slice(0, 12).join("\n"));
assert.equal(bad.length, 0, "no page errors");
assert.equal(sims.reduce((a, s) => a + s.lost, 0), 0, "every answer came back");
assert.equal(wrong.length, 0, "the referee counted every answer and move once");
assert.equal(fits.cut.length, 0, "every card fits on the board");
console.log(tag, "arena load e2e: passed");
await browser.close();

// The student game's other modes (Dec 21, 2026): Island Grab, Kraken, Reef Builder, Deep or Done, each a full game.
// A teacher's Remote opens the room from the mode picker; 2 students play on real play.html pages (a Chromebook and a
// phone) and the rest of the class are bots that answer about 75% right and make moves, all with the real database rules on.
// Checks: joining needs no vault code, a right answer earns the mode's move, the move changes the game, the board draws it,
// Pause and the teacher's event work, Game over saves the result under the mode's name, and there are no page errors.
// Needs what vaultraid-teams-e2e.mjs needs. Run: node tools/board/modes-e2e.mjs <grab|kraken|reef|dive> <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", MODE = process.argv[2] || "grab", OUT = (process.argv[3] || "./shots") + "/" + MODE;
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
// (no wipe: each mode has its own teacher, so two can run at once)
const wipe = () => fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const ctx = await browser.newContext({ viewport: { width: +(process.env.W||1366), height: 768 } });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const logs = []; process.on("uncaughtException", async (e) => { try { await kids[0].screenshot({ path: OUT + "/fail.png" }); G = await room(); console.log(JSON.stringify(await me(0)).slice(0, 900)); } catch (x) { /* before the students */ } console.log("LOGS", logs.slice(0, 12).join("\n")); console.log("FAIL", String(e.message).slice(0, 700), String(e.stack).split("\n").find((l) => l.includes("modes-e2e"))); process.exit(1); });
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=" + MODE + "@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const N = +(process.env.BOTS || 14), names = ["Ava", "Ben", "Cam", "Dee", "Eli", "Fay", "Gus", "Hal", "Ivy", "Jax", "Kai", "Lia", "Max", "Nia", "Oli", "Pam", "Quin", "Rae", "Sam", "Tia", "Uma", "Val", "Wes", "Xan", "Yas", "Zoe", "Abe", "Bea"].slice(0, N);
const clues = Array.from({ length: 40 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, clues, mode }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teach" + mode, email: mode + "@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "AL 8.1", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues, mode: MODE });
await t0.close();
// RT=1: the game runs in the Realtime Database emulator (port 9000, rules from database.rules.json); this teacher is a host.
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb";
if (process.env.RT) {
  const r = await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "true" });
  assert.ok(r.ok, "seed the host: " + r.status);
}



const room = () => get("teacher/" + uid + "/games/room");
const clean = async (pg) => { await pg.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); }); await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); };
const NAME = { grab: "Island Grab", kraken: "Kraken", reef: "Reef Builder", dive: "Deep or Done" }[MODE];
const A1 = await ctx.newPage(); watch(A1, "remote");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=vt1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
await A1.click(".mdcard:has-text('" + NAME + "')"); await sleep(600); await A1.screenshot({ path: OUT + "/remote-setup.png" });
// MORE=1 also checks: saving to Class Data, Pause (the Kraken's clock waits), the exit ticket, and a follow-up in the same mode.
const MORE = !!process.env.MORE;
if (MORE) await A1.evaluate(() => { const l = [...document.querySelectorAll("label.gpchk")].find((x) => /Save each student/.test(x.textContent)), i = l.querySelector("input"); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); });
await A1.click("text=Open the room"); await A1.waitForSelector("text=Start the game", { timeout: 30000 });
let G = await room(); const code = G.code; assert.equal(G.gmk, MODE, "the room is this mode");
if (MODE === "grab") assert.equal(G.opts.teams, true, "Island Grab plays in teams"); assert.equal(G.opts.sab, false);

/* the class: bots write their own entries, as a student page does */
const bots = names.slice(2).map((nm, i) => ({ id: "bot" + i, ni: i + 2, nm }));
// RT=1 is how live games run (the Realtime Database); without it, Firestore rooms, the fallback.
const rt = async (path) => { const j = await (await fetch(RTDB + "/" + path + ".json" + NS, { headers: { Authorization: "Bearer owner" } })).json(); return j && j.j ? JSON.parse(j.j) : null; };
const mine = (b) => (process.env.RT ? rt("rooms/" + code + "/s/" + b.id) : get("rooms/" + code + "/s/" + b.id)), pub = () => (process.env.RT ? rt("rooms/" + code + "/d") : get("rooms/" + code));
const say = async (b, data) => { const d = Object.assign({ at: Date.now() }, data); if (!process.env.RT) return patch("rooms/" + code + "/p/" + b.id, d); const r = await fetch(RTDB + "/rooms/" + code + "/p/" + b.id + ".json" + NS, { method: "PATCH", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(d) }); if (!r.ok) throw new Error("rt patch " + r.status); };
await Promise.all(bots.map((b) => say(b, { ni: b.ni })));
const tester = bots.pop();   // plays by hand below: a real try that misses, then the fix
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
let botErr = 0, botsOn = true, CORE = null; CORE = await import("../../js/modeCore.js");
async function botTurn(b) {
  const v = await mine(b); if (!v || v.status !== "play") return; if (v.mdp) return say(b, { sb: { n: Date.now(), to: "", k: "md:2" } });   // Silver: the set's own questions
  if (!v.q) return;
  const gs = v.gs || {}, mv = (k, to) => say(b, { sb: { n: Date.now(), to: String(to || ""), k: "gm:" + k } });
  if (MODE === "grab" && gs.tr >= 3) { const g = (await pub()).g, m = CORE.readMap(g), can = CORE.reach(m, v.tmi).filter((i) => CORE.odds(gs.tr, m.n[i]) > 0.5), mine = CORE.landsOf(m, v.tmi).filter((i) => m.n[i] < 8); const l = can.length ? can[Math.floor(Math.random() * can.length)] : mine[0]; if (l != null) { await mv("a", l + ":" + gs.tr); await sleep(400); } }
  if (MODE === "kraken" && gs.mv) { const g = (await pub()).g; await mv(process.env.FIRE ? "f" : g.big && g.sh < g.dm ? "s" : g.hull < 60 ? "r" : "f"); await sleep(400); }
  if (MODE === "reef") { const i = [7, 6, 5, 4, 3, 2, 1, 0].find((i) => gs.it[i] < 5 && CORE.priceOf(gs, i) <= gs.w); if (i != null) { await mv("b", i); await sleep(400); } }
  if (MODE === "dive" && gs.h && gs.d >= 2 + (b.ni % 6)) { await mv("u"); await sleep(400); }
  const m = /What is (\d+) \+ (\d+)/.exec(v.q.t); if (!m) return; b.tries = b.last === v.q.n ? (b.tries || 0) + 1 : 0; b.last = v.q.n;
  await say(b, { a: { n: Date.now(), q: v.q.n, t: String(+m[1] + +m[2] + (Math.random() < 0.75 || b.tries ? 0 : 1)) }, img: PNG, iq: v.q.n, it: Date.now() });
}
const loop = (async () => { while (botsOn) { await Promise.all(bots.map((b) => sleep(Math.random() * (+process.env.PACE || 1500)).then(() => botTurn(b)).catch((e) => { if (!botErr++) console.log("bot:", String(e.stack).slice(0, 400)); }))); await sleep(500); } })();

const kids = [];
for (let i = 0; i < 2; i++) {
  const c = await browser.newContext(i ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 650 } }); await clean(c);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
  if (!(await pg.$(".pname"))) { await pg.click("form.pform button.pbtn.go"); await pg.waitForSelector(".pname", { timeout: 20000 }); }
  await pg.locator(".pname").nth(i).click(); await pg.waitForSelector(".mdhowto", { timeout: 15000 });
}
assert.equal(await kids[0].locator(".pkey, .wrpower, .wrgame, .wrcode").count(), 0, "no vault code, power-ups or practice vault in a mode");
await kids[0].screenshot({ path: OUT + "/kid-lobby.png" }); await kids[1].screenshot({ path: OUT + "/phone-lobby.png" });
const board = await ctx.newPage(); watch(board, "board"); await board.setViewportSize({ width: 1920, height: 1080 }); await board.goto(BASE + "/board.html?emu"); await board.waitForSelector(".mdhow", { timeout: 20000 }); await sleep(3000); await board.screenshot({ path: OUT + "/board-lobby.png" });
await A1.bringToFront(); await A1.click("text=Start the game"); await sleep(2500);

let medals = 0;   // Bronze / Silver / Gold is on by default in the modes
async function answer(pg, ok) {
  await pg.waitForSelector(".pq, .pmedbtn", { timeout: 15000 }); if (await pg.$(".pmedbtn")) { medals++; if (medals === 1) await pg.screenshot({ path: OUT + "/kid-medals.png" }); await pg.click(".pmedbtn.m2"); }
  await pg.waitForSelector(".pq", { timeout: 15000 }); const m = /What is (\d+) \+ (\d+)/.exec(await pg.textContent(".pq"));
  const box = await (await pg.$("#padhost")).boundingBox(), x = box.x + box.width * 0.5, y = box.y + box.height * 0.45;
  await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 90, y + 40, { steps: 8 }); await pg.mouse.up();
  await pg.locator(".pafield input:visible").first().fill(String(+m[1] + +m[2] + (ok ? 0 : 1))); await pg.click("form.ans button.pbtn.go");
}
// The Remote saves the game about every 3 seconds, so wait for what we expect to show up (up to 8 s).
const me = async (i, ok) => { for (let k = 0; ; k++) { G = await room(); const p = Object.values(G.players).find((p) => p.nm === names[i]); if (!ok || ok(p) || k > 16) return p; await sleep(500); } };
const K = kids[0]; await K.screenshot({ path: OUT + "/kid-question.png" });
await answer(K, true); await K.waitForSelector("#mdplay", { timeout: 10000 }); await sleep(1500); await K.screenshot({ path: OUT + "/kid-right.png" });
let p = await me(0, (x) => x.r === 1); assert.equal(p.r, 1, "the answer counted");
/** One move on a student's own screen; returns the player after it. */
async function moveOn(pg, i) {
  if (MODE === "grab") { await pg.locator(".imland.can").first().click(); await sleep(300); await pg.screenshot({ path: OUT + "/" + (i ? "phone" : "kid") + "-pick.png" }); await pg.click(".mdgo"); await pg.waitForSelector(".mdres", { timeout: 9000 }); }
  if (MODE === "kraken") { await pg.click(".mdmove:not([disabled])"); await pg.waitForSelector(".mdres", { timeout: 9000 }); }
  if (MODE === "reef") { const b = pg.locator(".mdbuy.ok"); if (await b.count()) { await b.first().click(); await pg.waitForSelector(".mdnote.good", { timeout: 9000 }); } }
  if (MODE === "dive") { await pg.click(".mdup"); await pg.waitForSelector(".mdres", { timeout: 9000 }); }
  await sleep(1300); await pg.screenshot({ path: OUT + "/" + (i ? "phone" : "kid") + "-moved.png" }); return me(i, (x) => x.ga && x.ga.ok);
}
if (MODE !== "reef") { const c0 = p.c; p = await moveOn(K, 0); assert.ok(p.ga && p.ga.ok, "the move went through"); assert.ok(p.c > c0 || p.ga.k === "lose" || p.ga.k === "add", "points went up"); }
await K.locator(".mdnext, .mddown").first().click(); await answer(K, true); await K.waitForSelector("#mdplay"); await sleep(900);
if (MODE === "reef") { p = await moveOn(K, 0); assert.ok(p.gs.it.reduce((a, b) => a + b, 0) >= 1, "bought a creature"); }
if (MODE === "dive") { await K.click(".mddown"); await answer(K, true); await K.waitForSelector("#mdplay"); await sleep(1500); await K.screenshot({ path: OUT + "/kid-deep.png" }); p = await me(0, (x) => x.gs.d === 2); assert.equal(p.gs.d, 2); const h = p.gs.h, c = p.c; await K.click(".mddown"); await answer(K, false); await sleep(2500); await K.screenshot({ path: OUT + "/kid-miss.png" }); p = await me(0, (x) => x.n - x.r >= 1); assert.ok(p.gs.air === 0 && (p.gs.d === 0 ? p.c === c + Math.floor(h / 2) : p.gs.h === h), "a miss sends the sub up with half (or the air tank saves it)"); }
if (MORE) {
  await A1.bringToFront(); await A1.click(".vrpausebtn"); await sleep(3500); G = await room(); assert.ok(G.paused, "paused"); const nx = G.gm.nx; assert.ok(await K.$("#ppause"), "the pause cover shows");
  const f0 = G.gm.sf; await sleep(1500); assert.equal((await room()).gm.sf, f0, "no moves while paused"); await A1.click(".vrpausebtn"); await sleep(3500); G = await room(); if (nx) assert.ok(G.gm.nx > nx + 3000, "the Kraken's clock waited");
}
/* a fix after a real try (12 s or more) pays the full amount, not half */
if (MODE === "grab" || MODE === "reef") {
  const T = async () => Object.values((await room()).players).find((x) => x.nm === tester.nm), until = async (f) => { for (let k = 0; k < 24; k++) { const x = await T(); if (f(x)) return x; await sleep(500); } throw new Error("the tester never got there: " + JSON.stringify(await T()).slice(0, 500)); };
  let v = await mine(tester); if (v.mdp) { const t0 = Date.now(); await say(tester, { sb: { n: Date.now(), to: "", k: "md:2" } }); for (let k = 0; k < 40 && !(v.q && v.q.t); k++) { await sleep(500); v = await mine(tester); } assert.ok(v.q && v.q.t, "the medal they picked brings a question: " + JSON.stringify(v).slice(0, 700)); console.log("the question came", ((Date.now() - t0) / 1000).toFixed(1) + " s after the medal"); } await sleep(12500);
  const w = /What is (\d+) \+ (\d+)/.exec(v.q.t), send = (add) => say(tester, { a: { n: Date.now(), q: v.q.n, t: String(+w[1] + +w[2] + add) }, img: PNG, iq: v.q.n, it: Date.now() });
  await send(1); const t1 = await until((x) => x.n >= 1 && x.fb && x.fb.retry); assert.equal(t1.fb.full, 1, "the screen says full"); assert.equal(t1.gs.ef, 1); await sleep(6000); await send(0); const t2 = await until((x) => x.fb && x.fb.ok); assert.ok(t2.fb.second);
  if (MODE === "grab") assert.ok(t2.fb.gm.tr >= 3, "full troops: " + JSON.stringify(t2.fb.gm)); console.log("fix pays:", JSON.stringify(t2.fb.gm));
}
/* the phone */
await answer(kids[1], true); await kids[1].waitForSelector("#mdplay"); await sleep(1300); await kids[1].screenshot({ path: OUT + "/phone-right.png" }); if (MODE !== "reef") await moveOn(kids[1], 1); await kids[1].locator(".mdnext, .mddown").first().click(); await sleep(700); await kids[1].screenshot({ path: OUT + "/phone-question.png" });
const wide = await kids[1].evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(wide <= 1, "no sideways scroll on a phone: " + wide);
/* the board, and the teacher's own controls */
await board.bringToFront(); await board.waitForSelector(".mdscene"); for (let i = 1; i <= +(process.env.SHOTS || 3); i++) { await sleep(+(process.env.EVERY || 4000)); await board.screenshot({ path: OUT + "/board-" + i + ".png" }); }
await board.setViewportSize({ width: 1366, height: 768 }); await sleep(700); await board.screenshot({ path: OUT + "/board-small.png" }); await board.setViewportSize({ width: 1920, height: 1080 });
await A1.bringToFront(); await A1.screenshot({ path: OUT + "/remote-play.png" });
const tab = A1.locator(".vrpanel button:has-text('Tools')"); if (await tab.count()) { await tab.first().click(); await sleep(500); } await A1.screenshot({ path: OUT + "/remote-tools.png" });
const ev = CORE.EVENTS[MODE].find((e) => e[0] !== "lock"); await A1.click(".mdev:has-text('" + ev[2] + "')"); await sleep(5000); G = await room(); assert.ok(G.feed.some((f) => f.txt === CORE.event(MODE, G.gm, {}, ev[0])), "the event ran");
await K.click(".mdtool").catch(() => {}); await sleep(700); await K.screenshot({ path: OUT + "/kid-tool.png" });
if (MODE === "reef") { await K.setViewportSize({ width: 1024, height: 640 }); await sleep(300); await K.screenshot({ path: OUT + "/kid-tool-small.png" }); }
assert.ok(medals > 2, "Bronze / Silver / Gold is on by default");
/* Game over */
botsOn = false; await loop;
const top = A1.locator(".vrpanel button:has-text('Scores'), .vrpanel button:has-text('Players'), .vrpanel button:has-text('Now')"); if (await top.count()) await top.first().click(); await sleep(400);
const end = A1.locator(".vrpanel button:has-text('End')").first(); await end.click(); await sleep(500); const sure = A1.locator(".vrpanel button:has-text('End')").first(); if (await sure.count() && (await room()).status === "play") await sure.click(); await sleep(4500);
G = await room(); assert.equal(G.status, "done", "the game ended"); assert.ok(Object.values(G.players).some((p) => p.gs.ef >= 3), "effort counted"); assert.ok(await K.$(".mdgrow"), "the end screen says what went well"); await board.bringToFront(); await sleep(2500); await board.screenshot({ path: OUT + "/board-done.png" });
await K.bringToFront(); await K.screenshot({ path: OUT + "/kid-done.png", fullPage: true }); await kids[1].screenshot({ path: OUT + "/phone-done.png" }); await A1.bringToFront(); await A1.screenshot({ path: OUT + "/remote-done.png" });
assert.equal(JSON.stringify(G).includes("[["), false, "no lists inside lists in the saved game");
const res = await get("teacher/" + uid + "/games/results"); const row = ((res && (res.list || res.results || res.games)) || []).slice(-1)[0] || Object.values(res || {}).flat().find((x) => x && x.game); console.log("saved:", row ? row.game + " / mode " + row.mode + " / win " + JSON.stringify(row.win) : JSON.stringify(res).slice(0, 200));
if (MORE) {
  await sleep(3000); const r2 = await get("teacher/" + uid + "/games/results"), one = JSON.stringify(r2); console.log("results:", one.slice(0, 260)); assert.ok(one.includes('"game":"' + NAME + '"') && one.includes('"kind":"vault"') && one.includes('"mode":"' + MODE + '"'), "the result is saved under the mode's name");
  const ix = JSON.stringify(await get("teacher/" + uid + "/data/index")); assert.ok(ix.includes(NAME + ": Bot Review") && ix.includes('"source":"Vault Raid"'), "Class Data has the game");
  // The exit ticket comes after the game, as in Vault Raid.
  await A1.click("#livePanel button:has-text('Exit ticket')"); await sleep(1200); await A1.click("#livePanel button:has-text('Start the exit ticket')"); await sleep(3000);
  assert.ok(await K.$(".pq"), "the exit ticket opens on its question"); assert.equal(await K.locator(".mdtool").count(), 0, "no game button in an exit ticket"); await board.bringToFront(); await sleep(1500); await board.screenshot({ path: OUT + "/board-exit.png" }); await A1.bringToFront();
  await A1.click("#livePanel button:has-text('Finish the exit ticket')"); await sleep(2500);
  await A1.click("button.vrfubtn"); await sleep(1200); await A1.click("button:has-text('Start the follow-up')"); await sleep(4000); G = await room(); assert.equal(G.status, "lobby"); assert.equal(G.gmk, MODE, "the follow-up is the same mode"); assert.ok(await K.$(".mdhowto"), "back in the waiting room");
  await A1.click("text=Start the game"); await sleep(4000); G = await room(); assert.ok(G.gm && G.gm.t0 === G.t0, "a fresh game"); await answer(K, true); await K.waitForSelector("#mdplay"); console.log("follow-up ok");
}
const errs = logs.filter((l) => !/favicon|404|Permissions policy|Failed to load resource|WebSocket|9000/.test(l)); console.log("errors:", errs.slice(0, 20).join("\n"));
assert.equal(errs.filter((l) => /PAGEERROR|permission/i.test(l)).length, 0, "no page errors or refused writes");
console.log(MODE + " e2e passed", JSON.stringify(CORE.shared(MODE, G.gm)).slice(0, 220));
await browser.close(); process.exit(0);

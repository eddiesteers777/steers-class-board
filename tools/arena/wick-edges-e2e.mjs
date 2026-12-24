// Wickwood when things go wrong (Dec 22 2026), on the emulators like wick-e2e.mjs: PART=end | offline | tabs node tools/arena/wick-edges-e2e.mjs <shots dir>
//   end: the clock runs out by itself with one Chromebook 8 s slow, one 20 s fast and one in another tab; every point counts
//   offline: the Remote has no Wi-Fi when time runs out; it waits, then counts everything
//   tabs: a second tab takes the game over; made-up lists change nothing for the class; a freed name gives the page back
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const GAME = "wick", FMT = "ffa", KIDS = 4, PART = process.env.PART || "end";
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
const rt = async (path) => (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json();
const rtj = async (path) => { const v = await rt(path); return v && v.j ? JSON.parse(v.j) : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, what) => { const t = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(300); } };
fs.mkdirSync(OUT, { recursive: true });
const tag = "wick-edges-" + PART;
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


const R = await ctx.newPage(); watch(R, "remote");
await R.addInitScript(() => { localStorage.setItem("anchor-3d", "off"); localStorage.setItem("anchorboard-arena-setup", JSON.stringify({ game: "wick", fmt: "ffa", mins: 1 })); });
await R.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1"); await R.waitForSelector("#livePanel", { timeout: 40000 });
await R.click("#livePanel .vrgamesw button:has-text('Live Arena')"); { const m = R.locator("#livePanel details.vpmore"); await m.locator("summary").click(); const c = m.locator("label", { hasText: "Students must show work" }); assert.equal(await c.count(), 1, "the show work switch"); assert.equal(await c.locator("input").isChecked(), true); if (PART === "setup") { await c.scrollIntoViewIfNeeded(); await R.screenshot({ path: OUT + "/setup.png" }); console.log("setup ok"); process.exit(0); } }
await R.click("#livePanel button:has-text('Open the room'):not([disabled])", { timeout: 40000 });
await R.waitForSelector("#livePanel button:has-text('Start the game')", { timeout: 30000 }); const code = (await until(ptr, 10000, "the pointer")).code;
const host = async () => rtj("rooms/" + code + "/s/_host"), pl = async (i) => Object.values((await host()).players).find((p) => p.nm === names[i]);
const kids = [], enter = async (i, init) => {
  const c = await browser.newContext({ viewport: { width: 620, height: 420 } }); await prep(c); await c.addInitScript(() => localStorage.setItem("anchor-3d", "off")); if (init) await c.addInitScript(init);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg; await pg.goto(BASE + "/play.html?emu&code=" + code); await pg.locator(".pname:not([disabled])", { hasText: names[i] }).first().click({ timeout: 30000 }); await pg.click("button:has-text('Join the game')"); await pg.waitForSelector(".arlobby", { timeout: 20000 });
};
const ready = (pg) => pg.waitForFunction(() => { const w = document.querySelector(".wickg"); return w && w.wick && w.wick.state().S; }, null, { timeout: 30000 });
/** Three right answers and 8 finds a round. drop: carry them to the Beacon; send: save. Whatever isn't sent stays on the page. */
const play = (pg, rounds, o = {}) => pg.evaluate(({ rounds, o }) => { const w = document.querySelector(".wickg").wick, d = w.debug, solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t); return String(+m[1] + +m[2]); };
  for (let k = 0; k < rounds; k++) { for (let i = 0; i < 3; i++) d.happen(["a", w.state().S.dk[0], solve(d.qs()[w.state().S.dk[0]].q)]); for (let i = 0; i < 8; i++) d.happen(["g", 0, 1]); if (o.drop) d.happen(["d"]); if (o.send) w.save(); } const S = w.state().S; return { want: S.sc + S.load, en: S.en, r: S.r }; }, { rounds, o });
const clockOff = (ms) => "{ const D = Date, now = D.now.bind(D); Date = class extends D { constructor(...a) { a.length ? super(...a) : super(now() + (" + ms + ")); } static now() { return now() + (" + ms + "); } }; }";
const start = async () => { await until(async () => { const g = await host(); return g && Object.keys(g.players).length === kids.filter(Boolean).length; }, 20000, "all in"); await R.click("#livePanel button:has-text('Start the game')"); await Promise.all(kids.filter(Boolean).map(ready)); };
const done = async () => { const bad = logs.filter((l) => /PAGEERROR/.test(l)); assert.deepEqual(bad, [], "no page errors"); console.log(tag + ": passed"); await browser.close(); process.exit(0); };

if (PART === "end") {   // time runs out by itself: nobody's last minute is lost, whatever their clock says or tab they're in
  await enter(0); await enter(1, clockOff(-8000)); await enter(2, "window.__hide = () => { Object.defineProperty(document, 'hidden', { get: () => true }); window.requestAnimationFrame = () => 0; };"); await enter(3, clockOff(20000)); await start();
  await kids[2].evaluate(() => window.__hide()); const want = await Promise.all(kids.map((k) => play(k, 1)));   // nothing sent, and the pack is full
  const left = await Promise.all(kids.map((k) => k.evaluate(() => document.querySelector(".wktime b").textContent))); console.log("clocks on the four screens:", left.join("  "));
  await until(async () => ((await host()) || {}).status === "done", 80000, "the game ended by itself"); for (let i = 0; i < 4; i++) { const p = await pl(i); console.log(names[i], "has", p.sc, "should have", want[i].want); assert.equal(p.sc, want[i].want); assert.equal(p.r, 3); } await done();
}
if (PART === "offline") {   // the Remote loses the Wi-Fi over the end of the game: it waits, then counts everything
  await enter(0); await enter(1); await start(); await Promise.all(kids.map((k) => play(k, 1, { drop: 1, send: 1 }))); await sleep(1500);
  const net = (on) => R.evaluate(async (on) => { const D = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js"); A.getApps().forEach((a) => { const db = D.getDatabase(a, "https://steers-class-board-default-rtdb.firebaseio.com"); on ? D.goOnline(db) : D.goOffline(db); }); }, on);
  await net(false); await sleep(800); const want = await Promise.all(kids.map((k) => play(k, 1, { drop: 1, send: 1 }))); await sleep(66000); assert.notEqual((await host()).status, "done", "not ended without them"); console.log("the Remote says:", (await R.textContent("#livePanel .gpnote.bad").catch(() => "nothing")));
  await net(true); await until(async () => ((await host()) || {}).status === "done", 25000, "ended after it was back"); for (let i = 0; i < 2; i++) { const p = await pl(i); console.log(names[i], "has", p.sc, "should have", want[i].want); assert.equal(p.sc, want[i].want); } assert.ok((await R.textContent("#livePanel")).length); await done();
}
if (PART === "tabs") {   // a second tab, a freed name, made-up lists
  await enter(0); await enter(1); await enter(2); await start(); const s0 = await play(kids[0], 1, { drop: 1 });
  const two = await kids[0].context().newPage(); watch(two, "tab2"); await two.goto(BASE + "/play.html?emu&code=" + code); await two.locator("button:has-text(\"That's me\"), .pname").first().click({ timeout: 15000 }).catch(() => {}); await two.locator("button:has-text('Join the game')").click({ timeout: 5000 }).catch(() => {}); await ready(two);
  await kids[0].waitForSelector(".wkcover.on:has-text('another tab')", { timeout: 8000 }); assert.equal((await two.evaluate(() => document.querySelector(".wickg").wick.state().S.en)), s0.en, "the new tab has the whole game"); const s1 = await play(two, 1, { drop: 1, send: 1 }); await until(async () => (await pl(0)).b.en === s1.en, 24000, "the second tab's play is in"); assert.equal((await pl(0)).sc, s1.want); console.log("two tabs: the first one stopped, nothing lost");
  // the mouse: a click walks, and once it's let go, moving the pointer moves nobody (kids[2] is standing at the start)
  { const k = kids[2], at = () => k.evaluate(() => { const m = document.querySelector(".wickg").wick.state().me; return [m.tx, m.ty]; }), v = k.viewportSize(); await k.mouse.move(v.width / 2 + 60, v.height * 0.62); await k.mouse.down(); await k.mouse.up(); const a = await at(); assert.ok(a[0] != null, "a click walks"); await k.mouse.move(v.width / 2 - 200, v.height * 0.4, { steps: 4 }); const b = await at(); assert.ok(b[0] == null || (b[0] === a[0] && b[1] === a[1]), "let go"); console.log("the mouse lets go"); }
  // a question fills the screen with the pad, and Submit waits for real work on it (the teacher's switch, on by default)
  { const k = kids[2], S = () => k.evaluate(() => { const w = document.querySelector(".wickg").wick; return w.state().S.n; }), n0 = await S(); await k.evaluate(() => document.querySelector(".wickg").wick.debug.openQ()); await k.waitForSelector(".wkq .padcv"); const v = await k.evaluate(() => { const r = document.querySelector(".wkpane").getBoundingClientRect(), w = document.querySelector(".wickg").getBoundingClientRect(); return [r.width / w.width, r.height / w.height]; }); assert.ok(v[0] > 0.98 && v[1] > 0.98, "full screen " + v);
    await k.locator(".wkq .pabox input:visible").first().fill("5"); await k.click(".wkq .arsubmit"); assert.match(await k.locator(".wkq .pnote.err").innerText(), /Show your work/); assert.equal(await S(), n0);
    const b = await k.locator(".wkq .ppaper").boundingBox(); await k.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.3); await k.mouse.down(); for (let i = 0; i < 12; i++) await k.mouse.move(b.x + b.width * 0.6 + i * 8, b.y + b.height * 0.3 + (i % 2) * 20); await k.mouse.up(); await k.click(".wkq .arsubmit"); await until(async () => (await S()) === n0 + 1, 4000, "with work it goes"); await k.click(".wkq .wkgo"); assert.equal(await k.locator(".wkq").count(), 0); console.log("a question is full screen, and needs work on the pad"); }
  // made-up lists, written as that student straight to the database
  const cheat = (l) => kids[1].evaluate(async ({ code, l }) => { const D = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js"), U = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), a = A.getApp("play"), db = D.getDatabase(a, "https://steers-class-board-default-rtdb.firebaseio.com"); await D.update(D.ref(db, "rooms/" + code + "/p/" + U.getAuth(a).currentUser.uid), { tl: { n: l.length, d: JSON.stringify(l) } }); }, { code, l });
  const S1 = (await pl(1)).b, answers = (n) => { const o = []; let k = 0; while (o.length < n) o.push(["a", S1.dk[k++ % S1.dk.length], "1"]); return o; };
  await cheat([["g", "length", 1], ["d"]]); await sleep(700); await cheat([["b", "constructor"]]); await sleep(700); await cheat(answers(202)); await sleep(700); const s2 = await play(kids[2], 1, { drop: 1, send: 1 });
  await until(async () => (await pl(2)).b.en === s2.en, 24000, "a classmate still counts"); const g = await host(), p1 = await pl(1); assert.equal(p1.sc, 0); assert.equal(p1.n, 0); assert.ok(p1.rz >= 3); assert.equal(g.tot, s1.want + s2.want, "the class total holds"); console.log("made-up lists refused; class total", g.tot);
  const s3 = await play(kids[1], 1, { drop: 1, send: 1 }); await until(async () => (await pl(1)).b.en === s3.en, 24000, "and they can still play honestly");
  assert.deepEqual(await kids[1].evaluate(() => [...document.querySelectorAll("*")].filter((e) => e.wick).length), 1);   // only because this is a test address
  // the teacher frees a name: the game leaves the page and the page scrolls again
  const stats = () => kids[2].evaluate(() => ({ on: document.body.classList.contains("wkon"), wk: !!document.querySelector(".wickg"), names: document.querySelectorAll(".pname").length, over: getComputedStyle(document.body).overflowY }));
  await R.locator("#livePanel .arprow", { hasText: names[2] }).locator("button").first().click(); await R.click("#livePanel button:has-text('and free the name')"); await kids[2].waitForSelector("main:has-text('freed your name')", { timeout: 15000 }); const st = await stats(); assert.ok(!st.on && !st.wk && st.over !== "hidden", JSON.stringify(st)); console.log("a freed name gives the page back");
  await done();
}

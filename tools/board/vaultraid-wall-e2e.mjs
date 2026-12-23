// Dec 22 (phase 4, step 3 of the student screens audit): the live wall for Vault Raid. A real Remote, the board and play.html
// students with the Firestore, Auth and Realtime Database emulators (both rules files applied): the teacher sees work as it is
// written, before Submit, as pen lines and not pictures; the game keeps running on the same connection when the wall closes.
// "after" is Send it back, the exit ticket and closing the room with the wall open. "class" adds 22 simulated students. Made-up names.
// Needs what tools/notes/wall-e2e.mjs needs. Run: node tools/board/vaultraid-wall-e2e.mjs <shots dir> [play|after|class]
import fs from "node:fs";
import path from "node:path";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots", PART = process.argv[3] || "play", ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const L = await import("../../js/wallCore.js"), FONTS = process.env.FONTS_DIR || "", NS = "steers-class-board-default-rtdb";
const rt = (p, o) => fetch("http://127.0.0.1:9000/" + p + ".json?ns=" + NS, Object.assign({ headers: { Authorization: "Bearer owner" } }, o)).then((r) => r.json());
const fails = [], check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
const until = async (f, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch (e) { /* not yet */ } await new Promise((r) => setTimeout(r, 150)); } return false; };
await fetch("http://127.0.0.1:9000/.settings/rules.json?ns=" + NS, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: fs.readFileSync(path.join(ROOT, "database.rules.json")) });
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
const font = (r) => { const u = r.request().url(); return !FONTS ? r.fulfill({ body: "", contentType: "text/css" }) : /googleapis/.test(u) ? r.fulfill({ path: FONTS + "/all.css", contentType: "text/css" }) : r.fulfill({ path: FONTS + "/" + u.split("/").pop(), contentType: "font/woff2", headers: { "access-control-allow-origin": "*" } }); };
const ctx = await browser.newContext({ viewport: { width: +(process.env.W||1366), height: 768 }, deviceScaleFactor: 2 });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, font);
const logs = [];
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message + " " + String(e.stack || "").split("\n").slice(1, 9).map((x) => x.trim().split("/").pop()).join(" < "))); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben T.", "Cal M."].concat(PART === "class" ? "Dee Eli Fay Gus Hana Ian Jo Kai Lena Max Nia Omar Pia Quin Rosa Sam Tess Uma Vic Wren Xan Zoe".split(" ").map((n, i) => n + " " + "SBCDFGHJKLMNPRSTVWXYZA"[i] + ".") : []);
const qn = (n) => ({ q: "Q" + n + ": Solve " + (n + 1) + "x = " + (n + 1) * 6 + ".", a: "6" });
const cats = [{ n: "AL 8.11", clues: [1, 2, 3, 4].map(qn) }, { n: "AL 8.12", clues: [5, 6, 7, 8].map(qn) }];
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
  await F.setDoc(d("games/s_wl1"), { title: "Two-step equations", cats, at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "wl1", title: "Two-step equations", cats: 2, clues: 8, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, cats });
if (PART === "class") await t0.evaluate(() => localStorage.setItem("anchorboard-vault-setup", JSON.stringify({ retry: false, slow: false, steps: false })));   // one try a question, no waits: the simulated students answer quickly
await rt("hosts/" + uid, { method: "PUT", body: "true" }); await t0.close();
const room = () => get("teacher/" + uid + "/games/room"), me = async (i) => { const G = await room(); return Object.values(G.players).find((p) => p.nm === names[i]); };
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=wl1");
await R.waitForSelector("text=Open the room", { timeout: 30000 });
if (PART === "play") { const t = await R.evaluate(() => { const p = document.getElementById("livePanel"); p.querySelectorAll("details").forEach((d) => { d.open = true; }); return p.textContent; }); check(/Slow down guessing/.test(t) && !/See their work live as they draw/.test(t), "setup: the old \"See their work live\" switch is gone, the rest are there"); }
await R.click("text=Open the room"); await R.waitForSelector("text=Start the game", { timeout: 30000 });
await until(async () => !!(await room()).code); const code = (await room()).code; console.log("code", code, (await room()).be); check((await room()).be === "rt", "the game runs in the Realtime Database");
const kids = [];
await Promise.all((PART === "class" ? [0, 1] : [0, 1, 2]).map(async (i) => {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => r.fulfill({ path: FB + r.request().url().split("/").pop(), contentType: "text/javascript" })); await c.route(/fonts\.(googleapis|gstatic)\.com/, font);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg;
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
  if (!(await pg.$(".pname"))) { await pg.click("form.pform button.pbtn.go"); await pg.waitForSelector(".pname", { timeout: 20000 }); }
  await pg.locator(".pname").nth(i).click(); for (const d of ["1", "2", String(3 + i)]) await pg.click(".pkey:text-is('" + d + "')"); await pg.click("button:has-text('Join the game')");
}));
const [ava, ben, cal] = kids;
/* work that looks like a student's: steps written with a small stick font */
const FONT = { 0: "3,0 0,4 0,12 3,16 7,16 10,12 10,4 7,0 3,0", 1: "2,4 5,0 5,16", 2: "0,4 3,0 7,0 10,4 9,8 0,16 10,16", 3: "0,2 5,0 9,3 5,7 10,11 6,16 0,14", 4: "7,16 7,0 0,11 10,11", 5: "9,0 1,0 0,7 6,6 10,10 7,16 0,15", 6: "8,0 2,6 0,12 4,16 9,13 8,8 1,10", 7: "0,0 10,0 4,16", 8: "5,8 1,4 5,0 9,4 5,8 0,12 5,16 10,12 5,8", 9: "9,5 5,8 1,4 5,0 9,4 7,16", x: "0,6 9,16|9,6 0,16", "+": "0,9 10,9|5,4 5,14", "-": "0,9 10,9", "=": "0,6 10,6|0,12 10,12", "/": "0,16 10,0" };
const box = async (pg) => (await pg.$("#padhost")).boundingBox();
const draw = async (pg, n = 6, again = 0) => {
  const bb = await box(pg), x0 = bb.x + Math.max(40, bb.width - 420);
  for (const [t, y] of again ? [["x=6", 210]] : [[n + "x=" + n * 6, 70], ["/" + n + " /" + n, 140]]) { let x = x0; for (const c of t) { for (const st of (FONT[c] || "").split("|").filter(Boolean)) { const p = st.split(" ").map((q) => q.split(",").map(Number)); await pg.mouse.move(x + p[0][0] * 2, bb.y + y + p[0][1] * 2.4); await pg.mouse.down(); for (const [a, b] of p.slice(1)) await pg.mouse.move(x + a * 2, bb.y + y + b * 2.4, { steps: 2 }); await pg.mouse.up(); } x += 30; } }
};
const tx = async (p, s) => ((await p.textContent(s, { timeout: 5000 }).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const tileOf = (nm) => ".wwTile:has(.wwH b:text-is('" + nm + "'))", shot = (p, n) => p.screenshot({ path: OUT + "/" + n + ".png" });
const dark = (p, s) => p.$eval(s + " canvas", (c) => { const g = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < g.length; i += 4) if (g[i] < 90) n++; return n; }).catch(() => 0);
const inked = (nm) => until(async () => (await dark(R, tileOf(nm))) > 50), st = (nm) => tx(R, tileOf(nm) + " .wwSt"), qOn = async (pg) => +(/Q(\d+)/.exec(await tx(pg, ".pq")) || [0, 0])[1];
const mine = async (nm) => { const G = await room(), id = Object.keys(G.players).find((k) => G.players[k].nm === nm); return (await rt("rooms/" + code + "/p/" + id)) || {}; };
const openWall = async () => { await R.click("#livePanel .vrtabs5 button:has-text('Work')"); await R.click("#livePanel .lnwallb"); await R.waitForSelector(".ww"); await until(async () => !!(await rt("walls/" + code + "/on"))); };
/** Type an answer and Submit, then go on to the next question. */
const answer = async (pg, i, a) => { const n0 = (await me(i)).n; await pg.locator(".pafield input:visible").first().fill(a); await pg.click("form.ans button.pbtn.go"); return until(async () => (await me(i)).n > n0); };
const next = async (pg) => { for (let k = 0; k < 12 && !(await pg.$(".pafield input")); k++) { const b = pg.locator("button:has-text('Next question'):visible, button:has-text('Skip'):visible, button:has-text('Back to questions'):visible"); if (await b.count()) await b.first().click().catch(() => {}); await sleep(400); } };
await until(async () => Object.keys((await room()).players || {}).length === kids.length);
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu&screen=live&period=1st"); await R.bringToFront();
if (PART !== "class") { await R.click("text=Start the game"); await Promise.all(kids.map((k) => k.waitForSelector("#padhost canvas", { timeout: 20000 }))); }

if (PART === "play") {
  await draw(ava); await sleep(5800);
  check(!(await mine("Ava R.")).img && !(await rt("walls/" + code)), "wall closed: nothing she draws is sent before Submit");
  await R.click("#livePanel .vrtabs5 button:has-text('Work')"); await sleep(400); check(!/See work live as they draw/.test(await tx(R, "#livePanel")), "the Work tab has Live wall instead of See work live"); await shot(R, "remote-button"); await openWall();
  check(await inked("Ava R."), "opened: what Ava already had on the pad shows, before Submit");
  const t1 = Date.now(); await draw(ben, 5); check(await inked("Ben T."), "Ben's lines show " + ((Date.now() - t1) / 1000).toFixed(1) + " s after he starts");
  check(!(await mine("Ava R.")).img && !(await mine("Ben T.")).img, "as pen lines: no picture was sent"); const w = JSON.stringify(await rt("walls/" + code)); check(!/Ava|Ben|Cal/.test(w) && !/data:image/.test(w), "in the database: no names, no pictures (" + w.length + " letters)");
  const qa = await qOn(ava); check((await tx(R, tileOf("Ava R.") + " .wwQn")) === "Q" + qa, "her tile says which question (Q" + qa + ")"); check((await tx(R, ".wwT b")) === "Two-step equations" && /1st period · 3 students in/.test(await tx(R, ".wwSum")), "the top: " + (await tx(R, ".wwT")));
  await ava.locator(".pafield input:visible").first().fill("6"); check(await until(async () => /Typed: 6/.test(await tx(R, tileOf("Ava R.")))), "the answer she is typing shows"); await shot(R, "wall");
  // big, and on the board with no name
  await R.click(tileOf("Ava R.")); await R.waitForSelector(".wwBig:not([hidden]) canvas"); check((await tx(R, ".wwInfo")).includes("Q" + qa + ":") && /No answer yet/.test(await tx(R, ".wwInfo")) && /Key: 6/.test(await tx(R, ".wwInfo")), "big: her own question, No answer yet, the key"); await shot(R, "wall-big");
  await R.click(".wwBoard button:has-text('Show on the board')"); check(await until(async () => B.evaluate(() => { const im = document.querySelector(".vrpadimg img"); return !!im && im.naturalWidth > 100; })), "the board shows her pad"); check(/Student work/.test(await tx(B, ".vrpad")) && !/Ava/.test(await tx(B, ".vrpad")), "with no name on it"); await B.bringToFront(); await sleep(500); await shot(B, "board"); await R.bringToFront();
  const src = await B.getAttribute(".vrpadimg img", "src"); await draw(ava, 6, 1); check(await until(async () => (await B.getAttribute(".vrpadimg img", "src")) !== src), "the board follows what she writes"); check(!(await R.$(".wwBoard button:has-text('Update the board')")), "so there is no Update button");
  await R.click(".wwBoard button:has-text('Take it off the board')"); check(await until(async () => !(await B.$(".vrpad"))), "Take it off the board"); await R.keyboard.press("Escape");
  // Submit: right, wrong, and on to the next question
  check(await answer(ava, 0, "6"), "Ava submits and the game takes it"); check(await until(async () => /✓ 1 of 1 right/.test(await tx(R, tileOf("Ava R.") + " .wwF"))), "her tile: " + (await tx(R, tileOf("Ava R.") + " .wwF")));
  await next(ava); const qb = await qOn(ava); check(qb !== qa && (await until(async () => (await tx(R, tileOf("Ava R.") + " .wwQn")) === "Q" + qb && /No work yet/.test(await tx(R, tileOf("Ava R.") + " .wwPic")))), "the next question: Q" + qb + ", a clean pad"); await draw(ava, 4); check(await inked("Ava R."), "and her new work shows");
  await answer(ben, 1, "9"); check(await until(async () => /✗ 0 of 1 right/.test(await tx(R, tileOf("Ben T.") + " .wwF"))), "Ben misses: " + (await tx(R, tileOf("Ben T.") + " .wwF"))); await R.selectOption(".wwOrd", "q"); await sleep(300); await R.selectOption(".wwOrd", "class");
  // close, and the game goes on; open again, and it still does
  await R.click(".wwX"); check(await until(async () => !(await rt("walls/" + code)) && JSON.parse((await rt("rooms/" + code + "/d")).j).wall === 0), "closed: erased, and the mark is off the room"); await openWall(); check(await inked("Ava R."), "opened again: her pad is back"); await R.click(".wwX"); await sleep(1500);
  check(await answer(ava, 0, "6"), "with the wall closed the game still takes her answer (same connection)");
  await openWall(); await R.evaluate(() => { [...document.body.children].forEach((x) => { x.inert = false; }); const w = document.querySelector(".ww"); w.style.visibility = "hidden"; w.style.pointerEvents = "none"; }); await R.click("#livePanel .vrpausebtn"); check(await until(async () => (await st("Cal M.")) === "Paused"), "Pause: the tiles say so"); await R.click("#livePanel .vrpausebtn"); check(await until(async () => (await st("Cal M.")) !== "Paused"), "and Resume");
  await R.click("#livePanel .vrendbtn"); await sleep(300); await R.click("#livePanel .vrendbtn"); check(await until(async () => (await tx(R, ".wwT b")) === "Game over" && (await st("Cal M.")) === "Game over"), "the game ends with the wall open: it says Game over and stays"); await R.evaluate(() => { const w = document.querySelector(".ww"); w.style.visibility = ""; w.style.pointerEvents = ""; }); await R.click(".wwX"); check(await until(async () => !(await rt("walls/" + code))), "closed: erased");
}
if (PART === "after") {
  for (const [k, i, a] of [[ava, 0, "6"], [ben, 1, "9"], [cal, 2, "6"]]) { await draw(k, 5); await answer(k, i, a); }
  const end = async () => { await R.click("#livePanel .vrendbtn"); await sleep(300); await R.click("#livePanel .vrendbtn"); }; await end();
  await R.click("text=Go over the missed questions"); await R.click("#livePanel button:has-text('Send it back blank')"); await Promise.all(kids.map((k) => k.waitForSelector("#padhost canvas", { timeout: 20000 })));
  await R.click("#livePanel .lnwallb"); await R.waitForSelector(".ww"); await draw(ava, 5); check(await inked("Ava R.") && (await tx(R, ".wwT b")) === "Trying it again" && (await tx(R, tileOf("Ava R.") + " .wwQn")) === "Again", "Send it back: her new work shows"); await R.click(tileOf("Ava R.")); check(/Solve/.test(await tx(R, ".wwInfo")) && /Key: 6/.test(await tx(R, ".wwInfo")), "with the question and key"); await shot(R, "again-big"); await R.keyboard.press("Escape");
  await ava.locator(".pafield input:visible").first().fill("6"); await ava.click("form.ans button.pbtn.go"); check(await until(async () => (await st("Ava R.")) === "Sent"), "she sends it: Sent (" + (await tx(R, tileOf("Ava R.") + " .wwF")) + ")"); await R.click(tileOf("Ava R.")); check(/✓ Answered 6/.test(await tx(R, ".wwInfo")), "and what she answered is there when you open it"); await R.keyboard.press("Escape"); await R.click(".wwX");
  await R.click("#livePanel button:has-text('Stop and show')"); await R.click("#livePanel button:has-text('Back to final scores')"); await R.click("#livePanel button:has-text('Exit ticket')"); await R.click("#livePanel button:has-text('Start the exit ticket')"); await Promise.all(kids.map((k) => k.waitForSelector("#padhost canvas", { timeout: 20000 })));
  await R.click("#livePanel .lnwallb"); await R.waitForSelector(".ww"); await draw(ben, 5); check(await inked("Ben T.") && (await tx(R, ".wwT b")) === "Exit ticket" && (await tx(R, tileOf("Ben T.") + " .wwQn")) === "Exit 1", "the exit ticket: Ben's work on Exit 1"); await R.click(tileOf("Ben T.")); check(/Solve/.test(await tx(R, ".wwInfo")) && /Key: 6/.test(await tx(R, ".wwInfo")), "with the question and key"); await R.keyboard.press("Escape");
  await ben.locator(".pafield input:visible").first().fill("6"); await ben.click("form.ans button.pbtn.go"); check(await until(async () => /1 of \d sent/.test(await tx(R, tileOf("Ben T.") + " .wwF")) && (await tx(R, tileOf("Ben T.") + " .wwQn")) === "Exit 2"), "he sends one: " + (await tx(R, tileOf("Ben T.") + " .wwF")) + ", now on Exit 2"); await shot(R, "exit");
  await R.evaluate(() => { [...document.body.children].forEach((x) => { x.inert = false; }); const w = document.querySelector(".ww"); w.style.visibility = "hidden"; w.style.pointerEvents = "none"; }); await R.click("#livePanel button:has-text('Finish the exit ticket')"); await R.click("#livePanel button:has-text('Close the room')"); await R.click("#livePanel button:has-text('Tap again')", { timeout: 3000 }).catch(() => {});
  check(await until(async () => !(await rt("rooms/" + code)) && !(await rt("walls/" + code)) && !(await R.$(".ww"))), "Close the room with the wall open: the wall closes, and the room and the wall are erased"); await sleep(1500); check(!(await rt("rooms/" + code)), "and the room stays gone");
}
if (PART === "class") {
  const ns = names.map((n, i) => i).slice(2), r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(9), put = (id, o) => rt("rooms/" + code + "/p/" + id, { method: "PATCH", body: JSON.stringify(o) });
  await Promise.all(ns.map((i) => put("sim" + i, { at: Date.now(), ni: i, cn: 1, code: "12" + (3 + i % 7) }))); check(await until(async () => Object.keys((await room()).players).length === names.length, 20000), "a class of " + names.length + " is in");
  await R.click("text=Start the game"); await Promise.all(kids.map((k) => k.waitForSelector("#padhost canvas", { timeout: 20000 }))); await openWall();
  const ops = (i, n) => { const o = {}, a = n + 1, L0 = [a + "x=" + a * 6, "/" + a + " /" + a, "x=6"].slice(0, 1 + Math.floor(r() * 3)), k = 2.3 + r() * 0.8; let at = 0; L0.forEach((t, li) => { let x = 60 + r() * 20 + li * 6; const y = 60 + li * 72 + r() * 8; [...t].forEach((c) => { (FONT[c] || "").split("|").filter(Boolean).forEach((s1) => { const p = s1.split(" ").map((q) => q.split(",").map(Number)).map(([u, v]) => [Math.round(x + u * k + r() * 3), Math.round(y + v * k + r() * 3)]); o[at] = L.line({ t: at * 900, s: { c: "#14213D", w: 6, p } }); at++; }); x += 14 * k; }); }); return o; };
  await draw(ava, 5); await draw(ben, 5);
  // each simulated student answers a few, so the tiles have scores; sim4 misses three in a row
  for (let q = 0; q < 3; q++) { const G = await room(); await Promise.all(ns.map((i) => { const p = G.players["sim" + i]; return put("sim" + i, { a: { n: Date.now() + i, q: p.qn, t: i === 4 || (i + q) % 5 === 0 ? "9" : "6", w: "40.0.40", sv: 30 }, img: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", iq: p.qn, it: Date.now() }); })); await sleep(2500); }
  const G = await room(); await Promise.all(ns.map((i) => { const p = G.players["sim" + i], q = G.qs[p.ord[p.qn % p.ord.length]], n = +(/Q(\d+)/.exec(q.q) || [0, 1])[1]; return rt("walls/" + code + "/s/sim" + i, { method: "PUT", body: JSON.stringify(Object.assign({ n: -1, p: "1st", k: "q" + p.qn, a: Date.now() }, i % 9 ? { o: ops(i, n) } : {})) }); }));
  check(await until(async () => (await R.$$(".wwTile canvas")).length >= 20), "every pad with work is up"); check(await until(async () => (await st(names[4])) === "Stuck"), names[4] + " missed three in a row: Stuck"); await R.selectOption(".wwOrd", "quiet"); check(await until(async () => (await tx(R, ".wwTile .wwH b")) === names[4], 14000), "Stuck and quiet first puts them on top"); await R.selectOption(".wwOrd", "class"); await until(async () => (await tx(R, ".wwTile .wwH b")) === names[0], 14000);
  const fit = await R.evaluate(() => { const g = document.querySelector(".wwGrid"), m = document.querySelector(".wwMain"); return { cols: new Set([...g.children].map((x) => Math.round(x.getBoundingClientRect().left))).size, over: m.scrollHeight - m.clientHeight, w: Math.round(g.children[0].getBoundingClientRect().width), n: g.children.length }; });
  check(fit.n === names.length && fit.over <= 2, "the class fits with no scrolling (" + JSON.stringify(fit) + ")"); await shot(R, "class");
}
const bad = logs.filter((l) => /PAGEERROR/.test(l)); if (bad.length) { console.log(bad.join("\n")); fails.push("page errors"); } else if (logs.length) console.log("LOGS " + logs.slice(0, 6).join("\n"));
console.log(fails.length ? fails.length + " FAILED" : "all passed"); await browser.close(); process.exit(fails.length ? 1 : 0);

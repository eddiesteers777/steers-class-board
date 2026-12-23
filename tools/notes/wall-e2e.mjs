// Dec 22 (phase 4, step 2 of the student screens audit): the live wall for Live notes and the bellringer. A real Remote, the
// board, and four follow.html students with the Firestore, Auth and Realtime Database emulators (both rules files applied):
// the teacher sees work as it is written, before Submit; one pad goes on the board as it was, with no name.
// "kinds" is the bellringer sent by itself, a blank whiteboard, a quick vote and the own-pace ladder.
// "class" adds 21 simulated students for the layout. Made-up names.
// Needs what tools/notes/keep-work-e2e.mjs needs, plus the Realtime Database emulator on 9000.
// Run: node tools/notes/wall-e2e.mjs <shots dir> [wall|kinds|class]
import fs from "node:fs";
import path from "node:path";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots", PART = process.argv[3] || "wall", SCR = PART === "kinds" ? "bell" : "blank", ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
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
const names = ["Ava R.", "Ben T.", "Cal M.", "Dee S."].concat(PART === "class" ? "Eli Fay Gus Hana Ian Jo Kai Lena Max Nia Omar Pia Quin Rosa Sam Tess Uma Vic Wren Xan Zoe".split(" ").map((n, i) => n + " " + "BCDFGHJKLMNPRSTVWXYZA"[i] + ".") : []);
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachln", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  return u;
}, { names });
await rt("hosts/" + uid, { method: "PUT", body: "true" });
await t0.close();
const W = +(process.env.W || 1366);
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&screen=" + SCR + "&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await new Promise((r) => setTimeout(r, 2500));
if (await R.locator("#rtab-class").isVisible().catch(() => false)) await R.click("#rtab-class");   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen");
await R.click("text=Start live notes for 1st period");
await R.click(".lntab:has-text('Send')"); await sleep(300);
await R.waitForSelector(".lnwbbtn", { timeout: 20000 });
const notes = await get("teacher/" + uid + "/games/notes"); const code = notes.code; console.log("code", code);
const kids = [];
await Promise.all([0, 1, 2, 3].map(async (i) => {
  const c = await browser.newContext(i === 3 ? { viewport: { width: 390, height: 844 } } : { viewport: { width: 1366, height: 768 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); if (/database/.test(f)) c.rtdb = 1; r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, font);
  const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg; pg.c = c;
  await pg.goto(BASE + "/follow.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 });
  await pg.locator(".pname").nth(i).click();
  await pg.waitForSelector(".lnfollow, #padhost", { timeout: 20000 });
}));
const [ava, ben, cal, dee] = kids;
const sendQ = async (q, a) => {
  await R.click(".lntab:has-text('Send')"); await sleep(300); await R.click(".lnways .lnsegb:has-text('Type one')"); await R.fill("textarea.lnq", q); await R.fill(".lnkey", a);
  await R.click("#notesPanel button:has-text('Send to every Chromebook')");
};
// work that looks like a student's: steps written with a small stick font (each letter's strokes on a 10 by 16 grid)
const FONT = { 0: "3,0 0,4 0,12 3,16 7,16 10,12 10,4 7,0 3,0", 1: "2,4 5,0 5,16", 2: "0,4 3,0 7,0 10,4 9,8 0,16 10,16", 3: "0,2 5,0 9,3 5,7 10,11 6,16 0,14", 4: "7,16 7,0 0,11 10,11", 5: "9,0 1,0 0,7 6,6 10,10 7,16 0,15", 6: "8,0 2,6 0,12 4,16 9,13 8,8 1,10", 7: "0,0 10,0 4,16", 8: "5,8 1,4 5,0 9,4 5,8 0,12 5,16 10,12 5,8", 9: "9,5 5,8 1,4 5,0 9,4 7,16", x: "0,6 9,16|9,6 0,16", "+": "0,9 10,9|5,4 5,14", "-": "0,9 10,9", "=": "0,6 10,6|0,12 10,12", "/": "0,16 10,0" };
const draw = async (pg, again = 0) => {   // the first two steps, or the next one
  const bb = await (await pg.$("#padhost")).boundingBox(), x0 = bb.x + (bb.width > 700 ? 640 : 40);
  for (const [t, y] of again ? [["x=6", 210]] : [["+7 +7", 70], ["3x=18", 140]]) { let x = x0; for (const c of t) { for (const st of (FONT[c] || "").split("|").filter(Boolean)) { const p = st.split(" ").map((q) => q.split(",").map(Number)); await pg.mouse.move(x + p[0][0] * 2, bb.y + y + p[0][1] * 2.4); await pg.mouse.down(); for (const [a, b] of p.slice(1)) await pg.mouse.move(x + a * 2, bb.y + y + b * 2.4, { steps: 2 }); await pg.mouse.up(); } x += 30; } }
};
const ink = (pg) => pg.evaluate(() => { const c = document.querySelector("canvas.padcv"); if (!c) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
const typed = (pg) => pg.inputValue(".pform.ans .ptext");
const notesDoc = () => get("teacher/" + uid + "/games/notes");
const idOf = (N, nm) => Object.keys(N.players).find((k) => N.players[k].nm.startsWith(nm));


const tx = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const tileOf = (nm) => ".wwTile:has(.wwH b:text-is('" + nm + "'))", shot = (p, n) => p.screenshot({ path: OUT + "/" + n + ".png" });
const dark = (p, s) => p.$eval(s + " canvas", (c) => { const g = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < g.length; i += 4) if (g[i] < 90) n++; return n; }).catch(() => 0);
const pads = async () => Object.values((await rt("walls/" + code + "/s")) || {});
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu&screen=" + SCR + "&period=1st"); await R.bringToFront();
const openWall = async () => { await R.click(".lntab:has-text('Check-in')"); await R.click(".lnwallb"); await R.waitForSelector(".ww"); };
if (PART !== "kinds") await sendQ("Solve 3x - 7 = 11", "x = 6");
await Promise.all(kids.map((k) => k.waitForSelector("#padhost canvas.padcv", { timeout: 20000 })));

if (PART === "wall") {
  await draw(ava); await sleep(2200);
  check(!ava.c.rtdb && !(await rt("walls/" + code)), "wall closed: a student's page loads nothing for it and sends nothing");
  await ava.fill(".pform.ans .ptext", "x ="); await ava.evaluate(() => { document.querySelector("#padhost").dataset.mark = "1"; });
  await R.screenshot({ path: OUT + "/remote-button.png" }); await openWall();
  check(await until(async () => (await dark(R, tileOf("Ava R."))) > 50), "opened: what Ava already had on the pad shows, before Submit");
  check(await ava.evaluate(() => !!document.querySelector("#padhost[data-mark]")) && (await typed(ava)) === "x =", "her page didn't redraw, and her answer is still in the box");
  check(/Typed: x =/.test(await tx(R, tileOf("Ava R."))), "the answer she is typing shows too (" + (await tx(R, tileOf("Ava R."))) + ")");
  check(/^Check-in 1: Solve 3x/.test(await tx(R, ".wwT b")), "the top says the problem (" + (await tx(R, ".wwT b")) + ")"); check(!(await R.$(".wwOrd option[value=q]")), "no By question order: they are all on one problem");
  const t0 = Date.now(); await draw(ben); check(await until(async () => (await dark(R, tileOf("Ben T."))) > 50), "Ben's lines show " + ((Date.now() - t0) / 1000).toFixed(1) + " s after he starts");
  await draw(dee); await dee.click("#helpBtn"); check(await until(async () => (await tx(R, tileOf("Dee S.") + " .wwSt")) === "Stuck"), "I'm stuck shows on Dee's tile (on a phone)");
  const ps = await pads(); check(ps.length === 4 && ps.every((v) => v.n === -1 && v.k === "c1" && !JSON.stringify(v).match(/Ava|Ben|Cal|Dee/)), "in the database: no names");
  await shot(R, "wall");
  // on the board, before Submit, with no name, and frozen
  await R.click(tileOf("Ava R.")); await R.waitForSelector(".wwBig:not([hidden]) canvas"); check(/Solve 3x/.test(await tx(R, ".wwInfo")) && /Not sent yet/.test(await tx(R, ".wwInfo")) && /Key: x = 6/.test(await tx(R, ".wwInfo")), "big: the problem, Not sent yet, the key"); await shot(R, "wall-big");
  await R.click(".wwBoard button:has-text('Show on the board')");
  check(await until(async () => B.evaluate(() => { const im = document.querySelector(".lnwork img"); return !!im && im.naturalWidth > 100; })), "the board shows her pad");
  check(!/Ava/.test(await tx(B, "body")) && /Student work/.test(await tx(B, ".lnwork")), "with no name on the board"); await B.bringToFront(); await sleep(600); await shot(B, "board"); await R.bringToFront();
  check(await R.isVisible(".wwBoard button:has-text('Take it off the board')"), "the button turns to Take it off the board");
  const src = await B.getAttribute(".lnwork img", "src"); await draw(ava, 1); check(await until(() => R.isVisible(".wwBoard button:has-text('Update the board')")), "she writes more: Update the board"); check((await B.getAttribute(".lnwork img", "src")) === src, "the board stays as it was until then");
  await R.click(".wwBoard button:has-text('Update the board')"); check(await until(async () => { const s = await B.getAttribute(".lnwork img", "src"); return !!s && s !== src; }), "Update the board: the new lines are up");
  // the Remote's keys stay quiet behind the wall
  const at = () => get("teacher/" + uid + "/board/state").then((d) => JSON.stringify(d && [d.screen, d.note, d.prob, d.blank])), a0 = await at(); await R.keyboard.press("Escape"); await R.keyboard.press("ArrowRight"); await R.keyboard.press(" ").catch(() => {}); await sleep(800); check((await at()) === a0 && !!(await R.$(".ww")), "arrow keys and Space on the wall don't move the lesson"); if (await R.$(".wwBig:not([hidden])")) await R.keyboard.press("Escape");
  // Submit
  await ben.fill(".pform.ans .ptext", "x = 6"); await ben.click("#goBtn"); check(await until(async () => /✓ x = 6/.test(await tx(R, tileOf("Ben T.") + " .wwF")) && (await tx(R, tileOf("Ben T.") + " .wwSt")) === "Sent"), "Ben submits: Sent, with a check (" + (await tx(R, tileOf("Ben T.") + " .wwF")) + ")");
  check(!!(await R.$(tileOf("Ben T.") + " .wwPic img")), "his tile shows the picture he sent"); await cal.fill(".pform.ans .ptext", "x = 4"); await cal.click("#goBtn"); await sleep(800);   // no work: refused by the page
  check(/2 stuck|1 stuck/.test(await tx(R, ".wwSum")) && /1 sent/.test(await tx(R, ".wwSum")), "the count on top (" + (await tx(R, ".wwSum")) + ")");
  // changing an answer after Submit goes back to live lines
  await sleep(4500); await ben.click(".pbtn:has-text('Change my answer')"); await ben.waitForSelector("#padhost canvas"); await draw(ben, 1); check(await until(async () => !!(await R.$(tileOf("Ben T.") + " .wwPic canvas")) && (await tx(R, tileOf("Ben T.") + " .wwSt")) !== "Sent"), "Ben changes it: his live lines are back");
  // the next problem
  await R.click(".wwX"); check(await until(async () => !(await rt("walls/" + code))), "closed: erased from the database"); check(await until(async () => !(await get("rooms/" + code)).wall), "and the mark is off the room"); check(await R.isVisible(".lnwallb"), "the Remote is back as it was"); check(/Student work/.test(await tx(B, ".lnwork")), "what is on the board stays until you take it off");
  await openWall(); check(await until(async () => (await dark(R, tileOf("Ava R."))) > 50), "opened again: the pads are back");
  await R.evaluate(async () => { document.querySelector(".ww").style.visibility = "hidden"; }); await R.evaluate(() => { [...document.body.children].forEach((x) => { x.inert = false; }); }); await R.evaluate(() => { document.querySelector(".ww").style.pointerEvents = "none"; });
  await sendQ("Solve 2(x + 3) = 14", "x = 4"); await R.evaluate(() => { const w = document.querySelector(".ww"); w.style.visibility = ""; w.style.pointerEvents = ""; });
  check(await until(async () => /^Check-in 2: Solve 2/.test(await tx(R, ".wwT b"))), "the next problem goes out with the wall still open: the top changes"); check(await until(async () => /No work yet/.test(await tx(R, tileOf("Ava R.") + " .wwPic"))), "and the pads start clean");
  await draw(ava); check(await until(async () => (await dark(R, tileOf("Ava R."))) > 50), "her new work shows"); check(!(await B.$(".lnwork")), "the board went back to the count");
  const cu = await cal.url(); await draw(cal); await until(async () => (await dark(R, tileOf("Cal M."))) > 50); await cal.goto("about:blank"); check(await until(async () => (await tx(R, tileOf("Cal M.") + " .wwSt")) === "Left the page"), "Cal closes the page: the tile says so"); await cal.goto(cu); await cal.waitForSelector("#padhost canvas"); check(await until(async () => (await tx(R, tileOf("Cal M.") + " .wwSt")) !== "Left the page" && (await dark(R, tileOf("Cal M."))) > 50), "and comes back with the work");
  // the end of live notes erases everything
  await R.click(tileOf("Ava R.")); await R.click(".wwBoard button:has-text('Show on the board')"); await until(async () => !!(await get("teacher/" + uid + "/games/notesShow"))); await R.keyboard.press("Escape"); await R.click(".wwX");
  await R.click(".lntab:has-text('Class')"); await R.click(".gpend"); await sleep(300); await R.click(".gpend"); check(await until(async () => !(await get("rooms/" + code)) && !(await get("teacher/" + uid + "/games/notesShow")) && !(await rt("walls/" + code))), "End live notes: the room, the wall and the picture on the board are all gone"); await sleep(1500); check(!(await get("rooms/" + code)), "and the room stays gone");
}
if (PART === "kinds") {
  const q = await tx(ava, ".pq"); check(q.length > 5, "the bellringer problem went out by itself (" + q.slice(0, 50) + ")");
  await draw(ava); await ava.fill(".pform.ans .ptext", "7"); await ava.click("#goBtn"); await ava.waitForSelector("#padhost", { state: "detached", timeout: 15000 }); await openWall();
  check(await until(async () => !!(await R.$(tileOf("Ava R.") + " .wwPic img"))), "Ava sent hers before the wall opened: the picture she sent shows"); check(/^Check-in 1: /.test(await tx(R, ".wwT b")), "the top says it (" + (await tx(R, ".wwT b")).slice(0, 60) + ")");
  await draw(ben); await until(async () => (await dark(R, tileOf("Ben T."))) > 50); await shot(R, "bell-wall"); await R.click(tileOf("Ben T.")); await R.click(".wwBoard button:has-text('Show on the board')");
  check(await until(async () => !!(await B.$(".lnwork img"))) && !/Ben T/.test(await tx(B, "body")), "Ben's bellringer work is on the board's bellringer screen, no name"); await B.bringToFront(); await sleep(500); await shot(B, "bell-board"); await R.bringToFront();
  await R.click(".wwBoard button:has-text('Take it off')"); check(await until(async () => !(await B.$(".lnwork"))), "Take it off the board"); await R.keyboard.press("Escape"); await R.click(".wwX");
  const go = async (way, sel) => { await R.click(".lntab:has-text('Send')"); if (way) await R.click(".lnways .lnsegb:has-text('" + way + "')"); await R.waitForSelector(sel, { timeout: 20000 }); await R.click(sel); };
  await go("", ".lnwbbtn"); await ava.waitForSelector("#padhost canvas"); await openWall(); await draw(ava); check(await until(async () => (await dark(R, tileOf("Ava R."))) > 50) && (await tx(R, ".wwT b")) === "Whiteboard", "a blank whiteboard shows live (" + (await tx(R, ".wwT b")) + ")"); await R.click(tileOf("Ava R.")); check(await R.isVisible(".wwBoard button:has-text('Show on the board'):not(:disabled)"), "and can go on the board"); await R.keyboard.press("Escape"); await R.click(".wwX");
  await go("Ladder", ".lnladgo"); await ava.waitForSelector(".lnlad #padhost canvas", { timeout: 20000 }); await openWall(); await draw(ava);
  check(await until(async () => (await dark(R, tileOf("Ava R."))) > 50) && /0 right/.test(await tx(R, tileOf("Ava R."))) && /^Ladder/.test(await tx(R, ".wwT b")), "the ladder: her own problem's work, " + (await tx(R, tileOf("Ava R.")))); await R.click(tileOf("Ava R.")); check((await tx(R, ".wwQ")).length > 5 && /Key: /.test(await tx(R, ".wwInfo")), "big: her own problem and its key (" + (await tx(R, ".wwInfo")).slice(0, 60) + ")"); await shot(R, "ladder-big"); await R.keyboard.press("Escape"); await R.click(".wwX");
  await go("Vote", ".lnwkstd .lnswapb:not(:disabled)"); await R.click(".lnupbtns .btn.go"); await ava.waitForSelector("#padhost", { state: "detached", timeout: 15000 }); check(!(await R.$(".lnwallb")), "a quick vote has no whiteboard, so no Live wall button");
}
if (PART === "class") {
  const N0 = await notesDoc(), ns = names.map((n, i) => i).slice(4), r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(9);
  await Promise.all(ns.map((i) => patch("rooms/" + code + "/p/sim" + i, { at: Date.now(), ni: i }))); check(await until(async () => Object.keys((await notesDoc()).players).length === names.length, 20000), "a class of " + names.length + " is in"); await openWall(); await until(async () => !!(await rt("walls/" + code + "/on")));
  const LINES = [["3x-7=11", "+7 +7", "3x=18", "x=6"], ["3x-7=11", "3x=4", "x=4/3"], ["3x=11+7", "3x=18"], ["3x-7=11", "-7 -7", "3x=4"], ["3x-7=11", "+7 +7", "3x=18", "/3 /3", "x=6"]];
  const ops = (i) => { const o = {}, L0 = LINES[i % LINES.length], n = 1 + Math.floor(r() * L0.length), k = 2.3 + r() * 0.8; let at = 0; L0.slice(0, n).forEach((t, li) => { let x = 60 + r() * 20 + li * 6; const y = 60 + li * 72 + r() * 8; [...t].forEach((c) => { (FONT[c] || "").split("|").filter(Boolean).forEach((st) => { const p = st.split(" ").map((q) => q.split(",").map(Number)).map(([a, b]) => [Math.round(x + a * k + r() * 3), Math.round(y + b * k + r() * 3)]); o[at] = L.line({ t: at * 900, s: { c: "#14213D", w: 6, p } }); at++; }); x += 14 * k; }); }); return o; };
  await draw(ava); await draw(ben);
  await Promise.all(ns.map((i) => rt("walls/" + code + "/s/sim" + i, { method: "PUT", body: JSON.stringify(Object.assign({ n: -1, p: "1st", k: "c1", a: Date.now() }, i % 9 ? { o: ops(i) } : {})) })));
  check(await until(async () => (await R.$$(".wwTile canvas")).length >= 20), "every pad with work is up"); await sleep(1200);
  const fit = await R.evaluate(() => { const g = document.querySelector(".wwGrid"), m = document.querySelector(".wwMain"); return { cols: new Set([...g.children].map((x) => Math.round(x.getBoundingClientRect().left))).size, over: m.scrollHeight - m.clientHeight, w: Math.round(g.children[0].getBoundingClientRect().width), n: g.children.length }; });
  check(fit.n === 25 && fit.over <= 2, "25 students fit with no scrolling (" + JSON.stringify(fit) + ")"); await shot(R, "class");
  await R.setViewportSize({ width: 390, height: 844 }); await sleep(700); check(await R.evaluate(() => document.querySelector(".ww").scrollWidth <= innerWidth), "on a phone nothing runs off the side"); await shot(R, "class-phone");
}
const bad = logs.filter((l) => /PAGEERROR/.test(l)); if (bad.length) { console.log(bad.join("\n")); fails.push("page errors"); } else if (logs.length) console.log("LOGS " + logs.slice(0, 6).join("\n"));
console.log(fails.length ? fails.length + " FAILED" : "all passed"); await browser.close(); process.exit(fails.length ? 1 : 0);

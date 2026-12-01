// Open Board's whiteboard toolbar = Spotlight's (Dec 1, 2026, Eddie: the go-over-the-missed-questions whiteboard on Open Board
// "still has the old tool bar"). Against the Firebase emulators: a short Vault Raid game, then on board.html:
//  - the whiteboard shows Spotlight's toolbar and pen row (js/spotlight.js bar mode), not the old rail, and starts in Draw
//  - drawing works, Math tools opens the picker, Click lets taps through (Next question), Paper changes the paper
//  - a dock tool (Timer) goes on the board; the toolbar hides on screens with no whiteboard and comes back, in Draw, on one
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/board/board-toolbar-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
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
const ctx = await browser.newContext({ viewport: { width: +(process.env.W||1366), height: 768 } });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const logs = [];
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const N = +(process.env.BOTS || 6), names = Array.from({ length: N }, (_, i) => String.fromCharCode(65 + i) + "va " + String.fromCharCode(65 + ((i * 7) % 26)) + ".");
const clues = Array.from({ length: 15 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, clues }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachvr", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "Adding", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
const solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t || ""); return m ? String(+m[1] + +m[2]) : "0"; };
const room = () => get("teacher/" + uid + "/games/room");

async function remote(tag) {
  const p = await ctx.newPage(); watch(p, tag);
  await p.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
  await p.waitForSelector("#livePanel", { timeout: 30000 });
  return p;
}
const A1 = await remote("A");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
// keep steps/second chance on (defaults), turn off "must show work" is not needed: bots send a picture
await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 20000 });
const code = (await room()).code; console.log("room", code);
// bots join
const tiny = (i) => "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="#fff"/><text x="20" y="120" font-size="40">' + i + '</text></svg>').toString("base64");
for (let i = 0; i < N; i++) await patch("rooms/" + code + "/p/bot" + i, { ni: i, code: "123", cn: Date.now(), at: Date.now() });
await sleep(2500);
await A1.click("text=Start the game");
let run = true; const answered = {}; let sent = 0;
async function bot(i) {
  while (run) {
    await sleep(1500 + Math.random() * 2500);
    const s = await get("rooms/" + code + "/s/bot" + i); if (!s) continue;
    const q = s.q || (s.exit && s.exit.q); if (!q || answered[i] === q.n) continue;
    const right = Math.random() < 0.5, t = right ? solve(q.t) : "1";
    answered[i] = q.n; sent++;
    await patch("rooms/" + code + "/p/bot" + i, { a: { n: Date.now(), q: q.n, t }, img: tiny(i + "-" + q.n), iq: q.n, it: Date.now() });
  }
}
const bots = Array.from({ length: N }, (_, i) => bot(i));
await sleep(4000);


await sleep(7000);
await A1.click("text=End the game"); await A1.click("text=Tap again to end");
await A1.waitForSelector("text=Game over", { timeout: 10000 }); await sleep(1500);
await A1.click("text=Go over the missed questions"); await sleep(2000);
run = false;
const BD = await ctx.newPage(); watch(BD, "board");
await BD.goto(BASE + "/board.html?emu&screen=live&period=1st");
await BD.waitForSelector(".fixchip", { timeout: 30000 }); await sleep(1500);
await BD.screenshot({ path: OUT + "/tb-board.png" });
const look = await BD.evaluate(() => ({ rail: !!document.querySelector("#cv .wbrail") && getComputedStyle(document.querySelector("#cv .wbrail")).display !== "none",
  dock: !!document.querySelector("#spotApp.spbar .spdock") && getComputedStyle(document.getElementById("spotApp")).display !== "none",
  pen: !!document.querySelector("#spPen:not([hidden]) .spink"), draw: !document.getElementById("cv").classList.contains("drawoff"),
  back: getComputedStyle(document.querySelector("#spotApp .sptop")).display }));
console.log("board toolbar:", JSON.stringify(look));
assert.equal(look.rail, false, "old rail hidden"); assert.ok(look.dock && look.pen, "Spotlight toolbar and pen row up"); assert.ok(look.draw, "starts in Draw"); assert.equal(look.back, "none", "no Spotlight Back button on the board");
await BD.mouse.move(700,500); await BD.mouse.down(); await BD.mouse.move(900,560,{steps:8}); await BD.mouse.up(); await sleep(400);
const ink = await BD.evaluate(() => Math.max(0, ...[...document.querySelectorAll("#cv canvas")].map((c) => { if (!c.width) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })));
console.log("inked pixels:", ink); assert.ok(ink > 50, "drawing works");
await BD.click(".spdock .sptmath"); await sleep(800); await BD.screenshot({ path: OUT + "/tb-board-math.png" });
assert.ok(await BD.evaluate(() => !!document.querySelector(".mathmenu")), "Math tools opens the picker");
await BD.keyboard.press("Escape"); await BD.click(".spm[data-m=click]"); await sleep(500);
assert.ok(await BD.evaluate(() => document.getElementById("cv").classList.contains("drawoff")), "Click turns drawing off");
const q0 = (await room()).review.qi;
await BD.click("text=Next question"); await sleep(1500);
const q1 = (await room()).review.qi; console.log("Next question:", q0, "->", q1); assert.notEqual(q1, q0, "Next question works in Click");
await BD.click(".spm[data-m=draw]"); await sleep(300);
await BD.evaluate(() => { const b=[...document.querySelectorAll(".sppen button")].find(x=>/Paper/.test(x.title)); b.click(); }); await sleep(500);
const pc = await BD.evaluate(() => document.getElementById("cv").className); console.log("paper:", pc); assert.match(pc, /p-grid/, "Paper goes to grid");
await BD.mouse.move(5,5); await sleep(5000); await BD.screenshot({ path: OUT + "/tb-board-idle.png" });
await BD.mouse.move(600,600); await BD.click(".sprack .spt[data-k=ptimer]"); await sleep(1500);
const bs = await get("teacher/" + uid + "/board/state"); assert.ok(await BD.evaluate(() => !!document.querySelector('#toolLayer [data-panel="ptimer"]')), "Timer from the toolbar goes on the board");
assert.ok(bs.tools && bs.tools.on && bs.tools.on.ptimer, "and is saved to the board state");
const seenScr = [];
for (let k = 0; k < 3; k++) {
  const r = await BD.evaluate(async () => { const btn = document.querySelector(".bnav button:last-child"); btn.click(); await new Promise(r => setTimeout(r, 1200)); return [document.body.classList.contains("wbon"), !!document.getElementById("cv"), getComputedStyle(document.getElementById("spotApp")).display, document.querySelector("#screenHost h1,#screenHost h2")?.textContent?.slice(0,40), !(document.getElementById("cv") || { classList: { contains: () => true } }).classList.contains("drawoff")]; });
  console.log("next ->", JSON.stringify(r)); seenScr.push(r);
  assert.equal(r[0], r[1], "toolbar shows exactly when a whiteboard is up"); assert.equal(r[2] !== "none", r[1], "toolbar visible only with a whiteboard"); }
assert.ok(seenScr.some((r) => !r[1]) && seenScr.some((r) => r[1] && r[4]), "hid on a screen with no whiteboard, back in Draw on one");
await BD.screenshot({ path: OUT + "/tb-board-next.png" });
await A1.click("#boardBtn"); await sleep(2500);
await A1.click(".spm[data-m=draw]").catch((e)=>console.log("nodraw",e.message)); await sleep(800);
await A1.screenshot({ path: OUT + "/tb-spot.png" });
const errs = logs.filter((l) => !/favicon|404|Failed to load resource/.test(l)); console.log("errors:", errs.slice(0, 10).join("\n")); assert.equal(errs.filter((l) => /PAGEERROR/.test(l)).length, 0, "no page errors");
console.log("Board toolbar: all checks passed");
await browser.close(); process.exit(0);

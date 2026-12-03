// The own-pace ladder in Live notes (Dec 3, 2026, Eddie: "own-pace ladder after an example (right -> harder, not yet -> easier)").
// Emulators, Week 5 8th Monday:
//  1. Send > Ladder lists this week's standards; Start a ladder gives every student their own on-level problem.
//     The room names the standard only; each student's own doc has their problem and never a key
//  2. right moves up a level with a new problem; a miss gets one more try; a second miss shows the answer and moves down
//  3. the Remote shows each level with names and who missed 2 in a row on the on-ramp; the board shows no names
//  4. a student who joins late gets a problem; End the ladder sends everyone back to the notes
// W/HT set the Remote window, KW/KH the student's. Run: node tools/notes/ladder-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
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
const ctx = await browser.newContext({ viewport: { width: +(process.env.W||1366), height: +(process.env.HT||768) } });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const logs = [];
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben T.", "Cal M.", "Dee P."];
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachln", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  const SL = await import("/js/slides.js"), NF = await import("/js/notesFrames.js"), W = (await import("/data/week5.js")).default, L = W.classes["8th"];
  const deck = { v: 1, slides: SL.fromPlan(L, 0, NF.notesFrames(L.days[0])) };
  await F.setDoc(d("slides/week5|8th|0"), deck);
  await F.setDoc(d("slides/index"), { v: 1, n: { "week5|8th|0": deck.slides.length }, off: {} });
  return u;
}, { names });
await t0.close();
const BEFORE = !!process.env.BEFORE, shot = (pg, name) => pg.screenshot({ path: OUT + "/" + name + ".png" });
const R = await ctx.newPage(); watch(R, "remote");
// the same picks every run (SEED changes them)
await R.addInitScript((seed) => { let t = seed >>> 0; Math.random = () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }, +(process.env.SEED || 7));
await R.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=mon&screen=notes&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2500);
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await sleep(300); }   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen"); await R.click("text=Start live notes for 1st period");
let code = ""; for (let i = 0; i < 40 && !code; i++) { await sleep(500); const g = await get("teacher/" + uid + "/games/notes"); code = g && g.code; }
const kidPage = async (i, wait = ".lnfollow") => {
  const kc = await browser.newContext({ viewport: { width: +(process.env.KW||1366), height: +(process.env.KH||657) } });
  await kc.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  const k = await kc.newPage(); watch(k, "kid" + i); await k.goto(BASE + "/follow.html?emu&code=" + code);
  await k.waitForSelector(".pname", { timeout: 30000 }); await k.locator(".pname").nth(i).click(); await k.waitForSelector(wait, { timeout: 20000 }); return k;
};
const kids = [await kidPage(0), await kidPage(1), await kidPage(2)];
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu"); await sleep(5000);
await R.bringToFront(); await sleep(1200);


const game = async () => get("teacher/" + uid + "/games/notes");
const idOf = async (nm) => { const g = await game(); return Object.keys(g.players).find((id) => g.players[id].nm === nm); };
const resOf = async (nm) => { const g = await game(), id = await idOf(nm); return g.lad.res[id]; };
await R.click(".lntab:has-text('Send')"); await sleep(300); await R.waitForSelector(".lnways", { timeout: 20000 }); await sleep(800);
if (BEFORE) {
  await shot(R, "remote-send"); await kids[0].bringToFront(); await shot(kids[0], "kid"); await B.bringToFront(); await sleep(800); await shot(B, "board");
  console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); await browser.close(); process.exit(0);
}
await R.click(".lnways .lnsegb:has-text('Ladder')"); await sleep(1500);
const stds = await R.$$eval(".lnladstd .lnwkt b", (b) => b.map((x) => x.textContent)); console.log("ladder standards:", stds.join(", "));
assert.ok(stds.length >= 1, "this week's standards are listed");
await shot(R, "remote-ladder-list");
await R.locator(".lnladgo").first().click(); await sleep(2500);
let g = await game(); console.log("ladder:", g.lad.n, g.lad.std, g.lad.open, Object.keys(g.lad.res).length, "students");
assert.ok(g.lad.open && Object.keys(g.lad.res).length === 3, "every student has a ladder");
const room = await get("rooms/" + code); console.log("room lad:", JSON.stringify(room.lad));
assert.ok(room.lad && room.lad.std === stds[0] && !JSON.stringify(room).includes('"cur"'), "the room names the standard and has no problems or keys");
const s0 = await get("rooms/" + code + "/s/" + (await idOf(names[0]))); console.log("kid0 s doc ld:", JSON.stringify(s0.ld));
assert.ok(s0.ld && s0.ld.q && s0.ld.lv === 2 && s0.ld.a === undefined && !JSON.stringify(s0.ld).includes('"a"'), "each student's own doc has their problem but not its key");
for (const k of kids) await k.waitForSelector(".lnlad .pq", { timeout: 15000 });
await kids[0].bringToFront(); await shot(kids[0], "kid-ladder");
const answer = async (i, t) => { const k = kids[i]; await k.fill(".lnlad .ptext", t); await k.click(".lnlad .pbtn.go"); await sleep(2500); };
const right = async (i) => answer(i, (await resOf(names[i])).cur.a);
const kv = (i) => kids[i].evaluate(() => ({ chip: document.querySelector(".lnchip").textContent, on: (document.querySelector(".lnrg.on small") || {}).textContent, right: document.querySelector(".lnladright b").textContent, fb: (document.querySelector(".lnladfb") || {}).textContent || "", q: document.querySelector(".lnlad .pq") && document.querySelector(".lnlad .pq").textContent }));
// kid 0: right, up to stretch
const q0 = (await kv(0)).q; await right(0); let v = await kv(0); console.log("kid0:", JSON.stringify(v));
assert.ok(v.on === "Stretch" && v.right === "1" && /Right! Up to stretch/.test(v.fb) && v.q !== q0, "right moves up with a new problem");
await shot(kids[0], "kid-right");
// kid 1: wrong, then wrong again: the answer shows and they drop to the on-ramp
const was = (await resOf(names[1])).cur.a;
await answer(1, "999999"); v = await kv(1); console.log("kid1 miss 1:", JSON.stringify(v)); assert.ok(/try once more/.test(v.fb) && v.on === "On level");
await kids[1].bringToFront(); await shot(kids[1], "kid-try-again");
await answer(1, "999999"); v = await kv(1); console.log("kid1 miss 2:", JSON.stringify(v)); assert.ok(v.on === "On-ramp" && /The answer was/.test(v.fb) && /step easier/.test(v.fb));
await shot(kids[1], "kid-easier");
// two more misses on the on-ramp: the Remote flags them
for (let j = 0; j < 2; j++) { await answer(1, "999999"); await answer(1, "999999"); }
// kid 2: right twice, then a stretch one right
await right(2); await right(2); await right(2); v = await kv(2); console.log("kid2:", JSON.stringify(v)); assert.ok(v.on === "Stretch" && v.right === "3" && /another stretch/.test(v.fb));
await R.bringToFront(); await sleep(1500);
const rt = await R.textContent("#notesPanel"); console.log("remote:", rt.replace(/\s+/g, " ").slice(0, 400));
assert.ok(/Ladder · /.test(rt) && /Missed 2 in a row on the on-ramp: Ben T\./.test(rt), "the Remote shows the ladder and who needs help");
const rungs = await R.$$eval(".lnrung", (r) => r.map((x) => x.querySelector(".lnrungh b").textContent + ": " + [...x.querySelectorAll(".lnladchip b")].map((b) => b.textContent).join(", ")));
console.log("rungs:", rungs.join(" | ")); assert.deepEqual(rungs, ["Stretch: Cal M., Ava R.", "On level: ", "On-ramp: Ben T."]);
await shot(R, "remote-ladder");
// the board shows nothing of theirs
await B.bringToFront(); await sleep(800); const bt = await B.textContent("body"); assert.ok(!names.some((n) => bt.includes(n)), "no names on the board"); await shot(B, "board");
// a late joiner gets a problem too
const late = await kidPage(3, ".lnlad .pq"); console.log("late joiner gets a problem");
// End the ladder: everyone back to the notes
await R.bringToFront(); await R.click("text=End the ladder"); await sleep(2500);
for (const k of kids) await k.waitForSelector(".lnfollow", { timeout: 10000 });
assert.equal((await get("rooms/" + code)).lad, null, "the room has no ladder");
console.log("ended: students back on the notes");
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

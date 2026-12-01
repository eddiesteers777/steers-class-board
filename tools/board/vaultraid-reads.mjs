// How many database reads a Vault Raid game costs a minute (Dec 1, 2026: the free daily limit of 50,000 reads ran out
// after a morning of games). A Remote and the projected board run a game for BOTS students (REST bots, like
// vaultraid-glitches-e2e.mjs). The Remote and board count their own reads with a counting copy of the SDK; students'
// reads are worked out from what the Remote wrote to them (each write to rooms/X is read once by every student, each
// write to rooms/X/s/<id> once by that student). Rules reads are not counted (one per student join).
// Build the counting SDK: python3 tools/board/count-reads-sdk.py <node_modules/firebase/> <out/>, then
// FIREBASE_SDK=<out/> BOTS=24 SECS=60 GAP_MIN=2500 GAP_RAND=3000 node tools/board/vaultraid-reads.mjs <shots dir>
// Emulators and the static server as in vaultraid-glitches-e2e.mjs.
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
// Emulator REST with the owner token (skips the rules): bot students write their entries like a Chromebook would.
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
async function getFs(path) { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; const j = await r.json(); return dec({ mapValue: { fields: j.fields } }); }
async function patchFs(path, data) {
  const mask = Object.keys(data).map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const r = await fetch(EMU + "/" + path + "?" + mask, { method: "PATCH", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, enc(v)])) }) });
  if (!r.ok) throw new Error("patch " + path + " " + r.status + " " + (await r.text()));
}
let get = getFs, patch = patchFs;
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
const N = +(process.env.BOTS || 18), names = Array.from({ length: N }, (_, i) => String.fromCharCode(65 + i) + "va " + String.fromCharCode(65 + ((i * 7) % 26)) + ".");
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
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "AL 7.5", clues: clues.slice(0, 8) }, { n: "AL 7.6", clues: clues.slice(8) }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues });
await t0.close();
// RT=1: the game runs in the Realtime Database emulator (port 9000); this teacher is a host, and the bots' rooms/
// reads and writes go there (owner token, so the rules are skipped as they are for Firestore here).
const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: process.env.RT ? "PUT" : "DELETE", headers: OWN, body: "true" }).catch(() => {});
const fsGet = get, fsPatch = patch;
get = async (path) => { if (!process.env.RT || !/^rooms\//.test(path)) return fsGet(path); const v = await (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json(); if (v == null) return null; if (v.j) return JSON.parse(v.j); return v; };
patch = async (path, data) => { if (!process.env.RT || !/^rooms\//.test(path)) return fsPatch(path, data); const r = await fetch(RTDB + "/" + path + ".json" + NS, { method: "PATCH", headers: OWN, body: JSON.stringify(data) }); if (!r.ok) throw new Error("patch " + path + " " + r.status); };
const solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t || ""); return m ? String(+m[1] + +m[2]) : "0"; };
const room = () => get("teacher/" + uid + "/games/room");

async function remote(tag) {
  const p = await ctx.newPage(); watch(p, tag);
  await p.goto(BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1");
  await p.waitForSelector("#livePanel", { timeout: 30000 });
  return p;
}
const B = await ctx.newPage(); watch(B, "board"); await B.goto(BASE + "/board.html?emu"); await sleep(3000);
const A1 = await remote("A");
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
if (process.env.RT) await sleep(4000);   // the Remote's background check of the live game database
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
    await sleep(+(process.env.GAP_MIN||8000) + Math.random() * +(process.env.GAP_RAND||7000));
    const s = await get("rooms/" + code + "/s/bot" + i); if (!s) continue;
    const q = s.q || (s.exit && s.exit.q); if (!q || answered[i] === q.n) continue;
    const right = Math.random() < 0.75, t = right ? solve(q.t) : "1";
    answered[i] = q.n; sent++;
    await patch("rooms/" + code + "/p/bot" + i, { a: { n: Date.now(), q: q.n, t }, img: tiny(i + "-" + q.n), iq: q.n, it: Date.now() });
  }
}

const bots = Array.from({ length: N }, (_, i) => bot(i));
const R = (pg) => pg.evaluate(() => JSON.parse(JSON.stringify(globalThis.__R || {})));
const diff = (a, b) => { const o = {}; ["listen", "get", "write"].forEach((k) => { o[k] = {}; Object.keys(b[k] || {}).forEach((p) => { const d = (b[k][p] || 0) - ((a[k] || {})[p] || 0); if (d) o[k][p] = d; }); }); return o; };
await sleep(5000);
const a0 = await R(A1), b0 = await R(B), s0 = sent;
const SECS = +(process.env.SECS || 120);
await sleep(SECS * 1000);
const a1 = await R(A1), b1 = await R(B), answers = sent - s0;
const dA = diff(a0, a1), dB = diff(b0, b1);
const sum = (m) => Object.values(m).reduce((x, y) => x + y, 0);
const roomWrites = (dA.write["rooms/X"] || 0), sWrites = (dA.write["rooms/X/s/*"] || 0);
const studentReads = roomWrites * N + sWrites;
const per = 60 / SECS;
console.log(JSON.stringify({ N, SECS, answers, remote: dA, board: dB }, null, 1));
const rows = [["Remote reads", sum(dA.listen) + sum(dA.get)], ["Board reads", sum(dB.listen) + sum(dB.get)], ["Students' reads (room doc x N + own s doc)", studentReads]];
rows.forEach(([k, v]) => console.log(k.padEnd(48), "per minute", Math.round(v * per)));
const tot = rows.reduce((x, r) => x + r[1], 0) * per;
console.log("TOTAL per minute", Math.round(tot), "| a 30-minute game", Math.round(tot * 30), "| answers per minute", Math.round(answers * per));
run = false; await sleep(3000); await browser.close();

// Student Live notes pages stop blinking (Dec 7, 2026, Eddie: "why my students pages glitch and blink when we are doing live notes").
// Cause: follow.js redrew the whole page whenever classmates joined (room "taken") or the teacher tapped Next (room "now"),
// on every screen: a check-in vote, an explore tool (reset to a fresh copy), Show Steps. Emulators only, no Remote:
// the room doc is written straight to the emulator (owner token), the way the Remote's liveNotes.js writes it.
//  1. follow view: a classmate joining keeps the same card; a Next redraws it but keeps the scroll spot
//  2. explore tool open: joins and Nexts keep the same tool (no fresh copy)
//  3. quick vote open: joins and Nexts keep the same card and the picked choice
// Run: node tools/notes/no-blink-e2e.mjs
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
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
async function patch(path, data) {
  const mask = Object.keys(data).map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const r = await fetch(EMU + "/" + path + "?" + mask, { method: "PATCH", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, enc(v)])) }) });
  if (!r.ok) throw new Error("patch " + path + " " + r.status + " " + (await r.text()));
}
async function list(path) { const r = await fetch(EMU + "/" + path, { headers: H }); const j = await r.json(); return (j.documents || []).map((d) => d.name.split("/").pop()); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const CODE = "482913", ROOM = "rooms/" + CODE, names = ["Ava R.", "Ben T.", "Cal M.", "Dee P."];
const longQ = Array.from({ length: 40 }, (_, i) => "Line " + (i + 1) + " of the notes.").join(" ");
const room = (x) => Object.assign({ owner: "teach1", kind: "notes", status: "play", title: "Functions", per: "1st", mode: "roster", names, taken: [], now: { k: "Notes", q: longQ, l: [] }, ci: null, stp: null, lad: null, at: Date.now() }, x);
await patch(ROOM, room({}));
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 500 } });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const logs = [], pg = await ctx.newPage();
pg.on("pageerror", (e) => logs.push("PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(m.text()); });
await pg.goto(BASE + "/follow.html?emu&code=" + CODE);
await pg.waitForSelector(".pname", { timeout: 30000 }); await pg.locator(".pname").first().click();
let uid = ""; for (let i = 0; i < 40 && !uid; i++) { await sleep(300); uid = (await list(ROOM + "/p"))[0] || ""; }
assert.ok(uid, "the student asked to join");
let taken = [0];
await patch(ROOM + "/s/" + uid, { nm: "Ava R.", ni: 0 }); await patch(ROOM, { taken, at: Date.now() });
await pg.waitForSelector(".lnfollow", { timeout: 20000 });
// count rebuilds of the page's card
await pg.evaluate(() => { window.__rebuilds = 0; new MutationObserver((ms) => { for (const m of ms) if (m.addedNodes.length) window.__rebuilds++; }).observe(document.getElementById("main"), { childList: true }); });
const mark = () => pg.evaluate(() => { const c = document.querySelector("#main > .pcard"); c.dataset.mark = "1"; window.__rebuilds = 0; });
const same = () => pg.evaluate(() => { const c = document.querySelector("#main > .pcard"); return !!c && c.dataset.mark === "1"; });
const rebuilds = () => pg.evaluate(() => window.__rebuilds);
const joinMore = async () => { for (const i of [1, 2, 3]) { if (taken.includes(i)) continue; taken = taken.concat(i); await patch(ROOM, { taken, at: Date.now() }); await sleep(400); } await sleep(600); };
let step = 1; const next = async () => { step++; await patch(ROOM, { now: { k: "Notes", q: longQ + " Step " + step, l: [] }, at: Date.now() }); await sleep(900); };

// 1. follow view
await mark(); await joinMore();
console.log("follow view, 3 classmates join: rebuilds", await rebuilds(), "same card", await same());
assert.ok(await same() && (await rebuilds()) === 0, "classmates joining don't redraw the student's page");
await pg.evaluate(() => window.scrollTo(0, 400)); await sleep(200);
const y0 = await pg.evaluate(() => window.scrollY);
await next();
const y1 = await pg.evaluate(() => window.scrollY), txt = await pg.textContent(".lnfollow");
console.log("follow view, teacher Next: scroll", y0, "->", y1, "| new words shown", /Step 2/.test(txt));
assert.ok(/Step 2/.test(txt), "the Next still shows the new words");
assert.ok(y0 > 0 && Math.abs(y1 - y0) <= 1, "a Next keeps the student's scroll spot");

// 2. explore tool
taken = [0];
await patch(ROOM, { taken, ci: { n: 1, q: "", work: false, tool: "graph", ts: "", ex: 1, wb: 0, tg: 0 }, at: Date.now() });
await pg.waitForSelector(".lntoolhost", { timeout: 15000 }); await sleep(1200);
await mark(); await pg.evaluate(() => { document.querySelector(".lntoolhost").dataset.mark = "t"; });
await joinMore(); await next(); await next();
const toolSame = await pg.evaluate(() => { const t = document.querySelector(".lntoolhost"); return !!t && t.dataset.mark === "t"; });
console.log("explore tool, 3 joins + 2 Nexts: rebuilds", await rebuilds(), "same tool", toolSame);
assert.ok(toolSame && (await rebuilds()) === 0, "joins and Nexts keep the student's tool as it is");

// 3. quick vote
taken = [0];
await patch(ROOM, { taken, ci: { n: 2, q: "Which is a function?", work: false, tool: "", ts: "", ex: 0, wb: 0, tg: 0, ch: ["{(1,2),(2,3)}", "{(1,2),(1,3)}", "x = 4", "A circle"] }, at: Date.now() });
await pg.waitForFunction(() => /Which is a function/.test(document.body.textContent), null, { timeout: 15000 }); await sleep(800);
await mark(); await joinMore(); await next(); await next();
console.log("quick vote, 3 joins + 2 Nexts: rebuilds", await rebuilds(), "same card", await same());
assert.ok(await same() && (await rebuilds()) === 0, "joins and Nexts keep the vote card");

console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();
console.log("PASS");

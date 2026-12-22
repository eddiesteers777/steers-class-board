// Live notes get a test's answer boxes and the zooming pad (Dec 22, 2026, one whiteboard everywhere). Against the Firebase
// emulators with the real rules, a real Remote and four follow.html students (one a phone): the boxes fit the answer (fraction,
// exponent, one box per number, inequality signs), half-filled boxes survive a reload, the answers are checked right, the room
// never holds the key, and the picture the teacher gets has the work on it.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/answer-boxes-e2e.mjs <shots dir>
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
const names = ["Ava R.", "Ben T.", "Cal M.", "Dee S."];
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
await t0.close();
const W = +(process.env.W || 1366);
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&screen=blank&period=1st");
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
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const pg = await c.newPage(); watch(pg, "kid" + i); kids[i] = pg;
  await pg.goto(BASE + "/follow.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 });
  await pg.locator(".pname").nth(i).click();
  await pg.waitForSelector(".lnfollow", { timeout: 20000 });
}));
const [ava, ben, cal, dee] = kids;
const sendQ = async (q, a) => {
  await R.click(".lntab:has-text('Send')"); await sleep(300); await R.click(".lnways .lnsegb:has-text('Type one')"); await R.fill("textarea.lnq", q); await R.fill(".lnkey", a);
  await R.click("#notesPanel button:has-text('Send to every Chromebook')");
};
const draw = async (pg) => { const bb = await (await pg.$("#padhost")).boundingBox(), x = bb.width > 700 ? 640 : 30; for (const y of [70, 130]) { await pg.mouse.move(bb.x + x, bb.y + y); await pg.mouse.down(); await pg.mouse.move(bb.x + x + 220, bb.y + y + 40, { steps: 10 }); await pg.mouse.up(); } };
const ink = (pg) => pg.evaluate(() => { const c = document.querySelector("canvas.padcv"); if (!c) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
const typed = (pg) => pg.inputValue(".pform.ans .ptext");
const notesDoc = () => get("teacher/" + uid + "/games/notes");
const idOf = (N, nm) => Object.keys(N.players).find((k) => N.players[k].nm.startsWith(nm));

const box = (k) => k.evaluate(() => ({ on: (document.querySelector(".patab.on") || {}).title, n: document.querySelectorAll(".pafield input").length, keys: document.querySelector(".lnkeys").offsetHeight > 0 }));
const on = (k, re) => k.waitForFunction((r) => new RegExp(r).test((document.querySelector(".pq") || {}).textContent || ""), re, { timeout: 20000 });
const res = async (nm, n) => { let r; for (let i = 0; i < 24; i++) { const N = await notesDoc(), c = N.ci && N.ci.n === n ? N.ci : N.past.find((x) => x.n === n); r = c && c.res[idOf(N, nm)]; if (r) break; await sleep(300); } return r; };
// 1. a fraction
await sendQ("What is 1/2 + 1/4?", "3/4"); await Promise.all(kids.map((k) => on(k, "1.*4"))); await sleep(400);
assert.deepEqual(await box(ava), { on: "Fraction", n: 2, keys: false }, "fraction boxes, no math keys"); assert.equal(await ava.locator(".padzoom").count(), 1, "the zooming pad");
const room = await get("rooms/" + code); assert.ok(room.ci.f === "frac" && !("a" in room.ci) && !JSON.stringify(room).includes("3/4"), "the room has the shape, never the key");
await draw(ava); await ava.fill("[aria-label^='Top number']", "3"); await sleep(700); await ava.screenshot({ path: OUT + "/1-fraction.png" });
await ava.reload(); await ava.waitForSelector("#padhost canvas.padcv", { timeout: 20000 }); await sleep(700);
assert.equal(await ava.inputValue("[aria-label^='Top number']"), "3", "a half-filled fraction comes back"); assert.ok(await ink(ava) > 0);
await ava.click("#goBtn"); await sleep(200); assert.match(await ava.textContent("#pnote"), /top and the bottom/, "a half-filled fraction isn't sent"); 
await ava.fill("[aria-label^='Bottom number']", "4"); await ava.click("#goBtn"); await ava.waitForSelector(".lnresult", { timeout: 20000 });
await ben.click(".patab[title='Number']"); await draw(ben); assert.equal((await box(ben)).keys, true, "the plain box has the math keys"); await ben.click(".pform.ans .ptext"); await ben.keyboard.type("6"); await ben.click(".lnkey[aria-label='Type /']"); await ben.keyboard.type("8"); assert.equal(await typed(ben), "6/8"); await ben.click("#goBtn"); await ben.waitForSelector(".lnresult", { timeout: 20000 });
await dee.screenshot({ path: OUT + "/1-fraction-phone.png" }); await draw(dee); await dee.fill("[aria-label^='Top number']", "1"); await dee.fill("[aria-label^='Bottom number']", "8"); await dee.click("#goBtn"); await dee.waitForSelector(".lnresult", { timeout: 20000 });
const rA = await res("Ava", 1), rB = await res("Ben", 1), rD = await res("Dee", 1); console.log("fraction:", JSON.stringify([rA, rB, rD].map((r) => [r.y, r.ok]))); assert.ok(rA.y === "3/4" && rA.ok === true && rB.ok === true && rD.y === "1/8" && rD.ok === false);
const pA = await get("rooms/" + code + "/p/" + idOf(await notesDoc(), "Ava")), sz = await ava.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] < 90) n++; return [i.width, i.height, n]; }, pA.img);
console.log("picture:", sz); assert.ok(sz[0] === 640 && sz[1] < 400 && sz[2] > 300, "the picture is what she saw, with her work on it");
// change my answer: the boxes are as she left them
await ava.click("button:has-text('Change my answer')"); await sleep(400); assert.equal(await ava.inputValue("[aria-label^='Bottom number']"), "4");
// 2. exponent, 3. one box per number, 4. inequality
await sendQ("Write 3 × 3 × 3 × 3 × 3 with an exponent.", "3^5"); await on(ava, "exponent"); await sleep(400); assert.equal((await box(ava)).on, "Exponent"); assert.equal(await ava.inputValue("[aria-label='Base']"), "", "empty boxes on a new problem");
await draw(ava); await ava.fill("[aria-label='Base']", "3"); await ava.fill("input[aria-label='Exponent']", "5"); await ava.screenshot({ path: OUT + "/2-exponent.png" }); await ava.click("#goBtn"); assert.equal((await res("Ava", 2)).ok, true);
await sendQ("Which two whole numbers is √45 between?", "6 and 7"); await on(ava, "between"); await sleep(400); const b3 = await box(ava); assert.ok(b3.on === "Boxes" && b3.n === 2);
await draw(ava); await ava.fill("[aria-label='Answer 1 of 2']", "6"); await ava.fill("[aria-label='Answer 2 of 2']", "7"); await ava.click("#goBtn"); assert.equal((await res("Ava", 3)).ok, true);
await sendQ("Solve x + 4 ≥ 9.", "x ≥ 5"); await on(cal, "9"); await sleep(400); const b4 = await box(cal); assert.equal(b4.keys, false, "one set of signs, not two");
await draw(cal); for (const s of ["x", "greater than or equal to"]) await cal.click(".pasym[aria-label='" + s + "']"); await cal.keyboard.type("5"); await cal.screenshot({ path: OUT + "/4-inequality.png" }); assert.equal(await typed(cal), "x≥5"); await cal.click("#goBtn"); assert.equal((await res("Cal", 4)).ok, true);
// 5. a half-filled fraction when the teacher moves on goes over as it was
await sendQ("What is 1/3 + 1/3?", "2/3"); await on(ben, "3"); await sleep(400); await ben.fill("[aria-label^='Top number']", "2"); await sleep(600); await sendQ("Solve x + 1 = 2.", "1"); await ben.waitForSelector(".lnkept", { timeout: 20000 }); const r5 = await res("Ben", 5); assert.ok(r5.uf === 1 && r5.uy === "2/", "handed in: " + JSON.stringify(r5));
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); assert.ok(!logs.some((l) => /PAGEERROR/.test(l)));
console.log("ALL PASS"); await browser.close();

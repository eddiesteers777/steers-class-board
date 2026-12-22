// Live notes keep unsent work (Dec 22, 2026, student screens audit). Against the Firebase emulators with the real rules, a
// real Remote and four follow.html students: a reload brings back the typed answer and the drawing; when the teacher closes
// or moves on, unsent work goes to the Remote marked not finished and never counted right or wrong; work already sent
// stands; a student with nothing sends nothing; a reload after the teacher moved on still hands it in.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/keep-work-e2e.mjs <shots dir>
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
const draw = async (pg) => { const bb = await (await pg.$("#padhost canvas.padcv")).boundingBox(), x = bb.width > 700 ? 640 : 30; for (const y of [70, 130]) { await pg.mouse.move(bb.x + x, bb.y + y); await pg.mouse.down(); await pg.mouse.move(bb.x + x + 220, bb.y + y + 40, { steps: 10 }); await pg.mouse.up(); } };
const ink = (pg) => pg.evaluate(() => { const c = document.querySelector("canvas.padcv"); if (!c) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
const typed = (pg) => pg.inputValue(".pform.ans .ptext");
const notesDoc = () => get("teacher/" + uid + "/games/notes");
const idOf = (N, nm) => Object.keys(N.players).find((k) => N.players[k].nm.startsWith(nm));

await sendQ("Solve 3x - 7 = 11", "x = 6");
await Promise.all(kids.map((k) => k.waitForSelector("#padhost canvas.padcv", { timeout: 20000 })));
await draw(ava); await ava.fill(".pform.ans .ptext", "x = 6"); await draw(cal); await cal.fill(".pform.ans .ptext", "x = 4"); await draw(dee); await dee.fill(".pform.ans .ptext", "3x = 18");
await sleep(700);
// 1. a reload
const before = await ink(ava); await ava.reload(); await ava.waitForSelector("#padhost canvas.padcv", { timeout: 20000 }); await sleep(800);
const after = await ink(ava); console.log("ink before", before, "after reload", after, "answer", await typed(ava));
assert.equal(await typed(ava), "x = 6", "the typed answer comes back after a reload");
assert.ok(before > 0 && Math.abs(after - before) < before * 0.1, "the drawing comes back after a reload");
await ava.screenshot({ path: OUT + "/kid-after-reload.png" });
// 2. Cal sends his; Ava and Dee don't; Ben has nothing; Dee's page is closed when the teacher moves on
await cal.click("#goBtn"); await cal.waitForSelector(".lnresult", { timeout: 20000 });
const deeUrl = dee.url(); await dee.goto("about:blank"); await sleep(500);
await sendQ("Solve 2(x + 3) = 14", "x = 4");
await ava.waitForSelector(".lnkept", { timeout: 20000 }); await ava.screenshot({ path: OUT + "/kid-moved-on.png" });
assert.match(await ava.textContent(".pq"), /14/, "she is on the new problem"); assert.equal(await typed(ava), "", "with an empty box"); assert.equal(await ink(ava), 0, "and an empty pad");
await dee.goto(deeUrl); await dee.waitForSelector(".lnkept", { timeout: 20000 });
await sleep(4500);
let N = await notesDoc(), c1 = N.past.find((c) => c.n === 1); const rA = c1.res[idOf(N, "Ava")], rB = c1.res[idOf(N, "Ben")], rC = c1.res[idOf(N, "Cal")], rD = c1.res[idOf(N, "Dee")];
console.log("check-in 1:", JSON.stringify({ rA, rB, rC, rD }));
assert.ok(rA.uf === 1 && rA.none === 1 && rA.ok === null && rA.uy === "x = 6", "Ava's unsent work is kept, not finished, not marked");
assert.ok(!rB, "Ben sent nothing, so nothing is there"); assert.ok(rC && !rC.uf && rC.ok === false && rC.y === "x = 4", "Cal's own Submit stands");
assert.ok(rD.uf === 1 && rD.uy === "3x = 18", "Dee's work is handed in when her page comes back");
for (const nm of ["Ava", "Dee"]) { const p = await get("rooms/" + code + "/p/" + idOf(N, nm)); assert.ok(p.iq === 1 && /^data:image/.test(p.img), nm + "'s drawing went too"); }
const sA = await get("rooms/" + code + "/s/" + idOf(N, "Ava")); assert.ok(!sA.got && !sA.fb, "she isn't told right or wrong about it");
// 3. the Remote shows it, and the teacher can count it
await R.click(".lntab:has-text('Class')"); await sleep(400);
await R.locator(".lnpast summary").click(); await R.locator(".lnpastq").last().click(); await sleep(400); await R.click(".lntab:has-text('Check-in')"); await sleep(600);
const pt = (await R.textContent("#notesPanel")).replace(/\s+/g, " "); assert.match(pt, /Not finished: x = 6/); assert.match(pt, /Didn't send/);
await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-not-finished.png" });
await R.locator(".lntile", { hasText: "Ava" }).click(); await sleep(300); await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-peek.png" }); await R.click(".gpok:has-text('Mark right')"); await sleep(4500);
N = await notesDoc(); c1 = N.past.find((c) => c.n === 1); const mA = c1.res[idOf(N, "Ava")]; assert.ok(mA.ok === true && mA.y === "x = 6" && !mA.uf && !mA.none, "Mark right counts it");
// 4. a long bank question (8.26-22, 414 letters) gets there whole
const long = (await import("../../data/stdbank/g8.js")).default.items.find((x) => x.id === "8.26-22").q;
await sendQ(long, "x"); await ava.waitForFunction(() => /Two identical/.test((document.querySelector(".pq") || {}).textContent || ""), null, { timeout: 20000 });
assert.equal((await get("rooms/" + code)).ci.q, long, "the whole question is sent"); await sleep(500); await ava.screenshot({ path: OUT + "/kid-long.png" }); await R.locator("#notesPanel").screenshot({ path: OUT + "/remote-long.png" });
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors"); assert.ok(!logs.some((l) => /PAGEERROR/.test(l)));
console.log("ALL PASS"); await browser.close();

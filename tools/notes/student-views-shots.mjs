// Every screen a student sees in Live notes / Send to students (follow.html), on a Chromebook (1366x768) and a phone
// (390x844), against the Firebase emulators. The Remote starts live notes and lets the students in; after that the
// room and each student's own doc are set straight in the emulator, so each screen can be shot the same way every time.
// Needs what tools/notes/whiteboard-e2e.mjs needs. Run: node tools/notes/student-views-shots.mjs <shots dir>
import fs from "node:fs";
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
async function list(path) { const r = await fetch(EMU + "/" + path, { headers: H }); const j = await r.json(); return (j.documents || []).map((d) => ({ id: d.name.split("/").pop(), ...dec({ mapValue: { fields: d.fields } }) })); }
const wipe = () => fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
await wipe();
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const routes = async (c) => {
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
};
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await routes(ctx);
const logs = [];
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch(EMU + "/access?documentId=teacher@example.com", { method: "POST", headers: H, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben T.", "Cal M.", "Dee S.", "Eli W.", "Fay K.", "Gus P.", "Hal B.", "Ivy L.", "Jo N.", "Kai D.", "Lia F.", "Max G.", "Nia H.", "Oz J.", "Pia Q.", "Rex V.", "Sam Y.", "Tia Z.", "Uma C.", "Vic E.", "Wes I."];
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
const R = await ctx.newPage(); watch(R, "remote");
await R.goto(BASE + "/remote.html?emu&screen=blank&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2500);
if (await R.locator("#rtab-class").isVisible().catch(() => false)) { await R.click("#rtab-class"); await sleep(300); }   // the Remote's Class tab (Dec 3)
await R.click("#notesOpen");
await R.click("text=Start live notes for 1st period");
await R.click(".lntab:has-text('Send')"); await sleep(300);   // Blank whiteboard sits on the panel's Send tab (Dec 2)
await R.waitForSelector(".lnwbbtn", { timeout: 20000 });
const code = (await get("teacher/" + uid + "/games/notes")).code; console.log("code", code);

const SIZES = { chromebook: { viewport: { width: 1366, height: 768 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } };
const kids = {};
let ki = 0;
for (const [k, opt] of Object.entries(SIZES)) {
  const c = await browser.newContext(opt); await routes(c);
  const pg = await c.newPage(); watch(pg, k); kids[k] = pg;
  await pg.goto(BASE + "/follow.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 });
  if (k === "chromebook") await pg.screenshot({ path: OUT + "/" + k + "-0-names.png" });
  else await pg.screenshot({ path: OUT + "/" + k + "-0-names.png" });
  await pg.locator(".pname").nth(ki++).click();
  await pg.waitForSelector(".lnfollow", { timeout: 20000 });
}
await R.close(); await sleep(500);   // from here on the room is set by hand
const studs = await list("rooms/" + code + "/s");
const sid = (nm) => studs.find((s) => s.nm === nm).id;
const room = "rooms/" + code;
const shot = async (name, wait, ms) => {
  for (const [k, pg] of Object.entries(kids)) {
    if (wait) await pg.waitForSelector(wait, { timeout: 20000 }).catch(() => logs.push(k + " no " + wait + " for " + name));
  }
  await sleep(ms || 3300);   // past the "new from your teacher" banner unless asked
  for (const [k, pg] of Object.entries(kids)) {
    await pg.screenshot({ path: OUT + "/" + k + "-" + name + ".png" });
  }
};
await shot("1-in");
await patch(room, { now: { k: "Example 2", q: "Solve 3x − 7 = 11", l: ["3x − 7 + 7 = 11 + 7", "3x = 18", "x = 6"], a: "x = 6" } });
await shot("2-notes", ".lncard");
await patch(room, { ci: { n: 1, q: "Solve 4x + 5 = 29", work: true, tool: "", ts: "", ex: 0, wb: 0, tg: 0 } });
await shot("3-checkin-arrives", "#padhost canvas", 700);
await shot("3-checkin", "#padhost canvas");
// each student shows work, types an answer (with the math keys when there are any) and submits
for (const [k, pg] of Object.entries(kids)) {
  const cv = await pg.$("#padhost canvas:last-of-type") || await pg.$("#padhost canvas"); const b0 = await cv.boundingBox();
  // on the Chromebook the problem card floats over the pad's top-left (Dec 5, #234): draw clear of it; the phone stacks the card above the pad
  const bb = k === "chromebook" ? { x: b0.x + 520, y: b0.y + 240 } : b0;
  await pg.mouse.move(bb.x + 90, bb.y + 60); await pg.mouse.down(); await pg.mouse.move(bb.x + 220, bb.y + 60, { steps: 8 }); await pg.mouse.move(bb.x + 220, bb.y + 140, { steps: 8 }); await pg.mouse.move(bb.x + 120, bb.y + 140, { steps: 8 }); await pg.mouse.up();
  await pg.fill(".pform.ans .ptext", "x = 6");
  if (await pg.locator(".lnkey").count()) { await pg.click(".pform.ans .ptext"); await pg.keyboard.press("End"); }
  await pg.screenshot({ path: OUT + "/" + k + "-3a-typed.png" });
  await pg.click("#goBtn");
}
await sleep(600);
for (const nm of names.slice(0, 2)) await patch(room + "/s/" + sid(nm), { got: { q: 1, y: "x = 6" } });
await shot("3b-sent", ".lncheck", 1200);
await patch(room + "/s/" + sid(names[0]), { fb: { q: 1, ok: true, y: "x = 6" } });
await patch(room + "/s/" + sid(names[1]), { fb: { q: 1, ok: true, y: "x = 6" } });
await patch(room, { ci: { n: 2, q: "Which point is on the line y = 2x + 1? (0, 1) or (1, 2)", work: false, tool: "graph", ts: "", ex: 0, wb: 0, tg: 0 } });
await shot("4-problem-tool", ".lntoolcard");
await patch(room, { ci: { n: 3, q: "", work: false, tool: "balance", ts: "", ex: 1, wb: 0, tg: 0 } });
await shot("5-tool-alone", ".lntoolcard .in > *:not(.lntoolwait)");
await patch(room, { ci: { n: 4, q: "", work: false, tool: "", ts: "", ex: 0, wb: 1, tg: 0 } });
await shot("6-whiteboard", "#padhost canvas");
await patch(room, { ci: { n: 5, q: "Solve 2(x + 3) = 14", work: false, tool: "", ts: "", ex: 0, wb: 0, tg: 0 } });
for (const nm of names.slice(0, 2)) await patch(room + "/s/" + sid(nm), { got: { q: 5, y: nm === names[0] ? "x = 4" : "x = 8" } });
await shot("7-sent", ".lncheck");
await patch(room + "/s/" + sid(names[0]), { fb: { q: 5, ok: true, y: "x = 4" } });
await patch(room + "/s/" + sid(names[1]), { fb: { q: 5, ok: false, y: "x = 8", a: "x = 4" } });
await patch(room, { ci: null });
await shot("8-result", null, 1500);
for (const pg of Object.values(kids)) { const b = pg.locator("text=Back to the notes"); if (await b.count()) await b.first().click(); }
await shot("9-today", null, 800);
for (const pg of Object.values(kids)) { const d = pg.locator(".lnti").first(); if (await d.count()) await d.locator("summary").click(); }
await shot("9b-today-open", null, 600);
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
await browser.close();

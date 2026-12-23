// Bellringer scores from Live notes (Dec 22, 2026), on the emulators: a real Remote and real student pages.
//  1. a bellringer answered right, wrong and not at all, a second try, and a Guided Notes problem: ending live notes deletes
//     the room and saves one Class Data set with the first marked answers only, in one set and one list write
//  2. opened again the same day: "Close 1st and start 2nd" adds the new problem (sent by Next, answered again after seeing it was
//     not right: the first answer counts) to the same set
//  3. a save the database refuses: closing still works, this device keeps the scores, and the next Remote page saves them
//  4. the switch off: nothing is saved. Remembered after a reload
//  5. a session left open since another day is closed by the Remote, and its scores land on that day
//  6. Student Progress, Class Data and the Gradebook with the saved sets: counted, listed and removable, never offered as a grade
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs. Run: node tools/notes/bell-scores-e2e.mjs <shots dir>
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
const T0 = Date.now(), step = (t) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s  ok  " + t);
const iso = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
const until = async (what, fn, ms = 20000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await fn(); if (v) return v; await sleep(300); } throw new Error("waited too long for: " + what); };
const RULES = fs.readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
const setRules = async (content) => { const r = await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board:securityRules", { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content }] } }) }); if (!r.ok) throw new Error("rules " + r.status + " " + (await r.text())); };
await setRules(RULES);

const rosters = { "1st": ["Ava", "Ben", "Cal"], "2nd": ["Dee", "Eli"] };
const other = { id: "x1", title: "Exit ticket", std: "8.11", skill: "", date: "2026-12-01", source: "DeltaMath", period: "1st", n: 2, items: 1 };
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ rosters, other }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachln", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: rosters, at: Date.now() });
  await F.setDoc(d("data/i_x1"), Object.assign({}, other, { items: ["8.11"], rows: [{ s: "Ava", v: [1] }, { s: "Ben", v: [0.5] }] }));
  await F.setDoc(d("data/index"), { imports: [other], at: 1 });
  return u;
}, { rosters, other });
await t0.close();
const T = "teacher/" + uid + "/", today = iso(Date.now()), idOf = (day, per) => "bell" + day.replace(/-/g, "") + "_" + per;
const setOf = (day, per) => get(T + "data/i_" + idOf(day, per)), cells = (s) => Object.fromEntries(s.rows.map((r) => [r.s, r.v]));

let R;
async function remote(per) {
  R = await ctx.newPage(); watch(R, "remote");
  await R.goto(BASE + "/remote.html?emu&week=week5&class=8th&day=mon&screen=blank&period=" + per);
  await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2500);
  if (await R.locator("#rtab-class").isVisible().catch(() => false)) await R.click("#rtab-class");   // the Remote's Class tab (Dec 3)
  if ((await R.getAttribute("#notesOpen", "aria-expanded")) !== "true" && !(await R.locator("#notesPanel").isVisible().catch(() => false))) await R.click("#notesOpen");
}
const tab = async (t) => { await R.click(".lntab:has-text('" + t + "')"); await sleep(300); };
async function start(per) {
  await R.click("text=Start live notes for " + per + " period"); await R.waitForSelector(".lntab", { timeout: 20000 });
  await tab("Class"); await R.locator("label.gpchk", { hasText: "Students must show work" }).locator("input").uncheck(); await sleep(300);
  return (await until("the session", async () => { const n = await get(T + "games/notes"); return n && n.status === "open" && n.per === per ? n : null; })).code;
}
async function kid(code, nm) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const pg = await c.newPage(); watch(pg, nm); await pg.goto(BASE + "/follow.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 }); await pg.locator(".pname", { hasText: nm }).first().click(); await pg.waitForSelector(".lnfollow", { timeout: 20000 });
  return pg;
}
const send = async (what) => { await tab("Send"); await R.locator(".lnday .lnbankrow", { hasText: what }).first().click(); await sleep(600); };
async function answer(pg, t) { await pg.waitForSelector("#goBtn", { timeout: 20000 }); await pg.locator("main input:visible").first().fill(t); await pg.click("#goBtn"); await pg.waitForSelector(".lnresult", { timeout: 20000 }); }
const closeCi = async () => { await R.getByRole("button", { name: "Close", exact: true }).click(); await sleep(900); };
async function end() { await tab("Class"); await R.click("text=End live notes"); await R.click("text=Tap again to end"); await R.waitForSelector("text=/Start live notes for/", { timeout: 20000 }); }
const toastSays = (re) => until("the line " + re, async () => { const t = await R.locator("#lnToast").textContent().catch(() => ""); return re.test(t) ? t : ""; });

// ---------- 1. a whole session ----------
await remote("1st"); let code = await start("1st");
const [ava, ben, cal] = [await kid(code, "Ava"), await kid(code, "Ben"), await kid(code, "Cal")];
await send("Bellringer 1"); await answer(ava, "x = 5"); await answer(ben, "x = 9"); await closeCi();
await R.click("text=/Try again: the 2 who/"); await sleep(800); await answer(ben, "x = 5"); await closeCi();
await send("Bellringer 3"); await answer(ava, "x = 2"); await answer(cal, "x = 5");
await send("Example 1"); await answer(ava, "999"); await sleep(800);
await tab("Class"); const sw = R.locator("label.gpchk", { hasText: "Save bellringer scores" });
assert.equal(await sw.locator("input").isChecked(), true, "on by default"); assert.match(await R.textContent("#notesPanel"), /It is not a grade\./);
await sw.scrollIntoViewIfNeeded(); await R.screenshot({ path: OUT + "/bell-switch.png" });
await end(); console.log("   ", await toastSays(/Bellringer scores saved: 2 problems, 3 students\./));
await R.screenshot({ path: OUT + "/bell-saved.png" });
const s1 = await setOf(today, "1st"), ix1 = await get(T + "data/index");
assert.deepEqual(s1.istd, ["7.9", "8.11"]); assert.equal(s1.kind, "bell"); assert.equal(s1.source, "Bellringer"); assert.equal(s1.date, today);
assert.deepEqual(cells(s1), { Ava: [1, 0], Ben: [0, null], Cal: [null, 1] }, "first marked answers; the second try and the example are not there");
assert.ok(!/999|x = 9|x = 2/.test(JSON.stringify(s1)), "no answers kept");
assert.deepEqual(ix1.imports.map((m) => m.id), ["x1", idOf(today, "1st")], "the list keeps what was there");
assert.equal(await get("rooms/" + code), null, "the room is gone"); assert.equal((await get(T + "games/notes")).status, "none");
assert.equal(await R.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("anchor-bell:")).length), 0, "nothing left waiting on the device");
step("1. one set, first answers only, room deleted");

// ---------- 2. the same day again, closed by switching periods ----------
code = await start("1st"); const ben2 = await kid(code, "Ben");
await R.locator("label.gpchk", { hasText: "Show students right or wrong as soon" }).locator("input").check(); await sleep(300);
await send("Bellringer 1"); await answer(ben2, "x = 5");
await patch(T + "board/state", { screen: "bell", prob: 3 });   // Next lands on Bellringer 4: it goes out by itself
await ben2.waitForFunction(() => /180 − 47/.test(document.body.textContent), null, { timeout: 20000 }); await answer(ben2, "60");
await ben2.waitForSelector("text=Not quite yet", { timeout: 20000 }); await ben2.click("text=Change my answer"); await answer(ben2, "65"); await ben2.waitForSelector("text=Right!", { timeout: 20000 });
await patch(T + "board/state", { period: "2nd", screen: "blank", prob: 0 });
await R.click("text=Close 1st and start 2nd", { timeout: 20000 });
await until("2nd period open", async () => { const n = await get(T + "games/notes"); return n.status === "open" && n.per === "2nd"; });
const s2 = await until("the second save", async () => { const s = await setOf(today, "1st"); return s.items.length === 3 ? s : null; });
assert.deepEqual(s2.istd, ["7.9", "8.11", "8.25"]); assert.deepEqual(cells(s2), { Ava: [1, 0, null], Ben: [0, null, 0], Cal: [null, 1, null] }, "merged; Ben's first answer to problem 1 stays, and on problem 4 the one he sent before he saw it was not right");
assert.equal((await get(T + "data/index")).imports.length, 2, "still one set for the day");
step("2. switching periods saves too, into the same set");

// ---------- 3. the save is refused ----------
code = (await get(T + "games/notes")).code; await tab("Class"); await R.locator("label.gpchk", { hasText: "Students must show work" }).locator("input").uncheck().catch(() => {}); await sleep(300);
const dee = await kid(code, "Dee"); await send("Bellringer 1"); await answer(dee, "x = 5"); await sleep(600);
const line = "allow read, write: if teacher() && request.auth.uid == uid;"; assert.equal(RULES.split(line).length, 2, "the rule this test closes is there");
await setRules(RULES.replace(line, "allow read, write: if teacher() && request.auth.uid == uid && !(string(doc).matches('.*data.*'));"));
const t3 = Date.now(); await end(); console.log("    closed in " + (Date.now() - t3) + " ms ·", await toastSays(/didn't save yet/));
assert.equal(await setOf(today, "2nd"), null); assert.equal(await get("rooms/" + code), null, "closed all the same");
const kept = await R.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("anchor-bell:")).map(([, v]) => JSON.parse(v))[0]);
assert.deepEqual(kept.map((s) => [s.id, s.rows]), [[idOf(today, "2nd"), [{ s: "Dee", v: [1] }]]], "kept on this device");
await setRules(RULES); await R.close(); await remote("2nd");
const s3 = await until("the retry", () => setOf(today, "2nd")); assert.deepEqual(s3.rows, [{ s: "Dee", v: [1] }]);
await until("the list", async () => (await get(T + "data/index")).imports.length === 3);
await until("nothing waiting", () => R.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("anchor-bell:"))));
step("3. a refused save never blocks closing, and the next Remote page saves it");

// ---------- 4. the switch off ----------
code = await start("2nd"); await R.locator("label.gpchk", { hasText: "Save bellringer scores" }).locator("input").uncheck(); await sleep(400);
const eli = await kid(code, "Eli"); await send("Bellringer 1"); await answer(eli, "x = 5"); await sleep(600); await end(); await sleep(2500);
assert.deepEqual((await setOf(today, "2nd")).rows, [{ s: "Dee", v: [1] }], "nothing added with the switch off");
await R.close(); await remote("2nd"); code = await start("2nd");
assert.equal(await R.locator("label.gpchk", { hasText: "Save bellringer scores" }).locator("input").isChecked(), false, "remembered on this device");
await R.locator("label.gpchk", { hasText: "Save bellringer scores" }).locator("input").check(); await sleep(400); await end(); await sleep(1500);
assert.equal((await setOf(today, "2nd")).rows.length, 1, "nothing sent, nothing saved");
step("4. switch off saves nothing, and is remembered");

// ---------- 5. left open since another day ----------
await R.close(); const old = Date.now() - 50 * 3600e3, day5 = iso(old);
await patch(T + "games/notes", { v: 1, status: "open", code: "482913", per: "1st", mode: "roster", names: rosters["1st"], host: "someone", hb: old + 6e5, at: old, title: "Left open", players: { g1: { nm: "Cal", ni: 2, sa: 1, sk: 0, sn: 1 } },
  past: [{ n: 1, q: "Solve: 3x + 7 = 22", a: "x = 5", al: [], open: false, t0: old + 6e4, t1: old + 9e4, bl: { k: "Solve: 3x + 7 = 22", n: 1, std: "7.9" }, res: { g1: { y: "x = 5", ok: true, set: 0, help: 0, at: old + 8e4 } } }], ci: null });
await patch("rooms/482913", { owner: uid, kind: "notes", status: "play", per: "1st", at: old });
await remote("1st"); const s5 = await until("the old session's set", () => setOf(day5, "1st"));
assert.deepEqual([s5.date, s5.istd, s5.rows], [day5, ["7.9"], [{ s: "Cal", v: [1] }]]); await until("it closed", async () => (await get(T + "games/notes")).status === "none");
step("5. a session left open is saved on its own day");
await R.close();

// ---------- 6. the pages that read it ----------
const page = async (url, sel) => { const p = await ctx.newPage(); watch(p, url.split("?")[0]); await p.goto(BASE + "/" + url); await p.waitForSelector(sel, { state: "attached", timeout: 30000 }); await sleep(3500); return p; };
const press = (p, sel, txt) => p.locator(sel, txt ? { hasText: txt } : {}).first().evaluate((b) => b.click());   // the Students menu shows its own period picker over these buttons
{ const p = await page("progress.html?emu", "#periodTabs button"); await press(p, "#periodTabs button", "1st"); await press(p, "#views button[data-v=students]"); await sleep(800);
  await p.locator(".pgRow", { hasText: "Ben" }).click(); await p.waitForSelector("#kid[open]"); await sleep(500);
  const t = (await p.textContent("#kid")).replace(/\s+/g, " "); assert.match(t, /7\.9/); assert.match(t, /8\.25/); assert.match(t, /1 scored set\b/, "the bellringers are not points on the growth line");
  const row = (await p.locator(".pgKStdRow", { hasText: "7.9" }).textContent()).trim(); console.log("    Ben:", row.slice(0, 90)); assert.ok(row.length > 60, "a standard from an earlier grade shows its words");
  await p.locator(".pgKStdRow").first().scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + "/progress-kid.png" }); await p.close(); }
{ const p = await page("grades.html?emu", "#views button"); await press(p, "#views button[data-v=add]"); await sleep(800);
  const t = await p.textContent("#out"); assert.match(t, /Exit ticket/, "the ordinary set is offered"); assert.ok(!/Bellringer/.test(t), "the bellringers are not"); await p.screenshot({ path: OUT + "/grades-add.png" }); await p.close(); }
{ const p = await page("data.html?emu", "#periodTabs button"); await press(p, "#periodTabs button", "1st"); await sleep(1500);
  const imp = p.locator("#imports .imp", { hasText: "Bellringer" }); assert.equal(await imp.count(), 2, "today's and the old session's"); console.log("    Class Data:", (await imp.first().locator("span").first().textContent()));
  await imp.first().scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + "/class-data.png" });
  const gone = imp.filter({ hasText: today }); await gone.locator("button", { hasText: "Remove" }).click(); await gone.locator("button", { hasText: "Tap again" }).click();
  await until("removed", async () => !(await get(T + "data/index")).imports.some((m) => m.id === idOf(today, "1st"))); assert.equal((await setOf(today, "1st")).removed, true); await p.close(); }
step("6. counted on Student Progress, not offered as a grade, removable on Class Data");
const real = logs.filter((l) => !/Failed to load resource|ERR_|firebaseio|WebSocket|permission/i.test(l));
console.log(real.length ? "LOGS:\n" + real.join("\n") : "no page errors"); assert.equal(real.filter((l) => /PAGEERROR/.test(l)).length, 0);
await browser.close(); console.log("bell scores e2e: all checks passed");

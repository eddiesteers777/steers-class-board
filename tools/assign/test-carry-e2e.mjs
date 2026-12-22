// Dec 16 (Eddie, day 2 of the nine weeks exam: "it shows me that students finish problems but when they start back the
// exam it says that haven't completed any of it"). End to end on the Firebase emulators, made-up students in 1st period.
// Ava answers questions 1 and 2 of a 3-question test on Chromebook A, then picks her name on Chromebook B.
//   1. Before the teacher's Assignments page is open, B shows a blank test (how it was before this change).
//   2. With the Assignments page open, B shows her two answers filled in and "1 blank" on Turn in.
//   3. Moving through the carried answers on B saves nothing again (B's entry holds only what she did there).
//   4. She answers question 3 on B and turns in; the teacher's joined row has all 3 answers.
//   5. Back on A, the test says it was turned in on another Chromebook.
//   6. Ben (one Chromebook) gets nothing copied.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder), PLAYWRIGHT (path to the playwright package). TAG prefixes the pictures.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/test-carry-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/test-carry-e2e", TAG = process.env.TAG || "";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx(vp) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 }, deviceScaleFactor: 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
async function page(c, tag) {
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p); return p;
}
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const list = async (path) => ((await fetch(EMU + "/" + path + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: unv({ mapValue: { fields: d.fields } }) }));
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 400)); } return null; };
const shot = (p, n) => p.screenshot({ path: OUT + "/" + (TAG ? TAG + "-" : "") + n + ".png" });
const boxVal = (p) => p.$eval(".dform input", (i) => i.value).catch(() => "");

// ---- teacher: a roster and a 3-question test in 1st period (no show-work rule, typed answers) ----
const tc = await newCtx({ width: 1366, height: 900 }), t = await page(tc, "teacher");
const email = "tcarry" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const R = String(1000 + Math.floor(Math.random() * 9000)), K = "65" + R, names = { "1st": ["Ava R.", "Ben S.", "Cal T."] }, now = Date.now();
const mk = (std, id, n) => [{ id: id + "-0", std, q: "Solve: x + " + n + " = " + (n + 7), a: "7", lvl: 1, st: ["x = 7"] }];
const skills = [{ k: "s1", std: "8.11", name: "Q1", pool: mk("8.11", "tq1", 3), w: 1 }, { k: "s2", std: "8.11", name: "Q2", pool: mk("8.11", "tq2", 5), w: 1 }, { k: "s3", std: "8.11", name: "Q3", pool: mk("8.11", "tq3", 9), w: 1 }];
const opts = Object.assign({}, C.DEFAULTS, { release: "none", shuffle: false, pass: "", work: false, fs: false });
const def = { id: "tc" + R, code: K, cls: "8th", periods: ["1st"], skills, due: now - 3600e3, status: "open", opened: now - 86400e3, at: now, opts, title: "Nine Weeks Exam (test)", type: "test" };
const pub = C.publicDoc(def, names, "OWNER");
await t.evaluate(async ({ email, def, pub, code }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "tc" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid;
    await F.setDoc(F.doc(db, "teacher/" + u + "/rosters/all"), { periods: { "1st": ["Ava R.", "Ben S.", "Cal T."], "2nd": [], "4th": [], "5th": [], "6th": [] }, at: Date.now() });
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/a_" + def.id), def);
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/index"), { list: [{ id: def.id, title: def.title, type: def.type, cls: def.cls, periods: def.periods, code: def.code, status: def.status, at: def.at, due: def.due, n: def.skills.length }], at: Date.now() });
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, pub, { owner: u }));
}, { email, def, pub, code: K });
say("teacher wrote the test " + K);

async function join(c, name, tag) {
    const p = await page(c, tag); await goDo(p, BASE, K);
    await p.waitForSelector(".pname", { timeout: 30000 }); await p.click(".pname:has-text('" + name + "')");
    await p.waitForSelector(".dform input", { timeout: 20000 }); await p.waitForTimeout(1500); return p;
}
async function answer(p, j, y) { await pickQ(p, j); await p.waitForTimeout(400); await p.fill(".dform input", y); await p.click(".dform button[type=submit]"); await p.waitForTimeout(1200); }

// ---- Chromebook A (yesterday): answers questions 1 and 2, then the Chromebook is put away ----
const cA = await newCtx(); const a = await join(cA, "Ava R.", "ava-A");
await answer(a, 0, "7"); await answer(a, 1, "6");
const entsA = await until(async () => { const e = await list("asg/" + K + "/p"); const x = e.find((y) => y.v.ni === 0); return x && Object.keys(x.v.ans || {}).length === 2 ? x : null; });
check(!!entsA, "setup: Chromebook A saved 2 answers"); const aId = entsA && entsA.id;
await a.close();

// ---- Chromebook B before the teacher's page is open: blank (how it was this morning) ----
const cB = await newCtx(); const b = await join(cB, "Ava R.", "ava-B");
await pickQ(b, 0); await b.waitForTimeout(500);
const before = await boxVal(b), beforeBlank = await txt(b, ".dfturn small");
await shot(b, "1-B-before");
check(before === "" && /3 blank/.test(beforeBlank), "1. before: B shows a blank test", JSON.stringify({ before, beforeBlank }));
const bId = await until(async () => { const e = await list("asg/" + K + "/p"); const x = e.find((y) => y.v.ni === 0 && y.id !== aId); return x && x.id; });

// ---- the teacher opens Assignments; B is still open on question 1 ----
await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 });
const fB = await until(async () => { const f = await list("asg/" + K + "/f"); const x = f.find((y) => y.id === bId); return x && x.v.cy ? x.v : null; }, 30000);
check(!!fB && fB.cy.key === "1st|#0" && fB.cy.ans && fB.cy.ans["0"] && fB.cy.ans["0"].y === "7", "2a. the Assignments page copied A's answers to B", fB ? JSON.stringify(fB.cy.ans) : "none");
await b.waitForTimeout(2500);
const live = await boxVal(b), liveBlank = await txt(b, ".dfturn small");
await shot(b, "2-B-after-live");
check(live === "7" && /1 blank/.test(liveBlank), "2b. B (left open) fills in her answer and shows 1 blank", JSON.stringify({ live, liveBlank }));
const fA0 = (await list("asg/" + K + "/f")).find((y) => y.id === aId);
check(!fA0 || !fA0.v.cy, "2c. A (put away) gets no copy while she works on B", fA0 ? JSON.stringify(Object.keys(fA0.v)) : "");

// ---- B reopened (a reload) ----
const b2 = await page(cB, "ava-B2"); await b2.goto(BASE + "/do.html?emu&c=" + K); await b2.waitForTimeout(1500);
if (await b2.$("input.pcode")) { await b2.fill("input.pcode", K); await b2.press("input.pcode", "Enter"); }
await b2.waitForSelector(".dform input", { timeout: 20000 }); await b2.waitForTimeout(2500);
await pickQ(b2, 1); await b2.waitForTimeout(500);
const q2 = await boxVal(b2); await shot(b2, "3-B-reopened-q2");
check(q2 === "6", "2d. reopened on B, question 2 shows her answer from A", q2);
await pickQ(b2, 0); await b2.waitForTimeout(800);
const eB1 = (await list("asg/" + K + "/p")).find((e) => e.id === bId);
check(eB1 && Object.keys(eB1.v.ans || {}).length === 0, "3. moving through carried answers saves nothing again on B", JSON.stringify(eB1 && eB1.v.ans));

// ---- she answers question 3 on B and turns in ----
await answer(b2, 2, "7"); await b2.waitForTimeout(800);
const blankNow = await txt(b2, ".dfturn small"); check(!/blank/.test(blankNow), "4a. no blanks left on B", blankNow);
await b2.click(".dfturn"); await b2.waitForSelector(".ddone, .dall", { timeout: 20000 }); await b2.waitForTimeout(800);
const doneTxt = await txt(b2, "main"); await shot(b2, "4-B-turned-in");
check(/3 of 3 questions answered/.test(doneTxt), "4b. B: turned in, 3 of 3 answered", doneTxt.slice(0, 120));
const ents = await list("asg/" + K + "/p"), eA = ents.find((e) => e.id === aId), eB = ents.find((e) => e.id === bId);
const rows = C.joinEntries(ents.map((e) => ({ id: e.id, data: e.v })), names, { test: true }), ava = rows.find((r) => r.key === "1st|#0");
check(ava && Object.keys(ava.ans).length === 3 && ava.done, "4c. the teacher's joined row: 3 answers, turned in", JSON.stringify(ava && ava.ans));
check(eB && Object.keys(eB.v.ans || {}).join() === "2" && Object.keys(eA.v.ans || {}).length === 2, "4d. each Chromebook keeps only its own answers", JSON.stringify({ A: Object.keys(eA.v.ans || {}), B: Object.keys(eB.v.ans || {}) }));

// ---- back on A ----
await until(async () => { const f = await list("asg/" + K + "/f"); const x = f.find((y) => y.id === aId); return x && x.v.cy && x.v.cy.done; }, 30000);
const a2 = await page(cA, "ava-A2"); await a2.goto(BASE + "/do.html?emu&c=" + K); await a2.waitForTimeout(1500);
if (await a2.$("input.pcode")) { await a2.fill("input.pcode", K); await a2.press("input.pcode", "Enter"); }
await a2.waitForSelector(".ddone, .dall, .dform", { timeout: 20000 }); await a2.waitForTimeout(2500);
const aTxt = await txt(a2, "main"); await shot(a2, "5-A-after");
check(/Turned in on another Chromebook/.test(aTxt) && !(await a2.$(".dform input")), "5. back on A: turned in on another Chromebook", aTxt.slice(0, 120));

// ---- Ben, one Chromebook ----
const cC = await newCtx(); const ben = await join(cC, "Ben S.", "ben"); await answer(ben, 0, "7"); await ben.waitForTimeout(5000);
const benId = ((await list("asg/" + K + "/p")).find((e) => e.v.ni === 1) || {}).id, fBen = (await list("asg/" + K + "/f")).find((y) => y.id === benId);
check(!fBen || !fBen.v.cy, "6. Ben (one Chromebook) gets nothing copied", JSON.stringify(fBen ? Object.keys(fBen.v) : []));
check(!logs.length, "no page errors", logs.slice(0, 5).join(" | "));
await browser.close();
console.log(fails.length ? "test carry e2e FAILED (" + fails.length + ")" : "test carry e2e passed");
process.exit(fails.length ? 1 : 0);

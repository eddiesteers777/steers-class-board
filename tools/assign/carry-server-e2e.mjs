// Dec 17 (Eddie, 1st period: corrections worked on inside Schoology, then opened full screen in its own tab, showed no
// progress): the same two-Chromebook walk as carry-e2e.mjs, but the teacher's Assignments page is NEVER opened. The
// copy of her other Chromebook's work is made by the hub server (functions-hub/carryAhead.js, op carry), the real server
// code answering the page's calls in this process against the emulator, exactly as deployed.
//   1. Chromebook B (the full tab) picks her name: the server copies A's try, saved answer and board work; B shows her try
//      (1 try left), doesn't ask "What went wrong?" again, and her board work is on the question.
//   2. She gets a problem right on B: opening A again, the server copies it back and it counts there.
//   3. Nothing counts twice; Ben (one Chromebook) gets nothing copied.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder, ending in /), PLAYWRIGHT (path to the playwright package), functions-hub/node_modules (cd functions-hub && npm ci).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/carry-server-e2e.mjs <dir>"
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import { goDo, okAsk } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/carry-server-e2e";
const [VW, VH] = (process.env.VP || "1366x768").split("x").map(Number), TAG = process.env.TAG || "";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
// the server, as deployed: its shared code copied in, its own database code, admin access to the emulator
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
execFileSync(process.execPath, [path.join(ROOT, "tools/hub/share-scoring.mjs")], { stdio: "ignore" });
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const fnReq = createRequire(path.join(ROOT, "functions-hub/package.json"));
const { initializeApp } = fnReq("firebase-admin/app"), { getFirestore } = fnReq("firebase-admin/firestore");
const admin = getFirestore(initializeApp({ projectId: "steers-class-board" }, "carry-server-e2e"));
const { makeHub } = await import("../../functions-hub/hub.js"), { makeStore } = await import("../../functions-hub/store.js");
const hub = makeHub(makeStore(admin), { approved: async () => false });
const HUB = "https://us-central1-steers-class-board.cloudfunctions.net/hub", calls = [];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
async function serveHub(route) {
    const rq = route.request(); if (rq.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS, body: "" });
    const tok = String(rq.headers()["authorization"] || "").replace(/^Bearer\s+/i, ""), part = tok.split(".")[1] || "";
    let auth = null; try { const p = JSON.parse(Buffer.from(part, "base64url").toString("utf8")); auth = { uid: p.user_id || p.sub, token: p }; } catch (e) { /* no sign-in */ }
    const data = (JSON.parse(rq.postData() || "{}").data) || {};
    let body; try { const result = await hub(data, auth); body = { result }; calls.push(data.op + " " + (auth && auth.uid || "").slice(0, 6) + " → " + result.st + (result.sent != null ? " sent " + result.sent : "")); }
    catch (e) { body = { error: { status: String(e.code || "INTERNAL").toUpperCase(), message: e.message } }; calls.push(data.op + " → error " + e.message); }
    say("   server: " + calls[calls.length - 1]);
    return route.fulfill({ status: 200, headers: Object.assign({ "Content-Type": "application/json" }, CORS), body: JSON.stringify(body) });
}
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx(vp) {
    const c = await browser.newContext({ viewport: vp || { width: VW, height: VH }, deviceScaleFactor: 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    await c.route(/cloudfunctions\.net\/hub/, serveHub);
    return c;
}
async function page(c, tag) {
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("request", (r) => { if (process.env.E2E_DEBUG && /cloudfunctions/.test(r.url())) say(tag + " request " + r.url()); });
    p.on("dialog", (d) => d.accept()); okAsk(p); return p;
}
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const list = async (path) => ((await fetch(EMU + "/" + path + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: unv({ mapValue: { fields: d.fields } }) }));
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 400)); } return null; };
async function pen(s, pts) { await s.mouse.move(pts[0][0], pts[0][1]); await s.mouse.down(); for (const [x, y] of pts.slice(1)) await s.mouse.move(x, y, { steps: 3 }); await s.mouse.up(); }
async function writeWork(s) {
    const b = await (await s.$(".dpad")).boundingBox(), x = b.x + b.width * 0.35, y = b.y + Math.min(b.height * 0.35, 220);
    await pen(s, [[x, y], [x + 30, y + 40], [x + 60, y]]); await pen(s, [[x + 80, y], [x + 80, y + 45]]); await pen(s, [[x + 100, y + 20], [x + 140, y + 20]]);
    await pen(s, [[x, y + 90], [x + 140, y + 90]]); await s.waitForTimeout(300);
}
const inkNow = async (s) => s.evaluate(() => { const c = document.querySelector("#main canvas.padcv"); if (!c) return -1; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) n++; return n; });
const inked = async (s) => { let n = 0; for (let j = 0; j < 14 && n <= 0; j++) { n = await inkNow(s); if (n <= 0) await s.waitForTimeout(500); } return n; };
const shot = (p, n) => p.screenshot({ path: OUT + "/" + (TAG ? TAG + "-" : "") + n + ".png" });

// ---- teacher: signs in, a roster, and corrections of an Anchor Board test (Ava missed questions 1 and 2) ----
const tc = await newCtx({ width: 1366, height: 900 }), t = await page(tc, "teacher");
const email = "carry" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const R = String(1000 + Math.floor(Math.random() * 9000)), K = "64" + R, names = { "5th": ["Ava R.", "Ben S.", "Cal T."] }, now = Date.now();
const pool = [3, 5, 8, 11, 6, 9].map((n, i) => ({ id: "cy-" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7), a: "7", lvl: 1, st: ["Subtract " + n + " from both sides.", "x = 7"] }));
const pool2 = [2, 4, 6, 8, 10].map((n, i) => ({ id: "cz-" + i, std: "7.11", q: "Solve: " + n + "x = " + n * 3, a: "3", lvl: 1, st: ["Divide both sides by " + n + ".", "x = 3"] }));
const skills = [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1 }, { k: "s2", std: "7.11", name: "Multiply and divide", pool: pool2, w: 1 }];
const opts = Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW);
const fix = { id: "cy" + R, code: K, cls: "Math 7", periods: ["5th"], skills, due: 0, status: "open", opened: now, at: now, opts, title: "Unit 4 test corrections", type: "fix",
    fix: { who: { "5th|#0": { q: [0, 1], i: [0, 0], g: 0.5, of: 20, l: [5, 5], n: [1, 2], y: ["5", "6"] }, "5th|#1": { q: [1], i: [1], g: 0.75, of: 20, l: [5], n: [2], y: ["4"] } }, test: "nope" } };
const pub = C.publicDoc(fix, names, "OWNER"); pub.fix = JSON.parse(JSON.stringify(fix.fix));
const uid = await t.evaluate(async ({ email, fix, pub, code }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "cy" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid;
    await F.setDoc(F.doc(db, "teacher/" + u + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/a_" + fix.id), fix);
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/index"), { list: [{ id: fix.id, title: fix.title, type: fix.type, cls: fix.cls, periods: fix.periods, code: fix.code, status: fix.status, at: fix.at, due: 0, n: fix.skills.length }], at: Date.now() });
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, pub, { owner: u }));
    return u;
}, { email, fix, pub, code: K });
say("teacher wrote the corrections (" + K + ") at " + VW + "x" + VH);

async function join(c, name, tag) { const p = await page(c, tag); await goDo(p, BASE, K); await p.waitForSelector(".pname", { timeout: 30000 }); await p.click(".pname:has-text('" + name + "')"); await p.waitForTimeout(2500); return p; }

// ---- Chromebook A: "What went wrong?", one wrong try, then board work she doesn't check ----
const cA = await newCtx(); const a = await join(cA, "Ava R.", "ava-A");
await a.click(".dskill >> nth=0"); await a.waitForSelector(".dwhy", { timeout: 15000 });
await a.click(".dwhyo >> nth=1"); await a.fill(".dwhyt input", "check my subtraction twice");
await a.click(".dwhyf button[type=submit]"); await a.waitForSelector(".dpad", { timeout: 15000 });
await writeWork(a); await a.fill(".dform input", "5"); await a.click(".dform button[type=submit]"); await a.waitForTimeout(1500);
const aNote = await txt(a, ".dfnote"); say("A after a wrong try: " + aNote);
await writeWork(a); const inkA = await inked(a); await a.waitForTimeout(6000);   // the board work goes up 4 s after she stops
await shot(a, "1-chromebook-A-started");
await a.close();
const ents0 = await list("asg/" + K + "/p"); const aId = (ents0.find((e) => e.v.ni === 0) || {}).id;
check(!!aId && (ents0.find((e) => e.id === aId).v.lg || []).length >= 1, "setup: Chromebook A saved her try", JSON.stringify(ents0.map((e) => [e.v.ni, (e.v.lg || []).length])));

// ---- Chromebook B (the full tab): picks her name; the teacher's Assignments page stays closed ----
const cB = await newCtx(); const b2 = await join(cB, "Ava R.", "ava-B");
const bId = await until(async () => { const e = await list("asg/" + K + "/p"); const x = e.find((y) => y.v.ni === 0 && y.id !== aId); return x && x.id; });
const fB = await until(async () => { const f = await list("asg/" + K + "/f"); const x = f.find((y) => y.id === bId); return x && x.v.cy && (x.v.cy.w || []).length ? x.v : null; }, 30000);
check(!!fB && (fB.cy.lg || []).length >= 1 && fB.cy.key === "5th|#0", "1a. with the Assignments page closed, the server copied A's tries and work to B", fB ? JSON.stringify({ lg: fB.cy.lg.length, w: fB.cy.w.length, key: fB.cy.key }) : "none");
check(calls.some((c) => /^carry .* sent 1$/.test(c)), "1b. B's page asked the server (op carry) by itself", calls.join(" | "));
await b2.waitForSelector(".dskill", { timeout: 20000 }); await b2.waitForTimeout(1500);
const listAfter = await txt(b2, ".dskills");
await shot(b2, "2-chromebook-B-after-list");
await b2.click(".dskill >> nth=0"); await b2.waitForTimeout(2500);
const whyAfter = !!(await b2.$(".dwhy")), onPad = !!(await b2.$(".dpad")), inkB = onPad ? await inked(b2) : 0, bNote = await txt(b2, ".dfnote");
await shot(b2, "3-chromebook-B-after-question");
say("B list after: " + listAfter.slice(0, 160));
check(!whyAfter && onPad, "1c. B doesn't ask What went wrong? again and opens the problem", (await txt(b2, "main")).slice(0, 160));
check(/1 try left/.test(bNote), "1d. B shows her try from A (1 try left)", bNote);
check(inkA > 0 && inkB >= inkA * 0.8, "1e. her board work from A is on the problem", inkA + " → " + inkB);

// ---- she gets it right on B ----
await b2.fill(".dform input", "7"); await b2.click(".dform button[type=submit]"); await b2.waitForTimeout(2000);
const fbB = await txt(b2, ".dfb"); check(/Right/.test(fbB), "2a. B: right", fbB);
// Chromebook A, back again: opening it asks the server, which copies B's try (the teacher's page still closed)
{ const a2 = await page(cA, "ava-A2"); await a2.goto(BASE + "/do.html?emu&c=" + K); await a2.waitForTimeout(1500);
    if (await a2.$("input.pcode")) { await a2.fill("input.pcode", K); await a2.press("input.pcode", "Enter"); }
    await a2.waitForSelector(".dskill, .dpad, .dwhy", { timeout: 20000 }); await a2.waitForTimeout(2500);
    if (!(await a2.$(".dskill"))) { await a2.click(".dback").catch(() => {}); await a2.waitForSelector(".dskill", { timeout: 10000 }).catch(() => {}); await a2.waitForTimeout(800); }
    const fA = await until(async () => { const f = await list("asg/" + K + "/f"); const x = f.find((y) => y.id === aId); return x && x.v.cy && (x.v.cy.lg || []).some((e) => e.o === 1) ? x : null; }, 30000);
    check(!!fA, "2b. A gets B's right answer copied by the server", fA ? JSON.stringify(fA.v.cy.lg.map((e) => e.o)) : "none");
    await a2.waitForTimeout(2000);
    const lt = await txt(a2, ".dskills");
    await shot(a2, "4-chromebook-A-after-B-right");
    check(/Question 1.*1 of 4 right/.test(lt), "2c. back on A, Question 1 counts the problem she got right on B", lt.slice(0, 200)); await a2.close(); }
await cA.close();
// ---- nothing counts twice ----
const ents = await list("asg/" + K + "/p"), ea = ents.find((e) => e.id === aId), eb = ents.find((e) => e.id === bId);
check(ea && eb && (ea.v.lg || []).every((x) => x.o !== 1) && (eb.v.lg || []).length === (eb.v.lg || []).filter((x) => x.o === 1 || x.o === 0).length && (eb.v.lg || []).filter((x) => x.o === 0).length === 0,
    "3a. each Chromebook's entry keeps only its own tries (A: the wrong one, B: the right one)", JSON.stringify({ A: (ea.v.lg || []).map((x) => x.o), B: (eb.v.lg || []).map((x) => x.o) }));
// ---- Ben, one Chromebook ----
const cC = await newCtx(); const ben = await join(cC, "Ben S.", "ben"); await ben.waitForTimeout(6000);
const benId = ((await list("asg/" + K + "/p")).find((e) => e.v.ni === 1) || {}).id, fBen = (await list("asg/" + K + "/f")).find((y) => y.id === benId);
check(!fBen || !fBen.v.cy, "3b. Ben (one Chromebook) gets nothing copied", JSON.stringify(fBen ? Object.keys(fBen.v) : []));
await cC.close(); await cB.close();
check(!logs.length, "no page errors", logs.slice(0, 5).join(" | "));
await browser.close();
check(true, "teacher's Assignments page never opened"); console.log("server calls: " + calls.length);
console.log(fails.length ? "carry server e2e FAILED (" + fails.length + ")" : "carry server e2e passed");
process.exit(fails.length ? 1 : 0);

// Open Notebook work pad (Eddie, Dec 16 2026: reimagine the student whiteboard; he picked mockup A). Builds on the
// Student view setup below. Checks the paper runs edge to edge, the tools are a left rail, the answer is a bottom-right
// dock, the note drags and tucks, and a phone keeps the stacked layout. Pictures go to the shots dir.
// Run: node tools/assign/notebook-e2e.mjs <shots dir> (same needs as tools/peek/peek-e2e.mjs)
// (setup copied from:) Student view (Eddie, Dec 14 2026: "a way to see the student view on all assignments and vault raid… not like I am
// participating but just to view it"). End to end on the Firebase emulators with made-up students.
//   A. Assignments: the eye button opens peek.html; the practice run works like a student's page (pick a name, answer)
//      and writes NOTHING: no entry, no work, no anonymous guest.
//   B. Vault Raid: Ava joins and plays; the Remote's ⋯ > Student view shows her screen, live, read only. The room still
//      has one player, and Ava's own entry is untouched.
// Needs: firebase emulators (auth 9099, firestore 8080, database 9000), the repo served at 127.0.0.1:5000,
// FIREBASE_SDK (firebase@12.1.0 folder, trailing slash), PLAYWRIGHT (path to the playwright package).
// Run: node tools/peek/peek-e2e.mjs <shots dir>
import fs from "node:fs"; import { createRequire } from "node:module";
import { okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/peek-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const list = async (path) => ((await fetch(EMU + "/" + path + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: unv({ mapValue: { fields: d.fields } }) }));
const get = async (path) => { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; const j = await r.json(); return unv({ mapValue: { fields: j.fields } }); };
const rtGet = async (path) => (await fetch("http://127.0.0.1:9000/" + path + ".json?ns=steers-class-board-default-rtdb", { headers: { Authorization: "Bearer owner" } }).then((r) => r.json()).catch(() => null));
const accounts = async () => ((await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/steers-class-board/accounts:query", { method: "POST", headers: H, body: "{}" }).then((r) => r.json())).userInfo || []);
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx(vp, scale) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 }, deviceScaleFactor: scale || 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
function watch(p, tag) {
    p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p); return p;
}
const shot = (p, n) => p.screenshot({ path: OUT + "/" + n + ".png" });

// ---- the teacher: signed in, a roster, a practice assignment and a Vault Raid set ----
const tc = await newCtx({ width: 1440, height: 900 }, 2), t = watch(await tc.newPage(), "teacher");
const email = "peek" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu&pack=calera");
const R = String(1000 + Math.floor(Math.random() * 9000)), K = "73" + R, names = { "1st": ["Ava A.", "Ben B.", "Cam C."] }, now = Date.now();
const pool = [3, 5, 8, 11, 6, 9].map((n, i) => ({ id: "pk-" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7), a: "7", lvl: 1, st: ["Subtract " + n + " from both sides.", "x = 7"] }));
const skills = [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1 }];
const def = { id: "pk" + R, code: K, cls: "Math 7", periods: ["1st"], skills, due: 0, status: "open", opened: now, at: now, opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { need: 2 }), title: "One-step equations practice", type: "practice" };
const pub = C.publicDoc(def, names, "OWNER");
const qn = (n) => ({ q: "Q" + n + ": What is " + n + " + " + n + "?", a: String(2 * n), ch: [2 * n, 2 * n + 1, 2 * n + 2, 2 * n + 3].map(String) });
const cats = [{ n: "AL 8.1", clues: [1, 2, 3].map(qn) }, { n: "AL 8.2", clues: [4, 5, 6].map(qn) }];
const uid = await t.evaluate(async ({ email, def, pub, code, names, cats }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "pk" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: names, at: Date.now() });
    await F.setDoc(d("asg/a_" + def.id), def);
    await F.setDoc(d("asg/index"), { list: [{ id: def.id, title: def.title, type: def.type, cls: def.cls, periods: def.periods, code: def.code, status: def.status, at: def.at, due: 0, n: def.skills.length }], at: Date.now() });
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, pub, { owner: u }));
    await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
    await F.setDoc(d("games/s_pk1"), { title: "Week 7 Review", cats, at: Date.now() });
    await F.setDoc(d("games/index"), { sets: [{ id: "pk1", title: "Week 7 Review", cats: 2, clues: 6, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
    return u;
}, { email, def, pub, code: K, names, cats });
say("teacher " + uid + ", practice " + K);
const acct0 = (await accounts()).length;


const KT = "74" + R, tdef = Object.assign({}, def, { id: "pt" + R, code: KT, type: "test", title: "Week 7 - Test", due: now + 3 * 864e5,
    skills: [0, 1, 2].map((j) => ({ k: "t" + j, std: "8.2", name: "Q" + (j + 1), w: 1, pool: [j === 0 ? { id: "mc", std: "8.2", q: "Is π rational or irrational?", a: "Irrational", ch: ["Rational", "Irrational"], lvl: 1 } : pool[j]] })) });
await t.evaluate(async ({ tpub, KT, uid }) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js"); await F.setDoc(F.doc(db, "asg/" + KT), Object.assign({}, tpub, { owner: uid })); }, { tpub: C.publicDoc(tdef, names, "OWNER"), KT, uid });
const geo = (p) => p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }; return { vw: innerWidth, vh: innerHeight, pad: r(".dfpad"), bar: r(".dfpad .padbar"), dock: r(".dfdock"), note: r(".dfside"), pick: r(".dqpick") }; });
const ov = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
async function draw(p, x0, y0) { await p.mouse.move(x0, y0); await p.mouse.down(); const pts = [[60, -20], [120, 10], [180, -10], [240, 20], [300, 0]]; for (const [dx, dy] of pts) await p.mouse.move(x0 + dx, y0 + dy, { steps: 6 }); await p.mouse.up(); }
// ---- Chromebook, a test ----
await t.setViewportSize({ width: 1366, height: 768 });
await t.goto(BASE + "/do.html?c=" + KT + "&peek=1");
await t.waitForSelector(".dnb .dfpad .padbar", { timeout: 30000 }); await sleep(1200);
let g = await geo(t); console.log(JSON.stringify(g));
check(g.pad.w * g.pad.h >= 0.95 * g.vw * g.vh, "the paper covers at least 95% of a Chromebook screen", Math.round(100 * g.pad.w * g.pad.h / (g.vw * g.vh)) + "%");
check(g.bar.h > g.bar.w && g.bar.x < 20, "the tools are a rail on the left edge", JSON.stringify(g.bar));
check(g.dock.x + g.dock.w > g.vw - 20 && g.dock.y + g.dock.h > g.vh - 20, "the answer is a dock in the bottom-right corner");
check(!ov(g.note, g.dock) && !ov(g.note, g.bar) && !ov(g.bar, g.dock), "note, rail and dock don't cover each other");
await draw(t, 640, 260); await draw(t, 660, 340);
await t.screenshot({ path: OUT + "/1-test-chromebook.png" });
// drag the note by its top line
{ const h = await t.locator(".dfside .dqn").boundingBox(); await t.mouse.move(h.x + 10, h.y + 6); await t.mouse.down(); await t.mouse.move(h.x + 410, h.y + 186, { steps: 12 }); await t.mouse.up(); await sleep(300);
  const n2 = (await geo(t)).note; check(n2.x > g.note.x + 300 && n2.y > g.note.y + 150, "the note drags by its top line", JSON.stringify(n2)); }
await t.screenshot({ path: OUT + "/2-note-moved.png" });
await t.locator(".dffold").click(); await sleep(400);
await t.screenshot({ path: OUT + "/3-note-tucked.png" });
check(((await t.locator(".dfside").boundingBox()).height) < 90, "Hide tucks the note to one line");
await t.locator(".dffold").click(); await sleep(300);
// next question keeps the note where it was put
await t.locator(".dqnext").click().catch(() => {}); await sleep(900);
// ---- practice ----
await t.goto(BASE + "/do.html?c=" + K + "&peek=1");
await t.waitForSelector(".dskill", { timeout: 30000 }); await t.locator(".dskill").first().click();
await t.waitForSelector(".dnb .dfpad .padbar", { timeout: 15000 }); await sleep(900);
g = await geo(t); check(!ov(g.note, g.dock) && !ov(g.bar, g.dock), "practice: nothing covers anything");
await t.screenshot({ path: OUT + "/4-practice-chromebook.png" });
// ---- a smaller window and a phone ----
await t.setViewportSize({ width: 1024, height: 640 }); await sleep(800); g = await geo(t);
check(!ov(g.note, g.dock) && !ov(g.bar, g.dock), "1024 wide: nothing covers anything", JSON.stringify(g));
await t.screenshot({ path: OUT + "/5-practice-1024.png" });
await t.setViewportSize({ width: 390, height: 844 }); await sleep(800); g = await geo(t);
check(g.bar && g.bar.w > g.bar.h, "a phone keeps the pen bar across the bottom (stacked layout)");
await t.screenshot({ path: OUT + "/6-phone.png" });
console.log(logs.length ? logs.join("\n") : "No page errors.");
console.log(fails.length ? "FAILED: " + fails.join("; ") : "ALL PASSED");
await browser.close();

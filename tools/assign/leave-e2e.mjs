// Dec 11 (Eddie: a student's corrections lost her progress each time she left the link and came back). End to end on
// the Firebase emulators, made-up students in 5th period. Checks, on corrections, practice and a test:
//   1. Corrections: the "What went wrong?" words she typed are back after she leaves and comes back.
//   2. Corrections: she comes back to the same question, with her board work and the answer she typed (not checked yet).
//   3. The board work also reaches her teacher (the work doc) without a Check.
//   4. Practice: same skill, board work and answer back after leaving.
//   5. A test: same question, board work and typed answer back after leaving (before Save).
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder), PLAYWRIGHT (path to the playwright package). VP=1366x768 sets the screen; pictures go to <dir>.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/leave-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
import { goDo, pickQ, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/leave-e2e";
const [VW, VH] = (process.env.VP || "1366x768").split("x").map(Number), TAG = process.env.TAG || "";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx() {
    const c = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
async function page(c, tag) {
    const p = await c.newPage(); await quietHub(p); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    return p;
}
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const list = async (path) => ((await fetch(EMU + "/" + path + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: unv({ mapValue: { fields: d.fields } }) }));
async function pen(s, pts) { await s.mouse.move(pts[0][0], pts[0][1]); await s.mouse.down(); for (const [x, y] of pts.slice(1)) await s.mouse.move(x, y, { steps: 3 }); await s.mouse.up(); }
async function writeWork(s) {   // three strokes in the middle of the board
    const b = await (await s.$(".dpad")).boundingBox(), x = b.x + b.width * 0.55, y = b.y + b.height * 0.45;
    await pen(s, [[x, y], [x + 30, y + 40], [x + 60, y]]); await pen(s, [[x + 80, y], [x + 80, y + 45]]); await pen(s, [[x + 100, y + 20], [x + 140, y + 20]]);
    await s.waitForTimeout(300);
}
// how many strokes the student's pad shows (its work log length, read from the page's canvas pixels is fragile)
const inkNow = async (s) => s.evaluate(() => { const c = document.querySelector("#main canvas.padcv"); if (!c) return -1; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) n++; return n; });
const inked = async (s) => { let n = 0; for (let j = 0; j < 12 && n <= 0; j++) { n = await inkNow(s); if (n <= 0) await s.waitForTimeout(500); } return n; };   // the pad paints a moment after the page

// teacher: signs in, writes a corrections (made before Dec 10, so Ava's missed question is on its public doc), a practice and a test
const tc = await newCtx(), t = await page(tc, "teacher");
const email = "leave" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const R = String(1000 + Math.floor(Math.random() * 9000)), K1 = "61" + R, K2 = "62" + R, K3 = "63" + R;   // each run its own codes
const names = { "5th": ["Ava R.", "Ben S.", "Cal T."] }, now = Date.now();
const pool = [3, 5, 8, 11, 6, 9].map((n, i) => ({ id: "lv-" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7), a: "7", lvl: 1, st: ["Subtract " + n + " from both sides.", "x = 7"] }));
const pool2 = [2, 4, 6, 8, 10].map((n, i) => ({ id: "lw-" + i, std: "7.11", q: "Solve: " + n + "x = " + n * 3, a: "3", lvl: 1, st: ["Divide both sides by " + n + ".", "x = 3"] }));
const skills = [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1 }, { k: "s2", std: "7.11", name: "Multiply and divide", pool: pool2, w: 1 }];
const opts = Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW);
const base = { cls: "Math 7", periods: ["5th"], skills, due: 0, status: "open", opened: now, at: now, opts };
const fix = Object.assign({}, base, { id: "lv1", code: K1, title: "Equations corrections", type: "fix",
    fix: { who: { "5th|#0": { q: [0], i: [0], g: 0.5, of: 20, l: [10], n: [3] } }, test: "lvtest" }, fixOf: "lvtest" });
const fixPub = C.publicDoc(fix, names, "OWNER"); fixPub.fix = JSON.parse(JSON.stringify(fix.fix));
const prac = C.publicDoc(Object.assign({}, base, { id: "lv2", code: K2, title: "Equations practice", type: "practice" }), names, "OWNER");
const test = C.publicDoc(Object.assign({}, base, { id: "lv3", code: K3, title: "Equations quiz", type: "test" }), names, "OWNER");
await t.evaluate(async ({ email, docs }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "lv" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    for (const [code, d] of Object.entries(docs)) await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, d, { owner: cr.user.uid }));
}, { email, docs: { [K1]: fixPub, [K2]: prac, [K3]: test } });
say("teacher wrote corrections, practice and a quiz at " + VW + "x" + VH);
const shot = (p, n) => p.screenshot({ path: OUT + "/" + (TAG ? TAG + "-" : "") + n + ".png" });
async function join(c, code, name, tag) { const p = await page(c, tag); await goDo(p, BASE, code); await p.waitForSelector(".pname", { timeout: 30000 }); await p.click(".pname:has-text('" + name + "')"); await p.waitForTimeout(2000); return p; }
async function back(c, p, code, tag) {   // she leaves (closes the tab) and opens the link again on the same Chromebook
    await p.close({ runBeforeUnload: true }); const q = await page(c, tag); await q.goto(BASE + "/do.html?emu&c=" + code);
    await q.waitForTimeout(1500); if (await q.$("input.pcode")) { await q.fill("input.pcode", code); await q.press("input.pcode", "Enter"); }
    await q.waitForTimeout(3500); return q;
}

// ---- 1-3: corrections ----
{
    const c = await newCtx(); let a = await join(c, K1, "Ava R.", "ava");
    await a.click(".dskill >> nth=0"); await a.waitForSelector(".dwhy", { timeout: 15000 });
    await a.click(".dwhyo >> nth=1"); await a.fill(".dwhyt input", "check my subtraction twice"); await a.waitForTimeout(900);
    await shot(a, "fix-1-why-typed");
    a = await back(c, a, K1, "ava-2");
    await shot(a, "fix-2-why-after-return");
    const wv = await a.$eval(".dwhyt input", (i) => i.value).catch(() => ""), wc = await a.$$eval(".dwhyo input:checked", (l) => l.length).catch(() => 0);
    check(wv === "check my subtraction twice" && wc === 1, "1. corrections: her 'What went wrong?' words are back after she leaves", JSON.stringify({ wv, wc }));
    if (!(await a.$(".dwhy"))) { await a.click(".dskill >> nth=0").catch(() => {}); await a.waitForSelector(".dwhy", { timeout: 8000 }).catch(() => {}); }
    if (!(await a.$(".dwhyo input:checked"))) await a.click(".dwhyo >> nth=1");
    await a.fill(".dwhyt input", "check my subtraction twice"); await a.click(".dwhyf button[type=submit]"); await a.waitForSelector(".dpad", { timeout: 15000 });
    await writeWork(a); await a.fill(".dform input", "7"); const ink0 = await inked(a); await a.waitForTimeout(900);
    await shot(a, "fix-3-work-before-leaving");
    a = await back(c, a, K1, "ava-3");
    await shot(a, "fix-4-after-return");
    const onQ = !!(await a.$(".dpad")) && !!(await a.$(".dq")), ink1 = onQ ? await inked(a) : 0, ans = await a.$eval(".dform input", (i) => i.value).catch(() => "");
    check(onQ, "2a. corrections: she comes back to the same question (not the list)", (await txt(a, "main")).slice(0, 120));
    check(ink0 > 0 && ink1 >= ink0 * 0.9, "2b. corrections: her board work is back", ink0 + " → " + ink1);
    check(ans === "7", "2c. corrections: the answer she typed is back", JSON.stringify(ans));
    await a.waitForTimeout(5000);
    const w = await list("asg/" + K1 + "/w");
    check(w.length > 0 && JSON.stringify(w).length > 200, "3. corrections: her board work reached the teacher without a Check", w.length + " work docs, " + JSON.stringify(w).length + " chars");
    await c.close();
}
// ---- 4: practice ----
{
    const c = await newCtx(); let b = await join(c, K2, "Ben S.", "ben");
    await b.click(".dskill >> nth=1"); await b.waitForSelector(".dpad", { timeout: 15000 });
    const q0 = await txt(b, ".dfbar .dtt b") + " | " + await txt(b, ".dfq .dqt");
    await writeWork(b); await b.fill(".dform input", "3"); const ink0 = await inked(b); await b.waitForTimeout(900);
    b = await back(c, b, K2, "ben-2");
    const q1 = await txt(b, ".dfbar .dtt b") + " | " + await txt(b, ".dfq .dqt"), ink1 = await inked(b), ans = await b.$eval(".dform input", (i) => i.value).catch(() => "");
    await shot(b, "practice-after-return");
    check(q1 === q0 && /Multiply/.test(q0) && ink1 >= ink0 * 0.9 && ink0 > 0 && ans === "3", "4. practice: same skill, board work and answer back", JSON.stringify({ q0, q1, ink0, ink1, ans }));
    await c.close();
}
// ---- 5: a test ----
{
    const c = await newCtx(); let p = await join(c, K3, "Cal T.", "cal");
    await p.waitForSelector(".dq[data-k]", { timeout: 15000 });
    if ((await p.$$(".dnq")).length > 1) { await pickQ(p, 1); await p.waitForTimeout(800); }
    const q0 = await p.getAttribute(".dq", "data-k");
    await writeWork(p); await p.fill(".dform input", "3"); const ink0 = await inked(p); await p.waitForTimeout(900);
    p = await back(c, p, K3, "cal-2");
    const q1 = await p.getAttribute(".dq", "data-k").catch(() => null), ink1 = q1 != null ? await inked(p) : 0, ans = await p.$eval(".dform input", (i) => i.value).catch(() => "");
    await shot(p, "test-after-return");
    check(q1 === q0 && ink0 > 0 && ink1 >= ink0 * 0.9 && ans === "3", "5. test: same question, board work and typed answer back", JSON.stringify({ q0, q1, ink0, ink1, ans }));
    await c.close();
}
check(!logs.length, "no page errors", logs.slice(0, 5).join(" | "));
await browser.close();
console.log(fails.length ? "leave e2e FAILED (" + fails.length + ")" : "leave e2e passed");
process.exit(fails.length ? 1 : 0);

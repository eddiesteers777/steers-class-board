// Dec 15, 2026 (Eddie: "I hit my save quota again today", the day of three Nine Weeks Exams): how many database saves
// (writes) a test costs. The teacher's Assignments page sits on the test's results, the way it does in class, while
// students take a test with show-work on. Each student works every question on the pad in a few bursts with a short
// think between them (THINK ms), then picks a choice and saves. Every page counts its own writes with the counting
// copy of the Firestore SDK (tools/board/count-reads-sdk.py). Prints saves per student, per question and for the
// teacher's page, by path.
// Run (Firebase emulators firestore+auth+database, the repo served at 127.0.0.1:5000):
//   python3 tools/board/count-reads-sdk.py <firebase@12.1.0 dir>/ /tmp/fbcount/
//   FIREBASE_SDK=/tmp/fbcount/ PLAYWRIGHT=<playwright> KIDS=3 QS=8 THINK=6000 node tools/assign/writes-e2e.mjs
import { createRequire } from "node:module";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK;
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const KIDS = +(process.env.KIDS || 3), QS = +(process.env.QS || 8), THINK = +(process.env.THINK || 6000), BURSTS = +(process.env.BURSTS || 3);
const logs = [], say = (m) => console.log("• " + m);
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(tag) {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p);
    return p;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const writes = (p) => p.evaluate(() => Object.assign({}, (globalThis.__R || {}).write || {}));
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
async function pen(s, pts) { await s.mouse.move(pts[0][0], pts[0][1]); await s.mouse.down(); for (const [x, y] of pts.slice(1)) await s.mouse.move(x, y, { steps: 3 }); await s.mouse.up(); }
async function burst(s, r) {   // one line of four short marks
    const b = await (await s.$(".dpad")).boundingBox(), x0 = b.x + b.width * 0.3, y0 = b.y + 60 + r * 60;
    for (let k = 0; k < 4; k++) await pen(s, [[x0 + k * 36, y0], [x0 + k * 36 + 12, y0 + 24]]);
}

const t = await ctx("teacher");
const email = "writes" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const code = "73" + String(1000 + Math.floor(Math.random() * 9000)), now = Date.now();
const kids = Array.from({ length: KIDS }, (_, i) => String.fromCharCode(65 + i) + "va " + String.fromCharCode(66 + i) + ".");
const names = { "5th": kids };
const item = (n, i) => ({ id: "wr-" + i, std: "7.4", q: "What is " + n + " + " + n + "?", a: String(2 * n), ch: [String(2 * n + 1), String(2 * n), String(2 * n + 2), String(n)] });
const skills = Array.from({ length: QS }, (_, i) => ({ k: "q" + i, std: "7.4", name: "Doubles " + (i + 3), pool: [item(i + 3, i)], pin: 0, w: 1 }));
const opts = Object.assign({}, C.DEFAULTS, C.WORK_NEW, { pass: "", tries: 1, example: false });
const test = { id: "wrt", code, title: "Writes test", type: "test", skills, cls: "7th", periods: ["5th"], due: 0, status: "open", opened: now, at: now, opts };
const entry = { id: test.id, title: test.title, type: "test", cls: "7th", periods: ["5th"], code, status: "open", at: now, due: 0, n: QS, opened: now };
await t.evaluate(async ({ email, pub, def, entry, roster, code }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "wr" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid;
    await F.setDoc(F.doc(db, "teacher/" + u + "/rosters/all"), { periods: Object.assign({ "1st": [], "2nd": [], "4th": [], "6th": [] }, roster), at: Date.now() });
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, pub, { owner: u }));
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/a_" + def.id), def);
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/index"), { list: [entry], at: Date.now() });
}, { email, pub: C.publicDoc(test, names, "OWNER"), def: test, entry, roster: names, code });
// the teacher's page on the test's Students tab, as in class
await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
await t.click(".asCard:has-text('Writes test')").catch(() => {}); await t.waitForTimeout(800);
await t.click(".asResTabs button:has-text('Students')").catch(() => {}); await t.waitForTimeout(1500);
const tw0 = await writes(t);
say("teacher page open (" + sum(tw0) + " saves while opening); " + KIDS + " students, " + QS + " questions, " + BURSTS + " bursts of work " + THINK / 1000 + " s apart");

const T0 = Date.now();
async function take(name) {
    const s = await ctx(name); await goDo(s, BASE, code);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 20000 });
    for (let j = 0; j < QS; j++) {
        await pickQ(s, j, { timeout: 8000 }); await s.waitForTimeout(300);
        const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = skills[k].pool[0];
        for (let b = 0; b < BURSTS; b++) { await burst(s, b); await sleep(THINK); }
        await s.click(".pachoice >> nth=" + it.ch.indexOf(it.a)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(700);
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 15000 }).catch(() => {});
    await s.waitForTimeout(1500);
    const w = await writes(s); await s.close(); return w;
}
const per = await Promise.all(kids.map((n, i) => sleep(i * 1500).then(() => take(n))));
await t.waitForTimeout(12000);   // the teacher's page catches up
const tw = await writes(t), tDiff = Object.fromEntries(Object.entries(tw).map(([k, v]) => [k, v - (tw0[k] || 0)]).filter(([, v]) => v));
const mins = (Date.now() - T0) / 60000;
const allKid = {}; per.forEach((w) => Object.entries(w).forEach(([k, v]) => { allKid[k] = (allKid[k] || 0) + v; }));
const kidTotal = sum(allKid) / KIDS;
say("each student: " + kidTotal.toFixed(1) + " saves (" + (kidTotal / QS).toFixed(2) + " a question) " + JSON.stringify(Object.fromEntries(Object.entries(allKid).map(([k, v]) => [k, +(v / KIDS).toFixed(1)]))));
say("teacher page during the test (" + mins.toFixed(1) + " min): " + sum(tDiff) + " saves " + JSON.stringify(tDiff));
say("for 84 students on a 26-question test: about " + Math.round(84 * kidTotal / QS * 26) + " student saves");
await browser.close();
const bad = logs.filter((l) => !/PERMISSION_DENIED|WebSocket|unload/i.test(l));
if (bad.length) { console.log("Page errors:"); bad.forEach((l) => console.log("  " + l)); }
console.log(JSON.stringify({ kidTotal, perQ: kidTotal / QS, teacher: sum(tDiff), mins }));

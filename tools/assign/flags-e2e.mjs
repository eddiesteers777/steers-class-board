// Dec 14 (Eddie: flag students who scribble and click random answers): "Check this kid" on Assignments, end to end on the
// Firebase emulators. A 7-question quiz with show-work on (the key is always the 2nd choice) and a practice:
//   Ava works each quiz question on the pad and answers right after a few seconds (not flagged);
//   Cal works each one slowly and misses most, picking different choices (struggling: not flagged);
//   Ben scribbles and taps the 1st choice at once on the quiz and the practice (flagged on both).
// Checks: the numbers each answer saves (s, wd, pc, nc, w, nw), the "⚑ Check" chip on Ben's row only, the reasons in his
// panel, and nothing in Classroom view. Run (emulators + the repo served at 127.0.0.1:5000):
//   FIREBASE_SDK=<firebase@12.1.0 dir>/ PLAYWRIGHT=<playwright> node tools/assign/flags-e2e.mjs <dir>
import fs from "node:fs"; import { createRequire } from "node:module";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const GF = await import("../../js/guessFlags.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/flags-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(tag) {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p);
    return p;
}
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : v.timestampValue ?? null));
const list = async (path) => ((await fetch(EMU + "/" + path + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: unv({ mapValue: { fields: d.fields } }) }));
const txt = async (p, s) => { const e = await p.$(s); return e ? ((await e.textContent()) || "").replace(/\s+/g, " ").trim() : ""; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function pen(s, pts) { await s.mouse.move(pts[0][0], pts[0][1]); await s.mouse.down(); for (const [x, y] of pts.slice(1)) await s.mouse.move(x, y, { steps: 3 }); await s.mouse.up(); }
async function realWork(s) {   // three lines of short marks
    const b = await (await s.$(".dpad")).boundingBox(), x0 = b.x + b.width * 0.3, y0 = b.y + 60;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) await pen(s, [[x0 + k * 36, y0 + r * 70], [x0 + k * 36 + 12, y0 + r * 70 + 24]]);
}
async function scribble(s) {
    const b = await (await s.$(".dpad")).boundingBox(), x = b.x + b.width * 0.5, y = b.y + 120, pts = [];
    for (let k = 0; k < 16; k++) pts.push([x + (k % 2 ? 44 : 0), y + (k % 3) * 6]); await pen(s, pts);
}

// teacher
const t = await ctx("teacher");
const email = "flags" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const R = String(1000 + Math.floor(Math.random() * 9000)), KQ = "71" + R, KP = "72" + R, now = Date.now();
const names = { "5th": ["Ava R.", "Ben S.", "Cal T."] };
const item = (n, i) => ({ id: "fl-" + i, std: "7.4", q: "A class collects cans for a food drive. On day one they bring " + n + " boxes, and on day two they bring the same number again. How many boxes is that in all?", a: String(2 * n), ch: [2 * n + 1, 2 * n, 2 * n + 2, 2 * n + 3].map(String), lvl: 2, st: [] });
const qSkills = [3, 4, 5, 6, 7, 8, 9].map((n, i) => ({ k: "q" + i, std: "7.4", name: "Doubles " + n, pool: [item(n, i)], pin: 0, w: 1 }));
const pSkills = [{ k: "p0", std: "7.4", name: "Doubles", pool: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13].map(item), w: 1, need: 8 }];
const opts = Object.assign({}, C.DEFAULTS, C.WORK_NEW, { pass: "", tries: 1, example: false });
const base = { cls: "7th", periods: ["5th"], due: 0, status: "open", opened: now, at: now, opts };
const quiz = Object.assign({}, base, { id: "flq", code: KQ, title: "Doubles quiz", type: "quiz", skills: qSkills });
const prac = Object.assign({}, base, { id: "flp", code: KP, title: "Doubles practice", type: "practice", skills: pSkills });
const entry = (d) => ({ id: d.id, title: d.title, type: d.type, cls: d.cls, periods: d.periods, code: d.code, status: d.status, at: d.at, due: 0, n: d.skills.length, opened: now });
const uid = await t.evaluate(async ({ email, pubs, defs, index, roster }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "fl" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid;
    await F.setDoc(F.doc(db, "teacher/" + u + "/rosters/all"), { periods: Object.assign({ "1st": [], "2nd": [], "4th": [], "6th": [] }, roster), at: Date.now() });
    for (const [code, d] of Object.entries(pubs)) await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, d, { owner: u }));
    for (const d of defs) await F.setDoc(F.doc(db, "teacher/" + u + "/asg/a_" + d.id), d);
    await F.setDoc(F.doc(db, "teacher/" + u + "/asg/index"), { list: index, at: Date.now() });
    return u;
}, { email, pubs: { [KQ]: C.publicDoc(quiz, names, "OWNER"), [KP]: C.publicDoc(prac, names, "OWNER") }, defs: [quiz, prac], index: [entry(quiz), entry(prac)], roster: names });
say("teacher " + uid.slice(0, 6) + " wrote a quiz (" + KQ + ") and a practice (" + KP + ")");

async function takeQuiz(name, how) {
    const s = await ctx(name); await goDo(s, BASE, KQ);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 20000 }).catch(async () => { await s.screenshot({ path: OUT + "/dbg-" + name + ".png" }); say(name + " stuck: " + (await txt(s, "main")).slice(0, 300)); });
    for (let j = 0; j < qSkills.length; j++) {
        await pickQ(s, j, { timeout: 8000 }).catch(async (e) => { await s.screenshot({ path: OUT + "/dbg-nav-" + name + ".png" }); throw e; }); await s.waitForTimeout(300);
        const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = qSkills[k].pool[0];
        let pick; const T0 = Date.now(), lap = (m) => process.env.LAPS && say(name + " " + m + " " + (Date.now() - T0) + " ms");
        if (how === "honest") { await realWork(s); await sleep(5500); pick = it.a; }
        else if (how === "struggle") { await realWork(s); await sleep(8000); pick = j === 2 ? it.a : it.ch[[0, 2, 3][j % 3]]; }
        else { await scribble(s); pick = it.ch[0]; }
        lap("worked"); await s.click(".pachoice >> nth=" + it.ch.indexOf(pick)); lap("picked"); await s.click(".dform button[type=submit]"); lap("saved"); await s.waitForTimeout(700);
        const err = await txt(s, ".perr, .derr"); say(name + " Q" + (j + 1) + " " + pick + (err ? ": " + err : ""));
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 15000 }).catch(() => {});
    await s.close();
}
await takeQuiz("Ava R.", "honest"); await takeQuiz("Cal T.", "struggle"); await takeQuiz("Ben S.", "click");
// Ben on the practice: scribble, first choice, Check, 8 times
{
    const s = await ctx("ben-prac"); await s.goto(BASE + "/do.html?emu&c=" + KP);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('Ben S.')"); await s.waitForTimeout(1500);
    if (await s.$(".dskill")) { await s.click(".dskill >> nth=0"); await s.waitForTimeout(800); }
    for (let j = 0; j < 8; j++) {
        await s.waitForSelector(".pachoice", { timeout: 15000 }); await scribble(s);
        await s.click(".pachoice >> nth=0"); await s.click("form.dform button[type=submit], form.ans button.pbtn.go"); await s.waitForTimeout(900);
        const nx = s.locator("button:has-text('Next'):visible, button:has-text('New problem'):visible, button:has-text('Try another'):visible"); if (await nx.count()) { await nx.first().click(); await s.waitForTimeout(700); }
    }
    await s.screenshot({ path: OUT + "/0-ben-practice.png" }); await s.close();
}

// what was saved
const Q = await list("asg/" + KQ + "/p"), P = await list("asg/" + KP + "/p");
const by = (L, nm) => (L.find((x) => x.v.nm === nm) || {}).v || {};
for (const nm of names["5th"]) { const a = by(Q, nm).ans || {}; say(nm + " quiz: " + Object.entries(a).map(([k, x]) => k + ":" + x.y + " s" + x.s + " pc" + x.pc + "/" + x.nc + " w" + x.w + (x.nw ? " nw" : "") + (x.qc ? " qc" + x.qc : "")).join(" | ")); }
const benA = by(Q, "Ben S.").ans || {};
check(Object.keys(benA).length === 7 && Object.values(benA).every((x) => x.s != null && x.wd > 15 && x.pc === 0 && x.nc === 4 && /^\d+\.\d+\.\d+$/.test(x.w) && x.nw === 1), "each quiz answer saves seconds, words, choice, pad numbers and show-work");
const benL = (by(P, "Ben S.").lg || []); say("Ben practice log: " + benL.map((x) => "o" + x.o + " t" + x.t + " pc" + x.pc + " w" + x.w).join(" | "));
check(benL.length >= 6 && benL.every((x) => x.pc === 0 && x.w && x.wd > 15), "each practice check saves the same numbers");

// the teacher's page
await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
async function openResults(title) {
    await t.click(".asCard:has-text('" + title + "')").catch(() => {}); await t.waitForTimeout(800);
    const more = t.locator(".asCard:has-text('" + title + "') button:has-text('Results'), .asCard:has-text('" + title + "') a:has-text('Results')"); if (await more.count()) { await more.first().click(); await t.waitForTimeout(800); }
    await t.click(".asResTabs button:has-text('Students')").catch(() => {}); await t.waitForTimeout(1500);
}
await openResults("Doubles quiz");
const rowsQ = await t.$$eval("tr.asRow", (r) => r.map((x) => ({ nm: (x.querySelector(".asNm b") || x.querySelector(".asNm") || {}).textContent, chip: !!x.querySelector(".asFlag") })));
say("quiz rows: " + JSON.stringify(rowsQ));
check(rowsQ.filter((r) => r.chip).map((r) => r.nm).join() === "Ben S.", "quiz: the Check chip is on Ben's row only (Ava fast and right, Cal slow and mostly wrong: no chip)");
await t.screenshot({ path: OUT + "/1-quiz-students.png" });
await t.click("tr.asRow:has(td.asNm:has-text('Ben S.'))"); await t.waitForSelector(".spDlg[open] .spCheck", { timeout: 8000 }).catch(() => {});
const ck = await txt(t, ".spDlg[open] .spCheck"); say("panel: " + ck);
check(/Check this student/.test(ck) && /faster than the question could be read|1st choice/.test(ck), "Ben's panel lists the reasons");
await t.screenshot({ path: OUT + "/2-quiz-panel-ben.png" });
await t.keyboard.press("ArrowLeft"); await t.waitForTimeout(500);
check(!(await t.$(".spDlg[open] .spCheck")), "the student before him has no Check box");
await t.keyboard.press("Escape"); await t.waitForTimeout(400);
// Classroom view (can be on the board): no chips
await t.click(".asMoreBtn").catch(() => {}); await t.waitForTimeout(300);
const room = t.locator(".asMenuI:has-text('Classroom view')");
if (await room.count()) { await room.first().click(); await t.waitForTimeout(1500);
    check((await t.$$(".asFlag, .spCheck")).length === 0 && !/Ben S\./.test(await txt(t, "main")), "Classroom view shows no flags and no names"); await t.screenshot({ path: OUT + "/3-classroom-view.png" });
} else check(false, "Classroom view found in More");
await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
await openResults("Doubles practice");
const rowsP = await t.$$eval("tr.asRow", (r) => r.map((x) => ({ nm: (x.querySelector(".asNm b") || x.querySelector(".asNm") || {}).textContent, chip: !!x.querySelector(".asFlag") })));
say("practice rows: " + JSON.stringify(rowsP));
check(rowsP.some((r) => r.nm === "Ben S." && r.chip), "practice: Ben's row has the Check chip");
await t.screenshot({ path: OUT + "/4-practice-students.png" });

await browser.close();
const bad = logs.filter((l) => !/PERMISSION_DENIED|WebSocket|unload/i.test(l));
if (bad.length) { console.log("Page errors:"); bad.forEach((l) => console.log("  " + l)); }
check(bad.length === 0, "no page errors");
console.log(fails.length ? "FAILED " + fails.length : "ALL PASS");
process.exit(fails.length ? 1 : 0);

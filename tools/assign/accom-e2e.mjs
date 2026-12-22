// Dec 11 (Eddie: test accommodations and a time limit clock). End to end on the Firebase emulators.
// Made-up students in 5th period. Checks:
//   1. The time limit clock shows in the test's top bar; extra time stretches it (10 min, 1.5x = 15 min).
//   2. 3 choices: the student with it sees 3 choices (never the right one taken away); others see all 4.
//   3. Privacy: a student's Chromebook can read only its own accommodations, and can't write any.
//   4. Breaks: the clock menu takes a break, the test is hidden, a reload stays on the break, Back returns; time stops.
//   5. The clock's start is kept (a reload doesn't restart it) and a student can't move it.
//   6. Bigger text, Read aloud and Calculator turn on for the student who has them.
//   7. Time runs out, "turn it in": the test is turned in with the saved answers.
//   8. Time runs out, "keep going": the clock says Time's up, the student can still answer, the teacher sees Over time.
// Needs what tools/assign/testcode-e2e.mjs needs. Run:
// firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/assign/accom-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
import { okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/accom-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|permission|PERMISSION/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p);
    return p;
}
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 400)); } return null; };
const secsOf = (s) => { const m = /(\d+):(\d\d)/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : null; };
const dec = (v) => v == null ? v : "stringValue" in v ? v.stringValue : "integerValue" in v ? +v.integerValue : "doubleValue" in v ? +v.doubleValue : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? Date.parse(v.timestampValue) : "mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : "arrayValue" in v ? (v.arrayValue.values || []).map(dec) : null;
async function entry(code, nm) { const j = await fetch(EMU + "/asg/" + code + "/p?pageSize=50", { headers: H }).then((x) => x.json()).catch(() => ({}));
    const d = (j.documents || []).find((x) => x.fields && x.fields.nm && x.fields.nm.stringValue === nm); return d ? Object.assign({ _id: d.name.split("/").pop() }, dec({ mapValue: { fields: d.fields } })) : null; }

// the teacher writes three tests and the accommodations
const t = await ctx(null, "teacher");
const email = "acc" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const names = { "5th": ["Ava R.", "Ben S.", "Cal T.", "Dee U.", "Eli V."] };
const mcq = { id: "e2e-mc", std: "7.5", q: "What is 3 + 4?", a: "7", ch: ["5", "6", "7", "8"], lvl: 1, st: [] };
const typed = { id: "e2e-t", std: "7.5", q: "What is 9 − 2?", a: "7", lvl: 1, st: [] };
const def = (code, title, tl, te) => ({ code, type: "test", title, status: "open", due: 0, opts: Object.assign({}, C.DEFAULTS, { work: false, shuffle: false, tl, tlEnd: te }), skills: [{ k: "s1", std: "7.5", pool: [mcq], w: 1, pin: 0 }, { k: "s2", std: "7.5", pool: [typed], w: 1, pin: 0 }] });
const codes = { main: "511111", turn: "522222", go: "533333" };
const defs = { [codes.main]: def(codes.main, "Unit Test", 10, "turn"), [codes.turn]: def(codes.turn, "Quick Quiz", 1, "turn"), [codes.go]: def(codes.go, "Quick Quiz B", 1, "go") };
const AC = await import("../../js/accom.js");
const acc = { s: { "5th|Ben S.": { c3: 1, br: 1 }, "5th|Cal T.": { bt: 1, ra: 1, calc: 1 } } }, setup = { xt: { "5th|Ben S.": 1.5 } };
const aDocs = AC.studentDocs(C, defs[codes.main], C.publicDoc(defs[codes.main], names, "OWNER"), acc, setup);
check(aDocs["5th|1"] && aDocs["5th|1"].drop && aDocs["5th|1"].drop[0] && !aDocs["5th|1"].drop[0].includes("7") && aDocs["5th|1"].xt === 1.5 && aDocs["5th|2"] && aDocs["5th|2"].bt && !aDocs["5th|0"], "0. the teacher's page builds only Ben's and Cal's accommodations (never the right choice)");
const uid = await t.evaluate(async ({ email, docs, aDocs, code }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "ac" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    for (const [c, d] of Object.entries(docs)) await F.setDoc(F.doc(db, "asg/" + c), Object.assign({}, d, { owner: cr.user.uid }));
    for (const [k, d] of Object.entries(aDocs)) await F.setDoc(F.doc(db, "asg/" + code + "/a/" + k), d);   // the teacher can write them
    return cr.user.uid;
}, { email, docs: Object.fromEntries(Object.entries(defs).map(([c, d]) => [c, C.publicDoc(d, names, "OWNER")])), aDocs, code: codes.main });
say("teacher " + uid.slice(0, 6) + " wrote 3 tests and 2 students' accommodations");

async function join(p, code, nm) {
    await p.goto(BASE + "/do.html?emu"); await p.waitForSelector("input.pcode", { timeout: 30000 });
    await p.fill("input.pcode", code); await p.press("input.pcode", "Enter"); await p.waitForSelector(".pname", { timeout: 30000 });
    await p.click(".pname:has-text('" + nm + "')"); await p.waitForSelector(".dfbar", { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2500);
}
// 7 and 8 start first (they need a minute to run out)
const dee = await ctx(null, "dee"), eli = await ctx(null, "eli");
await join(dee, codes.turn, "Dee U."); await join(eli, codes.go, "Eli V.");
await dee.click(".pachoice:has-text('7')"); await dee.click(".dform > .pbtn").catch(() => {}); await dee.waitForTimeout(1500);
const t78 = Date.now();

// 1, 2: Ava (no accommodations) and Ben (1.5x, 3 choices, breaks)
const ava = await ctx(null, "ava"); await join(ava, codes.main, "Ava R.");
const aClock = await txt(ava, ".dfbar .dclock"), aCh = await ava.$$eval(".pachoices.mc .pachoice", (x) => x.length);
check(/Left/i.test(aClock) && secsOf(aClock) > 9 * 60 && secsOf(aClock) <= 600, "1a. the clock is in the top bar with 10 minutes (" + aClock + ")");
check(aCh === 4, "2a. a student without 3 choices sees all 4 (" + aCh + ")");
const box = await ava.$eval(".dfbar .dclock", (b) => { const r = b.getBoundingClientRect(), t = document.querySelector(".dfbar .dturn").getBoundingClientRect(); return { right: r.right, tl: t.left, w: innerWidth }; });
check(box.right <= box.tl + 1 && box.right > box.w * 0.6, "1b. the clock sits on the right, just before Turn in");
await ava.screenshot({ path: OUT + "/cb-ava-clock.png" });

const ben = await ctx(null, "ben"); await join(ben, codes.main, "Ben S.");
const bClock = await txt(ben, ".dfbar .dclock"), bCh = await ben.$$eval(".pachoices.mc .pacht", (x) => x.map((n) => n.textContent.trim()));
check(secsOf(bClock) > 14 * 60 && secsOf(bClock) <= 900, "1c. extra time 1.5x stretches it to 15 minutes (" + bClock + ")");
check(bCh.length === 3 && bCh.includes("7"), "2b. Ben sees 3 choices with the right one still there (" + bCh.join(", ") + ")");
await ben.screenshot({ path: OUT + "/cb-ben-3choices.png" });

// 3. privacy and rules
// a Chromebook whose own entry is 5th period, roster number 1 (as Ben's is), signed in on its own
const pv = await ctx(null, "privacy"); await pv.goto(BASE + "/__t.html?emu");
const r3 = await pv.evaluate(async (code) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const tryIt = async (f) => { try { await f(); return "ok"; } catch (e) { return e.code || String(e); } };
    const cr = await A.signInAnonymously(auth);
    const before = await tryIt(() => F.getDoc(F.doc(db, "asg/" + code + "/a/5th|1")));   // no entry yet
    await F.setDoc(F.doc(db, "asg/" + code + "/p/" + cr.user.uid), { per: "5th", ni: 1, nm: "Privacy check" });
    return { before, own: await tryIt(() => F.getDoc(F.doc(db, "asg/" + code + "/a/5th|1"))), other: await tryIt(() => F.getDoc(F.doc(db, "asg/" + code + "/a/5th|2"))),
        write: await tryIt(() => F.setDoc(F.doc(db, "asg/" + code + "/a/5th|1"), { xt: 3 })), list: await tryIt(() => F.getDocs(F.collection(db, "asg/" + code + "/a"))) };
}, codes.main);
check(/permission/.test(r3.before) && r3.own === "ok" && /permission/.test(r3.other) && /permission/.test(r3.write) && /permission/.test(r3.list), "3. a Chromebook reads only its own entry's accommodations (none before it has an entry) and can't change or list them (" + JSON.stringify(r3) + ")");
const pub = await fetch(EMU + "/asg/" + codes.main, { headers: H }).then((x) => x.json());
check(!/Ben S\.[^"]*xt|"c3"|"br"/.test(JSON.stringify(pub.fields.opts || {})) && !JSON.stringify(pub).includes("\"drop\""), "3b. nothing about anyone's accommodations is on the shared assignment");

// 5. the clock's start is kept, and can't be moved
const be1 = await until(() => entry(codes.main, "Ben S.").then((e) => e && e.t0 && e)), t0a = be1 && be1.t0;
await ben.waitForTimeout(4000); await ben.reload(); await ben.waitForSelector("input.pcode, .dfbar", { timeout: 30000 });
if (await ben.$("input.pcode")) { await ben.click("button.pbtn.go"); }
await ben.waitForSelector(".dfbar .dclock", { timeout: 20000 }).catch(() => {}); await ben.waitForTimeout(2000);
const bClock2 = await txt(ben, ".dfbar .dclock");
check(!!t0a && secsOf(bClock2) != null && secsOf(bClock2) <= 900 - 5, "5a. a reload doesn't restart the clock (" + bClock2 + ")");
const r5 = await ben.evaluate(async ({ code, id }) => {
    const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    try { await F.setDoc(F.doc(db, "asg/" + code + "/p/" + id), { t0: F.Timestamp.fromMillis(Date.now() + 3600e3) }, { merge: true }); return "ok"; } catch (e) { return e.code || String(e); }
}, { code: codes.main, id: be1 && be1._id });
check(/permission/.test(r5), "5b. a student can't move their clock's start (" + r5 + ")");

// 4. a break
await ben.click(".dfbar .dclock"); await ben.waitForSelector(".dcmenu", { timeout: 5000 }).catch(() => {});
const menu = await txt(ben, ".dcmenu");
check(/Hide the time/.test(menu) && /Take a break/.test(menu) && /2 breaks left/.test(menu), "4a. the clock's menu offers Hide and a break (" + menu + ")");
await ben.screenshot({ path: OUT + "/cb-ben-menu.png" });
await ben.click(".dcmi:has-text('Take a break')"); await ben.waitForSelector(".dbrk", { timeout: 5000 }).catch(() => {});
const onBreak = !!(await ben.$(".dbrk")) && !(await ben.$(".pachoices"));
check(onBreak, "4b. on a break the test is hidden");
await ben.screenshot({ path: OUT + "/cb-ben-break.png" });
const brk1 = secsOf(await txt(ben, ".dbrkbig")); await ben.waitForTimeout(5000);
await ben.reload(); await ben.waitForSelector("input.pcode, .dbrk, .dfbar", { timeout: 30000 }); if (await ben.$("input.pcode")) await ben.click("button.pbtn.go");
await ben.waitForSelector(".dbrk", { timeout: 15000 }).catch(() => {}); await ben.waitForTimeout(1500);
const brk2 = secsOf(await txt(ben, ".dbrkbig"));
check(!!(await ben.$(".dbrk")) && brk1 != null && brk2 != null && Math.abs(brk1 - brk2) <= 2, "4c. a reload stays on the break and the clock doesn't move (" + brk1 + "s, " + brk2 + "s)");
await ben.click(".dbrk .pbtn"); await ben.waitForSelector(".dfbar .dclock", { timeout: 10000 }).catch(() => {}); await ben.waitForTimeout(2500);
const bClock3 = secsOf(await txt(ben, ".dfbar .dclock")), be2 = await entry(codes.main, "Ben S.");
check(!!(await ben.$(".pachoices")) && be2 && be2.tm && be2.tm.nb === 1 && be2.tm.pz >= 5000 && !be2.tm.on && bClock3 >= brk2 - 3, "4d. Back to my test: the test is back, 1 break used, the paused time kept (" + JSON.stringify(be2 && be2.tm) + ")");
await ben.click(".dfbar .dclock"); await ben.waitForSelector(".dcmenu", { timeout: 5000 }).catch(() => {});
check(/1 break left/.test(await txt(ben, ".dcmenu")), "4e. the menu counts the breaks left");
await ben.click(".dcmi:has-text('Hide the time')"); await ben.waitForTimeout(1200);
check(/Show time/.test(await txt(ben, ".dfbar .dclock")), "4f. Hide the time hides it");
await ben.screenshot({ path: OUT + "/cb-ben-hidden.png" });

// 6. Cal: bigger text, read aloud, calculator
const cal = await ctx(null, "cal"); await join(cal, codes.main, "Cal T.");
const c6 = await cal.evaluate(() => ({ big: !!document.querySelector(".dfocus.dbig"), ra: !!document.querySelector(".dfocus.dra"), calc: !!document.querySelector(".dcalcTg, .dcalc"), ch: document.querySelectorAll(".pachoices.mc .pachoice").length }));
check(c6.big && c6.ra && c6.calc && c6.ch === 4, "6. Cal gets bigger text, Read aloud and a calculator, and all 4 choices (" + JSON.stringify(c6) + ")");
await cal.screenshot({ path: OUT + "/cb-cal-bigtext.png" });
const ava6 = await ava.evaluate(() => ({ big: !!document.querySelector(".dfocus.dbig"), calc: !!document.querySelector(".dcalcTg, .dcalc") }));
check(!ava6.big && !ava6.calc, "6b. Ava (no accommodations) gets none of them");

// pictures at the other sizes
for (const [tag, vp] of [["pr", { width: 1920, height: 1080 }], ["ph", { width: 390, height: 844 }]]) {
    const p = await ctx(vp, "ben-" + tag); await join(p, codes.main, "Ben S."); await p.screenshot({ path: OUT + "/" + tag + "-ben.png" });
    if (tag === "ph") { const ov = await p.evaluate(() => { const r = document.querySelector(".dfbar .dclock").getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0; }); check(ov, "1d. on a phone the clock fits on the screen"); }
}

// 7 and 8: time runs out
await until(async () => Date.now() - t78 > 66000, 90000);
await dee.waitForTimeout(3000); await eli.waitForTimeout(1000);
const de = await entry(codes.turn, "Dee U.");
check(/Time's up/.test(await txt(dee, "main")) && de && de.done === true && de.tm && de.tm.up === 1 && de.ans && de.ans["0"] && de.ans["0"].y === "7", "7. time ran out: the quiz was turned in with the saved answer (" + JSON.stringify(de && { done: de.done, tm: de.tm }) + ")");
await dee.screenshot({ path: OUT + "/cb-dee-timesup.png" });
const ec = await txt(eli, ".dfbar .dclock"), ee = await entry(codes.go, "Eli V.");
check(/Time's up/.test(ec) && !!(await eli.$(".pachoices")) && ee && !ee.done && ee.tm && ee.tm.ov === 1, "8. keep going: Time's up shows, Eli can still answer, and the teacher sees Over time (" + ec + ")");
await eli.screenshot({ path: OUT + "/cb-eli-overtime.png" });

await browser.close();
if (logs.length) { console.log("Page errors:"); logs.forEach((l) => console.log("  " + l)); }
console.log(fails.length ? "FAILED " + fails.length : "ALL PASS");
process.exit(fails.length ? 1 : 0);

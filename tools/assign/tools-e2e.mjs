// Dec 15 (Eddie: a multiplication chart and the formula sheet, turned on per test like the calculator, and the chart as an
// accommodation). End to end on the Firebase emulators. Made-up students in 5th period.
// firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/assign/tools-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
import { okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/accom-e2e";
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


// the teacher writes two tests: one with a Grade 8 formula sheet and a calculator, one with neither (the old flow)
const t = await ctx(null, "teacher");
const email = "tt" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const names = { "5th": ["Ava R.", "Ben S.", "Cal T."] };
const mcq = { id: "e2e-mc", std: "8.1", q: "What is 7 × 8?", a: "56", ch: ["54", "56", "58", "64"], lvl: 1, st: [] };
const typed = { id: "e2e-t", std: "8.1", q: "What is 9 − 2?", a: "7", lvl: 1, st: [] };
const def = (code, title, extra) => ({ code, type: "test", title, status: "open", due: 0, opts: Object.assign({}, C.DEFAULTS, { work: false, shuffle: false }, extra), skills: [{ k: "s1", std: "8.1", pool: [mcq], w: 1, pin: 0 }, { k: "s2", std: "8.1", pool: [typed], w: 1, pin: 0 }] });
const codes = { ref: "611111", plain: "622222", all: "633333" };
const defs = { [codes.ref]: def(codes.ref, "Unit Test", { ref: "g8", calc: "basic" }), [codes.plain]: def(codes.plain, "Plain Quiz", {}), [codes.all]: def(codes.all, "Facts Quiz", { mult: true, ref: "g7" }) };
check(C.publicDoc(defs[codes.ref], names, "O").opts.ref === "g8" && C.publicDoc(defs[codes.plain], names, "O").opts.ref === "" && C.publicDoc(defs[codes.all], names, "O").opts.mult === true && C.publicDoc(defs[codes.plain], names, "O").opts.mult === false, "0. the shared test carries the formula sheet pick and the chart switch");
const AC = await import("../../js/accom.js");
const acc = { s: { "5th|Ben S.": { mult: 1 } } };
const aDocs = AC.studentDocs(C, defs[codes.ref], C.publicDoc(defs[codes.ref], names, "OWNER"), acc, {});
check(aDocs["5th|1"] && aDocs["5th|1"].mult === 1 && !aDocs["5th|0"], "0b. only Ben's Chromebook gets the multiplication chart accommodation");
await t.evaluate(async ({ email, docs, aDocs, code }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "tt" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    for (const [c, d] of Object.entries(docs)) await F.setDoc(F.doc(db, "asg/" + c), Object.assign({}, d, { owner: cr.user.uid }));
    for (const [k, d] of Object.entries(aDocs)) await F.setDoc(F.doc(db, "asg/" + code + "/a/" + k), d);
}, { email, docs: Object.fromEntries(Object.entries(defs).map(([c, d]) => [c, C.publicDoc(d, names, "OWNER")])), aDocs, code: codes.ref });

async function join(p, code, nm) {
    await p.goto(BASE + "/do.html?emu"); await p.waitForSelector("input.pcode", { timeout: 30000 });
    await p.fill("input.pcode", code); await p.press("input.pcode", "Enter"); await p.waitForSelector(".pname", { timeout: 30000 });
    await p.click(".pname:has-text('" + nm + "')"); await p.waitForSelector(".dfbar", { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2500);
}
const labels = (p) => p.$$eval(".dftools .dtkTg span, .dftools .dcalcTg", (x) => x.map((n) => n.textContent.trim()));
const openPanels = (p) => p.$$eval(".dtk.open .dtkPanel, .dcalc.open .dcalcKeys", (x) => x.length);
const inView = (p, s) => p.$eval(s, (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.width > 100; }).catch(() => false);

// Ava: formula sheet and calculator, no chart
const ava = await ctx(null, "ava"); await join(ava, codes.ref, "Ava R.");
const aL = await labels(ava);
check(aL.includes("Calculator") && aL.includes("Formula sheet") && !aL.includes("Multiplication chart"), "1. Ava sees Calculator and Formula sheet, no chart (" + aL.join(", ") + ")");
// Ben: all three (the chart from his accommodation)
const ben = await ctx(null, "ben"); await join(ben, codes.ref, "Ben S.");
const bL = await until(async () => { const l = await labels(ben); return l.includes("Multiplication chart") ? l : null; }, 12000) || await labels(ben);
check(bL.join("|") === "Calculator|Multiplication chart|Formula sheet", "2. Ben sees Calculator, Multiplication chart and Formula sheet (" + bL.join(", ") + ")");
await ben.screenshot({ path: OUT + "/cb-tools-closed.png" });
await ben.click(".dtk-mult .dtkTg"); await ben.waitForTimeout(300);
await ben.click(".ttGrid button[aria-label='7 times 8 is 56']"); await ben.waitForTimeout(200);
const said = await txt(ben, ".ttSay");
check(said === "7 × 8 = 56" && (await ben.$$eval(".ttGrid td.ln", (x) => x.length)) === 22 && await inView(ben, ".dtk.open .dtkPanel"), "3. the chart opens on screen and a tap shows the fact with its row and column (" + said + ")");
await ben.screenshot({ path: OUT + "/cb-mult.png" });
await ben.click(".dtk-ref .dtkTg"); await ben.waitForTimeout(300);
const refT = await txt(ben, ".dtk.open .dtkPanel");
check(/Grade 8 formula sheet/.test(refT) && /Pythagorean/.test(refT) && /Conversions/.test(refT) && (await openPanels(ben)) === 1 && await inView(ben, ".dtk.open .dtkPanel"), "4. the formula sheet opens and the chart closes (one open at a time)");
await ben.screenshot({ path: OUT + "/cb-ref8.png" });
await ben.click(".dcalcTg"); await ben.waitForTimeout(300);
check((await ben.$$("text=Hide calculator")).length === 1 && (await ben.$$(".dtk.open")).length === 0, "5. opening the calculator closes the formula sheet");
await ben.click(".dcalcTg"); await ben.click(".dtk-ref .dtkTg"); await ben.waitForTimeout(200);
await ben.keyboard.press("Escape"); await ben.waitForTimeout(200);
check((await ben.$$(".dtk.open")).length === 0, "6. Escape closes it");
await ben.click(".dtk-ref .dtkTg"); await ben.waitForTimeout(200);
await ben.click(".pachoice:has-text('56')"); await ben.click(".dform > .pbtn").catch(() => {}); await ben.waitForTimeout(1500);
const stay = await ben.$$(".dtk-ref.open");
const q2 = await txt(ben, ".dfocus .dqt");
check(/9 − 2/.test(q2) && stay.length === 1, "7. saving goes to question 2 and the formula sheet stays open (" + q2 + ")");
const be = await until(() => fetch(EMU + "/asg/" + codes.ref + "/p?pageSize=20", { headers: H }).then((x) => x.json()).then((j) => (j.documents || []).find((d) => d.fields.nm.stringValue === "Ben S." && d.fields.ans)));
check(!!be && JSON.stringify(be.fields.ans).includes("56"), "8. Ben's answer saved as before");
// the old flow: a test with no tools shows none
const cal = await ctx(null, "cal"); await join(cal, codes.plain, "Cal T.");
check((await cal.$$(".dftools")).length === 0 && (await cal.$$(".pachoices.mc .pachoice")).length === 4, "9. a test with no tools looks as before (no tool row, 4 choices)");
// a teacher's Everyone chart and the Grade 7 sheet
const ava2 = await ctx(null, "ava2"); await join(ava2, codes.all, "Ava R.");
const a2 = await labels(ava2);
check(a2.join("|") === "Multiplication chart|Formula sheet", "10. Everyone gets the chart when the teacher picks Everyone (" + a2.join(", ") + ")");
await ava2.click(".dtk-ref .dtkTg"); await ava2.waitForTimeout(200);
check(/Grade 7 formula sheet/.test(await txt(ava2, ".dtk.open")) && /Simple interest/.test(await txt(ava2, ".dtk.open")), "11. the Grade 7 sheet shows");
// sizes: Promethean and phone
const pr = await ctx({ width: 1920, height: 1080 }, "pr"); await join(pr, codes.ref, "Ava R.");
await pr.click(".dtk-ref .dtkTg"); await pr.waitForTimeout(300); check(await inView(pr, ".dtk.open .dtkPanel"), "12a. Promethean: the formula sheet fits on screen");
await pr.screenshot({ path: OUT + "/pr-ref8.png" });
const ph = await ctx({ width: 390, height: 844 }, "ph"); await join(ph, codes.ref, "Ben S.");
await until(async () => (await ph.$$(".dtk-mult")).length, 10000);
await ph.screenshot({ path: OUT + "/ph-tools-closed.png" });
await ph.click(".dtk-mult .dtkTg"); await ph.waitForTimeout(300); check(await inView(ph, ".dtk.open .dtkPanel"), "12b. phone: the chart fits on screen");
await ph.screenshot({ path: OUT + "/ph-mult.png" });
await ph.click(".dtk-ref .dtkTg"); await ph.waitForTimeout(300); check(await inView(ph, ".dtk.open .dtkPanel"), "12c. phone: the formula sheet fits on screen");
await ph.screenshot({ path: OUT + "/ph-ref8.png" });
const wide = await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
check(wide, "12d. phone: no sideways scroll");
check(!logs.length, "no page errors (" + logs.slice(0, 3).join(" | ") + ")");
await browser.close();
console.log(fails.length ? "FAILED " + fails.length : "ALL PASS"); process.exit(fails.length ? 1 : 0);

// Fresh numbers in a TEST, end to end against the Firebase emulators. Dec 4, 2026 (Phase 2).
// The teacher builds a 7th grade test: a 7.4 question from the bank (the default) and a 7.5 question switched to fresh
// numbers. Two students take it on do.html: different numbers, the same problem type, and no answer anywhere they can
// read. The teacher's page scores it, and corrections bring back the exact fresh problem a student missed.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/fresh/test-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
import { goDo, pickQ, okAsk, quietHub } from "../assign/goDo.mjs";
import * as C from "../../js/assignCore.js";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const fails = [], logs = [];
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };

// Dec 11 (panel Phase 2): a student's results open in the panel (js/asgPanel.js); this reads every question or skill in it
async function panelAll(p) {
    await p.waitForSelector(".spDlg[open]", { timeout: 10000 }).catch(() => {});
    const n = await p.$$eval(".spDlg[open] .spRi", (x) => x.length).catch(() => 0), out = [];
    for (let i = 0; i < Math.max(1, n); i++) { if (n) { await p.click(".spDlg[open] .spRi >> nth=" + i); await p.waitForTimeout(250); } out.push(await p.$eval(".spDlg[open]", (d) => ({ t: d.querySelector(".spDetail, .spBody").textContent, tries: d.querySelectorAll(".spDetail .spTry, .spBody .spTry").length, qs: [...d.querySelectorAll(".spDetail .spQText, .spBody .spQText")].map((x) => x.textContent), fig: !!d.querySelector(".spDetail svg.fig, .spDetail svg.fig-graph, .spBody svg.fig"), count: !!d.querySelector(".spDetail button.btn:not(.spWork)") && [...d.querySelectorAll(".spDetail button")].some((b) => b.textContent.trim() === "Count it") }))); }
    return out;
}
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 900 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); p.on("console", (m) => { if (m.type() === "error" && !/PERMISSION_DENIED|permission|Failed to load resource/i.test(m.text())) logs.push(m.text()); }); p.on("pageerror", (e) => logs.push("PAGEERROR: " + e.message));
    return p;
}
// --- the teacher ---
const t = await ctx();
const email = "ftest" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "fr" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": ["Zed Q."], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);
t.on("dialog", (d) => d.accept());
await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')");   // Dec 11: the list has its own New button; the builder opens on Skills
await t.selectOption(".asWho select", "7th");
await t.click(".asKind:has-text('Test')");
// this run is about fresh numbers: turn off "show their work" so answers save without drawing (the show-work rule has its own check in tools/assign/fix-e2e.mjs)
{ const w = t.locator("label:has-text('show their work') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
// and turn off "Corrections ready" so this run covers the "Start test corrections" button (corrections made ahead are in fix-e2e.mjs)
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
// Dec 10: the builder moved to tabs, with one question open at a time (updated with the test-corrections audit)
await t.waitForSelector(".asBRight .asStd:has-text('7.5') .asFresh", { timeout: 20000 });
check((await t.textContent(".asBRight .asStd:has-text('7.5') .asFresh")).includes("Fresh numbers"), "the builder offers fresh numbers for 7.5");
await t.click(".asBRight .asStd:has-text('7.4') button:has-text('Add')");
await t.click(".asBRight .asStd:has-text('7.5') button:has-text('Add')");
const row75 = ".asSk:has(.asQName:has-text('7.5 '))", row74 = ".asSk:has(.asQName:has-text('7.4 '))";
const openQ = async (row) => { if ((await t.getAttribute(row + " .asQOpen", "aria-expanded")) !== "true") await t.click(row + " .asQOpen"); await t.waitForSelector(row + " .asMix select"); };
await t.waitForSelector(row75 + " .asQTag");
check(/^Bank/.test(await t.textContent(row74 + " .asQTag >> nth=1")) && /^Bank/.test(await t.textContent(row75 + " .asQTag >> nth=1")), "both questions start on Bank (the default for a test)");
await openQ(row74);
// the bank question: pin a multiple-choice problem so the run is repeatable (and a pinned bank question is checked too)
await t.click(row74 + " button.asQPv");
for (let j = 0; j < 40 && !(await t.$("#prev .asPrevCh")); j++) await t.click("#prev button:has-text('Another one')");
await t.click("#prev button:has-text('Use only this problem')");
await openQ(row75);
await t.selectOption(row75 + " .asMix select", "fresh");
await t.waitForSelector(row75 + " .asMix >> nth=1");
await t.selectOption(row75 + " .asMix >> nth=1 >> select", "0");
const meta = await t.textContent(row75 + " small");
check(/Fresh numbers: .*each student.s own numbers/.test(meta), "7.5 switched to fresh numbers: " + meta.replace(/\s+/g, " ").slice(0, 110));
// preview of a fresh test question: its one type, new numbers each time
await t.click(row75 + " button.asQPv");
const pv = new Set(), pvType = new Set();
for (let j = 0; j < 5; j++) { await t.waitForSelector("#prev .asPrevQ"); pv.add(await t.textContent("#prev .asPrevQ")); pvType.add((await t.textContent("#prev .asPrevH small")).split("·")[1]); await t.click("#prev button:has-text('Another one')"); }
check(pv.size >= 4 && pvType.size === 1, "preview: the question's one problem type with new numbers (" + pv.size + " different)");
check(!(await t.$("#prev button:has-text('Use only this problem')")), "no 'Use only this problem' on a fresh question");
await t.click("#prev button:has-text('Close')");
await t.screenshot({ path: OUT + "/test-1-builder.png", fullPage: true });
await t.click(".asFootBtns button:has-text('Assign it')");
await t.waitForTimeout(2500);
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const get = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const idx = (await get("teacher/" + uid + "/asg/index")).list, ent0 = idx[idx.length - 1], code = ent0.code;
check(/^[1-9]\d{5}$/.test(code), "assigned with code " + code);
const def = await get("teacher/" + uid + "/asg/a_" + ent0.id), kf = def.skills.findIndex((s) => s.std === "7.5"), kb = def.skills.findIndex((s) => s.std === "7.4");
check(def.type === "test" && def.skills[kf].mix === "fresh" && def.skills[kb].mix === "bank", "saved: a test, 7.5 fresh, 7.4 bank");
const pub = await get("asg/" + code);
const fqKeys = Object.keys(pub.fq || {});
check(fqKeys.includes("5th|0") && fqKeys.includes("5th|1"), "every rostered student has fresh questions built (" + fqKeys.join(", ") + ")");
check(!/"a":|"st":|"al":/.test(JSON.stringify(pub)) && pub.skills.every((s) => !(s.gen || []).length), "no answers, steps or templates in what students read");

// --- two students ---
async function student(name, c) {
    const s = await ctx({ width: 1280, height: 800 }); s.on("dialog", (d) => d.accept()); okAsk(s); quietHub(s);
    await goDo(s, BASE, c);
    await s.waitForSelector(".pname", { timeout: 30000 }).catch(async (e) => { console.log("student page: " + (await s.textContent("body")).replace(/\s+/g, " ").slice(0, 300) + " errors: " + logs.join(" | ")); throw e; }); await s.click(".pname:has-text('" + name + "')");
    return s;
}
async function goTo(s, k) {
    const n = (await s.$$(".dnq")).length;
    for (let j = 0; j < n; j++) { await pickQ(s, j); await s.waitForSelector(".dq[data-k]"); if (+(await s.getAttribute(".dq", "data-k")) === k) return; }
    throw new Error("question " + k + " not found");
}
async function pick(s, it, right) { const want = right ? it.a : it.ch.find((c) => c !== it.a); await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(300); }
const ava = await student("Ava R.", code), ben = await student("Ben S.", code);
await ava.waitForSelector(".dq[data-k]", { timeout: 20000 }); await ben.waitForSelector(".dq[data-k]", { timeout: 20000 });
await goTo(ava, kf); await goTo(ben, kf);
const iA = +(await ava.getAttribute(".dq", "data-i")), iB = +(await ben.getAttribute(".dq", "data-i"));
const itA = C.itemAt(def.skills[kf], iA), itB = C.itemAt(def.skills[kf], iB), flat = (x) => x.replace(/[{}\/\s]/g, "");
check(C.isFresh(iA) && C.isFresh(iB) && iA !== iB, "both students get their own fresh problem");
check(itA.t === itB.t && itA.t === def.skills[kf].gen[0], "the same problem type for both (the one the teacher picked)");
check(flat(await ava.textContent(".dq .dqt")) === flat(itA.q) && flat(await ben.textContent(".dq .dqt")) === flat(itB.q), "each student sees exactly the problem the teacher's page built");
await ava.screenshot({ path: OUT + "/test-2-student.png" });
await pick(ava, itA, true); await pick(ben, itB, false);
for (const [s, right] of [[ava, true], [ben, true]]) { await goTo(s, kb); const it = def.skills[kb].pool[+(await s.getAttribute(".dq", "data-i"))]; await pick(s, it, right); }
for (const s of [ava, ben]) { await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 }); }
check(true, "both turned in");
if (process.env.DEBUG) { const L = await fetch(EMU + "/asg/" + code + "/p", { headers: H }).then((r) => r.json()); for (const d of L.documents || []) { const v = unv({ mapValue: { fields: d.fields } }); console.log("DEBUG", v.ni, JSON.stringify(v.ans), "bank key:", JSON.stringify(Object.fromEntries(Object.entries(v.ans).map(([k, a]) => [k, (C.itemAt(def.skills[+k], a.i) || {}).a])))); } }
// --- the teacher's results ---
await t.waitForTimeout(3500);
const resText = (await t.textContent("#out")).replace(/\s+/g, " ");
check(/Ava R\./.test(resText) && /100%/.test(resText), "results: Ava 100%");
check(/50%/.test(resText), "results: Ben 50% (missed the fresh question)");
// Dec 10: results open on the Heatmap now; Ben's attempts are under the Students tab (tap his row)
await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(500);
await t.click("tr:has(td.asNm:has-text('Ben S.'))").catch(() => {}); await t.waitForTimeout(800);
const benRows = await panelAll(t);
check(benRows[kf] && flat(benRows[kf].t).includes(flat(itB.q).slice(0, 25)) && /Answer/.test(benRows[kf].t), "the teacher sees Ben's own fresh problem with its answer (the panel)");
check(benRows[kf] && !benRows[kf].count, "no Count it on a fresh problem");
await t.screenshot({ path: OUT + "/test-3-results.png" });
await t.keyboard.press("Escape"); await t.waitForTimeout(400);
// --- corrections ---
await t.click("button:has-text('Start test corrections')"); await t.waitForSelector(".asFootBtns button:has-text('Assign it')", { timeout: 10000 });
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx2 = (await get("teacher/" + uid + "/asg/index")).list, fix = idx2.find((x) => x.code && x.code !== code);
check(!!fix, "corrections assigned with code " + (fix && fix.code));
check((await get("teacher/" + uid + "/asg/a_" + ent0.id)).status === "closed" && (await get("asg/" + code)).status === "closed", "assigning the corrections closed the test");
const benFix = await student("Ben S.", fix.code);
await benFix.waitForSelector(".dskill", { timeout: 20000 });
check((await benFix.$$(".dskill")).length === 1, "Ben gets back only the question he missed");
// Dec 10 (#10): the public doc has which question to correct but no grades; Ben's grade is in his own doc
{
  // Dec 11: since the same-name check (a new assignment waits for its decisions to load), the move can take a few seconds
  const until = async (f, ms) => { const a = Date.now(); while (Date.now() - a < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 400)); } return false; };
  const t0 = Date.now(); await until(async () => (((await get("asg/" + fix.code)).fix || {}).who || {})["5th|#1"] === 1, 20000); console.log("moved off the public doc after " + Math.round((Date.now() - t0) / 100) / 10 + " s more");
  const pubF = await get("asg/" + fix.code), whoB = (pubF.fix && pubF.fix.who) || {};
  check(Object.keys(whoB).length > 0 && Object.values(whoB).every((w) => w.g === undefined && w.of === undefined && w.l === undefined), "no grades on the corrections' public doc: " + JSON.stringify(whoB).slice(0, 120));
  // Dec 10 audit #4: Ben took the test on a Chromebook, so his own doc has his list and the public doc only a 1
  check(whoB["5th|#1"] === 1, "audit #4: the public doc doesn't say which question Ben missed: " + JSON.stringify(whoB).slice(0, 120));
  let rB = null;
  for (let n = 0; n < 20 && !(rB && rB.g != null); n++) {
    await benFix.waitForTimeout(1000);
    const L = await fetch(EMU + "/asg/" + fix.code + "/r", { headers: H }).then((r) => r.json());
    rB = (L.documents || []).map((d) => unv({ mapValue: { fields: d.fields } }))[0] || null;
  }
  check(rB && rB.g === 0.5, "Ben's own doc has his test grade (" + JSON.stringify(rB) + ")");
  check(/Your test: 50%/.test(await benFix.textContent("body")), "Ben's page shows his test score from his own doc");
}
await benFix.click(".dnext");
// Dec 10 (#15): "What went wrong?" first. Corrections made from the button keep no test answers on the public doc.
await benFix.waitForSelector(".dwhy", { timeout: 10000 });
check(/Look back at your test/.test(await benFix.textContent(".dwhy")), "button-made corrections don't show a test answer (none on the public doc)");
await benFix.click(".dwhyo:has-text('I misread the question')"); await benFix.fill(".dwhyt input", "read the whole question first");
await benFix.click(".dwhyf button[type=submit]"); await benFix.waitForSelector(".dq[data-i]");
const iFix = +(await benFix.getAttribute(".dq", "data-i"));
check(iFix === iB && flat(await benFix.textContent(".dq .dqt")) === flat(itB.q), "corrections show Ben the exact problem he missed");
// corrections always ask for work on the pad: draw a few strokes first
// Dec 10 (#15): real work = 4+ marks on 2+ lines, so write two short lines of strokes
// Dec 11: work is drawn from the middle of the board; the problem card floats over its top-left
{ const cv = await (async () => (await benFix.$(".dpad")) || (await benFix.$("canvas")))(); if (cv) { const b = await cv.boundingBox();
  for (let row = 0; row < 2; row++) for (let g = 0; g < 3; g++) { const x = b.x + b.width / 2 + g * 40, y = b.y + 40 + row * 70; await benFix.mouse.move(x + 12, y); await benFix.mouse.down(); await benFix.mouse.move(x + 12, y + 15, { steps: 3 }); await benFix.mouse.move(x + 12, y + 30, { steps: 3 }); await benFix.mouse.up(); }
  await benFix.waitForTimeout(300); } }
await pick(benFix, itB, true); await benFix.waitForSelector(".dfb");
check(/Right!/.test(await benFix.textContent(".dfb")), "Ben fixes it: Right!");
await benFix.screenshot({ path: OUT + "/test-4-corrections.png" });
// ---- Dec 10 (#15 Phase 2): the teacher sends the question back; Ben redoes it; his points stay ----
{
  const fixDef = await get("teacher/" + uid + "/asg/a_" + fix.id);
  await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
  await t.click(".asCard:has-text('" + fixDef.title + "')"); await t.waitForTimeout(2500);
  await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(600);
  const g0 = (await t.textContent("tr:has(td.asNm:has-text('Ben S.')) td.asG").catch(() => "")).trim();
  await t.click("tr:has(td.asNm:has-text('Ben S.'))"); await t.waitForSelector(".spDlg[open] button:has-text('Send back')", { timeout: 10000 });
  await t.click(".spDlg[open] button:has-text('Send back')"); await t.fill(".asSbForm input", "Show the step where you combine the numbers");
  await t.click(".asSbForm button[type=submit]"); await t.waitForTimeout(1500);
  const norm = (x) => String(x || "").replace(/\s+/g, " ");
  const hist1 = norm(await t.textContent(".spDlg[open] .spSb"));
  check(/↩ Sent back .*Show the step where you combine the numbers · waiting for Ben/.test(hist1), "teacher row says sent back, waiting");
  const F = await fetch(EMU + "/asg/" + fix.code + "/f", { headers: H }).then((r) => r.json()), fd = (F.documents || []).map((d) => unv({ mapValue: { fields: d.fields } }));
  check(fd.length > 0 && fd.every((x) => x.sb && Object.values(x.sb)[0].t === "Show the step where you combine the numbers"), "the send-back is in Ben's feedback doc");
  // Dec 10 audit: Take back, then Send back again, must reach Ben (a merge kept the old "taken back" mark, so it stayed hidden)
  await t.click(".spDlg[open] button:has-text('Take back')"); await t.waitForTimeout(1500);
  await benFix.click("button:has-text('Skills')").catch(() => {}); await benFix.waitForTimeout(1500);
  check(!(await benFix.$(".dskill.sback")), "audit: taken back, Ben's list no longer shows it");
  await t.click(".spDlg[open] button:has-text('Send back')"); await t.fill(".asSbForm input", "Show the step where you combine the numbers");
  await t.click(".asSbForm button[type=submit]"); await t.waitForTimeout(1500);
  { const F2 = await fetch(EMU + "/asg/" + fix.code + "/f", { headers: H }).then((r) => r.json()), fd2 = (F2.documents || []).map((d) => unv({ mapValue: { fields: d.fields } }));
    check(fd2.length > 0 && fd2.every((x) => x.sb && !Object.values(x.sb)[0].off), "audit: sent back again after Take back: no 'off' left in Ben's doc"); }
  // Ben's page
  await benFix.click("button:has-text('Skills')").catch(() => {}); await benFix.waitForTimeout(1500);
  check(/Your teacher sent a question back/.test(await benFix.textContent("body")) && !!(await benFix.$(".dskill.sback")), "Ben's list shows the sent-back question");
  await benFix.click(".dskill.sback"); await benFix.waitForSelector(".dsbnote", { timeout: 10000 });
  check(/Show the step where you combine the numbers/.test(await benFix.textContent(".dsbnote")), "Ben sees the teacher's note on the question");
  await benFix.waitForSelector(".dq[data-i]");
  const k2 = ((fixDef.fix.who || {})["5th|#1"] || { q: [kf] }).q[0], i2 = +(await benFix.getAttribute(".dq", "data-i")), it2 = C.itemAt(fixDef.skills[k2], i2);
  { const cv = await (async () => (await benFix.$(".dpad")) || (await benFix.$("canvas")))(), b = await cv.boundingBox();
    for (let row = 0; row < 2; row++) for (let g = 0; g < 3; g++) { const x = b.x + b.width / 2 + g * 40, y = b.y + 200 + row * 70; await benFix.mouse.move(x + 12, y); await benFix.mouse.down(); await benFix.mouse.move(x + 12, y + 15, { steps: 3 }); await benFix.mouse.move(x + 12, y + 30, { steps: 3 }); await benFix.mouse.up(); } }
  if (await benFix.$(".pachoice")) await pick(benFix, it2, true); else { await benFix.fill(".dform input", String(it2.a)); await benFix.click(".dform button[type=submit]"); }
  await benFix.waitForSelector(".dfb", { timeout: 10000 });
  check(/Redone/.test(await benFix.textContent(".dfb")), "Ben redoes it: Redone (" + norm(await benFix.textContent(".dfb")).slice(0, 60) + ")");
  await benFix.screenshot({ path: OUT + "/test-5-redone.png" });
  await t.waitForTimeout(7000);
  const hist2 = norm(await t.textContent(".spDlg[open] .spSb").catch(() => ""));
  check(/✓ Redone/.test(hist2), "teacher row says redone");
  const g1 = (await t.textContent("tr:has(td.asNm:has-text('Ben S.')) td.asG").catch(() => "")).trim();
  check(parseFloat(g1) >= parseFloat(g0), "Ben's corrections grade didn't drop (" + g0 + " -> " + g1 + ")");
  await t.screenshot({ path: OUT + "/test-6-teacher-sendback.png", fullPage: true });
}
// ---- the same on a question Ben has finished: it opens a new problem, a wrong try costs nothing ----
{
  const fixDef = await get("teacher/" + uid + "/asg/a_" + fix.id), k2 = ((fixDef.fix.who || {})["5th|#1"] || { q: [kf] }).q[0];
  const norm = (x) => String(x || "").replace(/\s+/g, " ");
  let row = 0;
  const work = async () => { const cv = await (async () => (await benFix.$(".dpad")) || (await benFix.$("canvas")))(), b = await cv.boundingBox(); row = (row + 2) % 6;
    for (let r2 = 0; r2 < 2; r2++) for (let g = 0; g < 3; g++) { const x = b.x + b.width / 2 + g * 40, y = b.y + 40 + r2 * 70; await benFix.mouse.move(x + 12, y); await benFix.mouse.down(); await benFix.mouse.move(x + 12, y + 15, { steps: 3 }); await benFix.mouse.move(x + 12, y + 30, { steps: 3 }); await benFix.mouse.up(); } };
  const answer = async (right) => { await benFix.waitForSelector(".dq[data-i]"); const it = C.itemAt(fixDef.skills[k2], +(await benFix.getAttribute(".dq", "data-i")));
    await work(); if (await benFix.$(".pachoice")) await pick(benFix, it, right); else { await benFix.fill(".dform input", right ? String(it.a) : "999999"); await benFix.click(".dform button[type=submit]"); }
    await benFix.waitForSelector(".dfb", { timeout: 10000 }).catch(async (e) => { await benFix.screenshot({ path: OUT + "/stuck.png", fullPage: true }); console.log("STUCK: box=" + (it.b || C.boxOf(it)) + " a=" + it.a + " err=" + norm(await benFix.textContent(".pnote.err").catch(() => ""))); throw e; }); };
  // finish the question (4 right in all)
  for (let n = 0; n < 6; n++) {
    const nx = benFix.locator(".prow button:has-text('Next problem')"); if (await nx.count()) await nx.click(); else break;
    await answer(true); if (await benFix.locator(".prow button:has-text('Skill done')").count()) break;
  }
  check((await benFix.locator(".prow button:has-text('Skill done')").count()) === 1, "Ben finishes the question");
  await benFix.click(".prow button:has-text('Skill done')"); await benFix.waitForTimeout(800);
  await t.waitForTimeout(6000);
  const g0 = (await t.textContent("tr:has(td.asNm:has-text('Ben S.')) td.asG").catch(() => "")).trim();
  await t.click(".spDlg[open] button:has-text('Send back again')"); await t.click(".asSbForm button[type=submit]"); await t.waitForTimeout(1500);
  check(/↩ Sent back .*waiting for Ben/.test(norm(await t.textContent(".spDlg[open] .spSb"))), "sent back again after he finished it (default note)");
  await benFix.waitForTimeout(1500);
  await benFix.click(".dskill.sback"); await benFix.waitForSelector(".dsbnote", { timeout: 10000 });
  check(!!(await benFix.$(".dq[data-i]")) && !/You've mastered this one/.test(await benFix.textContent("main")), "a finished question that was sent back opens a new problem");
  check(/Show every step on its own line/.test(await benFix.textContent(".dsbnote")), "the default note shows");
  await answer(false);
  for (let n = 0; n < 2 && /Try again/.test(await benFix.textContent(".dfb")); n++) await answer(false);
  const fb = norm(await benFix.textContent(".prow, .dfb"));
  check(!/Skill done/.test(fb) && (await benFix.locator(".prow button:has-text('Next problem')").count()) === 1, "a wrong redo try: no 'Skill done', a new problem instead (" + fb.slice(0, 80) + ")");
  await t.waitForTimeout(6000);
  const g1 = (await t.textContent("tr:has(td.asNm:has-text('Ben S.')) td.asG").catch(() => "")).trim();
  check(g1 === g0 && /waiting/.test(norm(await t.textContent(".spDlg[open] .spSb"))), "wrong redo tries don't lower his grade (" + g0 + " -> " + g1 + "), still waiting");
  await benFix.click(".prow button:has-text('Next problem')"); await answer(true);
  check(/Redone/.test(await benFix.textContent(".dfb")) && (await benFix.locator(".prow button:has-text('Back to skills')").count()) === 1, "the redo clears it: Redone, Back to skills");
  await t.waitForTimeout(6000);
  const g2 = (await t.textContent("tr:has(td.asNm:has-text('Ben S.')) td.asG").catch(() => "")).trim();
  check(g2 === g0 && /✓ Redone/.test(norm(await t.textContent(".spDlg[open] .spSb"))), "teacher sees it redone, grade " + g2);
  await benFix.click(".prow button:has-text('Back to skills')"); await benFix.waitForTimeout(600);
  check(!(await benFix.$(".dskill.sback")) && !/sent a question back/.test(await benFix.textContent("body")), "Ben's list is back to normal");
}
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("fresh numbers test e2e passed");

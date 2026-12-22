// Test -> corrections, end to end on the Firebase emulators (Dec 10, the test-corrections audit, batches 1-3).
// Made-up students (Ava R., Ben S., Cal T.) in 5th period. Checks: turn-in lock (#1), corrections wait for results (#2),
// held answers (#3), hand-set scores reach corrections (#4), confirmed turn-in (#5), corrections on another Chromebook
// (#7), show-work on Turn in (#11), corrections question numbers (#12).
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0),
// PLAYWRIGHT (path to the playwright package).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/fix-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2];
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], say = (m) => console.log("• " + m);
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag) {
  const c = await browser.newContext({ viewport: vp || { width: 1366, height: 900 } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
  p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p); return p;
}
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const get = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 400)); } return null; };
// Dec 11 (audit #1, Option B): this suite opens the same student on a second Chromebook on purpose. A name on two
// Chromebooks waits for the teacher, so here the teacher says "Both are <name>" for every such name (as Eddie would);
// tools/assign/samename-e2e.mjs checks the buttons themselves.
const SN = await import("../../js/sameName.js");
const enc = (v) => typeof v === "number" ? { integerValue: String(v) } : typeof v === "string" ? { stringValue: v } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
async function sameStudent(tuid) {
    const idx = ((await get("teacher/" + tuid + "/asg/index")) || {}).list || [];
    for (const m of idx) { if (!m || !m.code || !SN.gated(m)) continue;
        const pub = await get("asg/" + m.code); if (!pub) continue;
        const j = await fetch(EMU + "/asg/" + m.code + "/p?pageSize=300", { headers: H }).then((r) => r.json());
        const ents = (j.documents || []).map((d) => ({ id: d.name.split("/").pop(), data: unv({ mapValue: { fields: d.fields } }) }));
        const dp = "teacher/" + tuid + "/codes/a_" + m.id, dec = (await get(dp)) || {}, d = Object.assign({}, dec.d);
        SN.waitingNames({ type: m.type }, ents, pub.names || {}, dec).forEach((w) => Object.assign(d, SN.pickWrites(w, null)));
        if (Object.keys(d).length > Object.keys(dec.d || {}).length) await fetch(EMU + "/" + dp + "?updateMask.fieldPaths=d", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { d: enc(d) } }) });
    }
}
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
// Dec 11 (panel Phase 2): a student's results open in the panel (js/asgPanel.js); this reads every question or skill in it
async function panelAll(p) {
    await p.waitForSelector(".spDlg[open]", { timeout: 10000 }).catch(() => {});
    const n = await p.$$eval(".spDlg[open] .spRi", (x) => x.length).catch(() => 0), out = [];
    for (let i = 0; i < Math.max(1, n); i++) { if (n) { await p.click(".spDlg[open] .spRi >> nth=" + i); await p.waitForTimeout(250); } out.push(await p.$eval(".spDlg[open]", (d) => ({ t: d.querySelector(".spDetail, .spBody").textContent, tries: d.querySelectorAll(".spDetail .spTry, .spBody .spTry").length, qs: [...d.querySelectorAll(".spDetail .spQText, .spBody .spQText")].map((x) => x.textContent), fig: !!d.querySelector(".spDetail svg.fig, .spDetail svg.fig-graph, .spBody svg.fig"), count: !!d.querySelector(".spDetail button.btn:not(.spWork)") && [...d.querySelectorAll(".spDetail button")].some((b) => b.textContent.trim() === "Count it") }))); }
    return out;
}
// teacher
const t = await ctx(null, "teacher");
const email = "fix" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "fx" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
  await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
  return cr.user.uid;
}, email);
async function build(shownNone, keepWork) {
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);
await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')");   // Dec 11: the list has its own New button; the builder opens on Skills await t.waitForTimeout(500);
await t.selectOption(".asWho select", "7th").catch((e) => say("class select: " + e.message.split("\n")[0]));
await t.click(".asKind:has-text('Test')"); await t.waitForTimeout(400);
const fixBox = t.locator("label:has-text('Corrections ready') input"); if (await fixBox.count() && !(await fixBox.isChecked())) await fixBox.check();
const work = t.locator("label:has-text('show their work') input"); if (await work.count() && await work.isChecked() !== !!keepWork) { if (keepWork) await work.check(); else await work.uncheck(); }
if (shownNone) { const sel = t.locator("label:has-text('Results shown') select").first(); say("results-shown select: " + (await sel.count())); const opts = await sel.locator("option").evaluateAll((o) => o.map((x) => x.value + "=" + x.textContent)); say("options " + opts.join(" | ")); await sel.selectOption("none"); await t.waitForTimeout(300); }
for (const s of shownNone ? ["7.6"] : ["7.4", "7.5"]) { await t.waitForSelector(".asBRight .asStd:has-text('" + s + "') button:has-text('Add')", { timeout: 20000 }); await t.click(".asBRight .asStd:has-text('" + s + "') button:has-text('Add')"); await t.waitForTimeout(300); }
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(3000);
const idx = (await get("teacher/" + uid + "/asg/index")).list;
const testE = idx.filter((x) => x.type === "test").sort((a, b) => (b.at || 0) - (a.at || 0)).find((x) => !BUILT.has(x.id)), fixE = idx.find((x) => x.type === "fix" && !BUILT.has(x.id));
BUILT.add(testE.id); if (fixE) BUILT.add(fixE.id);
const def = await get("teacher/" + uid + "/asg/a_" + testE.id);
say("built test " + testE.code + ": shown " + def.opts.shown + ", fixCode " + def.fixCode + ", due " + def.due + ", skills " + def.skills.map((x) => x.std).join(","));
return { testE, fixE, def };
}
const BUILT = new Set();
// students
async function student(name, code) { const s = await ctx({ width: 1280, height: 800 }, name); await goDo(s, BASE, code); await s.waitForSelector(".pname", { timeout: 30000 }).catch(async (e) => { console.log("DBG body: " + (await s.textContent("body")).replace(/\s+/g, " ").slice(0, 400) + " | " + logs.slice(-5).join(" | ")); throw e; }); await s.click(".pname:has-text('" + name + "')"); await s.waitForTimeout(1200); await sameStudent(uid); return s; }
async function goTo(s, k) { const n = (await s.$$(".dnq, .drvq")).length; for (let j = 0; j < Math.max(n, 1); j++) { if (n) await pickQ(s, j); await s.waitForSelector(".dq[data-k]"); if (+(await s.getAttribute(".dq", "data-k")) === k) return; } throw new Error("question " + k + " not found"); }
async function answer(s, it, right) {
  const want = right ? it.a : (it.ch || []).find((c) => c !== it.a);
  // a mixed-number or fraction key like "−1{1/4}" goes in the whole / top / bottom boxes (Dec 10: the plain fill typed it as text)
  const mx = right && /^([−-]?)(?:(\d+))?\{(\d+)\/(\d+)\}(?:\s*[a-z].*)?$/i.exec(String(it.a).trim());
  if ((await s.$$(".pachoice")).length) await s.click(".pachoice >> nth=" + it.ch.indexOf(want));
  else if (mx && await s.$(".dform input[aria-label='Top number (numerator)']:visible")) {
    if (mx[1]) await s.click(".dform .pasign"); if (mx[2]) await s.fill(".dform input[aria-label='Whole number']", mx[2]);
    await s.fill(".dform input[aria-label='Top number (numerator)']", mx[3]); await s.fill(".dform input[aria-label='Bottom number (denominator)']", mx[4]);
  } else if (!right && await s.$(".dform input[aria-label='Top number (numerator)']:visible")) {   // a wrong answer in a fraction box: both boxes, or the page asks for them first
    await s.fill(".dform input[aria-label='Top number (numerator)']", "999"); await s.fill(".dform input[aria-label='Bottom number (denominator)']", "7");
  } else await s.fill(".dform input", right ? String(it.a) : "999999");
  await s.click(".dform button[type=submit]"); await s.waitForTimeout(400);
}
async function take(s, def, rights, turn) {
  await s.waitForSelector(".dq[data-k]", { timeout: 20000 });
  for (let k = 0; k < rights.length; k++) { if (rights[k] == null) continue; await goTo(s, k); const i = +(await s.getAttribute(".dq", "data-i")); await answer(s, C.itemAt(def.skills[k], i), rights[k]); }
  if (turn) { await s.click(".dfturn"); await s.waitForSelector("text=Turned in", { timeout: 15000 }); }
}
// Dec 10 (#15): pen helpers. A line of handwriting-like glyphs (short strokes about 30 px tall), a scribble, nothing else.
async function pen(s, pts) { await s.mouse.move(pts[0][0], pts[0][1]); await s.mouse.down(); for (const [x, y] of pts.slice(1)) await s.mouse.move(x, y, { steps: 3 }); await s.mouse.up(); }
// Dec 11: pens draw from the middle of the board; the problem card floats over its top-left (whiteboard first).
// The board (.dpad), not its canvas: the paper can be bigger than the board (zoom out, move the page).
const board = async (s) => (await s.$(".dpad")) || (await s.$("canvas"));
async function writeLine(s, row, n) {
  const cv = await board(s), b = await cv.boundingBox(), y = b.y + 40 + row * 70;
  for (let g = 0; g < n; g++) { const x = b.x + b.width / 2 + g * 40; if (g % 2) await pen(s, [[x, y], [x + 12, y + 15], [x + 24, y + 30]]); else await pen(s, [[x + 12, y], [x + 12, y + 15], [x + 12, y + 30]]); }
  await s.waitForTimeout(250);
}
async function scribble(s) {
  const cv = await board(s), b = await cv.boundingBox(), pts = [];
  for (let z = 0; z < 40; z++) pts.push([b.x + b.width / 2 + (z % 2) * 90, b.y + 60 + (z % 3) * 12]);
  await pen(s, pts); await s.waitForTimeout(250);
}
const idOf = async (code, ni, done) => { const L = await fetch(EMU + "/asg/" + code + "/p", { headers: H }).then((r) => r.json()); const d = (L.documents || []).find((d) => { const v = unv({ mapValue: { fields: d.fields } }); return v.ni === ni && (done == null || !!v.done === done); }); return d ? d.name.split("/").pop() : ""; };
const entries = async (code) => { const L = await fetch(EMU + "/asg/" + code + "/p", { headers: H }).then((r) => r.json()); return (L.documents || []).map((d) => unv({ mapValue: { fields: d.fields } })); };
const CHECK = []; const ok = (name, pass, info) => { CHECK.push((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); say((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); };

// ---- Test 1: default settings (score at turn-in, answers held: no due date, so until closed) ----
const T1 = await build(false);
const ava = await student("Ava R.", T1.testE.code); await take(ava, T1.def, [true, true], true);
ok("#5 turn-in shows Turned in after the save", /Turned in/.test(await txt(ava, "body")));
// Ava's second device after turn-in: changes question 2 to a wrong answer
{ const e0 = (await entries(T1.testE.code))[0]; say("Ava device 1 answers: " + Object.entries(e0.ans).map(([k, a]) => { const it = C.itemAt(T1.def.skills[k], a.i); return "q" + k + " y=" + a.y + " key=" + JSON.stringify(it && it.a) + " box=" + C.boxOf(it) + " ch=" + JSON.stringify(it && it.ch) + " right=" + C.isRight(it, a.y); }).join(" | ")); }
const ava2 = await student("Ava R.", T1.testE.code); await ava2.waitForTimeout(800); await take(ava2, T1.def, [null, false], false); await ava2.waitForTimeout(1500);
say("Ava device-2 entries: " + JSON.stringify((await entries(T1.testE.code)).filter((e) => e.ni === 0).map((e) => ({ done: e.done, sub: e.sub, ans: e.ans }))));
const ben = await student("Ben S.", T1.testE.code); await take(ben, T1.def, [false, true], true);
await t.waitForTimeout(9000);
const ra = await get("asg/" + T1.testE.code + "/r/" + (await idOf(T1.testE.code, 0, true)));
ok("#1 second device after turn-in doesn't change Ava's score", ra && ra.pts === ra.of, ra ? ra.pts + " of " + ra.of : "no result doc");
const benBody = await txt(ben, "body"); say("Ben after turn-in: " + benBody.slice(0, 300));
const sc = ben.locator("button:has-text('Start corrections')"); ok("Ben gets Start corrections (shown at completion)", (await sc.count()) === 1);
if (await sc.count()) {
  await sc.click(); await ben.waitForTimeout(2500);
  const st = ben.locator("button:has-text('Start')").first(); if (!(await ben.$(".dq[data-i]")) && !(await ben.$(".dwhy")) && await st.count()) { await st.click(); await ben.waitForTimeout(700); }
  // ---- #15: "What went wrong?" comes first ----
  await ben.waitForSelector(".dwhy", { timeout: 10000 }).catch(() => {});
  const w0 = await txt(ben, "body");
  ok("#15 corrections start with What went wrong?", /What went wrong\?/.test(w0) && !(await ben.$(".dq[data-i]")), w0.slice(0, 200));
  ok("#15 it shows Ben's test answer (or that he left it blank)", /Your answer on the test: \S|You left this one blank/.test(w0), (w0.match(/(Your answer on the test[^\n]{0,40}|You left[^\n]{0,40}|Look back[^\n]{0,40})/) || [""])[0]);
  await ben.screenshot({ path: OUT + "/why-card.png", fullPage: true });
  { const vp = ben.viewportSize(); await ben.setViewportSize({ width: 390, height: 844 }); await ben.waitForTimeout(300);
    ok("#15 the card fits a phone (no sideways scroll)", await ben.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await ben.screenshot({ path: OUT + "/why-card-phone.png", fullPage: true }); await ben.setViewportSize(vp); await ben.waitForTimeout(300); }
  await ben.click(".dwhyf button[type=submit]"); await ben.waitForTimeout(300);
  ok("#15 a reason is required", /Pick what went wrong first/.test(await txt(ben, "body")));
  await ben.click(".dwhyo:has-text('I mixed up a sign')"); await ben.fill(".dwhyt input", "check"); await ben.click(".dwhyf button[type=submit]"); await ben.waitForTimeout(300);
  ok("#15 the sentence needs 4 words", /at least 4 words/.test(await txt(ben, "body")) && (await ben.isChecked(".dwhyo:has-text('I mixed up a sign') input")), "reason kept after the error");
  await ben.fill(".dwhyt input", "check each sign before I combine"); await ben.click(".dwhyf button[type=submit]");
  await ben.waitForSelector(".dq[data-i]", { timeout: 10000 }).catch(() => {});
  ok("#15 after saving, the problem opens", !!(await ben.$(".dq[data-i]")) && !(await ben.$(".dwhy")));
  await ben.waitForTimeout(1500);
  { const fe = (await entries(T1.def.fixCode)).find((e) => e.ni === 1) || {}; const wk = Object.keys(fe.ans || {}).find((x) => /^w\d+$/.test(x)), wv = wk ? fe.ans[wk] : null;
    ok("#15 the reason is saved in Ben's entry", !!(wv && wv.c === "sign" && /check each sign/.test(wv.t)), JSON.stringify(fe.ans || {}).slice(0, 160)); }
  const fdef = await get("teacher/" + uid + "/asg/a_" + T1.fixE.id);
  // ---- #15: real work on the pad ----
  {
    const k = +(await ben.getAttribute(".dq", "data-k")), i = +(await ben.getAttribute(".dq", "data-i")), it = C.itemAt(fdef.skills[k] || T1.def.skills[k], i);
    await scribble(ben); await answer(ben, it, false);
    const e1 = await txt(ben, "body"); ok("#15 a scribble doesn't count", /looks like a scribble/.test(e1) && !(await ben.$(".dfb")), (e1.match(/[^.]*scribble[^.]*\./) || [""])[0]);
    await writeLine(ben, 1, 7); await ben.click(".dform button[type=submit]"); await ben.waitForTimeout(400);
    const e2 = await txt(ben, "body"); ok("#15 work on one line is sent back once", /separate lines/.test(e2) && /tap Check again/.test(e2) && !(await ben.$(".dfb")));
    await ben.click(".dform button[type=submit]"); await ben.waitForTimeout(600);
    ok("#15 second tap lets one-line work through", !!(await ben.$(".dfb")), (await txt(ben, ".dfb, .pnote.err")).slice(0, 120));
    await ben.waitForTimeout(1500);
    const fe = (await entries(T1.def.fixCode)).find((e) => e.ni === 1) || {}, last = (fe.lg || []).slice(-1)[0] || {};
    ok("#15 the try is flagged for the teacher (wv, lines, marks)", last.wv === 1 && last.wr === 1 && last.wm >= 6, JSON.stringify(last));
    ok("#15 the scribble and the first one-line tap made no tries", (fe.lg || []).length === 1, "tries " + (fe.lg || []).length);
    // the next try (or the next problem): two short lines of real work go through on the first tap
    const nx = ben.locator("button:has-text('Next problem')"); if (await nx.count()) { await nx.click(); await ben.waitForSelector(".dform", { timeout: 10000 }).catch(() => {}); }
    const k2 = +(await ben.getAttribute(".dq", "data-k")), i2 = +(await ben.getAttribute(".dq", "data-i")), it2 = C.itemAt(fdef.skills[k2] || T1.def.skills[k2], i2);
    await writeLine(ben, 0, 3); await writeLine(ben, 1, 3); await answer(ben, it2, false); await ben.waitForTimeout(500);
    ok("#15 two lines of real work go through on the first tap", !!(await ben.$(".dfb")) && !/scribble|separate lines|Show more/.test(await txt(ben, "body")), (await txt(ben, ".dfb, .pnote.err")).slice(0, 100));
  }
  ok("#3 no 'Still stuck?' while answers are held", (await ben.locator("button:has-text('Still stuck?')").count()) === 0);
  ok("#3 no 'See an example' while answers are held", (await ben.locator("button:has-text('See an example')").count()) === 0);
  // miss the first problem until the tries run out
  for (let n = 0; n < 3; n++) {
    await ben.waitForSelector(".dq[data-i]", { timeout: 10000 }).catch(() => {}); const q = await ben.$(".dq[data-i]"); if (!q) break;
    { const fb0 = await txt(ben, ".dfb"); if (/Not this time|That one's done/.test(fb0)) { ok("#3 out of tries shows no steps or answer while held", /Not this time/.test(fb0) && !/Answer:/.test(fb0) && !(await ben.$(".dfb .dsteps")), fb0.slice(0, 120)); await ben.screenshot({ path: OUT + "/held-out.png", fullPage: true }); break; } }
    const k = +(await ben.getAttribute(".dq", "data-k")), i = +(await ben.getAttribute(".dq", "data-i")), it = C.itemAt(fdef.skills[k] || T1.def.skills[k], i);
    if (await ben.$("canvas")) await writeLine(ben, 2 + n, 3);   // a new line of work each try (#15: lines add up on the same problem)
    await answer(ben, it, false); await ben.waitForTimeout(500);
    const fb = await txt(ben, ".dfb"); say("  wrong try " + (n + 1) + ": " + fb.slice(0, 160) + (fb ? "" : " | page: " + (await txt(ben, ".pcard, body")).slice(0, 260)));
    if (/Not this time|That one's done/.test(fb)) { ok("#3 out of tries shows no steps or answer while held", /Not this time/.test(fb) && !/Answer:/.test(fb) && !(await ben.$(".dfb .dsteps")), fb.slice(0, 120)); await ben.screenshot({ path: OUT + "/held-out.png", fullPage: true }); break; }
  }
}
// teacher table flag
await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
await t.click(".asCard:has-text('7.4, 7.5 test'):not(:has-text('corrections')), a:text-is('7.4, 7.5 test'), button:text-is('7.4, 7.5 test')").catch((e) => say("open test: " + e.message.split("\n")[0])); await t.waitForTimeout(3000);
const tt = await txt(t, "#out"); say("teacher table: " + tt.slice(300, 1400));
ok("#1 heatmap flag", /Ava R\. 100% ⚑ 1 not counted/.test(tt));
await t.click("button:has-text('Students')").catch((e) => say("students tab: " + e.message.split("\n")[0])); await t.waitForTimeout(800);
const st2 = await txt(t, "#out"); ok("#1 Students tab flag", /2 devices · 1 change after turn-in not counted/.test(st2), (st2.match(/Ava R\.[^%]{0,120}/) || [""])[0]);
ok("Ava 100% on the teacher table", /Ava R\.[^%]*100%/.test(tt));
await t.screenshot({ path: OUT + "/teacher-flag.png", fullPage: true });
// ---- #15: the teacher sees what went wrong and the work notes ----
{
  await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
  await t.click(".asCard:has-text('7.4, 7.5 test corrections')").catch((e) => say("open corrections: " + e.message.split("\n")[0])); await t.waitForTimeout(3000);
  const wp = await txt(t, ".asWhyP"); ok("#15 corrections results show What went wrong", /1 student explained/.test(wp), wp.slice(0, 120));
  await t.click(".asWhyP summary").catch(() => {}); await t.waitForTimeout(300);
  const wp2 = await txt(t, ".asWhyP"); ok("#15 the tally and Ben's sentence", /I mixed up a sign · 1/.test(wp2) && /Ben S\.: I mixed up a sign\. Next time I will check each sign before I combine/.test(wp2), wp2.slice(0, 220));
  await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(800);
  await t.click("tr:has(td.asNm:has-text('Ben S.'))").catch((e) => say("Ben row: " + e.message.split("\n")[0])); await t.waitForTimeout(800);
  const h = (await panelAll(t)).map((x) => x.t).join(" ").replace(/\s+/g, " "); ok("#15 Ben's attempts show the work note and flag", /⚑ work: 1 line · \d+ marks · let through on one line/.test(h) && /work: 2 lines/.test(h), (h.match(/work:[^\n]{0,60}/g) || []).join(" | "));
  ok("#15 Ben's reason is on his attempts", /I mixed up a sign/.test(h) && /Next time I will check each sign/.test(h));
  await t.screenshot({ path: OUT + "/teacher-why.png" });
  await t.keyboard.press("Escape"); await t.waitForTimeout(300);
}

// ---- Batch 3 #12: the corrections say the number the question had on Ben's test ----
{
  const benId = await idOf(T1.testE.code, 1, true), fr = await get("asg/" + T1.def.fixCode + "/r/" + benId);
  const order = C.testOrder(T1.def.skills.length, C.seedOf(T1.testE.code, "5th", "#1"), Object.assign({}, C.DEFAULTS, T1.def.opts).shuffle);
  const want = (fr.q || []).map((k) => order.indexOf(k) + 1);
  ok("#12 corrections doc carries the test's question numbers", JSON.stringify(fr.n) === JSON.stringify(want), "n=" + JSON.stringify(fr.n) + " want " + JSON.stringify(want) + " q=" + JSON.stringify(fr.q));
  const back = ben.locator("button:has-text('Skills')"); if (await back.count()) { await back.first().click(); await ben.waitForTimeout(600); }
  const list = await txt(ben, "body"); ok("#12 Ben's corrections list says Question " + want[0], list.includes("Question " + want[0]), list.slice(0, 160));
}
// ---- Batch 3 #7: Ben opens his corrections on a different Chromebook ----
{
  const ben2 = await student("Ben S.", T1.def.fixCode); await t.waitForTimeout(9000); await ben2.waitForTimeout(500);
  const b2 = await txt(ben2, "body"); ok("#7 corrections open on a second Chromebook", /Question \d/.test(b2) && !/open when your teacher|aren.t on this Chromebook/.test(b2), b2.slice(0, 160));
  const testPage = await student("Ben S.", T1.testE.code); await testPage.waitForTimeout(1500);
  ok("#7 the test page offers 'Go to your corrections'", (await testPage.locator("button:has-text('Go to your corrections')").count()) === 1);
}
// ---- Batch 2 #4: full credit by hand on Ben's missed question reaches his corrections ----
{
  const path = "teacher/" + uid + "/asg/a_" + T1.testE.id;
  const r = await fetch(EMU + "/" + path + "?updateMask.fieldPaths=ov", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { ov: { mapValue: { fields: { "5th|#1": { mapValue: { fields: { "0": { integerValue: "10" } } } } } } } } }) });
  say("set ov: " + r.status);
  await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
  await t.click(".asCard:has-text('7.4, 7.5 test'):not(:has-text('corrections')), a:text-is('7.4, 7.5 test'), button:text-is('7.4, 7.5 test')").catch(() => {}); await t.waitForTimeout(9000);
  const benId = await idOf(T1.testE.code, 1, true), fr = await get("asg/" + T1.def.fixCode + "/r/" + benId), fd = await get(path.replace(T1.testE.id, T1.fixE.id));
  ok("#4 Ben's corrections list is empty after full credit by hand", fr && Array.isArray(fr.q) && fr.q.length === 0, "doc q=" + JSON.stringify(fr && fr.q) + ", who=" + JSON.stringify(((fd.fix || {}).who || {})["5th|#1"] || null));
  await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(800);
  const g3 = await txt(t, "tr:has(td.asNm:has-text('Ben S.')) td.asG"); ok("#4 Ben shows 100% on the teacher table", /^100%/.test(g3), "grade cell: " + g3);
  await goDo(ben, BASE, T1.testE.code).catch(() => {}); await ben.waitForTimeout(4000);
  ok("#4 Ben's page says nothing to correct", /Nothing to correct/.test(await txt(ben, "body")), (await txt(ben, "body")).slice(0, 200));
}
// ---- Test 2: Results shown "none" ----
const T2 = await build(true, true);
const cal = await student("Cal T.", T2.testE.code); await cal.waitForSelector(".dq[data-k]", { timeout: 20000 });
{ // #11: an answer typed with no work shown can't slip in through Turn in
  const i = +(await cal.getAttribute(".dq", "data-i")), it = C.itemAt(T2.def.skills[0], i), want = (it.ch || []).find((c) => c !== it.a);
  const frac = !(await cal.$$(".pachoice")).length && await cal.$(".dform input[aria-label='Top number (numerator)']:visible");
  if (frac) {   // Dec 10 audit: a half-filled fraction stops Turn in (it was dropped and the test turned in with it blank)
    await cal.fill(".dform input[aria-label='Top number (numerator)']", "999"); await cal.click(".dfturn"); await cal.waitForTimeout(800);
    const h = await txt(cal, "body"); ok("audit: Turn in with a half-filled fraction asks for both boxes", /top and the bottom/i.test(h) && !/Turning it in|Turned in/.test(h), h.slice(0, 160));
    await cal.fill(".dform input[aria-label='Bottom number (denominator)']", "7");
  } else if ((await cal.$$(".pachoice")).length) await cal.click(".pachoice >> nth=" + it.ch.indexOf(want)); else await cal.fill(".dform input", "999999");
  await cal.click(".dfturn"); await cal.waitForTimeout(800);
  const e = await txt(cal, "body"); ok("#11 Turn in asks for work first", /Show your thinking on the pad first/.test(e) && !/Turning it in|Turned in/.test(e), e.slice(0, 160));
  const cv = await board(cal); const bx = await cv.boundingBox(); await cal.mouse.move(bx.x + bx.width / 2, bx.y + 60); await cal.mouse.down(); for (let z = 1; z <= 12; z++) await cal.mouse.move(bx.x + bx.width / 2 + z * 15, bx.y + 60 + (z % 3) * 12); await cal.mouse.up(); await cal.waitForTimeout(300);
  await cal.click(".dform button[type=submit]"); await cal.waitForTimeout(600);
}
// turn in while offline: pending, then slow, then goes through when back online
await cal.context().setOffline(true);
await cal.click(".dfturn"); await cal.waitForTimeout(1000);
const p1 = await txt(cal, "body"); ok("#5 pending text while sending", /Turning it in/.test(p1) && !/Turned in\./.test(p1), p1.slice(0, 120));
await cal.waitForTimeout(8500);
const p2 = await txt(cal, "body"); ok("#5 slow text after 8 s", /Still turning it in/.test(p2), p2.slice(0, 160));
await cal.screenshot({ path: OUT + "/cal-slow.png", fullPage: true });
await cal.context().setOffline(false);
await cal.waitForSelector("text=Turned in", { timeout: 30000 }).then(() => ok("#5 goes through when the Wi-Fi is back", true)).catch(() => ok("#5 goes through when the Wi-Fi is back", false));
await t.waitForTimeout(9000); await cal.waitForTimeout(500);
const cb = await txt(cal, "body"); say("Cal after turn-in: " + cb.slice(0, 300));
ok("#2 corrections wait for the results (shown none)", /open when your teacher shares your test results/.test(cb) && !(await cal.locator("button:has-text('Start corrections')").count()));
const calUid = await idOf(T2.testE.code, 2);
ok("#2 no corrections doc written for Cal yet", !(await get("asg/" + T2.def.fixCode + "/r/" + calUid)));
await cal.screenshot({ path: OUT + "/cal-wait.png", fullPage: true });
// ---- #8: a Chromebook clock set back 2 days: the answer still carries the server's time ----
{
  const back = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await back.addInitScript(() => { const real = Date.now.bind(Date), off = -2 * 864e5; Date.now = () => real() + off; });
  await back.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await back.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  const cb = await back.newPage(); cb.on("pageerror", (e) => logs.push("clock pageerror: " + e.message)); cb.on("dialog", (d) => d.accept()); okAsk(cb); quietHub(cb);
  await goDo(cb, BASE, T1.testE.code); await cb.waitForSelector(".pname", { timeout: 30000 }); await cb.click(".pname:has-text('Cal T.')");
  await cb.waitForSelector(".dq[data-k]", { timeout: 20000 }); await cb.waitForTimeout(1500); await cb.waitForSelector(".dq[data-k]", { timeout: 20000 });   // past the moment it checks her other Chromebooks
  const k = +(await cb.getAttribute(".dq", "data-k")), i = +(await cb.getAttribute(".dq", "data-i"));
  await answer(cb, C.itemAt(T1.def.skills[k], i), true); await cb.waitForTimeout(2500);
  const L = await fetch(EMU + "/asg/" + T1.testE.code + "/p", { headers: H }).then((r) => r.json());
  const d = (L.documents || []).map((x) => x.fields).find((f) => f.ni && +f.ni.integerValue === 2);
  const a = d && d.ans && d.ans.mapValue.fields[String(k)] && d.ans.mapValue.fields[String(k)].mapValue.fields;
  const dev = a ? +a.at.integerValue : 0, st = a && a.st && a.st.timestampValue ? Date.parse(a.st.timestampValue) : 0, now = Date.now();
  ok("#8 answer carries the server time", st > 0 && Math.abs(st - now) < 120000, "server " + (st ? new Date(st).toISOString() : "none") + ", device " + (dev ? new Date(dev).toISOString() : "none"));
  ok("#8 the device time is the wrong clock (2 days back)", dev > 0 && now - dev > 1.9 * 864e5);
  ok("#8 ansTime uses the server time", C.ansTime({ at: dev, st: { seconds: Math.floor(st / 1000), nanoseconds: 0 } }) >= st - 1000);
  await back.close();
}
// ---- #9: live controls still drive a period (End -> "Class is over"); cross-period rules are in live.test.mjs ----
{
  await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
  await t.click(".asCardW:has-text('" + T2.testE.code + "') .asCard").catch((e) => say("open T2: " + e.message.split("\n")[0])); await t.waitForTimeout(2500);
  say("opened: " + (await txt(t, "#out h2, #out h1, .asDetHead")).slice(0, 80) + " | cards: " + (await t.$$eval(".asCard", (n) => n.map((x) => x.textContent.replace(/\s+/g, " ").slice(0, 40)))).join(" / "));
  const run = t.locator("button:has-text('Run live')"); ok("#9 live bar shows", (await run.count()) > 0);
  if (await run.count()) {
    await run.first().click(); await t.waitForTimeout(1500); await t.click(".asLive button:has-text('▶ Start')"); await t.waitForTimeout(1500); await t.click(".asLive button:has-text('■ End')"); await t.waitForTimeout(3000);
    say("live bar: " + (await txt(t, ".asLive")).slice(0, 200));
    const lv = await get("asg/" + T2.testE.code); ok("#9 public doc says ended for 5th", lv.live && lv.live.per === "5th" && lv.live.st === "end", JSON.stringify(lv.live));
    await cal.waitForTimeout(1500); ok("#9 Cal sees Class is over", /Class is over/.test(await txt(cal, "body")));
    await t.click("button:has-text('Turn off live')"); await t.waitForTimeout(3000);
    ok("#9 Turn off live clears it", !(await get("asg/" + T2.testE.code)).live);
  }
}
// ---- #10: classmates' scores leave the public doc ----
// A button-made corrections from before #10 (scores on its public doc) and a paper-test corrections, written straight
// into the emulator as the teacher; then the real Assign page moves the scores to each student's own doc.
{
  const names = { "5th": ["Ava R.", "Ben S.", "Cal T."] }, now = Date.now();
  const base = { cls: T1.def.cls, periods: ["5th"], skills: T1.def.skills, due: 0, status: "open", opened: now, at: now,
    opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW) };
  const oldFix = Object.assign({}, base, { id: "old10", code: "510510", title: "Old button corrections", type: "fix",
    fix: { who: { "5th|#0": { q: [0], i: [0], g: 0.5, of: 20, l: [10], n: [1] } }, test: T1.testE.id }, fixOf: T1.testE.id });
  const oldPub = C.publicDoc(oldFix, names, uid); oldPub.fix = JSON.parse(JSON.stringify(oldFix.fix));   // what the public doc held before #10
  const pap = Object.assign({}, base, { id: "pap10", code: "520520", title: "Paper corrections", type: "fix", fix: { who: {} },
    paper: { qs: [{ pts: 10, std: T1.def.skills[0].std }, { pts: 10, std: T1.def.skills[1].std }], le: "lost" } });
  const papPub = C.publicDoc(pap, names, uid);
  // Dec 11 (bonus Phase 2): a paper test with a 5-point bonus question (20 regular points + 5 bonus)
  const papBx = Object.assign({}, pap, { id: "papbx", code: "540540", title: "Bonus on paper",
    paper: { qs: [{ pts: 10, std: T1.def.skills[0].std }, { pts: 10, std: T1.def.skills[1].std }, { pts: 5, bx: 1 }], le: "lost" } });
  const papBxPub = C.publicDoc(papBx, names, uid);
  // Dec 11 (Eddie): a test for picked students (Ava and Cal) and corrections made before the fix, with no pick
  const pkTest = Object.assign({}, base, { id: "pk11", code: "550551", title: "Picked test", type: "test", pick: { "5th": [0, 2] } });
  const pkFix = Object.assign({}, base, { id: "pkfix", code: "550550", title: "Picked test corrections", type: "fix", fix: { who: {}, test: "pk11" }, fixOf: "pk11", priv: 1 });
  const pkFixPub = C.publicDoc(pkFix, names, uid);
  // Dec 10 audit #4: on the list, but their own doc hasn't reached this Chromebook (no teacher's page sends it here)
  const waitPub = C.publicDoc(Object.assign({}, oldFix, { id: "wait4", code: "530530", fix: { who: { "5th|#2": { q: [1], i: [0], n: [2], g: 0.5, of: 20, l: [10] } }, test: T1.testE.id, pv: { "5th|#2": 1 } } }), names, uid);
  await t.goto(BASE + "/__t.html?emu");
  await t.evaluate(async ({ uid, defs, pubs }) => {
    const { db } = await import("/js/firebase.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const ix = (await F.getDoc(F.doc(db, "teacher/" + uid + "/asg/index"))).data() || { list: [] };
    for (const d of defs) { await F.setDoc(F.doc(db, "teacher/" + uid + "/asg/a_" + d.id), d);
      ix.list = ix.list.filter((m) => m.id !== d.id).concat([{ id: d.id, title: d.title, type: d.type, cls: d.cls, periods: d.periods, code: d.code, status: d.status, at: d.at, due: 0, n: d.skills.length }]); }
    await F.setDoc(F.doc(db, "teacher/" + uid + "/asg/index"), { list: ix.list, at: Date.now() });
    for (const [code, pub] of pubs) await F.setDoc(F.doc(db, "asg/" + code), pub);
  }, { uid, defs: [oldFix, pap, papBx, pkTest, pkFix], pubs: [["510510", oldPub], ["520520", papPub], ["530530", waitPub], ["540540", papBxPub], ["550550", pkFixPub]] });
  ok("picked: before the fix, the old corrections list the whole class", JSON.stringify((await get("asg/550550")).names["5th"]) === JSON.stringify(["Ava R.", "Ben S.", "Cal T."]));
  ok("#10 setup: the old corrections' public doc has Ava's grade", ((await get("asg/510510")).fix.who["5th|#0"] || {}).g === 0.5);
  { const calW = await student("Cal T.", "530530"); await calW.waitForTimeout(1500);
    ok("audit #4: on the list without their own doc yet: 'getting your corrections ready', not 'nothing to correct'", /getting your corrections ready/.test(await txt(calW, "main")) && !/nothing to correct/i.test(await txt(calW, "main")), (await txt(calW, "main")).slice(0, 160));
    ok("audit #4: that public doc says nothing about which question", (await get("asg/530530")).fix.who["5th|#2"] === 1); await calW.close(); }
  // the students open them first (the teacher's page is closed)
  const ava10 = await student("Ava R.", "510510"); await ava10.waitForTimeout(1500);
  ok("#10 before the move, Ava still sees her test score (from the old public doc)", /Your test: 50%/.test(await txt(ava10, "body")), (await txt(ava10, ".dfixline")));
  const cal10 = await student("Cal T.", "520520"); await cal10.waitForTimeout(1500);
  ok("#10 paper: Cal is asked for his test numbers (no fix yet)", !!(await cal10.$(".dpaper input, form input")) && !/Your test:/.test(await txt(cal10, "body")), (await txt(cal10, "main")).slice(0, 120));
  { const ci = cal10.locator(".dpaper input"); await ci.nth(0).fill("15"); await ci.nth(1).fill("5"); await ci.nth(2).fill("0");
    await cal10.click(".dpaper button[type=submit]"); await cal10.waitForTimeout(1200); }
  ok("#10 paper: Cal's own numbers give 75%", /Your test: 75%/.test(await txt(cal10, "body")), await txt(cal10, ".dfixline"));
  { // bonus Phase 2: Ben lost 4 and 2, and 2 of the 5 bonus points: 20 − 6 + 3 = 17 → 85%
    const benB = await student("Ben S.", "540540"); await benB.waitForTimeout(1500); const bt = await txt(benB, "main");
    ok("bonus paper: Ben's form says out of 20, plus any bonus, and marks Question 3 Bonus", /out of 20, plus any bonus points/.test(bt) && /Question 3 · Bonus · 5 pts/.test(bt), bt.slice(0, 300));
    const bi = benB.locator(".dpaper input"); await bi.nth(0).fill("19"); await bi.nth(1).fill("4"); await bi.nth(2).fill("2"); await bi.nth(3).fill("2");
    await benB.click(".dpaper button[type=submit]"); await benB.waitForTimeout(800);
    ok("bonus paper: 19 doesn't add up (the numbers give 17)", /give a score of 17, not 19/.test(await txt(benB, "main")), (await txt(benB, "main")).slice(0, 300));
    ok("bonus paper: after 'doesn't add up' his numbers stay in the boxes", JSON.stringify(await bi.evaluateAll((l) => l.map((x) => x.value))) === JSON.stringify(["19", "4", "2", "2"]), JSON.stringify(await bi.evaluateAll((l) => l.map((x) => x.value))));
    await bi.nth(0).fill("17"); await benB.click(".dpaper button[type=submit]"); await benB.waitForTimeout(1500);
    ok("bonus paper: Ben's 17 of 20 gives 85%", /Your test: 85%/.test(await txt(benB, "body")), (await txt(benB, "main")).slice(0, 300));
    await benB.close(); }
  // the teacher opens Assign: the old corrections move
  await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 });
  { const t0 = Date.now(); let d = null; while (!(d && d.priv === 1) && Date.now() - t0 < 40000) { await t.waitForTimeout(500); d = await get("teacher/" + uid + "/asg/a_old10"); } console.log("• the move took", Math.round((Date.now() - t0) / 100) / 10, "s"); }   // Dec 22: a fixed 8 s was too short on a slow machine
  const avaId = await idOf("510510", 0), pub1 = await get("asg/510510"), r1 = await get("asg/510510/r/" + avaId), d1 = await get("teacher/" + uid + "/asg/a_old10");
  ok("#10 Ava's own doc has her test grade", !!(r1 && r1.g === 0.5 && r1.of === 20), JSON.stringify(r1));
  ok("#10 the public doc no longer has anyone's grade", !/"(g|of|l)":/.test(JSON.stringify(pub1.fix)), JSON.stringify(pub1.fix.who));
  // Dec 10 audit #4: her own doc carries which question she missed, and the public doc keeps only a 1 for her
  ok("audit #4: Ava's own doc has her list", !!(r1 && JSON.stringify([r1.q, r1.i, r1.n]) === JSON.stringify([[0], [0], [1]])), JSON.stringify(r1));
  ok("audit #4: the public doc no longer says which question Ava missed", pub1.fix.who["5th|#0"] === 1 && !("pv" in pub1.fix), JSON.stringify(pub1.fix));
  ok("#10 the move is marked done", d1 && d1.priv === 1);
  { const pf = await until(async () => { const x = await get("teacher/" + uid + "/asg/a_pkfix"); return x && x.pick ? x : null; }, 15000), pp = await get("asg/550550");
    ok("picked: the corrections now have the test's students", JSON.stringify(pf && pf.pick) === JSON.stringify({ "5th": [0, 2] }), JSON.stringify(pf && pf.pick));
    ok("picked: the corrections' join page lists only Ava and Cal", JSON.stringify(pp.names["5th"]) === JSON.stringify(["Ava R.", "", "Cal T."]), JSON.stringify(pp.names)); }
  await ava10.waitForTimeout(1000);
  ok("#10 Ava still sees her test score after the move", /Your test: 50%/.test(await txt(ava10, "body")), (await txt(ava10, ".dfixline")));
  const ava10b = await student("Ava R.", "510510"); await ava10b.waitForTimeout(9000);   // a fresh device: the open Assign page sends her doc
  ok("#10 a new Chromebook gets Ava's test score from her own doc", /Your test: 50%/.test(await txt(ava10b, "body")), (await txt(ava10b, ".dfixline")));
  ok("audit #4: Ava's new Chromebook lists the question she missed (from her own doc)", (await ava10b.$$(".dskill")).length === 1 && /Question 1/.test(await txt(ava10b, "main")), (await txt(ava10b, "main")).slice(0, 160));
  // paper: the teacher fixes Cal's numbers with the real form
  await t.click(".asCard:has-text('Paper corrections')"); await t.waitForTimeout(2500);
  await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(600);
  await t.click("tr:has(td.asNm:has-text('Cal T.'))").catch((e) => say("Cal row: " + e.message.split("\n")[0])); await t.waitForTimeout(800);
  const fins = t.locator(".asPaperFix input"); say("paper fix inputs: " + (await fins.count()));
  await fins.nth(0).fill("10"); await fins.nth(1).fill("10"); await fins.nth(2).fill("0");
  await t.click(".asPaperFix button:has-text('Save my fix')"); await t.waitForTimeout(2500);
  const calId = await idOf("520520", 2), pub2 = await get("asg/520520"), r2 = await get("asg/520520/r/" + calId), d2 = await get("teacher/" + uid + "/asg/a_pap10");
  ok("#10 paper: the teacher's fix is saved on the teacher's copy", JSON.stringify((d2.pov || {})["5th|cal t."]) === JSON.stringify({ t: 10, q: [10, 0] }), JSON.stringify(d2.pov));
  ok("#10 paper: the fix is in Cal's own doc", JSON.stringify(r2 && r2.pov) === JSON.stringify({ t: 10, q: [10, 0] }), JSON.stringify(r2));
  ok("#10 paper: the public doc has no teacher fixes", JSON.stringify(pub2.paper.pov) === "{}", JSON.stringify(pub2.paper.pov));
  { // bonus Phase 2, the teacher's side: Ben's typed numbers and the builder's Bonus box
    await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(4000);
    await t.click(".asCard:has-text('Bonus on paper')"); await t.waitForTimeout(2500);
    await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(600);
    await t.click("tr:has(td.asNm:has-text('Ben S.'))").catch((e) => say("Ben row: " + e.message.split("\n")[0])); await t.waitForTimeout(800);
    const pe = await txt(t, ".asPaperEntry");
    ok("bonus paper: the teacher sees Ben's 17 of 20 (+5 bonus possible) (85%) and a Q3 bonus box", /Test score 17 of 20 \(\+5 bonus possible\) \(85%\)/.test(pe) && /Q3 bonus lost/.test(pe), pe.slice(0, 200));
    await t.keyboard.press("Escape"); await t.waitForTimeout(400);   // Dec 11: Ben's results are in the panel; close it first
    await t.click("button:has-text('Edit')"); await t.waitForTimeout(1500);
    const rows = t.locator(".asPaperQ"), bx = await rows.evaluateAll((l) => l.map((r) => !!(r.querySelector(".asBonus input") || {}).checked));
    ok("bonus paper: the builder's Bonus box is ticked on Q3 only", JSON.stringify(bx) === JSON.stringify([false, false, true]), JSON.stringify(bx));
    ok("bonus paper: the builder says 20 points + 5 bonus (not corrected)", /20 points in all \+ 5 bonus \(not corrected\)/.test(await txt(t, ".asPaper")), (await txt(t, ".asPaper")).slice(-300));
    await t.screenshot({ path: OUT + "/bonus-paper-builder.png", fullPage: true });
  }
  await cal10.waitForTimeout(1500);
  const cb = await txt(cal10, "body");
  ok("#10 paper: Cal's page uses the teacher's fix", /Your test: 50%/.test(cb) && cb.includes(T1.def.skills[0].std), (await txt(cal10, "main")).slice(0, 200));
  await t.screenshot({ path: OUT + "/paper-fix.png", fullPage: true });
}
console.log("\nCHECKS:\n" + CHECK.join("\n"));
console.log("LOGS:", JSON.stringify(logs.slice(0, 15)));
await browser.close();
if (CHECK.some((x) => x.startsWith("FAIL")) || logs.length) process.exit(1);

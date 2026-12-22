// Dec 11 (Eddie: "a panel in the middle of the screen", list plus focus): one student's test in a panel. End to end on
// the Firebase emulators. A test: Q1 and Q2 (10 points each) and Q3 a 5-point bonus. Ava gets all 3, Ben misses Q1 (and
// gets the bonus), Cal leaves the bonus blank. The teacher taps Ben on the Heatmap: the panel shows Ben, 15 of 20 with the
// bonus, Q1 chosen first with his pick and the answer marked; All / Missed / Right; points set in the panel save and
// show at once; ← → move between students in the Students tab's order; Esc closes; the Students tab opens it too; a
// phone gets one column. Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/panel-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
import * as W from "../../js/padWork.js";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const fails = [], logs = [];
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 900 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); p.on("console", (m) => { if (m.type() === "error" && !/PERMISSION_DENIED|permission|Failed to load resource|WebSocket|unload/i.test(m.text())) logs.push(m.text()); }); p.on("pageerror", (e) => logs.push("PAGEERROR: " + e.message));
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p);
    return p;
}
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : v.timestampValue ?? null));
const get = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const list = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return (j.documents || []).map((d) => ({ id: d.name.split("/").pop(), data: unv({ mapValue: { fields: d.fields } }) })); };
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 400)); } return null; };
const txt = async (p, sel) => ((await p.textContent(sel).catch(() => "")) || "").replace(/\s+/g, " ");

// --- the teacher ---
const t = await ctx();
const email = "panel" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "pn" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);


await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')");
await t.selectOption(".asWho select", "7th");
await t.click(".asKind:has-text('Test')");
{ const w = t.locator("label:has-text('show their work') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
await t.waitForSelector(".asBRight .asStd:has-text('7.4')", { timeout: 20000 });
await t.click(".asBRight .asStd:has-text('7.4') button:has-text('Add')");
const row = (j) => ".asSk >> nth=" + j;
const openRow = async (j) => { if ((await t.getAttribute(row(j) + " >> .asQOpen", "aria-expanded")) !== "true") await t.click(row(j) + " >> .asQOpen"); };
async function pinMC(j) {
    await openRow(j);
    await t.click(row(j) + " >> button.asQPv");
    for (let x = 0; x < 40 && !(await t.$("#prev .asPrevCh")); x++) await t.click("#prev button:has-text('Another one')");
    await t.click("#prev button:has-text('Use only this problem')"); await t.waitForTimeout(300);
}
const pts = async (j, v) => { await openRow(j); const p = t.locator(row(j) + " >> .asMini:has-text('Points') input"); await p.fill(String(v)); await p.press("Tab"); await t.waitForTimeout(250); };
await pinMC(0); await pts(0, 10);
await t.click(row(0) + " >> button.asLikeB"); await t.waitForTimeout(500); await pinMC(1); await pts(1, 10);
await t.click(row(1) + " >> button.asLikeB"); await t.waitForTimeout(500); await pinMC(2); await pts(2, 5);
await openRow(2); await t.check(row(2) + " >> .asBonus input"); await t.waitForTimeout(300);
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, meta = idx.find((m) => m.type === "test"), acode = meta.code;
const def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(def.skills.length === 3 && +def.skills[2].w === 5 && def.skills[2].bx === 1, "saved: Q1, Q2 10 points, Q3 a 5-point bonus");
const its = def.skills.map((sk) => sk.pool[sk.pin]);
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);

async function student(name, plan) {
    const s = await ctx({ width: 1280, height: 800 });
    await goDo(s, BASE, acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 15000 });
    for (let j = 0; j < 3; j++) {
        await pickQ(s, j); await s.waitForTimeout(300);
        const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = its[k];
        if (plan[k] == null) continue;
        const want = plan[k] ? it.a : it.ch.find((c) => c !== it.a);
        await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 });
    await s.close();
}
await student("Ava R.", { 0: true, 1: true, 2: true });
await student("Ben S.", { 0: false, 1: true, 2: true });
await student("Cal T.", { 0: true, 1: true, 2: null });

const P = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 3 ? L : null; });
// Phase 2: Ben's work on Q1 (two lines written on his pad), as his Chromebook saves it
const benDev = P.find((x) => x.data.nm === "Ben S.").id, qk = "0_" + def.skills[0].pin;
{ const ops = [{ t: 0, s: { c: "#14213D", w: 4, p: [[100, 120], [180, 130], [260, 118], [340, 128]] } }, { t: 900, s: { c: "#14213D", w: 4, p: [[100, 220], [200, 228], [300, 216]] } }, { t: 1500, a: 1 }];
  const r = await fetch(EMU + "/asg/" + acode + "/w/" + benDev, { method: "PATCH", headers: H, body: JSON.stringify({ fields: { per: { stringValue: "5th" }, ni: { integerValue: "1" }, at: { integerValue: String(Date.now()) },
      w: { mapValue: { fields: { [qk]: { mapValue: { fields: { at: { integerValue: String(Date.now()) }, o: { arrayValue: { values: W.encode(ops).o.map((x) => ({ stringValue: x })) } } } } } } } } } }) });
  check(r.ok, "Ben's work saved in the emulator (" + r.status + ")"); }
await t.waitForTimeout(3500);
await t.click(".asResTabs button:has-text('Heatmap')").catch(() => {}); await t.waitForTimeout(800);
const D = ".spDlg[open]";
await t.click(".asHeat tr.asRow:has(td.asNm:has-text('Ben S.'))");
await t.waitForSelector(D, { timeout: 8000 });
check(await t.$$eval(".asDetail", (x) => x.length) === 0, "no row opens under the table for a test");
const htxt = await txt(t, D + " .spHead");
check(/Ben S\./.test(htxt) && /5th period/.test(htxt) && /Turned in/.test(htxt), "header: Ben, 5th period, turned in — " + htxt.slice(0, 120));
check(/15 of 20/.test(htxt) && /includes \+5 bonus/.test(htxt) && /75%/.test(htxt), "score: 15 of 20, includes +5 bonus, 75% — " + htxt.slice(0, 200));
check(/Class average/.test(htxt), "class average shown");
const chips = await t.$$eval(D + " .spChip", (c) => c.map((x) => x.textContent + "|" + x.className));
check(chips.length === 3 && /Q1 ✗.*no/.test(chips[0]) && /Q2 ✓.*ok/.test(chips[1]) && /Q3 \+5.*bx/.test(chips[2]), "strip: Q1 ✗, Q2 ✓, Q3 +5 bonus — " + JSON.stringify(chips));
check(/on/.test(chips[0]), "the first missed question is chosen first");
const det = await txt(t, D + " .spDetail");
check(/Wrong · 0 \/ 10/.test(det), "Q1: Wrong · 0 / 10");
const chs = await t.$$eval(D + " .spDetail .spCh", (c) => c.map((x) => ({ t: x.querySelector(".spChT").textContent, c: x.className, tag: (x.querySelector(".spTag") || {}).textContent || "" })));
const kRow = chs.find((x) => /key/.test(x.c)), pRow = chs.find((x) => /pick/.test(x.c));
check(chs.length === its[0].ch.length, "every choice shown (" + chs.length + ")");
check(kRow && kRow.tag === "Answer" && pRow && pRow.tag === "Ben picked" && kRow !== pRow, "Ben's pick and the answer marked — " + JSON.stringify(chs));
// Phase 2: the period on Q1 (Ava and Cal right, Ben wrong)
{ const cnt = await t.$$eval(D + " .spDetail .spCh", (c) => c.map((x) => ({ c: x.className, n: (x.querySelector(".spCnt") || {}).textContent })));
  check(cnt.find((x) => /key/.test(x.c)).n === "2" && cnt.find((x) => /pick/.test(x.c)).n === "1" && cnt.filter((x) => !/key|pick/.test(x.c)).every((x) => x.n === "0"), "choice counts: 2 picked the answer, 1 picked Ben's — " + JSON.stringify(cnt));
  const cl = await txt(t, D + " .spDetail .spClass");
  check(/5th period on Q1/.test(cl) && /3 had this problem/.test(cl) && /2 right/.test(cl) && /1 wrong/.test(cl), "the period on Q1: 2 right, 1 wrong — " + cl);
  const tip = await t.getAttribute(D + " .spDetail .spCh.key .spCnt", "title");
  check(/2 students picked/.test(tip) && /Ava R\./.test(tip) && /Cal T\./.test(tip) && !/Ben/.test(tip), "who picked the answer (on hover): " + tip); }
// Phase 2: the work preview, and its replay on top of the panel
await t.waitForSelector(D + " .spDetail .spWork img", { timeout: 8000 }).catch(() => {});
check(!!(await t.$(D + " .spDetail .spWork img")), "Ben's work shows as a picture on Q1");
// Dec 14 (Eddie: the panel "blinks constantly"): answers coming in from the class redraw the panel; its open animation
// must not play again and Ben's work picture must stay the same element (a new one painted blank for a moment)
{ await t.waitForTimeout(400);
  await t.evaluate(() => { window.__an = 0; document.querySelector(".spDlg").addEventListener("animationstart", () => window.__an++, true); });
  const im = await t.evaluateHandle(() => document.querySelector(".spDlg .spWork img")), cal = P.find((x) => x.data.nm === "Cal T.").id;
  for (let j = 0; j < 5; j++) { await fetch(EMU + "/asg/" + acode + "/p/" + cal + "?updateMask.fieldPaths=hb", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { hb: { integerValue: String(Date.now()) } } }) }); await t.waitForTimeout(700); }
  await t.click(D + " .spRi >> nth=1"); await t.waitForTimeout(300); await t.click(D + " .spRi >> nth=0"); await t.waitForTimeout(300);
  const an = await t.evaluate(() => window.__an);
  check(an === 0, "no blink: 5 class updates and 2 question taps replay no animation (" + an + ")");
  check(await t.evaluate((e) => e.isConnected, im), "Ben's work picture is the same element after the redraws"); }
await t.click(D + " .spDetail .spWork"); await t.waitForSelector("#prev[open] .asRpCv", { timeout: 5000 }).catch(() => {});
check(!!(await t.$("#prev[open] .asRpCv")), "tapping it plays his work back");
await t.screenshot({ path: OUT + "/panel-replay.png" });
await t.keyboard.press("ArrowRight"); await t.waitForTimeout(300);
check(/Ben S\./.test(await txt(t, D + " .spWho h2")), "→ in the replay doesn't move the panel to another student");
await t.keyboard.press("Escape"); await t.waitForTimeout(400);
check(!(await t.$("#prev[open]")) && !!(await t.$(D)), "Esc closes the replay, the panel stays open");
const rail = await t.$$eval(D + " .spRi", (r) => r.map((x) => x.textContent));
check(rail.length === 3 && /10 \/ 10/.test(rail[1]) && /\+5/.test(rail[2]), "the list: 3 questions with points — " + JSON.stringify(rail));
// filters
await t.click(D + " .spSeg button:has-text('Missed')"); await t.waitForTimeout(300);
check((await t.$$eval(D + " .spRi", (r) => r.length)) === 1, "Missed: 1 question");
await t.click(D + " .spSeg button:has-text('Right')"); await t.waitForTimeout(300);
check((await t.$$eval(D + " .spRi", (r) => r.length)) === 2, "Right: 2 questions");
await t.click(D + " .spSeg button:has-text('All')"); await t.waitForTimeout(300);
// tap Q2 in the list, then ↑ back to Q1
await t.click(D + " .spRi >> nth=1"); await t.waitForTimeout(300);
check(/Right · 10 \/ 10/.test(await txt(t, D + " .spDetail")) && /✓ Ben’s answer/.test(await txt(t, D + " .spDetail")), "Q2: right, his answer is the answer");
await t.keyboard.press("ArrowUp"); await t.waitForTimeout(300);
check(/Wrong · 0 \/ 10/.test(await txt(t, D + " .spDetail")), "↑ goes back to Q1");
// points in the panel
await t.fill(D + " .spDetail .asPts input", "5"); await t.press(D + " .spDetail .asPts input", "Enter"); await t.click(D + " .spQM"); 
const ov = await until(async () => { const x = await get("teacher/" + uid + "/asg/a_" + meta.id); return x && x.ov && Object.values(x.ov)[0] ? x.ov : null; }, 8000);
check(ov && JSON.stringify(Object.values(ov)[0]) === JSON.stringify({ 0: 5 }), "5 points saved for Ben's Q1 — " + JSON.stringify(ov));
await t.waitForTimeout(1200);
check(/Part credit · 5 \/ 10 · set by you/.test(await txt(t, D + " .spDetail")), "the panel shows part credit, set by you — " + (await txt(t, D + " .spDetail .spPill")));
check(/20 of 20/.test(await txt(t, D + " .spHead")) && /100%/.test(await txt(t, D + " .spHead")), "score now 20 of 20 (5 + 10 + 5 bonus), 100% — " + (await txt(t, D + " .spScT")));
check(await t.isVisible(D), "the panel stayed open through the save");
// students: ← →
const name = async () => txt(t, D + " .spWho h2");
await t.click(D + " .spQM"); await t.keyboard.press("ArrowRight"); await t.waitForTimeout(400);
check(/Cal T\./.test(await name()), "→ goes to Cal (Students order)");
check(/Blank/.test(await txt(t, D + " .spDetail")) && /left this blank/.test(await txt(t, D + " .spDetail")), "Cal's blank bonus: Blank, left this blank");
check(/Nothing to correct|100%/.test(await txt(t, D + " .spFoot")), "Cal: nothing to correct — " + (await txt(t, D + " .spFoot")));
await t.keyboard.press("ArrowLeft"); await t.keyboard.press("ArrowLeft"); await t.waitForTimeout(400);
check(/Ava R\./.test(await name()), "← ← goes to Ava");
await t.evaluate(() => document.activeElement && document.activeElement.blur()); await t.keyboard.press("ArrowRight"); await t.waitForTimeout(300);
check(/Ben S\./.test(await name()), "→ still works when nothing in the panel has focus (a redraw dropped it)");
await t.keyboard.press("ArrowLeft"); await t.waitForTimeout(300);
check(await t.isDisabled(D + " .spHead .spNav >> nth=0"), "no student before Ava");
await t.screenshot({ path: OUT + "/panel-ava.png" });
await t.keyboard.press("ArrowRight"); await t.waitForTimeout(300);
await t.screenshot({ path: OUT + "/panel-ben.png" });
await t.keyboard.press("Escape"); await t.waitForTimeout(400);
check(!(await t.$(D)), "Esc closes the panel");
// the Students tab opens it too
await t.click(".asResTabs button:has-text('Students')"); await t.waitForTimeout(500);
await t.click("tr.asRow:has(td.asNm:has-text('Cal T.'))"); await t.waitForSelector(D, { timeout: 5000 });
check(/Cal T\./.test(await name()), "the Students tab opens the panel");
await t.click(D + " .spClose"); await t.waitForTimeout(300); check(!(await t.$(D)), "✕ closes it");
// a phone
await t.setViewportSize({ width: 390, height: 844 }); await t.waitForTimeout(400);
await t.click("tr.asRow:has(td.asNm:has-text('Ben S.'))"); await t.waitForSelector(D, { timeout: 5000 }); await t.waitForTimeout(300);
check(!!(await t.$(D + " .spNarrow")) && !(await t.$(D + " .spRail")) && (await t.$$eval(D + " .spBody .spQ", (q) => q.length)) === 3, "phone: one column, all 3 questions");
const ovf = await t.evaluate(() => { const p = document.querySelector(".spPanel"); return p.scrollWidth - p.clientWidth; });
check(ovf <= 1, "phone: nothing runs off the side (" + ovf + ")");
await t.screenshot({ path: OUT + "/panel-phone.png" });

check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("panel e2e passed");

// Dec 17 (Eddie, 4th period: "whenever I change the order of the students, their score did not move with them. now the
// scores are paired up with the wrong student"). End to end against the Firebase emulators, with real student entries.
// A test (Q1 10 points, Q2 a 5-point bonus): Ava, Ben and Cal take it on Chromebooks, Dee on paper (scanned in). The
// teacher gives Ben 3 of 10 points on Q1 by hand. Ava 100%, Ben 80%, Cal 0%, Dee 50%. Then the Rosters page order changes
// (Dee, Cal, Ava, Ben) and every page must still show each score beside its own student: the Students tab, the Grade
// table, the saved results and the Gradebook, before and after the page saves the results again.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/reorder-e2e.mjs <dir>"
// Repair check: OLD_BASE=<the code before the fix, served on another port> runs everything up to and after the move on
// the old code (which saves the wrong pairings), then opens the Assignments list on BASE (the fix) and checks that the
// one-time re-send puts every saved result back on its own student, without opening the test.
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || execSync("npm root -g").toString().trim() + "/playwright");
const BASE = "http://127.0.0.1:5000", OLD = process.env.OLD_BASE || "", A0 = OLD || BASE, SUB = "bx" + Date.now(), FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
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
const email = "reorder" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
// signs the teacher in on a page of this site (the same Google account each time, so the same uid)
const signIn = (p, base, roster) => p.goto(base + "/__t.html?emu").then(() => p.evaluate(async ([email, sub, roster]) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub, email, email_verified: true, name: "Test Teacher" })));
    if (roster) await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": roster, "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, [email, SUB, roster]));
const uid = await signIn(t, A0, ["Ava", "Ben", "Cal", "Dee"]);
await t.goto(A0 + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);

// --- the test: Q1 10 points, Q2 a 5-point bonus ---
await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')");   // Dec 11: the list has its own New button; the builder opens on Skills
await t.selectOption(".asWho select", "7th");
await t.click(".asKind:has-text('Test')");
{ const w = t.locator("label:has-text('show their work') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
await t.waitForSelector(".asBRight .asStd:has-text('7.4')", { timeout: 20000 });
await t.click(".asBRight .asStd:has-text('7.4') button:has-text('Add')");
const row = (j) => ".asSk >> nth=" + j;
async function pinMC(j) {
    if ((await t.getAttribute(row(j) + " >> .asQOpen", "aria-expanded")) !== "true") await t.click(row(j) + " >> .asQOpen");
    await t.click(row(j) + " >> button.asQPv");
    for (let x = 0; x < 40 && !(await t.$("#prev .asPrevCh")); x++) await t.click("#prev button:has-text('Another one')");
    await t.click("#prev button:has-text('Use only this problem')"); await t.waitForTimeout(300);
}
await pinMC(0);
const p0 = t.locator(row(0) + " >> .asMini:has-text('Points') input"); await p0.fill("10"); await p0.press("Tab"); await t.waitForTimeout(300);
await t.click(row(0) + " >> button.asLikeB"); await t.waitForTimeout(500);
await pinMC(1);
const p1 = t.locator(row(1) + " >> .asMini:has-text('Points') input"); await p1.fill("5"); await p1.press("Tab"); await t.waitForTimeout(300);
check(!(await t.isDisabled(".asFootBtns button:has-text('Assign it')")), "Assign it works with a regular question");
await t.check(row(1) + " >> .asBonus input"); await t.waitForTimeout(400);
const bt = await txt(t, "#out");
check(/Total points: 10 \+ 5 bonus/.test(bt), "the builder says Total points: 10 + 5 bonus");
check(/\+5 bonus/.test(bt), "the bonus question is tagged +5 bonus");
await t.screenshot({ path: OUT + "/reorder-1-builder.png", fullPage: true });
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, meta = idx[idx.length - 1], acode = meta.code;
const def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(def.skills.length === 2 && +def.skills[0].w === 10 && !def.skills[0].bx && +def.skills[1].w === 5 && def.skills[1].bx === 1, "saved: Q1 10 points, Q2 a 5-point bonus");
const its = def.skills.map((sk) => sk.pool[sk.pin]);
check(its.every((x) => x && Array.isArray(x.ch)), "both multiple choice");
{ const pub = await get("asg/" + acode); check(pub.skills[1].bx === 1 && !pub.skills[0].bx, "students' copy marks the bonus question"); }
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);

// --- students: Ava, Ben and Cal on Chromebooks ---
async function student(name, plan) {   // plan: { 0: true|false, 1: true|false|null }  (null = leave blank)
    const s = await ctx({ width: 1280, height: 800 });
    await goDo(s, A0, acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:text-is('" + name + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 15000 });
    for (let j = 0; j < 2; j++) {
        await pickQ(s, j); await s.waitForTimeout(300);
        const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = its[k];
        if (plan[k] == null) continue;
        const want = plan[k] ? it.a : it.ch.find((c) => c !== it.a);
        await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 });
    await s.close();
}
await student("Ava", { 0: true, 1: true }); await student("Ben", { 0: false, 1: true }); await student("Cal", { 0: false, 1: null });
const P = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 3 ? L : null; });
check(P && P.length === 3, "three Chromebook entries");

// --- the teacher: Dee's paper copy scanned in (spot 3), and 3 of 10 points for Ben on Q1 (his spot, 1), as the page saves them ---
await t.evaluate(async ([id, pins]) => {
    const S = await import("/js/boardStore.js?v=63"), d = await new Promise((ok) => { const un = S.watch("asg/a_" + id, (s) => { if (!s.pending) { ok(s.data); setTimeout(() => un && un(), 0); } }); });
    d.pp = { i: pins, pr: [], got: { "5th": { at: Date.now(), src: "tap", rows: [{ ni: 3, nm: "Dee", ok: [0, 1] }] } } };
    d.ov = { "5th|#1": { 0: 3 } };
    await S.save("asg/a_" + id, d);
}, [meta.id, its.map((_, k) => def.skills[k].pin)]);
await t.goto(A0 + "/assign.html?emu&pack=calera"); await t.waitForSelector(".asCard", { timeout: 30000 }); await t.waitForTimeout(1200);
await t.click(".asCard:has-text('" + def.title + "')"); await t.waitForSelector(".asResTabs", { timeout: 15000 });
const WANT = { Ava: "100%", Ben: "80%", Cal: "0%", Dee: "50%" };
const students = async () => { await t.click(".asResTabs button:has-text('Students')"); await t.waitForTimeout(800);
    return t.$$eval(".asTbl:not(.asHeat):not(.asStats) tbody tr.asRow:not(.none)", (trs) => Object.fromEntries(trs.map((tr) => [tr.querySelector("td.asNm b").textContent.trim(), (tr.querySelector("td.asG").textContent.match(/\d+%/) || [""])[0]]))); };
const same = (got, label) => { const bad = Object.keys(WANT).filter((n) => got[n] !== WANT[n]);
    if (OLD && /^after the move/.test(label)) { console.log("old  " + label + " " + JSON.stringify(got) + (bad.length ? " (wrong: " + bad.join(", ") + ")" : "")); return; }
    check(!bad.length, label + " " + JSON.stringify(got) + (bad.length ? " (wrong: " + bad.join(", ") + ")" : "")); };
same(await students(), "before the move, Students tab:");
const sendNow = async () => { await t.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await t.waitForTimeout(2500); await t.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); }); };
await sendNow();
const savedRows = async () => { const d = await get("teacher/" + uid + "/asg/a_" + meta.id); return Object.fromEntries(((d.res && d.res.rows) || []).filter((r) => r.s).map((r) => [r.nm, Math.round((r.fx != null ? r.fx : r.g) * 100) + "%"])); };
same(await until(async () => { const x = await savedRows(); return Object.keys(x).length >= 4 ? x : null; }) || {}, "before the move, saved results:");

// the Gradebook column for it
await t.goto(A0 + "/grades.html?emu"); await t.waitForSelector("#periodTabs button[data-k='5th']", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2000);
const tap = (sel) => t.evaluate((q) => document.querySelector(q).click(), sel);
await tap("#periodTabs button[data-k='5th']"); await t.waitForTimeout(600); await tap("#views button[data-v=add]"); await t.waitForTimeout(800);
await t.click(".gbCand button:has-text('Add')", { timeout: 8000 }); await t.waitForTimeout(1500);
await tap("#views button[data-v=table]"); await t.waitForTimeout(2000);
const gradebook = () => t.$$eval("tr:has(td.gbNm)", (trs) => Object.fromEntries(trs.map((tr) => [tr.querySelector(".gbName").textContent.trim(), (tr.querySelector("td.gbCell").textContent.match(/\d+%/) || [""])[0]])));
same(await gradebook(), "before the move, Gradebook:");

// --- the Rosters page: the order changes ---
await t.evaluate(async () => { const S = await import("/js/boardStore.js?v=63"); await S.save("rosters/all", { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Dee", "Cal", "Ava", "Ben"], "6th": [] }, at: Date.now() }); });
await t.waitForTimeout(1500);
const gOrder = await t.$$eval("tr:has(td.gbNm) .gbName", (b) => b.map((x) => x.textContent.trim()));
check(JSON.stringify(gOrder) === JSON.stringify(["Dee", "Cal", "Ava", "Ben"]), "Gradebook shows the new order: " + gOrder);
same(await gradebook(), "after the move, Gradebook (results saved before the move):");
await t.screenshot({ path: OUT + "/reorder-2-gradebook.png", fullPage: true });

await t.goto(A0 + "/assign.html?emu&pack=calera"); await t.waitForSelector(".asCard", { timeout: 30000 }); await t.waitForTimeout(1200);
await t.click(".asCard:has-text('" + def.title + "')"); await t.waitForSelector(".asResTabs", { timeout: 15000 });
same(await students(), "after the move, Students tab:");
await t.screenshot({ path: OUT + "/reorder-3-students.png", fullPage: true });
await sendNow();
await t.waitForTimeout(1500);
same(await savedRows(), "after the move, saved results (sent again):");
await t.goto(A0 + "/grades.html?emu"); await t.waitForSelector("#periodTabs button[data-k='5th']", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2000);
await tap("#periodTabs button[data-k='5th']"); await t.waitForTimeout(1500);
same(await gradebook(), "after the move, Gradebook (results sent again):");
{ const ex = await list("teacher/" + uid + "/data"); const cd = ex.map((e) => e.data).find((d) => d && Array.isArray(d.rows) && d.rows.some((r) => r.s === "Dee"));
  if (cd) { const m = Object.fromEntries(cd.rows.map((r) => [r.s, Math.round((r.v || [])[0] * 100) + "%"])); same(m, "after the move, Class Data copy:"); } else console.log("note: no Class Data copy found"); }

if (OLD) {
    // --- the fix: the teacher only opens the Assignments list; the one-time re-send puts every saved result back ---
    const t2 = await ctx(); await signIn(t2, BASE, null);
    await t2.goto(BASE + "/assign.html?emu&pack=calera"); await t2.waitForSelector(".asCard", { timeout: 30000 });
    const fixed = await until(async () => { const x = await savedRows(); return Object.keys(WANT).every((n) => x[n] === WANT[n]) ? x : null; }, 60000);
    same(fixed || await savedRows(), "repair: saved results put back (list page only):");
    const dv = await get("teacher/" + uid + "/asg/a_" + meta.id);
    check(dv.ov && dv.ov["5th|ben"] && !Object.keys(dv.ov).some((k) => k.includes("#")), "repair: Ben's typed points saved under his name — " + JSON.stringify(dv.ov));
    { const ex = await list("teacher/" + uid + "/data"); const cd = ex.map((e) => e.data).find((d) => d && Array.isArray(d.rows) && d.rows.some((r) => r.s === "Dee"));
      if (cd) same(Object.fromEntries(cd.rows.map((r) => [r.s, Math.round((r.v || [])[0] * 100) + "%"])), "repair: Class Data copy:"); }
    await t2.goto(BASE + "/grades.html?emu"); await t2.waitForSelector("#periodTabs button[data-k='5th']", { state: "attached", timeout: 30000 }); await t2.waitForTimeout(2000);
    await t2.evaluate(() => document.querySelector("#periodTabs button[data-k='5th']").click()); await t2.waitForTimeout(1500);
    same(await t2.$$eval("tr:has(td.gbNm)", (trs) => Object.fromEntries(trs.map((tr) => [tr.querySelector(".gbName").textContent.trim(), (tr.querySelector("td.gbCell").textContent.match(/\d+%/) || [""])[0]]))), "repair: Gradebook:");
    await t2.screenshot({ path: OUT + "/reorder-4-repaired-gradebook.png", fullPage: true });
}
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("reorder e2e passed");

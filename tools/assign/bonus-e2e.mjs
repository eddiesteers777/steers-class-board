// Bonus questions (Dec 11, Eddie), end to end against the Firebase emulators.
// The teacher builds a test: Q1 (10 points) and a 5-point bonus question. Ava gets both right (10 of 10 + 5 bonus: 100%,
// not more). Ben misses Q1 and gets the bonus (0 + 5 of 10: 50%). Cal gets Q1 and leaves the bonus blank (100%).
// Checks the builder, the student's screen, the results each student gets, the teacher's table and the Gradebook's numbers.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/bonus-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
import { goDo, pickQ, okAsk, quietHub } from "./goDo.mjs";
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
const email = "bonus" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "bx" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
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
await t.screenshot({ path: OUT + "/bonus-1-builder.png", fullPage: true });
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, meta = idx[idx.length - 1], acode = meta.code;
const def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(def.skills.length === 2 && +def.skills[0].w === 10 && !def.skills[0].bx && +def.skills[1].w === 5 && def.skills[1].bx === 1, "saved: Q1 10 points, Q2 a 5-point bonus");
const its = def.skills.map((sk) => sk.pool[sk.pin]);
check(its.every((x) => x && Array.isArray(x.ch)), "both multiple choice");
{ const pub = await get("asg/" + acode); check(pub.skills[1].bx === 1 && !pub.skills[0].bx, "students' copy marks the bonus question"); }
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);

// --- students ---
async function student(name, plan) {   // plan: { 0: true|false, 1: true|false|null }  (null = leave blank)
    const s = await ctx({ width: 1280, height: 800 });
    await goDo(s, BASE, acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    if (!(await s.waitForSelector(".dq[data-k]", { timeout: 15000 }).catch(() => null))) { console.log("DBG " + name + ": " + (await txt(s, "body")).slice(0, 400)); await s.screenshot({ path: OUT + "/dbg-" + name + ".png" }); }
    for (let j = 0; j < 2; j++) {
        await pickQ(s, j); await s.waitForTimeout(300);
        const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = its[k], head = await txt(s, ".dq");
        if (k === 1) check(/Bonus · \+5 points/.test(head), name + " sees: Bonus · +5 points");
        if (plan[k] == null) continue;
        const want = plan[k] ? it.a : it.ch.find((c) => c !== it.a);
        await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 });
    return s;
}
const ava = await student("Ava R.", { 0: true, 1: true }), ben = await student("Ben S.", { 0: false, 1: true }), cal = await student("Cal T.", { 0: true, 1: null });
const P = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 3 ? L : null; });
const id = (ni) => (P.find((e) => e.data.ni === ni) || {}).id;
const R = await until(async () => { const L = await list("asg/" + acode + "/r"); return L.length >= 3 ? L : null; }, 25000);
const res = (ni) => ((R || []).find((x) => x.id === id(ni)) || {}).data || {};
check(res(0).pts === 10 && res(0).of === 10 && res(0).bx === 5, "Ava's result: 10 of 10 + 5 bonus — " + JSON.stringify([res(0).pts, res(0).of, res(0).bx]));
check(res(1).pts === 0 && res(1).of === 10 && res(1).bx === 5, "Ben's result: 0 of 10 + 5 bonus — " + JSON.stringify([res(1).pts, res(1).of, res(1).bx]));
check(res(2).pts === 10 && !("bx" in res(2)), "Cal's result: 10 of 10, no bonus");
await ava.waitForTimeout(1500); await ben.waitForTimeout(500);
const am = await txt(ava, "main"), bm = await txt(ben, "main");
check(/10 of 10/.test(am) && /\+ 5 bonus points/.test(am), "Ava's screen: 10 of 10, + 5 bonus points");
check(/Your score: 100%/.test(await ava.getAttribute(".dring", "aria-label")), "Ava's ring says 100%, not 150%");
check(/0 of 10/.test(bm) && /\+ 5 bonus points/.test(bm) && /Your score: 50%/.test(await ben.getAttribute(".dring", "aria-label")), "Ben's screen: 0 of 10 + 5 bonus, ring 50%");
check(Array.isArray(res(1).q) ? /Bonus ·/.test(bm) && res(1).q[1].bx === 1 : !!res(1).later, Array.isArray(res(1).q) ? "the bonus question is marked in Ben's answers" : "answers held until the due date (no list yet), as before");
await ben.screenshot({ path: OUT + "/bonus-2-ben.png", fullPage: true });

// --- the teacher ---
await t.waitForTimeout(3000);
await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(800);
const rowTxt = async (n) => txt(t, "tr:has(td.asNm:has-text('" + n + "'))");
check(/100%/.test(await rowTxt("Ava R.")) && !/150%/.test(await rowTxt("Ava R.")), "teacher: Ava 100% — " + (await rowTxt("Ava R.")).slice(0, 50));
check(/50%/.test(await rowTxt("Ben S.")), "teacher: Ben 50% — " + (await rowTxt("Ben S.")).slice(0, 50));
check(/100%/.test(await rowTxt("Cal T.")), "teacher: Cal 100%");
check(/\+5 bonus/.test(await rowTxt("Ava R.")) && /\+5 bonus/.test(await rowTxt("Ben S.")) && !/bonus/.test(await rowTxt("Cal T.")), "teacher: +5 bonus beside Ava and Ben, not Cal");
check(/Q2 bonus/.test(await txt(t, "thead")), "teacher: the Q2 column says bonus");
await t.screenshot({ path: OUT + "/bonus-3-teacher.png", fullPage: true });
// Dec 16 the page started holding these copies up to 5 minutes while students work (saves a day); leaving the page sends them at once
await t.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
const d2 = await until(async () => { const x = await get("teacher/" + uid + "/asg/a_" + meta.id); return x && x.res && (x.res.rows || []).length >= 3 ? x : null; });
await t.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); });
const g = (ni) => ((d2.res.rows || []).find((r) => r.ni === ni) || {}).g;
const bxOf = (ni) => ((d2.res.rows || []).find((r) => r.ni === ni) || {}).bx;
check(bxOf(0) === 5 && bxOf(1) === 5 && bxOf(2) === undefined, "the Gradebook gets the bonus points: Ava 5, Ben 5, Cal none — " + JSON.stringify([bxOf(0), bxOf(1), bxOf(2)]));
check(g(0) === 1 && g(1) === 0.5 && g(2) === 1, "the Gradebook's numbers: Ava 1, Ben 0.5, Cal 1 — " + JSON.stringify([g(0), g(1), g(2)]));

// --- Phase 2: the Gradebook shows where a 100% came from ---
await t.goto(BASE + "/grades.html?emu"); await t.waitForSelector("#periodTabs button[data-k='5th']", { state: "attached", timeout: 30000 }); await t.waitForTimeout(2500);
await t.screenshot({ path: OUT + "/bonus-4a-gradebook-open.png" });
const tap = (sel) => t.evaluate((q) => document.querySelector(q).click(), sel);   // the period list is a menu on this page
await tap("#periodTabs button[data-k='5th']"); await t.waitForTimeout(600); await tap("#views button[data-v=add]"); await t.waitForTimeout(800);
await t.screenshot({ path: OUT + "/bonus-4b-gradebook-add.png", fullPage: true });
await t.click(".gbCand button:has-text('Add')", { timeout: 8000 }); await t.waitForTimeout(1500);
await tap("#views button[data-v=table]"); await t.waitForTimeout(2500);
const gbRow = async (n) => txt(t, "tr:has-text('" + n + "')");
check(/\+5 bonus/.test(await gbRow("Ava R.")) && /100%/.test(await gbRow("Ava R.")), "Gradebook: Ava 100% with +5 bonus — " + (await gbRow("Ava R.")).slice(0, 80));
check(/\+5 bonus/.test(await gbRow("Ben S.")) && /50%/.test(await gbRow("Ben S.")), "Gradebook: Ben 50% with +5 bonus — " + (await gbRow("Ben S.")).slice(0, 80));
check(!/bonus/.test(await gbRow("Cal T.")), "Gradebook: no bonus note for Cal");
await t.screenshot({ path: OUT + "/bonus-4-gradebook.png", fullPage: true });

check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("bonus e2e passed");

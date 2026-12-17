// Fresh numbers in an assignment, end to end against the Firebase emulators. Dec 4, 2026.
// The teacher builds a 7.4 practice with fresh numbers, a student works it on do.html (each problem new numbers, two
// students different numbers), and the teacher's results show the exact problems the student saw, scored right.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/fresh/assign-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
import { goDo } from "../assign/goDo.mjs";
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
const email = "fresh" + Date.now() + "@example.com";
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
await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')").catch(() => {});
await t.selectOption(".asWho select", "7th");
await t.waitForSelector(".asStd:has-text('7.4') .asFresh", { timeout: 20000 });
{ const ft = await t.textContent(".asStd:has-text('7.4') .asFresh"); check(/22 types/.test(ft) && /2 with pictures/.test(ft), "the builder marks 7.4 with fresh numbers (22 types, 2 with pictures: Phase 6a) — " + ft); }   // Dec 10 audit: the label was reworded
// preview: fresh problems, a new one each time
await t.click(".asStd:has-text('7.4') button:has-text('Preview')");
const seen = new Set(); let freshSeen = 0;
for (let j = 0; j < 20 && (j < 8 || freshSeen < 2); j++) {   // Dec 10 audit: bank and fresh are mixed at random, so 8 draws sometimes held only 1 fresh (about 6%)
    await t.waitForSelector("#prev .asPrevQ"); const h = await t.textContent("#prev .asPrevH small"); if (h.includes("Fresh numbers")) freshSeen++; seen.add(await t.textContent("#prev .asPrevQ")); await t.click("#prev button:has-text('Another one')"); }
check(freshSeen >= 2 && seen.size >= 7, "Preview shows fresh-number problems, a different one each time (" + freshSeen + " fresh of " + seen.size + " different)");
await t.screenshot({ path: OUT + "/fresh-1-preview.png" });
await t.click("#prev button:has-text('Close')");
await t.click(".asStd:has-text('7.4') button:has-text('Add')");
{ const o = t.locator(".asSk >> nth=0 >> .asQOpen"); if (await o.count() && (await o.getAttribute("aria-expanded")) !== "true") await o.click(); }   // question rows start folded
await t.waitForSelector(".asMix select");
check((await t.$eval(".asMix select", (s) => s.value)) === "mix", "added as Bank + fresh numbers");
await t.selectOption(".asMix select", "fresh");
check((await t.$eval(".asMix select", (s) => s.value)) === "fresh", "switched to fresh numbers only");   // Dec 10 audit: checks the setting, not old wording
{ await t.click(".asBTabs button:has-text('Overview')"); const work = t.locator("label:has-text('show their work') input"); await work.waitFor({ timeout: 10000 }); if (await work.isChecked()) await work.uncheck(); check(!(await work.isChecked()), "show work turned off for this test (it answers without the pad)"); }   // Show work is on for new assignments since Dec 8; this test answers without the pad
await t.screenshot({ path: OUT + "/fresh-2-builder.png", fullPage: true });
await t.click(".asFootBtns button:has-text('Assign it')");
await t.waitForSelector(".asCode, text=/\\b[1-9]\\d{5}\\b/", { timeout: 20000 }).catch(() => {});
await t.waitForTimeout(1500);
const asg = await fetch(EMU + "/teacher/" + uid + "/asg/index", { headers: H }).then((r) => r.json());
const code = JSON.parse(JSON.stringify(asg)).fields.list.arrayValue.values[0].mapValue.fields.code.stringValue;
check(/^[1-9]\d{5}$/.test(code), "assigned with code " + code);
const pubDoc = await fetch(EMU + "/asg/" + code, { headers: H }).then((r) => r.json());
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const pub = unv({ mapValue: { fields: pubDoc.fields } }), skill = pub.skills[0];
check(skill.gen.length === 22 && skill.mix === "fresh" && pub.type === "practice", "what students read carries the 22 templates (20 text + 2 picture)");

// --- two students ---
async function student(name) {
    const s = await ctx({ width: 1280, height: 800 });
    await goDo(s, BASE, code);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector(".dskill", { timeout: 20000 }); await s.click(".dnext");
    await s.waitForSelector(".dq[data-i]");
    return s;
}
const ava = await student("Ava R."), ben = await student("Ben S.");
const iA = +(await ava.getAttribute(".dq", "data-i")), iB = +(await ben.getAttribute(".dq", "data-i"));
check(C.isFresh(iA) && C.isFresh(iB) && iA !== iB, "both students get fresh problems, not the same one");
const qA = await ava.$eval(".dq .dqt", (e) => { const c = e.cloneNode(true); c.querySelectorAll("svg").forEach((x) => x.remove()); return c.textContent; }), itA = C.itemAt(skill, iA);   // a picture is drawn, not text (Phase 6a)
const flat = (x) => x.replace(/[{}\/\s]/g, "");
check(itA && flat(qA) === flat(itA.q.replace(/\[\[[a-z]+ \{.*?\}\]\]/g, "")), "the student page shows exactly the problem the template built: " + qA);
// Ava: right, wrong, right, right (MC: one try each)
async function answer(s, right) {
    const i = +(await s.getAttribute(".dq", "data-i")), it = C.itemAt(skill, i), want = right ? it.a : it.ch.find((c) => c !== it.a);
    const k = it.ch.indexOf(want); await s.click(".pachoice >> nth=" + k); await s.click(".dform button[type=submit]");
    await s.waitForSelector(".dfb"); const fb = await s.textContent(".dfb");
    return { i, ok: /Right!/.test(fb), fb };
}
const r1 = await answer(ava, true); check(r1.ok, "Ava picks the right choice: Right!");
await ava.click(".prow .pbtn.go"); await ava.waitForSelector(".dq[data-i]");
const r2 = await answer(ava, false); check(!r2.ok && r2.i === r1.i + 1, "the next problem is a new fresh one; a wrong choice shows the worked steps");
check(await ava.$(".dsteps li") !== null, "worked steps shown after the miss");
await ava.screenshot({ path: OUT + "/fresh-3-student-miss.png" });
await ava.click(".prow .pbtn.go"); const r3 = await answer(ava, true); await ava.click(".prow .pbtn.go"); const r4 = await answer(ava, true);
check(r3.ok && r4.ok && new Set([r1.i, r2.i, r3.i, r4.i]).size === 4, "four problems, four different fresh ones");
// Dec 10 audit: "Required" is 4 right per skill by default since Dec 5 (this test still expected 3)
await ava.click(".prow .pbtn.go"); const r5 = await answer(ava, true); check(r5.ok, "a fifth fresh problem, right");
await ava.waitForSelector("text=Skill done", { timeout: 10000 }); check(true, "4 right: skill done");
await ava.waitForTimeout(1500);
// --- the teacher's results ---
await t.waitForSelector(".asRow, .asResRow, tr", { timeout: 20000 }).catch(() => {});
await t.waitForTimeout(2500);
const resText = await t.textContent("#out");
check(/Ava R\./.test(resText) && /100%/.test(resText), "results: Ava at 100%");
await t.screenshot({ path: OUT + "/fresh-4-results.png", fullPage: true });
await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(600);   // Dec 10 audit: the student table is its own tab now
await t.click("tr:has(td.asNm:has-text('Ava R.'))").catch(() => {});
const pa = await panelAll(t), nTries = pa.reduce((a, x) => a + x.tries, 0), qs = pa.flatMap((x) => x.qs);
check(nTries === 5 && qs.length >= 4 && qs.every((q) => q.length > 3), "the teacher sees Ava's 5 attempts with the problems she saw (" + nTries + " tries, " + qs.length + " problems)");
check(!pa.some((x) => x.count), "no Count it on a fresh problem (multiple choice, one right answer)");
await t.screenshot({ path: OUT + "/fresh-5-panel.png" });
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("fresh numbers assignment e2e passed");

// Pictures in assignments (Phase 6a, Dec 4, 2026), end to end against the Firebase emulators.
// The teacher builds an 8th Accelerated test with two fresh questions set to picture types: Alg I.13 "read the solution
// from the graph" and Alg I.11 "which inequality does the number line show". Two students take it on do.html: each sees
// their own picture (drawn, not code), no answers in what they can read. The teacher's page scores it and shows each
// student's picture; corrections bring back the exact graph a student missed. Then a practice on Alg I.11 serves a
// number-line problem with instant feedback.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/fresh/assign-pics-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
import { goDo, pickQ, okAsk, quietHub } from "../assign/goDo.mjs";
import * as C from "../../js/assignCore.js";
import * as P from "../../js/freshPics.js";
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
const email = "ptest" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "pi" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": [], "6th": ["Ava R.", "Ben S."] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);
t.on("dialog", (d) => d.accept());
await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')").catch(() => {});
await t.selectOption(".asWho select", "8th-acc");
await t.click(".asKind:has-text('Test')");
// Dec 11: new tests make their corrections ahead ("Corrections ready"); turn it off so this run covers the "Start test corrections" button, as test-e2e.mjs does
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
await t.waitForSelector(".asStd:has-text('Alg I.13') .asFresh", { timeout: 20000 });
const note = await t.textContent(".asStd:has-text('Alg I.13') .asFresh");
check(/with a graph or number line|\d+ with pictures/.test(note), "the builder counts the picture types: " + note.trim().slice(0, 90));
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const get = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const want = { "Alg I.13": "Read the solution of a system from its graph", "Alg I.11": "Which inequality does the number line show?" };
for (const [n, std] of ["Alg I.13", "Alg I.11"].entries()) {
    await t.click(".asStd:has-text('" + std + "') button:has-text('Add')");
    const row = ".asSk >> nth=" + n;   // Dec 11: rows are in the order added
    { const o = t.locator(row + " >> .asQOpen"); await o.waitFor({ timeout: 10000 }).catch(() => {}); if (await o.count() && (await o.getAttribute("aria-expanded")) !== "true") await o.click(); }   // question rows start folded
    await t.waitForSelector(row + " >> .asMix select");
    await t.selectOption(row + " >> .asMix select", "fresh");
    await t.waitForSelector(row + " >> .asMix >> nth=1");
    const opts = await t.$$eval(row + " >> .asMix >> nth=1 >> option", (o) => o.map((x) => [x.value, x.textContent]));
    const hit = opts.find(([, tx]) => tx.includes(want[std]));
    check(!!hit && /\(picture\)/.test(hit[1]), std + ": the Type list offers the picture type, marked: " + (hit ? hit[1] : "missing"));
    await t.selectOption(row + " >> .asMix >> nth=1 >> select", hit[0]);
}
// preview the graph question: drawn, a new graph each time
const rowG = ".asSk >> nth=0";
{ const o = t.locator(rowG + " >> .asQOpen"); if ((await o.getAttribute("aria-expanded")) !== "true") await o.click(); }
await t.click(rowG + " >> button.asQPv");
const pv = new Set();
for (let j = 0; j < 4; j++) { await t.waitForSelector("#prev .asPrevQ svg.fig-graph"); pv.add(await t.innerHTML("#prev .asPrevQ")); await t.click("#prev button:has-text('Another one')"); }
check(pv.size >= 3 && !/\[\[/.test(await t.textContent("#prev .asPrevQ")), "preview draws the graph (no picture code shown), a new one each time");
await t.screenshot({ path: OUT + "/pics-1-preview.png" });
await t.click("#prev button:has-text('Close')");
await t.click(".asFootBtns button:has-text('Assign it')");
await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, ent0 = idx[idx.length - 1], code = ent0.code;
check(/^[1-9]\d{5}$/.test(code), "assigned with code " + code);
const def = await get("teacher/" + uid + "/asg/a_" + ent0.id), kG = def.skills.findIndex((s) => s.std === "Alg I.13"), kN = def.skills.findIndex((s) => s.std === "Alg I.11");
check(def.skills[kG].mix === "fresh" && P.template(def.skills[kG].gen[C.testFreshType(def.skills[kG])]).pic === "graph" && P.template(def.skills[kN].gen[C.testFreshType(def.skills[kN])]).pic === "nline", "saved: both questions on their picture types");
const pub = await get("asg/" + code);
check(Object.keys(pub.fq || {}).length === 2 && /\[\[graph/.test(JSON.stringify(pub.fq)) && /\[\[nline/.test(JSON.stringify(pub.fq)), "each student's questions are built with their pictures");
check(!/"a":|"st":|"al":/.test(JSON.stringify(pub)) && pub.skills.every((s) => !(s.gen || []).length), "no answers, steps or templates in what students read");

// --- two students ---
async function student(name, c) {
    const s = await ctx({ width: 1366, height: 768 }); s.on("dialog", (d) => d.accept()); okAsk(s); quietHub(s);   // a Chromebook screen
    await goDo(s, BASE, c);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    return s;
}
async function goTo(s, k) {
    const n = (await s.$$(".dnq")).length;
    for (let j = 0; j < n; j++) { await pickQ(s, j); await s.waitForSelector(".dq[data-k]"); if (+(await s.getAttribute(".dq", "data-k")) === k) return; }
    throw new Error("question " + k + " not found");
}
const words = (s) => String(s).replace(/\[\[[a-z]+ \{.*?\}\]\]/g, "").replace(/[{}\/\s]/g, "");
const shownWords = (s) => s.$eval(".dq .dqt", (e) => { const c = e.cloneNode(true); c.querySelectorAll("svg").forEach((x) => x.remove()); return c.textContent; }).then((x) => x.replace(/[{}\/\s]/g, ""));
// Dec 11: tests ask for work on the pad before an answer saves ("Show your thinking on the pad first"): two lines of marks,
// away from the question card, as in test-e2e.mjs
async function work(s) { const cv = (await s.$(".dpad")) || (await s.$("canvas")), b = await cv.boundingBox();
    for (let r2 = 0; r2 < 2; r2++) for (let g = 0; g < 3; g++) { const x = b.x + b.width / 2 + g * 40, y = b.y + 200 + r2 * 70; await s.mouse.move(x + 12, y); await s.mouse.down(); await s.mouse.move(x + 12, y + 15, { steps: 3 }); await s.mouse.move(x + 12, y + 30, { steps: 3 }); await s.mouse.up(); } }
async function pick(s, it, right) { await work(s); const w = right ? it.a : it.ch.find((c) => c !== it.a); await s.click(".pachoice >> nth=" + it.ch.indexOf(w)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(300); }
const ava = await student("Ava R.", code), ben = await student("Ben S.", code);
await ava.waitForSelector(".dq[data-k]", { timeout: 20000 }); await ben.waitForSelector(".dq[data-k]", { timeout: 20000 });
const its = {};
for (const [nm, s] of [["ava", ava], ["ben", ben]]) for (const [k, kind] of [[kG, "graph"], [kN, "nline"]]) {
    await goTo(s, k); const i = +(await s.getAttribute(".dq", "data-i")), it = C.itemAt(def.skills[k], i); its[nm + k] = { i, it };
    const svg = await s.$(".dq .dqt svg.fig-" + kind), box = svg && (await svg.boundingBox());
    const lastCh = await s.$$eval(".pachoice", (b) => Math.max(...b.map((e) => e.getBoundingClientRect().bottom + window.scrollY)));
    // Dec 11: the question sits in a card beside the pad now (about 400 px), so a number line fills the card's width
    const cardW = await s.$eval(".dq .dqt", (e) => { const cs = getComputedStyle(e); return e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); });
    check(!!svg && box.width >= (kind === "graph" ? 250 : Math.max(300, 0.85 * cardW)) && lastCh <= 768, nm + " sees the " + kind + " drawn at a readable size (" + (box ? Math.round(box.width) + " px wide" : "none") + (kind === "nline" ? " of a " + Math.round(cardW) + " px card" : "") + "), every choice on a 1366×768 screen without scrolling (last choice ends at " + Math.round(lastCh) + " px)");
    check((await shownWords(s)) === words(it.q) && !/\[\[/.test(await s.textContent(".dq")), nm + ": the words are the problem the teacher's page built, no picture code showing");
    if (nm === "ava" && kind === "graph") await s.screenshot({ path: OUT + "/pics-2-student-graph.png" });
    if (nm === "ava" && kind === "nline") await s.screenshot({ path: OUT + "/pics-3-student-nline.png" });
}
check(its["ava" + kG].i !== its["ben" + kG].i && its["ava" + kG].it.t === its["ben" + kG].it.t, "Ava and Ben: the same picture type, their own numbers");
for (const [nm, s, okG] of [["ava", ava, true], ["ben", ben, false]]) {
    await goTo(s, kG); await pick(s, its[nm + kG].it, okG);
    await goTo(s, kN); await pick(s, its[nm + kN].it, true);
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 });
}
check(true, "both turned in");
// --- the teacher's results ---
await t.waitForTimeout(3500);
const resText = (await t.textContent("#out")).replace(/\s+/g, " ");
check(/Ava R\./.test(resText) && /100%/.test(resText) && /50%/.test(resText), "results: Ava 100%, Ben 50% (missed the graph)");
await t.click("text=Ben S.").catch(() => {}); await t.waitForTimeout(800);
{ const pa = await panelAll(t); check(pa.some((x) => x.fig) && !pa.some((x) => /\[\[/.test(x.t)) && !/\[\[/.test(await t.textContent("#out")), "the teacher sees Ben's own graph drawn in his results (the panel)"); }
await t.screenshot({ path: OUT + "/pics-4-results.png" });
await t.keyboard.press("Escape"); await t.waitForTimeout(400);
// --- corrections: the exact graph Ben missed ---
await t.click("button:has-text('Start test corrections')"); await t.waitForSelector(".asFootBtns button:has-text('Assign it')", { timeout: 10000 });
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const fix = (await get("teacher/" + uid + "/asg/index")).list.find((x) => x.code && x.code !== code);
const benFix = await student("Ben S.", fix.code);
await benFix.waitForSelector(".dskill", { timeout: 20000 });
check((await benFix.$$(".dskill")).length === 1, "Ben gets back only the graph question");
await benFix.click(".dnext");
// Dec 10 (#15): corrections ask "What went wrong?" first
await benFix.waitForSelector(".dwhy, .dq[data-i]", { timeout: 10000 });
if (await benFix.$(".dwhy")) { await benFix.click(".dwhyo:has-text('I misread the question')"); await benFix.fill(".dwhyt input", "read the graph more carefully"); await benFix.click(".dwhyf button[type=submit]"); }
await benFix.waitForSelector(".dq[data-i]");
check(+(await benFix.getAttribute(".dq", "data-i")) === its["ben" + kG].i && !!(await benFix.$(".dq svg.fig-graph")), "corrections show Ben the exact graph he missed, drawn");
await pick(benFix, its["ben" + kG].it, true); await benFix.waitForSelector(".dfb");
check(/Right!/.test(await benFix.textContent(".dfb")), "Ben fixes it: Right!");
await benFix.screenshot({ path: OUT + "/pics-5-corrections.png" });
// --- practice: number lines with instant feedback ---
await t.evaluate(() => document.getElementById("newBtn").click()).catch(() => {}); await t.click(".asBTabs button:has-text('Overview')").catch(() => {}); await t.waitForTimeout(800);
if (!(await t.$(".asWho select"))) { await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1200); await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')").catch(() => {}); }
await t.click(".asKind:has-text('Practice')").catch(() => {});
await t.selectOption(".asWho select", "8th-acc");
await t.waitForSelector(".asStd:has-text('Alg I.11') .asFresh", { timeout: 20000 });
await t.click(".asStd:has-text('Alg I.11') button:has-text('Add')");
{ const o = t.locator(".asSk >> nth=0 >> .asQOpen"); await o.waitFor({ timeout: 10000 }).catch(() => {}); if (await o.count() && (await o.getAttribute("aria-expanded")) !== "true") await o.click(); }   // question rows start folded
await t.waitForSelector(".asMix select");
await t.selectOption(".asMix select", "fresh");
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const pr = (await get("teacher/" + uid + "/asg/index")).list.filter((x) => x.code && x.code !== code && x.code !== fix.code).pop();
const pdef = await get("asg/" + pr.code), psk = pdef.skills[0];
check(pdef.type === "practice" && psk.gen.some((id) => P.template(id)), "practice carries the picture types with the text ones (" + psk.gen.length + " types)");
const ps = await student("Ava R.", pr.code); await ps.waitForSelector(".dskill", { timeout: 20000 }); await ps.click(".dnext"); await ps.waitForSelector(".dq[data-i]");
let sawPic = false, rightPic = false;
for (let j = 0; j < psk.gen.length + 2 && !rightPic; j++) {
    const i = +(await ps.getAttribute(".dq", "data-i")), it = C.itemAt(psk, i), pic = !!P.template(it.t);
    if (pic) { sawPic = !!(await ps.$(".dq svg.fig-nline")); await pick(ps, it, true); await ps.waitForSelector(".dfb"); rightPic = /Right!/.test(await ps.textContent(".dfb")); await ps.screenshot({ path: OUT + "/pics-6-practice.png" }); break; }
    await pick(ps, it, false); await ps.waitForSelector(".dfb"); await ps.click(".prow .pbtn.go"); await ps.waitForSelector(".dq[data-i]");
}
check(sawPic && rightPic, "practice serves a number-line problem, drawn, and a right answer says Right!");
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("pictures in assignments e2e passed");

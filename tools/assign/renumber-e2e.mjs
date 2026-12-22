// Dec 16 (Eddie: 5th period corrections showed Jaycob's work under Kenli). Students pick their names from the list on the
// public doc; a name then comes off the roster above them. The teacher's page must still put each student's work under
// their own name, and corrections must reach the right Chromebook.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/renumber-e2e.mjs <dir>"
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
const email = "renum" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "ci" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T.", "Dee U."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);


await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')");
await t.selectOption(".asWho select", "7th");
await t.click(".asKind:has-text('Test')");
{ const w = t.locator("label:has-text('show their work') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && !(await w.isChecked())) await w.check(); }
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
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
let idx = (await get("teacher/" + uid + "/asg/index")).list; const meta = idx.find((m) => m.type === "test"), acode = meta.code;
let def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(!!def.fixId && !!def.fixCode, "the test has corrections made with it (" + def.fixCode + ")");
const its = def.skills.map((sk) => sk.pool[sk.pin]);
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);
async function take(nm, missK) {
    const s = await ctx({ width: 1280, height: 800 });
    await goDo(s, BASE, acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + nm + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 15000 });
    for (let j = 0; j < 2; j++) { await pickQ(s, j); await s.waitForTimeout(300); const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = its[k];
        const want = k === missK ? it.ch.find((c) => c !== it.a) : it.a; await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500); }
    await s.click(".dturn .pbtn"); await s.waitForTimeout(800);
    const b = s.locator("button:has-text('Turn it in'), button:has-text('Yes, turn it in')"); if (await b.count()) await b.first().click();
    const P = await until(async () => { const L = await list("asg/" + acode + "/p"); const c = L.find((x) => x.data.nm === nm); return c && c.data.done ? c : null; });
    check(!!P, nm + " turned in (picked spot " + (P && P.data.ni) + ")");
    return { s, dev: P && P.id };
}
const cal = await take("Cal T.", 0), dee = await take("Dee U.", 1);
// Ben comes off the roster: Cal and Dee move up one spot
await t.evaluate(async (uid) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    await F.setDoc(F.doc(db, "teacher/" + uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Cal T.", "Dee U."], "6th": [] }, at: Date.now() }); }, uid);
await t.waitForTimeout(2500);
await t.click(".asResTabs button:has-text('Students')").catch(() => {}); await t.waitForTimeout(1200);
const table = await txt(t, ".asTable, table");
check(/Cal T\./.test(table) && /Dee U\./.test(table) && !/Ben S\./.test(table), "Students table shows Cal and Dee, not Ben");
// the page saves its copy when it's hidden (otherwise at most every 5 minutes)
await t.waitForTimeout(6000);
await t.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
// results summary saved for the Gradebook: each name with its own grade (Cal missed Q1 = 50%, Dee missed Q2 = 50%, both 1 question)
const res = await until(async () => { const d2 = await get("teacher/" + uid + "/asg/a_" + meta.id); const rs = (d2 && d2.res && d2.res.rows) || []; return rs.some((r) => r.nm === "Cal T." && r.key === "5th|#1") && rs.some((r) => r.nm === "Dee U." && r.key === "5th|#2") ? rs : null; }, 20000);
{ const d3 = await get("teacher/" + uid + "/asg/a_" + meta.id); check(!!res, "saved results: Cal at spot 1, Dee at spot 2 " + JSON.stringify(((d3 && d3.res && d3.res.rows) || []).map((r) => [r.key, r.nm, r.g]))); }
// corrections: each Chromebook has its own missed question
const fc = await until(async () => await get("asg/" + def.fixCode + "/r/" + cal.dev), 20000), fd = await until(async () => await get("asg/" + def.fixCode + "/r/" + dee.dev), 20000);
check(!!fc && JSON.stringify(fc.q) === "[0]", "Cal's Chromebook has his own corrections: " + JSON.stringify(fc && fc.q));
check(!!fd && JSON.stringify(fd.q) === "[1]", "Dee's Chromebook has her own corrections: " + JSON.stringify(fd && fd.q));
const f2 = await get("teacher/" + uid + "/asg/a_" + def.fixId);
check(f2 && f2.fix && f2.fix.who && f2.fix.who["5th|#1"] && f2.fix.who["5th|#1"].q.join() === "0" && f2.fix.who["5th|#2"].q.join() === "1" && !f2.fix.who["5th|#3"], "corrections lists keyed by the roster now: " + JSON.stringify(f2 && f2.fix && f2.fix.who && Object.fromEntries(Object.entries(f2.fix.who).map(([k, v]) => [k, v.q]))));
await t.screenshot({ path: OUT + "/renumber-teacher.png" });
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("renumber e2e passed");

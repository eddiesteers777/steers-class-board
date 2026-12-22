// Dec 11 (Eddie: "if I change a question to be bonus on the test, will test corrections stop giving them problems for it?")
// End to end on the Firebase emulators. A 3-question test (10 points each) with corrections made ahead. Ava gets all 3,
// Ben misses Q1 and Q3, Cal misses only Q3. Then the teacher edits the given test and ticks Q3 Bonus. Corrections must
// drop Q3 at once (the save itself, no student activity needed): Ben corrects Q1 only (10 of 20, 50%), Cal is at 100%
// with nothing to correct. Then Q3 is unticked again and both come back.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/bonus-edit-e2e.mjs <dir>"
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
const email = "bxedit" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "be" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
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
await t.click(row(1) + " >> button.asLikeB"); await t.waitForTimeout(500); await pinMC(2); await pts(2, 10);
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, meta = idx.find((m) => m.type === "test"), acode = meta.code;
const def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(def.skills.length === 3 && def.skills.every((s) => +s.w === 10 && !s.bx), "saved: 3 questions, 10 points each, no bonus");
check(!!def.fixId, "corrections made ahead (Corrections ready)");
const fdef0 = await get("teacher/" + uid + "/asg/a_" + def.fixId), fcode = fdef0 && fdef0.code;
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
        const want = plan[k] ? it.a : it.ch.find((c) => c !== it.a);
        await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 });
    await s.close();
}
await student("Ava R.", { 0: true, 1: true, 2: true });
await student("Ben S.", { 0: false, 1: true, 2: false });
await student("Cal T.", { 0: true, 1: true, 2: false });
const P = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 3 ? L : null; });
const dev = (ni) => (P.find((e) => e.data.ni === ni) || {}).id;
const who = async () => ((await get("teacher/" + uid + "/asg/a_" + def.fixId)) || { fix: {} }).fix.who || {};
const devDoc = async (ni) => (await get("asg/" + fcode + "/r/" + dev(ni))) || {};
const qOf = (w, key) => (w[key] ? w[key].q : null);
const w0 = await until(async () => { const w = await who(); return w["5th|#1"] && w["5th|#2"] ? w : null; }, 25000) || {};
check(JSON.stringify(qOf(w0, "5th|#1")) === "[0,2]" && JSON.stringify(qOf(w0, "5th|#2")) === "[2]" && !w0["5th|#0"], "before: Ben corrects Q1 and Q3, Cal Q3, Ava nothing — " + JSON.stringify(w0));
{ const b = await until(async () => { const x = await devDoc(1); return x.q ? x : null; }); check(b && JSON.stringify((b.q || []).map((x) => x.k ?? x)) !== "[]", "before: Ben's Chromebook has his corrections — " + JSON.stringify(b).slice(0, 160)); }
const devQ0 = JSON.stringify(await devDoc(1)), devC0 = JSON.stringify(await devDoc(2));

// --- the teacher edits the given test: Q3 is a bonus ---
async function edit(on) {
    await t.click("button:has-text('Edit')"); await t.waitForSelector(".asBuild", { timeout: 10000 }); await t.waitForTimeout(600);
    await t.click(".asBTabs button:has-text('Skills')").catch(() => {});
    await openRow(2);
    if (on) await t.check(row(2) + " >> .asBonus input"); else await t.uncheck(row(2) + " >> .asBonus input");
    await t.waitForTimeout(300);
    await t.click(".asFootBtns button:has-text('Save changes')"); await t.waitForSelector(".asBuild", { state: "detached", timeout: 10000 });
}
await edit(true);
const t0 = Date.now();
const w1 = await until(async () => { const w = await who(); return JSON.stringify(qOf(w, "5th|#1")) === "[0]" ? w : null; }, 12000);
check(!!w1, "after ticking Q3 Bonus: Ben's corrections are Q1 only (" + ((Date.now() - t0) / 1000).toFixed(1) + " s, no student did anything) — " + JSON.stringify(w1 || (await who())));
check(w1 && !qOf(w1, "5th|#2"), "after: Cal (100% now) has nothing to correct — " + JSON.stringify((w1 || {})["5th|#2"]));
check(w1 && Math.abs(w1["5th|#1"].g - 0.5) < 1e-6, "after: Ben's test grade is 10 of 20, 50% — " + JSON.stringify((w1 || {})["5th|#1"]));
const bd = await until(async () => { const x = JSON.stringify(await devDoc(1)); return x !== devQ0 ? JSON.parse(x) : null; }, 12000);
check(!!bd, "after: Ben's Chromebook got the new list — " + JSON.stringify(bd).slice(0, 200));
const cd = await until(async () => { const x = JSON.stringify(await devDoc(2)); return x !== devC0 ? JSON.parse(x) : null; }, 12000);
check(!!cd, "after: Cal's Chromebook got the change — " + JSON.stringify(cd).slice(0, 200));
// --- and back ---
await edit(false);
const w2 = await until(async () => { const w = await who(); return JSON.stringify(qOf(w, "5th|#1")) === "[0,2]" && JSON.stringify(qOf(w, "5th|#2")) === "[2]" ? w : null; }, 12000);
check(!!w2, "unticking Bonus brings Q3 back for Ben and Cal — " + JSON.stringify(w2 || (await who())));

check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("bonus edit e2e passed");

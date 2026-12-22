// Dec 16 (Eddie: Nayeli answered the test but never tapped Turn in; the test is still open, so her corrections never came).
// The teacher taps Count as turned in in the student panel: only that student counts as turned in, their corrections
// reach their Chromebook, the test stays open. Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/countin-e2e.mjs <dir>"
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
const email = "countin" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "ci" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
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
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
let idx = (await get("teacher/" + uid + "/asg/index")).list; const meta = idx.find((m) => m.type === "test"), acode = meta.code;
let def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(!!def.fixId && !!def.fixCode, "the test has corrections made with it (" + def.fixCode + ")");
const its = def.skills.map((sk) => sk.pool[sk.pin]);
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);
// Cal answers both (misses Q1) and never taps Turn in
const s = await ctx({ width: 1280, height: 800 });
await goDo(s, BASE, acode);
await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('Cal T.')");
await s.waitForSelector(".dq[data-k]", { timeout: 15000 });
for (let j = 0; j < 2; j++) { await pickQ(s, j); await s.waitForTimeout(300); const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = its[k];
    const want = k === 0 ? it.ch.find((c) => c !== it.a) : it.a; await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500); }
const P = await until(async () => { const L = await list("asg/" + acode + "/p"); const c = L.find((x) => x.data.nm === "Cal T." || x.data.ni === 2); return c && Object.keys(c.data.ans || {}).length >= 2 ? c : null; });
check(!!P && !P.data.done, "Cal's answers saved, not turned in");
const calDev = P.id;
await t.waitForTimeout(6000);
check(!(await get("asg/" + def.fixCode + "/r/" + calDev)), "no corrections for Cal yet (not turned in, test open)");
// the teacher counts just Cal as turned in
await t.click(".asResTabs button:has-text('Students')"); await t.waitForTimeout(800);
const D = ".spDlg[open]";
await t.click("tr.asRow:has(td.asNm:has-text('Cal T.'))"); await t.waitForSelector(D, { timeout: 8000 });
const head = await txt(t, D + " .spHead"); check(/Still working/.test(head), "panel flags Cal as still working");
const foot = await txt(t, D); check(/not turned in/i.test(foot) && !!(await t.$(D + " button:has-text('Count as turned in')")), "panel offers Count as turned in");
await t.screenshot({ path: OUT + "/countin-before.png" });
await t.click(D + " button:has-text('Count as turned in')");
// Dec 17: saved under Cal's name, so moving names on the Rosters page can't hand it to someone else (C.setMark)
const saved = await until(async () => { const d2 = await get("teacher/" + uid + "/asg/a_" + meta.id); return d2 && d2.tin && d2.tin["5th|cal t."] ? d2 : null; });
check(!!saved, "saved on the teacher's copy under Cal's name: tin 5th|cal t.");
const pub = await get("asg/" + acode); check(!("tin" in pub), "not on the public doc");
const fx = await until(async () => await get("asg/" + def.fixCode + "/r/" + calDev), 20000);
check(!!fx && Array.isArray(fx.q) && fx.q.length === 1, "Cal's corrections reach his Chromebook: " + JSON.stringify(fx && fx.q));
check((await get("asg/" + acode)).status === "open", "the test stays open for everyone else");
await t.waitForTimeout(800);
const head2 = await txt(t, D + " .spHead"); check(/Counted as turned in/.test(head2), "panel now says Counted as turned in");
await t.screenshot({ path: OUT + "/countin-after.png" });
// Cal's corrections open on his Chromebook
await goDo(s, BASE, def.fixCode); await s.waitForTimeout(1500);
if (await s.$("button:has-text(\"I'm Cal T.\")")) { await s.click("button:has-text(\"I'm Cal T.\")"); }
await s.waitForTimeout(2500);
const sb = await txt(s, "body"); check(/Question \d/.test(sb) && !/aren.t on this Chromebook/.test(sb), "Cal's corrections open: " + sb.slice(0, 140));
check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("countin e2e passed");

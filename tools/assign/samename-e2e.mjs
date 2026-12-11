// A name picked on two Chromebooks (Dec 11, test audit #1, Option B), end to end against the Firebase emulators.
// The teacher gives a test. Ava and Ben pick their own names. Cal, on another Chromebook, taps "Ben S.": both
// Ben's and Cal's Chromebooks wait, nothing goes to either, and neither's answers count. On the Remote the teacher taps
// "This one is Ben" on Ben's Chromebook (its tag is on Ben's screen): Ben's work counts and he gets his result; Cal is
// told it isn't Ben, taps "Pick my own name", starts clean as Cal T., and counts as Cal. Ava never sees anything.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/samename-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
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
    p.on("dialog", (d) => d.accept());
    return p;
}
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : v.timestampValue ?? null));
const get = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const list = async (path) => { const j = await fetch(EMU + "/" + path, { headers: H }).then((r) => r.json()); return (j.documents || []).map((d) => ({ id: d.name.split("/").pop(), data: unv({ mapValue: { fields: d.fields } }) })); };
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 400)); } return null; };
const txt = async (p, sel) => ((await p.textContent(sel).catch(() => "")) || "").replace(/\s+/g, " ");

// --- the teacher ---
const t = await ctx();
const email = "same" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "sn" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { timeout: 30000 }); await t.waitForTimeout(1500);
check(!(await t.$(".sxs a:has-text('Student codes'), #views button[data-v=codes]")), "no Student codes page any more");

// --- a one-question test ---
await t.click("#newBtn");
await t.selectOption(".asWho select", "7th");
await t.click(".asKind:has-text('Test')");
{ const w = t.locator("label:has-text('show their work') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
await t.waitForSelector(".asBRight .asStd:has-text('7.4')", { timeout: 20000 });
await t.click(".asBRight .asStd:has-text('7.4') button:has-text('Add')");
const row74 = ".asSk:has(.asQName:has-text('7.4 '))";
if ((await t.getAttribute(row74 + " .asQOpen", "aria-expanded")) !== "true") await t.click(row74 + " .asQOpen");
await t.click(row74 + " button:has-text('Preview')");
for (let j = 0; j < 40 && !(await t.$("#prev .asPrevCh")); j++) await t.click("#prev button:has-text('Another one')");
await t.click("#prev button:has-text('Use only this problem')");
await t.click(".asFoot button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, meta = idx[idx.length - 1], acode = meta.code;
const def = await get("teacher/" + uid + "/asg/a_" + meta.id), it = def.skills[0].pool[def.skills[0].pin];
check(/^[1-9]\d{5}$/.test(acode) && it && Array.isArray(it.ch), "a test with code " + acode);
{ const pub = await get("asg/" + acode); check(!("pin" in pub), "nothing in the public doc asks for a code"); }
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);

// --- students: Ava, Ben, and Cal on Ben's name ---
async function student(name) {
    const s = await ctx({ width: 1280, height: 800 });
    await s.goto(BASE + "/do.html?emu&c=" + acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 15000 });
    check(!(await s.$("h1:has-text('Your student code')")), name + ": no code screen");
    return s;
}
const answer = async (s, right) => { await s.waitForSelector(".dq[data-k]", { timeout: 15000 }); const want = right ? it.a : it.ch.find((c) => c !== it.a); await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(400); };
const turnIn = async (s) => { await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 }); };
const tag = (id) => String(id).replace(/[^a-z0-9]/gi, "").slice(-3).toUpperCase();
const ava = await student("Ava R."), ben = await student("Ben S.");
const P0 = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 2 ? L : null; });
const ids = { ava: (P0.find((e) => e.data.ni === 0) || {}).id, ben: (P0.find((e) => e.data.ni === 1) || {}).id };
const ck = async (id) => ((await get("asg/" + acode + "/f/" + id)) || {}).ck;
check(!(await ck(ids.ava)) && !(await ck(ids.ben)), "one Chromebook per name: nothing written to anyone");
const cal = await student("Ben S.");   // Cal taps Ben's name
ids.cal = (await until(async () => (await list("asg/" + acode + "/p")).find((e) => e.id !== ids.ava && e.id !== ids.ben)) || {}).id;
check(!!(ids.ava && ids.ben && ids.cal), "three Chromebooks, three entries");
check(await until(async () => (await ck(ids.ben)) === "held" && (await ck(ids.cal)) === "held"), "Ben's and Cal's Chromebooks are both told to wait");
check(!(await ck(ids.ava)), "Ava is never told anything");
await ben.waitForSelector("text=Another Chromebook picked Ben S. too", { timeout: 10000 }).catch(() => {});
const benMain = await txt(ben, "main");
check(/Another Chromebook picked Ben S\. too/.test(benMain) && benMain.includes("Chromebook " + tag(ids.ben)), "Ben's screen says so, with its tag " + tag(ids.ben));
check(/Another Chromebook picked Ben S\. too/.test(await txt(cal, "main")), "so does the other one");
check(!/Another Chromebook/.test(await txt(ava, "main")), "Ava's screen is unchanged");
await ben.screenshot({ path: OUT + "/same-1-ben-waits.png" });

// answers: Ava right, Ben right, Cal (as Ben) wrong; Ava and Ben turn in
await answer(ava, true); await answer(ben, true); await answer(cal, false);
await turnIn(ava); await turnIn(ben);
await t.waitForTimeout(4000);
await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(800);
const rowTxt = async (n) => txt(t, "tr:has(td.asNm:has-text('" + n + "'))");
const res = await txt(t, "#out");
check(/A name was picked on two Chromebooks/.test(res) && /Two Chromebooks picked Ben S\./.test(res), "the Assignments page shows Ben S. on two Chromebooks");
check(res.includes("Chromebook " + tag(ids.ben)) && res.includes("Chromebook " + tag(ids.cal)), "with both tags");
check(/100%/.test(await rowTxt("Ava R.")), "Ava counts as usual");
check(!/100%/.test(await rowTxt("Ben S.")), "neither Chromebook counts for Ben yet: " + (await rowTxt("Ben S.")).slice(0, 60));
await t.screenshot({ path: OUT + "/same-2-teacher.png", fullPage: true });
{ const rb = await t.$("button:has-text('Release scores')"); if (rb) await rb.click(); await t.waitForTimeout(3000); }
check(!!(await until(async () => (await list("asg/" + acode + "/r")).some((x) => x.id === ids.ava))), "Ava got her result");
let rids = (await list("asg/" + acode + "/r")).map((x) => x.id);
check(!rids.includes(ids.ben) && !rids.includes(ids.cal), "no result to either Chromebook on Ben's name");

// --- the Remote: "This one is Ben" on Ben's Chromebook ---
const rem = await t.context().newPage(); rem.on("dialog", (d) => d.accept()); rem.on("pageerror", (e) => logs.push("REMOTE PAGEERROR: " + e.message));
await rem.goto(BASE + "/remote.html?emu&pack=calera");
await rem.waitForSelector("#codesMenu:not([hidden]) .codesrow", { state: "attached", timeout: 30000 }).catch(() => null);
check(await rem.$eval("#rtab-class", (b) => b.classList.contains("rtab-alert")).catch(() => false), "the Remote's Class tab shows a dot");
await rem.click("#rtab-class").catch(() => {});
const fold = await rem.waitForSelector("#codesMenu:not([hidden]) .codesrow", { timeout: 10000 }).catch(() => null);
check(!!fold, "the Remote shows Chromebooks to check");
const ft = await txt(rem, "#codesMenu");
check(/Chromebooks to check/.test(ft) && /Two Chromebooks picked Ben S\./.test(ft) && ft.includes("Chromebook " + tag(ids.ben)) && ft.includes("Chromebook " + tag(ids.cal)), "Two Chromebooks picked Ben S., with both tags");
check(/1 answered · turned in/.test(ft), "how far each one got");
await rem.screenshot({ path: OUT + "/same-3-remote.png" });
await rem.click(".codesdev:has-text('Chromebook " + tag(ids.ben) + "') button:has-text('This one is Ben')");
const dec = await until(async () => { const x = (await get("teacher/" + uid + "/codes/a_" + meta.id)) || {}; return x.d && x.d[ids.ben] && x.d[ids.cal] ? x : null; });
check(!!dec && dec.d[ids.ben].v === 1 && dec.d[ids.cal].v === 0, "saved: Ben's is Ben, the other isn't");
check(await until(async () => (await ck(ids.ben)) === "ok" && (await ck(ids.cal)) === "no"), "both pages are told (from the Remote)");
check(await until(async () => !(await rem.$("#codesMenu:not([hidden])")) && !(await rem.$("#rtab-class.rtab-alert"))), "nothing left on the Remote (and no dot)");
check(!!(await until(async () => (await list("asg/" + acode + "/r")).some((x) => x.id === ids.ben), 20000)), "Ben gets his result now");
rids = (await list("asg/" + acode + "/r")).map((x) => x.id);
check(!rids.includes(ids.cal), "Cal's Chromebook still gets nothing as Ben");
await t.waitForTimeout(2000);
check(/100%/.test(await rowTxt("Ben S.")), "Ben's score is his own (100%), not Cal's wrong answer: " + (await rowTxt("Ben S.")).slice(0, 60));
check(!/picked on two Chromebooks/.test(await txt(t, "#out")), "nothing left on the Assignments page");
await ben.waitForTimeout(1500); check(!/Another Chromebook/.test(await txt(ben, "main")), "Ben's waiting line is gone");

// --- Cal picks his own name ---
await cal.waitForSelector("text=isn't Ben S.", { timeout: 10000 }).catch(() => {});
check(/isn't Ben S\./.test(await txt(cal, "main")), "Cal's screen: this Chromebook isn't Ben S.");
await cal.screenshot({ path: OUT + "/same-4-cal-told.png" });
await cal.click("button:has-text('Pick my own name')");
await cal.waitForSelector(".pname:has-text('Cal T.')", { timeout: 10000 });
await cal.click(".pname:has-text('Cal T.')");
const ce = await until(async () => { const x = await get("asg/" + acode + "/p/" + ids.cal); return x && x.ni === 2 ? x : null; });
check(!!ce && ce.nm === "Cal T." && Object.keys(ce.ans || {}).length === 0, "the same entry is now Cal T., starting clean");
check(await until(async () => (await ck(ids.cal)) === "ok"), "Cal's page is told he's fine");
await answer(cal, true); await turnIn(cal);
check(!!(await until(async () => (await list("asg/" + acode + "/r")).some((x) => x.id === ids.cal), 20000)), "Cal gets his own result");
await t.waitForTimeout(2500);
check(/100%/.test(await rowTxt("Cal T.")), "Cal counts as Cal: " + (await rowTxt("Cal T.")).slice(0, 60));
check(/100%/.test(await rowTxt("Ben S.")), "Ben still 100%");
{ const rb = (await get("asg/" + acode + "/r/" + ids.ben)) || {}; check(!JSON.stringify(rb).includes("Cal"), "Ben's result says nothing about Cal"); }

// --- Ava's battery dies: she opens the test on another Chromebook. "Both are Ava" on the Assignments page ---
const ava2 = await student("Ava R.");
ids.ava2 = (await until(async () => (await list("asg/" + acode + "/p")).find((e) => !Object.values(ids).includes(e.id))) || {}).id;
check(await until(async () => (await ck(ids.ava)) === "held" && (await ck(ids.ava2)) === "held"), "a second Chromebook on Ava: both wait");
await t.waitForTimeout(2000);
check(/Two Chromebooks picked Ava R\./.test(await txt(t, "#out")), "the Assignments page shows it");
await t.click(".asHeldName:has-text('Ava R.') button:has-text('Both are Ava')");
const dv = await until(async () => { const x = ((await get("teacher/" + uid + "/codes/a_" + meta.id)) || {}).d || {}; return x[ids.ava] && x[ids.ava2] ? x : null; });
check(!!dv && dv[ids.ava].v === 1 && dv[ids.ava2].v === 1, "Both are Ava: both count");
check(await until(async () => (await ck(ids.ava)) === "ok" && (await ck(ids.ava2)) === "ok"), "both pages are told");
await t.waitForTimeout(2500);
check(/100%/.test(await rowTxt("Ava R.")) && !/picked on two Chromebooks/.test(await txt(t, "#out")), "Ava keeps her 100% (her first Chromebook's work still counts)");

check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("same-name e2e passed");

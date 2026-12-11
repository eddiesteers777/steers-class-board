// Student codes (Dec 11, test audit #1), end to end against the Firebase emulators.
// The teacher turns codes on and gives a test. Ava and Ben type their own codes. Cal, on another Chromebook, taps
// "Ben S." and types wrong codes: he is held, gets nothing, and his answers never touch Ben's score. A fourth
// Chromebook picks "Cal T." with no card: held until the teacher taps "It's Cal" on the Assignments page. Then, on
// the Remote, the teacher taps "Not Ben" for the impostor. Results go only to the Chromebooks that count.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/codes-e2e.mjs <dir>"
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

// --- the teacher turns codes on ---
const t = await ctx();
const email = "codes" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "cd" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { timeout: 30000 }); await t.waitForTimeout(1500);
await t.click(".sxs a:has-text('Student codes'), #views button[data-v=codes]");   // the Work tab's "Student codes" (the page's own tabs are hidden under the Students menu)
await t.waitForSelector(".asCodesSw input", { timeout: 15000 });
const cd0 = await until(async () => { const x = await get("teacher/" + uid + "/codes/all"); return x && x.c && Object.keys(x.c).length >= 3 ? x : null; });
check(!!cd0 && ["5th|ava r.", "5th|ben s.", "5th|cal t."].every((k) => /^\d{4}$/.test(cd0.c[k])), "every student has a 4-digit code (" + (cd0 ? Object.keys(cd0.c).length : 0) + ")");
check(new Set(Object.values(cd0.c)).size === 3, "all different");
check(!cd0.on, "codes start off");
await t.check(".asCodesSw input"); await t.waitForTimeout(800);
check(!!(await until(async () => ((await get("teacher/" + uid + "/codes/all")) || {}).on === true)), "the switch turns codes on");
check(!(await get("teacher/" + uid + "/rosters/all")).c, "codes aren't in the roster (a linked TV can read rosters)");
const code = (n) => cd0.c["5th|" + n];
const wrong = (n, j) => { let w = String(1000 + ((+code(n) + 1111 * (j + 1)) % 9000)); while (Object.values(cd0.c).includes(w)) w = String(1000 + ((+w + 7) % 9000)); return w; };
await t.screenshot({ path: OUT + "/codes-1-teacher.png", fullPage: true });

// --- a one-question test ---
await t.click(".sxs a:has-text('Assignments'), #views button[data-v=list]");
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
{ const pub = await get("asg/" + acode); check(pub.pin === 1, "its public doc asks for the student code");
  check(!Object.values(cd0.c).some((c) => JSON.stringify(pub).includes('"' + c + '"')), "no codes in what students read"); }
// the teacher watches the results
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);

// --- students ---
async function student(name, pin) {
    const s = await ctx({ width: 1280, height: 800 });
    await s.goto(BASE + "/do.html?emu&c=" + acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector("h1:has-text('Your student code')", { timeout: 10000 });
    if (pin === "skip") await s.click("button:has-text('I don\\'t have my card')");
    else { await s.fill(".pcode", pin); await s.click(".pform button[type=submit]"); }
    return s;
}
const answer = async (s, right) => { await s.waitForSelector(".dq[data-k]", { timeout: 15000 }); const want = right ? it.a : it.ch.find((c) => c !== it.a); await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(400); };
const turnIn = async (s) => { await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 }); };
const ava = await student("Ava R.", code("ava r.")), ben = await student("Ben S.", code("ben s."));
const cal = await student("Ben S.", wrong("ben s.", 0));   // the impostor
const dee = await student("Cal T.", "skip");               // the real Cal, on a Chromebook with no card
const ids = {};
const P = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 4 ? L : null; });
check(!!P && P.length === 4, "four Chromebooks have entries");
const byPin = (pin) => (P || []).find((e) => e.data.pin === pin);
ids.ava = (byPin(code("ava r.")) || {}).id; ids.ben = (byPin(code("ben s.")) || {}).id; ids.cal = (byPin(wrong("ben s.", 0)) || {}).id; ids.dee = ((P || []).find((e) => e.data.ni === 2) || {}).id;
check(Object.values(ids).every(Boolean), "each Chromebook's entry found; the code went in the student's own entry");

// the impostor: told it didn't match, tries twice more, then held
const ck = async (id) => ((await get("asg/" + acode + "/f/" + id)) || {}).ck;
check(await until(async () => (await ck(ids.cal)) === "bad"), "the impostor's page is told the code didn't match");
await cal.waitForSelector("text=didn't match", { timeout: 10000 });
for (let j = 1; j < 3; j++) { await cal.fill(".pcode", wrong("ben s.", j)); await cal.click(".pform button[type=submit]");
    if (j < 2) { await until(async () => (await ck(ids.cal)) === "bad" && ((await get("teacher/" + uid + "/codes/a_" + meta.id)) || { b: {} }).b[ids.cal]?.n === j + 1); await cal.waitForSelector("text=didn't match", { timeout: 10000 }); } }
check(await until(async () => (await ck(ids.cal)) === "held"), "three wrong codes: held");
check(await until(async () => (await get("asg/" + acode + "/f/" + ids.ava))?.ck === "ok" && (await ck(ids.ben)) === "ok"), "Ava's and Ben's codes are OK");
await cal.waitForSelector("text=Ask your teacher to OK this Chromebook", { timeout: 10000 });
check(true, "the impostor's screen says to ask the teacher (work still saves)");
await cal.screenshot({ path: OUT + "/codes-2-impostor.png" });
check(/No student code yet/.test(await txt(dee, "main")), "no card: the student is told the teacher has to OK it");

// answers: Ava right, Ben right, the impostor wrong (as Ben), the real Cal right; all turn in
await answer(ava, true); await answer(ben, true); await answer(cal, false); await answer(dee, true);
for (const s of [ava, ben, cal, dee]) await turnIn(s);
await t.waitForTimeout(4000);
await t.click("button:has-text('Students')").catch(() => {}); await t.waitForTimeout(800);
let res = await txt(t, "#out");
const rowTxt = async (n) => txt(t, "tr:has(td.asNm:has-text('" + n + "'))");
check(/100%/.test(await rowTxt("Ben S.")), "Ben's score is his own (100%): the impostor's wrong answer isn't in it — " + (await rowTxt("Ben S.")).slice(0, 80));
check(!/two devices|2 devices/i.test(await rowTxt("Ben S.")), "Ben's row isn't merged with the impostor's");
check(/2 Chromebooks are waiting for you/.test(res), "the teacher sees 2 Chromebooks waiting");
check(/Picked Ben S\. · 3 wrong codes/.test(res) && /Picked Cal T\. · no code typed/.test(res), "why each is waiting");
check(!/100%/.test(await rowTxt("Cal T.")), "the real Cal's answers don't count yet");
await t.screenshot({ path: OUT + "/codes-3-held.png", fullPage: true });
await t.click(".asHeldRow:has-text('Cal T.') button:has-text(\"It's Cal\")");
check(await until(async () => ((await get("teacher/" + uid + "/codes/a_" + meta.id)) || {}).d?.[ids.dee]?.v === 1), "It's Cal is saved");
await t.waitForTimeout(2500);
check(/100%/.test(await rowTxt("Cal T.")), "after It's Cal, his answers count: " + (await rowTxt("Cal T.")).slice(0, 60));
check(await until(async () => (await ck(ids.dee)) === "ok"), "and his page is told it's OK");

// release: only the Chromebooks that count get a result
// new tests show results on their own after turn-in (Results shown); an older setting has a Release button
{ const rb = await t.$("button:has-text('Release scores')"); if (rb) await rb.click(); await t.waitForTimeout(3000); }
const R = await until(async () => { const L = await list("asg/" + acode + "/r"); return L.length >= 3 ? L : null; });
const rids = (R || []).map((x) => x.id);
check(rids.includes(ids.ava) && rids.includes(ids.ben) && rids.includes(ids.dee), "Ava, Ben and Cal got their results");
check(!rids.includes(ids.cal), "the impostor got nothing");
await ben.waitForTimeout(1500); check(/100%/.test(await txt(ben, "main")), "Ben's page shows his 100%");

// the Remote: "Not Ben" for the impostor
const rem = await t.context().newPage(); rem.on("dialog", (d) => d.accept()); rem.on("pageerror", (e) => logs.push("REMOTE PAGEERROR: " + e.message));
await rem.goto(BASE + "/remote.html?emu&pack=calera");
await rem.waitForSelector("#codesMenu:not([hidden]) .codesrow", { state: "attached", timeout: 30000 }).catch(() => null);
check(await rem.$eval("#rtab-class", (b) => b.classList.contains("rtab-alert")).catch(() => false), "the Remote's Class tab shows a dot");
await rem.click("#rtab-class").catch(() => {});
const fold = await rem.waitForSelector("#codesMenu:not([hidden]) .codesrow", { timeout: 10000 }).catch(() => null);
if (!fold) console.log("DBG remote:", JSON.stringify(await rem.evaluate(() => ({ menu: !!document.getElementById("codesMenu"), hidden: document.getElementById("codesMenu") && document.getElementById("codesMenu").hidden, screens: !!document.getElementById("screens"), html: (document.getElementById("codesMenu") || {}).outerHTML, url: location.href, body: document.body.innerText.slice(0, 300) }))), "logs:", logs.join(" | "));
check(!!fold, "the Remote shows a Chromebook to check");
check(/Ben S\. · 3 wrong codes/.test(await txt(rem, "#codesMenu")) && !/Cal T\./.test(await txt(rem, "#codesMenu")), "only the impostor is still waiting there");
await rem.screenshot({ path: OUT + "/codes-4-remote.png" });
await rem.click("#codesMenu button:has-text('Not Ben')");
check(await until(async () => ((await get("teacher/" + uid + "/codes/a_" + meta.id)) || {}).d?.[ids.cal]?.v === 0), "Not Ben is saved from the Remote");
check(await until(async () => (await ck(ids.cal)) === "no"), "the impostor's page is told");
await cal.waitForSelector("text=isn't Ben S.", { timeout: 10000 }).catch(() => {}); check(/isn't Ben S\./.test(await txt(cal, "main")), "the impostor's screen says it isn't Ben");
check(await until(async () => !(await rem.$("#codesMenu:not([hidden])")) && !(await rem.$("#rtab-class.rtab-alert"))), "nothing left to check on the Remote (and no dot)");
await t.waitForTimeout(2000); check(!/waiting for you/.test(await txt(t, "#out")), "nothing left on the Assignments page");
check(!(await list("asg/" + acode + "/r")).some((x) => x.id === ids.cal), "still no result for the impostor");

check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("student codes e2e passed");

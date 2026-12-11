// Dec 11 (Eddie: some students got into the test without typing its code). End to end on the Firebase emulators.
// Made-up students in 5th period. Checks:
//   1. A test opened from a link (or the QR code) asks for its code; the right code goes on to the names.
//   2. A wrong code there opens that code instead (here: no assignment, so the error).
//   3. Practice from a link goes straight to the names (unchanged).
//   4. A test code typed on the game page (play.html) goes straight to the names.
//   5. The code this Chromebook remembers, opened without typing it, asks for the code on a test.
//   6. Coming back to a test this Chromebook already started goes straight back in.
//   7. Passcode: picking a name then reloading asks for the passcode again; after an answer, a reload doesn't.
// Needs: firebase emulators (firestore 8080, auth 9099, database 9000), the repo served at 127.0.0.1:5000,
// FIREBASE_SDK (firebase@12.1.0 folder), PLAYWRIGHT (path to the playwright package).
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/assign/testcode-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/testcode-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    return p;
}
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const settle = (p) => p.waitForTimeout(1800);
const enc = (v) => v === true || v === false ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(Math.round(v)) } : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };

// teacher: signs in and writes three assignments' public docs
const t = await ctx(null, "teacher");
const email = "code" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const names = { "5th": ["Ava R.", "Ben S.", "Cal T.", "Dee U.", "Eli V."] };
const pool = [{ id: "e2e-1", std: "8.13", q: "Is {(1, 2), (2, 4)} a function?", a: "Yes", ch: ["Yes", "No"], lvl: 1, st: [] }, { id: "e2e-2", std: "8.13", q: "Is {(1, 2), (1, 5)} a function?", a: "No", ch: ["Yes", "No"], lvl: 1, st: [] }, { id: "e2e-3", std: "8.13", q: "Is {(4, 1), (5, 1)} a function?", a: "Yes", ch: ["Yes", "No"], lvl: 1, st: [] }];
const mk = (code, type, title, pass) => C.publicDoc({ code, type, title, status: "open", due: 0, opts: Object.assign({}, C.DEFAULTS, { pass: pass || "" }), skills: [{ k: "s1", std: "8.13", pool, w: 1 }] }, names, "OWNER");
const codes = { test: "411111", pass: "422222", prac: "433333" };
const uid = await t.evaluate(async ({ email, docs }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "tc" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    for (const [code, d] of Object.entries(docs)) await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, d, { owner: cr.user.uid }));
    return cr.user.uid;
}, { email, docs: { [codes.test]: mk(codes.test, "test", "Functions Test"), [codes.pass]: mk(codes.pass, "test", "Functions Test (passcode)", "blue"), [codes.prac]: mk(codes.prac, "practice", "Functions Practice") } });
say("teacher " + uid.slice(0, 6) + " wrote 3 assignments");
const onType = async (p) => (await p.$("input.pcode")) && /Type the code from the board/.test(await txt(p, "main"));
const onNames = async (p) => !!(await p.$(".pname, .pme"));

// 1. a test from a link asks for its code
const a = await ctx({ width: 1366, height: 768 }, "link");
await a.goto(BASE + "/do.html?emu&c=" + codes.test); await a.waitForSelector("input.pcode", { timeout: 30000 }); await settle(a);
check(await onType(a) && !(await onNames(a)), "1. test link asks for the code (no names yet)");
await a.screenshot({ path: OUT + "/1-link-asks.png" });
// 2. a wrong code: that code is opened instead (none here, so the error)
await a.fill("input.pcode", "499999"); await a.press("input.pcode", "Enter"); await a.waitForTimeout(3000);
check(/No assignment has that code/.test(await txt(a, "main")) && !(await onNames(a)), "2. a wrong code doesn't open the test");
// 1b. the right code goes on to the names
await a.fill("input.pcode", codes.test); await a.press("input.pcode", "Enter"); await a.waitForTimeout(2500);
const n1 = await onNames(a);
if (await onType(a)) { await a.fill("input.pcode", codes.test); await a.press("input.pcode", "Enter"); await a.waitForTimeout(2500); }
check(n1 || await onNames(a), "1b. typing the code goes on to the names");
await a.click(".pname:has-text('Ava R.')"); await a.waitForTimeout(2500);
check(!(await onType(a)) && !(await onNames(a)), "1c. picking a name opens the test");
// 6. coming back on the same Chromebook (link again): straight back in
await a.goto(BASE + "/do.html?emu&c=" + codes.test); await a.waitForTimeout(5000);
check(!(await onType(a)) && !(await onNames(a)), "6. coming back to a test this Chromebook started goes straight in");

// 3. practice from a link: straight to the names
const b = await ctx({ width: 1366, height: 768 }, "practice");
await b.goto(BASE + "/do.html?emu&c=" + codes.prac); await b.waitForSelector(".pname, .pme", { timeout: 30000 }).catch(() => {});
check(await onNames(b) && !(await onType(b)), "3. practice from a link goes straight to the names");

// 4. typed on the game page: straight to the names
const g = await ctx({ width: 1366, height: 768 }, "game");
await g.goto(BASE + "/play.html?emu"); await g.waitForSelector("input.pcode", { timeout: 30000 });
await g.fill("input.pcode", codes.test); await g.press("input.pcode", "Enter");
await g.waitForURL(/do\.html/, { timeout: 30000 }).catch(() => {}); await g.waitForSelector(".pname, .pme, input.pcode", { timeout: 30000 }).catch(() => {}); await settle(g);
check(/do\.html/.test(g.url()) && await onNames(g) && !(await onType(g)), "4. a test code typed on the game page goes straight to the names");

// 5. the code this Chromebook remembers, opened without typing: asks for the code
const r = await ctx({ width: 1366, height: 768 }, "remembered");
await r.goto(BASE + "/do.html?emu"); await r.waitForSelector("input.pcode", { timeout: 30000 });
await r.fill("input.pcode", codes.test); await r.press("input.pcode", "Enter"); await r.waitForSelector(".pname, .pme", { timeout: 30000 }).catch(() => {});
const typedOk = await onNames(r);
await r.goto(BASE + "/do.html?emu"); await r.waitForSelector("input.pcode", { timeout: 30000 }); await settle(r);
const pre = await r.inputValue("input.pcode");
await r.click("button.pbtn.go"); await r.waitForTimeout(3500);
check(typedOk && pre === codes.test && await onType(r), "5. a remembered code (not typed) asks for the code on a test");
await r.screenshot({ path: OUT + "/5-remembered-asks.png" });

// 7. passcode: pick a name, reload -> passcode again; after an answer, a reload doesn't ask
const pc = await ctx({ width: 1366, height: 768 }, "passcode");
await pc.goto(BASE + "/do.html?emu"); await pc.waitForSelector("input.pcode", { timeout: 30000 });
await pc.fill("input.pcode", codes.pass); await pc.press("input.pcode", "Enter"); await pc.waitForSelector(".pname", { timeout: 30000 });
await pc.click(".pname:has-text('Dee U.')"); await pc.waitForSelector("input[aria-label='Passcode']", { timeout: 15000 }).catch(() => {});
const askedFirst = !!(await pc.$("input[aria-label='Passcode']"));
let guest = "";
await until(async () => { const j = await fetch(EMU + "/asg/" + codes.pass + "/p?pageSize=50", { headers: H }).then((x) => x.json()).catch(() => ({}));
    const d = (j.documents || []).find((x) => x.fields && x.fields.nm && x.fields.nm.stringValue === "Dee U."); if (d) guest = d.name.split("/").pop(); return !!guest; });
await pc.reload(); await pc.waitForSelector("input.pcode", { timeout: 30000 }); await pc.click("button.pbtn.go"); await pc.waitForTimeout(4000);
check(!!guest && askedFirst && !!(await pc.$("input[aria-label='Passcode']")), "7a. picking a name then reloading asks for the passcode again");
await pc.screenshot({ path: OUT + "/7-passcode-again.png" });
// an answer saved (as if the student answered): a reload goes straight in
await fetch(EMU + "/asg/" + codes.pass + "/p/" + guest + "?updateMask.fieldPaths=ans", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { ans: enc({ s1: { y: "Yes" } }) } }) });
await pc.reload(); await pc.waitForSelector("input.pcode", { timeout: 30000 }); await pc.click("button.pbtn.go"); await pc.waitForTimeout(4000);
check(!(await pc.$("input[aria-label='Passcode']")) && !(await onType(pc)), "7b. after an answer, a reload goes straight back in");

async function until(f, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 400)); } return false; }
await browser.close();
if (logs.length) { console.log("Page errors:"); logs.forEach((l) => console.log("  " + l)); }
console.log(fails.length ? "FAILED " + fails.length : "ALL PASS");
process.exit(fails.length ? 1 : 0);

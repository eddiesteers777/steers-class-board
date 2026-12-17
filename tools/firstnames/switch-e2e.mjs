// First names only (Dec 16): the whole switch on the Rosters page, end to end on the Firebase emulators. Made-up names.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder), PLAYWRIGHT (path to the playwright package).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/firstnames/switch-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/firstnames-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const fails = [], logs = [];
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : v));
const enc = (x) => typeof x === "number" ? (Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x }) : typeof x === "string" ? { stringValue: x } : typeof x === "boolean" ? { booleanValue: x } : Array.isArray(x) ? { arrayValue: { values: x.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enc(v)])) } };
const put = (path, obj) => fetch(EMU + "/" + path, { method: "PATCH", headers: H, body: JSON.stringify({ fields: enc(obj).mapValue.fields }) });
const get = async (path) => { const r = await fetch(EMU + "/" + path, { headers: H }).then((x) => x.json()); return r.fields ? unv({ mapValue: { fields: r.fields } }) : null; };

const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const p = await ctx.newPage(); p.on("pageerror", (e) => logs.push("pageerror: " + e.message)); p.on("dialog", (d) => d.accept());

const email = "fn" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email } } }) });
await p.goto(BASE + "/__t.html?emu");
const uid = await p.evaluate(async ({ email }) => {
    const { auth } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "fn" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    return cr.user.uid;
}, { email });
const T = "teacher/" + uid + "/";
await put(T + "rosters/all", { periods: { "1st": ["Ava R.", "Ben S."], "5th": ["Layla N.", "Layla S.", "Tim D."] }, at: 1 });
await put(T + "flu/setup", { xt: { "1st|Ben S.": 1.5 }, goal: 25 });
await put(T + "flu/acc", { s: { "5th|Layla S.": { c3: 1 } } });
await put(T + "profiles/1st", { v: 1, per: "1st", kids: { "ava-r": { nm: "Ava R.", xp: 40 } } });
await put(T + "track/2026-12-15", { day: "2026-12-15", ev: { e1: { nm: "Ben S.", per: "1st", note: "Ben S. left early" } } });
await put(T + "asg/index", { list: [{ id: "x1", code: "123456", status: "closed" }] });
await put(T + "weekfiles/w1", { title: "Week 9", text: "Ava Ri. is not a student here" });
await put("asg/123456", { owner: uid, kind: "asg", status: "closed", names: { "1st": ["Ava R.", "Ben S."] } });
await put("asg/123456/p/kidA", { per: "1st", ni: 0, nm: "Ava R.", at: 1, done: true });
await put("asg/123456/r/kidA", { pts: 3, of: 4 });

await p.goto(BASE + "/rosters.html?emu");
await p.waitForSelector("#fnBox button.btn.go", { timeout: 30000 });
const btn = p.locator("#fnBox button.btn.go");
check(await btn.isDisabled(), "the button waits while two Laylas would both be Layla");
const box = p.locator("#fnBox input[type=text]");
check(await box.count() === 2, "a box for each Layla", String(await box.count()));
await box.nth(1).fill("Lay"); await box.nth(1).dispatchEvent("change");
await p.waitForTimeout(300);
check(!(await p.locator("#fnBox button.btn.go").isDisabled()), "the button turns on once Layla S. is Lay");
await p.screenshot({ path: OUT + "/1-before.png", fullPage: false });
const dl = p.waitForEvent("download", { timeout: 60000 });
await p.locator("#fnBox button.btn.go").click();
const file = await dl; const saved = OUT + "/" + file.suggestedFilename(); await file.saveAs(saved);
const bk = JSON.parse(fs.readFileSync(saved, "utf8"));
check(bk.docs[T + "rosters/all"].periods["1st"][0] === "Ava R." && bk.docs["asg/123456/p/kidA"].nm === "Ava R.", "the backup has the old names", file.suggestedFilename());
await p.waitForFunction(() => /Done\.|Finished with problems/.test(document.getElementById("fnBox").textContent), null, { timeout: 60000 });
await p.screenshot({ path: OUT + "/2-after.png" });
const say = (await p.textContent("#fnBox")).replace(/\s+/g, " ");
check(/Done\. \d+ saved records/.test(say), "the page says Done", say.slice(0, 220));

const R = await get(T + "rosters/all");
check(JSON.stringify(R.periods) === JSON.stringify({ "1st": ["Ava", "Ben"], "5th": ["Layla", "Lay", "Tim"] }), "rosters are first names, Lay for Layla S.", JSON.stringify(R.periods));
check(JSON.stringify((await get(T + "flu/setup")).xt) === JSON.stringify({ "1st|Ben": 1.5 }), "extra time moved to Ben");
check(JSON.stringify((await get(T + "flu/acc")).s) === JSON.stringify({ "5th|Lay": { c3: 1 } }), "accommodations moved to Lay");
check(JSON.stringify((await get(T + "profiles/1st")).kids) === JSON.stringify({ ava: { nm: "Ava", xp: 40 } }), "game level kept under Ava");
const tr = (await get(T + "track/2026-12-15")).ev.e1;
check(tr.nm === "Ben" && tr.note === "Ben left early", "behavior note renamed, text too", JSON.stringify(tr));
check((await get(T + "weekfiles/w1")).text === "Ava Ri. is not a student here", "other text untouched");
check(JSON.stringify((await get("asg/123456")).names) === JSON.stringify({ "1st": ["Ava", "Ben"] }) || JSON.stringify((await get("asg/123456")).names) === JSON.stringify({ "1st": [] }), "the assignment's public doc renamed");
const e = await get("asg/123456/p/kidA");
check(e.nm === "Ava" && e.done === true && e.ni === 0, "the student's entry: only the name changed", JSON.stringify(e));
check((await get("asg/123456/r/kidA")).pts === 3, "the released score kept");
check(!!(await get(T + "settings/privacy")).firstNames, "the switch is marked done");
await p.reload(); await p.waitForTimeout(2500);
check(/first name only|already a first name/.test((await p.textContent("#fnBox")).replace(/\s+/g, " ")), "after a reload it says done", (await p.textContent("#fnBox")).replace(/\s+/g, " ").slice(0, 120));
check(!logs.length, "no page errors", logs.join(" | "));
await browser.close();
console.log(fails.length ? "FAILED: " + fails.length : "switch-e2e: all passed");
process.exit(fails.length ? 1 : 0);

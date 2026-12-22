// Dec 17 (Eddie: "make things super easy for kids to open it up and start right away ... happen automatically"):
// test corrections made by the hub server (functions-hub/fixAhead.js, op "fix"), with the teacher's Assignments page
// CLOSED from the moment the test is assigned. The real student page (do.html) in Chromium, the Firestore and Auth
// emulators, and the real server code (functions-hub/hub.js + store.js + the copied scoring code in functions-hub/shared,
// exactly as deployed) answering the page's calls in this process.
// Made-up students in 5th period: Ava (one wrong) turns in on Chromebook 1, then opens the TEST on Chromebook 2 and the
// CORRECTIONS on Chromebook 3; Ben never took it; Cal gets everything right; Dot turns in before her results are due
// (Results shown: after the due date) and keeps the page open while the due time passes.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder), PLAYWRIGHT (or PW_SHIM), and functions-hub/node_modules (cd functions-hub && npm ci). Pictures go to <dir>.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/fixserver-e2e.mjs <dir>"
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import { goDo, okAsk } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const C = await import("../../js/assignCore.js");
const { chromium } = process.env.PW_SHIM ? await import(process.env.PW_SHIM) : require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/fixserver-shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], say = (m) => console.log("• " + m);

// the server, as deployed: its scoring code copied in, its own database code, admin access to the emulator
execFileSync(process.execPath, [path.join(ROOT, "tools/hub/share-scoring.mjs")], { stdio: "ignore" });
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const fnReq = createRequire(path.join(ROOT, "functions-hub/package.json"));
const { initializeApp } = fnReq("firebase-admin/app"), { getFirestore } = fnReq("firebase-admin/firestore");
const admin = getFirestore(initializeApp({ projectId: "steers-class-board" }, "fixserver-e2e"));
const { makeHub } = await import("../../functions-hub/hub.js"), { makeStore } = await import("../../functions-hub/store.js");
const hub = makeHub(makeStore(admin), { approved: async () => false });
const HUB = "https://us-central1-steers-class-board.cloudfunctions.net/hub", calls = [];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
async function serveHub(route, tag) {
  const rq = route.request(); if (rq.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS, body: "" });
  const tok = String(rq.headers()["authorization"] || "").replace(/^Bearer\s+/i, ""), part = tok.split(".")[1] || "";
  let auth = null; try { const p = JSON.parse(Buffer.from(part, "base64url").toString("utf8")); auth = { uid: p.user_id || p.sub, token: p }; } catch (e) { /* no sign-in */ }
  const data = (JSON.parse(rq.postData() || "{}").data) || {};
  let body; try { const result = await hub(data, auth); body = { result }; calls.push(tag + " " + data.op + " " + data.code + " → " + result.st + (result.made != null ? " (made " + result.made + ")" : "")); }
  catch (e) { body = { error: { status: String(e.code || "INTERNAL").toUpperCase(), message: e.message } }; calls.push(tag + " " + data.op + " → error " + e.message); }
  say("   server: " + calls[calls.length - 1]);
  return route.fulfill({ status: 200, headers: Object.assign({ "Content-Type": "application/json" }, CORS), body: JSON.stringify(body) });
}
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag) {
  const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 } });
  await c.route(/^https:\/\//, (r) => { const u = r.request().url(); const m = /gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/.exec(u);
    if (u.startsWith(HUB)) return serveHub(r, tag);
    if (m) return r.fulfill({ path: FB + "/" + m[1], contentType: "text/javascript" });
    if (/fonts\.googleapis/.test(u)) return r.fulfill({ body: "", contentType: "text/css" });
    return r.fulfill({ status: 404, body: "" }); });
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|permission/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
  p.on("dialog", (d) => d.accept()); okAsk(p); return p;
}
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const get = async (path) => { const j = await fetch(EMU + "/" + path.replace(/\|/g, "%7C"), { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const CHECK = []; const ok = (name, pass, info) => { CHECK.push((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); say((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); };

// teacher
const t = await ctx(null, "teacher");
const email = "fs" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "fs" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
  await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T.", "Dot W."], "6th": [] }, at: Date.now() });
  return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);
for (let n = 0; n < 5 && !(await t.$(".asKind")); n++) { await t.evaluate(() => document.getElementById("newBtn").click()); await t.waitForTimeout(1500); await t.click(".asBTabs button:has-text('Overview')", { timeout: 4000 }).catch(() => {}); await t.waitForTimeout(800); }
await t.selectOption(".asWho select", "7th").catch((e) => say("class select: " + e.message.split("\n")[0]));
await t.click(".asKind:has-text('Test')"); await t.waitForTimeout(400);
const fixBox = t.locator("label:has-text('Corrections ready') input"); if (await fixBox.count() && !(await fixBox.isChecked())) await fixBox.check();
const work = t.locator("label:has-text('show their work') input"); if (await work.count() && await work.isChecked()) await work.uncheck();
for (const s of ["7.4", "7.5"]) { await t.waitForSelector(".asBRight .asStd:has-text('" + s + "') button:has-text('Add')", { timeout: 20000 }); await t.click(".asBRight .asStd:has-text('" + s + "') button:has-text('Add')"); await t.waitForTimeout(300); }
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(3000);
const idx = (await get("teacher/" + uid + "/asg/index")).list;
const testE = idx.find((x) => x.type === "test"), fixE = idx.find((x) => x.type === "fix");
const def = await get("teacher/" + uid + "/asg/a_" + testE.id);
say("test " + testE.code + ", corrections " + (fixE && fixE.code) + ", fixCode " + def.fixCode);
const FIX = def.fixCode, T = testE.code;


async function student(name, code, vp, tag) { const s = await ctx(vp || { width: 1366, height: 768 }, tag || name); await goDo(s, BASE, code); await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')"); await s.waitForTimeout(1500); return s; }
async function answer(s, it, right) {
  const want = right ? it.a : (it.ch || []).find((c) => c !== it.a);
  if ((await s.$$(".pachoice")).length) await s.click(".pachoice >> nth=" + it.ch.indexOf(want));
  else if (await s.$(".dform input[aria-label='Top number (numerator)']:visible")) {   // a fraction: the sign, a whole number, top and bottom, as a student taps them
    const f = right ? /^([−-])?(\d+)?\{(\d+)\/(\d+)\}$/.exec(String(it.a)) || /^([−-])?()(\d+)\/(\d+)$/.exec(String(it.a)) : null;
    if (right && !f) throw new Error("can't type the fraction " + it.a);
    if (f && f[1]) await s.click(".dform [aria-label='Make it negative']");
    if (f && f[2]) await s.fill(".dform input[aria-label='Whole number']", f[2]);
    await s.fill(".dform input[aria-label='Top number (numerator)']", f ? f[3] : "999"); await s.fill(".dform input[aria-label='Bottom number (denominator)']", f ? f[4] : "7"); }
  else await s.fill(".dform input", right ? String(it.a) : "999999");
  await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
}
/** Take the test on this Chromebook: right[k] says whether question k (in the test's own order) gets the right answer. */
async function takeTest(s, right) {
  await s.waitForSelector(".dq[data-k]", { timeout: 20000 });
  for (let j = 0; j < def.skills.length; j++) {
    if (await s.$(".dqnow") && !(await s.$(".dqpick.open"))) await s.click(".dqnow"); await s.click(".dnq >> nth=" + j).catch(() => {});
    await s.waitForSelector(".dq[data-k]"); const k = +(await s.getAttribute(".dq", "data-k")), i = +(await s.getAttribute(".dq", "data-i"));
    await answer(s, C.itemAt(def.skills[k], i), !!right[k]);
  }
  await s.click(".dturn .pbtn"); await s.waitForTimeout(1500);
  for (let n = 0; n < 3 && !/Turned in/.test(await txt(s, "body")); n++) {   // a confirm step (blank answers, show work) asks once more
    const more = s.locator("button:has-text('Turn it in'), button:has-text('Turn in anyway'), button:has-text('Yes, turn it in'), button:has-text('Turn in')").last();
    if (await more.count()) await more.click().catch(() => {}); await s.waitForTimeout(1500); }
  if (!/Turned in/.test(await txt(s, "body"))) { await s.screenshot({ path: OUT + "/dbg-turnin.png" }); throw new Error("turn in: " + (await txt(s, "body")).slice(0, 400)); }
}
/** Wait (up to ms) until the page's main text matches re. */
async function until(p, re, ms = 20000) { const t0 = Date.now(); let b = ""; while (Date.now() - t0 < ms) { b = await txt(p, "#main"); if (re.test(b)) return b; await p.waitForTimeout(500); } return b; }
const SIZES = [["chromebook", { width: 1366, height: 768 }], ["phone", { width: 390, height: 844 }]];
const shot = async (p, name) => { for (const [nm, vp] of SIZES) { await p.setViewportSize(vp); await p.waitForTimeout(400); await p.screenshot({ path: OUT + "/" + name + "-" + nm + ".png" }); } await p.setViewportSize(SIZES[0][1]); };

// The teacher's Assignments page is closed from here on: nothing below is made by it
await t.close(); say("teacher page closed (before anyone turns in)");

// A. Ava turns in on Chromebook 1 (question 1 wrong, question 2 right): her score and Start corrections, at once
const ava1 = await student("Ava R.", T, null, "ava-cb1"); await takeTest(ava1, { 1: true });
let b = await until(ava1, /Start corrections/);
ok("A. Ava, right after turning in (same Chromebook): Start corrections shows with the teacher's page closed", /Start corrections/.test(b) && /Fix the question you missed/.test(b), b.slice(0, 220));
ok("A. her score shows too (Results shown: at test completion): 10 of 20 points", /10 of 20/.test(b), b.slice(0, 220));
await shot(ava1, "A-ava-cb1-turned-in");
const k0 = await get("asg/" + FIX + "/k/5th|0");
ok("A. her own copy at k/5th|0 (made by the server): question 1 only", !!k0 && JSON.stringify(k0.q) === "[0]", k0 ? "q " + JSON.stringify(k0.q) : "none");

// B. Ava opens the TEST on Chromebook 2: no blank test to take again
const ava2 = await student("Ava R.", T, null, "ava-cb2-test");
b = await until(ava2, /Start corrections/);
ok("B. Ava opens the test on Chromebook 2: 'Turned in on another Chromebook' and Start corrections", /Turned in on another Chromebook/.test(b) && /Start corrections/.test(b), b.slice(0, 220));
ok("B. no blank test on Chromebook 2 (no question, no Turn in button)", !(await ava2.$(".dq[data-k]")) && !(await ava2.$(".dturn")), "");
await shot(ava2, "B-ava-cb2-test");
await ava2.click("button:has-text('Start corrections')"); b = await until(ava2, /0 of 1\s*fixed/);
ok("B. one tap: her corrections open on Chromebook 2 (the 1 question she missed, her test 50%)", /0 of 1\s*fixed/.test(b) && /Your test: 50%/.test(b), b.slice(0, 200));
await shot(ava2, "B-ava-cb2-corrections");

// C. Ava opens the CORRECTIONS code on Chromebook 3
const ava3 = await student("Ava R.", FIX, null, "ava-cb3-fix"); b = await until(ava3, /0 of 1\s*fixed/);
ok("C. corrections code on Chromebook 3: they load", /0 of 1\s*fixed/.test(b) && /Your test: 50%/.test(b), b.slice(0, 200));

// D. Ben never took the test
const ben = await student("Ben S.", FIX, null, "ben"); b = await until(ben, /Turn in the test first|aren't ready/);
ok("D. Ben (never took it) on the corrections: 'Turn in the test first.'", /Turn in the test first/.test(b), b.slice(0, 200));
await shot(ben, "D-ben-not-taken");
const peek = await ben.evaluate(async (code) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  try { await F.getDoc(F.doc(db, "asg", code, "k", "5th|0")); return "read"; } catch (e) { return e.code || "err"; } }, FIX);
ok("D. Ben's Chromebook still can't read Ava's copy", peek !== "read", peek);

// E. Cal gets everything right
const cal = await student("Cal T.", T, null, "cal"); await takeTest(cal, { 0: true, 1: true });
b = await until(cal, /Nothing to correct/);
{ const calE = (await admin.collection("asg/" + T + "/p").where("nm", "==", "Cal T.").get()).docs.map((x) => x.data())[0] || {};
  Object.entries(calE.ans || {}).forEach(([k, a]) => { const it = C.itemAt(def.skills[+k], +a.i); say("   Cal q" + k + ": typed " + JSON.stringify(a.y) + ", key " + JSON.stringify(it && it.a) + ", right " + (it ? C.isRight(it, a.y) : "?") + " · " + String(it && it.q).slice(0, 90)); }); }
ok("E. Cal (all right): 'Nothing to correct'", /Nothing to correct/.test(b), b.slice(0, 200));

// F. Results shown after the due date (not yet): Dot turns in and waits with the page open; the due time passes
await admin.doc("teacher/" + uid + "/asg/a_" + testE.id).update({ "opts.shown": "due", due: Date.now() + 864e5 });
const dot = await student("Dot W.", T, null, "dot"); await takeTest(dot, {});
b = await until(dot, /shares your test results/);
ok("F. results not due yet: Dot sees 'Your corrections open when your teacher shares your test results.'", /shares your test results/.test(b) && !/Start corrections/.test(b), b.slice(0, 200));
const dotIds = (await admin.collection("asg/" + T + "/p").where("nm", "==", "Dot W.").get()).docs.map((x) => x.id);
const dotMade = [await get("asg/" + FIX + "/k/5th|3")].concat(await Promise.all(dotIds.map((id) => get("asg/" + T + "/r/" + id))), await Promise.all(dotIds.map((id) => get("asg/" + FIX + "/r/" + id)))).filter(Boolean);
ok("F. and nothing was made for her (no score, no corrections)", dotIds.length === 1 && !dotMade.length, dotIds.length + " entry, " + dotMade.length + " made");
await shot(dot, "F-dot-results-held");
await admin.doc("teacher/" + uid + "/asg/a_" + testE.id).update({ due: Date.now() - 1000 });
const tF = Date.now(); b = await until(dot, /Start corrections/, 120000);
ok("F. the due time passed (teacher's page still closed): her Start corrections shows by itself, page left open", /Start corrections/.test(b) && /Fix the 2 questions/.test(b), Math.round((Date.now() - tF) / 1000) + " s · " + b.slice(0, 160));
const dk = await get("asg/" + FIX + "/k/5th|3");
ok("F. her own copy: both questions", !!dk && JSON.stringify(dk.q.slice().sort()) === "[0,1]", dk ? "q " + JSON.stringify(dk.q) : "none");
await shot(dot, "F-dot-after-due");

console.log("\nserver calls:\n  " + calls.join("\n  "));
console.log("\n" + CHECK.join("\n"));
if (logs.length) console.log("page logs:\n" + logs.slice(0, 20).join("\n"));
await browser.close();
process.exit(CHECK.some((x) => x.startsWith("FAIL")) ? 1 : 0);

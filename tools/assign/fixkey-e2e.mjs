// Dec 17 (Eddie: "I want it to load for them on any Chromebook no matter what Chromebook they are on"): corrections made
// with the test reach a Chromebook the student never took the test on, with the teacher's Assignments page closed.
// Made-up students (Ava R., Ben S., Cal T.) in 5th period. Ava takes the test on Chromebook 1 (teacher page open, so her
// corrections are made), the teacher page closes, then Ava opens the corrections on Chromebook 2. Ben (didn't take it)
// opens the corrections and sees the waiting screen; his Chromebook can't read Ava's copy.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder), PW_SHIM (a module exporting chromium) or PLAYWRIGHT. Pictures go to <dir>.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/fixkey-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
import { goDo, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = process.env.PW_SHIM ? await import(process.env.PW_SHIM) : require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/fixkey-shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], say = (m) => console.log("• " + m);
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag) {
  const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 } });
  await c.route(/^https:\/\//, (r) => { const u = r.request().url(); const m = /gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/.exec(u);
    if (m) return r.fulfill({ path: FB + "/" + m[1], contentType: "text/javascript" });
    if (/fonts\.googleapis/.test(u)) return r.fulfill({ body: "", contentType: "text/css" });
    return r.fulfill({ status: 404, body: "" }); });
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|permission/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
  p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p); return p;
}
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const get = async (path) => { const j = await fetch(EMU + "/" + path.replace(/\|/g, "%7C"), { headers: H }).then((r) => r.json()); return j.fields ? unv({ mapValue: { fields: j.fields } }) : null; };
const txt = async (p, s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const CHECK = []; const ok = (name, pass, info) => { CHECK.push((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); say((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); };

// teacher
const t = await ctx(null, "teacher");
const email = "fk" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "fk" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
  await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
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
const FIX = def.fixCode;

async function student(name, code, vp, tag) { const s = await ctx(vp || { width: 1366, height: 768 }, tag || name); await goDo(s, BASE, code); await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')"); await s.waitForTimeout(1500); return s; }
async function answer(s, it, right) {
  const want = right ? it.a : (it.ch || []).find((c) => c !== it.a);
  if ((await s.$$(".pachoice")).length) await s.click(".pachoice >> nth=" + it.ch.indexOf(want));
  else if (await s.$(".dform input[aria-label='Top number (numerator)']:visible")) { await s.fill(".dform input[aria-label='Top number (numerator)']", "999"); await s.fill(".dform input[aria-label='Bottom number (denominator)']", "7"); }
  else await s.fill(".dform input", right ? String(it.a) : "999999");
  await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
}
// Ava takes it on Chromebook 1: question 1 wrong, question 2 right
const ava1 = await student("Ava R.", testE.code, null, "ava-cb1");
await ava1.waitForSelector(".dq[data-k]", { timeout: 20000 });
for (let j = 0; j < 2; j++) {
  if (await ava1.$(".dqnow") && !(await ava1.$(".dqpick.open"))) await ava1.click(".dqnow"); await ava1.click(".dnq >> nth=" + j).catch(() => {});
  await ava1.waitForSelector(".dq[data-k]"); const k = +(await ava1.getAttribute(".dq", "data-k")), i = +(await ava1.getAttribute(".dq", "data-i"));
  await answer(ava1, C.itemAt(def.skills[k], i), k === 1);
}
await ava1.click(".dturn .pbtn"); await ava1.waitForTimeout(1500);
for (let n = 0; n < 3 && !/Turned in/.test(await txt(ava1, "body")); n++) {   // a confirm step (blank answers, show work) asks once more
  const more = ava1.locator("button:has-text('Turn it in'), button:has-text('Turn in anyway'), button:has-text('Yes, turn it in'), button:has-text('Turn in')").last();
  if (await more.count()) await more.click().catch(() => {}); await ava1.waitForTimeout(1500); }
if (!/Turned in/.test(await txt(ava1, "body"))) { await ava1.screenshot({ path: OUT + "/dbg-turnin.png" }); throw new Error("turn in: " + (await txt(ava1, "body")).slice(0, 400)); }
say("Ava turned in on Chromebook 1");
await t.waitForTimeout(10000);   // the teacher's page makes her corrections
const kDoc = await get("asg/" + FIX + "/k/5th|0");
ok("teacher page keeps Ava's own copy at k/5th|0", !!kDoc, kDoc ? "questions " + JSON.stringify(kDoc.q) : "none");
await t.close();
say("teacher page closed");

// Ava on Chromebook 2, 3 sizes
const SIZES = [["chromebook", { width: 1366, height: 768 }], ["promethean", { width: 1920, height: 1080 }], ["phone", { width: 390, height: 844 }]];
for (const [nm, vp] of SIZES) {
  const a2 = await student("Ava R.", FIX, vp, "ava-cb2-" + nm); await a2.waitForTimeout(4000);
  const body = await txt(a2, "body");
  ok("Ava's corrections load on another Chromebook (" + nm + ")", !/aren't on this Chromebook|aren't ready yet/.test(body) && /fixed|Question|question/i.test(body), body.slice(0, 160));
  await a2.screenshot({ path: OUT + "/1-ava-other-chromebook-" + nm + ".png" });
  await a2.context().close();
}
// Ben never took the test: waiting screen, and his Chromebook can't read Ava's copy
const ben = await student("Ben S.", FIX, null, "ben"); await ben.waitForTimeout(4000);
const bb = await txt(ben, "body"); ok("Ben (no test yet) sees the waiting screen", /aren't ready yet|aren't on this Chromebook/.test(bb), bb.slice(0, 200));
for (const [nm, vp] of SIZES) { await ben.setViewportSize(vp); await ben.waitForTimeout(400); await ben.screenshot({ path: OUT + "/2-not-ready-" + nm + ".png" }); }
const peek = await ben.evaluate(async (code) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  try { await F.getDoc(F.doc(db, "asg", code, "k", "5th|0")); return "read"; } catch (e) { return e.code || "err"; } }, FIX);
ok("Ben's Chromebook can't read Ava's copy", peek !== "read", peek);
console.log("\n" + CHECK.join("\n"));
if (logs.length) console.log("page logs:\n" + logs.slice(0, 20).join("\n"));
await browser.close();
process.exit(CHECK.some((x) => x.startsWith("FAIL")) ? 1 : 0);

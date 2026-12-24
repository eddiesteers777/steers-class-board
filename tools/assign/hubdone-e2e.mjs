// Dec 17 (Eddie: "there are times when kids finish the corrections or maybe other assignments and it shows up in to do
// rather than done"): a student finishes her test corrections in the real student page (do.html) on a Chromebook that
// isn't the one she took the test on, with the teacher's Assignments page CLOSED, and her hub (hub.html) moves them to
// Done. The Firestore and Auth emulators, the real pages in Chromium, and the real server code (functions-hub/hub.js +
// store.js + the copied scoring code, as deployed) answering the pages' calls in this process.
// Needs: as tools/assign/fixserver-e2e.mjs. Pictures go to <dir>.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/hubdone-e2e.mjs <dir>"
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import { goDo, okAsk } from "./goDo.mjs"; import { door } from "../hub/doors.mjs";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const C = await import("../../js/assignCore.js"), HW = await import("../../js/hubWords.js");
const { chromium } = process.env.PW_SHIM ? await import(process.env.PW_SHIM) : require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/hubdone-shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], say = (m) => console.log("• " + m);

// the server, as deployed: its scoring code copied in, its own database code, admin access to the emulator
execFileSync(process.execPath, [path.join(ROOT, "tools/hub/share-scoring.mjs")], { stdio: "ignore" });
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const fnReq = createRequire(path.join(ROOT, "functions-hub/package.json"));
const { initializeApp } = fnReq("firebase-admin/app"), { getFirestore } = fnReq("firebase-admin/firestore");
const admin = getFirestore(initializeApp({ projectId: "steers-class-board" }, "hubdone-e2e"));
const { makeHub } = await import("../../functions-hub/hub.js"), { makeStore } = await import("../../functions-hub/store.js");
const hub = makeHub(makeStore(admin), { approved: async () => true });   // the teacher link (tLinks) needs an approved teacher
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
  await s.click(".dfturn"); await s.waitForTimeout(1500);
  for (let n = 0; n < 3 && !/Turned in/.test(await txt(s, "body")); n++) {   // a confirm step (blank answers, show work) asks once more
    const more = s.locator("button:has-text('Turn it in'), button:has-text('Turn in anyway'), button:has-text('Yes, turn it in'), button:has-text('Turn in')").last();
    if (await more.count()) await more.click().catch(() => {}); await s.waitForTimeout(1500); }
  if (!/Turned in/.test(await txt(s, "body"))) { await s.screenshot({ path: OUT + "/dbg-turnin.png" }); throw new Error("turn in: " + (await txt(s, "body")).slice(0, 400)); }
}
/** Wait (up to ms) until the page's main text matches re. */
async function until(p, re, ms = 20000) { const t0 = Date.now(); let b = ""; while (Date.now() - t0 < ms) { b = await txt(p, "#main"); if (re.test(b)) return b; await p.waitForTimeout(500); } return b; }
const SIZES = [["chromebook", { width: 1366, height: 768 }], ["phone", { width: 390, height: 844 }]];
const shot = async (p, name) => { for (const [nm, vp] of SIZES) { await p.setViewportSize(vp); await p.waitForTimeout(400); await p.screenshot({ path: OUT + "/" + name + "-" + nm + ".png" }); } await p.setViewportSize(SIZES[0][1]); };


// pen helpers (as tools/assign/fix-e2e.mjs): two short lines of handwriting-like marks count as real work (#15)
async function pen(s, pts) { await s.mouse.move(pts[0][0], pts[0][1]); await s.mouse.down(); for (const [x, y] of pts.slice(1)) await s.mouse.move(x, y, { steps: 3 }); await s.mouse.up(); }
const board = async (s) => (await s.$(".dpad")) || (await s.$("canvas"));
async function writeLine(s, row, n) {
  const cv = await board(s); if (!cv) return; const b = await cv.boundingBox(), y = b.y + 40 + row * 70;
  for (let g = 0; g < n; g++) { const x = b.x + b.width / 2 + g * 40; if (g % 2) await pen(s, [[x, y], [x + 12, y + 15], [x + 24, y + 30]]); else await pen(s, [[x + 12, y], [x + 12, y + 15], [x + 12, y + 30]]); }
  await s.waitForTimeout(250);
}
// her hub, asked the way hub.html asks (op work with her hub sign-in)
const link = (await hub({ op: "tLinks", pers: [["5th", "7th"]] }, { uid, token: { email, email_verified: true, firebase: { sign_in_provider: "google.com" } } })).links["5th"];
const sess = (await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580", again: "2580" })).s;
const hubItem = async (code) => ((await hub({ op: "work", s: sess })).items || []).find((x) => x.code === code) || null;
const fixWords = async () => { const it = await hubItem(FIX); return it ? it.st + " · " + HW.statusWords(it).text : "not on her list"; };

await t.close(); say("teacher page closed (before anyone turns in)");

// A. Ava turns in on Chromebook 1, question 1 wrong
const ava1 = await student("Ava R.", T, null, "ava-cb1"); await takeTest(ava1, { 1: true });
await until(ava1, /Start corrections/);
let w = await fixWords();
ok("A. after turning in: her corrections are on her hub as To do (1 question to fix)", /^new · 1 question to fix$/.test(w), w);

// B. She does them on Chromebook 2 (the corrections code), the real page, real work on the pad
const ava2 = await student("Ava R.", FIX, null, "ava-cb2-fix");
let b = await until(ava2, /0 of 1\s*fixed/);
ok("B. Chromebook 2: her corrections open (0 of 1 fixed)", /0 of 1\s*fixed/.test(b), b.slice(0, 160));
const fdef = await get("teacher/" + uid + "/asg/a_" + fixE.id);
const st = ava2.locator(".dskills button:has-text('Start'), button:has-text('Start')").first(); if (!(await ava2.$(".dq[data-i]")) && !(await ava2.$(".dwhy")) && await st.count()) { await st.click(); await ava2.waitForTimeout(700); }
if (await ava2.$(".dwhy")) { await ava2.click(".dwhyo:has-text('I mixed up a sign')"); await ava2.fill(".dwhyt input", "check each sign before I combine"); await ava2.click(".dwhyf button[type=submit]"); await ava2.waitForSelector(".dq[data-i]", { timeout: 10000 }).catch(() => {}); }
let rights = 0, mid = "";
for (let n = 0; n < 12 && rights < 4; n++) {
  const nx = ava2.locator("button:has-text('Next problem')"); if (await nx.count()) { await nx.click(); await ava2.waitForTimeout(600); }
  if (!(await ava2.$(".dq[data-i]"))) { const s2 = ava2.locator(".dskills button:has-text('Keep going'), .dskills button:has-text('Start'), button:has-text('Keep going')").first(); if (await s2.count()) { await s2.click(); await ava2.waitForTimeout(700); } }
  await ava2.waitForSelector(".dq[data-i]", { timeout: 10000 }).catch(() => {}); if (!(await ava2.$(".dq[data-i]"))) break;
  const k = +(await ava2.getAttribute(".dq", "data-k")), i = +(await ava2.getAttribute(".dq", "data-i")), it = C.itemAt((fdef.skills || [])[k] || def.skills[k], i);
  await writeLine(ava2, 0, 3); await writeLine(ava2, 1, 3); await answer(ava2, it, true); await ava2.waitForTimeout(700);
  const fb = await txt(ava2, ".dfb"); if (/Right/.test(fb)) rights++; else say("  try " + (n + 1) + ": " + (fb || (await txt(ava2, "#main")).slice(0, 200)));
  if (rights === 2 && !mid) { await ava2.waitForTimeout(2500); mid = await fixWords(); }
}
ok("B. halfway (2 of the 4 right Correction Required asks for): still To do (0 of 1 fixed)", /^go · 0 of 1 fixed$/.test(mid), mid);
await ava2.waitForTimeout(3000);
const ents = (await admin.collection("asg/" + FIX + "/p").where("nm", "==", "Ava R.").get()).docs.map((x) => x.data());
const lgAll = ents.flatMap((e) => e.lg || []);
ok("B. the page saved 4 right answers on her question", rights === 4 && lgAll.filter((x) => +x.o === 1).length === 4, rights + " right on the page, " + lgAll.filter((x) => +x.o === 1).length + " saved");
const home = ava2.locator("button:has-text('Back to my list'), button:has-text('All questions'), .dback").first(); if (await home.count()) { await home.click().catch(() => {}); await ava2.waitForTimeout(800); }
b = await txt(ava2, "#main");
ok("B. her page says it's fixed (1 of 1 fixed)", /1 of 1\s*fixed/.test(b), b.slice(0, 200));
await shot(ava2, "B-ava-cb2-all-fixed");

// C. Her hub: Done, as the server works it out with the teacher's page still closed
w = await fixWords();
ok("C. her hub moves the corrections to Done (All 1 fixed)", /^done · All 1 fixed$/.test(w), w);

// D. The real hub page: Done tab lists them, To do doesn't
const hp = await ctx({ width: 1180, height: 860 }, "hub");
await hp.goto(BASE + "/hub.html#" + link); await hp.waitForSelector(".hb-names .pname", { timeout: 20000 });
await hp.locator(".pname", { hasText: "Ava R." }).click(); await hp.waitForSelector(".hb-key", { timeout: 10000 });
for (const d of "2580") await hp.locator(".hb-key", { hasText: new RegExp("^" + d + "$") }).click();
await door(hp, "My work"); await hp.waitForSelector(".hb-home", { timeout: 20000 }); await hp.waitForTimeout(800);   // in through the lobby (Dec 23)
const todo = await hp.locator(".hb-item h2").allTextContents();
ok("D. hub.html To do: the corrections aren't there", !todo.some((x) => /corrections/i.test(x)), JSON.stringify(todo));
await hp.locator(".hb-tab", { hasText: "Done" }).click(); await hp.waitForTimeout(500);
const doneT = await hp.locator(".hb-item h2").allTextContents(), card = hp.locator(".hb-item", { hasText: /corrections/i }).first();
const cardT = (await card.count()) ? (await card.textContent()).replace(/\s+/g, " ") : "";
ok("D. hub.html Done: the corrections are there, 'All 1 fixed'", doneT.some((x) => /corrections/i.test(x)) && /All 1 fixed/.test(cardT), JSON.stringify(doneT) + " · " + cardT.slice(0, 120));
const tcard = hp.locator(".hb-item").filter({ has: hp.locator("h2", { hasText: /^\s*7\.4, 7\.5 test\s*$/ }) }).first(), tcT = (await tcard.count()) ? (await tcard.textContent()).replace(/\s+/g, " ") : "";
ok("D. the test's card says Corrections done and See results (not Start corrections)", /Corrections done/.test(tcT) && /See results/.test(tcT) && !/Start corrections/.test(tcT), tcT.slice(0, 120));
await hp.screenshot({ path: OUT + "/D-hub-done.png" });
if (await card.count()) await card.screenshot({ path: OUT + "/D-hub-done-card.png" });

console.log("\nserver calls:\n  " + calls.filter((x) => !/ work /.test(x)).join("\n  "));
console.log("\n" + CHECK.join("\n"));
if (logs.length) console.log("page logs:\n" + logs.slice(0, 20).join("\n"));
await browser.close();
process.exit(CHECK.some((x) => x.startsWith("FAIL")) ? 1 : 0);

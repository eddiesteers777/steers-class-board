// Student view (Eddie, Dec 14 2026: "a way to see the student view on all assignments and vault raid… not like I am
// participating but just to view it"). End to end on the Firebase emulators with made-up students.
//   A. Assignments: the eye button opens peek.html; the practice run works like a student's page (pick a name, answer)
//      and writes NOTHING: no entry, no work, no anonymous guest.
//   B. Vault Raid: Ava joins and plays; the Remote's ⋯ > Student view shows her screen, live, read only. The room still
//      has one player, and Ava's own entry is untouched.
// Needs: firebase emulators (auth 9099, firestore 8080, database 9000), the repo served at 127.0.0.1:5000,
// FIREBASE_SDK (firebase@12.1.0 folder, trailing slash), PLAYWRIGHT (path to the playwright package).
// Run: node tools/peek/peek-e2e.mjs <shots dir>
import fs from "node:fs"; import { createRequire } from "node:module";
import { okAsk, quietHub } from "../assign/goDo.mjs";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/peek-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const list = async (path) => ((await fetch(EMU + "/" + path + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: unv({ mapValue: { fields: d.fields } }) }));
const get = async (path) => { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; const j = await r.json(); return unv({ mapValue: { fields: j.fields } }); };
const rtGet = async (path) => (await fetch("http://127.0.0.1:9000/" + path + ".json?ns=steers-class-board-default-rtdb", { headers: { Authorization: "Bearer owner" } }).then((r) => r.json()).catch(() => null));
const accounts = async () => ((await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/steers-class-board/accounts:query", { method: "POST", headers: H, body: "{}" }).then((r) => r.json())).userInfo || []);
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx(vp, scale) {
    const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 }, deviceScaleFactor: scale || 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
function watch(p, tag) {
    p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("dialog", (d) => d.accept()); okAsk(p); quietHub(p); return p;
}
const shot = (p, n) => p.screenshot({ path: OUT + "/" + n + ".png" });

// ---- the teacher: signed in, a roster, a practice assignment and a Vault Raid set ----
const tc = await newCtx({ width: 1440, height: 900 }, 2), t = watch(await tc.newPage(), "teacher");
const email = "peek" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu&pack=calera");
const R = String(1000 + Math.floor(Math.random() * 9000)), K = "73" + R, names = { "1st": ["Ava A.", "Ben B.", "Cam C."] }, now = Date.now();
const pool = [3, 5, 8, 11, 6, 9].map((n, i) => ({ id: "pk-" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7), a: "7", lvl: 1, st: ["Subtract " + n + " from both sides.", "x = 7"] }));
const skills = [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1 }];
const def = { id: "pk" + R, code: K, cls: "Math 7", periods: ["1st"], skills, due: 0, status: "open", opened: now, at: now, opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { need: 2 }), title: "One-step equations practice", type: "practice" };
const pub = C.publicDoc(def, names, "OWNER");
const qn = (n) => ({ q: "Q" + n + ": What is " + n + " + " + n + "?", a: String(2 * n), ch: [2 * n, 2 * n + 1, 2 * n + 2, 2 * n + 3].map(String) });
const cats = [{ n: "AL 8.1", clues: [1, 2, 3].map(qn) }, { n: "AL 8.2", clues: [4, 5, 6].map(qn) }];
const uid = await t.evaluate(async ({ email, def, pub, code, names, cats }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "pk" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: names, at: Date.now() });
    await F.setDoc(d("asg/a_" + def.id), def);
    await F.setDoc(d("asg/index"), { list: [{ id: def.id, title: def.title, type: def.type, cls: def.cls, periods: def.periods, code: def.code, status: def.status, at: def.at, due: 0, n: def.skills.length }], at: Date.now() });
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, pub, { owner: u }));
    await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
    await F.setDoc(d("games/s_pk1"), { title: "Week 7 Review", cats, at: Date.now() });
    await F.setDoc(d("games/index"), { sets: [{ id: "pk1", title: "Week 7 Review", cats: 2, clues: 6, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
    return u;
}, { email, def, pub, code: K, names, cats });
say("teacher " + uid + ", practice " + K);
const acct0 = (await accounts()).length;

// ---- A. Assignments: the eye button, then the practice run ----
await t.goto(BASE + "/assign.html?emu");
await t.waitForSelector(".asCardF", { state: "attached", timeout: 30000 });
check(await t.locator(".asCardF button[aria-label^='Student view']").count() === 1, "the assignment card's code row has a Student view button");
await t.locator(".asCard").first().click();
await t.waitForSelector(".asJoinBtns", { timeout: 20000 });
const eye = t.locator(".asJoinBtns button[aria-label^='Student view']").first();
check(await eye.count() === 1, "the open assignment has a Student view button");
await shot(t, "a0-assignment-eye-button");
const [pk] = await Promise.all([tc.waitForEvent("page"), eye.click()]); watch(pk, "peek-a");
await pk.waitForLoadState(); check(/peek\.html\?a=/.test(pk.url()), "it opens the Student view frame", pk.url());
await pk.setViewportSize({ width: 1440, height: 900 });
const fr = pk.frameLocator("#pkFrame");
// Dec 16 (Eddie): no code to type and no name to pick: it opens straight into the work as the teacher
await fr.locator(".dskill").first().waitFor({ timeout: 30000 }); await sleep(800);
check(await fr.locator(".pname").count() === 0, "no name list: it opens straight into the assignment");
check(((await fr.locator("#who").textContent()) || "").trim() === "Teacher", "the name chip says Teacher");
await shot(pk, "a1-practice-opens-as-teacher");
await fr.locator(".dskill").first().click();
await fr.locator(".dform input").first().waitFor({ timeout: 15000 });
{ const fe = await pk.$("#pkFrame"), ff = await fe.contentFrame(), pb = await (await ff.$(".dpad")).boundingBox(), fb = await fe.boundingBox(), k = fb.width / 1366 > 0 ? (await pk.evaluate(() => { const m = /scale\(([0-9.]+)\)/.exec(document.getElementById("pkDev").style.transform); return m ? +m[1] : 1; })) : 1;
  const X = fb.x + (pb.x + pb.width * 0.5) * k, Y = fb.y + (pb.y + pb.height * 0.5) * k;
  await pk.mouse.move(X, Y); await pk.mouse.down(); await pk.mouse.move(X + 120 * k, Y + 60 * k, { steps: 10 }); await pk.mouse.up(); await sleep(300); }
await fr.locator(".dform input").first().fill("7"); await fr.locator(".dform button[type=submit]").first().click();
await sleep(1500); await shot(pk, "a2-practice-answered-chromebook");
const fbTxt = (await fr.locator("#main").textContent()).replace(/\s+/g, " ");
check(/1 of 2 right/.test(fbTxt), "a right answer counts on the student's screen (1 of 2 right)", fbTxt.slice(0, 120));
await pk.click(".pkseg button[data-size=ph]"); await sleep(800); await shot(pk, "a3-practice-phone");
await sleep(3000);   // let any late save try to go out
check((await list("asg/" + K + "/p")).length === 0, "no student entry was written");
check((await list("asg/" + K + "/w")).length === 0, "no saved work was written");
check((await accounts()).length === acct0, "no student guest account was made");
await pk.click(".pkseg button[data-size=cb]");
// A test past its due date: no "type the code" card, no name list, straight to Question 1 with the work pad
{ const KT = "74" + R, tdef = Object.assign({}, def, { id: "pt" + R, code: KT, type: "test", title: "Week 7 - Test", due: now - 4 * 864e5, fixCode: "81" + R,
      skills: [0, 1, 2].map((j) => ({ k: "t" + j, std: "7.10", name: "Q" + (j + 1), w: 1, pool: [j === 2 ? { id: "mc", std: "7.10", q: "Is π rational or irrational?", a: "Irrational", ch: ["Rational", "Irrational"], lvl: 1 } : pool[j]] })) });
  const tpub = C.publicDoc(tdef, names, "OWNER");
  await t.evaluate(async ({ tpub, KT, uid }) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js"); await F.setDoc(F.doc(db, "asg/" + KT), Object.assign({}, tpub, { owner: uid })); }, { tpub, KT, uid });
  await pk.goto(BASE + "/peek.html?a=" + KT);
  const ft = pk.frameLocator("#pkFrame");
  await ft.locator(".dfocus .dpad.dfpad .padbar").waitFor({ timeout: 30000 }); await sleep(800);
  check(await ft.locator(".pcode").count() === 0 && await ft.locator(".pname").count() === 0, "a test opens with no code to type and no name to pick");
  for (let z = 0; z < 2; z++) { await ft.locator(".dqnext").click(); await sleep(900); }
  const tq = ((await ft.locator(".dfq").textContent()) || "").replace(/\s+/g, " ");
  check(/Question 3 of 3/.test(tq) && await ft.locator(".dfocus .dpad.dfpad .padbar").count() === 1, "clicking through to Question 3, the work pad and its pen bar are there", tq.slice(0, 80));
  check(await ft.locator("body.peek").count() === 1 && (await ft.locator(".dfpad .padstage").evaluate((e) => getComputedStyle(e).willChange)) === "auto", "Student view draws the pad as a plain layer");
  await shot(pk, "a4-test-question-3-chromebook");
  await sleep(2000);
  check((await list("asg/" + KT + "/p")).length === 0 && (await list("asg/" + KT + "/w")).length === 0, "the test run wrote nothing"); }
// Corrections made ahead are private to each student, so preview must explain rather than wait for a made-up result.
{ const KF = "82" + R, fdef = Object.assign({}, def, { id: "pf" + R, code: KF, type: "fix", title: "Test corrections",
      fix: { auto: 1, test: "pt" + R, who: {} }, fixOf: "pt" + R });
  const fpub = C.publicDoc(fdef, names, uid);
  await t.evaluate(async ({ fpub, KF }) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js"); await F.setDoc(F.doc(db, "asg/" + KF), fpub); }, { fpub, KF });
  await pk.goto(BASE + "/peek.html?a=" + KF);
  const ff = pk.frameLocator("#pkFrame");
  await ff.getByText("Student view can't show these corrections.").waitFor({ timeout: 10000 });
  check(await ff.getByText(/doesn't use a student's identity or results/).count() === 1, "corrections preview explains why private results are unavailable");
  await pk.click("#pkReload");
  await ff.getByText("Student view can't show these corrections.").waitFor({ timeout: 10000 });
  check((await list("asg/" + KF + "/p")).length === 0, "corrections preview and start over write no student entry"); }
await pk.close();

// ---- B. Vault Raid: Ava plays; the teacher watches her screen ----
const A1 = watch(await tc.newPage(), "remote");
await A1.setViewportSize({ width: 1440, height: 900 });
await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=pk1");
await A1.waitForSelector("text=Open the room", { timeout: 30000 }); await A1.click("text=Open the room");
await A1.waitForSelector("text=Start the game", { timeout: 30000 });
const code = (await get("teacher/" + uid + "/games/room")).code; say("room " + code);
const kc = await newCtx(), kid = watch(await kc.newPage(), "ava");
await kid.goto(BASE + "/play.html?emu&code=" + code);
await kid.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
if (!(await kid.$(".pname"))) { await kid.click("form.pform button.pbtn.go"); await kid.waitForSelector(".pname", { timeout: 20000 }); }
await kid.locator(".pname").first().click();
for (const d of ["1", "2", "3"]) await kid.click(".pkey:text-is('" + d + "')");
await kid.click("button:has-text('Join the game')"); await sleep(3000);
await A1.click("text=Start the game"); await sleep(3000);
await kid.waitForSelector(".pachoice", { timeout: 20000 }); await sleep(800);
const kidQ = ((await kid.textContent(".pq, .pqtext, .pqleft").catch(() => "")) || "").replace(/\s+/g, " ").trim();
say("Ava sees: " + kidQ.slice(0, 60));
const G = await get("teacher/" + uid + "/games/room"), avaId = Object.keys(G.players || {})[0];
const be = (await rtGet("rooms/" + code + "/d")) ? "rt" : "fs"; say("game lives in " + (be === "rt" ? "the Realtime Database" : "Firestore"));
const mine0 = be === "rt" ? await rtGet("rooms/" + code + "/p/" + avaId) : await get("rooms/" + code + "/p/" + avaId);
const anon = async () => (await accounts()).filter((a) => !a.providerUserInfo || !a.providerUserInfo.length).length, anon0 = await anon();
// the Remote: ⋯ beside Ava, then Student view
await A1.locator(".vrprow .vrdots").first().click();
const sv = A1.locator(".vrmi:has-text('Student view')");
check(await sv.count() === 1, "the player menu has Student view");
const [pg] = await Promise.all([tc.waitForEvent("page"), sv.click()]); watch(pg, "peek-g");
await pg.waitForLoadState(); await pg.setViewportSize({ width: 1440, height: 900 });
check(/peek\.html\?g=/.test(pg.url()) && pg.url().includes(avaId), "it opens her screen", pg.url());
const gf = pg.frameLocator("#pkFrame");
await gf.locator(".pachoice").first().waitFor({ timeout: 30000 }); await sleep(1500);
const seeQ = ((await gf.locator(".pq, .pqtext, .pqleft").first().textContent().catch(() => "")) || "").replace(/\s+/g, " ").trim();
check(!!kidQ && seeQ === kidQ, "the teacher sees Ava's question", seeQ.slice(0, 60));
check((await pg.locator("#pkWho option").count()) >= 1 && /Ava/.test(await pg.locator("#pkWho").textContent()), "the Watching list has Ava");
await shot(pg, "b1-vault-raid-watch-chromebook");
// taps do nothing in the frame
await gf.locator(".pachoice").first().click({ force: true, timeout: 3000 }).catch(() => {});
await sleep(800);
// Ava answers on her own Chromebook: the teacher's view follows
{ const box = await kid.$("#padhost canvas:last-of-type") || await kid.$("#padhost canvas"), bb = await box.boundingBox();
  await kid.mouse.move(bb.x + 600, bb.y + 100); await kid.mouse.down(); await kid.mouse.move(bb.x + 820, bb.y + 190, { steps: 12 }); await kid.mouse.up(); }
await kid.locator(".pachoice").first().click(); await kid.click("form.ans button.pbtn.go"); await sleep(4000);
await shot(pg, "b2-vault-raid-after-her-answer");
const kidMain = ((await kid.textContent("#main")) || "").replace(/\s+/g, " ").slice(0, 120), seeMain = ((await gf.locator("#main").textContent()) || "").replace(/\s+/g, " ").slice(0, 120);
check(kidMain.slice(0, 25) === seeMain.slice(0, 25) && !/What is/.test(seeMain.slice(0, 25)), "after her answer the teacher sees her result screen too", seeMain.slice(0, 60));
await pg.click(".pkseg button[data-size=ph]"); await sleep(1500); await shot(pg, "b3-vault-raid-watch-phone");
const G2 = await get("teacher/" + uid + "/games/room");
check(Object.keys(G2.players || {}).length === 1, "still one player in the room");
const mine1 = be === "rt" ? await rtGet("rooms/" + code + "/p/" + avaId) : await get("rooms/" + code + "/p/" + avaId);
check(!!mine0 && !!mine1 && mine1.nm === mine0.nm, "Ava's own entry is still hers");
check((await anon()) === anon0, "watching made no student guest account");
await pg.click(".pkseg button[data-size=cb]");

// Signed in = the page stays on assign.html (signed out goes to the sign-in page) and its list comes up. With five
// tabs open in one browser the list can take a while ("Connecting…"), so it gets 60 s.
{ const tt = watch(await tc.newPage(), "teacher2"); await tt.goto(BASE + "/assign.html?emu"); await tt.waitForSelector(".asCard", { timeout: 60000 }).catch(() => {});
  const onPage = /assign\.html/.test(tt.url()), listed = await tt.locator(".asCard").count() > 0;
  check(onPage, "after Vault Raid the teacher is still signed in on the site", tt.url() + (listed ? "" : " (list still loading)")); await tt.close(); }
// ---- C. Live notes: a check-in open; the teacher watches Ava's screen ----
const NC = "6" + String(10000 + Math.floor(Math.random() * 89999)), AVA = "avaNotesGuest01";
const put = (path, data) => fetch(EMU + "/" + path.replace(/\/[^/]+$/, "") + "?documentId=" + path.split("/").pop(), { method: "POST", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encV(v)])) }) });
const encV = (v) => v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(encV) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encV(x)])) } };
await put("rooms/" + NC, { owner: uid, kind: "notes", status: "play", title: "Guided notes", per: "1st", mode: "roster", names: names["1st"], taken: [0], now: null, ci: { n: 1, q: "Solve: x + 4 = 10", work: true, tool: "", ts: "", ex: 0, wb: 0, tg: 0 }, stp: null, lad: null, at: Date.now() });
await put("rooms/" + NC + "/s/" + AVA, { nm: "Ava A.", ni: 0, at: Date.now() });
const pn = watch(await tc.newPage(), "peek-n"); await pn.setViewportSize({ width: 1440, height: 900 });
await pn.goto(BASE + "/__t.html"); await pn.evaluate(() => { sessionStorage.setItem("anchorboard-emu", "1"); sessionStorage.setItem("focal-emu", "1"); });   // the emulators, as ?emu sets them
await pn.goto(BASE + "/peek.html?n=" + NC + "&u=" + AVA);
const nf = pn.frameLocator("#pkFrame");
await nf.locator("#main").waitFor({ timeout: 20000 }); await sleep(4000);
const nTxt = ((await nf.locator("#main").textContent()) || "").replace(/\s+/g, " ");
check(/x \+ 4 = 10/.test(nTxt), "Live notes: the teacher sees Ava's check-in", nTxt.slice(0, 80));
await shot(pn, "c1-live-notes-watch-chromebook");
check((await list("rooms/" + NC + "/p")).length === 0, "Live notes: nothing written for the watcher");
// the teacher is still signed in on the site after all of it
await t.goto(BASE + "/assign.html?emu"); await t.waitForSelector(".asCard", { timeout: 30000 }).catch(() => {});
check(await t.locator(".asCard").count() > 0, "the teacher is still signed in on the site");

const bad = logs.filter((l) => !/permission|PERMISSION|offline|Could not reach/i.test(l));
console.log(bad.length ? "Page errors:\n" + bad.join("\n") : "No page errors.");
await browser.close();
console.log(fails.length ? "\n" + fails.length + " FAILED" : "\nALL PASSED");
process.exit(fails.length ? 1 : 0);

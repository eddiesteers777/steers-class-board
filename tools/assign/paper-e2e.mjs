// Dec 16 (Eddie: "make a way where the entire background could become a graph? It could become other useful things as
// well"; he picked "Yes, plus a teacher default"). The Paper button on the work pad, the teacher's starting paper, the
// paper saved with the work, and the teacher's replay. Same needs as tools/assign/notebook-e2e.mjs.
// Run: node tools/assign/paper-e2e.mjs <shots dir>
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js"); const W = await import("../../js/padWork.js"); const { goDo, okAsk, quietHub } = await import("./goDo.mjs");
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
def.opts.pap = "graph"; const pub = C.publicDoc(def, names, "OWNER"); pub.opts.pap = "graph";   // as assignPage.js pubDoc adds it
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


const KT = "74" + R, tdef = Object.assign({}, def, { id: "pt" + R, code: KT, type: "test", title: "Week 7 - Test", due: now + 3 * 864e5,
    skills: [0, 1, 2].map((j) => ({ k: "t" + j, std: "8.2", name: "Q" + (j + 1), w: 1, pool: [j === 0 ? { id: "mc", std: "8.2", q: "Is π rational or irrational?", a: "Irrational", ch: ["Rational", "Irrational"], lvl: 1 } : pool[j]] })) });
await t.evaluate(async ({ tpub, KT, uid }) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js"); await F.setDoc(F.doc(db, "asg/" + KT), Object.assign({}, tpub, { owner: uid })); }, { tpub: C.publicDoc(tdef, names, "OWNER"), KT, uid });
const geo = (p) => p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }; return { vw: innerWidth, vh: innerHeight, pad: r(".dfpad"), bar: r(".dfpad .padbar"), dock: r(".dfdock"), note: r(".dfside"), pick: r(".dqpick") }; });
const ov = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
async function draw(p, x0, y0) { await p.mouse.move(x0, y0); await p.mouse.down(); const pts = [[60, -20], [120, 10], [180, -10], [240, 20], [300, 0]]; for (const [dx, dy] of pts) await p.mouse.move(x0 + dx, y0 + dy, { steps: 6 }); await p.mouse.up(); }

// paper layer: how many of its pixels are drawn, and the pad's own state
const paperInfo = (p) => p.evaluate(() => { const c = document.querySelector(".dfpad .paperlayer"); if (!c) return null; const d = c.getContext("2d").getImageData(0, 0, Math.min(c.width, 1000), Math.min(c.height, 500)).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return { n, w: c.width, h: c.height, ppk: document.querySelector(".dfpad").classList.contains("ppk"), title: (document.querySelector(".pbpaper") || {}).title, under: c.nextElementSibling && c.nextElementSibling.className }; });
async function choose(p, k) { await p.click(".pbpaper"); await p.waitForSelector(".padpaper", { timeout: 3000 }); await p.click('.ppopt[data-k="' + k + '"]'); await sleep(250); }

// ---- A. Student view on a Chromebook: the teacher picked Graph for this practice ----
await t.setViewportSize({ width: 1366, height: 768 });
await t.goto(BASE + "/do.html?c=" + K + "&peek=1");
await t.waitForSelector(".dskill", { timeout: 30000 }); await t.locator(".dskill").first().click();
await t.waitForSelector(".dnb .dfpad .padbar .pbpaper", { timeout: 15000 }); await sleep(900);
let pi = await paperInfo(t); console.log(JSON.stringify(pi));
check(pi && pi.ppk && pi.n > 2000 && /Graph/.test(pi.title), "the teacher's Graph paper is on the pad when it opens", JSON.stringify(pi));
check(pi && /mathlayer/.test(pi.under || ""), "the paper sits under the math tools and the ink");
await draw(t, 700, 250);
await shot(t, "1-graph-teacher-default");
await t.click(".pbpaper"); await t.waitForSelector(".padpaper"); await sleep(300);
{ const m = await t.locator(".padpaper").boundingBox(), bar = (await geo(t)).bar; check(m && m.x > bar.x + bar.w && m.y >= 0 && m.y + m.height <= 768, "the Paper menu opens beside the rail, on screen", JSON.stringify(m));
  check(await t.locator(".ppopt").count() === 6, "six papers to pick from"); }
await shot(t, "2-paper-menu");
await t.keyboard.press("Escape"); await sleep(200); check(!(await t.$(".padpaper")), "Escape closes the menu");
for (const k of ["q1", "dots", "lines", "blank", "grid"]) {
    await choose(t, k); pi = await paperInfo(t);
    check(k === "grid" || k === "blank" ? pi.n === 0 && pi.ppk === (k !== "grid") : pi.n > 300 && pi.ppk, k + ": the paper changes", JSON.stringify(pi));
    if (k !== "grid") await shot(t, "3-" + k);
}
// eraser across the paper: the paper stays
await choose(t, "graph"); const before = (await paperInfo(t)).n;
await t.click('.pbt[aria-label="Eraser"]'); await draw(t, 640, 250); check((await paperInfo(t)).n === before, "the eraser rubs out ink, never the paper");
// next problem keeps the student's pick
await t.click('.pbt[aria-label="Pen"]');
// ---- B. A real student saves work on Dots; the saved work says so ----
const sc = await newCtx({ width: 1366, height: 768 }), s = watch(await sc.newPage(), "student");
await goDo(s, BASE, K);
await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname >> nth=0");
await s.waitForSelector(".dskill", { timeout: 15000 }); await s.locator(".dskill").first().click();
await s.waitForSelector(".dnb .dfpad .padbar .pbpaper", { timeout: 15000 }); await sleep(800);
check(/Graph/.test((await paperInfo(s)).title), "the student's pad starts on the teacher's Graph");
await draw(s, 700, 230); await choose(s, "dots"); await draw(s, 700, 330);
await shot(s, "4-student-dots");
await s.fill("input[placeholder='Your answer']", "7"); await s.click("button:has-text('Check')"); await sleep(1500);
{ await s.click("button:has-text('Next')").catch(() => {}); await sleep(800); const p2 = await paperInfo(s), q = await s.textContent(".dfside").catch(() => "");
  check(/Problem 2/i.test(q) && p2 && /Dots/.test(p2.title), "the next problem keeps the student's own pick (Dots)", JSON.stringify(p2)); }
await s.click(".dback"); await sleep(3000);   // leaving the problem saves its work
let wd = null; for (let j = 0; j < 10 && !wd; j++) { const L = await list("asg/" + K + "/w"); wd = L.find((x) => x.v && x.v.w); if (!wd) await sleep(1000); }
const entry = wd && Object.values(wd.v.w)[0], ops = entry ? W.decode(entry.o) : [];
console.log("saved:", entry && entry.o);
check(ops.length && ops[0].g === "graph" && W.paperAt(ops) === "dots", "saved work starts on Graph and ends on Dots", JSON.stringify(ops.filter((o) => o.g)));
// coming back to the problem puts the same paper back (reload: the work comes from the save)
await s.reload(); if (await s.waitForSelector("input.pcode", { timeout: 8000 }).catch(() => null)) await s.press("input.pcode", "Enter");
await s.waitForSelector(".pname", { timeout: 15000 }).then(() => s.click(".pname >> nth=0")).catch(() => {});
await s.waitForSelector(".dskill", { timeout: 30000 }).catch(() => {}); if (await s.$(".dskill")) await s.locator(".dskill").first().click();
await s.waitForSelector(".dnb .dfpad .padbar .pbpaper", { timeout: 15000 }).catch(() => {}); await sleep(900);
pi = await paperInfo(s); check(pi && /Graph/.test(pi.title), "after a reload a new problem starts on the teacher's Graph again", JSON.stringify(pi));
// ---- C. The teacher's replay shows the paper ----
await t.goto(BASE + "/assign.html?emu"); await sleep(3000);
await t.click(".asCard:has-text('" + def.title + "')").catch((e) => say("card: " + e.message)); await sleep(2500);
const rowSel = ".asRow:has-text('" + names["1st"][0].split(" ")[0] + "')";
if (await t.$(rowSel)) { await t.click(rowSel).catch(() => {}); await sleep(1200); }
const wb = t.locator("button:has-text('Work')").first();
if (await wb.count()) {
    await wb.click(); await t.waitForSelector("#prev[open] .asRpCv", { timeout: 5000 }).catch(() => {}); await sleep(600);
    // jump to the end
    await t.evaluate(() => { const b = document.querySelector("#prev[open] input[type=range]"); if (b) { b.value = b.max; b.dispatchEvent(new Event("input", { bubbles: true })); } }); await sleep(400);
    const rp = await t.evaluate(() => { const c = document.querySelector("#prev[open] .asRpCv"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return { n, w: c.width, h: c.height }; });
    check(rp.n > 3000, "the replay shows the student's paper under the ink", JSON.stringify(rp));
    await shot(t, "5-teacher-replay");
} else check(false, "found the Work button on the results");
// the builder has the setting, showing this assignment's Graph
await t.keyboard.press("Escape"); await t.goto(BASE + "/assign.html?emu"); await sleep(3000);
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await sleep(2000);
await t.click("button:has-text('Edit')").catch((e) => say("edit: " + e.message)); await sleep(2000);
const fld = t.locator("label.asField:has-text('Work pad paper')");
if (!(await fld.count())) { await t.locator("button:has-text('Overview')").first().click().catch(() => {}); await sleep(800); }
check(await fld.count() === 1 && (await fld.locator("select").inputValue()) === "graph", "the builder's Work pad paper setting shows Graph");
if (await fld.count()) { await fld.scrollIntoViewIfNeeded(); await fld.screenshot({ path: OUT + "/6-builder-setting.png" }); }
console.log(logs.length ? logs.join("\n") : "No page errors.");
console.log(fails.length ? "FAILED: " + fails.join("; ") : "ALL PASSED");
await browser.close();

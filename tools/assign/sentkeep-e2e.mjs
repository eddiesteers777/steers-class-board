// Dec 14 (Eddie: the free database's 20,000 saves a day ran out before noon): the Assignments page keeps what it already
// sent (js/sentKeep.js, teacher/{uid}/asg/sent_{id}), so opening the page again sends nothing that hasn't changed. End to end
// on the Firebase emulators: a test with results shown when turned in, Ava, Ben and Cal turn it in. The page sends their 3
// results and the Student Progress copies once; a reload sends none of it again (every doc's save time stays the same);
// points set for Ben on another device reach only Ben's result after a reload; Hide results takes them back, and showing
// them again (right after a reload, before the 30-second record save) sends all 3 again.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/assign/sentkeep-e2e.mjs <dir>"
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
const email = "panel" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async (email) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "pn" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava R.", "Ben S.", "Cal T."], "6th": [] }, at: Date.now() });
    return cr.user.uid;
}, email);
await t.goto(BASE + "/assign.html?emu&pack=calera");
await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await t.waitForTimeout(1500);


await t.evaluate(() => document.getElementById("newBtn").click()); await t.click(".asBTabs button:has-text('Overview')");
await t.selectOption(".asWho select", "7th");
await t.click(".asKind:has-text('Test')");
{ const w = t.locator("label:has-text('show their work') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
{ const w = t.locator("label:has-text('Corrections ready') input"); if (await w.count() && await w.isChecked()) await w.uncheck(); }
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
await t.click(row(1) + " >> button.asLikeB"); await t.waitForTimeout(500); await pinMC(2); await pts(2, 5);
await openRow(2); await t.check(row(2) + " >> .asBonus input"); await t.waitForTimeout(300);
await t.click(".asFootBtns button:has-text('Assign it')"); await t.waitForTimeout(2500);
const idx = (await get("teacher/" + uid + "/asg/index")).list, meta = idx.find((m) => m.type === "test"), acode = meta.code;
const def = await get("teacher/" + uid + "/asg/a_" + meta.id);
check(def.skills.length === 3 && +def.skills[2].w === 5 && def.skills[2].bx === 1, "saved: Q1, Q2 10 points, Q3 a 5-point bonus");
const its = def.skills.map((sk) => sk.pool[sk.pin]);
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);

async function student(name, plan) {
    const s = await ctx({ width: 1280, height: 800 });
    await goDo(s, BASE, acode);
    await s.waitForSelector(".pname", { timeout: 30000 }); await s.click(".pname:has-text('" + name + "')");
    await s.waitForSelector(".dq[data-k]", { timeout: 15000 });
    for (let j = 0; j < 3; j++) {
        await pickQ(s, j); await s.waitForTimeout(300);
        const k = +(await s.getAttribute(".dq[data-k]", "data-k")), it = its[k];
        if (plan[k] == null) continue;
        const want = plan[k] ? it.a : it.ch.find((c) => c !== it.a);
        await s.click(".pachoice >> nth=" + it.ch.indexOf(want)); await s.click(".dform button[type=submit]"); await s.waitForTimeout(500);
    }
    await s.click(".dturn .pbtn"); await s.waitForSelector("text=Turned in", { timeout: 10000 });
    await s.close();
}
await student("Ava R.", { 0: true, 1: true, 2: true });
await student("Ben S.", { 0: false, 1: true, 2: true });
await student("Cal T.", { 0: true, 1: true, 2: null });
const P = await until(async () => { const L = await list("asg/" + acode + "/p"); return L.length >= 3 ? L : null; });
check(P && P.length === 3, "3 students turned in");
const devOf = (nm) => P.find((x) => x.data.nm === nm).id;
const rPath = (nm) => "asg/" + acode + "/r/" + devOf(nm);
const ut = async (path) => { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; return (await r.json()).updateTime || null; };
const defPath = "teacher/" + uid + "/asg/a_" + meta.id, recPath = "teacher/" + uid + "/asg/sent_" + meta.id;
const patchDef = async (mask, fields) => { const r = await fetch(EMU + "/" + defPath + "?" + mask.map((m) => "updateMask.fieldPaths=" + m).join("&"), { method: "PATCH", headers: H, body: JSON.stringify({ fields }) }); return r.ok; };
const reload = async () => { await t.reload(); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); };
const NAMES = ["Ava R.", "Ben S.", "Cal T."];

// results shown when turned in (like the live Functions Test), then the page opens
check(await patchDef(["opts.shown"], { opts: { mapValue: { fields: { shown: { stringValue: "done" } } } } }), "results set to show when turned in");
await reload();
const sent1 = await until(async () => { const u = await Promise.all(NAMES.map((n) => ut(rPath(n)))); return u.every(Boolean) ? u : null; }, 20000);
check(!!sent1, "the page sent all 3 results");
const rec = await until(async () => { const x = await get(recPath); return x && x.rel && Object.keys(x.rel).length === 3 && x.sig ? x : null; }, 40000);
check(!!rec, "the record of what was sent is saved: 3 results, the Student Progress copies — " + JSON.stringify(rec && { rel: Object.keys(rec.rel).length, doc: Object.keys(rec.doc || {}), sig: !!rec.sig }));
check(rec && Object.keys(rec.doc || {}).some((k) => k.startsWith("data/i_")) && Object.keys(rec.doc || {}).some((k) => k.startsWith("progress/g_")) && !!rec.doc.res, "it holds each period's Class Data and effort copies, and the summary");
check(rec && Object.keys(rec.rel).every((k) => k.startsWith("asg/" + acode + "/r/")) && Object.values(rec.rel).every((v) => typeof v === "string" && v.length <= 11), "short fingerprints, no student data in the record");
const watchList = NAMES.map(rPath).concat(["teacher/" + uid + "/data/index", "teacher/" + uid + "/progress/index", defPath, recPath],
    Object.keys(rec.doc).filter((k) => k !== "res").map((k) => "teacher/" + uid + "/" + k));
const before = await Promise.all(watchList.map(ut));

// a reload sends nothing again
await reload(); await t.waitForTimeout(12000);
const after = await Promise.all(watchList.map(ut));
const moved = watchList.filter((p, j) => before[j] !== after[j]).map((p) => p.replace(uid, "{uid}").replace(acode, "{code}"));
check(moved.length === 0, "a reload saves nothing again: " + watchList.length + " docs keep their save time" + (moved.length ? " — saved again: " + moved.join(", ") : ""));

// Ben's points set on another device: after a reload only Ben's result is sent
check(await patchDef(["ov"], { ov: { mapValue: { fields: { "5th|#1": { mapValue: { fields: { "0": { integerValue: "5" } } } } } } } }), "5 points for Ben's Q1 saved from another device");
const b0 = await Promise.all(NAMES.map((n) => ut(rPath(n)))), benWas = await get(rPath("Ben S."));
await reload();
const b1 = await until(async () => { const u = await Promise.all(NAMES.map((n) => ut(rPath(n)))); return u[1] !== b0[1] ? u : null; }, 20000);
check(!!b1 && b1[0] === b0[0] && b1[2] === b0[2], "only Ben's result was sent again (Ava's and Cal's stay the same)");
const benR = await get(rPath("Ben S."));
check(benWas && benR && benWas.pts === 10 && benR.pts === 15 && benR.bx === 5 && benR.of === 20, "Ben's result has his new score: 10 → 15 points, + 5 bonus = 20 of 20 — " + JSON.stringify({ was: benWas && benWas.pts, now: benR && benR.pts, bx: benR && benR.bx, of: benR && benR.of }));

// Hide results takes them back; showing them again sends all 3 again, even right after a reload
await t.click(".asCard:has-text('" + def.title + "')").catch(() => {}); await t.waitForTimeout(1500);
let hid = false;
for (const b of await t.$$(".asMoreBtn")) { await b.click().catch(() => {}); await t.waitForTimeout(250); const it = await t.$(".asMenuI:has-text('Hide results')"); if (it) { await it.click(); hid = true; break; } await t.keyboard.press("Escape"); }
check(hid, "tapped Hide results");
const gone = await until(async () => { const u = await Promise.all(NAMES.map((n) => ut(rPath(n)))); return u.every((x) => !x) ? true : null; }, 15000);
check(!!gone, "Hide results took all 3 results back");
await reload(); await t.waitForTimeout(2000);
check(await patchDef(["opts.shown"], { opts: { mapValue: { fields: { shown: { stringValue: "done" } } } } }), "results shown again");
await reload();
const back = await until(async () => { const u = await Promise.all(NAMES.map((n) => ut(rPath(n)))); return u.every(Boolean) ? u : null; }, 20000);
check(!!back, "showing results again sent all 3 again");
await t.screenshot({ path: OUT + "/sentkeep.png" });

check(logs.length === 0, "no page errors" + (logs.length ? ": " + logs.slice(0, 4).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("sentkeep e2e passed");

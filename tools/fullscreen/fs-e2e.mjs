// Dec 15 (Eddie: "require the tab to be put in Full screen for all activities"). End to end on the Firebase emulators
// (firestore 8080, auth 9099, database 9000) with the repo served at 127.0.0.1:5000. Students open each page with
// ?fstest (Playwright browsers skip the gate otherwise, so the other suites run as before).
//   1. Vault Raid: the cover asks first; the tap goes full screen; leaving brings the cover back and nothing behind it
//      takes keys; the leave count reaches the room (Realtime Database rules) and shows on the Remote's Players list,
//      never on the board.
//   2. Assignments: same on a practice; the count lands in the student's own entry (Firestore rules); a practice with
//      the teacher's switch off never asks.
//   3. Live notes and Fact Blitz: the cover asks first; with the switch off it doesn't.
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/fullscreen/fs-e2e.mjs <dir>"
// Env: PLAYWRIGHT (playwright package path), FIREBASE_SDK (firebase@12.1.0 folder with a trailing slash).
import fs from "node:fs"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const C = await import("../../js/assignCore.js");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "/tmp/fs-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const fails = [], logs = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
function dec(f) {
    if (!f) return null;
    if ("nullValue" in f) return null; if ("booleanValue" in f) return f.booleanValue; if ("integerValue" in f) return +f.integerValue; if ("doubleValue" in f) return f.doubleValue; if ("stringValue" in f) return f.stringValue;
    if ("arrayValue" in f) return (f.arrayValue.values || []).map(dec);
    if ("mapValue" in f) return Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, dec(x)]));
    return null;
}
const get = async (p) => { const r = await fetch(EMU + "/" + p, { headers: H }); if (!r.ok) return null; const j = await r.json(); return dec({ mapValue: { fields: j.fields } }); };
const list = async (p) => ((await fetch(EMU + "/" + p + "?pageSize=100", { headers: H }).then((r) => r.json())).documents || []).map((d) => ({ id: d.name.split("/").pop(), v: dec({ mapValue: { fields: d.fields } }) }));
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx() {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    return c;
}
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/i.test(m.text())) logs.push(tag + " " + m.text().slice(0, 200)); }); };
const full = (pg) => pg.evaluate(() => !!document.fullscreenElement);
const coverOn = (pg) => pg.evaluate(() => { const c = document.querySelector(".fgCover"); return !!c && !c.hidden; });
const coverTitle = (pg) => pg.evaluate(() => (document.querySelector(".fgCover h1") || {}).textContent || "");
async function waitCover(pg, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { if (await coverOn(pg)) return true; await sleep(250); } return false; }
await fetch(EMU + "/access?documentId=teacher@example.com", { method: "POST", headers: H, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});

// ---- teacher: roster, a Vault Raid set, two practices, a Live notes room (on and off), two Fact Blitz codes (on and off) ----
const names = ["Ava A.", "Ben B."], R = String(1000 + Math.floor(Math.random() * 8999));
const K1 = "71" + R, K2 = "72" + R, N1 = "73" + R, N2 = "74" + R, F1 = "75" + R, F2 = "76" + R;
const pool = [3, 5, 8, 11].map((n, i) => ({ id: "fs-" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7), a: "7", lvl: 1 }));
const opts = Object.assign({}, C.DEFAULTS, { example: false, pass: "", work: false });
const base = { cls: "Math 7", periods: ["1st"], skills: [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1 }], due: 0, status: "open", opened: Date.now(), at: Date.now() };
const pracOn = C.publicDoc(Object.assign({}, base, { id: "f1", code: K1, title: "Full screen practice", type: "practice", opts }), { "1st": names }, "OWNER");
const pracOff = C.publicDoc(Object.assign({}, base, { id: "f2", code: K2, title: "No full screen practice", type: "practice", opts: Object.assign({}, opts, { fs: false }) }), { "1st": names }, "OWNER");
const cats = [{ n: "AL 7.10", clues: [1, 2, 3, 4].map((n) => ({ q: "What is " + n + " + " + n + "?", a: String(2 * n), ch: [2 * n + 1, 2 * n, 2 * n + 2, 2 * n + 3].map(String) })) }];
const tc = await newCtx(), t0 = await tc.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, cats, docs, notes, flus }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachfs", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
    const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
    await F.setDoc(d("games/s_fs1"), { title: "Full screen check", cats, at: Date.now() });
    await F.setDoc(d("games/index"), { sets: [{ id: "fs1", title: "Full screen check", cats: 1, clues: 4, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
    for (const [code, x] of Object.entries(docs)) await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, x, { owner: u }));
    for (const [code, on] of Object.entries(notes)) await F.setDoc(F.doc(db, "rooms/" + code), { owner: u, kind: "notes", status: "play", title: "Notes", per: "1st", mode: "roster", names, taken: [], fs: on, now: null, ci: null, stp: null, lad: null, at: Date.now() });
    for (const [code, on] of Object.entries(flus)) await F.setDoc(F.doc(db, "flu/" + code), { owner: u, kind: "flu", title: "Facts", mode: "practice", set: "mul", top: 12, secs: 60, goal: 25, tries: 1, counts: "first", fs: on, names: { "1st": names }, status: "open", at: Date.now() });
    return u;
}, { names, cats, docs: { [K1]: pracOn, [K2]: pracOff }, notes: { [N1]: true, [N2]: false }, flus: { [F1]: true, [F2]: false } });
await t0.close();
console.log("• teacher set up (uid " + uid.slice(0, 6) + "…)");

// ---- 1. Vault Raid ----
{
    const A1 = await tc.newPage(); watch(A1, "remote");
    await A1.goto(BASE + "/remote.html?emu&screen=live&period=1st&class=8th&vset=fs1");
    await A1.waitForSelector("text=Open the room", { timeout: 30000 });
    await A1.click(".vpmore summary").catch(() => {});
    check(await A1.locator("text=Students stay in full screen").count() === 1, "1. Vault Raid setup has the full screen switch (on)", String(await A1.locator("label:has-text('Students stay in full screen') input").isChecked().catch(() => "?")));
    await A1.click("text=Open the room");
    await A1.waitForSelector("text=Start the game", { timeout: 30000 }).catch(async (e) => { await A1.screenshot({ path: OUT + "/0-remote-stuck.png" }); console.log(logs.join("\n")); throw e; });
    const room = await get("teacher/" + uid + "/games/room"), code = room.code;
    const kc = await newCtx(), k = await kc.newPage(); watch(k, "kid");
    await k.goto(BASE + "/play.html?emu&fstest&code=" + code);
    check(await waitCover(k), "1. Vault Raid: the cover asks for full screen before anything", await coverTitle(k));
    await k.screenshot({ path: OUT + "/1-vault-first.png" });
    await k.click(".fgGo"); await sleep(600);
    check(await full(k) && !(await coverOn(k)), "1. the tap goes full screen and the cover is gone");
    await k.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
    if (!(await k.$(".pname"))) { await k.click("form.pform button.pbtn.go"); await k.waitForSelector(".pname", { timeout: 20000 }); }
    await k.locator(".pname").first().click();
    for (const d of ["1", "2", "3"]) await k.click(".pkey:text-is('" + d + "')");
    await k.click("button:has-text('Join the game')"); await sleep(2500);
    await A1.click("text=Start the game"); await sleep(3000);
    await k.waitForSelector(".pvdock .pachoice", { timeout: 30000 });
    await k.evaluate(() => document.exitFullscreen()); await sleep(800);
    check(await coverOn(k) && /You left full screen/.test(await coverTitle(k)), "1. leaving full screen brings the cover back", await coverTitle(k));
    // keys behind the cover go nowhere
    const keyed = await k.evaluate(() => { let got = 0; const f = () => { got++; }; document.querySelector("#main").addEventListener("keydown", f); document.querySelector("#main").dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true })); document.querySelector("#main").removeEventListener("keydown", f); return got; });
    check(keyed === 0, "1. a key pressed behind the cover goes nowhere", String(keyed));
    const top = await k.evaluate(() => { const e = document.elementFromPoint(683, 600); return e && e.closest(".fgCover") ? "cover" : (e && e.className) || "?"; });
    check(top === "cover", "1. a tap anywhere lands on the cover, not the game", top);
    await k.screenshot({ path: OUT + "/1-vault-left.png" });
    await sleep(2500);
    await k.click(".fgGo"); await sleep(600);
    check(await full(k) && !(await coverOn(k)), "1. back to full screen, the game is there again", String(await k.$(".pvdock .pachoice") ? "question shown" : "no question"));
    await sleep(11500);   // the count goes up at most every 10 s
    let fsv = ""; for (let i = 0; i < 20 && !fsv; i++) { const G = await get("teacher/" + uid + "/games/room"); const p = G && Object.values(G.players || {})[0]; fsv = (p && p.fs) || ""; if (!fsv) await sleep(1000); }
    check(/^1\.[2-9]$|^1\.\d\d$/.test(fsv), "1. the leave count reached the Remote (Realtime Database rules took fs)", fsv);
    await A1.bringToFront(); await sleep(1500);
    const chip = await A1.locator(".vrfs").first().textContent().catch(() => "");
    check(/Left 1×/.test(chip || ""), "1. the Players list shows ⛶ Left 1×", chip);
    await A1.locator(".vrpr", { has: A1.locator(".vrfs") }).first().screenshot({ path: OUT + "/1-remote-players-chip.png" }).catch(() => {});
    const bc = await newCtx(), b = await bc.newPage(); watch(b, "board");
    await b.goto(BASE + "/board.html?emu"); await sleep(4000);
    check(await b.locator(".vrfs").count() === 0 && !/Left 1×/.test(await b.textContent("body").catch(() => "")), "1. the board never shows it");
    await bc.close(); await kc.close();
}

// ---- 2. Assignments ----
async function openDo(code) {
    const kc = await newCtx(), k = await kc.newPage(); watch(k, "do-" + code);
    await k.goto(BASE + "/do.html?emu&fstest"); await k.waitForSelector("input.pcode", { timeout: 30000 });
    await k.fill("input.pcode", code); await k.press("input.pcode", "Enter");
    return { kc, k };
}
{
    const { kc, k } = await openDo(K1);
    check(await waitCover(k), "2. assignment: the cover asks first once it opens", await coverTitle(k));
    await k.screenshot({ path: OUT + "/2-practice-first.png" });
    await k.click(".fgGo"); await sleep(500);
    await k.waitForSelector(".pname", { timeout: 20000 }); await k.click(".pname:has-text('Ben B.')"); await sleep(2500);
    await k.evaluate(() => document.exitFullscreen()); await sleep(700);
    check(await coverOn(k), "2. leaving full screen covers the work");
    await k.screenshot({ path: OUT + "/2-practice-left.png" });
    await sleep(1500); await k.click(".fgGo"); await sleep(500);
    await k.evaluate(() => document.exitFullscreen()); await sleep(1200); await k.click(".fgGo"); await sleep(400);
    check(await full(k), "2. back in full screen");
    let fsv = ""; for (let i = 0; i < 25 && !fsv; i++) { const l = await list("asg/" + K1 + "/p"); fsv = (l[0] && l[0].v.fs) || ""; if (!/^2\./.test(fsv)) { fsv = ""; await sleep(1000); } }
    check(/^2\.\d+$/.test(fsv), "2. the count (2 leaves) is in the student's own entry (Firestore rules took fs)", fsv);
    await kc.close();
    const o = await openDo(K2); await o.k.waitForSelector(".pname", { timeout: 20000 }); await sleep(1500);
    check(!(await coverOn(o.k)), "2. the teacher's switch off: no cover");
    await o.kc.close();
}

// ---- 3. Live notes and Fact Blitz ----
for (const [url, name, on] of [["/follow.html?emu&fstest&code=" + N1, "Live notes", true], ["/follow.html?emu&fstest&code=" + N2, "Live notes (off)", false], ["/fact.html?emu&fstest&c=" + F1, "Fact Blitz", true], ["/fact.html?emu&fstest&c=" + F2, "Fact Blitz (off)", false]]) {
    const kc = await newCtx(), k = await kc.newPage(); watch(k, name);
    await k.goto(BASE + url);
    const got = on ? await waitCover(k, 20000) : (await sleep(6000), await coverOn(k));
    check(got === on, "3. " + name + ": " + (on ? "the cover asks first" : "no cover"));
    if (got !== on) await k.screenshot({ path: OUT + "/3-fail-" + name.replace(/\W+/g, "-").toLowerCase() + ".png" });
    if (on) await k.screenshot({ path: OUT + "/3-" + name.replace(/\W+/g, "-").toLowerCase() + ".png" });
    if (on && got) { await k.click(".fgGo"); await sleep(500); check(await full(k) && !(await coverOn(k)), "3. " + name + ": the tap goes full screen"); }
    await kc.close();
}

await browser.close();
const bad = logs.filter((l) => /PAGEERROR/.test(l));
if (logs.length) console.log("logs:\n" + logs.slice(0, 15).join("\n"));
check(!bad.length, "no page errors", bad.slice(0, 3).join(" | "));
console.log(fails.length ? "FAILED: " + fails.join("; ") : "fs-e2e: ALL PASS");
process.exit(fails.length ? 1 : 0);

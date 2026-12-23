// Dec 22 (phase 4 of the student screens audit): the live wall. The real assign.html and do.html in Chromium with the
// Firestore, Auth and Realtime Database emulators (database.rules.json applied): the teacher opens the wall on a test,
// two students write on real pages, and a class of simulated students writes beside them, so the data the wall
// downloads can be measured. Made-up names.
// Needs what tools/assign/fixserver-e2e.mjs needs, plus DATABASE_NODE (…/node_modules/firebase) and the emulator on 9000.
// Run: node tools/assign/wall-e2e.mjs <dir> [wall|practice|class]
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { goDo, okAsk, quietHub } from "./goDo.mjs";
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const C = await import("../../js/assignCore.js"), L = await import("../../js/wallCore.js"), W = await import("../../js/padWork.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/wall-e2e", PART = process.argv[3] || ""; fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const fnReq = createRequire(path.join(ROOT, "functions-hub/package.json")), { initializeApp } = fnReq("firebase-admin/app"), { getFirestore } = fnReq("firebase-admin/firestore");
const admin = getFirestore(initializeApp({ projectId: "steers-class-board" }, "wall-e2e")), NS = "steers-class-board-default-rtdb", H = { Authorization: "Bearer owner" };
const rt = (p, o) => fetch("http://127.0.0.1:9000/" + p + ".json?ns=" + NS, Object.assign({ headers: H }, o)).then((r) => r.json());
await fetch("http://127.0.0.1:9000/.settings/rules.json?ns=" + NS, { method: "PUT", headers: H, body: fs.readFileSync(path.join(ROOT, "database.rules.json")) });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] }), FONTS = process.env.FONTS_DIR || "";
async function ctx(vp, tag) {
    const c = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width < 500 });
    await c.route(/^https:\/\//, (r) => { const u = r.request().url(), m = /gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/.exec(u);
        if (m) { if (/database/.test(m[1])) c.rtdb = (c.rtdb || 0) + 1; return r.fulfill({ path: FB + "/" + m[1], contentType: "text/javascript" }); }
        if (/fonts\.googleapis/.test(u)) return FONTS ? r.fulfill({ path: FONTS + "/all.css", contentType: "text/css" }) : r.fulfill({ body: "", contentType: "text/css" });
        if (FONTS && /fonts\.gstatic/.test(u)) return r.fulfill({ path: FONTS + "/" + u.split("/").pop(), contentType: "font/woff2", headers: { "access-control-allow-origin": "*" } });
        return r.fulfill({ status: 404, body: "" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" })); await quietHub(c);
    const p = await c.newPage(); p.c = c; p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message)); okAsk(p); return p;
}
const FIRST = ["Ava", "Ben", "Cal", "Dot", "Eli", "Fay", "Gus", "Hana", "Ian", "Jo", "Kai", "Lena", "Max", "Nia", "Omar", "Pia", "Quin", "Rosa", "Sam", "Tess", "Uma", "Vic", "Wren", "Xan", "Zoe"], n6 = () => String(100000 + Math.floor(Math.random() * 899999)), T = n6();
const Q = (q, a, ch) => ({ std: "8.1", name: q.slice(0, 40), w: 5, pin: 0, pool: [C.cleanItem({ q, a, ch: ch || [], st: ["Work it out.", "Answer: " + a] })] });
const skills = [Q("Solve 2x + 3 = 11.", "x = 4", ["x = 4", "x = 7", "x = 8", "x = −4"]), Q("What is 15% of 80?", "12"), Q("Simplify −3 + 10.", "7"), Q("What is 4³?", "64")].map((s, i) => Object.assign({ k: "s" + i }, s));
const test = { id: "tst", code: T, type: "test", title: "Unit 3 Test: Equations", cls: "8th", periods: ["4th", "5th"], status: "open", due: 0, skills, opts: Object.assign({}, C.DEFAULTS, C.TEST_NEW, { shuffle: false, work: true, tl: 0, fs: false }) };
const NAMES = { "4th": ["Ivy"], "5th": FIRST }, put = (p, d, o) => admin.doc(p).set(JSON.parse(JSON.stringify(d)), o || {});

// ---------- the teacher ----------
const t = await ctx({ width: 1366, height: 768 }, "teacher"), email = "wl" + Date.now() + "@example.com"; await put("access/" + email, { email, from: "added" });
await t.goto(BASE + "/__t.html?emu");
const uid = await t.evaluate(async ([email, names]) => {
    sessionStorage.setItem("anchorboard-emu", "1");
    const { auth, db } = await import("/js/firebase.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F2 = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "wl" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F2.setDoc(F2.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: Object.assign({ "1st": [], "2nd": [], "6th": [] }, names), at: Date.now() }); return cr.user.uid;
}, [email, NAMES]);
await rt("hosts/" + uid, { method: "PUT", body: "true" });
await put("teacher/" + uid + "/asg/index", { list: [{ id: "tst", code: T, type: "test", title: test.title, cls: "8th", status: "open", periods: test.periods, at: Date.now() }] }); await put("teacher/" + uid + "/asg/a_tst", test); await put("asg/" + T, C.publicDoc(test, NAMES, uid));
let heard = 0, msgs = 0; const cdp = await t.c.newCDPSession(t); await cdp.send("Network.enable"); const socks = new Set();
cdp.on("Network.webSocketCreated", (e) => { if (/:9000/.test(e.url)) socks.add(e.requestId); }); cdp.on("Network.webSocketFrameReceived", (e) => { if (socks.has(e.requestId)) { heard += e.response.payloadData.length; msgs++; } });
await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector(".asCard:has-text('Unit 3 Test')", { timeout: 30000 }); await t.click(".asCard:has-text('Unit 3 Test')"); await t.waitForSelector(".asWallBtn"); await t.click(".asPerSeg button:has-text('5th')");
const tileOf = (nm) => ".wwTile:has(.wwH b:text-is('" + nm + "'))", tx = (p, s) => p.textContent(s).then((x) => (x || "").replace(/\s+/g, " ").trim(), () => ""), ink = (s) => t.$eval(s + " canvas", (c) => { const g = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < g.length; i += 4) if (g[i] < 90 && g[i + 1] < 90) n++; return n; }).catch(() => 0);
const until = async (f, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await wait(150); } return false; };
async function student(vp, tag, nm, per = "5th") { const p = await ctx(vp, tag); await goDo(p, BASE, T); await p.click(".pname:has-text('" + per + " period')"); await p.click(".pname:has-text('" + nm + "')"); await p.waitForSelector(".dqnow", { timeout: 20000 }); await wait(400); return p; }
async function write(p, dy = 0) { const B = await p.evaluate(() => { const r = document.querySelector("#padhost, .ppaper").getBoundingClientRect(); return { r: r.right, t: r.top }; }), x = B.r - 230, y = B.t + (B.r < 500 ? 60 : 170) + dy; for (const d of [0, 40]) { await p.mouse.move(x, y + d); await p.mouse.down(); await p.mouse.move(x + 40, y + d + 14, { steps: 5 }); await p.mouse.move(x + 130, y + d - 8, { steps: 6 }); await p.mouse.up(); } }

if (!PART || PART === "wall") {
    const [ava, ben, ivy] = await Promise.all([student({ width: 1366, height: 768 }, "ava", "Ava"), student({ width: 390, height: 844 }, "ben", "Ben"), student({ width: 1366, height: 768 }, "ivy", "Ivy", "4th")]);
    await write(ava); await wait(2500); check(!ava.c.rtdb && !(await rt("walls/" + T)), "wall closed: the student's page loads nothing for it and sends nothing");
    await ava.evaluate(() => { document.querySelector("#main").dataset.mark = "1"; const c = document.querySelector(".dfdock .pachoice"); c && (c.dataset.mark = "1"); });
    await t.click(".asWallBtn"); await t.waitForSelector(".ww");
    check(await until(async () => (await ink(tileOf("Ava") + " .wwPic")) > 50), "opened: what Ava had already written shows (" + (await ink(tileOf("Ava") + " .wwPic")) + " dark dots)");
    check(await ava.evaluate(() => !!document.querySelector(".dfdock .pachoice[data-mark]")), "opening the wall doesn't redraw her page"); check((await tx(t, tileOf("Ava") + " .wwQn")) === "Q1" && /0 of 4/.test(await tx(t, tileOf("Ava") + " .wwF")), "her tile says Q1 and 0 of 4 answered");
    check(await until(async () => /No work yet/.test(await tx(t, tileOf("Ben") + " .wwPic"))), "Ben has the question open and nothing written: \"No work yet\"");
    const a0 = await ink(tileOf("Ava") + " .wwPic"), t0 = Date.now(); await write(ben); check(await until(async () => (await ink(tileOf("Ben") + " .wwPic")) > 50), "Ben's lines show " + ((Date.now() - t0) / 1000).toFixed(1) + " s after he starts"); check((await tx(t, tileOf("Ben") + " .wwSt")) === "Writing", "and his tile says Writing");
    await write(ava, 90); await until(async () => (await rt("walls/" + T + "/s").then((s) => Object.values(s || {}).some((v) => v.n === 0 && L.linesOf(v).length === 4)))); const s = await rt("walls/" + T + "/s"), av = Object.values(s).find((v) => v.n === 0);
    check(L.linesOf(av).length === 4 && Object.keys(av).sort().join() === "a,k,n,o,p", "in the database: her 4 lines, her spot and period, no name (" + Object.keys(av).sort() + ")");
    await ava.click(".pabtn, .dfdock .pabox button:has-text('Undo')").catch(() => {}); await ava.keyboard.press("Control+z"); check(await until(async () => { const v = Object.values((await rt("walls/" + T + "/s")) || {}).find((x) => x.n === 0); return v && W.strokesAt(L.opsOf(v)).length === 3; }), "Undo takes the line off the wall too");
    await t.screenshot({ path: OUT + "/wall-two.png" });
    await ava.click(".dfdock .pachoice >> nth=0"); await ava.click(".dform button[type=submit], .dfdock button:has-text('Save')"); check(await until(async () => (await tx(t, tileOf("Ava") + " .wwQn")) === "Q2" && /1 of 4/.test(await tx(t, tileOf("Ava") + " .wwF"))), "she saves and moves on: Q2, 1 of 4 answered (" + (await tx(t, tileOf("Ava"))) + ")");
    await write(ivy); await wait(2500); check(Object.values((await rt("walls/" + T + "/s")) || {}).every((v) => v.p === "5th") && !(await t.$(tileOf("Ivy"))), "4th period's pads are not sent while the wall is on 5th");
    // big
    await t.click(tileOf("Ben")); await t.waitForSelector(".wwBig:not([hidden]) canvas"); check(/Solve 2x \+ 3 = 11\./.test(await tx(t, ".wwInfo")) && /No answer saved yet/.test(await tx(t, ".wwInfo")) && /Key: x = 4/.test(await tx(t, ".wwInfo")), "tapped: Ben big, with the question, no answer yet and the key (" + (await tx(t, ".wwInfo")) + ")");
    const b0 = await ink(".wwPicB"); await write(ben, 110); check(await until(async () => (await ink(".wwPicB")) !== b0), "the big one is live too"); await t.screenshot({ path: OUT + "/wall-big.png" });
    await t.keyboard.press("ArrowRight"); await wait(200); check((await tx(t, ".wwBigN")) !== "Ben", "right arrow: the next student (" + (await tx(t, ".wwBigN")) + ")"); await t.keyboard.press("Escape"); check(await t.$(".ww") && !(await t.$(".wwBig:not([hidden])")), "Escape goes back to the wall, not out of it");
    await t.click(".wwCtl button:has-text('Hide names')"); check(!/Ava|Ben/.test(await tx(t, ".ww")), "Hide names: no names anywhere on it"); await t.click(".wwCtl button:has-text('Show names')");
    // a save from this page while the wall is open keeps the mark
    check((await admin.doc("asg/" + T).get()).data().wall > 0, "the assignment is marked open for the wall");
    await ben.close(); check(await until(async () => /Left the page/.test(await tx(t, tileOf("Ben") + " .wwSt"))), "Ben closes his page: the tile says so and keeps his work"); check((await ink(tileOf("Ben") + " .wwPic")) > 50, "his work is still up");
    // the teacher's connection drops: the server erases the wall; it comes back on its own, with everything on it
    const net = (f) => t.evaluate(async (f) => { const { rtdb } = await import(performance.getEntriesByType("resource").map((e) => e.name).find((u) => /roomsRt\.js/.test(u))), R = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"); R[f](await rtdb()); }, f);
    await net("goOffline"); check(await until(async () => !(await rt("walls/" + T))) && /Connection lost/.test(await tx(t, ".wwMsg")) && (await ink(tileOf("Ben") + " .wwPic")) > 50, "the teacher's connection drops: the server erases the wall, the page says so and keeps the last work up");
    await write(ava); await net("goOnline"); check(await until(async () => Object.values((await rt("walls/" + T + "/s")) || {}).some((v) => v.n === 0 && L.linesOf(v).length === 2)) && !(await t.isVisible(".wwMsg")), "back on: it opens again by itself and Ava's whole pad comes up once more");
    await ava.click(".dfturn"); check(await until(async () => (await tx(t, tileOf("Ava") + " .wwSt")) === "Turned in"), "turned in shows on the tile");
    await t.click(".wwX"); check(!(await t.$(".ww")) && (await until(async () => !(await rt("walls/" + T)))), "closed: everything on it is erased from the database"); check(await until(async () => !(await admin.doc("asg/" + T).get()).data().wall), "and the mark is off");
    const un = await t.evaluate(() => [...document.body.children].filter((x) => x.inert).map((x) => x.id).join()); check(un === "tbSide,tbSettings" && await t.isVisible(".asWallBtn"), "the page under it works again (only its own closed panels are off: " + un + ")"); await ivy.close(); await ava.close();
}
if (!PART || PART === "practice") {   // practice: the standard and percent in place of a question number
    const code = n6(), prac = Object.assign({}, test, { id: "prc", code, type: "practice", title: "Equations practice", periods: ["5th"], opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { fs: false }) });
    await put("teacher/" + uid + "/asg/a_prc", prac); await put("asg/" + code, C.publicDoc(prac, { "5th": FIRST }, uid)); await put("teacher/" + uid + "/asg/index", { list: [test, prac].map((d) => ({ id: d.id, code: d.code, type: d.type, title: d.title, cls: "8th", status: "open", periods: d.periods, at: Date.now() })) });
    const p = await ctx({ width: 1366, height: 768 }, "practice"); await goDo(p, BASE, code); await p.click(".pname:has-text('Cal')"); await p.click(".dskill >> nth=1"); await p.waitForSelector(".dfpad"); await write(p);
    await t.reload(); await t.waitForSelector(".asCard:has-text('Equations practice')", { timeout: 30000 }); await t.click(".asCard:has-text('Equations practice')"); await t.click(".asWallBtn");
    check(await until(async () => (await ink(tileOf("Cal") + " .wwPic")) > 50) && (await tx(t, tileOf("Cal") + " .wwQn")) === "8.1" && /0%/.test(await tx(t, tileOf("Cal") + " .wwF")), "practice: Cal's work, on 8.1, 0% (" + (await tx(t, tileOf("Cal"))) + ")");
    await t.click(tileOf("Cal")); check(/What is 15% of 80\?/.test(await tx(t, ".wwInfo")), "practice, big: the problem Cal has (" + (await tx(t, ".wwInfo")) + ")"); await t.screenshot({ path: OUT + "/wall-practice.png" });
    await t.keyboard.press("Escape"); await t.keyboard.press("Escape"); check(await until(async () => !(await t.$(".ww")) && !(await rt("walls/" + code))), "Escape twice closes the wall and erases it"); await p.close();
}
if (!PART || PART === "class") {   // a full class writing at once
    const F = process.env.DATABASE_NODE || "/tmp/rt/node_modules/firebase", A1 = await import(F + "/app/dist/index.mjs"), A2 = await import(F + "/auth/dist/node/index.mjs").catch(() => import(F + "/auth/dist/index.mjs")), A3 = await import(F + "/database/dist/index.mjs");
    const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(9), kids = [];
    for (let i = 0; i < FIRST.length; i++) {
        const app = A1.initializeApp({ apiKey: "x", projectId: "steers-class-board", databaseURL: "https://" + NS + ".firebaseio.com" }, "kid" + i + Date.now()), auth = A2.initializeAuth ? A2.initializeAuth(app, { persistence: A2.inMemoryPersistence }) : A2.getAuth(app); A2.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); const u = (await A2.signInAnonymously(auth)).user.uid, db = A3.getDatabase(app); A3.connectDatabaseEmulator(db, "127.0.0.1", 9000);
        await put("asg/" + T + "/p/" + u, { per: "5th", ni: i, nm: "", at: Date.now(), lg: [], done: false, ans: i % 3 ? { 0: { i: 0, y: "x = 4", at: Date.now() } } : {} }); kids.push({ u, db, i, ops: [], sent: null, t: 0, on: false, q: i % 4 });
    }
    // work that looks like algebra: about 12 marks a line, 20 marks a minute (a student who never stops)
    const mark = (k) => { const n = k.ops.length, x0 = 60 + (n % 12) * 46, y0 = 60 + Math.floor(n / 12) * 85, a0 = r() * 6, p = Array.from({ length: 8 + Math.floor(r() * 10) }, (_, j) => [Math.round(x0 + 14 * Math.cos(a0 + j * 0.45) + j * 0.6), Math.round(y0 + 20 * Math.sin(a0 + j * 0.45))]); k.ops.push({ t: k.t += 3000, s: { c: W.COLORS[0], w: 3, p } }); };
    kids.forEach((k) => { for (let j = Math.floor(r() * 30); j > 0; j--) mark(k); });
    await t.click(".asWallBtn"); await t.waitForSelector(".ww"); await until(async () => !!(await rt("walls/" + T + "/on")));
    const send = async (k) => { const p = L.plan(k.sent, { k: k.q + "_0", ops: k.ops }); if (!p) return; k.sent = p.next; const ref = A3.ref(k.db, "walls/" + T + "/s/" + k.u), a = A3.serverTimestamp(); await (p.set ? A3.set(ref, Object.assign({ n: k.i, p: "5th", a }, p.set)) : A3.update(ref, Object.assign({ a }, p.add))); };
    await Promise.all(kids.map(send)); check(await until(async () => (await t.$$(".wwTile canvas")).length >= 23), "a class of 25: every pad with work is up (" + (await t.$$(".wwTile canvas")).length + ")"); await wait(1200);
    const fit = await t.evaluate(() => { const g = document.querySelector(".wwGrid"), c = [...g.children].map((x) => x.getBoundingClientRect()); return { cols: new Set(c.map((x) => Math.round(x.left))).size, wide: document.querySelector(".wwMain").scrollWidth <= document.querySelector(".wwMain").clientWidth, seen: c.filter((x) => x.bottom <= innerHeight).length }; }); check(fit.seen === 25 && fit.wide, "the whole class shows at once, nothing off the side (" + JSON.stringify(fit) + ")");
    await t.screenshot({ path: OUT + "/wall-class.png" });
    const h0 = heard, m0 = msgs, SECS = 36, long = await t.evaluateHandle(() => { const o = { n: 0, max: 0 }; new PerformanceObserver((l) => l.getEntries().forEach((e) => { o.n += e.duration; o.max = Math.max(o.max, e.duration); })).observe({ entryTypes: ["longtask"] }); return o; });
    for (let s = 0; s < SECS; s += 3) { await Promise.all(kids.map((k, j) => wait((j % 10) * 250).then(() => { mark(k); return send(k); }))); await wait(500); }
    const lt = await long.jsonValue(), bytes = heard - h0, m = msgs - m0, wire = bytes + m * 60, per = wire / SECS * 2700; // 60: TLS and frame bytes on each message
    console.log("INFO " + SECS + " s, 25 students, 20 marks a minute each: " + m + " messages, " + Math.round(bytes / 1024) + " KB of text, about " + Math.round(wire / 1024) + " KB on the wire; a 45-minute class nonstop is about " + (per / 1e6).toFixed(1) + " MB");
    check(per < 30e6, "a class nonstop stays under 30 MB (360 MB a day is free)"); check(lt.max < 400, "the teacher's page stays smooth (longest pause " + Math.round(lt.max) + " ms, busy " + Math.round(lt.n / SECS / 10) + "%)");
    await t.selectOption(".wwOrd", "q"); await wait(300); const qs = await t.$$eval(".wwTile .wwQn", (a) => a.map((e) => e.textContent).filter(Boolean)); check(qs.join() === [...qs].sort().join(), "By question: in order"); await t.selectOption(".wwOrd", "class");
    await t.click(".wwSz:has-text('+')"); await wait(200); check((await t.evaluate(() => getComputedStyle(document.querySelector(".wwGrid")).gridTemplateColumns.split(" ").length)) === fit.cols - 1, "+ makes the pads bigger");
    await t.setViewportSize({ width: 390, height: 844 }); await wait(500); check(await t.evaluate(() => document.querySelector(".ww").scrollWidth <= innerWidth && document.querySelector(".wwMain").scrollWidth <= innerWidth), "on a phone nothing runs off the side"); await t.screenshot({ path: OUT + "/wall-phone.png" }); await t.setViewportSize({ width: 1366, height: 768 });
    await t.evaluate(() => { document.documentElement.dataset.mode = "dark"; }); await wait(300); await t.screenshot({ path: OUT + "/wall-night.png" });
    await t.close(); check(await until(async () => !(await rt("walls/" + T)), 20000), "the teacher's page closes without tapping Close: the server erases the wall");
}
if (logs.length) { console.log(logs.join("\n")); fails.push("page errors"); }
console.log(fails.length ? fails.length + " FAILED" : "all passed"); await browser.close(); process.exit(fails.length ? 1 : 0);

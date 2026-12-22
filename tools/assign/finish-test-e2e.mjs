// Dec 22 (phase 3 of the student screens audit): flag a question, cross out a choice, the review page before Turn in, her own
// test work on corrections, and work required only on the questions the teacher picks. The real do.html in Chromium with the
// Firestore and Auth emulators, and the real hub server code answering in this process (as in fixserver-e2e.mjs).
// Made-up students: Ava on a Chromebook, Ben and Dot on phones, Cal on a second Chromebook.
// Needs what tools/assign/fixserver-e2e.mjs needs. Run: node tools/assign/finish-test-e2e.mjs <dir> [test|fix|same|builder]
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import { goDo, pickQ } from "./goDo.mjs";
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/finish-test-e2e", PART = process.argv[3] || "";
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = []; const check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
execFileSync(process.execPath, [path.join(ROOT, "tools/hub/share-scoring.mjs")], { stdio: "ignore" });
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const fnReq = createRequire(path.join(ROOT, "functions-hub/package.json"));
const { initializeApp } = fnReq("firebase-admin/app"), { getFirestore } = fnReq("firebase-admin/firestore");
const admin = getFirestore(initializeApp({ projectId: "steers-class-board" }, "finish-e2e"));
const { makeHub } = await import("../../functions-hub/hub.js"), { makeStore } = await import("../../functions-hub/store.js");
const hub = makeHub(makeStore(admin), { approved: async () => false }), calls = [];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
async function serveHub(route) {
    const rq = route.request(); if (rq.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS, body: "" });
    const p = JSON.parse(Buffer.from((String(rq.headers()["authorization"] || "").split(".")[1] || ""), "base64url").toString("utf8") || "{}"), data = (JSON.parse(rq.postData() || "{}").data) || {};
    let body; try { body = { result: await hub(data, { uid: p.user_id || p.sub, token: p }) }; calls.push(data.op + " " + body.result.st); } catch (e) { body = { error: { message: e.message } }; calls.push(data.op + " error " + e.message); }
    return route.fulfill({ status: 200, headers: Object.assign({ "Content-Type": "application/json" }, CORS), body: JSON.stringify(body) });
}
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const CB = { width: 1366, height: 768 }, PH = { width: 390, height: 844 }, FONTS = process.env.FONTS_DIR || "";
async function ctx(vp, tag) {
    const c = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width < 500 });
    await c.route(/^https:\/\//, (r) => { const u = r.request().url(), m = /gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/.exec(u);
        if (/cloudfunctions\.net/.test(u)) return serveHub(r);
        if (m) return r.fulfill({ path: FB + "/" + m[1], contentType: "text/javascript" });
        if (/fonts\.googleapis/.test(u)) return FONTS ? r.fulfill({ path: FONTS + "/all.css", contentType: "text/css" }) : r.fulfill({ body: "", contentType: "text/css" });
        if (FONTS && /fonts\.gstatic/.test(u)) return r.fulfill({ path: FONTS + "/" + u.split("/").pop(), contentType: "font/woff2", headers: { "access-control-allow-origin": "*" } });
        return r.fulfill({ status: 404, body: "" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message)); p.on("dialog", (d) => { fails.push(tag + ": a browser dialog opened"); d.dismiss(); }); return p;
}
const UID = "teacherFin" + Date.now().toString(36) + process.pid, n6 = () => String(100000 + Math.floor(Math.random() * 899999)), T = n6(), F = n6(), NAMES = { "5th": ["Ava", "Ben", "Cal", "Dot"] };
const Q = (q, a, ch, nk) => ({ std: "8.1", name: q.slice(0, 40), w: 5, pin: 0, pool: [C.cleanItem({ q, a, ch: ch || [], st: ["Work it out.", "Answer: " + a] }), C.cleanItem({ q: q + " (another)", a, ch: ch || [] })], ...(nk ? { nk: 1 } : {}) });
const skills = [
    Q("Solve 2x + 3 = 11.", "x = 4", ["x = 4", "x = 7", "x = 8", "x = −4"]),
    Q("Is √50 a rational number?", "No", ["Yes", "No"], true),
    Q("A line passes through (0, 3) and (2, 7). Which statement about the line is true?", "Its slope is 2 and it crosses the y-axis at 3", ["Its slope is 2 and it crosses the y-axis at 3", "Its slope is 3 and it crosses the y-axis at 2", "Its slope is 4 and it crosses the y-axis at 3", "Its slope is 2 and it crosses the x-axis at 3"]),
    Q("What is 15% of 80?", "12"), Q("Simplify −3 + 10.", "7"), Q("What is 4³?", "64"),
].map((s, i) => Object.assign({ k: "s" + i }, s));
const mk = (o) => Object.assign({ cls: "8th", periods: ["5th"], status: "open", due: 0, skills }, o);
const test = mk({ id: "tst", code: T, type: "test", title: "Unit 3 Test: Equations", opts: Object.assign({}, C.DEFAULTS, C.TEST_NEW, { shuffle: false, work: true, tl: 45, fs: false }), fixId: "fx", fixCode: F });
const fix = mk({ id: "fx", code: F, type: "fix", title: "Unit 3 Test: corrections", opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, fs: false }, C.FIX_NEW), fix: { who: {}, test: "tst", auto: 1, rk: 1 }, fixOf: "tst" });
const put = (p, d) => admin.doc(p).set(JSON.parse(JSON.stringify(d)));
if (PART !== "builder") {
    await put("teacher/" + UID + "/asg/index", { list: [{ id: "tst", code: T, type: "test", status: "open", periods: ["5th"] }, { id: "fx", code: F, type: "fix", status: "open", periods: ["5th"] }] });
    await put("teacher/" + UID + "/asg/a_tst", test); await put("teacher/" + UID + "/asg/a_fx", fix);
    await put("asg/" + T, C.publicDoc(test, NAMES, UID)); await put("asg/" + F, C.publicDoc(fix, NAMES, UID));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const main = async (p) => ((await p.textContent("#main")) || "").replace(/\s+/g, " ").trim();
async function until(p, re, ms = 15000) { const t0 = Date.now(); let b = ""; while (Date.now() - t0 < ms) { b = await main(p); if (re.test(b)) return b; await wait(200); } return b; }
async function join(p, code, nm) { await goDo(p, BASE, code); await p.waitForSelector(".pname", { timeout: 30000 }); await p.click(".pname:has-text('" + nm + "')"); }
async function write(p, dy = 0) {   // three lines of work, clear of the problem card
    const B = await p.evaluate(() => { const r = document.querySelector("#padhost, .ppaper").getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }), x = B.r - 190, y = B.t + (B.r < 500 ? 50 : 170) + dy;
    for (const d of [0, 26, 52]) { await p.mouse.move(x, y + d); await p.mouse.down(); await p.mouse.move(x + 40, y + d + 14, { steps: 5 }); await p.mouse.move(x + 80, y + d - 4, { steps: 5 }); await p.mouse.move(x + 130, y + d + 10, { steps: 5 }); await p.mouse.up(); }
}
const side = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const tiles = (p) => p.$$eval(".drvq", (a) => a.map((e) => e.getAttribute("aria-label")));

async function takeTest(vp, tag, nm) {
    const p = await ctx(vp, tag); await join(p, T, nm); await p.waitForSelector(".dqnow", { timeout: 20000 }); await wait(600);
    // cross out: ruled out, brought back, never an answer
    const ch = ".dfdock .pachoice", x = ".dfdock .pacx";
    await p.click(x + " >> nth=1"); await p.click(x + " >> nth=2");
    check((await p.$$(".pachw.out")).length === 2 && !(await p.$(".pachoice.on")), tag + ": two choices crossed out, none picked");
    check((await p.getAttribute(x + " >> nth=1", "aria-label")) === "Bring back B", tag + ": the button says Bring back B");
    await p.click(x + " >> nth=2"); check((await p.$$(".pachw.out")).length === 1, tag + ": choice C brought back");
    const over = await p.$$eval(".pachw", (a) => a.map((w) => { const t = w.querySelector(".pacht"), r = document.createRange(); r.selectNodeContents(t); return Math.round(w.querySelector(".pacx").getBoundingClientRect().left - r.getBoundingClientRect().right); }));
    check(Math.min(...over) >= 0, tag + ": the cross-out button never covers a choice's words (" + over + ")");
    await p.click(".dqflag"); check((await p.textContent(".dqflag")).trim() === "Flagged" && (await p.getAttribute(".dqflag", "aria-pressed")) === "true", tag + ": question 1 flagged");
    const now = await p.evaluate(() => { const b = document.querySelector(".dqnow"), t = b.querySelector("span"), e = [...document.querySelectorAll(".dfbar .dqstep, .dfbar .dqnow, .dfhdr > *, .dfbar .dfturn, .dfbar .dclock")].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()).sort((a, c) => a.left - c.left); return { cut: t.scrollWidth - t.clientWidth, w: t.clientWidth, over: Math.max(...e.slice(1).map((r, i) => Math.round(e[i].right - r.left))), right: Math.round(innerWidth - e[e.length - 1].right) }; });
    check(now.w > 30 && now.cut <= 1 && now.over <= 0 && now.right >= 0, tag + ": the question number is readable beside the clock, nothing overlaps (" + JSON.stringify(now) + ")");
    await p.screenshot({ path: OUT + "/" + tag + "-1-cross-flag.png" });
    await wait(500); await p.reload(); if (await p.waitForSelector("input.pcode", { timeout: 6000 }).catch(() => null)) { await p.fill("input.pcode", T); await p.press("input.pcode", "Enter"); }
    await p.waitForSelector(".dqnow", { timeout: 20000 }); await wait(500);
    check((await p.$$(".pachw.out")).length === 1 && (await p.textContent(".dqflag")).trim() === "Flagged", tag + ": a reload keeps the flag and the crossed-out choice");
    // work needed here, not on question 2
    await p.click(ch + " >> nth=1"); check(!(await p.$(".pachw.out")) && (await p.getAttribute(ch + " >> nth=1", "aria-checked")) === "true", tag + ": picking a crossed-out choice brings it back and picks it");
    await p.click(".dform button[type=submit]"); await wait(300); check(/Show your thinking on the pad first/.test(await main(p)), tag + ": question 1 needs work before it saves");
    await write(p); await p.click(".dform button[type=submit]"); await until(p, /Is √50/);
    check(/Show your thinking here$|Show your thinking here[^(]*$/.test((await p.textContent(".ptag")).trim()), tag + ": question 2's pad doesn't say work is needed");
    await p.click(ch + " >> nth=1"); await p.click(".dform button[type=submit]"); const b3 = await until(p, /slope/); check(/A line passes/.test(b3), tag + ": question 2 saves with no work on the pad");
    await wait(300); await p.click(x + " >> nth=3"); await p.screenshot({ path: OUT + "/" + tag + "-2-long.png" });
    const long = await p.$$eval(".pachw", (a) => a.map((w) => { const t = w.querySelector(".pacht"), r = document.createRange(); r.selectNodeContents(t); return Math.round(w.querySelector(".pacx").getBoundingClientRect().left - r.getBoundingClientRect().right); }));
    check(Math.min(...long) >= 0, tag + ": long choices keep clear of the button too (" + long + ")"); check(await side(p), tag + ": nothing runs off the side");
    // leave 3 and 5 blank, answer 4, then 6 (the last)
    await pickQ(p, 3); await until(p, /15% of 80/); await write(p); await p.fill(".dform .ptext", "20"); await p.click(".dform button[type=submit]"); await until(p, /−3 \+ 10/);
    await p.click(".dqflag"); await p.click(".dqnow"); await wait(150);
    check((await p.$$(".dnq.flag")).length === 2, tag + ": the number grid marks both flagged questions"); await p.screenshot({ path: OUT + "/" + tag + "-3-grid.png" });
    await pickQ(p, 5); await until(p, /4³|4\s*3/); await write(p); check(/Save and review/.test(await p.textContent(".dform button[type=submit]")), tag + ": the last question says Save and review");
    await p.fill(".dform .ptext", "64"); await p.click(".dform button[type=submit]"); await p.waitForSelector(".drv", { timeout: 5000 }); await wait(500);
    // the review page
    const t1 = await tiles(p); console.log("   " + t1.join(" · "));
    check(t1.length === 6 && /1, answered, flagged/.test(t1[0]) && /3, blank$/.test(t1[2]) && /5, blank, flagged/.test(t1[4]) && /6, answered$/.test(t1[5]), tag + ": review shows answered, blank and flagged");
    check(/4 answered\s*2 blank\s*2 flagged/.test(await main(p)), tag + ": the counts are right"); check(!/x = 7|64|20/.test((await p.textContent(".drvg"))), tag + ": no answers on it"); check(!!(await p.$(".drv .dclock")), tag + ": the clock is there");
    check(await side(p), tag + ": review fits the width"); await p.screenshot({ path: OUT + "/" + tag + "-4-review.png", fullPage: true });
    await p.click(".drvq >> nth=4"); await until(p, /−3 \+ 10/); check(/5 of 6/.test(await p.textContent(".dqnow")), tag + ": a tile goes to that question");
    await write(p); await p.fill(".dform .ptext", "7"); await p.click(".dturn .dfturn"); await p.waitForSelector(".drv"); check(/5 answered\s*1 blank/.test(await main(p)), tag + ": Turn in saves what's typed and opens the review page");
    check(!(await p.evaluate(() => document.querySelector(".dask"))), tag + ": nothing turned in yet");
    await p.click(".drvgo"); await p.waitForSelector(".dask"); check(/You left 1 question blank/.test(await p.textContent(".dask")), tag + ": one blank is asked about once more");
    await p.click(".dask .pbtn.ghost"); await wait(200); check(!!(await p.$(".drv")), tag + ": Keep working goes back to the review page");
    await p.click(".drvq >> nth=2"); await until(p, /slope/); check((await p.$$(".pachw.out")).length === 1, tag + ": question 3 still has its crossed-out choice");
    await write(p); await p.click(ch + " >> nth=1"); await p.click(".dturn .dfturn"); await p.waitForSelector(".drv"); await p.click(".drvgo");
    const end = await until(p, /Turned in/); check(/Turned in\. Nice work/.test(end) && /6 of 6/.test(end), tag + ": all answered turns in from the review page with no extra question");
    check(await p.evaluate(() => !Object.keys(localStorage).some((k) => /-do-dr-/.test(k) && /"fl"|"x"/.test(localStorage.getItem(k)))), tag + ": flags and cross-outs are cleared after turning in");
    const e = (await admin.collection("asg/" + T + "/p").get()).docs.map((d) => d.data()).find((d) => d.nm === nm); check(e && e.done === true && e.ans[1].nw === undefined && e.ans[0].nw === 1 && !JSON.stringify(e).includes('"fl"'), tag + ": saved answers note which needed work; no flags saved to the database");
    return p;
}
async function whyShot(p, tag, src) {
    await p.click(".dskill >> nth=0"); await p.waitForSelector(".dwhy"); await p.waitForSelector(".dtw canvas", { timeout: 15000 });
    check(/What went wrong/.test(await main(p)) && /Your work on the test/i.test(await main(p)), tag + ": What went wrong? shows her test work (" + src + ")");
    const ink = await p.$eval(".dtw canvas", (c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++; return n; }); check(ink > 100, tag + ": and it is really drawn (" + ink + " dark dots)");
    check(await side(p), tag + ": fits the width"); await p.screenshot({ path: OUT + "/" + tag + "-5-why.png", fullPage: true });
    await p.click(".dtwp"); await p.waitForSelector(".dtwbig"); await p.screenshot({ path: OUT + "/" + tag + "-6-big.png" }); await p.keyboard.press("Escape"); await wait(100); check(!(await p.$(".dtwbig")), tag + ": the big picture closes");
    await p.click(".dwhyo >> nth=2"); await p.fill(".dwhyt input", "check both sides before I pick"); await p.click(".dwhyf button[type=submit]"); await p.waitForSelector(".dtwTg", { timeout: 8000 });
    check(!(await p.$(".dfq .dtw")), tag + ": on the problem the picture waits behind a button"); await p.click(".dtwTg"); await p.waitForSelector(".dfq .dtw canvas"); await wait(200); { const r = await p.$eval(".padbar", (n) => [n.scrollHeight, n.clientHeight]); check(r[0] <= r[1] + 1, tag + ": every pad tool fits without scrolling (" + r.join(" in ") + ")"); } await p.screenshot({ path: OUT + "/" + tag + "-7-beside.png" });
    check(await side(p), tag + ": the problem with her test work fits");
}
if (!PART || PART === "test") await Promise.all([takeTest(CB, "chromebook", "Ava"), takeTest(PH, "phone", "Ben"), takeTest({ width: 360, height: 740 }, "small-phone", "Dot")]);
if (!PART || PART === "fix") {
    // Cal's test is already turned in from Chromebook "calOld": questions 1 and 4 wrong, with work on 1 only
    const A = (y) => ({ i: 0, y, at: Date.now() - 9e5 }), o = (await import("../../js/padWork.js")).encode([{ s: { c: "#14213D", w: 5, p: [[300, 200], [340, 230], [380, 190], [430, 220]] }, t: 1 }, { s: { c: "#14213D", w: 5, p: [[300, 260], [360, 280], [440, 262]] }, t: 900 }]).o;
    await put("asg/" + T + "/p/calOldChromebook", { per: "5th", ni: 2, nm: "Cal", lg: [], ans: { 0: A("x = 7"), 1: A("No"), 2: A(skills[2].pool[0].a), 3: A("20"), 4: A("7"), 5: A("64") }, done: true, sub: Date.now() - 8e5, at: Date.now() - 8e5 });
    await put("asg/" + T + "/w/calOldChromebook", { per: "5th", ni: 2, at: Date.now() - 8e5, w: { "0_0": { o, at: Date.now() - 9e5, cut: false } } });
    const p = await ctx(CB, "cal-other-chromebook"); await join(p, F, "Cal"); { const b = await until(p, /0 of 2\s*fixed/, 25000); if (!/0 of 2/.test(b)) { console.log("   page: " + b.slice(0, 300) + " calls " + calls.join(", ")); } } await whyShot(p, "cal-other-chromebook", "another Chromebook, from the server"); console.log("   server: " + calls.filter((x) => /^twork/.test(x)).join(", "));
    check(calls.filter((x) => /^twork/.test(x)).length === 1, "the server is asked once a visit");
    await p.click(".dback"); await p.click(".dskill >> nth=1"); await p.waitForSelector(".dwhy"); check(/No pen work was saved for this one/.test(await main(p)), "a question with no work says so");
}
if (PART === "same") {   // the same Chromebook, test then corrections, with no server ask
    const p = await takeTest(CB, "same", "Ava"); await until(p, /Start corrections/); await p.click("button:has-text('Start corrections')"); await until(p, /of \d\s*fixed/); await whyShot(p, "same", "this Chromebook's own"); check(!calls.some((x) => /^twork/.test(x)), "same Chromebook: the server isn't asked");
}
if (!PART || PART === "builder") {   // the teacher picks which questions need work, assigns it, and the students' copy says so
    const t = await ctx({ width: 1366, height: 900 }, "teacher"), email = "ft" + Date.now() + "@example.com"; await put("access/" + email, { email, from: "added" });
    await t.goto(BASE + "/__t.html?emu");
    const uid = await t.evaluate(async (email) => {
        const { auth, db } = await import("/js/firebase.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F2 = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
        const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "ft" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
        await F2.setDoc(F2.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: { "1st": [], "2nd": [], "4th": [], "5th": ["Ava", "Ben"], "6th": [] }, at: Date.now() }); return cr.user.uid;
    }, email);
    await t.goto(BASE + "/assign.html?emu&pack=calera"); await t.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await wait(1500);
    for (let n = 0; n < 5 && !(await t.$(".asKind")); n++) { await t.evaluate(() => document.getElementById("newBtn").click()); await wait(1000); await t.click(".asBTabs button:has-text('Overview')", { timeout: 4000 }).catch(() => {}); await wait(400); }
    await t.selectOption(".asWho select", "7th").catch(() => {}); await t.click(".asKind:has-text('Test')"); await wait(400);
    for (const s of ["7.4", "7.5", "7.6"]) { const b = ".asBRight .asStd:has-text('" + s + "') button:has-text('Add')"; await t.waitForSelector(b, { timeout: 20000 }); await t.click(b); await wait(300); }
    const all = () => t.textContent(".asWkAll").then((x) => x.replace(/\s+/g, " ").trim()), pill = () => t.evaluate(() => [...document.querySelectorAll(".asSetPill")].map((e) => e.textContent).find((x) => /Show work/.test(x)));
    check(/Must show work on all 3 questions/.test(await all()) && /On$/.test(await pill()), "builder: every question needs work to start with (" + (await pill()) + ")");
    await t.click(".asQ >> nth=1 >> .asQOpen"); if (!(await t.$(".asQ.open .asNeedW"))) await t.click(".asQ >> nth=1 >> .asQOpen");
    await t.click(".asQ.open .asNeedW input"); await wait(300); check(/2 of 3/.test(await all()) && /2 of 3/.test(await pill()) && (await t.$$(".asQNk")).length === 1, "builder: turned off for one question, it says so (" + (await all()) + ")");
    await t.screenshot({ path: OUT + "/builder.png" });
    await t.click(".asWkAll button:has-text('None')"); await wait(200); check(/0 of 3/.test(await all()), "builder: None"); await t.click(".asWkAll button:has-text('All')"); await wait(200); check(/all 3/.test(await all()), "builder: All");
    await t.click(".asQ.open .asNeedW input"); await wait(200); const k = await t.$eval(".asQ.open", (e) => [...e.parentNode.children].indexOf(e));
    await t.click(".asFootBtns button:has-text('Assign it')"); let e = null; for (let n = 0; n < 40 && !e; n++) { await wait(250); const ix = (await admin.doc("teacher/" + uid + "/asg/index").get()).data(); e = ix && (ix.list || []).find((x) => x.type === "test" && x.code); }
    let pub = null; for (let n = 0; n < 40 && !pub; n++) { await wait(250); pub = e && (await admin.doc("asg/" + e.code).get()).data(); }
    check(pub && pub.opts.work === true && pub.skills.map((x) => x.nk || 0).join() === [0, 1, 2].map((x) => (x === k ? 1 : 0)).join(), "builder: the students' copy has work off for that question only"); await t.close();
}
if (logs.length) { console.log(logs.join("\n")); fails.push("page errors"); }
console.log(fails.length ? fails.length + " FAILED" : "all passed"); await browser.close(); process.exit(fails.length ? 1 : 0);

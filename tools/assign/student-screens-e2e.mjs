// Dec 22, 2026 (student screens audit): the test page on a Chromebook, a narrow laptop and a phone. Turn in and its question
// stay in the page (a browser dialog drops full screen and reads as leaving the test); "Saved" only when the server has it;
// long questions are whole; long choices are all readable; the Turn in button and the phone's pen bar don't cover or touch
// anything; the corrections link shows only before a test is started.
// Needs what tools/assign/qrow-e2e.mjs needs. Run: node tools/assign/student-screens-e2e.mjs <dir>
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const g8 = (await import("../../data/stdbank/g8.js")).default, g7 = (await import("../../data/stdbank/g7.js")).default;
const { goDo, pickQ, quietHub } = await import("./goDo.mjs");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/student-screens-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = []; const check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag, dsf) {
    const c = await browser.newContext({ viewport: vp, deviceScaleFactor: dsf || 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); await quietHub(p); p.on("dialog", (d) => { fails.push(tag + ": a browser dialog opened"); d.dismiss(); }); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message)); return p;
}
const t = await ctx({ width: 1366, height: 768 }, "teacher");
const email = "scr" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const names = { "5th": ["Ava R.", "Ben S.", "Cal T."] };
const find = (id) => (id.startsWith("7") ? g7 : g8).items.find((x) => x.id === id);
const ids = ["8.11-05", "8.26-22", "8.19-34", "7.15-42"], items = ids.map(find);
check(items.every(Boolean), "the bank has " + ids.join(", "));
const skills = items.map((x, i) => ({ k: "s" + i, std: x.std, name: x.std, pool: [C.cleanItem(x)], w: 1, pin: 0 }));
const code = "4" + String(Date.now()).slice(-5), fixCode = "5" + String(Date.now()).slice(-5);
const doc = C.publicDoc({ code, fixCode, type: "test", title: "Unit 3 Test: Equations and Functions", status: "open", due: 0, opts: Object.assign({}, C.DEFAULTS, { work: true, shuffle: false, calc: "basic" }), skills }, names, "OWNER");
const fix = C.publicDoc({ code: fixCode, type: "fix", title: "Unit 3 Test: corrections", status: "open", due: 0, fix: { auto: 1, test: "t1" }, opts: Object.assign({}, C.DEFAULTS, { work: true, fixNeed: 2 }), skills }, names, "OWNER");
await t.evaluate(async ({ email, doc, code, fix, fixCode }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "scr" + Date.now(), email, email_verified: true, name: "T" })));
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, doc, { owner: cr.user.uid }));
    await F.setDoc(F.doc(db, "asg/" + fixCode), Object.assign({}, fix, { owner: cr.user.uid }));
}, { email, doc, code, fix, fixCode });
const flat = (s) => String(s || "").replace(/\s+/g, " ").trim();
const box = (a, sel) => a.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }, sel);
const status = (a) => a.evaluate(() => { const e = document.querySelector(".dsaved"); return e ? e.textContent.trim() : ""; });
await Promise.all([[{ width: 1366, height: 768 }, "chromebook", "Ava R."], [{ width: 1024, height: 700 }, "narrow", "Ben S."], [{ width: 390, height: 844 }, "phone", "Cal T."]].map(async ([vp, tag, nm]) => {
    const a = await ctx(vp, tag, 2), W = vp.width;
    await goDo(a, BASE, code); await a.waitForSelector(".pname", { timeout: 30000 }); await a.click(".pname:has-text('" + nm + "')"); await a.waitForSelector(".dqnow", { timeout: 20000 }); await a.waitForTimeout(1500);
    await a.screenshot({ path: OUT + "/" + tag + "-q1.png" });
    const link = () => a.evaluate(() => [...document.querySelectorAll("body *")].some((e) => e.matches(".dother") && e.getClientRects().length));
    check(await link(), tag + ": a blank test offers the corrections link on question 1");
    const T = await box(a, ".dfturn"); check(T && T.r <= W - 6 && T.w > 40, tag + ": Turn in sits inside the right edge (" + (T && Math.round(W - T.r)) + "px)");
    check(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ": nothing runs off the side");
    // the words beside the box
    const inp = ".dform .ptext"; check(!/Saved/.test(await status(a)) || /yet/.test(await status(a)), tag + ": a blank question doesn't say Saved (" + (await status(a)) + ")");
    await a.fill(inp, "x = 1"); await a.waitForTimeout(200); const s1 = await status(a);
    check(/Not saved yet/.test(s1), tag + ": typed but not sent says Not saved yet (" + s1 + ")");
    const B0 = await box(a, ".dfboard"), x0 = B0.r - 190, y0 = B0.t + (tag === "phone" ? 60 : 190);   // the work this test asks for
    for (const dy of [0, 30, 60]) { await a.mouse.move(x0, y0 + dy); await a.mouse.down(); await a.mouse.move(x0 + 110, y0 + dy + 12, { steps: 8 }); await a.mouse.up(); }
    await a.click(".dform button[type=submit]"); await a.waitForTimeout(2500);
    await pickQ(a, 0); await a.waitForTimeout(500); const s2 = await status(a); check(/^Saved/.test(s2.replace(/^[^A-Za-z]+/, "")) && !/yet/.test(s2), tag + ": after Submit it says Saved (" + s2 + ")");
    await a.screenshot({ path: OUT + "/" + tag + "-saved.png" });
    check(!(await link()), tag + ": no corrections link once the test is started");
    // whole questions and every choice
    for (let i = 1; i < ids.length; i++) {
        await pickQ(a, i); await a.waitForTimeout(600); await a.screenshot({ path: OUT + "/" + tag + "-" + ids[i] + ".png" });
        const r = await a.evaluate(() => { const q = document.querySelector(".dfq"), h = document.querySelector(".dfdock .pachoices"), c = h ? [...h.querySelectorAll("button, label")] : []; return { q: q.textContent, n: c.length, cut: h ? h.scrollHeight - h.clientHeight : 0, bottom: h ? h.getBoundingClientRect().bottom : 0 }; });
        const end = flat(items[i].q).replace(/[{}[\]]/g, "").slice(-14); check(flat(r.q).includes(end), tag + ": " + ids[i] + " (" + items[i].q.length + " letters) shows its last words: " + end);
        if (items[i].choices) console.log("  " + tag + " " + ids[i] + " choices " + r.n + ", hidden below " + r.cut + "px, ends at " + Math.round(r.bottom) + " of " + vp.height);
        if (tag === "chromebook" && items[i].choices) check(r.cut <= 2 && r.bottom <= vp.height, tag + ": every choice of " + ids[i] + " is in view");
        if (tag === "phone") { const p = await a.evaluate(() => { const b = document.querySelector(".dfboard").getBoundingClientRect(), r = document.querySelector(".dfpad .padbar").getBoundingClientRect(); return { pad: Math.round(b.height), bar: Math.round(r.height), out: [...document.querySelectorAll(".dfpad .padbar button")].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > r.right || e.getBoundingClientRect().left < r.left)).length }; }); check(p.pad >= 165 && p.bar <= p.pad / 3 && !p.out, "phone: " + ids[i] + " leaves room to work, every tool on the bar " + JSON.stringify(p)); }
        check(!(await link()), tag + ": no corrections link on " + ids[i]);
    }
    const bar = await a.evaluate(() => { const o = {}; for (const e of document.querySelectorAll(".dfbar, .dfbar > *, .dfturn")) { const r = e.getBoundingClientRect(); o[e.className] = [Math.round(r.left), Math.round(r.right)]; } return o; }); if (process.env.E2E_DEBUG) console.log("  " + tag + " " + JSON.stringify(bar));
    // Turn in asks in the page
    const leaves = () => a.evaluate(() => window.__leaves || 0);
    await a.evaluate(() => { window.__leaves = 0; addEventListener("blur", () => window.__leaves++); });
    await a.evaluate(() => { document.addEventListener("click", () => document.documentElement.requestFullscreen(), { once: true }); }); await a.click(".dfq", { position: { x: 5, y: 5 } }); await a.waitForTimeout(700);
    const full = () => a.evaluate(() => !!document.fullscreenElement); const f0 = await full(); await a.evaluate(() => { window.__leaves = 0; });
    await a.click(".dfturn"); await a.waitForSelector(".drvgo", { timeout: 5000 }); await a.click(".drvgo"); await a.waitForSelector(".dask .pbtn.go", { timeout: 5000 }); await a.waitForTimeout(300);
    await a.screenshot({ path: OUT + "/" + tag + "-ask.png" }); console.log("  " + tag + " asks: " + flat(await a.textContent(".dask")));
    const D = await box(a, ".dask .dbrkbox"); check(D.l >= 0 && D.r <= W && D.b <= vp.height && D.t >= 0, tag + ": the question fits the screen");
    check(await a.evaluate(() => !!document.activeElement.closest(".dask")), tag + ": the keyboard starts in it");
    await a.keyboard.press("Escape"); await a.waitForTimeout(400); check(!(await a.$(".dask")) && !(await a.$(".ddone")) && !!(await a.$(".drv")), tag + ": Escape goes back to the review page");
    check(f0 && await full(), tag + ": still full screen after asking and going back");
    check((await leaves()) === 0, tag + ": asking doesn't take focus off the page");
    await a.click(".drvgo"); await a.click(".dask .pbtn.go"); await a.waitForSelector(".ddone", { timeout: 15000 }).catch(() => {});
    check(!!(await a.$(".ddone")), tag + ": yes turns it in"); await a.screenshot({ path: OUT + "/" + tag + "-done.png" });
}));
console.log(logs.join("\n") || "no page errors"); console.log(fails.length ? fails.length + " FAILED\n" + fails.join("\n") : "ALL PASS"); await browser.close(); process.exit(fails.length || logs.length ? 1 : 0);

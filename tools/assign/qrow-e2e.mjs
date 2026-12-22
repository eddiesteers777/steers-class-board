// Dec 15 (Eddie: a kid on a 26-question test could not get back to questions 1-3, and the Sci. notation tab label ran
// into its border). A 26-question scientific-notation test on a Chromebook and a phone. Dec 15 (Eddie picked C): the slim bar's
// "Question N of 26" picker (back/next, the grid of every number, Escape/tap-away), and the answer tabs fit.
// Needs: firebase emulators (firestore 8080, auth 9099, database 9000), the repo served at 127.0.0.1:5000,
// FIREBASE_SDK (firebase@12.1.0 folder), PLAYWRIGHT (path to the playwright package).
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/assign/qrow-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { quietHub } = await import("./goDo.mjs");
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/qrow-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = []; const check = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function ctx(vp, tag, dsf) {
    const c = await browser.newContext({ viewport: vp, deviceScaleFactor: dsf || 1 });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await c.newPage(); await quietHub(p); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message)); return p;
}
const t = await ctx({ width: 1366, height: 768 }, "teacher");
const email = "n26" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu");
const names = { "5th": ["Ava R.", "Ben S."] };
const skills = Array.from({ length: 26 }, (_, i) => ({ k: "s" + i, std: "8.3", w: 1, pool: [{ id: "q" + i, std: "8.3", q: "Write " + (3 + i) + "400000 in scientific notation.", a: "3.4 × 10^" + (6 + i), b: "sci", lvl: 2, st: [] }] }));
const code = "455555";
const doc = C.publicDoc({ code, type: "test", title: "Nine Weeks Exam - 8th", status: "open", due: 0, opts: Object.assign({}, C.DEFAULTS), skills }, names, "OWNER");
await t.evaluate(async ({ email, doc, code }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "n26" + Date.now(), email, email_verified: true, name: "T" })));
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, doc, { owner: cr.user.uid }));
}, { email, doc, code });
async function student(vp, tag, dsf) {
    const a = await ctx(vp, tag, dsf);
    await a.goto(BASE + "/do.html?emu&c=" + code); await a.waitForSelector("input.pcode", { timeout: 30000 });
    await a.fill("input.pcode", code); await a.press("input.pcode", "Enter"); await a.waitForTimeout(2500);
    if (await a.$("input.pcode")) { await a.fill("input.pcode", code); await a.press("input.pcode", "Enter"); await a.waitForTimeout(2500); }
    await a.screenshot({ path: OUT + "/" + tag + "-names.png" });
    await a.click(".pname:has-text('" + (tag === "phone" ? "Ben S." : "Ava R.") + "')"); await a.waitForSelector(".dqnow", { timeout: 20000 }); await a.waitForTimeout(1500);
    return a;
}
const real = async (a, sel) => { await a.click(sel); await a.waitForTimeout(1400); };
const at = (a) => a.evaluate(() => { const b = document.querySelector(".dqnow"); return b ? b.textContent.trim() : ""; });
for (const [vp, tag] of [[{ width: 1366, height: 768 }, "chromebook"], [{ width: 390, height: 844 }, "phone"]]) {
    const a = await student(vp, tag, 2);
    // Dec 15 (Eddie's pick C): one slim bar, "Question 1 of 26", the page's own top bar folded into it
    check(/Question 1 of 26/.test(await at(a)), tag + ": the bar says Question 1 of 26");
    check(await a.evaluate(() => getComputedStyle(document.querySelector(".pbar")).display === "none" && !!document.querySelector(".dfbar .dfhdr .ra-aa")), tag + ": no separate page bar; Aa sits in the test bar");
    check(await a.evaluate(() => document.querySelector(".dqstep").disabled), tag + ": back is off on question 1");
    await real(a, ".dqnext"); check(/Question 2 of 26/.test(await at(a)), tag + ": next goes to question 2");
    await real(a, ".dqnow"); check(await a.evaluate(() => !document.querySelector(".dqgrid").hidden), tag + ": tapping it opens the grid");
    const fits = await a.evaluate(() => [...document.querySelectorAll(".dqgrid .dnq")].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    check(fits, tag + ": all 26 numbers on screen in the grid");
    await a.screenshot({ path: OUT + "/" + tag + "-grid.png" });
    await real(a, ".dqgrid .dnq >> text='26'"); check(/Question 26 of 26/.test(await at(a)) && await a.evaluate(() => document.querySelector(".dqgrid").hidden), tag + ": picking 26 goes there and closes the grid");
    check(await a.evaluate(() => document.querySelector(".dqnext").disabled), tag + ": next is off on the last question");
    await real(a, ".dqnow"); await real(a, ".dqgrid .dnq >> text='1'"); check(/Question 1 of 26/.test(await at(a)), tag + ": back to question 1 from the grid (real click)");
    await real(a, ".dqnow"); await a.keyboard.press("Escape"); await a.waitForTimeout(300); check(await a.evaluate(() => document.querySelector(".dqgrid").hidden), tag + ": Escape closes the grid");
    await real(a, ".dqnow"); await a.mouse.click(vp.width * 0.3, vp.height * 0.5); await a.waitForTimeout(300); check(await a.evaluate(() => document.querySelector(".dqgrid").hidden), tag + ": a tap elsewhere closes the grid");
    const tabs = await a.evaluate(() => [...document.querySelectorAll(".patab")].map((t) => ({ t: t.getAttribute("aria-label"), spill: t.scrollWidth > t.clientWidth + 1, sw: t.scrollWidth, cw: t.clientWidth })));
    check(tabs.length === 4 && tabs.every((x) => !x.spill), tag + ": answer tabs fit " + JSON.stringify(tabs.map((x) => x.t + " " + x.sw + "/" + x.cw)));
    const h = await a.evaluate(() => Math.round(document.querySelector(".dfboard").getBoundingClientRect().height));
    console.log("  " + tag + " work area " + h + "px tall");
    await a.screenshot({ path: OUT + "/" + tag + "-q1.png" });
    // Dec 15 (Eddie: the finish screen's test name was invisible): turn it in and read the finish card
    await real(a, ".dfturn"); await a.waitForSelector(".drvgo"); await a.click(".drvgo"); await a.waitForSelector(".dask .pbtn.go", { timeout: 1500 }).then(() => a.click(".dask .pbtn.go"), () => {}); await a.waitForSelector(".ddone", { timeout: 15000 }).catch(() => {});
    const fin = await a.evaluate(() => { const h = document.querySelector(".dfin .dhead h1"), d = document.querySelector(".ddone"); return { h: h ? h.textContent : "", col: h ? getComputedStyle(h).color : "", bg: h ? getComputedStyle(h.closest(".pcard")).backgroundColor : "", done: d ? d.textContent : "" }; });
    check(fin.h === "Nine Weeks Exam - 8th" && fin.col !== "rgb(255, 255, 255)" && fin.col !== fin.bg, tag + ": the finish card shows the test name in dark text (" + fin.col + " on " + fin.bg + ")");
    check(/Turned in\. Nice work\./.test(fin.done) && /0 of 26 questions answered/.test(fin.done), tag + ": the finish card says turned in and how many were answered (" + fin.done + ")");
    await a.screenshot({ path: OUT + "/" + tag + "-finished.png" });
}
console.log(logs.join("\n") || "no page errors"); await browser.close(); process.exit(fails.length ? 1 : 0);

// Dec 15 (Eddie: a kid on a 26-question test could not get back to questions 1-3, and the Sci. notation tab label ran
// into its border). A 26-question scientific-notation test on a Chromebook and a phone: question 1 reachable with the
// number row scrolled left, the current number kept in view, clicking 1 goes back, and the answer tabs fit.
// Needs: firebase emulators (firestore 8080, auth 9099, database 9000), the repo served at 127.0.0.1:5000,
// FIREBASE_SDK (firebase@12.1.0 folder), PLAYWRIGHT (path to the playwright package).
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/assign/qrow-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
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
    const p = await c.newPage(); p.on("pageerror", (e) => logs.push(tag + " pageerror: " + e.message)); return p;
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
    await a.click(".pname:has-text('" + (tag === "phone" ? "Ben S." : "Ava R.") + "')"); await a.waitForSelector(".dnq", { timeout: 20000 }); await a.waitForTimeout(1500);
    return a;
}
for (const [vp, tag] of [[{ width: 1366, height: 768 }, "chromebook"], [{ width: 390, height: 844 }, "phone"]]) {
    const a = await student(vp, tag, 2);
    const reach = await a.evaluate(() => { const n = document.querySelector(".dfbar .dnav"), r = n.getBoundingClientRect(); n.scrollLeft = 0; const f = n.firstChild.getBoundingClientRect(); return { first: f.left >= r.left - 1, sw: n.scrollWidth, cw: n.clientWidth }; });
    check(reach.first, tag + ": question 1 reachable with the row scrolled left (" + JSON.stringify(reach) + ")");
    await a.screenshot({ path: OUT + "/" + tag + "-q1.png" });
    await a.click(".dnq >> text='20'", { force: true }).catch(() => {}); await a.evaluate(() => [...document.querySelectorAll(".dnq")].find((b) => b.textContent === "20").click()); await a.waitForTimeout(1500);
    const on = await a.evaluate(() => { const n = document.querySelector(".dfbar .dnav"), r = n.getBoundingClientRect(), o = n.querySelector(".dnq.on").getBoundingClientRect(); return { txt: n.querySelector(".dnq.on").textContent, vis: o.left >= r.left - 1 && o.right <= r.right + 1 }; });
    check(on.txt === "20" && on.vis, tag + ": on question 20, its number is in view");
    await a.evaluate(() => [...document.querySelectorAll(".dnq")].find((b) => b.textContent === "1").click()); await a.waitForTimeout(1500);
    check(await a.evaluate(() => document.querySelector(".dnq.on").textContent) === "1", tag + ": clicking 1 goes back to question 1");
    const tabs = await a.evaluate(() => [...document.querySelectorAll(".patab")].map((t) => ({ t: t.textContent, spill: t.scrollWidth > t.clientWidth + 1 })));
    check(tabs.length && tabs.every((x) => !x.spill), tag + ": answer tabs fit " + JSON.stringify(tabs.map((x) => x.t)));
    await a.screenshot({ path: OUT + "/" + tag + "-back-to-1.png" });
}
console.log(logs.join("\n") || "no page errors"); await browser.close(); process.exit(fails.length ? 1 : 0);

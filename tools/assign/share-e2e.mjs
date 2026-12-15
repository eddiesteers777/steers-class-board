// Share with a teacher (Dec 15, Eddie: another teacher can't use her school login on Anchor Board). End to end on the
// Firebase emulators: the teacher makes a view-only link from Assignments > More, another teacher opens it signed out,
// sees the questions with no names and no answers; the key turned on shows the answers; Turn off stops the link.
// Needs: firebase emulators (auth 9099, firestore 8080), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder, trailing slash), PLAYWRIGHT (path to the playwright package). Run: node tools/assign/share-e2e.mjs <shots dir>
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const C = await import("../../js/assignCore.js");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/share-e2e";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [];
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|PERMISSION_DENIED|permission/i.test(m.text())) logs.push(tag + " console: " + m.text().slice(0, 200)); });
    p.on("dialog", (d) => d.accept()); return p;
}
const shot = (p, n, o) => p.screenshot(Object.assign({ path: OUT + "/" + n + ".png" }, o || {}));

const tc = await newCtx({ width: 1440, height: 900 }, 2), t = watch(await tc.newPage(), "teacher");
const email = "share" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await t.goto(BASE + "/__t.html?emu&pack=calera");
const R = String(1000 + Math.floor(Math.random() * 9000)), K = "74" + R, names = { "1st": ["Avaleigh A.", "Benjamin B.", "Camden C."] }, now = Date.now();
const pool = [3, 5, 8, 11, 6, 9].map((n, i) => ({ id: "sh-" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7) + ". Then find 3/4 of x.", a: "7", ch: ["7", String(n + 7), "8", "6"], lvl: 1 }));
const skills = [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1, need: 3 }, { k: "s2", std: "7.10", name: "More equations", pool: pool.slice(2), w: 1, need: 2 }];
const def = { id: "sh" + R, code: K, cls: "7th", periods: ["1st"], skills, due: 0, status: "open", opened: now, at: now, opts: Object.assign({}, C.DEFAULTS, { need: 3 }), title: "One-step equations practice", type: "practice" };
const pub = C.publicDoc(def, names, "OWNER");
const uid = await t.evaluate(async ({ email, def, pub, code, names }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "sh" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    const u = cr.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: names, at: Date.now() });
    await F.setDoc(d("asg/a_" + def.id), def);
    await F.setDoc(d("asg/index"), { list: [{ id: def.id, title: def.title, type: def.type, cls: def.cls, periods: def.periods, code: def.code, status: def.status, at: def.at, due: 0, n: def.skills.length }], at: Date.now() });
    await F.setDoc(F.doc(db, "asg/" + code), Object.assign({}, pub, { owner: u }));
    return u;
}, { email, def, pub, code: K, names });
console.log("• teacher " + uid + ", practice " + K);

await t.goto(BASE + "/assign.html?emu");
await t.waitForSelector(".asCard", { timeout: 30000 });
await t.locator(".asCard").first().click();
await t.waitForSelector(".asMoreBtn", { timeout: 20000 });
await t.click(".asMoreBtn");
const mi = t.locator(".asMenuI:has-text('Share with a teacher')");
check(await mi.count() === 1, "More has Share with a teacher");
await shot(t, "1-more-menu");
await mi.click();
await t.waitForSelector(".asShare", { timeout: 5000 });
check(await t.locator(".asShare .asShareKey input").isChecked() === false, "the answer key is off by default");
await shot(t, "2-make-the-link", { clip: await t.locator(".asShare").boundingBox().then((b) => ({ x: Math.max(0, b.x - 10), y: Math.max(0, b.y - 10), width: b.width + 20, height: b.height + 20 })) });
await t.click(".asShare button:has-text('Make the link')");
await t.waitForSelector(".asShareUrl", { timeout: 15000 });
const url = await t.inputValue(".asShareUrl");
check(/\/share\.html#[A-Za-z0-9]{24}$/.test(url), "a share link with a 24-character token", url);
const token = url.split("#")[1];
await sleep(500);
await shot(t, "3-link-made", { clip: await t.locator(".asShare").boundingBox().then((b) => ({ x: Math.max(0, b.x - 10), y: Math.max(0, b.y - 10), width: b.width + 20, height: b.height + 20 })) });
const raw = await fetch(EMU + "/share/" + token, { headers: H }).then((r) => r.json());
const rs = JSON.stringify(raw);
check(!!raw.fields, "the share doc is saved");
for (const bad of ["Avaleigh", "Benjamin", "Camden", K]) check(!rs.includes(bad), "the share doc has no " + bad);
check(!/"a":\s*\{/.test(rs) && !rs.includes("\"a\""), "the share doc has no answers");
const priv = await fetch(EMU + "/teacher/" + uid + "/asg/a_" + def.id, { headers: H }).then((r) => r.json());
check(JSON.stringify(priv).includes(token), "the teacher's own copy remembers the link");

// another teacher, signed out, in her own browser
const oc = await newCtx({ width: 1366, height: 768 }, 2), o = watch(await oc.newPage(), "other");
const surl = BASE + "/share.html?emu#" + token;
await o.goto(surl);
await o.waitForSelector(".shq", { timeout: 20000 });
check(await o.locator(".shq").count() === 2, "she sees both skills");
check(await o.locator(".shq").first().locator(".shitem").count() === 4, "four sample problems on the first skill");
const body = await o.locator("body").innerText();
for (const bad of ["Avaleigh", "Benjamin", "Camden", K]) check(!body.includes(bad), "her page shows no " + bad);
check(await o.locator(".shch li.ok").count() === 0 && !body.includes("Answer key included"), "no answers shown");
check(await o.locator(".shtext .frac").count() > 0, "fractions are stacked like the student page");
const accts = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/steers-class-board/accounts:query", { method: "POST", headers: H, body: "{}" }).then((r) => r.json());
check((accts.userInfo || []).length === 1, "opening the link made no sign-in of any kind", String((accts.userInfo || []).length));
await shot(o, "4-her-view-chromebook");
const ph = watch(await (await newCtx({ width: 390, height: 844 }, 3)).newPage(), "phone");
await ph.goto(surl); await ph.waitForSelector(".shq", { timeout: 20000 }); await sleep(300); await shot(ph, "5-her-view-phone");

// the key on
await t.click(".asShare .asShareKey input");
await sleep(1500);
await o.reload(); await o.waitForSelector(".shq", { timeout: 20000 });
check(await o.locator(".shch li.ok").count() === 8, "with the key on, every sample shows its right choice", String(await o.locator(".shch li.ok").count()));
check((await o.locator("body").innerText()).includes("Answer key included"), "the page says the key is included");
check(await t.inputValue(".asShareUrl") === url, "turning the key on keeps the same link");
await shot(o, "6-her-view-with-key");

// Turn off
await t.click(".asShare button:has-text('Turn off the link')");
await sleep(1500);
check((await fetch(EMU + "/share/" + token, { headers: H })).status === 404, "Turn off deletes the share doc");
await o.reload(); await o.waitForSelector(".shgone", { timeout: 20000 });
check((await o.locator(".shgone").innerText()).includes("turned off"), "her page says the link is turned off");
await shot(o, "7-link-turned-off");
check(await t.locator(".asShare button:has-text('Make the link')").count() === 1, "the teacher can make a new link again");
await o.goto(BASE + "/share.html?emu#short"); await o.waitForSelector(".shgone", { timeout: 20000 });
check((await o.locator(".shgone").innerText()).includes("isn't complete"), "a broken link says so");

// Dec 15: the teacher view link for a whole class (Assignments toolbar), no answers, turned off any time
await t.goto(BASE + "/assign.html?emu");
await t.waitForSelector(".asCard", { timeout: 30000 });
await t.click(".asTools button[aria-label^='Teacher view links']");
await t.waitForSelector(".asTv .asTvRow", { timeout: 10000 });
const row7 = t.locator(".asTvRow:has-text('7th')").first();
check(await row7.count() === 1, "a 7th row in Teacher view links");
await row7.locator("button:has-text('Make the link')").click();
await t.waitForSelector(".asTvRow .asShareUrl", { timeout: 15000 });
const turl = await t.locator(".asTvRow .asShareUrl").first().inputValue();
check(/\/class\.html\?t=[\w-]+&c=7th#tv=[A-Za-z0-9]{24}$/.test(turl), "a class teacher view link", turl);
const tt = turl.split("#tv=")[1]; await sleep(1500);
const tdoc = await fetch(EMU + "/share/" + tt, { headers: H }).then((r) => r.json()), ts = JSON.stringify(tdoc);
check(ts.includes("One-step equations practice") && ts.includes("\"class\""), "the class doc lists the open practice", ts.slice(0, 120));
for (const bad of ["Avaleigh", "Benjamin", K]) check(!ts.includes(bad), "the class doc has no " + bad);
check(!ts.includes("\"a\""), "the class doc has no answers");
await shot(t, "11-teacher-view-links", { clip: await t.locator(".asTv").boundingBox().then((b) => ({ x: Math.max(0, b.x - 10), y: Math.max(0, b.y - 10), width: b.width + 20, height: b.height + 20 })) });
await t.locator(".asTvRow:has-text('7th') button:has-text('Turn off')").click(); await sleep(1500);
check((await fetch(EMU + "/share/" + tt, { headers: H })).status === 404, "Turn off deletes the class doc");
check(!logs.length, "no page errors", logs.join(" | "));
await browser.close();
console.log(fails.length ? fails.length + " FAILED" : "share e2e: all passed");
process.exit(fails.length ? 1 : 0);

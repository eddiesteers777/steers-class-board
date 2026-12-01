// Each week's own Vault Raid sets on the Remote (js/weekSets.js), end to end against the Firebase emulators. Made-up week only.
// Needs: firebase emulators (firestore 8080, auth 9099) for project steers-class-board, the repo served at 127.0.0.1:5000,
// and the firebase@12.1.0 npm package (FIREBASE_SDK=path/to/node_modules/firebase/). Run: node tools/board/weeksets-e2e.mjs <shots dir>
import assert from "node:assert/strict";
import fs from "node:fs";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const t = await c.newPage(); const logs = [];
t.on("pageerror", (e) => logs.push("PAGEERROR " + e.message)); t.on("console", (m) => { if (m.type() === "error") logs.push(m.text()); });

// A made-up week that started today: 8th has speed dating + homework, 7th only bellringers, 8th-acc has nothing playable.
const today = new Date(), mon = new Date(today); mon.setDate(today.getDate() - ((today.getDay() + 6) % 7));
const iso = (d) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
const day = (problems) => ({ name: "Day", date: "", agendaLine: "Practice", short: "Practice", agenda: [], supplies: [], reminders: [], lt: "I can practice.", problems: problems || [] });
const evals = Array.from({ length: 12 }, (_, i) => ({ q: "f(x) = 2x + " + i + ". Find f(3).", a: String(6 + i), std: "8.14", wrong: [{ a: String(5 + i) }] }));
const week = { id: "wkt9", label: "Week T9", dates: "Test week", monday: iso(mon), classes: {
    "8th": { label: "8th Grade", cls: "8th Grade", weekLT: "I can.", days: [day(), day(), day(), day(), day()],
        speedDating: { title: "Functions", cards: evals.slice(0, 8).concat([{ q: "Which relation is NOT a function?", a: "{(1, 2), (1, 3)}", std: "8.13", wrong: [{ a: "{(1, 2), (2, 3)}" }, { a: "{(0, 0), (1, 1)}" }] }]) },
        homework: { title: "HW", days: [{ day: "Monday", problems: evals.slice(8).concat([{ q: "Is {(1, 2), (2, 4)} a function?", a: "Yes", std: "8.13" }]) }] }, quiz: { kind: "quiz", items: [{ q: "QUIZ ITEM never in the game", a: "1", std: "8.14" }] } },
    "7th": { label: "7th Grade", cls: "7th Grade", weekLT: "I can.", days: [0, 1, 2, 3, 4].map((d) => day([{ q: "Find " + d + " + 3.", a: String(d + 3), std: "7.5" }])) },
    "8th-acc": { label: "8th Accelerated", cls: "8th Accelerated", weekLT: "I can.", days: [day(), day(), day(), day(), day()] } } };

// Approve the made-up teacher's email (the emulator's owner token skips the rules).
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
await t.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t.evaluate(async (week) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachws", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
    const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: { "1st": ["Ava R.", "Ben T."], "5th": ["Cara L."] }, at: Date.now() });
    await F.setDoc(d("games/index"), { sets: [{ id: "old1", title: "Week 5 Review, 8th Grade", cats: 1, clues: 3, final: false, per: ["1st"], at: 1 }], at: 1 });
    await F.setDoc(d("weekfiles/" + week.id), { json: JSON.stringify(week), at: Date.now() });
    await F.setDoc(d("weekfiles/index"), { weeks: [{ id: week.id, label: week.label, dates: week.dates, monday: week.monday, approved: true, at: Date.now() }], at: Date.now() });
    return u;
}, week);
const read = (p) => t.evaluate(async ([u, p]) => { const { db } = await import("/js/firebase.js"); const F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js"); const s = await F.getDoc(F.doc(db, "teacher/" + u + "/" + p)); return s.exists() ? s.data() : null; }, [uid, p]);

// 1st period (8th Grade): this week's set is listed, new, and picked over last week's
await t.goto(BASE + "/remote.html?emu&screen=live&period=1st");
await t.waitForSelector("text=Open the room", { timeout: 30000 });
await t.waitForFunction(() => [...document.querySelectorAll("select option")].some((o) => /Week T9 Review, 8th Grade/.test(o.textContent)), null, { timeout: 20000 });
const opts = await t.evaluate(() => { const s = [...document.querySelectorAll("select")].find((x) => [...x.options].some((o) => /Review/.test(o.textContent))); return { picked: s.options[s.selectedIndex].textContent, all: [...s.options].map((o) => o.textContent) }; });
console.log("1st period options:", opts.all.join(" | "));
assert.match(opts.picked, /^Week T9 Review, 8th Grade \(14\) · new$/, "this week's set opens by default");
assert.ok(opts.all.some((o) => /^Week 5 Review, 8th Grade/.test(o)), "saved sets are still there");
assert.ok(!opts.all.some((o) => /7th Grade|8th Accelerated/.test(o)), "other classes' made sets are not offered in 1st period");
await t.screenshot({ path: OUT + "/weeksets-remote-1st.png" });
assert.equal((await read("games/index")).sets.length, 1, "nothing saved just by looking");

// Opening a room saves it as an ordinary set
for (const label of ["Students must show work before they can submit"]) { const l = t.locator("label.gpchk", { hasText: label }); if (await l.count()) await l.locator("input").evaluate((n) => { if (n.checked) n.click(); }); }
await t.click("text=Open the room");
await t.waitForSelector("text=Start the game", { timeout: 20000 });
const idx = await read("games/index"), set = await read("games/s_wk_wkt9_8th"), room = await read("games/room");
console.log("index:", idx.sets.map((s) => s.title + " (" + s.clues + ")").join(" | "));
assert.equal(idx.sets.length, 2); assert.equal(idx.sets[1].id, "wk_wkt9_8th"); assert.deepEqual(idx.sets[1].per, ["1st", "2nd", "4th"]);
assert.equal(set.cats.reduce((n, x) => n + x.clues.length, 0), 14);
const all = set.cats.flatMap((x) => x.clues);
assert.ok(!all.some((q) => /QUIZ/.test(q.q)), "never the quiz");
const which = all.find((q) => /^Which/.test(q.q)); assert.ok(which && which.ch && which.ch.includes(which.a), "a Which question becomes multiple choice");
assert.equal(room.qs.length, 14); assert.equal(room.title, "Week T9 Review, 8th Grade");
await t.screenshot({ path: OUT + "/weeksets-room-open.png" });

// 5th period (7th Grade) sees its own made set; 8th Accelerated has none (nothing playable)
await t.click("text=Close the room").catch(() => {});
const t5 = await c.newPage(); t5.on("pageerror", (e) => logs.push("PAGEERROR " + e.message));
await t5.evaluate(() => {}).catch(() => {});
await t5.goto(BASE + "/remote.html?emu&screen=live&period=5th");
await t5.waitForFunction(() => [...document.querySelectorAll("select option")].some((o) => /Week T9 Review, 7th Grade/.test(o.textContent)), null, { timeout: 30000 }).catch(() => {});
const o5 = await t5.evaluate(() => { const s = [...document.querySelectorAll("select")].find((x) => [...x.options].some((o) => o.value === "__new")); return s ? [...s.options].map((o) => o.textContent) : []; });
console.log("5th period options:", o5.join(" | "));
assert.ok(o5.some((x) => /^Week T9 Review, 7th Grade \(5\)/.test(x)), "7th Grade gets its week set from the bellringers");
assert.ok(!o5.some((x) => /8th Accelerated/.test(x)));
await t5.screenshot({ path: OUT + "/weeksets-remote-5th.png" });

const bad = logs.filter((l) => !/favicon|ERR_|net::|Failed to load resource|websocket|WebChannel/i.test(l));
console.log(bad.length ? "Console errors:\n" + bad.join("\n") : "No page errors.");
assert.equal(bad.filter((l) => /PAGEERROR/.test(l)).length, 0);
await browser.close();
console.log("weeksets e2e passed");

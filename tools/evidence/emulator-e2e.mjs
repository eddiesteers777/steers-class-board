// Dec 21, 2026: STEM Evidence with the real rules and database code (emulator, made-up names).
// 1. A Live notes session left open is closed by the Remote: its names and answers go, its check-ins stay as counts.
// 2. The signed-in evidence page shows them, and a live capture saves.
// Run: firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/evidence/emulator-e2e.mjs"
//      with the repo served on :5000 and FIREBASE_SDK pointing at node_modules/firebase/.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const fails = []; const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function device(name) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("PAGEERROR " + name, e.message));
    const counter = { n: 0 };
    p.on("request", (q) => { if (q.method() === "POST" && /Write\/channel/.test(q.url())) counter.n++; });
    await p.goto(BASE + "/__t.html?emu&pack=calera");
    const uid = await p.evaluate(async () => {
        const { auth, db } = await import("/js/firebase.js");
        const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
        const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachevid", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
        await F.setDoc(F.doc(db, "teacher/" + c.user.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() });
        return c.user.uid;
    });
    return { ctx, p, uid, counter };
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
    { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const R = await device("remote"), DOCS = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/", AUTH = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const enc = (v) => (v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v } : { integerValue: String(v) });
const dec = (v) => ("mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : "arrayValue" in v ? (v.arrayValue.values || []).map(dec) : "integerValue" in v ? +v.integerValue : "doubleValue" in v ? v.doubleValue : Object.values(v)[0]);
const put = (path, d) => fetch(DOCS + path, { method: "PATCH", headers: AUTH, body: JSON.stringify({ fields: enc(d).mapValue.fields }) }), get = async (path) => { const r = await fetch(DOCS + path, { headers: AUTH }); return r.ok ? dec({ mapValue: { fields: (await r.json()).fields } }) : null; };
const T = "teacher/" + R.uid + "/", at = Date.now() - 26 * 3600000, d = new Date(at), iso = (x) => x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2) + "-" + ("0" + x.getDate()).slice(-2);
await put(T + "rosters/all", { periods: { "1st": ["Ava", "Ben", "Cora"] } });
await put(T + "evidence/" + iso(d), { day: iso(d), v: 1, ev: { mine: { k: "note", at, p: "1st", src: "me", topic: "", std: "", t: "Kept" } } });
await put("rooms/123456", { owner: R.uid, kind: "notes", status: "open", at });
await put(T + "games/notes", { v: 1, status: "open", code: "123456", per: "1st", title: "Is It a Function?", mode: "roster", names: ["Ava", "Ben", "Cora"], taken: [], tell: "close", work: true, fs: true, at, hb: at, host: "old", board: "", codes: {}, now: null, show: null,
    players: { a: { nm: "Ava", ni: 0 }, b: { nm: "Ben", ni: 1 }, c: { nm: "Cora", ni: 2 } }, past: [{ n: 1, q: "Find f(3) when f(x) = 2x.", a: "6", al: [], id: "8.14-03", open: false, t0: at, t1: at + 60000, tool: "", ex: 0, wb: 0, to: null, again: 0, res: { a: { y: "6", ok: true }, b: { y: "Ben says 5", ok: false } } }], ci: null });
await R.p.goto(BASE + "/remote.html?emu&screen=blank&period=1st");
let n = null; for (let i = 0; i < 40; i++) { n = await get(T + "games/notes"); if (n && n.status === "none") break; await sleep(500); }
check(n && n.status === "none", "the old session closed"); for (let i = 0; i < 20 && await get("rooms/123456"); i++) await sleep(300);   // the room goes just after the session says it closed
check(!(await get("rooms/123456")), "its room is gone");
const e = await get(T + "evidence/" + iso(d)), live = Object.values((e && e.ev) || {}).find((x) => x.k === "live");
check(!!live, "the check-ins were kept as counts"); check(live && live.cks.length === 1 && live.cks[0].of === 3 && live.cks[0].in === 2 && live.cks[0].ok === 1 && live.std === "8.14" && live.src === "app", "3 students, 2 answered, 1 right, on 8.14");
check(!/Ava|Ben|Cora/.test(JSON.stringify(live)), "no names or answers in it"); check(e.ev.mine && e.ev.mine.t === "Kept", "the day's other entries are untouched");
await R.p.goto(BASE + "/evidence.html?emu"); await R.p.locator('[data-k="per1st"]').click(); await R.p.locator('[data-k="start"]').click(); await R.p.locator('[data-k="wait"]').click(); await R.p.locator('[data-k="wait"]').click(); await R.p.locator('[data-k="wait"]').click(); await R.p.locator('[data-k="sn:1"]').click(); await R.p.locator('[data-k="finish"]').click();
await R.p.waitForFunction(() => document.querySelector("#status").textContent === "Saved", null, { timeout: 15000 }).catch(() => {});
const t = await get(T + "evidence/" + iso(new Date())); check(t && Object.values(t.ev).map((x) => x.k).sort().join() === "run,seat,wait", "a signed-in capture saved: " + (t && Object.values(t.ev).map((x) => x.k).join()));
await R.p.locator("#tabs").getByRole("button", { name: "Log" }).click(); if (d.getDay() === 0) await R.p.getByRole("button", { name: "Earlier" }).click();
const seen = await R.p.getByText("2 of 3 answered").first().waitFor({ timeout: 8000 }).then(() => 1, () => 0); check(seen, "the log shows the Live notes counts");
// 3. A colleague with no sign-in opens the observer link, taps, and the teacher adds it. Names never leave the teacher's page.
await put(T + "seats/chart", { v: 1, at: 1, periods: { "1st": { at: 1, items: [{ id: "d0", k: "pair", x: 300, y: 200, r: 0 }, { id: "d1", k: "pair", x: 500, y: 200, r: 0 }], seats: { "d0:0": "Ava", "d0:1": "Ben", "d1:0": "Cora" } } } });
await R.p.reload(); await R.p.locator("#tabs").getByRole("button", { name: "Share", exact: true }).click(); await R.p.locator('[data-k="ob1st"]').click(); await R.p.locator('[data-k="obgo"]:not([disabled])').click(); await R.p.locator(".evObs").waitFor({ timeout: 10000 });
let tok = ""; for (let i = 0; i < 30 && !tok; i++) { const o = await get(T + "evidence/observe"); tok = Object.keys((o && o.items) || {})[0] || ""; await sleep(400); }
const L = await get("observe/" + tok); check(L && L.n === 3 && L.seats.length === 3, "the link holds 3 numbered seats" + (L && L.seats.length === 3 ? "" : ": " + tok + JSON.stringify(L))); check(!/Ava|Ben|Cora/.test(JSON.stringify(L)), "no names in the link");
const octx = await browser.newContext({ viewport: { width: 390, height: 844 } }); await octx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => r.fulfill({ path: FB + r.request().url().split("/").pop(), contentType: "text/javascript" })); await octx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
const o = await octx.newPage(), asked = []; o.on("pageerror", (e) => { console.log("PAGEERROR observer", e.message); fails.push("observer page error"); }); o.on("request", (q) => asked.push(q.url())); await o.goto(BASE + "/observe.html?emu#" + tok);
await o.locator('[data-k="role"]').fill("8th grade math teacher"); await o.locator('[data-k="fblock"]').click(); if (process.env.SHOTS) await o.screenshot({ path: process.env.SHOTS + "/observer-1-start.png" });
await o.locator('[data-k="start"]').click(); await o.locator('[data-k="sd0:0"]').click(); await o.locator('[data-k="sd1:0"]').click(); await o.locator('[data-k="sd1:0"]').click(); await o.locator('[data-k="undo"]').click(); await o.locator('[data-k="block"]').click(); await o.locator('[data-k="blockhGave a hint"]').click(); await o.locator('[data-k="note"]').fill("Seat 2 explained it well"); await o.getByRole("button", { name: "Save note" }).click();
if (process.env.SHOTS) { await o.evaluate(() => scrollTo(0, 0)); await o.screenshot({ path: process.env.SHOTS + "/observer-2-running.png" }); }
const text = await o.locator("body").innerText(); check(!/Ava|Ben|Cora|%.*average|grade:/i.test(text), "the observer sees no names or scores"); check(/2 of 3 answered/.test(text), "2 of 3 answered, by number");
await o.reload(); await o.locator(".evTime").waitFor({ timeout: 15000 }); check(/2 of 3 answered/.test(await o.locator("body").innerText()), "a reload keeps the observer's capture running"); await o.locator('[data-k="finish"]').click(); await o.waitForFunction(() => /Sent/.test(document.querySelector("#status").textContent), null, { timeout: 15000 }).catch(() => {}); check(/How the teacher responded: Gave a hint 1/.test(await o.locator("body").innerText()), "worded about the teacher");
if (process.env.SHOTS) await o.screenshot({ path: process.env.SHOTS + "/observer-3-done.png" });
const add = R.p.getByRole("button", { name: /Add 4 taps to my log/ }); const came = await add.waitFor({ timeout: 10000 }).then(() => 1, () => 0); check(came, "the teacher sees 4 taps arrive"); const before = await get(T + "evidence/" + iso(new Date())); check(!Object.values(before.ev).some((x) => x.src === "obs"), "nothing is in the log until the teacher adds it"); if (came) await add.click();
let after = null; for (let i = 0; i < 30; i++) { after = await get(T + "evidence/" + iso(new Date())); if (Object.values(after.ev).filter((x) => x.src === "obs").length === 5) break; await sleep(400); }
const obs = Object.values(after.ev).filter((x) => x.src === "obs"); check(obs.length === 5 && obs.every((x) => x.by === "8th grade math teacher" && x.p === "1st"), "capture and 4 taps saved as Entered by observer: " + obs.map((x) => x.k).join()); check(Object.values(after.ev).filter((x) => x.src === "me").length === 3, "the teacher's own capture is untouched"); await R.p.getByText("All of it is in your log.").waitFor({ timeout: 5000 }).then(() => check(true, "nothing left to add"), () => check(false, "nothing left to add"));
await R.p.getByRole("button", { name: "Turn off link" }).click(); await R.p.getByRole("button", { name: "Yes, turn it off" }).click(); await o.getByText("This link is turned off").waitFor({ timeout: 10000 }).then(() => check(true, "turning it off closes the observer's page"), () => check(false, "turning it off closes the observer's page")); check(!(await get("observe/" + tok)), "the link's data is deleted");
await browser.close(); if (fails.length) { console.log(fails.length + " failed"); process.exit(1); } console.log("evidence emulator e2e passed");

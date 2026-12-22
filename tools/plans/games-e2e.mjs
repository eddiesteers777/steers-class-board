// The games side end to end on the emulators (firestore 8080, auth 9099, database 9000) with the real rules, this repo served on 127.0.0.1:5000.
// Made-up teachers and students only. Needs FIREBASE_SDK (…/node_modules/firebase/) and OWNER_EMAIL (sent to the local emulator only).
//   free   a Games Free teacher: kept off other pages, makes a set, locked games, a whole Vault Raid with typed names, the 40-player limit, a report to download, 10 sets.
//          With FIREBASE_SDK pointing at the counting copy (tools/board/count-reads-sdk.py) it also proves that the game saved nothing to Firestore.
//   plus   a Games Plus teacher: the bank picker, a Plus game, the exit ticket
//   full   the owner and a teacher with no plan: Anchor Board as before, Teacher access gives a plan, the preview
// MC=1 with free: the pasted questions are multiple choice, so the student taps a choice.
// Run: node tools/plans/games-e2e.mjs <free|plus|full|load> <shots dir>
import fs from "node:fs"; import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const WHO = process.argv[2] || "free", OUT = process.argv[3] || "./shots", BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", FONTS = process.env.FONTS || "";
const DOCS = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const enc = (v) => (v == null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } });
const dec = (f) => (!f || "nullValue" in f ? null : "integerValue" in f ? +f.integerValue : "arrayValue" in f ? (f.arrayValue.values || []).map(dec) : "mapValue" in f ? Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : Object.values(f)[0]);
const get = async (p) => { const r = await fetch(DOCS + "/" + p, { headers: H }); return r.ok ? dec({ mapValue: { fields: (await r.json()).fields } }) : null; };
const put = async (p, d) => { const r = await fetch(DOCS + "/" + p + "?" + Object.keys(d).map((k) => "updateMask.fieldPaths=" + k).join("&"), { method: "PATCH", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, enc(v)])) }) }); assert.ok(r.ok, "seed " + p); };
const RTDB = "http://127.0.0.1:9000/", NS = ".json?ns=steers-class-board-default-rtdb", rget = async (p) => (await fetch(RTDB + p + NS, { headers: H })).json(), rput = async (p, d, m) => { const r = await fetch(RTDB + p + NS, { method: m || "PUT", headers: H, body: JSON.stringify(d) }); assert.ok(r.ok, "rtdb " + p + " " + r.status); };
const rj = async (p) => { const v = await rget(p); return v && v.j ? JSON.parse(v.j) : null; };
const seedPlan = async (email, plan) => { await put("access/" + email, { email, at: 1, from: "added", plan }); await rput("gameHosts/" + email.replace(/\./g, ","), plan); };
const bytes = new Map();
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const logs = [], RUN = Date.now().toString(36);
async function ctx(o) {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...o });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\//, (r) => r.fulfill({ path: FB + r.request().url().split("/").pop(), contentType: "text/javascript" }));
    await c.route(/fonts\.googleapis\.com/, (r) => r.fulfill({ body: FONTS ? fs.readFileSync(FONTS, "utf8") : "", contentType: "text/css" })); await c.route(/fonts\.gstatic\.com|google\.com/, (r) => r.fulfill({ body: "", contentType: "text/plain" }));
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/5000\/join/, (r) => r.fulfill({ status: 302, headers: { location: "/play.html" } }));
    c.on("page", (p) => { const own = {}; bytes.set(p, own); p.on("websocket", (w) => { if (/9000/.test(w.url())) w.on("framereceived", (f) => { own.n = (own.n || 0) + (f.payload || "").length; }); }); p.on("pageerror", (e) => logs.push("PAGEERROR " + p.url() + " " + e.message)); p.on("console", (m) => { if (m.type() === "error") logs.push(p.url().slice(21, 60) + " " + m.text().slice(0, 200)); }); });
    return c;
}
async function teacher(email, o) {
    const c = await ctx(o), p = await c.newPage(); await p.goto(BASE + "/__t.html?emu");
    const uid = await p.evaluate(async (email) => { const { auth } = await import("/js/firebase.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
        return (await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: email.replace(/\W/g, ""), email, email_verified: true, name: "Test Teacher" })))).user.uid; }, email);
    return { c, p, uid };
}
let cur = null; const shot = async (p, n) => { await sleep(700); await p.screenshot({ path: OUT + "/" + WHO + "-" + n + ".png" }); };
process.on("uncaughtException", async (e) => { try { await cur.screenshot({ path: OUT + "/" + WHO + "-FAIL.png" }); } catch { /* no page */ } console.log("FAIL", String(e.stack).slice(0, 900), "\n", logs.slice(-8).join("\n")); process.exit(1); });
const lands = async (p, from, to) => { await p.goto(BASE + from).catch(() => {}); await p.waitForURL(to, { timeout: 20000 }); };
async function join(code, name, o) {
    const c = await ctx(o || {}), p = await c.newPage(); await p.goto(BASE + "/play.html?emu&code=" + code);
    await p.waitForSelector("form.pform", { timeout: 20000 }); let f = p.locator("form.pform input:visible").first();
    if (!/name/i.test((await p.locator("form.pform").innerText()) + (await f.getAttribute("placeholder") || ""))) { await p.click("form.pform button.pbtn.go"); await sleep(1500); f = p.locator("form.pform input:visible").first(); }
    await f.fill(name); await p.click("form.pform button.pbtn.go"); return p;
}
async function code(k) { const n = k.locator("input:visible"); if (await n.count()) await n.first().fill("482"); else for (const d of "482") await k.click("button:text-is('" + d + "')"); const g = k.locator("button.pbtn.go:visible"); if (await g.count()) await g.first().click(); }
const add = (p, i, q, a, w) => (async () => { const r = p.locator(".ghq").nth(i); await r.locator("textarea").fill(q); await r.locator(".ghf.ga input").fill(a); for (let k = 0; k < (w || []).length; k++) await r.locator(".ghw input").nth(k).fill(w[k]); })();
const noSide = async (p, n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(w <= 1, n + " slides sideways by " + w); };

if (WHO === "free") {
    const out = await ctx({ deviceScaleFactor: 2 }), l = cur = await out.newPage(); await l.goto(BASE + "/gamehome.html?emu"); await l.waitForSelector("text=Teacher sign in"); assert.equal(await l.locator(".ghmode.locked").count(), 0); await shot(l, "landing");
    await l.setViewportSize({ width: 390, height: 844 }); await noSide(l, "landing"); await shot(l, "landing-phone"); await out.close();
    const email = "free" + RUN + "@example.com"; await seedPlan(email, "games");
    const { c, p, uid } = await teacher(email, { deviceScaleFactor: 2 }); cur = p;
    for (const x of ["/index.html", "/remote.html", "/board.html", "/grades.html", "/games.html", "/maker.html"]) await lands(p, x, /gamehome\.html/);
    console.log("ok: other pages send a Games account to the games home");
    await p.waitForSelector("text=Make your first set"); assert.equal(await p.textContent("#plan"), "Games Free"); assert.equal(await p.locator(".ghmode.locked").count(), 3); assert.ok(await p.locator("#full").isHidden()); await shot(p, "home-empty");
    await p.click("text=Make your first set"); assert.equal(await p.locator("text=Add from the standards bank").count(), 0);
    await p.fill("#edTitle", "One-step equations"); await add(p, 0, "Solve x + 4 = 9", "5", ["4", "6", "13"]); await p.click("#edAdd"); await add(p, 1, "Solve 3x = 12", ""); await p.click("#edSave");
    await p.waitForSelector("text=Type the answer."); await add(p, 1, "Solve 3x = 12", "4"); await shot(p, "editor");
    await p.click("text=Paste or import"); await p.fill("dialog textarea", process.env.MC ? "Question Text\tOption 1\tOption 2\tOption 3\tCorrect Answer\n" + Array.from({ length: 12 }, (_, i) => "What is " + (i + 2) + " + 3?\t" + (i + 90) + "\t" + (i + 5) + "\t" + (i + 60) + "\t2").join("\n") : "Question\tAnswer\n" + Array.from({ length: 12 }, (_, i) => "What is " + (i + 2) + " + 3?\t" + (i + 5)).join("\n")); await p.click("text=Add these questions"); await p.waitForFunction(() => document.querySelectorAll(".ghq").length === 14);
    await p.click("#edSave"); await p.waitForSelector(".ghrow"); assert.match(await p.textContent(".ghrow"), /14 questions/);
    const id = await p.getAttribute(".ghrow", "data-id"), set = await get("teacher/" + uid + "/games/s_" + id); assert.equal(set.cats.flatMap((k) => k.clues).length, 14); assert.equal(set.cats[0].clues[0].ch.length, 4);
    const cw = await p.evaluate(() => globalThis.__R && globalThis.__R.write); if (cw) assert.ok(Object.values(cw).reduce((a, b) => a + b, 0) >= 2, "the counter sees a set being saved: " + JSON.stringify(cw));
    await p.click(".ghrow >> text=Edit"); await p.waitForSelector(".ghq"); await p.fill("#edTitle", "One-step equations, 7th"); await p.click("#edSave"); await p.waitForSelector(".ghrow >> text=7th");
    await p.click(".ghrow >> text=Copy"); await p.waitForSelector(".ghq"); await p.click("#edSave"); await p.waitForFunction(() => document.querySelectorAll(".ghrow").length === 2); await p.click(".ghrow:has-text('Copy of') >> text=Remove"); await p.click("text=Tap again to remove"); await p.waitForFunction(() => document.querySelectorAll(".ghrow").length === 1);
    await shot(p, "home"); await p.setViewportSize({ width: 390, height: 844 }); await noSide(p, "home"); await shot(p, "home-phone"); await p.click(".ghrow >> text=Edit"); await p.waitForSelector(".ghq"); await noSide(p, "editor"); await shot(p, "editor-phone"); await p.setViewportSize({ width: 1366, height: 768 }); await p.click(".ghfoot >> text=Close");
    console.log("ok: sets are made, imported, edited, copied and removed");
    await p.click(".ghrow >> text=Play"); await p.waitForSelector("text=Open the room", { timeout: 20000 }); assert.equal(await p.locator(".mdcard.locked").count(), 3);
    await p.click(".mdcard:has-text('Island Grab')"); await p.waitForSelector("text=is part of Games Plus"); await shot(p, "setup");
    for (const t of ["Pick from my class list", "Add to student profiles", "Bronze / Silver / Gold", "Fact Blitz", "Live Arena"]) assert.equal(await p.locator("#livePanel >> text=" + t).count(), 0, t + " is not on the games side");
    assert.equal(await p.locator("text=Save this game's report").count(), 0); await p.evaluate(() => { globalThis.__R = Object.assign(globalThis.__R || {}, { write: {} }); });
    await p.evaluate(() => { const i = [...document.querySelectorAll("label.gpchk")].find((x) => /show.*work/i.test(x.textContent)); const b = i && i.querySelector("input"); if (b && b.checked) b.click(); });
    await p.click("text=Open the room"); await p.waitForSelector("text=Start the game", { timeout: 20000 }); const room = async () => (await rj("live/" + uid + "/room")) || {}; let G = await room(); assert.equal(G.mode, "typed"); assert.equal(G.opts.prof, false);
    const [s] = await Promise.all([c.waitForEvent("page"), p.click("#openShow")]); await s.setViewportSize({ width: 1920, height: 1080 }); cur = s; await s.waitForSelector("#stage :text('" + G.code.slice(0, 3) + "')", { timeout: 20000 }).catch(() => {}); 
    const k = cur = await join(G.code, "Ava", { deviceScaleFactor: 2 }); await k.waitForFunction(() => /vault|code/i.test(document.body.innerText)); await sleep(800); await shot(k, "kid-code");
    await code(k);
    for (let i = 0; i < 20 && !Object.values((await room()).players).length; i++) await sleep(500);
    G = await room(); assert.equal(Object.values(G.players)[0].nm, "Ava"); await shot(s, "class-lobby"); await shot(p, "host-lobby");
    // 45 more try to get in: 40 fit
    for (let i = 0; i < 45; i++) await rput("rooms/" + G.code + "/p/bot" + i, { nm: "Kid" + "ABCDEFGHI"[Math.floor(i / 5)] + "abcde"[i % 5], code: "123", at: Date.now() });
    for (let i = 0; i < 40; i++) { await sleep(500); if (Object.keys((await room()).players).length >= 40) break; } await sleep(3000); G = await room(); assert.equal(Object.keys(G.players).length, 40, "40 players at most: " + Object.keys(G.players).length);
    let full = 0; for (let i = 0; i < 45; i++) { const x = await rj("rooms/" + G.code + "/s/bot" + i); if (x && /full/.test(JSON.stringify(x))) full++; } assert.equal(full, 6, "the other 6 are told the game is full: " + full);
    console.log("ok: typed names, 40 players, the rest told it is full");
    await p.bringToFront(); await p.click("text=Start the game"); cur = k; await k.bringToFront(); await k.waitForSelector(".pq", { timeout: 20000 }); await shot(k, "kid-question");
    const t = await k.textContent(".pq"), m = /What is (\d+) \+ 3/.exec(t), a = m ? String(+m[1] + 3) : /x \+ 4/.test(t) ? "5" : "4";
    const pick = k.locator("form.ans button:text-is('" + a + "'), .pachoice:has-text('" + a + "')"); if (await k.locator(".pafield input:visible").count()) { await k.locator(".pafield input:visible").first().fill(a); await k.click("form.ans button.pbtn.go"); } else { await pick.first().click(); const g = k.locator("form.ans button.pbtn.go:visible"); if (await g.count()) await g.first().click().catch(() => {}); }
    for (let i = 0; i < 16 && !Object.values((await room()).players).some((x) => x.nm === "Ava" && x.r === 1); i++) await sleep(500);
    assert.ok(Object.values((await room()).players).some((x) => x.nm === "Ava" && x.r === 1), "the answer counted"); await shot(s, "class-play"); cur = p; await p.bringToFront(); await shot(p, "host-play");
    const end = async () => { for (let i = 0; i < 4 && (await room()).status === "play"; i++) { const b = p.locator("#livePanel button:has-text('End')").first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); await sleep(1500); } }; await end(); await sleep(4000); G = await room(); assert.equal(G.status, "done"); const [dl] = await Promise.all([p.waitForEvent("download"), p.click("text=Download this report")]); const csv = fs.readFileSync(await dl.path(), "utf8"); assert.ok(/Player,Score,Right,Answered/.test(csv) && /Ava,\d+,1,1/.test(csv), csv.slice(0, 200)); await shot(s, "class-done"); await shot(p, "host-done");
    await p.locator("#livePanel button:has-text('Exit ticket')").first().click(); await p.waitForSelector("text=The exit ticket is part of Games Plus"); await p.locator("#livePanel button:has-text('Follow-up game')").first().click(); await p.waitForSelector("text=The follow-up game is part of Games Plus");
    for (const x of ["games/results", "games/room", "games/cmd", "data/index"]) assert.equal(await get("teacher/" + uid + "/" + x), null, "nothing saved at " + x); assert.equal(await get("rooms/" + G.code), null);
    for (let i = 0; i < 3 && (await room()).status === "done"; i++) { const b = p.locator("#livePanel button:has-text('Close')").first(); if (await b.count()) await b.click(); await sleep(1500); }
    assert.equal((await room()).status, "none", "the room closed"); assert.equal(await rget("rooms/" + G.code), null, "the names and answers are gone");
    const wr = {}; for (const [n, g] of [["host", p], ["class screen", s], ["student", k]]) { const w = await g.evaluate(() => globalThis.__R && globalThis.__R.write); wr[n] = w; if (w) assert.deepEqual(Object.keys(w), [], n + " saved to Firestore: " + JSON.stringify(w)); }
    console.log(wr.host ? "ok: 0 Firestore saves from the teacher's page, the class screen and the student in the whole game" : "(saves not counted: not the counting SDK)");
    await put("teacher/" + uid + "/games/index", { sets: Array.from({ length: 9 }, (_, i) => ({ id: "x" + i, title: "Set " + i, clues: 5, at: i + 1 })).concat([{ id, title: "One-step equations, 7th", clues: 14, at: 99 }]), at: 99 });
    await p.goto(BASE + "/gamehome.html"); await p.waitForSelector("text=10 of 10"); await p.click("text=New set"); await p.waitForSelector("text=Your plan keeps 10 sets"); assert.equal(await p.locator("#edTitle").count(), 0); await p.click(".ghrow >> nth=0 >> text=Edit"); await p.waitForSelector(".ghq"); await p.click("#edSave"); await p.waitForSelector("text=10 of 10"); await shot(p, "ten-sets");
    console.log("ok: a whole Vault Raid, report downloaded, extras locked, 10 sets at most");
}
if (WHO === "plus") {
    const email = "plus" + RUN + "@example.com"; await seedPlan(email, "plus");
    const { c, p, uid } = await teacher(email, { deviceScaleFactor: 2 }); cur = p; await p.goto(BASE + "/gamehome.html"); await p.waitForSelector("text=Make your first set"); assert.equal(await p.locator(".ghmode.locked").count(), 0);
    await p.goto(BASE + "/gamehome.html?new"); await p.waitForSelector("#edTitle"); await p.fill("#edTitle", "From the bank"); await p.click("text=Add from the standards bank"); await p.waitForSelector(".ghbk", { timeout: 20000 });
    for (let i = 0; i < 6; i++) await p.locator(".ghbk input").nth(i).check(); await shot(p, "bank"); await p.click("text=Add 6 questions"); await p.waitForFunction(() => document.querySelectorAll(".ghq").length === 6); await p.click("#edSave"); await p.waitForSelector(".ghrow");
    await p.click(".ghrow >> text=Play"); await p.waitForSelector("text=Open the room"); assert.equal(await p.locator(".mdcard.locked").count(), 0); await p.click(".mdcard:has-text('Reef Builder')"); await p.evaluate(() => { const i = [...document.querySelectorAll("label.gpchk")].find((x) => /Save this game's report/.test(x.textContent)).querySelector("input"); if (!i.checked) i.click(); }); await p.click("text=Open the room"); await p.waitForSelector("text=Start the game", { timeout: 20000 });
    const room = async () => (await rj("live/" + uid + "/room")) || {}; let G = await room(); assert.equal(G.gmk, "reef"); const k = cur = await join(G.code, "Ben"); await k.waitForSelector(".mdhowto", { timeout: 15000 }); cur = p; await p.bringToFront(); await p.click("text=Start the game"); await k.waitForSelector(".pq", { timeout: 20000 }); await shot(k, "kid-reef");
    const s = await c.newPage(); await s.setViewportSize({ width: 1920, height: 1080 }); cur = s; await s.goto(BASE + "/gamehost.html?show&emu"); await s.waitForSelector(".mdscene", { timeout: 20000 }); await shot(s, "class-reef"); cur = p; await p.bringToFront();
    for (let i = 0; i < 4 && (await room()).status === "play"; i++) { const b = p.locator("#livePanel button:has-text('End')").first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); await sleep(1500); } await sleep(2500);
    await p.locator("#livePanel button:has-text('Exit ticket')").first().click(); await p.waitForSelector("text=Start the exit ticket"); await shot(p, "exit"); const res = await get("teacher/" + uid + "/games/results"); assert.equal(res.list.length, 1, "Plus keeps its report"); assert.equal(await get("teacher/" + uid + "/games/room"), null); await lands(p, "/remote.html", /gamehome\.html/); console.log("ok: Games Plus has every game, the bank and exit tickets, and still not the rest of the site");
}
if (WHO === "load") {   // a class of 30 answering for a minute, with a drawing on every answer: what the live database sends, and that Firestore gets nothing
    const email = "load" + RUN + "@example.com"; await seedPlan(email, "games"); const { c, p, uid } = await teacher(email); cur = p;
    const clues = Array.from({ length: 40 }, (_, i) => ({ p: 100, q: "What is " + (i + 2) + " + 3?", a: String(i + 5) }));
    await put("teacher/" + uid + "/games/s_l", { id: "l", title: "Load", cats: [{ n: "Q", clues }] }); await put("teacher/" + uid + "/games/index", { sets: [{ id: "l", title: "Load", clues: 40, at: 1 }] });
    await p.goto(BASE + "/gamehost.html?vset=l&emu"); await p.waitForSelector("text=Open the room"); await p.click("text=Open the room"); await p.waitForSelector("text=Start the game", { timeout: 20000 });
    const live = () => rj("live/" + uid + "/room"), G = await live(), R = "rooms/" + G.code + "/p/"; const [s] = await Promise.all([c.waitForEvent("page"), p.click("#openShow")]);
    const far = await c.newPage(); await far.addInitScript(() => { delete globalThis.BroadcastChannel; }); await far.goto(BASE + "/gamehost.html?show&emu");   // a class screen on another computer
    const k = await join(G.code, "Ava"); await sleep(1500); await code(k);
    const N = 29, ids = Array.from({ length: N }, (_, i) => "b" + i); await Promise.all(ids.map((b, i) => rput(R + b, { nm: "Kid" + "ABCDEF"[Math.floor(i / 5)] + "abcde"[i % 5], code: "123", cn: 1, at: Date.now() }))); await sleep(5000); await p.bringToFront(); await p.click("text=Start the game"); await sleep(3000);
    const v0 = await rj("rooms/" + G.code + "/s/b0"); assert.ok(v0 && v0.status === "play" && v0.q, "playing: " + JSON.stringify(v0).slice(0, 600) + (await live()).status);
    const t0 = Date.now(), b0 = [p, s, far, k].map((x) => bytes.get(x).n || 0), img = "data:image/png;base64," + "A".repeat(+(process.env.IMG || 30000)); let sent = 0; const SECS = +(process.env.SECS || 60);
    await Promise.all(ids.map(async (b) => { await sleep(Math.random() * 15000); while (Date.now() - t0 < SECS * 1000) { const v = await rj("rooms/" + G.code + "/s/" + b), m = v && v.q && /What is (\d+) \+ 3/.exec(v.q.t); if (m) { await rput(R + b, { a: { n: Date.now(), q: v.q.n, t: String(+m[1] + 3) }, img, iq: v.q.n, it: Date.now(), at: Date.now() }, "PATCH"); sent++; } await sleep(12000 + Math.random() * 6000); } }));
    await sleep(3500); const mins = (Date.now() - t0) / 60000, kb = [p, s, far, k].map((x, i) => Math.round(((bytes.get(x).n || 0) - b0[i]) / 1024 / mins)), now = await live(); kb[3] = Math.round(JSON.stringify(await rj("rooms/" + G.code + "/s/b0")).length / 1024 * sent / N / mins * 10) / 10;   // the real student page sits still here, so an answering one is worked out: one reply an answer
    console.log("answers " + sent + ", counted " + Object.values(now.players).reduce((a, x) => a + x.n, 0) + " in " + mins.toFixed(1) + " min; the game is " + Math.round(JSON.stringify(now).length / 1024) + " KB. KB a minute: teacher " + kb[0] + ", class screen on the same computer " + kb[1] + ", on another computer " + kb[2] + ", each student " + kb[3]);
    console.log("a 15-minute game of 30: about " + ((kb[0] + kb[1] + 30 * kb[3]) * 15 / 1024).toFixed(0) + " MB, with the class screen elsewhere " + ((kb[0] + kb[2] + 30 * kb[3]) * 15 / 1024).toFixed(0) + " MB");
    await k.screenshot({ path: OUT + "/load-kid.png" }); assert.ok(bytes.get(k).n > 0 && Object.values(now.players).some((x) => x.nm === "Ava"), "the student page is connected: " + bytes.get(k).n);
    for (const x of [p, s, far, k]) { const w = await x.evaluate(() => globalThis.__R && globalThis.__R.write); if (w) assert.deepEqual(w, {}, "saved to Firestore"); }
}
if (WHO === "full") {
    // the owner's own account id: database.rules.json names it
    const sub = process.env.OWNER_EMAIL.replace(/\W/g, ""); await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/steers-class-board/accounts:batchCreate", { method: "POST", headers: H, body: JSON.stringify({ users: [{ localId: "qjry6kjyhdWXAlnpXHtYglOY4Cy1", email: process.env.OWNER_EMAIL, emailVerified: true, providerUserInfo: [{ providerId: "google.com", rawId: sub, email: process.env.OWNER_EMAIL }] }] }) });
    const { p, c, uid } = await teacher(process.env.OWNER_EMAIL, {}); assert.equal(uid, "qjry6kjyhdWXAlnpXHtYglOY4Cy1"); cur = p; const email = "pilot" + RUN + "@example.com";
    await p.goto(BASE + "/access.html"); await p.waitForSelector("#addPlan"); await shot(p, "access"); await p.fill("#addBox", email); await p.selectOption("#addPlan", "games"); await p.click("#addGo");
    let e = null; for (let i = 0; i < 20 && !e; i++) { await sleep(400); e = await get("access/" + email); } assert.equal(e.plan, "games"); const hk = "gameHosts/" + email.replace(/\./g, ","); assert.equal(await rget(hk), "games", "live games are on for them");
    const row = p.locator("select").filter({ has: p.locator("option[value=plus]") }); await sleep(1000); await row.last().scrollIntoViewIfNeeded(); await shot(p, "access-list"); p.on("dialog", (d) => d.accept()); await p.locator("li:has-text('" + email + "') select").selectOption("plus"); for (let i = 0; i < 20 && (await rget(hk)) !== "plus"; i++) await sleep(400); assert.equal(await rget(hk), "plus"); for (let i = 0; i < 20 && (await get("access/" + email)).plan !== "plus"; i++) await sleep(300); assert.equal((await get("access/" + email)).plan, "plus"); console.log("ok: Teacher access gives and changes a plan");
    for (const x of ["/remote.html?screen=live", "/index.html", "/board.html"]) { await p.goto(BASE + x); await sleep(4000); assert.ok(!/gamehome/.test(p.url()), "the owner stays on " + x + ": " + p.url()); }
    await p.goto(BASE + "/remote.html?screen=live"); await p.waitForSelector(".mdcard", { timeout: 25000 }); assert.equal(await p.locator(".mdcard.locked").count(), 0); assert.ok(await p.locator("text=Fact Blitz").count()); await shot(p, "owner-remote");
    await p.goto(BASE + "/gamehome.html"); await p.waitForSelector(".ghmode"); assert.equal(await p.locator(".ghmode.locked").count(), 0); assert.ok(await p.locator("#full").isVisible());
    await p.goto(BASE + "/gamehome.html?as=games"); await p.waitForSelector(".ghnote"); assert.equal(await p.locator(".ghmode.locked").count(), 3); await shot(p, "preview"); await p.click("text=Back to your own"); await p.waitForFunction(() => document.querySelector("#plan").textContent === "Anchor Board" && !document.querySelector(".ghnote") && document.querySelector(".ghmode"));
    const old = "old" + RUN + "@example.com"; await put("access/" + old, { email: old, at: 1, from: "added" }); const t = await teacher(old, {}); cur = t.p; await t.p.goto(BASE + "/remote.html?screen=live"); await sleep(5000); assert.ok(!/gamehome/.test(t.p.url()), "a teacher with no plan stays on Anchor Board"); console.log("ok: full accounts are as before, and can preview the plans"); await c.close();
}
const bad = logs.filter((x) => /PAGEERROR|permission/i.test(x)); assert.equal(bad.length, 0, bad.slice(0, 8).join("\n")); console.log(WHO + " games e2e passed"); await browser.close(); process.exit(0);

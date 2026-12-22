// The games side end to end on the emulators (firestore 8080, auth 9099) with the real rules, this repo served on 127.0.0.1:5000.
// Made-up teachers and students only. Needs FIREBASE_SDK (…/node_modules/firebase/) and OWNER_EMAIL (sent to the local emulator only).
//   free   a Games Free teacher: kept off other pages, makes a set, locked games, a whole Vault Raid with typed names, the 40-player limit, one report
//   plus   a Games Plus teacher: the bank picker, a Plus game, the exit ticket
//   full   the owner and a teacher with no plan: Anchor Board as before, Teacher access gives a plan, the preview
// MC=1 with free: the pasted questions are multiple choice, so the student taps a choice.
// Run: node tools/plans/games-e2e.mjs <free|plus|full> <shots dir>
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
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const logs = [], RUN = Date.now().toString(36);
async function ctx(o) {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...o });
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\//, (r) => r.fulfill({ path: FB + r.request().url().split("/").pop(), contentType: "text/javascript" }));
    await c.route(/fonts\.googleapis\.com/, (r) => r.fulfill({ body: FONTS ? fs.readFileSync(FONTS, "utf8") : "", contentType: "text/css" })); await c.route(/fonts\.gstatic\.com|google\.com/, (r) => r.fulfill({ body: "", contentType: "text/plain" }));
    await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/5000\/join/, (r) => r.fulfill({ status: 302, headers: { location: "/play.html" } }));
    c.on("page", (p) => { p.on("pageerror", (e) => logs.push("PAGEERROR " + p.url() + " " + e.message)); p.on("console", (m) => { if (m.type() === "error") logs.push(p.url().slice(21, 60) + " " + m.text().slice(0, 200)); }); });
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
const add = (p, i, q, a, w) => (async () => { const r = p.locator(".ghq").nth(i); await r.locator("textarea").fill(q); await r.locator(".ghf.ga input").fill(a); for (let k = 0; k < (w || []).length; k++) await r.locator(".ghw input").nth(k).fill(w[k]); })();
const noSide = async (p, n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(w <= 1, n + " slides sideways by " + w); };

if (WHO === "free") {
    const out = await ctx({ deviceScaleFactor: 2 }), l = cur = await out.newPage(); await l.goto(BASE + "/gamehome.html?emu"); await l.waitForSelector("text=Teacher sign in"); assert.equal(await l.locator(".ghmode.locked").count(), 0); await shot(l, "landing");
    await l.setViewportSize({ width: 390, height: 844 }); await noSide(l, "landing"); await shot(l, "landing-phone"); await out.close();
    const email = "free" + RUN + "@example.com"; await put("access/" + email, { email, at: 1, from: "added", plan: "games" });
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
    await p.click(".ghrow >> text=Edit"); await p.waitForSelector(".ghq"); await p.fill("#edTitle", "One-step equations, 7th"); await p.click("#edSave"); await p.waitForSelector(".ghrow >> text=7th");
    await p.click(".ghrow >> text=Copy"); await p.waitForSelector(".ghq"); await p.click("#edSave"); await p.waitForFunction(() => document.querySelectorAll(".ghrow").length === 2); await p.click(".ghrow:has-text('Copy of') >> text=Remove"); await p.click("text=Tap again to remove"); await p.waitForFunction(() => document.querySelectorAll(".ghrow").length === 1);
    await shot(p, "home"); await p.setViewportSize({ width: 390, height: 844 }); await noSide(p, "home"); await shot(p, "home-phone"); await p.click(".ghrow >> text=Edit"); await p.waitForSelector(".ghq"); await noSide(p, "editor"); await shot(p, "editor-phone"); await p.setViewportSize({ width: 1366, height: 768 }); await p.click(".ghfoot >> text=Close");
    console.log("ok: sets are made, imported, edited, copied and removed");
    await p.click(".ghrow >> text=Play"); await p.waitForSelector("text=Open the room", { timeout: 20000 }); assert.equal(await p.locator(".mdcard.locked").count(), 3);
    await p.click(".mdcard:has-text('Island Grab')"); await p.waitForSelector("text=is part of Games Plus"); await shot(p, "setup");
    for (const t of ["Pick from my class list", "Add to student profiles", "Bronze / Silver / Gold", "Fact Blitz", "Live Arena"]) assert.equal(await p.locator("#livePanel >> text=" + t).count(), 0, t + " is not on the games side");
    await p.evaluate(() => { const i = [...document.querySelectorAll("label.gpchk")].find((x) => /Save this game's report/.test(x.textContent)).querySelector("input"); if (!i.checked) i.click(); });
    await p.evaluate(() => { const i = [...document.querySelectorAll("label.gpchk")].find((x) => /show.*work/i.test(x.textContent)); const b = i && i.querySelector("input"); if (b && b.checked) b.click(); });
    await p.click("text=Open the room"); await p.waitForSelector("text=Start the game", { timeout: 20000 }); const room = () => get("teacher/" + uid + "/games/room"); let G = await room(); assert.equal(G.mode, "typed"); assert.equal(G.opts.prof, false);
    const [s] = await Promise.all([c.waitForEvent("page"), p.click("#openShow")]); await s.setViewportSize({ width: 1920, height: 1080 }); cur = s; await s.waitForSelector("#stage :text('" + G.code.slice(0, 3) + "')", { timeout: 20000 }).catch(() => {}); 
    const k = cur = await join(G.code, "Ava", { deviceScaleFactor: 2 }); await k.waitForFunction(() => /vault|code/i.test(document.body.innerText)); await sleep(800); await shot(k, "kid-code");
    const digits = k.locator("input:visible"); if (await digits.count()) { await digits.first().fill("482"); } else for (const d of "482") await k.click("button:text-is('" + d + "')"); const goB = k.locator("button.pbtn.go:visible"); if (await goB.count()) await goB.first().click();
    for (let i = 0; i < 20 && !Object.values((await room()).players).length; i++) await sleep(500);
    G = await room(); assert.equal(Object.values(G.players)[0].nm, "Ava"); await shot(s, "class-lobby"); await shot(p, "host-lobby");
    // 45 more try to get in: 40 fit
    for (let i = 0; i < 45; i++) await put("rooms/" + G.code + "/p/bot" + i, { nm: "Kid" + "ABCDEFGHI"[Math.floor(i / 5)] + "abcde"[i % 5], code: "123", at: Date.now() });
    for (let i = 0; i < 40; i++) { await sleep(500); if (Object.keys((await room()).players).length >= 40) break; } await sleep(3000); G = await room(); assert.equal(Object.keys(G.players).length, 40, "40 players at most: " + Object.keys(G.players).length);
    let full = 0; for (let i = 0; i < 45; i++) { const x = await get("rooms/" + G.code + "/s/bot" + i); if (x && /full/.test(JSON.stringify(x))) full++; } assert.equal(full, 6, "the other 6 are told the game is full: " + full);
    console.log("ok: typed names, 40 players, the rest told it is full");
    await p.bringToFront(); await p.click("text=Start the game"); cur = k; await k.bringToFront(); await k.waitForSelector(".pq", { timeout: 20000 }); await shot(k, "kid-question");
    const t = await k.textContent(".pq"), m = /What is (\d+) \+ 3/.exec(t), a = m ? String(+m[1] + 3) : /x \+ 4/.test(t) ? "5" : "4";
    const pick = k.locator("form.ans button:text-is('" + a + "'), .pachoice:has-text('" + a + "')"); if (await k.locator(".pafield input:visible").count()) { await k.locator(".pafield input:visible").first().fill(a); await k.click("form.ans button.pbtn.go"); } else { await pick.first().click(); const g = k.locator("form.ans button.pbtn.go:visible"); if (await g.count()) await g.first().click().catch(() => {}); }
    for (let i = 0; i < 16 && !Object.values((await room()).players).some((x) => x.nm === "Ava" && x.r === 1); i++) await sleep(500);
    assert.ok(Object.values((await room()).players).some((x) => x.nm === "Ava" && x.r === 1), "the answer counted"); await shot(s, "class-play"); cur = p; await p.bringToFront(); await shot(p, "host-play");
    const end = async () => { for (let i = 0; i < 4 && (await room()).status === "play"; i++) { const b = p.locator("#livePanel button:has-text('End')").first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); await sleep(1500); } }; await end(); await sleep(4000); G = await room(); assert.equal(G.status, "done"); await p.waitForSelector("text=Report saved", { timeout: 15000 }); await shot(s, "class-done"); await shot(p, "host-done");
    await p.locator("#livePanel button:has-text('Exit ticket')").first().click(); await p.waitForSelector("text=The exit ticket is part of Games Plus"); await p.locator("#livePanel button:has-text('Follow-up game')").first().click(); await p.waitForSelector("text=The follow-up game is part of Games Plus");
    const res = await get("teacher/" + uid + "/games/results"); assert.equal(res.list.length, 1); assert.equal(await get("teacher/" + uid + "/data/index"), null, "nothing in Class Data");
    // Go over a missed question on the class screen, if there is one; then a second report replaces the first.
    await put("teacher/" + uid + "/games/results", { list: [{ ...res.list[0], id: "old", title: "An older game", at: 5 }], at: 5 });
    for (let i = 0; i < 3 && (await room()).status === "done"; i++) { const b = p.locator("#livePanel button:has-text('Close')").first(); if (await b.count()) await b.click(); await sleep(1500); }
    assert.equal((await room()).status, "none", "the room closed"); await p.goto(BASE + "/gamehome.html#results"); await p.waitForSelector(".ghres"); await p.click(".ghres summary"); await shot(p, "results");
    console.log("ok: a whole Vault Raid, report saved, extras locked");
}
if (WHO === "plus") {
    const email = "plus" + RUN + "@example.com"; await put("access/" + email, { email, at: 1, from: "added", plan: "plus" });
    const { c, p, uid } = await teacher(email, { deviceScaleFactor: 2 }); cur = p; await p.goto(BASE + "/gamehome.html"); await p.waitForSelector("text=Make your first set"); assert.equal(await p.locator(".ghmode.locked").count(), 0);
    await p.goto(BASE + "/gamehome.html?new"); await p.waitForSelector("#edTitle"); await p.fill("#edTitle", "From the bank"); await p.click("text=Add from the standards bank"); await p.waitForSelector(".ghbk", { timeout: 20000 });
    for (let i = 0; i < 6; i++) await p.locator(".ghbk input").nth(i).check(); await shot(p, "bank"); await p.click("text=Add 6 questions"); await p.waitForFunction(() => document.querySelectorAll(".ghq").length === 6); await p.click("#edSave"); await p.waitForSelector(".ghrow");
    await p.click(".ghrow >> text=Play"); await p.waitForSelector("text=Open the room"); assert.equal(await p.locator(".mdcard.locked").count(), 0); await p.click(".mdcard:has-text('Reef Builder')"); await p.click("text=Open the room"); await p.waitForSelector("text=Start the game", { timeout: 20000 });
    const room = () => get("teacher/" + uid + "/games/room"); let G = await room(); assert.equal(G.gmk, "reef"); const k = cur = await join(G.code, "Ben"); await k.waitForSelector(".mdhowto", { timeout: 15000 }); cur = p; await p.bringToFront(); await p.click("text=Start the game"); await k.waitForSelector(".pq", { timeout: 20000 }); await shot(k, "kid-reef");
    const s = await c.newPage(); await s.setViewportSize({ width: 1920, height: 1080 }); cur = s; await s.goto(BASE + "/gamehost.html?show&emu"); await s.waitForSelector(".mdscene", { timeout: 20000 }); await shot(s, "class-reef"); cur = p; await p.bringToFront();
    for (let i = 0; i < 4 && (await room()).status === "play"; i++) { const b = p.locator("#livePanel button:has-text('End')").first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); await sleep(1500); } await sleep(2500);
    await p.locator("#livePanel button:has-text('Exit ticket')").first().click(); await p.waitForSelector("text=Start the exit ticket"); await shot(p, "exit"); await lands(p, "/remote.html", /gamehome\.html/); console.log("ok: Games Plus has every game, the bank and exit tickets, and still not the rest of the site");
}
if (WHO === "full") {
    const { p, c } = await teacher(process.env.OWNER_EMAIL, {}); cur = p; const email = "pilot" + RUN + "@example.com";
    await p.goto(BASE + "/access.html"); await p.waitForSelector("#addPlan"); await shot(p, "access"); await p.fill("#addBox", email); await p.selectOption("#addPlan", "games"); await p.click("#addGo");
    let e = null; for (let i = 0; i < 20 && !e; i++) { await sleep(400); e = await get("access/" + email); } assert.equal(e.plan, "games");
    const row = p.locator("select").filter({ has: p.locator("option[value=plus]") }); await sleep(1000); await row.last().scrollIntoViewIfNeeded(); await shot(p, "access-list"); console.log("ok: Teacher access gives a plan");
    for (const x of ["/remote.html?screen=live", "/index.html", "/board.html"]) { await p.goto(BASE + x); await sleep(4000); assert.ok(!/gamehome/.test(p.url()), "the owner stays on " + x + ": " + p.url()); }
    await p.goto(BASE + "/remote.html?screen=live"); await p.waitForSelector(".mdcard", { timeout: 25000 }); assert.equal(await p.locator(".mdcard.locked").count(), 0); assert.ok(await p.locator("text=Fact Blitz").count()); await shot(p, "owner-remote");
    await p.goto(BASE + "/gamehome.html"); await p.waitForSelector(".ghmode"); assert.equal(await p.locator(".ghmode.locked").count(), 0); assert.ok(await p.locator("#full").isVisible());
    await p.goto(BASE + "/gamehome.html?as=games"); await p.waitForSelector(".ghnote"); assert.equal(await p.locator(".ghmode.locked").count(), 3); await shot(p, "preview"); await p.click("text=Back to your own"); await p.waitForFunction(() => document.querySelector("#plan").textContent === "Anchor Board" && !document.querySelector(".ghnote") && document.querySelector(".ghmode"));
    const old = "old" + RUN + "@example.com"; await put("access/" + old, { email: old, at: 1, from: "added" }); const t = await teacher(old, {}); cur = t.p; await t.p.goto(BASE + "/remote.html?screen=live"); await sleep(5000); assert.ok(!/gamehome/.test(t.p.url()), "a teacher with no plan stays on Anchor Board"); console.log("ok: full accounts are as before, and can preview the plans"); await c.close();
}
const bad = logs.filter((x) => /PAGEERROR|permission/i.test(x)); assert.equal(bad.length, 0, bad.slice(0, 8).join("\n")); console.log(WHO + " games e2e passed"); await browser.close(); process.exit(0);

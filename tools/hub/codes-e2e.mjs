// Student codes page end to end: the real codes.html + js/codesPage.js + the Students shell in Chromium, signed in
// as the teacher (stub store), talking to the real server code (functions-hub/hub.js) with the pretend class.
// node tools/hub/codes-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { makeHub } from "../../functions-hub/hub.js";
import { fakeStore, UID, seed } from "./fixture.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const SHOTS = process.argv[2] || "";
let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };

const docs = JSON.parse(JSON.stringify(seed));
docs["teacher/" + UID + "/rosters/all"].periods["2nd"] = ["Gia Park", "Hal Ruiz"];
const store = fakeStore(docs), hub = makeHub(store, { approved: async (t) => t.email === "t@x.org" });
const teacher = { uid: UID, token: { email: "t@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
// some students already in: Ava made a code, Ben is locked out
const link = (await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).links["1st"];
await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580", again: "2580" });
await hub({ op: "enter", k: link, nm: "Ben L.", code: "1357", again: "1357" });
for (let i = 0; i < 5; i++) await hub({ op: "enter", k: link, nm: "Ben L.", code: "1111" });

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const server = http.createServer(async (req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (u === "/__hub") {   // the pretend callable: the signed-in teacher's request goes to the real server code
        let body = ""; for await (const c of req) body += c;
        let out; try { out = { result: await hub(JSON.parse(body).data, teacher) }; } catch (e) { out = { error: { code: e.code || "internal", message: e.message } }; }
        res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(out)); return;
    }
    const f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
await ctx.route(/\/js\/boardStore\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `export async function ready() { return { uid: ${JSON.stringify(UID)}, name: "Teacher" }; } export function watch() { return () => {}; }` }));
await ctx.route(/\/js\/firebase\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "export const app = {};" }));
await ctx.route(/\/js\/contentPack\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "export const myPack = async () => 'calera'; export const mySetup = async () => null;" }));
await ctx.route(/\/js\/topbar\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/firebase-functions\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `
export const getFunctions = () => ({});
export const httpsCallable = (f, name) => async (data) => {
  const r = await fetch("/__hub", { method: "POST", body: JSON.stringify({ data }) }), j = await r.json();
  if (j.error) { const e = new Error(j.error.message); e.code = "functions/" + j.error.code; throw e; }
  return { data: j.result };
};` }));
await ctx.addInitScript(() => { try { localStorage.setItem("anchorboard-codes-period", "1st"); } catch (e) { /* ok */ } });
const page = await ctx.newPage();
await page.addInitScript(() => { const every = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => { if (ms === 20e3) window.__every = f; return every(f, ms, ...a); }; });   // the page's own 20-second refresh, on demand
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
const shot = async (name, el) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await (el ? page.locator(el) : page).screenshot({ path: path.join(SHOTS, name + ".png") }); };

await page.goto(BASE + "/codes.html");
await page.waitForSelector(".cdRow");
await page.waitForFunction(() => /hub\.html#/.test(document.querySelector(".cdUrl code").textContent));
const url = await page.locator(".cdUrl code").textContent();
assert.equal(url, BASE + "/hub.html#" + link);
assert.ok(await page.locator(".cdQr svg").count());
assert.equal(await page.locator(".sxn a[aria-current] span").textContent(), "Students");
assert.equal(await page.locator(".sxs a[aria-current]").textContent(), "Codes");
ok("Students > Students > Codes: the period's link (the same one the students already use) with its QR");

const rows = page.locator(".cdRow");
assert.equal(await rows.count(), 3);
assert.match(await rows.nth(0).textContent(), /Ava R\..*Last signed in Today.*Code made/);
assert.match(await rows.nth(1).textContent(), /Ben L\..*Locked for now/);
assert.match(await rows.nth(2).textContent(), /Cara D\..*Hasn't signed in yet.*No code yet/);
assert.equal(await rows.nth(2).locator(".cdReset").count(), 0);
assert.match(await page.locator(".cdCount").textContent(), /2 of 3 made a code · 1 locked/);
await shot("8-codes-page");
ok("each student: code made, locked or not yet, and when they last signed in");


await page.locator(".cdBtns .btn", { hasText: "Copy link" }).click();
assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url);
ok("Copy link puts the link on the clipboard");

await rows.nth(0).locator(".cdWho").click();
await page.waitForSelector("#kid[open] .cdWork li");
assert.deepEqual(await page.locator("#kid .cdWork b").allTextContents(), ["Slope practice", "Unit 3 test"]);
assert.match(await page.locator("#kid .cdWork").textContent(), /50% done.*Score 50%/);
await shot("9-profile", "#kid");
await page.locator("#kid .cdX").click();
ok("tapping a student opens their profile: code, last visit and their open work");

await shot("10-locked-row", ".cdKids");
await rows.nth(1).locator(".cdUnlock").click();
await page.waitForFunction(() => /Code made/.test(document.querySelectorAll(".cdRow")[1].textContent));
assert.equal(await rows.nth(1).locator(".cdUnlock").count(), 0);
assert.deepEqual(await hub({ op: "who", k: link, nm: "Ben L." }), { state: "code" });
assert.ok((await hub({ op: "enter", k: link, nm: "Ben L.", code: "1357" })).s);
ok("Unlock (one tap) lets Ben back in with his same code");

await rows.nth(1).locator(".cdReset").click();
await page.locator(".cdRow .btn.danger", { hasText: "Reset Ben L." }).click();
await page.waitForFunction(() => /No code yet/.test(document.querySelectorAll(".cdRow")[1].textContent));
assert.match(await page.locator(".cdCount").textContent(), /1 of 3 made a code$/);
assert.deepEqual(await hub({ op: "who", k: link, nm: "Ben L." }), { state: "new" });
ok("Reset (with a second tap to be sure) unlocks Ben and he makes a new code next time");

await page.locator(".cdLinkNew").click();
await page.locator(".cdSure .btn.danger").click();
await page.waitForFunction((old) => document.querySelector(".cdUrl code").textContent !== old, url);
const url2 = await page.locator(".cdUrl code").textContent();
assert.ok(/hub\.html#/.test(url2) && url2 !== url);
await assert.rejects(hub({ op: "names", k: link }), /turned off/);
ok("Make a new link turns the old one off");

await page.evaluate(() => scrollTo(0, 0)); await page.locator("#sxPerBtn").scrollIntoViewIfNeeded(); await page.waitForTimeout(400);   // the menu closes on scroll: let the page settle first (Dec 16: the Arcade card made the page taller; Dec 17: so did School hours, so start from the top)
await page.locator("#sxPerBtn").click();
await page.locator(".sxpgOpt", { hasText: "2nd" }).click();
await page.waitForFunction(() => /Gia P\./.test(document.querySelector(".cdList") ? document.querySelector(".cdList").textContent : ""));
assert.match(await page.locator(".cdKick").first().textContent(), /2nd period/);
await page.locator(".cdBtns .btn", { hasText: "Show QR big" }).click();
await page.waitForSelector("#qrBig[open] svg[role=img]");
await shot("10-qr-big", "#qrBig");
ok("the period picker switches to 2nd period's own link and names; Show QR big for the board");

// Dec 16: the Arcade switch for this period, on by default
await page.keyboard.press("Escape"); if (await page.locator("#qrBig[open]").count()) await page.locator("#qrBig .cdX").click();
const sw = page.locator(".cdArc:not(.cdPath) > .cdSw");
await page.waitForFunction(() => !document.querySelector(".cdArc:not(.cdPath) > .cdSw").disabled);
assert.equal(await sw.getAttribute("aria-checked"), "true");
assert.match(await page.locator(".cdArc:not(.cdPath) > .cdArcT .cdArcSt").textContent(), /On for 2nd period/);
await sw.click();
await page.waitForFunction(() => document.querySelector(".cdArc:not(.cdPath) > .cdSw").getAttribute("aria-checked") === "false");
assert.match(await page.locator(".cdArc:not(.cdPath) > .cdArcT .cdArcSt").textContent(), /Off for 2nd period/);
assert.deepEqual(store.docs.get("hubTeach/" + UID).arcOff, { "2nd": true });
assert.ok(store.docs.get("hubTeach/" + UID).links["2nd"]);
await shot("9-arcade-off", ".cdArc:not(.cdPath)");
await page.reload(); await page.waitForFunction(() => /Gia P\./.test(document.querySelector(".cdList") ? document.querySelector(".cdList").textContent : ""));
await page.waitForFunction(() => document.querySelector(".cdArc:not(.cdPath) > .cdSw").getAttribute("aria-checked") === "false" && !document.querySelector(".cdArc:not(.cdPath) > .cdSw").disabled);
await page.locator(".cdArc:not(.cdPath) > .cdSw").click();
await page.waitForFunction(() => document.querySelector(".cdArc:not(.cdPath) > .cdSw").getAttribute("aria-checked") === "true");
assert.deepEqual(store.docs.get("hubTeach/" + UID).arcOff, {});
ok("the Arcade switch turns the Arcade off and on for this period, stays after a reload, and keeps the link");
// Dec 22: My Path has its own switch per period, on by default; the Arcade's stays as it was
const pw = page.locator(".cdPath .cdSw"), pst = page.locator(".cdPath .cdArcSt"), off = (v) => page.waitForFunction((v) => { const b = document.querySelector(".cdPath .cdSw"); return b && !b.disabled && b.getAttribute("aria-checked") === v; }, v);
await off("true"); assert.match(await pst.textContent(), /On for 2nd period/); assert.equal(await page.locator(".cdPath a").getAttribute("href"), "hub.html?demo&preview&view=path"); await pw.click(); await off("false");
assert.match(await pst.textContent(), /Off for 2nd period/); assert.deepEqual(store.docs.get("hubTeach/" + UID).mpOff, { "2nd": true }); assert.deepEqual(store.docs.get("hubTeach/" + UID).arcOff, {}); await shot("9-my-path-off", ".cdPath");
await page.reload(); await off("false"); await pw.click(); await off("true"); assert.deepEqual(store.docs.get("hubTeach/" + UID).mpOff, {}); assert.ok(store.docs.get("hubTeach/" + UID).links["2nd"]); await shot("9-my-path-on", ".cdPath");
ok("the My Path switch turns it off and on for this period, stays after a reload, and leaves the Arcade alone");
// Dec 16: the leaderboard for all classes, on by default, one switch for every period
const sw2 = page.locator(".cdArcRow .cdSw");
await page.waitForFunction(() => !document.querySelector(".cdArcRow .cdSw").disabled);
assert.equal(await sw2.getAttribute("aria-checked"), "true");
assert.match(await page.locator(".cdArcRow .cdArcSt").textContent(), /On for every period/);
await sw2.click();
await page.waitForFunction(() => document.querySelector(".cdArcRow .cdSw").getAttribute("aria-checked") === "false" && !document.querySelector(".cdArcRow .cdSw").disabled);
assert.equal(store.docs.get("hubTeach/" + UID).arcAllOff, true);
assert.ok(store.docs.get("hubTeach/" + UID).links["2nd"]);
await page.reload(); await page.waitForFunction(() => document.querySelector(".cdArcRow .cdSw") && document.querySelector(".cdArcRow .cdSw").getAttribute("aria-checked") === "false" && !document.querySelector(".cdArcRow .cdSw").disabled);
await page.locator(".cdArcRow .cdSw").click();
await page.waitForFunction(() => document.querySelector(".cdArcRow .cdSw").getAttribute("aria-checked") === "true");
assert.equal(store.docs.get("hubTeach/" + UID).arcAllOff, false);
ok("the all-classes leaderboard switch turns off and on, stays after a reload, and keeps the links");

/* ---------- the Wardrobe switch (Dec 22): the Store and Make it yours, open or closed for this period ---------- */
{
    const card = page.locator(".cdWard"), wsw = card.locator(".cdSw"), st = card.locator(".cdArcSt"), msg = card.locator(".cdWardMsg"), rec = () => store.docs.get("hubTeach/" + UID);
    const is = (v) => page.waitForFunction((x) => { const b = document.querySelector(".cdWard .cdSw"); return b && !b.disabled && b.getAttribute("aria-checked") === x; }, String(v));
    await is(true); assert.equal(await page.evaluate(() => document.querySelector(".cdWard").previousElementSibling.className), "cdArc", "right after the Arcade's card");
    assert.deepEqual([await wsw.getAttribute("role"), await wsw.getAttribute("aria-label")], ["switch", "Wardrobe for 2nd period"]);
    assert.match(await card.textContent(), /can't open the Store or Make it yours, but their games and their work stay open/); assert.equal(await st.textContent(), "Open for 2nd period"); assert.equal(await msg.isHidden(), true); assert.equal(rec().wardOff, undefined);
    await shot("9-wardrobe-open", ".cdWard");
    // the keyboard: Space closes it and the switch keeps the keyboard
    await wsw.focus(); await page.keyboard.press("Space"); await is(false);
    assert.match(await st.textContent(), /^Closed for 2nd period\. .*within about half a minute\.$/); assert.deepEqual(rec().wardOff, { "2nd": true }); assert.ok(rec().links["2nd"]); assert.equal(rec().arcAllOff, false);
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector(".cdWard .cdSw")), true); assert.equal(await page.locator(".cdArc:not(.cdPath) > .cdSw").getAttribute("aria-checked"), "true", "the Arcade stays on");
    await shot("9-wardrobe-closed", ".cdWard");
    assert.deepEqual(await wsw.evaluate((b) => b.getAttribute("aria-describedby").split(" ").map((id) => document.getElementById(id).className)), ["cdArcSt", "cdWardMsg"], "what it says is read with the switch");
    // every switch on the page keeps the keyboard, after a save and when the page draws itself again; nothing takes it back from somewhere else
    const arc = page.locator(".cdArc:not(.cdPath) > .cdSw"), on = () => page.evaluate(() => (document.activeElement.classList.contains("cdSw") ? document.activeElement.getAttribute("aria-label") : "")), arcIs = (v) => page.waitForFunction((x) => { const b = document.querySelector(".cdArc:not(.cdPath) > .cdSw"); return !b.disabled && b.getAttribute("aria-checked") === x; }, String(v));
    await arc.focus(); await page.keyboard.press("Space"); await arcIs(false); assert.equal(await on(), "Arcade for 2nd period");
    assert.match(await card.textContent(), /can't open the Store or Make it yours, but their work stays open\./, "with the Arcade off it doesn't say the games are open"); assert.equal(await wsw.getAttribute("aria-checked"), "false"); await page.keyboard.press("Space"); await arcIs(true); assert.equal(await on(), "Arcade for 2nd period"); assert.match(await card.textContent(), /but their games and their work stay open\./);
    const again = async () => { const old = await arc.elementHandle(); await page.evaluate(() => window.__every()); await page.waitForFunction((b) => !b.isConnected, old); };
    await wsw.focus(); await again(); assert.equal(await on(), "Wardrobe for 2nd period", "the 20-second refresh"); await page.evaluate(() => document.activeElement.blur()); await again(); assert.equal(await on(), "");
    // from the server after a reload, and only this period
    await page.reload(); await page.waitForSelector(".cdWard"); await is(false);
    const per = async (p) => { await page.locator("#periodTabs button", { hasText: p }).evaluate((b) => b.click()); await page.waitForFunction((x) => document.querySelector(".cdWard .cdSw").getAttribute("aria-label") === "Wardrobe for " + x + " period", p); };
    await per("1st"); await is(true); assert.equal(await st.textContent(), "Open for 1st period"); await per("2nd"); await is(false);
    // a save that fails: the switch goes back and says so, on this period only; the next try works and the words go away
    await page.route("**/__hub", (r) => (/"tWard"/.test(r.request().postData() || "") ? r.fulfill({ contentType: "application/json", body: JSON.stringify({ error: { code: "unavailable", message: "no" } }) }) : r.fallback()));
    await wsw.click(); await page.waitForFunction(() => /Didn't save/.test(document.querySelector(".cdWard .cdWardMsg").textContent)); await is(false);
    assert.equal(await msg.textContent(), "Didn't save, so it's still closed. Couldn't reach the student codes server. Try again in a minute."); assert.equal(await msg.getAttribute("aria-live"), "polite"); assert.match(await st.textContent(), /^Closed for 2nd period/); assert.deepEqual(rec().wardOff, { "2nd": true }); assert.equal(await page.locator(".cdErr").count(), 0);
    await shot("9-wardrobe-failed", ".cdWard"); await per("1st"); assert.equal(await msg.isHidden(), true); await per("2nd");
    await page.unroute("**/__hub"); await wsw.click(); await is(true); assert.equal(await msg.isHidden(), true); assert.equal(await st.textContent(), "Open for 2nd period"); assert.deepEqual(rec().wardOff, {});
    if (SHOTS) { await shot("9-wardrobe-page"); await page.setViewportSize({ width: 390, height: 844 }); await shot("9-wardrobe-phone", ".cdWard"); assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), "no sideways scroll on a phone"); await page.setViewportSize({ width: 1280, height: 900 }); }
}
ok("the Wardrobe switch: open by default, closes and opens for this period only, by keyboard too, stays after a reload, and a save that fails puts it back and says so");
/* ---------- Assign a dive (Dec 22): one standard for this period's Depth Finder ---------- */
await page.waitForFunction(() => document.querySelectorAll(".cdDiveRow option").length > 5); const dvRow = page.locator(".cdDiveRow"), pick = dvRow.locator("select"), dvSt = dvRow.locator(".cdArcSt");
assert.equal(await dvSt.textContent(), "None right now."); assert.equal(await page.locator(".cdDiveGo").isDisabled(), true);
const offered = await pick.locator("option").evaluateAll((l) => l.map((o) => [o.value, o.textContent])); assert.ok(offered.slice(1).every(([v, t]) => v && t.startsWith(v + "  ") && t.length > v.length + 4), "every standard has its name"); const [first, second] = [offered[3][0], offered[5][0]];
await pick.selectOption(first); assert.equal(await page.locator(".cdDiveGo").isDisabled(), false); await page.locator(".cdDiveGo").click();
await page.waitForFunction(() => /0 of 2 have done it/.test(document.querySelector(".cdDiveRow .cdArcSt").textContent)); assert.ok((await dvSt.textContent()).startsWith(first + " ")); assert.deepEqual(store.docs.get("hubTeach/" + UID).dive["2nd"].s, first);
const giaS = (await hub({ op: "enter", k: (await hub({ op: "tLinks", pers: [["2nd", "7th"]] }, teacher)).links["2nd"], nm: "Gia P.", code: "2580", again: "2580" })).s; assert.equal((await hub({ op: "board", s: giaS })).dive.s, first, "Gia's page is told");
await hub({ op: "arcade", s: giaS, id: "divebatch1", runs: [{ g: "depth", st: 3, std: first, ft: 21000, q: Array.from({ length: 7 }, () => ["Depth " + first, 2, 1]) }] });
await page.reload(); await page.waitForFunction(() => /1 of 2 have done it/.test((document.querySelector(".cdDiveRow .cdArcSt") || {}).textContent)); assert.match(await dvRow.textContent(), /Not yet: Hal R\./); await shot("10-assign-a-dive", ".cdArc:not(.cdPath)");
await page.waitForFunction(() => document.querySelectorAll(".cdDiveRow option").length > 5); await pick.selectOption(second); await page.locator(".cdDiveGo").click(); await page.waitForFunction((s) => document.querySelector(".cdDiveRow .cdArcSt").textContent.startsWith(s + " ") && /0 of 2/.test(document.querySelector(".cdDiveRow .cdArcSt").textContent), second);
if (SHOTS) { await page.setViewportSize({ width: 390, height: 844 }); await shot("10-assign-a-dive-phone", ".cdArc:not(.cdPath)"); assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), "no sideways scroll on a phone"); await page.setViewportSize({ width: 1280, height: 900 }); }
await dvRow.locator(".btn", { hasText: "Take it back" }).click(); await page.waitForFunction(() => document.querySelector(".cdDiveRow .cdArcSt").textContent === "None right now."); assert.equal((await hub({ op: "board", s: giaS })).dive, undefined);
ok("Assign a dive: pick a standard for the period, their page is told, it says who has done it and who hasn't, change it or take it back");
// Dec 17: School hours, off by default, one window for every period with the teacher's time zone
const hsw = page.locator(".cdHrs > .cdSw");
await page.waitForFunction(() => !document.querySelector(".cdHrs > .cdSw").disabled);
assert.equal(await hsw.getAttribute("aria-checked"), "false");
assert.match(await page.locator(".cdHrs > .cdArcT .cdArcSt").first().textContent(), /^Off/);
assert.equal(await page.locator(".cdHrsSave").isHidden(), true);
await page.locator(".cdHrsT input").nth(0).fill("07:45"); await page.locator(".cdHrsT input").nth(1).fill("07:00");
assert.match(await page.locator(".cdHrsMsg").textContent(), /before the closing time/);
assert.equal(await page.locator(".cdHrsSave").isDisabled(), true);
await page.locator(".cdHrsT input").nth(1).fill("15:15");
await hsw.click();
await page.waitForFunction(() => document.querySelector(".cdHrs > .cdSw").getAttribute("aria-checked") === "true" && !document.querySelector(".cdHrs > .cdSw").disabled);
assert.match(await page.locator(".cdHrs > .cdArcT .cdArcSt").first().textContent(), /On for every period, 7:45 AM to 3:15 PM/);
const hr = store.docs.get("hubTeach/" + UID).hrs;
assert.deepEqual([hr.on, hr.s, hr.e, typeof hr.tz], [true, "07:45", "15:15", "string"]);
assert.ok(store.docs.get("hubTeach/" + UID).links["2nd"]);
await shot("11-school-hours", ".cdHrs:not(.cdTp)");
await page.reload(); await page.waitForFunction(() => document.querySelector(".cdHrs > .cdSw") && document.querySelector(".cdHrs > .cdSw").getAttribute("aria-checked") === "true" && !document.querySelector(".cdHrs > .cdSw").disabled);
assert.equal(await page.locator(".cdHrsT input").nth(0).inputValue(), "07:45");
await page.locator(".cdHrs > .cdSw").click();
await page.waitForFunction(() => document.querySelector(".cdHrs > .cdSw").getAttribute("aria-checked") === "false");
assert.equal(store.docs.get("hubTeach/" + UID).hrs.on, false);
assert.equal(await page.locator(".cdBtns a[href='peek.html?h=1']").count(), 1);
ok("School hours: off by default; a closing time before the opening one can't be saved; on saves the times and the time zone for every period, stays after a reload, and turns off; Preview the hub opens the Student view frame");
assert.deepEqual(errs, []);
ok("no page errors");
await browser.close(); server.close();
console.log("1.." + n);

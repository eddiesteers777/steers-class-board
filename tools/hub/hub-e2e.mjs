// Student hub end to end: the real hub.html + js/hub.js in Chromium, talking to the real server code
// (functions-hub/hub.js) over a pretend network, with the pretend class from fixture.mjs.
// node tools/hub/hub-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { makeHub } from "../../functions-hub/hub.js";
import { fakeStore, UID, seed, T } from "./fixture.mjs";
import * as K from "../../functions-hub/core.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const SHOTS = process.argv[2] || "";
let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };

// the pretend class, moved to today: due dates and turn-in times keep their distance from "now"
const NOW = Date.now(), shift = (v) => JSON.parse(JSON.stringify(v), (k, x) => (typeof x === "number" && Math.abs(x - T) < 90 * 864e5 ? NOW + (x - T) : x));
const docs = shift(seed);
const day = (d, h = 15) => { const t = new Date(NOW); t.setDate(t.getDate() + d); t.setHours(h, 0, 0, 0); return t.getTime(); };
docs["teacher/" + UID + "/asg/index"].list.push(
    { id: "g", code: "666666", status: "open", type: "quiz", cls: "8th", periods: ["1st"], title: "Quiz: Functions" },
    { id: "h", code: "777777", status: "open", type: "practice", cls: "8th", periods: ["1st"], title: "Linear equations review" });
docs["asg/666666"] = { owner: UID, kind: "asg", title: "Quiz: Functions", type: "quiz", status: "open", due: day(0, 23) + 59 * 60e3, names: { "1st": ["Ava R.", "Ben L.", "Cara D."] }, opts: {}, skills: [{}, {}, {}, {}, {}] };
docs["asg/777777"] = { owner: UID, kind: "asg", title: "Linear equations review", type: "practice", status: "open", due: day(-2), names: { "1st": ["Ava R.", "Ben L.", "Cara D."] }, opts: { need: 4 }, skills: [{ need: 4 }, { need: 4 }] };
docs["asg/111111"].due = docs["asg/111111"].due0 = day(1);
docs["asg/222222"].due = day(3, 8);
const store = fakeStore(docs), hub = makeHub(store, { approved: async () => true });
const calls = []; let bend = null;   // bend(op, result): what the page is told instead

// a tiny static server for the site
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json" };
const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname), f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1180, height: 860 }, deviceScaleFactor: SHOTS ? 2 : 1 });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await ctx.route("https://us-central1-steers-class-board.cloudfunctions.net/hub", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" } });
    const body = JSON.parse(req.postData() || "{}"); calls.push(body.data.op);
    let out;
    try { out = { result: await hub(body.data, null) }; if (bend) out.result = bend(body.data.op, out.result); } catch (e) { out = { error: { status: String(e.code || "internal").toUpperCase().replace(/-/g, "_"), message: e.message } }; }
    await route.fulfill({ status: out.error ? 400 : 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(out) });
});
const page = await ctx.newPage();
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const shot = async (name, el) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await (el ? page.locator(el) : page).screenshot({ path: path.join(SHOTS, name + ".png"), fullPage: !el && /stats|look/.test(name) }); };
const keys = async (s) => { for (const d of s) await page.locator(".hb-key", { hasText: new RegExp("^" + d + "$") }).click(); };

// the teacher's link for 1st period
const link = (await hub({ op: "tLinks", pers: [["1st", "8th"]] }, { uid: UID, token: { email: "t@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } })).links["1st"];

await page.goto(BASE + "/hub.html");
await page.waitForSelector("text=This link isn't complete");
ok("a link without its period part says so");

await page.goto(BASE + "/hub.html#" + link);
await page.waitForSelector(".hb-names .pname");
assert.deepEqual(await page.locator(".hb-names .pname").allTextContents(), ["Ava R.", "Ben L.", "Cara D."]);
assert.match(await page.locator(".hb-kick").textContent(), /1st period · 8th Grade Math/);
await shot("1-names");
ok("the period link lists that period's names");

await page.locator(".pname", { hasText: "Ava R." }).click();
await page.waitForSelector("text=Make your code");
await shot("2-make-code", ".hb-codecard");
await keys("1234");
await page.waitForSelector("text=too easy to guess");
await keys("2580");
await page.waitForSelector("text=Type your code again");
await keys("2581");
await page.waitForSelector("text=didn't match");
await page.waitForSelector("text=Make your code");
await keys("2580"); await page.waitForSelector("text=Type your code again"); await keys("2580");
await page.waitForSelector(".hb-home");
assert.match(await page.locator(".hb-made").textContent(), /code is set/);
ok("first time: easy codes are refused, a mismatch starts over, the same code twice signs her in");

const titles = await page.locator(".hb-item h2").allTextContents();
assert.deepEqual(titles, ["Linear equations review", "Quiz: Functions", "Slope practice"]);
assert.match(await page.locator(".hb-count").textContent(), /3 to do · 1 past due/);
const cards = page.locator(".hb-item");
assert.match(await cards.nth(0).textContent(), /Was due/); assert.match(await cards.nth(0).textContent(), /Not started/);
assert.match(await cards.nth(1).textContent(), /Due today/); assert.match(await cards.nth(1).textContent(), /code from the board/);
assert.match(await cards.nth(2).textContent(), /Due tomorrow, 3 PM/); assert.match(await cards.nth(2).textContent(), /50% done/);
assert.equal(await page.locator(".hb-class").getAttribute("href"), "class.html?t=" + UID + "&c=8th");
await shot("3-my-work");
ok("To do: past due first, then today and tomorrow, with progress and the board-code note on the quiz");

await page.locator(".hb-tab", { hasText: "Done" }).click();
assert.deepEqual(await page.locator(".hb-item h2").allTextContents(), ["Unit 3 test"]);
assert.match(await page.locator(".hb-item").textContent(), /Score 50%/);
await shot("4-done");
ok("Done: the turned-in test with its released score");

// My stats: her own Vault Raid / Fact Blitz record and her character
assert.equal(await page.locator(".hb-hero .me-stage svg.bd").getAttribute("data-lk"), "s2h3c4e1m1t1u2b2v0f0w3a1k1g0x1");
assert.deepEqual(await page.locator(".hb-pill").allTextContents(), ["Level 1", "340 XP", "150 coins"]);
await page.locator(".hb-view", { hasText: "My stats" }).click();
await page.waitForSelector(".me-tiles");
const tiles = await page.locator(".me-tile b").allTextContents();
assert.deepEqual(tiles, ["1", "340", "150", "9"]);
assert.match(await page.locator(".me-next").textContent(), /Next lock/);
assert.match(await page.locator(".me-blitz").textContent(), /Multiplication · 4 runs/);
assert.equal(await page.locator(".me-chip").count(), 2);
assert.equal(await page.locator(".me-locklist li.open").count(), 1);
assert.equal(await page.locator(".me-badge.on").count(), 2);
assert.ok(!/Cara|999/.test(await page.locator(".me").textContent()));
await page.waitForTimeout(900);
await shot("3b-my-stats");
await page.locator(".me-chip", { hasText: "Division" }).click();
assert.match(await page.locator(".me-setname").textContent(), /Division · 1 run/);
await page.locator(".me-chip", { hasText: "Multiplication" }).click();
ok("My stats: level, XP, coins, games, next lock, Fact Blitz per set, locks, badges, her character; nobody else's");
await page.locator(".hb-view", { hasText: "My work" }).click();
await page.waitForSelector(".hb-tabs");

// Make it yours: the Board Builder's looks, backgrounds, effects and stickers on her own page, saved with her code
await page.locator(".hb-mine").click();
await page.locator(".hs-tab", { hasText: "Quick looks" }).click();   // it opens on Character since Dec 16
await page.waitForSelector(".hs-panel .hs-tile");
await page.waitForTimeout(300);
await shot("9a-studio-looks");
await page.locator(".hs-tile", { hasText: "Northern lights" }).first().click();
assert.equal(await page.evaluate(() => document.body.dataset.bg), "ph-sky-aurora");
assert.ok(await page.locator("#stageFx").count());
await page.locator(".hs-tab", { hasText: "Colors" }).click();
await page.locator(".hs-sw", { hasText: "Purple" }).click();
await page.locator(".hs-tab", { hasText: "Background" }).click();
await page.locator(".hs-chip", { hasText: "Night sky & space" }).click();
await page.locator(".hs-tile", { hasText: "Starry peaks" }).click();
assert.equal(await page.evaluate(() => document.body.dataset.bg), "ph-sky-peaks");
await shot("9b-studio-photos");
await page.locator(".hs-tab", { hasText: "Stickers" }).click();
await page.locator(".hs-chip", { hasText: "Cheer" }).click();
await page.locator(".hs-stkpick", { hasText: "🚀" }).click();
await page.locator(".hs-chip", { hasText: "Math" }).click();
await page.locator(".hs-stkpick", { hasText: /^π$/ }).click();
await page.locator(".hs-chip", { hasText: "Words" }).click();
await page.locator(".hs-stkpick", { hasText: "Level up" }).click();
assert.equal(await page.locator(".hs-layer .hs-stk").count(), 3);
// drag the words to a new spot
const st = page.locator(".hs-layer .hs-stk").nth(2), bx = await st.boundingBox();
await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down();
await page.mouse.move(bx.x + bx.width / 2 - 160, bx.y + bx.height / 2 + 30, { steps: 6 }); await page.mouse.up();
const bx2 = await page.locator(".hs-layer .hs-stk").nth(2).boundingBox();
assert.ok(bx2.x < bx.x - 100, "the sticker moved");
await page.locator(".hs-act[title=Bigger]").click();
await shot("9c-studio-stickers");
await page.locator(".hs-tab", { hasText: "Cards" }).click();
await page.locator(".hs-cardpick", { hasText: "Glass" }).click();
assert.ok(await page.evaluate(() => document.body.classList.contains("hb-card-glass")));
const nCalls = calls.length;
await page.locator(".hs-save").click();
await page.waitForSelector(".hs-wrap", { state: "detached" });
assert.equal(calls.slice(nCalls).filter((x) => x !== "game")[0], "style");   // game: the page asking if the Wardrobe is still open
await page.waitForTimeout(400);
await shot("9d-my-look");
await page.locator(".hb-view", { hasText: "My stats" }).click();
await page.waitForTimeout(500);
await shot("9e-my-look-stats");
await page.locator(".hb-view", { hasText: "My work" }).click();
ok("Make it yours: quick look, colors, a board photo, stickers dragged and sized, glass cards; Save keeps it");

// it follows her: a fresh Chromebook (no saved copy) gets it from the server
await page.evaluate((k) => localStorage.removeItem("anchorboard-hub-style:" + k), link);
await page.reload(); await page.waitForSelector(".hb-home");
assert.equal(await page.evaluate(() => document.body.dataset.bg), "ph-sky-peaks");
assert.equal(await page.locator(".hs-layer .hs-stk").count(), 3);
assert.ok(await page.evaluate(() => document.body.classList.contains("hb-card-glass")));
// Cancel puts it back
await page.locator(".hb-mine").click(); await page.waitForSelector(".hs-panel .hs-tab");
await page.locator(".hs-tab", { hasText: "Background" }).click();
await page.locator(".hs-tile", { hasText: "Graph paper" }).click();
assert.equal(await page.evaluate(() => document.body.dataset.bg), "grid");
await page.locator(".hs-ghost", { hasText: "Cancel" }).click();
await page.waitForSelector(".hs-wrap", { state: "detached" });
assert.equal(await page.evaluate(() => document.body.dataset.bg), "ph-sky-peaks");
ok("her look comes back from the server on a new Chromebook; Cancel undoes a try-on");

await page.locator(".hb-tab", { hasText: "To do" }).click();
await page.route(BASE + "/do.html*", (r) => r.fulfill({ contentType: "text/html", body: "<p>do page</p>" }));
await page.locator(".hb-item", { hasText: "Quiz: Functions" }).locator(".hb-open").click();
await page.waitForURL(/do\.html\?c=666666$/);
assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("anchorboard-do-me"))), { per: "1st", nm: "Ava R." });
ok("opening one goes to do.html with her code and her name ready for the one-tap start");

await page.goto(BASE + "/hub.html#" + link);
await page.waitForSelector(".hb-home");
assert.equal(await page.locator("#me b").textContent(), "Ava R.");
assert.ok(!calls.slice(-2).includes("names"));
ok("coming back: straight to her work, no code (this Chromebook stays signed in)");

await page.locator(".hb-notme").click();
await page.waitForSelector(".hb-names .pname");
assert.equal(await page.evaluate((k) => localStorage.getItem("anchorboard-hub:" + k), link), null);
assert.equal(await page.evaluate(() => document.body.dataset.bg || ""), "");
await page.locator(".pname", { hasText: "Ava R." }).click();
await page.waitForSelector("text=Type your 4-number code");
await shot("5-type-code", ".hb-codecard");
for (let i = 0; i < 4; i++) { await keys("1111"); await page.waitForSelector("text=isn't right"); }
assert.match(await page.locator(".hb-msg").textContent(), /1 try left/);
await keys("1111");
await page.waitForSelector(".hb-lockmsg");
assert.match(await page.locator(".hb-lockmsg").textContent(), /Try again in (1:00|0:[0-5]\d)\./);
assert.match(await page.locator(".hb-lockhelp").textContent(), /unlock it right away/);
const t1 = await page.locator(".hb-lockmsg").textContent(); await page.waitForTimeout(2100);
assert.notEqual(await page.locator(".hb-lockmsg").textContent(), t1);
await shot("6-locked", ".hb-codecard");
await store.tx("hubKids/" + K.kidDocId(UID, "1st", "Ava R."), (k) => ({ data: Object.assign({}, k, { fails: 0, failAt: 0, lock: 0 }) }));   // the teacher taps Unlock
await page.locator(".hb-lockagain").click();
await page.waitForSelector("text=Type your 4-number code");
ok("Not you? signs out; wrong codes count down, the 5th locks the name for a 1 minute countdown, and Check again lets her in once the teacher unlocks it");

await page.locator(".hb-back").click();
await page.locator(".pname", { hasText: "Ben L." }).click();
await page.waitForSelector("text=Make your code");
await page.keyboard.type("1357"); await page.waitForSelector("text=Type your code again"); await page.keyboard.type("1357");
await page.waitForSelector(".hb-home");
assert.ok((await page.locator(".hb-item h2").allTextContents()).includes("Work on next"));
assert.equal(await page.locator(".hb-pill").count(), 0);
assert.equal(await page.locator(".hb-hero .me-stage svg.bd").count(), 1);
await page.locator(".hb-view", { hasText: "My stats" }).click();
await page.waitForSelector("text=Your stats start in class");
await page.locator(".hb-view", { hasText: "My work" }).click();
ok("the keyboard works too; Ben sees the assignment made just for him");

await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(150);
await shot("7-phone");
await page.locator(".hb-view", { hasText: "My stats" }).click();
await page.waitForTimeout(300);
await shot("8-phone-stats-empty");
await page.locator(".hb-view", { hasText: "My work" }).click();
await page.locator(".hb-mine").click(); await page.locator(".hs-tab", { hasText: "Quick looks" }).click(); await page.waitForSelector(".hs-panel .hs-tile");
await page.locator(".hs-tile", { hasText: "Under the sea" }).click();
await page.waitForTimeout(400);
await shot("10-phone-studio");
await page.locator(".hs-ghost", { hasText: "Cancel" }).click();
await page.waitForSelector(".hs-wrap", { state: "detached" });

/* ---------- Dec 22: the teacher closes the Wardrobe for this period while pages are open (functions-hub tWard) ---------- */
await page.setViewportSize({ width: 1180, height: 860 });
const teach = { uid: UID, token: { email: "t@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } }, ward = (on, per = "1st") => hub({ op: "tWard", per, on }, teach);
// the same page with its 20-second waits made short; everything else is as it is. __same: gone after a reload
await page.addInitScript(() => { const st = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => st(f, ms === 20e3 ? 1200 : ms, ...a); });
await page.reload(); await page.waitForSelector(".hb-home"); await page.evaluate(() => { window.__same = 1; });
const locked = async (v, same = 1) => { await page.waitForFunction((x) => { const a = document.querySelector(".hb-mine"), b = document.querySelector(".hb-herobtns > :first-child"); return a && b && a !== b && [a, b].every((e) => e.classList.contains("locked") === x && (e.getAttribute("aria-disabled") === "true") === x); }, v); if (same) assert.equal(await page.evaluate(() => window.__same), 1, "no reload"); };
const tokenBtn = page.locator(".hb-herobtns > :first-child"), SHUT = "Your teacher closed the Wardrobe for now, so the Store and Make it yours are closed. Your assignments are always open.";
await locked(false);
await page.locator(".hb-view", { hasText: "Arcade" }).click(); await page.waitForSelector(".ar-lobby");
await tokenBtn.click(); await page.waitForSelector(".st-wrap, .hs-wrap"); await ward(false, "5th"); const nG = calls.filter((x) => x === "game").length;
for (let i = 0; i < 40 && calls.filter((x) => x === "game").length < nG + 2; i++) await page.waitForTimeout(200);
assert.ok(calls.filter((x) => x === "game").length >= nG + 2); assert.equal(await page.locator(".hs-wrap").count(), 1, "another period's switch does nothing here"); await shot("11a-store-open");
await ward(false); await page.waitForSelector(".hs-wrap", { state: "detached" }); await locked(true);
assert.equal(await page.locator(".hb-hours").textContent(), SHUT); assert.equal(await page.locator(".hb-hours").getAttribute("role"), "status"); assert.equal(await page.locator(".ar-lobby").count(), 1, "the Arcade stays"); await page.waitForTimeout(200); const onWhy = () => page.evaluate(() => document.activeElement.classList.contains("hb-hours")); assert.equal(await onWhy(), true, "the reason has the keyboard, so it is read out"); const badge = () => page.locator(".hb-charbtn").evaluate((b) => [b.getAttribute("aria-disabled"), b.querySelector(".hb-dress svg").innerHTML.includes("<rect")]); assert.deepEqual(await badge(), ["true", true], "a lock on their character too"); const join = page.locator(".ar-tg .ar-play").first(); assert.deepEqual([await join.textContent(), await join.isDisabled()], ["Join", false], "the class game's button isn't left on Joining"); await shot("11b-wardrobe-closed");
for (const b of [tokenBtn, page.locator(".hb-mine")]) await b.dispatchEvent("click"); await page.waitForTimeout(300); assert.equal(await page.locator(".hs-wrap").count(), 0, "neither opens"); await locked(true);
await ward(true); await locked(false); assert.equal(await page.locator(".hb-hours").count(), 0); assert.deepEqual(await badge(), [null, false]); await tokenBtn.click(); await page.waitForSelector(".hs-wrap"); await page.keyboard.press("Escape"); await page.waitForSelector(".hs-wrap", { state: "detached" });
ok("the teacher closes the Wardrobe while a student in the Arcade has the Store open: the next check closes it and locks the two buttons with the reason, the Arcade stays; opened again they unlock, with no reload");

await page.locator(".hb-view", { hasText: "My work" }).click(); await page.waitForSelector(".hb-tabs"); await page.waitForTimeout(3100);   // the page asks at most every 3 seconds
await page.locator(".hb-mine").click(); await page.waitForSelector(".hs-panel .hs-tab"); await page.locator(".hs-tab", { hasText: "Background" }).click(); const bgWas = await page.evaluate(() => document.body.dataset.bg || ""); await page.locator(".hs-tile", { hasText: "Graph paper" }).click(); assert.equal(await page.evaluate(() => document.body.dataset.bg), "grid");
await page.waitForTimeout(3100); await ward(false); await page.waitForSelector(".hs-wrap", { state: "detached" }); await locked(true); assert.equal(await page.evaluate(() => document.body.dataset.bg || ""), bgWas === "grid" ? "" : bgWas, "what wasn't saved goes back"); assert.ok(await page.locator(".hb-item").count(), "their work is there"); await page.waitForTimeout(100); assert.equal(await onWhy(), true);
await page.waitForTimeout(3100); await ward(true); await page.locator(".hb-mine").dispatchEvent("click"); await locked(false);   // a tap on the closed one asks again
await ward(false); await page.reload(); await page.waitForSelector(".hb-home"); await page.evaluate(() => { window.__same = 1; }); await locked(true); assert.equal(await page.locator(".hb-hours").textContent(), SHUT); await ward(true);
// tokens and new gear still arrive while it is closed, and neither card offers a button that would do nothing
const arrives = async () => {
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ xp: 0, lv: 0, locks: [], b: [], pieces: [] })), "anchorboard-hub-seen:" + link + ":" + (await page.locator("#me b").textContent()));   // what they had last time: nothing
    bend = (op, r) => (op === "work" ? Object.assign({}, r, { me: Object.assign({}, r.me, { xp: 3400 }), tk: Object.assign({}, r.tk, { got: [[2, "pb", "Slope Golf"]] }) }) : r); await page.reload(); await page.waitForSelector(".cel .pbtn"); const gear = await page.locator(".cel .pbtn").allTextContents(); await page.keyboard.press("Escape"); await page.waitForSelector(".st-toast.in");
    const tokens = await page.locator(".st-toast button").evaluateAll((l) => l.map((x) => x.textContent || x.getAttribute("aria-label"))); bend = null; return [gear, tokens];
};
await ward(false); assert.deepEqual(await arrives(), [["Keep going"], ["Close"]]); await locked(true, 0); await shot("11c-tokens-while-closed"); await ward(true); await page.waitForTimeout(100); assert.deepEqual(await arrives(), [["Keep going", "Try it on"], ["Store", "Close"]]); await locked(false, 0);
ok("outside the Arcade too: Make it yours closes by itself, what wasn't saved goes back, a tap opens it again once the teacher does, and a page that loads while it's closed shows it locked. Tokens and new gear that arrive meanwhile offer no button into it");
assert.deepEqual(errs, []);
ok("no page errors");

await browser.close(); server.close();
console.log("1.." + n);

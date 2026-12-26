// Dec 17: a turned-in test that has corrections made with it says "Start corrections" on the student's hub and opens
// the corrections (not the test, which would ask for the board code and, on another Chromebook, show it blank).
// The real hub.html + js/hub.js in Chromium, the real server code (functions-hub/hub.js) over a pretend network, the
// pretend class from fixture.mjs. node tools/hub/hub-fix-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { makeHub } from "../../functions-hub/hub.js";
import { townStore as fakeStore, UID, seed, T } from "./fixture.mjs"; import { door } from "./doors.mjs";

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
docs["asg/222222"].fx = "543210";   // its corrections, made with the test, open on her list, with her copy (question 1 to fix)
docs["teacher/" + UID + "/asg/index"].list.push({ id: "fx", code: "543210", status: "open", type: "fix", cls: "8th", periods: ["1st"], title: "Unit 3 test corrections" });
docs["asg/543210"] = { owner: UID, kind: "asg", title: "Unit 3 test corrections", type: "fix", status: "open", due: 0, names: { "1st": ["Ava R.", "Ben L.", "Cara D."] },
    opts: { fixNeed: 4 }, fix: { auto: 1, test: "b", rk: 1 }, skills: [{ w: 1, pool: [{ q: "3 + 4", a: "7" }] }, { w: 1, pool: [{ q: "5 + 6", a: "11" }] }] };
docs["asg/543210/k/1st|0"] = { q: [0], i: [0], g: 0.5, of: 2, l: [1], n: [1], at: NOW };
const store = fakeStore(docs), hub = makeHub(store, { approved: async () => true });
const calls = [];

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
    try { out = { result: await hub(body.data, null) }; } catch (e) { out = { error: { status: String(e.code || "internal").toUpperCase().replace(/-/g, "_"), message: e.message } }; }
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
await door(page, "My work"); await page.waitForSelector(".hb-home");   // in through the lobby (Dec 23)
assert.match(await page.locator(".hb-made").textContent(), /code is set/);
ok("first time: easy codes are refused, a mismatch starts over, the same code twice signs her in");

const titles = await page.locator(".hb-item h2").allTextContents();
assert.deepEqual(titles, ["Linear equations review", "Quiz: Functions", "Slope practice", "Unit 3 test corrections"]);
assert.match(await page.locator(".hb-count").textContent(), /4 to do · 1 past due/);
const cards = page.locator(".hb-item");
assert.match(await cards.nth(0).textContent(), /Was due/); assert.match(await cards.nth(0).textContent(), /Not started/);
assert.match(await cards.nth(1).textContent(), /Due today/); assert.match(await cards.nth(1).textContent(), /code from the board/);
assert.match(await cards.nth(2).textContent(), /Due tomorrow, 3 PM/); assert.match(await cards.nth(2).textContent(), /50% done/);
assert.match(await cards.nth(3).textContent(), /1 question to fix/);   // Dec 17: corrections made with the test, not started
assert.equal(await page.locator(".hb-class").getAttribute("href"), "class.html?t=" + UID + "&c=8th");
await shot("3-my-work");
ok("To do: past due first, then today and tomorrow, with progress, the board-code note on the quiz, and the test corrections (1 question to fix)");

await page.locator(".hb-tab", { hasText: "Done" }).click();
assert.deepEqual(await page.locator(".hb-item h2").allTextContents(), ["Unit 3 test"]);
assert.match(await page.locator(".hb-item").textContent(), /Score 50%/);
await shot("4-done");
ok("Done: the turned-in test with its released score");


// the Done card: Score 50% and Start corrections (amber), which opens the corrections code
{
    const card = page.locator(".hb-item").first(), go = card.locator(".hb-open");
    assert.equal((await go.textContent()).trim(), "Start corrections");
    assert.match(await go.getAttribute("class"), /\bgo\b/); assert.doesNotMatch(await go.getAttribute("class"), /ghost/);
    assert.doesNotMatch(await card.textContent(), /code from the board/);
    await shot("hub-fix-done-card", ".hb-item");
    await page.route(/\/do\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>do</title>" }));
    await go.click(); await page.waitForURL(/do\.html/);
    assert.match(page.url(), /do\.html\?c=543210$/);
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("anchorboard-do-me"))), { per: "1st", nm: "Ava R." }, "her name goes along (one-tap start)");
    ok("Done: the turned-in test says Start corrections and opens its corrections code, as her");
}
assert.deepEqual(errs, []);
ok("no page errors");
await browser.close(); server.close();
console.log("1.." + n);

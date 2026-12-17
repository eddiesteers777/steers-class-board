// Dec 11 (Eddie): building a test, the fresh-numbers Type box closed by itself and the standards list on the right jumped
// to the top. Both came from a background redraw (results, the roster, the list arriving). This plays one in ?demo:
// a dropdown that has focus keeps it, and the list and the page keep their scroll spots.
// Run: PLAYWRIGHT=<path to playwright> node tools/assign/redraw-e2e.mjs   (a local server on :5000)
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 1366, height: 800 } }), errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
await p.goto("http://127.0.0.1:5000/assign.html?demo");
await p.waitForSelector("#newBtn", { state: "attached", timeout: 30000 }); await p.waitForTimeout(800);
await p.evaluate(() => document.getElementById("newBtn").click());
await p.click(".asBTabs button:has-text('Overview')"); await p.selectOption(".asWho select", "7th"); await p.click(".asKind:has-text('Test')");
await p.click(".asBTabs button:has-text('Skills')").catch(() => {});
await p.waitForSelector(".asBRight .asStd:has-text('7.4')", { timeout: 20000 });
const bump = () => p.evaluate(async () => {   // the same thing new data does: a watched doc changes, the page redraws
    const st = await import(document.querySelector('script[src*="assignPage"]') ? "/js/localStore.js?v=57" : "/js/localStore.js?v=57");
    const r = (await new Promise((ok) => { const un = st.watch("rosters/all", (s) => { if (!s.pending) { ok(s.data); setTimeout(un, 0); } }); })) || {};
    await st.save("rosters/all", Object.assign({}, r, { at: Date.now() }));
});
// 1. the list on the right keeps its place
const L = ".asBRight .asStdList";
await p.$eval(L, (e) => { e.scrollTop = 600; });
const before = await p.$eval(L, (e) => e.scrollTop); assert.ok(before > 300, "the list scrolls (" + before + ")");
const marker = await p.$eval(L, (e) => { e.firstElementChild.dataset.old = "1"; return 1; });
await bump(); await p.waitForTimeout(400);
assert.equal(await p.$$eval(L + " [data-old]", (x) => x.length), 0, "the page really redrew");
const after = await p.$eval(L, (e) => e.scrollTop); console.log("list scroll", before, "→", after);
assert.ok(Math.abs(after - before) < 2, "the standards list kept its place");
// 2. the page keeps its place
await p.evaluate(() => window.scrollTo(0, 300)); const wy = await p.evaluate(() => scrollY);
await bump(); await p.waitForTimeout(400);
const wy2 = await p.evaluate(() => scrollY); console.log("page scroll", wy, "→", wy2); assert.ok(Math.abs(wy2 - wy) < 2, "the page kept its place");
// 3. a test question on fresh numbers: the Type box holds while it has focus
await p.click(".asBRight .asStd:has-text('7.4') button:has-text('Add')"); await p.waitForTimeout(300);
if ((await p.getAttribute(".asSk >> nth=0 >> .asQOpen", "aria-expanded")) !== "true") await p.click(".asSk >> nth=0 >> .asQOpen");
await p.selectOption(".asSk >> nth=0 >> .asMix:has-text('Problem') select", "fresh"); await p.waitForTimeout(300);
const T = ".asSk >> nth=0 >> .asMix:has-text('Type') select";
await p.waitForSelector(T); await p.focus(T);
await p.$eval(T, (e) => { e.dataset.old = "1"; });
await bump(); await p.waitForTimeout(400);
assert.equal(await p.$$eval(".asMix select[data-old]", (x) => x.length), 1, "no redraw while the Type box is open");
assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.dataset.old), "1", "the Type box still has focus");
await p.selectOption(T, { index: 1 }); await p.waitForTimeout(300);
const typeTxt = await p.$eval(".asSk >> nth=0", (e) => e.textContent); assert.match(typeTxt, /Fresh numbers: “/);
// leaving the box lets the held redraw through
await p.click(".asBHead", { position: { x: 5, y: 5 } }).catch(() => p.evaluate(() => document.activeElement.blur()));
await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(400);
assert.equal(await p.$$eval(".asMix select[data-old]", (x) => x.length), 0, "the held redraw ran after leaving the box");
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("redraw e2e passed");

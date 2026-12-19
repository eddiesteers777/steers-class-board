// Assignment list Student view stays clickable across background redraws.
// Run: PLAYWRIGHT=<path to playwright> node tools/assign/list-peek-e2e.mjs   (a local server on :5000)
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
await p.goto("http://127.0.0.1:5000/assign.html?demo");
await p.waitForSelector(".asCardF button[aria-label^='Student view']", { timeout: 30000 });
await p.waitForTimeout(1000);
await p.evaluate(() => { window.open = (url) => { window.__peekUrl = url; return { focus() {} }; }; });
const eye = ".asCardF button[aria-label^='Student view']";
const bump = () => p.evaluate(async () => {
    const st = await import("/js/localStore.js?v=57");
    const r = (await new Promise((ok) => { const un = st.watch("rosters/all", (s) => { ok(s.data); setTimeout(un, 0); }); })) || {};
    await st.save("rosters/all", r);
});
const pressEye = async (duringPress, expectRedraw) => {
    await p.$eval(eye, (e) => { e.dataset.old = "1"; });
    const box = await p.locator(eye).boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    if (duringPress) await bump();
    await p.waitForTimeout(250);
    assert.equal(await p.locator(eye + "[data-old]").count(), 1, "the button stays in place while pressed");
    await p.mouse.up();
    assert.equal(await p.evaluate(() => window.__peekUrl), "peek.html?a=424242", "the list eye opens the assignment Student view");
    await p.evaluate(() => { window.__peekUrl = ""; });
    await p.waitForTimeout(200);
    if (expectRedraw) assert.equal(await p.locator(eye + "[data-old]").count(), 0, "the deferred update is drawn after the click");
};
await pressEye(false);
await p.fill(".asSearch", "Slope");
await bump(); await p.waitForTimeout(200);
await pressEye(false, true);
await pressEye(true, true);
await p.locator(eye).focus();
await p.keyboard.press("Enter");
assert.equal(await p.evaluate(() => window.__peekUrl), "peek.html?a=424242", "the list eye also works from the keyboard");
await p.evaluate(() => { window.__peekUrl = ""; });
await p.locator(".asCard").click();
await p.locator(".asJoinBtns button[aria-label^='Student view']").click();
assert.equal(await p.evaluate(() => window.__peekUrl), "peek.html?a=424242", "the detail eye opens the same Student view");
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("list peek e2e passed");

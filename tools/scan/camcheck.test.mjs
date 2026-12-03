// Scan Phase 0 (Dec 3, 2026): scan.html?test with Chrome's fake camera. Checks the camera starts, the page-shaped guide
// sits inside the picture, a picture is taken, cut to the guide, shrunk under Student Work's 900,000-character cap, the
// copied results hold device facts only, a blocked camera shows the IT message, and nothing touches the network
// beyond the page's own files and fonts. Needs: python3 -m http.server 5000 --bind 127.0.0.1 in the repo root.
// node tools/scan/camcheck.test.mjs
import { createRequire } from "node:module"; import { execSync } from "node:child_process"; import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { chromium } = require(execSync("npm root -g").toString().trim() + "/playwright");
const URL0 = "http://127.0.0.1:5000/scan.html";
let n = 0; const ok = (m) => { n++; console.log("ok", m); };

const b = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const ctx = await b.newContext({ permissions: ["camera", "clipboard-read", "clipboard-write"], viewport: { width: 1366, height: 768 } });
const p = await ctx.newPage(); const errs = [], hosts = new Set();
p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
p.on("request", (r) => hosts.add(new URL(r.url()).host));

await p.goto(URL0); await p.waitForSelector("#code"); ok("without ?test the page asks for the code");

await p.goto(URL0 + "?test"); await p.click("#go");
await p.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0 && !document.querySelector("#snap").disabled);
const g = await p.evaluate(() => {
    const v = document.querySelector("#view").getBoundingClientRect(), r = document.querySelector("#guide").getBoundingClientRect();
    return { inside: r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom, shape: r.width / r.height };
});
assert.ok(g.inside); assert.ok(Math.abs(g.shape - 8.5 / 11) < 0.02, "guide shape " + g.shape); ok("guide is letter-shaped and inside the picture");
const live = await p.textContent("#facts"); assert.match(live, /Live picture\d+ × \d+/); ok("facts show the live resolution");

await p.click("#mir"); assert.equal(await p.$eval("#vid", (v) => v.classList.contains("mirror")), true); await p.click("#mir"); ok("mirror toggle");

await p.click("#snap"); await p.waitForSelector(".scshot");
const r = await p.evaluate(() => ({ src: document.querySelector(".scshot").src, verdict: document.querySelector(".scverdict").textContent, facts: document.querySelector("#facts").textContent }));
assert.ok(r.src.startsWith("data:image/jpeg")); assert.ok(r.src.length <= 900000, "chars " + r.src.length);
const dims = await p.evaluate((u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.src = u; }), r.src);
assert.ok(Math.abs(dims[0] / dims[1] - 8.5 / 11) < 0.03, "saved page shape " + dims); assert.match(r.verdict, /^\d+ pixels across the page/);
assert.match(r.facts, /Fits one saved pageyes/); ok("picture is cut to the guide (" + dims.join("×") + "), JPEG, under the cap");

await p.click("#copy"); await p.waitForSelector("text=Copied.");
const clip = await p.evaluate(() => navigator.clipboard.readText());
assert.match(clip, /Page width in pixels: \d+/); assert.ok(!clip.includes("data:image")); ok("Copy results holds device facts, no picture");

await p.click("#again"); await p.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0); ok("Take another returns to the live camera");
// Fix corners: a photo (through the Camera app button) of a tilted white page on a dark desk. Drag the four dots onto
// the page's corners; the straightened page must be all page (white), the right shape, and no longer warned dark.
const C = [[260, 140], [700, 190], [650, 760], [190, 690]];   // the page's corners in the photo (1000 x 900); its longer sides are 466 and 572, the size it is straightened to
await p.evaluate((C) => new Promise((done) => {
    const c = document.createElement("canvas"); c.width = 1000; c.height = 900; const x = c.getContext("2d");
    x.fillStyle = "#080808"; x.fillRect(0, 0, 1000, 900); x.fillStyle = "#f4f4f4"; x.beginPath(); C.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill();
    c.toBlob((b) => { const dt = new DataTransfer(); dt.items.add(new File([b], "desk.png", { type: "image/png" })); const fin = document.querySelector("#fin"); fin.files = dt.files; fin.dispatchEvent(new Event("change")); done(); }, "image/png");
}), C);
await p.waitForSelector("#qwarn");
assert.match(await p.textContent("#qwarn"), /looks dark/); ok("a dark photo gets the light warning (and can still be kept)");
await p.click("#fix"); await p.waitForSelector(".scedh"); await p.waitForTimeout(400);   // the card slides in for 0.28 s
for (let i = 0; i < 4; i++) {
    const geo = await p.evaluate(() => { const r = document.querySelector("#eds").getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / 1000 }; });
    const h = (await p.$$(".scedh"))[i], b = await h.boundingBox();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
    await p.mouse.move(geo.x + C[i][0] * geo.k, geo.y + C[i][1] * geo.k, { steps: 5 }); await p.mouse.up();
}
await p.click("#done"); await p.waitForSelector(".scshot");
const fixed = await p.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => {
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, i.width, i.height).data; let dark = 0; for (let k = 0; k < d.length; k += 4) if (d[k] < 128) dark++;
    done({ w: i.width, h: i.height, dark: dark / (d.length / 4) }); }; i.src = document.querySelector(".scshot").src; }));
assert.ok(fixed.dark < 0.02, "dark share " + fixed.dark); assert.ok(Math.abs(fixed.w / fixed.h - 466 / 572) < 0.03, "shape " + fixed.w + "x" + fixed.h);
assert.ok(!/looks dark/.test((await p.textContent("main")))); assert.match(await p.textContent("#facts"), /corners moved by hand/);
ok("Fix corners straightens the tilted page: " + fixed.w + "×" + fixed.h + ", " + (fixed.dark * 100).toFixed(1) + "% desk left");
await p.click("#fix"); await p.waitForSelector(".scedh"); await p.waitForTimeout(400);   // the card slides in for 0.28 s
const hs = await p.$$(".scedh"), b0 = await hs[0].boundingBox(), b2 = await hs[2].boundingBox();
await p.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await p.mouse.down(); await p.mouse.move(b2.x + b2.width / 2 + 30, b2.y + b2.height / 2 + 30, { steps: 4 }); await p.mouse.up();
await p.click("#done"); await p.waitForSelector("text=The dots crossed over"); ok("crossed corners are refused with a plain message");
await p.click("#cancel"); await p.waitForSelector(".scshot");

assert.deepEqual(errs, []);
const allowed = new Set(["127.0.0.1:5000", "fonts.googleapis.com", "fonts.gstatic.com"]);
assert.deepEqual([...hosts].filter((h) => !allowed.has(h)), []); ok("no network beyond the page's files and fonts (nothing uploaded)");
await ctx.close();

// blocked camera: Chrome refuses with NotAllowedError, as a managed Chromebook's policy (or a Block tap) does
const c2 = await b.newContext(); const p2 = await c2.newPage();
await p2.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")); });
await p2.goto(URL0 + "?test"); await p2.click("#go"); await p2.waitForSelector("text=The camera is blocked.");
assert.match(await p2.textContent("main"), /anchorboard\.web\.app/); ok("blocked camera shows the IT message");
// A 1280 x 720 camera, like the student Chromebooks (Dec 3 camera check): each side is taken in two halves, top then
// bottom, joined into one page about 1,000 px across (a whole page on this camera was 546 px, "barely readable").
const c3 = await b.newContext({ permissions: ["camera", "clipboard-read", "clipboard-write"], viewport: { width: 1366, height: 768 } }), p3 = await c3.newPage();
p3.on("pageerror", (e) => errs.push(e.message));
await p3.addInitScript(() => { const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = () => gum({ video: { width: { exact: 1280 }, height: { exact: 720 } }, audio: false }); });
await p3.goto(URL0 + "?test"); await p3.click("#go");
const ready = () => p3.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0 && !document.querySelector("#snap").disabled);
await ready(); assert.match(await p3.textContent(".scstep"), /Step 1 of 2: the top half/);
const shape = () => p3.evaluate(() => { const r = document.querySelector("#guide").getBoundingClientRect(); return r.width / r.height; });
assert.ok(Math.abs((await shape()) - 8.5 / 5.75) < 0.02); ok("a 720p camera asks for the top half, with a half-page frame");
await p3.click("#snap"); await p3.waitForSelector("text=Step 2 of 2"); await ready();
assert.ok(Math.abs((await shape()) - 8.5 / 5.75) < 0.02); ok("then the bottom half");
await p3.click("#snap"); await p3.waitForSelector(".scshot");
const half = await p3.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => done([i.width, i.height, document.querySelector(".scverdict").textContent]); i.src = document.querySelector(".scshot").src; }));
assert.ok(half[0] >= 950 && Math.abs(half[1] / half[0] - 11.5 / 8.5) < 0.04, "joined page " + half);
assert.match(half[2], /Plenty of detail/); ok("the two halves join into one page " + half[0] + "×" + half[1] + " (a whole page on this camera: 546 across)");
assert.ok(await p3.$("[data-fix='0']") && await p3.$("[data-fix='1']")); await p3.click("[data-fix='1']"); await p3.waitForSelector(".scedh");
assert.match(await p3.textContent("h1"), /bottom half/); await p3.click("#done"); await p3.waitForSelector(".scshot"); ok("Fix top / Fix bottom corners work on one half and join again");
await p3.click("#copy"); await p3.waitForSelector("text=Copied."); assert.match(await p3.evaluate(() => navigator.clipboard.readText()), /two halves/); ok("Copy results says two halves");
assert.deepEqual(errs, []);
await c3.close();
await b.close(); console.log("camcheck: " + n + " checks passed");

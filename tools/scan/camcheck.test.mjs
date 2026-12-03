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

await p.goto(URL0); await p.waitForSelector("text=Scanning is not open yet"); ok("without ?test the page says scanning is not open");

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
assert.deepEqual(errs, []);
const allowed = new Set(["127.0.0.1:5000", "fonts.googleapis.com", "fonts.gstatic.com"]);
assert.deepEqual([...hosts].filter((h) => !allowed.has(h)), []); ok("no network beyond the page's files and fonts (nothing uploaded)");
await ctx.close();

// blocked camera: Chrome refuses with NotAllowedError, as a managed Chromebook's policy (or a Block tap) does
const c2 = await b.newContext(); const p2 = await c2.newPage();
await p2.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")); });
await p2.goto(URL0 + "?test"); await p2.click("#go"); await p2.waitForSelector("text=The camera is blocked.");
assert.match(await p2.textContent("main"), /anchorboard\.web\.app/); ok("blocked camera shows the IT message");
await b.close(); console.log("camcheck: " + n + " checks passed");

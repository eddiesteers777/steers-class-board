// Scan Phase 3b (Dec 3, 2026): the picture takes itself. Chrome's fake camera plays a still video of a tilted page on a
// dark desk (tools/scan/make_page_video.py); the camera check must outline the paper live, take the picture with no tap,
// and save just the page, straightened. Needs: python3 -m http.server 5000 --bind 127.0.0.1 in the repo root.
// node tools/scan/autocap.test.mjs [scratch dir]
import { createRequire } from "node:module"; import { execSync } from "node:child_process"; import assert from "node:assert/strict";
import os from "node:os"; import path from "node:path"; import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require(execSync("npm root -g").toString().trim() + "/playwright");
const dir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "autocap-")), video = path.join(dir, "page.y4m");
if (!fs.existsSync(video)) execSync(`python3 tools/scan/make_page_video.py "${video}"`);
let n = 0; const ok = (m) => { n++; console.log("ok", m); };

const b = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + video] });
const ctx = await b.newContext({ permissions: ["camera", "clipboard-read", "clipboard-write"], viewport: { width: 1366, height: 768 }, acceptDownloads: true });
const p = await ctx.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto("http://127.0.0.1:5000/scan.html?test"); await p.click("#go");
await p.waitForFunction(() => document.querySelector("#view")?.classList.contains("found"), null, { timeout: 15000 });
const pts = await p.$eval(".sclive polygon", (e) => e.getAttribute("points"));
assert.equal(pts.trim().split(" ").length, 4); ok("the paper is outlined on the live preview");
await p.waitForSelector(".scshot", { timeout: 15000 }); ok("the picture took itself (no tap)");
const facts = await p.textContent("#facts");
assert.match(facts, /Takenby itself/); assert.match(facts, /Paper foundyes/);
const shot = await p.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => {
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, i.width, i.height).data; let dark = 0, edge = 0, en = 0;
    for (let y = 0; y < i.height; y++) for (let xx = 0; xx < i.width; xx++) {
        const v = d[(y * i.width + xx) * 4]; if (v < 60) dark++;
        if (xx < 6 || xx >= i.width - 6 || y < 6 || y >= i.height - 6) { en++; if (v < 128) edge++; }
    }
    done({ w: i.width, h: i.height, dark: dark / (i.width * i.height), edge: edge / en }); }; i.src = document.querySelector(".scshot").src; }));
// the page in the video: sides about 381 and 566 long; the pencil lines are the only dark pixels (about 7%)
assert.ok(Math.abs(shot.w / shot.h - 381 / 566) < 0.04, "shape " + shot.w + "x" + shot.h);
assert.ok(shot.edge < 0.03, "desk along the edges " + shot.edge); assert.ok(shot.dark < 0.12, "dark share " + shot.dark);
ok("saved just the page: " + shot.w + "×" + shot.h + ", " + (shot.edge * 100).toFixed(1) + "% desk along the edges");
// Dec 3: "it is not letting me download it on my phone". Save this picture: a download here (no share sheet on this
// browser); the share sheet where the browser has one (stubbed as an iPhone would answer).
const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#save")]);
const dlPath = await dl.path(), dlHead = fs.readFileSync(dlPath).subarray(0, 3);
assert.match(dl.suggestedFilename(), /^camera-check-scan-\d{12}\.jpg$/); assert.ok(fs.statSync(dlPath).size > 20000 && dlHead[0] === 0xff && dlHead[1] === 0xd8, "a real JPEG");
await p.waitForSelector("text=in Downloads"); ok("Save this picture downloads the clean scan as a JPEG (" + Math.round(fs.statSync(dlPath).size / 1024) + " KB)");
await p.evaluate(() => { navigator.canShare = (d) => !!(d && d.files && d.files.length); navigator.share = async (d) => { window.__shared = d.files[0].name + "|" + d.files[0].type + "|" + d.files[0].size; }; });
await p.click("#save"); await p.waitForSelector("text=pick Save Image");
const shared = (await p.evaluate(() => window.__shared)).split("|");
assert.match(shared[0], /^camera-check-scan-/); assert.equal(shared[1], "image/jpeg"); assert.ok(+shared[2] > 20000);
await p.evaluate(() => { navigator.share = async () => { throw new DOMException("cancelled", "AbortError"); }; });
await p.click("#save"); await p.waitForSelector("text=Not saved.");
ok("on a phone it opens the share sheet with the picture (Save Image puts it in Photos); cancelling says Not saved");
await p.click("#copy"); await p.waitForSelector("text=Copied.");
assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Taken: by itself/); ok("Copy results says it took itself");
// Take another: the camera comes back and, with the paper still there, takes itself again after the short wait
await p.click("#again"); await p.waitForSelector(".scshot", { timeout: 15000 }); ok("Take another: takes itself again");
// Sharper halves never take themselves (each half has its own frame)
await p.click("#again"); await p.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0);
assert.deepEqual(errs, []); ok("no page errors");
await b.close();

// Dec 3, Eddie on the front camera: "the scan picked me up (my face)". The same page with a skin-coloured face beside it,
// touching it: the outline and the saved page must be the page only, with no face in it.
const faceVideo = path.join(dir, "page-face.y4m");
if (!fs.existsSync(faceVideo)) execSync(`python3 tools/scan/make_page_video.py "${faceVideo}" face`);
const b2 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + faceVideo] });
const p2 = await (await b2.newContext({ permissions: ["camera"], viewport: { width: 1366, height: 768 } })).newPage();
p2.on("pageerror", (e) => errs.push(e.message));
await p2.goto("http://127.0.0.1:5000/scan.html?test"); await p2.click("#go");
await p2.waitForSelector(".scshot", { timeout: 15000 });
const f2 = await p2.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => {
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, i.width, i.height).data; let edge = 0, en = 0;
    for (let y = 0; y < i.height; y++) for (let xx = 0; xx < i.width; xx++) if (xx < 6 || xx >= i.width - 6 || y < 6 || y >= i.height - 6) { en++; if (d[(y * i.width + xx) * 4] < 200) edge++; }
    done({ w: i.width, h: i.height, edge: edge / en }); }; i.src = document.querySelector(".scshot").src; }));
assert.match(await p2.textContent("#facts"), /Paper foundyes/);
assert.ok(Math.abs(f2.w / f2.h - 381 / 566) < 0.04, "shape " + f2.w + "x" + f2.h); assert.ok(f2.edge < 0.03, "not paper along the edges " + f2.edge);
ok("a face touching the page: saved the page only, " + f2.w + "×" + f2.h + ", no face in it");
assert.deepEqual(errs, []);
await b2.close();

// Dec 3: held too close, the page ran off the top and part of it was cut away (saved 620 x 659). Now it says to move
// back and does not take the picture by itself.
const offVideo = path.join(dir, "page-off.y4m");
if (!fs.existsSync(offVideo)) execSync(`python3 tools/scan/make_page_video.py "${offVideo}" off`);
const b3 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + offVideo] });
const p3 = await (await b3.newContext({ permissions: ["camera"], viewport: { width: 1366, height: 768 } })).newPage();
p3.on("pageerror", (e) => errs.push(e.message));
await p3.goto("http://127.0.0.1:5000/scan.html?test"); await p3.click("#go");
await p3.waitForFunction(() => /Move back a little/.test(document.querySelector(".schold")?.textContent || ""), null, { timeout: 15000 });
await p3.waitForTimeout(4000); assert.equal(await p3.$(".scshot"), null);
ok("a page running off the top: says move back, and does not take the picture");
assert.deepEqual(errs, []);
await b3.close();

// Dec 3 (1 + 2): the page held sideways, top on the left of the screen, every frame grainy and moved a pixel or two.
// It must take itself, combine the frames, and stand the page up with its top (the dark bar) at the top.
const sideVideo = path.join(dir, "page-side.y4m");
if (!fs.existsSync(sideVideo)) execSync(`python3 tools/scan/make_page_video.py "${sideVideo}" side`);
const b4 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + sideVideo] });
const p4 = await (await b4.newContext({ permissions: ["camera"], viewport: { width: 1366, height: 768 } })).newPage();
p4.on("pageerror", (e) => errs.push(e.message));
await p4.goto("http://127.0.0.1:5000/scan.html?test"); await p4.click("#go");
await p4.waitForSelector(".scshot", { timeout: 20000 });
const f4 = await p4.textContent("#facts");
const s4 = await p4.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => {
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, i.width, i.height).data, band = (y0, y1) => { let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let xx = Math.round(i.width * 0.3); xx < i.width * 0.7; xx++) { s += d[(y * i.width + xx) * 4]; n++; } return s / n; };
    done({ w: i.width, h: i.height, top: band(5, Math.round(i.height * 0.1)), bottom: band(Math.round(i.height * 0.9), i.height - 5) }); }; i.src = document.querySelector(".scshot").src; }));
assert.match(f4, /Paper foundyes/); assert.match(f4, /Turned uprighta quarter turn/); assert.match(f4, /Frames combined[45] of 5/);
assert.ok(s4.h > s4.w && s4.w >= 500, "upright " + s4.w + "x" + s4.h); assert.ok(s4.top < 120 && s4.bottom > 200, "the bar is at the top: " + JSON.stringify(s4));
ok("sideways page: taken by itself, " + f4.match(/Frames combined(\d of 5)/)[1] + " frames combined, stood up " + s4.w + "×" + s4.h + " with its top at the top");
assert.deepEqual(errs, []);
await b4.close();
// Dec 3 (b-d): a wide sheet held as it is read (two worksheets side by side), lines running across: not turned.
const wideVideo = path.join(dir, "page-wide.y4m");
if (!fs.existsSync(wideVideo)) execSync(`python3 tools/scan/make_page_video.py "${wideVideo}" wide`);
const b5 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + wideVideo] });
const p5 = await (await b5.newContext({ permissions: ["camera"], viewport: { width: 1366, height: 768 } })).newPage();
p5.on("pageerror", (e) => errs.push(e.message));
await p5.goto("http://127.0.0.1:5000/scan.html?test"); await p5.click("#go");
await p5.waitForSelector(".scshot", { timeout: 20000 });
const f5 = await p5.textContent("#facts");
const s5 = await p5.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => done({ w: i.width, h: i.height }); i.src = document.querySelector(".scshot").src; }));
assert.match(f5, /Paper foundyes/); assert.match(f5, /Lines of writingrun across/); assert.doesNotMatch(f5, /Turned upright/);
assert.ok(s5.w > s5.h, "kept wide " + s5.w + "x" + s5.h);
ok("wide sheet with lines running across: kept as it is, " + s5.w + "×" + s5.h + ", not turned");
assert.match(f4, /Lines of writingrun down/);
assert.deepEqual(errs, []);
await b5.close();
console.log("autocap: " + n + " checks passed");

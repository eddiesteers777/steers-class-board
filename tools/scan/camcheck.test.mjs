// Scan Phase 0 (Dec 3, 2026): scan.html?test with Chrome's fake camera. Checks the camera starts, the page-shaped guide
// sits inside the picture, a picture is taken, cut to the guide, shrunk under Student Work's 900,000-character cap, the
// copied results hold device facts only, a blocked camera shows the IT message, and nothing touches the network
// beyond the page's own files and fonts. Needs: python3 -m http.server 5000 --bind 127.0.0.1 in the repo root.
// node tools/scan/camcheck.test.mjs
import { createRequire } from "node:module"; import { execSync } from "node:child_process"; import assert from "node:assert/strict";
import os from "node:os"; import path from "node:path"; import fs from "node:fs";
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
// Photos through the Camera app button. send(): a canvas drawn in the page, handed to the file input.
const send = (draw) => p.evaluate((src) => new Promise((done) => {
    const c = document.createElement("canvas"); c.width = 1000; c.height = 900; new Function("x", src)(c.getContext("2d"));
    c.toBlob((b) => { const dt = new DataTransfer(); dt.items.add(new File([b], "desk.png", { type: "image/png" })); const fin = document.querySelector("#fin"); fin.files = dt.files; fin.dispatchEvent(new Event("change")); done(); }, "image/png");
}), draw);
const shotStats = () => p.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => {
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, i.width, i.height).data; let dark = 0; for (let k = 0; k < d.length; k += 4) if (d[k] < 128) dark++;
    done({ w: i.width, h: i.height, dark: dark / (d.length / 4), src: i.src.slice(0, 40) }); }; i.src = document.querySelector(".scshot").src; }));
// a dark photo with no page in it: nothing to find, so the whole picture is kept and the light warning shows
await send(`x.fillStyle = "#151515"; x.fillRect(0, 0, 1000, 900);`);
await p.waitForSelector("#qwarn");
assert.match(await p.textContent("#qwarn"), /looks dark/); assert.match(await p.textContent("#facts"), /Paper foundno \(no contrast/);
ok("a dark photo with no page: not found, whole picture kept, light warning (and can still be kept)");
// Phase 3a: a tilted white page on a dark desk comes out as just the page, straightened, with no Fix corners needed
await p.click("#again"); await p.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0 && document.querySelector("#fin"));
const C = [[260, 140], [700, 190], [650, 760], [190, 690]];   // the page's corners in the photo (1000 x 900); its longer sides are 466 and 572, the size it is straightened to
await send(`x.fillStyle = "#080808"; x.fillRect(0, 0, 1000, 900); x.fillStyle = "#f4f4f4"; x.beginPath(); ${JSON.stringify(C)}.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill();`);
await p.waitForFunction(() => /Paper found/.test(document.querySelector("#facts")?.textContent || "") && !/no contrast/.test(document.querySelector("#facts").textContent));
const auto = await shotStats();
assert.match(await p.textContent("#facts"), /Paper foundyes/); assert.ok(!/looks dark/.test(await p.textContent("main")));
// its sides measure 466 and 572 (0.81): close to letter, so it is straightened to exactly 8.5 x 11 (Dec 3: a tipped page came out squashed)
assert.ok(auto.dark < 0.02, "dark share " + auto.dark); assert.ok(Math.abs(auto.w / auto.h - 8.5 / 11) < 0.01, "shape " + auto.w + "x" + auto.h);
assert.match(await p.textContent("#facts"), /Shapeset to letter paper \(it measured 0\.8/);
await p.click("#copy"); await p.waitForSelector("text=Copied."); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Paper found: yes/);
ok("Phase 3a: the tilted page is found and straightened by itself: " + auto.w + "×" + auto.h + ", " + (auto.dark * 100).toFixed(1) + "% desk left");
// Fix corners still works from the found corners: drag the four dots onto the page's corners again
await p.click("#fix"); await p.waitForSelector(".scedh"); await p.waitForTimeout(400);   // the card slides in for 0.28 s
for (let i = 0; i < 4; i++) {
    const geo = await p.evaluate(() => { const r = document.querySelector("#eds").getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / 1000 }; });
    const h = (await p.$$(".scedh"))[i], b = await h.boundingBox();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
    await p.mouse.move(geo.x + C[i][0] * geo.k, geo.y + C[i][1] * geo.k, { steps: 5 }); await p.mouse.up();
}
await p.click("#done"); await p.waitForSelector(".scshot");
const fixed = await shotStats();
assert.ok(fixed.dark < 0.02, "dark share " + fixed.dark); assert.ok(Math.abs(fixed.w / fixed.h - 8.5 / 11) < 0.01, "shape " + fixed.w + "x" + fixed.h);
assert.ok(!/looks dark/.test((await p.textContent("main")))); assert.match(await p.textContent("#facts"), /corners moved by hand/);
ok("Fix corners straightens the tilted page: " + fixed.w + "×" + fixed.h + ", " + (fixed.dark * 100).toFixed(1) + "% desk left");
await p.click("#fix"); await p.waitForSelector(".scedh"); await p.waitForTimeout(400);   // the card slides in for 0.28 s
const hs = await p.$$(".scedh"), b0 = await hs[0].boundingBox(), b2 = await hs[2].boundingBox();
await p.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await p.mouse.down(); await p.mouse.move(b2.x + b2.width / 2 + 30, b2.y + b2.height / 2 + 30, { steps: 4 }); await p.mouse.up();
await p.click("#done"); await p.waitForSelector("text=The dots crossed over"); ok("crossed corners are refused with a plain message");
await p.click("#cancel"); await p.waitForSelector(".scshot");
// Eddie's Dec 3 check: a page held sideways and tipped, measuring 711 x 612 in the picture, was saved 612 x 711 (squashed).
// Now: turned upright AND set to letter shape, 612 across and 792 tall.
await p.click("#again"); await p.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0 && document.querySelector("#fin"));
await send(`x.fillStyle = "#101010"; x.fillRect(0, 0, 1000, 900); x.fillStyle = "#f2f2f2"; x.fillRect(120, 150, 711, 612);`);
await p.waitForFunction(() => /Turned upright/.test(document.querySelector("#facts")?.textContent || ""));
const sq = await shotStats();
assert.ok(Math.abs(sq.w / sq.h - 8.5 / 11) < 0.01 && sq.h === 1400, "saved " + sq.w + "x" + sq.h);   // the clean scan enlarges the page to 1400 tall (612 across before that) assert.ok(sq.dark < 0.02);
ok("a sideways page measuring 711 × 612 (Eddie's squashed one) is saved upright at letter shape: " + sq.w + "×" + sq.h + " (enlarged)");

assert.deepEqual(errs, []);
const allowed = new Set(["127.0.0.1:5000", "fonts.googleapis.com", "fonts.gstatic.com"]);
assert.deepEqual([...hosts].filter((h) => !allowed.has(h)), []); ok("no network beyond the page's files and fonts (nothing uploaded)");
await ctx.close();

// blocked camera: Chrome refuses with NotAllowedError, as a managed Chromebook's policy (or a Block tap) does
const c2 = await b.newContext(); const p2 = await c2.newPage();
await p2.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")); });
await p2.goto(URL0 + "?test"); await p2.click("#go"); await p2.waitForSelector("text=The camera is blocked.");
assert.match(await p2.textContent("main"), /anchorboard\.web\.app/); ok("blocked camera shows the IT message");
// A 1280 x 720 camera, like the student Chromebooks (Dec 3 camera check). One picture of the whole page by default
// (Eddie: two halves every time "is too much"); the Sharper switch takes the top half then the bottom half, joined into
// one page about 1,000 px across (a whole page on this camera is about 546).
const c3 = await b.newContext({ permissions: ["camera", "clipboard-read", "clipboard-write"], viewport: { width: 1366, height: 768 } }), p3 = await c3.newPage();
p3.on("pageerror", (e) => errs.push(e.message));
await p3.addInitScript(() => {
    const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = () => gum({ video: { width: { exact: 1280 }, height: { exact: 720 } }, audio: false });
    // like the student Chromebook: its full-size photo is no bigger than the video (Full-size photo: 1280 × 720)
    if (window.ImageCapture) ImageCapture.prototype.getPhotoCapabilities = async () => ({ imageWidth: { max: 1280 }, imageHeight: { max: 720 } });
});
await p3.goto(URL0 + "?test"); await p3.click("#go");
const ready = () => p3.waitForFunction(() => document.querySelector("#vid")?.videoWidth > 0 && !document.querySelector("#snap").disabled);
const shape = () => p3.evaluate(() => { const r = document.querySelector("#guide").getBoundingClientRect(); return r.width / r.height; });
// Dec 3 (1 + 2): on this camera the whole page is held sideways (top on the left) for about 700 px across, the
// picture is 5 video frames lined up and averaged, and the page is turned upright.
await ready(); assert.match(await p3.textContent(".scstep"), /sideways, top of the page on the left/); assert.ok(Math.abs((await shape()) - 11 / 8.5) < 0.02);
assert.equal(await p3.$eval("#two", (x) => x.checked), false); ok("a 720p camera takes one whole-page picture, sideways, unless Sharper is on");
await p3.click("#snap"); await p3.waitForSelector(".scshot"); assert.ok(await p3.$("#fix"));
const side = await p3.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => done([i.width, i.height]); i.src = document.querySelector(".scshot").src; }));
const sf = await p3.textContent("#facts");
assert.ok(side[1] > side[0] && Math.abs(side[0] / side[1] - 8.5 / 11) < 0.03, "upright page " + side); assert.ok(side[0] >= 640, "width " + side[0]);
assert.match(sf, /Frames combined\d of 5/); assert.match(sf, /Turned uprighta quarter turn/);
ok("sideways frame: " + side.join("×") + " upright (standing up it was 523 across), frames " + sf.match(/Frames combined(\d of 5)/)[1]);
const pdims = () => p3.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => done([i.width, i.height]); i.src = document.querySelector(".scshot").src; }));
const turnBtn = async (sel) => { const before = await p3.$eval(".scshot", (i) => i.src); await p3.click(sel); await p3.waitForFunction((b) => document.querySelector(".scshot")?.src && document.querySelector(".scshot").src !== b, before); };
await turnBtn('[data-turn="1"]'); assert.deepEqual(await pdims(), [side[1], side[0]]); ok("Turn right turns the page a quarter turn");
await turnBtn('[data-turn="3"]'); assert.deepEqual(await pdims(), side); await turnBtn('[data-turn="3"]'); assert.deepEqual(await pdims(), [side[1], side[0]]);
ok("Turn left turns it back, and a quarter turn the other way");
// Clean scan or photo: the student can keep the plain photo instead, and switch back
assert.match(await p3.textContent("#facts"), /Saved asthe clean scan/); const cleanSrc = await p3.$eval(".scshot", (i) => i.src);
await p3.click("#look"); await p3.waitForFunction((b) => document.querySelector(".scshot")?.src !== b, cleanSrc);
assert.match(await p3.textContent("#facts"), /Saved asthe photo/); assert.match(await p3.textContent("#look"), /Use the clean scan/);
await p3.click("#look"); await p3.waitForFunction((b) => document.querySelector(".scshot")?.src === b, cleanSrc);
ok("Use the photo instead / Use the clean scan switch the saved picture");
await p3.click("#again");
await ready(); await p3.check("#two"); await ready();
assert.match(await p3.textContent(".scstep"), /Step 1 of 2: the top half/);
assert.ok(Math.abs((await shape()) - 8.5 / 5.75) < 0.02); ok("Sharper asks for the top half, with a half-page frame");
await p3.click("#snap"); await p3.waitForSelector("text=Step 2 of 2"); await ready();
assert.ok(Math.abs((await shape()) - 8.5 / 5.75) < 0.02); ok("then the bottom half");
await p3.click("#snap"); await p3.waitForSelector(".scshot");
const half = await p3.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => done([i.width, i.height, document.querySelector(".scverdict").textContent]); i.src = document.querySelector(".scshot").src; }));
assert.ok(half[0] >= 950 && Math.abs(half[1] / half[0] - 11.5 / 8.5) < 0.04, "joined page " + half);
assert.match(half[2], /Plenty of detail/); ok("the two halves join into one page " + half[0] + "×" + half[1] + " (a whole page on this camera: 546 across)");
assert.ok(await p3.$("[data-fix='0']") && await p3.$("[data-fix='1']")); await p3.click("[data-fix='1']"); await p3.waitForSelector(".scedh");
assert.match(await p3.textContent("h1"), /bottom half/); await p3.click("#done"); await p3.waitForSelector(".scshot"); ok("Fix top / Fix bottom corners work on one half and join again");
await p3.click("#copy"); await p3.waitForSelector("text=Copied."); assert.match(await p3.evaluate(() => navigator.clipboard.readText()), /two halves/); ok("Copy results says two halves");
// Frames combined (Dec 3, 1 + 2): five copies of a page with a thin pencil line, each with fresh grain and moved a pixel
// or two. Lined up and averaged: the grain drops (about 14 -> about 6) and the line stays sharp, not smeared; a copy
// of something else (the paper moved) is left out.
const st = await p3.evaluate(async () => {
    const { stack } = await import("/js/scanCam.js?v=10");
    const W = 400, H = 500; let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const make = (ox, oy, other) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), d = x.createImageData(W, H);
        for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const sx = xx - ox; let v = 200; if (sx >= 200 && sx < 202) v = 80; if (other && xx > 100 && xx < 300 && y > 100 && y < 300) v = 40;
            v += gauss() * 14; const k = (y * W + xx) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
        x.putImageData(d, 0, 0); return c; };
    const ref = make(0, 0), { page, used } = stack(ref, [make(1, 0), make(-2, 0), make(2, 0), make(-1, 0), make(0, 0, true)]);
    const g = page.getContext("2d").getImageData(0, 0, W, H).data, r = ref.getContext("2d").getImageData(0, 0, W, H).data;
    const sd = (d) => { let s = 0, q = 0, n = 0; for (let y = 50; y < 450; y++) for (let x = 20; x < 180; x++) { const v = d[(y * W + x) * 4]; s += v; q += v * v; n++; } return Math.sqrt(q / n - (s / n) ** 2); };
    let line = 0; for (let y = 50; y < 450; y++) line += g[(y * W + 200) * 4]; line /= 400;
    let beside = 0; for (let y = 50; y < 450; y++) beside += g[(y * W + 204) * 4]; beside /= 400;
    return { used, before: sd(r), after: sd(g), line, beside };
});
assert.equal(st.used, 5); assert.ok(st.after < st.before * 0.6, "grain " + st.before.toFixed(1) + " -> " + st.after.toFixed(1));
assert.ok(st.line < 110 && st.beside > 180, "line " + st.line.toFixed(0) + ", beside it " + st.beside.toFixed(0));
ok("frames combined: grain " + st.before.toFixed(1) + " -> " + st.after.toFixed(1) + ", pencil line stays sharp (" + st.line.toFixed(0) + " on it, " + st.beside.toFixed(0) + " beside), the odd copy left out");
// The clean scan (Dec 3, Eddie: "make the contrast between the white and black deeper"): a page the size Eddie's camera
// gives (612 x 792), lit from one side (paper 235 down to 120), camera grain, faint pencil strokes (25 below the paper)
// on both sides and an ordinary stroke. Through clean() and the saved JPEG: paper white everywhere, faint pencil dark,
// enlarged for smooth edges, both pictures (clean scan and photo) under the cap; a blank grainy page stays blank.
const cl = await p3.evaluate(async () => {
    const { clean } = await import("/js/scanCam.js?v=11");
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, grain = () => (rnd() + rnd() + rnd() - 1.5) * 8;
    const make = (marks) => { const W = 612, H = 792, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), d = x.createImageData(W, H);
        const paperAt = (px) => 235 - 115 * px / W;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
            let v = paperAt(i);
            if (marks && j >= 300 && j < 302 && ((i >= 60 && i < 200) || (i >= 420 && i < 560))) v -= 25;   // faint, both sides
            if (marks && j >= 400 && j < 402 && i >= 60 && i < 560) v *= 0.6;                                // ordinary pencil
            v += grain(); const k = (j * W + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255;
        }
        x.putImageData(d, 0, 0); return c; };
    const read = (url) => new Promise((ok) => { const i = new Image(); i.onload = () => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); ok({ w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }); }; i.src = url; });
    const t0 = performance.now(), r = await clean(make(true)), ms = performance.now() - t0;
    const im = await read(r.clean.url), k = im.w / 612;
    const avg = (x0, y0, x1, y1) => { let s = 0, n = 0; for (let y = Math.round(y0 * k); y < Math.round(y1 * k); y++) for (let x = Math.round(x0 * k); x < Math.round(x1 * k); x++) { s += im.d[(y * im.w + x) * 4]; n++; } return s / n; };
    const line = (x0, x1, y) => { let m = 255; for (let yy = Math.round((y - 1) * k); yy <= Math.round((y + 3) * k); yy++) { let s = 0, n = 0; for (let x = Math.round(x0 * k); x < Math.round(x1 * k); x++) { s += im.d[(yy * im.w + x) * 4]; n++; } m = Math.min(m, s / n); } return m; };
    const blank = await read((await clean(make(false))).clean.url); let speck = 0; for (let i = 0; i < blank.d.length; i += 4) if (blank.d[i] < 200) speck++;
    return { ms: Math.round(ms), w: im.w, h: im.h, paperL: avg(20, 100, 50, 250), paperR: avg(560, 100, 590, 250), faintL: line(70, 190, 300), faintR: line(430, 550, 300), pencil: line(80, 540, 400),
        cleanChars: r.clean.url.length, photoChars: r.photo.url.length, speck: speck / (blank.d.length / 4) };
});
assert.ok(cl.paperL >= 250 && cl.paperR >= 250, "paper " + cl.paperL.toFixed(0) + "/" + cl.paperR.toFixed(0));
assert.ok(cl.faintL < 110 && cl.faintR < 110, "faint " + cl.faintL.toFixed(0) + "/" + cl.faintR.toFixed(0)); assert.ok(cl.pencil < 40, "pencil " + cl.pencil.toFixed(0));
assert.ok(cl.w >= 1000, "enlarged " + cl.w); assert.ok(cl.cleanChars < 900000 && cl.photoChars < 900000);
ok("clean scan: paper white on both sides (" + cl.paperL.toFixed(0) + ", " + cl.paperR.toFixed(0) + "), faint pencil 25 below the paper -> " + cl.faintL.toFixed(0) + " and " + cl.faintR.toFixed(0) + ", ordinary pencil " + cl.pencil.toFixed(0) + "; saved " + cl.w + "×" + cl.h + " in " + cl.ms + " ms");
assert.ok(cl.speck < 0.0005, "specks " + cl.speck); ok("a blank grainy page stays blank (" + (cl.speck * 100).toFixed(3) + "% specks)");
assert.deepEqual(errs, []);
await c3.close();
// Dec 3 (A + B, Eddie's iPhone): a sharp picture (a phone photo, page about 1080 across) gets the gentle clean scan;
// a tall page whose lines run down is on its side: the result asks for Turn left / Turn right (not guessed), and a
// turn makes the question go away.
const c5 = await b.newContext({ viewport: { width: 1366, height: 768 } }), p5 = await c5.newPage();
p5.on("pageerror", (e) => errs.push(e.message));
await p5.goto(URL0 + "?test");
const png = await p5.evaluate(() => {
    const W = 2400, H = 3200, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
    x.fillStyle = "rgb(60,52,45)"; x.fillRect(0, 0, W, H); x.fillStyle = "rgb(232,232,228)"; x.fillRect(300, 380, 1800, 2330);   // a desk; a letter page (1800 x 2330)
    x.fillStyle = "rgb(40,40,40)"; x.font = "34px sans-serif"; x.save(); x.translate(300, 380 + 2330); x.rotate(-Math.PI / 2);   // printed lines running up the page: the page on its side
    const S = ["Solve 3(x - 4) + 2x = 18 and check your answer.", "Distribute: 3x - 12 + 2x = 18", "A rectangle has a perimeter of 46 inches.", "Combine like terms: 5x - 12 = 18",
        "Gym A charges $20 to join plus $12 per month.", "Two angles are 48 and 67 degrees. Find the third.", "Does 5(x - 1) = 5x - 5 have one solution?", "Add 12 to both sides: 5x = 30"];
    for (let k = 0; k < 30; k++) x.fillText((k + 1) + ". " + S[(k * 3) % 8] + " " + S[(k * 5 + 1) % 8], 120 + (k * 37) % 90, 120 + k * 52);   // different words on every line, as on a real page
    x.restore(); return cv.toDataURL("image/png");
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "camcheck-")), pngPath = path.join(dir, "sharp-side.png"); fs.writeFileSync(pngPath, Buffer.from(png.split(",")[1], "base64"));
await p5.setInputFiles("#fin", pngPath); await p5.waitForSelector(".scshot", { timeout: 20000 });
const f5 = await p5.textContent("#facts");
assert.match(f5, /Saved asthe clean scan, gentle \(sharp camera\)/); assert.match(f5, /Lines of writingrun down \(page on its side: asked/); assert.doesNotMatch(f5, /Turned upright/);
assert.match(await p5.textContent("#sideways"), /on its side/);
ok("a sharp photo gets the gentle clean scan; a page on its side asks Turn left or Turn right (not guessed)");
const before5 = await p5.$eval(".scshot", (i) => i.src); await p5.click('[data-turn="1"]');
await p5.waitForFunction((bf) => document.querySelector(".scshot")?.src !== bf, before5);
assert.equal(await p5.$("#sideways"), null); assert.match(await p5.textContent("#facts"), /Turned uprighta quarter turn/);
const d5 = await p5.evaluate(() => new Promise((done) => { const i = new Image(); i.onload = () => done([i.width, i.height]); i.src = document.querySelector(".scshot").src; }));
assert.ok(d5[0] > d5[1], "now wide " + d5); ok("Turn right stands it up (" + d5.join("×") + ") and the question goes away");
assert.deepEqual(errs, []);
await c5.close();
await b.close(); console.log("camcheck: " + n + " checks passed");

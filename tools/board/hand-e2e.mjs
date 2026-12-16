// Plane explorer Phase 3 (js/planePanel.js, js/nlzPanel.js, the hand-offs in js/manipPanels.js and js/boardApp.js) in a
// real browser: the demo board (the Remote layout) (nothing saved, no student names). The plane turns into Pythagorean
// squares, Line explorer or Number line zoom in its own spot, carrying its numbers, and each turns back with one tap.
// node tools/board/hand-e2e.mjs <shots>   Needs the repo served at 127.0.0.1:5000.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium, devices } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS " + m); };
const ORIGIN = "http://127.0.0.1:5000";
async function open(ctxOpts, tag) {
    const p = await (await browser.newContext(ctxOpts)).newPage(); p.on("pageerror", (e) => errs.push(tag + ": " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|firestore|firebase/i.test(m.text())) errs.push(tag + " console: " + m.text().slice(0, 160)); });
    await p.goto(ORIGIN + "/demo.html"); await p.waitForSelector(".psw[data-k=plane]", { timeout: 20000 }); await p.waitForTimeout(800);
    await p.click(".psw[data-k=plane]"); await p.waitForSelector(".mt-plane .pl-svg", { timeout: 10000 }); await p.waitForTimeout(500);
    /* every save of the board: the demo keeps its board in js/localStore.js, which calls each watcher once per save */
    await p.evaluate(() => import("/js/localStore.js?v=57").then((m) => { window.__saves = 0; let first = true; m.watch("board/state", () => { if (first) { first = false; return; } window.__saves++; }); }));
    await p.waitForTimeout(100);
    return p;
}
/* the plane: 330 px across, a grid square every 15 px, (0, 0) at 165 (so y = 5 is at 90) */
const tap = async (p, x, y, wait = 250) => { const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330; await p.mouse.click(b.x + (x + 11) * 15 * k, b.y + (11 - y) * 15 * k); await p.waitForTimeout(wait); };
const press = async (p, label, wait = 300) => { await p.click(".mt-b:has-text('" + label + "')"); await p.waitForTimeout(wait); };
const vis = (p, sel) => p.isVisible(sel);
const big = (p, k) => p.$eval(".mt-" + k + " .pl-big", (e) => e.textContent.trim());
const facts = (p) => p.$eval(".mt-nlz .pl-facts", (e) => [...e.children].map((c) => c.textContent.trim()).join(" | "));
const labels = (p) => p.$$eval(".mt-nlz .nz-tl", (l) => l.map((e) => e.textContent).join(","));
const box = async (p, k) => { const e = await p.$(".card.tool-" + k); if (!e) return null; const r = await e.boundingBox(); return r && [r.x, r.y, r.width].map(Math.round).join(","); };
const on = (p, k) => p.$(".card.tool-" + k).then((e) => !!e);
const saves = (p) => p.evaluate(() => window.__saves);
const zero = (p) => p.evaluate(() => { window.__saves = 0; });
const fresh = async (p) => { await press(p, "Clear the map"); await press(p, "Tap again to clear"); await p.waitForTimeout(1000); };
const cyB = (p) => p.$eval(".mt-plane .pl-dot[data-pin=B]", (e) => +e.getAttribute("cy"));
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const until = async (p, sel, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.$(sel)) return true; await p.waitForTimeout(15); } return false; };
{
    const p = await open({ viewport: { width: 1366, height: 768 } }, "chromebook");
    await fresh(p); await tap(p, 0, 0); await tap(p, 3, 5); await p.waitForTimeout(1000);
    ok(await big(p, "plane") === "A (0, 0) to B (3, 5)", "two pins picked: A (0, 0) and B (3, 5)");
    ok(await vis(p, ".mt-plane .mt-b:has-text('Line explorer ↗')") && await vis(p, ".mt-plane .mt-b:has-text('Pythagorean squares ↗')") && await vis(p, ".mt-plane .pl-zx"), "two picked pins: Line explorer, Pythagorean squares and Zoom into the x-axis all show");
    const pb = await box(p, "plane");
    /* Pythagorean squares: legs 3 and 5, 9 + 25 = 34 */
    await zero(p); await press(p, "Pythagorean squares ↗", 600);
    ok(!(await on(p, "plane")) && await box(p, "pyth") === pb, "the plane turns into Pythagorean squares in the same spot: " + pb);
    const pa = await p.$eval(".mt-pyth .mt-svg", (e) => e.getAttribute("aria-label"));
    ok(pa.startsWith("Right triangle with legs 3 and 5, squares of area 9 and 25"), "the legs carried over: " + pa);
    ok(await vis(p, ".mt-pyth .mt-back"), "Pythagorean squares has a Back to the plane button");
    await p.waitForTimeout(1000); ok(await saves(p) === 1, "the hand-off is one save: " + await saves(p));
    await zero(p); await press(p, "Back to the plane", 600);
    ok(!(await on(p, "pyth")) && await box(p, "plane") === pb && await big(p, "plane") === "A (0, 0) to B (3, 5)", "back: the plane in its spot, the same two picks");
    await p.waitForTimeout(1000); ok(await saves(p) === 1, "turning back is one save: " + await saves(p));
    /* Line explorer: through (0, 0) and (3, 5), slope 5/3, through the origin */
    await zero(p); await press(p, "Line explorer ↗", 600);
    ok(!(await on(p, "plane")) && await box(p, "line") === pb, "the plane turns into Line explorer in the same spot");
    ok((await p.$eval(".mt-line .ln-eq", (e) => e.textContent.trim())) === "y = 5/3x", "A and B carried over: y = 5/3x");
    await p.waitForTimeout(1000); ok(await saves(p) === 1, "one save: " + await saves(p));
    await press(p, "Back to the plane", 600);
    ok(await box(p, "plane") === pb && !(await on(p, "line")), "Line explorer turns back into the plane");
    /* quick taps, then a hand-off at once: the taps' waiting save rides along in the hand-off's one save */
    await fresh(p); await zero(p);
    await tap(p, 2, 6, 60); await tap(p, -1, 2, 60); await press(p, "Pythagorean squares ↗", 600);
    const pa2 = await p.$eval(".mt-pyth .mt-svg", (e) => e.getAttribute("aria-label"));   // (2, 6) to (−1, 2): 3 across, 4 down
    ok(pa2.startsWith("Right triangle with legs 3 and 4, squares of area 9 and 16"), "quick taps then Pythagorean squares: legs 3 and 4: " + pa2);
    await p.waitForTimeout(1000); ok(await saves(p) === 1, "two quick taps and the hand-off: one save in all: " + await saves(p));
    await press(p, "Back to the plane", 600);
    ok(await big(p, "plane") === "A (2, 6) to B (−1, 2)", "the quick taps were kept: " + await big(p, "plane"));
    /* reasons instead of a hand-off */
    await fresh(p); await tap(p, 0, 0); await tap(p, 10, 2);
    await press(p, "Line explorer ↗");
    const note = () => p.$eval(".mt-plane .mt-note", (e) => e.dataset.tone + ": " + e.textContent);
    ok(await on(p, "plane") && await note() === "amber: Line explorer's grid runs from −9 to 9: pick two pins inside it.", "a pin at x = 10: the plane stays and says why: " + await note());
    await press(p, "Pythagorean squares ↗");
    ok(await on(p, "plane") && await note() === "amber: Pythagorean squares builds legs up to 8; these legs are 10 and 2.", "legs 10 and 2: the plane stays and says why: " + await note());
    await fresh(p); await tap(p, 0, 0); await tap(p, 4, 0); await tap(p, 1, 3);   // sides² 16, 10, 18: 16 + 10 ≠ 18
    ok(!(await vis(p, ".mt-plane .mt-b:has-text('Pythagorean squares ↗')")) && !(await vis(p, ".mt-plane .mt-b:has-text('Line explorer ↗')")) && await vis(p, ".mt-plane .pl-zx"), "a triangle with no right angle: no Pythagorean squares button (three picks: no Line explorer)");
    await fresh(p); await tap(p, 0, 0); await tap(p, 3, 0); await tap(p, 3, 4);   // a right angle at (3, 0): legs 3 and 4
    ok(await vis(p, ".mt-plane .mt-b:has-text('Pythagorean squares ↗')"), "a right triangle: the Pythagorean squares button shows");
    /* Zoom into the x-axis: the pins drop to the axis, then the plane is Number line zoom */
    await fresh(p); await tap(p, 0, 0); await tap(p, 3, 5); await p.waitForTimeout(1000);
    await zero(p); await p.click(".mt-plane .pl-zx"); await p.waitForTimeout(150);
    { const op = +(await p.$eval(".mt-plane .mt-grid", (e) => e.style.opacity)), cy = await cyB(p);
      ok(await on(p, "plane") && op > 0.15 && op < 1 && cy > 90 && cy < 165, "mid-drop: the grid fading (" + op.toFixed(2) + ") and B on its way down to the axis (cy " + cy.toFixed(1) + ", from 90 to 165)"); }
    ok(await until(p, ".mt-nlz .nz-svg"), "the number line comes in");
    { const first = (await labels(p)).split(",")[0]; ok(first !== "−2", "the line glides in from the plane's −10 to 10 (first label " + first + ")"); }
    await p.waitForTimeout(900);
    ok(!(await on(p, "plane")) && await box(p, "nlz") === pb, "Number line zoom takes the plane's spot");
    ok((await p.$eval(".mt-nlz .nz-svg", (e) => e.getAttribute("aria-label"))).includes("from −2 to 8") && await labels(p) === "−2,−1,0,1,2,3,4,5,6,7,8", "the view fits A, B and √34: −2 to 8");
    ok((await p.$$eval(".mt-nlz .nz-dot[data-pin]", (l) => l.map((e) => e.dataset.pin).sort().join(""))) === "AB", "pins A and B on the line");
    ok(await big(p, "nlz") === "√34 ≈ 5.831", "the distance carried over as the landmark: " + await big(p, "nlz"));
    let f = await facts(p);   // 5² = 25 < 34 < 36 = 6²; 5.8² = 33.64 < 34 < 34.81 = 5.9²
    ok(f.startsWith("From the plane | A (0, 0) to B (3, 5): √(3² + 5²) = √34 |") && f.includes("Whole numbers | 5 < √34 < 6") && f.includes("Tenths | 5.8 < √34 < 5.9because 5.8² = 33.64 < 34 < 34.81 = 5.9²"), "where it came from, then the squeeze: " + f);
    ok((await p.$eval(".mt-nlz .nz-land.cx", (e) => e.dataset.lm + " " + e.textContent)) === "c34 AB = √34", "the carried landmark is named for the segment: AB = √34");
    ok(await vis(p, ".mt-nlz .nz-back"), "Number line zoom has a Back to the plane button");
    await p.waitForTimeout(500); ok(await saves(p) === 1, "the zoom is one save: " + await saves(p));
    await p.screenshot({ path: OUT + "/hand-nlz-1366.png" });
    await press(p, "Zoom in ×10", 800); f = await facts(p);   // 5.83² = 33.9889 < 34 < 34.1056 = 5.84²
    ok(f.includes("Hundredths | 5.83 < √34 < 5.84because 5.83² = 33.9889 < 34 < 34.1056 = 5.84²"), "Zoom in ×10: hundredths, with the reason: " + f);
    await p.waitForTimeout(1000);
    { const r = await p.evaluate(() => { const c = document.querySelector(".card.tool-nlz").getBoundingClientRect(), s = document.querySelector(".mt-nlz .mt-side").getBoundingClientRect(); return { c: c.bottom, s: s.bottom }; });
      ok(r.s <= r.c + 1, "the longer side still fits inside the panel"); }
    /* Back to the plane: the line glides out, then the pins rise from the axis */
    await zero(p); await p.click(".mt-nlz .nz-back");
    ok(await until(p, ".mt-plane .pl-dot[data-pin=B]"), "the plane comes back");
    await p.waitForTimeout(150);
    { const cy = await cyB(p); ok(cy > 90 && cy < 165, "the pins rise from the axis (B at cy " + cy.toFixed(1) + ", on its way from 165 up to 90)"); }
    await p.waitForTimeout(800);
    ok(await cyB(p) === 90 && await big(p, "plane") === "A (0, 0) to B (3, 5)" && await box(p, "plane") === pb && !(await on(p, "nlz")), "back on the plane: B at (3, 5), the same picks, the same spot");
    ok((await p.$eval(".mt-plane .mt-grid", (e) => e.style.opacity)) === "", "the grid is back to full");
    ok(await saves(p) === 1, "turning back is one save: " + await saves(p));
    /* a panel switched on by hand has no way back to a plane it never came from */
    await p.click(".psw[data-k=nlz]"); await p.waitForSelector(".mt-nlz .nz-svg"); await p.waitForTimeout(400);
    ok(!(await vis(p, ".mt-nlz .nz-back")), "Number line zoom switched on from the rail: no Back to the plane button");
    await p.click(".psw[data-k=nlz]"); await p.waitForTimeout(300);
    await p.click(".psw[data-k=line]"); await p.waitForSelector(".mt-line .mt-svg"); await p.waitForTimeout(400);
    ok(!(await vis(p, ".mt-line .mt-back")), "Line explorer switched on from the rail: no Back to the plane button");
    await p.click(".psw[data-k=line]"); await p.waitForTimeout(300);
    ok(await noScroll(p), "no sideways scroll on a Chromebook");
    /* a light panel: the carried landmark stays amber, the deeper one */
    await p.click(".mt-plane .pl-zx"); await p.waitForSelector(".mt-nlz .nz-land.cx"); await p.waitForTimeout(900);
    await p.evaluate(() => import("/js/panelStyle.js?v=3").then((m) => m.applySty(document.querySelector(".card.tool-nlz"), { c: "paper", f: "glass", r: "soft", o: 55 })));
    await p.waitForTimeout(200);
    ok(await p.$eval(".mt-nlz .nz-land.cx .nz-lab.land", (e) => getComputedStyle(e).fill) === "rgb(160, 98, 0)", "light panel: the carried landmark is deep amber");
    await p.evaluate(() => import("/js/panelStyle.js?v=3").then((m) => m.applySty(document.querySelector(".card.tool-nlz"), null)));
    /* the board view shows the same */
    await p.click("#boardBtn"); await p.waitForTimeout(1200);
    ok(await big(p, "nlz") === "√34 ≈ 5.831" && !(await on(p, "plane")), "the board view shows the number line in the plane's place");
    await p.screenshot({ path: OUT + "/hand-board-nlz.png" });
    await p.click(".mt-nlz .nz-back"); await p.waitForTimeout(1500);
    ok(await big(p, "plane") === "A (0, 0) to B (3, 5)" && !(await on(p, "nlz")), "Back to the plane on the board view");
    await press(p, "Pythagorean squares ↗", 800);
    { const r = await p.evaluate(() => { const c = document.querySelector(".card.tool-pyth").getBoundingClientRect(); return c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1 && c.left >= -1 && c.top >= -1; });
      ok(r, "Pythagorean squares on the board view: on the screen"); }
    await p.screenshot({ path: OUT + "/hand-board-pyth.png" });
    await press(p, "Back to the plane", 800);
}
{   // a phone Remote
    const p = await open({ ...devices["iPhone 13"] }, "phone");
    await fresh(p); await tap(p, 0, 0); await tap(p, 3, 5);
    await press(p, "Pythagorean squares ↗", 700);
    ok(await on(p, "pyth") && !(await on(p, "plane")) && await noScroll(p), "phone Remote: Pythagorean squares, no sideways scroll");
    await press(p, "Back to the plane", 700);
    await p.click(".mt-plane .pl-zx"); await p.waitForSelector(".mt-nlz .nz-svg"); await p.waitForTimeout(900);
    ok(await big(p, "nlz") === "√34 ≈ 5.831" && await noScroll(p), "phone Remote: zoom into the x-axis, no sideways scroll");
    await p.screenshot({ path: OUT + "/hand-phone.png" });
}
{   // reduced motion: no drop, no glide, no rise
    const p = await open({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" }, "calm");
    await fresh(p); await tap(p, 0, 0); await tap(p, 3, 5);
    await p.click(".mt-plane .pl-zx"); await p.waitForTimeout(60);
    ok(await on(p, "nlz") && await labels(p) === "−2,−1,0,1,2,3,4,5,6,7,8", "reduced motion: the number line is there at once");
    await p.click(".mt-nlz .nz-back"); await p.waitForTimeout(60);
    ok(await on(p, "plane") && await cyB(p) === 90, "reduced motion: the plane is back at once, B where it was");
}
{   // a student's own copy (js/follow.js mounts panels with student: true): no hand-off buttons at all
    const p = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); p.on("pageerror", (e) => errs.push("student: " + e.message));
    await p.goto(ORIGIN + "/tools/");
    await p.evaluate(async () => {
        const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/manip.css?v=34"; document.head.append(l);
        const m = await import("/js/manipPanels.js?v=32"), C = await import("/js/manipCore.js?v=31");
        const start = { plane: { pins: [{ id: "A", x: 0, y: 0 }, { id: "B", x: 3, y: 5 }], sel: ["A", "B"] }, line: { a: [0, 0], b: [3, 5], pl: true }, nlz: { pl: true } };
        for (const k of ["plane", "line", "nlz"]) {
            const box = document.createElement("section"); box.className = "card tool panel tool-mt tool-" + k; document.body.append(box);
            const api = { S: { tools: { mt: C.cleanMt({ [k]: start[k] }) } }, push: () => { m.mtBody(api, k); }, student: true, use: null };   // cleaned, as js/pushCore.js readStart does
            box.append(m.mtBody(api, k));
        }
    });
    await p.waitForTimeout(500);
    ok(await big(p, "plane") === "A (0, 0) to B (3, 5)", "student copy: the plane draws");
    ok(!(await vis(p, ".mt-plane .pl-zx")) && !(await vis(p, ".mt-plane .mt-b:has-text('Line explorer ↗')")) && !(await vis(p, ".mt-plane .mt-b:has-text('Pythagorean squares ↗')")), "student copy: no Zoom into the x-axis, no Line explorer or Pythagorean squares buttons");
    ok(!(await vis(p, ".mt-line .mt-back")) && !(await vis(p, ".mt-nlz .nz-back")), "student copy: no Back to the plane buttons");
}
await browser.close();
assert.deepEqual(errs, [], "page errors");
console.log("plane hand-off e2e passed (" + n + " checks)");

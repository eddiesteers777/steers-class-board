// Plane explorer (js/planePanel.js) in a real browser: the demo board (the Remote layout) (nothing saved, no student names).
// Switch the panel on, tap points, and check what the side says against answers worked by hand.
// node tools/board/plane-e2e.mjs <shots>   Needs the repo served at 127.0.0.1:5000.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium, devices } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS " + m); };
async function open(ctxOpts, tag) {
    const p = await (await browser.newContext(ctxOpts)).newPage(); p.on("pageerror", (e) => errs.push(tag + ": " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|firestore|firebase/i.test(m.text())) errs.push(tag + " console: " + m.text().slice(0, 160)); });
    await p.goto("http://127.0.0.1:5000/demo.html"); await p.waitForSelector(".psw[data-k=plane]", { timeout: 20000 }); await p.waitForTimeout(800);
    await p.click(".psw[data-k=plane]"); await p.waitForSelector(".mt-plane .pl-svg", { timeout: 10000 }); await p.waitForTimeout(500);
    return p;
}
const tap = async (p, x, y) => { const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330; await p.mouse.click(b.x + (x + 11) * 15 * k, b.y + (11 - y) * 15 * k); await p.waitForTimeout(250); };
const big = (p) => p.$eval(".mt-plane .pl-big", (e) => e.textContent.trim());
const facts = (p) => p.$eval(".mt-plane .pl-facts", (e) => [...e.children].map((c) => c.textContent.trim()).join(" | "));
const press = async (p, label) => { await p.click(".mt-plane .mt-b:has-text('" + label + "')"); await p.waitForTimeout(250); };
{
    const p = await open({ viewport: { width: 1366, height: 768 } }, "chromebook");
    ok(await big(p) === "(3, 4)", "opens on (3, 4)");
    await tap(p, -5, -3);
    ok(await big(p) === "(−5, −3)", "a tap at (−5, −3) names the point");
    let f = await facts(p);
    ok(f.includes("Quadrant III") && f.includes("√((−5)² + (−3)²) = √34 ≈ 5.83"), "quadrant and exact distance: " + f);
    await press(p, "Reflections"); f = await facts(p);
    ok(f.includes("Flip over x-axis | (−5, 3)") && f.includes("Flip over y-axis | (5, −3)"), "reflections: " + f);
    await press(p, "Line"); await p.fill("#mtPlLine", "y = 2x - 1"); await p.press("#mtPlLine", "Enter"); await p.waitForTimeout(250);
    await tap(p, 3, 5); f = await facts(p);
    ok(f.includes("y = 2x − 1 | on the line: 2(3) − 1 = 5"), "on the line, check written out: " + f);
    await tap(p, -2, -6); f = await facts(p);
    ok(f.includes("below the line (the line is at y = −5 here)"), "below the line: " + f);
    await p.fill("#mtPlLine", "y = 2y"); await p.press("#mtPlLine", "Enter"); await p.waitForTimeout(250);
    ok(/couldn't read b/.test(await p.$eval(".mt-plane .mt-note", (e) => e.textContent)), "a line it can't read gets a plain message");
    await p.screenshot({ path: OUT + "/plane-explore-1366.png" });
    await press(p, "Two points"); await tap(p, 2, 4);
    f = await facts(p);
    ok((await big(p)) === "A (−2, −6) to B (2, 4)", "two points: " + (await big(p)));
    ok(f.includes("√(4² + 10²) = √116 = 2√29 ≈ 10.77") && f.includes("rise 10 / run 4 = 5/2") && f.includes("= (0, −1)"), "distance, slope, midpoint: " + f);   // √116 = 10.770…
    await p.screenshot({ path: OUT + "/plane-two-1366.png" });
    await press(p, "Halves"); await press(p, "Explore"); await tap(p, 1.5, 2);
    ok((await big(p)) === "(1.5, 2)" && (await facts(p)).includes("√(1.5² + 2²) = √6.25 = 2.5"), "halves snap: " + (await facts(p)));
    await p.evaluate(() => { window.__slideKeys = 0; document.addEventListener("keydown", (e) => { if (/Arrow| /.test(e.key)) window.__slideKeys++; }); });   // where the board listens for its slide keys
    await p.focus(".mt-plane .pl-svg"); await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(150);
    ok((await p.$$(".mt-plane .pl-cur")).length === 1 && (await big(p)) === "(1.5, 2)", "arrow keys move a ring, nothing placed yet: " + (await p.$$(".mt-plane .pl-cur")).length + " " + (await big(p)) + " " + (await p.evaluate(() => document.activeElement.tagName)));
    await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    ok((await p.evaluate(() => window.__slideKeys)) === 0, "keys on the grid never reach the board's slide keys");
    ok((await big(p)) === "(2, 1)", "Enter places the ring's point (half steps): " + (await big(p)));
    { const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330, at = (x, y) => p.mouse.click(b.x + (x + 11) * 15 * k, b.y + (11 - y) * 15 * k);
      await at(1, 1); await at(4, -2); ok((await big(p)) === "(4, −2)", "quick taps show at once"); await at(-7, 3);
      ok((await big(p)) === "(−7, 3)", "the last quick tap shows at once"); await p.waitForTimeout(1000);
      ok((await big(p)) === "(−7, 3)" && (await p.$$(".mt-plane .pl-cur")).length === 0, "after the one save it stays put, and a mouse tap shows no keyboard ring"); }
    await press(p, "Whole"); await press(p, "Find it");
    const goal = (await big(p)).match(/Find \((−?[\d.]+), (−?[\d.]+)\)/); ok(!!goal, "Find it names a point: " + (await big(p)));
    const gx = +goal[1].replace("−", "-"), gy = +goal[2].replace("−", "-");
    await tap(p, -gx || 9, gy); f = await facts(p);
    ok(gx ? /Check the sign of x/.test(f) : /Off by/.test(f), "a sign slip is named: " + f);
    await tap(p, gx, gy);
    ok((await big(p)).startsWith("Spot on!") && (await p.$eval(".mt-plane .pl-count", (e) => e.textContent)) === "Class found 1 point", "spot on, and the class count goes up");
    await p.screenshot({ path: OUT + "/plane-find-1366.png" });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll on a Chromebook");
}
{
    const p = await open({ ...devices["iPhone 13"] }, "phone");
    await tap(p, 6, -6);
    ok((await big(p)) === "(6, −6)" && (await facts(p)).includes("√72 = 6√2 ≈ 8.49"), "phone Remote: tap works " + (await facts(p)));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll on a phone");
    await p.screenshot({ path: OUT + "/plane-phone.png" });
}
await browser.close();
assert.deepEqual(errs, [], "page errors");
console.log("plane e2e passed (" + n + " checks)");

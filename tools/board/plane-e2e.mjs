// Plane explorer (js/planePanel.js) in a real browser: the demo board (the Remote layout) (nothing saved, no student names).
// Switch the panel on, tap pins on the map, and check what the side says against answers worked by hand.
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
const where = (p) => p.$eval(".mt-plane .pl-where", (e) => (e.hidden ? "" : e.textContent.trim()));
const pins = (p) => p.$$eval(".mt-plane .pl-dot[data-pin]", (l) => l.map((e) => e.dataset.pin).join(""));
const clearMap = async (p) => { await press(p, "Clear the map"); await press(p, "Tap again to clear"); };
{
    const p = await open({ viewport: { width: 1366, height: 768 } }, "chromebook");
    ok(await big(p) === "A (3, 4)" && await pins(p) === "A", "opens on one pin, A (3, 4)");
    ok(await where(p) === "(3, 4) · Quadrant I · 3 right of the y-axis, 4 above the x-axis", "the where box: " + await where(p));
    await press(p, "Clear the map");
    ok(await pins(p) === "A" && (await p.$$(".mt-plane .mt-b:has-text('Tap again to clear')")).length === 1, "Clear the map asks for a second tap first");
    await press(p, "Tap again to clear");
    ok(await pins(p) === "" && await big(p) === "Tap the grid" && await where(p) === "", "the second tap clears the map");
    await tap(p, -5, -3);
    ok(await big(p) === "A (−5, −3)" && await pins(p) === "A", "a tap drops pin A at (−5, −3)");
    let f = await facts(p);
    ok(f.includes("Quadrant III") && f.includes("√((−5)² + (−3)²) = √34 ≈ 5.83"), "quadrant and exact distance: " + f);
    ok(f.includes("Flip over x-axis | (−5, 3)") && f.includes("Flip over y-axis | (5, −3)"), "flips: " + f);
    await press(p, "Line"); await p.fill("#mtPlLine", "y = 2x - 1"); await p.press("#mtPlLine", "Enter"); await p.waitForTimeout(250);
    await press(p, "Unpick all"); await tap(p, 3, 5); f = await facts(p);
    ok(await big(p) === "B (3, 5)" && f.includes("y = 2x − 1 | on the line: 2(3) − 1 = 5"), "pin B on the line, check written out: " + f);
    await press(p, "Unpick all"); await tap(p, -2, -6); f = await facts(p);
    ok(f.includes("below the line (the line is at y = −5 here)"), "pin C below the line: " + f);
    await p.fill("#mtPlLine", "y = 2y"); await p.press("#mtPlLine", "Enter"); await p.waitForTimeout(250);
    ok(/couldn't read b/.test(await p.$eval(".mt-plane .mt-note", (e) => e.textContent)), "a line it can't read gets a plain message");
    await p.screenshot({ path: OUT + "/plane-explore-1366.png" });
    await tap(p, 2, 4); f = await facts(p);
    ok((await big(p)) === "C (−2, −6) to D (2, 4)", "two pins picked: " + (await big(p)));
    ok(f.includes("√(4² + 10²) = √116 = 2√29 ≈ 10.77") && f.includes("rise 10 / run 4 = 5/2") && f.includes("= (0, −1)") && f.includes("Line CD | y = (5/2)x − 1"), "distance, slope, midpoint, line: " + f);   // b = −6 + 5 = −1
    ok((await where(p)).endsWith("nearest other pin: B, √2 ≈ 1.41"), "the nearest other pin: " + await where(p));   // (2, 4) to (3, 5)
    await p.screenshot({ path: OUT + "/plane-two-1366.png" });
    await tap(p, 6, -6); f = await facts(p);   // CD² = 16 + 100 = 116, DE² = 16 + 100 = 116, EC² = 64
    ok((await big(p)) === "Triangle CDE" && f.includes("Right triangle? | No: 64 + 116 = 180, not 116"), "three pins: a triangle, not right: " + f);
    await press(p, "Remove picked");
    ok(await pins(p) === "AB" && await big(p) === "2 pins on the map", "Remove picked takes C, D and E off");
    await press(p, "Halves"); await tap(p, 1.5, 2);
    ok((await big(p)) === "C (1.5, 2)" && (await facts(p)).includes("√(1.5² + 2²) = √6.25 = 2.5"), "halves snap, the first free letter: " + (await facts(p)));
    { const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330; await p.mouse.click(b.x + (3.26 + 11) * 15 * k, b.y + (11 - 5) * 15 * k); await p.waitForTimeout(250); }
    ok(await pins(p) === "ABC" && await big(p) === "C (1.5, 2) to B (3, 5)", "a tap just beside a pin picks it (no new pin at the half next to it)");
    await p.evaluate(() => { window.__slideKeys = 0; document.addEventListener("keydown", (e) => { if (/Arrow| /.test(e.key)) window.__slideKeys++; }); });   // where the board listens for its slide keys
    await p.focus(".mt-plane .pl-svg"); await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(150);
    ok((await p.$$(".mt-plane .pl-cur")).length === 1 && await pins(p) === "ABC", "arrow keys move a ring, nothing placed yet");
    await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    ok((await p.evaluate(() => window.__slideKeys)) === 0, "keys on the grid never reach the board's slide keys");
    ok((await big(p)) === "Triangle CBD" && (await where(p)).startsWith("(3.5, 4)"), "Enter drops a pin at the ring (half steps from the last tap): " + (await big(p)));
    { const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330, at = (x, y) => p.mouse.click(b.x + (x + 11) * 15 * k, b.y + (11 - y) * 15 * k);
      await at(1, 1); await at(4, -2); ok((await where(p)).startsWith("(4, −2)"), "quick taps show at once"); await at(-7, 3);
      ok((await where(p)).startsWith("(−7, 3)") && await pins(p) === "ABCDEFG", "the last quick tap shows at once"); await p.waitForTimeout(1000);
      ok((await big(p)) === "Triangle EFG" && (await p.$$(".mt-plane .pl-cur")).length === 0, "after the one save it stays put, and a mouse tap shows no keyboard ring"); }
    await press(p, "Whole"); await press(p, "Find it");
    ok(await pins(p) === "" && await where(p) === "", "Find it hides the pins (no hints)");
    const goal = (await big(p)).match(/Find \((−?[\d.]+), (−?[\d.]+)\)/); ok(!!goal, "Find it names a point: " + (await big(p)));
    const gx = +goal[1].replace("−", "-"), gy = +goal[2].replace("−", "-");
    await tap(p, -gx || 9, gy); f = await facts(p);
    ok(gx ? /Check the sign of x/.test(f) : /Off by/.test(f), "a sign slip is named: " + f);
    await tap(p, gx, gy);
    ok((await big(p)).startsWith("Spot on!") && (await p.$eval(".mt-plane .pl-count", (e) => e.textContent)) === "Class found 1 point", "spot on, and the class count goes up");
    await p.screenshot({ path: OUT + "/plane-find-1366.png" });
    await press(p, "Reset count"); ok(await p.$eval(".mt-plane .pl-count", (e) => e.textContent) === "", "Reset count");
    await press(p, "Explore"); ok(await pins(p) === "ABCDEFG", "back to Explore: every pin is still there");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll on a Chromebook");
}
{
    const p = await open({ ...devices["iPhone 13"] }, "phone");
    await tap(p, 6, -6);   // (3, 4) to (6, −6): 9 + 100 = 109, √109 = 10.440…
    ok((await big(p)) === "A (3, 4) to B (6, −6)" && (await facts(p)).includes("√(3² + 10²) = √109 ≈ 10.44"), "phone Remote: tap works " + (await facts(p)));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll on a phone");
    await p.screenshot({ path: OUT + "/plane-phone.png" });
}
{   // Phase 1: the words and the picture are one thing
    const p = await open({ viewport: { width: 1366, height: 768 } }, "phase1");
    const fb = (k) => ".mt-plane .pl-fb[data-f='" + k + "']";
    const pressed = (k) => p.$eval(fb(k), (e) => e.getAttribute("aria-pressed"));
    const cnt = (sel) => p.$$eval(".mt-plane " + sel, (l) => l.length);
    const areas = () => p.$$eval(".mt-plane .pl-area", (l) => l.map((e) => e.textContent).join(","));
    const labs = (sel) => p.$$eval(".mt-plane " + sel, (l) => l.map((e) => e.textContent).join(","));
    ok(await p.$eval(fb("o") + " .pl-kx", (e) => e.textContent + "|" + getComputedStyle(e).color) === "3²|rgb(111, 195, 255)" &&
       await p.$eval(fb("o") + " .pl-ky", (e) => e.textContent) === "4²", "sideways number is blue, up-down number is pink");
    await p.click(fb("o")); await p.waitForTimeout(150);
    ok(await pressed("o") === "true" && await cnt(".pl-sq") === 3 && await areas() === "9,16,25", "tap From (0, 0): squares 9, 16, 25 on the grid");
    ok((await p.$eval(fb("o"), (e) => e.textContent)).endsWith("Squares: 9 + 16 = 25"), "and the line under it says 9 + 16 = 25");
    ok(await cnt(".pl-sq.pl-grow") === 3, "the squares grow in");
    await p.waitForTimeout(800); await p.$eval(".mt-plane .pl-svg", (e) => { e.focus(); e.blur(); }); await p.waitForTimeout(100);   // a blur draws the grid again
    ok(await cnt(".pl-sq") === 3 && await cnt(".pl-sq.pl-grow") === 0, "drawing the same state again does not replay the animation");
    { const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330; await p.mouse.move(b.x + (1.5 + 11) * 15 * k, b.y + (11 - 0.3) * 15 * k); await p.mouse.move(b.x + (1.5 + 11) * 15 * k, b.y + (11 - 0) * 15 * k); await p.waitForTimeout(250); }   // onto the middle of the blue leg
    ok(await p.$eval(".mt-plane", (e) => e.classList.contains("pl-gx")) && await p.$eval(fb("o") + " .pl-kx", (e) => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)"), "pointing at the blue leg lights the blue number");
    await p.hover(fb("o")); await p.waitForTimeout(100);
    ok(await p.$eval(".mt-plane", (e) => e.classList.contains("pl-gx") && e.classList.contains("pl-gy")), "pointing at the fact lights both legs");
    await p.mouse.move(2, 2);
    await p.click(fb("where")); await p.waitForTimeout(150);
    ok(await pressed("where") === "true" && await pressed("o") === "false" && await cnt(".pl-shade") === 1 && await cnt(".pl-sq") === 0, "Where: the quadrant is shaded (one fact at a time)");
    ok((await p.$eval(fb("where"), (e) => e.textContent)).includes("x is positive, so right, y is positive, so up"), "Where says which way each sign goes");
    await p.click(fb("fx")); await p.waitForTimeout(150);
    ok(await cnt(".pl-fl") === 1 && await cnt(".pl-dot.trav") === 1 && await cnt(".pl-dot.trav animate") === 2 && await labs(".pl-lab.trav") === "(3, −4)", "Flip over x-axis: the point travels across to (3, −4)");
    await tap(p, -1, 1); await p.waitForTimeout(0);
    ok(await cnt(".pl-dot.pl-pop") === 1 && await p.$eval(".mt-plane .pl-dot[data-pin=B]", (e) => e.classList.contains("pl-pop")), "a new pin pops in (only the new one)");
    ok(await cnt(".pl-fb[aria-pressed='true']") === 0 && await cnt(".pl-fl") === 0, "a new pick takes the drawn fact off");
    await p.waitForTimeout(500);
    ok((await big(p)) === "A (3, 4) to B (−1, 1)" && await cnt(".pl-dot.pl-pop") === 0, "two pins; the pop does not replay when the save comes back: " + (await big(p)));
    await p.click(fb("slope")); await p.waitForTimeout(900);
    ok(await cnt(".pl-st") === 2 && (await labs(".pl-lab.x, .pl-lab.y")) === "run −4,rise −3", "Slope: one step, run −4 then rise −3");
    ok((await p.$eval(fb("slope"), (e) => e.textContent)).endsWith("Each step: run −4, rise −3; 1 step from A to B"), "and the steps in words");
    await p.click(fb("dist")); await p.waitForTimeout(150);
    ok(await areas() === "16,9,25" && await cnt(".pl-st") === 0, "Distance: squares 16, 9, 25 (3-4-5)");
    await p.click(fb("mid")); await p.waitForTimeout(150);
    ok((await labs(".pl-lab.mid")) === "M (1, 2.5)" && await cnt(".pl-tick") === 2, "Midpoint: M (1, 2.5), a tick on each equal half");
    await p.click(fb("line")); await p.waitForTimeout(150);   // m = 3/4, b = 4 − 9/4 = 7/4
    ok(await cnt(".pl-thru") === 1 && (await labs(".pl-lab.yint")) === "(0, 7/4)" && (await p.$eval(fb("line"), (e) => e.textContent)) === "y = (3/4)x + 7/4Slope m = 3/4; it crosses the y-axis at (0, 7/4), so b = 7/4", "Line AB: drawn across the grid, crossing the y-axis at (0, 7/4)");
    await p.screenshot({ path: OUT + "/plane-p1-line.png" });
    await tap(p, 3, 1); await p.waitForTimeout(300);   // AB² = 16 + 9 = 25, BC² = 16, CA² = 9: 9 + 16 = 25
    ok((await big(p)) === "Triangle ABC" && (await facts(p)).includes("Right triangle? | Yes: 9 + 16 = 25"), "three pins: a right triangle: " + (await facts(p)));
    await p.click(fb("right")); await p.waitForTimeout(150);
    ok(await areas() === "9,16,25" && await cnt(".pl-sq.s") === 2 && await cnt(".pl-sq.a") === 1 && await cnt(".pl-ra") === 1, "Right triangle?: a square on every side, the corner marked: " + [await areas(), await cnt(".pl-sq.s"), await cnt(".pl-sq.a"), await cnt(".pl-ra")]);
    ok((await p.$eval(fb("right"), (e) => e.textContent)).endsWith("so the angle at C is a right angle."), "and where the right angle is");
    const clash = await p.$$eval(".mt-plane .pl-lab", (ls) => {   // a corner's label never covers a square's area
        const box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const main = ls.filter((e) => e.classList.contains("main")), areas = ls.filter((e) => e.classList.contains("pl-area"));
        return { names: main.map((e) => e.textContent).sort().join(), n: main.filter((m) => areas.some((a) => hit(box(m), box(a)))).length };
    });
    ok(clash.names === "A,B,C" && clash.n === 0, "with the squares up, the corners show just their letters, clear of every area: " + JSON.stringify(clash));
    await p.click(fb("s1")); await p.waitForTimeout(150);
    ok((await p.$eval(fb("s1"), (e) => e.textContent)) === "√16 = 4A flat or straight-up side: the length is the one difference." && await cnt(".pl-hyp.on") === 1, "a side: highlighted, with its work");
    await p.click(fb("s0")); await p.waitForTimeout(800);
    ok((await p.$eval(fb("s0"), (e) => e.textContent)) === "√25 = 5√(4² + 3²): squares 16 + 9 = 25" && await areas() === "16,9,25", "side AB: its legs' squares 16 + 9 = 25");
    await p.click("#boardBtn"); await p.waitForTimeout(1200);
    ok(await p.$$eval(".mt-plane .pl-area", (l) => l.filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent).join(",")) === "16,9,25", "the board view shows the same squares");
    { const side = await (await p.$(".mt-plane .mt-side")).boundingBox(), card = await p.$eval(".mt-plane", (e) => { const c = e.closest(".card").getBoundingClientRect(); return { b: c.bottom }; });
      ok(side.y + side.height <= card.b + 1, "the side fits inside the panel on the board"); }
    await p.screenshot({ path: OUT + "/plane-p1-board.png" });
    await p.click("#boardBtn").catch(() => {}); await p.keyboard.press("Escape").catch(() => {}); await p.waitForTimeout(500);
}
{   // Phase 2: moves
    const p = await open({ viewport: { width: 1366, height: 768 } }, "moves");
    const cnt = (sel) => p.$$eval(".mt-plane " + sel, (l) => l.length);
    const moves = () => p.$eval(".mt-plane .pl-mvout", (e) => [...e.children].map((c) => c.classList.contains("pl-map") ? [...c.children].map((r) => [...r.children].map((x) => x.textContent).join(" ")).join(" | ") : [...c.childNodes].map((x) => x.textContent).join(" ")).join(" | "));
    await clearMap(p); await tap(p, 3, 4); await tap(p, -1, 1); await tap(p, 3, 1); await p.waitForTimeout(800);
    ok(!(await p.$eval(".mt-plane .pl-moves", (e) => e.hidden)) && await cnt(".pl-dot.img") === 0, "picked pins show the moves, no images yet");
    await p.click(".mt-plane .mt-b:has-text('Turn 90°')");
    { const cx = () => p.$eval(".mt-plane .pl-dot.img", (e) => +e.getAttribute("cx")); await p.waitForTimeout(60); const mid = await cx(); await p.waitForTimeout(600); const end = await cx();
      ok(mid < (3 + 11) * 15 - 1 && mid > (-4 + 11) * 15 + 1 && end === (-4 + 11) * 15, "the images glide out from the pins (A′ part-way at 60 ms: " + mid.toFixed(1) + ")"); }
    let m = await moves();   // (x, y) → (−y, x): A (3, 4) → (−4, 3), B (−1, 1) → (−1, −1), C (3, 1) → (−1, 3)
    ok(m.includes("Rotation 90° counterclockwise about (0, 0) (x, y) → (−y, x)") && m.includes("A (3, 4) → A′ (−4, 3)") && m.includes("B (−1, 1) → B′ (−1, −1)") && m.includes("C (3, 1) → C′ (−1, 3)"), "turn: the rule and the table: " + m);
    ok(m.includes("Lengths stay the same: A′B′ = AB = 5, B′C′ = BC = 4, C′A′ = CA = 3"), "every length stays the same");
    ok(await cnt(".pl-dot.img") === 3 && await p.$$eval(".mt-plane .pl-lab.img", (l) => l.map((e) => e.textContent).join()) === "A′,B′,C′" && await cnt(".pl-img") === 1, "the images: A′, B′, C′ and their triangle, in lilac");
    await press(p, "Slide"); await p.waitForTimeout(500);
    ok(await p.$$eval(".mt-plane .pl-slide .mt-sv", (l) => l.map((e) => e.textContent).join()) === "3 right,2 down" && (await moves()).includes("A (3, 4) → A′ (6, 2)"), "slide: 3 right and 2 down: " + await moves());
    for (let i = 0; i < 5; i++) await p.click(".mt-plane .pl-slide .mt-step:first-child .mt-sb:last-of-type");
    await p.waitForTimeout(600); m = await moves();
    ok(m.includes("Translation 8 right and 2 down (x, y) → (x + 8, y − 2)") && m.includes("B (−1, 1) → B′ (7, −1)") && m.includes("Part of the image is off the grid: only the images on the grid can be kept."), "8 right: A′ and C′ run off the grid: " + m);
    ok(await cnt(".pl-map .off") === 2, "the off-grid images are struck through in the table");
    await press(p, "Keep as new pins"); await p.waitForTimeout(300);
    ok(await pins(p) === "ABCD" && await big(p) === "D (7, −1)" && /not kept/.test(await p.$eval(".mt-plane .mt-note", (e) => e.textContent)) && await cnt(".pl-dot.img") === 0, "Keep: B′ becomes pin D, picked; the move is put away");
    await press(p, "Flip over y"); await press(p, "Keep as new pins"); await p.waitForTimeout(300);
    ok(await pins(p) === "ABCDE" && await big(p) === "E (−7, −1)", "flip D over the y-axis and keep it: pin E (−7, −1)");
    await p.screenshot({ path: OUT + "/plane-moves.png" });
}
{   // reduced motion: no glide, nothing animates
    const p = await open({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" }, "calm");
    const b = await (await p.$(".mt-plane .pl-svg")).boundingBox(), k = b.width / 330;
    await p.mouse.click(b.x + (-6 + 11) * 15 * k, b.y + (11 - 1) * 15 * k); await p.waitForTimeout(30);
    ok(await p.$eval(".mt-plane .pl-dot[data-pin=B]", (e) => getComputedStyle(e).animationName) === "none", "reduced motion: a new pin appears without popping");
    await press(p, "Turn 90°"); await p.waitForTimeout(30);
    ok(await p.$$eval(".mt-plane .pl-dot.img", (l) => l.map((e) => +e.getAttribute("cx")).join()) === [(-4 + 11) * 15, (-1 + 11) * 15].join(), "reduced motion: the images are there at once");
    await press(p, "Turn 90°"); await press(p, "Unpick all"); await tap(p, 3, 4);
    await p.click(".mt-plane .pl-fb[data-f='o']"); await p.waitForTimeout(50);
    ok(await p.$$eval(".mt-plane .pl-sq", (l) => l.every((e) => getComputedStyle(e).animationName === "none")), "reduced motion: the squares appear without growing");
}
await browser.close();
assert.deepEqual(errs, [], "page errors");
console.log("plane e2e passed (" + n + " checks)");

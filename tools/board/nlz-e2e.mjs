// Number line zoom (js/nlzPanel.js) in a real browser: the demo board (the Remote layout) (nothing saved, no student names).
// Switch the panel on, tap the line, tap a landmark, zoom in, play Find it, and check what the side says against
// answers worked by hand. node tools/board/nlz-e2e.mjs <shots>   Needs the repo served at 127.0.0.1:5000.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium, devices } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS " + m); };
async function open(ctxOpts, tag) {
    const p = await (await browser.newContext(ctxOpts)).newPage(); p.on("pageerror", (e) => errs.push(tag + ": " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|firestore|firebase/i.test(m.text())) errs.push(tag + " console: " + m.text().slice(0, 160)); });
    await p.goto("http://127.0.0.1:5000/demo.html"); await p.waitForSelector(".psw[data-k=nlz]", { timeout: 20000 }); await p.waitForTimeout(800);
    await p.click(".psw[data-k=nlz]"); await p.waitForSelector(".mt-nlz .nz-svg", { timeout: 10000 }); await p.waitForTimeout(500);
    return p;
}
/* The view as the line says it ("Number line from 0 to 10, small ticks every 0.1"), so a tap can land on any value. */
const num = (t) => +t.replace("−", "-");
const view = async (p) => { const m = (await p.$eval(".mt-nlz .nz-svg", (e) => e.getAttribute("aria-label"))).match(/from (\S+) to (\S+), small ticks every (\d+(?:\.\d+)?)/); return { A: num(m[1]), B: num(m[2]), m: +m[3] }; };
const xAt = async (p, v) => { const w = await view(p), b = await (await p.$(".mt-nlz .nz-svg")).boundingBox(), k = b.width / 360; return { x: Math.round(b.x + (20 + (v - w.A) / (w.B - w.A) * 320) * k), y: Math.round(b.y + 116 * k) }; };   // whole pixels, as a real tap arrives (the phone Remote shows the board small: a pixel is about 0.09 there)
const tap = async (p, v, wait = 250) => { const q = await xAt(p, v); await p.mouse.click(q.x, q.y); await p.waitForTimeout(wait); };
const land = async (p, id) => { const b = await (await p.$(".mt-nlz .nz-land[data-lm='" + id + "'] .nz-hit")).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(250); };
const big = (p) => p.$eval(".mt-nlz .pl-big", (e) => e.textContent.trim());
const facts = (p) => p.$eval(".mt-nlz .pl-facts", (e) => [...e.children].map((c) => c.textContent.trim()).join(" | "));
const press = async (p, label) => { await p.click(".mt-nlz .mt-b:has-text('" + label + "')"); await p.waitForTimeout(250); };
const labels = (p) => p.$$eval(".mt-nlz .nz-tl", (l) => l.map((e) => e.textContent).join(","));
const pins = (p) => p.$$eval(".mt-nlz .nz-dot[data-pin]", (l) => l.map((e) => e.dataset.pin).sort().join(""));
const lands = (p) => p.$$eval(".mt-nlz .nz-land", (l) => l.map((e) => e.dataset.lm).sort().join(","));
const cnt = (p, sel) => p.$$eval(".mt-nlz " + sel, (l) => l.length);
{
    const p = await open({ viewport: { width: 1366, height: 768 } }, "chromebook");
    ok(await big(p) === "Tap the line" && await labels(p) === "0,1,2,3,4,5,6,7,8,9,10", "opens on 0 to 10, nothing on it");
    ok((await p.$eval(".mt-nlz .nz-scale", (e) => e.textContent)) === "small tick = 0.1", "it says what a small tick is");
    ok(await lands(p) === "f11/9r,pi,r10,r16,r2,r3,r30,r5,r50", "the 8th grade landmarks in view (−√5 and −π are off to the left): " + await lands(p));
    await tap(p, 3.7);
    ok(await big(p) === "A = 3.7" && await pins(p) === "A", "a tap drops pin A at 3.7");
    let f = await facts(p);   // 37/10 has nothing to cancel; 3.7² = 13.69; √16 = 4 is 0.3 away, nearer than √10 ≈ 3.16
    ok(f.includes("As a fraction | 3.7 = 37/10 = 3 7/10") && f.includes("Between | 3 < 3.7 < 4") && f.includes("Squared | 3.7² = 13.69") && f.includes("Landmark | √16 (= 4), 0.3 away"), "one pin: fraction, between, squared, nearest landmark: " + f);
    await tap(p, 1.2); f = await facts(p);
    ok(await big(p) === "A = 3.7 to B = 1.2" && f.includes("3.7 > 1.2: A is farther right") && f.includes("|1.2 − 3.7| = |−2.5| = 2.5"), "two pins: greater and distance: " + f);
    await p.click(".mt-nlz .pl-fb[data-f='dist']"); await p.waitForTimeout(200);
    ok(await cnt(p, ".nz-br.d.on") === 1 && (await p.$eval(".mt-nlz .nz-bl", (e) => e.textContent)) === "2.5", "tap Distance: the bracket over the line, 2.5");
    await p.screenshot({ path: OUT + "/nlz-two-1366.png" });
    await land(p, "r30"); f = await facts(p);   // 5² = 25 < 30 < 36; 5.4² = 29.16 < 30 < 30.25 = 5.5²
    ok(await big(p) === "√30 ≈ 5.4772", "tap the name √30: " + await big(p));
    ok(f.includes("No: 30 is not a perfect square, so √30 is irrational.") && f.includes("Whole numbers | 5 < √30 < 6") && f.includes("Tenths | 5.4 < √30 < 5.5because 5.4² = 29.16 < 30 < 30.25 = 5.5²") && f.endsWith("Zoom in ×10 to squeeze it between hundredths."), "the squeeze, the newest step with its reason: " + f);
    ok(!f.includes("5 < √30 < 6because"), "the earlier step keeps just its one line");
    ok(await cnt(p, ".nz-br.d") === 0 && await cnt(p, ".nz-land.on[data-lm=r30]") === 1 && await cnt(p, ".nz-band.l") === 1, "the landmark lit and its squeeze shaded; the pins' bracket put away");
    const bIn = ".mt-nlz .mt-b:has-text('Zoom in ×10')";
    ok((await p.$eval(bIn, (e) => e.getAttribute("aria-label"))) === "Zoom in ×10 around √30", "Zoom in names what it zooms around");
    await p.click(bIn); await p.waitForTimeout(60);
    { const first = (await labels(p)).split(",")[0]; ok(first !== "0" && first !== "5", "the line glides in (first label part-way at 60 ms: " + first + ")"); }
    await p.waitForTimeout(700); f = await facts(p);   // 5.47² = 29.9209 < 30 < 30.0304 = 5.48²
    ok(await labels(p) === "5,5.1,5.2,5.3,5.4,5.5,5.6,5.7,5.8,5.9,6" && (await p.$eval(".mt-nlz .nz-scale", (e) => e.textContent)) === "small tick = 0.01", "zoomed ×10: 5 to 6, small ticks of 0.01");
    ok(f.includes("Hundredths | 5.47 < √30 < 5.48because 5.47² = 29.9209 < 30 < 30.0304 = 5.48²") && f.includes("Tenths | 5.4 < √30 < 5.5 |"), "one step closer: hundredths, with the reason: " + f);
    await p.click(bIn); await p.waitForTimeout(800); f = await facts(p);   // 5.477² = 29.997529 < 30 < 30.008484 = 5.478²
    ok(await labels(p) === "5.43,5.44,5.45,5.46,5.47,5.48,5.49,5.5,5.51,5.52,5.53", "zoomed again around √30: 5.43 to 5.53");
    ok(f.includes("Thousandths | 5.477 < √30 < 5.478because 5.477² = 29.997529 < 30 < 30.008484 = 5.478²") && f.endsWith("Zoom in ×10 to squeeze it between ten-thousandths."), "thousandths: " + f);
    ok((await p.$eval(".mt-nlz .nz-off", (e) => e.textContent)) === "◀ A, B", "the pins off to the left are named at the edge");
    await p.waitForTimeout(900);
    ok(await big(p) === "√30 ≈ 5.4772" && (await view(p)).A === 5.43, "after the save comes back the landmark and the zoom stay");
    { const r = await p.evaluate(() => { const c = document.querySelector(".card.tool-nlz").getBoundingClientRect(), m = document.querySelector(".mt-nlz .mt-main").getBoundingClientRect(), s = document.querySelector(".mt-nlz .mt-side"); return { c: c.bottom, m: m.bottom, s: s.getBoundingClientRect().bottom, mh: s.style.maxHeight }; });
      ok(r.mh !== "" && r.s <= r.m + 1 && r.s <= r.c + 1, "the long side scrolls inside the panel; the panel stays the height of the line: " + JSON.stringify(r)); }
    await p.screenshot({ path: OUT + "/nlz-r30-zoom-1366.png" });
    await press(p, "Unpick all"); await tap(p, 5.477); f = await facts(p);   // |5.477 − 5.4772255…| = 0.000225… ≈ 0.0002
    ok(await big(p) === "C = 5.477" && f.includes("5.477 = 5477/1000 = 5 477/1000") && f.includes("5.477² = 29.997529") && f.includes("Landmark | √30 (≈ 5.4772), about 0.0002 away"), "a pin at 5.477, a thousandth from √30: " + f);
    await press(p, "Home");  await p.waitForTimeout(600);
    ok(await labels(p) === "0,1,2,3,4,5,6,7,8,9,10" && await pins(p) === "ABC", "Home: back to 0 to 10, every pin there");
    await press(p, "◀"); await p.waitForTimeout(600);
    ok((await labels(p)).startsWith("−5,−4") && (await lands(p)).includes("-r5"), "◀ moves the line left half a view: −5 to 5, −√5 in view");
    await press(p, "7th"); await p.waitForTimeout(600);
    ok(await lands(p) === "f-11/4,f-3/2,f1/3,f1/6,f2/3,f3/2,f5/8", "7th grade landmarks: fractions and their decimals: " + await lands(p));
    await land(p, "f-11/4"); f = await facts(p);
    ok(await big(p) === "−2 3/4 = −2.75" && f.includes("11 ÷ 4 = 2.75: the division ends, so the decimal ends. So −2 3/4 = −2.75.") && f.includes("Tenths | −2.8 < −2 3/4 < −2.7"), "−2 3/4 by long division, between −2.8 and −2.7: " + f);
    await p.click(bIn); await p.waitForTimeout(800); f = await facts(p);
    { const w = await view(p); ok(f.endsWith("Hundredths | −2 3/4 = −2.75 exactly: it lands on a tick") && w.m === 0.01 && w.A < -2.75 && w.B > -2.75, "zoom in: it lands right on a tick, so the ladder stops: " + f + " " + JSON.stringify(w)); }
    await press(p, "Off"); await p.waitForTimeout(300);
    ok(await cnt(p, ".nz-land") === 0, "Landmarks off: none drawn");
    await press(p, "8th"); await p.waitForTimeout(300);
    /* Find it */
    await press(p, "Find it");
    const first = await big(p);
    ok(/^Tap (−?)(√\d+|π)$/.test(first) && await cnt(p, ".nz-dot[data-pin]") === 0, "Find it names a number at once and hides the pins: " + first);
    await press(p, "Next number"); await p.waitForTimeout(600);
    const goal = (await big(p)).match(/^Tap (−?)(√(\d+)|π)$/); ok(!!goal && goal[0] !== first, "Next number names a different one: " + await big(p));
    const tv = (goal[1] ? -1 : 1) * (goal[3] ? Math.sqrt(+goal[3]) : Math.PI), w = await view(p);
    ok(tv > w.A && tv < w.B, "the number is in view: " + tv.toFixed(4) + " in " + w.A + " to " + w.B);
    const miss = tv + 3 * w.m < w.B ? tv + 3 * w.m : tv - 3 * w.m;
    await tap(p, miss); f = await facts(p);
    ok((await big(p)).startsWith("Tap ") && /Off by \| about 0\.[23]\d*/.test(f) && f.includes("Hint |"), "a miss: how far, and a hint: " + f);
    await tap(p, tv); f = await facts(p);
    ok((await big(p)).startsWith("Found it: ") && f.includes("within one small tick") && (await p.$eval(".mt-nlz .pl-count", (e) => e.textContent)) === "Class found 1 number", "a hit: found, and the class count goes up: " + f);
    await press(p, "Reset count"); ok(await p.$eval(".mt-nlz .pl-count", (e) => e.textContent) === "", "Reset count");
    await press(p, "Explore"); await p.waitForTimeout(300);
    ok(await big(p) === "C = 5.477", "back to Explore: pin C is still picked");
    await press(p, "Clear the line");
    ok(await cnt(p, ".mt-b:has-text('Tap again to clear')") === 1 && await big(p) === "C = 5.477", "Clear the line asks for a second tap first");
    await press(p, "Tap again to clear"); await press(p, "Home"); await p.waitForTimeout(600);
    ok(await cnt(p, ".nz-dot[data-pin]") === 0 && await big(p) === "Tap the line", "the second tap clears the line");
    { const at = async (v) => tap(p, v, 60);   // quick taps show at once, then one save
      await at(2); await at(4.5); ok(await pins(p) === "AB", "quick taps show at once"); await at(7.3);
      ok(await big(p) === "B = 4.5 to C = 7.3" && (await pins(p)) === "ABC", "the third quick tap shows at once (a third pick lets go of the first): " + await big(p));
      await p.waitForTimeout(1000);
      ok(await pins(p) === "ABC" && await big(p) === "B = 4.5 to C = 7.3", "after the one save it stays put: " + await big(p)); }
    await p.evaluate(() => { window.__slideKeys = 0; document.addEventListener("keydown", (e) => { if (/Arrow| /.test(e.key)) window.__slideKeys++; }); });
    await press(p, "Unpick all");
    await p.focus(".mt-nlz .nz-svg"); for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowRight"); await p.keyboard.press("Shift+ArrowRight"); await p.waitForTimeout(150);
    ok(await cnt(p, ".pl-cur") === 1 && await pins(p) === "ABC", "arrow keys move a ring, nothing placed yet");
    await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    ok(await big(p) === "D = 8.6" && (await p.evaluate(() => window.__slideKeys)) === 0, "Enter drops pin D at the ring: from the last tap 7.3, 3 small ticks and 1 step (Shift) is 8.6; no slide keys: " + await big(p));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll on a Chromebook");
    await p.click("#boardBtn"); await p.waitForTimeout(1200);
    ok(await pins(p) === "ABCD" && await big(p) === "D = 8.6", "the board view shows the same line");
    await land(p, "r30"); await p.click(bIn); await p.waitForTimeout(800);
    { const r = await p.evaluate(() => { const c = document.querySelector(".card.tool-nlz").getBoundingClientRect(), s = document.querySelector(".mt-nlz .mt-side").getBoundingClientRect(); return { c: c.bottom, s: s.bottom }; });
      ok(r.s <= r.c + 1, "the side fits inside the panel on the board"); }
    await p.screenshot({ path: OUT + "/nlz-board.png" });
}
{   // a phone Remote: the line on top, the side under it
    const p = await open({ ...devices["iPhone 13"] }, "phone");
    await tap(p, 6.5); await tap(p, 2);
    ok(await big(p) === "A = 6.5 to B = 2" && (await facts(p)).includes("|2 − 6.5| = |−4.5| = 4.5"), "phone Remote: taps work " + await facts(p));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll on a phone");
    await p.screenshot({ path: OUT + "/nlz-phone.png" });
}
{   // a light panel: the colours change with it
    const p = await open({ viewport: { width: 1366, height: 768 } }, "light");
    await p.evaluate(() => import("/js/panelStyle.js?v=3").then((m) => m.applySty(document.querySelector(".card.tool-nlz"), { c: "paper", f: "glass", r: "soft", o: 55 })));
    await p.waitForTimeout(200);
    ok(await p.$eval(".mt-nlz .nz-lab.land", (e) => getComputedStyle(e).fill) === "rgb(11, 127, 114)", "light panel: the landmarks turn deep teal");
}
{   // reduced motion: no glide, nothing pops
    const p = await open({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" }, "calm");
    await tap(p, 3, 30);
    ok(await p.$eval(".mt-nlz .nz-dot[data-pin=A]", (e) => getComputedStyle(e).animationName) === "none", "reduced motion: a new pin appears without popping");
    await p.click(".mt-nlz .mt-b:has-text('Zoom in ×10')"); await p.waitForTimeout(40);
    ok(await labels(p) === "2.5,2.6,2.7,2.8,2.9,3,3.1,3.2,3.3,3.4,3.5", "reduced motion: the zoom is there at once, around the pin at 3");
}
await browser.close();
assert.deepEqual(errs, [], "page errors");
console.log("number line zoom e2e passed (" + n + " checks)");

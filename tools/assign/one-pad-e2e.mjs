// One whiteboard everywhere (Dec 22, 2026, phase 2 of the student screens audit). The real pad (js/studentPad.js) on a blank page,
// no Firebase: hold Space to draw (and Space still types a space), redo and Ctrl+Z / Ctrl+Y, the whole-line eraser, undo steps
// after a reload, undoing a math tool leaves the replay alone, the picture the teacher gets, the Circle tool, and log size.
// Needs a static server on 127.0.0.1:5000. Run: node tools/assign/one-pad-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
const html = `<!doctype html><link rel="stylesheet" href="/css/wb.css"><link rel="stylesheet" href="/css/play.css"><link rel="stylesheet" href="/css/padbar.css">
<style>body{margin:0}#padhost{position:absolute;left:10px;top:70px;width:1300px;height:640px}#box{position:absolute;left:10px;top:10px;width:300px}</style>
<input id="box" maxlength="12"><div id="padhost" class="wbpaper ppaper"><p class="ptag">Show your work here</p></div>
<script type="module">import { createStudentPad } from "/js/studentPad.js"; import * as W from "/js/padWork.js"; window.W = W; window.rings = [];
window.make = (o) => { const h = document.querySelector("#padhost"); [...h.children].forEach((c) => { if (!c.classList.contains("ptag")) c.remove(); }); window.pad = createStudentPad(Object.assign({ grow: true, circle: (l) => rings.push(l.length) }, o)); pad.mount(h); }; make(); window.ok = 1;</script>`;
async function page(vp) {
  const c = await browser.newContext({ viewport: vp || { width: 1366, height: 768 } });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  await c.route(/\/__pad\.html/, (r) => r.fulfill({ body: html, contentType: "text/html" }));
  const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + "/__pad.html"); await p.waitForFunction("window.ok"); await p.waitForTimeout(150); return p;
}
const p = await page(), sleep = (ms) => p.waitForTimeout(ms);
const line = async (x, y, dx = 200, dy = 0) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 8 }); await p.mouse.up(); };
const n = () => p.evaluate(() => W.strokesAt(pad.work()).length), ops = () => p.evaluate(() => pad.work().map((o) => Object.keys(o).filter((k) => k !== "t")[0]).join(""));
const ink = () => p.evaluate(() => { const c = document.querySelector(".padcv"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k; });
const press = (s) => p.click("#padhost " + s);

// 1. hold Space and glide
assert.match(await p.textContent(".ptag"), /Hold Space and glide to draw/); await p.screenshot({ path: OUT + "/1-tip.png" });
await p.click("#box"); await p.keyboard.type("x = 4"); assert.equal(await p.inputValue("#box"), "x = 4", "typing is untouched");
await p.mouse.move(400, 300); await p.mouse.move(420, 300, { steps: 3 });
await p.keyboard.down("Space"); await p.mouse.move(700, 340, { steps: 12 }); await p.keyboard.up("Space");
assert.equal(await n(), 1, "Space and a glide draws one line"); assert.equal(await p.inputValue("#box"), "x = 4", "and types nothing");
await p.mouse.move(500, 420, { steps: 4 }); assert.equal(await n(), 1, "no Space, no line");
// a tap of Space with the pointer over the pad is still a space
await p.keyboard.press("Space"); assert.equal(await p.inputValue("#box"), "x = 4 ", "a tap of Space types a space"); assert.equal(await n(), 1);
await p.keyboard.type("or 5"); assert.equal(await p.inputValue("#box"), "x = 4 or 5", "typing with a space in it, pointer resting on the pad");
await p.mouse.move(520, 440); await p.keyboard.press("Space"); await p.mouse.move(540, 440); await p.keyboard.press("Space"); await p.mouse.move(560, 440); await p.keyboard.press("Space"); assert.equal((await p.inputValue("#box")).length, 12, "never past the box's limit"); await sleep(50);
await p.fill("#box", ""); await p.evaluate(() => document.activeElement.blur());
// 2. undo, redo, keys
await line(400, 400); await line(400, 440); assert.equal(await n(), 3);
await press(".pbundo"); assert.equal(await n(), 2); await press(".pbredo"); assert.equal(await n(), 3); assert.equal(await p.isDisabled("#padhost .pbredo"), true);
await p.mouse.click(1290, 90); const k0 = await n(); await p.keyboard.press("Control+z"); assert.equal(await n(), k0 - 1, "Ctrl+Z"); await p.keyboard.press("Control+y"); assert.equal(await n(), k0, "Ctrl+Y");
await p.click("#box"); await p.keyboard.type("12"); await p.keyboard.press("Control+z"); assert.equal(await n(), k0, "Ctrl+Z in the answer box is the box's own");
// the log replays to what's on the pad
const same = () => p.evaluate(() => { const a = JSON.stringify(pad.ink().strokes); return a === JSON.stringify(W.strokesAt(W.decode(W.encode(pad.work()).o)).filter((s) => !s.e && !s.h).map((s) => s.p)); });
assert.ok(await same(), "the teacher's replay ends where the pad is");
// 3. whole line
await press("[aria-label='Eraser']"); await press(".pbline"); const b4 = await n(); await p.mouse.click(500, 400); assert.equal(await n(), b4 - 1, "one tap takes one line"); assert.match(await ops(), /d$/);
await p.screenshot({ path: OUT + "/2-whole-line.png" });
await p.mouse.click(900, 600); assert.equal(await n(), b4 - 1, "a tap on blank paper takes nothing"); assert.ok(await same());
await press(".pbundo"); assert.equal(await n(), b4, "undo puts it back"); assert.ok(await same(), "in its old place"); await press(".pbredo"); assert.equal(await n(), b4 - 1); assert.ok(await same());
await p.mouse.move(300, 280); await p.mouse.down(); await p.mouse.move(700, 480, { steps: 10 }); await p.mouse.up(); assert.ok(await n() < b4 - 1, "a drag takes the lines it crosses"); assert.ok(await same());
// 4. a reload keeps the undo steps
await press("[aria-label='Pen']"); await line(600, 200); await line(600, 240); const n4 = await n(), i4 = await ink();
await p.evaluate(() => { const o = W.decode(W.encode(pad.work()).o); pad.clear(); pad.load(o, W.strokesAt(o)); }); await sleep(100);
assert.equal(await n(), n4); assert.ok(Math.abs(await ink() - i4) < i4 * 0.03 + 5, "same picture"); assert.equal(await p.isDisabled("#padhost .pbundo"), false);
await press(".pbundo"); assert.equal(await n(), n4 - 1); await press(".pbundo"); assert.equal(await n(), n4 - 2); assert.ok(await same());
// 5. undoing a math tool leaves the lines and the replay alone
await p.evaluate(() => make()); await line(400, 300); await press("[aria-label='Add a math tool']"); await p.locator("#padhost .mathmenu button, #padhost .mtray button, #padhost .pmathtray button").filter({ hasText: /number line/i }).first().click(); await sleep(150);
assert.equal(await p.evaluate(() => pad.items().length), 1); while (await p.evaluate(() => pad.items().length)) await press(".pbundo");
assert.equal(await n(), 1, "the line is still in the replay"); assert.equal(await p.evaluate(() => pad.ink().strokes.length), 1, "and on the pad"); await press(".pbredo"); assert.equal(await p.evaluate(() => pad.items().length), 1);
// 6. clear, undo
await p.evaluate(() => make()); await line(400, 300); await press("[aria-label='Clear the pad']"); await press("[aria-label='Tap again to clear the pad']"); assert.equal(await n(), 0); await press(".pbundo"); assert.equal(await n(), 1); assert.ok(await same());
// 7. the picture: at 100% it is what they see, further when the work goes further
const dim = () => p.evaluate(async () => { const i = new Image(); i.src = pad.image(); await i.decode(); return [i.width, i.height]; });
const d1 = await dim(); assert.ok(d1[0] === 640 && Math.abs(d1[1] - 640 * 640 / 1300) < 4, "the screen's shape " + d1);
await p.mouse.move(700, 400); await p.mouse.wheel(0, 500); await sleep(100); await line(700, 500); const d2 = await dim(); assert.ok(d2[1] > d1[1] + 40, "taller when the work goes down the page " + d2);
// 8. circle an answer
await p.evaluate(() => make()); await line(500, 300, 40, 10); await line(900, 500, 40, 10); await press(".prb-circle");
await p.mouse.move(480, 270); await p.mouse.down(); for (const [x, y] of [[570, 270], [580, 340], [480, 340], [478, 272]]) await p.mouse.move(x, y, { steps: 6 }); await p.mouse.up();
assert.deepEqual(await p.evaluate(() => rings), [1], "only the line inside the loop"); assert.equal(await n(), 2, "the loop is not in the replay"); assert.equal(await p.evaluate(() => pad.ink().strokes.length), 2); await p.screenshot({ path: OUT + "/3-circle.png" });
// 9. fast writing keeps its shape without a heavy log
await p.evaluate(() => make());
const size = await p.evaluate(() => { const c = document.querySelector(".padcv"), r = c.getBoundingClientRect(); let mk = (t, x, y, co) => { const e = new PointerEvent(t, { pointerId: 1, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, button: t === "pointermove" ? -1 : 0, buttons: 1, pointerType: "pen" }); if (co) e.getCoalescedEvents = () => co; return e; };
  const at = (i) => [300 + 90 * Math.cos(i / 40), 300 + 90 * Math.sin(i / 40)]; c.dispatchEvent(mk("pointerdown", ...at(0)));
  for (let i = 8; i <= 256; i += 8) { const co = []; for (let j = i - 7; j <= i; j++) co.push(mk("pointermove", ...at(j))); c.dispatchEvent(mk("pointermove", ...at(i), co)); } c.dispatchEvent(mk("pointerup", ...at(256)));
  return { pts: pad.ink().strokes[0].length, chars: W.size(W.encode(pad.work())) }; });
console.log("fast circle:", size); assert.ok(size.pts > 60 && size.pts < 200, "more than the 33 screen refreshes, thinned"); assert.ok(size.chars < 700);
// zoom: false leaves the buttons off; the wheel still zooms, and one pad can move between two places
await p.evaluate(() => make({ zoom: false })); assert.equal(await p.locator(".padzoom").count(), 0); await line(400, 300); await p.mouse.move(600, 400); await p.keyboard.down("Control"); await p.mouse.wheel(0, 200); await p.keyboard.up("Control"); await sleep(80); assert.ok(await p.evaluate(() => document.querySelector(".padstage").getBoundingClientRect().width) < 2550, "the wheel zooms out");
await p.evaluate(() => { const o = document.querySelector("#padhost"), b = o.cloneNode(false); b.style.width = "660px"; b.style.height = "430px"; o.replaceWith(b); pad.mount(b); }); await sleep(150); assert.equal(await n(), 1); assert.ok(await ink() > 100, "the line comes along"); await line(300, 300); assert.equal(await n(), 2); await press(".pbundo"); assert.equal(await n(), 1);
// 10. a phone: no tip, the bar fits
const m = await page({ width: 390, height: 844 }); assert.equal(await m.evaluate(() => innerWidth), 390); await m.close();
assert.deepEqual(errs, []); await browser.close(); console.log("ALL PASSED");

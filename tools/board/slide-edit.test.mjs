// Change a slide's words right on the board (Dec 1, Eddie: "is there a way to make it where I can edit the text on the main slides").
// Tap the words in a block, type, Done saves for that lesson only; Cancel / Escape put them back; Undo takes a save back;
// keys typed stay in the words (Space and the arrows never move the board). Demo week, nothing saved.
// node tools/board/slide-edit.test.mjs <shots>   (serve the repo on 127.0.0.1:5000 first)
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } }), p = await ctx.newPage();
p.on("pageerror", (e) => errs.push(e.message));
// FB_DIR: a folder holding firebase-app.js, -auth.js, -firestore.js (npm pack firebase), for machines that cannot reach gstatic
if (process.env.FB_DIR) await ctx.route(/gstatic\.com\/firebasejs\//, (r) => r.fulfill({ path: process.env.FB_DIR + "/" + r.request().url().split("/").pop(), contentType: "text/javascript" }));
await p.goto("http://127.0.0.1:5000/studio.html?demo#slides"); await p.waitForSelector("#slFilm .sfsel");
await p.click("text=From my plan"); await p.waitForTimeout(900);
await p.click("#slFilm .sflist .sfi >> nth=0 >> .sft"); await p.waitForTimeout(300);   // the Today slide
await p.click(".slteach"); await p.waitForSelector(".spot:not([hidden]) .spnext"); await p.waitForTimeout(1500);
const blocks = await p.$$eval('#screenHost .sle[data-ed="1"]', (x) => x.map((n) => n.textContent.trim()));
assert.ok(blocks.length >= 5, "the Today slide's word blocks can be typed in: " + blocks.length);
assert.equal(await p.$$eval("#screenHost .sle", (x) => x.filter((n) => n.querySelector(".sltmh") && n.dataset.ed).length), 0, "the timer block is not a text box");
const agenda = '#screenHost .sle[data-ed="1"]:has(.slglh:text-is("Agenda"))';
const words = () => p.$eval(agenda + " .sltxi", (e) => e.innerText.trim());
const count = () => p.$eval(".spcount b", (e) => e.textContent);
const before = await words(), c0 = await count();
// tap, type, Done
await p.click(agenda + " .sltxi"); await p.waitForSelector(".sledbar");
assert.equal(await p.$eval(agenda, (e) => e.classList.contains("sleding")), true, "the block lights up while typing");
assert.match(await p.textContent(".sledbar"), /only/, "the bar says the change is for this lesson only");
await p.keyboard.press("Control+A"); await p.keyboard.type("Quiz corrections then Review Game");
await p.keyboard.press("ArrowLeft"); await p.keyboard.press("Space"); await p.keyboard.press("Backspace");
assert.equal(await count(), c0, "arrows and Space typed in the words never move the board");
await p.screenshot({ path: OUT + "/slide-edit-typing.png" });
await p.click(".sledbar .sledok"); await p.waitForTimeout(600);
assert.equal(await words(), "Quiz corrections then Review Game", "Done keeps the words");
assert.match(await p.textContent(".slednote"), /Saved for \w+day, .+ only/);
assert.equal(await p.evaluate(() => !!document.querySelector(".sledbar")), false, "the bar goes away");
await p.screenshot({ path: OUT + "/slide-edit-saved.png" });
// Undo takes it back
await p.click(".slednote button"); await p.waitForTimeout(600);
assert.equal(await words(), before, "Undo puts the plan's words back");
// Escape and Cancel put the words back
await p.click(agenda + " .sltxi"); await p.waitForSelector(".sledbar"); await p.keyboard.type(" XYZ"); await p.keyboard.press("Escape"); await p.waitForTimeout(400);
assert.equal(await words(), before, "Escape puts the words back");
await p.click(agenda + " .sltxi"); await p.waitForSelector(".sledbar"); await p.keyboard.type(" XYZ"); await p.click(".sledbar .sledno"); await p.waitForTimeout(400);
assert.equal(await words(), before, "Cancel puts the words back");
// a tap somewhere else saves (the teacher walks away from the words)
await p.click(agenda + " .sltxi"); await p.waitForSelector(".sledbar"); await p.keyboard.press("Control+A"); await p.keyboard.type("Review Game");
await p.mouse.click(400, 1000); await p.waitForTimeout(700);
assert.equal(await words(), "Review Game", "tapping away saves");
// Draw mode: a tap on the words draws, never types
await p.click('.spm[data-m="draw"]'); await p.waitForTimeout(200);
await p.mouse.click(...(await p.$eval(agenda + " .sltxi", (e) => { const r = e.getBoundingClientRect(); return [r.x + 20, r.y + 10]; }))); await p.waitForTimeout(300);
assert.equal(await p.evaluate(() => !!document.querySelector(".sledbar")), false, "drawing never opens typing");
await p.click('.spm[data-m="click"]'); await p.waitForTimeout(200);
// the saved words are in the lesson's own slides, so the Slides side shows them too
await p.click(".spback"); await p.waitForTimeout(300); await p.click('button[data-mode="slides"]'); await p.waitForTimeout(1200);
assert.match(await p.$eval("#slFilm .sflist .sfi", (e) => e.textContent + (e.querySelector(".sl") ? e.querySelector(".sl").textContent : "")), /Review Game/, "Slides shows the change");
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("slide-edit: all checks passed");

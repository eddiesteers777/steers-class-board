// Arcade board games (Dec 17 2026, Phases 2 and 3; js/hubBoards.js): Block Drop, Number Merge and Safe Grid in the
// Student Hub's Arcade, played with Slope Golf, Balance Bridge or a Fact Blitz set. Runs the sample page (hub.html?demo,
// no server, nothing leaves the browser; its pretend save follows the server's rules) in Chromium: the picker, three
// tries a question, a move per right answer and the perk on the 1st try, keys, buttons and swipes, the board kept in
// this browser, 12 questions making one round, board rounds going out in the Arcade's one save (Phase 3) with the
// right XP and the board's best, Classic opening the games as they are, and phone and Chromebook sizes.
// node tools/hub/board-games-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as K from "../../functions-hub/core.js";
import { makeHub } from "../../functions-hub/hub.js";
import { fakeStore, UID, seed } from "./fixture.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || "";
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch(), errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(viewport, seedPend) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1 });
    const page = await ctx.newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    page.on("pageerror", (e) => errs.push(e.message));
    if (seedPend) await page.addInitScript((p) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); Object.keys(p).forEach((k) => localStorage.setItem(k, JSON.stringify(p[k]))); } }, seedPend);
    await page.goto(BASE + "/hub.html?demo&view=arcade");
    await page.waitForSelector(".ar-cab-drop");
    return { ctx, page };
}
const shot = async (page, name, full) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + ".png"), fullPage: !!full }); };
/** XP can open a new character piece: its card comes up on the hub page; Escape closes it, like a student would. */
async function closeCards(page) { for (let k = 0; k < 5 && await page.locator(".cel").count(); k++) { await page.keyboard.press("Escape"); await sleep(150); } }
const xpPill = async (page) => +((await page.textContent(".hb-pill.xp")) || "").replace(/[^\d]/g, "");
const pendOf = (page, nm) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), "anchorboard-hub-arcade:demo:" + nm);
const store = (page, suffix) => page.evaluate((sfx) => { const k = Object.keys(localStorage).find((x) => x.endsWith(sfx)); return k ? { k, v: JSON.parse(localStorage.getItem(k)) } : null; }, suffix);
/** The answer to the question on screen, worked out from the board kept in this browser and the games' own rules. */
const answerNow = (page, m, p) => page.evaluate(async ({ m, p }) => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(":board:" + m)), s = JSON.parse(localStorage.getItem(k));
    const A = await import("/js/arcadeCore.js?v=4"), F = await import("/js/factCore.js?v=3");
    const i = s.n, rand = A.rng(s.seed + i * 7919);
    if (p === "golf") return A.golfAnswer(A.golfHole(i % 9, rand));
    if (p === "bridge") { const e = A.bridgeEq(i % 9, rand); return { x: e.x, eq: A.sideText(e.L) + " = " + A.sideText(e.R) }; }
    const f = F.deck(p, 12, s.seed, 200)[i % 200];
    return { a: F.answerOf(f), shown: F.showFact(f).replace(/-(?=\d)/g, "−") };
}, { m, p });
async function typeNum(page, v) { const t = String(v); if (t.startsWith("-")) await page.keyboard.press("-"); for (const d of t.replace("-", "")) await page.keyboard.press(d); }
const qNum = async (page) => +(/Question (\d+)/.exec(await page.textContent(".bd-qhead")) || [0, -1])[1];
const cells = (page, sel) => page.locator(".bd-dgrid i" + sel).count();
async function pick(page, practice, mode) {
    await page.click(".bd-pill:has-text('" + practice + "')");
    await page.click(".bd-mode:has-text('" + mode + "')");
}
async function factRight(page, m, set) {
    const x = await answerNow(page, m, set);
    assert.equal(await page.textContent(".bd-f"), x.shown, "the question on screen is the one the board's questions say");
    await typeNum(page, x.a); await page.keyboard.press("Enter");
    return x;
}
async function waitOverlay(page) { for (let k = 0; k < 40 && await page.locator(".bd-over").count() && !(await page.locator(".bd-overbtns").count()); k++) await sleep(100); }

// ---- Block Drop with Multiplication, Chromebook ----
let nm = "";
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    assert.deepEqual(await page.locator(".ar-cabbd .cb-name").allTextContents(), ["Block Drop", "Number Merge", "Safe Grid"], "each board has its own machine");
    assert.match(await page.textContent(".ar-cab-drop .ar-best"), /New/);
    await page.locator(".ar-cab-drop").scrollIntoViewIfNeeded(); await shot(page, "1-lobby");
    await page.click(".ar-cab-drop .ar-play");
    await page.waitForSelector(".bd-pick");
    assert.equal(await page.locator(".bd-pill").count(), 2 + 15, "Slope Golf, Balance Bridge and all 15 Fact Blitz sets");
    assert.deepEqual(await page.locator(".bd-mode h4").allTextContents(), ["Classic", "Block Drop", "Number Merge", "Safe Grid"]);
    assert.equal(await page.locator(".bd-pill[aria-pressed=true]").count(), 1);
    await pick(page, "Multiplication", "Block Drop");
    assert.match(await page.textContent(".bd-go p"), /Block Drop with Multiplication/);
    await shot(page, "2-picker", true);
    ok("the Arcade has a machine for each board game; its picker offers Slope Golf, Balance Bridge or any of the 15 Fact Blitz sets, and Classic or the three boards");

    await page.click(".bd-playbtn");
    await page.waitForSelector(".bd-dgrid");
    assert.equal(await cells(page, ""), 160, "a 10 × 16 grid");
    assert.equal(await page.locator(".bd-board.locked").count(), 1, "the board waits for an answer");
    assert.match(await page.textContent(".bd-state"), /Answer to earn a move/);
    assert.equal(await qNum(page), 1);
    nm = (await store(page, ":board:drop")).k.replace(/^anchorboard-hub-arcade:demo:/, "").replace(/:board:drop$/, "");
    assert.ok(nm, "the board is kept under this student's Arcade key");
    await shot(page, "3-drop-ask");
    const fit = await page.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, ih: innerHeight, sw: document.scrollingElement.scrollWidth, iw: innerWidth }));
    assert.ok(fit.sh <= fit.ih + 2 && fit.sw <= fit.iw, "Block Drop fits a 1366 × 768 Chromebook with no scrolling: " + JSON.stringify(fit));
    ok("Play opens Block Drop: the question on the left, the 10 × 16 board on the right, waiting for an answer, all on one Chromebook screen");

    // three misses: the answer shows, no move, Next
    let x = await answerNow(page, "drop", "mul");
    for (let t = 1; t <= 3; t++) {
        await typeNum(page, x.a + t); await page.keyboard.press("Enter");
        if (t < 3) { assert.match(await page.textContent(".ar-msg.miss"), new RegExp("Try " + (t + 1) + " of 3")); assert.equal(await page.locator(".bd-dots i.used").count(), t); }
    }
    assert.match(await page.textContent(".ar-msg.show"), new RegExp("The answer is " + x.a + "\\..*No move this time"));
    assert.equal(await page.locator(".bd-ans.done").textContent(), String(x.a));
    assert.equal(await page.locator(".bd-board.locked").count(), 1, "no move after three misses");
    assert.equal(await cells(page, ".cur"), 0);
    await shot(page, "4-drop-shown");
    await page.keyboard.press("Enter");
    assert.equal(await qNum(page), 2);
    ok("a wrong answer says so and counts the try (3 tries); after the third the answer shows, no move is earned, and Enter brings the next question");

    // right on the 1st try: XP, and the next piece starts falling at once (Dec 19: no pick of 2 pieces)
    x = await factRight(page, "drop", "mul");
    assert.match(await page.textContent(".ar-msg.good"), /Right on the first try! Here comes your piece\./);
    assert.match(await page.textContent(".bd-xp"), /^\+\d+ XP$/);
    assert.equal(await page.locator(".bd-offbtn").count(), 0, "no pick");
    await shot(page, "5-drop-piece");
    assert.equal(await cells(page, ".cur"), 4, "the piece is on the board");
    assert.equal(await page.locator(".bd-board.locked").count(), 0);
    const before = await page.evaluate(() => [...document.querySelectorAll(".bd-dgrid i")].findIndex((i) => i.classList.contains("cur")));
    await page.keyboard.press("ArrowLeft");
    const after = await page.evaluate(() => [...document.querySelectorAll(".bd-dgrid i")].findIndex((i) => i.classList.contains("cur")));
    assert.equal((after % 10) - (before % 10), -1, "← slides it left one square (it may have dropped a row)");
    assert.ok(await cells(page, ".gh") > 0, "the outline shows where it lands");
    await page.keyboard.press("ArrowUp");   // turn
    assert.equal(await qNum(page), 2, "sliding and turning are free: still the same question");
    await shot(page, "6-drop-place");
    await page.keyboard.press(" ");
    assert.equal(await cells(page, ".cur"), 0);
    assert.equal(await page.locator(".bd-dgrid i[class^='p']").count(), 4, "Space drops it; it stays on the board");
    assert.equal(await qNum(page), 3, "the next question comes once the move is used");
    ok("right on the 1st try earns a move, XP and the perk: pick a piece from 2 (key 2), slide and turn for free, Space drops it, then the next question");

    // right on the 2nd try: a move, no perk, no XP
    x = await answerNow(page, "drop", "mul");
    await typeNum(page, x.a + 1); await page.keyboard.press("Enter");
    await typeNum(page, x.a); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".ar-msg.good"), /^Right! Here comes your piece\./);
    assert.equal(await page.locator(".bd-xp").count(), 0, "no XP after a miss");
    assert.equal(await page.locator(".bd-offbtn").count(), 0, "no pick: the next piece comes straight in");
    assert.equal(await cells(page, ".cur"), 4);
    await page.click(".bd-cbtn[aria-label='Slide right']"); await page.click(".bd-cbtn[aria-label='Slide right']"); await page.click(".bd-cbtn[aria-label='Turn']");
    await page.click(".bd-dropbtn");
    assert.equal(await page.locator(".bd-dgrid i[class^='p']").count(), 8);
    assert.equal(await qNum(page), 4);
    ok("right on the 2nd try earns the move but not the perk or XP; the on-screen buttons slide, turn and drop");

    // kept in this browser: back to the picker and back in
    const kept = (await store(page, ":board:drop")).v;
    assert.equal(kept.b.pieces, 2); assert.equal(kept.n, 3); assert.equal(kept.run.n, 3); assert.equal(kept.run.r, 1); assert.equal(kept.p, "mul");
    await page.click(".ar-gx");
    await page.waitForSelector(".bd-pick");
    assert.match(await page.textContent(".bd-mode[aria-pressed=true] .bd-keptline"), /Your board: 0 points/);
    assert.match(await page.textContent(".bd-playbtn"), /Keep playing/);
    const pend1 = await pendOf(page, nm);
    assert.deepEqual(pend1.runs.map((r) => [r.g, r.p, r.n, r.r, r.hi]), [["drop", "mul", 3, 1, 2]], "leaving the board makes its 3 questions one round");
    await page.click(".bd-playbtn");
    assert.equal(await page.locator(".bd-dgrid i[class^='p']").count(), 8, "the same board comes back");
    assert.equal(await qNum(page), 4);
    ok("the board is kept in this browser: leaving makes the questions so far one round, and Keep playing brings the same board back");

    // Dec 21: the pieces speed up. The same board with 14 rows cleared on it is level 8, and its piece falls faster
    const fallMs = async () => {   // time for the piece to go down 6 rows, from the squares on screen
        await factRight(page, "drop", "mul");
        return page.evaluate(() => new Promise((done) => {
            const row = () => Math.floor([...document.querySelectorAll(".bd-dgrid i")].findIndex((i) => i.classList.contains("cur")) / 10), r0 = row();
            let t0 = 0; const id = setInterval(() => { const r = row(); if (r > r0 && !t0) t0 = performance.now(); if (r >= r0 + 7) { clearInterval(id); done((performance.now() - t0) / 6); } }, 10);
        }));
    };
    assert.match(await page.textContent(".bd-stats"), /Level1 of 10/);
    const slow = await fallMs();
    await page.keyboard.press(" ");
    const setHere = async (here) => {
        await page.click(".ar-gx"); await page.waitForSelector(".bd-pick");
        await page.evaluate((h) => { const k = Object.keys(localStorage).find((x) => x.endsWith(":board:drop")), v = JSON.parse(localStorage.getItem(k)); v.b.here = h; localStorage.setItem(k, JSON.stringify(v)); }, here);
        await page.click(".bd-playbtn"); await page.waitForSelector(".bd-dgrid");
    };
    await setHere(14);
    assert.match(await page.textContent(".bd-stats"), /Level8 of 10/);
    const quick = await fallMs();
    await shot(page, "6b-drop-level-8");
    await page.keyboard.press(" ");
    assert.ok(Math.abs(slow - 700) < 80 && Math.abs(quick - 210) < 40, "ms a row at level 1 and level 8: " + Math.round(slow) + ", " + Math.round(quick));
    await setHere(0);
    ok("the level shows by the board, and a level 8 piece falls about 3 times as fast as a level 1 piece (" + Math.round(slow) + " ms a row, then " + Math.round(quick) + ")");
    const pendBefore = (await pendOf(page, nm)).runs.length;

    // twelve questions make one round
    for (let k = 0; k < 12; k++) {
        await factRight(page, "drop", "mul");
        await waitOverlay(page);
        if (await page.locator(".bd-offbtn").count()) { await page.keyboard.press("1"); await waitOverlay(page); }
        const dx = [-4, 3, 0, -2, 2, 4][k % 6];
        for (let s = 0; s < Math.abs(dx); s++) await page.keyboard.press(dx < 0 ? "ArrowLeft" : "ArrowRight");
        await page.keyboard.press(" ");
        await waitOverlay(page);
    }
    const pend2 = await pendOf(page, nm);
    assert.equal(pend2.runs.length, pendBefore + 1);
    assert.deepEqual(pend2.runs[pendBefore], Object.assign({ g: "drop", p: "mul", n: 12, r: 12, st: 12, hi: 12 }, { bt: pend2.runs[pendBefore].bt }));
    assert.ok(Number.isInteger(pend2.runs[pendBefore].bt));
    assert.match(await page.textContent(".bd-xprow dd"), /^\+\d+$/);
    await shot(page, "7-drop-later");
    ok("every 12 questions become one Arcade round { g: drop, p: mul, n: 12, r, st, hi, bt } in the waiting list");

    // Phase 3: leaving the Arcade sends the board rounds in the one save, at the Fact Blitz rate (facts: 1 XP a right answer)
    const btSent = pend2.runs[pendBefore].bt;
    await page.click(".ar-gx"); await page.click(".ar-gx");
    await page.waitForSelector(".ar-lobby");
    assert.match(await page.textContent(".ar-cab-drop .ar-best"), /Your board: /); assert.match(await page.textContent(".ar-cab-drop .ar-play"), /Keep going/); assert.doesNotMatch(await page.textContent(".ar-cab-merge .ar-best"), /Your board/);
    await page.click(".hb-view:has-text('My work')"); await page.waitForSelector(".hb-pill.xp"); await sleep(400); await closeCards(page);
    const pend3 = await pendOf(page, nm);
    assert.equal(pend3.runs.length, 0, "the board rounds were sent");
    const want = K.arcadeXp(0, 1 + 2 + 12, 15, 0).xp;   // the sample student starts at 260 XP with 15 today; 15 fact rights on the 1st try
    assert.equal(want, 15); assert.equal(await xpPill(page), 260 + want);
    await page.click(".hb-view:has-text('Arcade')"); await page.waitForSelector(".ar-cab-drop");
    await page.click(".ar-cab-drop .ar-play"); await page.waitForSelector(".bd-pick");
    const bestTxt = (await page.locator(".bd-mode:has-text('Block Drop') .bd-bestline").allTextContents()).join("");
    if (btSent > 0) assert.equal(bestTxt, "Best: " + btSent + (btSent === 1 ? " row" : " rows") + " on one grid"); else assert.equal(bestTxt, "");
    ok("leaving the Arcade sends the board rounds in the one save: 15 fact rights earn " + want + " XP (1 each), and Block Drop's card shows the saved best");
    await ctx.close();
}

// ---- one save takes Slope Golf and board rounds together, each at its own rate (seeded waiting list) ----
{
    const golf = { g: "golf", n: 9, r: 7, st: 4, hi: 8 }, merge = { g: "merge", p: "eq1", n: 12, r: 6, st: 3, hi: 9, bt: 6 }, grid = { g: "grid", p: "bridge", n: 12, r: 2, st: 2, hi: 5, bt: 23 };
    const { ctx, page } = await open({ width: 1366, height: 768 }, { ["anchorboard-hub-arcade:demo:" + nm]: { runs: [golf, merge, grid], id: "", fb: [] } });
    assert.match(await page.textContent(".ar-lobby"), new RegExp("\\+" + K.arcadeXp(7 + 2, 6, 15, 0).xp + " XP"), "the lobby counts board XP as waiting to save");
    await page.click(".hb-view:has-text('My work')"); await page.waitForSelector(".hb-pill.xp"); await sleep(400); await closeCards(page);
    const left = await pendOf(page, nm);
    assert.deepEqual(left.runs, [], "all three rounds were sent in one save");
    const xpAfter = await xpPill(page), want = K.arcadeXp(7 + 2, 6, 15, 0).xp;   // golf 7 and Balance Bridge practice 2 at 5 XP, one-step equations 6 at 1 XP
    assert.equal(xpAfter, 260 + want, "XP " + xpAfter);
    await page.click(".hb-view:has-text('Arcade')"); await page.waitForSelector(".ar-cab-drop"); await page.click(".ar-cab-drop .ar-play"); await page.waitForSelector(".bd-pick");
    assert.equal(await page.textContent(".bd-mode:has-text('Number Merge') .bd-bestline"), "Best tile: 64 points");
    assert.equal(await page.textContent(".bd-mode:has-text('Safe Grid') .bd-bestline"), "Best: 23 safe squares in a row");
    assert.equal(await page.locator(".bd-mode:has-text('Block Drop') .bd-bestline").count(), 0, "no best before a first Block Drop round");
    await shot(page, "2b-picker-bests");
    // every practice the picker offers is one the server takes
    const keys = await page.evaluate(async () => (await import("/js/hubBlitz.js?v=12")).GROUPS.flatMap((g) => g[1]));
    assert.equal(keys.length, 15); for (const k of keys.concat(["golf", "bridge"])) assert.ok(K.okPractice(k), k + " is taken by the server");
    assert.equal(K.okPractice("pinball"), false);
    ok("one save takes Slope Golf and board rounds together, each at its own rate (" + want + " XP); the mode cards show the saved bests; every practice on the picker is one the server takes");
    await ctx.close();
}

// ---- Number Merge with Balance Bridge ----
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    await page.click(".ar-cab-drop .ar-play"); await pick(page, "Balance Bridge", "Number Merge"); await page.click(".bd-playbtn");
    await page.waitForSelector(".bd-mgrid");
    const tiles = () => page.evaluate(() => [...document.querySelectorAll(".bd-mgrid i")].map((i) => i.textContent));   // Dec 23: a tile shows a name of its number
    assert.equal((await tiles()).filter(Boolean).length, 2, "a new board starts with 2 tiles");
    let x = await answerNow(page, "merge", "bridge");
    assert.equal(await page.textContent(".bd-prompt.eq"), x.eq);
    await typeNum(page, x.x + 1); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".ar-msg.miss"), /With x = .*left side .*right side .*Start here: (add|subtract|divide) .*both sides.*Try 2 of 3/);
    await typeNum(page, x.x); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".ar-msg.good"), /Both sides are/);
    assert.match(await page.textContent(".bd-tool"), /Undo \(0\)/, "right on the 2nd try: no Undo earned");
    // one slide that moves a tile: the tiles change
    const swipeOne = async (how) => { for (const d of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) { const was = String(await tiles()); await how(d); if (String(await tiles()) !== was) return d; } return ""; };
    const state = () => page.textContent(".bd-state");
    // Dec 21 (Eddie): a right answer earns 3 slides, and the next question waits until all 3 are used
    assert.match(await page.textContent(".ar-msg.good"), /You earned 3 slides/); assert.equal(await state(), "3 slides left");
    for (const left of ["2 slides left", "1 slide left"]) {
        assert.ok(await swipeOne((d) => page.keyboard.press(d)), "an arrow key slides the board");
        assert.equal(await state(), left); assert.match(await page.textContent(".bd-turn"), new RegExp(left)); assert.equal(await qNum(page), 1, "still their turn: no question yet");
    }
    assert.ok(await swipeOne((d) => page.keyboard.press(d))); assert.equal(await state(), "Answer to earn 3 slides");
    assert.equal(await qNum(page), 2, "the 3rd slide brings the next question");
    assert.equal(await page.locator(".bd-clock.off").count(), 1, "no countdown while a question is up");
    ok("Balance Bridge questions with Number Merge: a miss names the next step, a right answer earns 3 slides, and the next question comes after the 3rd");

    // Dec 21: only the slides are timed. Left alone, the countdown uses the 3 slides up one by one, a new tile each
    {
        x = await answerNow(page, "merge", "bridge");
        await sleep(1200); assert.equal(await qNum(page), 2, "a question waits as long as it needs");
        await typeNum(page, x.x + 1); await page.keyboard.press("Enter"); await typeNum(page, x.x); await page.keyboard.press("Enter");   // 2nd try: no Undo
        const was = (await tiles()).filter(Boolean).length, t = Date.now();
        assert.equal(await page.locator(".bd-clock:not(.off)").count(), 1);
        await sleep(3000); await shot(page, "7b-merge-countdown");
        await page.waitForFunction(() => /2 slides left/.test(document.querySelector(".bd-state").textContent), null, { timeout: 12000 });
        const took = Date.now() - t; assert.ok(took > 9500 && took < 11500, "the first slide's countdown: " + took + " ms");
        assert.equal((await tiles()).filter(Boolean).length, was + 1, "a new tile dropped in"); assert.match(await page.textContent(".bd-bubble"), /Time! A new tile dropped in/);
        await page.waitForFunction(() => /Answer to earn/.test(document.querySelector(".bd-state").textContent), null, { timeout: 20000 });
        assert.equal(await qNum(page), 3, "then the next question"); assert.equal((await tiles()).filter(Boolean).length, was + 3);
        ok("Number Merge's countdown: the question has no clock; a slide not made in time is used up and a new tile drops in (" + took + " ms for the first)");
    }

    x = await answerNow(page, "merge", "bridge");
    await typeNum(page, x.x); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".bd-xp"), /^\+\d+ XP$/);
    assert.match(await page.textContent(".bd-tool"), /Undo \(1\)/, "right on the 1st try earns an Undo");
    await shot(page, "8-merge-move");
    const t0 = await tiles();
    // swipe with the mouse (a drag on the board), trying each way until one moves a tile
    const box = await page.locator(".bd-mgrid").boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const drag = async (d) => { const v = { ArrowLeft: [-120, 0], ArrowRight: [120, 0], ArrowUp: [0, -120], ArrowDown: [0, 120] }[d]; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + v[0], cy + v[1], { steps: 4 }); await page.mouse.up(); };
    assert.ok(await swipeOne(drag), "a drag slides the board"); assert.equal(await state(), "2 slides left");
    assert.ok(await swipeOne(drag)); const t2 = await tiles();
    assert.ok(await swipeOne(drag)); assert.notDeepEqual(await tiles(), t0);
    assert.equal(await qNum(page), 4);
    assert.equal(await page.locator(".bd-tool:not([disabled])").count(), 1, "Undo is ready");
    await page.keyboard.press("u");
    assert.deepEqual(await tiles(), t2, "U takes the last slide back");
    assert.match(await page.textContent(".bd-tool"), /Undo \(0\)/);
    assert.match(await page.textContent(".bd-state"), /1 slide left/, "and gives the slide back");
    const t1 = await tiles();
    for (const k of ["l", "r", "u", "d"]) { if (!(await page.locator(".bd-pad ." + k + ":not([disabled])").count())) break; await page.click(".bd-pad ." + k); }
    assert.notDeepEqual(await tiles(), t1, "the pad swiped the board");
    assert.equal(await qNum(page), 4, "that move came from the Undo, so the same question is still waiting");
    assert.equal(await page.locator(".bd-pad .bd-cbtn:not([disabled])").count(), 0, "the move is used: the pad waits for the next answer");
    await shot(page, "9-merge-ask");
    ok("right on the 1st try earns an Undo (saved up to 3): a drag swipes, U takes it back and returns the move, the on-screen pad swipes too");
    await ctx.close();
}

// ---- Safe Grid with Slope Golf ----
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    await page.click(".ar-cab-drop .ar-play"); await pick(page, "Slope Golf", "Safe Grid"); await page.click(".bd-playbtn");
    await page.waitForSelector(".bd-sgrid");
    assert.equal(await page.locator(".bd-sgrid button").count(), 64);
    assert.equal(await page.locator(".bd-course").count(), 1, "Slope Golf's course in the question card");
    await shot(page, "10-grid-golf-ask");
    // Dec 19: the slope is typed (keys or the pad), and nothing on the course shows where a shot lands before it's taken
    const aim = async (rise, run) => {
        assert.equal(await page.locator(".bd-step, .bd-stepdot").count(), 0, "no aiming line or dot before the shot");
        await typeNum(page, rise); if (run !== 1) { await page.keyboard.press("/"); await typeNum(page, run); }
    };
    let g = await answerNow(page, "grid", "golf");
    assert.equal(await page.locator(".bd-check").isDisabled(), true, "Take the shot waits for a slope");
    await aim(g.rise === 0 ? 1 : -g.rise, g.run); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".ar-msg.miss"), /Your line went|flat/);
    assert.equal(await page.locator(".bd-shot:not(.in)").count(), 1, "the missed shot is drawn");
    await aim(g.rise, g.run); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".ar-msg.good"), /You earned a move/);
    assert.equal(await page.locator(".bd-shot.in").count(), 1);
    assert.match(await page.textContent(".bd-state"), /Your square/);
    await page.click(".bd-sgrid button >> nth=27");
    const opened = await page.locator(".bd-sgrid button.open").count();
    assert.ok(opened >= 1, "the first square is always safe");
    assert.equal(await qNum(page), 2);
    ok("Slope Golf questions with Safe Grid: the slope is typed (no aiming dot), a miss draws the shot, a right answer earns a square, a tap opens it");

    // a flag (right click), then off again; flags are free
    const hidden = await page.evaluate(() => [...document.querySelectorAll(".bd-sgrid button")].findIndex((b) => !b.classList.contains("open")));
    await page.click(".bd-sgrid button >> nth=" + hidden, { button: "right" });
    assert.equal(await page.locator(".bd-sgrid button.flag").count(), 1);
    await page.click(".bd-sgrid button >> nth=" + hidden, { button: "right" });
    assert.equal(await page.locator(".bd-sgrid button.flag").count(), 0);
    // flag mode: a tap flags instead of opening
    await page.click(".bd-tool:has-text('Flag mode')");
    await page.click(".bd-sgrid button >> nth=" + hidden);
    assert.equal(await page.locator(".bd-sgrid button.flag").count(), 1);
    await page.click(".bd-tool:has-text('Flag mode')");
    assert.equal(await qNum(page), 2, "flags never use a move or a question");
    ok("flags are free: a right click (or Flag mode and a tap, or F) puts one on and takes it off");

    // right on the 1st try: a Safe Probe; P opens a safe square without using the move
    g = await answerNow(page, "grid", "golf");
    await aim(g.rise, g.run); await page.keyboard.press("Enter");
    assert.match(await page.textContent(".bd-tool:has-text('Safe Probe')"), /Safe Probe \(1\)/);
    const o1 = await page.locator(".bd-sgrid button.open").count();
    await page.keyboard.press("p");
    const o2 = await page.locator(".bd-sgrid button.open").count();
    assert.ok(o2 > o1 || await page.locator(".bd-over").count(), "a safe square opened");
    assert.match(await page.textContent(".bd-tool:has-text('Safe Probe')"), /Safe Probe \(0\)/);
    assert.equal(await qNum(page), 3 - 1, "the probe did not use the move");
    await waitOverlay(page);
    await shot(page, "11-grid-move");
    // keys: arrows move the outline, Space opens the square under it
    const target = await page.evaluate(() => [...document.querySelectorAll(".bd-sgrid button")].findIndex((b) => !b.classList.contains("open") && !b.classList.contains("flag")));
    const cur0 = await page.evaluate(() => [...document.querySelectorAll(".bd-sgrid button")].findIndex((b) => b.classList.contains("cursor")));
    const dr = Math.floor(target / 8) - Math.floor(cur0 / 8), dc = (target % 8) - (cur0 % 8);
    for (let k = 0; k < Math.abs(dr); k++) await page.keyboard.press(dr > 0 ? "ArrowDown" : "ArrowUp");
    for (let k = 0; k < Math.abs(dc); k++) await page.keyboard.press(dc > 0 ? "ArrowRight" : "ArrowLeft");
    assert.equal(await page.evaluate(() => [...document.querySelectorAll(".bd-sgrid button")].findIndex((b) => b.classList.contains("cursor"))), target);
    await page.keyboard.press(" ");
    await waitOverlay(page);
    assert.equal(await qNum(page), 3, "Space opened it (a number or a mine) and the next question came");
    ok("right on the 1st try earns a Safe Probe: P opens a safe square without using the move; arrows and Space open squares from the keyboard");
    await ctx.close();
}

// ---- Dec 23: Number Merge joins by value; Safe Grid proves itself, and a mine costs the turn, not the board ----
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    const put = async (m, patch) => { const s = await store(page, ":board:" + m); await page.evaluate(({ k, v }) => localStorage.setItem(k, JSON.stringify(v)), { k: s.k, v: { ...s.v, b: { ...s.v.b, ...patch } } }); };
    const play = async (m) => { await page.goto("about:blank"); await page.goto(BASE + "/hub.html?demo&view=arcade"); await page.click(".ar-cab-" + m + " .ar-play"); await page.click(".bd-pill:has-text('Division')"); await page.click(".bd-playbtn"); await page.waitForSelector(".bd-why"); };
    const b = async (m) => (await store(page, ":board:" + m)).v.b, line = () => page.textContent(".bd-why"), bg = () => page.evaluate(() => [...document.querySelectorAll(".bd-mgrid i")].map((i) => getComputedStyle(i).backgroundImage + getComputedStyle(i).backgroundColor));
    await play("merge"); assert.match(await line(), /Tiles worth the same join.*same color/);
    // a board kept from before (no names, no family): the same tiles and points, now with names
    const four = [2, 4, 8, 16, 2, 4, 8, 16, 0, 0, 0, 0, 0, 0, 0, 0];
    await put("merge", { t: four, f: undefined, y: undefined, up: undefined, top: 16, best: 64, pts: 300, mv: 0, prev: null }); await play("merge");
    let x = await b("merge"); assert.deepEqual([x.t, x.pts, x.best, x.f.filter(Boolean).length], [four, 300, 64, 8]);
    let c = await bg(); assert.equal(c[0], c[4], "level 1: the same number, the same color"); assert.equal(new Set(c.slice(0, 4)).size, 4, "and four numbers, four colors");
    await factRight(page, "merge", "div"); await page.keyboard.press("ArrowUp"); x = await b("merge");
    assert.deepEqual(x.t.slice(0, 4), [4, 8, 16, 32], "all four pairs joined, whatever they were called"); assert.equal(x.last.eq.length, 4); assert.equal(await page.locator(".bd-why.good .bd-eqn").count(), 3, "the joins are written out (three at most)");
    assert.match(await page.textContent(".bd-bubble"), /Level 2! No color help now/);
    c = await bg(); assert.equal(new Set(c.slice(0, 4)).size, 1, "level 2: every tile is the same blue");
    // a tap shows a tile's other names and uses no slide
    await page.locator(".bd-mgrid i").nth(1).click(); const eq = await page.getAttribute(".bd-why .bd-eqn", "aria-label");
    assert.match(eq, /equals/); assert.ok(eq.includes("percent") && /0\.5/.test(eq) && /over/.test(eq), eq); assert.equal(await page.textContent(".bd-state"), "2 slides left");
    // tiles stay inside their squares, at a Chromebook's and a phone's size
    const spill = () => page.evaluate(() => [...document.querySelectorAll(".bd-mgrid i")].filter((i) => { const n = i.querySelector(".bd-nm"); if (!n) return false; const a = n.getBoundingClientRect(), z = i.getBoundingClientRect(); return a.width > z.width - 4 || a.height > z.height - 4; }).map((i) => i.textContent));
    for (const y of [0, 1, 2, 3, 4]) { await put("merge", { t: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 2, 4, 8, 16, 32], f: [], y, up: true, top: 2048, mv: 0 }); for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) { await page.setViewportSize(size); await play("merge"); assert.deepEqual(await spill(), [], "family " + y + " at " + size.width); } }
    await page.setViewportSize({ width: 1366, height: 768 });
    ok("Number Merge joins tiles by value (a kept board gets its names), writes the join out, drops the color help at level 2, and a tap shows a tile's other names; every name fits its tile");

    await play("grid"); assert.match(await line(), /first square is always safe/);
    const pickSq = (want) => page.evaluate(async (want) => { const B = await import("/js/arcadeBoards.js"), k = Object.keys(localStorage).find((q) => q.endsWith(":board:grid")), b = JSON.parse(localStorage.getItem(k)).b, p = B.proves(b), hit = want === "guess" ? b.mines.filter((i) => !p.has(i) && b.c[i] === ".") : [...p].filter(([i, q]) => b.c[i] === "." && q.mine === (want === "mine")).map(([i]) => i); return hit.length ? hit[0] : -1; }, want);
    const sq = (i) => page.locator(".bd-sgrid button").nth(i);
    await factRight(page, "grid", "div"); await sq(27).click();
    await factRight(page, "grid", "div"); await sq(await pickSq("safe")).click();
    assert.match(await line(), /^Proved by the numbers\. The /); assert.equal(await page.locator(".bd-why.good").count(), 1); assert.ok(await page.locator(".bd-sgrid .by").count() >= 1, "the number it talks about is ringed");
    const g0 = await b("grid"), m1 = await pickSq("mine"); assert.ok(m1 >= 0);
    await factRight(page, "grid", "div"); await sq(m1).click(); let g1 = await b("grid");
    assert.match(await line(), /^That was a mine\. The /); assert.equal(await page.locator(".bd-sgrid .mine.hit").count(), 1); assert.equal(await page.locator(".bd-over").count(), 0, "nothing covers the board");
    assert.deepEqual([g1.here, g1.safe, g1.run, g1.mines, g1.mv], [g0.here, g0.safe, 0, g0.mines, 0], "the board, its squares and the total stay; the turn is gone"); assert.equal(await page.locator(".bd-q .bd-keys").count(), 1, "the next question is up");
    await shot(page, "11b-grid-mine");
    const un = await pickSq("guess"); if (un >= 0) { await factRight(page, "grid", "div"); await sq(un).click(); assert.match(await line(), /no number had proved it safe/); }
    // played by the numbers, the rest opens with no guess
    let turns = 0; while ((g1 = await b("grid")).clears === 0 && turns++ < 50) { const i = await pickSq("safe"); assert.ok(i >= 0, "always a square the numbers prove"); await factRight(page, "grid", "div"); await sq(i).click(); }
    assert.equal(g1.clears, 1); assert.match(await page.textContent(".bd-over"), /Board cleared!.*All 54 safe squares open\./); await waitOverlay(page); await sleep(200); assert.match(await line(), /New board/);
    ok("Safe Grid: the numbers always prove a next square (" + turns + " more answers to clear it), the line says why, and a mine costs that turn and not the board");
    await ctx.close();
}

// ---- Classic opens the games as they are ----
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    await page.click(".ar-cab-drop .ar-play"); await pick(page, "Slope Golf", "Classic");
    assert.match(await page.textContent(".bd-playbtn"), /Play Classic/);
    await page.click(".bd-playbtn");
    await page.waitForSelector(".ar-game.ar-golf");
    assert.match(await page.textContent(".ar-gtitle"), /Slope Golf.*Hole 1 of 9/);
    await page.click(".ar-gx"); await page.waitForSelector(".ar-lobby");
    await page.click(".ar-cab-drop .ar-play"); await pick(page, "Perfect squares", "Classic"); await page.click(".bd-playbtn");
    await page.waitForSelector(".fbz-count, .fbz-q");
    assert.match(await page.textContent(".ar-gtitle b"), /Perfect squares/);
    ok("Classic with Slope Golf opens today's Slope Golf round; Classic with a Fact Blitz set starts that one-minute Fact Blitz run");
    await ctx.close();
}

// ---- a phone: no sideways scroll, the board comes into view after a right answer ----
{
    const { ctx, page } = await open({ width: 400, height: 860 });
    await page.click(".ar-cab-drop .ar-play");
    let sw = await page.evaluate(() => document.scrollingElement.scrollWidth);
    assert.ok(sw <= 400, "picker: no sideways scroll (" + sw + ")");
    await shot(page, "12-phone-picker", true);
    await pick(page, "Integers × ÷", "Block Drop"); await page.click(".bd-playbtn"); await page.waitForSelector(".bd-dgrid");
    const x = await answerNow(page, "drop", "imd");
    for (const d of String(Math.abs(x.a))) await page.click(".ar-key:text-is('" + d + "')");
    if (x.a < 0) await page.click(".ar-key[aria-label='Make it negative or positive']");
    assert.equal(await page.textContent(".bd-ans"), String(x.a).replace("-", "−"));
    await page.click(".bd-check");
    assert.equal(await cells(page, ".cur"), 4);   // Dec 19: the piece falls at once, no pick
    await sleep(500);
    const vis = await page.locator(".bd-dgrid").evaluate((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    assert.ok(vis, "the board is in view");
    sw = await page.evaluate(() => document.scrollingElement.scrollWidth);
    assert.ok(sw <= 400, "play: no sideways scroll (" + sw + ")");
    await shot(page, "13-phone-play", true);
    await page.click(".bd-dropbtn");
    assert.equal(await qNum(page), 2);
    ok("on a phone: no sideways scroll, the on-screen keypad answers (a negative too), and the board scrolls into view to place the piece");
    await ctx.close();
}

// ---- Chromebook: Number Merge and Safe Grid fit one screen too ----
{
    const { ctx, page } = await open({ width: 1366, height: 768 });
    for (const [pr, mode, sel] of [["Division", "Number Merge", ".bd-mgrid"], ["One-step equations", "Safe Grid", ".bd-sgrid"], ["Balance Bridge", "Block Drop", ".bd-dgrid"]]) {
        await page.click(".ar-cab-drop .ar-play"); await pick(page, pr, mode); await page.click(".bd-playbtn"); await page.waitForSelector(sel);
        const fit = await page.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, ih: innerHeight }));
        assert.ok(fit.sh <= fit.ih + 2, mode + " with " + pr + " fits a Chromebook screen: " + JSON.stringify(fit));
        await page.click(".ar-gx"); await page.click(".ar-gx"); await page.waitForSelector(".ar-lobby");
    }
    ok("Number Merge, Safe Grid and Block Drop with Balance Bridge each fit a 1366 × 768 Chromebook screen");
    await ctx.close();
}

// ---- the real page and the real server code (functions-hub/hub.js over a pretend network, the pretend class from fixture.mjs) ----
{
    const store = fakeStore(JSON.parse(JSON.stringify(seed))), hub = makeHub(store, { approved: async () => true }), sent = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.route("https://us-central1-steers-class-board.cloudfunctions.net/hub", async (route) => {
        const req = route.request();
        if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" } });
        const body = JSON.parse(req.postData() || "{}"); if (body.data.op === "arcade") sent.push(body.data);
        let out; try { out = { result: await hub(body.data, null) }; } catch (e) { out = { error: { status: String(e.code || "internal").toUpperCase().replace(/-/g, "_"), message: e.message } }; }
        await route.fulfill({ status: out.error ? 400 : 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(out) });
    });
    const page = await ctx.newPage(); page.on("pageerror", (e) => errs.push(e.message));
    const link = (await hub({ op: "tLinks", pers: [["1st", "8th"]] }, { uid: UID, token: { email: "t@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } })).links["1st"];
    await page.goto(BASE + "/hub.html#" + link);
    await page.locator(".pname", { hasText: "Ava R." }).click();
    await page.waitForSelector("text=Make your code");
    const keys = async (t) => { for (const d of t) await page.locator(".hb-key", { hasText: new RegExp("^" + d + "$") }).click(); };
    await keys("2580"); await page.waitForSelector("text=Type your code again"); await keys("2580");
    await page.waitForSelector(".hb-home"); await closeCards(page);
    const profPath = "teacher/" + UID + "/profiles/1st", before = JSON.parse(JSON.stringify(store.docs.get(profPath).kids["ava-r"]));
    await page.click(".hb-view:has-text('Arcade')"); await page.waitForSelector(".ar-cab-drop");
    await page.click(".ar-cab-drop .ar-play"); await pick(page, "Division", "Number Merge"); await page.click(".bd-playbtn"); await page.waitForSelector(".bd-mgrid");
    for (let k = 0; k < 3; k++) {   // three right on the 1st try, 3 slides after each
        await factRight(page, "merge", "div"); await waitOverlay(page);
        for (const dir of Array(4).fill(["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"]).flat()) { if (!(await page.locator(".bd-next").count()) && await page.locator(".bd-q .ar-keys").count()) break; await page.keyboard.press(dir); await sleep(120); }
    }
    await page.click(".ar-gx"); await page.click(".ar-gx"); await page.waitForSelector(".ar-lobby");
    await page.click(".hb-view:has-text('My work')"); await sleep(800); await closeCards(page);
    assert.equal(sent.length, 1, "one save"); assert.equal(sent[0].runs.length, 1);
    assert.deepEqual(Object.keys(sent[0].runs[0]).sort(), ["bt", "g", "hi", "n", "p", "r", "st"]);
    assert.deepEqual([sent[0].runs[0].g, sent[0].runs[0].p, sent[0].runs[0].n, sent[0].runs[0].r], ["merge", "div", 3, 3]);
    const after = store.docs.get(profPath).kids["ava-r"];
    const day = K.dayUTC(Date.now()), want = K.arcadeXp(0, 3, before.ar && before.ar.d === day ? before.ar.dx : 0, 0).xp;
    assert.equal(want, 3); assert.equal(after.xp, before.xp + 3, "3 right Division facts: 3 XP");
    assert.deepEqual(after.ar.g.merge, { b: 3, hi: 3, n: 1, r: 3, bt: sent[0].runs[0].bt });
    assert.ok(sent[0].runs[0].bt >= 1 && sent[0].runs[0].bt <= 17, "the biggest tile as a power of 2 (a 2 is 1): " + sent[0].runs[0].bt);
    assert.deepEqual(Object.assign({}, after, { xp: 0, ar: null }), Object.assign({}, before, { xp: 0, ar: null }), "nothing else on her record changed (coins, topic locks, Fact Blitz)");
    const waitingNow = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), "anchorboard-hub-arcade:" + link + ":Ava R.");
    assert.deepEqual(waitingNow.runs, [], "nothing left waiting");
    await page.click(".hb-view:has-text('Arcade')"); await page.click(".ar-cab-drop .ar-play"); await page.waitForSelector(".bd-pick");
    assert.equal(await page.textContent(".bd-mode:has-text('Number Merge') .bd-bestline"), "Best tile: " + 2 ** sent[0].runs[0].bt + " points");
    ok("the real page and the real server: a Number Merge round with Division goes out in one save, earns 3 XP, keeps its best tile, and changes nothing else on her record");
    await ctx.close();
}

assert.deepEqual(errs, [], "no page errors");
ok("no page errors");
await browser.close(); server.close();

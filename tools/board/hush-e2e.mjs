// Hush Hollow (js/hushHollow.js) in a real browser on the demo board (nothing saved, no student names).
// The microphone is a stand-in: a tone whose loudness the test sets (window.__vol), so "quiet" and "too loud" are exact.
// Checks: the panel opens from the switches; Listen starts the mic; quiet brings animals out one at a time at the pace;
// a loud stretch makes every animal hide and shows "Too loud!"; a short sound does not; the voice level sets the limit;
// Stop sends them back; the mic level never reaches the board state (no saves while listening); fits a Chromebook and a phone.
// node tools/board/hush-e2e.mjs <shots>   Needs the repo served at 127.0.0.1:5000 and the firebase 12.1.0 package (FIREBASE_SDK).
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }), errs = [];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS " + m); };
const ORIGIN = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/";
const FAKE_MIC = () => {
    window.__vol = 0.0005;
    navigator.mediaDevices.getUserMedia = async () => {
        const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), d = ac.createMediaStreamDestination();
        o.frequency.value = 220; o.connect(g); g.connect(d); o.start();
        setInterval(() => { g.gain.value = window.__vol; }, 20); return d.stream;
    };
};
async function open(ctxOpts, tag) {
    const ctx = await browser.newContext(ctxOpts); await ctx.addInitScript(FAKE_MIC);
    await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(tag + ": " + e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|firestore|firebase/i.test(m.text())) errs.push(tag + " console: " + m.text().slice(0, 160)); });
    await p.goto(ORIGIN + "/demo.html"); await p.waitForSelector(".psw[data-k=hush]", { timeout: 20000 }); await p.waitForTimeout(800);
    await p.evaluate(() => localStorage.setItem("anchorboard-hush-pace", "5"));
    await p.click(".psw[data-k=hush]"); await p.waitForSelector(".tool-hush .hh-scene", { timeout: 10000 }); await p.waitForTimeout(400);
    await p.evaluate(() => import("/js/localStore.js?v=57").then((m) => { window.__saves = 0; let first = true; m.watch("board/state", () => { if (first) { first = false; return; } window.__saves++; }); }));
    return p;
}
const out = (p) => p.$$eval(".tool-hush .hh-a.out", (a) => a.length);
const say = (p) => p.$eval(".tool-hush .hh-say", (e) => e.textContent);
const waitOut = async (p, want, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await out(p) === want) return (Date.now() - t) / 1000; await p.waitForTimeout(100); } return -1; };
const vol = (p, v) => p.evaluate((v) => { window.__vol = v; }, v);
{
    const p = await open({ viewport: { width: 1366, height: 768 } }, "chromebook");
    ok(await p.$$eval(".tool-hush .hh-a", (a) => a.length) === 8, "the hollow has 8 animals");
    ok(await out(p) === 0 && /Tap Listen/.test(await say(p)), "before Listen: nobody out, it says to tap Listen");
    await p.screenshot({ path: OUT + "/1-before-listen.png" });
    await p.click(".tool-hush .hh-go"); await p.waitForTimeout(600);
    ok(await p.$eval(".tool-hush .hh-go", (b) => b.textContent) === "Stop", "Listen starts the mic (button says Stop)");
    await p.waitForTimeout(3000); ok(await out(p) === 0, "3 s of quiet: nobody yet (pace 5 s)");
    const t1 = await waitOut(p, 1, 4000); ok(t1 >= 0, "about 5 s of quiet: one animal is out");
    const t2 = await waitOut(p, 2, 6000); ok(t2 >= 3.5, "the next one comes about 5 s later, one at a time (" + t2.toFixed(1) + " s)");
    ok(await waitOut(p, 3, 6000) >= 0, "then a third");
    ok(/3 of 8 friends are out/.test(await say(p)), "it says 3 of 8 friends are out");
    await p.waitForTimeout(2200); await p.screenshot({ path: OUT + "/2-three-out.png" });
    ok(await p.evaluate(() => window.__saves) === 0, "listening and animals coming out saved nothing to the board state");
    await p.screenshot({ path: OUT + "/2b-panel.png", clip: await (await p.$(".tool-hush")).boundingBox() });
    await vol(p, 0.6); await p.waitForTimeout(250); await vol(p, 0.0005); await p.waitForTimeout(1500);
    ok(await out(p) >= 3, "a short sound (a quarter second) does not scare them");
    await vol(p, 0.6); await p.waitForTimeout(1600);
    ok(await out(p) === 0, "a loud stretch: every animal hides");
    ok(/Too loud/.test(await say(p)), "it says Too loud! Everyone hid.");
    await p.screenshot({ path: OUT + "/3-too-loud.png" });
    await vol(p, 0.0005); await p.waitForTimeout(4000);
    ok(await out(p) === 0, "they wait a moment after a scare before peeking again");
    ok(await waitOut(p, 1, 7000) >= 0, "then they come out again with quiet");
    // the voice level is the limit: a talking level that scares them on Silent is fine on Group work
    await p.evaluate(() => { localStorage.setItem("anchorboard-hush-pace", "5"); });
    const talk = 0.012;
    await vol(p, talk); await p.waitForTimeout(2500); ok(await out(p) === 0, "on Silent, table-talk volume sends them back");
    await p.evaluate(() => { const b = [...document.querySelectorAll(".tool-hush .hh-set button")].find((x) => x.textContent === "Group"); b.click(); });
    await p.waitForTimeout(500); await vol(p, talk); await p.waitForTimeout(9000);
    ok(await out(p) >= 1, "on Group work the same volume is quiet enough and they come out");
    await p.click(".tool-hush .hh-go"); await p.waitForTimeout(500);
    ok(await out(p) === 0 && /Tap Listen/.test(await say(p)), "Stop: the mic is off and everyone hides");
    await p.click(".psw[data-k=hush]"); await p.waitForTimeout(500);
    ok(!(await p.$(".tool-hush")), "turning the panel off removes it");
    await p.close();
}
{   // all eight out, and the minimized chip
    const p = await open({ viewport: { width: 1366, height: 768 } }, "all");
    await p.evaluate(() => localStorage.setItem("anchorboard-hush-pace", "5"));
    await p.click(".tool-hush .hh-go"); await waitOut(p, 8, 50000);
    ok(await out(p) === 8 && /Everyone came out/.test(await say(p)), "after 40 s of quiet all 8 are out: Everyone came out!");
    ok(await p.$$eval(".tool-hush .hh-fly.lit", (f) => f.length) >= 5, "fireflies light up as the quiet goes on");
    await p.waitForTimeout(1500); await p.screenshot({ path: OUT + "/4-everyone-out.png" });
    await p.screenshot({ path: OUT + "/4b-panel.png", clip: await (await p.$(".tool-hush")).boundingBox() });
    await p.close();
}
{   // a phone (the Remote's width)
    const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "phone");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "phone: nothing runs off the side");
    await p.screenshot({ path: OUT + "/5-phone.png" });
    await p.close();
}
await browser.close();
if (errs.length) { console.log(errs.join("\n")); process.exit(1); }
console.log(n + " checks passed");

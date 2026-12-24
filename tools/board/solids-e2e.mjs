// The 3D solids panel in a real browser: the demo board (nothing saved, no student names) and a student's own copy.
// node tools/board/solids-e2e.mjs <shots> [force|off]   force: with three.js; off: the plain canvas. Needs the repo served at 127.0.0.1:5000 (or BASE).
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots", MODE = process.argv[3] || "off", BASE = process.env.BASE || "http://127.0.0.1:5000"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.LAUNCH ? JSON.parse(process.env.LAUNCH) : {}), errs = []; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS " + m); };
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await ctx.addInitScript((m) => localStorage.setItem("anchor-3d", m), MODE);
if (process.env.STUBS) await ctx.route(/gstatic\.com\/firebasejs/, (r) => { const f = process.env.STUBS + "/" + new URL(r.request().url()).pathname.split("/").pop(); return fs.existsSync(f) ? r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(f, "utf8") }) : r.abort(); });
const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
await p.goto(BASE + "/demo.html"); await p.waitForSelector(".psw[data-k=sol]", { state: "attached", timeout: 40000 }); await p.waitForTimeout(700);
await p.$eval(".psw[data-k=sol]", (e) => e.click()); await p.waitForSelector(".sl-stage[data-pen]", { timeout: 20000 });
const press = async (t) => { await p.locator(".mt-sol .mt-b:visible", { hasText: t }).first().click(); }, shape = (i) => p.locator(".mt-sol .sl-shape").nth(i).click();
const words = (s) => p.$eval(".mt-sol " + s, (e) => e.textContent.trim()), labels = () => p.$$eval(".mt-sol .sl-over text", (l) => l.map((e) => e.textContent)), rest = () => p.waitForTimeout(MODE === "force" ? 3500 : 2100);
ok(await p.getAttribute(".sl-stage", "data-pen") === (MODE === "off" ? "flat" : "3d"), "draws " + (MODE === "off" ? "without 3D graphics" : "in 3D"));
ok((await words(".sl-q")).startsWith("Slice the cube"), "opens on Slice, as before"); ok(await words(".sl-name") === "What shape is it?", "the slice's name is hidden");
await press("Across a corner"); await press("Name the slice"); await p.waitForTimeout(400); ok(await words(".sl-name") === "Regular hexagon", "a cube across a corner: regular hexagon");
await shape(4); ok(await words(".sl-name") === "What shape is it?" && !(await p.locator(".sl-cuts .mt-b:visible", { hasText: "corner" }).count()), "a new shape hides the name; a cylinder has no corner cut");
await press("Unfold"); await shape(1); await p.waitForTimeout(500); ok((await labels()).join() === "6,4,5", "sizes on the folded prism: " + (await labels()));
await press("Unfold it"); await rest(); ok((await labels()).length === 6 && !(await labels()).includes("24") && await p.inputValue(".sl-range") === "100", "flat net, edge sizes only: " + (await labels()));
await press("Next step"); await p.waitForTimeout(400); ok((await labels()).filter((x) => x === "24").length === 2 && await words(".sl-steps") === "Top and bottom: 2 × (6 × 4) = 48.", "step 1 fills in two faces");
await press("Show the answer"); await p.waitForTimeout(400); ok((await words(".sl-steps li.ok")) === "Surface area: 48 + 60 + 40 = 148 units².", "the answer: 148"); await p.screenshot({ path: OUT + "/solids-net-" + MODE + ".png", timeout: 60000 });
await p.locator('.mt-sol .mt-b[aria-label="More height"]').click(); await p.waitForTimeout(400); ok(await words(".sl-size span") === "6 by 4 by 6 units" && !(await p.locator(".sl-steps:visible").count()), "a new size hides the answer");
ok((await p.$$(".mt-sol .mt-go:not([hidden])")).length === 1, "one amber button"); await press("Fold it back up"); await rest(); ok(await p.inputValue(".sl-range") === "0" && (await labels()).join() === "6,4,6", "folds back up");
await press("Fill"); ok((await words(".sl-name")).startsWith("Fill it with layers"), "Fill starts empty"); for (let i = 0; i < 3; i++) { await press("Add a layer"); await p.waitForTimeout(200); } await rest();
ok(await words(".sl-name") === "3 layers of 24 cubes: 72 so far.", "3 layers: 72 cubes"); await shape(5); await press("Pour one in"); await press("Pour one in"); await press("Pour one in"); await rest();
ok(await words(".sl-name") === "3 cones fill the whole cylinder." && await p.locator(".mt-sol .mt-b:visible", { hasText: "Empty it" }).count() === 1, "3 cones fill the cylinder");
await p.evaluate(() => { window.__k = 0; document.addEventListener("keydown", () => window.__k++); }); await p.focus(".sl-cv"); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(900);
ok(await p.evaluate(() => window.__k) === 0, "arrow keys turn the solid and never reach the board's slide keys");
{ const b = await p.locator(".sl-cv").boundingBox(), at = await labels(), pos = () => p.$eval(".sl-over text", (e) => e.getAttribute("y")), y = await pos(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2 + 60, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(500); ok(at.length && await pos() !== y, "a drag turns it"); await p.click(".sl-turn"); await rest(); }
{ // with every step up, at the biggest numbers, the answer is still on the board (it was cut off at the bottom in the first try)
    const low = await p.evaluate(async () => {
        const out = [], q = (c) => [...document.querySelectorAll(".mt-sol " + c)], hit = (t) => q(".mt-b").find((b) => b.offsetParent && b.textContent.trim() === t).click(), edge = document.getElementById("stage").getBoundingClientRect().bottom;
        for (const v of ["Slice", "Unfold", "Fill"]) { hit(v); for (let i = 0; i < 7; i++) { q(".sl-shape")[i].click(); for (const big of v === "Slice" ? [0] : [0, 1]) {
            if (big) for (let k = 0; k < 8; k++) q('.sl-sizes .mt-sb[aria-label^="More"]').forEach((b) => { if (b.offsetParent && !b.disabled) b.click(); });
            hit(v === "Slice" ? "Name the slice" : "Show the answer"); await new Promise((r) => setTimeout(r, 30));
            const d = Math.max(q(".sl-strip")[0].getBoundingClientRect().bottom, q(".mt-side")[0].getBoundingClientRect().bottom) - edge; if (d > -4) out.push(v + " " + i + (big ? " big" : "") + ": " + Math.round(d) + " px over");
        } } } return out;
    });
    ok(!low.length, "the answer stays on the board: " + low.join("; "));
}
{ // every label fits its button and nothing hangs out of the panel, on every shape and view
    const bad = []; for (const v of ["Slice", "Unfold", "Fill"]) { await p.click('.sl-tab:has-text("' + v + '")'); for (let i = 0; i < 7; i++) { await shape(i); await p.waitForTimeout(60); bad.push(...await p.evaluate(([v, i]) => { const R = document.querySelector(".mt-sol").getBoundingClientRect(), o = []; document.querySelectorAll(".mt-sol .mt-b, .mt-sol .sl-size, .mt-sol .sl-q").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (e.scrollWidth > e.clientWidth + 1 || r.right > R.right + 1)) o.push(v + i + " " + e.textContent); }); return o; }, [v, i])); } } ok(!bad.length, "labels fit their buttons: " + bad.join("; "));
}
{ // a student's own copy: hidden until they check a guess
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push("student copy: " + e.message)); await p.goto(BASE + "/privacy.html");
    await p.setContent('<link rel="stylesheet" href="' + BASE + '/css/manip.css"><body style="font-size:18px;color:#0B1D45"><div class="card tool-mt psty plight" style="width:700px;background:#fff"><div class="in" id="x"></div></div>');
    await p.evaluate(async (B) => { const M = await import(B + "/js/manipPanels.js?t=1"), C = await import(B + "/js/manipCore.js?t=1"), S = { tools: { mt: { sol: C.cleanMt({ sol: { v: "net", sh: "box", f: 100, yaw: 0, pitch: 0 } }).sol } } }, a = { S, student: true, push: () => M.mtBody(a, "sol") }; document.getElementById("x").appendChild(M.mtBody(a, "sol")); }, BASE).catch((e) => errs.push("student copy: " + e.message));
    await p.waitForSelector(".mt-guess"); ok(await p.$eval(".mt-gq", (e) => e.textContent) === "Unfold the rectangular prism. What is its surface area?", "a student is asked for the surface area");
    ok(!(await p.locator(".mt-b:visible", { hasText: "Show the answer" }).count()), "no answer button on a student's copy"); await p.fill(".mt-gin", "120"); await p.click(".mt-gf .mt-go"); ok((await p.$eval(".mt-gres", (e) => e.textContent)).startsWith("Not yet"), "a wrong guess: not yet");
    await p.fill(".mt-gin", "148"); await p.click(".mt-gf .mt-go"); await p.waitForTimeout(300); ok((await p.$eval(".sl-steps", (e) => e.textContent)).includes("148"), "a right guess opens the steps");
}
assert.deepEqual(errs, []); console.log(n, "passed, no page errors"); await browser.close();

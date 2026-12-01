// Worksheet Styles, Phase 1 (Dec 1): Math Maze, Secret Message, Mystery Picture, Practice + Answer Bank, built from the
// standards Question Bank. Builds many versions on several standard sets and checks what makes each one self-checking,
// that every problem is a bank problem with the bank's answer, and that the page works (print, Word, What fits).
// Demo, nothing saved. node tools/board/worksheets.test.mjs <shots>
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true }), p = await ctx.newPage();
p.on("pageerror", (e) => errs.push(e.message));
await p.goto("http://127.0.0.1:5000/worksheets.html?demo"); await p.waitForSelector(".ws-style");
let checks = 0;

/* ---------- the rules, on many builds ---------- */
const res = await p.evaluate(async () => {
    const W = await import("/js/worksheetStyles.js?v=1"), { loadStdBank, inClass } = await import("/js/stdBank.js?v=6");
    const bank = await loadStdBank(), bad = [], made = { maze: 0, riddle: 0, pixel: 0, bank: 0 }, short = [];
    const key = (x) => x.std + "|" + x.q;
    const sets = [["8th", ["8.5", "8.11", "8.14"]], ["8th", ["8.14", "8.11"]], ["7th", ["7.4", "7.5"]], ["7th", ["7.6", "7.7", "7.8"]], ["8th-acc", ["8.11", "8.14", "Alg I.11"]]];
    for (const [cls, codes] of sets) {
        const items = bank.filter((x) => inClass(x, cls) && codes.includes(x.std)), real = new Map(items.map((x) => [key(x), x]));
        for (let seed = 1; seed <= 12; seed++) for (const style of ["maze", "riddle", "pixel", "bank"]) {
            const b = W.buildStyle(style, items, { seed, levels: seed % 3 ? "sub" : "mixed", clsLabel: cls, codes });
            const tag = style + " " + cls + " " + codes.join(",") + " #" + seed;
            if (b.error) { short.push(tag + ": " + b.error); continue; }
            made[style]++;
            b.used.forEach((x) => { const r = real.get(key(x)); if (!r || r.a !== x.a) bad.push(tag + ": not a bank problem " + x.q); });
            const N = W.norm, d = b.data;
            if (style === "maze") {
                const { rows, cols, path, label, prob, k } = d, nb = (c) => { const y = Math.floor(c / cols), x = c % cols; return [[y + 1, x], [y, x + 1], [y - 1, x], [y, x - 1]].filter(([a, q]) => a >= 0 && q >= 0 && a < rows && q < cols).map(([a, q]) => a * cols + q); };
                if (path[0] !== 0 || path[k] !== rows * cols - 1) bad.push(tag + ": start/finish corners");
                if (k < 9 || k > 12) bad.push(tag + ": path length " + k);
                for (let i = 0; i < k; i++) {   // from each step, exactly one touching box shows the right answer, and it is the next step
                    const ans = N(prob[path[i]].a), hits = nb(path[i]).filter((m) => label[m] && N(label[m]) === ans);
                    if (hits.length !== 1 || hits[0] !== path[i + 1]) bad.push(tag + ": step " + (i + 1) + " has " + hits.length + " ways on");
                }
                label.forEach((l, c) => { if (!path.includes(c) && prob[c] && nb(c).some((m) => label[m] && N(label[m]) === N(prob[c].a))) bad.push(tag + ": a dead end opens a path"); });
                const labs = label.filter((l, c) => c !== path[0]).map(N); if (new Set(labs).size !== labs.length) bad.push(tag + ": two boxes show the same answer");
            }
            if (style === "riddle") {
                const letters = [...new Set(d.riddle.a.replace(/[^A-Z]/g, ""))];
                if (letters.length !== d.probs.length) bad.push(tag + ": letters vs problems");
                const box = d.code.concat(d.extra).map((c) => N(c.v)); if (new Set(box).size !== box.length) bad.push(tag + ": code box repeats an answer");
                d.extra.forEach((c) => { if (letters.includes(c.l)) bad.push(tag + ": a wrong answer gives a punchline letter"); });
                d.code.forEach((c, i) => { if (N(c.v) !== N(d.probs[i].a)) bad.push(tag + ": code box answer"); });
            }
            if (style === "pixel") {
                const right = new Set(d.byColor.flat().map((x) => N(x.a)));
                d.pic.grid.forEach((row, y) => [...row].forEach((ch, x) => {
                    const v = N(d.cellsLabel[y][x]);
                    if (ch === "." && right.has(v)) bad.push(tag + ": a white square shows a right answer");
                    if (ch !== "." && !d.byColor[+ch - 1].some((p) => N(p.a) === v)) bad.push(tag + ": a colored square shows another color's answer");
                }));
                d.byColor.forEach((list, ci) => list.forEach((q) => { if (!d.cellsLabel.flat().some((v, i) => N(v) === N(q.a) && d.pic.grid.join("")[i] === String(ci + 1))) bad.push(tag + ": answer " + q.a + " never appears in its color"); }));
                if (d.byColor.flat().some((x) => !/[0-9a-z]/i.test(x.a))) bad.push(tag + ": a symbol-only answer");
            }
            if (style === "bank") {
                const box = d.box.map(N); d.probs.forEach((q) => { if (!box.includes(N(q.a))) bad.push(tag + ": answer missing from the bank"); });
                if (new Set(box).size !== box.length) bad.push(tag + ": the answer bank repeats");
            }
            const txt = b.sheet.textContent; if (/which of the following/i.test(txt)) bad.push(tag + ": a question that needs its choices");
            if (/undefined|\[object|NaN/.test(txt + b.key.textContent)) bad.push(tag + ": undefined text");
        }
    }
    return { bad, made, short };
});
assert.deepEqual(res.bad.slice(0, 10), [], res.bad.slice(0, 10).join("\n")); checks++;
assert.ok(res.made.maze >= 40 && res.made.riddle >= 40 && res.made.pixel >= 30 && res.made.bank >= 50, "most builds succeed: " + JSON.stringify(res.made) + "\n" + res.short.slice(0, 6).join("\n")); checks++;

/* ---------- the page ---------- */
await p.click("#pick");
await p.$$eval(".ws-std", (labs) => labs.forEach((l) => { const cb = l.querySelector("input"), code = l.querySelector("b").textContent; if (cb.checked !== ["8.14", "8.11", "8.5"].includes(code)) cb.click(); }));
await p.click("#pick");
assert.deepEqual(await p.$$eval(".ws-chip b", (x) => x.map((y) => y.textContent)), ["8.5", "8.11", "8.14"]); checks++;
assert.equal(await p.$$eval(".ws-fit", (x) => x.length), 4, "What fits on every style"); checks++;
assert.match(await p.textContent(".ws-paper .sheet .sh-sub"), /8th Grade · Standards 8\.5, 8\.11, 8\.14/); checks++;
assert.match(await p.textContent(".ws-paper .sheet .sh-title"), /Math Maze: Mixed Review/); checks++;
const first = await p.textContent(".ws-paper .sheet"); await p.click("#again"); assert.notEqual(await p.textContent(".ws-paper .sheet"), first, "New version changes the sheet"); checks++;
for (const [name, cls] of [["Secret Message", "ws-riddle"], ["Mystery Picture", "ws-pixel"], ["Practice", "ws-bank"], ["Math Maze", "ws-maze"]]) {
    await p.click(".ws-style:has-text('" + name + "')"); await p.waitForSelector(".ws-paper ." + cls);
    await p.click("#view button:has-text('Key')"); assert.ok(await p.$(".ws-paper .sheet.key"), name + " key"); await p.click("#view button:has-text('Student sheet')");
}
checks++;
const [d] = await Promise.all([p.waitForEvent("download"), p.click("#wordSheet")]);
assert.equal(d.suggestedFilename(), "Math Maze - Mixed Review (8th Grade).docx"); checks++;
await p.emulateMedia({ media: "print" }); await p.evaluate(() => { window.print = () => {}; });
await p.click("#printKey"); assert.equal(await p.$eval("main", (m) => getComputedStyle(m).display), "none", "prints the key alone");
assert.ok(await p.$("#wsPrint .sheet.key")); await p.emulateMedia({ media: "screen" }); checks++;
await p.click(".ws-style:has-text('Math Maze')"); await p.screenshot({ path: OUT + "/worksheets.png", fullPage: true });
// too few problems: a plain note, no sheet
await p.click("#pick"); await p.$$eval(".ws-std", (labs) => labs.forEach((l) => { const cb = l.querySelector("input"), code = l.querySelector("b").textContent; if (cb.checked !== (code === "8.13")) cb.click(); })); await p.click("#pick");
assert.match(await p.textContent("#msg"), /Only \d+ problems? on these standards fit a maze/); assert.equal(await p.$(".ws-paper .sheet"), null); checks++;

assert.deepEqual(errs, []);
console.log("worksheets: " + checks + " checks passed (" + JSON.stringify(res.made) + " sheets built and checked)");
await browser.close();

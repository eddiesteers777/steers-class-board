// Fresh numbers on printed worksheets (Phase 3, Dec 4, 2026). Every style that can use fresh numbers builds on each of the
// six standards with templates, at every level; each build passes the same self-checking rules as bank sheets
// (tools/board/worksheets.test.mjs); keys match the templates' answers; Versions A-D keep the same problem types in the
// same order with new numbers; a reprint code rebuilds the identical sheet and key; one-per-student sheets print first
// names only. Then the page: Bank is the default, the Problems picker, copies, print all, reprint. Demo, nothing saved.
// node tools/fresh/sheets.test.mjs <shots dir> [sample.pdf]
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import assert from "node:assert/strict";
const OUT = process.argv[2] || "./shots", PDF = process.argv[3] || ""; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), errs = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }), p = await ctx.newPage();
p.on("pageerror", (e) => errs.push(e.message));
await p.goto("http://127.0.0.1:5000/worksheets.html?demo"); await p.waitForSelector(".ws-style");
let checks = 0;

/* ---------- the rules, on many fresh builds ---------- */
const res = await p.evaluate(async () => {
    const W = await import("/js/worksheetStyles.js?v=6"), S = await import("/js/freshSheets.js?v=2"), F = await import("/js/fresh.js?v=2"), PICS = await import("/js/freshPics.js?v=1");
    const STD = [["7th", "7.4"], ["7th", "7.5"], ["7th", "7.9"], ["8th", "8.11"], ["8th-acc", "Alg I.11"], ["8th-acc", "Alg I.13"], ["7th", "7.4|7.5|7.9"], ["8th-acc", "8.11|Alg I.11|Alg I.13"]];   // one standard at a time, then together
    const STY = W.STYLES.map((s) => s.id).filter((id) => W.styleFit(id) && id !== "spiral");   // Spiral Tide stays bank-only; Graph Gallery uses the picture templates (Phase 5)
    let s0 = 7; const rand = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
    const bad = [], made = {}, hidden = [], alnum = (t) => String(t).replace(/[^0-9A-Za-z]/g, "");
    const tries = {}; let keysChecked = 0, slotsCompared = 0, numbersChanged = 0, reprints = 0;
    for (const [cls, std] of STD) for (const style of STY) for (const levels of ["sub", "mixed", "stretch"]) for (let rep = 0; rep < 3; rep++) {
        const codes = std.split("|"), code = S.makeCode(rand), copies = S.versionCopies(4), fit = W.styleFit(style);
        const tag = style + " " + std + " " + levels + " " + code;
        const o = { levels, clsLabel: cls, codes }, make = (pool, seed) => W.buildStyle(style, pool, Object.assign({}, o, { seed })), cross = style === "maze", pics = W.stylePics(style), B = pics ? PICS : F;
        if (S.freshBuild({ codes, levels, code: "ACD-100", copies: S.versionCopies(1), fit, need: W.styleNeed(style), cross, pics, make }, 4).error) {   /* the page's trial sheet hides this style */ if (!hidden.includes(style + " " + std + " " + levels)) hidden.push(style + " " + std + " " + levels); continue; }   // the page hides this style here
        const got = S.freshBuild({ codes, levels, code, copies, fit, need: W.styleNeed(style), cross, pics, make });
        if (got.error) { bad.push(tag + ": " + got.error); continue; }
        const builds = got.builds, nums = got.numbers; tries[got.tries] = (tries[got.tries] || 0) + 1;
        made[style] = (made[style] || 0) + 1;
        builds.forEach((b, ci) => {
            // keys match the templates: rebuild each problem from its template and its seed
            b.used.forEach((x, ui) => {
                // match text and choices: a picture question can repeat its text with other choices
                const j = x.id.split("#")[1]; let hit = null;
                for (let a = 0; a < 16 && !hit; a++) { const q = B.build(x.t, nums + "|" + copies[ci].seed + "|" + j + "|" + a); if (q && q.q === x.q && q.ch.join() === (x.choices || []).join()) hit = q; }
                if (!hit || hit.a !== x.a) bad.push(tag + ": not the template's answer " + x.q);
                if (!(style === "maze" && ui >= b.data.k) && !alnum(b.key.textContent).includes(alnum(x.a))) bad.push(tag + ": the key does not show " + x.a);
                keysChecked++;
            });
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
                if (style === "quest") {   // one way on from every station; every wrong choice to its own Detour; every Detour back to its station
                    const { boxes, sBox, dBox, fin } = d, nums = boxes.map((x) => x.n).sort((a, z) => a - z);
                    if (nums.join() !== [...Array(13).keys()].map((i) => i + 1).join()) bad.push(tag + ": box numbers");
                    boxes.filter((x) => x.kind === "station").forEach((x) => {
                        const next = x.i + 1 < sBox.length ? sBox[x.i + 1] : fin, right = x.routes.filter((rt) => rt.go === next);
                        if (right.length !== 1 || !right[0].right || N(x.x.choices[x.routes.indexOf(right[0])]) !== N(x.x.a)) bad.push(tag + ": station " + x.i + " right route");
                        if (x.routes.some((rt) => !rt.right && rt.go !== dBox[x.i])) bad.push(tag + ": a wrong choice skips the detour");
                    });
                    boxes.filter((x) => x.kind === "detour").forEach((x) => { if (x.back !== sBox[x.i] || !x.hint) bad.push(tag + ": detour back/hint"); });
                }
                if (style === "chart") {
                    const right = d.probs.map((x) => N(x.a)); if (d.probs.length !== d.shape.pts.length) bad.push(tag + ": one answer per corner");
                    d.decoy.forEach((v) => { if (right.includes(N(v))) bad.push(tag + ": a decoy dot is a right answer"); });
                    const all = d.dots.map((x) => N(x.v)); if (new Set(all).size !== all.length) bad.push(tag + ": two dots show the same answer");
                    d.dots.filter((x) => x.i < 0).forEach((x) => { if (d.shape.pts.some((q) => Math.hypot(q[0] - x.p[0], q[1] - x.p[1]) <= 11)) bad.push(tag + ": a decoy sits on the drawing"); });
                }
                if (style === "vault") {
                    d.rows.forEach((w) => { if (new Set(w.digits).size !== w.digits.length) bad.push(tag + ": repeated digit on one problem"); if (N(w.x.choices[w.m.right]) !== N(w.x.a)) bad.push(tag + ": vault right choice"); });
                    if (d.code !== d.rows.map((w) => w.digits[w.m.right]).join("") || d.code.length !== 6) bad.push(tag + ": code");
                }
                if (style === "truths") d.rounds.forEach((rd) => {
                    const lie = rd.cards[rd.lieAt]; if (!lie.lie || N(rd.wrong) === N(lie.x.a) || !(lie.x.choices || []).some((c) => N(c) === N(rd.wrong))) bad.push(tag + ": the lie is not one of its own wrong choices");
                    rd.cards.forEach((c, j) => { if (j !== rd.lieAt && N(c.shown) !== N(c.x.a)) bad.push(tag + ": a truth is not true"); });
                });
                if (style === "shootout") { const all = d.A.concat(d.B).map((x) => N(x.a)); if (d.A.length !== 6 || d.B.length !== 6 || new Set(all).size !== 12) bad.push(tag + ": 6 different shots each"); }
                if (style === "mast") { if (d.rows.length < 3) bad.push(tag + ": rungs"); d.rows.forEach((w) => w.row.forEach((x) => { if (x.std !== w.code) bad.push(tag + ": a rung off its standard"); })); d.rows.flatMap((w) => w.row).forEach((x) => { if (!d.box.map(N).includes(N(x.a))) bad.push(tag + ": answer missing from the bank"); }); }
                if (style === "spiral") { const early = d.list.filter((x) => !codes.includes(x.std)).length; if (early < 4) bad.push(tag + ": too few earlier problems (" + early + ")"); }
                if (style === "gallery") {
                    if (b.sheet.querySelectorAll(".ws-gcard").length !== d.pics.length || !b.sheet.querySelector(".fig, .fig-table, .fig-graph, svg")) bad.push(tag + ": picture cards");
                    b.key.querySelectorAll(".ws-gcard").forEach((card, i) => { const lis = [...card.querySelectorAll(".ws-vch li")], at = lis.findIndex((li) => li.classList.contains("right")); if (lis.filter((li) => li.classList.contains("right")).length !== 1 || d.pics[i].choices[at] !== d.pics[i].a) bad.push(tag + ": key circle " + i); });   // the circled choice is the bank's answer
                    if (/\[\[/.test(b.sheet.textContent)) bad.push(tag + ": a picture did not draw");
                }
                const txt = b.sheet.textContent; if (/which of the following/i.test(txt)) bad.push(tag + ": a question that needs its choices");
                if (/undefined|\[object|NaN/.test(txt + b.key.textContent)) bad.push(tag + ": undefined text");
        });
        // versions: the same slots (template + place) in the same order, new numbers
        const ids = (b) => (b.data.prob ? b.data.prob.map((x) => x ? x.id : "") : b.used.map((x) => x.id)).join(",");
        builds.slice(1).forEach((b, ci) => {
            if (ids(b) !== ids(builds[0])) bad.push(tag + ": Version " + "BCD"[ci] + " has different problem types or order");
            b.used.forEach((x, k) => { slotsCompared++; if (x.q !== builds[0].used[k].q) numbersChanged++; if (x.t !== builds[0].used[k].t) bad.push(tag + ": type changed at " + k); });
        });
        // reprint: the same code rebuilds the identical sheets and keys
        if (rep === 0) {
            const again = S.freshBuild({ codes, levels, code, copies, fit, need: W.styleNeed(style), cross, pics, make }).builds;
            const H = (n) => n.outerHTML.replace(/\b(fa|fm|fn)\d+/g, "f#");   // a picture's arrowhead id counts up per drawing (unique on the page); nothing else may differ
            again.forEach((b, ci) => { if (H(b.sheet) !== H(builds[ci].sheet) || H(b.key) !== H(builds[ci].key)) bad.push(tag + ": reprint differs"); else reprints++; });
        }
    }
    // Both: the bank's problems plus fresh ones, every style (Spiral and Gallery included, from the bank)
    const { loadStdBank, inClass } = await import("/js/stdBank.js?v=7"), bank = await loadStdBank(), both = [];
    for (const style of W.STYLES.map((s) => s.id)) {
        const code = S.makeCode(rand), f = W.styleFit(style), codes = ["7.4", "7.5"];
        const fresh = f ? S.freshSet({ codes, levels: "sub", code, copies: S.versionCopies(1), fit: f, need: W.styleNeed(style), pics: W.stylePics(style) }).pools[0] : [];
        const items = bank.filter((x) => inClass(x, "7th") && codes.includes(x.std)).concat(fresh);
        const earlier = bank.filter((x) => inClass(x, "7th") && ["7.1", "7.2", "7.3"].includes(x.std));
        const b = W.buildStyle(style, style === "gallery" ? items.filter((x) => /\[\[/.test(x.q)) : items, { seed: S.layoutSeed(code), levels: "sub", clsLabel: "7th", codes, spiral: { codes: ["7.1", "7.2", "7.3"], items: earlier } });
        both.push(style + (b.error ? " ERROR " + b.error : " " + b.used.filter((x) => x.fresh).length + " fresh of " + b.count));
    }
    // a full period, one sheet per student: 26 students (two pairs share a first name) still line up
    const kids = S.nameCopies(["Ava R.", "Ava T.", "Ben S.", "Ben K.", ...Array.from({ length: 22 }, (_, i) => "Kid" + String.fromCharCode(65 + i) + " " + String.fromCharCode(65 + i) + ".")]);
    if (kids[0].show !== "Ava R." || kids[2].show !== "Ben S." || kids[4].show !== "KidA") bad.push("names: " + kids.slice(0, 5).map((k) => k.show));
    const period = [];
    for (const [std, style] of [["7.4", "maze"], ["7.5", "bank"], ["7.9", "vault"], ["8.11", "riddle"], ["Alg I.11", "quest"], ["Alg I.13", "truths"]]) {
        const make = (pool, seed) => W.buildStyle(style, pool, { seed, levels: "sub", clsLabel: "x", codes: [std] });
        const got = S.freshBuild({ codes: [std], levels: "sub", code: "QRT-246", copies: kids, fit: W.styleFit(style), need: W.styleNeed(style), cross: style === "maze", make });
        period.push(style + " " + std + ": " + (got.error ? "ERROR " + got.error : got.builds.length + " sheets, try " + got.tries));
        if (got.error) bad.push("period of 26, " + style + " " + std + ": " + got.error);
    }
    return { period, tries, bad, made, hidden, keysChecked, slotsCompared, numbersChanged, reprints, both };
});
console.log("built (style: sets of 4 versions):", JSON.stringify(res.made));
console.log("hidden on the page (too few fresh problems fit):", res.hidden.join("; "));
console.log("Both:", res.both.join("; "));
console.log("a period of 26:", res.period.join("; "));
console.log("layout tries needed to line up 4 versions:", JSON.stringify(res.tries));
assert.deepEqual(res.bad.slice(0, 12), [], res.bad.slice(0, 12).join("\n")); checks++;
assert.ok(res.numbersChanged / res.slotsCompared > 0.95, "versions change the numbers: " + res.numbersChanged + " of " + res.slotsCompared); checks++;
assert.ok(res.reprints > 100, "reprints identical: " + res.reprints); checks++;
for (const std of ["7.4", "7.5", "7.9", "8.11", "Alg I.11", "Alg I.13"]) assert.ok(Object.keys(res.made).length >= 8 && !res.bad.some((b) => b.includes(" " + std + " ")), std); checks++;
assert.ok(!res.both.some((x) => / ERROR /.test(x) && !/gallery/.test(x)), "Both builds every style"); checks++;
console.log("keys checked against templates:", res.keysChecked, "· slots compared across versions:", res.slotsCompared, "(" + res.numbersChanged + " new numbers) · reprints identical:", res.reprints);

/* ---------- the page ---------- */
const CLS_LABEL = { "7th": "7th Grade", "8th": "8th Grade", "8th-acc": "8th Accelerated" };
const pickStds = async (cls, want) => {
    await p.click("#classes button:has-text('" + (CLS_LABEL[cls] || cls) + "')"); await p.click("#pick");
    await p.$$eval(".ws-std", (labs, w) => labs.forEach((l) => { const cb = l.querySelector("input"), code = l.querySelector("b").textContent; if (cb.checked !== w.includes(code)) cb.click(); }), want);
    await p.click("#pick");
};
await pickStds("8th-acc", ["Alg I.3"]);   // Alg I.3 now has fresh templates
assert.ok(!(await p.$eval("#srcRow", (x) => x.hidden)), "Problems picker shows for Alg I.3"); checks++;
await pickStds("7th", ["7.4", "7.5"]);
assert.ok(!(await p.$eval("#srcRow", (x) => x.hidden)), "Problems picker shows"); checks++;
assert.equal(await p.textContent("#src [aria-pressed=true]"), "Bank", "Bank is the default"); checks++;
assert.equal(await p.$(".ws-paper .ws-foot"), null, "bank sheets unchanged (no reprint footer)"); checks++;
await p.click("#src button:has-text('Fresh numbers')");
assert.ok(!(await p.textContent(".ws-styles")).includes("Spiral Tide"), "styles that can't use fresh numbers are hidden"); checks++;
assert.ok((await p.textContent(".ws-styles")).includes("Graph Gallery"), "Graph Gallery shows with fresh numbers (7.4 number lines)"); checks++;
await p.click(".ws-style:has-text('Graph Gallery')"); await p.click("#copies button:has-text('Versions A-B')"); await p.waitForSelector("#copyPick:not([hidden])");
assert.ok((await p.$$eval(".ws-paper .ws-gcard svg.fig", (x) => x.length)) >= 4, "Graph Gallery fresh: number lines drawn on every card"); checks++;
assert.match(await p.textContent(".ws-paper .ws-foot"), /^Version A · Code [A-Z0-9]{3}-\d{3}$/); checks++;
await p.screenshot({ path: OUT + "/sheets-0-gallery.png", fullPage: true });
await p.click(".ws-style:has-text('Practice + Answer Bank')");
await p.click("#copies button:has-text('Versions A-B')");
await p.waitForSelector("#copyPick:not([hidden])");
const footA = await p.textContent(".ws-paper .ws-foot");
assert.match(footA, /^Version A · Code [A-Z0-9]{3}-\d{3}$/, footA); checks++;
const code = footA.split("Code ")[1];
const sheetA = await p.innerHTML(".ws-paper"); await p.selectOption("#copyPick", "1");
assert.match(await p.textContent(".ws-paper .ws-foot"), new RegExp("^Version B · Code " + code + "$")); checks++;
const tA = await p.evaluate((h) => { const d = document.createElement("div"); d.innerHTML = h; return [...d.querySelectorAll(".ws-probs > li")].length; }, sheetA);
assert.equal(tA, await p.$$eval(".ws-paper .ws-probs > li", (x) => x.length), "A and B: same number of problems"); checks++;
await p.screenshot({ path: OUT + "/sheets-1-versions.png", fullPage: true });
await p.emulateMedia({ media: "print" }); await p.evaluate(() => { window.print = () => {}; });
await p.click("#printSheet");
assert.equal(await p.$$eval("#wsPrint .sheet", (x) => x.length), 2, "Print all prints both versions");
assert.equal(await p.$eval("#wsPrint .sheet + .sheet", (x) => getComputedStyle(x).breakBefore), "page", "each on its own page"); checks++;
await p.emulateMedia({ media: "screen" }); await p.waitForTimeout(1700);
// reprint: a new version makes a new code; typing the old code rebuilds the exact sheet
await p.selectOption("#copyPick", "0"); const before = await p.innerHTML(".ws-paper");
await p.click("#again"); const code2 = (await p.textContent(".ws-paper .ws-foot")).split("Code ")[1];
assert.notEqual(code2, code, "New version: a new code"); assert.notEqual(await p.innerHTML(".ws-paper"), before); checks++;
await p.click("#classes button:has-text('8th Grade')");
await p.fill("#reprint", code.toLowerCase().replace("-", " ")); await p.click("#reprintGo");
await p.waitForFunction((c) => (document.querySelector(".ws-paper .ws-foot") || {}).textContent === "Version A · Code " + c, code);
assert.equal(await p.innerHTML(".ws-paper"), before, "Reprint rebuilds the identical sheet"); checks++;
assert.match(await p.textContent("#msg"), new RegExp("Rebuilt from code " + code)); checks++;
await p.fill("#reprint", "ACD-999"); await p.click("#reprintGo"); await p.waitForFunction(() => /No printed set with code ACD-999/.test(document.getElementById("msg").textContent), null, { timeout: 5000 }); checks++;
await p.fill("#reprint", "hello"); await p.click("#reprintGo"); assert.match(await p.textContent("#msg"), /A reprint code looks like/); checks++;
// one per student: first names only, a last initial only for two students with the same first name
await pickStds("8th Grade", ["8.11"]);
await p.click("#src button:has-text('Fresh numbers')"); await p.click(".ws-style:has-text('Practice + Answer Bank')");
await p.click("#copies button:has-text('One per student')"); await p.selectOption("#per", "1st");
await p.waitForSelector("#copyPick:not([hidden])");
const shows = await p.$$eval("#copyPick option", (x) => x.map((y) => y.textContent.replace("Show: ", "")));
assert.deepEqual(shows, ["Ava R.", "Ben", "Ava T.", "Cy", "Dee", "Eli"], "names: " + shows); checks++;
assert.equal(await p.textContent(".ws-paper .ws-who"), "Ava R."); checks++;
await p.selectOption("#copyPick", "1");
const benTxt = await p.textContent(".ws-paper");
assert.ok(benTxt.includes("Ben") && !benTxt.includes("Ben S"), "Ben's sheet: first name only"); checks++;
await p.click("#view button:has-text('Key')"); assert.match(await p.textContent(".ws-paper .sh-title"), /^Key for Ben: /); await p.click("#view button:has-text('Student sheet')"); checks++;
await p.screenshot({ path: OUT + "/sheets-2-students.png", fullPage: true });
assert.deepEqual(errs, [], errs.join("\n")); checks++;

/* ---------- the sample PDF: Versions A and B with keys, then two students' sheets with keys ---------- */
if (PDF) {
    const pages = [];
    await pickStds("7th", ["7.4", "7.5"]); await p.click("#src button:has-text('Fresh numbers')"); await p.click(".ws-style:has-text('Practice + Answer Bank')");
    await p.click("#copies button:has-text('Versions A-B')"); await p.waitForSelector("#copyPick:not([hidden])");
    const grab = async (n) => { for (let i = 0; i < n; i++) { await p.selectOption("#copyPick", String(i)); pages.push(await p.innerHTML(".ws-paper")); await p.click("#view button:has-text('Key')"); pages.push(await p.innerHTML(".ws-paper")); await p.click("#view button:has-text('Student sheet')"); } };
    await grab(2);
    await pickStds("8th Grade", ["8.11"]); await p.click("#src button:has-text('Fresh numbers')"); await p.click(".ws-style:has-text('Practice + Answer Bank')");
    await p.click("#copies button:has-text('One per student')"); await p.selectOption("#per", "1st"); await p.waitForSelector("#copyPick:not([hidden])");
    await grab(2);
    await p.evaluate((list) => { const w = document.getElementById("wsPrint"); w.innerHTML = list.join(""); document.body.dataset.print = "ws"; }, pages);
    await p.emulateMedia({ media: "print" }); await p.pdf({ path: PDF, format: "Letter", margin: { top: "0.5in", bottom: "0.5in", left: "0.5in", right: "0.5in" } });
    console.log("sample PDF:", PDF, pages.length, "sheets");
}
await browser.close();
console.log("fresh worksheets: " + checks + " checks passed");

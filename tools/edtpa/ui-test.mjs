// The edTPA page in a real browser, sample class only: node tools/edtpa/ui-test.mjs [screenshot folder]
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs/promises"; import path from "node:path"; import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(new URL("../..", import.meta.url).pathname), shots = process.argv[2];
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer(async (q, r) => { try { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": T[path.extname(f)] || "text/plain" }).end(await readFile(f)); } catch { r.writeHead(404).end(); } }).listen(0);
const NAMES = /Avery|Jordan|Riley|Mason|Harper|Logan|Quinn|Parker/, b = await chromium.launch();
for (const [name, vp] of [["chromebook", { width: 1366, height: 768 }], ["phone", { width: 390, height: 844 }]]) {
    const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(), errs = []; p.on("pageerror", (e) => errs.push(String(e)));
    await p.goto("http://localhost:" + srv.address().port + "/edtpa.html?demo"); const box = p.locator("#out"), shot = async (n) => { if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/${name}-${n}.png`, fullPage: true }); } };
    // print: keep what the packet held, and make a PDF of it once
    await p.evaluate(() => { window.jobs = []; window.print = () => { window.jobs.push({ title: document.title, text: document.getElementById("packPrint").textContent, imgs: document.querySelectorAll("#packPrint img").length, papers: [...document.querySelectorAll("#packPrint .pk-paper")].map((x) => x.dataset.id), html: document.getElementById("packPrint").innerHTML }); }; });
    const print = async (label) => { const n = await p.evaluate(() => window.jobs.length); await p.getByRole("button", { name: label }).click(); await p.waitForFunction((k) => window.jobs.length > k, n); const j = await p.evaluate(() => window.jobs.at(-1)); assert.ok(!NAMES.test(j.text + j.html.replace(/src="data:[^"]*"/g, "")), "no student name in " + label);
        await p.waitForFunction(() => !document.body.dataset.print);
        if (shots && name === "chromebook") { await p.evaluate((h) => { document.getElementById("packPrint").innerHTML = h; document.body.dataset.print = "pack"; }, j.html); await p.pdf({ path: `${shots}/${j.title}.pdf`, preferCSSPageSize: true }); await p.evaluate(() => { delete document.body.dataset.print; document.getElementById("packPrint").textContent = ""; }); } return j; };
    const fits = async (w) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll: " + w + " " + name);
    // 1. lessons
    await p.locator('[data-k="week5|0"]').click(); assert.ok(await p.getByRole("button", { name: "Print the lesson packet" }).isDisabled());
    await p.locator('[data-k="week5|2"]').click(); assert.match(await box.textContent(), /school day between these/); await p.locator('[data-k="week5|1"]').click(); assert.match(await box.textContent(), /3 lessons in a row/);
    await p.waitForFunction(() => /8\.25/.test(document.getElementById("out").textContent)); await fits("lessons"); await shot("1-lessons");
    const j1 = await print("Print the lesson packet"); assert.equal(j1.papers.filter((x) => x === "les").length, 3); assert.ok(j1.papers.includes("notes0")); assert.ok(!j1.papers.some((x) => /key/.test(x)) && !/TEACHER KEY/.test(j1.text), "never a key");
    // 2. the test
    await p.locator("#perPick select").selectOption("2nd"); assert.match(await p.locator("#steps").textContent(), /3 lessons picked/, "same class, lessons kept");
    await p.getByRole("button", { name: /2\. Class test/ }).click(); await p.locator('[data-k="asg"]').selectOption("t1"); await p.getByText("First try average").waitFor();
    assert.match(await box.textContent(), /First try average60%8 students/); assert.match(await box.textContent(), /After corrections/); assert.match(await box.textContent(), /5 questions aren't marked yet/);
    for (const [k, v] of [[0, "c"], [1, "p"], [2, "p"], [3, "r"], [4, "r"]]) await p.locator(`[data-k="t${k}${v}"]`).click(); assert.doesNotMatch(await box.textContent(), /marked yet/); assert.ok(!NAMES.test(await box.textContent())); await fits("test"); assert.equal(await p.locator(".tpQt").first().evaluate((x) => getComputedStyle(x).backgroundColor), "rgba(0, 0, 0, 0)", "the question is readable"); await p.evaluate(() => scrollTo(0, 0)); await shot("2-test");
    const j2 = await print("Print the test and results"); assert.match(j2.text, /Blank assessment, 10 points/); assert.match(j2.text, /By type of thinking/);
    // 3. focus students
    await p.getByRole("button", { name: /3\. Focus students/ }).click(); for (const [i, n] of [[0, "avery b."], [1, "riley d."], [2, "logan g."]]) await p.locator(`[data-k="f${i}"]`).selectOption("2nd|" + n);
    await p.getByText("2 notes you sent this student").waitFor(); await p.getByText("You haven't sent this student a note").waitFor(); assert.match(await box.textContent(), /My feedback: \[name\], square the −3 first/); assert.match(await box.textContent(), /Fixed it on corrections/); assert.match(await box.textContent(), /haven't sent this student a note/);
    assert.equal(await p.locator('[data-k="f1"] option[value="2nd|avery b."]').count(), 0, "a student is picked once"); await fits("students"); await p.evaluate(() => scrollTo(0, 0)); await shot("3-students");
    const j3 = await print("Print the students' work"); assert.equal(j3.imgs, 0, "no picture until it is checked"); await p.locator(".tpQ input[type=checkbox]").first().check(); const j4 = await print("Print the students' work"); assert.equal(j4.imgs, 1); assert.deepEqual(j4.papers, ["A", "B", "C"]);
    const tall = async () => assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("main button, main select, main input[type=text], main label.tpChk")].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.slice(0, 30))), []);
    // 4. after reteaching
    await p.getByRole("button", { name: /4\. After reteaching/ }).click(); assert.equal(await p.locator('[data-k="again"] option').count(), 2); await p.locator('[data-k="again"]').selectOption("t2"); await p.getByText("Went up").waitFor(); await p.getByText("Squaring a negative number").waitFor();
    assert.match(await box.textContent(), /Same 7 students/); assert.match(await box.textContent(), /1 student took only the first test, so they aren't counted/); assert.match(await box.textContent(), /Student A: \d+% on the first test/); assert.match(await box.textContent(), /\[name\] and two others/); assert.ok(!NAMES.test(await box.textContent())); await fits("after"); await tall(); await p.evaluate(() => scrollTo(0, 0)); await shot("4-after");
    const j5 = await print("Print the reteach results"); assert.match(j5.text, /7 students who finished both/); assert.match(j5.text, /Small group/);
    // 5. key words
    await p.getByRole("button", { name: /5\. Key words/ }).click(); assert.match(await box.textContent(), /Words for the standards in your lessons/); assert.equal(await p.locator('.tpWord[aria-pressed="true"]').count(), 0, "nothing is picked for him");
    for (const w of ["function", "input", "f(x)"]) { await p.locator('[data-k="wnew"]').fill(w); await p.getByRole("button", { name: "Add", exact: true }).click(); } await p.getByText("2 of 8 in the class typed it").waitFor();
    assert.equal(await p.locator('[data-k="uCfunction"]').isDisabled(), true); await p.locator('[data-k="uAf(x)"]').click(); assert.equal(await p.locator('[data-k="uAf(x)"]').getAttribute("aria-pressed"), "true"); assert.ok(!NAMES.test(await box.textContent())); await fits("words"); await tall(); await p.evaluate(() => scrollTo(0, 0)); await shot("5-words");
    const j6 = await print("Print the key words"); assert.match(j6.text, /Seen/); assert.match(j6.text, /Typed/);
    const small = await p.evaluate(() => [...document.querySelectorAll("main button, main select, main label.tpChk")].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.slice(0, 30))); assert.deepEqual(small, []); assert.deepEqual(errs, []); await p.context().close();
}
await b.close(); srv.close(); console.log("edTPA page: ok");

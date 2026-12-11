// Dec 11 (Eddie): sort the students on an assignment's Heatmap, Stats and Students tabs. ?demo (sample students).
// Run: PLAYWRIGHT=<path to playwright> node tools/assign/sort-e2e.mjs [shots dir]   (a local server on :5000)
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw, OUT = process.argv[2];
const browser = await chromium.launch(), errs = [];
async function open(vp) {
    const p = await browser.newPage({ viewport: vp }); p.on("pageerror", (e) => errs.push(String(e)));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    await p.goto("http://127.0.0.1:5000/assign.html?demo"); await p.waitForSelector(".asCard", { timeout: 30000 });
    await p.click(".asCard:has-text('Slope and rate of change practice')"); await p.waitForSelector(".asResTabs", { timeout: 15000 });
    return p;
}
const p = await open({ width: 1366, height: 900 });
const tab = async (t) => { await p.click(".asResTabs button:has-text('" + t + "')"); await p.waitForTimeout(300); };
const sortBy = async (v) => { await p.selectOption(".asSortBy select", v); await p.waitForTimeout(300); };
const pctOf = (s) => { const m = /(\d+)%/.exec(s || ""); return m ? +m[1] : null; };
const heat = () => p.$$eval(".asHeat tbody tr.asRow td.asNm", (tds) => tds.map((td) => ({ nm: td.querySelector("b").textContent, s: td.querySelector("small").textContent })));
const stu = () => p.$$eval(".asTbl:not(.asHeat):not(.asStats) tbody tr.asRow", (trs) => trs.map((tr) => tr.classList.contains("none") ? { nm: tr.querySelector("td").textContent.replace(/Not started.*/, ""), s: "" } : { nm: tr.querySelector("td.asNm b").textContent, s: tr.querySelector("td.asG").textContent }));
const firsts = (L) => L.map((x) => x.nm.split(" ")[0]), lasts = (L) => L.map((x) => x.nm.split(" ").pop());
const sorted = (a, f) => JSON.stringify(a) === JSON.stringify([...a].sort(f));
const byS = (asc) => (L) => { const on = L.filter((x) => pctOf(x.s) != null), off = L.filter((x) => pctOf(x.s) == null);
    assert.ok(L.slice(on.length).every((x) => pctOf(x.s) == null), "not started go last"); return sorted(on.map((x) => pctOf(x.s)), asc ? (a, b) => a - b : (a, b) => b - a) && off.length + on.length === L.length; };

await tab("Heatmap"); assert.ok(await p.$(".asSortBy select"), "a Sort box on the Heatmap");
const roster = await heat(); console.log("heat roster:", roster.map((x) => x.nm + x.s).join(" | "));
await sortBy("first"); const hf = await heat(); assert.ok(sorted(firsts(hf), (a, b) => a.localeCompare(b)), "heatmap by first name: " + firsts(hf));
await sortBy("last"); const hl = await heat(); assert.ok(sorted(lasts(hl), (a, b) => a.localeCompare(b)), "heatmap by last name: " + lasts(hl));
await sortBy("low"); const hlo = await heat(); console.log("heat low:", hlo.map((x) => x.nm + x.s).join(" | ")); assert.ok(byS(true)(hlo), "heatmap lowest first");
await sortBy("high"); const hhi = await heat(); assert.ok(byS(false)(hhi), "heatmap highest first");
assert.equal(hhi.length, roster.length, "same students");
if (OUT) await p.screenshot({ path: OUT + "/sort-heat-high.png", fullPage: true });
await tab("Students"); assert.equal(await p.$eval(".asSortBy select", (s) => s.value), "high", "the choice carries to the Students tab");
const sh = await stu(); console.log("students high:", sh.map((x) => x.nm + " " + x.s).join(" | ")); assert.ok(byS(false)(sh), "students highest first");
await sortBy("low"); assert.ok(byS(true)(await stu()), "students lowest first");
await sortBy("first"); { const L = (await stu()).filter((x) => x.s); assert.ok(sorted(firsts(L), (a, b) => a.localeCompare(b)), "students by first name: " + firsts(L)); }
await tab("Stats"); assert.ok(await p.$(".asSortBy select"), "a Sort box on Stats");
const st = await p.$$eval(".asStats tbody tr td.asNm", (t) => t.map((x) => x.textContent)); assert.ok(sorted(st.map((x) => x.split(" ")[0]), (a, b) => a.localeCompare(b)), "stats by first name: " + st);
await tab("Problem log"); assert.equal(await p.$(".asSortBy select"), null, "no Sort box on the problem log");
// remembered after a reload
await tab("Heatmap"); await sortBy("low"); await p.reload(); await p.waitForSelector(".asCard", { timeout: 30000 });
await p.click(".asCard:has-text('Slope and rate of change practice')"); await p.waitForSelector(".asResTabs"); await tab("Heatmap");
assert.equal(await p.$eval(".asSortBy select", (s) => s.value), "low", "remembered after a reload");
// phone
const ph = await open({ width: 390, height: 844 }); await ph.click(".asResTabs button:has-text('Heatmap')").catch(() => {}); await ph.waitForTimeout(400);
const ov = await ph.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(ov <= 1, "no sideways scroll on a phone (" + ov + ")");
const box = await ph.$eval(".asSortBy select", (s) => { const r = s.getBoundingClientRect(); return [r.left, r.right, innerWidth]; }); assert.ok(box[1] <= box[2] + 1, "the Sort box fits on a phone " + box);
if (OUT) await ph.screenshot({ path: OUT + "/sort-phone.png" });
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("sort e2e passed");

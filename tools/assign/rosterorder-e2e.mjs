// Dec 17 (Eddie: "the roster order to be the exact order that is on the roster page ... even after I edit it").
// On Grades and Assignments (?demo, sample students): "Roster order" is the roster as it is now, even with a PowerSchool
// order saved; "PowerSchool order" is its own Sort choice, only for a period with one saved; moving a name on the
// roster moves it on screen, and every score stays with its name.
// Run: PLAYWRIGHT=<path to playwright> node tools/assign/rosterorder-e2e.mjs [shots dir]   (a local server on :5000)
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw, OUT = process.argv[2];
const browser = await chromium.launch(), errs = [];
let n = 0; const ok = (msg) => console.log("  ok " + ++n + " " + msg);
async function page(url, ready) {
    const p = await browser.newPage({ viewport: { width: 1366, height: 900 } }); p.on("pageerror", (e) => errs.push(String(e)));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
    await p.addInitScript(() => { try { localStorage.removeItem("anchorboard-asg-rsort"); } catch (e) { /* none */ } });
    await p.goto("http://127.0.0.1:5000/" + url); await p.waitForSelector(ready, { timeout: 30000 });
    return p;
}
// the demo pages keep their data in js/localStore.js (this tab only): read and write it the way the Rosters page would
const docOf = (p, path) => p.evaluate(async (path) => { const s = await import("/js/localStore.js?v=57"); return new Promise((res) => { const un = s.watch(path, (x) => { res(x.data || null); setTimeout(() => un && un(), 0); }); }); }, path);
const put = (p, path, data) => p.evaluate(async ([path, data]) => { const s = await import("/js/localStore.js?v=57"); await s.save(path, data); }, [path, data]);
const short = (p, names) => p.evaluate(async (names) => (await import("/js/vaultCore.js?v=79")).shortNames(names), names);
const opts = (p, sel) => p.$$eval(sel + " option", (os) => os.map((o) => o.textContent + (o.selected ? "*" : "")));

/* ---------- Grades ---------- */
{
    const p = await page("grades.html?demo", "td.gbNm");
    await p.$eval("#periodTabs button[data-k='1st']", (b) => b.click()); await p.waitForTimeout(300);
    const rows = () => p.$$eval("tr:has(td.gbNm)", (trs) => trs.map((tr) => ({ nm: tr.querySelector(".gbName").textContent, g: tr.querySelector(".gbTerm").textContent })));
    const all = await docOf(p, "rosters/all"), roster = all.periods["1st"], shown = await short(p, roster);
    const r0 = await rows();
    assert.deepEqual(r0.map((r) => r.nm), shown, "Roster order = the roster"); ok("Grades: Roster order is the roster's order");
    assert.deepEqual(await opts(p, ".gbSortBy select"), ["Roster order*", "First name A–Z", "Last name A–Z", "Score: lowest first", "Score: highest first"]);
    ok("Grades: no PowerSchool order choice while none is saved");
    // a PowerSchool order saved for 1st period (as the import saves it: roster names in file order)
    const fileOrd = shown.slice().reverse(); await put(p, "rosters/order", { per: { "1st": fileOrd }, at: Date.now() }); await p.waitForTimeout(400);
    assert.deepEqual((await rows()).map((r) => r.nm), shown, "still the roster with a PowerSchool order saved"); ok("Grades: Roster order stays the roster with a PowerSchool order saved");
    assert.deepEqual(await opts(p, ".gbSortBy select"), ["Roster order*", "PowerSchool order", "First name A–Z", "Last name A–Z", "Score: lowest first", "Score: highest first"]);
    ok("Grades: PowerSchool order is its own choice once saved");
    await p.selectOption(".gbSortBy select", "file"); await p.waitForTimeout(300);
    assert.deepEqual((await rows()).map((r) => r.nm), fileOrd); ok("Grades: PowerSchool order lists the file's order");
    // 2nd period has no saved order: PowerSchool order shows (and sorts) as Roster order there
    await p.$eval("#periodTabs button[data-k='2nd']", (b) => b.click()); await p.waitForTimeout(300);
    assert.equal((await opts(p, ".gbSortBy select"))[0], "Roster order*"); assert.deepEqual((await rows()).map((r) => r.nm), await short(p, all.periods["2nd"]));
    ok("Grades: a period with no saved order shows Roster order");
    await p.$eval("#periodTabs button[data-k='1st']", (b) => b.click()); await p.waitForTimeout(300);
    await p.selectOption(".gbSortBy select", "roster"); await p.waitForTimeout(300);
    // the Rosters page edited: the last name moved to the top, a new name added in the middle
    const edited = [roster[roster.length - 1], ...roster.slice(0, 3), "Zoe Q.", ...roster.slice(3, -1)];
    await put(p, "rosters/all", { periods: Object.assign({}, all.periods, { "1st": edited }) }); await p.waitForTimeout(500);
    const r1 = await rows();
    assert.deepEqual(r1.map((r) => r.nm), await short(p, edited), "follows the edit"); ok("Grades: Roster order follows a roster edit at once (moved and added names)");
    const gOf = (L) => Object.fromEntries(L.map((r) => [r.nm, r.g]));
    const before = gOf(r0), after = gOf(r1); Object.keys(before).forEach((k) => assert.equal(after[k], before[k], k + " keeps the same grade"));
    ok("Grades: every student keeps the same grade after the move");
    await p.selectOption(".gbSortBy select", "file"); await p.waitForTimeout(300);
    assert.deepEqual((await rows()).map((r) => r.nm), [...fileOrd, "Zoe Q."]); ok("Grades: PowerSchool order puts a name the file lacks last");
    if (OUT) await p.screenshot({ path: OUT + "/rosterorder-grades.png", fullPage: true });
    await p.close();
}

/* ---------- Assignments ---------- */
{
    const p = await page("assign.html?demo", ".asCard");
    await p.click(".asCard:has-text('Slope and rate of change practice')"); await p.waitForSelector(".asResTabs", { timeout: 15000 });
    await p.click(".asResTabs button:has-text('Students')"); await p.waitForTimeout(300);
    const per = await p.evaluate(() => { const b = [...document.querySelectorAll(".asResPer button[aria-pressed='true'], .asPerTabs button[aria-pressed='true']")][0]; return b ? b.textContent.replace(" period", "") : "1st"; });
    const stu = () => p.$$eval(".asTbl:not(.asHeat):not(.asStats) tbody tr.asRow", (trs) => trs.map((tr) => tr.classList.contains("none") ? { nm: tr.querySelector("td").textContent.replace(/Not started.*/, "").trim(), s: "" } : { nm: tr.querySelector("td.asNm b").textContent.trim(), s: tr.querySelector("td.asG").textContent }));
    const all = await docOf(p, "rosters/all"), roster = all.periods[per], shown = await short(p, roster);
    // the Students tab lists who started first, then who hasn't (each group in the order picked)
    const inOrder1 = (L, order) => { const want = order.filter((x) => L.includes(x)); return JSON.stringify(L) === JSON.stringify(want); };
    const inOrder = (L, order, rows) => { const R = rows || L.map((nm) => ({ nm, s: "x" })); return inOrder1(R.filter((r) => r.s).map((r) => r.nm), order) && inOrder1(R.filter((r) => !r.s).map((r) => r.nm), order); };
    const a0 = await stu();
    assert.ok(a0.length >= 3, "rows shown"); assert.ok(inOrder(null, shown, a0), "Roster order = the roster: " + a0.map((r) => r.nm)); ok("Assignments: Roster order is the roster's order (" + per + " period)");
    assert.ok(!(await opts(p, ".asSortBy select")).includes("PowerSchool order")); ok("Assignments: no PowerSchool order choice while none is saved");
    const fileOrd = shown.slice().reverse(); await put(p, "rosters/order", { per: { [per]: fileOrd }, at: Date.now() }); await p.waitForTimeout(500);
    assert.ok(inOrder(null, shown, await stu())); assert.equal((await opts(p, ".asSortBy select"))[0], "Roster order*");
    assert.ok((await opts(p, ".asSortBy select")).includes("PowerSchool order")); ok("Assignments: Roster order stays the roster; PowerSchool order offered once saved");
    await p.selectOption(".asSortBy select", "file"); await p.waitForTimeout(300);
    { const R = await stu(), L = R.map((r) => r.nm); assert.ok(inOrder(null, fileOrd, R), "file order: " + L + " want " + fileOrd + " sel " + await p.$eval(".asSortBy select", (s) => s.value)); } ok("Assignments: PowerSchool order lists the file's order");
    await p.selectOption(".asSortBy select", "roster"); await p.waitForTimeout(300);
    // the Grade table (every assignment for the period, from each assignment's saved results), before the edit
    const grid = () => p.$$eval("table.asGrid tbody tr", (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
    // saved results for this assignment, as the page saves them (res.rows: each student's roster spot and name when saved)
    const idx = await docOf(p, "asg/index"), meta = idx.list.find((m) => m.title === "Slope and rate of change practice"), def0 = await docOf(p, "asg/a_" + meta.id);
    const seeded = shown.map((nm, ni) => ({ key: per + "|#" + ni, per, ni, nm, g: Math.round((0.41 + ni * 0.07) * 100) / 100, c: 1, s: 1 }));
    await put(p, "asg/a_" + meta.id, Object.assign({}, def0, { res: Object.assign({}, def0.res || {}, { rows: seeded }) }));
    await p.$eval("#views [data-v='table']", (b) => b.click()); await p.waitForSelector("table.asGrid", { timeout: 15000 });
    await p.$eval(".asPerTabs", (box, per) => [...box.querySelectorAll("button")].find((b) => b.textContent === per + " period").click(), per); await p.waitForTimeout(400);
    const g0 = await grid(); assert.ok(g0.some((r) => r.slice(1).some((c) => /\d%/.test(c))), "the Grade table has scores: " + JSON.stringify(g0.slice(0, 3)));
    // the Rosters page edited: a student who started (4th on the list) moved to the top, and a new name added
    const edited = [roster[3], ...roster.slice(0, 3), "Zoe Quinn", ...roster.slice(4)];
    await put(p, "rosters/all", { periods: Object.assign({}, all.periods, { [per]: edited }) }); await p.waitForTimeout(600);
    const shownE = await short(p, edited), byName = (G) => Object.fromEntries(G.map((r) => [r[0], r.slice(1).join(" | ")]));
    const g1 = await grid(); assert.deepEqual(g1.map((r) => r[0]).slice(0, shownE.length), shownE, "the Grade table follows the edit");
    { const b0 = byName(g0), b1 = byName(g1); Object.keys(b0).forEach((k) => assert.equal(b1[k], b0[k], k + " keeps every score in the Grade table (saved results, before they are saved again)")); }
    assert.ok(!/\d%/.test(byName(g1)[shownE[4]] || ""), "the new name has no scores");
    ok("Assignments Grade table: after the edit, every student keeps their own scores (saved results go by name)");
    if (OUT) await p.screenshot({ path: OUT + "/rosterorder-gradetable.png", fullPage: true });
    // back to the assignment's Students tab
    await p.$eval("#views [data-v='list']", (b) => b.click()); await p.waitForSelector(".asCard", { timeout: 15000 });
    await p.click(".asCard:has-text('Slope and rate of change practice')"); await p.waitForSelector(".asResTabs", { timeout: 15000 });
    await p.click(".asResTabs button:has-text('Students')"); await p.waitForTimeout(300);
    const a1 = await stu();
    assert.ok(inOrder(null, shownE, a1), "follows the edit: " + a1.map((r) => r.nm)); assert.equal(a1.filter((r) => r.s)[0].nm, shownE[0], "the moved student is first");
    ok("Assignments: Roster order follows a roster edit (the moved student is first)");
    const sOf = (L) => Object.fromEntries(L.map((r) => [r.nm, r.s])); const b = sOf(a0), a = sOf(a1);
    Object.keys(b).forEach((k) => assert.equal(a[k], b[k], k + " keeps the same score"));
    ok("Assignments: every student keeps the same score after the move (work follows the name)");
    // the board (room view) has no Sort box and lists Roster order (not checked here: it has its own tests)
    if (OUT) await p.screenshot({ path: OUT + "/rosterorder-assign.png", fullPage: true });
    await p.close();
}
assert.deepEqual(errs, [], "no page errors");
await browser.close(); console.log("roster order e2e: " + n + " checks passed");

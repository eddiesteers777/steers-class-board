// Sorting a scanned stack by its scan codes (js/stackCodes.js): node tools/work/stack.test.mjs. Made-up names only.
import * as S from "../../js/stackCodes.js";
import assert from "node:assert/strict";
import * as T from "../../js/paperTag.js";

const run = { c: 77, per: ["1st"], nm: { "1st": ["Ava R.", "Ben T.", "Cy L."] },
    pp: [{ id: "notes0", label: "Guided notes, Monday", file: "1 Monday - Guided Notes - Product and Quotient Rules (8th Grade)" }, { id: "sg", label: "Study guide", file: "0 Weekly - Study Guide (8th Grade)" }, { id: "sd", label: "Speed dating", file: "0 Weekly - Speed Dating Cards and Recording Sheet (8th Grade)" }] };
const old = { c: 5, per: ["2nd"], nm: { "2nd": ["Dee M."] }, pp: [{ id: "sheet", label: "Bellringer", file: "0 Weekly - Bellringer (Mon-Fri) (8th Grade)" }] };
const ok = (pid, name, extra) => Object.assign({ ok: true, run, per: "1st", paper: run.pp.find((p) => p.id === pid), name }, extra || {});
const no = (why = "nomarks") => ({ ok: false, why });

// a stack: a stray page first, Ava's notes (2 pages), Ben's notes, Ava's guide (2 pages), a smudged band + its page, a spare, Ben's guide
const reads = [no(), ok("notes0", "Ava R."), no(), ok("notes0", "Ben T."), ok("sg", "Ava R."), no(), no("code"), no(), ok("sg", "", { spare: true }), ok("sg", "Ben T.")];
const cps = S.group(reads);
assert.deepEqual(cps.map((c) => [c.pages.join(","), c.name, c.pid, c.look]), [
    ["0", "", "", "lead"], ["1,2", "Ava R.", "notes0", ""], ["3", "Ben T.", "notes0", ""], ["4,5", "Ava R.", "sg", ""], ["6,7", "", "", "code"], ["8", "", "sg", "spare"], ["9", "Ben T.", "sg", ""]]);
assert.ok(S.anyCoded(reads)); assert.ok(!S.anyCoded([no(), no()]));
assert.equal(S.toPick(cps).length, 3);

// titles
assert.equal(S.titleOf(run.pp[0]), "Guided Notes - Product and Quotient Rules");
assert.equal(S.titleOf(run.pp[1]), "Study Guide");
assert.equal(S.titleOf(old.pp[0]), "Bellringer (Mon-Fri)");
assert.equal(S.titleOf({ label: "Quiz" }), "Quiz");

// the table: only papers with a page in the stack, every printed student, Missing counted
let g = S.grid(cps, [old, run]);
assert.equal(g.length, 1); assert.equal(g[0].per, "1st");
assert.deepEqual(g[0].papers.map((p) => p.id), ["notes0", "sg"]);
assert.deepEqual(g[0].notIn, ["Speed dating"]);
assert.deepEqual(g[0].rows.map((r) => [r.name, r.cells.map((c) => c.n).join("")]), [["Ava R.", "11"], ["Ben T.", "11"], ["Cy L.", "00"]]);
assert.equal(g[0].missing, 2);
assert.equal(g[0].rows[0].cells[0].pages, 2);

// the teacher picks: the smudged band is Cy's notes, the spare is Cy's guide, the lead page is not a paper
const picked = cps.map((c, i) => i === 4 ? Object.assign({}, c, { name: "Cy L.", pid: "notes0", run: 77, per: "1st" }) : i === 5 ? Object.assign({}, c, { name: "Cy L." }) : i === 0 ? Object.assign({}, c, { skip: true }) : c);
g = S.grid(picked, [run]);
assert.equal(g[0].missing, 0); assert.equal(S.toPick(picked).length, 0);

// filing: one assignment per paper, pages with their student, a skipped page left out
const plan = S.filePlan(picked, [run]);
assert.deepEqual(plan.map((p) => [p.title, p.pages.map((x) => x.page + ":" + x.s).join(" ")]), [
    ["Guided Notes - Product and Quotient Rules", "1:Ava R. 2:Ava R. 3:Ben T. 6:Cy L. 7:Cy L."],
    ["Study Guide", "4:Ava R. 5:Ava R. 8:Cy L. 9:Ben T."]]);
assert.ok(plan.every((p) => p.per === "1st"));
// nothing picked: the lead page and the smudged copy file as Not sorted, the spare files to its paper with no name
const plan2 = S.filePlan(cps, [run]);
assert.deepEqual(plan2.map((p) => p.title), ["Not sorted (scan codes)", "Guided Notes - Product and Quotient Rules", "Study Guide"]);
assert.deepEqual(plan2[0].pages.map((x) => x.page), [0, 6, 7]);
assert.ok(plan2[2].pages.some((x) => x.page === 8 && x.s === ""));
assert.equal(plan2.reduce((a, p) => a + p.pages.length, 0), reads.length, "no page is lost");

// "+ previous": a page read as its own copy joins the copy before it
const j = S.joinPrev(cps, 4);
assert.deepEqual(j[3].pages, [4, 5, 6, 7]); assert.equal(j.length, cps.length - 1);
assert.equal(S.joinPrev(cps, 0), cps);

// a test page in the stack is its own copy to look at, and does not swallow the next page
const t = S.group([ok("notes0", "Ava R."), no("test"), no()]);
assert.deepEqual(t.map((c) => [c.pages.join(","), c.look]), [["0", ""], ["1,2", "test"]]);
console.log("stack tests passed");

// ---------- step 3: Gradebook columns ----------
{
    const cols = S.gradePlan(S.grid(cps, [run]));
    assert.deepEqual(cols.map((c) => [c.key, c.title]), [["scan:77|notes0|1st", "Guided Notes - Product and Quotient Rules"], ["scan:77|sg|1st", "Study Guide"]]);
    assert.deepEqual(cols[0].rows, { "Ava R.": 100, "Ben T.": 100, "Cy L.": "m" });
    // first send: 100 and M
    let m = S.mergeScores({}, cols[0]);
    assert.deepEqual(m.sc, { "1st|Ava R.": { p: 100, x: "" }, "1st|Ben T.": { p: 100, x: "" }, "1st|Cy L.": { p: null, x: "m" } });
    assert.deepEqual([m.done, m.missing, m.kept], [2, 1, 0]);
    // a later stack with only Cy's paper: Cy goes up to 100, Ava and Ben keep their 100 (never back to M)
    const late = { per: "1st", rows: { "Ava R.": "m", "Ben T.": "m", "Cy L.": 100 } };
    const m2 = S.mergeScores(m.sc, late);
    assert.equal(m2.sc["1st|Cy L."].p, 100); assert.equal(m2.sc["1st|Ava R."].p, 100); assert.equal(m2.sc["1st|Ben T."].p, 100);
    assert.deepEqual([m2.done, m2.missing, m2.kept], [1, 0, 2]);
    // the teacher's own entries win: a typed 7, an Excused and a note stay
    const typed = { "1st|Ava R.": { p: 7, x: "", n: "half done" }, "1st|Cy L.": { p: null, x: "ex" } };
    const m3 = S.mergeScores(typed, cols[0]);
    assert.deepEqual(m3.sc["1st|Ava R."], { p: 7, x: "", n: "half done" }); assert.deepEqual(m3.sc["1st|Cy L."], { p: null, x: "ex" });
    assert.deepEqual(m3.sc["1st|Ben T."], { p: 100, x: "" });
    // a Missing with a note, then the paper comes in: 100, the note kept
    const m4 = S.mergeScores({ "1st|Cy L.": { p: null, x: "m", n: "absent Mon" } }, { per: "1st", rows: { "Cy L.": 100 } });
    assert.deepEqual(m4.sc["1st|Cy L."], { p: 100, x: "", n: "absent Mon" });
    console.log("gradebook tests passed");
}

// ---------- step 4: sorted by hand ----------
{
    const roster = ["Ava R.", "Ben T.", "Cy L.", "Dee M."];
    const hr = S.handRun("1st", "2026-12-11", ["Study guide", "Speed dating", "Monday notes", "Bellringer", " "], roster);
    assert.deepEqual(hr.pp.map((p) => p.id), ["study-guide", "speed-dating", "monday-notes", "bellringer"]);
    assert.equal(S.titleOf(hr.pp[2]), "Monday notes");
    assert.deepEqual(S.handRun("1st", "d", ["Notes", "notes"], []).pp.map((p) => p.id), ["notes", "notes-1"]);
    assert.deepEqual(S.everyN(9, 4), [0, 4, 8]);
    // Ava 4 pages (one each), Ben 3 pages (one missing: must pick), Cy 8 pages (fronts and backs), then a blank
    const starts = [4, 7, 15];
    let h = S.handSort({ pages: 16, starts, roster, run: hr });
    assert.deepEqual(h.groups.map((g) => [g.start, g.pages.length, g.name, g.guess]), [[0, 4, "Ava R.", true], [4, 3, "Ben T.", true], [7, 8, "Cy L.", true], [15, 1, "Dee M.", true]]);
    assert.deepEqual(h.groups[0].papers.map((p) => p.pick), ["study-guide", "speed-dating", "monday-notes", "bellringer"]);
    assert.deepEqual(h.groups[1].papers.map((p) => p.pick), ["", "", ""], "3 pages for 4 papers: no guess");
    assert.deepEqual(h.groups[2].papers.map((p) => p.pick).join(","), "study-guide,+ previous,speed-dating,+ previous,monday-notes,+ previous,bellringer,+ previous");
    assert.equal(S.toPick(h.copies).length, 4, "Ben's 3 pages and the last page");
    // the teacher picks Ben's papers, skips the blank last page; Dee was not in the stack
    h = S.handSort({ pages: 16, starts, roster, run: hr, picks: { 4: "study-guide", 5: "monday-notes", 6: "bellringer", 15: S.SKIP } });
    assert.equal(S.toPick(h.copies).length, 0);
    const g = S.grid(h.copies, [hr]);
    assert.deepEqual(g[0].papers.map((p) => p.id), ["study-guide", "speed-dating", "monday-notes", "bellringer"]);
    assert.deepEqual(g[0].rows.map((r) => r.name + ":" + r.cells.map((c) => c.n).join("")), ["Ava R.:1111", "Ben T.:1011", "Cy L.:1111", "Dee M.:0000"]);
    assert.equal(g[0].rows[2].cells[0].pages, 2, "Cy's study guide is front and back");
    const plan = S.filePlan(h.copies, [hr]);
    assert.deepEqual(plan.map((p) => p.title), ["Study guide", "Speed dating", "Monday notes", "Bellringer"]);
    assert.equal(plan.reduce((a, p) => a + p.pages.length, 0), 15, "every page but the skipped blank");
    const cols = S.gradePlan(g);
    assert.deepEqual(cols[1].rows, { "Ava R.": 100, "Ben T.": "m", "Cy L.": 100, "Dee M.": "m" });
    assert.equal(cols[1].key, "scan:hand:2026-12-11|speed-dating|1st");
    // a name picked out of order: the next groups follow the roster from there
    h = S.handSort({ pages: 16, starts, roster, run: hr, names: { 1: "Cy L." } });
    assert.deepEqual(h.groups.map((x) => x.name), ["Ava R.", "Cy L.", "Dee M.", ""]);
    // a group named "nobody yet" stays blank and files to Not sorted
    h = S.handSort({ pages: 4, starts: [], roster, run: S.handRun("1st", "d", ["A"], roster), names: { 0: "" } });
    assert.equal(h.groups[0].name, ""); assert.deepEqual(h.groups[0].papers.map((p) => p.pick), ["a", "+ previous", "+ previous", "+ previous"]);
    console.log("hand sort tests passed");
}

// ---------- a pasted sort list ----------
{
    const roster = ["Ava R.", "Ben T.", "Cy L.", "Cy M.", "Dee M."];
    const text = ["# 1st period", "1-2; Ava R.; Study guide", "3; ava; Bellringer", "4-5; skip", "6,7; Ben T.; Bellringer", "8; Ben; Study Guide", "9; Cy; Bellringer", "10; Zed Q.; Bellringer", "11; Dee M.;", "40; Dee M.; Notes", "12; Dee M.; Speed dating"].join("\n");
    const r = S.parseSortList(text, roster, ["Study guide"], 14);
    assert.deepEqual(r.titles, ["Study guide", "Bellringer", "Speed dating"]);
    assert.deepEqual(r.starts, [0, 5, 11]);
    assert.deepEqual(r.namesAt, { 0: "Ava R.", 5: "Ben T.", 11: "Dee M." });
    assert.deepEqual(r.picks, { 0: "study-guide", 1: S.SAME, 2: "bellringer", 3: S.SKIP, 4: S.SKIP, 5: "bellringer", 6: S.SAME, 7: "study-guide", 11: "speed-dating" });
    assert.deepEqual(r.errors.map((e) => e.n + ":" + e.why), ["7:two on the roster: Cy L., Cy M.", "8:no roster match", "9:no paper", "10:pages"]);
    // into the hand sort: Ava 2 papers, the skipped pages with her, Ben 2 papers, pages 9-11 unpicked, Dee 1 paper
    const run = S.handRun("1st", "2026-12-11", r.titles, roster);
    const h = S.handSort({ pages: 14, starts: r.starts, names: { 0: "Ava R.", 1: "Ben T.", 2: "Dee M." }, picks: r.picks, roster, run, guess: false });
    assert.deepEqual(h.groups.map((g) => g.name + ":" + g.pages.length), ["Ava R.:5", "Ben T.:6", "Dee M.:3"]);
    const g = S.grid(h.copies, [run]);
    assert.deepEqual(g[0].rows.map((x) => x.name + ":" + x.cells.map((c) => c.n).join("")), ["Ava R.:110", "Ben T.:110", "Cy L.:000", "Cy M.:000", "Dee M.:001"]);
    assert.equal(S.toPick(h.copies).length, 3 + 2, "pages 9-11 and Dee's pages 13-14");
    console.log("sort list tests passed");
}

{   // Dec 14: a modified copy counts as its regular paper: one column, no "Missing" for the other version
    const papers = [{ id: "notes0", label: "Guided notes, Monday", file: "a" }], alts = [{ id: "modnotes0", label: "Modified guided notes, Monday", file: "b", of: "notes0" }];
    const run = T.makeRun({ wk: "w", cid: "8th", papers, pers: ["1st"], names: { "1st": ["Ava R.", "Ben T."] }, alts, mod: { "1st": ["Ben T."] } });
    const reads = T.copiesOf(run, 0).map((cp) => Object.assign({ ok: true }, T.readBand(T.bitsOf(run, cp), [run])));
    const cps = S.group(reads);
    assert.deepEqual(cps.map((c) => [c.pid, c.name, c.alt]), [["notes0", "Ava R.", false], ["notes0", "Ben T.", true]]);
    const g = S.grid(cps, [run]);
    assert.equal(g[0].papers.length, 1); assert.equal(g[0].missing, 0); assert.deepEqual(g[0].notIn, []);
    const col = S.gradePlan(g)[0]; assert.deepEqual(col.rows, { "Ava R.": 100, "Ben T.": 100 });
    assert.equal(S.filePlan(cps, [run]).length, 1);
    console.log("modified copy tests passed");
}

// ---------- Dec 31: the code on every page (made-up names) ----------
{
    const R = { c: 9, wk: "week6", per: ["1st"], nm: { "1st": ["Ava R.", "Ben T.", "Cy L."] }, pp: [{ id: "n", label: "Notes", file: "2 Tuesday - Notes", n: 2 }, { id: "q", label: "Quiz", file: "0 Weekly - Quiz", n: 1 }] };
    const pg = (pid, name, first, x) => Object.assign({ ok: true, run: R, per: "1st", paper: R.pp.find((p) => p.id === pid), name, first, foot: true }, x || {});
    const look = (cs) => cs.map((c) => (c.name || "?") + "/" + (c.pid || "?") + ":" + c.pages.join(",") + (c.look ? " " + c.look : ""));
    // any order: a back before its front, two students mixed
    let c = S.group([pg("n", "Ben T.", false), pg("n", "Ava R.", true), pg("q", "Ben T.", true), pg("n", "Ben T.", true), pg("n", "Ava R.", false)]);
    assert.deepEqual(look(c), ["Ben T./n:3,0", "Ava R./n:1,4", "Ben T./q:2"]);
    // a page with no code: asked about, unless it sits between two pages of one copy; a blank side is left out
    c = S.group([pg("n", "Ava R.", true), no(), pg("n", "Ben T.", true), no(), pg("n", "Ben T.", false), Object.assign(no(), { blank: true })]);
    assert.deepEqual(look(c), ["Ava R./n:0", "?/?:1 nocode", "Ben T./n:2,3,4"]); assert.equal(S.blanksOf([Object.assign(no(), { blank: true }), no()]), 1);
    // a short paper says so; the page the teacher gives back completes it, and is not a second copy
    let g = S.grid(c, [R])[0]; assert.equal(g.rows[0].cells[0].short, 2);
    const given = c.map((x) => (x.look === "nocode" ? Object.assign({}, x, { name: "Ava R.", per: "1st", run: 9, pid: "n" }) : x));
    g = S.grid(given, [R])[0]; assert.deepEqual(g.rows[0].cells[0], { n: 1, pages: 2, short: 0 });
    // "Same paper as the page before" in a shuffled pile: the copy that holds the page before it, not the last copy in the list
    c = S.group([pg("n", "Ava R.", true), pg("n", "Ben T.", true), pg("n", "Ben T.", false), pg("n", "Ava R.", false), no()]);
    assert.deepEqual(look(S.joinPrev(c, 2)), ["Ava R./n:0,3,4", "Ben T./n:1,2"]);
    // two spares, backs first: two copies, never one
    const sp = (first) => pg("n", "", first, { spare: true });
    assert.deepEqual(look(S.group([sp(false), sp(true), sp(false), sp(true)])), ["?/n:1,0 spare", "?/n:3,2 spare"]);
    // an older print (page 1 only): a page 1 that did not read is not left on the student before it…
    const o = (name) => ({ ok: true, run: old, per: "1st", paper: { id: "sheet", label: "B" }, name, first: true });
    c = S.group([o("Ava R."), no(), o("Ben T."), no(), no(), no(), o("Cy L."), no(), o("Dee M."), no()]);
    assert.deepEqual(look(c), ["Ava R./sheet:0,1", "Ben T./sheet:2,3", "?/?:4,5 extra", "Cy L./sheet:6,7", "Dee M./sheet:8,9"]);
    // …but work written on the back of a one-page paper stays with it
    const bl = () => Object.assign(no(), { blank: true });
    c = S.group([o("Ava R."), bl(), o("Ben T."), no(), o("Cy L."), bl(), o("Dee M."), bl()]);
    assert.deepEqual(look(c), ["Ava R./sheet:0", "Ben T./sheet:2,3", "Cy L./sheet:4", "Dee M./sheet:6"]);
    // the date: a day's paper on its day, a week's paper today while that week is on, else its last school day
    const add = (d, k) => new Date(Date.parse(d + "T12:00:00Z") + k * 864e5).toISOString().slice(0, 10), D = (day, today, off = "") => S.fileDate({ monday: "2026-11-30", day, today, addDays: add, isSchoolDay: (d) => d !== off });
    assert.equal(S.dayOf(R.pp[0]), 1); assert.equal(S.dayOf(R.pp[1]), -1);
    assert.equal(D(1, "2026-12-09"), "2026-12-01"); assert.equal(D(-1, "2026-12-02"), "2026-12-02"); assert.equal(D(-1, "2026-12-09"), "2026-12-04"); assert.equal(D(-1, "2026-12-09", "2026-12-04"), "2026-12-03");
    assert.equal(S.fileDate({ monday: "", day: 1, today: "2026-12-09" }), "2026-12-09");
    console.log("code on every page tests passed");
}

// Sorting a scanned stack by its scan codes (js/stackCodes.js): node tools/work/stack.test.mjs. Made-up names only.
import * as S from "../../js/stackCodes.js";
import assert from "node:assert/strict";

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

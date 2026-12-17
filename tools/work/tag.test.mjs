// Named copies with scan codes (js/paperTag.js): node tools/work/tag.test.mjs (no browser, no network). Made-up names only.
import * as T from "../../js/paperTag.js";
import * as P from "../../js/paperScan.js";
import assert from "node:assert/strict";

const papers = [{ id: "sheet", label: "Bellringer", file: "0 Weekly - Bellringer" }, { id: "notes0", label: "Guided notes, Monday", file: "1 Monday - Guided Notes" }, { id: "sg", label: "Study guide", file: "0 Weekly - Study Guide" }];
const names = { "1st": ["Ava R.", "", "Ben T.", "Cy L."], "2nd": ["Dee M.", "Eli P."] };
const run = T.makeRun({ wk: "2026-12-07", cid: "8th", papers, pers: ["1st", "2nd"], names, at: 1 });

// the run: names kept as the roster spells them, blanks dropped
assert.deepEqual(run.nm["1st"], ["Ava R.", "Ben T.", "Cy L."]);
assert.deepEqual(run.per, ["1st", "2nd"]);
assert.equal(run.pp.length, 3);
assert.ok(run.c >= 0 && run.c < 4096);

// the same print again gets the same code; a different roster gets a new one, never an older run's code
assert.equal(T.makeRun({ wk: "2026-12-07", cid: "8th", papers, pers: ["1st", "2nd"], names, runs: [run], at: 2 }).c, run.c);
const other = T.makeRun({ wk: "2026-12-07", cid: "8th", papers, pers: ["1st"], names, runs: [run] });
assert.notEqual(other.h, run.h);
assert.notEqual(other.c, run.c);
{   // a forced clash: every code but one taken, still a free code
    const runs = Array.from({ length: 30 }, (_, i) => ({ c: P.runCode("tag:x", "tag|x|y|" + "|" + i), h: -i }));
    const r = T.makeRun({ wk: "x", cid: "y", papers: [], pers: [], names: {}, runs });
    assert.ok(!runs.some((q) => q.c === r.c && q.h !== r.h));
}

// copies: paper by paper, then period, then roster order, spares at the end of each period
const cps = T.copiesOf(run, 1);
assert.equal(cps.length, 3 * (3 + 1 + 2 + 1));
assert.deepEqual(cps.slice(0, 5).map((c) => [c.paper.id, c.per, c.name]), [["sheet", "1st", "Ava R."], ["sheet", "1st", "Ben T."], ["sheet", "1st", "Cy L."], ["sheet", "1st", ""], ["sheet", "2nd", "Dee M."]]);
assert.equal(cps[3].ni, P.BLANK);
assert.equal(T.copiesOf(run, 0).length, 15);

// every copy's strip reads back as exactly that student, period and paper
for (const cp of cps) {
    const got = T.readBand(T.bitsOf(run, cp), [other, run]);
    assert.equal(got.err, undefined);
    assert.equal(got.paper.id, cp.paper.id); assert.equal(got.per, cp.per); assert.equal(got.name, cp.name);
    assert.equal(!!got.spare, cp.ni === P.BLANK);
}
// a smudged strip is never guessed at; a code from no saved run says so
{ const b = T.bitsOf(run, cps[1]); b[10] ^= 1; assert.equal(T.readBand(b, [run]).err, "unread"); }
assert.equal(T.readBand(T.bitsOf(run, cps[1]), [other]).err, "unknown");
assert.equal(T.readBand(P.encodeId({ run: run.c, per: 0, ni: 40, pg: 0 }), [run]).err, "unknown", "a student number past the roster");
assert.equal(T.readBand(P.encodeId({ run: run.c, per: 0, ni: 0, pg: 9 }), [run]).err, "unknown", "a paper number past the run");

// the band: strip inside, clear of both markers, the text row above the strip
const cells = T.bandCells(), B = T.BAND;
assert.equal(cells.length, P.CELLS);
assert.ok(cells[0].x - P.SQ / 2 > B.m + 0.1 && cells[P.CELLS - 1].x + P.SQ / 2 < B.w - B.m - 0.1);
assert.ok(cells[0].y - P.SQ / 2 >= B.text && cells[0].y + P.SQ / 2 <= B.h);
const cor = T.bandCorners();
assert.deepEqual(cor[96][0], { x: 0, y: 0 }); assert.deepEqual(cor[97][2], { x: B.w, y: B.m });
assert.ok(B.w <= 7.1, "fits the narrowest week paper (0.7 in margins)");

// keepTags: newest first, one copy of a run, at most KEEP
let list = []; for (let i = 0; i < 50; i++) list = T.keepTags(list, { c: i, h: i });
assert.equal(list.length, T.KEEP); assert.equal(list[0].c, 49);
assert.equal(T.keepTags(list, { c: 30, h: 30, at: 9 }).filter((r) => r.c === 30).length, 1);
{   // Dec 14: the modified group gets the modified notes / quiz with their name, everyone else the regular one
    const alts = [{ id: "modnotes0", label: "Modified guided notes, Monday", file: "1 Monday - Guided Notes (Modified)", of: "notes0" }];
    const plain = T.makeRun({ wk: "2026-12-07", cid: "8th", papers, pers: ["1st", "2nd"], names, alts, mod: {} });
    assert.equal(plain.pp.length, 3); assert.equal(plain.sw, undefined);   // nobody marked: no modified copies, same run as before
    assert.equal(plain.h, run.h);
    const mr = T.makeRun({ wk: "2026-12-07", cid: "8th", papers, pers: ["1st", "2nd"], names, alts, mod: { "1st": ["Ben T.", "Nobody X."] }, runs: [run] });
    assert.deepEqual(mr.pp.map((p) => p.id), ["sheet", "notes0", "modnotes0", "sg"]);
    assert.deepEqual(mr.sw, { modnotes0: "notes0" }); assert.deepEqual(mr.md, { "1st": ["Ben T."] });
    assert.notEqual(mr.c, run.c);
    const cs = T.copiesOf(mr, 1), of = (pid) => cs.filter((c) => c.paper.id === pid).map((c) => c.name);
    assert.deepEqual(of("notes0"), ["Ava R.", "Cy L.", "", "Dee M.", "Eli P.", ""]);
    assert.deepEqual(of("modnotes0"), ["Ben T."]);
    assert.deepEqual(of("sheet"), ["Ava R.", "Ben T.", "Cy L.", "", "Dee M.", "Eli P.", ""]);
    assert.equal(cs.length, T.copiesOf(run, 1).length);   // one copy each, the modified one in place of the regular
    for (const cp of cs) { const got = T.readBand(T.bitsOf(mr, cp), [run, mr]); assert.equal(got.paper.id, cp.paper.id); assert.equal(got.name, cp.name); }
    assert.equal(T.baseId(mr, "modnotes0"), "notes0"); assert.equal(T.baseId(mr, "sg"), "sg"); assert.equal(T.baseId(run, "notes0"), "notes0");
}
console.log("tag tests passed");

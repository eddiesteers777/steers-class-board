// Paper tests that scan back in, the parts with no page: node tools/assign/paperscan.test.mjs (no browser, no network).
// The whole path (print, pencil marks, scan, read) runs in a browser: node tools/assign/paperscan-e2e.mjs.
import * as P from "../../js/paperScan.js";
import assert from "node:assert/strict";

// the code strip: every value round-trips, and any one or two flipped squares are caught
for (const id of [{ run: 0, per: 0, ni: 0, pg: 0 }, { run: 4095, per: 15, ni: 127, pg: 15 }, { run: 1234, per: 3, ni: 21, pg: 2 }]) {
    const b = P.encodeId(id); assert.equal(b.length, P.CELLS); assert.deepEqual(P.decodeId(b), id);
    for (let i = 1; i < P.CELLS - 1; i++) { const f = b.slice(); f[i] ^= 1; assert.equal(P.decodeId(f), null, "one flip at " + i); }
    for (let i = 1; i < P.CELLS - 1; i++) for (let j = i + 1; j < P.CELLS - 1; j++) { const f = b.slice(); f[i] ^= 1; f[j] ^= 1; assert.equal(P.decodeId(f), null, "two flips " + i + "," + j); }
}
assert.equal(P.decodeId(P.encodeId({ run: 5, per: 1, ni: 2, pg: 0 }).map((v, i) => (i === 0 ? 0 : v))), null, "a missing guard");
// the strip's threshold comes from its guards
const darks = P.encodeId({ run: 77, per: 2, ni: 9, pg: 1 }).map((v) => (v ? 0.62 : 0.08));
assert.deepEqual(P.decodeId(P.stripBits(darks)), { run: 77, per: 2, ni: 9, pg: 1 });
assert.equal(P.stripBits(darks.map(() => 0.05)), null, "a white strip is not read");
assert.equal(P.stripBits(darks.map(() => 0.7)), null, "a black smudge is not read");

// run codes differ by test and by layout
assert.notEqual(P.runCode("a1", "letter:x"), P.runCode("a2", "letter:x"));
assert.notEqual(P.runCode("a1", "letter:x"), P.runCode("a1", "a4:x"));
assert.ok(P.runCode("a1", "x") >= 0 && P.runCode("a1", "x") < 4096);

// packing: no question splits, everything stays inside the printed area, order is kept
for (const paper of ["letter", "a4"]) {
    const PP = P.paperOf(paper), qs = Array.from({ length: 23 }, (_, k) => ({ k, need: [0.4, 0.8, 1.6, 3.1, 0.3][k % 5] }));
    const pages = P.pack(qs, paper);
    assert.deepEqual(pages.flatMap((p) => p.q.map((q) => q.k)), qs.map((q) => q.k));
    pages.forEach((p) => { p.q.forEach((q, i) => { assert.ok(q.top >= P.TOP - 1e-9); assert.ok(q.top + q.h <= PP.h - P.FOOT + 1e-3, paper + " fits"); if (i) assert.ok(Math.abs(p.q[i - 1].top + p.q[i - 1].h - q.top) < 2e-3); }); });
    const big = P.pack([{ k: 0, need: 40 }], paper); assert.equal(big.length, 1); assert.ok(big[0].q[0].h <= PP.h - P.TOP - P.FOOT + 1e-9);
}
// bubbles never reach the question text column or past the edge
for (const n of [2, 3, 4, 5]) { const xs = P.bubbleXs(7.5, n); assert.equal(xs.length, n); assert.ok(xs[0] - P.BUB_R * 1.6 > 7.5 - 2.45 + 0.42); assert.ok(xs[n - 1] + P.BUB_R <= 7.5 - 0.1); }

// homography: a tilted, shrunk, perspective view comes back exactly
const mc = P.markerCorners(7.5, 9.9);
const view = (x, y) => { const X = 300 + 180 * x * Math.cos(0.05) - 180 * y * Math.sin(0.05), Y = 120 + 180 * x * Math.sin(0.05) + 180 * y * Math.cos(0.05), w = 1 + 0.00002 * X + 0.00001 * Y; return { x: X / w, y: Y / w }; };
const pairs = []; Object.keys(mc).forEach((id) => mc[id].forEach((s) => pairs.push({ s, d: view(s.x, s.y) })));
const H = P.homography(pairs);
for (const [x, y] of [[0, 0], [3.7, 5], [7.2, 9.6], [6.1, 1.3]]) { const a = P.apply(H, x, y), b = view(x, y); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.01, "maps " + x + "," + y); }
assert.ok(P.fitError(H, pairs) < 1e-4);
// upside down (the page fed the other way): still exact
const flip = (x, y) => view(7.5 - x, 9.9 - y), pairs2 = []; Object.keys(mc).forEach((id) => mc[id].forEach((s) => pairs2.push({ s, d: flip(s.x, s.y) })));
const H2 = P.homography(pairs2); { const a = P.apply(H2, 1, 2), b = flip(1, 2); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.01); }
// a wrong corner shows up as a big fit error
pairs2[5] = { s: pairs2[5].s, d: { x: pairs2[5].d.x + 60, y: pairs2[5].d.y } }; assert.ok(P.fitError(P.homography(pairs2), pairs2) > 0.06);

// the darkness of a bubble, against the paper beside it
const page = (fill) => (x, y) => { const d = Math.hypot(x - 1, y - 1); return d < P.BUB_R * 0.95 ? 255 - 200 * fill : 230; };
assert.ok(P.fillOf(page(0), 1, 1) < 0.02); assert.ok(P.fillOf(page(1), 1, 1) > 0.7); assert.ok(Math.abs(P.fillOf(page(0.5), 1, 1) - 0.33) < 0.03);
// shadowed paper: the same mark reads the same
const dim = (x, y) => page(1)(x, y) * 0.55; assert.ok(Math.abs(P.fillOf(dim, 1, 1) - P.fillOf(page(1), 1, 1)) < 0.01);

// deciding a row
assert.deepEqual(P.decide([0.05, 0.82, 0.04, 0.06]), { pick: 1, sure: true, why: "" });
assert.deepEqual(P.decide([0.05, 0.04, 0.03, 0.06]), { pick: -1, sure: true, why: "" });
assert.equal(P.decide([0.7, 0.75, 0.04, 0.05]).why, "two");
assert.equal(P.decide([0.7, 0.21, 0.04, 0.05]).why, "erased");
assert.equal(P.decide([0.05, 0.22, 0.04, 0.05]).why, "faint");
assert.equal(P.decide([0.05, 0.13, 0.04, 0.05]).why, "faint");
assert.equal(P.decide([0.05, 0.13, 0.04, 0.05]).sure, false);

// a page's answers and results
const run = { c: 9, pz: "letter", per: ["1st", "3rd"], nm: { "1st": ["Ana R.", "Ben T."], "3rd": ["Cy D."] },
    pages: [{ q: [{ k: 0, top: 1.05, h: 2, n: 4, t: "mc" }, { k: 1, top: 3.05, h: 2, n: 2, t: "tm" }] }, { q: [{ k: 2, top: 1.05, h: 2, n: 4, t: "mc" }] }] };
const a = P.pageAnswers(run, { run: 9, per: 0, ni: 1, pg: 0 }, [[0.04, 0.05, 0.9, 0.05], [0.05, 0.85]]);
assert.equal(a.nm, "Ben T."); assert.equal(a.per, "1st"); assert.equal(a.of, 2); assert.equal(a.qs[0].pick, 2); assert.equal(a.qs[1].pick, 1);
assert.equal(P.okOf(a.qs[0], 2), 1); assert.equal(P.okOf(a.qs[0], 0), 0); assert.equal(P.okOf(a.qs[1], -1), 0);
assert.equal(P.okOf({ t: "tm", pick: 0 }, -1), 1); assert.equal(P.okOf({ t: "tm", pick: -1 }, -1), null); assert.equal(P.okOf({ t: "mc", pick: -1 }, 1), 0);
assert.equal(P.pageAnswers(run, { run: 9, per: 1, ni: P.BLANK, pg: 1 }, [[0, 0, 0, 0]]).nm, "");
assert.equal(P.pageAnswers(run, { run: 9, per: 0, ni: 0, pg: 5 }, []), null, "a page the run doesn't have");
assert.equal(P.keepRuns([{ c: 1 }, { c: 2 }], { c: 2, at: 5 }).length, 2);
assert.equal(P.keepRuns(Array.from({ length: 9 }, (_, i) => ({ c: i + 10 })), { c: 1 }).length, 6);

console.log("paperscan: all checks passed");

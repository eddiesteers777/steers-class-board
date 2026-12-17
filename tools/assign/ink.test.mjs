// Dec 10 (#15): the real-work check on corrections. Run: node tools/assign/ink.test.mjs (no browser, no network).
import * as W from "../../js/padWork.js";
import assert from "node:assert/strict";

// handwriting-like glyphs about 40 tall and 25 wide, written left to right on a line at height y
const glyph = (kind, x, y) => ({
    one: [[[x + 12, y], [x + 12, y + 20], [x + 12, y + 40]]],
    x: [[[x, y + 10], [x + 25, y + 40]], [[x + 25, y + 10], [x, y + 40]]],
    eq: [[[x, y + 15], [x + 25, y + 15]], [[x, y + 28], [x + 25, y + 28]]],
    two: [[[x, y + 8], [x + 12, y], [x + 25, y + 8], [x + 20, y + 20], [x, y + 40], [x + 25, y + 40]]],
    minus: [[[x, y + 22], [x + 22, y + 22]]],
}[kind]);
const line = (kinds, y, x0 = 40) => kinds.flatMap((k, i) => glyph(k, x0 + i * 40, y));
// a scribble: one stroke zig-zagging back and forth over a small area
const scribble = (n = 40) => [Array.from({ length: n }, (_, i) => [100 + (i % 2) * 90 + (i % 5), 100 + (i % 3) * 25])];
// a swipe: one long straight line
const swipe = [[[20, 300], [500, 310], [980, 320]]];

let r = W.inkCheck([], []);
assert.equal(r.ok, false); assert.equal(r.why, "none");
r = W.inkCheck(scribble(), []);
assert.equal(r.scrib, 1); assert.equal(r.marks, 0); assert.equal(r.ok, false); assert.equal(r.why, "scribble");
assert.match(r.msg, /scribble/);
r = W.inkCheck(swipe, []);
assert.equal(r.ok, false); assert.equal(r.why, "few", "one long line is one mark");
r = W.inkCheck(scribble().concat(scribble()), [], 3);
assert.equal(r.ok, false, "scribbling more never gets through, even after many tries");
// three dots don't count
r = W.inkCheck([[[10, 10], [12, 11]], [[50, 50], [51, 52]], [[90, 90], [91, 90]]], []);
assert.equal(r.marks, 0); assert.equal(r.ok, false);

// real work on three lines: 2x - 1 = 2 / 2x = 2 + 1 / x = ...
const work = line(["two", "x", "minus", "one", "eq", "two"], 60).concat(line(["two", "x", "eq", "two", "one"], 140), line(["x", "eq", "one"], 220));
r = W.inkCheck(work, []);
assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.rows, 3); assert.ok(r.marks >= 14); assert.equal(r.valve, false);
// real work plus a scribble beside it still passes; the scribble doesn't count as a mark
r = W.inkCheck(work.concat(scribble()), []);
assert.equal(r.ok, true); assert.equal(r.scrib, 1); assert.equal(r.rows, 3);
// a tall bracket next to the work doesn't make or swallow lines
r = W.inkCheck(work.concat([[[20, 50], [10, 150], [20, 260]]]), []);
assert.equal(r.rows, 3);

// everything on one line: sent back first, with a hint that a second tap is allowed when there is plenty of writing
const one = line(["two", "x", "minus", "one", "eq", "two"], 60);
r = W.inkCheck(one, [], 0);
assert.equal(r.ok, false); assert.equal(r.why, "oneLine"); assert.equal(r.rows, 1); assert.match(r.msg, /tap Check again/);
r = W.inkCheck(one, [], 1);
assert.equal(r.ok, true); assert.equal(r.valve, true, "second tap goes through, flagged");
// a short one-line answer gets no valve, and no hint
const short = line(["x", "eq", "two"], 60);
r = W.inkCheck(short, [], 0); assert.equal(r.why, "oneLine"); assert.doesNotMatch(r.msg, /again/);
r = W.inkCheck(short, [], 5); assert.equal(r.ok, false);
// two lines of few marks: too little
r = W.inkCheck(line(["x"], 60).concat(line(["one"], 160)), []);
assert.equal(r.why, "few");

// typed math counts: each box of 3+ characters is a line of 2 marks
r = W.inkCheck([], ["2x - 1 = 5", "2x = 6"]);
assert.equal(r.ok, true); assert.equal(r.rows, 2); assert.equal(r.marks, 4);
r = W.inkCheck([], ["x=3"]); assert.equal(r.ok, false);
r = W.inkCheck([], ["  ", "ab"]); assert.equal(r.ok, false); assert.equal(r.marks, 0);
r = W.inkCheck(short, ["x = 3"]); assert.equal(r.ok, true, "a typed line plus a written line");
// junk in, no crash
assert.equal(W.inkCheck(null, null).ok, false);
assert.equal(W.inkCheck([null, [], [[1, 1]], "x"], [null, 5]).ok, false);
console.log("ink check ok");

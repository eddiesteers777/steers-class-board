// Practice path picker check: node tools/acap/path.test.mjs (no browser, no network). Made-up names only.
import * as R from "../../js/readiness.js";
import * as P from "../../js/pathCore.js";
import { STANDARDS } from "../../data/standards.js";
import { needsOf, defaultFloor, inClass } from "../../js/timelineLinks.js";
import assert from "node:assert/strict";

const NOW = Date.parse("2026-12-14T12:00:00");
const day = (n) => new Date(NOW - n * 864e5).toISOString().slice(0, 10);
const C = STANDARDS["7th"];
const opts = (more) => Object.assign({ needsOf, floorOf: defaultFloor, floorName: (id) => "skill " + id, inClass: (c) => inClass("7th", c), now: NOW }, more || {});
// A record: code -> [latest, days ago]
const recOf = (o) => ({ stds: Object.entries(o).map(([code, [latest, ago]]) => ({ code, latest, n: 2, list: [{ d: day(ago), v: latest }] })) });
const trailOf = (o) => new Map(Object.entries(o).map(([code, h]) => [code, { h, days: new Set(["a", "b"]) }]));
const lockAll = (codes) => ({ t: Object.fromEntries(codes.map((c) => [R.topicKey(c), { m: "2026-10-01" }])) });

// 1. Plain: Not Yet and Developing in Work on next order, three steps, levels from the state.
{
    const rec = recOf({ "7.4": [0.3, 3], "7.10": [0.6, 3], "7.12": [0.4, 3], "7.1": [0.9, 3] });
    const rd = R.readinessOf("7th", C.standards, rec, null, lockAll(["7.1"]));
    const p = P.pathFor(rd, rec, null, opts());
    assert.equal(p.steps.length, 3);
    assert.deepEqual(p.steps.map((s) => s.code), R.nextUp(rd.rows).slice(0, 3).map((r) => r.code));
    assert.ok(p.steps.every((s) => s.kind === "practice"));
    assert.deepEqual(p.steps.find((s) => s.code === "7.4").levels, [1, 2], "Not Yet starts at On-ramp");
    assert.deepEqual(p.steps.find((s) => s.code === "7.10").levels, [2, 3], "Developing works On level and Stretch");
    assert.equal(p.secure, 1); assert.equal(p.total, 22);
    assert.ok(!p.steps.some((s) => s.code === "7.1"), "a Secure standard is not practised");
}
// 2. Stuck: two misses in a row on 7.5 puts a step back to 7.4 (what 7.5 builds on) in front of it.
{
    const rec = recOf({ "7.5": [0.3, 2], "7.4": [0.6, 10] });
    const rd = R.readinessOf("7th", C.standards, rec, trailOf({ "7.5": "1100" }), null);
    const p = P.pathFor(rd, rec, trailOf({ "7.5": "1100" }), opts());
    assert.deepEqual(p.stuck, ["7.5"]);
    const i4 = p.steps.findIndex((s) => s.code === "7.4"), i5 = p.steps.findIndex((s) => s.code === "7.5");
    assert.ok(i4 >= 0 && i5 > i4, "step back comes first, then back to the standard");
    assert.equal(p.steps[i4].kind, "back"); assert.match(p.steps[i4].why, /builds on 7\.4/);
    assert.equal(p.steps[i5].kind, "practice");
}
// 2b. A step back needs room for its standard after it, and is easier work (On-ramp + On level).
{
    const rec = recOf({ "7.10": [0.3, 1], "7.12": [0.35, 1], "7.5": [0.45, 2], "7.4": [0.6, 10] });
    const tr = trailOf({ "7.5": "00" });
    const rd = R.readinessOf("7th", C.standards, rec, tr, null);
    const p = P.pathFor(rd, rec, tr, opts());
    const ib = p.steps.findIndex((s) => s.kind === "back");
    if (ib >= 0) { assert.ok(ib < p.steps.length - 1, "never a step back in the last place"); assert.equal(p.steps[ib + 1].code, "7.5"); assert.deepEqual(p.steps[ib].levels, [1, 2]); }
    assert.ok(p.steps[p.steps.length - 1].kind !== "back" && p.steps[p.steps.length - 1].kind !== "floor");
}
// 3. Stuck with every earlier standard Secure: the step back is a foundational skill.
{
    const rec = recOf({ "7.5": [0.3, 2], "7.4": [0.95, 5] });
    const tr = trailOf({ "7.5": "00" });
    const rd = R.readinessOf("7th", C.standards, rec, tr, lockAll(["7.4"]));
    const p = P.pathFor(rd, rec, tr, opts());
    assert.equal(p.steps[0].kind, "floor"); assert.equal(p.steps[0].code, defaultFloor("7.5")[0]);
    assert.deepEqual(p.steps[0].levels, [1]); assert.equal(p.steps[1].code, "7.5");
}
// 4. Not stuck when the last answer was right.
assert.equal(P.stuckOn({ h: "0010" }), false); assert.equal(P.stuckOn({ h: "1100" }), true); assert.equal(P.stuckOn(null), false);
// 5. Rechecks: Secure standards scored 42+ days ago, oldest first, after the work that is not Secure.
{
    const rec = recOf({ "7.1": [0.9, 60], "7.2": [0.9, 45], "7.3": [0.9, 10], "7.10": [0.6, 1] });
    const rd = R.readinessOf("7th", C.standards, rec, null, lockAll(["7.1", "7.2", "7.3"]));
    const p = P.pathFor(rd, rec, null, opts());
    assert.deepEqual(p.due, ["7.1", "7.2"]);
    assert.deepEqual(p.steps.map((s) => s.kind + " " + s.code), ["practice 7.10", "recheck 7.1", "recheck 7.2"]);
}
// 6. First tries: taught standards with no score fill the rest; untaught ones do not.
{
    const rec = recOf({ "7.10": [0.6, 1] });
    const rd = R.readinessOf("7th", C.standards, rec, null, null);
    const p = P.pathFor(rd, rec, null, opts({ taught: new Set(["7.11"]) }));
    assert.deepEqual(p.steps.map((s) => s.kind + " " + s.code), ["practice 7.10", "first 7.11"]);
}
// 7. Pin goes first; skip leaves a standard out.
{
    const rec = recOf({ "7.4": [0.3, 3], "7.10": [0.6, 3], "7.12": [0.4, 3], "7.20": [0.7, 3] });
    const rd = R.readinessOf("7th", C.standards, rec, null, null);
    const p = P.pathFor(rd, rec, null, opts({ pin: "7.20", skip: ["7.4"] }));
    assert.equal(p.steps[0].code, "7.20"); assert.match(p.steps[0].why, /^Pinned by you/);
    assert.ok(!p.steps.some((s) => s.code === "7.4"));
    assert.equal(new Set(p.steps.map((s) => s.code)).size, p.steps.length, "no standard twice");
}
// 8. Nothing scored and nothing taught: an empty path, no error. No blueprint: empty too.
{
    const rd = R.readinessOf("7th", C.standards, { stds: [] }, null, null);
    assert.equal(P.pathFor(rd, { stds: [] }, null, opts()).steps.length, 0);
    assert.equal(P.pathFor(null, null, null, opts()).steps.length, 0);
}
// 9. Board summary.
{
    const m = new Map([["a", { steps: [1], stuck: ["7.5"], due: [] }], ["b", { steps: [], stuck: [], due: ["7.1"] }], ["c", null]]);
    assert.deepEqual(P.boardSummary(m), { students: 2, withSteps: 1, stuck: 1, due: 1, empty: 1 });
}
// 10. 8th Accelerated: Algebra I rows never appear (no blueprint weight), 8th steps do.
{
    const rec = recOf({ "8.5": [0.4, 2], "Alg I.3": [0.2, 2] });
    const rd = R.readinessOf("8th-acc", STANDARDS["8th-acc"].standards, rec, null, null);
    const p = P.pathFor(rd, rec, null, opts({ inClass: (c) => inClass("8th-acc", c) }));
    assert.ok(p.steps.every((s) => !/^Alg/.test(s.code))); assert.equal(p.steps[0].code, "8.5");
}
console.log("path picker: all checks pass");

// "+ Another like this" rules: node tools/assign/like.test.mjs (no browser, no network). Made-up problems only.
import assert from "node:assert/strict";
import { addLike, countFor, mayRepeat } from "../../js/assignLike.js";
let n = 0; const key = () => "n" + (n++);
const pool = Array.from({ length: 9 }, (_, i) => ({ id: "p" + i, q: i + "+1", a: String(i + 1) }));
const s0 = { k: "a", src: "bank:8.5", name: "8.5 Slope", std: "8.5", w: 10, pin: -1, pool };
const other = { k: "b", src: "bank:8.6", name: "8.6 Lines", std: "8.6", w: 10, pin: -1, pool: pool.slice(0, 3) };
// draft: deal out, no repeats, names numbered, inserted after the last sibling
let r = addLike([s0, other], 0, key, false);
assert.equal(r.skills.length, 3); assert.equal(r.at, 1);
assert.deepEqual(r.skills.map((s) => s.name), ["8.5 (1) Slope", "8.5 (2) Slope", "8.6 Lines"]);
assert.equal(r.skills[1].w, 10); assert.equal(r.skills[1].pin, -1); assert.notEqual(r.skills[1].k, "a");
assert.equal(r.skills[0].pool.length + r.skills[1].pool.length, 9);
assert.equal(mayRepeat(r.skills, "bank:8.5"), false);
assert.equal(s0.pool.length, 9, "input untouched");
// third one: pools re-dealt over all three
r = addLike(r.skills, 1, key, false);
assert.equal(countFor(r.skills, "bank:8.5"), 3); assert.deepEqual(r.skills.slice(0, 3).map((s) => s.pool.length), [3, 3, 3]);
assert.equal(r.skills[2].name, "8.5 (3) Slope"); assert.equal(r.skills[3].src, "bank:8.6");
const ids = new Set(r.skills.slice(0, 3).flatMap((s) => s.pool.map((x) => x.id))); assert.equal(ids.size, 9);
// pinned one keeps its problem; others never get it
const pinned = Object.assign({}, s0, { pin: 4 });
r = addLike([pinned], 0, key, false);
assert.equal(r.skills[0].pin, 4); assert.equal(r.skills[0].pool.length, 9);
assert.ok(!r.skills[1].pool.some((x) => x.id === "p4")); assert.equal(r.skills[1].pool.length, 8);
// handed out: existing questions untouched, copy gets the whole pool
r = addLike([s0, other], 0, key, true);
assert.equal(r.skills[0], s0); assert.equal(r.skills[1].pool.length, 9); assert.equal(r.skills[0].name, "8.5 Slope");
assert.equal(mayRepeat(r.skills, "bank:8.5"), true);
// too few problems: everyone keeps the pool, flagged as a possible repeat
const tiny = Object.assign({}, s0, { pool: pool.slice(0, 1) });
r = addLike([tiny], 0, key, false); assert.equal(mayRepeat(r.skills, "bank:8.5"), true);
// fresh numbers copy keeps gen/mix
r = addLike([Object.assign({}, s0, { gen: ["t1", "t2"], mix: "fresh", ft: 1 })], 0, key, false);
assert.equal(r.skills[1].mix, "fresh"); assert.equal(r.skills[1].ft, 1);
// a fresh question keeps the whole pool and doesn't shrink the bank ones; switching back re-deals
import { redeal } from "../../js/assignLike.js";
let mixd = addLike([Object.assign({}, s0, { gen: ["t1"] })], 0, key, false).skills;
mixd[1] = Object.assign({}, mixd[1], { mix: "fresh" }); mixd = redeal(mixd, "bank:8.5");
assert.equal(mixd[0].pool.length, 9); assert.equal(mixd[1].pool.length, 9); assert.equal(mayRepeat(mixd, "bank:8.5"), false);
mixd[1] = Object.assign({}, mixd[1], { mix: "bank" }); mixd = redeal(mixd, "bank:8.5");
assert.equal(mixd[0].pool.length + mixd[1].pool.length, 9); assert.equal(mayRepeat(mixd, "bank:8.5"), false);
import { numbered } from "../../js/assignLike.js";
assert.equal(numbered("8.9 Interpret y = mx…", "8.9", 2), "8.9 (2) Interpret y = mx…");
assert.equal(numbered("8.9 (2) Interpret", "8.9", 3), "8.9 (3) Interpret");
assert.equal(numbered("Fractions", "", 2), "Fractions (2)"); assert.equal(numbered("Fractions (2)", "", 3), "Fractions (3)");
console.log("like rules ok");

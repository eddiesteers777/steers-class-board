// The referee's record of one student (js/arenaKept.js). Run: node --test tools/arena/kept.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { keptOf, useKept } from "../../js/arenaKept.js";
const kid = (o) => Object.assign({ nm: "Ava", ord: [2, 0, 1], sc: 10, r: 1, n: 2, mn: 3, tm: 0, lg: [{ i: 0, ok: 1 }, { i: 1, ok: 0, y: "4" }], b: { c: "old" } }, o);
const cp = (x) => JSON.parse(JSON.stringify(x));

test("a record newer than the saved game wins; its new answers are added once", () => {
  const g = { sv: 5, players: { a: kid() } }, now = kid({ sc: 40, r: 3, n: 4, mn: 9, lg: kid().lg.concat([{ i: 2, ok: 1 }, { i: 0, ok: 1 }]), b: { c: "new" } });
  assert.equal(useKept(g, { a: cp(keptOf(now, 7)) }), 1);
  assert.deepEqual(g.players.a, now); assert.equal(g.sv, 7);
});
test("a record the saved game already has, or an older one, changes nothing", () => {
  for (const v of [5, 4]) { const g = { sv: 5, players: { a: kid({ sc: 90 }) } }, was = cp(g); assert.equal(useKept(g, { a: cp(keptOf(kid(), v)) }), 0); assert.deepEqual(g, was); }
});
test("no record, and a student who is no longer in the game", () => {
  const g = { sv: 1, players: { a: kid() } }, was = cp(g); assert.equal(useKept(g, { a: null, gone: cp(keptOf(kid(), 9)) }), 0); assert.deepEqual(g, was);
});
test("a shared board comes from the newest teammate's record", () => {
  const g = { sv: 1, tb: { 1: { c: "saved" } }, players: { a: kid({ tm: 1 }), b: kid({ tm: 1 }), c: kid({ tm: 0 }) } };
  useKept(g, { a: cp(keptOf(kid({ tm: 1 }), 9, { c: "newest" })), b: cp(keptOf(kid({ tm: 1 }), 6, { c: "older" })), c: null });
  assert.equal(g.tb[1].c, "newest"); assert.equal(g.tb[0], undefined); assert.equal(g.sv, 9);
});
test("the record leaves out the question order and old answers, and doesn't change the student", () => {
  const p = kid({ lg: Array.from({ length: 60 }, (_, i) => ({ i, ok: 1 })), n: 60 }), was = cp(p), k = keptOf(p, 1);
  assert.equal(k.p.ord, undefined); assert.ok(k.p.lg.length <= 12); assert.deepEqual(p, was);
  const g = { sv: 0, players: { a: kid({ n: 57, lg: p.lg.slice(0, 57) }) } }; useKept(g, { a: cp(k) }); assert.deepEqual(g.players.a.lg, p.lg);
});

// The questions that light a lamp on My Path (js/pathStop.js). Run: node tools/hub/path-stop.test.mjs
import assert from "node:assert/strict";
import * as P from "../../js/pathStop.js"; import * as F from "../../js/freshAll.js"; import { mapFor } from "../../js/pathMap.js"; import g7 from "../../data/stdbank/g7.js"; import g8 from "../../data/stdbank/g8.js";
const flat = (b) => (Array.isArray(b) ? b : Object.values(b).flat()), list = flat(g7).concat(flat(g8)); let n = 0; const ok = (name, fn) => { fn(); n++; console.log("ok " + name); };

ok("every lamp on every island can be lit, with a worked answer after a miss", () => {
    for (const cls of ["7th", "8th", "8th-acc"]) for (const i of mapFor(cls).isles) for (const lvl of [1, 2, 3]) for (const seed of [3, 77, 4242]) {
        let s = P.newStop({ code: i.code, lvl, seed, bank: F, list }), at = i.code + " " + lvl + " " + seed, seen = new Set(); assert.ok(s, at + " has questions");
        while (s) { const p = s.item; assert.equal(p.std, i.code, at); assert.equal(p.lvl, lvl, at); assert.ok(p.ch.includes(p.a), at); assert.ok(!seen.has(p.q), at + " asks the same thing twice: " + p.q); seen.add(p.q); assert.ok(p.how.typed || p.ch.length > 2, at); assert.ok(P.right(s, p.how.typed ? String(p.a).replace(/^[xykn] = /, "").replace(/[a-zA-Z° .²³%]+$/, "") : p.a), at + " takes its own answer: " + p.a); if (s.i === 0) assert.ok(p.st && p.st.length, at + " shows how"); s = P.answerStop(s, "wrong"); if (s.over) break; s = P.nextAsk(s, F, list); }
        assert.ok(s, at + " never runs out"); assert.equal(s.log.length, P.MOST, at); assert.equal(s.over, "rest", at); assert.equal(s.sparks, 0);
    }
});
ok("three right lights it; a miss takes nothing and brings the same kind back", () => {
    let s = P.newStop({ code: "7.4", lvl: 1, seed: 9, bank: F }); const give = () => (s.item.how.typed ? s.item.a : s.item.a);
    s = P.answerStop(s, give()); assert.equal(s.sparks, 1); s = P.nextAsk(s, F); const kind = s.item.t; s = P.answerStop(s, "nope"); assert.equal(s.sparks, 1); assert.equal(s.last.ok, false); s = P.nextAsk(s, F); assert.equal(s.item.t, kind); assert.ok(s.item.back);
    s = P.answerStop(s, give()); s = P.nextAsk(s, F); s = P.answerStop(s, give()); assert.equal(s.over, "lit"); const r = P.stopRound(s); assert.deepEqual([r.g, r.n, r.r, r.st], ["path", 4, 3, 2]);
    assert.deepEqual(P.lampsAfter({}, r.q), { "7.4": 1 });
});
ok("lamps only go up, and a harder one lights the ones under it", () => {
    const q = (c, l, k) => Array.from({ length: k }, () => [c, l, 1]);
    assert.deepEqual(P.lampsAfter({ "7.4": 3 }, q("7.4", 1, 3)), { "7.4": 3 }); assert.deepEqual(P.lampsAfter({}, q("8.1", 2, 3)), { "8.1": 2 }); assert.deepEqual(P.lampsAfter({}, q("8.1", 2, 2)), {}); assert.deepEqual(P.lampsAfter({ bad: 3, "7.1": 9, __proto__: { "7.2": 1 } }, [["constructor", 1, 1], null, ["7.1", 4, 1]]), {});
});
ok("where to start", () => { assert.equal(P.startAt("none", 0), 1); assert.equal(P.startAt("secure", 0), 2); assert.equal(P.startAt("developing", 1), 2); assert.equal(P.startAt("notyet", 2), 3); assert.equal(P.startAt("secure", 3), 3); });
console.log(n + " checks passed");

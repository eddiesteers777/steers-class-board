// Wickwood rules (js/wickCore.js): earning, gathering, drop-offs, upgrades, the list a save carries, hidden answers, the valley.
// Run: node tools/arena/wick.test.mjs
import assert from "node:assert/strict";
import * as W from "../../js/wickCore.js";
import * as M from "../../js/wickMap.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAILED: " + name); throw e; } };
const QS = Array.from({ length: 12 }, (_, i) => ({ q: i + " + 1?", c: "Review", a: String(i + 1), ch: null }));
const good = (s) => W.apply(s, ["a", W.nowQ(s), QS[W.nowQ(s)].a], QS), bad = (s) => W.apply(s, ["a", W.nowQ(s), "999"], QS);
const copy = (x) => JSON.parse(JSON.stringify(x));

t("a right answer fills the spark jar, and a streak adds one more", () => {
    const s = W.fresh(QS.length, 7); assert.deepEqual([good(s).add, good(s).add, good(s).add, good(s).add], [4, 4, 5, 5]); assert.equal(s.sp, 18); assert.equal(s.r, 4);
});
t("a missed question gives nothing, ends the streak and comes back after 3 others", () => {
    const s = W.fresh(QS.length, 7), q = W.nowQ(s), r = bad(s); assert.equal(r.ok, false); assert.equal(s.sp, 0); assert.equal(s.st, 0);
    for (let i = 0; i < W.BACK; i++) { assert.notEqual(W.nowQ(s), q); good(s); } assert.equal(W.nowQ(s), q);
});
t("every question comes up once before any repeats, and a one-question set still works", () => {
    const s = W.fresh(QS.length, 3), seen = new Set(); for (let i = 0; i < QS.length; i++) { seen.add(W.nowQ(s)); good(s); } assert.equal(seen.size, QS.length); assert.ok(W.nowQ(s) >= 0);
    const one = W.fresh(1, 3); assert.ok(W.apply(one, ["a", 0, "nope"], QS)); assert.equal(W.nowQ(one), 0); assert.ok(W.apply(one, ["a", 0, "1"], QS).ok); assert.equal(W.nowQ(one), 0);
});
t("no find without a spark, a free place in the pack, or the lantern for that area", () => {
    const s = W.fresh(QS.length, 5); assert.equal(W.apply(s, ["g", 0, 1], QS), null); good(s); assert.equal(W.apply(s, ["g", 1, 1], QS), null); assert.equal(W.apply(s, ["g", 9, 1], QS), null); assert.equal(W.apply(s, ["g", 0, -3], QS), null); assert.equal(W.apply(s, ["g", 0, 5], QS), null);
    assert.ok(W.apply(s, ["g", 0, 4], QS)); assert.equal(s.sp, 0); assert.equal(s.held, 4); good(s); good(s); good(s); assert.ok(W.apply(s, ["g", 0, 4], QS)); assert.equal(W.room(s), 0); assert.ok(s.sp > 0); assert.equal(W.apply(s, ["g", 0, 1], QS), null);
});
t("the Beacon turns finds into points and coins; upgrades spend coins and never points", () => {
    const s = W.fresh(QS.length, 5); assert.equal(W.apply(s, ["d"], QS), null);
    while (s.co < 10) { good(s); while (W.apply(s, ["g", 0, 1], QS)); W.apply(s, ["d"], QS); }
    const sc = s.sc, co = s.co; assert.equal(sc, co); assert.equal(W.apply(s, ["b", "p"], QS) !== null, co >= 12); if (co < 12) assert.ok(W.apply(s, ["b", "l"], QS)); assert.equal(s.sc, sc); assert.ok(s.co < co); assert.ok(s.co >= 0);
    assert.equal(W.apply(s, ["b", "zzz"], QS), null);
});
t("the Remote works out the same game from the list alone, even when a save is missed or comes twice", () => {
    const s = W.fresh(QS.length, 11), host = copy(s), all = []; let acked = 0; const did = (ev) => { const r = W.apply(s, ev, QS); if (r) all.push(ev); return r; };
    for (let round = 0; round < 30; round++) {
        for (let i = 0; i < 3; i++) did(["a", W.nowQ(s), round % 4 === 1 && i === 0 ? "999" : QS[W.nowQ(s)].a]);
        for (let a = 3; a >= 0; a--) while (did(["g", a, 1])); did(["d"]); for (const k of W.UP_KEYS) did(["b", k]);
        const save = W.pack(s.en, all.slice(acked)); if (round % 5 === 2) continue;   // that save never got there
        assert.ok(W.catchUp(host, save, QS)); acked = round % 3 ? host.en : acked; assert.deepEqual(copy(host), copy(s)); assert.ok(W.catchUp(host, save, QS)); assert.deepEqual(copy(host), copy(s));
    }
    assert.ok(s.up.l > 1 && s.sc > 100);
});
t("a made-up list is refused", () => {
    const f = (l) => W.catchUp(W.fresh(QS.length, 2), W.pack(l.length, l), QS); const q = W.fresh(QS.length, 2).dk[0];
    assert.equal(f([["g", 0, 1]]), false); assert.equal(f([["d"]]), false); assert.equal(f([["b", "l"]]), false); assert.equal(f([["a", (q + 1) % QS.length, "1"]]), false); assert.equal(f(["x"]), false); assert.equal(f([["a", q, QS[q].a]]), true);
    assert.equal(W.unpack({ n: 1, d: "not json" }), null); assert.equal(W.unpack({ n: 1, d: "[1,2,3]" }), null); assert.equal(W.unpack(null), null); assert.equal(W.unpack({ n: 9999, d: "x".repeat(W.LIST_MAX + 1) }), null);
    { const s = W.fresh(QS.length, 2); good(s); good(s); assert.equal(W.catchUp(s, W.pack(1, [["a", q, QS[q].a]]), QS), false, "a page that started over"); }
    assert.equal(W.catchUp(W.fresh(QS.length, 2), { n: 50, d: '[["d"]]' }, QS), false, "a gap in the list");
});
t("answers reach a student's page scrambled and come back whole", () => {
    QS.concat([{ q: "Pick", c: "R", a: "−2½", al: ["-5/2"], ch: ["−2½", "2"] }]).forEach((q, i) => { const h = W.hide(q, i, "x"), b = W.show(copy(h), i); assert.ok(!("a" in h) && !("al" in h)); assert.equal(b.a, q.a); assert.deepEqual(b.al || [], q.al || []); assert.equal(b.q, q.q); assert.deepEqual(b.ch, q.ch); });
});
t("the valley lights lamp by lamp, and the goal grows with the class and the minutes", () => {
    assert.equal(W.litOf(0, 100), 0); assert.equal(W.litOf(50, 100), W.LAMPS / 2); assert.equal(W.litOf(99, 100), W.LAMPS - 1); assert.equal(W.litOf(100, 100), W.LAMPS); assert.equal(W.litOf(900, 100), W.LAMPS);
    assert.ok(W.goalFor(28, 10) > W.goalFor(14, 10)); assert.ok(W.goalFor(28, 15) > W.goalFor(28, 10)); assert.ok(W.goalFor(1, 5) > 0);
});
t("the map: every spark stone, lamp, the Beacon and the Workshop can be walked to, and every area has room for finds", () => {
    assert.equal(M.LAMPS.length, W.LAMPS);
    // walk the whole map in 14-pixel steps from the start, as a student with every lantern
    const G = 14, key = (x, y) => x + "," + y, seen = new Map(), go = [[Math.round(M.START[0][0] / G), Math.round(M.START[0][1] / G)]]; seen.set(key(...go[0]), 1);
    const free = (x, y) => { const [a, b] = M.settle(x, y, null); return Math.hypot(a - x, b - y) < 2; };
    while (go.length) { const [x, y] = go.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (!seen.has(key(X, Y)) && free(X * G, Y * G)) { seen.set(key(X, Y), 1); go.push([X, Y]); } } }
    const near = (p, r) => [...seen.keys()].some((k) => { const [x, y] = k.split(",").map((v) => v * G); return Math.hypot(x - p.x, y - p.y) < r; });
    M.STONES.forEach((s, i) => assert.ok(near(s, 75), "stone " + i)); assert.ok(near(M.BEACON, M.BEACON.r)); assert.ok(near(M.SHOP, M.SHOP.r));
    let r = 5; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let a = 0; a < 4; a++) for (let i = 0; i < 150; i++) { const [x, y] = M.spotIn(a, rand); assert.ok(near({ x, y }, 34), "a find in " + W.AREAS[a].n + " at " + [x, y].map(Math.round)); assert.equal(M.zoneAt(x, y), a); }
});
console.log(n + " Wickwood checks passed");

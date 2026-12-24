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
    const s = W.fresh(QS.length, 7), got = Array.from({ length: 11 }, () => good(s).add); assert.deepEqual(got, [4, 4, 5, 5, 5, 6, 6, 6, 6, 7, 7]); assert.equal(s.sp, got.reduce((a, b) => a + b)); assert.equal(s.r, 11);
});
t("a missed question gives nothing, ends the streak and comes back after 3 others", () => {
    const s = W.fresh(QS.length, 7), q = W.nowQ(s), r = bad(s); assert.equal(r.ok, false); assert.equal(s.sp, 0); assert.equal(s.st, 0);
    for (let i = 0; i < W.BACK; i++) { assert.notEqual(W.nowQ(s), q); good(s); } assert.equal(W.nowQ(s), q); assert.equal(good(s).add, W.AGAIN_SP, "its answer was shown, so it pays one spark");
});
t("a miss always has 3 others in between, also at the end of the line, and no question comes twice in a row", () => {
    for (const nq of [4, 5, 6, 12]) for (let seed = 1; seed < 60; seed++) { const s = W.fresh(nq, seed * 31), due = new Map(); let last = -1; for (let i = 0; i < 80; i++) { const q = W.nowQ(s); assert.notEqual(q, last, nq + " questions, seed " + seed); if (due.has(q)) { assert.ok(i - due.get(q) > W.BACK, "back too soon"); due.delete(q); } last = q; if ((i * 7 + seed) % 3 === 0) { bad(s); due.set(q, i); } else good(s); } }
    for (const nq of [2, 3]) { const s = W.fresh(nq, 9); for (let i = 0; i < 40; i++) { const q = W.nowQ(s); i % 2 ? bad(s) : good(s); assert.notEqual(W.nowQ(s), q); } }
});
t("guessing never beats knowing", () => {   // the answers and finds alone, with each miss's wait counted as time: 10 minutes
    const run = (acc, secs, seed) => { const s = W.fresh(24, seed), qs = Array.from({ length: 24 }, (_, i) => ({ q: "q", a: String(i) })); let t = 0, run2 = 0, x = seed * 97 + 1; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647; while (t < 600) { const q = W.nowQ(s), ok = rnd() < acc; W.apply(s, ["a", q, ok ? String(q) : "no"], qs); t += secs; if (ok) run2 = 0; else { run2++; t += run2 >= 2 ? W.COOL_S : W.LOOK_S; if (run2 >= 2) run2 = 0; } while (W.apply(s, ["g", 0, 1], qs)) t += 0.6; if (W.room(s) < 1 || s.sp < 1) { if (W.apply(s, ["d"], qs)) t += 6; } } return s.sc; }, avg = (a, q) => Array.from({ length: 30 }, (_, i) => run(a, q, i + 1)).reduce((p, c) => p + c) / 30;
    assert.ok(avg(0.72, 18) > 1.5 * avg(0.25, 2), "72% right at 18 s each beats blind guessing"); assert.ok(avg(1, 20) > avg(0.6, 10), "all right and slow beats 60% and twice as fast");
});
t("a question they missed pays one spark three times and builds no streak, then it's a full one again", () => {
    const s = W.fresh(4, 5), qs = QS.slice(0, 4), q = W.nowQ(s); W.apply(s, ["a", q, "999"], qs); const got = [], shown = []; let st = 0;
    for (let i = 0; i < 60 && got.length < 4; i++) { const n = W.nowQ(s), was = s.st, r = W.apply(s, ["a", n, qs[n].a], qs); assert.ok(r.ok); if (n === q) { got.push(r.add); shown.push(r.shown); if (r.again) assert.equal(s.st, was); } st = s.st; }
    assert.deepEqual(got.slice(0, 3), [1, 1, 1]); assert.ok(got[3] >= 4); assert.deepEqual(shown, [true, false, false, false]); assert.ok(st > 3);
    W.apply(s, ["a", W.nowQ(s), "999"], qs); W.apply(s, ["a", W.nowQ(s), "999"], qs); assert.ok(s.ms.length <= W.AGAIN_N * 4);
});
t("guessing, then remembering most of the answers shown, doesn't beat working them out", () => {   // 10 minutes with walks, finds and upgrades
    const play = (nq, first, acc, mem, seed) => { let x = seed * 7919 + 1; const r = () => (x = (x * 16807) % 2147483647) / 2147483647, qs = Array.from({ length: nq }, (_, i) => ({ q: "q", a: String(i) })), s = W.fresh(nq, seed * 31), know = new Set(); let t = 0, run = 0;
        while (t < 600) { t += 4; for (let i = 0; i < 4 && t < 600; i++) { const q = W.nowQ(s), k = know.has(q) && r() < mem; t += k ? 4 : first; const ok = k || r() < acc; W.apply(s, ["a", q, ok ? String(q) : "no"], qs); know.add(q); if (ok) run = 0; else { run = run >= 2 ? 1 : run + 1; t += run >= 2 ? W.COOL_S : W.LOOK_S; } }
            while (t < 600 && W.apply(s, ["g", W.level(s, "l") - 1, 1], qs)) t += 234 / W.has(s, "b"); t += 1950 / W.has(s, "b"); W.apply(s, ["d"], qs); for (const k of ["l", "j", "p", "b"]) if (W.apply(s, ["b", k], qs)) t += 3; } return s.sc; };
    const avg = (...a) => Array.from({ length: 40 }, (_, i) => play(...a, i + 1)).reduce((a, b) => a + b) / 40;
    for (const nq of [10, 15, 20, 30]) assert.ok(avg(nq, 20, 0.8, 0.95) > avg(nq, 2, 0.25, 0.6), nq + " questions");
});
t("nothing odd in a list breaks the points", () => {
    for (const ev of [["g", "length", 1], ["g", "__proto__", 1], ["g", "push", 1], ["g", 0, "1"], ["g", 0, 1.5], ["g", 0, null], ["g", -1, 1], ["b", "constructor"], ["b", "__proto__"], ["b", "toString"], ["b", null], ["a", "length", "1"], ["a", "__proto__", "1"], ["a", -1, "1"], ["a", 0, { toString: 1 }], ["a", 0, ["1"]], ["d", {}], [null], [], [["a"]], [{}]]) { const s = W.fresh(QS.length, 7); good(s); good(s); W.apply(s, ["g", 0, 1], QS); if (ev[0] === "d") W.apply(s, ["d"], QS); const was = JSON.stringify(s); let r; assert.doesNotThrow(() => { r = W.apply(s, ev, QS); }, JSON.stringify(ev)); assert.equal(r, null, JSON.stringify(ev)); assert.equal(JSON.stringify(s), was); }
});
t("a list too long for one save goes in parts, oldest first, and all of it arrives", () => {
    const s = W.fresh(QS.length, 21), host = copy(s); let list = [], base = 0; const did = (ev) => { const r = W.apply(s, ev, QS); if (r) list.push(ev); return r; };
    while (list.length < 1500) { did(["a", W.nowQ(s), QS[W.nowQ(s)].a]); while (did(["g", W.level(s, "l") - 1, 1])); did(["d"]); W.UP_KEYS.forEach((k) => did(["b", k])); }
    let parts = 0; while (list.length) { const p = W.pack(base, list); assert.ok(p.d.length <= W.LIST_MAX); assert.ok(W.unpack(p).list.length <= W.EVENTS_MAX); assert.ok(W.catchUp(host, p, QS), "part " + parts); list.splice(0, host.en - base); base = host.en; assert.ok(++parts < 50); }
    assert.ok(parts > 3); assert.deepEqual(copy(host), copy(s));
    const long = Array.from({ length: 200 }, (_, i) => ["a", 1, "x".repeat(80)]), p = W.pack(7, long); assert.ok(p.d.length <= W.LIST_MAX && p.n === 7 + W.unpack(p).list.length);
});
t("answers faster than anyone can type are seen for what they are", () => {
    const s = W.fresh(QS.length, 2), mk = (k) => W.pack(0, Array.from({ length: k }, () => ["a", 0, "1"])); assert.equal(W.answersIn(s, mk(202)), 202); assert.ok(W.answersIn(s, mk(202)) > W.answersBy(34)); assert.ok(W.answersIn(s, mk(12)) <= W.answersBy(0)); assert.ok(W.answersBy(600) >= 300, "a quick class is never near it");
    good(s); good(s); assert.equal(W.answersIn(s, W.pack(0, [["a", 0, "1"], ["a", 0, "1"], ["a", 0, "1"]])), 3, "the ones already in aren't counted twice"); assert.equal(W.answersIn(s, null), 0);
});
t("a late student adds only what they can still bring", () => { assert.ok(W.lateShare(0) === 0 && W.lateShare(-3) === 0); assert.ok(W.lateShare(1) < 3); assert.ok(W.lateShare(10) >= W.PER_KID(10) - 1); });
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
        const save = W.pack(acked, all.slice(acked)); if (round % 5 === 2) continue;   // that save never got there
        assert.ok(W.catchUp(host, save, QS)); acked = round % 3 ? host.en : acked; assert.deepEqual(copy(host), copy(s)); assert.ok(W.catchUp(host, save, QS)); assert.deepEqual(copy(host), copy(s));
    }
    assert.ok(s.up.l > 1 && s.sc > 100);
});
t("a made-up list is refused", () => {
    const f = (l) => W.catchUp(W.fresh(QS.length, 2), W.pack(0, l), QS); const q = W.fresh(QS.length, 2).dk[0];
    assert.equal(f([["g", 0, 1]]), false); assert.equal(f([["d"]]), false); assert.equal(f([["b", "l"]]), false); assert.equal(f([["a", (q + 1) % QS.length, "1"]]), false); assert.equal(f(["x"]), false); assert.equal(f([["a", q, QS[q].a]]), true);
    assert.equal(W.unpack({ n: 1, d: "not json" }), null); assert.equal(W.unpack({ n: 1, d: "[1,2,3]" }), null); assert.equal(W.unpack(null), null); assert.equal(W.unpack({ n: 9999, d: "x".repeat(W.LIST_MAX + 1) }), null);
    { const s = W.fresh(QS.length, 2); good(s); good(s); assert.equal(W.catchUp(s, W.pack(0, [["a", q, QS[q].a]]), QS), false, "a page that started over"); }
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

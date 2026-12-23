// Dec 22 (phase 4): the live wall's own rules (js/wallCore.js): what is sent, what comes back, and what a tile says.
// Run: node tools/assign/wall.test.mjs
import assert from "node:assert/strict";
import * as L from "../../js/wallCore.js";
import * as W from "../../js/padWork.js";
let n = 0; const t = (name, f) => { f(); n++; console.log("ok   " + name); };
const st = (i, len = 6) => ({ t: i * 1000, s: { c: W.COLORS[1], w: 3, p: Array.from({ length: len }, (_, j) => [i * 10 + j * 7, 40 + (j % 5)]) } });
/** What the database holds after a send. */
const apply = (db, p) => { if (p.set) return JSON.parse(JSON.stringify(p.set)); const d = JSON.parse(JSON.stringify(db)); Object.entries(p.add).forEach(([k, v]) => { if (k.startsWith("o/")) (d.o = d.o || {})[k.slice(2)] = v; else if (v == null) delete d[k]; else d[k] = v; }); return d; };

t("the first send is the whole problem, then only what is new", () => {
    let ops = [st(1), st(2)], p = L.plan(null, { k: "0_3", ops }), db = apply(null, p);
    assert.deepEqual(Object.keys(p.set.o), ["0", "1"]); assert.equal(L.plan(p.next, { k: "0_3", ops }), null);
    ops = ops.concat(st(3), { u: 1, t: 4000 }); const q = L.plan(p.next, { k: "0_3", ops }); assert.deepEqual(Object.keys(q.add), ["o/2", "o/3"]);
    db = apply(db, q); assert.deepEqual(L.opsOf(db), ops); assert.equal(W.strokesAt(L.opsOf(db)).length, 2);
});
t("another problem, or a pad that got shorter, starts over", () => {
    const p = L.plan(null, { k: "0_3", ops: [st(1), st(2)] });
    assert.ok(L.plan(p.next, { k: "1_0", ops: [] }).set); assert.equal(L.plan(p.next, { k: "1_0", ops: [] }).set.o, undefined); assert.ok(L.plan(p.next, { k: "0_3", ops: [st(1)] }).set);
});
t("words typed on the pad go too, and go away when erased", () => {
    const p = L.plan(null, { k: "0_0", ops: [], x: "x = 4" }); assert.equal(p.set.x, "x = 4");
    assert.deepEqual(L.plan(p.next, { k: "0_0", ops: [], x: "" }).add, { x: null }); assert.equal(L.plan(null, { k: "0_0", ops: [], x: "y".repeat(900) }).set.x.length, 300);
});
t("a very long line is thinned to fit, with both ends kept", () => {
    const o = st(1, 3000), s = L.line(o), d = W.decodeOp(s); assert.ok(s.length <= L.MAX_LINE); assert.deepEqual(d.s.p[0], o.s.p[0]); assert.deepEqual(d.s.p.at(-1), o.s.p.at(-1)); assert.equal(o.s.p.length, 3000);
});
t("no more than the rules allow for one problem", () => { const ops = Array.from({ length: 1005 }, (_, i) => st(i, 2)), p = L.plan(null, { k: "0_0", ops }); assert.equal(Object.keys(p.set.o).length, 1000); assert.equal(L.plan(p.next, { k: "0_0", ops: ops.concat(st(1)) }), null); });
t("a list from the database reads the same as an object", () => { const a = [L.line(st(1)), L.line(st(2))]; assert.deepEqual(L.linesOf({ o: a }), L.linesOf({ o: { 1: a[1], 0: a[0] } })); assert.deepEqual(L.linesOf(null), []); });
t("what a tile says", () => {
    const now = 1e9, o = now - 600000, pad = { k: "0_0" }, s = (x) => L.status(Object.assign({ pad, opened: o, now }, x));
    assert.deepEqual(s({ done: true }), ["done", "Turned in"]); assert.deepEqual(s({ pad: null }), ["none", "Not on a question"]); assert.deepEqual(s({ pad: { k: "0_0", off: 1 } }), ["off", "Left the page"]);
    assert.deepEqual(s({ seen: now - 2000 }), ["on", "Writing"]); assert.deepEqual(s({ seen: now - 60000 }), ["ok", ""]); assert.deepEqual(s({ seen: now - 250000 }), ["quiet", "Quiet 4 min"]);
    assert.deepEqual(s({ seen: 0 }), ["quiet", "Quiet 10 min"]); assert.deepEqual(L.status({ pad, seen: 0, opened: now - 5000, now }), ["ok", ""]);
    // Live notes: the page's own words win, but "Left the page" beats everything except work that is in
    assert.deepEqual(s({ flag: ["help", "Stuck"], seen: 0 }), ["help", "Stuck"]); assert.deepEqual(s({ flag: ["help", "Stuck"], pad: { k: "c1", off: 1 } }), ["off", "Left the page"]); assert.deepEqual(s({ flag: ["done", "Sent"], pad: { k: "c1", off: 1 } }), ["done", "Sent"]); assert.deepEqual(s({ pad: null, wait: "Not open yet" }), ["none", "Not open yet"]);
});
t("the order of the tiles", () => {
    const l = [{ key: "a", st: "ok", k: 3 }, { key: "b", st: "done", k: -1 }, { key: "c", st: "quiet", seen: 50, k: 1 }, { key: "d", st: "quiet", seen: 10, k: 3 }], k = (o) => L.sortTiles(l, o).map((x) => x.key).join("");
    assert.equal(k("class"), "abcd"); assert.equal(k("quiet"), "dcab"); assert.equal(k("q"), "cadb");
});
t("the whole class fits on a Chromebook or laptop without scrolling, and a phone scrolls", () => {
    for (const [n, w, h] of [[25, 1330, 679], [28, 1330, 679], [17, 1330, 679], [4, 1330, 679], [28, 1880, 960]]) { const c = L.colsFor(n, w, h), rows = Math.ceil(n / c), tw = (w - (c - 1) * L.GAP) / c; assert.ok(rows * (tw / 2 + L.BARS) + (rows - 1) * L.GAP <= h, n + " in " + c); }
    assert.equal(L.colsFor(25, 366, 640), 1); assert.equal(L.colsFor(25, 800, 300), 3);
});
console.log(n + " live wall checks passed");

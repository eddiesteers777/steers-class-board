// How far along a student is on My Path (js/pathReady.js). Run: node tools/hub/path-ready.test.mjs
import assert from "node:assert/strict";
import * as P from "../../js/pathReady.js"; import { mapFor } from "../../js/pathMap.js"; import { STANDARDS } from "../../data/standards.js";
let n = 0; const ok = (name, fn) => { fn(); n++; console.log("ok " + name); };
const set = (cls, o) => P.digitsOf(cls, (c) => o[c] || "none");

ok("the standards are the blueprint's, the map's and the class's", () => { for (const cls of ["7th", "8th", "8th-acc"]) { const c = P.codesOf(cls); assert.deepEqual(mapFor(cls).isles.map((i) => i.code).sort(), c.slice().sort()); const all = new Set(STANDARDS[cls].standards.map((s) => s.code)); c.forEach((x) => assert.ok(all.has(x), cls + " " + x)); } assert.deepEqual(P.codesOf("alg1"), []); });
ok("Secure counts in full, Developing half, by blueprint points", () => {
    const all = set("7th", Object.fromEntries(P.codesOf("7th").map((c) => [c, "secure"]))); assert.equal(P.share("7th", all).all, 1);
    const s = P.share("7th", set("7th", { "7.4": "secure", "7.5": "developing", "7.1": "notyet" })); assert.equal(s.cats.NSO, 0.75); assert.equal(s.cats.PR, 0); assert.ok(Math.abs(s.all - 7.5 / 46) < 1e-9);
    const e = P.share("8th", set("8th", { "8.1": "secure" })); assert.ok(Math.abs(e.all - 29 / 17 / 46) < 1e-9);
});
ok("a student's line keeps the best, and marks what slipped", () => {
    const a = set("7th", { "7.1": "developing" }), b = set("7th", { "7.1": "secure", "7.2": "notyet" }), c = set("7th", { "7.1": "notyet", "7.2": "developing" });
    const k = P.kidLine([{ d: "2026-10-01", s: a }, { d: "2026-11-01", s: b }, { d: "2026-12-01", s: c }], ["7.2", "7.2", "7.4", "7.5", "7.6"]);
    assert.equal(k.s, set("7th", { "7.1": "secure", "7.2": "developing" })); assert.equal(k.f[0], "1"); assert.equal(k.f[1], "0"); assert.equal(k.w.length, 3); assert.ok(k.w[0].startsWith("2026-10-01 ")); assert.deepEqual(k.n, ["7.2", "7.4", "7.5"]); assert.equal(P.kidLine([]), null);
    const many = P.kidLine(P.codesOf("8th").map((_, i) => ({ d: "2026-09-" + ("0" + (i + 1)).slice(-2), s: set("8th", Object.fromEntries(P.codesOf("8th").slice(0, i + 1).map((x) => [x, "secure"]))) })));
    assert.equal(many.w.length, P.WAS); assert.equal(many.w[many.w.length - 1].split(" ")[1], many.s); JSON.stringify(k.w).includes("[[") && assert.fail("no lists inside lists");
});
ok("the days looked back at", () => { assert.deepEqual(P.lookDays("2026-12-01", "2026-12-22"), ["2026-12-01", "2026-12-08", "2026-12-15", "2026-12-22"]); const y = P.lookDays("2026-08-10", "2027-05-20"); assert.ok(y.length <= 30 && y[y.length - 1] === "2027-05-20" && y[0] < "2026-08-24"); assert.deepEqual(P.lookDays("", "2026-12-22"), ["2026-12-22"]); });
ok("growth is beside their own earlier work, and never below zero", () => {
    const w = ["2026-10-01 " + set("7th", { "7.4": "developing" }), "2026-11-20 " + set("7th", { "7.4": "secure" }), "2026-12-18 " + set("7th", { "7.4": "secure", "7.5": "secure" })], me = { s: w[2].split(" ")[1], f: "", w, n: ["7.1"] }, t = "1111100000000000000000";
    const v = P.viewOf({ cls: "7th", me, t, lamps: { "7.4": 3, "7.5": 1 }, today: "2026-12-22" });
    assert.equal(v.since, "2026-11-20"); assert.equal(v.grew, Math.round(1000 / 46) - Math.round(500 / 46)); assert.equal(v.cats.find((c) => c.id === "NSO").grew, 50); assert.equal(v.cats.find((c) => c.id === "PR").grew, 0); assert.equal(v.lit, 4); assert.ok(Math.abs(v.can - 16 / 46 - 0) < 1e-9 || v.can > 0);
    assert.equal(v.next[0].code, "7.1"); assert.ok(!v.next.some((x) => x.code === "7.4")); assert.ok(v.isles["7.4"].taught && !v.isles["7.10"].taught);
});
ok("a student with no class work yet still has a map and a first stop", () => { const v = P.viewOf({ cls: "8th", me: null, t: "", lamps: {} }); assert.equal(v.ready, 0); assert.equal(v.any, false); assert.equal(v.grew, 0); assert.equal(v.next[0].code, "8.1"); assert.equal(P.viewOf({ cls: "alg1" }), null); });
ok("odd data never breaks it", () => { const v = P.viewOf({ cls: "7th", me: { s: "39x-2", f: null, w: ["nope", 4, null], n: ["constructor", "8.1", "7.2"] }, t: "zz", lamps: { "7.1": "x", "7.2": 99 } }); assert.ok(v.ready >= 0 && v.ready <= 1); assert.equal(v.isles["7.2"].lamps, 3); assert.ok(v.next.every((x) => v.isles[x.code])); });
ok("no words that promise a score", () => { const v = P.viewOf({ cls: "7th", me: null, t: "", lamps: {} }); assert.ok(!/grade level|percentile|predict/i.test(JSON.stringify(v))); });
console.log(n + " checks passed");

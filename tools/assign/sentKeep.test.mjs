// Dec 14: js/sentKeep.js (the Assignments page keeps what it already sent, so opening it again doesn't send it all again).
// Run: node tools/assign/sentKeep.test.mjs
import assert from "node:assert/strict";
const SK = await import("../../js/sentKeep.js");

// fingerprints: the same text gives the same one, a one-letter change a different one, and they stay short
assert.equal(SK.hash("abc"), SK.hash("abc"));
assert.notEqual(SK.hash("abc"), SK.hash("abd"));
assert.ok(SK.hash(JSON.stringify({ big: "x".repeat(50000) })).length <= 11, "short, whatever the size");
{ const seen = new Set(); for (let i = 0; i < 20000; i++) seen.add(SK.hash("asg/123456/r/dev" + i + "|" + i % 7)); assert.equal(seen.size, 20000, "no two of 20,000 match"); }
// a document's fingerprint leaves out its own time stamp, nothing else
assert.equal(SK.docHash({ a: 1, at: 5 }), SK.docHash({ a: 1, at: 99 }));
assert.notEqual(SK.docHash({ a: 1, at: 5 }), SK.docHash({ a: 2, at: 5 }));
assert.notEqual(SK.docHash({ a: 1, b: { at: 1 } }), SK.docHash({ a: 1, b: { at: 2 } }), "only the top time stamp is left out");

// round trip: what is written reads back the same
const maps = {}; SK.KINDS.forEach((k) => { maps[k] = new Map(); });
maps.rel.set("asg/111111/r/devA", SK.hash("one")); maps.rel.set("asg/111111/r/devB", SK.hash("two"));
maps.fix.set("asg/222222/r/devA", SK.hash("list"));
maps.doc.set("data/i_asX_5th", SK.hash("copy")); maps.doc.set("res", SK.hash("summary"));
const doc = SK.write(maps, "sigX", 1797270000000);
assert.equal(doc.sig, "sigX"); assert.equal(doc.sat, 1797270000000); assert.equal(doc.v, 1);
assert.deepEqual(Object.keys(doc).sort(), ["at", "cy", "doc", "fix", "man", "priv", "rel", "sat", "sig", "v"]);
const back = SK.read(JSON.parse(JSON.stringify(doc)));
SK.KINDS.forEach((k) => assert.deepEqual([...back[k].entries()], [...maps[k].entries()], k));
assert.equal(back.sig, "sigX"); assert.equal(back.sat, 1797270000000);

// nothing there, or junk: an empty record (everything is sent once, the way it was)
for (const bad of [null, undefined, 7, "x", [], { rel: [1, 2] }, { rel: { a: 5, b: "" }, sig: 9, sat: "soon" }]) {
    const r = SK.read(bad); SK.KINDS.forEach((k) => assert.equal(r[k].size, 0, "empty " + k + " for " + JSON.stringify(bad))); assert.equal(r.sig, ""); assert.equal(r.sat, 0);
}
// at most MAX keys a kind, the last ones kept
{ const m = new Map(); for (let i = 0; i < SK.MAX + 50; i++) m.set("k" + i, "h" + i); const w = SK.write({ rel: m }, "");
  assert.equal(Object.keys(w.rel).length, SK.MAX); assert.ok(w.rel["k" + (SK.MAX + 49)] && !w.rel.k0); assert.deepEqual(w.man, {}); }

// seed: what this page sent since it opened wins over the older record
{ const into = new Map([["a", "new"]]); SK.seed(into, new Map([["a", "old"], ["b", "rec"]])); assert.deepEqual([...into.entries()].sort(), [["a", "new"], ["b", "rec"]]); }

// sameList: same items in another order are the same list; a changed or missing item is not
const L = [{ id: "a", n: 1 }, { id: "b", n: 2 }];
assert.ok(SK.sameList(L, [{ id: "b", n: 2 }, { id: "a", n: 1 }]));
assert.ok(!SK.sameList(L, [{ id: "a", n: 1 }, { id: "b", n: 3 }]));
assert.ok(!SK.sameList(L, [{ id: "a", n: 1 }]));
assert.ok(SK.sameList([], null) && SK.sameList([null], []));

console.log("sentKeep tests passed");

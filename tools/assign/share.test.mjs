// Share with a teacher (Dec 15): the view-only copy of an assignment. node tools/assign/share.test.mjs (no browser, no network).
import assert from "node:assert/strict";
const root = new URL("../../", import.meta.url).href;
const SH = await import(root + "js/shareAsg.js"), C = await import(root + "js/assignCore.js");
const { templatesFor } = await import(root + "js/freshAll.js");

// tokens: 24 letters and digits, all different, read back from the address
const seen = new Set(); for (let i = 0; i < 500; i++) { const t = SH.newToken(); assert.ok(SH.okToken(t), t); seen.add(t); }
assert.equal(seen.size, 500);
assert.ok(!SH.okToken("abc")); assert.ok(!SH.okToken("a".repeat(23) + "!")); assert.ok(!SH.okToken(null));
const t = SH.newToken();
assert.equal(SH.tokenFrom("#" + t, ""), t); assert.equal(SH.tokenFrom("", "?t=" + t), t); assert.equal(SH.tokenFrom("#nope", ""), "");
assert.equal(SH.shareUrl("https://anchorboard.web.app/", t), "https://anchorboard.web.app/share.html#" + t);

const pool = [3, 5, 8, 11, 6, 9].map((n, i) => ({ id: "p" + i, std: "7.10", q: "Solve: x + " + n + " = " + (n + 7), a: "7", ch: ["7", "8", "6", String(n)], lvl: 1 }));
const names = { "1st": ["Ava A.", "Ben B."], "3rd": ["Cam C."] };
const base = { id: "a1", code: "123456", cls: "Math 7", periods: ["1st", "3rd"], names, due: Date.now() + 864e5, status: "open", opts: Object.assign({}, C.DEFAULTS, { need: 3 }),
    res: { rows: [{ nm: "Ava A.", g: 0.9 }] }, live: { "1st": { st: "go" } }, title: "One-step equations", pp: { got: { "1st": { rows: [{ nm: "Ben B." }] } } } };

// practice: a few problems per skill, no answers unless the key is on, nothing about students
const prac = Object.assign({}, base, { type: "practice", skills: [{ k: "s1", std: "7.10", name: "One-step equations", pool, w: 1, need: 3 }] });
const d0 = SH.shareDoc(prac, "OWNER", false), s0 = JSON.stringify(d0);
assert.equal(d0.kind, "share"); assert.equal(d0.owner, "OWNER"); assert.equal(d0.key, false); assert.equal(d0.tl, "Practice");
assert.equal(d0.qs.length, 1); assert.equal(d0.qs[0].items.length, 4); assert.equal(d0.qs[0].need, 3); assert.equal(d0.qs[0].of, 6);
assert.ok(d0.qs[0].items.every((x) => !("a" in x) && x.ch.length === 4));
for (const bad of ["Ava", "Ben", "Cam", "123456", "1st", "3rd", "due", "res", "live", "names", "periods", "code"]) assert.ok(!s0.includes(bad), "practice share has " + bad);
const d1 = SH.shareDoc(prac, "OWNER", true);
assert.equal(d1.key, true); assert.ok(d1.qs[0].items.every((x) => x.a === "7"));

// test: one problem per question (the pick), bonus and points kept, fresh numbers marked and sampled
const g = templatesFor("7.5").map((x) => x.id).slice(0, 3);
const test = Object.assign({}, base, { type: "test", skills: [
    { k: "q1", std: "7.10", name: "Q1", pool, w: 2, pin: 2 },
    { k: "q2", std: "7.10", name: "Q2", pool, w: 1, pin: -1, bx: 1 },
    { k: "q3", std: "7.5", name: "Q3", pool: [], gen: g, mix: "fresh", w: 1, pin: -1 }] });
const d2 = SH.shareDoc(test, "OWNER", false), s2 = JSON.stringify(d2);
assert.equal(d2.qs.length, 3); assert.equal(d2.tl, "Test");
assert.equal(d2.qs[0].items.length, 1); assert.equal(d2.qs[0].items[0].q, pool[2].q); assert.equal(d2.qs[0].w, 2);
assert.equal(d2.qs[1].items[0].q, pool[0].q); assert.equal(d2.qs[1].bx, 1);
assert.equal(d2.qs[2].fresh, 1); assert.ok(d2.qs[2].items[0].q.length > 3);
assert.ok(!s2.includes("\"a\":"), "test share without key has answers");
for (const bad of ["Ava", "Ben", "Cam", "123456"]) assert.ok(!s2.includes(bad), "test share has " + bad);
// a test given in another app prints the same problem as its saved pick
const ext = Object.assign({}, test, { ext: { app: "Magma", i: [4, 1, -1] } });
assert.equal(SH.shareDoc(ext, "O", false).qs[0].items[0].q, pool[4].q);
// test corrections can't be shared; a change shows in the key (so the copy is refreshed), the time does not
assert.ok(!SH.canShare({ type: "fix", skills: [{}] })); assert.ok(SH.canShare(prac)); assert.ok(!SH.canShare({ type: "practice", skills: [] }));
const k0 = SH.shareKey(d0); assert.equal(SH.shareKey(Object.assign({}, d0, { at: 5 })), k0); assert.notEqual(SH.shareKey(d1), k0);
// small enough for one document
assert.ok(JSON.stringify(SH.shareDoc(Object.assign({}, prac, { skills: Array.from({ length: 40 }, (_, i) => ({ k: "s" + i, std: "7.10", name: "S" + i, pool })) }), "O", true)).length < 200000);
// Dec 15: a class's teacher view: the class's open assignments the Class Page lists, matched by title + due, no key
const idx = [
    { id: "a1", title: "One-step equations", type: "practice", cls: "7th", status: "open", due: 5 },
    { id: "t1", title: "Unit test", type: "test", cls: "7th", status: "open", due: 9 },
    { id: "d1", title: "Draft", type: "practice", cls: "7th", status: "draft" },
    { id: "c1", title: "Closed", type: "practice", cls: "7th", status: "closed" },
    { id: "g1", title: "Follow-up", type: "practice", cls: "7th", status: "open", grp: { band: "x" } },
    { id: "e1", title: "Magma test", type: "test", cls: "7th", status: "open", ext: 1 },
    { id: "o1", title: "Eighth", type: "practice", cls: "8th", status: "open" }];
const defs = new Map([["a1", Object.assign({}, prac, { key: 1, share: { t, key: true } })], ["t1", test], ["d1", prac], ["c1", prac], ["g1", prac], ["e1", test], ["o1", prac]]);
const cd = SH.classDoc("OWNER", "7th", idx, defs), cs = JSON.stringify(cd);
assert.equal(cd.kind, "share"); assert.equal(cd.scope, "class"); assert.equal(cd.c, "7th"); assert.equal(cd.t, "OWNER"); assert.equal(cd.key, false);
assert.deepEqual(cd.list.map((x) => x.t), ["One-step equations", "Unit test"]);
assert.ok(!cs.includes('"a":'), "a class link never has answers, even when that assignment's own link has the key on");
for (const bad of ["Ava", "Ben", "Cam", "123456", "Eighth", "Draft", "Closed", "Follow-up", "Magma"]) assert.ok(!cs.includes(bad), "class doc has " + bad);
assert.equal(SH.classEntry(cd, "Unit test", 9).qs.length, 3); assert.equal(SH.classEntry(cd, "Unit test", 8), null);
assert.equal(SH.classDoc("OWNER", "7th", idx, new Map()).list.length, 0);   // nothing readable, nothing shown
assert.equal(SH.tvFrom("#tv=" + t), t); assert.equal(SH.tvFrom("#tv=short"), ""); assert.equal(SH.tvFrom("#" + t), "");
assert.equal(SH.classUrl("https://x.app/", "U1", "8th-acc", t), "https://x.app/class.html?t=U1&c=8th-acc#tv=" + t);
console.log("share.test: all passed");

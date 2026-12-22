// STEM Evidence Phase 3 rules: exports never carry a roster name, observer links never carry one either. node tools/evidence/share.test.mjs
import assert from "node:assert/strict";
import * as K from "../../js/captureCore.js"; import * as P from "../../js/exportCore.js"; import * as O from "../../js/observeCore.js"; import { linesOf, itemsOf, refsOf } from "../../js/evidenceList.js";
const at = new Date("2026-12-21T09:05:00").getTime(), day = "2026-12-21", rosters = { "2nd": ["Avery", "Will", "Anne-Marie"] };
const list = K.entriesOf({ ev: {
    r1: { k: "run", at, end: at + 6e5, p: "2nd", topic: "Functions (day 1)", std: "8.13", src: "me", run: "r1", n: 12, due: 0 }, b1: { k: "block", at: at + 1, p: "2nd", src: "me", run: "r1", how: ["Gave a hint"] }, n1: { k: "note", at: at + 2, p: "2nd", src: "me", run: "r1", t: "avery got it" },
    log_2nd: { k: "log", at: at + 5, p: "2nd", topic: "Avery's method", std: "8.13", src: "me", f: { show: "9 of 12 had it", change: "They will need more time" }, pre: [{ src: "app", t: "Quiz, 12 students: 75% average" }, { src: "plan", t: "Exit ticket" }] },
    o1: { k: "run", at: at + 9, end: at + 10, p: "2nd", topic: "", std: "", src: "obs", by: "math teacher", run: "o1", n: 12 }, o2: { k: "resp", at: at + 9, p: "2nd", src: "obs", run: "o1", r: "Partly right", f: "Asked why" }, o3: { k: "wait", at: at + 9, p: "2nd", src: "obs", run: "o1", w1: 4 } } });
const g = K.grouped(list).map((x) => Object.assign({ day }, x)); assert.equal(g.length, 3);
const go = (o) => P.buildExport(Object.assign({ title: "Evidence", groups: [{ h: "", list: g }], labels: ["app", "me", "obs"], rosters }, o));
let r = go(), t = P.plain(r);
assert.ok(!/avery|\bwill\b/i.test(t), "a name in any case is left out"); assert.deepEqual(r.words.map((w) => w[0]).sort(), ["Avery", "avery", "will"].sort()); assert.equal(r.out, 3); assert.match(t, /Topic left out, 8\.13/);
assert.match(t, /Functions \[day 1\]/, "square brackets"); assert.match(t, /Recorded by app:\n- Quiz, 12 students/); assert.ok(!/Exit ticket/.test(t), "a plan stays out unless asked for"); assert.match(t, /Mon, Dec 21, 2026, 9:05 AM, 2nd period, live capture/);
assert.match(t, /Entered by observer, math teacher:/); assert.match(t, /The teacher's follow-up: Asked why 1/); assert.match(t, /after the teacher's question 4 seconds average.*Timed by the observer's taps/); assert.match(t, /How I responded: Gave a hint 1/);
r = go({ keep: new Set(["will"]) }); assert.match(P.plain(r), /They will need more time/); assert.ok(!/avery/i.test(P.plain(r))); r = go({ labels: ["plan"] }); assert.equal(r.n, 1); assert.match(P.plain(r), /Planned only:\n- Exit ticket/); assert.match(P.countLine(r), /^1 entry\. Planned only in 1\.$/);
assert.deepEqual(P.nameWords("Anne-Marie's work, Marie, Willow", P.firstNames(rosters)), ["Anne-Marie"]);
// checklist
assert.deepEqual(linesOf("• First one\n\n  2. Second (a)\r\n- Third\n"), ["First one", "2. Second (a)", "Third"]); assert.deepEqual(itemsOf({ b: { t: "B", n: 2 }, a: { t: "A", n: 1 }, c: { t: "C", n: 0, x: 1 } }).map((x) => x.t), ["A", "B"]);
assert.deepEqual(refsOf({ refs: { "2026-12-21|r1": 1, "2026-12-20|z": 0, "bad|x": 1 } }).map((x) => x.id), ["r1"]);
// observer link: numbers only
const chart = { items: [{ id: "d0", k: "pair", x: 1, y: 2, r: 0 }, { id: "s", k: "station", x: 5, y: 5, r: 0, label: "Avery's corner" }], seats: { "d0:0": "Avery", "d0:1": "Will" } };
const L = O.linkDoc({ owner: "T", day, per: "2nd", cls: "8th", topic: "Functions", std: "8.13", chart, count: 30 }); assert.equal(L.n, 2); assert.ok(!/Avery|Will/.test(JSON.stringify(L)), "no names in the link"); assert.equal(new Date(L.until).getHours(), 0); assert.ok(L.until > at);
assert.equal(O.linkDoc({ day, per: "2nd", chart: null, count: 21 }).n, 21);
// what an observer sent is cut down to a capture, and can't land on the teacher's own entries
const inc = O.fromObserver("GuEst12345", { role: "Coach", ev: { log_2nd: { k: "log", at, f: { show: "x" } }, r: { k: "run", at, end: at + 5, p: "9th", run: "r", src: "app", n: 5, pwn: "<b>" }, s: { k: "seat", at, seat: "d0:0", run: "r", score: 99 }, old: { k: "note", at: at - 9e8, t: "late" }, u: { k: "q", at, lv: "2", run: "r", x: 1 }, long: { k: "note", at, t: "y".repeat(9000), run: "r" } } }, { day, per: "2nd" });
assert.deepEqual(Object.values(inc).map((e) => e.k).sort(), ["note", "q", "run", "seat"]); const run = Object.values(inc).find((e) => e.k === "run"), seat = Object.values(inc).find((e) => e.k === "seat"); assert.equal(run.p, "2nd"); assert.equal(run.src, "obs"); assert.ok(!("pwn" in run) && !("score" in seat)); assert.equal(seat.run, Object.keys(inc).find((k) => inc[k] === run)); assert.equal(Object.values(inc).find((e) => e.k === "note").t.length, 500);
const a1 = O.toAdd(inc, {}); assert.equal(Object.keys(a1).length, 3, "undone taps are not added"); assert.deepEqual(O.toAdd(inc, a1), {}, "adding twice does nothing");
const id = Object.keys(a1).find((k) => a1[k].k === "seat"), mine = Object.assign({}, a1, { [id]: Object.assign({}, a1[id], { topic: "Mine" }) }); assert.deepEqual(O.toAdd(inc, mine), {}, "the teacher's topic stays"); assert.deepEqual(O.toAdd(inc, Object.assign({}, a1, { [id]: K.removed(a1[id]) })), {}, "deleted stays deleted");
const undone = JSON.parse(JSON.stringify(inc)); undone[id].x = 1; assert.equal(O.toAdd(undone, a1)[id].x, 1, "an undo after adding comes through");
console.log("evidence share: ok");

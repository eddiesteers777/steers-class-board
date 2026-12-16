// Practice paths that reach the Student hub (js/pathSend.js). node tools/acap/path-send.test.mjs
import assert from "node:assert/strict";
import * as PS from "../../js/pathSend.js";
import { cleanPath } from "../../functions-hub/core.js";

const NOW = Date.parse("2026-12-16T15:00:00Z"), day = 864e5;
// the document, cleaned: off by default, junk dropped
const d0 = PS.cleanDoc(null);
assert.deepEqual(d0, { on: false, kids: {}, cur: {}, hist: {}, lease: null });
const d1 = PS.cleanDoc({ on: true, kids: { "Ben Lee": { pin: "8.5", skip: ["8.2", 7], pause: 1 } }, cur: { "Ben Lee": { id: "a", code: "123456", std: "8.3", k: "back", name: "Exp", lv: [1, 2, 7], for: "8.5", at: 5 }, Bad: { code: "12", k: "back" } }, hist: { "Ben Lee": [{ k: "nope" }, { k: "practice", std: "8.1", at: 1 }] } });
assert.equal(d1.on, true); assert.deepEqual(d1.kids["Ben Lee"], { pin: "8.5", skip: ["8.2", "7"], pause: true });
assert.deepEqual(Object.keys(d1.cur), ["Ben Lee"]); assert.deepEqual(d1.cur["Ben Lee"].lv, [1, 2]);
assert.equal(d1.hist["Ben Lee"].length, 1);
assert.deepEqual(PS.fromLocal(JSON.stringify({ kids: { Ava: { pin: "8.4" } } })), { Ava: { pin: "8.4", skip: [], pause: false } });
assert.equal(PS.fromLocal("{}"), null); assert.equal(PS.fromLocal("nonsense"), null);
console.log("ok - the paths document is cleaned, and the old this-device copy moves up");

// recent steps are left out of the next pick for a few days
assert.deepEqual(PS.recentCodes([{ std: "8.1", at: NOW - 4 * day }, { std: "8.3", at: NOW - day }], NOW), ["8.3"]);

// finished: Required met (or Max problems) on every skill, on any Chromebook
const pub = { opts: { need: 2, tries: 2 }, skills: [{ need: 2, pool: [{ q: "a" }, { q: "b" }, { q: "c" }] }] };
assert.equal(PS.practiceFinished(pub, [{ lg: [{ k: 0, i: 0, o: 1 }] }]), false);
assert.equal(PS.practiceFinished(pub, [{ lg: [{ k: 0, i: 0, o: 1 }] }, { lg: [{ k: 0, i: 0, o: 1 }, { k: 0, i: 1, o: 1 }] }]), true);
assert.equal(PS.practiceFinished(null, [{ lg: [{ k: 0, i: 0, o: 1 }] }]), false);
const cur = { id: "a1", code: "123456", std: "8.3", k: "back", name: "Exponents", lv: [1, 2], for: "8.5", at: NOW - day };
assert.equal(PS.curState(cur, [{ id: "a1", code: "123456", status: "open" }], false), "open");
assert.equal(PS.curState(cur, [{ id: "a1", code: "123456", status: "open" }], true), "done");
assert.equal(PS.curState(cur, [{ id: "a1", code: "123456", status: "closed" }], false), "gone");
assert.equal(PS.curState(cur, [], false), "gone");
assert.equal(PS.curState(null, [], false), null);
console.log("ok - a step is open, finished, or closed by the teacher");

// what to do this round
const steps = [{ kind: "practice", code: "8.5", name: "Sci", levels: [1, 2] }, { kind: "first", code: "8.9", name: "Slope", levels: [2] }];
const pools = { "8.5": [1, 2], "8.9": [1, 2, 3, 4, 5] }, poolOf = (s) => pools[s.code] || [];
assert.deepEqual(PS.decide({ paused: false, cur, state: "open", steps, poolOf }), { finish: false, drop: false, make: null });
const a = PS.decide({ paused: false, cur, state: "done", steps, poolOf });
assert.equal(a.finish, true); assert.equal(a.make.step.code, "8.9");   // 8.5 has too few problems, so the next one
assert.deepEqual(PS.decide({ paused: true, cur, state: "done", steps, poolOf }), { finish: true, drop: false, make: null });
const b = PS.decide({ paused: false, cur: null, state: null, steps, poolOf: () => [1, 2, 3, 4] });
assert.equal(b.make.step.code, "8.5"); assert.equal(b.finish, false);
assert.equal(PS.decide({ paused: false, cur, state: "gone", steps: [], poolOf }).drop, true);
console.log("ok - Start on its own: a finished step makes the next one; paused or no problems makes nothing");

// the cur entry, the history, and what the hub gets
const back = { kind: "back", code: "8.3", name: "Exponents", levels: [1, 2] };
const c2 = PS.curFor(back, { id: "x9", code: 654321 }, { code: "8.5" }, NOW);
assert.deepEqual(c2, { id: "x9", code: "654321", std: "8.3", k: "back", name: "Exponents", lv: [1, 2], for: "8.5", at: NOW });
const hist = [PS.histFor({ k: "floor", std: "F:mult", name: "Multiplication facts" }, NOW - day), PS.histFor({ k: "practice", std: "8.1", name: "Real numbers" }, NOW, true)];
const kid = PS.forHub(c2, [{ kind: "practice", code: "8.5", name: "Sci", levels: [1, 2], state: "notyet", latest: 0.1, why: "Not Yet (10% latest)" }, back], false, hist);
assert.deepEqual(kid.steps.map((s) => [s.k, s.code]), [["back", "8.3"], ["practice", "8.5"]]);
assert.equal(kid.steps[0].c, "654321"); assert.equal(kid.steps[0].for, "8.5");
assert.deepEqual(kid.done, [{ k: "floor", code: "", name: "Multiplication facts" }]);   // a step the teacher closed never shows
assert.ok(!/notyet|latest|Not Yet|%/.test(JSON.stringify(kid)));
assert.deepEqual(PS.forHub(c2, [], true, hist), { paused: true, steps: [], done: [] });
// the hub server cleans it again and gives the step on the hub its progress
const fromHub = cleanPath(kid, [{ code: "654321", st: "go", pct: 0.4 }]);
assert.deepEqual(fromHub.steps[0], { k: "back", code: "8.3", name: "Exponents", lv: [1, 2], for: "8.5", c: "654321", st: "go", pct: 0.4 });
assert.equal(cleanPath(kid, []).steps[0].c, undefined);   // closed or not on their list: no button
console.log("ok - the hub gets plain steps with the join code, no states or scores; closed steps stay hidden");

// the board shows the step on the hub first
assert.deepEqual(PS.composed(c2, steps).map((s) => s.code), ["8.3", "8.5", "8.9"]);
assert.equal(PS.composed(c2, steps)[0].sent, "654321");
assert.deepEqual(PS.composed(null, steps).map((s) => s.code), ["8.5", "8.9"]);
// hub names match the short names students tap; one computer at a time
const names = PS.hubNames(["Ava Robinson", "", "Ava Rogers", "Ben Lee"]);
assert.deepEqual([...names.values()], ["Ava Rob.", "Ava Rog.", "Ben L."]);
assert.equal(PS.leaseFree(null, "me", NOW), true); assert.equal(PS.leaseFree({ by: "you", until: NOW + 1e3 }, "me", NOW), false);
assert.equal(PS.leaseFree({ by: "you", until: NOW - 1 }, "me", NOW), true); assert.equal(PS.leaseFree({ by: "me", until: NOW + 1e3 }, "me", NOW), true);
console.log("ok - board order, hub names and one computer at a time");
// a warm-up or building block names the standard it leads to, never another building block
assert.equal(PS.curFor({ kind: "floor", code: "F:mul", name: "Mult" }, { id: "1", code: "111111" }, { kind: "floor", code: "F:int" }).for, "");
const fs2 = (await import("../../js/pathCore.js")).forStudent({ steps: [{ kind: "floor", code: "F:mul", name: "M" }, { kind: "floor", code: "F:int", name: "I" }, { kind: "practice", code: "8.3", name: "E" }] });
assert.deepEqual(fs2.steps.map((s) => s.for), ["8.3", "8.3", undefined]);
console.log("ok - building blocks lead to the standard, never to another building block");
console.log("path send: all checks pass");

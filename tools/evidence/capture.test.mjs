// STEM Evidence, capture and log rules: node tools/evidence/capture.test.mjs (no browser, no network)
import * as K from "../../js/captureCore.js";
import assert from "node:assert/strict";
const e = (k, o) => Object.assign({ k, at: 1, p: "2nd", topic: "T", std: "8.13", src: "me", run: "r" }, o);
// a day: removed and unknown entries are left out, an unknown label falls back to the honest one
const day = { ev: { b: e("note", { at: 5, t: "x" }), a: e("block", { at: 2 }), c: e("block", { at: 3, x: 1 }), d: { k: "other", at: 4 }, z: e("score", { at: 9, src: "guess" }) } };
assert.deepEqual(K.entriesOf(day).map((x) => x.id), ["a", "b", "z"]); assert.equal(K.entriesOf(day)[2].src, "me"); assert.deepEqual(K.entriesOf(null), []);
// undo empties every word
const gone = K.removed(e("log", { f: { show: "Avery had it" }, pre: [{ t: "x" }], how: ["y"], n: 3 }));
assert.equal(gone.x, 1); assert.deepEqual([gone.f.show, gone.pre, gone.how, gone.topic, gone.k, gone.p, gone.src], ["", [], [], "", "log", "2nd", "me"]);
// bells: today's pick, then the day's schedule, then Regular
const bells = { periods: { "1st": { start: "07:50", end: "08:55" }, "2nd": { start: "08:59", end: "10:00" } }, schedules: { late: { periods: { "1st": { start: "10:00", end: "10:30" } } } }, days: { "2026-12-22": "late" }, today: { date: "2026-12-21", id: "regular" } }, at = (h, m) => new Date(2026, 11, 21, h, m);
assert.equal(K.periodAt(K.bellsOn(bells, "2026-12-21"), ["1st", "2nd"], at(9, 0)), "2nd"); assert.equal(K.periodAt(K.bellsOn(bells, "2026-12-21"), ["1st", "2nd"], at(8, 57)), "", "between classes is no period");
assert.equal(K.periodAt(K.bellsOn(bells, "2026-12-22"), ["1st", "2nd"], at(10, 5)), "1st"); assert.equal(K.periodAt(K.bellsOn(null, "2026-12-21"), ["1st"], at(9, 0)), "");
assert.equal(K.checksDue(0, 179000), 0); assert.equal(K.checksDue(0, 180000), 1); assert.equal(K.clock(65400), "1:05");
// percent responding counts a student once
const seats = [e("seat", { seat: "a:0" }), e("seat", { seat: "a:0" }), e("seat", { seat: "a:1" })];
assert.deepEqual(K.responding(seats, 8), { n: 2, of: 8, pct: 25 }); assert.deepEqual(K.responding(seats, 0), { n: 2, of: 0, pct: null });
const list = seats.concat([
    e("block", { how: ["Gave a hint", "Asked a question"] }), e("block", { how: [] }),
    e("check", { fmt: "pairs", ac: 1 }), e("check", { fmt: "no" }), e("check", { fmt: "groups" }),
    e("tech", { ms: 90000, n: 4 }), e("tech", { ms: 60000, n: 1 }),
    e("act", { a: "teach", ms: 240000 }), e("act", { a: "teach", ms: 60000 }), e("act", { a: "practice", ms: 600000 }),
    e("wait", { w1: 3, w2: 2 }), e("wait", { w1: 5 }), e("wait", { w1: 9, no: 1 }),
    e("q", { lv: "1" }), e("q", { lv: "3" }), e("q", { lv: "3" }),
    e("resp", { r: "Wrong", f: "Asked why" }), e("exp", { claim: 1, reason: 1 }), e("exp", { claim: 1, crit: 0 })]);
const say = Object.fromEntries(K.runLines({ n: 8, due: 6 }, list).map((x) => [x.k, x.t]));
assert.equal(say.block, "2 roadblocks. How I responded: Gave a hint 1, Asked a question 1.");
assert.equal(say.check, "Students were interacting in 2 of 3 checks [in pairs 1, in groups 1]. The talk was about math in 1 of 1. 3 of 6 checks were not answered.");
assert.equal(say.tech, "2 tech problems, 2.5 minutes, 7 student-minutes lost [minutes x students affected].");
assert.equal(say.act, "Teacher delivery 5 min, Practice 10 min.");
assert.equal(say.wait, "Wait time: after my question 4 seconds average, 2 questions; after a response 2 seconds average, 1 response; 1 question got no answer. Timed by my taps.");
assert.equal(say.q, "3 questions by level: Recall 1, Strategic 2."); assert.equal(say.seat, "2 of 8 students answered, 25%. 3 answers in all.");
assert.equal(say.resp, "1 student response. My follow-up: Asked why 1."); assert.equal(say.exp, "2 student explanations: claim in 2, evidence in 0, reasoning in 1, critique in 0.");
assert.ok(!/[()]/.test(Object.values(say).join(" ")), "no parentheses in anything that gets copied"); assert.deepEqual(K.runLines({}, []), []);
// details left for after class
assert.equal(K.missing(list[4]).key, "how"); assert.equal(K.missing(list[3]), null); assert.equal(K.missing(list[7]).key, "ac"); assert.equal(K.missing(list[6]), null);
assert.equal(K.missing(e("group", { g: "conflict", how: [] })).key, "how"); assert.equal(K.missing(e("group", { g: "roles" })), null); assert.equal(K.missing(e("resp", { r: "Wrong", f: "" })).key, "f");
// one-tap answers go in and come back out without touching typed words
assert.equal(K.toggleChip("", "Quiz"), "Quiz"); assert.equal(K.toggleChip("my own words, Quiz", "Quiz"), "my own words"); assert.ok(K.hasChip("Quiz, Test", "Test")); assert.ok(!K.hasChip("Quizzes", "Quiz"));
assert.equal(K.hasLog({ f: { show: " " } }), false); assert.equal(K.hasLog({ f: { show: "x" } }), true);
// the plan: a standard is filled in only when it is sure
const D = (stds) => ({ title: "Functions", agendaLine: "Functions: Guided Notes", problems: stds.map((std) => ({ std })) }), week = { monday: "2026-12-07", classes: { "8th": { days: [D(["8.13"]), D(["8.13", "8.9"]), D([])] } } };
assert.deepEqual(K.planned(week, null, "8th", "2026-12-07").stds, ["8.13"]);
const tue = K.planned(week, null, "8th", "2026-12-08"); assert.deepEqual([tue.stds, tue.offer, tue.items], [[], ["8.13", "8.9"], ["Functions: Guided Notes", "Bellringer, 2 problems"]]);
assert.deepEqual(K.planned(week, { classes: { "8th": { day: [null, { stds: ["8.14"] }] } } }, "8th", "2026-12-08").stds, ["8.14"]);
assert.equal(K.planned(week, null, "8th", "2026-12-12").topic, ""); assert.equal(K.planned(week, null, "7th", "2026-12-07").topic, ""); assert.equal(K.planned(null).topic, "");
// a closed Live notes session becomes counts, with no names or answers
const count = (c) => { const r = Object.values(c.res); return { of: 4, in: r.length, ok: r.filter((x) => x.ok).length, no: r.filter((x) => x.ok === false).length }; };
const H = { at: new Date(2026, 11, 21, 9, 5).getTime(), per: "2nd", title: "Functions", players: { a: { nm: "Avery" } }, past: [{ n: 1, id: "8.13-03", q: "Is it (a function)?", t1: 5, res: { a: { y: "yes Avery", ok: true }, b: { y: "no", ok: false } } }, { n: 2, q: "Explore", ex: 1, res: { a: {} } }, { n: 3, q: "", wb: 1, res: {} }], ci: { n: 4, q: "Try again", again: 1, res: { b: { y: "x", ok: true } } } };
const L = K.liveEntry(H, count); assert.equal(L.day, "2026-12-21"); assert.equal(L.id, K.liveEntry(H, count).id, "closing twice saves one entry"); assert.equal(L.entry.std, "8.13"); assert.equal(L.entry.src, "app"); assert.deepEqual(L.entry.cks.map((x) => x.n), [1, 4]); assert.ok(!/Avery|"y"/.test(JSON.stringify(L)));
assert.deepEqual(K.liveLines(L.entry), ["1 check-in, and 1 second try for students who missed one.", "Is it [a function]?: 2 of 4 answered, 1 of 2 right, 50%.", "Second try, Try again: 1 of 4 answered, 1 of 1 right, 100%."]);
assert.equal(K.liveEntry({ at: 1, per: "2nd", past: [] }, count), null); assert.equal(K.entriesOf({ ev: { l: L.entry } }).length, 1);
console.log("evidence capture: ok");

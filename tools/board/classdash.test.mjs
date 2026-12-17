// The student dashboard rules on the Class Page (js/classDashCore.js, Dec 15). node tools/board/classdash.test.mjs
// Runs on the real Week 5 file. No browser, no network.
import assert from "node:assert/strict";
import * as K from "../../js/classDashCore.js";
import { hasFresh } from "../../js/fresh.js";
import WEEK5 from "../../data/week5.js";
let n = 0; const ok = (f) => { f(); n++; };
const wk = JSON.parse(JSON.stringify(WEEK5)), c8 = wk.classes["8th"];
c8.hw = { title: "Homework Packet", subtitle: "Due Thursday", days: [] }; c8.sd = c8.speedDating || null;

ok(() => { assert.equal(K.dayIso(wk, 0), wk.monday); assert.equal(K.dayWords("2026-12-14"), "Mon, Dec 14"); assert.equal(K.dayWords(""), ""); });
ok(() => { assert.equal(K.dayKind({ agendaLine: "Nine Weeks Exam" }), "Test"); assert.equal(K.dayKind({ agendaLine: "Quiz: Angles" }), "Quiz");
    assert.equal(K.dayKind({ agendaLine: "Speed Dating Activity" }), "Speed dating"); assert.equal(K.dayKind({ agendaLine: "Functions", notes: {} }), "Guided notes");
    assert.equal(K.dayKind({ agendaLine: "Reteach & Make-Up work" }), "Reteach"); });
ok(() => { assert.equal(K.hwDueDay(c8), 3); assert.equal(K.hwDueDay({ days: [{}, { agendaLine: "Review Game (Homework Packet due)" }] }), 1); assert.equal(K.hwDueDay({ days: [] }), -1); });
ok(() => {   // a day's papers: bellringer, notes, the packet on Monday and on its due day; never a key or quiz
    const mon = K.dayPapers(c8, 0).map((p) => p.kind);
    assert.ok(mon.includes("bell") && mon.includes("hw")); if (c8.days[0].notes) assert.ok(mon.includes("notes0"));
    assert.ok(K.dayPapers(c8, 3).some((p) => p.kind === "hw")); assert.ok(!K.dayPapers(c8, 2).some((p) => p.kind === "hw"));
    assert.deepEqual(K.dayPapers({ days: [{ agendaLine: "No School" }] }, 0), []);
    K.dayPapers(c8, 0).concat(K.dayPapers(c8, 4)).forEach((p) => assert.ok(/^(bell|notes[0-4]|sd|sg|hw)$/.test(p.kind), p.kind));
});
ok(() => {   // school days up to today, off days left out
    const w = { monday: "2026-11-23" }, cl = { days: [{ agendaLine: "A" }, { agendaLine: "B" }, { agendaLine: "No School" }, { agendaLine: "No school" }, { agendaLine: "No School" }] };
    assert.deepEqual(K.schoolDays(w, cl, "2026-11-24").map((x) => x.i), [0, 1]); assert.deepEqual(K.schoolDays(w, cl, "2026-11-23").map((x) => x.i), [0]);
});
ok(() => {   // the feed: a card per school day plus the packet; past / today / soon from the date
    const it = K.weekItems(wk, c8, "2026-11-18");
    assert.equal(it.filter((x) => x.i >= 0).length, K.schoolDays(wk, c8).length); assert.ok(it.some((x) => x.id === wk.id + ":hw"));
    const d = Object.fromEntries(it.filter((x) => x.i >= 0).map((x) => [x.i, x.when]));
    assert.equal(d[0], "past"); assert.equal(d[2], "today"); assert.equal(d[4], "soon");
    assert.ok(it.every((x, k) => !k || String(it[k - 1].iso) <= String(x.iso)), "in date order");
    assert.ok(it.every((x) => !x.papers.some((p) => p.kind === "hw") || x.kind === "Homework"), "the packet has one card");
});
ok(() => {   // open assignments: this class only, statuses, no code field
    const now = new Date(2026, 10, 18, 10).getTime(), H = 36e5;
    const a = K.asgItems([{ t: "A", ty: "Quiz", cls: "8th", due: now - H }, { t: "B", ty: "Test", cls: "8th", due: now + 3 * H }, { t: "C", cls: "8th", due: now + 50 * H }, { t: "D", cls: "7th", due: now }, { t: "E", cls: "8th", due: 0 }], "8th", now);
    assert.deepEqual(a.map((x) => x.title + ":" + x.when), ["A:past", "B:today", "C:soon", "E:soon"]);
    assert.equal(a[2].kind, "Assignment"); assert.ok(a.every((x) => x.asg && !("code" in x)));
});
ok(() => {   // filters
    const items = [{ id: "a", when: "past" }, { id: "b", when: "today" }, { id: "c", when: "soon" }];
    assert.deepEqual(K.filterItems(items, { a: 1 }, "done").map((x) => x.id), ["a"]);
    assert.deepEqual(K.filterItems(items, { a: 1 }, "todo").map((x) => x.id), ["b"]);
    assert.equal(K.filterItems(items, {}, "all").length, 3);
});
ok(() => {   // the note for the teacher: no student name, what was picked up and what is still needed
    const t = K.catchupNote("Mr. Steers", [{ words: "Monday, Dec 14", short: "Mon", papers: [{ title: "Bellringer sheet", got: true }, { title: "Guided notes", got: false }] }]);
    assert.match(t, /^Hi Mr\. Steers,/); assert.match(t, /I was absent on Monday, Dec 14\./); assert.match(t, /I picked up: Bellringer sheet\./); assert.match(t, /I still need: Guided notes\./); assert.match(t, /Thank you,$/);
    assert.match(K.catchupNote("", [{ words: "Mon", papers: [] }, { words: "Tue", papers: [] }]), /^Hi,\n\nI was absent on Mon and Tue\./);
});
ok(() => {   // practice: only the week's standards that have fresh numbers
    assert.deepEqual(K.practiceStds({ fam: { stds: [{ c: "8.16", i: "I can…" }, { c: "8.17" }, { c: "8.11", t: "x" }] } }, hasFresh).list.map((s) => s.c), ["8.16", "8.11"]);
    assert.deepEqual(K.practiceStds({}, hasFresh).list, []);
});
ok(() => {   // Dec 15: each day's picked standards go on the posted day (publish), codes only, older single std too
    const sc = { days: [{}, {}, {}, {}, { stds: ["old"] }] };
    K.dayStdsInto(sc, { day: [{ stds: ["8.13", "8.15"], std: "8.13", bell: [{ a: "secret" }] }, { std: "8.14" }, {}, null] });
    assert.deepEqual(sc.days.map((d) => d.stds || null), [["8.13", "8.15"], ["8.14"], null, null, null]);
    assert.ok(!JSON.stringify(sc).includes("secret"), "nothing but codes");
    assert.deepEqual(K.dayStdsInto({ days: [{}] }, undefined).days, [{}]);
});
ok(() => {   // practice for a day: that day's codes with fresh numbers, else the week's
    const cls = { fam: { stds: [{ c: "8.13", i: "I can tell a function" }, { c: "8.14", i: "I can evaluate" }, { c: "8.16", i: "I can model" }] },
        days: [{ stds: ["8.14"] }, { stds: ["8.17"] }, {}] };
    const has = (c) => c !== "8.17" && c !== "8.13";
    assert.deepEqual(K.practiceStds(cls, has, 0), { list: [{ c: "8.14", i: "I can evaluate" }], day: true });
    assert.deepEqual(K.practiceStds(cls, has, 1).list.map((s) => s.c), ["8.14", "8.16"]); assert.equal(K.practiceStds(cls, has, 1).day, false);
    assert.equal(K.practiceStds(cls, has, 2).day, false); assert.equal(K.practiceStds(cls, has, -1).list.length, 2);
});
console.log("classdash: " + n + " checks passed");

// Dec 9: corrections made with the test. Run: node tools/assign/fixahead.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";

const pool = [{ q: "2 + 2", a: "4" }, { q: "3 + 3", a: "6" }, { q: "5 + 5", a: "10" }];
const skills = [{ k: "a", name: "8.1 Add", std: "8.1", w: 10, pin: -1, pool }, { k: "b", name: "8.2 More", std: "8.2", w: 10, pin: -1, pool }];
const fix = { id: "f", type: "fix", title: "T corrections", periods: ["1st"], status: "open", skills, opts: Object.assign({}, C.DEFAULTS, C.FIX_NEW), fix: { who: { "1st|#0": { q: [1], i: [2], g: 0.5, of: 20 } }, test: "t", auto: 1 }, fixOf: "t", code: "222222" };

assert.ok(C.fixAhead(fix));
const pub = C.publicDoc(fix, { "1st": ["Ava R."] }, "u");
assert.deepEqual(pub.fix, { auto: 1, test: "t" }, "no one's missed list on the public doc");
pub.skills.forEach((sk) => { sk.pool.forEach((it) => assert.equal(it.a, undefined, "no key on the public doc")); assert.deepEqual(sk.gen, []); });

const mine = C.fixDoc(fix, fix.fix.who["1st|#0"]);
assert.deepEqual(mine.q, [1]); assert.deepEqual(mine.i, [2]); assert.equal(mine.g, 0.5);
assert.deepEqual(Object.keys(mine.sk), ["1"], "only the missed skill");
assert.equal(mine.sk[1].pool[2].a, "10", "the student's own doc has the key");
assert.deepEqual(C.fixDoc(fix, null).q, [], "nothing missed");

// Old corrections (made from the button) are unchanged: keyed, with the who list.
const old = Object.assign({}, fix, { fix: { who: fix.fix.who, test: "t" } });
assert.ok(!C.fixAhead(old));
const op = C.publicDoc(old, { "1st": ["Ava R."] }, "u");
assert.equal(op.skills[0].pool[0].a, "4"); assert.ok(op.fix.who["1st|#0"]);

// The test's public doc names the corrections code, and still has no key.
const test = { id: "t", type: "test", title: "T", periods: ["1st"], status: "open", skills, opts: Object.assign({}, C.DEFAULTS, C.TEST_NEW), fixCode: "222222", code: "111111" };
const tp = C.publicDoc(test, { "1st": ["Ava R."] }, "u");
assert.equal(tp.fx, "222222"); assert.equal(tp.skills[0].pool[0].a, undefined);
assert.equal(C.publicDoc(Object.assign({}, test, { fixCode: "" }), {}, "u").fx, "");
// Dec 10 (test audit, batch 1 #1): after a turn-in, later answers from any device don't count on a test.
{
    const names = { "1st": ["Ava R.", "Ben S."] }, T = 1_000_000;
    const ent = [
        { id: "dev1", data: { per: "1st", ni: 0, done: true, sub: T, at: T, ans: { a: { i: 0, y: "4", at: T - 60000 }, b: { i: 0, y: "6", at: T - 50000 } } } },
        // a second device after the turn-in: changes b and answers nothing new that counts
        { id: "dev2", data: { per: "1st", ni: 0, done: false, at: T + 90000, ans: { b: { i: 0, y: "7", at: T + 90000 } } } },
        // a dead device before the turn-in: its earlier answers still count
        { id: "dev0", data: { per: "1st", ni: 1, done: false, at: T - 99000, ans: { a: { i: 0, y: "4", at: T - 99000 } } } },
        { id: "dev3", data: { per: "1st", ni: 1, done: true, sub: T, at: T, ans: { b: { i: 0, y: "6", at: T } } } },
        // one second after Ava's turn-in, on another device: cut (no grace window)
        { id: "dev4", data: { per: "1st", ni: 0, done: false, at: T + 1000, ans: { a: { i: 0, y: "5", at: T + 1000 } } } },
        // paper results are never cut
        { id: "ext-1", data: { per: "1st", ni: 1, done: true, at: T + 500000, ans: { b: { i: 0, y: "6", at: T + 500000 } } } },
    ];
    const rows = C.joinEntries(ent, names, { test: true }), ava = rows.find((r) => r.ni === 0), ben = rows.find((r) => r.ni === 1);
    assert.equal(ava.ans.b.y, "6", "the turned-in answer stands"); assert.equal(ava.ans.a.y, "4"); assert.equal(ava.cutN, 2); assert.equal(ava.devices, 3);
    assert.equal(ben.ans.a.y, "4", "answers from a dead device before turn-in count"); assert.equal(ben.ans.b.y, "6", "an answer saved at the turn-in time counts");
    assert.equal(ben.cutN, 0, "ext rows are not cut");
    const plain = C.joinEntries(ent, names).find((r) => r.ni === 0);
    assert.equal(plain.ans.b.y, "7", "practice (not a test) keeps newest-wins"); assert.equal(plain.ans.a.y, "5"); assert.equal(plain.cutN, 0);
}
// Dec 10 (#2, #3): corrections open with the results; worked answers wait while the test's solutions are held.
{
    const now = 5_000_000, due = now + 3600000;
    const t = (shown, extra) => Object.assign({}, test, { opts: Object.assign({}, test.opts, { shown }) }, extra || {});
    assert.equal(C.fixReady(t("none"), { done: true }, now), false, "Results shown: none -> wait");
    assert.equal(C.fixReady(t("none", { rel: "score" }), { done: true }, now), true, "released by hand");
    assert.equal(C.fixReady(t("done"), { done: true }, now), true, "at completion");
    assert.equal(C.fixReady(t("done"), { done: false }, now), false, "not turned in");
    assert.equal(C.fixHold(t("done", { due }), now), due, "held until due");
    assert.equal(C.fixHold(t("done", { due: 0 }), now), 1, "no due: held until closed");
    assert.equal(C.fixHold(t("done", { due, status: "closed" }), now), 0, "closed: not held");
    assert.equal(C.fixHold(t("done", { due: now - 1 }), now), 0, "past due: not held");
    assert.equal(C.fixHold(t("none", { due }), now), 0);
    assert.equal(C.fixHeld({ h: due }, now), true); assert.equal(C.fixHeld({ h: due }, due + 1), false, "the hold ends on its own at the due time");
    assert.equal(C.fixHeld({ h: 1 }, now), true); assert.equal(C.fixHeld({}, now), false); assert.equal(C.fixHeld(null, now), false);
    assert.equal(C.fixDoc(fix, fix.fix.who["1st|#0"], now, due).h, due);
    assert.equal(C.fixDoc(fix, fix.fix.who["1st|#0"], now).h, undefined, "no hold field when not held");
}
// Dec 10 (test audit batch 2): hand-set scores reach corrections (#4); late points aren't won back (#8); rounding (#13).
{
    const row = (parts, extra) => Object.assign({ key: "1st|#0", per: "1st", ni: 0, nm: "Ava R.", done: true, ans: { 0: { i: 0, y: "x" }, 1: { i: 1, y: "x" } }, of: 20,
        grade: parts.reduce((s, x) => s + x.pts, 0) / 20, parts }, extra || {});
    const P = (ok, pts, ov) => ({ ok, pts, w: 10, ov: !!ov, y: "x", i: 0 });
    // full credit by hand on a wrong answer: nothing to correct
    assert.equal(C.missedByStudent(test, [row([P(true, 10), P(false, 10, true)])])["1st|#0"], undefined);
    // a right answer marked down by hand: it can be corrected
    assert.deepEqual(C.missedByStudent(test, [row([P(true, 0, true), P(true, 10)])])["1st|#0"].q, [0]);
    // right but late (half credit): not missed; the wrong one is, and only its 10 lost points count
    const late = C.missedByStudent(test, [row([P(true, 5), P(false, 0)])])["1st|#0"];
    assert.deepEqual(late.q, [1]); assert.deepEqual(late.l, [10]); assert.equal(late.g, 0.25);
    assert.equal(C.winBack(late, [{ grade: 1 }], 0.5), 0.5, "50%, not 62.5% (late points aren't won back)");
    assert.equal(C.newTestGrade(0.25, 1, 0.5), 0.625, "the old formula, for comparison");
    // with no lateness and no hand scores, winBack is exactly spec 1.6
    const plain = { g: 0.5, of: 20, l: [10] };
    [0, 0.25, 0.5, 1].forEach((fg) => assert.equal(C.winBack(plain, [{ grade: fg }], 0.5), C.newTestGrade(0.5, fg, 0.5)));
    // corrections made before Dec 10 (no l) keep the old formula
    const fx = Object.assign({}, fix, { opts: Object.assign({}, fix.opts, { back: 0.5 }) });
    assert.equal(C.fixScore(fx, { q: [1], i: [2], g: 0.5, of: 20 }, [], () => false).after, 0.5);
    // liveWho: refresh students already on button-made corrections; add nobody
    const oldWho = { "1st|#0": { q: [0, 1], i: [3, 4], g: 0.0, of: 20 }, "1st|#1": { q: [1], i: [2], g: 0.5, of: 20 } };
    const cur = { "1st|#0": { q: [1], i: [4], g: 0.5, of: 20, l: [10] }, "1st|#2": { q: [0], i: [1], g: 0.5, of: 20, l: [10] } };
    const lw = C.liveWho(oldWho, cur, [{ key: "1st|#0", grade: 0.5, of: 20 }, { key: "1st|#1", grade: 1, of: 20 }, { key: "1st|#2", grade: 0.5, of: 20 }]);
    assert.deepEqual(lw["1st|#0"], cur["1st|#0"]); assert.deepEqual(lw["1st|#1"], { q: [], i: [], g: 1, of: 20, l: [] }); assert.equal(lw["1st|#2"], undefined);
    // Dec 10 audit: a makeup student who has turned it in is added; one still taking it is not
    const lw2 = C.liveWho(oldWho, cur, [{ key: "1st|#0", grade: 0.5, of: 20 }, { key: "1st|#1", grade: 1, of: 20 }, { key: "1st|#2", grade: 0.5, of: 20, done: true }]);
    assert.deepEqual(lw2["1st|#2"], cur["1st|#2"]); assert.deepEqual(lw2["1st|#0"], cur["1st|#0"]);
    // #13: 57.5% shows 58%
    assert.equal(C.pct(0.575), "58%"); assert.equal(C.pct(0.285), "29%"); assert.equal(C.pct(0.5749), "57%"); assert.equal(C.pct(2 / 3), "67%");
}
// Dec 10 (test audit #8): late credit uses the server's time on an answer, not the Chromebook's clock
{
    const due = Date.UTC(2026, 11, 10, 15), def = { due, late: [{ at: due + 864e5, pct: 50 }] }, credit = C.creditOf(def);
    const backdated = { i: 0, y: "4", at: due - 864e5, st: { seconds: Math.floor((due + 3600e3) / 1000), nanoseconds: 0 } };
    assert.equal(C.ansTime(backdated), due + 3600e3, "server time wins");
    assert.equal(credit(C.ansTime(backdated)), 0.5, "saved an hour after the due time: late credit, whatever the clock said");
    assert.equal(C.ansTime({ at: 123 }), 123, "older answers keep the device time");
    assert.equal(C.ansTime({ at: 5, st: { toMillis: () => 99 } }), 99, "a Firestore Timestamp");
    assert.equal(C.ansTime(null), 0);
    const sk = [{ k: "a", w: 10, pin: -1, pool: [{ q: "2 + 2", a: "4" }] }];
    const sc = C.testScore(sk, { 0: backdated }, () => true, credit, null);
    assert.equal(sc.points, 5, "the test score uses it");
}
console.log("fix ahead ok");

// Dec 10 (#15): "What went wrong?" and the test answer on the student's own doc only
{
    const who = { "1st|#0": { q: [1], i: [2], g: 0.5, of: 20, l: [10], n: [2], y: ["-7"] } };
    const own = C.fixDoc(fix, who["1st|#0"]);
    assert.deepEqual(own.y, ["-7"], "the student's own corrections doc has their test answer");
    const btnFix = Object.assign({}, fix, { fix: { who, test: "t" } });
    const pubB = C.publicDoc(Object.assign({}, btnFix, { fix: { who } }), { "1st": ["Ava R."] }, "u");
    assert.equal(C.fixAhead(Object.assign({}, btnFix, { fix: { who } })), false);
    assert.equal(pubB.fix.who["1st|#0"].y, undefined, "no test answers on the public doc"); assert.deepEqual(pubB.fix.who["1st|#0"].q, [1]);
    assert.ok(who["1st|#0"].y, "publicDoc doesn't change the teacher's own copy");
    assert.equal(C.whyOk("sign", "check every sign twice"), true);
    assert.equal(C.whyOk("sign", "check signs"), false, "4 words");
    assert.equal(C.whyOk("sign", "1 2 3 4"), false, "words need letters");
    assert.equal(C.whyOk("nope", "check every sign twice"), false);
    assert.equal(C.whyOf({ w1: { c: "op", t: "x" } }, 1).c, "op");
    assert.equal(C.whyOf({ w1: { c: "zz", t: "x" } }, 1), null);
    assert.equal(C.whyOf({ w1: "junk" }, 1), null);
    const t = C.whyTally([{ nm: "Ava R.", ans: { w1: { c: "sign", t: "a b c d" } } }, { nm: "Ben S.", ans: { w1: { c: "sign", t: "e f g h" }, w0: { c: "read", t: "i j k l" } } }, { nm: "Cal T.", ans: {} }], 2);
    assert.deepEqual(t.map((q) => [q.k, q.n]), [[0, { read: 1 }], [1, { sign: 2 }]]);
    assert.equal(t[1].said.length, 2);
}
// missedByStudent carries the test answers (clipped), blank as ""
{
    const def = { code: "333333", type: "test", skills: [{ w: 10 }, { w: 10 }], opts: {} };
    const rows = [{ key: "1st|#0", per: "1st", ni: 0, done: true, ans: { 1: { y: "x".repeat(80) } }, grade: 0, of: 20, parts: [{ ok: false, w: 10, pts: 0 }, { ok: false, w: 10, pts: 0, y: "x" }] }];
    const m = C.missedByStudent(def, rows);
    assert.deepEqual(m["1st|#0"].y.map((v) => v.length), [0, 60]);
}
console.log("why ok");

// Dec 10 (#10): scores leave the public doc; each student's own doc carries theirs
{
    const who = { "1st|#0": { q: [1], i: [2], g: 0.5, of: 20, l: [10], n: [2], y: ["-7"] }, "1st|#1": { q: [], i: [], g: 1, of: 20, l: [] } };
    const btn = Object.assign({}, fix, { fix: { who, test: "t" } });
    assert.equal(C.usesPriv(btn), true); assert.equal(C.usesPriv(fix), false, "corrections made with the test use fixDoc");
    assert.equal(C.usesPriv({ type: "test" }), false);
    const pub = C.publicDoc(btn, { "1st": ["Ava R.", "Ben S."] }, "u");
    assert.deepEqual(pub.fix.who["1st|#0"], { q: [1], i: [2], n: [2] }, "only what a student needs to start");
    assert.deepEqual(pub.fix.who["1st|#1"], { q: [], i: [] }, "nothing to correct: still no grade");
    assert.ok(!/"(g|of|l|y)":/.test(JSON.stringify(pub.fix)), "no grade, points or answers in the public who list");
    assert.deepEqual(C.privDoc(btn, "1st|#0"), { g: 0.5, of: 20, l: [10], q: [1], i: [2], n: [2] }, "Dec 10 audit: l too, so the student sees the teacher's number; audit #4: and their list");
    assert.deepEqual(C.privDoc(btn, "1st|#9"), { g: null, of: null, l: null, q: [], i: [], n: [] }, "not on the list");
    assert.ok(!/"y":/.test(JSON.stringify(C.privDoc(btn, "1st|#0"))), "no test answers in the student's own doc either");
    // paper corrections: the teacher's fix of a student's numbers
    const paper = { type: "fix", code: "444444", title: "P", status: "open", periods: ["1st"], skills, opts: Object.assign({}, C.DEFAULTS), fix: { who: {} },
        paper: { qs: [{ pts: 10, std: "8.1" }, { pts: 10, std: "8.2" }], le: "lost" }, pov: { "1st|#0": { t: 12, q: [8, 0] } } };
    assert.equal(C.usesPriv(paper), true);
    const pp = C.publicDoc(paper, { "1st": ["Ava R."] }, "u");
    assert.deepEqual(pp.paper.pov, {}, "no teacher fixes on the public doc");
    assert.deepEqual(C.privDoc(paper, "1st|#0"), { pov: { t: 12, q: [8, 0] } });
    assert.deepEqual(C.privDoc(paper, "1st|#1"), { pov: null });
    // the student's page puts their own fix back in: same result as the teacher's copy
    const fromOwn = C.paperEntry(Object.assign({}, pp, { pov: { "1st|#0": C.privDoc(paper, "1st|#0").pov } }), { key: "1st|#0", ans: {} });
    assert.deepEqual(fromOwn, C.paperEntry(paper, { key: "1st|#0", ans: {} }));
    assert.equal(fromOwn.by, "teacher");
    assert.equal(C.paperEntry(pp, { key: "1st|#0", ans: { t: { y: "15" }, q0: { y: "5" }, q1: { y: "0" } } }).by, "student", "without their own doc: their typed numbers");
}
console.log("priv ok");

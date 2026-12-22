// Dec 17: test corrections made by the hub server (functions-hub/fixAhead.js, op "fix").
// Checks that what the server writes is exactly what the teacher's Assignments page makes for the same students
// (handOut and autoRelease in js/assignPage.js, done here with the same js/assignCore.js steps), that it writes nothing
// before a result is released, never changes a document the page already wrote, and gives each name only its own.
// Made-up students. Run: node tools/hub/fix-server.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";
import * as E from "../../js/extTest.js";
import { makeHub } from "../../functions-hub/hub.js";
import { namesFrom } from "../../functions-hub/fixAhead.js";
import { fakeStore } from "./fixture.mjs";
import * as K from "../../functions-hub/core.js";
import * as H from "../../js/hubWords.js";

let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };
const UID = "teacherUid123456", T0 = Date.UTC(2026, 11, 17, 15, 0, 0);
const TCODE = "649491", FCODE = "108599", PER = "5th";
const NAMES = { [PER]: ["Ava R.", "Ben S.", "Cal T.", "Dot W."] };
const pool = (a, b, c) => [{ q: a[0], a: a[1], ch: [a[1], "9", "10", "11"] }, { q: b[0], a: b[1] }, { q: c[0], a: c[1] }];
const skills = [
    { k: "s0", name: "7.4 Add integers", std: "7.4", w: 10, pin: 0, pool: pool(["−5 + 3", "−2"], ["4 + (−9)", "−5"], ["−8 + 2", "−6"]) },
    { k: "s1", name: "7.4 Subtract integers", std: "7.4", w: 10, pin: 0, pool: pool(["−5 − 3", "−8"], ["4 − (−9)", "13"], ["−8 − 2", "−10"]) },
    { k: "s2", name: "7.5 Multiply", std: "7.5", w: 10, pin: 0, pool: pool(["−4 × 3", "−12"], ["−6 × (−2)", "12"], ["7 × (−3)", "−21"]) },
];

function world(o = {}) {
    const t = T0, due = o.due != null ? o.due : t + 864e5;
    const test = { id: "tst", code: TCODE, title: "Integers test", type: "test", cls: "7th", periods: [PER], status: o.testStatus || "open", due, skills,
        opts: Object.assign({}, C.DEFAULTS, C.TEST_NEW, { shuffle: false }, o.opts || {}), fixId: "fx", fixCode: FCODE, ...(o.rel ? { rel: o.rel } : {}), ...(o.grp ? { grp: o.grp } : {}) };
    const fix = { id: "fx", code: FCODE, title: "Integers test corrections", type: "fix", cls: "7th", periods: [PER], status: o.fixStatus || "open", skills: JSON.parse(JSON.stringify(skills)),
        opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW), due: 0, fix: { who: {}, test: "tst", auto: 1, rk: 1 }, fixOf: "tst" };
    const names = o.names || NAMES;
    const ans = (ys) => Object.fromEntries(ys.map((y, k) => [k, { i: 0, y, at: t - 6e5 + k }]).filter(([, a]) => a.y != null));
    const docs = {
        ["teacher/" + UID + "/asg/index"]: { list: [{ id: "tst", code: TCODE, type: "test", status: test.status, periods: [PER] }, { id: "fx", code: FCODE, type: "fix", status: fix.status, periods: [PER] }, { id: "pr", code: "777777", type: "practice", status: "open", periods: [PER] }] },
        ["teacher/" + UID + "/asg/a_tst"]: test, ["teacher/" + UID + "/asg/a_fx"]: fix,
        ["asg/" + TCODE]: C.publicDoc(test, names, UID), ["asg/" + FCODE]: C.publicDoc(fix, names, UID),
        ["asg/777777"]: { owner: UID, kind: "asg", type: "practice", status: "open", names },
        // Ava: question 1 wrong, 2 right, 3 wrong, turned in on Chromebook avaCB1
        ["asg/" + TCODE + "/p/avaCB1xxxxxx"]: { per: PER, ni: 0, nm: "Ava R.", lg: [], ans: ans(["9", "−8", "12"]), done: true, sub: t - 5e5, at: t - 5e5 },
        // Ben: answered, never turned in
        ["asg/" + TCODE + "/p/benCB1xxxxxx"]: { per: PER, ni: 1, nm: "Ben S.", lg: [], ans: ans(["−2", "−8", "−12"]), done: false, at: t - 5e5 },
        // Cal: every answer right, turned in
        ["asg/" + TCODE + "/p/calCB1xxxxxx"]: { per: PER, ni: 2, nm: "Cal T.", lg: [], ans: ans(["−2", "−8", "−12"]), done: true, sub: t - 4e5, at: t - 4e5 },
        // Zed: typed his name (not on the list), one wrong, turned in
        ["asg/" + TCODE + "/p/zedCB1xxxxxx"]: { per: PER, ni: -1, nm: "Zed", lg: [], ans: ans(["−2", "5", "−12"]), done: true, sub: t - 3e5, at: t - 3e5 },
    };
    Object.assign(docs, o.extra || {});
    const store = fakeStore(docs);
    const hub = makeHub(store, { now: () => t, approved: async () => false, scoring: async () => ({ C, E }) });
    const ask = (uid, code) => hub({ op: "fix", code }, { uid, token: { firebase: { sign_in_provider: "anonymous" } } });
    return { store, ask, test, fix, names, t };
}
const get = (w, p) => w.store.docs.get(p) || null;
/** What the teacher's page makes for one student (scored → missedByStudent → fixDoc; autoRelease → resultDoc). */
function pageWould(w, key) {
    const entries = [...w.store.docs.entries()].filter(([p]) => p.startsWith("asg/" + TCODE + "/p/")).map(([p, data]) => ({ id: p.split("/").pop(), data }));
    const rows = C.scoreRows(w.test, C.joinEntries(C.renumber(entries, w.names), w.names, { test: true }));
    const r = rows.find((x) => x.key === key), who = C.missedByStudent(w.test, rows.filter((x) => C.finished(w.test, x, w.t)));
    return { fix: C.fixDoc(Object.assign({}, w.fix, { skills: w.test.skills }), who[key] || null, w.t, C.fixHold(w.test, w.t)), res: C.resultDoc(w.test, r, null, w.t), row: r };
}
const fixR = (id) => "asg/" + FCODE + "/r/" + id, testR = (id) => "asg/" + TCODE + "/r/" + id, kOf = (ni) => "asg/" + FCODE + "/k/" + PER + "|" + ni;

// 1. Ava asks from the Chromebook she turned it in on: her corrections, her k copy and her result, as the page makes them
{
    const w = world(), out = await w.ask("avaCB1xxxxxx", TCODE), want = pageWould(w, PER + "|#0");
    assert.equal(out.st, "ok"); assert.equal(out.fx, FCODE); assert.equal(out.n, 2); assert.equal(out.made, 3);
    assert.deepEqual(want.fix.q, [0, 2], "questions 1 and 3 missed");
    assert.deepEqual(get(w, fixR("avaCB1xxxxxx")), JSON.parse(JSON.stringify(want.fix)));
    assert.deepEqual(get(w, kOf(0)), JSON.parse(JSON.stringify(want.fix)));
    assert.deepEqual(get(w, testR("avaCB1xxxxxx")), JSON.parse(JSON.stringify(want.res)));
    assert.equal(get(w, fixR("avaCB1xxxxxx")).h, w.test.due, "solutions held until the due time, as the page holds them");
    assert.equal(get(w, fixR("avaCB1xxxxxx")).sk[0].pool[0].a, "−2", "her own doc has the key for her missed questions");
    assert.equal(get(w, fixR("avaCB1xxxxxx")).sk[1], undefined, "and nothing for the question she got right");
    assert.equal(get(w, kOf(1)), null, "nothing for anyone else");
    ok("turned in, asked from the same Chromebook: corrections, k copy and result exactly as the teacher's page makes them");
    // asking again writes nothing new
    const again = await w.ask("avaCB1xxxxxx", TCODE); assert.equal(again.st, "ok"); assert.equal(again.made, 0);
    ok("asking again writes nothing");
}
// 2. Ava on a second Chromebook picks her name on the test (a fresh entry): she is told she turned it in, and that
//    Chromebook gets her corrections and her result too
{
    const w = world({ extra: { ["asg/" + TCODE + "/p/avaCB2xxxxxx"]: { per: PER, ni: 0, nm: "Ava R.", lg: [], ans: {}, done: false, at: T0 } } });
    const out = await w.ask("avaCB2xxxxxx", TCODE), want = pageWould(w, PER + "|#0");
    assert.equal(out.st, "ok"); assert.equal(out.done, 1); assert.equal(out.n, 2);
    for (const id of ["avaCB1xxxxxx", "avaCB2xxxxxx"]) { assert.deepEqual(get(w, fixR(id)), JSON.parse(JSON.stringify(want.fix))); assert.deepEqual(get(w, testR(id)), JSON.parse(JSON.stringify(want.res))); }
    ok("a second Chromebook that picked her name on the test: she turned it in, and both Chromebooks get her corrections and result");
}
// 3. Ava on a third Chromebook opens the corrections code: that Chromebook gets her corrections (not a test result)
{
    const w = world({ extra: { ["asg/" + FCODE + "/p/avaCB3xxxxxx"]: { per: PER, ni: 0, nm: "Ava R.", lg: [], ans: {}, done: false, at: T0 } } });
    const out = await w.ask("avaCB3xxxxxx", FCODE), want = pageWould(w, PER + "|#0");
    assert.equal(out.st, "ok"); assert.equal(out.n, 2);
    assert.deepEqual(get(w, fixR("avaCB3xxxxxx")), JSON.parse(JSON.stringify(want.fix)));
    assert.deepEqual(get(w, fixR("avaCB1xxxxxx")), JSON.parse(JSON.stringify(want.fix)), "her test Chromebook too, as the page's onFix");
    assert.equal(get(w, testR("avaCB3xxxxxx")), null, "no test result on a Chromebook she never had the test on (the page doesn't send one either)");
    ok("corrections code on another Chromebook: that Chromebook gets her corrections");
}
// 4. Ben never turned it in: nothing
{
    const w = world(), before = w.store.docs.size, out = await w.ask("benCB1xxxxxx", TCODE);
    assert.equal(out.st, "notdone"); assert.equal(out.fx, FCODE); assert.equal(w.store.docs.size, before);
    const w2 = world({ extra: { ["asg/" + FCODE + "/p/benCB2xxxxxx"]: { per: PER, ni: 1, nm: "Ben S.", lg: [], ans: {}, done: false, at: T0 } } });
    assert.equal((await w2.ask("benCB2xxxxxx", FCODE)).st, "notdone");
    ok("not turned in yet: nothing written (test code or corrections code)");
}
// 5. Cal got everything right: "nothing to correct", the same empty corrections the page sends
{
    const w = world(), out = await w.ask("calCB1xxxxxx", TCODE), want = pageWould(w, PER + "|#2");
    assert.equal(out.st, "ok"); assert.equal(out.n, 0);
    assert.deepEqual(get(w, fixR("calCB1xxxxxx")), JSON.parse(JSON.stringify(want.fix))); assert.deepEqual(want.fix.q, []);
    ok("all right: the page's empty corrections (nothing to fix) and his result");
}
// 6. Zed typed his name: his Chromebooks get his corrections; no k copy (it is by roster number)
{
    const w = world(), out = await w.ask("zedCB1xxxxxx", TCODE), want = pageWould(w, PER + "|zed");
    assert.equal(out.st, "ok"); assert.equal(out.n, 1);
    assert.deepEqual(get(w, fixR("zedCB1xxxxxx")), JSON.parse(JSON.stringify(want.fix)));
    assert.ok(![...w.store.docs.keys()].some((p) => p.startsWith("asg/" + FCODE + "/k/")), "no k copy for a typed name");
    ok("a typed name: corrections on his Chromebook, no k copy");
}
// 7. Results not shared yet (Results shown: Not for now): wait, nothing written; after Release scores: made, held
{
    const w = world({ opts: { shown: "none" } }), before = w.store.docs.size, out = await w.ask("avaCB1xxxxxx", TCODE);
    assert.deepEqual(out, { st: "wait", fx: FCODE, done: 1 }); assert.equal(w.store.docs.size, before);
    const w2 = world({ opts: { shown: "none" }, rel: "score" }), out2 = await w2.ask("avaCB1xxxxxx", TCODE);
    assert.equal(out2.st, "ok");
    const res = get(w2, testR("avaCB1xxxxxx")), fx = get(w2, fixR("avaCB1xxxxxx"));
    assert.equal(res.q, undefined, "Release scores: the score only, no questions or answers");
    assert.equal(fx.h, 1, "and the corrections hold their worked answers, as the page does");
    assert.deepEqual(res, JSON.parse(JSON.stringify(C.resultDoc(w2.test, pageWould(w2, PER + "|#0").row, "score", w2.t))));
    ok("results not shared: nothing; Release scores: corrections (answers held) and the score only");
}
// 8. Results shown after the due date, not due yet: wait; once due: made
{
    const w = world({ opts: { shown: "due" } }); assert.equal((await w.ask("avaCB1xxxxxx", TCODE)).st, "wait");
    const w2 = world({ opts: { shown: "due" }, due: T0 - 1000 }); assert.equal((await w2.ask("avaCB1xxxxxx", TCODE)).st, "ok");
    ok("results after the due date: wait before it, made after it");
}
// 9. The teacher's page already wrote her k copy: the server never changes it
{
    const mark = { q: [0], i: [0], g: 0.33, of: 30, sk: {}, at: 1, mark: "from the page" };
    const w = world({ extra: { [kOf(0)]: mark } }); await w.ask("avaCB1xxxxxx", TCODE);
    assert.deepEqual(get(w, kOf(0)), mark); assert.ok(get(w, fixR("avaCB1xxxxxx")), "the missing ones are still made");
    ok("a document the page already wrote is left as it is");
}
// 10. Corrections closed: nothing. The test closed (its name list hidden): the corrections' list is used
{
    const w = world({ fixStatus: "closed" }), before = w.store.docs.size;
    assert.deepEqual(await w.ask("avaCB1xxxxxx", TCODE), { st: "closed", fx: FCODE }); assert.equal(w.store.docs.size, before);
    const w2 = world({ testStatus: "closed" });
    assert.deepEqual(w2.store.docs.get("asg/" + TCODE).names, { [PER]: [] }, "a closed test's public doc has no names");
    const out = await w2.ask("avaCB1xxxxxx", TCODE), want = pageWould(w2, PER + "|#0");
    assert.equal(out.st, "ok"); assert.deepEqual(get(w2, kOf(0)), JSON.parse(JSON.stringify(want.fix)));
    ok("corrections closed: nothing; test closed: still made, from the corrections' name list");
}
// 11. A group test that is closed: only the teacher's page knows its list
{
    const w = world({ testStatus: "closed", grp: { band: "x", who: {} } }), before = w.store.docs.size;
    assert.deepEqual(await w.ask("avaCB1xxxxxx", TCODE), { st: "page", fx: FCODE }); assert.equal(w.store.docs.size, before);
    assert.equal(namesFrom(PER, { names: { [PER]: [] } }, { names: NAMES }, { grp: {} }), null);
    assert.deepEqual(namesFrom(PER, { names: { [PER]: [] } }, { names: NAMES }, {}), { [PER]: NAMES[PER] });
    ok("a closed group test: left to the teacher's page");
}
// 12. A name came off the roster above Ava: her entry moves to her new spot, as the page's renumber moves it
{
    const shifted = { [PER]: ["Ben S.", "Ava R.", "Cal T.", "Dot W."] };
    const w = world({ names: shifted }), out = await w.ask("avaCB1xxxxxx", TCODE), want = pageWould(w, PER + "|#1");
    assert.equal(out.st, "ok"); assert.deepEqual(get(w, kOf(1)), JSON.parse(JSON.stringify(want.fix))); assert.equal(get(w, kOf(0)), null);
    ok("roster changed: her k copy goes to the spot her name has now, as the page does");
}
// 13. No name picked here, wrong codes, no sign-in
{
    const w = world();
    assert.deepEqual(await w.ask("strangerCB1xx", TCODE), { st: "noname" });
    assert.deepEqual(await w.ask("avaCB1xxxxxx", "777777"), { st: "nocode" }, "a practice");
    assert.deepEqual(await w.ask("avaCB1xxxxxx", "999999"), { st: "nocode" }, "no such code");
    assert.deepEqual(await w.ask("avaCB1xxxxxx", "12"), { st: "nocode" });
    await assert.rejects(() => makeHub(w.store, { scoring: async () => ({ C, E }) })({ op: "fix", code: TCODE }, null), (e) => e.code === "unauthenticated");
    ok("no name picked: noname; a practice or unknown code: nocode; no sign-in: refused");
}
// 14. Reads stay small
{
    const w = world(); w.store.reads.n = 0; await w.ask("avaCB1xxxxxx", TCODE);
    assert.ok(w.store.reads.n <= 20, "reads " + w.store.reads.n); console.log("   reads for one ask with 4 students: " + w.store.reads.n);
    ok("one ask reads about 20 documents for a period of 4 (grows by one per Chromebook in the period)");
}
// 15. The hub: a turned-in test with corrections says Start corrections and opens them (not at 100%)
{
    const w = world(), pub = w.store.docs.get("asg/" + TCODE), m = { code: TCODE, type: "test", title: "Integers test" };
    const done = { id: "avaCB1xxxxxx", data: { done: true, sub: T0, ans: {} } };
    const it = K.itemFor(m, pub, done, { pts: 10, of: 30, at: T0 });
    assert.equal(it.fx, FCODE); assert.equal(it.st, "done");
    const s = H.statusWords(it); assert.equal(s.btn, "Start corrections"); assert.equal(s.text, "Score 33%"); assert.equal(s.fix, 1);
    assert.equal(H.statusWords(K.itemFor(m, pub, done, null)).btn, "Start corrections", "results not shared yet: still opens the corrections (they say so)");
    assert.equal(H.statusWords(K.itemFor(m, pub, done, { pts: 30, of: 30 })).btn, "See results", "100%: nothing to correct");
    assert.equal(K.itemFor(m, pub, { id: "x", data: { done: false, ans: { 0: { y: "1" } } } }, null).fx, undefined, "not turned in: the test itself");
    assert.equal(K.itemFor(m, Object.assign({}, pub, { fx: "" }), done, null).fx, undefined, "no corrections made with the test");
    assert.equal(H.needsBoardCode(it), false, "no board code to open the corrections");
    ok("hub card: a turned-in test with corrections opens them with one tap (Start corrections), not at 100%");
}
// 16. Dec 22 (op "twork"): her own test work on her corrections, from any Chromebook, only her missed questions
{
    const S = (tag) => ({ o: ["s0.0.5.0.1,1;9,9", tag], at: T0 - 5e5, cut: false });
    const work = { ["asg/" + TCODE + "/w/avaCB1xxxxxx"]: { per: PER, ni: 0, w: { "0_0": S("ava q1"), "1_0": S("ava q2"), "2_0": S("ava q3") } },
        ["asg/" + TCODE + "/w/benCB1xxxxxx"]: { per: PER, ni: 1, w: { "0_0": S("ben q1") } },
        ["asg/" + FCODE + "/p/avaCB2yyyyyy"]: { per: PER, ni: 0, nm: "Ava R.", lg: [], ans: {} }, ["asg/" + FCODE + "/p/benCB2yyyyyy"]: { per: PER, ni: 1, nm: "Ben S.", lg: [], ans: {} } };
    const w = world({ extra: work }), auth = (uid) => ({ uid, token: { firebase: { sign_in_provider: "anonymous" } } });
    const hub = makeHub(w.store, { now: () => T0, approved: async () => false, scoring: async () => ({ C, E }) }), tw = (uid, code) => hub({ op: "twork", code }, auth(uid));
    assert.deepEqual(await tw("avaCB2yyyyyy", FCODE), { st: "wait" }, "nothing before her corrections are hers to see");
    await w.ask("avaCB2yyyyyy", FCODE);
    const size = w.store.docs.size, snap = JSON.stringify([...w.store.docs]), out = await tw("avaCB2yyyyyy", FCODE);
    assert.equal(out.st, "ok"); assert.deepEqual(Object.keys(out.w).sort(), ["0_0", "2_0"], "questions 1 and 3, not the one she got right");
    assert.deepEqual(out.w["0_0"], { o: ["s0.0.5.0.1,1;9,9", "ava q1"] }, "her own work, and nothing else on it");
    assert.equal(w.store.docs.size, size); assert.equal(JSON.stringify([...w.store.docs]), snap, "nothing written");
    ok("test work: another Chromebook gets her own pad work for the questions she missed, and nothing is written");
    // Ben never turned his in: no corrections, so no work for whoever picks his name
    assert.deepEqual(await tw("benCB2yyyyyy", FCODE), { st: "wait" });
    assert.deepEqual(await tw("strangerCB1xx", FCODE), { st: "noname" });
    assert.deepEqual(await tw("avaCB1xxxxxx", TCODE), { st: "nocode" }, "a test code");
    assert.deepEqual(await tw("avaCB1xxxxxx", "777777"), { st: "nocode" });
    await assert.rejects(() => hub({ op: "twork", code: FCODE }, null), (e) => e.code === "unauthenticated");
    ok("test work: not turned in, no name, a test code or no sign-in get nothing");
    // two Chromebooks on the test: the newest work of each question
    w.store.docs.set("asg/" + TCODE + "/p/avaCB3zzzzzz", { per: PER, ni: 0, nm: "Ava R.", lg: [], ans: {} });
    w.store.docs.set("asg/" + TCODE + "/w/avaCB3zzzzzz", { per: PER, ni: 0, w: { "2_0": Object.assign(S("ava q3 newer"), { at: T0 - 4e5 }) } });
    const o2 = await tw("avaCB2yyyyyy", FCODE); assert.equal(o2.w["2_0"].o[1], "ava q3 newer"); assert.equal(o2.w["0_0"].o[1], "ava q1");
    ok("test work: from both of her Chromebooks, the newest of each question");
}
// 17. Dec 22: Show work off for one question (nk) reaches the student's page and her corrections
{
    const d = { code: TCODE, type: "test", opts: { work: true }, skills: [skills[0], Object.assign({}, skills[1], { nk: 1 })] }, pub = C.publicDoc(d, NAMES, UID);
    assert.equal(C.needsWork(pub, pub.skills[0]), true); assert.equal(C.needsWork(pub, pub.skills[1]), false); assert.equal(pub.skills[0].nk, undefined);
    assert.equal(C.needsWork({ opts: { work: false } }, pub.skills[0]), false);
    assert.equal(C.fixDoc(d, { q: [1], i: [0], g: 0.5, of: 2 }, T0).sk[1].nk, 1);
    ok("show work can be off for one question, on the test and on her corrections");
}
console.log("1.." + n);

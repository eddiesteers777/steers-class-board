// Dec 17 (Eddie: "there are times when kids finish the corrections or maybe other assignments and it shows up in to do
// rather than done"): the hub's To do / Done for test corrections and for practice done on more than one Chromebook.
// The real server code (functions-hub/hub.js, workDone.js) with a pretend database and the teacher page's scoring code.
// node tools/hub/work-done.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";
import * as E from "../../js/extTest.js";
import * as K from "../../functions-hub/core.js";
import * as W from "../../functions-hub/workDone.js";
import * as H from "../../js/hubWords.js";
import { makeHub } from "../../functions-hub/hub.js";
import { fakeStore } from "./fixture.mjs";

let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };
const UID = "teacherUid123456", T0 = Date.UTC(2026, 11, 17, 15, 0, 0), PER = "5th";
const TCODE = "649491", FCODE = "108599", PCODE = "271828", PFIX = "314159";
const ROSTER = ["Ava Robinson", "Ben Smith", "Cal Taylor", "Dot West"], NAMES = { [PER]: ["Ava R.", "Ben S.", "Cal T.", "Dot W."] };
const pool = (a, b, c) => [{ q: a[0], a: a[1], ch: [a[1], "9", "10", "11"] }, { q: b[0], a: b[1] }, { q: c[0], a: c[1] }];
const skills = [
    { k: "s0", name: "7.4 Add integers", std: "7.4", w: 10, pin: 0, pool: pool(["−5 + 3", "−2"], ["4 + (−9)", "−5"], ["−8 + 2", "−6"]) },
    { k: "s1", name: "7.4 Subtract integers", std: "7.4", w: 10, pin: 0, pool: pool(["−5 − 3", "−8"], ["4 − (−9)", "13"], ["−8 − 2", "−10"]) },
    { k: "s2", name: "7.5 Multiply", std: "7.5", w: 10, pin: 0, pool: pool(["−4 × 3", "−12"], ["−6 × (−2)", "12"], ["7 × (−3)", "−21"]) },
];
// right answers by question and problem (checked by hand: −5 + 3 = −2, 4 + (−9) = −5, −8 + 2 = −6, −4 × 3 = −12,
// −6 × (−2) = 12, 7 × (−3) = −21)
const KEY = { 0: ["−2", "−5", "−6"], 1: ["−8", "13", "−10"], 2: ["−12", "12", "−21"] };

function world(o = {}) {
    const t = T0;
    const test = { id: "tst", code: TCODE, title: "Integers test", type: "test", cls: "7th", periods: [PER], status: "open", due: t + 864e5, skills,
        opts: Object.assign({}, C.DEFAULTS, C.TEST_NEW, { shuffle: false }), fixId: "fx", fixCode: FCODE };
    const fix = { id: "fx", code: FCODE, title: "Integers test corrections", type: "fix", cls: "7th", periods: [PER], status: "open", skills: JSON.parse(JSON.stringify(skills)),
        opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW), due: 0, fix: { who: {}, test: "tst", auto: 1, rk: 1 }, fixOf: "tst" };
    const prac = { id: "pr", code: PCODE, title: "Integer practice", type: "practice", cls: "7th", periods: [PER], status: "open", due: t + 2 * 864e5,
        skills: JSON.parse(JSON.stringify(skills.slice(0, 2))), opts: Object.assign({}, C.DEFAULTS, { need: 2, tries: 2, shuffle: false }) };
    // corrections for a paper test: question 1 (10 points, 7.4) and question 2 (10 points, 7.5)
    const pfix = { id: "pf", code: PFIX, title: "Paper test corrections", type: "fix", cls: "7th", periods: [PER], status: "open", skills: [skills[0], skills[2]].map((s) => JSON.parse(JSON.stringify(s))),
        opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.PAPER_NEW), due: 0, paper: { qs: [{ pts: 10, std: "7.4" }, { pts: 10, std: "7.5" }], le: "lost" } };
    const ans = (ys) => Object.fromEntries(ys.map((y, k) => [k, { i: 0, y, at: t - 6e5 + k }]));
    const docs = {
        ["teacher/" + UID + "/rosters/all"]: { periods: { [PER]: ROSTER } },
        ["teacher/" + UID + "/asg/index"]: { list: [
            { id: "tst", code: TCODE, type: "test", status: "open", periods: [PER] }, { id: "fx", code: FCODE, type: "fix", status: "open", periods: [PER] },
            { id: "pr", code: PCODE, type: "practice", status: "open", periods: [PER] }, { id: "pf", code: PFIX, type: "fix", status: "open", periods: [PER] }] },
        ["teacher/" + UID + "/asg/a_tst"]: test, ["teacher/" + UID + "/asg/a_fx"]: fix,
        ["asg/" + TCODE]: C.publicDoc(test, NAMES, UID), ["asg/" + FCODE]: C.publicDoc(fix, NAMES, UID),
        ["asg/" + PCODE]: C.publicDoc(prac, NAMES, UID), ["asg/" + PFIX]: C.publicDoc(pfix, NAMES, UID),
        // Ava: questions 1 and 3 wrong; Cal: all right; Ben: answered, never turned in
        ["asg/" + TCODE + "/p/avaCB1xxxxxx"]: { per: PER, ni: 0, nm: "Ava R.", lg: [], ans: ans(["9", "−8", "12"]), done: true, sub: t - 5e5, at: t - 5e5 },
        ["asg/" + TCODE + "/p/calCB1xxxxxx"]: { per: PER, ni: 2, nm: "Cal T.", lg: [], ans: ans(["−2", "−8", "−12"]), done: true, sub: t - 4e5, at: t - 4e5 },
        ["asg/" + TCODE + "/p/benCB1xxxxxx"]: { per: PER, ni: 1, nm: "Ben S.", lg: [], ans: ans(["−2", "−8", "−12"]), done: false, at: t - 5e5 },
    };
    Object.assign(docs, o.extra || {});
    const store = fakeStore(docs);
    const scoring = o.noScoring ? async () => { throw new Error("no scoring code"); } : async () => ({ C, E });
    const hub = makeHub(store, Object.assign({ now: () => t, approved: async (tk) => tk.email === "teacher@x.org" }, o.shared ? {} : { scoring }));   // shared: the server's own copy (functions-hub/shared)
    const teacher = { uid: UID, token: { email: "teacher@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
    const guest = (uid) => ({ uid, token: { firebase: { sign_in_provider: "anonymous" } } });
    let link = "";
    const work = async (nm) => {
        if (!link) link = (await hub({ op: "tLinks", pers: [[PER, "7th"]] }, teacher)).links[PER];
        const s = (await hub({ op: "enter", k: link, nm, code: "2580", again: "2580" })).s || (await hub({ op: "enter", k: link, nm, code: "2580" })).s;
        const items = (await hub({ op: "work", s })).items;
        return Object.fromEntries(items.map((x) => [x.code, x]));
    };
    const put = (p, d) => store.docs.set(p, JSON.parse(JSON.stringify(d)));
    return { store, hub, work, put, t, test, fix, pfix, make: (uid) => hub({ op: "fix", code: TCODE }, guest(uid)) };
}
/** A try: question k, problem i, answer y, a second later each time. */
let tick = 0; const tr = (k, i, y) => ({ k, i, y, o: y === KEY[k][i] ? 1 : 0, t: 20, at: T0 + 1000 * ++tick });
const rightRuns = (k, m) => Array.from({ length: m }, (_, j) => tr(k, j % 3, KEY[k][j % 3]));
const fixEntry = (ni, nm, lg, extra) => Object.assign({ per: PER, ni, nm, lg, ans: {}, at: T0 }, extra || {});
const words = (it) => H.statusWords(it).text;

// 1. The server's count is the teacher's: workDone.fixProgress fixed = assignCore fixScore fixed, on made-ahead corrections
{
    const w = world(); await w.make("avaCB1xxxxxx");
    const mine = w.store.docs.get("asg/" + FCODE + "/k/" + PER + "|0"), pub = w.store.docs.get("asg/" + FCODE);
    assert.deepEqual(mine.q, [0, 2], "Ava missed questions 1 and 3");
    const def = Object.assign({}, w.fix, { skills: w.test.skills, fix: { who: { [PER + "|#0"]: mine } } }), check = C.keyCheck(def);
    for (const lg of [[], rightRuns(0, 2), rightRuns(0, 4), rightRuns(0, 4).concat(rightRuns(2, 3)), rightRuns(0, 4).concat(rightRuns(2, 4)), [tr(0, 0, "−3"), tr(0, 0, "2")].concat(rightRuns(2, 4))]) {
        const sk = W.fixSkills(C, pub, mine, PER + "|#0", {}), p = W.fixProgress(C, pub, sk, lg, {}), t = C.fixScore(def, mine, lg, check);
        assert.equal(p.n, t.fixed, JSON.stringify(lg)); assert.equal(p.of, 2);
        assert.equal(W.fixFinished(p), t.fixed === 2);
    }
    assert.equal(C.fixNeed(pub), 4, "Correction Required 4 (FIX_NEW)");
    ok("fixed questions are counted the same as the teacher's page (Correction Required 4 right each)");
}

// 2. Ava's corrections, from not started to done, on the hub
{
    const w = world(); await w.make("avaCB1xxxxxx");
    let all0 = await w.work("Ava R."), it = all0[FCODE];
    assert.equal(it.st, "new"); assert.equal(it.of, 2); assert.equal(it.n, 0); assert.equal(words(it), "2 questions to fix");
    assert.equal(H.statusWords(all0[TCODE]).btn, "Start corrections", "the test's line offers them while they're not done");
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4).concat([tr(2, 0, "12")])));
    it = (await w.work("Ava R."))[FCODE];
    assert.equal(it.st, "go"); assert.equal(it.n, 1); assert.equal(words(it), "1 of 2 fixed"); assert.equal(H.statusWords(it).bar, 0.5);
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4).concat([tr(2, 0, "12")], rightRuns(2, 4))));
    const all = await w.work("Ava R."); it = all[FCODE];
    assert.equal(it.st, "done"); assert.equal(it.n, 2); assert.equal(words(it), "All 2 fixed"); assert.equal(H.statusWords(it).btn, "Open");
    assert.ok(it.sub > T0, "sorted with Done by when she finished");
    const list = Object.values(all), firstDone = list.findIndex((x) => x.st === "done");
    assert.ok(list.indexOf(it) >= firstDone, "listed under Done");
    const ts = all[TCODE]; assert.equal(ts.fxd, 1); assert.equal(words(ts), "Score 33% · Corrections done"); assert.equal(H.statusWords(ts).btn, "See results");
    ok("corrections: Not started (2 questions to fix), 1 of 2 fixed, then Done (All 2 fixed); the test's line then says Corrections done");
}

// 3. Done across two Chromebooks: question 1 on one, question 3 on another
{
    const w = world(); await w.make("avaCB1xxxxxx");
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4)));
    w.put("asg/" + FCODE + "/p/avaCB3xxxxxx", fixEntry(0, "Ava R.", rightRuns(2, 4)));
    const it = (await w.work("Ava R."))[FCODE];
    assert.equal(it.st, "done"); assert.equal(words(it), "All 2 fixed");
    ok("corrections finished half on one Chromebook and half on another are Done");
}

// 4. A wrong answer marked right by a page never counts (the key on the public doc decides, as on her page)
{
    const w = world(); await w.make("avaCB1xxxxxx");
    const forged = rightRuns(2, 4).map((x) => Object.assign({}, x, { y: "7", o: 1 }));
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4).concat(forged)));
    const it = (await w.work("Ava R."))[FCODE];
    assert.equal(it.st, "go"); assert.equal(words(it), "1 of 2 fixed");
    ok("a wrong answer saved as right doesn't count");
}

// 5. Her teacher sends a question back: To do until she gets one more right; Take back puts it in Done again
{
    const w = world(); await w.make("avaCB1xxxxxx");
    const done = rightRuns(0, 4).concat(rightRuns(2, 4));
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", done));
    w.put("asg/" + FCODE + "/f/avaCB2xxxxxx", { sb: { 2: { t: "Show your steps.", at: T0 + 1000 * (tick + 5), off: 0 } } });
    let it = (await w.work("Ava R."))[FCODE];
    assert.equal(it.st, "go"); assert.equal(it.back, 1); assert.equal(words(it), "Your teacher sent a question back");
    w.put("asg/" + FCODE + "/f/avaCB2xxxxxx", { sb: { 2: { t: "Show your steps.", at: T0 + 1000 * (tick + 9), off: 1 } } });
    it = (await w.work("Ava R."))[FCODE]; assert.equal(it.st, "done", "taken back");
    w.put("asg/" + FCODE + "/f/avaCB2xxxxxx", { sb: { 2: { t: "Show your steps.", at: T0 + 1000 * (tick + 12), off: 0 } } });
    tick += 20; w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", done.concat([tr(2, 1, "12")])));
    it = (await w.work("Ava R."))[FCODE]; assert.equal(it.st, "done", "one more right after it was sent back");
    ok("a question sent back keeps it in To do (Your teacher sent a question back) until she gets one more right; Take back");
}

// 6. Nothing to correct (every answer right): Done before she even opens it; Ben (not turned in) reads as before
{
    const w = world(); await w.make("calCB1xxxxxx");
    assert.deepEqual(w.store.docs.get("asg/" + FCODE + "/k/" + PER + "|2").q, [], "Cal has nothing to correct");
    const cal = (await w.work("Cal T."))[FCODE];
    assert.equal(cal.st, "done"); assert.equal(cal.of, 0); assert.equal(words(cal), "Nothing to fix");
    const ben = (await w.work("Ben S."))[FCODE];
    assert.equal(ben.st, "new"); assert.equal(ben.of, undefined); assert.equal(words(ben), "Not started");
    ok("nothing to correct: Done (Nothing to fix) without opening it; not turned in yet: Not started, as before");
}

// 7. Corrections for a paper test: her typed numbers decide the standards; done when each is fixed
{
    const w = world();
    const typed = { t: { y: "10", at: T0 }, q0: { y: "10", at: T0 }, q1: { y: "0", at: T0 } };   // 10 of 20: lost 10 on question 1 (7.4)
    w.put("asg/" + PFIX + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 3), { ans: typed }));
    const pub = w.store.docs.get("asg/" + PFIX), def = Object.assign({}, w.pfix);
    let it = (await w.work("Ava R."))[PFIX];
    const teacher = C.paperScore(def, { key: PER + "|#0", ans: typed, lg: rightRuns(0, 0) }, C.keyCheck(def));
    assert.equal(teacher.parts.length, 1, "one standard to fix (7.4)"); assert.equal(teacher.parts[0].need, 4);
    assert.equal(it.st, "go"); assert.equal(words(it), "0 of 1 fixed");
    w.put("asg/" + PFIX + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 7), { ans: typed }));
    it = (await w.work("Ava R."))[PFIX]; assert.equal(it.st, "done"); assert.equal(words(it), "All 1 fixed");
    assert.equal(C.paperScore(def, { key: PER + "|#0", ans: typed, lg: rightRuns(0, 4) }, C.keyCheck(def)).fixed, 1, "the teacher's page agrees");
    assert.equal(pub.paper.qs.length, 2);
    const blank = world(); blank.put("asg/" + PFIX + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", []));
    assert.equal((await blank.work("Ava R."))[PFIX].st, "new", "test numbers not typed yet: Not started");
    ok("paper-test corrections: Done once each standard she lost points on is fixed");
}

// 8. Practice done half on one Chromebook and half on another: Mastered, as the teacher's Complete column says
{
    const w = world();
    w.put("asg/" + PCODE + "/p/avaCB1xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 2)));
    let it = (await w.work("Ava R."))[PCODE]; assert.equal(it.st, "go"); assert.equal(it.pct, 0.5);
    w.put("asg/" + PCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(1, 2)));
    it = (await w.work("Ava R."))[PCODE];
    assert.equal(it.st, "done"); assert.equal(words(it), "Mastered");
    const ents = ["avaCB1xxxxxx", "avaCB2xxxxxx"].map((id) => ({ id, data: w.store.docs.get("asg/" + PCODE + "/p/" + id) }));
    const def = { type: "practice", skills: skills.slice(0, 2), opts: { need: 2, tries: 2 } };
    assert.equal(C.scoreRows(def, C.joinEntries(ents, NAMES))[0].complete, 1, "the teacher's page says 100% too");
    ok("practice split across two Chromebooks: Mastered (Done), the same as the teacher's Complete column");
}

// 9. If the scoring code can't load, the list still comes back and corrections read as before
{
    const w = world({ noScoring: true });
    w.put("asg/" + FCODE + "/k/" + PER + "|0", { q: [0], i: [0], g: 0.6, of: 30, l: [10], n: [1], at: T0 });
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4)));
    const all = await w.work("Ava R."), it = all[FCODE];
    assert.equal(it.st, "go"); assert.equal(it.of, undefined); assert.equal(words(it), "Started");
    assert.ok(all[TCODE] && all[PCODE], "the rest of her list is there");
    ok("scoring code missing: the hub still works and corrections read as before (Started)");
}

// 10. Reads: corrections add her copy (1) and, only when all fixed, each Chromebook's feedback doc
{
    const w = world(); await w.make("avaCB1xxxxxx");
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4)));
    await w.work("Ava R."); w.store.reads.n = 0; await w.work("Ava R."); const half = w.store.reads.n;
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4).concat(rightRuns(2, 4))));
    w.store.reads.n = 0; await w.work("Ava R."); const full = w.store.reads.n;
    assert.equal(full - half, 1, "one more read (her feedback doc) once all fixed");
    console.log("   reads for a whole hub open with 4 assignments: " + half + " (corrections in progress), " + full + " (all fixed)");
    ok("a hub open reads only a few more documents");
}
// 11. Corrections closed (not on her list): the test's line doesn't offer Start corrections
{
    const w = world(); await w.make("avaCB1xxxxxx");
    const pub = w.store.docs.get("asg/" + FCODE); pub.status = "closed"; w.put("asg/" + FCODE, pub);
    const all = await w.work("Ava R.");
    assert.equal(all[FCODE], undefined); assert.equal(all[TCODE].fx, undefined);
    assert.equal(words(all[TCODE]), "Score 33%");   // 1 of 3 right: 10 of 30 points assert.equal(H.statusWords(all[TCODE]).btn, "See results");
    ok("corrections closed: the test's line says Score 33% / See results, not Start corrections");
}
// 12. The same with the server's own copy of the scoring code (functions-hub/shared, made by tools/hub/share-scoring.mjs)
{
    const w = world({ shared: true }); await w.make("avaCB1xxxxxx");
    w.put("asg/" + FCODE + "/p/avaCB2xxxxxx", fixEntry(0, "Ava R.", rightRuns(0, 4)));
    w.put("asg/" + FCODE + "/p/avaCB3xxxxxx", fixEntry(0, "Ava R.", rightRuns(2, 4)));
    const it = (await w.work("Ava R."))[FCODE];
    assert.equal(it.st, "done"); assert.equal(words(it), "All 2 fixed");
    ok("the server's own copy of the scoring code gives the same Done");
}
console.log("1.." + n);

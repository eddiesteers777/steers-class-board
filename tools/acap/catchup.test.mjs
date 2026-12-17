// catchUp and corrections made ahead (Dec 9): a test whose corrections exist but nobody has started them still copies;
// once anyone starts the corrections, the Assignments page owns it. Run: node tools/acap/catchup.test.mjs
import assert from "node:assert/strict";
const { catchUp } = await import("../../js/asgSync.js");
const now = Date.now();
const def = (id, extra) => Object.assign({ id, code: "C" + id, type: "test", status: "open", opened: now, periods: ["2nd"], skills: [{ std: "8.5", items: [{ q: "1+1", a: "2" }] }], items: [{ q: "1+1", a: "2" }], opts: {} }, extra);
const defs = { a_t1: def("t1"), a_t2: def("t2", { fixId: "f2", fixCode: "F2" }), a_t3: def("t3", { fixId: "f3", fixCode: "F3" }) };
const index = Object.values(defs).map((d) => ({ id: d.id, code: d.code, status: "open", type: "test", opened: now }));
const asked = [];
const io = { get: async (p) => defs[p.replace("asg/", "")] || null, save: async () => {} };
const entriesOf = async (code) => { asked.push(code); return code === "F3" ? [{ id: "x" }] : []; };
await catchUp(io, index, { "2nd": ["Ava R."] }, entriesOf);
assert.ok(asked.includes("Ct1"), "plain test is read");
assert.ok(asked.includes("F2") && asked.includes("Ct2"), "test with unstarted corrections is read");
assert.ok(asked.includes("F3") && !asked.includes("Ct3"), "test with started corrections is left alone");
console.log("catchup test: passed");

// Dec 10: the names match the Assignments page for picked students and follow-up groups (not the whole class list).
const { namesFor } = await import("../../js/asgSync.js");
const ros = { "2nd": ["Ava R.", "Ben S.", "Cam T."], "4th": ["Dee U."] };
const picked = namesFor(ros, { periods: ["2nd", "4th"], pick: { "2nd": [1] } });
assert.deepEqual(Object.keys(picked), ["2nd"], "only periods with someone picked");
assert.deepEqual(picked["2nd"].map(Boolean), [false, true, false], "only the picked student, places kept");
const grp = namesFor(ros, { periods: ["2nd"], grp: { who: { "2nd": [0, 2] } } });
assert.deepEqual(grp["2nd"].map(Boolean), [true, false, true], "follow-up group names only");
assert.equal(namesFor(ros, { periods: ["2nd"] })["2nd"].filter(Boolean).length, 3, "everyone otherwise");
console.log("catchup names test: passed");

// Dec 11: same name, two Chromebooks. On a quiz/test, a name picked twice counts only the one the teacher tapped;
// no server answer about the decisions = skip for now.
{
    const q = def("q1", { type: "quiz", periods: ["2nd"] });
    const io2 = (dec) => ({ get: async (p) => (p === "asg/a_q1" ? q : p === "codes/a_q1" ? dec : null), save: async () => {} });
    const list = [{ id: "g1", data: { per: "2nd", ni: 0, at: now } }, { id: "g2", data: { per: "2nd", ni: 0, at: now } }, { id: "g3", data: { per: "2nd", ni: 1, at: now } }];
    const ix = [{ id: "q1", code: "Cq1", status: "open", type: "quiz", opened: now }];
    const ros2 = { "2nd": ["Ava R.", "Ben S."] };
    const { namesFor: nf } = await import("../../js/asgSync.js");
    const SN = await import("../../js/sameName.js");
    // Dec 11 (Eddie): the feature is off (SN.ON false): every Chromebook counts and nothing waits on the decisions.
    if (SN.ON) {
        assert.deepEqual(SN.split(q, list, nf(ros2, q), {}).ok.map((e) => e.id), ["g3"], "two Chromebooks on Ava wait");
        assert.deepEqual(SN.split(q, list, nf(ros2, q), { d: { g1: { k: "2nd|ava r.", v: 1 } } }).ok.map((e) => e.id), ["g1", "g3"], "the tapped one counts");
        assert.equal(await catchUp(io2(undefined), ix, ros2, async () => list), 0, "no answer about the decisions: nothing sent");
    } else {
        assert.equal(SN.split(q, list, nf(ros2, q), {}).ok.length, 3, "off: every Chromebook counts");
        assert.equal(await catchUp(io2(undefined), ix, ros2, async () => list), 1, "off: sent without reading the decisions");
        q.res = null;
    }
    let n;
    n = await catchUp(io2(null), ix, ros2, async () => list);
    assert.equal(n, 1, "decisions known (none yet): sent, without the two waiting");
}
console.log("catchup same-name test: passed");

// Dec 14 (daily save limit): with the page's record of what was sent, a second copy with nothing new saves nothing.
{
    const { sendToProgress } = await import("../../js/asgSync.js");
    const d = def("s1"), saves = [], sent = new Map();
    const io = { get: async () => null, save: async (p) => { saves.push(p); }, latest: (x) => x, sent };
    await sendToProgress(io, d, [], {});
    const first = saves.length;
    await sendToProgress(io, d, [], {});
    assert.ok(first >= 1, "the first copy saves the summary");
    assert.equal(saves.length, first, "the same copy again saves nothing");
}
console.log("catchup save-once test: passed");

// Dec 16 (as the Assignments page, C.renumber): a name came off the roster above a student, so the spot (ni) they
// picked now holds the next name. The copy follows the name they picked, not the spot.
{
    const saved = {};
    const dR = def("r1", { type: "practice" });
    const ioR = { get: async (p) => (p === "asg/a_r1" ? dR : null), save: async (p, x) => { saved[p] = x; } };
    const ent = [{ id: "dev1", data: { per: "2nd", ni: 1, nm: "Ben S.", ans: { 0: { v: "2", ok: true, at: now } }, at: now } }];
    await catchUp(ioR, [{ id: "r1", code: "Cr1", status: "open", type: "practice", opened: now }], { "2nd": ["Ben S.", "Cam T."] }, async () => ent);
    const rows = Object.entries(saved).filter(([p]) => p.startsWith("data/i_")).flatMap(([, x]) => x.rows || []);
    assert.deepEqual(rows.map((r) => r.s), ["Ben S."], "the copy is under the name the student picked");
    console.log("catchup renumber test: passed");
}

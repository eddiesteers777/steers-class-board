// Names leave closed codes (Dec 16): node tools/privacy/names.test.mjs (no browser, no network).
import * as C from "../../js/assignCore.js";
import * as S from "../../js/namesSweep.js";
import assert from "node:assert/strict";

const names = { "1st": ["Ava R.", "Ben S."], "2nd": ["Cora D."] };
// the helper
assert.deepEqual(C.hideNames(names), { "1st": [], "2nd": [] });
assert.deepEqual(C.namesWhile("open", names), names);
assert.deepEqual(C.namesWhile("closed", names), { "1st": [], "2nd": [] });
assert.deepEqual(C.namesWhile("closed", null), {});

// the public doc: names only while open; periods kept; fresh questions keyed by period|place, never by name
const def = { code: "123456", title: "Week 9 practice", type: "practice", status: "open", periods: ["1st", "2nd"], skills: [], opts: {} };
const open = C.publicDoc(def, names, "uid1");
assert.deepEqual(open.names, names);
const closed = C.publicDoc(Object.assign({}, def, { status: "closed" }), names, "uid1");
assert.deepEqual(closed.names, { "1st": [], "2nd": [] });
assert.equal(closed.status, "closed");
assert.ok(!JSON.stringify(closed).includes("Ava R."), "no name anywhere on a closed doc");
const draftish = C.publicDoc(Object.assign({}, def, { status: "draft" }), names, "uid1");
assert.ok(!JSON.stringify(draftish).includes("Ava R."), "anything not open carries no names");

// the one-time sweep: which codes
const index = {
    asg: [{ code: "111111", status: "closed" }, { code: "222222", status: "open" }, { code: "333333", status: "draft" }, { code: "", status: "closed" }, { code: "111111", status: "closed" }],
    flu: [{ code: "444444", status: "closed" }, { code: "555555", status: "open" }],
    scan: [{ code: "666666", status: "closed" }],
};
assert.deepEqual(S.closedCodes(index), [{ kind: "asg", code: "111111" }, { kind: "flu", code: "444444" }, { kind: "scan", code: "666666" }]);
assert.deepEqual(S.emptied({ status: "closed", names }), { "1st": [], "2nd": [] });
assert.equal(S.emptied({ status: "closed", names: { "1st": [] } }), null, "already clean: nothing written");
assert.equal(S.emptied({ status: "open", names }), null, "open codes are never touched");
assert.equal(S.emptied(null), null);

// the sweep end to end against a fake store
function fakeRooms(docs, uid = "uid1") {
    const writes = [];
    return {
        writes, uid: () => uid,
        get: async (p) => (p in docs ? JSON.parse(JSON.stringify(docs[p])) : null),
        save: async (p, data, merge) => { writes.push({ p, data, merge }); docs[p] = merge ? Object.assign({}, docs[p] || {}, data) : data; },
    };
}
const docs = {
    "teacher/uid1/asg/index": { list: [{ code: "111111", status: "closed" }, { code: "222222", status: "open" }, { code: "777777", status: "closed" }] },
    "teacher/uid1/flu/index": { list: [{ code: "444444", status: "closed" }] },
    "teacher/uid1/work/scans": { list: [{ code: "666666", status: "closed" }] },
    "asg/111111": { owner: "uid1", status: "closed", names },
    "asg/222222": { owner: "uid1", status: "open", names },
    "asg/777777": { owner: "someoneElse", status: "closed", names },
    "flu/444444": { owner: "uid1", status: "closed", names: { "5th": ["Eli T."] } },
    "scan/666666": { owner: "uid1", status: "closed", names: { "4th": [] } },
};
const r = fakeRooms(docs);
assert.equal(await S.sweepOnce(r), 2);
assert.deepEqual(docs["asg/111111"].names, { "1st": [], "2nd": [] });
assert.deepEqual(docs["flu/444444"].names, { "5th": [] });
assert.deepEqual(docs["asg/222222"].names, names, "open code kept its names");
assert.deepEqual(docs["asg/777777"].names, names, "another teacher's doc untouched");
assert.ok(r.writes.every((w) => w.merge), "only merged writes: nothing else on a doc changes");
assert.equal(docs["teacher/uid1/settings/privacy"].namesSwept, 1);
assert.equal(await S.sweepOnce(r), -1, "runs once");
console.log("names.test: all passed");

// Assignments by nine weeks, Archive, Assign again (js/asgShelf.js). Run: node tools/board/asgshelf.test.mjs
import assert from "node:assert/strict";
import { shelf, termOfAsg, termNow, archCount, delCount, canAgain, againCopy, cleanFolders, foldersIn, sections } from "../../js/asgShelf.js";
import { SCHOOL_YEAR } from "../../data/calendar.js";
const T = SCHOOL_YEAR.nineWeeks, at = (s) => new Date(s + "T10:00").getTime(), now = at("2026-12-07");
const idx = [
    { id: "a", title: "Integers practice", type: "practice", cls: "7th", periods: ["5th"], status: "closed", at: at("2026-09-01"), opened: at("2026-09-02") },
    { id: "b", title: "Old still open", type: "practice", cls: "8th", periods: ["1st"], status: "open", at: at("2026-09-20"), opened: at("2026-09-21") },
    { id: "c", title: "Slope test", type: "test", cls: "8th", periods: ["1st", "2nd"], status: "open", at: at("2026-12-01"), opened: at("2026-12-02") },
    { id: "d", title: "Draft", type: "practice", cls: "8th", periods: ["2nd"], status: "draft", at: at("2026-12-05") },
    { id: "e", title: "Archived quiz", type: "test", cls: "8th", periods: ["2nd"], status: "closed", at: at("2026-10-20"), opened: at("2026-10-20"), arch: at("2026-12-01") },
    { id: "f", title: "Opened late", type: "practice", cls: "8th", periods: ["1st"], status: "closed", at: at("2026-10-08"), opened: at("2026-10-15") },
];
assert.equal(termOfAsg(idx[0], T), 1); assert.equal(termOfAsg(idx[5], T), 2, "opened day wins, like the Gradebook");
assert.equal(termNow(T, now), 2); assert.equal(termOfAsg({}, T), 0);
const ids = (L) => L.map((x) => x.m.id + (x.old ? "*" : ""));
assert.deepEqual(ids(shelf(idx, 2, T, "", now)), ["d", "c", "f", "b*"]);
assert.deepEqual(ids(shelf(idx, 1, T, "", now)), ["b", "a"]);
assert.deepEqual(ids(shelf(idx, "all", T, "", now)), ["d", "c", "f", "b", "a"]);
assert.deepEqual(ids(shelf(idx, "arch", T, "", now)), ["e"]);
assert.deepEqual(ids(shelf(idx, "arch", T, "slope", now)), []);
assert.deepEqual(ids(shelf(idx, "all", T, "SLOPE 2nd", now)), ["c"]);
assert.deepEqual(ids(shelf(idx, 2, [], "", now)), ["d", "c", "f", "b", "a"], "no calendar: everything not archived");
assert.equal(archCount(idx), 1);

const d = { id: "c", at: 1, opened: 2, code: "424242", title: "Slope test", type: "test", cls: "8th", periods: ["1st"], status: "closed", due: 99, late: [{ at: 5, pct: 80 }],
    skills: [{ std: "8.11", qs: ["x"] }], opts: { tries: 2, lock: true }, res: { n: 3 }, rel: "score", fus: { s: "z" }, fixId: "q", live: { st: "go" }, pov: { k: 1 }, ov: { k: 2 }, chk: 1, arch: 5 };
const c = againCopy(d);
assert.deepEqual(Object.keys(c).sort(), ["again", "cls", "due", "id", "late", "opts", "periods", "skills", "status", "title", "type"]);
assert.equal(c.id, ""); assert.equal(c.status, "draft"); assert.equal(c.due, 0); assert.deepEqual(c.late, []); assert.equal(c.opts.lock, false); assert.equal(c.again, "c");
c.skills[0].qs.push("y"); c.opts.tries = 9; assert.deepEqual(d.skills[0].qs, ["x"]); assert.equal(d.opts.tries, 2, "the original never changes");
assert.ok(canAgain(d)); for (const k of ["grp", "only", "fix", "fixOf", "fnd"]) assert.ok(!canAgain({ ...d, [k]: 1 }), k);
assert.ok(!canAgain({ ...d, status: "draft" })); assert.ok(!canAgain({ ...d, type: "fix" }));
// Deleted (Dec 6): only in the Deleted view, never in nine weeks, All, Archived or the counts
const withDel = idx.concat([{ id: "z", title: "Gone test", type: "test", cls: "8th", periods: ["1st"], status: "closed", at: at("2026-12-01"), opened: at("2026-12-01"), del: at("2026-12-05"), arch: 1 }]);
assert.deepEqual(ids(shelf(withDel, "del", T, "", now)), ["z"]);
for (const v of [2, "all", "arch"]) assert.ok(!ids(shelf(withDel, v, T, "", now)).includes("z"), "deleted shows in " + v);
assert.equal(delCount(withDel), 1); assert.equal(archCount(withDel), 1);
// folders
const F = cleanFolders({ list: [{ id: "f2", name: "Unit 4", term: 2, at: 2 }, { id: "f1", name: "Unit 3", term: 2, at: 1 }, { id: "g", name: "Old", term: 1, at: 1 }, { id: "", name: "bad", term: 2 }, { id: "x", term: 2 }] });
assert.deepEqual(foldersIn(F, 2).map((f) => f.id), ["f1", "f2"]); assert.deepEqual(foldersIn(F, 1).map((f) => f.id), ["g"]);
const withFd = idx.map((m) => m.id === "c" ? { ...m, fd: "f2" } : m.id === "b" ? { ...m, fd: "g" } : m.id === "d" ? { ...m, fd: "gone" } : m);
const sx = sections(shelf(withFd, 2, T, "", now), F, 2);
assert.deepEqual(sx.secs.map((x) => [x.f.id, x.items.map((y) => y.m.id)]), [["f1", []], ["f2", ["c"]]]);
assert.deepEqual(sx.loose.map((x) => x.m.id), ["d", "f", "b"], "deleted folder and carried-forward work stay loose");
assert.equal(againCopy({ ...d, fd: "f2" }).fd, undefined, "a copy starts outside folders");
console.log("asgshelf: all checks passed");

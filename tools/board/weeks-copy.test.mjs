// Pages start on this week from the device copy (Dec 7 2026 simulation #3). node tools/board/weeks-copy.test.mjs
// Home, the board and the Remote drew first with only the published weeks (newest Week 5, Nov 16) and flipped to the
// approved Week 7 a moment later. js/weeksLive.js now keeps a device copy of the recent approved weeks and starts from it.
import assert from "node:assert/strict";
const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const L = await import("../../js/weeksLive.js");
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const wk = (id, monday, title) => ({ id, label: id, monday, classes: { "8th": { label: "8th", days: Array.from({ length: 5 }, () => ({ agendaLine: title })) } } });
const PUB = [wk("week5", "2026-11-16", "old")];
function fakeStore(uid) {
  const subs = {};
  return { rooms: { uid: () => uid }, watch(path, next) { subs[path] = next; return () => {}; }, fire(path, data) { subs[path]({ exists: !!data, data }); }, subs };
}
// 1. No copy yet: the published weeks only, then the database's week.
let st = fakeStore("u1"), calls = [];
L.watchPrivateWeeks(st, PUB, (l) => calls.push(l.map((w) => w.id).join(",")));
assert.deepEqual(calls, [], "nothing to draw from before the database answers");
st.fire("weekfiles/index", { weeks: [{ id: "week7", approved: true }] });
st.fire("weekfiles/week7", { json: JSON.stringify(wk("week7", day(0), "functions")), at: 5 });
assert.equal(calls[calls.length - 1], "week5,week7");
assert.ok(mem["anchorboard-weeks-copy"], "the copy is saved once every approved week answered");
// 2. Next load: the copy draws at once, before the database answers.
assert.deepEqual(L.savedWeeks(PUB).map((w) => w.id), ["week5", "week7"], "Home starts on this week");
assert.deepEqual(L.savedWeeks(PUB, "someone-else").map((w) => w.id), ["week5"], "another teacher's copy is not used");
st = fakeStore("u1"); calls = [];
L.watchPrivateWeeks(st, PUB, (l) => calls.push(l.map((w) => w.id + ":" + w.classes["8th"].days[0].agendaLine).join(",")));
assert.equal(calls[0], "week5:old,week7:functions", "the first draw already has this week");
// 3. The database still wins: an edited week replaces the copy; an unapproved week goes.
st.fire("weekfiles/index", { weeks: [{ id: "week7", approved: true }] });
assert.equal(calls.length, 1, "the index alone changes nothing (the copy stands in until the week answers)");
st.fire("weekfiles/week7", { json: JSON.stringify(wk("week7", day(0), "functions v2")), at: 9 });
assert.equal(calls[calls.length - 1], "week5:old,week7:functions v2", "the database's newer week replaces the copy");
st.fire("weekfiles/index", { weeks: [] });
assert.equal(calls[calls.length - 1], "week5:old", "a week no longer approved goes");
// 4. The copy never pushes out a published week of the same id, and old weeks are not kept.
st = fakeStore("u1"); calls = [];
L.watchPrivateWeeks(st, PUB, (l) => calls.push(l.map((w) => w.id).join(",")));
st.fire("weekfiles/index", { weeks: [{ id: "week1", approved: true }, { id: "week7", approved: true }] });
st.fire("weekfiles/week1", { json: JSON.stringify(wk("week1", "2026-08-10", "long ago")), at: 1 });
st.fire("weekfiles/week7", { json: JSON.stringify(wk("week7", day(0), "functions")), at: 5 });
assert.deepEqual(JSON.parse(mem["anchorboard-weeks-copy"]).weeks.map((w) => w.id), ["week7"], "only recent weeks are copied");
console.log("weeks copy: ok");

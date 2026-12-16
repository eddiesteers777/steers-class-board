// Student hub tests: a pretend database (Map) and a pretend class (3 + 2 students, a practice, a test, a one-student
// assignment, and lines that must not show: closed, draft, another app). Used by hub.test.mjs and hub-e2e.mjs.
export const T = 1_800_000_000_000;
export function fakeStore(seed) {
    const docs = new Map(Object.entries(seed)), reads = { n: 0 };
    const copy = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
    return {
        docs, reads,
        async get(p) { reads.n++; return copy(docs.get(p)); },
        async set(p, d) { docs.set(p, copy(d)); },
        async merge(p, d) { docs.set(p, Object.assign(copy(docs.get(p)) || {}, copy(d))); },
        async del(p) { docs.delete(p); },
        async query(c, f) { const out = []; docs.forEach((v, k) => { const rest = k.slice(c.length + 1); if (k.startsWith(c + "/") && !rest.includes("/") && f.every(([a, b]) => v[a] === b)) out.push({ id: rest, data: copy(v) }); }); reads.n += Math.max(1, out.length); return out; },
        async tx(p, fn) { const { data, out } = fn(copy(docs.get(p))); if (data) docs.set(p, copy(data)); return out; },
    };
}
export const UID = "teacherUid123456";
const roster = { periods: { "1st": ["Ava Robinson", "Ben Lee", "Cara Diaz"], "5th": ["Dan Moss", "Eve Hall"] } };
const practice = { owner: UID, kind: "asg", title: "Slope practice", type: "practice", status: "open", due: T + 864e5, due0: T + 864e5, names: { "1st": ["Ava R.", "Ben L.", "Cara D."] }, opts: { need: 2, tries: 2 }, skills: [{ need: 2, pool: [{ q: "1" }, { q: "2" }] }] };
const test = { owner: UID, kind: "asg", title: "Unit 3 test", type: "test", status: "open", due: T + 2 * 864e5, names: { "1st": ["Ava R.", "Ben L.", "Cara D."], "5th": ["Dan M.", "Eve H."] }, opts: {}, skills: [{ w: 1 }, { w: 1 }, { w: 1, bx: 1 }] };
const onlyBen = { owner: UID, kind: "asg", title: "Work on next", type: "practice", status: "open", names: { "1st": ["", "Ben L.", ""] }, opts: {}, skills: [] };
export const seed = {
    ["teacher/" + UID + "/rosters/all"]: roster,
    ["teacher/" + UID + "/asg/index"]: { list: [
        { id: "a", code: "111111", status: "open", type: "practice", cls: "8th", periods: ["1st"], title: "Slope practice" },
        { id: "b", code: "222222", status: "open", type: "test", cls: "8th", periods: ["1st", "5th"], title: "Unit 3 test" },
        { id: "c", code: "333333", status: "open", type: "practice", cls: "8th", periods: ["1st"], only: { per: "1st" }, title: "Work on next" },
        { id: "d", code: "444444", status: "closed", type: "practice", cls: "8th", periods: ["1st"], title: "Old" },
        { id: "e", code: "555555", status: "open", type: "test", cls: "8th", periods: ["1st"], ext: 1, title: "In another app" },
        { id: "f", status: "draft", type: "practice", cls: "8th", periods: ["1st"], title: "Draft" },
    ] },
    "asg/111111": practice, "asg/222222": test, "asg/333333": onlyBen,
    "asg/111111/p/guestA": { per: "1st", nm: "Ava R.", ni: 0, lg: [{ k: 0, i: 0, o: 1 }] },
    "asg/111111/p/guestB": { per: "1st", nm: "Ben L.", ni: 1, lg: [{ k: 0, i: 0, o: 1 }, { k: 0, i: 1, o: 1 }] },
    "asg/222222/p/guestA": { per: "1st", nm: "Ava R.", ni: 0, done: true, sub: T - 5000, ans: { 0: { y: "1" }, 1: { y: "2" } } },
    "asg/222222/p/guestA2": { per: "1st", nm: "Ava R.", ni: 0, ans: { 0: { y: "9" } } },
    "asg/222222/r/guestA": { pts: 1, of: 2, bx: 0, at: T },
    "asg/222222/p/guestB": { per: "1st", nm: "Ben L.", ni: 1, ans: { 0: { y: "1" } } },
    "access/other@school.org": { email: "other@school.org" },
};

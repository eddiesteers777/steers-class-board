// Student hub tests: a pretend database (Map) and a pretend class (3 + 2 students, a practice, a test, a one-student
// assignment, and lines that must not show: closed, draft, another app). Used by hub.test.mjs and hub-e2e.mjs.
export const T = 1_800_000_000_000;
/** Dec 21: what the real database refuses, so a test can't pass on something the live server can't save: a list
    straight inside a list, and undefined. (The class boss's hits were never saved for exactly this reason.) */
import { pack } from "../../functions-hub/store.js";
const ok = (d, p) => realOk(pack(d), p);   // through the same packing as the live server
export function realOk(v, at = "data", inList = false) {
    if (v === undefined) throw new Error("Firestore can't save undefined at " + at);
    if (Array.isArray(v)) { if (inList) throw new Error("Firestore can't save a list inside a list at " + at); v.forEach((x, i) => realOk(x, at + "[" + i + "]", true)); return; }
    if (v && typeof v === "object") Object.keys(v).forEach((k) => realOk(v[k], at + "." + k));
}
export function fakeStore(seed) {
    const docs = new Map(Object.entries(seed)), reads = { n: 0 };
    const copy = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
    return {
        docs, reads,
        async get(p) { reads.n++; return copy(docs.get(p)); },
        async set(p, d) { ok(d, p); docs.set(p, copy(d)); },
        async merge(p, d) { ok(d, p); docs.set(p, Object.assign(copy(docs.get(p)) || {}, copy(d))); },
        async del(p) { docs.delete(p); },
        async query(c, f) { const out = []; docs.forEach((v, k) => { const rest = k.slice(c.length + 1); if (k.startsWith(c + "/") && !rest.includes("/") && f.every(([a, b]) => v[a] === b)) out.push({ id: rest, data: copy(v) }); }); reads.n += Math.max(1, out.length); return out; },
        /** Dec 22: several documents, all or nothing. As the real one: a read after a write is refused, and an error writes nothing. */
        async many(fn) {
            const w = []; const read = () => { if (w.length) throw new Error("Firestore transactions read everything before the first write"); };
            const out = await fn({ get: async (p) => { read(); reads.n++; return copy(docs.get(p)); }, query: async (c, f) => { read(); return this.query(c, f); },
                set: (p, d) => { ok(d, p); w.push([p, copy(d)]); }, del: (p) => { w.push([p, null]); } });
            w.forEach(([p, d]) => (d ? docs.set(p, d) : docs.delete(p))); this.writes = w.map(([p]) => p); return out;
        },
        async tx(p, fn) { const { data, out } = fn(copy(docs.get(p))); if (data) { ok(data, p); docs.set(p, copy(data)); } return out; },
    };
}
export const UID = "teacherUid123456";
/** Dec 26 (QUEUE 400): the same, with every period in the whole town (the Remote's Whole town), as every class was before a class could be anywhere else. For the browser tests of the lobby, the hall and the town. */
export const townStore = (seed) => { const k = "hubTeach/" + UID, t = seed[k] || {}; return fakeStore(Object.assign({}, seed, { [k]: Object.assign({}, t, { area: Object.assign(Object.fromEntries(["1st", "2nd", "4th", "5th", "6th"].map((p) => [p, "all"])), t.area) }) })); };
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
    // game stats (only the Remote writes these): Ava has played, Ben has not
    ["teacher/" + UID + "/profiles/1st"]: { v: 1, per: "1st", kids: {
        "ava-r": { nm: "Ava R.", xp: 340, bank: 180, sp: 30, g: 9, ld: "2026-12-14", fx: 12, tr: 4, b: ["lock1", "comeback"], best: { c: 410, acc: 0.92, st: 7 }, av: 3,
            lk: "s2h3c4e1m1t1u2b2v0f0w3a1k1g0x1",
            t: { "8.16": { l: "8.16 Slope from two points", a: 22, r: 15, h: "1101111011", d: 4, m: "2026-12-10", w: { "2026-12-07": [9, 12] } },
                "8.17": { l: "8.17 Slope-intercept form", a: 9, r: 4, h: "101101011", d: 1, w: {} },
                "8.13": { l: "8.13 Functions", a: 3, r: 1, h: "100", d: 1 } },
            fl: { mul: { b: 31.5, n: 4, h: [{ i: "x1", d: "2026-11-30", p: 18, a: 0.9, c: 1, s: 120 }, { i: "x2", d: "2026-12-03", p: 24.5, a: 0.94, c: 0, s: 120 }, { i: "x3", d: "2026-12-08", p: 27, a: 0.95, c: 1, s: 120 }, { i: "x4", d: "2026-12-14", p: 31.5, a: 0.97, c: 1, s: 120 }] },
                div: { b: 14, n: 1, h: [{ i: "y1", d: "2026-12-01", p: 14, a: 0.8, c: 1, s: 120 }] } } },
        "cara-d": { nm: "Cara D.", xp: 999, bank: 999, g: 20, t: {} } } },
};

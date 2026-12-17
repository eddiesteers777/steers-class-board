// Fact Blitz keeper never adds a run's XP twice (Dec 17 2026: one student reached 35,655 XP).
// A profile keeps only the last 24 runs per set. Before the fix, a run that fell off that list was added again,
// with its XP, every time a board, Remote or Fact Blitz page synced an open check. Run: node tools/fluency/keep-xp.test.mjs
import { createKeeper, repairXp } from "../../js/fluencyKeep.js";
let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log("FAIL", msg); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A fake store: documents in a Map, watchers called at once and on every save. */
function fakeStore(docs, entries) {
    const watchers = new Map();
    const fire = (p) => (watchers.get(p) || []).forEach((cb) => cb({ exists: docs.has(p), data: docs.get(p) }));
    const store = {
        watch(p, cb) { (watchers.get(p) || watchers.set(p, []).get(p)).push(cb); setTimeout(() => cb({ exists: docs.has(p), data: docs.get(p) }), 0); return () => {}; },
        async save(p, data) { docs.set(p, JSON.parse(JSON.stringify(data))); fire(p); },
    };
    store.rooms = {
        uid: () => "T",
        watchAll(p, cb) { setTimeout(() => cb(entries.get(p) || []), 0); return () => {}; },
        async tx(p, fn) { const out = fn(docs.get(p) || null); if (out) docs.set(p, JSON.parse(JSON.stringify(out))); },
        async many() {}, async save() {}, async get() { return null; },
    };
    return store;
}
const T0 = Date.UTC(2026, 11, 4, 15, 0, 0);
/** n finished one-minute runs, 10 right each (10 XP each). */
const runsOf = (count) => Array.from({ length: count }, (_, i) => ({ id: "r" + i, t0: T0 + i * 90000, s: 60, b: 60, md: "p", end: T0 + i * 90000 + 60000,
    lg: Array.from({ length: 10 }, () => "3x4:12:3000") }));
const check = (extra) => Object.assign({ id: "chk1", code: "111111", title: "Practice", mode: "practice", set: "mul", top: 12, secs: 60, goal: 25, tries: 99,
    periods: ["2nd"], names: { "2nd": ["Kolin B."] }, status: "open", at: T0, opened: T0, more: {} }, extra);

async function syncTimes(times, d, runs, startXp = 0, startKid = null) {
    const docs = new Map(), entries = new Map();
    docs.set("rosters/all", { periods: { "2nd": ["Kolin B."] } });
    docs.set("flu/index", { list: [{ id: d.id, status: "open", code: d.code }] });
    docs.set("flu/setup", { xt: {} });
    docs.set("flu/a_" + d.id, d);
    if (startKid) docs.set("teacher/T/profiles/2nd", { v: 1, per: "2nd", kids: { "kolin-b": startKid } });
    else if (startXp) docs.set("teacher/T/profiles/2nd", { v: 1, per: "2nd", kids: { "kolin-b": { nm: "Kolin B.", xp: startXp, fl: {} } } });
    entries.set("flu/" + d.code + "/p", [{ id: "g1", data: { nm: "Kolin B.", per: "2nd", ni: 0, runs } }]);
    let xp = 0;
    for (let i = 0; i < times; i++) {   // each loop is a fresh page (a new keeper), like the board reloading
        const st = fakeStore(docs, entries), K = createKeeper({ store: st, rooms: st.rooms, periods: () => [["2nd", "8th"]] });
        await wait(30); K.syncSoon(d.id, true); await wait(400); K.stop();
        const kid = ((docs.get("teacher/T/profiles/2nd") || {}).kids || {})["kolin-b"];
        xp = kid ? kid.xp : 0;
    }
    return { xp, kid: docs.get("teacher/T/profiles/2nd").kids["kolin-b"], d: docs.get("flu/a_" + d.id) };
}
// 1. A new check (made after the fix, pc: {}): 30 runs, synced 10 times, counts 30 runs once
{
    const d = check({ pc: {} });
    const r = await syncTimes(10, d, runsOf(30));
    ok(r.xp === 300, "30 runs x 10 right = 300 XP after 10 syncs (got " + r.xp + ")");
    ok(r.kid.fl.mul.n === 30, "30 runs counted (got " + r.kid.fl.mul.n + ")");
    ok(r.kid.fl.mul.h.length === 24, "history keeps the last 24");
    ok((r.d.pc["2nd|Kolin B."] || []).length === 30, "the check remembers all 30 runs");
}
// 2. A check from before the fix (no pc): its runs were counted long ago, so a sync adds nothing
{
    const d = check({});
    const r = await syncTimes(5, d, runsOf(25), 560);
    ok(r.xp === 560, "old check adds no XP again (got " + r.xp + ")");
    ok((r.d.pc["2nd|Kolin B."] || []).length === 25, "old check now remembers its 25 runs");
}
// 3. A run played after the fix in a new check still counts, once
{
    const d = check({ pc: {} });
    const runs = runsOf(26);
    const a = await syncTimes(3, d, runs.slice(0, 25));
    ok(a.xp === 250, "25 runs = 250 XP (got " + a.xp + ")");
}
// 4. The one-time repair (Eddie, Dec 17: "Fix it to the real number"): an old check whose runs were added again
{
    const runs = runsOf(25), d = check({});
    const h = runs.slice(1).map((x) => ({ i: d.id + "." + x.id, d: "2026-12-04", p: 10, a: 1, c: 0, s: 60 }));
    const kid = { nm: "Kolin B.", xp: 35655, fx: 0, t: { "s-8-1": { l: "8.1", a: 4, r: 3, tr: 0, h: "1011" }, "s-8-5": { l: "8.5", a: 17, r: 8, tr: 0, h: "1" } }, fl: { mul: { n: 2075, b: 10, h } } };
    const r = await syncTimes(3, d, runs, 0, kid);
    // answers 10 x 11 right + 21 tries = 131; 25 real runs x 10 = 250
    ok(r.xp === 381, "inflated XP rebuilt to 131 + 250 = 381 (got " + r.xp + ")");
    ok(r.kid.fl.mul.n === 25, "run count back to 25 (got " + r.kid.fl.mul.n + ")");
    ok(r.kid.xpFix === 35655 - 381, "the change is kept on the profile");
    // a student with nothing added twice is left alone, and XP is never raised
    ok(repairXp({ xp: 50, t: {}, fl: { mul: { n: 25, h } } }, "mul", d.id, runs) === null, "not inflated: unchanged");
    ok(repairXp({ xp: 100, t: {}, fl: { mul: { n: 30, h } } }, "mul", d.id, runs) === null, "rebuilt higher than now: unchanged");
    ok(repairXp({ xp: 900, t: {}, ar: { wx: 60 }, fl: { mul: { n: 60, h: h.slice(0, 12).concat([{ i: "aX1", d: "2026-12-17", p: 9 }]) } } }, "mul", d.id, runs.slice(0, 12)).xp === 60 + 120, "Arcade XP kept, Arcade runs not counted twice");
}
console.log(fails ? fails + " of " + n + " checks failed" : "ALL " + n + " PASS");
process.exit(fails ? 1 : 0);

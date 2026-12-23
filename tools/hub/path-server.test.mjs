// My Path on the hub server: a student's readiness line (js/pathScores.js, functions-hub/myPath.js), her lamps (functions-hub/core.js)
// and the switch on the Codes page, with a pretend database. Run: node tools/hub/share-scoring.mjs && node tools/hub/path-server.test.mjs
import assert from "node:assert/strict";
import * as K from "../../functions-hub/core.js";
import { makeHub } from "../../functions-hub/hub.js";
import * as Q from "../../js/pathStop.js"; import * as PR from "../../js/pathReady.js"; import * as PS from "../../js/pathScores.js";
import { buildProgress, stdIn } from "../../js/progress.js"; import * as R from "../../js/readiness.js"; import { STANDARDS } from "../../data/standards.js";
import { climbApply as siteClimb } from "../../js/climbCore.js";
import { fakeStore, UID, seed } from "./fixture.mjs";
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log("ok " + n + " - " + name); };
let r0 = 7; const rnd = () => (r0 = (r0 * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];

/* ---------- lamps ---------- */
await ok("the server works out lamps, and keeps answers by standard, just as the page does", () => {
    const codes = ["7.1", "7.22", "8.30", "8.4", "Slip 7.1", "7.123", "constructor", "__proto__"]; let a = {}, b = {};
    for (let i = 0; i < 400; i++) { const two = [pick(codes), pick(codes)], lv = [pick([0, 1, 2, 3, 4]), pick([1, 2, 3])], q = Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => [pick(two), pick(lv), pick([0, 1, 1])]); a = K.lampsAfter(a, q); b = Q.lampsAfter(b, q); assert.deepEqual(a, b); }
    assert.ok(Object.keys(a).length >= 3); [null, 3, [], "x", { "7.1": 9, "9.1": 2, "7.2": 2 }].forEach((x) => assert.deepEqual(K.cleanLamps(x), Q.cleanLamps(x)));
    assert.deepEqual(K.cleanLamps({ "7.1": 9, "9.1": 2, "7.2": 2 }), { "7.2": 2 });
    const run = { g: "path", q: [["7.1", 2, 1], ["7.1", 2, 0], ["7.1", 2, 1], ["7.1", 2, 1], ["Depth 7.1", 1, 1]] }, [c] = K.cleanRuns([run]);
    assert.equal(c.n, 4); assert.equal(c.r, 3);   // only this map's standards
    const k = K.arcadeApply({ nm: "A", xp: 10, mp: { "7.1": 3, "7.2": 1 } }, [c], "2026-12-23", "abcdef12"); assert.equal(k.xp, 15); assert.equal(k.kid.mp["7.1"], 3); assert.equal(k.kid.mp["7.2"], 1);   // a lamp never goes out
    assert.deepEqual(k.kid.cl["7.1"], siteClimb({}, c.q, "2026-12-23").cl["7.1"]); assert.equal(K.arcadeApply(k.kid, [c], "2026-12-23", "abcdef12").again, true);
    assert.equal(K.pbCount({ ar: { g: { path: { b: 2, n: 1 } } } }, { ar: { g: { path: { b: 5, n: 2 } } } }), 0); assert.equal(K.cleanRuns([{ g: "path", q: Array(30).fill(["7.1", 1, 1]) }])[0].n, 8);
});

/* ---------- a pretend class with a semester of scores ---------- */
const NAMES = ["Ava", "Ben", "Cara", "Dev", "Eli", "Fay", "Gus", "Hana", "Ian", "Jada", "Kai", "Lia", "Moe", "Nia", "Omar", "Pia", "Quin"], day = (i) => new Date(Date.UTC(2026, 7, 10 + i)).toISOString().slice(0, 10);
function semester(cls, per, kids = NAMES) {
    const codes = PR.codesOf(cls), imports = [], details = [];
    for (let i = 0; i < 130; i += 2) {
        const std = codes[Math.min(codes.length - 1, Math.floor(i / 130 * codes.length * 0.7))], able = (k) => 0.25 + 0.6 * (k / kids.length) + 0.2 * (i / 130);
        if (i % 4 === 0) imports.push({ id: "bell-" + per + i, kind: "bell", period: per, title: "Bellringer", source: "Bellringer", date: day(i), items: ["1", "2"], istd: [std, codes[Math.max(0, codes.indexOf(std) - 3)]], at: 1, rows: kids.map((s, k) => ({ s, v: [rnd() < able(k) ? 1 : 0, rnd() < able(k) ? 1 : 0] })) });
        if (i % 14 === 6) imports.push({ id: "t" + per + i, kind: "test", period: per, title: "Quiz", source: "Class Data", date: day(i), items: [1, 2, 3, 4].map(String), istd: [std, std, std, std], rows: kids.map((s, k) => ({ s, v: [1, 2, 3, 4].map(() => (rnd() < able(k) ? 1 : 0)) })) });
        if (i % 6 === 0) { const g = { id: "g" + per + i, date: day(i), period: per, title: "Raid", at: i, qs: Array.from({ length: 10 }, () => ({ c: std + " words" })), st: kids.map((s, k) => ({ s, lg: Array.from({ length: 8 }, (_, j) => j + ":" + (rnd() < able(k) ? 1 : 0) + ":20:0") })) }; details.push(g);
            if (i % 12 === 0) imports.push({ id: "vrg" + per + i, period: per, title: "Raid", source: "Vault Raid", date: day(i), items: ["All questions", std + " words"], rows: g.st.map((x) => { const v = x.lg.filter((l) => l.split(":")[1] === "1").length / 8; return { s: x.s, v: [v, v] }; }) }); }
    }
    return { imports, details };
}
/** What the teacher's Test readiness tab says right now (js/progressPage.js model and ready). */
function teacherSays(cls, per, roster, imports, details, prof) {
    const C = STANDARDS[cls], codes = new Set(C.standards.map((s) => s.code)), vr = new Set(imports.filter((i) => i.source === "Vault Raid" || i.source === "Assignment").map((i) => String(i.id).replace(/^vr/, "")));
    const P = buildProgress({ roster, codes, imports, results: [], details: details.map((g) => Object.assign({}, g, { vr: vr.has(g.id), qs: g.qs.map((q) => Object.assign({}, q, { std: stdIn(q.c, codes) })) })), tally: [], period: per, cut: 0.7 }), trail = R.answerTrail(P.details, (s) => s);
    return new Map(P.students.filter((r) => r.onRoster).map((r) => [r.s, new Map(R.readinessOf(cls, C.standards, r, trail.get(r.s), R.kidOf(prof, r.s)).rows.map((x) => [x.code, x.state]))]));
}
await ok("her line agrees with the teacher's Test readiness on every standard, or says it slipped", () => {
    for (const cls of ["7th", "8th", "8th-acc"]) {
        const { imports, details } = semester(cls, "2nd"), prof = { kids: { ava: { nm: "Ava", t: { ["s-" + PR.codesOf(cls)[0].replace(".", "-")]: { m: day(40) } } } } }, t0 = Date.now();
        const out = PS.periodLines({ cls, per: "2nd", roster: NAMES, names: NAMES, imports, details, prof, wish: {}, today: "2026-12-23" }), ms = Date.now() - t0, says = teacherSays(cls, "2nd", NAMES, imports, details, prof);
        assert.equal(Object.keys(out).length, NAMES.length); let marks = 0, slips = 0, up = 0;
        NAMES.forEach((nm) => PR.codesOf(cls).forEach((c, i) => { const now = PR.STATES.indexOf(says.get(nm).get(c) || "none"), best = +out[nm].s[i]; if (now) marks++; if (+out[nm].f[i]) { assert.ok(now < best); slips++; } else assert.equal(best, now, nm + " " + c); }));
        NAMES.forEach((nm) => { const v = PR.viewOf({ cls, me: out[nm], t: "", lamps: {}, today: "2026-12-23" }); if (v.grew > 0) up++; assert.ok(out[nm].w.length <= PR.WAS && out[nm].n.length <= 3); let was = ""; out[nm].w.forEach((x) => { const s = x.split(" ")[1]; assert.equal(PR.better(was, s), s); was = s; }); });
        assert.ok(marks > 100 && slips > 0 && up > 5, cls + " " + [marks, slips, up]); console.log("   " + cls + ": " + imports.length + " sets, " + details.length + " games, " + ms + " ms, " + JSON.stringify(out).length + " letters");
        assert.ok(ms < 4000);
    }
});
await ok("growth is from only what was there on that day, whatever was typed in later", () => {
    const im = (id, date, v) => ({ id, period: "2nd", kind: "quiz", source: "x", date, items: ["1", "2", "3"], istd: ["7.4", "7.4", "7.4"], rows: [{ s: "Ava", v }] });
    const o = { cls: "7th", per: "2nd", roster: ["Ava"], names: ["Ava"], details: [], prof: null, today: "2026-12-23" };
    const l = PS.periodLines({ ...o, imports: [im("b", "2026-12-15", [1, 1, 0]), im("a", "2026-10-05", [0, 0, 1])], wish: { Ava: { pin: "7.9", skip: ["7.4"] } } }).Ava;
    assert.equal(l.s[3], "2"); assert.deepEqual(l.w.map((x) => [x.slice(0, 10), x.split(" ")[1][3]]), [["2026-10-05", "1"], ["2026-12-16", "2"]]); assert.deepEqual(l.n, ["7.9"]);   // the teacher's pin first, what they skipped left out
    assert.deepEqual(PS.periodLines({ ...o, imports: [] }), {}); assert.deepEqual(PS.periodLines({ ...o, cls: "c1", imports: [] }), {});
    assert.equal(PS.startedOf("7th", { "7th": { "7.1": { s: "taught" }, "7.3": { s: "teaching" }, "7.4": { s: "" } }, "8th": { "8.2": { s: "taught" } } }).slice(0, 5), "10100");
});

/* ---------- the server ---------- */
let clock = Date.UTC(2026, 11, 23, 16);
const S7 = semester("8th", "1st", ["Ava R.", "Ben L.", "Cara D."]), base = "teacher/" + UID + "/";
const store = fakeStore(Object.assign({}, seed, { [base + "standards/progress"]: { "8th": { "8.1": { s: "taught" }, "8.2": { s: "teaching" } } }, [base + "data/index"]: { imports: S7.imports.map((x) => ({ id: x.id, period: x.period, title: x.title, date: x.date, n: 3 })) }, [base + "progress/index"]: { games: S7.details.map((x) => ({ id: x.id, period: x.period, n: 3 })) } },
    Object.fromEntries(S7.imports.map((x) => [base + "data/i_" + x.id, x])), Object.fromEntries(S7.details.map((x) => [base + "progress/g_" + x.id, x]))));
const writes = []; ["set", "merge"].forEach((k) => { const f = store[k]; store[k] = function (p, d) { writes.push(p); return f.call(store, p, d); }; }); const tx = store.tx; store.tx = async function (p, fn) { return tx.call(store, p, (c) => { const r = fn(c); if (r.data) writes.push(p); return r; }); };
const make = () => makeHub(store, { now: () => clock, approved: async (t) => t.email === "teacher@x.org" }), teacher = { uid: UID, token: { email: "teacher@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
let hub = make(); const link = (await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).links["1st"], sign = async (nm, code) => (await hub({ op: "enter", k: link, nm, code, again: code })).s;
const ava = await sign("Ava R.", "2580"), ben = await sign("Ben L.", "1357"), cara = await sign("Cara D.", "9021"), ready = () => writes.filter((p) => p.includes("/hubReady/")).length;
await ok("the whole class walks in: worked out once, saved once, and each student gets only their own line", async () => {
    writes.length = 0; store.reads.n = 0; const [a, b, c] = await Promise.all([ava, ben, cara].map((s) => hub({ op: "mypath", s })));
    assert.equal(ready(), 1); assert.equal(writes.length, 1); const first = store.reads.n; assert.ok(first <= S7.imports.length + S7.details.length + 25, "reads " + first);
    assert.deepEqual(Object.keys(a).sort(), ["me", "t"]); assert.equal(a.t.slice(0, 3), "110"); assert.equal(a.me.s.length, 30); assert.notDeepEqual(a.me, c.me); assert.ok(!/Ben|Cara/.test(JSON.stringify(a)));
    const doc = store.docs.get(base + "hubReady/1st"); assert.deepEqual(K.cleanReady(doc.kids["Ben L."]), b.me); assert.deepEqual(b.me, doc.kids["Ben L."]);   // cleaning takes nothing real away
    store.reads.n = 0; await hub({ op: "mypath", s: ava }); assert.ok(store.reads.n <= 2, "again: " + store.reads.n); assert.equal(ready(), 1); console.log("   first walk in: " + first + " reads and 1 save for the class; after that " + store.reads.n + " reads each");
});
await ok("nothing new: no save. A new bellringer: her line is new the next time she walks in", async () => {
    clock += 3 * 3600e3; hub = make(); writes.length = 0; await hub({ op: "mypath", s: ava }); assert.equal(writes.length, 0); store.reads.n = 0; await hub({ op: "mypath", s: ben }); assert.ok(store.reads.n < 6);
    const was = (await hub({ op: "mypath", s: cara })).me, c = PR.codesOf("8th")[29]; assert.equal(was.s[29], "0");
    store.docs.set(base + "data/i_new", { id: "new", kind: "bell", period: "1st", title: "Bellringer", source: "Bellringer", date: "2026-12-23", items: ["1"], istd: [c], rows: [{ s: "Cara D.", v: [1] }] });
    store.docs.get(base + "data/index").imports.push({ id: "new", period: "1st", date: "2026-12-23", n: 1 }); clock += 61e3;
    const now = (await hub({ op: "mypath", s: cara })).me; assert.equal(now.s[29], "2"); assert.equal(writes.length, 1);
});
await ok("a day passes and one save keeps it fresh; if working it out fails she still gets the last one", async () => {
    clock += 21 * 3600e3; writes.length = 0; await hub({ op: "mypath", s: ava }); await hub({ op: "mypath", s: ben }); assert.equal(writes.length, 1);
    const good = store.get; clock += 3 * 3600e3; const err = console.error; console.error = () => {}; store.get = async (p) => { if (p.includes("/progress/g_")) throw new Error("down"); return good.call(store, p); };
    const a = await hub({ op: "mypath", s: ava }); store.get = good; console.error = err; assert.equal(a.me.s.length, 30);
});
await ok("a finished stop goes in the one Arcade save; the lamps come back with her record", async () => {
    clock += 61e3; writes.length = 0; const r = await hub({ op: "arcade", s: ava, id: "batch00001", runs: [{ g: "path", n: 3, r: 3, st: 3, hi: 3, q: [["8.4", 2, 1], ["8.4", 2, 1], ["8.4", 2, 1]] }, { g: "path", q: [["8.5", 1, 1], ["8.5", 1, 0]] }] });
    assert.equal(r.xp, 20); assert.deepEqual(r.me.mp, { "8.4": 2 }); assert.equal(r.me.cl["8.4"].r, 3); assert.equal(writes.filter((p) => p.includes("/profiles/")).length, 1);
    const w = await hub({ op: "work", s: ava }); assert.deepEqual(w.me.mp, { "8.4": 2 }); assert.equal(w.mp, true);
    assert.deepEqual((await hub({ op: "arcade", s: ava, id: "batch00001", runs: [{ g: "path", q: [["8.4", 3, 1], ["8.4", 3, 1], ["8.4", 3, 1]] }] })).me.mp, { "8.4": 2 });   // the same batch twice
});
await ok("two switches: the Arcade off leaves My Path on, and My Path off leaves the Arcade on", async () => {
    const lap = { g: "path", q: [["8.6", 1, 1], ["8.6", 1, 1], ["8.6", 1, 1]] }, golf = { g: "golf", n: 5, r: 5, st: 5, hi: 5 };
    await hub({ op: "tArcade", per: "1st", on: false }, teacher); let r = await hub({ op: "arcade", s: ben, id: "batch00002", runs: [lap, golf] }); assert.deepEqual(r.me.mp, { "8.6": 1 }); assert.equal(r.me.ar.g.golf, undefined); assert.equal(r.xp, 15);
    assert.equal((await hub({ op: "work", s: ben })).mp, true); await hub({ op: "tArcade", per: "1st", on: true }, teacher);
    assert.deepEqual((await hub({ op: "tPath", per: "1st", on: false }, teacher)).mpOff, { "1st": true }); assert.deepEqual((await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).mpOff, { "1st": true });
    assert.equal((await hub({ op: "work", s: ben })).mp, false); assert.deepEqual(await hub({ op: "mypath", s: ben }), { off: true });
    r = await hub({ op: "arcade", s: ben, id: "batch00003", runs: [lap, golf] }); assert.equal(r.me.ar.g.golf.n, 1); assert.equal(r.me.cl["8.6"].n, 3); assert.equal((await hub({ op: "arcade", s: ben, id: "batch00004", runs: [lap] })).off, true);
    await hub({ op: "tPath", per: "1st", on: true }, teacher); assert.equal((await hub({ op: "work", s: ben })).mp, true); await assert.rejects(hub({ op: "tPath", per: "1st", on: false }, null)); await assert.rejects(hub({ op: "mypath", s: "nope" }));
});
await ok("the server's rules file has no way to read another student's line", () => { const c = K.cleanReady({ s: "0123x", f: "0190", w: ["2026-12-01 012", "x", 4], n: ["8.1", "zz", "8.2", "8.3", "8.4"], kids: { Ben: 1 }, nm: "Ben" }); assert.deepEqual(c, { s: "0123", f: "010", w: ["2026-12-01 012"], n: ["8.1", "8.2", "8.3"] }); });
console.log("path server: " + n + " checks passed");

// The Student hub's main lobby (Dec 23 2026): the week's board, the one question, the doors, what is open now and Bring the class in, with the
// real server code (functions-hub/) and a pretend database. Run: node tools/hub/lobby.test.mjs
import assert from "node:assert/strict";
import * as L from "../../functions-hub/lobby.js"; import * as Q from "../../js/lobbyCore.js";
import { makeHub } from "../../functions-hub/hub.js"; import { fakeStore, UID, T, seed } from "./fixture.mjs";
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log("ok " + n + " - " + name); };
const D = (agendaLine, more = {}) => Object.assign({ name: "x", title: agendaLine, agendaLine, agenda: ["Bell ringer", "<b>Guided</b> notes"], reminders: [] }, more);
const DAY0 = new Date(T).toISOString().slice(0, 10), mon = (() => { const d = new Date(T), back = (d.getUTCDay() + 6) % 7; return new Date(T - back * 864e5).toISOString().slice(0, 10); })(), plus = (d, k) => new Date(Date.parse(d) + k * 864e5).toISOString().slice(0, 10);
const week = (days, monday = mon) => ({ id: "w1", monday, dates: "", classes: { "8th": { weekLT: "I can find slope.", days } } });
const NORMAL = [D("Slope from a graph"), D("Slope from a table"), D("Review for the quiz"), D("Slope quiz"), D("Fix it Friday")];

await ok("a week is found by its day: Saturday and Sunday before it show what is coming, the Saturday after shows the next one or nothing", () => {
    const ix = { weeks: [{ id: "a", monday: "2027-01-04" }, { id: "b", monday: "2027-01-11" }, { id: "../x", monday: "2027-01-18" }] };
    assert.equal(L.weekFor(ix, "2027-01-08").id, "a"); assert.equal(L.weekFor(ix, "2027-01-09").id, "b"); assert.equal(L.weekFor(ix, "2027-01-11").id, "b"); assert.equal(L.weekFor(ix, "2027-01-19"), null); assert.equal(L.weekFor(ix, "junk"), null); assert.equal(L.weekFor(null, "2027-01-11"), null);
});
await ok("the board holds five days, plain words, and marks a quiz or test day but not the review before it", () => {
    const a = L.agendaOf(week(NORMAL), "8th"); assert.equal(a.days.length, 5); assert.deepEqual(a.days.map((d) => d.tag), ["", "", "", "Quiz", ""]); assert.deepEqual(a.days[0].steps, ["Bell ringer", "Guided notes"]); assert.equal(a.days[0].lt, "I can find slope."); assert.equal(a.h, mon + ":3Q");
    assert.equal(L.agendaOf(week([]), "8th"), null); assert.equal(L.agendaOf(week(NORMAL), "7th"), null); assert.equal(L.agendaOf(null, "8th"), null); assert.equal(L.agendaOf(week([D(""), D("")].map((x) => ({ ...x, title: "", agendaLine: "" }))), "8th"), null);
    assert.ok(!JSON.stringify(L.agendaOf(week([D("x<script>1</script>")]), "8th")).includes("<"));
});
await ok("the question: the one test, else the one quiz, else what today is, else one button; its answer is always on the board", () => {
    const ask = (days, day) => { const a = L.agendaOf(week(days), "8th"); return Q.question(a, Q.todayAt(a, day)); };
    const q1 = ask(NORMAL, mon); assert.equal(q1.q, "Which day is the quiz?"); assert.deepEqual(q1.picks.filter((p) => p.ok).map((p) => p.t), ["Thu"]); assert.equal(q1.picks.length, 5);
    const t = NORMAL.slice(); t[4] = D("Unit 3 test"); assert.equal(ask(t, mon).q, "Which day is the test?");
    const off = NORMAL.slice(); off[4] = D("No school"); assert.deepEqual(ask(off, mon).picks.map((p) => p.t), ["Mon", "Tue", "Wed", "Thu"]);
    const two = NORMAL.slice(); two[0] = D("Quiz on facts"); const q2 = ask(two, plus(mon, 1)); assert.equal(q2.q, "What are we doing today?"); assert.equal(q2.picks.filter((p) => p.ok).length, 1); assert.equal(q2.picks.find((p) => p.ok).t, "Slope from a table");
    const same = Array(5).fill(D("Practice")); assert.deepEqual(ask(same, mon).picks.map((p) => p.t), ["Got it"]); assert.equal(ask(two, plus(mon, -1)).picks.length, 1);
    for (const days of [NORMAL, t, off, two, same]) for (let i = -2; i < 5; i++) { const q = ask(days, plus(mon, i)); assert.equal(q.picks.filter((p) => p.ok).length, 1); assert.equal(new Set(q.picks.map((p) => p.t)).size, q.picks.length); }
});
await ok("the same week asks again only if a quiz or test moves", () => {
    const a = L.agendaOf(week(NORMAL), "8th").h, b = NORMAL.slice(); b[1] = D("Something else"); assert.equal(L.agendaOf(week(b), "8th").h, a); const c = NORMAL.slice(); [c[3], c[4]] = [c[4], c[3]]; assert.notEqual(L.agendaOf(week(c), "8th").h, a);
});

/* ---------- with the server ---------- */
let clock = T; const store = fakeStore(JSON.parse(JSON.stringify(seed))), tick = (ms) => { clock += ms; }, hub = makeHub(store, { now: () => clock, approved: async () => true }), auth = { uid: UID, token: { email: "teacher@x.org", email_verified: true } };
const fails = async (p, code) => { try { await p; } catch (e) { assert.equal(e.code, code); return; } assert.fail("should have been refused"); };
store.docs.set("pub/" + UID, { weeks: [{ id: "w1", monday: mon }] }); store.docs.set("pub/" + UID + "/weeks/w1", week(NORMAL));
const links = (await hub({ op: "tLinks", pers: [["1st", "8th", ""], ["5th", "8th", ""]] }, auth)).links, k = links["1st"], k5 = links["5th"];
const A = (await hub({ op: "enter", k, nm: "Ava R.", code: "2580", again: "2580" })).s, B = (await hub({ op: "enter", k, nm: "Ben L.", code: "1357", again: "1357" })).s, E = (await hub({ op: "enter", k: k5, nm: "Eve H.", code: "4826", again: "4826" })).s;
let AR = ""; const area = (ar, per = "1st") => hub({ op: "tDoors", per, ar }, auth);
const run = { g: "golf", st: 3, hi: 5, n: 4, r: 4 };
let H = "";

await ok("work brings the week, and seen is kept for that week", async () => {
    let w = await hub({ op: "work", s: A, date: DAY0 }); H = w.ag.h; assert.equal(w.ag.days[3].tag, "Quiz"); assert.ok(!w.seen); assert.equal((await hub({ op: "seen", s: A, h: H })).ok, true);
    w = await hub({ op: "work", s: A, date: DAY0 }); assert.equal(w.seen, H); assert.ok(!(await hub({ op: "work", s: B, date: DAY0 })).seen); for (const h of ["", "x", "2027-01-11:<b>", null, { a: 1 }]) await fails(hub({ op: "seen", s: A, h }), "invalid-argument"); await fails(hub({ op: "seen", s: "nope", h: H }), "unauthenticated");
});
await ok("the teacher's card: doors, what is on, who has seen it, for that period only", async () => {
    const r = await hub({ op: "tHub", per: "1st", cls: "8th", date: DAY0, who: true }, auth); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: true, fr: false }); assert.equal(r.all, false); assert.equal(r.lv, null); assert.equal(r.link, true); assert.deepEqual(r.kids.map((x) => [x.nm, x.seen]), [["Ava R.", true], ["Ben L.", false], ["Cara D.", false]]);
    assert.ok((await hub({ op: "tHub", per: "5th", cls: "8th", date: DAY0, who: true }, auth)).kids.every((x) => !x.seen)); for (const op of ["tHub", "tDoors", "tBring"]) await fails(hub({ op, per: "1st", arc: false, k: "notes" }), "permission-denied");
});
await ok("a door closes for that period, open pages hear it, and only its own things stop", async () => {
    const r = await hub({ op: "tDoors", per: "1st", arc: false }, auth); assert.deepEqual(r.d, { arc: false, mp: true, wd: true, pk: true, fr: false }); tick(11e3); assert.deepEqual((await hub({ op: "lobby", k })).d, { arc: false, mp: true, wd: true, pk: true, fr: false }); assert.deepEqual((await hub({ op: "lobby", k: k5 })).d, { arc: true, mp: true, wd: true, pk: true, fr: false });
    const w = await hub({ op: "work", s: A, date: DAY0 }); assert.equal(w.arc, false); assert.ok(w.items.length); assert.equal((await hub({ op: "work", s: E, date: DAY0 })).arc, true);
});
await ok("a round that was going as the door closed still counts for a few minutes, then not", async () => {
    const r = await hub({ op: "arcade", s: A, runs: [run], id: "aaaaaaaa1", date: DAY0 }); assert.ok(r.xp > 0); tick(L.GRACE_MS + 60e3); const l = await hub({ op: "arcade", s: B, runs: [run], id: "bbbbbbbb1", date: DAY0 }); assert.equal(l.xp, 0); assert.equal(l.off, true);
});
await ok("the class game still takes them with the Arcade closed, and its run counts", async () => {
    store.docs.set("teacher/" + UID + "/settings/go-1st", Object.assign({}, store.docs.get("teacher/" + UID + "/settings/go-1st") || {}, { st: "lobby", set: "mul", at: 0, on: clock, o: clock, nms: [] })); tick(16e3);
    const g = await hub({ op: "lobby", k }); if (g.lv) { assert.equal(g.lv.k, "game"); const j = await hub({ op: "join", s: B }); assert.equal(j.in, true); } else assert.fail("the class game isn't seen: " + JSON.stringify(store.docs.get("teacher/" + UID + "/settings/go-1st")));
    store.docs.delete("teacher/" + UID + "/settings/go-1st"); tick(20e3);
});
await ok("everyone to the lobby closes every door and Open again puts back what was open before", async () => {
    let r = await hub({ op: "tDoors", per: "1st", all: false }, auth); assert.deepEqual(r, { d: { arc: false, mp: false, wd: false, pk: false, fr: false }, ar: AR, all: true }); r = await hub({ op: "tDoors", per: "1st", all: false }, auth); r = await hub({ op: "tDoors", per: "1st", all: true }, auth); assert.deepEqual(r, { d: { arc: false, mp: true, wd: true, pk: true, fr: false }, ar: "", all: false });
    r = await hub({ op: "tDoors", per: "1st", arc: true }, auth); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: true, fr: false }); await fails(hub({ op: "tDoors", per: "1st" }, auth), "invalid-argument"); await fails(hub({ op: "tDoors", per: "x/../y", arc: true }, auth), "invalid-argument");
});
await ok("from here on this class walks the whole town, where the park and the fair have doors of their own", async () => { const r = await area("all"); assert.equal(r.ar, "all"); await area("all", "5th"); tick(21e3); assert.equal((await hub({ op: "lobby", k })).ar, "all"); });
await ok("the park closes on its own: the rest stays open, its rounds stop after a few minutes, and it goes with the Arcade", async () => {
    const hoop = { g: "hoop", st: 3, bt: 3, q: [["Shot 8.27", 1, 1], ["Shot 8.27", 1, 1], ["Shot 8.28", 1, 1]] }; let r = await hub({ op: "tDoors", per: "1st", pk: false }, auth); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: false, fr: false }); assert.equal(r.all, false); tick(21e3); assert.deepEqual((await hub({ op: "lobby", k })).d, { arc: true, mp: true, wd: true, pk: false, fr: false }); assert.equal((await hub({ op: "lobby", k: k5 })).d.pk, true);
    assert.equal((await hub({ op: "work", s: A, date: DAY0 })).pk, false); assert.ok(!("pk" in (await hub({ op: "work", s: E, date: DAY0 }))), "open says nothing"); r = await hub({ op: "arcade", s: A, runs: [hoop], id: "parkaaaa1", date: DAY0 }); assert.ok(r.xp > 0, "a round that was going still counts");
    tick(L.GRACE_MS + 60e3); r = await hub({ op: "arcade", s: B, runs: [hoop], id: "parkbbbb1", date: DAY0 }); assert.equal(r.xp, 0); r = await hub({ op: "arcade", s: B, runs: [hoop, run], id: "parkbbbb2", date: DAY0 }); assert.ok(r.xp > 0, "the machines still count"); r = await hub({ op: "arcade", s: E, runs: [hoop], id: "parkeeee1", date: DAY0 }); assert.ok(r.xp > 0, "another period's park is open");
    r = await hub({ op: "tDoors", per: "1st", pk: true }, auth); assert.equal(r.d.pk, true); tick(21e3); assert.ok(!("pk" in (await hub({ op: "work", s: A, date: DAY0 }))));
});
await ok("the fair is closed for every class until the teacher opens it, for that period only, and Open again never opens it by itself", async () => {
    const lob = async (key) => { tick(21e3); return (await hub({ op: "lobby", k: key })).d.fr; }, mine = async (sess) => (await hub({ op: "work", s: sess, date: DAY0 })), doors = (d) => hub({ op: "tDoors", per: "1st", ...d }, auth), REC = "hubTeach/" + UID, was = JSON.stringify(store.docs.get(REC) || {});
    assert.equal(await lob(k), false); assert.ok(!("fr" in (await mine(A))), "closed says nothing"); let r = await doors({ fr: true }); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: true, fr: true }); assert.equal(await lob(k), true); assert.equal(await lob(k5), false); assert.equal((await mine(A)).fr, true); assert.ok(!("fr" in (await mine(E))));
    r = await doors({ mp: false }); assert.equal(r.d.fr, true, "another door leaves it alone"); r = await doors({ mp: true });
    for (const q of ["arc", "mp", "wd", "pk"]) await doors({ [q]: false }); r = await doors({ all: true }); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: true, fr: true }, "the others were closed one at a time: the fair is still on");
    r = await doors({ all: false }); assert.deepEqual(r, { d: { arc: false, mp: false, wd: false, pk: false, fr: false }, ar: "all", all: true }, "a class with the whole town stays in its lobby"); r = await doors({ all: false }); assert.deepEqual([r.ar, r.all], ["all", true], "asked twice, it still knows how they were"); r = await doors({ all: true }); assert.equal(r.d.fr, true, "it was open before");
    r = await doors({ fr: false }); assert.equal(r.d.fr, false); await doors({ all: false }); r = await doors({ all: true }); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: true, fr: false }, "it was closed before");
    const cur = store.docs.get(REC); store.docs.set(REC, Object.assign({}, cur, { arcOff: { "1st": true }, mpOff: { "1st": true }, wardOff: { "1st": true }, parkOff: { "1st": true }, doorWas: { "1st": { arc: true, mp: true, wd: true, pk: true } } })); tick(61e3); r = await doors({ all: true }); assert.deepEqual(r.d, { arc: true, mp: true, wd: true, pk: true, fr: false }, "called in before there was a fair");
    assert.equal(L.doorsOf(null, "1st").fr, false); assert.equal(L.doorsOf({ fairOn: "x" }, "1st").fr, false); assert.deepEqual((store.docs.get(REC).fairOn || {}), {}, "nothing is left behind"); void was;
});
await ok("the fair's game counts only for a period whose fair is open, and for a few minutes after it closes", async () => {
    const putt = { g: "bank", st: 3, bt: 3, q: [["8.23", 1, 1], ["8.23", 1, 1], ["8.22", 1, 1]] }, send = async (s, id, runs = [putt]) => (await hub({ op: "arcade", s, runs, id, date: DAY0 })).xp, door = (d) => hub({ op: "tDoors", per: "1st", ...d }, auth);
    tick(L.GRACE_MS + 60e3); assert.equal(await send(A, "fairaaaa1"), 0, "closed, as every fair starts"); await door({ fr: true }); assert.ok((await send(A, "fairaaaa2")) > 0); assert.equal(await send(E, "faireeee1"), 0, "another period's is still closed");
    await door({ fr: false }); assert.ok((await send(A, "fairaaaa3")) > 0, "a game that was going still counts"); tick(L.GRACE_MS + 60e3); assert.equal(await send(A, "fairaaaa4"), 0); assert.ok((await send(B, "fairbbbb1", [putt, { g: "hoop", st: 3, bt: 3, q: [["8.28", 1, 1], ["8.28", 1, 1]] }])) > 0, "the park still counts");
});
await ok("a class starts on the hub's own page: nothing of the 3D is on, and the park's and the fair's games count from the Arcade's list", async () => {
    let r = await area(""); assert.equal(r.ar, ""); await area("", "5th"); tick(L.GRACE_MS + 61e3); assert.equal((await hub({ op: "lobby", k })).ar, ""); assert.equal((await hub({ op: "work", s: A, date: DAY0 })).ar, ""); assert.deepEqual(store.docs.get("hubTeach/" + UID).area, {}, "nothing is left behind"); assert.equal(L.areaOf(null, "1st"), ""); assert.equal(L.areaOf({ area: { "1st": "moon" } }, "1st"), "");
    for (const [i, g] of [["bank", "8.23"], ["hoop", "8.28"]].entries()) assert.ok((await hub({ op: "arcade", s: A, runs: [{ g: g[0], st: 3, bt: 3, q: [[g[1], 1, 1], [g[1], 1, 1]] }], id: "homeaaaa" + i, date: DAY0 })).xp > 0, g[0]);
});
await ok("one area: that place and nothing else, for that period only, whatever the doors say, and a page from before areas is kept out too", async () => {
    const GAME = { arc: run, pk: { g: "hoop", st: 3, bt: 3, q: [["8.28", 1, 1], ["8.28", 1, 1]] }, fr: { g: "bank", st: 3, bt: 3, q: [["8.23", 1, 1], ["8.23", 1, 1]] } }, NONE = { arc: false, mp: false, wd: false, pk: false, fr: false }; let n = 0; const xp = async (s, g) => (await hub({ op: "arcade", s, runs: [GAME[g]], id: "area" + String(++n).padStart(5, "0"), date: DAY0 })).xp;
    await hub({ op: "tDoors", per: "1st", arc: false }, auth); const raw = L.doorsOf(store.docs.get("hubTeach/" + UID), "1st");
    for (const a of L.ONLY) {
        const r = await area(a); assert.equal(r.ar, a); assert.deepEqual(r.d, raw, "the teacher's own switches stay as they were"); tick(L.GRACE_MS + 61e3); const l = await hub({ op: "lobby", k }), w = await hub({ op: "work", s: A, date: DAY0 }); assert.equal(l.ar, a); assert.equal(w.ar, a); assert.deepEqual(l.d, { ...NONE, [a]: true }); assert.equal(w.arc, a === "arc"); assert.equal(w.mp, false); assert.equal(w.wd, false); assert.ok(w.items, "My work is always there");
        for (const g of L.ONLY) assert.equal((await xp(B, g)) > 0, g === a, g + " in a class with only " + a); await fails(hub({ op: "buy", s: A, id: "ti-ninja" }), "failed-precondition"); assert.ok(!(await hub({ op: "board", s: A, date: DAY0 })).off, "the leaderboard goes on");
        assert.equal((await hub({ op: "lobby", k: k5 })).ar, ""); assert.ok((await xp(E, "arc")) > 0);
    }
});
await ok("switched in the middle of class: what was going still counts for a few minutes, then only the new place does", async () => {
    await area("pk"); tick(L.GRACE_MS + 61e3); await area("fr"); tick(21e3); const hoop = { g: "hoop", st: 3, bt: 3, q: [["8.28", 1, 1], ["8.28", 1, 1]] }, send = async (id) => (await hub({ op: "arcade", s: A, runs: [hoop], id, date: DAY0 })).xp; assert.ok((await send("switchaa1")) > 0); tick(L.GRACE_MS + 61e3); assert.equal(await send("switchaa2"), 0);
});
await ok("everyone to the lobby puts the area away and Open again brings it back; picking one while they are called in opens the doors first", async () => {
    await hub({ op: "tDoors", per: "1st", arc: true }, auth); await area("pk"); let r = await hub({ op: "tDoors", per: "1st", all: false }, auth); assert.equal(r.ar, ""); assert.equal(r.all, true); assert.ok(Object.values(r.d).every((x) => !x)); r = await hub({ op: "tDoors", per: "1st", all: true }, auth); assert.equal(r.ar, "pk"); assert.equal(r.d.arc, true); assert.equal(r.all, false);
    await hub({ op: "tDoors", per: "1st", all: false }, auth); r = await area("go"); assert.equal(r.ar, "go"); assert.equal(r.all, false); assert.equal(r.d.arc, true); await fails(area("moon"), "invalid-argument"); await fails(hub({ op: "tDoors", per: "1st", ar: "pk" }), "permission-denied"); r = await area(""); assert.equal(r.ar, "");
});
await ok("live notes light the Join button for that period; the code is only for a signed-in student", async () => {
    store.docs.set("teacher/" + UID + "/games/notes", { status: "open", code: "654321", per: "1st", hb: clock, names: ["Ava R.", "Ben L.", "Cara D."] }); tick(16e3); const l = await hub({ op: "lobby", k }); assert.deepEqual(l.lv, { k: "notes", t: "Live notes" }); assert.ok(!JSON.stringify(l).includes("654321")); assert.equal((await hub({ op: "lobby", k: k5 })).lv, null);
    const g = await hub({ op: "go", s: B }); assert.equal(g.code, "654321"); assert.equal(g.ni, 1); assert.equal(g.nm, "Ben L."); assert.equal((await hub({ op: "go", s: E })).none, 1); await fails(hub({ op: "go", s: "x" }), "unauthenticated"); assert.ok(!JSON.stringify(await hub({ op: "tHub", per: "1st", cls: "8th", date: DAY0 }, auth)).includes("654321"));
});
await ok("Bring the class in reaches that period for three minutes, once a press", async () => {
    await hub({ op: "tBring", per: "1st", k: "notes" }, auth); const b = (await hub({ op: "lobby", k })).b; assert.equal(b.k, "notes"); assert.equal((await hub({ op: "lobby", k: k5 })).b, null); tick(60e3); assert.equal((await hub({ op: "lobby", k })).b.at, b.at); tick(L.BRING_MS); assert.equal((await hub({ op: "lobby", k })).b, null); await fails(hub({ op: "tBring", per: "1st", k: "http://x" }, auth), "invalid-argument");
});
await ok("yesterday's notes left open don't light it", async () => { tick(4 * 3600e3); assert.equal((await hub({ op: "lobby", k })).lv, null); });
await ok("a class asking every 20 seconds reads almost nothing", async () => {
    const r0 = store.reads.n; for (let i = 0; i < 45 * 3; i++) { for (let j = 0; j < 25; j++) { await hub({ op: "lobby", k }); tick(800); } } const used = store.reads.n - r0; console.log("  reads for 25 students over 45 minutes: " + used + " (asked " + 45 * 75 + " times)"); assert.ok(used < 1500, "read " + used);
});
await ok("a wrong or old link gets nothing", async () => { await fails(hub({ op: "lobby", k: "zz" }), "invalid-argument"); const r = await hub({ op: "lobby", k: "a".repeat(k.length) }); assert.equal(r.d, null); });
console.log("1.." + n);

// The bell ringer students start themselves (Dec 23 2026): the real server code (functions-hub/bell.js) with a pretend database.
// Run: node tools/hub/share-scoring.mjs && node tools/hub/bell.test.mjs
import assert from "node:assert/strict";
import { choicesIn, bellItems, markable, bankOf, KEEP_MS } from "../../functions-hub/bell.js"; import * as BS from "../../js/bellScores.js";
import { makeHub } from "../../functions-hub/hub.js"; import { fakeStore, UID, T, seed } from "./fixture.mjs";
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log("ok " + n + " - " + name); };
const DAY = new Date(T).toISOString().slice(0, 10), d0 = new Date(T), mon = new Date(T - ((d0.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10), IDX = Math.round((Date.parse(DAY) - Date.parse(mon)) / 864e5), fails = async (p, code) => { try { await p; } catch (e) { assert.equal(e.code, code); return; } assert.fail("should have been refused"); };
const PS = [{ q: "What is √49?", a: "7", std: "8.2", bankId: "b1" }, { q: "Is √50 rational or irrational?", a: "Irrational", std: "8.1", bankId: "8.1-01" }, { q: "Which is bigger?   A) 1/2   B) 3/4", a: "3/4", std: "7.1" }, { q: "Explain how you know a square root is irrational.", a: "Because its decimal never ends and never repeats, so it can't be a fraction", std: "8.1" }];
const wk = (ps, strip) => ({ id: "w1", monday: mon, classes: { "8th": { days: [0, 1, 2, 3, 4].map((i) => ({ agendaLine: "Day " + i, problems: i === IDX ? ps.map((p) => (strip ? { q: p.q } : p)) : [] })) } } });

await ok("choices printed in the question become choices, and nothing else is cut", () => {
    assert.deepEqual(choicesIn("Which is it?   A) one   B) two   C) three"), { q: "Which is it?", ch: ["one", "two", "three"] }); assert.deepEqual(choicesIn("Plan A) or not"), { q: "Plan A) or not", ch: [] });
    for (const a of ["7", "x = 3", "(2, −5)", "2x + 6", "9 cm", "Irrational", "1.2 × 10⁵"]) assert.ok(markable(a), a); for (const a of ["", "Because it never ends or repeats", "The slope is the same as before"]) assert.ok(!markable(a), a);
    assert.deepEqual(["8.5", "AL 7.2b", "Alg I.6", "Alg II.3", "Geo.5", "X.1", ""].map(bankOf), ["g8", "g7", "alg1", "alg2", "geo", "", ""]);
});
await ok("only posted problems are asked, with the teacher's answer; one with no answer or not posted never is", () => {
    const items = bellItems({ problems: [{ q: "What is √49?" }, { q: "Not in the plan" }, { q: "No key" }] }, { problems: PS.concat([{ q: "No key", a: "" }, { q: "Private", a: "1" }]) }, BS.stdOf); assert.deepEqual(items.map((x) => x.q), ["What is √49?"]); assert.ok(!items[0].id.includes("b1"));
});

let clock = T; const tick = (ms) => { clock += ms; }, store = fakeStore(JSON.parse(JSON.stringify(seed))), hub = makeHub(store, { now: () => clock, approved: async () => true }), auth = { uid: UID, token: { email: "teacher@x.org", email_verified: true } }, at = "teacher/" + UID;
store.docs.set("pub/" + UID, { weeks: [{ id: "w1", monday: mon }] }); store.docs.set("pub/" + UID + "/weeks/w1", wk(PS, true)); store.docs.set(at + "/weekfiles/w1", { json: JSON.stringify(wk(PS)), at: T });
const links = (await hub({ op: "tLinks", pers: [["1st", "8th", ""], ["5th", "8th", ""]] }, auth)).links, k = links["1st"], inn = async (nm, code, l = k) => (await hub({ op: "enter", k: l, nm, code, again: code })).s;
const A = await inn("Ava R.", "2580"), B = await inn("Ben L.", "1357"), C = await inn("Cara D.", "8642"), E = await inn("Eve H.", "4826", links["5th"]), work = (s) => hub({ op: "work", s, date: DAY }), open = (s) => hub({ op: "bell", s, date: DAY }), say = (s, id, y) => hub({ op: "bellAns", s, id, y, date: DAY });

await ok("off until the teacher turns it on, for that period only", async () => {
    assert.equal((await work(A)).bl, null); assert.deepEqual(await open(A), { off: true }); assert.equal((await hub({ op: "lobby", k, date: DAY })).bl, false); await fails(hub({ op: "tBell", per: "1st", on: true }), "permission-denied"); await fails(hub({ op: "tBell", per: "1st" }, auth), "invalid-argument");
    assert.deepEqual(await hub({ op: "tBell", per: "1st", on: true, date: DAY }, auth), { on: true, x: false }); tick(11e3); assert.equal((await hub({ op: "lobby", k, date: DAY })).bl, true); assert.deepEqual((await work(A)).bl, { n: 4, done: 0, first: 0, of: 3 }); assert.equal((await work(E)).bl, null); assert.deepEqual(await open(E), { off: true });
});
let ids = [];
await ok("the page gets the questions and choices, and no answer, standard or bank id", async () => {
    const r = await open(A), t = JSON.stringify(r); ids = r.items.map((x) => x.id); assert.deepEqual(r.items.map((x) => [x.n, x.ch.length, x.own]), [[1, 0, false], [2, 2, false], [3, 2, false], [4, 0, true]]); assert.equal(r.items[2].q, "Which is bigger?"); assert.ok(r.items[1].ch.includes("Irrational"));
    for (const w of ["std", "bankId", "8.1-01", '"a"', "never ends"]) assert.ok(!t.includes(w), w); assert.ok(r.items.every((x) => x.m === null));
});
await ok("two tries; the first is the score; a finished one can't be changed", async () => {
    let r = await say(A, ids[0], "8"); assert.deepEqual([r.ok, r.m, r.left], [false, [0, 1, 0], 1]); assert.equal(Object.keys(r).length, 3); r = await say(A, ids[0], " 7 "); assert.deepEqual([r.ok, r.m, r.left], [true, [0, 2, 1], 0]); r = await say(A, ids[0], "9"); assert.deepEqual(r.m, [0, 2, 1]);
    r = await say(B, ids[0], "7"); assert.deepEqual(r.m, [1, 1, 1]); await say(B, ids[1], "Rational"); r = await say(B, ids[1], "Rational"); assert.deepEqual([r.ok, r.left], [false, 0]); assert.ok(!JSON.stringify(r).includes("Irr"));
    await fails(say(A, ids[1], ""), "invalid-argument"); await fails(say(A, "zz", "1"), "invalid-argument"); await fails(say("nope", ids[1], "1"), "unauthenticated"); assert.deepEqual(await say(A, "0123456789", "1"), { new: true }); assert.deepEqual((await open(A)).items.map((x) => x.m), [[0, 2, 1], null, null, null]);
});
await ok("one on paper is done when they say so, and is never scored", async () => { const r = await say(A, ids[3], ""); assert.equal(r.ok, true); assert.deepEqual((await work(A)).bl, { n: 4, done: 2, first: 0, of: 3 }); });
await ok("the teacher's card: who is done, who isn't, and how each problem went", async () => {
    tick(6e3); const c = (await hub({ op: "tHub", per: "1st", cls: "8th", date: DAY, who: true }, auth)).bl; assert.deepEqual([c.on, c.x, c.n, c.fin, c.going, c.of], [true, false, 4, 0, 2, 3]); assert.deepEqual(c.not, ["Ava R.", "Ben L.", "Cara D."]); assert.deepEqual(c.ps[0], { n: 1, own: false, right: 1, of: 2 });
    assert.deepEqual((await hub({ op: "tHub", per: "5th", cls: "8th", date: DAY }, auth)).bl, { on: false, x: false, n: 4 });
});
const setPath = at + "/data/i_" + BS.setId(DAY, "1st");
await ok("nothing goes to Class Data early; when everyone is done it does, once, with first tries only", async () => {
    assert.ok(!store.docs.has(setPath)); for (const [s, l] of [[A, [1, 2]], [B, [2, 3]], [C, [0, 1, 2, 3]]]) for (const i of l) await say(s, ids[i], ["7", "Irrational", "3/4", ""][i]);
    const s = store.docs.get(setPath); assert.equal(s.kind, "bell"); assert.deepEqual(s.istd, ["8.2", "8.1", "7.1"]); assert.deepEqual(s.pk, ["b1", "8.1-01", "Which is bigger? A) 1/2 B) 3/4"]); assert.equal(s.rows.length, 3); const v = Object.fromEntries(s.rows.map((r) => [r.s, r.v])); assert.deepEqual(Object.values(v), [[0, 1, 1], [1, 0, 1], [1, 1, 1]]);
    const ix = store.docs.get(at + "/data/index").imports.filter((m) => m.id === s.id); assert.equal(ix.length, 1); assert.equal(ix[0].n, 3); assert.equal((await hub({ op: "tHub", per: "1st", cls: "8th", date: DAY }, auth)).bl.fin <= 3, true);
});
await ok("live notes the same day joins the same set, and its marks don't change these", () => {
    const s = store.docs.get(setPath), b = Object.assign({}, s, { rows: s.rows.map((r) => ({ s: r.s, v: r.v.map(() => 1) })) }), m = BS.mergeBell(s, b); assert.deepEqual(m.rows, s.rows); assert.equal(m.items.length, 3);
});
await ok("time's up closes it on open pages and stops answers; open again carries on where they were; the next day it is open", async () => {
    await hub({ op: "tBell", per: "1st", x: true, date: DAY }, auth); tick(11e3); assert.equal((await hub({ op: "lobby", k, date: DAY })).bl, false); assert.deepEqual(await say(A, ids[1], "x"), { off: true }); assert.equal((await work(A)).bl, null);
    const next = new Date(Date.parse(DAY) + 864e5).toISOString().slice(0, 10); assert.equal((await hub({ op: "lobby", k, date: next })).bl, true); await hub({ op: "tBell", per: "1st", x: false, date: DAY }, auth); tick(11e3); assert.equal((await work(A)).bl.done, 4);
});
await ok("someone who never finishes still counts: ten quiet minutes and a look, or the next day", async () => {
    const st = fakeStore(JSON.parse(JSON.stringify(seed))); for (const p of ["pub/" + UID, "pub/" + UID + "/weeks/w1", at + "/weekfiles/w1"]) st.docs.set(p, store.docs.get(p)); const h = makeHub(st, { now: () => clock, approved: async () => true }), l = (await h({ op: "tLinks", pers: [["1st", "8th", ""]] }, auth)).links["1st"], s = (await h({ op: "enter", k: l, nm: "Ava R.", code: "2580", again: "2580" })).s;
    await h({ op: "tBell", per: "1st", on: true, date: DAY }, auth); await h({ op: "bellAns", s, id: ids[0], y: "7", date: DAY }); await h({ op: "tHub", per: "1st", cls: "8th", date: DAY }, auth); assert.ok(!st.docs.has(setPath)); tick(KEEP_MS + 6e3); await h({ op: "tHub", per: "1st", cls: "8th", date: DAY }, auth); assert.deepEqual(st.docs.get(setPath).rows[0].v, [1, null, null].slice(0, 3));
    st.docs.set(setPath, { removed: true }); await h({ op: "bellAns", s, id: ids[1], y: "Rational", date: DAY }); tick(KEEP_MS + 6e3); await h({ op: "tHub", per: "1st", cls: "8th", date: DAY }, auth); assert.deepEqual(st.docs.get(setPath), { removed: true });
});
await ok("a class of 28 together: one save an answer, none lost", async () => {
    const st = fakeStore(JSON.parse(JSON.stringify(seed))), names = Array.from({ length: 28 }, (_, i) => "Kid" + String.fromCharCode(65 + (i % 26)) + (i > 25 ? "x" : "") + " " + String.fromCharCode(65 + (i % 26)) + "."); st.docs.set(at + "/rosters/all", { periods: { "1st": names } }); for (const p of ["pub/" + UID, "pub/" + UID + "/weeks/w1", at + "/weekfiles/w1"]) st.docs.set(p, store.docs.get(p));
    const h = makeHub(st, { now: () => clock, approved: async () => true }), l = (await h({ op: "tLinks", pers: [["1st", "8th", ""]] }, auth)).links["1st"]; await h({ op: "tBell", per: "1st", on: true, date: DAY }, auth); const list = (await h({ op: "names", k: l })).names.map((q) => q.nm || q), ss = []; for (const nm of list) ss.push((await h({ op: "enter", k: l, nm, code: "2580", again: "2580" })).s);
    for (let i = 0; i < 4; i++) await Promise.all(ss.map((s) => h({ op: "bellAns", s, id: ids[i], y: ["7", "Irrational", "3/4", ""][i], date: DAY }))); const set = st.docs.get(setPath); assert.equal(set.rows.length, list.length); assert.ok(set.rows.every((r) => r.v.every((x) => x === 1))); assert.equal(list.length, 28);
});
console.log("1.." + n);

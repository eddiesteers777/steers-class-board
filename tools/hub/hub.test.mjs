// Student hub: the rules (functions-hub/core.js) and every server call (functions-hub/hub.js) with a pretend database.
// node tools/hub/hub.test.mjs
import assert from "node:assert/strict";
import * as K from "../../functions-hub/core.js";
import { makeHub, HubError } from "../../functions-hub/hub.js";
import { shortNames } from "../../js/vaultCore.js";
import { kidKey, perKey } from "../../js/profileCore.js";
import * as C from "../../js/assignCore.js";

let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };

/* ---------- copies match the site's own files ---------- */
const ROSTERS = [
    ["Ava Robinson", "Ava Rogers", "Ben Lee", "Carlos Diaz", "Mia", "Zoe Ann Smith", "Ava Robinson"],
    ["Smith, John", "Smith, Jane", "Li Na", "Ana-Maria O'Neil", "  Ryan   West "],
];
ROSTERS.forEach((r) => assert.deepEqual(K.shortNames(r), shortNames(r)));
ok("shortNames is the same as js/vaultCore.js");
["Ava R.", "ana-maria o.", "Zoë  B.", "J. P. Smith 2", "!!"].forEach((s) => assert.equal(K.kidKey(s), kidKey(s)));
["1st", "6th", "a/b", "", "Period 4"].forEach((s) => assert.equal(K.perKey(s), perKey(s)));
ok("kidKey and perKey are the same as js/profileCore.js");

// practice progress: the same as the teacher's Complete column (assignCore practiceScore with the right/wrong marks)
const pub = { opts: { need: 3, tries: 2, cap: 0, penalty: 0 }, skills: [{ need: 3, w: 1, pool: [{ q: "a" }, { q: "b", ch: ["1", "2"] }, { q: "c" }] }, { w: 2, pool: [{ q: "x" }, { q: "y" }] }] };
const logs = [
    [],
    [{ k: 0, i: 0, o: 1 }, { k: 0, i: 2, o: 0 }, { k: 0, i: 2, o: 1 }],
    [{ k: 0, i: 1, o: 0 }, { k: 0, i: 0, o: 1 }, { k: 1, i: 0, o: 3 }, { k: 1, i: 1, o: 1 }, { k: 1, i: 0, o: 1 }, { k: 1, i: 1, o: 1 }],
    [{ k: 0, i: 0, o: 1 }, { k: 0, i: 2, o: 1 }, { k: 0, i: 0, o: 1 }, { k: 0, i: 2, o: 1 }, { k: 1, i: 0, o: 0 }],
];
for (const pen of [0, 1]) for (const cap of [0, 2]) {
    const p = JSON.parse(JSON.stringify(pub)); p.opts.penalty = pen; p.opts.cap = cap;
    logs.forEach((lg) => assert.ok(Math.abs(K.practiceDone(p, lg) - C.practiceScore(p.skills, lg, p.opts, null, null).complete) < 1e-9, JSON.stringify([pen, cap, lg])));
}
ok("practice progress is the same as js/assignCore.js practiceScore");

/* ---------- codes and lockout ---------- */
["0000", "7777", "1234", "4321", "0123", "6789", "9876", "123", "12345", "12a4", ""].forEach((c) => assert.equal(K.weakCode(c), true, c));
["1357", "2580", "0412", "9021", "1123"].forEach((c) => assert.equal(K.weakCode(c), false, c));
ok("weak codes are refused, others are fine");
const T = 1_800_000_000_000;
assert.equal(K.lockAfter(4, T), 0); assert.equal(K.lockAfter(5, T), T + 60e3); assert.equal(K.lockAfter(6, T), 0);
assert.equal(K.lockAfter(10, T), T + 5 * 60e3); assert.equal(K.lockAfter(14, T), 0); assert.equal(K.lockAfter(15, T), T + 15 * 60e3);
assert.equal(K.lockAfter(19, T), 0); assert.equal(K.lockAfter(20, T), -1); assert.equal(K.lockAfter(21, T), -1);
assert.equal(K.failsNow({ fails: 3, failAt: T - 25 * 3600e3 }, T), 0); assert.equal(K.failsNow({ fails: 3, failAt: T - 3600e3 }, T), 3);
assert.equal(K.failsNow({ fails: 15, failAt: T - 90 * 864e5, lock: -1 }, T), 15);
assert.match(K.lockWords(T + 15 * 60e3, T), /15 minutes/); assert.match(K.lockWords(T + 3600e3, T), /1 hour/); assert.match(K.lockWords(-1, T), /reset/);
ok("5 wrong tries: 15 minutes, 10: an hour, 15: until the teacher resets; old misses are forgotten after a day");

import { fakeStore, UID, seed } from "./fixture.mjs";
let clock = T;
const store = fakeStore(seed);
const hub = makeHub(store, { now: () => clock, approved: async (t) => t.email === "teacher@x.org" || t.email === "other@school.org" });
const fails = async (p, code, re) => { try { await p; } catch (e) { assert.ok(e instanceof HubError, String(e)); assert.equal(e.code, code); if (re) assert.match(e.message, re); return e; } assert.fail("should have failed with " + code); };
const teacher = { uid: UID, token: { email: "teacher@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };

/* ---------- the teacher makes the links ---------- */
await fails(hub({ op: "tLinks", pers: [["1st", "8th"]] }, null), "permission-denied");
await fails(hub({ op: "tLinks", pers: [["1st", "8th"]] }, { uid: "guest123456", token: { firebase: { sign_in_provider: "anonymous" } } }), "permission-denied");
await fails(hub({ op: "tLinks", pers: [["1st", "8th"]] }, { uid: "stranger12345", token: { email: "x@y.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } }), "permission-denied");
const L1 = await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher);
assert.ok(K.okLink(L1.links["1st"]) && K.okLink(L1.links["5th"]) && L1.links["1st"] !== L1.links["5th"]);
const L2 = await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher);
assert.deepEqual(L2.links, L1.links);
assert.deepEqual(store.docs.get("teacher/" + UID + "/settings/hubLinks").links, L1.links);
ok("only the signed-in teacher makes links; one per period, and they stay the same");
const link = L1.links["1st"];

/* ---------- a student signs in for the first time ---------- */
await fails(hub({ op: "names", k: "nope" }), "invalid-argument");
await fails(hub({ op: "names", k: "a".repeat(24) }), "not-found", /turned off/);
const N = await hub({ op: "names", k: link });
assert.deepEqual(N, { per: "1st", cls: "8th", lb: "", uid: UID, names: ["Ava R.", "Ben L.", "Cara D."] });
ok("the link shows only that period's names (first name and last initial)");
await fails(hub({ op: "who", k: link, nm: "Zed Q." }), "not-found");
assert.deepEqual(await hub({ op: "who", k: link, nm: "Ava R." }), { state: "new" });
assert.deepEqual(await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580" }), { need: "new" });
assert.deepEqual(await hub({ op: "enter", k: link, nm: "Ava R.", code: "1234", again: "1234" }), { bad: "weak" });
assert.deepEqual(await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580", again: "2581" }), { bad: "match" });
await fails(hub({ op: "enter", k: link, nm: "Ava R.", code: "25a0", again: "25a0" }), "invalid-argument");
const first = await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580", again: "2580" });
assert.ok(K.okSess(first.s) && first.made && first.nm === "Ava R." && first.cls === "8th");
const kd = store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ava R."));
assert.ok(kd.h && kd.s && kd.h.length === 64 && !JSON.stringify(kd).includes("2580"));
assert.ok([...store.docs.keys()].some((k) => k.startsWith("hubSess/")) && ![...store.docs.keys()].some((k) => k.includes(first.s)));
ok("first time: the code is typed twice, easy codes are refused, and only a salted hash is kept");

/* ---------- her work ---------- */
const W = await hub({ op: "work", s: first.s });
assert.equal(W.nm, "Ava R."); assert.deepEqual(W.items.map((x) => x.code), ["111111", "222222"]);
const [pr, ts] = W.items;
assert.equal(pr.st, "go"); assert.equal(pr.pct, 0.5); assert.equal(pr.ty, "Practice");
assert.equal(ts.st, "done"); assert.equal(ts.g, 0.5); assert.equal(ts.ty, "Test");
assert.equal(W.me.xp, 340); assert.equal(W.me.lk.length, 30); assert.deepEqual(W.me.b, ["lock1", "comeback"]);
assert.equal(W.me.t["8.16"].m, "2026-12-10"); assert.equal(W.me.t["8.16"].w, undefined); assert.equal(W.me.fl.mul.h.length, 4);
assert.ok(!JSON.stringify(W.me).includes("Cara") && !JSON.stringify(W.me).includes("999"));
ok("her own game stats come with it (character, XP, coins, topics, Fact Blitz), nobody else's");
ok("her list: open assignments she is on (not closed, drafts, other apps or someone else's), practice progress, a released test score");
const Wb = await (async () => { const s = (await hub({ op: "enter", k: link, nm: "Ben L.", code: "1357", again: "1357" })).s; return hub({ op: "work", s }); })();
assert.deepEqual(Wb.items.map((x) => [x.code, x.st]), [["222222", "go"], ["333333", "new"], ["111111", "done"]]);
assert.equal(Wb.me, null);
assert.equal(Wb.items[0].n, 1); assert.equal(Wb.items[0].of, 2); assert.equal(Wb.items[0].g, undefined);
ok("Ben sees his one-student assignment, a test in progress (1 of 2) and no score until it is turned in and released");

/* ---------- My path (Dec 16 preview): only while the teacher sends steps, only their own, cleaned ---------- */
assert.equal(W.path, null); assert.equal(Wb.path, null);
await store.set("teacher/" + UID + "/hubPaths/" + perKey("1st"), { at: 1, kids: {
    "Ben L.": { paused: false, steps: [{ k: "back", code: "8.3", name: "Exponents", lv: [1, 2, 9], for: "8.5", c: "333333", state: "notyet", latest: 0.2, why: "Missed the last two" }, { k: "practice", code: "8.5", name: "Scientific notation", lv: [1, 2], state: "developing" }, { k: "bogus", code: "x" }], done: [{ k: "floor", code: "", name: "Multiplication facts", lv: [1], st: "done" }] },
    "Ava R.": { paused: true, steps: [{ k: "practice", code: "8.1", name: "Real numbers" }] },
    "Cara D.": { paused: false, steps: [{ k: "first", code: "8.9", name: "Slope", lv: [2], c: "999999" }], done: [] } } });
clock += 31e3;
const Pb = (await hub({ op: "work", s: (await hub({ op: "enter", k: link, nm: "Ben L.", code: "1357" })).s })).path;
assert.deepEqual(Pb.steps.map((x) => x.k), ["back", "practice"]);
assert.deepEqual(Pb.steps[0], { k: "back", code: "8.3", name: "Exponents", lv: [1, 2], for: "8.5", c: "333333", st: "new" });
assert.deepEqual(Pb.done, [{ k: "floor", code: "", name: "Multiplication facts" }]);
assert.ok(!/notyet|developing|latest|Missed/.test(JSON.stringify(Pb)));
assert.deepEqual((await hub({ op: "work", s: first.s })).path, { paused: true, steps: [], done: [] });
ok("My path: their own steps only, no states or scores, the step on the hub carries its code and progress, paused shows nothing");

/* ---------- wrong tries and lockout ---------- */
for (let i = 1; i <= 4; i++) assert.deepEqual(await hub({ op: "enter", k: link, nm: "Ava R.", code: "1111" }), { bad: "wrong", left: 5 - i });
const lk = await hub({ op: "enter", k: link, nm: "Ava R.", code: "1111" });
assert.match(lk.locked, /1 minute\./); assert.equal(lk.until, clock + 60e3);
assert.match((await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580" })).locked, /Try again/);
const wl = await hub({ op: "who", k: link, nm: "Ava R." });
assert.equal(wl.state, "locked"); assert.equal(wl.until, clock + 60e3);
clock += 61e3;
const again = await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580" });
assert.ok(again.s && !again.made);
assert.equal(store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ava R.")).fails, 0);
ok("5 wrong tries lock her name for 1 minute (even the right code waits); the right code after that clears it");
for (let i = 0; i <= 20; i++) { await hub({ op: "enter", k: link, nm: "Cara D.", code: i ? "1111" : "9021", again: i ? undefined : "9021" }); if (i % 5 === 0) clock += 2 * 3600e3; }
assert.match((await hub({ op: "enter", k: link, nm: "Cara D.", code: "9021" })).locked, /Ask your teacher/);
ok("20 wrong tries in a day lock the name until the teacher resets it");

/* ---------- the teacher's page ---------- */
const TK = await hub({ op: "tKids", per: "1st" }, teacher);
assert.deepEqual(TK.kids.map((k) => [k.nm, k.set, k.lock !== 0]), [["Ava R.", true, false], ["Ben L.", true, false], ["Cara D.", true, true]]);
assert.ok(TK.kids[0].lastAt > 0 && TK.kids[0].setAt > 0);
assert.ok(!JSON.stringify(TK).match(/"h"|"s":/));
ok("the teacher sees who has a code, when they last came and who is locked, never the code");
const TW = await hub({ op: "tWork", per: "1st", nm: "Ava R." }, teacher);
assert.deepEqual(TW.items.map((x) => x.code), ["111111", "222222"]);
for (let i = 1; i <= 5; i++) await hub({ op: "enter", k: link, nm: "Ben L.", code: "1111" });
assert.equal((await hub({ op: "who", k: link, nm: "Ben L." })).state, "locked");
await hub({ op: "tUnlock", per: "1st", nm: "Ben L." }, teacher);
assert.deepEqual(await hub({ op: "who", k: link, nm: "Ben L." }), { state: "code" });
assert.equal(store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ben L.")).fails, 0);
assert.ok((await hub({ op: "enter", k: link, nm: "Ben L.", code: "1357" })).s);
await fails(hub({ op: "tUnlock", per: "1st", nm: "Nobody" }, teacher), "not-found");
await fails(hub({ op: "tUnlock", per: "1st", nm: "Ben L." }, null), "permission-denied");
ok("Unlock lets Ben try again right away and keeps his code");
await hub({ op: "tReset", per: "1st", nm: "Cara D." }, teacher);
assert.deepEqual(await hub({ op: "who", k: link, nm: "Cara D." }), { state: "new" });
assert.ok((await hub({ op: "enter", k: link, nm: "Cara D.", code: "8642", again: "8642" })).s);
await hub({ op: "tReset", per: "1st", nm: "Ava R." }, teacher);
await fails(hub({ op: "work", s: first.s }), "unauthenticated", /reset/);
await fails(hub({ op: "work", s: again.s }), "unauthenticated");
await fails(hub({ op: "tReset", per: "1st", nm: "Nobody" }, teacher), "not-found");
ok("Reset unlocks the name, signs out every Chromebook she was on, and she makes a new code");

/* ---------- a new link turns the old one off; another teacher can't touch these ---------- */
const other = { uid: "otherTeacher99", token: { email: "other@school.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
assert.deepEqual((await hub({ op: "tKids", per: "1st" }, other)).kids, []);
const L3 = await hub({ op: "tNew", per: "1st", cls: "8th" }, teacher);
assert.notEqual(L3.links["1st"], link); assert.equal(L3.links["5th"], L1.links["5th"]);
assert.deepEqual(store.docs.get("teacher/" + UID + "/settings/hubLinks").links, L3.links);
await fails(hub({ op: "names", k: link }), "not-found");
assert.equal((await hub({ op: "names", k: L3.links["1st"] })).per, "1st");
ok("a new link turns the old one off; another teacher sees none of these students");

/* ---------- sessions ---------- */
const s5 = (await hub({ op: "enter", k: L1.links["5th"], nm: "Eve H.", code: "4826", again: "4826" })).s;
assert.deepEqual((await hub({ op: "work", s: s5 })).items.map((x) => x.code), ["222222"]);
await hub({ op: "out", s: s5 });
await fails(hub({ op: "work", s: s5 }), "unauthenticated");
const s6 = (await hub({ op: "enter", k: L1.links["5th"], nm: "Eve H.", code: "4826" })).s;
clock += 31 * 864e5;
await fails(hub({ op: "work", s: s6 }), "unauthenticated");
await fails(hub({ op: "work", s: "short" }), "unauthenticated");
await fails(hub({ op: "drop" }), "invalid-argument"); await fails(hub({ op: "constructor" }), "invalid-argument"); await fails(hub(null), "invalid-argument");
ok("Not you? signs that Chromebook out; a sign-in lasts 30 days; unknown requests are refused");

/* ---------- her page's look ---------- */
const L1st = L3.links["1st"];
const sA = (await hub({ op: "enter", k: L1st, nm: "Ava R.", code: "2468", again: "2468" })).s;
const sC = (await hub({ op: "enter", k: L1st, nm: "Cara D.", code: "8642" })).s;
assert.ok(sA && sC);
assert.equal((await hub({ op: "work", s: sA })).style, null);
const look = { v: 1, pre: "space", th: "ocean", bg: "ph-lake", fx: "snow", fxn: 3, card: "glass", acc: "sky",
    stk: [{ t: "e", v: "🚀", x: 12.34, y: 80, s: 1.25, r: 10.6 }, { t: "m", v: "π", x: 50, y: 50, s: 1, r: 0 }, { t: "w", v: "Level up", x: 70, y: 20, s: 2, r: -5 }] };
const SA = await hub({ op: "style", s: sA, style: look });
assert.deepEqual(SA, { ok: true, style: { v: 1, pre: "space", th: "ocean", bg: "ph-lake", fx: "snow", fxn: 3, card: "glass", acc: "sky",
    stk: [{ t: "e", v: "🚀", x: 12.3, y: 80, s: 1.3, r: 11 }, { t: "m", v: "π", x: 50, y: 50, s: 1, r: 0 }, { t: "w", v: "Level up", x: 70, y: 20, s: 2, r: -5 }] } });
const kA = store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ava R."));
assert.deepEqual(kA.st, SA.style); assert.equal(kA.stAt, clock); assert.ok(kA.h && kA.s && kA.nm === "Ava R.");
const WA = await hub({ op: "work", s: sA });
assert.deepEqual(WA.style, SA.style); assert.equal(WA.me.xp, 340); assert.deepEqual(WA.items.map((x) => x.code), ["111111", "222222"]);
ok("she saves how her page looks (on her own code doc, nothing else changed) and her work comes back with it");

const junk = await hub({ op: "style", s: sA, style: { v: 9, pre: "<b>", th: "Navy Blue", bg: "my-x", fx: "x".repeat(40), fxn: 7, card: "gold", acc: "red", extra: "drop me",
    stk: [{ t: "w", v: "You stink" }, { t: "e", v: "<script>alert(1)</script>" }, { t: "e", v: "a\u0007" }, { t: "e", v: "" }, { t: "e", v: "x".repeat(25) }, { t: "z", v: "★" }, "nope",
        { t: "m", v: "x²", x: -20, y: 400, s: 9, r: -100 }, { t: "e", v: "⭐", x: NaN, y: Infinity, s: "big", r: 44.6 },
        ...Array.from({ length: 20 }, (_, i) => ({ t: "e", v: "🔥", x: i, y: i, s: 1, r: 0 }))] } });
const J = junk.style;
assert.deepEqual([J.v, J.pre, J.th, J.bg, J.fx, J.fxn, J.card, J.acc], [1, "", "navy", "", "none", 2, "white", "amber"]);
assert.equal(J.extra, undefined); assert.equal(J.stk.length, 12);
assert.deepEqual(J.stk[0], { t: "m", v: "x²", x: 0, y: 100, s: 2.5, r: -45 });
assert.deepEqual(J.stk[1], { t: "e", v: "⭐", x: 50, y: 50, s: 1, r: 45 });
assert.ok(J.stk.slice(2).every((k) => k.v === "🔥"));
assert.ok(!JSON.stringify(J).match(/script|stink|my-x/));
assert.equal(K.cleanStyle({ bg: "pd-3" }).bg, "pd-3"); assert.equal(K.cleanStyle({ bg: "my-photo" }).bg, "");
[null, undefined, "x", 5, [], [1]].forEach((v) => assert.equal(K.cleanStyle(v), null));
const big = K.cleanStyle({ pre: "a".repeat(32), th: "b".repeat(32), bg: "ph-" + "c".repeat(29), fx: "d".repeat(32), stk: Array.from({ length: 12 }, () => ({ t: "e", v: "👩‍👩‍👧‍👦".repeat(3), x: 33.3, y: 66.6, s: 1.1, r: -45 })) });
assert.equal(big.stk.length, 12); assert.ok(Buffer.byteLength(JSON.stringify(big)) < 2500, String(Buffer.byteLength(JSON.stringify(big))));
assert.ok(Buffer.byteLength(JSON.stringify(J)) < 2500);
ok("junk is cleaned: bad ids blanked, her teacher's own pictures refused, unknown words and tags dropped, 12 stickers at most, numbers kept in range, under 2,500 bytes");

await fails(hub({ op: "style", s: sA, style: "pink" }), "invalid-argument");
await fails(hub({ op: "style", s: sA, style: [1] }), "invalid-argument");
await fails(hub({ op: "style", s: "short", style: look }), "unauthenticated");
await fails(hub({ op: "style", s: "a".repeat(40), style: look }), "unauthenticated");
const sOut = (await hub({ op: "enter", k: L1st, nm: "Ben L.", code: "1357" })).s;
await hub({ op: "out", s: sOut });
await fails(hub({ op: "style", s: sOut, style: look }), "unauthenticated");
assert.equal(store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ben L.")).st ?? null, null);
ok("a style needs a real sign-in and an object; a signed-out Chromebook can't save one");

await hub({ op: "style", s: sA, style: look });
const WC = await hub({ op: "work", s: sC });
assert.equal(WC.style, null); assert.equal(WC.nm, "Cara D.");
assert.equal(store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Cara D.")).st ?? null, null);
await hub({ op: "style", s: sC, style: { th: "forest" } });
assert.equal((await hub({ op: "work", s: sC })).style.th, "forest");
assert.equal((await hub({ op: "work", s: sA })).style.th, "ocean");
ok("Cara never gets Ava's look, and her own look doesn't touch Ava's");

assert.deepEqual(await hub({ op: "style", s: sA, style: null }), { ok: true, style: null });
assert.equal((await hub({ op: "work", s: sA })).style, null);
assert.ok(store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ava R.")).h);
ok("style null clears her look and keeps her code");

// a teacher reset gives Cara a new code but keeps her page look
await hub({ op: "tReset", per: "1st", nm: "Cara D." }, teacher);
const cDoc = store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Cara D."));
assert.equal(cDoc.st.th, "forest"); assert.ok(!cDoc.h);
ok("a teacher reset clears the code but keeps the kid's look");

/* ---------- their character (Dec 16): the look op ---------- */
import * as Buddy from "../../js/buddy.js";
assert.deepEqual(K.LOOK_PARTS.map(([k, n, need]) => [k, n, Array.from({ length: n }, (_, i) => need[i] || null)]),
    Buddy.PARTS.map(([k, , list]) => [k, list.length, list.map((x) => x[1] || null)]));
ok("the server's list of pieces and what each takes is the same as js/buddy.js");
let seedN = 7; const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
for (let i = 0; i < 400; i++) {
    const str = Buddy.PARTS.map(([k, , list]) => k + Math.floor(rnd() * (list.length + 2)).toString(36)).join("").slice(0, Math.floor(rnd() * 3) ? 30 : 12);
    const me = { xp: Math.floor(rnd() * 700), lv: Math.floor(rnd() * 4), b: ["lock5", "steady", "eq", "lock1"].filter(() => rnd() < 0.3) };
    assert.equal(K.cleanLookFor(str, me), Buddy.cleanLook(str, me), str + " " + JSON.stringify(me));
}
assert.deepEqual(K.lookMe({ xp: 340, b: ["lock1"], t: { a: { m: "x" }, b: {}, c: { m: "" } } }), { xp: 340, lv: 1, b: ["lock1"] });
ok("the server takes unearned pieces off a look the same way the Remote does");

const profPath = "teacher/" + UID + "/profiles/1st";
const avaBefore = JSON.parse(JSON.stringify(store.docs.get(profPath).kids["ava-r"]));
const want = "s2h3c9e1m1t5ua b2v0f0w3a6k1g4x4".replace(" ", "");
const r1 = await hub({ op: "look", s: sA, lk: want });
assert.equal(r1.ok, true);
assert.equal(r1.lk, "s2h3c9e1m1t5u0b2v0f0w3a0k1g0x0");   // Gold top (level 3), Crown, Star shades and Anchor wings aren't hers yet
const avaAfter = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaAfter.lk, r1.lk);
assert.deepEqual(Object.assign({}, avaAfter, { lk: avaBefore.lk }), avaBefore);
assert.equal(store.docs.get(profPath).kids["cara-d"].xp, 999);
assert.equal((await hub({ op: "work", s: sA })).me.lk, r1.lk);
ok("Ava saves her character: only the pieces she earned, only her .lk changes, and her page shows it right away");

const sBen = (await hub({ op: "enter", k: L1st, nm: "Ben L.", code: "1357" })).s;
const rB = await hub({ op: "look", s: sBen, lk: "s5h9c9a5" });
assert.equal(rB.lk, "s5h9c0e0m0t0u0b0v0f0w0a0k0g0x0");
const benRec = store.docs.get(profPath).kids["ben-l"];
assert.equal(benRec.nm, "Ben L."); assert.equal(benRec.xp, 0); assert.equal(benRec.lk, rB.lk);
assert.equal((await hub({ op: "work", s: sBen })).me.lk, rB.lk);
assert.equal(store.docs.get(profPath).kids["ava-r"].lk, r1.lk);
ok("Ben has no game record yet: he gets a blank one with just his look, and Ava's stays hers");

await hub({ op: "look", s: sBen, lk: "s1h1c1e1m1t1u1b1v1f1w1a1k1g1x1" });
assert.equal(store.docs.get(profPath).kids["ben-l"].lk, "s1h1c1e1m1t1u1b1v1f1w1a1k1g1x1");
assert.equal(store.docs.get("teacher/" + UID + "/profiles/5th"), undefined);
for (const bad of ["", "S1", "s1h", "x".repeat(41), 5, null, "s1 h1"]) await fails(hub({ op: "look", s: sBen, lk: bad }), "invalid-argument");
await fails(hub({ op: "look", s: sOut, lk: "s1" }), "unauthenticated");
await fails(hub({ op: "look", lk: "s1" }), "unauthenticated");
ok("a look needs a real sign-in and a look string; it only touches that student's own period");

// ---- Arcade: XP only, 5 a right answer up to 60 a day then 1 each (Dec 17), one write per batch, nothing else changes ----
const avaPre = JSON.parse(JSON.stringify(store.docs.get(profPath).kids["ava-r"]));
const run = (g, n, r, st, hi) => ({ g, n, r, st, hi });
const a1 = await hub({ op: "arcade", s: sA, id: "batch01", runs: [run("golf", 9, 7, 5, 6)] });
assert.equal(a1.ok, true); assert.equal(a1.xp, 35);
let avaA = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaA.xp, avaPre.xp + 35);
assert.deepEqual(avaA.ar, { d: K.dayUTC(clock), dx: 35, ds: 0, lb: "batch01", ls: ["batch01"], wk: K.weekOf(K.dayUTC(clock)), wx: 35, g: { golf: { b: 5, hi: 6, n: 1, r: 7 } } });
assert.deepEqual(Object.assign({}, avaA, { xp: avaPre.xp, ar: undefined }), Object.assign({}, avaPre, { ar: undefined }));
assert.deepEqual(a1.me.ar, avaA.ar);
assert.equal(a1.me.xp, avaA.xp);
ok("Ava plays a round of Slope Golf: 7 right is 35 XP; only her XP and Arcade record change");

const again1 = await hub({ op: "arcade", s: sA, id: "batch01", runs: [run("golf", 9, 7, 5, 6)] });
assert.equal(again1.xp, 0); assert.equal(store.docs.get(profPath).kids["ava-r"].xp, avaPre.xp + 35);
ok("the same batch sent twice (a retry after a dropped connection) counts once");

const a2 = await hub({ op: "arcade", s: sA, id: "batch02", runs: [run("bridge", 9, 9, 9, 9), run("golf", 9, 2, 1, 3)] });
assert.equal(a2.xp, 31);   // 11 right: 5 at 5 XP fill the 60, the other 6 earn 1 each
avaA = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaA.xp, avaPre.xp + 66); assert.equal(avaA.ar.dx, 60); assert.equal(avaA.ar.ds, 6); assert.equal(avaA.ar.wx, 66);
assert.deepEqual(avaA.ar.g.golf, { b: 5, hi: 6, n: 2, r: 9 });
assert.deepEqual(avaA.ar.g.bridge, { b: 9, hi: 9, n: 1, r: 9 });
const a3 = await hub({ op: "arcade", s: sA, id: "batch03", runs: [run("bridge", 9, 9, 9, 9)] });
assert.equal(a3.xp, 9); avaA = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaA.xp, avaPre.xp + 75); assert.equal(avaA.ar.g.bridge.n, 2); assert.equal(avaA.ar.ds, 15);
ok("after 60 a day at full speed, every right answer still earns 1 XP; rounds and bests still count");

clock += 864e5;
const a4 = await hub({ op: "arcade", s: sA, id: "batch04", runs: [run("golf", 3, 3, 3, 3)] });
assert.equal(a4.xp, 15); avaA = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaA.ar.d, K.dayUTC(clock)); assert.equal(avaA.ar.dx, 15); assert.equal(avaA.ar.ds, 0);
ok("a new day starts a new 60");

const cheat = await hub({ op: "arcade", s: sA, id: "batch05", runs: [run("golf", 9, 50, 40, 99), run("golf", 400, 400, 400, 400), run("pinball", 9, 9, 9, 9)] });
assert.equal(cheat.xp, 57); avaA = store.docs.get(profPath).kids["ava-r"];   // trimmed to 9 + 12 right: 9 fill the 60, 12 at 1 each
assert.equal(avaA.ar.dx, 60); assert.equal(avaA.ar.ds, 12); assert.ok(avaA.ar.g.golf.b <= K.ARCADE.perRun && avaA.ar.g.golf.hi <= K.ARCADE.perRun);
assert.equal(avaA.ar.g.pinball, undefined);
clock -= 864e5;
for (const bad of [[], [run("pinball", 9, 9, 9, 9)], "x", null, [run("golf", 0, 0, 0, 0)]]) await fails(hub({ op: "arcade", s: sA, id: "batch06", runs: bad }), "invalid-argument");
await fails(hub({ op: "arcade", s: sOut, id: "batch07", runs: [run("golf", 9, 9, 9, 9)] }), "unauthenticated");
await fails(hub({ op: "arcade", id: "batch08", runs: [run("golf", 9, 9, 9, 9)] }), "unauthenticated");
assert.equal(store.docs.get("teacher/" + UID + "/profiles/5th"), undefined);
ok("made-up rounds are trimmed to a real round, and only 60 a day earn full speed; the Arcade needs a real sign-in and only touches that student's own period");

// ---- Dec 16: a teacher can turn the Arcade off for one period ----
assert.equal((await hub({ op: "work", s: sA })).arc, true);
assert.deepEqual((await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).arcOff, {});
await fails(hub({ op: "tArcade", per: "1st", on: false }, null), "permission-denied");
await fails(hub({ op: "tArcade", per: "1st", on: false }, { uid: "guest123456", token: { firebase: { sign_in_provider: "anonymous" } } }), "permission-denied");
for (const bad of [{ per: "", on: false }, { per: "1st" }, { per: "1st", on: "no" }]) await fails(hub(Object.assign({ op: "tArcade" }, bad), teacher), "invalid-argument");
const linksBefore = JSON.parse(JSON.stringify(store.docs.get("hubTeach/" + UID).links));
assert.deepEqual((await hub({ op: "tArcade", per: "1st", on: false }, teacher)).arcOff, { "1st": true });
assert.deepEqual(store.docs.get("hubTeach/" + UID).links, linksBefore);
assert.equal((await hub({ op: "work", s: sA })).arc, false);
const xpOff = store.docs.get(profPath).kids["ava-r"].xp, offR = await hub({ op: "arcade", s: sA, id: "batch09", runs: [run("golf", 9, 9, 9, 9)] });
assert.equal(offR.xp, 0); assert.equal(offR.off, true); assert.equal(store.docs.get(profPath).kids["ava-r"].xp, xpOff);
const Larc = await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher);
assert.deepEqual(Larc.arcOff, { "1st": true }); assert.deepEqual(Larc.links, linksBefore);
await hub({ op: "tNew", per: "5th", cls: "7th" }, teacher);
assert.deepEqual(store.docs.get("hubTeach/" + UID).arcOff, { "1st": true });
assert.deepEqual((await hub({ op: "tArcade", per: "1st", on: true }, teacher)).arcOff, {});
assert.equal((await hub({ op: "work", s: sA })).arc, true);
ok("the Arcade is on unless the teacher turns it off for a period; off hides it and its rounds earn nothing; links are kept");

// ---- Dec 16: Arcade leaderboards (this week's Arcade XP; this period and all classes) ----
assert.equal(K.weekOf("2026-12-16"), "2026-12-14"); assert.equal(K.weekOf("2026-12-14"), "2026-12-14"); assert.equal(K.weekOf("2026-12-20"), "2026-12-14"); assert.equal(K.weekOf("2026-12-21"), "2026-12-21");
const rk = K.rankBoard([{ nm: "A", wx: 30 }, { nm: "B", wx: 60 }, { nm: "C", wx: 30 }, { nm: "D", wx: 5 }], { nm: "C" });
assert.deepEqual(rk.top.map((r) => [r.nm, r.n]), [["B", 1], ["A", 2], ["C", 2], ["D", 4]]); assert.equal(rk.top[2].me, true); assert.equal(rk.you, null);
const many = Array.from({ length: 14 }, (_, i) => ({ nm: "K" + String(i).padStart(2, "0"), wx: 100 - i }));
const rk2 = K.rankBoard(many, { nm: "K12" }); assert.equal(rk2.top.length, K.BOARD_TOP); assert.equal(rk2.you.nm, "K12"); assert.equal(rk2.you.n, 13); assert.equal(rk2.count, 14);
const wkNow = K.weekOf(K.dayUTC(clock)), avaWx = store.docs.get(profPath).kids["ava-r"].ar.wx;
assert.ok(avaWx > 0 && store.docs.get(profPath).kids["ava-r"].ar.wk === wkNow);
store.docs.set("teacher/" + UID + "/profiles/5th", { v: 1, per: "5th", kids: {
    "dan-m": { nm: "Dan M.", xp: 999, ar: { d: K.dayUTC(clock), dx: 60, wk: wkNow, wx: 400, g: {} }, fl: { mul: { b: 33, n: 1, h: [] } } },
    "eve-h": { nm: "Eve H.", xp: 5, ar: { d: "2020-01-01", dx: 5, wk: "2020-01-06", wx: 50, g: {} } },   // last played long ago: not on this week's board
    "zed-q": { nm: "Zed Q.", xp: 5, ar: { wk: wkNow, wx: 90, g: {} }, fl: { mul: { b: 99, n: 1, h: [] } } } } });
// Fact Blitz bests ride along from the same documents: best right per minute, roster names only, all classes tagged.
const avaPm = Math.round(store.docs.get(profPath).kids["ava-r"].fl.mul.b * 10) / 10;   // her Fact Blitz best from the runs above
assert.ok(avaPm > 0 && avaPm < 33);   // no longer on the roster: left out
let bd = await hub({ op: "board", s: sA });
assert.equal(bd.wk, wkNow); assert.equal(bd.per, "1st");
assert.deepEqual(bd.mine.top.map((r) => [r.nm, r.wx, r.n, !!r.me]), [["Ava R.", avaWx, 1, true]]);
assert.deepEqual(bd.all.top.map((r) => [r.nm, r.per, r.wx]), [["Dan M.", "5th", 400], ["Ava R.", "1st", avaWx]]);
assert.equal(bd.all.top[1].me, true); assert.equal(bd.all.top[0].me, undefined);
assert.deepEqual(Object.keys(bd.all.top[0]).sort(), ["n", "nm", "per", "wx"]);
assert.ok(bd.fb.mul && !bd.fb.ias);   // a set nobody has a score in is left out
assert.deepEqual(bd.fb.mul.mine.top.map((r) => [r.nm, r.pm, r.n, !!r.me]), [["Ava R.", avaPm, 1, true]]);
assert.deepEqual(bd.fb.mul.all.top.map((r) => [r.nm, r.per, r.pm, r.n]), [["Dan M.", "5th", 33, 1], ["Ava R.", "1st", avaPm, 2]]);
assert.deepEqual(Object.keys(bd.fb.mul.all.top[0]).sort(), ["n", "nm", "per", "pm"]);
await hub({ op: "tArcade", per: "5th", on: false }, teacher);
bd = await hub({ op: "board", s: sA }); assert.deepEqual(bd.all.top.map((r) => r.nm), ["Ava R."]);
await hub({ op: "tArcade", per: "5th", on: true }, teacher);
await fails(hub({ op: "tArcadeAll", on: "x" }, teacher), "invalid-argument");
await fails(hub({ op: "tArcadeAll", on: false }, null), "permission-denied");
assert.deepEqual(await hub({ op: "tArcadeAll", on: false }, teacher), { arcAll: false });
assert.equal((await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).arcAll, false);
bd = await hub({ op: "board", s: sA }); assert.equal(bd.all, null); assert.equal(bd.mine.top.length, 1);
await hub({ op: "tArcadeAll", on: true }, teacher);
await hub({ op: "tArcade", per: "1st", on: false }, teacher);
assert.deepEqual(await hub({ op: "board", s: sA }), { off: true });
await hub({ op: "tArcade", per: "1st", on: true }, teacher);
assert.ok(store.docs.get("hubTeach/" + UID).links["1st"]);
await fails(hub({ op: "board", s: sOut }), "unauthenticated");
const xpWk = store.docs.get(profPath).kids["ava-r"].ar.wx, wkR = await hub({ op: "arcade", s: sA, id: "batch10", runs: [run("golf", 9, 9, 9, 9)] });
assert.equal(store.docs.get(profPath).kids["ava-r"].ar.wx, xpWk + wkR.xp);
store.docs.delete("teacher/" + UID + "/profiles/5th");
ok("leaderboards: this week's Arcade XP and Fact Blitz bests, ties share a place, top 10 plus your own place, names and periods only; off periods and the all-classes switch are kept");

// ---- Dec 18: board games (Block Drop, Number Merge, Safe Grid) come in the same Arcade save ----
{
    const sC = (await hub({ op: "enter", k: L1st, nm: "Cara D.", code: "5791", again: "5791" })).s; assert.ok(sC);   // her code was reset above: a new one
    const pre = JSON.parse(JSON.stringify(store.docs.get(profPath).kids["cara-d"])), brd = (g, p, n, r, st, hi, bt) => ({ g, p, n, r, st, hi, bt });
    const c1 = await hub({ op: "arcade", s: sC, id: "batchbd1", runs: [brd("drop", "mul", 12, 9, 5, 10, 3)] });
    assert.equal(c1.xp, 9, "a board round practising facts: 1 XP a right answer, like Fact Blitz");
    let cara = store.docs.get(profPath).kids["cara-d"];
    assert.deepEqual(cara.ar.g, { drop: { b: 5, hi: 10, n: 1, r: 9, bt: 3 } });
    assert.equal(cara.ar.dx, 9); assert.equal(cara.xp, pre.xp + 9);
    assert.deepEqual(c1.me.ar.g.drop, cara.ar.g.drop, "the page gets the board best back");
    assert.deepEqual(Object.assign({}, cara, { xp: pre.xp, ar: undefined }), Object.assign({}, pre, { ar: undefined }), "only XP and the Arcade record change (no coins, no topic locks)");
    const c2 = await hub({ op: "arcade", s: sC, id: "batchbd2", runs: [brd("merge", "golf", 12, 4, 2, 6, 7), brd("grid", "bridge", 9, 3, 3, 5, 31), run("golf", 9, 1, 1, 2)] });
    assert.equal(c2.xp, 40, "Slope Golf and Balance Bridge practice on a board: 5 a right answer (8 right)");
    cara = store.docs.get(profPath).kids["cara-d"];
    assert.deepEqual(cara.ar.g.merge, { b: 2, hi: 6, n: 1, r: 4, bt: 7 }); assert.deepEqual(cara.ar.g.grid, { b: 3, hi: 5, n: 1, r: 3, bt: 31 }); assert.deepEqual(cara.ar.g.golf, { b: 1, hi: 2, n: 1, r: 1 });
    assert.equal(cara.ar.dx, 49);
    // made-up board rounds: a board best past what the board can hold is trimmed; no practice or an unknown one is dropped
    const c3 = await hub({ op: "arcade", s: sC, id: "batchbd3", runs: [brd("merge", "mul", 12, 2, 1, 2, 40), brd("grid", "sq", 12, 2, 2, 2, 200), brd("drop", "pinball", 12, 12, 12, 12, 9), { g: "drop", n: 12, r: 12, st: 12, hi: 12, bt: 9 }, brd("drop", "mul", 12, 1, 1, 1, -5), brd("drop", "mul", 40, 40, 40, 40, 400)] });
    cara = store.docs.get(profPath).kids["cara-d"];
    assert.equal(c3.xp, 17, "5 + 12 fact rights, 1 XP each: 11 fill the 60, the other 6 at the slower rate (also 1 each)"); assert.equal(cara.ar.dx, 60); assert.equal(cara.ar.ds, 6);
    assert.equal(cara.ar.g.merge.bt, 17); assert.equal(cara.ar.g.grid.bt, 54); assert.equal(cara.ar.g.drop.bt, 99); assert.equal(cara.ar.g.drop.n, 3);
    assert.ok(cara.ar.g.drop.b <= K.ARCADE.perRun && cara.ar.g.drop.hi <= K.ARCADE.perRun && cara.ar.g.drop.r === 9 + 1 + 12);
    for (const bad of [[brd("drop", "pinball", 9, 9, 9, 9, 1)], [{ g: "grid", n: 9, r: 9, st: 9, hi: 9, bt: 4 }], [brd("merge", "", 9, 9, 9, 9, 4)]]) await fails(hub({ op: "arcade", s: sC, id: "batchbd4", runs: bad }), "invalid-argument");
    // the class boss still counts Fact Blitz runs only; a beaten board best is a personal best (once a board a save)
    const ap = K.arcadeApply({ nm: "Kai", xp: 0 }, K.cleanRuns([brd("drop", "mul", 12, 9, 5, 10, 3), brd("grid", "golf", 12, 2, 2, 2, 9)]), "2026-12-18", "batchbd5");
    assert.equal(ap.hits, 0); assert.equal(ap.xp, 9 + 10);
    const wasB = { ar: { g: { drop: { b: 5, hi: 10, n: 1, r: 9, bt: 3 }, grid: { b: 2, hi: 2, n: 1, r: 2, bt: 0 }, golf: { b: 4, hi: 4, n: 1, r: 4 } } } };
    const nowB = { ar: { g: { drop: { b: 6, hi: 10, n: 2, r: 15, bt: 4 }, grid: { b: 2, hi: 2, n: 2, r: 4, bt: 20 }, merge: { b: 3, hi: 3, n: 1, r: 3, bt: 6 }, golf: { b: 4, hi: 4, n: 1, r: 4 } } } };
    assert.equal(K.pbCount(wasB, nowB), 1, "Block Drop beat its best (best in a row and best board count once); a first board best is not a best yet");
    assert.equal(K.pbCount({ ar: { g: { merge: { b: 3, hi: 3, n: 1, r: 3, bt: 6 } } } }, { ar: { g: { merge: { b: 3, hi: 3, n: 2, r: 5, bt: 7 } } } }), 1, "a bigger tile alone is a best");
    assert.deepEqual(K.cleanAr({ g: { drop: { b: 1, hi: 1, n: 1, r: 1, bt: 500 }, golf: { b: 1, hi: 1, n: 1, r: 1, bt: 9 } } }).g, { drop: { b: 1, hi: 1, n: 1, r: 1, bt: 99 }, golf: { b: 1, hi: 1, n: 1, r: 1 } });
    const doc = store.docs.get(profPath); store.docs.set(profPath, Object.assign({}, doc, { kids: Object.assign({}, doc.kids, { "cara-d": pre }) }));   // put Cara back for the tests below
}
ok("board games: Block Drop, Number Merge and Safe Grid rounds save in the same Arcade save; fact practice earns 1 XP a right answer and Slope Golf or Balance Bridge practice 5, inside the same daily rule; board bests kept and capped; made-up rounds trimmed or dropped; no boss hits; a beaten board best is a personal best");

import * as A from "../../js/arcadeCore.js";
assert.equal(A.XP_RIGHT, K.ARCADE.xpRight); assert.equal(A.DAY_CAP, K.ARCADE.dayCap); assert.ok(A.ROUND <= K.ARCADE.perRun);
const rr = A.rng(11);
for (let i = 0; i < 300; i++) {
    const h = A.golfHole(i % A.ROUND, rr), ans = A.golfAnswer(h);
    assert.ok(A.golfIn(h, ans.rise, ans.run), JSON.stringify(h));
    assert.ok(A.golfIn(h, ans.rise * 2, ans.run * 2) || ans.run * 2 > 11);
    assert.ok(!A.golfIn(h, ans.rise + 1, ans.run));
    const e = A.bridgeEq(i % A.ROUND, rr), x = e.x;
    assert.ok(A.bridgeTry(e, x).ok, JSON.stringify(e)); assert.ok(!A.bridgeTry(e, x + 1).ok);
}
ok("every Slope Golf hole and Balance Bridge equation the Arcade makes has the answer it says");

// ---- Dec 21: games audit fixes ----
{
    // Slope Golf: few slopes of 1 or -1 (was about 1 in 5), and a flipped slope is named
    const r2 = A.rng(5); let ones = 0, N = 9000;
    for (let i = 0; i < N; i++) { const a = A.golfAnswer(A.golfHole(i % 9, r2)); if (Math.abs(a.rise) === a.run) ones++; }
    assert.ok(ones / N < 0.08 && ones > 0, "slopes of 1: " + (100 * ones / N).toFixed(1) + "%");
    const h = { ball: [0, 0], hole: [8, 6] };
    assert.match(A.golfMiss(h, 4, 3).join(" "), /rise and run are switched/); assert.match(A.golfMiss(h, 5, 4).join(" "), /Too steep/);
    assert.match(A.golfMiss(h, 1, 2).join(" "), /Not steep enough/); assert.match(A.golfMiss(h, -3, 4).join(" "), /The hole is up/); assert.match(A.golfMiss(h, 0, 1).join(" "), /flat/);
    assert.doesNotMatch(A.golfMiss({ ball: [0, 0], hole: [4, 4] }, -1, 1).join(" "), /switched/);
    // Balance Bridge: each step's equation is true at x, the last one is x = the answer, and no hint gives x away
    const r3 = A.rng(9), val = (t, x) => { const m = /^(−?\d*)x(?: ([+−]) (\d+))?$/.exec(t); if (!m) return +t.replace("−", "-"); const c = m[1] === "" ? 1 : m[1] === "−" ? -1 : +m[1].replace("−", "-"); return c * x + (m[3] ? (m[2] === "−" ? -1 : 1) * +m[3] : 0); };
    for (let i = 0; i < 6000; i++) {
        const e = A.bridgeEq(i % 9, r3), m = A.bridgeMoves(e), js = JSON.stringify([e, m]);
        assert.ok(m.length >= 1 && m.length <= 3, js);
        m.forEach((s) => { const [l, r] = s.eq.split(" = "); assert.equal(val(l, e.x), val(r, e.x), js); });
        assert.equal(m[m.length - 1].eq, "x = " + String(e.x).replace("-", "−"), js);
        [1, 2].forEach((t) => { const w = A.bridgeHint(e, t); assert.doesNotMatch(w, /bigger|smaller|\bx = −?\d/, js + w); assert.doesNotMatch(w, /undefined|NaN|--/, w); });
    }
    // the page and the server agree on what "cold" is and what it earns
    assert.deepEqual(A.COLD, K.COLD);
    const run3 = (p, a) => ({ h: [1, 2, 3].map(() => ({ p, a })) });
    for (const [rec, want] of [[run3(30, 0.9), true], [run3(29, 1), false], [run3(50, 0.89), false], [{ h: run3(40, 1).h.slice(1) }, false], [null, false]]) { assert.equal(A.knowsCold(rec), want); assert.equal(K.knowsCold(rec), want); }
    for (const r of [0, 1, 2, 7, 40]) assert.equal(A.factXp(r, true), K.factXp(r, true));
    assert.equal(K.factXp(7, true), 4); assert.equal(K.factXp(7, false), 7);
    // leaderboards: only runs with 80% right; an old best with no run left to check keeps its place
    assert.equal(K.rankedBest({ b: 50, h: [{ p: 50, a: 0.5 }, { p: 20, a: 0.8 }] }), 20);
    assert.equal(K.rankedBest({ b: 50, h: [{ p: 20, a: 0.9 }] }), 50); assert.equal(K.rankedBest({ b: 33 }), 33); assert.equal(K.rankedBest({ b: 50, h: [{ p: 50, a: 0.79 }] }), 0);
    assert.equal(K.rankedBest({ b: 50, ab: 31, h: [] }), 31); assert.equal(A.ranks(0.8), true); assert.equal(A.ranks(0.79), false);
    // through a save: guessing raises nothing on the board or today's score; a cold set earns half; today's pick and boss hits stay full
    const sq = F.factsOf("sq", 12), lg = (n, wrong) => Array.from({ length: n }, (_, i) => F.logItem(sq[i % 12], i < wrong ? "0" : String(F.answerOf(sq[i % 12])), 1200)), daily = { set: "sq", goal: 10, tries: 3 };
    let o = K.arcadeApply({ nm: "Z" }, [], "2026-12-21", "batchzz1", [{ set: "sq", id: "runzz0001", lg: lg(40, 20), dy: 1 }], daily, "2026-12-21");
    assert.deepEqual([o.kid.fl.sq.b, o.kid.fl.sq.ab, o.kid.fd.n, o.kid.fd.b, o.xp], [20, 0, 1, 0, 20]);
    o = K.arcadeApply(o.kid, [], "2026-12-21", "batchzz2", [1, 2, 3].map((k) => ({ set: "sq", id: "runzz001" + k, lg: lg(36, 0), dy: 0 })), daily, "2026-12-21");
    assert.equal(o.xp, 108, "not cold until these are saved"); assert.equal(o.kid.fl.sq.ab, 36); assert.ok(K.knowsCold(o.kid.fl.sq));
    const c1 = K.arcadeApply(o.kid, [{ g: "merge", p: "sq", n: 12, r: 11, st: 11, hi: 12, bt: 5 }], "2026-12-21", "batchzz3", [{ set: "sq", id: "runzz0020", lg: lg(30, 0), dy: 0 }], daily, "2026-12-21");
    assert.deepEqual([c1.xp, c1.hits], [15 + 6, 30]);
    const c2 = K.arcadeApply(o.kid, [], "2026-12-21", "batchzz4", [{ set: "sq", id: "runzz0021", lg: lg(30, 0), dy: 1 }], daily, "2026-12-21");
    assert.deepEqual([c2.xp, c2.kid.fd.b], [30, 30]);
}
ok("games audit fixes: few slopes of 1, flipped slopes named, Balance Bridge hints name true steps and never x, leaderboards need 80% right, a set known cold earns half XP (today's Fact Blitz full), the page and server agree");

// ---- Dec 16: Fact Blitz in the Arcade (scored by the server from the log; saved into the same fl record) ----
import * as F from "../../js/factCore.js";
for (const [set] of F.SETS) {
    assert.ok(K.BLITZ_SETS.includes(set), set);
    for (const f of F.factsOf(set, 12)) { assert.equal(K.factAnswer(f), F.answerOf(f), f); assert.ok(K.factInSet(f, set), set + " " + f); }
}
assert.ok(!K.factInSet("1e2", "mul") && !K.factInSet("2x2", "sq") && !K.factInSet("1x1", "mul") && !K.factInSet("3f6", "pct") && !K.factInSet("50f100", "pct"));
clock += 864e5;
const fbLog = (facts, ms = 1500, wrong = 0) => facts.map((f, i) => F.logItem(f, i < wrong ? "0" : String(F.answerOf(f)), ms));
const sqFacts = F.factsOf("sq", 12).slice(1, 13);   // 12 facts, 2² to 13²
const before = JSON.parse(JSON.stringify(store.docs.get(profPath).kids["ava-r"].fl || {}));
const b1 = await hub({ op: "arcade", s: sA, id: "batchfb1", runs: [], blitz: [{ set: "sq", id: "runfb0001", lg: fbLog(sqFacts, 1500, 2) }] });
assert.equal(b1.xp, 10);   // 10 right × 1 XP
let avaF = store.docs.get(profPath).kids["ava-r"];
assert.deepEqual(avaF.fl.sq.h.map((h) => [h.p, h.a, h.c, h.s]), [[10, 0.83, 0, 60]]); assert.equal(avaF.fl.sq.b, 10); assert.equal(avaF.fl.sq.n, 1);
assert.deepEqual(avaF.fl.mul, before.mul);   // old Fact Blitz scores are kept as they were
assert.equal(b1.me.fl.sq.b, 10);
// the same run again (a retry) adds nothing; a forged log is dropped; facts from another set are dropped; too fast is dropped
await hub({ op: "arcade", s: sA, id: "batchfb2", runs: [], blitz: [{ set: "sq", id: "runfb0001", lg: fbLog(sqFacts) }] });
assert.equal(store.docs.get(profPath).kids["ava-r"].fl.sq.n, 1);
const b3 = await hub({ op: "arcade", s: sA, id: "batchfb3", runs: [], blitz: [
    { set: "sq", id: "runfb0002", lg: fbLog(sqFacts, 9000) },          // 108 s of answers in a 60 s run
    { set: "sq", id: "runfb0003", lg: fbLog(["2x2", "3x3"]) },        // not squares facts
    { set: "sq", id: "runfb0004", lg: fbLog(sqFacts, 50) },           // faster than anyone types
    { set: "zz", id: "runfb0005", lg: fbLog(sqFacts) }] });
assert.equal(b3.xp, 0); assert.equal(store.docs.get(profPath).kids["ava-r"].fl.sq.n, 1);
// a better run raises the best; full-speed XP is 60 a day across both kinds of game, then 1 a right answer
const fb40 = []; for (let i = 0; i < 40; i++) fb40.push(sqFacts[i % 12]);
const b4 = await hub({ op: "arcade", s: sA, id: "batchfb4", runs: [run("golf", 9, 9, 9, 9)], blitz: [{ set: "sq", id: "runfb0006", lg: fbLog(fb40, 1400) }] });
avaF = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaF.fl.sq.b, 40); assert.equal(avaF.fl.sq.n, 2); assert.equal(b4.xp, 85); assert.equal(avaF.ar.dx, 60); assert.equal(avaF.ar.ds, 35);   // 9 golf at 5 + 5 facts fill the 60; 35 facts at 1
await fails(hub({ op: "arcade", s: sA, id: "batchfb5", runs: [], blitz: [] }), "invalid-argument");
ok("Fact Blitz in the Arcade: every set's facts check the same on the server, runs are scored from their log, saved into the same Fact Blitz record (old scores kept), counted once, forged runs dropped, full speed up to 60 a day, then 1 a right answer");

// Dec 16 second batch: one-step equations, plug in a number, exponent rules, powers of ten
for (const [f, ans, shown] of [["3q-21", -7, "3x = −21, x"], ["-1q4", -4, "−x = 4, x"], ["5u12", 7, "x + 5 = 12, x"], ["-2u-9", -7, "x − 2 = −9, x"],
    ["4v-3", -12, "x ÷ 4 = −3, x"], ["3g-4_5", 11, "3x − 4 when x = 5"], ["-1g0_-2", 2, "−x when x = −2"], ["5h-3", 2, "x⁵ · x⁻³ = xⁿ, n"],
    ["7k2", 5, "x⁷ ÷ x² = xⁿ, n"], ["-2w3", -6, "(x⁻²)³ = xⁿ, n"], ["5t-3", -3, "0.005 = 5 × 10ⁿ, n"], ["32t4", 4, "32,000 = 3.2 × 10ⁿ, n"], ["7t-1", -1, "0.7 = 7 × 10ⁿ, n"]]) {
    assert.equal(F.answerOf(f), ans, f); assert.equal(K.factAnswer(f), ans, f); assert.equal(F.showFact(f), shown, f);
}
assert.equal(F.showFact("3f4"), "3/4 as a %");
for (const [f, set] of [["3q7", "eq1"], ["1q4", "eq1"], ["3q-60", "eq1"], ["0u4", "eq1"], ["1v4", "eq1"], ["3g4", "fx"], ["7g1_2", "fx"], ["3g1_9", "fx"],
    ["0h3", "exr"], ["9w2", "exr"], ["10t2", "p10"], ["5t0", "p10"], ["5t9", "p10"], ["3q-21_2", "eq1"], ["5h-3", "eq1"], ["2x3", "eq1"]]) assert.ok(!K.factInSet(f, set), f + " " + set);
clock += 864e5;
const exFacts = F.factsOf("exr", 12).filter((f) => F.answerOf(f) < 0).slice(0, 12);   // negative answers, typed with a minus sign
const b6 = await hub({ op: "arcade", s: sA, id: "batchfb6", runs: [], blitz: [{ set: "exr", id: "runfb0007", lg: fbLog(exFacts, 1500) }, { set: "fx", id: "runfb0008", lg: fbLog(F.factsOf("fx", 12).slice(0, 8), 2000) }] });
avaF = store.docs.get(profPath).kids["ava-r"];
assert.equal(avaF.fl.exr.b, 12); assert.equal(avaF.fl.fx.b, 8); assert.equal(b6.xp, 20);
ok("Fact Blitz second batch: equations, plug in, exponent rules and powers of ten answer and read the same on both sides, stray facts are refused, runs with negative answers save");

// ---- Dec 16: Fact Blitz of the day (picked on Plan the Week) and the Today / All-time leaderboards ----
assert.equal(K.gradeOf("8th"), 8); assert.equal(K.gradeOf("8th-acc"), 8); assert.equal(K.gradeOf("7th"), 7); assert.equal(K.gradeOf("Math 6"), 6); assert.equal(K.gradeOf("Algebra"), 0); assert.equal(K.gradeOf("Room 214"), 0);
assert.deepEqual(K.cleanDaily({ set: "sq", goal: "25", tries: 1 }), { set: "sq", goal: 25, tries: 1 });
assert.deepEqual(K.cleanDaily({ set: "sq", goal: 900, tries: 40 }), { set: "sq", goal: 120, tries: 5 });
assert.deepEqual(K.cleanDaily({ set: "sq" }), { set: "sq", goal: 0, tries: 0 });
assert.equal(K.cleanDaily({ set: "zz", goal: 5 }), null);
clock += 864e5;
const dToday = K.dayUTC(clock), dPrev = K.dayUTC(clock - 864e5), dFar = K.dayUTC(clock - 3 * 864e5);
assert.equal(K.localDay(dPrev, clock), dPrev); assert.equal(K.localDay(dFar, clock), dToday); assert.equal(K.localDay("nonsense", clock), dToday);
const mon = K.mondayOfDay(dToday), wkDays = [0, 1, 2, 3, 4].map((i) => new Date(Date.parse(mon + "T00:00:00Z") + i * 864e5).toISOString().slice(0, 10));
const ti = wkDays.indexOf(dToday);
const planDays = wkDays.map((date) => ({ date, school: true }));
const dayPicks = [{}, {}, {}, {}, {}]; if (ti >= 0) dayPicks[ti] = { fb: { set: "sq", goal: 10, tries: 1 } };
const planDoc = { id: "wk-test", monday: mon, days: planDays, classes: { "8th": { day: dayPicks }, "7th": { day: [{}, {}, {}, {}, {}] } }, at: 5 };
store.docs.set("teacher/" + UID + "/plans/wk-test", planDoc);
store.docs.set("teacher/" + UID + "/plans/wk-old", { id: "wk-old", monday: mon, days: planDays, classes: { "8th": { day: [0, 1, 2, 3, 4].map(() => ({ fb: { set: "mul" } })) } }, at: 1 });   // an older copy of the week: the newest wins
if (ti >= 0) {   // a weekday
    assert.deepEqual(K.dailyFrom(planDoc, "8th", dToday), { set: "sq", goal: 10, tries: 1 });
    assert.equal(K.dailyFrom(planDoc, "7th", dToday), null);
    assert.equal(K.dailyFrom(Object.assign({}, planDoc, { days: planDays.map((d, i) => (i === ti ? { date: d.date, school: false } : d)) }), "8th", dToday), null);   // a day off
    let bd2 = await hub({ op: "board", s: sA, date: dToday });
    assert.deepEqual([bd2.daily.set, bd2.daily.goal, bd2.daily.tries, bd2.daily.n, bd2.daily.date], ["sq", 10, 1, 0, dToday]);
    assert.equal(bd2.daily.board.mine.count, 0);
    // a run of the day counts once (1 try), the next one still saves as practice but not on today's board
    const sq12 = F.factsOf("sq", 12).slice(1, 13);
    const reads0 = store.reads.n;
    const d1 = await hub({ op: "arcade", s: sA, id: "batchdy1", date: dToday, runs: [], blitz: [{ set: "sq", id: "rundy0001", dy: 1, lg: fbLog(sq12, 1500, 1) }] });
    assert.ok(d1.ok); let avaD = store.docs.get(profPath).kids["ava-r"];
    assert.deepEqual(avaD.fd, { d: dToday, s: "sq", n: 1, b: 11 });
    await hub({ op: "arcade", s: sA, id: "batchdy2", date: dToday, runs: [], blitz: [{ set: "sq", id: "rundy0002", dy: 1, lg: fbLog(sq12, 1400) }] });
    avaD = store.docs.get(profPath).kids["ava-r"];
    assert.deepEqual(avaD.fd, { d: dToday, s: "sq", n: 1, b: 11 }); assert.equal(avaD.fl.sq.b, 40);   // practice still raises their all-time best
    assert.ok(store.reads.n - reads0 <= 8, "the week's plan is read once and kept a minute");
    // a run not from today's card, or of another set, never counts for the day
    await hub({ op: "arcade", s: sA, id: "batchdy3", date: dToday, runs: [], blitz: [{ set: "mul", id: "rundy0003", dy: 1, lg: fbLog(F.factsOf("mul", 12).slice(0, 5), 1500) }] });
    assert.deepEqual(store.docs.get(profPath).kids["ava-r"].fd, { d: dToday, s: "sq", n: 1, b: 11 });
    assert.equal(K.slimKid(store.docs.get(profPath).kids["ava-r"]).fd.b, 11);
    // the 5th period (7th grade) has a player too: today's board, all-time XP and the grade boards
    store.docs.set("teacher/" + UID + "/profiles/5th", { v: 1, per: "5th", kids: {
        "dan-m": { nm: "Dan M.", xp: 900, fd: { d: dToday, s: "sq", n: 1, b: 30 } },
        "eve-h": { nm: "Eve H.", xp: 20, fd: { d: dPrev, s: "sq", n: 1, b: 50 } } } });   // yesterday's run: not on today's board
    clock += 31e3;   // the boards keep each period's scores 30 seconds
    bd2 = await hub({ op: "board", s: sA, date: dToday });
    assert.deepEqual([bd2.daily.n, bd2.daily.b], [1, 11]);
    assert.deepEqual(bd2.daily.board.mine.top.map((r) => [r.nm, r.pm, !!r.me]), [["Ava R.", 11, true]]);
    assert.deepEqual(bd2.daily.board.all.top.map((r) => [r.nm, r.per, r.pm]), [["Dan M.", "5th", 30], ["Ava R.", "1st", 11]]);
    assert.deepEqual(bd2.grades, [7, 8]); assert.equal(bd2.myGrade, 8);
    assert.deepEqual(bd2.xp.gr[7].top.map((r) => r.nm), ["Dan M.", "Eve H."]); assert.deepEqual(bd2.xp.gr[8].top.map((r) => r.nm), ["Cara D.", "Ava R."]);
    assert.deepEqual(bd2.xp.all.top.map((r) => [r.nm, r.per, r.xp]).slice(0, 2), [["Cara D.", "1st", 999], ["Dan M.", "5th", 900]]);
    assert.ok(bd2.fbAll.sq.gr[8].top.length && bd2.mine && bd2.all && bd2.fb);   // the older fields stay for pages not yet refreshed
    // all classes off: no all-classes or grade boards
    await hub({ op: "tArcadeAll", on: false }, teacher);
    bd2 = await hub({ op: "board", s: sA, date: dToday }); assert.equal(bd2.daily.board.all, null); assert.deepEqual(bd2.grades, []); assert.equal(bd2.xp.gr, undefined);
    await hub({ op: "tArcadeAll", on: true }, teacher);
    store.docs.delete("teacher/" + UID + "/profiles/5th");
}
// no plan that week: no day's pick, the boards still work
store.docs.delete("teacher/" + UID + "/plans/wk-test"); store.docs.delete("teacher/" + UID + "/plans/wk-old");
clock += 7 * 864e5;
const bd3 = await hub({ op: "board", s: sA, date: K.dayUTC(clock) });
assert.equal(bd3.daily, null); assert.ok(bd3.xp.mine.top.length);
ok("Fact Blitz of the day: read from the week's plan by its Monday (newest copy), counted on the student's own day, only the tries the teacher allows count, practice still raises bests; Today and All-time boards with all classes and each grade");

/* ---------- 42: the class boss (phase 2) ---------- */
{
    const BC = await import("../../js/bossCore.js");
    // the board's copy of the rules is the same as the server's
    const wks = ["2026-12-07", "2026-12-14", "2026-12-21", "2027-01-04"];
    const docs = [null, undefined, {}, { w: "bad" },
        { w: "2026-12-14", lv: 1, max: 1000, dmg: 300, down: 0, feed: [["Ava R.", 5, 9]], kd: {}, healed: 0 },
        { w: "2026-12-14", lv: 2, max: 1000, dmg: 1000, down: 77, feed: [], kd: {}, healed: 0 },
        { w: "2026-12-07", lv: 1, max: 1000, dmg: 900, down: 0, feed: [], kd: {}, healed: 0 },
        { w: "2026-12-07", lv: 3, max: 500, dmg: 100, down: 0, feed: [["x", 1, 1]], kd: { a: ["2026-12-08", 4] }, healed: 0 }];
    for (const d of docs) for (const w of wks) for (const hp of [0, 1000, 2500]) assert.deepEqual(BC.bossNow(d, hp, w), K.bossNow(d, hp, w), JSON.stringify([d, w, hp]));
    for (const cfg of [null, {}, { hp: { "1st": 1000 } }, { hp: { "1st": 10 } }, { hp: { "1st": 1e9 } }, { hp: { "1st": "abc" } }]) assert.equal(BC.bossHpFor(cfg, "1st"), K.bossHpFor(cfg, "1st"));
    ["2026-12-14", "2026-12-16", "2026-12-20", "2027-01-01"].forEach((d) => assert.equal(BC.weekOf(d), K.weekOf(d)));
    // a new boss, hits, the daily cap per student, going down
    let r = K.bossHit(null, 300, "2026-12-14", "2026-12-14", "Ava R.", "ava-r", 100, 10);
    assert.deepEqual([r.hit, r.boss.dmg, r.boss.lv, r.boss.feed.length], [100, 100, 1, 1]);
    r = K.bossHit(r.boss, 300, "2026-12-14", "2026-12-14", "Ava R.", "ava-r", 50, 11);
    assert.equal(r.hit, 20, "120 hits a student a day at most");
    r = K.bossHit(r.boss, 300, "2026-12-14", "2026-12-14", "Ava R.", "ava-r", 5, 12); assert.equal(r.hit, 0);
    r = K.bossHit(r.boss, 300, "2026-12-14", "2026-12-15", "Ava R.", "ava-r", 5, 13); assert.equal(r.hit, 5, "a new day, new hits");
    assert.deepEqual(Object.keys(r.boss.kd), ["ava-r"]); assert.equal(r.boss.kd["ava-r"][0], "2026-12-15");
    r = K.bossHit(r.boss, 300, "2026-12-14", "2026-12-15", "Ben L.", "ben-l", 999, 14); assert.equal(r.hit, 120);
    r = K.bossHit(r.boss, 300, "2026-12-14", "2026-12-15", "Cara D.", "cara-d", 999, 15);
    assert.deepEqual([r.hit, r.boss.dmg, r.boss.down], [55, 300, 15], "the last hit only takes what is left, and it goes down");
    assert.equal(K.bossHit(r.boss, 300, "2026-12-14", "2026-12-15", "Dan M.", "dan-m", 3, 16).hit, 0, "a beaten boss takes no more hits");
    assert.equal(BC.phaseOf(r.boss), "down");
    // beaten: next Monday, the next boss at full HP; not beaten: heals a fifth and comes back
    const nx = K.bossNow(r.boss, 300, "2026-12-21"); assert.deepEqual([nx.lv, nx.dmg, nx.down, nx.feed.length], [2, 0, 0, 0]);
    assert.equal(BC.bossOf(2).name, BC.BOSSES[1].name);
    const stood = K.bossNow({ w: "2026-12-14", lv: 1, max: 1000, dmg: 700, down: 0, feed: [], kd: {} }, 1000, "2026-12-21");
    assert.deepEqual([stood.lv, stood.dmg, stood.healed], [1, 500, 200]);
    assert.deepEqual([BC.phaseOf({ max: 100, dmg: 40 }), BC.phaseOf({ max: 100, dmg: 50 }), BC.phaseOf({ max: 100, dmg: 85 })], ["fresh", "angry", "last"]);
    assert.deepEqual(["2026-12-14", "2026-12-18", "2026-12-19"].map((d) => BC.daysLeft("2026-12-14", d)), [5, 1, 0]);
    assert.equal(BC.suggestHp(28), 2800);
    // through the server: no HP set, no boss doc; HP set, a Fact Blitz save hits it (one extra write)
    const bossPath = "teacher/" + UID + "/boss/" + K.perKey("1st"), cfgPath = "teacher/" + UID + "/settings/boss";
    store.docs.delete(bossPath); store.docs.delete(cfgPath);
    const mulF = F.factsOf("mul", 12).slice(0, 10);
    let sv = await hub({ op: "arcade", s: sA, id: "batchbs1", runs: [], blitz: [{ set: "mul", id: "runbs0001", lg: fbLog(mulF, 1500, 3) }] });
    assert.equal(sv.boss, 0); assert.equal(store.docs.get(bossPath), undefined);
    store.docs.set(cfgPath, { hp: { "1st": 500 } }); clock += 61e3;   // the HP is kept a minute on the server
    sv = await hub({ op: "arcade", s: sA, id: "batchbs2", runs: [], blitz: [{ set: "mul", id: "runbs0002", lg: fbLog(mulF, 1500, 2) }] });
    assert.equal(sv.boss, 8);
    let bd = store.docs.get(bossPath);
    assert.deepEqual([bd.max, bd.dmg, bd.lv, bd.feed.map((f) => [f[0], f[1]])], [500, 8, 1, [["Ava R.", 8]]]);
    assert.equal(bd.w, K.weekOf(K.dayUTC(clock)));
    // the same save sent again counts once
    sv = await hub({ op: "arcade", s: sA, id: "batchbs2", runs: [], blitz: [{ set: "mul", id: "runbs0002", lg: fbLog(mulF, 1500, 2) }] });
    assert.equal(sv.boss, 0); assert.equal(store.docs.get(bossPath).dmg, 8);
    // a run with no right answers writes nothing to the boss
    const w0 = store.writes ? store.writes.n : 0;
    sv = await hub({ op: "arcade", s: sA, id: "batchbs3", runs: [], blitz: [{ set: "mul", id: "runbs0003", lg: fbLog(mulF.slice(0, 3), 1500, 3) }] });
    assert.equal(sv.boss, 0); assert.equal(store.docs.get(bossPath).dmg, 8);
    if (store.writes) assert.ok(store.writes.n - w0 <= 1);
    // another period's boss is its own
    assert.equal(store.docs.get("teacher/" + UID + "/boss/2nd"), undefined);
    store.docs.delete(bossPath); store.docs.delete(cfgPath);
}
ok("class boss: the board's rules match the server's; right Fact Blitz answers hit this period's boss when the teacher set its HP, 120 a student a day, the last hit takes what is left, beaten bosses come back stronger, standing ones heal a fifth; a resent save counts once");

/* ---------- 43: tokens and the Store (phase 3) ---------- */
{
    const SC = await import("../../js/storeCore.js");
    assert.deepEqual(SC.ITEMS.map((x) => x[5] ? [x[0], x[1], x[2], x[5]] : [x[0], x[1], x[2]]), K.STORE, "js/storeCore.js ITEMS has the same ids, kinds, prices and levels as the server");
    assert.deepEqual(SC.GIVE_WHY, K.GIVE_WHY); assert.deepEqual(SC.TOKENS, { welcome: K.TOKENS.welcome, boss: K.TOKENS.boss, pb: K.TOKENS.pb, pbDay: K.TOKENS.pbDay, good: K.TOKENS.good, up: K.TOKENS.up, giveMax: K.TOKENS.giveMax });
    const D = 864e5, t0 = T + 100 * D;
    // welcome once; scores from before they started never count, so nobody starts with a pile
    let r = K.tkClaim(null, [{ code: "q1", t: "Quiz 1", g: 0.95, sub: t0 - D }], [], t0);
    assert.deepEqual(r.got, [[10, "welcome", ""]]); assert.equal(K.tkSlim(r.tk).n, 10);
    assert.equal(K.tkClaim(r.tk, [{ code: "q1", t: "Quiz 1", g: 0.95, sub: t0 - D }], [], t0 + 1).got.length, 0, "nothing new, nothing to save");
    // B or above, and improvement on their last score (a low score that goes up still earns)
    const items = [{ code: "q1", t: "Quiz 1", g: 0.95, sub: t0 - D }, { code: "q2", t: "Quiz 2", g: 0.55, sub: t0 + D }, { code: "q3", t: "Quiz 3", g: 0.62, sub: t0 + 2 * D }, { code: "q4", t: "Quiz 4", g: 0.81, sub: t0 + 3 * D }, { code: "p1", t: "Practice", pct: 1 }];
    r = K.tkClaim(r.tk, items, [], t0 + 4 * D);
    assert.deepEqual(r.got.map((g) => g[1] + ":" + g[2]), ["up:Quiz 3", "good:Quiz 4", "up:Quiz 4"]);
    assert.equal(K.tkSlim(r.tk).n, 25);
    assert.equal(K.tkClaim(r.tk, items, [], t0 + 5 * D).got.length, 0, "each assignment counts once");
    // the class boss: the same for everyone in the period, each win once, not wins from long before they started
    r = K.tkClaim(r.tk, [], [["2026-01-05", T], ["2026-12-14", t0 + 2 * D]], t0 + 5 * D);
    assert.deepEqual(r.got, [[10, "boss", ""]]);
    assert.equal(K.tkClaim(r.tk, [], [["2026-12-14", t0 + 2 * D]], t0 + 6 * D).got.length, 0);
    // personal bests: only beating a best they had, 3 a day
    const was = { ar: { d: "2026-12-14", dx: 0, g: { golf: { b: 4, hi: 4, n: 2, r: 9 } } }, fl: { mul: { b: 30, n: 2, h: [] }, add: { b: 0, n: 0, h: [] } } };
    const now2 = { ar: { d: "2026-12-14", dx: 0, g: { golf: { b: 5, hi: 5, n: 3, r: 14 }, bridge: { b: 3, hi: 3, n: 1, r: 3 } } }, fl: { mul: { b: 34, n: 3, h: [] }, add: { b: 20, n: 1, h: [] }, sq: { b: 9 } } };
    assert.equal(K.pbCount(was, now2), 2, "golf and mul beat a best; a first play is not a best yet");
    let p = K.tkPb(r.tk, 2, "2026-12-17", t0 + 6 * D); assert.deepEqual(p.got, [[4, "pb", "2"]]);
    p = K.tkPb(p.tk, 5, "2026-12-17", t0 + 6 * D); assert.deepEqual(p.got, [[2, "pb", ""]], "3 a day");
    assert.equal(K.tkPb(p.tk, 1, "2026-12-17", t0).got.length, 0);
    assert.equal(K.tkPb(p.tk, 1, "2026-12-18", t0).got.length, 1, "a new day");
    assert.equal(K.tkPb(null, 3, "2026-12-18", t0).got.length, 0, "no tokens before they open the hub");
    // buying and wearing: looks only, enough tokens, once
    let k = p.tk; const bal = K.tkSlim(k).n;
    assert.equal(K.tkBuy(k, "nope").bad, "item"); assert.equal(K.tkBuy(k, "pe-dragon").bad, "short");
    let b = K.tkBuy(k, "ti-ninja"); assert.ok(b.tk); assert.equal(K.tkSlim(b.tk).n, bal - 15); assert.equal(b.tk.on.ti, "ti-ninja");
    assert.equal(K.tkBuy(b.tk, "ti-ninja").bad, "owned");
    assert.equal(K.tkWear(b.tk, "au", "ti-ninja").bad, "item"); assert.equal(K.tkWear(b.tk, "ti", "ti-boss").bad, "item", "not owned");
    assert.equal(K.tkWear(b.tk, "ti", null).tk.on.ti, undefined);
    // nothing odd gets in
    const junk = K.cleanTk({ e: -5, s: "x", own: ["ti-ninja", "ti-ninja", "evil", 4], on: { ti: "ti-star", au: "ti-ninja", zz: 1 }, h: [[1, 2, "hack", "x"], [1, 5, "give", "<b>"]], cr: ["a b", "ok"], pb: ["x", 9], lg: 9 });
    assert.deepEqual([junk.e, junk.s, junk.own, junk.on, junk.h.length, junk.cr, junk.pb, junk.lg], [0, 0, ["ti-ninja"], {}, 1, ["ok"], ["", 0], undefined]);
    assert.equal(K.tkGive(null, 99, "Anything I type", t0).got[0][0], K.TOKENS.giveMax); assert.equal(K.tkGive(null, 3, "Anything I type", t0).got[0][2], "Bonus");
    // a beaten boss keeps its week after the next one starts
    let bh = K.bossHit(null, 200, "2026-12-14", "2026-12-14", "Ava R.", "ava-r", 120, 50);
    bh = K.bossHit(bh.boss, 200, "2026-12-14", "2026-12-14", "Ben L.", "ben-l", 120, 51);
    assert.deepEqual(bh.boss.won, [["2026-12-14", 51]]);
    bh = K.bossHit(bh.boss, 200, "2026-12-21", "2026-12-21", "Ava R.", "ava-r", 3, 60);
    assert.deepEqual([bh.boss.won, bh.boss.lv, bh.boss.dmg], [[["2026-12-14", 51]], 2, 3]);

    // through the server: the welcome on opening the hub (one save), nothing saved on the next open
    const kidDoc = () => store.docs.get("hubKids/" + K.kidDocId(UID, "1st", "Ava R."));
    const before = kidDoc(); delete before.tk;
    let w = await hub({ op: "work", s: sA });
    assert.equal(w.tk.n, 10); assert.deepEqual(w.tk.got.map((g) => g[1]), ["welcome"]);
    const w0 = store.writes ? store.writes.n : 0;
    w = await hub({ op: "work", s: sA }); assert.equal(w.tk.got.length, 0); assert.equal(w.tk.n, 10);
    if (store.writes) assert.equal(store.writes.n - w0, 0, "no new tokens: no save");
    // the teacher gives tokens: fixed reasons, roster names only, 1 to 25
    await fails(hub({ op: "tGive", per: "1st", nms: ["Ava R."], n: 5 }, null), "permission-denied");
    await fails(hub({ op: "tGive", per: "1st", nms: ["Ava R."], n: 0 }, teacher), "invalid-argument");
    await fails(hub({ op: "tGive", per: "1st", nms: ["Nobody Here"], n: 5 }, teacher), "invalid-argument");
    const g = await hub({ op: "tGive", per: "1st", nms: ["Ava R.", "Ava R.", "Nobody Here"], n: 5, why: "Helping others" }, teacher);
    assert.deepEqual([g.given, g.n], [1, 5]);
    w = await hub({ op: "work", s: sA }); assert.equal(w.tk.n, 15); assert.deepEqual(w.tk.h[0].slice(1), [5, "give", "Helping others"]);
    const kids = await hub({ op: "tKids", per: "1st" }, teacher); assert.equal(kids.kids.find((x) => x.nm === "Ava R.").tk, 15);
    // buy and wear
    let bu = await hub({ op: "buy", s: sA, id: "pe-dragon" }); assert.equal(bu.bad, "short"); assert.equal(bu.tk.n, 15);
    bu = await hub({ op: "buy", s: sA, id: "ti-ninja" }); assert.ok(bu.ok); assert.deepEqual([bu.tk.n, bu.tk.on.ti], [0, "ti-ninja"]);
    let we = await hub({ op: "wear", s: sA, kind: "ti", id: null }); assert.equal(we.tk.on.ti, undefined);
    we = await hub({ op: "wear", s: sA, kind: "ti", id: "ti-ninja" }); assert.equal(we.tk.on.ti, "ti-ninja");
    // a code reset keeps their tokens
    await hub({ op: "tReset", per: "1st", nm: "Ava R." }, teacher);
    assert.deepEqual(K.tkSlim(kidDoc().tk).own, ["ti-ninja"]);
}
ok("tokens: a welcome, B or above and improvement (each assignment once, nothing from before they started), the class boss win for everyone, personal bests 3 a day, the teacher's give button (fixed reasons, roster names), buying and wearing looks; saved only when something new came in; a code reset keeps them");

/* ---------- Start together (Dec 17): the class game lobby ---------- */
{
    const B = await import("../../js/togetherCore.js");
    assert.deepEqual(B.TG, K.TG); assert.deepEqual(B.BLITZ_SETS, K.BLITZ_SETS);
    const t0 = clock, docs = [null, {}, { o: t0, set: "mul" }, { o: t0, set: "nope" }, { o: t0, set: "mul", at: t0 + 10e3, in: ["Ava R.", 4] }, { o: t0 - K.TG.life - 1, set: "mul" }];
    for (const d of docs) for (const dt of [-61e3, 0, 5e3, 11e3, 65e3, 75e3, 95e3, K.TG.life + 2e3]) assert.deepEqual(B.tgState(d, t0 + dt), K.tgState(d, t0 + dt));
    ok("the board's copy of the class game rules (js/togetherCore.js) is the same as the server's");

    const lob = { o: t0, set: "mul", at: 0, in: [] };
    assert.deepEqual([K.tgState(null, t0).st, K.tgState(lob, t0).st, K.tgState(Object.assign({}, lob, { at: t0 + 10e3 }), t0 + 5e3).st], ["none", "lobby", "count"]);
    const run = Object.assign({}, lob, { at: t0 + 10e3 });
    assert.deepEqual([K.tgState(run, t0 + 20e3).st, K.tgState(run, t0 + 80e3).st, K.tgState(run, t0 + 101e3).st], ["run", "done", "none"]);
    assert.equal(K.tgState(lob, t0 + K.TG.life + 1).st, "none");   // an open lobby closes itself after 20 minutes
    assert.equal(K.tgState(Object.assign({}, lob, { set: "<b>" }), t0).st, "none");
    const j1 = K.tgJoin(lob, "Ava R.", t0); assert.deepEqual(j1.in, ["Ava R."]);
    assert.equal(K.tgJoin(j1, "Ava R.", t0), null);                    // once each
    assert.equal(K.tgJoin(run, "Ben L.", t0 + 20e3), null);            // not after the start
    assert.equal(K.tgJoin(lob, "x".repeat(31), t0), null);   // names come from the signed-in session (the roster), never typed
    assert.equal(K.tgJoin({ o: t0, set: "mul", in: Array.from({ length: K.TG.max }, (_, i) => "Kid " + i + ".") }, "Ava R.", t0), null);
    ok("class game: lobby, countdown, run, then closed; it closes itself after 20 minutes; each name joins once, only before the run starts, 60 at most");

    // through the server: nothing open, then the teacher's board opens it (Ava signs in again: her code was reset above)
    const sA = (await hub({ op: "enter", k: L1st, nm: "Ava R.", code: "2580", again: "2580" })).s;
    const go = "teacher/" + UID + "/settings/go-" + K.perKey("1st");
    let g = await hub({ op: "game", k: L1st, nm: "Ava R." }); assert.equal(g.st, "none"); assert.equal(g.now, clock);
    await fails(hub({ op: "game", k: "nope" }), "invalid-argument");
    g = await hub({ op: "join", s: sA }); assert.equal(g.st, "none");
    assert.equal(store.docs.get(go), undefined, "joining nothing writes nothing");
    store.docs.set(go, { o: clock, set: "mul", at: 0, in: [] });
    clock += 3e3;   // past the 2-second cache
    g = await hub({ op: "game", k: L1st, nm: "Ava R." }); assert.deepEqual([g.st, g.set, g.n, g.in], ["lobby", "mul", 0, false]);
    g = await hub({ op: "join", s: sA }); assert.deepEqual([g.st, g.n, g.in], ["lobby", 1, true]);
    g = await hub({ op: "join", s: sA }); assert.equal(g.n, 1);
    assert.deepEqual(store.docs.get(go).in, ["Ava R."]);
    g = await hub({ op: "game", k: L1st, nm: "Ava R." }); assert.deepEqual([g.n, g.in], [1, true]);   // a join clears the cache
    // the teacher presses Start (a merge of at only): their name stays; a check is cached, so a full lobby reads little
    store.docs.set(go, Object.assign({}, store.docs.get(go), { at: clock + K.TG.lead }));
    clock += 3e3;
    g = await hub({ op: "game", k: L1st, nm: "Ava R." }); assert.deepEqual([g.st, g.at, g.in], ["count", store.docs.get(go).at, true]);
    clock += 15e3; g = await hub({ op: "game", k: L1st }); assert.equal(g.st, "run");
    g = await hub({ op: "join", s: sA }); assert.equal(g.st, "run");
    store.docs.delete(go); clock += 3e3;
}
ok("class game through the server: the check reads by the link with no session and is cached; Join adds the name once and only to an open game; the teacher's Start keeps the names");


/* ---------- Dec 17: more pets and Store-only extras that need a level ---------- */
{
    const SC = await import("../../js/storeCore.js");
    // every pet and extra has a drawing; extras cost more than any pet and each needs a level
    SC.ITEMS.filter((x) => x[1] === "pe").forEach((x) => assert.ok(SC.petSvg(x[0]).includes("<svg"), x[0] + " has a drawing"));
    const ex = SC.ITEMS.filter((x) => x[1] === "hd" || x[1] === "hn"), topPet = Math.max(...SC.ITEMS.filter((x) => x[1] === "pe").map((x) => x[2]));
    assert.equal(ex.length, 4); ex.forEach((x) => { assert.ok(SC.extraSvg(x[0]).includes("<svg"), x[0]); assert.ok(x[2] > topPet, x[0] + " costs more than any pet"); assert.ok(x[5] >= 2, x[0] + " needs a level"); });
    assert.equal(SC.levelOf("ex-crown"), Math.max(...ex.map((x) => x[5])), "the crown needs the highest level");
    assert.equal(SC.levelOf("pe-fox"), 0);
    // pure rules: the level comes before the price; a head extra and a hand extra can be worn together
    let k = null; for (let i = 0; i < 8; i++) k = K.tkGive(k, 25, "Bonus", T + i).tk;   // 200 tokens
    assert.equal(K.tkBuy(k, "ex-crown", { lv: 4 }).bad, "level"); assert.equal(K.tkBuy(k, "ex-crown", null).bad, "level");
    let b = K.tkBuy(k, "ex-halo", { lv: 4 }); assert.ok(b.tk); b = K.tkBuy(b.tk, "ex-balloon", { lv: 4 }).bad; assert.equal(b, "short");
    b = K.tkBuy(k, "ex-balloon", { lv: 2 }); assert.ok(b.tk); const both = K.tkWear(b.tk, "hd", "ex-halo"); assert.equal(both.bad, "item", "can't wear one they don't own");
    let k2 = K.tkBuy(k, "ex-balloon", { lv: 2 }).tk; for (let i = 0; i < 4; i++) k2 = K.tkGive(k2, 25, "Bonus", T + 99 + i).tk;
    k2 = K.tkBuy(k2, "ex-trophy", { lv: 3 }).tk; assert.equal(K.tkSlim(k2).on.hn, "ex-trophy");
    k2 = K.tkWear(k2, "hn", "ex-balloon").tk; assert.deepEqual(K.tkSlim(k2).on, { hn: "ex-balloon" });
    assert.equal(K.tkBuy(k, "pe-fox", null).tk.on.pe, "pe-fox", "pets need no level");
    // through the server: the level is read from their game record (locks cracked), only for extras
    const sA = (await hub({ op: "enter", k: L1st, nm: "Ava R.", code: "2580", again: "2580" })).s;
    for (let i = 0; i < 4; i++) await hub({ op: "tGive", per: "1st", nms: ["Ava R."], n: 25, why: "Bonus" }, teacher);
    let r = await hub({ op: "buy", s: sA, id: "ex-balloon" }); assert.equal(r.bad, "level", "Ava has 1 lock cracked, the balloon needs Level 2");
    const pp = "teacher/" + UID + "/profiles/1st", prof = JSON.parse(JSON.stringify(store.docs.get(pp)));
    prof.kids["ava-r"].t["8.17"] = { l: "8.17", a: 20, r: 15, h: "1111111111", d: 4, m: "2026-12-15" }; store.docs.set(pp, prof);
    r = await hub({ op: "buy", s: sA, id: "ex-balloon" }); assert.ok(r.ok); assert.equal(r.tk.on.hn, "ex-balloon");
    r = await hub({ op: "buy", s: sA, id: "ex-trophy" }); assert.equal(r.bad, "level");
    r = await hub({ op: "wear", s: sA, kind: "hn", id: null }); assert.equal(r.tk.on.hn, undefined);
}
ok("more pets and Store-only extras: every pet and extra is drawn; extras cost more than any pet and need a level, the crown the highest; the server checks the level from locks cracked before the price; a head and a hand extra are separate slots");
/* ---------- Dec 17: hub hours. Outside the teacher's window, and all day with no school, the extras are closed ---------- */
{
    const yr = { first: "2026-08-06", last: "2027-05-21", off: [["2026-12-21", "2027-01-04"]] };
    const hrs = { on: true, s: "08:00", e: "15:30", tz: "America/Chicago", yr };
    const at = (s) => Date.parse(s);
    assert.equal(K.hoursNow(null, at("2027-01-13T02:00:00Z")).open, true);                       // never turned on: open, as before
    assert.equal(K.hoursNow(Object.assign({}, hrs, { on: false }), at("2027-01-13T02:00:00Z")).open, true);
    let h = K.hoursNow(hrs, at("2027-01-13T13:14:00Z"));                                         // Wed 7:14 AM Chicago
    assert.deepEqual([h.open, h.why, h.until], [false, "before", at("2027-01-13T14:00:00Z")]);
    h = K.hoursNow(hrs, at("2027-01-13T14:05:00Z")); assert.deepEqual([h.open, h.until], [true, at("2027-01-13T21:30:00Z")]);
    assert.deepEqual([K.hoursNow(hrs, at("2027-01-13T21:29:00Z")).open, K.hoursNow(hrs, at("2027-01-13T21:30:00Z")).why], [true, "after"]);
    assert.equal(K.hoursNow(hrs, at("2027-01-13T21:35:00Z"), null, K.HOURS.grace).open, true);   // a game finished just after closing still saves
    assert.equal(K.hoursNow(hrs, at("2027-01-16T16:00:00Z")).why, "weekend");
    assert.equal(K.hoursNow(hrs, at("2026-12-22T16:00:00Z")).why, "off");                         // winter break on the school year
    assert.equal(K.hoursNow(hrs, at("2027-06-02T16:00:00Z")).why, "off");                         // after the last day
    assert.equal(K.hoursNow(hrs, at("2027-01-13T16:00:00Z"), { days: [{ date: "2027-01-13", school: false }] }).why, "plan");   // marked no school on the week plan
    assert.equal(K.hoursNow(Object.assign({}, hrs, { yr: null }), at("2026-12-22T16:00:00Z")).open, true);   // no school year sent: only weekends and the week plan
    assert.equal(K.hoursNow(hrs, at("2027-01-14T03:00:00Z")).why, "after");                        // 9 PM Wednesday in Chicago is still Wednesday there
    assert.equal(K.cleanHours({ on: true, s: "15:30", e: "08:00", tz: "America/Chicago" }).on, false);
    assert.equal(K.cleanHours({ on: true, s: "08:00", e: "15:30", tz: "Mars/Base" }).on, false);
    assert.match(K.closedWords({ why: "after", s: "08:00", e: "15:30" }), /8:00 AM to 3:30 PM/); assert.match(K.closedWords({ why: "off" }), /No school today/);
    ok("hours: before, during and after the window in the teacher's time zone; weekends, days off on the school year and no-school days on the week plan; 15 minutes' grace for a game's save");

    // the teacher's switch: theirs only, a start before the end, a real time zone
    const set = (o) => Object.assign({ op: "tHours", on: true, s: "08:00", e: "15:30", tz: "America/Chicago", yr }, o);
    await fails(hub(set(), null), "permission-denied");
    await fails(hub(set({ on: "yes" }), teacher), "invalid-argument");
    await fails(hub(set({ s: "15:30", e: "08:00" }), teacher), "invalid-argument");
    await fails(hub(set({ s: "8am" }), teacher), "invalid-argument");
    await fails(hub(set({ tz: "Mars/Base" }), teacher), "invalid-argument");
    let r = await hub(set({ yr: { first: "2026-08-06", last: "2027-05-21", off: [["2026-12-21", "2027-01-04"], ["bad"], "x"] } }), teacher);
    assert.deepEqual(r.hrs, { on: true, s: "08:00", e: "15:30", tz: "America/Chicago", yr: true });
    assert.deepEqual(store.docs.get("hubTeach/" + UID).hrs.yr.off, [["2026-12-21", "2027-01-04"]]);
    assert.deepEqual((await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).hrs, r.hrs);

    // a school day before the window: assignments work, every extra is refused, nothing is written
    const base = new Date(clock + 864e5); while (base.getUTCDay() !== 3) base.setTime(base.getTime() + 864e5);
    const wed = base.toISOString().slice(0, 10), ct = (hm) => Date.parse(wed + "T" + hm + ":00-06:00");
    assert.ok(wed > yr.first && wed < yr.last && wed < "2027-03-14", wed);   // standard time, in the school year
    clock = ct("07:10");
    const sH = (await hub({ op: "enter", k: L1st, nm: "Ava R.", code: "2580", again: "2580" })).s;
    let w = await hub({ op: "work", s: sH });
    assert.deepEqual([w.hrs.on, w.hrs.open, w.hrs.why, w.hrs.until], [true, false, "before", ct("08:00")]);
    assert.ok(Array.isArray(w.items));
    const prof0 = JSON.stringify(store.docs.get(profPath)), kids0 = JSON.stringify([...store.docs.entries()].filter(([k]) => k.startsWith("hubKids/")));
    await fails(hub({ op: "style", s: sH, style: look }), "failed-precondition", /school hours, 8:00 AM to 3:30 PM/);
    await fails(hub({ op: "look", s: sH, lk: "x" }), "failed-precondition");
    await fails(hub({ op: "buy", s: sH, id: "ti-ninja" }), "failed-precondition");
    await fails(hub({ op: "wear", s: sH, id: "ti-ninja" }), "failed-precondition");
    await fails(hub({ op: "arcade", s: sH, id: "batchhr1", runs: [run("golf", 9, 7, 5, 6)] }), "failed-precondition");
    assert.deepEqual(await hub({ op: "board", s: sH, date: wed }), { off: true, closed: true });
    assert.equal((await hub({ op: "join", s: sH })).closed, true);
    assert.equal(JSON.stringify(store.docs.get(profPath)), prof0, "nothing saved to the profile");
    assert.equal(JSON.stringify([...store.docs.entries()].filter(([k]) => k.startsWith("hubKids/"))), kids0, "no tokens or looks saved");

    // in the window: open; just after it the Arcade save still counts for 15 minutes, the Store does not
    clock = ct("09:00"); w = await hub({ op: "work", s: sH }); assert.deepEqual([w.hrs.open, w.hrs.until], [true, ct("15:30")]);
    assert.ok((await hub({ op: "style", s: sH, style: look })).style);
    clock = ct("15:40");
    assert.ok((await hub({ op: "arcade", s: sH, id: "batchhr2", runs: [run("golf", 9, 7, 5, 6)] })).ok);
    await fails(hub({ op: "style", s: sH, style: look }), "failed-precondition");
    clock = ct("15:50"); await fails(hub({ op: "arcade", s: sH, id: "batchhr3", runs: [run("golf", 9, 7, 5, 6)] }), "failed-precondition");

    // the next day marked no school on the week plan: closed all day
    const thu = new Date(Date.parse(wed + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
    const pm = K.mondayOfDay(wed), pd = [0, 1, 2, 3, 4].map((i) => new Date(Date.parse(pm + "T00:00:00Z") + i * 864e5).toISOString().slice(0, 10));
    store.docs.set("teacher/" + UID + "/plans/wk-hrs", { id: "wk-hrs", monday: pm, days: pd.map((date) => ({ date, school: date !== thu })), classes: {}, at: 9 });
    clock = Date.parse(thu + "T10:00:00-06:00");
    w = await hub({ op: "work", s: sH }); assert.deepEqual([w.hrs.open, w.hrs.why], [false, "plan"]);
    await fails(hub({ op: "buy", s: sH, id: "ti-ninja" }), "failed-precondition", /No school today/);
    store.docs.delete("teacher/" + UID + "/plans/wk-hrs");

    // off again: everything open at any hour
    r = await hub(set({ on: false }), teacher); assert.equal(r.hrs.on, false);
    clock = Date.parse(thu + "T22:00:00-06:00"); w = await hub({ op: "work", s: sH }); assert.equal(w.hrs.open, true);
    assert.ok((await hub({ op: "style", s: sH, style: look })).style);
}
ok("hours through the server: the teacher's switch (theirs only, checked), work says when it opens and closes, outside the window style, look, buy, wear, the Arcade save, the boards and Join are refused with nothing written; the Arcade gets 15 minutes' grace; a no-school day on the week plan locks all day; off opens everything");

/* ---------- Dec 18: kid rooms (a student opens a 1v1 or group Fact Blitz room; classmates join with a code) ---------- */
{
    const t0 = clock, R = (o) => Object.assign({ uid: UID, per: "1st", code: "4321", host: "Ava R.", cap: 2, set: "mul", o: t0, at: 0, in: ["Ava R."], sc: {} }, o);
    assert.equal(K.roomState(null, t0).st, "none");
    assert.equal(K.roomState(R(), t0).st, "lobby");
    assert.equal(K.roomState(R({ cap: 3 }), t0).st, "none");          // 2 or 6 only
    assert.equal(K.roomState(R({ code: "12" }), t0).st, "none");
    assert.equal(K.roomState(R(), t0 + K.ROOM.life + 1).st, "none");   // a waiting room closes itself after 10 minutes
    const j = K.roomJoin(R(), "Ben L.", t0).doc; assert.deepEqual(j.in, ["Ava R.", "Ben L."]);
    assert.deepEqual(K.roomJoin(j, "Cara D.", t0), { why: "full" });   // 1v1 holds 2
    assert.deepEqual(K.roomJoin(j, "Ben L.", t0), { doc: null });      // already in
    assert.equal(K.roomStart(R(), "Ava R.", t0), null);                 // needs 2 players
    assert.equal(K.roomStart(j, "Ben L.", t0), null);                   // only the host starts
    const go = K.roomStart(j, "Ava R.", t0); assert.equal(go.at, t0 + K.ROOM.lead);
    assert.deepEqual(K.roomJoin(go, "Cara D.", t0 + 1e3), { why: "started" });
    assert.deepEqual([K.roomState(go, t0 + 5e3).st, K.roomState(go, go.at + 10e3).st, K.roomState(go, go.at + 70e3).st, K.roomState(go, go.at + K.ROOM.run + K.ROOM.tail + 1).st], ["count", "run", "done", "none"]);
    assert.equal(K.roomScore(go, "Ava R.", 20, go.at + 30e3), null);    // not before the run ends
    const s1 = K.roomScore(go, "Ava R.", 20, go.at + 61e3); assert.deepEqual(s1.sc, { "Ava R.": 20 });
    assert.equal(K.roomScore(s1, "Ava R.", 40, go.at + 62e3), null);    // once each
    assert.equal(K.roomScore(s1, "Cara D.", 9, go.at + 62e3), null);    // only players in the room
    assert.deepEqual(K.roomScore(s1, "Ben L.", 9999, go.at + 62e3).sc["Ben L."], K.ROOM.scoreMax);
    assert.deepEqual(K.roomLeave(R(), "Ava R.", t0), { close: true });  // the host leaving closes it
    assert.deepEqual(K.roomLeave(j, "Ben L.", t0).doc.in, ["Ava R."]);
    assert.deepEqual(K.roomLeave(go, "Ben L.", go.at + 10e3).doc.sc, { "Ben L.": 0 });   // Dec 21: leaving mid-run counts as 0, so nobody waits on them
    assert.deepEqual(K.roomLeave(go, "Ava R.", go.at - 2e3).doc.sc, { "Ava R.": 0 });    // the host too, during the count
    assert.deepEqual(K.roomLeave(s1, "Ava R.", go.at + 62e3), {});       // the host can't wipe the room while a score is still coming
    assert.deepEqual(K.roomLeave(K.roomScore(s1, "Ben L.", 9, go.at + 62e3), "Ava R.", go.at + 63e3), { close: true });
    assert.deepEqual(K.roomScore(go, "Ben L.", 6, go.at + 12e3, 11e3).sc, { "Ben L.": 6 });   // stopped early: 11 seconds of answers, 12 have passed
    assert.equal(K.roomScore(go, "Ben L.", 6, go.at + 2e3, 11e3), null);                      // more answers than time: not yet
    assert.deepEqual(K.roomView(K.roomState(go, t0), "Ben L.", t0).sc, {});   // scores show only once the run starts
}
ok("kid rooms: 1v1 holds 2 and a group 6; only the host starts, with 2 or more; no joining after the start; each player's right answers post once, after the run; the host leaving closes the room; a waiting room closes itself after 10 minutes");
{
    const L1st = (await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).links["1st"], L5 = (await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).links["5th"];
    const signIn = async (k, per, nm) => { await hub({ op: "tReset", per, nm }, teacher); return (await hub({ op: "enter", k, nm, code: "4680", again: "4680" })).s; };
    const sA = await signIn(L1st, "1st", "Ava R."), sB = await signIn(L1st, "1st", "Ben L."), sC = await signIn(L1st, "1st", "Cara D."), sE = await signIn(L5, "5th", "Eve H.");
    const path = "hubRooms/" + K.kidDocId(UID, "1st", "Ava R.");
    await fails(hub({ op: "rOpen", s: sA, cap: 3, set: "mul" }), "invalid-argument");
    let r = await hub({ op: "rOpen", s: sA, cap: 2, set: "mul" });
    assert.deepEqual([r.st, r.cap, r.set, r.nms, r.me], ["lobby", 2, "mul", ["Ava R."], true]); assert.ok(K.okCode(r.code));
    const code = r.code; assert.equal(store.docs.get(path).code, code);
    assert.deepEqual(await hub({ op: "rJoin", s: sE, code }), { bad: "That code isn't open in your class right now." });   // another period can't find it
    assert.deepEqual(await hub({ op: "rJoin", s: sB, code: "12" }), { bad: "Type the 4-digit code." });
    r = await hub({ op: "rJoin", s: sB, code }); assert.deepEqual([r.nms, r.in, r.me], [["Ava R.", "Ben L."], true, false]);
    assert.deepEqual(await hub({ op: "rJoin", s: sC, code }), { bad: "That room is full." });
    r = await hub({ op: "room", k: L1st, code, nm: "Ben L." }); assert.deepEqual([r.st, r.in], ["lobby", true]);
    assert.equal((await hub({ op: "room", k: L1st, code: "0000" })).st, "none");
    r = await hub({ op: "rStart", s: sB }); assert.equal(r.st, "none");  // Ben has no room of his own to start
    r = await hub({ op: "rStart", s: sA }); assert.equal(r.st, "count"); const at = r.at;
    await fails(hub({ op: "rOpen", s: sA, cap: 6, set: "sq" }), "failed-precondition");   // not mid-game
    clock = at + 61e3;
    const deck = F.deck("mul", 12, 7, 30), lg = (k, w) => deck.slice(0, k).map((f, i) => F.logItem(f, i < w ? "0" : String(F.answerOf(f)), 1800));
    r = await hub({ op: "rScore", s: sA, code, lg: lg(25, 3) }); assert.deepEqual(r.sc, { "Ava R.": 22 });
    r = await hub({ op: "rScore", s: sA, code, lg: lg(30, 0) }); assert.equal(r.sc["Ava R."], 22);   // once
    r = await hub({ op: "rScore", s: sB, code, lg: deck.slice(0, 20).map((f) => F.logItem(f, String(F.answerOf(f)), 20)) }); assert.equal(r.sc["Ben L."], 0);   // a faked log scores 0
    r = await hub({ op: "room", k: L1st, code, nm: "Ava R." }); assert.equal(r.st, "done");
    await hub({ op: "rLeave", s: sA, code }); assert.equal(store.docs.get(path), undefined);   // the host closes it

    // a group room: up to 6; a player leaves the lobby; the host closes it from the lobby
    r = await hub({ op: "rOpen", s: sA, cap: 6, set: "sq" }); const c2 = r.code;
    await hub({ op: "rJoin", s: sB, code: c2 }); r = await hub({ op: "rJoin", s: sC, code: c2 }); assert.equal(r.nms.length, 3);
    await hub({ op: "rLeave", s: sC, code: c2 }); assert.deepEqual(store.docs.get(path).in, ["Ava R.", "Ben L."]);
    // the Arcade switch off for the period, then outside school hours: nothing opens or joins
    store.docs.set("hubTeach/" + UID, Object.assign({}, store.docs.get("hubTeach/" + UID), { arcOff: { "1st": true } })); clock += 21e3;
    await fails(hub({ op: "rJoin", s: sC, code: c2 }), "failed-precondition", /turned the Arcade off/);
    await fails(hub({ op: "rOpen", s: sC, cap: 2, set: "sq" }), "failed-precondition");
    const td = store.docs.get("hubTeach/" + UID); delete td.arcOff; store.docs.set("hubTeach/" + UID, td); clock += 21e3;
    await hub({ op: "tHours", on: true, s: "08:00", e: "15:30", tz: "America/Chicago", yr: [] }, teacher);
    clock += 21e3; const before = JSON.stringify(store.docs.get(path));
    assert.equal((await hub({ op: "work", s: sC })).hrs.open, false);   // 10 PM
    await fails(hub({ op: "rJoin", s: sC, code: c2 }), "failed-precondition");
    assert.equal(JSON.stringify(store.docs.get(path)), before);
    await hub({ op: "tHours", on: false, s: "08:00", e: "15:30", tz: "America/Chicago", yr: [] }, teacher); clock += 21e3;
    await hub({ op: "rLeave", s: sA, code: c2 }); assert.equal(store.docs.get(path), undefined);
}
ok("kid rooms through the server: a code only finds rooms in the same period; 1v1 fills at 2; only the host's Start works; one room at a time, not changed mid-game; the server scores each log itself, once; leave and close; the Arcade switch and school hours stop opening and joining");

/* ---------- Dec 18: Teacher sign-in (the teacher's own PIN on a class page, games only, nothing counts) ---------- */
{
    ["1234", "0000", "98765", "2468", "13579135"].forEach((p) => assert.equal(K.okPin(p), true, p));
    ["123", "123456789", "12a4", "", null, 1234].forEach((p) => assert.equal(K.okPin(p), false, String(p)));
    ["1111", "1234", "4321", "56789", "0123456"].forEach((p) => assert.equal(K.weakPin(p), true, p));
    ["2580", "1357", "804512"].forEach((p) => assert.equal(K.weakPin(p), false, p));
    assert.equal(K.cleanTName("  Mx.   Park "), "Mx. Park"); assert.equal(K.cleanTName("Ms. O'Neil-Ruiz"), "Ms. O'Neil-Ruiz");
    ["", "A", "<b>", "1 Teacher", "x".repeat(21)].forEach((s) => assert.equal(K.cleanTName(s), "", s));
    assert.equal(K.tgState({ o: clock, set: "mul", at: 0, in: ["Ava R.", "Mx. Park"], tch: "Mx. Park" }, clock).tch, "Mx. Park");
    assert.equal(K.tgState({ o: clock, set: "mul", at: 0, in: ["Ava R."], tch: "Mx. Park" }, clock).tch, "");   // only a name in the game

    const L1st = (await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).links["1st"];
    assert.deepEqual((await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).tp, { on: false, nm: "", lock: 0, fails: 0 });
    assert.deepEqual(await hub({ op: "tEnter", k: L1st, pin: "2580" }), { none: 1 });   // no PIN set yet
    await fails(hub({ op: "tPin", pin: "1111", nm: "Mx. Park" }, teacher), "invalid-argument", /too easy/);
    await fails(hub({ op: "tPin", pin: "2580", nm: "" }, teacher), "invalid-argument");
    await fails(hub({ op: "tPin", pin: "2580", nm: "Mx. Park" }, { uid: "someoneElse" }), "permission-denied");
    let r = await hub({ op: "tPin", pin: "258036", nm: "Mx. Park" }, teacher);
    assert.deepEqual(r.tp, { on: true, nm: "Mx. Park", lock: 0, fails: 0 });
    const tp = store.docs.get("hubTeach/" + UID).tp; assert.ok(tp.h && tp.s && !JSON.stringify(tp).includes("258036"), "only a salted hash is kept");

    // sign in on a class page: a teacher session plays games only
    r = await hub({ op: "tEnter", k: L1st, pin: "258036" }); assert.deepEqual([r.nm, r.per, r.t], ["Mx. Park", "1st", 1]);
    const sT = r.s, sess = [...store.docs.entries()].find(([p, v]) => p.startsWith("hubSess/") && v.t === 1);
    assert.equal(sess[1].kid, K.teachDocId(UID, "1st"));
    const w = await hub({ op: "work", s: sT }); assert.deepEqual([w.t, w.items, w.arc, w.hrs.open], [1, [], true, true]);
    await fails(hub({ op: "style", s: sT, st: {} }), "failed-precondition", /Teacher sign-in/);
    await fails(hub({ op: "buy", s: sT, id: "cap1" }), "failed-precondition", /Teacher sign-in/);
    const before = JSON.stringify([store.docs.get("teacher/" + UID + "/profiles/1st"), store.docs.get("teacher/" + UID + "/boss/" + K.perKey("1st"))]);
    const deck = F.deck("mul", 12, 7, 30);
    r = await hub({ op: "arcade", s: sT, runs: [{ g: "slope", id: "t1", r: 7, n: 8 }], blitz: [{ set: "mul", id: "tb1", lg: deck.slice(0, 20).map((f) => F.logItem(f, String(F.answerOf(f)), 1800)) }] });
    assert.deepEqual(r, { ok: true, xp: 0, t: 1 });
    assert.equal(JSON.stringify([store.docs.get("teacher/" + UID + "/profiles/1st"), store.docs.get("teacher/" + UID + "/boss/" + K.perKey("1st"))]), before, "no XP, boss hits or tokens");
    assert.equal([...store.docs.keys()].filter((p) => p.startsWith("hubKids/") && p.includes("~teacher")).length, 0);

    // Start together and kid rooms: the teacher joins as a player, marked, even with the Arcade off for the period
    store.docs.set("hubTeach/" + UID, Object.assign({}, store.docs.get("hubTeach/" + UID), { arcOff: { "1st": true } })); clock += 21e3;
    const go = "teacher/" + UID + "/settings/go-" + K.perKey("1st");
    store.docs.set(go, { o: clock, set: "mul", at: 0, in: ["Ava R."] });
    r = await hub({ op: "join", s: sT }); assert.deepEqual([r.st, r.n, r.in, r.tch], ["lobby", 2, true, "Mx. Park"]);
    assert.equal(store.docs.get(go).tch, "Mx. Park");
    clock += 3e3; assert.equal((await hub({ op: "game", k: L1st })).tch, "Mx. Park");
    store.docs.delete(go);
    r = await hub({ op: "rOpen", s: sT, cap: 2, set: "mul" }); assert.equal(r.tch, "Mx. Park");
    await hub({ op: "rLeave", s: sT, code: r.code });
    const td = store.docs.get("hubTeach/" + UID); delete td.arcOff; store.docs.set("hubTeach/" + UID, td); clock += 21e3;

    // wrong PINs lock like a student's code; the Remote's check shares the lock; Students > Codes unlocks it
    for (let i = 1; i < K.LOCK_AT; i++) assert.equal((await hub({ op: "tEnter", k: L1st, pin: "999999" })).left, K.LOCK_AT - i);
    r = await hub({ op: "tEnter", k: L1st, pin: "999999" }); assert.ok(r.locked && /wrong PIN/.test(r.msg));
    assert.ok((await hub({ op: "tEnter", k: L1st, pin: "258036" })).locked, "locked even with the right PIN");
    assert.ok((await hub({ op: "tCheck", pin: "258036" }, teacher)).locked);
    assert.equal((await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).tp.fails, K.LOCK_AT);
    await hub({ op: "tPin", unlock: true }, teacher);
    assert.deepEqual(await hub({ op: "tCheck", pin: "258036" }, teacher), { ok: 1, nm: "Mx. Park" });
    assert.equal((await hub({ op: "tCheck", pin: "111222" }, teacher)).bad, "wrong");

    // a game name that matches a student in that class is refused; a name change keeps the PIN and the session
    await hub({ op: "tPin", nm: "Ava R." }, teacher);
    await fails(hub({ op: "tEnter", k: L1st, pin: "258036" }), "failed-precondition", /has the name/);
    await hub({ op: "tPin", nm: "Mx. Park" }, teacher);
    assert.equal((await hub({ op: "work", s: sT })).t, 1);
    // tForget never signs the teacher out; a new PIN does
    await hub({ op: "tForget" }, teacher); assert.equal((await hub({ op: "work", s: sT })).t, 1);
    await hub({ op: "tPin", pin: "804512", nm: "Mx. Park" }, teacher); clock += 21e3;
    await fails(hub({ op: "work", s: sT }), "unauthenticated");
    await hub({ op: "tPin", pin: null }, teacher);
    assert.deepEqual(await hub({ op: "tEnter", k: L1st, pin: "804512" }), { none: 1 });
    assert.equal((await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).tp.on, false);
}
ok("Teacher sign-in: the teacher's own PIN (4 to 8 numbers, not too easy, only its hash kept), set on Students > Codes; on a class page it opens a games-only session: no work, looks or Store, no XP, boss hits or tokens; it joins class games and rooms marked as the teacher, even with the Arcade off; wrong PINs lock like a code and the Remote's check shares the lock; a student's name is refused; a new PIN signs it out");

/* ---------- Dec 21: what the live database can hold ---------- */
{
    const S = await import("../../functions-hub/store.js"), { realOk } = await import("./fixture.mjs");
    const v = { a: [[1, "x"], [2, ["y", 3]]], b: { c: [{ d: [[5]] }] }, e: [], f: ["2026-12-14", 4], g: null };
    assert.deepEqual(S.unpack(S.pack(v)), v); realOk(S.pack(v));
    assert.throws(() => realOk({ feed: [["Ava R.", 5, 9]] }), /list inside a list/);
    const Bc = await import("../../js/bossCore.js");
    const hit = K.bossHit(null, 500, "2026-12-14", "2026-12-15", "Ava R.", "ava-r", 7, 99).boss;
    assert.deepEqual(Bc.bossNow(S.pack(hit), 500, "2026-12-14").feed, [["Ava R.", 7, 99]]);   // the board reads the document as the database keeps it
    // saves to one document take turns; a failed one doesn't stop the next
    let live = 0, most = 0, val = null;
    const db = { doc: (p) => p, runTransaction: async (fn) => { live++; most = Math.max(most, live); await new Promise((r) => setTimeout(r, 1)); try { return await fn({ get: async () => ({ exists: !!val, data: () => val }), set: (r, d) => { val = d; } }); } finally { live--; } } };
    const st = S.makeStore(db), rs = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => st.tx("a/b", (c) => { if (i === 5) throw new Error("no"); return { data: { n: ((c && c.n) || 0) + 1 }, out: i }; })));
    assert.deepEqual([most, val.n, rs.filter((r) => r.status === "rejected").length], [1, 19, 1]);
}
ok("the live database can hold every save: small lists inside lists are packed and come back the same, the board reads the boss as kept, and saves to one document take turns");
/* ---------- Dec 21: a new teacher's classes (ids c1, c2) show by the teacher's own name ---------- */
{
    assert.deepEqual([K.gradeOf(K.gradeWords("c1", "")), K.gradeOf(K.gradeWords("c2", "Math 6")), K.gradeOf(K.gradeWords("8th-acc", "x")), K.gradeOf(K.gradeWords("c1", "Pre-Algebra"))], [0, 6, 8, 0]);
    const L = await hub({ op: "tLinks", pers: [["1st", "8th", "8th Grade"], ["5th", "c2", " Math  6 <b>"]] }, teacher);
    assert.equal((await hub({ op: "names", k: L.links["5th"] })).lb, "Math 6 b"); assert.equal((await hub({ op: "names", k: L.links["1st"] })).lb, "8th Grade");
}
ok("a class shows by the teacher's own name, and an id like c1 is never read as 1st grade");

/* ---------- Dec 22 audit ---------- */
{
    const day = "2026-12-22", R = K.cleanRuns([{ g: "golf", n: 5, r: 5, st: 5, hi: 5 }]); let kid = { nm: "Kai", xp: 100 };
    const save = (id) => { const o = K.arcadeApply(kid, R, day, id); kid = o.kid; return o; };
    assert.equal(save("batchaa1").xp, 25); assert.equal(save("batchbb2").xp, 25);
    const late = save("batchaa1"); assert.equal(late.xp, 0); assert.equal(late.again, true); assert.equal(kid.xp, 150); assert.equal(kid.ar.g.golf.n, 2);
    for (let i = 0; i < 14; i++) save("batchzz" + (10 + i)); assert.equal(kid.ar.ls.length, K.BATCHES); assert.equal(kid.ar.ls.at(-1), "batchzz23");
    // a record saved before Dec 22 has only its last batch
    kid = { nm: "Kai", xp: 100, ar: { d: day, dx: 25, ds: 0, lb: "batchold", wk: K.weekOf(day), wx: 25, g: { golf: { b: 5, hi: 5, n: 1, r: 5 } } } };
    assert.equal(save("batchold").xp, 0); assert.ok(save("batchnew").xp > 0); assert.equal(save("batchold").xp, 0); assert.deepEqual(kid.ar.ls, ["batchold", "batchnew"]);
}
ok("a batch of Arcade rounds sent again later, after another batch from another Chromebook, still counts once");
{
    const g = (lb) => K.gradeOf(K.gradeWords("c1", lb));
    assert.deepEqual(["Period 2 Math 7", "7th Grade Period 3", "3rd Period Math 8", "Block 4 - Grade 6", "Room 12 8th", "Per. 5", "Math 7", "Algebra 1 Period 6", "8th Algebra 1", "Algebra 1", "Math 7 Block A", "Math 6 Per. A", "Pre-Algebra 8", "Integrated Math 8", "3rd Period 7th Grade", "4th Block 8th Grade", "Class 7"].map(g), [7, 7, 8, 6, 8, 0, 7, 0, 8, 0, 7, 6, 8, 8, 7, 8, 7]);
}
ok("a period, block or room number in a class name is never read as the grade");


// ---- Dec 22: a teacher gives a period a Depth Finder dive on one standard ----
{   // its own copy of the pretend database, so nothing above or below moves
    let clock = T + 3 * 864e5; const store = fakeStore(seed), hub = makeHub(store, { now: () => clock, approved: async (t) => t.email === "teacher@x.org" });
    const link = (await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).links["1st"], sA = (await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580", again: "2580" })).s;
    const guest = { uid: "guest123456", token: { firebase: { sign_in_provider: "anonymous" } } }, dive = (std, wh = teacher) => hub({ op: "tDive", per: "1st", std }, wh), done = (wh = teacher, per = "1st") => hub({ op: "tDiveDone", per }, wh);
    for (const who of [null, guest]) { await fails(dive("8.11", who), "permission-denied"); await fails(done(who), "permission-denied"); }
    for (const bad of [{ per: "1st" }, { per: "1st", std: "" }, { per: "1st", std: "<b>" }, { per: "", std: "8.11" }]) await fails(hub(Object.assign({ op: "tDive" }, bad), teacher), "invalid-argument");
    await fails(done(teacher, ""), "invalid-argument"); const keep = JSON.parse(JSON.stringify(store.docs.get("hubTeach/" + UID)));
    assert.equal((await hub({ op: "board", s: sA })).dive, undefined); assert.deepEqual(await done(), { dive: null, kids: [] }); assert.deepEqual((await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).dive, {});
    // a dive before it was given doesn't count for it, a full one after does, half of one doesn't
    const q = (n, r = n) => Array.from({ length: n }, (_, i) => ["Depth 8.11", 2, i < r ? 1 : 0]), save = async (id, r) => { clock += 7000; return hub({ op: "arcade", s: sA, id, runs: [{ g: "depth", st: 1, std: "8.11", ...r }] }); }, day = 864e5;
    await save("diveaaa1", { q: q(7, 3), ft: 9000 }); clock += 2 * day;
    assert.deepEqual(await dive("8.11"), { dive: { s: "8.11", at: clock } }); assert.deepEqual((await hub({ op: "tLinks", pers: [["1st", "8th"], ["5th", "7th"]] }, teacher)).dive, { "1st": { s: "8.11", at: clock } });
    const now = store.docs.get("hubTeach/" + UID); assert.deepEqual(now.links, keep.links); assert.deepEqual(now.arcOff, keep.arcOff);
    assert.deepEqual((await hub({ op: "board", s: sA })).dive, { s: "8.11", at: clock }, "her page is told"); let D = await done(); assert.deepEqual(D.kids.map((x) => x.nm), ["Ava R.", "Ben L.", "Cara D."]); assert.deepEqual(D.kids[0], { nm: "Ava R.", ft: 9000, done: false }); assert.deepEqual(D.kids[1], { nm: "Ben L.", ft: 0, done: false });
    await save("diveaaa2", { q: q(3), ft: 12000 }); assert.deepEqual((await done()).kids[0], { nm: "Ava R.", ft: 12000, done: false }, "leaving halfway isn't done, but its depth counts");
    await save("diveaaa3", { q: [...q(6), ["Depth 8.12", 2, 1]], ft: 30000 }); assert.deepEqual((await done()).kids[0], { nm: "Ava R.", ft: 12000, done: false }, "a mixed dive isn't one on that standard");
    const me = (await save("diveaaa4", { q: q(7, 2), ft: 5000 })).me; assert.deepEqual((await done()).kids[0], { nm: "Ava R.", ft: 12000, done: true }, "a full one is done, and the best stays"); assert.equal(JSON.stringify(me).includes("12000"), true, "her page gets her best on it back");
    assert.deepEqual(await dive(null), { dive: null }); assert.equal((await hub({ op: "board", s: sA })).dive, undefined); assert.deepEqual(await done(), { dive: null, kids: [] });
}
ok("a teacher gives a period a dive on one standard and sees who has done a full one since; a mixed or half dive isn't one; the best on it only goes up");

// ---- Dec 22: a teacher can close the Wardrobe (the Store and Make it yours) for one period ----
{   // its own copy of the pretend database, so nothing above moves
    let clock = T; const store = fakeStore(seed), hub = makeHub(store, { now: () => clock, approved: async (t) => t.email === "teacher@x.org" });
    const pers = [["1st", "8th"], ["5th", "7th"]], links = async () => hub({ op: "tLinks", pers }, teacher), L = (await links()).links, rec = "hubTeach/" + UID, go = (p) => "teacher/" + UID + "/settings/go-" + K.perKey(p);
    const sA = (await hub({ op: "enter", k: L["1st"], nm: "Ava R.", code: "2580", again: "2580" })).s, sD = (await hub({ op: "enter", k: L["5th"], nm: "Dan M.", code: "2580", again: "2580" })).s;
    const guest = { uid: "guest123456", token: { firebase: { sign_in_provider: "anonymous" } } }, stranger = { uid: "stranger12345", token: { email: "x@y.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
    const ward = (per, on, who = teacher) => hub({ op: "tWard", per, on }, who), game = (per = "1st", more = {}) => hub({ op: "game", k: L[per], nm: "Ava R.", ...more });
    const words = /^Your teacher closed the Wardrobe for now\. It opens again when they say\.$/, lk = "s2h3c4e1m1t1u2b2v0f0w3a1k1g0x1", kidA = "hubKids/" + K.kidDocId(UID, "1st", "Ava R.");
    const each = (s) => [{ op: "style", s, style: null }, { op: "look", s, lk }, { op: "buy", s, id: "ti-ninja" }, { op: "wear", s, kind: "ti", id: null }];
    await hub({ op: "tGive", per: "1st", nms: ["Ava R."], n: 25, why: "Helping others" }, teacher); await hub({ op: "tGive", per: "1st", nms: ["Ava R."], n: 25, why: "Helping others" }, teacher);

    // the rule by itself, and nothing changes for anyone until a teacher closes it
    assert.equal(K.wardOn(null, "1st"), true); assert.equal(K.wardOn({}, "1st"), true); assert.equal(K.wardOn({ wardOff: { "1st": 1 } }, "1st"), true); assert.equal(K.wardOn({ wardOff: { "1st": true } }, "1st"), false); assert.equal(K.wardOn({ wardOff: { "1st": true } }, "5th"), true);
    assert.deepEqual(K.wardOffOf(null), {}); assert.deepEqual(K.wardOffOf({ wardOff: "x" }), {}); assert.deepEqual(K.wardOffOf({ wardOff: { "1st": true, "5th": false, "": true } }), { "1st": true });
    assert.deepEqual((await links()).wardOff, {}); assert.equal("wd" in (await hub({ op: "work", s: sA })), false); assert.equal("wd" in (await game()), false); assert.equal(store.docs.has(go("1st")), false, "asking writes nothing");
    for (const d of each(sA)) await hub(d);
    assert.equal(store.docs.get(kidA).tk.own.includes("ti-ninja"), true);
    ok("the Wardrobe is open for every class until a teacher closes it: work and game say nothing about it, and every save works");

    // who may, and what is a proper request
    for (const who of [null, guest, stranger]) await fails(ward("1st", false, who), "permission-denied");
    for (const bad of [{ per: "", on: false }, { on: false }, { per: "1st" }, { per: "1st", on: "no" }, { per: "1st", on: null }, { per: "x".repeat(60), on: false }]) await fails(hub(Object.assign({ op: "tWard" }, bad), teacher), "invalid-argument");
    assert.equal(store.docs.get(rec).wardOff, undefined); assert.equal(store.docs.has(go("1st")), false);
    ok("only the signed-in teacher can close it (a student's guest sign-in or another account is refused), and a bad request writes nothing");

    // closed for 1st period only
    await hub({ op: "tArcade", per: "5th", on: false }, teacher); await hub({ op: "tDive", per: "1st", std: "8.11" }, teacher); const keep = JSON.parse(JSON.stringify(store.docs.get(rec)));
    assert.deepEqual(await ward("1st", false), { wardOff: { "1st": true } });
    const now = store.docs.get(rec); for (const k of ["links", "arcOff", "dive"]) assert.deepEqual(now[k], keep[k], k + " is kept");
    const Lw = await links(); assert.deepEqual([Lw.wardOff, Lw.arcOff, Lw.links], [{ "1st": true }, { "5th": true }, L]);
    const tkWas = JSON.stringify([store.docs.get(kidA), store.docs.get("teacher/" + UID + "/profiles/1st")]);
    for (const d of each(sA)) await fails(hub(d), "failed-precondition", words);
    assert.equal(JSON.stringify([store.docs.get(kidA), store.docs.get("teacher/" + UID + "/profiles/1st")]), tkWas, "a refused save changes nothing");
    let w = await hub({ op: "work", s: sA }); assert.equal(w.wd, false); assert.deepEqual([w.arc, w.hrs.open, w.items.length > 0], [true, true, true]);
    assert.equal((await game()).wd, false);
    for (const d of [{ op: "style", s: sD, style: null }, { op: "look", s: sD, lk }, { op: "wear", s: sD, kind: "ti", id: null }]) assert.equal((await hub(d)).ok, true); assert.equal("wd" in (await hub({ op: "work", s: sD })), false); assert.equal("wd" in (await game("5th")), false);
    ok("closed for one period: that class's work and game say wd: false, and style, look, buy and wear are refused in plain words and change nothing; the other period, the links, the Arcade switch and the dive are untouched");

    // the games, the leaderboard, tokens and the class game go on
    const xp = await hub({ op: "arcade", s: sA, id: "wardbatch1", runs: [{ g: "golf", n: 9, r: 9, st: 9, hi: 9 }] }); assert.ok(xp.xp > 0); assert.ok((await hub({ op: "board", s: sA })).mine);
    await hub({ op: "tGive", per: "1st", nms: ["Ava R."], n: 2, why: "Helping others" }, teacher); assert.ok((await hub({ op: "work", s: sA })).tk.n > 0);
    // the Arcade switch and school hours still decide what they decide
    await ward("5th", false); assert.equal((await hub({ op: "work", s: sD })).arc, false); assert.equal((await hub({ op: "work", s: sD })).wd, false); assert.deepEqual(await hub({ op: "board", s: sD }), { off: true });
    await ward("5th", true); assert.equal((await hub({ op: "work", s: sD })).arc, false); assert.equal((await hub({ op: "style", s: sD, style: null })).ok, true, "the Arcade switch by itself never closed the Store or Make it yours");
    await hub({ op: "tHours", on: true, s: "00:00", e: "00:01", tz: "America/Chicago", yr: null }, teacher);
    for (const s of [sA, sD]) for (const d of each(s)) { const e = await fails(hub(d), "failed-precondition"); assert.doesNotMatch(e.message, words, "outside school hours the hours are the reason, closed or not"); }
    assert.equal((await hub({ op: "work", s: sA })).hrs.open, false); await hub({ op: "tHours", on: false, s: "08:00", e: "15:30", tz: "America/Chicago", yr: null }, teacher);
    await fails(hub(each(sA)[0]), "failed-precondition", words);
    ok("with it closed the games, the leaderboard and earning tokens go on; the Arcade switch and school hours win as before, with their own words");

    // the teacher's own page is never closed (its looks were never saved)
    await hub({ op: "tPin", pin: "258036", nm: "Mx. Park" }, teacher); const sT = (await hub({ op: "tEnter", k: L["1st"], pin: "258036" })).s;
    w = await hub({ op: "work", s: sT }); assert.deepEqual([w.t, "wd" in w], [1, false]); for (const d of each(sT)) await fails(hub(d), "failed-precondition", /Teacher sign-in/);
    ok("the teacher's own sign-in is never told it is closed");

    // what open pages cost: 25 students asking every 20 seconds for a 50-minute period, before and after the switch is used
    const period = async () => { clock += 61e3; store.reads.n = 0; for (let t = 0; t < 50 * 60; t += 20) for (let i = 0; i < 25; i++) { await game("1st", { nm: "Kid " + i }); clock += 800; } return store.reads.n; };
    await ward("1st", true); const a = await period(); store.docs.delete(go("1st")); const b = await period(); assert.equal(a, b, "the switch adds no reads to the class-game check: " + a + " and " + b);
    // the board writes the class game's document fresh: the switch is put back from the teacher's record, once
    await ward("1st", false); store.docs.set(go("1st"), { o: clock, set: "mul", at: 0, in: [] }); clock += 3e3; store.reads.n = 0;
    let g = await game(); assert.deepEqual([g.st, g.wd], ["lobby", false]); assert.deepEqual(store.docs.get(go("1st")), { o: clock - 3e3, set: "mul", at: 0, in: [], wd: false }); const first = store.reads.n;
    clock += 3e3; g = await game(); assert.deepEqual([g.st, g.wd, store.reads.n - first], ["lobby", false, 1]);
    await hub({ op: "join", s: sA }); assert.deepEqual([store.docs.get(go("1st")).in, store.docs.get(go("1st")).wd], [["Ava R."], false]);
    store.docs.set(go("1st"), { o: 0 }); clock += 3e3; g = await game(); assert.deepEqual([g.st, g.wd], ["none", false]);
    { const many = store.many; let puts = 0; store.many = (f) => (puts++, many.call(store, f)); store.docs.set(go("1st"), { o: clock, set: "div", at: 0, in: [] }); clock += 3e3; const all = await Promise.all([...Array(25)].map(() => game())); store.many = many; assert.ok(all.every((x) => x.st === "lobby" && x.wd === false)); assert.equal(puts, 1, "a whole class asking at that moment puts it back once"); store.docs.set(go("1st"), { o: 0 }); clock += 3e3; await game(); }
    // asked only about the Wardrobe (Make it yours open outside the Arcade): one read serves everyone for 10 seconds
    clock += 61e3; await game("1st", { w: 1 }); store.reads.n = 0; clock += 9e3; for (let i = 0; i < 25; i++) await game("1st", { w: 1 }); assert.equal(store.reads.n, 0); clock += 2e3; await game("1st", { w: 1 }); assert.equal(store.reads.n, 1);
    // another copy of the server (Google runs several): open pages hear within its own 2 seconds; opened, a save works there at once; closed, one can still get through for up to 20
    const hub2 = makeHub(store, { now: () => clock, approved: async () => true }); await hub2({ op: "work", s: sA }); await hub2({ op: "game", k: L["1st"] }); await fails(hub2(each(sA)[0]), "failed-precondition", words); assert.deepEqual(await ward("1st", true), { wardOff: {} });
    assert.equal((await hub2(each(sA)[0])).ok, true, "never turned away after the teacher opened it"); clock += 2100; assert.equal((await hub2({ op: "game", k: L["1st"] })).wd, true);
    await ward("1st", false); clock += 2100; assert.equal((await hub2({ op: "game", k: L["1st"] })).wd, false); clock += 18e3; await fails(hub2(each(sA)[0]), "failed-precondition", words); store.reads.n = 0; await fails(hub2(each(sA)[0]), "failed-precondition", words); const no1 = store.reads.n; await ward("1st", true); await hub2(each(sA)[0]); store.reads.n = 0; await hub2(each(sA)[0]); assert.ok(no1 <= store.reads.n + 1, "a save that is turned away costs one read more than one that isn't, at most: " + no1 + " and " + store.reads.n);
    // a database hiccup while putting it back never stops the class game
    store.docs.set(go("1st"), { o: clock, set: "mul", at: 0, in: [] }); clock += 3e3; const many = store.many, err = console.error; store.many = async () => { throw new Error("busy"); }; console.error = () => {};
    try { g = await game(); } finally { store.many = many; console.error = err; } assert.deepEqual([g.st, "wd" in g], ["lobby", false]); clock += 3e3; assert.equal((await game()).wd, true);
    assert.equal("wd" in (await hub({ op: "work", s: sA })), false); for (const d of each(sA)) if (d.op !== "buy") assert.equal((await hub(d)).ok, true);
    ok("open pages hear about it from the class-game check with no extra reads (" + a + " for 25 students over a period, the same as without it); a class game opened on the board keeps the switch; opening it again unlocks everything");
}

console.log("1.." + n);

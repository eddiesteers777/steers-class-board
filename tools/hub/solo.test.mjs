// Class games in the Arcade, alone or raced (js/soloGames.js, js/soloQs.js; functions-hub/core.js SOLO): the page and the server agree, the questions can be
// answered, a round saves once with its best score, and a race keeps an honest score. node tools/hub/solo.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
import * as K from "../../functions-hub/core.js"; import { makeHub } from "../../functions-hub/hub.js"; import { fakeStore, UID, seed, T } from "./fixture.mjs";
import { SOLO, isSolo } from "../../js/soloGames.js"; import { makeQs, asLive } from "../../js/soloQs.js"; import * as BANK from "../../js/freshAll.js"; import * as V from "../../js/vaultCore.js"; import * as CK from "../../js/choiceKey.js"; import { CABS } from "../../js/cabCard.js";
let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); }, read = (f) => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8");

for (const [id, g] of Object.entries(SOLO)) {
    assert.ok(K.isSolo(id) && K.ARCADE.games.includes(id) && K.LOGGED.includes(id), id + " is on the server's lists"); assert.equal(K.SOLO[id].run, g.secs * 1000, id + ": the race is as long on the server"); assert.ok(CABS[id], id + " has a machine"); assert.ok(read("solo.html").includes("css/" + id + ".css"), id + "'s styles are on the page");
    const { R } = await g.load(); assert.deepEqual(g.now(R.fresh(12, 3)), { v: 0, h: 0, l: 0 }); (g.art || []).forEach((a) => assert.ok(fs.existsSync(new URL("../../" + a.split("?")[0], import.meta.url)), a));
}
assert.deepEqual(Object.keys(K.SOLO).sort(), Object.keys(SOLO).sort()); assert.ok(!isSolo("constructor") && !K.isSolo("__proto__") && !K.isSolo("mul")); ok("the page's games and the server's are the same ones");
{
    let count = 0, typed = 0; const right = (q) => (q.ch ? CK.readText(CK.sendText(q.a, q.ch), q.ch) : q.a);
    for (const g of [6, 7, 8]) for (let i = 1; i < 40; i++) { const s = g + "." + i; if (!BANK.templatesFor(s).length) continue; const M = makeQs({ now: [s], old: [], bank: BANK, seed: i * 31 + g, n: 5 }); for (let k = 0; k < 3; k++) M.qs.forEach((q0, j) => { const q = k ? M.next(j) : q0; count++; assert.ok(V.checkAnswer(q, right(q)), q.q); if (!q.ch) { typed++; q.al.forEach((x) => assert.ok(V.checkAnswer(q, x), q.q + " takes " + x)); } else assert.ok(q.ch.includes(q.a)); }); }
    assert.ok(count > 500 && typed > 150, count + ", " + typed); assert.equal(makeQs({ now: [], old: [], bank: BANK, seed: 1 }), null); assert.equal(makeQs({ now: ["99.1"], bank: BANK, seed: 1 }), null);
    const M = makeQs({ now: ["7.4"], old: ["7.1", "7.2"], bank: BANK, seed: 9, n: 20 }), at = M.qs.map((q, i) => M.std(i)); assert.equal(at.filter((s) => s === "7.4").length, 12); const [s, lv] = M.mark(0, true, "2026-12-23"); assert.equal(s, "7.4"); assert.equal(lv, 1); M.mark(0, true, "2026-12-23"); assert.equal(M.mark(0, true, "x")[1] >= 1, true);
    const own = [{ q: "2+2?", a: "4", ch: null }], O = makeQs({ sets: own, seed: 1 }); assert.deepEqual(O.qs, own); assert.equal(O.next(0), null); assert.equal(O.mark(0, true), null);
}
ok("every question can be answered, three in five are on what they're learning, and a teacher's own set is asked as it is");
{
    const q = Array.from({ length: 10 }, (_, i) => ["8.14", 1, i % 5 ? 1 : 0]), run = { g: "mast", n: 10, r: 8, st: 4, hi: 8, bt: 412, q }, [c] = K.cleanRuns([run]); assert.deepEqual([c.n, c.r, c.st, c.bt], [10, 8, 4, 412]); assert.equal(K.cleanRuns([{ ...run, bt: 1e9 }])[0].bt, K.SOLO.mast.max); assert.equal(K.cleanRuns([{ ...run, bt: "x" }])[0].bt, 0);
    const a = K.arcadeApply({ nm: "Ava R.", xp: 0 }, [c], "2026-12-23", "aaaaaaaaaa1"), b = K.arcadeApply(a.kid, [{ ...c, bt: 300 }], "2026-12-23", "aaaaaaaaaa2"); assert.equal(a.xp, 40); assert.equal(a.kid.ar.g.mast.bt, 412); assert.equal(b.kid.ar.g.mast.bt, 412, "the best stays"); assert.equal(b.kid.ar.g.mast.n, 2); assert.equal(b.kid.cl["8.14"].n, 20); assert.equal(K.cleanAr(b.kid.ar).g.mast.bt, 412);
}
ok("ten answers are one round: XP for the right ones, the record by standard, and the best score kept");
{
    let clock = T; const store = fakeStore(JSON.parse(JSON.stringify(seed))), hub = makeHub(store, { now: () => clock, approved: async () => true }), teacher = { uid: UID, token: { email: "t@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
    const k = (await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teacher)).links["1st"], signIn = async (nm) => { await hub({ op: "tReset", per: "1st", nm }, teacher); return (await hub({ op: "enter", k, nm, code: "4680", again: "4680" })).s; }, A = await signIn("Ava R."), B = await signIn("Ben L.");
    await assert.rejects(hub({ op: "rOpen", s: A, cap: 2, set: "chess" })); let r = await hub({ op: "rOpen", s: A, cap: 2, set: "mast" }); const code = r.code; assert.equal(r.set, "mast"); await hub({ op: "rJoin", s: B, code }); r = await hub({ op: "rStart", s: A }); const at = r.at;
    r = await hub({ op: "rLive", s: A, code, v: 40, h: 40, l: 0 }); assert.deepEqual(r.lv, {}, "nothing before the start"); clock = at + 30e3; r = await hub({ op: "rLive", s: A, code, v: 100, h: 100, l: 0, lk: "h1s2" }); assert.deepEqual(r.lv["Ava R."], [100, 100, 0, "h1s2"]);
    r = await hub({ op: "rLive", s: B, code, v: 210, h: 200, l: 0 }); assert.equal(r.lv["Ava R."][0], 100); assert.equal(r.lv["Ben L."][0], 210); r = await hub({ op: "rLive", s: B, code, v: 10, h: 0, l: 0 }); assert.equal(r.lv["Ben L."][0], 210, "never backwards");
    clock = at + 33e3; r = await hub({ op: "room", k, code, nm: "Ava R." }); assert.equal(r.lv["Ben L."][0], 210); clock = at + 61e3; r = await hub({ op: "room", k, code, nm: "Ava R." }); assert.equal(r.st, "run", "a race is four minutes, not one"); r = await hub({ op: "rScore", s: A, code, v: 300, q: [1, 1] }); assert.deepEqual(r.sc, {}, "no score before the end");
    clock = at + 241e3; r = await hub({ op: "rScore", s: A, code, v: 640, q: [1, 1, 0, 1, 1] }); assert.equal(r.sc["Ava R."], 640); r = await hub({ op: "rScore", s: A, code, v: 9000, q: [1, 1, 1] }); assert.equal(r.sc["Ava R."], 640, "once"); r = await hub({ op: "rScore", s: B, code, v: 19999, q: [0, 0] }); assert.equal(r.sc["Ben L."], K.SOLO.mast.free, "no right answers, no made-up score"); assert.equal(r.st, "done");
    clock += 60e3; r = await hub({ op: "rOpen", s: A, cap: 2, set: "mast" }); const c2 = r.code; await hub({ op: "rJoin", s: B, code: c2 }); r = await hub({ op: "rStart", s: A }); clock = r.at + 50e3; r = await hub({ op: "rScore", s: B, code: c2, v: 120, q: [1], early: 1 }); assert.equal(r.sc["Ben L."], 120, "leaving early still counts"); await assert.rejects(hub({ op: "rOpen", s: A, cap: 2, set: "mul" }), "not mid-race");
    r = await hub({ op: "rOpen", s: B, cap: 2, set: "mul" }); assert.equal(r.lv, undefined, "a Fact Blitz room is as it was");
}
ok("a race: both see where the other is, scores post once at the end, and points nobody could have earned are cut down");
for (const f of ["js/steadPlay.js", "js/steadCore.js", "js/steadBlocks.js", "js/steadPlans.js", "js/steadStage.js", "js/steadDesk.js", "js/steadView.js", "js/steadWalk.js", "js/soloGames.js", "js/soloPage.js", "js/hubSolo.js", "js/soloQs.js", "solo.html", "js/mastPlay.js", "js/mastStage.js", "js/mastCore.js", "js/mastCourse.js", "js/mastWorld.js"]) assert.doesNotMatch(read(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /steers|calera|shelby|alabama|gimkit/i, f); ok("nothing a new teacher would see names a person, a school or another product");

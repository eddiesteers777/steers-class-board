// The Climb (Dec 22 2026; js/climbCore.js): levels, comebacks, typed answers, and that the hub server's copy counts the
// same way. node tools/hub/climb.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/climbCore.js";
import * as K from "../../functions-hub/core.js";
import * as bank from "../../js/freshAll.js";
import { STANDARDS } from "../../data/standards.js";
let n = 0; const group = (t, fn) => { fn(); n++; console.log("ok " + n + " - " + t); };
const D = "2026-12-22", play = (answers, lv = (r) => r.lv) => answers.reduce((r, ok) => C.climbStep(r, r ? lv(r) : 1, ok, D), undefined);

group("two right in a row moves up, two misses in a row eases down, never past 1 or 3", () => {
    assert.equal(play([1]).lv, 1); assert.equal(play([1, 1]).lv, 2); assert.equal(play([1, 0, 1]).lv, 1); assert.equal(play([1, 1, 1, 1]).lv, 3);
    assert.equal(play([1, 1, 0]).lv, 2); assert.equal(play([1, 1, 0, 0]).lv, 1); assert.equal(play([0, 0, 0, 0]).lv, 1);
    const t = play([1, 1, 1, 1, 1, 1]); assert.equal(t.lv, 3); assert.equal(t.top, D);
    assert.equal(C.climbStep(C.climbStep(t, 3, 0, D), 3, 0, "2026-12-23").top, D, "the top mark is never taken away");
    const easy = C.climbStep(C.climbStep({ lv: 3 }, 1, 1, D), 1, 1, D); assert.ok(!easy.top && easy.up === 0, "easier questions don't count toward the next level");
});
group("the server's copy counts the same", () => {
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, codes = ["8.16", "Alg I.8", "7.4"];
    let a = {}, b = {}, fa = 0, fb = 0;
    for (let k = 0; k < 60; k++) {
        const q = Array.from({ length: 10 }, () => [codes[Math.floor(rnd() * 3)], 1 + Math.floor(rnd() * 3), rnd() < 0.6 ? 1 : 0]);
        assert.deepEqual(K.cleanClimbLog(q), C.cleanClimbLog(q));
        const x = C.climbApply(a, q, D), y = K.climbApply(b, q, D); a = x.cl; b = y.cl; fa += x.ft; fb += y.ft;
    }
    assert.deepEqual(a, b); assert.equal(fa, fb); assert.deepEqual(K.cleanCl(a), a);
    const junk = { "<b>": { n: 4 }, constructor: { n: 1 }, "8.1": { lv: 99, n: 3, r: 9, h: "10x1", d: "soon", top: 7 } };
    assert.deepEqual(C.cleanCl(junk), { "8.1": { lv: 3, up: 0, dn: 0, n: 3, r: 3, h: "101", d: "" } }); assert.deepEqual(K.cleanCl(junk), C.cleanCl(junk));
    assert.deepEqual(K.cleanClimbLog([["8.1", 4, 1], ["8.1", 2, "1"], "x", ["__proto__", 1, 1], ["8.1", 1, 1]]), [["8.1", 2, 0], ["8.1", 1, 1]]);
});
group("the server: XP at 5 a right answer, feet, results by standard, the same batch once, nothing else changed", () => {
    const runs = K.cleanRuns([{ g: "climb", n: 99, r: 99, st: 2, hi: 99, q: [["8.16", 1, 1], ["8.16", 1, 1], ["8.4", 2, 0]] }]);
    assert.deepEqual(runs, [{ g: "climb", n: 3, r: 2, st: 2, hi: 2, q: [["8.16", 1, 1], ["8.16", 1, 1], ["8.4", 2, 0]] }], "rights come from the log, not from what the page says");
    const kid = { nm: "Ava", xp: 10, t: { "s-8-4": { a: 3, r: 1, h: "010" } }, fl: { mul: { b: 20, n: 1, h: [] } } };
    const r = K.arcadeApply(kid, runs, D, "abcdef12", []);
    assert.equal(r.xp, 10); assert.equal(r.kid.ar.g.climb.ft, 200); assert.equal(r.kid.ar.g.climb.hi, 2); assert.equal(r.kid.cl["8.16"].lv, 2); assert.equal(r.kid.cl["8.4"].r, 0);
    assert.deepEqual(r.kid.t, kid.t, "topic locks are left alone"); assert.deepEqual(r.kid.fl, kid.fl); assert.equal(r.hits, 0, "no boss hits");
    const again = K.arcadeApply(r.kid, runs, D, "abcdef12", []); assert.equal(again.xp, 0); assert.equal(again.kid.cl["8.16"].n, 2);
    assert.deepEqual(K.slimKid(r.kid).cl, r.kid.cl); assert.equal(K.slimKid(r.kid).ar.g.climb.ft, 200);
    assert.deepEqual(K.cleanRuns([{ g: "climb", n: 5, r: 5 }]), [], "no log, no round");
});
group("the class's standards come from the marks on the Standards page", () => {
    const m = { "8th": { "8.16": { s: "teaching", d: "2026-12-14" }, "8.17": { s: "teaching", d: "2026-12-14" }, "8.7": { s: "teaching", d: "2026-11-23" }, "8.4": { s: "taught", d: "2026-11-17" }, "8.2": { s: "reteach", d: "2026-11-16" }, "8.30": { s: "" } } };
    assert.deepEqual(K.climbStds(m, "8th"), { now: ["8.16", "8.17", "8.2"], old: ["8.7", "8.4"] });
    assert.deepEqual(K.climbStds({ x: { "7.1": { s: "taught", d: "2026-12-01" }, "7.2": { s: "taught", d: "2026-10-01" } } }, "x"), { now: ["7.1"], old: ["7.2"] }, "nothing marked Teaching: the ones taught last");
    for (const bad of [null, {}, { "8th": {} }]) assert.equal(K.climbStds(bad, "8th"), null); assert.equal(K.climbStds(m, "constructor"), null);
});
group("a climb: ten questions, 6 now and 4 from before, a miss comes back two later with new numbers", () => {
    for (let seed = 1; seed <= 60; seed++) {
        let c = C.newClimb({ now: ["8.16", "8.17", "Alg I.99"], old: ["8.4", "8.9", "8.11", "8.28"], cl: {}, seed, bank }), k = 0; const ts = [];
        assert.ok(!c.now.includes("Alg I.99"), "a standard with no problem types is left out"); assert.equal(c.plan.filter((p) => c.now.includes(p.std)).length, 6);
        for (;;) {
            assert.ok(c.item && c.item.ch.includes(c.item.a)); ts.push([c.item.t, c.item.q]);
            const right = k !== 1, before = JSON.stringify(c), given = right ? (c.item.how.typed ? C.readNum(c.item.how.num.n + "/" + c.item.how.num.d) && c.item.how.num.n + "/" + c.item.how.num.d : c.item.a) : c.item.how.typed ? "987654" : c.item.ch.find((x) => x !== c.item.a);
            const a = C.climbAnswer(c, given, D); assert.equal(a.last.ok, right); assert.equal(JSON.stringify(c), before);
            const nx = C.climbNext(a, bank); if (!nx) { c = a; break; } c = nx; k++;
        }
        assert.equal(c.log.length, 10); assert.equal(ts[3][0], ts[1][0], "the same kind comes back"); assert.notEqual(ts[3][1], ts[1][1], "with new numbers");
        assert.deepEqual(c.miss, {}); assert.equal(c.camps, 9); const r = C.climbRound(c); assert.deepEqual([r.g, r.n, r.r, r.hi, r.st], ["climb", 10, 9, 9, 8]);
        assert.equal(C.climbApply({}, r.q, D).ft, c.ft); assert.deepEqual(C.climbApply({}, r.q, D).cl, c.cl);
    }
    const c = C.newClimb({ now: ["8.16"], old: [], cl: { "8.16": { lv: 3, n: 4, r: 4 } }, miss: ["8.4.zzz"], seed: 3, bank }); assert.equal(c.item.lvl, 3); assert.equal(C.newClimb({ now: ["Alg I.99"], old: [], seed: 1, bank }), null); assert.ok(C.newClimb({ now: ["Alg I.25"], old: [], seed: 1, bank }), "Alg I.25 now has fresh templates");
    let z = C.newClimb({ now: ["8.16"], old: ["8.4"], cl: {}, seed: 9, bank }); const kinds = {};   // everything wrong: a kind comes back once, not all climb long
    for (;;) { if (z.item.back) kinds[z.item.t] = (kinds[z.item.t] || 0) + 1; const a = C.climbAnswer(z, z.item.how.typed ? "987654" : z.item.ch.find((x) => x !== z.item.a), D), nx = C.climbNext(a, bank); if (!nx) { z = a; break; } z = nx; }
    assert.ok(Object.values(kinds).every((k) => k === 1) && Object.keys(kinds).length >= 2, JSON.stringify(kinds)); assert.equal(z.ft, 0); assert.ok(Object.keys(z.miss).length >= 2);
    const id = bank.templatesFor("8.4")[0].id, d = C.newClimb({ now: ["8.16"], old: ["8.4"], cl: {}, miss: [id], seed: 3, bank }); assert.equal(d.plan[1].t, id, "missed at the end last time: back early");
});
group("typed answers: any way of writing the number is right, and every typed question has one right choice", () => {
    const eq = (a, b) => assert.ok(C.sameNum(C.readNum(a), C.readNum(b)), a + " = " + b);
    eq("1 2/3", "1{2/3}"); eq("5/3", "1{2/3}"); eq("-0.5", "−{1/2}"); eq(".5", "{1/2}"); eq("2/4", "{1/2}"); eq("-1 1/2", "−1{1/2}"); eq("12.50", "§12.5"); eq("1200", "1,200"); eq("-0", "0");
    for (const x of ["", "-", "1/", "1 2", "3/0", "1.2.3", "x"]) assert.equal(C.readNum(x), null, x);
    let typed = 0, all = 0;
    for (const cls of ["7th", "8th", "8th-acc"]) for (const s of STANDARDS[cls].standards) for (const t of bank.templatesFor(s.code)) for (let k = 0; k < 4; k++) {
        const p = bank.build(t.id, "t" + k); if (!p) continue; all++; const h = C.answerKind(p); if (!h.typed) continue; typed++;
        assert.ok(C.climbRight({ how: h, a: p.a }, p.a.replace(/^[xykn] = /, "").replace(/(%|°[FC]?| [a-zA-Z].*)$/, "")), p.q + " => " + p.a);
        const same = p.ch.filter((x) => { const y = C.answerKind({ q: "", a: x }); return y.typed && C.sameNum(y.num, h.num); }); assert.equal(same.length, 1, t.id + " " + JSON.stringify(p.ch));
    }
    assert.ok(typed / all > 0.25, "about a third are typed: " + typed + " of " + all); console.log("  " + typed + " of " + all + " typed");
});
group("mountains", () => { assert.equal(C.peakOf(0).next[1], 2400); assert.equal(C.peakOf(2400).done[1], 2400); assert.equal(C.peakOf(1e6).next, null); assert.equal(C.feet(14500), "14,500 ft"); });
console.log("climb: " + n + " groups pass");

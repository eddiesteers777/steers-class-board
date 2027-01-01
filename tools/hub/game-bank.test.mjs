/* js/gameBank.js: the games' questions for standards with no fresh templates, from the question bank (Dec 25 2026, QUEUE 391). node --test tools/hub/game-bank.test.mjs */
import test from "node:test"; import assert from "node:assert/strict";
import * as Fresh from "../../js/freshAll.js"; import * as B from "../../js/gameBank.js"; import * as C from "../../js/climbCore.js"; import * as D from "../../js/depthCore.js"; import { makeQs } from "../../js/soloQs.js"; import * as G from "../../js/gameWork.js";
import { BANK_STDS, DIVE_STDS } from "../../js/diveStds.js"; import { STANDARDS } from "../../data/standards.js";
const files = await Promise.all(["g7", "g8", "alg1"].map((f) => import("../../data/stdbank/" + f + ".js"))), items = files.flatMap((m) => m.default.items), bank = B.withBank(Fresh, items);
const every = [...new Set(["7th", "8th", "8th-acc"].flatMap((c) => STANDARDS[c].standards.map((s) => s.code)))];

test("the list is exactly the standards with no fresh templates, and now every standard can be asked by the games that ask any", () => {
    assert.deepEqual([...BANK_STDS].sort(), every.filter((s) => !Fresh.templatesFor(s).length).sort()); assert.deepEqual([...DIVE_STDS].sort(), [...every].sort());
    for (const s of every) for (const g of G.IDS.filter((x) => G.GAMES[x].any)) assert.ok(G.fits(g, s), g + " " + s);
    BANK_STDS.forEach((s) => assert.ok(G.fromBank(s))); assert.ok(!G.fromBank("8.16"));
});
test("every standard has at least 20 problems, on every level or the one next to it, and each reads right", () => {
    for (const s of BANK_STDS) {
        const l = bank.templatesFor(s); assert.ok(l.length >= 20, s + " " + l.length); assert.ok(l.filter((t) => t.lvl === 1).length >= 8 && l.filter((t) => t.lvl === 2).length >= 6, s); assert.equal(new Set(l.map((t) => t.id)).size, l.length);
        for (const t of l) { const a = bank.build(t.id, "a"), b = bank.build(t.id, "b"); assert.ok(a.ch.includes(a.a) && new Set(a.ch).size === a.ch.length && a.ch.length >= 3, t.id); assert.ok(a.q.length <= B.ROOM.q && a.ch.every((c) => c.length <= B.ROOM.ch)); assert.equal(a.q, b.q); assert.deepEqual([...a.ch].sort(), [...b.ch].sort()); assert.equal(a.std, s); assert.equal(a.lvl, t.lvl); assert.equal(a.how.typed, false); assert.ok(!/\[\[/.test(a.q), "a picture: " + t.id); }
    }
});
test("the right answer isn't always in the same place", () => { const at = [0, 0, 0, 0]; for (const s of BANK_STDS) for (const t of bank.templatesFor(s)) { const p = bank.build(t.id, "x" + t.id); at[p.ch.indexOf(p.a)]++; } const n = at.reduce((a, b) => a + b); if (!n) { assert.equal(BANK_STDS.length, 0); return; } at.forEach((x) => assert.ok(x / n > 0.2 && x / n < 0.3, at.join())); });
test("fresh numbers still come first and are untouched", () => { assert.deepEqual(bank.templatesFor("8.16"), Fresh.templatesFor("8.16")); const t = Fresh.templatesFor("8.16")[0]; assert.deepEqual(bank.build(t.id, "7"), Fresh.build(t.id, "7")); assert.equal(bank.template("b:nope"), null); assert.equal(bank.build("b:nope", 1), null); });
test("a climb: ten different problems on one standard, a miss comes back as the same problem", () => {
    for (const s of BANK_STDS) { let c = C.newClimb({ now: [s], old: [], cl: {}, miss: [], seed: 5, bank }); const seen = []; while (c) { assert.equal(c.item.std, s); assert.equal(c.item.same, true); seen.push(c.item.q); c = C.climbNext(C.climbAnswer(c, c.item.a, "2026-12-25"), bank); } assert.equal(seen.length, 10, s); assert.equal(new Set(seen).size, 10, s + " repeats"); }
    let c = C.newClimb({ now: ["Alg I.25"], old: [], cl: {}, miss: [], seed: 9, bank }); const first = c.item; c = C.climbNext(C.climbAnswer(c, first.ch.find((x) => x !== first.a), "2026-12-25"), bank); assert.notEqual(c.item.q, first.q); c = C.climbNext(C.climbAnswer(c, c.item.a, "2026-12-25"), bank); assert.equal(c.item.t, first.t); assert.ok(c.item.back);
    const again = C.newClimb({ now: ["Alg I.25"], old: [], cl: {}, miss: [first.t], seed: 10, bank }); assert.equal(again.plan[1].t, first.t);
});
test("a class game: 24 different problems, always with choices, and every answer logged on the standard", () => {
    for (const s of BANK_STDS) { const q = makeQs({ now: [s], old: [], cl: {}, bank, seed: 3 }); assert.equal(q.qs.length, 24); assert.ok(new Set(q.qs.map((x) => x.q)).size >= Math.min(24, bank.templatesFor(s).length), s + " " + new Set(q.qs.map((x) => x.q)).size); q.qs.forEach((x, i) => { assert.equal(x.f, "mc"); assert.ok(x.ch.includes(x.a)); assert.equal(q.mark(i, true, "2026-12-25")[0], s); }); }
});
test("Depth Finder: a whole dive on one of them", () => { for (const s of BANK_STDS) { const d = D.newDive({ std: s, now: [], old: [], cl: {}, bank, seed: 4 }); assert.equal(d.plan.length, 7, s); assert.equal(new Set(d.plan.map((p) => p.q)).size, 7, s); d.plan.filter((p) => p.solo).forEach((p) => { assert.ok(p.ch.includes(p.a)); assert.equal(p.how.typed, false, p.q); }); } });
test("a file loads only when it is needed", async () => { const a = await B.bankFor(["8.16"], ["Alg I.3"]); assert.ok(a.templatesFor("Alg I.3").length >= 6, "Alg I.3 now has fresh templates, so the bank file is not needed"); const b = await B.bankFor(["Alg I.3"], []); assert.ok(b.templatesFor("Alg I.3").length >= 6); assert.equal(b.template("b:8.29-01"), null, "the 8th-grade bank file stays unloaded"); const c = await B.bankFor([], ["Alg I.21"]); assert.ok(c.templatesFor("Alg I.21").length >= 6); });

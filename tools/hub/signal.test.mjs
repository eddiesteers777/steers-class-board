// Signal Finder's problems (js/signalCore.js), and both new games on The Climb's rules. node tools/hub/signal.test.mjs
import assert from "node:assert/strict";
import * as D from "../../js/signalCore.js"; import * as S from "../../js/slipCore.js"; import * as C from "../../js/climbCore.js"; import * as K from "../../functions-hub/core.js";
{ const src = (await import("node:fs")).readFileSync(new URL("../../js/hubHunt.js", import.meta.url), "utf8"), list = JSON.parse(/SLIP_STDS = (\[.*?\]);/.exec(src)[1]); assert.deepEqual(list.slice().sort(), [...new Set(S.TEMPLATES.map((t) => t.std))].sort(), "the Arcade's list of standards"); }
const val = (q) => Function("return " + q.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/"))();
for (const t of D.TEMPLATES) {
    const qs = new Set();
    for (let s = 0; s < 300; s++) {
        const p = D.build(t.id, s); assert.ok(p, t.id); qs.add(p.q); const a = p.how.num.n, end = p.legs[p.legs.length - 1];
        if (/\?/.test(p.q)) { const [l, r] = p.q.split("="); assert.equal(val(l.replace("?", "(" + a + ")")), val(r)); } else assert.equal(val(p.q), a, p.q);
        assert.equal(p.land(a), end, "the right answer lands on the signal: " + p.q); assert.ok(p.legs.every((x) => Math.abs(x) <= D.MAX)); assert.notEqual(p.land(-a), end, "the wrong sign misses");
        assert.ok(C.climbRight(p, String(a)) && !C.climbRight(p, String(-a))); assert.ok(p.st.length >= 2 && !/NaN|undefined|--/.test(p.st.join() + p.q + (p.ask || "")));
    }
    assert.ok(qs.size >= 15, t.id + " " + qs.size);
}
assert.match(D.missed(D.build("signal.nsn", 1), 99), /higher|lower/);
const day = "2026-12-22";
function play(o, right) {
    let c = C.newClimb(o); const seen = [];
    for (;;) { const it = c.item, ok = right(it, seen.length); seen.push(it); c = C.climbAnswer(c, it.how.typed ? (ok ? it.a : "99") : ok ? "ok" : "no", day); const n = C.climbNext(c, o.bank); if (!n) return { c, seen }; c = n; }
}
{   // Signal Finder: ten, starts easy, two right in a row goes up, only its own record
    const { c, seen } = play({ now: [D.SKILL], old: [], cl: { "8.11": C.climbStep(null, 1, 1, day) }, seed: 5, bank: D }, () => true);
    assert.equal(seen.length, 10); assert.deepEqual(seen.map((x) => x.lvl), [1, 1, 2, 2, 3, 3, 3, 3, 3, 3]); assert.equal(new Set(seen.slice(4).map((x) => x.t)).size >= 4, true, "mixed kinds");
    const r = C.climbRound(c, "signal"); assert.equal(r.g, "signal"); assert.equal(c.cl[D.SKILL].lv, 3); assert.equal(c.cl["8.11"].n, 1);
    const run = K.cleanRuns([r])[0]; assert.equal(run.g, "signal"); assert.equal(run.r, 10);
    const out = K.arcadeApply({ nm: "Avery", xp: 7, cl: { "8.11": C.climbStep(null, 1, 1, day) } }, [run], day, "batch12345", [], null, day);
    assert.equal(out.xp, 50); assert.deepEqual(out.kid.cl[D.SKILL], c.cl[D.SKILL]); assert.equal(out.kid.cl["8.11"].n, 1); assert.equal(out.ar.g.signal.ft, undefined, "no feet: those are The Climb's");
}
{   // Spot the Slip: six, by standard under its own name, a miss comes back once
    const { c, seen } = play({ now: ["7.9"], old: ["7.4", "7.6", "7.3"], cl: {}, seed: 9, bank: S, len: 6, pre: "Slip " }, (it, i) => i !== 0);
    assert.equal(seen.length, 6); assert.ok(seen[2].back && seen[2].t === seen[0].t && seen[2].q !== seen[0].q); assert.ok(Object.keys(c.cl).every((k) => k.startsWith("Slip 7.")) && c.cl["Slip 7.9"]);
    const run = K.cleanRuns([C.climbRound(c, "slip")])[0], out = K.arcadeApply({ nm: "Avery" }, [run], day, "batch12346", [], null, day);
    assert.equal(run.n, 6); assert.equal(out.xp, 25); assert.deepEqual(out.kid.cl, c.cl); assert.ok(C.okStd("Slip Alg I.11"));
    assert.equal(C.newClimb({ now: ["8.21"], old: [], cl: {}, seed: 1, bank: S, len: 6, pre: "Slip " }), null, "no problems for the class: no game");
}
console.log("signal finder and both rounds: all checks pass");

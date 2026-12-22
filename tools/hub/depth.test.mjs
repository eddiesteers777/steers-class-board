// Depth Finder (js/depthCore.js): reading what they type, judging, depth, a dive, and the save. node tools/hub/depth.test.mjs [show]
import assert from "node:assert/strict";
import * as D from "../../js/depthCore.js"; import * as K from "../../functions-hub/core.js"; import { okStd, climbApply } from "../../js/climbCore.js";
const v = (t, x) => D.val(D.parse(t), x);
[["-2^2", -4], ["(-2)^2", 4], ["8-3*2", 2], ["1/2*8", 4], ["12/3/2", 2], ["2(3+4)", 14], ["-(3-5)", 2], ["√16+1", 5], ["2^(-1)", 0.5], ["2⁻²", 0.25], ["|3-8|", 5], ["6/2^2", 1.5], [".5*4", 2], ["5--3", 8], ["10−4×(−2)", 18], ["6÷2(3)", 1]].forEach(([t, a]) => assert.ok(Math.abs(v(t) - a) < 1e-9, t + " = " + v(t)));
assert.equal(v("1/2x", 8), 4); assert.equal(v("3x^2", 2), 12); ["", "2+", "(3", "3)", "abc", "2^^3", "1/0", "5 5 x )", "9".repeat(60)].forEach((t) => assert.equal(D.parse(t), null, t));
const K1 = (id) => D.kinds().find((k) => k.id === id), P = (id, o) => Object.assign(D.makePrompt(K1(id), K1(id).stds[0], 1), o), J = (p, t) => D.judge(p, t), pts = (p, t) => { const j = J(p, t); assert.equal(j.ok, true, t + ": " + j.why); return j.pts; }, no = (p, t, re) => { const j = J(p, t); assert.equal(j.ok, false, t + " " + JSON.stringify(j)); if (re) assert.match(j.why, re); }, cant = (p, t, re) => { const j = J(p, t); assert.equal(j.ok, null, t + " " + JSON.stringify(j)); if (re) assert.match(j.why, re); };
{   // what he was shown: 0 − 12 barely, −3 × 4 deeper, (−2)³ − 4 deepest; padding earns nothing
    const p = P("make", { n: -12 }), a = J(p, "0 − 12"), b = J(p, "-3*4"), c = J(p, "(-2)^3-4"); assert.deepEqual([a.tier, b.tier, c.tier], [1, 2, 3]); assert.ok(a.pts < b.pts && b.pts < c.pts, [a.pts, b.pts, c.pts].join());
    no(p, "3*4", /comes to 12, not −12/); cant(p, "-12", /number itself/); ["-12*1", "-12+5-5", "-12*3/3", "0-12", "(-12)^1"].forEach((t) => assert.equal(pts(p, t), 15, t)); cant(p, "-12+", /can't read/); no(p, "5/(3-3)", /dividing by 0/);
    assert.equal(pts(p, "-3*4*1+0"), pts(p, "-3*4")); assert.equal(pts(p, "0-12+2^3-2^3"), pts(p, "0-12")); assert.equal(pts(p, "-3*4+7-7"), pts(p, "-3*4")); assert.equal(pts(p, "-13-(-1)"), 35); assert.equal(pts(p, "-3(4)"), 55); assert.equal(pts(p, "-24/2"), 55);
}
{ const p = P("eqn", { sols: [-3] }); assert.ok(pts(p, "x=-3") === 15 && pts(p, "x+5=2") < pts(p, "2x+5=-1") && pts(p, "2x+5=-1") < pts(p, "3(x+1)=x-3"));
    no(p, "2x=6", /When x is −3, the left side is −6 and the right side is 6/); no(p, "x=x", /every x/); no(p, "x^2=9", /x = 3 works too/); cant(p, "3+4=7", /needs an x/); cant(p, "x+3", /= sign/); assert.equal(pts(p, "x+5-5=-3"), 15); assert.equal(pts(p, "x+0x=-3"), 15); }
{ const p = P("ineq", { k: -2, op: ">" }); assert.ok(pts(p, "-3x<6") > 15); no(p, "-3x>6"); no(p, "2x≥-4", /x = −2/); cant(p, "x>-2", /given/); cant(p, "-2<x", /given/); assert.ok(J(p, "-x<2").ok); assert.ok(pts(p, "2x+4>0") > 15); }
{ const p = P("roots", { sols: [-5, 5] }); assert.equal(J(p, "x^2=25").tier, 1); no(p, "x^2=10"); no(p, "x=5", /x is −5/); cant(p, "|x|=5", /needs x²/); assert.ok(pts(p, "2x^2-1=49") >= 45); }
{ const p = P("abs", { sols: [-3, 7] }); assert.ok(J(p, "|x-2|=5").ok); no(p, "|x+2|=5"); assert.equal(J(p, "-2|2x-4|=-20").tier, 3); }
{ const p = P("equiv", { given: "6x + 12" }); cant(p, "6x+12", /given/); no(p, "6(x+12)", /When x is 2, yours is 84 and 6x \+ 12 is 24/); assert.ok(pts(p, "6(x+2)") > pts(p, "5x+x+12")); assert.equal(J(p, "-3(-2x-4)").tier, 2); assert.ok(J(p, "12+6x").ok); }
{ const p = P("powx", { given: "x^6", show: "x^6" }); no(p, "x^2×x^3", /When x is 2/); cant(p, "x^6"); assert.ok(pts(p, "x^2x^4") < pts(p, "(x^4)^2÷x^2")); assert.ok(J(p, "(x^(-2))^(-3)").ok); }
{ const p = P("gap", { lo: 1 / 3, hi: 1 / 2, loT: "{1/3}", hiT: "{1/2}" }); no(p, "1/2"); no(p, "0.33", /more than/); assert.ok(pts(p, "0.4") < pts(p, "3/8") && pts(p, "3/8") < pts(p, "49/99")); }
{ const p = P("irr", { lo: 3, hi: 4, loT: "3", hiT: "4" }); no(p, "3.5", /rational/); no(p, "√9.61", /rational/); no(p, "22/7", /rational/); no(p, "3.14159", /rational/); no(p, "√2×√2+1.2", /rational/); no(p, "√9+0.1234567", /rational/); assert.ok(J(p, "√10").ok && J(p, "π").ok); assert.equal(J(p, "√2+2").tier, 2); }
{ const p = P("point", { m: 2, b: -3 }); no(p, "(2,5)", /When x is 2, y is 1, not 5/); assert.ok(pts(p, "(0,-3)") < pts(p, "4, 5") && pts(p, "4,5") < pts(p, "(-1/2, -4)")); cant(p, "7", /point/); }
{ const p = P("tri"); assert.ok(pts(p, "3,4,5") === pts(p, "6, 8, 10") && pts(p, "5,12,13") > 25 && pts(p, "1,1,√2") > 75); no(p, "3,4,6", /25, but 6² is 36/); no(p, "0,5,5"); }
{ const p = P("pct", { n: 30 }); assert.ok(pts(p, "50%, 60") < pts(p, "20, 150") && pts(p, "20,150") < pts(p, "120, 25")); no(p, "30, 50", /15, not 30/); }
{ const p = P("rule", { x: 2, y: 7 }); assert.ok(pts(p, "f(x)=x+5") < pts(p, "y = 2x+3")); no(p, "2x", /gives 4/); cant(p, "7"); cant(p, "0x+7"); }
{ const p = P("sci", { n: 6e5, show: "6 × 10^5" }); void p; for (const k of [K1("sci")]) for (let s = 0; s < 20; s++) { const q = D.makePrompt(k, "8.6", s); cant(q, q.show, /not/); } }
// every kind, many seeds: the examples it shows are right, and get deeper
let n = 0; for (const k of D.kinds()) for (const std of k.stds) {
    assert.ok(okStd("Depth " + std), std); let top = 0;
    for (let s = 0; s < 40; s++) { const p = D.makePrompt(k, std, s), T = p.ex.map((e) => { const j = J(p, D.typed(e)); [...D.typed(e).replace(/[\s\d]/g, "").replace(/−/g, "-")].forEach((c) => assert.ok(k.keys.includes(c), k.id + " has no key for " + c + " in " + e)); assert.equal(j.ok, true, k.id + ": " + p.q + " ~ " + e + " ~ " + j.why); n++; return j.pts; });
        assert.ok(T.length >= 3 && T[0] < 50 && Math.max(...T) >= 60, k.id + " " + p.q + " " + p.ex.join(" ; ") + " " + T); top = Math.max(top, ...T); assert.ok(!/NaN|undefined|--|−−/.test(p.q + p.ex.join()));
        if (process.argv[2] && s === 3 && std === k.stds[0]) console.log(k.id, "|", p.q, "|", p.ex.map((e, i) => e + " [" + T[i] + "]").join("  ;  ")); }
    assert.ok(top >= 75, k.id + " can reach the bottom band: " + top);
}
{ const src = (await import("node:fs")).readFileSync(new URL("../../js/hubDepth.js", import.meta.url), "utf8"), l = JSON.parse(/DEPTH_STDS = (\[[^\]]*\])/.exec(src)[1]); assert.deepEqual(l.slice().sort(), D.DEPTH_STDS.slice().sort(), "the Arcade's list matches"); }
// his classes, with the marks as they were Dec 22: seven prompts, no kind twice while there are others
const classes = { "7th": [["7.9"], ["7.4", "7.5", "7.6", "7.7", "7.8"]], "8th": [["8.7", "8.16", "8.17", "8.25"], ["8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.11", "8.13", "8.14", "8.26", "8.28"]], acc: [["Alg I.11", "8.17", "8.25", "Alg I.8", "8.16"], ["8.1", "8.2", "8.3", "8.4", "8.9", "8.11", "8.28"]] };
for (const [c, [now, old]] of Object.entries(classes)) for (let s = 0; s < 60; s++) { const d = D.newDive({ now, old, seed: s }), ks = d.plan.map((p) => p.kind); assert.equal(ks.length, 7); const all = D.kinds().filter((k) => k.stds.some((x) => now.concat(old).includes(x))).length; assert.equal(new Set(ks).size, Math.min(7, all), c + " " + ks); assert.ok(d.plan.some((p) => now.includes(p.std))); }
assert.equal(D.newDive({ now: ["8.25"], old: [], seed: 1 }), null);
{   // a dive: tries, one go at deeper, never loses depth, and the server's save
    let d = D.newDive({ now: ["7.4"], old: [], seed: 4 }), r = null; d.plan[0] = P("make", { n: -12 });
    r = D.answer(d, "3*4"); assert.equal(r.d.tries, 1); d = r.d; r = D.answer(d, "((("); assert.equal(r.d.tries, 1, "unreadable costs nothing"); d = D.answer(d, "-3*4").d; const ft = d.best.ft; assert.equal(d.best.first, false);
    d = D.answer(d, "0-12").d; assert.equal(d.best.ft, ft, "a shallower second answer loses nothing"); assert.ok(d.deeper); d = D.next(d); assert.equal(d.ft, ft); assert.equal(d.first, 0);
    for (let i = 0; i < 3; i++) d = D.answer(d, "zzz").d; assert.ok(!D.stuck(d)); while (!d.over) { d = D.answer(d, D.typed(d.plan[d.i].ex[2])).d; d = D.next(d); }
    const run = K.cleanRuns([D.round(d)])[0]; assert.equal(run.n, 7); assert.equal(run.r, 6); assert.equal(run.ft, d.ft); const out = K.arcadeApply({ nm: "Avery" }, [run], "2026-12-22", "batch12345", [], null, "2026-12-22");
    assert.equal(out.xp, 30); assert.equal(out.ar.g.depth.ft, d.ft); assert.deepEqual(out.kid.cl, climbApply({}, run.q, "2026-12-22").cl); const two = K.arcadeApply(out.kid, [Object.assign({}, run, { ft: 100 })], "2026-12-22", "batch12346", [], null, "2026-12-22"); assert.equal(two.ar.g.depth.ft, d.ft, "the best dive stays"); assert.equal(K.cleanRuns([Object.assign({}, run, { ft: 9e9 })])[0].ft, D.DEPTH.max);
}
console.log("depth finder: " + n + " examples judged, all checks pass");

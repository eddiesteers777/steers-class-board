// "Check this kid" flags: node tools/flags/flags.test.mjs (no browser, no network).
// Unit checks, then a simulation on real bank questions (7th + 8th): honest-fast, average, struggling, careless and
// short-work students must be flagged under 1 in 500 runs; random clickers, same-letter clickers and scribblers should
// be caught (each over 40%; the table shows how often). Seeded, so every run gives the same numbers. Add --why to print why an honest run was flagged.
import assert from "node:assert/strict";
import * as G from "../../js/guessFlags.js";
import g7 from "../../data/stdbank/g7.js";
import g8 from "../../data/stdbank/g8.js";

// ---------- unit checks ----------
assert.equal(G.wordsIn("Solve {3/4}x = 12."), 4);
assert.equal(G.readFloor(0), 3); assert.equal(G.readFloor(40), 7);
assert.deepEqual(G.inkRead(G.inkCode({ marks: 5, scrib: 1, ink: 9 })), { m: 5, s: 1, n: 9 });
assert.equal(G.inkRead("junk"), null);
assert.equal(G.choiceAt("B", ["A", "B", "C"]), 1); assert.equal(G.choiceAt("7", null), -1);
assert.equal(G.flagFor([]), null);
const fast = (ok, pc) => ({ t: 1, ok, wd: 12, pc, nc: 4, w: { m: 0, s: 1, n: 1 }, need: true, qc: 0 });
assert.equal(G.flagFor([fast(false, 0), fast(false, 0), fast(false, 0), fast(false, 0), fast(true, 0)]), null, "under 6 answers never flags");
const six = [0, 1, 2, 3, 0, 1].map((p) => fast(false, p)), f6 = G.flagFor(six);
assert.ok(f6 && f6.signs.includes("rush") && f6.signs.includes("work") && f6.reasons.length >= 2, "fast misses + scribbles flag");
// slow, real work, always C, nearly all wrong: never flagged
const slowC = Array.from({ length: 20 }, (_, j) => ({ t: 60, ok: j % 5 === 0, wd: 20, pc: 2, nc: 4, w: { m: 8, s: 0, n: 10 }, need: true, qc: 0 }));
assert.equal(G.flagFor(slowC), null, "slow + real work is never flagged");
// slow, always the same choice, scribbles: flagged by B + D
const slowS = slowC.map((a) => Object.assign({}, a, { w: { m: 0, s: 1, n: 1 } }));
assert.deepEqual(G.flagFor(slowS).signs.sort(), ["guess", "same", "work"].sort());
// a set whose key is always B: an honest kid picks B when right, misses spread out: no same-choice sign
const keyB = Array.from({ length: 12 }, (_, j) => ({ t: 2, ok: j < 8, wd: 5, pc: j < 8 ? 1 : [0, 2, 3, 0][j - 8], nc: 4, w: null, need: false, qc: 0 }));
assert.equal(G.flagFor(keyB), null);
// readers
assert.equal(G.fromLog([{ k: 0, i: 1, y: "", o: 3, t: 2 }, { k: 0, i: 2, y: "5", o: 0, t: 2, w: "1.1.2", nw: 1 }]).length, 1);
const ft = G.fromTest({ 0: { i: 3, y: "B", at: 1, s: 2, pc: 1, nc: 4, qc: 2 }, 1: { i: 4, y: "", at: 2 } }, [{ y: "B", ok: false, pts: 0, w: 1 }, { ok: true, pts: 1, w: 1 }]);
assert.equal(ft.length, 1); assert.equal(ft[0].ok, false); assert.equal(ft[0].qc, 2);
const fv = G.fromVault([{ i: 0, ok: 0, y: "B", t: 2, w: "0.1.1" }], [{ q: "Pick one", ch: ["A", "B", "C", "D"] }], true);
assert.equal(fv[0].pc, 1); assert.equal(fv[0].need, true); assert.equal(fv[0].w.s, 1);

// ---------- simulation ----------
let seed = 20261214;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const U = (a, b) => a + (b - a) * rnd();
const exp = (m) => -Math.log(1 - rnd()) * m;
const pickOne = (arr) => arr[Math.floor(rnd() * arr.length)];
const BANK = g7.items.concat(g8.items).filter((it) => it.q).map((it) => {
    const ch = Array.isArray(it.choices) && it.choices.length >= 3 ? it.choices : null;
    return { wd: G.wordsIn(it.q), nc: ch ? ch.length : 0, key: ch ? Math.max(0, ch.findIndex((c) => String(c).trim() === String(it.a).trim())) : -1 };
});
const realWork = () => { const m = Math.round(U(3, 14)); return { m, s: rnd() < 0.05 ? 1 : 0, n: m + 1 }; };
const smallWork = () => { const m = Math.round(U(0, 3)); return { m, s: 0, n: m }; };
const scribble = () => (rnd() < 0.3 ? { m: 0, s: 0, n: 0 } : { m: rnd() < 0.2 ? 1 : 0, s: 1 + Math.floor(rnd() * 2), n: 2 });

/* A profile answers one question: { t, ok, pc, w, qc }. q: { wd, nc, key }. s: per-run state (accuracy, favourite, …). */
const honest = (o) => (q, s, j) => {
    const ok = rnd() < s.acc;
    const t = Math.max(o.tMin || 1.2, q.wd * U(o.r0, o.r1) + exp(o.solve) + (o.base || 0));
    let pc = -1;
    if (q.nc) pc = ok ? q.key : (rnd() < (o.fav || 0) && s.fav !== q.key ? s.fav : pickOne([...Array(q.nc).keys()].filter((p) => p !== q.key)));
    const w = o.work(s, j);
    return { t, ok, pc, w, qc: rnd() < (o.flip || 0) ? 1 : 0 };
};
const P = {
    "Honest, fast": { acc: [0.8, 0.97], f: honest({ r0: 0.12, r1: 0.2, solve: 3, work: () => (rnd() < 0.15 ? smallWork() : realWork()), flip: 0.05 }) },
    "Very fast, accurate": { acc: [0.85, 0.99], f: honest({ r0: 0.06, r1: 0.14, solve: 2, tMin: 1, work: () => (rnd() < 0.3 ? smallWork() : realWork()), flip: 0.08 }) },
    "Average": { acc: [0.55, 0.85], f: honest({ r0: 0.2, r1: 0.35, solve: 14, base: 3, work: () => (rnd() < 0.15 ? smallWork() : realWork()), flip: 0.05 }) },
    "Careless, fast": { acc: [0.5, 0.7], f: honest({ r0: 0.12, r1: 0.22, solve: 4, work: () => (rnd() < 0.4 ? smallWork() : realWork()), flip: 0.1 }) },
    "Struggling, slow": { acc: [0.1, 0.45], f: honest({ r0: 0.3, r1: 0.6, solve: 40, base: 5, fav: 0.5, work: () => (rnd() < 0.2 ? smallWork() : realWork()), flip: 0.1 }) },
    "Struggling, quick": { acc: [0.15, 0.45], f: honest({ r0: 0.15, r1: 0.3, solve: 6, base: 1, fav: 0.4, work: () => (rnd() < 0.35 ? smallWork() : realWork()), flip: 0.15 }) },
    "Writes answer only": { acc: [0.4, 0.9], f: honest({ r0: 0.15, r1: 0.3, solve: 8, base: 1, work: smallWork, flip: 0.05 }) },
};
const C = {
    "Random clicker": { f: (q) => { const pc = q.nc ? Math.floor(rnd() * q.nc) : -1; return { t: U(0.8, 3.5), ok: q.nc ? pc === q.key : rnd() < 0.02, pc, w: scribble(), qc: rnd() < 0.2 ? 1 : 0 }; } },
    "Random, Vault Raid slow-down": { f: (q, s, j) => { const a = C["Random clicker"].f(q, s); if (j % 3 === 2) a.t += 15; return a; } },   // every 3rd answer waits out the 15 s slow-down
    "Random, no pad data": { nowork: true, f: (q) => { const pc = q.nc ? Math.floor(rnd() * q.nc) : -1; return { t: U(0.8, 3.5), ok: q.nc ? pc === q.key : rnd() < 0.02, pc, w: null, qc: 0 }; } },
    "Same letter, fast": { f: (q, s) => { const pc = q.nc ? Math.min(s.fav, q.nc - 1) : -1; return { t: U(1.5, 6), ok: q.nc ? pc === q.key : false, pc, w: scribble(), qc: 0 }; } },
    "Same letter, slow, scribbles": { f: (q, s) => { const pc = q.nc ? Math.min(s.fav, q.nc - 1) : -1; return { t: U(8, 40), ok: q.nc ? pc === q.key : false, pc, w: scribble(), qc: 0 }; } },
    "Tries, then clicks (last 60%)": { f: (q, s, j, n) => (j < n * 0.4 ? P["Average"].f(q, s, j) : C["Random clicker"].f(q, s)) },
};
function run(prof, isHonest) {
    const n = 6 + Math.floor(rnd() * 20), typedRun = rnd() < 0.25, keyBiased = rnd() < 0.2, need = !prof.nowork;
    const s = { acc: isHonest ? U(prof.acc[0], prof.acc[1]) : 0.7, fav: Math.floor(rnd() * 4) };
    const out = [];
    for (let j = 0; j < n; j++) {
        const b = pickOne(BANK), mc = b.nc && !(typedRun && rnd() < 0.7);
        const q = { wd: b.wd, nc: mc ? b.nc : 0, key: mc ? (keyBiased ? 1 % b.nc : b.key) : -1 };
        const a = prof.f(q, s, j, n);
        out.push({ t: Math.round(a.t), ok: a.ok, wd: q.wd, pc: a.pc, nc: q.nc, w: a.w, need: need && !!a.w, qc: a.qc });
    }
    const f = G.flagFor(out); if (f && isHonest && process.argv.includes('--why')) console.log(JSON.stringify(f.signs), f.reasons.join(' | '));
    return f;
}
const N = +(process.argv.find((a) => /^--n=/.test(a)) || "--n=20000").slice(4);
const rows = [];
for (const [name, p] of Object.entries(P)) { let f = 0; for (let i = 0; i < N; i++) if (run(p, true)) f++; rows.push({ group: "honest", name, f, rate: f / N }); }
for (const [name, p] of Object.entries(C)) { let f = 0; for (let i = 0; i < N; i++) if (run(p, false)) f++; rows.push({ group: "clicking", name, f, rate: f / N }); }
console.log("Runs per group: " + N + " (6 to 25 answers each, real 7th/8th bank questions, 20% on sets whose key is always the same letter)");
rows.forEach((r) => console.log((r.group === "honest" ? "  honest   " : "  clicking ") + r.name.padEnd(30) + String(r.f).padStart(6) + " flagged  " + (100 * r.rate).toFixed(2).padStart(6) + "%"));
rows.filter((r) => r.group === "honest").forEach((r) => assert.ok(r.rate < 1 / 500, r.name + " flagged too often: " + r.f + " of " + N));
rows.filter((r) => r.group === "clicking").forEach((r) => assert.ok(r.rate > 0.4, r.name + " caught too rarely: " + r.f + " of " + N));
console.log("flags: all checks passed");

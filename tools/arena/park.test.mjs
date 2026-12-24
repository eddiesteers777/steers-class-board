// The two park games' math (js/parkMath.js): Shot Range and Set the Play. node --test tools/arena/park.test.mjs
// Eddie's rule for every math game: "do they actually really have to know the standard they're being questioned on?" So besides working every answer out
// a second way from the words on the card, this plays both games as students who don't know the math. None of them may score.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const P = await import("../../js/parkMath.js"), S = await import("../../data/standards.js");
const N = 400, each = (f, g) => { for (const k of P.KEYS) if (!g || P.KINDS[k].g === g) for (let i = 1; i <= N; i++) f(P.task(k, i * 104729 + 13), k, k + " " + i); };
const rng = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const neg = (s) => s.replace(/−/g, "-"), points = (s) => [...neg(s).matchAll(/\((-?\d+), (-?\d+)\)/g)].map((m) => [+m[1], +m[2]]), D = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2), near = (a, b) => Math.abs(a - b) < 1e-9;
/** The right answer, the way a student would type or tap it. */
const right = (t) => (t.s != null ? "√" + t.s : t.want);

test("every kind names real Alabama standards, and the Arcade page's list is the same one", async () => {
    const all = Object.fromEntries(S.STANDARDS["8th"].standards.map((x) => [x.code, x.text])); for (const k of P.KEYS) { const K = P.KINDS[k]; assert.ok(all[K.std], k); if (K.also) assert.ok(all[K.also], k); assert.ok([1, 2, 3].includes(K.lv) && K.n && K.what && P.USES[K.g].includes(K.std), k); }
    assert.match(all["8.27"], /distance between two points in a coordinate plane/); assert.match(all["8.28"], /unknown side lengths of right triangles/); assert.match(all["8.23"], /coordinates to describe the effect of transformations/); assert.match(all["8.22"], /rigid motions/);
    for (const g of ["hoop", "field"]) for (const one of P.USES[g]) { const ks = P.kindsFor(g, [one]); for (const lv of [1, 2, 3]) assert.ok(ks.some((k) => P.KINDS[k].lv === lv), one + " has something at level " + lv); ks.forEach((k) => assert.equal(P.stdOf(k, [one]), one)); }
    assert.deepEqual(P.kindsFor("hoop", ["8.23"]), []); assert.ok(!P.kindsFor("field", ["8.22"]).some((k) => k === "grow" || k === "mix"), "a dilation isn't a rigid motion");
});
test("the same kind and number make the same problem, there are plenty of different ones, and the words are clean", () => {
    const seen = {}; each((t, k, id) => { assert.deepEqual(JSON.stringify(P.task(k, t.sd)), JSON.stringify(t), id); assert.ok(t.say && t.want && t.how.length === 2, id); const words = [t.say, t.hint || "", ...t.how, ...t.slips.map((x) => x[1])].join(" | "); assert.ok(!/undefined|NaN|null|\d-|-\d|(?<!\d)1 meters|e-\d/.test(words), id + ": " + words); (seen[k] = seen[k] || new Set()).add(t.say + t.want); });
    for (const k in seen) assert.ok(seen[k].size >= 60, k + " has only " + seen[k].size + " different problems in " + N);
});

/* ---------- the math, worked out a second way from nothing but the words on the card ---------- */
const says = (t) => neg(t.say).match(/-?\d+(?= meters?)/g)?.map(Number) || [];
const MOVE = { x: (p) => [p[0], -p[1]], y: (p) => [-p[0], p[1]] }, turnBy = (deg) => { const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return ([x, y]) => [x * c - y * s, x * s + y * c]; };
/** One sentence of moves, done to a point. */
function moved(s, p) {
    s = neg(s); let m; if ((m = /across the ([xy])-axis/.exec(s))) return MOVE[m[1]](p); if ((m = /(\d+)° ?(clockwise|counterclockwise)?/.exec(s))) return turnBy(m[1] === "180" ? 180 : m[2] === "clockwise" ? -90 : 90)(p);
    if ((m = /scale factor of (?:\{(\d+)\/(\d+)\}|(\d+))/.exec(s))) { const k = m[3] ? +m[3] : m[1] / m[2]; return [p[0] * k, p[1] * k]; } if ((m = /→ \(x(?: ([+-]|−) (\d+))?, y(?: ([+-]|−) (\d+))?\)/.exec(s))) return [p[0] + (m[2] ? (m[1] === "+" ? 1 : -1) * m[2] : 0), p[1] + (m[4] ? (m[3] === "+" ? 1 : -1) * m[4] : 0)]; throw new Error("can't read: " + s);
}
const CHECK = {
    dist: (t) => { const [A, B] = points(t.say); assert.ok(near(D(A, B), +t.want.split(",")[2])); assert.deepEqual(t.want.split(",").slice(0, 2).map(Number), [Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1])]); },
    root: (t) => { const [A, B] = points(t.say); assert.ok(near(D(A, B) ** 2, t.s)); assert.ok(!Number.isInteger(D(A, B))); },
    pass: (t) => { const [A, K, H] = points(t.say); assert.ok(near(D(A, K) + D(K, H), +t.want)); assert.deepEqual(H, P.HOOP); },
    step: (t) => { const [c, a] = says(t), b = Math.sqrt(c * c - a * a); assert.deepEqual(t.want.split(",").map(Number), [c, a, b]); assert.ok(Number.isInteger(b)); },
    side: (t) => { const [c, a] = says(t); assert.equal(c * c - a * a, t.s); assert.ok(!Number.isInteger(Math.sqrt(t.s))); },
    line: (t) => { const [T] = points(t.say), [c] = says(t), x = +neg(t.say).match(/x = (-?\d+)/)[1], fits = []; for (let y = P.COURT.y[0]; y <= P.COURT.y[1]; y++) if (near(D([x, y], T), c)) fits.push(y); assert.deepEqual(fits, [+t.want], t.say); assert.ok(+t.want < T[1]); },
};
for (const k of ["flip", "slide", "turn", "grow"]) CHECK[k] = (t) => assert.equal(t.from.map((p) => moved(t.say, p).map((v) => v + 0).join()).join(" "), t.want, t.say);
for (const k of ["two", "mix"]) CHECK[k] = (t) => { const [a, b] = t.say.split(". Then "); assert.equal(t.from.map((p) => moved(b, moved(a, p)).map((v) => v + 0).join()).join(" "), t.want, t.say); assert.notEqual(t.from.map((p) => moved(a, moved(b, p)).join()).join(" "), k === "mix" && /reflect/.test(t.say) ? "" : t.want); };
CHECK.copy = (t) => {   // the move is found from the blue squad alone: the one map that takes A, B, C to A′, B′, C′
    const [[A, B, C], [a, b, c]] = t.squad, det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); assert.ok(det); const go = (p) => { const u = ((p[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (p[1] - A[1])) / det, v = ((B[0] - A[0]) * (p[1] - A[1]) - (p[0] - A[0]) * (B[1] - A[1])) / det; return [0, 1].map((i) => Math.round((a[i] + u * (b[i] - a[i]) + v * (c[i] - a[i])) * 1e6) / 1e6 + 0); };
    assert.equal(t.from.map((p) => go(p).join()).join(" "), t.want); for (const [p, q] of [[A, B], [B, C], [A, C]]) { const i = [A, B, C].indexOf(p), j = [A, B, C].indexOf(q); assert.ok(near(D(p, q), D([a, b, c][i], [a, b, c][j])), "a rigid motion keeps every length"); }
};
test("every answer is right, worked out a second way from the words on the card", () => { for (const k of P.KEYS) assert.ok(CHECK[k], k); each((t, k) => CHECK[k](t)); });
test("the reason shown at the end says the same thing as the answer", () => each((t, k, id) => {
    const l = neg(t.how.join(" ")); if (t.g === "field") { const q = points(t.how[1]), i = t.from.findIndex((p) => p.join() === q[0].join()); assert.ok(i >= 0 && t.to[i].join() === q[q.length - 1].join(), id); return; }
    for (const m of l.matchAll(/(\d+)² \+ (\d+)² = (\d+) \+ (\d+) = (\d+)/g)) assert.ok(m[1] ** 2 === +m[3] && m[2] ** 2 === +m[4] && +m[3] + +m[4] === +m[5], id); for (const m of l.matchAll(/√(\d+) = (\d+)/g)) assert.equal(m[2] ** 2, +m[1], id); for (const m of l.matchAll(/√(\d+) ≈ ([\d.]+)/g)) assert.ok(Math.abs(Math.sqrt(m[1]) - m[2]) <= 0.0500001, id); for (const m of l.matchAll(/= (\d+) - (\d+) = (\d+)/g)) assert.equal(m[1] - m[2], +m[3], id);
}));

test("everyone stands where they can be seen: on the court or the field, apart from each other, and clear of the hoop", () => {
    each((t, k, id) => { const inn = ([x, y]) => x >= -6 && x <= 6 && y >= -4 && y <= 10; for (const p of [t.from, t.to, t.start, t.via].filter(Boolean)) assert.ok(inn(p), id + " " + p); assert.ok(D(t.from, P.HOOP) >= 2.9, id); if (t.via) assert.ok(D(t.via, t.from) >= 3 && D(t.via, P.HOOP) >= 3); }, "hoop");
    each((t, k, id) => { for (const l of [...t.stops, ...(t.squad || [])]) for (const p of l) assert.ok(p.every(Number.isInteger) && Math.abs(p[0]) <= 7 && Math.abs(p[1]) <= 5, id + " " + p); for (const l of [t.from, t.to]) l.forEach((p, i) => l.forEach((q, j) => i < j && assert.ok(D(p, q) >= 1.9, id))); assert.equal(new Set([...t.from, ...t.to, ...(t.squad || []).flat()].map(String)).size, t.from.length * 2 + (t.squad ? 6 : 0), id + ": nobody on top of anybody"); }, "field");
});

test("the right answer is taken in every form it can be written, and only then", () => {
    each((t, k, id) => { assert.deepEqual(P.judge(t, right(t)).ok, true, id + " " + right(t)); if (t.s != null) { const v = Math.sqrt(t.s); for (const d of [1, 2, 3]) assert.ok(P.judge(t, v.toFixed(d)).ok, id + " " + v.toFixed(d)); assert.ok(!P.judge(t, (Math.round(v * 10) / 10 + 0.1).toFixed(1)).ok); const w = P.judge(t, String(Math.round(v))); assert.ok(!w.ok, id); let q = 1; for (let i = 2; i * i <= t.s; i++) if (t.s % (i * i) === 0) q = i; if (q > 1) assert.ok(P.judge(t, q + "√" + t.s / (q * q)).ok, id); } });
    const t = P.task("pass", 5); assert.ok(P.judge(t, t.want + ".0").ok); assert.equal(P.judge(t, "√" + t.n * t.n).nudge, true, "√ of a perfect square: keep going"); const l = P.task("line", 9), both = l.to[1] + l.legs[1]; assert.equal(P.judge(l, String(both)).nudge, true, "the other spot is off the court, and that isn't a miss");
    for (const bad of ["", "abc", "√", "4/", "--3", "1e5", "3,4", null]) assert.equal(P.judge(P.task("root", 3), bad).nudge, true, String(bad)); assert.equal(P.judge(P.task("dist", 3), "3,4").nudge, true); assert.equal(P.judge(P.task("flip", 3), "1,2 3,4").nudge, true); assert.equal(P.read("−4").v, -4); assert.equal(P.read(".5").v, 0.5); assert.equal(P.read("2√10").s, 40);
});
test("every common mistake is a miss, and what is said about it never gives the answer away", () => {
    each((t, k, id) => { assert.ok(t.slips.length >= 2, id); for (const [v] of t.slips) {
        if (t.g === "hoop") { const w = t.want.split(","), txt = String(Number.isInteger(v) ? v : v.toFixed(1)), r = P.judge(t, t.boxes ? [w[0], w[1], txt].join() : txt); assert.ok(!r.ok && !r.nudge, id + " " + txt); assert.ok(r.say.length > 10); const say = neg(r.say).replace(/\d+ ?[²×]|√\d+|\b\d+ meters\b/g, ""); if (t.s == null && !t.boxes) assert.ok(!new RegExp("(is|at) " + t.want + "\\b").test(say), id + ": " + r.say); if (t.s != null) assert.ok(!r.say.includes("√" + t.s) && !r.say.includes(String(Math.round(Math.sqrt(t.s) * 10) / 10) + " "), id + ": " + r.say); }
        else { const q = t.from.map(v); if (!q.flat().every(Number.isInteger)) continue; const r = P.judge(t, q.map((p) => p.join()).join(" ")); assert.ok(!r.ok && !r.nudge, id); const told = points(r.say).map(String); t.to.forEach((p, i) => assert.ok(!told.includes(String(p)) || q.some((z) => String(z) === String(p)) || t.from.some((z) => String(z) === String(p)), id + ": " + r.say + " gives away " + t.names[i])); }
    } });
    const t = P.task("flip", 13), one = t.to.map((p, i) => (i === 1 ? t.from[1] : p).join()).join(" "), r = P.judge(t, one); assert.deepEqual(r.at, [true, false, true]); assert.match(r.say, /^A′ and C′ are right\. B′ is at /); assert.match(P.judge(t, [t.to[1], t.to[0], t.to[2]].join(" ")).say, /right spots, with the wrong runners/);
});

/* ---------- students who don't know it, playing the whole game ---------- */
function season(g, how, seed = 5, n = 400) { const ks = P.kindsFor(g, P.USES[g]), G = P.fresh({ g, ks, std: ks.map((k) => P.stdOf(k, P.USES[g])), cl: {}, seed }), R = rng(seed); let top = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < 2; j++) { const t = P.now(G), a = P.answer(G, how(t, R, j), "2026-12-24"); if (a.nudge) { const b = P.answer(G, t.g === "hoop" ? (t.boxes ? "1,1,1" : "0.1") : t.from.map(String).join(" ")); assert.ok(b && !b.nudge); } if (G.done) break; } assert.equal(G.done, 1); top = Math.max(top, ...Object.values(G.cl).map((x) => x.lv)); P.onward(G); } return { share: G.r / G.n, top, best: G.best, G }; }
const int = (R, a, b) => a + Math.floor(R() * (b - a + 1)), box = (t, c, l = t.want.split(",")) => (t.boxes ? [l[0], l[1], c].join() : String(c)), spots = (t, f) => t.from.map((p, i) => f(p, i).join()).join(" "), words = (t) => (neg(t.say).match(/-?\d+/g) || ["1"]).map(Number);
const LOST = {
    hoop: {
        "always types 5": (t) => (t.boxes ? "3,4,5" : "5"), "knows the sides, then guesses a number": (t, R) => box(t, int(R, 1, 16)), "knows the sides, then always says 5": (t) => box(t, 5), "knows the sides and adds them": (t) => box(t, t.legs ? t.legs[0] + (t.boxes && t.k === "step" ? t.fly : Math.round(t.legs[1])) : 9), "forgets the square root": (t) => box(t, t.s || t.n * t.n),
        "types a number off the card": (t, R) => { const w = words(t); return t.boxes ? [0, 1, 2].map(() => Math.abs(w[int(R, 0, w.length - 1)])).join() : String(w[int(R, 0, w.length - 1)]); }, "takes the sides away": (t) => box(t, t.fly ? t.fly - t.legs[0] : Math.abs((t.legs || [9, 1])[0] - (t.legs || [9, 1])[1])), "guesses to the tenth": (t, R) => box(t, t.boxes ? int(R, 1, 16) : (2 + R() * 13).toFixed(1)),
        "changes the last answer by a little and shoots again": (t, R, j) => box(t, t.boxes ? 7 - j : (7.5 - j * 0.5).toFixed(1)),
    },
    field: {
        "leaves everyone where they are": (t) => spots(t, (p) => p), "sends them anywhere": (t, R) => spots(t, () => [int(R, -7, 7), int(R, -5, 5)]), "always mirrors left to right": (t) => spots(t, ([x, y]) => [-x, y]), "always mirrors top to bottom": (t) => spots(t, ([x, y]) => [x, -y]), "trades x and y": (t) => spots(t, ([x, y]) => [y, x]),
        "slides them by the first two numbers": (t) => { const w = words(t); return spots(t, ([x, y]) => [x + (w[0] || 2), y + (w[1] || 2)]); }, "makes any common mistake": (t, R) => { const l = t.slips.filter(([f]) => t.from.map(f).flat().every(Number.isInteger)); return spots(t, l[int(R, 0, l.length - 1)][0]); }, "does only the first move": (t) => spots(t, (p) => (t.stops.length > 2 ? moved(t.say.split(". Then ")[0], p) : p)),
    },
};
test("a student who doesn't know the math can't score, however they play", () => {
    for (const g in LOST) for (const [nm, how] of Object.entries(LOST[g])) { const x = season(g, how); console.log("   " + g + ": " + nm + ": right first " + Math.round(x.share * 100) + "%, top level " + x.top + ", best run " + x.best); assert.ok(x.share <= 0.2, g + ": " + nm + " " + x.share); }
});
test("a student who knows it goes up a level every two right, and never runs out", () => {
    for (const g of ["hoop", "field"]) { const x = season(g, right); assert.equal(x.share, 1); assert.equal(x.top, 3); assert.equal(x.best, 400); assert.ok(Object.values(x.G.cl).every((c) => c.lv === 3)); }
});
test("a missed one comes back with new numbers, the second try earns no first-try credit, and the shown answer never comes again", () => {
    for (const g of ["hoop", "field"]) { const ks = P.kindsFor(g, P.USES[g]), S1 = P.fresh({ g, ks, std: ks.map((k) => P.stdOf(k, P.USES[g])), cl: {}, seed: 77 }), t = P.now(S1), wrong = g === "hoop" ? "1,1,1" : t.from.map(String).join(" "); let a = P.answer(S1, wrong); assert.ok(a.first && !a.ok && !a.shown); assert.equal(S1.done, 0); assert.deepEqual(P.now(S1).want, t.want, "the same one, for the second try"); a = P.answer(S1, right(t)); assert.ok(a.ok && !a.first); assert.deepEqual([S1.n, S1.r, S1.set], [1, 0, [1]]);
        P.onward(S1); const u = P.now(S1); assert.equal(u.k, t.k); assert.notEqual(u.say + u.want, t.say + t.want); P.answer(S1, g === "hoop" ? "1,1,1" : u.from.map(String).join(" ")); const b = P.answer(S1, g === "hoop" ? "2,2,2" : u.from.map(String).join(" ")); assert.ok(b.shown); assert.deepEqual(S1.set, [1, 0]); P.onward(S1); for (let i = 0; i < 3; i++) { P.answer(S1, right(P.now(S1))); assert.equal(S1.set.length, 3 + i); P.onward(S1); } assert.deepEqual(S1.set, [], "a new set of five"); }
});
test("the game can be put away and picked up as plain data", () => { const ks = P.kindsFor("field", ["8.23"]), a = P.fresh({ g: "field", ks, std: ks.map(() => "8.23"), cl: { 8.23: { lv: 2 } }, seed: 3 }); assert.equal(P.now(a).lv, 2, "it starts at their own level"); const b = JSON.parse(JSON.stringify(a)); assert.deepEqual(P.answer(a, right(P.now(a))).ok, P.answer(b, right(P.now(b))).ok); P.onward(a); P.onward(b); assert.deepEqual(a, b); });
test("nothing here touches the page, the network or the clock", () => { const src = fs.readFileSync(new URL("../../js/parkMath.js", import.meta.url), "utf8"); assert.ok(!/document|window|fetch\(|localStorage|Date\.now|Math\.random/.test(src)); });

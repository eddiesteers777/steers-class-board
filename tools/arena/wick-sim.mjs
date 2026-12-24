// How Wickwood plays out for made-up students: tunes prices and the class goal. node tools/arena/wick-sim.mjs [minutes]
import * as W from "../../js/wickCore.js";
const FAR = [560, 800, 900, 950], qs = Array.from({ length: 24 }, (_, i) => ({ q: "q" + i, a: String(i) }));
export function kid(mins, acc, qt, seed = 1) {
  const s = W.fresh(qs.length, seed); let t = 0, saves = 0; const at = {}, marks = []; const T = mins * 60;
  let r = seed * 7 + 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  while (t < T) {
    const walk = (d) => { t += d / W.has(s, "b") * 1.15; };
    const want = W.has(s, "p") - s.sp; while (s.sp < W.has(s, "p") && t < T) { t += qt * (0.6 + 0.8 * rnd()); const q = W.nowQ(s), ok = rnd() < acc; W.apply(s, ["a", q, ok ? String(q) : "zz"], qs); t += ok ? 1 : 4; }
    const z = W.level(s, "l") - 1; walk(FAR[z]); let n = Math.min(s.sp, W.room(s)); for (let i = 0; i < n && t < T; i++) { t += 95 / W.has(s, "b") + 0.25; W.apply(s, ["g", z, 1], qs); }
    walk(FAR[z]); if (t >= T) break; W.apply(s, ["d"], qs); saves++;
    for (const k of ["l", "j", "p", "b", "l"]) if (W.canBuy(s, k)) { W.apply(s, ["b", k], qs); t += 2; if (k === "l") at["L" + s.up.l] = Math.round(t); }
    marks.push([Math.round(t), s.sc]);
  }
  return { sc: s.sc, n: s.n, r: s.r, saves, at, up: s.up, marks };
}
if (process.argv[1].endsWith("wick-sim.mjs")) for (const m of process.argv[2] ? [+process.argv[2]] : [5, 8, 10, 15, 20]) {
  console.log("== " + m + " min, goal per kid " + Math.round(W.PER_KID(m)));
  for (const [n, a, q] of [["slow", 0.55, 26], ["middle", 0.72, 18], ["quick", 0.9, 11]]) { const k = [1, 2, 3, 4, 5].map((x) => kid(m, a, q, x)); const avg = (f) => Math.round(k.reduce((p, x) => p + f(x), 0) / 5); console.log(n.padEnd(7), "score", avg((x) => x.sc), "answers", avg((x) => x.n), "drops", avg((x) => x.saves), JSON.stringify(k[0].at), JSON.stringify(k[0].up)); }
  const cls = Array.from({ length: 28 }, (_, i) => kid(m, 0.5 + 0.45 * ((i * 7) % 28) / 27, 10 + 18 * ((i * 11) % 28) / 27, i + 1)); const g = W.goalFor(28, m), tot = cls.reduce((a, x) => a + x.sc, 0); let when = 0; for (let t = 0; t <= m * 60 && !when; t += 5) { const s = cls.reduce((a, x) => a + ((x.marks.filter((q) => q[0] <= t).pop() || [0, 0])[1]), 0); if (s >= g) when = t; }
  console.log("class total", tot, "goal", g, "reached at", when ? (when / 60).toFixed(1) + " min" : "not", "saves by students", cls.reduce((a, x) => a + x.saves, 0));
}

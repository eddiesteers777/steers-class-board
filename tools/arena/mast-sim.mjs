// How Crow's Nest plays out for made-up students: sets the jumps an answer earns. node tools/arena/mast-sim.mjs [minutes]
import * as C from "../../js/mastCore.js"; import { NEED } from "../../js/mastRoute.js";
const qs = Array.from({ length: 24 }, (_, i) => ({ q: "q" + i, a: String(i) }));
/** acc: share right, qt: seconds a question, waste: jumps used for each one needed. */
export function kid(mins, acc, qt, waste, seed = 1) {
  const s = C.fresh(24, seed); let t = 5, r = seed * 7 + 3, saves = 0, asked = 0, miss = 0; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, T = mins * 60, at = [];
  while (t < T) {
    const z = s.z, left = Math.ceil((NEED[z + 1] - NEED[z]) * waste * (0.8 + 0.4 * rnd())); let done = 0;
    while (done < left && t < T) { while (s.jp < 6 && t < T) { t += qt * (0.6 + 0.8 * rnd()); const q = C.nowQ(s), ok = rnd() < acc; C.apply(s, ["a", q, ok ? String(q) : "zz"], qs); asked++; if (ok) miss = 0; else { miss = (miss + 1) % 2; t += miss ? C.LOOK_S : C.COOL_S; } } const n = Math.min(s.jp, left - done); t += n * 1.5 + 1; done += n; if (t < T) C.apply(s, ["m", n, done >= left ? (z + 1) * 100 : z * 100 + Math.min(96, Math.floor(done / left * 100))], qs); }
    if (t < T) { saves++; at.push(Math.round(t)); if (s.hi === C.TOP) C.apply(s, ["t"], qs); }
  }
  return { sc: s.sc, all: s.all, n: s.n, r: s.r, lap: s.lap, saves, at };
}
if (process.argv[1].endsWith("mast-sim.mjs")) for (const m of process.argv[2] ? [+process.argv[2]] : [5, 10, 15]) {
  console.log("== " + m + " min"); for (const [n, a, q, w] of [["guesser", 0.25, 2, 1.6], ["slow", 0.55, 24, 2.2], ["middle", 0.75, 17, 1.8], ["quick", 0.92, 10, 1.4]]) { const k = Array.from({ length: 30 }, (_, i) => kid(m, a, q, w, i + 1)), avg = (f) => (k.reduce((p, x) => p + f(x), 0) / k.length).toFixed(1); console.log(n.padEnd(8), "points", avg((x) => x.sc), "feet", avg((x) => x.all), "answers", avg((x) => x.n), "bells", avg((x) => x.lap), "decks", avg((x) => x.saves)); }
  const cls = Array.from({ length: 28 }, (_, i) => kid(m, 0.5 + 0.45 * ((i * 7) % 28) / 27, 10 + 14 * ((i * 11) % 28) / 27, 1.4 + 0.8 * ((i * 5) % 28) / 27, i + 1)); console.log("class feet", cls.reduce((a, x) => a + x.all, 0));
}

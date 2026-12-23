/* Countdown Cove with nobody watching: made-up students of different skill play ten minutes (or a whole evening), so the waves can be kept fair.
   node tools/arena/cove-sim.mjs [minutes] [neg 1|0] */
import * as R from "../../js/coveCore.js?v=1"; import { buy as spend, runWave } from "./cove-bot.js";
const QS = Array.from({ length: 24 }, (_, i) => ({ q: i + "+1", a: String(i + 1), f: "" })), MIN = +(process.argv[2] || 10), NEG = process.argv[3] !== "0";
/** One student. acc: how often right. qt: seconds a question. more: how many questions they answer for a wave. wise: do they think about what is coming (0 to 1). */
export function play({ acc, qt, more, wise = 1, mins = MIN, seed = 5, fast = 2 }) {
    let r = seed * 7919 + 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, s = R.fresh(QS.length, seed, { neg: NEG }), log = []; let t = 0, nq = 0, run = 0; const end = mins * 60, hap = (e) => R.apply(s, e, QS);
    const buy = () => spend(s, rnd, wise, hap);
    const ask = () => { t += qt * (0.6 + 0.8 * rnd()); nq++; const q = R.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? QS[q].a : "zz"]); if (!ok) t += 9; return ok; };
    buy();
    while (t < end) {
        let n = 0; while ((!s.gt || n < more) && t < end) { ask(); n++; } if (t >= end) break; buy(); hap(["s"]); const w = runWave(s); t += w.t / fast; run += w.t; const wv = s.wv; const x = hap(["w", w.lost]); log.push((wv + 1) + (x.out ? "✗" : w.lost ? "-" + w.lost : "") + "(" + Math.round(w.t) + "s)"); buy();
    }
    return { wv: s.wv, out: s.out, sc: s.sc, nq, r: s.r, mix: s.tw.filter(Boolean).map((q) => q[0] + q[3]).join(" "), log: log.join(" ") };
}
if (process.argv[1].endsWith("cove-sim.mjs")) for (const [n, o] of [["finds it hard ", { acc: 0.45, qt: 26, more: 1, wise: 0.5 }], ["typical       ", { acc: 0.7, qt: 20, more: 1, wise: 0.7 }], ["typical, saves", { acc: 0.7, qt: 20, more: 2, wise: 0.7 }], ["strong        ", { acc: 0.9, qt: 13, more: 2, wise: 1 }], ["strong, hurry ", { acc: 0.9, qt: 13, more: 1, wise: 1 }], ["just presses  ", { acc: 0.7, qt: 20, more: 1, wise: 0 }]]) {
    const l = [1, 2, 3, 4, 5, 6].map((seed) => play({ ...o, seed })), av = (k) => (l.reduce((a, x) => a + x[k], 0) / l.length).toFixed(1); console.log(n, "waves", av("wv"), "lamp out", av("out"), "points", av("sc"), "questions", av("nq"), "|", l[0].log, "|", l[0].mix);
}

/* Lighthouse Defense with nobody watching: made-up students of different skill play ten minutes (or a whole evening), so the waves can be kept fair.
   node tools/arena/cove-sim.mjs [minutes] [neg 1|0] : the class.   node tools/arena/cove-sim.mjs solo : each defense alone with the same coins, to see that none is far ahead or useless. */
import * as R from "../../js/coveCore.js?v=1"; import * as S from "../../js/coveSim.js?v=1"; import { buy as spend, runWave, coins } from "./cove-bot.js";
const QS = Array.from({ length: 24 }, (_, i) => ({ q: i + "+1", a: String(i + 1), f: "" })), MIN = +(process.argv[2]) || 10, NEG = process.argv[3] !== "0";
/** One student. acc: how often right. qt: seconds a question. more: questions they answer for two waves. wise: do they think about what is coming (0 to 1). map: which cove. */
export function play({ acc, qt, more, wise = 1, mins = MIN, seed = 5, fast = 2, map = seed % 5, neg = NEG }) {
    let r = seed * 7919 + 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, s = R.fresh(QS.length, seed, { neg }), log = []; let t = 0, nq = 0; const end = mins * 60, hap = (e) => R.apply(s, e, QS);
    const buy = () => spend(s, rnd, wise, hap), ask = () => { t += qt * (0.6 + 0.8 * rnd()); nq++; const q = R.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? QS[q].a : "zz"]); if (!ok) t += 9; return ok; };
    hap(["m", map]); buy();
    while (t < end) {
        let n = 0; while ((!s.gt || s.dm || (more > 1 && n < more - 1 && s.wv % 2)) && t < end) { ask(); n++; } if (t >= end) break; buy(); if (!hap(["s"])) continue; const w = runWave(s); t += w.t / fast + 3; const wv = s.wv; coins(s, w, hap); const x = hap(["w", w.lost]); log.push((wv + 1) + (x.out ? "✗" : w.lost ? "-" + w.lost : "") + "(" + Math.round(w.t) + ")"); buy();
    }
    return { wv: s.wv, out: s.out, sc: s.sc, nq, r: s.r, co: s.co, mix: s.tw.filter(Boolean).map((q) => q[0] + q[3] + q[4]).join(" "), log: log.join(" ") };
}
const KID = [["finds it hard ", { acc: 0.45, qt: 26, more: 1, wise: 0.5 }], ["typical       ", { acc: 0.7, qt: 20, more: 1, wise: 0.7 }], ["typical, extra", { acc: 0.7, qt: 20, more: 3, wise: 0.7 }], ["strong        ", { acc: 0.9, qt: 13, more: 3, wise: 1 }], ["strong, hurry ", { acc: 0.9, qt: 13, more: 1, wise: 1 }], ["just presses  ", { acc: 0.7, qt: 20, more: 1, wise: 0 }]];
if (process.argv[1].endsWith("cove-sim.mjs")) {
    if (process.argv[2] === "solo") for (const k of S.KEYS.concat(["mp", "mph", "mptb"])) { const l = []; for (const map of [0, 2, 3]) { let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, s = R.fresh(24, 5, {}), hap = (e) => R.apply(s, e, QS); hap(["m", map]); s.co = 60; let wv = 0; for (; wv < 45; wv++) { s.co += 30; s.gt = 1; s.dm = 0; s.lt = 20; spend(s, rnd, 1, hap, [...k]); hap(["s"]); const w = runWave(s); coins(s, w, hap); if (hap(["w", w.lost]).out) break; } l.push(wv + " " + s.tw.filter(Boolean).slice(0, 5).map((q) => q[0] + q[3] + q[4]).join(",")); } console.log(k.padEnd(5), l.join(" | ")); }
    else for (const [n, o] of KID) { const l = [1, 2, 3, 4, 5, 6].map((seed) => play({ ...o, seed })), av = (k) => (l.reduce((a, x) => a + x[k], 0) / l.length).toFixed(1); console.log(n, "waves", av("wv"), "out", av("out"), "points", av("sc"), "questions", av("nq"), "a right one", (av("sc") / av("r")).toFixed(1), "|", l[0].log, "|", l[0].mix, l[0].co); }
}

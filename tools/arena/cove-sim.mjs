/* Countdown Cove with nobody watching: made-up students of different skill play ten minutes (or a whole evening), so the waves can be kept fair.
   node tools/arena/cove-sim.mjs [minutes] [neg 1|0] */
import * as R from "../../js/coveCore.js?v=1"; import * as S from "../../js/coveSim.js?v=1"; import * as M from "../../js/coveMap.js?v=1";
const QS = Array.from({ length: 24 }, (_, i) => ({ q: i + "+1", a: String(i + 1), f: "" })), MIN = +(process.argv[2] || 10), NEG = process.argv[3] !== "0";
/** How much of the channel a spot sees. */
const seen = (m, x, y, r) => M.lane(m).pts.reduce((n, [a, b]) => n + ((a - x) * (a - x) + (b - y) * (b - y) < r * r ? 1 : 0), 0);
const best = {}; function spots(m, r) { const k = m + "|" + r; if (best[k]) return best[k]; const l = []; for (let x = 20; x < M.W; x += 20) for (let y = 30; y < M.H; y += 20) if (M.canStand(m, x, y, [])) l.push([x, y, seen(m, x, y, r)]); return (best[k] = l.sort((a, b) => b[2] - a[2])); }
/** One student. acc: how often right. qt: seconds a question. more: how many questions they answer for a wave. wise: do they think about what is coming (0 to 1). */
export function play({ acc, qt, more, wise = 1, mins = MIN, seed = 5, fast = 2 }) {
    let r = seed * 7919 + 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, s = R.fresh(QS.length, seed, { neg: NEG }), log = []; let t = 0, nq = 0, run = 0; const end = mins * 60, hap = (e) => R.apply(s, e, QS);
    const buy = () => {
        for (let guard = 0; guard < 20; guard++) {
            const m = R.coveOf(s), next = [1, 2].flatMap((i) => S.waveOf(s.wv + i, !!s.ng)), pos = next.reduce((a, c) => a + Math.max(0, c.v), 0), neg = next.reduce((a, c) => a + Math.max(0, -c.v), 0), T = s.tw.filter(Boolean), pw = (k) => T.filter((q) => q[0] === k).reduce((a, q) => a + R.spent(q), 0);
            const want = []; if (rnd() < wise) { want.push(["m", pos / (pw("m") + 5)]); if (s.ng) want.push(["p", neg / (pw("p") + 5)]); if (next.some((c) => Math.abs(c.v) > 11)) want.push(["d", (pos + neg) / (pw("d") + 14) * 0.8]); want.push(["b", (pos + neg) / (pw("b") + 40) * 0.7]); if (T.length > 3) want.push(["h", (pos + neg) / (pw("h") + 60) * 0.6]); want.sort((a, b) => b[1] - a[1]); } else want.push([R.kindsOf(s)[Math.floor(rnd() * R.kindsOf(s).length)], 1]);
            const k = want[0][0], mine = s.tw.map((q, i) => [q, i]).filter(([q]) => q && q[0] === k && R.nextOf(q)), up = mine.sort((a, b) => R.nextOf(a[0]).cost - R.nextOf(b[0]).cost)[0], cost = S.TOWERS[k].cost;
            if (up && (T.filter((q) => q[0] === k).length >= 2 || rnd() < 0.4)) { const n = R.nextOf(up[0]); if (s.co < n.cost) return; hap(["u", up[1], n.to[Math.floor(rnd() * n.to.length)]]); continue; }
            if (s.co < cost) return; const l = spots(m, 120), at = l.find((q) => rnd() < 0.3 + 0.5 * wise && M.canStand(m, q[0], q[1], s.tw)); if (!at || !hap(["b", k, at[0], at[1]])) return;
        }
    };
    const ask = () => { t += qt * (0.6 + 0.8 * rnd()); nq++; const q = R.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? QS[q].a : "zz"]); if (!ok) t += 9; return ok; };
    buy();
    while (t < end) {
        let n = 0; while ((!s.gt || n < more) && t < end) { ask(); n++; } if (t >= end) break; buy(); hap(["s"]); const w = S.makeSim(R.coveOf(s), S.waveOf(s.wv + 1, !!s.ng), s.tw); let g = 0; while (!w.done() && g++ < 30 * 200) { w.step(); w.fx.length = 0; } t += w.t / fast; run += w.t; const wv = s.wv; const x = hap(["w", w.lost]); log.push((wv + 1) + (x.out ? "✗" : w.lost ? "-" + w.lost : "") + "(" + Math.round(w.t) + "s)"); buy();
    }
    return { wv: s.wv, out: s.out, sc: s.sc, nq, r: s.r, mix: s.tw.filter(Boolean).map((q) => q[0] + q[3]).join(" "), log: log.join(" ") };
}
if (process.argv[1].endsWith("cove-sim.mjs")) for (const [n, o] of [["finds it hard ", { acc: 0.45, qt: 26, more: 1, wise: 0.5 }], ["typical       ", { acc: 0.7, qt: 20, more: 1, wise: 0.7 }], ["typical, saves", { acc: 0.7, qt: 20, more: 2, wise: 0.7 }], ["strong        ", { acc: 0.9, qt: 13, more: 2, wise: 1 }], ["strong, hurry ", { acc: 0.9, qt: 13, more: 1, wise: 1 }], ["just presses  ", { acc: 0.7, qt: 20, more: 1, wise: 0 }]]) {
    const l = [1, 2, 3, 4, 5, 6].map((seed) => play({ ...o, seed })), av = (k) => (l.reduce((a, x) => a + x[k], 0) / l.length).toFixed(1); console.log(n, "waves", av("wv"), "lamp out", av("out"), "points", av("sc"), "questions", av("nq"), "|", l[0].log, "|", l[0].mix);
}

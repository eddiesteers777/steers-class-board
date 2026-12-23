// Made-up students for Countdown Cove, by the real rules: tools/arena/cove-sim.mjs plays them with nobody watching, the trial page (tools/arena/wick, GAME=cove) puts them in a class or across from you.
import * as R from "../../js/coveCore.js?v=1"; import * as S from "../../js/coveSim.js?v=1"; import * as M from "../../js/coveMap.js?v=1";
/** How much of the channel a spot sees. */
const seen = (m, x, y, r) => M.lane(m).pts.reduce((n, [a, b]) => n + ((a - x) * (a - x) + (b - y) * (b - y) < r * r ? 1 : 0), 0);
const best = {}; function spots(m, r) { const k = m + "|" + r; if (best[k]) return best[k]; const l = []; for (let x = 20; x < M.W; x += 20) for (let y = 30; y < M.H; y += 20) if (M.canStand(m, x, y, [])) l.push([x, y, seen(m, x, y, r)]); return (best[k] = l.sort((a, b) => b[2] - a[2])); }
/** Spend what they have. wise: do they think about what is coming (0 to 1). */
export function buy(s, rnd, wise, hap) {
    for (let guard = 0; guard < 20; guard++) {
        const m = R.coveOf(s), next = [1, 2].flatMap((i) => S.waveOf(s.wv + i, !!s.ng)), pos = next.reduce((a, c) => a + Math.max(0, c.v), 0), neg = next.reduce((a, c) => a + Math.max(0, -c.v), 0), T = s.tw.filter(Boolean), pw = (k) => T.filter((q) => q[0] === k).reduce((a, q) => a + R.spent(q), 0);
        const want = []; if (rnd() < wise) { want.push(["m", pos / (pw("m") + 5)]); if (s.ng) want.push(["p", neg / (pw("p") + 5)]); if (next.some((c) => Math.abs(c.v) > 11)) want.push(["d", (pos + neg) / (pw("d") + 14) * 0.8]); want.push(["b", (pos + neg) / (pw("b") + 40) * 0.7]); if (T.length > 3) want.push(["h", (pos + neg) / (pw("h") + 60) * 0.6]); want.sort((a, b) => b[1] - a[1]); } else want.push([R.kindsOf(s)[Math.floor(rnd() * R.kindsOf(s).length)], 1]);
        const k = want[0][0], mine = s.tw.map((q, i) => [q, i]).filter(([q]) => q && q[0] === k && R.nextOf(q)), up = mine.sort((a, b) => R.nextOf(a[0]).cost - R.nextOf(b[0]).cost)[0], cost = S.TOWERS[k].cost;
        if (up && (T.filter((q) => q[0] === k).length >= 2 || rnd() < 0.4)) { const n = R.nextOf(up[0]); if (s.co < n.cost) return; hap(["u", up[1], n.to[Math.floor(rnd() * n.to.length)]]); continue; }
        if (s.co < cost) return; const l = spots(m, 120), at = l.find((q) => rnd() < 0.3 + 0.5 * wise && M.canStand(m, q[0], q[1], s.tw)); if (!at || !hap(["b", k, at[0], at[1]])) return;
    }
}
/** The next wave, all the way through: what it cost the lamp, and how long it took. */
export function runWave(s) { const w = S.makeSim(R.coveOf(s), S.waveOf(s.wv + 1, !!s.ng), s.tw); let g = 0; while (!w.done() && g++ < 30 * 200) { w.step(); w.fx.length = 0; } return { lost: w.lost, t: w.t }; }
/** One classmate, live. on(): still playing. left(): seconds until time is up. save(big): tell the others, as a real page does. both(j): the one across has answered Big Question j too. first(j): true when their Big Question answer was the quickest. */
export async function keeper({ s, qs, acc, qt, more = 1, wise = 0.8, rnd, hap, on, left, sleep, save, first, both }) {
    const big = async () => { const j = s.bq; if (!s.bg || j >= s.bg || left() > R.bigAt(s, j)) return; const at = left(), q = qs[R.bigIx(s, j)], ds = 70 + Math.floor(rnd() * 170), ok = rnd() < acc + 0.1; await sleep(3000 + ds * 100); if (!on()) return; hap(["q", j, ok ? String(q.a) : "zz", ds]); await save(true); while (on() && left() > at - 52 && !(both && both(j))) await sleep(500); if (both) await sleep(4000); if (ok && on() && first && (await first(j))) { hap(["p", j, rnd() < 0.6 ? "s" : "f"]); await save(true); } };
    const rest = async (ms) => { for (let left = ms; left > 0 && on(); left -= 500) { await sleep(Math.min(500, left)); await big(); } };   // everything stops for a Big Question
    buy(s, rnd, wise, hap);
    while (on()) {
        let n = 0, miss = 0; while ((!s.gt || n < more) && on()) { await rest(1000 * qt * (0.6 + 0.8 * rnd())); if (!on()) return; const q = R.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? String(qs[q].a) : "zz"]); n++; if (!ok) { miss = (miss + 1) % 2; await rest(1000 * (miss ? R.LOOK_S : R.COOL_S)); } else miss = 0; }
        if (!on()) return; buy(s, rnd, wise, hap); hap(["s"]); const w = runWave(s); await rest((1000 * w.t) / (wise > 0.7 ? 2 : 1.4)); if (!on()) return; hap(["w", w.lost]); buy(s, rnd, wise, hap); await save(false);
    }
}

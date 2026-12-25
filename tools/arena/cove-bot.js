// Made-up students for Lighthouse Defense, by the real rules: tools/arena/cove-sim.mjs plays them with nobody watching, the trial page (tools/arena/wick, GAME=cove) puts them in a class or across from you.
import * as R from "../../js/coveCore.js?v=2"; import * as S from "../../js/coveSim.js?v=2"; import * as M from "../../js/coveMap.js?v=2";
/** How much of the channel a spot sees. */
const seen = (m, x, y, r) => M.lane(m).pts.reduce((n, [a, b], i) => n + (i % 3 === 0 && (a - x) * (a - x) + (b - y) * (b - y) < r * r ? 1 : 0), 0);
const best = {}; function spots(m, r) { const k = m + "|" + r; if (best[k]) return best[k]; const l = []; for (let x = 20; x < M.W; x += 20) for (let y = 30; y < M.H; y += 20) if (M.canStand(m, x, y, [])) l.push([x, y, seen(m, x, y, r)]); return (best[k] = l.sort((a, b) => b[2] - a[2])); }
/** What a wise one builds, in order of what helps most for its price. only: just these kinds (cove-sim uses it to try one defense alone). */
const LIKE = { m: 1, p: 1, t: 1.15, h: 0.55, b: 0.9, d: 0.7, r: 0.95, l: 0.95 };
/** Spend what they have. wise: do they think about what is coming (0 to 1). */
export function buy(s, rnd, wise, hap, only) {
    for (let guard = 0; guard < 20; guard++) {
        const m = R.coveOf(s), kinds = R.kindsOf(s).filter((k) => !only || only.includes(k)), next = [1, 2].flatMap((i) => S.waveOf(s.wv + i, !!s.ng)), pos = next.reduce((a, c) => a + Math.max(0, c.v), 0), neg = next.reduce((a, c) => a + Math.max(0, -c.v), 0), all = pos + neg || 1, T = s.tw.filter(Boolean), pw = (k) => T.filter((q) => q[0] === k).reduce((a, q) => a + R.spent(q), 0);
        let k; if (rnd() < wise) k = kinds.map((x) => [x, (LIKE[x] * (x === "m" ? (2 * pos) / all : x === "p" ? (2 * neg) / all : x === "h" && T.length < 4 ? 0 : 1)) / (pw(x) + 1.4 * S.TOWERS[x].cost)]).sort((a, b) => b[1] - a[1])[0][0]; else k = kinds[Math.floor(rnd() * kinds.length)];
        const ups = []; s.tw.forEach((q, i) => { if (q && q[0] === k) ["a", "b"].forEach((w) => { const n = R.nextOf(q, w); if (n) ups.push([i, w, n[2]]); }); }); ups.sort((a, b) => (wise > 0.6 ? b[2] - a[2] : a[2] - b[2])); /* a wise one takes the path it began to the top */ const cost = S.TOWERS[k].cost, u = ups[0];
        if (u && (T.length >= 24 || u[2] < cost * 1.3 || T.length > 5 + s.wv / 4 || rnd() < 0.55)) { if (s.co < u[2]) return; if (!hap(["u", u[0], u[1]])) return; continue; }
        if (s.co < cost || T.length >= R.TOWERS_MAX) return; const l = spots(m, 110), at = l.find((q) => rnd() < 0.3 + 0.5 * wise && M.canStand(m, q[0], q[1], s.tw)); if (!at || !hap(["b", k, at[0], at[1]])) return;
    }
}
/** The next wave, all the way through: what it cost the lamp, how long it took and the coins it paid. */
export function runWave(s) { const w = S.makeSim(R.coveOf(s), S.waveOf(s.wv + 1, !!s.ng), s.tw, !!s.ng); let g = 0; while (!w.done() && w.lost < s.lt && g++ < 30 * 200) { w.step(); w.fx.length = 0; } return { lost: w.lost, t: w.t, co: w.coins }; }
const coins = (s, w, hap) => { const n = Math.min(w.co, S.purse(s.wv + 1) - s.pc); if (n > 0) hap(["c", n]); };
export { coins };
/** One classmate, live. on(): still playing. left(): seconds until time is up. save(big): tell the others, as a real page does. both(j): the one across has answered Big Question j too. first(j): true when their Big Question answer was the quickest. */
export async function keeper({ s, qs, acc, qt, more = 1, wise = 0.8, rnd, hap, on, left, sleep, save, first, both }) {
    const big = async () => { const j = s.bq; if (!s.bg || j >= s.bg || left() > R.bigAt(s, j)) return; const at = left(), q = qs[R.bigIx(s, j)], ds = 70 + Math.floor(rnd() * 170), ok = rnd() < acc + 0.1; await sleep(3000 + ds * 100); if (!on()) return; hap(["q", j, ok ? String(q.a) : "zz", ds]); await save(true); while (on() && left() > at - 52 && !(both && both(j))) await sleep(500); if (both) await sleep(4000); if (ok && on() && first && (await first(j))) { hap(["p", j, rnd() < 0.6 ? "s" : "f"]); await save(true); } };
    const rest = async (ms) => { for (let left = ms; left > 0 && on(); left -= 500) { await sleep(Math.min(500, left)); await big(); } };   // everything stops for a Big Question
    if (!s.wv && !s.tw.length) hap(["m", Math.floor(rnd() * M.MAPS.length)]); buy(s, rnd, wise, hap);
    while (on()) {
        let n = 0, miss = 0; while (((!s.gt || s.dm) || (more > 1 && n < more - 1 && s.wv % 2)) && on()) { await rest(1000 * qt * (0.6 + 0.8 * rnd())); if (!on()) return; const q = R.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? String(qs[q].a) : "zz"]); n++; if (!ok) { miss = (miss + 1) % 2; await rest(1000 * (miss ? R.LOOK_S : R.COOL_S)); } else miss = 0; }
        if (!on()) return; buy(s, rnd, wise, hap); if (!hap(["s"])) continue; const w = runWave(s); await rest((1000 * w.t) / (wise > 0.7 ? 2 : 1.4) + 2500); if (!on()) return; coins(s, w, hap); hap(["w", w.lost]); buy(s, rnd, wise, hap); await save(false);
    }
}

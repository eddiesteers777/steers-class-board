/* ==========================================
   Anchor Board — Countdown Cove on the projected board (Dec 23 2026): one student's cove at a time, playing out with the towers
   from their last save (in 1v1, a whole match side by side), the harbor the class lights together, and the top of the scores.
   A Big Question fills the screen while it is on; then the answer, and how many got it. Never who missed.
   js/arenaLive.js loads it only for a Countdown Cove game and hands it the scoreboard. Nothing is asked of the database.
========================================== */
import * as R from "./coveCore.js?v=1";
import * as S from "./coveSim.js?v=1";
import * as MAP from "./coveMap.js?v=1";
import * as D from "./coveDraw.js?v=1";

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, SHOT_S = 16;
let V = null;   // the picture, kept while the board redraws round it
function scene(code) {
    if (V && V.code === code) return V; if (V) V.stop();
    const box = el("div", "cvstage"), row = el("div", "cvstf"), goal = el("div", "wkgoal"), txt = el("span"), track = el("i", "wktrack"), fill = el("i", "wkfill"), over = el("div", "cvstbig"); over.hidden = true; track.append(fill); goal.append(txt, track); box.append(row, goal, over);
    const make = () => { const f = el("div", "cvf"), cv = el("canvas"), tag = el("div", "cvtag"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "A student's cove"); f.append(cv, tag); row.append(f); return { f, tag, F: D.makeField(cv), id: null, sim: null, c: null, m: 0, wv: 0, rest: 0 }; }, A = make(), B = make();
    let d = null, raf = 0, last = 0, dead = false, shotT = 0, turn = 0, art = null;
    const at = (no) => (d && d.kd ? d.kd.find((r) => r[0] === no) : null);
    /** Whose cove is on: the matches in turn, or the leader and then others with something built. */
    function pick() {
        const l = (d.kd || []).filter((r) => r[7] && r[7].length > 1); if (d.fmt === "duel") { const ms = (d.pairs || []).filter((p) => p.length > 1 && p.some((n) => l.some((r) => r[0] === n))); const p = ms[turn++ % Math.max(1, ms.length)]; put(A, p ? p[0] : null); put(B, p ? p[1] : null); return; }
        const r = l.length ? (turn % 2 === 0 ? l[(turn / 2) % Math.min(5, l.length)] : l[(turn * 7) % l.length]) : null; turn++; put(A, r ? r[0] : null);
    }
    function put(X, no) { X.id = no; X.sim = null; X.rest = 0.6; X.F.clear(); take(X); }
    function take(X) { const r = X.id == null ? null : at(X.id); if (!r) { X.c = { lt: R.LIGHT, tw: [] }; X.wv = 0; X.m = 0; X.tag.textContent = ""; X.tag.hidden = true; return; } const c = R.readCove(r[7]); if (!X.sim || X.wv !== r[4]) { X.wv = +r[4] || 0; X.m = MAP.mapOf(R.levelOf(X.wv)); X.c = c; if (X.sim) { X.sim = null; X.rest = 1; X.F.clear(); } } else { X.c.lt = c.lt; X.c.tw.length = 0; X.c.tw.push(...c.tw); } X.tag.hidden = false; X.tag.textContent = r[1] + " · " + (d.fmt === "duel" ? r[3] + " · " : "") + "Wave " + (X.wv + 1); }
    function run(X, dt, live) { if (!X.f.isConnected) return; if (!X.F.w || Math.abs(X.F.w - X.f.clientWidth) > 1) X.F.size(); if (live) { if (X.sim) { X.acc = Math.min((X.acc || 0) + dt, 0.2); while (X.acc >= S.DT) { X.acc -= S.DT; X.sim.step(); } if (X.sim.fx.length) { X.F.news(X.sim.fx, true); X.sim.fx = []; } if (X.sim.done()) { X.sim = null; X.rest = 2; } } else if (X.id != null && (X.rest -= dt) <= 0) X.sim = S.makeSim(X.m, S.waveOf(X.wv + 1, d.neg !== 0), X.c.tw); } X.F.draw({ m: X.m, tw: X.c.tw, sim: X.sim, dt: live ? dt : 0, lamp: X.c.lt / R.LIGHT, sel: -1, ghost: null, signs: true }); }
    const frame = (ts) => { raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (!box.isConnected || document.hidden || !d || !art) { last = 0; return; } if (last && ts - last < 15) return; const dt = last ? Math.min(0.08, (ts - last) / 1000) : 0, live = d.status === "play" && !d.paused && !d.big; last = ts; if (live && (shotT -= dt) <= 0) { shotT = SHOT_S; pick(); } if (!A.c) put(A, null); run(A, dt, live); if (!B.f.hidden) { if (!B.c) put(B, null); run(B, dt, live); } };
    D.loadArt("").then((x) => { if (dead) return; art = x; A.F.art(x); B.F.art(x); raf = requestAnimationFrame(frame); }, () => { txt.textContent = "The cove didn't load. Reload the board."; });
    return (V = { code, el: box, set(x) {
        const first = !d; d = x; const duel = x.fmt === "duel"; if (B.f.hidden === duel || first) { B.f.hidden = !duel; row.classList.toggle("two", duel); A.F.w = B.F.w = 0; } if (A.id != null) take(A); if (duel && B.id != null) take(B); if (A.id == null && shotT > 1.5) shotT = 1.5;
        const tot = +x.tot || 0, g = +x.goal || 1; txt.textContent = tot >= g ? "The whole harbor is lit! " + tot + " waves held" : "Together: " + tot + " of " + g + " waves held"; fill.style.width = Math.min(100, (100 * tot) / g) + "%";
        const q = x.big, k = q ? JSON.stringify(q) : ""; if (over.dataset.k !== k) { over.dataset.k = k; over.textContent = ""; over.hidden = !q; if (q) { over.append(el("h2", null, q.a ? "The answer" : "Big Question")); const p = el("p"); p.append(V.math ? V.math(q.a || q.t) : document.createTextNode(q.a || q.t)); over.append(p); if (q.ch && !q.a) { const u = el("ul"); q.ch.forEach((c, i) => { const li = el("li"); li.append(document.createTextNode("ABCDE"[i] + ". "), V.math ? V.math(c) : document.createTextNode(c)); u.append(li); }); over.append(u); } over.append(el("small", null, q.a ? (q.n === 1 ? "1 of you got it" : q.n + " of you got it") : duel ? "Every cove has stopped. The quickest right answer in each match picks an extra." : "Every cove has stopped. Take your time: right is what counts.")); } }
    }, stop() { dead = true; if (raf) cancelAnimationFrame(raf); box.remove(); V = null; } });
}
/** The play screen. side: the clock and the rest, from js/arenaLive.js. math: words with math in them, drawn. */
export function coveStage(d, side, math) {
    const wrap = el("div", "cvst"), v = scene(d.code); v.math = math; v.set(d); const s = el("div", "wkside2"); s.append(...side.top); const lead = el("div", "wklead"), rows = d.fmt === "teams" ? (d.teams || []).slice(0, 8).map((x) => [x.ic + " " + x.nm, x.sc]) : (d.kd || []).slice(0, 10).map((r) => [r[1], r[3]]);
    rows.forEach(([n, sc]) => { const r = el("div", "wkrow" + (sc > 0 && !rows.some((x) => x[1] > sc) ? " first" : "")); r.append(el("span", null, String(1 + rows.filter((x) => x[1] > sc).length)), el("b", null, n), el("em", null, String(sc))); lead.append(r); });
    s.append(lead, ...side.foot); wrap.append(v.el, s); return wrap;
}
export function endCove() { if (V) V.stop(); }

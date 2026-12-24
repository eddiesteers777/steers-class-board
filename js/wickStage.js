/* ==========================================
   Anchor Board — Wickwood on the projected board (Dec 21 2026): the whole valley, everyone in it, the lamps coming on as
   the class delivers glow, and the top of the scores. js/arenaLive.js loads it only for a Wickwood game and hands it the
   scoreboard; the picture keeps moving between scoreboards without asking the database for anything.
========================================== */
import * as M from "./wickMap.js?v=1";
import { loadArt, makeWorld, makeWalkers, makeBits } from "./wickWorld.js?v=1";
import { makeKids } from "./wickKids.js?v=3";

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
let V = null;   // the picture, kept while the board redraws round it
function scene(code) {
    if (V && V.code === code) return V; if (V) V.stop();
    const box = el("div", "wkstage"), cv = el("canvas"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Wickwood from above, with the class walking round it"); const goal = el("div", "wkgoal"), txt = el("span"), track = el("i", "wktrack"), fill = el("i", "wkfill"); track.append(fill); goal.append(txt, track); box.append(cv, goal);
    const walkers = makeWalkers(), bits = makeBits(); let world = null, kids = null, raf = 0, last = 0, t = 0, d = null, dawn = 0, off = 0, dead = false, top = new Set();
    const frame = (ts) => {
        raf = 0; if (dead) return; if (!box.isConnected) { if (++off > 600) return; } else off = 0; raf = requestAnimationFrame(frame); if (!box.isConnected || document.hidden || !d) { last = 0; return; } if (last && ts - last < 30) return;
        const dt = last ? Math.min(0.08, (ts - last) / 1000) : 0, live = d.status === "play" && !d.paused; last = ts; t += dt;
        if (live) walkers.step(dt, (a) => { a.back = t; bits.fly(a.x, a.y, M.BEACON.x, M.BEACON.y, 130, 9, 3 + Math.max(0, a.z)); }); bits.step(dt); kids.work(8);
        const w = cv.clientWidth, h = cv.clientHeight, z = Math.max(w / M.W, h / M.H), want = 0.1 + 0.36 * Math.pow((d.lit || 0) / M.LAMPS.length, 1.3) + (d.tot >= d.goal ? 0.54 : 0); dawn += (want - dawn) * Math.min(1, dt * 0.6);
        world.draw({ cam: { x: M.W / 2, y: M.H / 2 - (h / z < M.H ? 0 : 0), z }, t, dt, lit: d.lit || 0, dawn, people: walkers.list().map((a) => ({ pri: (top.has(a.id) ? 2 : 0) + (a.home || t - (a.back || -99) < 5 ? 3 : 0), lk: a.lk, px: 1.3, x: a.x, y: a.y, yaw: a.yaw, p: a.p, go: a.go && live, name: a.name, light: 130, big: Math.min(1.8, Math.max(1.1, 1 / z)), zone: a.z })), finds: [], shut: null, bits: bits.list, named: true, tag: Math.max(13, Math.min(30, w / 62)) });
    };
    loadArt("").then((art) => { if (dead) return; kids = makeKids(); world = makeWorld({ art, kids, canvas: cv }); if (d) world.lampsNow(Math.max(0, (d.lit || 0) - 1)); if (!raf) raf = requestAnimationFrame(frame); }, () => { txt.textContent = "The map didn't load. Reload the board."; });
    return (V = { code, el: box, set(x) { d = x; top = new Set((x.kd || []).slice().sort((a, b) => b[3] - a[3]).slice(0, 5).filter((q) => q[3] > 0).map((q) => q[0])); walkers.set((x.kd || []).map((r) => ({ id: r[0], name: r[1], lk: r[2], sc: r[3], z: r[4], lv: r[5] }))); const p = Math.min(100, Math.floor((100 * (x.tot || 0)) / Math.max(1, x.goal || 1))); txt.textContent = p >= 100 ? "The valley is lit!" : "Valley " + p + "% lit"; fill.style.width = p + "%"; if (world && !raf) raf = requestAnimationFrame(frame); }, stop() { dead = true; if (raf) cancelAnimationFrame(raf); if (kids) kids.stop(); box.remove(); V = null; }, info: () => ({ kids: kids && kids.busy(), tier: world && world.tier }) });
}
/** The play screen. side: the clock and the rest, from js/arenaLive.js. */
export function wickStage(d, side) {
    const wrap = el("div", "wkst"), v = scene(d.code); v.set(d); const s = el("div", "wkside2"); s.append(...side.top);
    const lead = el("div", "wklead"), rows = d.fmt === "teams" ? (d.teams || []).slice(0, 8).map((x) => [x.ic + " " + x.nm, x.sc]) : (d.lead || []).slice(0, 10).map((x) => [x.nm, x.sc]);
    rows.forEach(([n, sc], i) => { const r = el("div", "wkrow" + (sc > 0 && !rows.some((x) => x[1] > sc) ? " first" : "")); r.append(el("span", null, String(1 + rows.filter((x) => x[1] > sc).length)), el("b", null, n), el("em", null, String(sc))); lead.append(r); });
    s.append(lead, ...side.foot); wrap.append(v.el, s); return wrap;
}
export function endWick() { if (V) V.stop(); }
export const wickInfo = () => V && V.info();

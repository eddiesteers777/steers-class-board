/* ==========================================
   Anchor Board — Crow's Nest on the projected board (Dec 23 2026): the class climbing, the whole ship down the side with
   everyone's height, and the top of the scores. The camera goes to the leader, then the biggest bunch, then whoever has just
   climbed, a few seconds each. js/arenaLive.js loads it only for a Crow's Nest game and hands it the scoreboard; the picture
   keeps moving between scoreboards without asking the database for anything.
========================================== */
import * as C from "./mastCourse.js?v=1";
import * as R from "./mastCore.js?v=1";
import { loadArt, makeWorld, makeClimbers, makeBits, LOOKS } from "./mastWorld.js?v=1";
import { makeKids } from "./wickKids.js?v=3";

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, SHOT_S = 8;
let V = null;   // the picture, kept while the board redraws round it
function scene(code) {
    if (V && V.code === code) return V; if (V) V.stop();
    const box = el("div", "wkstage mststage"), cv = el("canvas"), map = el("canvas", "mstmap"), who = el("div", "mstwho"), goal = el("div", "wkgoal"), txt = el("span"), track = el("i", "wktrack"), fill = el("i", "wkfill"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "The class climbing the ship"); track.append(fill); goal.append(txt, track); box.append(cv, map, who, goal);
    const crew = makeClimbers(), bits = makeBits(), cam = { x: 15, y: 7, z: 40 }; let world = null, kids = null, raf = 0, last = 0, t = 0, d = null, off = 0, dead = false, shot = null, shotT = 0, kind = 0, mapAt = 0, top = new Set(), moved = [];
    /** Whose turn on camera: 0 the leader, 1 the biggest bunch, 2 someone who has just climbed. */
    function pick() {
        const L = crew.list(); if (!L.length) return null; const k = kind++ % 3; if (k === 2 && moved.length) { const a = crew.get(moved.shift()); if (a) return { id: a.id, why: a.name + " is climbing" }; }
        if (k === 1 && L.length > 3) { let best = null, n = 0; L.forEach((a) => { const c = L.filter((b) => Math.abs(b.y - a.y) < 6).length; if (c > n) { n = c; best = a; } }); if (n > 2) return { id: best.id, why: n + " climbers in " + (R.placeName(Math.min(best.y * C.FT, R.TOP), 0)).replace(/^The/, "the") }; }
        const lead = d && d.kd && d.kd[0], a = lead && lead[3] > 0 ? crew.get(lead[0]) : null; return a ? { id: a.id, why: "In front: " + a.name } : { id: L[Math.floor(Math.random() * L.length)].id, why: "" };
    }
    const frame = (ts) => {
        raf = 0; if (dead) return; if (!box.isConnected) { if (++off > 600) return; } else off = 0; raf = requestAnimationFrame(frame); if (!box.isConnected || document.hidden || !d) { last = 0; return; } if (last && ts - last < 15) return;
        const dt = last ? Math.min(0.08, (ts - last) / 1000) : 0, live = d.status === "play" && !d.paused; last = ts; if (live) { t += dt; crew.step(C.COURSE, dt, t); bits.step(dt); } kids.work(8);
        shotT -= dt; let a = shot && crew.get(shot.id); if (!a || shotT <= 0) { shot = pick(); shotT = shot && shot.why ? SHOT_S : 2; a = shot && crew.get(shot.id); who.textContent = shot ? shot.why : ""; who.hidden = !shot || !shot.why; if (a && Math.abs(a.y - cam.y) > 22) { cam.x = a.x; cam.y = a.y + 2; } }
        const w = cv.clientWidth, h = cv.clientHeight; cam.z = Math.max(w / 34, h / 17); const hw = w / 2 / cam.z, hh = h / 2 / cam.z, e = 1 - Math.exp(-2.4 * dt), y = Math.max(hh - 3.2, Math.min(C.COURSE.top + 9 - hh * 0.5, (a ? a.y : 5) + 1.5)); cam.x += ((hw * 2 >= C.W + 3 ? C.W / 2 : Math.max(hw - 1.5, Math.min(C.W + 1.5 - hw, a ? a.x : 15))) - cam.x) * e; cam.y += (y - cam.y) * e;
        world.draw({ C: C.COURSE, turned: false, cam, t, dt, broke: null, had: null, bits: bits.list, named: true, tag: Math.max(13, Math.min(30, w / 62)), people: crew.list().map((q) => ({ lk: q.lk, px: 1.3, x: q.x, y: q.y, right: q.right, f: q.f, front: q.front, stand: q.stand, name: q.name, pri: (shot && shot.id === q.id ? 4 : 0) + (top.has(q.id) ? 2 : 0), big: 1.12 })) });
        if (ts - mapAt > 200) { mapAt = ts; whole(); }
    };
    /** The whole ship, bottom to top, with a dot for everyone and a name for the first five. */
    function whole() {
        const k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(map.clientWidth * k), H = Math.round(map.clientHeight * k); if (!W || !H) return; if (map.width !== W || map.height !== H) { map.width = W; map.height = H; } const g = map.getContext("2d"), f = Math.min(H / 40, W / 10), x0 = W * 0.09, bw = W * 0.2, y = (ft) => H - f - ((H - f * 3) * Math.min(R.TOP, ft)) / R.TOP, n = C.LEVELS.length; g.clearRect(0, 0, W, H);
        for (let i = 0; i < n; i++) { const a = y((i + 1) * R.LEVEL_FT) + k, b = y(i * R.LEVEL_FT) - k, s = g.createLinearGradient(0, a, 0, b); s.addColorStop(0, LOOKS[i].sky[0]); s.addColorStop(1, LOOKS[i].sky[1]); g.fillStyle = s; g.beginPath(); g.roundRect ? g.roundRect(x0, a, bw, b - a, bw * 0.16) : g.rect(x0, a, bw, b - a); g.fill(); g.strokeStyle = "rgba(185,211,238,.4)"; g.lineWidth = k; g.stroke(); g.textBaseline = "alphabetic"; }
        const put = []; crew.list().slice().sort((a, b) => b.y - a.y).forEach((a) => { const q = y(a.y * C.FT) - f * 0.2; g.fillStyle = top.has(a.id) ? "#F2B33D" : "#F4F7FB"; g.strokeStyle = "rgba(8,27,69,.9)"; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(x0 + bw * (0.18 + 0.64 * a.u), q, f * 0.34, 0, 7); g.fill(); g.stroke(); if (top.has(a.id) && a.name) put.push([a.name, Math.max(q + f * 0.3, put.length ? put[put.length - 1][1] + f * 1.2 : 0)]); });
        for (let i = put.length - 1, max = H - f * 0.5; i >= 0; i--) { put[i][1] = Math.min(put[i][1], max); max = put[i][1] - f * 1.2; }   // five in a row at the bottom stay in the picture
        const tx = x0 + bw + W * 0.05; g.fillStyle = "rgba(185,211,238,.8)"; g.font = "600 " + Math.round(f * 0.92) + "px \"Instrument Sans\",system-ui,sans-serif"; for (let i = 0; i < n; i++) { const ty = y(i * R.LEVEL_FT) - k - f * 0.25; if (!put.some((p) => Math.abs(p[1] - ty) < f * 1.1)) g.fillText(C.LEVELS[i].n.replace(/^The /, ""), tx, ty); }
        g.fillStyle = "#F2B33D"; g.font = "800 " + Math.round(f * 1.05) + "px \"Instrument Sans\",system-ui,sans-serif"; put.forEach((p) => { let s = p[0]; while (s.length > 2 && g.measureText(s).width > W - tx - 3 * k) s = s.slice(0, -1); g.fillText(s, tx, p[1]); });
    }
    loadArt("").then((art) => { if (dead) return; kids = makeKids({ side: true }); world = makeWorld({ art, kids, canvas: cv }); if (!raf) raf = requestAnimationFrame(frame); }, () => { txt.textContent = "The ship didn't load. Reload the board."; });
    return (V = { code, el: box, set(x) {
        d = x; const kd = x.kd || [], was = new Map(crew.list().map((a) => [a.id, a.hi])); top = new Set(kd.slice().sort((a, b) => b[3] - a[3]).slice(0, 5).filter((q) => q[3] > 0).map((q) => q[0])); kd.forEach((r) => { if (was.has(r[0]) && r[4] > was.get(r[0]) && !moved.includes(r[0])) moved.push(r[0]); }); if (moved.length > 6) moved = moved.slice(-6); crew.set(C.COURSE, kd.map((r) => ({ id: r[0], name: r[1], lk: r[2], hi: r[4], lap: r[5] })));
        const tot = x.tot || 0, next = R.nextMark(tot), prev = x.lit ? R.MARKS[x.lit - 1][1] : 0; txt.textContent = "Together: " + tot.toLocaleString("en-US") + " ft. " + (next ? "Next up, " + next[0] + " (" + next[1].toLocaleString("en-US") + ")" : "Higher than Mount Everest!"); fill.style.width = next ? Math.min(100, (100 * (tot - prev)) / (next[1] - prev)) + "%" : "100%"; if (world && !raf) raf = requestAnimationFrame(frame);
    }, stop() { dead = true; if (raf) cancelAnimationFrame(raf); if (kids) kids.stop(); box.remove(); V = null; }, info: () => ({ kids: kids && kids.busy(), tier: world && world.tier, cam, shot }) });
}
/** The play screen. side: the clock and the rest, from js/arenaLive.js. */
export function mastStage(d, side) {
    const wrap = el("div", "wkst"), v = scene(d.code); v.set(d); const s = el("div", "wkside2"); s.append(...side.top);
    const lead = el("div", "wklead"), rows = d.fmt === "teams" ? (d.teams || []).slice(0, 8).map((x) => [x.ic + " " + x.nm, x.sc]) : (d.lead || []).slice(0, 10).map((x) => [x.nm, x.sc]);
    rows.forEach(([n, sc]) => { const r = el("div", "wkrow" + (sc > 0 && !rows.some((x) => x[1] > sc) ? " first" : "")); r.append(el("span", null, String(1 + rows.filter((x) => x[1] > sc).length)), el("b", null, n), el("em", null, String(sc))); lead.append(r); });
    s.append(lead, ...side.foot); wrap.append(v.el, s); return wrap;
}
export function endMast() { if (V) V.stop(); }
export const mastInfo = () => V && V.info();

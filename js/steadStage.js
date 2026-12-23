/* ==========================================
   Anchor Board — Cloudstead on the projected board (Dec 23 2026): the class's tower rising in the middle as everyone earns
   blocks, and round it the islands the teacher put up. The camera circles, then flies to one island at a time with its
   builder's name. js/arenaLive.js loads this only for a Cloudstead game and hands it the scoreboard. A build is fetched once,
   by its number, and only the ones the teacher put up are ever asked for (get).
========================================== */
import * as B from "./steadBlocks.js?v=2";
import * as P from "./steadPlans.js?v=2";

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, ease = (u) => u * u * (3 - 2 * u);
const TOUR = 11, WIDE = 9, MOST = 32;
let V = null;   // the picture, kept while the board redraws round it
/** Where island n floats: three rings round the tower, a little up and down. */
const spot = (n) => { const r = n < 8 ? 0 : n < 19 ? 1 : 2, i = [n, n - 8, n - 19][r], of = [8, 11, 13][r], q = (TAU * (i + r * 0.5)) / of, d = [38, 70, 102][r]; return { x: Math.cos(q) * d, z: Math.sin(q) * d, y: Math.sin(n * 2.4) * 5 - r * 3, q }; };
function scene(code, get) {
    if (V && V.code === code) return V; if (V) V.stop();
    const box = el("div", "wkstage sdstage"), cv = el("canvas"), who = el("div", "mstwho sdwho"), goal = el("div", "wkgoal"), txt = el("span"), track = el("i", "wktrack"), fill = el("i", "wkfill"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "The class tower and the islands your teacher put up"); who.hidden = true; track.append(fill); goal.append(txt, track); box.append(cv, who, goal);
    let view = null, tower = null, d = null, raf = 0, last = 0, t = 0, off = 0, dead = false, share = -1, shown = -1, place = 0, shot = { k: "wide", t: 0 }, cam = null, from = null, turn = 0, next = [], long = 0; const lands = new Map(), asked = new Map(), spots = new Map();
    const wants = () => (d && d.gi && !d.gh ? d.gi.slice(-MOST) : []);
    function fetchNew() { if (!view) return; const l = wants(), keep = new Set(l.map((x) => x[0])); lands.forEach((o, no) => { if (!keep.has(no)) { o.w.stop(); lands.delete(no); } }); l.forEach(([no, nm, v]) => { const o = lands.get(no); if (o) o.nm = nm; if (o && o.v === v) return; const k = no + "." + v; if ((asked.get(k) || 0) > Date.now()) return; asked.set(k, Date.now() + 2500); Promise.resolve(get("_i" + no)).then((x) => { if (dead) return; const b = x && B.read(x.a); if (!b || !wants().some((q) => q[0] === no && q[2] === v)) { setTimeout(() => { if (!dead && d) fetchNew(); }, 2600); return; } if (!spots.has(no)) spots.set(no, spot(place++)); const s = spots.get(no); let q = lands.get(no); if (!q) { const w = view.world({ w: B.W, h: B.H }); w.group.position.set(s.x - B.MID, s.y - B.GROUND, s.z - B.MID); q = { w }; lands.set(no, q); } q.w.set(b.a); q.v = v; q.nm = nm; q.a = b.a; q.s = s; next = next.filter((n) => n !== no); next.unshift(no); }, () => {}); }); }
    const lookFrom = (o, spin) => { let top = B.GROUND; for (let i = B.N - 1; i >= 0; i--) if (o.a[i]) { top = Math.floor(i / (B.W * B.W)); break; } const r = 17 + Math.max(0, top - 13) * 1.1, q = spin, y = o.s.y + (top - B.GROUND) * 0.42; return { p: [o.s.x + Math.sin(q) * r, y + r * 0.5, o.s.z + Math.cos(q) * r], l: [o.s.x, y - 0.5, o.s.z] }; };
    const wideFrom = (q) => { const n = lands.size, r = 46 + Math.min(3, Math.ceil(n / 9)) * 12; return { p: [Math.sin(q) * r, 20 + n * 0.5, Math.cos(q) * r], l: [0, 6, 0] }; };
    function cut() {   // where the camera goes next
        const stay = d && d.gb && lands.has(d.gb) ? d.gb : 0; if (stay) { if (shot.no !== stay) { from = cam; shot = { k: "one", no: stay, t: 0, q: Math.PI / 2 - spots.get(stay).q + 0.4 }; } return; }
        const had = shot.k === "one"; if (!had && lands.size) { if (!next.length) { next = [...lands.keys()]; for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; } } let no = next.shift(); while (no != null && !lands.has(no)) no = next.shift(); if (no != null) { from = cam; shot = { k: "one", no, t: 0, q: Math.PI / 2 - spots.get(no).q - 0.85 + Math.random() * 0.5 }; return; } }
        if (had && (next.length || (d && d.status === "done" && lands.size > 1)) && turn++ % 4 !== 3) { shot.k = "x"; cut(); return; } if (shot.k !== "wide") from = cam; shot = { k: "wide", t: 0 };
    }
    const frame = (ts) => {
        raf = 0; if (dead) return; if (!box.isConnected) { if (++off > 600) return; } else off = 0; raf = requestAnimationFrame(frame); if (!box.isConnected || document.hidden || !d) { last = 0; return; } if (last && ts - last < 15) return; const raw = last ? (ts - last) / 1000 : 0, dt = Math.min(0.08, raw); last = ts; t += dt; view.pace(raw);
        if (share >= 0) { const w = Math.min(share, shown < 0 ? share : shown + dt * 0.05), k = Math.floor(w * 90) / 90; if (Math.floor(shown * 90) / 90 !== k || shown < 0) tower.set(P.towerAt(k)); if (w > shown && shown >= 0 && Math.random() < dt * 9) { const y = P.TB + 2 + (P.TH - P.TB - 4) * w; view.burst(Math.random() * 8 - 4, y - 22, Math.random() * 8 - 4, 5, [[0.95, 0.75, 0.3], [1, 1, 1], [0.6, 0.8, 1]], { up: 4, out: 4, size: 0.45, life: 1.1 }); } shown = w; }
        shot.t += dt; if (shot.t > (shot.k === "one" ? TOUR : WIDE) || (shot.k === "one" && !lands.has(shot.no)) || (d.gb && lands.has(d.gb) && shot.no !== d.gb) || (shot.k === "wide" && shot.t > 2 && next.length && lands.has(next[0]) && lands.get(next[0]).fresh !== false && (lands.get(next[0]).fresh = false, true))) cut();
        const o = shot.k === "one" ? lands.get(shot.no) : null, w = o ? lookFrom(o, shot.q + shot.t * 0.11) : wideFrom(t * 0.045), u = from ? ease(clamp(shot.t / 2.4, 0, 1)) : 1; cam = from ? { p: from.p.map((v, i) => v + (w.p[i] - v) * u + (i === 1 ? Math.sin(u * Math.PI) * 5 : 0)), l: from.l.map((v, i) => v + (w.l[i] - v) * u) } : w; if (u >= 1) from = null;
        view.cam.position.set(...cam.p); view.cam.up.set(0, 1, 0); view.cam.lookAt(...cam.l); const nm = o && u > 0.6 && o.nm ? o.nm + "'s island" : ""; if (who.textContent !== nm) who.textContent = nm; who.hidden = !nm;
        const l = d.ends ? Math.max(0, d.ends - (d.paused || Date.now())) : null; if (l != null && l > long) long = l; view.day(d.status === "done" ? 0.8 : l == null ? 0.3 : clamp(1 - l / Math.max(60000, long), 0.03, 1) * 0.86); view.render(d.paused ? 0 : dt);
    };
    Promise.all([import("./vendor/three.min.js?v=3"), import("./steadView.js?v=2")]).then(async ([T, vw]) => { const art = await vw.loadTiles(""); if (dead) return; view = vw.makeView(T, cv, art, { sharp: 1.25 }); view.cam.fov = 42; view.cam.far = 420; view.cam.near = 0.5; view.cam.updateProjectionMatrix(); tower = view.world({ w: P.TW, h: P.TH }); tower.group.position.set(-P.TW / 2, -22, -P.TW / 2); fetchNew(); if (!raf) raf = requestAnimationFrame(frame); }).catch((e) => { console.warn("Cloudstead's board picture:", e); who.hidden = false; who.textContent = "This computer can't draw the islands. The scores still work."; });
    return (V = { code, el: box, set(x) {
        d = x; const p = Math.min(100, Math.floor((100 * (x.tot || 0)) / Math.max(1, x.goal || 1))), n = (x.gi || []).length; share = clamp((x.tot || 0) / Math.max(1, x.goal || 1), 0, 1);
        txt.textContent = x.status === "done" ? (p >= 100 ? "You finished the class tower!" : "The class tower is " + p + "% built") + (x.way === "print" ? " · " + (+x.bd || 0) + (+x.bd === 1 ? " blueprint" : " blueprints") : n ? " · " + n + (n === 1 ? " island" : " islands") : "") : (p >= 100 ? "The class tower is lit!" : "Class tower " + p + "%") + (x.way === "print" ? " · " + (+x.bd || 0) + (+x.bd === 1 ? " blueprint built" : " blueprints built") : x.build ? " · Build: " + x.build : ""); fill.style.width = p + "%"; fetchNew(); if (view && !raf) raf = requestAnimationFrame(frame);
    }, stop() { dead = true; if (raf) cancelAnimationFrame(raf); if (view) view.stop(); box.remove(); V = null; }, info: () => ({ view: view && view.info(), lands: lands.size, shot, shown, faces: [...lands.values()].reduce((s, o) => s + o.w.faces, 0) + (tower ? tower.faces : 0) }), go(k, no) { from = null; shot = k === "wide" ? { k, t: 0 } : { k: "one", no, t: 0, q: Math.PI / 2 - spots.get(no).q - 0.5 }; } });
}
/** The play screen. side: the clock and the rest, from js/arenaLive.js. get: reads one copy by its name. */
export function steadStage(d, side, get) {
    const wrap = el("div", "wkst"), v = scene(d.code, get); v.set(d); const s = el("div", "wkside2"); s.append(...side.top);
    const lead = el("div", "wklead"), rows = d.fmt === "teams" ? (d.teams || []).slice(0, 8).map((x) => [x.ic + " " + x.nm, x.sc]) : (d.lead || []).slice(0, 10).map((x) => [x.nm, x.sc]);
    rows.forEach(([n, sc]) => { const r = el("div", "wkrow" + (sc > 0 && !rows.some((x) => x[1] > sc) ? " first" : "")); r.append(el("span", null, String(1 + rows.filter((x) => x[1] > sc).length)), el("b", null, n), el("em", null, String(sc))); lead.append(r); });
    s.append(el("p", "vrsec sdlead", d.way === "print" ? "Points" : "Blocks earned"), lead, ...side.foot); wrap.append(v.el, s); return wrap;
}
export function endStead() { if (V) V.stop(); }
export const steadInfo = () => V;

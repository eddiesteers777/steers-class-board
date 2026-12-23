/* ==========================================
   Anchor Board — Harbor Glass on the projected board (Dec 23 2026): the old harbor wall, with the windows the teacher put up.
   Each new one is drawn big, line by line, then takes its place; in quiet moments the board shows one again. Windows that are lit
   but not up yet glow as plain glass, so the class sees the harbor fill without seeing a drawing nobody has checked.
   js/arenaLive.js loads this only for a Harbor Glass game and hands it the scoreboard. A drawing is fetched once, by its number,
   and only the numbers the teacher put up are ever asked for (get).
========================================== */
import * as A from "./glassArt.js?v=1";
import * as D from "./glassDraw.js?v=1";

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches, ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const pic = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const COME = 0.7, DRAW = 5.2, STAY = 4.2, GO = 0.8, QUIET = 9;   // seconds: a window comes forward, is drawn, stays, goes to its place; the wait before an old one is shown again
let V = null;   // the picture, kept while the board redraws round it
function scene(code, get) {
    if (V && V.code === code) return V; if (V) V.stop();
    const box = el("div", "wkstage glstage"), cv = el("canvas"), goal = el("div", "wkgoal"), txt = el("span"), track = el("i", "wktrack"), fill = el("i", "wkfill"); cv.setAttribute("role", "img"); track.append(fill); goal.append(txt, track); box.append(cv, goal);
    const arts = new Map(), asked = new Map(), faces = new Map(); let wall = null, ring = null, d = null, raf = 0, last = 0, off = 0, dead = false, back = null, backK = "", spots = [], S0 = 0, shown = new Set(), queue = [], big = null, idle = 0, turn = 0, first = true;
    const up = () => (d && d.gw && !d.gh ? d.gw.filter((w) => arts.has(w[0])) : []);
    function fetchNew() { (d.gw || []).forEach(([i]) => { if (arts.has(i) || (asked.get(i) || 0) > Date.now()) return; asked.set(i, Date.now() + 2500); Promise.resolve(get("_w" + i)).then((x) => { const a = x && A.read(x.a); if (dead) return; if (a) { arts.set(i, a); wake(); } else setTimeout(() => { if (!dead && d) fetchNew(); }, 2600); }, () => {}); }); }
    /** A window as the wall shows it, made once at each size. */
    function face(i, S) { const k = i + "|" + S; if (!faces.has(k)) { if (faces.size > 260) faces.clear(); const c = document.createElement("canvas"); c.width = c.height = S; D.picture(c.getContext("2d"), arts.get(i), S, 1); faces.set(k, c); } return faces.get(k); }
    /** Where n round windows go: as big as they can be, rows centered. */
    function lay(n, W, H) { const L = W * 0.075, T = H * 0.085, w = W - L * 2, h = H - T * 2.1; let best = null; for (let r = 1; r <= 7; r++) { const c = Math.ceil(n / r), s = Math.min(w / c, h / (r * 1.13)); if (!best || s > best.s) best = { r, c, s }; } const out = [], { r, c, s } = best; for (let i = 0; i < n; i++) { const y = Math.floor(i / c), inRow = y === r - 1 || (y + 1) * c > n ? n - y * c : c; out.push({ x: W / 2 + ((i % c) - (inRow - 1) / 2) * s, y: T + (h - r * s * 1.13) / 2 + (y + 0.47) * s * 1.13, s: s * 0.9 }); } return out; }
    const plate = (g, name, x, y, f, k = 1) => { if (!name) return; g.save(); g.globalAlpha = k; g.font = "700 " + f + "px \"Instrument Sans\",system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(name).width + f * 1.2, h = f * 1.5; g.fillStyle = "rgba(8,20,54,.9)"; g.strokeStyle = "rgba(233,183,92,.75)"; g.lineWidth = Math.max(1, f * 0.08); g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke(); g.fillStyle = "#FFF3D6"; g.fillText(name, x, y + f * 0.05); g.restore(); };
    const glow = (g, x, y, r, c, k) => { const q = g.createRadialGradient(x, y, r * 0.5, x, y, r * 1.7); q.addColorStop(0, "rgba(" + c.join() + "," + 0.55 * k + ")"); q.addColorStop(1, "rgba(" + c.join() + ",0)"); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = q; g.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4); g.restore(); };
    function empty(S, lit) { const k = "e" + lit + S; if (!faces.has(k)) { const c = document.createElement("canvas"); c.width = c.height = S; D.picture(c.getContext("2d"), { moves: [], strokes: [] }, S, lit); faces.set(k, c); } return faces.get(k); }
    /** The wall and every window in its place: only made again when something on it changes. */
    function wallNow(W, H) {
        const l = up().filter((w) => shown.has(w[0])), more = Math.max(0, (d.tot || 0) - l.length), n = Math.max(8, l.length + Math.min(more, 6), l.length + 1), key = [W, H, l.map((w) => w[0] + w[1]).join(), Math.min(more, n - l.length), n, big ? big.i : 0, d.gh].join("|"); if (key === backK && back) return; backK = key;
        if (!back || back.width !== W || back.height !== H) { back = document.createElement("canvas"); back.width = W; back.height = H; } const g = back.getContext("2d"), k = Math.max(W / wall.width, H / wall.height); g.globalAlpha = 1; g.drawImage(wall, (W - wall.width * k) / 2, (H - wall.height * k) / 2, wall.width * k, wall.height * k); g.fillStyle = "rgba(6,14,42,.34)"; g.fillRect(0, 0, W, H);
        spots = lay(n, W, H); spots.forEach((p, i) => { const w = l[i], gone = w && big && big.i === w[0], on = w || i - l.length < more, S = Math.round(p.s * D.RING); if (on && !gone) glow(g, p.x, p.y, p.s / 2, w ? D.tint(arts.get(w[0])) : [120, 180, 240], w ? 1 : 0.5); g.drawImage(w && !gone ? face(w[0], S) : empty(S, on && !gone ? 1 : 0), p.x - S / 2, p.y - S / 2); g.drawImage(ring, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); if (w && d.names && !gone) plate(g, w[1], p.x, p.y + p.s * 0.53, clamp(p.s * 0.1, H * 0.02, H * 0.032)); });
    }
    const spotOf = (i) => { const l = up().filter((w) => shown.has(w[0])), n = l.findIndex((w) => w[0] === i); return n >= 0 ? spots[n] : null; };
    function start(i, fresh) { const w = (d.gw || []).find((x) => x[0] === i); if (!w || !arts.has(i)) return; big = { i, name: d.names ? w[1] : "", t: 0, fresh, S: 0, c: null, done: 0 }; idle = 0; }
    function stepBig(dt, W, H) {
        const hold = d.gb === big.i, a = arts.get(big.i), n = a.strokes.length, F = Math.round(Math.min(H * 0.86, W * 0.94)), S = Math.round(F * D.RING), T = COME + DRAW + STAY; big.t += dt; if (hold) big.t = Math.min(big.t, T - 0.01); if (calm() && big.t < COME + DRAW) big.t = COME + DRAW;
        if (!big.c || big.S !== S) { big.S = S; big.c = document.createElement("canvas"); big.c.width = big.c.height = S; big.done = 0; big.full = null; } const want = clamp(Math.ceil(((big.t - COME * 0.8) / DRAW) * n), 0, n), g = big.c.getContext("2d"); while (big.done < want) { g.save(); g.scale(S / 1000, S / 1000); D.stroke(g, a.strokes[big.done], a.moves); g.restore(); big.done++; }
        const lit = clamp((big.t - COME - DRAW) / 0.8, 0, 1); if (big.t >= T + GO) { shown.add(big.i); backK = ""; big = null; } return { F, S, lit, a, T };
    }
    function frame(ts) {
        raf = 0; if (dead) return; if (!box.isConnected) { if (++off > 600) return; } else off = 0; raf = requestAnimationFrame(frame); if (!box.isConnected || document.hidden || !d || !wall) { last = 0; return; } if (last && ts - last < 30) return; const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
        const k = Math.min(1.5, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; backK = ""; S0 = 0; }
        const l = up(), ids = new Set(l.map((w) => w[0])); [...shown].forEach((i) => { if (!ids.has(i)) shown.delete(i); }); if (big && !ids.has(big.i)) big = null; queue = queue.filter((i) => ids.has(i));
        if (first && l.length === (d.gw || []).length) { first = false; l.forEach((w) => shown.add(w[0])); } l.forEach((w) => { if (!first && !shown.has(w[0]) && !queue.includes(w[0]) && !(big && big.i === w[0])) queue.push(w[0]); });
        if (d.status === "done" && queue.length) { queue.forEach((i) => shown.add(i)); queue = []; }
        if (!d.paused) { if (d.gb && ids.has(d.gb) && (!big || big.i !== d.gb)) { queue = queue.filter((i) => i !== d.gb); if (big) shown.add(big.i); start(d.gb, false); } else if (!big && queue.length) { while (queue.length > 2) shown.add(queue.shift()); start(queue.shift(), true); } else if (!big && l.length) { idle += dt; if (idle > QUIET) start(l[turn++ % l.length][0], false); } }
        const was = big && !shown.has(big.i); if (was && big.t >= COME + DRAW + STAY) shown.add(big.i); wallNow(W, H); const g = cv.getContext("2d"), still = !big && S0 === backK; if (still) return; g.drawImage(back, 0, 0); S0 = backK; if (!big) return;
        const { F, lit, a, T } = stepBig(d.paused ? 0 : dt, W, H); if (!big) { S0 = 0; return; } const p = spotOf(big.i), inn = ease(clamp(big.t / COME, 0, 1)), out = big.t > T ? ease(clamp((big.t - T) / GO, 0, 1)) : 0, home = p || { x: W / 2, y: H / 2, s: F * 0.3 }, from = big.fresh && big.t < T ? { x: W / 2, y: H * 1.3, s: F * 0.7 } : home;
        const e = out ? 1 - out : inn, o = out ? home : from, x = o.x + (W / 2 - o.x) * e, y = o.y + (H * 0.475 - o.y) * e, s = o.s + (F - o.s) * e, S = s * D.RING; g.fillStyle = "rgba(4,10,32," + 0.62 * e + ")"; g.fillRect(0, 0, W, H); if (lit) glow(g, x, y, s / 2, D.tint(a), lit * 1.1);
        g.save(); g.beginPath(); g.arc(x, y, S / 2 + 1, 0, TAU); g.clip(); g.drawImage(empty(Math.round(F * D.RING), 0), x - S / 2, y - S / 2, S, S); if (lit > 0) { if (!big.full) { big.full = document.createElement("canvas"); big.full.width = big.full.height = big.S; D.picture(big.full.getContext("2d"), a, big.S, 1, big.c); } g.drawImage(big.c, x - S / 2, y - S / 2, S, S); g.globalAlpha = lit; g.drawImage(big.full, x - S / 2, y - S / 2, S, S); g.globalAlpha = 1; } else g.drawImage(big.c, x - S / 2, y - S / 2, S, S); g.restore();
        g.drawImage(ring, x - s / 2, y - s / 2, s, s); plate(g, big.name, x, y + s * 0.5, H * 0.045, e);
    }
    const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
    Promise.all([pic("art/glass/wall.webp?v=1"), pic("art/glass/ring.webp?v=1")]).then(([w, r]) => { if (dead) return; wall = w; ring = r; wake(); }, () => { txt.textContent = "The wall didn't load. Reload the board."; });
    return (V = { code, el: box, set(x) {
        d = x; fetchNew(); const tot = x.tot || 0, up1 = (x.gw || []).length, over = x.status === "done", p = Math.min(100, (100 * tot) / Math.max(1, x.goal || 1)), n = tot + (tot === 1 ? " window" : " windows"); cv.setAttribute("aria-label", "The harbor wall. " + n + " lit, " + up1 + " up on the wall."); txt.textContent = over ? "Your class lit " + n + "!" : p >= 100 ? n + " lit. The whole harbor is glowing!" : n + " lit. Goal: " + x.goal; fill.style.width = p + "%"; wake();
    }, stop() { dead = true; if (raf) cancelAnimationFrame(raf); box.remove(); V = null; }, info: () => ({ big: big && Object.assign({}, big, { c: 0, full: 0 }), shown: [...shown], arts: arts.size, queue }) });
}
/** The play screen, and the ending. side: the clock and the rest, from js/arenaLive.js. get(name): one of this room's saved drawings. */
export function glassStage(d, side, get) {
    const wrap = el("div", "wkst"), v = scene(d.code, get); v.set(d); const s = el("div", "wkside2"); s.append(...side.top);
    const lead = el("div", "wklead"), rows = d.fmt === "teams" ? (d.teams || []).slice(0, 8).map((x) => [x.ic + " " + x.nm, x.sc]) : (d.lead || []).slice(0, 10).map((x) => [x.nm, x.sc]);
    rows.forEach(([n, sc]) => { const r = el("div", "wkrow" + (sc > 0 && !rows.some((x) => x[1] > sc) ? " first" : "")); r.append(el("span", null, String(1 + rows.filter((x) => x[1] > sc).length)), el("b", null, n), el("em", null, String(sc))); lead.append(r); });
    s.append(lead, ...side.foot); wrap.append(v.el, s); return wrap;
}
export const glassInfo = () => V && V.info();

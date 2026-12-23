/* ==========================================
   Anchor Board — Countdown Cove, the picture (Dec 23 2026): one cove on a canvas. The student's page draws their own with it and,
   in a duel, their classmate's; the board draws whoever is on camera. Pictures: art/cove (tools/raidart/cove.py). The numbers,
   signs and little equations are drawn here, so they stay sharp at any size.
   A cove is 800 by 600 (js/coveMap.js); the map picture reaches 220 past it on each side and 80 above and below.
========================================== */
import * as MAP from "./coveMap.js?v=1";
import { THINGS, ANIMALS } from "./coveArt.js?v=1";
import { KIND, TOWERS, signOf, statOf, numText } from "./coveSim.js?v=1";

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FONT = '"Instrument Sans",system-ui,sans-serif', EX = 220, EY = 80;
export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
let art = null, mapsAt = {};
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** The towers and animals, once. Each cove's map comes when it is first needed. */
export function loadArt(base = "") { if (!art) art = Promise.all([picture(base + "art/cove/things.webp?v=1"), picture(base + "art/cove/animals.webp?v=1")]).then(([things, animals]) => ({ things, animals, base }), (e) => { art = null; throw e; }); return art; }
export function loadMap(m, base = "") { return mapsAt[m] || (mapsAt[m] = picture(base + "art/cove/map" + (m + 1) + ".webp?v=1").catch((e) => { delete mapsAt[m]; throw e; })); }

const pill = (g, x, y, w, h) => { g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else g.rect(x - w / 2, y - h / 2, w, h); };
export const WARM = "#E2432B", COOL = "#3D53D8";   // numbers above zero, and below: each also has its sign, never color alone
/** A number the way it rides: white on a warm or a cool float. */
export function badge(g, x, y, text, v, s) { g.font = "800 " + s + "px " + FONT; const w = Math.max(s * 1.5, g.measureText(text).width + s * 0.8), h = s * 1.36; g.fillStyle = "rgba(5,16,48,.35)"; pill(g, x, y + s * 0.13, w + 3, h + 3); g.fill(); g.fillStyle = "#fff"; pill(g, x, y, w + s * 0.22, h + s * 0.22); g.fill(); g.fillStyle = v < 0 ? COOL : WARM; pill(g, x, y, w, h); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, y + s * 0.06); return w; }

/** A tower's picture on a canvas of its own (the Build buttons). */
export function icon(kind, lv, px, A) { const c = document.createElement("canvas"), k = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1); c.width = c.height = Math.round(px * k); c.style.width = c.style.height = px + "px"; const g = c.getContext("2d"), a = THINGS[kind + Math.min(4, lv) + (kind === "m" || kind === "p" ? "-3" : "")], f = Math.min(c.width / a[2], c.height / a[3]) * 0.98; g.drawImage(A.things, a[0], a[1], a[2], a[3], (c.width - a[2] * f) / 2, (c.height - a[3] * f) / 2, a[2] * f, a[3] * f); return c; }

/** One canvas showing one cove. */
export function makeField(cv) {
    const F = { cv, k: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1, t: 0 }; let A = null, bg = null, bgKey = "", mapImg = null, mapM = -1, floats = [], rings = [], homes = [], flash = [], dim = 0, kick = {}, seen = new Map();
    F.ready = () => !!A && !!mapImg; F.art = (x) => { A = x; };
    /** wide: the picture may show more than the cove itself (a student alone, the board). */
    F.size = (wide) => {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; F.dpr = Math.min(1.5, window.devicePixelRatio || 1); const W = Math.round(w * F.dpr), H = Math.round(h * F.dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        F.w = w; F.h = h; F.k = Math.min(w / MAP.W, h / MAP.H); F.ox = (w - MAP.W * F.k) / 2; F.oy = (h - MAP.H * F.k) / 2; F.wide = wide; return true;
    };
    F.toCove = (px, py) => { const r = cv.getBoundingClientRect(); return [((px - r.left) * (F.w / r.width) - F.ox) / F.k, ((py - r.top) * (F.h / r.height) - F.oy) / F.k]; };
    F.toPage = (x, y) => [F.ox + x * F.k, F.oy + y * F.k];
    F.clear = () => { floats = []; rings = []; homes = []; flash = []; seen.clear(); };
    function ground(m) {
        if (mapM !== m) { mapM = m; mapImg = null; bgKey = ""; loadMap(m, A.base).then((i) => { if (mapM === m) { mapImg = i; bgKey = ""; } }, () => { if (mapM === m) mapM = -1; }); }
        const key = m + "|" + cv.width + "x" + cv.height + "|" + !!mapImg; if (bgKey === key) return; bgKey = key; bg = bg || document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const g = bg.getContext("2d"); g.fillStyle = "#6DB04C"; g.fillRect(0, 0, bg.width, bg.height); if (!mapImg) return;
        g.imageSmoothingQuality = "high"; const s = F.k * F.dpr, W = MAP.W + 2 * EX, H = MAP.H + 2 * EY, x = F.ox * F.dpr - EX * s, y = F.oy * F.dpr - EY * s;
        if (x > 0 || y > 0 || x + W * s < bg.width || y + H * s < bg.height) { const c = Math.max(bg.width / W, bg.height / H) * 1.15; g.save(); g.filter = "blur(14px) brightness(.8)"; g.drawImage(mapImg, (bg.width - W * c) / 2, (bg.height - H * c) / 2, W * c, H * c); g.restore(); }   // a very tall or very wide window: the same cove, out of focus
        g.drawImage(mapImg, x, y, W * s, H * s);
    }
    const spr = (g, a, x, y, z = 1, flip = false) => { const w = (a[2] / a[6]) * z, h = (a[3] / a[6]) * z, ax = (a[4] / a[6]) * z, ay = (a[5] / a[6]) * z; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(A.things, a[0], a[1], a[2], a[3], -ax, -ay, w, h); g.restore(); };
    /** What the wave just did: equations, splashes, rings. list: js/coveSim.js fx. eq: show the equations. */
    F.news = (list, eq) => {
        list.forEach((e) => {
            if (e.k === "hit") { if (eq && floats.length < 7) floats.push({ x: e.x, y: e.y - 30, t: 0, s: numText(e.from) + " " + e.op + " = " + numText(e.to), z: e.to === 0 }); flash.push({ x: e.x, y: e.y, t: 0, c: TOWERS[e.t].c }); }
            else if (e.k === "home") homes.push({ x: e.x, y: e.y, t: 0, a: e.a }); else if (e.k === "ring") rings.push({ x: e.x, y: e.y, r: e.r, t: 0 }); else if (e.k === "leak") dim = 1; else if (e.k === "fire") kick[e.i] = 1;
        }); if (flash.length > 40) flash.splice(0, flash.length - 40);
    };
    function tower(g, q, i, aim) {
        const [t, x, y, lv] = q, look = Math.min(4, lv); let a, flip = false; const kk = kick[i] || 0;
        if (t === "m" || t === "p") { const d = aim == null ? 25 : (aim * 180) / Math.PI, up = -d, mir = Math.abs(up) > 90, u = mir ? (up > 0 ? 180 - up : -180 - up) : up, n = clamp(Math.round((90 - u) / 45), 0, 4); a = THINGS[t + look + "-" + n]; flip = mir; } else a = THINGS[t + look];
        g.fillStyle = "rgba(8,30,20,.28)"; g.beginPath(); g.ellipse(x + 4, y + 5, 25, 15, 0, 0, TAU); g.fill(); spr(g, a, x, y + 2, 1 + kk * 0.07, flip);
    }
    /** What it does, under it. All of them after the towers, so none is covered. */
    function sign(g, [t, x, y, lv]) { const s = signOf(t, lv).replace("|n| " + "−", "|n|−"); g.font = "800 14px " + FONT; const w = g.measureText(s).width + 10; g.fillStyle = "rgba(8,27,69,.88)"; pill(g, x, y + 22, w, 18); g.fill(); g.strokeStyle = TOWERS[t].c; g.lineWidth = 1.4; g.stroke(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y + 22.8); }
    function animal(g, c, t) {
        const a = ANIMALS[c.k], w = KIND[c.k].w, z = w / a[2], old = seen.get(c.id) || { x: c.p[0], face: 1 }, dx = c.p[0] - old.x; if (Math.abs(dx) > 0.25) old.face = dx > 0 ? 1 : -1; old.x = c.p[0]; seen.set(c.id, old);
        const bob = Math.sin(t * 5 + c.id * 1.7) * 1.6, x = c.p[0], y = c.p[1] + bob, hit = clamp(1 - (F.simT - c.hit) * 6, 0, 1); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, c.p[1] + w * 0.2, w * 0.52 + Math.sin(t * 4 + c.id) * 2, w * 0.17, 0, 0, TAU); g.stroke();
        g.save(); g.translate(x, y); g.scale(old.face * (1 + hit * 0.14), 1 - hit * 0.1); g.drawImage(A.animals, a[0], a[1], a[2], a[3], -w / 2, -a[3] * z * 0.68, w, a[3] * z); g.restore();
        if (c.slow < 1) { g.fillStyle = "rgba(214,240,245,.42)"; g.beginPath(); g.ellipse(x, y + 2, w * 0.55, w * 0.26, 0, 0, TAU); g.fill(); }
        const n = Math.abs(c.v); badge(g, x, y + w * 0.17, c.x || numText(c.v), c.x ? (c.v < 0 ? -1 : 1) : c.v, n > 99 || c.k === "kraken" || c.k === "whale" ? 21 : 18);
    }
    /**
     * s: { m: which cove, tw, sim (or null), dt, live: is time moving, lamp: 0 to 1, sel: a tower's place or -1, ghost: { t, x, y, ok } | null, signs, tick }
     */
    F.draw = (s) => {
        if (!A || !F.w) return; const g = cv.getContext("2d"), dt = Math.min(0.1, s.dt || 0), sim = s.sim; F.t += dt; const t = F.t; F.simT = sim ? sim.t : 0; ground(s.m);
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(F.k * F.dpr, 0, 0, F.k * F.dpr, F.ox * F.dpr, F.oy * F.dpr);
        const len = MAP.lane(s.m).len; g.strokeStyle = "rgba(255,255,255,.34)"; g.lineWidth = 2; g.lineCap = "round"; if (!calm()) for (let i = 0; i < 26; i++) { const d = (i * (len / 26) + t * 26) % len, a = MAP.at(s.m, d), b = MAP.at(s.m, d + 12), off = ((i * 37) % 27) - 13, nx = -(b[1] - a[1]) / 12, ny = (b[0] - a[0]) / 12; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i); g.beginPath(); g.moveTo(a[0] + nx * off, a[1] + ny * off); g.lineTo(b[0] + nx * off, b[1] + ny * off); g.stroke(); } g.globalAlpha = 1;
        const reach = (x, y, r, ok) => { g.fillStyle = ok ? "rgba(255,255,255,.2)" : "rgba(226,67,43,.26)"; g.strokeStyle = ok ? "rgba(255,255,255,.85)" : "rgba(226,67,43,.95)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); };
        const q0 = s.sel >= 0 ? s.tw[s.sel] : null; if (q0) reach(q0[1], q0[2], statOf(q0[0], q0[3]).r, true); if (s.ghost) reach(s.ghost.x, s.ghost.y, statOf(s.ghost.t, 1).r, s.ghost.ok);
        s.tw.forEach((q) => { if (!q || q[0] !== "h") return; const r = statOf("h", q[3]).r, u = (t * 0.45) % 1; g.strokeStyle = "rgba(220,245,248," + 0.5 * (1 - u) + ")"; g.lineWidth = 5; g.beginPath(); g.arc(q[1], q[2], r * u, 0, TAU); g.stroke(); });
        rings = rings.filter((r) => { r.t += dt * 1.9; if (r.t >= 1) return false; g.strokeStyle = "rgba(255,217,120," + (1 - r.t) + ")"; g.lineWidth = 6 * (1 - r.t) + 1; g.beginPath(); g.arc(r.x, r.y, r.r * r.t, 0, TAU); g.stroke(); return true; });
        /* everything that stands or swims, the farthest first */
        const [lx, ly] = MAP.MAPS[s.m].lamp, all = []; s.tw.forEach((q, i) => { if (q) all.push([q[2], () => { kick[i] = Math.max(0, (kick[i] || 0) - dt * 7); tower(g, q, i, sim ? sim.aim[i] : null); }]); }); if (sim) sim.cs.forEach((c) => all.push([c.p[1] + 2, () => animal(g, c, t)]));
        all.push([ly + 12, () => { const a = THINGS.lamp, L = clamp(s.lamp, 0, 1), top = ly - 112; dim = Math.max(0, dim - dt * 1.6); spr(g, a, lx, ly + 12, 1); if (L > 0) { const R = 78 + 6 * Math.sin(t * 3), gr = g.createRadialGradient(lx, top, 4, lx, top, R); gr.addColorStop(0, "rgba(255,240,180," + 0.85 * L + ")"); gr.addColorStop(1, "rgba(255,220,120,0)"); g.globalCompositeOperation = "lighter"; g.fillStyle = gr; g.beginPath(); g.arc(lx, top, R, 0, TAU); g.fill(); g.globalCompositeOperation = "source-over"; } if (dim > 0) { g.fillStyle = "rgba(226,67,43," + dim * 0.35 + ")"; g.beginPath(); g.arc(lx, ly - 40, 74, 0, TAU); g.fill(); } }]);
        all.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]()); if (s.signs !== false) s.tw.forEach((q) => { if (q) sign(g, q); });
        homes = homes.filter((h) => { h.t += dt * 1.1; if (h.t >= 1) return false; const a = ANIMALS[h.a], w = KIND[h.a].w * 0.8, u = h.t; g.globalAlpha = 1 - u; g.save(); g.translate(h.x, h.y - Math.sin(u * Math.PI) * 26); g.rotate(-u * 0.5); g.drawImage(A.animals, a[0], a[1], a[2], a[3], -w / 2, -w * 0.4, w, (a[3] * w) / a[2]); g.restore(); g.strokeStyle = "#fff"; g.lineWidth = 3 * (1 - u); g.beginPath(); g.ellipse(h.x, h.y + 6, 14 + 34 * u, 6 + 13 * u, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; return true; });
        if (sim) sim.shots.forEach((z) => { const c = TOWERS[z.t].c; g.fillStyle = "rgba(5,16,48,.4)"; g.beginPath(); g.arc(z.x, z.y + 2, 8, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(z.x, z.y, 7.5, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.stroke(); g.fillStyle = "#fff"; g.font = "800 13px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText({ m: "−", p: "+", d: "÷" }[z.t] || "", z.x, z.y + 0.5); });
        flash = flash.filter((f) => { f.t += dt * 5; if (f.t >= 1) return false; g.globalAlpha = 1 - f.t; g.strokeStyle = f.c; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 8 + 18 * f.t, 0, TAU); g.stroke(); g.globalAlpha = 1; return true; });
        if (s.ghost) { g.globalAlpha = s.ghost.ok ? 0.92 : 0.5; tower(g, [s.ghost.t, s.ghost.x, s.ghost.y, 1], -9, null); g.globalAlpha = 1; }
        floats = floats.filter((f) => { f.t += dt * 0.95; if (f.t >= 1) return false; const y = f.y - 24 * f.t, a = f.t < 0.7 ? 1 : (1 - f.t) / 0.3; g.globalAlpha = a; g.font = "800 " + (f.z ? 19 : 16.5) + "px " + FONT; const w = g.measureText(f.s).width + 16; g.fillStyle = f.z ? "rgba(242,179,61,.96)" : "rgba(8,27,69,.86)"; pill(g, f.x, y, w, f.z ? 28 : 24); g.fill(); g.fillStyle = f.z ? "#2A1E00" : "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(f.s, f.x, y + 1); g.globalAlpha = 1; return true; });
        if (seen.size > 200) seen.clear();
    };
    return F;
}

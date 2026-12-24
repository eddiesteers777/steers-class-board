/* ==========================================
   Anchor Board — Lighthouse Defense, the picture (Dec 23 2026, made over Dec 24): one cove on a canvas. The student's page draws their
   own with it and, in a duel, their classmate's; the board draws whoever is on camera. Pictures: art/cove (tools/raidart/cove.py,
   our own). The numbers, beams, bursts and bits are drawn here, so they stay sharp at any size.
   A cove is 800 by 600 (js/coveMap.js); the map picture reaches 220 past it on each side and 80 above and below.
   Green balloons are above zero and wear stripes that run up; red ones are below, wear bands that run across, and keep their minus
   sign: color is never the only clue.
========================================== */
import * as MAP from "./coveMap.js?v=2";
import { THINGS, FLY } from "./coveArt.js?v=2";
import { TOWERS, statOf, numText, sizeOf, RAD } from "./coveSim.js?v=2";

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FONT = '"Instrument Sans",system-ui,sans-serif', EX = 220, EY = 80;
export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
let art = null, mapsAt = {};
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** The defenses and balloons, once. Each cove's map comes when it is first needed. */
export function loadArt(base = "") { if (!art) art = Promise.all([picture(base + "art/cove/defense.webp?v=1"), picture(base + "art/cove/balloons.webp?v=1")]).then(([things, fly]) => ({ things, fly, base }), (e) => { art = null; throw e; }); return art; }
export function loadMap(m, base = "") { return mapsAt[m] || (mapsAt[m] = picture(base + "art/cove/map" + (m + 1) + ".webp?v=2").catch((e) => { delete mapsAt[m]; throw e; })); }

const pill = (g, x, y, w, h) => { g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else g.rect(x - w / 2, y - h / 2, w, h); };
export const GREEN = "#1FA64A", RED = "#D3222A";
const BITS = { g: ["#2FC255", "#A9F28C", "#128A3C"], r: ["#E2272C", "#FF8F7E", "#9C0F1E"] }, PARTY = ["#FF4D5E", "#FFD93B", "#2FB7F0", "#4CCB6B", "#A06BFF", "#FF9A3C"];

/* ---------- a defense ---------- */
/** Which picture: plain until two steps up a path, then its own look at each step. */
export const lookOf = (a, b) => { const l = Math.max(a, b); return l < 2 ? "0" : (a >= b ? "a" : "b") + l; };
const BIG = 1.26;   // how much bigger than its spot a defense is drawn
const TURNS = { t: [35, 0.9], h: [28, 5], d: [24, 0.8], b: [37, 0] };   // how high what turns sits, and how fast it turns when nothing is happening
const stand = (t, l) => THINGS[t + "-stand" + (l < 3 ? 0 : l)];
const put = (g, img, a, x, y, z = 1, flip = false, turn = 0) => { const k = z / a[6]; g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(flip ? -k : k, k); g.drawImage(img, a[0], a[1], a[2], a[3], -a[4], -a[5], a[2], a[3]); g.restore(); };
/** Draw one: st { aim: which way it points, or null; kick: 1 the moment it fires, then down to 0; turn: how far what turns has turned }. */
function gun(g, A, t, a, b, x, y, z, st) {
    const l = Math.max(a, b), look = lookOf(a, b), kk = st.kick || 0;
    z *= 1 + 0.025 * l;   // every step makes it a little bigger
    if (t === "m" || t === "p") {
        const d = st.aim == null ? 25 : (st.aim * 180) / Math.PI, up = -d, mir = Math.abs(up) > 90, u = mir ? (up > 0 ? 180 - up : -180 - up) : up, n = clamp(Math.round((90 - u) / 45), 0, 4), q = kk * 3 * z, w = st.aim == null ? 0 : st.aim;
        put(g, A.things, THINGS[t + look + "-" + n], x - Math.cos(w) * q, y - Math.sin(w) * q * 0.6, z * (1 + kk * 0.03), mir); return;
    }
    const s = TURNS[t]; if (!s) { put(g, A.things, THINGS[t + look], x, y + (t === "r" ? kk * 2 * z : 0), z * (t === "r" ? 1 - kk * 0.03 : 1)); return; }
    const k = l < 3 ? 1 : l === 3 ? 1.05 : 1.12, h = s[0] * k * z, T = THINGS[t + look + "-turn"]; put(g, A.things, stand(t, l), x, y, z);
    if (t === "b") { const top = 8 * z; g.save(); g.translate(x, y - h - top * 0.55); g.rotate(Math.sin(st.turn * 9) * 0.34 * kk); put(g, A.things, T, 0, top * 1.6, z * 1.08); g.restore(); } else put(g, A.things, T, x, y - h, z * (t === "h" ? 0.96 : t === "d" ? 0.98 : 1.24), false, st.turn);
}
/** A defense's picture on a canvas of its own (the buttons). */
export function icon(kind, a, b, px, A) { const c = document.createElement("canvas"), k = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1); c.width = c.height = Math.round(px * k); c.style.width = c.style.height = px + "px"; const g = c.getContext("2d"), z = (c.width / 76) * (Math.max(a, b) > 2 ? ({ m: 0.74, p: 0.74, t: 0.76, l: 0.76 }[kind] || 0.9) : { t: 0.94 }[kind] || 1); g.imageSmoothingQuality = "high"; gun(g, A, kind, a, b, c.width / 2, c.height * (Math.max(a, b) > 2 ? 0.78 : 0.74), z, { aim: -0.4, kick: 0, turn: 0.2 }); return c; }

/* ---------- a balloon ---------- */
const PX = [80, 96, 112, 132, 156, 180].map((p) => p / 1.16), OWN = { race: [130 / 1.24, 0.4], patch: [150 / 1.16, 0.42], puff: [150 / 1.3, 0.43], flip: [150 / 1.16, 0.42], bunch: [230 / 1.95, 0.4], grand: [420 / 2.5, 0.76] };   // a picture's pixels to one of its units, and how wide the balloon is in those units
const skinOf = (c) => (c.k === "patch" && !(c.pat > 0) ? "reg" : c.k === "flip" && c.done ? "reg" : c.k), radOf = (c) => (c.k === "grand" ? 52 : RAD[sizeOf(c.v)]);
/** v, r: its number and how wide to draw it. kind: "reg", "race"…. */
export function balloon(g, A, kind, v, x, y, r, sx = 1, sy = 1) { const c = v < 0 ? "r" : "g", z = sizeOf(v), reg = kind === "reg", a = FLY[reg ? c + z : c + kind], [u, w] = reg ? [PX[z], 0.42] : OWN[kind], k = r / (w * u); g.save(); g.translate(x, y); g.scale(k * sx, k * sy); g.drawImage(A.fly, a[0], a[1], a[2], a[3], -a[4], -a[5], a[2], a[3]); g.restore(); }
export function number(g, x, y, text, s, v) { g.font = "800 " + s + "px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = Math.max(2.4, s * 0.26); g.strokeStyle = v < 0 ? "#5C0710" : "#063F1B"; g.strokeText(text, x, y); g.fillStyle = "#fff"; g.fillText(text, x, y); }
/** A balloon on a canvas of its own, for what's coming and the new-balloon card. */
export function chip(kind, v, px, A, num = true) { const c = document.createElement("canvas"), k = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1); c.width = c.height = Math.round(px * k); c.style.width = c.style.height = px + "px"; const g = c.getContext("2d"), r = c.width * (kind === "grand" ? 0.36 : kind === "bunch" ? 0.3 : kind === "puff" || kind === "race" ? 0.33 : 0.38); g.imageSmoothingQuality = "high"; balloon(g, A, kind, v, c.width / 2, c.height * (kind === "grand" ? 0.47 : 0.48), r); if (num) { const t = numText(v), s = c.width * (t.length > 3 ? 0.3 : t.length > 2 ? 0.35 : 0.4); number(g, c.width / 2, c.height * (kind === "grand" ? 0.38 : 0.47), t, s, v); } return c; }

/** One canvas showing one cove. */
export function makeField(cv) {
    const F = { cv, k: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1, t: 0 }; let A = null, bg = null, bgKey = "", mapImg = null, mapM = -1, bits = [], rings = [], flashes = [], words = [], zaps = [], bursts = [], wind = 0, rain = 0, dim = 0, shake = 0, kick = {}, turn = {}, ember = 0;
    F.ready = () => !!A && !!mapImg; F.art = (x) => { A = x; };
    F.size = () => {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; F.dpr = Math.min(1.5, window.devicePixelRatio || 1); const W = Math.round(w * F.dpr), H = Math.round(h * F.dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        F.w = w; F.h = h; F.k = Math.min(w / MAP.W, h / MAP.H); F.ox = (w - MAP.W * F.k) / 2; F.oy = (h - MAP.H * F.k) / 2; return true;
    };
    F.toCove = (px, py) => { const r = cv.getBoundingClientRect(); return [((px - r.left) * (F.w / r.width) - F.ox) / F.k, ((py - r.top) * (F.h / r.height) - F.oy) / F.k]; };
    F.toPage = (x, y) => [F.ox + x * F.k, F.oy + y * F.k];
    F.clear = () => { bits = []; rings = []; flashes = []; words = []; zaps = []; bursts = []; wind = rain = shake = 0; };
    function ground(m) {
        if (mapM !== m) { mapM = m; mapImg = null; bgKey = ""; loadMap(m, A.base).then((i) => { if (mapM === m) { mapImg = i; bgKey = ""; } }, () => { if (mapM === m) mapM = -1; }); }
        const key = m + "|" + cv.width + "x" + cv.height + "|" + !!mapImg; if (bgKey === key) return; bgKey = key; bg = bg || document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const g = bg.getContext("2d"); g.fillStyle = ["#6DB04C", "#59B77A", "#6F9E6B", "#1F4F5C", "#EAF2FB"][m]; g.fillRect(0, 0, bg.width, bg.height); if (!mapImg) return;
        g.imageSmoothingQuality = "high"; const s = F.k * F.dpr, W = MAP.W + 2 * EX, H = MAP.H + 2 * EY, x = F.ox * F.dpr - EX * s, y = F.oy * F.dpr - EY * s;
        if (x > 0 || y > 0 || x + W * s < bg.width || y + H * s < bg.height) { const c = Math.max(bg.width / W, bg.height / H) * 1.15; g.save(); g.filter = "blur(14px) brightness(.8)"; g.drawImage(mapImg, (bg.width - W * c) / 2, (bg.height - H * c) / 2, W * c, H * c); g.restore(); }   // a very tall or very wide window: the same cove, out of focus
        g.drawImage(mapImg, x, y, W * s, H * s);
    }
    /* ---------- what flies about ---------- */
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const MANY = () => (calm() ? 60 : 240), spray = (x, y, n, cols, v, o = {}) => { if (calm()) n = Math.ceil(n * 0.4); for (let i = 0; i < n && bits.length < MANY(); i++) { const w = rnd() * TAU, q = v * (0.4 + 0.8 * rnd()); bits.push({ x, y, dx: Math.cos(w) * q, dy: Math.sin(w) * q - (o.lift || 30), c: cols[Math.floor(rnd() * cols.length)], t: 0, life: (o.life || 0.6) * (0.7 + 0.6 * rnd()), s: (o.size || 4) * (0.7 + 0.7 * rnd()), a: rnd() * TAU, va: (rnd() - 0.5) * 16, g: o.g == null ? 260 : o.g, k: o.k || 0 }); } };
    const word = (x, y, s, c, z = 15) => { if (words.length > 14) words.shift(); words.push({ x, y, s, c, z, t: 0 }); }, ring = (x, y, r, c, w = 5, v = 2.4) => { if (rings.length < 40) rings.push({ x, y, r, c, w, v, t: 0 }); };
    /** What the wave just did. list: js/coveSim.js fx. loud: this is the student's own cove, so show the coins too. */
    F.news = (list, loud) => {
        list.forEach((e) => {
            const c = e.neg ? "r" : "g";
            if (e.k === "pop") {
                if (e.kind === "grand") { spray(e.x, e.y, 46, BITS[c].concat("#FFD93B", "#FFFFFF"), 330, { size: 8, life: 1.1 }); ring(e.x, e.y, 130, "#FFF3C4", 12, 1.6); flashes.push({ x: e.x, y: e.y, r: 110, t: 0, c: "255,240,190" }); shake = calm() ? 0 : 1; word(e.x, e.y - 34, "BOOM!", "#FFE36A", 34); }
                else { const r = RAD[e.z]; spray(e.x, e.y, 6 + e.z * 2, BITS[c], 130 + r * 3, { size: 3 + r * 0.14 }); ring(e.x, e.y, r * 1.7, "#FFFFFF", 4, 4.4); flashes.push({ x: e.x, y: e.y, r: r * 1.5, t: 0, c: "255,255,255", v: 6 }); }
                if (loud && e.co && (e.co > 2 || words.length < 4)) word(e.x, e.y - 12, "+" + e.co, "#FFD95A", 14);
            } else if (e.k === "layer") { spray(e.x, e.y, 5, BITS[c], 120, { size: 4, life: 0.4 }); ring(e.x, e.y, RAD[e.z] * 1.3, BITS[c][1], 3, 4.5); }
            else if (e.k === "rip") spray(e.x, e.y, 4, ["#D9B577", "#C98A4B", "#FFF4DF"], 110, { size: 6, life: 0.5, k: 1 });
            else if (e.k === "flip") { ring(e.x, e.y, 34, "#FFFFFF", 4, 3); word(e.x, e.y - 20, "Flip!", "#FFFFFF", 15); }
            else if (e.k === "puff") word(e.x + 12, e.y - 14, "+1", "#CFF7FF", 11);
            else if (e.k === "leak") { dim = 1; const [lx, ly] = MAP.MAPS[F.m || 0].lamp; const w = words.find((q) => q.lk && q.t < 0.45); if (w) { w.lk += e.b; w.s = "−" + w.lk; w.t = 0; } else { word(lx, ly - 70, "−" + e.b, "#FF8A7A", 24); words[words.length - 1].lk = e.b; } }
            else if (e.k === "boom") { flashes.push({ x: e.x, y: e.y, r: e.r * 1.1, t: 0, c: e.t === "p" ? "190,255,190" : "255,214,150", v: 3.4 }); ring(e.x, e.y, e.r, e.t === "p" ? "#A9F28C" : "#FFC27A", 6, 3); spray(e.x, e.y, 7, ["#FFF4DF", "#C9CEDA", "#FFB04A"], e.r * 3, { size: 6, g: -20, life: 0.5, k: 2 }); }
            else if (e.k === "burst") { bursts.push({ x: e.x, y: e.y, r: e.r, h: e.h, t: 0, n: calm() ? 12 : 20 }); flashes.push({ x: e.x, y: e.y, r: e.r * 0.8, t: 0, c: "255,250,220", v: 4 }); }
            else if (e.k === "ring") { ring(e.x, e.y, e.r, "#FFD978", 7, 1.9); ring(e.x, e.y, e.r * 0.7, "#FFF1C2", 4, 2.4); kick[e.i] = 1; }
            else if (e.k === "zap") zaps.push({ ...e, t: 0 });
            else if (e.k === "gust") { ring(e.x, e.y, e.r, e.ice ? "#E9FBFF" : "#BFEFFF", e.ice ? 14 : 7, 1.8); if (e.ice) flashes.push({ x: e.x, y: e.y, r: e.r, t: 0, c: "210,245,255", v: 1.8 }); kick[e.i] = 1; }
            else if (e.k === "wind") wind = 1; else if (e.k === "rain") rain = 1; else if (e.k === "fire") kick[e.i] = 1;
        });
        if (flashes.length > 24) flashes.splice(0, flashes.length - 24); if (zaps.length > 24) zaps.splice(0, zaps.length - 24); if (bursts.length > 14) bursts.splice(0, bursts.length - 14);
    };
    function tower(g, q, i, aim, dt) {
        const [t, x, y, a, b] = q, kk = (kick[i] = Math.max(0, (kick[i] || 0) - dt * (t === "b" ? 1.1 : 7))), s = TURNS[t]; if (s) turn[i] = (turn[i] || i) + dt * (t === "b" ? 1 : t === "t" ? (Math.max(a, b) > 3 ? 9 : 1.6 + Math.max(a, b)) : t === "h" ? 5 + 2 * Math.max(a, b) : 1.2 + kk * 24);
        g.fillStyle = "rgba(8,24,30,.3)"; g.beginPath(); g.ellipse(x + 6, y + 6, 33, 19, 0, 0, TAU); g.fill(); gun(g, A, t, a, b, x, y, BIG, { aim, kick: kk, turn: turn[i] || 0 });
        if ((t === "m" || t === "p") && kk > 0.45 && aim != null) { const w = 34 + Math.max(a, b) * 2.4, X = x + Math.cos(aim) * w, Y = y - 21 + Math.sin(aim) * w * 0.8, r = (6 + 2 * a) * kk; g.fillStyle = "rgba(255,236,170,.95)"; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); g.fillStyle = t === "m" ? "rgba(255,120,70,.5)" : "rgba(130,255,150,.5)"; g.beginPath(); g.arc(X, Y, r * 1.8, 0, TAU); g.fill(); }
    }
    /** How far up each path, in small lights on the front of its stand: gold for the first, blue for the second. */
    function pips(g, [t, x, y, a, b]) { const n = a + b; if (!n) return; for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * 7; g.fillStyle = "rgba(5,16,48,.85)"; g.beginPath(); g.arc(X, y + 23, 3.8, 0, TAU); g.fill(); g.fillStyle = i < a ? "#FFD24A" : "#6FD0FF"; g.beginPath(); g.arc(X, y + 23, 2.5, 0, TAU); g.fill(); } }
    function fly(g, c, t) {
        const r = radOf(c), bob = Math.sin(t * 2.6 + c.id * 1.7) * 1.8, x = c.x + Math.sin(t * 1.9 + c.id) * 1.2, y = Math.max(c.y + bob, c.k === "grand" ? 74 - (F.oy / F.k) : -99), hit = clamp(1 - (F.simT - c.hit) * 7, 0, 1), kind = skinOf(c), grand = c.k === "grand", cold = c.slow < 1;
        if (kind !== "race" && !grand) { g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.2; g.beginPath(); const s = Math.sin(t * 3 + c.id) * 3; g.moveTo(x, y + r * 1.2); g.quadraticCurveTo(x + s, y + r * 1.2 + 7, x - s * 0.6, y + r * 1.2 + 14); g.stroke(); }
        balloon(g, A, kind, c.v, x, y, r, 1 + hit * 0.16, 1 - hit * 0.12);
        if (c.ice > 0) { g.fillStyle = "rgba(190,238,255,.55)"; g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x - r * 1.12, y - r * 1.25, r * 2.24, r * 2.6, 6); else g.rect(x - r * 1.12, y - r * 1.25, r * 2.24, r * 2.6); g.fill(); g.stroke(); }
        else if (cold) { g.fillStyle = "rgba(190,240,255,.3)"; g.beginPath(); g.ellipse(x, y, r * 0.98, r * 1.14, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { const w = t * 1.4 + i * 2.1 + c.id; g.beginPath(); g.arc(x + Math.cos(w) * r * 0.95, y + Math.sin(w) * r * 0.8, 1.7, 0, TAU); g.fill(); } }
        const s = numText(c.v), few = s.replace("−", "").length, big = grand ? 34 : Math.max(few > 2 ? r * 0.82 : r * 1.02, 16), low = 11.5 / F.k; number(g, x, y - (grand ? 12 : kind === "bunch" ? -r * 0.24 : r * 0.05), s, Math.max(big, Math.min(24, low)), c.v);
        if (grand) { const w = 74, k = clamp(Math.abs(c.v) / c.v0, 0, 1); g.fillStyle = "rgba(5,16,48,.8)"; pill(g, x, y - 79, w + 5, 11); g.fill(); g.fillStyle = c.v < 0 ? "#FF6A5E" : "#6BE37F"; if (k > 0.04) { pill(g, x - (w * (1 - k)) / 2, y - 79, w * k, 6.5); g.fill(); } }
    }
    function sky(g, m, t) {   // a little life over each cove
        if (calm()) return; if (m === 3) { for (let i = 0; i < 16; i++) { const x = (i * 197 + Math.sin(t * 0.5 + i) * 40) % 820, y = (i * 131 + Math.cos(t * 0.4 + i * 2) * 30) % 600, a = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7); g.fillStyle = "rgba(255,232,130," + 0.75 * a + ")"; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); g.fillStyle = "rgba(255,220,110," + 0.16 * a + ")"; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } return; }
        if (m === 4) { g.fillStyle = "rgba(255,255,255,.9)"; for (let i = 0; i < 40; i++) { const x = (i * 149 + Math.sin(t * 0.7 + i) * 24 + t * 12) % 860 - 30, y = (i * 83 + t * (26 + (i % 5) * 7)) % 640 - 20; g.beginPath(); g.arc(x, y, 1.4 + (i % 3) * 0.7, 0, TAU); g.fill(); } return; }
        for (let i = 0; i < 2; i++) { const u = ((t * 0.018 + i * 0.5) % 1) * 1.5 - 0.25, x = 800 * u, y = 120 + i * 260 + Math.sin(t * 0.6 + i) * 20, w = 7 + 3 * Math.sin(t * 7 + i * 3); g.strokeStyle = "rgba(8,30,20,.18)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 9, y + 34); g.lineTo(x, y + 37); g.lineTo(x + 9, y + 34); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 10, y - w * 0.7); g.quadraticCurveTo(x - 4, y - w * 0.9, x, y); g.quadraticCurveTo(x + 4, y - w * 0.9, x + 10, y - w * 0.7); g.stroke(); }
    }
    /**
     * s: { m: which cove, tw, sim (or null), dt, lamp: 0 to 1, sel: a defense's place or -1, ghost: { t, x, y, ok } | null }
     */
    F.draw = (s) => {
        if (!A || !F.w) return; const g = cv.getContext("2d"), dt = Math.min(0.1, s.dt || 0), sim = s.sim; F.t += dt; F.m = s.m; const t = F.t; F.simT = sim ? sim.t : 0; ground(s.m);
        shake = Math.max(0, shake - dt * 2.6); const jx = shake ? Math.sin(t * 90) * 7 * shake * F.k * F.dpr : 0, jy = shake ? Math.cos(t * 77) * 5 * shake * F.k * F.dpr : 0;
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, jx, jy); g.setTransform(F.k * F.dpr, 0, 0, F.k * F.dpr, F.ox * F.dpr + jx, F.oy * F.dpr + jy);
        const len = MAP.lane(s.m).len; g.strokeStyle = "rgba(255,255,255,.34)"; g.lineWidth = 2; g.lineCap = "round"; if (!calm()) for (let i = 0; i < 26; i++) { const d = (i * (len / 26) + t * 26) % len, a = MAP.at(s.m, d), b = MAP.at(s.m, d + 12), off = ((i * 37) % 27) - 13, nx = -(b[1] - a[1]) / 12, ny = (b[0] - a[0]) / 12; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i); g.beginPath(); g.moveTo(a[0] + nx * off, a[1] + ny * off); g.lineTo(b[0] + nx * off, b[1] + ny * off); g.stroke(); } g.globalAlpha = 1;
        const reach = (x, y, r, ok) => { g.fillStyle = ok ? "rgba(255,255,255,.2)" : "rgba(226,67,43,.3)"; g.strokeStyle = ok ? "rgba(255,255,255,.9)" : "rgba(226,67,43,.95)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, Math.min(r, 760), 0, TAU); g.fill(); g.stroke(); };
        const q0 = s.sel >= 0 ? s.tw[s.sel] : null; if (q0) reach(q0[1], q0[2], statOf(q0[0], q0[3], q0[4]).r, true); if (s.ghost) reach(s.ghost.x, s.ghost.y, statOf(s.ghost.t).r, s.ghost.ok);
        s.tw.forEach((q) => { if (!q || q[0] !== "h") return; const r = statOf("h", q[3], q[4]).r; g.fillStyle = "rgba(200,243,255,.13)"; g.beginPath(); g.arc(q[1], q[2], r, 0, TAU); g.fill(); g.strokeStyle = "rgba(235,252,255,.75)"; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const u = (t * 0.5 + i / 6) % 1, w = i * 1.05 + t * 0.9 + u * 1.4; g.globalAlpha = 0.7 * Math.sin(u * Math.PI); g.beginPath(); g.arc(q[1], q[2], r * (0.25 + 0.72 * u), w, w + 0.55); g.stroke(); } g.globalAlpha = 1; });
        if (sim) { g.fillStyle = "rgba(4,24,60,.28)"; sim.cs.forEach((c) => { const r = radOf(c); g.beginPath(); g.ellipse(c.p[0] + 3, c.p[1] + 12, r * 0.72, r * 0.3, 0, 0, TAU); g.fill(); }); }
        if (sim) sim.fires.forEach((f) => { g.fillStyle = "rgba(255,190,70,.16)"; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fill(); ember += dt; if (ember > 0.04) { ember = 0; spray(f.x + (rnd() - 0.5) * f.r * 1.5, f.y - 20, 1, ["#FFD25A", "#FFB02E", "#FFF1C2"], 14, { size: 3, lift: -10, g: 80, life: 0.7, k: 3 }); } });
        /* everything that stands or floats, the farthest first */
        const [lx, ly] = MAP.MAPS[s.m].lamp, all = []; s.tw.forEach((q, i) => { if (q) all.push([q[2], () => tower(g, q, i, sim ? sim.aim[i] : null, dt)]); }); if (sim) sim.cs.forEach((c) => all.push([c.p[1] + (c.k === "grand" ? 24 : 6), () => fly(g, c, t)]));
        all.push([ly + 12, () => { const a = THINGS.lamp, L = clamp(s.lamp, 0, 1), top = ly - 112; dim = Math.max(0, dim - dt * 1.6); put(g, A.things, a, lx + (dim > 0.5 ? Math.sin(t * 60) * 2 : 0), ly + 12); if (L > 0) { const R = 78 + 6 * Math.sin(t * 3), gr = g.createRadialGradient(lx, top, 4, lx, top, R); gr.addColorStop(0, "rgba(255,240,180," + 0.85 * L + ")"); gr.addColorStop(1, "rgba(255,220,120,0)"); g.globalCompositeOperation = "lighter"; g.fillStyle = gr; g.beginPath(); g.arc(lx, top, R, 0, TAU); g.fill(); g.globalCompositeOperation = "source-over"; } if (dim > 0) { g.fillStyle = "rgba(226,67,43," + dim * 0.35 + ")"; g.beginPath(); g.arc(lx, ly - 40, 74, 0, TAU); g.fill(); } }]);
        all.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]()); s.tw.forEach((q) => { if (q) pips(g, q); });
        if (sim) shots(g, sim, t);
        if (s.ghost) { g.globalAlpha = s.ghost.ok ? 0.92 : 0.5; gun(g, A, s.ghost.t, 0, 0, s.ghost.x, s.ghost.y, BIG, { aim: null, kick: 0, turn: t }); g.globalAlpha = 1; }
        after(g, dt); sky(g, s.m, t);
    };
    function shots(g, sim, t) {
        sim.beams.forEach((b, j) => { if (b.c.gone) return; const y = b.y - 47, w = 2.5 + 5 * b.h + Math.sin(t * 40 + j) * 0.8, col = sim.beams.filter((z) => z.i === b.i).length > 1 ? PARTY[j % 6] : b.h > 0.7 ? "#FF9A2E" : "#FFE14F"; g.lineCap = "round"; [[w * 2.6, col, 0.28], [w * 1.3, col, 0.75], [w * 0.5, "#FFFFFF", 1]].forEach(([lw, c, a]) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(b.x, y); g.lineTo(b.c.x, b.c.y); g.stroke(); }); g.globalAlpha = 0.9; g.fillStyle = "#fff"; g.beginPath(); g.arc(b.c.x, b.c.y, 4 + 5 * b.h, 0, TAU); g.fill(); g.globalAlpha = 1; });
        sim.shots.forEach((z) => {
            if (z.t === "t") { g.save(); g.translate(z.x, z.y); g.rotate(Math.atan2(z.dy, z.dx)); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-11, 0); g.lineTo(5, 0); g.stroke(); g.fillStyle = z.s.k > 2 ? "#FFB02E" : z.s.k > 1 ? "#2FB7F0" : "#FF5FA8"; g.beginPath(); g.arc(-9, 0, 3.6, 0, TAU); g.fill(); g.restore(); return; }
            if (z.t === "d") { const q = sim.tw[z.i], a = THINGS["d" + (q ? lookOf(q[3], q[4]) : "0") + "-turn"]; g.fillStyle = "rgba(160,107,255,.28)"; g.beginPath(); g.arc(z.x - z.dx * 9, z.y - z.dy * 9, 17, 0, TAU); g.fill(); put(g, A.things, a, z.x, z.y, 0.92, false, t * 22); return; }
            if (z.t === "r") { if (z.u < 0) return; const u = Math.min(1, z.u + 0.03), nx = z.x0 + (z.x1 - z.x0) * u, ny = z.y0 + (z.y1 - z.y0) * u - Math.sin(u * Math.PI) * 120; g.save(); g.translate(z.x, z.y); g.rotate(Math.atan2(ny - z.y, nx - z.x)); g.fillStyle = "#FFF1C2"; g.beginPath(); g.moveTo(-9, -3); g.lineTo(-24 - 6 * Math.sin(t * 50), 0); g.lineTo(-9, 3); g.fill(); g.fillStyle = PARTY[Math.floor(z.h)]; g.fillRect(-9, -4, 15, 8); g.fillStyle = "#FFD25A"; g.beginPath(); g.moveTo(6, -5); g.lineTo(14, 0); g.lineTo(6, 5); g.fill(); g.restore(); if (!calm() && bits.length < 200 && rnd() < 0.5) spray(z.x, z.y, 1, ["#FFD25A", "#FFF1C2"], 20, { size: 2.6, life: 0.4, g: 60, lift: 0, k: 3 }); return; }
            const r = 6 + Math.min(7, z.s.k * 0.6), pos = z.t === "p", dx = z.c.x - z.x, dy = z.c.y - z.y, l = Math.sqrt(dx * dx + dy * dy) || 1; g.lineCap = "round"; g.strokeStyle = pos ? "rgba(140,255,160,.5)" : "rgba(255,150,110,.5)"; g.lineWidth = r * 1.3; g.beginPath(); g.moveTo(z.x - (dx / l) * 16, z.y - (dy / l) * 16); g.lineTo(z.x, z.y); g.stroke();
            g.fillStyle = pos ? "#15803C" : "#B3151C"; g.beginPath(); g.arc(z.x, z.y, r + 1.4, 0, TAU); g.fill(); g.fillStyle = pos ? "#2FC75A" : "#F03A33"; g.beginPath(); g.arc(z.x, z.y, r, 0, TAU); g.fill(); g.fillStyle = "#fff"; const a = r * 0.62, b = r * 0.22; g.fillRect(z.x - a, z.y - b, a * 2, b * 2); if (pos) g.fillRect(z.x - b, z.y - a, b * 2, a * 2);
        });
    }
    function after(g, dt) {
        flashes = flashes.filter((f) => { f.t += dt * (f.v || 2.4); if (f.t >= 1) return false; const r = f.r * (0.6 + 0.5 * f.t), G = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); G.addColorStop(0, "rgba(" + f.c + "," + 0.9 * (1 - f.t) + ")"); G.addColorStop(1, "rgba(" + f.c + ",0)"); g.fillStyle = G; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.fill(); return true; });
        rings = rings.filter((r) => { r.t += dt * r.v; if (r.t >= 1) return false; g.globalAlpha = 1 - r.t; g.strokeStyle = r.c; g.lineWidth = r.w * (1 - r.t) + 1; g.beginPath(); g.arc(r.x, r.y, r.r * (0.25 + 0.75 * r.t), 0, TAU); g.stroke(); return true; }); g.globalAlpha = 1;
        bursts = bursts.filter((b) => { b.t += dt * 1.5; if (b.t >= 1) return false; const e = 1 - Math.pow(1 - b.t, 3), c = PARTY[b.h % 6], c2 = PARTY[(b.h + 2) % 6]; g.lineCap = "round"; g.globalAlpha = 1 - b.t * b.t; for (let i = 0; i < b.n; i++) { const w = (i / b.n) * TAU + b.h, r = b.r * e * (i % 2 ? 1.1 : 0.7), y = 22 * b.t * b.t; g.strokeStyle = i % 2 ? c : c2; g.lineWidth = 3.4 * (1 - b.t) + 0.8; g.beginPath(); g.moveTo(b.x + Math.cos(w) * r * 0.72, b.y + Math.sin(w) * r * 0.72 + y * 0.6); g.lineTo(b.x + Math.cos(w) * r, b.y + Math.sin(w) * r + y); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(b.x + Math.cos(w) * r, b.y + Math.sin(w) * r + y, 1.8 * (1 - b.t) + 0.5, 0, TAU); g.fill(); } g.globalAlpha = 1; return true; });
        zaps = zaps.filter((z) => { z.t += dt * 5.5; if (z.t >= 1) return false; const dx = z.x2 - z.x, dy = z.y2 - z.y, l = Math.sqrt(dx * dx + dy * dy) || 1; g.lineJoin = "round"; [[7, "rgba(120,190,255,.45)"], [2.6, "#FFFFFF"]].forEach(([w, c]) => { g.strokeStyle = c; g.globalAlpha = 1 - z.t; g.lineWidth = w; g.beginPath(); g.moveTo(z.x, z.y); for (let i = 1; i < 6; i++) { const o = (((i * 7919 + Math.floor(z.x2)) % 23) - 11) * 1.1; g.lineTo(z.x + (dx * i) / 6 - (dy / l) * o, z.y + (dy * i) / 6 + (dx / l) * o); } g.lineTo(z.x2, z.y2); g.stroke(); }); g.globalAlpha = 1; return true; });
        bits = bits.filter((b) => { b.t += dt; if (b.t >= b.life) return false; b.dy += b.g * dt; b.x += b.dx * dt; b.y += b.dy * dt; b.dx *= 1 - 2.2 * dt; const u = b.t / b.life; g.globalAlpha = u < 0.6 ? 1 : (1 - u) / 0.4; g.fillStyle = b.c; if (b.k === 2) { g.globalAlpha *= 0.5; g.beginPath(); g.arc(b.x, b.y, b.s * (1 + 1.6 * u), 0, TAU); g.fill(); return true; } if (b.k === 3) { g.beginPath(); g.arc(b.x, b.y, b.s * (1 - 0.5 * u), 0, TAU); g.fill(); return true; } g.save(); g.translate(b.x, b.y); g.rotate(b.a + b.va * b.t); if (b.k === 1) g.fillRect(-b.s / 2, -b.s / 2, b.s, b.s); else { g.beginPath(); g.ellipse(0, 0, b.s, b.s * 0.45, 0, 0, TAU); g.fill(); } g.restore(); return true; }); g.globalAlpha = 1;
        words = words.filter((f) => { f.t += dt * 1.25; if (f.t >= 1) return false; g.globalAlpha = f.t < 0.6 ? 1 : (1 - f.t) / 0.4; g.font = "800 " + f.z * (f.t < 0.12 ? 0.7 + 2.5 * f.t : 1) + "px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 3.6; g.strokeStyle = "rgba(6,18,48,.85)"; g.strokeText(f.s, f.x, f.y - 26 * f.t); g.fillStyle = f.c; g.fillText(f.s, f.x, f.y - 26 * f.t); g.globalAlpha = 1; return true; });
        if (wind > 0) { wind -= dt * 0.9; g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = 4; for (let i = 0; i < 22; i++) { const u = ((1 - wind) * 1.6 + i * 0.137) % 1.2, x = 900 - 1000 * u, y = (i * 97) % 600; g.globalAlpha = 0.6 * clamp(wind * 2, 0, 1); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60, y - 12, x + 130, y); g.stroke(); } g.globalAlpha = 1; }
        if (rain > 0) { rain -= dt * 1.5; g.lineCap = "round"; for (let i = 0; i < 46; i++) { const x = (i * 173) % 820, y = ((1 - rain) * 1100 + i * 67) % 700 - 60; g.globalAlpha = clamp(rain * 3, 0, 1); g.strokeStyle = "#fff"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 20); g.stroke(); g.fillStyle = PARTY[i % 6]; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    }
    return F;
}

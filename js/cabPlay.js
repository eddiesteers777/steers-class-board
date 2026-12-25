/* ==========================================
   Anchor Board — playing ON the arcade machine (Dec 23 2026, QUEUE 348; Eddie: "I almost want it to still feel as if you're on the
   arcade game and playing it"). A game opened in the 3D hall used to turn into the plain game page. Now the view goes into the
   machine's screen and settles back to where a player stands: the lit sign over the glass, the game inside the glass, and the control
   deck in front, with the game's own answer keys on it as arcade buttons.

   Nothing about a game changes here: its questions, XP, saves and keys are the page's own. This file paints the machine around it and
   css/cabplay.css puts the page's own parts where they belong on it, so every button is still the real one.

   makeCabPlay({ calm() }) -> { on(id, s), off(), end(), get up() }
     on: s = { t (the name on the sign), c (its color) }. id: which machine (js/hallArt.js paints its sign). Draws the machine round the game
         that has the page. off: the machine goes, the page is as it was. end: for good.
   planOf(W, H, bar) -> where everything goes in a window that size, in CSS px. bar: what the game work bar takes across the top (js/gameWorkBar.js); the machine starts under it. Small windows get the sign and the glass, and no deck.
========================================== */
import { paint } from "./hallArt.js?v=10";
import "./cabScreens.js?v=22";   // the signs of the three games that have no machine in the hall
const { sign, mix, fade, poly, dot, seg, rr, flag, INK, CREAM, AMBER, SKY } = paint, TAU = Math.PI * 2;
const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), px = (n) => Math.round(n * 100) / 100 + "px";

/** Where the machine's parts go. The eye is EYE window heights back from the glass; the deck runs from the glass toward the player. */
const EYE = 1.75;
export function planOf(W, H, bar = 0) {
    const deck = W >= 900 && H >= 520, u = clamp(H / 700, 0.84, 1.8), row = W < 700 ? 46 : 0, top = Math.round((deck ? 58 : 50) * u) + row + bar, side = deck ? Math.round(clamp(W * 0.034, 28, 90)) : Math.round(clamp(W * 0.02, 6, 26)), rim = Math.round((deck ? 13 : 7) * u), down = deck ? Math.round(clamp(Math.min(H * 0.245, W * 0.17), 142, 300)) : rim;
    const glass = { x: side + rim, y: top + rim, w: W - 2 * (side + rim), h: H - top - down - rim * (deck ? 2 : 1) }, p = { W, H, u, row, bar, top, side, rim, down, glass, deck: null }; if (!deck) return p;
    // the deck: a flat board tipped away from the eye. near and far: how far toward the player each edge is. Its own size (w across, l front to back) is what the keys are laid out on
    const D = H * EYE, far = 16 * u, near = down * 1.18, lip = Math.round(12 * u), yFar = (H / 2 - down) * ((D - far) / D), yNear = (H / 2 - lip) * ((D - near) / D), l = Math.hypot(yNear - yFar, near - far), w = (W - 2 * side) * ((D - far) / D), a = (D - far) / D, b = -(near - far) / l / D, m = (yNear - yFar) / l;
    p.deck = { w, l, lip, css: "matrix3d(" + [1, 0, 0, 0, (W / 2) * b, (H / 2) * b + m, 0, b, 0, 0, 1, 0, (W / 2) * a - w / 2, (H / 2) * a + yFar, 0, a].map((n) => +n.toFixed(8)).join(",") + ")", at(x, y) { const k = a + b * y; return [((W / 2) * (a + b * y) + x - w / 2) / k, ((H / 2) * (a + b * y) + yFar + m * y) / k]; } };
    return p;
}

/* ---------- the paint. Every painter gets CSS px; the canvas is already scaled for sharp screens ---------- */
const lin = (g, x0, y0, x1, y1, ...s) => { const a = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([k, c]) => a.addColorStop(k, c)); return a; };
const rad = (g, x, y, r, ...s) => { const a = g.createRadialGradient(x, y, 0, x, y, r); s.forEach(([k, c]) => a.addColorStop(k, c)); return a; };
const path = (g, p, close = true) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
/** A tube of light: a wide soft glow, the color, and a hot core. */
function neon(g, line, c, w) {
    g.save(); g.lineCap = g.lineJoin = "round"; g.shadowColor = c; for (const [k, col, blur] of [[1.5, mix(c, INK, 0.45), w * 2.4], [1, c, w * 1.2], [0.42, mix(c, "#FFFFFF", 0.72), 0]]) { g.shadowBlur = blur; g.strokeStyle = col; g.lineWidth = w * k; path(g, line, false); g.stroke(); } g.restore();
}
/** The machine's own sides and the deep frame round the glass. The glass itself stays clear. */
function shell(g, p, c) {
    const { W, H, u, top, side, rim, down, glass: q } = p, b = H - down, dark = mix(c, INK, 0.93), wall = mix(c, INK, 0.84);
    g.fillStyle = "#02040C"; g.fillRect(0, 0, W, H);
    // inside faces of the two sides, lit by the screen
    for (const s of [1, -1]) {
        g.save(); if (s < 0) { g.translate(W, 0); g.scale(-1, 1); }
        const e = (y) => side * (0.34 + 0.2 * Math.sin(clamp((y - top) / (b - top), 0, 1) * Math.PI)) - (y > b ? ((y - b) / down) * side * 0.95 : 0), line = Array.from({ length: 41 }, (_, i) => { const y = (H * i) / 40; return [e(y), y]; });
        path(g, [...line, [side + 1, H], [side + 1, 0]]); g.fillStyle = lin(g, 0, 0, side, 0, [0, mix(c, INK, 0.5)], [0.45, mix(c, INK, 0.74)], [1, mix(c, INK, 0.9)]); g.fill(); g.save(); g.clip(); g.fillStyle = rad(g, side, (top + b) / 2, H * 0.5, [0, fade(mix(c, "#FFFFFF", 0.2), 0.4)], [0.5, fade(c, 0.13)], [1, fade(c, 0)]); g.fillRect(0, 0, side, H); g.fillStyle = lin(g, 0, 0, 0, top * 1.7, [0, "rgba(2,4,12,.85)"], [1, "rgba(2,4,12,0)"]); g.fillRect(0, 0, side, top * 1.7); g.restore();
        neon(g, line, c, clamp(side * 0.13, 2.4, 8)); g.restore();
    }
    // the frame: a dark face, a raised lip that catches the light, and a wall going down to the glass
    g.fillStyle = lin(g, 0, top, 0, b, [0, "#03050E"], [0.12, dark], [0.9, wall], [1, mix(c, INK, 0.72)]); g.fillRect(side, top, W - 2 * side, b - top);
    const box = (d, r) => { g.beginPath(); g.roundRect(q.x - d, q.y - d, q.w + 2 * d, q.h + 2 * d, r + d); }, r = 16 * u;
    box(rim * 0.72, r); g.fillStyle = lin(g, 0, q.y, 0, q.y + q.h, [0, mix(c, INK, 0.62)], [0.5, mix(c, INK, 0.5)], [1, mix(c, "#FFFFFF", 0.04)]); g.fill(); box(rim * 0.58, r); g.fillStyle = "#03050F"; g.fill();
    box(rim * 0.5, r); g.fillStyle = lin(g, 0, q.y, 0, q.y + q.h, [0, "#04070F"], [1, mix(c, INK, 0.58)]); g.fill();
    box(0, r); g.fillStyle = "#03060F"; g.fill(); g.strokeStyle = fade(c, 0.5); g.lineWidth = 1.2; g.stroke();
}
/** The place each game happens, dim enough to read numbers over: painted once, on the glass behind the game. w and h: the glass. k: how far a tone sinks into the dark. */
const T = (c, k) => mix(c, "#040918", k), hills = (g, w, h, y, a, n, c, f = 0) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 60; i++) g.lineTo((w * i) / 60, y - a * Math.sin((i / 60) * Math.PI * n + f) - a * 0.35 * Math.sin((i / 60) * Math.PI * n * 2.3 + f * 2)); g.lineTo(w, h); g.fill(); };
const stars = (g, w, h, n, c) => { for (let i = 0; i < n; i++) dot(g, ((i * 137.5) % 360) / 360 * w, ((i * 71.3) % 100) / 100 * h, i % 5 ? 0.9 : 1.7, fade(c, i % 3 ? 0.3 : 0.55)); };
const peaks = (g, w, h, base, n, tall, c, f) => { const p = [[0, h], [0, base]]; for (let i = 0; i <= n * 2; i++) p.push([(w * i) / (n * 2), i % 2 ? base - tall * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.7 + f))) : base - tall * 0.12 * (1 + Math.sin(i * 1.9 + f))]); p.push([w, h]); poly(g, p, c); };
const PLACE = {
    golf(g, w, h, c) {
        stars(g, w, h * 0.55, 46, "#FFFFFF"); if (w > h * 1.9 && h > 380) { g.fillStyle = rad(g, w * 0.62, h * 0.16, h * 0.42, [0, fade("#EAFBE8", 0.2)], [1, "rgba(0,0,0,0)"]); g.fillRect(0, 0, w, h); dot(g, w * 0.62, h * 0.16, h * 0.055, fade("#EAFBE8", 0.5)); } hills(g, w, h, h * 0.72, h * 0.07, 2.4, T(c, 0.83), 0.6); hills(g, w, h, h * 0.83, h * 0.06, 3.1, T(c, 0.74), 2.2);
        for (const [x, y, k] of [[0.035, 0.8, 1], [0.075, 0.83, 0.75], [0.6, 0.79, 0.7], [0.965, 0.82, 1]]) for (let i = 0; i < 3; i++) poly(g, [[w * x, h * y - h * k * (0.2 - i * 0.045)], [w * x + h * k * (0.03 + i * 0.014), h * y - h * k * (0.1 - i * 0.045)], [w * x - h * k * (0.03 + i * 0.014), h * y - h * k * (0.1 - i * 0.045)]], T(c, 0.8 - i * 0.03));
        hills(g, w, h, h * 0.94, h * 0.03, 1.7, T(c, 0.62), 1);
    },
    bridge(g, w, h, c) {
        stars(g, w, h * 0.4, 30, "#FFFFFF"); peaks(g, w, h, h * 0.66, 4, h * 0.42, T(c, 0.86), 0.4); peaks(g, w, h, h * 0.76, 6, h * 0.26, T(c, 0.79), 2.1); g.fillStyle = lin(g, 0, h * 0.6, 0, h, [0, "rgba(0,0,0,0)"], [1, fade(c, 0.2)]); g.fillRect(0, h * 0.6, w, h * 0.4);
        poly(g, [[0, h], [0, h * 0.8], [w * 0.05, h * 0.82], [w * 0.075, h * 0.9], [w * 0.1, h]], T(c, 0.68)); poly(g, [[w, h], [w, h * 0.76], [w * 0.955, h * 0.8], [w * 0.93, h * 0.9], [w * 0.91, h]], T(c, 0.68));
    },
    blitz(g, w, h, c) {
        for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; poly(g, [[w / 2, h * 0.55], [w / 2 + w * Math.cos(a), h * 0.55 + w * Math.sin(a)], [w / 2 + w * Math.cos(a + 0.112), h * 0.55 + w * Math.sin(a + 0.112)]], fade(c, 0.055)); }
        for (const [x, y, k, d] of [[0.1, 0.3, 1, 1], [0.045, 0.62, 0.6, 1], [0.9, 0.3, 1, -1], [0.955, 0.62, 0.6, -1]]) { const z = Math.min(h * 0.34, w * 0.19) * k; poly(g, [[0.55, 0], [0, 0.56], [0.36, 0.56], [0.2, 1], [0.86, 0.4], [0.48, 0.4], [0.82, 0]].map(([a, b]) => [w * x + (a - 0.45) * z * 0.72 * d, h * y + b * z]), T(c, 0.7)); }
    },
    drop(g, w, h, c) { const s = h / 11; [[0.4, 9.7, SKY], [1.4, 9.7, AMBER], [0.4, 8.7, "#46D08A"], [2.4, 9.7, "#46D08A"], [-0.6, 8.7, c]].forEach(([x, y, k]) => { for (const X of [x * s, w - (x + 1) * s]) rr(g, X + 1, y * s, s - 2, s - 2, s * 0.14, T(k, 0.88)); }); },
    merge(g, w, h, c) { const s = h / 5; for (let i = 0; i * s < w + s; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 3) % 5 < 2) rr(g, i * s - s * 0.3 + 5, j * s - s * 0.5 + 5, s - 10, s - 10, s * 0.13, T((i + j) % 2 ? c : SKY, 0.9)); },
    grid(g, w, h, c) { g.save(); g.lineCap = "butt"; for (let i = -16; i <= 16; i++) seg(g, [[w / 2 + i * w * 0.032, h * 0.6], [w / 2 + i * w * 0.13, h]], fade(c, 0.13), 1.5); for (const y of [0.6, 0.63, 0.68, 0.75, 0.85, 0.97]) seg(g, [[0, h * y], [w, h * y]], fade(c, 0.13), 1.5); g.restore(); stars(g, w, h * 0.55, 30, c); },
    duel(g, w, h, c) {
        poly(g, [[0, 0], [w * 0.55, 0], [w * 0.45, h], [0, h]], T(SKY, 0.85)); poly(g, [[w * 0.55, 0], [w, 0], [w, h], [w * 0.45, h]], T(c, 0.84)); for (let i = 0; i < 8; i++) { seg(g, [[i * w * 0.055 - w * 0.06, h], [i * w * 0.055 + w * 0.02, 0]], fade(SKY, 0.07), h * 0.035); seg(g, [[w - i * w * 0.055 + w * 0.06, 0], [w - i * w * 0.055 - w * 0.02, h]], fade(c, 0.08), h * 0.035); } seg(g, [[w * 0.55, -4], [w * 0.45, h + 4]], fade(CREAM, 0.16), 3);
    },
    climb(g, w, h, c) { stars(g, w, h * 0.5, 44, "#FFFFFF"); peaks(g, w, h, h * 0.78, 3, h * 0.62, T(c, 0.91), 1.2); peaks(g, w, h, h * 0.92, 5, h * 0.36, T(c, 0.87), 0.3); hills(g, w, h, h * 0.95, h * 0.03, 2, T(c, 0.8)); },
    signal(g, w, h, c) { for (let i = 0; i < 8; i++) { g.strokeStyle = fade(c, 0.17 - i * 0.017); g.lineWidth = 3; g.beginPath(); g.arc(w * 0.12, h * 0.9, h * (0.1 + i * 0.16), 0, TAU); g.stroke(); } hills(g, w, h, h * 0.93, h * 0.025, 5, T(c, 0.76)); },
    slip(g, w, h, c) { for (let y = h * 0.1; y < h; y += h * 0.082) seg(g, [[0, y], [w, y]], fade(SKY, 0.09), 1.5); seg(g, [[w * 0.075, 0], [w * 0.075, h]], fade(c, 0.22), 2); },
};
/** The lit tube: its color in the middle, the game's place, and the dark closing in at the corners. */
function tube(g, q, id, c, u) {
    const { w, h } = q; g.save(); g.beginPath(); g.roundRect(q.x, q.y, w, h, 16 * u); g.clip(); g.translate(q.x, q.y); g.fillStyle = "#040918"; g.fillRect(0, 0, w, h); g.fillStyle = rad(g, w / 2, h * 0.42, w * 0.6, [0, fade(c, 0.17)], [0.6, fade(c, 0.05)], [1, fade(c, 0)]); g.fillRect(0, 0, w, h);
    if (PLACE[id]) { g.save(); PLACE[id](g, w, h, c); g.restore(); } g.fillStyle = rad(g, w / 2, h * 0.45, w * 0.64, [0, "rgba(2,5,15,0)"], [0.62, "rgba(2,5,15,.06)"], [1, "rgba(2,5,15,.62)"]); g.fillRect(0, 0, w, h); g.restore();
}
/** The lit sign over the glass, and the light under its lip. */
function lamp(g, p, id, s) {
    const { W, u, top, side, row } = p, c = s.c, h = top - row - 9 * u, x0 = side * 0.16, w = W - side * 0.32, k = h / 128; g.fillStyle = "#02040C"; g.fillRect(0, 0, W, top);
    path(g, [[x0, 0], [x0 + w, 0], [x0 + w - side * 0.2, h], [x0 + side * 0.2, h]]); g.save(); g.clip(); g.translate(x0, 0); g.scale(k, k); sign(g, w / k, 128, { id, t: s.t, c, room: (w / k) * (row ? 0.24 : 0.58), wide: s.t.length > 12 }); g.restore();
    g.fillStyle = lin(g, 0, 0, 0, h, [0, "rgba(255,255,255,.16)"], [0.4, "rgba(255,255,255,0)"], [1, "rgba(2,4,12,.35)"]); g.fillRect(x0, 0, w, h);
    g.fillStyle = lin(g, 0, h, 0, top, [0, mix(c, INK, row ? 0.78 : 0.6)], [1, "#02040C"]); g.fillRect(side * 0.6, h, W - side * 1.2, top - h); neon(g, [[side * 0.75, h + 1.5 * u], [W - side * 0.75, h + 1.5 * u]], c, 2.6 * u);
}
/** The deck's painted top, laid out flat: rings round the stick, a plate for the keys, and the screen's light along the back. */
function board(g, w, l, z, c) {
    g.fillStyle = mix(c, "#081230", 0.86); g.fillRect(0, 0, w, l);
    g.save(); for (let r = 12; r > 0; r--) { g.strokeStyle = fade(c, 0.46 - r * 0.028); g.lineWidth = l * 0.055; g.beginPath(); g.arc(z.stick, l * 0.54, l * (0.12 + r * 0.115), 0, TAU); g.stroke(); } g.restore();
    const plate = (x, y, a, b, r) => { g.beginPath(); g.roundRect(x, y, a, b, r); g.fillStyle = fade("#040919", 0.82); g.fill(); g.strokeStyle = fade(c, 0.9); g.lineWidth = 2.2; g.stroke(); }; plate(z.x0, l * 0.055, z.x1 - z.x0, l * 0.89, l * 0.13);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, r = l * 0.37; g.save(); g.translate(z.stick + r * Math.sin(a), l * 0.54 - r * Math.cos(a)); g.rotate(a); path(g, [[-l * 0.05, l * 0.03], [l * 0.05, l * 0.03], [0, -l * 0.045]]); g.fillStyle = CREAM; g.fill(); g.restore(); }
    g.fillStyle = rad(g, z.stick, l * 0.56, l * 0.27, [0, "rgba(2,4,12,.95)"], [0.55, "rgba(2,4,12,.75)"], [1, "rgba(2,4,12,0)"]); g.fillRect(z.stick - l * 0.3, l * 0.2, l * 0.6, l * 0.7);
    g.fillStyle = lin(g, 0, 0, 0, l, [0, fade(mix(c, "#FFFFFF", 0.3), 0.6)], [0.1, fade(c, 0.3)], [0.45, fade(c, 0.05)], [1, "rgba(2,4,12,.35)"]); g.fillRect(0, 0, w, l); g.fillStyle = lin(g, 0, 0, w, 0, [0, "rgba(2,4,12,.7)"], [0.05, "rgba(2,4,12,0)"], [0.95, "rgba(2,4,12,0)"], [1, "rgba(2,4,12,.7)"]); g.fillRect(0, 0, w, l);
}
/** Where things sit across the deck: the stick's middle, the plate's two ends, and how wide a key is (seven across, and room for the big button). */
export const zones = (w, l) => { const stick = Math.max(l * 0.62, w * 0.12), x0 = stick + l * 0.62, x1 = w - Math.max(l * 0.16, w * 0.03); return { stick, x0, x1, key: Math.min(l * 0.37, (x1 - x0 - l * 0.74) / 9.8) }; };

export function makeCabPlay(o = {}) {
    const root = el("div", "cp"), back = el("canvas", "cp-shell"), top = el("canvas", "cp-lamp"), deck = el("div", "cp-deck"), art = el("canvas", "cp-art"), lip = el("div", "cp-lip"), fx = el("div", "cp-fx"), stick = el("div", "cp-stick"), more = el("div", "cp-more"), glow = el("div", "cp-glow"), rest = el("div", "cp-rest"), body = document.body, main = () => document.getElementById("main"); root.setAttribute("aria-hidden", "true"); fx.setAttribute("aria-hidden", "true"); for (const e of [stick, more]) e.setAttribute("aria-hidden", "true");
    stick.append(el("i", "cp-base"), el("i", "cp-rod")); stick.lastChild.append(el("i", "cp-ball")); deck.append(art, lip); for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "\u2212/+", "0", "\u232B"]) { const x = el("i"); x.textContent = k; rest.append(x); } root.append(back, top, deck, rest, glow); let now = null, plan = null, calmT = 0, outT = 0;
    const still = () => !!(o.calm && o.calm());
    const canvas = (e, w, h, draw) => { const k = Math.min(2, devicePixelRatio || 1); e.width = Math.round(w * k); e.height = Math.round(h * k); e.style.width = px(w); e.style.height = px(h); const g = e.getContext("2d"); g.scale(k, k); draw(g); };
    /* Dec 25: the game work bar comes and goes while a machine is on; the sign and the Back button start under it */
    const barNow = () => { const b = document.querySelector(".gw-bar"); return b ? Math.round(b.getBoundingClientRect().height) : 0; }, barring = new MutationObserver(() => { if (now && plan && barNow() !== plan.bar) fit(); });
    function fit() {
        if (!now) return; const W = document.documentElement.clientWidth, H = innerHeight, p = (plan = planOf(W, H, barNow())), s = now.s, q = p.glass, big = p.deck ? Math.max(1, p.u) : 1, set = (k, x) => { for (const e of [body, root]) e.style.setProperty("--cp-" + k, x); };
        for (const e of [body, root]) e.classList.toggle("cp-has-deck", !!p.deck); set("c", s.c); set("u", p.u); set("gx", px(q.x)); set("gy", px(q.y)); set("gw", px(q.w)); set("gh", px(q.h)); set("top", px(p.top)); set("by", px(p.row ? p.top - p.row - 3 : p.bar)); set("bh", px(p.row || p.top - p.bar - 9 * p.u)); set("r", Math.min(1, p.u)); document.documentElement.style.fontSize = big > 1 ? px(16 * big) : ""; set("side", px(p.side));
        canvas(back, W, H, (g) => { shell(g, p, s.c); tube(g, q, now.id, s.c, p.u); }); top.style.top = px(p.bar); canvas(top, W, p.top - p.bar, (g) => lamp(g, { ...p, top: p.top - p.bar }, now.id, s)); if (!p.deck) return;
        const { w, l, lip: b, css, at } = p.deck, z = zones(w, l), [sx, sy] = at(z.stick, l * 0.56); set("deck", css); set("l", px(l)); set("x0", px(z.x0)); set("x1", px(z.x1)); set("pw", px(z.x1 - z.x0)); set("key", px(z.key)); set("lip", px(b)); set("sx", px(sx)); set("sy", px(sy)); set("st", px(l * 0.36));
        canvas(art, w, l, (g) => board(g, w, l, z, s.c));
    }
    /* the stick leans the way the player pushes it, and pushing it is the same as the arrow keys */
    const LEAN = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; let leanT = 0;
    const lean = (x, y, hold) => { clearTimeout(leanT); stick.style.setProperty("--x", x); stick.style.setProperty("--y", y); if ((x || y) && !hold) leanT = setTimeout(() => lean(0, 0), 130); };
    /** A key on the keyboard presses its button on the deck. The page draws its keys again after each one, so this looks for it a moment later. */
    const press = (k) => setTimeout(() => {
        const want = { Backspace: "Delete", "-": "Make it negative or positive", Enter: "go", " ": "drop" }[k], m = main(); if (!m) return; const b = want === "go" ? m.querySelector(".ar-act,.fbz-go") : want === "drop" ? m.querySelector(".bd-dropbtn") : [...m.querySelectorAll(".ar-keys .ar-key")].find((x) => (want ? x.getAttribute("aria-label") === want : x.textContent.trim() === k || (k === "/" && x.classList.contains("ar-keyfr")))); if (!b) return; b.classList.add("cp-dn"); setTimeout(() => b.classList.remove("cp-dn"), 110);
    }, 0);
    const onKey = (e) => { if (!now || e.ctrlKey || e.metaKey || e.altKey) return; if (LEAN[e.key]) lean(...LEAN[e.key]); else if (/^[0-9/-]$|^(Backspace|Enter| )$/.test(e.key) && !e.repeat) press(e.key); };
    let grab = null, heldT = 0; const pull = (e) => { const r = stick.getBoundingClientRect(), R = r.width * 0.3, x = clamp((e.clientX - grab.x) / R, -1, 1), y = clamp((e.clientY - grab.y) / R, -1, 1), far = Math.max(Math.abs(x), Math.abs(y)); lean(x, y, true); if (far < 0.45) { grab.way = ""; return; } const way = Math.abs(x) > Math.abs(y) ? (x > 0 ? "ArrowRight" : "ArrowLeft") : y > 0 ? "ArrowDown" : "ArrowUp"; if (way !== grab.way) { grab.way = way; again(way, 380); lean(x, y, true); } };
    /** Held over, the stick goes on moving the cursor or the falling piece. Number Merge takes one slide a push. */
    function again(way, ms) { clearTimeout(heldT); if (!grab || !now || grab.way !== way) return; document.dispatchEvent(new KeyboardEvent("keydown", { key: way, code: way, bubbles: true, cancelable: true })); if (now.id === "grid" || now.id === "drop") heldT = setTimeout(() => again(way, 120), ms); }
    stick.addEventListener("pointerdown", (e) => { e.preventDefault(); grab = { id: e.pointerId, x: e.clientX, y: e.clientY, way: "" }; try { stick.setPointerCapture(e.pointerId); } catch { /* fine */ } }); stick.addEventListener("pointermove", (e) => { if (grab && e.pointerId === grab.id) pull(e); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) stick.addEventListener(n, () => { grab = null; clearTimeout(heldT); lean(0, 0); });
    /* What the page shows now. A choice in the glass gets its letter as a button on the deck (those are only for the pointer: the choice itself has the keyboard and
       the words). A right answer lights the machine up. */
    let had = null, run = 0, yesT = 0, page = ""; const yes = () => { clearTimeout(yesT); root.classList.remove("cp-yes"); void root.offsetWidth; root.classList.add("cp-yes"); yesT = setTimeout(() => root.classList.remove("cp-yes"), 720); };
    function look() {
        const m = main(); if (!now || !m) return; const all = () => [...main().querySelectorAll(".cl-chb,.sl-line")], live = all().filter((b) => !b.disabled), list = !plan || !plan.deck ? [] : live.length ? live : m.querySelector(".bd-std") ? [] : m.querySelector(".cl-chb") ? all().filter((b) => b.matches(".cl-chb")) : all(), key = list.map((b) => (b.querySelector("i") || b).textContent).join("|");
        if (more.dataset.key !== key) { more.dataset.key = key; more.replaceChildren(...list.map((b, k) => { const x = el("button"), i = b.querySelector("i"); x.type = "button"; x.tabIndex = -1; x.textContent = i ? i.textContent : "\u2713"; x.addEventListener("mousedown", (e) => e.preventDefault()); x.onclick = () => { const on = all().filter((q) => !q.disabled); if (on[k]) on[k].click(); }; return x; })); }
        list.forEach((b, k) => { const x = more.children[k]; x.disabled = b.disabled; x.classList.toggle("on", !b.disabled && b.getAttribute("aria-pressed") === "true"); });
        root.classList.toggle("cp-idle", !list.length && !m.querySelector(".ar-keys,.bd-ctrls,.bd-pad,.bd-pick,.cl-btns,.ar-overbtns") && !!m.querySelector(".ar-act,.fbz-count"));   // nothing to type just now: the keys stay on the deck with their lights off
        const step = m.querySelector(".ar-gbar + *, .ar-tgwait"), sub = m.querySelector(".ar-game:not(.fbz) .ar-gtitle span"), k = (step ? step.className : "") + (sub ? sub.textContent : ""); if (k !== page) { page = k; m.scrollTop = 0; }   // the page's own scroll to the top moves the window, and here it is the glass that scrolls
        const good = m.querySelector(".ar-msg.good"), n = +((m.querySelector(".fbz-streak b") || {}).textContent || 0); if ((good && good.textContent !== had) || n > run) yes(); had = good ? good.textContent : null; run = n;
    }
    const seen = new MutationObserver(look);
    const api = {
        on(id, s) {
            const first = !now; if (now && now.id === id) return; now = { id, s }; clearTimeout(outT); root.classList.remove("cp-out", "cp-yes");
            if (first) { barring.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); body.append(root, fx, more, stick); addEventListener("resize", fit); addEventListener("keydown", onKey, true); had = null; run = 0; const m = main(); if (m) seen.observe(m, { childList: true, subtree: true, characterData: true }); }
            fit(); body.classList.add("cp-on"); body.dataset.cab = id; page = ""; look(); clearTimeout(calmT); body.classList.toggle("cp-in", first && !still()); if (first) calmT = setTimeout(() => body.classList.remove("cp-in"), 860);
        },
        off() {
            if (!now) return; now = null; grab = null; seen.disconnect(); barring.disconnect(); clearTimeout(calmT); clearTimeout(heldT); body.classList.remove("cp-on", "cp-has-deck", "cp-in"); delete body.dataset.cab; for (const k of [...body.style].filter((x) => x.startsWith("--cp-"))) body.style.removeProperty(k); document.documentElement.style.fontSize = "";
            removeEventListener("resize", fit); removeEventListener("keydown", onKey, true); fx.remove(); stick.remove(); more.remove(); if (still()) { root.remove(); return; } void root.offsetWidth; root.classList.add("cp-out"); outT = setTimeout(() => root.remove(), 400);
        },
        end() { api.off(); clearTimeout(outT); root.remove(); }, get up() { return !!now; }, get plan() { return plan; },
    };
    return api;
}

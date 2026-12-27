/* ==========================================
   Anchor Board — the Art Studio: colors and paint mixing (Dec 27 2026).
   Pure (no DOM), so tools/art/art.test.mjs can check it.

   Mixing our own way: screen colors add light, paint takes light away. Each color is turned into a rough
   seven-band "how much of each part of the rainbow bounces back" curve, the two curves are multiplied together
   by weight (a geometric mean, which is what layered pigment roughly does), and the curve is turned back into a
   color. The curves overlap on purpose: a blue paint also bounces a little green, a yellow a lot of green, so
   blue + yellow is green and not grey. What the curve can't hold of the two starting colors is carried across
   by weight, so a mix at 0 or 1 is exactly the color put in.
========================================== */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function hexRgb(hex) {
    let h = String(hex || "").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&");
    const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0; return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
export const rgbHex = (c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
/** h 0-360, s and v 0-1. */
export function hsvRgb(h, s, v) {
    const f = (n) => { const k = (n + (((h % 360) + 360) % 360) / 60) % 6; return Math.round(255 * (v - v * s * clamp(Math.min(k, 4 - k), 0, 1))); };
    return [f(5), f(3), f(1)];
}
export function rgbHsv(c) {
    const [r, g, b] = c.map((v) => v / 255), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
    let h = 0; if (d) h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, hi ? d / hi : 0, hi];
}
export const toLin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export const fromLin = (l) => { const c = clamp(l, 0, 1); return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); };

/* seven bands, violet to red: what each pure part of a color bounces back */
const BASE = {
    r: [0.26, 0.08, 0.02, 0.03, 0.14, 0.72, 0.98], g: [0.02, 0.12, 0.55, 0.98, 0.56, 0.08, 0.02], b: [0.88, 0.98, 0.64, 0.22, 0.03, 0.02, 0.03],
    c: [0.80, 0.98, 0.98, 0.86, 0.22, 0.03, 0.02], m: [0.82, 0.78, 0.22, 0.03, 0.10, 0.80, 0.96], y: [0.02, 0.05, 0.42, 0.92, 0.99, 0.98, 0.95],
};
const FLOOR = 0.012;   // even black paint bounces a little, so one dark drop doesn't swallow the whole mix
function curve(lin) {
    let [r, g, b] = lin; const w = Math.min(r, g, b); r -= w; g -= w; b -= w;
    const out = new Array(7).fill(w), add = (k, a) => { for (let i = 0; i < 7; i++) out[i] += BASE[k][i] * a; };
    const c = Math.min(g, b), m = Math.min(r, b), y = Math.min(r, g);
    if (c > 0) { add("c", c); g -= c; b -= c; } else if (m > 0) { add("m", m); r -= m; b -= m; } else if (y > 0) { add("y", y); r -= y; g -= y; }
    if (r > 0) add("r", r); if (g > 0) add("g", g); if (b > 0) add("b", b);
    return out.map((v) => clamp(v, FLOOR, 1));
}
/* curve back to color: blue reads the short bands, green the middle, red the long */
const READ = [[0.12, 0.02, 0, 0.02, 0.09, 0.32, 0.43], [0, 0.02, 0.20, 0.50, 0.26, 0.02, 0], [0.34, 0.48, 0.17, 0.01, 0, 0, 0]];
const seen = (s) => READ.map((row) => row.reduce((n, k, i) => n + k * s[i], 0));

/** Mix two colors like paint. t is how much of the second one (0-1). Colors are [r, g, b] 0-255. */
export function mixPaint(a, b, t) {
    t = clamp(t, 0, 1); if (t === 0) return a.slice(); if (t === 1) return b.slice();
    const la = a.map(toLin), lb = b.map(toLin), sa = curve(la), sb = curve(lb);
    const mixed = seen(sa.map((v, i) => Math.pow(v, 1 - t) * Math.pow(sb[i], t)));
    // carry what the curves lose: all of it at the ends; in the middle, only as much as the two colors are alike
    const ra = seen(sa), rb = seen(sb), end = Math.pow(Math.abs(1 - 2 * t), 2.2), alike = Math.max(0, 1 - Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 120), keep = Math.max(end, alike);
    const lin = mixed.map((v, i) => clamp(v + keep * ((la[i] - ra[i]) * (1 - t) + (lb[i] - rb[i]) * t), 0, 1));
    // paint mixes go a bit dull; give back some of the color the two tubes had (not when one side is grey, black or white)
    const sat = (c) => rgbHsv(c)[1], out = lin.map(fromLin), [h, s, v] = rgbHsv(out);
    // white is different: a tint should stay the tube's own color, only lighter
    const white = (c) => sat(c) < 0.1 && rgbHsv(c)[2] > 0.9, tube = white(b) && !white(a) ? [a, 1 - t] : white(a) && !white(b) ? [b, t] : null;
    if (tube && sat(tube[0]) > 0.1) { const own = rgbHsv(tube[0])[0], turn = ((own - h + 540) % 360) - 180; return hsvRgb(h + turn * 0.5, Math.max(s, sat(tube[0]) * tube[1] * 0.9), v); }
    const want = Math.min(sat(a), sat(b)) * (1 - Math.abs(1 - 2 * t) * 0.5);
    return want > s ? hsvRgb(h, s + (want - s) * 0.55, v) : out.map(Math.round);
}
export function hueName([r, g, b]) {
    const [h, s, v] = rgbHsv([r, g, b]);
    if (v < 0.16) return "black"; if (s < 0.12) return v > 0.9 ? "white" : "grey";
    const n = [[14, "red"], [42, "orange"], [66, "yellow"], [170, "green"], [196, "teal"], [252, "blue"], [318, "purple"], [345, "pink"], [360, "red"]].find((x) => h <= x[0])[1];
    return n === "orange" && v < 0.62 ? "brown" : n === "red" && s < 0.5 && v > 0.75 ? "pink" : n;
}

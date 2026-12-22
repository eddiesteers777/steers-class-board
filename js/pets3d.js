/* ==========================================
   Anchor Board — the Store's pets and extras in real 3D (the drawings are js/storeCore.js). Same ids, same friends, same
   colors: a little robot, an owl, a slime, a cat, a ghost, a baby dragon, a frog, a puppy, a bunny, a penguin, an octopus
   and a fox, and the balloon, trophy, halo and royal crown. Each is made from formulas (js/shape3d.js).
   Our own designs: no known characters. Generic for any teacher.
========================================== */
import * as G from "./shape3d.js?v=2";
import { geo, setFrame, roundPts, starPts } from "./kid3d.js?v=3";
const { D2R, TAU, smooth, mixN, clamp, add, mul, unit, at, WORLD, turned, frameOf, rgb, dark, light, tint, surf, ell, tube, lathe, ring, plate, place, merge } = G;

const INK = rgb("#161C30"), WHITE = [1, 1, 1], PINK = rgb("#FF8FB0"), GOLD = rgb("#F3B62B");
/** Two shiny bead eyes with a sparkle each. */
function eyes(put, x, y, z, r, tilt = 14) {
    for (const s of [1, -1]) { const F = turned(WORLD, [0, s * tilt, 0]), c = [s * x, y, z]; put("eye", "gloss", ell(c, [r * 0.9, r * 1.1, r * 0.62], INK, { nu: 14, nv: 10, F })); put("eye", "glow", ell(at(c, F, r * 0.3, r * 0.42, r * 0.5), [r * 0.3, r * 0.34, r * 0.16], WHITE, { nu: 8, nv: 6, F })); put("eye", "glow", ell(at(c, F, -r * 0.32, -r * 0.4, r * 0.5), [r * 0.15, r * 0.15, r * 0.1], WHITE, { nu: 6, nv: 5, F })); }
}
const cheeks = (put, x, y, z, r = 1.1) => { for (const s of [1, -1]) put("", "skin", ell([s * x, y, z], [r * 1.25, r * 0.8, 0.35], PINK, { nu: 12, nv: 6, F: turned(WORLD, [0, s * 28, 0]) })); };
const smile = (put, w, y, z, r = 0.32, c = INK) => put("", "cloth", tube([[-w, y + 0.5, z - 0.35], [-w * 0.5, y - 0.35, z], [0, y - 0.6, z + 0.1], [w * 0.5, y - 0.35, z], [w, y + 0.5, z - 0.35]], r, c, { nu: 6, nv: 12 }));
const fade = (a, b, y0, y1) => (u, v, q) => tint(a, b, smooth((q[1] - y0) / (y1 - y0)));

/* Each pet: put(part, kind, shape); parts named here move on their own ([name]: { o: where it turns, f: (t) -> [x, y, z] degrees }). Feet at y 0, facing +z. */
const PETS = {
    "pe-bot"(put) {
        const s = rgb("#C6D3E8"), d = rgb("#8093B8"), cy = rgb("#6FE9FF");
        put("", "gloss", ell([0, 13.4, 0], [8, 6, 6.2], fade(rgb("#A9B9D6"), s, 8, 17), { nu: 28, nv: 20, e: 0.55, ey: 0.6 })); put("", "gloss", ell([0, 13.4, 4.2], [6.3, 4.1, 2.6], rgb("#101C3C"), { nu: 24, nv: 14, e: 0.6, ey: 0.6 }));
        for (const x of [1, -1]) { put("eye", "glow", ell([x * 2.7, 13.8, 6.6], [1.15, 1.6, 0.4], cy, { nu: 12, nv: 8, e: 0.7 })); put("", "metal", ell([x * 8.4, 13.4, 0], [1.1, 2.1, 2.1], d, { nu: 14, nv: 10 })); put(x > 0 ? "al" : "ar", "gloss", tube([[x * 5.4, 6, 0], [x * 8.2, 4.4, 0.8], [x * 8.8, 2, 2.2]], 1, d, { nu: 9, nv: 8 })); put(x > 0 ? "al" : "ar", "gloss", ell([x * 8.8, 1.6, 2.6], [1.5, 1.5, 1.5], s, { nu: 12, nv: 8 })); }
        put("", "glow", tube([[-1.3, 11.5, 6.75], [0, 11, 6.9], [1.3, 11.5, 6.75]], 0.28, cy, { nu: 6, nv: 8 })); put("", "metal", tube([[0, 19, 0], [0, 22, 0]], 0.45, d, { nu: 7, nv: 3 })); put("bulb", "glow", ell([0, 22.8, 0], [1.4, 1.4, 1.4], cy, { nu: 14, nv: 10 }));
        put("", "gloss", ell([0, 4.2, 0], [5.4, 4.2, 4.4], fade(rgb("#7F92B6"), rgb("#A9BAD8"), 0, 8), { nu: 24, nv: 16, e: 0.7, ey: 0.75 })); put("", "gloss", ell([0, 4.6, 4.1], [1.7, 1.7, 0.7], GOLD, { nu: 14, nv: 8 })); put("jet", "glow", lathe([0, -3.6, 0], [[0, 0], [1.6, 2], [2.6, 4], [0, 4.2]], (u, v) => tint(WHITE, cy, 1 - v), { nu: 14, soft: 2 }));
        return { al: { o: [5.4, 6, 0], f: (t) => [0, 0, 10 * Math.sin(t * 2.4)] }, ar: { o: [-5.4, 6, 0], f: (t) => [0, 0, -10 * Math.sin(t * 2.4 + 1)] }, jet: { o: [0, 0.4, 0], k: (t) => 0.85 + 0.2 * Math.sin(t * 24) }, bulb: { o: [0, 22.8, 0], k: (t) => 1 + 0.14 * Math.sin(t * 4) } };
    },
    "pe-owl"(put) {
        const b = rgb("#9A6A3E"), l = rgb("#EFD3A3"), d = rgb("#6E4526");
        put("", "felt", ell([0, 9.4, 0], [7.6, 9.6, 6.6], fade(dark(b, 0.75), b, 0, 14), { nu: 30, nv: 24 })); put("", "felt", ell([0, 6.6, 1.9], [5.6, 6.4, 5.4], (u, v, q) => tint(l, d, 0.35 * (Math.sin(q[1] * 2.3) > 0.3 && Math.cos(q[0] * 2.6 + (Math.floor((q[1] * 2.3 - 0.3) / TAU) % 2) * 2) > 0.2 ? 1 : 0)), { nu: 40, nv: 30 }));
        for (const x of [1, -1]) {
            put("", "felt", lathe(at([0, 0, 0], WORLD, x * 4.6, 16, 0), [[2.4, 0], [1.6, 2.4], [0, 5]], fade(b, d, 16, 21), { nu: 12, soft: 2, F: frameOf([x * 0.45, 1, -0.1], [0, 0, 1]) }));
            put("", "felt", ell([x * 3.3, 13, 5.1], [3.7, 3.7, 1.7], rgb("#FFF6E3"), { nu: 22, nv: 12, F: turned(WORLD, [0, x * 14, 0]) }));
            put(x > 0 ? "wl" : "wr", "felt", ell([x * 7.7, 8, 0], [1.6, 6, 4], (u, v, q) => tint(d, b, 0.5 + 0.5 * Math.sin(q[1] * 2.6)), { nu: 18, nv: 18, F: turned(WORLD, [0, 0, x * 8]) }));
            for (const z of [-1, 0, 1]) put("", "gloss", ell([x * 2.8 + z * 1.1, 0.5, 3.6 + (z ? 0 : 0.5)], [0.65, 0.7, 1.5], GOLD, { nu: 8, nv: 6 }));
        }
        eyes(put, 3.2, 13, 6.5, 2, 12); put("", "gloss", lathe([0, 11.4, 6.6], [[1.3, 0], [0.9, 1], [0, 2.4]], GOLD, { nu: 10, soft: 2, F: frameOf([0, -0.75, 0.66], [0, 0.66, 0.75]) }));
        return { wl: { o: [6.8, 12, 0], f: (t) => [0, 0, 12 + 12 * Math.max(0, Math.sin(t * 2.1)) * Math.abs(Math.sin(t * 9))] }, wr: { o: [-6.8, 12, 0], f: (t) => [0, 0, -12 - 12 * Math.max(0, Math.sin(t * 2.1)) * Math.abs(Math.sin(t * 9))] } };
    },
    "pe-slime"(put) {
        const c = rgb("#4FD982"), l = rgb("#B9FFCF");
        put("all", "gloss", ell([0, 6.4, 0], [9.4, 8.6, 8.6], (u, v, q) => tint(tint(dark(c, 0.62), c, smooth((q[1] + 1) / 7)), l, 0.5 * smooth((q[1] - 9) / 6)), { nu: 40, nv: 28, warp: (d, q) => { const y = q[1] < 0 ? -6.4 * (1 - Math.pow(1 - Math.min(1, -d[1] * 1.3), 2)) : q[1], w = 1 + (q[1] < 0 ? 0.1 * Math.min(1, -d[1] * 2) : -0.1 * d[1]) + 0.03 * Math.sin(Math.atan2(d[0], d[2]) * 5) * (q[1] < 0 ? 1 : 0); return [q[0] * w, y, q[2] * w]; } }));
        put("all", "glow", ell([-3.6, 12, 5], [1.7, 0.8, 0.5], WHITE, { nu: 10, nv: 6, F: turned(WORLD, [-40, -25, 28]) }));
        const p2 = (n, k, g) => put("all", k, g); for (const x of [1, -1]) p2("", "skin", ell([x * 5.6, 4.6, 6.6], [1.4, 0.8, 0.5], PINK, { nu: 10, nv: 6, F: turned(WORLD, [0, x * 36, 0]) }));
        eyes(put, 3.1, 6.9, 7.8, 1.6, 16); smile((n, k, g) => put("all", k, g), 1.6, 4.6, 8.75);
        return { all: { o: [0, 0, 0], s: (t) => { const q = 0.055 * Math.sin(t * 4.2); return [1 - q, 1 + q * 1.6, 1 - q]; } }, eye: { o: [0, 0, 0], y: (t) => 0.55 * Math.sin(t * 4.2) } };
    },
    "pe-cat"(put) {
        const c = rgb("#F29A4A"), d = rgb("#C96F22"), l = rgb("#FFE7CC");
        const stripe = (u, v, q) => (q[1] > 14 && Math.abs(q[0]) < 3.4 && q[2] < 6.5 && Math.sin(q[0] * 2.4 + Math.PI / 2) > 0.45 ? d : c);
        put("", "felt", ell([0, 12.2, 0.6], [7.9, 6.6, 6.7], stripe, { nu: 44, nv: 30 })); put("", "felt", ell([0, 4.4, -0.6], [5.2, 5, 4.6], c, { nu: 22, nv: 16 })); put("", "felt", ell([0, 4.4, 1.7], [3.2, 3.7, 2.9], l, { nu: 16, nv: 12 }));
        for (const x of [1, -1]) {
            const F = frameOf([x * 0.36, 1, 0], [x * 0.2, 0, 1]), o = [x * 4.7, 16.2, 0.4]; put("", "felt", lathe(o, [[2.9, -1], [2.2, 1.6], [0.3, 5]], c, { nu: 14, soft: 2, F, rz: 0.55 })); put("", "skin", lathe(at(o, F, 0, 0.3, 0.75), [[1.8, -0.6], [1.3, 1.2], [0.15, 3.4]], rgb("#FFB6A6"), { nu: 12, soft: 2, F, rz: 0.5 }));
            put("", "felt", ell([x * 1.5, 10.4, 6.6], [1.9, 1.45, 1.25], l, { nu: 14, nv: 10 })); put("", "felt", ell([x * 2.7, 0.9, 3], [1.7, 1.2, 2.2], l, { nu: 12, nv: 8 }));
            for (const k of [0, 1]) put("", "gloss", tube([[x * 3, 10.6 - k * 0.9, 6.9], [x * 7.6, 11.1 - k * 1.7, 6.2]], 0.14, WHITE, { nu: 5, nv: 2 }));
        }
        eyes(put, 3.3, 12.9, 6.4, 1.6, 18); put("", "skin", ell([0, 11.5, 7.7], [0.85, 0.6, 0.6], rgb("#E0607E"), { nu: 10, nv: 6 })); cheeks(put, 5.6, 10.6, 5.6, 0.9);
        put("tail", "felt", tube([[0, 2.4, -4.4], [4.4, 2.4, -6.4], [7.6, 5.6, -5.8], [7, 9.4, -5.4]], (t) => 1.25 - 0.15 * t, (u, v) => (v > 0.82 ? l : Math.sin(v * 22) > 0.7 ? d : c), { nu: 10, nv: 20 }));
        return { tail: { o: [0, 2.4, -4.4], f: (t) => [0, 0, 12 * Math.sin(t * 2.6)] } };
    },
    "pe-ghost"(put) {
        const c = rgb("#F6F8FF"), s = rgb("#B9C8F2");
        put("", "felt", surf(48, 26, (u, v) => { const a = TAU * (u - 0.5), y = v < 0.55 ? mixN(1.2, 11, v / 0.55) : 11 + 8.2 * Math.sin(((v - 0.55) / 0.45) * Math.PI / 2), r = v < 0.55 ? mixN(8.4, 7.6, v / 0.55) : 7.6 * Math.cos(((v - 0.55) / 0.45) * Math.PI / 2), w = 1 + 0.09 * Math.cos(a * 6) * Math.pow(1 - v, 3); return [r * w * Math.sin(a), y + 1.5 * Math.cos(a * 6) * Math.pow(1 - v, 6), r * 0.9 * w * Math.cos(a)]; }, fade(s, c, 0, 10), { flip: false }));
        put("", "felt", ell([0, 2, 0], [7.4, 0.8, 6.6], dark(s, 0.45), { nu: 24, nv: 6 }));
        eyes(put, 2.9, 12.6, 6.3, 1.7, 16); put("", "gloss", ell([0, 8.8, 7], [1.2, 1.5, 0.5], rgb("#3A2140"), { nu: 12, nv: 8 })); cheeks(put, 4.9, 10, 5.6, 1);
        for (const x of [1, -1]) put(x > 0 ? "al" : "ar", "felt", ell([x * 8.4, 8.4, 1.6], [2.3, 1.4, 1.5], c, { nu: 14, nv: 10, F: turned(WORLD, [0, 0, x * -24]) }));
        return { al: { o: [7, 8.4, 1], f: (t) => [0, 0, 16 * Math.sin(t * 2.6)] }, ar: { o: [-7, 8.4, 1], f: (t) => [0, 0, -16 * Math.sin(t * 2.6 + 0.5)] } };
    },
    "pe-dragon"(put) {
        const c = rgb("#3FBF84"), l = rgb("#D2F7DE"), h = rgb("#F6D788"), w = rgb("#8B6CF0");
        put("", "cloth", ell([0, 13, 0.4], [6.9, 6, 6], fade(dark(c, 0.8), c, 7, 16), { nu: 28, nv: 20 })); put("", "cloth", ell([0, 11, 5], [4.5, 3.2, 3], light(c, 0.28), { nu: 20, nv: 14 }));
        put("", "cloth", ell([0, 4.8, -0.4], [5.2, 5.4, 4.8], c, { nu: 22, nv: 16 })); put("", "cloth", ell([0, 4.8, 1.8], [3.6, 4.6, 3.2], (u, v) => (Math.sin(v * 30) > 0.75 ? dark(l, 0.7) : l), { nu: 18, nv: 32 }));
        for (const x of [1, -1]) {
            put("", "gloss", lathe([x * 3.4, 17.6, -0.6], [[1.3, 0], [0.95, 2.4], [0, 5]], (u, v) => tint(dark(h, 0.75), h, v), { nu: 10, soft: 2, F: frameOf([x * 0.34, 1, -0.4], [0, 0, 1]) })); put("", "cloth", ell([x * 1.3, 11.8, 7.8], [0.42, 0.42, 0.3], dark(c, 0.3), { nu: 7, nv: 5 }));
            put("", "cloth", ell([x * 3, 0.9, 2.2], [1.8, 1.2, 2.5], c, { nu: 12, nv: 8 })); put("", "cloth", ell([x * 4.6, 6.6, 3], [1.1, 1, 1.9], c, { nu: 10, nv: 8, F: turned(WORLD, [24, x * -20, 0]) }));
            const pts = roundPts((x > 0 ? [[0, 0], [3, 5.4], [9.4, 8], [10.8, 3.8], [8, 3.6], [7.6, 0.2], [5, 1.2], [3.6, -1.6]] : [[0, 0], [-3.6, -1.6], [-5, 1.2], [-7.6, 0.2], [-8, 3.6], [-10.8, 3.8], [-9.4, 8], [-3, 5.4]]), 0.16, 3); put(x > 0 ? "wl" : "wr", "cloth", plate([x * 2.6, 7.6, -4], WORLD, pts, 0.9, (u, v, q) => tint(dark(w, 0.7), light(w, 0.25), smooth((Math.abs(q[0]) - 3) / 10)), { ctr: [x * 5, 3] }));
        }
        for (const [y, z, r] of [[18.7, -1.4, 1.1], [17.2, -4, 1.3], [14, -5.8, 1.3], [8.4, -5, 1.2], [5, -5.4, 1.1]]) put("", "gloss", ell([0, y, z], [0.6, r, r], h, { nu: 8, nv: 6 }));
        eyes(put, 3.5, 14.4, 5.2, 1.7, 22); smile(put, 1.7, 9.9, 7.75);
        put("tail", "cloth", tube([[0, 2.6, -4], [3.4, 1.6, -7.6], [7.6, 2.6, -7.4], [9.6, 5.6, -6]], (t) => 2 * (1 - 0.72 * t), c, { nu: 10, nv: 16 })); put("tail", "gloss", lathe([9.6, 5, -6], [[0, 0], [1.6, 1], [0, 3.8]], h, { nu: 8, soft: 2, F: frameOf([0.5, 1, 0.3], [0, 0, 1]), rz: 0.5 }));
        return { wl: { o: [2.6, 7.6, -4], f: (t) => [0, 28 + 26 * Math.sin(t * 7), 0] }, wr: { o: [-2.6, 7.6, -4], f: (t) => [0, -28 - 26 * Math.sin(t * 7), 0] }, tail: { o: [0, 2.6, -4], f: (t) => [0, 12 * Math.sin(t * 2.4), 0] } };
    },
    "pe-frog"(put) {
        const c = rgb("#6CCB3F"), l = rgb("#E2FAC4");
        put("", "gloss", ell([0, 7.4, 0], [8.8, 6.6, 7.2], fade(dark(c, 0.68), c, 0, 11), { nu: 32, nv: 22 })); put("", "gloss", ell([0, 5, 2.4], [6.4, 4.4, 5.3], l, { nu: 24, nv: 16 }));
        for (const x of [1, -1]) {
            put("", "gloss", ell([x * 4.5, 13, 1.4], [3.4, 3.4, 3.2], c, { nu: 18, nv: 14 })); put("", "gloss", ell([x * 4.6, 13.4, 3], [2.55, 2.55, 2.35], WHITE, { nu: 16, nv: 12 }));
            put("", "gloss", ell([x * 7.2, 3, -0.6], [2.7, 3.2, 4], c, { nu: 16, nv: 12, F: turned(WORLD, [0, x * 24, x * -12]) })); put("", "gloss", tube([[x * 5.2, 5.2, 3.6], [x * 5.9, 2.4, 5], [x * 5.2, 0.9, 5]], 1.15, c, { nu: 10, nv: 8 })); for (const k of [-1, 0, 1]) put("", "gloss", ell([x * (5 + 0.2 * k) + k * 1.4, 0.6, 5.6 + (k ? 0 : 0.7)], [0.9, 0.7, 1.6], c, { nu: 8, nv: 6 }));
        }
        eyes(put, 4.7, 13.5, 4.9, 1.45, 8); smile(put, 4, 8, 7.2, 0.34); cheeks(put, 6.2, 7.6, 5.7, 0.9);
        return { hop: 1 };
    },
    "pe-pup"(put) {
        const c = rgb("#E8B77A"), d = rgb("#8A5A34"), l = rgb("#FFF1DC");
        put("", "felt", ell([0, 12.4, 0.4], [7.4, 6.6, 6.4], (u, v, q) => tint(c, d, 0.75 * smooth((1 - Math.hypot((q[0] - 3.5) / 3.3, (q[1] - 14) / 3.4)) * 5) * (q[2] > 0 ? 1 : 0)), { nu: 44, nv: 30 }));
        put("", "felt", ell([0, 4.4, -0.8], [4.9, 5, 4.8], c, { nu: 22, nv: 16 })); put("", "felt", ell([0, 4.6, 1.6], [3.2, 3.9, 3], l, { nu: 16, nv: 12 })); put("", "felt", ell([0, 10.2, 5.6], [3.7, 2.7, 2.8], l, { nu: 20, nv: 14 })); put("", "gloss", ell([0, 11.8, 8], [1.5, 1.1, 0.9], INK, { nu: 14, nv: 10 }));
        put("", "skin", ell([0, 7.9, 7.2], [1.15, 1.7, 0.45], rgb("#FF7FA0"), { nu: 12, nv: 8, F: turned(WORLD, [14, 0, 0]) })); smile(put, 1.7, 9.4, 8.25, 0.26);
        for (const x of [1, -1]) { put(x > 0 ? "el" : "er", "felt", ell([x * 7.5, 11.6, 0.4], [1.6, 5, 3], d, { nu: 16, nv: 14, F: turned(WORLD, [0, 0, x * 10]) })); put("", "felt", ell([x * 2.8, 0.9, 2.8], [1.8, 1.2, 2.4], l, { nu: 12, nv: 8 })); }
        eyes(put, 3.2, 13.6, 5.7, 1.6, 20); put("", "gloss", ring([0, 7.2, -0.2], turned(WORLD, [8, 0, 0]), 4.6, 0.75, rgb("#E0475B"), { nv: 28, nu: 8 })); put("", "metal", ell([0, 6, 5], [1.2, 1.2, 0.5], GOLD, { nu: 12, nv: 8 }));
        put("tail", "felt", tube([[0, 4, -5], [0.6, 6.6, -7.4], [0.4, 9.6, -7]], (t) => 1.4 - 0.5 * t, (u, v) => (v > 0.7 ? l : c), { nu: 10, nv: 10 }));
        return { tail: { o: [0, 4, -5], f: (t) => [0, 0, 26 * Math.sin(t * 11)] }, el: { o: [6.6, 15.6, 0], f: (t) => [0, 0, 5 + 5 * Math.sin(t * 2.2)] }, er: { o: [-6.6, 15.6, 0], f: (t) => [0, 0, -5 - 5 * Math.sin(t * 2.2 + 0.4)] } };
    },
    "pe-bunny"(put) {
        const c = rgb("#F5F1FB"), s = rgb("#CFC6E4"), p = rgb("#FFB3C7");
        put("", "felt", ell([0, 10.6, 0.8], [6.4, 5.7, 5.6], fade(s, c, 4, 10), { nu: 28, nv: 20 })); put("", "felt", ell([0, 4.2, -0.8], [5.6, 4.8, 5], fade(s, c, 0, 6), { nu: 24, nv: 16 })); put("", "felt", ell([0, 4, -6], [2.2, 2.2, 2.2], WHITE, { nu: 16, nv: 12, warp: (d, q) => mul(q, 1 + 0.06 * Math.sin(d[0] * 17) * Math.sin(d[1] * 15 + d[2] * 13)) }));
        for (const x of [1, -1]) { const e = x > 0 ? "el" : "er"; put(e, "felt", ell([x * 2.8, 19.6, -0.4], [1.8, 5.8, 1.2], c, { nu: 16, nv: 16, F: turned(WORLD, [0, 0, x * -10]) })); put(e, "skin", ell([x * 2.85, 19.4, 0.45], [1.05, 4.5, 0.6], p, { nu: 12, nv: 12, F: turned(WORLD, [0, 0, x * -10]) })); put("", "felt", ell([x * 3, 0.9, 2.6], [1.8, 1.2, 3], c, { nu: 12, nv: 8 })); put("", "felt", ell([x * 1.15, 8.9, 6], [1.45, 1.1, 1], WHITE, { nu: 12, nv: 8 })); }
        eyes(put, 2.8, 11.2, 5.7, 1.5, 18); put("", "skin", ell([0, 9.8, 6.8], [0.8, 0.55, 0.5], rgb("#FF7FA0"), { nu: 10, nv: 6 })); cheeks(put, 4.6, 9, 5, 0.9);
        return { el: { o: [2.2, 15, 0], f: (t) => [5 * Math.sin(t * 2), 0, -4 * Math.max(0, Math.sin(t * 1.4))] }, er: { o: [-2.2, 15, 0], f: (t) => [5 * Math.sin(t * 2 + 0.6), 0, 14 * Math.max(0, Math.sin(t * 0.9))] }, hop: 1 };
    },
    "pe-penguin"(put) {
        const c = rgb("#3F5C96"), w = rgb("#F7F9FF"), r = rgb("#E0475B");
        put("", "felt", ell([0, 9.6, 0], [7.2, 9.7, 6.4], fade(dark(c, 0.75), c, 0, 14), { nu: 30, nv: 24 })); put("", "felt", ell([0, 6.6, 1.7], [5.6, 6.6, 5.2], w, { nu: 24, nv: 18 }));
        for (const x of [1, -1]) { put("", "felt", ell([x * 2.4, 13.2, 3.6], [3.1, 3.5, 2.6], w, { nu: 18, nv: 14 })); put(x > 0 ? "wl" : "wr", "felt", ell([x * 7.6, 7.6, 0.4], [1.3, 5.2, 2.6], c, { nu: 14, nv: 14, F: turned(WORLD, [0, 0, x * 14]) })); put("", "gloss", ell([x * 2.7, 0.5, 3], [2.1, 0.8, 2.9], GOLD, { nu: 14, nv: 8 })); }
        eyes(put, 2.6, 13.7, 5.8, 1.5, 14); put("", "gloss", lathe([0, 11.9, 5.8], [[1.5, 0], [1, 1.2], [0, 2.4]], GOLD, { nu: 12, soft: 2, F: frameOf([0, -0.2, 1], [0, 1, 0]), rz: 0.6 })); cheeks(put, 4.4, 11.5, 5, 0.9);
        put("", "felt", ring([0, 9, 0.2], turned(WORLD, [6, 0, 0]), 6.9, 1.25, (u, v) => (Math.sin(v * TAU * 14) > 0.4 ? light(r, 0.6) : r), { nv: 84, nu: 9, rz: 0.92 })); put("scarf", "felt", ell([3.2, 6, 6.4], [1.35, 3.4, 0.8], (u, v) => (Math.sin(v * 22) > 0.4 ? light(r, 0.6) : r), { nu: 12, nv: 24, e: 0.6, F: turned(WORLD, [6, 20, 10]) }));
        return { wl: { o: [6.6, 11.6, 0], f: (t) => [0, 0, 14 + 14 * Math.sin(t * 5)] }, wr: { o: [-6.6, 11.6, 0], f: (t) => [0, 0, -14 - 14 * Math.sin(t * 5)] }, scarf: { o: [2.8, 8.8, 6.4], f: (t) => [4 * Math.sin(t * 2), 0, 5 * Math.sin(t * 2.6)] }, sway: 1 };
    },
    "pe-octo"(put) {
        const c = rgb("#EE6DAC"), l = rgb("#FFC1DF"), spots = [[-0.55, 0.6, 0.58, 0.2], [0.6, 0.5, 0.6, 0.16], [0.2, 0.88, 0.42, 0.14], [-0.8, 0.5, -0.3, 0.2], [0.5, 0.7, -0.5, 0.22]].map(([x, y, z, r]) => [unit([x, y, z]), r]), move = { };
        put("", "gloss", ell([0, 12, 0], [8, 7.8, 7.4], (u, v, q) => { const d = unit([q[0] / 8, (q[1] - 12) / 7.8, q[2] / 7.4]); let k = 0; spots.forEach(([s, r]) => { k = Math.max(k, smooth((r - Math.acos(clamp(G.dot(d, s), -1, 1))) * 14 + 0.5)); }); return tint(tint(dark(c, 0.72), c, smooth((q[1] - 4) / 6)), l, k); }, { nu: 48, nv: 34 }));
        for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8, n = "t" + i, x = Math.sin(a), z = Math.cos(a); put(n, "gloss", tube([[x * 4.4, 7.6, z * 4.2], [x * 6.4, 3.4, z * 6.2], [x * 7.6, 0.9, z * 7.4], [x * 9.8, 1.2, z * 9.4], [x * 10, 3.2, z * 9.6]], (t) => 1.95 * (1 - 0.62 * t), (u, v) => tint(c, dark(c, 0.8), v * 0.6), { nu: 9, nv: 16 })); move[n] = { o: [x * 4.4, 7.6, z * 4.2], f: (t) => [7 * Math.sin(t * 3 + i * 1.7) * z, 0, -7 * Math.sin(t * 3 + i * 1.7) * x] }; }
        eyes(put, 3.2, 11.6, 6.6, 1.75, 18); smile(put, 1.6, 8.9, 7.1); cheeks(put, 5.4, 9.4, 5.6, 1);
        return move;
    },
    "pe-fox"(put) {
        const c = rgb("#F07A2E"), l = rgb("#FFF4E6"), d = rgb("#3A2316");
        put("", "felt", ell([0, 12.4, 0.2], [7.6, 6.2, 6.2], (u, v, q) => { const x = Math.abs(q[0]), k = smooth(((12.4 - q[1]) + (x - 2.4) * 0.75) * 1.3) * smooth((q[2] - 0.6) * 0.9); return tint(c, l, k); }, { nu: 50, nv: 34, warp: (e, q) => [q[0] * (1 + 0.1 * Math.max(0, -e[1] * 0.4 + 0.2)), q[1], q[2]] })); put("", "felt", ell([0, 10.4, 5.9], [2.5, 1.9, 2.6], l, { nu: 18, nv: 12 })); put("", "gloss", ell([0, 11.2, 8.3], [1.05, 0.8, 0.75], INK, { nu: 12, nv: 8 }));
        put("", "felt", ell([0, 4.4, -0.8], [4.8, 5, 4.6], c, { nu: 20, nv: 16 })); put("", "felt", ell([0, 5.2, 1.6], [3, 3.9, 2.9], l, { nu: 16, nv: 12 }));
        for (const x of [1, -1]) { const F = frameOf([x * 0.42, 1, 0], [x * 0.24, 0, 1]), o = [x * 4.9, 16, -0.2]; put("", "felt", lathe(o, [[3, -1], [2.2, 2], [0.2, 6]], (u, v) => (v > 0.66 ? d : c), { nu: 14, soft: 3, F, rz: 0.55 })); put("", "felt", lathe(at(o, F, 0, 0.3, 0.8), [[1.8, -0.6], [1.2, 1.5], [0.1, 3.8]], l, { nu: 12, soft: 2, F, rz: 0.5 })); put("", "felt", ell([x * 2.6, 0.9, 2.8], [1.6, 1.2, 2.2], d, { nu: 12, nv: 8 })); }
        eyes(put, 3.3, 13, 5.9, 1.5, 20); smile(put, 1.3, 9, 7.7, 0.24);
        put("tail", "felt", tube([[0, 2.6, -4], [4.6, 2.6, -7.4], [8.8, 6.6, -7.6], [9.8, 12.4, -6.4], [8.6, 16.6, -5.6]], (t) => 0.9 + 3.1 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02)), 0.8), (u, v) => tint(c, l, smooth((v - 0.66 + 0.03 * Math.sin(u * TAU * 5)) * 14)), { nu: 18, nv: 24 }));
        return { tail: { o: [0, 2.6, -4], f: (t) => [0, 6 * Math.sin(t * 2.2), 9 * Math.sin(t * 2.2 + 0.8)] } };
    },
};

const EXTRAS = {
    "ex-halo"(put) { put("", "glow", ring([0, 0, 0], WORLD, 13, 1.5, (u, v) => tint(rgb("#FFE27A"), rgb("#FFFBE6"), 0.5 + 0.5 * Math.cos(TAU * v * 2)), { nv: 48, nu: 12 })); return {}; },
    "ex-crown"(put) {
        const N = 6, dk = dark(GOLD, 0.45), top = (a) => 7 + 7.5 * Math.pow(Math.abs(Math.cos(a * N / 2)), 1.5);
        put("", "metal", surf(108, 12, (u, v) => { const a = TAU * (u - 0.5), k = v < 0.5 ? v * 2 : 2 - 2 * v, r = 9.6 + 2.8 * k * k + (v < 0.5 ? 0.55 : -0.55); return [r * Math.sin(a), mixN(0, top(a), k), r * Math.cos(a)]; }, (u, v) => (v < 0.5 ? tint(GOLD, rgb("#FFE28A"), v * 1.8) : dk), { flip: false })); put("", "metal", ring([0, 0.6, 0], WORLD, 10.4, 1.3, GOLD, { nv: 48 })); put("", "metal", ring([0, 4, 0], WORLD, 10.6, 0.5, rgb("#FFDF80"), { nv: 48, nu: 7 })); put("", "felt", ell([0, 3.4, 0], [9.6, 5, 9.6], rgb("#A3223F"), { nu: 26, nv: 16 }));
        put("", "metal", ell([0, 10, 0], [1.9, 1.9, 1.9], GOLD, { nu: 14, nv: 10 }));
        for (let i = 0; i < N; i++) { const a = (TAU * i) / N, F = frameOf([0, 1, 0], [Math.sin(a), 0, Math.cos(a)]); put("", "metal", ell([12.6 * Math.sin(a), 15.4, 12.6 * Math.cos(a)], [1.45, 1.45, 1.45], rgb("#FFDF80"), { nu: 12, nv: 8 })); put("", "gem", ell([11.4 * Math.sin(a), 6.6, 11.4 * Math.cos(a)], [1.7, 2.2, 0.9], rgb(["#E0344F", "#2F9BE8", "#2FB574"][i % 3]), { nu: 8, nv: 4, F })); }
        return {};
    },
    "ex-balloon"(put) {   // held at 0, 0, 0
        put("b", "gloss", lathe([0, 40, 0], [[0, 0], [1.3, 0.2], [0.7, 1.5], [3.6, 5], [8.2, 11.4], [9.9, 17.6], [8.7, 23.4], [5, 27], [0, 28.2]], (u, v) => tint(rgb("#C41F44"), rgb("#FF4F6E"), smooth(v * 1.3)), { nu: 32, soft: 4 })); put("b", "glow", ell([-3.9, 60.5, 7], [1.5, 3, 0.4], [1, 0.86, 0.9], { nu: 12, nv: 8, F: turned(WORLD, [-16, -30, -18]) }));
        put("b", "cloth", tube([[0, -3, 0], [1, 9, 0.6], [-0.9, 22, -0.4], [0.6, 33, 0.3], [0, 40.4, 0]], 0.28, rgb("#F1F4FB"), { nu: 6, nv: 30 }));
        return { b: { o: [0, 0, 0], f: (t) => [3 * Math.sin(t * 1.3), 0, 3 + 4 * Math.sin(t * 1.7)] } };
    },
    "ex-trophy"(put) {
        const d = dark(GOLD, 0.6);
        put("", "metal", lathe([0, -3, 0], [[2.6, 0], [2.6, 0.5], [1, 1.6], [0.9, 4], [2, 5.4], [5, 8.4], [6.2, 13], [6.6, 14.2], [6, 14.4], [5.4, 12.4], [4, 9.4], [0, 8]], (u, v) => (v > 0.76 ? d : tint(d, GOLD, smooth(v * 4))), { nu: 30, soft: 3 }));
        for (const x of [1, -1]) put("", "metal", tube([[x * 5.6, 9.6, 0], [x * 9.4, 10.2, 0], [x * 9, 5.6, 0], [x * 4, 4, 0]], 0.62, GOLD, { nu: 8, nv: 20 }));
        put("", "gloss", ell([0, -5, 0], [4, 2.2, 4], rgb("#5A3A24"), { nu: 24, nv: 8, e: 0.4, ey: 0.3 })); put("", "metal", ell([0, -5, 3.9], [1.9, 0.9, 0.3], GOLD, { nu: 12, nv: 6, e: 0.4 }));
        put("", "gloss", plate([0, 7, 5.6], turned(WORLD, [-16, 0, 0]), roundPts(starPts(2.6, 0.48), 0.12, 2), 0.9, rgb("#FFFBEA"), { bevel: 0.2 }));
        return {};
    },
};
export const has3d = (id) => !!(PETS[id] || EXTRAS[id]);

/** Build a pet or an extra: { root, tick(t) }. */
export function makeThing(T, mat, id) {
    const make = PETS[id] || EXTRAS[id]; if (!make) return null;
    const root = new T.Group(), parts = {}, own = [], put = (n, k, g) => { const p = (parts[n] = parts[n] || {}); (p[k] = p[k] || []).push(g); }, moves = make(put) || {};
    const live = [], SOFT = { glass: 1, glow: 1 };
    for (const n in parts) {
        const g = new T.Group(), mv = moves[n], o = mv ? mv.o : [0, 0, 0]; g.matrixAutoUpdate = false; setFrame(g, o, WORLD); root.add(g);
        for (const k in parts[n]) { const b = geo(T, place(merge(parts[n][k]), mul(o, -1))), m = new T.Mesh(b, mat(k)); own.push(b); m.castShadow = m.receiveShadow = !SOFT[k]; m.frustumCulled = false; g.add(m); }
        if (mv) live.push([g, mv, o]); else if (n === "eye") live.push([g, { blink: 1 }, o]);
        if (n === "eye") g.userData = { eye: true };
    }
    const eyeY = moves.eyeY;
    void eyeY;
    return {
        root, moves,
        tick(t) {
            live.forEach(([g, mv, o]) => {
                if (g.userData && g.userData.eye) { const ph = (t + 1.3) % 4.1, shut = ph < 0.14 ? 0.12 : 1, c = blinkAt(g); setFrame(g, [0, (c * (1 - shut)) + (mv.y ? mv.y(t) : 0), 0], [[1, 0, 0], [0, shut, 0], [0, 0, 1]]); return; }
                const F = mv.f ? turned(WORLD, mv.f(t)) : WORLD; if (mv.s) { const s = mv.s(t); setFrame(g, o, [[s[0], 0, 0], [0, s[1], 0], [0, 0, s[2]]]); } else setFrame(g, o, F, mv.k ? mv.k(t) : 1);
            });
        },
        dispose() { own.forEach((x) => x.dispose()); if (root.parent) root.parent.remove(root); },
    };
}
/** The height of a pet's eyes, so a blink closes them where they are. */
function blinkAt(g) { if (g.userData.y == null) { const m = g.children[0]; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; g.userData.y = (b.min.y + b.max.y) / 2; } return g.userData.y; }

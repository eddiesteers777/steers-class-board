/* ==========================================
   Anchor Board — the Art Studio: the brushes (Dec 27 2026, made again the same day on Eddie's ask).
   Every brush is meant to behave like the thing it is named for, and each kind is made its own way:
     dry      (pencil, charcoal, crayon, chalk) lays down solid color, and then the PAPER takes some of it back: the grain belongs to the paper, so two lines over each other show the same bumps
     ribbon   (oil, thick paint, dry brush, marker, rainbow) is one long picture of bristle marks laid along the line, turning with it, ragged where the brush lands and lifts, and running dry
     wash     (watercolor) is a wet shape: thin in the middle, darker where it dries at the edge, with the color settling in pools and in the paper
     smear    (blender, knife) carries what it picks up along with it
     stamps   (glitter, grass, leaves, clouds ...) scatter small drawings
   A Stroke takes the pen's points, bends them into curves and hands small pieces to the brush. Every mirror copy of a piece uses the same random numbers, so the copies match. Nothing here reads pixels back
   while you draw: that is what makes a slow Chromebook stutter.
   A line is drawn on a clear "wet" sheet and put on its layer when the pen lifts, so it is one even strength where it crosses itself. Blender, Knife and Eraser work on the layer itself (direct).
========================================== */
import { hexRgb, rgbHex, rgbHsv, hsvRgb, clamp } from "./artColor.js?v=1";
import { rng, apply, tileNoise } from "./artPixels.js?v=1";

const TAU = Math.PI * 2;
export const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const made = {}, once = (key, fn) => made[key] || (made[key] = fn());
const tip = (n, draw) => { const c = canvas(n, n); draw(c.getContext("2d"), n); return c; };

/* ---------- tips: white, made once; a tinted copy is kept for each color ---------- */
/** A round tip, solid out to `hard` (0-1) of its radius and gone at the edge. */
const roundTip = (hard) => once("round" + hard, () => tip(64, (g) => { const r = g.createRadialGradient(32, 32, 32 * hard, 32, 32, 32); for (let i = 0; i <= 6; i++) { const t = i / 6; r.addColorStop(t, "rgba(255,255,255," + (1 - t * t * (3 - 2 * t)).toFixed(3) + ")"); } g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
/** Lumpy round tips (a worn crayon or a broken end of chalk). */
const lumpTips = () => once("lump", () => [1, 2, 3, 4].map((s) => tip(72, (g) => { const r = rng(s * 7), n = 11, d = Array.from({ length: n }, () => 25 + r() * 10); g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = d[i % n], q = d[(i + 1) % n], x = 36 + Math.cos(a) * p, y = 36 + Math.sin(a) * p, x2 = 36 + Math.cos(b) * q, y2 = 36 + Math.sin(b) * q; if (!i) g.moveTo((x + x2) / 2, (y + y2) / 2); else g.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2); } g.fill(); })));
/** One puff of cloud: billows with a soft edge, worked out dot by dot once. */
const puffTips = () => once("puff", () => [1, 2, 3].map((q) => { const n = 128, c = canvas(n, n), g = c.getContext("2d"), im = g.createImageData(n, n), a = tileNoise(n, 32, q * 3), b = tileNoise(n, 16, q * 5), e = tileNoise(n, 8, q * 7); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, d = Math.hypot(x - 64, y - 64) / 64, v = clamp((a[k] * 0.5 + b[k] * 0.32 + e[k] * 0.18 - 0.5) * 0.9 + (0.86 - d) * 1.5, 0, 1); im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = 255; im.data[k * 4 + 3] = v * v * (3 - 2 * v) * 255; } g.putImageData(im, 0, 0); return c; }));
const starTip = () => once("star", () => tip(64, (g) => { g.drawImage(roundTip(0), 14, 14, 36, 36); g.fillStyle = "#fff"; for (const [R, k] of [[32, 2.2], [17, 1.6]]) { g.save(); g.translate(32, 32); if (R < 20) g.rotate(Math.PI / 4); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 4; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(b) * k * 1.4, Math.sin(b) * k * 1.4); } g.closePath(); g.fill(); g.restore(); } }));
/** A leaf lying along +x from 0: its body, then the lines in it. */
const leafTips = () => once("leaf", () => [0, 1, 2].map((k) => { const c = canvas(96, 56), g = c.getContext("2d"), f = [15, 21, 25][k]; g.fillStyle = "#fff"; g.beginPath(); g.moveTo(2, 28); g.bezierCurveTo(22, 28 - f * 1.3, 58, 28 - f, 94, 28); g.bezierCurveTo(58, 28 + f, 22, 28 + f * 1.3, 2, 28); g.fill(); return c; }));
const leafVeins = () => once("veins", () => { const c = canvas(96, 56), g = c.getContext("2d"); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 28); g.lineTo(88, 28); g.stroke(); g.lineWidth = 1.1; g.beginPath(); for (const x of [18, 32, 46, 60]) for (const s of [-1, 1]) { g.moveTo(x, 28); g.lineTo(x + 13, 28 + s * (12 - x * 0.07)); } g.stroke(); return c; });
const tinted = new Map();
export function tint(src, color) {
    let m = tinted.get(src); if (!m) tinted.set(src, m = new Map()); let c = m.get(color);
    if (!c) { c = canvas(src.width, src.height); const g = c.getContext("2d"); g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); if (m.size > 30) m.clear(); m.set(color, c); }
    return c;
}
/** Lighter or darker (dv), a little round the wheel (dh degrees). White and black move too. */
const shade = (hex, dv, dh = 0) => { const [h, s, v] = rgbHsv(hexRgb(hex)); return rgbHex(hsvRgb((h + dh + 360) % 360, clamp(dv > 0 ? s * (1 - dv * 1.1) : s * (1 - dv * 0.25), 0, 1), clamp(v + dv, 0, 1))); };
const toward = (a, b, t) => { const p = hexRgb(a), q = hexRgb(b); return rgbHex(p.map((x, i) => x + (q[i] - x) * t)); };

/* ---------- drawing one piece in every copy ---------- */
const stamp = (S, img, x, y, d, alpha, turn, ctx) => { S.each((g) => { g.globalAlpha = alpha; if (turn) { g.translate(x, y); g.rotate(turn); g.drawImage(img, -d / 2, -d / 2, d, d); } else g.drawImage(img, x - d / 2, y - d / 2, d, d); }, ctx); S.mark(x, y, d * (turn ? 0.71 : 0.5) + 1); };
const dot = (S, x, y, r, color, alpha = 1) => { S.each((g) => { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }); S.mark(x, y, r + 1); };
const line = (S, a, b, w, color, alpha = 1, ctx) => { S.each((g) => { g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }, ctx); S.mark(a.x, a.y, w + 2); S.mark(b.x, b.y, w + 2); };
/** Hills and dips along a line, the same for the same seed: 0 to 1. */
const wave = (seed, at) => { const i = Math.floor(at), f = at - i, h = (n) => { const x = Math.sin(n * 127.1 + seed * 0.0311) * 43758.5453; return x - Math.floor(x); }, t = f * f * (3 - 2 * f); return h(i) * (1 - t) + h(i + 1) * t; };

/* ---------- ribbon: bristle marks laid along the line ---------- */
const BOW = ["#e5484d", "#f08a1c", "#f7cb3a", "#57b04f", "#2ba3d4", "#4a5fd0", "#8e44ad"].map(hexRgb);
const RL = 384, RN = 80, DRY = 18;
/** The picture of the marks, in DRY steps from a full brush to a nearly empty one, for one color and one kind. It joins up end to end. Row by row across the brush, column by column along the line. */
const ribbons = new Map();
function ribbon(kind, color, flip) {
    const key = kind + color + (flip ? "~" : ""), had = ribbons.get(key); if (had) return had;
    const base = hexRgb(color), light = rgbHsv(base)[2] * (1 - rgbHsv(base)[1] * 0.4), hair = new Float32Array(RN), r = rng(kind === "thick" ? 21 : 9), long = tileNoise(RL, 96, 5), mid = tileNoise(RL, 24, 6), fine = tileNoise(RL, 8, 7);
    { let a = 0.5, b = 0.5; for (let i = 0; i < RN; i++) { if (i % 9 === 0) a = r(); if (i % 3 === 0) b = r(); hair[i] = a * 0.34 + b * 0.36 + r() * 0.3; } }
    const at = (N, u, v, k) => N[((v * k) % RL | 0) * RL + u];   // squeezed across, so a hill in the noise becomes a streak
    const high = (u, v) => (v = clamp(v, 0, RN - 1), hair[v]) * 0.6 + at(long, u, v, 31) * 0.28 + at(mid, u, v, 47) * 0.12 + (kind === "thick" ? Math.pow(Math.abs(v / (RN - 1) * 2 - 1), 6) * 0.42 : 0);   // thick paint squeezes out to a ridge at each side
    const steps = kind === "marker" || kind === "rainbow" ? 1 : DRY, sheets = [], make = (dry) => {
        const c = canvas(RL, RN), g = c.getContext("2d"), im = g.createImageData(RL, RN), d = im.data;
        for (let v = 0; v < RN; v++) for (let u = 0; u < RL; u++) {
            const i = (v * RL + u) * 4, e = Math.abs(v / (RN - 1) * 2 - 1), h = high(u, v); let rgb = base, k = 0, a = 1;
            if (kind === "marker") { k = (hair[v] - 0.5) * 0.05 - (e > 0.86 ? 0.07 : 0); a = 1 - clamp((e - 0.95) / 0.05, 0, 1) * 0.6; }
            else if (kind === "rainbow") { const q = v / RN * (BOW.length - 1), n = q | 0, t = clamp((q - n - 0.3) / 0.4, 0, 1); rgb = BOW[n].map((x, j) => x + (BOW[n + 1][j] - x) * t); k = (h - 0.5) * 0.24; a = e > 0.94 ? clamp((1 - e) / 0.06, 0, 1) * (0.4 + hair[v]) : 1; }
            else {
                const wear = at(long, u, v, 53) * 0.45 + hair[v] * 0.4 + at(fine, u, v, 61) * 0.15, need = dry / (DRY - 1) * 0.72 + 0.1 + e * e * e * 0.16;
                a = clamp((wear - need) / 0.07 + 0.5, 0, 1); if (!dry && e < 0.8) a = 1;
                if (kind === "thick") { const s = (high(u, v + 1) - high(u, v - 1)) * (flip ? -1 : 1) + (high((u + 2) % RL, v) - h) * 0.7; k = clamp(s * 0.95, -0.36, 0.42) + (h - 0.5) * 0.12; }
                else k = (h - 0.5) * 0.42;
            }
            for (let j = 0; j < 3; j++) d[i + j] = k > 0 ? rgb[j] + (255 - rgb[j]) * k * (light > 0.9 ? 0.5 : 1) : rgb[j] * (1 + k * (light > 0.9 ? 0.62 : 1)); d[i + 3] = a * 255;
        }
        g.putImageData(im, 0, 0); return c;
    }, out = (dry) => { const i = clamp(Math.floor(dry), 0, steps - 1); return sheets[i] || (sheets[i] = make(i)); };   // each made when it is first needed
    if (ribbons.size > 16) ribbons.clear(); ribbons.set(key, out); return out;
}
/** Where each hair first touches (and last leaves): a ragged end, solid to the right. */
const capMask = () => once("cap", () => { const c = canvas(64, RN), g = c.getContext("2d"), r = rng(77); let a = 0; g.fillStyle = "#000"; for (let v = 0; v < RN; v++) { if (v % 5 === 0) a = r(); const e = v / (RN - 1) * 2 - 1, from = 6 + (a * 0.6 + r() * 0.4) * 34 + e * e * 18; g.globalAlpha = 1; g.fillRect(from, v, 64 - from, 1); g.globalAlpha = 0.5; g.fillRect(from - 5, v, 5, 1); } return c; });
function lay(S, tex, u, len, x, y, turn, w, along) { S.each((g) => { g.translate(x, y); g.rotate(turn); g.globalAlpha = 1; g.drawImage(tex, u, 0, len, RN, along[0], -w / 2, along[1], w); }); S.mark(x, y, w * 0.6 + Math.abs(along[1]) + Math.abs(along[0]) + 2); }
/** The ragged end cut out of the marks at u, turned round for the way out. */
function cap(tex, u, out) { const c = canvas(64, RN), g = c.getContext("2d"); g.drawImage(tex, u, 0, 64, RN, 0, 0, 64, RN); g.globalCompositeOperation = "destination-in"; if (out) { g.translate(64, 0); g.scale(-1, 1); } g.drawImage(capMask(), 0, 0); return c; }
function lays(S, a, b, kind, from, long, neat) {
    const d = Math.hypot(b.x - a.x, b.y - a.y); if (d < 0.05) return; const want = Math.atan2(b.y - a.y, b.x - a.x);
    let fan = 0; if (S.turn == null) { S.turn = want; S.run = 0; } else { const q = Math.atan2(Math.sin(want - S.turn), Math.cos(want - S.turn)) * clamp(d / (S.size * 0.32), 0.08, 1); S.turn += q; fan = Math.min(Math.abs(q) * S.size * 0.3, S.size * 0.12); }   // the brush swings round, it doesn't jump
    const k = RN / S.size * 0.6, step = clamp(S.size * 0.05, 1.2, 3.5), flip = kind === "thick" && Math.cos(S.turn) < 0, tex = ribbon(kind, S.color, flip), size = Math.min(64 / k, S.size * 0.7);
    S.walk(a, b, step, (p) => {
        const t = tex(from + S.run / long * DRY + (neat ? 0 : (wave(S.seed, S.run / (S.size * 2)) - 0.5) * 2)), u = (S.run * k) % (RL - 70);
        if (!S.landed) { S.landed = true; if (!neat) lay(S, cap(t, u, false), 0, 64, p.x, p.y, S.turn, p.w, [-size * 0.7, size]); }
        lay(S, t, u, Math.max(1, (step + fan) * 2 * k), p.x, p.y, S.turn, p.w, [-fan, step * 1.8 + fan * 2]); S.run += step; S.end = { x: p.x, y: p.y, w: p.w, t, u, size };
    });
}
const lifts = (S) => { const e = S.end; if (e) lay(S, cap(e.t, e.u, true), 0, 64, e.x, e.y, S.turn, e.w, [0, e.size]); };

/* ---------- what happens to a line before it is shown (cook) ----------
   D is the painting (js/artDoc.js): D.fx what is shown, D.wet and D.mask what was drawn, D.pattern(name) the paper, D.spare(n, w, h) a scrap sheet. r: the changed rectangle; it may be grown by the brush's pad first. */
/** Dry media: the paper takes color back, and what is left is laid down harder. */
const tooth = (kind, k, again = 1) => (D, S, r) => {
    const f = D.fx.getContext("2d"); f.clearRect(...r); D.put(f, D.wet, r); f.globalCompositeOperation = "destination-out"; f.globalAlpha = k(S.extra); f.fillStyle = D.pattern(kind); f.fillRect(...r); f.globalAlpha = 1; f.globalCompositeOperation = "source-over";
    for (let i = 0; i < again; i++) f.drawImage(D.fx, ...r, ...r);
};
function wash(D, S, r, last) {
    const [x, y, w, h] = r, f = D.fx.getContext("2d"), water = S.extra, d = clamp(S.size * 0.045, 1.2, 4), big = w * h > 260000 && !last;   // a mandala changes the whole picture at once: its edges dry when the pen lifts
    f.clearRect(...r); D.put(f, D.wet, r);
    const paint = (e, color, alpha) => {   // the wet shape, less the same shape pulled in by e
        const c = D.spare(0, w, h), g = c.getContext("2d"); g.globalCompositeOperation = "copy"; g.globalAlpha = 1; g.drawImage(D.mask, x, y, w, h, 0, 0, w, h);
        if (e) { const q = D.spare(1, w, h), o = q.getContext("2d"); o.globalCompositeOperation = "copy"; o.drawImage(D.mask, x, y, w, h, 0, 0, w, h); o.globalCompositeOperation = "destination-in"; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; o.drawImage(D.mask, x + Math.cos(a) * e, y + Math.sin(a) * e, w, h, 0, 0, w, h); } g.globalCompositeOperation = "destination-out"; g.drawImage(q, 0, 0, w, h, 0, 0, w, h); }
        g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, w, h); f.globalAlpha = alpha; f.drawImage(c, 0, 0, w, h, x, y, w, h); f.globalAlpha = 1;
    };
    paint(0, S.color, 0.66 - water * 0.36);
    if (!big) { const dark = shade(S.color, -0.2); paint(d * 3.2, S.color, 0.16); paint(d * 1.7, dark, 0.14); paint(d * 0.8, dark, 0.3 + water * 0.12); }
    f.globalCompositeOperation = "destination-out"; f.fillStyle = D.pattern("pool"); f.globalAlpha = 0.34 + water * 0.3; f.fillRect(...r); f.fillStyle = D.pattern("settle"); f.globalAlpha = 0.3; f.fillRect(...r); f.globalAlpha = 1; f.globalCompositeOperation = "source-over";
}
/** Neon: the tube, and its light, which is the tube made very small and brought back up a step at a time, so it is soft and costs next to nothing. */
function shine(D, S, r) {
    const [x, y, w, h] = r, f = D.fx.getContext("2d"), to = (n, k, src, sk) => { const c = D.spare(n, Math.ceil(w / k), Math.ceil(h / k)), g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "copy"; g.globalAlpha = 1; if (sk) g.drawImage(src, 0, 0, w / sk, h / sk, 0, 0, w / k, h / k); else g.drawImage(src, x, y, w, h, 0, 0, w / k, h / k); return c; };
    f.clearRect(...r); let c = to(2, 4, D.wet); c = to(3, 8, c, 4); const near = to(4, 4, c, 8); c = to(5, 16, c, 8); c = to(6, 32, c, 16); c = to(7, 16, c, 32); c = to(8, 8, c, 16); c = to(9, 4, c, 8);
    f.globalAlpha = 0.45 + S.extra * 0.55; for (let i = 0; i < 2; i++) f.drawImage(c, 0, 0, w / 4, h / 4, x, y, w, h); f.globalAlpha = 0.35 + S.extra * 0.4; f.drawImage(near, 0, 0, w / 4, h / 4, x, y, w, h);
    f.globalAlpha = 1; D.put(f, D.wet, r); D.put(f, D.mask, r);
}
/** Clouds: their shadows under their light, however they were drawn. */
const over = (D, S, r) => { const f = D.fx.getContext("2d"); f.clearRect(...r); D.put(f, D.wet, r); D.put(f, D.mask, r); };

/* ---------- blender and knife: a pad for each copy that picks paint up and puts it down ---------- */
function smear(S, a, b, knife) {
    const s = Math.max(4, Math.round(S.size)), h = s / 2, soft = roundTip(knife ? 0.8 : 0.25), pads = S.pads || (S.pads = S.syms.map(() => canvas(s, s))), cut = S.cut || (S.cut = canvas(s, s)), cg = cut.getContext("2d");
    S.walk(a, b, Math.max(1.5, s * (knife ? 0.05 : 0.08)), (p) => {
        S.syms.forEach((m, i) => {
            const [x, y] = apply(m, p.x, p.y), px = Math.round(x - h), py = Math.round(y - h), g = S.g, pg = pads[i].getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over";
            if (S.held) {
                cg.globalCompositeOperation = "copy"; cg.globalAlpha = 1; cg.setTransform(1, 0, 0, 1, 0, 0); cg.drawImage(pads[i], 0, 0); cg.globalCompositeOperation = "destination-in";
                if (knife) { const [qx, qy] = apply(m, S.held.x, S.held.y); cg.translate(h, h); cg.rotate(Math.atan2(y - qy, x - qx)); cg.fillRect(-s * 0.09, -h * 0.94, s * 0.18, s * 0.94); } else cg.drawImage(soft, 0, 0, s, s);
                g.globalAlpha = knife ? 0.96 : 0.2 + S.extra * 0.6; g.drawImage(cut, px, py);
            }
            pg.globalCompositeOperation = S.held ? "source-over" : "copy"; pg.globalAlpha = S.held ? (knife ? 0.12 : 0.5 - S.extra * 0.38) : 1; pg.drawImage(S.source, px, py, s, s, 0, 0, s, s);
            if (knife && S.extra > 0.02 && !S.held) { const r = rng(S.seed); pg.globalCompositeOperation = "source-over"; pg.globalAlpha = 1; for (let i = Math.round(S.extra * 34); i > 0; i--) { pg.fillStyle = shade(S.color, (r() - 0.5) * 0.24); const t = r() * TAU; pg.save(); pg.translate(h, h); pg.rotate(t > 5 ? t : 0); pg.fillRect(-s, (r() - 0.5) * s, s * 2, 1 + r() * s * 0.06); pg.restore(); } }   // fresh paint along the blade
        });
        S.held = { x: p.x, y: p.y }; S.mark(p.x, p.y, h + 2);
    });
}

/* ---------- the brushes ----------
   kit: which box it is in. size, min, max in picture pixels; op: strength 0-1; extra: its one more slider (0-1); seg(S, a, b) draws a short piece, lift(S) the end of the line, cook() is above; pad: how far cook looks past what changed;
   taper: thins as it speeds up; blend: how the line sits on its layer; show: how its button is drawn. */
export const KITS = [["draw", "Draw"], ["paint", "Paint"], ["fun", "Fun"], ["wild", "Nature"]];
export const BRUSHES = [
    { id: "pencil", kit: "draw", name: "Pencil", size: 5, min: 2, max: 40, op: 0.95, taper: true, extra: { label: "Hard to soft", def: 0.45 }, cook: tooth("fine", (k) => 0.5 + k * 0.35), show: { c: "#2f3642", size: 7 },
        seg(S, a, b) { const t = tint(roundTip(0.35), S.color); S.walk(a, b, Math.max(0.5, S.size * 0.12), (p) => { const w = Math.max(1.6, p.w * (0.8 + S.extra * 0.7)); stamp(S, t, p.x + (S.r() - 0.5) * w * 0.14, p.y + (S.r() - 0.5) * w * 0.14, w, 0.3 + S.extra * 0.22); }); } },
    { id: "coal", kit: "draw", name: "Charcoal", size: 26, min: 6, max: 110, op: 0.95, extra: { label: "Smudgy", def: 0.35 }, cook: tooth("coal", () => 0.93), show: { c: "#24262b", size: 26 },
        seg(S, a, b) { const t = S.tips || (S.tips = lumpTips().map((i) => tint(i, S.color))), soft = tint(roundTip(0), S.color); S.walk(a, b, Math.max(1, S.size * 0.09), (p) => { stamp(S, t[S.r() * 4 | 0], p.x, p.y, p.w * (0.85 + S.r() * 0.25), 0.13 + (1 - S.extra) * 0.12, S.r() * TAU); if (S.r() < 0.5) stamp(S, soft, p.x + (S.r() - 0.5) * p.w * 0.3, p.y + (S.r() - 0.5) * p.w * 0.3, p.w * (1.2 + S.extra), 0.05 + S.extra * 0.09); }); } },
    { id: "ink", kit: "draw", name: "Ink pen", size: 7, min: 1, max: 40, op: 1, taper: true, extra: { label: "Thick to thin", def: 0.7 }, show: { c: "#0f1115", size: 9 },
        seg(S, a, b) { line(S, a, b, Math.max(0.6, (a.w + b.w) / 2), S.color); } },
    { id: "nib", kit: "draw", name: "Fancy pen", size: 20, min: 4, max: 70, op: 1, extra: { label: "Tip angle", def: 0.25 }, show: { c: "#10358a", size: 20 },
        seg(S, a, b) {
            const t = -S.extra * Math.PI, nx = Math.cos(t), ny = Math.sin(t), ha = a.w / 2, hb = b.w / 2;
            S.each((g) => { g.globalAlpha = 1; g.fillStyle = g.strokeStyle = S.color; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a.x - nx * ha, a.y - ny * ha); g.lineTo(a.x + nx * ha, a.y + ny * ha); g.lineTo(b.x + nx * hb, b.y + ny * hb); g.lineTo(b.x - nx * hb, b.y - ny * hb); g.closePath(); g.fill(); g.stroke(); });
            S.mark(a.x, a.y, ha + 3); S.mark(b.x, b.y, hb + 3);
        } },
    { id: "marker", kit: "draw", name: "Marker", size: 24, min: 4, max: 90, op: 0.8, blend: "multiply", show: { c: "#00a9be", size: 20 },
        seg(S, a, b) { lays(S, a, b, "marker", 0, 1e9, true); } },
    { id: "crayon", kit: "draw", name: "Crayon", size: 20, min: 6, max: 80, op: 1, extra: { label: "Paper shows", def: 0.6 }, cook: tooth("wax", (k) => 0.5 + k * 0.5), show: { c: "#e2403a", size: 21 },
        seg(S, a, b) { const t = S.tips || (S.tips = lumpTips().map((i) => tint(i, S.color))); S.walk(a, b, Math.max(0.8, S.size * 0.1), (p) => stamp(S, t[S.r() * 4 | 0], p.x + (S.r() - 0.5) * p.w * 0.08, p.y + (S.r() - 0.5) * p.w * 0.08, p.w * (0.9 + S.r() * 0.16), 0.34, S.r() * TAU)); } },
    { id: "chalk", kit: "draw", name: "Chalk", size: 34, min: 8, max: 110, op: 0.95, extra: { label: "Dust", def: 0.35 }, cook: tooth("chalk", () => 0.9), show: { c: "#7e57c2", size: 28 },
        seg(S, a, b) {
            const t = S.tips || (S.tips = lumpTips().map((i) => tint(i, S.color))), soft = tint(roundTip(0), S.color), k = S.extra;
            S.walk(a, b, Math.max(1, S.size * 0.1), (p) => { stamp(S, t[S.r() * 4 | 0], p.x, p.y, p.w * (0.82 + S.r() * 0.26), 0.24, S.r() * TAU); if (S.r() < k) { stamp(S, soft, p.x + (S.r() - 0.5) * p.w * 0.8, p.y + (S.r() - 0.5) * p.w * 0.8, p.w * 1.1, 0.1); const q = S.r() * TAU, d = p.w * (0.5 + S.r() * 0.35); dot(S, p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, 0.5 + S.r() * 1.1, S.color, 0.8); } });
        } },

    { id: "water", kit: "paint", name: "Watercolor", size: 46, min: 8, max: 160, op: 0.95, blend: "multiply", extra: { label: "Water", def: 0.4 }, cook: wash, pad: (S) => clamp(S.size * 0.045, 1.2, 4) * 3.2 + 2, mask: true, show: { c: "#1e78d8", size: 32 },
        seg(S, a, b) {   // the mask is the wet shape; its edge wanders slowly, the way water does
            const k = 0.1 + S.extra * 0.2, solid = roundTip(0.9), soft = tint(roundTip(0), S.color); S.run = S.run || 0; const step = Math.max(1, S.size * 0.045);
            S.walk(a, b, step, (p) => {
                S.run += step; const u = S.run / S.size, w = p.w * (1 - k + 2 * k * (wave(S.seed, u * 1.9) * 0.7 + wave(S.seed + 9, u * 5.3) * 0.3)), x = p.x + (wave(S.seed + 3, u * 1.5) - 0.5) * p.w * k * 1.5, y = p.y + (wave(S.seed + 5, u * 1.5) - 0.5) * p.w * k * 1.5;
                stamp(S, solid, x, y, w * 1.04, 1, 0, S.mask); if (S.r() < 0.02 + S.extra * 0.05) { const q = S.r() * TAU, d = w * (0.46 + S.r() * 0.1); stamp(S, solid, x + Math.cos(q) * d, y + Math.sin(q) * d, w * (0.12 + S.r() * 0.2), 1, 0, S.mask); }
                if (S.r() < S.extra * 0.3) stamp(S, soft, x + (S.r() - 0.5) * w, y + (S.r() - 0.5) * w, w * (1 + S.extra * 0.7), 0.025);   // color creeping out into wet paper
            });
        } },
    { id: "oil", kit: "paint", name: "Oil paint", size: 32, min: 8, max: 120, op: 1, extra: { label: "Paint on brush", def: 0.55 }, show: { c: "#f08a1c", size: 28 },
        seg(S, a, b) { lays(S, a, b, "oil", 0, S.size * (8 + S.extra * S.extra * 110)); }, lift: lifts },
    { id: "thick", kit: "paint", name: "Thick paint", size: 38, min: 12, max: 120, op: 1, extra: { label: "Paint on brush", def: 0.7 }, show: { c: "#2b8fd0", size: 30 },
        seg(S, a, b) { lays(S, a, b, "thick", 0, S.size * (8 + S.extra * S.extra * 110)); }, lift: lifts },
    { id: "dry", kit: "paint", name: "Dry brush", size: 44, min: 10, max: 140, op: 1, extra: { label: "Scratchy", def: 0.45 }, show: { c: "#2e7d4f", size: 30 },
        seg(S, a, b) { lays(S, a, b, "oil", 6 + S.extra * 7, S.size * 70); }, lift: lifts },
    { id: "blend", kit: "paint", name: "Blender", size: 46, min: 10, max: 140, op: 1, direct: true, noColor: true, extra: { label: "How far", def: 0.55 }, show: { size: 34 },
        seg(S, a, b) { smear(S, a, b, false); } },
    { id: "knife", kit: "paint", name: "Knife", size: 46, min: 12, max: 140, op: 1, direct: true, extra: { label: "Add color", def: 0.4 }, show: { c: "#2e7d32", size: 32 },
        seg(S, a, b) { smear(S, a, b, true); } },

    { id: "spray", kit: "fun", name: "Spray can", size: 60, min: 12, max: 200, op: 1, holds: true, extra: { label: "Flow", def: 0.4 }, show: { c: "#d81b60", size: 36 },
        seg(S, a, b) { S.walk(a, b, Math.max(2, S.size * 0.1), (p) => mist(S, p, 0.05 + S.extra * 0.14, 5)); }, hold(S, p) { mist(S, p, 0.03 + S.extra * 0.08, 7); } },
    { id: "splat", kit: "fun", name: "Splatter", size: 80, min: 16, max: 240, op: 1, extra: { label: "Drop size", def: 0.4 }, show: { c: "#5e35b1", size: 40 },
        seg(S, a, b) {
            S.walk(a, b, Math.max(6, S.size * 0.2), (p) => { for (let i = 0; i < 5; i++) {
                const t = S.r() * TAU, d = Math.pow(S.r(), 0.7) * p.w / 2, big = Math.pow(S.r(), 4), rad = 0.6 + big * S.size * (0.03 + S.extra * 0.14), x = p.x + Math.cos(t) * d, y = p.y + Math.sin(t) * d; dot(S, x, y, rad, S.color);
                if (big > 0.1) for (let j = 2 + (S.r() * 4 | 0); j > 0; j--) { const q = t + (S.r() - 0.5) * 0.9, e = rad * (1.1 + S.r() * 2.2); dot(S, x + Math.cos(q) * e, y + Math.sin(q) * e, rad * (0.1 + S.r() * 0.22), S.color); }   // a big drop throws little ones ahead of it
            } });
        } },
    { id: "neon", kit: "fun", name: "Neon", size: 10, min: 3, max: 50, op: 1, extra: { label: "Glow", def: 0.6 }, cook: shine, pad: () => 96, snap: 32, mask: true, show: { c: "#00e0ff", size: 7, dark: true },
        seg(S, a, b) { line(S, a, b, S.size, S.color); line(S, a, b, S.size * 0.42, toward(S.color, "#ffffff", 0.9), 1, S.mask); } },
    { id: "glitter", kit: "fun", name: "Glitter", size: 40, min: 10, max: 140, op: 1, extra: { label: "Sparkle", def: 0.5 }, show: { c: "#f2b33d", size: 34, dark: true },
        seg(S, a, b) {
            const cols = S.cols || (S.cols = [S.color, shade(S.color, 0.3), shade(S.color, -0.2), shade(S.color, 0.12, 24), shade(S.color, 0.3, -24), toward(S.color, "#ffffff", 0.75)]);
            S.walk(a, b, Math.max(2.5, S.size * 0.1), (p) => {
                for (let i = 0; i < 6; i++) { const t = S.r() * TAU, d = Math.pow(S.r(), 0.8) * p.w * 0.55, x = p.x + Math.cos(t) * d, y = p.y + Math.sin(t) * d, w = 0.9 + S.r() * S.size * 0.035, q = S.r() * TAU, c = cols[S.r() * 6 | 0]; S.each((g) => { g.globalAlpha = 0.95; g.fillStyle = c; g.translate(x, y); g.rotate(q); g.fillRect(-w, -w * 0.7, w * 2, w * 1.4); }); S.mark(x, y, w * 2 + 1); }
                if (S.r() < 0.05 + S.extra * 0.25) stamp(S, tint(starTip(), cols[1 + (S.r() * 5 | 0)]), p.x + (S.r() - 0.5) * p.w, p.y + (S.r() - 0.5) * p.w, S.size * (0.25 + S.r() * S.r() * 0.8), 1, S.r() * 0.5);
            });
        } },
    { id: "rainbow", kit: "fun", name: "Rainbow", size: 44, min: 12, max: 160, op: 1, noColor: true, show: { size: 32 },
        seg(S, a, b) { lays(S, a, b, "rainbow", 0, 1e9); }, lift: lifts },
    { id: "sketch", kit: "fun", name: "Web", size: 22, min: 6, max: 60, op: 1, extra: { label: "Threads", def: 0.5 }, show: { c: "#263238", size: 18 },
        seg(S, a, b) {
            line(S, a, b, 1.3, S.color, 0.8);
            S.walk(a, b, 5, (p) => {
                const R = (S.size * (2 + S.extra * 4)) ** 2, web = S.web; let n = 0;
                for (let i = web.length - 1; i >= 0 && n < 8 && i > web.length - 500; i--) { const q = web[i], dx = q.x - p.x, dy = q.y - p.y, d = dx * dx + dy * dy; if (d < R && d > 30 && S.r() < 0.45) { line(S, { x: p.x + dx * 0.1, y: p.y + dy * 0.1 }, { x: q.x - dx * 0.1, y: q.y - dy * 0.1 }, 0.8, S.color, 0.26); n++; } }
                web.push({ x: p.x, y: p.y }); if (web.length > 1200) web.splice(0, 200);
            });
        } },
    { id: "bubble", kit: "fun", name: "Bubbles", size: 60, min: 16, max: 200, op: 1, extra: { label: "How many", def: 0.4 }, show: { c: "#1e9ad8", size: 42 },
        seg(S, a, b) { S.walk(a, b, Math.max(5, S.size * (0.5 - S.extra * 0.36)), (p) => { const r = S.size * (0.06 + S.r() * S.r() * 0.3), x = p.x + (S.r() - 0.5) * p.w, y = p.y + (S.r() - 0.5) * p.w, lit = toward(S.color, "#ffffff", 0.8); S.each((g) => { g.fillStyle = S.color; g.strokeStyle = S.color; g.globalAlpha = 0.14; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 0.9; g.lineWidth = Math.max(0.8, r * 0.09); g.stroke(); g.strokeStyle = g.fillStyle = lit; g.lineWidth = Math.max(0.8, r * 0.15); g.beginPath(); g.arc(x, y, r * 0.7, Math.PI * 1.06, Math.PI * 1.42); g.stroke(); g.beginPath(); g.arc(x + r * 0.45, y + r * 0.42, r * 0.09, 0, TAU); g.fill(); }); S.mark(x, y, r * 1.1 + 1); }); } },
    { id: "pixel", kit: "fun", name: "Pixel", size: 16, min: 4, max: 64, op: 1, show: { c: "#43a047", size: 10 },
        seg(S, a, b) { const c = Math.round(S.size), seen = S.seen || (S.seen = new Set()); S.walk(a, b, Math.max(1, c / 3), (p) => { const x = Math.floor(p.x / c) * c, y = Math.floor(p.y / c) * c, key = x + "," + y; if (seen.has(key)) return; seen.add(key); S.each((g) => { g.globalAlpha = 1; g.fillStyle = S.color; g.fillRect(x, y, c, c); }); S.mark(x + c / 2, y + c / 2, c); }); } },

    { id: "grass", kit: "wild", name: "Grass", size: 46, min: 14, max: 180, op: 1, extra: { label: "Wind", def: 0.35 }, show: { c: "#3f9b46", size: 40 },
        seg(S, a, b) {
            const cols = S.cols || (S.cols = [-0.22, -0.12, -0.04, 0.06, 0.16].map((v, i) => shade(S.color, v, (2 - i) * 5)));
            S.walk(a, b, Math.max(1.6, S.size * 0.045), (p) => {
                const h = S.size * (0.45 + S.r() * 0.65), x = p.x + (S.r() - 0.5) * S.size * 0.2, y = p.y + (S.r() - 0.2) * S.size * 0.24, lean = (S.r() - 0.5) * 0.6 + S.extra * 0.9, tx = x + lean * h * 0.8, ty = y - h * (1 - Math.abs(lean) * 0.25), mx = x + lean * h * 0.16, my = y - h * 0.6, w = Math.max(0.9, S.size * (0.02 + S.r() * 0.022)), c = cols[S.r() * 5 | 0];
                S.each((g) => { g.globalAlpha = 1; g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(mx - w * 0.8, my, tx, ty); g.quadraticCurveTo(mx + w * 0.8, my, x + w, y); g.fill(); }); S.mark(x, y - h / 2, h * 1.05 + 3);
            });
        } },
    { id: "leaf", kit: "wild", name: "Leaves", size: 44, min: 14, max: 160, op: 1, extra: { label: "Fall colors", def: 0 }, show: { c: "#4c9a3c", size: 36 },
        seg(S, a, b) {
            const stem = shade(S.color, -0.28), k = S.extra; line(S, a, b, Math.max(1, S.size * 0.045), stem); if (b.x !== a.x || b.y !== a.y) S.turn = Math.atan2(b.y - a.y, b.x - a.x);
            S.walk(a, b, Math.max(4, S.size * 0.3), (p) => {
                S.side = -(S.side || 1); const turn = (S.turn || 0) + S.side * (0.6 + S.r() * 0.6), L = S.size * (0.5 + S.r() * 0.45), H = L * 0.58, c = k > 0.02 && S.r() < k * 1.2 ? ["#e8a52a", "#d9622b", "#b5342c", "#c98a2b"][S.r() * 4 | 0] : shade(S.color, (S.r() - 0.5) * 0.24, (S.r() - 0.5) * 22), t = leafTips()[S.r() * 3 | 0], body = tint(t, c), veins = tint(leafVeins(), shade(c, 0.2));
                S.each((g) => { g.translate(p.x, p.y); g.rotate(turn); g.globalAlpha = 1; g.drawImage(body, 0, -H / 2, L, H); g.globalAlpha = 0.6; g.drawImage(veins, 0, -H / 2, L, H); }); S.mark(p.x, p.y, L + 2);
            });
        } },
    { id: "cloud", kit: "wild", name: "Clouds", size: 80, min: 24, max: 240, op: 1, extra: { label: "Fluffy", def: 0.5 }, cook: over, mask: true, show: { c: "#ffffff", size: 44, on: "#7fb4e6" },
        seg(S, a, b) {
            const t = puffTips(), dark = S.dark || (S.dark = tint(t[0], toward(shade(S.color, -0.2), "#8ea3c8", 0.55)));
            S.walk(a, b, Math.max(3, S.size * 0.12), (p) => { const k = 0.35 + S.extra * 0.35, x = p.x + (S.r() - 0.5) * p.w * 0.5, up = S.r(); stamp(S, dark, x, p.y + p.w * 0.1, p.w * (0.6 + S.r() * 0.3), 0.3, S.r() * TAU); stamp(S, tint(t[S.r() * 3 | 0], S.color), x + (S.r() - 0.5) * p.w * 0.3, p.y - up * up * p.w * k, p.w * (0.75 - up * 0.4), 0.42, S.r() * TAU, S.mask); });
        } },
    { id: "ripple", kit: "wild", name: "Ripples", size: 70, min: 16, max: 220, op: 1, extra: { label: "Sparkle", def: 0.35 }, show: { c: "#1c7fb4", size: 40 },
        seg(S, a, b) {
            const cols = S.cols || (S.cols = [shade(S.color, -0.18), S.color, S.color, shade(S.color, 0.14), shade(S.color, -0.08, 14)]), lit = toward(S.color, "#ffffff", 0.8);
            S.walk(a, b, Math.max(2, S.size * 0.045), (p) => { const y = p.y + (S.r() - 0.5) * p.w, x = p.x + (S.r() - 0.5) * p.w * 0.7, L = S.size * (0.12 + S.r() * 0.42), h = Math.max(0.8, S.size * (0.012 + S.r() * 0.026)), c = S.r() < S.extra * 0.5 ? lit : cols[S.r() * 5 | 0], bend = (S.r() - 0.5) * h * 3; S.each((g) => { g.globalAlpha = 0.85; g.fillStyle = c; g.beginPath(); g.moveTo(x - L / 2, y); g.quadraticCurveTo(x, y - h * 1.5 + bend, x + L / 2, y); g.quadraticCurveTo(x, y + h * 1.5 + bend, x - L / 2, y); g.fill(); }); S.mark(x, y, L / 2 + h * 3); });
        } },

    { id: "eraser", kit: "", name: "Eraser", size: 36, min: 4, max: 200, op: 1, direct: true, erase: true, noColor: true, extra: { label: "Soft edge", def: 0 },
        seg(S, a, b) { S.each((g) => { g.globalCompositeOperation = "destination-out"; }); if (S.extra < 0.05) line(S, a, b, S.size, "#000", S.alpha); else { const t = roundTip(+(0.8 * (1 - S.extra)).toFixed(1)); S.walk(a, b, Math.max(1, S.size * 0.08), (p) => stamp(S, t, p.x, p.y, S.size * (1 + S.extra * 0.4), S.alpha * (1 - S.extra * 0.75))); } S.each((g) => { g.globalCompositeOperation = "source-over"; }); } },
];
/** A puff from the can: a soft middle and a ring of specks. */
function mist(S, p, alpha, n) {
    const j = p.w * 0.14; stamp(S, tint(roundTip(0), S.color), p.x + (S.r() - 0.5) * j, p.y + (S.r() - 0.5) * j, p.w * (0.7 + S.r() * 0.2), alpha);
    for (let i = 0; i < n; i++) { const t = S.r() * TAU, d = (0.15 + Math.pow(S.r(), 0.6) * 0.5) * p.w; dot(S, p.x + Math.cos(t) * d, p.y + Math.sin(t) * d, 0.45 + S.r() * S.r() * 1.3, S.color, 0.75); }
}
export const brushById = (id) => BRUSHES.find((b) => b.id === id) || BRUSHES[0];

/* ---------- one line ---------- */
export class Stroke {
    /** o: { g (what it draws on), mask (a second sheet), source (the canvas smeared from), color, size, extra, alpha, syms, seed, web } */
    constructor(brush, o) { Object.assign(this, { brush, g: o.g, mask: o.mask || null, source: o.source || null, color: o.color, size: o.size, extra: o.extra ?? brush.extra?.def ?? 0, alpha: o.alpha ?? 1, syms: o.syms, seed: o.seed, web: o.web || [] }); this.reset(); }
    reset() { this.r = rng(this.seed); this.left = 0; this.pts = []; this.box = null; this.speed = 0; this.run = 0; this.tips = this.cols = this.dark = this.seen = this.held = this.pads = this.turn = this.end = null; this.landed = false; this.side = 1; }
    each(fn, ctx) { const g = ctx || this.g; for (const m of this.syms) { g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.lineCap = g.lineJoin = "round"; fn(g); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
    mark(x, y, r) { for (const m of this.syms) { const [px, py] = apply(m, x, y); for (const k of ["box", "dirty"]) { const b = this[k]; if (!b) this[k] = [px - r, py - r, px + r, py + r]; else { if (px - r < b[0]) b[0] = px - r; if (py - r < b[1]) b[1] = py - r; if (px + r > b[2]) b[2] = px + r; if (py + r > b[3]) b[3] = py + r; } } } }
    /** fn at even steps along a piece; what is left over goes to the next piece. */
    walk(a, b, step, fn) { const d = Math.hypot(b.x - a.x, b.y - a.y); let at = this.left; for (; at <= d; at += step) { const t = d ? at / d : 0; fn({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t }); } this.left = at - d; }
    /** How wide here: how hard a stylus presses, or else (mouse, trackpad, finger) how fast it moves. */
    width(x, y, t, pressure) {
        const b = this.brush, p = this.pts[this.pts.length - 1]; if (pressure != null) return this.size * (0.25 + pressure * 1.35); const ink = b.id === "ink", k = ink ? this.extra : 0.35;
        if (!b.taper) return this.size; if (!p) return this.size * (ink ? 1 - k * 0.75 : 0.8);   // a pen lands thin
        const dt = Math.max(4, t - p.t), v = Math.hypot(x - p.x, y - p.y) / dt; this.speed += (v - this.speed) * 0.3; return p.w + (this.size * clamp(1.25 - this.speed * 0.72 * k, 1 - 0.75 * k, 1.25) - p.w) * 0.35;
    }
    point(x, y, t = 0, pressure = null) {
        const P = this.pts, last = P[P.length - 1]; if (last && Math.hypot(x - last.x, y - last.y) < 1) return; const q = { x, y, t, w: this.width(x, y, t, pressure) }; P.push(q);
        const n = P.length; if (n === 1) return; const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (a.w + b.w) / 2 });
        if (n === 2) this.curve(P[0], mid(P[0], q), mid(P[0], q)); else this.curve(mid(P[n - 3], P[n - 2]), P[n - 2], mid(P[n - 2], q));
    }
    /** A soft bend from a to c pulled toward b, cut into short straight pieces. */
    curve(a, b, c) { const n = clamp(Math.ceil((Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - b.x, c.y - b.y)) / 7), 1, 40); let prev = a; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, k = (j) => u * u * a[j] + 2 * u * t * b[j] + t * t * c[j], q = { x: k("x"), y: k("y"), w: k("w") }; this.brush.seg(this, prev, q); prev = q; } }
    finish() {
        const P = this.pts, n = P.length, b = this.brush; if (!n) return;
        if (n === 1) { const p = P[0]; b.seg(this, p, { x: p.x + 1.2, y: p.y + 0.2, w: p.w }); if (b.hold) for (let i = 0; i < 6; i++) b.hold(this, p); }
        else { const a = P[n - 2], c = P[n - 1], m = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, w: (a.w + c.w) / 2 }, ink = b.id === "ink" ? { ...c, w: c.w * (1 - this.extra * 0.7) } : c; this.curve(m, m, ink); }
        if (b.lift) b.lift(this);
    }
}

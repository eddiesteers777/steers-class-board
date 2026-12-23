/* ==========================================
   Anchor Board — drawing Crow's Nest (Dec 23 2026): the ship, the sky, the blocks and everyone climbing. One canvas, flat
   pictures (art/mast, made by tools/raidart/mast.py in the same Blender setup as Vault Raid's and Kraken's).
   A student's game (js/mastPlay.js) follows one climber; the board (js/mastStage.js) follows the class.

   How a frame is made: the sky for this height, clouds and stars that drift slower than the ship, then the ship itself from
   strips drawn once and kept (walls, masts, sails, decks, plain blocks), then what moves. Keeps up on a Chromebook by
   dropping sharpness, then the clouds and the rain, when frames run late. No page parts, no network and no rules in here.
========================================== */
import { ART } from "./mastArt.js?v=1";
import { W as WIDE, DECK, placeAt, thereAt, blinkLeft, CRUMBLE } from "./mastCourse.js?v=1";
import { ROUTE } from "./mastRoute.js?v=1";

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("picture " + src)); i.src = src; });
let art = null;
/** The sea, with its sky melting away at the top, so there is no edge as the climber leaves it behind. */
function faded(im) { const c = document.createElement("canvas"); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const q = c.getContext("2d"); q.drawImage(im, 0, 0); const a = q.createLinearGradient(0, 0, 0, c.height * 0.42); a.addColorStop(0, "#000"); a.addColorStop(1, "rgba(0,0,0,0)"); q.globalCompositeOperation = "destination-out"; q.fillStyle = a; q.fillRect(0, 0, c.width, c.height * 0.42); return c; }
/** The pictures, loaded once: this game's own, and Kraken's sea and arm (art/modes). from: where the site's art folder is. */
export function loadArt(from = "") { return art || (art = Promise.all(["art/mast/things.webp?v=1", "art/mast/walls.webp?v=1", "art/modes/storm.webp", "art/modes/arm.webp"].map((f) => img(from + f))).then(([things, walls, sea, arm]) => ({ things, walls, sea: faded(sea), arm })).catch((e) => { art = null; throw e; })); }
const calmNow = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function soft(color, size = 128) { const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), r = size / 2, a = g.createRadialGradient(r, r, 0, r, r, r), n = parseInt(color.slice(1), 16), k = (o) => "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + o + ")"; [[0, 1], [0.35, 0.55], [0.7, 0.16], [1, 0]].forEach(([p, o]) => a.addColorStop(p, k(o))); g.fillStyle = a; g.fillRect(0, 0, size, size); return c; }

/* The look of each level. sky: top and bottom colors. dim: laid over what's behind, so the blocks stand out. own: its plain
   blocks. back: what stands behind, [picture, x, y from the deck, size, mirrored]. on: what stands on its deck. */
export const LOOKS = [
    { sky: ["#33246F", "#A9508F"], dim: "rgba(52,22,58,.34)", own: ["dock", "crate"], back: [], on: [["barrel", 1.4, 0, 1.15], ["cratepile", 26.6, 0, 1], ["coil", 5.6, 0, 1], ["anchor", 23, 0, 1.15]] },
    { sky: ["#3A1E14", "#5A3220"], dim: "rgba(28,10,8,.42)", own: ["beam"], back: [["lamp", 9.4, 20.6, 1], ["lamp", 23.6, 19, 1], ["lamp", 2.4, 14.6, 1], ["lamp", 15.4, 11, 1]], on: [["cratepile", 12.4, 0, 1.05], ["barrel", 22.4, 0, 1.1], ["barrel", 23.8, 0, 1.2], ["coil", 26, 0, 1.1]] },
    { sky: ["#2C4FA8", "#C98AA8"], dim: "rgba(26,38,104,.24)", own: ["yard"], back: [["shroud", 1.6, 6.25, 1], ["shroud", 1.6, 18.75, 1], ["shroud", 28.4, 6.25, 1, 1], ["shroud", 28.4, 18.75, 1, 1], ["mast", 15, 0, 1], ["bigsail", 15, 8.6, 1.45]], on: [["wheel", 7, 0, 1.05], ["coil", 25, 0, 1]] },
    { sky: ["#1D357F", "#5B78C6"], dim: "rgba(18,30,92,.36)", own: ["net"], back: [["mast", 15, 0, 0.9], ["mast", 4.2, 0, 0.6], ["mast", 25.8, 0, 0.6], ["bigsail", 4.2, 16.6, 0.62], ["bigsail", 25.8, 15.6, 0.62, 1], ["shroud", 11, 6.25, 1], ["shroud", 11, 18.75, 1], ["shroud", 19, 6.25, 1, 1], ["shroud", 19, 18.75, 1, 1]], on: [["barrel", 27.6, 0, 1.1], ["coil", 12, 0, 1.1]] },
    { sky: ["#10183A", "#34476F"], dim: "rgba(10,18,52,.5)", own: ["plate"], back: [["cloud2", 5, 5, 1.1], ["cloud1", 25, 15, 1.2, 1], ["mast", 15, 0, 0.8], ["ARM", 2.6, -0.4, 13], ["ARM", 27.6, -0.4, 17, 1], ["cloud3", 23, 4, 1], ["cloud1", 6, 18, 1]], on: [["anchor", 12.4, 0, 1]] },
    { sky: ["#040922", "#1E2F78"], dim: "rgba(8,14,58,.46)", own: ["star"], back: [["cloud1", 4, 1.6, 1.2], ["cloud3", 15, 0.8, 1.3], ["cloud2", 26, 1.8, 1.2, 1], ["mast", 15, 0, 0.7], ["bigsail", 15, 15.4, 0.7]], on: [] },
];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), rgbOf = (a) => "rgb(" + a.map(Math.round).join(",") + ")";
const STRIP = 6.25, SIDE = 8;   // the ship is kept in strips this tall, reaching this far past the course on both sides

/** o: { art, kids (js/wickKids.js, side view), canvas } */
export function makeWorld({ art: A, kids, canvas, font = '"Instrument Sans",system-ui,sans-serif' }) {
    const g = canvas.getContext("2d", { alpha: false }), calm = calmNow(), warm = soft("#FFC46B"), cool = soft("#8FD2FF"), gold = soft("#FFD45E"), rose = soft("#FFB3DC"), white = soft("#FFFFFF"), GLOW = [white, gold, cool, rose, warm];
    let W = 0, H = 0, dpr = 1, tier = 0, slow = 0, good = 0, ups = 0, last = 0, flash = 0, nextFlash = 3, strips = new Map(), stripKey = "", names = []; const tags = new Map(), shown = new Map(), hitAt = new Map(), upAt = new Map();
    const stars = Array.from({ length: 110 }, (_, i) => [((i * 137.5) % 100) / 100, ((i * 61.8) % 100) / 100, 0.6 + ((i * 7) % 5) * 0.3, i]);
    function size() { const r = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][tier]), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); dpr = k; if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; } W = w; H = h; }
    /** One picture on q: its foot (or a block's top middle) at x, y in pixels; k: pixels a block. */
    function pic(q, key, x, y, k, flip, wide = 1) { const a = ART[key], s = k / a[6], im = key === "inside" || key === "hull" ? A.walls : A.things; if (flip || wide !== 1) { q.save(); q.translate(x, y); q.scale(flip ? -wide : wide, 1); q.drawImage(im, a[0], a[1], a[2], a[3], -a[4] * s, -a[5] * s, a[2] * s, a[3] * s); q.restore(); } else q.drawImage(im, a[0], a[1], a[2], a[3], x - a[4] * s, y - a[5] * s, a[2] * s, a[3] * s); }
    /** A block's picture: the one made for its width, or the nearest, stretched. */
    const FAMILY = { c: ["crack"], b: ["canvas"], m: ["boom"], k: ["star"] }, picks = new Map();
    function lookOf(b) { const id = b.k + b.z + "." + b.w; let r = picks.get(id); if (!r) { const all = []; (FAMILY[b.k] || LOOKS[Math.min(b.z, LOOKS.length - 1)].own).forEach((f) => { for (let w = 1; w < 9; w++) if (ART[f + w]) all.push([f + w, w]); }); all.sort((p, q) => Math.abs(p[1] - b.w) - Math.abs(q[1] - b.w)); r = [all[0][0], b.w / all[0][1]]; picks.set(id, r); } return r; }

    /* ---------- the ship, a strip at a time ---------- */
    function strip(C, i, K, turned) {
        const c = document.createElement("canvas"); c.width = Math.ceil((WIDE + 2 * SIDE) * K); c.height = Math.ceil(STRIP * K) + 1; const q = c.getContext("2d"), y0 = i * STRIP, X = (x) => (x + SIDE) * K, Y = (y) => c.height - 1 - (y - y0) * K, z = Math.floor((y0 + 0.01) / DECK), top = C.levels.length; q.imageSmoothingQuality = "high";
        const tile = (key, ty) => { const a = ART[key], n = 10; for (let x = -10; x < WIDE + 10; x += n) q.drawImage(A.walls, a[0], a[1], a[2], a[3], Math.floor(X(x)), Math.floor(Y(ty + 12.5)), Math.ceil(n * K) + 1, Math.ceil(12.5 * K) + 1); };
        for (const l of [z - 1, z, z + 1]) {   // a sail or a mast may reach in from the level next door
            const L = LOOKS[l], o = l * DECK; if (!L || l >= top) continue;
            if (l === z && l === 0) {   // the ship's side, leaning away to the bow
                q.save(); q.beginPath(); const e = (y) => (turned ? WIDE - (8.5 - 0.27 * y - 0.0016 * y * y) : 8.5 - 0.27 * y - 0.0016 * y * y), far = turned ? -SIDE : WIDE + SIDE; q.moveTo(X(far), Y(-1)); for (let y = -1; y <= 26; y++) q.lineTo(X(e(y)), Y(y)); q.lineTo(X(far), Y(26)); q.closePath(); q.save(); q.clip(); tile("hull", 0); tile("hull", 12.5); q.restore(); q.lineWidth = 0.5 * K; q.strokeStyle = "#4A2A12"; q.stroke(); q.lineWidth = 0.14 * K; q.strokeStyle = "#E9B04A"; q.stroke(); q.restore();
            }
            if (l === z && l === 1) { tile("inside", o); tile("inside", o + 12.5); }
            for (const [k, x, y, s, f] of L.back) {
                const bx = turned ? WIDE - x : x, fl = turned ? !f : !!f;
                if (k === "ARM") { if (l !== z && l + 1 !== z) continue; const h = s * K, w = (h * A.arm.width) / A.arm.height; q.save(); q.translate(X(bx), Y(o + y)); if (fl) q.scale(-1, 1); q.drawImage(A.arm, -w / 2, -h, w, h); q.restore(); continue; }
                if (k === "mast") { for (let m = 0; m < DECK; m += 12.5 * s) pic(q, k, X(bx), Y(o + m + 6.25 * s), K * s, fl); continue; }
                if (l !== z && k === "lamp") continue; pic(q, k, X(bx), Y(o + y), K * s, fl);
            }
        }
        if (LOOKS[z]) { q.globalCompositeOperation = "source-atop"; q.fillStyle = LOOKS[z].dim; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = "source-over"; }
        if (LOOKS[z]) LOOKS[z].back.forEach(([k, x, y, s]) => { if (k !== "lamp") return; const bx = X(turned ? WIDE - x : x), by = Y(z * DECK + y); q.globalCompositeOperation = "lighter"; q.globalAlpha = 0.55; q.drawImage(warm, bx - 5 * K, by - 5 * K, 10 * K, 10 * K); q.globalAlpha = 1; q.globalCompositeOperation = "source-over"; pic(q, "lamp", bx, by, K * s); });
        for (const l of [z, z + 1]) {   // decks: this one's, and the underside of the next
            const o = l * DECK; if (l > top || Y(o) < -2 * K || Y(o) > c.height + 2 * K) continue; if (l === top) { pic(q, "nest", X(WIDE / 2), Y(o), K * 1.31); continue; }
            { const a = ART.deck, s = K / a[6]; for (let x = -12; x < WIDE + SIDE; x += 6) q.drawImage(A.things, a[0] + 0.5, a[1], a[2] - 1, a[3], Math.floor(X(x)), Y(o) - a[5] * s, Math.ceil(6 * K) + 1, a[3] * s); } const f = C.blocks.find((b) => b.k === "f" && b.z === l); if (l > 0) hatch(q, X, Y, K, C, f.i, o);
            (LOOKS[l].on || []).forEach(([k, x, y, s]) => { pic(q, k, X(turned ? WIDE - x : x), Y(o + y - 0.05), K * s, turned); });
        }
        C.blocks.forEach((b) => { if (b.k !== "p") return; const y = Y(b.y); if (y < -2 * K || y > c.height + 2 * K) return; const [k, w] = lookOf(b); pic(q, k, X(b.x + b.w / 2), y, K, false, w); });
        return c;
    }
    /** The open hatch the way up goes through. */
    function hatch(q, X, Y, K, C, f, o) { const at = ROUTE.indexOf(f), b = C.blocks[ROUTE[at - 1]]; if (!b) return; const x = clamp(b.x + (b.dx || 0) / 2 + b.w / 2, 3, WIDE - 3), w = 4.4; q.fillStyle = "rgba(12,8,16,.88)"; q.fillRect(X(x - w / 2), Y(o + 0.1), w * K, 1.15 * K); q.strokeStyle = "#E9B04A"; q.lineWidth = 0.12 * K; q.strokeRect(X(x - w / 2), Y(o + 0.1), w * K, 1.15 * K); q.strokeStyle = "rgba(233,200,140,.85)"; q.lineWidth = 0.07 * K; for (const s of [-0.5, 0.5]) { q.beginPath(); q.moveTo(X(x + s), Y(o + 0.1)); q.lineTo(X(x + s), Y(o - 2.2)); q.stroke(); } for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(X(x - 0.5), Y(o - 0.3 - i * 0.5)); q.lineTo(X(x + 0.5), Y(o - 0.3 - i * 0.5)); q.stroke(); } }

    function tag(text, mine, px) {
        const key = text + (mine ? "*" : "") + px; let c = tags.get(key); if (c) return c; if (tags.size > 150) tags.clear(); c = document.createElement("canvas"); const q = c.getContext("2d"), f = "700 " + px + "px " + font; q.font = f; const w = Math.ceil(q.measureText(text).width + px * 1.1), h = Math.ceil(px * 1.5); c.width = w; c.height = h; q.font = f; q.fillStyle = mine ? "#F2B33D" : "rgba(8,20,54,.82)"; q.beginPath(); q.roundRect ? q.roundRect(0, 0, w, h, h / 2) : q.rect(0, 0, w, h); q.fill(); q.fillStyle = mine ? "#2A1E00" : "#F4F7FB"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(text, w / 2, h / 2 + px * 0.05); tags.set(key, c); return c;
    }
    const glow = (p, x, y, r, a) => { if (a <= 0.01) return; g.globalAlpha = Math.min(1, a); g.drawImage(p, x - r, y - r, r * 2, r * 2); };

    /**
     * One picture. v: { C (the course), turned, cam: { x, y, z } (the middle, and screen pixels a block), t, dt, broke, had (pearls
     * already taken), people: [{ lk, px, x, y, right, f, front, sq, name, mine, pri, big, stand }], bits, named, tag, arrow: { x, y } }
     */
    function draw(v) {
        size(); const now = performance.now(), gap = now - last; last = now;
        if (gap < 400) { slow = clamp(slow + (gap > 45 ? 1 : gap < 28 ? -1.5 : -0.2), 0, 80); if (slow > 60 && tier < 2) { tier++; slow = 0; good = 0; } good = gap < 28 ? good + 1 : 0; if (tier && good > 1200 && ups < 2) { tier--; ups++; good = 0; } }
        const { C, cam } = v, K = cam.z * dpr, X = (x) => (x - cam.x) * K + W / 2, Y = (y) => H / 2 - (y - cam.y) * K, t = v.t, still = calm ? 0 : t, top = C.levels.length, seeY = (y, m) => { const a = Y(y); return a > -m * K && a < H + m * K; };
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true;
        sky(v, X, Y, K, still);
        // the ship
        const kk = Math.round(K * 100) / 100 + "|" + (v.turned ? 1 : 0); if (kk !== stripKey) { strips.clear(); stripKey = kk; }
        const lo = Math.floor((cam.y - H / 2 / K) / STRIP), hi = Math.floor((cam.y + H / 2 / K) / STRIP), max = Math.floor((top * DECK) / STRIP) + 1; let made = 0;
        for (let i = Math.max(-1, lo); i <= Math.min(max, hi); i++) { let s = strips.get(i); if (!s) { s = strip(C, i, K, v.turned); made++; strips.set(i, s); } g.drawImage(s, Math.round(X(-SIDE)), Math.round(Y(i * STRIP)) - s.height + 1); }
        if (!made) for (const i of [hi + 1, lo - 1]) if (i >= -1 && i <= max && !strips.has(i)) { strips.set(i, strip(C, i, K, v.turned)); break; }   // the next one, before it's needed
        if (strips.size > 14) for (const i of strips.keys()) if (i < lo - 3 || i > hi + 3) strips.delete(i);
        // wind
        for (const w of C.winds) { if (!seeY(w.y + w.h / 2, w.h)) continue; const x = X(w.x), y = Y(w.y + w.h), a = g.createLinearGradient(0, y, 0, y + w.h * K); a.addColorStop(0, "rgba(150,215,255,0)"); a.addColorStop(0.3, "rgba(150,215,255,.2)"); a.addColorStop(1, "rgba(150,215,255,.3)"); g.fillStyle = a; g.fillRect(x, y, w.w * K, w.h * K); g.lineCap = "round"; for (let i = 0; i < 11; i++) { const u = (still * (0.5 + (i % 4) * 0.12) + i * 0.273) % 1, q = w.x + w.w * (0.12 + 0.76 * ((i * 0.618) % 1)) + 0.12 * Math.sin(still * 3 + i), yy = w.y + w.h * u; g.strokeStyle = "rgba(226,246,255," + (0.75 * Math.sin(u * Math.PI)).toFixed(2) + ")"; g.lineWidth = 0.07 * K; g.beginPath(); g.moveTo(X(q), Y(yy)); g.quadraticCurveTo(X(q + 0.16), Y(yy + 0.6), X(q), Y(yy + 1.1 + (i % 3) * 0.3)); g.stroke(); } }
        // the blocks that do something
        for (const b of C.blocks) {
            if (b.k === "p" || b.k === "f") continue; const [bx, by] = placeAt(b, t); if (!seeY(by, 3)) continue; const [k, wd] = lookOf(b), x = X(bx + b.w / 2), y = Y(by);
            if (b.k === "m") { g.strokeStyle = "rgba(233,205,150,.5)"; g.lineWidth = 0.09 * K; g.setLineDash([0.35 * K, 0.3 * K]); g.beginPath(); g.moveTo(X(b.x + b.w / 2), Y(b.y - 0.28)); g.lineTo(X(b.x + (b.dx || 0) + b.w / 2), Y(b.y + (b.dy || 0) - 0.28)); g.stroke(); g.setLineDash([]); pic(g, k, x, y, K, false, wd); }
            else if (b.k === "c") { const s = v.broke && v.broke[b.i], u = s == null ? 99 : t - s; if (u < CRUMBLE.hold) pic(g, k, x + (calm ? 0 : Math.sin(t * 70) * 0.05 * K), y + 0.05 * K, K, false, wd); else if (u < CRUMBLE.hold + 0.6) { const q = (u - CRUMBLE.hold) / 0.6; g.globalAlpha = 1 - q; pic(g, k, x, y + q * q * 3 * K, K, false, wd); g.globalAlpha = 1; } else if (u > CRUMBLE.hold + CRUMBLE.gone) { g.globalAlpha = clamp((u - CRUMBLE.hold - CRUMBLE.gone) * 4 + 0.4, 0, 1); pic(g, k, x, y, K, false, wd); g.globalAlpha = 1; } else { g.globalAlpha = 0.16; pic(g, k, x, y, K, false, wd); g.globalAlpha = 1; } }
            else if (b.k === "k") { const on = thereAt(b, t), l = blinkLeft(b, t), warn = l < 0.5 && !calm ? 0.5 + 0.5 * Math.sin(l * 38) : 1; if (on) { g.globalCompositeOperation = "lighter"; glow(gold, x, y + 0.2 * K, b.w * 1.05 * K, 0.42 * warn); g.globalCompositeOperation = "source-over"; g.globalAlpha = 0.55 + 0.45 * warn; pic(g, ART["blink" + b.w] ? "blink" + b.w : k, x, y, K, false, wd); g.globalAlpha = 1; } else { g.globalAlpha = l < 0.5 ? 0.5 : 0.22; pic(g, k, x, y, K, false, wd); g.globalAlpha = 1; } }
            else if (b.k === "b") { const u = now / 1000 - (hitAt.get(b.i) || -9), q = u < 0.5 && !calm ? Math.sin(u * 26) * Math.exp(-u * 7) * 0.28 : 0; pic(g, k, x, y + q * K, K, false, wd); if (u > 1 && !calm) { const s = (still * 0.8) % 1; g.strokeStyle = "rgba(255,227,163," + (0.7 * (1 - s)).toFixed(2) + ")"; g.lineWidth = 0.1 * K; g.lineCap = g.lineJoin = "round"; for (const j of [0, 0.4]) { const yy = y - (0.5 + s * 0.7 + j) * K; g.beginPath(); g.moveTo(x - 0.34 * K, yy + 0.2 * K); g.lineTo(x, yy); g.lineTo(x + 0.34 * K, yy + 0.2 * K); g.stroke(); } } }
        }
        for (const u of C.urchins) if (seeY(u.y, 2)) pic(g, "urchin", X(u.x), Y(u.y + 0.12 * Math.sin(still * 2 + u.x)), K * 0.95);
        for (const p of C.pearls) { if (!seeY(p.y, 2)) continue; const got = v.had && v.had.includes(p.i), at = upAt.get(p.i), u = at ? now / 1000 - at : 9; if (got && u > 0.6) continue; const y = Y(p.y + 0.14 * Math.sin(still * 2.4 + p.i) + (got ? u * 3 : 0)), a = got ? 1 - u / 0.6 : 1; g.globalCompositeOperation = "lighter"; glow(rose, X(p.x), y, 1.5 * K, 0.5 * a); g.globalCompositeOperation = "source-over"; g.globalAlpha = a; pearl(X(p.x), y, 0.42 * K, still + p.i); g.globalAlpha = 1; }
        if (seeY(C.bell.y + 1.5, 4)) pic(g, "bell", X(C.bell.x), Y(C.bell.y - 0.02), K * 1.05);
        // everyone
        const ppl = v.people.filter((p) => seeY(p.y, 3) && X(p.x) > -2 * K && X(p.x) < W + 2 * K);
        for (const p of ppl) { const q = (K * 1.78 * (p.big || 1)) / 88, x = X(p.x), y = Y(p.y); if (p.stand) { g.globalAlpha = 0.28; g.fillStyle = "#050B1E"; g.beginPath(); g.ellipse(x, y + 0.02 * K, 0.42 * K, 0.1 * K, 0, 0, TAU); g.fill(); g.globalAlpha = 1; } if (p.mine) { g.globalCompositeOperation = "lighter"; glow(gold, x, y - 0.85 * K, 1.7 * K, 0.24); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; } else g.globalAlpha = p.dim || 1; kids.drawSide(g, kids.get(p.lk, p.px), x, y + 0.03 * K, q, p.right, p.f, p.front, p.sq || 1); g.globalAlpha = 1; }
        for (const b of v.bits || []) { const p = GLOW[b.c] || white; g.globalCompositeOperation = b.c ? "lighter" : "source-over"; glow(p, X(b.x), Y(b.y), b.r * K, b.a); } g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        weather(v, K, still);
        if (v.arrow) { const b = calm ? 0 : 0.14 * Math.sin(t * 5), x = X(v.arrow.x), y = Y(v.arrow.y + b), s = 0.34 * K; if (y > 0 && y < H) { g.fillStyle = "#F2B33D"; g.strokeStyle = "rgba(8,20,54,.9)"; g.lineWidth = 0.1 * K; g.lineJoin = "round"; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y - s); g.lineTo(x, y + s * 0.5); g.closePath(); g.stroke(); g.fill(); } }
        if (v.named) label(v, ppl, X, Y, K);
    }
    function pearl(x, y, r, s) { const a = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r); a.addColorStop(0, "#FFFFFF"); a.addColorStop(0.45, "#FFE9F4"); a.addColorStop(0.8, "#E9B7DC"); a.addColorStop(1, "#A77BC4"); g.fillStyle = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); const q = 0.5 + 0.5 * Math.sin(s * 3); g.globalAlpha *= 0.5 + 0.5 * q; g.strokeStyle = "#FFF"; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(x + r * 0.9, y - r * 1.25); g.lineTo(x + r * 0.9, y - r * 0.65); g.moveTo(x + r * 0.6, y - r * 0.95); g.lineTo(x + r * 1.2, y - r * 0.95); g.stroke(); }

    /* ---------- sky and weather ---------- */
    function sky(v, X, Y, K, still) {
        const { cam, C } = v, n = LOOKS.length - 1, at = (y) => { const u = clamp(y / DECK - 0.5, 0, n), i = Math.floor(u), f = u - i, a = LOOKS[i].sky, b = LOOKS[Math.min(n, i + 1)].sky, e = f * f * (3 - 2 * f); return [0, 1].map((j) => { const p = hex(a[j]), q = hex(b[j]); return p.map((c, k) => mix(c, q[k], e)); }); }, half = H / 2 / K, a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, rgbOf(at(cam.y + half)[0])); a.addColorStop(1, rgbOf(at(cam.y - half)[1])); g.fillStyle = a; g.fillRect(0, 0, W, H);
        const up = cam.y / (C.levels.length * DECK);
        if (cam.y < 34) { const h = Math.max(H * 1.05, (W * A.sea.height) / A.sea.width) * 1.06, w = (h * A.sea.width) / A.sea.height, y = Math.max(H - h, H - h * 0.96 + (cam.y - 4) * K * 0.42); g.globalAlpha = clamp((34 - cam.y) / 8, 0, 1); g.drawImage(A.sea, (W - w) / 2 - (cam.x - WIDE / 2) * K * 0.12, y, w, h); g.globalAlpha = 1; }
        if (up > 0.62) { const a2 = clamp((up - 0.62) * 5, 0, 1); g.fillStyle = "#FFF"; for (const [x, y, r, i] of stars) { const yy = (((y * 1.6 + cam.y * 0.012) % 1.6) - 0.3) * H; if (yy < 0 || yy > H) continue; g.globalAlpha = a2 * (0.4 + 0.45 * Math.abs(Math.sin(still * (0.6 + (i % 5) * 0.2) + i))); g.beginPath(); g.arc(x * W, yy, r * dpr, 0, TAU); g.fill(); } g.globalAlpha = 1; }
        if (up > 0.7) { const a2 = clamp((up - 0.72) * 8, 0, 1), x = W * 0.84, y = H * 0.24 + (cam.y - C.top) * K * 0.1, r = Math.min(W, H) * 0.085; glow(white, x, y, r * 3.4, 0.4 * a2); g.globalAlpha = a2; const m = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); m.addColorStop(0, "#FFFDF2"); m.addColorStop(1, "#DDE6FF"); g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = "rgba(150,170,220,.35)"; [[0.3, 0.2, 0.2], [-0.35, 0.35, 0.14], [0.05, -0.45, 0.12]].forEach(([p, q, s]) => { g.beginPath(); g.arc(x + p * r, y + q * r, s * r, 0, TAU); g.fill(); }); g.globalAlpha = 1; }
        if (tier < 2) for (let i = 0; i < 9; i++) { const cy = 46 + i * 11.5, d = 0.45 + (i % 3) * 0.12, y = H / 2 - (cy - cam.y) * K * d; if (y < -4 * K || y > H + 4 * K) continue; const span = WIDE + 34, x = ((i * 17.3 + still * (0.25 + (i % 3) * 0.12)) % span) - 17, storm = cy > 96 && cy < 128; g.globalAlpha = storm ? 0.4 : cy > 126 ? 0.32 : 0.62; pic(g, "cloud" + (1 + (i % 3)), W / 2 + (x - cam.x * 0.4) * K * 0.9, y, K * d * 1.5, i % 2); g.globalAlpha = 1; }
    }
    function weather(v, K, still) {
        const y = v.cam.y, s = clamp(1 - Math.abs(y - 112.5) / 16, 0, 1); if (s <= 0) return;
        if (!calm) { nextFlash -= v.dt || 0; if (nextFlash < 0) { nextFlash = 4 + Math.random() * 7; flash = 1; } flash = Math.max(0, flash - (v.dt || 0) * 3.2); if (flash > 0) { g.fillStyle = "rgba(206,226,255," + (0.26 * flash * flash * s).toFixed(3) + ")"; g.fillRect(0, 0, W, H); } }   // one soft glow every few seconds, never a flicker
        if (tier > 1 || calm) return; g.strokeStyle = "rgba(176,208,255," + (0.34 * s).toFixed(2) + ")"; g.lineWidth = 1.4 * dpr; g.beginPath(); const n = tier ? 45 : 90; for (let i = 0; i < n; i++) { const sp = 1.1 + (i % 5) * 0.18, u = (still * sp + i * 0.371) % 1, x = ((i * 97.3 + u * 90) % (W + 120)) - 60, yy = u * (H + 80) - 40; g.moveTo(x, yy); g.lineTo(x - 5 * dpr, yy - 22 * dpr); } g.stroke();
    }
    /** Names never sit on each other (the same way as Wickwood's): mine first, then whoever leads. A name with no room waits. */
    function label(v, ppl, X, Y, K) {
        const px = Math.round(clamp(v.tag || 12, 9, 40) * dpr), put = [], list = ppl.filter((p) => p.name).sort((a, b) => (b.mine ? 99 : 0) - (a.mine ? 99 : 0) || (b.pri || 0) - (a.pri || 0) || (shown.get(b.name) || 0) - (shown.get(a.name) || 0));
        for (const p of list) { const c = tag(p.name, p.mine, px), x = X(p.x) - c.width / 2, y = Y(p.y) - 2.0 * K * (p.big || 1) - c.height; if (x > W || y > H || x < -c.width || y < -c.height) { shown.delete(p.name); continue; } const free = (d) => !put.some((o) => x < o.x + o.c.width + 4 * dpr && o.x < x + c.width + 4 * dpr && Math.abs(o.y - y - d) < c.height + dpr); let d = 0, fits = p.mine || free(0); if (!fits && free(-c.height - 2 * dpr)) { d = -c.height - 2 * dpr; fits = true; } const a = clamp((shown.get(p.name) || 0) + (fits ? 0.12 : -0.2), 0, 1); if (a > 0) shown.set(p.name, a); else shown.delete(p.name); if (fits) put.push({ c, x, y: y + d, a: p.mine ? 1 : a }); }
        put.reverse().forEach((o) => { g.globalAlpha = o.a; g.drawImage(o.c, Math.round(o.x), Math.round(o.y)); }); g.globalAlpha = 1; names = put;
    }
    return { draw, get tier() { return tier; }, setTier(n) { tier = n; }, bounced(i) { hitAt.set(i, performance.now() / 1000); }, took(i) { upAt.set(i, performance.now() / 1000); }, names: () => names.map((o) => ({ x: o.x, y: o.y, w: o.c.width, h: o.c.height, a: o.a })), fresh() { strips.clear(); upAt.clear(); } };
}

/* ---------- classmates ----------
   A classmate's Chromebook says how high they are only now and then. So here each one climbs the easiest way up (js/mastRoute.js)
   to where they were last known to be, block by block, and waits there: a whole class climbing, and nothing extra saved. */
export function makeClimbers() {
    const M = new Map(); let r = 91; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const goalAt = (C, ft) => { let n = 0; ROUTE.forEach((b, i) => { const q = C.blocks[b]; if (q.y * 4 <= ft + 0.5 && (q.k === "p" || q.k === "f")) n = i; }); return n; };
    const spot = (C, a, i, t) => { const b = C.blocks[ROUTE[i]], p = placeAt(b, t), f = b.k === "f" && i > 0 && i < ROUTE.length - 1; return [p[0] + b.w * (f ? 0.2 + 0.6 * a.u : 0.16 + 0.68 * a.u), p[1]]; };
    return {
        /** list: [{ id, lk, name, hi, lap }]. */
        set(C, list) {
            const ids = new Set(); list.forEach((q) => { ids.add(q.id); let a = M.get(q.id); const to = goalAt(C, q.hi); if (!a) { a = { id: q.id, u: rnd(), i: to, from: to, go: 0, wait: rnd() * 2, f: 0, right: rnd() < 0.5, x: 0, y: 0, lap: q.lap }; M.set(q.id, a); } if (q.lap !== a.lap) { a.lap = q.lap; a.i = a.from = 0; a.go = 0; a.wait = 0.5; } if (to < a.i) { a.i = a.from = to; a.go = 0; } Object.assign(a, { lk: q.lk, name: q.name, hi: q.hi, to }); });
            [...M.keys()].forEach((k) => { if (!ids.has(k)) M.delete(k); });
        },
        step(C, dt, t) {
            M.forEach((a) => {
                if (a.go > 0) { a.go = Math.min(1, a.go + dt / a.time); const p = spot(C, a, a.from, t), q = spot(C, a, a.i, t), u = a.go, peak = Math.max(p[1], q[1]) + 1.3, k = u * u * (3 - 2 * u) * 0.35 + u * 0.65, e = 1 - Math.pow(1 - u, 2); a.x = mix(p[0], q[0], k); const yUp = mix(p[1], peak, Math.sin(Math.min(1, u / 0.62) * Math.PI * 0.5)), y = u < 0.62 ? yUp : mix(peak, q[1], Math.pow((u - 0.62) / 0.38, 2)); a.y = y + e * 0; a.f = u < 0.62 ? 9 : 10; a.front = false; a.stand = false; a.right = q[0] >= p[0]; if (a.go >= 1) { a.go = 0; a.wait = a.to - a.i > 3 ? 0.12 : 0.25 + rnd() * 0.9; } return; }
                const p = spot(C, a, a.i, t); a.x = p[0]; a.y = p[1]; a.stand = true; a.f = 0; a.front = a.wait < 0 && a.to <= a.i; a.wait -= dt; if (a.wait > 0) return;
                if (a.to > a.i) { a.from = a.i; a.i++; a.go = 0.001; const q = spot(C, a, a.i, t); a.time = clamp(0.42 + Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.055, 0.5, 1.15) * (a.to - a.i > 4 ? 0.6 : 1); }
                else if (a.wait < -5 - a.u * 6) { a.wait = 0.6; a.right = !a.right; }
            });
        },
        list: () => [...M.values()], get: (id) => M.get(id),
    };
}
/** Dust, sparkles and rings. c: 0 dust, 1 gold, 2 blue, 3 rose, 4 warm. */
export function makeBits() {
    let B = []; return {
        burst(x, y, n, c, k = 1, up = 1) { for (let i = 0; i < n && B.length < 140; i++) { const a = Math.random() * TAU, s = (1.5 + Math.random() * 4) * k; B.push({ x, y, vx: Math.cos(a) * s, vy: Math.abs(Math.sin(a)) * s * up, r: 0.12 + Math.random() * 0.2, c, a: 1, t: 0, l: 0.35 + Math.random() * 0.45, g: c ? 6 : 3 }); } },
        puff(x, y, n = 6) { for (let i = 0; i < n && B.length < 140; i++) { const s = i % 2 ? 1 : -1; B.push({ x: x + s * 0.1, y: y + 0.08, vx: s * (1 + Math.random() * 2.4), vy: 0.3 + Math.random() * 0.8, r: 0.16 + Math.random() * 0.14, c: 0, a: 0.5, k: 0.5, t: 0, l: 0.3 + Math.random() * 0.25, g: 0 }); } },
        step(dt) { B = B.filter((b) => { b.t += dt; const u = b.t / b.l; if (u >= 1) return false; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a = (b.k || 1) * (1 - u * u); return true; }); }, get list() { return B; },
    };
}

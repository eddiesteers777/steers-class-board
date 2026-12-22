/* ==========================================
   Anchor Board — drawing Wickwood (Dec 21 2026): the map, the dark, the lamps, everyone on it. One canvas, flat pictures.
   The student's game (js/wickPlay.js) shows the part round one student; the board (js/wickStage.js) shows the whole valley.

   How a frame is made: the ground, then everything standing on it from back to front, then the dark laid over it all (a small
   picture of every light, stretched and multiplied), then the things that shine. Keeps up on a Chromebook by drawing the
   dark at a quarter of the size, and by dropping sharpness, then the drifting lights, when frames run late.
   No page parts, no network and no rules in here.
========================================== */
import * as M from "./wickMap.js?v=1";
import { ART } from "./wickArt.js?v=1";

const TALL = new Set(["oak", "teal", "plum", "pine", "frost", "bigcap", "spire", "crag", "ruin"]);
export const FINDS = ["cap", "gem", "lily", "star"];
const GLOW = ["#6CFFC2", "#8FD2FF", "#FFB3DC", "#FFD45E"], D = 4;   // D: the dark is drawn this many times smaller
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("picture " + src)); i.src = src; });
let art = null;
/** The two pictures, loaded once. from: where the site's art folder is. */
export function loadArt(from = "") { return art || (art = Promise.all([img(from + "art/wick/ground.webp?v=1"), img(from + "art/wick/things.webp?v=1")]).then(([ground, things]) => ({ ground, things })).catch((e) => { art = null; throw e; })); }
function soft(color, size = 128, core = 0) { const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), r = size / 2, a = g.createRadialGradient(r, r, 0, r, r, r), n = parseInt(color.slice(1), 16), k = (o) => "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + o + ")"; [[0, 1], [core, 1], [mix(core, 1, 0.35), 0.62], [mix(core, 1, 0.7), 0.2], [1, 0]].forEach(([p, o]) => a.addColorStop(p, k(o))); g.fillStyle = a; g.fillRect(0, 0, size, size); return c; }
const calmNow = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** o: { art (from loadArt), kids (js/wickKids.js), canvas, font } */
export function makeWorld({ art: A, kids, canvas, font = "\"Instrument Sans\",system-ui,sans-serif" }) {
    const g = canvas.getContext("2d", { alpha: false }), dark = document.createElement("canvas"), dg = dark.getContext("2d", { alpha: false }), calm = calmNow();
    const L = { warm: soft("#FFD9A0", 128, 0.18), cool: soft("#8FB8FF"), own: soft("#FFF0D0", 128, 0.3), find: GLOW.map((c) => soft(c)), shine: soft("#FFE2A0", 64), blue: soft("#8FD8FF", 64), gold: soft("#FFC93C", 64), night: soft("#0A1330", 128, 0.35), puff: soft("#1A2550", 128, 0.1) };
    const tags = new Map(); let names = []; let W = 0, H = 0, dpr = 1, tier = 0, slow = 0, last = 0, good = 0, ups = 0; const thin = new Map(), shown = new Map();
    const lampLit = new Float32Array(M.LAMPS.length);
    /** A name on a pill, drawn once and kept. */
    function tag(text, mine, px) {
        const key = text + (mine ? "*" : "") + px; let c = tags.get(key); if (c) return c; if (tags.size > 150) tags.clear();
        c = document.createElement("canvas"); const q = c.getContext("2d"), f = "700 " + px + "px " + font; q.font = f; const w = Math.ceil(q.measureText(text).width + px * 1.1), h = Math.ceil(px * 1.5); c.width = w; c.height = h; q.font = f; q.fillStyle = mine ? "#F2B33D" : "rgba(8,20,54,.82)"; q.beginPath(); q.roundRect ? q.roundRect(0, 0, w, h, h / 2) : q.rect(0, 0, w, h); q.fill(); q.fillStyle = mine ? "#2A1E00" : "#F4F7FB"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(text, w / 2, h / 2 + px * 0.05); tags.set(key, c); return c;
    }
    function size() { const r = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][tier]), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); dpr = k; if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; } W = w; H = h; }
    const thing = (k, x, y, s, f, K) => { const a = ART[k], q = s * K, w = (a[2] / a[6]) * q, h = (a[3] / a[6]) * q; if (f) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(A.things, a[0], a[1], a[2], a[3], -a[4] * q, y - a[5] * q, w, h); g.restore(); } else g.drawImage(A.things, a[0], a[1], a[2], a[3], x - a[4] * q, y - a[5] * q, w, h); };
    const glow = (pic, x, y, r, a, flat = 1) => { if (a <= 0.01) return; g.globalAlpha = Math.min(1, a); g.drawImage(pic, x - r, y - r * flat, r * 2, r * 2 * flat); };

    /**
     * One picture. v: {
     *   cam: { x, y, z }        the middle of the screen in map steps, and how many screen pixels one step is
     *   t, dt                   seconds
     *   people: [{ lk, px, x, y, yaw, p, go, name, mine, big, light, carry, hop, pri }]   pri: whose name goes first where it's crowded
     *   finds: [{ a (area), x, y, gold, at (when it appeared), got (0-1 while being picked up) }]
     *   lit                     how many lamps the class has lit
     *   dawn                    0 to 1: how much of the night has gone
     *   shut: [bool x 4]        areas too dark for this student (null on the board)
     *   mark: { x, y }          where I tapped
     *   point: { x, y }         what to go to next
     *   bits: [{ x, y, z, r, c, a }]   sparks in the air
     *   named: true             show names
     * }
     */
    function draw(v) {
        size(); const now = performance.now(), gap = now - last; last = now;
        if (gap < 400) { slow += gap > 45 ? 1 : gap < 28 ? -1.5 : -0.2; slow = clamp(slow, 0, 80); if (slow > 60 && tier < 2) { tier++; slow = 0; good = 0; } good = gap < 28 ? good + 1 : 0; if (tier && good > 1200 && ups < 2) { tier--; ups++; good = 0; } }   // sharper again after 20 good seconds, twice at most
        const K = v.cam.z * dpr, ox = W / 2 - v.cam.x * K, oy = H / 2 - v.cam.y * K, X = (x) => x * K + ox, Y = (y) => y * K + oy, t = calm ? 0 : v.t, see = (x, y, m) => { const a = X(x), b = Y(y), q = m * K; return a > -q && b > -q * 0.4 && a < W + q && b < H + q; };
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.fillStyle = "#2F6B4A"; g.fillRect(0, 0, W, H);
        { const x0 = Math.max(0, -ox / K), y0 = Math.max(0, -oy / K), x1 = Math.min(M.W, (W - ox) / K), y1 = Math.min(M.H, (H - oy) / K), sx = A.ground.width / M.W, sy = A.ground.height / M.H; if (x1 > x0 && y1 > y0) g.drawImage(A.ground, x0 * sx, y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy, X(x0), Y(y0), (x1 - x0) * K, (y1 - y0) * K); }
        for (let i = 0; i < lampLit.length; i++) lampLit[i] = clamp(lampLit[i] + (i < v.lit ? 1 : -1) * (v.dt || 0.03) * 1.6, 0, 1);
        // back to front
        const ppl = v.people.filter((p) => see(p.x, p.y, 120)).sort((a, b) => a.y - b.y); let n = 0;
        const person = (p) => { const x = X(p.x), y = Y(p.y), q = K * (p.big || 1); g.globalAlpha = 0.3; g.fillStyle = "#050B1E"; g.beginPath(); g.ellipse(x, y, 19 * q, 11 * q, 0, 0, 7); g.fill(); g.globalAlpha = 1; if (p.mine) { g.strokeStyle = "#F2B33D"; g.lineWidth = 2.5 * q; g.beginPath(); g.ellipse(x, y, 25 * q, 15.5 * q, 0, 0, 7); g.stroke(); } kids.draw(g, kids.get(p.lk, p.px), x, y - (p.hop || 0) * q, q, p.yaw, p.p, p.go); };
        // a tree in front of someone turns see-through, so nobody disappears behind it (most of all, me)
        const cover = (o) => { if (!TALL.has(o.k)) return 1; const a = ART[o.k], wd = (a[2] / a[6]) * o.s * 0.42, hi = (a[5] / a[6]) * o.s; let w = 1; for (const p of ppl) { const q = p.big || 1, dy = o.y - p.y; if (dy > 0 && dy < hi - 8 && Math.abs(p.x - (o.x + (o.f ? -1 : 1) * (a[2] / 2 - a[4]) / a[6] * o.s)) < wd + 10 * q) { w = Math.min(w, p.mine ? 0.32 : 0.5); if (p.mine) break; } } const was = thin.get(o) ?? 1, now = Math.abs(w - was) < 0.02 ? w : was + (w - was) * 0.16; thin.set(o, now); return now; };
        for (const o of M.PROPS) { while (n < ppl.length && ppl[n].y <= o.y) person(ppl[n++]); if (!see(o.x, o.y, 230)) continue; if (o.k === "lamp") { const i = lampAt.get(o.x + "," + o.y); thing(lampLit[i] > 0.5 ? "lampon" : "lamp", X(o.x), Y(o.y), o.s, false, K); } else { const c = cover(o); if (c < 0.99) g.globalAlpha = c; thing(o.k, X(o.x), Y(o.y), o.s, o.f, K); if (c < 0.99) g.globalAlpha = 1; } }
        while (n < ppl.length) person(ppl[n++]);
        // the dark: every light, small, then laid over everything
        const w = Math.max(2, Math.ceil(W / D)), h = Math.max(2, Math.ceil(H / D)); if (dark.width !== w || dark.height !== h) { dark.width = w; dark.height = h; }
        const dn = clamp(v.dawn, 0, 1), base = [mix(30, 236, dn), mix(42, 226, dn), mix(92, 232, dn)]; dg.globalCompositeOperation = "source-over"; dg.globalAlpha = 1; dg.fillStyle = "rgb(" + base.map(Math.round).join(",") + ")"; dg.fillRect(0, 0, w, h); dg.globalCompositeOperation = "lighter";
        const lite = (pic, x, y, r, a) => { const q = (r * K) / D, a1 = X(x) / D, b1 = Y(y) / D; if (a1 < -q || b1 < -q || a1 > w + q || b1 > h + q || a <= 0.01) return; dg.globalAlpha = Math.min(1, a); dg.drawImage(pic, a1 - q, b1 - q * 0.8, q * 2, q * 1.6); }, ease = 1 - dn * 0.75;
        lite(L.warm, M.BEACON.x, M.BEACON.y - 60, 420 + 12 * Math.sin(t * 1.3), 0.72 * ease); lite(L.warm, M.SHOP.x, M.SHOP.y - 20, 190, 0.6 * ease); M.STONES.forEach((s, i) => lite(L.cool, s.x, s.y - 20, 135 + 6 * Math.sin(t * 2 + i), 0.75 * ease));
        M.LAMPS.forEach(([x, y], i) => { const a = lampLit[i]; if (a > 0) lite(L.warm, x, y - 30, 260 * (0.6 + 0.4 * a), a * 0.95 * ease * (1 - 0.04 * Math.sin(t * 5 + i * 2))); });
        for (const f of v.finds || []) if (!f.got) lite(L.find[f.a], f.x, f.y - 8, f.gold ? 95 : 62, 0.62 * ease); for (const p of v.people) if (p.light) lite(p.mine ? L.own : L.warm, p.x, p.y - 26, p.light, (p.mine ? 0.98 : 0.6) * ease);
        g.globalCompositeOperation = "multiply"; g.globalAlpha = 1; g.drawImage(dark, 0, 0, w, h, 0, 0, w * D, h * D);
        // what shines through it
        g.globalCompositeOperation = "source-over";
        for (const f of v.finds || []) { if (!see(f.x, f.y, 60)) continue; const born = clamp((v.t - f.at) * 3, 0, 1), up = f.got || 0, s = (born * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, (v.t - f.at) * 2)))) * (1 - up * 0.5), bob = 2.2 * Math.sin(t * 2.4 + f.x), y = Y(f.y - bob - up * 34); g.globalAlpha = 1 - up; g.globalCompositeOperation = "lighter"; glow(f.gold ? L.gold : L.find[f.a], X(f.x), Y(f.y - 8), (f.gold ? 46 : 30) * K * (1 + 0.1 * Math.sin(t * 3 + f.y)), (f.gold ? 0.85 : 0.5) * (1 - up) * (1 - dn * 0.5), 0.8); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1 - up; thing(FINDS[f.a], X(f.x), y, s * (f.gold ? 1.3 : 1), false, K); }
        g.globalCompositeOperation = "lighter"; const nite = 1 - dn * 0.8;
        M.LAMPS.forEach(([x, y], i) => { if (lampLit[i] > 0 && see(x, y, 140)) glow(L.shine, X(x), Y(y - 92 * M.SH), 44 * K, 0.6 * lampLit[i] * nite); });
        if (see(M.BEACON.x, M.BEACON.y, 330)) { const x = X(M.BEACON.x), y = Y(M.BEACON.y - 178 * M.SH), r = v.lit / M.LAMPS.length; glow(L.shine, x, y, (62 + 50 * r) * K, (0.5 + 0.08 * Math.sin(t * 2)) * nite); if (!calm && dn < 0.9) for (const s of [0, Math.PI]) { const a = t * 0.5 + s, c = Math.cos(a), q = (420 + 260 * r) * K, dx = c * q, dy = Math.sin(a) * q * 0.32, b = g.createLinearGradient(x, y, x + dx, y + dy), px = -Math.sin(a) * 46 * K, py = Math.cos(a) * 30 * K; b.addColorStop(0, "rgba(255,226,160,.34)"); b.addColorStop(1, "rgba(255,226,160,0)"); g.globalAlpha = 0.65 * nite; g.fillStyle = b; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx + px, y + dy + py); g.lineTo(x + dx - px, y + dy - py); g.fill(); } }
        M.STONES.forEach((s, i) => { if (see(s.x, s.y, 120)) glow(L.blue, X(s.x), Y(s.y - 40 * M.SH), 42 * K, (0.5 + 0.14 * Math.sin(t * 2.6 + i)) * nite); });
        for (const p of ppl) if (p.light) { const s = Math.sin(p.yaw) < 0 ? -1 : 1, q = p.big || 1, x = X(p.x + s * 17 * q), y = Y(p.y - (24 + (p.hop || 0)) * q); glow(L.shine, x, y, (p.mine ? 24 : 15) * K * q, 0.9 * nite); if (p.carry > 0) glow(L.find[clamp(p.zone || 0, 0, 3)], X(p.x), Y(p.y - 34 * q), 26 * K * q, 0.35 * p.carry); }
        if (tier < 2 && !calm && dn < 0.95) for (let i = 0; i < 34; i++) { const a = i * 2.399, x = ((v.cam.x + Math.sin(t * 0.11 + a) * 240 + i * 137.5 + t * 6) % 900 + 900) % 900 - 450, y = ((i * 91.7 + Math.cos(t * 0.17 + a) * 120) % 560 + 560) % 560 - 280; const q = Math.max(1, W / dpr / 900 / v.cam.z); glow(L.shine, X(v.cam.x + x * q), Y(v.cam.y + y * q), (2.6 + (i % 3)) * dpr, 0.35 + 0.35 * Math.sin(t * (1 + (i % 4) * 0.4) + i)); }
        for (const b of v.bits || []) glow(b.c === 1 ? L.blue : b.c === 2 ? L.gold : L.find[b.c - 3] || L.shine, X(b.x), Y(b.y - b.z), b.r * K, b.a);
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        // areas still too dark: slow dark clouds and what opens them
        if (v.shut) M.ZONES.forEach((z, i) => {
            if (!v.shut[i] || !see(z.x, z.y, 620)) return; const N = 15;
            for (let j = 0; j < N; j++) { const a = (j / N) * 6.283 + Math.sin(t * 0.13 + j) * 0.12, d = j % 3 === 0 ? 0.35 : 0.8, r = (j % 3 === 0 ? 250 : 175) + 14 * Math.sin(t * 0.5 + j * 1.7), x = z.x + Math.cos(a) * z.rx * d, y = z.y + Math.sin(a) * z.ry * d; g.globalAlpha = 0.72 - dn * 0.25; g.drawImage(j % 4 ? L.night : L.puff, X(x) - r * K, Y(y) - r * K * 0.72, r * 2 * K, r * 1.44 * K); }
            g.globalAlpha = 1; { const c = tag("Needs Lantern " + (i + 1), false, Math.round(clamp(15 * v.cam.z, 13, 26) * dpr)); g.drawImage(c, Math.round(X(z.x) - c.width / 2), Math.round(Y(z.y) - c.height / 2)); }
        });
        if (v.mark) { const a = clamp(v.mark.a, 0, 1); g.globalAlpha = a; g.strokeStyle = "#F2B33D"; g.lineWidth = 2.5 * dpr; g.beginPath(); g.ellipse(X(v.mark.x), Y(v.mark.y), (10 + 14 * (1 - a)) * K, (7 + 9 * (1 - a)) * K, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
        if (v.point) { const b = calm ? 0 : 7 * Math.sin(v.t * 4), x = X(v.point.x), y = Y(v.point.y - (v.point.up || 90)) - b * dpr, s = 12 * dpr; if (x > 0 && x < W && y > 0 && y < H) { g.fillStyle = "#F2B33D"; g.strokeStyle = "rgba(8,20,54,.9)"; g.lineWidth = 3 * dpr; g.lineJoin = "round"; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y - s); g.lineTo(x, y + s * 0.5); g.closePath(); g.stroke(); g.fill(); } }
        if (v.named) { const px = Math.round(clamp(v.tag || 12, 9, 40) * dpr); const put = [];
            /* Names never sit on each other. Mine first, then whoever has just dropped off or leads, then whoever was already
               showing; each goes under its own student, or one line lower. A name with no room waits (it fades) until there is. */
            const list = ppl.filter((x) => x.name).sort((a, b) => (b.mine ? 99 : 0) - (a.mine ? 99 : 0) || (b.pri || 0) - (a.pri || 0) || (shown.get(b.name) || 0) - (shown.get(a.name) || 0) || Math.hypot(a.x - v.cam.x, a.y - v.cam.y) - Math.hypot(b.x - v.cam.x, b.y - v.cam.y)), gapX = 4 * dpr;
            for (const p of list) {
                const c = tag(p.name, p.mine, px), x = X(p.x) - c.width / 2, y = Y(p.y) + 12 * K * (p.big || 1); if (x > W || y > H || x < -c.width || y < -c.height) { shown.delete(p.name); continue; }
                const free = (d) => !put.some((o) => x < o.x + o.c.width + gapX && o.x < x + c.width + gapX && Math.abs(o.to - y - d) < c.height + dpr); let d = 0, fits = p.mine || free(0); if (!fits && free(c.height + 2 * dpr)) { d = c.height + 2 * dpr; fits = true; }
                const a = clamp((shown.get(p.name) || 0) + (fits ? 0.12 : -0.2), 0, 1); if (a > 0) shown.set(p.name, a); else shown.delete(p.name); if (!fits) continue;
                put.push({ c, x, to: y + d, y: y + d, a: p.mine ? 1 : a });
            }
            put.reverse().forEach((o) => { g.globalAlpha = o.a; g.drawImage(o.c, Math.round(o.x), Math.round(o.y)); }); g.globalAlpha = 1; names = put; }
    }
    const lampAt = new Map(M.LAMPS.map(([x, y], i) => [x + "," + y, i]));
    return { draw, get tier() { return tier; }, /** The names drawn last, as boxes (for tests). */ names: () => names.map((o) => ({ x: o.x, y: o.y, w: o.c.width, h: o.c.height, a: o.a })), setTier(n) { tier = n; }, lampsNow: (n) => { for (let i = 0; i < lampLit.length; i++) lampLit[i] = i < n ? 1 : 0; }, toMap(cam, px, py) { const r = canvas.getBoundingClientRect(); return { x: cam.x + (px - r.left - r.width / 2) / cam.z, y: cam.y + (py - r.top - r.height / 2) / cam.z }; } };
}

/* ---------- classmates ----------
   A classmate's Chromebook only says where they gathered, when they drop off (that's the one save). So here each one walks
   round the area they were last known to work in, and comes to the Beacon when their drop-off arrives. */
export function makeWalkers() {
    const W = new Map(); let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    /** Somewhere to be: in their area, or at a spark stone on the way. Before their first drop-off, any stone or Fernhollow. */
    const spot = (z) => { const near = z < 0 ? [0, 1, 5, 1] : [[1, 0], [2, 0], [3, 0], [4, 0]][z] || [0]; if (rnd() < (z < 0 ? 0.62 : 0.3)) { const s = M.STONES[near[Math.floor(rnd() * near.length)]], a = 0.4 + rnd() * 2.3; return [s.x + Math.cos(a) * (62 + rnd() * 50), s.y + 14 + Math.sin(a) * (34 + rnd() * 34)]; } return M.spotIn(z < 0 ? 0 : z, rnd, 0.8); };
    return {
        /** list: [{ id, lk, name, z (area or -1), sc, lv }]. Returns who just dropped off: [{ id, x, y, up }]. */
        set(list) {
            const out = [], ids = new Set();
            list.forEach((q) => {
                ids.add(q.id); let a = W.get(q.id);
                if (!a) { const s = spot(q.z); a = { id: q.id, x: s[0], y: s[1], tx: s[0], ty: s[1], yaw: rnd() * 6, p: rnd(), wait: rnd() * 2, sc: q.sc, home: 0 }; W.set(q.id, a); }
                Object.assign(a, { lk: q.lk, name: q.name, lv: q.lv || 1, z: q.z });
                if (q.sc > a.sc) { a.home = 1; a.up = q.sc - a.sc; a.sc = q.sc; const w = rnd() * 6.283; a.tx = M.BEACON.x + Math.cos(w) * 95; a.ty = M.BEACON.y + 40 + Math.abs(Math.sin(w)) * 45; a.wait = 0; }
            });
            [...W.keys()].forEach((k) => { if (!ids.has(k)) W.delete(k); }); return out;
        },
        /** Move everyone dt seconds along. home(a) hears each arrival at the Beacon. */
        step(dt, home) {
            W.forEach((a) => {
                if (a.wait > 0) { a.wait -= dt; a.go = false; return; }
                const dx = a.tx - a.x, dy = (a.ty - a.y) / M.SY, d = Math.hypot(dx, dy), sp = a.home ? 330 : 165;
                if (d < 6 || a.stuck > 1.2) { a.stuck = 0; if (a.home === 1) { if (home) home(a); a.home = 0; a.wait = 0.8; const s = spot(a.z); a.tx = s[0]; a.ty = s[1]; } else { const s = spot(a.z); a.tx = s[0]; a.ty = s[1]; a.wait = 0.5 + rnd() * 2.4; } a.go = false; return; }
                const k = Math.min(1, (sp * dt) / d), q = M.settle(a.x + dx * k, a.y + dy * k * M.SY, null), mv = Math.hypot(q[0] - a.x, (q[1] - a.y) / M.SY); a.stuck = mv < sp * dt * 0.25 ? (a.stuck || 0) + dt : 0; a.p += mv / 82; a.yaw = Math.atan2(dx, dy); a.x = q[0]; a.y = q[1]; a.go = true;
            });
        },
        list: () => [...W.values()],
    };
}
/** Sparks that fly: from a place, up and out, or home to the Beacon. */
export function makeBits() {
    let B = [];
    return {
        burst(x, y, n, c, z = 20, k = 1) { for (let i = 0; i < n && B.length < 160; i++) { const a = Math.random() * 6.283, v = (30 + Math.random() * 90) * k; B.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: (60 + Math.random() * 120) * k, r: 4 + Math.random() * 5, c: Array.isArray(c) ? c[i % c.length] : c, a: 1, t: 0, l: 0.6 + Math.random() * 0.6 }); } },
        fly(x, y, tx, ty, tz, n, c) { for (let i = 0; i < n && B.length < 160; i++) B.push({ fx: x + (Math.random() - 0.5) * 30, fy: y, tx, ty, tz, x, y, z: 30, r: 7, c, a: 1, t: -i * 0.05, l: 0.75, arc: 60 + Math.random() * 60, to: true }); },
        step(dt) { B = B.filter((b) => { b.t += dt; const u = b.t / b.l; if (u >= 1) return false; if (b.to) { const q = Math.max(0, u), s = q * q * (3 - 2 * q); b.x = mix(b.fx, b.tx, s); b.y = mix(b.fy, b.ty, s); b.z = mix(30, b.tz, s) + b.arc * Math.sin(q * Math.PI); b.a = u < 0 ? 0 : 1; } else { b.vz -= 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.a = 1 - u * u; } return true; }); },
        get list() { return B; },
    };
}

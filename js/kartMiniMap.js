/* ==========================================
   Anchor Board — kart country on paper (Dec 26 2026, QUEUE 395): the painted map (the first screen and the Map screen), the small one while driving, and the shape of each loop. All of it comes from the very numbers
   the karts drive on (js/kartMap.js: the height of the ground, the shore, the roads), so a road on the map is where the road is.
     VIEW                     what of the land the painting shows: { x, z (its north-west corner), w, h }; pin(x, z) -> [left, top], 0 to 1 across it
     paintLand(rest, seen)    -> a promise of the painting, W x H pixels, made once and kept. rest(): called between rows so nothing waits on it; seen(canvas, share): after each strip, for showing it being painted
     drawRoads(g, scale, o)   the roads over it, in lines that stay sharp at any size: o { only, light (0 to 1: how far along each is drawn) }
     loopPath(id, w, h, pad)  -> { d, start: [x, y, turn] }: a loop as an SVG line that fits a box, north up
     makeMini(canvas) -> { size(px), show(road id, or "" for free drive), draw(h, now), aim(place), end() }      h: what a mode's hud() gives (h.mode, h.dots, h.marks)
   The small map, two ways on purpose. In free drive it turns with the driver and shows the 40 seconds of land round them: the only question then is "left or right at the next fork?", and a map that turns answers it
   without thinking. In a race it holds still, north up, with the whole loop on it: the way round is known, the question is where everybody is, and it is the same shape the student picked on the Race screen.
   It is drawn at most 15 times a second (EVERY): one picture copied and a few dots.
========================================== */
import { ROADS, LOOPS, LINKS, SEA, PLACES, KETTLE, open } from "./kartMap.js?v=1";
export const VIEW = { x: -12900, z: -10900, w: 25800, h: 22900 }, UNIT = 25, W = VIEW.w / UNIT, H = VIEW.h / UNIT, EVERY = 1000 / 15;
export const pin = (x, z) => [(x - VIEW.x) / VIEW.w, (z - VIEW.z) / VIEW.h];
/** The karts' colors on the map: the hulls of js/fairKartParts.js WAYS. */
export const HULL = { navy: "#3E6BC4", amber: "#F0AC2E", coral: "#E8685A", green: "#3DB57F", sky: "#8DBBE4", violet: "#9A85E6", cream: "#EFE6D2" };
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
const INK = "#081B45", IVORY = "#FFF3D8", EARTH = "#D8A468", AMBER = "#F2B33D";

/* ---------- the painting ---------- */
/** Its colors: deep water to shallow, then the beach, the grass from low to high, bare rock. */
const DEEP = [18, 52, 112], MID = [34, 88, 152], SHALLOW = [104, 178, 206], SAND = [236, 217, 172], LOW = [112, 158, 96], TOP = [176, 186, 130], ROCK = [166, 154, 142], WOOD = [74, 122, 84];
let made = null;
export function paintLand(rest = () => new Promise((go) => setTimeout(go, 0)), seen) {
    if (made) { if (seen) made.then((c) => seen(c, 1)); return made; }
    made = (async () => {
        const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), w = open(); await rest();
        const { H: Y, NX, NZ, CELL, X0, Z0 } = w, n = NX * NZ, lit = new Float32Array(n), rock = new Float32Array(n), dune = new Float32Array(n), pine = new Float32Array(n);
        for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {   // once for each corner of the grid: how much light it gets (from the upper left, as on any map), and what it is made of
            const k = j * NX + i, a = Y[j * NX + Math.max(0, i - 1)], b = Y[j * NX + Math.min(NX - 1, i + 1)], d = Y[Math.max(0, j - 1) * NX + i], e = Y[Math.min(NZ - 1, j + 1) * NX + i], sx = (b - a) / (2 * CELL), sz = (e - d) / (2 * CELL), x = X0 + i * CELL, z = Z0 + j * CELL, ny = 1 / Math.hypot(sx, 1, sz);
            lit[k] = clamp(1 + (sx + sz) * 0.62, 0.5, 1.3); rock[k] = Math.max(smooth((0.86 - ny) / 0.12), 1 - smooth((Math.hypot(x - KETTLE.x, z - KETTLE.z) - 1100) / 500)); dune[k] = 1 - smooth((Math.hypot((x - 9800) / 1500, (z - 4900) / 2600) - 0.86) / 0.12);
            pine[k] = (1 - smooth((Math.hypot(x + 9000, (z - 700) * 0.62) - 1500) / 1100)) * 0.75;
        }
        const strip = 32, id = g.createImageData(W, strip), px = id.data; let at = performance.now();
        for (let row = 0; row < H; row += strip) {
            for (let r = 0; r < strip; r++) {
                const v = clamp((VIEW.z + (row + r + 0.5) * UNIT - Z0) / CELL, 0, NZ - 1.001), j = Math.floor(v), f = v - j; let o = r * W * 4;
                for (let q = 0; q < W; q++, o += 4) {
                    const u = clamp((VIEW.x + (q + 0.5) * UNIT - X0) / CELL, 0, NX - 1.001), i = Math.floor(u), e = u - i, k = j * NX + i, a = (1 - e) * (1 - f), b = e * (1 - f), c2 = (1 - e) * f, d = e * f, y = Y[k] * a + Y[k + 1] * b + Y[k + NX] * c2 + Y[k + NX + 1] * d; let R, G, B;
                    if (y < SEA) { const t = SEA - y, m = t < 90 ? t / 90 : 1, s = t < 90 ? 0 : clamp((t - 90) / 170, 0, 1); R = SHALLOW[0] + (MID[0] - SHALLOW[0]) * m; G = SHALLOW[1] + (MID[1] - SHALLOW[1]) * m; B = SHALLOW[2] + (MID[2] - SHALLOW[2]) * m; R += (DEEP[0] - R) * s; G += (DEEP[1] - G) * s; B += (DEEP[2] - B) * s; if (t < 14) { R += (255 - R) * 0.6; G += (247 - G) * 0.6; B += (226 - B) * 0.6; } }
                    else {
                        const s = lit[k] * a + lit[k + 1] * b + lit[k + NX] * c2 + lit[k + NX + 1] * d, h = clamp((y - 60) / 900, 0, 1), rk = rock[k] * a + rock[k + 1] * b + rock[k + NX] * c2 + rock[k + NX + 1] * d, du = dune[k] * a + dune[k + 1] * b + dune[k + NX] * c2 + dune[k + NX + 1] * d, wd = pine[k] * a + pine[k + 1] * b + pine[k + NX] * c2 + pine[k + NX + 1] * d, sd = Math.max(du, y < 24 ? 1 : y > 40 ? 0 : (40 - y) / 16);
                        R = LOW[0] + (TOP[0] - LOW[0]) * h; G = LOW[1] + (TOP[1] - LOW[1]) * h; B = LOW[2] + (TOP[2] - LOW[2]) * h; R += (WOOD[0] - R) * wd; G += (WOOD[1] - G) * wd; B += (WOOD[2] - B) * wd; R += (ROCK[0] - R) * rk; G += (ROCK[1] - G) * rk; B += (ROCK[2] - B) * rk; R += (SAND[0] - R) * sd; G += (SAND[1] - G) * sd; B += (SAND[2] - B) * sd;
                        // a fine line every 170 up, the way a hiking map shows a hill
                        const up = y / 170, near = Math.abs(up - Math.round(up)) * 170, steep = Math.abs(Y[k + 1] - Y[k]) + Math.abs(Y[k + NX] - Y[k]), line = up > 0.6 && near < 0.12 * steep + 0.6 ? 0.88 : 1; R *= s * line; G *= s * line; B *= s * line;
                    }
                    px[o] = R; px[o + 1] = G; px[o + 2] = B; px[o + 3] = 255;
                }
            }
            g.putImageData(id, 0, row); if (seen) seen(c, Math.min(1, (row + strip) / H)); if (performance.now() - at > 7) { await rest(); at = performance.now(); }
        }
        return c;
    })();
    made.catch(() => { made = null; }); return made;
}

/* ---------- the roads ---------- */
/** One stretch of a road as a line, from s0 to s1, in the land's own units. */
function trace(r, s0, s1, every = 160) { const p = new Path2D(), span = r.closed ? ((s1 - s0) % r.len + r.len) % r.len || r.len : s1 - s0, n = Math.max(2, Math.ceil(span / every)); for (let i = 0; i <= n; i++) { const [x, z] = r.at(s0 + (span * i) / n); if (i) p.lineTo(x, z); else p.moveTo(x, z); } return p; }
/** A road in its parts: on the ground, on a bridge, in a tunnel, and the gap of the leap. */
const LINES = new Map();
function lines(id) {
    if (LINES.has(id)) return LINES.get(id); open(); const r = ROADS[id], cuts = [...r.decks.map((q) => [...q, "deck"]), ...r.tubes.map((q) => [...q, "tube"]), ...r.gaps.map((q) => [...q, "gap"])].sort((a, b) => a[0] - b[0]), out = [];
    if (!cuts.length) out.push({ k: "road", p: trace(r, 0, r.len) }); else cuts.forEach(([a, c, k], i) => { out.push({ k, p: trace(r, a, c) }); const next = cuts[(i + 1) % cuts.length][0]; out.push({ k: "road", p: trace(r, c, next) }); }); LINES.set(id, out); return out;
}
export function drawRoads(g, scale, o = {}) {
    const list = o.only || [...LINKS, "pine", "kettle", "harbor"], fat = o.fat || 1; g.save(); g.scale(scale, scale); g.translate(-(o.x != null ? o.x : VIEW.x), -(o.z != null ? o.z : VIEW.z)); g.lineJoin = "round";
    const stroke = (p, w, c, cap = "butt") => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = cap; g.stroke(p); };
    // the climb winds over its own road, and the pine road goes under the hill, so the parts that lie lowest come first
    for (const pass of [0, 1]) for (const id of list) { const r = ROADS[id], w = r.half * 2 * fat, top = o.ink || (r.kind === "dirt" ? EARTH : IVORY); for (const q of lines(id)) {
        if (q.k === "tube") { if (pass) { g.setLineDash([150, 190]); stroke(q.p, w * 0.42, top); g.setLineDash([]); } continue; } if (q.k === "gap") { if (pass) { g.setLineDash([120, 260]); stroke(q.p, w * 0.3, top); g.setLineDash([]); } continue; }
        if (!pass) stroke(q.p, w + (o.edge || 150), o.under || "rgba(38,30,22,.55)", "round"); else stroke(q.p, w, q.k === "deck" ? "#B9824C" : top, "round");
    } }
    if (!o.bare) for (const id of LOOPS) if (list.includes(id)) { const r = ROADS[id], [x, z] = r.at(0), [dx, dz] = r.dir(0), h = r.half * fat; for (let i = -3; i < 3; i++) for (const e of [0, 1]) { g.fillStyle = (i + e) % 2 ? INK : "#FFFFFF"; g.save(); g.translate(x, z); g.transform(dz, -dx, dx, dz, 0, 0); g.fillRect((i * h) / 3, (e - 1) * 95, h / 3, 95); g.restore(); } }
    g.restore();
}
export function loopPath(id, w, h, pad = 10) {
    const r = ROADS[id]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.X[i]); x1 = Math.max(x1, r.X[i]); z0 = Math.min(z0, r.Z[i]); z1 = Math.max(z1, r.Z[i]); }
    const k = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0)), X = (x) => Math.round((w / 2 + (x - (x0 + x1) / 2) * k) * 10) / 10, Z = (z) => Math.round((h / 2 + (z - (z0 + z1) / 2) * k) * 10) / 10, n = 120, p = Array.from({ length: n }, (_, i) => r.at((i / n) * r.len)), s = r.at(0), d = r.dir(0);
    return { d: "M" + p.map((q) => X(q[0]) + "," + Z(q[1])).join("L") + "Z", start: [X(s[0]), Z(s[1]), Math.round((Math.atan2(d[1], d[0]) * 180) / Math.PI)] };
}

/* ---------- the small one ---------- */
export function makeMini(canvas) {
    const g = canvas.getContext("2d"); let S = 0, D = 1, R = 0, land = null, dead = false, last = -1e9, kind = "", still = null, fit = null, goal = null;
    const WIDE = 2500;   // how far it shows in free drive, from the middle to the edge
    /** The land under the small map: the painting, a shade darker, so the roads and the dots stand out. */
    function base(pic) { const c = document.createElement("canvas"); c.width = W; c.height = H; const q = c.getContext("2d"); q.drawImage(pic, 0, 0); q.fillStyle = "rgba(8,27,69,.42)"; q.fillRect(0, 0, W, H); drawRoads(q, 1 / UNIT, { fat: 1.12, edge: 170, under: "rgba(6,16,42,.75)" }); land = c; still = null; last = -1e9; }
    /** One loop, whole: where it is and how small. */
    const place = (id) => { const r = ROADS[id]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.n; i += 3) { x0 = Math.min(x0, r.X[i]); x1 = Math.max(x1, r.X[i]); z0 = Math.min(z0, r.Z[i]); z1 = Math.max(z1, r.Z[i]); } const x = (x0 + x1) / 2, z = (z0 + z1) / 2; let far = 0; for (let i = 0; i < r.n; i += 3) far = Math.max(far, Math.hypot(r.X[i] - x, r.Z[i] - z)); return { x, z, k: (S / 2 - 15) / far }; };
    function whole(id) { const c = document.createElement("canvas"); c.width = c.height = Math.round(S * D); const q = c.getContext("2d"); q.scale(D, D); if (land) { q.globalAlpha = 0.5; const { x, z, k } = fit; q.drawImage(land, S / 2 + (VIEW.x - x) * k, S / 2 + (VIEW.z - z) * k, VIEW.w * k, VIEW.h * k); q.globalAlpha = 1; q.fillStyle = "rgba(8,27,69,.45)"; q.fillRect(0, 0, S, S); } drawRoads(q, fit.k, { only: [id], x: fit.x - S / 2 / fit.k, z: fit.z - S / 2 / fit.k, fat: 1.25, edge: 330, under: "rgba(4,12,34,.9)" }); still = c; }
    const dot = (x, y, r, c, ring) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } g.lineWidth = ring ? 2 : 1.5; g.strokeStyle = ring || INK; g.stroke(); };
    /** You: a white arrowhead, the only one, so it is found by its shape. */
    const arrow = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.74, s * 0.8); g.lineTo(0, s * 0.42); g.lineTo(-s * 0.74, s * 0.8); g.closePath(); g.lineJoin = "round"; g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = "#fff"; g.fill(); g.restore(); };
    paintLand().then((c) => { if (!dead) base(c); }, (e) => console.warn("The small map stays plain:", e));
    return {
        size(px) { D = Math.min(2, window.devicePixelRatio || 1); if (px === S && canvas.width === Math.round(px * D)) return; S = px; R = S / 2; canvas.width = canvas.height = Math.round(S * D); kind = ""; last = -1e9; },
        /** A new race, or free drive again. road: the loop's id, or "". */
        show(road) { const k = road || "roam"; if (k === kind) return; kind = k; still = null; fit = road ? place(road) : null; last = -1e9; },
        aim(p) { goal = p || null; last = -1e9; },
        draw(h, now) {
            if (dead || !S || now - last < EVERY - 2) return false; last = now; const dots = h.dots || [], me = dots.find((q) => q.me); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(R, R, R - 1.5, 0, TAU); g.clip(); g.fillStyle = "#12305F"; g.fillRect(0, 0, S, S);
            if (fit) {
                if (!still) whole(kind); g.drawImage(still, 0, 0, S, S); const at = (q) => [R + (q.x - fit.x) * fit.k, R + (q.z - fit.z) * fit.k];
                for (const q of dots) if (!q.me) { const [x, y] = at(q); if (q.ghost) dot(x, y, 4.5, null, "#DCE9FF"); else dot(x, y, 4.5, HULL[q.tint] || "#fff"); } if (me) { const [x, y] = at(me); arrow(x, y, Math.PI - me.yaw, 9); }
            } else if (me) {
                const k = R / WIDE, cy = R * 1.24, a = me.yaw + Math.PI, sn = Math.sin(a), cs = Math.cos(a); g.save(); g.translate(R, cy); g.rotate(a); g.scale(k, k); g.translate(-me.x, -me.z);
                if (land) g.drawImage(land, VIEW.x, VIEW.z, VIEW.w, VIEW.h); else { g.restore(); g.save(); g.translate(R, cy); g.rotate(a); g.scale(k, k); g.translate(-me.x, -me.z); g.save(); g.translate(VIEW.x, VIEW.z); drawRoads(g, 1, { fat: 1.12 }); g.restore(); } g.restore();
                const at = (x, z) => { const u = (x - me.x) * k, v = (z - me.z) * k; return [R + u * cs - v * sn, cy + u * sn + v * cs]; };
                for (const q of h.marks || []) { const [x, y] = at(q.x, q.z); if (Math.hypot(x - R, y - R) < R + 6) mark(x, y, q); }
                if (goal) { let [x, y] = at(goal.x, goal.z); const d = Math.hypot(x - R, y - R), m = R - 11; if (d > m) { x = R + ((x - R) / d) * m; y = R + ((y - R) / d) * m; } g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y); g.lineTo(x, y + 8); g.lineTo(x - 7, y); g.closePath(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = AMBER; g.fill(); }
                arrow(R, cy, 0, 10); const nx = R + Math.sin(a) * (R - 11), ny = R - Math.cos(a) * (R - 11); g.fillStyle = "rgba(6,16,42,.78)"; g.beginPath(); g.arc(nx, ny, 8.5, 0, TAU); g.fill(); g.fillStyle = IVORY; g.font = "700 12px 'Instrument Sans',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("N", nx, ny + 0.5);
            }
            g.restore(); g.beginPath(); g.arc(R, R, R - 1.5, 0, TAU); g.lineWidth = 3; g.strokeStyle = "#071537"; g.stroke(); g.beginPath(); g.arc(R, R, R - 3.2, 0, TAU); g.lineWidth = 1; g.strokeStyle = "rgba(255,231,176,.75)"; g.stroke(); return true;
        },
        end() { dead = true; land = still = null; },
    };
    /** Something to drive to: a small amber ring for what is next, a pale dot for the rest. */
    function mark(x, y, q) { if (q.next || q.on) dot(x, y, 4.5, AMBER); else dot(x, y, 3, "rgba(255,243,216,.92)"); }
}
export { PLACES };

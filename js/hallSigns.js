/* Every painted sign that isn't on a cabinet: the Game list, the leaderboard's crest and desk, the posters, and the glowing words.
   boards(sh, D, off (no leaderboard for this class)) -> { list, name, back (the Game list's face, its name and its back), desk, crest, front (the leaderboard's desk top, its name, the desk's
   front), left, right, up, down (its button tops) }; D.games: [{ id, t, c }] in the order they stand. posters(sh) -> nine posters. neon, neonLogo and
   lights go on the sheet for light. Drawn once, on two picture sheets: sheet.put(w, h, draw) -> where it is; part() -> a piece of it. */
import { FOOT, MAN, SUIT } from "./tableArt.js?v=1";
import { STOPS, BAYS, GROUPS, isCab, isTable, X, Z, NZ, EAST } from "./hallStops.js?v=13";
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', TAU = Math.PI * 2;
const NV = "#081B45", LT = "#B9D3EE", AM = "#F2B33D", CR = "#FFF6DF", GR = "#46D08A", SKY = "#7FC4FF", INK = "#1B1300", DARK = "#050E28";
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const part = (r, W, H, x, y, w, h) => { const u = (r.u1 - r.u0) / W, v = (r.v1 - r.v0) / H; return { u0: r.u0 + x * u, u1: r.u0 + (x + w) * u, v1: r.v1 - y * v, v0: r.v1 - (y + h) * v }; };

/* ---------- words that always fit ---------- */
const font = (g, wt, s, f = FB) => { g.font = wt + " " + s + "px " + f; };
/** Shrink the words until they fit w; if they still don't at `least`, end them with dots. Returns what to write. */
export function fits(g, t, w, s, wt = 700, f = FB, least = s * 0.62) {
    let z = s; for (;;) { font(g, wt, z, f); if (g.measureText(t).width <= w) return t; if (z - 1 < least) break; z -= 1; }
    let k = t; while (k.length > 1 && g.measureText(k.trimEnd() + "\u2026").width > w) k = k.slice(0, -1); return k.trimEnd() + "\u2026";
}
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const down = (g, h, stops, y = 0) => { const a = g.createLinearGradient(0, y, 0, y + h); stops.forEach(([o, c]) => a.addColorStop(o, c)); return a; };
const say = (g, t, x, y, c, al = "left") => { g.fillStyle = c; g.textAlign = al; g.textBaseline = "alphabetic"; g.fillText(t, x, y); };
/** Words set so their capitals are centered on y. */
const mid = (g, t, x, y, c, al = "center") => { g.textBaseline = "alphabetic"; const m = g.measureText("H"); say(g, t, x, y + m.actualBoundingBoxAscent / 2, c, al); };

/* ---------- little pictures, drawn round 0, 0 about 100 across ---------- */
const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
const line = (g, p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };
const paths = (s) => [...s.matchAll(/ d="([^"]+)"(?! class="line")/g)].map((m) => new Path2D(m[1])), drawn = (g, s, k, m, c) => { g.save(); g.scale(k, k); g.translate(-m, -m); g.fillStyle = c; for (const p of paths(s)) g.fill(p); g.restore(); };
const PIC = {
    // the board game room's four: a knight, a crowned checker, four discs on a slant, an eight
    chess: (g, c) => drawn(g, FOOT + MAN[2], 2.5, 22.5, c),
    checkers(g, c, b) { for (const [y, k] of [[14, 0], [-8, 1]]) { g.beginPath(); g.ellipse(0, y, 46, 27, 0, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = b; g.lineWidth = 5; g.stroke(); if (k) line(g, [[-20, y + 9], [-23, y - 8], [-10, y], [0, y - 13], [10, y], [23, y - 8], [20, y + 9], [-20, y + 9]], b, 5); } },
    four(g, c, b) { for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { g.beginPath(); g.arc(-37 + x * 25, -37 + y * 25, 10.5, 0, TAU); g.fillStyle = g.strokeStyle = c; g.lineWidth = 3; if (x + y === 3) g.fill(); else g.stroke(); } },
    eights(g, c, b) { box(g, -30, -46, 60, 92, 10, c); font(g, 800, 58, FT); mid(g, "8", 0, -8, b); g.save(); g.translate(0, 28); drawn(g, SUIT[2], 1, 12, b); g.restore(); },
    cup(g, c) { g.fillStyle = g.strokeStyle = c; g.lineWidth = 8; g.lineJoin = g.lineCap = "round"; g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(23, -10); g.quadraticCurveTo(18, 12, 0, 14); g.quadraticCurveTo(-18, 12, -23, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-28, -32); g.quadraticCurveTo(-46, -30, -42, -14); g.quadraticCurveTo(-38, -2, -22, -2); g.moveTo(28, -32); g.quadraticCurveTo(46, -30, 42, -14); g.quadraticCurveTo(38, -2, 22, -2); g.stroke(); g.fillRect(-5, 12, 10, 16); g.beginPath(); g.roundRect(-22, 27, 44, 14, 4); g.fill(); },
    // one for each game: dark on the machine's own color (b)
    depth(g, c, b) { const o = (x, y, r, q, k) => { g.fillStyle = k; g.beginPath(); g.ellipse(x, y, r, q, 0, 0, TAU); g.fill(); }; o(2, 10, 36, 23, c); poly(g, [[-26, 10], [-48, -10], [-43, 10], [-48, 30]], c); poly(g, [[-20, -10], [-16, -28], [4, -28], [6, -10]], c); line(g, [[-8, -28], [-8, -42], [6, -42]], c, 7); o(20, 5, 11, 11, b); o(-4, 8, 6, 6, b); line(g, [[-18, 42], [22, 42]], c, 7); },   // the sub
    blitz(g, c) { poly(g, [[12, -48], [-30, 8], [-5, 8], [-14, 48], [30, -12], [5, -12]], c); },
    golf(g, c) { g.fillStyle = c; g.beginPath(); g.ellipse(14, 38, 32, 9, 0, 0, TAU); g.fill(); line(g, [[14, 36], [14, -42]], c, 8); poly(g, [[14, -46], [-30, -28], [14, -10]], c); g.beginPath(); g.arc(-34, 28, 12, 0, TAU); g.fill(); },
    bridge(g, c) { line(g, [[-42, -4], [42, -4]], c, 10); poly(g, [[0, 0], [-21, 42], [21, 42]], c); for (const x of [-42, 14]) box(g, x, -40, 28, 28, 6, c); },   // level: the same on both sides
    mast(g, c) { line(g, [[0, 46], [0, -44]], c, 9); poly(g, [[-22, -14], [22, -14], [16, 12], [-16, 12]], c); poly(g, [[4, -46], [36, -37], [4, -27]], c); line(g, [[-40, 26], [-18, 26]], c, 9); line(g, [[18, 38], [40, 38]], c, 9); },   // the nest, and planks to jump on
    glass(g, c, b) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6, P = (d, t) => [d * Math.sin(a + t), -d * Math.cos(a + t)]; poly(g, [P(6, 0), P(22, 0.4), P(38, 0), P(22, -0.4)], b); } },   // a round window
    stead(g, c, b) { poly(g, [[-46, 14], [46, 14], [18, 46], [-10, 42]], c); box(g, -20, -16, 40, 28, 3, c); poly(g, [[-30, -14], [0, -46], [30, -14]], c); box(g, -6, -6, 12, 18, 2, b); },   // a house on its island
    cove(g, c, b) { poly(g, [[-30, 46], [30, 46], [15, -14], [-15, -14]], c); box(g, -24, -22, 48, 8, 3, c); box(g, -13, -38, 26, 18, 3, c); poly(g, [[-19, -36], [19, -36], [0, -52]], c); box(g, -20, 2, 40, 9, 0, b); box(g, -24, 22, 48, 9, 0, b); box(g, -6, -34, 12, 10, 2, b); line(g, [[-26, -32], [-46, -40]], c, 7); line(g, [[-26, -24], [-46, -18]], c, 7); line(g, [[26, -32], [46, -40]], c, 7); line(g, [[26, -24], [46, -18]], c, 7); },   // the lighthouse, lit
    drop(g, c) { for (const [x, y] of [[-45, 16], [-14, 16], [17, 16], [-45, -15], [17, -46]]) box(g, x, y, 28, 28, 6, c); line(g, [[20, -6], [31, 4], [42, -6]], c, 7); },
    merge(g, c, b) { for (const [x, y, w, t] of [[-44, -44, 40, "2"], [4, -44, 40, "2"], [-26, 6, 52, "4"]]) { box(g, x, y, w, 40, 9, c); font(g, 800, 32, FT); mid(g, t, x + w / 2, y + 20, b); } },   // 2 and 2 make 4
    grid(g, c, b) { for (let i = 0; i < 9; i++) { const x = -45 + (i % 3) * 31, y = -45 + Math.floor(i / 3) * 31; box(g, x, y, 28, 28, 6, c); if (i === 4) line(g, [[x + 7, y + 15], [x + 12, y + 20], [x + 21, y + 9]], b, 5); } },
};
const pic = (g, id, x, y, s, c, b) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); PIC[id](g, c, b); g.restore(); };
/** The ring anchor from brand/logo.svg: [line, color, width], in a 512 square. */
const LOGO = [["M400.2 336.1 A170 170 0 0 1 111.8 336.1", AM, 30], ["M101.9 317.8 A170 170 0 0 1 101.9 174.2", "#2F66C4", 30], ["M410.1 174.2 A170 170 0 0 1 410.1 317.8", "#2F66C4", 30], ["M353 190 A112 112 0 0 1 358.3 291.6", LT, 28], ["M153.7 291.6 A112 112 0 0 1 159 190", LT, 28], ["M352 303.7 A112 112 0 0 1 160 303.7", "#F8F6F0", 28], ["M256 160 L256 344", "#F8F6F0", 28], ["M204 200 L308 200", "#F8F6F0", 24]];

/** The ring anchor, r across, with rings of light round it. */
function anchor(g, x, y, r, rings) {
    g.save(); g.translate(x, y); g.scale(r / 512, r / 512); g.translate(-256, -256); g.lineCap = "round"; for (const [k, q] of rings) { g.strokeStyle = "rgba(127,174,221," + k + ")"; g.lineWidth = 26; g.beginPath(); g.arc(256, 246, q, 0, TAU); g.stroke(); }
    LOGO.forEach(([d, c, k]) => { g.strokeStyle = c; g.lineWidth = k; g.stroke(new Path2D(d)); }); g.strokeStyle = AM; g.lineWidth = 20; g.beginPath(); g.arc(256, 122, 30, 0, TAU); g.stroke(); g.restore();
}

/* ---------- the Game list: every machine in its own color with its own picture, in its group, and a map of the hall and its rooms ---------- */
function listFace(g, w, h, L, off) {
    g.fillStyle = down(g, h, [[0, "#1B4897"], [0.55, "#0E2C66"], [1, "#081B45"]]); g.fillRect(-8, -8, w + 16, h + 16); const of = (q) => (STOPS.find((s) => s.id === q.id) || {}).g, all = Object.entries(GROUPS).map(([k, v]) => [v.t, v.c, L.filter((q) => of(q) === k)]).filter(([, , some]) => some.length), rh = Math.min(98, ((L.length > 12 ? 836 : 704) - 58 * all.length) / Math.max(1, L.length)); let y = 22;
    for (const [t, c, some] of all) {
        font(g, 800, 43, FT); mid(g, t, 28, y + 24, c, "left"); const x = 28 + g.measureText(t).width + 20; box(g, x, y + 23, w - 28 - x, 4, 2, c); y += 52;
        for (const q of some) { box(g, 24, y, w - 48, rh - 7, 18, "rgba(4,14,40,.62)"); box(g, 24, y, rh - 7, rh - 7, 18, q.c); if (PIC[q.id]) pic(g, q.id, 24 + (rh - 7) / 2, y + (rh - 7) / 2, rh * 0.68, DARK, q.c); const fs = Math.min(60, rh * 0.74); font(g, 700, fs); mid(g, fits(g, q.t, w - 76 - rh, fs, 700), 40 + rh, y + (rh - 7) / 2, "#FFFFFF", "left"); y += rh; }
        y += 6;
    }
    // the map: north is up, the same way you are looking when you read it. The hall, and each room in its group's color, open toward the hall
    const far = BAYS.length ? EAST : X, k = Math.min((h - y - 34) / (Z + NZ), (w - 60) / (far + X)), mx = w / 2 - ((far - X) / 2) * k, my = h - 20 - Z * k, at = (s) => [mx + s.x * k, my + s.z * k];
    const room = (x0, z0, x1, z1, fill, c) => { const [a, b] = at({ x: x0, z: z0 }); g.fillStyle = fill; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.rect(a, b, (x1 - x0) * k, (z1 - z0) * k); g.fill(); g.stroke(); }, gap = (a, b, c) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke(); };
    room(-X, -NZ, X, Z, "rgba(4,14,40,.75)", LT); for (const b of BAYS) { const c = GROUPS[b.g].c; room(X, b.z0, EAST, b.z1, mix(c, "#081B45", 0.68), c); gap({ x: X, z: b.o0 }, { x: X, z: b.o1 }, mix(c, "#081B45", 0.68)); } gap({ x: -62, z: Z }, { x: 62, z: Z }, "#0A1E4C"); if (STOPS.some((s) => s.id === "town")) { font(g, 700, 22); mid(g, "Town square", ...at({ x: 0, z: 420 }), LT); }   // the gaps are the doors and the openings
    for (const s of STOPS) { const [x, z] = at(s), q = (s.wide || 64) + 14; if (isCab(s)) { g.save(); g.translate(x, z); g.rotate((-s.yaw * Math.PI) / 180); box(g, (-q / 2) * k, -39 * k, q * k, 78 * k, 3, s.c); g.restore(); } else if (isTable(s)) { g.beginPath(); g.arc(x, z, (s.round ? 40 : 34) * k, 0, TAU); g.fillStyle = s.c; g.fill(); } else if (s.kind === "show") box(g, x + (s.x < 0 ? -1 : -7), z - 58 * k, 8, 116 * k, 3, s.c); else if (s.kind === "gate") { g.beginPath(); g.arc(x, z + 4, 48 * k, 0, TAU); g.strokeStyle = s.c; g.lineWidth = 5; g.stroke(); } else if (s.kind === "board") box(g, x - 150 * k, z - 6 * k, 300 * k, 40 * k, 3, AM); }
    const [px, pz] = at({ x: 0, z: 316 }); g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(px, pz, 10, 0, TAU); g.fill(); g.fillStyle = "#E5484D"; g.beginPath(); g.arc(px, pz, 6, 0, TAU); g.fill();
    if (BAYS.length) { font(g, 700, 21); mid(g, "You are here", px, pz - 23, "#FFFFFF"); } if (!off) { font(g, 700, 22); mid(g, "Scores", mx, my + (96 - NZ) * k, AM); }
}
/** The four button tops on the leaderboard's desk: arrows. */
const button = (i) => (g, w, h) => { const c = i < 2 ? AM : LT, a = g.createRadialGradient(w / 2, h * 0.38, 4, w / 2, h / 2, w * 0.62); a.addColorStop(0, mix(c, "#FFFFFF", 0.5)); a.addColorStop(0.6, c); a.addColorStop(1, mix(c, "#081B45", 0.35)); g.fillStyle = a; g.fillRect(-4, -4, w + 8, h + 8); g.translate(w / 2, h / 2); g.rotate([Math.PI, 0, -Math.PI / 2, Math.PI / 2][i]); g.fillStyle = g.strokeStyle = NV; g.lineJoin = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(22, 0); g.lineTo(-13, -21); g.lineTo(-13, 21); g.closePath(); g.fill(); g.stroke(); };

/* ---------- everything the furniture shows, on one big piece of the sheet: [x, y, w, h, how it is drawn] ---------- */
export function boards(sh, D, off) {
    const amber = (g, w, h, t, size, cups) => { g.fillStyle = down(g, h, [[0, "#FFD982"], [0.5, AM], [1, "#D98E1C"]]); g.fillRect(-4, -4, w + 8, h + 8); g.strokeStyle = "rgba(27,19,0,.5)"; g.lineWidth = 5; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 34); g.stroke(); font(g, 800, size, FT); const tw = g.measureText(t).width; mid(g, t, w / 2, h / 2, INK); if (cups) for (const q of [-1, 1]) pic(g, "cup", w / 2 + q * (tw / 2 + 78), h / 2 + 2, 84, INK); };
    const ALL = {
        list: [8, 8, 600, 1112, (g, w, h) => listFace(g, w, h, D.games || [], off)],
        name: [624, 512, 620, 124, (g, w, h) => amber(g, w, h, "Game list", 88)],
        back: [624, 652, 236, 468, (g, w, h) => { g.fillStyle = down(g, h, [[0, "#173F86"], [1, "#07173B"]]); g.fillRect(-8, -8, w + 16, h + 16); anchor(g, w / 2, h * 0.44, 170, [[0.3, 250], [0.2, 330], [0.13, 410], [0.08, 490], [0.05, 570]]); }],
        // the top of the leaderboard's desk: two groups, in the same words as the buttons beside it on the page
        desk: [624, 8, 980, 310, (g, w, h) => {
            g.fillStyle = down(g, h, [[0, "#123680"], [1, "#0A1F4F"]]); g.fillRect(-4, -4, w + 8, h + 8);
            if (off) { box(g, 18, 16, w - 36, h - 32, 30, "rgba(4,14,40,.55)"); g.strokeStyle = AM; g.lineWidth = 7; g.beginPath(); g.roundRect(18, 16, w - 36, h - 32, 30); g.stroke(); font(g, 800, 84, FT); mid(g, "Pick any machine", w / 2, h / 2, AM); return; }
            [[AM, "Which board"], [LT, "Whose scores"]].forEach(([c, t], i) => { const x = 18 + i * 480, cw = 464; box(g, x, 16, cw, h - 32, 30, "rgba(4,14,40,.55)"); g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.roundRect(x, 16, cw, h - 32, 30); g.stroke(); font(g, 800, 59, FT); mid(g, t, x + cw / 2, 246, c); for (const q of [-1, 1]) { g.fillStyle = "rgba(2,7,24,.6)"; g.beginPath(); g.arc(x + cw / 2 + q * 95, 104, 91, 0, TAU); g.fill(); } });
        }],
        crest: [624, 340, 930, 150, (g, w, h) => amber(g, w, h, off ? "Welcome" : "Leaderboard", 96, !off)],
        front: [1260, 512, 344, 192, (g, w, h) => { g.fillStyle = down(g, h, [[0, "#1D4C9E"], [1, "#0A1F4F"]]); g.fillRect(-4, -4, w + 8, h + 8); anchor(g, w / 2, h / 2 + 4, 184, [[0.32, 250], [0.2, 330], [0.12, 410]]); g.strokeStyle = "rgba(185,211,238,.35)"; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); }],
        left: [880, 652, 96, 96, button(0)], right: [992, 652, 96, 96, button(1)], up: [880, 764, 96, 96, button(2)], down: [992, 764, 96, 96, button(3)],
    }, W = 1612, H = 1128, out = {}, r = sh.put(W, H, (g) => { for (const k in ALL) { const [x, y, w, h, draw] = ALL[k]; g.save(); g.beginPath(); g.rect(x - 6, y - 6, w + 12, h + 12); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); } });
    for (const k in ALL) out[k] = part(r, W, H, ...ALL[k].slice(0, 4)); return out;
}

/** Posters: true math, drawn like old game posters. Nine of them, 320 x 448. */
export function posters(sh) {
    const P = (c, title, d) => sh.put(320, 448, (g, w, h) => { g.fillStyle = CR; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.roundRect(12, 12, w - 24, h - 100, [10, 10, 0, 0]); g.clip(); g.fillStyle = down(g, h, [[0, mix(c, "#0B1B45", 0.3)], [0.62, mix(c, "#081638", 0.74)], [1, "#060F2A"]]); g.fillRect(0, 0, w, h); d(g, w, h); g.fillStyle = c; g.fillRect(0, h - 96, w, 8); g.restore(); mid(g, fits(g, title, w - 56, 42, 800, FT), w / 2, h - 50, NV); });
    const big = (g, t, x, y, s, c = CR, al = "center") => { font(g, 800, s, FT); mid(g, t, x, y, c, al); };
    return [
        P(GR, "Rise over run", (g) => {   // up 3, over 4: a slope of 3/4, on a grid you can count
            const u = 45, x0 = 50, y0 = 224; g.strokeStyle = "rgba(255,246,223,.2)"; g.lineWidth = 2; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(x0 + i * u, y0 - 4.3 * u); g.lineTo(x0 + i * u, y0); g.stroke(); } for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(x0, y0 - i * u); g.lineTo(x0 + 5 * u, y0 - i * u); g.stroke(); }
            g.fillStyle = "rgba(242,179,61,.3)"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 4 * u, y0); g.lineTo(x0 + 4 * u, y0 - 3 * u); g.closePath(); g.fill(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = CR; g.lineWidth = 9; g.stroke(); g.strokeStyle = AM; g.lineWidth = 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 4 * u, y0 - 3 * u); g.stroke();
            g.fillStyle = CR; g.beginPath(); g.arc(x0 + 1.52 * u, y0 - 1.14 * u - 25, 19, 0, TAU); g.fill(); big(g, "4", x0 + 2 * u, y0 + 26, 36); big(g, "3", x0 + 4 * u + 24, y0 - 1.5 * u, 36);
            big(g, "slope =", 136, 302, 36); big(g, "3", 228, 281, 34, AM); g.fillStyle = AM; g.fillRect(209, 299.5, 38, 5); big(g, "4", 228, 323, 34, AM);
        }),
        P("#7FC4FF", "Perfect square", (g) => { for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { box(g, 61 + c * 33.6, 36 + r * 33.6, 29, 29, 6, r === c ? AM : (r + c) % 2 ? "#BFE0FF" : CR); } big(g, "6 \u00D7 6 = 6\u00B2 = 36", 160, 294, 37); }),
        P("#A98BFF", "Double up", (g) => {   // 1 doubled ten times
            big(g, "2", 48, 68, 50, AM, "left"); const w2 = g.measureText("2").width; big(g, "10", 50 + w2, 50, 28, AM, "left"); const w3 = g.measureText("10").width; big(g, "= 1,024", 62 + w2 + w3, 68, 50, AM, "left"); const L = ["1", "2", "4", "8", "16", "32", "64", "128", "256", "512", "1,024"], at = (i) => [[62, 135], [126, 135], [190, 135], [254, 135], [254, 197], [190, 197], [126, 197], [62, 197], [76, 262], [148, 262], [238, 262]][i]; g.strokeStyle = "rgba(255,246,223,.55)"; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); L.forEach((_, i) => { const [x, y] = at(i); if (i === 8) { g.lineTo(38, 215); g.lineTo(38, 244); } g.lineTo(x, y); }); g.stroke();
            L.forEach((t, i) => { const [x, y] = at(i), end = i === 10, r = 25; box(g, x - (end ? 48 : i > 7 ? 32 : r), y - r, end ? 96 : i > 7 ? 64 : r * 2, r * 2, r, end ? AM : mix("#A98BFF", CR, i / 12)); big(g, t, x, y, end ? 33 : i > 6 ? 25 : 29, NV); }); font(g, 600, 25); mid(g, "Ten doubles from 1", 160, 316, CR);
        }),
        P("#FF6B5E", "Triangle number", (g) => { const c = [CR, AM, "#FFB0A6", "#7FC4FF"]; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { g.fillStyle = c[r]; g.beginPath(); g.arc(160 + (i - r / 2) * 54, 58 + r * 47, 21, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.arc(153 + (i - r / 2) * 54, 51 + r * 47, 6, 0, TAU); g.fill(); } big(g, "1 + 2 + 3 + 4 = 10", 160, 296, 32); }),
        P("#F2B33D", "Same distance", (g) => {   // 3 steps left of 0 and 3 steps right of 0
            const X = (n) => 160 + n * 32, y = 172; for (const [n, c] of [[-3, "#FFB0A6"], [3, "#7FC4FF"]]) { for (let i = 0; i < 3; i++) { const a = X((n / 3) * i), b = X((n / 3) * (i + 1)); g.strokeStyle = c; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.arc((a + b) / 2, y - 12, 16, Math.PI, 0); g.stroke(); } big(g, "3 steps", X(n * 0.62), y - 58, 25, c); }
            line(g, [[26, y], [294, y]], CR, 5); for (let n = -4; n <= 4; n++) { line(g, [[X(n), y - 9], [X(n), y + 9]], CR, 4); if (n % 3 === 0) { g.fillStyle = n ? AM : CR; g.beginPath(); g.arc(X(n), y, n ? 13 : 9, 0, TAU); g.fill(); big(g, String(n).replace("-", "\u2212"), X(n), y + 40, 36, n ? AM : CR); } }
            big(g, "\u22123 + 3 = 0", 160, 292, 40);
        }),
        P("#46D08A", "Always 180\u00B0", (g) => {   // a triangle with angles of 50, 60 and 70 degrees, then the same three corners side by side on a straight line
            const rad = Math.PI / 180, A = [64, 176], B = [256, 176], b = (192 * Math.sin(60 * rad)) / Math.sin(70 * rad), Q = [A[0] + b * Math.cos(50 * rad), A[1] - b * Math.sin(50 * rad)], pie = ([x, y], r, a0, a1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a0 * rad, a1 * rad); g.closePath(); g.fill(); };
            poly(g, [A, B, Q], "rgba(255,246,223,.14)"); pie(A, 46, -50, 0, AM); pie(B, 46, 180, 240, "#7FC4FF"); pie(Q, 46, 60, 130, "#FFB0A6"); line(g, [A, B, Q, A], CR, 6);   // canvas angles run clockwise from the right
            const O = [160, 282]; pie(O, 62, 180, 230, AM); pie(O, 62, 230, 300, "#FFB0A6"); pie(O, 62, 300, 360, "#7FC4FF"); line(g, [[70, 282], [250, 282]], CR, 6); for (const [t, d] of [["50\u00B0", 205], ["70\u00B0", 265], ["60\u00B0", 330]]) big(g, t, O[0] + 41 * Math.cos(d * rad), O[1] + 41 * Math.sin(d * rad), 21, NV); font(g, 700, 25); mid(g, "50 + 70 + 60 = 180", 160, 322, CR);
        }),
        P("#FF6B5E", "Right triangle", (g) => {   // legs of 3 and 4, a long side of 5, and a square on each side you can count
            const u = 21, O = [118, 178], tiles = (x, y, ex, ey, n, c, t) => { g.save(); g.transform(ex[0], ex[1], ey[0], ey[1], x, y); g.fillStyle = c; g.fillRect(0, 0, n * u, n * u); g.strokeStyle = "rgba(8,27,69,.45)"; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * u, 0); g.lineTo(i * u, n * u); g.moveTo(0, i * u); g.lineTo(n * u, i * u); g.stroke(); } g.restore(); const m = (n * u) / 2, x2 = x + ex[0] * m + ey[0] * m, y2 = y + ex[1] * m + ey[1] * m; g.fillStyle = NV; g.beginPath(); g.arc(x2, y2, 21, 0, TAU); g.fill(); big(g, t, x2, y2, 29, c); };
            tiles(O[0], O[1], [1, 0], [0, 1], 4, "#7FC4FF", "16"); tiles(O[0], O[1], [-1, 0], [0, -1], 3, AM, "9"); tiles(O[0], O[1] - 3 * u, [0.8, 0.6], [0.6, -0.8], 5, "#FFB0A6", "25"); poly(g, [O, [O[0] + 4 * u, O[1]], [O[0], O[1] - 3 * u]], CR); line(g, [[O[0] + 13, O[1]], [O[0] + 13, O[1] - 13], [O[0], O[1] - 13]], NV, 3);
            big(g, "3\u00B2 + 4\u00B2 = 5\u00B2", 160, 308, 38);
        }),
        P("#7FC4FF", "Round trip", (g) => {   // a circle 1 across, and its edge laid out flat: 3 of them and a bit more
            const d = 82, x0 = 160 - (Math.PI * d) / 2, y = 206; g.strokeStyle = AM; g.lineWidth = 12; g.beginPath(); g.arc(160, 100, d / 2, 0, TAU); g.stroke(); line(g, [[160 - d / 2, 100], [160 + d / 2, 100]], CR, 5); big(g, "1", 160, 78, 28);
            line(g, [[x0, y], [x0 + Math.PI * d, y]], AM, 12); for (let i = 0; i <= 3; i++) line(g, [[x0 + i * d, y - 18], [x0 + i * d, y + 18]], CR, 5); for (let i = 0; i < 3; i++) big(g, "1", x0 + (i + 0.5) * d, y + 34, 28); big(g, "\u03C0 \u2248 3.14", 160, 298, 42);
        }),
        P("#3FD6C8", "Twice as wide", (g) => {   // a 1 by 1 square and a 2 by 2 square: sides doubled, area times 4
            const u = 78, y = 214; box(g, 32, y - u, u - 3, u - 3, 6, AM); for (let i = 0; i < 4; i++) box(g, 132 + (i % 2) * u, y - 2 * u + Math.floor(i / 2) * u, u - 3, u - 3, 6, i % 3 ? "#8FE9DF" : CR); big(g, "1", 32 + u / 2, y - u / 2, 40, NV); for (let i = 0; i < 4; i++) big(g, String(i + 1), 132 + ((i % 2) + 0.5) * u, y - 2 * u + (Math.floor(i / 2) + 0.5) * u, 40, NV);
            big(g, "sides \u00D7 2", 160, 258, 32); big(g, "area \u00D7 4", 160, 304, 36, AM);
        }),
    ];
}

/** The small board beside the front door: what is out on the town square. sea: is there a ferry for this class? */
export const outBoard = (sh, sea) => sh.put(216, 400, (g, w, h) => {
    g.fillStyle = down(g, h, [[0, "#1B4897"], [1, "#081B45"]]); g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = AM; g.fillRect(0, 0, w, 78); mid(g, fits(g, "Outside", w - 36, 46, 800, FT), w / 2, 40, INK);
    const L = [["Wardrobe", "#A98BFF"], ["Main Lobby", SKY], ...(sea ? [["Ferry", "#3FD6C8"]] : [])], rh = 298 / L.length; L.forEach(([t, c], i) => { const y = 90 + i * rh, m = y + (rh - 10) / 2; box(g, 12, y, w - 24, rh - 10, 18, "rgba(4,14,40,.6)"); box(g, 12, y, 14, rh - 10, 7, c); mid(g, fits(g, t, w - 62, 38, 700, FT), 38, m, "#FFFFFF", "left"); });
});

/* ---------- light: these are added to whatever is behind them, so black means nothing ---------- */
/** Neon words: a soft spill, a colored tube, a hot middle. */
export function neon(sh, t, c, w, h, size) {
    return sh.put(w, h, (g) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h); fits(g, t, w - 64, size, 700, FT); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = g.lineCap = "round"; const m = g.measureText(t), y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        g.shadowColor = c; for (const [b, a, l] of [[30, 0.5, 5], [14, 0.7, 5]]) { g.shadowBlur = b; g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = l; g.strokeText(t, w / 2, y); } g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 5.5; g.strokeText(t, w / 2, y); g.fillStyle = mix(c, "#FFFFFF", 0.7); g.fillText(t, w / 2, y); g.fillStyle = "#FFFFFF"; g.globalAlpha = 0.55; g.fillText(t, w / 2, y);
    });
}
/** The ring anchor from brand/logo.svg, as light. */
export function neonLogo(sh, s = 300) {
    return sh.put(s, s, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, s, s); g.scale(s / 512, s / 512); g.lineCap = "round"; const draw = (k, f, blur) => { LOGO.forEach(([d, c, w]) => { g.strokeStyle = f(c); g.shadowColor = c; g.shadowBlur = blur; g.lineWidth = w * k; g.stroke(new Path2D(d)); }); g.shadowColor = AM; g.strokeStyle = f(AM); g.lineWidth = 22 * k; g.beginPath(); g.arc(256, 122, 30, 0, TAU); g.stroke(); }; draw(0.72, (c) => c, 26); draw(0.26, (c) => mix(c, "#FFFFFF", 0.75), 0); });
}
/** Glows, light on a wall and the shine on glass: [x, y, w, h]. */
const LIT = { am: [0, 0, 64, 64], cr: [68, 0, 64, 64], sky: [136, 0, 64, 64], wash: [0, 72, 160, 80], sheen: [168, 72, 80, 120] };
export function lights(sh) {
    const r = sh.put(256, 200, (g) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, 256, 200); const on = (k, f) => { const [x, y, w, h] = LIT[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, a = (c, k) => c + Math.round(k * 255).toString(16).padStart(2, "0");
        for (const [k, c] of [["am", "#FFB23A"], ["cr", "#FFDFA6"], ["sky", "#5FB4FF"]]) on(k, (w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2 - 2); [[0, 0.62], [0.25, 0.3], [0.55, 0.08], [1, 0]].forEach(([o, v]) => q.addColorStop(o, a(c, v))); g.fillStyle = q; g.fillRect(0, 0, w, w); });
        on("wash", (w, h) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); [[0, 0.5], [0.3, 0.26], [0.65, 0.07], [1, 0]].forEach(([o, v]) => q.addColorStop(o, a("#FFB84A", v))); g.translate(w / 2, 0); g.scale(w / 2 - 2, h - 3); g.fillStyle = q; g.fillRect(-1, 0, 2, 1); });
        on("sheen", (w, h) => { g.fillStyle = down(g, h, [[0, a("#CFE4FF", 0.1)], [1, a("#CFE4FF", 0)]]); g.beginPath(); g.moveTo(w * 0.62, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * 0.1, h); g.fill(); });
    }), out = {}; for (const k in LIT) out[k] = part(r, 256, 200, ...LIT[k]); return out;
}

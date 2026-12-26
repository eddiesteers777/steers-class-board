/* Anchor Board — the pictures on the outside of Tip Tide Arena (Dec 26 2026), all painted here on one 1024 sheet, so there is nothing to download.

   arenaArt(names) -> where each picture is on the sheet (js/hallKit.js sheet()):
     name      1000 x 150  HARBOR HOOPS in lit letters, for over the door, the bridge and the ticket stand
     hall      1000 x 150  the lit concourse behind the glass; its two ends meet, so it goes round the building
     b1 to b4  240 x 420   the tall banners: 1 on 1, 2 on 2, 3 on 3, the 3-point contest
   Its brushes (disc, shape, path, fade, glow, slant, kid, ground, foot, swoosh) paint js/bowlArt.js too.
   Used by js/arenaHouse.js, js/arenaBridge.js, js/arenaIsle.js. */
import { FT } from "./townKit.js?v=9";
const TAU = Math.PI * 2, NAVY = "#14387E", DEEP = "#081B45", INK = "#050F2B", RED = "#B3263A", BLUE = "#1D4FB8", GOLD = "#F2B33D", ORANGE = "#D9702A", CREAM = "#FFF3D6";

/* ---------- pieces ---------- */
export const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const shape = (g, c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
export const path = (g, c, w, p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
export const fade = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
export const glow = (g, x, y, r, c, a = 1) => { g.save(); g.globalAlpha *= a; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c + "00"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
/** Slanted words with their capitals exactly h tall and w wide at most, middle at x, y. run(put): put(color, dx, dy) lays them down once more. */
export function slant(g, t, x, y, w, h, run, lean = 0.2) {
    g.save(); g.font = `800 100px ${FT}`; g.textBaseline = "alphabetic"; g.textAlign = "center"; const m = g.measureText(t), cap = g.measureText("H").actualBoundingBoxAscent || 70, k = h / cap, s = Math.min(k * 1.25, (w - h * lean) / m.width);
    g.translate(x, y + h / 2); g.transform(1, 0, -lean, 1, -h * lean * 0.5, 0); run((c, dx = 0, dy = 0) => { g.save(); g.translate(dx, dy); g.scale(s, k); g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); }); g.restore();
}
/** A ball with its seams, turned a. */
function ball(g, x, y, r, a = 0.5, { skin = ORANGE, seam = INK, w = 0.1 } = {}) {
    disc(g, x, y, r, skin); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); disc(g, x - r * 0.35, y - r * 0.4, r * 0.95, "rgba(255,196,120,.30)"); g.translate(x, y); g.rotate(a); g.strokeStyle = seam; g.lineWidth = r * w; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 1.28, 0, r * 0.86, 0, TAU); g.stroke(); } g.restore();
}
/** A kid in the game's own shape (big round head, short legs), all in one dark color but for the kit. p: the joints. c: { ink, kit, trim, shoe }. */
export function kid(g, p, c) {
    const L = (w, ...q) => path(g, c.ink, w, q), shoe = ([x, y, a], b) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = b; g.beginPath(); g.roundRect(-10, -8, 32, 17, [9, 12, 5, 5]); g.fill(); g.fillStyle = c.ink; g.fillRect(-10, 5.4, 32, 3.6); g.restore(); };
    const leg = ([h, k, f]) => { L(17, h, k, f); const q = [h[0] + (k[0] - h[0]) * 0.72, h[1] + (k[1] - h[1]) * 0.72]; path(g, c.kit, 27, [h, q]); path(g, c.trim, 4, [[q[0] - 11, q[1] + 8], [q[0] + 11, q[1] + 8]].map(([x, y]) => { const a = Math.atan2(k[1] - h[1], k[0] - h[0]) - Math.PI / 2, dx = x - q[0], dy = y - q[1]; return [q[0] + dx * Math.cos(a) - dy * Math.sin(a), q[1] + dx * Math.sin(a) + dy * Math.cos(a)]; })); };
    const arm = (q) => { L(15, ...q); disc(g, ...q[q.length - 1], 9.5, c.ink); };
    arm(p.armB); leg(p.legB); shoe(p.footB, c.shoe); leg(p.legA); shoe(p.footA, c.shoe);
    const [t, b] = p.body, a = Math.atan2(b[1] - t[1], b[0] - t[0]) - Math.PI / 2, n = Math.hypot(b[0] - t[0], b[1] - t[1]); L(20, t, [p.head[0], p.head[1] + 10]);
    g.save(); g.translate(...t); g.rotate(a); g.fillStyle = c.kit; g.beginPath(); g.moveTo(-22, -4); g.quadraticCurveTo(-12, -13, -8, -12); g.quadraticCurveTo(0, -2, 8, -12); g.quadraticCurveTo(12, -13, 22, -4); g.quadraticCurveTo(17, 20, 19, n + 8); g.lineTo(-19, n + 8); g.quadraticCurveTo(-17, 20, -22, -4); g.fill();
    g.fillStyle = c.trim; g.fillRect(-18.5, n - 1, 37, 4.4); if (p.no) { g.font = `800 31px ${FT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.no, 0, n * 0.46); } g.restore();
    g.save(); g.translate(p.head[0], p.head[1]); g.rotate(p.head[2] || 0); const s = p.flip ? -1 : 1; g.scale(s, 1); disc(g, 0, 0, 28, c.ink); g.fillStyle = c.ink; if (p.hair === "puff") { disc(g, -19, -22, 14, c.ink); disc(g, -5, -10, 27, c.ink); } else if (p.hair === "tail") { for (let i = 0; i <= 16; i++) { const t = i / 16; disc(g, -24 - 30 * t - 6 * Math.sin(t * 3), -20 - 14 * Math.sin(t * 2.6) + 30 * t * t, 5 + 7 * Math.sin(0.5 + t * 2.4), c.ink); } disc(g, -3, -4, 29, c.ink); } else { for (let i = 0; i < 7; i++) disc(g, Math.cos(2.7 + i * 0.52) * 23, Math.sin(2.7 + i * 0.52) * 23 - 3, 10.5, c.ink); }
    g.save(); g.beginPath(); g.arc(-2, -4, 30, 0, TAU); g.clip(); g.strokeStyle = c.trim; g.lineWidth = 7; g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(0, -17, 34, -9); g.stroke(); g.restore(); g.restore();
    arm(p.armA);
}
/** The hoop from the side it is thrown at: ring at x, y, half as wide as r. back: only what is behind the ball. */
function ring(g, x, y, r, w, { back = false, net = CREAM, rim = ORANGE, deep = 1.25, rows = 4, n = 6 } = {}) {
    const f = 0.27; g.lineCap = "round"; if (back) { g.strokeStyle = "#9C4414"; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * f, 0, Math.PI, TAU); g.stroke(); return; }
    const at = (i, k) => { const u = i / n * 2 - 1, q = 1 - 0.42 * Math.sin(Math.min(1, k * 1.1) * Math.PI / 2); return [x + u * r * 0.97 * q, y + k * r * deep + Math.sqrt(Math.max(0, 1 - u * u)) * r * f * q]; }; g.strokeStyle = net; g.lineWidth = w * 0.52; g.lineJoin = "round";
    for (let j = 0; j < rows; j++) for (let q = (j % 2) * 0.5; q <= n; q++) for (const d of [-0.5, 0.5]) if (q + d >= 0 && q + d <= n) { g.beginPath(); g.moveTo(...at(q, j / rows)); g.lineTo(...at(q + d, (j + 1) / rows)); g.stroke(); }
    g.strokeStyle = rim; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * f, 0, 0, Math.PI); g.stroke();
}

/* ---------- the name ---------- */
function name(g, W, H) {
    g.fillStyle = fade(g, 0, 0, 0, H, "#123377", DEEP, "#040D26"); g.fillRect(0, 0, W, H);
    glow(g, W / 2, H / 2, 420, "#2F62CE", 0.35); g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 16); g.stroke();
    slant(g, "HARBOR HOOPS", W / 2, H / 2, 730, 84, (put) => { g.shadowColor = "#FFB03A"; for (const b of [34, 18, 9]) { g.shadowBlur = b; put("#FFB03A"); } g.shadowBlur = 0; put("#B4551A", 3, 4); put("#FFFFFF"); });
    for (const x of [70, W - 70]) { glow(g, x, H / 2, 74, "#FFB03A", 0.5); ball(g, x, H / 2, 42, 0.5, { skin: "#EF8433", w: 0.11 }); }
}

/* ---------- the concourse ---------- */
function hall(g, W, H) {
    const each = (f) => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } }, FL = 124, box = (x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    /* walls, ceiling, floor */
    g.fillStyle = fade(g, 0, 0, 0, H, "#8E4A1C", "#D98B3A", "#F6BF6A", "#E39A48"); g.fillRect(0, 0, W, H); g.fillStyle = fade(g, 0, 0, 0, 24, "#3A2019", "#7A4120"); g.fillRect(0, 0, W, 20); g.fillStyle = "#FFE3A3"; g.fillRect(0, 19, W, 2.4);
    g.fillStyle = fade(g, 0, FL, 0, H, "#B8692C", "#6E3818"); g.fillRect(0, FL, W, H); g.fillStyle = "rgba(90,40,14,.55)"; g.fillRect(0, FL - 5, W, 5); g.fillStyle = NAVY; g.fillRect(0, 86, W, 3); g.fillRect(0, 91, W, 1.4);
    /* the doors to the seats: the court's cool light comes out of them */
    const door = (x, t) => { box(x - 41, 38, 82, FL - 38, "#4A2412", 4); const q = fade(g, 0, 44, 0, FL, "#BFE0FF", "#5B9BEA", "#1B438F"); box(x - 34, 45, 68, FL - 45, q, 2); g.fillStyle = "#0D2458"; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) disc(g, x - 27 + i * 13.5 + (j % 2) * 5 - 2, 84 + j * 9, 4.4, ["#10295F", "#183A80", "#0D2458"][(i + j) % 3]); g.fillStyle = "#E9B873"; g.fillRect(x - 34, 111, 68, FL - 111);
        glow(g, x, 66, 40, "#FFFFFF", 0.6); shape(g, "rgba(196,222,255,.5)", [[x - 34, FL], [x + 34, FL], [x + 56, H], [x - 56, H]]); box(x - 41, 26, 82, 15, DEEP, 3); g.fillStyle = CREAM; g.font = `800 11px ${FT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, 34); };
    door(125, "COURT  A"); door(625, "COURT  B");
    /* the snack stand */
    { const x = 296, w = 158; box(x, 46, w, FL - 46, "#5A2A14", 3); box(x + 6, 58, w - 12, 34, "#FFDF9C"); g.fillStyle = "#C46A2B"; g.fillRect(x + 6, 74, w - 12, 2.4); for (let i = 0; i < 9; i++) { box(x + 14 + i * 9, 65, 6, 9, [RED, BLUE, ORANGE][i % 3], 1.5); } box(x + 104, 62, 38, 30, "#B3263A", 2); box(x + 108, 66, 30, 20, "#FFF6DA"); for (let i = 0; i < 14; i++) disc(g, x + 111 + (i % 7) * 4, 82 - ((i * 7) % 9), 2.8, i % 3 ? "#FFE28A" : "#FFFFFF");
        box(x - 5, 92, w + 10, 7, CREAM, 2); box(x, 99, w, FL - 99, NAVY); ball(g, x + w / 2, 111, 9, 0.5, { w: 0.13 }); const n = 10, s = (w + 16) / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? CREAM : RED; g.beginPath(); g.moveTo(x - 2 + (i * w) / n * 1.025, 42); g.lineTo(x - 2 + ((i + 1) * w) / n * 1.025, 42); g.lineTo(x - 8 + (i + 1) * s, 57); g.arc(x - 8 + (i + 0.5) * s, 57, s / 2, 0, Math.PI); g.closePath(); g.fill(); }
        box(x + 32, 24, w - 64, 17, DEEP, 3); g.fillStyle = GOLD; g.font = `800 12.5px ${FT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SNACK  DOCK", x + w / 2, 33.4); }
    /* jerseys in frames */
    const jersey = (x, c, t, no) => { box(x - 20, 34, 40, 47, "#3E1E10", 2); box(x - 16.5, 37.5, 33, 40, CREAM); g.fillStyle = c; g.beginPath(); g.moveTo(x - 7, 41); g.quadraticCurveTo(x, 50, x + 7, 41); g.lineTo(x + 12, 43); g.quadraticCurveTo(x + 9, 52, x + 12.5, 57); g.lineTo(x + 12.5, 74); g.lineTo(x - 12.5, 74); g.lineTo(x - 12.5, 57); g.quadraticCurveTo(x - 9, 52, x - 12, 43); g.closePath(); g.fill(); g.fillStyle = t; g.font = `800 15px ${FT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(no, x, 63); glow(g, x, 40, 26, "#FFF0C0", 0.5); };
    jersey(526, RED, CREAM, "7"); jersey(718, BLUE, CREAM, "12"); jersey(790, GOLD, DEEP, "3"); jersey(838, RED, CREAM, "24"); jersey(886, NAVY, GOLD, "8"); jersey(214, BLUE, GOLD, "5");
    /* a long bench under them, and a bin of balls */
    box(772, 104, 132, 6, "#4A2412", 2); for (const x of [780, 838, 890]) box(x, 109, 6, 15, "#4A2412"); { const x = 944; for (let i = 0; i < 4; i++) ball(g, x - 15 + i * 10, 97 - (i % 2) * 4, 7.5, i, { w: 0.13 }); g.strokeStyle = DEEP; g.lineWidth = 3; g.strokeRect(x - 22, 98, 44, 24); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - 22 + i * 8.8, 98); g.lineTo(x - 22 + i * 8.8, 122); g.stroke(); } }
    /* columns, dark against the light, one of them where the ends meet */
    each(() => { for (const x of [0, 252, 494, 748]) { g.fillStyle = fade(g, x - 11, 0, x + 11, 0, "#0B1E4C", "#23509F", "#0B1E4C"); g.fillRect(x - 11, 0, 22, H - 14); box(x - 15, H - 20, 30, 10, "#071435", 2); box(x - 15, 14, 30, 7, GOLD, 2); } });
    /* lamps on their cords */
    each(() => { for (const x of [62, 188, 330, 420, 562, 688, 814, 936]) { g.fillStyle = "#2A1510"; g.fillRect(x - 0.8, 0, 1.6, 12); shape(g, INK, [[x - 3, 9], [x + 3, 9], [x + 12, 19], [x - 12, 19]]); glow(g, x, 24, 44, "#FFE9A8", 0.75); box(x - 8, 18, 16, 5, "#FFFDF0", 2.5); } });
    /* kids going to the game: h tall from the floor at y, s which way */
    const walk = (x, y, h, s, c, { hold = 0, bag = 0, hair = 0, stand = 0 } = {}) => { g.save(); g.translate(x, y); g.scale((s * h) / 100, h / 100); g.globalAlpha = 0.28; g.fillStyle = "#3A1608"; g.beginPath(); g.ellipse(0, 1, 24, 4, 0, 0, TAU); g.fill(); g.globalAlpha = 1; const k = stand ? 0.35 : 1;
        path(g, c, 10, [[0, -34], [-9 * k, -18], [-17 * k, -4]]); path(g, c, 10, [[0, -34], [9 * k, -19], [13 * k, -4]]); box(-22 * k - 1, -7, 15, 7, c, 3); box(13 * k - 4, -7, 16, 7, c, 3); g.fillStyle = c; g.beginPath(); g.roundRect(-13, -64, 26, 36, 10); g.fill(); if (bag) box(-22, -62, 13, 26, c, 6); path(g, c, 8, hold === 2 ? [[4, -58], [15, -48], [20, -62]] : hold ? [[4, -58], [8, -44], [18, -42]] : [[2, -58], [-8, -46], [-10, -33]]); disc(g, 0, -80, 17, c); if (hair === 1) { disc(g, -4, -86, 17, c); disc(g, -18, -93, 7, c); } if (hair === 2) { g.beginPath(); g.moveTo(-10, -92); g.quadraticCurveTo(-32, -88, -27, -62); g.quadraticCurveTo(-18, -66, -12, -72); g.fill(); } if (hair === 3) { g.beginPath(); g.roundRect(-3, -90, 25, 6, 3); g.fill(); } if (hold) { ball(g, hold === 2 ? 21 : 22, hold === 2 ? -74 : -46, 10.5, 0.4, { w: 0.14 }); } g.restore(); };
    const A = "#1A0D1E", B = "#2A1326"; walk(82, 138, 82, 1, A, { hold: 1 }); walk(176, 135, 72, -1, B, { hair: 2, bag: 1 }); walk(332, 134, 74, 1, B, { hair: 3, stand: 1 }); walk(366, 137, 80, 1, A, { hair: 1, stand: 1 }); walk(560, 139, 84, -1, A, { hold: 2, hair: 3 }); walk(598, 135, 70, -1, B, { hair: 1 }); walk(690, 138, 80, -1, A, { hair: 2, hold: 1 }); walk(800, 135, 72, 1, B, { bag: 1 }); walk(868, 139, 84, 1, A, { hair: 1, hold: 1 }); walk(462, 136, 74, 1, B, { hair: 2 });
    /* the glass: two soft streaks of the evening sky */
    for (const x of [30, 520]) { shape(g, "rgba(190,220,255,.09)", [[x + 150, 0], [x + 230, 0], [x + 130, H], [x + 50, H]]); shape(g, "rgba(190,220,255,.07)", [[x + 250, 0], [x + 274, 0], [x + 174, H], [x + 150, H]]); }
}

/* ---------- the banners ---------- */
/** What they share: two colors cut on the slant, dots that fade, a big disc behind the player, the words on a dark foot. */
export function ground(g, W, H, { bg, cut, sun, foot = DEEP, line, ink = CREAM, words, x = 122, y = 150, r = 98 }) {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); shape(g, cut, [[W, 0], [W, H], [W * 0.18, H], [W * 0.86, 0]]);
    g.fillStyle = "rgba(255,255,255,.16)"; for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) { const s = 3.6 - j * 0.3; if (s > 0.4) { g.beginPath(); g.arc(10 + i * 14 + (j % 2) * 7, 12 + j * 12, s, 0, TAU); g.fill(); } }
    disc(g, x, y, r, sun); g.strokeStyle = sun; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 9, 0, TAU); g.stroke();
    words && (g._foot = () => { shape(g, line, [[0, 334], [W, 306], [W, 316], [0, 344]]); shape(g, foot, [[0, 341], [W, 313], [W, H], [0, H]]); const two = words[1]; slant(g, words[0], W / 2, two ? 364 : 372, 212, two ? 35 : 54, (put) => { put("rgba(0,0,0,.45)", 3, 4); put(ink); }); if (two) slant(g, two, W / 2, 399, 196, 18, (put) => put(line)); });
}
export const foot = (g) => { g._foot(); delete g._foot; };
export const swoosh = (g, c, w, x, y, r, a, b) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
function one(g, W, H) {   // driving past you, low
    ground(g, W, H, { bg: RED, cut: "#8E1A2D", sun: GOLD, line: GOLD, words: ["1 ON 1"], x: 116, y: 158 });
    for (const [y, a, b] of [[150, 4, 44], [176, -4, 30], [206, 6, 38]]) path(g, CREAM, 5, [[a, y], [b, y]]);
    kid(g, { head: [138, 96, 0.12], hair: "puff", no: "", body: [[124, 142], [98, 196]], armB: [[130, 142], [160, 170], [192, 160]], armA: [[118, 144], [120, 186], [158, 206]], legB: [[96, 206], [60, 238], [34, 284]], footB: [32, 290, 0.5], legA: [[102, 208], [146, 238], [138, 288]], footA: [138, 298, 0] }, { ink: INK, kit: CREAM, trim: RED, shoe: CREAM });
    ball(g, 188, 268, 24, 0.7); swoosh(g, CREAM, 4, 168, 268, 50, -0.75, -0.1 ); foot(g);
}
function two(g, W, H) {   // the jump shot, a friend open behind
    ground(g, W, H, { bg: BLUE, cut: NAVY, sun: "#7FB2F2", line: ORANGE, words: ["2 ON 2"], x: 126, y: 152 });
    g.save(); g.translate(198, 118); g.scale(0.68, 0.68); g.translate(-120, -80); kid(g, { head: [112, 104, 0], hair: "puff", flip: true, body: [[112, 156], [112, 214]], armB: [[126, 154], [154, 126], [150, 84]], armA: [[98, 154], [72, 128], [74, 86]], legB: [[120, 222], [128, 262], [134, 306]], footB: [132, 312, 0], legA: [[104, 222], [94, 262], [90, 306]], footA: [84, 312, 0] }, { ink: "#0C2A66", kit: "#2F6BD8", trim: "#7FB2F2", shoe: "#7FB2F2" }); g.restore();
    g.save(); g.translate(-4, -9); kid(g, { head: [92, 112, -0.12], hair: "curl", no: "", body: [[88, 160], [90, 220]], armB: [[74, 158], [88, 116], [112, 74]], armA: [[104, 158], [138, 132], [134, 84]], legB: [[82, 230], [64, 262], [44, 296]], footB: [44, 302, 0.9], legA: [[98, 230], [106, 268], [92, 306]], footA: [94, 312, 0.7] }, { ink: INK, kit: ORANGE, trim: CREAM, shoe: CREAM });
    ball(g, 130, 52, 25, 0.3); g.restore(); foot(g);
}
function three(g, W, H) {   // the dunk
    ground(g, W, H, { bg: GOLD, cut: ORANGE, sun: CREAM, line: RED, words: ["3 ON 3"], x: 112, y: 158 });
    g.fillStyle = DEEP; g.fillRect(224, 16, 9, 116); g.fillRect(212, 100, 16, 8); ring(g, 176, 104, 38, 8, { back: true });
    kid(g, { head: [94, 110, -0.2], hair: "tail", no: "", body: [[84, 158], [62, 210]], armB: [[70, 158], [36, 168], [22, 134]], armA: [[98, 156], [142, 128], [158, 74]], legB: [[58, 218], [48, 260], [20, 280]], footB: [18, 283, 1.0], legA: [[68, 220], [112, 226], [108, 272]], footA: [108, 280, 0.25] }, { ink: INK, kit: BLUE, trim: CREAM, shoe: RED });
    disc(g, 172, 66, 27.5, INK); ball(g, 172, 66, 25, 0.2); disc(g, 156, 62, 9.5, INK); ring(g, 176, 104, 38, 8, { net: NAVY, rim: RED }); foot(g);
}
function contest(g, W, H) {   // nothing but net
    ground(g, W, H, { bg: NAVY, cut: DEEP, sun: BLUE, line: GOLD, words: ["3-POINT", "CONTEST"], x: 120, y: 150, r: 104 });
    for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + 0.1; if (Math.sin(a) < 0.3) shape(g, i % 2 ? GOLD : CREAM, [[120 + Math.cos(a - 0.035) * 88, 118 + Math.sin(a - 0.035) * 88], [120 + Math.cos(a + 0.035) * 88, 118 + Math.sin(a + 0.035) * 88], [120 + Math.cos(a) * 122, 118 + Math.sin(a) * 122]]); }
    ring(g, 120, 158, 78, 13, { back: true }); ball(g, 120, 122, 55, 0.45, { skin: "#E67E30" }); ring(g, 120, 158, 78, 13, { deep: 1.6, rows: 5, n: 7, net: CREAM, rim: "#F0722A" }); foot(g);
}

export function arenaArt(names) {
    return { name: names.put(1000, 150, name), hall: names.put(1000, 150, hall), b1: names.put(240, 420, one), b2: names.put(240, 420, two), b3: names.put(240, 420, three), b4: names.put(240, 420, contest) };
}

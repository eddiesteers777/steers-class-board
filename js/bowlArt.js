/* Anchor Board — the pictures on the outside of Full Tide Stadium (Dec 26 2026), all painted here on one 1024 sheet with the arena's own brushes (js/arenaArt.js), so there is nothing to download.

   bowlArt(names) -> where each picture is on the sheet (js/hallKit.js sheet()):
     name      1000 x 150  FULL TIDE STADIUM in lit letters, for over the goal and the bridge
     crowd     1000 x 150  a stand full of people, their shirts making a wave; its two ends meet, so it goes round the stadium
     led       1000 x 28   the lit boards round the pitch; its two ends meet too
     b1 to b4  200 x 350   the club's banners: 5 v 5, 11 v 11, the penalty shootout, the match itself
     tickets   180 x 40    over the scarf stand;  plate 180 x 27 under the big ball
     pitch     480 x 300   the pitch from above, all its lines
   nameOf(o), crowdOf(o), ledOf(list), small(words, o), flag(names, paint): the same brushes for another stadium's pictures (js/ridgeArt.js, Dec 27).
   Used by js/bowlHouse.js, js/bowlBridge.js, js/bowlIsle.js. */
import { FT } from "./townKit.js?v=9";
import { disc, shape, path, fade, glow, slant, kid, ground, foot, swoosh } from "./arenaArt.js?v=3";
const TAU = Math.PI * 2, NAVY = "#0E2F7A", DEEP = "#081B45", INK = "#050F2B", RED = "#D9483B", BLUE = "#1D4FB8", SKY = "#7FC4FF", GOLD = "#F2B33D", GREEN = "#2FA35A", CREAM = "#FFF6DF";

/** A soccer ball, turned a: one dark panel in its middle, five round the edge, the seams between. */
export function football(g, x, y, r, a = 0, ink = DEEP) {
    disc(g, x, y, r, "#F7F5EC"); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); disc(g, x + r * 0.4, y + r * 0.5, r * 0.95, "rgba(20,40,90,.14)"); g.translate(x, y); g.rotate(a); g.strokeStyle = ink; g.lineWidth = Math.max(1.1, r * 0.07); const five = (cx, cy, s, t) => shape(g, ink, Array.from({ length: 5 }, (_, i) => [cx + s * Math.cos(t + (i * TAU) / 5), cy + s * Math.sin(t + (i * TAU) / 5)]));
    five(0, 0, r * 0.36, -Math.PI / 2); for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + (i * TAU) / 5, c = Math.cos(t), s = Math.sin(t); five(c * r * 0.98, s * r * 0.98, r * 0.34, t + Math.PI); g.beginPath(); g.moveTo(c * r * 0.36, s * r * 0.36); g.lineTo(c * r * 0.68, s * r * 0.68); g.stroke(); const u = t + TAU / 10; g.beginPath(); g.moveTo(Math.cos(t + 0.42) * r * 0.8, Math.sin(t + 0.42) * r * 0.8); g.lineTo(Math.cos(u) * r * 0.66, Math.sin(u) * r * 0.66); g.lineTo(Math.cos(u + TAU / 10 - 0.42) * r * 0.8, Math.sin(u + TAU / 10 - 0.42) * r * 0.8); g.moveTo(Math.cos(u) * r * 0.66, Math.sin(u) * r * 0.66); g.lineTo(Math.cos(u) * r, Math.sin(u) * r); g.stroke(); } g.restore();
}

/* ---------- the name ---------- */
export const nameOf = ({ t = "FULL TIDE STADIUM", bg = ["#143A86", DEEP, "#040D26"], halo = "#2F62CE", sea = "63,196,230", line = GOLD, lit = "#FFC24A", shade = "#0B2A6B", ball = football } = {}) => (g, W, H) => {
    g.fillStyle = fade(g, 0, 0, 0, H, ...bg); g.fillRect(0, 0, W, H); glow(g, W / 2, H / 2, 420, halo, 0.4);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); for (const [y, h, c] of [[112, 11, `rgba(${sea},.30)`], [126, 9, `rgba(${sea},.42)`]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + h * Math.sin((x / W) * TAU * 7 + y)); g.lineTo(W, H); g.fill(); } g.restore();
    g.strokeStyle = line; g.lineWidth = 5; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 16); g.stroke();
    slant(g, t, W / 2, H / 2 - 2, 782, 80, (put) => { g.shadowColor = lit; for (const b of [34, 18, 9]) { g.shadowBlur = b; put(lit); } g.shadowBlur = 0; put(shade, 3, 4); put("#FFFFFF"); });
    for (const x of [62, W - 62]) { glow(g, x, H / 2, 70, "#FFFFFF", 0.4); ball(g, x, H / 2, 38, x < W / 2 ? -0.3 : 0.3); }
};

/* ---------- the stands ---------- */
/** c: [the wave's gold, four shirts]; bg; flag: three stripes. */
export const crowdOf = ({ bg = ["#0A1C48", "#12316F"], c: [crest, ...shirt] = [GOLD, "#2D5FC4", SKY, "#1B3F92", "#3FB4DC"], flag: three = [DEEP, GOLD, CREAM] } = {}) => (g, W, H) => {
    g.fillStyle = fade(g, 0, 0, 0, H, ...bg); g.fillRect(0, 0, W, H); let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, rows = 12, h = H / rows, aisle = 125, skin = ["#F2C9A4", "#D9A273", "#A9744B", "#7A4E30", "#5A3824", "#E8B58C"], hair = ["#2A1B14", "#1A1216", "#5B3A22", "#8A5A2B", "#D9B36A"];
    for (let r = 0; r < rows; r++) { const y = r * h, k = 0.62 + 0.42 * (r / rows); g.fillStyle = `rgba(4,12,36,${0.4 - 0.2 * (r / rows)})`; g.fillRect(0, y + h - 3, W, 3);
        for (let x = 5 + (r % 2) * 5; x < W; x += 10.4) { const ax = x % aisle; if (ax < 9) continue; if (rnd() < 0.05) continue; const wave = 6.1 + 2.5 * Math.sin((x / W) * TAU * 3) - r, c = Math.abs(wave) < 0.75 ? "#FFFFFF" : Math.abs(wave - 1.6) < 0.75 ? crest : wave > 1.6 ? (rnd() > 0.25 ? shirt[0] : shirt[1]) : rnd() > 0.3 ? shirt[2] : shirt[3], px = x + (rnd() - 0.5) * 1.6, py = y + 5 + (rnd() - 0.5) * 1.8, up = rnd() > 0.78;
            g.globalAlpha = 1; g.fillStyle = c; g.beginPath(); g.roundRect(px - 4.6, py + 1.6, 9.2, 9, 3); g.fill(); if (up) { g.strokeStyle = skin[(rnd() * 6) | 0]; g.lineWidth = 1.7; g.beginPath(); g.moveTo(px - 4, py + 4); g.lineTo(px - 5.4, py - 4); g.moveTo(px + 4, py + 4); g.lineTo(px + 5.4, py - 4); g.stroke(); } disc(g, px, py - 0.6, 3.3, skin[(rnd() * 6) | 0]); g.fillStyle = hair[(rnd() * 5) | 0]; g.beginPath(); g.arc(px, py - 1.2, 3.4, Math.PI, TAU); g.fill(); g.fillStyle = `rgba(4,12,40,${(1 - k) * 0.95})`; g.fillRect(px - 5.4, py - 5, 10.8, 15); } }
    for (let x = 4.5; x < W; x += aisle) { g.fillStyle = "#C9CFDB"; for (let j = 0; j < rows * 2; j++) { g.globalAlpha = j % 2 ? 0.75 : 0.45; g.fillRect(x - 4.5, (j * H) / rows / 2, 9, H / rows / 2 - 0.6); } } g.globalAlpha = 1;
    for (const [x, y, t] of [[220, 96, 0.12], [470, 70, -0.1], [720, 108, 0.08], [905, 60, -0.06]]) { g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = three[0]; g.fillRect(-26, -9, 52, 18); g.fillStyle = three[1]; g.fillRect(-26, -9, 17.3, 18); g.fillStyle = three[2]; g.fillRect(-8.6, -9, 17.3, 18); g.restore(); }   // three-striped flags held up over their heads
};
export const ledOf = (T = [["FULL TIDE STADIUM", DEEP, "#FFFFFF"], ["HARBOR KICKOFF", GOLD, DEEP], ["SHOW YOUR WORK", "#0F6E54", "#FFFFFF"], ["PLAY ON", "#F6F3EA", NAVY]]) => (g, W, H) => { const n = 4, w = W / n; T.forEach(([t, bg, ink], i) => { g.fillStyle = bg; g.fillRect(i * w, 0, w + 1, H); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; let s = 21; do { g.font = `800 ${s}px ${FT}`; s--; } while (g.measureText(t).width > w - 46); g.fillText(t, (i + 0.5) * w, H / 2 + 1); for (const e of [16, w - 16]) disc(g, i * w + e, H / 2, 4.5, ink); }); };

/* ---------- the pitch, a unit of it 90 by 58 meters ---------- */
function pitch(g, W, H) {
    const m = 7, X = (x) => m + ((x + 45) / 90) * (W - 2 * m), Z = (z) => m + ((z + 29) / 58) * (H - 2 * m), k = (W - 2 * m) / 90; for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? "#43B049" : "#369A3E"; g.fillRect(i ? X(-45 + i * 5) : 0, 0, i % 17 ? 5 * k + 1 : 5 * k + m + 1, H); } g.fillStyle = "#3DA445"; g.globalAlpha = 0.35; for (let i = 0; i < 6; i += 2) g.fillRect(0, (i * H) / 6, W, H / 6); g.globalAlpha = 1;
    g.strokeStyle = "#FFFFFF"; g.lineWidth = 2.4; g.strokeRect(X(-45), Z(-29), 90 * k, 58 * k); g.beginPath(); g.moveTo(X(0), Z(-29)); g.lineTo(X(0), Z(29)); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 9.15 * k, 0, TAU); g.stroke(); disc(g, X(0), Z(0), 3, "#FFFFFF");
    for (const s of [1, -1]) { const x = (d) => X(s * (45 - d)), box = (d, w) => g.strokeRect(Math.min(x(0), x(d)), Z(-w), d * k, 2 * w * k); box(16.5, 20.16); box(5.5, 9.16); disc(g, x(11), Z(0), 2.4, "#FFFFFF"); g.beginPath(); const a = Math.acos(5.5 / 9.15); g.arc(x(11), Z(0), 9.15 * k, s > 0 ? Math.PI - a : -a, s > 0 ? Math.PI + a : a); g.stroke(); for (const e of [1, -1]) { g.beginPath(); g.arc(X(s * 45), Z(e * 29), 1.6 * k, 0, TAU); g.save(); g.clip(); g.strokeRect(X(-45), Z(-29), 90 * k, 58 * k); g.restore(); } }
}

/* ---------- the club's banners, drawn 240 by 420 as the arena's are ---------- */
export const flag = (names, f) => names.put(200, 350, (g, w, h) => { g.save(); g.scale(w / 240, h / 420); f(g, 240, 420); g.restore(); });
function five(g, W, H) {   // the volley
    ground(g, W, H, { bg: GREEN, cut: "#1C7A41", sun: GOLD, line: GOLD, words: ["5 V 5"], x: 108, y: 160 }); swoosh(g, CREAM, 5, 112, 200, 92, -0.12, 0.5); swoosh(g, CREAM, 3, 112, 200, 106, -0.02, 0.4);
    kid(g, { head: [82, 108, -0.16], hair: "puff", no: "", body: [[92, 154], [108, 206]], armB: [[82, 152], [50, 164], [28, 140]], legB: [[104, 214], [96, 254], [92, 296]], footB: [88, 302, 0], legA: [[114, 212], [152, 220], [192, 200]], footA: [196, 196, -0.5], armA: [[102, 152], [132, 162], [158, 140]] }, { ink: INK, kit: CREAM, trim: GREEN, shoe: GOLD });
    football(g, 206, 150, 25, 0.4); foot(g);
}
function eleven(g, W, H) {   // on the run, a friend beside
    ground(g, W, H, { bg: BLUE, cut: NAVY, sun: "#8CC8FF", line: GOLD, words: ["11 V 11"], x: 122, y: 154 });
    g.save(); g.translate(188, 120); g.scale(0.66, 0.66); g.translate(-120, -80); kid(g, { head: [118, 104, 0.06], hair: "curl", body: [[112, 150], [98, 204]], armB: [[122, 150], [150, 172], [170, 152]], armA: [[104, 150], [84, 184], [54, 184]], legB: [[96, 212], [66, 240], [36, 236]], footB: [32, 234, 1.2], legA: [[104, 214], [138, 238], [130, 284]], footA: [130, 292, 0] }, { ink: "#0C2A66", kit: "#2F6BD8", trim: "#7FB2F2", shoe: "#7FB2F2" }); g.restore();
    kid(g, { head: [104, 104, 0.1], hair: "tail", no: "", body: [[98, 150], [82, 206]], armB: [[108, 150], [138, 176], [160, 156]], legB: [[80, 214], [46, 240], [16, 232]], footB: [12, 230, 1.2], legA: [[88, 216], [126, 236], [124, 284]], footA: [124, 294, 0.05], armA: [[88, 150], [68, 188], [36, 184]] }, { ink: INK, kit: GOLD, trim: DEEP, shoe: CREAM });
    football(g, 168, 292, 21, 0.8); for (const [y, a, b] of [[270, 6, 40], [300, 20, 62]]) path(g, CREAM, 4.5, [[a, y], [b, y]]); foot(g);
}
function shootout(g, W, H) {   // the save
    ground(g, W, H, { bg: RED, cut: "#9E2A28", sun: "#FFCB6B", line: CREAM, words: ["PENALTY", "SHOOTOUT"], x: 112, y: 164 }); g.save(); g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) path(g, CREAM, 1.8, [[24 + i * 27, 40], [24 + i * 27, 300]]); for (let i = 0; i < 9; i++) path(g, CREAM, 1.8, [[16, 58 + i * 28], [W, 58 + i * 28]]); g.restore(); path(g, "#FFFFFF", 11, [[16, 318], [16, 36], [W + 10, 36]]);
    kid(g, { head: [136, 142, 1.0], hair: "curl", body: [[116, 168], [72, 204]], armB: [[122, 160], [152, 122], [182, 92]], legB: [[66, 208], [44, 240], [58, 278]], footB: [60, 284, 0.5], legA: [[62, 204], [28, 214], [4, 246]], footA: [2, 250, 1.1], armA: [[118, 174], [160, 146], [198, 106]] }, { ink: INK, kit: GREEN, trim: CREAM, shoe: CREAM }); for (const [x, y] of [[184, 88], [201, 104]]) disc(g, x, y, 13, CREAM); football(g, 206, 74, 26, 0.2); foot(g);
}
function club(g, W, H) {   // the ball in the net
    ground(g, W, H, { bg: NAVY, cut: DEEP, sun: BLUE, line: GOLD, words: ["HARBOR", "KICKOFF"], x: 120, y: 156, r: 100 }); for (let i = 0; i < 18; i++) { const a = (i * TAU) / 18, w = 0.032; shape(g, i % 2 ? GOLD : CREAM, [[120 + Math.cos(a - w) * 74, 156 + Math.sin(a - w) * 74], [120 + Math.cos(a + w) * 74, 156 + Math.sin(a + w) * 74], [120 + Math.cos(a) * 118, 156 + Math.sin(a) * 118]]); }
    football(g, 120, 156, 62, 0.15); for (const [y, c, w] of [[252, SKY, 9], [272, GOLD, 7]]) path(g, c, w, Array.from({ length: 41 }, (_, i) => [i * 6, y + 7 * Math.sin(i * 0.62 + y)])); foot(g);
}
export const small = (t, bg = DEEP, line = GOLD) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 2.5; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = CREAM; g.textAlign = "center"; g.textBaseline = "middle"; let s = h * 0.7; do { g.font = `800 ${s}px ${FT}`; s--; } while (g.measureText(t).width > w - 24); g.fillText(t, w / 2, h / 2 + 1); };

export function bowlArt(names) {
    return { name: names.put(1000, 150, nameOf()), crowd: names.put(1000, 150, crowdOf()), led: names.put(1000, 28, ledOf()), b1: flag(names, five), b2: flag(names, eleven), b3: flag(names, shootout), b4: flag(names, club), tickets: names.put(180, 40, small("SCARVES")), pitch: names.put(480, 300, pitch), plate: names.put(180, 27, small("FULL TIDE STADIUM")) };
}

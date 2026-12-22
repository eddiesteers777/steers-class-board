/* Every painted sign that isn't on a cabinet: My work, My path, the Store, My stats, the leaderboard's crest and desk, posters, and the
   glowing words. Drawn once on two picture sheets. sheet.put(w, h, draw) -> where it is; part(rect, W, H, x, y, w, h) -> a piece of it. */
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', TAU = Math.PI * 2;
const NV = "#081B45", BL = "#173F86", LT = "#B9D3EE", AM = "#F2B33D", CR = "#FFF6DF", GR = "#46D08A", INK = "#1B1300", DEEP = "#0B2559", SOFT = "#4A5B7C";
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const part = (r, W, H, x, y, w, h) => { const u = (r.u1 - r.u0) / W, v = (r.v1 - r.v0) / H; return { u0: r.u0 + x * u, u1: r.u0 + (x + w) * u, v1: r.v1 - y * v, v0: r.v1 - (y + h) * v }; };

/* ---------- words that always fit ---------- */
const font = (g, wt, s, f = FB) => { g.font = wt + " " + s + "px " + f; };
/** Shrink the words until they fit w; if they still don't at `least`, end them with dots. Returns what to write. */
export function fits(g, t, w, s, wt = 700, f = FB, least = s * 0.62) {
    let z = s; for (;;) { font(g, wt, z, f); if (g.measureText(t).width <= w) return t; if (z - 1 < least) break; z -= 1; }
    let k = t; while (k.length > 1 && g.measureText(k.trimEnd() + "\u2026").width > w) k = k.slice(0, -1); return k.trimEnd() + "\u2026";
}
const rowsOf = (g, t, w, most) => { const out = []; let row = ""; for (const k of t.split(" ")) { if (row && g.measureText(row + " " + k).width > w) { out.push(row); row = k; } else row = row ? row + " " + k : k; } out.push(row); if (out.length > most) { out.length = most; let q = out[most - 1]; while (q && g.measureText(q + "\u2026").width > w) q = q.slice(0, -1).trimEnd(); out[most - 1] = q + "\u2026"; } return out; };
const many = (n) => (+n).toLocaleString("en-US");
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const down = (g, h, stops, y = 0) => { const a = g.createLinearGradient(0, y, 0, y + h); stops.forEach(([o, c]) => a.addColorStop(o, c)); return a; };
const say = (g, t, x, y, c, al = "left") => { g.fillStyle = c; g.textAlign = al; g.textBaseline = "alphabetic"; g.fillText(t, x, y); };
/** Words set so their capitals are centered on y. */
const mid = (g, t, x, y, c, al = "center") => { g.textBaseline = "alphabetic"; const m = g.measureText("H"); say(g, t, x, y + m.actualBoundingBoxAscent / 2, c, al); };

/* ---------- little pictures, drawn round 0, 0 about 100 across ---------- */
const star = (g, r, k = 0.46) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); };
const PIC = {
    star(g, c) { g.fillStyle = g.strokeStyle = c; g.lineJoin = "round"; g.lineWidth = 12; star(g, 40); g.fill(); g.stroke(); },
    clip(g, c) { g.strokeStyle = c; g.lineWidth = 10; g.lineJoin = g.lineCap = "round"; g.beginPath(); g.roundRect(-32, -36, 64, 80, 10); g.stroke(); g.fillStyle = c; g.beginPath(); g.roundRect(-17, -46, 34, 20, 7); g.fill(); g.beginPath(); g.moveTo(-15, 7); g.lineTo(-4, 19); g.lineTo(17, -7); g.stroke(); },
    route(g, c) { g.strokeStyle = g.fillStyle = c; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.arc(-26, 32, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-10, 32); g.lineTo(16, 32); g.arc(16, 15, 17, Math.PI / 2, -Math.PI / 2, true); g.lineTo(-14, -2); g.arc(-14, -17, 15, Math.PI / 2, (3 * Math.PI) / 2); g.lineTo(4, -32); g.stroke(); g.beginPath(); g.arc(26, -32, 12, 0, TAU); g.fill(); },
    cup(g, c) { g.fillStyle = g.strokeStyle = c; g.lineWidth = 8; g.lineJoin = g.lineCap = "round"; g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(23, -10); g.quadraticCurveTo(18, 12, 0, 14); g.quadraticCurveTo(-18, 12, -23, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-28, -32); g.quadraticCurveTo(-46, -30, -42, -14); g.quadraticCurveTo(-38, -2, -22, -2); g.moveTo(28, -32); g.quadraticCurveTo(46, -30, 42, -14); g.quadraticCurveTo(38, -2, 22, -2); g.stroke(); g.fillRect(-5, 12, 10, 16); g.beginPath(); g.roundRect(-22, 27, 44, 14, 4); g.fill(); },
    coin(g, c) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); g.strokeStyle = "rgba(27,19,0,.42)"; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.stroke(); g.fillStyle = "rgba(27,19,0,.75)"; star(g, 20); g.fill(); },
};
const pic = (g, id, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); PIC[id](g, c); g.restore(); };
/** The ring anchor from brand/logo.svg: [line, color, width], in a 512 square. */
const LOGO = [["M400.2 336.1 A170 170 0 0 1 111.8 336.1", AM, 30], ["M101.9 317.8 A170 170 0 0 1 101.9 174.2", "#2F66C4", 30], ["M410.1 174.2 A170 170 0 0 1 410.1 317.8", "#2F66C4", 30], ["M353 190 A112 112 0 0 1 358.3 291.6", LT, 28], ["M153.7 291.6 A112 112 0 0 1 159 190", LT, 28], ["M352 303.7 A112 112 0 0 1 160 303.7", "#F8F6F0", 28], ["M256 160 L256 344", "#F8F6F0", 28], ["M204 200 L308 200", "#F8F6F0", 24]];

/* ---------- the two lit boards ---------- */
/** The board's back, its badge and its heading. */
function wall(g, w, h, id, title, note, c) {
    g.fillStyle = down(g, h, [[0, "#1A4796"], [0.5, "#0F2E69"], [1, "#081B45"]]); g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(185,211,238,.09)"; g.lineWidth = 26; for (const r of [150, 220, 290]) { g.beginPath(); g.arc(w - 70, 20, r, 0, TAU); g.stroke(); }
    box(g, 48, 44, 104, 104, 26, c); pic(g, id, 100, 96, 62, INK); font(g, 800, 82, FT); say(g, title, 178, 108, "#FFFFFF"); font(g, 600, 35); say(g, note, 182, 151, mix(c, "#FFFFFF", 0.3));
}
const sheetCard = (g, x, y, w, h, bar) => { box(g, x, y + 8, w, h, 26, "rgba(3,10,30,.45)"); box(g, x, y, w, h, 26, "#F8FAFE"); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 26); g.clip(); g.fillStyle = bar; g.fillRect(x, y, w, 12); g.restore(); };
function work(g, w, h, L) {
    const n = L.length; wall(g, w, h, "clip", "My work", n ? "Due soonest first" : "Nothing due", AM);
    font(g, 700, 36); const pt = n ? n + " to do" : "All done", pw = g.measureText(pt).width + 56; box(g, w - 48 - pw, 62, pw, 68, 34, AM); mid(g, pt, w - 48 - pw / 2, 96, INK);
    if (!n) { sheetCard(g, 48, 196, w - 96, 524, GR); font(g, 800, 62, FT); mid(g, "You're all caught up", w / 2, 430, DEEP); font(g, 600, 36); mid(g, "New work shows up here.", w / 2, 500, SOFT); return; }
    const some = L.slice(0, 2), gap = 28, cw = (w - 96 - gap * (some.length - 1)) / some.length, more = n - some.length, ch = more ? 474 : 524;
    some.forEach((q, i) => {
        const x = 48 + i * (cw + gap), y = 196, first = i === 0, iw = cw - 72; sheetCard(g, x, y, cw, ch, first ? AM : "#7FAEDD");
        font(g, 700, 28); const tw = g.measureText(q.ty).width + 36; box(g, x + 36, y + 44, tw, 50, 25, first ? "#FFE9BC" : "#DCEAFA"); mid(g, q.ty, x + 36 + tw / 2, y + 69, first ? "#5E3F00" : "#12336F");
        font(g, 600, 30); const dw = iw - tw - 18, due = fits(g, g.measureText(q.due).width * 0.8 > dw ? q.due.split(",")[0] : q.due, dw, 30, 600); mid(g, due, x + 36 + tw + 18, y + 69, first ? "#7A4E00" : SOFT, "left");
        font(g, 700, 46); rowsOf(g, q.t, iw, 4).forEach((t, k) => say(g, t, x + 36, y + 160 + k * 56, DEEP));
        box(g, x + 36, y + ch - 118, iw, 82, 22, AM); font(g, 700, 38); mid(g, fits(g, q.go, iw - 40, 38), x + cw / 2, y + ch - 77, INK);
    });
    if (more) { font(g, 600, 32); mid(g, "and " + more + " more", w / 2, 712, LT); }
}
function path(g, w, h, L) {
    wall(g, w, h, "route", "My path", "One step at a time", GR); const n = Math.min(3, L.length), top = 196, all = 524, gap = 22, big = 40, ch = Math.min(200, (all - gap * (n - 1) - big) / Math.max(1, n)), X = 112; let y = top; const at = [];
    for (let i = 0; i < n; i++) { const H = ch + (i ? 0 : big); at.push([y, H, y + H / 2]); y += H + gap; }
    if (!n) { sheetCard(g, 48, top, w - 96, 240, GR); font(g, 700, 44); mid(g, "Your next steps show up here.", w / 2, top + 126, DEEP); }
    if (n > 1) { g.lineCap = "butt"; g.lineWidth = 14; g.strokeStyle = "rgba(70,208,138,.32)"; g.beginPath(); g.moveTo(X, at[0][2]); g.lineTo(X, at[n - 1][2]); g.stroke(); g.setLineDash([2, 26]); g.lineCap = "round"; g.strokeStyle = GR; g.beginPath(); g.moveTo(X, at[0][2] + 62); g.lineTo(X, at[n - 1][2] - 48); g.stroke(); g.setLineDash([]); }
    L.slice(0, n).forEach((q, i) => {
        const [cy, H, my] = at[i], now = i === 0, x = 200, cw = w - 48 - x, r = now ? 46 : 36; g.fillStyle = "#0B2559"; g.beginPath(); g.arc(X, my, r + 12, 0, TAU); g.fill(); g.fillStyle = now ? AM : "#12336F"; g.strokeStyle = now ? "#FFFFFF" : GR; g.lineWidth = 8; g.beginPath(); g.arc(X, my, r, 0, TAU); g.fill(); g.stroke();
        font(g, 800, now ? 48 : 38, FT); mid(g, String(i + 1), X, my, now ? INK : "#FFFFFF"); sheetCard(g, x, cy, cw, H, now ? AM : "#8FD9B4");
        const ts = now ? 50 : 42; font(g, 700, ts); const long = H > 170 && g.measureText(q.t).width > (cw - 72) * 1.1, by = my - (now ? 10 : 12) + (long ? 24 : 0); if (long) { font(g, 700, 40); rowsOf(g, q.t, cw - 72, 2).forEach((t, k) => say(g, t, x + 36, by - 46 + k * 46, DEEP)); } else say(g, fits(g, q.t, cw - 72, ts, 700), x + 36, by, DEEP);
        const cut = q.n.indexOf(": "), a = cut > 0 ? q.n.slice(0, cut) : q.n, b = cut > 0 ? q.n.slice(cut + 2) : ""; font(g, 700, 28); const tw = g.measureText(a).width + 34; box(g, x + 36, by + 18, tw, 46, 23, now ? "#FFE9BC" : "#DDF5E8"); mid(g, a, x + 36 + tw / 2, by + 41, now ? "#5E3F00" : "#0F5A38"); if (b) { font(g, 600, 32); mid(g, fits(g, b, cw - 100 - tw, 32, 600), x + 36 + tw + 18, by + 41, SOFT, "left"); }
    });
}

/* ---------- the small pictures, all on one: [x, y, w, h] ---------- */
const BITS = { left: [0, 0, 96, 96], right: [104, 0, 96, 96], up: [208, 0, 96, 96], down: [312, 0, 96, 96], white: [420, 8, 16, 16], till: [456, 0, 186, 144], cone: [0, 104, 120, 140], pool: [128, 104, 120, 100], coin: [256, 104, 96, 96], title0: [456, 152, 240, 58], title1: [456, 218, 240, 58], desk: [0, 252, 350, 196], open: [358, 284, 338, 164] };
function bits(g, D) {
    const on = (k, f) => { const [x, y, w, h] = BITS[k]; g.save(); g.beginPath(); g.rect(x - 4, y - 4, w + 8, h + 8); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
    // the four button faces
    ["left", "right", "up", "down"].forEach((k, i) => on(k, (w, h) => { const c = i < 2 ? AM : LT; const a = g.createRadialGradient(w / 2, h * 0.38, 4, w / 2, h / 2, w * 0.62); a.addColorStop(0, mix(c, "#FFFFFF", 0.5)); a.addColorStop(0.6, c); a.addColorStop(1, mix(c, "#081B45", 0.35)); g.fillStyle = a; g.fillRect(-4, -4, w + 8, h + 8); g.translate(w / 2, h / 2); g.rotate([Math.PI, 0, -Math.PI / 2, Math.PI / 2][i]); g.fillStyle = g.strokeStyle = NV; g.lineJoin = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(22, 0); g.lineTo(-13, -21); g.lineTo(-13, 21); g.closePath(); g.fill(); g.stroke(); }));
    on("white", () => { g.fillStyle = "#fff"; g.fillRect(-9, -9, 40, 40); });
    // the till's little display
    on("till", (w, h) => { g.fillStyle = "#050F2A"; g.fillRect(-4, -4, w + 8, h + 8); box(g, 6, 6, w - 12, h - 12, 12, "#0B2559"); font(g, 600, 25); mid(g, "You have", w / 2, 32, LT); const n = many(D.tokens); font(g, 800, 62, FT); const nw = Math.min(112, g.measureText(n).width), x0 = (w - nw - 50) / 2; pic(g, "coin", x0 + 21, 78, 42, AM); mid(g, fits(g, n, 112, 62, 800, FT, 34), x0 + 50, 78, "#FFFFFF", "left"); font(g, 600, 25); mid(g, D.tokens === 1 ? "token" : "tokens", w / 2, 122, LT); });
    // a lamp's light on the back of a shelf, and on the shelf under each thing (with its own soft shadow)
    on("cone", (w, h) => { g.fillStyle = down(g, h, [[0, "#3A6BB8"], [0.35, "#20509F"], [1, "#0E2A60"]]); g.fillRect(-4, -4, w + 8, h + 8); g.globalCompositeOperation = "lighter"; for (const [k, a] of [[1, 0.15], [0.7, 0.16], [0.42, 0.18]]) { const q = g.createRadialGradient(w / 2, -6, 0, w / 2, 40, h * 0.95 * k); q.addColorStop(0, "rgba(255,236,196," + a + ")"); q.addColorStop(1, "rgba(255,236,196,0)"); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); } });
    on("pool", (w, h) => { g.fillStyle = "#21488C"; g.fillRect(-4, -4, w + 8, h + 8); g.save(); g.translate(w / 2, h / 2); g.scale(1, h / w); const q = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.52); q.addColorStop(0, "#0A1C48"); q.addColorStop(0.36, "#123068"); q.addColorStop(0.6, "#7FA6DC"); q.addColorStop(1, "#21488C"); g.fillStyle = q; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); });
    on("coin", (w, h) => { g.fillStyle = "#D99A22"; g.fillRect(-4, -4, w + 8, h + 8); pic(g, "coin", w / 2, h / 2, 104, "#FFD36B"); });
    ["Number Ninja", "Math Legend"].forEach((t, i) => on("title" + i, (w, h) => { g.fillStyle = "#2A2A3F"; g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = down(g, h, [[0, "#4A3F2E"], [1, "#2C2A36"]]); g.fillRect(0, 0, w, h); g.fillStyle = AM; g.fillRect(0, 0, 8, h); pic(g, "star", 32, h / 2, 24, AM); mid(g, fits(g, t, w - 64, 27, 700), 52, h / 2, "#FFE3A6", "left"); }));
    // the front of the leaderboard's desk
    on("desk", (w, h) => { g.fillStyle = down(g, h, [[0, "#1D4C9E"], [1, "#0A1F4F"]]); g.fillRect(-4, -4, w + 8, h + 8); g.save(); g.translate(w / 2, h / 2 + 4); g.scale(0.36, 0.36); g.translate(-256, -256); g.lineCap = "round"; for (const [k, r] of [[0.32, 250], [0.2, 330], [0.12, 410]]) { g.strokeStyle = "rgba(127,174,221," + k + ")"; g.lineWidth = 26; g.beginPath(); g.arc(256, 246, r, 0, TAU); g.stroke(); } LOGO.forEach(([d, c, k]) => { g.strokeStyle = c; g.lineWidth = k; g.stroke(new Path2D(d)); }); g.strokeStyle = AM; g.lineWidth = 20; g.beginPath(); g.arc(256, 122, 30, 0, TAU); g.stroke(); g.restore(); g.strokeStyle = "rgba(185,211,238,.35)"; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); });
    // is a class game open right now?
    on("open", (w, h) => { const o = !!D.classOpen; g.fillStyle = down(g, h, [[0, "#16418C"], [1, "#0A1F4F"]]); g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = o ? GR : "#6F86AB"; g.beginPath(); g.arc(42, 58, 14, 0, TAU); g.fill(); if (o) { g.strokeStyle = "rgba(70,208,138,.4)"; g.lineWidth = 9; g.beginPath(); g.arc(42, 58, 20, 0, TAU); g.stroke(); } mid(g, fits(g, o ? "Game open" : "No game yet", w - 98, 44, 800, FT), 76, 58, "#FFFFFF", "left"); font(g, 600, 31); mid(g, o ? "Step up to join" : "It lights up in class", w / 2, 122, LT); });
}

/* ---------- everything the furniture shows ---------- */
/** Store shelves, bottom to top: [what, its name]. Auras are colors, pets are 3D (js/pets3d.js). The names are the Store's own (js/storeCore.js). */
export const SHELF = { auras: [["#5FB4FF", "Blue Glow"], ["#46D08A", "Green Swirl"], ["#FF7A3D", "Fire"], ["#A98BFF", "Storm"]], low: [["pe-cat", "Whiskers"], ["pe-dragon", "Ember"], ["pe-fox", "Rusty"], ["pe-penguin", "Pip"]], high: [["pe-owl", "Hoot"], ["pe-octo", "Inky"], ["pe-bunny", "Hops"], ["pe-frog", "Ribbit"]] };
const nth = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
/** The four cups in the trophy case: always the newest ones and the next one to win. from: how many are off to the left. */
export const locks = (S) => { const got = parseInt(String(S[0][0]).replace(/,/g, ""), 10) || 0; return { got, from: Math.max(0, got - 3) }; };
export function boards(sh, D) {
    const out = {}, S = D.stats;
    out.work = sh.put(992, 768, (g, w, h) => work(g, w, h, D.work)); out.path = sh.put(992, 768, (g, w, h) => path(g, w, h, D.path));
    // the top of the leaderboard's desk: two groups, in the same words as the buttons beside it on the page
    out.desk = sh.put(980, 310, (g, w, h) => {
        g.fillStyle = down(g, h, [[0, "#123680"], [1, "#0A1F4F"]]); g.fillRect(0, 0, w, h);
        [[AM, "Which board"], [LT, "Whose scores"]].forEach(([c, t], i) => { const x = 18 + i * 480, cw = 464; box(g, x, 16, cw, h - 32, 30, "rgba(4,14,40,.55)"); g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.roundRect(x, 16, cw, h - 32, 30); g.stroke(); font(g, 800, 59, FT); mid(g, t, x + cw / 2, 246, c); for (const q of [-1, 1]) { g.fillStyle = "rgba(2,7,24,.6)"; g.beginPath(); g.arc(x + cw / 2 + q * 95, 104, 91, 0, TAU); g.fill(); } });
    });
    out.stats = sh.put(1040, 190, (g, w, h) => { g.fillStyle = down(g, h, [[0, "#1F55AE"], [1, "#0F2E69"]]); g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(185,211,238,.12)"; g.lineWidth = 22; for (const r of [120, 180, 240]) { g.beginPath(); g.arc(w - 90, h / 2, r, 0, TAU); g.stroke(); } pic(g, "cup", 96, h / 2 + 2, 112, AM); font(g, 800, 118, FT); mid(g, "My stats", 176, h / 2, "#FFFFFF", "left"); font(g, 600, 36); ["One cup for", "every lock", "you crack"].forEach((t, i) => mid(g, t, w - 44, h / 2 - 48 + i * 48, "#DCEBFF", "right")); });
    out.crest = sh.put(930, 150, (g, w, h) => { g.fillStyle = down(g, h, [[0, "#FFD982"], [0.5, AM], [1, "#D98E1C"]]); g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(27,19,0,.5)"; g.lineWidth = 5; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 34); g.stroke(); font(g, 800, 96, FT); const tw = g.measureText("Leaderboard").width; mid(g, "Leaderboard", w / 2, h / 2, INK); for (const q of [-1, 1]) pic(g, "cup", w / 2 + q * (tw / 2 + 78), h / 2 + 2, 84, INK); });
    out.store = sh.put(1088, 136, (g, w, h) => { g.fillStyle = down(g, h, [[0, "#FFD982"], [0.5, AM], [1, "#D98E1C"]]); g.fillRect(0, 0, w, h); font(g, 800, 112, FT); mid(g, "Store", 46, h / 2, INK, "left"); font(g, 700, 50); const t = many(D.tokens) + (D.tokens === 1 ? " token" : " tokens"), tw = g.measureText(t).width; box(g, w - 40 - tw - 118, 24, tw + 118, h - 48, 44, "rgba(27,19,0,.86)"); pic(g, "coin", w - 40 - tw - 118 + 46, h / 2, 60, AM); mid(g, t, w - 40 - 30, h / 2, "#FFE3A6", "right"); });
    // the four numbers on the trophy case's front edge
    out.nums = sh.put(1056, 136, (g, w, h) => { g.fillStyle = down(g, h, [[0, "#123680"], [1, "#0A1F4F"]]); g.fillRect(0, 0, w, h); const cw = w / 4; S.slice(0, 4).forEach(([n, t], i) => { const x = cw * (i + 0.5); if (i) { g.fillStyle = "rgba(185,211,238,.25)"; g.fillRect(cw * i - 1.5, 24, 3, h - 48); } mid(g, fits(g, n, cw - 40, 68, 800, FT), x, 45, AM); mid(g, fits(g, t, cw - 28, 32, 600), x, 104, "#E6EFFB"); }); });
    // name cards for the shelves (never a price) and the cups
    const C = 156, R = 45, L = [...SHELF.auras, ...SHELF.low, ...SHELF.high].map(([, t]) => t), { got, from } = locks(S), cups = [1, 2, 3, 4].map((n) => nth(from + n) + " lock"), tags = sh.put(936, 136, (g) => { [...L, ...cups].forEach((t, i) => { const x = (i % 6) * C, y = Math.floor(i / 6) * R, cup = i >= L.length, won = cup && from + i - L.length < got; g.fillStyle = cup ? (won ? AM : "#17397A") : "#FFF6DF"; g.fillRect(x, y, C, R); if (!cup) { g.fillStyle = AM; g.fillRect(x, y, C, 6); } mid(g, fits(g, t, C - 16, 28, 700), x + C / 2, y + (cup ? 22.5 : 25), cup ? (won ? INK : "#DCEBFF") : DEEP); }); }), tag = (i) => part(tags, 936, 136, (i % 6) * C + 1, Math.floor(i / 6) * R + 1, C - 2, R - 2);
    out.tags = L.map((_, i) => tag(i)); out.cups = cups.map((_, i) => tag(L.length + i));
    const b = sh.put(700, 448, (g) => bits(g, D)); out.bits = {}; for (const k in BITS) out.bits[k] = part(b, 700, 448, ...BITS[k]); return out;
}

/** Posters: true math, drawn like old game posters. Four of them, 320 x 448. */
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
    ];
}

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
/** Glows, a lamp's beam and the shine on glass: [x, y, w, h]. */
const LIT = { am: [0, 0, 64, 64], cr: [64, 0, 64, 64], sky: [128, 0, 64, 64], pur: [192, 0, 64, 64], gr: [256, 0, 64, 64], fire: [320, 0, 64, 64], washAm: [0, 72, 160, 80], washLt: [168, 72, 160, 80], beam: [400, 0, 100, 180], glass: [0, 160, 256, 132], ball: [264, 160, 96, 96], sheen: [264, 262, 120, 36], ghost: [400, 190, 100, 100] };
export function lights(sh) {
    const r = sh.put(512, 300, (g) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, 512, 300); const on = (k, f) => { const [x, y, w, h] = LIT[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, a = (c, k) => c + Math.round(k * 255).toString(16).padStart(2, "0");
        for (const [k, c] of [["am", "#FFB23A"], ["cr", "#FFDFA6"], ["sky", "#5FB4FF"], ["pur", "#A98BFF"], ["gr", "#46D08A"], ["fire", "#FF7A3D"]]) on(k, (w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2 - 2); [[0, 0.62], [0.25, 0.3], [0.55, 0.08], [1, 0]].forEach(([o, v]) => q.addColorStop(o, a(c, v))); g.fillStyle = q; g.fillRect(0, 0, w, w); });
        for (const [k, c] of [["washAm", "#FFB84A"], ["washLt", "#8FBDF2"]]) on(k, (w, h) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); [[0, 0.5], [0.3, 0.26], [0.65, 0.07], [1, 0]].forEach(([o, v]) => q.addColorStop(o, a(c, v))); g.translate(w / 2, 0); g.scale(w / 2 - 2, h - 3); g.fillStyle = q; g.fillRect(-1, 0, 2, 1); });
        on("beam", (w, h) => { for (let y = 0; y < h; y++) { const t = y / h, hw = 8 + 38 * t, q = g.createLinearGradient(w / 2 - hw, 0, w / 2 + hw, 0), v = 0.34 * (1 - t) ** 1.3; q.addColorStop(0, a("#FFE7B8", 0)); q.addColorStop(0.5, a("#FFE7B8", v)); q.addColorStop(1, a("#FFE7B8", 0)); g.fillStyle = q; g.fillRect(w / 2 - hw, y, hw * 2, 1); } });
        on("glass", (w, h) => { g.transform(1, 0, -0.55, 1, 60, 0); for (const [x, k, v] of [[20, 46, 0.13], [74, 12, 0.09], [150, 70, 0.1], [232, 20, 0.07]]) { g.fillStyle = down(g, h, [[0, a("#CFE4FF", v)], [1, a("#CFE4FF", v * 0.2)]]); g.fillRect(x, 0, k, h); } });
        on("ghost", (w, h) => { g.translate(w / 2, h / 2 + 2); g.scale(1.06, 1.06); g.strokeStyle = "#6C93CC"; g.lineWidth = 3; g.lineCap = "round"; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(-26, -38); g.lineTo(26, -38); g.quadraticCurveTo(24, 10, 0, 13); g.quadraticCurveTo(-24, 10, -26, -38); g.moveTo(-27, -30); g.bezierCurveTo(-50, -30, -46, 0, -19, 0); g.moveTo(27, -30); g.bezierCurveTo(50, -30, 46, 0, 19, 0); g.moveTo(0, 14); g.lineTo(0, 27); g.moveTo(-20, 41); g.lineTo(20, 41); g.moveTo(-17, 28); g.lineTo(17, 28); g.stroke(); });
        on("sheen", (w, h) => { g.fillStyle = down(g, h, [[0, a("#CFE4FF", 0.07)], [1, a("#CFE4FF", 0)]]); g.beginPath(); g.moveTo(62, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(26, h); g.fill(); });
        on("ball", (w) => { const q = g.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w / 2 - 3); q.addColorStop(0, a("#CFE4FF", 0.02)); q.addColorStop(0.8, a("#CFE4FF", 0.12)); q.addColorStop(0.95, a("#CFE4FF", 0.5)); q.addColorStop(1, a("#CFE4FF", 0)); g.fillStyle = q; g.fillRect(0, 0, w, w); g.fillStyle = a("#FFFFFF", 0.75); g.beginPath(); g.ellipse(w * 0.34, w * 0.27, 9, 5.5, -0.7, 0, TAU); g.fill(); });
    }), out = {}; for (const k in LIT) out[k] = part(r, 512, 300, ...LIT[k]); return out;
}

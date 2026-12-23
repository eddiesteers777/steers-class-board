/* The painted signs of the student's own places and the class game's gate (js/hallYours.js builds what they hang on).
   yourSigns(sh, has(id), { you, open }) -> { rects by name: work, path, store, till, head and nums (My stats), tags (the Store's name cards), cups (the
   trophy case's), names (two titles), cone, pool, white, coin, sign and lamp (the gate's); paint(name, v): paint one again with new numbers }.
   Only what is standing gets a picture; with nothing standing the sheet stays empty. yourLights(ns, has) -> soft lights and glass, on the sheet for light.
   Everything here is the student's real data: it can be long, empty, zero or huge, so every line of words is made to fit before it is drawn. */
import { fits } from "./hallSigns.js?v=4";
import { item } from "./storeCore.js?v=2";
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', TAU = Math.PI * 2;
const LT = "#B9D3EE", AM = "#F2B33D", GR = "#46D08A", SKY = "#7FC4FF", INK = "#1B1300", DEEP = "#0B2559", SOFT = "#4A5B7C", GOLD = [[0, "#FFD982"], [0.5, AM], [1, "#D98E1C"]];
const part = (r, W, H, x, y, w, h) => { const u = (r.u1 - r.u0) / W, v = (r.v1 - r.v0) / H; return { u0: r.u0 + x * u, u1: r.u0 + (x + w) * u, v1: r.v1 - y * v, v0: r.v1 - (y + h) * v }; };
const font = (g, wt, s, f = FB) => { g.font = wt + " " + s + "px " + f; }, many = (n) => Math.max(0, Math.floor(+n || 0)).toLocaleString("en-US");
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const down = (g, h, stops, y = 0) => { const a = g.createLinearGradient(0, y, 0, y + h); stops.forEach(([o, c]) => a.addColorStop(o, c)); return a; };
const say = (g, t, x, y, c, al = "left") => { g.fillStyle = c; g.textAlign = al; g.textBaseline = "alphabetic"; g.fillText(t, x, y); };
/** Words set so their capitals are centered on y. */
const mid = (g, t, x, y, c, al = "center") => { g.textBaseline = "alphabetic"; const m = g.measureText("H"); say(g, t, x, y + m.actualBoundingBoxAscent / 2, c, al); };
/** The rings of the logo, faint, behind a sign. */
const rings = (g, x, y, list, w, k) => { g.strokeStyle = "rgba(185,211,238," + k + ")"; g.lineWidth = w; for (const r of list) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } };

/** Words in rows no wider than w. A word that is too long by itself is cut in two. The last row ends with dots if there is more. */
function rowsOf(g, t, w, most) {
    const out = [], wide = (s) => g.measureText(s).width > w; let row = "";
    for (let k of String(t || "").trim().split(/\s+/)) { if (row && wide(row + " " + k)) { out.push(row); row = ""; } while (wide(k) && k.length > 1) { let n = k.length - 1; while (n > 1 && wide(k.slice(0, n))) n--; out.push(k.slice(0, n)); k = k.slice(n); } row = row ? row + " " + k : k; }
    out.push(row); if (out.length > most) { out.length = most; let q = out[most - 1]; while (q && wide(q + "\u2026")) q = q.slice(0, -1).trimEnd(); out[most - 1] = q.replace(/\u2026$/, "") + "\u2026"; } return out;
}
/** The biggest of these sizes whose rows fit a space w x h: { s, rows, step (from one row to the next) }. Leaves the font set. Whole words come before big words. */
function fill(g, t, w, h, sizes, most, wt = 700) {
    for (let i = 0; ; i++) { const s = sizes[i], step = Math.round(s * 1.18), n = Math.max(1, Math.min(most, Math.floor((h + s * 0.2) / step))); font(g, wt, s); const rows = rowsOf(g, t, w, 99), whole = String(t || "").trim().split(/\s+/).every((k) => g.measureText(k).width <= w); if (i === sizes.length - 1 || (rows.length <= n && whole)) return { s, step, rows: rowsOf(g, t, w, n) }; }
}

/* ---------- little pictures, drawn round 0, 0 about 100 across ---------- */
const star = (g, r, k = 0.46) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); };
const PIC = {
    star(g, c) { g.fillStyle = g.strokeStyle = c; g.lineJoin = "round"; g.lineWidth = 12; star(g, 40); g.fill(); g.stroke(); },
    clip(g, c) { g.strokeStyle = c; g.lineWidth = 10; g.lineJoin = g.lineCap = "round"; g.beginPath(); g.roundRect(-32, -36, 64, 80, 10); g.stroke(); g.fillStyle = c; g.beginPath(); g.roundRect(-17, -46, 34, 20, 7); g.fill(); g.beginPath(); g.moveTo(-15, 7); g.lineTo(-4, 19); g.lineTo(17, -7); g.stroke(); },
    route(g, c) { g.strokeStyle = g.fillStyle = c; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.arc(-26, 32, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-10, 32); g.lineTo(16, 32); g.arc(16, 15, 17, Math.PI / 2, -Math.PI / 2, true); g.lineTo(-14, -2); g.arc(-14, -17, 15, Math.PI / 2, (3 * Math.PI) / 2); g.lineTo(4, -32); g.stroke(); g.beginPath(); g.arc(26, -32, 12, 0, TAU); g.fill(); },
    clock(g, c) { g.strokeStyle = c; g.lineWidth = 10; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 2); g.lineTo(15, 12); g.stroke(); },
    check(g, c) { g.strokeStyle = c; g.lineWidth = 15; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-30, 2); g.lineTo(-8, 25); g.lineTo(32, -24); g.stroke(); },
    cup(g, c) { g.fillStyle = g.strokeStyle = c; g.lineWidth = 8; g.lineJoin = g.lineCap = "round"; g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(23, -10); g.quadraticCurveTo(18, 12, 0, 14); g.quadraticCurveTo(-18, 12, -23, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-28, -32); g.quadraticCurveTo(-46, -30, -42, -14); g.quadraticCurveTo(-38, -2, -22, -2); g.moveTo(28, -32); g.quadraticCurveTo(46, -30, 42, -14); g.quadraticCurveTo(38, -2, 22, -2); g.stroke(); g.fillRect(-5, 12, 10, 16); g.beginPath(); g.roundRect(-22, 27, 44, 14, 4); g.fill(); },
    coin(g, c) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); g.strokeStyle = "rgba(27,19,0,.42)"; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.stroke(); g.fillStyle = "rgba(27,19,0,.75)"; star(g, 20); g.fill(); },
};
const pic = (g, id, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); PIC[id](g, c); g.restore(); };

/* ---------- the two lit boards ---------- */
/** A board's back, its badge and its heading. */
function wall(g, w, h, id, title, note, c, soft) {
    g.fillStyle = down(g, h, [[0, "#1A4796"], [0.5, "#0F2E69"], [1, "#081B45"]]); g.fillRect(0, 0, w, h); rings(g, w - 70, 20, [150, 220, 290], 26, 0.09);
    box(g, 48, 40, 104, 104, 26, c); pic(g, id, 100, 92, 62, INK); font(g, 800, 82, FT); say(g, title, 178, 104, "#FFFFFF"); font(g, 600, 37); say(g, note, 182, 148, soft);
}
const card = (g, x, y, w, h, bar) => { box(g, x, y + 8, w, h, 26, "rgba(3,10,30,.45)"); box(g, x, y, w, h, 26, "#F8FAFE"); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 26); g.clip(); g.fillStyle = bar; g.fillRect(x, y, w, 12); g.restore(); };
/** One big friendly card, for when there is nothing to list. */
function calmCard(g, w, y, h, id, title, note) {
    card(g, 48, y, w - 96, h, GR); g.fillStyle = "#DDF5E8"; g.beginPath(); g.arc(w / 2, y + 166, 82, 0, TAU); g.fill(); pic(g, id, w / 2, y + 166, 96, "#1E8A57");
    const t = fits(g, title, w - 180, 62, 800, FT); mid(g, t, w / 2, y + 318, DEEP); font(g, 600, 40); const L = rowsOf(g, note, w - 240, 2); L.forEach((q, i) => mid(g, q, w / 2, y + 390 + i * 50, SOFT));
}
function work(g, w, h, you) {
    const L = you.work || [], n = Math.max(+you.n || 0, L.length); wall(g, w, h, "clip", "My work", n ? "Due soonest first" : "Nothing due", AM, "#F7CF87");
    font(g, 700, 40); const pt = n ? many(n) + " to do" : "All done", pw = g.measureText(pt).width + 60; box(g, w - 48 - pw, 56, pw, 72, 36, AM); mid(g, pt, w - 48 - pw / 2, 92, INK);
    if (!n) { calmCard(g, w, 184, 544, "check", "You're all caught up", "New work shows up here."); return; }
    const some = L.slice(0, 2), gap = 28, cw = (w - 96 - gap * (some.length - 1)) / some.length, more = n - some.length, y = 180, ch = more ? 516 : 548, one = some.length === 1;
    some.forEach((q, i) => {
        const x = 48 + i * (cw + gap), first = !i, iw = cw - 72, foot = y + ch - 108; card(g, x, y, cw, ch, first ? AM : "#7FAEDD");
        const ty = fits(g, q.ty || "Assignment", iw - 40, 33, 700), tw = g.measureText(ty).width + 40; box(g, x + 36, y + 34, tw, 54, 27, first ? "#FFE9BC" : "#DCEAFA"); mid(g, ty, x + 36 + tw / 2, y + 61, first ? "#5E3F00" : "#12336F");
        // when it is due, just over the button: one row if it can be, or two
        const dt = q.due || "No due date", one2 = fill(g, dt, iw - 50, 40, [36, 33, 30], 99, 600), due = one2.rows.length === 1 && !/\u2026$/.test(one2.rows[0]) ? one2 : fill(g, dt, iw - 50, 80, [32], 2, 600), dy = foot - 18 - due.step * due.rows.length, dc = first ? "#7A4E00" : SOFT; if (q.dated) pic(g, "clock", x + 54, dy + due.step / 2, 38, dc); font(g, 600, due.s); due.rows.forEach((t, k) => mid(g, t, x + (q.dated ? 86 : 36), dy + (k + 0.5) * due.step, dc, "left"));
        const top = y + 104, space = dy - 10 - top, t = fill(g, q.t || "Assignment", iw, space, one ? [68, 62, 56, 50, 45] : [50, 46, 42, 38, 35, 32], 5), at = one ? top + (space - t.rows.length * t.step) / 2 : top; font(g, 700, t.s); t.rows.forEach((r, k) => mid(g, r, x + 36, at + (k + 0.5) * t.step, DEEP, "left"));
        box(g, x + 36, foot, iw, 78, 22, AM); mid(g, fits(g, q.go || "Open", iw - 40, 40, 700), x + cw / 2, foot + 39, INK);
    });
    if (more) { font(g, 600, 36); mid(g, "and " + many(more) + " more", w / 2, 731, LT); }
}
function path(g, w, h, you) {
    const L = (you.path || []).slice(0, 3), n = L.length, top = 180, all = h - top - 36, gap = 20, big = 38, X = 112; wall(g, w, h, "route", "My path", "One step at a time", GR, "#7FE0AE");
    if (!n) { calmCard(g, w, 184, 544, "route", you.hold ? "Your path is on hold" : "No step to do right now", you.hold ? "Your teacher paused it for now." : "Your next step shows up here."); return; }
    const ch = Math.min(236, (all - gap * (n - 1) - big) / n), at = []; let y = top; for (let i = 0; i < n; i++) { const H = ch + (i ? 0 : big); at.push([y, H, y + H / 2]); y += H + gap; }
    const end = n > 1 ? at[n - 1][2] : y + 60; g.lineCap = "butt"; g.lineWidth = 14; g.strokeStyle = "rgba(70,208,138,.32)"; g.beginPath(); g.moveTo(X, at[0][2]); g.lineTo(X, end); g.stroke(); g.setLineDash([2, 26]); g.lineCap = "round"; g.strokeStyle = GR; g.beginPath(); g.moveTo(X, at[0][2] + 66); g.lineTo(X, end - (n > 1 ? 48 : 0)); g.stroke(); g.setLineDash([]);
    if (n === 1) { const H = 132; g.strokeStyle = "rgba(185,211,238,.55)"; g.lineWidth = 5; g.lineCap = "round"; g.setLineDash([16, 16]); g.beginPath(); g.roundRect(200, y + 4, w - 248, H, 26); g.stroke(); g.setLineDash([]); font(g, 600, 38); mid(g, /^Done/.test(L[0].n) ? "Your next step is on its way." : "Finish this one, then look here.", 236, y + 4 + H / 2, "#DCEBFF", "left"); }
    L.forEach((q, i) => {
        const [cy, H, my] = at[i], now = !i, x = 200, cw = w - 48 - x, iw = cw - 72, r = now ? 46 : 36; g.fillStyle = DEEP; g.beginPath(); g.arc(X, my, r + 12, 0, TAU); g.fill(); g.fillStyle = now ? AM : "#12336F"; g.strokeStyle = now ? "#FFFFFF" : GR; g.lineWidth = 8; g.beginPath(); g.arc(X, my, r, 0, TAU); g.fill(); g.stroke();
        font(g, 800, now ? 48 : 38, FT); mid(g, String(i + 1), X, my, now ? INK : "#FFFFFF"); card(g, x, cy, cw, H, now ? AM : "#8FD9B4");
        // its name in one big row, or two smaller ones; then "Now" and what it is for
        const pill = now ? 50 : 44, room = H - 12 - pill - (now ? 40 : 26), t = fill(g, q.t || "Practice", iw, room, now ? [52, 47, 42, 38, 35] : [44, 40, 36, 33, 31], 2), all2 = t.rows.length * t.step + 8 + pill, y0 = cy + 12 + (H - 12 - all2) / 2; font(g, 700, t.s); t.rows.forEach((s, k) => mid(g, s, x + 36, y0 + (k + 0.5) * t.step, DEEP, "left"));
        const n2 = String(q.n || (now ? "Now" : "Next")), cut = n2.indexOf(": "), a = cut > 0 ? n2.slice(0, cut) : n2, b = cut > 0 ? n2.slice(cut + 2) : "", py = y0 + all2 - pill; font(g, 700, now ? 32 : 30); const tw = Math.min(iw, g.measureText(a).width + 36); box(g, x + 36, py, tw, pill, pill / 2, now ? "#FFE9BC" : "#DDF5E8"); mid(g, fits(g, a, tw - 24, now ? 32 : 30, 700), x + 36 + tw / 2, py + pill / 2, now ? "#5E3F00" : "#0F5A38"); if (b) mid(g, fits(g, b, iw - tw - 18, 35, 600), x + 36 + tw + 18, py + pill / 2, SOFT, "left");
    });
}

/* ---------- the trophy case and the Store ---------- */
/** How many locks are cracked, and the cups that shows: the first four, or with more than four the four newest. from: how many came before them. */
export const locks = (S) => { const got = Math.max(0, Math.floor(+(S && S.lv) || 0)); return { got, from: Math.max(0, got - 4) }; };
const nth = (n) => many(n) + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
function head(g, w, h, you) {
    const { got } = locks(you.stats); g.fillStyle = down(g, h, [[0, "#1F55AE"], [1, "#0F2E69"]]); g.fillRect(0, 0, w, h); rings(g, w - 90, h / 2, [120, 180, 240], 22, 0.12); pic(g, "cup", 96, h / 2 + 2, 112, AM); font(g, 800, 118, FT); mid(g, "My stats", 176, h / 2, "#FFFFFF", "left");
    if (got > 4) { mid(g, fits(g, many(got) + " cups", 300, 70, 800, FT), w - 44, h / 2 - 34, AM, "right"); mid(g, fits(g, "one for each", 270, 37, 600), w - 44, h / 2 + 38, "#DCEBFF", "right"); return; }
    font(g, 600, 39); (got ? ["One cup for", "every lock", "you crack"] : ["Crack a lock", "to win your", "first cup"]).forEach((t, i) => mid(g, t, w - 44, h / 2 - 50 + i * 50, "#DCEBFF", "right"));
}
/** The four numbers on the trophy case's front edge. Someone who hasn't played yet gets a kind word, not a row of zeros. */
function nums(g, w, h, you) {
    const S = you.stats || {}, L = [[S.lv, "lock cracked", "locks cracked"], [S.xp, "XP", "XP"], [S.coins, "coin to spend", "coins to spend"], [S.games, "game played", "games played"]], cw = w / 4; g.fillStyle = down(g, h, [[0, "#123680"], [1, "#0A1F4F"]]); g.fillRect(0, 0, w, h);
    if (!L.some(([n]) => +n > 0)) { pic(g, "star", 84, h / 2, 56, AM); pic(g, "star", w - 84, h / 2, 56, AM); mid(g, fits(g, "Play a game and your numbers start here", w - 270, 50, 700), w / 2, h / 2, "#FFFFFF"); return; }
    L.forEach(([n, one, more], i) => { const x = cw * (i + 0.5); if (i) { g.fillStyle = "rgba(185,211,238,.25)"; g.fillRect(cw * i - 1.5, 24, 3, h - 48); } mid(g, fits(g, many(n), cw - 36, 70, 800, FT, 34), x, 45, AM); mid(g, fits(g, +n === 1 ? one : more, cw - 24, 35, 600), x, 105, "#E6EFFB"); });
}
function store(g, w, h, you) {
    const n = +you.tokens || 0, t = many(n) + (n === 1 ? " token" : " tokens"); g.fillStyle = down(g, h, GOLD); g.fillRect(0, 0, w, h); font(g, 800, 112, FT); mid(g, "Store", 46, h / 2, INK, "left");
    const s = fits(g, t, w - 640, 54, 700), tw = g.measureText(s).width, x = w - 40 - tw - 122; box(g, x, 22, tw + 122, h - 44, 46, "rgba(27,19,0,.86)"); pic(g, "coin", x + 48, h / 2, 62, AM); mid(g, s, w - 70, h / 2, "#FFE3A6", "right");
}
/** The till's little screen. */
function till(g, w, h, you) {
    const n = +you.tokens || 0; g.fillStyle = "#050F2A"; g.fillRect(0, 0, w, h); box(g, 6, 6, w - 12, h - 12, 12, DEEP); font(g, 600, 26); mid(g, "You have", w / 2, 32, LT); const t = fits(g, many(n), 116, 62, 800, FT, 30), nw = g.measureText(t).width, x = (w - nw - 50) / 2;
    pic(g, "coin", x + 21, 78, 42, AM); mid(g, t, x + 50, 78, "#FFFFFF", "left"); font(g, 600, 26); mid(g, n === 1 ? "token" : "tokens", w / 2, 121, LT);
}
/** Is a class game open right now? Under the words, the color of the light round the sign: the 3D frame reads it, so it turns with the words. */
const signH = 208, sign = (g, w, h, open) => {
    g.fillStyle = down(g, signH, [[0, "#16418C"], [1, "#0A1F4F"]]); g.fillRect(0, 0, w, signH); g.fillStyle = open ? GR : "#5C7198"; g.fillRect(0, signH, w, h - signH); g.fillStyle = open ? GR : "#8096BC"; g.beginPath(); g.arc(50, 70, 16, 0, TAU); g.fill(); if (open) { g.strokeStyle = "rgba(70,208,138,.4)"; g.lineWidth = 10; g.beginPath(); g.arc(50, 70, 24, 0, TAU); g.stroke(); }
    mid(g, fits(g, open ? "Game open" : "No game right now", w - 112, 58, 800, FT), 88, 70, "#FFFFFF", "left"); mid(g, fits(g, open ? "Step up to join" : "It lights up in class", w - 48, 40, 600), w / 2, 148, open ? "#BFF3D6" : LT);
};

/* ---------- the small pictures, all on one: [x, y, w, h] ---------- */
/** Store shelves, bottom to top. Auras are glowing balls, pets are 3D (js/pets3d.js). Their names are the Store's own. */
export const SHELF = [[["au-glow", "sky", "#5FB4FF"], ["au-leaf", "gr", "#46D08A"], ["au-fire", "fire", "#FF7A3D"], ["au-storm", "pur", "#A98BFF"]], [["pe-cat"], ["pe-dragon"], ["pe-fox"], ["pe-penguin"]], [["pe-owl"], ["pe-octo"], ["pe-bunny"], ["pe-frog"]]];
const nameOf = (id) => (item(id) || [])[3] || "", BITS = { cone: [0, 0, 120, 140], pool: [128, 0, 120, 100], white: [140, 112, 16, 16], coin: [256, 0, 96, 96], title0: [360, 0, 240, 58], title1: [360, 66, 240, 58] };
function bits(g) {
    const on = (k, f) => { const [x, y, w, h] = BITS[k]; g.save(); g.beginPath(); g.rect(x - 4, y - 4, w + 8, h + 8); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
    on("white", () => { g.fillStyle = "#fff"; g.fillRect(-9, -9, 40, 40); });
    // a lamp's light on the back of a shelf, and on the shelf under each thing (with its own soft shadow)
    on("cone", (w, h) => { g.fillStyle = down(g, h, [[0, "#3A6BB8"], [0.35, "#20509F"], [1, "#0E2A60"]]); g.fillRect(-4, -4, w + 8, h + 8); g.globalCompositeOperation = "lighter"; for (const [k, a] of [[1, 0.15], [0.7, 0.16], [0.42, 0.18]]) { const q = g.createRadialGradient(w / 2, -6, 0, w / 2, 40, h * 0.95 * k); q.addColorStop(0, "rgba(255,236,196," + a + ")"); q.addColorStop(1, "rgba(255,236,196,0)"); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); } });
    on("pool", (w, h) => { g.fillStyle = "#21488C"; g.fillRect(-4, -4, w + 8, h + 8); g.save(); g.translate(w / 2, h / 2); g.scale(1, h / w); const q = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.52); q.addColorStop(0, "#0A1C48"); q.addColorStop(0.36, "#123068"); q.addColorStop(0.6, "#7FA6DC"); q.addColorStop(1, "#21488C"); g.fillStyle = q; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); });
    on("coin", (w, h) => { g.fillStyle = "#D99A22"; g.fillRect(-4, -4, w + 8, h + 8); pic(g, "coin", w / 2, h / 2, 104, "#FFD36B"); });
    ["ti-ninja", "ti-legend"].forEach((id, i) => on("title" + i, (w, h) => { g.fillStyle = "#2A2A3F"; g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = down(g, h, [[0, "#4A3F2E"], [1, "#2C2A36"]]); g.fillRect(0, 0, w, h); g.fillStyle = AM; g.fillRect(0, 0, 8, h); pic(g, "star", 32, h / 2, 24, AM); mid(g, fits(g, nameOf(id), w - 64, 27, 700), 52, h / 2, "#FFE3A6", "left"); }));
}

/** What the pictures are made of: [how wide, how tall, how it is drawn, what is standing when it is needed]. In this order they fill the sheet without a gap. */
const DRAW = { work: [992, 768, work, "work"], path: [992, 768, path, "path"], head: [1040, 190, head, "stats"], store: [1088, 136, store, "store"], nums: [1056, 136, nums, "stats"], till: [186, 144, till, "store"], sign: [480, 224, sign, "class"] };
export function yourSigns(sh, has, { you, open }) {
    const out = {}, put = {}, C = 156, R = 45; for (const k in DRAW) { const [w, h, draw, id] = DRAW[k]; if (has(id)) out[k] = put[k] = sh.put(w, h, (g, a, b) => draw(g, a, b, k === "sign" ? open : you)); }
    if (out.sign) { out.lamp = part(put.sign, 480, 224, 200, signH + 5, 80, 6); out.sign = part(put.sign, 480, 224, 0, 0, 480, signH); }
    // name cards for the shelves (never a price) and the cups: a name in dark ink on cream, a cup you have won in gold
    const tags = (n, list, look) => { const r = sh.put(C * 6, R * Math.ceil(n / 6), (g) => list.forEach((t, i) => { const x = (i % 6) * C, y = Math.floor(i / 6) * R, [back, ink, bar] = look(i); g.fillStyle = back; g.fillRect(x, y, C, R); if (bar) { g.fillStyle = AM; g.fillRect(x, y, C, 6); } mid(g, fits(g, t, C - 14, 30, 700), x + C / 2, y + (bar ? 25 : 22.5), ink); })); return list.map((_, i) => part(r, C * 6, R * Math.ceil(n / 6), (i % 6) * C + 1, Math.floor(i / 6) * R + 1, C - 2, R - 2)); };
    if (has("store")) out.tags = tags(12, SHELF.flat().map(([id]) => nameOf(id)), () => ["#FFF6DF", DEEP, 1]);
    if (has("stats")) { const { got, from } = locks(you.stats); out.cups = tags(4, [1, 2, 3, 4].map((n) => nth(from + n) + " lock"), (i) => (from + i < got ? [AM, INK, 0] : ["#17397A", "#DCEBFF", 0])); }
    if (has("store") || has("stats")) { const b = sh.put(608, 144, bits); for (const k in BITS) out[k] = part(b, 608, 144, ...BITS[k]); }
    /** Paint one again. v: what it shows now (the student, or for the gate's sign whether a game is open). */
    out.paint = (k, v) => { if (put[k]) sh.again(put[k], (g, w, h) => DRAW[k][2](g, w, h, v)); };
    return out;
}

/* ---------- light: these are added to whatever is behind them, so black means nothing: [x, y, w, h] ---------- */
const LIT = { pur: [0, 0, 64, 64], gr: [68, 0, 64, 64], fire: [136, 0, 64, 64], ball: [204, 0, 96, 96], ghost: [304, 0, 100, 100], glass: [0, 104, 256, 132] };
export function yourLights(ns, has) {
    if (!["store", "stats", "me"].some(has)) return {}; const W = 408, H = 240, r = ns.put(W, H, (g) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const on = (k, f) => { const [x, y, w, h] = LIT[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, a = (c, k) => c + Math.round(k * 255).toString(16).padStart(2, "0");
        for (const [k, c] of [["pur", "#A98BFF"], ["gr", "#46D08A"], ["fire", "#FF7A3D"]]) on(k, (w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2 - 2); [[0, 0.62], [0.25, 0.3], [0.55, 0.08], [1, 0]].forEach(([o, v]) => q.addColorStop(o, a(c, v))); g.fillStyle = q; g.fillRect(0, 0, w, w); });
        on("glass", (w, h) => { g.transform(1, 0, -0.55, 1, 60, 0); for (const [x, k, v] of [[20, 46, 0.13], [74, 12, 0.09], [150, 70, 0.1], [232, 20, 0.07]]) { g.fillStyle = down(g, h, [[0, a("#CFE4FF", v)], [1, a("#CFE4FF", v * 0.2)]]); g.fillRect(x, 0, k, h); } });
        on("ghost", (w, h) => { g.translate(w / 2, h / 2 + 2); g.scale(1.06, 1.06); g.strokeStyle = "#6C93CC"; g.lineWidth = 3; g.lineCap = "round"; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(-26, -38); g.lineTo(26, -38); g.quadraticCurveTo(24, 10, 0, 13); g.quadraticCurveTo(-24, 10, -26, -38); g.moveTo(-27, -30); g.bezierCurveTo(-50, -30, -46, 0, -19, 0); g.moveTo(27, -30); g.bezierCurveTo(50, -30, 46, 0, 19, 0); g.moveTo(0, 14); g.lineTo(0, 27); g.moveTo(-20, 41); g.lineTo(20, 41); g.moveTo(-17, 28); g.lineTo(17, 28); g.stroke(); });
        on("ball", (w) => { const q = g.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w / 2 - 3); q.addColorStop(0, a("#CFE4FF", 0.02)); q.addColorStop(0.8, a("#CFE4FF", 0.12)); q.addColorStop(0.95, a("#CFE4FF", 0.5)); q.addColorStop(1, a("#CFE4FF", 0)); g.fillStyle = q; g.fillRect(0, 0, w, w); g.fillStyle = a("#FFFFFF", 0.75); g.beginPath(); g.ellipse(w * 0.34, w * 0.27, 9, 5.5, -0.7, 0, TAU); g.fill(); });
    }), out = {}; for (const k in LIT) out[k] = part(r, W, H, ...LIT[k]); return out;
}

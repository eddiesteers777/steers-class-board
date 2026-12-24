/* Anchor Board — the Arcade Hall's big leaderboard (Dec 22 2026): the same boards, the same switches and the same rules as the Arcade page's
   Leaderboard card (js/hubArcade.js boardBox), painted on the big screen. It reads nothing itself: the page hands it what it already loaded. */
import { fits } from "./hallSigns.js?v=10";
export const SHORT = { mul: "Multiplication", div: "Division", ias: "Integers\u00A0+\u00A0\u2212", imd: "Integers\u00A0\u00D7\u00A0\u00F7", int: "Integers, all", mix: "Mixed", sq: "Squares", sqr: "Square roots", cu: "Cubes", cur: "Cube roots", pct: "Percents", eq1: "Equations", fx: "Plug in", exr: "Exponents", p10: "Powers of ten" };
const ord = (g) => g + (g % 10 === 1 && g !== 11 ? "st" : g % 10 === 2 && g !== 12 ? "nd" : g % 10 === 3 && g !== 13 ? "rd" : "th");
/** data: what the Arcade page's leaderboard read (or null while it loads, or { off } when the class has no boards). err: words when it didn't load. */
export function makeBoard(data, error) {
    const S = { pick: "", who: "mine" }; let d, dl, fb, xp, picks, err;
    const trio = () => (S.pick === "today" ? dl.board : S.pick === "xp" ? xp : fb[S.pick]) || {};
    const whos = () => { if (!me.open) return []; const t = trio(), out = [["mine", d.per ? d.per + " period" : "My class"]]; if (t.all) out.push(["all", "All classes"]); if (S.pick !== "today" && t.gr) (d.grades || []).forEach((g) => out.push(["g" + g, ord(g) + " grade"])); return out; };
    const fix = () => { if (!whos().some(([k]) => k === S.who)) S.who = "mine"; };
    const step = (list, now, by) => { const i = list.findIndex(([k]) => k === now); return list[(i + by + list.length) % list.length][0]; };
    const xpOf = (r) => (r.xp != null ? r.xp : r.wx || 0), bd = () => { const t = trio(); return S.who[0] === "g" ? (t.gr || {})[S.who.slice(1)] : t[S.who] || t.mine; };
    const mineToo = () => S.who[0] !== "g" || S.who === "g" + d.myGrade;   // could this student be on the board that is showing?
    const me = {
        showMe: false,
        /** New scores: the same board stays up, if it is still there. */
        take(x, e) {
            d = x || {}; err = e || ""; me.open = !!x && !x.off; dl = d.daily && d.daily.board ? d.daily : null; fb = d.fbAll || d.fb || {}; xp = d.xp || { mine: d.mine, all: d.all };
            picks = !me.open ? [] : (dl ? [["today", "Today"]] : []).concat([["xp", "Total XP"]], Object.keys(SHORT).filter((k) => fb[k]).map((k) => [k, SHORT[k]])); if (!picks.some(([k]) => k === S.pick)) S.pick = dl ? "today" : "xp"; fix();
        },
        picks: () => picks, whos, get pick() { return S.pick; }, get who() { return S.who; },
        set(pick, who) { if (pick) S.pick = pick; if (who) S.who = who; fix(); },
        turn(by) { S.pick = step(picks, S.pick, by); fix(); }, people(by) { S.who = step(whos(), S.who, by); },
        /** The rows, each with its place as the hub's server counts them (without one, the same score shares a place). */
        rows() { let place = 0, last = null; return ((me.open && bd() && bd().top) || []).map((r, i) => { const v = S.pick === "xp" ? xpOf(r) : r.pm; if (v !== last) { place = i + 1; last = v; } return Object.assign({}, r, { n: r.n || place }); }); },
        /** Their own row when it is past the ones showing. Shown only if they look for it. */
        yours: () => (me.open && bd() && bd().you) || null, isXp: () => S.pick === "xp",
        /** What the big screen is called: with no scores to show it is a welcome sign. */
        get off() { return !!d.off; },   // this class has no leaderboard: a welcome sign stands there instead
        name: () => (d.off ? "Welcome sign" : "Leaderboard"),
        title: () => (!me.open ? (d.off ? "Welcome to the Arcade" : "Leaderboard") : S.pick === "today" ? "Today's Fact Blitz" : S.pick === "xp" ? "Total Arcade XP" : "Fact Blitz: " + SHORT[S.pick]),
        note: () => (!me.open ? "" : S.pick === "today" ? SHORT[dl.set] + (dl.goal ? "  \u00B7  goal " + dl.goal + " a minute" : "") : S.pick === "xp" ? "All the XP they've earned" : "Best right answers a minute"),
        /** The same, in the page's own words, for the panel beside it. */
        about: () => (!me.open ? me.none() : S.pick === "today" ? SHORT[dl.set] + ". Best counted try today, with 80% right or better." : S.pick === "xp" ? "All the XP they've earned." : "Best right answers per minute. Runs with 80% right or better."),
        val: (r) => (S.pick === "xp" ? xpOf(r).toLocaleString("en-US") + " XP" : r.pm + " a min"), whoName: () => (whos().find(([k]) => k === S.who) || ["", ""])[1],
        /** What to say when nobody is on it yet, in the hub's words. */
        none: () => (!me.open ? (d.off ? "Walk up to a machine and play." : err || "Getting the scores.") : S.pick === "today" ? "Nobody is on today's board yet. Be the first." : S.pick === "xp" ? "Nobody has XP yet. Play a round to be first." : "No Fact Blitz scores here yet."),
        /** An open place for the student, on a short board they aren't on. Never shown when the list is full: a place past 10 is theirs to look up. */
        spot() { const r = me.rows(); return r.length && r.length < 5 && mineToo() && !me.yours() && !r.some((q) => q.me) ? (S.pick === "today" ? "Your spot is open. Play today's set to try for it." : S.pick === "xp" ? "Your spot is open. Play a round to earn XP." : "Your spot is open. Play this set to try for it.") : ""; },
        words() { if (!me.open) return me.title() + ". " + me.none(); const r = me.rows(); return me.title() + ", " + me.whoName() + ". " + (r.length ? r.map((q) => q.n + ", " + q.nm + (q.me ? " (you)" : "") + ", " + me.val(q)).join(". ") : me.none()); },
    };
    me.take(data, error); return me;
}
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', AM = "#F2B33D", LT = "#B9D3EE", INK = "#1B1300", TAU = Math.PI * 2;
export const BW = 1200, BH = 680;
const MEDAL = [null, ["#FFE08F", "#E09A1E"], ["#F4F8FD", "#A9B9CD"], ["#EDB287", "#B0683A"]], TOP = 154, LOW = 600;
/** Words with their capitals centered on y. */
const mid = (g, t, x, y, al) => { g.textAlign = al; g.textBaseline = "alphabetic"; g.fillText(t, x, y + g.measureText("H").actualBoundingBoxAscent / 2); };
const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Paint it, 1200 x 680. k: 0 to 1 while the rows come in (1: all there). */
export function paintBoard(g, B, k = 1) {
    const W = BW, H = BH, bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1A4796"); bg.addColorStop(0.45, "#0D2A63"); bg.addColorStop(1, "#071738"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(185,211,238,.08)"; g.lineWidth = 28; for (const r of [170, 250, 330]) { g.beginPath(); g.arc(W - 70, 30, r, 0, TAU); g.stroke(); }
    if (!B.open) { g.font = "800 92px " + FT; g.fillStyle = "#fff"; mid(g, fits(g, B.title(), W - 160, 92, 800, FT), W / 2, H / 2 - 40, "center"); g.font = "600 42px " + FB; g.fillStyle = LT; mid(g, B.none(), W / 2, H / 2 + 60, "center"); return; }   // still loading, or no boards for this class
    // whose scores, top right; which board, top left
    g.font = "700 34px " + FB; const who = B.whoName(), w = g.measureText(who).width + 56, wx = W - 44 - w; pill(g, wx, 40, w, 64, 32, LT); g.fillStyle = "#081B45"; mid(g, who, wx + w / 2, 72, "center");
    const tt = fits(g, B.title(), wx - 44 - 40, 70, 800, FT); g.fillStyle = "#fff"; mid(g, tt, 44, 62, "left"); g.font = "600 32px " + FB; g.fillStyle = LT; mid(g, B.note(), 46, 118, "left");
    // the rows: tall ones when there are only a few, two columns past five
    const rows = B.rows().slice(0, 10), open = B.spot ? B.spot() : "", two = rows.length > 5, n = two ? 5 : Math.max(3, rows.length + (open ? 1 : 0)), gap = 12, cw = two ? 548 : W - 88, rh = (LOW - TOP - gap * (n - 1)) / n, z = Math.min(1.42, rh / 80);
    if (!rows.length) { g.font = "700 40px " + FB; g.fillStyle = "#fff"; mid(g, B.none ? B.none() : "No scores here yet.", W / 2, (TOP + LOW) / 2, "center"); }
    rows.forEach((r, i) => {
        const x = 44 + (two && i > 4 ? cw + 16 : 0), y = TOP + (i % 5) * (rh + gap), f = Math.max(0, Math.min(1, k * 2.2 - i * 0.12)), s = Math.sin((f * Math.PI) / 2), c = rh / 2; if (s <= 0.02) return;
        g.save(); g.translate(0, y + c); g.scale(1, s); g.translate(0, -c);
        if (r.me) { const a = g.createLinearGradient(0, 0, 0, rh); a.addColorStop(0, "#FFD479"); a.addColorStop(1, "#EFAA2C"); pill(g, x, 0, cw, rh, 20, a); } else pill(g, x, 0, cw, rh, 20, i % 2 ? "rgba(4,14,40,.5)" : "rgba(4,14,40,.66)");
        // the place: gold, silver and bronze, then plain numbers. Two people tied share a number.
        const rr = 29 * Math.min(1.3, z), mx = x + 22 + rr, m = MEDAL[r.n]; if (r.me && !m) pill(g, mx - rr, c - rr, rr * 2, rr * 2, rr, "#081B45"); else if (m) { const a = g.createLinearGradient(0, c - rr, 0, c + rr); a.addColorStop(0, m[0]); a.addColorStop(1, m[1]); pill(g, mx - rr, c - rr, rr * 2, rr * 2, rr, a); g.strokeStyle = r.me ? "#081B45" : "rgba(27,19,0,.28)"; g.lineWidth = r.me ? 4 : 3; g.beginPath(); g.arc(mx, c, rr - (r.me ? 0 : 5), 0, TAU); g.stroke(); } else pill(g, mx - rr, c - rr, rr * 2, rr * 2, rr, "#1B3F86");
        g.font = "800 " + Math.round((String(r.n).length > 1 ? 30 : 34) * Math.min(1.3, z)) + "px " + FT; g.fillStyle = m ? INK : "#fff"; mid(g, String(r.n), mx, c, "center");
        // the score, then the name in what room is left
        const vs = Math.round(35 * z), v = B.val(r), cut = v.lastIndexOf(" a min") > 0 ? " a min" : v.endsWith(" XP") ? " XP" : "", num = cut ? v.slice(0, -cut.length) : v, ux = x + cw - 26; g.font = "600 " + Math.round(vs * 0.74) + "px " + FB; g.fillStyle = r.me ? "#4A3300" : LT; const uw = cut ? g.measureText(cut).width : 0, by = c + vs * 0.35; g.textAlign = "right"; g.textBaseline = "alphabetic"; if (cut) g.fillText(cut, ux, by); g.font = "700 " + vs + "px " + FB; g.fillStyle = r.me ? INK : "#fff"; g.fillText(num, ux - uw, by); const vw = uw + g.measureText(num).width;
        const ts = Math.round(26 * Math.min(1.25, z)), tag = r.me ? "You" : B.who !== "mine" && r.per ? r.per : ""; g.font = "700 " + ts + "px " + FB; const tw = tag ? g.measureText(tag).width + (r.me ? ts * 1.1 : 0) : 0, nx = mx + rr + 20, room = ux - vw - 22 - nx - (tag ? tw + 16 : 0), nm = fits(g, r.nm, room, Math.round(39 * z), 700, FB, 28); g.fillStyle = r.me ? INK : "#fff"; mid(g, nm, nx, c, "left");
        if (tag) { const tx = nx + g.measureText(nm).width + 16; g.font = "700 " + ts + "px " + FB; if (r.me) { pill(g, tx, c - ts * 0.8, tw, ts * 1.6, ts * 0.8, "#081B45"); g.fillStyle = "#fff"; mid(g, tag, tx + tw / 2, c, "center"); } else { g.fillStyle = "#8FB2DA"; mid(g, tag, tx, c, "left"); } }
        g.restore();
    });
    if (open) { const y = TOP + rows.length * (rh + gap); g.globalAlpha = Math.max(0, Math.min(1, k * 2 - 0.8)); g.strokeStyle = "rgba(242,179,61,.8)"; g.lineWidth = 4; g.setLineDash([16, 13]); g.beginPath(); g.roundRect(46, y + 2, W - 92, rh - 4, 20); g.stroke(); g.setLineDash([]); g.fillStyle = "#FFE3A6"; const t = fits(g, open, W - 180, Math.round(36 * Math.min(1.1, z)), 600); mid(g, t, W / 2, y + rh / 2, "center"); g.globalAlpha = 1; }
    // the same two switches as the desk: amber arrows for which board, light blue for whose scores
    const sw = (x, c, list, on, t, a, b, end) => { const at = Math.max(0, list.findIndex(([q]) => q === on)), m = Math.min(list.length, 17), dw = 21; g.font = "700 27px " + FB; const lw = g.measureText(t).width, all = 58 + (m - 1) * dw + 30, x0 = end ? x - all - lw - 20 : x; g.fillStyle = c; mid(g, t, x0, 640, "left"); const q = x0 + lw + 20, tri = (cx, r) => { g.save(); g.translate(cx, 640); g.rotate(r); g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -11); g.lineTo(-7, 11); g.closePath(); g.fill(); g.restore(); }; tri(q + 10, a); for (let i = 0; i < m; i++) { g.globalAlpha = i === at ? 1 : 0.34; g.beginPath(); g.arc(q + 42 + i * dw, 640, i === at ? 8.5 : 6, 0, TAU); g.fill(); } g.globalAlpha = 1; tri(q + 42 + (m - 1) * dw + 32, b); };
    g.fillStyle = "rgba(185,211,238,.18)"; g.fillRect(44, 614, W - 88, 2); sw(44, AM, B.picks(), B.pick, "Which board", Math.PI, 0, false); sw(W - 44, LT, B.whos(), B.who, "Whose scores", -Math.PI / 2, Math.PI / 2, true);
}
/**
 * The board turns over like an old billboard: thin slats, each a box turning from the last picture to the next one. Another board turns
 * the slats sideways, other people roll them up or down, the same way as the arrows on the desk. now(): start from what is showing and
 * paint the new one. draw(g, k): one moment, 0 to 1. Only pictures are moved, so it is lighter than writing the words again.
 */
export function makeFlip(B) {
    const make = () => { const c = document.createElement("canvas"); c.width = BW; c.height = BH; return c; }; let was = make(), to = make(), at = [0, 0], up = false, back = false; paintBoard(to.getContext("2d"), B);
    const place = () => [B.picks().findIndex(([k]) => k === B.pick), B.whos().findIndex(([k]) => k === B.who)]; at = place();
    return {
        now() { [was, to] = [to, was]; paintBoard(to.getContext("2d"), B); const [a, b] = place(), one = a !== at[0], d = one ? a - at[0] : b - at[1], len = one ? B.picks().length : B.whos().length; up = !one; back = len > 2 && Math.abs(d) === len - 1 ? d > 0 : d < 0; at = [a, b]; },
        draw(g, k) {
            if (k >= 1) { g.drawImage(to, 0, 0); return; } const n = up ? 17 : 24, L = (up ? BH : BW) / n; g.fillStyle = "#040C22"; g.fillRect(0, 0, BW, BH);
            for (let i = 0; i < n; i++) {
                const o = (back ? n - 1 - i : i) / (n - 1), q = Math.max(0, Math.min(1, k * 2 - o)), e = q * q * (3 - 2 * q), a = (e * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), f = c / (c + s), x = i * L, w1 = L * f, w2 = L - w1, x1 = back ? x + w2 : x, x2 = back ? x : x + w1;   // the two faces you can see of a turning box
                if (up) { if (w1 > 0.4) { g.drawImage(was, 0, x, BW, L, 0, x1, BW, w1); g.fillStyle = "rgba(2,8,26," + 0.8 * s + ")"; g.fillRect(0, x1, BW, w1); } if (w2 > 0.4) { g.drawImage(to, 0, x, BW, L, 0, x2, BW, w2); g.fillStyle = "rgba(2,8,26," + 0.62 * c + ")"; g.fillRect(0, x2, BW, w2); } }
                else { if (w1 > 0.4) { g.drawImage(was, x, 0, L, BH, x1, 0, w1, BH); g.fillStyle = "rgba(2,8,26," + 0.8 * s + ")"; g.fillRect(x1, 0, w1, BH); } if (w2 > 0.4) { g.drawImage(to, x, 0, L, BH, x2, 0, w2, BH); g.fillStyle = "rgba(2,8,26," + 0.62 * c + ")"; g.fillRect(x2, 0, w2, BH); } }
                const l = 0.55 * Math.sin(2 * a); if (l > 0.03) { g.fillStyle = "rgba(207,228,255," + l + ")"; if (up) g.fillRect(0, x + (back ? w2 : w1) - 1, BW, 2); else g.fillRect(x + (back ? w2 : w1) - 1, 0, 2, BH); }
            }
        },
    };
}

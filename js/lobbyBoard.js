/* The main lobby's board: the week on the left, today on the right (Dec 23 2026). Painted when the room opens and when the week changes.
   a: what js/lobbyCore.js boardOf gives: { title, sub, days: [{ d, l, tag, off }], today (0 to 4, or -1), day, lt, steps: [], note }, or null: nothing posted. */
export const AW = 1680, AH = 952;
const FB = '"Instrument Sans", system-ui, sans-serif', FT = '"Bricolage Grotesque", ' + FB, INK = "#1D2126", SOFT = "#5C646D", LINE = "#DDE0E4", TEAL = "#234A55", RED = "#A33A2C";   // the Crest cards' colors for the lobby (css/crest.css, Dec 25 2026): white, with the lobby's teal
const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Lines no wider than w, at most max; what doesn't fit ends in three dots. */
export function wrap(g, t, w, max = 3) { const out = []; let l = ""; for (const q of String(t).split(" ")) { if (l && g.measureText(l + " " + q).width > w) { out.push(l); l = q; } else l = l ? l + " " + q : q; } out.push(l); if (out.length > max) { let s = out[max - 1]; while (s && g.measureText(s + "\u2026").width > w) s = s.slice(0, -1); return [...out.slice(0, max - 1), s + "\u2026"]; } return out; }
const rule = (g, x, y, w, c) => { g.fillStyle = c; g.fillRect(x, y, w, 3); };
export function paintAgenda(g, a) {
    g.textBaseline = "alphabetic"; g.textAlign = "left"; if (!a) { g.fillStyle = TEAL; g.fillRect(0, 0, AW, AH); rule(g, 0, AH - 34, AW, "rgba(255,255,255,.36)"); g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "700 150px " + FT; g.fillText("Welcome in", AW / 2, AH / 2 - 40); g.font = "500 66px " + FB; g.fillStyle = "rgba(255,255,255,.88)"; g.fillText("Your teacher hasn't posted this week yet.", AW / 2, AH / 2 + 76); g.textAlign = "left"; return; }
    const x = 890, w = AW - x, m = x + 66, mw = w - 132; g.fillStyle = "#fff"; g.fillRect(0, 0, AW, AH); g.fillStyle = TEAL; g.fillRect(x, 0, w, AH);
    g.font = "700 88px " + FT; g.fillStyle = INK; g.fillText(a.title, 70, 124); g.font = "500 38px " + FB; g.fillStyle = SOFT; g.textAlign = "right"; g.fillText(a.sub, x - 70, 120); g.textAlign = "left";
    const y0 = 178, rh = 140, lw = x - 104; a.days.forEach((d, i) => {   // today is the band of teal; the days behind it and the days off are the quiet ones
        const y = y0 + i * rh, on = i === a.today, dim = i < a.today || d.off; if (on) pill(g, 44, y + 5, lw + 16, rh - 10, 22, TEAL); else if (i && i !== a.today + 1) rule(g, 70, y, lw - 36, LINE);
        g.fillStyle = on ? "#fff" : dim ? SOFT : INK; g.font = "700 50px " + FT; g.fillText(d.d, 74, y + 87); g.font = (on ? "600" : "500") + " 39px " + FB; const L = wrap(g, d.l, lw - 210 - (d.tag ? 140 : 0), 2); L.forEach((t, k) => g.fillText(t, 212, y + (L.length > 1 ? 62 : 85) + k * 46));
        if (d.tag) { pill(g, lw - 92, y + 42, 118, 56, 14, RED); g.fillStyle = "#fff"; g.font = "600 33px " + FB; g.textAlign = "center"; g.fillText(d.tag, lw - 33, y + 82); g.textAlign = "left"; }
    });
    g.fillStyle = "rgba(255,255,255,.88)"; g.font = "600 38px " + FB; g.fillText(a.day, m, 112); g.fillStyle = "#fff"; g.font = "700 60px " + FT; let y = 188; wrap(g, a.lt, mw, 3).forEach((t) => { g.fillText(t, m, y); y += 68; });
    y += 4; a.steps.slice(0, a.note ? 5 : 6).forEach((s, i) => { if (y > AH - (a.note ? 240 : 130)) return; rule(g, m, y, mw, "rgba(255,255,255,.26)"); g.fillStyle = "rgba(255,255,255,.8)"; g.font = "700 46px " + FT; g.fillText(String(i + 1), m, y + 62); g.fillStyle = "#fff"; g.font = "500 42px " + FB; g.fillText(wrap(g, s, mw - 80, 1)[0], m + 70, y + 60); y += 92; });
    if (a.note) { pill(g, m, AH - 164, mw, 92, 18, "#fff"); g.fillStyle = /^(Quiz|Test)/.test(a.note) ? RED : TEAL; g.font = "700 40px " + FB; g.fillText(wrap(g, a.note, mw - 70, 1)[0], m + 34, AH - 104); }
}

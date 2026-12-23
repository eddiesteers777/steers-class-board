/* The main lobby's board: the week on the left, today on the right (Dec 23 2026). Painted when the room opens and when the week changes.
   a: what js/lobbyCore.js boardOf gives: { title, sub, days: [{ d, l, tag, off }], today (0 to 4, or -1), day, lt, steps: [], note }, or null: nothing posted. */
export const AW = 1680, AH = 952;
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', AM = "#F2B33D", LT = "#B9D3EE";
const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Lines no wider than w, at most max; what doesn't fit ends in three dots. */
export function wrap(g, t, w, max = 3) { const out = []; let l = ""; for (const q of String(t).split(" ")) { if (l && g.measureText(l + " " + q).width > w) { out.push(l); l = q; } else l = l ? l + " " + q : q; } out.push(l); if (out.length > max) { let s = out[max - 1]; while (s && g.measureText(s + "\u2026").width > w) s = s.slice(0, -1); return [...out.slice(0, max - 1), s + "\u2026"]; } return out; }
const back = (g) => { const b = g.createLinearGradient(0, 0, 0, AH); b.addColorStop(0, "#1A4796"); b.addColorStop(0.5, "#0D2A63"); b.addColorStop(1, "#071738"); g.fillStyle = b; g.fillRect(0, 0, AW, AH); g.textBaseline = "alphabetic"; g.textAlign = "left"; };
export function paintAgenda(g, a) {
    back(g); if (!a) { g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "800 112px " + FT; g.fillText("Welcome in", AW / 2, AH / 2 - 40); g.font = "600 52px " + FB; g.fillStyle = LT; g.fillText("Your teacher hasn't posted this week yet.", AW / 2, AH / 2 + 56); g.textAlign = "left"; return; }
    g.font = "800 78px " + FT; g.fillStyle = "#fff"; g.fillText(a.title, 56, 104); g.font = "600 38px " + FB; g.fillStyle = LT; g.fillText(a.sub, 58, 156);
    const y0 = 196, rh = 134, lw = 770; a.days.forEach((d, i) => {
        const y = y0 + i * (rh + 12), on = i === a.today, past = i < a.today; if (on) { const q = g.createLinearGradient(0, y, 0, y + rh); q.addColorStop(0, "#FFD479"); q.addColorStop(1, "#EFAA2C"); pill(g, 44, y, lw, rh, 24, q); } else pill(g, 44, y, lw, rh, 24, past ? "rgba(4,14,40,.38)" : "rgba(4,14,40,.6)");
        g.fillStyle = on ? "#1B1300" : past || d.off ? "#D9B56B" : AM; g.font = "800 50px " + FT; g.fillText(d.d, 74, y + 84);
        g.fillStyle = on ? "#1B1300" : past || d.off ? "#A9BDDB" : "#fff"; g.font = "700 38px " + FB; const L = wrap(g, d.l, lw - 200 - (d.tag ? 128 : 0), 2); L.forEach((t, k) => g.fillText(t, 206, y + (L.length > 1 ? 58 : 82) + k * 46));
        if (d.tag) { pill(g, 44 + lw - 142, y + 38, 118, 58, 29, "#C93A35"); g.fillStyle = "#fff"; g.font = "800 34px " + FT; g.textAlign = "center"; g.fillText(d.tag, 44 + lw - 83, y + 79); g.textAlign = "left"; }
    });
    const x = 850, w = AW - x - 44; pill(g, x, 48, w, AH - 92, 34, "rgba(4,14,40,.55)"); g.strokeStyle = "rgba(242,179,61,.75)"; g.lineWidth = 5; g.beginPath(); g.roundRect(x, 48, w, AH - 92, 34); g.stroke();
    g.fillStyle = AM; g.font = "800 44px " + FT; g.fillText(a.day, x + 44, 122); g.fillStyle = "#fff"; g.font = "800 54px " + FT; let y = 196; wrap(g, a.lt, w - 88, 3).forEach((t) => { g.fillText(t, x + 44, y); y += 62; });
    y += 22; g.font = "600 42px " + FB; a.steps.slice(0, a.note ? 5 : 6).forEach((s, i) => { if (y > AH - (a.note ? 240 : 130)) return; pill(g, x + 44, y, 60, 60, 30, "#1F55A8"); g.fillStyle = "#fff"; g.font = "800 34px " + FT; g.textAlign = "center"; g.fillText(String(i + 1), x + 74, y + 42); g.textAlign = "left"; g.font = "600 42px " + FB; g.fillText(wrap(g, s, w - 190, 1)[0], x + 128, y + 45); y += 84; });
    if (a.note) { pill(g, x + 44, AH - 164, w - 88, 88, 20, /^(Quiz|Test)/.test(a.note) ? "#C93A35" : "#1F55A8"); g.fillStyle = "#fff"; g.font = "800 40px " + FT; g.fillText(wrap(g, a.note, w - 150, 1)[0], x + 74, AH - 106); }
}

/* The main lobby's agenda board (DESIGN DRAFT, Dec 23 2026): the week on the left, today on the right, painted once.
   a: { title, days: [{ d, l (the agenda line), tag }], today (0 to 4, or -1), lt, steps: [], note }. All of it is on the class page already. */
export const AW = 1680, AH = 952;
const FT = '"Bricolage Grotesque", sans-serif', FB = '"Instrument Sans", sans-serif', AM = "#F2B33D", LT = "#B9D3EE";
const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export function wrap(g, t, w, max = 3) { const out = []; let l = ""; for (const q of t.split(" ")) { if (l && g.measureText(l + " " + q).width > w) { out.push(l); l = q; } else l = l ? l + " " + q : q; } out.push(l); return out.slice(0, max); }
export function paintAgenda(g, a) {
    const b = g.createLinearGradient(0, 0, 0, AH); b.addColorStop(0, "#1A4796"); b.addColorStop(0.5, "#0D2A63"); b.addColorStop(1, "#071738"); g.fillStyle = b; g.fillRect(0, 0, AW, AH); g.textBaseline = "alphabetic";
    g.font = "800 78px " + FT; g.fillStyle = "#fff"; g.fillText(a.title, 56, 104); g.font = "600 38px " + FB; g.fillStyle = LT; g.fillText(a.sub, 58, 156);
    const y0 = 196, rh = 134, lw = 770; a.days.forEach((d, i) => {
        const y = y0 + i * (rh + 12), on = i === a.today, off = d.off; if (on) { const q = g.createLinearGradient(0, y, 0, y + rh); q.addColorStop(0, "#FFD479"); q.addColorStop(1, "#EFAA2C"); pill(g, 44, y, lw, rh, 24, q); } else pill(g, 44, y, lw, rh, 24, "rgba(4,14,40,.6)");
        g.globalAlpha = i < a.today || off ? 0.62 : 1; g.fillStyle = on ? "#1B1300" : AM; g.font = "800 50px " + FT; g.fillText(d.d, 74, y + 84);
        g.fillStyle = on ? "#1B1300" : "#fff"; g.font = "700 38px " + FB; const tw = d.tag ? 128 : 0, L = wrap(g, d.l, lw - 200 - tw, 2); L.forEach((t, k) => g.fillText(t, 206, y + (L.length > 1 ? 58 : 82) + k * 46));
        if (d.tag) { pill(g, 44 + lw - 142, y + 38, 118, 58, 29, "#D9443F"); g.fillStyle = "#fff"; g.font = "800 34px " + FT; g.textAlign = "center"; g.fillText(d.tag, 44 + lw - 83, y + 79); g.textAlign = "left"; } g.globalAlpha = 1;
    });
    const x = 850, w = AW - x - 44; pill(g, x, 48, w, AH - 92, 34, "rgba(4,14,40,.55)"); g.strokeStyle = "rgba(242,179,61,.75)"; g.lineWidth = 5; g.beginPath(); g.roundRect(x, 48, w, AH - 92, 34); g.stroke();
    g.fillStyle = AM; g.font = "800 44px " + FT; g.fillText("Today, " + a.day, x + 44, 122); g.fillStyle = "#fff"; g.font = "800 54px " + FT; let y = 196; wrap(g, a.lt, w - 88, 3).forEach((t) => { g.fillText(t, x + 44, y); y += 62; });
    y += 22; a.steps.forEach((s, i) => { pill(g, x + 44, y, 60, 60, 30, "#1F55A8"); g.fillStyle = "#fff"; g.font = "800 34px " + FT; g.textAlign = "center"; g.fillText(String(i + 1), x + 74, y + 42); g.textAlign = "left"; g.font = "600 42px " + FB; g.fillText(s, x + 128, y + 45); y += 84; });
    if (a.note) { pill(g, x + 44, AH - 164, w - 88, 88, 20, "rgba(217,68,63,.92)"); g.fillStyle = "#fff"; g.font = "800 40px " + FT; g.fillText(a.note, x + 74, AH - 106); }
}

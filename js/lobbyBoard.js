/* The main lobby's board: today on the left, big, and the week on the right (Dec 23 2026). Painted when the room opens and when the week changes.
   Dec 26 2026, Eddie: "it didn't look good like from afar when you're looking at the agenda for the day". So it is a lacquered board in the room's own colors, and what matters most is
   big enough to read from where a student comes in: the day, what they are learning, and the quiz. The steps and the week are for walking up to.
   a: what js/lobbyCore.js boardOf gives: { title, sub, days: [{ d, l, tag, off }], today (0 to 4, or -1), day, lt, steps: [], note }, or null: nothing posted. { blank: true }: no words, for the picture of the room that is there first (tools/hub/harbor/lobby/LOBBY.md). */
export const AW = 1680, AH = 952;
const FB = '"Instrument Sans", system-ui, sans-serif', FT = '"Bricolage Grotesque", ' + FB, IVORY = "#FBF1DD", SOFT = "#CDB594", BRASS = "#E9BE74", INK = "#23150C", RED = "#A8352A", LINE = "rgba(233,190,116,.3)";
const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Lines no wider than w, at most max; what doesn't fit ends in three dots. */
export function wrap(g, t, w, max = 3) { const out = []; let l = ""; for (const q of String(t).split(" ")) { if (l && g.measureText(l + " " + q).width > w) { out.push(l); l = q; } else l = l ? l + " " + q : q; } out.push(l); if (out.length > max) { let s = out[max - 1]; while (s && g.measureText(s + "\u2026").width > w) s = s.slice(0, -1); return [...out.slice(0, max - 1), s + "\u2026"]; } return out; }
const rule = (g, x, y, w, c = LINE) => { g.fillStyle = c; g.fillRect(x, y, w, 3); }, gold = (g, y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, "#FFE3A8"); q.addColorStop(0.55, "#E9BA68"); q.addColorStop(1, "#C98F3E"); return q; };
/** The biggest size, from `from` down, at which t takes no more than max lines of w, its lines about as long as each other. */
const fits = (g, t, w, from, to, max) => { for (let s = from; ; s -= 4) { g.font = "700 " + s + "px " + FT; const L = wrap(g, t, w, 9); if (L.length > max && s > to) continue; let n = w; while (n > 200 && wrap(g, t, n - 16, 9).length === L.length) n -= 16; return [s, wrap(g, t, L.length > max ? w : n, max)]; } };
/** Dark lacquer, lit from the lamps over it, with a brass line inlaid round it. */
function back(g) {
    let q = g.createLinearGradient(0, 0, 0, AH); q.addColorStop(0, "#3B2316"); q.addColorStop(0.35, "#29180E"); q.addColorStop(1, "#1C100A"); g.fillStyle = q; g.fillRect(0, 0, AW, AH);
    for (const x of [AW * 0.25, AW * 0.75]) { q = g.createRadialGradient(x, -120, 40, x, -120, 760); q.addColorStop(0, "rgba(255,206,132,.3)"); q.addColorStop(1, "rgba(255,206,132,0)"); g.fillStyle = q; g.fillRect(0, 0, AW, AH); }
    const d = 26, c = 34; g.strokeStyle = gold(g, 0, AH); g.lineWidth = 5; g.beginPath(); g.moveTo(d + c, d); g.lineTo(AW - d - c, d); g.arc(AW - d, d, c, Math.PI, Math.PI / 2, true); g.lineTo(AW - d, AH - d - c); g.arc(AW - d, AH - d, c, -Math.PI / 2, Math.PI, true); g.lineTo(d + c, AH - d); g.arc(d, AH - d, c, 0, -Math.PI / 2, true); g.lineTo(d, d + c); g.arc(d, d, c, Math.PI / 2, 0, true); g.closePath(); g.stroke();
    g.textBaseline = "alphabetic"; g.textAlign = "left";
}
export function paintAgenda(g, a) {
    back(g); if (a && a.blank) return; if (!a) { g.textAlign = "center"; g.fillStyle = gold(g, 300, 470); g.font = "700 190px " + FT; g.fillText("Welcome in", AW / 2, AH / 2 - 10); g.font = "500 66px " + FB; g.fillStyle = IVORY; g.fillText("Your teacher hasn't posted this week yet.", AW / 2, AH / 2 + 116); g.textAlign = "left"; return; }
    // today
    const x = 84, w = 806, day = a.day.replace(/^Today, /, ""); let y = 150; g.fillStyle = gold(g, 82, 154); g.font = "700 96px " + FT; g.fillText(day, x, y); y = 184; rule(g, x, y, w, "rgba(233,190,116,.75)");
    const steps = a.steps.slice(0, a.note ? 5 : 6), foot = a.note ? AH - 206 : AH - 78, [s, L] = fits(g, a.lt, w, 88 - Math.max(0, steps.length - 3) * 4, 60, 3); y += 14; g.fillStyle = IVORY; g.font = "700 " + s + "px " + FT; L.forEach((t) => { y += s * 1.04; g.fillText(t, x, y); }); y += 40;
    if (steps.length) { const n = Math.min(steps.length, Math.max(1, Math.floor((foot - y) / 50))), p = Math.min(78, (foot - y) / n), z = Math.min(50, p * 0.74); for (let i = 0; i < n; i++) { const b = y + p * i + p * 0.7; g.font = "700 " + z + "px " + FT; g.fillStyle = BRASS; g.fillText(String(i + 1), x, b); g.font = "500 " + z + "px " + FB; g.fillStyle = "#F0E1C8"; g.fillText(wrap(g, steps[i], w - 66, 1)[0], x + 60, b); } }
    if (a.note) { const quiz = /^(Quiz|Test)/.test(a.note); pill(g, x - 12, AH - 184, w + 24, 112, 20, quiz ? RED : gold(g, AH - 184, AH - 72)); g.fillStyle = quiz ? "#FFF4E2" : INK; let k = 70; do { g.font = "700 " + k + "px " + FT; k -= 4; } while (k > 40 && g.measureText(a.note).width > w - 50); g.fillText(wrap(g, a.note, w - 40, 1)[0], x + 24, AH - 128 + k * 0.36 + 2); }
    // the week
    const X = 968, W = AW - 74 - X; g.fillStyle = "rgba(233,190,116,.45)"; g.fillRect(X - 42, 84, 3, AH - 168); g.font = "700 62px " + FT; g.fillStyle = IVORY; g.fillText(a.title, X, 146); g.font = "500 36px " + FB; g.fillStyle = SOFT; g.textAlign = "right"; g.fillText(a.sub, X + W, 144); g.textAlign = "left";
    const y0 = 186, rh = (AH - 84 - y0) / 5; a.days.forEach((d, i) => {   // today is the brass plate; the days behind it and the days off are the quiet ones
        const t = y0 + i * rh, on = i === a.today, dim = i < a.today || d.off; if (on) pill(g, X - 18, t + 6, W + 36, rh - 12, 18, gold(g, t, t + rh)); else if (i && i !== a.today + 1) rule(g, X, t, W);
        g.fillStyle = on ? INK : dim ? SOFT : BRASS; g.font = "700 56px " + FT; g.fillText(d.d, X + 4, t + rh / 2 + 20); g.fillStyle = on ? INK : dim ? SOFT : IVORY; g.font = (on ? "600" : "500") + " 41px " + FB; const M = wrap(g, d.l, W - 158 - (d.tag ? 128 : 0), 2); M.forEach((q, k) => g.fillText(q, X + 146, t + rh / 2 + (M.length > 1 ? -9 : 15) + k * 47));
        if (d.tag) { pill(g, X + W - 116, t + rh / 2 - 30, 116, 60, 14, RED); g.fillStyle = "#FFF4E2"; g.font = "700 35px " + FB; g.textAlign = "center"; g.fillText(d.tag, X + W - 58, t + rh / 2 + 13); g.textAlign = "left"; }
    });
}

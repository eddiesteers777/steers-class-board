/* ==========================================
   Anchor Board — Paint Pier on the projected board (Dec 27 2026): the two teams, and who has the most points. js/arenaLive.js
   loads it only for a Paint Pier game and hands it the scoreboard. kd: [number, name, look, points, freezes, team, how much of their list is in].
========================================== */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COLORS = ["#FF8A2A", "#14C2A8"];
export function paintBoard(d, { top = [], foot = [] } = {}) {
    const box = el("div", "ptboard"), head = el("div", "ptbhead"), rows = (d.kd || []).slice();
    if (d.teams && d.teams.length) d.teams.slice().sort((a, b) => a.t - b.t).forEach((t) => { const c = el("div", "ptbteam"); c.style.setProperty("--tc", COLORS[t.t ? 1 : 0]); c.append(el("span", null, t.nm), el("b", null, String(t.sc)), el("small", null, t.n + (t.n === 1 ? " player" : " players"))); head.append(c); });
    head.append(...top);
    const list = el("ol", "ptblist");
    rows.sort((a, b) => b[3] - a[3]).slice(0, 10).forEach((r, i) => { const li = el("li"); if (d.teams) li.style.setProperty("--tc", COLORS[r[5] ? 1 : 0]); li.append(el("b", null, String(i + 1)), el("span", null, String(r[1])), el("small", null, r[4] + (r[4] === 1 ? " freeze" : " freezes")), el("strong", null, String(r[3]))); list.append(li); });
    if (!rows.length) list.append(el("li", null, "Scores show here once somebody lands a freeze or a right answer."));
    const bottom = el("div", "ptbfoot"); bottom.append(...foot);
    box.append(head, list, bottom); return box;
}

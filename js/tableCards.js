/* ==========================================
   Anchor Board — the board and card games on the Arcade page (Dec 24 2026; Eddie: "Let's rename that room and add real board games"). In the 3D hall they
   have a room of their own with tables (js/hallDen.js); on the page they get a table of their own under the machines, a card for each game.

   tableRoom(list) -> the section, or null. list: [{ id, t, d, best (words, or ""), open(), mate() (a room for two) or null }]
========================================== */
import { picSvg } from "./tableArt.js?v=1";
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export function tableRoom(list) {
    if (!list.length) return null; const box = el("section", "ar-den"), row = el("div", "ar-tbs"); box.setAttribute("aria-label", "Board games"); box.append(el("h3", "ar-denh", "Board games"), el("p", "ar-denp", "Pull up a chair. Play the computer or a classmate, and earn your moves with right answers."), row);
    for (const o of list) {
        const c = el("article", "ar-tb"), pic = el("div", "ar-tbp ar-art"), t = el("div", "ar-tbt"), go = el("div", "ar-tbgo"), play = el("button", "ar-play", "Play"); c.dataset.cab = o.id; pic.innerHTML = picSvg(o.id); play.type = "button"; play.setAttribute("aria-label", "Play " + o.t); play.onclick = o.open; pic.onclick = o.open;
        t.append(el("h4", null, o.t), el("p", null, o.d), el("span", "ar-tbb", o.best ? "Best: " + o.best : "New")); go.append(play); if (o.mate) { const m = el("button", "ar-play ar-ghost", "1v1"); m.type = "button"; m.setAttribute("aria-label", o.t + " with a classmate"); m.onclick = o.mate; go.append(m); } c.append(pic, t, go); row.append(c);
    }
    return box;
}

/* ==========================================
   Anchor Board — the game work bar (Dec 25 2026, QUEUE 391 step 2): how far along a student is, over every game that counts, always in the same place.
   Eddie's plan said the same corner of every game. No corner is free in all 22 (names and coins on the left, sound and Leave on the right, answers along the
   bottom on a phone), so it is one slim bar across the very top and the game starts under it (css/lobby.css html.gw-on). Nothing is ever covered.

   gameBar(x): x: { s: the standard, t: its topic in a student's words, r: right so far, n: the goal, save: they have enough, and it saves when this round ends }, or null: put it away.
   js/hubArcade.js calls it. It only shows; the count is js/gameWork.js's.
========================================== */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** What it says: "6 of 10 right", and past the goal only that it's done. A count never goes over its goal. */
export const barWords = (x) => (x.r < x.n ? x.r + " of " + x.n + " right" : x.save ? "Finish this round to save it" : "Done. " + x.n + " of " + x.n + " right");
let box = null, drawn = "";
export function gameBar(x) {
    const key = x ? [x.s, x.n, x.t].join("|") : ""; if (!x) { if (box) { box.remove(); box = null; document.documentElement.classList.remove("gw-on"); } drawn = ""; return; }
    if (!box || drawn !== key) {
        const had = box; box = el("div", "gw-bar"); box.setAttribute("role", "img"); const dots = el("span", "gw-bd"); for (let i = 0; i < x.n; i++) dots.append(el("i")); box.append(el("b", null, x.s), el("span", "gw-bt", x.t), dots, el("span", "gw-bn")); drawn = key;
        if (had) had.replaceWith(box); else document.body.append(box); document.documentElement.classList.add("gw-on");
    }
    const w = barWords(x); box.lastChild.textContent = w; box.classList.toggle("done", x.r >= x.n); box.setAttribute("aria-label", "Game work, " + x.t + ": " + w); [...box.querySelectorAll("i")].forEach((d, i) => d.classList.toggle("on", i < x.r));
}

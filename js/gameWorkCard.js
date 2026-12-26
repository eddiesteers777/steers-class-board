/* ==========================================
   Anchor Board — Game work, the student's card (Dec 25 2026, QUEUE 391): one card with the games that count and nothing else, so nobody walks the city
   looking for them. Eddie: "they can play the game of their choice while doing it". Tap a game and it opens. The rules are js/gameWork.js; the main lobby
   (js/lobbyPage.js) shows it, and so does the teacher's page as the student will see it (js/gameWorkPage.js). Styles: css/lobby.css (.gw).

   workCard({ w: { s, gs, n }, r: right so far, play(g), quiet }) -> the card. play left out: a picture of the card, nothing to press. quiet: something else on the page is the one amber button.
   artOf(g) -> a game's picture.
========================================== */
import { GAMES } from "./gameWork.js?v=2";
import { topicOf } from "./findCore.js?v=2";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const artOf = (g) => new URL("../art/games/" + g + ".webp?v=1", import.meta.url).href;
/** A standard in a student's words, or its code when it has none. "y = mx + b" stays on one line. */
export const topic = (s) => (topicOf(s) || s).replace(/ ([=+−]) /g, "\u00a0$1\u00a0");
/** The games in the order they are shown: the ones made for the standard first. */
export const inOrder = (gs) => [...gs.filter((g) => !GAMES[g].any), ...gs.filter((g) => GAMES[g].any)];

export function workCard({ w, r, play, quiet }) {
    const c = el("section", "gw" + (w.gs.length === 1 ? " one" : w.gs.length < 5 ? " few" : "") + (quiet ? " quiet" : "")), head = el("div", "gw-h"), t = el("div"), h = el("h2", null, topic(w.s)), prog = el("div", "gw-p"), dots = el("div", "gw-d"), grid = el("div", "gw-g"), got = Math.min(r, w.n);
    h.tabIndex = -1; t.append(el("p", "gw-k", "From your teacher"), h, el("p", null, w.gs.length === 1 ? "Get " + w.n + " right in this game." : "Get " + w.n + " right in any of these games. Switch whenever you want."));
    dots.style.gridTemplateColumns = "repeat(" + w.n + ",1fr)"; dots.setAttribute("aria-hidden", "true"); for (let i = 0; i < w.n; i++) dots.append(el("i", i < got ? "on" : "")); prog.append(el("b", null, got + " of " + w.n + " right"), dots); head.append(t, prog);
    inOrder(w.gs).forEach((g) => {
        const G = GAMES[g], b = el(play ? "button" : "div", "gw-t"), im = el("img"), x = el("span", "gw-x"), nm = el("b", null, G.t), go = el("span", "gw-go", "Play"); im.src = artOf(g); im.alt = ""; im.width = 420; im.height = 296;
        if (!G.any) nm.append(el("small", null, "Made for this")); x.append(nm); if (w.gs.length === 1) x.append(el("span", "gw-s", G.d + ".")); x.append(go); b.append(im, x); if (play) { b.type = "button"; b.setAttribute("aria-label", "Play " + G.t); b.onclick = () => play(g); } grid.append(b);
    });
    c.append(head, grid); return c;
}

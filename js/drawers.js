/* ==========================================
   Anchor Board — one drawer at a time on the Remote (Dec 17, 2026; Gemini audit, Eddie's list item 4).
   Three side drawers can open on the Remote: Class tally (#tally, js/tally.js), Live notes (#notesPanel,
   js/liveNotes.js) and the Review game controls (#gamePanel, js/games.js). On a Chromebook two at once squeeze the
   board picture. The one opened last wins:
   - Class tally opens: Live notes closes (its own button, so its state stays right), and the game controls step
     aside (body.drawer-tally hides them) until the tally closes. The game itself keeps running.
   - Live notes or the game controls open: Class tally closes.
   Live notes and the game controls never show together already (Live notes hides on the game screens).
   Nothing is saved here; it only watches which drawers are showing.
========================================== */
const $ = (id) => document.getElementById(id);

function start() {
    const tally = $("tally"); if (!tally) return;
    let was = { tally: false, notes: false, game: false };
    const closeTally = () => { const c = $("tallyClose"); if (c) c.click(); else { tally.hidden = true; const o = $("tallyOpen"); if (o) o.setAttribute("aria-expanded", "false"); } };
    const closeNotes = () => { const o = $("notesOpen"); if (o && o.getAttribute("aria-expanded") === "true") o.click(); };
    const check = () => {
        const notesEl = $("notesPanel"), gameEl = $("gamePanel");
        const now = { tally: !tally.hidden, notes: !!notesEl && !notesEl.hidden, game: !!gameEl && !gameEl.hidden };
        if (now.tally && !was.tally) { if (now.notes) closeNotes(); }
        else if (now.tally && ((now.notes && !was.notes) || (now.game && !was.game))) { closeTally(); now.tally = false; }
        document.body.classList.toggle("drawer-tally", now.tally && now.game);
        was = now;
    };
    const mo = new MutationObserver(check);
    mo.observe(tally, { attributes: true, attributeFilter: ["hidden"] });
    const body = document.querySelector(".cbody");
    if (body) mo.observe(body, { attributes: true, attributeFilter: ["hidden"], subtree: true, childList: true });
    check();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

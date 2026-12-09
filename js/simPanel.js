/* ==========================================
   Anchor Board — Math sims: the panel (pick a sim, close it) and the sim on the board.

   The sim fills the lesson area, behind the panels, the way a slide does: the panels (this one, a timer)
   float over it and stay in reach, and the sim takes every touch anywhere else. It lives in its own layer in
   #stage, outside #toolLayer, because the panel layer is rebuilt on every change and a moved or rebuilt
   frame starts the sim over.

   The Remote (a phone) never loads the sim: what a student does in it can't follow to another screen, so the
   Remote shows which sim is up. The Board Builder and the board run it. See js/simCore.js for the licence.
========================================== */
import { SIMS, SIM_GROUPS, simOf, simUrl, simShown, SIM_HOME, SIM_LICENCE } from "./simCore.js?v=1";

const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const IC_SIM = ICON + '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="9" cy="10.5" r="2"/><path d="M13 9h4M13 12h3"/></svg>';
const IC_X = ICON + '<path d="M6 6l12 12M18 6L6 18"/></svg>';

/** The panel's inside: what's on the board, and the sims to pick from, grouped by topic. */
export function simBody(api) {
    const { S, el, push } = api, T = S.tools, cur = simShown(T);
    const root = el("div", "mt mt-sim");
    if (cur) {
        const now = el("div", "sim-now");
        const tx = el("div", "sim-nowt"); tx.append(el("span", "mt-sl", "On the board"), el("b", null, cur.n));
        const x = el("button", "mt-b sim-close"); x.type = "button"; x.innerHTML = IC_X + "<span>Close sim</span>";
        x.title = "Take the sim off the board"; x.onclick = () => { T.sim = { id: "" }; push(); };
        now.append(tx, x); root.appendChild(now);
    } else root.appendChild(el("p", "sim-hint", "Pick a sim to open it on the board. Students can work it right on the screen."));
    const list = el("div", "sim-list");
    SIM_GROUPS.forEach(([g, label]) => {
        const items = SIMS.filter((s) => s.g === g); if (!items.length) return;
        list.appendChild(el("span", "mt-sl sim-gh", label));
        items.forEach((s) => {
            const b = el("button", "sim-pick"); b.type = "button"; b.dataset.sim = s.id;
            const on = !!cur && cur.id === s.id; b.setAttribute("aria-pressed", String(on));
            b.append(el("b", null, s.n), el("span", null, s.d));
            b.onclick = () => { T.sim = { id: on ? "" : s.id }; if (!on) T.min.sim = true; push(); };   // picked: the panel tucks into its chip so the whole sim shows
            list.appendChild(b);
        });
    });
    root.appendChild(list);
    return root;
}

/** The chip a minimized Math sims panel shows. */
export function simChip(T) { const s = simShown(T); return { v: s ? s.n : "No sim up", tone: s ? "green" : "" }; }

/** The layer that holds the running sim. sync() is cheap: the frame only changes when the sim does. */
export function mountSimHost({ stage, before, el, away }) {
    const host = el("div", "simhost"); host.hidden = true; host.setAttribute("aria-label", "Math sim");
    const box = el("div", "simframe");
    const credit = el("p", "simcredit");
    const awayBox = el("div", "simaway");
    host.append(box, awayBox, credit);
    stage.insertBefore(host, before || null);
    let shownId = "", frame = null;
    function writeCredit(s) {
        credit.textContent = "";
        const a = (href, text) => { const x = el("a", null, text); x.href = href; x.target = "_blank"; x.rel = "noopener"; return x; };
        // PhET's wording, word for word: "Simulation by PhET Interactive Simulations, University of Colorado Boulder,
        // licensed under CC BY-NC 4.0 (https://phet.colorado.edu)."
        credit.append(el("b", null, s.n), document.createTextNode(" · Simulation by "), a(SIM_HOME, "PhET Interactive Simulations"),
            document.createTextNode(", University of Colorado Boulder, licensed under "), a(SIM_LICENCE, "CC BY-NC 4.0"),
            document.createTextNode(" ("), a(SIM_HOME, SIM_HOME), document.createTextNode(")."));
    }
    function sync(T) {
        const s = simShown(T), id = s ? s.id : "";
        if (id === shownId) return;
        shownId = id;
        if (!s) { host.hidden = true; if (frame) { frame.remove(); frame = null; } stage.classList.remove("simon"); return; }
        host.hidden = false; stage.classList.add("simon"); writeCredit(s);
        if (away()) {   // the Remote: say what is up, don't run it here
            if (frame) { frame.remove(); frame = null; }
            host.classList.add("away"); awayBox.textContent = "";
            const ic = el("span", "simaway-i"); ic.innerHTML = IC_SIM;
            awayBox.append(ic, el("b", null, s.n + " is on the board"), el("span", null, "Students work it right on the board. Pick another or close it in Math sims."));
            return;
        }
        host.classList.remove("away");
        if (!frame) {
            frame = document.createElement("iframe");
            frame.setAttribute("allow", "fullscreen"); frame.setAttribute("allowfullscreen", "");
            frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
            box.appendChild(frame);
        }
        frame.title = s.n + ", a PhET simulation";
        frame.src = simUrl(s.id);
    }
    return { sync, el: host };
}
export { IC_SIM, simOf };

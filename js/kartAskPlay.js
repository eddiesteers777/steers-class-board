/* ==========================================
   Anchor Board — the question in an item box, inside solo.html (Dec 26 2026, QUEUE 406). js/kartAsk.js keeps this page out of sight behind the kart races and shows it when a student drives through a box: the race holds
   still, they answer one question on the whole screen with the whiteboard, and it is put away again. The questions, the answers and the longer look after a miss are every own-pace game's (js/soloGame.js, js/wickCore.js).
   There is nothing here but the question: a right answer closes it, a miss shows the answer first, and "No item, race on" leaves it for the next box.
     mountAsk(U, m) -> { el, state(), view(m), stop(), ask({ id, t }) }     U and m: js/soloPage.js. U.asked(true | false | null) when it is put away
========================================== */
import * as R from "./wickCore.js?v=6";
import { soloGame, lineIcon } from "./soloGame.js?v=10";
import { ICON } from "./kartHud.js?v=5";

export function mountAsk(U, m0) {
    const { el } = U, root = el("div", "wickg kartask"); let item = null, last = null, G = null;
    const chip = () => { if (!item) return null; const c = el("span", "pchip ktitem"); c.append(lineIcon(ICON[item.id] || ICON.box), el("span", null, "Right answer: " + item.t)); return c; };
    G = soloGame(U, m0, {
        key: "kart", rules: R, root, once: true, chip, words: { loading: "", back: () => "No item, race on", backTip: "This question waits for the next box", on: "Back to the race", right: () => "Right!", streak: (n) => n + " in a row", lost: "Keep racing. Your answers are safe on this Chromebook.", over: "", overSub: "" },
        flush() {}, reset() {}, opened() {}, closed() { const v = last; last = null; item = null; U.asked(v); }, finish() {}, paint() {}, heard() {},
        answered(r) { last = !!r.ok; if (r.ok) setTimeout(() => { if (G.asking) G.close(); }, 0); },
    }); root.append(G.cover); G.ready();
    return { el: root, state: () => ({ S: G.S }), view: (v) => G.view(v), stop: () => G.stop(), ask(q) { if (G.asking) return; item = q && q.id ? q : null; last = null; G.open(); if (!G.asking) U.asked(null); } };
}

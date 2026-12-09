/* ==========================================
   Anchor Board — Card check on the board (Dec 9, 2026).
   The Card check page (cards.html) can put its A to D tally on the board: it writes one small document,
   teacher/{uid}/board/cards, and every board, Remote and linked screen shows it as the same glass box the quick vote
   uses (css/wb.css .lngroupsb .lnvoteb). Counts only, never names. The right answer shows only when the teacher
   turns it on in Card check.
     { on: 1|0, at: ms, per: "1st", n: [A, B, C, D], in, of, key: "" or "A".."D" (only when shown), pct }
   The box goes away when the teacher takes it off the board, or 20 minutes after the last update.
========================================== */
const STALE = 20 * 60 * 1000, LETTERS = ["A", "B", "C", "D"];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** Clean what arrived: anything odd is dropped, and a box with nothing sensible to show is off. */
export function cleanCards(d) {
    if (!d || typeof d !== "object" || !d.on) return null;
    const n = Array.isArray(d.n) ? LETTERS.map((_, i) => Math.max(0, Math.min(999, Math.round(+d.n[i] || 0)))) : null; if (!n) return null;
    const at = +d.at || 0, of = Math.max(0, Math.min(999, Math.round(+d.of || 0))), inn = Math.max(0, Math.min(999, Math.round(+d.in || 0)));
    const key = LETTERS.includes(d.key) ? d.key : "", pct = key && Number.isFinite(+d.pct) ? Math.max(0, Math.min(100, Math.round(+d.pct))) : null;
    return { at, per: String(d.per || "").slice(0, 24), n, in: inn, of, key, pct };
}
export const showing = (c, now) => !!c && (!c.at || now - c.at < STALE);

let cur = null, drawnAt = "", layer = null, ticker = 0;
/** Start watching. stage: the board's #stage element. */
export function mountCardsBoard(store, stage) {
    if (!stage || layer) return;
    layer = el("div", "lnlayer stage cdbxlayer"); stage.appendChild(layer);
    store.watch("board/cards", (snap) => { if (snap.pending) return; cur = cleanCards(snap.exists ? snap.data : null); draw(); }, () => {});
    ticker = setInterval(draw, 30000);   // the box leaves by itself once it is stale
}
function draw() {
    if (!layer) return;
    if (!layer.isConnected) { const st = document.getElementById("stage"); if (st) st.appendChild(layer); }
    const c = showing(cur, Date.now()) ? cur : null;
    if (!c) { layer.textContent = ""; drawnAt = ""; return; }
    const still = !!drawnAt; drawnAt = "1";
    const box = el("section", "lngroupsb lnvoteb cdbx" + (still ? " still" : "")); box.setAttribute("aria-label", "Card check answers"); box.style.width = "min(34em,80%)";
    const head = el("div", "lngbhead"); head.append(el("p", "lnlab", "Card check" + (c.per ? " · " + c.per : ""))); box.append(head);
    const max = Math.max(1, ...c.n), list = el("div", "lngblist");
    LETTERS.forEach((L, i) => {
        const right = c.key && c.key === L, wrong = c.key && c.key !== L;
        const r = el("div", "lngbrow lnvrow" + (right ? " right" : wrong ? " wrong" : "")); r.style.gridTemplateColumns = "2.4em 1fr 2.4em";
        const y = el("span", "lngby"); const lt = el("i", "lnvlet", L); lt.style.fontSize = "1.05em"; y.append(lt);
        const bar = el("span", "lngbbar"), fill = el("i"); fill.style.width = (c.n[i] ? Math.max(4, Math.round(c.n[i] / max * 100)) : 0) + "%"; bar.append(fill);
        r.append(y, bar, el("b", null, String(c.n[i]))); list.append(r);
    });
    box.append(list);
    box.append(el("p", "lnsub", c.in + " of " + c.of + " in" + (c.key && c.pct != null ? " · " + c.pct + "% right" : "")));
    layer.textContent = ""; layer.append(box);
}
export function stopCardsBoard() { clearInterval(ticker); if (layer) layer.remove(); layer = null; cur = null; }

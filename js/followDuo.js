/* The tool beside the work pad on a student's check-in (js/follow.js).
   Wide screens show both side by side, and the student picks which side is bigger (the tool or the pad).
   Narrow screens show one at a time, with a switch. The choice of bigger side stays on this device. */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const NS = "http://www.w3.org/2000/svg";
/** A small picture of two panes, the bigger one filled: "left" or "right". */
function paneIcon(wide) {
    const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 16"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "lnszi");
    const r = (x, w, on) => { const e = document.createElementNS(NS, "rect"); e.setAttribute("x", x); e.setAttribute("y", 1); e.setAttribute("width", w); e.setAttribute("height", 14); e.setAttribute("rx", 2.5); if (on) e.setAttribute("class", "on"); s.append(e); };
    if (wide === "left") { r(1, 14, true); r(17, 6, false); } else { r(1, 6, false); r(9, 14, true); }
    return s;
}
export const BIG = ["pad", "tool"];
/** Build the switch row and the two-pane grid. o: {toolName, tab, big, onTab(v), onBig(v)}. Fill duo.tool and duo.pad. */
export function toolDuo(o) {
    const big = BIG.includes(o.big) ? o.big : "pad", tab = o.tab === "pad" ? "pad" : "tool";
    const duo = el("div", "lnduo tab-" + tab + " big-" + big), tool = el("div", "lntoolhost"), bar = el("div", "lnduobar");
    // narrow: which one shows
    const tabs = el("div", "lntabs"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Show");
    [["tool", o.toolName], ["pad", "Work pad"]].forEach(([v, t]) => {
        const b = el("button", "lntab" + (tab === v ? " on" : ""), t); b.type = "button"; b.dataset.v = v; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === v));
        b.onclick = () => { duo.classList.remove("tab-tool", "tab-pad"); duo.classList.add("tab-" + v); tabs.querySelectorAll(".lntab").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", String(x === b)); }); if (o.onTab) o.onTab(v); };
        tabs.append(b);
    });
    // wide: which side is bigger
    const size = el("div", "lnsize"); size.setAttribute("role", "group"); size.setAttribute("aria-label", "Bigger side");
    size.append(el("span", "lnsizel", "Bigger side"));
    [["tool", o.toolName, "left"], ["pad", "Work pad", "right"]].forEach(([v, t, side]) => {
        const b = el("button", "lnsz" + (big === v ? " on" : "")); b.type = "button"; b.dataset.v = v; b.setAttribute("aria-pressed", String(big === v));
        b.append(paneIcon(side), el("span", null, t));
        b.onclick = () => { duo.classList.remove("big-tool", "big-pad"); duo.classList.add("big-" + v); size.querySelectorAll(".lnsz").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); if (o.onBig) o.onBig(v); };
        size.append(b);
    });
    bar.append(tabs, size);
    duo.append(tool);
    return { bar, duo, tool };
}

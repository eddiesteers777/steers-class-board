/* ==========================================
   Anchor Board — the student calculator on an assignment (Dec 5, spec section 4 item 9: a calculator per assignment,
   Magma's model). The teacher picks No calculator / Basic / Scientific when making the assignment (opts.calc).
   The maths is calcValue in js/graphCalc.js (the same reader as the board's calculators): order of operations,
   brackets closed for you, answers as fractions too. Angles are in degrees. Nothing is saved.
   calcBox(kind, st) returns an element; st is a plain object the page keeps so the calculator survives a redraw:
   { open, line, ans, out }.
========================================== */
import * as G from "./graphCalc.js?v=1";

const BASIC = [["AC", "(", ")", "÷"], ["7", "8", "9", "×"], ["4", "5", "6", "−"], ["1", "2", "3", "+"], ["0", ".", "⌫", "="]];
const SCI = [["x²", "^", "√", "π"], ["sin", "cos", "tan", "Ans"]];
const INS = { "x²": "²", "√": "√(", sin: "sin(", cos: "cos(", tan: "tan(", Ans: "Ans" };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** Work out a line: { text } to show, or { err }. */
export function work(line, ans = 0) {
    const r = G.calcValue(line, { deg: true, ans });
    if (r.err) return { err: r.err };
    if (r.v == null) return { text: "" };
    const f = G.fracOf(r.v), n = G.fmt(r.v, 10);
    return { v: r.v, text: n + (f && f.bot <= 100 ? "  =  " + (f.mixed || f.text) : "") };
}

export function calcBox(kind, st) {
    const box = el("div", "dcalc" + (st.open ? " open" : ""));
    const tg = el("button", "dcalcTg", st.open ? "Hide calculator" : "Calculator"); tg.type = "button"; tg.setAttribute("aria-expanded", String(!!st.open)); tg.title = st.open ? "Hide calculator" : "Calculator";
    tg.onclick = () => { st.open = !st.open; box.replaceWith(calcBox(kind, st)); };
    box.append(tg);
    if (!st.open) return box;
    const scr = el("div", "dcalcScr"), inp = el("input", "dcalcIn"), out = el("div", "dcalcOut");
    inp.value = st.line || ""; inp.setAttribute("aria-label", "Calculator"); inp.inputMode = "none"; inp.autocomplete = "off"; inp.spellcheck = false;
    out.textContent = st.out || ""; out.setAttribute("aria-live", "polite");
    const live = () => { st.line = inp.value; const r = work(st.line, st.ans); out.textContent = r.err ? "" : r.text; out.classList.remove("err"); };
    const enter = () => { const r = work(inp.value, st.ans); if (r.err) { out.textContent = r.err; out.classList.add("err"); return; } if (r.v == null) return; st.ans = r.v; st.out = inp.value + " = " + r.text; out.textContent = st.out; inp.value = st.line = ""; };
    inp.oninput = live; inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); enter(); } };
    scr.append(inp, out); box.append(scr);
    const keys = el("div", "dcalcKeys" + (kind === "sci" ? " sci" : ""));
    const key = (k) => { const b = el("button", "dcalcK" + (/^[÷×−+=]$/.test(k) ? " op" : k === "AC" ? " ac" : ""), k); b.type = "button";
        b.onclick = () => {
            if (k === "=") return enter();
            if (k === "AC") { inp.value = ""; st.out = ""; } else if (k === "⌫") inp.value = inp.value.slice(0, -1); else inp.value += INS[k] || k;
            live(); };
        return b; };
    if (kind === "sci") SCI.forEach((row) => row.forEach((k) => keys.append(key(k))));
    BASIC.forEach((row) => row.forEach((k) => keys.append(key(k))));
    box.append(keys);
    return box;
}

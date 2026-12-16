/* ==========================================
   Anchor Board — the class map on the board (Plane explorer Phase 4, Dec 16; Eddie: "yes, build 4a and 4b").
   A point check-in (Plane explorer or Number line zoom in Find it, sent from its panel) shows this when the teacher
   taps Answers on the Remote: every student's tap on one plane, as dot clusters with a count per spot, or stacked on one
   number line as a dot plot. No names, ever. The green ring (or the green band within one small tick on the line), the
   colours and the slips by name ("x and y swapped", "√25 (the square below)") wait for "Show which is right", so the map
   starts the argument instead of ending it. The logic is js/classMapCore.js; this file only draws.
   The first time a check-in's map is drawn its dots pop in, a few at a time in no order; a dot that arrives later pops
   in on its own; a redraw of the same taps (the right answer shown, the board changing screens) stays still.
========================================== */
import * as CM from "./classMapCore.js?v=2";
import * as NZ from "./nlzCore.js?v=3";
import { ptText, num, PL_R } from "./planeCore.js?v=5";

const NS = "http://www.w3.org/2000/svg";
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function sv(tag, a, parent) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.append(e); return e; }
function say(parent, x, y, text, cls, anchor) { const t = sv("text", { x, y, class: cls, "text-anchor": anchor || "middle" }, parent); t.textContent = text; return t; }
const LIST = 6;   // the side lists the most common spots; the map shows every one

/* Which dots this board has already drawn for the check-in on screen, so only new ones pop. */
let seen = { id: "", k: {} };
function popper(ci, spots) {
    const id = ci.n + ":" + (ci.t0 || 0), first = seen.id !== id;
    if (first) seen = { id, k: {} };
    const total = spots.reduce((t, s) => t + s.n, 0), gap = Math.min(60, 1600 / Math.max(1, total));
    // the first draw: every dot, one after another in a shuffled order; later: only the new ones, straight away
    const order = [];
    spots.forEach((s) => { for (let i = seen.k[s.key] || 0; i < s.n; i++) order.push(s.key + "#" + i); });
    if (first) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const at = new Map(order.map((k, i) => [k, first ? i * gap : i * 40]));
    spots.forEach((s) => { seen.k[s.key] = s.n; });
    return (key, i) => (calm() || !at.has(key + "#" + i) ? -1 : at.get(key + "#" + i));
}
function pop(c, delay) { if (delay < 0) return; c.classList.add("lncm-pop"); c.style.animationDelay = Math.round(delay) + "ms"; }

/** The class map for the check-in ci: a box for the board's layer. ids: the students it was for. gk: the right answer shown. */
export function classMapBox(ci, ids, gk, name) {
    const box = el("section", "lngroupsb lncmap" + (gk ? " shown" : ""));
    const line = ci.cm === "nz", M = line ? CM.lineMap(ci.res, ids, ci.nz) : CM.planeMap(ci.res, ids, ci.a);
    box.setAttribute("aria-label", "The class's taps, with no names");
    const grid = el("div", "lncmgrid"), stage = el("div", "lncmstage" + (line ? " line" : "")), side = el("div", "lncmside");
    const when = popper(ci, M.spots);
    stage.append(line ? lineSvg(M, gk, when) : planeSvg(M, gk, when));
    const head = el("div", "lngbhead"); head.append(el("p", "lnlab", "Our answers · " + name), el("p", "lncmq", ci.q)); side.append(head);
    const list = el("div", "lngblist"), max = Math.max(1, ...M.spots.map((s) => s.n));
    M.spots.slice(0, LIST).forEach((s, i) => {
        const right = gk && s.ok === true, wrong = gk && s.ok === false, why = gk && s.ok !== true ? (line ? s.why && s.why.long : s.why) : "";
        const r = el("div", "lngbrow" + (right ? " right" : wrong ? " wrong" : "")); r.style.setProperty("--d", (i * 70) + "ms");
        const y = el("span", "lngby", line ? NZ.qText(s.v) : ptText(s.p)); if (right) y.append(el("em", null, " ✓"));
        const bar = el("span", "lngbbar"), fill = el("i"); fill.style.width = Math.max(6, Math.round(s.n / max * 100)) + "%"; bar.append(fill);
        r.append(y, bar, el("b", null, String(s.n)));
        if (why) r.append(el("span", "lncmwhy", why));
        else if (right && line) r.append(el("span", "lncmwhy ok", "within one small tick"));
        list.append(r);
    });
    const more = M.spots.length - LIST; if (more > 0) list.append(el("p", "lnsub", "and " + more + " more spots on the map"));
    side.append(list);
    let sub = M.total + (M.total === 1 ? " answer" : " answers");
    if (M.other) sub += " (" + M.other + " not on the " + (line ? "line" : "grid") + ")";
    if (!gk) sub += line ? " · Which ones are close enough? Convince your partner." : " · Which one is right? Convince your partner.";
    else if (line && M.L) sub += " · " + M.right + " within one small tick of " + NZ.numPlain(M.L);
    side.append(el("p", "lnsub", sub));
    grid.append(stage, side); box.append(grid);
    return box;
}

/* ---------- the plane: one grid, every tap a dot, the dots at one spot a cluster with its count ---------- */
function planeSvg(M, gk, when) {
    const svg = sv("svg", { viewBox: "-11.2 -11.2 22.4 22.4", class: "lncmsvg", role: "img", "aria-label": "Coordinate plane with " + M.total + " taps from the class" + (gk && M.t ? ". The point asked for, " + ptText(M.t) + ", is ringed in green." : "") });
    const g = sv("g", { class: "lncm-grid" }, svg);
    for (let i = -PL_R; i <= PL_R; i++) { sv("line", { x1: i, y1: -PL_R, x2: i, y2: PL_R, class: "lncm-gl" }, g); sv("line", { x1: -PL_R, y1: i, x2: PL_R, y2: i, class: "lncm-gl" }, g); }
    sv("line", { x1: -10.6, y1: 0, x2: 10.6, y2: 0, class: "lncm-ax" }, g); sv("line", { x1: 0, y1: -10.6, x2: 0, y2: 10.6, class: "lncm-ax" }, g);
    for (let i = -PL_R; i <= PL_R; i += 2) if (i) { say(g, i, 0.85, num(i), "lncm-tk"); say(g, -0.3, -i + 0.22, num(i), "lncm-tk", "end"); }
    say(g, 10.75, 0.3, "x", "lncm-axl", "start"); say(g, 0.25, -10.65, "y", "lncm-axl", "start");
    // halves on the map: everything a little tighter, so spots half a unit apart stay apart
    const f = M.spots.some((s) => !Number.isInteger(s.p[0]) || !Number.isInteger(s.p[1])) ? 0.55 : 1;
    const dots = sv("g", null, svg), words = sv("g", null, svg);
    // big clusters first, so a small one beside it is drawn on top
    M.spots.slice().sort((a, b) => b.n - a.n).forEach((s) => {
        const cls = gk ? (s.ok === true ? " right" : s.ok === false ? " wrong" : "") : "", cg = sv("g", { class: "lncm-spot" + cls }, dots), golden = 2.39996;
        for (let i = 0; i < s.n; i++) {
            const r = s.n === 1 ? 0 : 0.2 * f * Math.sqrt(i + 0.5), a = i * golden;
            pop(sv("circle", { cx: s.p[0] + r * Math.cos(a), cy: -s.p[1] + r * Math.sin(a), r: 0.17 * (f < 1 ? 0.8 : 1), class: "lncm-d" }, cg), when(s.key, i));
        }
        const reach = (0.45 + 0.2 * Math.sqrt(s.n)) * f;
        if (s.n > 1) say(words, s.p[0], -s.p[1] - reach, String(s.n), "lncm-cnt" + cls);
        if (gk && s.ok !== true && s.why) {
            // the slip beside its cluster: away from the middle, unless that runs off the grid
            const away = s.p[0] >= 0 ? 1 : -1, dir = Math.abs(s.p[0]) > 4 ? -away : away, out = (0.5 + 0.2 * Math.sqrt(s.n)) * f;
            say(words, s.p[0] + dir * out, -s.p[1] + 0.22, s.why, "lncm-tag", dir > 0 ? "start" : "end");
        }
    });
    if (gk && M.t) {
        sv("circle", { cx: M.t[0], cy: -M.t[1], r: 1.15 * f, class: "lncm-ring" }, words);
        const below = M.t[1] > -8.5;
        say(words, M.t[0], -M.t[1] + (below ? 1.95 * f : -1.5 * f), ptText(M.t) + " ✓", "lncm-tgt");
    }
    return svg;
}

/* ---------- the number line: each tap lands on a small tick, so the taps stack into a dot plot ---------- */
const W = 640, HT = 300, X0 = 34, X1 = 606, LY = 236;
function lineSvg(M, gk, when) {
    const m = M.m > 0 ? M.m : 1000, w = CM.lineWindow(M.spots.map((s) => s.v), M.tv, m);
    const nm = M.L ? NZ.numPlain(M.L) : "";
    const svg = sv("svg", { viewBox: "0 0 " + W + " " + HT, class: "lncmsvg", role: "img", "aria-label": "Number line from " + NZ.qText(w.lo) + " to " + NZ.qText(w.hi) + " with " + M.total + " taps from the class stacked" + (gk && nm ? ". Within one small tick of " + nm + " is shaded green." : "") });
    const X = (v) => X0 + (v - w.lo) / (w.hi - w.lo) * (X1 - X0), tick = (X1 - X0) * m / (w.hi - w.lo);
    if (gk && M.tv !== null) {   // within one small tick of the number: right
        sv("rect", { x: X(M.tv - m), y: 34, width: Math.max(2, X(M.tv + m) - X(M.tv - m)), height: LY - 34, class: "lncm-zone" }, svg);
        sv("line", { x1: X(M.tv), y1: 34, x2: X(M.tv), y2: LY + 8, class: "lncm-zl" }, svg);
        const ap = NZ.approx(M.L), lab = nm + (M.L.kind === "frac" && M.L.show === "dec" ? "" : " " + ap.text);
        say(svg, Math.min(X1 - 40, Math.max(X0 + 40, X(M.tv))), 24, lab + " ✓", "lncm-tgt");
    }
    sv("line", { x1: X0 - 16, y1: LY, x2: X1 + 16, y2: LY, class: "lncm-ax" }, svg);
    sv("path", { d: "M" + (X0 - 22) + " " + LY + " l9 -5.5 v11 z", class: "lncm-arrow" }, svg);
    sv("path", { d: "M" + (X1 + 22) + " " + LY + " l-9 -5.5 v11 z", class: "lncm-arrow" }, svg);
    const step = CM.labelStep(w.lo, w.hi, m), many = (w.hi - w.lo) / m > 240;
    for (let v = w.lo; v <= w.hi; v += m) {
        const j = Math.round(v / m), big = j % 10 === 0, half = j % 5 === 0;
        if (many && !half) continue;
        const h = big ? 10 : half ? 7 : 4;
        sv("line", { x1: X(v), y1: LY - h, x2: X(v), y2: LY + h, class: big ? "lncm-ax" : "lncm-tick" }, svg);
        if (v % step === 0) say(svg, X(v), LY + 30, NZ.qText(v), "lncm-tl");
    }
    const maxN = Math.max(1, ...M.spots.map((s) => s.n)), y0 = LY - 15, room = y0 - 58;
    const sp = Math.min(Math.max(tick, 6), room / maxN, 20), r = Math.max(2.4, Math.min(sp, Math.max(tick, 6)) * 0.42);
    M.spots.forEach((s) => {
        const cls = gk ? (s.ok === true ? " right" : s.ok === false ? " wrong" : "") : "", cg = sv("g", { class: "lncm-spot" + cls }, svg), x = X(s.v);
        for (let i = 0; i < s.n; i++) pop(sv("circle", { cx: x, cy: y0 - i * sp, r, class: "lncm-d" }, cg), when(s.key, i));
        const top = y0 - (s.n - 1) * sp - r - 6;
        if (s.n > 1) say(cg, x, top, String(s.n), "lncm-cnt sm" + cls);
        if (gk && s.ok !== true && s.why) say(cg, x, top - (s.n > 1 ? 16 : 0), s.why.short, "lncm-tag sm");
    });
    say(svg, W / 2, HT - 6, "small tick = " + NZ.qText(m), "lncm-scale");
    return svg;
}

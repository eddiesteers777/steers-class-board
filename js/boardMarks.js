/* ==========================================
   Anchor Board — Board marks (Dec 9, 2026).
   Hand-drawn circles, underlines, boxes and highlights on the words of the card that floats on the whiteboard
   (Bellringer, Guided Notes, a problem slide, Fix It, a missed Student Game question). The teacher picks Mark in the
   drawing tools and one of the four marks, then taps a word, or drags across a few words to mark them as one.
   Tapping a marked word takes its mark off.

   The marks are part of the shared board state, so a mark made on the Remote shows on the board:
     S.wb.mk["<inkBase>"] = [{ a: from, b: to, k: kind, c: pen }, ...]   (objects, since Firestore can't keep arrays in arrays)
   a and b count the card's words in reading order (tokens below), k indexes KINDS, c is the ink key.
   Each problem, notes frame and slide keeps its own marks, the same way each keeps its own drawing.

   The drawing comes from rough-notation 0.5.1 (MIT, js/vendor/rough-notation.esm.js). Only a mark this device has not
   drawn before animates, so moving the card or going back to a problem shows its marks at once.
========================================== */
import { annotate } from "./vendor/rough-notation.esm.js";

export const KINDS = [["circle", "Circle"], ["underline", "Underline"], ["box", "Box"], ["highlight", "Highlight"]];
export const MAX_KEYS = 40, MAX_MARKS = 30;
const ROOTS = ".wbq, .nm, .nw, .wbans, .vrrevq";
const LEAD = /^[("“‘'[]+/, TRAIL = /[.,;:!?)"”’'\]]+$/;

/** The marks part of a saved board: only well-formed marks, at most MAX_KEYS problems and MAX_MARKS marks each. */
export function cleanMarks(o) {
    const d = {}; if (!o || typeof o !== "object") return d;
    Object.keys(o).slice(-MAX_KEYS).forEach((k) => {
        const list = Array.isArray(o[k]) ? o[k] : [];
        const ok = list.filter((m) => m && typeof m === "object" && Number.isInteger(m.a) && Number.isInteger(m.b) && m.a >= 0 && m.b >= m.a && m.b < 2000
            && Number.isInteger(m.k) && m.k >= 0 && m.k < KINDS.length && typeof m.c === "string" && /^[a-z]{1,12}$/.test(m.c)).slice(-MAX_MARKS).map((m) => ({ a: m.a, b: m.b, k: m.k, c: m.c }));
        if (ok.length) d[k.slice(0, 120)] = ok;
    });
    return d;
}

/** Add a mark, or take off the mark that already covers that word. Returns the new list. */
export function toggleMark(list, from, to, kind, pen) {
    const a = Math.min(from, to), b = Math.max(from, to), cur = (list || []).slice();
    if (a === b) { const at = cur.findIndex((m) => a >= m.a && a <= m.b); if (at >= 0) { cur.splice(at, 1); return cur; } }
    const keep = cur.filter((m) => m.b < a || m.a > b);   // a new mark replaces any it overlaps
    keep.push({ a, b, k: kind, c: pen });
    return keep.slice(-MAX_MARKS);
}

/** The words of the card's text, in reading order: each is a span.mw (a stacked fraction is one word). Figures are left out. */
export function tokens(card) {
    if (!card) return [];
    if (card.dataset.mw === "1") return [...card.querySelectorAll(".mw")];
    const out = [];
    const split = (t) => {
        const parts = t.nodeValue.split(/(\s+)/); if (parts.length === 1 && !parts[0].trim()) return;
        const frag = document.createDocumentFragment();
        parts.forEach((s) => {
            if (!s) return;
            if (!s.trim()) { frag.appendChild(document.createTextNode(s)); return; }
            const lead = (s.match(LEAD) || [""])[0], rest = s.slice(lead.length), trail = rest.length > 1 ? (rest.match(TRAIL) || [""])[0] : "", core = rest.slice(0, rest.length - trail.length);
            if (lead) frag.appendChild(document.createTextNode(lead));
            if (core) { const w = document.createElement("span"); w.className = "mw"; w.textContent = core; frag.appendChild(w); out.push(w); }
            else if (rest) frag.appendChild(document.createTextNode(rest));
            if (trail && core) frag.appendChild(document.createTextNode(trail));
        });
        t.parentNode.replaceChild(frag, t);
    };
    const visit = (n) => {
        if (n.nodeType === 3) { split(n); return; }
        if (n.nodeType !== 1) return;
        const c = n.classList;
        if (c.contains("fig") || n.tagName === "BUTTON" || n.tagName === "svg") return;
        if (c.contains("frac")) { c.add("mw"); out.push(n); return; }
        [...n.childNodes].forEach(visit);
    };
    card.querySelectorAll(ROOTS).forEach((r) => { if (!r.closest(".mw") && !r.parentElement.closest(ROOTS)) visit(r); });
    card.dataset.mw = "1";
    return out;
}

const hexA = (hex, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return hex; const n = parseInt(m[1], 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; };
const seen = new Set();   // marks this device has drawn: they don't animate again
let live = [], wraps = [], lastSig = "", lastCard = null;

function clearDrawn() {
    live.forEach((a) => { try { a.remove(); } catch (e) { /* gone with the card */ } }); live = [];
    wraps.forEach((w) => { if (w.parentNode) { while (w.firstChild) w.parentNode.insertBefore(w.firstChild, w); w.remove(); } }); wraps = [];
}
/** One element that holds words a..b, when they share a parent; otherwise null (each word gets its own mark). */
function groupOf(ws, a, b) {
    const first = ws[a], last = ws[b], p = first.parentNode;
    if (a === b) return first;
    for (let i = a; i <= b; i++) if (ws[i].parentNode !== p) return null;
    const g = document.createElement("span"); g.className = "mg"; p.insertBefore(g, first);
    let n = first; while (n) { const next = n.nextSibling; g.appendChild(n); if (n === last) break; n = next; }
    wraps.push(g); return g;
}

/**
 * Draw the card's marks. list: [{ a, b, k, c }]; color(c) gives the ink's colour. Cheap when nothing changed.
 * opts.still: draw every mark at once (reduced motion, or a linked screen catching up).
 */
export function drawMarks(card, list, base, color, opts) {
    const o = opts || {};
    const ws = tokens(card), sig = base + "|" + ws.length + "|" + JSON.stringify(list || []);
    if (card === lastCard && sig === lastSig && (!card || card.isConnected)) return;
    clearDrawn(); lastCard = card; lastSig = sig;
    if (!card || !ws.length || !list || !list.length) return;
    const reduce = o.still || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    const z = zoomOf(card);   // the board drawn smaller (phone, a preview): marks measure the words as shown, so draw at that size
    list.forEach((m) => {
        const { a, b, k, c: pen } = m; if (a >= ws.length) return;
        const to = Math.min(b, ws.length - 1), kind = KINDS[k] ? KINDS[k][0] : "circle", key = base + "|" + a + "|" + to + "|" + k + "|" + pen;
        const col = color(pen), fresh = !seen.has(key); seen.add(key);
        const g = groupOf(ws, a, to), targets = g ? [g] : ws.slice(a, to + 1);
        targets.forEach((t, i) => {
            const fs = (parseFloat(getComputedStyle(t).fontSize) || 20) * z, w = t.getBoundingClientRect().width;
            // a circle around one short word (a "+", a "7") stays round: wider padding at the sides
            const ring = [Math.round(fs * 0.22), Math.round(Math.max(fs * 0.32, (fs * 1.25 - w) / 2))];
            const cfg = { type: kind, color: kind === "highlight" ? hexA(col, 0.42) : col, animate: fresh && !reduce, animationDuration: kind === "highlight" ? 600 : 700,
                strokeWidth: Math.max(2, Math.round(fs * (kind === "underline" ? 0.1 : 0.085))), padding: kind === "circle" ? ring : kind === "box" ? Math.round(fs * 0.14) : kind === "underline" ? 1 : 0,
                multiline: true, iterations: kind === "highlight" ? 1 : 2 };
            const an = annotate(t, cfg); live.push(an);
            const go = () => { if (!an.isShowing()) an.show(); unzoom(an, card); };
            if (cfg.animate && i) setTimeout(go, i * 120); else go();
        });
    });
}
/** How much smaller (or bigger) the card shows than its own size: 1 on the board itself, under 1 in a scaled-down board. */
function zoomOf(card) { const r = card.getBoundingClientRect().width, w = card.offsetWidth; return r > 0 && w > 0 ? r / w : 1; }
/** rough-notation measures in screen pixels and draws inside the scaled board, so a scaled board would shrink each mark twice: undo one. */
function unzoom(an, card) {
    const svg = an && an._svg, z = zoomOf(card); if (!svg) return;
    svg.style.transformOrigin = "0 0"; svg.style.transform = Math.abs(z - 1) > 0.01 ? "scale(" + (1 / z) + ")" : "";
}
if (typeof window !== "undefined") window.addEventListener("resize", () => setTimeout(() => { if (lastCard) live.forEach((an) => unzoom(an, lastCard)); }, 150), { passive: true });

/** The card was rebuilt or left: forget what was drawn on the old one. */
export function dropMarks() { clearDrawn(); lastCard = null; lastSig = ""; }

/**
 * Tap or drag across words to mark them. Calls done(from, to) when the finger lifts on a word.
 * Returns a function that unhooks it. on() says whether marking is on right now.
 */
export function bindMarking(card, on, done) {
    let from = -1, to = -1, pid = null;
    const idx = (n) => { const w = n && n.closest && n.closest(".mw"); return w && card.contains(w) ? tokens(card).indexOf(w) : -1; };
    const paint = () => { const ws = tokens(card), a = Math.min(from, to), b = Math.max(from, to); ws.forEach((w, i) => w.classList.toggle("mwsel", from >= 0 && i >= a && i <= b)); };
    const down = (e) => {
        if (!on() || e.button) return; const i = idx(e.target); if (i < 0) return;
        e.preventDefault(); e.stopPropagation(); from = to = i; pid = e.pointerId; paint();
        try { card.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
    };
    const move = (e) => { if (from < 0 || e.pointerId !== pid) return; const i = idx(document.elementFromPoint(e.clientX, e.clientY)); if (i >= 0 && i !== to) { to = i; paint(); } };
    const up = (e) => { if (from < 0 || e.pointerId !== pid) return; const a = from, b = to; from = to = -1; pid = null; paint(); if (e.type === "pointerup") done(a, b); };
    card.addEventListener("pointerdown", down, true); card.addEventListener("pointermove", move); card.addEventListener("pointerup", up); card.addEventListener("pointercancel", up);
    return () => { card.removeEventListener("pointerdown", down, true); card.removeEventListener("pointermove", move); card.removeEventListener("pointerup", up); card.removeEventListener("pointercancel", up); };
}

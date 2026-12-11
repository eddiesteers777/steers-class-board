/* ==========================================
   Anchor Board — printing a paper test that scans back in (Dec 10, 2026). See js/paperScan.js for the sheet itself.
   Every student gets their own copy with their name printed on it (plus any spare copies with a name line), the
   corner markers, the code strip and a row of bubbles beside each question. The run is returned so the page can
   save it on the test before printing (def.ext.pr): the scan is read against exactly this layout.
========================================== */
import * as P from "./paperScan.js?v=2";
import { AR } from "./vendor/aruco.js?v=1";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const IN = (v) => (+v).toFixed(3) + "in";
const pos = (e, x, y, w, h) => { e.style.left = IN(x); e.style.top = IN(y); if (w != null) e.style.width = IN(w); if (h != null) e.style.height = IN(h); return e; };

let dict = null;
/** A marker as an SVG (black border, the id's 5 x 5 code inside), the same drawing Card check prints. */
export function markerSvg(id, size) {
    dict = dict || new AR.Dictionary(P.DICT);
    const n = dict.markSize, sz = n - 2, code = dict.codeList[id], NS = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 " + n + " " + n); s.setAttribute("shape-rendering", "crispEdges"); s.setAttribute("class", "ppMk"); s.setAttribute("aria-hidden", "true");
    s.style.width = IN(size); s.style.height = IN(size);
    const r = (x, y, w, h, f) => { const e = document.createElementNS(NS, "rect"); e.setAttribute("x", x); e.setAttribute("y", y); e.setAttribute("width", w); e.setAttribute("height", h); e.setAttribute("fill", f); s.append(e); };
    r(0, 0, n, n, "#000");
    for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) if (code[y * sz + x] === "1") r(x + 1, y + 1, 1.02, 1.02, "#fff");
    return s;
}
const ICON = {   // drawn, not typed, so every printer shows the same marks
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    no: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
};

/** The question's own content (number, text, choices, or an answer line), for measuring and for printing. */
function body(x, mathEl, w) {
    const b = el("div", "ppBody"); b.style.width = IN(w);
    b.append(mathEl("div", "ppText", x.q));
    if (x.ch.length >= 2 && x.ch.length <= P.MAX_CH) {
        const ol = el("div", "ppCh");
        x.ch.forEach((c, i) => { const li = el("div", "ppChI"); li.append(el("b", null, P.LETTERS[i])); li.append(mathEl("span", null, String(c))); ol.append(li); });
        b.append(ol);
    } else b.append(el("div", "ppLine", "Answer"));
    return b;
}

/**
 * Lay out and build the sheets.
 * def: the test; sheet: extSheet(def) ([{ n, q, ch, a }]); mathEl(tag, cls, text) draws a question's text;
 * opts: { paper, pers: [periods], names: { per: [names] }, blanks: number, title, cls }.
 * Returns { run, root } (root holds every page, ready for the page's print styles).
 */
export function buildRun(def, sheet, mathEl, opts) {
    const paper = P.PAPERS[opts.paper] ? opts.paper : "letter", PP = P.paperOf(paper), textW = PP.w - 2.45;
    const kinds = sheet.map((x) => (x.ch.length >= 2 && x.ch.length <= P.MAX_CH ? x.ch.length : 0));
    // measure each question at its printed width (CSS inches are the printer's inches)
    const meas = el("div", "ppMeasure asPrint ppSheet"); document.body.append(meas);
    const need = sheet.map((x) => { const b = body(x, mathEl, textW); meas.append(b); const h = b.getBoundingClientRect().height / 96; return h; });
    meas.remove();
    const pages = P.pack(sheet.map((x, k) => ({ k, need: need[k] + 0.15 })), paper).map((p) => ({
        q: p.q.map((q) => ({ k: q.k, top: q.top, h: q.h, n: kinds[q.k] || 2, t: kinds[q.k] ? "mc" : "tm" })) }));
    const pers = (opts.pers || []).slice(0, 15), nm = {};
    pers.forEach((p) => { nm[p] = ((opts.names || {})[p] || []).slice(0, P.BLANK); });
    // the run's code covers the test, the layout, the questions and answers, and who got which copy: print again after a
    // roster or question change and the new copies get a new code, while the earlier copies still read as printed
    const sig = P.layoutSig(paper, pages, kinds) + "|" + sheet.map((x) => x.q + "~" + x.ch.join("~") + "~" + x.a).join("|") + "|" + pers.map((p) => p + "=" + nm[p].join("/")).join(",");
    const h = P.runCode("sig", sig) * 4096 + P.runCode("sig2", sig);
    const taken = new Set((opts.runs || []).filter((r) => r && r.h !== h).map((r) => r.c));
    let code = P.runCode(def.id, sig), salt = 0;
    while (taken.has(code) && salt < 50) code = P.runCode(def.id, sig + "#" + ++salt);
    const run = { c: code, h, at: Date.now(), pz: paper, pages, per: pers, nm };

    const root = el("div", "asPrint ppSheet"); root.id = "asPrint"; root.dataset.paper = paper;
    const copies = [];
    pers.forEach((p, pi) => { nm[p].forEach((name, ni) => copies.push({ pi, ni, name, per: p })); for (let b = 0; b < (+opts.blanks || 0); b++) copies.push({ pi, ni: P.BLANK, name: "", per: p }); });
    copies.forEach((cp) => pages.forEach((pg, gi) => root.append(page(cp, pg, gi))));

    function page(cp, pg, gi) {
        const pe = el("section", "ppPage"); pe.style.width = IN(PP.w); pe.style.height = IN(PP.h);
        const mc = P.markerCorners(PP.w, PP.h);
        P.MARK_IDS.forEach((id) => { const m = markerSvg(id, P.M); pos(m, mc[id][0].x, mc[id][0].y); pe.append(m); });
        // header
        const hd = pos(el("header", "ppHead"), P.M + 0.2, 0, PP.w - 2 * P.M - 0.4, 0.92);
        const l1 = el("div", "ppHeadTop"); l1.append(el("span", "ppTitle", opts.title || def.title || "Test"), el("span", "ppPg", "Page " + (gi + 1) + " of " + pages.length));
        const l2 = el("div", "ppWho");
        if (cp.name) l2.append(el("b", "ppName", cp.name)); else l2.append(el("span", "ppNameLine", "Name"));
        l2.append(el("span", "ppPer", cp.per + " period"));
        hd.append(l1, l2);
        if (gi === 0) hd.append(el("p", "ppHow", "Fill one bubble for each question, dark and full, with a pencil. To change an answer, erase it completely. Work in the space under each question."));
        pe.append(hd);
        // questions
        pg.q.forEach((q) => {
            const x = sheet[q.k], box = pos(el("div", "ppQ"), 0, q.top, PP.w, q.h);
            const num = pos(el("b", "ppNum", String(q.k + 1)), 0, 0.06); box.append(num);
            if (x.bx) box.append(pos(el("small", "ppBonus", "Bonus\n+" + x.w + (x.w === 1 ? " pt" : " pts")), 0, 0.34, 0.42));   // Dec 11: a bonus question, under its number
            const b = body(x, mathEl, textW); pos(b, 0.42, 0.06); box.append(b);
            const xs = P.bubbleXs(PP.w, q.n);
            if (q.t === "tm") { const lab = pos(el("small", "ppTeach", "Teacher marks"), xs[0] - 0.45, P.BUB_DY + P.BUB_R + 0.04, 1.2); box.append(lab); }
            xs.forEach((cx, i) => {
                const bb = pos(el("i", "ppBub"), cx - P.BUB_R, P.BUB_DY - P.BUB_R, 2 * P.BUB_R, 2 * P.BUB_R);
                if (q.t === "mc") bb.textContent = P.LETTERS[i]; else bb.innerHTML = i === 0 ? ICON.ok : ICON.no;
                box.append(bb);
            });
            pe.append(box);
        });
        // code strip, and a word on it
        const bits = P.encodeId({ run: code, per: cp.pi, ni: cp.ni, pg: gi });
        P.stripCells(PP.w, PP.h).forEach((c, i) => { if (bits[i]) pe.append(pos(el("i", "ppSq"), c.x - P.SQ / 2, c.y - P.SQ / 2, P.SQ, P.SQ)); });
        pe.append(pos(el("small", "ppFoot", "Scan this page with Anchor Board. Please don't write on the squares or the corners."), P.M + 0.2, PP.h - P.M - 0.2, PP.w - 2 * P.M - 0.4));
        return pe;
    }
    return { run, root, copies: copies.length };
}

/** Print the sheets: the page size and margins for this run, then the browser's print (Save as PDF works too). */
export function printRun(root, paper) {
    document.getElementById("asPrint")?.remove();
    const st = el("style"); st.id = "ppPageStyle"; st.textContent = "@media print{@page{size:" + P.paperOf(paper).css + ";margin:.5in}}";
    document.head.append(st); document.body.append(root); document.body.classList.add("asPrinting", "ppPrinting");
    const done = () => { document.body.classList.remove("asPrinting", "ppPrinting"); root.remove(); st.remove(); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done); setTimeout(() => window.print(), 80);
}

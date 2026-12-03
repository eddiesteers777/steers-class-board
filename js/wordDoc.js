/* ==========================================
   Anchor Board — a printed paper as a Word file (.docx), made in the browser.

   sheetToDocx(sheet) reads a paper the site has already drawn (a .sheet element that is in the page) and writes
   the same thing as Word: sizes, bold, italic and colors come from the page's own styles, so every paper type
   converts the same way. Fractions become real Word equations (stacked, editable in Word's equation editor),
   exponents are superscripts, answer lines are underlines, tables are Word tables, and pictures (graphs,
   mapping diagrams) are PNG images. Letter paper, 0.7 in margins, Calibri 11, like tools/weekly_kit.
   No outside library: the .docx (a zip) is written here, stored without compression.
   Phase 1 (Nov 28): Week Builder's bellringer sheet and key. Page breaks are Word's own, so a paper can come out
   a little longer or shorter than the printed one.
========================================== */

const PX_TW = 15;          // CSS px -> twips (1 px = 1/96 in, 1 in = 1440 twips)
const PX_EMU = 9525;       // CSS px -> EMU (pictures)
const ROOM = 0.93;         // fixed-height rows and boxes a little shorter than drawn: Word adds its own line spacing, and a full page must not spill
const PAGE_W = 12240, PAGE_H = 15840, MARGIN = 1008;   // Letter, 0.7 in
const BODY_W = PAGE_W - 2 * MARGIN;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const xmlText = (s) => esc(String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""));

function hex(c) {   // "rgb(31, 56, 100)" -> "1F3864"; null for black, transparent or unreadable
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ""); if (!m) return null;
    if (m[4] != null && +m[4] === 0) return null;
    const h = [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, "0")).join("").toUpperCase();
    return h === "000000" ? null : h;
}
const ptOf = (px) => Math.round(parseFloat(px || 0) * 0.75 * 10) / 10;   // px -> pt
const halfPts = (px) => Math.max(2, Math.round(parseFloat(px || 0) * 1.5));   // px -> half-points (w:sz)
const twOfPx = (px) => Math.max(0, Math.round(parseFloat(px || 0) * PX_TW));
const isHidden = (e) => { const cs = getComputedStyle(e); return cs.display === "none" || cs.visibility === "hidden"; };

/* ---------- runs ---------- */
function runProps(cs, extra) {
    const o = [];
    if (+cs.fontWeight >= 600 || cs.fontWeight === "bold") o.push("<w:b/>");
    if (cs.fontStyle === "italic") o.push("<w:i/>");
    const col = hex(cs.color); if (col) o.push('<w:color w:val="' + col + '"/>');
    o.push('<w:sz w:val="' + halfPts(cs.fontSize) + '"/><w:szCs w:val="' + halfPts(cs.fontSize) + '"/>');
    if (/underline/.test(cs.textDecorationLine || cs.textDecoration || "")) o.push('<w:u w:val="single"/>');
    if (extra) o.push(extra);
    return "<w:rPr>" + o.join("") + "</w:rPr>";
}
const textRun = (t, cs, extra) => t ? '<w:r>' + runProps(cs, extra) + '<w:t xml:space="preserve">' + xmlText(t) + "</w:t></w:r>" : "";

/* ---------- equations (OMML) ---------- */
function mRun(t, sz) {
    if (!t) return "";
    return '<m:r><m:rPr><m:sty m:val="p"/></m:rPr><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/><w:sz w:val="' + sz + '"/></w:rPr><m:t xml:space="preserve">' + xmlText(t) + "</m:t></m:r>";
}
function mathOf(node, sz) {   // the inside of a fraction part: text, superscripts and fractions inside fractions
    let out = "";
    node.childNodes.forEach((n) => {
        if (n.nodeType === 3) { out += mRun(n.textContent.replace(/\s+/g, " "), sz); return; }
        if (n.nodeType !== 1 || isHidden(n)) return;
        if (n.classList.contains("frac")) { out += fracXml(n, sz); return; }
        if (n.tagName === "SUP") {   // x^2 inside a fraction: the base is the run just before it
            const m = /<m:r>(?:(?!<m:r>).)*<\/m:r>$/.exec(out);
            const base = m ? m[0] : mRun("\u200B", sz);
            out = (m ? out.slice(0, m.index) : out) + "<m:sSup><m:e>" + base + "</m:e><m:sup>" + mathOf(n, sz) + "</m:sup></m:sSup>";
            return;
        }
        out += mathOf(n, sz);
    });
    return out;
}
function fracXml(f, sz) {   // sz: the size of the words around the fraction (Word makes the parts smaller itself)
    const parts = [...f.children];
    if (sz == null) sz = Math.round(halfPts(getComputedStyle(f.parentElement).fontSize) * 0.9);   // a touch smaller than the words, like the printed paper (.82em there)
    return "<m:f><m:num>" + mathOf(parts[0] || f, sz) + "</m:num><m:den>" + mathOf(parts[1] || f, sz) + "</m:den></m:f>";
}

/* ---------- pictures ---------- */
async function svgPng(svg) {   // an SVG drawn on the page -> PNG bytes at 3x, with the page's styles written onto it
    const box = svg.getBoundingClientRect(), w = Math.max(1, Math.round(box.width)), h = Math.max(1, Math.round(box.height));
    const copy = svg.cloneNode(true), src = [svg, ...svg.querySelectorAll("*")], dst = [copy, ...copy.querySelectorAll("*")];
    const KEEP = ["fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "font-size", "font-family", "font-weight", "font-style", "text-anchor", "dominant-baseline", "color"];
    src.forEach((e, i) => { const cs = getComputedStyle(e); dst[i].setAttribute("style", KEEP.map((k) => k + ":" + cs.getPropertyValue(k)).join(";")); });
    copy.setAttribute("width", w); copy.setAttribute("height", h); copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    const img = new Image(); img.decoding = "sync";
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("picture could not be drawn")); img.src = url; });
    const k = 3, c = document.createElement("canvas"); c.width = w * k; c.height = h * k;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h };
}

/* ---------- the document ---------- */
class Doc {
    constructor() { this.body = []; this.media = []; this.jobs = []; this.pid = 1; }
    picture(svg) {   // returns a placeholder; the PNG is made after the walk (it is async)
        const n = this.media.length + 1, tag = "\u0000PIC" + n + "\u0000";
        this.media.push(null);
        this.jobs.push(svgPng(svg).then((p) => { this.media[n - 1] = p; }).catch(() => { this.media[n - 1] = "fail"; }));
        return tag;
    }
    drawing(n) {
        const p = this.media[n - 1];
        if (!p || p === "fail") return '<w:r><w:t xml:space="preserve">[picture]</w:t></w:r>';
        let cx = p.w * PX_EMU, cy = p.h * PX_EMU; const max = BODY_W * 635;   // twips -> EMU is x635
        if (cx > max) { cy = Math.round(cy * max / cx); cx = max; }
        const id = this.pid++;
        return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Picture ' + id + '"/>'
            + '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            + '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="image' + n + '.png"/><pic:cNvPicPr/></pic:nvPicPr>'
            + '<pic:blipFill><a:blip r:embed="rImg' + n + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            + '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    }
}

const BLOCK = /^(block|flex|grid|list-item|table|flow-root)$/;
const isBlock = (e) => e.tagName === "TABLE" || BLOCK.test(getComputedStyle(e).display);

/** Paragraph properties from a block element's own box. */
function pPr(e, opts) {
    const cs = getComputedStyle(e), o = [];
    if (opts && opts.keepNext || /^H[1-6]$/.test(e.tagName) || cs.breakAfter === "avoid") o.push("<w:keepNext/>");
    if (opts && opts.pageBreak) o.push("<w:pageBreakBefore/>");
    const before = opts && opts.before != null ? opts.before : parseFloat(cs.marginTop), after = opts && opts.after != null ? opts.after : parseFloat(cs.marginBottom) + parseFloat(cs.paddingBottom || 0);
    o.push('<w:spacing w:before="' + twOfPx(before) + '" w:after="' + twOfPx(after) + '" w:line="' + (/^H/.test(e.tagName) ? 228 : 240) + '" w:lineRule="auto"/>');
    const ind = twOfPx(opts && opts.indent != null ? opts.indent : parseFloat(cs.paddingLeft) + parseFloat(cs.marginLeft));
    if (ind) o.push('<w:ind w:left="' + Math.min(ind, 4000) + '"/>');
    const al = { center: "center", right: "right", end: "right", justify: "both" }[cs.textAlign]; if (al) o.push('<w:jc w:val="' + al + '"/>');
    return "<w:pPr>" + o.join("") + "</w:pPr>";
}

/** Walk a block element: runs of inline content become paragraphs, block children are walked in turn. */
function walkBlock(doc, e, out, ctx) {
    if (isHidden(e)) return;
    if (e.tagName === "TABLE") { out.push(table(doc, e)); return; }
    const lay = layoutOf(e);
    if (lay === "row") { out.push(rowTable(doc, e)); return; }
    if (lay === "box" && !(ctx && ctx.inBox === e)) { out.push(boxTable(doc, e)); return; }
    if (lay === "space") { out.push(spacer(e.getBoundingClientRect().height * ROOM)); return; }
    if (e.tagName === "svg" || e.tagName === "SVG") { out.push('<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>' + doc.picture(e) + "</w:p>"); return; }
    const pageBreak = /page|always/.test(getComputedStyle(e).breakBefore) || e.classList.contains("newpage");   // "Practice", "Recording Sheet"... start a new page, as printed
    let runs = [], first = true, liNo = 0;
    const flush = (last) => {
        const txt = runs.join(""); runs = [];
        if (!txt.replace(/<w:rPr>.*?<\/w:rPr>/g, "").replace(/<[^>]+>/g, "").replace(/\s/g, "") && !/<m:|PIC|<w:br|<w:u /.test(txt)) return;
        out.push("<w:p>" + pPr(e, { pageBreak: pageBreak && first, before: first ? null : 0, after: last ? null : 0 }) + txt + "</w:p>");
        first = false;
    };
    const inline = (n) => {
        if (n.nodeType === 3) {
            const t = n.textContent.replace(/\s+/g, " ");
            if (t.trim() || (runs.length && t)) runs.push(textRun(t, getComputedStyle(n.parentElement)));
            return;
        }
        if (n.nodeType !== 1 || isHidden(n)) return;
        const cs = getComputedStyle(n);
        if (n.tagName === "BR") { runs.push("<w:r><w:br/></w:r>"); return; }
        if (n.classList.contains("frac")) { runs.push("<m:oMath>" + fracXml(n) + "</m:oMath>"); return; }
        if (n.tagName === "SUP" || n.tagName === "SUB") {   // Word shrinks a superscript itself, so it keeps the size of the words around it
            const near = getComputedStyle(n.parentElement), va = '<w:vertAlign w:val="' + (n.tagName === "SUP" ? "superscript" : "subscript") + '"/>';
            n.childNodes.forEach((c) => { if (c.nodeType === 3) runs.push(textRun(c.textContent, { fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, color: cs.color, fontSize: near.fontSize }, va)); else inline(c); }); return;
        }
        if (n.classList.contains("rule")) {   // an answer line: underscores as wide as the drawn line
            const fs = parseFloat(cs.fontSize) || 14.7, w = n.getBoundingClientRect().width || fs * 8;
            const r = Math.max(4, Math.round(w / (fs * 0.5)));
            runs.push(textRun("_".repeat(r), cs) + (parseFloat(cs.marginRight) > 4 ? textRun("   ", cs) : ""));
            return;
        }
        if (n.tagName === "svg" || n.tagName === "SVG") { runs.push(doc.picture(n)); return; }
        if (n.tagName === "TABLE" || (isBlock(n) && n.tagName !== "SPAN")) { flush(false); walkBlock(doc, n, out, ctx); return; }
        if (n.tagName === "IMG") return;   // not used on papers
        n.childNodes.forEach(inline);
    };
    const kids = [...e.childNodes];
    const blocky = kids.some((n) => n.nodeType === 1 && !isHidden(n) && isBlock(n));
    if (!blocky) { kids.forEach(inline); flush(true); return; }
    kids.forEach((n) => {
        if (n.nodeType === 1 && !isHidden(n) && isBlock(n)) {
            flush(false);
            const from = out.length, together = getComputedStyle(n).breakInside === "avoid";
            if (n.tagName === "LI" && (e.tagName === "OL" || e.tagName === "UL")) {
                liNo++; const mark = e.tagName === "OL" ? (+(e.getAttribute("start") || 1) + liNo - 1) + ". " : "• ";
                const sub = []; walkBlock(doc, n, sub, ctx);
                if (sub.length) sub[0] = sub[0].replace(/(<\/w:pPr>)/, "$1" + textRun(mark, getComputedStyle(n)));
                out.push(...sub);
            } else walkBlock(doc, n, out, ctx);
            if (together) for (let i = from; i < out.length - 1; i++) if (out[i].startsWith("<w:p>") && !out[i].includes("<w:keepNext/>")) out[i] = out[i].replace("<w:pPr>", "<w:pPr><w:keepNext/>");   // a problem and its answer line stay on one page
        } else inline(n);
    });
    flush(true);
}

/* ---------- layouts: side by side, boxed, blank space ---------- */
const kidsOf = (e) => [...e.children].filter((k) => !isHidden(k) && k.getBoundingClientRect().width > 0);
const hasBorders = (cs) => ["Top", "Right", "Bottom", "Left"].every((s) => parseFloat(cs["border" + s + "Width"]) > 0 && cs["border" + s + "Style"] !== "none");
/** "row": children sit side by side (a grid, or a flex row); "box": a bordered or shaded box; "space": blank room to write in. */
function layoutOf(e) {
    if (/^(TD|TH|TR|TBODY|THEAD|LI|SPAN|B|I|EM|STRONG|SUP|SUB)$/.test(e.tagName) || e.classList.contains("frac") || e.classList.contains("rule") || e.classList.contains("sh-page") || e.classList.contains("sheet")) return "";
    const cs = getComputedStyle(e), kids = kidsOf(e);
    if (kids.length > 1 && (/grid/.test(cs.display) || (/flex/.test(cs.display) && !/column/.test(cs.flexDirection)))) {
        const tops = kids.map((k) => Math.round(k.getBoundingClientRect().top));
        if (new Set(kids.map((k) => Math.round(k.getBoundingClientRect().left))).size > 1 || tops.some((t) => t !== tops[0])) return "row";
    }
    if (hasBorders(cs) || (hex(cs.backgroundColor) && hex(cs.backgroundColor) !== "FFFFFF")) return "box";
    if (!e.textContent.trim() && !e.querySelector("svg,table,.rule") && e.getBoundingClientRect().height > 10) return "space";
    return "";
}
const spacer = (px) => '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + Math.max(40, twOfPx(px)) + '" w:lineRule="exact"/></w:pPr></w:p>';
const cellXml = (w, body, extra) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (extra || "") + "</w:tcPr>" + (body || "<w:p/>") + "</w:tc>";
const tight = (parts) => (parts.length ? parts : ["<w:p/>"]).join("") .replace(/<w:ind [^>]*\/>/g, "");
const NIL = ["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => "<w:" + s + ' w:val="nil"/>').join("");
const tblOpen = (w, borders, mar) => '<w:tbl><w:tblPr><w:tblW w:w="' + w + '" w:type="dxa"/><w:tblBorders>' + borders + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar>' + (mar || '<w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/>') + "</w:tblCellMar></w:tblPr>";
function borderXml(cs) {
    const one = (side, tag) => { const w = parseFloat(cs["border" + side + "Width"]); return w > 0 && cs["border" + side + "Style"] !== "none" ? "<w:" + tag + ' w:val="single" w:sz="' + Math.max(4, Math.round(w * 6)) + '" w:space="0" w:color="' + (hex(cs["border" + side + "Color"]) || "000000") + '"/>' : "<w:" + tag + ' w:val="nil"/>'; };
    return one("Top", "top") + one("Left", "left") + one("Bottom", "bottom") + one("Right", "right") + '<w:insideH w:val="nil"/><w:insideV w:val="nil"/>';
}
/** Side-by-side children as a borderless table, one table row per line they wrap onto. */
function rowTable(doc, e) {
    const kids = kidsOf(e), box = e.getBoundingClientRect(), total = Math.min(BODY_W, twOfPx(box.width) || BODY_W);
    const lines = []; kids.forEach((k) => { const r = k.getBoundingClientRect(), line = lines.find((l) => r.top < l.b - 4 && r.bottom > l.t + 4); if (line) { line.k.push(k); line.b = Math.max(line.b, r.bottom); } else lines.push({ t: r.top, b: r.bottom, k: [k] }); });   // side by side = boxes that overlap top to bottom (Dec 1: a few px of margin no longer splits a row)
    const n = Math.max(...lines.map((l) => l.k.length)), first = lines.find((l) => l.k.length === n).k;
    const raw = first.map((k) => k.getBoundingClientRect().width), sum = raw.reduce((a, b) => a + b, 0) || 1;
    const cols = raw.map((w) => Math.max(300, Math.round(w / sum * total)));
    const cs = getComputedStyle(e);
    let x = tblOpen(cols.reduce((a, b) => a + b, 0), hasBorders(cs) ? borderXml(cs) : NIL, '<w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>') + "<w:tblGrid>" + cols.map((w) => '<w:gridCol w:w="' + w + '"/>').join("") + "</w:tblGrid>";
    lines.forEach((l) => {
        const h = Math.max(...l.k.map((k) => k.getBoundingClientRect().height));
        x += '<w:tr><w:trPr><w:cantSplit/>' + (h > 30 ? '<w:trHeight w:val="' + twOfPx(h * ROOM) + '" w:hRule="atLeast"/>' : "") + "</w:trPr>";
        for (let i = 0; i < n; i++) {
            const k = l.k[i], parts = [];
            if (k) walkBlock(doc, k, parts, { firstOnPage: true });
            x += cellXml(cols[i], tight(parts.map((q) => q.replace(/<w:spacing w:before="\d+"/, '<w:spacing w:before="0"'))));
        }
        x += "</w:tr>";
    });
    return x + "</w:tbl>" + spacer(Math.max(2, parseFloat(cs.marginBottom) || 2));
}
/** A bordered or shaded box (a "Remember" box, a work box) as a one-cell table, the same height or taller. */
function boxTable(doc, e) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect(), w = Math.min(BODY_W, twOfPx(r.width) || BODY_W), fill = hex(cs.backgroundColor);
    const parts = []; walkBlock(doc, e, parts, { firstOnPage: true, inBox: e });
    const mar = '<w:top w:w="' + twOfPx(cs.paddingTop) + '" w:type="dxa"/><w:left w:w="' + twOfPx(cs.paddingLeft) + '" w:type="dxa"/><w:bottom w:w="' + twOfPx(cs.paddingBottom) + '" w:type="dxa"/><w:right w:w="' + twOfPx(cs.paddingRight) + '" w:type="dxa"/>';
    const body = tight(parts.map((q, i) => i ? q : q.replace(/<w:spacing w:before="\d+"/, '<w:spacing w:before="0"')).map((q) => q.replace(/(<w:ind w:left=")\d+/, "$10")));
    return tblOpen(w, borderXml(cs), mar) + '<w:tblGrid><w:gridCol w:w="' + w + '"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + twOfPx(r.height * ROOM) + '" w:hRule="atLeast"/></w:trPr>'
        + cellXml(w, body, fill && fill !== "FFFFFF" ? '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>' : "") + "</w:tr></w:tbl>" + spacer(Math.max(2, parseFloat(cs.marginBottom) || 2));
}

function table(doc, t) {
    const rows = [...t.rows].filter((r) => !isHidden(r)); if (!rows.length) return "";
    const widest = rows.reduce((a, r) => (r.cells.length > a.cells.length ? r : a), rows[0]);
    const tw = Math.min(BODY_W, twOfPx(t.getBoundingClientRect().width) || BODY_W);
    const raw = [...widest.cells].map((c) => c.getBoundingClientRect().width || 1), sum = raw.reduce((a, b) => a + b, 0);
    const cols = raw.map((w) => Math.max(200, Math.round(w / sum * tw)));
    const cell0 = widest.cells[0] ? getComputedStyle(widest.cells[0]) : null;
    const bcol = (cell0 && hex(cell0.borderTopColor)) || "8EA9DB", bw = cell0 ? parseFloat(cell0.borderTopWidth) : 1;
    const line = bw > 0 ? '"single" w:sz="' + Math.max(4, Math.round(bw * 6)) + '" w:space="0" w:color="' + bcol + '"' : '"nil"';
    const bd = ["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => "<w:" + s + " w:val=" + line + "/>").join("");
    let x = '<w:tbl><w:tblPr><w:tblW w:w="' + cols.reduce((a, b) => a + b, 0) + '" w:type="dxa"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'
        + cols.map((w) => '<w:gridCol w:w="' + w + '"/>').join("") + "</w:tblGrid>";
    rows.forEach((r, ri) => {
        const rh = r.getBoundingClientRect().height, tall = [...r.cells].some((c) => !c.textContent.trim()) || rh > 40 ? '<w:trHeight w:val="' + twOfPx(rh * ROOM) + '" w:hRule="atLeast"/>' : "";   // write-in rows keep their room
        x += "<w:tr>" + (ri === 0 && r.querySelector("th") ? "<w:trPr><w:tblHeader/><w:cantSplit/>" + tall + "</w:trPr>" : "<w:trPr><w:cantSplit/>" + tall + "</w:trPr>");
        let col = 0;
        [...r.cells].forEach((c) => {
            const span = c.colSpan || 1, w = cols.slice(col, col + span).reduce((a, b) => a + b, 0) || cols[cols.length - 1]; col += span;
            const cs = getComputedStyle(c), fill = hex(cs.backgroundColor);
            const parts = []; walkBlock(doc, c, parts, { firstOnPage: true });
            const body = (parts.length ? parts : ["<w:p/>"]).map((p) => p.replace(/<w:spacing [^>]*\/>/, '<w:spacing w:before="0" w:after="0"/>').replace(/<w:ind [^>]*\/>/, "")).join("");
            x += '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : "") + (fill && fill !== "FFFFFF" ? '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>' : "") + "</w:tcPr>" + body + "</w:tc>";
        });
        x += "</w:tr>";
    });
    return x + '</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="80"/></w:pPr></w:p>';
}

/* ---------- zip (stored) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/** files: [[name, Uint8Array|string]] -> Uint8Array of a zip with no compression. */
export function zip(files) {
    const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(([name, data]) => {
        const nm = enc.encode(name), body = typeof data === "string" ? enc.encode(data) : data, crc = crc32(body);
        const h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
        h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, body.length, true);
        h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
        parts.push(new Uint8Array(h.buffer), nm, body);
        const c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
        c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, body.length, true);
        c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
        dir.push(new Uint8Array(c.buffer), nm);
        off += 30 + nm.length + body.length;
    });
    const size = dir.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
    const all = [...parts, ...dir, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0;
    all.forEach((b) => { out.set(b, p); p += b.length; });
    return out;
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">'
    + '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault>'
    + '<w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
    + '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';

/** One paper (a .sheet element that is in the page) -> a Word file as a Blob. opts.title goes in the file's properties. */
export async function sheetToDocx(sheet, opts) {
    const doc = new Doc(), out = [];
    const pages = sheet.querySelectorAll(":scope > .sh-page");   // paged sheets: each page starts a new Word page (Word wants keepNext before pageBreakBefore)
    if (pages.length) pages.forEach((pg, i) => { const part = []; walkBlock(doc, pg, part, { firstOnPage: true }); if (i && part.length && !part[0].includes("<w:pageBreakBefore/>")) part[0] = part[0].includes("<w:keepNext/>") ? part[0].replace("<w:keepNext/>", "<w:keepNext/><w:pageBreakBefore/>") : part[0].replace("<w:pPr>", "<w:pPr><w:pageBreakBefore/>"); out.push(...part); });
    else walkBlock(doc, sheet, out, { firstOnPage: true });
    await Promise.all(doc.jobs);
    if (out.length) out[0] = out[0].replace("<w:pageBreakBefore/>", "");   // the first line of the paper is already on page 1
    let body = out.join("").replace(/\u0000PIC(\d+)\u0000/g, (_, n) => doc.drawing(+n));
    // Word must have a paragraph after a closing table; a full-size one spills onto a blank last page (the bellringer sheet ends in a table)
    const TINY = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';
    body = body.replace(/(<\/w:tbl>)(?:<w:p>(?:<w:pPr>(?:(?!<w:r>|<w:p>).)*?<\/w:pPr>)?<\/w:p>|<w:p\/>)*$/, "$1" + TINY);
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body
        + '<w:sectPr><w:pgSz w:w="' + PAGE_W + '" w:h="' + PAGE_H + '"/><w:pgMar w:top="' + MARGIN + '" w:right="' + MARGIN + '" w:bottom="' + MARGIN + '" w:left="' + MARGIN + '" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const imgs = doc.media.map((p, i) => [p, i + 1]).filter(([p]) => p && p !== "fail");
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        + imgs.map(([, n]) => '<Relationship Id="rImg' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image' + n + '.png"/>').join("") + "</Relationships>";
    const title = esc((opts && opts.title) || "Anchor Board paper");
    const files = [
        ["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
        ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rDoc" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rCore" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
        ["docProps/core.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + title + "</dc:title><dc:creator>Anchor Board</dc:creator></cp:coreProperties>"],
        ["word/document.xml", xml],
        ["word/styles.xml", STYLES],
        ["word/_rels/document.xml.rels", rels],
        ...imgs.map(([p, n]) => ["word/media/image" + n + ".png", p.bytes]),
    ];
    return new Blob([zip(files)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

/** Save a Blob as a file on this device. */
export function saveFile(blob, name) {
    const a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/** A file name Windows, ChromeOS and Drive all accept. */
export const fileName = (s) => String(s || "Paper").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 150) + ".docx";

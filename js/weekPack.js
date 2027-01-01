/* ==========================================
   Anchor Board — the whole week on paper, from Week Review.

   printPapers(week, papers, title): every paper in one print job, each starting on a new page. The browser's
     print window makes the PDF (or sends it to the printer). Same sheets Week Builder prints.
   saveToDrive(week, groups, onStep): one Google Doc per paper, in the teacher's own Drive:
     Anchor Board/Lessons/<8th Grade>/<2nd Nine Weeks>/<Week 6 (November 30 – December 4)>/
     with the modified group's papers in "Alternate Assignments". A Doc already saved for that paper is left
     alone (the teacher may have edited it), so saving again only adds what is missing.
   Drive uses the "drive.file" permission (js/drive.js): Anchor Board sees only the files it made.
   Nov 28 (Download as Word, phase 3): each paper goes up as the same Word file the Word buttons make (js/wordDoc.js)
   and Google turns it into a Doc, so fractions stay stacked (Word equations become Docs equations). If Google will
   not take one, that paper goes up the older way, as a web page, where fractions read ³⁄₄ (res.plain counts them).
========================================== */
import * as Drive from "./drive.js?v=2";
import { nineWeeksOf } from "./schoolCal.js?v=59";
import { TAG } from "./weekPapers.js?v=10";

const ORD = ["", "1st", "2nd", "3rd", "4th"];
const frame = () => new Promise((ok) => requestAnimationFrame(() => ok()));
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** The off-screen place sheets are laid out in (paged sheets measure themselves, so they must be in the page). */
function stage() {
    let s = document.getElementById("packPrint");
    if (!s) { s = document.createElement("div"); s.id = "packPrint"; s.setAttribute("aria-hidden", "true"); document.body.appendChild(s); }
    return s;
}
/** Build papers into the stage and wait until paged sheets have split into pages. */
async function lay(week, papers) {
    const s = stage(); s.textContent = "";
    const out = papers.map((p) => {
        const box = document.createElement("div"); box.className = "pk-paper"; box.dataset.id = p.id;
        try { box.appendChild(p.build(week)); } catch (e) { const n = document.createElement("p"); n.textContent = p.file + ": this part of the week could not be read (" + e.message + ")."; box.appendChild(n); }
        s.appendChild(box); return box;
    });
    await frame(); await frame(); await pause(60); await frame();
    return out;
}

/** Print these papers as one job. Resolves after the print window closes. */
export async function printPapers(week, papers, title) {
    if (!papers.length) return;
    await lay(week, papers);
    const was = document.title; document.title = title; document.body.dataset.print = "pack";
    await new Promise((ok) => {
        const done = () => { window.removeEventListener("afterprint", done); ok(); };
        window.addEventListener("afterprint", done);
        window.print();
        setTimeout(done, 1500);   // some browsers block in print() and never send afterprint
    });
    document.title = was; delete document.body.dataset.print; stage().textContent = "";
}

/* ---------- one named, coded copy per student (Dec 11, js/paperTag.js) ---------- */
const span = (cls, text) => { const e = document.createElement("span"); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const IN = (v) => (+v).toFixed(3) + "in";
/** The code band for one copy: two corner markers, the name, period and paper, and the strip. */
export function tagBand(T, Pr, run, cp) {
    const B = T.BAND, b = document.createElement("div"); b.className = "tagBand"; b.style.width = IN(B.w); b.style.height = IN(B.h);
    B.ids.forEach((id, i) => { const m = Pr.markerSvg(id, B.m); m.style.position = "absolute"; m.style.top = "0"; m.style.left = IN(i ? B.w - B.m : 0); b.appendChild(m); });
    const t = document.createElement("div"); t.className = "tagText"; t.style.left = IN(B.m + 0.12); t.style.width = IN(B.w - 2 * B.m - 0.24); t.style.height = IN(B.text);
    if (cp.name) t.appendChild(span("tagName", cp.name)); else t.append(span("tagLbl", "Name"), span("tagLine"));
    const base = run.sw && run.sw[cp.paper.id] ? (run.pp.find((p) => p.id === run.sw[cp.paper.id]) || cp.paper) : cp.paper;   // Dec 14: a modified copy's band shows the regular paper's name
    t.append(span("tagPer", cp.per + " period"), span("tagPaper", base.label), span("tagLbl", "Date"), span("tagLine short"));
    b.appendChild(t);
    const bits = T.bitsOf(run, cp), sq = 0.115;
    T.bandCells().forEach((c, i) => { if (!bits[i]) return; const q = document.createElement("i"); q.className = "tagSq"; q.style.left = IN(c.x - sq / 2); q.style.top = IN(c.y - sq / 2); q.style.width = q.style.height = IN(sq); b.appendChild(q); });
    return b;
}
/** Put the band where the sheet's "Name:" line was (or at the top of its first page). */
function placeBand(sheet, band) {
    const nm = sheet.querySelector(".sh-name");
    if (nm) {
        // A paper whose name line is on a later page (speed dating: the cards, then the recording sheet) is the teacher's
        // class set first: a student's copy starts at that page, so the band is on the copy's first page.
        let head = nm.parentElement === sheet ? nm.previousElementSibling : null;
        while (head && !head.classList.contains("newpage")) head = head.previousElementSibling;
        if (head && head.previousElementSibling) { while (head.previousElementSibling) head.previousElementSibling.remove(); head.classList.remove("newpage"); }
        // the band has the name, period and date; any other blank on the line ("My card #:") stays, on its own line under it
        const keep = document.createElement("p"); keep.className = "sh-name";
        [...nm.children].forEach((b, i, all) => { if (b.tagName === "B" && !/^(name|date|period|class\/period):?$/i.test(b.textContent.trim())) { keep.append(b.cloneNode(true)); if (all[i + 1] && all[i + 1].tagName !== "B") keep.append(all[i + 1].cloneNode(true)); } });
        nm.replaceWith(band); if (keep.children.length) band.after(keep); return;
    }
    const first = sheet.querySelector(".sh-page") || sheet; first.insertBefore(band, first.firstChild);
}
/* ---------- the code on every page (Dec 31) ----------
   The band is on page 1 only, so each copy also gets a page style of its own with the small code (js/paperTag.js FOOT) in the
   bottom margin of every page it prints on. The margin was already white, so no paper gets longer or loses work space.
   Chrome prints it (131 and newer); an older browser leaves it out and the band still works. */
const XML = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/** The foot code for one copy as an SVG picture: marker, words over the strip, marker. */
export function footSvg(T, Pr, run, cp) {
    const F = T.FOOT, k = 100, u = (v) => +(v * k).toFixed(2), bits = T.bitsOf(run, cp), sq = 0.115;
    const base = run.sw && run.sw[cp.paper.id] ? (run.pp.find((p) => p.id === run.sw[cp.paper.id]) || cp.paper) : cp.paper;
    const mk = F.ids.map((id, i) => { const m = Pr.markerSvg(id, F.m); return '<svg x="' + u(i ? F.w - F.m : 0) + '" y="0" width="' + u(F.m) + '" height="' + u(F.m) + '" viewBox="' + m.getAttribute("viewBox") + '" shape-rendering="crispEdges">' + m.innerHTML + "</svg>"; }).join("");
    const cells = T.footCells().map((c, i) => (bits[i] ? '<rect x="' + u(c.x - sq / 2) + '" y="' + u(c.y - sq / 2) + '" width="' + u(sq) + '" height="' + u(sq) + '"/>' : "")).join("");
    const words = [cp.name || "Name ______________", cp.per + " period", base.label].join("  ·  ");
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + F.w * 96 + '" height="' + F.h * 96 + '" viewBox="0 0 ' + u(F.w) + " " + u(F.h) + '">' + mk + cells
        + '<text x="' + u(F.w / 2) + '" y="' + u(F.text - 0.012) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="11" fill="#222">' + XML(words) + "</text></svg>";
}
const MARGIN = { gnotes: 0.65, sguide: 0.6, sdate: 0.4 }, FOOTROOM = 0.6;   // css/builder.css's own @page margins; the foot code needs 0.6 in under the page
const marginOf = (sh) => { const k = Object.keys(MARGIN).find((c) => sh.classList.contains(c)); return k ? MARGIN[k] : 0.7; };
/** How many pages a laid-out sheet prints on: its fixed pages, or (a flowing sheet) the page-sized columns it fills. */
function pagesOf(sh) {
    const fixed = sh.querySelectorAll(".sh-page").length; if (fixed) return fixed;
    const m = marginOf(sh), w = (8.5 - 2 * m) * 96, h = (11 - m - Math.max(m, FOOTROOM)) * 96, probe = document.createElement("div");
    probe.className = "pkProbe"; probe.style.cssText = "width:" + w + "px;height:" + h + "px;column-width:" + w + "px;column-gap:0;column-fill:auto";
    sh.replaceWith(probe); probe.appendChild(sh);
    const n = Math.max(1, Math.round(probe.scrollWidth / w));
    probe.replaceWith(sh); return n;
}
/**
 * Print one copy of each paper for every student in the run (and blanks spares per period), with their name and the code
 * on every page. papers: the paper objects (with build) in run.pp order.
 * opts: { sides: 2 (default) | 1, save(run): called once the pages are counted, before the print window opens }.
 * Two-sided, a copy with an odd number of pages gets a blank last side (with the code, for work written there), so nobody's paper starts on the back of another's.
 * Resolves { copies, sheets, spill: [{ label, n, over }] } after the print window closes.
 */
export async function printTagged(week, papers, run, blanks, title, opts = {}) {
    const [T, Pr, MS] = await Promise.all([import("./paperTag.js?v=3"), import("./paperPrint.js?v=4"), import("./moreSheets.js?v=71")]);
    const byId = {}; papers.forEach((p) => { byId[p.id] = p; });
    const two = opts.sides !== 1, s = stage(); s.textContent = "";
    const css = [];
    T.copiesOf(run, blanks).forEach((cp, k) => {
        const p = byId[cp.paper.id]; if (!p) return;
        const box = document.createElement("div"); box.className = "pk-paper pk-tagged"; box.dataset.id = p.id;
        try {
            const sh = p.build(week); placeBand(sh, tagBand(T, Pr, run, cp)); box.appendChild(sh);   // the band goes in before layout, so paged sheets fit around it
            const m = marginOf(sh);
            sh.style.setProperty("page", "tag" + k); box.dataset.page = "tag" + k;
            css.push("@page tag" + k + "{size:letter;margin:" + m + "in " + m + "in " + Math.max(m, FOOTROOM) + 'in;@bottom-center{content:url("data:image/svg+xml,' + encodeURIComponent(footSvg(T, Pr, run, cp)) + '");vertical-align:top;padding-top:.07in}}');
        } catch (e) { const n = document.createElement("p"); n.textContent = p.file + ": this part of the week could not be read (" + e.message + ")."; box.appendChild(n); }
        s.appendChild(box);
    });
    await frame(); await frame(); await pause(60); await frame();
    const spill = [], count = {};
    s.querySelectorAll(".pk-tagged").forEach((box) => {
        const id = box.dataset.id; if (count[id]) return;
        const sh = box.querySelector(".sheet"); if (!sh) return;
        count[id] = pagesOf(sh);
        if (sh.classList.contains("paged")) MS.pageCheck(sh).forEach((x) => spill.push(Object.assign({ label: (byId[id] || {}).label || id }, x)));
    });
    let sheets = 0;
    s.querySelectorAll(".pk-tagged").forEach((box) => {
        const n = count[box.dataset.id] || 1; sheets += two ? Math.ceil(n / 2) : n;
        if (two && n % 2) { const b = document.createElement("div"); b.className = "pk-back"; b.style.setProperty("page", box.dataset.page || "auto"); b.innerHTML = "&nbsp;"; box.appendChild(b); }
    });
    run.pp.forEach((p) => { if (count[p.id]) p.n = count[p.id]; });   // so a stack scanned later can say "page missing"
    if (opts.save) await opts.save(run);
    const copies = s.querySelectorAll(".pk-tagged").length;
    const st = document.createElement("style"); st.id = "packPages"; st.textContent = "@media print{" + css.join("\n") + "}"; document.head.appendChild(st);
    const was = document.title; document.title = title; document.body.dataset.print = "pack";
    await new Promise((ok) => {
        const done = () => { window.removeEventListener("afterprint", done); ok(); };
        window.addEventListener("afterprint", done);
        window.print();
        setTimeout(done, 1500);
    });
    document.title = was; delete document.body.dataset.print; s.textContent = ""; st.remove();
    return { copies, sheets, spill };
}

/* ---------- the class's papers as Word files (Nov 28, Download as Word phase 2) ---------- */
/** Every paper as its own .docx (js/wordDoc.js). Nov 30 (Eddie): "download each individual document separately",
    and the week's email attaches the same files. onStep(n, total) after each paper.
    Resolves { files: [{ name, blob, alt, key }], failed: [file] }. */
export async function wordFiles(week, papers, onStep = () => {}) {
    const W = await import("./wordDoc.js?v=5"), files = [], failed = [];
    let n = 0;
    for (const p of papers) {
        n++;
        try {
            const [box] = await lay(week, [p]), sheet = box.querySelector(".sheet");
            if (!sheet) throw new Error("not readable");
            files.push({ name: W.fileName(p.file), blob: await W.sheetToDocx(sheet, { title: p.file }), alt: !!p.alt, key: !!p.key });
        } catch (e) { failed.push(p.file); }
        onStep(n, papers.length);
    }
    stage().textContent = "";
    return { files, failed };
}
/** The same files in one .zip (the modified group's in "Alternate Assignments/"). Resolves { blob, made, failed }. */
export async function wordSet(week, papers, onStep = () => {}) {
    const W = await import("./wordDoc.js?v=5"), r = await wordFiles(week, papers, onStep), out = [];
    for (const f of r.files) out.push([(f.alt ? "Alternate Assignments/" : "") + f.name, new Uint8Array(await f.blob.arrayBuffer())]);
    return { blob: new Blob([W.zip(out)], { type: "application/zip" }), made: r.files.length, failed: r.failed };
}

/* ---------- one sheet as a Google Doc ---------- */
const KEEP = ["font-size", "font-weight", "font-style", "color", "background-color", "text-align", "vertical-align",
    "border-top", "border-right", "border-bottom", "border-left", "padding-top", "padding-right", "padding-bottom", "padding-left",
    "margin-top", "margin-bottom", "width", "height"];
const pt = (v) => v.replace(/(-?[\d.]+)px/g, (m, n) => (Math.round(+n * 0.75 * 10) / 10) + "pt");
const DEFAULT = { "font-style": /^normal$/, "font-weight": /^(400|normal)$/, "color": /^rgb\(0, 0, 0\)$/, "text-align": /^(start|left)$/, "vertical-align": /^baseline$/, "font-size": /^14\.6667px$/ };
["padding-top", "padding-right", "padding-bottom", "padding-left", "margin-top", "margin-bottom"].forEach((k) => { DEFAULT[k] = /^0px$/; });
const RULE = { w30: 30, w22: 22, w14: 14, w8: 8, w40: 40 };

async function svgToImg(svg) {
    const r = svg.getBoundingClientRect(), w = Math.max(20, Math.round(r.width || +svg.getAttribute("width") || 200)), h = Math.max(20, Math.round(r.height || +svg.getAttribute("height") || 200));
    const c = svg.cloneNode(true); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", w); c.setAttribute("height", h);
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c));
    const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; });
    const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2;
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
    const img = document.createElement("img"); img.src = cv.toDataURL("image/png"); img.width = w; img.height = h; img.alt = "";
    return img;
}

/** A laid-out .sheet as an HTML page Google Drive turns into a Doc: looks copied inline, fractions as ³⁄₄, blanks as lines. */
export async function docHtml(sheet) {
    const copy = sheet.cloneNode(true), a = [sheet, ...sheet.querySelectorAll("*")], b = [copy, ...copy.querySelectorAll("*")];
    a.forEach((n, i) => {
        const cs = getComputedStyle(n), out = [];
        KEEP.forEach((k) => {
            let v = cs.getPropertyValue(k); if (!v) return;
            if ((k === "width" || k === "height") && !/^(TD|TH|TABLE|IMG)$/.test(n.tagName)) return;
            if (/^border/.test(k) && /^0px|none/.test(v)) return;
            if (k === "background-color" && /rgba\(0, 0, 0, 0\)|transparent/.test(v)) return;
            if (DEFAULT[k] && DEFAULT[k].test(v)) return;   // leave out what a Doc does anyway
            out.push(k + ":" + pt(v));
        });
        if (out.length) b[i].setAttribute("style", out.join(";"));
        b[i].removeAttribute("class");
        if (n.classList.contains("frac")) b[i].dataset.frac = "1";
        if (n.classList.contains("rule")) b[i].dataset.rule = String(Object.keys(RULE).find((k) => n.classList.contains(k)) ? RULE[Object.keys(RULE).find((k) => n.classList.contains(k))] : 12);
        if (n.classList.contains("sh-page") && n.previousElementSibling && n.previousElementSibling.classList.contains("sh-page")) b[i].dataset.newpage = "1";
        if (n.classList.contains("newpage")) b[i].dataset.newpage = "1";
        if (n.tagName === "svg" || n.tagName === "SVG") b[i].dataset.svg = String(i);
    });
    copy.querySelectorAll("[data-frac]").forEach((f) => {
        const [top, bot] = [...f.children].map((x) => x.textContent.trim());
        const s = document.createElement("span"); s.innerHTML = "<sup></sup>⁄<sub></sub>"; s.firstChild.textContent = top || ""; s.lastChild.textContent = bot || "";
        f.replaceWith(s);
    });
    copy.querySelectorAll("[data-rule]").forEach((r) => r.replaceWith(document.createTextNode(" " + "_".repeat(+r.dataset.rule || 12) + " ")));
    copy.querySelectorAll("[data-newpage]").forEach((n) => { n.style.pageBreakBefore = "always"; n.style.breakBefore = "page"; });
    for (const s of [...copy.querySelectorAll("[data-svg]")]) {
        try { s.replaceWith(await svgToImg(a[+s.dataset.svg])); } catch { s.replaceWith(document.createTextNode("[picture: see the printed copy]")); }
    }
    copy.querySelectorAll("[data-frac],[data-rule],[data-newpage],[data-svg]").forEach((n) => { delete n.dataset.frac; delete n.dataset.rule; delete n.dataset.newpage; delete n.dataset.svg; });
    copy.removeAttribute("style");
    return "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>@page{margin:0.7in}body{font-family:Calibri,Arial,sans-serif;font-size:11pt}table{border-collapse:collapse}</style></head><body>" + copy.innerHTML + "</body></html>";
}

/* ---------- saving to Drive ---------- */
/** Where a class's papers go, as folder names under the Anchor Board folder. */
export function folderPath(week, cid, alt) {
    const q = week.monday ? nineWeeksOf(week.monday) : null, n = (q && q.n) || (/^week\d/.test(week.id || "") ? 2 : +((/^q(\d)/.exec(week.id || "") || [])[1]) || 0);
    const names = ["Lessons", TAG[cid] || cid, (ORD[n] ? ORD[n] + " Nine Weeks" : "School Year"), String((week.label || week.id) + (week.dates ? " (" + week.dates + ")" : "")).replace(/[\\/:*?"<>|]+/g, "-")];
    if (alt) names.push("Alternate Assignments");
    return names;
}

/**
 * Save every paper in groups ([{ cid, papers }]) as Google Docs. Drive must already be connected (from a tap).
 * backup: the js/backup.js module (it owns the Anchor Board folder and the saved Drive settings).
 * Resolves { made, kept, failed: [file], folders: { "<cid>": folderId } }.
 */
export async function saveToDrive(week, groups, backup, onStep = () => {}) {
    onStep("Finding the Anchor Board folder in Drive");
    const { S, root } = await backup.driveRoot();
    const files = S.lessons || (S.lessons = {}), res = { made: 0, kept: 0, plain: 0, failed: [], folders: {} };
    const all = groups.flatMap((g) => g.papers.map((p) => ({ g, p }))), total = all.length;
    let n = 0, since = 0;
    for (const { g, p } of all) {
        n++;
        const key = week.id + "|" + g.cid + "|" + p.id;
        const parent = await Drive.path(folderPath(week, g.cid, p.alt), root);
        if (!p.alt) res.folders[g.cid] = parent;
        if (files[key] && (await Drive.info(files[key]))) { res.kept++; continue; }
        onStep("Saving " + n + " of " + total + ": " + p.file);
        try {
            const [box] = await lay(week, [p]), sheet = box.querySelector(".sheet") || box;
            let f;
            try {
                const W = await import("./wordDoc.js?v=5");
                f = await Drive.save(await W.sheetToDocx(sheet, { title: p.file }), { name: p.file, parent, as: Drive.DOC });   // .docx -> Google Doc
            } catch (e) {
                if (e && e.code && /^drive\/(expired|offline|blocked|off|full)$/.test(e.code)) throw e;
                const html = await docHtml(sheet);   // the older way: a web page, fractions as ³⁄₄
                f = await Drive.save(new Blob([html], { type: "text/html" }), { name: p.file, parent, as: Drive.DOC });
                res.plain++;
            }
            files[key] = f.id; res.made++; since++;
            if (since >= 6) { await backup.keepDrive(S); since = 0; }   // so a stopped save does not lose track of what is there
        } catch (e) {
            if (e && e.code && /^drive\/(expired|offline|blocked|off|full)$/.test(e.code)) { await backup.keepDrive(S); stage().textContent = ""; throw e; }
            res.failed.push(p.file);
        }
    }
    stage().textContent = "";
    await backup.keepDrive(S);
    return res;
}

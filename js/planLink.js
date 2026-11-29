/* ==========================================
   Anchor Board — which slides play as the whiteboard.

   Nov 29, Eddie: the slides made on approve showed each bellringer and Guided Notes problem as a plain
   slide; in Week 5 (no slides) the board showed them on the whiteboard with the problem card floating on top.
   A slide made from the plan (js/slides.js problemSlide / frameSlide via fromPlan) still matches its
   bellringer problem or notes frame: same banner title, same question. Such a slide plays on the board as
   that whiteboard. A slide the teacher made, or one whose question was changed, does not match and stays a slide.
   No page access: plain data in, plain data out.
========================================== */
import { notesFrames } from "./notesFrames.js?v=2";

const plain = (html) => String(html || "").replace(/<br>|<\/div>|<\/li>|<\/p>/g, " ").replace(/<[^>]*>/g, "")
    .replace(/&nbsp;| /g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const squash = (t) => String(t == null ? "" : t).replace(/\s+/g, " ").trim();

/** The banner's title and subtitle (the first piece fromPlan writes): { title, sub } or null. */
function bannerOf(s) {
    const e = s && Array.isArray(s.els) ? s.els.find((x) => x && typeof x.html === "string" && /^<b>/.test(x.html)) : null;
    if (!e) return null;
    const m = /^<b>([\s\S]*?)<\/b>([\s\S]*)$/.exec(e.html);
    return m ? { title: squash(plain(m[1])), sub: squash(plain(m[2])), el: e } : null;
}
/** Every text piece on the slide but the banner, as one line. */
function bodyText(s, skip) { return squash((s.els || []).filter((x) => x !== skip && typeof x.html === "string").map((x) => plain(x.html)).join(" ")); }
/** The question's words as frameSlide/problemSlide write them (blanks become gaps, so only the words around them count). */
function qWords(q, blanks) {
    const t = blanks ? String(q || "").replace(/\[[^\]]+\]/g, " ") : String(q || "");
    return squash(t).split(" ").filter(Boolean);
}
function has(body, q, blanks) {
    const w = qWords(q, blanks); if (!w.length) return false;
    if (!blanks) return body.includes(w.join(" "));
    let at = 0; for (const x of w) { const j = body.indexOf(x, at); if (j < 0) return false; at = j + x.length; } return true;
}

/**
 * The plan item a slide stands for on this day: { kind: "bell", i } (bellringer problem i) or { kind: "notes", i }
 * (Guided Notes frame i), or null when it is the teacher's own slide.
 */
export function planLink(s, d) {
    if (!s || !d || s.pn || s.gd) return null;   // panels or a grid: the teacher built it
    const b = bannerOf(s); if (!b) return null;
    if (s.els.some((x) => x && x.k !== "bx")) return null;   // a picture, table, tool or line was added
    const body = bodyText(s, b.el);
    if (b.title === "Bellringer") {
        const m = /^Problem (\d+) of (\d+)$/.exec(b.sub), ps = d.problems || [];
        if (!m) return null;
        const i = +m[1] - 1, p = ps[i];
        return p && p.q && has(body, p.q) ? { kind: "bell", i } : null;
    }
    if (b.sub) return null;
    const fr = notesFrames(d);
    for (let i = 0; i < fr.length; i++) {
        const f = fr[i]; if (!f || f.pdf) continue;
        if (String(f.kind || "Notes").slice(0, 70) !== b.title) continue;
        if (has(body, f.q, !!f.blanks)) return { kind: "notes", i };
    }
    return null;
}

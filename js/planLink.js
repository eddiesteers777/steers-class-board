/* ==========================================
   Anchor Board — which slides play as the whiteboard.

   Nov 29, Eddie: the slides made on approve showed each bellringer and Guided Notes problem as a plain
   slide; in Week 5 (no slides) the board showed them on the whiteboard with the problem card floating on top.
   A slide made from the plan (js/slides.js problemSlide / frameSlide via fromPlan) still matches its
   bellringer problem or notes frame: same banner title, same question. Such a slide plays on the board as
   that whiteboard. A slide the teacher made, or one whose question was changed, does not match and stays a slide.
   No page access: plain data in, plain data out.
========================================== */
import { notesFrames } from "./notesFrames.js?v=3";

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

/* Dec 2, Eddie (on the Promethean): "the slides [should] automatically [show] the whiteboard" on every problem slide, not only
   the ones that still match the plan word for word. A slide laid out the way the plan makes them (a banner, then text boxes,
   nothing added) plays as the whiteboard with its own words on the floating card, even when the plan has changed since.
   Never Today, the Weekly Agenda, an activity slide (live {{fields}}), or a slide with a picture, table, tool, panels or a grid. */
/**
 * The slide's own words as a whiteboard card: { title, sub, q, lines: [{ m, ap, hd }], a, aAp } or null.
 * q: its first box; lines: the boxes after it in order (each shows from its reveal step ap); a: an "Answer" box, if any.
 */
export function slideCard(s) {
    if (!s || !Array.isArray(s.els) || s.pn || s.gd) return null;
    const b = bannerOf(s); if (!b || !b.title) return null;
    if (s.els.some((x) => x && x.k !== "bx")) return null;
    if (/^(Weekly Agenda|Today)$/i.test(b.title) || s.els.some((x) => /\{\{/.test(String(x.html || "")))) return null;
    const boxes = s.els.filter((x) => x !== b.el && typeof x.html === "string" && squash(plain(x.html)))
        .slice().sort((p, q) => (p.y || 0) - (q.y || 0) || (p.x || 0) - (q.x || 0));
    if (!boxes.length) return null;
    const isAns = (x) => /^(Answer|Missing words)$/i.test(String(x.hd || "").trim());
    const main = boxes.filter((x) => !isAns(x)), ans = boxes.find(isAns);
    if (!main.length) return null;
    const text = (x) => squash(plain(String(x.html).replace(/<u>(?:\s|&nbsp;|\u00a0)*<\/u>/g, " _____ ").replace(/<li>/g, " • ")));   // a vocabulary blank stays a blank
    return {
        title: b.title.slice(0, 70), sub: b.sub.slice(0, 80),
        q: text(main[0]).slice(0, 400),
        lines: main.slice(1, 9).map((x) => ({ m: text(x).slice(0, 300), ap: +x.ap || 0, hd: String(x.hd || "").slice(0, 40) })),
        a: ans ? text(ans).slice(0, 200) : "", aAp: ans ? +ans.ap || 0 : 0, qAp: +main[0].ap || 0,
    };
}

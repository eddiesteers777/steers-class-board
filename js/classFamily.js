/* ==========================================
   Anchor Board — "For families" and "Standards this week" for the Class Page (Nov 30). Pure: plain data in, plain data out.
   js/publish.js calls it when a week is posted; class.html only shows the result.
========================================== */
/* For families (Nov 30, Eddie: the class page from a parent's, admin's and student's side) ----------
   Made once, here, when the week is posted, so the public page reads nothing new: the same week document carries it.
   Everything comes from the content bank (data/stdContent) and the official wording (data/standards.js), never from the
   week's own problems, so no quiz, homework or key item can reach the page. */
/** The week's standards for one class: the plan's picks, else the quiz's, else the notes days'. Codes only. */
export function weekCodes(c, pc) {
    const out = [], add = (x) => String(x || "").split(/\s*[,;]\s*/).map((t) => t.trim()).filter((t) => /^[\w.]+( [\w.]+)?$/.test(t) && !out.includes(t)).forEach((t) => out.push(t));
    ((pc && pc.standards) || []).forEach(add);
    if (!out.length) ((c && c.quiz && c.quiz.items) || []).forEach((q) => add(q && q.std));
    if (!out.length) ((c && c.days) || []).forEach((d) => add(d && d.notes && d.notes.std));
    return out.slice(0, 4);
}
/** fam: { stds: [{ c, t, i }], words: [{ t: term, d: definition }], ask: { q, a }, oops: { w, f }, hook } or undefined. api = js/stdContent.js, stds = STANDARDS. */
export function familyOf(codes, api, stds) {
    if (!codes || !codes.length || !api) return undefined;
    const official = (code) => { for (const g of Object.values(stds || {})) { const s = ((g && g.standards) || []).find((x) => x.code === code); if (s) return s.text || ""; } return ""; };
    const list = codes.map((code) => ({ c: code, t: official(code), i: api.icanOf(code) })).filter((x) => x.t || x.i);
    if (!list.length) return undefined;
    const fam = { stds: list, words: api.wordsOf(codes, 2, 4).map(([t, d]) => ({ t, d })) };   // Dec 1: { t, d }, not [t, d]: Firestore refuses a list inside a list, which kept every week from posting its family card
    for (const code of codes) {
        const e = (api.contentOf(code) || {}).example;
        if (!fam.ask && e && e.q && e.answer && e.q.length <= 260) fam.ask = { q: api.fx(e.q), a: api.fx(e.answer) };
        const m = ((api.contentOf(code) || {}).mistakes || [])[0];
        if (!fam.oops && m && m.wrong && m.fix) fam.oops = { w: api.fx(m.wrong), f: api.fx(m.fix) };
        if (!fam.hook) fam.hook = api.hookOf(code);
    }
    return fam;
}


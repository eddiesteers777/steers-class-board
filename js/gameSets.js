/* ==========================================
   Anchor Board — question sets on the games side (pure; tests: tools/plans/plans.test.mjs). Dec 21, 2026.
   The same saved set the Question Maker writes (teacher/{uid}/games/s_<id>), so either page can open the other's:
     { id, title, maker: 1, per, cats: [{ n, clues: [{ p, q, a, ch?, al?, h?, st?, fm? }] }], final }
   Here a set is a plain list: [{ c: topic, q, a, w: [wrong choices], keep: the rest of the saved question }].
========================================== */
const s = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
export const SET_MAX = 100;

export function fromDoc(doc) {
    const out = [];
    ((doc && doc.cats) || []).forEach((c) => ((c && c.clues) || []).forEach((k) => {
        if (!k || !k.q) return;
        const ch = Array.isArray(k.ch) ? k.ch.map((x) => s(x, 200)).filter(Boolean) : [];
        // An ACAP format (select all, order the steps) has letters for its answer: it is kept whole and not edited here.
        const locked = k.fm === "ms" || k.fm === "ord";
        out.push({ c: s(c.n, 60), q: s(k.q, 400), a: s(k.a, 200), w: locked ? [] : ch.filter((x) => x !== s(k.a, 200)).slice(0, 4), locked, keep: k });
    }));
    return out;
}
/** Why a question can't be saved yet: "" when it is fine. A row with nothing in it is just left out. */
export function problem(x) {
    if (blankRow(x)) return "";
    if (!s(x.q, 400)) return "Type the question.";
    if (!s(x.a, 200)) return "Type the answer.";
    const w = (x.w || []).map((t) => s(t, 200).toLowerCase()).filter(Boolean);
    if (w.includes(s(x.a, 200).toLowerCase())) return "A wrong choice is the same as the answer.";
    if (new Set(w).size < w.length) return "Two wrong choices are the same.";
    return "";
}
export const blankRow = (x) => !s(x.q, 400) && !s(x.a, 200) && !(x.w || []).some((t) => s(t, 200));

/** Where the right choice sits: spread evenly over the set, and the same every time the set is saved. */
function place(right, wrong, i) { const l = wrong.slice(); l.splice((i * 7 + 2) % (l.length + 1), 0, right); return l; }

export function toDoc({ id, title, per, final }, rows) {
    const cats = [], by = new Map();
    rows.filter((x) => !blankRow(x) && !problem(x)).slice(0, SET_MAX).forEach((x, i) => {
        const n = s(x.c, 60) || "Questions", key = n.toLowerCase();
        if (!by.has(key)) { by.set(key, { n, clues: [] }); cats.push(by.get(key)); }
        const c = by.get(key), old = x.keep || {}, k = { p: 100 * (c.clues.length + 1), q: s(x.q, 400), a: s(x.a, 200) };
        const same = s(old.q, 400) === k.q && s(old.a, 200) === k.a;
        if (same) ["al", "h", "st", "fm"].forEach((f) => { if (old[f] != null) k[f] = old[f]; });   // hints, steps and other right answers belong to the old wording
        if (x.locked) { if (old.ch) k.ch = old.ch; if (old.fm) k.fm = old.fm; }
        else {
            const w = (x.w || []).map((t) => s(t, 200)).filter(Boolean).slice(0, 4), was = Array.isArray(old.ch) ? old.ch.map((t) => s(t, 200)).filter(Boolean) : [];
            if (w.length) k.ch = same && was.length === w.length + 1 && w.every((t) => was.includes(t)) ? was : place(k.a, w, i);
        }
        c.clues.push(k);
    });
    return { id, title: s(title, 80) || "Review game", maker: 1, per: Array.isArray(per) ? per.slice() : [], cats, final: final || null };
}
export const countOf = (doc) => (doc.cats || []).reduce((n, c) => n + c.clues.length, 0) + (doc.final && doc.final.q ? 1 : 0);

/* a standards-bank problem as a row (the same changes the Question Maker makes, js/maker.js fromBank) */
const plain = (t) => String(t == null ? "" : t).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
export const shown = (t) => String(t == null ? "" : t).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/§/g, "$");
/** False for a problem a typed or one-choice question can't hold: a picture, a select-all, no answer. */
export const bankOk = (x) => !!(x && x.q && s(x.a, 200)) && !String(x.q).includes("[[") && !(Array.isArray(x.choices) && /;/.test(x.a));
export function fromBank(x) {
    const ch = Array.isArray(x.choices) && x.choices.length >= 2 ? x.choices.map(plain).slice(0, 5) : null;
    let a = plain(x.a), al = [];
    if (!ch && / = /.test(a) && !/^[a-z]\s*=/i.test(a) && !a.includes(",") && !a.includes("(")) { const p = a.split(/\s+=\s+/).map((t) => t.trim()).filter(Boolean); a = p[0]; al = p.slice(1, 4); }
    if (ch && !ch.includes(a)) { const k = "ABCDE".indexOf(a.toUpperCase()); if (a.length === 1 && k >= 0 && ch[k]) a = ch[k]; }
    if (!ch && Array.isArray(x.also)) x.also.forEach((t) => { const v = plain(t); if (v && v !== a && !al.includes(v) && al.length < 4) al.push(v); });
    const q = shown(x.q).slice(0, 400).trim(), keep = { q, a: a.slice(0, 200) };
    if (al.length) keep.al = al;
    if (Array.isArray(x.steps) && x.steps.length) keep.st = x.steps.slice(0, 4).map((t) => String(t).replace(/§/g, "$").slice(0, 200));
    if (ch) keep.ch = ch;
    return { c: (x.std || "") + (x.part || ""), q, a: keep.a, w: ch ? ch.filter((t) => t !== a).slice(0, 4) : [], keep };
}
/** Imported questions (js/importSet.js with choices on): "Question  (A) 4  (B) 6" with the key "B) 6" becomes real choices. */
export function fromImport(it) {
    const parts = String(it.q).split(/\s{2}\([A-J]\)\s/), m = /^([A-J])\) (.+)$/.exec(String(it.a));
    if (parts.length < 3 || !m) return { c: it.c || "", q: it.q, a: it.a, w: [] };
    const ch = parts.slice(1).map((t) => t.trim()), right = ch["ABCDEFGHIJ".indexOf(m[1])];
    if (right !== m[2].trim()) return { c: it.c || "", q: it.q, a: it.a, w: [] };
    return { c: it.c || "", q: parts[0].trim(), a: right, w: ch.filter((t) => t !== right).slice(0, 4) };
}

/** One saved game for the results list: what it was, who came out on top, how the class did. */
export function resultLine(r) {
    const teams = Array.isArray(r.teams) ? r.teams : [], ok = teams.reduce((n, t) => n + (+t.ok || 0), 0), of = teams.reduce((n, t) => n + (+t.of || 0), 0);
    return { players: teams.length, pct: of ? Math.round(100 * ok / of) : null, top: (r.win || []).map((i) => teams[i] && teams[i].n).filter(Boolean) };
}

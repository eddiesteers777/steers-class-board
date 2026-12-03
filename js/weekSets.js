/* ==========================================
   Anchor Board — each week's Vault Raid question sets, made from the week file (pure; tests: tools/board/weeksets.test.mjs).
   Nov 30, 2026 (Eddie: "it doesn't show Week 6 as an option for a game set"): the Student Game list only held sets
   someone saved by hand in the Question Maker, so a week built on the site never showed up. Now the Remote offers
   "Week N Review, <class>" for every class in the week it is on (and the week that is running today), built from
   that week's speed dating cards, homework, guided notes practice and bellringers. Never the quiz or test.
   Nothing is written until the teacher opens a room with one: then it is saved as an ordinary set
   (games/s_<id> + games/index), so it can be edited in the Question Maker and the pick sticks.
   A saved set with the same id or the same title wins over the made one, except (Dec 1, Eddie: "I created a new plan
   for 7th grade and changed it but it is not showing up in vault raid"): a made set nobody edited by hand (its
   list entry still has `auto`) is made again when the week file was saved after it, so a changed week shows up.
========================================== */

export const MAX_QS = 30;
const LET = "ABCDE";

/** The set id for a week and class ("wk_week6_8th-acc"), safe as a Firestore document id. */
export const weekSetId = (weekId, cls) => ("wk_" + weekId + "_" + cls).replace(/[^\w-]/g, "");
/** "Week 6 Review, 8th Accelerated". */
export const weekSetTitle = (week, cls) => (week.label || week.id) + " Review, " + ((week.classes[cls] && week.classes[cls].label) || cls);

/** Board markup to what a student types or sees: {3/4} stays stacked in a question, mixed numbers read 4 2/3, § is $. */
const typed = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
const shown = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/§/g, "$").trim();
const key = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").replace(/[^\w ]/g, "").trim();

/** Choices written into a question ("…?  A. 0.05a  B. 1.05a  C. 1.5a"): the stem and the choices, or null. */
export function inlineChoices(q) {
    const m = String(q || "").match(/^(.*?)\s+A[.)]\s+(.+?)\s+B[.)]\s+(.+?)(?:\s+C[.)]\s+(.+?))?(?:\s+D[.)]\s+(.+?))?\s*$/);
    if (!m) return null;
    const ch = [m[2], m[3], m[4], m[5]].filter(Boolean).map((t) => t.trim());
    return ch.length >= 2 ? { q: m[1].trim(), ch } : null;
}
/** A question asks for a choice when it reads "Which …". */
const asksWhich = (q) => /^\s*which\b/i.test(q);
/** An answer a student can type and the game can check: short, not a sentence. */
const typeable = (a) => { const t = typed(a); return !!t && t.length <= 24 && t.split(/\s+/).length <= 4 && !/[.;]$/.test(t) && !/\b(because|since|so|means|shows)\b/i.test(t); };

/**
 * One week-file problem as a Vault Raid question, or null when it can't be played fairly.
 * bank: the standards-bank item with the same bankId (its choices, other right answers and steps), when there is one.
 */
export function toQuestion(p, bank) {
    if (!p || !p.q || p.a == null || String(p.a).trim() === "") return null;
    let q = String(p.q), a = String(p.a), ch = null;
    const inl = inlineChoices(q);
    if (inl) { q = inl.q; ch = inl.ch; }
    else if (bank && Array.isArray(bank.choices) && bank.choices.length >= 2) {
        // multiple choice only where typing can't work: a "Which" question or an answer that is a sentence
        if (asksWhich(q) || !typeable(a)) ch = bank.choices.slice(0, 5);
    } else if (Array.isArray(p.wrong) && p.wrong.length && (asksWhich(q) || !typeable(a))) {
        ch = [a].concat(p.wrong.map((w) => w && w.a).filter((x) => x && x !== a)).slice(0, 4);
        const at = (key(q).length + ch.length) % ch.length; ch.unshift(...ch.splice(1, at)); // the answer is not always first
    }
    if (ch) {
        ch = ch.map(typed).filter(Boolean);
        a = typed(a);
        if (!ch.includes(a)) { const k = LET.indexOf(a.toUpperCase()); a = a.length === 1 && k >= 0 && ch[k] ? ch[k] : a; }
        if (!ch.includes(a) || ch.length < 2) return null;
    } else {
        if (asksWhich(q) || !typeable(a)) return null;   // "Which relation is NOT a function?" with no choices can't be played
        a = typed(a);
    }
    const out = { q: shown(q).slice(0, 400), a: a.slice(0, 200) };
    if (ch) out.ch = ch;
    const al = [];
    if (!ch && bank && Array.isArray(bank.also)) bank.also.forEach((t) => { const v = typed(t); if (v && v !== out.a && !al.includes(v) && al.length < 4) al.push(v); });
    if (al.length) out.al = al;
    const st = bank && Array.isArray(bank.steps) ? bank.steps.map((t) => String(t).replace(/§/g, "$").trim()).filter(Boolean).slice(0, 4) : [];
    if (st.length) out.st = st;
    return out;
}

/** Every playable problem in a class's week, best sources first: speed dating, homework, notes practice, bellringers. Never the quiz. */
export function weekProblems(c) {
    const out = [], add = (p, from) => { if (p && p.q) out.push(Object.assign({ from }, p)); };
    const sd = c.speedDating; if (sd && Array.isArray(sd.cards)) sd.cards.forEach((p) => add(p, "sd"));
    const hw = c.homework; if (hw && Array.isArray(hw.days)) hw.days.forEach((d) => (d.problems || []).forEach((p) => add(p, "hw")));
    (c.days || []).forEach((d) => {
        const n = d && d.notes;
        if (n && Array.isArray(n.practice)) n.practice.forEach((s) => (s.problems || []).forEach((p) => add(p, "notes")));
    });
    (c.days || []).forEach((d) => ((d && d.problems) || []).forEach((p) => add(p, "bell")));
    return out;
}

/**
 * The question set for one class in one week, as games/s_<id> holds it, or null with fewer than 3 playable questions.
 * Questions take turns by standard so every standard of the week is in the game. bankById: Map of bankId to bank item.
 */
export function weekSetDoc(week, cls, periods, bankById, at, pre = "AL ") {   // pre: put before a standard code in a category name ("AL " for the Alabama pack, "" for everyone else)
    const c = week && week.classes && week.classes[cls]; if (!c) return null;
    const seen = new Set(), by = new Map();
    weekProblems(c).forEach((p) => {
        const k = key(p.q); if (!k || seen.has(k)) return;
        const g = toQuestion(p, bankById && p.bankId ? bankById.get(p.bankId) : null); if (!g) return;
        seen.add(k);
        const std = String(p.std || "").trim() || "Review";
        if (!by.has(std)) by.set(std, []);
        by.get(std).push(g);
    });
    // The week's own standards (in its homework or notes) come first and take two turns for every one a spiral standard takes.
    const focus = new Set(weekProblems(c).filter((p) => p.from === "hw" || p.from === "notes").map((p) => String(p.std || "").trim()));
    const lists = [...by.entries()].sort((x, y) => (focus.has(y[0]) ? 1 : 0) - (focus.has(x[0]) ? 1 : 0));
    const cats = lists.map(([std]) => ({ n: /^\d|^Alg/.test(std) ? pre + std : std, clues: [] }));
    let n = 0, left = true;
    while (n < MAX_QS && left) {
        left = false;
        lists.forEach(([std, l], i) => { for (let t = focus.has(std) ? 2 : 1; t > 0 && n < MAX_QS && l.length; t--) { cats[i].clues.push(l.shift()); n++; left = true; } });
    }
    const keep = cats.filter((x) => x.clues.length);
    if (n < 3) return null;
    return { id: weekSetId(week.id, cls), title: weekSetTitle(week, cls), maker: 1, auto: week.id, cls, per: periods.slice(), cats: keep, final: null, at: at || Date.now() };
}

/** The list entry for a set doc, as games/index holds it. */
export const metaOf = (d) => ({ id: d.id, title: d.title, cats: d.cats.length, clues: d.cats.reduce((s, x) => s + x.clues.length, 0), final: false, per: d.per.slice(), maker: 1, auto: d.auto, at: d.at });

/** The weeks to offer sets for: the one the Remote is on and the newest that has started (today is "2026-11-30"). */
export function weeksToOffer(weeks, shownId, today) {
    let now = null; (weeks || []).forEach((w) => { if (w && (!w.monday || w.monday <= today)) now = w; });
    const out = []; [(weeks || []).find((w) => w && w.id === shownId), now].forEach((w) => { if (w && !out.includes(w)) out.push(w); });
    return out;
}

/**
 * A saved copy of a made set that is out of date: saved by Open the room (its list entry still has `auto`, which
 * the Question Maker drops when the teacher edits it) before the week file's last save (week._at).
 */
export const staleMade = (s, week) => !!(s && s.auto && week && +week._at > (+s.at || 0));

/**
 * The made sets the Remote adds to the teacher's saved ones: one per class in each week to offer, skipping any
 * whose id or title is already saved, unless that saved copy is a stale made one (then the new one replaces it and
 * comes back with upd: 1). Each comes back as { meta, doc, upd? }; meta.at is the week's Monday so a set the
 * teacher saves this week still sorts ahead of it. periods: [[period, class], …].
 */
export function weekSets(weeks, shownId, today, periods, saved, bankById, pre = "AL ") {
    const out = [];
    weeksToOffer(weeks, shownId, today).forEach((w) => {
        const at = w.monday ? Date.parse(w.monday + "T06:00:00") || 0 : 0;
        Object.keys(w.classes || {}).forEach((cls) => {
            const id = weekSetId(w.id, cls), title = key(weekSetTitle(w, cls));
            const same = (saved || []).filter((s) => s && (s.id === id || key(s.title) === title));
            if (same.length && !same.every((s) => s.id === id && staleMade(s, w))) return;
            const per = (periods || []).filter((p) => p[1] === cls).map((p) => p[0]);
            const doc = weekSetDoc(w, cls, per, bankById, at, pre); if (!doc) return;
            out.push(Object.assign({ meta: metaOf(doc), doc }, same.length ? { upd: 1 } : {}));
        });
    });
    return out;
}

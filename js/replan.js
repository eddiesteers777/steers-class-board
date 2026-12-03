/* ==========================================
   Anchor Board — change the rest of an approved week from the plan (Eddie, Nov 30 2026).

   A week already on the board is rebuilt from the plan as it is now, but:
   - days already taught stay exactly as they were (agenda, bellringers, notes, and their slides);
   - papers already printed stay as printed (the whole-week bellringer sheet, the homework packet,
     the quiz, the speed dating cards, the study guide), so the site still matches the paper in hand;
   - everything else (today and later) follows the new plan.
   Pure functions: no page, no saving. Week Review (js/review.js) saves the result.
========================================== */
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

/** Which days count as taught: days before today, and today from 3 PM on. [bool x5] */
export function taughtDays(plan, now = new Date()) {
    const t = ymd(now), late = now.getHours() >= 15;
    return [0, 1, 2, 3, 4].map((i) => { const d = String((((plan && plan.days) || [])[i] || {}).date || ""); return !!d && (d < t || (d === t && late)); });
}

/** The whole-week papers, in the order they are handed out. */
export const PAPERS = [
    ["bell", "Bellringer sheet"],
    ["homework", "Homework packet"],
    ["notes", "Guided notes for days not taught yet"],
    ["speedDating", "Speed dating cards"],
    ["studyGuide", "Study guide"],
    ["quiz", "Quiz or test"],
];

/** The day (0-4) a class hands a paper out, or 5 when it is not known / not in this week. */
export function paperDay(c, key, planCls) {
    if (!c) return 5;
    if (key === "bell") return (c.days || []).findIndex((d) => d && (d.problems || []).length) >= 0 ? (c.days || []).findIndex((d) => d && (d.problems || []).length) : 5;
    if (key === "homework") { const d = c.homework && c.homework.days && c.homework.days[0]; const i = d ? DAYS.indexOf(d.day) : -1; return i >= 0 ? i : c.homework ? 0 : 5; }
    if (key === "notes") { const i = (c.days || []).findIndex((d) => d && d.notes); return i >= 0 ? i : 5; }
    if (key === "quiz") return c.quiz && c.quiz.day >= 0 ? c.quiz.day : 5;
    if (key === "speedDating") { const n = parseInt(String((c.speedDating && c.speedDating.prefix) || ""), 10); return n >= 1 && n <= 5 ? n - 1 : 5; }
    if (key === "studyGuide") { const i = ((planCls && planCls.plans) || []).indexOf("Practice + study guide"); return i >= 0 ? i : c.quiz && c.quiz.day > 0 ? c.quiz.day - 1 : 5; }
    return 5;
}
const has = (c, key) => !!c && (key === "bell" ? (c.days || []).some((d) => d && (d.problems || []).length)
    : key === "notes" ? (c.days || []).some((d) => d && d.notes) : key === "homework" ? !!(c.homework || c.modHomework) : key === "studyGuide" ? !!(c.studyGuide || c.modStudyGuide) : !!c[key]);

/**
 * The papers in the old week, each with a first guess at "already printed": any class has handed it out by a taught day
 * (the bellringer sheet and the homework packet go out Monday, so they count once Monday is taught).
 * [{ key, label, printed }]
 */
export function papersOf(oldWeek, plan, taught) {
    const C = (oldWeek && oldWeek.classes) || {};
    return PAPERS.filter(([k]) => Object.values(C).some((c) => has(c, k))).map(([key, label]) => {
        const days = Object.entries(C).filter(([, c]) => has(c, key)).map(([cid, c]) => paperDay(c, key, plan && plan.classes && plan.classes[cid]));
        const out = days.some((d) => d < 5 && taught[d]);
        // Notes for days not taught yet are printed the day before at most: guess "not printed".
        return { key, label, printed: key === "notes" ? false : out };
    });
}

/** Bank ids on everything that stays, so the new days never repeat a problem the class already has on paper. */
export function keptIds(oldWeek, taught, keep) {
    const ids = new Set(), grab = (o) => JSON.stringify(o || {}, (k, v) => { if (k === "bankId" && v) ids.add(v); return v; });
    Object.values((oldWeek && oldWeek.classes) || {}).forEach((c) => {
        (c.days || []).forEach((d, i) => { if (taught[i]) grab(d); else { if (keep.bell) grab(d && d.problems); if (keep.notes) grab(d && d.notes); } });
        if (keep.homework) { grab(c.homework); grab(c.modHomework); }
        if (keep.quiz) grab(c.quiz);
        if (keep.speedDating) grab(c.speedDating);
        if (keep.studyGuide) { grab(c.studyGuide); grab(c.modStudyGuide); }
    });
    return ids;
}

/**
 * The approved week with today and later rebuilt. taught: [bool x5]; keep: { bell, homework, notes, quiz, speedDating, studyGuide }.
 * A taught day keeps its whole day. A printed paper stays as printed. The class's own settings (links, timer) stay.
 */
export function mergeWeek(oldWeek, newWeek, taught, keep, now = Date.now()) {
    const O = (oldWeek && oldWeek.classes) || {}, N = (newWeek && newWeek.classes) || {}, classes = {};
    Object.keys(N).concat(Object.keys(O).filter((k) => !N[k])).forEach((cid) => {
        const o = O[cid], n = N[cid];
        if (!n) { classes[cid] = o; return; }
        if (!o) { classes[cid] = n; return; }
        const m = Object.assign({}, n);
        ["links", "bellSeconds", "bellringer"].forEach((k) => { if (o[k] !== undefined) m[k] = o[k]; });
        m.days = n.days.map((d, i) => {
            const od = (o.days || [])[i];
            if (!od) return d;
            if (taught[i]) return od;
            const x = Object.assign({}, d);
            if (keep.bell && (d.problems || []).length && (od.problems || []).length) x.problems = od.problems;   // the printed sheet's problems for that day
            if (keep.notes) { if (od.notes) x.notes = od.notes; else delete x.notes; if (od.modNotes) x.modNotes = od.modNotes; else delete x.modNotes; }
            return x;
        });
        const stay = (key, fields) => { if (keep[key] && fields.some((f) => o[f])) fields.forEach((f) => { if (o[f]) m[f] = o[f]; else delete m[f]; }); };
        stay("homework", ["homework", "modHomework"]);
        stay("quiz", ["quiz"]);
        stay("speedDating", ["speedDating"]);
        stay("studyGuide", ["studyGuide", "modStudyGuide"]);
        // Anything a taught day already used stays, whatever the boxes say.
        ["quiz", "speedDating"].forEach((k) => { const d = paperDay(o, k); if (d < 5 && taught[d] && o[k]) m[k] = o[k]; });
        // The bank ran short with the kept papers set aside, but the new plan still has that day: the old set is still good.
        const still = { quiz: /quiz|test/i, speedDating: /speed dating/i };
        Object.keys(still).forEach((k) => { const d = paperDay(o, k); if (!m[k] && o[k] && d < 5 && still[k].test((m.days[d] || {}).agendaLine || "")) m[k] = o[k]; });
        classes[cid] = m;
    });
    const week = Object.assign({}, oldWeek, newWeek, { classes });
    week.built = Object.assign({}, newWeek.built, { replan: { at: now, taught: taught.map((t, i) => (t ? i : -1)).filter((i) => i >= 0), kept: Object.keys(keep).filter((k) => keep[k]) } });
    return week;
}

/** The builder's notes that still matter: none about a taught day, none about a set the old week still supplies. */
export function liveNotes(notes, taught, week) {
    const C = Object.values((week && week.classes) || {});
    return (notes || []).filter((t) => !DAYS.some((d, i) => taught[i] && t.includes(", " + d + ":"))
        && !(/no speed dating set/.test(t) && C.some((c) => c.speedDating && t.startsWith(c.label + ":")))
        && !(/multiple choice problems for this/.test(t) && C.some((c) => c.quiz && c.quiz.items && c.quiz.items.length >= 10 && t.startsWith(c.label + ":")))).map((t) => t.replace(/\.\s*$/, ""));
}

/** The days to redo, as a sentence: "Tuesday to Friday". */
export function redoWords(taught) {
    const r = [0, 1, 2, 3, 4].filter((i) => !taught[i]);
    if (!r.length) return "";
    if (r.length === 1) return DAYS[r[0]];
    const run = r.every((v, k) => k === 0 || v === r[k - 1] + 1);
    return run ? DAYS[r[0]] + " to " + DAYS[r[r.length - 1]] : r.map((i) => DAYS[i]).join(", ");
}

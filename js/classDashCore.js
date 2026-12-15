/* ==========================================
   Anchor Board — the student dashboard on the Class Page (Dec 15, 2026; Eddie's mockup "Student Assignment Dashboard v5").
   Pure rules, no page code (tests: tools/board/classdash.test.mjs). The page part is js/classDash.js.
   Everything here works from the posted student week (pub/{uid}/weeks/{id}, js/publish.js) and the public assignment
   list (pub/{uid}/asg/list, js/pubAsg.js). No login and nothing about a student is stored anywhere but the student's
   own device (Done marks, the days they were out, the papers they picked up), so no student data reaches the database.
========================================== */
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const iso = (d) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
export const todayIso = (now = Date.now()) => iso(new Date(now));

/** The date of day i (0 = Monday) of a posted week, "YYYY-MM-DD", or "" when the week has no Monday. */
export function dayIso(week, i) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((week && week.monday) || "");
    return m ? iso(new Date(+m[1], +m[2] - 1, +m[3] + i)) : "";
}
/** "Mon, Dec 14" for a "YYYY-MM-DD". */
export function dayWords(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return "";
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return SHORT[(d.getDay() + 6) % 7] + ", " + MON[d.getMonth()] + " " + d.getDate();
}
export const offDay = (d) => /no school/i.test((d && d.agendaLine) || "");
export const isTest = (d) => /\b(quiz|test|exam)\b/i.test((d && d.agendaLine) || "");

/** What kind of day it was, in a student's words. */
export function dayKind(d) {
    const a = (d && d.agendaLine) || "";
    if (/\btest\b|\bexam\b/i.test(a)) return "Test";
    if (/\bquiz\b/i.test(a)) return "Quiz";
    if (/speed dating/i.test(a)) return "Speed dating";
    if (/review game/i.test(a)) return "Review game";
    if (/study guide/i.test(a)) return "Study guide";
    if (d && d.notes) return "Guided notes";
    if (/screener/i.test(a)) return "Screener";
    if (/reteach|make-?up/i.test(a)) return "Reteach";
    return "Class work";
}

/** The day the homework packet is due (0-4), or -1. From the packet's "Due Thursday" or the agenda line "(Homework Packet due)". */
export function hwDueDay(cls) {
    const sub = (cls && cls.hw && cls.hw.subtitle) || "", m = /\bdue\s+(\w+)/i.exec(sub);
    if (m) { const i = DAYS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()); if (i >= 0) return i; }
    return ((cls && cls.days) || []).findIndex((d) => /homework[^)]*\bdue\b/i.test((d && d.agendaLine) || ""));
}

/** The papers a student needs for day i: [{ kind, title }]. kind is what js/classPage.js openPaper takes. */
export function dayPapers(cls, i) {
    const d = ((cls && cls.days) || [])[i]; if (!d || offDay(d)) return [];
    const out = [], a = d.agendaLine || "";
    if ((d.problems || []).length) out.push({ kind: "bell", title: "Bellringer sheet" });
    if (d.notes) out.push({ kind: "notes" + i, title: d.notes.title || "Guided notes" });
    if (cls.sd && /speed dating/i.test(a)) out.push({ kind: "sd", title: "Speed dating cards and recording sheet" });
    if (cls.studyGuide && /study guide|\btest\b|\bexam\b|review/i.test(a)) out.push({ kind: "sg", title: cls.studyGuide.title || "Study guide" });
    if (cls.hw && (i === 0 || hwDueDay(cls) === i)) out.push({ kind: "hw", title: cls.hw.title || "Homework packet" });
    return out;
}

/** The school days of a week up to and including `upTo` ("YYYY-MM-DD"; "" = all): [{ i, iso, d }]. */
export function schoolDays(week, cls, upTo) {
    return ((cls && cls.days) || []).map((d, i) => ({ i, iso: dayIso(week, i), d }))
        .filter((x) => !offDay(x.d) && x.iso && (!upTo || x.iso <= upTo));
}

/** The feed for one posted week: a card per school day, the homework packet, and the class's open assignments.
    Each item: { id, kind, title, sub, iso, when: "past"|"today"|"soon", papers, bell, i, asg } */
export function weekItems(week, cls, today) {
    const out = [];
    if (!week || !cls) return out;
    schoolDays(week, cls).forEach(({ i, iso: di, d }) => {
        out.push({ id: week.id + ":" + i, kind: dayKind(d), title: d.agendaLine || d.short || DAYS[i], sub: d.lt ? "I can " + d.lt.replace(/^I can\s*/i, "") : "",
            iso: di, when: di < today ? "past" : di === today ? "today" : "soon", papers: dayPapers(cls, i).filter((p) => p.kind !== "hw"), bell: (d.problems || []).length, i, week: week.id });
    });
    if (cls.hw) {
        const due = hwDueDay(cls), di = due >= 0 ? dayIso(week, due) : "";
        out.push({ id: week.id + ":hw", kind: "Homework", title: cls.hw.title || "Homework packet", sub: due >= 0 ? "Due " + DAYS[due] : (cls.hw.subtitle || ""),
            iso: di || dayIso(week, 4), when: di && di < today ? "past" : di === today ? "today" : "soon", papers: [{ kind: "hw", title: "Open the packet" }], bell: 0, i: -1, week: week.id });
    }
    return out.sort((a, b) => String(a.iso).localeCompare(String(b.iso)) || (a.i < 0) - (b.i < 0));
}

/** The class's open assignments as feed items (title, type, due only: the join code is given in class). */
export function asgItems(list, cls, now = Date.now()) {
    const t = todayIso(now);
    return (list || []).filter((x) => x && x.cls === cls && x.t).map((x) => {
        const di = x.due ? todayIso(x.due) : "";
        return { id: "asg:" + x.t + ":" + (x.due || 0), kind: x.ty || "Assignment", title: x.t, sub: (x.pers || []).length ? x.pers.join(", ") + " period" : "",
            iso: di, due: x.due || 0, when: !x.due ? "soon" : x.due < now ? "past" : di === t ? "today" : "soon", papers: [], bell: 0, i: -1, asg: true };
    });
}

/** Feed filter: "all", "todo" (not done, nothing still to come), "done". */
export function filterItems(items, done, f) {
    if (f === "done") return items.filter((x) => done[x.id]);
    if (f === "todo") return items.filter((x) => !done[x.id] && x.when !== "soon");
    return items;
}

/** A note for the teacher about the papers from a missed day. No student name: the student adds their own. */
export function catchupNote(teacher, days) {
    const lines = [teacher ? "Hi " + teacher + "," : "Hi,", ""];
    const list = days.map((x) => x.words).filter(Boolean);
    lines.push("I was absent on " + (list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0] || "a day") + ".");
    const got = [], need = [];
    days.forEach((x) => (x.papers || []).forEach((p) => (p.got ? got : need).push(p.title + (days.length > 1 ? " (" + x.short + ")" : ""))));
    if (got.length) lines.push("I picked up: " + got.join("; ") + ".");
    if (need.length) lines.push("I still need: " + need.join("; ") + ".");
    lines.push("", "Thank you,");
    return lines.join("\n");
}

/** Standards for practice. With a day (0-4) whose posted day carries stds (Plan the Week picks, js/publish.js
    dayStdsInto), that day's codes that have fresh-number templates; otherwise, or when none of them has templates, the
    week's. Returns { list: [{ c, i }], day: true when the list is the day's }. has = (code) => boolean. */
export function practiceStds(cls, has, day) {
    const week = ((cls && cls.fam && cls.fam.stds) || []).filter((s) => s && s.c);
    const ican = (c) => { const w = week.find((s) => s.c === c); return w ? w.i || w.t || "" : ""; };
    const d = day >= 0 ? ((cls && cls.days) || [])[day] : null;
    const mine = ((d && d.stds) || []).filter((c) => has(c)).map((c) => ({ c, i: ican(c) }));
    if (mine.length) return { list: mine, day: true };
    return { list: week.filter((s) => has(s.c)).map((s) => ({ c: s.c, i: s.i || s.t || "" })), day: false };
}

/** Dec 15: the standards the teacher picked for each day on Plan the Week (plan.classes[cls].day[i].stds, or an older
    plan's single std) go on the student day as stds, so the Class Page's catch-up and practice match the day's lesson.
    Codes only; days with no pick get none and the page falls back to the week's standards. */
export function dayStdsInto(sc, pc) {
    const pd = (pc && pc.day) || [];
    ((sc && sc.days) || []).forEach((d, i) => {
        const x = pd[i], got = x ? (Array.isArray(x.stds) && x.stds.length ? x.stds : x.std ? [x.std] : []) : [];
        const list = got.map(String).filter((c) => /^[\w. ]{1,20}$/.test(c)).slice(0, 4);
        if (list.length) d.stds = list; else delete d.stds;
    });
    return sc;
}

/** The answer choices with their letters. */
export const LETTERS = ["A", "B", "C", "D", "E", "F"];

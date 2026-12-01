/* Anchor Board — the school weeks, as Plan, Check and Print number them (Dec 1).
   One list so the Plan row's week picker, Plan the Week, Week Review and the Planner agree on "Week 6".
   A week's id is weekIdFor(n, nine weeks): the week the nine weeks starts in is Week 0, as js/plan.js has always counted. */
import { SCHOOL_YEAR, addDays, mondayOf, isSchoolDay, nineWeeksOf, parse, today } from "./schoolCal.js?v=59";
import { weekIdFor } from "./weeksLive.js?v=59";

export const isSchoolWeek = (m) => [0, 1, 2, 3, 4].some((i) => isSchoolDay(addDays(m, i)));

/** { id, n, q, label, monday, dates } for the school week that starts on Monday `m`, or null outside the nine weeks. */
export function weekOfMonday(m) {
    const q = nineWeeksOf(m); if (!q) return null;
    let n = 0; for (let d = mondayOf(q.start); d < m; d = addDays(d, 7)) if (isSchoolWeek(d)) n++;
    return { id: weekIdFor(n, q.n), n, q: q.n, label: "Week " + n, monday: m, dates: range(m) };
}

/** Every school week of the year, oldest first. */
let ALL = null;
export function schoolWeeks() {
    if (ALL) return ALL;
    ALL = [];
    for (let m = mondayOf(SCHOOL_YEAR.first); m <= SCHOOL_YEAR.last; m = addDays(m, 7)) if (isSchoolWeek(m)) { const w = weekOfMonday(m); if (w) ALL.push(w); }
    return ALL;
}
export const weekById = (id) => schoolWeeks().find((w) => w.id === id) || null;

/** This school week, or the next one when today is past Friday or in a break. */
export function currentWeek() {
    const t = mondayOf(today()), list = schoolWeeks();
    return list.find((w) => w.monday >= t) || list[list.length - 1] || null;
}

function range(m) {
    const a = parse(m), b = parse(addDays(m, 4)), mo = (d) => d.toLocaleDateString("en-US", { month: "short" });
    return mo(a) + " " + a.getDate() + "–" + (mo(a) === mo(b) ? "" : mo(b) + " ") + b.getDate();
}

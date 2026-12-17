/* ==========================================
   Anchor Board — open assignments on the Class Page (Dec 6, from the Schoology audit: its To Do / Upcoming / Overdue).
   Eddie, Dec 5 (decision card): title, type and due date only. No join code, no student names, no problems.
     pub/{uid}/asg/list   { at, list: [{ t, ty, cls, pers, due }] }   written by assign.html whenever the list changes
   pub/{uid}/** is readable by anyone and writable only by that teacher (firestore.rules), so nothing private goes in.
   Left out on purpose: drafts, closed assignments, follow-ups for some students, work for picked students (Dec 10),
   one-student and building-block work.
========================================== */
const TYPE = { practice: "Practice", quiz: "Quiz", test: "Test", fix: "Test corrections" };

/** The public list from the teacher's assignment index (asg/index list entries). */
export function pubList(index) {
    return (index || [])
        .filter((m) => m && m.status === "open" && !m.ext && !m.grp && !m.only && !m.pick && !m.fnd && m.cls && m.title)
        .map((m) => ({ t: String(m.title).slice(0, 80), ty: TYPE[m.type] || "Assignment", cls: String(m.cls), pers: (m.periods || []).map(String).slice(0, 8), due: +m.due || 0 }))
        .sort((a, b) => (a.due || 9e15) - (b.due || 9e15) || a.t.localeCompare(b.t));
}

/** A stable key, so the teacher's page only writes when the public list really changed. */
export const pubKey = (list) => JSON.stringify(list || []);

const day = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
/** One class's open assignments, sorted for the Class Page: due today, coming up (or no due date), past due. */
export function forClass(list, cls, now = Date.now()) {
    const out = { today: [], soon: [], past: [] }, t = day(now);
    (list || []).filter((x) => x && x.cls === cls).forEach((x) => {
        if (!x.due) out.soon.push(x);
        else if (x.due < now) out.past.push(x);
        else if (day(x.due) === t) out.today.push(x);
        else out.soon.push(x);
    });
    out.past.sort((a, b) => b.due - a.due);
    return out;
}

/** "Due Tue, Dec 8, 3:20 PM" in the reader's own time zone. */
export function dueWords(due) {
    if (!due) return "No due date";
    const d = new Date(due);
    return "Due " + d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

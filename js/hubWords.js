/* ==========================================
   Anchor Board — Student hub words (no page, no database: tools/hub/hub-words.test.mjs runs these in node).
   The student's page (js/hub.js) and the teacher's Student codes page (js/codesPage.js) say things the same way.
========================================== */
export const HUB_FN = (projectId) => "https://us-central1-" + projectId + ".cloudfunctions.net/hub";
export const hubUrl = (origin, link) => String(origin || "").replace(/\/$/, "") + "/hub.html#" + link;
export const okLink = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{20,48}$/.test(s);

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const clock = (d) => { const h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " AM" : " PM"); };
const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** "Due today, 3 PM", "Due tomorrow", "Due Fri, Dec 18", "Was due Mon, Dec 14" or "" (no date). late: past due. */
export function dueWords(due, now = Date.now()) {
    if (!(+due > 0)) return { text: "", late: false, soon: false };
    const d = new Date(+due), days = Math.round((dayStart(+due) - dayStart(now)) / 864e5), date = DAYS[d.getDay()] + ", " + MONTHS[d.getMonth()] + " " + d.getDate();
    const atEnd = d.getHours() === 23 && d.getMinutes() >= 59, t = atEnd ? "" : ", " + clock(d);
    if (+due < now) return { text: "Was due " + (days === 0 ? "today" + t : days === -1 ? "yesterday" : date), late: true, soon: false };
    if (days === 0) return { text: "Due today" + t, late: false, soon: true };
    if (days === 1) return { text: "Due tomorrow" + t, late: false, soon: true };
    return { text: "Due " + date, late: false, soon: false };
}

/** What an assignment's line says about the student's progress. tone: new · go · done. */
export function statusWords(it) {
    const pct = (v) => Math.round(v * 100) + "%";
    if (it.st === "done") {
        if (it.type === "practice") return { tone: "done", text: "Mastered", btn: "Practice more" };
        // Dec 17 (Eddie: finished corrections showing in To do): corrections are done once every question is fixed
        if (it.type === "fix" && typeof it.of === "number") return { tone: "done", text: it.of ? "All " + it.of + " fixed" : "Nothing to fix", btn: "Open" };
        // Dec 17: a turned-in test whose corrections she has finished says so (the server sets fxd)
        if (it.fxd) return { tone: "done", text: (typeof it.g === "number" ? "Score " + pct(it.g) + " · " : "") + "Corrections done", btn: typeof it.g === "number" ? "See results" : "Open" };
        // Dec 17 (Eddie: "open it up and start right away"): a turned-in test with corrections opens them (not at 100%)
        if (it.fx && !(typeof it.g === "number" && it.g >= 1)) return { tone: "done", text: typeof it.g === "number" ? "Score " + pct(it.g) : "Turned in", btn: "Start corrections", fix: 1 };
        if (typeof it.g === "number") return { tone: "done", text: "Score " + pct(it.g), btn: "See results" };
        return { tone: "done", text: "Turned in", btn: "Open" };
    }
    if (it.st === "go") {
        if (it.type === "practice") return { tone: "go", text: pct(it.pct || 0) + " done", btn: "Keep going", bar: it.pct || 0 };
        if (it.type === "fix" && it.of) return { tone: "go", text: it.back && it.n >= it.of ? "Your teacher sent " + (it.back === 1 ? "a question" : it.back + " questions") + " back" : it.n + " of " + it.of + " fixed", btn: "Keep going", bar: Math.min(1, it.n / it.of) };
        if (it.of) return { tone: "go", text: it.n + " of " + it.of + " answered", btn: "Keep going", bar: Math.min(1, it.n / it.of) };
        return { tone: "go", text: "Started", btn: "Keep going" };
    }
    if (it.type === "fix" && it.of) return { tone: "new", text: it.of + (it.of === 1 ? " question" : " questions") + " to fix", btn: "Start" };
    return { tone: "new", text: "Not started", btn: "Start" };
}

/** Tests and quizzes still need the code on the board (Dec 11 rule): the line says so before the student opens one. */
export const needsBoardCode = (it) => (it.type === "quiz" || it.type === "test") && it.st !== "done";

/** "3 to do", "All caught up" etc. for the top of the page. */
export function countWords(items) {
    const todo = items.filter((x) => x.st !== "done").length, late = items.filter((x) => x.st !== "done" && +x.due > 0 && +x.due < Date.now()).length;
    if (!items.length) return "Nothing assigned right now.";
    if (!todo) return "All caught up. Nice work.";
    return todo + " to do" + (late ? " · " + late + " past due" : "");
}

/** "Last came Today, 9:14 AM", "Dec 12" or "Never". */
export function whenWords(t, now = Date.now()) {
    if (!(+t > 0)) return "";
    const d = new Date(+t), days = Math.round((dayStart(now) - dayStart(+t)) / 864e5);
    if (days === 0) return "Today, " + clock(d);
    if (days === 1) return "Yesterday, " + clock(d);
    if (days < 7) return DAYS[d.getDay()] + ", " + clock(d);
    return MONTHS[d.getMonth()] + " " + d.getDate();
}

/** The four numbers a student types: digits only, at most 4. */
export const cleanCode = (s) => String(s || "").replace(/\D/g, "").slice(0, 4);
/** Same rule as the server (functions-hub/core.js weakCode), so the page can say so before sending. */
export function weakCode(s) {
    if (!/^\d{4}$/.test(String(s || ""))) return true;
    const d = s.split("").map(Number);
    if (d.every((x) => x === d[0])) return true;
    return d.every((x, i) => i === 0 || x === d[i - 1] + 1) || d.every((x, i) => i === 0 || x === d[i - 1] - 1);
}
/** The first name, for "Hi, Ava". */
export const firstName = (nm) => String(nm || "").split(" ")[0] || "there";

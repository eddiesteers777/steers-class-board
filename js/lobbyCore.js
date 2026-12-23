/* The main lobby's small rules (Dec 23 2026): which day it is on the week, and the one question that shows they read it. No page, no network, so
   tools/hub/lobby.test.mjs can test all of it. The week itself comes from the server (functions-hub/lobby.js agendaOf). */
const FULL = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" };
export const fullDay = (d) => FULL[d] || d;
const no = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN; };
/** Which day of the week's five it is, 0 to 4, or -1 (the weekend before). */
export function todayAt(ag, day) { const i = no(day) - no(ag && ag.monday); return i >= 0 && i <= 4 ? i : -1; }
/** "January 11 to 15" from the week's Monday. */
export function weekWords(ag) { const n = no(ag && ag.monday); if (!isFinite(n)) return ""; const a = new Date(n * 864e5), b = new Date((n + 4) * 864e5), mo = (d) => d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }); return mo(a) + " " + a.getUTCDate() + " to " + (a.getUTCMonth() === b.getUTCMonth() ? "" : mo(b) + " ") + b.getUTCDate(); }
/**
 * The one question for a week: { q, tip, picks: [{ t, say, ok }] }. When is the test (or the quiz), if there is exactly one; else what are we doing today;
 * else (nothing to ask about) one button. The answer is always on the board in front of them.
 */
export function question(ag, today) {
    const days = ag.days, on = days.filter((d) => !d.off);
    for (const [tag, w] of [["Test", "test"], ["Quiz", "quiz"]]) { const hit = days.filter((d) => d.tag === tag); if (hit.length === 1 && on.length > 1) return { q: "Which day is the " + w + "?", tip: "It's on the board. Tap the day and the doors open.", days: true, picks: on.map((d) => ({ t: d.d, say: fullDay(d.d), ok: d === hit[0] })) }; }
    const now = days[today], same = (a, b) => a.l.toLowerCase() === b.l.toLowerCase();
    if (now && !now.off && now.l !== "Nothing posted yet") {
        const rest = on.filter((d, i, a) => d !== now && !same(d, now) && d.l !== "Nothing posted yet" && a.findIndex((x) => same(x, d)) === i).slice(0, 2);
        if (rest.length) { const picks = [now, ...rest].sort((a, b) => a.l.localeCompare(b.l)).map((d) => ({ t: d.l, say: d.l, ok: d === now })); return { q: "What are we doing today?", tip: "It's on the board. Tap it and the doors open.", picks }; }
    }
    return { q: "Here's the week", tip: "Look it over, then the doors open.", picks: [{ t: "Got it", say: "Got it", ok: true }] };
}
/** What the board in the room paints (js/lobbyBoard.js), or the words for a week that isn't posted. */
export function boardOf(ag, today) {
    if (!ag) return null; const d = ag.days[today], next = ag.days.findIndex((x, i) => x.tag && i > today), n = next >= 0 ? ag.days[next] : null;
    return { title: "This week", sub: weekWords(ag), today, days: ag.days, day: d ? "Today, " + fullDay(d.d) : "Coming up", lt: d ? (d.off ? "No school today" : d.lt || d.l) : ag.days.find((x) => x.lt) ? ag.days.find((x) => x.lt).lt : "", steps: d && !d.off ? d.steps : [], note: d && d.tag ? d.tag + " today" : n ? n.tag + (next === today + 1 ? " tomorrow" : " on " + fullDay(n.d)) : (d && d.note) || "" };
}

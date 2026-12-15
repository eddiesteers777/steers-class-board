/* ==========================================
   Anchor Board — reading the full screen count (Dec 15, js/fullGate.js) on the teacher's screens.
   A student's page saves fs = "leaves.secondsAway" ("3.95": left full screen 3 times, 95 seconds away in all).
   Like the Check flags, it is shown on teacher screens only (never the board, Classroom view or with names hidden),
   and it changes no score, grade or coins.
========================================== */
/** { n, s } from "3.95", or null for nothing (never left, or a bad value). */
export function parse(v) {
    const m = /^(\d{1,3})\.(\d{1,5})$/.exec(String(v == null ? "" : v));
    if (!m || +m[1] < 1) return null;
    return { n: +m[1], s: +m[2] };
}
/** Several devices for one student (or several runs): added up. Takes values like "3.95" or { n, s }. */
export function add(list) {
    let n = 0, s = 0;
    (list || []).forEach((v) => { const x = v && typeof v === "object" ? v : parse(v); if (x && x.n > 0) { n += x.n; s += +x.s || 0; } });
    return n ? { n, s } : null;
}
/** The largest of several running totals (Fact Blitz: each run carries the count so far on that Chromebook). */
export function most(list) {
    let best = null;
    (list || []).forEach((v) => { const x = parse(v); if (x && (!best || x.n > best.n || (x.n === best.n && x.s > best.s))) best = x; });
    return best;
}
/** "1 min 35 s", "40 s". */
export function secs(s) { s = Math.max(0, Math.round(+s || 0)); return s >= 60 ? Math.floor(s / 60) + " min" + (s % 60 ? " " + (s % 60) + " s" : "") : s + " s"; }
/** Short chip text: "⛶ Left 3×". */
export const chip = (x) => "⛶ Left " + x.n + "×";
/** The sentence: "Left full screen 3 times, 1 min 35 s away in all." */
export const line = (x) => "Left full screen " + (x.n === 1 ? "once" : x.n + " times") + ", " + secs(x.s) + " away" + (x.n > 1 ? " in all" : "") + ".";
/** For a title (hover). */
export const tip = (x) => line(x) + " A web page can't lock full screen, so this shows who stepped out. It changes no score.";

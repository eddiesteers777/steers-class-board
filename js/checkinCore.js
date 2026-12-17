/* ==========================================
   Anchor Board — Check-ins: the rules, with no page, no sign-in and no network (tested in Node:
   tools/grades/checkins.test.mjs). Used by checkins.html (js/checkinsPage.js).

   Eddie (Dec 12): "start inputting student grades and have an easy way for me to send updates to parents ...
   see who I'm failing and then I just click on their name and it automatically has a detailed message for me to send".

   Grades come from the gradebook (js/gradeCore.js): nothing here stores or changes a score.
   Who needs a check-in (one group each, first match wins):
     fail     the term grade is under the lowest passing letter on the teacher's own scale (60% on the default scale)
     close    passing, but within CLOSE_PTS of that line (60–69% by default)
     missing  passing and not close, with work marked Missing
     up       up UP_PTS or more since the last logged check-in (good news worth sending)
     well     at or above the top letter on the teacher's scale (90% by default), nothing missing and at least
              WELL_MIN graded items (Eddie, Dec 12: a way to send families praise when a student is doing well)
     ok       everyone else
   The message is a draft. The app never sends anything to a family: the teacher copies it, or opens their own email
   with it, and sends it from their own account. No parent names, emails or phone numbers are kept (first names only).

   Saved (private, teacher/{uid}/…, no rules change):
     gb/ci   { log: { "<period>|<roster name>": [{ at, d: "YYYY-MM-DD", term, v: 0..1 | null, tone }] }, next: { "<cls>": "text" }, at }
             one line per update the teacher logged as sent, newest last (at most LOG_KEEP kept per student)
========================================== */
import * as G from "./gradeCore.js?v=10";

export const CLOSE_PTS = 10;   // points above the passing line that still count as close
export const UP_PTS = 8;       // points up since the last check-in that make good news
export const WHAT_IF = 0.7;    // "even at 70%": the score assumed for missing work in the what-if line
export const LOG_KEEP = 12;
export const WELL_MIN = 3;     // graded items before a student can show as doing well
export const GROUPS = [
    ["fail", "Failing"],
    ["close", "Close to failing"],
    ["missing", "Missing work"],
    ["up", "Improving"],
    ["well", "Doing well"],
    ["ok", "On track"],
];
export const TONES = [["concern", "Concern"], ["update", "Update"], ["good", "Good news"]];

const day = (x) => String(x || "").slice(0, 10);
const fmtDay = (d) => { const t = new Date(day(d) + "T12:00:00"); return isNaN(t) ? d : t.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
const r2 = (x) => Math.round(x * 100) / 100;
const first = (name) => String(name || "").trim().split(/\s+/)[0] || "your child";

/** The lowest passing score on the teacher's scale, 0..1: the minimum of the second-lowest letter (D at 60% by default). */
export function passLine(setup) {
    const sc = setup.scale;
    return sc.length >= 2 ? sc[sc.length - 2][1] / 100 : 0.6;
}

/** The top letter's minimum on the teacher's scale, 0..1 (the A at 90% by default). */
export function topLine(setup) {
    const sc = setup.scale;
    return sc.length >= 2 ? sc[0][1] / 100 : 0.9;
}

/** Which group a student is in. g = gradeOf(...) result; miss = how many counted items are missing; last = the newest logged check-in or null. */
export function groupOf(g, miss, last, setup) {
    if (g.v == null) return miss ? "missing" : "ok";
    // compared at one decimal, the way the letter is given (59.95% earns the D), so a "60.0%" is never called failing
    const p = Math.round(g.v * 1000) / 10, line = passLine(setup) * 100;
    if (p < line) return "fail";
    if (p < line + CLOSE_PTS) return "close";
    if (miss) return "missing";
    if (last && last.v != null && Math.round((g.v - last.v) * 100) >= UP_PTS) return "up";
    if (p >= topLine(setup) * 100 && (g.n || 0) >= WELL_MIN) return "well";
    return "ok";
}

/** The tone a group starts with. */
export const toneFor = (grp) => (grp === "up" || grp === "well" ? "good" : grp === "ok" ? "update" : "concern");

/**
 * One student's check-in facts for one period and term.
 * list: [{ item, cell }] for this student (this term's items in this period); log: their logged check-ins (oldest first).
 */
export function studentFacts(name, list, setup, log) {
    const g = G.gradeOf(list, setup);
    const counted = list.filter(({ item }) => !item.off && item.pts > 0);
    const missing = counted.filter(({ item, cell }) => !item.xc && cell && cell.x === "m" && cell.f == null)
        .map(({ item }) => ({ title: item.title, date: item.date, pts: item.pts }))
        .sort((a, b) => b.date.localeCompare(a.date));
    const line = passLine(setup);
    const low = counted.filter(({ item, cell }) => !item.xc && cell && cell.f != null && cell.x !== "ex" && cell.f < line)
        .map(({ item, cell }) => ({ title: item.title, date: item.date, f: cell.f, pts: item.pts, got: r2(cell.f * item.pts) }))
        .sort((a, b) => a.f - b.f || b.date.localeCompare(a.date));
    // the best recent work, for good news
    const top = topLine(setup);
    const high = counted.filter(({ item, cell }) => cell && cell.f != null && cell.x !== "ex" && cell.f >= top)
        .map(({ item, cell }) => ({ title: item.title, date: item.date, f: cell.f, pts: item.pts, got: r2(cell.f * item.pts) }))
        .sort((a, b) => b.date.localeCompare(a.date) || b.f - a.f).slice(0, 3);
    // what the grade would be with the missing work turned in at WHAT_IF
    let whatIf = null;
    if (missing.length && g.v != null) {
        const w = G.gradeOf(list.map(({ item, cell }) => (cell && cell.x === "m" && cell.f == null && !item.xc ? { item, cell: Object.assign({}, cell, { f: WHAT_IF, x: "" }) } : { item, cell })), setup);
        if (w.v != null && w.v > g.v + 0.004) whatIf = w.v;
    }
    const logs = (log || []).filter((x) => x && x.at);
    const last = logs.length ? logs[logs.length - 1] : null;
    const grp = groupOf(g, missing.length, last, setup);
    const since = last && last.v != null && g.v != null ? Math.round((g.v - last.v) * 100) : null;
    return { name, g, v: g.v, letter: g.letter, missing, low, high, whatIf, last, since, grp, n: g.n };
}

/** Sort for the list: the group order, then lowest grade first (no grade last), then name. */
export function sortFacts(a, b) {
    const o = (x) => GROUPS.findIndex((gg) => gg[0] === x.grp);
    return o(a) - o(b) || (a.v == null) - (b.v == null) || (a.v == null ? 0 : a.v - b.v) || a.name.localeCompare(b.name);
}

/**
 * The drafted message. Plain text that pastes cleanly into any messaging app or email.
 * o = { tone, full (detailed), teacher, cls (e.g. "8th Grade"), term (e.g. "2nd nine weeks"), next (a next-step line, optional),
 *       skills: [text] (standards to practice, optional), say: { missing, low, whatIf, skills } (which parts to include) }
 * Returns { subject, body }.
 */
export function draft(f, o) {
    const nm = first(f.name), tone = o.tone || toneFor(f.grp), full = o.full !== false;
    const say = Object.assign({ missing: true, low: true, whatIf: true, skills: true }, o.say || {});
    const cls = o.cls ? o.cls + " " : "", term = o.term || "this grading period";
    const gradeText = f.v == null ? "no grade yet" : G.pct(f.v, 1) + (f.letter ? " (" + f.letter + ")" : "");
    // "in the 2nd nine weeks", "in Quarter 2", "in this grading period"
    const termIn = /^this /i.test(term) ? "in " + term : /^\d/.test(term) ? "in the " + term : "in " + term;
    const subject = (tone === "good" ? "Good news about " + nm : "Update on " + nm + "'s grade") + (o.cls ? " in " + o.cls : "");
    const L = [];
    L.push("Hello,");
    L.push("");
    const intro = o.teacher ? "This is " + o.teacher + ", " + nm + "'s " + cls + "teacher. " : "";
    if (tone === "good") {
        L.push(intro + "I wanted to share some good news about " + nm + " " + termIn + ".");
        L.push("");
        L.push(nm + "'s grade is " + gradeText + (f.since != null && f.since > 0 && f.last ? ", up " + f.since + " points since my last update on " + fmtDay(f.last.d || f.last.at) : "") + ".");
        if (!f.missing.length && f.n) L.push(nm + " has turned in every assignment so far.");
        if (full && f.high && f.high.length) {
            L.push("");
            L.push("Recent highlights:");
            f.high.slice(0, 3).forEach((x) => L.push("• " + x.title + ": " + fmtNum(x.got) + " of " + fmtNum(x.pts) + " (" + G.pct(x.f) + ")"));
        }
        if (full && say.missing && f.missing.length) { L.push(""); L.push("One thing still to finish: " + f.missing.map((m) => m.title).slice(0, 3).join(", ") + (f.missing.length > 3 ? " and " + (f.missing.length - 3) + " more" : "") + "."); }
        L.push("");
        L.push("Thank you for your support at home. " + nm + "'s hard work is showing.");
    } else {
        L.push(intro + (tone === "concern" ? "I wanted to reach out about " : "Here is a quick update on ") + nm + "'s grade so far " + termIn + ".");
        L.push("");
        L.push("Current grade: " + gradeText);
        if (f.since != null && f.since !== 0 && f.last) L.push((f.since > 0 ? "Up " : "Down ") + Math.abs(f.since) + " points since my last update on " + fmtDay(f.last.d || f.last.at));
        if (say.missing && f.missing.length) {
            L.push("");
            L.push("Missing work (" + f.missing.length + "):");
            (full ? f.missing.slice(0, 8) : f.missing.slice(0, 3)).forEach((m) => L.push("• " + m.title + " (" + fmtDay(m.date) + ")"));
            const more = f.missing.length - (full ? 8 : 3); if (more > 0) L.push("• and " + more + " more");
        }
        if (full && say.low && f.low.length) {
            L.push("");
            L.push("Lowest scores:");
            f.low.slice(0, 3).forEach((x) => L.push("• " + x.title + ": " + fmtNum(x.got) + " of " + fmtNum(x.pts) + " (" + G.pct(x.f) + ")"));
        }
        if (full && say.skills && o.skills && o.skills.length) {
            L.push("");
            L.push("Skills to practice:");
            o.skills.slice(0, 3).forEach((t) => L.push("• " + t));
        }
        if (say.whatIf && f.whatIf != null) {
            L.push("");
            L.push("If " + nm + " turns in the missing work, even at " + Math.round(WHAT_IF * 100) + "%, the grade would be about " + G.pct(f.whatIf, 1) + ".");
        }
        if (o.next) { L.push(""); L.push(o.next.trim()); }
        L.push("");
        L.push(tone === "concern" ? "Please reach out with any questions. Thank you for helping " + nm + " finish strong." : "Please reach out with any questions.");
    }
    if (o.teacher) { L.push(""); L.push(o.teacher); }
    return { subject, body: L.join("\n") };
}
const fmtNum = (x) => String(Math.round(x * 100) / 100);

/** A mailto: link with the draft and no recipient (the teacher picks the family in their own email). */
export function mailto(d) {
    return "mailto:?subject=" + encodeURIComponent(d.subject) + "&body=" + encodeURIComponent(d.body);
}

/** Add one logged check-in to the saved log (a new object; the old one is not changed). */
export function addLog(doc, key, entry) {
    const log = Object.assign({}, (doc && doc.log) || {});
    log[key] = ((log[key] || []).concat([entry])).slice(-LOG_KEEP);
    return Object.assign({}, doc || {}, { log, at: Date.now() });
}
/** Take back the newest logged check-in for one student (Undo). */
export function undoLog(doc, key) {
    const log = Object.assign({}, (doc && doc.log) || {});
    log[key] = (log[key] || []).slice(0, -1);
    if (!log[key].length) delete log[key];
    return Object.assign({}, doc || {}, { log, at: Date.now() });
}

/* ==========================================
   Anchor Board — My Path, each student's line from the class's scores (Dec 22 2026). Pure: no page, no store, no network
   (tools/hub/path-scores.test.mjs).

   The hub server works this out (functions-hub/myPath.js) with a copy of this file and of what it imports, so a student's
   lobby says the same thing as the teacher's Test readiness tab: the same record (js/progress.js, from tests, quizzes,
   bellringers, assignments and class games), the same rules for Secure and Developing (js/readiness.js). Nothing here
   makes up a second score.

   How it looked earlier is worked out the same way, from only the scores there were on that day (js/pathReady.js lookDays),
   so growth is right from the first time a student walks in and nothing has to be saved every week.
========================================== */
import { buildProgress, matchRoster, stdIn } from "./progress.js?v=7";
import { answerTrail, readinessOf, kidOf, nextUp } from "./readiness.js?v=1";
import { codesOf, digitsOf, kidLine, lookDays, NEXT } from "./pathReady.js?v=1";

const iso = (d) => (/^\d{4}-\d\d-\d\d/.test(String(d || "")) ? String(d).slice(0, 10) : "");
/** The day a Class Data set counts from, as js/progress.js reads it. */
export const setDay = (imp) => iso(imp && imp.date) || (imp && imp.at ? new Date(imp.at).toISOString().slice(0, 10) : "");
/** One line of short text for a list of things, to see whether anything changed since last time. */
export function sign(x) { const s = JSON.stringify(x); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); }

/**
 * Every student's line for one period.
 * o: { cls, per, roster: the lines on Class Lists, names: the short name each one taps (the same order), imports: the
 *      period's Class Data sets, details: the period's effort records, prof: the period's game profiles, wish: { line:
 *      { pin, skip } } from the teacher's Paths tab, today }
 * Returns { [short name]: { s, f, w, n } }.
 */
export function periodLines(o) {
    const codes = codesOf(o.cls), out = {}; if (!codes.length) return out;
    const set = new Set(codes), roster = (o.roster || []).map((n) => String(n).slice(0, 60)), std = codes.map((code) => ({ code }));
    const imports = (o.imports || []).filter((x) => x && x.period === o.per && Array.isArray(x.rows) && !x.removed);
    // the same marks js/progressPage.js puts on a game before it is counted: is it a Class Data set too, and each question's standard
    const both = new Set(imports.filter((i) => i.source === "Vault Raid" || i.source === "Assignment").map((i) => String(i.id).replace(/^vr/, "")));
    const details = (o.details || []).filter((g) => g && g.period === o.per && !g.removed).map((g) => Object.assign({}, g, { vr: both.has(g.id), qs: (g.qs || []).map((q) => Object.assign({}, q, { std: stdIn(q.c, set) })) }));
    const locked = (day) => { const kids = {}; Object.entries((o.prof && o.prof.kids) || {}).forEach(([k, v]) => { const t = {}; Object.entries((v && v.t) || {}).forEach(([c, x]) => { if (x && x.m && String(x.m).slice(0, 10) <= day) t[c] = { m: x.m }; }); kids[k] = { t }; }); return { kids }; };
    const who = new Map(), nameOf = (s) => { if (!who.has(s)) { const i = matchRoster(s, roster); who.set(s, i >= 0 ? roster[i] : ""); } return who.get(s); };
    /** Where everyone stood at the end of a day: Map roster line -> their readiness rows. */
    const asOf = (day) => {
        const P = buildProgress({ roster, codes: set, imports: imports.filter((x) => setDay(x) <= day), details: details.filter((g) => iso(g.date) <= day), period: o.per }), trail = answerTrail(P.details, nameOf), prof = locked(day);
        return new Map(P.students.filter((r) => r.onRoster).map((r) => [r.s, readinessOf(o.cls, std, r, trail.get(r.s), kidOf(prof, r.s))]));
    };
    const all = imports.map(setDay).concat(details.map((g) => iso(g.date))).filter(Boolean).sort(), first = all[0] || o.today;
    const days = lookDays(first, o.today).filter((d, i, l) => i === l.length - 1 || all.some((x) => x <= d && (i === 0 || x > l[i - 1])));   // a week with nothing new looks the same as the one before
    const seen = days.map((d) => [d, asOf(d)]), now = seen[seen.length - 1][1];
    roster.forEach((line, i) => {
        const nm = (o.names || [])[i], mine = now.get(line); if (!nm || !mine) return;
        const states = (r) => { const m = new Map(r.rows.map((x) => [x.code, x.state])); return digitsOf(o.cls, (c) => m.get(c) || "none"); };
        const w = (o.wish || {})[line] || {}, skip = new Set(Array.isArray(w.skip) ? w.skip : []), next = [w.pin].concat(nextUp(mine.rows).map((x) => x.code)).filter((c) => set.has(c) && (c === w.pin || !skip.has(c)));
        const l = kidLine(seen.map(([d, m]) => ({ d, s: states(m.get(line)) })), next.slice(0, NEXT));
        if (l && (/[1-3]/.test(l.s) || l.n.length)) out[nm] = l;
    });
    return out;
}
/** Does this class have an ACAP blueprint, so a map to walk? */
export const hasMap = (cls) => codesOf(cls).length > 0;
/** The class's started standards, one digit each: 1 once the teacher marked it (Teaching, Taught or Reteach). */
export const startedOf = (cls, marks) => { const m = (marks && typeof marks === "object" && marks[cls]) || {}; return codesOf(cls).map((c) => (m[c] && ["teaching", "taught", "reteach"].includes(m[c].s) ? 1 : 0)).join(""); };

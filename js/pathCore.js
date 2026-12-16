/* ==========================================
   Anchor Board — practice paths, the picker (pure: no page, no store, no network; tools/acap/path.test.mjs).

   Preview (Dec 14, 2026): the Paths tab on Student Progress shows each student's next steps. Nothing is assigned
   and students see nothing yet. When paths reach students, a step starts on its own when the last one is done
   (Eddie's choice, Dec 14); the teacher sees every step here and can pin, skip or pause.

   How the next steps are picked, from the readiness rows (js/readiness.js):
     1. A pinned standard goes first.
     2. Then the standards not Secure yet, in Work on next order (how far from Secure x blueprint points).
        If a student missed their last two first-try answers on one of them ("stuck"), a step back (On-ramp + On level) goes in front of it,
        only when there is room for the standard right after it:
        the first standard it builds on (data/stdLinks.js) that is not Secure, or else its first foundational
        skill that is not Secure. Then the student climbs back to the standard itself.
     3. Then rechecks: Secure standards last scored RECHECK_DAYS or more ago.
     4. Then first tries: standards the class has been taught (Teaching, Taught, Reteach) with no score yet.
   Skipped standards are left out. A student with no steps left gets an empty path ("Nothing to work on").
========================================== */
import { nextUp, levelsFor, stateOf, lockOf, STATE_WORD } from "./readiness.js?v=1";

export const PATH_LEN = 3, RECHECK_DAYS = 42;
export const KIND_WORD = { practice: "Practice", back: "Step back", floor: "Foundation", recheck: "Recheck", first: "First try" };
export const LEVEL_WORD = { 1: "On-ramp", 2: "On level", 3: "Stretch" };

/** Missed the last two first-try answers on this standard. */
export const stuckOn = (trail) => /00$/.test((trail && trail.h) || "");

/** Days from an ISO day ("2026-10-02") to now. */
export function daysSince(day, now = Date.now()) {
    const t = Date.parse(String(day || "").slice(0, 10) + "T12:00:00"); return isFinite(t) ? Math.floor((now - t) / 864e5) : null;
}
/** The day a standard was last scored, from the Student Progress record (r.stds[].list[].d). */
export function lastDay(rec, code) {
    const x = ((rec && rec.stds) || []).find((y) => y.code === code), list = (x && x.list) || [];
    return list.length ? String(list[list.length - 1].d || "").slice(0, 10) : "";
}
/** Not Yet / Developing / Secure / none for any code with scores (grade standards and F: foundational skills). */
export function codeState(rec, trail, code) {
    const x = ((rec && rec.stds) || []).find((y) => y.code === code), latest = x ? x.latest : null;
    return { latest, state: stateOf(latest, lockOf(trail && trail.get && trail.get(code), null).met) };
}

/**
 * One student's path.
 * ready: readinessOf(...) for the student. rec: their Student Progress record. trail: Map code -> { h, days } (answerTrail).
 * opts: { needsOf(code) -> [codes], floorOf(code) -> [F: ids], floorName(id), inClass(code), taught: Set of codes,
 *         pin: code or "", skip: [codes], len, recheckDays, now }
 * Returns { steps: [{ kind, code, name, levels, why, state, latest }], stuck: [codes], due: [codes], secure, total }.
 */
export function pathFor(ready, rec, trail, opts = {}) {
    const o = Object.assign({ needsOf: () => [], floorOf: () => [], floorName: (id) => id, inClass: () => true, taught: new Set(), pin: "", skip: [], len: PATH_LEN, recheckDays: RECHECK_DAYS, now: Date.now() }, opts);
    const rows = (ready && ready.rows) || [], byCode = new Map(rows.map((r) => [r.code, r])), skip = new Set(o.skip || []);
    const tr = (code) => (trail && trail.get ? trail.get(code) : null);
    const steps = [], used = new Set();
    const add = (s) => { if (steps.length >= o.len || used.has(s.code) || skip.has(s.code)) return false; used.add(s.code); steps.push(s); return true; };
    const row = (r, kind, why) => ({ kind, code: r.code, name: r.text || "", levels: kind === "recheck" || kind === "first" ? [2] : kind === "back" ? [1, 2] : levelsFor(r.state), why, state: r.state, latest: r.latest });

    // How far each standard is from Secure, in words.
    const where = (r) => STATE_WORD[r.state] + (r.latest != null ? " (" + Math.round(r.latest * 100) + "% latest)" : "");
    const stuck = rows.filter((r) => (r.state === "notyet" || r.state === "developing") && stuckOn(tr(r.code))).map((r) => r.code);
    const due = rows.filter((r) => { if (r.state !== "secure") return false; const d = daysSince(lastDay(rec, r.code), o.now); return d != null && d >= o.recheckDays; }).map((r) => r.code);

    /** The step back for a stuck standard: an earlier standard it builds on, else a foundational skill. */
    function stepBack(r) {
        const need = (o.needsOf(r.code) || []).filter((c) => o.inClass(c)).map((c) => byCode.get(c)).find((x) => x && x.state !== "secure" && !used.has(x.code) && !skip.has(x.code));
        if (need) return row(need, "back", "Missed the last two on " + r.code + ", which builds on " + need.code + ". " + where(need) + " on " + need.code + ".");
        const f = (o.floorOf(r.code) || []).find((id) => codeState(rec, trail, id).state !== "secure" && !used.has(id) && !skip.has(id));
        if (f) { const st = codeState(rec, trail, f); return { kind: "floor", code: f, name: o.floorName(f), levels: [1], why: "Missed the last two on " + r.code + ". " + o.floorName(f) + " is a skill underneath it" + (st.latest != null ? " (" + Math.round(st.latest * 100) + "% latest)." : ", not checked yet."), state: st.state, latest: st.latest }; }
        return null;
    }
    function practice(r, lead) {
        // a step back only when there is room for the standard right after it (down, then back up)
        if (stuck.includes(r.code) && !used.has(r.code) && !skip.has(r.code)) { if (steps.length > o.len - 2) return; const b = stepBack(r); if (b) add(b); }
        add(row(r, "practice", (lead || "") + where(r) + "." + (stuck.includes(r.code) ? " Back to it after the step back." : "")));
    }

    // 1. pinned
    const pinned = o.pin && byCode.get(o.pin);
    if (pinned && !skip.has(pinned.code)) {
        if (pinned.state === "secure") add(row(pinned, "recheck", "Pinned by you. Secure now; a recheck keeps it there."));
        else if (pinned.state === "none") add(row(pinned, "first", "Pinned by you. Not checked yet."));
        else practice(pinned, "Pinned by you. ");
    }
    // 2. not Secure yet, Work on next order
    nextUp(rows).forEach((r) => practice(r, ""));
    // 3. rechecks, the oldest first
    due.map((c) => byCode.get(c)).sort((a, b) => lastDay(rec, a.code).localeCompare(lastDay(rec, b.code)))
        .forEach((r) => add(row(r, "recheck", "Secure, last scored " + daysSince(lastDay(rec, r.code), o.now) + " days ago. A short mixed recheck shows it stuck.")));
    // 4. taught but never scored
    rows.filter((r) => r.state === "none" && o.taught.has(r.code)).forEach((r) => add(row(r, "first", "Taught in class, no score yet. A first look shows where to start.")));

    return { steps, stuck, due, secure: rows.filter((r) => r.state === "secure").length, total: rows.length };
}

/** The class's Path board summary: how many students have a path, are stuck, have rechecks due, have no steps. */
export function boardSummary(paths) {
    const list = [...paths.values()].filter(Boolean);
    return { students: list.length, withSteps: list.filter((p) => p.steps.length).length, stuck: list.filter((p) => p.stuck.length).length, due: list.filter((p) => p.due.length).length, empty: list.filter((p) => !p.steps.length).length };
}

/** What a student is shown of their own path (Dec 16 preview, the Student hub): the steps in order, with no states,
    scores or teacher notes. A step back or a foundation step names the standard it helps (the step right after it,
    which the picker always places there). Paused paths show no steps. */
export function forStudent(path, paused = false) {
    if (paused) return { paused: true, steps: [] };
    const st = (path && path.steps) || [];
    return { paused: false, steps: st.map((s, i) => {
        const o = { k: s.kind, code: s.kind === "floor" ? "" : s.code, name: s.name || "", lv: (s.levels || []).slice() };
        const up = (s.kind === "back" || s.kind === "floor") && st.slice(i + 1).find((x) => x.kind !== "floor" && !String(x.code).startsWith("F:"));
        if (up) o.for = up.code;
        return o;
    }) };
}

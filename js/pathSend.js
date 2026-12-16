/* ==========================================
   Anchor Board — practice paths that reach students (pure: no page, no store, no network; tools/acap/path-send.test.mjs).

   Dec 16, 2026 (Eddie: "Build them", on a branch as a preview). Each period has one document in the teacher's space,
   paths/{period} (js/progressPage.js reads and writes it):
     on     true once the teacher turns on "Send steps to students" for that period (off by default)
     kids   { [roster line]: { pin, skip: [codes], pause } }   the teacher's Pin, Skip and Pause (was this device only)
     cur    { [roster line]: { id, code, std, k, name, lv, for, at } }   the step that is on the student's hub now: a
            one-student Practice assignment (js/acapAssign.js makeDef, only {per, nm}); code is its 6-digit join code
     hist   { [roster line]: [{ k, std, name, at, x }] }   the last few steps, newest last; x = the teacher closed or
            deleted it (never shown to the student)
     lease  { by, until }   which computer is making steps right now, so two open pages never make the same step twice
   And one document the Student hub server reads (functions-hub, the "work" answer), hubPaths/{period}:
     { at, kids: { [the short name the student taps]: { paused, steps: [{ k, code, name, lv, for, c }], done: [...] } } }
   with no states, scores, percentages, teacher notes or the test's name. Only "Send steps to students" writes it.

   Start on its own (Eddie's pick, Dec 14): when a student finishes the step on their hub (Required met, or Max
   problems reached), the next step is made the next time Student Progress is open on any of the teacher's computers.
   A step they just finished is left out for RECENT_DAYS, because its score reaches Student Progress only once the
   Assignments page brings results in.
========================================== */
import { forStudent } from "./pathCore.js?v=2";
import { skillState } from "./assignCore.js?v=49";
import { shortNames } from "./vaultCore.js?v=79";

export const RECENT_DAYS = 3, HIST = 6, MIN_POOL = 4, LEASE_MS = 90e3;
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const KINDS = new Set(["practice", "back", "floor", "recheck", "first"]);

/** The period document, cleaned (a missing or broken one is everything off). */
export function cleanDoc(d) {
    const o = d && typeof d === "object" ? d : {}, obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
    const kids = {}; Object.entries(obj(o.kids)).forEach(([s, k]) => { k = obj(k); kids[s] = { pin: str(k.pin, 40), skip: Array.isArray(k.skip) ? k.skip.map((c) => str(c, 40)).filter(Boolean).slice(0, 60) : [], pause: !!k.pause }; });
    const cur = {}; Object.entries(obj(o.cur)).forEach(([s, c]) => { c = obj(c); if (/^[1-9]\d{5}$/.test(String(c.code || "")) && KINDS.has(c.k)) cur[s] = { id: str(c.id, 40), code: String(c.code), std: str(c.std, 40), k: c.k, name: str(c.name, 200), lv: Array.isArray(c.lv) ? c.lv.filter((l) => [1, 2, 3].includes(l)) : [2], for: str(c.for, 40), at: +c.at || 0 }; });
    const hist = {}; Object.entries(obj(o.hist)).forEach(([s, h]) => { if (Array.isArray(h)) hist[s] = h.filter((x) => x && KINDS.has(x.k)).map((x) => ({ k: x.k, std: str(x.std, 40), name: str(x.name, 200), at: +x.at || 0, x: !!x.x })).slice(-HIST); });
    const lease = o.lease && typeof o.lease === "object" ? { by: str(o.lease.by, 40), until: +o.lease.until || 0 } : null;
    return { on: o.on === true, kids, cur, hist, lease };
}

/** The old this-device prefs (Dec 16 preview: localStorage anchorboard-progress-paths-{period}) as kids, or null. */
export function fromLocal(raw) {
    try { const v = JSON.parse(raw || "null"); return v && v.kids && Object.keys(v.kids).length ? cleanDoc({ kids: v.kids }).kids : null; } catch (e) { return null; }
}

/** Codes this student finished (or the teacher closed) in the last RECENT_DAYS: left out of the next pick. */
export function recentCodes(hist, now = Date.now()) {
    return (hist || []).filter((h) => now - h.at < RECENT_DAYS * 864e5).map((h) => h.std).filter(Boolean);
}

/** Has the student finished this practice? pub: the public doc (asg/{code}); entries: their entries on it, any Chromebook. */
export function practiceFinished(pub, entries) {
    if (!pub || !Array.isArray(pub.skills) || !pub.skills.length) return false;
    return (entries || []).some((e) => {
        const lg = (e && Array.isArray(e.lg) && e.lg) || [];
        return lg.length > 0 && pub.skills.every((sk, k) => skillState(sk, k, lg, pub.opts || {}).done);
    });
}

/** Where the step on the student's hub stands: "open", "done", or "gone" (closed or deleted by the teacher). */
export function curState(cur, index, finished) {
    if (!cur) return null;
    const m = (index || []).find((a) => a && (a.id === cur.id || String(a.code) === cur.code));
    if (!m || m.status !== "open" || m.del || m.arch) return "gone";
    return finished ? "done" : "open";
}

/** The steps a student is shown (and the board lists): the step on their hub first, then the picker's steps after it. */
export function composed(cur, steps, len = 3) {
    if (!cur) return (steps || []).slice(0, len);
    const first = { kind: cur.k, code: cur.std, name: cur.name, levels: cur.lv, sent: cur.code, why: "On their Student hub now." };
    return [first].concat((steps || []).filter((s) => s.code !== cur.std)).slice(0, len);
}

/**
 * What to do for one student this round.
 *   paused: their path is paused. cur: the step on their hub (or null). state: curState(...). steps: picker steps (with
 *   recent codes already skipped). poolOf(step) -> problems (an array).
 * Returns { finish: bool (move cur into the history), drop: bool (cur closed by the teacher), make: { step, pool } or null }.
 */
export function decide({ paused, cur, state, steps, poolOf }) {
    const out = { finish: false, drop: false, make: null };
    if (cur && state === "open") return out;
    if (cur && state === "done") out.finish = true;
    if (cur && state === "gone") out.drop = true;
    if (paused) return out;
    for (const s of steps || []) { const pool = poolOf(s) || []; if (pool.length >= MIN_POOL) { out.make = { step: s, pool }; break; } }
    return out;
}

/** The cur entry for a step once its assignment is saved. next: the picker's step after it (a warm-up names the standard it leads to; never a building block). */
export function curFor(step, saved, next, now = Date.now()) {
    const up = (step.kind === "back" || step.kind === "floor") && next && next.kind !== "floor" && !String(next.code).startsWith("F:") ? next.code : "";
    return { id: saved.id, code: String(saved.code), std: step.code, k: step.kind, name: step.name || "", lv: (step.levels || []).slice(), for: up, at: now };
}

/** A finished (or dropped) step for the history. */
export const histFor = (cur, now = Date.now(), dropped = false) => ({ k: cur.k, std: cur.std, name: cur.name, at: now, x: dropped });

/** One student's part of hubPaths: what they see, with the step on their hub carrying its join code (c). */
export function forHub(cur, steps, paused, hist) {
    if (paused) return { paused: true, steps: [], done: [] };
    const list = composed(cur, steps), kid = forStudent({ steps: list });
    if (cur) { kid.steps[0].c = cur.code; if (cur.for) kid.steps[0].for = cur.for; if (cur.k === "floor") kid.steps[0].code = ""; }
    const done = (hist || []).filter((h) => !h.x).slice(-4).reverse().map((h) => ({ k: h.k, code: h.k === "floor" ? "" : h.std, name: h.name }));
    return { paused: false, steps: kid.steps, done };
}

/** Roster line -> the short name the student taps on the hub (the same list functions-hub core.js rosterNames makes). */
export function hubNames(roster) {
    const lines = (roster || []).filter((x) => typeof x === "string" && x.trim()), list = shortNames(lines);
    return new Map(lines.map((l, i) => [String(l).slice(0, 60), list[i]]));
}

/** May this computer make steps now? (Another open page holds the lease for LEASE_MS.) */
export const leaseFree = (lease, me, now = Date.now()) => !lease || lease.by === me || !(lease.until > now);

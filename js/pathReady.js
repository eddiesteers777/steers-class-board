/* ==========================================
   Anchor Board — My Path, how far along a student is (Dec 22 2026). Pure: no page, no store, no network
   (tools/hub/path-ready.test.mjs).

   Readiness here is the share of the ACAP blueprint's points a student's class work has lit up: a standard that is Secure
   counts in full, one that is Developing counts half (js/readiness.js decides which, from tests, quizzes, bellringers,
   assignments and class games). It is class readiness, never a predicted score, a grade level or a rank, and it is only
   ever set beside the student's own earlier work.

   Scores only go up: what is shown is the best a standard has reached. When the latest work has slipped under that, the
   standard is marked for a refresh instead of being taken away. The teacher's own pages still show the latest.

   Everything about one student is a few short lines, so a period is one small document (teacher/{uid}/hubReady/{period}),
   worked out by the hub server from the class's saved scores (js/pathScores.js, functions-hub/myPath.js), which hands a
   student only their own part: { s, f, w, n }
     s: one digit a standard, in blueprint order: 0 nothing yet, 1 Not Yet, 2 Developing, 3 Secure (the best so far)
     f: the same length, 1 where the latest work has slipped and a refresh would help
     w: how it looked earlier, oldest first: "2026-10-02 0012..." (at most WAS)
     n: the standards to work on next, best first
   With it comes t (one digit a standard: 1 once the class has started it, from the teacher's marks on the Standards page).
========================================== */
import { blueprintFor } from "./readiness.js?v=1";

export const STATES = ["none", "notyet", "developing", "secure"], WORTH = [0, 0, 0.5, 1], WAS = 8, NEXT = 3;
/** What a student reads for each state. */
export const KID_WORD = { none: "Not checked in class yet", notyet: "Just starting", developing: "Getting there", secure: "Secure" };
const SHORT = { PR: "Proportions", NSO: "Number Systems", AF: "Algebra & Functions", DSP: "Data & Probability", GM: "Geometry", NAF: "Numbers, Algebra & Functions" };

/** Every standard on a class's blueprint, in order: ["7.1", ... "7.22"]. */
export function codesOf(cls) { const bp = blueprintFor(cls); if (!bp) return []; const top = Math.max(...bp.cats.map((c) => c.to)); return Array.from({ length: top }, (_, i) => bp.key + "." + (i + 1)); }
const digit = (s, i) => { const d = +String(s || "")[i]; return d >= 0 && d <= 3 ? d : 0; };
export const digitsOf = (cls, stateOf) => codesOf(cls).map((c) => Math.max(0, STATES.indexOf(stateOf(c)))).join("");
/** Points lit, out of the blueprint's: { all: 0-1, cats: { PR: 0-1, ... } }. worth: what each digit counts. */
export function share(cls, s, worth = WORTH) {
    const bp = blueprintFor(cls), cats = {}; let sum = 0; if (!bp) return { all: 0, cats };
    bp.cats.forEach((c) => { const n = c.to - c.from + 1; let k = 0; for (let i = c.from; i <= c.to; i++) k += worth[digit(s, i - 1)] || 0; cats[c.id] = k / n; sum += (k / n) * c.pts; });
    return { all: sum / bp.total, cats };
}
/** The better of two, standard by standard. */
export const better = (a, b) => { const n = Math.max(String(a || "").length, String(b || "").length); let o = ""; for (let i = 0; i < n; i++) o += Math.max(digit(a, i), digit(b, i)); return o; };

/* ---------- the teacher's side: what one student's line is ---------- */
/** snaps: how the student stood on different days, oldest first, the last one today: [{ d: "2026-10-02", s }]. */
export function kidLine(snaps, next = []) {
    const list = (snaps || []).filter((x) => x && x.s); if (!list.length) return null;
    let best = ""; const steps = []; list.forEach((x) => { const b = better(best, x.s); if (b !== best && /[1-3]/.test(b)) steps.push([x.d, b]); best = b; });
    const last = list[list.length - 1].s; let f = ""; for (let i = 0; i < best.length; i++) f += digit(last, i) < digit(best, i) ? 1 : 0;
    // keep the first, the newest, and an even spread between
    const keep = steps.length <= WAS ? steps : Array.from({ length: WAS }, (_, k) => steps[Math.round((k * (steps.length - 1)) / (WAS - 1))]);
    return { s: best, f, w: keep.map(([d, s]) => d + " " + s), n: [...new Set(next)].slice(0, NEXT) };
}
/** The days to look back at: about one a week from the first score to today, at most 30, today always last. */
export function lookDays(first, today) {
    const a = Date.parse(first + "T12:00:00Z"), b = Date.parse(today + "T12:00:00Z"); if (!isFinite(b)) return []; if (!isFinite(a) || a >= b) return [today];
    const wk = Math.max(7, Math.ceil((b - a) / 864e5 / 29)), out = []; for (let t = b; t >= a && out.length < 30; t -= wk * 864e5) out.unshift(new Date(t).toISOString().slice(0, 10));
    if (out[0] > first) out.unshift(first); return out.slice(-30);
}

/* ---------- the student's side ---------- */
const DAY = /^(\d{4}-\d\d-\d\d) ([0-3]{1,60})$/;
/** Days from one ISO day to another. */
const apart = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
/** What the lobby and the islands show. o: { cls, me: { s, f, w, n } or null, t: the class's started standards, lamps: { code: 0-3 }, today } */
export function viewOf(o) {
    const cls = o.cls, bp = blueprintFor(cls); if (!bp) return null;
    const codes = codesOf(cls), me = o.me || {}, s = String(me.s || ""), now = share(cls, s), can = share(cls, codes.map((_, i) => digit(o.t, i)).join(""), [0, 1, 1, 1]), lamps = o.lamps || {};
    const hist = (Array.isArray(me.w) ? me.w : []).map((x) => DAY.exec(String(x))).filter(Boolean).map((m) => ({ d: m[1], s: m[2], v: share(cls, m[2]) }));
    // growth: beside their own work about four weeks ago, or their first scores when there isn't that much yet
    const today = o.today || new Date().toISOString().slice(0, 10), before = hist.filter((h) => apart(h.d, today) >= 26).pop() || hist[0] || null, since = before && apart(before.d, today) >= 3 ? before : null;
    const isles = {}; codes.forEach((c, i) => { isles[c] = { st: STATES[digit(s, i)], lamps: Math.max(0, Math.min(3, Math.floor(+lamps[c] || 0))), fresh: digit(me.f, i) === 1, taught: digit(o.t, i) > 0, per: bp.cats.filter((k) => i + 1 >= k.from && i + 1 <= k.to).map((k) => k.pts / (k.to - k.from + 1))[0] || 0 }; });
    const up = (a, b) => Math.max(0, Math.round(a * 100) - Math.round(b * 100));
    const cats = bp.cats.map((c) => ({ id: c.id, name: c.name, short: SHORT[c.id] || c.name, pts: c.pts, codes: codes.slice(c.from - 1, c.to), share: now.cats[c.id], can: can.cats[c.id], grew: since ? up(now.cats[c.id], since.v.cats[c.id]) : 0 }));
    const v = { cls, total: bp.total, ready: now.all, can: can.all, isles, cats, hist: hist.map((h) => ({ d: h.d, v: h.v.all })), grew: since ? up(now.all, since.v.all) : 0, since: since ? since.d : "", any: /[1-3]/.test(s), lit: Object.values(isles).reduce((n, x) => n + x.lamps, 0) };
    v.next = nextStops(v, me.n); return v;
}
/** Where to go next, best first, with why in a few plain words. A stop with all its lamps lit is done here (it still counts in class). */
export function nextStops(v, picked = []) {
    const out = [], left = (c) => v.isles[c] && v.isles[c].lamps < 3, add = (c, why) => { if (left(c) && !out.some((x) => x.code === c)) out.push({ code: c, why }); };
    const worth = (c) => { const p = v.isles[c].per, n = Math.round(p); return "Worth about " + (p < 1 ? "1" : n) + " of the " + v.total + " ACAP points."; }, by = (l) => l.sort((a, b) => v.isles[b].per - v.isles[a].per), all = Object.keys(v.isles);
    const why = (c) => { const x = v.isles[c]; return x.st === "notyet" ? "A good one to build up. " + worth(c) : x.st === "developing" ? "You're close on this one. " + worth(c) : x.st === "secure" ? "A quick refresh keeps this one strong." : x.taught ? "Your class has started this one. " + worth(c) : "A head start on what's coming. " + worth(c); };
    (picked || []).forEach((c) => v.isles[c] && add(c, why(c)));
    by(all.filter((c) => v.isles[c].st === "notyet" || v.isles[c].st === "developing")).forEach((c) => add(c, why(c)));
    all.filter((c) => v.isles[c].fresh).forEach((c) => add(c, "A quick refresh keeps this one strong."));
    by(all.filter((c) => v.isles[c].st === "none" && v.isles[c].taught)).forEach((c) => add(c, why(c)));
    all.filter((c) => v.isles[c].st === "none").forEach((c) => add(c, why(c)));
    all.forEach((c) => add(c, why(c)));
    return out.slice(0, 5);
}

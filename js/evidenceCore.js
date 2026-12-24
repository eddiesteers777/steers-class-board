/* ==========================================
   Anchor Board — STEM Evidence, score rules (evidence.html, Dec 21, 2026). Pure: no page, no network.
   Eddie: "create something on anchor board to make it easier for me to submit this for my STEM cert".

   Turns two saved Class Data sets into counts for a certificate write-up. Student names are used only to match one
   student's two scores; nothing this file returns holds a name.
   A test with corrections has two scores: the first try, and the grade after corrections (which is what Class Data
   saves). They are kept apart here, so a write-up never calls a corrected grade a test result by accident.
========================================== */
import { matchRoster, shortName, stdIn } from "./progress.js?v=7";

/* ---------- text checks ---------- */
export const hasParens = (t) => /[()]/.test(t || "");
export const toBrackets = (t) => String(t || "").replace(/\(/g, "[").replace(/\)/g, "]");
/** First names from the rosters that appear in the text as whole, capitalised words. */
export function namesIn(text, rosters) {
    const first = new Set(); Object.values(rosters || {}).forEach((l) => (l || []).forEach((n) => { const w = String(n).trim().split(/\s+/)[0]; if (w && w.length > 1) first.add(w); }));
    const words = new Set(String(text || "").match(/\p{Lu}[\p{L}'’-]*/gu) || []);
    [...words].forEach((w) => words.add(w.replace(/['’]s$/, "")));
    return [...first].filter((n) => words.has(n)).sort();
}

/* ---------- scores ---------- */
const OVERALL_FIRST = new Set(["Vault Raid", "Assignment", "Fact Blitz"]);   // these put the overall score in the first column (as js/progress.js)
const num = (v) => v != null && v !== "" && isFinite(v);
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
export const whole = (v) => Math.floor(v * 100 + 0.5 + 1e-6);   // the whole percent the gradebook shows
export const pct1 = (v) => (v == null ? "–" : (Math.round(v * 1000 + 1e-6) / 10).toFixed(1).replace(/\.0$/, "") + "%");
const keyOf = (name, roster) => { const i = matchRoster(name, roster); return i >= 0 ? "#" + i : "~" + shortName(name).toLowerCase(); };

/** One score per student in a Class Data set: Map(key -> 0..1). */
export function scoresOf(imp, roster) {
    const out = new Map();
    ((imp && imp.rows) || []).forEach((row) => {
        const v = (row.v || []).map((x) => (num(x) ? +x : null)); if (!v.some((x) => x != null)) return;
        const k = keyOf(row.s, roster); if (k === "~" || out.has(k)) return;
        out.set(k, OVERALL_FIRST.has(imp.source) && v[0] != null ? v[0] : mean(v.filter((x) => x != null)));
    });
    return out;
}
/** The assignment's own results for one period: first tries, and whether any student's grade includes corrections. */
export function firstTries(def, per, roster) {
    const rows = ((def && def.res && def.res.rows) || []).filter((r) => r && r.per === per && r.s), out = new Map(); let fixed = 0;
    rows.forEach((r) => {
        const v = def.paper && r.b != null ? r.b : r.g; if (!num(v)) return;
        const nm = r.ni >= 0 && roster[r.ni] ? roster[r.ni] : r.nm, k = keyOf(nm, roster); if (out.has(k)) return;
        out.set(k, +v); if (num(r.fx) && +r.fx > +v + 1e-9) fixed++;
    });
    return { map: out, fixed };
}
export function bands(xs) {
    const w = xs.map(whole);
    return { n: xs.length, avg: mean(xs), hi: w.filter((x) => x >= 80).length, mid: w.filter((x) => x >= 60 && x < 80).length, lo: w.filter((x) => x < 60).length };
}
/** Standard codes a set covers, in the class's order. */
export function codesOf(imp, order) {
    const all = new Set(order), got = new Set(); if (!imp) return [];
    if (imp.std) String(imp.std).split(/[,;]\s*/).forEach((c) => { if (all.has(c)) got.add(c); });
    (imp.items || []).forEach((t, i) => { const c = (imp.istd && imp.istd[i]) || stdIn(t, all); if (all.has(c)) got.add(c); });
    return order.filter((c) => got.has(c));
}
/** Two score maps compared: only the students in both, so the two averages are about the same students. */
export function compare(A, B) {
    const keys = [...A.keys()].filter((k) => B.has(k)), a = keys.map((k) => A.get(k)), b = keys.map((k) => B.get(k));
    const d = keys.map((k, i) => b[i] - a[i]);
    return { n: keys.length, a: bands(a), b: bands(b), up: d.filter((x) => x > 1e-3).length, same: d.filter((x) => Math.abs(x) <= 1e-3).length, down: d.filter((x) => x < -1e-3).length, onlyA: A.size - keys.length, onlyB: B.size - keys.length };
}
const day = (iso) => { const t = new Date(String(iso).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
const st = (n) => n + (n === 1 ? " student" : " students");
const line = (name, x) => name + ": " + pct1(x.avg) + " average, " + x.hi + " at 80% or higher, " + x.mid + " from 60% to 79%, " + x.lo + " below 60%.";
/** One saved set in one sentence, with the number of students behind the average. x: { map, meta, fixed, unsure } (first tries) */
export function oneLine(x) {
    const b = bands([...x.map.values()]);
    return line(toBrackets(x.meta.title) + ", " + st(b.n) + (x.unsure ? ", may include corrections" : x.fixed ? ", first try, before corrections" : ""), b);
}
/** Plain sentences for the write-up. No parentheses, no names. p: { per, A, B, metaA, metaB, codesA, codesB, fixedB, fixedA, useFix } */
export function sentences(p) {
    const name = (m) => toBrackets(m.title) + ", " + day(m.date), out = [];
    const kind = (fixed) => (fixed ? (p.useFix ? ", grades after corrections" : ", first try, before corrections") : "");
    if (!p.A && !p.B) return out;
    if (!p.A || !p.B) { const m = p.A ? p.metaA : p.metaB, x = bands([...(p.A || p.B).values()]); return [p.per + " period, " + st(x.n) + ".", line(name(m) + kind(p.A ? p.fixedA : p.fixedB), x)]; }
    const c = compare(p.A, p.B);
    out.push(p.per + " period. " + st(c.n) + " took both.");
    if (!c.n) return out;
    out.push(line(name(p.metaA) + kind(p.fixedA), c.a), line(name(p.metaB) + kind(p.fixedB), c.b));
    out.push(c.up + " of " + c.n + " scored higher on the second one" + (c.same ? ", " + c.same + " scored the same" : "") + (c.down ? ", " + c.down + " scored lower" : "") + ".");
    const only = (x, y) => x.filter((k) => !y.includes(k)), oa = only(p.codesA || [], p.codesB || []), ob = only(p.codesB || [], p.codesA || []);
    out.push("These were two different assessments, so this is not an exact measure of growth." +
        (oa.length ? " Only the first one covered " + oa.join(", ") + "." : "") + (ob.length ? " Only the second one covered " + ob.join(", ") + "." : ""));
    return out;
}

/* ---------- wrong answers and results after a reteach (Phase 2) ----------
   det: a saved game or assignment detail (progress/g_<id>, js/liveRoom.js and js/assignCore.js). Its log keeps every answer as
   "question:result:seconds:steps", result 1 = right the first time, 2 = right after another try, 0 = wrong. Only a student's
   first meeting with a question counts, so everything here is a first try. Questions left blank are not in the log. */
export const isCorrections = (m) => /^test corrections/i.test((m && m.title) || "") || (m && m.kind) === "fix";
function firstLog(det, roster) {
    const out = new Map();
    ((det && det.st) || []).forEach((s) => {
        const k = keyOf(s.s, roster); if (k === "~" || out.has(k)) return; const m = new Map();
        (s.lg || []).forEach((x) => { const [i, r] = String(x).split(":").map(Number); if (det.qs && det.qs[i] && !m.has(i)) m.set(i, r === 1 ? 1 : 0); }); if (m.size) out.set(k, m);
    });
    return out;
}
const stdOfQ = (q, all) => stdIn(q.std || q.c, all);
/** One saved game or assignment as counts: students, first tries by standard (lowest first), and the most missed questions with their wrong answers. */
export function patterns(det, roster, order) {
    const all = new Set(order), log = firstLog(det, roster), by = new Map(), qs = ((det && det.qs) || []).map((q, i) => ({ i, q: String(q.q || ""), a: String(q.a || ""), std: stdOfQ(q, all), n: 0, right: 0, wrong: (q.w || []).filter((w) => w && String(w.y).trim()).map((w) => ({ y: String(w.y), n: +w.n || 0 })) }));
    log.forEach((m, k) => m.forEach((ok, i) => { const q = qs[i], s = q.std || "Other", g = by.get(s) || { std: s, kids: new Set(), qs: new Set(), n: 0, right: 0 }; q.n++; q.right += ok; g.n++; g.right += ok; g.kids.add(k); g.qs.add(i); by.set(s, g); }));
    return { n: log.size, stds: [...by.values()].map((g) => ({ std: g.std, n: g.n, right: g.right, kids: g.kids.size, qs: g.qs.size, pct: g.right / g.n })).sort((a, b) => a.pct - b.pct || b.n - a.n),
        missed: qs.filter((q) => q.n - q.right >= 2 && q.wrong.length).sort((a, b) => (b.n - b.right) - (a.n - a.right) || a.right / a.n - b.right / b.n).slice(0, 6) };
}
/** The same students on the standards picked, before and after. stds: codes; an empty list means every standard both have. */
export function afterReteach(A, B, roster, order, stds) {
    const all = new Set(order), has = (d) => new Set((d.qs || []).map((q) => stdOfQ(q, all)).filter(Boolean)), a = firstLog(A, roster), b = firstLog(B, roster), hb = has(B), shared = order.filter((c) => has(A).has(c) && hb.has(c)), use = stds && stds.length ? shared.filter((c) => stds.includes(c)) : shared;
    const score = (d, m) => { const l = [...m].filter(([i]) => use.includes(stdOfQ(d.qs[i], all))).map(([, ok]) => ok); return l.length ? { v: mean(l), n: l.length } : null; };
    const pairs = [...a.keys()].filter((k) => b.has(k)).map((k) => [score(A, a.get(k)), score(B, b.get(k))]).filter(([x, y]) => x && y), d = pairs.map(([x, y]) => y.v - x.v), sum = (i) => pairs.reduce((n, x) => n + x[i].n, 0);
    return { shared, use, n: pairs.length, a: mean(pairs.map((x) => x[0].v)), b: mean(pairs.map((x) => x[1].v)), qa: sum(0), qb: sum(1), up: d.filter((x) => x > 1e-9).length, same: d.filter((x) => Math.abs(x) <= 1e-9).length, down: d.filter((x) => x < -1e-9).length };
}
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + "…" : t);
export const given = (w) => toBrackets(w.y) + (w.y.length >= 40 ? "…" : "") + ", " + w.n + (w.n === 1 ? " time" : " times");   // saved wrong answers are cut at 40 characters
/** Sentences for the log. missed: the questions the teacher kept. */
export function patternLines(meta, per, P, missed) {
    const out = [per + " period, " + toBrackets(meta.title) + ", " + day(meta.date) + ". " + st(P.n) + ", first tries on the questions they answered."];
    P.stds.filter((s) => s.std !== "Other").forEach((s) => out.push(s.std + ": " + s.right + " of " + s.n + " answers right, " + Math.round(s.pct * 100) + "%, from " + st(s.kids) + "."));
    missed.forEach((q) => out.push("Missed by " + (q.n - q.right) + " of " + q.n + ": " + toBrackets(cut(q.q, 160)) + " Answer: " + toBrackets(q.a) + ". Common wrong answers: " + q.wrong.map(given).join("; ") + "."));
    return out;
}
/** taught: { day, what } once the teacher says the reteach happened, or null. */
export function reteachLines(per, mA, mB, R, taught) {
    const nm = (m) => toBrackets(m.title) + ", " + day(m.date), out = [per + " period. " + st(R.n) + " answered questions on " + R.use.join(", ") + " both times."];
    if (!R.n) return out;
    out.push("Before: " + nm(mA) + ", " + pct1(R.a) + " average on first tries, " + R.qa + " answers in all.");
    out.push(taught ? "I retaught this" + (taught.day ? " on " + day(taught.day) : "") + (taught.what ? ": " + toBrackets(taught.what).trim().replace(/[.\s]+$/, "") : "") + "." : "No reteach is confirmed between these two.");
    out.push("After: " + nm(mB) + ", " + pct1(R.b) + " average on first tries, " + R.qb + " answers in all.");
    out.push(R.up + " of " + R.n + " scored higher the second time" + (R.same ? ", " + R.same + " scored the same" : "") + (R.down ? ", " + R.down + " scored lower" : "") + ".", "The questions were different, so this is not an exact measure of growth.");
    return out;
}

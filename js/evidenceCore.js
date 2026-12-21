/* ==========================================
   Anchor Board — My Evidence rules (evidence.html, Dec 21, 2026). Pure: no page, no network.
   Eddie: "create something on anchor board to make it easier for me to submit this for my STEM cert".

   Turns two saved Class Data sets into counts for a certificate write-up. Student names are used only to match one
   student's two scores; nothing this file returns holds a name.
   A test with corrections has two scores: the first try, and the grade after corrections (which is what Class Data
   saves). They are kept apart here, so a write-up never calls a corrected grade a test result by accident.
========================================== */
import { matchRoster, shortName, stdIn } from "./progress.js?v=6";

/* The boxes. Portal boxes are the ones Eddie listed for the submission page; the form boxes follow the two
   Collecting Evidence forms as he described them. The reflection questions' exact words are not in the site: he pastes
   them from the form (never guessed here). p: a portal box (square brackets or commas, no parentheses). */
const PORTAL = [
    { id: "ctx", label: "Context", p: 1 },
    { id: "ex1", label: "1st example", p: 1, hint: "Start by tying your rating to the rubric wording." },
    { id: "ex2", label: "Additional examples", p: 1 },
    { id: "sug", label: "Suggestions", p: 1 },
    { id: "sug2", label: "Additional suggestions", p: 1 }
];
const REFLECT = [{ id: "r1", label: "Reflection question 1", ask: 1 }, { id: "r2", label: "Reflection question 2", ask: 1 }];
export const INDICATORS = [
    { id: "21", title: "Checking for Understanding", where: "Domain 2, Action 8", portal: PORTAL, form: [
        { id: "before", label: "Before: assessment formats" },
        { id: "during", label: "During: assessment formats" },
        { id: "after", label: "After: assessment formats" }, ...REFLECT] },
    { id: "22", title: "Utilizing Formative Assessment Data", where: "Domain 2, Action 8", portal: PORTAL, form: [
        { id: "desc", label: "The formative assessment" },
        { id: "yesF", label: "Mastery demonstrated: feedback" },
        { id: "yesI", label: "Mastery demonstrated: resulting instruction" },
        { id: "noF", label: "Mastery not demonstrated: feedback" },
        { id: "noI", label: "Mastery not demonstrated: resulting instruction" }, ...REFLECT] }
];
export const LEVELS = ["Role Model", "Proficient", "Gaining Skill", "Novice"];
export const fieldsOf = (ind) => ind.portal.concat(ind.form);

const str = (x, n = 6000) => String(x == null ? "" : x).slice(0, n);
/** A saved document (evidence/n{id}) made safe: known boxes only. */
export function cleanDoc(raw, ind) {
    const d = raw && typeof raw === "object" ? raw : {}, f = {}, q = {}, lv = {};
    fieldsOf(ind).forEach((x) => { f[x.id] = str((d.f || {})[x.id]); if (x.ask) q[x.id] = str((d.q || {})[x.id], 600); });
    LEVELS.forEach((l, i) => { lv[i] = str((d.lv || {})[i], 2000); });
    const s = d.s || {};
    return { v: 1, id: ind.id, f, q, lv, rate: LEVELS.includes(d.rate) ? d.rate : "", who: str(d.who, 120),
        s: { per: str(s.per, 20), a: str(s.a, 80), b: str(s.b, 80), fix: s.fix ? 1 : 0, on: s.on === 0 ? 0 : 1 } };
}
export const filled = (doc, list) => list.filter((x) => doc.f[x.id].trim()).length;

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

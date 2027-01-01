/* ==========================================
   Anchor Board — Magma (district) screeners, beginning of year vs middle of year (pure; tools/acap/screeners.test.mjs).

   The teacher loads one file made from the Magma BOY and MOY screener results. It is saved under
   teacher/{uid}/acap/screeners only (students cannot read the "acap" collection), never in this public repo.

   Per period: class percent at BOY and MOY, class percent per standard at each, and each student's overall
   percent with Magma's follow-up group. Magma gives no per-student scores by standard, so none are kept.
   BOY and MOY are different tests (different lengths and standards): the change is a rough guide, and the page says so.
   Nothing here changes a readiness mark.
========================================== */
import { NAME_OK, NAME_RULE, nameOk, firstOnly } from "./acapPrior.js?v=2";
import { placeRows, ownRecord } from "./fileNames.js?v=1";

export const GROUP_WORD = { challenge: "Challenge", repetition: "Repetition", fundamentals: "Fundamentals" };
export const ROUGH = "BOY and MOY are different tests, so the change is a rough guide, not an exact gain.";
const PERIOD_OK = /^[1-9](st|nd|rd|th)$/;
const CODE_OK = /^(\d{1,2}|Alg I)\.\d{1,2}(\.[A-Z])?$/;
const pctOk = (v) => (v == null ? null : Number.isFinite(+v) && +v >= 0 && +v <= 1 ? Math.round(+v * 10000) / 10000 : undefined);

/** Check and tidy an imported file ({ doc: { periods } } or the doc). Returns { doc, problems }. */
export function cleanScreeners(raw, known) {
    const src = raw && raw.doc ? raw.doc : raw, problems = [], periods = {};
    if (!src || !src.periods || typeof src.periods !== "object") return { doc: null, problems: ["This file has no periods."] };
    Object.entries(src.periods).forEach(([p, x]) => {
        if (!PERIOD_OK.test(p) || !x) { problems.push("Left out a period named “" + String(p).slice(0, 12) + "”."); return; }
        const side = (s) => {
            const o = { overall: pctOk(s && s.overall), tested: Number.isInteger(s && s.tested) ? s.tested : null, std: {} };
            if (o.overall === undefined) o.overall = null;
            Object.entries((s && s.std) || {}).forEach(([c, v]) => { const q = pctOk(v); if (CODE_OK.test(c) && q != null && q !== undefined) o.std[c] = q; });
            return o;
        };
        const seen = new Set(), kids = [];
        (x.kids || []).forEach((k, i) => {
            const nm = String((k && k.nm) || "").trim();
            if (!nameOk(nm, known)) { problems.push(p + " row " + (i + 1) + " left out: " + NAME_RULE); return; }
            if (seen.has(nm) && NAME_OK.test(nm)) { problems.push(nm + " is in " + p + " twice; the first one is kept."); return; }
            const boy = pctOk(k.boy), moy = pctOk(k.moy);
            if (boy === undefined || moy === undefined) { problems.push(nm + " (" + p + ") left out: a score is not between 0 and 1."); return; }
            const r = { nm, boy, moy, group: GROUP_WORD[k.group] ? k.group : null };
            if (k.boyNote) r.boyNote = String(k.boyNote).replace(/[<>]/g, "").slice(0, 120);
            seen.add(nm); kids.push(r);
        });
        periods[p] = { cls: String(x.cls || "").slice(0, 12), boy: side(x.boy), moy: side(x.moy), kids };
    });
    if (!Object.keys(periods).length) return { doc: null, problems: problems.concat(["No usable periods in this file."]) };
    const d = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? v : "");
    return { doc: { title: String(src.title || "Magma screeners").slice(0, 80), boyDate: d(src.boyDate), moyDate: d(src.moyDate), periods }, problems };
}

/**
 * Dec 31: every student in the file under their roster name, as placeDoc in js/acapPrior.js. The class in the file comes first;
 * a student who has changed classes since keeps their row under the file's class, with per saying where they are now.
 */
export function placeScreeners(doc, rosters, picks = {}) {
    const rows = Object.entries(doc.periods).flatMap(([p, x]) => x.kids.map((k) => ({ p, k, nm: k.nm, per: p }))), at = placeRows(rows, rosters, picks), asks = [], off = [], periods = {};
    Object.entries(doc.periods).forEach(([p, x]) => { periods[p] = Object.assign({}, x, { kids: [] }); });
    rows.forEach(({ p, k }, i) => {
        const x = at[i];
        if (x.per) periods[p].kids.push(Object.assign({}, k, { nm: x.nm }, x.per === p ? {} : { per: x.per }));
        else if (x.off) { const nm = firstOnly(k.nm); off.push(nm); periods[p].kids.push(Object.assign({}, k, { nm, off: true })); }
        else if (x.ask) asks.push({ k: i, could: x.ask, label: k.nm + " (" + p + " period, BOY " + pctTxt(k.boy) + ", MOY " + pctTxt(k.moy) + ")" });
    });
    return { doc: Object.assign({}, doc, { periods }), asks, off };
}

/** Percentage points from BOY to MOY (rounded whole percents, as Magma shows them), or null. */
export const change = (boy, moy) => (boy == null || moy == null ? null : Math.round(moy * 100) - Math.round(boy * 100));
export const pctTxt = (v) => (v == null ? "–" : Math.round(v * 100) + "%");
export const ptsTxt = (n) => (n == null ? "" : (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n) + (Math.abs(n) === 1 ? " pt" : " pts"));

/** One period's view: class line, standards (both tests, either test), students sorted by MOY. */
export function periodScreen(doc, per) {
    const x = doc && doc.periods && doc.periods[per]; if (!x) return null;
    const codes = [...new Set(Object.keys(x.moy.std).concat(Object.keys(x.boy.std)))];
    const stds = codes.map((code) => ({ code, boy: code in x.boy.std ? x.boy.std[code] : null, moy: code in x.moy.std ? x.moy.std[code] : null }))
        .map((s) => Object.assign(s, { pts: change(s.boy, s.moy) }));
    const both = stds.filter((s) => s.pts != null);
    const up = both.slice().sort((a, b) => b.pts - a.pts).filter((s) => s.pts > 0).slice(0, 3);
    const down = both.slice().sort((a, b) => a.pts - b.pts).filter((s) => s.pts < 0).slice(0, 3);
    const kids = x.kids.map((k) => Object.assign({}, k, { pts: change(k.boy, k.moy) }))
        .sort((a, b) => (a.moy == null) - (b.moy == null) || (a.moy == null ? 0 : b.moy - a.moy) || a.nm.localeCompare(b.nm));
    const grew = kids.filter((k) => k.pts != null && k.pts > 0).length, fell = kids.filter((k) => k.pts != null && k.pts < 0).length;
    const groups = {}; Object.keys(GROUP_WORD).forEach((g) => { groups[g] = kids.filter((k) => k.group === g).length; });
    return { cls: x.cls, boy: x.boy, moy: x.moy, pts: change(x.boy.overall, x.moy.overall), stds, up, down, kids, grew, fell, groups, missing: kids.filter((k) => k.moy == null).map((k) => k.nm) };
}

/** A student's record: their own class first, then any class (students change classes) while nobody else has that first name. Or null. */
export function kidScreen(doc, nm, per, rosters) {
    const k = ownRecord(Object.entries((doc && doc.periods) || {}).flatMap(([p, x]) => x.kids.map((y) => Object.assign({}, y, { per: y.per || p }))), nm, per, rosters);
    return k ? Object.assign({}, k, { pts: change(k.boy, k.moy) }) : null;
}

/** The line on a student's card. */
export function kidLine(k) {
    if (!k) return "";
    return "Magma screener: BOY " + pctTxt(k.boy) + " → MOY " + pctTxt(k.moy) + (k.pts != null ? " (" + ptsTxt(k.pts) + ")" : "") + (k.group ? " · " + GROUP_WORD[k.group] + " group" : "") + (k.boyNote ? " · " + k.boyNote : "");
}

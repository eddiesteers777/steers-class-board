/* ==========================================
   Anchor Board — first names only (Dec 16, Eddie: "lets just use their first names. if some kids have the same name
   let me know and I ll tell you an alternative for them" ... "For Layla S. put Lay").

   The site saved students as first name + last initial ("Ava R."). This turns every saved name into the first name
   alone ("Ava"), or the name Eddie picked for a student whose first name repeats in a period ("Layla S." -> "Lay").

   Pure functions (tools/firstnames/core.test.mjs). The page that runs it (js/firstNamesRun.js) reads every document,
   passes each through renameDeep, and writes back only what changed, after a backup file is saved.

   A saved name shows up in four shapes, all handled:
     "Ava R."   as written (rosters, lists, entries' nm, accommodations keys "1st|Ava R."), and "Ava R" without the dot
     "ava r."   lower case (keyFor in js/sameName.js: "1st|ava r.")
     "ava r"    normName (js/profileCore.js)
     "ava-r"    kidKey (game profiles, hub paths)
   as a whole string, as a map key, or as one part of a "|" key. Inside longer text (a typed note) only the
   "Ava R." shape is changed, and only where it stands as its own word.
========================================== */

export const normName = (s) => String(s || "").toLowerCase().replace(/[.]/g, "").replace(/\s+/g, " ").trim();
export const kidKey = (nm) => normName(nm).replace(/(?:(?![\u0370-\u{10FFFF}])[^a-z0-9à-ɏ]|[^a-z0-9à-ɏ\p{L}\p{M}\p{N}])+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 40);   // Dec 22: letters of every alphabet count (functions-hub/core.js); Latin names keep the same key
const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();

/** The first name in a saved short name ("Ava R." -> "Ava", "JaMauri H." -> "JaMauri", "Ava" -> "Ava"). */
export function firstOf(nm) { const w = tidy(nm).split(" "); return w.length > 1 && /^\p{Lu}[\p{L}'-]*\.?$/u.test(w[w.length - 1]) && /\.$|^\p{Lu}$/u.test(w[w.length - 1]) ? w.slice(0, -1).join(" ") : tidy(nm); }

/**
 * The plan: { pairs: { per: [[old, new]] } (rosters' order kept), repeats: { per: [new name used twice] },
 * clash: [shapes that two different students share across periods] }. overrides: { "5th|Layla S.": "Lay" }.
 * Nothing should run while repeats or clash has anything in it.
 */
export function planNames(rosters, overrides) {
    const pairs = {}, repeats = {}, shapes = new Map(), clash = new Set();
    Object.entries(rosters || {}).forEach(([per, list]) => {
        const out = (list || []).map((old) => String(old || "")).filter((x) => x.trim()).map((old) => {
            const o = (overrides || {})[per + "|" + old];
            return [old, tidy(o || firstOf(old)).slice(0, 24)];
        });
        pairs[per] = out;
        const seen = new Map(); out.forEach(([, n]) => { const k = normName(n); seen.set(k, (seen.get(k) || 0) + 1); });
        const rep = out.filter(([, n]) => seen.get(normName(n)) > 1).map(([, n]) => n);
        if (rep.length) repeats[per] = [...new Set(rep)];
        out.forEach(([old, n]) => {
            if (old === n) return;
            shapesOf(old).forEach((s) => { const who = per + "|" + old; if (shapes.has(s) && shapes.get(s) !== who) clash.add(s); else shapes.set(s, who); });
        });
    });
    return { pairs, repeats, clash: [...clash] };
}
/** Every shape of an old name, each paired with the same shape of the new one. */
const noDots = (s) => tidy(String(s || "").replace(/[.]/g, ""));
export function shapesOf(old) { return [tidy(old), noDots(old), tidy(old).toLowerCase(), normName(old), kidKey(old)].filter((x, i, a) => x && a.indexOf(x) === i); }
function shapePairs(old, nw) {
    const o = [tidy(old), noDots(old), tidy(old).toLowerCase(), normName(old), kidKey(old)], n = [tidy(nw), noDots(nw), tidy(nw).toLowerCase(), normName(nw), kidKey(nw)];
    const out = new Map(); o.forEach((s, i) => { if (s && !out.has(s)) out.set(s, n[i]); });
    return out;
}

/** The renamer for a plan: { str(s), key(k), deep(v), text(s) } plus .hits (how many changes it made). */
export function makeRenamer(plan) {
    const whole = new Map(), words = [];
    Object.values(plan.pairs || {}).forEach((list) => list.forEach(([old, nw]) => {
        if (old === nw) return;
        shapePairs(old, nw).forEach((to, from) => whole.set(from, to));
        words.push([tidy(old), tidy(nw)]);
    }));
    words.sort((a, b) => b[0].length - a[0].length);   // "Ava Ro." before "Ava R."
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const inText = words.length ? new RegExp("(^|[^\\p{L}\\p{N}])(" + words.map(([o]) => esc(o)).join("|") + ")(?![\\p{L}\\p{N}])", "gu") : null;
    const textTo = new Map(words);
    const R = { hits: 0 };
    R.str = (s) => {
        if (typeof s !== "string" || !s) return s;
        if (whole.has(s)) { R.hits++; return whole.get(s); }
        if (s.includes("|")) {
            const parts = s.split("|"); let ch = false;
            const out = parts.map((p) => (whole.has(p) ? (ch = true, whole.get(p)) : p));
            if (ch) { R.hits++; return out.join("|"); }
        }
        return s;
    };
    R.text = (s) => {
        const a = R.str(s); if (a !== s || !inText || typeof s !== "string") return a;
        let n = 0; const out = s.replace(inText, (m, pre, nm) => { n++; return pre + textTo.get(nm); });
        if (n) R.hits++;
        return out;
    };
    R.deep = (v) => {
        if (Array.isArray(v)) return v.map(R.deep);
        if (v && typeof v === "object") {
            if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) return v;   // Timestamps, bytes: as they are
            const out = {};
            Object.entries(v).forEach(([k, x]) => {
                const nk = R.str(k), nv = R.deep(x);
                if (Object.prototype.hasOwnProperty.call(out, nk)) {   // "Ava R." and "Ava" both there: keep the old name's data, it is the full one
                    if (nk !== k) out[nk] = nv;
                } else out[nk] = nv;
            });
            return out;
        }
        return R.text(v);
    };
    return R;
}

/** A document's data renamed: { data, changed }. */
export function renameDoc(data, renamer) {
    const before = renamer.hits, out = renamer.deep(data);
    return { data: out, changed: renamer.hits !== before };
}

/** Every saved short name still in a value (for the check after the switch): [shape found]. */
export function leftovers(v, plan) {
    const shapes = new Set(); Object.values(plan.pairs || {}).forEach((l) => l.forEach(([o, n]) => { if (o !== n) shapesOf(o).forEach((s) => shapes.add(s)); }));
    const found = new Set();
    const walk = (x) => {
        if (Array.isArray(x)) return x.forEach(walk);
        if (x && typeof x === "object") return Object.entries(x).forEach(([k, y]) => { look(k); walk(y); });
        look(x);
    };
    const look = (s) => { if (typeof s !== "string") return; if (shapes.has(s)) found.add(s); else if (s.includes("|")) s.split("|").forEach((p) => { if (shapes.has(p)) found.add(p); }); };
    walk(v);
    return [...found];
}

/* ==========================================
   Anchor Board — student codes (Dec 11, test audit #1).

   Students pick their name from a list, so a student could tap a classmate's name. On quizzes, tests and test
   corrections the teacher's page sent that classmate's result, notes, send-backs and corrections list to every
   Chromebook that picked the name, and counted its answers in their score. With student codes on:

   - each student has a 4-digit code on a printed card (teacher/{uid}/codes/all: { on, c: { key: "1234" } }; teacher
     only: not under rosters or settings, which a linked TV screen can read);
   - after picking their name, the student types it; it goes in their own entry (asg/{code}/p/{guest}.pin), which
     only they and the teacher can read;
   - the teacher's page counts a Chromebook only when its code matches, or the teacher tapped "It's <name>" for it.
     Anything else is "held": nothing is sent to it and its answers don't count, until the teacher says;
   - the teacher's decisions and wrong tries live in teacher/{uid}/codes/a_{assignment id}:
     { d: { guest: { k: key, v: 1 (it's them) | 0 (not them) } }, b: { guest: { k: key, n: wrong tries, last } } }
   - the student's page learns how it went from asg/{code}/f/{guest}.ck ("ok", "bad", "held", "no").

   The codes are only checked by the teacher's page, so a code never goes anywhere a classmate can read.
========================================== */

export const PATH = "codes/all";
export const decPath = (id) => "codes/a_" + id;
export const MAX_TRIES = 3;
export const CODE_LEN = 4;

/** Quizzes, tests and test corrections (Eddie, Dec 11: not practice). */
export const gated = (def) => !!def && (def.type === "quiz" || def.type === "test" || def.type === "fix");
/** Does this assignment ask for codes? */
export const isOn = (codes, def) => !!(codes && codes.on && gated(def));
/** A student's key for their code: period and short name. */
export const keyFor = (per, name) => String(per || "") + "|" + String(name || "").trim().toLowerCase();
/** What a student typed, tidied (digits only). */
export const clean = (s) => String(s == null ? "" : s).replace(/\D/g, "").slice(0, 8);

/** A new code no one else in this list has. rnd: () => 0..1 (tests pass their own). */
export function newCode(taken, rnd = Math.random) {
    const have = new Set(Object.values(taken || {}));
    for (let t = 0; t < 200; t++) { const c = String(Math.floor(rnd() * 9000) + 1000); if (!have.has(c)) return c; }
    return String(Math.floor(rnd() * 9000) + 1000);
}
/** Give every name on these lists ({ period: [short names] }) a code. Returns the new code map, or null if nothing changed. */
export function fill(c, names, rnd) {
    const out = Object.assign({}, c || {}); let changed = false;
    Object.entries(names || {}).forEach(([per, list]) => (list || []).forEach((n) => { if (!n) return; const k = keyFor(per, n); if (!out[k]) { out[k] = newCode(out, rnd); changed = true; } }));
    return changed ? out : null;
}

/** The name an entry picked (its place on the list, or the name typed under "My name isn't here"). */
export function nameOf(entry, names) {
    const d = (entry && entry.data) || {}, list = (names || {})[d.per] || [];
    return Number.isInteger(+d.ni) && +d.ni >= 0 && +d.ni < list.length && list[+d.ni] ? list[+d.ni] : String(d.nm || "").trim();
}

/**
 * Where one Chromebook's entry stands. codes: the teacher's codes doc; dec: this assignment's decisions doc.
 *   "ok"   its code matches, or the teacher said it's them
 *   "wait" no code typed yet
 *   "bad"  a wrong code (tries left)
 *   "held" too many wrong codes, or a name with no code: the teacher decides
 *   "no"   the teacher said it isn't them
 */
export function stateOf(entry, names, codes, dec) {
    const id = entry && entry.id, d = (entry && entry.data) || {}, key = keyFor(d.per, nameOf(entry, names));
    const said = dec && dec.d && dec.d[id];
    if (said && said.k === key) return said.v ? "ok" : "no";
    const want = codes && codes.c && codes.c[key], pin = clean(d.pin), tries = dec && dec.b && dec.b[id];
    if (tries && tries.k === key && +tries.n >= MAX_TRIES) return "held";
    if (!want) return "held";
    if (!pin) return "wait";
    return pin === want ? "ok" : "bad";
}

/**
 * Split an assignment's entries. Returns { ok: [entries that count], held: [{ entry, st, key, nm }] }.
 * Codes off, or not a quiz / test / corrections: every entry counts. Results from paper or another app ("ext-…")
 * aren't entries here and are never held.
 */
export function split(def, entries, names, codes, dec) {
    if (!isOn(codes, def)) return { ok: entries || [], held: [] };
    const ok = [], held = [];
    (entries || []).forEach((e) => {
        if (String(e.id || "").startsWith("ext-")) { ok.push(e); return; }
        const st = stateOf(e, names, codes, dec);
        if (st === "ok") ok.push(e); else held.push({ entry: e, st, key: keyFor(e.data && e.data.per, nameOf(e, names)), nm: nameOf(e, names) });
    });
    return { ok, held };
}

/** Held Chromebooks worth the teacher's tap: a wrong or missing code with work on it, too many tries, or a name with no code. */
export function needsYou(h) {
    if (!h || h.st === "no") return false;
    if (h.st === "held" || h.st === "bad") return true;
    const d = (h.entry && h.entry.data) || {};
    return (d.lg || []).length > 0 || Object.keys(d.ans || {}).length > 0 || !!d.done;
}

/** A wrong code the teacher's page hasn't counted yet: the new tries record for it, or null. */
export function nextTry(entry, names, dec) {
    const id = entry.id, d = entry.data || {}, key = keyFor(d.per, nameOf(entry, names)), pin = clean(d.pin), was = dec && dec.b && dec.b[id];
    if (!pin) return null;
    if (was && was.k === key && was.last === pin) return null;
    return { k: key, n: (was && was.k === key ? +was.n || 0 : 0) + 1, last: pin };
}

/** What the student's page is told (asg/{code}/f/{guest}.ck); null = nothing to say yet. */
export const ckOf = (st) => (st === "ok" || st === "bad" || st === "held" || st === "no" ? st : null);

/** Plain words for the teacher. */
export function why(h) {
    const d = (h && h.entry && h.entry.data) || {};
    if (h.st === "no") return "you said it isn't them";
    if (h.st === "held") return clean(d.pin) ? MAX_TRIES + " wrong codes" : "no code for this name";
    if (h.st === "bad") return "wrong code";
    return "no code typed";
}

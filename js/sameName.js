/* ==========================================
   Anchor Board — same name, two Chromebooks (Dec 11, test audit #1, Option B; replaces student codes).

   Students pick their name from a list, so a student could tap a classmate's name. On quizzes, tests and test
   corrections the teacher's page sends a name's result, notes, send-backs and corrections list to every Chromebook
   that picked it, and counts its answers. Eddie (Dec 11): no codes to hand out. So:

   - one Chromebook on a name: it counts, as before. Nothing to tap.
   - a second Chromebook picks the same name (same period) on the same assignment: neither counts and nothing is sent
     to either, until the teacher taps "This one is Ben" (Assignments page or Remote). Both keep working; their work saves.
   - the one picked counts; the others are told "This Chromebook isn't Ben S." and can pick their own name
     (their entry changes name; the work on it stays theirs).
   - each Chromebook shows a short tag ("Chromebook K7Q") on the student's screen and the teacher's, to tell them apart.

   Decisions live in teacher/{uid}/codes/a_{assignment id} (teacher only):
     { d: { guest: { k: key, v: 1 (this one) | 0 (not them) } }, c: { guest: what that student's page was last told } }
   The student's page is told through asg/{code}/f/{guest}.ck: "held" (wait for the teacher), "no" (not them), "ok".
   Only a change is written, so an assignment where no one shares a name writes nothing.
   Practice is never checked. Results from paper or another app ("ext-…") are never held.
========================================== */

export const decPath = (id) => "codes/a_" + id;

/** Quizzes, tests and test corrections (Eddie, Dec 11: not practice). */
// Dec 11 (Eddie: "lets just get rid of this feature"): OFF. One Chromebook opening the test inside Schoology and then in
// its own tab counts as two (the browser keeps the two sign-ins apart), so real students were held. Nothing waits now;
// two devices with one name count as one student again, as before Dec 11 (the "2 devices" note on the Students table).
export const ON = false;
export const gated = (def) => ON && !!def && (def.type === "quiz" || def.type === "test" || def.type === "fix");
/** A name's key: period and short name. */
export const keyFor = (per, name) => String(per || "") + "|" + String(name || "").trim().toLowerCase();
/** A short tag for one Chromebook (its guest id), shown to the student and the teacher. */
export const tagOf = (id) => String(id || "").replace(/[^a-z0-9]/gi, "").slice(-3).toUpperCase() || "?";

/** The name an entry picked (its place on the list, or the name typed under "My name isn't here"). */
export function nameOf(entry, names) {
    const d = (entry && entry.data) || {}, list = (names || {})[d.per] || [];
    return Number.isInteger(+d.ni) && +d.ni >= 0 && +d.ni < list.length && list[+d.ni] ? list[+d.ni] : String(d.nm || "").trim();
}
const isExt = (e) => String((e && e.id) || "").startsWith("ext-");

/**
 * Split an assignment's entries. Returns { ok: [entries that count], held: [{ entry, st, key, nm, tag, others }] }.
 *   st "two": shares a name with another Chromebook, the teacher hasn't picked (others: the rest on that name)
 *   st "no":  the teacher said it isn't them
 * Not a quiz, test or corrections: everything counts.
 */
export function split(def, entries, names, dec) {
    const all = entries || [];
    if (!gated(def)) return { ok: all, held: [] };
    const said = (dec && dec.d) || {}, info = new Map(), groups = new Map();
    all.forEach((e) => {
        if (isExt(e)) return;
        const nm = nameOf(e, names); if (!nm) return;
        const key = keyFor(e.data && e.data.per, nm), s = said[e.id], v = s && s.k === key ? (s.v ? 1 : 0) : null;
        info.set(e.id, { key, nm, v });
        if (v !== 0) { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(e); }
    });
    const ok = [], held = [];
    all.forEach((e) => {
        const i = info.get(e.id);
        if (!i) { ok.push(e); return; }
        const h = { entry: e, key: i.key, nm: i.nm, tag: tagOf(e.id) };
        if (i.v === 0) { held.push(Object.assign(h, { st: "no", others: [] })); return; }
        const g = groups.get(i.key) || [];
        if (g.length <= 1 || i.v === 1) { ok.push(e); return; }
        held.push(Object.assign(h, { st: "two", others: g.filter((x) => x.id !== e.id) }));
    });
    return { ok, held };
}

/**
 * Names waiting for the teacher on one assignment: [{ key, nm, devs: [{ entry, tag, n (answered), done, at, picked }] }].
 * picked: the teacher already said this one is them (a new Chromebook joined after).
 */
export function waitingNames(def, entries, names, dec) {
    const sp = split(def, entries, names, dec), out = new Map();
    sp.held.filter((h) => h.st === "two").forEach((h) => {
        if (!out.has(h.key)) out.set(h.key, { key: h.key, nm: h.nm, devs: [] });
        const w = out.get(h.key);
        const these = new Set([h.entry].concat(h.others).map((e) => e.id));
        (entries || []).filter((e) => these.has(e.id)).forEach((e) => { if (w.devs.some((x) => x.entry.id === e.id)) return;
            const d = e.data || {}, s = dec && dec.d && dec.d[e.id];
            w.devs.push({ entry: e, tag: tagOf(e.id), n: Object.keys(d.ans || {}).length, done: !!d.done, at: +d.at || 0, picked: !!(s && s.k === h.key && s.v) }); });
    });
    return [...out.values()].map((w) => Object.assign(w, { devs: w.devs.sort((a, b) => a.at - b.at) }));
}

/** The decision writes for "This one is <name>": this Chromebook is them, every other one on that name isn't.
    id null: "Both are <name>" (the same student switched Chromebooks): every one counts, and their work joins up. */
export function pickWrites(w, id) {
    const d = {};
    w.devs.forEach((x) => { d[x.entry.id] = { k: w.key, v: id == null || x.entry.id === id ? 1 : 0 }; });
    return d;
}

/** What each student's page should be told that it wasn't yet: [{ id, ck }]. Not told before counts as "ok". */
export function tells(def, entries, names, dec) {
    if (!gated(def)) return [];
    const sp = split(def, entries, names, dec), was = (dec && dec.c) || {}, out = [];
    const put = (e, ck) => { if (isExt(e)) return; if ((was[e.id] || "ok") !== ck) out.push({ id: e.id, ck }); };
    sp.ok.forEach((e) => put(e, "ok"));
    sp.held.forEach((h) => put(h.entry, h.st === "no" ? "no" : "held"));
    return out;
}

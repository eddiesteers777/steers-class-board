/* ==========================================
   Focal — private weeks.
   A week Claude writes (or the Week Builder saves) lives in the teacher's private data at
   teacher/{uid}/weekfiles/<id> as { json, at }. Once it is approved on the Week Review page its id is
   listed in weekfiles/index ({ weeks: [{ id, label, dates, monday, approved, at }] }), and every
   signed-in page that shows weeks (board, Remote, Planner, Library, Home, Week Builder) adds it to the
   published weeks from data/weeks.js. Nothing goes into the public code, so answers stay private.
   The guest (sub) page cannot read private data and still shows published weeks only.
========================================== */

/** The school-week label and id for a Monday: ids follow the site's pattern (week6 in the 2nd nine weeks, q3w2 in the 3rd). */
export function weekIdFor(n, nineWeeks) { return nineWeeks === 2 ? "week" + n : "q" + nineWeeks + "w" + n; }

const okWeek = (w) => w && typeof w === "object" && typeof w.id === "string" && w.classes && typeof w.classes === "object"
    && Object.values(w.classes).every((c) => c && Array.isArray(c.days) && c.days.length === 5);

/** Merge published weeks with private ones; a private week never replaces a published week of the same id. Oldest first. */
export function mergeWeeks(base, extra) {
    const out = base.slice();
    extra.forEach((w) => { if (okWeek(w) && !out.some((b) => b.id === w.id)) out.push(w); });
    return out.sort((a, b) => String(a.monday || "").localeCompare(String(b.monday || "")));
}

/* Dec 7 (simulation): Home, the board and the Remote first drew with only the published weeks (newest: Week 5, Nov 16),
   then flipped to this week a moment later when the approved weeks arrived from the database, and a page that saved in
   that moment could save Week 5. Now each signed-in page keeps a device copy of the recent approved weeks and starts
   from it; the database still wins as soon as it answers (an edited week replaces the copy, an unapproved one goes). */
const COPY = "anchorboard-weeks-copy", COPY_DAYS = 28, COPY_MAX = 3, COPY_BYTES = 1500000;   // room left for the board's own copies
const uidOf = (store) => { try { return (store && store.rooms && typeof store.rooms.uid === "function" && store.rooms.uid()) || ""; } catch (e) { return ""; } };
function readCopy() { try { const c = JSON.parse(localStorage.getItem(COPY) || "null"); return c && Array.isArray(c.weeks) ? c : null; } catch (e) { return null; } }
function writeCopy(uid, weeks) {
    const from = new Date(Date.now() - COPY_DAYS * 86400000).toISOString().slice(0, 10);
    const keep = weeks.filter((w) => w && w._private && w.monday && w.monday >= from).slice(-COPY_MAX).map((w) => { const o = Object.assign({}, w); delete o._private; return o; });
    try { const t = JSON.stringify({ uid, at: Date.now(), weeks: keep }); if (t.length > COPY_BYTES) localStorage.removeItem(COPY); else localStorage.setItem(COPY, t); } catch (e) { /* full or private window: pages load as before */ }
}
/** The published weeks plus this device's copy of the recent approved weeks (uid: only that teacher's copy; none: the last one saved here). */
export function savedWeeks(base, uid) {
    const c = readCopy(); if (!c || (uid && c.uid !== uid)) return base.slice();
    return mergeWeeks(base, c.weeks.map((w) => Object.assign({}, w, { _private: true, _copy: true })));
}

/**
 * Watch the approved private weeks. onChange(list) gets the published weeks plus every approved private
 * week that has loaded, oldest first, each time that changes. Returns stop(); failures leave the published list.
 * Nov 29: a week that leaves the approved list stops being watched (it used to be watched until the page closed).
 */
export function watchPrivateWeeks(store, base, onChange) {
    const loaded = {}, watching = new Map(), uid = uidOf(store); let ids = [], last = "", indexIn = false, saved = "";
    // The device copy stands in for a week until the database answers for it (Dec 7).
    const seed = {}; if (uid) { const c = readCopy(); if (c && c.uid === uid) c.weeks.forEach((w) => { if (okWeek(w)) seed[w.id] = Object.assign({}, w, { _private: true, _copy: true }); }); }
    const emit = () => {
        const extra = indexIn ? ids.map((id) => (id in loaded ? loaded[id] : seed[id])).filter(Boolean) : Object.values(seed);
        const list = mergeWeeks(base, extra);
        const key = list.map((w) => w.id + "@" + (w._at || "")).join(",");
        if (key !== last) { last = key; onChange(list); }
        // Every approved week answered: keep the recent ones on this device for the next page load.
        if (uid && indexIn && ids.every((id) => id in loaded) && key !== saved) { saved = key; writeCopy(uid, list); }
    };
    const stopIndex = store.watch("weekfiles/index", (snap) => {
        if (snap.pending) return;
        const weeks = (snap.exists && snap.data && Array.isArray(snap.data.weeks)) ? snap.data.weeks : [];
        ids = weeks.filter((x) => x && x.approved && typeof x.id === "string").map((x) => x.id);
        indexIn = true;
        [...watching.keys()].forEach((id) => { if (!ids.includes(id)) { const un = watching.get(id); watching.delete(id); delete loaded[id]; if (typeof un === "function") un(); } });
        ids.forEach((id) => {
            if (watching.has(id)) return;
            watching.set(id, store.watch("weekfiles/" + id, (s) => {
                if (s.pending) return; let w = null;
                try { w = s.exists && s.data && s.data.json ? JSON.parse(s.data.json) : null; } catch (e) { w = null; }
                loaded[id] = okWeek(w) ? Object.assign(w, { _at: (s.data && s.data.at) || 0, _private: true }) : null;
                emit();
            }, () => { loaded[id] = null; emit(); }));
        });
        emit();
    }, () => {});
    if (Object.keys(seed).length) emit();   // draw from the device copy at once
    return () => { if (typeof stopIndex === "function") stopIndex(); watching.forEach((un) => { if (typeof un === "function") un(); }); watching.clear(); };
}

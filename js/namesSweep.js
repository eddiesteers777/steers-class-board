/* ==========================================
   Anchor Board — names leave closed codes (Dec 16, Eddie: student data safety).

   Assignments (asg/{code}), Fact Blitz checks (flu/{code}) and paper scans (scan/{code}) each have a public doc that
   any device with the 6-digit code can read. From Dec 16 a code's name list is on that doc only while it is open
   (js/assignCore.js namesWhile, js/fluencyKeep.js, js/scanCollect.js). Codes closed before that still carry their
   names, so this takes them off once: for every closed code in the teacher's own lists, read its public doc and, if
   any name is still there, write the same periods back with empty lists. Open codes are not touched.

   Runs from the Assignments page, signed in, never in ?demo. When it finishes it writes
   teacher/{uid}/settings/privacy { namesSwept: 1, at, n } and never runs again on any device.
   It only ever empties name lists; it never opens, closes or deletes anything.
========================================== */

const LISTS = [["asg", "asg/index"], ["flu", "flu/index"], ["scan", "work/scans"]];
export const SWEEP_V = 1;

/** Every closed code in the teacher's lists: [{ kind, code }]. index: { asg: [...], flu: [...], scan: [...] } */
export function closedCodes(index) {
    const out = [], seen = new Set();
    LISTS.forEach(([kind]) => (index[kind] || []).forEach((x) => {
        const code = String((x && x.code) || "");
        if (!/^[1-9]\d{5}$/.test(code) || (x && x.status) === "open" || (x && x.status) === "draft") return;
        if (seen.has(kind + code)) return; seen.add(kind + code); out.push({ kind, code });
    }));
    return out;
}
/** The names to write back, or null when the doc already holds none (or is still open). */
export function emptied(doc) {
    if (!doc || doc.status === "open") return null;
    const names = doc.names || {};
    if (!Object.values(names).some((l) => Array.isArray(l) && l.some(Boolean))) return null;
    return Object.fromEntries(Object.keys(names).map((p) => [p, []]));
}

/** rooms: the page's store.rooms (get, save with merge). Resolves the number of public docs cleaned, or -1 if it already ran. */
export async function sweepOnce(rooms) {
    const uid = rooms.uid(); if (!uid) return -1;
    const base = "teacher/" + uid + "/";
    const flag = await rooms.get(base + "settings/privacy").catch(() => null);
    if (flag && +flag.namesSwept >= SWEEP_V) return -1;
    const index = {};
    for (const [kind, path] of LISTS) { const d = await rooms.get(base + path).catch(() => null); index[kind] = (d && d.list) || []; }
    let n = 0;
    for (const { kind, code } of closedCodes(index)) {
        let doc = null; try { doc = await rooms.get(kind + "/" + code); } catch (e) { continue; }   // gone, or not this teacher's
        if (!doc || doc.owner !== uid) continue;
        const names = emptied(doc); if (!names) continue;
        try { await rooms.save(kind + "/" + code, { names }, true); n++; } catch (e) { /* try again next visit: no flag written */ return n; }
    }
    await rooms.save(base + "settings/privacy", { namesSwept: SWEEP_V, at: Date.now(), n }, true);
    return n;
}

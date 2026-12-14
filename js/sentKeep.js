/* Dec 14 (Eddie: the free database's 20,000 saves a day ran out before noon). The Assignments page kept what it had
   already sent (each student's results, their corrections list, the notes that carry corrections to a second
   Chromebook, the Student Progress copies) only in memory, so each time the page opened it sent all of it again: about
   200 saves per open with 11 assignments open, with nothing new. Now a short fingerprint of each is kept in
   teacher/{uid}/asg/sent_{id} (one small doc per assignment), read once when the page first works on that assignment,
   and only what changed is sent. A missing or unreadable record only means everything is sent once, the way it was.
   Nothing here reads or changes a score. */

/** A short fingerprint of a text (53 bits, base 36). Two different results sharing one by chance: about 1 in 9 quadrillion. */
export function hash(s) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const t = String(s);
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/** The same for a document, leaving out its own time stamp (at), which changes on every save. */
export const docHash = (o) => hash(JSON.stringify(Object.assign({}, o, { at: 0 })));

/** rel: results shown automatically, man: results released by hand, fix: corrections lists handed out with a test,
    priv: button-made corrections' own docs, cy: notes for a second Chromebook, doc: the Student Progress copies. */
export const KINDS = ["rel", "man", "fix", "priv", "cy", "doc"];
export const MAX = 3000;   // per kind; a class of 30 on two Chromebooks each is about 60

/** The record as Maps (key -> fingerprint) and the last Student Progress signature. Anything malformed is left out. */
export function read(doc) {
    const out = { sig: "", sat: 0 }; KINDS.forEach((k) => { out[k] = new Map(); });
    if (!doc || typeof doc !== "object") return out;
    KINDS.forEach((k) => {
        const m = doc[k]; if (!m || typeof m !== "object" || Array.isArray(m)) return;
        Object.entries(m).forEach(([key, v]) => { if (key && typeof v === "string" && v) out[k].set(key, v); });
    });
    if (typeof doc.sig === "string") out.sig = doc.sig;
    if (Number.isFinite(+doc.sat) && +doc.sat > 0) out.sat = +doc.sat;   // when Student Progress was last sent
    return out;
}
/** The record to save: each kind's Map as a plain object (the last MAX keys), the signature and when it was sent. */
export function write(maps, sig, sat) {
    const o = { v: 1, at: Date.now(), sig: typeof sig === "string" ? sig : "", sat: Number.isFinite(+sat) && +sat > 0 ? +sat : 0 };
    KINDS.forEach((k) => {
        const m = maps && maps[k] instanceof Map ? maps[k] : new Map();
        o[k] = Object.fromEntries([...m.entries()].filter(([key, v]) => key && typeof v === "string" && v).slice(-MAX));
    });
    return o;
}
/** Adds what the record holds to a Map, keeping whatever this page has sent since it opened (that is newer). */
export function seed(into, from) { from.forEach((v, k) => { if (!into.has(k)) into.set(k, v); }); return into; }
/** A list compared by its items' ids, not their order (the page moves an updated item to the end of the list). */
export const sameList = (a, b) => {
    const canon = (l) => JSON.stringify((Array.isArray(l) ? l : []).filter(Boolean).slice().sort((x, y) => String(x.id).localeCompare(String(y.id))));
    return canon(a) === canon(b);
};

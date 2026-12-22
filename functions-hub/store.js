/* ==========================================
   Anchor Board — Student hub server: the database as hub.js sees it (Dec 17: moved out of index.js so the emulator
   test, tools/assign/fixserver-e2e.mjs, runs the server with exactly this code).
   store: { get(path), set(path, data), merge(path, data), del(path), query(collection, [[field, value]...]),
            tx(path, fn(current) => ({ data, out })),   data null = leave the document as it is
            many(fn({ get, query, set, del })) }   several documents, all or nothing (Dec 22); every read before the first write
========================================== */

/* Dec 21 (bug check): the database can't hold a list straight inside a list, and refuses the whole save. The class
   boss's hits (feed, won) and the tokens' history (tk.h) are lists of small lists, so none of them ever saved on the
   live server; the tests missed it because their pretend store took anything. pack turns each inner list into
   { "~": [...] } on the way in and unpack turns it back on the way out, so the rules in core.js stay as they are.
   js/bossCore.js reads the boss document straight from the database and knows this shape too. */
export function pack(v, inList = false) {
    if (Array.isArray(v)) { const a = v.map((x) => pack(x, true)); return inList ? { "~": a } : a; }
    return plain(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, pack(x)])) : v;
}
export function unpack(v) {
    if (Array.isArray(v)) return v.map(unpack);
    if (!plain(v)) return v;
    const k = Object.keys(v); if (k.length === 1 && k[0] === "~" && Array.isArray(v["~"])) return v["~"].map(unpack);
    return Object.fromEntries(k.map((x) => [x, unpack(v[x])]));
}
const plain = (v) => !!v && typeof v === "object" && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);   // not a Timestamp, a Date or a reference

export function makeStore(db) {
    /* Dec 21: a whole class finishes the class game in the same second and every save goes into the period's one document.
       Saves to the same document take turns here instead of all starting at once and redoing each other's work. */
    const line = new Map();
    const inTurn = (p, fn) => {
        const run = (line.get(p) || Promise.resolve()).then(fn, fn), done = run.catch(() => {});
        line.set(p, done); done.then(() => { if (line.get(p) === done) line.delete(p); });
        return run;
    };
    return {
        async get(p) { const s = await db.doc(p).get(); return s.exists ? unpack(s.data()) : null; },
        set: (p, d) => db.doc(p).set(pack(d)),
        merge: (p, d) => db.doc(p).set(pack(d), { merge: true }),
        del: (p) => db.doc(p).delete(),
        async query(c, filters) {
            let q = db.collection(c); filters.forEach(([f, v]) => { q = q.where(f, "==", v); });
            return (await q.limit(200).get()).docs.map((x) => ({ id: x.id, data: unpack(x.data()) }));
        },
        tx: (p, fn) => inTurn(p, () => db.runTransaction(async (t) => {
            const ref = db.doc(p), s = await t.get(ref), { data, out } = fn(s.exists ? unpack(s.data()) : null);
            if (data) t.set(ref, pack(data));
            return out;
        }, { maxAttempts: 12 })),
        many: (fn) => db.runTransaction((t) => fn({
            async get(p) { const s = await t.get(db.doc(p)); return s.exists ? unpack(s.data()) : null; },
            async query(c, filters) { let q = db.collection(c); filters.forEach(([f, v]) => { q = q.where(f, "==", v); }); return (await t.get(q.limit(200))).docs.map((x) => ({ id: x.id, data: unpack(x.data()) })); },
            set: (p, d) => { t.set(db.doc(p), pack(d)); },
            del: (p) => { t.delete(db.doc(p)); },
        }), { maxAttempts: 12 }),
    };
}

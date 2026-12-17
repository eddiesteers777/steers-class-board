/* ==========================================
   Anchor Board — Student hub server: the database as hub.js sees it (Dec 17: moved out of index.js so the emulator
   test, tools/assign/fixserver-e2e.mjs, runs the server with exactly this code).
   store: { get(path), set(path, data), merge(path, data), del(path), query(collection, [[field, value]...]),
            tx(path, fn(current) => ({ data, out })) }   data null = leave the document as it is
========================================== */
export function makeStore(db) {
    return {
        async get(p) { const s = await db.doc(p).get(); return s.exists ? s.data() : null; },
        set: (p, d) => db.doc(p).set(d),
        merge: (p, d) => db.doc(p).set(d, { merge: true }),
        del: (p) => db.doc(p).delete(),
        async query(c, filters) {
            let q = db.collection(c); filters.forEach(([f, v]) => { q = q.where(f, "==", v); });
            return (await q.limit(200).get()).docs.map((x) => ({ id: x.id, data: x.data() }));
        },
        tx: (p, fn) => db.runTransaction(async (t) => {
            const ref = db.doc(p), s = await t.get(ref), { data, out } = fn(s.exists ? s.data() : null);
            if (data) t.set(ref, data);
            return out;
        }),
    };
}

/* ==========================================
   Anchor Board — the Art Studio: this device's Gallery (Dec 27 2026).
   Paintings are kept in this browser only (IndexedDB), under the class and first name, and nowhere else.
   The newest 12 are kept. If the browser won't let us (private window, full disk), painting still works.
========================================== */
export const KEEP = 12;
export const whoKey = (cls, nm) => String(cls || "") + "|" + String(nm || "guest");
let opening = null;
function db() {
    return opening || (opening = new Promise((done, fail) => {
        const q = indexedDB.open("anchor-art", 1);
        q.onupgradeneeded = () => q.result.createObjectStore("paintings", { keyPath: "id" }).createIndex("who", "who");
        q.onsuccess = () => done(q.result); q.onerror = () => fail(q.error);
    }).catch((e) => { opening = null; throw e; }));
}
const run = async (mode, fn) => {
    const d = await db();
    return new Promise((done, fail) => { const t = d.transaction("paintings", mode), q = fn(t.objectStore("paintings")); t.oncomplete = () => done(q && q.result); t.onerror = t.onabort = () => fail(t.error); });
};
/** Newest first. */
export const list = async (who) => (await run("readonly", (s) => s.index("who").getAll(who)) || []).sort((a, b) => b.updated - a.updated);
export const remove = (id) => run("readwrite", (s) => s.delete(id));
export async function save(rec) {
    await run("readwrite", (s) => s.put(rec));
    for (const old of (await list(rec.who)).slice(KEEP)) await remove(old.id);
}

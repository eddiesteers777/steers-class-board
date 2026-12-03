/* ==========================================
   Anchor Board — frozen screens, kept on this computer only (Dec 2, 2026).

   A frozen screen is a picture of the board taken the moment the teacher pressed Freeze: the page's
   own HTML (no code), plus each drawing canvas as an image. It lives in this browser's own storage
   (IndexedDB "anchorboard-frozen"), never in Firestore, so showing one costs no database reads and
   holds no connection. Signing out deletes them all (js/auth.js), because a frozen seating chart or
   name picker can hold first names.

   Nothing here imports Firebase: freeze.html loads this file and nothing that talks to the database.
========================================== */
const DB = "anchorboard-frozen", STORE = "shots", KEEP = 12;

function open() {
    return new Promise((resolve, reject) => {
        let rq;
        try { rq = indexedDB.open(DB, 1); } catch (e) { reject(e); return; }
        rq.onupgradeneeded = () => { const db = rq.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" }); };
        rq.onsuccess = () => resolve(rq.result);
        rq.onerror = () => reject(rq.error);
        rq.onblocked = () => reject(new Error("blocked"));
    });
}
async function run(mode, fn) {
    const db = await open();
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE, mode), st = tx.objectStore(STORE);
            let out; const r = fn(st); if (r) r.onsuccess = () => { out = r.result; };
            tx.oncomplete = () => resolve(out); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error || new Error("aborted"));
        });
    } finally { db.close(); }
}

/** Every frozen screen, newest first, without the heavy parts (for the shelf). */
export async function listShots() {
    const all = (await run("readonly", (st) => st.getAll())) || [];
    return all.sort((a, b) => b.at - a.at);
}
export const getShot = (id) => run("readonly", (st) => st.get(id));
export const deleteShot = (id) => run("readwrite", (st) => st.delete(id));

/** Save a new frozen screen and keep only the newest few, so the browser's storage never fills up. */
export async function saveShot(shot) {
    await run("readwrite", (st) => st.put(shot));
    try {
        const all = await listShots();
        for (const old of all.slice(KEEP)) await deleteShot(old.id);
    } catch (e) { /* the new one is saved; trimming can wait */ }
    return shot.id;
}

/** Sign-out: forget every frozen screen on this computer. */
export function clearShots() { try { indexedDB.deleteDatabase(DB); } catch (e) { /* storage off */ } }

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

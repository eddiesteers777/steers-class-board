/* ==========================================
   Anchor Board — live Vault Raid rooms in the Realtime Database (Dec 1, 2026).
   Eddie: "I believe the limit was hit from the vault raid game. how do I avoid this from happening every time we play?"
   The free Firestore plan counts every read (50,000 a day), and a game costs about 2 reads for every answer: the
   Remote reads it and the student's Chromebook reads the result. The Realtime Database's free plan counts no reads
   (it limits 100 devices connected at once and 10 GB downloaded a month instead), so the live rooms move here.
   The teacher's own data (games/room, sets, results, profiles) stays in Firestore.

   Same calls as boardStore's `rooms` (watch, watchAll, get, save, many, clear, del), so liveRoom.js uses either one.
   Paths are the same strings ("rooms/123456", "rooms/123456/p/<student>"); anything not under rooms/ goes to Firestore.
   Stored as:
     rooms/{code}/d          { j: the room document as JSON, owner, status, at }   only the teacher writes it
     rooms/{code}/s/{who}    { j: what the Remote sends that student, as JSON }     only the teacher writes it
     rooms/{code}/p/{who}    the student's own entry, field by field (the rules check each field), merged on write
     rooms/{code}/v          { j: the board's scoreboard as JSON }   Live Arena (js/arenaLive.js): any signed-in screen may read it
     rooms/{code}/roster/{who}  the name the Remote accepted (Dec 18, the class waiting room, js/buddyLobby.js)   only the teacher writes it
     rooms/{code}/l/{who}    where that student's character stands in the waiting room   the student writes it (js/play.js)
   database.rules.json has the rules. Nothing here runs unless firebaseConfig has a databaseURL and a test write works.
========================================== */
import { app } from "./firebase.js";
import { firebaseConfig } from "./firebaseConfig.js?v=3";

const SDK = "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";
const emuOn = () => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !!sessionStorage.getItem("anchorboard-emu"); } catch (e) { return false; } };
/** The database's address: firebaseConfig.databaseURL once it is made in the Firebase console (none yet means Firestore as before). */
const DB_URL = () => firebaseConfig.databaseURL || (emuOn() ? "https://steers-class-board-default-rtdb.firebaseio.com" : "");
let R = null, rdb = null, loading = null;
/** The Realtime Database, loaded the first time a game needs it. Null when this site has none. */
export function rtdb() {
    if (!DB_URL()) return Promise.resolve(null);
    if (!loading) loading = import(SDK).then((m) => {
        R = m; rdb = m.getDatabase(app, DB_URL());
        if (emuOn()) m.connectDatabaseEmulator(rdb, "127.0.0.1", 9000);
        return rdb;
    }, () => null);
    return loading;
}

const parts = (path) => String(path).split("/");
const isRoom = (path) => /^rooms\/[^/]+(\/(p|s|roster)(\/[^/]+)?|\/v)?$/.test(String(path));
/** "rooms/C" is the room document at rooms/C/d; collections and entries keep their path. */
export const rtPath = (path) => { const p = parts(path); return p.length === 2 ? path + "/d" : path; };
/** What the database holds for a document, from the page's data. */
export function encode(path, data, uid) {
    const p = parts(path);
    if (p.length === 2) return { j: JSON.stringify(data), owner: data.owner || uid || "", status: String(data.status || ""), at: Date.now() };
    if (p[2] === "s" || p[2] === "v") return { j: JSON.stringify(data) };
    if (p[2] === "roster") return String(data || "").slice(0, 24);   // Dec 18: the waiting room's list of names (only the Remote writes it)
    return Object.assign({}, data);   // a student entry, field by field
}
/** The page's data from what the database holds. */
export function decode(path, v) {
    if (v == null) return null;
    const p = parts(path);
    if (p.length === 2 || p[2] === "s" || p[2] === "v") { try { return JSON.parse(v.j); } catch (e) { return null; } }
    return v;
}
const timeout = (ms, what) => new Promise((_, no) => setTimeout(() => no(Object.assign(new Error(what + " took too long"), { code: "unavailable" })), ms));

/**
 * The rooms adapter: rooms/ paths in the Realtime Database, the rest (the teacher's own documents) in Firestore.
 * fs: boardStore's rooms (Firestore). Call ready() first; it resolves false when the Realtime Database can't be used.
 */
export function makeRoomsRt(fs) {
    const api = {
        uid: () => fs.uid(),
        /** True when this teacher can open a room here (a test write to rooms/_probe/<uid>, which the rules allow hosts). */
        async ready() {
            const d = await rtdb(); if (!d) return false;
            try { await Promise.race([R.set(R.ref(d, "probe/" + fs.uid()), Date.now()), timeout(5000, "The live game database")]); return true; }
            catch (e) { return false; }
        },
        watch(path, next, error = () => {}) {
            if (!isRoom(path)) return fs.watch(path, next, error);
            let un = null, stopped = false;
            rtdb().then((d) => { if (stopped || !d) return; un = R.onValue(R.ref(d, rtPath(path)), (s) => { const v = decode(path, s.val()); next({ exists: v != null, data: v, pending: false, fromCache: false }); }, (e) => error(e)); });
            return () => { stopped = true; if (un) un(); };
        },
        /** Every entry in rooms/C/p (or /s): next([{ id, data }], changedIds), bundled per tick. Child events only, so an
            answer sends that one entry, not the whole class's work pads again. */
        watchAll(path, next, error = () => {}) {
            if (!isRoom(path)) return fs.watchAll(path, next, error);
            const all = new Map(), changed = new Set(); let unsubs = [], stopped = false, queued = false;
            const flushSoon = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (stopped) return; const ids = [...changed]; changed.clear(); next([...all.entries()].map(([id, data]) => ({ id, data })), ids); }); };
            rtdb().then((d) => {
                if (stopped || !d) return;
                const r = R.ref(d, path), put = (s) => { all.set(s.key, decode(path + "/" + s.key, s.val())); changed.add(s.key); flushSoon(); };
                unsubs = [R.onChildAdded(r, put, (e) => error(e)), R.onChildChanged(r, put, () => {}), R.onChildRemoved(r, (s) => { all.delete(s.key); changed.add(s.key); flushSoon(); }, () => {})];
            });
            return () => { stopped = true; unsubs.forEach((u) => u()); unsubs = []; };
        },
        async get(path) {
            if (!isRoom(path)) return fs.get(path);
            const d = await rtdb(); const s = await R.get(R.ref(d, rtPath(path)));
            return decode(path, s.val());
        },
        async save(path, data, merge) {
            if (!isRoom(path)) return fs.save(path, data, merge);
            const d = await rtdb(), v = encode(path, data, fs.uid());
            return merge ? R.update(R.ref(d, rtPath(path)), v) : R.set(R.ref(d, rtPath(path)), v);
        },
        /** Several writes in one go: [{ path, data, merge }] or [{ path, del: true }]. All rooms/ paths go in one update. */
        async many(list) {
            const rt = list.filter((w) => isRoom(w.path)), rest = list.filter((w) => !isRoom(w.path));
            if (rest.length) await fs.many(rest);
            if (!rt.length) return;
            const d = await rtdb(), up = {};
            rt.forEach((w) => {
                const at = rtPath(w.path);
                if (w.del) up[at] = null;
                else if (w.merge) { const v = encode(w.path, w.data, fs.uid()); Object.keys(v).forEach((k) => { up[at + "/" + k] = v[k]; }); }
                else up[at] = encode(w.path, w.data, fs.uid());
            });
            return R.update(R.ref(d), up);
        },
        async clear(path) {
            if (!isRoom(path)) return fs.clear(path);
            const d = await rtdb(); await R.remove(R.ref(d, path)); return 0;
        },
        async del(path) {
            if (!isRoom(path)) return fs.del(path);
            const d = await rtdb();
            // The room going: its entries and replies go with it.
            return R.remove(R.ref(d, parts(path).length === 2 ? path : rtPath(path)));
        },
        tx: (path, fn) => fs.tx(path, fn),
    };
    return api;
}

/* ==========================================
   Calera Math — where the board app keeps its live state.
   Everything lives under teacher/{uid}/..., which the Firestore
   rules already lock to the signed-in teacher:
     teacher/{uid}/board/state   what the board is showing (class, day, screen, problem, timers)
     teacher/{uid}/ink/{key}     the whiteboard drawing for one problem
   The Promethean and the Chromebook stay in sync because both sign in
   with the SAME Google account and so read the same documents.
========================================== */
import { db } from "./firebase.js";
import { waitForUser, logout } from "./auth.js";
import { doc, collection, setDoc, getDoc, getDocs, deleteDoc, writeBatch, getDocFromServer, onSnapshot, runTransaction, serverTimestamp, disableNetwork, enableNetwork } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

let uid = null;

/* Other screens (tv.html, 2026-11-23): a TV or computer the teacher linked signs in as an anonymous guest and keeps
   the teacher's uid in localStorage (TV_KEY). It reads that teacher's board, read only: every write here is skipped,
   and the Firestore rules would refuse it anyway. */
export const TV_KEY = "anchor:tvOwner";
let screenMe = "";   // this screen's own (guest) uid, when this page is a linked screen
export const isScreen = () => !!screenMe;

/** Resolves { uid, name } for the signed-in teacher, or null when signed out.
    A guest (anonymous) sign-in is not a teacher: null, unless the board asks with { screen: true }. Then a linked
    screen gets { uid: the teacher's, name: "", screen: true } and a guest with no link { unlinked: true }. */
export async function ready(opts) {
    const user = await waitForUser();
    if (!user) return null;
    if (user.isAnonymous) {
        if (!(opts && opts.screen)) return null;
        let owner = ""; try { owner = localStorage.getItem(TV_KEY) || ""; } catch { /* storage off: not linked */ }
        if (!/^[\w-]{6,128}$/.test(owner)) return { unlinked: true };
        uid = owner; screenMe = user.uid; openGate();
        return { uid, name: "", screen: true };
    }
    uid = user.uid;
    if (!(await accessOk(user))) return new Promise(() => {});   // the note is on the page; no listener is ever opened
    openGate();
    return { uid, name: user.displayName || user.email || "" };
}
/* Nov 29: no teacher/* listener opens until this account is known to be the owner or on the approved list
   (js/access.js). An answer this device remembers counts at once, so the board still opens offline; it is checked
   again in the background. "Can't tell" (offline, slow) is asked again, less and less often, never answered with a
   listener the rules might refuse. */
async function accessOk(user) {
    const A = await import("./access.js?v=2");
    const ok = (a) => a === "owner" || a === "approved";
    if (ok(A.rememberedAccess(user.uid))) {
        A.checkAccess(user).then((a) => { if (a === "waiting") showNoAccess("not-approved"); }).catch(() => {});
        return true;
    }
    for (let i = 0; ; i++) {
        const a = await A.checkAccess(user, i > 0);
        if (ok(a)) { clearNoAccess(); return true; }
        if (a === "waiting") { showNoAccess("not-approved"); return false; }
        if (i === 1 && navigator.onLine) showNoAccess("unconfirmed");   // still asking, less and less often
        await new Promise((r) => setTimeout(r, [3000, 10000, 30000, 60000, 300000][Math.min(i, 4)]));
    }
}

/** On a linked screen: next(true) while the teacher's link to this screen is there, next(false) once it is gone. */
export function watchLink(next) {
    if (!screenMe) return () => {};
    return listen(() => ref(`tv/${screenMe}`), (snap) => { if (!snap.metadata.fromCache) next(snap.exists()); }, (e) => { if (e && e.code === "permission-denied") next(false); }, false);
}
/** A linked screen that lost its link forgets it and goes back to the code screen. */
export function unlinkHere() {
    try { localStorage.removeItem(TV_KEY); } catch { /* fine */ }
    location.replace("tv.html?ended=1");
}

const ref = (path) => doc(db, `teacher/${uid}/${path}`);

/**
 * Live subscription. next({ exists, data, pending, fromCache }); returns unsubscribe.
 *
 * Two things here keep the board following the Remote (fixed 2026-11-17):
 * - includeMetadataChanges: when the board and the Remote run as two tabs of one browser they share
 *   the offline copy, so the Remote's change first reaches the board as a "pending" snapshot, which
 *   the pages skip. Without metadata changes the confirmed copy that follows is never delivered
 *   (only its metadata changed), so the board never moved until a reload.
 * - A listener that fails (for example "aborted") is dead for good in Firestore. This one calls
 *   error(e) and then listens again on its own, sooner when the device comes back online or the
 *   tab comes back into view.
 */
export function watch(path, next, error = () => {}) {
    return listen(() => ref(path), (snap) => next({ exists: snap.exists(), data: snap.data(), pending: snap.metadata.hasPendingWrites, fromCache: snap.metadata.fromCache }), error, false);
}
const RETRY = [1000, 2000, 4000, 8000, 15000, 30000, 60000, 120000, 300000];
/* Nov 29 (the free daily read limit ran out): a listener the rules refuse is never tried again. Every refused try is
   still charged as a read (the rules look up access/{email}), and retrying every 30 s forever from a few open tabs
   used up 50,000 reads in a morning. Only errors that can clear up on their own (offline, a dropped connection, the
   server busy) are retried, backing off to every 5 minutes. A refused listener on the teacher's own data shows the
   "no access" note instead. A student game room can be refused for a moment while it is being made, so a room
   listener gets 5 more tries and then stops. */
let gateOpen = false, openGate = () => {};
const gate = new Promise((r) => { openGate = () => { gateOpen = true; r(); }; });
const REFUSED = new Set(["permission-denied", "unauthenticated"]);
function listen(target, next, error, room) {
    let unsub = null, stopped = false, fails = 0, refused = 0, timer = 0;
    const start = () => {
        clearTimeout(timer); timer = 0;
        if (stopped || unsub || (!room && noAccess)) return;
        unsub = onSnapshot(target(), { includeMetadataChanges: true },
            (snap) => { fails = 0; refused = 0; next(snap); },
            (e) => {
                unsub = null; fails++;
                try { error(e, fails); } catch { /* the page's handler must not stop the retry */ }
                if (stopped) return;
                if (e && REFUSED.has(e.code)) {
                    if (!room) { stopped = true; showNoAccess(e.code); return; }
                    if (++refused > 5) { stopped = true; return; }
                }
                timer = setTimeout(start, RETRY[Math.min(fails - 1, RETRY.length - 1)]);
            });
    };
    const soon = () => { if (!stopped && !unsub && gateOpen && document.visibilityState !== "hidden") start(); };
    window.addEventListener("online", soon);
    document.addEventListener("visibilitychange", soon);
    // The teacher's own data waits until ready() has confirmed access (a page asking early once listened to teacher/null/...).
    if (room || gateOpen) start(); else gate.then(start);
    return () => {
        stopped = true; clearTimeout(timer);
        window.removeEventListener("online", soon); document.removeEventListener("visibilitychange", soon);
        if (unsub) { unsub(); unsub = null; }
    };
}

/* ---------- no access ----------
   This Google account can't read the teacher data (not the owner and not on the approved list, or signed out
   underneath the page). Say so on the page, once, instead of trying again and again. */
let noAccess = "";
export const hasNoAccess = () => !!noAccess;
function clearNoAccess() { if (noAccess !== "unconfirmed") return; noAccess = ""; try { const n = document.getElementById("noAccessNote"); if (n) n.remove(); } catch { /* fine */ } }
function showNoAccess(code) {
    if (noAccess || screenMe) return;   // a linked screen handles a lost link itself (watchLink)
    noAccess = code || "permission-denied";
    try { window.dispatchEvent(new CustomEvent("anchor:noaccess", { detail: { code: noAccess } })); } catch { /* old browser */ }
    if (typeof document === "undefined" || document.getElementById("noAccessNote")) return;
    const put = () => {
        const n = document.createElement("div");
        n.id = "noAccessNote"; n.setAttribute("role", "alert");
        n.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483000;max-width:min(560px,calc(100vw - 32px));padding:14px 18px;border-radius:14px;background:#081B45;color:#fff;font:600 15px/1.4 'Instrument Sans',system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);border:1px solid #F2B33D;display:flex;gap:12px;align-items:center;flex-wrap:wrap";
        const t = document.createElement("span"); t.style.flex = "1 1 240px";
        t.textContent = noAccess === "unauthenticated" ? "You're signed out, so this page can't load your board. Sign in again to keep going."
            : noAccess === "unconfirmed" ? "Anchor Board can't confirm this Google account has access, so nothing is loading yet. It will keep checking, or sign in with your teacher account."
            : "This Google account doesn't have access to Anchor Board, so nothing is loading. Sign in with your teacher account.";
        const b = document.createElement("button"); b.type = "button"; b.textContent = "Switch account";
        b.style.cssText = "border:0;border-radius:999px;padding:8px 14px;background:#F2B33D;color:#081B45;font:700 14px 'Instrument Sans',system-ui,sans-serif;cursor:pointer";
        b.onclick = async () => { try { await logout(); } catch { /* signing out is best effort */ } location.replace("login.html"); };
        n.append(t, b); document.body.appendChild(n);
    };
    if (document.body) put(); else addEventListener("DOMContentLoaded", put);
}

/** Resolves true when the server answers a read of this document within ms, false otherwise. */
export async function reachable(path, ms = 8000) {
    let to = 0;
    try {
        return await Promise.race([getDocFromServer(ref(path)).then(() => true), new Promise((r) => { to = setTimeout(() => r(false), ms); })]);
    } catch { return false; } finally { clearTimeout(to); }
}

/** Replace the whole document. */
export function save(path, data) {
    if (screenMe) return Promise.resolve();   // a linked screen only shows the board
    return watched(setDoc(ref(path), data));
}

/**
 * How far this device's clock is from the shared (server) clock, in ms.
 * Timers use it so the board and the Chromebook show the same time even
 * when one of their clocks is wrong. Resolves 0 if it cannot be measured.
 */
export async function clockSkew() {
    if (screenMe) return 0;   // a linked screen cannot write; its own clock is close enough
    try {
        let id = sessionStorage.getItem("school-device-id");
        if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("school-device-id", id); }
        const r = ref(`clock/${id}`), sent = Date.now();
        await setDoc(r, { t: serverTimestamp() });
        const snap = await getDocFromServer(r), back = Date.now();
        const t = snap.data()?.t;
        return t ? t.toMillis() - (sent + back) / 2 : 0;
    } catch { return 0; }
}

/** Drop and reopen Firestore's connection: wakes a connection that has stalled without an error. */
let kicking = null, kickedAt = 0;
export function kick() {
    if (kicking) return kicking;   // one at a time: a second call shares the one under way
    kickedAt = Date.now();
    kicking = (async () => {
        try { await disableNetwork(db); } catch { /* already off */ }
        try { await enableNetwork(db); } catch { /* tried */ }
    })().finally(() => { kicking = null; });
    return kicking;
}

/* Dec 14 (Eddie: "the assignment page, or really any page, is slow to respond to clicks and I have to refresh").
   Every page here waits for the server to confirm a save before it redraws (the snapshot with a pending write is
   skipped). When the connection dies with no error (a Chromebook lid closed, a wifi blip), Firestore keeps waiting
   on the dead connection: on the emulator a save then took 45 s to confirm, and every click in that time looked
   ignored. A refresh opens a new connection, which is why that fixed it. Only the board and Remote woke a dead
   connection (js/boardApp.js); now every page that uses this file does:
     - a save not confirmed after 3 s reopens the connection (again at 12 s and 40 s if still waiting).
       Measured on the emulator: 45 s down to about 4 s. A healthy save on slow wifi takes well under 1 s.
     - back online: reopen at once.
     - back to the tab after a minute or more away: one small server read (board/state); no answer in 4 s reopens.
   No reads or writes otherwise, so the free daily limit is not touched. Reopening never loses a save: Firestore
   keeps it and sends it on the new connection. */
const WAKE_AT = [3000, 12000, 40000];
function wake() { if (Date.now() - kickedAt < 2500) return; kick(); }
function watched(p) {
    const ts = WAKE_AT.map((ms) => setTimeout(wake, ms));
    const stop = () => ts.forEach(clearTimeout);
    p.then(stop, stop);
    return p;
}
if (typeof window !== "undefined") {
    window.addEventListener("online", wake);
    let hiddenAt = 0;
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
        const away = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0;
        if (away < 60000 || !uid || screenMe || !gateOpen || noAccess || !navigator.onLine) return;
        // after the board's own check (it reopens at once on its pages), so the two never both run
        setTimeout(async () => { if (Date.now() - kickedAt < 5000) return; if (!(await reachable("board/state", 4000))) wake(); }, 1500);
    });
}

/* ---------- student game rooms ----------
   A student game (Vault Raid, js/liveRoom.js) lives OUTSIDE the teacher's space, at rooms/{code},
   so students with no Google account can reach it by its code. The rules (firestore.rules) let only
   the teacher who opened a room change it, and let each student write only their own entry.
   Paths here are full paths from the top, e.g. "rooms/123456/p". */
const abs = (path) => doc(db, path);
export const rooms = {
    uid: () => uid,
    /** One document, same snapshot shape as watch(). */
    watch(path, next, error = () => {}) {
        return listen(() => abs(path), (snap) => next({ exists: snap.exists(), data: snap.data(), pending: snap.metadata.hasPendingWrites, fromCache: snap.metadata.fromCache }), error, !String(path).startsWith("teacher/"));
    },
    /** Every document in a collection: next([{ id, data }], changedIds). */
    watchAll(path, next, error = () => {}) {
        return listen(() => collection(db, path), (snap) => {
            if (snap.metadata.hasPendingWrites) return;
            next(snap.docs.map((d) => ({ id: d.id, data: d.data() })), snap.docChanges().map((c) => c.doc.id));
        }, error, !String(path).startsWith("teacher/"));
    },
    get: async (path) => { const s = await getDoc(abs(path)); return s.exists() ? s.data() : null; },
    save: (path, data, merge) => watched(setDoc(abs(path), data, merge ? { merge: true } : undefined)),
    /** Several writes at once (up to 450): [{ path, data, merge }] or [{ path, del: true }]. */
    async many(list) {
        for (let i = 0; i < list.length; i += 450) {
            const b = writeBatch(db);
            list.slice(i, i + 450).forEach((w) => { if (w.del) b.delete(abs(w.path)); else b.set(abs(w.path), w.data, w.merge ? { merge: true } : {}); });
            await watched(b.commit());
        }
    },
    /** Delete every document in a collection (the teacher's own room only). */
    async clear(path) {
        const s = await getDocs(collection(db, path)), ids = s.docs.map((d) => d.ref.path);
        await rooms.many(ids.map((p) => ({ path: p, del: true })));
        return ids.length;
    },
    del: (path) => watched(deleteDoc(abs(path))),
    /** Read one document, change it and write it back in one go (Firestore retries if another screen wrote it meanwhile).
        fn(data or null) returns the new data (written whole) or null to leave it as it is. Resolves what fn returned. */
    async tx(path, fn) {
        return runTransaction(db, async (t) => {
            const r = abs(path), s = await t.get(r), next = fn(s.exists() ? s.data() : null);
            if (next) t.set(r, next);
            return next;
        });
    },
};

export { logout as signOut };

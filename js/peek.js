/* ==========================================
   Anchor Board — Student view (Dec 14, Eddie: "a way to see the student view on all assignments and Vault Raid…
   not like I am participating but just to view it").

   The student pages (do.html, play.html, follow.html) read this first. Two ways in, both from the teacher's own pages,
   both opened inside peek.html (the Chromebook / phone frame):

   - ?peek=1   (assignments) a practice run of the real student page. It reads the assignment itself (one read) and
               nothing else. Everything the page would save (the name picked, answers, work, the clock) stays in this
               tab's memory and is gone when the tab closes. No entry, no work, no scores, nothing on the heat map.
   - ?watch=ID (Vault Raid, Live notes) one student's screen, live, read only. It listens to the room and to what the
               Remote sends that one student, the same two things their Chromebook listens to. Taps do nothing, and
               nothing is ever written. Vault Raid games live in the Realtime Database, which counts no reads.

   In both, the page signs in as the teacher (the site's own sign-in on this device), never as a student guest, so no
   guest account is made and no seat is taken. Nothing goes to this device's storage either (a memory copy instead),
   so a student's name or code is never remembered here.
========================================== */
const qs = new URLSearchParams(location.search);
const w = qs.get("watch") || "";
/** The student being watched (their guest id), or "". */
export const watch = /^[A-Za-z0-9_-]{6,128}$/.test(w) ? w : "";
/** True in either Student view. */
export const on = !!watch || qs.get("peek") === "1";

/** The Firebase app to use: the site's own (the teacher's sign-in) in Student view, the student "play" app otherwise. */
export const appArgs = (cfg) => (on ? [cfg] : [cfg, "play"]);

/* Storage: in Student view a memory copy, so nothing a student page keeps (name, code, drafts, the vault code) lands on
   the teacher's device. Same calls as localStorage. */
const mem = new Map();
const memLS = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
    key: (i) => [...mem.keys()][i] ?? null,
    get length() { return mem.size; },
};
let realLS = null; try { realLS = window.localStorage; } catch (e) { realLS = memLS; }
export const ls = on ? memLS : realLS;

/** The teacher's uid. Throws { code: "peek/signin" } when this device isn't signed in as a teacher. */
export async function teacher(auth) {
    if (auth.authStateReady) await auth.authStateReady();
    const u = auth.currentUser;
    if (!u || u.isAnonymous) { const e = new Error("Sign in first"); e.code = "peek/signin"; throw e; }
    return u.uid;
}
export const SIGNIN_MSG = "Student view needs you signed in. Open Anchor Board, sign in, then open Student view again.";

/* Firestore stand-in for the practice run: keep(path) says which documents are really read (the assignment itself).
   Every other read starts empty, and every write stays in memory. A write never reaches the server, even to a kept path. */
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function merge(a, b) { Object.entries(b).forEach(([k, v]) => { a[k] = isObj(v) && isObj(a[k]) ? merge(a[k], v) : v; }); return a; }
export function fsShim(FS, keep) {
    const data = new Map(), subs = new Map();
    const snap = (ref, pending) => { const v = data.get(ref.path); return { id: ref.id, ref, exists: () => v !== undefined, data: () => clone(v), metadata: { hasPendingWrites: !!pending, fromCache: false } }; };
    return {
        doc: FS.doc,
        serverTimestamp: () => Date.now(),
        getDoc: (ref) => (keep(ref.path) ? FS.getDoc(ref) : Promise.resolve(snap(ref))),
        onSnapshot: (ref, next, err) => {
            if (keep(ref.path)) return FS.onSnapshot(ref, next, err);
            const set = subs.get(ref.path) || new Set(), f = (p) => next(snap(ref, p));
            set.add(f); subs.set(ref.path, set); setTimeout(() => { if (set.has(f)) f(false); }, 0);
            return () => set.delete(f);
        },
        setDoc: (ref, val, opt) => {
            if (keep(ref.path)) return Promise.resolve();
            const cur = data.get(ref.path), v = clone(val);
            data.set(ref.path, opt && opt.merge && isObj(cur) ? merge(clone(cur), v) : v);
            // Like Firestore, a write made here shows to this page's listeners as a pending one.
            (subs.get(ref.path) || new Set()).forEach((f) => f(true));
            return Promise.resolve();
        },
    };
}

/** Marks the page: body.peek (and body.peekwatch, where taps are blocked) and a small "Student view" tag when the page
    is opened on its own rather than inside the frame. */
export function mark() {
    if (!on) return;
    const go = () => {
        document.body.classList.add("peek"); if (watch) document.body.classList.add("peekwatch");
        const st = document.createElement("style");
        st.textContent = "body.peekwatch #main,body.peekwatch #phtools,body.peekwatch .pbar button{pointer-events:none}"
            + ".peektag{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483000;background:#081B45;color:#fff;border:1px solid #F2B33D;border-radius:999px;padding:6px 14px;font:600 13px/1.2 'Instrument Sans',system-ui,sans-serif;box-shadow:0 6px 20px rgba(8,27,69,.35);pointer-events:none}";
        document.head.append(st);
        let inFrame = false; try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
        if (!inFrame) { const t = document.createElement("div"); t.className = "peektag"; t.textContent = watch ? "Student view · watching, read only" : "Student view · practice run, nothing is saved"; document.body.append(t); }
    };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go, { once: true });
}

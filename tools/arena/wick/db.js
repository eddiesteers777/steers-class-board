// A pretend live database for trying Wickwood without a server (tools/arena/wick). The page on top holds it; the student's
// and the board's frames talk to it by message, so they can be locked-down frames. It counts every save and what goes out.
export const persistentLocalCache = () => 0, persistentSingleTabManager = () => 0, memoryLocalCache = () => 0, terminate = async () => {}, clearIndexedDbPersistence = async () => {};
const top = !!document.getElementById("t-student"), T = {}, subs = new Map(); let no = 0;
export const count = { saves: 0, by: {}, out: 0, max: 0, log: [] };
const parts = (p) => String(p).split("/").filter(Boolean), at = (p) => parts(p).reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), T), val = (v) => (v === undefined || (v && typeof v === "object" && !Object.keys(v).length) ? null : v);
function put(p, v) { const k = parts(p), last = k.pop(); let o = T; for (const x of k) o = o[x] && typeof o[x] === "object" ? o[x] : (o[x] = {}); if (v == null) delete o[last]; else o[last] = JSON.parse(JSON.stringify(v)); }
const touch = (a, b) => (a + "/").startsWith(b + "/") || (b + "/").startsWith(a + "/");
function write(up, who) {
  const ps = Object.keys(up), size = JSON.stringify(up).length; count.saves++; count.by[who] = (count.by[who] || 0) + 1; count.max = Math.max(count.max, who === "teacher" ? 0 : size); count.log.push([Date.now(), who, size]); ps.forEach((p) => put(p, up[p]));
  subs.forEach((s) => { if (!ps.some((p) => touch(p, s.path))) return; if (s.kind === "value") tell(s); else kids(s, ps); });
}
function tell(s, first) { const v = val(at(s.path)), j = JSON.stringify(v); if (!first && j === s.last) return; s.last = j; if (s.me !== "local" || !first) count.out += j.length; setTimeout(() => s.fn({ v: JSON.parse(j) }), 15 + Math.random() * 60); }
function kids(s) { const v = at(s.path) || {}; s.seen = s.seen || {}; for (const k in v) { const j = JSON.stringify(v[k]); if (s.seen[k] !== j) { const add = !(k in s.seen); s.seen[k] = j; count.out += j.length; setTimeout(() => s.fn({ e: add ? "added" : "changed", k, v: JSON.parse(j) }), 15 + Math.random() * 60); } } for (const k in s.seen) if (!(k in v)) { delete s.seen[k]; setTimeout(() => s.fn({ e: "removed", k, v: null }), 20); } }
const L = { sub(path, kind, fn, me) { const id = ++no, s = { path, kind, fn, me }; subs.set(id, s); kind === "value" ? tell(s, true) : kids(s); return () => subs.delete(id); }, write: async (up, who) => { await new Promise((r) => setTimeout(r, 20)); write(up, who); }, get: async (path) => { const v = val(at(path)); return v == null ? null : JSON.parse(JSON.stringify(v)); } };
export const local = L; export const me = { who: "teacher" };
/* ---- frames ---- */
const wait = new Map(), ears = new Map(); let asks = 0;
if (top) addEventListener("message", (e) => { const m = e.data; if (!m || m.wick !== 1) return; const src = e.source, say = (x) => src.postMessage(Object.assign({ wick: 2, id: m.id }, x), "*"); if (m.op === "sub") { const stop = L.sub(m.path, m.kind, (x) => say({ hear: x }), "frame"); ears.set(m.key + m.id, stop); } else if (m.op === "un") { const s = ears.get(m.key + m.id); if (s) s(); } else if (m.op === "write") L.write(m.up, m.who).then(() => say({ ok: 1 })); else if (m.op === "get") L.get(m.path).then((v) => say({ ok: 1, v })); });
else addEventListener("message", (e) => { const m = e.data; if (!m || m.wick !== 2) return; if (m.hear) { const f = ears.get(m.id); if (f) f(m.hear); } else { const f = wait.get(m.id); if (f) { wait.delete(m.id); f(m.v); } } });
const KEY = Math.random().toString(36).slice(2), post = (m) => window.parent.postMessage(Object.assign({ wick: 1, key: KEY }, m), "*");
const R = top ? L : { sub(path, kind, fn) { const id = ++asks; ears.set(id, fn); post({ op: "sub", id, path, kind }); return () => { ears.delete(id); post({ op: "un", id }); }; }, write: (up, who) => new Promise((ok) => { const id = ++asks; wait.set(id, ok); post({ op: "write", id, up, who }); }), get: (path) => new Promise((ok) => { const id = ++asks; wait.set(id, ok); post({ op: "get", id, path }); }) };
/* ---- the calls the site makes (firebase-database.js) ---- */
export const getDatabase = () => ({}), connectDatabaseEmulator = () => {}, ref = (d, p = "") => ({ p: parts(p).join("/") }), snap = (v, key) => ({ key, val: () => v, exists: () => v != null }), serverTimestamp = () => Date.now();
const who = () => (window.__uid || me.who);
export const onValue = (r, fn) => R.sub(r.p, "value", (x) => fn(snap(x.v)), "x");
const child = (e) => (r, fn) => R.sub(r.p, "kids", (x) => { if (x.e === e) fn(snap(x.v, x.k)); }, "x"); export const onChildAdded = child("added"), onChildChanged = child("changed"), onChildRemoved = child("removed");
const join = (a, b) => (a ? a + "/" : "") + parts(b).join("/");
export const set = (r, v) => R.write({ [r.p]: v }, who()), update = (r, v) => R.write(Object.fromEntries(Object.entries(v).map(([k, x]) => [join(r.p, k), x])), who()), remove = (r) => R.write({ [r.p]: null }, who()), get = (r) => R.get(r.p).then((v) => snap(v)), onDisconnect = () => ({ remove: async () => {}, cancel: async () => {} }), goOffline = () => {}, goOnline = () => {};
/* ---- sign-in and the other database: just enough to be quiet ---- */
export const initializeApp = () => ({}), getApps = () => [], getAuth = () => A, setPersistence = async () => {}, browserLocalPersistence = 0, indexedDBLocalPersistence = 0, browserSessionPersistence = 0, browserPopupRedirectResolver = 0, initializeAuth = () => A, connectAuthEmulator = () => {}, onAuthStateChanged = (a, fn) => { setTimeout(() => fn(A.currentUser), 0); return () => {}; }, signInAnonymously = async () => { A.currentUser = { uid: window.__uid || "me", isAnonymous: true }; return { user: A.currentUser }; }, signInWithPopup = async () => {}, signOut = async () => {}, GoogleAuthProvider = class {}, signInWithCustomToken = signInAnonymously;
const A = { currentUser: null }, none = { exists: () => false, data: () => undefined, metadata: {} };
export const initializeFirestore = () => ({}), getFirestore = () => ({}), connectFirestoreEmulator = () => {}, doc = (...p) => ({ p: p.slice(1).join("/") }), getDoc = async () => none, setDoc = async () => {}, onSnapshot = () => () => {}, getFunctions = () => ({}), httpsCallable = () => async () => { throw new Error("not here"); };

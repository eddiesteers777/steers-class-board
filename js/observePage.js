/* ==========================================
   Anchor Board — the observer's page (observe.html, Dec 21, 2026). A colleague opens the teacher's link and taps what
   they see: the same live capture the teacher has (js/evidenceCapture.js), with numbered seats and no names, scores
   or grades. No sign-in: the page is an anonymous guest, like a student's, in the same "play" app, so a teacher who
   opens the link on their own device stays signed in to theirs.
   Reads observe/{link}. Writes only observe/{link}/o/{this guest}. Rules: js/observeCore.js and firestore.rules.
========================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, setPersistence, browserLocalPersistence, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { initializeFirestore, doc, getDoc, setDoc, onSnapshot, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { firebaseConfig } from "./firebaseConfig.js?v=1";
import * as K from "./captureCore.js?v=3";
import { okToken } from "./observeCore.js?v=1";
import { cleanPeriod } from "./seats.js?v=7";
import { el, btn, kept, fmtDay, makeKit, makeQueue } from "./evidenceKit.js?v=2";
import { makeCapture } from "./evidenceCapture.js?v=3";

const $ = (id) => document.getElementById(id), status = (t, s) => { const n = $("status"); if (n.textContent !== t) n.textContent = t; n.dataset.state = s || "wait"; };
function stopPage(title, why) { $("obTitle").textContent = title; $("obSub").textContent = why; $("out").replaceChildren(); document.body.classList.remove("evRun"); status("Not connected", "bad"); }

const app = initializeApp(firebaseConfig, "play"), auth = getAuth(app);
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
const db = initializeFirestore(app, apple ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {   // local testing with the emulators only
    try {
        if (new URLSearchParams(location.search).has("emu")) sessionStorage.setItem("anchorboard-emu", "1");
        if (sessionStorage.getItem("anchorboard-emu")) { connectFirestoreEmulator(db, "127.0.0.1", 8080); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); }
    } catch { /* storage blocked */ }
}
setPersistence(auth, browserLocalPersistence).catch(() => {});
async function guest() {
    await new Promise((r) => { const u = onAuthStateChanged(auth, () => { setTimeout(() => u(), 0); r(); }); });
    return (auth.currentUser || (await signInAnonymously(auth)).user).uid;
}

async function start() {
    const token = location.hash.replace(/^#/, ""); addEventListener("hashchange", () => location.reload());
    if (!okToken(token)) return stopPage("This link isn't complete", "Ask the teacher to send the observer link again.");
    let me, L, mine;
    try {
        me = await guest(); const s = await getDoc(doc(db, "observe", token)); L = s.exists() ? s.data() : null;
        if (L) { const m = await getDoc(doc(db, "observe", token, "o", me)); mine = m.exists() ? m.data() : null; }
    } catch (e) {
        return /permission-denied/.test((e && e.code) || "") ? stopPage("This link has ended", "Observer links stop at the end of their day. Ask the teacher for a new one.") : stopPage("Couldn't open the class", "Check the internet connection, then reload this page.");
    }
    if (!L || L.kind !== "observe") return stopPage("This link is turned off", "Ask the teacher for a new one.");
    const nice = fmtDay(L.day, { weekday: "long", month: "long", day: "numeric" }); $("obTitle").textContent = L.per + " period" + (L.topic ? ": " + L.topic : "");
    if (K.isoOf() !== L.day) { $("obSub").textContent = "This link is for " + nice + ". Open it again that day to start."; $("out").replaceChildren(); status("Not yet", "wait"); return; }
    $("obSub").textContent = "Pick one or two things to watch, then tap what you see. Students are numbers here, so please don't type names. Your taps go to the teacher.";

    const key = "anchorboard-observe:" + token, saved = Object.assign({ role: "", here: 0 }, kept(key)), room = cleanPeriod({ items: L.items, seats: Object.fromEntries((L.seats || []).map((k, i) => [k, String(i + 1)])) });
    if (mine && mine.role && !saved.role) saved.role = mine.role;
    const D = { rosters: { [L.per]: Array.from({ length: Math.min(60, +L.n || 0) }, () => "") }, chart: { periods: Object.keys(room.seats).length ? { [L.per]: room } : {} }, bells: {}, out: null, got: 1, days: new Map() }, subs = new Set();
    let shut = false;
    const Q = makeQueue({ key: key + ":wait:" + me, days: D.days, status, idle: () => status("Sent to the teacher", "ok"), fire: () => subs.forEach((f) => f("day")),
        send: async (d, ev) => { if (shut) return; await setDoc(doc(db, "observe", token, "o", me), { v: 1, at: Date.now(), role: saved.role.trim().slice(0, 60), ev }, { merge: true }); } });
    D.days.set(L.day, { ev: Object.assign({}, mine && mine.ev, Q.wait[L.day]) });
    const std = String(L.std || ""), X = { obs: 1, uid: "obs-" + token, D, PER: [[L.per, L.cls]], CLS: { [L.per]: L.cls }, put: Q.put, status,
        day: (d) => (D.days.has(d) ? K.entriesOf(D.days.get(d)) : []), today: () => L.day, now: () => L.per, per: () => L.per, lastPer: L.per, go() {},
        plan: () => ({ topic: L.topic || "", stds: std ? [std] : [], offer: std.split(/,\s*/).filter(Boolean), items: [] }), listen: (f) => { subs.add(f); return () => subs.delete(f); },
        here: () => saved.here || Math.max(0, +L.n || 0) };
    Object.assign(X, makeKit(X));
    const keep = () => kept(key, saved);
    /** Students in the room today (the count behind "8 of 21 answered"), and the observer's role. */
    X.hereStep = (paint) => {
        const w = el("div", "evHere"), r = el("div", "evStep"), most = Math.max(60, +L.n || 0), set = (v) => { saved.here = Math.min(most, Math.max(1, v)); keep(); paint(); }, a = X.chip("−", false, () => set(X.here() - 1), "hm"), b = X.chip("+", false, () => set(X.here() + 1), "hp"); a.removeAttribute("aria-pressed"); b.removeAttribute("aria-pressed"); a.setAttribute("aria-label", "One fewer student"); b.setAttribute("aria-label", "One more student"); r.append(a, el("b", null, String(X.here())), b);
        const l = el("label", "evLab evGap", "Your role"), i = el("input"); i.type = "text"; i.id = "obRole"; l.htmlFor = i.id; i.maxLength = 60; i.value = saved.role; i.placeholder = "Like 8th grade math teacher"; i.dataset.k = "role"; i.oninput = () => { saved.role = i.value; keep(); };
        w.append(r, l, i); return w;
    };
    const root = el("div"); $("out").replaceChildren(root); makeCapture(X).draw(root); status("Ready", "ok"); Q.flushAll();
    const close = () => { if (shut) return; shut = true; kept(key + ":wait:" + me, null); stopPage("This link is turned off", "The teacher closed it. What you already sent is theirs to keep. Thank you for observing."); };
    onSnapshot(doc(db, "observe", token), (s) => { if (!s.metadata.fromCache && (!s.exists() || s.data().on !== true)) close(); }, (e) => { if (e && e.code === "permission-denied") close(); });
}
start();

/* ==========================================
   Focal — Live notes, the student page (follow.html, opened from /play or the class link).
   No account and no password: like Vault Raid, the page signs in as an anonymous guest on this
   device only (its own Firebase app, "play", so a teacher signed in here stays signed in).

   A student opens the class link (or types the code at /play), taps their name, and follows
   the notes card from the board. When the teacher starts a check-in, the problem shows here
   with a work pad and an answer box. The student sends their work, and can say "I'm stuck".
   The teacher's Remote checks the answers; this page never sees the answer key or anyone else.

   Send to students (2026-11-24, js/pushCore.js): a check-in can carry one of the board's math tools (a calculator,
   the graphing calculator, a manipulative). It opens here beside the problem and the work pad, as this student's own
   copy (nothing they do in it is sent), or on its own to explore. After a check-in the teacher can send a fresh try,
   or Show Steps (the board's worked example, js/stepPlayer.js), to only the students who didn't get it: the room
   says what is open, and this student's own s doc says whether it is for them (cin, st).

   Easier on student screens (Dec 2, 2026, Eddie: "more user friendly and easy to use on their screens… more dynamic"):
   one live status pill up top; anything new from the teacher slides in with a "New from your teacher" banner (and a
   dot in the tab title when the tab is in the back); a math key row under the answer box (−, ², √, π, ≤ …); the Sent
   screen shows the work they sent; a "Today" list keeps this period's check-ins and how each went. All of it is built
   from what this page already listens to (the room and the student's own doc): no new reads and no new writes.
   The Today list lives in this tab's sessionStorage only (problem text, their answer, the result; never the pictures).
========================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { firebaseConfig } from "./firebaseConfig.js?v=3";
import { getAuth, signInAnonymously, onAuthStateChanged, setPersistence, browserLocalPersistence, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { initializeFirestore, doc, onSnapshot, setDoc, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import { createStudentPad } from "./studentPad.js?v=10";
import { answerBox } from "./answerBox.js?v=14";   // Dec 22: the same answer boxes as a test (fraction, exponent, one box per number …)
import * as W from "./padWork.js?v=5";   // the pad's work, packed small for the draft kept on this device
import * as PC from "./pushCore.js?v=23";
import { toolDuo } from "./followDuo.js?v=1";
import { mountReading, esLine, hdVoice } from "./readAloud.js?v=5";
import * as FG from "./fullGate.js?v=1";   // Dec 15 (Eddie): full screen for student activities, see js/fullGate.js
import * as PK from "./peek.js?v=1";   // Dec 14: Student view (watch one student's screen, read only), see js/peek.js
import { makeWallSend } from "./wallSend.js?v=2";   // Dec 22 (phase 4, step 2): the teacher's live wall of whiteboards
PK.mark();
mountReading({ speak: false });   // the Aa button: easy-read fonts, kept on this device

const app = initializeApp(...PK.appArgs(firebaseConfig));
hdVoice(app);   // Dec 16: Google's HD read-aloud voice (functions-voice/), see js/readAloud.js
// iPhone and iPad Safari can stall Firestore's streaming connection with no error (see js/play.js).
const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
const auth = getAuth(app), db = initializeFirestore(app, appleTouch ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {   // local testing with the emulators only
    try {
        if (new URLSearchParams(location.search).has("emu")) sessionStorage.setItem("focal-emu", "1");
        if (sessionStorage.getItem("focal-emu")) { connectFirestoreEmulator(db, "127.0.0.1", 8080); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); }
    } catch (e) { /* storage blocked */ }
}
setPersistence(auth, browserLocalPersistence).catch(() => {});   // Student view: the same storage as the site's own sign-in (js/firebase.js), so the teacher stays signed in

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(V.mathText(text)); return e; };
const store = {
    get: (k) => { try { return PK.ls.getItem("focal-follow-" + k) || ""; } catch (e) { return ""; } },
    set: (k, v) => { try { PK.ls.setItem("focal-follow-" + k, v); } catch (e) { /* ok */ } },
};

const ST = {
    uid: "", code: "", room: null, waiting: false, gone: false, me: null, hadMe: false,
    joining: false, err: "", busy: false, typed: "",
    sentQ: 0, editing: 0, help: false, seenFb: 0, padFor: 0, answer: "", seenSt: 0, tab: "tool",
    seenNew: "", sentImg: null,
};
let unsubRoom = null, unsubMe = null, sig = "";
const pad = createStudentPad({ grow: true, change: () => draftSoon() });

/* ---------- the live wall (Dec 22, phase 4, step 2) ----------
   While the teacher has the wall open (rooms/{code}.wall), the open problem's new pen lines go to it as the student writes,
   with the answer typed so far (js/wallSend.js, the Realtime Database, which counts no saves). Off, and nothing loaded, the
   rest of the time. The page never redraws for it. */
const wall = PK.on || !firebaseConfig.databaseURL ? null : makeWallSend({ app, url: firebaseConfig.databaseURL,
    emulator: (() => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !!sessionStorage.getItem("focal-emu"); } catch (e) { return false; } })(),
    owner: () => (ST.room && ST.room.owner) || "",
    state() {
        const n = ST.padFor; if (!n || !ST.room || !ST.me || !ST.me.nm || !$("padhost")) return null;
        const typed = pad.ink().texts.concat(String((typeof n === "string" ? ST.ladAns : ST.answer) || "").trim() || []);
        return { u: ST.uid, n: -1, p: String(ST.room.per || ""), k: typeof n === "string" ? n : "c" + n, ops: pad.work(), x: typed.join(" · ") };
    } });

/* ---------- unsent work (Dec 22, student screens audit) ----------
   A reload cleared the typed answer and the drawing, and so did the teacher moving on (Send on Next), with nothing sent.
   Now the open problem's answer and board work are kept on this device as the student works, and put back after a reload.
   When the teacher closes the check-in or sends the next one first, what the student had goes to the teacher once, marked
   not finished (a.w "uf"); the Remote never counts it right or wrong. One draft at a time, and only for this student, this
   session and today. The own-pace ladder keeps its draft too, but only for a reload: nothing there is sent on its own. */
const UNFINISHED = "uf";
let drT = 0;
const today = () => new Date().toDateString();
const sidOf = (r) => String((r && r.sid) || "");
const whoNow = () => ST.code + "|" + ((ST.me && ST.me.nm) || "");
function draftRead() { try { const d = JSON.parse(store.get("draft") || "null"); return d && typeof d === "object" ? d : null; } catch (e) { return null; } }
const draftDrop = () => { clearTimeout(drT); drT = 0; store.set("draft", ""); };
const sentAlready = (n) => !!(ST.me && ST.me.got && ST.me.got.q === n);
function draftSoon() { clearTimeout(drT); drT = setTimeout(draftKeep, 400); }
function draftKeep() {
    clearTimeout(drT); drT = 0;
    const n = ST.padFor; if (PK.on || !n || !ST.room || !ST.me || !ST.me.nm) return;
    if (sentAlready(n) && ST.editing !== n) return;   // it's in: nothing left to lose
    const y = String((typeof n === "string" ? ST.ladAns : ST.answer) || ""), o = pad.work(), it = pad.items(), b = ST.boxSt || null;
    if (!y.trim() && !o.length && !it.length) { store.set("draft", ""); return; }
    store.set("draft", JSON.stringify({ who: whoNow(), sid: sidOf(ST.room), day: today(), n, y, o: o.length ? W.encode(o).o : "", it, b, had: sentAlready(n) ? 1 : 0 }));
}
const draftMine = (d) => !!d && d.who === whoNow() && d.sid === sidOf(ST.room) && d.day === today();
/** Put this problem's unsent work back on the pad, and its answer boxes as they were. Returns the answer as text. */
function draftBack(n) {
    ST.boxSt = null;
    const d = PK.on ? null : draftRead(); if (!draftMine(d) || d.n !== n) return "";
    try { const ops = d.o ? W.decode(d.o) : []; if (ops.length) pad.load(ops, W.strokesAt(ops)); if (Array.isArray(d.it) && d.it.length) pad.setItems(d.it); } catch (e) { /* the answer still comes back */ }
    ST.boxSt = d.b && typeof d.b === "object" ? d.b : null;
    return String(d.y || "");
}
/** Dec 22: the answer boxes for a problem (kind from the teacher's side: V.answerKind), put back as the student left them.
    keep(text) runs on every change; the text of a half-filled box is what's in it so far, so nothing typed is lost. */
function boxFor(kind, was, keep) {
    const box = answerBox(kind || ""); if (ST.boxSt) box.restore(ST.boxSt); else if (was) box.fill(was);
    const text = () => {
        const r = box.read(); if (!r.err) return r.t; if (r.blank) return "";
        const s = box.state(), j = (a, b, m) => (a || b ? a + m + b : "");
        return s.mode === "pow" ? j(s.base, s.exp, "^") : s.mode === "sci" ? j(s.base, s.exp, " × 10^") : s.mode === "list" ? s.boxes.filter(Boolean).join(", ") : ((s.neg ? "-" : "") + (s.whole ? s.whole + " " : "") + j(s.top, s.bot, "/")).trim();
    };
    const note = () => { ST.boxSt = box.state(); keep(text()); syncKeys(); draftSoon(); };
    box.el.addEventListener("input", note); box.el.addEventListener("click", note);
    // The math keys go with the plain box; an inequality has its own signs in the box.
    const keys = mathKeys(() => box.el.querySelector(".ptext")), syncKeys = () => { keys.hidden = !box.el.querySelector(".ptext") || !!box.el.querySelector(".pasyms"); }; syncKeys();
    return { box, keys, put(t) { box.fill(t); note(); box.focus(); } };
}
/** The teacher moved on: hand in what was there, once. Runs before the page redraws, so the pad still holds the work. */
function handIn() {
    const r = ST.room; if (PK.on || !r || !ST.me || !ST.me.nm) return;
    if (drT) draftKeep();
    const d = draftRead(); if (!d || d.who !== whoNow()) return;
    if (!draftMine(d)) { draftDrop(); return; }   // yesterday's, or a session that has ended
    if (typeof d.n !== "number") { if (!r.lad) draftDrop(); return; }
    if (r.ci && r.ci.n === d.n) return;           // still open
    if (ST.sentQ === d.n) { draftDrop(); return; }   // their own Submit is already on its way
    draftDrop(); if (d.had) return;                // changing an answer the teacher already has: that one stands
    const go = (img) => {
        if (!String(d.y).trim() && !img) return; const now = Date.now();
        setDoc(doc(db, "rooms", ST.code, "p", ST.uid), Object.assign({ at: now, a: { n: now, q: d.n, t: String(d.y).trim().slice(0, 80), w: UNFINISHED } }, img ? { img, iq: d.n, it: now } : {}), { merge: true }).then(() => {
            logNote(d.n, { y: String(d.y).trim(), uf: 1 }); keptNote();
        }, () => {});
    };
    if (ST.padFor === d.n && $("padhost")) { let img = ""; try { img = pad.shown() ? pad.image() : ""; } catch (e) { img = ""; } go(img); return; }
    // The page was reloaded after the teacher moved on: draw the kept work on a spare pad, off the screen, for its picture.
    if (!d.o && !(Array.isArray(d.it) && d.it.length)) { go(""); return; }
    const host = el("div", "wbpaper ppaper lnspare"), sp = createStudentPad({ grow: true }); host.setAttribute("aria-hidden", "true"); document.body.append(host);
    try { sp.mount(host); const ops = d.o ? W.decode(d.o) : []; if (ops.length) sp.load(ops, W.strokesAt(ops)); if (d.it && d.it.length) sp.setItems(d.it); } catch (e) { host.remove(); go(""); return; }
    setTimeout(() => { let img = ""; try { img = sp.shown() ? sp.image() : ""; } catch (e) { img = ""; } host.remove(); go(img); }, 150);
}
function keptNote() {
    const old = document.querySelector(".lnkept"); if (old) old.remove();
    const b = el("div", "lnkept", "Your teacher moved on. What you had was sent, marked not finished."); b.setAttribute("role", "status");
    document.body.append(b); setTimeout(() => b.remove(), 6000);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) draftKeep(); });
window.addEventListener("pagehide", () => draftKeep());

/* ---------- Today: this period's check-ins, on this tab only ---------- */
let LOG = [];
const logKey = () => "focal-follow-log-" + ST.code;
function logLoad() { try { const j = JSON.parse(sessionStorage.getItem(logKey()) || "[]"); LOG = Array.isArray(j) ? j.slice(-30) : []; } catch (e) { LOG = []; } }
function logSave() { try { sessionStorage.setItem(logKey(), JSON.stringify(LOG.slice(-30))); } catch (e) { /* storage full or blocked */ } }
/** Note what this student saw, sent, or heard back for check-in n. Only changes are saved. */
function logNote(n, o) {
    if (!n) return;
    let row = LOG.find((x) => x.n === n);
    if (!row) { row = { n }; LOG.push(row); LOG.sort((a, b) => a.n - b.n); }
    let ch = false;
    Object.entries(o).forEach(([k, v]) => { if (v != null && v !== "" && row[k] !== v) { row[k] = v; ch = true; } });
    if (ch) logSave();
}

/* ---------- connecting ---------- */
async function signIn() {
    if (PK.on) { await PK.teacher(auth); return PK.watch; }   // Student view: signed in as the teacher, looking at this student's screen
    if (auth.currentUser) return auth.currentUser.uid;
    await new Promise((r) => { const u = onAuthStateChanged(auth, () => { u(); r(); }); });
    if (auth.currentUser) return auth.currentUser.uid;
    const c = await signInAnonymously(auth); return c.user.uid;
}
async function join(code) {
    ST.err = ""; ST.busy = true; draw();
    try { ST.uid = await signIn(); }
    catch (e) {
        ST.busy = false;
        ST.err = (e && e.code) === "peek/signin" ? PK.SIGNIN_MSG : /operation-not-allowed|admin-restricted/.test((e && e.code) || "") ? "Live notes aren't turned on for this site yet. Tell your teacher." : "Couldn't connect. Check the Wi-Fi and try again.";
        draw(); return;
    }
    stopAll();
    ST.code = code; ST.room = null; ST.me = null; ST.hadMe = false; ST.gone = false; ST.waiting = false;
    store.set("code", code); logLoad();
    try { history.replaceState(null, "", "follow.html?code=" + code + (PK.watch ? "&watch=" + PK.watch : "")); } catch (e) { /* ok */ }
    unsubRoom = onSnapshot(doc(db, "rooms", code), (s) => {
        ST.busy = false;
        if (!s.exists()) {
            // The class link works every day: with no live notes open yet, wait here and join when the teacher starts.
            if (ST.hadMe || (ST.room && ST.me)) ST.gone = true;
            if (wall) wall.stop(); ST.room = null; ST.waiting = !ST.gone; draw(true); return;
        }
        const r = s.data();
        if (r.kind !== "notes") { location.replace("play.html?code=" + code + (PK.watch ? "&watch=" + PK.watch : "")); return; }
        if (ST.gone) { ST.gone = false; ST.me = null; ST.hadMe = false; LOG = []; logSave(); }   // a new session on the same class link
        ST.room = r; ST.waiting = false; if (wall) wall.hint(code, r.wall); draw();
    }, () => { ST.busy = false; ST.err = "Couldn't open that code. Check it and try again."; ST.code = ""; stopAll(); draw(true); });
    unsubMe = onSnapshot(doc(db, "rooms", code, "s", ST.uid), (s) => {
        if (!s.exists()) {
            if (ST.hadMe) setTimeout(() => { if (ST.gone || !ST.hadMe || !ST.room) return; ST.me = null; ST.hadMe = false; ST.err = "Your teacher freed your name. Tap it again."; draw(true); }, 2500);
            return;
        }
        const d = s.data();
        if (d.err) { ST.err = d.err; ST.joining = false; ST.busy = false; draw(true); return; }
        ST.me = d; ST.hadMe = true; ST.joining = false; ST.busy = false; ST.err = "";
        ST.help = !!d.help;
        if (d.got && d.got.q === ST.sentQ) { ST.sentQ = 0; ST.editing = 0; draftDrop(); }
        if (d.got && d.got.q) logNote(d.got.q, { y: d.got.y || "" });
        if (d.fb && d.fb.q) logNote(d.fb.q, { ok: d.fb.ok === true ? 1 : d.fb.ok === false ? -1 : 0, y: d.fb.y || "", a: d.fb.a || "" });
        draw();
    }, () => {});
}
function stopAll() { if (wall) wall.stop(); if (unsubRoom) unsubRoom(); if (unsubMe) unsubMe(); unsubRoom = unsubMe = null; }
function send(data) {
    if (PK.on) return Promise.resolve(false);   // Student view writes nothing
    return setDoc(doc(db, "rooms", ST.code, "p", ST.uid), Object.assign({ at: Date.now() }, data), { merge: true }).then(() => true).catch((e) => {
        ST.busy = false; ST.sentQ = 0; ST.joining = false;
        ST.err = (e && e.code) === "permission-denied" ? "Live notes aren't taking work right now." : "That didn't send. Check the Wi-Fi and try again.";
        draw(true); return false;
    });
}

/* ---------- the page ---------- */
function bar() {
    const s = $("stats"), m = ST.me;
    if (!m || !m.nm || !ST.room) { s.hidden = true; return; }
    s.hidden = false;
    // One live pill: a green dot (connected), the name, and what is open now.
    const ci = mineCi(), now = ci ? (ci.ex ? PC.TOOL_NAMES[ci.tool] || "Tool" : ci.wb ? "Whiteboard" : "Check-in " + ci.n) : phase() === "steps" ? "Show Steps" : "Following along";
    const bk = m.nm + "|" + now + "|" + !!ci; if (s.dataset.k === bk && s.firstChild) return;   /* same pill: leave it, so the dot doesn't restart */
    s.dataset.k = bk; s.textContent = "";
    const pill = el("span", "lnpill" + (ci ? " busy" : "")); pill.setAttribute("aria-label", m.nm + ", " + now);
    pill.append(el("i", "lndot"), el("b", null, m.nm), el("span", "lnnow", now)); s.append(pill);
}
/* ---------- something new from the teacher ---------- */
let bannerT = 0, titleBase = "";
function arrived(label) {
    const old = document.querySelector(".lnbanner"); if (old) old.remove();
    const b = el("div", "lnbanner"); b.setAttribute("role", "status");
    b.append(el("span", "lnbspark", "✦"), el("small", null, "New from your teacher"), el("b", null, label));
    document.body.append(b); clearTimeout(bannerT); bannerT = setTimeout(() => { b.classList.add("out"); setTimeout(() => b.remove(), 400); }, 2600);
    try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* no buzz */ }
    if (document.hidden) { if (!titleBase) titleBase = document.title; document.title = "● " + label + " · Live notes"; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && titleBase) { document.title = titleBase; titleBase = ""; } });
/** The open check-in, if it is for this student: one sent to only some students says so in their own s doc. */
function mineCi() {
    const r = ST.room, m = ST.me, ci = r && r.ci;
    if (!ci || !m) return null;
    return !ci.tg || m.cin === ci.n ? ci : null;
}
function phase() {
    const r = ST.room, m = ST.me;
    if (!ST.code) return "code";
    if (ST.gone) return "gone";
    if (ST.waiting) return "wait";
    if (!r) return "load";
    if (!m || !m.nm) return ST.joining ? "joining" : "name";
    const ci = mineCi();
    if (!ci && r.lad && m.ld && m.ld.n === r.lad.n) return "lad";
    if (ci && ci.ex) return PC.isTool(ci.tool) ? "tool" : "follow";
    if (ci && (ST.editing === ci.n || ci.ch || !(m.got && m.got.q === ci.n))) return "ci";   // a vote stays up, to change it or say how sure
    if (ci) return "sent";
    if (r.stp && m.st === r.stp.n && ST.seenSt !== r.stp.n) return "steps";
    if (m.fb && m.fb.q !== ST.seenFb) return "fb";
    return "follow";
}
/** Dec 15: full screen while the notes are open, unless the teacher turned it off (room fs false). The count goes up with
    the student's own entry (fs) on its own small save, so a refused save never shows them an error. */
function gate() {
    if (PK.on || !ST.room || !ST.code || ST.room.fs === false) { FG.off(); return; }
    FG.arm({ key: "ln-" + ST.code + "-" + new Date().toDateString().replace(/ /g, ""), ls: PK.ls, save: (v) => (ST.me && v ? setDoc(doc(db, "rooms", ST.code, "p", ST.uid), { fs: v }, { merge: true }).catch(() => {}) : null) });
}
function draw(force) {
    gate(); handIn();
    const r = ST.room, m = ST.me, ph = phase(), ci = mineCi();
    /* Only what this screen shows. Classmates joining (taken) and the teacher's Next (now) used to rebuild every page: a blink, a jump to the top, and a fresh tool. */
    const nameSt = ph === "name" || ph === "joining";
    const k = JSON.stringify([ph, ST.err, ST.busy, ST.code, ST.help, ST.sentQ, ST.tab, r && [nameSt ? [r.mode, r.per, r.names, r.taken] : 0, ph === "follow" ? r.now : 0, ci, r.title, r.stp && r.stp.n, r.lad], m && [m.nm, m.got, m.fb, m.cin, m.st, m.fl, m.ld], ST.fillBusy, ST.ladBusy]);
    if (k === sig && !force) return;
    // Keep the pad and the typed answer while the same check-in stays on screen.
    const sameCi = !force && ph === "ci" && $("padhost") && +$("padhost").dataset.q === ci.n && ($("padhost").dataset.tool || "") === (ci.tool || "");
    sig = k; bar();
    if (sameCi) { const n = $("pnote"); if (n) n.textContent = ST.err; const h = $("helpBtn"); if (h) setHelp(h); const g = $("goBtn"); if (g) { g.disabled = ST.sentQ === ci.n; g.textContent = ST.sentQ === ci.n ? "Sending…" : goLabel(ci); } return; }
    // a point check-in still on screen: keep the student's point where it is, and only update the button and the note
    if (!force && ph === "ci" && ci.cm && $("pthost") && +$("pthost").dataset.q === ci.n) { const n = $("pnote"); if (n) n.textContent = ST.err; const g = $("goBtn"); if (g) ptBtn(g, ci); return; }
    document.body.classList.remove("qmode", "tmode");
    // A new send for this student: say so once (a banner, and the card slides in).
    let fresh = false;
    if (ci && (ph === "ci" || ph === "tool")) {
        const nk = ci.n + ":" + (ci.tool || "") + ":" + (ci.wb ? 1 : 0);
        logNote(ci.n, { q: ci.q || "", k: ci.ex ? "tool" : ci.wb ? "wb" : "q", t: ci.ex ? PC.TOOL_NAMES[ci.tool] || "" : "" });
        if (ST.seenNew && ST.seenNew !== nk && ST.editing !== ci.n) { fresh = true; arrived(ci.ex ? PC.TOOL_NAMES[ci.tool] || "A math tool" : ci.wb ? "A whiteboard" : "Check-in " + ci.n); }
        ST.seenNew = nk;
    } else if (ph === "steps" && r.stp) {
        const nk = "s" + r.stp.n; if (ST.seenNew !== nk) { fresh = !!ST.seenNew; if (fresh) arrived("Show Steps"); ST.seenNew = nk; }
    } else if (ph === "follow" && !ST.seenNew) ST.seenNew = "-";
    const ae = document.activeElement; ST.refocus = ae && ae.dataset && ae.dataset.bi != null ? +ae.dataset.bi : -1;
    const main = $("main"), keepY = ph === lastPh && !fresh ? window.scrollY : -1; lastPh = ph;
    main.style.minHeight = keepY > 0 ? main.offsetHeight + "px" : ""; main.textContent = "";
    const card = el("section", "pcard" + (fresh ? " lnfresh" : "")); main.append(card);
    paint(card, ph, r, m, ci);
    /* Same screen, new words: stay where the student was reading. */
    if (keepY > 0) { main.style.minHeight = ""; if (Math.abs(window.scrollY - keepY) > 1) window.scrollTo(0, keepY); }
}
let lastPh = "";
function paint(card, ph, r, m, ci) {
    if (ph === "code") return codeStep(card);
    if (ph === "gone") { card.append(el("h1", null, "Live notes are over"), el("p", "plead", "Nice work today. You can close this tab.")); return; }
    if (ph === "wait") { card.classList.add("lnwait"); card.append(el("div", "lnpulse"), el("h1", null, "Waiting for your teacher"), el("p", "plead", "Keep this page open. You'll join as soon as live notes start."), el("p", "pnote", "Code " + ST.code), btn("pbtn ghost", "Use a different code", () => { stopAll(); ST.code = ""; ST.waiting = false; store.set("code", ""); draw(true); })); return; }
    if (ph === "load") { card.append(el("h1", null, "Connecting…"), el("p", "plead", "Hang on a second.")); note(card); return; }
    if (ph === "name" || ph === "joining") return nameStep(card, ph === "joining");
    if (ph === "ci") return ci.ch ? voteView(card, ci) : ci.cm && PC.isTool(ci.tool) ? pointView(card, ci) : checkView(card, ci);
    if (ph === "lad") return ladView(card, r.lad, m.ld);
    if (ph === "tool") return toolView(card, ci);
    if (ph === "steps") return stepsView(card, r.stp);
    if (ph === "sent") return sentView(card, ci);
    if (ph === "fb") return fbView(card);
    followView(card);
}
function note(card) { const n = el("p", "pnote err", ST.err); n.id = "pnote"; n.setAttribute("role", "alert"); card.append(n); }

function codeStep(card) {
    card.append(el("h1", null, "Live notes"), el("p", "plead", "Type the code on the board."));
    const f = el("form", "pform"), inp = el("input", "pcode");
    inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.maxLength = 6; inp.placeholder = "000000"; inp.setAttribute("aria-label", "Code");
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, "").slice(0, 6); };
    const go = el("button", "pbtn go", ST.busy ? "Joining…" : "Join"); go.type = "submit"; go.disabled = ST.busy;
    f.onsubmit = (e) => { e.preventDefault(); const c = inp.value.trim(); if (!V.validRoomCode(c)) { ST.err = "Codes have 6 digits."; draw(true); return; } join(c); };
    f.append(inp, go); card.append(f); note(card); setTimeout(() => inp.focus(), 0);
}
function pickName(p) {
    if (ST.joining) return;
    ST.joining = true; ST.err = ""; store.set("name-" + ST.code, JSON.stringify(p)); draw(true);
    send(p.ni != null ? { ni: p.ni } : { nm: p.nm });
    setTimeout(() => { if (ST.joining && !(ST.me && ST.me.nm)) { ST.joining = false; ST.err = "Your teacher's Remote didn't answer. Try again, or tell your teacher."; draw(true); } }, 12000);
}
function nameStep(card, joining) {
    const r = ST.room || {};
    card.classList.add("wide", "lnname");
    card.append(el("p", "lnkicker", "Live notes" + (r.per ? " · " + r.per + " period" : "")), el("h1", null, r.title || "Today's notes"));
    if (joining) { card.append(el("p", "plead", "Joining…")); note(card); return; }
    let saved = null; try { saved = JSON.parse(store.get("name-" + ST.code) || "null"); } catch (e) { saved = null; }
    if (r.mode === "roster") {
        const taken = new Set(r.taken || []);
        if (saved && saved.ni != null && r.names && r.names[saved.ni] === saved.nm && !taken.has(saved.ni)) {
            const me = btn("pbtn go lnme", "I'm " + saved.nm, () => pickName({ ni: saved.ni, nm: saved.nm }));
            card.append(me, el("p", "pnote", "Not you? Tap your name below."));
        } else card.append(el("p", "plead", "Tap your name."));
        const list = el("div", "pnames");
        (r.names || []).forEach((n, i) => { const b = btn("pname", n, () => pickName({ ni: i, nm: n })); if (taken.has(i)) { b.disabled = true; b.title = "Already in"; } list.append(b); });
        card.append(list, el("p", "pnote", "Is your name greyed out or missing? Tell your teacher."));
    } else {
        card.append(el("p", "plead", "Type your first name and last initial."));
        const f = el("form", "pform"), inp = el("input", "ptext"); inp.maxLength = 20; inp.autocomplete = "off"; inp.placeholder = "Ava R."; inp.setAttribute("aria-label", "Your first name and last initial"); inp.value = ST.typed || (saved && saved.nm) || "";
        const go = el("button", "pbtn go", "Join"); go.type = "submit";
        f.onsubmit = (e) => { e.preventDefault(); const n = V.cleanTyped(inp.value); ST.typed = inp.value; if (!n) { ST.err = "Type your first name and last initial."; draw(true); return; } pickName({ nm: n }); };
        f.append(inp, go); card.append(f); setTimeout(() => inp.focus(), 0);
    }
    note(card);
}
function followView(card) {
    const r = ST.room, now = r.now;
    card.classList.add("wide", "lnfollow");
    card.append(el("p", "lnkicker", r.title || "Live notes"));
    if (now && now.q) {
        const box = el("div", "lncard");
        box.append(el("p", "lnkind", now.k || ""));
        if (now.f && !now.f.sh) fillCard(box, now); else box.append(mathEl("p", "lnq", now.q));
        if (now.f && now.f.sh) fillDone(box, now);
        if (now.l && now.l.length) { const ol = el("div", "lnlines"); now.l.forEach((t, i) => { const row = mathEl("p", "lnline" + (i === now.l.length - 1 ? " new" : ""), t); ol.append(row); }); box.append(ol); }
        if (now.a) box.append(mathEl("p", "lnans", "Answer: " + now.a));
        card.append(box);
        card.append(el("p", "plead", now.f && !now.f.sh ? "Fill it in on your paper notes too. When your teacher sends a problem, it pops up here." : "Write it on your paper notes. When your teacher sends a problem, it pops up here."));
    } else {
        const hi = el("div", "lnhello");
        hi.append(el("div", "lnradar"), el("h1", null, "You're in, " + firstName(ST.me.nm) + "!"), el("p", "plead", "Keep this page open. When your teacher sends a problem or a tool, it pops up here."));
        card.append(hi);
    }
    todayList(card);
    note(card);
}
/* ---------- fill in the blanks (Dec 3): a notes card with blanks gets a typing box in each. Check marks each one;
   right ones stay, so a student fixes only what's left. Nothing is marked here: the teacher's Remote checks the words. ---------- */
function myFill(f) { const m = ST.me && ST.me.fl; return m && m.id === f.id ? m : null; }
function fillCard(box, now) {
    const f = now.f, mine = myFill(f);
    if (!ST.fill || ST.fill.id !== f.id) ST.fill = { id: f.id, t: (mine && mine.t.slice()) || [] };
    if (ST.fillBusy && mine && mine.n >= ST.fillBusy.n) ST.fillBusy = null;
    const busy = !!(ST.fillBusy && ST.fillBusy.id === f.id);
    const q = el("p", "lnq lnfillq"), parts = String(now.q || "").split("_____"), boxes = [];
    parts.forEach((s, i) => {
        if (s) q.append(mathEl("span", null, s));
        if (i >= parts.length - 1 || i >= f.n) return;
        const ok = mine ? mine.ok[i] : null, inp = el("input", "lnblank" + (ok > 0 ? " ok" : ok === 0 ? " no" : ok === -1 && mine ? " empty" : ""));
        inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off"); inp.maxLength = 40;
        inp.dataset.bi = i; inp.setAttribute("aria-label", "Blank " + (i + 1) + " of " + f.n + (ok > 0 ? ", right" : ok === 0 ? ", not right yet" : ""));
        inp.value = (ok > 0 && mine ? mine.t[i] : ST.fill.t[i]) || "";
        inp.size = Math.max(6, Math.min(18, inp.value.length + 2));
        if (ok > 0) inp.readOnly = true;
        inp.oninput = () => { ST.fill.t[i] = inp.value; inp.size = Math.max(6, Math.min(18, inp.value.length + 2)); if (inp.classList.contains("no")) inp.classList.remove("no"); };
        inp.onkeydown = (e) => { if (e.key !== "Enter") return; e.preventDefault(); const nx = boxes.slice(i + 1).find((b) => !b.readOnly); if (nx) nx.focus(); else checkFill(f); };
        boxes.push(inp); q.append(inp);
    });
    box.append(q);
    const all = mine && mine.ok.every((o) => o > 0), got = mine ? mine.ok.filter((o) => o > 0).length : 0;
    const row = el("div", "lnfillrow");
    if (!all) { const go = btn("pbtn go lnfillgo", busy ? "Checking…" : mine ? "Check again" : "Check", () => checkFill(f)); go.disabled = busy; row.append(go); }
    const msg = !mine ? (f.n === 1 ? "Type the missing word, then tap Check." : "Type the " + f.n + " missing words, then tap Check.")
        : all ? (f.n === 1 ? "Right!" : "All " + f.n + " right!") : got + " of " + f.n + " right. " + fixLine(mine.ok);
    row.append(el("p", "lnfillmsg" + (all ? " ok" : ""), msg));
    box.append(row);
    const sp = mine ? mine.sp.filter(Boolean) : [];
    if (sp.length) box.append(el("p", "pnote lnfillsp", "Close enough. It's spelled " + sp.join(", ") + "."));
    const want = ST.refocus >= 0 ? boxes[ST.refocus] : null;
    if (want && !want.readOnly) setTimeout(() => { want.focus(); const L = want.value.length; try { want.setSelectionRange(L, L); } catch (e) { /* not a text box */ } }, 0);
}
function fixLine(ok) {
    const no = ok.filter((o) => o === 0).length, empty = ok.filter((o) => o === -1).length, one = (n, w) => (n === 1 ? "the " + w + " one" : "the " + w + " ones");
    return (no && empty ? "Fix the red ones and fill in the empty ones" : no ? "Fix " + one(no, "red") : "Fill in " + one(empty, "empty")) + ", then check again.";
}
function checkFill(f) {
    const t = Array.from({ length: f.n }, (x, i) => String(ST.fill.t[i] || "").trim().slice(0, 40));
    if (!t.some(Boolean)) { ST.err = f.n === 1 ? "Type a word in the blank first." : "Type in at least one blank first."; draw(true); return; }
    const mine = myFill(f); ST.err = ""; ST.fillBusy = { id: f.id, n: (mine ? mine.n : 0) + 1 };
    send({ k: { n: Date.now(), to: "fill", g: [f.id].concat(t) } });
    setTimeout(() => { if (ST.fillBusy && ST.fillBusy.id === f.id) { ST.fillBusy = null; ST.err = "Your teacher's Remote didn't answer. Try Check again."; draw(true); } }, 10000);
    draw(true);
}
/** Once the board shows the words: how this student did, if they checked. */
function fillDone(box, now) {
    const mine = myFill(now.f); if (!mine) return;
    const got = mine.ok.filter((o) => o > 0).length;
    box.append(el("p", "lnfillmsg" + (got === now.f.n ? " ok" : ""), got === now.f.n ? "You got " + (now.f.n === 1 ? "it" : "all " + now.f.n) + "." : "You got " + got + " of " + now.f.n + ". The words are filled in above."));
}
const firstName = (nm) => String(nm || "").split(/\s+/)[0];
/** Today: each check-in this period, with how it went. Tap one to see it again. */
function todayList(card) {
    const rows = LOG.filter((x) => x.k !== "tool" && (x.q || x.k === "wb"));
    if (!rows.length) return;
    const wrap = el("section", "lntoday"); wrap.setAttribute("aria-label", "Today's check-ins");
    const right = rows.filter((x) => x.ok === 1).length, closed = rows.filter((x) => x.ok === 1 || x.ok === -1).length;
    const head = el("div", "lntodayhead"); head.append(el("h2", null, "Today"), el("span", "lntodaysum", closed ? right + " of " + closed + " right" : rows.length + (rows.length === 1 ? " check-in" : " check-ins")));
    wrap.append(head);
    const list = el("div", "lntodaylist");
    rows.slice().reverse().forEach((x) => {
        const d = el("details", "lnti " + (x.ok === 1 ? "ok" : x.ok === -1 ? "miss" : x.y ? "sent" : "open"));
        const sm = el("summary");
        sm.append(el("span", "lntimark", x.ok === 1 ? "✓" : x.ok === -1 ? "↺" : x.y ? "•" : "–"), el("span", "lntin", x.k === "wb" ? "Whiteboard" : "Check-in " + x.n));
        const qline = x.k === "wb" ? el("span", "lntiq", "Drawing") : mathEl("span", "lntiq", x.q); sm.append(qline);
        d.append(sm);
        const body = el("div", "lntibody");
        if (x.q) body.append(mathEl("p", "lntifull", x.q));
        const line = (label, v, cls) => { const p = el("p", "lntirow " + (cls || "")); p.append(el("small", null, label)); p.append(v ? mathEl("b", null, v) : el("b", null, "—")); body.append(p); };
        line("You answered", x.y || "", x.ok === -1 ? "no" : x.ok === 1 ? "yes" : "");
        if (x.ok === -1 && x.a) line("The answer", x.a, "key");
        if (x.uf) body.append(el("p", "pnote", "Your teacher moved on before you submitted. What you had was sent."));
        else if (!x.y) body.append(el("p", "pnote", "You didn't send this one."));
        d.append(body); list.append(d);
    });
    wrap.append(list); card.append(wrap);
}
function setHelp(b) { b.classList.toggle("on", ST.help); b.setAttribute("aria-pressed", String(ST.help)); b.textContent = ST.help ? "✋ Your teacher knows you're stuck" : "✋ I'm stuck"; }
function toggleHelp() { ST.help = !ST.help; send({ k: { n: Date.now(), to: "help", g: ST.help ? "1" : "0" } }); const h = $("helpBtn"); if (h) setHelp(h); }
/* ---------- a quick vote (Dec 3): tap a choice, then how sure. The vote can change until the teacher closes it. ---------- */
function voteView(card, ci) {
    if (ST.voteFor !== ci.n) { ST.voteFor = ci.n; ST.vote = ""; ST.sure = 0; }
    const m = ST.me, got = m.got && m.got.q === ci.n ? m.got.y : "", mine = ST.vote || got;
    card.classList.add("wide", "lnvote");
    const top = el("div", "pqtop"); top.append(el("span", "pchip lnchip", (ci.ws ? "Next step · Check-in " : "Quick vote · Check-in ") + ci.n)); card.append(top);
    card.append(mathEl("p", "pq lnvq", ci.q));
    // "What's the next line?": the work so far, then the four lines to pick from
    if (Array.isArray(ci.ws) && ci.ws.length) {
        const wk = el("div", "lnsofar"); wk.append(el("small", null, "The work so far"));
        ci.ws.forEach((t) => wk.append(mathEl("p", "lnwl", String(t))));
        card.append(wk, el("p", "lnvask", "What's the next line?"));
    }
    const grid = el("div", "lnvgrid"); grid.setAttribute("role", "group"); grid.setAttribute("aria-label", "Your answer");
    ci.ch.forEach((c, i) => {
        const b = btn("lnvopt" + (mine === c ? " on" : ""), null, () => castVote(ci, c));
        const t = el("span", "lnvt"); t.append(V.mathText(c));
        b.append(el("b", "lnvl", "ABCDE"[i]), t); b.setAttribute("aria-pressed", String(mine === c)); b.setAttribute("aria-label", "ABCDE"[i] + ": " + c);
        grid.append(b);
    });
    card.append(grid);
    if (mine) {
        const box = el("div", "lnvsure"); box.append(el("p", "lnvsh", "How sure are you?"));
        const row = el("div", "lnvsr");
        [[3, "Sure"], [2, "Kind of"], [1, "Guessing"]].forEach(([v, t]) => {
            const b = btn("lnvs" + (ST.sure === v ? " on" : ""), t, () => { ST.sure = v; send({ k: { n: Date.now(), to: "sure", g: String(v) } }); draw(true); });
            b.setAttribute("aria-pressed", String(ST.sure === v)); row.append(b);
        });
        box.append(row); card.append(box);
        card.append(el("p", "pnote", got === mine ? "Your vote is in. You can change it until your teacher closes the vote." : "Sending your vote…"));
    } else card.append(el("p", "plead lnvhint", ci.ws ? "Tap the line that comes next." : "Tap your answer."));
    note(card);
}
function castVote(ci, c) {
    ST.vote = c; ST.err = "";
    send({ a: { n: Date.now(), q: ci.n, t: CK.sendText(c, ci.ch) } }).then((ok) => { if (ok && ST.sure) send({ k: { n: Date.now(), to: "sure", g: String(ST.sure) } }); });
    draw(true);
}
const goLabel = (ci) => ci.wb ? "Send to my teacher" : "Submit";
function checkView(card, ci) {
    if (ST.padFor !== ci.n) { pad.clear(); ST.padFor = ci.n; ST.help = false; ST.answer = draftBack(ci.n); }
    card.classList.add("qview"); document.body.classList.add("qmode");
    const qc = el("div", "pqcard"), left = el("div", "pqleft"), top = el("div", "pqtop");
    top.append(el("span", "pchip lnchip", ci.wb ? "Whiteboard" : "Check-in " + ci.n));
    const hb = btn("pbtn ghost lnhelp", "", toggleHelp); hb.id = "helpBtn"; setHelp(hb); top.append(hb);
    // A blank whiteboard (no problem): the pad is theirs to draw on, and sending it is up to them.
    left.append(top, ci.wb ? el("p", "plead lnwbhint", "Your whiteboard. Draw or write on it, then tap Send when your teacher asks.") : mathEl("p", "pq", ci.q));
    if (!ci.wb && ci.q) left.append(esLine(ci.q, (t) => mathEl("p", null, t)));   // Aa > Español: the problem in Spanish too
    const right = el("div", "pqright");
    const f = el("form", "pform ans"), bx = ci.wb ? null : boxFor(ci.f, ST.answer, (t) => { ST.answer = t; });
    let inp = null;
    if (ci.wb) {   // a blank whiteboard: a plain line for a note
        inp = el("input", "ptext"); inp.maxLength = 80; inp.autocomplete = "off"; inp.placeholder = "Answer or note (optional)"; inp.setAttribute("aria-label", "Answer or note"); inp.value = ST.answer;
        inp.oninput = () => { ST.answer = inp.value; draftSoon(); };
    }
    const go = el("button", "pbtn go", ST.sentQ === ci.n ? "Sending…" : goLabel(ci)); go.type = "submit"; go.id = "goBtn"; go.disabled = ST.sentQ === ci.n;
    f.onsubmit = (e) => {
        e.preventDefault(); const say = (msg) => { ST.err = msg; const n = $("pnote"); if (n) n.textContent = msg; };
        const r = bx ? bx.box.read() : { t: inp.value.trim() }; if (r.err && !r.blank) { say(r.err); return; }
        const t = r.err ? "" : r.t;
        if (ci.work && !pad.shown()) { say("Show your work on the pad first, then submit."); return; }
        if (!t && !pad.shown()) { say(ci.wb ? "Draw or write something on the whiteboard first." : "Answer it or show your work first."); return; }
        if (ST.sentQ === ci.n) return;
        ST.sentQ = ci.n; ST.err = ""; go.disabled = true; go.textContent = "Sending…";
        const img = pad.image(); pad.sent(); ST.sentImg = img ? { n: ci.n, src: img } : null; send({ a: { n: Date.now(), q: ci.n, t: t.slice(0, 80) }, img, iq: ci.n, it: Date.now() });
        setTimeout(() => { if (ST.sentQ === ci.n) { ST.sentQ = 0; ST.err = "Your teacher's Remote didn't answer. Try Submit again, or tell your teacher."; draw(true); } }, 10000);
    };
    f.append(bx ? bx.box.el : inp, go); right.append(f); right.append(bx ? bx.keys : mathKeys(() => inp)); note(right);
    qc.append(left, right); top.append(foldBtn(qc));
    const host = el("div", "wbpaper ppaper"); host.id = "padhost"; host.dataset.q = String(ci.n); host.dataset.tool = ci.tool || "";
    host.append(el("p", "ptag", ci.wb ? "Your whiteboard" : ci.work ? "Show your work here (needed to submit)" : "Show your work here"));
    if (PC.isTool(ci.tool)) {
        // The tool beside the work pad (js/followDuo.js): the student picks the bigger side; on a narrow screen, one at a time.
        const D = toolDuo({ toolName: PC.TOOL_NAMES[ci.tool], tab: ST.tab, big: store.get("big"), onTab: (v) => { ST.tab = v; }, onBig: (v) => store.set("big", v) });
        mountTool(D.tool, ci.tool, ci.ts, "c" + ci.n + ci.tool, (t) => { if (bx) bx.put(String(t).slice(0, 80)); });
        card.append(qc); D.duo.append(host); card.append(D.bar, D.duo); pad.mount(host); return;
    }
    floatOn(card, host, qc);
}
/* Dec 5 (Eddie): the problem card floats over the top-left of a full-height whiteboard, like the lesson card on the
   board's whiteboard (css/padbar.css; phones keep it stacked above the pad). It folds to a small tab. */
function floatOn(card, host, qc) {
    if (window.innerWidth < 700) { card.append(qc, host); pad.mount(host); return; }   // a phone: problem above the pad, as before
    card.classList.add("lnfloat"); card.append(host); pad.mount(host); host.append(qc);
    qc.classList.toggle("folded", !!ST.qFold);
}
function foldBtn(qc) {
    const b = el("button", "lnfold", ST.qFold ? "Show problem" : "Hide"); b.type = "button";
    b.setAttribute("aria-expanded", String(!ST.qFold));
    b.onclick = () => { ST.qFold = !ST.qFold; qc.classList.toggle("folded", ST.qFold); b.textContent = ST.qFold ? "Show problem" : "Hide"; b.setAttribute("aria-expanded", String(!ST.qFold)); };
    return b;
}
/* ---------- the own-pace ladder (Dec 3): their own problem from one standard. Right moves them up a level; a miss gets
   one more try; a second miss shows the answer and gives an easier one. The teacher's Remote checks each answer. ---------- */
const RUNGS = ["On-ramp", "On level", "Stretch"];
function ladView(card, lad, ld) {
    const key = lad.n + ":" + ld.k;
    if (ST.padFor !== "L" + key) { pad.clear(); ST.padFor = "L" + key; ST.ladAns = draftBack(ST.padFor); }
    if (ST.ladBusy && (ST.ladBusy.key !== key || ST.ladBusy.tries !== ld.tries)) ST.ladBusy = null;
    const busy = !!ST.ladBusy;
    card.classList.add("qview", "lnlad"); document.body.classList.add("qmode");
    const qc = el("div", "pqcard"), left = el("div", "pqleft"), top = el("div", "pqtop");
    top.append(el("span", "pchip lnchip", "Ladder · " + lad.std));
    const meter = el("div", "lnrungs"); meter.setAttribute("aria-label", "Level: " + RUNGS[ld.lv - 1] + ", " + ld.right + " right");
    [3, 2, 1].forEach((lv) => { const r = el("span", "lnrg" + (lv === ld.lv ? " on" : lv < ld.lv ? " below" : "")); r.append(el("i"), el("small", null, RUNGS[lv - 1])); meter.append(r); });
    const sc = el("span", "lnladright"); sc.append(el("b", null, String(ld.right)), el("small", null, " right")); top.append(meter, sc);
    left.append(top);
    const fb = ld.fb;
    if (fb) {
        const f = el("div", "lnladfb " + (fb.ok ? "ok" : fb.again ? "again" : "miss"));
        if (fb.ok) f.append(el("b", null, fb.up ? "Right! Up to " + RUNGS[fb.up - 1].toLowerCase() + "." : ld.lv === 3 ? "Right! Here's another stretch problem." : "Right! Here's the next one."));
        else if (fb.again) f.append(el("b", null, "Not quite. Check your work and try once more."));
        else { const t = el("span"); t.append(document.createTextNode("The answer was "), mathEl("b", null, String(fb.a || "").replace(/\.\s*$/, "")), document.createTextNode(fb.down ? ". Here's one a step easier." : ". Here's another one.")); f.append(t); }
        left.append(f);
    }
    left.append(ld.q ? mathEl("p", "pq", ld.q) : el("p", "plead", "Getting your problem…"));
    if (ld.q) left.append(esLine(ld.q, (t) => mathEl("p", null, t)));
    const right = el("div", "pqright");
    const form = el("form", "pform ans"), bx = boxFor(ld.f, ST.ladAns, (t) => { ST.ladAns = t; });
    const go = el("button", "pbtn go", busy ? "Checking…" : ld.tries ? "Check again" : "Check"); go.type = "submit"; go.disabled = busy || !ld.q;
    form.onsubmit = (e) => {
        e.preventDefault(); const r = bx.box.read(), t = r.err ? "" : r.t;
        if (!t) { ST.err = r.err && !r.blank ? r.err : "Answer it first."; const n = $("pnote"); if (n) n.textContent = ST.err; return; }
        if (ST.ladBusy) return;
        ST.err = ""; ST.ladBusy = { key, tries: ld.tries }; go.disabled = true; go.textContent = "Checking…";
        send({ k: { n: Date.now(), to: "lad", g: [lad.n, ld.k, t.slice(0, 80)] } });
        setTimeout(() => { if (ST.ladBusy && ST.ladBusy.key === key) { ST.ladBusy = null; ST.err = "Your teacher's Remote didn't answer. Try Check again."; draw(true); } }, 10000);
    };
    form.append(bx.box.el, go); right.append(form, bx.keys); note(right);
    qc.append(left, right); top.append(foldBtn(qc));
    const host = el("div", "wbpaper ppaper"); host.id = "padhost"; host.append(el("p", "ptag", "Work it out here"));
    floatOn(card, host, qc);
    if (ld.q && !busy) setTimeout(() => { if (document.activeElement === document.body || !document.activeElement) bx.box.focus({ preventScroll: true }); }, 0);
}
/** Keys for what a Chromebook keyboard can't type easily. They go in at the cursor, and the box keeps focus. */
const MATH_KEYS = [["−", "−"], ["²", "²"], ["³", "³"], ["√", "√"], ["π", "π"], ["/", "/"], ["(", "("], [")", ")"], ["≤", "≤"], ["≥", "≥"], ["°", "°"]];
function mathKeys(get) {
    const row = el("div", "lnkeys"); row.setAttribute("aria-label", "Math keys");
    MATH_KEYS.forEach(([t, v]) => {
        const b = btn("lnkey", t); b.setAttribute("aria-label", "Type " + t); b.tabIndex = -1;
        b.addEventListener("pointerdown", (e) => e.preventDefault());   // keep the answer box focused (and the phone keyboard up)
        b.onclick = () => {
            const inp = get(); if (!inp) return;
            const a = inp.selectionStart != null ? inp.selectionStart : inp.value.length, z = inp.selectionEnd != null ? inp.selectionEnd : a;
            const nv = (inp.value.slice(0, a) + v + inp.value.slice(z)).slice(0, inp.maxLength > 0 ? inp.maxLength : 80);
            inp.value = nv; inp.dispatchEvent(new Event("input", { bubbles: true })); const at = Math.min(a + v.length, nv.length);
            try { inp.setSelectionRange(at, at); } catch (e) { /* ok */ }
            inp.focus();
        };
        row.append(b);
    });
    return row;
}
/* ---------- a math tool from the board, this student's own copy ---------- */
let manip = null, TOOL = null;
function cssOnce(href) { if (document.querySelector('link[href="' + href + '"]')) return; const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.append(l); }
function loadManip() {
    if (!manip) { cssOnce("css/manip.css?v=36"); manip = import("./manipPanels.js?v=33").catch((e) => { manip = null; throw e; }); }
    return manip;
}
/** Put tool k in host. The student's copy hides the answer until they guess it (predict, then check). */
function mountTool(host, k, ts, key, use) {
    if (TOOL && TOOL.key === key) { host.append(TOOL.box); return; }
    const box = el("section", "card tool panel tool-mt lntoolcard tool-" + k); box.setAttribute("aria-label", PC.TOOL_NAMES[k]);
    const h = el("h3", null, PC.TOOL_NAMES[k]), inn = el("div", "in"); inn.append(el("p", "lntoolwait", "Opening…")); box.append(h, inn);
    TOOL = { key, box }; host.append(box);
    loadManip().then((m) => {
        if (!TOOL || TOOL.key !== key) return;
        const api = { S: { tools: { mt: {} } }, push: () => { m.mtBody(api, k); }, student: true, use: use || null };
        const start = PC.readStart(k, ts); if (start) api.S.tools.mt[k] = start;
        inn.textContent = ""; inn.append(m.mtBody(api, k));
    }, () => { inn.textContent = ""; inn.append(el("p", "lntoolwait", "The " + PC.TOOL_NAMES[k].toLowerCase() + " didn't load. Check the Wi-Fi.")); });
}
/* ---------- a point check-in (Dec 16, Plane explorer Phase 4, the class map) ----------
   Plane explorer or Number line zoom sent in Find it: a blank copy of the grid or the line, and Send my point. The tool
   never shows where the point is (no coordinates, no number), so the student can't nudge it until a label reads right;
   each tap tells this page where it is (use), and Send my point sends it as an ordinary check-in answer: one save.
   Where it was shows once the check-in closes ("You wrote (−5, 2)"). */
function pointView(card, ci) {
    if (ST.ptFor !== ci.n) { ST.ptFor = ci.n; ST.point = ""; }
    card.classList.add("wide", "lnexplorev", "lnpointv"); document.body.classList.add("tmode");
    const top = el("div", "lnexhead lnpthead"), ask = el("div", "lnptq");
    ask.append(el("span", "pchip lnchip", "Check-in " + ci.n), mathEl("p", "lnptask", ci.q));
    const go = el("button", "pbtn go lnptgo"); go.type = "button"; go.id = "goBtn"; ptBtn(go, ci);
    go.onclick = () => sendPoint(ci);
    top.append(ask, go); card.append(top);
    const tb = el("div", "lntoolhost big"); tb.id = "pthost"; tb.dataset.q = String(ci.n);
    mountTool(tb, ci.tool, ci.ts, "p" + ci.n + ci.tool, (t) => {
        ST.point = String(t || "").trim().slice(0, 80); ST.err = "";
        const n = $("pnote"); if (n) n.textContent = ""; const g = $("goBtn"); if (g) ptBtn(g, ci);
    });
    card.append(tb); note(card);
}
function ptBtn(go, ci) {
    const busy = ST.sentQ === ci.n;
    go.disabled = busy || !ST.point;
    go.textContent = busy ? "Sending…" : ST.point ? "Send my point" : ci.tool === "nlz" ? "Tap the line first" : "Tap the grid first";
}
function sendPoint(ci) {
    if (!ST.point || ST.sentQ === ci.n) return;
    ST.sentQ = ci.n; ST.err = ""; const g = $("goBtn"); if (g) ptBtn(g, ci);
    send({ a: { n: Date.now(), q: ci.n, t: ST.point } });
    setTimeout(() => { if (ST.sentQ === ci.n) { ST.sentQ = 0; ST.err = "Your teacher's Remote didn't answer. Tap Send my point again, or tell your teacher."; draw(true); } }, 10000);
}
/** A tool sent on its own: explore it. Nothing to submit; the teacher doesn't see what is done in it. */
function toolView(card, ci) {
    // Full height, like a check-in: a slim line on top and the tool filling the rest (its own card names it).
    card.classList.add("wide", "lnexplorev"); document.body.classList.add("tmode");
    const top = el("div", "lnexhead");
    top.append(el("span", "pchip lnchip", "Explore"), el("p", "lnexnote", "Your own copy from your teacher. Try things out. Nothing you do here is sent."));
    card.append(top);
    const tb = el("div", "lntoolhost big"); mountTool(tb, ci.tool, ci.ts, "x" + ci.n + ci.tool); card.append(tb);
    note(card);
}
/* ---------- Show Steps from the teacher, after a check-in ---------- */
let stepMods = null, stepPlayerNow = null;
function stepsView(card, stp) {
    const m = ST.me, fb = m.fb && m.fb.q === stp.n ? m.fb : null;
    card.classList.add("wide", "lnsteps");
    card.append(el("p", "lnkicker", "Show Steps · Check-in " + stp.n), mathEl("p", "lnq", stp.q));
    if (fb && fb.ok === false) card.append(el("p", "plead", "You wrote " + (fb.y || "no answer") + ". Watch each step, then fix it on your paper."));
    else if (fb && fb.ok === true) card.append(el("p", "plead", "You got it. Watch the steps to check your work."));
    if (stepPlayerNow) { try { stepPlayerNow.destroy(); } catch (e) { /* gone */ } stepPlayerNow = null; }
    if (stp.w && stp.w.ok) {
        const host = el("div", "lnstephost"); host.append(el("p", "lntoolwait", "Opening…")); card.append(host);
        cssOnce("css/steps.css?v=5");
        if (!stepMods) stepMods = import("./stepPlayer.js?v=6");
        stepMods.then((sp) => { if (!host.isConnected) return; host.textContent = ""; stepPlayerNow = sp.createStepPlayer(host, stp.w, {}); }, () => { host.textContent = "Show Steps didn't load. Check the Wi-Fi."; });
    } else if (stp.h && stp.h.length) {
        const ol = el("ol", "lnhints"); card.append(ol);
        let shown = 0;
        const more = btn("pbtn ghost", "Next step", () => { if (shown < stp.h.length) { const li = el("li"); li.append(V.mathText(stp.h[shown])); ol.append(li); shown++; } more.disabled = shown >= stp.h.length; more.textContent = shown >= stp.h.length ? "That's every step" : "Next step"; });
        card.append(more); more.click();
    }
    card.append(btn("pbtn go", "Back to the notes", () => { ST.seenSt = stp.n; ST.seenFb = stp.n; if (stepPlayerNow) { try { stepPlayerNow.destroy(); } catch (e) { /* gone */ } stepPlayerNow = null; } draw(true); }));
}
/** Your answer next to the answer, when a check-in comes back not right yet. */
function compare(card, y, a) {
    const g = el("div", "lnyk");
    const cell = (label, v, cls) => { const c = el("div", "lnykc " + cls); c.append(el("small", null, label)); c.append(v ? mathEl("b", null, v) : el("b", null, "No answer")); g.append(c); };
    cell("You wrote", y, "you"); if (a) cell("The answer", a, "key");
    card.append(g);
}
function burst(card) {
    const b = el("div", "lnburst"); b.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 14; i++) { const d = el("i"); d.style.setProperty("--a", (i * 360 / 14) + "deg"); d.style.setProperty("--d", (70 + (i % 3) * 22) + "px"); b.append(d); }
    card.append(b);
}
function sentView(card, ci) {
    const m = ST.me, fb = m.fb && m.fb.q === ci.n ? m.fb : null;
    card.classList.add("lnresult", fb ? (fb.ok === true ? "good" : fb.ok === false ? "miss" : "sentok") : "sentok");
    if (fb && fb.ok === true) { burst(card); card.append(el("div", "lncheck big", "✓"), el("h1", null, "Right!"), el("p", "plead", "You got it. Nice work.")); }
    else if (fb && fb.ok === false) { card.append(el("h1", null, "Not quite yet")); compare(card, fb.y || (m.got && m.got.y) || "", fb.a); card.append(el("p", "plead", "Look back at your work and find the step to fix.")); }
    else {
        card.append(el("div", "lncheck", "✓"), el("h1", null, "Sent!"), el("p", "plead", ci.cm ? "Your teacher has your point. Watch the board." : "Your teacher has your work."));
        // a point check-in keeps where the point is to itself until it closes (the class map shows first tries)
        if (m.got && m.got.y && !ci.cm) { const y = el("p", "lnyou"); y.append(el("small", null, "Your answer"), mathEl("b", null, m.got.y)); card.append(y); }
    }
    if (ST.sentImg && ST.sentImg.n === ci.n) { const im = el("img", "lnsentimg"); im.src = ST.sentImg.src; im.alt = "The work you sent"; card.append(im); }
    if (!fb) { const w = el("p", "lnwaitdots"); w.append(document.createTextNode("Waiting for your teacher"), el("span", "dots", "...")); card.append(w); }
    const row = el("div", "prow");
    row.append(btn("pbtn ghost", ci.wb ? "Keep drawing" : ci.cm ? "Move my point" : "Change my answer", () => { ST.editing = ci.n; draw(true); }));
    card.append(row);
    if (!fb) card.append(el("p", "pnote", "Your result shows here when the check-in closes."));
    note(card);
}
function fbView(card) {
    const f = ST.me.fb;
    card.classList.add("lnresult", f.ok === true ? "good" : f.ok === false ? "miss" : "sentok");
    if (f.ok === true) { burst(card); card.append(el("div", "lncheck big", "✓"), el("h1", null, "Check-in " + f.q + ": Right!"), el("p", "plead", "You got it" + (f.y ? " (" + f.y + ")" : "") + ". Nice work.")); }
    else if (f.ok === false) { card.append(el("h1", null, "Check-in " + f.q + ": not quite yet")); compare(card, f.y || "", f.a); card.append(el("p", "plead", "Fix it on your paper notes.")); }
    else card.append(el("h1", null, (f.wb ? "The whiteboard" : "Check-in " + f.q) + " is closed"), el("p", "plead", "Your teacher has your work."));
    card.append(btn("pbtn go", "Back to the notes", () => { ST.seenFb = f.q; draw(true); }));
}

/* ---------- start ---------- */
{
    const q = new URLSearchParams(location.search).get("code"), last = store.get("code");
    draw();
    if (q && V.validRoomCode(q)) join(q);
    else if (last && V.validRoomCode(last)) join(last);
}

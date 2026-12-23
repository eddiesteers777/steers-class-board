/* ==========================================
   Anchor Board — the student page for assignments (do.html, anchorboard.web.app/do?c=123456).
   Same sign-in as Vault Raid: no account and no password, an anonymous guest on this device only.
   A student types the code (or opens the link), taps their period and name, and works.

   Practice: one skill at a time, N right to master it. Instant feedback, a hint and another try after a miss,
     worked steps when the tries run out, and "Still stuck?" to see how it's done (that problem then doesn't count,
     and a fresh one comes up). A miss never takes points away.
   Quiz/test: one question per skill, saved as they go, then Turn in. No right or wrong on this page until the
     teacher releases results; this page never has the answer key.
   Corrections: only the questions this student missed on the test, with feedback.

   Every attempt is written to the student's own entry (asg/{code}/p/{guest}), so the teacher sees who is trying.
========================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { firebaseConfig } from "./firebaseConfig.js?v=1";
import { getAuth, signInAnonymously, onAuthStateChanged, setPersistence, browserLocalPersistence, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import * as FS from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import * as PK from "./peek.js?v=1";   // Dec 14: Student view (a practice run that saves nothing), see js/peek.js
const { initializeFirestore, connectFirestoreEmulator } = FS;
// Student view: the assignment itself is really read; everything else this page reads or writes stays in memory.
const { doc, getDoc, onSnapshot, setDoc, serverTimestamp } = PK.on ? PK.fsShim(FS, (path) => /^asg\/[0-9]{6}$/.test(path)) : FS;
PK.mark();
/* Dec 16 (Eddie: in Student view the work pad was an empty blue area on his laptop): the pad's paper is a large moving layer
   (will-change), and the Student view frame scales the whole page down. Some laptop graphics drop a layer like that inside
   a scaled frame. In Student view only, the paper is drawn as a plain layer; students' Chromebooks keep the fast one. */
if (PK.on) { const st = document.createElement("style"); st.textContent = "body.peek .pgrow>.padstage{will-change:auto}"; document.head.append(st); }
import * as FG from "./fullGate.js?v=1";   // Dec 15 (Eddie): full screen for student activities, see js/fullGate.js
import * as V from "./vaultCore.js?v=80";
import * as C from "./assignCore.js?v=53";
import * as SN from "./sameName.js?v=2";   // Dec 11 (test audit #1): a name picked on two Chromebooks
import { withFigures } from "./figures.js?v=4";
import * as RA from "./readAloud.js?v=5";
RA.mountReading();   // the Aa button: easy-read fonts and read-aloud speed, kept on this device
import { answerBox } from "./answerBox.js?v=14";
import { createStudentPad } from "./studentPad.js?v=10";
import * as W from "./padWork.js?v=5";
import { makeWallSend } from "./wallSend.js?v=3";   // Dec 22 (phase 4): the teacher's live wall of work pads
import { workCanvas } from "./workPic.js?v=1";   // Dec 22: her own test work, shown on her corrections
import * as GF from "./guessFlags.js?v=1";   // Dec 14: a few numbers per answer for the teacher's "Check this kid" flags
import { calcBox } from "./stuCalc.js?v=2";
import * as TT from "./testTools.js?v=1";   // Dec 15: multiplication chart and formula sheet
import * as AC from "./accom.js?v=2";
import { HUB_FN } from "./hubWords.js?v=2";   // Dec 17: the server that makes test corrections (op fix)
import * as CY from "./carry.js?v=2";   // Dec 11: what she did on her other Chromebooks   // Dec 11: accommodations (3 choices, read aloud, bigger text, breaks, calculator, extra time)

// Same project and app name as the Vault Raid page, so a Chromebook is the same guest in both.
const app = initializeApp(...PK.appArgs(firebaseConfig));
RA.hdVoice(app);   // Dec 16: Google's HD read-aloud voice (functions-voice/), see js/readAloud.js
const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
const auth = getAuth(app), db = initializeFirestore(app, appleTouch ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {   // local testing with the emulators only
    try {
        if (new URLSearchParams(location.search).has("emu")) sessionStorage.setItem("anchorboard-emu", "1");
        if (sessionStorage.getItem("anchorboard-emu")) { connectFirestoreEmulator(db, "127.0.0.1", 8080); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); }
    } catch (e) { /* storage blocked */ }
}
setPersistence(auth, browserLocalPersistence).catch(() => {});   // Student view: the same storage as the site's own sign-in (js/firebase.js), so the teacher stays signed in

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
/** "Problem 3" with the read-aloud speaker beside it. */
const qHead = (label, it) => { const h = el("div", "dqhead"), say = it ? RA.speakBtn(() => ({ q: it.q, choices: it.ch && it.ch.length >= 2 ? it.ch : null })) : null; h.append(el("p", "dqn", label)); if (say) h.append(say); return h; };
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, V.mathText)); return e; };   // Phase 6a: a graph or number line in the question is drawn
const local = { get: (k) => { try { return PK.ls.getItem("anchorboard-do-" + k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { PK.ls.setItem("anchorboard-do-" + k, v); } catch (e) { /* ok */ } } };
const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const ST = {
    uid: "", code: "", A: null, me: null, res: null, err: "", busy: false,
    step: "code",              // code → name → pass → home
    per: "", typing: false,
    view: "home", k: -1,        // home · work (practice skill k) · test
    fb: null,                   // feedback on the open problem: { kind: "right"|"again"|"out"|"stuck", hint, i }
    shownAt: 0, ex: false, q: 0, saved: "", passOk: false,
};
let unsubA = null, unsubMe = null, unsubR = null, unsubF = null, unsubX = null, unsubAc = null, unsubK = null, box = null;
/* Dec 5 (spec 3.5): a work pad under every problem. Each problem's work is saved to asg/{code}/w/{guest} so the teacher
   can replay it; the teacher's notes come back in asg/{code}/f/{guest}. */
const pad = createStudentPad({ grow: true, change: () => padChanged() }), WK = new Map();   // WK: this visit's work per problem, so a test question keeps its work
let padKey = "";
const wSize = new Map();   // saved size per problem, to stay under Firestore's 1 MB a document
const IT = new Map(), sentN = new Map();   // Dec 11: IT the math tools per problem; sentN how much of each problem's work is saved
function padFor(key) {
    if (padKey === key) return;
    if (padKey) { const ops = pad.work(); if (ops.length) WK.set(padKey, ops); IT.set(padKey, pad.items());
        if (ops.length > (sentN.get(padKey) || 0) && ST.A && ST.A.status === "open" && !(ST.me && ST.me.done && C.isTest(ST.A.type))) { if (batchWork()) queueWork(padKey); else saveWork(padKey); } }   // Dec 15: the question she leaves takes its unsaved work with it (no more saves every pause)
    padKey = key; const ops = WK.get(key);
    pad.setPaper((ST.A && ST.A.opts && ST.A.opts.pap) || "grid", true);   // Dec 16: the teacher's starting paper (the student can pick another)
    if (ops) pad.load(ops, W.strokesAt(ops)); else pad.clear();
    const its = IT.get(key); if (its && its.length) pad.setItems(its);
    // Dec 11: work kept on this Chromebook that never reached her teacher (she left first) goes now
    if (pad.work().length > (sentN.get(key) || 0)) { clearTimeout(svT); svT = setTimeout(sendWork, 2500); }
}
function padBox(prompt) {
    const host = el("div", "wbpaper ppaper dpad"); host.append(el("p", "ptag", prompt || "Show your thinking")); pad.mount(host); return host;
}
/** Save problems' work (merge, so other problems' work stays). keys: one key or a list; a list goes up in ONE save
    (it is all one document). Quiet on failure: the answer is what counts. */
function saveWork(keys) {
    if (!ST.me || !ST.code) return;
    const w = {}, went = [], at = Date.now();
    [].concat(keys).forEach((key) => {
        if (!key || w[key]) return;
        const ops = key === padKey ? pad.work() : WK.get(key) || []; if (!ops.length) return;
        WK.set(key, ops); const enc = W.encode(ops), n = W.size(enc);
        let total = n; wSize.forEach((v, k) => { if (k !== key) total += v; }); if (total > W.MAX_DOC) return; wSize.set(key, n);
        sentN.set(key, ops.length); went.push([key, ops.length]);
        w[key] = { o: enc.o, at, cut: enc.cut };
    });
    if (!went.length) return;
    setDoc(doc(db, "asg", ST.code, "w", ST.uid), { per: ST.me.per, ni: ST.me.ni, at, w }, { merge: true }).catch(() => { went.forEach(([key, n]) => { if (sentN.get(key) === n) sentN.delete(key); }); });
}
/* Dec 22 (phase 4): while the teacher has the live wall open, the open problem's new pen lines go to it as she writes
   (js/wallSend.js, the Realtime Database, which counts no saves). Off, and nothing loaded, the rest of the time. */
const wall = PK.on || !firebaseConfig.databaseURL ? null : makeWallSend({ app, url: firebaseConfig.databaseURL,
    emulator: (() => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !!sessionStorage.getItem("anchorboard-emu"); } catch (e) { return false; } })(),
    owner: () => (ST.A && ST.A.owner) || "",
    state() {
        const m = ST.me; if (!m || !ST.A || ST.A.status !== "open" || (m.done && C.isTest(ST.A.type)) || !padKey || !document.querySelector("#main .dfpad")) return null;
        return { u: ST.uid, n: m.ni, p: String(m.per || ""), k: padKey, ops: pad.work(), x: pad.ink().texts.join(" · ") };
    } });
/** Only the wall's mark changed on the assignment: nothing on her page moves. */
const onlyWall = (a, b) => { const t = (x) => JSON.stringify(Object.assign({}, x, { wall: 0 })); return !!a && a.wall !== b.wall && t(a) === t(b); };
/* Dec 16 (Eddie: 6,800 saves by 8:41 AM on exam day 2): on a quiz or test her board work went up once per question
   (with the answer, or when she moved on), so a 26-question exam cost about 26 work saves per student on top of her 26
   answer saves. Her work is one document, so it now waits and goes up together: at most once every 3 minutes, and at
   once when she turns it in, time runs out, the page goes to the background or closes, or she opens another
   assignment. Answers still save right away (they are the grade). This Chromebook keeps every stroke as she draws
   (drKeep), so a reload loses nothing. Practice and corrections are unchanged. */
const TEST_GAP = 180000, wDue = new Set();
let wT = 0;
const batchWork = () => !!(ST.A && C.isTest(ST.A.type) && !PK.on);
function queueWork(key) { if (!key) return; wDue.add(key); if (!wT) wT = setTimeout(flushWork, TEST_GAP); }
/** Every problem waiting (and the open one, if it has more than was saved) in one save. */
function flushWork() {
    clearTimeout(wT); wT = 0;
    if (padKey && pad.work().length > (sentN.get(padKey) || 0)) wDue.add(padKey);
    const keys = [...wDue].filter((k) => ((k === padKey ? pad.work() : WK.get(k) || []).length > (sentN.get(k) || 0))); wDue.clear();
    if (keys.length) saveWork(keys);
}

/* ---------- Dec 11 (Eddie: a student's corrections lost her progress each time she left and came back) ----------
   Work on the open problem was saved only when she tapped Check (Save on a test): her steps on the board, the math tools,
   the answer in the box, the "What went wrong?" words and the question she was on were gone once she left the page.
   Now this Chromebook keeps all of that as she works (one entry per assignment and student, in this browser only), the
   board's work also goes to her saved work a few seconds after she stops drawing and the moment she leaves the page, and
   coming back puts it all back on the question she was on. Nothing is checked or turned in for her. */
const DR_MAX = 1500000, DR_DAYS = 30;
const drName = () => "dr-" + ST.code + "-" + ST.uid;
let drCache = null, drFor = "", drT = 0, svT = 0, boxKey = "";
function drGet() {
    if (drFor !== drName()) { drFor = drName(); try { drCache = JSON.parse(local.get(drFor) || "null"); } catch (e) { drCache = null; }
        if (!drCache || typeof drCache !== "object") drCache = {}; if (!drCache.p || typeof drCache.p !== "object") drCache.p = {}; }
    return drCache;
}
function drWrite() {
    if (!ST.code || !ST.uid) return; const d = drGet(); d.at = Date.now();
    let s = JSON.stringify(d);
    while (s.length > DR_MAX) { const ks = Object.keys(d.p).sort((a, b) => (d.p[a].at || 0) - (d.p[b].at || 0)); if (!ks.length) break; delete d.p[ks[0]]; s = JSON.stringify(d); }
    local.set(drName(), s);
}
function drDrop() { try { PK.ls.removeItem("anchorboard-do-" + drName()); } catch (e) { /* ok */ } drCache = { p: {} }; drFor = drName(); }
/** Old drafts (a month untouched) are cleared so the Chromebook's storage stays small. */
function drPrune() {
    try { const old = Date.now() - DR_DAYS * 864e5;
        for (let j = PK.ls.length - 1; j >= 0; j--) { const k = PK.ls.key(j); if (!k || k.indexOf("anchorboard-do-dr-") !== 0) continue;
            let at = 0; try { at = +(JSON.parse(PK.ls.getItem(k) || "{}").at) || 0; } catch (e) { at = 0; } if (at < old) PK.ls.removeItem(k); } } catch (e) { /* storage blocked */ }
}
const hasBox = (b) => !!b && !!(b.choice || b.text || b.whole || b.top || b.bot || b.base || b.exp || (b.boxes || []).some(Boolean));
/** The open problem's work, math tools and answer, and the "What went wrong?" words, into this Chromebook's draft. */
function drKeep() {
    clearTimeout(drT); drT = 0; if (!ST.me || !ST.code || !ST.uid) return; const d = drGet();
    if (padKey && document.querySelector("#main .dfpad")) { const ops = pad.work(), its = pad.items(), e = d.p[padKey] || (d.p[padKey] = {});
        if (ops.length) e.o = W.encode(ops).o; else delete e.o; if (its.length) e.it = its; else delete e.it; e.at = Date.now(); }
    if (boxKey && box && box.el && box.el.isConnected) { const b = box.state(), e = d.p[boxKey] || (d.p[boxKey] = {}); if (hasBox(b)) e.b = b; else delete e.b; e.at = Date.now(); }
    if (ST.why) d.why = { k: ST.why.k, c: ST.why.c || "", t: ST.why.t || "" };
    drWrite();
}
/** After Check (or a saved test answer) the box starts fresh: drop that problem's answer from the draft. */
function drClearBox(key) { drKeep(); const e = drGet().p[key]; if (e && e.b) { delete e.b; drWrite(); } }
/** The draft answer for a problem: { b, at } or null. */
function drBox(key) { const e = drGet().p[key]; return e && hasBox(e.b) ? e : null; }
function drWhy(kid) { const w = drGet().why; return w && w.k === kid ? { k: kid, c: w.c || "", t: w.t || "" } : null; }
/** Where she is: the question on a test, or the skill or question open on practice and corrections. */
function drPos() {
    if (ST.pend || !ST.me || !ST.A || ST.step !== "home" || !ST.code || !ST.uid) return;
    const pos = C.isTest(ST.A.type) ? (ST.me.done ? null : { q: ST.q }) : ST.view === "work" && ST.k >= 0 && ST.curKid != null ? { kid: ST.curKid } : null;
    const d = drGet(); if (JSON.stringify(pos) === JSON.stringify(d.pos || null)) return; d.pos = pos; drWrite();
}
/** Coming back: open the question she was on (once her list of questions is here). */
function resume() {
    const p = ST.pend; if (!p || !ST.me || !ST.A) return;
    if (C.isTest(ST.A.type)) { ST.pend = null; if (!ST.me.done && p.q >= 0 && p.q < ST.A.skills.length) ST.q = p.q; return; }
    if (ST.view !== "home" || p.kid == null) { ST.pend = null; return; }
    const skills = mySkills(); if (!skills.length) return;   // corrections: her questions come a moment later
    ST.pend = null; const j = skills.findIndex((sk) => sk.kid === p.kid);
    if (j >= 0 && ST.A.status === "open" && C.livePaced(liveNow(), j) && !stateOf(skills[j]).mastered) { ST.view = "work"; ST.k = j; ST.fb = null; ST.ex = false; ST.shownAt = Date.now(); }
}
/* Dec 15 (Eddie: the free database's 20,000 saves a day ran out on exam day): her board work went up 4 seconds after
   every pause in drawing, about 3 saves a question on top of the answer. Now it goes up with the answer (Save / Check),
   when she moves to another question, when she leaves the page, and otherwise at most once a minute while she draws.
   This Chromebook still keeps every stroke as she draws (drKeep), so nothing is lost on a reload. Corrections keep the
   quick save (few students, and her work has to follow her to another Chromebook: js/carry.js). */
const WORK_GAP = 60000;
function padChanged() {
    clearTimeout(drT); drT = setTimeout(drKeep, 400);
    if (ST.A && ST.A.type === "fix") { clearTimeout(svT); svT = setTimeout(sendWork, 4000); } else if (!svT) svT = setTimeout(sendWork, batchWork() ? TEST_GAP : WORK_GAP);
}
function boxChanged() { clearTimeout(drT); drT = setTimeout(drKeep, 400); drawSaved(); }
/** The open problem's board work to her saved work, if there's more than what's saved. */
function sendWork() {
    clearTimeout(svT); svT = 0;
    if (!ST.me || !ST.A || ST.A.status !== "open" || (ST.me.done && C.isTest(ST.A.type))) { wDue.clear(); clearTimeout(wT); wT = 0; return; }
    if (batchWork()) { flushWork(); return; }   // Dec 16: a quiz or test sends everything waiting, in one save
    if (padKey && pad.work().length > (sentN.get(padKey) || 0)) saveWork(padKey);
}
/** Dec 11: board work she did on another Chromebook and hasn't checked yet, onto this one's problems. Work she drew here
    is never replaced (CY.takeWork); the open problem's board is redrawn only if it is still blank here. */
function carryWork() {
    const list = ST.cy && Array.isArray(ST.cy.w) ? ST.cy.w : []; let redo = "";
    list.forEach((x) => {
        if (!x || typeof x.k !== "string" || !x.o) return; const ops = W.decode(x.o); if (!ops.length) return;
        const open = x.k === padKey, have = open ? pad.work() : WK.get(x.k) || [];
        if (!CY.takeWork(have, ops)) return;
        WK.set(x.k, ops); if (open) redo = x.k;
    });
    if (redo && document.querySelector("#main .dfpad")) { padKey = ""; padFor(redo); }
}
function leaving() { if (drT || document.querySelector("#main .dfpad")) drKeep(); sendWork(); }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leaving(); });
window.addEventListener("pagehide", leaving);
drPrune();
/* Dec 11: opened inside another site (a Schoology course page) where this browser keeps no storage for it, the sign-in
   can't stay, so every visit starts over and work is lost. Say so on the top bar, with a full tab one tap away. */
(() => {
    let framed = true; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    let kept = false; try { PK.ls.setItem("anchorboard-do-t", "1"); kept = PK.ls.getItem("anchorboard-do-t") === "1"; PK.ls.removeItem("anchorboard-do-t"); } catch (e) { kept = false; }
    if (!framed || kept) return;
    const bar = document.querySelector(".pbar"), a = el("a", "dframe"); if (!bar) return;
    a.href = location.href; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>';
    a.append(el("span", null, "Open in a full tab so your work saves"));
    a.title = "Your work can't stay saved inside this page. Open it in a full tab."; a.addEventListener("click", () => { try { a.href = location.href; } catch (e) { /* ok */ } });
    bar.insertBefore(a, document.getElementById("who"));
})();
/** Dec 22: does this question need work on the pad before it saves? (the teacher can turn that off for one question) */
const workOn = (sk) => C.needsWork(ST.A, sk);
/* Dec 22 (phase 3 of the student screens audit): questions flagged to come back to, and answer choices crossed out. Both
   are kept in this Chromebook's draft (nothing goes to the database), so a reload keeps them and turning in clears them. */
const flagsOf = () => { const f = drGet().fl; return f && typeof f === "object" ? f : {}; };
function setFlag(k, on) { const d = drGet(), f = Object.assign({}, flagsOf()); if (on) f[k] = 1; else delete f[k]; d.fl = f; drWrite(); }
const crossFor = (key) => ({ out: (drGet().x || {})[key] || [], change: (list) => { const d = drGet(), x = Object.assign({}, d.x || {}); if (list.length) x[key] = list; else delete x[key]; d.x = x; drWrite(); } });
/* Dec 5: the assignment's calculator, if the teacher turned one on (Basic or Scientific). Kept open across problems. */
const calcSt = { open: false, line: "", ans: 0, out: "" };
// Dec 11: a student with the Calculator accommodation gets the basic one on a quiz or test that has none
const calcEl = () => { const k = C.calcOf(ST.A && ST.A.opts) || (accOn("calc") ? "basic" : ""); return k ? calcBox(k, calcSt) : null; };
/* Dec 15 (Eddie): a multiplication chart (the teacher's Everyone, or the accommodation) and a formula sheet (the teacher's
   pick for this assignment) beside the calculator. One open at a time; the open one stays open across questions. */
const ttSt = { open: "", hi: null, code: "" };
const toolsInto = (row) => {
    const o = (ST.A && ST.A.opts) || {}, code = ST.code || "";
    if (ttSt.code !== code) { ttSt.code = code; ttSt.open = ""; ttSt.hi = null; }
    TT.toolEls(calcEl(), calcSt, { mult: !!o.mult || accOn("mult"), ref: C.refOf(o) }, ttSt).forEach((e) => row.append(e));
};

/* Dec 11 (Eddie: "I want the whiteboard to take up the majority of the screen on all tests, quizzes, corrections"):
   a problem screen is whiteboard first. The page fills the window with no scrolling: a slim glass bar on top (what this is,
   the question numbers, Turn in), the problem and the answer in one panel, and the work pad across the rest.
   The panel floats over the board's top-left like the Live notes problem card (Eddie picked it Dec 11) and hides to one
   line so nothing covers the work. A phone stacks instead: bar, problem, board, answer. */
const ICO = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01M8.5 18.5h.01M12 18.5h.01"/>',
    done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 014.8 1c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 17.3h.01"/>',
    flag: '<path d="M6 21V4"/><path d="M6 4.5h11l-2.5 4 2.5 4H6"/>',
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    fold: '<path d="M6 15l6-6 6 6"/>', open: '<path d="M6 9l6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A9.8 9.8 0 0112 5c5.5 0 9 7 9 7a16 16 0 01-3.2 4.1M6.6 6.6A16 16 0 003 12s3.5 7 9 7a9.6 9.6 0 004.3-1"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
    eye: '<path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7z"/><circle cx="12" cy="12" r="3"/>',
    cup: '<path d="M4 9h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 010 5H17"/><path d="M8 3v3M12 3v3"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 004 0"/>',
};
const ico = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + (ICO[n] || "") + "</svg>";
/** A button with an icon and a word (the word always shows; nothing hides behind a bare icon). */
function iBtn(cls, icon, text, fn) { const b = btn(cls, null, fn); b.innerHTML = ico(icon); b.append(el("span", null, text)); return b; }
const isFull = () => !!document.querySelector("#main .dfocus");
/** Dec 15 (Eddie's pick C): the test's question picker. nav holds every number button (their own click rules: pacing,
    show-work). Back and next press the neighbour's button; the middle opens the grid. */
function qPicker(nav, n, paceN) {
    const w = el("div", "dqpick"), at = ST.q, go = (j) => { const b = nav.children[j]; if (b) b.click(); };
    const prev = iBtn("dqstep", "back", "", () => go(at - 1)), next = iBtn("dqstep dqnext", "back", "", () => go(at + 1));
    prev.setAttribute("aria-label", "Previous question"); next.setAttribute("aria-label", "Next question");
    prev.disabled = at <= 0; next.disabled = at >= n - 1 || at + 1 >= paceN;
    const mid = btn("dqnow", null, () => { ST.qOpen = !ST.qOpen; paintQ(); });
    { const t = el("span"); t.append(el("i", "dqword", "Question "), (at + 1) + " of " + n); mid.append(t); mid.setAttribute("aria-label", "Question " + (at + 1) + " of " + n + ", see all questions"); } mid.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>');
    mid.setAttribute("aria-haspopup", "true");
    const pop = el("div", "dqgrid"), left = [...nav.children].filter((b) => !b.classList.contains("has")).length;
    pop.append(el("p", "dqlegend", (left ? left + " left · blue = answered" : "All answered · tap one to check it") + " · flag = come back to it"), nav);
    w.append(prev, mid, next, pop);
    const paintQ = () => { pop.hidden = !ST.qOpen; mid.setAttribute("aria-expanded", String(!!ST.qOpen)); w.classList.toggle("open", !!ST.qOpen); if (ST.qOpen) { const on = nav.querySelector(".dnq.on") || nav.firstChild; if (on) on.focus({ preventScroll: true }); } };
    paintQ(); return w;
}
// Dec 15: the question grid closes on Escape or a tap anywhere else
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ST.qOpen) { ST.qOpen = false; const w = document.querySelector("#main .dqpick"); if (w) { w.classList.remove("open"); w.querySelector(".dqgrid").hidden = true; w.querySelector(".dqnow").setAttribute("aria-expanded", "false"); w.querySelector(".dqnow").focus(); } } });
document.addEventListener("pointerdown", (e) => { if (!ST.qOpen || e.target.closest(".dqpick")) return; ST.qOpen = false; const w = document.querySelector("#main .dqpick"); if (w) { w.classList.remove("open"); w.querySelector(".dqgrid").hidden = true; w.querySelector(".dqnow").setAttribute("aria-expanded", "false"); } }, true);
/* Dec 15: on a test the page's top bar (name, Aa, "Open in a full tab") sits inside the test's bar, so the board gets that
   row. The same nodes move (their buttons keep working); they go back to the page bar on every other screen. */
const hdrKids = new Set();
function placeHdr() {
    const pbar = document.querySelector(".pbar"); if (!pbar) return;
    [...pbar.children].forEach((x) => { if (!x.classList.contains("pbrand")) hdrKids.add(x); });
    const slot = document.querySelector("#main .dfhdr");
    hdrKids.forEach((x) => (slot || pbar).append(x));
    document.body.classList.toggle("dslim", !!slot);
}
/** The whiteboard-first frame: { c, bar, q, dock, board }. Fill bar, q (the problem, scrolls if long) and dock (the answer).
    Dec 11 (Eddie: "put the options across the bottom of the page below the whiteboard"): the answer and Save are a strip
    under the board, so the floating card holds only the problem and hiding it never hides the answer. */
function frame(extra) {
    const c = card("wide dfocus" + (extra ? " " + extra : "")), bar = el("div", "dfbar"), side = el("div", "dfside"), q = el("div", "dfq"), dock = el("div", "dfdock"), board = el("div", "dfboard");
    if (ST.foldQ) side.classList.add("folded");
    side.append(q); c.append(bar, side, board, dock); c.classList.add("dnb"); noteDrag(c, side); return { c, bar, side, q, dock, board };
}
/* Dec 16 (Eddie picked "Open Notebook"): on a Chromebook the problem card is a sticky note over the paper
   (css/notebook.css). Drag it by its top line to see the paper under it; it stays where it was put until the page closes. */
const wideNow = () => !window.matchMedia || matchMedia("(min-width:700px)").matches;
function noteDrag(c, side) {
    const put = () => { if (ST.noteAt && wideNow()) { side.style.left = ST.noteAt.x + "px"; side.style.top = ST.noteAt.y + "px"; } else { side.style.left = side.style.top = ""; } };
    put();
    side.addEventListener("pointerdown", (e) => {
        if (!wideNow() || e.button || !e.target.closest(".dqhead") || e.target.closest("button,a,input,select,textarea")) return;
        const r0 = side.getBoundingClientRect(), cr = c.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top;
        let moved = false; try { side.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
        const move = (ev) => {
            const x = Math.round(Math.max(4, Math.min(cr.width - r0.width - 4, ev.clientX - cr.left - dx))), y = Math.round(Math.max(60, Math.min(cr.height - 60, ev.clientY - cr.top - dy)));
            if (!moved && Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) < 4) return;
            moved = true; side.classList.add("dnbdrag"); ST.noteAt = { x, y }; put();
        };
        const up = () => { side.classList.remove("dnbdrag"); side.removeEventListener("pointermove", move); side.removeEventListener("pointerup", up); side.removeEventListener("pointercancel", up); };
        side.addEventListener("pointermove", move); side.addEventListener("pointerup", up); side.addEventListener("pointercancel", up);
        e.preventDefault();
    });
}
/** The pad, as the board of the frame. prompt goes in the pad's corner tag. */
function boardPad(f, prompt) { const p = padBox(prompt); p.classList.add("dfpad"); f.board.append(p); return p; }
/** Dec 11 (Eddie: on some screens the choices took the panel and the problem was hard to see): long choices stack one to a
    row, short ones sit two to a row (css/do.css .dlong). */
function fitChoices(box) {
    const ch = box && box.el.querySelector(".pachoices.mc"); if (!ch) return;
    if ([...ch.querySelectorAll(".pacht")].some((t) => t.textContent.trim().length > 20)) ch.classList.add("dlong");
    // On a short screen the choices may scroll in their own list: a "More choices" pill shows while any are out of sight,
    // so no student misses C or D.
    const more = btn("dmore", null, () => ch.scrollBy({ top: Math.max(40, ch.clientHeight * .8), behavior: "smooth" }));
    more.innerHTML = ico("open"); more.append(el("span", null, "More choices")); more.hidden = true; ch.after(more);
    const look = () => { more.hidden = !(ch.scrollHeight - ch.scrollTop - ch.clientHeight > 6); };
    ch.addEventListener("scroll", look, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(look).observe(ch);
    requestAnimationFrame(look);
}
/** The problem card hides to one line (the same words as Live notes) so nothing covers the work. */
function foldBtn(f) {
    const b = iBtn("dffold", ST.foldQ ? "open" : "fold", ST.foldQ ? "Show problem" : "Hide", () => { ST.foldQ = !ST.foldQ; draw(); });
    b.setAttribute("aria-expanded", String(!ST.foldQ)); return b;
}

/* ---------- connecting ---------- */
async function signIn() {
    if (PK.on) return PK.teacher(auth);   // Student view: the teacher, never a new student guest
    if (auth.currentUser) return auth.currentUser.uid;
    await new Promise((r) => { const u = onAuthStateChanged(auth, () => { u(); r(); }); });
    if (auth.currentUser) return auth.currentUser.uid;
    return (await signInAnonymously(auth)).user.uid;
}
/** Dec 12 (Eddie: the student page isn't loading fast): sign-in starts while the code box is showing, so it is
    usually done by the time the code is typed (a new Chromebook's sign-in is two trips to the server). A failure here
    says nothing; open() asks again and shows the message. */
let signP = null;
const signInSoon = () => (signP = signP || signIn().catch((e) => { signP = null; throw e; }));
let openTok = 0;   // the latest open(): an answer that comes back for an earlier code is dropped
const mineRef = () => doc(db, "asg", ST.code, "p", ST.uid);
/* Dec 11 (Eddie: some students got into the test without typing its code): a quiz or test starts only after the
   student types its code on this device. A link, the QR code on "Show code big", a shared or saved link, or the code
   this Chromebook remembers from before opens the "type the code" card instead. Coming back to a test this device
   already started (its own entry) goes straight back in. typed: the code was typed here (or on the game page). */
let typedCode = "";
async function open(code, typed) {
    if (ST.code && ST.code !== code) sendWork();   // Dec 16: work waiting on the last assignment goes before this page moves on
    ST.err = ""; ST.busy = true; draw();
    if (typed) typedCode = code;
    try { ST.uid = await signInSoon(); }
    catch (e) { ST.busy = false; ST.err = (e && e.code) === "peek/signin" ? PK.SIGNIN_MSG : /operation-not-allowed|admin-restricted/.test((e && e.code) || "") ? "Student sign-in isn't turned on for this site yet. Tell your teacher." : "Couldn't connect. Check the Wi-Fi and try again."; draw(); return; }
    if (ST.code !== code) { dirty.forEach((q) => clearTimeout(saveRetries.get(q))); saveRetries.clear(); dirty.clear(); }
    clearFixKeyWait();
    [unsubA, unsubMe, unsubR, unsubF, unsubX, unsubAc, unsubK].forEach((u) => u && u()); unsubR = unsubF = unsubX = unsubAc = unsubK = null; ST.fxr = undefined; WK.clear(); wSize.clear(); IT.clear(); sentN.clear(); padKey = ""; boxKey = ""; ST.why = null; ST.pend = null; clearTimeout(drT); drT = 0;
    ST.acc = null; ST.accKey = ""; ST.meIn = false; ST.cy = ST.cyRaw = null; clockReset();
    ST.code = code; ST.A = null; ST.me = null; ST.res = null; ST.resR = ST.resK = null; ST.rIn = ST.kIn = ST.rErr = false; ST.kKey = ""; ST.resRAt = ST.resKAt = 0; clearFixKeyWait(); ST.cyState = "";
    // Dec 10 audit: each assignment starts clean. The "Go to your corrections" link opened corrections with the test's
    // step still "home" and no entry, so the page drew a skill list with no student and went blank.
    ST.step = "code"; ST.view = "home"; ST.k = -1; ST.fb = null; ST.ex = false; ST.q = 0; ST.paperEdit = false; ST.turning = ""; ST.ck = ""; ST.repick = false; ST.review = false; ST.tw = false;
    // Dec 12 (speed): their entry, their saved work and the assignment are asked for at the same time. They were asked
    // one after another, and each wait is a trip to the server (about 0.2 s on busy school wifi). The assignment is
    // still drawn only once their entry is in, so someone coming back lands on their work, not the name list.
    const tok = ++openTok, meP = getDoc(mineRef()).catch(() => null), wP = getDoc(doc(db, "asg", code, "w", ST.uid)).catch(() => null);
    const ready = (async () => {
        // Coming back: their own entry first, so they land on their work, not the name list.
        const s = await meP; if (tok !== openTok) return;
        if (s && s.exists()) { ST.me = Object.assign({ lg: [], ans: {} }, s.data()); ST.per = ST.me.per; ST.passOk = startedHere(ST.me); ST.meIn = true; }
        // Their saved work too, so coming back to a problem keeps what they already wrote (a save replaces that problem's work).
        const w = await wP; if (tok !== openTok) return;
        if (ST.me && w && w.exists()) Object.entries(w.data().w || {}).forEach(([k, v]) => { const ops = W.decode(v && v.o); if (ops.length) { WK.set(k, ops); wSize.set(k, W.size(v)); sentN.set(k, ops.length); } });
        // Dec 11: and what this Chromebook kept since (work not sent yet, the math tools, the answer, where she was)
        { const d = drGet(); Object.entries(d.p).forEach(([k, v]) => { if (!v) return; const ops = W.decode(v.o); if (ops.length > (WK.get(k) || []).length) WK.set(k, ops); if (Array.isArray(v.it) && v.it.length) IT.set(k, v.it); });
            ST.pend = d.pos || null; ST.why = d.why ? { k: d.why.k, c: d.why.c || "", t: d.why.t || "" } : null; }
    })();
    unsubA = onSnapshot(doc(db, "asg", code), async (s) => {
        await ready; if (tok !== openTok) return;
        ST.busy = false;
        if (!s.exists()) { ST.err = "No assignment has that code. Check it and try again."; ST.code = ""; ST.step = "code"; stop(); draw(); return; }
        const wasA = ST.A; ST.A = s.data(); if (wall) wall.hint(code, ST.A.wall);
        if (onlyWall(wasA, ST.A)) return;
        local.set("code", code);
        if (ST.step === "code") ST.step = ST.me ? "home" : mustType() ? "type" : "name";
        if (PK.on && !ST.me) peekMe();   // Dec 16 (Eddie): Student view opens straight into the work, no code and no name
        if (!unsubF) unsubF = onSnapshot(doc(db, "asg", code, "f", ST.uid), (f) => { ST.notes = f.exists() ? (f.data().m || {}) : {}; ST.sb = f.exists() ? (f.data().sb || {}) : {}; ST.ck = f.exists() ? f.data().ck || "" : ""; ST.cyRaw = f.exists() ? f.data().cy || null : null; ST.cy = cyOf(ST.cyRaw); carryWork(); draw(); }, () => {});
        // Dec 9: corrections made ahead keep each student's own questions (with the key) in their r doc, like a test result
        if ((C.isTest(ST.A.type) || ST.A.type === "fix") && !unsubR) unsubR = onSnapshot(doc(db, "asg", code, "r", ST.uid), (r) => {
            const data = r.exists() ? r.data() : null, at = resultAt(data);
            if (at < ST.resRAt) return;
            ST.resRAt = at; ST.resR = data; ST.rIn = true; ST.rErr = false; resPick(); watchFixKey(); draw();
        }, () => { ST.rIn = true; ST.rErr = true; watchFixKey(); draw(); });
        draw();   // Dec 6: draw() itself keeps what the student had in the answer box (the teacher's live controls change this doc)
    }, async () => { await ready; if (tok !== openTok) return; ST.busy = false; ST.err = "Couldn't open that assignment. Check the code."; ST.code = ""; ST.step = "code"; stop(); draw(); });
    await ready; if (tok !== openTok || !unsubA) return;   // a newer code, or this one was not found (stop() ran)
    unsubMe = onSnapshot(mineRef(), (s) => {
        if (!s.exists() || s.metadata.hasPendingWrites) return;
        const d = s.data(), had = !!ST.me;
        ST.me = Object.assign({ lg: [], ans: {} }, d); ST.meIn = true; watchAcc(); watchFixKey();
        if (ST.A && ST.A.fx && C.isTest(ST.A.type) && !d.done) wantFix(ST.code);   // Dec 17: turned in on another Chromebook? (her entry is on the server now)
        if (!ST.cy && ST.cyRaw) { ST.cy = cyOf(ST.cyRaw); if (ST.cy) carryWork(); }
        askCarry(ST.code);   // Dec 17: once her entry is on the server, her work on her other Chromebooks (the server copies it in)
        if (!had) { ST.per = d.per; if (ST.step === "name" || ST.step === "code" || ST.step === "type") ST.step = "home"; ST.passOk = startedHere(ST.me); draw(); }
        else if (!ST.passOk && startedHere(ST.me)) { ST.passOk = true; draw(); }   // the saved copy came in after a stale one
    }, () => {});
}
/** A quiz or test that takes answers, opened without its code typed on this device. */
function mustType() { return !PK.on && !!ST.A && C.isTest(ST.A.type) && ST.A.status === "open" && typedCode !== ST.code; }
/** Dec 11: the passcode counts as given only once the student has answered (or turned in). Picking a name saves the
    entry before the passcode, so a reload used to skip the passcode. */
function startedHere(m) { return !!m && (!!m.done || Object.keys(m.ans || {}).length > 0 || (m.lg || []).length > 0); }
function stop() { clearFixKeyWait(); if (wall) wall.stop(); [unsubA, unsubMe, unsubR, unsubF, unsubX, unsubAc, unsubK].forEach((u) => u && u()); unsubA = unsubMe = unsubR = unsubF = unsubX = unsubAc = unsubK = null; ST.accKey = ""; ST.kKey = ""; }

/** Write this student's entry (small: who they are plus their attempts).
    Dec 10 (test audit #8): an answer that changed goes up with the server's own time on it (st), so late credit doesn't
    depend on the Chromebook's clock. Only the answers that changed are sent (merge), so an answer saved on time is never
    stamped again later. k: the answer that just changed; full: replace every answer (the paper-score form). */
const dirty = new Set();
const saveRetries = new Map();
function retrySave(k) {
    clearTimeout(saveRetries.get(k)); saveRetries.set(k, setTimeout(() => {
        saveRetries.delete(k); if (dirty.has(k)) save(k);
    }, 4000));
}
function save(k, full) {
    const m = ST.me; if (!m) return Promise.resolve();
    if (k != null) dirty.add(String(k));
    const data = { per: m.per, ni: m.ni, nm: m.nm || "", at: Date.now(), lg: (m.lg || []).slice(-C.MAX_LOG), done: !!m.done };
    if (m.sub) data.sub = m.sub;
    if (m.tm) data.tm = m.tm;   // Dec 11: the clock's pauses and breaks
    if (full) ["t0", "sv"].forEach((f) => { if (m[f] != null) data[f] = m[f]; });   // a whole new entry keeps when the clock started (firestore.rules)
    const send = full ? [] : [...dirty]; dirty.clear();
    send.forEach((q) => clearTimeout(saveRetries.get(q)));
    send.forEach((q) => saveRetries.delete(q));
    if (full) data.ans = m.ans || {};
    else if (send.length) data.ans = Object.fromEntries(send.filter((q) => (m.ans || {})[q]).map((q) => [q, Object.assign({}, m.ans[q], { st: serverTimestamp() })]));
    ST.saved = "saving";
    return setDoc(mineRef(), data, full ? {} : { merge: true }).then(() => { ST.saved = dirty.size ? "saving" : "saved"; drawSaved();
        // Dec 11: the entry is on the server now (its own snapshot doesn't fire again for a write made here), so this
        // Chromebook can read its accommodations and start the clock
        if (!ST.meIn && ST.me === m) { ST.meIn = true; watchAcc(); watchFixKey(); if (ST.A && C.isTest(ST.A.type) && limMs()) startClock(); }
    }, (e) => {
        send.forEach((q) => { dirty.add(q); retrySave(q); });   // sent again in four seconds, or with the next answer
        ST.saved = "fail"; ST.err = /permission/.test((e && e.code) || "") ? (ST.A && ST.A.status !== "open" ? "This assignment is closed, so new answers can't be saved." : "Your answer couldn't be saved. Tell your teacher.") : "Not saved yet: check the Wi-Fi. Keep going; it will try again.";
        drawSaved(); draw();
    });
}
/* Dec 22 (student screens audit): a test said "Saved" while the answer in the box had not been sent, and on a blank
   question. This is the open question's own state: nothing there yet, changed since the last save, or the same as saved. */
function boxNow() {
    if (!ST.A || !C.isTest(ST.A.type) || !ST.me || ST.me.done || !box || !ST.shownIt) return "same";
    const r = box.read(), y = r.err ? "" : String(r.t || "").trim().slice(0, C.ANS_MAX), c = ANS()[ST.shownIt.k], was = (c && c.y) || "";
    if (r.err && !r.blank) return "new";
    return y === was ? (y ? "same" : "none") : "new";
}
function savedText() { const b = boxNow(); if (b === "new") return "Not saved yet"; if (b === "none" && ST.saved === "saved" && !dirty.size) return ""; return ST.saved === "fail" || dirty.size ? (ST.saved === "saving" ? "Saving…" : "Not saved yet") : ST.saved === "saved" ? "Saved" : ""; }
function drawSaved() { const n = document.querySelector(".dsaved"); if (n) n.textContent = savedText(); }

/* ---------- what this student has ---------- */
const seed = () => C.seedOf(ST.code, ST.me.per, ST.me.ni >= 0 ? "#" + ST.me.ni : String(ST.me.nm || "").toLowerCase());
const myKey = () => ST.me.per + "|" + (ST.me.ni >= 0 ? "#" + ST.me.ni : String(ST.me.nm || "").toLowerCase());
/** The skills this student works: all of them, or for corrections only the questions they missed (their exact problem). */
function mySkills() {
    const A = ST.A; if (!A) return [];
    if (A.type !== "fix") return A.skills.map((sk, k) => Object.assign({ k: k }, sk, { kid: k }));
    // Dec 5: corrections for a paper test: the standards they lost points on, each asking Correction Required (+ Add)
    if (C.isPaper(A)) { const e = myPaper(); if (!e.ok) return []; return C.paperPlanFor(A, e).map((p) => Object.assign({}, A.skills[p.k], { kid: p.k, need: p.need, n: p.n, w: 1, pin: -1 })); }
    if (C.fixAhead(A)) { const mine = ST.res; if (!mine || !Array.isArray(mine.q)) return [];
        return mine.q.map((k, j) => Object.assign({}, (mine.sk || {})[k] || A.skills[k], { kid: k, qn: (mine.n || [])[j], ty: Array.isArray(mine.y) ? String(mine.y[j] || "") : null, need: C.fixNeed(A), pin: mine.i[j] })).filter((sk) => sk.pool); }
    const mine = C.fixMine(A, ST.res, myKey()); if (!mine || mine === 1) return [];   // Dec 10 audit #4: their own doc first
    return mine.q.map((k, j) => Object.assign({}, A.skills[k], { kid: k, qn: (mine.n || [])[j], need: C.fixNeed(A), pin: mine.i[j] }));   // Correction Required (1 before Dec 5)
}
/** This student's paper-test entry (their numbers, or the teacher's fix of them). */
// Dec 10 (#10): the teacher's fix of these numbers is in this student's own doc (ST.res.pov), no longer on the public doc
const myPaper = () => { const pv = C.usesPriv(ST.A) && ST.res && ST.res.pov; return C.paperEntry(pv ? Object.assign({}, ST.A, { pov: { [myKey()]: pv } }) : ST.A, { key: myKey(), ans: ST.me.ans || {} }); };
/** A skill's name on the list: a test question for corrections of an Anchor Board test, else the skill. */
const skTitle = (sk) => (ST.A.type === "fix" && !C.isPaper(ST.A) ? "Question " + (sk.qn || sk.kid + 1) : sk.name);   // Dec 10 (test audit #12): the number it had on this student's test
const optsOf = () => Object.assign({}, C.DEFAULTS, ST.A.opts || {});
const localCheck = (sk) => (i, y) => C.isRight(C.itemAt(sk, i), y);
/* Dec 11 (Eddie: her corrections on a second Chromebook): her tries and saved answers here, plus the ones her other
   Chromebooks made (ST.cy, copied in by her teacher's Assignments page; see js/carry.js). Only what she does here is
   saved to this Chromebook's entry. */
let lgMemo = [null, null, null];
const LG = () => { const m = ST.me; if (!m) return []; if (lgMemo[0] !== m.lg || lgMemo[1] !== ST.cy) lgMemo = [m.lg, ST.cy, CY.withCarry(m.lg, ST.cy)]; return lgMemo[2]; };
const ANS = () => CY.ansCarry(ST.me.ans, ST.cy);
/** The carried copy, only on corrections, quizzes and tests (Dec 16), and only if it is for the name picked here (a re-picked
    name waits for a new one). */
const cyOf = (cy) => (cy && typeof cy === "object" && (realFix() || carryTest()) && ST.me && cy.key === myKey() ? cy : null);
/** Dec 16 (Eddie, exam day 2: a student on a different Chromebook saw a blank test while his screen showed her answers):
    a quiz or test shows her answers saved on her other Chromebooks too, and says so if she turned it in on one. */
const carryTest = () => !!(ST.A && C.isTest(ST.A.type) && !C.isPaper(ST.A));
const cyDone = () => !!(ST.cy && carryTest() && +ST.cy.done > 0);
const stateOf = (sk) => C.skillState(sk, sk.kid, LG(), optsOf(), localCheck(sk), C.creditOf(ST.A));
/** Dots and words for a skill: the high score (with a penalty the current score can be lower). */
const scoreWords = (s, o) => (C.penaltyOf(o) ? "Score " + fmtN(s.score) + " of " + s.need + (s.high > s.score ? " (best " + fmtN(s.high) + ")" : "") : s.right + " of " + s.need + " right");
const fmtN = (v) => String(Math.round(v * 100) / 100);

/* ---------- drawing ---------- */
const main = () => $("main");
let lastView = "";
/* Dec 6 (glitch audit #3): every redraw builds a new answer box, so a picked choice or a typed answer was lost whenever the
   teacher touched live controls or sent a note, or a Check was blocked ("Show your thinking first"). draw() now puts back
   what was in the box when the same problem is drawn again. After a checked answer (ST.clear) the box starts empty. */
const qOf = () => { const q = document.querySelector("#main .dq"); return q ? (q.dataset.k || "") + "|" + (q.dataset.i || "") : ""; };
/** Dec 15: full screen once the assignment is open, unless the teacher turned it off for this one (opts.fs false) or the
    work is turned in. Leaves and seconds away go up with the student's own entry (fs). */
function gate() {
    const want = !PK.on && !!ST.A && !!ST.code && !(ST.A.opts && ST.A.opts.fs === false) && !(ST.me && ST.me.done);
    if (!want) { FG.off(); return; }
    FG.arm({ key: "asg-" + ST.code, ls: PK.ls, save: (v) => {
        const m = ST.me; if (!m || m.done || !v || !ST.meIn) return null;
        m.fs = v; return setDoc(mineRef(), { per: m.per, ni: m.ni, fs: v }, { merge: true });
    } });
}
function draw() {
    if (PK.on && window.peekStartup && window.peekStartup.expired) return;
    gate();
    if (drT) drKeep();   // Dec 11: what she just did, kept before the screen is rebuilt
    const kept = !ST.clear && box && box.el && box.el.isConnected ? { q: qOf(), s: box.state() } : null; ST.clear = false;
    { const pb = document.querySelector(".pbar"); if (pb) hdrKids.forEach((x) => pb.append(x)); }   // Dec 15: name and Aa back home before the test bar is rebuilt
    const m = main(); m.textContent = "";
    // The card slides in when the screen changes, not every time an answer is checked or saved.
    const key = [ST.step, ST.view, ST.k, ST.q, !!ST.A, !!(ST.me && ST.me.done), !!ST.review].join("|"), still = key === lastView; lastView = key;
    drawInto(m); if (still && m.firstChild) m.firstChild.classList.add("dstill"); if (!still) document.querySelectorAll(".dtwbig").forEach((x) => x.remove());
    document.body.classList.toggle("dfull", isFull()); document.body.classList.toggle("dnbody", !!document.querySelector("#main .dnb")); placeHdr();
    if (kept && kept.q && box && box.el.isConnected && qOf() === kept.q && (hasBox(kept.s) || !hasBox(box.state()))) box.restore(kept.s);   // Dec 16: a blank box isn't put back over a saved answer that just came in
    drawSaved(); if (ASK && ST.me && ST.me.done) ASK(false);   // Dec 22: turned in while "Turn it in?" was up (the clock)
    drPos();
    if (PK.on && window.peekStartup && !ST.busy && (ST.A || ST.err)) window.peekStartup.ready();
}
/** Dec 5: the teacher's live controls for this student's period, or null. */
const liveNow = () => (ST.A && ST.me ? C.liveFor(ST.A, ST.me.per) : null);
function liveCard(title, lead) { const c = card("wide dlivecard"); c.append(el("p", "dkind", "Live class"), el("h1", null, title), el("p", "plead", lead)); return c; }
function liveCover(L) {
    // Pause covers the screen; Freeze keeps it in view, locked. Either way nothing underneath can be touched or typed in.
    const m = main(); m.inert = true; m.setAttribute("aria-hidden", "true");
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const cov = el("div", "dlive" + (L.st === "pause" ? " pause" : " frozen")); cov.setAttribute("role", "alert");
    const b = el("div", "dliveBox"); b.append(el("b", null, L.st === "pause" ? "Paused" : "Screens frozen"), el("span", null, L.st === "pause" ? "Eyes up here. Your work stays right where it is." : "Your teacher froze screens. Your work stays right where it is."));
    cov.append(b); document.body.append(cov);
}
function drawInto(m) {
    m.inert = false; m.removeAttribute("aria-hidden"); document.querySelectorAll(".dlive,.dtip,.dcmenu").forEach((x) => x.remove());
    const who = $("who");
    if (ST.me && ST.A) { who.hidden = false; who.textContent = ST.me.nm || ""; } else who.hidden = true;
    if (ST.step === "code" || !ST.A) return m.append(codeCard());
    if (ST.step === "type") return m.append(typeCard());
    if (ST.step === "name") return m.append(nameCard());
    if (ST.A.opts && ST.A.opts.pass && !ST.passOk && !(ST.me && ST.me.done)) return m.append(passCard());
    if (ST.cyState === "loading") return m.append(holdPage("Checking your other Chromebooks…", "Keep this page open while your work comes over."));
    if (ST.cyState === "error") return m.append(holdPage("Couldn't check your other Chromebooks.", "Your work may still be on another Chromebook. Check the Wi-Fi, then try again.", () => askCarry(ST.code, true)));
    const L = liveNow();
    if (L && L.st === "wait") return m.append(liveCard("Wait for your teacher", "Your teacher will start in a moment. Keep this page open."));
    if (L && L.st === "end") return m.append(liveCard("Class is over", "Your teacher ended this session. Your answers are saved."));
    if (L && (L.st === "pause" || L.fz)) setTimeout(() => liveCover(L), 0);
    if (ST.me) { watchAcc(); watchFixKey(); }   // Dec 11: this student's accommodations (once their entry is saved)
    if (ST.pend) resume();   // Dec 11: back on the question she was on
    if (C.isTest(ST.A.type) && limMs() && tmOf().on && !ST.me.done && !ST.turning && ST.A.status === "open") return m.append(breakCard());   // Dec 11: on a break
    m.append(C.isTest(ST.A.type) ? testCard() : C.isPaper(ST.A) && (ST.paperEdit || !myPaper().ok) ? paperCard() : ST.view === "work" && ST.k >= 0 ? workCard() : homeCard());
}
function card(cls) { return el("section", "pcard" + (cls ? " " + cls : "")); }
function errLine() { return el("p", "pnote err", ST.err || ""); }
function holdPage(title, text, retry) {
    const c = card("wide"); c.append(el("h1", null, title), el("p", "plead", text));
    if (retry) c.append(btn("pbtn", "Try again", retry)); return c;
}

function codeCard() {
    const c = card(); c.append(el("h1", null, "Your assignment"), el("p", "plead", "Type the code your teacher gave you."));
    const f = el("form", "pform"), i = el("input", "pcode"); i.inputMode = "numeric"; i.maxLength = 6; i.autocomplete = "off"; i.placeholder = "123456"; i.setAttribute("aria-label", "Assignment code");
    // A code this Chromebook remembers fills the box; only a code the student typed or changed counts as typed (Dec 11).
    let edited = false;
    i.value = ST.code || ""; i.oninput = () => { edited = true; i.value = i.value.replace(/\D/g, "").slice(0, 6); };
    const go = btn("pbtn go", ST.busy ? "Opening…" : "Open"); go.type = "submit"; go.disabled = ST.busy;
    f.onsubmit = (e) => { e.preventDefault(); if (!C.validCode(i.value)) { ST.err = "The code is 6 digits."; draw(); return; } open(i.value, edited); };
    f.append(i, go); c.append(f, errLine());
    c.append(el("p", "pnote", "Playing a game instead? Go to the game page."));
    const a = el("a", "dlink", "Join a game"); a.href = "play.html"; c.lastChild.append(" ", a);
    setTimeout(() => i.focus(), 0); return c;
}

/** Dec 11: a quiz or test opened from a link, a QR code or a saved code. The student types the code from the board. */
function typeCard() {
    const c = card(); c.append(el("p", "dkind", C.TYPES[ST.A.type].label), el("h1", null, ST.A.title), el("p", "plead", "Type the code from the board to start."));
    const f = el("form", "pform"), i = el("input", "pcode"); i.inputMode = "numeric"; i.maxLength = 6; i.autocomplete = "off"; i.placeholder = "123456"; i.setAttribute("aria-label", "Assignment code");
    i.oninput = () => { i.value = i.value.replace(/\D/g, "").slice(0, 6); };
    const go = btn("pbtn go", "Start"); go.type = "submit";
    f.onsubmit = (e) => { e.preventDefault(); const v = i.value;
        if (!C.validCode(v)) { ST.err = "The code is 6 digits."; draw(); return; }
        if (v !== ST.code) { open(v, true); return; }   // another code: open that one
        typedCode = v; ST.err = ""; ST.step = "name"; draw(); };
    f.append(i, go); c.append(f, errLine()); setTimeout(() => i.focus(), 0); return c;
}

function nameCard() {
    const A = ST.A, c = card("wide"), pers = Object.keys(A.names || {}).filter((p) => (A.names[p] || []).length && (!A.one || A.names[p].some(Boolean)));
    c.append(el("p", "dkind", C.TYPES[A.type].label), el("h1", null, A.title));
    if (A.status !== "open") { c.append(el("p", "plead", "This assignment is closed. Ask your teacher if you still need to do it.")); return c; }
    /* Dec 11 (Eddie: fewer clicks): this device remembers the last name picked on it. When that name is on this
       assignment's list for the same period, one tap starts. "Not me" shows the usual period and name lists. */
    if (!ST.notMe && !ST.repick) { const r = lastMe(), list = r && A.names[r.per] || [], ni = r ? list.indexOf(r.nm) : -1;
        if (r && ni >= 0 && pers.includes(r.per)) {
            const me = btn("pbtn go pme", null, () => { ST.per = r.per; pick(ni, r.nm); });
            me.append(el("b", null, "I'm " + r.nm), el("small", null, r.per + " period"));
            const row = el("div", "prow"); row.append(btn("pbtn ghost", "Not me", () => { ST.notMe = true; ST.per = ""; draw(); }));
            c.append(el("p", "plead", "Is this you?"), me, row, errLine()); return c; } }
    if (!ST.per && pers.length === 1) ST.per = pers[0];
    if (!ST.per) {
        c.append(el("p", "plead", "Which class are you in?"));
        const g = el("div", "pnames"); pers.forEach((p) => g.append(btn("pname", p + " period", () => { ST.per = p; draw(); }))); c.append(g);
        if (!pers.length) c.append(el("p", "pnote", "Your teacher hasn't added a class list yet."), typedName());
        return c;
    }
    c.append(el("p", "plead", "Tap your name."));
    // A one-student assignment ("Work on next") lists only that student; the blank lines keep roster positions.
    const g = el("div", "pnames"); (A.names[ST.per] || []).forEach((nm, ni) => { if (nm) g.append(btn("pname", nm, () => pick(ni, nm))); }); c.append(g);
    const row = el("div", "prow");
    if (pers.length > 1) row.append(btn("pbtn ghost", "Wrong class", () => { ST.per = ""; draw(); }));
    if (!A.one) row.append(btn("pbtn ghost", "My name isn't here", () => { ST.typing = !ST.typing; draw(); }));
    if (ST.repick && ST.me) row.append(btn("pbtn ghost", "Back", () => { ST.repick = false; ST.typing = false; ST.err = ""; ST.step = "home"; draw(); }));   // Dec 11 (#1)
    c.append(row); if (ST.typing) c.append(typedName()); c.append(errLine());
    return c;
}
function typedName() {
    const f = el("form", "pform"), i = el("input", "ptext"); i.maxLength = 20; i.placeholder = "First name and last initial"; i.setAttribute("aria-label", "Your name");
    const go = btn("pbtn go", "That's me"); go.type = "submit";
    f.onsubmit = (e) => { e.preventDefault(); const nm = V.cleanTyped(i.value); if (!nm) { ST.err = "Type your first name and last initial."; draw(); return; } pick(-1, nm); };
    f.append(i, go); setTimeout(() => i.focus(), 0); return f;
}
function lastMe() { try { const r = JSON.parse(local.get("me") || "null"); return r && typeof r.per === "string" && typeof r.nm === "string" && r.nm ? r : null; } catch (e) { return null; } }
function pick(ni, nm) {
    const again = ST.repick && !!ST.me;
    if (ni >= 0) local.set("me", JSON.stringify({ per: ST.per || "", nm: String(nm).slice(0, 24) }));   // Dec 11: the one-tap start next time
    const clk = again ? { t0: ST.me.t0, sv: ST.me.sv, tm: ST.me.tm } : {};   // Dec 11: this Chromebook's clock keeps going
    ST.me = Object.assign({ per: ST.per || Object.keys(ST.A.names || {})[0] || "class", ni, nm: String(nm).slice(0, 24), lg: [], ans: {}, done: false }, Object.fromEntries(Object.entries(clk).filter(([, v]) => v != null)));
    ST.err = ""; ST.step = "home"; ST.view = "home"; ST.k = -1; ST.pend = null; ST.passOk = !(ST.A.opts && ST.A.opts.pass) || again;
    // Dec 11 (#1): "Pick my own name" after the teacher said this Chromebook isn't the name it picked. It starts clean
    // under the new name (its questions and fresh numbers are that student's), and its saved work on the pad is cleared.
    if (again) { ST.repick = false; ST.ck = ""; ST.cy = ST.cyRaw = null; WK.clear(); wSize.clear(); IT.clear(); sentN.clear(); padKey = ""; boxKey = ""; ST.why = null; drDrop();
        setDoc(doc(db, "asg", ST.code, "w", ST.uid), { per: ST.me.per, ni: ST.me.ni, at: Date.now(), w: {} }).catch(() => {});
        save(null, true); draw(); return; }
    // Dec 17: once her entry is on the server, ask whether she turned this test in on another Chromebook
    save().then(() => { if (ST.A && ST.A.fx && C.isTest(ST.A.type) && ST.me && !ST.me.done && ST.saved !== "fail") wantFix(ST.code);
        if (ST.saved !== "fail") askCarry(ST.code); }); draw();   // Dec 17: and her work on her other Chromebooks (the server copies it in)
}

/** Dec 16 (Eddie: "no need for me to type in the code and then have to select a student's name... just sign me in as the
    teacher and let me experience the assignment"): in Student view the teacher is the student. No code to type, no name
    to pick, no passcode, and a closed or past-due assignment still opens, so every question can be clicked through.
    The first period on the list sets which questions show; nothing is saved (js/peek.js). */
function peekMe() {
    const A = ST.A, pers = Object.keys(A.names || {}).filter((p) => (A.names[p] || []).length);
    ST.per = pers[0] || Object.keys(A.names || {})[0] || "class";
    ST.me = { per: ST.per, ni: -1, nm: "Teacher", lg: [], ans: {}, done: false };
    ST.err = ""; ST.step = "home"; ST.view = "home"; ST.k = -1; ST.pend = null; ST.passOk = true; ST.meIn = true;
}

/* ---------- Dec 11 (test audit #1, Option B): same name, two Chromebooks ----------
   On a quiz, test or corrections, when another Chromebook picked the same name, the teacher's page holds both until
   the teacher picks which one is the student (js/sameName.js), and tells this page (f.ck): "held" (wait) or "no"
   (not this one). The tag matches the one on the teacher's screen, so the teacher can tell the Chromebooks apart. */
function heldLine() {
    if (!ST.me || !SN.gated(ST.A) || (ST.ck !== "held" && ST.ck !== "no")) return null;
    const tag = "Chromebook " + SN.tagOf(ST.uid), nm = ST.me.nm || "this name";
    const p = el("p", "pnote dpinline err");
    p.setAttribute("role", "status");
    if (ST.ck === "held") { p.append("Another Chromebook picked " + nm + " too. Keep working: your work is saved. Your teacher will check which one is you. ", el("b", null, "(" + tag + ")")); return p; }
    p.append("Your teacher said this Chromebook isn't " + nm + ". ", el("b", null, "(" + tag + ")"), " ");
    if (!ST.me.done && ST.A.status === "open") p.append(btn("plink", "Pick my own name", () => { ST.repick = true; ST.typing = false; ST.err = ""; ST.step = "name"; draw(); }), " Your answers on " + nm + " don't come with you.");
    else p.append("Tell your teacher which name is yours.");
    return p;
}

function passCard() {
    const c = card(); c.append(el("p", "dkind", C.TYPES[ST.A.type].label), el("h1", null, ST.A.title), el("p", "plead", "Your teacher will give you the passcode."));
    const f = el("form", "pform"), i = el("input", "ptext"); i.maxLength = 30; i.autocomplete = "off"; i.setAttribute("aria-label", "Passcode"); i.placeholder = "Passcode";
    const go = btn("pbtn go", "Start"); go.type = "submit";
    f.onsubmit = (e) => { e.preventDefault(); if (C.passOk(ST.A, ST.code, i.value)) { ST.passOk = true; ST.err = ""; } else ST.err = "That passcode isn't right."; draw(); };
    f.append(i, go); c.append(f, errLine()); setTimeout(() => i.focus(), 0); return c;
}

function dueLine() {
    const A = ST.A, due = +(A.due0 || A.due) || 0; if (!due) return null;
    const when = (t) => new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + ", " + new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const late = Date.now() > due, tiers = C.lateTiers(A), now = tiers.find((x) => Date.now() <= x.at);
    // Dec 5: late dates. After the due time, say what work done now still earns.
    const tail = !tiers.length ? "" : !late ? " · late credit until " + when(tiers[tiers.length - 1].at) : now ? " · work done now earns " + now.pct + "% credit until " + when(now.at) : " · new work no longer counts toward your grade";
    return el("p", "ddue" + (late ? " late" : ""), (late ? "Was due " : "Due ") + when(due) + tail);
}
/** A ring that fills with the grade. */
function ring(v, label, small) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), r = 42, C2 = 2 * Math.PI * r;
    s.setAttribute("viewBox", "0 0 100 100"); s.setAttribute("class", "dring" + (small ? " sm" : "")); s.setAttribute("role", "img"); s.setAttribute("aria-label", label + ": " + C.pctNum(v) + "%");
    const bg = document.createElementNS(NS, "circle"), fg = document.createElementNS(NS, "circle");
    [bg, fg].forEach((c) => { c.setAttribute("cx", "50"); c.setAttribute("cy", "50"); c.setAttribute("r", String(r)); c.setAttribute("fill", "none"); c.setAttribute("stroke-width", "10"); });
    bg.setAttribute("stroke", "#E4E9F2"); fg.setAttribute("stroke", v >= 1 ? "#1F9D61" : "#F2B33D"); fg.setAttribute("stroke-linecap", "round");
    fg.setAttribute("stroke-dasharray", (C2 * Math.max(0, Math.min(1, v))).toFixed(1) + " " + C2.toFixed(1)); fg.setAttribute("transform", "rotate(-90 50 50)");
    const t = document.createElementNS(NS, "text"); t.setAttribute("x", "50"); t.setAttribute("y", "57"); t.setAttribute("text-anchor", "middle"); t.setAttribute("class", "dringt"); t.textContent = C.pctNum(v) + "%";
    s.append(bg, fg, t); return s;
}
function dots(right, need) { const d = el("span", "ddots"); d.setAttribute("aria-hidden", "true"); for (let j = 0; j < need; j++) d.append(el("i", j < right ? "on" : "")); return d; }

/* ---------- practice and corrections: the skill list ---------- */
function homeCard() {
    const A = ST.A, c = card("wide"), skills = mySkills(), o = optsOf();
    const head = el("div", "dhead"), ht = el("div");
    ht.append(el("p", "dkind", C.TYPES[A.type].label), el("h1", null, A.title)); const due = dueLine(); if (due) ht.append(due);
    if (A.status !== "open") ht.append(el("p", "ddue late", "Closed. You can look, but new answers won't save."));
    head.append(ht);
    { const pl = heldLine(); if (pl) ht.append(pl); }   // Dec 11 (#1)
    // Dec 15 (Eddie: "why do students sometime see this even if they havent completed test corrections"): this doc is
    // written by the teacher's Assignments page to each Chromebook the student uses. A second Chromebook (or a new
    // sign-in on the same one) gets it only once that page is open, so "Turn in the test first" was wrong for them.
    // Dec 17: any Chromebook now reads the student's own copy (watchFixKey), so this shows only until the teacher's page
    // has made her corrections (results shared, and the page open once since she turned it in).
    // Dec 17: and if nothing is here, the server makes them (askFix) when her results are shared, with no page open
    if (!skills.length && C.fixAhead(A) && !ST.res) {
        if (PK.on) return holdPage("Student view can't show these corrections.", "Each student's corrections depend on their own test results. This practice view doesn't use a student's identity or results, and nothing is saved.");
        if (ST.rErr) return holdPage("Couldn't load your corrections.", "Check the Wi-Fi, then try again. Your corrections will not be changed.", retryFixKey);
        const looked = ST.rIn && (ST.kIn || !(ST.me && ST.me.ni >= 0)), a = looked && ST.meIn ? wantFix(ST.code) : null, st = a ? a.st : "";
        if (!looked || !a || st === "ok") c.append(head, el("p", "plead", looked ? "Getting your corrections ready…" : "Looking for your corrections…"), el("p", "plead", "Keep this page open. It only takes a moment."));
        else if (st === "wait") c.append(head, el("p", "plead", "Your corrections aren't ready yet."), el("p", "plead", "Your teacher hasn't shared your test results yet. Keep this page open: your corrections show up here as soon as they are."));
        else if (st === "notdone") c.append(head, el("p", "plead", "Turn in the test first."), el("p", "plead", "Your corrections show up here once you've turned in the test and your teacher shares the results."), el("p", "plead", "Already turned it in? Make sure you picked the same name as on the test, or tell your teacher."));
        else c.append(head, el("p", "plead", "Your corrections aren't ready yet."),
            el("p", "plead", "Already turned in the test? Keep this page open. Your corrections show up here once your teacher shares your test results."),
            el("p", "plead", "Still taking the test? Turn it in first."));
        return c;
    }
    // Dec 10 audit #4: on the list, but this Chromebook hasn't got their own list of questions yet (the teacher's page sends it)
    if (!skills.length && A.type === "fix" && !C.isPaper(A) && !C.fixAhead(A) && C.fixMine(A, ST.res, myKey()) === 1) { c.append(head, el("p", "plead", "Your teacher is getting your corrections ready. Wait a moment, or ask your teacher to open Assignments.")); return c; }
    if (!skills.length) { c.append(head, el("p", "plead", A.type === "fix" ? "You have nothing to correct on this test. Nice work." : "This assignment has no problems yet.")); return c; }
    const states = skills.map(stateOf);
    const grade = skills.reduce((s, sk, j) => s + (+sk.w || 1) * states[j].grade, 0) / skills.reduce((s, sk) => s + (+sk.w || 1), 0);
    const doneN = states.filter((s) => s.mastered).length;
    const rs = el("div", "dscore"); rs.append(ring(grade, "Your score"), el("div", "dscoret")); rs.lastChild.append(el("b", null, doneN + " of " + skills.length), el("span", null, A.type === "fix" ? "fixed" : "skills done"));
    head.append(rs); c.append(head);
    if (C.isPaper(A)) {
        const e = myPaper(), after = C.newTestGrade(e.T, grade, A.opts.back);
        c.append(el("p", "dfixline", "Your test: " + C.pct(e.T) + (grade > 0 ? " → " + C.pct(after) + " with what you've fixed" : ". Fix a standard to raise it.")));
        if (e.by === "student" && !(ST.me.lg || []).length && A.status === "open") c.append(btn("pbtn ghost", "Change my test numbers", () => { ST.paperEdit = true; ST.err = ""; draw(); }));
    } else if (A.type === "fix") {
        const pub = C.fixMine(A, ST.res, myKey()), mine = C.fixAhead(A) ? ST.res : ST.res && ST.res.g != null ? ST.res : pub;   // Dec 10 (#10)
        if (mine && mine.g != null) { const list = C.fixAhead(A) ? ST.res : pub && pub !== 1 ? pub : {}, l = ST.res && Array.isArray(ST.res.l) ? ST.res.l : mine.l;
            const after = C.afterFor({ g: mine.g, of: mine.of, l }, list.q, (k) => { const j = skills.findIndex((s) => s.kid === k); return j < 0 ? 0 : states[j].grade; }, grade, A.opts.back);   // Dec 10 audit: the same number the teacher sees (late credit)
            c.append(el("p", "dfixline", "Your test: " + C.pct(mine.g) + (grade > 0 ? " → " + C.pct(after) + " with what you've fixed" : ". Fix a question to raise it."))); }
    } else c.append(el("p", "pnote dleft", "Get " + (o.need === 1 ? "1 right" : o.need + " right") + " in each skill. " + (C.penaltyOf(o) ? "A miss takes " + C.penaltyOf(o) + " off your score, never off your grade: your best score counts." : "A miss never takes points away: you just get a new problem.")));
    const notes = Object.values(ST.notes || {}).filter((x) => x && x.t).sort((a, b) => (b.at || 0) - (a.at || 0));
    if (notes.length) { const nb = el("div", "dnotes"); nb.append(el("b", null, notes.length === 1 ? "A note from your teacher" : "Notes from your teacher")); notes.slice(0, 5).forEach((x) => nb.append(el("p", null, x.t))); c.append(nb); }
    const back = skills.filter(sbWaiting);
    if (back.length) { const bb = el("div", "dnotes dsbbox"); bb.append(el("b", null, back.length === 1 ? "Your teacher sent a question back" : "Your teacher sent " + back.length + " questions back"));
        back.forEach((sk) => { const p = el("p"); p.append(el("strong", null, skTitle(sk) + ": "), sbOf(sk).t || C.SB_DEFAULT); bb.append(p); });
        bb.append(el("small", null, "Open it and get one more right, showing your steps. Your points stay.")); c.append(bb); }
    const list = el("div", "dskills");
    skills.forEach((sk, j) => {
        const held = !C.livePaced(liveNow(), j), s = states[j], b = btn("dskill" + (s.mastered ? " done" : s.capped ? " capped" : s.served ? " going" : "") + (held ? " held" : ""), null, () => { if (held) { ST.err = "Wait for your teacher to open this skill."; draw(); return; } openSkill(j); });
        const t = el("span", "dskt"); t.append(el("b", null, skTitle(sk))); if (sk.std) t.append(el("small", null, /^F:/.test(sk.std) ? "Building block skill" : "Standard " + sk.std));
        const r = el("span", "dskr"); r.append(dots(Math.floor(Math.min(s.high, s.need)), s.need), el("small", null, s.mastered ? "Done ✓" : held ? "🔒 Opens when your teacher says" : s.capped ? "Ask your teacher" : s.served ? scoreWords(s, o) : "Start"));   // Dec 6 (audit #10): a held skill said "Start"
        if (sbWaiting(sk)) { b.classList.add("sback"); t.append(el("small", "dsbtag", "↩ Sent back: redo it")); }
        b.append(t, r); b.setAttribute("aria-label", (skTitle(sk)) + ", " + (sbWaiting(sk) ? "sent back by your teacher, " : "") + (s.mastered ? "done" : held ? "locked until your teacher opens it" : s.right + " of " + s.need + " right")); if (held) b.setAttribute("aria-disabled", "true"); list.append(b);
    });
    c.append(list);
    const nextJ = (() => { const b = skills.findIndex((sk, j) => sbWaiting(sk) && C.livePaced(liveNow(), j)); return b >= 0 ? b : states.findIndex((s, j) => !s.done && C.livePaced(liveNow(), j)); })();
    if (nextJ >= 0 && A.status === "open") c.append(btn("pbtn go dnext", states.some((s) => s.served) ? "Keep going" : "Start", () => openSkill(nextJ)));
    else if (nextJ < 0 && states.some((s) => !s.done)) c.append(el("p", "dall", "Wait here. Your teacher will open the next skill."));
    else if (nextJ < 0) c.append(el("p", "dall", A.type === "fix" ? "Every correction is done. Your teacher will see your new score." : "You've finished every skill. Great work."));
    c.append(errLine());
    return c;
}
/** Dec 5: corrections for a paper test start here. The student copies their score and the points from their paper;
    the numbers must add up before the corrections open. */
function paperCard() {
    const A = ST.A, c = card("wide"), qs = A.paper.qs, earned = A.paper.le === "earned", total = C.paperTotal(A), bxT = C.paperBonus(A);   // Dec 11: bonus questions aren't in the total
    const head = el("div", "dhead"), ht = el("div"); ht.append(el("p", "dkind", C.TYPES.fix.label), el("h1", null, A.title)); const due = dueLine(); if (due) ht.append(due); head.append(ht); c.append(head);
    if (A.status !== "open") { c.append(el("p", "plead", "This assignment is closed.")); return c; }
    c.append(el("p", "plead", "Get your graded test out. Type your score, then the points you " + (earned ? "earned" : "lost") + " on each question."));
    // Dec 11: numbers that didn't add up stay in the boxes (ST.paperDraft), so the student fixes one instead of retyping all
    const a = ST.me.ans || {}, dr = ST.paperDraft || null, f = el("form", "pform dpaper"), val = (k) => (dr && dr[k] != null ? dr[k] : a[k] && a[k].y != null ? String(a[k].y) : "");
    const num = (label, v, max, aria) => { const l = el("label", "dpq"); l.append(el("span", null, label)); const i = el("input"); i.type = "number"; i.inputMode = "decimal"; i.min = "0"; i.max = String(max); i.step = "any"; i.value = v; i.setAttribute("aria-label", aria); l.append(i); return { l, i }; };
    const sc = num("Your test score (out of " + total + (bxT ? ", plus any bonus points" : "") + ")", val("t"), total + bxT, "Your test score out of " + total); sc.l.classList.add("dpt"); f.append(sc.l);
    const ins = qs.map((q, j) => { const x = num("Question " + (j + 1) + (q.bx ? " · Bonus" : q.std ? " · " + q.std : "") + " · " + q.pts + " pts: points " + (earned ? "earned" : "lost"), val("q" + j), q.pts, "Question " + (j + 1) + ", points " + (earned ? "earned" : "lost") + " out of " + q.pts); f.append(x.l); return x.i; });
    const go = btn("pbtn go", "Start my corrections"); go.type = "submit"; f.append(go);
    f.onsubmit = (e) => {
        e.preventDefault();
        const r = C.paperCheck(A, sc.i.value, ins.map((i) => i.value));
        if (!r.ok) { ST.paperDraft = { t: sc.i.value }; ins.forEach((i, j) => { ST.paperDraft["q" + j] = i.value; }); }
        if (!r.ok) { ST.err = r.err === "score" ? "Type your test score, from 0 to " + (total + bxT) + "." : r.err === "q" ? "Check question " + (r.at + 1) + ": type a number from 0 to " + qs[r.at].pts + "." : "Those don't add up: your points " + (earned ? "earned" : "lost") + " give a score of " + Math.round(r.left * 100) / 100 + ", not " + sc.i.value + ". Check them with your paper and try again."; draw(); return; }
        const now = Date.now(), ans = { t: { i: -1, y: String(sc.i.value).trim(), at: now } }; ins.forEach((i, j) => { ans["q" + j] = { i: -1, y: String(i.value).trim(), at: now }; });
        ST.me.ans = ans; ST.paperEdit = false; ST.paperDraft = null; ST.err = ""; save(null, true); draw(); window.scrollTo(0, 0);
    };
    c.append(f, errLine());
    if (ST.paperEdit) c.append(btn("pbtn ghost", "Cancel", () => { ST.paperEdit = false; ST.paperDraft = null; ST.err = ""; draw(); }));
    return c;
}
function openSkill(j) { ST.pend = null; ST.view = "work"; ST.k = j; ST.fb = null; ST.ex = false; ST.err = ""; ST.shownAt = Date.now(); draw(); window.scrollTo(0, 0); }
function home() { sendWork(); ST.view = "home"; ST.k = -1; ST.fb = null; ST.ex = false; draw(); }

/* ---------- practice: one problem at a time ---------- */
function workCard() {
    const A = ST.A, o = optsOf(), sk = mySkills()[ST.k]; if (!sk || !C.livePaced(liveNow(), ST.k)) { ST.view = "home"; ST.k = -1; return homeCard(); }
    ST.curKid = sk.kid;   // Dec 11: where she is, kept for when she comes back (the "What went wrong?" step too)
    const s = stateOf(sk), mood = ST.fb && ST.fb.kind === "right" ? " good" : ST.fb && ST.fb.kind !== "right" ? " miss" : "";
    // The skill's name and progress: on top of the plain card, or in the frame's glass bar.
    const top = (into) => {
        into.append(iBtn("pbtn ghost dback", "back", "Skills", home));
        const tt = el("div", "dtt"); tt.append(el("b", null, skTitle(sk))); if (sk.std) tt.append(el("small", null, /^F:/.test(sk.std) ? "Building block skill" : "Standard " + sk.std));
        const pr = el("div", "dprog"); pr.append(dots(Math.floor(Math.min(s.high, s.need)), s.need), el("small", null, scoreWords(s, o)));
        into.append(tt, pr);
    };
    const plain = () => { const c = card("wide dwork" + mood), t = el("div", "dtop"); top(t); c.append(t); return c; };

    const sbk = sbOf(sk), redo = !!(sbk && !sbk.done);
    const sbNote = () => { const nb = el("div", "dnote dsbnote"); nb.append(el("b", null, "Your teacher sent this back"), el("p", null, sbk.t || C.SB_DEFAULT), el("small", null, "Get one more right on a new problem, with your steps on the pad. Your points stay.")); return nb; };
    if (s.mastered && !redo && !(ST.fb && ST.fb.kind === "right")) { const c = plain(); c.append(el("p", "dall", "You've mastered this one."), btn("pbtn go", "Back to skills", home)); return c; }
    if (needWhy(sk)) { const c = plain(); c.append(whyCard(sk)); return c; }
    if (s.capped && !redo && !ST.fb) { const c = plain(); c.append(el("p", "plead", "That's the most problems this skill gives. Move on to another skill, and ask your teacher about this one."), btn("pbtn go", "Back to skills", home)); return c; }

    // The open problem, or a fresh one.
    let i = s.cur ? s.cur.i : ST.fb ? ST.fb.i : C.nextProblem(sk, s, seed(), o.shuffle);
    const it = C.itemAt(sk, i); if (!it) { const c = plain(); c.append(el("p", "plead", "This skill has no problems.")); return c; }
    const f = frame("dwork" + mood), c = f.c; top(f.bar);
    if (redo) f.q.append(sbNote());
    if (ST.ex && !solsHeld()) f.q.append(exampleBox(sk));
    const tries = C.triesFor(it, o), used = s.cur ? s.cur.tries.length : 0;
    const qc = el("div", "dq"); qc.dataset.i = i; qc.append(qHead("Problem " + (s.served + (s.cur || ST.fb ? 0 : 1)), it)); { const fb = foldBtn(f); if (fb) qc.firstChild.append(fb); }
    qc.append(mathEl("p", "dqt", it.q), RA.esLine(it.q, (t) => mathEl("p", null, t))); f.q.append(qc);
    const note = (ST.notes || {})[W.keyOf(sk.kid, i)]; if (note && note.t) f.q.append(noteBox(note));
    padFor(W.keyOf(sk.kid, i)); boardPad(f, workOn(sk) ? "Show your thinking here (needed before you check)" : "Show your thinking here");

    // Dec 22: on the problem she missed, her own work from the test is one tap away (and stays there next to the worked steps)
    const mineTw = i === sk.pin && twOps(sk).length > 0, twB = () => { const b = iBtn("pbtn ghost dftool dtwTg", "pen", ST.tw ? "Hide my test work" : "My test work", () => { ST.tw = !ST.tw; draw(); }); b.setAttribute("aria-expanded", String(!!ST.tw)); return b; };
    if (mineTw && ST.tw) f.q.append(twBox(sk));
    if (ST.fb && ST.fb.kind !== "again") {
        f.q.append(feedback(ST.fb, it));
        if (mineTw) { const t = el("div", "dftools"); t.append(twB()); f.q.append(t); }
        const after = stateOf(sk);
        const row = el("div", "prow");
        if (after.mastered && !sbWaiting(sk)) { row.append(btn("pbtn go", ST.fb.redo ? "Back to skills" : "Skill done! Back to skills", home)); burst(); }   // #15 P2: a redo that isn't done yet goes on
        else row.append(btn("pbtn go", "Next problem", () => { ST.fb = null; ST.clear = true; ST.shownAt = Date.now(); draw(); }));
        f.dock.append(row);
        setTimeout(() => { const b = c.querySelector(".prow .pbtn.go"); if (b) b.focus({ preventScroll: true }); }, 0);
        return c;
    }
    if (ST.fb && ST.fb.kind === "again") f.q.append(feedback(ST.fb, it));
    const tools = el("div", "dftools");
    toolsInto(tools);
    if (mineTw) tools.append(twB());
    const held = solsHeld();
    if (o.example && !held) tools.append(iBtn("pbtn ghost dftool", "bulb", ST.ex ? "Hide the example" : "See an example", () => { ST.ex = !ST.ex; draw(); }));
    if (o.stuck && !held) tools.append(iBtn("pbtn ghost dftool", "help", "Still stuck?", () => stuck(sk, i)));
    if (tools.childNodes.length) f.q.append(tools);
    box = answerBox(it.b || C.boxOf(it), it.ch && it.ch.length >= 2 ? it.ch : null, crossFor(W.keyOf(sk.kid, i)));
    fitChoices(box);
    boxKey = W.keyOf(sk.kid, i); { const d = drBox(boxKey); if (d) box.restore(d.b); }   // Dec 11: the answer she had before she left
    box.el.addEventListener("input", boxChanged); box.el.addEventListener("click", boxChanged);
    const fm = el("form", "pform ans dform"); fm.append(box.el);
    const go = btn("pbtn go", "Check"); go.type = "submit"; fm.append(go);
    fm.onsubmit = (e) => { e.preventDefault(); check(sk, i, it); };
    // Dec 6 (glitch audit #3): "2 tries on this problem" read like 2 tries used. Say what's allowed, then what's left.
    f.dock.append(fm, el("p", "pnote dfnote", tries > 1 ? (used ? (tries - used) + (tries - used === 1 ? " try left on this problem." : " tries left on this problem.") : "You get " + tries + " tries on this problem.") : "You get one try on this problem."));
    f.dock.append(errLine(), el("p", "pnote dsaved", savedText()));
    setTimeout(() => { if (box) box.focus({ preventScroll: true }); }, 0);
    return c;
}
/* ---------- Dec 10 (Eddie, test audit #15): "What went wrong?" ----------
   Corrections of an Anchor Board test (not paper) start each question by looking back: the student sees the problem they
   missed and their test answer, picks what went wrong, and finishes "Next time I will…". It's asked once per question,
   before the first try (a question already started before this came in isn't stopped). Saved in their entry's ans. */
const realFix = () => !!(ST.A && ST.A.type === "fix" && !C.isPaper(ST.A));
/** Dec 10 (#15 Phase 2): this question's send-back from the teacher, or null: { t, at, done } (done 0 = still to redo). */
const sbOf = (sk) => (realFix() ? C.sentBack(ST.sb, sk.kid, LG(), localCheck(sk)) : null);
const sbWaiting = (sk) => { const b = sbOf(sk); return !!(b && !b.done); };
function needWhy(sk) {
    if (!realFix() || ST.A.status !== "open" || C.whyOf(ANS(), sk.kid)) return false;
    return !LG().some((x) => x && +x.k === sk.kid);
}
function whyDoneCount() {
    const a = ANS();
    return Object.keys(a).filter((k) => /^w\d+$/.test(k) && a[k] && a[k].c).length;
}
function whyCard(sk) {
    const b = el("div", "dwhy"), w = ST.why && ST.why.k === sk.kid ? ST.why : (ST.why = drWhy(sk.kid) || { k: sk.kid, c: "", t: "" });   // Dec 11: the words she had before she left
    const needWords = whyDoneCount() < 2;
    b.append(el("p", "dkind", "Before you start"), el("h2", null, "What went wrong?"));
    let it = null; try { it = sk.pin != null && sk.pin >= 0 ? C.itemAt(sk, sk.pin) : null; } catch (e) { it = null; }
    if (it && it.q) { const q = el("div", "dwhyq"); q.append(el("small", null, "The problem you missed"), mathEl("p", "dqt", it.q)); b.append(q); }
    const past = el("div", "dwhyp"); { const q = b.querySelector(".dwhyq"); if (q) past.append(q); }   // the missed problem and, beside it, her own work
    const ya = el("p", "dwhyy");
    if (sk.ty) { ya.append("Your answer on the test: "); const v = el("b"); v.append(V.mathText(sk.ty)); ya.append(v); }
    else ya.textContent = sk.ty === "" ? "You left this one blank on the test." : "Look back at your test to see what you wrote.";
    { const l = el("div", "dwhyl"); l.append(...past.childNodes, ya); past.append(l, twBox(sk)); b.append(past); }
    const f = el("form", "dwhyf"), fs = el("fieldset", "dwhyc"); fs.append(el("legend", null, "Pick the one that fits best."));
    C.WHY.forEach((x) => {
        const lab = el("label", "dwhyo" + (w.c === x.c ? " on" : "")), r = el("input"); r.type = "radio"; r.name = "why"; r.value = x.c; r.checked = w.c === x.c;
        r.onchange = () => { w.c = x.c; fs.querySelectorAll(".dwhyo").forEach((l) => l.classList.toggle("on", l === lab)); boxChanged(); };
        lab.append(r, el("span", null, x.t)); fs.append(lab);
    });
    const tl = el("label", "dwhyt"); tl.append(el("span", null, needWords ? "Next time I will…" : "Next time I will… (optional)"));
    const ti = el("input"); ti.type = "text"; ti.maxLength = C.WHY_MAX; ti.value = w.t; ti.placeholder = "e.g. check each sign before I combine terms"; ti.autocomplete = "off";
    ti.oninput = () => { w.t = ti.value; boxChanged(); }; tl.append(ti);
    const go = btn("pbtn go", "Save and try it again"); go.type = "submit";
    f.append(fs, tl, go);
    f.onsubmit = (e) => {
        e.preventDefault();
        if (!C.WHY.some((x) => x.c === w.c)) { ST.err = "Pick what went wrong first."; draw(); return; }
        if (needWords && !C.whyOk(w.c, w.t)) { ST.err = "Finish the sentence with at least " + C.WHY_MIN_WORDS + " words: what will you do differently?"; draw(); return; }
        const key = C.whyKey(sk.kid);
        ST.me.ans = Object.assign({}, ST.me.ans, { [key]: { c: w.c, t: String(w.t).trim().slice(0, C.WHY_MAX), at: Date.now() } });
        ST.why = null; { const d = drGet(); if (d.why) { delete d.why; drWrite(); } } ST.err = ""; ST.shownAt = Date.now(); save(key); draw(); window.scrollTo(0, 0);
    };
    b.append(f, errLine(), el("p", "pnote dsaved", savedText()));
    return b;
}
/* Dec 6 (glitch audit #11): focusing the answer box (or Next problem) scrolled the page to it, cutting off the top of the
   problem, a graph included. Focus without scrolling, then bring the problem's top into view only if it is off screen. */
function keepTop(c) {
    const q = c.querySelector(".dq") || c; if (!q.isConnected) return;
    const top = q.getBoundingClientRect().top; if (top < 70 || top > window.innerHeight - 120) q.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
}
/* ---------- Dec 22 (phase 3 of the student screens audit): her own test work on her corrections ----------
   "What went wrong?" asked a student to explain a mistake she couldn't see. The work she did on the test is saved
   (asg/{test code}/w/{guest}); this shows it beside the problem. On the Chromebook she took the test on, her own saved
   work is read (one read). On any other one the hub server finds it (op twork, functions-hub/testWork.js), only for the
   questions in her own corrections. Read once a visit; nothing is written. Not for paper tests or in Student view. */
const TW = new Map();   // code|guest -> { st: "load" | "ok" | "err", w: { problem key: ops } }
const twKey = (sk) => W.keyOf(sk.kid, sk.pin);
function wantTw() {
    const key = ST.code + "|" + ST.uid, had = TW.get(key); if (had && !(had.st === "err" && Date.now() - had.at > 30e3)) return had;
    if (PK.on || !realFix() || !ST.meIn || !ST.uid || !mySkills().length) return { st: "off", w: {} };
    const t = { st: "load", w: {} }, code = ST.code, uid = ST.uid; TW.set(key, t);
    (async () => {
        let raw = null; const tc = local.get("tc-" + code);
        if (C.validCode(tc)) { const s = await getDoc(doc(db, "asg", tc, "w", uid)).catch(() => null); const d = s && s.exists() ? s.data() : null, m = ST.me;
            if (d && m && m.ni >= 0 && d.per === m.per && +d.ni === +m.ni) raw = d.w || {}; }   // hers, not a classmate's who used this Chromebook before her
        if (!raw) {
            const tok = await auth.currentUser.getIdToken(), r = await fetch(HUB_FN(firebaseConfig.projectId), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ data: { op: "twork", code } }) });
            const j = await r.json(); if (!j || !j.result || j.result.st !== "ok") throw new Error("no test work"); raw = j.result.w || {};
        }
        Object.entries(raw).forEach(([k, v]) => { const ops = W.decode(v && v.o); if (ops.length) t.w[k] = ops; });
        t.st = "ok";
    })().catch(() => { t.st = "err"; t.at = Date.now(); }).then(() => {
        if (ST.code !== code) return;
        document.querySelectorAll(".dtw").forEach((b) => b._fill && b._fill());
        if (ST.view === "work" && document.querySelector("#main .dfocus")) draw();   // the "My test work" button (never while she types on "What went wrong?")
    });
    return t;
}
const twOps = (sk) => wantTw().w[twKey(sk)] || [];
/** Her test work for one question, as a picture; tap it to see it big. Empty (and hidden) when there is nothing to show. */
function twBox(sk) {
    const b = el("div", "dtw");
    b._fill = () => {
        b.textContent = ""; const t = wantTw(), cv = t.w[twKey(sk)] ? workCanvas(t.w[twKey(sk)]) : null; b.hidden = t.st === "off" || t.st === "err";
        b.append(el("small", null, "Your work on the test"));
        if (!cv) { b.append(el("p", null, t.st === "load" ? "Getting your test work…" : "No pen work was saved for this one.")); return; }
        const p = btn("dtwp", null, () => bigWork(cv)); p.setAttribute("aria-label", "Your work on the test. Make it bigger."); p.append(cv); b.append(p);
    };
    b._fill(); return b;
}
function bigWork(cv) {
    const w = el("div", "dbrk dtwbig"), b = el("div", "dtwb"), c2 = document.createElement("canvas"), from = document.activeElement; c2.width = cv.width; c2.height = cv.height; c2.getContext("2d").drawImage(cv, 0, 0);
    const end = () => { w.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); }, x = btn("pbtn go", "Close", end);
    w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Your work on the test");
    w.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); end(); } else if (e.key === "Tab") e.preventDefault(); }); w.addEventListener("click", (e) => { if (e.target === w) end(); });
    b.append(c2, x); w.append(b); document.body.append(w); x.focus();
}
function noteBox(n) { const b = el("div", "dnote"); b.append(el("b", null, "Your teacher says"), el("p", null, n.t)); return b; }
function feedback(fb, it) {
    const f = el("div", "dfb " + fb.kind); f.setAttribute("role", "status");
    if (fb.kind === "right") { f.append(el("b", null, "Right!")); f.append(el("span", null, fb.redo ? "Redone. Your teacher can see your new work." : fb.fixed ? "You fixed it. That's how math gets learned." : "Nice work.")); return f; }
    if (fb.kind === "again") { f.append(el("b", null, "Not yet. Try again.")); if (fb.hint) f.append(el("span", null, fb.hint)); return f; }
    // Dec 10 (test audit #3): while the test's answers are held, corrections don't show worked answers either
    if (solsHeld()) { f.append(el("b", null, "Not this time.")); f.append(el("span", null, "Your teacher shares the worked answers later. You'll get a new problem.")); return f; }
    f.append(el("b", null, fb.kind === "stuck" ? "Here's how it's done" : "That one's done. Here's how it works."));
    const steps = it.st || [];
    if (steps.length) { const ol = el("ol", "dsteps"); steps.forEach((t) => ol.append(mathEl("li", null, t))); f.append(ol); }
    const a = el("p", "dans"); a.append("Answer: "); a.append(V.mathText(it.a)); f.append(a);
    f.append(el("span", null, "This one doesn't count. You'll get a new problem."));
    return f;
}
/** Corrections made with a test, while the test's answers are still held (classmates may still be testing). */
function solsHeld() { return !!(ST.A && C.fixAhead(ST.A) && C.fixHeld(ST.res)); }
function exampleBox(sk) {
    const j = C.exampleFor(sk, seed(), optsOf().shuffle), it = C.itemAt(sk, j), b = el("div", "dex");
    if (!it) return b;
    b.append(el("b", "dexh", "Example"), mathEl("p", "dqt", it.q));
    const steps = it.st || []; if (steps.length) { const ol = el("ol", "dsteps"); steps.forEach((t) => ol.append(mathEl("li", null, t))); b.append(ol); }
    const a = el("p", "dans"); a.append("Answer: "); a.append(V.mathText(it.a)); b.append(a);
    return b;
}
function log(entry) { ST.me.lg = (ST.me.lg || []).concat([Object.assign({ at: Date.now() }, entry)]).slice(-C.MAX_LOG); }
/** Dec 14 ("Check this kid" flags, js/guessFlags.js, teacher's page only): the question's length in words, which choice was
    picked out of how many shown, what was on the pad ("marks.scribbles.strokes") and whether work was required. Nothing
    here changes a score or what the student sees. */
function signsOf(it, y, padIsThis, need) {
    const out = {}; if (!it) return out;
    out.wd = Math.min(999, GF.wordsIn(it.q));
    const ch = it.ch && it.ch.length >= 2 ? it.ch : null, pc = ch ? GF.choiceAt(y, ch) : -1;
    if (pc >= 0) { out.pc = pc; out.nc = ch.length; }
    if (padIsThis) { try { const k = pad.ink(), w = GF.inkCode(W.inkStats(k.strokes, k.texts)); if (w) out.w = w; } catch (e) { /* no pad numbers */ } }
    if (need) out.nw = 1;
    return out;
}
function check(sk, i, it) {
    if (!box) return; const r = box.read(); if (r.err) { ST.err = r.err; draw(); return; }
    const y = String(r.t || "").trim(); if (!y) { ST.err = "Type an answer first."; draw(); return; }
    // Dec 10 (#15): corrections need real work (steps on separate lines, not a scribble); see W.inkCheck
    let wk = null;
    if (workOn(sk) && realFix()) {
        const key = W.keyOf(sk.kid, i), ink = pad.ink(), seen = (ST.wkBlock || {})[key] || 0;
        wk = W.inkCheck(ink.strokes, ink.texts, seen);
        if (!wk.ok) { if (wk.why === "oneLine") ST.wkBlock = Object.assign({}, ST.wkBlock, { [key]: seen + 1 }); ST.err = wk.msg; draw(); return; }
    } else if (workOn(sk) && !pad.shown() && !W.shown(pad.work())) { ST.err = "Show your thinking on the pad first, then check."; draw(); return; }
    ST.err = ""; const t = Math.round((Date.now() - ST.shownAt) / 1000), ok = C.isRight(it, y);
    const before = stateOf(sk), had = before.cur ? before.cur.tries.length : 0, wasBack = sbWaiting(sk);
    pad.mark(had + 1); saveWork(W.keyOf(sk.kid, i)); drClearBox(W.keyOf(sk.kid, i));
    // wr / wm: lines and marks of work on the pad when they checked; wv: let through on one line (the safety valve)
    log(Object.assign({ k: sk.kid, i, y: y.slice(0, C.ANS_MAX), o: ok ? 1 : 0, t: Math.min(900, t) }, wk ? { wr: wk.rows, wm: wk.marks } : {}, wk && wk.valve ? { wv: 1 } : {}, signsOf(it, y, true, workOn(sk))));
    ST.shownAt = Date.now();
    const after = stateOf(sk);
    ST.clear = true;   // a checked answer doesn't come back in the box
    if (ok) ST.fb = { kind: "right", i, fixed: had > 0, redo: wasBack };
    else if (after.cur) ST.fb = { kind: "again", i, hint: V.hintFor(y, it.a, it.q) };
    else ST.fb = { kind: "out", i };
    save(); draw();
}
async function stuck(sk, i) {
    if (!await ask("See how this one is solved?", "This problem won't count, and you'll get a new one.", "Show me", "Keep trying")) return;
    if (ST.view !== "work" || !ST.A || ST.A.status !== "open") return;   // the page moved on while the question was up
    log({ k: sk.kid, i, y: "", o: 3, t: Math.min(900, Math.round((Date.now() - ST.shownAt) / 1000)) });
    saveWork(W.keyOf(sk.kid, i)); drClearBox(W.keyOf(sk.kid, i));
    ST.fb = { kind: "stuck", i }; ST.clear = true; save(); draw();
}
function burst() {
    if (calm()) return;
    const c = el("div", "dburst"); c.setAttribute("aria-hidden", "true");
    for (let j = 0; j < 18; j++) { const s = el("i"); s.style.setProperty("--a", (j * 20) + "deg"); s.style.setProperty("--c", ["#F2B33D", "#7FAEDD", "#1F9D61"][j % 3]); c.append(s); }
    document.body.append(c); setTimeout(() => c.remove(), 900);
}

/* ---------- quizzes and tests ---------- */
/* ---------- Dec 11 (Eddie): accommodations and the time limit ----------
   Accommodations come from the teacher's page in this student's own doc (asg/{code}/a/{period}|{roster number}),
   which only this Chromebook can read once its entry is saved (firestore.rules). Nothing about them is on the shared
   assignment, so classmates never see who has what. */
const accOn = (f) => !!(ST.acc && ST.acc[f] && ST.A && C.isTest(ST.A.type));
let accTries = 0;
function watchAcc() {
    const A = ST.A, m = ST.me; if (!A || !m || !ST.meIn || !C.isTest(A.type) || !(m.ni >= 0) || !ST.code) return;
    const key = m.per + "|" + m.ni; if (ST.accKey === key) return;
    if (unsubAc) unsubAc(); ST.accKey = key; ST.acc = null;
    unsubAc = onSnapshot(doc(db, "asg", ST.code, "a", key), (s) => {
        const was = JSON.stringify(ST.acc); ST.acc = s.exists() ? s.data() : null; accTries = 0;
        if (JSON.stringify(ST.acc) !== was) draw();
    }, () => { unsubAc = null; ST.accKey = ""; if (++accTries <= 5) setTimeout(watchAcc, 3000 * accTries); });   // the entry may not have reached the server yet
}

/* ---------- Dec 17 (Eddie: "I want it to load for them on any Chromebook no matter what Chromebook they are on") ----------
   Corrections made with the test go to each Chromebook the student used (asg/{code}/r/{guest}), so a different
   Chromebook (or a lost guest sign-in) had nothing until the teacher's Assignments page was open again. The teacher's
   page now also keeps one copy per student at asg/{code}/k/{period}|{roster number}, which only a Chromebook whose own
   entry on these corrections is that period and roster number can read (firestore.rules, like accommodations). This
   Chromebook reads it only when it has no r doc of its own, so the Chromebook she took the test on costs nothing extra. */
function resPick() { ST.res = ST.resR || (ST.A && C.fixAhead(ST.A) ? ST.resK : null) || null; }
const resultAt = (v) => {
    const t = v && (v.updatedAt || v.at);
    return t && typeof t.toMillis === "function" ? t.toMillis() : t && t.seconds != null ? t.seconds * 1000 + Math.floor((+t.nanoseconds || 0) / 1e6) : +t || 0;
};
let kWait = 0;
function clearFixKeyWait() { clearTimeout(kWait); kWait = 0; }
function retryFixKey() {
    clearFixKeyWait(); if (unsubK) unsubK(); unsubK = null; ST.kKey = ""; ST.kIn = false; ST.rErr = false; watchFixKey(); draw();
}
function watchFixKey() {
    const A = ST.A, m = ST.me; if (ST.rErr || !A || !C.fixAhead(A) || !m || !ST.meIn || !ST.rIn || ST.resR || !(m.ni >= 0) || !m.per || !ST.code) return;
    const key = m.per + "|" + m.ni; if (ST.kKey === key) return;
    if (unsubK) unsubK(); ST.kKey = key; ST.resK = null; ST.resKAt = 0; clearFixKeyWait();
    kWait = setTimeout(() => {
        if (ST.kKey !== key || ST.resR || ST.resK) return;
        ST.rErr = true; ST.rIn = true; draw();
    }, 10000);
    unsubK = onSnapshot(doc(db, "asg", ST.code, "k", key), (s) => {
        const data = s.exists() ? s.data() : null, at = resultAt(data);
        if (at < ST.resKAt) return;
        ST.resKAt = at;
        const was = JSON.stringify(ST.res), first = !ST.kIn; ST.resK = data; ST.kIn = true; if (data) ST.rErr = false;
        if (data) clearFixKeyWait(); resPick();
        if (first || JSON.stringify(ST.res) !== was) draw();
    }, () => {
        clearFixKeyWait(); unsubK = null; ST.kKey = ""; ST.rIn = ST.rErr = true;
        draw();
    });
}

/* ---------- Dec 17 (Eddie: "make things super easy for kids to open it up and start right away ... happen automatically") ----------
   Her corrections (and her released test result) were made only by the teacher's Assignments page, while it was open.
   Now this page asks the hub server (functions-hub/fixAhead.js), which makes them the same way, with no page of the
   teacher's open: right after she turns in, when she opens the test or its corrections on a Chromebook that doesn't have
   them, and again now and then while she waits. What it writes reaches this page through the listeners already open
   (r and k above, fixStart's), so its answer here only picks the words on the screen and whether she turned it in on
   another Chromebook (st: ok | wait | notdone | noname | closed | page | nocode | err). Never in Student view. */
const FX = { asked: new Map(), busy: new Set(), n: new Map() };   // key: code|guest
const fixAns = (code) => FX.asked.get((code || ST.code) + "|" + ST.uid) || null;
async function askFix(code) {
    const key = code + "|" + ST.uid; if (!code || !ST.uid || PK.on || FX.busy.has(key) || !auth.currentUser) return;
    FX.busy.add(key); let out = { st: "err" };
    try {
        const tok = await auth.currentUser.getIdToken();
        const r = await fetch(HUB_FN(firebaseConfig.projectId), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ data: { op: "fix", code } }) });
        const j = await r.json().catch(() => null); if (j && j.result && typeof j.result.st === "string") out = j.result;
    } catch (e) { /* no wifi or no server: the words stay as before, and it asks again later */ }
    FX.busy.delete(key); FX.asked.set(key, Object.assign({}, out, { at: Date.now() }));
    // a test she is still taking here stays as it is (no redraw under her answer) unless she turned it in on another one
    if (ST.code === code && ST.A && C.isTest(ST.A.type) && ST.me && !ST.me.done && !out.done) return;
    // ask again later: still waiting on results (or no answer), the turn-in not on the server yet, or the docs not here yet
    const later = out.st === "wait" || out.st === "err" ? 91e3 : out.st === "notdone" || out.st === "noname" ? 6e3 : out.st === "ok" ? 21e3 : 0;
    if (later) setTimeout(() => { if (ST.code === code) draw(); }, later);
    if (ST.code === code) draw();
}
/* Dec 17 (Eddie, 1st period: a student did her corrections inside Schoology, then opened them full screen and saw no
   progress). Chrome keeps a page embedded in another site apart from the same page in its own tab, so the full tab is a
   new Chromebook here. Copying her other Chromebooks' work across (asg/{code}/f/{guest}.cy, js/carry.js) was done only
   by the teacher's Assignments page while it was open; now this page also asks the hub server for it (op carry,
   functions-hub/carryAhead.js) once her entry is on the server (first time on this code on this page) and when she comes
   back to the tab (at most every 20 s). The copy arrives through the notes listener already open (unsubF), so nothing
   else changes here. Never in Student view. */
const CYA = new Map(), CYA_BUSY = new Map();   // key: code|guest -> time of the last successful ask / current attempt
/** again: she came back to the tab (asks at most every 20 s); otherwise only the first time on this code. */
async function askCarry(code, again) {
    const A = ST.A, key = code + "|" + ST.uid;
    if (!code || code !== ST.code || !ST.uid || PK.on || !auth.currentUser || !A || !ST.me || !ST.meIn || C.isPaper(A) || A.status !== "open" || !(A.type === "fix" || C.isTest(A.type))) return;
    const last = CYA.get(key); if (CYA_BUSY.has(key) || (last && (!again || Date.now() - last < 20e3))) return;
    const n = Symbol(key), first = !last; CYA_BUSY.set(key, n); if (first) { ST.cyState = "loading"; draw(); }
    let timer = 0;
    try {
        const timeout = new Promise((_, no) => { clearTimeout(timer); timer = setTimeout(() => no(new Error("carry timeout")), 10000); });
        const sent = (async () => {
            const tok = await auth.currentUser.getIdToken();
            return fetch(HUB_FN(firebaseConfig.projectId), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ data: { op: "carry", code } }) });
        })();
        const r = await Promise.race([sent, timeout]); if (!r.ok) throw new Error("carry failed");
        clearTimeout(timer); if (CYA_BUSY.get(key) !== n || ST.code !== code) return;
        CYA.set(key, Date.now()); ST.cyState = "ok"; draw();
    } catch (e) {
        clearTimeout(timer); if (CYA_BUSY.get(key) !== n || ST.code !== code) return;
        CYA.set(key, null); ST.cyState = first ? "error" : "ok"; draw();
    } finally {
        clearTimeout(timer); if (CYA_BUSY.get(key) === n) CYA_BUSY.delete(key);
    }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && ST.code && ST.me) askCarry(ST.code, true); });
/** Ask (once, then again only as above) and return the last answer, or null while there is none. */
function wantFix(code) {
    if (!code || !ST.uid || PK.on) return null;
    if (ST.rErr) return { st: "err" };
    const key = code + "|" + ST.uid, a = FX.asked.get(key), tries = FX.n.get(key) || 0, age = a ? Date.now() - a.at : 0;
    const again = !a || (a.st === "wait" || a.st === "err" ? age > 90e3 && tries < 7
        : a.st === "notdone" ? !!(ST.me && ST.me.done) && age > 5e3 && tries < 4
        : a.st === "noname" ? !!ST.me && age > 5e3 && tries < 4
        : a.st === "ok" ? !ST.res && age > 20e3 && tries < 3 : false);
    if (again && !FX.busy.has(key)) { FX.n.set(key, tries + 1); askFix(code); }
    return a || null;
}
/** She turned this test in on another Chromebook (the server says so), and not on this one. */
const elseDone = () => !!(ST.A && ST.me && C.isTest(ST.A.type) && ST.A.fx && !ST.me.done && (fixAns() || {}).done);

/* The time limit: a quiet clock in the test's top bar (right side, beside Turn in). It starts the first time this
   student sees a question (the server's time, kept in their entry as t0, so a reload or another tab doesn't restart
   it), stops while the teacher has the class paused or on a break, turns amber at 5 minutes and red at 1 minute with a
   small note under it, and the student can hide it. When time runs out the test is turned in with every saved answer,
   or (the teacher's choice) they keep going and the teacher sees they went over. */
const CK = { code: "", sent: "", svAt: 0, off: 0, warned: {}, lp: 0, menu: false, upAt: 0, tip: null, tipT: 0 };
function clockReset() { CK.code = ""; CK.sent = ""; CK.off = 0; CK.warned = {}; CK.lp = 0; CK.menu = false; CK.upAt = 0; CK.tip = null; clearTimeout(CK.tipT); document.querySelectorAll(".dtip,.dcmenu").forEach((x) => x.remove()); }
const tsMs = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : +v || 0);
const nowS = () => Date.now() + CK.off;   // the server's time, as near as this Chromebook can tell
const tmOf = () => Object.assign({ pz: 0, nb: 0, on: 0 }, (ST.me && ST.me.tm) || {});
/** The whole time this student has, in ms (0 = no time limit). Extra time stretches it. */
function limMs() {
    const A = ST.A; if (!A || !C.isTest(A.type)) return 0;
    const m = +(A.opts && A.opts.tl) || 0; if (!(m > 0)) return 0;
    const xt = ST.acc && +ST.acc.xt > 1 ? Math.min(3, +ST.acc.xt) : 1;
    return Math.round(m * 60000 * xt);
}
const goOn = () => !!(ST.A && ST.A.opts && ST.A.opts.te === "go");
/** Time left in ms (negative once it's over), or null with no time limit. */
function leftMs() {
    const L = limMs(); if (!L) return null;
    const t0 = tsMs(ST.me && ST.me.t0); if (!t0) return L;
    const tm = tmOf(), n = nowS(); let used = n - t0 - (+tm.pz || 0);
    if (tm.on) used -= Math.max(0, n - tm.on);
    if (CK.lp) used -= Math.max(0, Date.now() - CK.lp);
    return L - Math.max(0, used);
}
const clockPaused = () => !!(tmOf().on || CK.lp);
/** Start this student's clock (once), and learn how far off this Chromebook's clock is. */
function startClock() {
    const m = ST.me; if (!m || m.done || !ST.meIn || CK.sent === ST.code + "|" + ST.uid) return;
    CK.sent = ST.code + "|" + ST.uid;
    const data = { per: m.per, ni: m.ni, sv: serverTimestamp() }; if (!tsMs(m.t0)) data.t0 = serverTimestamp();
    const at = Date.now();
    setDoc(mineRef(), data, { merge: true }).then(() => getDoc(mineRef())).then((s) => {
        const d = s.exists() ? s.data() : {}, sv = tsMs(d.sv);
        if (sv) CK.off = sv - at;
        if (d.t0 && ST.me && !tsMs(ST.me.t0)) ST.me.t0 = d.t0;
        clockTick();
    }).catch(() => { CK.sent = ""; });
}
function setTm(patch) {
    if (!ST.me) return; ST.me.tm = Object.assign(tmOf(), patch);
    setDoc(mineRef(), { per: ST.me.per, ni: ST.me.ni, tm: ST.me.tm }, { merge: true }).catch(() => {});
}
const hideKey = () => "clockoff-" + ST.code;
const clockHidden = () => local.get(hideKey()) === "1";
const fmtLeft = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); };
const R = 13, CIRC = 2 * Math.PI * R;
/** The clock button for the test's top bar. */
function clockEl() {
    const b = btn("dclock", null, (e) => { e.stopPropagation(); clockTap(); });
    b.innerHTML = '<svg class="dcring" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle class="tr" cx="16" cy="16" r="' + R + '"/><circle class="fg" cx="16" cy="16" r="' + R + '" stroke-dasharray="' + CIRC.toFixed(2) + '"/></svg>' + ico("clock").replace("<svg ", '<svg class="dcico" ') + '<span class="dct"><b></b><small></small></span>';
    paintClock(b); return b;
}
function paintClock(b) {
    b = b || document.querySelector("#main .dclock"); if (!b) return;
    const L = limMs(), left = leftMs(); if (left == null) return;
    const off = clockHidden(), over = left <= 0, paused = clockPaused();
    b.classList.toggle("off", off); b.classList.toggle("warn", !over && left <= 300000 && L > 360000); b.classList.toggle("last", over || left <= 60000);
    b.querySelector(".dct b").textContent = off ? "Show time" : over ? "Time's up" : fmtLeft(left);
    b.querySelector(".dct small").textContent = off ? "" : paused ? "Paused" : over ? (goOn() ? "Finish up" : "") : "Left";
    b.querySelector(".dcring .fg").setAttribute("stroke-dashoffset", (CIRC * (1 - Math.max(0, Math.min(1, left / L)))).toFixed(2));
    const words = off ? "Show the time left" : over ? "Time's up" : "Time left: " + Math.max(1, Math.ceil(left / 60000)) + (Math.ceil(left / 60000) === 1 ? " minute" : " minutes");
    if (b.getAttribute("aria-label") !== words) b.setAttribute("aria-label", words);
    b.setAttribute("aria-expanded", String(!!CK.menu));
}
/** A small note under the clock for a few seconds (5 minutes, 1 minute, time's up). It shows even with the clock hidden. */
function tip(text, kind, secs) { CK.tip = { text, kind, until: Date.now() + (secs || 8) * 1000 }; clearTimeout(CK.tipT); CK.tipT = setTimeout(() => { CK.tip = null; paintTip(); }, (secs || 8) * 1000); paintTip(); }
/** Floating things sit on the page (not inside the bar, which clips them), under the clock. */
function floatUnder(n) {
    const b = document.querySelector("#main .dclock"), bar = document.querySelector("#main .dfbar"); if (!b || !bar) return false;
    const r = b.getBoundingClientRect(), ph = innerWidth < 720;
    n.style.top = Math.round((ph ? bar.getBoundingClientRect().bottom : r.bottom) + 10) + "px";
    if (ph) { n.style.left = "50%"; n.style.right = "auto"; n.style.transform = "translateX(-50%)"; } else { n.style.right = Math.max(8, Math.round(innerWidth - r.right)) + "px"; n.style.left = "auto"; n.style.transform = "none"; }
    document.body.append(n); return true;
}
function paintTip() {
    document.querySelectorAll(".dtip").forEach((x) => x.remove());
    const t = CK.tip; if (!t || t.until < Date.now() || CK.menu) return;
    const n = el("div", "dtip" + (t.kind ? " " + t.kind : "")); n.setAttribute("role", "status"); n.innerHTML = ico("bell"); n.append(el("span", null, t.text));
    floatUnder(n);
}
function breaksLeft() { return accOn("br") ? Math.max(0, AC.BREAKS - (+tmOf().nb || 0)) : 0; }
function clockTap() {
    if (!breaksLeft()) { local.set(hideKey(), clockHidden() ? "" : "1"); paintClock(); return; }   // nothing else to pick: hide or show
    CK.menu = !CK.menu; paintMenu(); paintClock();
}
function paintMenu() {
    document.querySelectorAll(".dcmenu").forEach((x) => x.remove());
    if (!CK.menu) { paintTip(); return; }
    document.querySelectorAll(".dtip").forEach((x) => x.remove());
    const m = el("div", "dcmenu"); m.setAttribute("role", "menu");
    const item = (icon, big, small, fn) => { const b = btn("dcmi", null, () => { CK.menu = false; paintMenu(); fn(); }); b.setAttribute("role", "menuitem"); b.innerHTML = ico(icon); const t = el("span"); t.append(el("b", null, big), el("small", null, small)); b.append(t); m.append(b); return b; };
    const hid = clockHidden();
    item(hid ? "eye" : "eyeoff", hid ? "Show the time" : "Hide the time", hid ? "See how much time is left" : "You still get a note at 5 and 1 minute", () => { local.set(hideKey(), hid ? "" : "1"); paintClock(); });
    const n = breaksLeft();
    if (n) item("cup", "Take a break", "Your clock stops. " + n + (n === 1 ? " break" : " breaks") + " left", takeBreak);
    if (floatUnder(m)) { const first = m.querySelector("button"); if (first) first.focus(); }
}
document.addEventListener("click", (e) => { if (CK.menu && !e.target.closest(".dcmenu,.dclock")) { CK.menu = false; paintMenu(); paintClock(); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && CK.menu) { CK.menu = false; paintMenu(); paintClock(); const b = document.querySelector("#main .dclock"); if (b) b.focus(); } });
addEventListener("resize", () => { if (CK.menu) paintMenu(); else paintTip(); });
function takeBreak() {
    if (!breaksLeft() || tmOf().on) return;
    const q = document.querySelector("#main .dq"); if (q && box) keep(+q.dataset.k, +q.dataset.i, false);   // what's in the box is saved first
    setTm({ nb: (+tmOf().nb || 0) + 1, on: nowS() }); draw();
}
function endBreak() {
    const tm = tmOf(); if (!tm.on) return;
    setTm({ pz: (+tm.pz || 0) + Math.max(0, nowS() - tm.on), on: 0 }); draw();
}
/** On a break: the test is hidden and the clock is stopped. */
function breakCard() {
    const c = el("div", "dbrk"), b = el("div", "dbrkbox"); c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "On a break");
    const i = el("div", "dbrkico"); i.innerHTML = ico("cup");
    const left = leftMs(), n = breaksLeft();
    b.append(i, el("h2", null, "On a break"), el("p", null, "Your clock is stopped and your answers are saved. Your test is hidden until you come back."));
    if (left != null) b.append(el("p", "dbrkbig", fmtLeft(left)), el("p", "dbrksm", "left when you come back" + (n ? " · " + n + (n === 1 ? " break" : " breaks") + " left after this" : "")));
    const go = btn("pbtn go", "Back to my test", endBreak); b.append(go); c.append(b);
    setTimeout(() => go.focus(), 0); return c;
}
/** Time ran out: turn it in with every saved answer (what's in the box goes in too, unless it's half filled). */
function timesUp() {
    if (!ST.me || ST.me.done || ST.turning || Date.now() < CK.upAt) return;
    CK.upAt = Date.now() + 15000; CK.menu = false; paintMenu();
    const q = document.querySelector("#main .dq"); if (q && box) keep(+q.dataset.k, +q.dataset.i, false);
    ST.me.tm = Object.assign(tmOf(), { up: 1, on: 0 });
    sendWork();   // Dec 16: her board work still waiting goes up first (nothing is sent once it is turned in)
    ST.me.done = true; ST.me.sub = Date.now(); ST.turning = "send"; ST.err = "";
    save().then(() => { if (ST.saved === "fail") { ST.me.done = false; delete ST.me.sub; ST.err = "Time's up, but it couldn't be turned in yet. Check the Wi-Fi."; } ST.turning = ""; draw(); });
    draw();
}
/** Once a second: the clock, its notes, the teacher's pause, and time running out. */
function clockTick() {
    const A = ST.A, m = ST.me;
    if (!A || !m || !C.isTest(A.type) || m.done || ST.turning || A.status !== "open" || !limMs()) { if (CK.lp) CK.lp = 0; return; }
    // The teacher's pause, freeze, "wait" or "class is over" stops the clock (not counted twice with a break)
    const L = liveNow(), held = !!(L && (L.st === "pause" || L.st === "wait" || L.st === "end" || L.fz));
    if (held && !CK.lp && tsMs(m.t0) && !tmOf().on) CK.lp = Date.now();
    else if (!held && CK.lp) { const add = Date.now() - CK.lp; CK.lp = 0; setTm({ pz: (+tmOf().pz || 0) + add }); }
    paintClock();
    if (!tsMs(m.t0) || clockPaused()) return;
    const left = leftMs(), lim = limMs(), w = CK.warned;
    if (left > 0) {
        if (left <= 60000 && lim > 120000 && !w.one) { w.one = w.five = 1; tip("1 minute left", "last"); }
        else if (left <= 300000 && lim > 360000 && !w.five) { w.five = 1; tip("5 minutes left", ""); }
        return;
    }
    if (goOn()) { if (!w.up) { w.up = 1; tip("Time's up. Finish up and turn it in.", "last", 12); if (!tmOf().ov) setTm({ ov: 1 }); } return; }
    timesUp();
}
setInterval(clockTick, 1000);

function testCard() {
    const A = ST.A, n = A.skills.length, o = optsOf();
    const titled = (into) => { const ht = el("div", "dftitle"); ht.append(el("p", "dkind", C.TYPES[A.type].label), el("h1", null, A.title)); const due = dueLine(); if (due) ht.append(due); into.append(ht); return ht; };
    // Dec 17: not turned in on this Chromebook: the server says whether she turned it in on another one (and then makes her
    // result and corrections here), so a second Chromebook doesn't show her a blank test to take again
    if (A.fx && !ST.me.done && !ST.turning && ST.meIn) wantFix(ST.code);
    // Turning in, turned in or closed: the plain card (nothing to work on, so no board)
    if (ST.turning || ST.me.done || cyDone() || elseDone() || A.status !== "open") {
        const c = card("wide dfin"), head = el("div", "dhead"); titled(head); c.append(head);
        { const pl = heldLine(); if (pl) c.append(pl); }   // Dec 11 (#1)
        return ST.turning ? sendingBody(c) : resultBody(c);
    }
    // Dec 4: a fresh-numbers question shows the problem the teacher's page built for this student (no answer in it)
    watchAcc(); watchFixKey();
    const view = C.testView(A, ST.me.per, ST.me.ni >= 0 ? ST.me.ni : -1, seed()), items = view.map((v) => v.i), order = C.testOrder(n, seed(), o.shuffle);
    if (ST.q >= n) ST.q = 0;
    const L = liveNow(), paceN = L && L.pace ? Math.min(n, L.pace) : n;
    if (ST.q >= paceN) ST.q = Math.max(0, paceN - 1);
    if (ST.review) return reviewCard(order, n, paceN);   // Dec 22: the last look before Turn in
    const k = order[ST.q], sk = A.skills[k], ans = ANS(), fl = flagsOf();   // Dec 16: with her answers from her other Chromebooks
    // Dec 11: 3 choices (accommodation): the wrong choices the teacher's page picked for this student are taken away
    let it = view[k].it; const drop = accOn("c3") && ST.acc.drop ? ST.acc.drop[k] : null;
    if (it && Array.isArray(drop) && drop.length && it.ch && it.ch.length > 2) { const ch = it.ch.filter((t) => !drop.includes(String(t))); if (ch.length >= 2) it = Object.assign({}, it, { ch }); }
    // Dec 14 ("Check this kid" flags): how long each question has been on screen, and the question as shown (choices taken
    // away by an accommodation stay away), for keep() below
    { const now = Date.now(); ST.qSec = ST.qSec || {}; if (!ST.vis || ST.vis.k !== k) { if (ST.vis) ST.qSec[ST.vis.k] = (ST.qSec[ST.vis.k] || 0) + (now - ST.vis.at); ST.vis = { k, at: now }; } ST.shownIt = { k, it }; }
    const f = frame("dtest" + (accOn("bt") ? " dbig" : "") + (accOn("ra") ? " dra" : "")), c = f.c;
    titled(f.bar);
    const nav = el("div", "dnav"); nav.setAttribute("aria-label", "Questions");
    // Dec 10 (test audit #11): moving to another question keeps the show-work rule (keep(..., "work"))
    order.forEach((kk, j) => { const b = btn("dnq" + (j === ST.q ? " on" : "") + (ans[kk] && ans[kk].y ? " has" : "") + (fl[kk] ? " flag" : "") + (j >= paceN ? " held" : ""), String(j + 1), () => { ST.qOpen = false; if (j >= paceN) { ST.err = "Wait here. Your teacher will let you go on."; draw(); return; } if (!keep(k, items[k], "work")) return; ST.q = j; draw(); }); b.setAttribute("aria-label", "Question " + (j + 1) + (ans[kk] && ans[kk].y ? ", answered" : "") + (fl[kk] ? ", flagged" : "")); if (j === ST.q) b.setAttribute("aria-current", "step"); nav.append(b); });
    // Dec 15 (Eddie picked C, "more space to work problems out"): one slim bar. "Question 8 of 26" with back and next; tap it
    // for every number in a grid (blue = answered, amber = this one). The page's own top bar (name, Aa) moves into this bar.
    f.bar.append(qPicker(nav, n, paceN), el("div", "dfhdr"));
    const left = order.filter((kk) => !(ans[kk] && ans[kk].y)).length;
    if (limMs()) { f.bar.append(clockEl()); startClock(); setTimeout(() => { paintMenu(); if (!CK.menu) paintTip(); }, 0); }   // Dec 11: the time limit
    const tb = iBtn("pbtn ghost dfturn", "done", "Turn in", () => toReview(k, items[k])); if (left) tb.append(el("small", null, left + " blank")); { const w = el("div", "dturn"); w.append(tb); f.bar.append(w); }
    { const pl = heldLine(); if (pl) f.q.append(pl); }   // Dec 11 (#1)
    // Dec 11: a bonus question says so in its heading
    const qc = el("div", "dq"); qc.dataset.k = k; qc.dataset.i = items[k]; qc.append(qHead("Question " + (ST.q + 1) + " of " + n + (sk.bx ? " · Bonus · +" + (+sk.w || 1) + (+sk.w === 1 ? " point" : " points") : (+sk.w || 1) !== 1 ? " · " + sk.w + " points" : ""), it)); { qc.firstChild.append(flagBtn(k, nav.children[ST.q])); const fb = foldBtn(f); if (fb) qc.firstChild.append(fb); }
    if (it) qc.append(mathEl("p", "dqt", it.q), RA.esLine(it.q, (t) => mathEl("p", null, t))); f.q.append(qc);
    if (!it) return c;
    { const tools = el("div", "dftools"); toolsInto(tools); if (tools.childNodes.length) f.q.append(tools); }
    if (paceN < n) f.q.append(el("p", "pnote dheld", "Your teacher is pacing the class: questions 1 to " + paceN + " for now."));
    // Dec 10 (test audit #7): turned it in on another Chromebook? Their corrections open here too (same name).
    // Dec 22: only where a student who already turned it in would land, a test with nothing on it yet (it sat on every question).
    if (A.fx && ST.q === 0 && left === n) { const p = el("p", "pnote dother"); p.append("Turned this in on another Chromebook? ", btn("plink", "Go to your corrections", () => goFix(A.fx))); f.q.append(p); }
    padFor(W.keyOf(k, items[k])); boardPad(f, workOn(sk) ? "Show your thinking here (needed before you save)" : "Show your thinking here");
    box = answerBox(it.b || "", it.ch && it.ch.length >= 2 ? it.ch : null, crossFor(W.keyOf(k, items[k])));
    fitChoices(box);
    if (ans[k] && ans[k].y) box.fill(ans[k].y);
    boxKey = W.keyOf(k, items[k]); { const d = drBox(boxKey); if (d && (d.at || 0) > ((ans[k] && ans[k].at) || 0)) box.restore(d.b); }   // Dec 11: typed but not saved before she left
    box.el.addEventListener("input", boxChanged); box.el.addEventListener("click", boxChanged);
    const fm = el("form", "pform ans dform"); fm.append(box.el);
    const last = ST.q >= paceN - 1, look = last && n > 1 && paceN === n, go = btn("pbtn go", look ? "Save and review" : last ? "Save" : "Save and next");   // Dec 22: the last question goes on to the review page
     go.type = "submit"; fm.append(go);
    fm.onsubmit = (e) => { e.preventDefault(); if (keep(k, items[k], true)) { if (look) return openReview(); if (!last) ST.q++; draw(); } };
    f.dock.append(fm, el("p", "pnote dsaved", savedText()), errLine());
    setTimeout(() => { if (box) box.focus({ preventScroll: true }); }, 0);
    return c;
}
/** Save what's in the box for question k (when it changed). */
function keep(k, i, loud) {
    if (!box) return true; const r = box.read();
    if (r.err && r.blank && loud === "turn") return true;   // Dec 11: a box left empty on Turn in is just a blank question (counted in "N blank" below), not a half-filled one
    if (r.err) { if (loud === true || loud === "turn") { ST.err = r.err; draw(); return false; } return true; }   // moving on: an unreadable box isn't saved, as before; Turn in stops (Dec 10 audit: a half-filled fraction was dropped and turned in blank)
    const y = String(r.t || "").trim().slice(0, C.ANS_MAX), cur = ANS()[k];   // Dec 16: an answer carried from her other Chromebook, unchanged, isn't saved again
    const wk = W.keyOf(k, i), dirtyWork = padKey === wk && pad.work().length > (sentN.get(wk) || 0);   // Dec 11: sentN, as the auto-save
    if (dirtyWork) { if (batchWork()) queueWork(wk); else saveWork(wk); }   // Dec 16: on a quiz or test it waits for the next batch
    if ((cur && cur.y) === y || (!cur && !y)) { if (y) drClearBox(wk); return true; }
    if (loud && y && workOn(ST.A.skills[k]) && !W.shown(padKey === wk ? pad.work() : WK.get(wk))) { ST.err = "Show your thinking on the pad first, then save."; draw(); return false; }
    // Dec 14 ("Check this kid" flags, teacher's page only): s, seconds this question was on screen before its first answer;
    // qc, answers changed again within a few seconds; plus signsOf (words, choice picked, pad numbers)
    const now = Date.now(), onMs = ((ST.qSec || {})[k] || 0) + (ST.vis && ST.vis.k === k ? now - ST.vis.at : 0);
    const s = cur && cur.s != null ? cur.s : Math.min(900, Math.round(onMs / 1000));
    const qc = (+(cur && cur.qc) || 0) + (cur && cur.y && cur.y !== y && now - (+cur.at || 0) < GF.RULES.flipMs ? 1 : 0);
    const sh = ST.shownIt && ST.shownIt.k === k ? ST.shownIt.it : null;
    ST.me.ans = Object.assign({}, ST.me.ans, { [k]: Object.assign({ i, y, at: now, s }, qc ? { qc } : {}, signsOf(sh, y, padKey === wk, workOn(ST.A.skills[k]))) }); ST.err = ""; save(k); drClearBox(wk); return true;
}
/* ---------- Dec 22 (phase 3 of the student screens audit): the review page ----------
   Turn in (and Save on the last question) opens one page with every question: answered, blank or flagged. Tap one to go to
   it. Only this page turns the test in. It shows no answers, so a screen a neighbor can see gives nothing away. */
function flagBtn(k, chip) {
    const b = iBtn("dqflag", "flag", "Flag", () => { setFlag(k, !flagsOf()[k]); paint(); });
    const paint = () => { const on = !!flagsOf()[k]; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.lastChild.textContent = on ? "Flagged" : "Flag"; b.title = on ? "Take the flag off" : "Flag this question to come back to it";
        if (chip) { chip.classList.toggle("flag", on); chip.setAttribute("aria-label", chip.getAttribute("aria-label").replace(/, flagged$/, "") + (on ? ", flagged" : "")); } };
    paint(); return b;
}
function openReview() {
    ST.review = true; ST.err = ""; ST.qOpen = false;
    if (ST.vis) { ST.qSec = ST.qSec || {}; ST.qSec[ST.vis.k] = (ST.qSec[ST.vis.k] || 0) + (Date.now() - ST.vis.at); ST.vis = null; }   // no question is on screen
    draw(); window.scrollTo(0, 0); const h = document.querySelector("#main .drv h1"); if (h) h.focus({ preventScroll: true });
}
function toReview(k, i) { if (keep(k, i, "turn")) openReview(); }   // Dec 10 (test audit #11): the show-work rule holds for Turn in too, and a half-filled box stops it
function reviewCard(order, n, paceN) {
    const c = card("wide drv"), ans = ANS(), fl = flagsOf(), has = (kk) => !!(ans[kk] && ans[kk].y), items = C.testView(ST.A, ST.me.per, ST.me.ni >= 0 ? ST.me.ni : -1, seed()).map((v) => v.i);
    const done = order.filter(has).length, flagged = order.filter((kk) => fl[kk]).length, blank = n - done; box = null; boxKey = "";
    const go = (j) => { ST.review = false; ST.q = j; ST.err = ""; draw(); window.scrollTo(0, 0); };
    const head = el("div", "drvh"), ht = el("div"), h1 = el("h1", null, "Check your " + C.TYPES[ST.A.type].word); h1.tabIndex = -1; ht.append(el("p", "dkind", ST.A.title), h1); head.append(ht);
    if (limMs()) { head.append(clockEl()); startClock(); }
    c.append(head);
    { const pl = heldLine(); if (pl) c.append(pl); }
    const sum = el("div", "drvs"), pill = (cls, num, word) => { const p = el("span", "drvp " + cls); p.append(el("b", null, String(num)), " " + word); sum.append(p); };
    pill("has", done, "answered"); pill("blank", blank, "blank"); pill("flag", flagged, "flagged"); c.append(sum);
    c.append(el("p", "plead", blank || flagged ? "Tap a question to go back to it." : "Every question has an answer. Tap one to check it again, or turn it in."));
    const list = el("div", "drvg"); list.setAttribute("role", "group"); list.setAttribute("aria-label", "Questions");
    order.forEach((kk, j) => {
        const held = j >= paceN, half = !has(kk) && !!drBox(W.keyOf(kk, items[kk])), word = held ? "Not open yet" : has(kk) ? "Answered" : half ? "Not finished" : "Blank";
        const b = btn("drvq" + (has(kk) ? " has" : " blank") + (fl[kk] ? " flag" : ""), null, () => go(j)); b.disabled = held;
        b.append(el("b", null, String(j + 1)), el("small", null, word)); if (fl[kk]) b.insertAdjacentHTML("beforeend", ico("flag"));
        b.setAttribute("aria-label", "Question " + (j + 1) + ", " + word.toLowerCase() + (fl[kk] ? ", flagged" : "")); list.append(b);
    });
    c.append(list);
    const row = el("div", "drvr"); row.append(iBtn("pbtn ghost", "back", "Keep working", () => go(ST.q)), iBtn("pbtn go dfturn drvgo", "done", "Turn it in", turnIn));
    c.append(row, el("p", "pnote", "You can't change your answers after you turn it in."), errLine());
    return c;
}
async function turnIn() {
    const n = ST.A.skills.length, left = n - Object.values(ANS()).filter((a) => a && a.y).length;
    // Dec 22: the review page is the "are you sure"; blanks are asked about once more
    if (left && !await ask("You left " + left + (left === 1 ? " question" : " questions") + " blank", "Turn it in anyway? You can't change it after.", "Turn it in", "Keep working")) return;
    if (!ST.me || ST.me.done || ST.turning || !ST.A || ST.A.status !== "open") return;   // the clock, or the teacher, got there first
    // Dec 10 (test audit #5): don't say "Turned in" until the save is confirmed. A failed save takes it back.
    sendWork();   // Dec 16: her board work still waiting goes up first (nothing is sent once it is turned in)
    ST.me.done = true; ST.me.sub = Date.now(); ST.turning = "send"; ST.err = "";
    window.addEventListener("beforeunload", holdLeave);
    const slow = setTimeout(() => { if (ST.turning) { ST.turning = "slow"; draw(); } }, 8000);
    save().then(() => {
        clearTimeout(slow); window.removeEventListener("beforeunload", holdLeave);
        if (ST.saved === "fail") { ST.me.done = false; delete ST.me.sub; ST.err = "Not turned in yet. " + (/Wi-Fi/.test(ST.err) ? "Check the Wi-Fi, then tap Turn in again." : ST.err); }
        else { ST.review = false; drDrop(); if (ST.A && ST.A.fx) { FX.asked.delete(ST.code + "|" + ST.uid); askFix(ST.code); } }   // Dec 11: turned in, so nothing to put back; Dec 17: her corrections, now
        ST.turning = ""; draw();
    });
    draw();
}
/* Dec 22 (student screens audit): the browser's own confirm box makes Chrome leave full screen, so tapping Cancel on
   "Turn it in?" put up the "You left full screen" cover and counted as a leave. This asks on the page instead. */
let ASK = null;   // the open question's answer function
function ask(title, text, yes, no) {
    if (ASK) ASK(false);
    return new Promise((done) => {
        const w = el("div", "dbrk dask"), b = el("div", "dbrkbox"), from = document.activeElement;
        w.setAttribute("role", "alertdialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "daskT"); w.setAttribute("aria-describedby", "daskP");
        const h = el("h2", null, title), p = el("p", null, text); h.id = "daskT"; p.id = "daskP";
        const go = btn("pbtn go", yes, () => end(true)), back = btn("pbtn ghost", no, () => end(false)), row = el("div", "daskrow"); row.append(back, go);
        b.append(h, p, row); w.append(b);
        const key = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === back ? go : back).focus(); } };
        const stay = (e) => { if (!w.contains(e.target) && !(e.target.closest && e.target.closest(".fgCover"))) back.focus(); };   // a redraw behind it can't take the keys
        const end = (v) => { if (ASK !== end) return; ASK = null; document.removeEventListener("focusin", stay, true); w.remove(); if (!v && from && from.isConnected && from.focus) from.focus({ preventScroll: true }); done(v); };
        ASK = end; w.addEventListener("keydown", key); document.addEventListener("focusin", stay, true);
        document.body.append(w); back.focus();
    });
}
function holdLeave(e) { e.preventDefault(); e.returnValue = ""; return ""; }
function sendingBody(c) {
    c.append(el("p", "plead", ST.turning === "slow" ? "Still turning it in…" : "Turning it in…"));
    c.append(el("p", "pnote", ST.turning === "slow" ? "The Wi-Fi is slow. Keep this page open and don't close the Chromebook until it says Turned in." : "Keep this page open."));
    return c;
}
function resultBody(c) {
    const A = ST.A, r = ST.res;
    if (!ST.me.done && A.status !== "open" && !elseDone()) c.append(el("p", "plead", "This " + C.TYPES[A.type].word + " is closed."));
    else if (ST.me.tm && ST.me.tm.up) { const n = ST.A.skills.length, got = Object.values(ST.me.ans || {}).filter((a) => a && a.y).length;   // Dec 11: the clock turned it in
        c.append(el("p", "dall", "Time's up."), el("p", "pnote", "Your test was turned in for you with every answer you saved: " + got + " of " + n + (n === 1 ? " question" : " questions") + " answered.")); }
    else {   // Dec 15 (Eddie: the finish screen was hard to read): a clear "done" moment with how many they answered
        const n = A.skills.length, got = Object.values(ANS()).filter((a) => a && a.y).length, d = el("div", "ddone");
        d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        const t = el("div"); t.append(el("p", "dall", !ST.me.done && (cyDone() || elseDone()) ? "Turned in on another Chromebook." : "Turned in. Nice work."));
        if (C.isTest(A.type) && n && !(elseDone() && !cyDone())) t.append(el("p", "ddonen", got + " of " + n + (n === 1 ? " question" : " questions") + " answered"));   // Dec 17: her answers aren't on this Chromebook
        d.append(t); c.append(d);
    }
    if ((ST.me.done || cyDone() || elseDone() || (A.status !== "open" && C.answered(ST.me))) && A.fx) fixStart(c);   // Dec 10 audit: closed before they tapped Turn in counts as finished
    if (!r) { c.append(el("p", "pnote", "Your teacher will share your results.")); return c; }
    // Dec 11: bonus points add on top (the score stops at 100%)
    const bx = +r.bx || 0, sc = el("div", "dscore"); sc.append(ring(r.of ? Math.min(1, (r.pts + bx) / r.of) : 0, "Your score"), el("div", "dscoret")); sc.lastChild.append(el("b", null, r.pts + " of " + r.of), el("span", null, "points"));
    if (bx) sc.lastChild.append(el("span", "dbonus", "+ " + bx + " bonus " + (bx === 1 ? "point" : "points")));
    if (r.fix != null) sc.lastChild.append(el("span", "dfixline", "With corrections: " + C.pct(r.fix)));
    c.append(sc);
    if (r.later) c.append(el("p", "pnote", "The answers come out after the due date."));   // Dec 5: so they don't reach a later period first
    if (Array.isArray(r.q) && r.q.length) {
        const ol = el("ol", "dres");
        r.q.forEach((x, j) => { const li = el("li", x.ok ? "ok" : "no"); li.append(el("b", null, x.ok ? "✓" : "✗"), mathEl("span", "dresq", x.q || "Question " + (j + 1))); const p = el("small"); if (x.bx) p.append(el("strong", "dresbx", "Bonus · ")); p.append("You: "); p.append(V.mathText(x.y || "(blank)")); if (!x.ok && x.a) { p.append(" · Answer: "); p.append(V.mathText(x.a)); } li.append(p); ol.append(li); });
        c.append(ol);
    }
    return c;
}

/* Dec 9 (Eddie): corrections made with the test. After turning it in, the student starts theirs right here: their own
   doc on the corrections code says which questions they missed, once the teacher's page has checked the test. */
/** Open the test's corrections as this student: their entry there first (same period and name), so the teacher's page
    sends their corrections to this Chromebook too. Used by "Start corrections" and "Go to your corrections". */
async function goFix(fx) {
    const m = ST.me;
    if (m) try { const ref = doc(db, "asg", fx, "p", ST.uid), had = await getDoc(ref);
        if (!had.exists()) await setDoc(ref, { per: m.per, ni: m.ni, nm: m.nm || "", at: Date.now(), lg: [], ans: {}, done: false }); }
    catch (err) { ST.err = "Couldn't open your corrections. Tell your teacher."; draw(); return; }
    try { history.replaceState(null, "", location.pathname + "?c=" + fx); } catch (err) { /* ok */ }
    open(fx);
}
function fixStart(c) {
    const fx = ST.A.fx;
    if (ST.me.done && !(ST.cy && (ST.cy.w || []).length)) local.set("tc-" + fx, ST.code);   // Dec 22: all her test work is on this Chromebook's own entry, so corrections can read it with no server
    // Dec 17: nothing here yet? The server makes her result and corrections when they're due (no page of the teacher's open)
    const a = ST.turning ? null : !ST.res || !ST.fxr ? wantFix(ST.code) : fixAns();
    // Dec 10 (test audit #2): corrections show which questions were missed, so they wait for the test results
    if (!ST.res && !(a && a.st === "ok")) { const w = el("div", "dfixgo"); w.append(el("b", null, "Test corrections"), el("span", null, a && a.st === "closed" ? "Your teacher has closed the corrections." : !a || a.st === "notdone" ? "Getting your corrections ready. Keep this page open." : "Your corrections open when your teacher shares your test results.")); c.append(w); return; }
    if (!unsubX) unsubX = onSnapshot(doc(db, "asg", fx, "r", ST.uid), (s) => { ST.fxr = s.exists() ? s.data() : null; draw(); }, () => { ST.fxr = null; });
    const box = el("div", "dfixgo"), x = ST.fxr;
    if (x === undefined || x === null) box.append(el("b", null, "Test corrections"), el("span", null, "Getting your corrections ready. Keep this page open. If it takes more than a minute, tell your teacher."));
    else if (!(x.q || []).length) box.append(el("b", null, "Nothing to correct"), el("span", null, "You have nothing to fix on this test. Nice work."));   // Dec 11: also a test a bonus brought to 100%
    else {
        const n = x.q.length; box.append(el("b", null, "Test corrections"), el("span", null, "Fix the " + (n === 1 ? "question" : n + " questions") + " you missed to raise your test score."));
        box.append(btn("pbtn go", "Start corrections", async (e) => {
            e.currentTarget.disabled = true; goFix(fx);
        }));
    }
    c.append(box);
}

/* ---------- start ---------- */
const qs = new URLSearchParams(location.search), qcode = qs.get("c") || qs.get("code") || "";
// The game page (play.html) hands over a code the student typed there, once, in this tab only (Dec 11).
let handed = ""; try { handed = sessionStorage.getItem("anchorboard-do-typed") || ""; sessionStorage.removeItem("anchorboard-do-typed"); } catch (e) { /* ok */ }
if (C.validCode(qcode)) open(qcode, handed === qcode);
else { const last = local.get("code"); if (C.validCode(last)) { ST.code = last; } draw(); signInSoon().catch(() => {}); }   // Dec 12: sign in while the code is typed

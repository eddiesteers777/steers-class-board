/* ==========================================
   Anchor Board — This or That on a Chromebook (vote.html, reached from /join with the code on the board).
   Eddie, 2026-12-12: students vote as they walk in, then the bell ringer breaks the results down.
   No account: the page signs in as an anonymous guest on this device (its own Firebase app, "play", like /join),
   so one Chromebook keeps one entry. A student picks their name and taps a choice; the vote is saved in their own
   entry, rooms/{code}/p/{me} { ni, nm, a: { n: time, q: "tot", t: choice } }, the same rooms and rules as the games.
   The teacher's Remote counts one vote per name and shows only the counts on the board. A student can change
   their vote while it is open. Results are never shown here: they are on the board.
========================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { firebaseConfig } from "./firebaseConfig.js?v=1";
import { getAuth, signInAnonymously, onAuthStateChanged, setPersistence, browserLocalPersistence, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { initializeFirestore, doc, onSnapshot, setDoc, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { ICONS, COLS } from "./totCore.js?v=1";

const app = initializeApp(firebaseConfig, "play");
const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
const auth = getAuth(app), db = initializeFirestore(app, appleTouch ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    try {
        if (new URLSearchParams(location.search).has("emu")) sessionStorage.setItem("anchorboard-emu", "1");
        if (sessionStorage.getItem("anchorboard-emu")) { connectFirestoreEmulator(db, "127.0.0.1", 8080); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); }
    } catch (e) { /* storage blocked */ }
}
setPersistence(auth, browserLocalPersistence).catch(() => {});

const main = document.getElementById("main");
const ST = { uid: "", code: "", room: null, me: null, step: "code", err: "", busy: false, typed: "" };
let unsubRoom = null, unsubMe = null;
const keep = { get: (k) => { try { return sessionStorage.getItem("ab-vote-" + k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { sessionStorage.setItem("ab-vote-" + k, v); } catch (e) { /* ok */ } } };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "vt-ic");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.8"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.innerHTML = ICONS[k] || ""; return s; };

function stop() { if (unsubRoom) unsubRoom(); if (unsubMe) unsubMe(); unsubRoom = unsubMe = null; }
function open(code) {
    stop(); ST.code = code; ST.room = null; ST.me = null; ST.busy = true; ST.err = ""; draw();
    unsubRoom = onSnapshot(doc(db, "rooms", code), (s) => {
        ST.busy = false;
        if (!s.exists() || s.data().kind !== "tot") {
            if (ST.room) { ST.room = { ...ST.room, status: "done" }; draw(); return; }
            stop(); ST.code = ""; ST.step = "code"; ST.err = "No vote has that code. Check the board."; draw(); return;
        }
        ST.room = s.data(); keep.set("code", code);
        if (ST.step === "code") ST.step = ST.me ? "vote" : "name";
        draw();
    }, () => { ST.busy = false; stop(); ST.code = ""; ST.step = "code"; ST.err = "Couldn't open that vote. Check the code."; draw(); });
    unsubMe = onSnapshot(doc(db, "rooms", code, "p", ST.uid), (s) => {
        ST.me = s.exists() ? s.data() : null;
        if (ST.me && ST.step === "name") ST.step = "vote";
        draw();
    }, () => {});
}
async function write(data) {
    ST.busy = true; draw();
    try { await setDoc(doc(db, "rooms", ST.code, "p", ST.uid), data, { merge: true }); ST.err = ""; return true; }
    catch (e) { ST.err = ST.room && ST.room.status === "done" ? "Voting is closed. Look at the board." : "That didn't save. Tap again."; return false; }
    finally { ST.busy = false; draw(); }
}
async function pickName(ni, nm) {
    const ok = await write({ ni, nm: String(nm).slice(0, 24), at: Date.now() });
    if (ok) ST.step = "vote";
    draw();
}
async function vote(i) {
    if (!ST.room || ST.room.status !== "play") return;
    await write({ a: { n: Date.now(), q: "tot", t: String(i) }, at: Date.now() });
}

function card(cls) { const c = el("section", "pcard " + (cls || "")); main.replaceChildren(c); return c; }
function draw() {
    const R = ST.room;
    if (ST.step === "code") {
        const c = card(); c.append(el("h1", "", "This or That"), el("p", "plead", "Type the code on the board."));
        const f = el("form", "prow"), inp = el("input", "vt-code"); inp.inputMode = "numeric"; inp.maxLength = 7; inp.autocomplete = "off"; inp.placeholder = "123 456"; inp.value = ST.typed; inp.setAttribute("aria-label", "Code");
        const go = el("button", "pbtn go", ST.busy ? "Opening…" : "Go"); go.type = "submit"; go.disabled = ST.busy;
        f.onsubmit = (e) => { e.preventDefault(); const v = inp.value.replace(/\D/g, ""); ST.typed = inp.value; if (/^[1-9]\d{5}$/.test(v)) open(v); else { ST.err = "The code is 6 numbers."; draw(); } };
        f.append(inp, go); c.appendChild(f);
        if (ST.err) c.appendChild(el("p", "vt-err", ST.err));
        setTimeout(() => inp.focus(), 0); return;
    }
    if (!R) { card().appendChild(el("p", "plead", "Opening the vote…")); return; }
    if (R.status === "done" && !ST.me) { const c = card(); c.append(el("h1", "", "Voting is closed"), el("p", "plead", "Look at the board.")); return; }
    if (ST.step === "name") {
        const c = card("wide"); c.append(el("h1", "", R.q || "This or That"), el("p", "plead", "Tap your name."));
        const names = Array.isArray(R.names) ? R.names : [], taken = new Set(Array.isArray(R.taken) ? R.taken : []);
        if (names.length) {
            const g = el("div", "pnames");
            names.forEach((n, i) => { const b = el("button", "pname", n); b.type = "button"; b.disabled = taken.has(i) || ST.busy; b.onclick = () => pickName(i, n); g.appendChild(b); });
            c.appendChild(g);
        } else {
            const f = el("form", "prow"), inp = el("input", "vt-code vt-nm"); inp.maxLength = 24; inp.placeholder = "Your first name"; inp.setAttribute("aria-label", "Your first name");
            const go = el("button", "pbtn go", "Next"); go.type = "submit";
            f.onsubmit = (e) => { e.preventDefault(); const v = inp.value.trim(); if (v) pickName(-1, v); };
            f.append(inp, go); c.appendChild(f);
        }
        if (ST.err) c.appendChild(el("p", "vt-err", ST.err));
        return;
    }
    // vote
    const mine = ST.me && ST.me.a && ST.me.a.q === "tot" ? +ST.me.a.t : -1, open2 = R.status === "play";
    const c = card("wide vt");
    c.append(el("p", "vt-who", (ST.me && ST.me.nm ? ST.me.nm + " · " : "") + (open2 ? (mine >= 0 ? "You voted. You can change it until voting closes." : "Tap one.") : "Voting is closed. Look at the board.")));
    c.appendChild(el("h1", "", R.q || "This or That"));
    const row = el("div", "vt-row"); row.dataset.k = String((R.ch || []).length);
    (R.ch || []).forEach((nm, i) => {
        const b = el("button", "vt-ch" + (mine === i ? " on" : "")); b.type = "button"; b.style.setProperty("--c", COLS[i] || COLS[0]);
        b.disabled = !open2 || ST.busy; b.setAttribute("aria-pressed", String(mine === i));
        const ik = (R.ic || [])[i];
        if (ik && ICONS[ik]) b.appendChild(icon(ik)); else b.appendChild(el("span", "vt-ic vt-let", String(nm || "?").charAt(0).toUpperCase()));
        b.appendChild(el("b", "", nm));
        if (mine === i) b.appendChild(el("span", "vt-mine", "Your vote"));
        b.onclick = () => vote(i); row.appendChild(b);
    });
    c.appendChild(row);
    if (ST.err) c.appendChild(el("p", "vt-err", ST.err));
}

onAuthStateChanged(auth, (u) => {
    if (!u) { signInAnonymously(auth).catch(() => { card().appendChild(el("p", "plead", "Couldn't connect. Check the Wi-Fi, then reload.")); }); return; }
    if (ST.uid === u.uid) return; ST.uid = u.uid;
    const q = new URLSearchParams(location.search).get("code") || keep.get("code"), code = String(q || "").replace(/\D/g, "");
    if (/^[1-9]\d{5}$/.test(code)) open(code); else draw();
});

/* ==========================================
   Anchor Board — Hear the HD voices (hear-voices.html). Not linked from any page.
   Plays the same sample problem in each of Google's HD voices (functions-voice/, callable speak), so a teacher can
   pick one before read-aloud on student pages uses it. Signs in as a guest under its own app name, so a teacher
   signed in on this device stays signed in. Sends only the sample problem's words.
========================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js";
import { firebaseConfig } from "./firebaseConfig.js?v=1";
import { speakQuestion } from "./speakMath.js?v=2";

const VOICES = [["umbriel", "Easy-going man"], ["achird", "Friendly man"], ["sulafat", "Warm woman"], ["vindemiatrix", "Gentle woman"]];
const TEXT = speakQuestion("A recipe uses 3/4 cup of flour for each batch. How much flour is in 2 batches?", ["1 1/2 cups", "1 1/4 cups", "6/8 cup", "2 3/4 cups"]);
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SILENT = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

const app = initializeApp(firebaseConfig, "voicecheck");
const auth = getAuth(app), speak = httpsCallable(getFunctions(app, "us-central1"), "speak", { timeout: 30000 });
const list = document.getElementById("list"), msg = document.getElementById("msg");
const au = new Audio(), kept = new Map();
let rate = 1, turn = 0, on = null;
const say = (t) => { msg.textContent = t; };
const mark = (b) => { if (on) on.classList.remove("on"); on = b; if (b) b.classList.add("on"); };

async function play(v, b) {
    const me = ++turn;
    if (on === b) { au.pause(); mark(null); say(""); return; }
    au.pause(); au.onended = null; mark(b);
    try { au.src = SILENT; const p = au.play(); if (p) p.catch(() => {}); } catch (e) { /* the real play below says so */ }
    say("Getting the voice…");
    const k = v + "|" + rate;
    try {
        if (!kept.has(k)) {
            if (!auth.currentUser) await signInAnonymously(auth);
            const r = await speak({ t: TEXT, v, r: rate });
            kept.set(k, "data:audio/mpeg;base64," + r.data.a);
        }
        if (me !== turn) return;
        au.src = kept.get(k);
        au.onended = () => { if (me === turn) { mark(null); say(""); } };
        await au.play();
        say("Playing. No sound? Check the ring/silent switch and the volume.");
    } catch (e) {
        if (me !== turn) return;
        mark(null);
        const code = String((e && e.code) || "");
        say(/unavailable/.test(code) ? "The HD voice couldn't be reached. If this keeps happening, Google's Text-to-Speech service may not be turned on for Anchor Board yet."
            : /resource-exhausted/.test(code) ? "The HD voice is resting for the month."
            : /NotAllowed/.test(String(e && e.name)) ? "The browser blocked the sound. Tap the voice again."
            : "Something went wrong. Try again in a minute.");
    }
}

VOICES.forEach(([v, label]) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "hv-btn";
    b.innerHTML = ICON + "<span>" + label + "<small>Google HD voice</small></span>";
    b.onclick = () => play(v, b);
    list.append(b);
});
document.querySelectorAll(".hv-pace button").forEach((b) => {
    b.onclick = () => { rate = +b.dataset.r; document.querySelectorAll(".hv-pace button").forEach((x) => x.classList.toggle("on", x === b)); if (on) { const v = VOICES[[...list.children].indexOf(on)][0], cur = on; mark(null); play(v, cur); } };
});

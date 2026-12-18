/* ==========================================
   Anchor Board — read-aloud and easy-read fonts for student pages (Vault Raid, Assignments, Live notes).
   - speakBtn(get): a speaker button that reads a problem out loud with the browser's own voice
     (speechSynthesis; no account). Math is said in words (js/speakMath.js).
     Dec 16: the most natural voice on the device (js/voicePick.js), a calmer pace, sentence by sentence.
     Online voices (Chrome's Google voices, Edge's Natural voices) get the problem's words from the browser maker,
     never a name; with no internet it switches to the best voice on the device.
     Dec 16: Google's HD voices (functions-voice/, Chirp 3 HD) once a page calls hdVoice(app). Only the problem's
     words are sent, never a name. If the HD voice can't be reached or is resting for the month, the device voice reads.
   - mountReading(): one "Aa" button in the page's top bar with the reading choices:
     font (Standard, Easy-read = Atkinson Hyperlegible Next, OpenDyslexic), language and read-aloud speed.
     Saved on this device only. The font files (fonts/, SIL Open Font License) load only once picked.
   - esLine(text, draw): with Language set to Español, the problem in Spanish under the English one
     (js/spanish.js translates on this device; it loads only once Español is picked).
========================================== */
import { speakQuestion } from "./speakMath.js?v=2";
import { rankVoices, bestVoice, offlineVoice, voiceLabel, chunks } from "./voicePick.js?v=1";

const KEY = "anchorboard-reading";
const FONTS = [["", "Standard"], ["easy", "Easy-read"], ["dys", "OpenDyslexic"]];
const SPEEDS = [[0.8, "Slower"], [1, "Normal"]];
const PACE = { 0.8: 0.78, 1: 0.92 };   // what the browser is told: a calm "Normal", a gentle "Slower"
const SAMPLE = "Hi! I can read your problems out loud. What is 3 over 4 plus 1 over 8?";
const LANGS = [["", "English"], ["es", "Español"]];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage blocked: still works for this visit */ } };
let PREF = load();

/* ---------- Google's HD voices (functions-voice/core.js keeps the same keys) ---------- */
const HD = [["hd:achird", "Friendly man"], ["hd:umbriel", "Easy-going man"], ["hd:sulafat", "Warm woman"], ["hd:vindemiatrix", "Gentle woman"]];
const HD_DEFAULT = "hd:achird";   // Dec 17: Friendly man, picked on the Hear the HD voices page
let HDFN = null, HDDOWN = 0, AU = null;
const KEPT = new Map();   // audio already fetched this visit
/** A student page hands over its Firebase app (signed in) so the speaker button can use the HD voice. */
export function hdVoice(app) {
    if (!app || HDFN) return;
    let fn = null;
    HDFN = async (d) => {
        if (!fn) { const { getFunctions, httpsCallable } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js"); fn = httpsCallable(getFunctions(app, "us-central1"), "speak", { timeout: 20000 }); }
        return (await fn(d)).data;
    };
}
const hdPick = () => {
    const v = PREF.v ? String(PREF.v) : HD_DEFAULT;
    return HDFN && v.startsWith("hd:") && Date.now() - HDDOWN > 300000 ? v.slice(3) : "";
};
// A moment of silence, played on the tap itself, so iPhones let the voice play when it arrives a second later.
const SILENT = (() => { const b = new Uint8Array(46), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }), n = (o, v, k) => { for (let i = 0; i < k; i++) b[o + i] = (v >> (8 * i)) & 255; };
    w(0, "RIFF"); n(4, 38, 4); w(8, "WAVEfmt "); n(16, 16, 4); n(20, 1, 2); n(22, 1, 2); n(24, 8000, 4); n(28, 16000, 4); n(32, 2, 2); n(34, 16, 2); w(36, "data"); n(40, 2, 4);
    return "data:audio/wav;base64," + btoa(String.fromCharCode(...b)); })();

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svg = (paths) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = paths; return s; };
const ICON_SPEAK = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
const ICON_STOP = '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor"/>';
const ICON_GLOBE = '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>';

/* ---------- fonts ---------- */
function css() {
    if (document.getElementById("ra-css")) return;
    const l = document.createElement("link"); l.id = "ra-css"; l.rel = "stylesheet"; l.href = "css/readaloud.css?v=3"; document.head.append(l);
}
function applyFont() {
    const h = document.documentElement;
    h.classList.toggle("ff-easy", PREF.f === "easy"); h.classList.toggle("ff-dys", PREF.f === "dys");
}

/* ---------- speaking ---------- */
const hdBusy = () => !!(AU && !AU.paused && !AU.ended);
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
let NOW = null, NOW_T = "", TURN = 0;   // the button that is reading right now, and what it reads
const voices = () => speechSynthesis.getVoices();
const voice = () => bestVoice(voices(), PREF.v);
function mark(b, on) {
    if (!b) return;
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
    b.replaceChildren(svg(on ? ICON_STOP : ICON_SPEAK)); b.title = on ? "Stop reading" : "Read it to me";
}
let CUT = 0;      // when speech was last cut off: iPhones drop words spoken straight after a cancel
let HOLD = [];    // the lines being read: iPhones stop a line partway if nothing keeps hold of it
const busy = () => speechSynthesis.speaking || speechSynthesis.pending;
export function stop() {
    TURN++;
    if (AU) { try { AU.pause(); } catch (e) { /* nothing playing */ } }
    if (canSpeak() && busy()) { speechSynthesis.cancel(); CUT = Date.now(); }
    const b = NOW; NOW = null; mark(b, false);
}

/** Read words with the HD voice; anything that goes wrong hands the words to the device voice. */
function hdSay(text, v, done) {
    const turn = ++TURN, r = +PREF.r || 1, k = v + "|" + r + "|" + text;
    if (!AU) AU = new Audio();
    AU.onended = null; AU.onerror = null;
    try { AU.src = SILENT; const pr = AU.play(); if (pr) pr.catch(() => {}); } catch (e) { /* blocked: the real play below says so */ }
    const back = () => { if (turn !== TURN) return; HDDOWN = Date.now(); if (canSpeak()) deviceSay(text, done); else done(); };
    const got = KEPT.get(k);
    (got ? Promise.resolve(got) : HDFN({ t: text, v, r }).then((d) => { const u = "data:audio/mpeg;base64," + d.a; KEPT.set(k, u); return u; }))
        .then((u) => {
            if (turn !== TURN) return;
            AU.onended = () => { if (turn === TURN) done(); };
            AU.onerror = back;
            AU.src = u;
            const pr = AU.play(); if (pr) pr.catch(back);
        })
        .catch(back);
}
function say(text, done) { const v = hdPick(); if (v) hdSay(text, v, done); else if (canSpeak()) deviceSay(text, done); else done(); }

/** Read words out loud a sentence at a time (an online voice can stop partway through a long one).
    If an online voice fails (no internet), the rest is read with the best voice on the device. */
function deviceSay(text, done) {
    const turn = ++TURN, parts = chunks(text);
    const go = (from, v) => {
        if (turn !== TURN) return;
        HOLD = [];
        try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) { /* not supported */ }
        parts.slice(from).forEach((p, k) => {
            const u = new SpeechSynthesisUtterance(p), i = from + k; HOLD.push(u);
            if (v) u.voice = v; u.lang = (v && v.lang) || "en-US"; u.rate = PACE[+PREF.r || 1] || 0.92; u.pitch = 1;
            u.onend = () => { if (turn === TURN && i === parts.length - 1) done(); };
            u.onerror = (e) => {
                if (turn !== TURN) return;
                const err = e && e.error, back = offlineVoice(voices());
                if (v && !v.localService && back && /network|synthesis|unavailable|voice/i.test(err || "")) { speechSynthesis.cancel(); setTimeout(() => go(i, back), 120); }
                else if (err !== "interrupted" && err !== "canceled") done();
            };
            speechSynthesis.speak(u);
        });
    };
    // Right after a cancel, wait a moment (the tap that cut it off already let the page speak).
    const wait = 120 - (Date.now() - CUT);
    if (wait > 0) setTimeout(() => go(0, voice()), wait); else go(0, voice());
}

/** A speaker button. get() returns { q, choices } or a plain string. Null where the browser has no voice. */
export function speakBtn(get) {
    if (!canSpeak() && !HDFN) return null;
    css();
    const words = () => { const g = typeof get === "function" ? get() : get; return typeof g === "string" ? speakQuestion(g) : speakQuestion(g && g.q, g && g.choices); };
    const b = el("button", "ra-say"); b.type = "button"; b.setAttribute("aria-label", "Read the problem out loud"); mark(b, false);
    // The page drew the same problem again while it is being read: this button takes over as the Stop button.
    if (NOW && !NOW.isConnected && (hdBusy() || (canSpeak() && speechSynthesis.speaking)) && words() === NOW_T) { NOW = b; mark(b, true); }
    b.onclick = () => {
        if (NOW === b) { stop(); return; }
        stop();
        const text = words();
        if (!text) return;
        NOW = b; NOW_T = text; mark(b, true);
        say(text, () => { if (NOW === b) { NOW = null; mark(b, false); } });
    };
    return b;
}

/* ---------- the Aa menu ---------- */
function row(label, opts, key, cur, then) {
    const g = el("div", "ra-row"), name = el("span", "ra-lbl", label), seg = el("div", "ra-seg" + (key === "f" || key === "v" ? " ra-col" : "")); seg.setAttribute("role", "radiogroup"); seg.setAttribute("aria-label", label);
    opts.forEach(([v, t]) => {
        const b = el("button", "ra-opt" + (key === "f" && v ? " ra-f-" + v : ""), t); b.type = "button"; b.setAttribute("role", "radio");
        const on = String(cur) === String(v); b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on);
        b.onclick = () => { PREF = { ...PREF, [key]: v }; if (!v && (key === "f" || key === "l")) delete PREF[key]; save(PREF); applyFont(); if (key === "l") esRedraw(true); [...seg.children].forEach((x) => { const o = x === b; x.classList.toggle("on", o); x.setAttribute("aria-checked", String(o)); }); if (then) then(v); };
        seg.append(b);
    });
    g.append(name, seg); return g;
}

/** Adds the Aa button to the page's top bar (once). */
export function mountReading({ speak = true, bar = document.querySelector(".pbar") } = {}) {
    if (!bar || bar.querySelector(".ra-aa")) return;
    css();
    const wrap = el("div", "ra-wrap"), b = el("button", "ra-aa", "Aa"); b.type = "button";
    b.setAttribute("aria-label", "Reading options"); b.setAttribute("aria-expanded", "false"); b.title = "Reading options";
    const pop = el("div", "ra-pop"); pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Reading options");
    const draw = () => {
        pop.replaceChildren(el("b", "ra-h", "Reading"), row("Font", FONTS, "f", PREF.f || ""), row("Language", LANGS, "l", PREF.l || ""));
        if (speak && (canSpeak() || HDFN)) {
            const hear = () => { stop(); say(SAMPLE, () => null); };
            if (HDFN) {   // Google's HD voices, plus the device's own as a choice
                const opts = canSpeak() ? [...HD, ["dev", "This device"]] : HD, cur = PREF.v ? String(PREF.v) : HD_DEFAULT;
                pop.append(row("Voice", opts, "v", opts.some(([v]) => v === cur) ? cur : "dev", hear));
            } else {
                const vs = rankVoices(voices()).filter((v) => !/^en[-_]?in/i.test(v.lang)).slice(0, 3), cur = voice();
                const seen = {}, opts = vs.map((v) => { const l = voiceLabel(v); seen[l] = (seen[l] || 0) + 1; return [v.name, seen[l] > 1 ? l + " " + seen[l] : l]; });
                if (vs.length > 1) pop.append(row("Voice", opts, "v", cur ? cur.name : "", hear));
            }
            pop.append(row("Read-aloud speed", SPEEDS, "r", +PREF.r || 1, hear), el("p", "ra-tip", "Tap the speaker on a problem to hear it."));
        }
    };
    const close = () => { pop.hidden = true; b.setAttribute("aria-expanded", "false"); };
    b.onclick = (e) => { e.stopPropagation(); if (pop.hidden) { draw(); pop.hidden = false; b.setAttribute("aria-expanded", "true"); } else close(); };
    document.addEventListener("click", (e) => { if (!pop.hidden && !wrap.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { close(); b.focus(); } });
    wrap.append(b, pop); bar.append(wrap);
}

/* ---------- Spanish under the problem ---------- */
const ES = new WeakMap();   // host -> { text, draw }
let SP = null;              // js/spanish.js, once Español is on
const spanish = () => SP || (SP = import("./spanish.js?v=1"));
const pct = (s) => Math.min(99, Math.floor(100 * s.got / (s.total || 1)));
function esFill(host) {
    const job = ES.get(host); if (!job) return;
    if (PREF.l !== "es") { host.hidden = true; host.replaceChildren(); return; }
    host.hidden = false;
    const tag = el("span", "ra-es-tag"); tag.append(svg(ICON_GLOBE), el("span", null, "Español"));
    const note = el("span", "ra-es-note"), body = el("div", "ra-es-body"), bar = el("span", "ra-es-bar"), fillBar = el("i");
    bar.append(fillBar); bar.hidden = true;
    const head = el("div", "ra-es-head"); head.append(tag, note); host.replaceChildren(head, bar, body);
    host.setAttribute("lang", "es");
    spanish().then((S) => {
        if (!S.canTranslate()) { note.textContent = "This browser can't translate on the device"; return; }
        const stop = S.status((s) => {
            if (s.phase === "loading") { note.textContent = "Getting Spanish ready on this device, " + pct(s) + "%"; bar.hidden = false; fillBar.style.width = pct(s) + "%"; }
            else if (s.phase === "failed") { note.textContent = "Spanish isn't available right now"; bar.hidden = true; }
            else { bar.hidden = true; }
        });
        S.toSpanish(job.text).then((es) => {
            stop(); bar.hidden = true;
            if (es === "") { host.hidden = true; host.replaceChildren(); }   // only numbers and symbols: nothing to translate
            else if (es) { note.textContent = ""; body.replaceChildren(job.draw(es)); }
            else if (S.canTranslate() && note.textContent.indexOf("isn't") < 0) note.textContent = "No Spanish for this one yet";
        });
    }).catch(() => { note.textContent = "Spanish isn't available right now"; });
}
/** A spot under a problem for its Spanish. draw(text) makes the element for the Spanish words (with the page's own math look). */
export function esLine(text, draw) {
    const host = el("div", "ra-es"); host.hidden = true; host.setAttribute("aria-live", "polite");
    ES.set(host, { text: String(text == null ? "" : text), draw: draw || ((t) => el("p", "ra-es-t", t)) });
    css(); esFill(host);
    return host;
}
function esRedraw(picked) {
    if (picked && PREF.l === "es") spanish().then((S) => S.warmUp()).catch(() => null);
    document.querySelectorAll(".ra-es").forEach(esFill);
}

if (typeof document !== "undefined") { if (PREF.f) css(); applyFont(); }
if (typeof window !== "undefined") window.addEventListener("pagehide", () => { if (canSpeak()) speechSynthesis.cancel(); });
if (canSpeak()) { voices(); try { speechSynthesis.addEventListener("voiceschanged", voices); } catch (e) { /* older browsers */ } }   // Chrome lists its voices a moment after load

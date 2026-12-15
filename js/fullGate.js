/* ==========================================
   Anchor Board — full screen for student activities (Dec 15, Eddie: "require the tab to be put in Full screen for all
   activities"). Used by the student pages: do.html (assignments, quizzes, tests, corrections), play.html (Vault Raid),
   follow.html (Live notes) and fact.html (Fact Blitz).

   A web page can't lock full screen: it can only ask after a tap, and the browser always lets a student out (holding Esc,
   switching tabs). So this does three things:
   1. Start: before any work, one screen, "Go full screen". The tap that asks is the student's own (browsers need one).
   2. Cover: if the student leaves full screen, a cover hides the page (and nothing behind it takes taps or keys) until
      they tap back in. Nothing is lost: work, answers and the clock carry on underneath. No score ever changes.
   3. Count: how many times they left and the seconds away, as "n.s" (3 leaves, 95 s away = "3.95"). The page saves it
      with the student's own entry (field fs), so the teacher's screens can show it beside the Check flags.
   In full screen, Chrome's Keyboard Lock (Chromebooks and Chrome on a computer) keeps a quick Esc for the page (the
   calculator and panels close on Esc), so leaving takes holding Esc down. Where it is missing, Esc still leaves.

   Skipped (nothing shown): Student view (js/peek.js, the teacher watching), a browser with no full screen (iPhone),
   a page inside another site that doesn't allow full screen (a Schoology frame: do.js already offers a full tab), the
   teacher turning it off for that assignment or game (fs: false), and once the work is turned in or the game is over.
   If the browser refuses to go full screen (a school setting), the student is let through, never stuck.
========================================== */
const STYLE = `
.fgCover{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;
  background:radial-gradient(120% 90% at 50% 0%,rgba(23,63,134,.97),rgba(8,27,69,.985) 70%);color:#fff;
  font-family:"Instrument Sans",system-ui,sans-serif;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.fgCover[hidden]{display:none}
.fgCard{max-width:440px;width:100%;text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px}
.fgRing{width:64px;height:64px;border-radius:50%;border:5px solid rgba(185,211,238,.35);border-top-color:#F2B33D;
  display:grid;place-items:center;font-size:26px}
.fgCard h1{font-family:"Bricolage Grotesque","Instrument Sans",system-ui,sans-serif;font-size:28px;line-height:1.15;margin:0;font-weight:700}
.fgCard p{margin:0;font-size:17px;line-height:1.45;color:#dbe7f6}
.fgGo{margin-top:6px;min-height:56px;padding:0 30px;border:0;border-radius:999px;background:#F2B33D;color:#081B45;
  font:700 19px/1 "Instrument Sans",system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.fgGo:focus-visible{outline:3px solid #fff;outline-offset:3px}
.fgSmall{font-size:14px!important;color:#b9d3ee!important}
`;

const testOn = () => { try { if (/[?&]fstest\b/.test(location.search)) sessionStorage.setItem("anchorboard-fstest", "1"); return !!sessionStorage.getItem("anchorboard-fstest"); } catch (e) { return false; } };
testOn();   // at load, before a page rewrites its address (follow.html does)
const ok = () => typeof document !== "undefined" && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;
const inFull = () => !!document.fullscreenElement;

let armed = false, started = false, denied = false, cover = null, key = "", store = null, onChange = null;
let n = 0, away = 0, leftAt = 0;

/** Turn the gate on for this activity. opts: { key (e.g. "asg-123456"), ls (storage, js/peek.js ls), skip (true in
    Student view), save (fn(fsString), called after a leave and after coming back, at most every 10 s) }. */
export function arm(opts = {}) {
    if (opts.skip || !ok()) return false;
    // Automated browser tests (Playwright) run without it, so the other suites click as before; ?fstest turns it on for its own test.
    if (navigator.webdriver && !testOn()) return false;
    store = opts.ls || null; onChange = opts.save || null;
    if (opts.key && opts.key !== key) { key = opts.key; load(); }
    if (armed) return true;
    armed = true; mount();
    if (!inFull()) show(!started);
    return true;
}
/** Turn the gate off (the teacher's switch is off, the work is turned in, the game is over). */
export function off() {
    if (!armed) return;
    armed = false;
    if (cover) cover.hidden = true;
    unblock();
    try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { /* */ }
}
/** Change the save function (a page that only knows where to save after the student picks their name). */
export function onSave(fn) { onChange = fn; }
/** True while the gate is on. */
export const isOn = () => armed;
/** This activity's count as "leaves.secondsAway", or "" when the student never left. */
export function value() { const s = Math.round(away + (leftAt ? (Date.now() - leftAt) / 1000 : 0)); return n ? Math.min(n, 999) + "." + Math.min(s, 99999) : ""; }

function load() {
    n = 0; away = 0; leftAt = 0;
    try { const v = store && store.getItem("anchorboard-fs-" + key); const m = /^(\d{1,3})\.(\d{1,5})$/.exec(v || ""); if (m) { n = +m[1]; away = +m[2]; } } catch (e) { /* */ }
}
function keep() { try { if (store && key) store.setItem("anchorboard-fs-" + key, value() || "0.0"); } catch (e) { /* */ } }

let saveT = 0, lastSave = 0;
function queueSave() {
    keep();
    if (!onChange) return;
    clearTimeout(saveT);
    const wait = Math.max(0, 10000 - (Date.now() - lastSave));
    saveT = setTimeout(() => { lastSave = Date.now(); try { const p = onChange(value()); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } }, wait);
}

function mount() {
    if (cover) return;
    const st = document.createElement("style"); st.textContent = STYLE; document.head.append(st);
    cover = document.createElement("div"); cover.className = "fgCover"; cover.hidden = true;
    cover.setAttribute("role", "dialog"); cover.setAttribute("aria-modal", "true"); cover.setAttribute("aria-labelledby", "fgT");
    document.body.append(cover);
    document.addEventListener("fullscreenchange", changed);
}
function show(first) {
    if (!cover) return;
    cover.replaceChildren();
    const card = document.createElement("div"); card.className = "fgCard";
    const ring = document.createElement("div"); ring.className = "fgRing"; ring.textContent = "⛶"; ring.setAttribute("aria-hidden", "true");
    const h = document.createElement("h1"); h.id = "fgT"; h.textContent = denied ? "Full screen didn't open" : first ? "Full screen first" : "You left full screen";
    const p = document.createElement("p");
    p.textContent = denied ? "This Chromebook wouldn't go full screen. You can keep going. Tell your teacher." :
        first ? "Your teacher asked for full screen. Tap the button to start." :
        "Your work is still here. Tap to go back.";
    const b = document.createElement("button"); b.type = "button"; b.className = "fgGo";
    b.textContent = denied ? "Keep going" : first ? "Go full screen" : "Back to full screen";
    b.addEventListener("click", () => { if (denied) { off(); return; } go(); });
    card.append(ring, h, p, b);
    if (!first && !denied && n) { const s = document.createElement("p"); s.className = "fgSmall"; s.textContent = "Your teacher can see when you leave full screen."; card.append(s); }
    cover.append(card);
    cover.hidden = false; block();
    setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) { /* */ } }, 0);
}
function go() {
    let p;
    try { p = document.documentElement.requestFullscreen({ navigationUI: "hide" }); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(() => {
        started = true;
        // Chrome: a quick Esc stays with the page (panels close on it); leaving full screen takes holding Esc
        try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(["Escape"]).catch(() => {}); } catch (e) { /* */ }
    }, () => { denied = true; show(false); });
}
function changed() {
    if (!armed) return;
    if (inFull()) {
        started = true;
        if (leftAt) { away += (Date.now() - leftAt) / 1000; leftAt = 0; queueSave(); }
        cover.hidden = true; unblock();
    } else {
        if (started) { n++; leftAt = Date.now(); queueSave(); }
        show(!started);
    }
}

/* While covered, nothing behind the cover takes taps (the cover is on top of everything), keys or focus. Not done with
   inert, which the pages use themselves (a live class pause), so the two never undo each other. */
let blocking = false;
function guardKey(e) { if (blocking && cover && !cover.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }
function guardFocus(e) { if (blocking && cover && !cover.contains(e.target)) { const b = cover.querySelector("button"); if (b) b.focus({ preventScroll: true }); } }
function block() {
    if (blocking) return; blocking = true;
    if (document.activeElement && !cover.contains(document.activeElement) && document.activeElement.blur) document.activeElement.blur();
    ["keydown", "keypress", "keyup", "beforeinput", "paste"].forEach((t) => document.addEventListener(t, guardKey, true));
    document.addEventListener("focusin", guardFocus, true);
}
function unblock() {
    if (!blocking) return; blocking = false;
    ["keydown", "keypress", "keyup", "beforeinput", "paste"].forEach((t) => document.removeEventListener(t, guardKey, true));
    document.removeEventListener("focusin", guardFocus, true);
}

/* For tests: the counting, without a browser. */
export const _t = { reset() { armed = false; started = false; denied = false; n = 0; away = 0; leftAt = 0; key = ""; }, set(a, b) { n = a; away = b; } };

/* ==========================================
   Anchor Board — Student hub (hub.html#<period link>). Eddie, Dec 15 2026: "one code on schoology that is specific
   for each period. They could select there name and then type in their code (the first time they do it I want them
   to set it though)".

   One link per period, posted on Schoology (or scanned from the board). A student taps their name, types their own
   4-number code (the first time they make it, typed twice) and sees every open assignment they are on, newest test
   included, with how far they got. Tapping one opens it on do.html already as them (one tap: "I'm Ava R."); a quiz or
   test still asks for the code on the board (Dec 11 rule). This Chromebook stays signed in for 30 days ("Not you?"
   signs it out).

   "My stats" (Eddie, Dec 15 2026): the same sign-in also brings back their own Vault Raid / Fact Blitz record (level, XP,
   coins, topic locks, badges, bests, Fact Blitz runs) and their character, drawn by js/hubMe.js. Only their own.

   "Arcade" (Dec 16 2026, js/hubArcade.js): Slope Golf and Balance Bridge, played alone on this Chromebook; rounds are kept
   here and sent in one call when they leave the Arcade (op arcade), so about one to three saves a student a day.
   Level-up moments (js/hubCelebrate.js): a card for a new level, badge or character piece since they last looked;
   what they last saw is kept in this browser only.

   "My path" (Dec 16 2026 preview, js/hubPath.js): the student's own practice path, the step to do now and the next two;
   each step starts on its own when the one before is done. ?demo shows made-up work and a made-up path with no server.

   "My Path" the place (Dec 22 2026, Eddie: "I want to create another room, but it's dedicated to like my path. So as soon as you
   walk in ... it is customized to you"): a card on the My path tab opens a 3D lighthouse with the student's own readiness, and
   a world of islands to walk, one a standard (js/pathPage.js, js/path3d.js, loaded only then). What it shows comes from op
   mypath (their own class scores); its stops go in the Arcade's one save. On unless the teacher turns it off for the period
   (Students > Codes). It has the same hours as the Arcade.

   "Hub hours" (Dec 17, Eddie: "a lock on all those features other than completing assignments ... at specific times of
   the day ... I wouldn't want them not to appear"): when the teacher turns hours on (Students > Codes), the Arcade, the
   Store and Make it yours show with a lock outside the school-day window and all day on days with no school; My work,
   My path and My stats stay open. The server refuses those saves too (functions-hub core.js hoursNow), so the lock is real.

   "Teacher sign-in" (Dec 18, Eddie: "a way for me as the teacher to join any game ... a sign in for each class at the
   bottom that say teachers sign in and I create a pin"): under the names. The teacher types their own PIN (set on
   Students > Codes, 4 to 8 numbers) and gets the Arcade only, marked Teacher in class games and rooms. Nothing they play
   counts (no XP, leaderboards, tokens or boss hits); the server refuses work, looks and the Store for that sign-in.

   "The main lobby" (Dec 23 2026, js/lobbyPage.js; Eddie: "a main lobby room and then everything disperses from there ... intentional and it's
   not out of control. It's controlled by the teacher"): where a student starts. The week's board and today's plan, one question a week that shows
   they read it, and a door each to the Arcade, My work, My Path and the Wardrobe. The page asks every 20 seconds (op lobby) which doors are open, what
   is happening now and whether the teacher called the class in; a door that closes sends whoever is behind it back here with what they finished kept.

   "The front page, and one place at a time" (Dec 26 2026, QUEUE 400, js/hubFront.js; Eddie: "just the normal student hub ... the main thing they go to. Like it be the default" and "they spawn into that specific room or area, but
   they can't go anywhere else ... I can just toggle it on for specific class"): a student lands on a plain page of their work, the week and the games, with no 3D at all. S.ar is what their teacher picked for the class on the Remote:
   "" just that; "arc" "pk" "fr" only the Arcade, Harbor Park or the fair, where they start and stay; "go" those three from a page of places, one loaded at a time; "all" the whole town and the lobby they walk in, as before. My work is
   there in all of them. It comes from the server with their work and with the 20-second check, so a refresh, the back button or an old link lands them in the same place.

   No Firebase on this page: it talks to one server function (functions-hub/, "hub") with plain fetch. The server
   checks the code and keeps only a salted hash; this page keeps only the sign-in it gets back, in this browser.
========================================== */
import { firebaseConfig } from "./firebaseConfig.js?v=3";
import * as H from "./hubWords.js?v=3";
import * as Me from "./hubMe.js?v=7";
import * as Hs from "./hubStyle.js?v=5";
import * as Hl from "./hubLook.js?v=4";   // Dec 16: their character, changed in Make it yours
import * as C3 from "./char3d.js?v=4";    // Dec 21: the character in real 3D, the drawing where a device can't
import * as Hp from "./hubPath.js?v=3";   // Dec 16 preview: "My path" (each student's next practice steps)
import { blueprintFor } from "./readiness.js?v=1";   // Dec 22: which classes have a My Path (the ones on the ACAP)
import { cleanLamps, lampsAfter } from "./pathStop.js?v=2";
import { SOLO } from "./soloGames.js?v=54";
import { makeArcade } from "./hubArcade.js?v=108";
import { climbApply } from "./climbCore.js?v=3";
import { arcadeXp } from "./arcadeCore.js?v=5";   // Dec 16: the Arcade (solo games, one batched save when they leave)
import * as Cel from "./hubCelebrate.js?v=4";      // Dec 16: level-up moments ("While you were away")
import { makeCrossing, endCrossing } from "./crossing.js?v=23";     // Dec 24: the ferry between the town and My Path
import { makeLobby } from "./lobbyPage.js?v=35";     // Dec 23: the main lobby
import { placeOf, landing } from "./harborMapCore.js?v=1";     // Dec 27: the harbor map's places
import { makeFront } from "./hubFront.js?v=10";     // Dec 26: the front page, for every class that isn't walking the whole town
import * as GW from "./gameWork.js?v=9";   // Dec 25: game work
import { topic } from "./gameWorkCard.js?v=9";
import * as St from "./hubStore.js?v=5";           // Dec 17: tokens and the looks-only Store

const FN = H.HUB_FN(firebaseConfig.projectId);
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const ICON = {
    back: '<path d="M20 12H5M11 5l-7 7 7 7"/>',
    del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    go: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5M9 7h7M9 11h5"/>',
    board: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    brush: '<path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L11 15.8 8.2 13z"/><path d="M7.5 14.5c-2 0-3.5 1.6-3.5 3.6 0 1.3-.7 2.2-2 2.4 1 .9 2.4 1.5 4 1.5 2.6 0 4.6-2 4.6-4.6z"/>',
    sync: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M16 7l3 3M14 9l2 2"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="M13 8.5 9.5 12l3 3v6M9.5 12 7 20M13 8.5l2 3.5 3.5 1"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-6h4v6"/>',
    shirt: '<path d="M8 3.5 4 5.8 2.5 10l3.3 1.4V20.5h12.4v-9.1l3.3-1.4L20 5.8l-4-2.3a4 4 0 0 1-8 0z"/>',
};
const svg = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };

/* ---------- hub hours (Dec 17) ---------- */
/** Are the extras open now? Open unless the teacher's hours say closed (?demo&closed / &noschool show them locked). */
const extrasOpen = () => !S.hrs || S.hrs.open !== false;
/** Dec 22: may they dress up now? Not while their teacher has the Wardrobe closed for this class (Students > Codes; the server sends wd: false). */
const dressOpen = () => extrasOpen() && S.wd !== false && !gwWait();
/** Closed while they were in it: put the Store and Make it yours away. What they had not saved goes back to how it was, and the reason gets the keyboard once the page has drawn (in the 3D hall, the hall says it). */
function dressShut() { if (dressOpen() || !(S.studio || S.store)) return; if (S.studio) S.studio.close(false, true); if (S.store) S.store.close(); setTimeout(sayWhy, 60); }
/* ---------- the Art Studio (Dec 27, QUEUE 412; js/hubArt.js): over whatever page they came from. It is one of the extras: it opens and closes with the Arcade ---------- */
/** Why it is closed, or "". */
const artShut = () => (S.teach ? "" : !extrasOpen() ? hoursShort() : only() || !S.arc ? TEACHER : gwWait() ? GW_AFTER : "");
/** May what is open stay open? Not once it closes, a class game has begun, or they are somewhere else. */
const artStays = () => S.step === "home" && !artShut() && !S.clsGame && !S.joining && /^(lobby|arcade)$/.test(S.view);
function openArt() {
    if (S.art || S.studio || S.store || S.lobGo || artShut()) return; let mod = null; const from = document.activeElement; hush();
    const a = S.art = { gone: false, close() { if (a.gone) return; a.gone = true; if (mod) mod.close(); else done(); } }, done = () => { a.gone = true; if (S.art !== a) return; S.art = null; pill(); if (S.step === "home") draw(); if (from && from.isConnected && document.activeElement === document.body) from.focus({ preventScroll: true }); };
    import("./hubArt.js?v=1").then((m) => { if (!a.gone) { mod = m.openOver({ nm: S.nm, cls: [link || "demo", S.cls, S.per].join("/"), calm: matchMedia("(prefers-reduced-motion: reduce)").matches, onClose: done }); pill(); } }, () => { done(); if (S.lob) S.lob.note("The Art Studio didn't open", "Check the wifi and try again."); });
}
/** It closed while they were painting: the picture is kept, and they are told why. */
function artDoor() { if (!S.art || artStays()) return; const why = S.step === "home" && artShut(); S.art.close(); if (why && S.lob) S.lob.note("The Art Studio is closed now", "Your picture is kept on this Chromebook. " + why); }
/** The class-game check carries the switch too (functions-hub op game), so a class already in the Arcade sees the doors close without reloading. */
function takeWd(v) { if (typeof v !== "boolean" || S.wd === v || S.teach) return; S.wd = v; dressShut(); setTimeout(() => { if (S.step !== "home") return; if (S.view === "ward" && !dressOpen()) toLobby("Your teacher closed the Wardrobe", "What you saved is kept."); else draw(); }, 0); }   // drawn once the check itself is over: the class game's Join button waits while one is going
/* That check runs only while the Arcade is up. With Make it yours or the Store open anywhere else the page asks by itself, when it opens and
   every 20 seconds until it closes; and a tap on a closed one asks again, so it opens without a reload once their teacher opens it. */
let wdTimer = 0, wdAt = 0;
async function askWd(tap) {
    clearTimeout(wdTimer); if (DEMO || S.teach || S.step !== "home") return;
    if ((tap || S.view !== "arcade") && document.visibilityState === "visible" && Date.now() - wdAt > 3e3) { wdAt = Date.now(); try { const r = await call({ op: "game", k: link, nm: S.nm, w: 1 }); takeWd(r && r.wd); } catch (e) { /* the server refuses a save while it's closed */ } }
    clearTimeout(wdTimer); if (S.studio || S.store) wdTimer = setTimeout(askWd, 20e3);
}
const hm = (s) => { const m = /^(\d{2}):(\d{2})$/.exec(s || ""); if (!m) return ""; const h = +m[1]; return (h % 12 || 12) + ":" + m[2] + (h < 12 ? " AM" : " PM"); };
const noSchoolToday = () => !!S.hrs && /^(weekend|off|plan)$/.test(S.hrs.why || "");
function hoursWords() {
    if (extrasOpen() && S.wd !== false && gwWait()) return "The Store and Make it yours open when you finish your game work.";
    if (extrasOpen()) return "Your teacher closed the Wardrobe for now, so the Store and Make it yours are closed.";
    if (noSchoolToday()) return "No school today, so the Arcade, My Path, Store and Make it yours are closed.";
    return "The Arcade, My Path, Store and Make it yours open during school hours, " + hm(S.hrs.s) + " to " + hm(S.hrs.e) + ".";
}
/** A locked extra was tapped: the hours line in the hero gives a small nudge (one place for the reason, no pop-up). */
function nudgeHours() { sayWhy(); if (S.wd === false && extrasOpen()) askWd(true); }
function sayWhy() {
    S.hrsNote = Date.now(); const n = document.querySelector(".hb-hours");
    if (n) { n.classList.remove("nudge"); void n.offsetWidth; n.classList.add("nudge"); n.focus({ preventScroll: false }); }
}
/** When the window opens or closes today, the page asks again (one call), so the lock changes without a reload. */
let hrsTimer = 0;
function hoursTimer() {
    clearTimeout(hrsTimer);
    const u = S.hrs && +S.hrs.until; if (!(u > 0) || DEMO) return;
    // Dec 21: measured on the server's clock (S.skew). Before, a Chromebook whose clock ran ahead asked again every second
    // until the bell. Spread over 20 seconds, so a class doesn't ask all at once, and never again within a minute.
    const wait = u - (Date.now() + (S.skew || 0)) + 1500 + Math.random() * 20e3;
    hrsTimer = setTimeout(() => { if (S.step === "home") loadWork(); }, Math.max(S.hrsLast === u ? 60e3 : 2000, Math.min(wait, 12 * 3600e3)));
    S.hrsLast = u;
}
function lockedView(what) {
    const c = el("section", "hb-locked"), ic = el("div", "hb-lockedic"); ic.append(svg(noSchoolToday() ? "lock" : "clock"));
    c.append(ic, el("b", null, what + " is closed right now"), el("span", null, hoursWords()), el("span", "hb-lockedok", "Your assignments are always open."));
    c.append(btn("pbtn go hb-lockedgo", "Go to My work", () => { S.view = "work"; draw(); }));
    return c;
}

// The backdrop (Eddie, Dec 16 2026: "more dynamic, like the public site, but not too busy"): the public site's
// landscape photos under a navy veil, a new one each school day, with its slow rings and glows (css/hub.css .hb-sky).
const SKIES = ["sky-milky", "mtn-dusk", "mtn-lake", "sky-aurora", "sky-peaks", "mtn-snow", "sky-galaxy"];
document.documentElement.setAttribute("data-sky", SKIES[new Date().getDay()]);

const link = decodeURIComponent((location.hash || "").replace(/^#/, "")).trim();
const KEY = "anchorboard-hub:" + link;
const STYLE_KEY = "anchorboard-hub-style:" + link;
const myStyle = { get() { try { return JSON.parse(localStorage.getItem(STYLE_KEY) || "null"); } catch (e) { return null; } },
    set(v) { try { if (v) localStorage.setItem(STYLE_KEY, JSON.stringify(v)); else localStorage.removeItem(STYLE_KEY); } catch (e) { /* ok */ } } };
const saved = { get() { try { const r = JSON.parse(localStorage.getItem(KEY) || "null"); return r && typeof r.s === "string" ? r : null; } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage off: sign in each visit */ } },
    drop() { try { localStorage.removeItem(KEY); } catch (e) { /* ok */ } } };

const DEMO = new URLSearchParams(location.search).has("demo");
// Dec 17 (Eddie: "a preview of the student hub where I can open all the features but nothing saves"): hub.html?demo&preview,
// opened from Students > Codes in the Student view frame. The sample page, a strip that says nothing saves, no hours lock.
const PREVIEW = DEMO && new URLSearchParams(location.search).has("preview");
const S = { teach: false, ar: "", arc: true, mp: DEMO, mypath: null, mpBusy: false, mpMsg: "", arcade: null, arcadeFor: "", path: null, step: "load", names: [], per: "", cls: "", uid: "", nm: "", mode: "code", first: "", typed: "", msg: "", lockMsg: "", until: 0, busy: false, items: [], tab: "todo", at: 0, err: "", me: null, view: "lobby", ag: null, seen: "", lv: null, lob: null, lobGo: false, clsGame: false, joining: false, gw: null, gwGame: false, hallAt: "", heroEl: null, heroLk: null, style: null, pv: null, studio: null, pvLk: "", pvBack: false, tk: null, store: null, hrs: null, hrsNote: 0 };

/** One request to the server. Throws { code, message }; code "net" when it can't be reached. keepalive: the page is closing. */
async function call(data, keepalive) {
    let r;
    try { r = await fetch(FN, Object.assign({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data }) }, keepalive ? { keepalive: true } : {})); }
    catch (e) { throw { code: "net", message: "Can't reach Anchor Board. Check the wifi and try again." }; }
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    if (j && j.error) throw { code: String(j.error.status || "").toLowerCase().replace(/_/g, "-"), message: j.error.message || "Something went wrong." };
    if (!r.ok || !j || !("result" in j)) throw { code: "net", message: "Can't reach Anchor Board right now. Try again in a minute." };
    return j.result;
}

/* ---------- drawing ---------- */
function draw() {
    artDoor(); const home = S.step === "home";
    if (home && S.view === "arcade" && !S.teach) {   // Dec 23: a closed door, and the way out of a class game, both lead to the main lobby
        const tg = !!(S.arcade && S.arcade.together());
        if (S.clsGame && !S.joining && !tg) { S.clsGame = false; toLobby(); return; }
        const playing = !!(S.arcade && S.arcade.inGame()); if (S.gwGame && !S.clsGame && !tg && !playing) { toLobby(); return; }   // Dec 25: out of a game from the game work card is back to the card
        if (!playing && !S.clsGame && !tg && gwWait()) { toLobby("Your teacher gave you game work", "Everything else opens when you finish."); return; }   // it came while they were here: a game that was on is finished first
        if (!S.arc && !S.clsGame && !tg && !S.gwGame) { toLobby("Your teacher closed the Arcade", "What you finished is saved."); return; }
    }
    if (home && S.view === "path" && !S.teach && !S.mp && !S.mypath) { toLobby("My Path is closed for now", TEACHER); return; }   // in it when it closes: pathDoor lets them finish the question first
    if (S.map && !(home && S.view === "lobby" && !S.art && mapNow())) shutMap(); else if (S.map) S.map.sync();
    if (S.lob && (!(home && S.view === "lobby" && !S.teach) || S.lobAll !== (S.ar === "all"))) { S.lob.close(); S.lob = null; }
    document.body.classList.toggle("ar-ingame", S.step === "home" && S.view === "arcade" && !!(S.arcade && S.arcade.inGame()));
    if (S.arcade && !(S.step === "home" && S.view === "arcade")) S.arcade.shut();   // Dec 22: the 3D hall never stays up over another page (their code was reset, for one)
    if (S.mypath && S.step !== "home") shutMyPath(); if ((S.fair || S.kart) && !(home && S.view === S.fairAt)) shutFair(); pill(); if (S.bell && !(home && S.view === "bell")) { S.bell.close(); S.bell = null; }
    const main = $("main"), me = $("me"); me.replaceChildren(); me.hidden = S.step !== "home";
    if (S.step === "home") { me.append(el("b", null, S.nm)); if (!PREVIEW) me.append(btn("hb-notme", S.teach ? "Sign out" : "Not you?", signOut)); }
    const card = S.step === "bad" ? badCard() : S.step === "load" ? loadCard() : S.step === "names" ? namesCard() : S.step === "code" ? codeCard() : S.step === "home" ? homeCard() : errCard();
    const inGame = document.body.classList.contains("ar-ingame"), was = S.gameUp; S.gameUp = inGame;
    if (inGame && !was) S.lobbyY = window.scrollY;
    main.replaceChildren(card);   // Dec 21: swapped in once it is built; building it can draw the page again (an Arcade save), which used to show it twice
    // Dec 21: a game opens at its top (it used to open as far down as the lobby was scrolled, with Back out of sight), and the lobby comes back where it was
    if (home && S.view === "lobby" && !S.teach) { if (!S.lob) { S.lobAll = true; S.lob = makeLobby(lobbyCtx); } else S.lob.sync(); toPlace(); }
    if (inGame !== !!was) window.scrollTo(0, inGame ? 0 : S.step === "home" && S.view === "arcade" ? S.lobbyY || 0 : 0);
}
const titleLine = () => [S.per ? S.per + " period" : "", className(S.cls, S.lb)].filter(Boolean).join(" · ");
/** The class as students know it. lb: the teacher's own name for it (Dec 21; a new teacher's classes have ids like "c1", which showed as "c1 Math"). */
function className(c, lb) { return { "7th": "7th Grade Math", "8th": "8th Grade Math", "8th-acc": "8th Grade Accelerated" }[c] || lb || (!c || /^c\d+$/.test(c) ? "" : /math/i.test(c) ? c : c + " Math"); }

function badCard() {
    const c = el("section", "pcard hb-card");
    c.append(el("h1", null, "This link isn't complete"), el("p", "plead", "Open the link again from where your teacher posted it, or scan the code on the board."));
    return c;
}
function loadCard() {
    const c = el("section", "pcard hb-card hb-load"); c.setAttribute("aria-busy", "true");
    c.append(el("div", "hb-spin"), el("p", "plead", "Loading…"));
    return c;
}
function errCard() {
    const c = el("section", "pcard hb-card");
    c.append(el("h1", null, "Couldn't load"), el("p", "plead", S.err || "Something went wrong."), btn("pbtn go", "Try again", start));
    return c;
}

function namesCard() {
    const c = el("section", "pcard wide hb-card");
    c.append(el("p", "hb-kick", titleLine()), el("h1", null, "Tap your name"));
    const g = el("div", "pnames hb-names");
    S.names.forEach((nm) => g.append(btn("pname", nm, () => pickName(nm))));
    if (!S.names.length) c.append(el("p", "plead", "Your teacher hasn't added a class list yet."));
    c.append(g, msgLine());
    if (!DEMO) {   // Dec 18: the teacher's own way in, to play in class games
        const t = btn("hb-teachin", null, teachStart); t.append(svg("key"), el("span", null, "Teacher sign-in")); c.append(t);
    }
    return c;
}
async function pickName(nm) {
    if (S.busy) return; S.busy = true; S.nm = nm; S.msg = ""; S.typed = ""; S.first = ""; S.lockMsg = "";
    try {
        const r = await call({ op: "who", k: link, nm });
        S.mode = r.state === "new" ? "new" : r.state === "locked" ? "locked" : "code"; S.lockMsg = r.msg || ""; S.until = +r.until || 0;
        S.step = "code";
    } catch (e) { S.msg = e.message; if (e.code === "not-found") await loadNames(); }
    S.busy = false; draw();
}

function codeCard() {
    if (S.mode === "teach" || S.mode === "tlocked") return teachCard();
    const c = el("section", "pcard hb-card hb-codecard");
    const back = btn("hb-back", null, () => { S.step = "names"; S.msg = ""; S.typed = ""; S.first = ""; draw(); });
    back.append(svg("back"), el("span", null, "Not " + S.nm + "?"));
    c.append(back);
    if (S.mode === "locked") {
        const ic = el("div", "hb-lockic"); ic.append(svg("lock"));
        const forever = S.until === -1;
        c.append(ic, el("h1", null, S.nm), el("p", "plead hb-lockmsg", forever || !S.until ? S.lockMsg : lockLeft()));
        c.append(el("p", "hb-help hb-lockhelp", forever ? "Your teacher can reset it on their Codes page." : "Your teacher can unlock it right away on their Codes page."));
        c.append(btn("pbtn ghost hb-lockagain", "Check again", () => pickName(S.nm)));
        lockTick();
        return c;
    }
    const making = S.mode === "new", again = making && S.first;
    c.append(el("p", "hb-kick", making ? (again ? "Step 2 of 2" : "First time · Step 1 of 2") : titleLine()));
    c.append(el("h1", null, making ? (again ? "Type your code again" : "Make your code") : "Hi, " + H.firstName(S.nm)));
    c.append(el("p", "plead", making ? (again ? "The same 4 numbers, so we know you've got it." : "Pick 4 numbers you'll remember. Not 1234 or 0000. Don't share it.") : "Type your 4-number code."));
    const slots = el("div", "hb-slots" + (S.shake ? " shake" : "")); slots.setAttribute("aria-label", S.typed.length + " of 4 numbers typed"); slots.setAttribute("role", "status");
    for (let i = 0; i < 4; i++) slots.append(el("i", i < S.typed.length ? "on" : ""));
    c.append(slots, msgLine());
    const pad = el("div", "hb-keys");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9"].forEach((d) => pad.append(key(d)));
    const del = btn("hb-key hb-del", null, () => typeKey("del")); del.append(svg("del")); del.setAttribute("aria-label", "Delete");
    pad.append(el("span"), key("0"), del);
    c.append(pad);
    if (!making) c.append(el("p", "hb-help", "Forgot it? Ask your teacher to reset it."));
    S.shake = false;
    return c;
}
/** "Too many wrong tries. Try again in 0:47." counting down; when it reaches 0 the page asks again by itself. */
function lockLeft() {
    const sec = Math.max(0, Math.ceil((S.until - Date.now()) / 1000));
    return "Too many wrong tries. Try again in " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0") + ".";
}
let lockTimer = 0;
function lockTick() {
    clearInterval(lockTimer);
    if (!(S.until > 0)) return;
    lockTimer = setInterval(() => {
        if (S.step !== "code" || S.mode !== "locked") { clearInterval(lockTimer); return; }
        const m = document.querySelector(".hb-lockmsg"); if (m) m.textContent = lockLeft();
        if (Date.now() >= S.until) { clearInterval(lockTimer); pickName(S.nm); }
    }, 1000);
}
const key = (d) => { const b = btn("hb-key", d, () => typeKey(d)); b.disabled = S.busy; return b; };
function typeKey(k) {
    if (S.mode === "teach") return teachKey(k);
    if (S.step !== "code" || S.mode === "locked" || S.busy) return;
    if (k === "del") S.typed = S.typed.slice(0, -1);
    else if (S.typed.length < 4) S.typed += k;
    S.msg = "";
    draw();
    if (S.typed.length === 4) setTimeout(sendCode, 120);
}
async function sendCode() {
    const code = S.typed; if (code.length !== 4 || S.busy) return;
    if (S.mode === "new" && !S.first) {
        if (H.weakCode(code)) { S.msg = "That one is too easy to guess. Pick 4 numbers that aren't in a row or all the same."; S.typed = ""; S.shake = true; draw(); return; }
        S.first = code; S.typed = ""; draw(); return;
    }
    if (S.mode === "new" && S.first !== code) { S.msg = "Those didn't match. Make your code again."; S.first = ""; S.typed = ""; S.shake = true; draw(); return; }
    S.busy = true; draw();
    try {
        const r = await call(Object.assign({ op: "enter", k: link, nm: S.nm, code }, S.mode === "new" ? { again: S.first } : {}));
        S.busy = false;
        if (r.s) { saved.set({ s: r.s, nm: r.nm, at: Date.now() }); S.uid = r.uid; S.cls = r.cls; S.per = r.per; S.typed = ""; S.first = ""; S.made = !!r.made; await loadWork(); return; }
        if (r.need === "new") { S.mode = "new"; S.first = ""; S.typed = ""; S.msg = "Make your code first."; }
        else if (r.locked) { S.mode = "locked"; S.lockMsg = r.locked; S.until = +r.until || 0; }
        else if (r.bad === "weak") { S.first = ""; S.typed = ""; S.msg = "That one is too easy to guess. Pick another."; S.shake = true; }
        else if (r.bad === "match") { S.first = ""; S.typed = ""; S.msg = "Those didn't match. Make your code again."; S.shake = true; }
        else if (r.bad === "wrong") { S.typed = ""; S.msg = "That code isn't right. " + r.left + (r.left === 1 ? " try" : " tries") + " left before a short lock."; S.shake = true; }
    } catch (e) { S.busy = false; S.typed = ""; S.msg = e.message; if (e.code === "not-found") { await loadNames(); S.step = "names"; } }
    draw();
}
/* ---------- Teacher sign-in (Dec 18) ---------- */
function teachStart() { if (S.busy) return; Object.assign(S, { step: "code", mode: "teach", nm: "", typed: "", first: "", msg: "", lockMsg: "", until: 0 }); draw(); }
function teachCard() {
    const c = el("section", "pcard hb-card hb-codecard hb-teachcard");
    const back = btn("hb-back", null, () => { S.step = "names"; S.mode = "code"; S.msg = ""; S.typed = ""; draw(); });
    back.append(svg("back"), el("span", null, "Back to names"));
    c.append(back, el("p", "hb-kick", titleLine()));
    if (S.mode === "tlocked") {
        const ic = el("div", "hb-lockic"); ic.append(svg("lock"));
        c.append(ic, el("h1", null, "Teacher sign-in"), el("p", "plead hb-lockmsg", S.lockMsg), btn("pbtn ghost hb-lockagain", "Try again", teachStart));
        return c;
    }
    c.append(el("h1", null, "Teacher sign-in"), el("p", "plead", "Type your teacher PIN. You set it on Students > Codes."));
    const slots = el("div", "hb-slots hb-pinslots" + (S.shake ? " shake" : "")); slots.setAttribute("role", "status"); slots.setAttribute("aria-label", S.typed.length + " numbers typed");
    for (let i = 0; i < Math.max(4, S.typed.length); i++) slots.append(el("i", i < S.typed.length ? "on" : ""));
    c.append(slots, msgLine());
    const pad = el("div", "hb-keys");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9"].forEach((d) => pad.append(key(d)));
    const del = btn("hb-key hb-del", null, () => teachKey("del")); del.append(svg("del")); del.setAttribute("aria-label", "Delete");
    const go = btn("hb-key hb-gokey", null, sendTeach); go.append(svg("go")); go.setAttribute("aria-label", "Sign in"); go.disabled = S.busy || S.typed.length < 4;
    pad.append(del, key("0"), go);
    c.append(pad, el("p", "hb-help", "You play as yourself, marked Teacher. Nothing you play counts toward leaderboards, tokens or the class boss."));
    S.shake = false;
    return c;
}
function teachKey(k) {
    if (S.busy) return;
    if (k === "del") S.typed = S.typed.slice(0, -1);
    else if (S.typed.length < 8) S.typed += k;
    S.msg = ""; draw();
}
async function sendTeach() {
    const pin = S.typed; if (pin.length < 4 || S.busy) return;
    S.busy = true; draw();
    try {
        const r = await call({ op: "tEnter", k: link, pin });
        S.busy = false; S.typed = "";
        if (r.s) { saved.set({ s: r.s, nm: r.nm, at: Date.now(), t: 1 }); Object.assign(S, { uid: r.uid, cls: r.cls, per: r.per, mode: "code" }); await loadWork(); return; }
        if (r.none) S.msg = "No teacher PIN is set yet. Set one on Students > Codes.";
        else if (r.locked) { S.mode = "tlocked"; S.lockMsg = r.msg || "Too many wrong PIN tries. Try again later."; }
        else { S.msg = "That PIN isn't right." + (r.left ? " " + r.left + (r.left === 1 ? " try" : " tries") + " left before a short lock." : ""); S.shake = true; }
    } catch (e) { S.busy = false; S.typed = ""; S.msg = e.message; }
    draw();
}
/** The teacher's page: the Arcade only (class games, rooms and solo games), marked Teacher. */
function teachHome() {
    S.view = "arcade";
    if (arcade().inGame()) { const g = el("div", "hb-home ar-home"); g.append(arcade().view()); return g; }
    const wrap = el("div", "hb-home hb-teachhome"), hero = el("section", "hb-hero"), words = el("div", "hb-herot");
    const tag = el("span", "hb-teachtag"); tag.append(svg("key"), el("span", null, "Teacher"));
    words.append(el("p", "hb-kick", titleLine()), el("h1", null, S.nm), tag,
        el("p", "hb-count", "Join class games and rooms as a player. Nothing you play counts toward leaderboards, tokens or the class boss."));
    hero.append(words); wrap.append(hero, arcade().view());
    wrap.append(el("p", "hb-foot", "Signed in as the teacher on this device until tonight. Tap Sign out at the top when you're done."));
    return wrap;
}
function msgLine() { const p = el("p", "pnote err hb-msg", S.msg || ""); p.setAttribute("role", "alert"); return p; }

/* ---------- home: my work ---------- */
function homeCard() {
    if (S.teach) return teachHome();
    if (S.view === "lobby" && S.ar === "all") return el("div", "hb-home");   // the main lobby lies over the page (js/lobbyPage.js)
    if (S.view === "arcade" && arcade().inGame()) { const g = el("div", "hb-home ar-home"); g.append(arcade().view()); return g; }   // a game fills the page
    const wrap = el("div", "hb-home" + (S.view === "lobby" ? " hf-home" : ""));
    const hero = el("section", "hb-hero"), words = el("div", "hb-herot");
    words.append(el("p", "hb-kick", titleLine()), el("h1", null, "Hi, " + H.firstName(S.nm)));
    const ttl = S.tk && St.titleTag(S.tk.on); if (ttl) words.append(ttl);   // Dec 17: a title they picked in the Store
    words.append(el("p", "hb-count", H.countWords(S.items)));
    const f = Me.meFacts(S.me);
    if (f.played) {
        const pills = el("div", "hb-pills");
        [["Level " + f.lv, "lv"], [f.xp.toLocaleString() + " XP", "xp"], [f.coins.toLocaleString() + " coins", "coin"]].forEach(([t, k]) => pills.append(el("span", "hb-pill " + k, t)));
        words.append(pills);
    }
    if (S.made) words.append(el("p", "hb-made", "Your code is set. Use it every time you sign in."));
    const sync = btn("hb-sync", null, () => loadWork(true)); sync.append(svg("sync"), el("span", null, "Refresh")); sync.title = "Check for new work and stats";
    const tools = el("div", "hb-herobtns");
    const hours = extrasOpen(), open = dressOpen();   // hours: the Arcade; open: the Store and Make it yours (a teacher can close those by themselves)
    const mine = btn("hb-mine" + (open ? "" : " locked"), null, () => (open ? openStudio() : nudgeHours())); mine.append(svg(open ? "brush" : "lock"), el("span", null, "Make it yours")); mine.title = open ? "Your character, colors, backgrounds, effects and stickers" : extrasOpen() ? "Closed for now" : "Opens during school hours";
    if (!open) mine.setAttribute("aria-disabled", "true");
    const inWard = S.view === "ward"; if (inWard) tools.append(mine); else tools.append(sync);   // Dec 23: dressing up has its own door, the Wardrobe
    if (S.tk && inWard) {   // Dec 17: tokens; it opens the Store
        const tb = St.tokenBtn(S.tk.n, () => (dressOpen() ? openStore() : nudgeHours()));
        if (!open) { tb.classList.add("locked"); tb.setAttribute("aria-disabled", "true"); tb.lastChild.textContent = "Store"; tb.append(svg("lock")); }
        tools.prepend(tb);
    }
    words.append(tools);
    if (!open && inWard) {   // Dec 17: hub hours. The reason, once, where the locked buttons are.
        const hl = el("p", "hb-hours" + (Date.now() - S.hrsNote < 1500 ? " nudge" : "")); hl.tabIndex = -1; hl.setAttribute("role", "status");
        hl.append(svg(noSchoolToday() || extrasOpen() ? "lock" : "clock"), el("span", null, hoursWords() + " Your assignments are always open."));
        words.append(hl);
    }
    const layer = el("div", "hs-layer" + (S.pv && S.pv.opts.edit ? " editing" : ""));
    const look = S.pv ? S.pv.style : Hs.cleanLocal(S.style);
    Hs.drawStickers(layer, look.stk, S.pv ? S.pv.opts : {});
    hero.append(layer, words, heroBtn());
    wrap.append(hero);
    if (S.view === "lobby") { if (!S.lob) { S.lobAll = false; S.lob = makeFront(lobbyCtx); } wrap.append(S.lob.root); return finishHome(wrap); }   // Dec 26: the front page (js/hubFront.js)

    const walk = canWalk(), shut = !hours && !(S.arcade && S.arcade.inGame());   // a game already going finishes; its save still counts just after closing
    if (S.view === "arcade") S.hallAt = ""; const backs = el("div", "hb-backs"), lb = btn("hb-lobbyback", null, () => (only() && S.view === "arcade" ? goOut() : toLobby())), hb = hallBack(); lb.append(svg(only() && S.view !== "arcade" ? "walk" : "home"), el("span", null, only() && S.view === "arcade" ? "My work" : only() ? "Back to " + AREA[only()].the : S.ar === "all" ? "Main lobby" : "Home")); backs.append(lb); if (hb && !only()) backs.append(hb); wrap.append(backs);
    if (S.view === "ward" || S.view === "fair" || S.view === "park") return finishHome(wrap);
    if (S.view === "work" || S.view === "stats") {   // Dec 23: the Arcade, My Path and the Wardrobe are doors in the main lobby now
        const views = el("div", "hb-views"); views.setAttribute("role", "tablist"); views.setAttribute("aria-label", "Show");
        [["work", "My work"], ["stats", "My stats"]].forEach(([k, label]) => {
            const b = btn("hb-view", label, () => { if (S.view !== k) { S.view = k; draw(); if (k === "stats" && S.heroEl) Me.cheer(S.heroEl); } });
            b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(S.view === k)); views.append(b);
        });
        wrap.append(views);
    }
    if (S.view === "stats") { wrap.append(Me.meView(S.me, S.nm)); return finishHome(wrap); }
    if (S.view === "arcade" && shut && S.arcade) S.arcade.shut();   // Dec 22: the 3D hall closes with the Arcade
    if (S.view === "arcade") { wrap.append(shut ? lockedView("The Arcade") : arcade().view()); return finishHome(wrap); }
    if (S.view === "path") {
        if (walk && !hours && !S.path) { wrap.append(lockedView("My Path")); return finishHome(wrap); }
        if (walk) wrap.append(walkCard(hours));
        if (S.path) wrap.append(Hp.pathView(S.path, { open: openStep, sample: DEMO, under: walk }));
        return finishHome(wrap);
    }

    const todo = S.items.filter((x) => x.st !== "done"), done = S.items.filter((x) => x.st === "done");
    const tabs = el("div", "hb-tabs"); tabs.setAttribute("role", "tablist");
    [["todo", "To do", todo.length], ["done", "Done", done.length]].forEach(([k, label, n]) => {
        const b = btn("hb-tab", null, () => { S.tab = k; draw(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(S.tab === k));
        b.append(el("span", null, label), el("b", null, String(n))); tabs.append(b);
    });
    wrap.append(tabs);
    const list = el("section", "hb-list"), rows = S.tab === "done" ? done : todo;
    if (!rows.length) {
        const e = el("div", "hb-empty"), ic = el("div", "hb-emptyic"); ic.append(svg("check"));
        e.append(ic, el("b", null, S.tab === "done" ? "Nothing turned in yet" : "All caught up"), el("span", null, S.tab === "done" ? "Finished work shows here." : "New assignments and tests show up here as soon as they're assigned."));
        list.append(e);
    } else rows.forEach((it) => list.append(itemCard(it)));
    wrap.append(list);

    return finishHome(wrap);
}
/* ---------- Make it yours (js/hubStyle.js), with their character first (js/hubLook.js) ---------- */
const savedLk = () => Hl.lookOf(S.nm, S.me && S.me.lk);
/** o: from the 3D Wardrobe (js/hallPage.js): { part (which tab of the character), only (these tabs), fit (its stage takes the dressing room's place) } */
function openStudio(tab, o = {}) {
    if (S.studio || !dressOpen()) return;
    late3d(); S.fit = o.fit || null; if (!document.querySelector(".gw-done.news")) hush();   // Dec 25: "You did it" would sit over the panel's tabs. New work from their teacher stays until they answer it
    S.studio = Hs.openStudio({
        style: S.style, tab, part: o.part, only: o.only,
        char: { lk: savedLk(), me: Hl.earnedOf(S.me) },
        preview(style, opts) { S.pv = { style, opts }; if (S.step === "home") draw(); },
        previewLook(lk, o) { S.pvLk = lk; S.pvBack = !!(o && o.back); S.pvChar = !!(o && o.char); S.pvPart = (o && o.part) || "body"; showHeroLook(); studioRoom(); },
        async save(style, lk) {
            const out = { style: S.style, lk: null };
            if (DEMO) {   // made-up page: nothing leaves this Chromebook
                S.style = style; if (lk) { S.me = Object.assign({}, S.me || {}, { lk }); out.lk = lk; } out.style = S.style; return out;
            }
            const sv = saved.get(); if (!sv) throw { message: "Sign in again to save." };
            if (lk) {
                const r = await call({ op: "look", s: sv.s, lk });
                if ((saved.get() || {}).s !== sv.s) throw { message: "Signed out." };
                S.me = Object.assign({}, S.me || {}, { lk: r.lk }); out.lk = r.lk;
            }
            if (!Hs.same(style, S.style)) {
                const r = await call({ op: "style", s: sv.s, style });
                if ((saved.get() || {}).s !== sv.s) throw { message: "Signed out." };   // someone else signed in meanwhile
                S.style = r.style || null; myStyle.set(S.style);
            }
            out.style = S.style; return out;
        },
        onClose() { S.studio = null; S.pv = null; S.pvLk = ""; S.pvBack = false; S.pvChar = false; C3.closeRoom(); Hs.applyStyle(S.style); fitDone(); if (S.step === "home") draw(); },
    });
    askWd();
}
C3.onGone(() => { if (S.studio) S.studio.redraw(); if (S.store) S.store.redraw(); });   // Dec 22: 3D stopped with a panel open: its pictures are drawn again
/** The 3D can finish loading after Make it yours or the Store is already open: show it there too. */
function late3d() { if (!C3.is3d()) C3.onReady(() => { if (S.studio) S.studio.redraw(); if (S.store) S.store.redraw(); }); }
function setStyle(st) { S.style = st || null; myStyle.set(S.style); if (!S.studio) Hs.applyStyle(S.style); }

/* ---------- tokens and the Store (Dec 17, js/hubStore.js) ---------- */
function gotTokens(tk) {
    S.tk = { n: +tk.n || 0, e: +tk.e || 0, own: tk.own || [], on: tk.on || {}, h: tk.h || [] };
    if (tk.got && tk.got.length) setTimeout(() => St.toast(tk.got, dressOpen() ? () => { if (S.view === "lobby") S.view = "ward"; openStore("earn"); if (S.store && S.lob) draw(); if (S.store && document.body.classList.contains("hl-on")) draw(); } : null), 900);   // Dec 22: in the 3D hall the page draws, so the hall makes way and comes back after. No Store button while it's closed
    if (S.store) S.store.redraw();
}
function openStore(tab, fit) {
    if (S.store || S.studio || !S.tk || !dressOpen()) return;
    late3d(); S.fit = fit || null;
    const send = async (data) => {
        if (DEMO) { const { demoStore } = await import("./hubDemo.js?v=11"); return demoStore(S.tk, data, Me.meFacts(S.me).lv); }   // made-up page: nothing leaves this Chromebook
        const sv = saved.get(); if (!sv) throw { message: "Sign in again to save." };
        const r = await call(Object.assign({ s: sv.s }, data));
        if ((saved.get() || {}).s !== sv.s) throw { message: "Signed out." };
        return r;
    };
    S.store = St.openStore({
        nm: S.nm, lk: savedLk(), tab, tk: () => S.tk, lv: () => Me.meFacts(S.me).lv,
        buy: (id) => send({ op: "buy", id }),
        wear: (kind, id) => send({ op: "wear", kind, id }),
        changed(tk) { gotTokens(Object.assign({}, tk, { got: [] })); if (S.step === "home") draw(); },
        room: (o) => bigRoom(Object.assign({ lk: savedLk(), nm: S.nm, dress: St.dress }, o)),
        onClose() { S.store = null; C3.closeRoom(); fitDone(); if (S.step === "home") draw(); },
    });
    askWd();
}
/** Their character, big: on the 3D Wardrobe's stage when it was opened from there (js/hallPage.js fit), else in the page's own dressing room. */
const bigRoom = (o) => (S.fit ? S.fit.room(o) : C3.room(o));
function fitDone() { const f = S.fit; S.fit = null; if (f) f.closed(); }
/** The dressing room: their character, big, beside the open Character tab (only where it's real 3D; js/char3d.js). */
function studioRoom() {
    if (!S.pvChar) { if (!S.store) C3.closeRoom(); return; }
    const on = (S.tk && S.tk.on) || {};
    bigRoom({ lk: S.pvLk || savedLk(), on, nm: S.nm, title: St.titleTag(on), part: S.pvPart, yaw: S.pvBack ? Hl.BACK_YAW : null, dress: St.dress });
}
/** The character, made once per sign-in, so it keeps moving between taps; a new look is put on it in place. */
function heroChar() {
    if (!S.heroEl || S.heroLk !== S.nm) { S.heroEl = Me.hero(S.nm, savedLk()); S.heroLk = S.nm; S.heroShown = savedLk(); S.heroBack = false; }
    showHeroLook();
    return S.heroEl;
}
function showHeroLook() {
    const h = S.heroEl; if (!h) return;
    const lk = S.pvLk || savedLk(), back = !!(S.studio && S.pvBack);
    if (S.heroShown !== lk) { S.heroShown = lk; h._c3.look(lk); }
    St.dress(h, S.tk && S.tk.on);   // Dec 17: the aura and pet from the Store
    if (S.heroBack !== back) { S.heroBack = back; h._c3.turn(back ? Hl.BACK_YAW : undefined); }
}
/** Tap the character to change it: opens Make it yours on the Character tab. */
function heroBtn() {
    const b = btn("hb-charbtn", null, () => { if (S.studio) return; if (!dressOpen()) { nudgeHours(); return; } openStudio("char"); });
    if (S.view !== "ward" && !S.studio) { const d = el("div", "hb-charbtn"); d.append(heroChar()); return d; }   // Dec 23: they change it in the Wardrobe
    const open = dressOpen(); b.setAttribute("aria-label", "Change my character"); b.title = open ? "Change my character" : "Closed for now"; if (!open) b.setAttribute("aria-disabled", "true");
    const tag = el("span", "hb-dress"); tag.append(svg(open ? "shirt" : "lock"));
    b.append(heroChar(), tag);
    return b;
}
/* ---------- the main lobby (Dec 23, js/lobbyPage.js) ---------- */
const GO_WORDS = { notes: ["Join live notes", "Live notes are open"], room: ["Join the review game", "A review game is open"], arena: ["Join the class game", "A class game is open"], game: ["Join the class game", "A class game is open"] };
const hasPath = () => !!blueprintFor(S.cls);   // a class with a My Path; whether its door is open is the teacher's (S.mp)
/** Why the extras are closed right now, short enough for a door. */
const hoursShort = () => (noSchoolToday() ? "No school today." : "Open " + hm(S.hrs.s) + " to " + hm(S.hrs.e) + " on school days."), TEACHER = "Your teacher opens it when it's time.";
const lobbyCtx = {
    now() {
        const n = S.items.filter((x) => x.st !== "done").length, h = extrasOpen() ? "" : hoursShort(), g = S.lv && GO_WORDS[S.lv.k];
        return { nm: S.nm, per: S.per, pet: (S.tk && S.tk.on && S.tk.on.pe) || "", ...gwWords(), ag: S.ag, day: S.today || localDay(), seen: S.seen, area: S.ar, ...frontWords(), live: g && (extrasOpen() || S.lv.k !== "game") ? { go: g[0], t: g[1] } : bellNow() ? { go: S.bl.done ? "Finish the bell ringer" : "Start the bell ringer", t: S.bl.done ? S.bl.done + " of " + S.bl.n + " done" : "The bell ringer is ready", self: true } : null, todo: n ? n + " to do" : "", steps: S.path && S.mp && !S.path.paused ? (S.path.steps || []).filter((s) => s.st !== "done").length : 0, path: hasPath(), map: !!mapNow(), town: !h && S.ar === "all" && S.arc === true && !gwWait(),
            ...bellWords(), doors: { arcade: h || (!S.arc ? TEACHER : gwWait() ? GW_AFTER : ""), work: "", ferry: h || (!S.mp ? TEACHER : gwWait() && !S.path ? GW_AFTER : ""), ward: h || (S.wd === false ? TEACHER : gwWait() ? GW_AFTER : ""), art: artShut() } };
    },
    /** The door they come in by (from the town), said once: the room starts there and turns to the week. */
    get from() { const f = S.lobFrom || ""; S.lobFrom = ""; return f; },
    pick: (id) => goDoor(id), go: (id) => goPlace(id), map: () => openMap(), start: (g) => startGame(g), play: (g) => playGw(g), join: () => (S.lv && GO_WORDS[S.lv.k] ? goLive() : bellNow() ? openBell() : goLive()),
    async seen(h) { S.seen = h; if (only()) setTimeout(toPlace, 1700); setTimeout(() => celebrate("While you were away"), 1600); if (DEMO) return; const sv = saved.get(); if (sv) for (let i = 0; i < 3; i++) { try { await call({ op: "seen", s: sv.s, h }); return; } catch (e) { if (e.code !== "net") return; await new Promise((ok) => setTimeout(ok, 4e3)); } } },
    out: PREVIEW ? null : () => signOut(),
};
/* ---------- game work (Dec 25, QUEUE 391; js/gameWork.js): a standard their teacher gave the class and the games that count for it. S.gw: what they have (the class's, or their own when their teacher gave a few students something else), S.gv: the word that changes with it, S.me.gw: this student's count ---------- */
const GW_AFTER = "It opens when you finish your game work.";
/** { w, r, n, done } with what is still waiting to save counted in, or null. */
const gwNow = () => (S.gw && !S.teach && S.step === "home" ? arcade().gw() : null);
/** Does everything else wait until this student finishes it? My work, the bell ringer, steps their teacher sent and class games never do. */
const gwWait = () => { const x = gwNow(); return !!x && x.w.lk && !x.done; };
function gwWords() {
    const x = gwNow(); if (!x) return { gw: null, gwSay: "", after: GW_AFTER }; const n = x.r + " of " + x.w.n + " right";
    return { gw: !x.done && extrasOpen() ? { w: x.w, r: x.r, wait: x.w.lk } : null, gwSay: x.done ? "Game work done: " + x.r + " right" : extrasOpen() ? "" : "Game work: " + n + ". It opens during school hours.", after: GW_AFTER };
}
/** A game on the card: straight into it, whatever its door says. Out of it is back to the card (draw). */
function playGw(g) {
    const L = S.lob; if (!L || S.lobGo || S.gwGame || !gwNow() || !extrasOpen()) return; S.gwGame = true; S.view = "arcade"; S.hallAt = "";
    if (!arcade().play(g)) { S.gwGame = false; S.view = "lobby"; L.note("That game didn't open", "Try it again, or pick another one."); return; } draw(); window.scrollTo(0, 0);
}
/** Some in the class have their own (step 3): the lobby's check is one answer for everyone, so it says only that something changed, and this asks for this student's. */
async function askGw(gv) {
    const sv = saved.get(), nm = S.nm; if (S.gwAsk || S.teach || !sv) return; S.gwAsk = true;
    try { const r = await call({ op: "myGw", s: sv.s, gv }); if (S.step === "home" && S.nm === nm && (saved.get() || {}).s === sv.s) { S.gv = r.gv || ""; takeGw(r.gw); if (S.lob) S.lob.sync(); } } catch (e) { /* the next check asks again */ } S.gwAsk = false;
}
/** Their work, from their own page's load or the lobby's check: given, changed or taken back. */
function takeGw(w) {
    const was = JSON.stringify(S.gw), next = S.teach ? null : GW.cleanWork(w); if (JSON.stringify(next) === was) return; const had = S.gw; S.gw = next; if (S.step !== "home") return;
    dressShut(); gwDoor(); if (S.view === "arcade") draw(); if (!next) hush(); else if (!had || had.id !== next.id) gwNews();
}
/** Everything else waits now: whoever is in a place that does is brought to the lobby, once they aren't in the middle of something. The Arcade page does it by itself (draw). */
function gwDoor() {
    clearTimeout(S.gwT); if (S.step !== "home" || !gwWait() || !/^(ward|fair|park|path)$/.test(S.view) || (S.view === "path" && S.path && !S.mypath)) { if (S.view === "path" && S.path && !S.mypath) draw(); return; }
    if ((S.arcade && S.arcade.inGame()) || (S.mypath && S.mypath.busy) || (S.fair && S.fair.busy) || (S.kart && S.kart.busy)) { S.gwT = setTimeout(gwDoor, 2e3); return; }
    toLobby("Your teacher gave you game work", "Everything else opens when you finish.");
}
/** A word about game work over whatever they are in. Nothing stops. btns: [words, what it does]. stay: until they press one. hush: off the page, for good. */
function gwSays(title, words, btns, stay) {
    hush(); const c = el("div", "gw-done" + (stay ? " news" : "")), p = el("p"), row = el("div"), nm = S.nm; c.setAttribute("role", "status"); p.append(el("b", null, title), el("span", null, words));
    btns.forEach(([t, f]) => row.append(btn(null, t, () => { hush(); if (f && S.step === "home" && S.nm === nm) f(); }))); c.append(p, row); document.body.append(c); if (!stay) S.gwSayT = setTimeout(hush, 20e3);
}
function hush() { clearTimeout(S.gwSayT); document.querySelectorAll(".gw-done").forEach((c) => c.remove()); }
/** They have what they needed: told once. */
function gwDone(x) {
    if (S.step !== "home" || !x) return; gwSays("You did it", x.w.n + " right on " + topic(x.w.s) + "." + (x.w.lk && (S.arc || S.wd !== false) ? " Everything else is open." : ""), S.gwGame && arcade().inGame() ? [["Keep playing"], [homeName(), () => { if (S.view === "arcade") toLobby(); }]] : [["OK"]]); Cel.play("win"); if (S.lob) S.lob.sync();
}
/** New game work came while they were in a game or walking about: told there, or they would play on without knowing. While everything else waits for it, it asks again a minute and a half after "Finish this first". */
function gwNews() {
    const x = gwNow(); if (!x || x.done || !extrasOpen() || !/^(arcade|fair|park|ward)$/.test(S.view) || S.clsGame || S.joining || (S.arcade && S.arcade.together())) return; const on = arcade().inGame(), w = x.w; if (!on && w.lk) return;   // not in a game: the lobby comes by itself (draw, gwDoor)
    const again = () => { if (w.lk) S.gwSayT = setTimeout(() => { if (S.gw && S.gw.id === w.id) gwNews(); }, 90e3); }, go = S.view === "arcade";
    gwSays("New game work from your teacher", topic(w.s) + ", " + w.n + " right." + (go ? "" : on ? " It's on your page when you finish this." : " It's on your page."), go ? [["Go to it", () => toLobby()], [on ? "Finish this first" : "Not now", again]] : [["OK", again]], w.lk);
}
/* The bell ringer they start themselves (Dec 23, js/bellPage.js): S.bl = { n, done, first, of } while the teacher has it on and there is one today, else null. */
const bellNow = () => !!(S.bl && S.bl.done < S.bl.n && extrasOpen());
const bellWords = () => (S.bl && S.bl.n && S.bl.done >= S.bl.n ? { bell: S.bl.of ? "Bell ringer done: " + S.bl.first + " of " + S.bl.of + " right the first time" : "Bell ringer done" } : {});
async function openBell() {
    if (S.bell || S.lobGo) return; const L = S.lob, nm = S.nm; if (!L && S.arcade) S.arcade.leave(); S.lobGo = true; S.lob = null; S.view = "bell"; const bye = L ? L.leaving("Opening the bell ringer") : () => {}; if (!L) draw(); let m = null;   // Dec 26: from the one place a class has too
    try { [m] = await Promise.all([import("./bellPage.js?v=1"), new Promise((ok) => { if (document.querySelector("link[data-bell]")) { ok(); return; } const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/bell.css?v=1"; l.dataset.bell = "1"; l.onload = l.onerror = () => ok(); document.head.append(l); })]); } catch (e) { m = null; }
    S.lobGo = false; if (S.step !== "home" || S.nm !== nm || S.view !== "bell") { bye(); return; } if (!m) { bye(); toLobby("The bell ringer didn't open", "Check the wifi and try again."); return; }
    const ask = async (d) => { if (DEMO) return (await import("./hubDemo.js?v=11")).demoBell(d); const sv = saved.get(); if (!sv) throw { message: "Sign in again." }; return call(Object.assign({ s: sv.s, date: localDay() }, d)); };
    S.bell = m.makeBellPage({
        nm, per: S.per, load: () => ask({ op: "bell" }), join: () => goLive(), live() { const g = S.lv && GO_WORDS[S.lv.k]; return g ? { go: g[0] } : null; },
        async answer(id, y, own) { const b = await ask({ op: "bellAns", id, y }); if (b.m && S.bl) { const fin = b.ok || b.left === 0; if (fin) { S.bl = Object.assign({}, S.bl, { done: Math.min(S.bl.n, S.bl.done + 1), first: S.bl.first + (b.m[0] && !own ? 1 : 0) }); } } return b; },
        left(why) { S.bell = null; if (why === "off") S.bl = null; toLobby(why === "off" ? "Time's up for the bell ringer" : why === "done" ? "Bell ringer done" : "", why === "off" ? "Everything you answered is saved." : why === "done" && S.bl && S.bl.of ? S.bl.first + " of " + S.bl.of + " right the first time." : ""); if (!DEMO && why !== "off") loadWork(); },
    });
    bye(); if (S.view === "bell") draw();
}
/** Back to the main lobby from anywhere. What they were doing is finished off and sent first. t, s: a word on why. from: the lobby's door they walk in at (js/townMap.js BAYS). */
function toLobby(t, s, from) {
    if (S.art) S.art.close(); const was = S.view; S.lobFrom = from || ""; endCrossing(); S.view = "lobby"; S.hallAt = ""; S.clsGame = S.joining = S.gwGame = false; S.mpMsg = ""; if (S.bell) { S.bell.close(); S.bell = null; } if (S.studio) S.studio.close(false, true); if (S.store) S.store.close(); if (S.mypath) { const a = arcade(); shutMyPath(); a.path.flush(); } shutFair();
    if ((was === "arcade" || was === "fair" || was === "park") && S.arcade) S.arcade.leave(); draw(); window.scrollTo(0, 0); if (t && S.lob) S.lob.note(t, s); setTimeout(() => celebrate("Nice playing"), 500);
}
/** The 3D characters come with the hall's parts; the wait is behind the lobby's own card. */
const ready3d = (ms) => new Promise((ok) => { if (C3.is3d()) { ok(true); return; } if (!C3.can()) { ok(false); return; } const t = setTimeout(() => ok(false), ms); C3.onReady(() => { clearTimeout(t); ok(true); }); });
/** Is there a ferry's ride between here and My Path? Not with less motion, not on the simple view, not where the 3D doesn't run. */
const rides = () => C3.can() && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const cross = (way) => makeCrossing({ way, look: savedLk(), cls: S.cls, lamps: arcade().path.lamps(), calm: !rides() });
/** Into the 3D world at a place (js/hallPage.js at). over: the ferry's crossing that is on. -> did it open? */
async function intoTown(at, over) { await arcade().walk(at, over); if (arcade().walking) return true; if (over) over.end(); return false; }
/** Through a door of the lobby: "ward" "work" "ferry" "arcade", or "town", out onto the square. */
async function goDoor(id) {
    const L = S.lob; if (!L || S.lobGo) return; const plain = L.plain, nm = S.nm;
    const flat = (v) => { S.view = v; if (v === "work") S.tab = "todo"; draw(); window.scrollTo(0, 0); const b = document.querySelector(".hb-lobbyback"); if (b) b.focus({ preventScroll: true }); };
    if (id === "art") { openArt(); return; }
    if (id === "stats") { flat("stats"); if (S.heroEl) Me.cheer(S.heroEl); return; }
    if (S.ar !== "all" && id !== "ferry" && id !== "work") { flat(id === "ward" ? "ward" : "arcade"); return; }   // Dec 26: from the front page everything opens as its page. The Arcade in 3D is one of the places
    if (id === "work" || (id === "ferry" && S.path)) { flat(id === "work" ? "work" : "path"); return; }   // steps their teacher sent are on the page, with the way into the lighthouse over them
    S.lobGo = true; S.lob = null; const over = id === "ferry" && !plain && rides() && canWalk() ? cross("out") : null, bye = L.leaving(id === "ferry" ? "Opening My Path" : id === "ward" ? "Opening the Wardrobe" : id === "town" ? "Opening the town square" : "Opening the Arcade", id);
    try {
        if (id === "ferry") { flat("path"); if (canWalk()) await openMyPath(plain && C3.can(), over); }   // a device with no 3D is told so there
        else {
            const three = !plain && S.arc && (await ready3d(5e3)); if (S.step !== "home" || S.nm !== nm || S.view !== "lobby") return;
            if (id === "town") { if (three && arcade().canWalk()) { flat("arcade"); if (await intoTown("in:town")) return; } toLobby("The town can't open on this device right now", "Every door in here still works."); return; }
            if (id === "ward" && !(three && arcade().canWalk())) flat("ward"); else { flat("arcade"); if (three && S.view === "arcade" && arcade().canWalk()) await arcade().walk(id === "ward" ? "me" : ""); }
        }
    } finally { S.lobGo = false; bye(); if (over && !S.mypath) over.end(); if (S.step === "home" && S.view === "lobby" && !S.lob) draw(); }
}
/** The one Join button: straight into what the class is doing now, already as them. */
async function goLive() {
    if (S.lv && S.lv.k === "game") return joinClassGame();
    if (DEMO) { if (S.lob) S.lob.note("Sample only", "On a student's Chromebook this opens it, already as them."); return; }
    const sv = saved.get(); if (!sv) return; let r = null;
    try { r = await call({ op: "go", s: sv.s }); } catch (e) { if (S.lob) S.lob.note("That didn't open", e.message); return; }
    if (r.k === "game") { S.lv = { k: "game", t: "" }; return joinClassGame(); }
    if (!r.code) { S.lv = null; if (S.lob) { S.lob.sync(); S.lob.note("That just ended", "Your teacher will tell you what's next."); } return; }
    try {
        if (r.k === "notes") localStorage.setItem("focal-follow-name-" + r.code, JSON.stringify(r.ni != null ? { ni: r.ni, nm: r.nm } : { nm: r.nm }));
        else { let me = null; try { me = JSON.parse(localStorage.getItem("anchorboard-play-me") || "null"); } catch (e) { me = null; } localStorage.setItem("anchorboard-play-me", JSON.stringify(Object.assign({}, me && me.n === r.nm ? me : {}, { o: r.uid, p: r.per, n: r.nm, l: savedLk() }))); }
    } catch (e) { /* they tap their name there */ }
    if (S.arcade) { try { await Promise.race([S.arcade.leave(), new Promise((ok) => setTimeout(ok, 2500))]); } catch (e) { /* kept in this browser */ } }
    location.href = (r.k === "notes" ? "follow.html?code=" : "play.html?code=") + encodeURIComponent(r.code);
}
async function joinClassGame() {
    if (S.joining) return; S.clsGame = S.joining = true; let why = ""; S.view = "arcade";   // the page changes once they are in, or say why not
    try { why = await arcade().joinClass(); } catch (e) { why = "That didn't go through. Try again."; }
    S.joining = false; if (S.step !== "home") return; if (why) { S.clsGame = false; toLobby("You're not in yet", why); return; } endCrossing(); draw(); window.scrollTo(0, 0);   // brought in on the way between two places: the game shows, not the card
}
/** Every 20 seconds while the page is in front: which doors are open, what is on now, and did the teacher call the class in? */
let lobT = 0, lobAt = 0;
async function askLobby() {
    clearTimeout(lobT); if (DEMO || S.teach || S.step !== "home") return;
    if (document.visibilityState === "visible") { lobAt = Date.now(); const nm = S.nm; try { const r = await call({ op: "lobby", k: link, date: localDay() }); if (S.step === "home" && S.nm === nm) takeLobby(r); } catch (e) { /* asked again soon */ } }
    clearTimeout(lobT); lobT = setTimeout(askLobby, (extrasOpen() ? 18e3 : 45e3) + Math.random() * 4e3);
}
function takeLobby(r) {
    if (!r) return; const had = S.lv && S.lv.k === "game"; S.lv = r.lv || null; const d = r.d, a1 = S.ar; if (typeof r.ar === "string") S.ar = r.ar; if (!had && S.lv && S.lv.k === "game" && S.view === "arcade" && S.arcade) S.arcade.look();   // a class game just opened: its Join button lights now
    if (d && S.ar !== a1) { Object.assign(S, { arc: d.arc !== false, mp: d.mp !== false, wd: d.wd !== false, pk: d.pk !== false, fr: d.fr === true, frWas: S.frWas || d.fr === true }); dressShut(); newArea(); }   // Dec 26: something else was picked for the class: all of it at once
    else if (d) {
        const arc = d.arc !== false, mp = d.mp !== false, a0 = S.arc, m0 = S.mp; S.arc = arc; S.mp = mp;
        if (a0 !== arc && S.view === "arcade") draw();   // closed: draw sends them back, unless they are in the class game
        if (m0 !== mp) pathDoor();
        takeWd(d.wd !== false); takePark(d.pk !== false); takeFair(d.fr === true);
    }
    if ("gw" in r) { S.gv = ""; takeGw(r.gw); } else if (r.gv && r.gv !== S.gv) askGw(r.gv);
    if (typeof r.bl === "boolean" && !r.bl && S.bl) { S.bl = null; if (S.bell && !S.bell.busy) toLobby("Time's up for the bell ringer", "Everything you answered is saved."); } else if (r.bl === true && !S.bl && !S.blAsk && S.view === "lobby") { S.blAsk = Date.now(); loadWork(); }   // it was just opened: how many problems there are comes with their work
    if (r.bl === false) S.blAsk = 0;
    if (S.map) { if (mapNow()) S.map.sync(); else shutMap(); } if (S.lob) S.lob.sync(); if (S.bell) S.bell.sync(); artDoor(); pill(); toPlace();
    if (r.b && r.lv) bringIn(r.b);
}
/** Harbor Park (Dec 24): its gates, and its games wherever they open from. A game that is on ends, and what they finished in it counts (js/hubArcade.js park). */
function takePark(open) { if (S.pk === open || S.teach) return; S.pk = open; if (S.arcade && S.ar) S.arcade.park(open); if (!open) fairDoor(); if (S.step === "home" && S.view === "arcade" && S.arc) draw(); }
/** The fair's island (Dec 24, QUEUE 387): closed for every class until their teacher opens it. frWas: it has been open while this page was up, so the zip line's tower stands in town, and says it is closed. */
function takeFair(open) {
    if (S.teach) return; if (open) S.frWas = true; if (S.fr === open) { if (!canFair()) fairDoor(); return; } S.fr = open; if (!open) fairDoor(); if (S.step === "home" && S.view === "arcade" && S.arc) draw();
}
/** Why there is no town to go back to: the hours ended, or the Arcade closed. Nothing when there is one. */
const noTown = () => { const p = S.fairAt === "park" ? "park" : "fair"; return gwWait() ? ["Your teacher gave you game work", "The " + p + " opens again when you finish."] : !extrasOpen() ? ["The " + p + " is closed now", hoursShort()] : S.ar !== "all" ? ["Your teacher closed the " + p, ""] : !S.arc ? ["Your teacher closed the Arcade", "The " + p + " closes with it."] : null; };
/** It closed (or the Arcade did, and the town with it) while they were there: back to the town's end of the line, or to the lobby. A ride that is on ends first. */
function fairDoor() {
    if (S.step !== "home" || !/^(fair|park)$/.test(S.view) || (S.view === "park" ? canPark() : canFair())) return; if ((S.fair && S.fair.busy) || (S.kart && S.kart.busy) || (gwWait() && S.arcade && S.arcade.inGame())) { clearTimeout(S.fairT); S.fairT = setTimeout(fairDoor, 700); return; }
    const kept = S.arcade && (S.arcade.fair.shut() || S.arcade.yard.shut()) ? " What you finished is kept." : "", none = noTown(); if (none) { toLobby(none[0], (none[1] + kept).trim()); return; }   // Dec 25: a game there ends with it
    if (S.fairAt === "park") { toLobby("Your teacher closed the park", kept.trim()); return; }   // Dec 27: opened by itself from the map
    shutFair(); fairHome("Your teacher closed the fair" + (kept && "." + kept));
}
/** My Path's door closed while they are in it: the question they are on is theirs to finish first. */
function pathDoor() {
    if (S.mp || S.step !== "home") return; if (S.mypath && S.mypath.busy) { setTimeout(pathDoor, 4e3); return; }
    if (S.mypath || S.view === "path") toLobby("Your teacher closed My Path", "What you finished is saved.");
}
/** "Bring the class in" on the Remote: three seconds' notice, then they go. Once for each time it is pressed. */
const BR_KEY = "anchor-hub-brought:" + link; let bringing = false;
function bringIn(b) {
    let had = ""; try { had = sessionStorage.getItem(BR_KEY) || ""; } catch (e) { had = S.brought || ""; } if (bringing || String(b.at) === had || (S.arcade && S.arcade.together()) || S.clsGame) return;
    try { sessionStorage.setItem(BR_KEY, String(b.at)); } catch (e) { /* ok */ } S.brought = String(b.at); bringing = true;
    const g = GO_WORDS[S.lv.k] || GO_WORDS.game, c = el("div", "lb-bring"), n = el("b", null, "3"), w = el("div"); c.setAttribute("role", "alert"); w.append(el("p", null, "Your teacher is bringing everyone in"), el("span", null, g[1])); c.append(n, w); document.body.append(c);
    let k = 3; const t = setInterval(() => { k--; n.textContent = String(Math.max(1, k)); if (k > 0) return; clearInterval(t); setTimeout(() => c.remove(), 2500); bringing = false; if (S.step === "home" && !S.teach) { if (S.art) S.art.close(); if (S.studio) S.studio.close(false, true); if (S.store) S.store.close(); if (S.mypath) { const a = arcade(); shutMyPath(); a.path.flush(); } goLive(); } }, 1000);
}
/* ---------- the student's own things in the 3D hall (Dec 22, js/hallWords.js): everything here is already on the page, nothing is fetched or saved ---------- */
function hallYou() {
    if (S.teach) return null;   // Teacher sign-in has the Arcade only
    const f = Me.meFacts(S.me), n = f.next, p = S.path, on = (S.tk && S.tk.on) || {}, g = gwNow();
    return {
        gw: g && !g.done && extrasOpen() ? { gs: g.w.gs.slice(), t: topic(g.w.s) || g.w.s, r: g.r, n: g.w.n } : null,   // Dec 25: game work, till they have finished
        work: S.items.filter((x) => x.st !== "done").map((it) => { const w = H.statusWords(it), d = H.dueWords(it.due); return { id: it.code, t: it.t, ty: it.ty, due: d.text || w.text, dated: !!d.text, late: d.late, go: w.btn, code: H.needsBoardCode(it) }; }),
        path: !p || !S.mp ? null : { hold: !!p.paused, steps: p.paused ? [] : (p.steps || []).slice(0, 3).map((s, i) => { const w = Hp.stepWords(s); const done = s.st === "done"; return { id: s.c || "", done, t: w.title, n: i ? (i === 1 ? "Next" : "After that") : (done ? "Done: " : "Now: ") + w.label.toLowerCase() + (s.k === "back" && s.for ? " for " + s.for : ""), why: w.why, go: s.st === "go" ? "Keep going" : "Start", ready: !done && !!(s.c || DEMO) }; }) },
        stats: { lv: f.lv, xp: f.xp, coins: f.coins, games: f.games, next: n ? { t: n.l || n.k, pct: n.pct } : null },
        tokens: S.tk ? S.tk.n : null, look: savedLk(), pet: on.pe || "", hd: on.hd || "", hn: on.hn || "", au: on.au || "", title: St.titleOf(on), me: Hl.earnedOf(S.me), shut: S.wd === false,
        walk: S.ar === "all" && canWalk() ? { cls: S.cls, lamps: arcade().path.lamps() } : null, sea: hasPath() && (S.ar === "all" || !S.ar),   // Dec 24: the ferry is running; is there one at all for this class
        noPark: S.pk === false,   // Dec 24: their teacher closed Harbor Park
        ...((S.fr || S.frWas) && S.ar === "all" && { fair: S.fr === true }),   // Dec 24: the zip line to the fair's island is running; false: it was, and their teacher has closed it since; left out: there is none for this class
        live: S.lv && GO_WORDS[S.lv.k] ? GO_WORDS[S.lv.k][1] : "",   // on the lobby's banner
    };
}
/** Open one of them from the hall. The Store and Make it yours lie over this page, and the hall comes back when they close; a page view shuts the hall, with a way back (hallBack). */
function hallOpen([k, v], fit) {   // fit: beside the 3D Wardrobe's stage, so the hall stays
    if (k === "studio") { if (typeof v === "string") openStudio(v, { only: Hs.PAGE_TABS }); else openStudio("char", { part: v || 0, only: ["char"], fit }); if (S.studio && !fit) draw(); return S.studio && fit ? "fit" : ""; }
    if (k === "paint") { openArt(); if (S.art) draw(); return ""; }   // Dec 27: the easel on the seaside walk. The town rests under it and is there again when they press Done
    if (k === "store") { openStore("", fit); if (S.store && !fit) draw(); return S.store && fit ? "fit" : ""; }
    if (k === "lobby") { toLobby("", "", v); return ""; }   // Dec 24: in at one of the lobby's three doors
    if (k === "walk" && v !== "flat") {   // Dec 24: the ferry has left the dock with them on it (js/hall3d.js sail): the crossing takes over, and My Path is made behind it
        S.view = "path"; S.hallAt = "in:dock"; const over = cross("out"); S.arcade.leave(); draw(); window.scrollTo(0, 0); openMyPath(false, over); return "";
    }
    if (k === "fair") { S.view = "fair"; S.hallAt = ""; const over = zipCard("out"); S.arcade.leave(); draw(); window.scrollTo(0, 0); openFair(over); return ""; }   // Dec 24: the zip line has left with them on it (js/hall3d.js zip)
    if (k === "walk") {   // the same as a list: the hall stays up until it has loaded, so nothing shows in between
        const t = Date.now(), go = () => { if (S.step !== "home" || S.view !== "arcade" || !S.arcade || !S.arcade.playing() || Date.now() - t > 4800) return; S.view = "path"; S.hallAt = "ferry"; S.arcade.leave(); draw(); window.scrollTo(0, 0); openMyPath(true); };
        loadMyPath().then(go, go); return "leaving";   // no wifi: My Path's own page says so
    }
    const it = k === "item" ? S.items.find((x) => x.code === v && x.st !== "done") : k === "step" && v ? ((S.path && S.path.steps) || []).find((x) => x.c === v) : null;
    if (it && !DEMO) { if (k === "item") openIt(it); else openStep(it); return "leaving"; }
    S.view = k === "view" ? v : k === "step" ? "path" : "work"; S.hallAt = S.view; if (S.view === "work") S.tab = "todo"; S.arcade.leave(); draw(); window.scrollTo(0, 0); if (S.view === "stats" && S.heroEl) Me.cheer(S.heroEl);
    const b = document.querySelector(".hb-hallback"); if (b) b.focus({ preventScroll: true }); setTimeout(() => celebrate("Nice playing"), 0); return "";   // a level-up card that waited while they walked
}
/** On My work, My path or My stats after coming from the hall: back to where they stood. */
function hallBack() {
    if (!S.hallAt || S.view === "arcade" || !S.ar || !S.arc || S.teach || !extrasOpen() || gwWait() || !arcade().canWalk()) return null;
    const b = btn("hb-hallback", null, () => { const at = S.hallAt; S.hallAt = ""; S.view = "arcade"; draw(); arcade().walk(at); }); b.append(svg("walk"), el("span", null, "Back to the hall")); return b;
}
/* ---------- My Path, the lighthouse and the islands (Dec 22, js/pathPage.js) ---------- */
/** Is there a My Path to walk? A class on the ACAP, and the teacher hasn't turned it off for the period. */
const canWalk = () => S.mp === true && !!blueprintFor(S.cls) && !gwWait();   // Dec 25: not while it waits for their game work
function walkCard(open) {
    const c = el("section", "hb-walk"), t = el("div", "hb-walkt"), lit = Object.values(arcade().path.lamps()).reduce((n, x) => n + x, 0), row = el("div", "hb-walkb");
    t.append(el("h2", null, "Walk your path"), el("p", null, lit ? "Your lighthouse is up and " + lit + (lit === 1 ? " lamp is" : " lamps are") + " lit. Every island is one skill for the ACAP." : "Your own lighthouse and a sea of islands. Every island is one skill for the ACAP, and you light it up."));
    const go = btn("pbtn go hb-walkgo", null, () => (extrasOpen() ? openMyPath(false, !S.mypath && !S.mpBusy && rides() ? cross("out") : null) : nudgeHours())), list = btn("pbtn ghost hb-walklist", "See it as a list", () => (extrasOpen() ? openMyPath(true) : nudgeHours()));
    go.append(svg(open ? "go" : "lock"), el("span", null, S.mpBusy ? "Opening…" : "Walk in")); go.disabled = list.disabled = !!S.mpBusy; if (!open) { go.classList.add("locked"); go.setAttribute("aria-disabled", "true"); list.setAttribute("aria-disabled", "true"); }
    row.append(go, list); t.append(row); if (S.mpMsg) { const m = el("p", "hb-walkmsg", S.mpMsg); m.setAttribute("role", "status"); t.append(m); }
    c.append(t); return c;
}
const pathCss = () => new Promise((ok, no) => { if (document.querySelector("link[data-mypath]")) { ok(); return; } const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/mypath.css?v=6"; l.dataset.mypath = "1"; l.onload = () => ok(); l.onerror = () => { l.remove(); no(new Error("css")); }; document.head.append(l); });
const loadMyPath = () => Promise.all([import("./pathPage.js?v=49"), pathCss()]);
/** flat: as a list. over: the ferry's crossing that is on (js/crossing.js): they come in on it. */
async function openMyPath(flat, over) {
    if (S.mypath || S.mpBusy || S.studio || S.store || !canWalk()) { if (over) over.end(); return; }
    const nm = S.nm, a = arcade(); S.mpBusy = true; S.mpMsg = ""; draw(); let m = null;
    try { [m] = await loadMyPath(); } catch (e) { m = null; }
    S.mpBusy = false; if (S.step !== "home" || S.nm !== nm || S.mypath || (over && S.view !== "path")) { if (over) over.end(); return; }
    if (!m) { if (over) over.end(); S.mpMsg = "My Path didn't load. Check the wifi and try again."; draw(); return; }
    const y = window.scrollY; a.path.walk(true);
    S.mypath = m.makeMyPath({
        nm, per: S.per, cls: S.cls, sample: DEMO, flat, over, arrive: !!over, lk: savedLk, lamps: () => a.path.lamps(), add: (r) => a.path.add(r), flush: () => a.path.flush(),
        ferry: () => true,   // Dec 24: back to the town, or straight to the lobby while the town is closed
        async load() {
            if (DEMO) { const { samplePath } = await import("./pathSample.js?v=1"); return samplePath(S.cls, 0.55); }   // made-up page: nothing to fetch
            const sv = saved.get(); if (!sv) throw { message: "Sign in again." };
            const r = await call({ op: "mypath", s: sv.s }); if ((saved.get() || {}).s !== sv.s) throw { message: "Signed out." };
            return r;
        },
        left(why) {
            S.mypath = null; a.path.walk(false); if (why === "off") { S.mp = false; S.mpMsg = ""; }
            const town = S.ar === "all" && S.arc && !S.teach && extrasOpen() && arcade().canWalk();
            if (why === "ferry") {   // back over the water: onto the dock, or into the lobby while the Arcade (and the town with it) is closed or the 3D there doesn't run
                S.hallAt = ""; const over = cross("home"); if (!town) { over.land().then(() => { over.end(); if (S.step === "home") toLobby("", "", "ferry"); }); return; }
                S.view = "arcade"; draw(); intoTown("in:dock", over).then((yes) => { if (!yes && S.step === "home" && S.view === "arcade") toLobby("", "", "ferry"); }); return;
            }
            if (!why && S.hallAt && town) { const at = S.hallAt; S.hallAt = ""; S.view = "arcade"; draw(); arcade().walk(at); return; }   // they came from the dock, so that is where they come out. A level-up card waits until they leave the town
            if (why === "off" || !S.path) { toLobby(why === "off" ? "Your teacher closed My Path" : ""); return; }   // Dec 23: they came in through the lobby's door
            draw(); window.scrollTo(0, y); const b = document.querySelector(".hb-walkgo"); if (b) b.focus({ preventScroll: true });
            celebrate("Nice work out there");
        },
    });
    draw();
}
/* ---------- Fairwinds, the fair's island (Dec 24, QUEUE 387, js/fairPage.js). In at the zip line in town, out the same way or straight to the lobby. Nothing there saves ---------- */
const canFair = () => S.fr === true && (S.arc || S.ar === "fr") && !!S.ar && !S.teach && extrasOpen() && !gwWait();
/* ---------- one place at a time (Dec 26, QUEUE 400). S.ar: what their teacher picked for the class (functions-hub/lobby.js areaOf) ---------- */
const AREA = { arc: { t: "Arcade", the: "the Arcade", d: "Walk the hall and play any machine", view: "arcade" }, pk: { t: "Harbor Park", the: "the park", d: "Six courts and fields, and a stadium over each bridge", view: "park" }, fr: { t: "The fair", the: "the fair", d: "Go-karts, putt-putt, the midway and the rides", view: "fair" } };
/** The one place this class has, or "". */
const only = () => (!S.teach && AREA[S.ar] ? S.ar : "");
const homeName = () => (S.ar === "all" ? "Main lobby" : only() ? AREA[only()].t : "Home");
const canPark = () => S.pk !== false && (S.arc || S.ar === "pk") && !!S.ar && !S.teach && extrasOpen() && !gwWait();
/** Why a place is closed, or "". */
const placeShut = (k) => (!extrasOpen() ? hoursShort() : gwWait() ? GW_AFTER : (k === "arc" ? S.arc : k === "pk" ? canPark() : canFair()) ? "" : TEACHER);
/** The button out of a place: to their work when it is the only one they have, to the page of places otherwise. */
const wayOut = () => (only() ? { t: "My work", d: "My work, your assignments and tests" } : S.ar === "go" ? { t: "Places", d: "Back to the page of places" } : null);
const goOut = () => { if (!only()) { toLobby(); return; } const was = S.view; S.view = "work"; S.tab = "todo"; S.hallAt = ""; if (was === "arcade" || S.arcade) S.arcade.leave(); draw(); window.scrollTo(0, 0); setTimeout(() => celebrate("Nice playing"), 500); const b = document.querySelector(".hb-lobbyback"); if (b) b.focus({ preventScroll: true }); };
/** What the front page shows besides what the lobby does (js/hubFront.js). */
function frontWords() {
    if (S.ar === "all" || S.teach) return {}; const f = Me.meFacts(S.me), l = only() ? [only()] : S.ar === "go" ? ["arc", "pk", "fr"] : [];
    return { places: l.map((k) => ({ id: k, t: AREA[k].t, d: AREA[k].d, shut: placeShut(k) })), games: only() || !S.arc || !extrasOpen() || gwWait() ? null : arcade().tiles(), stats: f.played ? "Level " + f.lv + ", " + f.xp.toLocaleString() + " XP" : "" };
}
/** A game on the front page: straight into it, and out of it is back here (draw). */
function startGame(g) {
    const L = S.lob; if (!L || S.lobGo || S.gwGame || !S.arc || !extrasOpen() || gwWait()) return; S.gwGame = true; S.view = "arcade"; S.hallAt = "";
    if (!arcade().start(g)) { S.gwGame = false; S.view = "lobby"; L.note("That game didn't open", "Try it again, or pick another one."); draw(); return; } draw(); window.scrollTo(0, 0);
}
/** Into one of the places in 3D, by itself: only what that place needs is loaded. */
async function goPlace(k) {
    if (S.lobGo || !AREA[k] || placeShut(k)) return; const L = S.lob, nm = S.nm; S.lobGo = true; S.lob = null; const bye = L ? L.leaving("Opening " + AREA[k].the, k) : () => {};
    try {
        S.view = AREA[k].view; S.hallAt = ""; draw(); window.scrollTo(0, 0);
        if (k !== "arc") { await openSpot(k); return; }
        if (await ready3d(5e3)) { if (S.step === "home" && S.nm === nm && S.view === "arcade" && arcade().canWalk()) await arcade().walk(""); }   // no 3D here: the Arcade's own page has every game
    } finally { S.lobGo = false; bye(); if (S.step === "home" && S.view === "lobby" && !S.lob) draw(); }
}
/** A class with one place goes straight there from the front page, once nothing on it is waiting for them: this week's question, their game work, a word from their teacher about the class game. */
function toPlace() {
    const k = only(); clearTimeout(S.placeT); if (!k || Date.now() < (S.placeWait || 0) || S.step !== "home" || S.view !== "lobby" || S.lobGo || S.clsGame || S.joining || bringing || S.studio || S.store || S.art || placeShut(k) || !S.lob || S.lob.due) return;
    S.placeT = setTimeout(() => { if (only() === k && S.view === "lobby" && S.lob && !S.lob.due && !S.lobGo) goPlace(k); }, S.lobSaid ? 1800 : 0); S.lobSaid = false;   // long enough to read why they were moved
}
/** Their teacher picked something else for the class while the page was open. What they finished is kept; whoever is in a place that isn't open any more is taken where the class is now. */
function newArea() {
    if (S.teach || S.step !== "home") return; const k = only(), v = S.view, walking = !!(S.arcade && S.arcade.walking), game = !!(S.arcade && S.arcade.inGame());
    if (v === "path" && (!S.mp || k)) { pathDoor(); return; }   // the question they are on is theirs to finish first
    // the class game and the bell ringer go on; what they are in stays when it is open now, but a 3D place is made for how it was reached (its way out, the town behind it), so that one is opened again
    const stay = /^(lobby|work|stats|bell|path)$/.test(v) || S.clsGame || !!(S.arcade && S.arcade.together()) || (v === "ward" && !k && S.wd !== false) || (v === "arcade" && !walking && S.arc && (k !== "arc" || game)); if (stay) { draw(); return; }
    S.lobSaid = !!k; toLobby(k ? "Your teacher opened " + AREA[k].the : S.ar ? "Your teacher changed where you can go" : "Walking around is put away for now", k ? "You're going there now. What you finished is saved." : "What you finished is saved.");
}
/** Over a place that has no lobby round it: what the class is doing now, one tap away. */
function pill() {
    const g = S.lv && GO_WORDS[S.lv.k], on = S.step === "home" && !S.teach && (S.art || (S.ar && S.ar !== "all" && /^(arcade|fair|park)$/.test(S.view))) && !S.clsGame && !S.joining && !(S.arcade && S.arcade.together()), t = !on ? null : g && (extrasOpen() || S.lv.k !== "game") ? [g[1], "Join", () => { if (S.art) S.art.close(); goLive(); }] : bellNow() ? ["The bell ringer is ready", S.bl.done ? "Finish it" : "Start", () => { if (S.art) S.art.close(); openBell(); }] : null, k = t ? t[0] + t[1] : "";
    if (k === (S.pillK || "")) return; S.pillK = k; document.querySelectorAll(".hf-pill").forEach((x) => x.remove()); if (!t) return; const c = el("div", "hf-pill"); c.setAttribute("role", "status"); c.append(el("span", null, t[0]), btn(null, t[1], t[2])); document.body.append(c);
}
/** The picture and the words between the town and the island (js/crossing.js). */
const zipCard = (way, words) => makeCrossing({ way, by: "zip", words, calm: !rides() });
let fairLook = null;   // the fair's styles, asked for once: a second try waits for the same file, and never opens the fair without it
const fairCss = () => fairLook || (fairLook = new Promise((ok, no) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/fair.css?v=3"; l.dataset.fair = "1"; l.onload = () => ok(); l.onerror = () => { l.remove(); fairLook = null; no(new Error("css")); }; document.head.append(l); }));
/** Harbor Park, or the fair, by itself (js/parkPage.js, js/fairPage.js): straight in, with no ride. */
const openSpot = (k, at = "", town = false, flat = false) => { S.fairAt = AREA[k].view; return openFair(makeCrossing({ way: "out", by: "zip", words: "Opening " + AREA[k].the, pic: k === "pk" ? "park" : "fair", calm: true }), flat, town && k === "fr" ? "" : k, at || town ? { at } : undefined); };   // at: where in it they start; town: with the town to go back to (both from the harbor map)
/* ---------- the harbor map (Dec 27, QUEUE 414, js/harborMap.js): all of it from the sky, from the map table in the main lobby or from the front page of a class with quick travel. S.map: it is up. Nothing on it saves ---------- */
/** What is open to this student, for the map, or null: no map for a class with one place, or with none. */
function mapNow() {
    if (S.teach || S.step !== "home" || !/^(go|all)$/.test(S.ar)) return null; const h = extrasOpen() ? "" : hoursShort(), w = gwWait() ? GW_AFTER : "", g = gwNow();
    return { here: "lobby", home: S.ar === "go" ? { t: "Your page", d: "Your work, the week and every game." } : null, path: hasPath(), gs: g && !g.done && !h ? g.w.gs : [], shut: { arcade: placeShut("arc"), park: placeShut("pk"), fair: placeShut("fr"), ward: h || (S.wd === false ? TEACHER : w), path: h || (!S.mp ? TEACHER : S.path ? "" : w), art: artShut() } };
}
async function openMap() {
    if (S.map || S.mapBusy || !S.lob || S.lobGo || !mapNow()) return; const nm = S.nm; S.mapBusy = true; let m = null;
    try { m = await Promise.race([import("./harborMap.js?v=1").then((x) => x.mapCss().then(() => x)), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 12e3))]); } catch (e) { m = null; }
    S.mapBusy = false; if (S.map || S.step !== "home" || S.nm !== nm || S.view !== "lobby" || !S.lob || S.lobGo || S.art || S.studio || S.store || !mapNow()) return; if (!m) { S.lob.note("The map didn't open", "Check the wifi and try again."); return; }
    S.map = m.makeMap({ now: () => mapNow(), go: (id, at) => goSpot(id, at), left: () => shutMap() }); if (S.lob.still) S.lob.still(true);
}
function shutMap() { const m = S.map; S.map = null; if (m) m.close(); if (S.lob && S.lob.still) S.lob.still(false); }
/** To a place they tapped on the map. The lobby's card is up before the map goes, so nothing shows in between. */
function goSpot(id, spot) {
    const p = placeOf(id), at = landing(id, spot), go = S.ar === "go"; if (!S.lob || S.lobGo || !p) { shutMap(); return; }
    if (id === "art") { shutMap(); goDoor("art"); } else if (id === "ward") goDoor("ward"); else if (id === "path") goDoor("ferry"); else if (id === "arcade") { if (go) goPlace("arc"); else goDoor("arcade"); } else if (p.key === "park" || p.key === "fair") goOutThere(p.key === "park" ? "pk" : "fr", at);
    if (S.map) shutMap();
}
/** Harbor Park or the fair, at a place in it. With the whole town open the park is part of the town, so that is where they stand; where the town can't open, the park opens by itself. */
async function goOutThere(k, at) {
    if (S.lobGo || placeShut(k)) return; const L = S.lob, nm = S.nm, town = S.ar === "all", flat = !!(L && L.plain); S.lobGo = true; S.lob = null; const bye = L ? L.leaving("Opening " + AREA[k].the, AREA[k].view) : () => {};
    try {
        if (k === "pk" && town && !flat && at && (await ready3d(5e3)) && arcade().canWalk()) { if (S.step !== "home" || S.nm !== nm || S.view !== "lobby") return; S.view = "arcade"; S.hallAt = ""; draw(); window.scrollTo(0, 0); if (await intoTown("by:" + at)) return; }
        if (S.step !== "home" || S.nm !== nm || !/^(lobby|arcade)$/.test(S.view)) return; S.view = AREA[k].view; S.hallAt = ""; draw(); window.scrollTo(0, 0); await openSpot(k, at, town, town && flat);
    } finally { S.lobGo = false; bye(); if (S.step === "home" && S.view === "lobby" && !S.lob) draw(); }
}
async function openFair(over, flat, k = "", back) {   // flat: as the map and the list. k: "pk" or "fr" when it is open by itself, with no town to go back to. back: { at: the place they come back to, note } from Kart Country
    const park = k === "pk", can = park ? canPark : canFair, view = park ? "park" : "fair"; S.fairAt = view; S.fairK = k;
    if (S.fair || S.kart || S.fairBusy || S.studio || S.store || !can()) { over.end(); if (!S.fair && !S.fairBusy) fairDoor(); return; }
    const nm = S.nm; S.fairBusy = true; let m = null; try { [m] = await Promise.race([Promise.all([park ? import("./parkPage.js?v=7") : import("./fairPage.js?v=18"), fairCss()]), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 15e3))]); } catch (e) { m = null; }   // wifi that hangs says no after 15 seconds
    S.fairBusy = false; if (S.step !== "home" || S.nm !== nm || S.fair || S.view !== view) { over.end(); return; }
    if (!m) { over.end(); noGo(park ? "The park didn't open" : "The fair didn't open"); return; }
    if (!can()) { over.end(); fairDoor(); return; }   // it closed on the way
    S.fair = (park ? m.makeParkPage : m.makeFair)({ nm, per: S.per, cls: S.cls, sample: DEMO, over, arrive: !k && !back && rides(), at: back && back.at, note: back && back.note, home: k ? wayOut() : null, lk: savedLk, flat: !!flat, game: (place) => (!park && place === "kart" ? KARTS : (park ? arcade().yard : arcade().fair).game(place)), left(why) { S.fair = null; if (why === "zip") fairHome(); else goOut(); } }); draw();
}
/** It didn't load. With one place only, they would be sent straight back to try again and again: so it waits on the page until they tap it. */
function noGo(t) { S.view = "lobby"; S.placeWait = Date.now() + 60e3; draw(); if (S.lob) S.lob.note(t, "Check the wifi, then tap it to try again."); }
/** Back to town along the line, to the lobby when the town can't open. words: why, when it wasn't their idea. */
function fairHome(words) {
    const town = S.ar === "all" && S.arc && !S.teach && extrasOpen() && arcade().canWalk(), over = zipCard("home", words); S.hallAt = "";
    if (!town) { over.end(); toLobby(...(noTown() || [words || ""])); return; }
    S.view = "arcade"; draw(); intoTown("in:zip", over).then((yes) => { if (!yes && S.step === "home" && S.view === "arcade") toLobby(words || ""); });
}
/* Kart Country (Dec 26, js/kartPage.js): the land behind the fair, in at its kart track. The fair is put away while they drive (two worlds in 3D at once are too much for a Chromebook) and they come back to the same spot.
   It is closed whenever the fair is. The item boxes of its races ask what the class is learning (QUEUE 406): those answers count like any Arcade game's. Their kart, best times and stamps stay on this device, under their own name's key as the Arcade's are. */
const KARTS = { t: "Kart Country", d: "Race three tracks, or drive anywhere you like.", counts: "", state: "ready", play() { openKarts(); return true; } };
const kartKept = (nm) => { const k = "anchorboard-hub-kart:" + (DEMO ? "demo" : link) + ":" + nm; return { get() { try { return JSON.parse(localStorage.getItem(k) || "null") || {}; } catch (e) { return {}; } }, set(v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage off: it lasts as long as the page */ } } }; };
let kartLook = null; const kartCss = () => kartLook || (kartLook = new Promise((ok, no) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/kart.css?v=5"; l.onload = () => ok(); l.onerror = () => { l.remove(); kartLook = null; no(new Error("css")); }; document.head.append(l); }));
async function openKarts() {
    if (S.kart || S.fairBusy || !S.fair || !canFair()) return; const nm = S.nm, k = S.fairK, flat = S.fair.root.classList.contains("flat"), card = (words, pic) => makeCrossing({ way: "out", by: "zip", words, pic, calm: !rides() }), over = card("On the way to Kart Country", "karts"), back = (note) => openFair(card("Back to the fair", "fair"), flat, k, { at: "kart", note }); shutFair();
    S.fairBusy = true; let m = null; try { [m] = await Promise.race([Promise.all([import("./kartPage.js?v=5"), kartCss()]), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 15e3))]); } catch (e) { m = null; }
    S.fairBusy = false; if (S.step !== "home" || S.nm !== nm || S.fair || S.kart || S.view !== "fair") { over.end(); return; } if (!canFair()) { over.end(); fairDoor(); return; }
    if (!m) { back("Kart Country didn't open. Check the wifi and try again."); return; } const A = arcade(); S.kart = m.makeKart({ nm, sample: DEMO, over, lk: savedLk, store: kartKept(nm), ask: { get: () => A.kart.get(), add: (r) => A.kart.add(r) }, left() { S.kart = null; if (S.step === "home" && S.view === "fair") back(""); } });
}
function shutFair() { clearTimeout(S.fairT); if (S.kart) { const k = S.kart; S.kart = null; k.close(); } const p = S.fair; if (!p) return; if (S.arcade) { S.arcade.fair.shut(); S.arcade.yard.shut(); } S.fair = null; p.close(); }
/** Their page changed underneath (signed out, their code reset, the hours ended between stops): the room closes. */
function shutMyPath() { const p = S.mypath; if (!p) return; S.mypath = null; p.close(); if (S.arcade) S.arcade.path.walk(false); }
/** The hours ended while they were in it: the question they are on is theirs to finish first. */
function pathHours() { fairDoor(); if (!S.mypath || extrasOpen()) return; if (S.mypath.busy) { setTimeout(pathHours, 5e3); return; } const a = arcade(); shutMyPath(); a.path.flush(); toLobby("My Path is closed now", hoursShort() + " What you finished is saved."); }

/* ---------- the Arcade and level-up moments ---------- */
const seenKey = () => "anchorboard-hub-seen:" + (DEMO ? "demo" : link) + ":" + S.nm;
function arcade() {
    if (S.arcade && S.arcadeFor === S.nm) return S.arcade;
    if (S.arcade) S.arcade.stop();   // the one before was another student's
    S.arcadeFor = S.nm; const nm = S.nm;
    S.arcade = makeArcade({
        key: "anchorboard-hub-arcade:" + (DEMO ? "demo" : link) + ":" + S.nm, demo: DEMO, cls: /^c\d+$/.test(S.cls) ? S.lb : S.cls, nm: S.nm, teach: S.teach,
        me: () => S.me, lk: () => savedLk(),
        async save(runs, id, keepalive, fb) {   // fb: finished Fact Blitz runs (js/hubBlitz.js), sent with the same one save
            if (DEMO) return demoArcade(runs, fb);   // made-up page: nothing leaves this Chromebook
            const sv = saved.get(); if (!sv) throw { message: "Sign in again to save." };
            if (sv.nm && sv.nm !== nm) throw { message: "Someone else signed in on this Chromebook." };   // Dec 21: another tab: these rounds stay kept for the student who played them
            // dy: a try at today's Fact Blitz, only while it is still that day (a try kept from yesterday is not today's)
            return call({ op: "arcade", s: sv.s, runs, id, date: localDay(), blitz: (fb || []).map((x) => Object.assign({ set: x.set, id: x.id, lg: x.lg }, x.dy && (!x.dd || x.dd === localDay()) ? { dy: 1 } : {})) }, keepalive);
        },
        saved(r) { if (r && r.me) S.me = r.me; if (r && r.tk) gotTokens(r.tk); celebrate("Nice playing"); if (S.step === "home") draw(); },
        async board() {   // Dec 16: the leaderboards, read when the Arcade opens (op board; writes nothing)
            if (DEMO) { const { demoBoard } = await import("./hubDemo.js?v=11"); return demoBoard(S.me, localDay()); }
            const sv = saved.get(); if (!sv) throw { message: "Sign in again." };
            return call({ op: "board", s: sv.s, date: localDay() });   // their own day, for today's Fact Blitz
        },
        /* Dec 17 Start together: is a class game open on the board? (op game: by the link, no session, cached on the
           server, so it reads almost nothing). join: put my name in its lobby (op join, one small write). */
        async game(join) {
            if (DEMO) return demoGame(join);   // made-up page: a pretend lobby that starts a few seconds after Join
            // Dec 23: the lobby's own check (askLobby) already says whether a class game is open, so this one is only made once there is one
            if (!join && !S.teach && lobAt && Date.now() - lobAt < 27e3 && !(S.lv && S.lv.k === "game") && !S.arcade.together()) return { st: "none", now: Date.now() + (S.skew || 0) };
            if (!join) { const r = await call({ op: "game", k: link, nm: S.nm }); takeWd(r && r.wd); return r; }
            const sv = saved.get(); if (!sv) throw { message: "Sign in again." };
            return call({ op: "join", s: sv.s });
        },
        /* Dec 18: rooms students start themselves (js/hubRooms.js). room is the waiting check: by the link, no session,
           cached on the server like game. The rest need the session. */
        async room(op, d) {
            if (DEMO) return demoRoom(op, d || {});   // made-up page: a pretend classmate joins, plays and posts a score
            if (op === "room") return call({ op: "room", k: link, nm: S.nm, code: d.code });
            const sv = saved.get(); if (!sv) throw { message: "Sign in again." };
            return call(Object.assign({}, d, { op, s: sv.s }));
        },
        redraw: () => { if (S.step === "home") draw(); },
        gw: () => (S.teach ? null : S.gw), gwDone, topic, toWork: () => toLobby(),   // Dec 25: game work
        here: () => S.step === "home" && (S.view === "arcade" || S.view === "fair" || S.view === "park"),   // Dec 25: a game can be on the page now, so its game work bar can be too
        noPark: () => !!S.ar && !S.teach && !(S.pk !== false && (S.arc || S.ar === "pk")),   // Dec 24: Harbor Park is closed for this class. Dec 26: with no 3D its games are in the Arcade's list, and go with it
        noFair: () => !S.teach && !!S.ar && !canFair(),   // Dec 25: the fair's games close with the fair
        only: () => only() === "arc", noHall: () => !S.teach && !S.ar, home: () => (S.teach ? null : wayOut()),   // Dec 26
        toFair(go) { if (!canFair()) return false; if (go) { S.view = "fair"; S.hallAt = ""; const over = zipCard("out"); S.arcade.leave(); draw(); window.scrollTo(0, 0); openFair(over, true); } return true; },   // the way there for a computer with no 3D
        mine: { you: hallYou, open: hallOpen, over: () => !!(S.studio || S.store || S.art) && !S.fit },   // Dec 22: their own things in the 3D hall
        out: S.teach ? null : () => goOut(),   // Dec 23: out of the hall, into the main lobby
        news: () => celebrate("Nice playing"),   // Dec 22: back from the 3D hall, where a level-up card waits
        signedOut() { S.arcade = null; S.arcadeFor = ""; loadWork(); },   // Dec 22: their code was reset: the server says so again and the page goes back to the names
    });
    return S.arcade;
}
/** The sample page's pretend class game: open until you join, then the teacher starts it 4 seconds later (10-second count). */
let demoTg = 0;
function demoGame(join) {
    const t = Date.now(), q = new URLSearchParams(location.search);
    if (join && !demoTg) demoTg = t;
    const n = 14 + (demoTg ? 1 : 0), set = "mul";
    if (q.get("tg") === "wait" || !demoTg) return { st: "lobby", set, at: 0, n, in: !!demoTg, now: t };
    const at = demoTg + 4e3 + 10e3;
    return { st: t < demoTg + 4e3 ? "lobby" : t < at ? "count" : t < at + 60e3 ? "run" : "done", set, at: t < demoTg + 4e3 ? 0 : at, n, in: true, now: t };
}
/** The sample page's pretend room (Dec 18): a classmate joins your room 3 seconds after it opens (a group gets two);
    a code you join belongs to a pretend host who starts 5 seconds later. Pretend players post 18 and 24 right. */
let demoR = null;
function demoRoom(op, d) {
    const t = Date.now(), view = () => {
        const r = demoR; if (!r) return { st: "none", now: t }; const RUN = SOLO[r.set] ? SOLO[r.set].secs * 1000 : 60e3;
        if (r.mine) { const add = r.cap === 2 ? ["Jordan T."] : ["Jordan T.", "Riley M."]; r.nms = [S.nm].concat(add.filter((n, i) => t > r.o + 3e3 + i * 2e3)); }
        else if (!r.at && t > r.o + 5e3) r.at = t + 8e3;
        const st = !r.at ? "lobby" : t < r.at ? "count" : t < r.at + RUN ? "run" : t < r.at + RUN + 45e3 ? "done" : "none", go = Math.max(0, t - r.at) / RUN, lv = {};
        if (RUN > 60e3 && st === "run") r.nms.forEach((n, i) => { if (n !== S.nm) { const v = Math.floor(go * [430, 610][i % 2] / 6) * 6; lv[n] = [v, Math.min(600, v), 0, ""]; } });   // the pretend racers climb steadily
        if (st === "done" || (st === "run" && t > r.at + RUN - 2e3)) r.nms.forEach((n, i) => { if (n !== S.nm && r.sc[n] == null) r.sc[n] = (RUN > 60e3 ? [430, 610] : [18, 24])[i % 2]; });
        return { st, set: r.set, at: r.at, cap: r.cap, code: r.code, host: r.host, nms: r.nms.slice(), sc: st === "done" || st === "run" ? Object.assign({}, r.sc) : {}, in: true, me: !!r.mine, lv, now: t };
    };
    if (op === "rOpen") demoR = { mine: true, code: "4827", cap: d.cap, set: d.set, o: t, at: 0, host: S.nm, nms: [S.nm], sc: {} };
    else if (op === "rJoin") { if (d.code === "0000") return { bad: "That code isn't open in your class right now." }; demoR = { mine: false, code: d.code, cap: 6, set: "mul", o: t, at: 0, host: "Jordan T.", nms: ["Jordan T.", "Riley M.", S.nm], sc: {} }; }
    else if (op === "rStart" && demoR && demoR.mine && demoR.nms.length >= 2) demoR.at = t + 8e3;
    else if (op === "rScore" && demoR) demoR.sc[S.nm] = Math.max(0, +d.r || +d.v || 0);
    else if (op === "rLeave") { demoR = null; return { st: "none", now: t }; }
    return view();
}
/** The day on this Chromebook's own clock (today's Fact Blitz is picked by the school day, not by UTC). */
const localDay = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); };
/** The sample page's pretend save: the same XP rules as the server (functions-hub/core.js arcadeApply). */
function demoArcade(runs, fb) {
    const me = Object.assign({ xp: 0 }, S.me || {}), day = new Date().toISOString().slice(0, 10), ar = Object.assign({ d: "", dx: 0, g: {} }, me.ar || {});
    const fl = Object.assign({}, me.fl || {}); let fbRight = 0;
    (fb || []).forEach((x) => { const r = Object.assign({ b: 0, n: 0, h: [] }, fl[x.set]); r.b = Math.max(+r.b || 0, x.pm); r.n++; fl[x.set] = r; fbRight += x.r || 0;
        if (x.dy) { const f = me.fd && me.fd.d === localDay() && me.fd.s === x.set ? me.fd : { d: localDay(), s: x.set, n: 0, b: 0 }; me.fd = { d: f.d, s: f.s, n: f.n + 1, b: x.ok === 0 ? f.b : Math.max(f.b, x.pm) }; } });
    me.fl = fl;
    if (ar.d !== day) { ar.d = day; ar.dx = 0; ar.ds = 0; }
    let right = 0, factRight = 0; ar.g = Object.assign({}, ar.g);
    runs.forEach((x) => {
        const board = ["drop", "merge", "grid"].includes(x.g), g = Object.assign(board ? { b: 0, hi: 0, n: 0, r: 0, bt: 0 } : { b: 0, hi: 0, n: 0, r: 0 }, ar.g[x.g]);
        g.b = Math.max(g.b, x.st); g.hi = Math.max(g.hi, x.hi); g.n++; g.r += x.r; if (x.bt) g.bt = Math.max(g.bt || 0, x.bt); if (Array.isArray(x.q)) { const c = climbApply(me.cl, x.q, day); me.cl = c.cl; if (x.g === "climb") g.ft = (+g.ft || 0) + c.ft; if (x.g === "depth") g.ft = Math.max(+g.ft || 0, +x.ft || 0); } if (board) g.bt = Math.max(+g.bt || 0, +x.bt || 0); ar.g[x.g] = g; if (x.g === "path") me.mp = lampsAfter(cleanLamps(me.mp), x.q);
        if (board && !["golf", "bridge"].includes(x.p)) factRight += x.r; else right += x.r;   // Dec 18: a board practising facts earns 1 a right answer
    });
    const gw = S.gw && GW.addDone(me.gw, S.gw, runs, Date.now()); if (gw) me.gw = gw;   // Dec 25: game work
    const got = arcadeXp(right, fbRight + factRight, ar.dx, ar.ds || 0), xp = got.xp; ar.dx += got.full; ar.ds = (ar.ds || 0) + got.slow;
    return { ok: true, xp, me: Object.assign(me, { xp: (+me.xp || 0) + xp, ar }) };
}
/** Something new since they last looked (a level, a badge, a character piece): one card, once. */
function celebrate(kick) {
    if (!S.me || S.step !== "home" || S.studio || S.art || S.view === "fair" || S.view === "park" || (S.view === "lobby" && !S.teach && S.ag && S.seen !== S.ag.h) || (S.arcade && S.arcade.playing())) return;   // Dec 21: never over a game in play; it shows the next time
    const news = Cel.checkIn(seenKey(), S.me);
    if (!news) return;
    Cel.show({ kick, news, nm: S.nm, lk: savedLk(), onTry: dressOpen() ? () => { if (S.view === "lobby") { S.view = "ward"; draw(); } openStudio("char"); } : null, onClose: () => { if (S.heroEl) Me.cheer(S.heroEl); } });
}

function finishHome(wrap) {
    if (S.uid && S.cls) {
        const a = el("a", "hb-class"); a.href = "class.html?t=" + encodeURIComponent(S.uid) + "&c=" + encodeURIComponent(S.cls);
        const ic = el("span", "hb-classic"); ic.append(svg("book"));
        const t = el("span", "hb-classt"); t.append(el("b", null, "This week in class"), el("span", null, "Lessons, notes, videos, papers and practice"));
        a.append(ic, t, svg("go")); wrap.append(a);
    }
    wrap.append(el("p", "hb-foot", "Signed in on this Chromebook for 30 days. Tap Not you? at the top to sign out."));
    return wrap;
}
function itemCard(it) {
    const s = H.statusWords(it), due = H.dueWords(it.due), c = el("article", "hb-item t-" + it.type + " s-" + s.tone + (due.late && it.st !== "done" ? " late" : ""));
    const top = el("div", "hb-itop");
    top.append(el("span", "hb-chip", it.ty));
    if (due.text) top.append(el("span", "hb-due" + (due.late && it.st !== "done" ? " late" : due.soon ? " soon" : ""), due.text));
    c.append(top, el("h2", null, it.t));
    const row = el("div", "hb-irow"), st = el("span", "hb-st " + s.tone, s.text);
    row.append(st);
    if (s.bar != null) { const bar = el("span", "hb-bar"), fill = el("i"); fill.style.width = Math.round(s.bar * 100) + "%"; bar.append(fill); row.append(bar); }
    c.append(row);
    if (H.needsBoardCode(it)) { const n = el("p", "hb-note"); n.append(svg("board"), el("span", null, "You'll type the code from the board to start.")); c.append(n); }
    const go = btn("pbtn " + (s.tone === "done" && !s.fix ? "ghost" : "go") + " hb-open", s.btn, () => openIt(s.fix ? { code: it.fx } : it, go));   // Dec 17: Start corrections opens the corrections; go shows "Sample only" in the preview
    c.append(go);
    return c;
}
/** A path step opens its practice like any assignment (once the step's practice is made, it carries its code). */
function openStep(st) {
    if (st && st.c) return openIt({ code: st.c });
    if (DEMO) { const b = document.querySelector(".hp-go"); if (b) { b.textContent = "Sample only"; b.disabled = true; } }
}
function openIt(it, b) {
    if (DEMO) { if (b) { b.textContent = "Sample only"; b.disabled = true; } return; }   // sample page: nothing to open
    // do.html's one-tap start (Dec 11): it remembers the last name picked on this Chromebook
    try { localStorage.setItem("anchorboard-do-me", JSON.stringify({ per: S.per, nm: S.nm.slice(0, 24) })); } catch (e) { /* ok: they pick their name there */ }
    location.href = "do.html?c=" + encodeURIComponent(it.code);
}

/* ---------- loading ---------- */
async function loadNames() {
    const r = await call({ op: "names", k: link });
    S.names = r.names || []; S.per = r.per; S.cls = r.cls; S.lb = r.lb || ""; S.uid = r.uid;
}
async function loadWork(shown) {
    if (DEMO) { draw(); return; }   // made-up page: nothing to fetch
    const sv = saved.get(); if (!sv) { S.step = "names"; draw(); return; }
    if (shown) { const b = document.querySelector(".hb-sync"); if (b) b.classList.add("spin"); }
    try {
        const r = await call({ op: "work", s: sv.s, date: localDay() }); if ((saved.get() || {}).s !== sv.s) return;   // they tapped Not you? meanwhile: a late answer doesn't bring their page back
        if (+r.now) S.skew = +r.now - Date.now();
        const b0 = r.nm === S.nm ? S.bl : null, bl = r.bl || null; if (S.view !== "bell") S.bl = b0 && bl && b0.n === bl.n && b0.done > bl.done ? b0 : bl;   // a server that hasn't heard the last answer yet doesn't take it back
        const nm0 = S.nm, home0 = S.step === "home", a0 = S.ar, g0 = r.nm === S.nm && r.per === S.per && S.me && S.me.gw; if (g0 && r.me && (!r.me.gw || (r.me.gw.id === g0.id && r.me.gw.r < g0.r))) r.me.gw = g0;   // nor does it take back a right answer
        if (r.nm !== S.nm) { hush(); S.hallAt = ""; if (S.view === "fair" || S.view === "park") { shutFair(); S.view = "lobby"; } }   // another student signed in from a second tab: no way back to a hall they were never in
        Object.assign(S, { step: "home", teach: r.t === 1, nm: r.nm, per: r.per, cls: r.cls, lb: r.lb || "", uid: r.uid, items: r.items || [], me: r.me || null, path: r.path || null, ar: typeof r.ar === "string" ? r.ar : "", arc: r.arc !== false, mp: r.mp === true, at: Date.now(), err: "", hrs: r.hrs || null, wd: r.wd !== false, pk: r.pk !== false, fr: r.fr === true, frWas: r.fr === true || (r.nm === S.nm && !!S.frWas), ag: r.ag || null, seen: r.seen || "", lv: r.lv || null, today: localDay() }); if (r.nm !== nm0) S.gwGame = false; S.gv = r.gv || ""; takeGw(r.gw); if (nm0 === r.nm && home0 && S.ar !== a0) newArea();
        hoursTimer(); if (!S.teach && Date.now() - lobAt > 15e3) askLobby();
        dressShut(); fairDoor(); if (!extrasOpen()) pathHours();   // the window just closed, or their teacher closed the Wardrobe
        setStyle(r.style);
        if (r.tk) gotTokens(r.tk);
        setTimeout(() => celebrate("While you were away"), 400);
        // rounds kept from a page that closed before they were sent (Dec 21: on a fresh page too; before, they waited until
        // the student opened the Arcade again and left it)
        if ((S.arc || canWalk() || S.gw) && !S.teach && extrasOpen() && !S.mypath && S.view !== "arcade" && !(S.arcade && S.arcade.inGame())) arcade().retry();
    } catch (e) {
        if ((saved.get() || {}).s !== sv.s) return;
        if (e.code === "unauthenticated") { hush(); S.hallAt = ""; S.view = "lobby"; S.ag = null; S.bl = null; S.seen = ""; S.clsGame = S.gwGame = false; S.gw = null; saved.drop(); if (S.art) S.art.close(); if (S.studio) S.studio.close(false, true); if (S.store) S.store.close(); if (S.heroEl && S.heroEl._c3) S.heroEl._c3.stop(); S.heroEl = null; setStyle(null); S.msg = e.message; try { await loadNames(); S.step = "names"; } catch (x) { S.step = "err"; S.err = x.message; } }
        else if (S.step !== "home") { S.step = "err"; S.err = e.message; }
    }
    draw();
}
async function signOut() {
    if (DEMO) return;
    const arc = S.arcade; if (arc) { try { await arc.leave(); } catch (e) { /* kept in this browser; sent next time they sign in here */ } arc.stop(); }   // Dec 22: stop: or it sent the same round again beside the next sign-in's own Arcade
    const sv = saved.get(); saved.drop(); hush();
    if (S.studio) S.studio.close(false, true);
    C3.closeRoom(); if (S.heroEl && S.heroEl._c3) S.heroEl._c3.stop();
    Object.assign(S, { step: "load", teach: false, mode: "code", nm: "", items: [], msg: "", made: false, me: null, view: "lobby", ag: null, bl: null, blAsk: 0, seen: "", lv: null, clsGame: false, gw: null, gwGame: false, hallAt: "", heroEl: null, heroLk: null, pvLk: "", pvBack: false, arcade: null, arcadeFor: "", tk: null }); if (S.store) S.store.close(); setStyle(null); draw();
    if (sv) call({ op: "out", s: sv.s }).catch(() => {});
    try { await loadNames(); S.step = "names"; } catch (e) { S.step = "err"; S.err = e.message; }
    draw();
}
async function start() {
    if (DEMO) {
        const q = new URLSearchParams(location.search), { demoHub, demoBefore } = await import("./hubDemo.js?v=11");
        Object.assign(S, demoHub(), { step: "home", at: Date.now() }); if (q.has("off")) S.path = null;   // ?demo&off: a teacher who isn't sending steps
        if (q.has("wdoff")) S.wd = false;   // ?demo&wdoff: a teacher who closed the Wardrobe for this period
        if (q.has("parkoff")) S.pk = false;   // ?demo&parkoff: a teacher who closed Harbor Park for this period
        if (q.has("fair")) S.fr = S.frWas = true;   // ?demo&fair: a teacher who opened the fair's island for this period
        if (q.has("gamework")) {   // Dec 25: ?demo&gamework=8.16: game work on that standard; &games=pace,climb only those; &goal=10; &right=6 already right; &open: nothing waits for it; &at=4000: it is given after that
            const s = q.get("gamework") || "8.16", l = GW.gamesFor(s), w = { id: "demowork", s, gs: q.get("games") ? q.get("games").split(",") : l.made.concat(l.any), n: +q.get("goal") || 15, lk: !q.has("open"), at: 1 }, r = +q.get("right") || 0;
            if (r) S.me = Object.assign({}, S.me, { gw: { id: w.id, r, n: r + 2, g: "climb", at: 1 } }); if (q.has("at")) setTimeout(() => { takeGw(w); if (S.lob) S.lob.sync(); }, +q.get("at") || 0); else S.gw = GW.cleanWork(w);
        }
        { const A = { arcade: "arc", park: "pk", fair: "fr", travel: "go", town: "all" }, set = (v) => { const a = A[v] || "", one = /^(arc|pk|fr)$/.test(a); return { ar: a, d: { arc: one ? a === "arc" : true, mp: !one, wd: !one, pk: one ? a === "pk" : true, fr: one ? a === "fr" : true } }; }, a = set(q.get("area")); if (q.has("area")) Object.assign(S, { ar: a.ar }, a.ar && a.ar !== "all" ? Object.assign(a.d, { frWas: true }) : {});
            if (q.has("then")) setTimeout(() => takeLobby(Object.assign(set(q.get("then")), { lv: S.lv, b: null })), +q.get("in") || 6000); }   // Dec 26: ?demo&area=arcade, park, fair, travel or town: what the teacher picked for the class; &then=fair&in=6000: they pick that one 6 seconds later; &then=home: none of them
        if (q.has("walkoff")) S.mp = false;   // ?demo&walkoff: a teacher who turned My Path off for this period
        if (q.has("arcoff")) S.arc = false;   // ?demo&arcoff: a teacher who turned the Arcade off for this period
        // Dec 17: ?demo&closed (after school hours) and ?demo&noschool (a day off) show the extras locked
        if (q.has("closed")) S.hrs = { on: true, open: false, why: "after", s: "08:00", e: "15:30", until: 0 };
        if (q.has("noschool")) S.hrs = { on: true, open: false, why: "off", s: "08:00", e: "15:30", until: 0 };
        S.view = q.get("view") || "lobby"; S.today = S.ag ? S.ag.demoDay : ""; if (S.ag && q.has("seen")) S.seen = S.ag.h; if (q.has("noweek")) S.ag = null;   // ?demo&seen: the week's question answered; &noweek: nothing posted
        if (GO_WORDS[q.get("live")]) S.lv = { k: q.get("live"), t: "" };   // ?demo&live=notes, room, arena or game: something is open right now
        if (q.has("bell")) { const { demoBell } = await import("./hubDemo.js?v=11"), n = +q.get("bell") || 0; S.bl = demoBell({ op: "start", n }); if (q.has("up")) setTimeout(() => takeLobby({ bl: false, lv: S.lv }), +q.get("up") || 0); }   // ?demo&bell: there is one to start; &bell=2: two done; &up=4000: time's up after that
        if (q.has("shut")) { const t = q.get("shut"); setTimeout(() => takeLobby({ d: { arc: !/arcade|all/.test(t), mp: !/path|all/.test(t), wd: !/ward|all/.test(t), pk: !/park|all/.test(t), fr: S.fr === true && !/fair|all/.test(t) }, lv: S.lv, b: null }), +q.get("in") || 0); }   // ?demo&shut=arcade&in=4000: that door closes while they are here
        if (q.has("at") && mapNow()) { const [id, spot] = q.get("at").split(":"); setTimeout(() => { if (S.lob && !mapNow().shut[(placeOf(id) || {}).key]) goSpot(id, spot || ""); }, 60); }   // Dec 27: ?demo&area=town&seen&at=park:soccer or fair:kart: straight to a place on the harbor map (harbor.html's Go there)
        if (PREVIEW) {   // one strip at the top; the rest is the student's page as it is
            const pv = el("div", "hb-pv"); pv.setAttribute("role", "note"); pv.append(svg("eye"), el("b", null, "Teacher preview: nothing saves."), el("span", null, "A made-up student, so you can open everything."));
            document.body.prepend(pv);
        }
        // ?demo&away: shows the "While you were away" card, as if the student last looked before their latest lock
        try { localStorage.setItem(seenKey(), JSON.stringify(q.has("away") ? Cel.snap(demoBefore()) : Cel.snap(S.me))); } catch (e) { /* ok */ }
        draw(); if (q.has("away")) setTimeout(() => celebrate("While you were away"), 400);
        return;
    }   // ?demo&off: a teacher who isn't sending steps
    if (!H.okLink(link)) { S.step = "bad"; draw(); return; }
    S.step = "load"; draw();
    if (saved.get()) { Hs.applyStyle(myStyle.get()); await loadWork(); return; }
    try { await loadNames(); S.step = "names"; } catch (e) { S.step = "err"; S.err = e.message; }
    draw();
}

document.addEventListener("keydown", (e) => {
    if (S.step !== "code" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); typeKey(e.key); }
    else if (e.key === "Backspace") { e.preventDefault(); typeKey("del"); }
    else if (e.key === "Enter" && S.mode === "teach") { e.preventDefault(); sendTeach(); }
});
// the page is going away (lid shut, tab closed, another app): send Arcade rounds now
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && S.arcade) S.arcade.leave(true); });
// coming back from an assignment: the list catches up (at most every 30 seconds)
document.addEventListener("visibilitychange", () => { if (!DEMO && document.visibilityState === "visible" && S.step === "home") { if (Date.now() - S.at > 30e3) loadWork(); if (Date.now() - lobAt > 8e3) askLobby(); } });
window.addEventListener("pageshow", (e) => { if (!DEMO && e.persisted && S.step === "home") loadWork(); });
window.addEventListener("hashchange", () => location.reload());
start();

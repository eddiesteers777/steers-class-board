/* ==========================================
   Anchor Board — Student hub, the Arcade (Dec 16 2026). Eddie: "maybe there is an arcade dashboard that are the math
   games" ... "without it cause to use a tone of saves for firebase". Picked: "Arcade + level-up".

   Two solo games that run on the student's own Chromebook (rules in js/arcadeCore.js): Slope Golf and Balance Bridge.
   Each finished round (or the holes done before they leave one) is kept in this browser. Everything kept is sent in one
   call when they leave the Arcade (another tab, the page hidden, Not you?), and since Dec 17 also within a minute of a
   finished round or run (at most one save a minute, so the leaderboards move while kids play): op arcade in functions-hub.
   Before Dec 17 that was about one to three saves per student a day, all on their own record (kids[their key].xp and .ar). Nothing is sent when it
   would change nothing (no right answers left to earn XP today and no new best). Right answers on the first try earn
   XP (5 each up to 60 a day, then 1 each; checked again by the server); XP opens character pieces. No coins, no clocks.

   Leaderboards (Dec 16, Eddie: one "for everyone" across the teacher's classes and one "for just that class period"):
   read when the Arcade opens (op board, writes nothing), then every 30 s while the board is on screen (Dec 17). Two kinds: Arcade XP this
   week (the daily cap keeps it fair; a new board every Monday) and each Fact Blitz set's best right per minute. Rows show
   the first name from the roster, the place, the score and (all classes) the period. The teacher can turn the
   all-classes board off on Students > Codes; a period with the Arcade off has no boards.

   Fact Blitz (Dec 16, Eddie: merge it into the Arcade, "store those inside of the Student Hub" so runs don't pile up on
   the assignments page): a third cabinet, js/hubBlitz.js. A finished one-minute run waits here with the rounds and goes
   in the same one save (blitz). The server scores it from its log and adds it to the student's Fact Blitz record (fl),
   the one the teacher's Fact Blitz page uses. 1 XP per right answer, before and after the 60. No assignment is made.

   Fact Blitz of the day (Dec 16, Eddie on a call): the set the teacher picked for this class on the week plan shows first
   in the lobby, with its goal and how many tries count. The leaderboard opens on Today (that set, best counted try today,
   this period, with All classes a tap away) and All-time is the other tab (total XP or a Fact Blitz set, with All classes
   and, when the teacher's classes are in more than one grade, each grade). A run of the day saves as soon as it ends,
   so it shows on today's board right away; other play still saves once, when they leave.

   Puzzle games (Dec 17, Eddie: "Solve to Earn a Move"; js/hubBoards.js): a wide cabinet under the others opens Block Drop,
   Number Merge and Safe Grid, played with Slope Golf, Balance Bridge or any Fact Blitz set. Every 12 questions become
   one round in the same waiting list ({ g: "drop"|"merge"|"grid", p: what they practised, ... }). A fact question earns
   1 XP (the Fact Blitz rate), a Slope Golf or Balance Bridge question 5. Dec 18 (Phase 3): they go in the same one save
   as every other round (functions-hub/core.js cleanRuns / arcadeApply), and the server keeps each board's best.

   The Arcade Hall (Dec 22, Eddie: "immersive ... students can walk around and select different games ... in first person (I
   don't want this to cause saves needed)"): Walk around, at the top of the lobby, opens a 3D hall over this page
   (js/hallPage.js, loaded only then, and only where the 3D character runs). Its machines open the same games, and this page
   stays underneath: the leaderboard reads, the class game and the one save are the same as without it. Tickets show the XP
   a game just earned (earned, from the same pendingXp).

   My Path (Dec 22, js/pathPage.js, opened by js/hub.js): a finished stop is one more round in the same waiting list ({ g: "path",
   q: [[standard, level, right], ...] }) and goes in the same one save. While a student is walking there nothing is sent
   until they bring their lights home or leave (or ten stops are waiting), so a whole visit is about one save.

   makeArcade(ctx) -> { view(), leave(keep), inGame(), pendingXp(), shut(), path: { walk(on), add(round) -> XP, lamps(), flush() } }
   Dec 18: ctx.room(op, data) turns on rooms students start themselves (js/hubRooms.js).
   Dec 22: ctx.mine { you(), open(what), over() }: the student's own things for the 3D hall (js/hub.js), already on the page; over(): the Store or
   Make it yours is open.
   ctx: { key (this browser's storage key), demo, cls, nm, me(), lk(), save(runs, id, keep, fb) -> { xp, me }, saved(r),
          redraw(), openChar(), board() -> { per, mine, all, fb } | { off }, per, news() (show a level-up that waited while they were in the hall) }
========================================== */
import * as A from "./arcadeCore.js?v=5";
import { topicOf } from "./findCore.js?v=2";
import * as Work from "./gameWork.js?v=7";   // Dec 25: game work, a standard their teacher gave the class and the games that count for it
import { gameBar } from "./gameWorkBar.js?v=1";   // Dec 25, step 2: how far along they are, over every game that counts
import * as Buddy from "./buddy.js?v=3";
import * as Cel from "./hubCelebrate.js?v=4";
import { meFacts } from "./hubMe.js?v=7";
import { makeBlitz, shortName, dailyWords } from "./hubBlitz.js?v=14";   // Dec 16: Fact Blitz as an Arcade game
import { cabCard, dressCabs, CABS } from "./cabCard.js?v=27";
import { makeBoards, boardArt, gameRate, slopeShown, slopeKeys } from "./hubBoards.js?v=26";
import { makeClimb } from "./hubClimb.js?v=36";   // Dec 22: The Climb, fresh questions on the class's standards
import { makeHunt } from "./hubHunt.js?v=33";   // Dec 22: Signal Finder (integers) and Spot the Slip (find the mistake)
import { makeDepth } from "./hubDepth.js?v=35";   // Dec 22: Depth Finder, prompts with many right answers
import { climbApply } from "./climbCore.js?v=3";
import { tableRoom } from "./tableCards.js?v=1";   // Dec 24: chess, checkers, four in a row, Crazy Eights
import { SOLO } from "./soloGames.js?v=53";   // Dec 23: class games played alone or raced (Crow's Nest)
import { makeSolo } from "./hubSolo.js?v=59";
import { cleanLamps, lampsAfter } from "./pathStop.js?v=2";   // Dec 22: My Path's lamps (its stops wait and save here with the rounds)
import * as C3 from "./char3d.js?v=4";   // Dec 22: is 3D running on this Chromebook? (the Arcade Hall)
import { makeRooms } from "./hubRooms.js?v=63";   // Dec 18: rooms students start themselves (1v1 or a group, their period)   // Dec 17: Block Drop, Number Merge, Safe Grid

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const NS = "http://www.w3.org/2000/svg";
const ICON = {
    duel: '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M2 20a5 5 0 0 1 10 0M12 20a5 5 0 0 1 10 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    pad: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 11v3M6 12.5h3M15.5 11.5h.01M18 13.5h.01"/>',
    back: '<path d="M20 12H5M11 5l-7 7 7 7"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    cloud: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>',
    on: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>',
    cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M10 17h4"/>',
    walk: '<path d="M4 21V5.5L14 3v18M4 21H2.5M14 21h7.5M14 6h5v15"/><path d="M10.8 11.6v1.6"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 7.8 4.2 9 8 12 8zM12 8s1.5-5 4.2-3.8S15 8 12 8z"/>',
};
const icon = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = ICON[k]; return s; };
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } } };
const today = () => new Date().toISOString().slice(0, 10);   // the server counts the day the same way (UTC)
/* Start together (Dec 17, Eddie: phase 4). The teacher opens a class game on the board's Class boss panel. Here a
   "Play with your class" card checks for it when the Arcade opens and every 20 seconds while the Arcade is on screen
   (op game: by the class link, no session, cached on the server, so it reads almost nothing). Join puts their first
   name in the lobby (op join, one small write). Then a waiting room checks every 3 seconds; when the teacher presses
   Start, every Chromebook counts down to the same second (the server's clock, not this one's) and the one-minute run
   starts together. The run saves the moment it ends, so the class's hits land on the boss together. */
const TG_POLL = 20e3, TG_WAIT = 3e3;
/* The rounds the server takes (functions-hub/core.js ARCADE.games; Dec 18: the board games too). Anything else in the
   waiting list (an old or broken entry) is never sent. */
const SENDS = ["golf", "bridge", "drop", "merge", "grid", "climb", "signal", "slip", "depth", "path", ...Object.keys(SOLO)];
const LOGGED = ["climb", "signal", "slip", "depth", "path", ...Object.keys(SOLO)];   // these keep a record by standard
const sendable = (r) => SENDS.includes(r.g);
/** A board round practising facts earns at the Fact Blitz rate (1 a right answer); every other round at 5. */
const factRound = (r) => !!r.p && !gameRate(r.p);

const minus = (n) => String(n).replace("-", "−");

const GAMES = [
    { g: "golf", t: "Slope Golf", tag: "Slope", d: "Aim with rise over run and sink the ball.", unit: "Hole" },
    { g: "bridge", t: "Balance Bridge", tag: "Equations", d: "Find the x that keeps both sides even, plank by plank.", unit: "Plank" },
];
const MACHINES = { climb: "The Climb", signal: "Signal Finder", slip: "Spot the Slip", drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid", golf: "Slope Golf", bridge: "Balance Bridge", blitz: "Fact Blitz", duel: "Play a classmate", ...Object.fromEntries(Object.entries(SOLO).map(([k, x]) => [k, x.t])) };   // the names on their signs
const ART = {
    blitz: '<svg viewBox="0 0 200 110" aria-hidden="true"><circle cx="150" cy="55" r="34" fill="none" stroke="rgba(185,211,238,.25)" stroke-width="8"/><path d="M150 21a34 34 0 0 1 32 45" fill="none" stroke="#F2B33D" stroke-width="8" stroke-linecap="round"/><path d="M150 55V33M150 55l12 8" stroke="#B9D3EE" stroke-width="4" stroke-linecap="round"/><rect x="14" y="22" width="88" height="32" rx="8" fill="#B9D3EE"/><text x="58" y="44" font-size="17" font-weight="800" text-anchor="middle" fill="#081B45" font-family="sans-serif">7 × 8</text><rect x="14" y="62" width="88" height="32" rx="8" fill="#F2B33D"/><text x="58" y="84" font-size="17" font-weight="800" text-anchor="middle" fill="#3A2A00" font-family="sans-serif">√81</text></svg>',
    golf: '<svg viewBox="0 0 200 110" aria-hidden="true"><defs><pattern id="arg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(185,211,238,.18)"/></pattern></defs><rect width="200" height="110" fill="url(#arg)"/><path d="M20 95 168 26" stroke="#F2B33D" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/><circle cx="20" cy="95" r="7" fill="#fff"/><path d="M168 30v-26l18 7-18 7" fill="#F2B33D" stroke="#F2B33D" stroke-width="2" stroke-linejoin="round"/><ellipse cx="168" cy="30" rx="10" ry="3.5" fill="#030a1c"/></svg>',
    bridge: '<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M10 84h70M120 84h70" stroke="#B9D3EE" stroke-width="5" stroke-linecap="round"/><path d="M80 84h40" stroke="#F2B33D" stroke-width="5" stroke-linecap="round" stroke-dasharray="8 4"/><path d="M100 70V36" stroke="#7FAEDD" stroke-width="3"/><path d="M92 72h16l-8-10z" fill="#7FAEDD"/><path d="M58 36h84" stroke="#B9D3EE" stroke-width="4" stroke-linecap="round"/><rect x="46" y="12" width="48" height="24" rx="6" fill="#F2B33D"/><text x="70" y="29" font-size="14" font-weight="800" text-anchor="middle" fill="#3A2A00" font-family="sans-serif">2x+3</text><rect x="112" y="12" width="36" height="24" rx="6" fill="#B9D3EE"/><text x="130" y="29" font-size="14" font-weight="800" text-anchor="middle" fill="#081B45" font-family="sans-serif">11</text><path d="M10 84v20M190 84v20" stroke="#7FAEDD" stroke-width="4"/></svg>',
};

export function makeArcade(ctx) {
    const PEND = ctx.key;
    let pend = cleanPend(ls.get(PEND)), state = "", G = null, busy = false, lastSave = 0, saveT = 0, over = false, walking = false;
    /* Dec 17 (Eddie: "why the leaderboard isn't updating fast"): XP used to save only when a student left the Arcade, so
       classmates' boards never saw it while they kept playing. Now a finished round or Fact Blitz run saves within a
       minute (SAVE_GAP), waiting for a moment between holes so nothing jumps while they answer. */
    const SAVE_GAP = 60e3;
    const midPlay = () => walking || (G && !G.over && !G.done) || blitz.active() || T.joined || boards.busy() || climb.busy() || signal.busy() || slip.busy() || depth.busy() || !!soloOn() || !!(rooms && rooms.busy());
    function saveSoon() {
        if (saveT || ctx.demo || over) return;
        saveT = setTimeout(function go() {
            if ((midPlay() && !(walking && keptRuns().length >= 10) && !(soloOn() && (gwPlay || aim(soloOn().id)))) || busy) { saveT = setTimeout(go, 4e3); return; }
            saveT = 0; if (waiting()) flush(false);
        }, Math.max(1500, lastSave + SAVE_GAP - Date.now()));
    }
    /** The class game being played alone or raced, if one is. */
    const soloOn = () => Object.values(solos).find((s) => s.active()) || null, stopSolo = () => Object.values(solos).forEach((s) => s.stop());
    function cleanPend(p) {
        const runsOf = (o) => (o && Array.isArray(o.runs) ? o.runs.filter((r) => r && typeof r === "object") : []).slice(-20);
        const fbOf = (o) => (o && Array.isArray(o.fb) ? o.fb : []).filter((x) => x && typeof x.set === "string" && Array.isArray(x.lg)).slice(-6);
        const now = { runs: runsOf(p), fb: fbOf(p), out: null }, o = p && p.out;
        if (o && typeof o.id === "string" && o.id) now.out = { id: o.id, runs: runsOf(o), fb: fbOf(o) };
        else if (p && typeof p.id === "string" && p.id) return { runs: [], fb: [], out: { id: p.id, runs: now.runs, fb: now.fb } };   // kept by the page before Dec 21: it had been sent once already
        return now;
    }
    /* Dec 21 (bug check): what is being sent is its own bundle (out: its id, rounds and runs, never added to). The server
       skips a bundle it already has, by its id. Before, a save whose answer never came back (lid shut, wifi drop) kept
       its id while new rounds joined it, so the server skipped the new rounds too and the page then cleared them. */
    const keptRuns = () => (pend.out ? pend.out.runs : []).concat(pend.runs), keptFb = () => (pend.out ? pend.out.fb : []).concat(pend.fb);
    const keep = () => ls.set(PEND, pend);

    /* ---------- what is saved, what is waiting ---------- */
    const ar = () => { const a = (ctx.me() || {}).ar; return a && typeof a === "object" ? a : { d: "", dx: 0, g: {} }; };
    const usedToday = () => { const a = ar(), on = a.d === today(); return { full: on ? +a.dx || 0 : 0, slow: on ? +a.ds || 0 : 0 }; };
    const dayLeft = () => Math.max(0, A.DAY_CAP - usedToday().full);   // full-rate XP left today (Dec 17: after it, 1 XP a right answer)
    /** XP for right answers on top of what is saved today (Dec 17: full rate up to 60, then 1 a right answer). */
    const xpFor = (gameRights, blitzRights) => { const u = usedToday(); return A.arcadeXp(gameRights, blitzRights, u.full, u.slow); };
    /** Dec 21: a set they know cold earns half (js/arcadeCore.js); today's Fact Blitz always earns full. */
    const cold = (set) => A.knowsCold(((ctx.me() || {}).fl || {})[set]);
    const gameRights = (runs) => runs.reduce((s, r) => s + (factRound(r) ? 0 : +r.r || 0), 0);
    const factRights = (runs) => runs.reduce((s, r) => s + (factRound(r) ? A.factXp(r.r, cold(r.p)) : 0), 0);
    const pendRights = () => [gameRights(keptRuns()), keptFb().reduce((s, r) => s + A.factXp(r.r, !r.dy && cold(r.set)), 0) + factRights(keptRuns())];
    function pendingXp() { const [g, b] = pendRights(); return xpFor(g, b).xp; }
    /** Full-rate XP still left today once what is waiting saves. */
    const fullLeft = () => { const [g, b] = pendRights(); return Math.max(0, dayLeft() - xpFor(g, b).full); };
    const waiting = () => keptRuns().length + keptFb().length;
    function best(g) {
        const s = (ar().g || {})[g] || {}, out = { b: +s.b || 0, hi: +s.hi || 0, n: +s.n || 0, bt: +s.bt || 0 };
        keptRuns().filter((r) => r.g === g).forEach((r) => { out.b = Math.max(out.b, r.st); out.hi = Math.max(out.hi, r.hi); out.bt = Math.max(out.bt, +r.bt || 0); out.n++; });
        return out;
    }
    /** Would sending what the server takes change anything? (XP still to earn today, or a new best.) */
    const worthSaving = () => {
        if (keptFb().length) return true;
        const runs = keptRuns().filter(sendable); if (!runs.length) return false;
        if (runs.some((r) => LOGGED.includes(r.g) || Array.isArray(r.q))) return true;   // Dec 22: results by standard, with or without XP
        const u = usedToday(), xp = A.arcadeXp(gameRights(runs), factRights(runs), u.full, u.slow).xp;
        return xp > 0 || SENDS.some((g) => { const s = (ar().g || {})[g] || {}; return runs.some((r) => r.g === g && (r.st > (+s.b || 0) || r.hi > (+s.hi || 0) || (+r.bt || 0) > (+s.bt || 0))); });
    };

    /** Sends everything kept, once. keep: the page is closing (fetch keepalive; the answer may never come). */
    async function flush(keepalive) {
        if (over || busy || !(keptFb().length || keptRuns().some(sendable))) return;
        if (!worthSaving()) { pend = { runs: [], fb: [], out: null }; keep(); return; }   // nothing would change: no save
        if (!pend.out) { pend = { runs: [], fb: [], out: { id: Math.random().toString(36).slice(2, 12) + Date.now().toString(36), runs: pend.runs.filter(sendable), fb: pend.fb } }; keep(); }
        const { id, runs, fb } = pend.out;
        busy = true; state = "saving"; if (!keepalive) ctx.redraw();
        try {
            const r = await ctx.save(runs, id, !!keepalive, fb);
            if (over) { busy = false; return; }   // they signed out meanwhile: this answer isn't for whoever is here now (the rounds stay kept, and the server counts a batch once)
            pend.out = null; keep();
            const dd = B.data && B.data.daily;   // the tries just saved count now, before the board reads again
            if (dd) fb.forEach((x) => { if (x.dy && x.dd === dd.date && x.set === dd.set && (!dd.tries || dd.n < dd.tries)) { dd.n = (+dd.n || 0) + 1; if (x.ok !== 0) dd.b = Math.max(+dd.b || 0, x.pm); } });
            state = "saved"; busy = false; lastSave = Date.now();
            B.at = 0;   // their new XP: the board reads again next time the lobby shows
            ctx.saved(r);
            if (waiting()) { state = ""; if (keepalive) flush(true); else saveSoon(); }   // rounds finished while that one was on its way
        } catch (e) {
            busy = false; if (over) return; state = "fail"; const code = (e && e.code) || "";
            /* Dec 22: two answers that asking again can't change. Signed out (the teacher reset the code): back to the
               names, with the rounds kept here. Closed (school hours, or the Arcade is off): kept until next time. */
            if (code === "unauthenticated" && !keepalive && ctx.signedOut) { over = true; api.leave(); api.stop(); ctx.signedOut(); return; }
            if (code === "failed-precondition") { state = "held"; lastSave = Date.now(); if (!keepalive) ctx.redraw(); return; }
            if (e && e.code === "invalid-argument") { pend.out = null; keep(); }   // the server can never take this one: don't let it block the next rounds
            lastSave = Date.now(); if (!keepalive) { ctx.redraw(); saveSoon(); }   // tries again in a minute
        }
    }
    const blitz = makeBlitz({ me: ctx.me, lk: ctx.lk, redraw: () => ctx.redraw(), memKey: ctx.key + ":mem", cold,
        xpFor: (r, set, dy) => { const [g, b] = pendRights(); return xpFor(g, b + A.factXp(r, !dy && cold(set))).xp - xpFor(g, b).xp; }, pending: () => keptFb(),
        add(run) { paid(() => { pend.fb.push(run); if (pend.fb.length > 6) pend.fb = pend.fb.slice(-6); }); keep(); state = ""; saveSoon(); },
        daily, dailyDone: () => flush(false) });
    /* Dec 17: the board games. A round of 12 questions goes in the same waiting list as Slope Golf's rounds. */
    const boards = makeBoards({ key: ctx.key, cls: ctx.cls, lk: ctx.lk, redraw: () => ctx.redraw(), add: addRun, best: (m) => best(m),
        xpFor: (gr, fr, p) => { const [g, b] = pendRights(); return xpFor(g + gr, b + A.factXp(fr, cold(p))).xp - xpFor(g, b).xp; },
        classic: (p) => { if (p === "golf" || p === "bridge") startGame(p); else blitz.open(p); },
        /* Dec 25 (QUEUE 391): a board in their game work asks the standard their teacher gave */
        aim: (m) => (aim(m) ? { s: gwWork().s, n: gwWork().n, need: gwNeed(m) } : null), on: (m, s) => { asks = { id: m, s }; bar(); }, tick: (run) => { live = run.n ? run : null; bar(); }, cl: () => climbNow().cl, home: (m) => (gwPlay === m ? "my games" : fromHome === m ? "the hub" : "") });
    /* Dec 22: The Climb. Its record by standard (cl) and height (ar.g.climb.ft) come from the server; climbs still waiting to save are added on. */
    const climbNow = () => keptRuns().filter((r) => Array.isArray(r.q)).reduce((t, r) => { const x = climbApply(t.cl, r.q, today()); return { cl: x.cl, ft: t.ft + (r.g === "climb" ? x.ft : 0) }; }, { cl: (ctx.me() || {}).cl || {}, ft: +((ar().g || {}).climb || {}).ft || 0 });
    const stdCtx = { key: ctx.key, lk: ctx.lk, noPark: ctx.noPark, noFair: ctx.noFair, redraw: () => ctx.redraw(), add: addRun, cl: () => climbNow().cl, ft: () => climbNow().ft, stds: () => (B.data && !B.data.off ? B.data.climb : null),
        /* Depth Finder (Dec 22, round 2): their best on each standard, dives waiting to save included, and the dive their teacher gave the class ({ std, done }: a full one since then). */
        dives: () => { const by = {}, had = ((ar().g || {}).depth || {}).by || {}; Object.keys(had).forEach((s) => { by[s] = +had[s].ft || 0; }); keptRuns().forEach((r) => { if (r.g === "depth" && r.std) by[r.std] = Math.max(by[r.std] || 0, +r.ft || 0); }); return by; },
        given: () => { const g = B.data && !B.data.off ? B.data.dive : null; if (!g || !g.s) return null; const b = (((ar().g || {}).depth || {}).by || {})[g.s]; return { std: g.s, done: !!(b && b.d && b.d >= new Date(+g.at || 0).toISOString().slice(0, 10)) || keptRuns().some((r) => r.g === "depth" && r.std === g.s && r.n >= 7) }; },
        xpFor: (r) => { const [g, b] = pendRights(); return xpFor(g + r, b).xp - xpFor(g, b).xp; } };
    /* Game work (Dec 25, QUEUE 391): the standard their teacher gave the class. While it is on and they haven't finished, each game in it asks only that standard, hands in five answers at a
       time (not ten), saves while it is being played, and opens even if its door or its place is closed. Races keep the usual mix, so everyone in one is asked the same kind of thing. */
    let fromHome = "";   // Dec 26: the game they opened from the hub's front page: out of it is back there
    let gwPlay = "";   // the game they opened from the game work card: it stays on the standard until they leave it, finished or not
    const heard = (id) => { const a = ar(); return a.lb === id || (Array.isArray(a.ls) && a.ls.includes(id)); };   // did the server get this bundle? A lid shut mid-save leaves it here too, and its answers are in the count already
    const gwWork = () => (ctx.gw ? ctx.gw() : null), gwNow = () => { const w = gwWork(); if (!w) return null; const had = Work.cleanDone((ctx.me() || {}).gw, w), t = Work.tally(w, (pend.out && !heard(pend.out.id) ? pend.out.runs : []).concat(pend.runs)), r = had.r + t.r; return { w, r, n: had.n + t.n, done: Work.isDone(w, r) }; };
    const onIt = (id, w) => w.gs.includes(id) || (gwPlay === id && Work.fits(id, w.s));   // one their teacher just unticked still counts until they leave it
    /** The games that count for this student right now: none once they have finished, or outside school hours. */
    const counting = () => { const x = gwNow(); return x && !x.done && !(ctx.closed && ctx.closed()) ? { gs: x.w.gs, r: x.r, n: x.w.n } : null; }, rightSoFar = (c) => c.r + " of " + c.n + " right";
    const gwNeed = (id) => { const x = gwNow(); return aim(id) && !x.done ? x.w.n - x.r : 0; };   // right answers still to go
    const aim = (id) => { const x = gwNow(); return !!x && onIt(id, x.w) && (!x.done || gwPlay === id); };
    /* The bar over a game that counts (js/gameWorkBar.js). live: the answers in the game on now that it hasn't handed in yet. They show on the bar and count nowhere else until they are handed in. */
    let live = null; const nowOn = () => (climb.active() ? "climb" : slip.active() ? "slip" : depth.active() ? "depth" : boards.playing() || (G && G.g) || (soloOn() || {}).id || "");
    /* asks: { id, s }, the standard the round that is on really asks ("" for the usual mix), noted when its questions are picked. The bar never names another one: their teacher can change the standard while a game is on, and a game played again after they finish is back to the mix. */
    let asks = null;
    function bar() {
        const id = nowOn(); if (asks && asks.id !== id) asks = null;
        const x = over || (ctx.here && !ctx.here()) ? null : gwNow(), s = id && solos[id]; if (!id || !x || !onIt(id, x.w) || (asks ? asks.s !== x.w.s : !aim(id)) || (s && s.racing())) { live = null; gameBar(null); return; } if (live && live.g !== id) live = null;
        const r = x.r + (live ? Work.tally(x.w, [Object.assign({}, live, { w: x.w.id })]).r : 0); gameBar({ s: x.w.s, t: ctx.topic ? ctx.topic(x.w.s) : "", r, n: x.w.n, save: !x.done });
    }
    const aimCtx = (id) => Object.assign({}, stdCtx, { tick: (run) => { live = run; bar(); }, mix: stdCtx.stds, stds: (start, only) => { const on = aim(id); if (start) { asks = { id, s: only || (on ? gwWork().s : "") }; bar(); } return on ? { now: [gwWork().s], old: [] } : stdCtx.stds(); }, given: () => (id === "depth" && aim(id) ? { std: gwWork().s, done: false } : stdCtx.given()),
        noPark: () => !aim(id) && !!(ctx.noPark && ctx.noPark()), noFair: () => !aim(id) && !!(ctx.noFair && ctx.noFair()), one: () => !!aim(id), hand: () => (aim(id) ? 5 : 10), need: () => gwNeed(id), home: () => (gwPlay === id ? "my games" : fromHome === id ? "the hub" : SOLO[id] && SOLO[id].fair && !atFair ? "the Arcade" : atFair === "park" ? "the park" : "") });
    const climb = makeClimb(aimCtx("climb")), signal = makeHunt(Object.assign({}, stdCtx, { home: () => (fromHome === "signal" ? "the hub" : "") }), "signal"), slip = makeHunt(aimCtx("slip"), "slip"), depth = makeDepth(aimCtx("depth"));
    const solos = Object.fromEntries(Object.keys(SOLO).map((id) => [id, makeSolo(Object.assign({ nm: ctx.nm }, aimCtx(id)), id)]));
    /* Dec 18: rooms students start themselves (js/hubRooms.js); only where the page can reach the server's room calls */
    const rooms = typeof ctx.room === "function" ? makeRooms({ call: ctx.room, blitz, solos, nm: ctx.nm, lk: ctx.lk, redraw: () => ctx.redraw(), el, btn, icon }) : null;
    /** Today's pick (from the leaderboard read) and how many counted tries are left, the ones waiting to save included. */
    function daily() {
        const d = B.data && B.data.daily; if (!d || !d.set) return null;
        const used = (+d.n || 0) + keptFb().filter((r) => r.dy && r.dd === d.date && r.set === d.set).length;
        return { set: d.set, goal: +d.goal || 0, tries: +d.tries || 0, date: d.date, b: +d.b || 0, left: d.tries ? Math.max(0, d.tries - used) : 99 };
    }
    /* ---------- Start together ---------- */
    const T = { st: "", set: "", at: 0, n: 0, in: false, joined: false, busy: false, msg: "", off: 0, chk: 0, timer: 0, armed: false };
    const tgOn = () => typeof ctx.game === "function";
    function tgTake(r, t0) {
        if (!r) return;
        const t1 = Date.now();
        T.off = (+r.now || t1) - (t0 + t1) / 2;   // the server's clock minus this one's, half the trip counted
        T.st = r.st || "none"; T.set = r.set || ""; T.at = +r.at || 0; T.n = +r.n || 0; T.in = !!r.in; T.tch = typeof r.tch === "string" ? r.tch : "";
    }
    async function tgCheck(join) {
        if (!tgOn() || T.busy || over) return;
        T.busy = true; T.join = !!join; T.chk = Date.now(); const was = T.st + T.at + T.n + T.in, t0 = Date.now();
        try { tgTake(await ctx.game(!!join), t0); if (join) T.msg = T.in ? "" : T.st === "none" ? "Your teacher hasn't opened a class game yet." : "That class game is full or already going."; }
        catch (e) { if (join) T.msg = (e && e.message) || "That didn't go through. Try again."; }
        T.busy = false; if (over) return;
        if (join && T.in) T.joined = true;
        if (T.joined || T.armed) tgFollow();
        if (join || was !== T.st + T.at + T.n + T.in) ctx.redraw();
        tgSchedule();
    }
    /** After joining: start the run on the teacher's Start, or let them go if the teacher closes the game. */
    function tgFollow() {
        if (T.armed) {   // counting down already: only a Stop (the game closed) matters
            if (T.st === "none" || T.st === "lobby") { T.armed = false; if (blitz.cancel()) T.msg = "Your teacher stopped the class game."; }
            if (!blitz.waitingTg()) T.armed = false;
            return;
        }
        if (T.st === "none" || T.st === "done") { T.joined = false; T.msg = T.st === "none" ? "Your teacher closed the class game." : ""; return; }
        if (T.st === "run" && T.at && T.at <= Date.now() + T.off - 5e3) { T.joined = false; T.msg = "That class game started without this Chromebook. Join the next one."; return; }   // Dec 21: before, they sat on "Waiting for your teacher" for the whole minute
        if ((T.st === "count" || T.st === "run") && T.at && T.at > Date.now() + T.off - 5e3) {   // a run that started over 5 seconds ago is missed
            const dl = daily(), dy = !!(dl && dl.set === T.set && dl.left > 0);
            T.joined = false; T.armed = true; G = null;
            blitz.together(T.set, tgLocal(T.at), dy);
        }
    }
    /** Students in the class game: the teacher, when signed in to play (Dec 18), is counted apart. */
    const kids = () => Math.max(0, T.n - (T.tch ? 1 : 0));
    /** A time on the server's clock as this page's performance clock. */
    const tgLocal = (at) => performance.now() + (at - (Date.now() + T.off));
    function tgSchedule() {
        clearTimeout(T.timer); T.timer = 0;
        const fast = T.joined || T.armed, inLobby = !G && !blitz.active() && !boards.active() && !climb.active() && !signal.active() && !slip.active() && !depth.active() && !soloOn();
        if (over || !tgOn() || !(fast || inLobby)) return;
        T.timer = setTimeout(() => { if (document.visibilityState === "visible") tgCheck(false); else tgSchedule(); }, fast ? TG_WAIT : TG_POLL);
    }
    function tgCard() {
        const c = el("article", "ar-tg" + (T.st === "lobby" || T.st === "count" ? " open" : "")), t = el("div", "ar-tgt");
        const open = T.st === "lobby" || T.st === "count";
        t.append(el("span", "ar-tag", "Class game"), el("h3", null, open ? "Fact Blitz with your class: " + shortName(T.set) : "Play with your class"),
            el("p", null, open ? kids() + (kids() === 1 ? " student has" : " students have") + " joined. Everyone starts at the same time, and every right answer hits the class boss." : "When your teacher opens a class game on the board, join here and start together."));
        if (open && T.tch && !ctx.teach) t.append(el("p", "ar-tgtch", T.tch + " is playing too."));   // Dec 18: Teacher sign-in
        if (T.msg) t.append(el("p", "ar-tgmsg", T.msg));
        const f = el("div", "ar-todayf"), b = btn("ar-play" + (open ? " ar-join" : ""), null, () => tgCheck(true));
        b.append(icon("users"), el("span", null, T.busy ? "Joining…" : "Join")); b.disabled = T.busy;
        f.append(b); c.append(t, f); return c;
    }
    function tgWaitView() {
        const box = el("section", "ar-tgwait"), card = el("div", "ar-tgcard");
        const ch = el("div", "ar-tgbuddy"); ch.innerHTML = Buddy.svg(ctx.lk(), { size: 140 });
        setTimeout(() => { if (ch.isConnected) Buddy.animate(ch, { move: "dance" }); }, 30);
        const counting = T.st === "count" && T.at;
        card.append(ch, el("span", "ar-tag", "Class game"), el("h2", null, counting ? "Get ready!" : "You're in!"),
            el("p", "ar-tgset", shortName(T.set)),
            el("p", null, counting ? "Your teacher pressed Start." : "Waiting for your teacher to start. Keep this page open."),
            el("p", "ar-tgcount", kids() + (kids() === 1 ? " student" : " students") + " in the lobby" + (T.tch && !ctx.teach ? ", and " + T.tch : "")));
        const back = btn("pbtn ghost", "Leave", () => { T.joined = false; T.msg = ""; ctx.redraw(); tgSchedule(); });
        card.append(back); box.append(card); return box;
    }

    function addRun(run, race) {
        if (!run || !run.n) return; live = null; const was = gwNow(); if (was && !race && onIt(run.g, was.w)) run.w = was.w.id;   // Dec 25: marked for the game work that is on, when it is one of its games and not a race; the server counts the answers on its standard
        paid(() => { pend.runs.push(run); if (pend.runs.length > 20) pend.runs = pend.runs.slice(-20); }); keep(); state = ""; saveSoon(); bar();
        if (was && !was.done && gwNow().done) setTimeout(() => { if (over) return; flush(false); if (ctx.gwDone) ctx.gwDone(gwNow()); }, 0);   // that was the last one they needed: saved now, so their teacher sees it, and they are told
    }

    /* ---------- the Arcade Hall (Dec 22): a 3D way in, over this page. Nothing here saves or reads ---------- */
    const HALL_REST = "anchor-3d-hall", REST_MS = 3 * 864e5;   // this Chromebook was too slow for the hall: only this page for three days, then try again
    let hall = null, hallBusy = false, hallMsg = "", hallY = 0, earned = 0, asked3d = false, atFair = "";   // atFair: "fair" or "park", a game played from its place out there is on, so what it earns is told there
    /** XP a finished round is worth, kept for the hall's tickets (what the page shows as waiting, before and after). */
    function paid(add) { const was = pendingXp(); add(); if (hall || atFair) earned += Math.max(0, pendingXp() - was); }
    const resting = () => { const m = ls.get(HALL_REST); return typeof m === "number" && Date.now() - m < REST_MS; }, hallOk = () => { if (C3.is3d()) return !resting(); if (!asked3d) { asked3d = true; C3.onReady(() => { if (!over && document.querySelector(".ar-lobby")) ctx.redraw(); }); } return false; };
    async function walkAround(at, ride) {   // at: the place to come back to (js/hub.js "Back to the hall"); ride: the ferry's crossing that is on meanwhile (js/crossing.js)
        if (hall || hallBusy) return; hallBusy = true; hallMsg = ""; ctx.redraw();
        try {
            const css = Promise.all(["css/hall.css?v=6", "css/cabplay.css?v=2"].map((href) => new Promise((ok, no) => { if (document.querySelector('link[data-hall="' + href + '"]')) { ok(); return; } const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; l.dataset.hall = href; l.onload = ok; l.onerror = () => { l.remove(); no(new Error("no styles")); }; document.head.append(l); })));   // the hall's looks, and the machine's round a game being played (js/cabPlay.js)
            const [m] = await Promise.all([import("./hallPage.js?v=56"), css]); hallBusy = false;
            if (over) return; ctx.redraw(); if (!document.querySelector(".ar-lobby") || document.querySelector(".hs-wrap, .cel")) return;   // they went somewhere else, or opened Make it yours or the Store, while it loaded
            hallY = window.scrollY; earned = 0; hall = m.makeHall(Object.assign({ at: typeof at === "string" ? at : "", over: ride }, hallCtx));
        } catch (e) { hallBusy = false; hallMsg = "The hall didn't load. Check the wifi and try again."; if (!over) ctx.redraw(); }
    }
    /** A game played from its place out in the fair or the park (at), as js/areaPage.js asks for it. */
    const gameOut = (s, at) => {
        if (!s) return null; if (!B.data) loadBoard(); const w = s.words(best(s.id));
        const c = counting(); return { t: s.def.t, d: s.def.d, counts: c && c.gs.includes(s.id) ? rightSoFar(c) : "", state: w ? "ready" : B.data ? "none" : B.err ? "err" : "wait", play(done) { if (!w || s.closed() || soloOn()) return false; atFair = at; earned = 0; s.open(() => { const xp = earned; atFair = ""; earned = 0; done(xp); }); return s.active(); } };
    };
    /** How each game opens, by its id. */
    const opener = (id) => ({ climb, depth, slip, signal }[id] || solos[id] || (id === "blitz" ? { open() { const dl = daily(); if (dl) blitz.open(dl.set, dl.left > 0); else blitz.open(); }, active: () => blitz.active() } : id === "golf" || id === "bridge" ? { open: () => startGame(id), active: () => !!G } : { open: () => boards.open(id), active: () => boards.active() }));
    const HALL_LEFT = { "": "", lost: "The 3D stopped on this Chromebook, so here's the page. Every game is here.", slow: "The hall runs slowly on this Chromebook, so it's put away for now. Every game is on this page.", load: "The hall didn't open on this Chromebook. Every game is on this page." };
    const pickNow = () => (daily() ? "blitz" : depth.words(deepest()) ? "depth" : /8|alg/i.test(String(ctx.cls || "")) ? "golf" : "bridge");
    /** Their deepest dive, one still waiting to save included. */
    const deepest = () => Math.max(+((ar().g || {}).depth || {}).ft || 0, ...keptRuns().filter((r) => r.g === "depth").map((r) => +r.ft || 0));
    const hallCtx = {
        nm: ctx.nm, get per() { return (B.data && B.data.per) || ctx.per || ""; }, pick: pickNow, counts: counting, depth: () => !!depth.words(deepest()), join: () => tgCheck(true),
        /** Phase 2: what stands in the hall besides the seven games, and what is this student's own (null: the teacher, who only has the Arcade). */
        gate: tgOn(), duel: !!rooms, you: () => (ctx.mine ? ctx.mine.you() : null), roomNote: () => (rooms ? rooms.note() : ""),
        /** Open what a place is for (js/hallWords.js). "leaving": the page itself is on its way to something else. */
        open(what, fit) { if (what[0] === "room") { rooms.open(what[1]); return ""; } return ctx.mine ? ctx.mine.open(what, fit) || "" : ""; },
        /** The scores are here, or won't be soon: which machines stand in the hall depends on what the class is learning. */
        async ready() { if (!ctx.board) return; for (let i = 0; i < 40 && !over && (B.busy || !(B.data || B.err)); i++) await new Promise((r) => setTimeout(r, 100)); },
        board: () => ({ d: ctx.board ? B.data : { off: true }, err: B.err }),
        waiting: () => (state === "held" ? "It's kept on this Chromebook and saves next time the hub is open." : state === "fail" ? "Not saved yet. It tries again in a minute." : waiting() && pendingXp() ? "It saves by itself." : ""),
        tg: () => { const open = T.st === "lobby" || T.st === "count"; return { open: open && !T.joined, t: "Fact Blitz with your class: " + shortName(T.set), n: kids() + (kids() === 1 ? " student has" : " students have") + " joined. Everyone starts together.", kids: kids(), msg: T.msg, busy: !!(T.busy && T.join), joined: T.joined || T.armed, soon: T.armed || (T.st === "count" && !!T.at) }; },
        /** The class games they can play alone (js/soloGames.js): each has a machine in the hall when the Arcade page has one. */
        solo: () => Object.values(solos).filter((s) => !s.def.fair && s.words(best(s.id))).map((s) => s.id),
        /** The games with no machine in the hall, for its Game list: the page's own cabinets, and their own Play. */
        more: () => [climb.card(false, best("climb")), ...newCabs()].filter(Boolean).map((c) => ({ id: c.dataset.cab, t: c.querySelector("h3").textContent, tag: c.querySelector(".ar-tag").textContent, go: () => c.querySelector(".ar-play").click() })).concat(((counting() || {}).gs || []).filter((id) => solos[id] && (solos[id].def.fair || (solos[id].def.park && ctx.noPark && ctx.noPark()))).map((id) => ({ id, t: solos[id].def.t, tag: solos[id].def.tag, go: () => solos[id].open() }))),   // Dec 25: Bank Shot is played at the fair and the park may be closed, but a game their teacher gave opens from anywhere
        /** The machine they are playing on (js/cabPlay.js), or null: Depth Finder is full screen (and so are the class games played alone), and the Store isn't a game. In the order pageNow looks. */
        /** Dec 26: the way out of the hall when it is open by itself, or null: out to the main lobby. */
        get home() { return ctx.home ? ctx.home() : null; },
        game() {
            if (ctx.mine && ctx.mine.over()) return null;
            const id = climb.active() ? "climb" : signal.active() ? "signal" : slip.active() ? "slip" : depth.active() || soloOn() ? "" : boards.active() ? boards.now() : blitz.active() ? (rooms && rooms.active() ? "duel" : "blitz") : rooms && rooms.active() ? "duel" : T.joined ? "blitz" : G ? G.g : "";
            return id ? { id, t: MACHINES[id], c: id === "duel" ? "#FF7FB0" : CABS[id][0] } : null;
        },
        /** What a machine says and opens. The words are the page's own. */
        facts(id) { const f = hallCtx.words(id), c = counting(); if (c && c.gs.includes(id) && f.go.length) f.facts.unshift(["Counts today", rightSoFar(c)]); return f; },   // Dec 25: game work
        words(id) {
            const g = GAMES.find((x) => x.g === id), b = best(id);
            if (g) return { tag: g.tag, d: g.d, facts: (aim(id) ? [["Asks", gwWork().s + ", your game work"]] : []).concat([["Your best", b.n ? b.b + " in a row" : "New"]]), go: [["Play", () => startGame(id)]] };
            if (id === "depth") { const w = depth.words(deepest()) || { tag: "", d: "", best: "", due: "" }; return { tag: w.tag, d: w.d, facts: (w.due ? [["From your teacher", w.due]] : []).concat([["Your deepest", w.best || "New"]]), go: [["Dive", () => depth.open()]] }; }   // Dec 22: The Climb had this machine
            if (id === "blitz") { const dl = daily(), can = dl && dl.left > 0; return { tag: "Facts", d: "One minute. How many facts can you get right?", facts: (dl ? [["Today's pick", shortName(dl.set)], ["Today", dl.b ? Math.round(dl.b * 10) / 10 + " a min" + (dl.goal && dl.b >= dl.goal ? ", goal met" : "") : dailyWords(dl)]] : []).concat([["Your best", blitzBest() || "New"]]), go: dl ? [[can ? "Play today's set" : "Practice today's set", () => blitz.open(dl.set, can)], ["Pick another set", () => blitz.open()]] : [["Play", () => blitz.open()]] }; }
            if (solos[id]) {
                const s = solos[id], w = s.words(best(id)), park = !!s.def.park; if (park && s.closed()) return { tag: "Harbor Park", d: "Your teacher closed Harbor Park for now. It opens again when they say.", facts: [], go: [] }; if (park && !w) return { tag: "Harbor Park", d: s.def.d + " It opens when your class gets to its math.", facts: [], go: [] };   // its stand is out there for every class (js/parkMap.js PLAY)
                return { tag: w ? w.tag : "", d: w ? w.d : "", facts: [["Your best", (w && w.best) || "New"]], go: [[s.def.table ? "Play the computer" : "Play", () => s.open()]].concat(rooms && s.def.race ? [[s.def.table ? "Play a classmate" : "Race a classmate", () => rooms.open("make", id)]] : []) };   // Dec 23
            }
            const w = boards.words(id); return { tag: "Puzzle", d: w.d, facts: [aim(id) ? ["Asks", gwWork().s + ", your game work"] : ["Practice with", w.p + ". You can change it."]].concat(w.yours ? [["Your board", w.yours]] : [], [["Your best", w.best || "New"]]), go: [[w.yours ? "Keep playing" : "Play", () => boards.open(id)]] };
        },
        left(why) {
            hall = null; earned = 0; hallMsg = HALL_LEFT[why] || ""; if (why === "slow") ls.set(HALL_REST, Date.now()); if (over) return; if (!why && ctx.out && !api.inGame()) { ctx.out(); return; }   // Dec 23: out of the hall is back in the main lobby
            ctx.redraw(); if (api.inGame()) return; window.scrollTo(0, hallY); const b = document.querySelector(".ar-walk"); if (b) b.focus({ preventScroll: true }); if (ctx.news) setTimeout(() => { if (!over && !api.inGame()) ctx.news(); }, 0);   // not over a game that is opening right now (the 3D stopped on the way in)
        },
    };
    const closeHall = () => { if (!hall) return; const h = hall; hall = null; earned = 0; h.close(); };

    /** Signal Finder and Spot the Slip: their cabinets, for a class they have something for. */
    const newCabs = () => [signal.card(best("signal")), slip.card(best("slip"))].filter(Boolean);
    /** Dec 23: class games played alone (js/soloGames.js), for a class with standards marked. */
    const soloCabs = () => Object.values(solos).filter((s) => !s.def.table && (!s.def.fair || !(ctx.noFair && ctx.noFair())) && !(s.def.park && ctx.only && ctx.only())).map((s) => s.card(best(s.id))).filter(Boolean);   // Dec 26: on the hub's own page the fair's game is in the list too; a class with only the Arcade has only its machines
    /** Dec 24: the board and card games, at a table of their own. */
    const tables = () => tableRoom(Object.values(solos).filter((s) => s.def.table).map((s) => ({ s, w: s.words(best(s.id)) })).filter((x) => x.w).map(({ s, w }) => ({ id: s.id, t: s.def.t, d: s.def.short, best: w.best, open: () => s.open(), mate: rooms ? () => rooms.open("make", s.id) : null })));

    /* ---------- the lobby ---------- */
    function lobby() {
        fromHome = "";
        const box = el("section", "ar-lobby");
        const head = el("div", "ar-head"), ht = el("div");
        const h2 = el("h2"); h2.append(icon("pad", "ar-hic"), el("span", null, "Arcade"));
        ht.append(h2, el("p", null, "Games for what you're learning. Right on the first try earns XP toward new character pieces."));
        const side = el("div", "ar-headr"); side.append(statusChip()); head.append(ht, side); box.append(head);
        if (hallOk() && !(ctx.noHall && ctx.noHall())) { const w = btn("ar-walk", null, () => walkAround()); w.append(icon("walk"), el("span", null, hallBusy ? "Opening\u2026" : "Walk around")); w.disabled = hallBusy; w.setAttribute("aria-label", hallBusy ? "Opening the hall" : "Walk around the Arcade in 3D"); side.append(w); }   // Dec 22: the Arcade Hall
        else if ((resting() || !C3.can()) && ctx.toFair && ctx.toFair()) { const w = btn("ar-walk", null, () => ctx.toFair(true)); w.append(icon("walk"), el("span", null, "Go to the fair")); side.append(w); }   // Dec 25: no 3D here, so no town and no zip line: the fair opens as its map and list
        if (hallMsg) { const p = el("p", "ar-hallmsg", hallMsg); p.setAttribute("role", "status"); box.append(p); }
        if (ctx.board) loadBoard();
        const signs = el("div", "ar-signs");   // Dec 22: the three lit signs over the machines
        if (tgOn()) { if (!T.chk) tgCheck(false); else if (!T.timer || Date.now() - T.chk > TG_POLL + 2e3) tgSchedule(); signs.append(tgCard()); }
        if (rooms) signs.append(rooms.card());
        const dl = daily(); if (dl) signs.append(todayCard(dl)); const gw = gwNow(); if (gw && !gw.done && ctx.toWork) signs.prepend(gwSign(gw)); if (signs.children.length) box.append(signs);

        const u = usedToday(), got = u.full + u.slow + pendingXp(), fullGot = A.DAY_CAP - fullLeft(), f = meFacts(ctx.me()), nx = (f.unlocks || []).find((u) => u.need && u.need.xp);
        const meter = el("div", "ar-meter"), mt = el("div", "ar-mt");
        mt.append(el("b", null, "Arcade XP today"), el("span", null, fullGot < A.DAY_CAP ? fullGot + " of " + A.DAY_CAP + " at full speed" : got + " XP"));
        const bar = el("div", "ar-bar"), fill = el("i"); fill.style.width = Math.round(Math.min(1, fullGot / A.DAY_CAP) * 100) + "%"; bar.append(fill);
        meter.append(mt, bar);
        if (nx) { const n = el("p", "ar-next"); n.append(icon("gift"), el("span", null, nx.need.xp - f.xp - pendingXp() > 0 ? "Next piece: " + nx.name + " at " + nx.need.xp + " XP (" + (nx.need.xp - f.xp - pendingXp()) + " to go)" : "Next piece: " + nx.name + " opens when your XP saves")); meter.append(n); }
        if (fullGot >= A.DAY_CAP) meter.append(el("p", "ar-capped", "Full-speed XP is done for today. Every right answer on the first try still earns 1 XP."));
        box.append(meter);

        const pickG = dl || (B.data && B.data.climb) ? "" : /8|alg/i.test(String(ctx.cls || "")) ? "golf" : "bridge", cabs = el("div", "ar-cabs");
        const cc = climb.card(!dl, best("climb")); if (cc) cabs.append(cc);
        const dc = depth.card(deepest()); if (dc) cabs.append(dc); cabs.append(...soloCabs());
        cabs.append(...newCabs());
        GAMES.forEach((x) => {
            const b = best(x.g); cabs.append(cabCard({ id: x.g, t: x.t, tag: x.tag, d: x.d, best: b.n ? "Best: " + b.b + " in a row" : "", art: ART[x.g], hot: x.g === pickG, ribbon: x.g === pickG ? "Today's pick" : "", open: () => startGame(x.g) }));
        });
        cabs.append(blitzCab(), ...boardCabs());
        box.append(cabs); { const t = tables(); if (t) box.append(t); } ribbons(box); setTimeout(() => { if (box.isConnected) dressCabs(box); });
        if (ctx.board) box.append(boardBox());
        return box;
    }

    /** The games that count wear the same words here as over the machines in the hall (js/countSign.js). */
    function ribbons(box) {
        const c = counting(); if (c) box.querySelectorAll("[data-cab]").forEach((a) => { if (!c.gs.includes(a.dataset.cab)) return; const old = a.querySelector(".ar-ribbon"); if (old) old.remove(); a.classList.add("counts"); a.prepend(el("span", "ar-ribbon", "Counts today")); });
    }
    /** Game work that isn't finished (Dec 25): how far they are, and the way to the games that count. */
    function gwSign(x) {
        const c = el("article", "ar-today ar-gw"), t = el("div", "ar-todayt"), f = el("div", "ar-todayf"), b = btn("ar-play", null, () => ctx.toWork());
        t.append(el("span", "ar-tag", "From your teacher"), el("h3", null, topicOf(x.w.s) || x.w.s), el("p", null, x.r + " of " + x.w.n + " right so far.")); b.append(icon("play"), el("span", null, "See the games")); f.append(b); c.append(t, f); return c;
    }

    /* Today's Fact Blitz, picked by the teacher on the week plan */
    function todayCard(dl) {
        const c = el("article", "ar-today"), t = el("div", "ar-todayt");
        t.append(el("span", "ar-tag", "Today's Fact Blitz"), el("h3", null, shortName(dl.set)), el("p", null, dailyWords(dl)));
        const f = el("div", "ar-todayf");
        if (dl.b) { const b = el("span", "ar-best"); b.append(icon("star"), el("span", null, "Today: " + Math.round(dl.b * 10) / 10 + " a min" + (dl.goal && dl.b >= dl.goal ? ", goal met" : ""))); f.append(b); }
        const can = dl.left > 0, play = btn("ar-play", null, () => blitz.open(dl.set, can)); play.append(icon("play"), el("span", null, can ? "Play" : "Practice"));
        play.setAttribute("aria-label", (can ? "Play" : "Practice") + " today's Fact Blitz, " + shortName(dl.set));
        f.append(play); c.append(t, f); return c;
    }

    /** Their best Fact Blitz set, in words. */
    function blitzBest() {
        const fl = (ctx.me() || {}).fl || {}, sets = Object.keys(fl).concat(keptFb().map((r) => r.set)), top = sets.map((k) => [k, blitz.bestOf(k)]).sort((a, b) => b[1] - a[1])[0];
        return top && top[1] ? Math.round(top[1] * 10) / 10 + " a min, " + shortName(top[0]) : "";
    }
    /* Fact Blitz's cabinet: one-minute fact runs (js/hubBlitz.js) */
    function blitzCab() {
        const top = blitzBest(), dl = daily(); return cabCard({ id: "blitz", cls: "ar-cabfb", t: "Fact Blitz", tag: "Facts", d: "One minute. How many facts can you get right?", best: top ? "Best: " + top : "", art: ART.blitz, hot: !!dl, ribbon: dl ? "Today's pick" : "", open: () => blitz.open() });
    }

    /* The three board games (js/hubBoards.js), a machine each since Dec 22: it opens on that board, ready to pick what to practise */
    const BOARDS = [["drop", "Block Drop", "Right answers bring in pieces. Clear the rows."], ["merge", "Number Merge", "Right answers earn slides. Join matching tiles."], ["grid", "Safe Grid", "Right answers open squares. Read the numbers."]];
    function boardCabs() {
        return BOARDS.map(([m, t, d]) => { const w = boards.words(m); return cabCard({ id: m, cls: "ar-cabbd ar-cab-" + m, t, tag: "Puzzle", d, best: w.yours ? "Your board: " + w.yours : w.best ? "Best: " + w.best : "", play: w.yours ? "Keep going" : "Play", say: (w.yours ? "Keep playing " : "Play ") + t, art: boardArt(m), open: () => boards.open(m) }); });
    }

    /* ---------- the leaderboards ---------- */
    const B = { data: null, at: 0, busy: false, err: "", game: "xp", scope: "mine", tab: "", showMe: false };
    const SHORT = { mul: "Multiplication", div: "Division", ias: "Integers + −", imd: "Integers × ÷", int: "Integers, all", mix: "Mixed", sq: "Squares", sqr: "Square roots", cu: "Cubes", cur: "Cube roots", pct: "Percents", eq1: "Equations", fx: "Plug in", exr: "Exponents", p10: "Powers of ten" };
    const BOARD_GAP = 30e3;   // Dec 17: the board reads again every 30 s while it is on screen (was once a minute, only on a redraw)
    async function loadBoard() {
        if (B.busy || (B.data && Date.now() - B.at < BOARD_GAP) || (B.err && Date.now() - B.at < 60e3)) return;
        B.busy = true; B.err = "";
        try { B.data = await ctx.board(); } catch (e) { B.err = "The leaderboard didn't load. It tries again in a minute."; }
        B.busy = false; B.at = Date.now();
        if (!G) ctx.redraw();
    }
    function boardBox() {
        loadBoard();
        if (!B.tick) B.tick = setTimeout(() => { B.tick = 0; if (document.visibilityState === "visible" && document.querySelector(".ar-lb") && !G) loadBoard(); }, BOARD_GAP + 500);
        const d = B.data, box = el("section", "ar-lb");
        if (d && d.off) return el("span");
        // Today: the day's Fact Blitz (when the teacher picked one). All-time: total XP or one Fact Blitz set.
        const dl = d && d.daily && d.daily.board ? d.daily : null;
        if (!B.tab && d) B.tab = dl ? "today" : "all";
        if (B.tab === "today" && d && !dl) B.tab = "all";
        const today = B.tab === "today";
        const xp = d ? d.xp || { mine: d.mine, all: d.all } : null, fbAll = (d && (d.fbAll || d.fb)) || {};
        const games = ["xp"].concat(Object.keys(SHORT).filter((k) => fbAll[k]));
        if (!games.includes(B.game)) B.game = "xp";
        const isXp = !today && B.game === "xp", trio = !d ? null : today ? dl.board : isXp ? xp : fbAll[B.game];
        const grades = !today && d && Array.isArray(d.grades) && trio && trio.gr ? d.grades : [];
        const scopes = [["mine", d && d.per ? d.per + " period" : "My class"]];
        if (trio && trio.all) scopes.push(["all", "All classes"]);
        grades.forEach((g) => scopes.push(["g" + g, ord(g) + " grade"]));
        if (!scopes.some(([k]) => k === B.scope)) B.scope = "mine";

        const head = el("div", "ar-lbhead"), h = el("h3"); h.append(icon("cup", "ar-hic"), el("span", null, "Leaderboard"));
        head.append(h, el("p", null, today ? "Today's Fact Blitz, " + shortName(dl.set) + ". Best counted try today, with 80% right or better." : isXp ? "All the XP they've earned." : "Best right answers per minute in Fact Blitz " + SHORT[B.game] + ". Runs with 80% right or better."));
        box.append(head);
        if (dl) {
            const tb = el("div", "ar-lbtabs"); tb.setAttribute("role", "tablist"); tb.setAttribute("aria-label", "Which leaderboard");
            [["today", "Today"], ["all", "All-time"]].forEach(([k, t]) => { const b = btn("ar-lbtab" + (B.tab === k ? " on" : ""), t, () => { B.tab = k; ctx.redraw(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(B.tab === k)); tb.append(b); });
            box.append(tb);
        }
        if (!today && games.length > 1) {
            const gp = el("div", "ar-lbgames"); gp.setAttribute("role", "group"); gp.setAttribute("aria-label", "Which game");
            games.forEach((k) => { const b = btn("ar-lbgame" + (B.game === k ? " on" : ""), k === "xp" ? "XP" : SHORT[k], () => { B.game = k; ctx.redraw(); }); b.setAttribute("aria-pressed", String(B.game === k)); gp.append(b); });
            box.append(gp);
        }
        if (scopes.length > 1) {
            const sc = el("div", "ar-lbseg" + (scopes.length > 2 ? " wide" : "")); sc.setAttribute("role", "group"); sc.setAttribute("aria-label", "Whose scores");
            scopes.forEach(([k, t]) => { const b = btn(B.scope === k ? "on" : "", t, () => { B.scope = k; ctx.redraw(); }); b.setAttribute("aria-pressed", String(B.scope === k)); sc.append(b); });
            box.append(sc);
        }
        if (!d) { box.append(B.err ? el("p", "ar-lbempty", B.err) : skeleton()); return box; }
        const bd = !trio ? null : B.scope[0] === "g" ? (trio.gr || {})[B.scope.slice(1)] : trio[B.scope] || trio.mine;
        const val = (r) => (isXp ? (r.xp != null ? r.xp : r.wx) + " XP" : r.pm + " a min");
        if (!bd || !bd.top.length) {
            box.append(el("p", "ar-lbempty", today ? "Nobody is on today's board yet. Be the first." : isXp ? "Nobody has XP yet. Play a round to be first." : "No Fact Blitz scores here yet."));
        } else {
            const ol = el("ol", "ar-lbrows");
            const row = (r) => {
                const li = el("li", "ar-lbrow" + (r.me ? " ar-lbme" : "") + (r.n <= 3 ? " p" + r.n : ""));
                li.append(el("span", "ar-lbn", String(r.n)));
                const nm = el("span", "ar-lbnm"); nm.append(el("span", null, r.nm));
                if (r.me) nm.append(el("em", "ar-lbyou", "You"));
                if (B.scope !== "mine" && r.per) nm.append(el("small", "ar-lbper", r.per));
                li.append(nm, el("b", "ar-lbv", val(r))); return li;
            };
            bd.top.forEach((r) => ol.append(row(r)));
            box.append(ol);
            // Top 10 only. Their own place further down is there if they look for it (Eddie: not up front).
            if (bd.you) {
                if (B.showMe) { const y = el("ol", "ar-lbrows ar-lbyours"); y.append(row(bd.you)); box.append(y); }
                else { const m = btn("ar-lbmine", "Find my place", () => { B.showMe = true; ctx.redraw(); }); box.append(m); }
            }
        }
        if (isXp && pendingXp() > 0) box.append(el("p", "ar-lbnote", "Your new XP shows here after it saves."));
        return box;
    }
    const ord = (g) => g + (g % 10 === 1 && g !== 11 ? "st" : g % 10 === 2 && g !== 12 ? "nd" : g % 10 === 3 && g !== 13 ? "rd" : "th");
    function skeleton() { const ol = el("ol", "ar-lbrows ar-lbsk"); for (let i = 0; i < 4; i++) ol.append(el("li", "ar-lbrow")); return ol; }
    function statusChip() {
        const xp = pendingXp(), c = el("span", "ar-chip");
        if (state === "saving") { c.classList.add("wait"); c.append(icon("cloud"), el("span", null, "Saving…")); }
        else if (state === "fail") { c.classList.add("wait"); c.append(icon("cloud"), el("span", null, "Not saved yet. It tries again in a minute.")); }
        else if (state === "held") { c.classList.add("wait"); c.append(icon("cloud"), el("span", null, "Kept on this Chromebook. It saves next time the hub is open.")); }
        else if (waiting() && xp) { c.classList.add("wait"); c.append(icon("cloud"), el("span", null, "+" + xp + " XP saves when you leave the Arcade")); }
        else if (waiting()) { c.classList.add("wait"); c.append(icon("cloud"), el("span", null, "Saves when you leave the Arcade")); }
        else { c.classList.add("ok"); c.append(icon("check"), el("span", null, "Saved")); }
        return c;
    }

    /* ---------- a game ---------- */
    function startGame(g) {
        const seed = Date.now() % 2147483646 || 7;
        G = { g, rand: A.rng(seed), i: 0, holes: [], tries: 0, done: false, over: false, item: null, guess: g === "golf" ? { s: "" } : { x: "" }, msg: null, shot: null };
        G.std = aim(g) ? gwWork().s : ""; asks = { id: g, s: G.std }; live = null;   // Dec 25: in their game work, every one is on the standard their teacher gave
        G.item = makeItem(); Cel.play("tap"); ctx.redraw();
    }
    function makeItem() {
        G.lvl = G.g === "golf" ? A.golfLevel(G.i) : 0; if (G.g === "golf") return A.golfHole(G.i, G.rand);
        if (!G.std) return A.bridgeEq(G.i, G.rand); const x = A.bridgeFor(G.std, G.i, G.rand); G.lvl = x.lvl; return x.eq;
    }
    function endGame(toLobby) {
        if (G && G.holes.length && !G.saved) { addRun(A.roundResult(G.g, G.holes, G.std)); G.saved = true; }
        if (toLobby) { G = null; } ctx.redraw();
    }
    function nextHole() {
        G.i++; G.tries = 0; G.done = false; G.msg = null; G.shot = null;
        if (G.i >= A.ROUND) { const r = A.roundResult(G.g, G.holes); G.xp = (() => { const [g, b] = pendRights(); return xpFor(g + r.r, b).xp - xpFor(g, b).xp; })(); G.over = true; endGame(false); Cel.play("win"); setTimeout(() => { const h = document.querySelector(".ar-over"); if (h) Cel.confetti(h, 90); }, 50); return; }
        G.item = makeItem(); G.guess = G.g === "golf" ? { s: "" } : { x: "" }; ctx.redraw();
    }
    function finishHole(ok) {
        G.done = true; G.holes.push({ ok, tries: G.tries, lvl: G.lvl }); if (G.std) { live = A.roundResult(G.g, G.holes, G.std); bar(); }
        const st = document.querySelector(".ar-buddy"); if (st && ok) Buddy.animate(st, { move: "cheer" });
    }

    const outWords = () => (gwPlay && G && gwPlay === G.g ? "Back to my games" : fromHome && G && fromHome === G.g ? "Back to the hub" : "Back to the Arcade");
    /** Game work: in, but not on the first try. */
    const firstOnly = () => (G.std && G.tries > 1 && aim(G.g) ? ["Only first tries count toward your " + gwWork().n + "."] : []);
    function gameView() {
        const box = el("section", "ar-game ar-" + G.g), info = GAMES.find((x) => x.g === G.g);
        const bar = el("div", "ar-gbar");
        const back = btn("ar-gx", null, () => { endGame(true); }); back.append(icon("back"), el("span", null, gwPlay === G.g ? "My games" : "Arcade")); back.setAttribute("aria-label", outWords());
        const tt = el("div", "ar-gtitle"); tt.append(el("b", null, info.t), el("span", null, G.over ? "Round done" : info.unit + " " + (G.i + 1) + " of " + A.ROUND));
        const stars = el("div", "ar-gstars"); const total = G.holes.reduce((s, h) => s + A.starsFor(h.tries, h.ok), 0);
        stars.append(icon("star", "on"), el("b", null, String(total))); stars.setAttribute("aria-label", total + " stars this round");
        const snd = btn("ar-gsnd", null, () => { Cel.setSound(!Cel.soundOn()); Cel.play("tap"); ctx.redraw(); });
        snd.append(icon(Cel.soundOn() ? "on" : "off")); snd.setAttribute("aria-label", Cel.soundOn() ? "Sound on. Tap to turn it off" : "Sound off. Tap to turn it on");
        bar.append(back, tt, stars, snd); box.append(bar);
        if (G.over) { box.append(overCard()); return box; }
        const main = el("div", "ar-gmain");
        if (G.g === "golf") main.append(golfBoard(), golfSide()); else main.append(bridgeBoard(), bridgeSide());
        box.append(main);
        return box;
    }
    function overCard() {
        const r = A.roundResult(G.g, G.holes), c = el("div", "ar-over"), ch = el("div", "ar-overchar");
        ch.innerHTML = Buddy.svg(ctx.lk(), { size: 160 }); setTimeout(() => { if (ch.isConnected) Buddy.animate(ch, { move: "dance" }); }, 30);
        const xp = G.xp || 0;
        const t = el("div", "ar-overt");
        t.append(el("p", "hb-kick", "Round done"), el("h2", null, r.r + " of " + A.ROUND + " on the first try"));
        const facts = el("div", "ar-facts");
        [["Best in a row", String(r.st)], ["Finished", r.hi + " of " + A.ROUND], ["XP", "+" + xp]].forEach(([k, v]) => { const f = el("div", "ar-fact"); f.append(el("b", null, v), el("span", null, k)); facts.append(f); });
        t.append(facts, el("p", "ar-overnote", xp ? "Your XP saves when you leave the Arcade." : "Right on the first try earns XP. You've got this."));
        const b = el("div", "ar-overbtns");
        b.append(btn("pbtn ghost", outWords(), () => { G = null; ctx.redraw(); }), btn("pbtn go", "Play again", () => startGame(G.g)));
        t.append(b); c.append(ch, t);
        return c;
    }
    function buddyBox() {
        const w = el("div", "ar-buddy"); w.innerHTML = Buddy.svg(ctx.lk(), { size: 120 });
        setTimeout(() => { if (w.isConnected) Buddy.animate(w, { move: "wave", delay: 0.2 }); }, 0);
        return w;
    }
    function streak() {
        let run = 0; for (let k = G.holes.length - 1; k >= 0 && G.holes[k].ok && G.holes[k].tries === 1; k--) run++;
        const w = el("div", "ar-combo"), t = el("div", "ar-ct"); t.append(el("span", null, "In a row"), el("b", null, String(run)));
        const pips = el("div", "ar-pips"); for (let k = 0; k < A.ROUND; k++) { const h = G.holes[k]; pips.append(el("i", h ? (h.ok && h.tries === 1 ? "on" : h.ok ? "mid" : "off") : "")); }
        w.append(t, pips, buddyBox()); return w;
    }
    function feedback() {
        if (!G.msg) return el("p", "ar-msg", "");
        const p = el("div", "ar-msg " + G.msg.tone); p.setAttribute("role", "status");
        p.append(el("b", null, G.msg.head)); (G.msg.lines || []).forEach((l) => p.append(el("span", null, l)));
        return p;
    }

    /* ---------- Slope Golf ---------- */
    const CELL = 50, PAD = 34, GW = A.GRID.w - 1, GH = A.GRID.h - 1;
    const X = (x) => PAD + x * CELL, Y = (y) => PAD + (GH - y) * CELL;
    function golfBoard() {
        const h = G.item, b = el("div", "ar-board");
        const W = PAD * 2 + GW * CELL, H = PAD * 2 + GH * CELL;
        let s = '<svg class="ar-course" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Ball at (' + h.ball + "), hole at (" + h.hole + ')"><g class="ar-gl">';
        for (let x = 0; x <= GW; x++) s += '<path d="M' + X(x) + " " + Y(0) + "V" + Y(GH) + '"/>';
        for (let y = 0; y <= GH; y++) s += '<path d="M' + X(0) + " " + Y(y) + "H" + X(GW) + '"/>';
        s += "</g>";
        for (let x = 0; x <= GW; x += 2) s += '<text class="ar-tick" x="' + X(x) + '" y="' + (Y(0) + 22) + '" text-anchor="middle">' + x + "</text>";
        for (let y = 0; y <= GH; y += 2) s += '<text class="ar-tick" x="' + (X(0) - 14) + '" y="' + (Y(y) + 5) + '" text-anchor="middle">' + y + "</text>";
        s += '<path class="ar-ax" d="M' + X(0) + " " + Y(0) + "H" + X(GW) + "M" + X(0) + " " + Y(0) + "V" + Y(GH) + '"/>';
        const [bx, by] = h.ball, [hx, hy] = h.hole;
        if (G.tries >= A.TRIES - 1 && !G.done) {   // the guide before the last try: the steps from the ball to the hole
            s += '<path class="ar-guide" d="M' + X(bx) + " " + Y(by) + "H" + X(hx) + "V" + Y(hy) + '"/>';
            s += '<text class="ar-gtxt" x="' + (X(bx) + X(hx)) / 2 + '" y="' + (Y(by) + (hy >= by ? 20 : -10)) + '" text-anchor="middle">across ' + (hx - bx) + "</text>";
            s += '<text class="ar-gtxt" x="' + (X(hx) + 10) + '" y="' + (Y(by) + Y(hy)) / 2 + '">' + (hy >= by ? "up " : "down ") + Math.abs(hy - by) + "</text>";
        }
        if (G.shot) s += '<path class="ar-shot' + (G.shot.ok ? " in" : "") + '" d="M' + X(G.shot.p[0][0]) + " " + Y(G.shot.p[0][1]) + "L" + X(G.shot.ok ? hx : G.shot.p[1][0]) + " " + Y(G.shot.ok ? hy : G.shot.p[1][1]) + '"/>';   // a ball that drops stops at the hole
        // Dec 19: nothing shows where a shot will land until they take it (students were moving a dot onto the flag)
        s += '<ellipse class="ar-hole" cx="' + X(hx) + '" cy="' + Y(hy) + '" rx="13" ry="5"/><path class="ar-pin" d="M' + X(hx) + " " + Y(hy) + "v-46l26 9-26 9" + '"/>';
        s += '<text class="ar-pt" x="' + (X(hx) + 16) + '" y="' + (Y(hy) + 22) + '">(' + hx + ", " + hy + ")</text>";
        s += '<text class="ar-pt" x="' + (X(bx) + 14) + '" y="' + (Y(by) + (by === 0 ? -14 : 24)) + '">(' + bx + ", " + by + ")</text>";
        const end = G.shot ? (G.shot.ok ? [hx, hy] : G.shot.p[1]) : [bx, by];
        s += '<circle class="ar-ball' + (G.shot ? " rolled" : "") + '" cx="' + X(end[0]) + '" cy="' + Y(end[1]) + '" r="11" style="--fx:' + (X(bx) - X(end[0])) + "px;--fy:" + (Y(by) - Y(end[1])) + 'px"/>';
        b.innerHTML = s + "</svg>";
        return b;
    }
    function golfSide() {
        const h = G.item, side = el("div", "ar-side");
        const q = el("p", "ar-q"); q.append("The ball is at ", el("b", null, "(" + h.ball[0] + ", " + h.ball[1] + ")"), ". The hole is at ", el("b", null, "(" + h.hole[0] + ", " + h.hole[1] + ")"), ". Type the slope that gets there.");
        side.append(q, slopeShown(G.guess.s), el("p", "ar-rule", "slope = rise ÷ run · a fraction like 3/4 or −2/5"));
        if (!G.done) {
            side.append(slopeKeys(typeS));
            const go = btn("pbtn go ar-act", "Take the shot", shoot); go.disabled = !A.parseSlope(G.guess.s); side.append(go);
        } else side.append(btn("pbtn go ar-act", G.i + 1 >= A.ROUND ? "See the round" : "Next hole", nextHole));
        side.append(feedback(), streak());
        return side;
    }
    function typeS(k) { if (G.done) return; G.guess.s = A.typeSlope(G.guess.s, k); Cel.play("tap"); ctx.redraw(); }
    function shoot() {
        const sl = A.parseSlope(G.guess.s); if (!sl || G.done) return;
        const h = G.item, { rise, run } = sl; G.tries++;
        const ok = A.golfIn(h, rise, run);
        G.shot = { ok, p: A.golfPath(h, rise, run) };
        const a = A.golfAnswer(h);
        if (ok) { Cel.play("in"); finishHole(true); G.msg = { tone: "good", head: G.tries === 1 ? "In on the first try!" : "In!", lines: ["Slope " + minus(rise) + "/" + run + (rise !== a.rise ? " is the same as " + minus(a.rise) + "/" + a.run : "") + ": " + (a.dy < 0 ? "down " : "up ") + Math.abs(a.dy) + ", across " + a.dx + " to the hole."].concat(firstOnly()) }; }
        else if (G.tries >= A.TRIES) { Cel.play("miss"); finishHole(false); G.msg = { tone: "show", head: "Here's the slope", lines: [(a.dy < 0 ? "Down " : "Up ") + Math.abs(a.dy) + ", across " + a.dx + ", so the slope is " + minus(a.dy) + (a.dx > 1 ? "/" + a.dx : "") + (a.dx !== a.run ? " = " + minus(a.rise) + (a.run > 1 ? "/" + a.run : "") : "") + "."] }; }
        else {
            Cel.play("miss");
            const lines = A.golfMiss(h, rise, run);
            if (G.tries === A.TRIES - 1) lines.push("Last try: the guide shows how far across and up to the hole.");
            G.msg = { tone: "miss", head: "Close, try again", lines };
            G.guess.s = "";   // their missed shot stays drawn; they type the next slope fresh
        }
        ctx.redraw();
    }

    /* ---------- Balance Bridge ---------- */
    function bridgeBoard() {
        const e = G.item, b = el("div", "ar-board"), tr = G.shot;
        const tip = tr && !tr.ok ? tr.tip * 8 : 0, W = 640, H = 420, cx = W / 2;
        const lt = tr ? A.sideWork(e.L, tr.x) : A.sideText(e.L), rt = tr ? A.sideWork(e.R, tr.x) : A.sideText(e.R);
        let s = '<svg class="ar-scale" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + A.sideText(e.L) + " equals " + A.sideText(e.R) + '">';
        s += '<path class="ar-post" d="M' + cx + ' 120V300"/><path class="ar-foot" d="M' + (cx - 46) + ' 312h92l-46-30z"/>';
        s += '<g class="ar-beam' + (tr && tr.ok ? " even" : "") + '" style="transform:rotate(' + tip + 'deg)"><path class="ar-bar2" d="M' + (cx - 230) + " 120H" + (cx + 230) + '"/>';
        s += '<path class="ar-str" d="M' + (cx - 200) + " 120l-40 70M" + (cx - 200) + " 120l40 70M" + (cx + 200) + " 120l-40 70M" + (cx + 200) + ' 120l40 70"/>';
        const fs = (t) => (String(t).length > 14 ? ' style="font-size:16px"' : String(t).length > 10 ? ' style="font-size:19px"' : "");   // long work like 4(10 + 2) = 48 still fits the pan
        s += '<rect class="ar-pan l" x="' + (cx - 305) + '" y="190" width="210" height="62" rx="14"/><text class="ar-pant l" x="' + (cx - 200) + '" y="229" text-anchor="middle"' + fs(lt) + ">" + esc(lt) + "</text>";
        s += '<rect class="ar-pan r" x="' + (cx + 95) + '" y="190" width="210" height="62" rx="14"/><text class="ar-pant" x="' + (cx + 200) + '" y="229" text-anchor="middle"' + fs(rt) + ">" + esc(rt) + "</text></g>";
        // the bridge: one plank per equation, the character stands on the last one laid
        const n = A.ROUND, x0 = 40, pw = (W - 80) / n, by = 380;
        s += '<path class="ar-cliff" d="M0 ' + by + "h" + x0 + "v40H0zM" + (W - x0) + " " + by + "h" + x0 + "v40h-" + x0 + 'z"/>';
        for (let k = 0; k < n; k++) { const h = G.holes[k], cls = h ? (h.ok ? "laid" : "help") : k === G.i ? "now" : ""; s += '<rect class="ar-plank ' + cls + '" x="' + (x0 + k * pw + 3) + '" y="' + by + '" width="' + (pw - 6) + '" height="12" rx="4"/>'; }
        b.innerHTML = '<div class="ar-stage">' + s + "</svg></div>";
        const walker = el("div", "ar-walker"); walker.innerHTML = Buddy.svg(ctx.lk(), { size: 70 });
        walker.style.left = ((x0 + Math.max(0, G.holes.length - 0.5) * pw) / W * 100) + "%"; if (!G.holes.length) walker.style.left = (x0 / 2 / W * 100) + "%";
        b.firstChild.append(walker);
        return b;
    }
    const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    function bridgeSide() {
        const e = G.item, side = el("div", "ar-side");
        const q = el("p", "ar-q"); q.append("Find the ", el("b", null, "x"), " that makes both sides weigh the same.");
        const eq = el("p", "ar-eq", A.sideText(e.L) + " = " + A.sideText(e.R));
        const shown = el("div", "ar-xval"); shown.append(el("span", null, "x ="), el("b", null, G.guess.x === "" ? "?" : minus(G.guess.x)));
        side.append(q, eq, shown);
        if (!G.done) {
            const pad = el("div", "ar-keys");
            ["1", "2", "3", "4", "5", "6", "7", "8", "9", "±", "0", "del"].forEach((k) => {
                const b = btn("ar-key", k === "del" ? null : k === "±" ? "−/+" : k, () => typeX(k));
                if (k === "del") { b.append(icon("del")); b.setAttribute("aria-label", "Delete"); }
                if (k === "±") b.setAttribute("aria-label", "Make it negative or positive");
                pad.append(b);
            });
            side.append(pad);
            const go = btn("pbtn go ar-act", "Test it", testX); go.disabled = !/\d/.test(G.guess.x); side.append(go);
        } else side.append(btn("pbtn go ar-act", G.i + 1 >= A.ROUND ? "See the round" : "Next plank", nextHole));
        side.append(feedback(), streak());
        return side;
    }
    function typeX(k) {
        if (G.done) return; let v = G.guess.x;
        if (k === "del") v = v.slice(0, -1);
        else if (k === "±") v = v.startsWith("-") ? v.slice(1) : "-" + v;
        else if (v.replace("-", "").length < 3) v = (v === "0" ? "" : v === "-0" ? "-" : v) + k;
        G.guess.x = v; G.shot = null; Cel.play("tap"); ctx.redraw();
    }
    function testX() {
        const x = parseInt(G.guess.x, 10); if (!isFinite(x)) return;
        const e = G.item, t = A.bridgeTry(e, x); G.tries++;
        G.shot = Object.assign({ x }, t);
        if (t.ok) { Cel.play("in"); finishHole(true); G.msg = { tone: "good", head: G.tries === 1 ? "Balanced on the first try!" : "Balanced!", lines: ["Both sides are " + minus(t.left) + " when x = " + minus(x) + "."].concat(firstOnly()) }; }
        else if (G.tries >= A.TRIES) { Cel.play("miss"); finishHole(false); G.shot = Object.assign({ x: e.x }, A.bridgeTry(e, e.x)); G.msg = { tone: "show", head: "Here's how it balances", lines: A.bridgeSteps(e) }; }
        else {
            Cel.play("miss");
            const heavy = t.tip < 0 ? "left" : "right";
            const lines = ["Left side is " + minus(t.left) + ". Right side is " + minus(t.right) + ". The " + heavy + " side is heavier."];
            lines.push(A.bridgeHint(e, G.tries));   // Dec 21: the next step, not "bigger" or "smaller"
            G.msg = { tone: "miss", head: "It tipped, try again", lines };
            G.guess.x = "";
        }
        ctx.redraw();
    }

    document.addEventListener("keydown", (ev) => {
        if (!G || G.over || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (G.done) { if (ev.key === "Enter" && !ev.repeat && !(ev.target && ev.target.tagName === "BUTTON")) { ev.preventDefault(); nextHole(); } return; }   // Dec 23: Enter goes on to the next one, as in the other games
        if (G.g === "golf" && !G.done) {   // Dec 19: the slope is typed, keys too
            if (/^[0-9]$/.test(ev.key)) { ev.preventDefault(); typeS(ev.key); }
            else if (ev.key === "-") { ev.preventDefault(); typeS("±"); }
            else if (ev.key === "/") { ev.preventDefault(); typeS("/"); }
            else if (ev.key === "Backspace") { ev.preventDefault(); typeS("del"); }
            else if (ev.key === "Enter" && A.parseSlope(G.guess.s)) { ev.preventDefault(); shoot(); }
        }
        if (G.g === "bridge" && !G.done) {
            if (/^[0-9]$/.test(ev.key)) { ev.preventDefault(); typeX(ev.key); }
            else if (ev.key === "-") { ev.preventDefault(); typeX("±"); }
            else if (ev.key === "Backspace") { ev.preventDefault(); typeX("del"); }
            else if (ev.key === "Enter" && /\d/.test(G.guess.x)) { ev.preventDefault(); testX(); }
        }
    });

    const pageNow = () => (climb.active() ? climb.view() : signal.active() ? signal.view() : slip.active() ? slip.view() : depth.active() ? depth.view() : soloOn() ? soloOn().view() : boards.active() ? boards.view() : blitz.active() ? blitz.view() : rooms && rooms.active() ? rooms.view() : T.joined ? tgWaitView() : G ? gameView() : lobby());
    const api = {
        view: () => { const v = pageNow(); bar(); if (hall) { const p = api.inGame() || !!(ctx.mine && ctx.mine.over()), xp = earned; if (!p) earned = 0; hall.sync(p, xp); } return v; },   // a game opened from the hall has the page (and so does the Store or Make it yours); when it is over the hall comes back with what it earned
        inGame: () => !!G || blitz.active() || T.joined || boards.active() || climb.active() || signal.active() || slip.active() || depth.active() || !!soloOn() || !!(rooms && rooms.active()),
        playing: () => !!midPlay() || !!(hall && !api.inGame()),   // walking the hall too: a level-up card waits until they are back on the page
        pendingXp,
        /** Leaving the Arcade (another tab, sign out), or keepalive when the page is hidden: send what is kept. */
        leave(keepalive) {
            if (!keepalive) closeHall();
            if (!keepalive) { clearTimeout(T.timer); T.timer = 0; T.joined = false; T.armed = false; if (rooms) rooms.leave(); }
            if (!keepalive) blitz.stop();   // a Fact Blitz run cut short counts what was answered
            if (!keepalive) { climb.stop(); signal.stop(); slip.stop(); depth.stop(); stopSolo(); }   // The Climb: the questions done so far count
            if (!keepalive) gwPlay = "";
            if (!keepalive) boards.stop();   // a board game: the questions since its last round count; the board is kept
            if (!keepalive) { if (G && !G.over && G.holes.length && !G.saved) { addRun(A.roundResult(G.g, G.holes, G.std)); G.saved = true; } G = null; }   // a round half done counts when they leave it
            if (!keepalive) bar(); return flush(keepalive);   // page hidden: only finished rounds go; the game keeps going if they come back
        },
        retry: () => flush(false),
        /** My Path (Dec 22): its stops wait here and go in the same save. walk: they are in it, so saves wait. */
        path: {
            walk(yes) { walking = !!yes; },
            add(run) { const was = pendingXp(); addRun(run); return Math.max(0, pendingXp() - was); },
            lamps: () => keptRuns().filter((r) => r.g === "path").reduce((l, r) => lampsAfter(l, r.q), cleanLamps((ctx.me() || {}).mp)),
            flush: () => flush(false),
        },
        /** The Arcade is off the page (school hours ended): the hall goes too. */
        shut() { closeHall(); bar(); },   // a game of the fair's opens and closes with the Arcade off the page, so its game work bar comes and goes here
        /** Back into the hall, at the place they left it from. */
        walk: (at, ride) => walkAround(at, ride), canWalk: hallOk, get walking() { return !!hall; },
        /** Dec 23, from the main lobby: join the class game that is open now -> "" when they are in, else why not. together: in it, from the waiting page to the score. */
        async joinClass() { for (let i = 0; T.busy && i < 40; i++) await new Promise((ok) => setTimeout(ok, 100)); await tgCheck(true); return T.joined || T.armed ? "" : T.msg || "That class game just closed."; },
        /** Game work (Dec 25): { w, r, n, done } with what is still waiting to save counted in, or null. play: straight into one of its games -> did it open? */
        gw: gwNow,
        play(id) { const w = gwWork(), x = opener(id); if (over || !w || !w.gs.includes(id) || !x || api.inGame()) return false; gwPlay = id; x.open(); if (x.active()) return true; gwPlay = ""; return false; },
        /** Dec 26 (QUEUE 400): the games the hub's front page shows (js/hubFront.js), the ones for this class's math first -> [{ id, t, hot }], or null while the page still asks what the class is on. */
        tiles() {
            if (ctx.board && !B.data && !B.err) { loadBoard(); return null; } const dl = daily(), std = Object.values(solos).filter((s) => s.words(best(s.id)) && !s.closed()), made = std.filter((s) => s.def.park || s.def.fair), any = std.filter((s) => !s.def.park && !s.def.fair && !s.def.table), tab = std.filter((s) => s.def.table), c = counting();
            const l = [dl && "blitz", climb.card(false, best("climb")) && "climb", ...made.map((s) => s.id), ...any.map((s) => s.id), depth.words(deepest()) && "depth", ...(/8|alg/i.test(String(ctx.cls || "")) ? ["golf", "bridge"] : ["bridge", "golf"]), !dl && "blitz", ...tab.map((s) => s.id), "drop", "merge", "grid"].filter(Boolean);
            return [...new Set(c ? [...c.gs, ...l] : l)].filter((id) => Work.GAMES[id]).map((id) => ({ id, t: Work.GAMES[id].t, hot: c && c.gs.includes(id) ? "Counts today" : id === "blitz" && dl ? "Today's set" : "" }));
        },
        /** One of them, straight from the front page -> did it open? Out of it is back there. */
        start(id) { const x = opener(id); if (over || !x || api.inGame()) return false; fromHome = id; x.open(); if (x.active()) return true; fromHome = ""; return false; },
        /** Look now whether a class game is open. */
        look: () => tgCheck(false),
        /** Dec 24: the teacher closed Harbor Park, or opened it again. A game there ends, and what they finished in it counts. */
        park(open) { const s = soloOn(); if (open && /Harbor Park/.test(hallMsg)) hallMsg = ""; if (open || !s || !s.def.park || !s.closed()) return; s.stop(); if (!hall) hallMsg = "Your teacher closed Harbor Park for now. What you finished is kept."; },
        /** Dec 25 (QUEUE 389): the fair's games, each played from its own place on the island (js/fairPage.js).
            game(place) -> null when that place has none, or { t, d, state, play(done) }. state: "ready", "none" (their class hasn't got to its math), "wait" (still asking what the class is on) or "err" (that didn't load; it is asked again).
            done(xp): the game is off the page, and what it earned. shut(): the fair closed. A game there ends and what they finished in it counts -> true when there was one. */
        fair: { game: (place) => gameOut(Object.values(solos).find((x) => x.def.fair === place), "fair"), shut() { const s = soloOn(); if (!s || !s.def.fair) return false; s.stop(); return true; } },
        /** Dec 26 (QUEUE 400): the same for Harbor Park when it is open by itself (js/parkPage.js). A place there is its game. */
        kart: { /** Dec 26 (QUEUE 406): the questions in the item boxes of the kart races (js/kartAsk.js), and the answers handed in, which go in the Arcade's one save like any game's. */
            get() { if (!B.data) loadBoard(); const d = solos.kart.within(); return { state: d ? "ready" : B.data ? "none" : B.err ? "err" : "wait", data: d }; }, add: (r) => { if (r && r.g === "kart" && r.n > 0) addRun(r); } },
        yard: { game: (id) => gameOut(solos[id], "park"), shut() { const s = soloOn(); if (!s || !s.def.park) return false; s.stop(); return true; } },

        together: () => T.joined || T.armed || blitz.tg(),
        /** Dec 22: this student is done here (signed out, or someone else signed in). Nothing more is sent from this one; what is kept waits for their next visit. */
        stop() { closeHall(); depth.stop(); stopSolo(); over = true; bar(); clearTimeout(saveT); saveT = 0; clearTimeout(T.timer); T.timer = 0; G = null; },
    };
    return api;
}

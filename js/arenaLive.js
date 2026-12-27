/* ==========================================
   Anchor Board — Live Arena: the referee, the Remote's panel and the board's screen. Dec 17 2026.
   Eddie: "Add a Live Multiplayer Arena mode to Anchor Board so students can play Tetris (Block Drop), 2048 Merge, and
   Minesweeper (Safe Grid) live against each other—1v1 head-to-head or on Teams".

   A third game beside Vault Raid and Fact Blitz on the Student Game screen (js/liveRoom.js lends this file its pieces:
   the question sets, the panel's buttons, the board's header). Students play at /join on play.html (js/arenaPlay.js).
   The Remote that opens the room is the referee, as in Vault Raid: it checks every answer and runs every move through
   js/arenaCore.js, so answers, the mines and the other students' entries never reach a student's device.

   Everything live is in the Realtime Database (js/roomsRt.js), which counts no reads:
     rooms/{code}/d          the room students read: status, names to pick, the clock            (Remote writes)
     rooms/{code}/s/{who}    what one student sees: their question, board, opponent or team     (Remote writes)
     rooms/{code}/p/{who}    the student's own entry: name pick, answer (a), moves (mv)          (that student writes)
     rooms/{code}/v          the board's scoreboard: no answers, no mistakes                      (Remote writes)
     rooms/{code}/s/_host    the referee's whole game (mines, scores), so a reloaded or second Remote carries on
     rooms/{code}/s/_qs      the questions with their answers, written once                     (teacher only)
     rooms/{code}/s/_hb      the referee's check-in every 8 s (a few bytes), so another Remote can take over a stopped one
   Firestore holds one small pointer, teacher/{uid}/games/arena { code, status, host }, written when the game opens,
   starts, ends, closes or moves to another Remote: a handful of saves a game, so the board knows a game is up.
   Closing the room deletes rooms/{code} and everything under it.
========================================== */
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import * as F from "./acapFormats.js?v=5";
import * as PC from "./profileCore.js?v=3";
import * as FSC from "./fsCount.js?v=1";
import * as AC from "./arenaCore.js?v=8";
import * as WC from "./wickCore.js?v=6";   // Dec 21: Wickwood
import * as MC from "./mastCore.js?v=5";   // Dec 23: Crow's Nest
import * as PNT from "./paintCore.js?v=1";   // Dec 27: Paint Pier
import * as PCL from "./paintClass.js?v=1";
import * as GC from "./glassCore.js?v=4";   // Dec 23: Harbor Glass
import * as SC from "./steadCore.js?v=11";   // Dec 23: Cloudstead
import * as VC from "./coveCore.js?v=2";   // Dec 23: Lighthouse Defense
import { makeDesk as makeIslands } from "./steadDesk.js?v=5";   // the islands waiting for the teacher's OK
import { makeBuilds } from "./steadBuilds.js?v=8";   // Blueprints: what students built, for the teacher
import { makeJudge } from "./steadJudge.js?v=8";   // Build Battle: the math rules, the stars and the winners
import * as RD from "./steadRounds.js?v=6";   // Rounds: up to four of Cloudstead's games in one room, each worth 100
import { makeRounds } from "./steadRoundsDesk.js?v=6";
import * as BTL from "./steadBattle.js?v=7";
import * as TE from "./steadTeach.js?v=5";   // Dec 24: going over a missed one with the class, between rounds and after a game
import { makeTeach } from "./steadTeachDesk.js?v=5";
import { withFigures } from "./figures.js?v=4";
import { makeDesk } from "./glassDesk.js?v=1";   // the windows waiting for the teacher's OK
import * as Buddy from "./buddy.js?v=2";
import { keptOf, useKept } from "./arenaKept.js?v=1";   // Dec 24: so a Remote that takes over loses nothing
import { rtdb } from "./roomsRt.js?v=4";   // Dec 22: only to hear whether this Remote is connected (Wickwood's last scores)
import * as TJ from "./teachJoin.js?v=2";   // Dec 18: Teacher sign-in
import { loadKids, credit as creditProfiles } from "./profiles.js?v=3";

/* Dec 23: two games are played at a student's own pace on their own Chromebook and save a list now and then: Wickwood and
   Crow's Nest, Harbor Glass and Cloudstead. Each brings its rules, with the same names in each file; everything here works for any of them. */
const OWN = { wick: WC, mast: MC, glass: GC, stead: SC, cove: VC, paint: PNT };
const paint = () => !!G && G.game === "paint";   // Dec 27: teams are two colors, and the class is split into yards (js/paintClass.js)
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const why = (e) => (e && e.code) || "connection";

const STALE = 20000;         // a referee that hasn't checked in for this long can be taken over
const HB_MS = 8000;          // the referee checks in this often (its saved copy, in the Realtime Database)
const HOST_MS = 4000;        // changes to the saved copy are bundled this long
const NAP_MS = 12000;        // this Remote did nothing for this long (asleep, a hidden tab): before it goes on, it asks whether the game is still its own
const STAGE_MS = 1000;       // the board's scoreboard changes at most once a second
const WICK_MS = 10000, WICK_WRAP = 6000;   // Wickwood: everything this Remote saves goes in one save this often; how long it waits for the last drop-offs when time is up
const LEFT_OPEN = 24 * 3600 * 1000;
const SETUP_KEY = "anchorboard-arena-setup";

let L = null;                // lent by js/liveRoom.js (see mountArena there)
const A = () => L.A();
let PT = null, ptLoaded = false, unsubPtr = null;              // the pointer (Firestore games/arena)
let G = null, hosting = false, unsubP = null, listenFor = "";   // the whole game, on the Remote running it
let SV = null, vFor = "", unsubV = null;                        // the board's scoreboard
let PL0 = {};   // Dec 18: the join entries as last heard (a Teacher sign-in is admitted once the server answers)
let PF = null;                                                  // the period's student profiles (levels, for pairs and teams)
let note = "", busy = "", rev = 0, sel = "", endArm = 0, closeArm = 0, tab = "players", resuming = false, closing = false;
let hbFor = "", unsubHb = null, hbSeen = 0, hbVal = "";          // another Remote's check-in, as this Remote last heard it
let lastHb = 0, lastRank = 0;
let hostT = 0, hostDirty = false, lastHost = 0, stageT = 0, stageDirty = false, lastStage = 0;
const draft = { game: "drop", fmt: "duel", mins: 10, names: "roster", board: true, prof: true, snd: true, fs: true, work: true, hot: GC.HOT_FIRST, theme: "", build: "", neg: true, way: "free", bps: "", blv: 1, wrs: "", wlv: 2, rds: [], skill: "med" };   // way, bps, blv: Cloudstead's Blueprints: on, which kinds (both grades), and the level everyone starts at. wrs, wlv: the same for Build Battle's math rules. rds: the rounds picked for a game of Rounds (js/steadRoundsDesk.js)
try { const k = JSON.parse(localStorage.getItem(SETUP_KEY) || "null"); if (k && typeof k === "object") Object.keys(draft).forEach((f) => { if (typeof k[f] === typeof draft[f]) draft[f] = k[f]; }); } catch (e) { /* none saved yet */ }
if (!AC.GAMES.some((g) => g[0] === draft.game)) draft.game = "drop";
draft.rds = (Array.isArray(draft.rds) ? draft.rds : []).filter((x) => x && RD.WAYS[x.way] && +x.mins > 0 && typeof x.ks === "string");
if (!AC.formatsOf(draft.game).some((f) => f[0] === draft.fmt)) draft.fmt = OWN[draft.game] ? "ffa" : "duel";
const keepDraft = () => { try { localStorage.setItem(SETUP_KEY, JSON.stringify(draft)); } catch (e) { /* private window */ } };

export function mountArena(api) { L = api; }
/** An arena room is open (or opening). */
export const arenaOn = () => !!(PT || busy === "open");
let pics = 0;   // how many of the boards' 3D pictures have loaded: part of what the board compares, so one that arrives when nothing else is changing (a break, the end) still shows
/** What the board's screen shows: changes only when the scoreboard or the pointer does, or a picture arrives. */
export const arenaStageSig = () => (PT ? PT.code + PT.status + (PT.host || "") : "-") + "#" + (SV ? SV.n : "") + "#" + ptLoaded + "#" + hosting + "#" + pics;
/** The Remote's panel: every change. */
export const arenaPanelSig = () => arenaStageSig() + "#" + rev + "#" + note + "#" + busy + "#" + sel + "#" + endArm + "#" + closeArm + "#" + tab + "#" + JSON.stringify(draft) + "#" + (L && L.rtOk());
const running = (d) => !!d && (d.status === "lobby" || d.status === "play" || d.status === "rest");   // rest: between two rounds
const judging = (d) => !!d && d.status === "done" && (d.way === "battle" || d.game === "stead");   // Build Battle: the stars come after time is up, so a reloaded Remote carries on. Dec 24: any Cloudstead game, since the teacher can go over a missed one from the final scores
function bump() { rev++; if (!L) return; A().redraw(); L.redrawPanel(false); }
/** After students' answers and moves: only the game panel (it waits about 0.7 s between redraws). The board preview
    follows the scoreboard (flushStage redraws it, at most once a second). Dec 18: a whole-Remote redraw on every answer
    rebuilt the dock, the attendance list and the music panel each time and kept a slow Chromebook busy. */
function soon() { rev++; if (L) L.redrawPanel(false); }
function panel() { rev++; if (L) L.redrawPanel(true); }

/* ---------- following the game ---------- */
export function syncArena() {
    if (!L || unsubPtr) return;
    const a = A(); if (!a.signedIn() || a.mode() === "sub") return;
    unsubPtr = a.store().watch("games/arena", (snap) => {
        if (snap.pending) return;
        const x = snap.exists ? snap.data : null;
        const d = x && x.v === 1 && V.validRoomCode(x.code) && x.status && x.status !== "none" ? x : null;
        ptLoaded = true; PT = d;
        if (!d) { if (hosting) stopHost(); G = null; watchStage(""); bump(); return; }
        if (G && G.code !== d.code) { stopHost(); G = null; }
        watchStage(d.code);
        if (L.isRemote()) {
            // Another Remote took the game over: stop refereeing here.
            if (hosting && G && d.host && d.host !== L.page && (+d.tk || 0) > (+G.tk || 0)) { stopHost(); G = null; note = "This game is running from another Remote now."; }
            else if (!hosting && (running(d) || judging(d)) && d.host === L.page && (+d.tk || 0) >= lostTk) resume();   // this tab ran it before a reload
            watchHb(!hosting && running(d) ? d.code : "");
        }
        bump();
    }, () => { ptLoaded = true; bump(); });
}
function watchStage(code) {
    if (code === vFor) return;
    if (unsubV) { unsubV(); unsubV = null; }
    vFor = code; SV = null;
    if (!code) return;
    unsubV = L.RT().watch("rooms/" + code + "/v", (snap) => { if (vFor !== code || hosting) return; SV = snap.exists ? snap.data : null; A().redraw(); }, () => {});
}
/** On a Remote that isn't running the game: listen for the referee's check-in. Times are this device's own (when a new
    check-in arrived), so a clock that is off on one Chromebook doesn't matter. */
function watchHb(code) {
    if (code === hbFor) return;
    if (unsubHb) { unsubHb(); unsubHb = null; }
    hbFor = code; hbSeen = Date.now(); hbVal = "";
    if (!code) return;
    unsubHb = L.RT().watch("rooms/" + code + "/s/_hb", (snap) => { const v = snap.exists && snap.data ? String(snap.data.hb) : ""; if (v !== hbVal) { hbVal = v; hbSeen = Date.now(); } }, () => {});
}
/* Dec 24: a Remote that slept or lost the Wi-Fi may wake up to a game another Remote has taken over. Until it hears so, it
   used to go on refereeing from its old copy: students' points dropped for a moment and the old copy was saved over the
   good one. Now nothing is checked, sent or saved until the server has answered and the game is still this Remote's. */
let beat = 0, asking = false, askAt = 0, owed = false, unsubMine = null, lostTk = 0, flagWrong = false;
/** The browser says "offline" the moment the Wi-Fi drops, the database only up to a minute later. The browser can also be wrong, so once the server has answered anyway (ask), its word is ignored until it changes. */
const navOff = () => { const off = typeof navigator !== "undefined" && navigator.onLine === false; if (!off) flagWrong = false; return off && !flagWrong; };
/** This Remote runs the game and has been awake and connected all along. If not, it asks first (and this says no). */
function awake() {
    if (!hosting || !G || asking) return false;
    const now = Date.now();
    if (!own() && (net.on === false || navOff())) { beat = 0; if (net.on !== false) ask(); return false; }   // Wickwood and the like have their own way of being offline (finish)
    if (now - beat > NAP_MS) { ask(); return false; }
    beat = now; return true;
}
/** Another Remote runs this game now (its check-in carries a higher tk): stop here at once. */
const replaced = (v) => !!(v && G && v.host !== L.page && (+v.tk || 0) > (+G.tk || 0));
function standDown(v) { lostTk = +v.tk || 0; const code = G.code; stopHost(); G = null; note = "This game is running from another Remote now."; watchHb(code); panel(); A().redraw(); }
async function ask() {
    if (asking || Date.now() - askAt < 1000) return;
    asking = true; askAt = Date.now(); const g = G;
    try {
        // Read the room itself, which nothing here listens to, so the answer comes from the server (a path that is listened to is
        // answered from this device's own copy). Anything new on the check-in is heard before that answer, and listen() stands down.
        const room = await Promise.race([L.RT().get("rooms/" + g.code), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 6000))]);
        if (G !== g || !hosting) return;
        if (!room) { stopHost(); G = null; panel(); A().redraw(); return; }   // closed from the other Remote
        flagWrong = typeof navigator !== "undefined" && navigator.onLine === false; beat = Date.now(); asking = false;
        const all = owed; owed = false; if (all) send(everyone());
        listenFor = ""; listen(); if (hostDirty) { hostDirty = false; saveHost(false); } if (stageDirty) flushStage(false); if (own() && G.status === "play") wickSave();   // hear everything that came in meanwhile
    } catch (e) { /* not reachable yet: asked again in a second */ }
    finally { asking = false; }
}
async function resume() {
    if (resuming || !PT) return;
    resuming = true; const code = PT.code; note = "";
    try {
        const R = L.RT();
        let tk = Math.max(Date.now(), (+PT.tk || 0) + 1);   // tk always goes up, even if this Remote's clock is behind the last one's
        if (PT.host !== L.page) { await R.save("rooms/" + code + "/s/_hb", { hb: Date.now(), host: L.page, tk }); await new Promise((ok) => setTimeout(ok, 400)); }   // tell the other Remote first, so it has stopped before its copy is read
        const [g, qd] = await Promise.all([R.get("rooms/" + code + "/s/_host"), R.get("rooms/" + code + "/s/_qs")]);
        if (!PT || PT.code !== code) return;
        if (!g || !qd || !Array.isArray(qd.qs)) { note = "This game's saved copy is missing. Close the room and open a new one."; return; }
        if (!OWN[g.game] && g.status === "play") {   // Dec 24: anything newer than the saved copy (it is up to 4 seconds old)
            const ids = Object.keys(g.players), recs = await Promise.all(ids.map((id) => R.get("rooms/" + code + "/s/_p_" + id))), by = {}; ids.forEach((id, i) => { by[id] = recs[i]; }); useKept(g, by);
            if (!PT || PT.code !== code) return;
        }
        G = Object.assign(g, { qs: qd.qs }); G.rs = Date.now(); L.p0 = performance.now(); G.host = L.page; G.tk = tk = Math.max(tk, (+g.tk || 0) + 1); delete G.pfBusy; hosting = true; beat = Date.now(); owed = false; watchHb("");
        if (deskNow()) await deskNow().load((n) => R.get("rooms/" + code + "/s/" + n), G);
        await savePtr();
        if (G.opts.prof !== false) loadPf();
        listen(); send(everyone()); saveHost(true); flushStage(true); checkIn();
    } catch (e) { note = "Couldn't pick up this game (" + why(e) + ")."; hosting = false; G = null; }
    finally { resuming = false; panel(); A().redraw(); }
}
function stopHost() {
    hosting = false; if (unsubP) { unsubP(); unsubP = null; } if (unsubMine) { unsubMine(); unsubMine = null; } listenFor = "";
    clearTimeout(hostT); hostT = 0; clearTimeout(stageT); stageT = 0; clearTimeout(wickT); wickT = 0; hostDirty = stageDirty = false;
    if (PT) { const c = vFor; vFor = ""; watchStage(c); }   // follow the scoreboard again
}
function loadPf() {
    const code = G.code;
    loadKids(A().store().rooms, G.per).then((k) => { if (G && G.code === code) { PF = k; send(everyone()); } }, () => { PF = PF || {}; });
}
function listen() {
    if (unsubP && listenFor === G.code) return;
    if (unsubP) unsubP();
    listenFor = G.code;
    hearNet();
    if (unsubMine) unsubMine();
    unsubMine = L.RT().watch("rooms/" + G.code + "/s/_hb", (snap) => { if (hosting && snap.exists && replaced(snap.data)) standDown(snap.data); }, () => {});   // Dec 24: another Remote says it is taking over
    unsubP = L.RT().watchAll("rooms/" + G.code + "/p", (docs, changed) => {
        if (!hosting || !G || !awake()) return;   // not sure yet: ask() listens again, and every entry is heard then
        if (!own() && Date.now() - lastHb > HB_MS) checkIn();   // a hidden tab's own timer runs only once a minute
        const PL = {}; docs.forEach((d) => { PL[d.id] = d.data; }); PL0 = PL;
        const out = new Set();
        changed.forEach((id) => { if (!PL[id]) return; try { handle(id, PL[id], out); } catch (e) { console.warn("Live Arena: one student's entry couldn't be read.", e); } });   // Dec 22: one bad entry never holds up the rest of the class
        send(out);
    }, (e) => { note = "Can't hear the students' devices right now (" + why(e) + "). Trying again…"; panel(); });
}

/* ---------- saving ---------- */
function ptDoc() { return { v: 1, kind: "arena", code: G.code, status: resting() ? "play" : G.status, title: G.title, game: G.game, fmt: G.fmt, per: G.per || "", host: G.host, tk: +G.tk || 0, at: Date.now(), ...(war() ? { way: "battle" } : {}) }; }
async function savePtr() { PT = ptDoc(); return A().store().save("games/arena", PT).catch((e) => { note = "Could not save the game (" + why(e) + ")."; }); }
function hostCopy() { const o = Object.assign({}, G); delete o.qs; o.hb = Date.now(); return o; }
/** The referee's copy (rooms/{code}/s/_host): bundled, or at once. */
function saveHost(now) {
    if (!hosting || !G) return;
    if (own() && G.status === "play" && !now) { wickSave(); return; }   // Dec 21: goes with the scoreboard, in one save
    hostDirty = true;
    if (!now && hostT) return;
    clearTimeout(hostT); hostT = 0;
    const go = () => {
        hostT = 0; if (!hosting || !G || !hostDirty || !awake()) return; hostDirty = false; lastHost = Date.now();
        L.RT().save("rooms/" + G.code + "/s/_host", hostCopy()).catch((e) => { note = "Could not save the game's backup copy (" + why(e) + ")."; panel(); });
    };
    if (now) go(); else hostT = setTimeout(go, Math.max(0, HOST_MS - (Date.now() - lastHost)));
}
/** The referee's check-in: a few bytes every 8 s, so another Remote knows this one is still running the game. */
function checkIn() {
    if (!hosting || !G) return; lastHb = Date.now();
    L.RT().save("rooms/" + G.code + "/s/_hb", { hb: lastHb, host: G.host, tk: +G.tk || 0 }).catch(() => {});
}
/** Wickwood, Crow's Nest and Harbor Glass: the scoreboard, this Remote's backup and its check-in, together in one save, at most every 10 seconds and only when something changed. */
const own = () => !!G && !!OWN[G.game], rulesOf = () => OWN[G.game];
let wickT = 0, lastWick = 0, wrapNote = false;
/** Harbor Glass: every window a student fires waits here until the teacher puts it up (js/glassDesk.js). Only this Remote and the board can read the drawings. */
const desk = makeDesk({ el, btn, name: (id) => (P(id) ? P(id).nm : ""), changed: () => { if (G && G.status === "play") wickSave(true); else { flushStage(false); saveHost(false); } bump(); panel(); } });
const glass = () => !!G && G.game === "glass";
/** Cloudstead: an island a student sends waits here the same way (js/steadDesk.js). An island put up is saved right away, also after the game. */
const islands = makeIslands({ el, btn, name: (id) => (P(id) ? P(id).nm : ""), changed: () => { if (G && G.status === "play") wickSave(true); else { flushStage(false); saveHost(false); const l = deskOut(); if (l.length) L.RT().many(l).catch(() => islands.again()); } bump(); panel(); }, redraw: () => panel() });
const stead = () => !!G && G.game === "stead";
/** Lighthouse Defense: every cove stops for the same Big Questions, by the clock. What the board shows of the one that is on: the question, then its answer and how many got it. */
const cove = () => !!G && G.game === "cove", BIGS = (mins) => (mins >= 15 ? 3 : mins >= 8 ? 2 : mins >= 4 ? 1 : 0), coveOpts = () => ({ neg: G.opts.neg !== false, big: BIGS(+G.opts.mins || 0), bk: +G.code || 1, secs: (+G.opts.mins || 0) * 60 });
let bigWas = "";
function bigNow() {
    if (!cove() || G.status !== "play" || !G.ends || G.wrap) return null; const s = VC.fresh(G.qs.length, 1, coveOpts()), left = (G.ends - (+G.paused || Date.now())) / 1000;
    for (let j = +G.bj || 0; j < s.bg; j++) { const on = VC.bigAt(s, j) - 3, q = G.qs[VC.bigIx(s, j)]; if (!q || left > on || left < on - VC.BIG_S - 12) continue; if (left > on - VC.BIG_S) return { j, t: q.q, ...(q.ch ? { ch: q.ch } : {}) }; const L1 = q.ch ? "ABCDE"[q.ch.indexOf(q.a)] : ""; return { j, t: q.q, a: (L1 ? L1 + ". " : "") + q.a, n: (G.bn || [])[j] || 0 }; } return null;
}
function coveTick() { if (!cove()) return; const b = bigNow(), k = b ? b.j + (b.a ? "a" : "q") : ""; if (k !== bigWas) { if (/a$/.test(bigWas)) G.bj = parseInt(bigWas, 10) + 1; bigWas = k;   // shown once, even if time is added later
        if (G.status === "play") wickSave(true); } }
/** Rounds: G.rds is the list, G.rd the one that is on (or just ended). Its settings are copied into G.opts, so each round runs as that game does on its own. */
const rounds = () => stead() && Array.isArray(G.rds), roundNow = () => G.rds[G.rd], lastRound = () => G.rd >= G.rds.length - 1, resting = () => !!G && G.status === "rest";
/** The questions, or the kinds of build, of the round that is on. */
const nowQs = () => (rounds() ? G.qs.slice(roundNow().from, roundNow().from + roundNow().n) : G.qs);
const print = () => stead() && G.opts.way === "print", builds = makeBuilds({ el, btn, mathEl: (tag, cls, text) => { const e = el(tag, cls); e.append(V.mathText(text)); return e; } });   // Blueprints: the build is the answer (js/steadPrints.js)
const war = () => stead() && G.opts.way === "battle", judge = makeJudge({ el, btn, name: (id) => (P(id) ? P(id).nm : ""), desk: islands, mathEl: (tag, cls, text) => { const e = el(tag, cls); e.append(V.mathText(text)); return e; },
    changed(tell) { if (tell) send(everyone()); else flushStage(false); saveHost(true); const l = deskOut(); if (l.length) L.RT().many(l).catch(() => islands.again()); bump(); panel(); } });   // Build Battle. tell: the winners went up or came down, so each student hears about their own stars. Every star is saved at once, so a reload never loses one
/** Cloudstead: a missed one on the board (js/steadTeach.js). G.rt is the one that is up. room: the students' pages have to hear it too. Nothing here saves to Firestore. */
const teach = makeTeach({ el, btn, ui: () => L.ui, mathEl: (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, V.mathText)); return e; }, walks: walkOut,
    changed(room) { if (!G || !hosting) return; if (room) { send(new Set(["room"])); saveHost(true); } else { flushStage(false); saveHost(false); } bump(); panel(); } });
/** How a question from the bank is worked out, step by step (js/walkBank.js, with the teacher's own wording), or null. Loaded only when a question goes up. */
async function walkOut({ q, a }) {
    const wb = await import("./walkBank.js?v=16"), same = (x) => String(x == null ? "" : x).trim().replace(/\s+/g, " "), item = (await wb.loadWalkItems()).find((x) => same(x.q).slice(0, 600) === same(q) && same(x.a).slice(0, 200) === same(a)), w = item && wb.walkOf(item); if (!w || !w.ok) return null;
    const s = wb.withEdits(w, A().walkEdits ? A().walkEdits(item.id) : null); return JSON.stringify(s.steps).length <= 24000 ? { steps: s.steps, cols: s.cols || 3 } : null;
}
/** The desk of the game that is on, or null: windows or islands. */
const deskNow = () => (glass() ? desk : stead() ? islands : null);
/** soon: the teacher just put a window up or took one down, so the board hears within a second or so. */
function wickSave(soon) {
    if (soon) { clearTimeout(wickT); wickT = 0; }
    if (wickT) return;
    wickT = setTimeout(() => {
        wickT = 0; if (!hosting || !own() || G.status !== "play" || !awake()) return; lastWick = lastHb = lastHost = lastStage = Date.now(); SV = stageDoc();
        L.RT().many([{ path: "rooms/" + G.code + "/v", data: SV }, { path: "rooms/" + G.code + "/s/_host", data: hostCopy() }, { path: "rooms/" + G.code + "/s/_hb", data: { hb: lastHb, host: G.host, tk: +G.tk || 0 } }, ...deskOut()]).catch((e) => { if (deskNow()) deskNow().again(); note = "Could not save the game (" + why(e) + ")."; panel(); });
        A().redraw();
    }, Math.max(0, (soon ? 1200 : WICK_MS) - (Date.now() - lastWick)));
}
/** New drawings, and islands put up, not saved yet: each goes to the database once, in a save this Remote was making anyway. */
const deskOut = () => (deskNow() ? deskNow().out("rooms/" + G.code + "/s/") : []);
/** The board's scoreboard (rooms/{code}/v): at most once a second. */
function flushStage(now) {
    if (!hosting || !G) return;
    if (own() && G.status === "play" && !now) { wickSave(); return; }
    stageDirty = true;
    if (!now && stageT) return;
    clearTimeout(stageT); stageT = 0;
    const go = () => {
        stageT = 0; if (!hosting || !G || !stageDirty || !awake()) return; stageDirty = false; lastStage = Date.now();
        SV = stageDoc(); L.RT().save("rooms/" + G.code + "/v", SV).catch(() => {}); A().redraw();
    };
    if (now) go(); else stageT = setTimeout(go, Math.max(0, STAGE_MS - (Date.now() - lastStage)));
}
function roomDoc() {
    return { kind: "arena", owner: A().store().rooms.uid(), status: resting() ? "play" : G.status, ...(resting() ? { rest: 1 } : {}), title: G.title, per: G.per || "", mode: G.mode, names: G.mode === "roster" ? G.names : [], taken: G.taken || [],
        game: G.game, fmt: G.fmt, ends: G.ends || 0, paused: +G.paused || 0, wrap: G.wrap ? 1 : 0, off: own() ? net.off : 0, fs: G.opts.fs !== false, snd: G.opts.snd !== false, work: own() && G.opts.work !== false, ...(G.game === "glass" ? { theme: G.opts.theme || "" } : G.game === "stead" ? { build: G.opts.build || "", ...(print() || war() ? { way: G.opts.way } : {}), ...(rounds() ? { rd: roundDoc() } : {}), ...(G.rt ? { rt: TE.roomOf(G.rt) } : {}) } : {}), at: Date.now() };
}
/** What every screen is told about the rounds: which one this is, how many, how many problems count in it, and the list. */
const roundDoc = () => ({ i: G.rd, n: G.rds.length, of: roundNow().of, l: RD.brief(G.rds) });
const everyone = () => { const s = new Set(Object.keys(G.players)); s.add("room"); return s; };
let joinT = 0, joinOut = new Set();
/** Send the room and each named student's view, then mark the copies to save. */
function send(out, now) {
    if (!G || !hosting) return;
    if (!awake()) { owed = true; return; }
    if (own() && G.status === "lobby" && !now) {   // Dec 21: a class joining Wickwood: everyone who came in within the same second is answered in one save
        out.forEach((x) => joinOut.add(x)); if (!joinT) joinT = setTimeout(() => { joinT = 0; const o = joinOut; joinOut = new Set(); if (hosting && G) send(o, true); }, 1000); bump(); return;
    }
    if (out.size) {
        const ord = rankedIds(), list = [], named = [];
        if (out.has("room")) list.push({ path: "rooms/" + G.code, data: roomDoc() });
        out.forEach((id) => { if (id !== "room" && P(id)) list.push({ path: "rooms/" + G.code + "/s/" + id, data: view(id, ord) }); });
        if (!own() && G.status === "play") { G.sv = (+G.sv || 0) + 1; out.forEach((id) => { if (id !== "room" && P(id)) list.push({ path: "rooms/" + G.code + "/s/_p_" + id, data: keptOf(P(id), G.sv, sh() ? boardOf(P(id)) : null) }); }); }   // Dec 24: the referee's record, for a Remote that takes over (only the teacher can read it)
        // Dec 18: the class waiting room shows only names on rooms/{code}/roster, and only this screen writes it (js/buddyLobby.js).
        Object.keys(G.players).forEach((id) => { const p = P(id); if (p.rn !== p.nm) { p.rn = p.nm; named.push(p); list.push({ path: "rooms/" + G.code + "/roster/" + id, data: p.nm }); } });
        L.RT().many(list).catch((e) => { named.forEach((p) => { p.rn = ""; });   // Dec 21: not saved, so the next send tries those names again
            note = "Could not reach the students' devices (" + why(e) + ")."; panel(); });
    }
    saveHost(!own() && G.status === "play" && out.has("room")); flushStage(false); if (out.has("room")) bump(); else soon();   // someone joined, left or moved during play: in the saved copy at once
}
function sendErr(id, msg) { L.RT().save("rooms/" + G.code + "/s/" + id, { n: Date.now(), err: msg, status: G.status }).catch(() => {}); }

/* ---------- the referee ---------- */
const P = (id) => (G && G.players ? G.players[id] : null);
const sh = () => AC.shared(G.game, G.fmt);
const teamOf = (p) => AC.TEAMS[Math.max(0, Math.min(AC.TEAMS.length - 1, +p.tm || 0))];
const kidOf = (p) => (p && p.pk && PF ? PF[p.pk] || null : null);
const lvOf = (id) => { const k = kidOf(P(id)); return k ? PC.levelOf(k) : 0; };
const rankedIds = () => AC.ranked(Object.keys(G.players).map((id) => Object.assign({ id }, G.players[id])));
const teammates = (p) => Object.keys(G.players).filter((x) => (+P(x).tm || 0) === (+p.tm || 0));
const rosterShort = () => V.shortNames((A().rosters()[G.per] || []).filter(Boolean));
const qOf = (p) => G.qs[p.ord[p.qn % p.ord.length]];
function order() { const o = G.qs.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
function newBoard(rg) {
    if (G.game === "drop") return { c: AC.emptyDrop(), nx: AC.bag(rg) + AC.bag(rg), pc: 0 };
    if (cove()) return VC.fresh(G.qs.length, rg.r, coveOpts());
    if (rounds()) return SC.fresh(roundNow().n, rg.r, { md: G.opts.way, ks: G.opts.ks, lv: G.opts.ks.map(() => G.opts.blv || 1), of: roundNow().of, rn: G.rd });
    if (own()) return rulesOf().fresh(G.qs.length, rg.r, print() || war() ? { md: G.opts.way, ks: G.opts.ks, lv: G.opts.ks.map(() => G.opts.blv || 1) } : G.opts.hot);
    if (G.game === "merge") return { c: AC.newMerge(rg), sc: 0, bt: 1, rs: 0, mv: 0 };
    return { c: AC.emptyGrid(), m: "", sc: 0, bc: 0, bm: 0 };
}
function teamBoard(t) {
    G.tb = G.tb || {};
    if (!G.tb[t]) { const rg = { r: AC.seed() }; G.tb[t] = Object.assign(newBoard(rg), { rg }); }
    return G.tb[t];
}
const boardOf = (p) => (sh() ? teamBoard(+p.tm || 0) : p.b);
function feed(f) { G.feed = (G.feed || []).concat([Object.assign({ t: Date.now() }, f)]).slice(-14); }

function handle(id, d, out) {
    let p = P(id); const fresh = !p;
    if (!p) { p = join(id, d, out); if (!p) return; }
    if (typeof d.fs === "string" && d.fs !== p.fs && FSC.parse(d.fs)) p.fs = d.fs;   // times out of full screen (teacher only)
    const a = own() ? null : d.a;   // Wickwood's answers come in its list (d.tl)
    if (a && (+a.n || 0) > (+p.sa || 0)) { p.sa = +a.n; answer(id, p, a, out); }
    if (own()) { if (stead() && G.rt && G.rt.e && d.a && TE.hear(G, p, d.a)) { flushStage(false); saveHost(false); bump(); } if (stead() && typeof d.img === "string" && (!rounds() || islandOf(d.img) === p.b.sd)) islands.hear(G, id, d.img); const had = p.b && p.b.en, news = wickHear(id, p, d); if (!fresh && !news && !(resting() && p.b.en !== had)) return; out.add(id); return; }   // Dec 21: nothing goes back for a drop-off; the scoreboard shows it
    const mv = d.mv;
    if (mv && (+mv.n || 0) > (+p.mn || 0)) {
        AC.decMoves(G.game, mv.d, +mv.n).forEach((m) => { if (m.n > p.mn) { p.mn = m.n; move(id, p, m, out); } });
        p.mn = Math.max(p.mn, +mv.n);
    }
    out.add(id);
}
/** Which island a build is of: the number in it (js/steadBlocks.js). In Rounds everyone gets a new island each round, so one left over from the last round is never taken for this one's. */
const islandOf = (text) => parseInt(text.split(".")[1], 36) >>> 0;
/** A short name for one saved list, to tell the same list from a new one that ends at the same count. */
function listKey(t) { const d = String(t.d || ""); let h = 5381; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 33) ^ d.charCodeAt(i)) >>> 0; return (+t.n || 0) + "." + h.toString(36); }
/** Wickwood, Crow's Nest and Harbor Glass: a student's list of what happened since their last save. Every answer, spark, find and price is worked out again here. True when they need a new copy of their game. */
function wickHear(id, p, d) {
    if (typeof d.lk === "string" && d.lk && Buddy.validLook(d.lk) && d.lk !== p.lk) p.lk = d.lk;
    const t = d.tl; if (!t || !p.b || (G.status !== "play" && !resting()) || (rounds() && (RD.roundOf(+t.n || 0) !== G.rd || p.jr))) return false; const key = listKey(t); if (key === p.tn) return false; p.tn = key;   // the same list again (their entry changed for another reason)
    const K = rulesOf(), nest = G.game === "mast", was = nest ? p.b.lap * 10 + p.b.z : p.b.up ? p.b.up.l : 0, secs = (Date.now() - Math.max(+G.t0 || 0, +p.at || 0)) / 1000;
    const here = (performance.now() - (L.p0 || 0)) / 1000;   // here: since this page began or took over the game, by a clock nobody can set back
    const most = Math.max(K.answersBy(secs), K.answersBy(here), G.rs ? p.b.n + K.answersBy(here) : 0);   // G.rs: another Remote (its own clock) had it before
    const ok = (L.anySpeed || K.answersIn(p.b, t) <= most) && K.catchUp(p.b, t, nowQs(), (r) => {
        if (r.k === "a" && stead() && r.ok) { if (!p.tc) G.tot = (+G.tot || 0) + (+r.gain || 0); if (r.gift) feed({ k: "gift", who: id, v: r.gift.k }); }   // every block a student earns raises the class tower
        if (r.k === "b") {   // a blueprint: the first try is the answer, and a second one that's right is a fix
            if (r.ok && !p.tc) G.tot = (+G.tot || 0) + r.gain; const l = p.lg || []; if (r.ok && war() && !p.tc && p.b.bd === p.b.ks.length) feed({ k: "rules", who: id });
            if (!r.first) { const x = war() ? l.filter((q) => q.i === r.q).pop() : l[l.length - 1]; if (x && x.i === r.q && !x.ok) x.fx = r.ok ? 1 : 0; return; }
            p.lg = l.concat([r.ok ? { i: r.q, ok: 1, t: r.t } : { i: r.q, ok: 0, t: r.t, y: SC.wordsOf(r.t, r.typed).slice(0, 90), ...(r.typed.length <= 200 ? { b: r.typed } : {}), ...(print() ? { m: TE.nameIt(r.t, r.typed) } : {}) }]).slice(-150); return;   // m: which of the common mistakes it was, for going over one with the class
        }
        if (r.k === "a") { if (r.ok && r.shown) return;   // they had just been shown this one's answer: it counts as right in the game, not toward their profile
            p.lg = (p.lg || []).concat([r.ok ? { i: r.q, ok: 1 } : { i: r.q, ok: 0, y: String(r.typed).slice(0, 40) }]).slice(-150); }
        else if (r.k === "q") { if (r.ok && !p.tc) { G.bn = G.bn || []; G.bn[r.j] = (G.bn[r.j] || 0) + 1; } p.lg = (p.lg || []).concat([r.ok ? { i: r.q, ok: 1 } : { i: r.q, ok: 0, y: String(r.typed).slice(0, 40) }]).slice(-150); }   // a Big Question counts on their profile like any other
        else if (r.k === "w") { if (r.held && !p.tc) G.tot = (+G.tot || 0) + 1; if (r.level) feed({ k: "cove", who: id, v: p.b.wv }); }
        else if (r.k === "f") { if (!p.tc) G.tot = (+G.tot || 0) + 1; desk.add(G, id, r.art); feed({ k: "win", who: id, v: r.n }); }
        else if (r.k === "t") { if (!p.tc) G.tot = (+G.tot || 0) + r.n; }
        else if ((r.k === "d" || r.k === "m") && !p.tc) G.tot = (+G.tot || 0) + (+r.gain || 0);   // a teacher who joins in never adds to the class's own total
    });
    if (rounds()) RD.sums(p); else { p.sc = p.b.sc; p.r = p.b.r; p.n = p.b.n; p.st = p.b.st; p.best = p.b.best; }
    if (nest) { if (p.b.lap * 10 + p.b.z > was && (p.b.z !== 1 || p.b.lap > Math.floor(was / 10))) feed(p.b.lap > Math.floor(was / 10) ? { k: "bell", who: id, v: p.b.lap } : { k: "deck", who: id, v: p.b.z }); }
    else if (p.b.up && p.b.up.l > was) feed({ k: "lan", who: id, v: p.b.up.l });
    const lit = Math.max(+G.lit || 0, K.litOf(G.tot, G.goal || 1)); if (lit > (+G.lit || 0)) { G.lit = lit; feed({ k: "lamp", v: lit }); }
    if (!ok) { p.rz = (+p.rz || 0) + 1; return true; }   // the list didn't fit: their page starts again from this copy
    return false;
}
function join(id, d, out) {
    const tch = d.tp != null && d.ni == null && !d.nm;
    if (!tch && d.ni == null && !d.nm) return null;
    if (G.status === "done") { sendErr(id, "This game has ended."); return null; }
    let nm = "", ni = -1, pk = "";
    if (tch) {   // Dec 18: Teacher sign-in. The hub server checks the PIN; the teacher plays with no profile, so nothing is saved.
        if (Object.values(G.players).some((x) => x.tc)) { sendErr(id, "A teacher is already playing in this game."); return null; }
        const r = TJ.okPin(d.tp) ? TJ.check(id, d.tp, () => { if (hosting && G && PL0[id] && !P(id)) { const o = new Set(); handle(id, PL0[id], o); send(o); } }) : { msg: "Your PIN is 4 to 8 numbers." };
        if (!r) return null;
        if (!r.ok) { sendErr(id, r.msg); return null; }
        nm = TJ.nameFor(r.nm, G.players);
    } else if (G.mode === "roster") {
        ni = Math.floor(+d.ni); nm = G.names[ni] || "";
        const holder = Object.keys(G.players).find((k) => G.players[k].ni === ni);
        if (!nm || holder) { sendErr(id, nm ? "That name is taken. Pick yours, or ask your teacher to free it." : "Pick your name from the list."); return null; }
        pk = PC.kidKey(nm);
    } else {
        nm = V.cleanTyped(d.nm); if (!nm) { sendErr(id, "Type your first name and last initial."); return null; }
        const names = rosterShort(), at = PC.matchRoster(nm, names);
        if (at >= 0) {
            nm = names[at]; pk = PC.kidKey(nm);
            if (Object.values(G.players).some((x) => x.pk === pk)) { sendErr(id, nm + " is already playing. Ask your teacher to free that name."); return null; }
        } else {
            const used = new Set(Object.values(G.players).map((x) => x.nm.toLowerCase())); let k = 2; const base = nm;
            while (used.has(nm.toLowerCase())) nm = base + " " + k++;
        }
    }
    const kid = pk && PF ? PF[pk] : null, rg = { r: AC.seed() };
    const p = G.players[id] = { nm, ni, pk, ...(tch ? { tc: 1 } : {}), no: (G.no = (+G.no || 0) + 1), av: 0, sc: 0, r: 0, n: 0, st: 0, best: 0, lg: [], ord: order(), qn: 0, sa: 0, mn: 0, tk: 0, cd: 0, ms: 0,
        ko: 0, to: 0, gs: 0, gr: 0, ln: 0, lb: "", tm: 0, sn: 0, fb: null, ev: null, at: Date.now(), rg };
    p.av = kid && Number.isInteger(kid.av) && kid.av < PC.avatarsOpen(kid.xp) ? kid.av : Math.floor(Math.random() * Math.min(V.AVATARS.length, PC.avatarsOpen(kid ? kid.xp : 0)));
    if (!sh()) p.b = newBoard(rg);
    if (rounds()) { p.rp = Array(G.rd).fill(null); if (resting()) p.jr = 1; }   // a round they weren't there for shows as a dash, never as a zero
    if (own()) { p.lk = kid && kid.lk && Buddy.validLook(kid.lk) ? kid.lk : Buddy.seedLook(nm); if (G.game === "wick" && !tch && G.status === "play" && G.t0 && (+G.tot || 0) < (+G.goal || 0)) { const now = +G.paused || Date.now(); G.goal = (+G.goal || 0) + WC.lateShare(G.ends ? (G.ends - now) / 60000 : Math.max(3, 10 - (now - G.t0) / 60000)); } }   // Dec 22: only what they can still bring, and never once the valley is lit
    if (ni >= 0) G.taken = (G.taken || []).concat([ni]);
    seat(id, out);
    feed({ k: "join", who: id }); out.add("room");
    return p;
}
/** Put a new student in a team or a match. In the waiting room, until the teacher moves someone, everyone is mixed again by level. */
function seat(id, out) {
    const p = P(id);
    if (paint()) { if (G.fmt === "teams") { G.tn = 2; p.tm = PCL.side(G.players, id); } if (G.status !== "lobby") { PCL.place(G.players, id, G.fmt === "teams"); PCL.mates(G.players, p.mt).forEach((x) => out.add(x)); } return; }
    if (G.fmt === "teams") {
        if (G.status === "lobby" && !G.tmHand) { const r = AC.mixTeams(Object.keys(G.players), lvOf, G.rg); G.tn = r.tn; Object.keys(r.tm).forEach((x) => { P(x).tm = r.tm[x]; }); Object.keys(G.players).forEach((x) => out.add(x)); }
        else { const tm = {}; Object.keys(G.players).forEach((x) => { if (x !== id) tm[x] = +P(x).tm || 0; }); const r = AC.joinTeam(tm, G.tn || 0); G.tn = r.tn; p.tm = r.t; teammates(p).forEach((x) => out.add(x)); }
        if (sh() && G.status !== "lobby") teamBoard(+p.tm || 0);
    } else if (G.fmt === "duel") {
        if (G.status === "lobby" && !G.pmHand) { G.matches = AC.pairUp(Object.keys(G.players), lvOf, G.rg); Object.keys(G.players).forEach((x) => out.add(x)); }
        else { G.matches = AC.joinMatch(G.matches, id); (AC.matchOf(G.matches, id) || []).forEach((x) => out.add(x)); }
    }
}
function answer(id, p, a, out) {
    const now = Date.now(), nk = (msg) => { p.fb = { n: +a.n, nk: msg }; };
    if (G.status !== "play") nk("The game isn't taking answers right now.");
    else if (G.paused) nk("The game is paused. Submit again when your teacher starts it.");
    else if ((+p.cd || 0) > now) nk("Two misses in a row. Look it over, then submit in " + Math.ceil((p.cd - now) / 1000) + " s.");
    else if (+a.q !== p.qn) nk("That question already moved on. Here is your next one.");
    else {
        const q = qOf(p), typed = CK.readText(a.t, q.ch), ok = V.checkAnswer(q, typed), qi = p.ord[p.qn % p.ord.length], add = AC.PER_RIGHT[G.game] || 1;
        p.n++; p.lg = (p.lg || []).concat([ok ? { i: qi, ok: 1 } : { i: qi, ok: 0, y: String(typed).slice(0, 40) }]).slice(-150);
        if (ok) { p.r++; p.st++; p.best = Math.max(p.best, p.st); p.tk += add; p.ms = 0; }
        else { p.st = 0; p.ms = (+p.ms || 0) + 1; if (p.ms >= 2) { p.cd = now + AC.COOL_S * 1000; p.ms = 0; } }
        p.fb = { n: +a.n, ok: ok ? 1 : 0, y: String(typed).slice(0, 40), a: ok ? "" : String(q.a).slice(0, 80), add: ok ? add : 0 };
        p.qn++;
    }
    out.add(id);
}
/** One move. A move that can't happen (no moves earned, a piece that isn't theirs, a cell already open) changes nothing. */
function move(id, p, m, out) {
    if (G.status !== "play" || G.paused) return;
    if (G.game === "drop") dropMove(id, p, m, out);
    else if (G.game === "merge") mergeMove(id, p, m, out);
    else gridMove(id, p, m, out);
}
/** Who sees a change to this student's board: them, their opponent(s), or their team. */
function tell(id, out) {
    out.add(id); const p = P(id); if (!p) return;
    if (G.fmt === "duel") (AC.matchOf(G.matches, id) || []).forEach((x) => out.add(x));
    else if (G.fmt === "teams") teammates(p).forEach((x) => out.add(x));
}
function dropMove(id, p, m, out) {
    const b = p.b; if (p.tk < 1 || m.p !== b.nx[0]) return;
    const res = AC.place(b.c, m.p, m.r, m.x); if (!res) return;
    p.tk--; b.pc++; b.nx = b.nx.slice(1); if (b.nx.length < 7) b.nx += AC.bag(p.rg);
    p.sc += AC.PIECE_PTS;
    if (res.top) { topOut(id, p, "", out); return; }
    b.c = res.b;
    if (res.lines) {
        const n = Math.min(4, res.lines), s = G.fmt === "ffa" ? 0 : AC.SENT[n];
        p.ln += res.lines; p.sc += AC.LINE_PTS[n];
        feed({ k: "line", who: id, n: res.lines, s });
        if (s) attack(id, p, s, out);
    }
    tell(id, out);
}
/** Garbage lines from a clear: to the opponent (1v1) or an opposing team's board (Teams), whoever has had the fewest. */
function attack(id, p, n, out) {
    let cands = [];
    if (G.fmt === "duel") cands = (AC.matchOf(G.matches, id) || []).filter((x) => x !== id && P(x));
    else if (G.fmt === "teams") cands = Object.keys(G.players).filter((x) => (+P(x).tm || 0) !== (+p.tm || 0));
    if (!cands.length) return;
    const t = AC.pickTarget(cands.sort(() => Math.random() - 0.5), (x) => P(x).gr), q = P(t);
    const res = AC.addGarbage(q.b.c, n, Math.floor(AC.rnd(p.rg) * AC.DW));
    q.gr += n; p.gs += n; q.lb = id;
    if (res.top) topOut(t, q, id, out);
    else { q.b.c = res.b; q.ev = { k: "g", n, by: p.nm, at: Date.now() }; tell(t, out); }
}
/** A board too full to take a piece starts fresh (its score stays). The opponent, or the student who sent the last
    garbage line from another team, gets the KO points. */
function topOut(id, p, by, out) {
    p.b.c = AC.emptyDrop(); p.to++;
    let win = by;
    if (!win && G.fmt === "duel") {
        const opp = (AC.matchOf(G.matches, id) || []).filter((x) => x !== id && P(x));
        win = opp.length === 1 ? opp[0] : opp.includes(p.lb) ? p.lb : "";
    } else if (!win && G.fmt === "teams") win = p.lb && P(p.lb) && (+P(p.lb).tm || 0) !== (+p.tm || 0) ? p.lb : "";
    p.lb = "";
    const w = win ? P(win) : null;
    if (w) { w.ko++; w.sc += AC.KO_PTS; w.ev = { k: "ko", at: Date.now() }; feed({ k: "ko", who: win }); tell(win, out); }
    p.ev = { k: "reset", at: Date.now(), by: w ? w.nm : "" };
    tell(id, out);
}
function mergeMove(id, p, m, out) {
    if (p.tk < 1) return;
    const s = sh(), b = boardOf(p), rg = s ? b.rg : p.rg, res = AC.slide(b.c, m.d);
    if (!res || !res.moved) return;
    p.tk--; b.c = AC.spawn(res.b, rg); p.sc += res.gain; b.mv = (+b.mv || 0) + 1;
    if (s) { b.sc = (+b.sc || 0) + res.gain; b.lm = { nm: p.nm, d: m.d, at: Date.now() }; }
    const top = AC.bestTile(b.c);
    if (top > (+b.bt || 0)) { b.bt = top; if (top >= 6) feed({ k: "tile", who: id, t: s ? +p.tm || 0 : -1, v: top }); }   // 64 and up
    if (AC.stuck(b.c)) { b.rs = (+b.rs || 0) + 1; b.c = AC.newMerge(rg); (s ? teammates(p) : [id]).forEach((x) => { P(x).ev = { k: "full", at: Date.now() }; }); }
    tell(id, out);
}
function gridMove(id, p, m, out) {
    const s = sh(), b = boardOf(p), rg = s ? b.rg : p.rg;
    if (m.a === "f") { const f = AC.flag(b.c, m.i); if (f == null) return; b.c = f; tell(id, out); return; }   // flags are free
    if (p.tk < 1) return;
    const res = AC.dig(b.c, b.m, m.i, rg); if (!res) return;
    p.tk--; b.c = res.pub; b.m = res.mines;
    if (res.boom) { b.bm = (+b.bm || 0) + 1; p.ev = { k: "boom", at: Date.now() }; }
    else { p.sc += res.got; if (s) b.sc = (+b.sc || 0) + res.got; }
    if (s) b.lm = { nm: p.nm, at: Date.now(), i: m.i };
    if (res.clear) {
        b.bc = (+b.bc || 0) + 1; p.sc += AC.CLEAR_PTS; if (s) b.sc += AC.CLEAR_PTS;
        feed({ k: "clear", who: id, t: s ? +p.tm || 0 : -1 });
        b.c = AC.emptyGrid(); b.m = "";
        (s ? teammates(p) : [id]).forEach((x) => { P(x).ev = { k: "clear", at: Date.now() }; });
    }
    tell(id, out);
}

/* ---------- what each screen may see ---------- */
/** A board for a student's screen: never the mines. */
function boardView(b) {
    if (!b || own()) return null;
    if (G.game === "drop") return { c: b.c, nx: String(b.nx || "").slice(0, 2) };
    if (G.game === "merge") return { c: b.c, bt: +b.bt || 0, rs: +b.rs || 0, sc: +b.sc || 0, lm: b.lm || null };
    return { c: b.c, bc: +b.bc || 0, sc: +b.sc || 0, lm: b.lm || null };
}
/** Teams with their score, best first: { t, ic, nm, sc, ids }. A shared board's score is the team's score. */
function teamRows() {
    const ts = [];
    for (let t = 0; t < Math.max(1, +G.tn || 0); t++) {
        const ids = Object.keys(G.players).filter((id) => (+P(id).tm || 0) === t); if (!ids.length) continue;
        const sc = sh() ? +((G.tb && G.tb[t] && G.tb[t].sc) || 0) : rounds() ? RD.teamScore(ids.map((id) => [P(id).b ? RD.scores(P(id)) : [], P(id).n])) : ids.reduce((a, id) => a + P(id).sc, 0);
        ts.push({ t, ic: AC.TEAMS[t][0], nm: AC.TEAMS[t][1], sc, ids });
    }
    return ts.sort((a, b) => b.sc - a.sc || a.t - b.t);
}
function livePf(p) {
    if (G.opts.prof === false || !p.pk || PF == null) return null;
    const kid = kidOf(p), g = gainOf(p), r = PC.applyGain(kid, g, PC.dayOf()), s = PC.summary(r.kid);
    s.gx = g.xp + PC.XP.lock * r.locks.length; s.gb = g.bank; return s;
}
/** Every answer this game, by its place in G.qs: in Rounds the finished rounds' too. */
const answersOf = (p) => (rounds() ? RD.answers(p, roundNow().from) : p.lg || []);
const gainOf = (p) => PC.vaultGain({ nm: p.nm, lg: answersOf(p), c: 0, best: p.best }, G.qs);
function results(p) {
    const l = answersOf(p).slice(rounds() ? -80 : -40);
    return l.map((x) => { if (x.t) { const t = SC.taskOf(x.t); return x.ok ? { t: t.say, ok: 1 } : { t: t.say, ok: 0, b: 1, y: x.y || "", a: t.how }; } const q = G.qs[x.i]; return q ? (x.ok ? { t: q.q, ok: 1 } : { t: q.q, ok: 0, y: x.y || "", a: String(q.a).slice(0, 80) }) : null; }).filter(Boolean);
}
/** What a student's place line depends on: their place, how many play, their team's score and place. */
function sumKey(id) {
    const p = P(id); if (!p) return "";
    let k = rankedIds().findIndex((x) => x.id === id) + "/" + Object.keys(G.players).length;
    if (G.fmt === "teams") { const ts = teamRows(), at = ts.findIndex((t) => t.t === (+p.tm || 0)); k += "|" + at + "/" + ts.length + ":" + (ts[at] ? ts[at].sc : 0); }
    return k;
}
function view(id, ord) {
    const p = P(id), rank = ord.findIndex((x) => x.id === id) + 1, q = G.status === "play" ? qOf(p) : null;
    p.sk = sumKey(id);
    p.sn = (+p.sn || 0) + 1;
    const v = { n: p.sn, k: "arena", hk: +G.tk || 0, status: G.status, title: G.title, game: G.game, fmt: G.fmt, nm: p.nm, av: p.av, ends: G.ends || 0, paused: +G.paused || 0,
        sc: p.sc, r: p.r, of: p.n, st: p.st, best: p.best, rank, players: ord.length, tk: p.tk, cd: +p.cd || 0, mn: p.mn, ko: p.ko, ln: p.ln, to: p.to,
        q: q ? { n: p.qn, c: q.c, t: q.q, f: F.formOf(q), ch: q.ch || null } : null, fb: p.fb || null, ev: p.ev || null, me: boardView(boardOf(p)), opp: null, tm: null };
    if (own()) { v.no = p.no; v.lk = p.lk || ""; v.rank = 1 + ord.filter((x) => x.sc > p.sc).length; v.rz = +p.rz || 0; v.q = null; if (print() || war()) v.way = G.opts.way; if (rounds()) { v.rn = G.rd; v.rd = { ...roundDoc(), was: p.o ? p.o.sc : 0, s: RD.scores(p), ...(G.status === "done" ? { fin: finalUp() ? 1 : 0 } : {}) }; if (resting()) v.wt = p.jr ? { jr: 1 } : { way: G.opts.way, ct: p.b.ct, sc: p.b.sc }; } if (cove() && G.fmt === "duel") v.rv = (AC.matchOf(G.matches, id) || []).filter((x) => x !== id && P(x)).map((x) => P(x).no); if (G.status === "play") { v.wk = p.b; if (stead()) { v.mins = +G.opts.mins || 0; v.build = G.opts.build || ""; } v.qs = nowQs().map((x, i) => rulesOf().hide(x, i, F.formOf(x))); } else if (G.status === "done") v.wt = cove() ? { wv: p.b.wv, all: +G.tot || 0 } : G.game === "glass" ? { wn: p.b.wn, all: +G.tot || 0 } : G.game === "stead" ? { ...(war() ? { bt: judge.mine(G, id), build: G.opts.build || "" } : { op: p.b.op }), pc: Math.min(100, Math.floor((100 * (+G.tot || 0)) / Math.max(1, +G.goal || 1))) } : G.game === "mast" ? { ft: p.b.all, hi: p.b.hi, lap: p.b.lap, np: p.b.np, lit: +G.lit || 0, all: +G.tot || 0 } : { tot: p.b.tot, dr: p.b.dr, up: p.b.up, lit: +G.lit || 0, all: +G.tot || 0 }; }
    if (paint() && G.status === "play" && p.mt) v.pp = { mt: p.mt, teams: G.fmt === "teams", seats: PCL.seats(G.players, p.mt, G.fmt === "teams"), skill: G.opts.skill || "med", names: G.fmt === "teams" ? [AC.TEAMS[0][1], AC.TEAMS[1][1]] : null };
    if (paint() && G.status === "done") v.wt = { tg: p.b.tg };
    if (G.fmt === "duel") v.opp = (AC.matchOf(G.matches, id) || []).filter((x) => x !== id && P(x)).map((x) => { const o = P(x); return { nm: o.nm, av: o.av, sc: o.sc, ko: o.ko, ln: o.ln, b: boardView(o.b) }; });
    if (G.fmt === "teams") {
        const ts = teamRows(), at = ts.findIndex((t) => t.t === (+p.tm || 0)), me = ts[at];
        v.tm = me ? { t: me.t, ic: me.ic, nm: me.nm, sc: me.sc, rank: at + 1, of: ts.length, mates: me.ids.filter((x) => x !== id).map((x) => P(x).nm) } : null;
    }
    if (G.status === "done") v.res = results(p);
    v.pf = G.status === "done" ? p.pres || livePf(p) : p.pk && PF ? { lv: kidOf(p) ? PC.levelOf(kidOf(p)) : 0 } : null;
    return v;
}
/** Rounds: the final scores are up. After a Build Battle they wait until the teacher has picked the best build. */
const finalUp = () => G.status === "done" && (!war() || !!(G.jd && G.jd.st === 2));
/** The name the board shows: the student's, or "Player 3" when names are off the board (a team player in Teams). */
function boardName(id) {
    const p = P(id); if (!p) return "";
    if (G.opts.board) return p.nm;
    return G.fmt === "teams" ? "A " + teamOf(p)[1].replace(/s$/, "") + " player" : "Player " + p.no;
}
/** The board shows wins only: rows cleared, KOs, big tiles, cleared grids. Never a miss, a dug mine or who got knocked out. */
function feedText(f) {
    const who = boardName(f.who) || "Someone", team = (t) => (AC.TEAMS[t] ? AC.TEAMS[t][0] + " " + AC.TEAMS[t][1] : who);
    if (f.k === "line") return who + " cleared " + (f.n === 1 ? "a row" : f.n + " rows") + (f.s ? " · sent " + f.s + (f.s === 1 ? " line" : " lines") : "");
    if (f.k === "ko") return who + " scored a KO! +" + AC.KO_PTS;
    if (f.k === "tile") return (f.t >= 0 ? team(f.t) : who) + " made a " + AC.tileOf(f.v) + "!";
    if (f.k === "clear") return (f.t >= 0 ? team(f.t) : who) + " cleared a grid! +" + AC.CLEAR_PTS;
    if (f.k === "lan") return who + " opened " + WC.AREAS[Math.max(0, f.v - 1)].n;
    if (f.k === "deck") return f.v >= MC.LEVELS_N ? who + " made it to the Crow's Nest!" : who + " reached " + MC.placeName(f.v * MC.LEVEL_FT, 0).replace(/^The /, "the ");
    if (f.k === "bell") return who + " rang the bell!";
    if (f.k === "lamp" && G.game === "mast") return "Together: higher than " + MC.MARKS[Math.min(MC.MARKS.length, f.v) - 1][0] + "!";
    if (f.k === "cove") return who + " popped the Grand Balloon on wave " + f.v + "!";
    if (f.k === "lamp" && G.game === "cove") return f.v >= VC.LAMPS ? "The whole harbor is lit!" : "";
    if (f.k === "win") return who + (f.v > 1 ? " lit window " + f.v : " lit a first window");
    if (f.k === "lamp" && G.game === "stead") return f.v >= SC.LAMPS ? "The class tower is lit!" : "The class tower is " + f.v * 10 + "% built";
    if (f.k === "rules") return who + " met every math rule";
    if (f.k === "gift") return who + " got " + ({ fly: "wings", fill: "the Fill tool", grow: "more land", mirror: "the Mirror tool", pet: "a new friend" }[f.v] || "a gift");
    if (f.k === "lamp" && G.game === "glass") return f.v >= GC.LAMPS ? "The whole harbor is lit!" : "";
    if (f.k === "lamp") return f.v >= WC.LAMPS ? "The whole valley is lit!" : "Lamp " + f.v + " of " + WC.LAMPS + " is on";
    if (f.k === "round") return f.v;
    if (f.k === "start") return "Game on!";
    if (f.k === "end") return "Game over";
    return "";
}
const STAGE_FEED = new Set(["line", "ko", "tile", "clear", "lan", "lamp", "deck", "bell", "win", "gift", "cove", "rules", "round", "start", "end"]);
/** A board for the projected screen: a dug mine shows like a flag, so no one's miss is on the board. */
const stageBoard = (b) => (!b ? "" : G.game === "grid" ? String(b.c).replace(/x/g, "f") : String(b.c));
function statOf(p) { return own() ? {} : G.game === "drop" ? { ln: p.ln, ko: p.ko } : G.game === "merge" ? { bt: p.b ? +p.b.bt || 0 : 0 } : { bc: p.b ? +p.b.bc || 0 : 0 }; }
function stageDoc() {
    const ord = rankedIds(), s = sh(), duelBoards = (G.matches || []).length <= 8;
    G.vn = (+G.vn || 0) + 1;
    const d = { n: G.vn, code: G.code, status: G.status, title: G.title, game: G.game, fmt: G.fmt, ends: G.ends || 0, paused: +G.paused || 0, names: !!G.opts.board, np: ord.length,
        feed: (G.feed || []).filter((f) => STAGE_FEED.has(f.k)).slice(-6).map((f) => ({ t: f.t, k: f.k, x: feedText(f) })).filter((f) => f.x) };
    if (G.fmt === "ffa") d.lead = ord.slice(0, 10).map((p, i) => Object.assign({ nm: boardName(p.id), sc: p.sc, av: p.av }, statOf(p), i < 6 && !own() ? { b: stageBoard(p.b) } : {}));
    if (G.fmt === "duel") d.duels = (G.matches || []).map((m) => m.filter((id) => P(id)).map((id) => Object.assign({ nm: boardName(id), sc: P(id).sc, ko: P(id).ko }, statOf(P(id)), duelBoards && !own() ? { b: stageBoard(P(id).b) } : {}))).filter((m) => m.length);
    if (G.fmt === "teams") d.teams = teamRows().map((t) => Object.assign({ t: t.t, ic: t.ic, nm: t.nm, sc: t.sc, n: t.ids.length }, s ? { b: stageBoard(teamBoard(t.t)), x: G.game === "merge" ? +teamBoard(t.t).bt || 0 : +teamBoard(t.t).bc || 0 } : { x: t.ids.reduce((a, id) => a + P(id).ln, 0) }, G.status === "lobby" && G.opts.board ? { m: t.ids.map((id) => P(id).nm) } : {}));
    // Wickwood: a short row for everyone, [number, name, look, points, area, lantern, how much of their list is in]. Both the board and the students' maps read it. Harbor Glass: windows lit and right answers toward the next one, in place of area and lantern. Crow's Nest: height and climbs done. Cloudstead: right answers and crates opened. Lighthouse Defense: waves held, the last Big Question, and the towers in a few letters.
    if (own() && G.status !== "lobby") { d.tot = +G.tot || 0; d.goal = +G.goal || 1; d.lit = +G.lit || 0; d.kd = ord.map((p) => (paint() ? [p.no, boardName(p.id), p.lk || "", p.sc, p.b.tg, +p.tm || 0, p.b.en] : cove() ? [p.no, boardName(p.id), p.lk || "", p.sc, p.b.wv, p.b.lb, p.b.en, VC.writeCove(p.b)] : G.game === "mast" ? [p.no, boardName(p.id), p.lk || "", p.sc, p.b.hi, p.b.lap, p.b.en] : glass() ? [p.no, boardName(p.id), p.lk || "", p.sc, p.b.wn, Math.min(p.b.ht, p.b.need), p.b.en] : stead() ? [p.no, boardName(p.id), p.lk || "", p.sc, p.b.r, print() || war() ? p.b.bd : p.b.op, p.b.en] : [p.no, boardName(p.id), p.lk || "", p.sc, p.b.n || p.b.dr ? p.b.z : -1, p.b.up.l, p.b.en])); }
    if (glass()) Object.assign(d, desk.stage(G, (id) => [boardName(id), P(id).no]));   // the windows the teacher put up: their numbers and names, never a drawing
    if (war()) Object.assign(d, judge.stage(G, (id) => (P(id) ? boardName(id) : "")), { build: G.opts.build || "", way: "battle", bd: ord.reduce((a, p) => a + (+p.b.bd || 0), 0) });   // Build Battle: nothing until the teacher starts judging
    else if (stead()) Object.assign(d, islands.stage(G, (id) => (P(id) ? boardName(id) : "")), { build: G.opts.build || "" }, print() ? { way: "print", bd: ord.reduce((a, p) => a + (+p.b.bd || 0), 0) } : {});   // the islands the teacher put up: their numbers and names, never a build
    if (stead() && G.rt) d.rt = TE.boardOf(G);   // a missed one the teacher is going over: only what the step it is on shows
    if (rounds()) { d.rd = roundDoc(); if (finalUp()) { d.fin = 1; if (war() && G.jd.win.length) d.best = RD.bestOf(G.opts.build); } }
    if (cove() && G.status !== "lobby") { d.neg = G.opts.neg === false ? 0 : 1; const b = bigNow(); if (b) d.big = b; if (G.fmt === "duel") d.pairs = (G.matches || []).map((m) => m.filter((id) => P(id)).map((id) => P(id).no)); }
    if (G.status === "lobby" && G.opts.board && G.fmt === "ffa") d.who = ord.map((p) => p.nm);
    return d;
}

/* ---------- teacher moves ---------- */
async function open() {
    if (busy) return;
    if (!L.rtOk()) { note = "Live Arena runs on the live game database, and this Remote can't reach it right now. Check the Wi-Fi, then try again."; panel(); return; }
    if (L.vaultOn()) { note = "A Vault Raid room is open. Close it first."; panel(); return; }
    const rr = draft.game === "stead" && draft.way === "rounds", bw = draft.game === "stead" && draft.way === "battle", bp = bw || (draft.game === "stead" && draft.way === "print"), ks = bp ? picked() : [];
    if (rr) { const bad = rdesk.problem(RD.inOrder(draft.rds), A().S.period, gradeNow()); if (bad) { note = bad; panel(); return; } }
    if (bp && !ks.length) { note = bw ? "Pick at least one math rule first." : "Pick at least one kind of blueprint first."; panel(); return; }   // bw: Build Battle. bp: either one that needs no question set
    const plan = rr ? RD.inOrder(draft.rds) : [], meta = rr ? { id: "", title: plan.length + (plan.length === 1 ? " round" : " rounds") } : bp ? { id: "", title: bw ? "Build Battle" : "Blueprints" } : L.setMeta(); if (!meta) { note = "Pick a question set first."; panel(); return; }
    busy = "open"; note = ""; panel();
    try {
        const all = [], rds = rr ? await makeList(plan, all) : null, { set, qs } = rr ? { set: null, qs: all } : bp ? { set: null, qs: kindLines(draft.way, ks) } : await L.setQuestions(meta);   // Blueprints have no questions: one line for each kind, for the topics on profiles
        const a = A(), per = a.S.period, roster = (a.rosters()[per] || []).filter(Boolean), names = draft.names === "roster" ? V.shortNames(roster) : [];
        if (draft.names === "roster" && !names.length) throw new Error("There is no class list for " + per + " period. Add one on the Rosters page, or let students type a name.");
        const R = L.RT(); let code = "";
        for (let i = 0; i < 6 && !code; i++) { const c = V.newRoomCode(); try { if (!(await R.get("rooms/" + c))) code = c; } catch (e) { code = c; } }
        if (!code) throw new Error("Could not find a free game code. Try again.");
        G = { v: 1, kind: "arena", code, status: "lobby", title: (set && set.title) || meta.title || "Review", setId: meta.id, per, game: draft.game, fmt: draft.fmt, qs, mode: draft.names, names, taken: [],
            opts: { mins: draft.mins, board: draft.board, prof: draft.prof, snd: draft.snd, fs: draft.fs, work: !bp && !rr && draft.work !== false, ...(rr ? { wk: draft.work !== false ? 1 : 0 } : draft.game === "glass" ? { hot: draft.hot, theme: draft.theme.trim().slice(0, 80) } : draft.game === "cove" ? { neg: draft.neg !== false } : draft.game === "paint" ? { skill: draft.skill || "med" } : draft.game === "stead" ? (bw ? { way: "battle", ks, blv: draft.wlv, build: draft.build.trim().slice(0, 80) } : bp ? { way: "print", ks, blv: draft.blv } : { build: draft.build.trim().slice(0, 80) }) : {}) }, players: {}, matches: [], tn: 0, tmHand: 0, pmHand: 0, tb: {}, feed: [], ends: 0, t0: 0, paused: 0,
            no: 0, rg: { r: AC.seed() }, host: L.page, tk: Date.now(), at: Date.now() };
        if (rr) { G.rds = rds; G.rd = 0; G.gr = gradeNow(); useRound(); }
        await R.save("rooms/" + code, roomDoc());
        await R.save("rooms/" + code + "/s/_qs", { qs });
        hosting = true; beat = Date.now(); owed = false; PF = null; desk.clear(); islands.clear(); builds.clear(); judge.clear();
        if (G.opts.prof !== false) { try { PF = await loadKids(a.store().rooms, per); } catch (e) { PF = {}; } }
        await savePtr(); if (!bp && !rr) L.keepSet(per, meta.id); L.fbOff();
        watchStage(code); listen(); saveHost(true); flushStage(true); checkIn(); tab = "players"; sel = "";
    } catch (e) { note = e && e.message && !e.code ? e.message : "Could not open the room (" + why(e) + ")."; G = null; hosting = false; PT = null; }
    busy = ""; panel(); A().redraw();
}
/** One line for each kind of build: it has no question text, only a name and a standard, for the topics on profiles. */
const kindLines = (way, ks) => ks.map((k) => ({ q: bookOf(way).KINDS[k].n, a: "", c: bookOf(way).stdOf(k), ch: null, f: "" }));
/** Rounds: from the set-up's list to a game's. Each round's questions go on the end of qs, the whole game's list. */
async function makeList(plan, qs) {
    const per = A().S.period, gr = gradeNow(), got = new Map(), out = [];
    for (const r of plan) {
        let lines, title = "", set = "", ks = []; if (r.way === "free") { const m = rdesk.setOf(r, per); if (!m) throw new Error("Pick a question set first."); if (!got.has(m.id)) got.set(m.id, await L.setQuestions(m)); const x = got.get(m.id); lines = x.qs; set = m.id; title = (x.set && x.set.title) || m.title || "your set"; } else { ks = rdesk.picks(r, gr); lines = kindLines(r.way, ks); }
        out.push({ way: r.way, mins: r.mins, of: r.way === "battle" ? ks.length : r.way === "free" ? RD.fitTo(r.of || RD.countFor("free", r.mins), lines.length) : r.of || RD.countFor("print", r.mins), ks, lv: r.lv, build: String(r.build || "").trim().slice(0, 80), set, title, gr, from: qs.length, n: lines.length }); qs.push(...lines);
    }
    return out;
}
/** The round that is on, copied to where each of the three games keeps its settings. */
function useRound() { const r = roundNow(); Object.assign(G.opts, { way: r.way, ks: r.ks, blv: r.lv, build: r.build, mins: r.mins, work: r.way === "free" && !!G.opts.wk }); }
/** The class tower is one for the whole game: what every round together should bring. */
function roundGoal() { G.goal = G.rds.reduce((a, r) => a + SC.goalFor(G.gn, r.mins, { way: r.way, n: r.ks.length }), 0); }
/** The next round. Everyone's score so far is kept, and everyone gets a new island and new problems; nobody joins again. */
function nextRound() {
    if (!G || !resting() || lastRound() || nx) return; const from = roundNow().from; G.rt = null; Object.values(G.players).forEach((p) => { delete p.ty; }); Object.values(G.players).forEach((p) => RD.bank(p, from));
    G.rd++; useRound(); islands.clear(); builds.clear(); judge.clear(); G.ws = []; G.gb = G.gh = 0; delete G.jd; G.feed = [];
    Object.values(G.players).forEach((p) => { p.rg = { r: AC.seed() }; p.b = newBoard(p.rg); p.tn = ""; RD.sums(p); });
    G.status = "play"; G.t0 = Date.now(); L.p0 = performance.now(); G.rs = 0; G.wrap = 0; G.paused = 0; G.ends = G.t0 + G.opts.mins * 60000; sel = ""; tab = G.game; endArm = 0;
    feed({ k: "round", v: "Round " + (G.rd + 1) + ": " + RD.nameOf(G.opts.way) }); send(everyone()); saveHost(true); flushStage(true); panel();
}
/** The game stops after the round that just ended. The rounds not played are dropped, so the scores are out of what was played. */
function stopHere() { if (!G || !resting()) return; nx = null; G.rds = G.rds.slice(0, G.rd + 1); G.title = G.rds.length + (G.rds.length === 1 ? " round" : " rounds"); roundGoal(); endArm = 0; finish(); }
/** During the break: the next round, changed. Its questions are added to the whole game's list, so every answer already in keeps its place. */
const NEXT_WAIT = 12000;   // slow Wi-Fi: say so instead of leaving the teacher on "Saving…"
let nx = null;
async function keepNext() {
    if (!nx || busy) return; const k = G.rd + 1, code = G.code, bad = rdesk.needs(nx, A().S.period, G.gr); if (bad) { note = bad + " first."; panel(); return; } const mine = nx, still = () => nx === mine && G && G.code === code && resting() && G.rd + 1 === k; busy = "next"; note = ""; panel();
    try { const add = [], out = await Promise.race([makeList([mine], add), new Promise((ok) => setTimeout(ok, NEXT_WAIT))]); if (!still()) return; if (!out) throw new Error("That set is taking a while to load. Tap Done to try again, or leave the round as it was."); const [r] = out; r.from = G.qs.length; G.qs = G.qs.concat(add); L.RT().save("rooms/" + code + "/s/_qs", { qs: G.qs }).catch(() => {}); G.rds[k] = r; nx = null; roundGoal(); send(everyone()); saveHost(true); flushStage(true); }
    catch (e) { note = e && e.message && !e.code ? e.message : "Could not change the round (" + why(e) + "). Try again."; } finally { if (busy === "next" && (nx === mine || !nx)) { busy = ""; panel(); } }
}
function start() {
    if (!G || G.status !== "lobby") return;
    G.status = "play"; G.t0 = Date.now(); L.p0 = performance.now(); G.ends = G.opts.mins ? G.t0 + G.opts.mins * 60000 : 0; sel = ""; if (deskNow()) tab = G.game;
    if (sh()) teamRows().forEach((t) => teamBoard(t.t));
    if (own()) { G.tot = 0; G.lit = 0; G.goal = G.game === "mast" ? 0 : rulesOf().goalFor(Object.values(G.players).filter((p) => !p.tc).length, G.opts.mins, { way: G.opts.way, n: (G.opts.ks || []).length }); }
    if (rounds()) { G.gn = Object.values(G.players).filter((p) => !p.tc).length; roundGoal(); }
    if (paint()) PCL.assign(G.players, G.fmt === "teams");
    feed({ k: "start" }); savePtr(); send(everyone()); saveHost(true); flushStage(true); panel();
}
function setPause(on) {
    if (!G || G.status !== "play" || G.wrap) return;
    if (on && !G.paused) G.paused = Date.now();
    else if (!on && G.paused) {
        const gap = Date.now() - G.paused; G.paused = 0;
        if (G.ends) G.ends += gap;
        Object.values(G.players).forEach((p) => { if ((+p.cd || 0) > 0) p.cd += gap; });
    }
    send(everyone()); saveHost(true); flushStage(true); panel();
}
function addTime(mins) { if (!G || G.status !== "play" || !G.ends || G.wrap) return; G.ends += mins * 60000; endArm = 0; send(everyone()); saveHost(true); flushStage(true); panel(); }
/** Is this Remote connected now, and how far is its clock from the database's? Heard from the database itself, once a Wickwood room is open. */
const net = { on: null, off: 0, asked: false };
function hearNet() {
    if (net.asked) return; net.asked = true;
    rtdb().then(async (d) => { if (!d) return; const R = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"); let seen = false;
        R.onValue(R.ref(d, ".info/connected"), (s) => { const on = s.val() === true; net.on = on ? true : seen ? false : null; if (on) seen = true; });
        R.onValue(R.ref(d, ".info/serverTimeOffset"), (s) => { const was = net.off; net.off = Math.round(+s.val() || 0);
            if (hosting && G && own() && G.status !== "done" && Math.abs(net.off - was) > 500) send(new Set(["room"])); });   // students' clocks follow this one
    }).catch(() => { net.asked = false; });
}
const online = () => net.on !== false && !(typeof navigator !== "undefined" && navigator.onLine === false);
/** Wickwood: stop every clock (each student's page hears "wrap" and sends what it has), then give the last drop-offs a few
    seconds to arrive. A Remote that lost the Wi-Fi waits until it's back, so nobody's last minutes are dropped. */
function wrapUp() {
    if (!G || G.status !== "play" || G.wrap) return; G.wrap = Date.now(); if (G.paused) { G.paused = 0; }
    if (!G.ends || G.ends > Date.now()) G.ends = Date.now(); endArm = 0; send(new Set(["room"])); panel();
}
function end() {
    if (!G || G.status !== "play") return;
    if (own() && !G.wrap) { wrapUp(); return; }
    if (rounds() && !lastRound()) {   // the break: nothing is saved to Firestore, and nobody has to join again
        G.status = "rest"; G.wrap = G.ends = G.paused = 0; endArm = 0; sel = ""; nx = null; feed({ k: "round", v: "Round " + (G.rd + 1) + " is done" }); const l = deskOut(); if (l.length) L.RT().many(l).catch(() => islands.again()); send(everyone()); saveHost(true); flushStage(true); panel(); return;
    }
    finish();
}
function finish() {
    G.status = "done"; G.rt = null; endArm = 0; feed({ k: "end" }); if (deskNow()) { tab = G.game; const l = deskOut(), k = deskNow(); if (l.length) L.RT().many(l).catch(() => k.again()); }
    savePtr(); send(everyone()); saveHost(true); flushStage(true); panel();
    saveProfiles();
}
async function close(auto) {
    const code = (G && G.code) || (PT && PT.code); if (!code || closing) return;
    closing = true; busy = "close"; panel();
    try {
        if (hosting) stopHost();
        const R = L.RT();
        let there = true; try { there = !!(await R.get("rooms/" + code)); } catch (e) { there = true; }
        if (there) { await R.clear("rooms/" + code + "/s"); await R.clear("rooms/" + code + "/p"); await R.del("rooms/" + code); }
        await A().store().save("games/arena", { v: 1, status: "none", at: Date.now() });
        G = null; PT = null; SV = null; nx = null; rdesk.close(); watchStage(""); watchHb(""); note = auto ? "A Live Arena game left open for a day was closed. Its names and scores are deleted." : ""; sel = ""; endArm = 0;
    } catch (e) { note = "Could not close the room (" + why(e) + "). Try again."; }
    closing = false; busy = ""; panel(); A().redraw();
}
function removePlayer(id) {
    const p = P(id); if (!p) return;
    const yard = paint() ? p.mt : 0; delete G.players[id]; if (deskNow()) deskNow().drop(G, id); if (p.ni >= 0) G.taken = (G.taken || []).filter((i) => i !== p.ni);
    const out = new Set(["room"]);
    if (G.fmt === "duel") { const m = AC.matchOf(G.matches, id) || []; G.matches = AC.leaveMatch(G.matches, id); m.forEach((x) => { if (x !== id) out.add(x); }); }
    if (G.fmt === "teams") {
        if (!paint() && G.status === "lobby" && !G.tmHand && Object.keys(G.players).length) { const r = AC.mixTeams(Object.keys(G.players), lvOf, G.rg); G.tn = r.tn; Object.keys(r.tm).forEach((x) => { P(x).tm = r.tm[x]; }); }
        Object.keys(G.players).forEach((x) => out.add(x));
    }
    if (yard) PCL.mates(G.players, yard).forEach((x) => out.add(x));
    if (sel === id) sel = "";
    const room = "rooms/" + G.code;
    L.RT().many([{ path: room + "/s/" + id, del: true }, { path: room + "/p/" + id, del: true }, { path: room + "/roster/" + id, del: true }]).catch(() => {});
    send(out); panel();
}
/** 1v1: new opponents for everyone, as few repeats as can be helped. Scores and boards stay. */
function rePair() {
    if (!G || G.fmt !== "duel" || G.status === "done") return;
    G.matches = G.status === "lobby" && !G.pmHand ? AC.rePair(Object.keys(G.players), G.matches, G.rg) : AC.rePair(Object.keys(G.players), G.matches, G.rg);
    G.pmHand = 1; sel = ""; send(everyone()); panel();
}
/** 1v1 waiting room: tap one name, then another, to swap them. */
function tapPair(id) {
    if (!sel || sel === id || !P(sel)) { sel = sel === id ? "" : id; panel(); return; }
    G.matches = AC.swapIn(G.matches, sel, id); G.pmHand = 1; sel = ""; send(everyone()); panel();
}
function moveTeam(id) {
    const p = P(id); if (!p || G.fmt !== "teams" || G.status !== "lobby") return;
    if (paint()) { p.tm = p.tm === 1 ? 0 : 1; G.tmHand = 1; send(everyone()); panel(); return; }
    const n = Object.keys(G.players).length, most = Math.min(AC.TEAMS.length, (G.tn || 1) + (n > AC.TEAM_MAX * (G.tn || 1) ? 1 : 0));
    p.tm = ((+p.tm || 0) + 1) % Math.max(1, most); G.tn = Math.max(G.tn || 1, p.tm + 1); G.tmHand = 1;
    send(everyone()); panel();
}
function remixTeams() {
    if (!G || G.fmt !== "teams" || G.status !== "lobby") return;
    if (paint()) { const ids = Object.keys(G.players).sort(() => Math.random() - 0.5); ids.forEach((x, i) => { P(x).tm = i % 2; }); G.tn = 2; }
    else { const r = AC.mixTeams(Object.keys(G.players), lvOf, G.rg); G.tn = r.tn; Object.keys(r.tm).forEach((x) => { P(x).tm = r.tm[x]; }); } G.tmHand = 0;
    send(everyone()); panel();
}
/** Game over: each roster student's answers go on their profile (XP, banked coins, topic locks), once a game. */
async function saveProfiles() {
    if (!G || G.opts.prof === false || G.pfSaved || G.pfBusy) return;
    const gains = {}, who = {};
    Object.keys(G.players).forEach((id) => { const p = P(id); if (!p.pk || !p.n) return; gains[p.nm] = gainOf(p); who[p.nm] = id; });
    if (!Object.keys(gains).length) { G.pfSaved = true; panel(); return; }
    G.pfBusy = true; panel();
    const code = G.code;
    try {
        const out = await creditProfiles(A().store().rooms, G.per, gains);
        if (!G || G.code !== code) return;
        if (out.kids) PF = out.kids;
        Object.entries(out.res).forEach(([nm, r]) => { const p = P(who[nm]); if (p) p.pres = Object.assign({}, r.sum, { gx: gains[nm].xp + PC.XP.lock * r.locks.length, gb: gains[nm].bank, nl: r.locks, nb: r.badges, saved: 1 }); });
        G.pfSaved = true; note = ""; send(everyone());
    } catch (e) { note = "Could not save to student profiles (" + why(e) + "). Tap Save to profiles to try again."; }
    if (G) { delete G.pfBusy; saveHost(true); }
    panel();
}

/* ---------- the clock ---------- */
const clockLeft = (d) => (d && d.status === "play" && d.ends ? Math.max(0, d.ends - (+d.paused || Date.now())) : -1);
function clockText(d) {
    const left = clockLeft(d);
    if (left < 0) return d && d.status === "play" ? (d.paused ? "Paused" : "No time limit") : "";
    return (d.paused ? "Paused · " : "") + Math.floor(left / 60000) + ":" + ("0" + Math.floor((left % 60000) / 1000)).slice(-2);
}
export function tickArena() {
    if (!L) return;
    const now = Date.now();
    if (hosting && G && awake()) {
        if (G.status === "play" && G.wrap) { if (!online()) { G.wrap = now; if (!wrapNote) { wrapNote = true; note = "Time is up. This Remote is offline: the final scores come in as soon as the Wi-Fi is back."; panel(); } } else { if (wrapNote) { wrapNote = false; note = ""; panel(); } if (now - G.wrap > WICK_WRAP) end(); } }
        else if (G.status === "play" && G.ends && !G.paused && now >= G.ends) end();
        coveTick();
        if (running(G) && now - lastHb > (own() && G.status !== "lobby" ? 15000 : HB_MS)) checkIn();
        // Places and team scores move when other students score: every few seconds, tell the students whose place changed.
        if (G.status === "play" && !own() && now - lastRank > 4000) { lastRank = now; const out = new Set(); rankedIds().forEach((x) => { if (P(x.id).sk !== sumKey(x.id)) out.add(x.id); }); if (out.size) send(out); }
    }
    // The Remote running the game stopped checking in (closed, asleep, off the Wi-Fi): this Remote carries on.
    if (PT && hbFor && !hosting && !resuming && L.isRemote() && running(PT) && now - hbSeen > (OWN[PT.game] ? 40000 : STALE)) { hbSeen = now; resume(); }
    if (PT && L.isRemote() && !hosting && !busy && !closing && now - (+PT.at || 0) > LEFT_OPEN) close(true);
    if (endArm && now - endArm > 4000) { endArm = 0; panel(); }
    if (closeArm && now - closeArm > 4000) { closeArm = 0; panel(); }
    const d = hosting && G ? G : SV, c = document.getElementById("arenaClock"), pc = document.getElementById("arenaPClock");
    if (d && (c || pc)) {
        const t = clockText(d), left = clockLeft(d);
        // Dec 24: write the time only when it changes. This runs 4 times a second, and each write made the browser recheck every square of the boards on the page.
        const put = (e, x) => { if (e.textContent !== x) e.textContent = x; };
        if (c) { put(c, t.replace("Paused · ", "")); c.classList.toggle("hot", left >= 0 && left < 30000 && !d.paused); c.classList.toggle("paused", !!d.paused); }
        if (pc) { put(pc, t); pc.classList.toggle("long", t.length > 5); }
    }
}

/* ---------- the board's sound ---------- */
const CUES = { start: "start", round: "start", line: "box", ko: "crack", tile: "pop", clear: "win", end: "win" };
let heardT = -1, lastPhase = "";
export function arenaSound() {
    const d = SV;
    if (!PT || !d) { heardT = -1; lastPhase = ""; return { phase: "", cues: [], song: "vault" }; }
    const t = Date.now(), phase = d.status === "lobby" ? "lobby" : d.status !== "play" ? "" : d.paused ? "paused" : d.ends && d.ends > t && d.ends - t <= 30000 ? "rush" : "play";
    const list = d.feed || [], newest = list.reduce((m, f) => Math.max(m, +f.t || 0), 0), cues = [];
    if (heardT < 0) heardT = newest;
    else { list.filter((f) => (+f.t || 0) > heardT && CUES[f.k]).slice(-3).forEach((f) => cues.push(CUES[f.k])); heardT = Math.max(heardT, newest); if (phase === "rush" && lastPhase === "play") cues.push("rush"); }
    lastPhase = phase;
    return { phase, cues, song: "vault" };
}

/* ---------- drawing boards (the projected screen and the Remote) ---------- */
/** Piece colours: the site's own palette (sky, amber, lilac, mint, pale amber, blue, ice), garbage in the muted ink. */
export const DROP_COLORS = { 1: "#7FAEDD", 2: "#F2B33D", 3: "#C9A2F2", 4: "#7FE0A8", 5: "#FFE3A3", 6: "#6EA8FF", 7: "#BFE6FF", 8: "#55627F" };
function dropSvg(c) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 " + AC.DW + " " + AC.DH); s.setAttribute("class", "arsvg"); s.setAttribute("aria-hidden", "true"); s.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", AC.DW); bg.setAttribute("height", AC.DH); bg.setAttribute("rx", ".25"); bg.setAttribute("class", "arsvgbg"); s.append(bg);
    for (let i = 0; i < c.length; i++) {
        if (c[i] === ".") continue;
        const r = document.createElementNS(NS, "rect"); r.setAttribute("x", (i % AC.DW) + 0.06); r.setAttribute("y", Math.floor(i / AC.DW) + 0.06);
        r.setAttribute("width", ".88"); r.setAttribute("height", ".88"); r.setAttribute("rx", ".14"); r.setAttribute("fill", DROP_COLORS[c[i]] || "#7FAEDD"); s.append(r);
    }
    return s;
}
function mergeGrid(c) {
    const g = el("div", "armg"); g.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i++) { const e = parseInt(c[i], 36) || 0, t = el("i", "t" + Math.min(e, 12), e ? String(AC.tileOf(e)) : ""); if (e >= 10) t.classList.add("sm"); g.append(t); }
    return g;
}
function gridCells(c) {
    const g = el("div", "argg"); g.setAttribute("aria-hidden", "true");
    for (let i = 0; i < AC.GN; i++) { const ch = c[i], t = el("i", ch === "." ? "cv" : ch === "f" ? "fl" : "op n" + ch, ch === "f" ? "⚑" : /[1-8]/.test(ch) ? ch : ""); g.append(t); }
    return g;
}
export function miniBoard(game, c) {
    if (!c) return el("div", "armini none");
    const w = el("div", "armini " + game); w.append(game === "drop" ? dropSvg(c) : game === "merge" ? mergeGrid(c) : gridCells(c)); return w;
}
const statText = (game, x) => (game === "drop" ? (x.ln || 0) + (x.ln === 1 ? " row" : " rows") + (x.ko ? " · " + x.ko + " KO" : "") : game === "merge" ? (x.bt ? "best " + AC.tileOf(x.bt) : "") : (x.bc || 0) + (x.bc === 1 ? " grid" : " grids"));

/* ---------- the projected board ---------- */
const RULES = {
    drop: "Answer right to get a piece. Place it to clear rows. In 1v1 and Teams, every row you clear sends a garbage line to an opponent.",
    merge: "Every right answer earns " + AC.PER_RIGHT.merge + " swipes. Slide the tiles: two the same make one bigger tile. Build the biggest tile you can.",
    paint: "Paintball on the pier. Aim, movement and reload timing win. Two hits freeze a player, one to the head, and a right answer brings them back. Paint runs out, and only a right answer fills the tank.",
    wick: "Walk the dark valley. Right answers at spark stones earn sparks. Spend a spark to gather glow, carry it to the Beacon, and buy upgrades. Together you light the valley.",
    mast: "Climb the tallest ship ever built, block by block. Every right answer earns " + MC.JUMPS + " jumps. Fall and you only lose time, never points. Ring the bell at the top, then climb again.",
    stead: "Every student builds on their own 3D island. Building is free, and every right answer brings a crate of new blocks. Together the class raises a tower. You check each island before it shows here.",
    cove: "Balloons with numbers float toward each student's lighthouse. They build and upgrade defenses that bring every number to 0, where it pops. Popping pays coins, and one right answer opens two waves. In 1v1, both coves stop for the same Big Questions, and the quickest right answer picks an extra.",
    rounds: "Every round is a different game on your own 3D island, and every round is worth 100. Each problem counts once, so take your time and get it right. Your score carries from round to round.",
    battle: "Everyone builds the same theme on their own 3D island, and has to make the math rules true along the way. The game checks the math. Your teacher gives stars for the look. Stars never change the points.",
    print: "Solve the math by building it. Read your blueprint, build the answer on your own 3D island, then check it. Two tries at each. Every right build raises the class tower.",
    glass: "Draw a stained glass window. Every right answer wins a power: a move that repeats the drawing, or a new color or brush. A few right answers fire the window. The teacher checks each one before it goes up on the board.",
    grid: "Every right answer earns " + AC.PER_RIGHT.grid + " digs. Open the safe squares; the numbers tell how many mines touch a square. Flag the mines. Clear the grid for +" + AC.CLEAR_PTS + ".",
};
const FMT_LINE = { ffa: "Everyone races for the top of the leaderboard.", duel: "Head to head: you play one classmate.", teams: "Teams play together. Your team's score is everyone's." };
export function drawArenaStage(st) {
    const a = A(), d = SV, game = (d && d.game) || (PT && PT.game) || "drop", fmt = (d && d.fmt) || (PT && PT.fmt) || "ffa";
    st.append(a.header("Live Arena", AC.gameIcon(game) + " " + AC.gameName(game) + " · " + AC.fmtName(fmt) + (d && d.rd && (d.status === "play" || d.status === "rest") ? " · Round " + (d.rd.i + 1) + " of " + d.rd.n + ": " + d.rd.l[d.rd.i][0] : (PT && PT.title) ? " · " + PT.title : "")));
    const body = el("div", "gbody vr arstage g-" + game + " f-" + fmt);
    if (!d) { const e = el("div", "empty"); e.append(el("b", null, "Getting the game…")); body.append(e); st.append(body); return; }
    if (d.status === "lobby") lobbyStage(body, d);
    else if (d.status === "play") playStage(body, d);
    else doneStage(body, d);
    if (d.status === "play" && d.paused) { const pz = el("div", "vrpaused"); pz.append(el("b", null, "Paused"), el("span", null, "Eyes up here")); body.append(pz); }
    st.append(body);
}
function lobbyStage(body, d) {
    const join = el("div", "vrjoin vrlobby"), how = el("div", "vrhow");
    how.append(el("p", "vrlab", "Go to"), el("p", "vrurl", L.ui.joinUrl()), el("p", "vrlab", "Game code"), el("p", "vrcode", d.code.slice(0, 3) + " " + d.code.slice(3)));
    const qr = el("div", "vrqr"), scan = el("div", "vrscan"); qr.append(L.ui.qrSvg(d.code), el("p", null, "Scan to join"));
    scan.append(qr, el("p", "vrrule", RULES[d.rd ? "rounds" : d.way || d.game] + (d.rd ? "" : d.way === "battle" && d.fmt === "ffa" ? "" : " " + FMT_LINE[d.fmt]))); if (d.rd) { const l = el("ol", "rdlob"); d.rd.l.forEach(([, m, t]) => { const x = el("li"); x.append(el("b", null, t), el("small", null, m + " minutes")); l.append(x); }); scan.append(l); } else if (d.way === "battle") scan.append(el("p", "vrrule sdtheme0", "Theme: " + (d.build || "build anything")));
    how.append(scan);
    const who = el("div", "vrwho"); who.append(el("p", "vrcount", d.np + (d.np === 1 ? " player is in" : " players are in")));
    if (d.fmt === "duel" && d.duels && d.duels.length && d.names) {
        const box = el("div", "arpairs"); d.duels.forEach((m) => { const c = el("div", "arpair"); m.forEach((x, i) => { if (i) c.append(el("i", null, "vs")); c.append(el("b", null, x.nm)); }); box.append(c); }); who.append(box);
    } else if (d.fmt === "teams" && d.teams && d.teams.length) {
        const box = el("div", "arteamsl"); d.teams.forEach((t) => { const c = el("div", "arteamc"); c.append(el("b", null, t.ic + " " + t.nm), el("span", null, (t.m || []).join(", ") || t.n + (t.n === 1 ? " player" : " players"))); box.append(c); }); who.append(box);
    } else if (d.who && d.who.length) {
        const chips = el("div", "vrchips"); d.who.forEach((n) => chips.append(el("span", "vrchip", n))); who.append(chips);
    } else who.append(el("p", "vrwait", d.np ? "Get ready…" : "Names show here as students join."));
    join.append(how, who); body.append(join);
}
function clockBox() { const box = el("div", "vrclockbox"), c = el("p", "vrclock", clockText(SV).replace("Paused · ", "")); c.id = "arenaClock"; box.append(el("p", "vrlab", "Time left"), c); return box; }
function feedBox(d) {
    const fd = el("div", "vrfeed"); fd.append(el("p", "vrlab", "Latest"));
    (d.feed || []).slice().reverse().forEach((f) => fd.append(el("p", "vrf " + (f.k === "ko" ? "crack" : f.k === "line" || f.k === "clear" ? "goal" : "event"), f.x)));
    if (!(d.feed || []).length) fd.append(el("p", "vrf", OWN[d.game] ? "The big moments show here." : "Rows, KOs and big moves show here."));
    return fd;
}
/** Every matchup fits on the board (Dec 18: a class of 25 on a 1920 x 1080 board cut off the last two rows). The cards'
    text shrinks step by step, down to under half size; the cards move to three columns on their own once they fit.
    The size found is used again at once on the next redraw (the board redraws about once a second), so it doesn't flicker. */
let duelFit = { k: "", f: 1 };
function fitDuels(cards, n) {
    const key = n + "@" + window.innerWidth + "x" + window.innerHeight;
    if (duelFit.k === key) cards.style.fontSize = duelFit.f + "em";
    let busy = false;
    const go = () => {
        if (!cards.isConnected) { if (ro) ro.disconnect(); return; }
        if (busy) return; busy = true;
        const over = () => cards.scrollHeight > cards.clientHeight + 1;
        let lo = 0.45, hi = 1, f = 1; cards.style.fontSize = "1em";
        if (over()) { for (let i = 0; i < 7; i++) { f = (lo + hi) / 2; cards.style.fontSize = f + "em"; if (over()) hi = f; else lo = f; } f = lo; cards.style.fontSize = f + "em"; }
        duelFit = { k: key, f };
        busy = false;
    };
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => requestAnimationFrame(go)) : null;
    if (ro) ro.observe(cards); else requestAnimationFrame(go);
}
let WS = null, wsLoading = null;
/** The board's Wickwood picture, loaded the first time it's needed. */
let PB = null, pbLoading = null;
function paintPlayStage(body, d) {
    if (!PB) { if (!pbLoading) pbLoading = import("./paintBoard.js?v=1").then((m) => { PB = m; pics++; A().redraw(); }, () => { pbLoading = null; }); const e = el("div", "empty"); e.append(el("b", null, "Filling the paint…")); body.append(e); return; }
    body.append(PB.paintBoard(d, { top: [clockBox()], foot: [feedBox(d), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code)] }));
}
function wickPlayStage(body, d) {
    if (!WS) { if (!wsLoading) wsLoading = import("./wickStage.js?v=3").then((m) => { WS = m; pics++; A().redraw(); }, () => { wsLoading = null; }); const e = el("div", "empty"); e.append(el("b", null, "Lighting the lamps…")); body.append(e); return; }
    body.append(WS.wickStage(d, { top: [clockBox()], foot: [feedBox(d), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code)] }));
}
let GS = null, gsLoading = null;
/** The board's Harbor Glass wall, the same way. */
function glassPlayStage(body, d) {
    if (!GS) { if (!gsLoading) gsLoading = import("./glassStage.js?v=1").then((m) => { GS = m; pics++; A().redraw(); }, () => { gsLoading = null; }); const e = el("div", "empty"); e.append(el("b", null, "Hanging the windows…")); body.append(e); return; }
    body.append(GS.glassStage(d, { top: [d.status === "done" ? el("p", "gwinlab", "Game over") : clockBox()], foot: d.status === "done" ? [] : [feedBox(d), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code)] }, (n) => L.RT().get("rooms/" + d.code + "/s/" + n)));
}
let MS = null, msLoading = null;
/** The board's Crow's Nest picture, the same way. */
function mastPlayStage(body, d) {
    if (!MS) { if (!msLoading) msLoading = import("./mastStage.js?v=5").then((m) => { MS = m; pics++; A().redraw(); }, () => { msLoading = null; }); const e = el("div", "empty"); e.append(el("b", null, "Raising the sails…")); body.append(e); return; }
    body.append(MS.mastStage(d, { top: [clockBox()], foot: [feedBox(d), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code)] }));
}
let DS = null, dsLoading = null, TS = null, tsLoading = null;   // TS: js/steadTeachStage.js, the first time a missed one goes up
/** The board's Cloudstead picture, the same way. */
function steadPlayStage(body, d) {
    if (!DS) { if (!dsLoading) dsLoading = import("./steadStage.js?v=10").then((m) => { DS = m; pics++; A().redraw(); }, () => { dsLoading = null; }); const e = el("div", "empty"); e.append(el("b", null, "Raising the islands…")); body.append(e); return; }
    if (d.rt && !TS && !tsLoading) tsLoading = import("./steadTeachStage.js?v=7").then((m) => { TS = m; pics++; A().redraw(); }, () => { tsLoading = null; });
    body.append(DS.steadStage(Object.assign({}, d, { mathText: V.mathText }), { top: [d.status === "done" ? el("p", "gwinlab", "Game over") : d.status === "rest" ? totalBox(d) : clockBox()], foot: d.status === "done" ? [] : [...(d.status === "rest" ? [] : [feedBox(d)]), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code)] }, (n) => L.RT().get("rooms/" + d.code + "/s/" + n), TS));
}
/** Rounds, between two of them: where the clock was, how many rounds the totals are after. */
const totalBox = (d) => { const b = el("div", "vrclockbox"), k = d.rd.i + 1; b.append(el("p", "vrlab", "Total after"), el("p", "vrclock", k + (k === 1 ? " round" : " rounds"))); return b; };
let CS = null, csLoading = null;
/** The board's Lighthouse Defense picture, the same way. */
function covePlayStage(body, d) {
    if (!CS) { if (!csLoading) csLoading = import("./coveStage.js?v=2").then((m) => { CS = m; pics++; A().redraw(); }, () => { csLoading = null; }); const e = el("div", "empty"); e.append(el("b", null, "Lighting the lamp…")); body.append(e); return; }
    body.append(CS.coveStage(d, { top: [clockBox()], foot: [feedBox(d), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code)] }, (t) => V.mathText(t)));
}
function playStage(body, d) {
    if (d.game === "cove") { covePlayStage(body, d); return; }
    if (d.game === "paint") { paintPlayStage(body, d); return; }
    if (d.game === "wick") { wickPlayStage(body, d); return; }
    if (d.game === "mast") { mastPlayStage(body, d); return; }
    if (d.game === "glass") { glassPlayStage(body, d); return; }
    if (d.game === "stead") { steadPlayStage(body, d); return; }
    const grid = el("div", "arplay"), main = el("div", "armain"), side = el("div", "vrside");
    if (d.fmt === "duel") {
        const cards = el("div", "arduels" + ((d.duels || []).length > 8 ? " many" : ""));
        (d.duels || []).forEach((m) => {
            const card = el("div", "arduel" + (m.length > 2 ? " trio" : "")), top = Math.max(...m.map((x) => x.sc));
            m.forEach((x, i) => {
                if (i) card.append(el("i", "arvs", "vs"));
                const s = el("div", "ards" + (x.sc === top && m.some((y) => y.sc < top) ? " lead" : ""));
                const head = el("div", "ardh"); head.append(el("b", null, x.nm), el("span", "arsc", String(x.sc)));
                s.append(head); if (x.b) s.append(miniBoard(d.game, x.b));
                s.append(el("small", null, statText(d.game, x))); card.append(s);
            });
            cards.append(card);
        });
        if (!(d.duels || []).length) cards.append(el("p", "vrwait", "Waiting for players."));
        main.append(cards); fitDuels(cards, (d.duels || []).length);
    } else if (d.fmt === "teams") {
        const ts = d.teams || [], wall = el("div", "arteams n" + Math.min(4, ts.length) + (ts.some((t) => t.b) ? " boards" : ""));
        ts.forEach((t, i) => {
            const c = el("div", "arteam" + (i === 0 && ts.length > 1 && t.sc > ts[1].sc ? " lead" : "")), head = el("div", "ardh");
            head.append(el("b", null, t.ic + " " + t.nm), el("span", "arsc", String(t.sc))); c.append(head);
            if (t.b) c.append(miniBoard(d.game, t.b));
            c.append(el("small", null, d.game === "drop" ? t.x + (t.x === 1 ? " row" : " rows") + " · " + t.n + " players" : (d.game === "merge" ? (t.x ? "best " + AC.tileOf(t.x) : "") : t.x + (t.x === 1 ? " grid" : " grids")) + " · " + t.n + " players"));
            wall.append(c);
        });
        main.append(wall);
    } else {
        const lead = d.lead || [], wall = el("div", "arwall"), rows = el("div", "arrows");
        lead.slice(0, 6).forEach((x, i) => { const c = el("div", "arcell" + (i === 0 ? " lead" : "")), head = el("div", "ardh"); head.append(el("b", null, (i + 1) + ". " + x.nm), el("span", "arsc", String(x.sc))); c.append(head, miniBoard(d.game, x.b), el("small", null, statText(d.game, x))); wall.append(c); });
        lead.slice(6).forEach((x, i) => { const r = el("div", "arrow"); r.append(el("b", null, (i + 7) + ". " + x.nm), el("span", null, String(x.sc))); rows.append(r); });
        if (!lead.length) wall.append(el("p", "vrwait", "Waiting for players."));
        main.append(wall); if (lead.length > 6) main.append(rows);
    }
    side.append(clockBox(), feedBox(d), el("p", "vrlate", "Joining late? " + L.ui.joinUrl() + " · code " + d.code));
    grid.append(main, side); body.append(grid);
}
/** Who stands on the podium: in Wickwood, Crow's Nest, Harbor Glass and Cloudstead, the student's own character. */
function podFace(d, x, i) {
    const k = OWN[d.game] && (d.kd || []).find((r) => r[1] === x.nm); if (!k) return el("i", "vravatar", V.avatar(x.av)[0]);
    const f = el("i", "vravatar wkpod"); f.innerHTML = Buddy.svg(Buddy.validLook(k[2]) && k[2] ? k[2] : Buddy.seedLook(x.nm), { size: 150, pose: i ? "wave" : "cheer" }); return f;
}
function doneStage(body, d) {
    if (d.game === "glass") { glassPlayStage(body, d); return; }   // the wall of windows is the ending
    if (d.game === "stead") { steadPlayStage(body, d); return; }   // the flight round the islands is the ending
    const box = el("div", "gdone ardone"); box.append(el("p", "gwinlab", "Game over"));
    if (d.game === "wick") { if (WS) WS.endWick(); box.append(el("p", "gwin", d.tot >= d.goal ? "You lit the whole valley!" : "You lit " + (d.lit || 0) + " of " + WC.LAMPS + " lamps")); }
    if (d.game === "cove") { if (CS) CS.endCove(); box.append(el("p", "gwin", d.tot >= d.goal ? "You lit the whole harbor! " + d.tot + " waves held" : "Together you held " + d.tot + (d.tot === 1 ? " wave" : " waves"))); }
    if (d.game === "mast") { if (MS) MS.endMast(); const ft = Math.round(+d.tot || 0).toLocaleString("en-US") + " feet"; box.append(el("p", "gwin", d.lit ? "Together you climbed " + ft + ", higher than " + MC.MARKS[d.lit - 1][0] + "!" : "Together you climbed " + ft)); }
    if (d.fmt === "teams") {
        const ts = d.teams || [], tl = el("div", "arfinal");
        ts.forEach((t, i) => tl.append(el("div", "arfin" + (i === 0 ? " win" : ""), (i === 0 ? "🏆 " : (i + 1) + ". ") + t.ic + " " + t.nm + " · " + t.sc)));
        box.append(tl);
    } else if (d.fmt === "duel") {
        const tl = el("div", "arfinal duel");
        (d.duels || []).forEach((m) => { const top = Math.max(...m.map((x) => x.sc)), r = el("div", "arfin"); m.forEach((x, i) => { if (i) r.append(el("i", null, " vs ")); r.append(el("b", x.sc === top ? "win" : "", (x.sc === top ? "🏆 " : "") + x.nm + " " + x.sc)); }); tl.append(r); });
        box.append(tl);
    } else {
        const wk = !!OWN[d.game], lead = (d.lead || []).filter((x) => !wk || x.sc > 0), place = (x, i) => (wk ? lead.filter((y) => y.sc > x.sc).length : i), pod = el("div", "vrpod");
        lead.slice(0, 3).forEach((x, i) => { const s = el("div", "vrstep s" + (i + 1)); s.append(el("b", null, ["1st", "2nd", "3rd"][place(x, i)]), podFace(d, x, i), el("span", null, x.nm), el("small", null, x.sc + " points")); pod.append(s); });
        if (lead.length) box.append(pod); else box.append(el("p", "gwin", wk && (d.lead || []).length ? (d.game === "mast" ? "No one left the harbor this time" : d.game === "cove" ? "No waves held this time" : "No glow reached the Beacon this time") : "No players"));
    }
    body.append(box);
}

/* ---------- the Remote's panel ---------- */
const SETUP_HOW = "Students join at " + "/join with the code and their name, no sign-in, and answer questions from your set. Right answers earn moves on their own live board: pieces in Block Drop, swipes in Number Merge, digs in Safe Grid, sparks in Wickwood, jumps in Crow's Nest, powers for a drawing in Harbor Glass, crates of blocks in Cloudstead, coins for towers in Lighthouse Defense, paint in Paint Pier. Answers are checked on this Remote. They are never sent to a student's device, except in Wickwood, Crow's Nest, Harbor Glass, Cloudstead and Lighthouse Defense: there the page checks answers itself so it can save less often. They are scrambled, but a student who knows how to take a web page apart could dig them out. This Remote checks every answer and point again.";
export function arenaPanel(p) {
    const ui = L.ui;
    if (note) p.append(el("p", "gpnote bad", note));
    if (!ptLoaded) { p.append(ui.hd("Live Arena"), el("p", "gpnote", "Checking for a game…")); return; }
    if (!PT || (busy === "open" && !G)) { setupView(p); return; }
    if (!hosting || !G) { elsewhereView(p); return; }
    if (G.status === "lobby") lobbyView(p);
    else if (G.status === "play") playView(p);
    else if (resting()) restView(p);
    else doneView(p);
    const foot = el("div", "vrfoot"), cl = closeBtn();
    foot.append(cl, el("p", "gpnote", G.status === "done" ? "Closing the room deletes the names and scores from this game." : "Closing the room ends the game for everyone and deletes the names and scores."));
    p.append(foot);
}
/** The kinds picked for this class's grade. The pick is kept on this device, both grades in one list. During a game of Rounds: the grade it was opened for. */
const gradeNow = () => (hosting && G && G.gr) || (/^7/.test(String(A().S.cls || "")) ? 7 : 8), bookOf = (way) => (way === "battle" ? BTL : SC), kindsPicked = (way, ks, gr) => { const l = String(ks || "").split(","); return bookOf(way).kindsOf(gr || gradeNow()).filter((k) => l.includes(k)); };
/** Blueprints or Build Battle on its own, in the shape the pickers below read. A round (js/steadRoundsDesk.js) has the same names. */
const alone = () => { const bw = draft.way === "battle", K = bw ? "wrs" : "bps", V1 = bw ? "wlv" : "blv"; return { way: draft.way, get ks() { return draft[K]; }, set ks(v) { draft[K] = v; }, get lv() { return draft[V1]; }, set lv(v) { draft[V1] = v; }, get build() { return draft.build; }, set build(v) { draft.build = v; } }; }, picked = () => kindsPicked(draft.way, alone().ks), kept = () => { keepDraft(); note = ""; panel(); };
function kindPicker(p, r = alone(), save = kept) {
    const ui = L.ui, bw = r.way === "battle", book = bookOf(r.way), all = book.kindsOf(gradeNow()), on = new Set(kindsPicked(r.way, r.ks)), g = el("div", "sbkinds"), put = (l) => { r.ks = String(r.ks || "").split(",").filter((k) => book.KINDS[k] && !all.includes(k)).concat(l).join(","); note = ""; save(); }, full = bw && on.size >= BTL.MOST;
    all.forEach((k) => { const K = book.KINDS[k], b = btn("sbpick" + (on.has(k) ? " on" : ""), null, () => { if (on.has(k)) on.delete(k); else on.add(k); put(all.filter((x) => on.has(x))); }), t = el("span"); t.append(el("b", null, K.n), el("small", null, K.what)); b.append(el("i", null, on.has(k) ? "✓" : ""), t, el("em", null, K.std)); b.setAttribute("aria-pressed", String(on.has(k))); b.disabled = full && !on.has(k); g.append(b); });
    p.append(ui.sec(bw ? "Math rules the build has to meet" : "What to build", bw ? on.size + " of up to " + BTL.MOST : on.size + " of " + all.length), el("p", "gpnote", "Pick what your " + (gradeNow() === 7 ? "7th" : "8th") + " graders have been taught. Every student gets their own numbers." + (bw ? " Two or three rules fit a class period." : "")), g);
    if (!bw) p.append(btn("btn ghost sdallup", on.size === all.length ? "Clear them" : "Pick all " + all.length, () => put(on.size === all.length ? [] : all)));
    p.append(ui.sec(bw ? "How hard" : "Start at"), ui.seg([[1, "On-ramp"], [2, "On level"], [3, "Stretch"]], r.lv, (v) => { r.lv = +v; save(); }, "arblv", bw ? "How hard the math rules are" : "The level everyone starts at"));
    if (bw) p.append(el("p", "gpnote", "A student who misses a rule twice sees how to do it, then gets new numbers one level easier."));
}
/** Cloudstead: what to build, with a few ideas to tap. */
function themePicker(p, r = alone(), save = kept) {
    const bw = r.way === "battle", th = el("input", "sdbuild"); th.type = "text"; th.maxLength = 80; th.value = r.build; th.placeholder = "Blank: build anything"; th.setAttribute("aria-label", bw ? "Theme" : "What to build"); th.onchange = () => { r.build = th.value; keepDraft(); };
    const ideas = el("div", "sdideas"); (bw ? ["A lighthouse", "A soccer stadium", "A castle", "A rocket", "A treehouse"] : ["A home in the clouds", "A bridge", "A lighthouse", "Something from this lesson"]).forEach((t) => ideas.append(btn("btn ghost", t, () => { r.build = t; save(); }))); p.append(L.ui.sec(bw ? "Theme" : "What to build"), th, ideas);
}
/** Rounds: the set-up list, the break and the final look back. */
const rdesk = makeRounds({ el, btn, ui: () => L.ui, mathEl: (tag, cls, text) => { const e = el(tag, cls); e.append(V.mathText(text)); return e; }, redraw: () => panel(), kinds: kindsPicked, pickers: { kinds: (p, x, save) => kindPicker(p, x, save), theme: (p, x, save) => themePicker(p, x, save) },
    set: { ready: () => L.setPicker(el("div")), of: (id) => L.setMeta(id), pick: (p) => L.setPicker(p), use: (id) => { if (L.useSet) L.useSet(id); } } });
function setupView(p) {
    const ui = L.ui, how = el("details", "vrhow"); how.append(el("summary", null, "How it works"), el("p", null, SETUP_HOW));
    ui.hero(p, "setup", "Not open yet", { title: "Live Arena", sub: "Live games, head to head or in teams. A code and a name. No sign-in.", main: how });
    const set = (k) => (v) => { draft[k] = v; keepDraft(); }, rr = draft.game === "stead" && draft.way === "rounds", bw = draft.game === "stead" && draft.way === "battle", bp = bw || (draft.game === "stead" && draft.way === "print");
    if (rr && !draft.rds.length) { draft.rds = ["free", "print", "battle"].map((w) => rdesk.fresh(w, draft)); keepDraft(); }
    p.append(ui.sec("Game"), ui.seg(AC.GAMES.map(([k, n, ic]) => [k, ic + " " + n]), draft.game, (v) => { draft.game = v; if (!AC.formatsOf(v).some((f) => f[0] === draft.fmt)) draft.fmt = "ffa"; keepDraft(); }, "argamesw", "Arena game"), el("p", "gpnote", rr ? "Everyone gets their own 3D island. Play up to four rounds, each one a different game." : RULES[bp ? draft.way : draft.game]));
    if (draft.game === "stead") p.append(ui.sec("How to play"), ui.seg([["free", "Build anything"], ["print", "Blueprints"], ["battle", "Build Battle"], ["rounds", "Rounds"]], draft.way, set("way"), "arwaysw four", "How to play"), el("p", "gpnote", rr ? "Mix the games. Students join once, and their score carries from round to round." : bw ? "No question set needed. The math is part of the build, and this Remote checks it. When time is up you look at every island, give stars, and pick the winners." : bp ? "No question set needed. The build is the answer, and this Remote checks each one again. A right build brings a harder one." : "Questions from your set. Right answers bring crates of blocks."));
    p.append(ui.sec("Format"), ui.seg(AC.formatsOf(draft.game).map(([k, n]) => [k, n]), draft.fmt, set("fmt"), "arfmtsw", "Format"),
        el("p", "gpnote", draft.fmt === "duel" ? "Students are paired by level as they join (a three-way match when the count is odd). Tap two names to swap them, or Re-pair for new opponents." + (draft.game === "cove" ? " Both coves show side by side on each Chromebook, and Big Questions stop both." : draft.game === "drop" ? " Clearing rows sends garbage lines to the opponent; a board that fills up starts fresh and the opponent gets KO points." : "")
            : draft.fmt === "teams" ? "Teams of 3-4, mixed by level as students join, with sea-animal names." + (draft.game === "cove" ? " Everyone defends their own cove, and a team's points count together." : rr ? " Everyone builds on their own island. A team's score is the average of its players, so a bigger team has no edge." : draft.game === "stead" ? " Everyone builds on their own island, and a team's blocks count together." : draft.game === "glass" ? " Everyone draws their own windows, and a team's points count together." : draft.game === "mast" ? " Everyone climbs the same ship, and a team's points count together." : draft.game === "wick" ? " Everyone walks the same valley, and a team's glow counts together." : AC.shared(draft.game, "teams") ? " Each team shares one board: every teammate's right answers earn moves on it." : " Each student has a board; rows they clear send garbage to the other teams.")
            : rr ? "Everyone builds on their own island. The board shows the total after every round." : bw ? "Everyone builds on their own island. The board shows the class tower and the top 10 while they build, then each island as you judge it." : bp ? "Everyone builds on their own island. The board shows the class tower and the top 10, never a wrong build." : draft.game === "cove" ? "Everyone defends their own cove. The board visits them one at a time and shows the top 10." : draft.game === "stead" ? "Everyone builds on their own island. The board shows the class tower, the islands you put up, and the top 10." : draft.game === "glass" ? "Everyone draws their own windows. The board shows the ones you put up, and the top 10." : draft.game === "mast" ? "Everyone climbs the same ship. The board follows the climbers and shows the top 10." : draft.game === "wick" ? "Everyone walks the same valley and lights it together. The board shows the whole map and the top 10." : "Everyone plays their own board. The board shows the top of the leaderboard."));
    if (rr) rdesk.list(p, draft.rds, { per: A().S.period, gr: gradeNow(), off: draft, save: (l) => { draft.rds = l; keepDraft(); note = ""; } });
    else { if (bw) themePicker(p); if (bp) kindPicker(p); else if (!L.setPicker(p)) return; }
    if (draft.game === "stead" && !bp && !rr) {
        themePicker(p); p.append(el("p", "gpnote", "It can come from your lesson, like \"a box that holds 48 blocks\". Every island comes to this Remote first. Nothing shows on the board, or to another student, until you put it up."));
    }
    if (draft.game === "cove") p.append(ui.sec("Numbers that swim in"), ui.seg([["1", "Above and below zero"], ["0", "Above zero only"]], draft.neg === false ? "0" : "1", (v) => { draft.neg = v === "1"; keepDraft(); panel(); }, "cvneg", "Numbers that swim in"), el("p", "gpnote", "Every cove stops for Big Questions from your set: " + (["none in a game this short or with no time limit", "one", "two", "three"][BIGS(+draft.mins || 0)]) + "."));
    if (draft.game === "paint") p.append(ui.sec("Computer players"), ui.seg([["easy", "Easy"], ["med", "Medium"], ["hard", "Hard"]], draft.skill || "med", set("skill"), "ptskill", "Computer players"), el("p", "gpnote", "They only fill a yard with fewer than six students. Yards hold up to eight."));
    if (draft.game === "glass") {
        const th = el("input", "gltheme"); th.type = "text"; th.maxLength = 80; th.value = draft.theme; th.placeholder = "Blank: a new idea for every window"; th.setAttribute("aria-label", "What to draw"); th.onchange = () => { draft.theme = th.value; keepDraft(); };
        p.append(ui.sec("What to draw"), th, ui.sec("Right answers to light a window"), ui.seg(GC.HOT.map((n) => [n, String(n)]), draft.hot, (v) => { draft.hot = +v; keepDraft(); panel(); }, "glhot", "Right answers to light a window"), el("p", "gpnote", "Every window comes to this Remote first. Nothing shows on the board, or to another student, until you put it up."));
    }
    if (!rr) p.append(ui.sec("Length"), ui.chips(L.lengths.map(([m, t]) => [m, m ? (m === draft.mins ? m + " min" : String(m)) : "No limit", t]), draft.mins, set("mins"), "Game length"));
    const more = el("details", "gpopts vpmore"), sm = el("summary"); sm.append(el("b", null, "⚙ More options"), el("small", null, [draft.names === "roster" ? "Class list" : "Typed names", draft.board ? "names on the board" : "no names on the board", draft.prof ? "profiles on" : "profiles off"].join(" · "))); more.append(sm);
    more.append(ui.sec("Names"), ui.seg([["roster", "Pick from my class list"], ["typed", "Type their name"]], draft.names, set("names"), "vrnames", "Students"),
        ui.check("Show names on the board", draft.board, set("board"), "Off: the board says Player 1, Player 2 (or a team name)."),
        ui.check("Students stay in full screen", draft.fs, set("fs"), "On: a student's Chromebook asks for full screen before they play. You see who left and for how long."),
        ...(OWN[draft.game] && !bp && (!rr || draft.rds.some((x) => x.way === "free")) ? [ui.check("Students must show work before they can submit", draft.work !== false, set("work"), "On: the answer button waits until there is real work on their pad." + (rr ? " For the Build anything rounds." : ""))] : []),
        ui.check("Sound effects on student devices", draft.snd, set("snd")),
        ui.check("Add to student profiles", draft.prof, set("prof"), "On: at Game over each roster student's answers add XP, banked coins and topic progress to their profile, like Vault Raid. Students never write to it."));
    p.append(more);
    const rt = L.rtOk();
    if (rt === false) p.append(el("p", "gpnote bad", "Live Arena runs on the live game database, and this Remote can't reach it right now."));
    const go = btn("btn go vrbig", busy === "open" ? "Opening…" : rt == null ? "Checking the live database…" : "Open the room", open); go.disabled = !!busy || !rt; ui.dock(p, go);
}
function elsewhereView(p) {
    const ui = L.ui;
    p.append(ui.hd("Live Arena"), el("p", "gpnote", resuming ? "Picking up the game…" : judging(PT) ? (PT.way === "battle" ? "This Build Battle is being judged on another Remote." : "This game is over. Its scores are on another Remote.") : "This game is running from another Remote. Answers are checked there, so keep that one open."));
    p.append(btn("btn ghost", "Run it from this Remote instead", () => resume()));
    p.append(closeBtn());
}
/** Close the room: tap twice (it deletes the names and scores). */
function closeBtn() {
    const cl = btn("btn ghost gpend" + (closeArm ? " armed" : ""), busy === "close" ? "Closing…" : closeArm ? "Tap again to close the room" : "Close the room", () => { if (closeArm) { closeArm = 0; close(false); } else { closeArm = Date.now(); panel(); } });
    cl.disabled = !!busy; return cl;
}
function joinBox(p) {
    const join = el("div", "vrpcode vrjoin2"), c = el("div", "vrjc");
    c.append(el("small", null, L.ui.joinUrl()), el("b", null, G.code), el("em", null, "The board shows this too"));
    const qr = el("div", "vrpqr"); qr.append(L.ui.qrSvg(G.code)); join.append(c, qr); p.append(join);
}
function nameChip(id, x, extra) {
    const on = sel === id, b = btn("vrppn arname" + (on ? " on" : ""), null, () => { if (G.fmt === "duel" && G.status === "lobby") tapPair(id); else { sel = on ? "" : id; panel(); } });
    b.append(el("span", "vrav", V.avatar(x.av)[0]), el("span", "vrppnm", x.nm)); if (extra) b.append(el("small", null, extra));
    b.setAttribute("aria-pressed", String(on)); return b;
}
function removeMenu(p) {
    const x = P(sel); if (!x) return;
    const m = el("div", "vrmenu vrppmenu"); m.append(el("p", "vrmhead", x.nm));
    if (G.fmt === "teams" && G.status === "lobby") m.append(btn("vrmi", teamOf(x)[0] + "  Move to the next team", () => moveTeam(sel)));
    m.append(btn("vrmi red", "Remove and free the name", () => { const id = sel; sel = ""; removePlayer(id); }), btn("vrmi", "Cancel", () => { sel = ""; panel(); }));
    p.append(m);
}
function lobbyView(p) {
    const ui = L.ui, n = Object.keys(G.players).length;
    ui.hero(p, "lobby", "Waiting room", { right: rounds() ? "About " + RD.wholeTime(G.rds) + " min" : G.opts.mins ? G.opts.mins + " min" : "No time limit", title: G.title || "Live Arena", sub: AC.gameIcon(G.game) + " " + AC.gameName(G.game) + " · " + AC.fmtName(G.fmt) + " · " + (rounds() ? "every round is worth 100" : war() ? G.qs.length + (G.qs.length === 1 ? " math rule" : " math rules") : print() ? G.qs.length + (G.qs.length === 1 ? " kind" : " kinds") : G.qs.length + " questions") });
    joinBox(p);
    p.append(ui.sec("In the room", String(n) + (G.mode === "roster" ? " of " + (G.names || []).length : "")));
    if (!n) p.append(el("p", "gpnote vrwaiting", "Waiting for the first student… Late students can still join after you start."));
    else if (G.fmt === "duel") {
        p.append(el("p", "gpnote", sel && P(sel) ? "Now tap who " + P(sel).nm + " should swap with." : G.pmHand ? "Pairs are set. New students join a match of one, or wait for the next." : "Paired by level as students join. Tap two names to swap them."));
        const box = el("div", "arpanel-pairs");
        G.matches.forEach((m, i) => { const c = el("div", "arpcard"); c.append(el("small", null, "Match " + (i + 1))); m.forEach((id, k) => { if (k) c.append(el("i", "arvs", "vs")); if (P(id)) c.append(nameChip(id, P(id))); }); if (m.length === 1) c.append(el("em", null, "waiting for an opponent")); box.append(c); });
        p.append(box, btn("btn ghost", "Re-pair", rePair));
        if (sel && P(sel)) p.append(btn("btn ghost", "Remove " + P(sel).nm, () => { const id = sel; sel = ""; removePlayer(id); }));
    } else if (G.fmt === "teams") {
        const box = el("div", "arpanel-teams");
        teamRows().slice().sort((a, b) => a.t - b.t).forEach((t) => {
            const c = el("div", "arpcard"); c.append(el("b", null, t.ic + " " + t.nm + " · " + t.ids.length));
            t.ids.forEach((id) => { const row = el("div", "artrow"); row.append(nameChip(id, P(id))); const tb = btn("gpok vrtmbtn", "⇄", () => moveTeam(id)); tb.title = "Move " + P(id).nm + " to the next team"; tb.setAttribute("aria-label", tb.title); row.append(tb); c.append(row); });
            box.append(c);
        });
        p.append(el("p", "gpnote", G.tmHand ? "You moved someone, so new players join the smallest team." : "Teams mix by level as students join. ⇄ moves a student to the next team."), box, btn("btn ghost", "Mix the teams again", remixTeams));
        removeMenu(p);
    } else {
        const grid = el("div", "vrppl"); Object.keys(G.players).map((id) => [id, P(id)]).sort((a, b) => a[1].nm.localeCompare(b[1].nm)).forEach(([id, x]) => grid.append(nameChip(id, x)));
        p.append(grid, el("p", "gpnote", "Tap a name to remove it. Late students can still join."));
        removeMenu(p);
    }
    if (rounds()) { p.append(ui.sec("The rounds", String(G.rds.length))); rdesk.plan(p, G.rds); }
    const go = btn("btn go vrbig", null, start); go.append(document.createTextNode(rounds() ? "Start round 1" : "Start the game")); if (n) go.append(el("small", null, " · " + n + " in")); go.disabled = !n;
    ui.dock(p, go);
}
function playerRows(p, final) {
    const box = el("div", "gprows");
    rankedIds().forEach((x, i) => {
        const row = el("div", "gprow vrprow arprow"), last = (x.lg || []).slice(-1)[0];
        row.append(el("span", "vrav", V.avatar(x.av)[0]));
        const t = el("div", "arpn"); t.append(el("b", "gpname", (i + 1) + ". " + x.nm), el("small", null, x.r + " of " + x.n + " right" + (final ? "" : G.game === "glass" ? " · " + x.b.wn + (x.b.wn === 1 ? " window" : " windows") : G.game === "stead" ? " · " + x.b.sc + (rounds() ? " of 100 this round" : print() || war() ? " points" : " blocks") : cove() ? " · Wave " + (x.b.wv + 1) : paint() ? " · " + x.b.tg + (x.b.tg === 1 ? " freeze" : " freezes") : G.game === "mast" ? " · " + x.b.hi + " ft" + (x.b.lap ? ", climb " + (x.b.lap + 1) : "") : G.game === "wick" ? " · Lantern " + x.b.up.l : " · " + x.tk + (G.game === "drop" ? (x.tk === 1 ? " piece" : " pieces") : G.game === "merge" ? " swipes" : " digs") + " left") + (G.fmt === "teams" ? " · " + teamOf(x)[0] : "")));
        const fs = FSC.parse(x.fs); if (fs && fs.n) { const c = el("span", "vrfs", FSC.chip(fs)); c.title = FSC.tip(fs); t.append(c); }
        row.append(t, el("span", "gpscore", String(x.sc)));
        if (!final) row.append(el("small", "vrla " + (!last ? "" : last.ok ? "ok" : "no"), !last ? "–" : last.ok ? "✓" : "✗"));
        if (!final) row.append(btn("btn ghost vrcall", sel === x.id ? "Cancel" : "⋯", () => { sel = sel === x.id ? "" : x.id; panel(); }));
        box.append(row);
        if (!final && sel === x.id) { const m = el("div", "vrmenu"); m.append(btn("vrmi red", "Remove " + x.nm + " and free the name", () => { sel = ""; removePlayer(x.id); })); box.append(m); }
    });
    p.append(box);
}
function playView(p) {
    const ui = L.ui, ord = rankedIds(), all = ord.reduce((a, x) => [a[0] + x.r, a[1] + x.n], [0, 0]);
    const txt = clockText(G), clock = el("b", "vrhclock" + (txt.length > 5 ? " long" : ""), txt); clock.id = "arenaPClock";
    const cr = el("div", "vrhclk"); cr.append(clock, el("span", null, (G.ends ? "left · " : "") + (rounds() ? "Round " + (G.rd + 1) + " of " + G.rds.length + ": " + RD.nameOf(G.opts.way) : AC.gameName(G.game) + " · " + AC.fmtName(G.fmt))));
    ui.hero(p, G.paused ? "paused" : "live", G.paused ? "Paused" : "Live", { right: "Code " + G.code, main: cr, stats: [[ord.length, "playing"], [all[1] ? Math.round(100 * all[0] / all[1]) + "%" : "–", "right so far"], [all[1], "answers"]] });
    const ctl = el("div", "vrctl2");
    const pz = ui.ctlBtn("vrpausebtn" + (G.paused ? " on" : ""), G.paused ? "▶" : "❚❚", G.paused ? "Resume" : "Pause", () => setPause(!G.paused)); pz.title = G.paused ? "Unfreeze every screen" : "Freeze every screen";
    const end1 = ui.ctlBtn("vrendbtn" + (endArm ? " armed" : ""), "■", G.wrap ? "Finishing…" : endArm ? "Tap again to end" : rounds() && !lastRound() ? "End the round" : "End the game", () => { if (endArm) end(); else { endArm = Date.now(); panel(); } }); end1.title = rounds() && !lastRound() ? (endArm ? "Ends this round for everyone" : "Tap twice to end this round") : endArm ? "Ends the game for everyone" : "Tap twice to end the game";
    ctl.append(pz);
    if (G.fmt === "duel") { const rp = ui.ctlBtn("arrepair", "⇄", "Re-pair", rePair); rp.title = "New opponents for everyone. Scores and boards stay."; ctl.append(rp); }
    ctl.append(end1); p.append(ctl);
    if (G.ends) { const tr = el("div", "vrctl2 vraddt"); [1, 3, 5].forEach((m) => { const b = ui.ctlBtn("vraddbtn", "+" + m, m === 1 ? "1 more min" : m + " more min", () => addTime(m)); b.setAttribute("aria-label", "Add " + m + (m === 1 ? " minute" : " minutes")); tr.append(b); }); p.append(tr); }
    const tabs = el("div", "vrtabs"); [...(glass() ? [["glass", desk.waiting(G) ? "Windows (" + desk.waiting(G) + ")" : "Windows"]] : war() ? [["stead", "Math rules"]] : print() ? [["stead", "Builds"]] : stead() ? [["stead", islands.waiting(G) ? "Islands (" + islands.waiting(G) + ")" : "Islands"]] : []), ["players", "Players"], ["board", G.fmt === "duel" ? "Matches" : G.fmt === "teams" ? "Teams" : "Leaderboard"]].forEach(([k, label]) => { const b = btn("btn " + (tab === k ? "go" : "ghost"), label, () => { tab = k; sel = ""; panel(); }); b.setAttribute("aria-pressed", String(tab === k)); tabs.append(b); });
    p.append(tabs);
    if (deskNow() && tab === G.game) (war() ? judge : print() ? builds : deskNow()).panel(p, G); else if (tab === "board") summaryRows(p); else playerRows(p, false);
}
/** Matches, teams or the leaderboard, as the teacher sees them. */
function summaryRows(p) {
    const box = el("div", "gprows");
    if (G.fmt === "duel") G.matches.forEach((m, i) => { const r = el("div", "gprow arsum"); r.append(el("small", null, "Match " + (i + 1)), el("b", null, m.filter(P).map((id) => P(id).nm + " " + P(id).sc).join("  vs  ") || "—")); box.append(r); });
    else if (G.fmt === "teams") teamRows().forEach((t, i) => { const r = el("div", "gprow arsum"); r.append(el("small", null, (i + 1) + ". " + t.ic + " " + t.nm), el("b", null, t.sc + " · " + t.ids.map((id) => P(id).nm).join(", "))); box.append(r); });
    else rankedIds().slice(0, 15).forEach((x, i) => { const r = el("div", "gprow arsum"); r.append(el("small", null, String(i + 1)), el("b", null, x.nm + " · " + x.sc)); if (rounds()) r.append(el("small", "rdeach", RD.scores(x).map((v) => (v == null ? "–" : v)).join(" + "))); box.append(r); });
    p.append(box);
}
/** Between two rounds: what the class missed, what's next, and Start. The game waits here as long as the teacher needs. */
function restView(p) {
    if (G.rt) { teach.panel(p, G); return; } const ui = L.ui, k = G.rd, n = Object.values(G.players).filter((x) => !x.tc).length, l = RD.firstTries(Object.values(G.players), G.rds, G.qs, k, k);
    ui.hero(p, "lobby", "Between rounds", { right: "Code " + G.code, title: "Round " + (k + 1) + " is done", sub: n + (n === 1 ? " student" : " students") + ". The board shows the totals so far." });
    if (nx) { const go = btn("btn go rddone", busy === "next" ? "Saving…" : "Done", keepNext); go.disabled = !!busy; rdesk.change(p, nx, k + 1, { per: A().S.period, gr: G.gr, off: draft, battle: k + 1 === G.rds.length - 1, save: () => { note = ""; }, done: go }); p.append(btn("btn ghost sdallup", "Leave it as it was", () => { nx = null; if (busy === "next") busy = ""; note = ""; panel(); })); return; }
    p.append(ui.sec("Right the first time")); rdesk.first(p, l); p.append(el("p", "gpnote", rdesk.advice(l))); teach.button(p, G);
    if (print() && l.some((g) => g.ok < g.of)) { const d = more("What they built", "misses"); builds.panel(d, G); p.append(d); }
    if (G.opts.way === "free" && (G.ws || []).length) { const d = more("Islands (" + (islands.waiting(G) ? islands.waiting(G) + " waiting" : G.ws.length) + ")", "isl"); islands.panel(d, G); p.append(d); }
    { const d = more("Totals and players", "tot"); playerRows(d, false); p.append(d); }
    p.append(ui.sec("Next")); rdesk.plan(p, G.rds.slice(0, k + 2), k + 1);
    const go = btn("btn go vrbig", "Start round " + (k + 2), nextRound); go.disabled = !!busy; p.append(go); const two = el("div", "rdtwo"); two.append(btn("btn ghost", "Change it", () => { const r = G.rds[k + 1]; rdesk.close(); nx = { way: r.way, mins: r.mins, of: r.way === "battle" || r.of === RD.countFor(r.way, r.mins) ? 0 : r.of, ks: r.ks.join(","), lv: r.lv, build: r.build, sets: { [A().S.period]: r.set } }; note = ""; panel(); }),
        btn("btn ghost gpend" + (endArm ? " armed" : ""), endArm ? "Tap again to end" : "End the game here", () => { if (endArm) stopHere(); else { endArm = Date.now(); panel(); } })); p.append(two);
}
/** A part of the panel that stays open or shut while the panel redraws. */
const openParts = new Set();
function more(label, key) { const d = el("details", "gpopts vpmore rdmore"); d.dataset.id = "rd-" + key; d.append(el("summary", null, label)); d.open = openParts.has(key); d.ontoggle = () => { if (d.open) openParts.add(key); else openParts.delete(key); }; return d; }
function doneView(p) {
    if (stead() && G.rt) { teach.panel(p, G); return; } const ui = L.ui, ord = rankedIds(), all = ord.reduce((a, x) => [a[0] + x.r, a[1] + x.n], [0, 0]);
    ui.hero(p, "done", "Game over", { title: G.title || "Live Arena", small: true, stats: [[all[1] ? Math.round(100 * all[0] / all[1]) + "%" : "–", "class right"], [all[1], "answers"], [ord.length, "players"]] });
    if (G.opts.prof !== false) {
        const row = el("div", "vrsaved"), on = !!G.pfSaved;
        row.append(el("span", "vrsv " + (on ? "ok" : "no"), on ? "✓ Added to student profiles" : G.pfBusy ? "Adding to student profiles…" : "Not added to profiles yet"));
        if (!on && !G.pfBusy) row.append(btn("btn ghost", "Save to profiles", saveProfiles));
        p.append(row);
    }
    if (stead()) teach.button(p, G);
    if (rounds()) { G.rds.forEach((r, k) => { const d = more("Round " + (k + 1) + ": " + RD.titled(r), "r" + k); d.append(el("p", "gpnote", "Right the first time")); rdesk.first(d, RD.firstTries(Object.values(G.players), G.rds, G.qs, k, G.rd)); if (k === G.rd && print()) builds.panel(d, G); p.append(d); }); }
    if (war()) judge.panel(p, G); else if (deskNow() && !(rounds() && (print() || !(G.ws || []).length))) { p.append(ui.sec(glass() ? "Windows" : print() ? "What they built" : "Islands")); (print() ? builds : deskNow()).panel(p, G); }
    p.append(ui.sec(G.fmt === "duel" ? "Matches" : G.fmt === "teams" ? "Teams" : "Final standings", rounds() ? "out of " + G.rds.length * RD.WORTH : undefined)); summaryRows(p);
    if (G.fmt !== "ffa") { p.append(ui.sec("Everyone")); playerRows(p, true); }
}

/* ==========================================
   Anchor Board — student game on Chromebooks: Vault Raid.
   The "Student Game" screen. Students play on their own devices at /play with a
   game code and their name: no Google account, no password. The teacher runs it
   from the Remote, and the board shows the code, the scores and any student's work.

   Where things live (see firestore.rules):
     rooms/{code}               what students may read: status, the name list, the clock
     rooms/{code}/p/{student}   one student's own entry: name pick, vault code, answer, hack, work pad
     rooms/{code}/s/{student}   what the Remote sends back to that student only: question, score, results
     teacher/{uid}/games/room   the whole game (answers, every vault code). Private to the teacher.
   The Remote is the referee: it checks every answer and every hack, so answers and other
   students' codes never reach a student's device. Keep the Remote open while a game runs.
   Closing the room deletes rooms/{code} and everything under it.
   Each student's result is saved to Class Data only when the teacher turns that on.

   Fact Blitz can be picked here too (the switch at the top of the panel). The check on the board is
   teacher/{uid}/games/fact { id, code, title, … }; the check itself is Fact Blitz's (flu/…, js/fluencyKeep.js).
   The Remote and the board both run Fact Blitz's keeper while a check is up, so clocks (with extra time)
   and scores keep flowing as long as either one is open.

   Dec 17: Live Arena is the third pick (js/arenaLive.js runs it: Block Drop, Number Merge, Safe Grid; Free-for-All, 1v1 or Teams).
   It lives in the Realtime Database only, with a small pointer at teacher/{uid}/games/arena. This file lends it the set picker,
   the panel's pieces and the board's header, and hands it the panel, the stage and the sound while an arena room is open.
========================================== */
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import * as F from "./acapFormats.js?v=5";
import * as PC from "./profileCore.js?v=3";
import * as MC from "./modeCore.js?v=3";   // Dec 21: the other game modes (Island Grab, Kraken, Reef Builder, Deep or Done): their rules
import * as MB from "./modeStage.js?v=3";  // and what they draw on the board
import * as Buddy from "./buddy.js?v=2";
import * as C3 from "./char3d.js?v=4";   // Dec 21: the podium's characters in real 3D where the device can (the drawing where it can't)
import { loadKids, credit as creditProfiles } from "./profiles.js?v=3";
import qrcode from "./vendor/qrcode.js?v=1";
import { drawItems } from "./mathTools.js?v=1";
import { setsFor, pickSet } from "./vaultPick.js?v=1";
import { weekSets } from "./weekSets.js?v=4";
import { morph } from "./morph.js?v=2";
import { makeRoomsRt } from "./roomsRt.js?v=4";
import * as TJ from "./teachJoin.js?v=2";   // Dec 18: Teacher sign-in (the teacher joins as a player with their own PIN)
import * as AL from "./arenaLive.js?v=25";   // Dec 17: Live Arena (Block Drop, Number Merge, Safe Grid), a third game beside Vault Raid and Fact Blitz
import { PACK } from "../data/weeks.js?v=64";
import { withFigures, stripFigures } from "./figures.js?v=4";
import { drawInk, boardPts } from "./inkSmooth.js?v=1";
import { answerGroups } from "./pushCore.js?v=23";
import { openPeek } from "./peekOpen.js?v=1";   // Dec 14: Student view (watch one student's screen, read only)
import { ico } from "./asgIcons.js?v=3";
import * as GF from "./guessFlags.js?v=1";
import * as FSC from "./fsCount.js?v=1";   // Dec 15: times out of full screen (teacher screens only, like the flags)   // Dec 14: "Check this kid" flags (teacher screens only)
const STD_PRE = PACK === "calera" ? "AL " : "";   /* Dec 2: "AL " in front of a standard is only for the Alabama pack; every other teacher sees their own code as it is. */

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, V.mathText)); return e; };   // Phase 6b: a [[graph …]] or [[nline …]] in a question is drawn
/** A question cut to n characters for a list. A picture question (at most about 170 characters) stays whole up to 400, so the
 *  picture still draws; words only when plain = true (what is saved to Class Data). Plain text questions are cut as before. */
const clipQ = (t, n, plain) => { const s = String(t == null ? "" : t); if (!s.includes("[[")) return s.slice(0, n); return plain || s.length > 400 ? stripFigures(s).trim().slice(0, n) : s; };

// This Remote's mark as the referee. Kept for the tab's life, so a reload carries on running the game.
const PAGE = (() => { try { let id = sessionStorage.getItem("anchorboard-live-host"); if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("anchorboard-live-host", id); } return id; } catch (e) { return Math.random().toString(36).slice(2, 10); } })();
const LENGTHS = [[5, "5 minutes"], [8, "8 minutes"], [10, "10 minutes"], [15, "15 minutes"], [20, "20 minutes"], [0, "Until I end it"]];
/* Dec 21: the games side (gamehost.html, <html data-games>) runs this same file with no classes: students type a name, nothing goes
   to Class Data or profiles, and the account's plan (js/plans.js) says what is open. On the Remote and the board SOLO is
   false and can() always says yes, so nothing there changes. */
const SOLO = document.documentElement.hasAttribute("data-games");
const can = (what) => !A || !A.can || A.can(what);
const plusNote = (what) => { note = what + " is part of Games Plus."; panelSig = ""; drawLivePanel(true); };
const LEFT_OPEN = 24 * 3600 * 1000;   // a room untouched this long is closed the next time the Remote opens
const HOST_STALE = 20000;    // another Remote that has not checked in for this long can be taken over
const JOIN_PATH = "join";   // Dec 12: one student address for every code (play.html sends each code on)

let A = null;                // lent by the board app: { S, header, store, writer, now, redraw, mode, signedIn, rosters }
let H = null, loaded = false, rev = 0, hosting = false, unsubH = null, unsubP = null, watchingCode = "";
let wallOn = 0, shutWall = () => {};   // Dec 22: the live wall of whiteboards (when it was opened from this Remote), and closing it
let PL = {};                 // the latest entry from each student (rooms/{code}/p), Remote only
/* ---------- student profiles (js/profileCore.js) ----------
   The period's profiles are read once when the room opens (or when this Remote takes the game over) and kept here,
   off H, so the heartbeat stays small. During play each student's live level and next lock are worked out in memory
   from their answers. The profile document is written once, at Game over (saveProfiles). Students never write it. */
let PF = null, pfFor = "", pfLoading = false;
const profOn = () => H && H.opts.prof !== false;
const kidOf = (p) => (p && p.pk && PF ? PF[p.pk] || null : null);
function pfEnsure() {
    if (!H || !hosting || pfLoading || pfFor === H.code) return;
    const code = H.code; pfLoading = true;
    loadKids(A.store().rooms, H.per).then((k) => { PF = k; }, () => { PF = PF || {}; }).then(() => { pfLoading = false; pfFor = code; if (H && H.code === code && running()) flush(everyone()); });
}
/** Characters open to this student: the first 8 for everyone, more with XP. */
const avOpen = (p) => Math.min(V.AVATARS.length, PC.avatarsOpen(kidOf(p) ? kidOf(p).xp : 0));
/** Vault skins open: by the most coins held this game (as before), or for good by locks cracked. */
const skOpen = (p) => Math.min(V.SKINS.length, Math.max(V.skinsOpen(mk() ? 0 : Math.max(+p.top || 0, p.c)), kidOf(p) ? PC.skinsByLevel(PC.levelOf(kidOf(p))) : 1));
/** What this student has earned toward character pieces (js/buddy.js): saved profile plus this game so far. Guests get the open pieces. */
const lkMe = (p) => { const s = livePf(p); return s ? { xp: s.xp, lv: s.lv, b: s.b } : null; };
/** The roster's short names for the game's period (to match typed names to a profile). */
const rosterShort = () => V.shortNames((A.rosters()[H.per] || []).filter(Boolean));
let exPick = null;   // the exit ticket being picked on this Remote: [question numbers], or null when the picker is closed
let SETS = null, setsWatched = false, note = "", busy = "", tab = "players", dtab = "report", peek = "", endArm = 0, resetArm = 0;
let pmenu = "", pmSt = "";   // Dec 12: the student whose menu is open on this Remote (waiting room grid, live rows)
let aq = -1, agOpen = null, apeek = "", rvSeen = -1;   // the Answers tab: the question open (-1: none), the answer group open, the entry whose work shows
/* Each first try's work picture, on the Remote running the game only (never saved: pictures are big). Key: code|student|question. */
const WK = new Map(), WK_MAX = 600;
function keepWork(id, qi, img) { if (!img || !H) return; const k = H.code + "|" + id + "|" + qi; WK.delete(k); WK.set(k, img); while (WK.size > WK_MAX) WK.delete(WK.keys().next().value); }
let saveTimer = 0, lastSave = 0, panelSig = "", panelAt = 0, padWatch = null, padFor = "", PAD = null;
const setKey = (per) => "anchorboard-vset:" + per;
/** The teacher's last pick for a period on this device ("" when none). */
/* Nov 30: each week's own sets ("Week 6 Review, 8th Grade"), made from the week file (js/weekSets.js) and listed beside the
   saved ones. Nothing is written until a room opens with one; then it is saved like any other set. */
let BANK = null, bankAsked = false, madeKey = "", MADE = [], BANKF = null, FRESH = null;   // FRESH: js/freshAll.js (text and picture templates, Phase 6b), for fresh-number exit questions (Phase 4b)   // BANKF: each bank file's items ({ g7, g8, alg1 }) for the exit ticket picker
let bankP = null;   // resolves when the bank files are in (Bronze / Silver / Gold waits for it when a room opens)
function wantBank() {
    if (bankAsked) return bankP; bankAsked = true;
    import("./freshAll.js?v=4").then((m) => { FRESH = m; panelSig = ""; drawLivePanel(true); }, () => {});
    return (bankP = Promise.all(["g7", "g8", "alg1"].map((f) => import("../data/stdbank/" + f + ".js?v=6").then((m) => m.default.items, () => [])))
        .then((files) => { const m = new Map(); files.forEach((l) => l.forEach((x) => { if (x && x.id) m.set(x.id, x); })); BANK = m; BANKF = { g7: files[0], g8: files[1], alg1: files[2] }; madeKey = ""; panelSig = ""; drawLivePanel(true); }));
}
/* Dec 1: live rooms in the Realtime Database (js/roomsRt.js), which counts no reads, when this site has one and this
   teacher may host there; otherwise in Firestore as before. The game remembers which (H.be) so the board and a second
   Remote use the same one. The check runs in the background once per page, so opening a room never waits for it. */
let RT = null, rtOk = null;
const RTA = () => RT || (RT = makeRoomsRt(A.store().rooms));
const RM = () => (H && H.be === "rt" ? RTA() : A.store().rooms);
function checkRt() { if (rtOk !== null || !A || !isRemote()) return; rtOk = false; RTA().ready().then((ok) => { rtOk = ok; }, () => { rtOk = false; }); }
/** The saved sets plus this week's made ones. */
function allSets() {
    if (!SETS) return null;
    const weeks = (A.weeks && A.weeks()) || [], today = A.today ? A.today() : "";
    const k = weeks.map((w) => w.id + "@" + (w._at || "")).join(",") + "|" + A.S.week + "|" + today + "|" + SETS.map((s) => s.id + s.title).join(",") + "|" + (BANK ? 1 : 0);
    if (k !== madeKey) { madeKey = k; try { MADE = weekSets(weeks, A.S.week, today, (A.periods && A.periods()) || [], SETS, BANK, STD_PRE); } catch (e) { MADE = []; } }
    // A made set replaces its own out-of-date saved copy (the week changed after it was saved), so it is listed once.
    return SETS.filter((s) => !isMade(s.id)).concat(MADE.map((x) => x.meta));
}
/** This pick is a made set (new, or remade because its week changed): opening it saves it first. */
const isMade = (id) => MADE.some((x) => x.meta.id === id);
/** Save a made set as an ordinary set (games/s_<id> + games/index) and return it. Saved sets come back as they are. */
async function keepMade(id) {
    const made = MADE.find((x) => x.meta.id === id); if (!made) return null;
    const doc = Object.assign({}, made.doc, { at: Date.now() }), meta = Object.assign({}, made.meta, { at: doc.at });
    await A.store().save("games/s_" + id, doc);
    const cur = await RM().get("teacher/" + A.store().rooms.uid() + "/games/index");
    const sets = ((cur && cur.sets) || []).filter((x) => x && x.id && x.id !== id).concat([meta]);
    await A.store().save("games/index", { sets, at: doc.at });
    return doc;
}
const recallSet = (per) => { try { return localStorage.getItem(setKey(per)) || ""; } catch (e) { return ""; } };
const keepSet = (per, id) => { try { if (id) localStorage.setItem(setKey(per), id); } catch (e) { /* private window */ } };
const choice = { set: (() => { try { return new URLSearchParams(location.search).get("vset") || ""; } catch (e) { return ""; } })(), mins: 10, names: "roster", board: true, save: false, live: false, work: true, retry: true, steps: true, slow: true, snd: true, comeback: true, sab: true, dj: true, goal: "auto", prof: true, gm: "vault", med: false, mmed: true, teams: false, fs: true, game: (() => { try { const g = localStorage.getItem("anchorboard-live-game"); return g === "fact" || g === "arena" ? g : "vault"; } catch (e) { return "vault"; } })() };
/* Dec 7 (simulation): the setup switches (Bronze / Silver / Gold, Teams, how students join, and the rest) went back to their
   defaults after a room closed or the page reloaded. They are kept on this device now; the set stays per period (keepSet). */
const CHOICE_KEY = "anchorboard-vault-setup" + (SOLO ? "-games" : ""), CHOICE_KEEP = ["mins", "names", "board", "save", "live", "work", "retry", "steps", "slow", "snd", "comeback", "sab", "dj", "goal", "prof", "med", "mmed", "teams", "fs", "gm"];
let choiceSaved = "";
try { const k = JSON.parse(localStorage.getItem(CHOICE_KEY) || "null"); if (k && typeof k === "object") CHOICE_KEEP.forEach((f) => { if (f in k && (typeof k[f] === typeof choice[f] || (f === "goal" && /^(string|number)$/.test(typeof k[f])))) choice[f] = k[f]; }); } catch (e) { /* none saved yet */ }
function keepChoice() {
    const t = JSON.stringify(Object.fromEntries(CHOICE_KEEP.map((f) => [f, choice[f]])));
    if (t === choiceSaved) return; choiceSaved = t; try { localStorage.setItem(CHOICE_KEY, t); } catch (e) { /* private window */ }
}
/** "questions", or how many came from the set and the bank when Bronze / Silver / Gold added bank problems (Dec 7: 30 in the Library, 42 here). */
const qLabel = () => (H && +H.qset > 0 && H.qs.length > +H.qset ? "questions (" + H.qset + " from the set, " + (H.qs.length - H.qset) + " from the bank)" : "questions");

export function mountLive(api) {
    A = api;
    AL.mountArena({ A: () => A, RT: () => RTA(), rtOk: () => rtOk, page: PAGE, isRemote: () => isRemote(), vaultOn: () => !!H,
        redrawPanel: (force) => { panelSig = ""; drawLivePanel(force); },
        ui: { hero, sec, hd, seg, chips, check, ctlBtn, dock, qrSvg, joinUrl }, lengths: LENGTHS,
        setPicker, setMeta: (id) => (allSets() || []).find((s) => s.id === (id || choice.set)) || null, useSet: (id) => { choice.set = id; }, setQuestions, keepSet, fbOff: () => { if (FB) fbOff(); } });
}
export const liveSig = () => stageKey() + "#" + loaded + "#" + hosting + "#" + (PAD ? PAD.it : "") + "#" + fbRev + "#" + AL.arenaStageSig();
/** What the board's game screen shows right now. During play it changes only when something on screen does (coins,
    places, the feed, a banner), not on every answer, so the board and the Remote stop rebuilding the whole scene,
    and its music and moving divers stop catching (Dec 1). Other screens follow every change, as before. */
let stageK = "", stageAt = 0, stageT = 0;
function stageKey() {
    const k = sceneKey(), wait = 1000 - (Date.now() - stageAt);
    // Many right answers at once: the scene catches up at most once a second (its rows and divers glide for about that long).
    if (k !== stageK && (k[0] === "r" || stageK[0] === "r" || wait <= 0)) { stageK = k; stageAt = Date.now(); }
    else if (k !== stageK && !stageT) stageT = setTimeout(() => { stageT = 0; if (A) A.redraw(); }, wait);
    return stageK;
}
function sceneKey() {
    if (!H || H.status !== "play" || (H.exit && !H.exit.done) || (H.redo && !H.redo.done) || (H.show && P(H.show.id)) || (H.heat && H.heat.on)) return "r" + rev;
    const now = Date.now(), order = ranked();
    if (mk()) return "m" + JSON.stringify([H.code, H.title, H.paused ? 1 : 0, bonusOn() ? 1 : 0, lockOn() ? 1 : 0, H.opts.board, order.length, (H.feed || []).slice(-6).map((f) => f.t), Object.values(tower.up).some((u) => now - u.at < 8000) ? 1 : 0, MB.sceneSig(modeCtx(order))]);
    const top = order.slice(0, 8).map((p) => [p.id, p.nm, p.av, p.c, (+p.st || 0) >= 3 ? 1 : 0, (+p.fog || 0) > now ? 1 : 0, p.lk || "", p.vs || 0, p.at || 0]);
    const fresh = Object.values(tower.up).some((u) => now - u.at < 8000) || (tower.leadAt && now - tower.leadAt < 4500) ? 1 : 0;
    return JSON.stringify([H.code, H.title, H.paused ? 1 : 0, bonusOn() ? 1 : 0, lockOn() ? 1 : 0, top, order.length, fresh, (H.feed || []).slice(-6).map((f) => f.t),
        +H.tr || 0, teamsOn() ? teamScores().map((t) => [t.t, t.c, t.ids.length]) : 0, H.goalHit ? 1 : 0, H.opts.goal, H.opts.board, H.opts.dj, H.opts.djlock, H.dj ? [H.dj.k, H.dj.nm || "", H.dj.at || 0] : 0]);
}
/* ---------- game modes (Dec 21, Eddie: "different game modes" like the big quiz games, "make them all") ----------
   H.gmk is the mode's key ("" or missing: Vault Raid, which runs exactly as before), H.gm its state, p.gs a player's own state.
   A mode changes what a right answer does and what the board and the student's screen draw. Joining, questions, work, steps,
   the report, profiles, send-backs and exit tickets are the same. No vault code, hacks, sabotage, mystery boxes or DJ Tickets. */
const mk = () => MC.modeKey(H);
const gameNm = () => (mk() ? MC.modeOf(mk()).nm : "Vault Raid");
const unitNm = () => MC.modeOf(mk()).unit;
/** A right answer in a mode: works out what it earns and adds it. plus: the usual coins, before any catch-up boost. */
function modeRight(id, p, q, plus, half, x2, fix) {   // fix: the miss they fixed was a real try, so it pays in full
    const k = mk(), wait = Date.now() - (+H.t0 || 0) >= V.COMEBACK_AFTER && H.opts.comeback !== false;
    const behind = k === "grab" ? wait && MC.lastTeam(H.gm) === (+p.tm || 0) : k === "reef" || k === "dive" ? comeback(id) : false;
    if (fix) half = false; if (behind && !half) x2.push("comeback");
    return MC.right(k, H.gm, p, { plus, st: p.st, lv: medOn() && q ? +q.lv || 2 : 1, half: half ? 1 : 0, fix: fix ? 1 : 0, dbl: bonusOn() ? 1 : 0, behind: behind && !half ? 1 : 0, t: +p.tm || 0, n: Object.keys(H.players).length, now: Date.now() });
}
/** A student's move in a mode (sb.k "gm:<move>", sb.to its details): claim a land, fire, buy, go up. */
function modeAct(id, p, sb, sends) {
    const k = mk(), n = p.ssb;
    if (H.status !== "play" || H.redo || H.exit || H.paused || !H.gm) { p.ga = { n, ok: 0, why: H.paused ? "The game is paused. Try again when your teacher starts it." : "You can't do that right now." }; return; }
    const t = +p.tm || 0, r = MC.act(k, H.gm, p, String(sb.k).slice(3), { arg: sb.to, t, tn: H.tn || 1, n: Object.keys(H.players).length, now: Date.now(), lock: lockOn(), players: H.players });
    if (r.feed) feed(r.feed.replace("@", p.nm).replace("%t", "The " + TEAMS[t][1]).replace("%f", r.from >= 0 ? TEAMS[r.from][1] : ""), r.fk || "event");
    const out = Object.assign({}, r, { n }); delete out.feed; delete out.fk; delete out.room; p.ga = out;
    if (r.kill) everyone().forEach((x) => sends.add(x)); else if (r.room) sends.add("room");
}
/** A teacher's game event in a mode (supply drop, calm seas, half-price day …). */
function modeEvent(ev) {
    if (!H || H.status !== "play" || !H.gm || !mk()) return;
    const t = MC.event(mk(), H.gm, H.players, ev); if (!t) return;
    feed(t, "event"); flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
}
const onLive = () => A && A.S.screen === "live";
const isRemote = () => A.mode() === "remote";
const running = () => H && (H.status === "lobby" || H.status === "play");
/** Dec 14: a game still going (waiting room, playing, or after Game over an exit ticket or a send-back students are on). */
const checkInNeeded = () => !!(running() || (H && H.exit && !H.exit.done) || (H && H.redo && !H.redo.done));
const joinUrl = () => location.host + "/" + JOIN_PATH;
/** A QR code that opens the student page with this game's code already typed in. */
function qrSvg(code, url) {
    const q = qrcode(0, "M"); q.addData(url || location.origin + "/play.html?code=" + code); q.make();
    const n = q.getModuleCount(), m = 2, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + (n + 2 * m) + " " + (n + 2 * m)); svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR code to join game " + code);
    let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
    const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", "100%"); bg.setAttribute("height", "100%"); bg.setAttribute("fill", "#fff");
    const path = document.createElementNS(NS, "path"); path.setAttribute("d", d); path.setAttribute("fill", "#081B45");
    svg.append(bg, path); return svg;
}
const clean = (o) => JSON.parse(JSON.stringify(o));

/* ---------- following the game ---------- */
export function syncLive() {
    if (!A || !A.signedIn() || A.mode() === "sub") return;
    if (!unsubH) {
        unsubH = A.store().watch("games/room", (snap) => {
            if (snap.pending) return;
            const d = snap.exists ? snap.data : null;
            if (hosting && H && d) {
                // This Remote is the referee: its own copy is newest, except a question the board picked to go over
                // while this Remote was asleep (Dec 1: the next check-in used to put the final scores back).
                if (d.host === PAGE) { if ((+d.rv || 0) > (+H.rv || 0)) { H.review = d.review || null; H.rv = +d.rv; if (H.review && H.heat) H.heat.on = false; rev++; panelSig = ""; A.redraw(); drawLivePanel(true); } return; }
                // The last check-in of a Remote this one took the game over from: keep ours (it stops on its next read).
                // Only for this same game: a closed room ({ status: "none" }) or a new game always wins (Dec 1: Close the room
                // on one Remote came back a few seconds later because the other Remote saved its copy again).
                if (d.code === H.code && d.status && d.status !== "none" && d.v === 1 && (+d.tk || 0) < (+H.tk || 0)) { saveSoon(true); return; }
            }
            const was = hosting; H = d && d.v === 1 && d.status && d.status !== "none" ? d : null; loaded = true;
            // A game nobody has touched for a day was left open by mistake: close it, which deletes the students' names and answers.
            if (isRemote() && H && !hosting && Date.now() - Math.max(+H.hb || 0, +H.at || 0) > LEFT_OPEN) { autoClose(); rev++; A.redraw(); return; }
            if (isRemote() && H && running() && (!H.host || H.host === PAGE || Date.now() - (+H.hb || 0) > HOST_STALE)) takeHost();
            else if (was && H && H.host !== PAGE) { hosting = false; stopPlayers(); }
            if (!H) { hosting = false; stopPlayers(); }
            rev++; A.redraw();
        }, () => { loaded = true; rev++; A.redraw(); });
    }
    if (isRemote() && onLive() && !setsWatched) {
        setsWatched = true;
        A.store().watch("games/index", (snap) => { if (snap.pending) return; SETS = ((snap.exists && snap.data && snap.data.sets) || []).filter((s) => s && s.id).slice(0, 200); panelSig = ""; drawLivePanel(true); }, () => { SETS = []; panelSig = ""; drawLivePanel(true); });
    }
    watchCmd();
    watchPad();
    if (SOLO) return;   // the games side has no Fact Blitz or Live Arena yet: they need class lists
    fbWatch();
    AL.syncArena();
}
/* ---------- moves made on a screen that isn't running the game ----------
   Only the Remote running the game writes the game. When the board (or another Remote)
   taps Next question, Send it back or Stop, it asks that Remote through
   teacher/{uid}/games/cmd, so its older copy of the game never overwrites the newer one. */
let cmdSeen = -1, cmdWatched = false;
const hostAlive = () => !!(H && H.host && Date.now() - (+H.hb || 0) < HOST_STALE);
function doMove(op, qi, ans) {
    if (op === "review") review(qi, ans);
    else if (op === "send") { if (isRemote() && !hosting) takeHost(); sendBack(qi, !!ans); }
    else if (op === "finish") finishRedo();
}
function ask(op, qi, ans) {
    if (!H) return;
    if ((isRemote() && hosting) || (isRemote() && !hostAlive())) return doMove(op, qi, ans);
    if (!hostAlive() && op === "review") return review(qi, ans);   // no Remote is running it: nobody else is writing
    const n = Date.now();
    A.store().save("games/cmd", { op, qi: qi == null ? -1 : qi, ans: !!ans, n, by: PAGE }).catch((e) => { note = "Could not reach the Remote (" + ((e && e.code) || "connection") + ")."; });
    if (op === "review") {
        H.review = qi == null ? null : { qi, ans: !!ans }; rev++; A.redraw();   // show it here at once; the Remote's copy follows
        // Dec 1: the Remote that last ran the game may be gone (a closed tab, a phone that slept). If none took the move, save it from here.
        setTimeout(() => { if (H && +H.cmdN !== n) review(qi, ans); }, 3000);
    }
}
function watchCmd() {
    if (cmdWatched || !isRemote()) return; cmdWatched = true;
    A.store().watch("games/cmd", (snap) => {
        if (snap.pending) return;
        const d = snap.exists ? snap.data : null, n = d ? +d.n || 0 : 0;
        if (cmdSeen < 0) { cmdSeen = n; return; }   // just opened: never replay an old move
        if (n <= cmdSeen) return; cmdSeen = n;
        if (hosting && H && d.by !== PAGE) { H.cmdN = n; doMove(d.op, +d.qi < 0 ? null : +d.qi, !!d.ans); }
    }, () => {});
}
function takeHost() {
    hosting = true; H.host = PAGE; H.hb = Date.now(); H.tk = Date.now(); saveSoon(true); pfEnsure();
    if (watchingCode !== H.code) {
        stopPlayers(); watchingCode = H.code; PL = {};
        ensureRoom(H.code);
        unsubP = RM().watchAll("rooms/" + H.code + "/p", (docs, changed) => {
            if (!hosting || !H) return;
            docs.forEach((d) => { PL[d.id] = d.data; });
            Object.keys(PL).forEach((id) => { if (!docs.some((d) => d.id === id)) delete PL[id]; });
            const sends = new Set();
            changed.forEach((id) => { if (PL[id]) handle(id, PL[id], sends); });
            flush(sends);
        }, (e) => { note = "Can't hear the students' devices right now (" + ((e && e.code) || "connection") + "). Trying again…"; panelSig = ""; drawLivePanel(true); });
    }
}
/** The game's public room can be gone while this Remote still has the game open (closed from another
    screen, or deleted while the Remote was asleep). Students then get "No game has that code" and the
    Remote can't hear them (permission-denied, since the rules check the room's owner). Put it back. */
async function ensureRoom(code) {
    let there = true;
    try { there = !!(await RM().get("rooms/" + code)); } catch (e) { there = true; }
    if (there || !hosting || !H || H.code !== code || !running()) return;
    if (H.status === "lobby") { H.players = {}; H.taken = []; }   // their entries went with the room: they join again
    try { await RM().save("rooms/" + code, roomDoc()); note = ""; saveSoon(true); stopPlayers(); takeHost(); }   // listen again now the room is back
    catch (e) { note = "This game's room is gone (" + ((e && e.code) || "connection") + "). Close the room and open a new one."; }
    rev++; panelSig = ""; drawLivePanel(true); A.redraw();
}
function stopPlayers() { if (wallOn) shutWall(); if (unsubP) { unsubP(); unsubP = null; } watchingCode = ""; PL = {}; }
/** A teacher move on a Remote that isn't running the game (another tab, the phone, or this Remote after it reloaded)
    takes the game over first. Then the change sticks (the other Remote's check-ins used to undo it) and this Remote
    hears the students' answers (an exit ticket started here used to stop after the first question). Dec 1. */
function claim() { if (H && A && isRemote() && !hosting) takeHost(); }

/** Save the whole game to the teacher's private copy: right away, or bundled. Dec 1 (the free database's daily read
    limit ran out after a morning of games): every save is read once by each screen showing the game (the board, a
    second Remote, the phone), so answers during play are bundled for 3 seconds instead of 1.2. Teacher moves still
    save at once. */
const BUNDLE_MS = 3000;
function saveSoon(now) {
    if (!hosting || !H) return;
    if (!now && saveTimer) return;   // already waiting: this change goes out with it
    clearTimeout(saveTimer); saveTimer = 0;
    const go = () => { saveTimer = 0; if (!hosting || !H) return; H.hb = Date.now(); lastSave = Date.now(); A.store().save("games/room", clean(H)).catch((e) => { note = "Could not save the game (" + ((e && e.code) || "connection") + ")."; panelSig = ""; }); };
    if (now) go(); else saveTimer = setTimeout(go, Math.max(0, (H.status === "play" ? BUNDLE_MS : 1200) - (Date.now() - lastSave)));
}
function changed(now) { rev++; saveSoon(now); A.redraw(); }

/* ---------- the referee ---------- */
const P = (id) => H.players[id];
const ranked = () => Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).sort((a, b) => b.c - a.c || b.r - a.r || a.nm.localeCompare(b.nm));
const qOf = (p, n) => (medOn() ? H.qs[p.ord[n]] : H.qs[p.ord[n % p.ord.length]]);   // Bronze / Silver / Gold: p.ord[n] is the pick for question n, undefined until they pick
/* ---------- Bronze / Silver / Gold (Dec 6, QUEUE #26, Eddie picked it first) ----------
   With opts.med on, a student picks a medal before each question: Bronze (level 1, on-ramp), Silver (level 2, on level) or
   Gold (level 3, stretch). A right first try pays the usual coins (10 plus the streak) and 5 more for Silver, 10 more for Gold.
   A miss costs nothing. Each set question keeps its bank level when its words match a bank problem, else it counts as
   Silver; the room adds bank problems on the set's standards for a level the set is short of (medPools). p.ord then holds
   the question picked for each question number, in order, instead of a shuffled list. The pick travels as sb.k "md:<1-3>",
   the same way DJ picks do, so the room rules don't change. */
const MEDALS = [null, ["Bronze", "On-ramp"], ["Silver", "On level"], ["Gold", "Stretch"]];
const MED_EXTRA = 5, MED_MIN = 4, MED_ADD = 12;
const medOn = () => !!(H && H.opts && H.opts.med);
const medPlus = (q) => (medOn() && q ? (Math.max(1, Math.min(3, +q.lv || 2)) - 1) * MED_EXTRA : 0);
const medNeed = (p) => medOn() && H.status === "play" && !!p.code && p.ord[p.qn] == null && !(H.redo && !H.redo.done) && !(H.exit && !H.exit.done);
/** Which medals have questions in this game. */
const medTiers = () => [1, 2, 3].filter((l) => H.qs.some((q) => (+q.lv || 2) === l));
function medPick(p, lv) {
    if (!medNeed(p) || !medTiers().includes(lv)) return;
    const pool = H.qs.map((q, i) => ((+q.lv || 2) === lv ? i : -1)).filter((i) => i >= 0), recent = new Set(p.ord.slice(-Math.min(pool.length - 1, 8)));
    const fresh = pool.filter((i) => !recent.has(i)), from = fresh.length ? fresh : pool;
    p.ord[p.qn] = from[Math.floor(Math.random() * from.length)]; p.qt = Date.now();
}
/** Levels for the set's questions, then bank problems on its standards for any level it has fewer than MED_MIN of. */
async function medPools(qs) {
    try { await wantBank(); } catch (e) { /* no bank: the set's own questions only */ }
    const items = bankFor(), lvOf = new Map(); items.forEach((x) => { if (x && x.q && x.lvl) lvOf.set(normQ(bankShown(x.q)), +x.lvl); });
    qs.forEach((q) => { const l = lvOf.get(normQ(q.q)); q.lv = l >= 1 && l <= 3 ? l : 2; });
    const stds = [...new Set(qs.map((q) => stdOfCat(q.c)).filter(Boolean))], have = new Set(qs.map((q) => normQ(q.q)));
    if (!stds.length) return qs;
    [1, 3].forEach((lv) => {
        let short = MED_MIN - qs.filter((q) => q.lv === lv).length; if (short <= 0) return;
        const lists = stds.map((sd) => items.filter((x) => x.std === sd && +x.lvl === lv && !have.has(normQ(bankShown(x.q)))));
        let added = 0;
        for (let round = 0; added < Math.max(short, MED_ADD) && lists.some((l) => l.length); round++)
            lists.forEach((l) => { if (added >= Math.max(short, MED_ADD) || !l.length) return; const x = l.splice(Math.floor(Math.random() * l.length), 1)[0], g = bankQ("b:" + x.id); if (g) { g.lv = lv; qs.push(g); have.add(normQ(g.q)); added++; } });
    });
    return qs;
}
const shielded = (p) => !p.code || (+p.sh || 0) > Date.now();
/* ---------- Teams (Dec 6, QUEUE #26 part 2) ----------
   With opts.teams on, players are put in teams of 3-4 (H.tn teams, p.tm = the team). In the lobby the teams are mixed by
   profile level (snake order, so each team gets a mix) every time someone joins, until the teacher moves someone by hand
   (H.tmHand); after that, and during the game, a newcomer goes to the smallest team. A team's score is its players' coins.
   No hacking or sabotage of a teammate. Team names are sea animals, never student names. */
const TEAMS = [["🦑", "Krakens"], ["🦈", "Sharks"], ["🐋", "Whales"], ["🐙", "Octopi"], ["🐬", "Dolphins"], ["🦀", "Crabs"], ["🐢", "Turtles"], ["🐡", "Pufferfish"]];
const teamsOn = () => !!(H && H.opts && H.opts.teams);
const teamOf = (p) => TEAMS[Math.max(0, Math.min(TEAMS.length - 1, +p.tm || 0))];
const mates = (a, b) => teamsOn() && a && b && (+a.tm || 0) === (+b.tm || 0);
function mixTeams() {
    const ids = Object.keys(H.players); H.tn = ids.length < 2 ? 1 : Math.max(2, Math.min(TEAMS.length, Math.ceil(ids.length / 4)));   // at least 2 teams, so there is someone to race
    const lv = (id) => { const k = kidOf(P(id)); return k ? PC.levelOf(k) : 0; };
    ids.map((id) => [id, lv(id), Math.random()]).sort((a, b) => b[1] - a[1] || a[2] - b[2])
        .forEach(([id], i) => { const r = Math.floor(i / H.tn), c = i % H.tn; P(id).tm = r % 2 ? H.tn - 1 - c : c; });
}
function joinTeam(p) {
    const n = Array.from({ length: H.tn || 1 }, (_, t) => Object.values(H.players).filter((x) => x !== p && (+x.tm || 0) === t).length);
    if (!H.tn || (H.tn < 2 && n[0] >= 1) || (Math.min(...n) >= 4 && H.tn < TEAMS.length)) { H.tn = (H.tn || 0) + 1; p.tm = H.tn - 1; return; }
    p.tm = n.indexOf(Math.min(...n));
}
function placeTeam(p) { if (!teamsOn()) return; if (H.status === "lobby" && !H.tmHand) mixTeams(); else joinTeam(p); }
/** Teams with their score, best first: { t, ic, nm, c, ids }. */
function teamScores() {
    if (!teamsOn()) return [];
    return Array.from({ length: H.tn || 0 }, (_, t) => { const ids = Object.keys(H.players).filter((id) => (+P(id).tm || 0) === t); return { t, ic: TEAMS[t][0], nm: TEAMS[t][1], c: mk() === "grab" ? (H.gm ? MC.landScore(H.gm, t) : 0) : ids.reduce((a, id) => a + P(id).c, 0), ids }; })
        .filter((x) => x.ids.length).sort((a, b) => b.c - a.c || (mk() === "grab" ? b.ids.reduce((n, id) => n + P(id).c, 0) - a.ids.reduce((n, id) => n + P(id).c, 0) : 0) || a.t - b.t);
}
function moveTeam(id) { const p = P(id); if (!p || !teamsOn() || H.status !== "lobby") return; p.tm = ((+p.tm || 0) + 1) % Math.max(1, Math.min(TEAMS.length, (H.tn || 1) + (Object.keys(H.players).length > 4 * (H.tn || 1) ? 1 : 0))); H.tn = Math.max(H.tn || 1, p.tm + 1); H.tmHand = 1; flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true); }
function remixTeams() { if (!teamsOn() || H.status !== "lobby") return; H.tmHand = 0; mixTeams(); flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true); }
/** A player's game record at the start: no coins, no answers, first question. (Also a follow-up round's fresh start.) */
function blankPlayer() {
    return { c: 0, r: 0, n: 0, st: 0, best: 0, h: 0, code: "", qn: 0, ord: medOn() ? [] : shuffledOrder(), g: {}, sh: 0, la: null, fb: null, hk: null, hit: null, cr: 0, sa: 0, sk: 0, sc: 0, sn: 0, at: Date.now(),
        av: 0, pu: "", dbl: 0, blk: 0, ins: 0, box: 0, vs: 0, top: 0, qt: Date.now(), sm: 0, sp: 0, su: 0, ...(mk() ? { code: "go", gs: MC.newPlayer(mk()) } : {}) };
}
function shuffledOrder() { const o = H.qs.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
function feed(txt, kind, vs) { H.feed = (H.feed || []).concat([Object.assign({ t: Date.now(), txt, k: kind || "" }, vs ? { vs } : {})]).slice(-12); }

function handle(id, d, sends) {
    let p = P(id);
    if (!p) {
        let nm = "", ni = -1, pk = "", tc = false;
        if (d.tp != null && d.ni == null && !d.nm) {   // Dec 18: Teacher sign-in. The hub server checks the PIN; nothing they play is saved.
            if (Object.values(H.players).some((x) => x.tc)) { sendErr(id, "A teacher is already playing in this game."); return; }
            const r = TJ.okPin(d.tp) ? TJ.check(id, d.tp, () => { if (hosting && H && PL[id] && !P(id)) { const s = new Set(); handle(id, PL[id], s); flush(s); } }) : { msg: "Your PIN is 4 to 8 numbers." };
            if (!r) return;   // the server is checking it
            if (!r.ok) { sendErr(id, r.msg); return; }
            nm = TJ.nameFor(r.nm, H.players); tc = true;
        } else if (d.ni == null && !d.nm) return;
        else if (H.mode === "roster") {
            ni = Math.floor(+d.ni); nm = H.names[ni] || "";
            const holder = Object.keys(H.players).find((k) => H.players[k].ni === ni);
            if (!nm || holder) { sendErr(id, nm ? "That name is taken. Pick yours, or ask your teacher to free it." : "Pick your name from the list."); return; }
            pk = PC.kidKey(nm);
        } else {
            nm = V.cleanTyped(d.nm); if (!nm) { sendErr(id, "Type your first name and last initial."); return; }
            // A typed name that matches the roster ("ava r", "Ava R") plays as that roster name and profile: no duplicates.
            const names = rosterShort(), at = PC.matchRoster(nm, names);
            if (at >= 0) {
                nm = names[at]; pk = PC.kidKey(nm);
                if (Object.values(H.players).some((x) => x.pk === pk)) { sendErr(id, nm + " is already playing. Ask your teacher to free that name."); return; }
            } else {
                const used = new Set(Object.values(H.players).map((x) => x.nm.toLowerCase())); let k = 2, base = nm;
                while (used.has(nm.toLowerCase())) nm = base + " " + k++;
            }
        }
        if (A.cap && Object.keys(H.players).length >= A.cap) { sendErr(id, "This game is full (" + A.cap + " players)."); return; }
        const kid = pk && PF ? PF[pk] : null, kAv = kid && Number.isInteger(kid.av) && kid.av < PC.avatarsOpen(kid.xp) ? kid.av : -1;
        p = H.players[id] = Object.assign({ nm, ni, pk }, tc ? { tc: 1 } : {}, blankPlayer(), { av: kAv >= 0 ? kAv : Math.floor(Math.random() * Math.min(V.AVATARS.length, PC.avatarsOpen(kid ? kid.xp : 0))) });
        if (ni >= 0) H.taken = (H.taken || []).concat([ni]);
        if (kid && Number.isInteger(kid.vs) && kid.vs < skOpen(p)) p.vs = kid.vs;   // the vault skin they picked last game
        p.lk = kid && Buddy.validLook(kid.lk) && kid.lk ? Buddy.cleanLook(kid.lk, lkMe(p)) : Buddy.seedLook(nm);   // their character's outfit
        placeTeam(p); if (teamsOn()) Object.keys(H.players).forEach((x) => sends.add(x));   // a remix can move others too
        feed(nm + " joined", "join"); sends.add("room");
    }
    // Waiting room: a character any time, a starting power-up until the game starts.
    if (d.av != null && Number.isInteger(+d.av) && +d.av >= 0 && +d.av < avOpen(p) && +d.av !== p.av) { p.av = +d.av; sends.add("room"); }
    if (typeof d.lk === "string" && Buddy.validLook(d.lk) && d.lk) { const lk = Buddy.cleanLook(d.lk, lkMe(p)); if (lk !== p.lk) { p.lk = lk; sends.add("room"); } }
    if (d.pu != null && !mk() && H.status === "lobby" && (d.pu === "" || V.starter(d.pu))) p.pu = d.pu;
    // Dec 15: times this student left full screen (js/fullGate.js). Teacher's panel only.
    if (typeof d.fs === "string" && d.fs !== p.fs && FSC.parse(d.fs)) { p.fs = d.fs; panelSig = ""; }
    // A vault skin, any time, once the student has held enough coins to unlock it.
    if (d.vs != null && Number.isInteger(+d.vs) && +d.vs >= 0 && +d.vs < skOpen(p) && +d.vs !== (p.vs || 0)) p.vs = +d.vs;
    // A new vault code.
    if ((+d.cn || 0) > p.sc) { p.sc = +d.cn; if (!mk() && V.validCode(d.code)) { p.code = d.code; p.hit = null; } }
    // An answer to the question on their screen.
    const a = d.a;
    if (a && (+a.n || 0) > p.sa) {
        p.sa = +a.n;
        /* Dec 7: an answer the game can't take gets a reply (p.nk) at once. With none, the page sat on "Checking…" until its 10 s timeout. */
        const nk = (why) => { p.nk = { n: +a.n, why }; };
        if (H.paused) nk("The game is paused. Submit again when your teacher starts it.");   // nothing counts until the teacher resumes
        else if (H.exit && !H.exit.done) exitAnswer(id, p, a);
        else if (H.redo && !H.redo.done) redoAnswer(id, p, a);
        else if ((+p.cd || 0) > Date.now()) nk("Two misses in a row. Look over your work, then submit in " + Math.ceil((p.cd - Date.now()) / 1000) + " s.");   // slowing down after 2 misses in a row
        else if (H.status !== "play") nk("The game isn't taking answers right now.");
        else if (!p.code) nk("Set your vault code first.");
        else if (+a.q !== p.qn || !qOf(p, p.qn)) nk("That question already moved on. Here is your next one.");
        else if (H.opts.work !== false && !d.img) nk("Your work didn't come through. Draw on the pad, then submit again.");
        else if (H.status === "play" && +a.q === p.qn && p.code && qOf(p, p.qn) && !(H.opts.work !== false && !d.img)) {   // work required: an answer with no pad picture is not taken
            p.ta = (+p.ta || 0) + 1; p.f0 = +p.f0 || Date.now(); p.f1 = Date.now();   // effort for Student Progress: every try, first and last answer time
            const q = qOf(p, p.qn), typed = answerOf(q, a.t), ok = V.checkAnswer(q, typed), qi = p.ord[p.qn % p.ord.length];
            const second = p.rt === p.qn;   // this is their second (or later) try at this question
            let plus = 0, x2 = [], box = null, taxed = null;
            const steps = H.opts.steps !== false ? V.stepsFor(q) : [];
            if (second && p.sm) stepTry(p, q, qi, typed, ok, steps);
            else if (second) {
                // Only the first try counts for percent right and the report; a fix on the second try earns half coins.
                let gm = null;
                if (ok) {
                    plus = Math.round((V.coinsFor(1) + medPlus(q)) / 2); p.st = 1; classRight();
                    if (bonusOn()) { plus *= 2; x2.push("bonus"); }
                    if (mk()) { gm = modeRight(id, p, q, plus, true, x2, p.rl === p.qn); plus = gm.plus; } else p.c += plus;
                    const last = (p.lg || []).slice().reverse().find((x) => x.i === qi && !x.ok); if (last) last.fx = 1;
                }
                p.fb = { q: p.qn, ok, y: typed, a: ok ? "" : q.a, plus, x2, box: null, second: 1, ...(gm ? { gm } : {}) };
                if (ok) p.la = { qi, q: p.qn, y: typed, ok, second: 1 };   // a miss keeps the first try, so "Count it" still counts that one
                p.rt = -1; nextQ(p); missRow(p, ok);
            } else {
                p.n++; let gm = null, ef = "";
                if (mk() && H.gm) { const real = Date.now() - (+p.qt || 0) >= V.STEP_TRY_MS; if (!ok && real) p.rl = p.qn; if (ok || real) ef = MC.effort(mk(), H.gm, p); }   // effort: right, or a real try
                if (ok && mk()) {
                    p.r++; p.st++; p.best = Math.max(p.best, p.st); plus = V.coinsFor(p.st) + medPlus(q); classRight();
                    if (bonusOn()) { plus *= 2; x2.push("bonus"); }
                    gm = modeRight(id, p, q, plus, false, x2); plus = gm.plus; if (mk() === "kraken") sends.add("room");
                }
                else if (ok) {
                    p.r++; p.st++; p.best = Math.max(p.best, p.st); plus = V.coinsFor(p.st) + medPlus(q); classRight(); p.h = Math.min(V.MAX_HACKS, p.h + 1);
                    if (p.dbl > 0) { plus *= 2; p.dbl--; x2.push("double"); }
                    if (bonusOn()) { plus *= 2; x2.push("bonus"); }
                    if (comeback(id)) { const cb = V.comebackPlus(plus); plus += cb; x2.push("comeback"); }
                    const tx = taxOn(p);   // a Tax sabotage: a quarter of this answer's coins go to the player who set it
                    if (tx) { const cut = V.taxCut(plus); plus -= cut; tx.c += cut; taxed = { by: p.tax.nm, cut }; feed(tx.nm + "'s Tax took " + cut + " coins from " + p.nm, "sab"); sends.add(p.tax.by); p.tax = null; }
                    p.c += plus;
                    if (p.r % V.BOX_EVERY === 0 || p.mb) { box = V.rollBox(Math.random, H.opts.dj === false); openBox(p, box); p.mb = 0; }
                }
                else { p.st = 0; if (mk()) gm = MC.miss(mk(), H.gm, p); }
                const stepIn = !ok && steps.length > 0, retry = !ok && !stepIn && H.opts.retry !== false;
                p.la = { qi, q: p.qn, y: typed, ok };
                tally(p, qi, typed, ok, a); keepWork(id, qi, d.img);
                if (stepIn) {
                    // Step-by-step help: a real first try unlocks step 1. A quick guess unlocks nothing yet.
                    const fast = Date.now() - (+p.qt || 0) < V.STEP_TRY_MS;
                    p.sm = 1; p.sp = fast ? 0 : 1; p.su = Date.now(); p.rt = p.qn;
                    p.fb = Object.assign(stepFb(p, q, typed, steps, fast ? "fast" : "step"), gm ? { gm } : {});
                } else {
                    p.fb = retry ? { q: p.qn, ok, y: typed, a: "", plus: 0, x2, box: null, retry: 1, hint: q.h || V.hintFor(typed, q.a, q.q) } : Object.assign({ q: p.qn, ok, y: typed, a: ok ? "" : q.a, plus, x2, box }, taxed ? { tax: taxed } : {});
                    if (gm) p.fb.gm = gm; if (mk() && retry && p.rl === p.qn) p.fb.full = 1;
                    if (retry) p.rt = p.qn; else nextQ(p);
                    missRow(p, ok);
                }
                if (ef) p.fb.ef = ef;
            }
        }
    }
    // A hack: one guess at a classmate's vault code.
    const k = d.k;
    if (k && !mk() && (+k.n || 0) > p.sk) {
        p.sk = +k.n;
        const t = P(k.to), g = String(k.g || "");
        if (H.status !== "play" || H.redo || H.exit || H.paused || !t || k.to === id || !V.validCode(g)) p.hk = { n: p.sk, to: k.to || "", g, m: "", why: "That vault can't be hacked." };
        else if (mates(p, t)) p.hk = { n: p.sk, to: k.to, g, m: "", why: t.nm + " is on your team. Hack another team's vault." };
        else if (lockOn()) p.hk = { n: p.sk, to: k.to, g, m: "", why: "Lockdown! No hacking until it ends. Answer questions." };
        else if ((+p.jam || 0) > Date.now()) p.hk = { n: p.sk, to: k.to, g, m: "", why: "Your hacks are jammed for " + Math.ceil((p.jam - Date.now()) / 1000) + " more seconds." };
        else if (p.h < 1) p.hk = { n: p.sk, to: k.to, g, m: "", why: "No hacks left. Answer a question to earn one." };
        else if (shielded(t)) p.hk = { n: p.sk, to: k.to, g, m: "", why: t.nm + "'s vault has a firewall up. Try someone else." };
        else if (t.blk && V.codeMarks(t.code, g) === "2".repeat(V.CODE_LEN)) {
            p.h--; t.blk = 0; t.hit = { by: p.nm, lost: 0, at: Date.now(), blocked: 1 };
            p.hk = { n: p.sk, to: k.to, g, m: "", why: "You cracked it, but " + t.nm + "'s Shield blocked you! The Shield is gone now. Try again." };
            feed(t.nm + "'s Shield blocked a crack!", "block"); sends.add(k.to);
        }
        else {
            p.h--;
            const m = V.codeMarks(t.code, g);
            p.g[k.to] = (p.g[k.to] || []).concat([g + ":" + m]).slice(-8);   // "465:211" (Firestore keeps no lists inside lists)
            let steal = 0;
            let grace = 0;
            if (m === "2".repeat(V.CODE_LEN) && graceFor(k.to)) {
                // Grace lock: once a game, a student in the bottom half who gets cracked keeps every coin. The hacker still
                // finds GRACE_GIFT new coins (made, not taken), so the crack still pays and nobody behind is crushed.
                grace = 1; t.gr = 1; steal = PC.GRACE_GIFT; p.c += steal; p.cr++;
                t.code = ""; t.sh = Date.now() + V.SHIELD_MS; t.hit = { by: p.nm, lost: 0, at: Date.now(), grace: 1 };
                Object.values(H.players).forEach((x) => { delete x.g[k.to]; if (x.spy) delete x.spy[k.to]; });
                feed(p.nm + " cracked " + t.nm + "'s vault, but a grace lock kept their coins", "crack", t.vs || 0); sends.add(k.to);
            } else if (m === "2".repeat(V.CODE_LEN)) {
                steal = V.stealFrom(t.c); if (t.ins) steal = Math.round(steal / 2); t.c -= steal; p.c += steal; p.cr++;
                t.code = ""; t.sh = Date.now() + V.SHIELD_MS; t.hit = { by: p.nm, lost: steal, at: Date.now() };
                Object.values(H.players).forEach((x) => { delete x.g[k.to]; if (x.spy) delete x.spy[k.to]; });   // the old code is gone for everyone
                feed(p.nm + " cracked " + t.nm + "'s vault (+" + steal + ")", "crack", t.vs || 0); sends.add(k.to);
            }
            p.hk = Object.assign({ n: p.sk, to: k.to, g, m, steal, tn: t.nm }, grace ? { grace: 1 } : {});
        }
    }
    // A sabotage: spend coins to slow down a player who is ahead (see V.SABOTAGES for the rules).
    const sb = d.sb;
    if (sb && (+sb.n || 0) > (+p.ssb || 0)) {
        p.ssb = +sb.n;
        if (mk()) { if (/^md:[123]$/.test(String(sb.k))) medPick(p, +String(sb.k).slice(3)); else if (/^gm:[a-z]$/.test(String(sb.k))) modeAct(id, p, sb, sends); sends.add(id); return; }
        if (V.djKey(sb.k)) { djPick(id, p, V.djKey(sb.k)); sends.add(id); return; }
        if (sb.k === "bk:shld") { bankShield(p); sends.add(id); return; }
        if (/^md:[123]$/.test(String(sb.k))) { medPick(p, +String(sb.k).slice(3)); sends.add(id); return; }
        const t = P(sb.to), s = V.sabotage(sb.k), now = Date.now(), no = (why) => { p.sbr = { n: p.ssb, ok: 0, why }; };
        if (H.status !== "play" || H.redo || H.exit || H.paused || H.opts.sab === false || !s || !t || sb.to === id) no("You can't sabotage right now.");
        else if (mates(p, t)) no(t.nm + " is on your team.");
        else if (lockOn()) no("Lockdown! No sabotages until it ends.");
        else if ((+p.sbc || 0) > now) no("Your sabotage is recharging. Ready in " + Math.ceil((p.sbc - now) / 1000) + " s.");
        else if (p.c < s[2]) no(s[1] + " costs " + s[2] + " coins. Answer more questions first.");
        else if (!V.canSabotage(p.c, t.c)) no("You can only sabotage players with at least as many coins as you.");
        else if (shielded(t)) no(t.code ? t.nm + " has a firewall up. Try someone else." : t.nm + " is setting a new vault code. Try someone else.");
        else if ((+t.sbs || 0) > now) no(t.nm + " was just sabotaged. Give them a minute.");
        else if (s[0] === "spy" && V.spyPick((p.spy || {})[sb.to]) < 0) no("You already know all of " + t.nm + "'s code. Hack it!");
        else {
            p.c -= s[2]; p.sbc = now + V.SAB_COOL_MS; t.sbs = now + V.SAB_SAFE_MS;
            const r = { n: p.ssb, ok: 1, k: s[0], tn: t.nm };
            if (s[0] === "fog") t.fog = now + V.FOG_MS;
            else if (s[0] === "jam") t.jam = now + V.JAM_MS;
            else if (s[0] === "tax") t.tax = { by: id, nm: p.nm, until: now + V.TAX_MS };
            else if (s[0] === "spy") { const known = (p.spy || {})[sb.to] || "", i = V.spyPick(known); p.spy = Object.assign({}, p.spy, { [sb.to]: known + i }); r.i = i; r.d = t.code[i]; }
            p.sbr = r; t.sbh = { k: s[0], by: p.nm, at: now };
            feed(p.nm + " used " + s[1] + " on " + t.nm, "sab"); sends.add(sb.to);
        }
    }
    sends.add(id);
}
/** A grace lock is ready for this student: not used yet this game, and in the bottom half of 2 or more players. */
function graceFor(id) {
    const t = P(id); if (!t || t.gr) return false;
    const order = ranked(), rank = order.findIndex((x) => x.id === id) + 1;
    return order.length >= 2 && rank > Math.ceil(order.length / 2);
}
/** A Shield bought with banked coins (once a game). The coins come off the bank when the game saves to profiles. */
function bankShield(p) {
    const no = (why) => { p.bkr = { n: p.ssb, ok: 0, why }; }, kid = kidOf(p), have = kid ? PC.summary(kid).coins : 0;
    if (!running() || H.redo || H.exit) no("You can't do that right now.");
    else if (!profOn() || !p.pk) no("Banked coins aren't on for this game.");
    else if (p.bsp) no("You already brought a Shield this game.");
    else if (p.blk || (H.status === "lobby" && p.pu === "shield")) no("You already have a Shield.");
    else if (have < PC.BANK_SHIELD) no("A Shield costs " + PC.BANK_SHIELD + " banked coins. You have " + have + ".");
    else { p.blk = 1; p.bsp = PC.BANK_SHIELD; p.bkr = { n: p.ssb, ok: 1 }; }
}
/** This student's profile right now: what's saved plus this game so far (nothing is written until Game over). */
function livePf(p) {
    if (!profOn() || !p.pk || PF == null) return null;
    if (p.pres) return p.pres;
    const kid = kidOf(p), g = PC.vaultGain(p, H.qs), r = PC.applyGain(kid, g, PC.dayOf()), s = PC.summary(r.kid);
    s.gx = g.xp + PC.XP.lock * r.locks.length; s.gb = g.bank; s.g0 = kid ? +kid.g || 0 : 0; s.coins = Math.max(0, s.coins - (+p.bsp || 0));
    if (p.plv == null) p.plv = PC.levelOf(kid || {});
    if (s.lv > p.plv) { p.plk = { l: r.locks[r.locks.length - 1] || "", at: Date.now() }; p.plv = s.lv; }
    return s;
}
/** Game over: add each roster student's game to their profile, in one transaction. Runs once a game. */
async function saveProfiles() {
    if (!H || !profOn() || H.pfSaved || H.pfBusy) return;
    const per = H.per, code = H.code, gains = {}, who = {};
    Object.keys(H.players).forEach((id) => {
        const p = H.players[id]; if (!p.pk) return;
        const g = PC.vaultGain(p, H.qs); if (!g.n && !p.bsp) return;   // joined but never answered: nothing to add
        if (mk()) { g.best.c = 0; if (H.pbk) g.best.m = { [H.pbk]: p.c }; }   // the "most coins in one game" best stays a Vault Raid record
        g.av = p.av; g.vs = p.vs || 0; g.lk = p.lk || ""; gains[p.nm] = g; who[p.nm] = id;
    });
    if (!Object.keys(gains).length) { H.pfSaved = true; return; }
    H.pfBusy = true; panelSig = "";
    try {
        const out = await creditProfiles(A.store().rooms, per, gains);
        if (!H || H.code !== code) return;
        if (out.kids) PF = out.kids;
        Object.entries(out.res).forEach(([nm, r]) => {
            const p = P(who[nm]); if (!p) return;
            p.pres = Object.assign({}, r.sum, { gx: gains[nm].xp + PC.XP.lock * r.locks.length, gb: gains[nm].bank, nl: r.locks, nb: r.badges, saved: 1 });
        });
        H.pfSaved = true; note = "";
        flush(everyone());
    } catch (e) { note = "Could not save to student profiles (" + ((e && e.code) || "connection") + "). Tap Save to profiles to try again."; }
    if (H) H.pfBusy = false; panelSig = ""; saveSoon(true); drawLivePanel(true);
}
/* ---------- send it back: everyone tries a gone-over question again ---------- */
const REDO_COINS = 15;
const redoN = () => 100000 + (H.redo ? H.redo.k : 0);   // a question number no regular question uses
function redoAnswer(id, p, a) {
    const rd = H.redo; if (+a.q !== redoN() || rd.res[id]) return;
    const q = H.qs[rd.qi], typed = answerOf(q, a.t), ok = V.checkAnswer(q, typed);
    rd.res[id] = { ok: ok ? 1 : 0, y: typed.slice(0, 40) };
    const plus = ok ? REDO_COINS : 0; p.c += plus;
    p.fb = { q: redoN(), ok, y: typed, a: ok ? "" : q.a, plus, x2: [], box: null, redo: 1 };
}
/** After going over a missed question, send it to every student's screen once more. The game reopens just for this question.
    Unless the teacher sends it blank, the work on the board's whiteboard page goes with it: each student's pad starts
    with the teacher's work on it (a picture under their own ink), so they pick up where the class left off. */
function sendBack(qi, blank) {
    if (!H || H.status !== "done" || !H.qs[qi]) return;
    const key = reviewInkKey(qi);
    if (H.redo && H.redo.res) H.rdl = (H.rdl || []).concat([{ qi: H.redo.qi, res: H.redo.res }]).slice(-12);   // keep earlier send-backs for Student Progress
    H.redo = { qi, k: ((H.redo && H.redo.k) || 0) + 1, res: {}, at: Date.now(), done: 0, mine: blank ? 0 : 1 };
    H.review = { qi, ans: false }; H.status = "play"; H.ends = 0; H.bonus = 0; H.show = null; redoWork = null;
    feed("Try it again!", "start"); flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
    if (!blank) { const k = H.redo.k; teacherWork(key).then((w) => { if (!H || !H.redo || H.redo.k !== k || H.redo.done) return; redoWork = w ? Object.assign({ k }, w) : null; H.redo.mine = w ? 1 : 0; flush(new Set(["room"])); panelSig = ""; drawLivePanel(true); }); }
}
let redoWork = null;   // { k, img, w, h }: the picture of the teacher's work for the redo now running (kept off H so heartbeats stay small)
/** The whiteboard page the board shows for a gone-over question (the same key boardApp's whiteboard uses). */
function reviewInkKey(qi) {
    const S = A.S, base = [S.week, S.period, "d" + S.day, "vr" + String(H.rid || H.code || "").replace(/\W/g, "") + "q" + qi].join("_");
    const pg = S.wb && S.wb.pg && S.wb.pg.k === base ? Math.max(0, Math.floor(+S.wb.pg.n || 0)) : 0;
    return base + (pg ? "_pg" + pg : "");
}
/** The teacher's whiteboard page as a picture: math tools under the ink, cut down to just the part with work on it.
    Transparent where there is no work, so it sits on the student's paper. null when the page is empty. */
async function teacherWork(key) {
    let d = null; try { d = await RM().get("teacher/" + A.store().rooms.uid() + "/ink/" + key); } catch (e) { d = null; }
    const strokes = d && Array.isArray(d.strokes) ? d.strokes : [], items = d && Array.isArray(d.items) ? d.items : [];
    if (!strokes.length && !items.length) return null;
    const ar = +d.ar > 0.3 && +d.ar < 5 ? +d.ar : 1.85, W = 1400, Hh = Math.round(W / ar);
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; return c; };
    const ink = mk(), x = ink.getContext("2d"), css = (v, f) => (getComputedStyle(document.documentElement).getPropertyValue(v).trim() || f);
    const PEN = { ink: css("--pen-ink", "#14213D"), blue: css("--pen-blue", "#1552D6"), red: css("--pen-red", "#C62828"), green: css("--pen-green", "#1B7F3B") }, SIZES = [3, 6, 11];
    x.lineCap = "round"; x.lineJoin = "round";
    strokes.forEach((st) => {   // the same drawing as the board's whiteboard (boardApp drawStroke)
        const p = st && st.p; if (!Array.isArray(p) || p.length < 2) return;
        x.globalCompositeOperation = st.e ? "destination-out" : "source-over"; x.globalAlpha = st.h ? 0.38 : 1;
        x.strokeStyle = st.h && (st.c === "ink" || !PEN[st.c]) ? "#F2B33D" : (PEN[st.c] || PEN.ink);
        drawInk(x, { pts: boardPts(p, W, Hh), w: (st.e ? 5 : st.h ? 3.4 : 1) * (SIZES[st.w] || 6) * W / 1400, kind: st.e ? "eraser" : st.h ? "hi" : "pen", color: x.strokeStyle });   // Dec 8: smooth ink
    });
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    const all = mk(), y = all.getContext("2d");
    try { if (items.length) drawItems(y, items, W, Hh); } catch (e) { /* a tool that won't draw: the ink still goes */ }
    y.drawImage(ink, 0, 0);
    // Crop to the work, with a margin.
    const px = y.getImageData(0, 0, W, Hh).data; let x0 = W, y0 = Hh, x1 = -1, y1 = -1;
    for (let j = 0; j < Hh; j += 2) for (let i = 0; i < W; i += 2) if (px[(j * W + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 < 0) return null;
    const m = 24; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W, x1 + m); y1 = Math.min(Hh, y1 + m);
    const cw = x1 - x0, ch = y1 - y0, sc = Math.min(1, 900 / Math.max(cw, ch)), out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(cw * sc)); out.height = Math.max(1, Math.round(ch * sc));
    out.getContext("2d").drawImage(all, x0, y0, cw, ch, 0, 0, out.width, out.height);
    let img = out.toDataURL("image/png"); if (img.length > 300000) img = out.toDataURL("image/webp", 0.85);
    if (img.length > 600000 || !/^data:image\/(png|webp)/.test(img)) img = out.toDataURL("image/webp", 0.6);
    // How big it was on the board, as a share of the board's width, so the student sees it at about the same size.
    return img.length > 700000 ? null : { img, w: out.width, h: out.height, fw: +(cw / W).toFixed(3) };
}
function finishRedo() {
    const rd = H && H.redo; if (!rd || rd.done) return;
    const r = Object.values(rd.res); rd.done = 1; H.show = null;
    H.redos = (H.redos || []).filter((x) => x.qi !== rd.qi).concat([{ qi: rd.qi, ok: r.filter((x) => x.ok).length, of: r.length }]);
    H.status = "done"; flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
}
/** The answers sent back so far for the question tried again, grouped like live notes (right ones first, then the misses, most common first). */
function redoGroups() {
    const rd = H.redo, res = {}; if (!rd) return [];
    Object.keys(rd.res || {}).forEach((id) => { if (P(id)) res[id] = { y: String(rd.res[id].y || "").trim(), ok: !!rd.res[id].ok }; });
    const ids = Object.keys(res), right = answerGroups(res, ids.filter((id) => res[id].ok), sameY), miss = answerGroups(res, ids.filter((id) => !res[id].ok), sameY);
    right.forEach((g) => { g.ok = true; g.byYou = g.ids.some((id) => rd.res[id].ct); }); miss.forEach((g) => { g.ok = false; });
    return right.concat(miss);
}
/** Count one group of missed answers to the question tried again right: each student gets what a right try earns
    (the +REDO_COINS), and anyone who sends the same answer later in this try gets it right on their own. Scores only go up. */
function countRedo(gy) {
    const rd = H && H.redo; if (!rd || rd.done || !gy) return;
    const q = H.qs[rd.qi], g = redoGroups().find((x) => !x.ok && !x.blank && x.y === gy); if (!q || !g) return;
    const sends = new Set(["room"]);
    g.ids.forEach((id) => {
        const r = rd.res[id], p = P(id); if (!r || r.ok || !p) return;
        r.ok = 1; r.ct = 1; p.c += REDO_COINS;
        if (p.fb && p.fb.redo && p.fb.q === redoN()) p.fb = Object.assign({}, p.fb, { ok: true, a: "", plus: REDO_COINS, fixed: 1 });
        sends.add(id);
    });
    if (!q.al.includes(gy)) q.al = q.al.concat([gy]).slice(-6);
    flush(sends); saveSoon(true); panelSig = ""; drawLivePanel(true);
}
let rdOpen = null, rdSeen = 0;   // the answer group opened on the Trying it again panel, and which send-back it was for
/** The Trying it again panel's answers: one row per answer, tap a row for who sent it and Count it right. */
function redoAnswers() {
    const rd = H.redo, gs = redoGroups(), wrap = el("div", "vrqbody vrredoans");
    if (rdSeen !== rd.k) { rdSeen = rd.k; rdOpen = null; }
    if (!gs.length) { wrap.append(el("p", "gpnote", "Answers show here as they come in.")); return wrap; }
    const max = Math.max(1, ...gs.map((g) => g.n)), box = el("div", "lngroups");
    gs.forEach((g) => {
        const gk = (g.ok ? "r:" : "m:") + (g.blank ? "" : g.y), isOpen = rdOpen === gk, st = g.ok ? "ok" : "no";
        const b = btn("lngrp " + st + (isOpen ? " on" : ""), null, () => { rdOpen = isOpen ? null : gk; panelSig = ""; drawLivePanel(true); });
        b.setAttribute("aria-expanded", String(isOpen));
        const label = el("span", "lngy"); if (g.blank) label.append("No answer"); else label.append(V.mathText(g.y)); if (g.byYou) label.append(el("small", "vrbyyou", " counted by you"));
        const bar = el("span", "lngbar"), fill = el("i"); fill.style.width = Math.round(g.n / max * 100) + "%"; bar.append(fill);
        b.append(el("span", "lngmk", g.ok ? "✓" : "✗"), label, bar, el("b", "lngn", String(g.n)));
        b.setAttribute("aria-label", (g.blank ? "No answer" : g.y) + ": " + g.n + (g.n === 1 ? " answer" : " answers") + (g.ok ? ", right" : ", missed"));
        box.append(b);
        if (!isOpen) return;
        const more = el("div", "lngmore"), names = el("div", "lnnames");
        g.ids.forEach((id) => { const x = P(id); if (x) names.append(el("span", "lnname", x.nm)); });
        more.append(names);
        if (!g.ok && !g.blank) {
            const r = el("div", "gpbtns");
            r.append(btn("gpok vrcount", "Count it right" + (g.n > 1 ? " for all " + g.n : ""), () => countRedo(g.y)));
            more.append(r, el("small", "vrsub", "+" + REDO_COINS + " " + unitNm() + " each. Anyone who sends " + g.y + " later in this try gets it right too."));
        }
        box.append(more);
    });
    wrap.append(box);
    return wrap;
}
const redoCount = () => { const r = Object.values((H.redo && H.redo.res) || {}); return { of: r.length, ok: r.filter((x) => x.ok).length, n: Object.keys(H.players).length }; };

/* ---------- pause: freeze the clock and every screen so the teacher can teach ---------- */
function setPause(on) {
    if (!H || H.status !== "play") return;
    if (on && !H.paused) { H.paused = Date.now(); feed("Paused", "pause"); }
    else if (!on && H.paused) {
        const gap = Date.now() - H.paused; H.paused = 0;
        if (H.ends) H.ends += gap;
        if (+H.bonus > 0) H.bonus = +H.bonus + gap;
        if (+H.lock > 0) H.lock = +H.lock + gap;
        if (mk()) MC.shift(mk(), H.gm, gap);
        Object.values(H.players).forEach((p) => {
            // qt and su: the step timers (a stuck student's next step, "read the step") wait out the pause too (Dec 1 audit)
            ["cd", "sh", "fog", "jam", "sbc", "sbs", "qt", "su"].forEach((k) => { if ((+p[k] || 0) > 0) p[k] = +p[k] + gap; });
            if (p.tax) p.tax.until += gap;
        });
        feed("Back to the game!", "start");
    }
    flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
}

/* ---------- more time (Eddie, Dec 14: "a way to add time to an active game") ---------- */
const ADD_MINS = [1, 3, 5];
function addTime(mins) {
    if (!H || H.status !== "play" || !H.ends) return;
    claim();
    H.ends = +H.ends + mins * 60000; endArm = 0;
    feed("+" + mins + (mins === 1 ? " minute" : " minutes") + " on the clock!", "start");
    flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
}

/* ---------- step-by-step help after a miss ----------
   How it's built to work for 12-year-olds (and not get gamed):
   - A real try comes first. A wrong answer in the first few seconds of a question is a guess: it counts as a
     miss and unlocks no step ("Steps unlock after a real try"). So spamming wrong answers to see steps doesn't pay.
   - Each step costs coins: a right answer after a miss earns 60%, then 40%, 25%, 20% (V.STEP_PAY). The coin meter
     shrinks in front of them, so trying hard before asking for the next step is the better deal (loss aversion).
   - Solving it with one step or fewer still earns a hack, so the comeback feels like a win, not a consolation.
   - Their phone/Chromebook makes them read a step (a few seconds) and write new work on the pad before trying again.
   - Steps never give the final answer. After the last step, one more miss shows the answer and moves on.
   - Only the first try counts in the report and percent right. Steps used are private: the student and the Remote. */
function nextQ(p) { p.qn++; p.sm = 0; p.sp = 0; p.qt = Date.now(); }
function stepFb(p, q, typed, steps, kind) {
    const pay = V.STEP_PAY[Math.max(1, Math.min(p.sp, V.STEP_PAY.length - 1))];
    return { q: p.qn, ok: false, y: typed, a: "", plus: 0, x2: [], box: null, retry: 1, step: 1, kind, t: Date.now(), sp: steps.slice(0, p.sp), sn: steps.length,
        worth: Math.max(2, Math.round(V.coinsFor(1) * pay)), ...(mk() ? { full: p.rl === p.qn || p.sp > 0 ? 1 : 0 } : {}), hack: !mk() && p.sp <= 1 ? 1 : 0 };
}
/** Stuck: no new try for a while after a miss, so the next step drops onto their board by itself (and the coins drop like any step). */
function stuckSteps() {
    if (H.paused || (H.exit && !H.exit.done) || (H.redo && !H.redo.done) || H.opts.steps === false) return;
    const now = Date.now(), sends = new Set();
    Object.keys(H.players).forEach((id) => {
        const p = H.players[id];
        if (!p.sm || p.rt !== p.qn || !p.code || now - Math.max(+p.su || 0, +p.qt || 0) < V.STEP_STUCK_MS) return;
        const q = qOf(p, p.qn), steps = V.stepsFor(q); if (p.sp >= steps.length) return;
        p.sp++; p.su = now;
        const last = (p.lg || []).slice().reverse().find((x) => x.i === p.ord[p.qn % p.ord.length] && !x.ok); if (last) last.sp = p.sp;
        p.fb = stepFb(p, q, (p.la && p.la.y) || "", steps, "auto"); sends.add(id);
    });
    if (sends.size) { flush(sends); saveSoon(); }
}
/** A second (or later) try at a question in step mode. */
function stepTry(p, q, qi, typed, ok, steps) {
    const last = (p.lg || []).slice().reverse().find((x) => x.i === qi && !x.ok);
    if (ok) {
        let plus = Math.max(2, Math.round(V.coinsFor(1) * V.STEP_PAY[Math.max(1, Math.min(p.sp, V.STEP_PAY.length - 1))])); const x2 = [];
        if (bonusOn()) { plus *= 2; x2.push("bonus"); }
        p.st = 1; classRight(); let gm = null;
        if (mk()) { gm = modeRight(Object.keys(H.players).find((x) => H.players[x] === p), p, q, plus, true, x2, p.rl === p.qn || p.sp > 0); plus = gm.plus; } else p.c += plus;
        const hack = !mk() && p.sp <= 1; if (hack) p.h = Math.min(V.MAX_HACKS, p.h + 1);
        if (last) { last.fx = 1; last.sp = p.sp; }
        p.fb = { q: p.qn, ok: true, y: typed, a: "", plus, x2, box: null, second: 1, steps: p.sp, hack: hack ? 1 : 0, ...(gm ? { gm } : {}) };
        p.la = { qi, q: p.qn, y: typed, ok: true, second: 1 };
        p.rt = -1; nextQ(p); missRow(p, true);
        return;
    }
    if (!typed.trim()) {   // Skip: show the answer and move on (no coins)
        if (last) last.sp = p.sp;
        p.fb = { q: p.qn, ok: false, y: "", a: q.a, plus: 0, x2: [], box: null, second: 1, steps: p.sp, skip: 1 };
        p.rt = -1; nextQ(p); return;
    }
    if (p.sp === 0 && Date.now() - (+p.qt || 0) < V.STEP_TRY_MS) {   // still guessing fast: no step yet
        p.fb = stepFb(p, q, typed, steps, "fast");
        return;
    }
    if (p.sp > 0 && Date.now() - (+p.su || 0) < V.STEP_READ_MS - 1500) {   // tried again before reading the step: nothing new
        p.fb = stepFb(p, q, typed, steps, "read");
        return;
    }
    if (p.sp < steps.length) {   // the next step
        p.sp++; p.su = Date.now(); if (last) last.sp = p.sp;
        p.fb = stepFb(p, q, typed, steps, "step");
        return;
    }
    // Every step used and still not it: show the answer and move on.
    if (last) last.sp = p.sp;
    p.fb = { q: p.qn, ok: false, y: typed, a: q.a, plus: 0, x2: [], box: null, second: 1, steps: p.sp, allsteps: 1, sp: steps.slice(0, p.sp) };
    p.rt = -1; nextQ(p); missRow(p, false);
}

/* ---------- slow down guessing: 2 misses in a row means a short wait ---------- */
const COOL_S = 15;
function missRow(p, ok) {
    if (ok) { p.ms = 0; return; }
    p.ms = (p.ms || 0) + 1;
    if (H.opts.slow !== false && p.ms >= 2) { p.cd = Date.now() + COOL_S * 1000; p.ms = 0; }
}

/* ---------- exit ticket: the class's most-missed questions, no coins and no hacks ---------- */
const EXIT_N = 3, EXIT_MAX = 5;
/** The exit ticket's i-th question. Dec 1: kept on the ticket itself (qs), so a picked question reads the same later. */
const exitQ = (ex, i) => (ex.qs && ex.qs[i]) || H.qs[ex.qis[i]];
const exitN = (i) => 200000 + (H.exit ? H.exit.k : 0) * 10 + i;   // question numbers no regular question uses
/** The questions for the exit ticket: the most missed first, then the ones the class got right least often. */
function exitPick() {
    const missed = missedList().map((x) => x.qi);
    const rest = (H.qst || []).map((st, qi) => ({ qi, r: st.n ? st.ok / st.n : 1 })).filter((x) => !missed.includes(x.qi)).sort((a, b) => a.r - b.r).map((x) => x.qi);
    return missed.concat(rest).slice(0, Math.min(EXIT_N, H.qs.length));
}
function startExit(picked) {
    if (!H || H.status !== "done") return;
    fuPick = null;
    claim();
    const list = (picked && picked.length ? picked : exitPick()).filter((x) => (typeof x === "string" ? bankQ(x) : H.qs[x])).slice(0, EXIT_MAX);
    const qis = list.map((x) => (typeof x === "string" ? -1 : x));   // -1: a fresh question from the standards bank (not in the game)
    const qs = list.map((x) => { if (typeof x === "string") return bankQ(x); const q = H.qs[x]; return Object.assign({ q: q.q, a: q.a, al: q.al || [], ch: q.ch || null, c: q.c || "" }, q.fm ? { fm: q.fm } : {}); });
    H.exit = { k: ((H.exit && H.exit.k) || 0) + 1, qis, qs, res: {}, at: Date.now(), done: 0 }; exPick = null;
    H.review = null; H.redo = H.redo && !H.redo.done ? null : H.redo; H.status = "play"; H.ends = 0; H.bonus = 0; H.show = null; H.paused = 0;
    feed("Exit ticket", "start"); flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
}
function exitAnswer(id, p, a) {
    const ex = H.exit, mine = ex.res[id] = ex.res[id] || [], i = mine.length;
    if (i >= ex.qis.length || +a.q !== exitN(i)) return;
    const q = exitQ(ex, i), typed = answerOf(q, a.t);
    mine.push({ ok: V.checkAnswer(q, typed) ? 1 : 0, y: typed.slice(0, 40) });
    p.fb = { q: exitN(i), ok: true, y: typed, a: "", plus: 0, x2: [], box: null, exit: 1, last: mine.length >= ex.qis.length ? 1 : 0 };
}
function exitView(id) {
    const ex = H.exit, mine = ex.res[id] || [], i = mine.length;
    if (i >= ex.qis.length) return { done: 1, of: ex.qis.length };
    const q = exitQ(ex, i);
    return { i, of: ex.qis.length, q: { n: exitN(i), c: "Exit ticket", t: q.q, f: F.formOf(q), ch: q.ch || null } };
}
function finishExit() {
    const ex = H && H.exit; if (!ex || ex.done) return;
    ex.done = 1; ex.end = Date.now(); H.status = "done";
    flush(everyone()); saveSoon(true); panelSig = ""; dtab = "report"; drawLivePanel(true);
}
/** Pick the exit ticket (Eddie, Dec 1: "select question for it so it test on specific standards I want"): every question
    in the game, grouped by standard (its category), the ones nobody answered first, then the ones the class missed most.
    Starts with the automatic pick (the most missed); tap to add or take off, up to EXIT_MAX. */
function exitPicker(p) {
    const st = (qi) => (H.qst || [])[qi] || { n: 0, ok: 0 }, pick = exPick, groups = new Map();
    H.qs.forEach((q, qi) => { const k = q.c || "Questions"; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(qi); });
    const rank = (qi) => { const t = st(qi); return t.n ? t.ok / t.n : -1; };   // nobody answered: first
    const set = (list) => { exPick = list; panelSig = ""; drawLivePanel(true); };
    p.append(hd("Pick the exit ticket"));
    p.append(el("p", "gpnote", "Tap up to " + EXIT_MAX + " questions. Grouped by standard, with the ones nobody answered first. No coins, no hacks, and students don't see right or wrong."));
    const top = el("div", "gpbtns vrexpbar");
    top.append(btn("btn ghost", "Most missed for me", () => set(exitPick())), btn("btn ghost", "Clear", () => set([])));
    p.append(top);
    [...groups.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).forEach((k) => {
        const list = groups.get(k).slice().sort((a, b) => rank(a) - rank(b) || a - b);
        const unseen = list.filter((qi) => !st(qi).n).length, chosen = list.filter((qi) => pick.includes(qi)).length;
        const g = el("details", "vrexpg"); g.dataset.id = "g:" + k; if (chosen || groups.size <= 3) g.open = true;
        const sm = el("summary"); sm.append(el("b", null, k), el("small", null, list.length + (list.length === 1 ? " question" : " questions") + (unseen ? " · " + unseen + " nobody answered" : "") + (chosen ? " · " + chosen + " picked" : "")));
        g.append(sm);
        list.forEach((qi) => {
            const t = st(qi), on = pick.includes(qi), full = !on && pick.length >= EXIT_MAX;
            const b = btn("vrexpq" + (on ? " on" : "") + (!t.n ? " new" : ""), null, () => set(on ? pick.filter((x) => x !== qi) : pick.concat([qi])));
            b.dataset.id = "q" + qi; b.disabled = full; b.setAttribute("aria-pressed", String(on));
            b.append(el("i", "vrexpbox", on ? String(pick.indexOf(qi) + 1) : ""), mathEl("span", "vrexpt", H.qs[qi].q), el("small", null, t.n ? t.ok + " of " + t.n + " right" : "Nobody answered"));
            g.append(b);
        });
        p.append(g);
    });
    bankPicker(p);
    const go = btn("btn go vrbig", pick.length ? "Start the exit ticket (" + pick.length + (pick.length === 1 ? " question)" : " questions)") : "Pick at least 1 question", () => startExit(pick));
    go.disabled = !pick.length;
    p.append(go, btn("btn ghost", "Cancel", () => set(null)));
}
/* ---------- follow-up game (Eddie, Dec 14): a new round in the same room, built from this game's weak spots ----------
   Same code and the same kids: nobody joins again, and their name, character, team and vault code carry over. Coins,
   hacks and answers start over. The questions: the ones nobody got right, the ones missed most, and the ones with the
   fewest tries (nobody tried them, or far fewer than the rest). The teacher can take any off or add any back. */
const FU_MIN = 3, FU_MAX = 20, FU_MISS = 0.75;
const FU_KINDS = [["none", "Nobody got right"], ["miss", "Missed most"], ["few", "Fewest tries"]];
let fuPick = null, fuMins = 0;
/** Each question's kind for the follow-up ("" when the class did fine on it), in the order to take them. */
function fuKinds() {
    const st = (qi) => (H.qst || [])[qi] || { n: 0, ok: 0 }, inSet = H.qset || H.qs.length;
    const qis = H.qs.map((_, qi) => qi).filter((qi) => qi < inSet || st(qi).n);   // Bronze / Silver / Gold extras only if someone got one
    const tried = qis.map((qi) => st(qi).n).filter((n) => n), avg = tried.length ? tried.reduce((a, b) => a + b, 0) / tried.length : 0;
    const out = { none: [], miss: [], few: [], rest: [] };
    qis.forEach((qi) => {
        const t = st(qi);
        if (t.n && !t.ok) out.none.push(qi);
        else if (t.n && t.ok / t.n < FU_MISS) out.miss.push(qi);
        else if (!t.n || t.n <= avg / 2) out.few.push(qi);
        else out.rest.push(qi);
    });
    const rate = (qi) => { const t = st(qi); return t.n ? t.ok / t.n : 1; };
    out.none.sort((a, b) => st(b).n - st(a).n || a - b);
    out.miss.sort((a, b) => rate(a) - rate(b) || st(b).n - st(a).n || a - b);
    out.few.sort((a, b) => st(a).n - st(b).n || rate(a) - rate(b) || a - b);
    out.rest.sort((a, b) => rate(a) - rate(b) || st(a).n - st(b).n || a - b);
    return out;
}
const fuKindOf = (k, qi) => (k.none.includes(qi) ? "none" : k.miss.includes(qi) ? "miss" : k.few.includes(qi) ? "few" : "");
/** The automatic pick: every question nobody got right, then the most missed, then the fewest tries, up to FU_MAX.
    Fewer than FU_MIN: filled with the ones the class did worst on. */
function fuAuto() {
    const k = fuKinds(), list = k.none.concat(k.miss, k.few).slice(0, FU_MAX);
    k.rest.forEach((qi) => { if (list.length < FU_MIN) list.push(qi); });
    return list;
}
function fuPicker(p) {
    const k = fuKinds(), pick = fuPick, st = (qi) => (H.qst || [])[qi] || { n: 0, ok: 0 };
    const set = (list) => { fuPick = list; panelSig = ""; drawLivePanel(true); };
    p.append(hd("Follow-up game"));
    p.append(el("p", "gpnote", "Same room and the same kids. Nobody joins again. Coins and hacks start over, and only these questions come up."));
    const chips = el("div", "gpbtns vrexpbar vrfuchips");
    FU_KINDS.forEach(([kk, label]) => {
        const all = k[kk], on = all.length && all.every((qi) => pick.includes(qi));
        const b = btn("vpchip vrfuchip" + (on ? " on" : ""), label + " · " + all.length, () => set(on ? pick.filter((qi) => !all.includes(qi)) : pick.concat(all.filter((qi) => !pick.includes(qi))).slice(0, FU_MAX)));
        b.disabled = !all.length; b.setAttribute("aria-pressed", String(!!on)); b.title = on ? "Take these off" : "Add all of these"; chips.append(b);
    });
    p.append(chips);
    const top = el("div", "gpbtns vrexpbar");
    top.append(btn("btn ghost", "Pick for me", () => set(fuAuto())), btn("btn ghost", "Clear", () => set([])));
    p.append(top);
    const groups = FU_KINDS.map(([kk, label]) => [kk, label, k[kk]]).concat([["rest", "The class did well on these", k.rest]]);
    groups.forEach(([kk, label, list]) => {
        if (!list.length) return;
        const chosen = list.filter((qi) => pick.includes(qi)).length;
        const g = el("details", "vrexpg vrfug " + kk); g.dataset.id = "fu:" + kk; if (kk !== "rest" || chosen) g.open = true;
        const sm = el("summary"); sm.append(el("b", null, label), el("small", null, list.length + (list.length === 1 ? " question" : " questions") + (chosen ? " · " + chosen + " picked" : "")));
        g.append(sm);
        list.forEach((qi) => {
            const t = st(qi), on = pick.includes(qi), full = !on && pick.length >= FU_MAX;
            const b = btn("vrexpq" + (on ? " on" : "") + (!t.n ? " new" : ""), null, () => set(on ? pick.filter((x) => x !== qi) : pick.concat([qi])));
            b.dataset.id = "fq" + qi; b.disabled = full; b.setAttribute("aria-pressed", String(on));
            b.append(el("i", "vrexpbox", on ? "✓" : ""), mathEl("span", "vrexpt", H.qs[qi].q), el("small", null, (t.n ? t.ok + " of " + t.n + " right" : "Nobody tried it") + (H.qs[qi].c ? " · " + H.qs[qi].c : "")));
            g.append(b);
        });
        p.append(g);
    });
    // Length: the clock for the follow-up round
    const lens = el("div", "gpbtns vrexpbar vrfulen"); lens.append(el("small", "vrlab", "Clock"));
    const lenList = [3, 5, 8, 10]; if (fuMins && !lenList.includes(fuMins)) lenList.push(fuMins);
    lenList.sort((a, b) => a - b).map((m) => [m, m + " min"]).concat([[0, "No clock"]]).forEach(([m, label]) => { const b = btn("vpchip" + (fuMins === m ? " on" : ""), label, () => { fuMins = m; panelSig = ""; drawLivePanel(true); }); b.setAttribute("aria-pressed", String(fuMins === m)); lens.append(b); });
    p.append(lens);
    if (!H.saved && H.opts.save) p.append(el("p", "gpnote", SOLO ? "This game's report isn't saved yet. It saves first, then the follow-up starts." : "This game isn't saved to Class Data yet. It saves first, then the follow-up starts."));
    else if (!H.saved) p.append(el("p", "gpnote", "This game's report goes away when the follow-up starts " + (SOLO ? "(saving is off)." : "(Class Data saving is off).")));
    const n = pick.length, go = btn("btn go vrbig", busy === "follow" ? "Starting…" : n >= FU_MIN ? "Start the follow-up (" + n + " questions)" : "Pick at least " + FU_MIN + " questions", () => startFollowUp(pick, fuMins));
    go.disabled = n < FU_MIN || !!busy;
    p.append(go, btn("btn ghost", "Cancel", () => set(null)));
}
async function startFollowUp(list, mins) {
    if (!H || H.status !== "done" || busy) return;
    const pick = [...new Set(list)].filter((qi) => H.qs[qi]).slice(0, FU_MAX); if (pick.length < FU_MIN) return;
    claim(); busy = "follow"; panelSig = ""; drawLivePanel(true);
    try {
        if (!H.saved && H.opts.save) await saveResults();
        busy = "follow";
        if (H.saved && !SOLO) await saveProgress();   // send-backs and exit tickets after the game go on its effort record first
        const qs = pick.map((qi) => Object.assign({}, H.qs[qi]));
        if (H.opts.med) await medPools(qs);   // Bronze / Silver / Gold: fill the levels from the bank, as Open the room does
        const keep = ["nm", "ni", "pk", "av", "lk", "vs", "top", "tm", "code", "sc", "sa", "sk", "sn", "plk", "gr", "bsp", "bkr", "at"];
        const base = String(H.title || "Review").replace(/^Follow-up( \d+)?: /, ""), round = (+H.fu || 0) + 1;
        Object.assign(H, { status: "lobby", title: "Follow-up" + (round > 1 ? " " + round : "") + ": " + base, fu: round, qs, qset: pick.length, qst: qs.map(() => ({ n: 0, ok: 0, w: [] })),
            opts: Object.assign({}, H.opts, { mins }), paused: 0, exit: null, redo: null, redos: [], rdl: [], review: null, rvl: null, show: null, ends: 0, t0: 0, bonus: 0, lock: 0,
            tr: 0, goalHit: 0, dj: null, feed: [], heat: { on: false, names: !!(H.heat && H.heat.names) }, rid: "", saved: false, pfSaved: false, pfBusy: false });
        Object.keys(H.players).forEach((id) => { const o = H.players[id], np = blankPlayer(); keep.forEach((x) => { if (o[x] !== undefined) np[x] = o[x]; }); H.players[id] = np; }); if (mk()) H.gm = null;
        WK.clear(); exPick = null; fuPick = null; dtab = "report"; tab = "players"; peek = ""; endArm = 0;
        feed("Follow-up round: " + qs.length + " questions", "start");
        flush(everyone()); saveSoon(true);
    } catch (e) { note = "Could not start the follow-up (" + ((e && e.code) || (e && e.message) || "connection") + ")."; }
    busy = ""; panelSig = ""; rev++; A.redraw(); drawLivePanel(true);
}

/* Phase 2 (Dec 1): fresh questions from the standards bank (data/stdbank), for a standard the game didn't cover or
   questions the class hasn't seen. Picked as "b:<bank id>". The bank's text is turned into a game question the way the
   Question Maker does it (js/maker.js fromBank). */
const LET = "ABCDE";
const bankText = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
const bankShown = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/§/g, "$");
/* Phase 4b (Dec 4): fresh numbers on the exit ticket, picked as "f:<template>#<seed>". The Remote builds the problem
   (js/freshAll.js since Phase 6b: text or picture) and keeps it on the ticket (H.exit.qs); students get only the question and its choices, as with any
   exit question, and the Remote checks the answer. */
const freshMade = new Map();
function freshX(key) {
    if (!FRESH) return null;
    if (!freshMade.has(key)) { const k = String(key).slice(2), at = k.indexOf("#"), p = at > 0 ? FRESH.build(k.slice(0, at), k.slice(at + 1)) : null; freshMade.set(key, p ? { std: p.std, part: p.part || "", q: p.q, a: p.a, choices: p.ch, lvl: p.lvl } : null); }
    return freshMade.get(key);
}
function bankQ(key) {
    const x = String(key).startsWith("f:") ? freshX(key) : BANK && BANK.get(String(key).slice(2)); if (!x) return null;
    const ch = Array.isArray(x.choices) && x.choices.length >= 2 ? x.choices.map(bankText).slice(0, 5) : null;
    let a = bankText(x.a); const al = [];
    if (ch && !ch.includes(a)) { const k = LET.indexOf(a.toUpperCase()); a = k >= 0 && ch[k] ? ch[k] : a; }
    if (!ch && Array.isArray(x.also)) x.also.forEach((t) => { const v = bankText(t); if (v && v !== a && !al.includes(v) && al.length < 4) al.push(v); });
    return { q: bankShown(x.q).slice(0, 600), a: a.slice(0, 200), al, ch, c: STD_PRE + x.std + (x.part || "") };
}
/** The bank files for the Remote's class: 7th, 8th, or 8th Accelerated (Algebra I plus 8th). */
const bankFor = () => { if (!BANKF) return []; const c = A.S.cls; return c === "7th" ? BANKF.g7 : c === "8th-acc" ? BANKF.alg1.concat(BANKF.g8) : BANKF.g8; };
const stdOfCat = (c) => { const m = /^AL\s+(.+?)[a-z]?$/.exec(String(c || "").trim()); return m ? m[1] : ""; };
const normQ = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
let exStd = "";
function bankPicker(p) {
    p.append(sec("Fresh questions from the standards bank"));
    if (!BANKF) { wantBank(); p.append(el("p", "gpnote", "Getting the standards bank…")); return; }
    const items = bankFor(), mine = [...new Set(H.qs.map((q) => stdOfCat(q.c)).filter(Boolean))];
    const all = [...new Set(items.map((x) => x.std))], order = mine.filter((s) => all.includes(s)).concat(all.filter((s) => !mine.includes(s)));
    if (!order.length) { p.append(el("p", "gpnote", "No bank questions for this class.")); return; }
    if (!order.includes(exStd)) exStd = order[0];
    const sel = el("select"); sel.setAttribute("aria-label", "Standard");
    order.forEach((s) => { const o = el("option", null, s + (mine.includes(s) ? " · in this game" : "")); o.value = s; sel.append(o); });
    sel.value = exStd; sel.onchange = () => { exStd = sel.value; panelSig = ""; sel.blur(); drawLivePanel(true); };
    const row = el("label", "gpchk vrfield"); row.append(el("span", null, "Standard"), sel); p.append(row);
    const seen = new Set(H.qs.map((q) => normQ(q.q)));
    const list = items.filter((x) => x.std === exStd).sort((a, b) => (a.lvl || 2) - (b.lvl || 2) || a.id.localeCompare(b.id, undefined, { numeric: true }));
    const g = el("div", "vrexpbank"); g.dataset.id = "bank:" + exStd;
    list.forEach((x) => {
        const key = "b:" + x.id, on = exPick.includes(key), full = !on && exPick.length >= EXIT_MAX, q = bankQ(key), inGame = seen.has(normQ(q.q));
        const b = btn("vrexpq" + (on ? " on" : "") + (inGame ? "" : " fresh"), null, () => { exPick = on ? exPick.filter((y) => y !== key) : exPick.concat([key]); panelSig = ""; drawLivePanel(true); });
        b.dataset.id = key; b.disabled = full; b.setAttribute("aria-pressed", String(on));
        b.append(el("i", "vrexpbox", on ? String(exPick.indexOf(key) + 1) : ""), mathEl("span", "vrexpt", q.q), el("small", null, ["", "Level 1 · on-ramp", "Level 2 · on level", "Level 3 · stretch"][x.lvl || 2] + (inGame ? " · in this game" : " · new to them") + (q.ch ? " · multiple choice" : "")));
        g.append(b);
    });
    p.append(g);
    freshPicker(p);
}
let frSeeds = {};
const frSeed = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/** Fresh numbers for the chosen standard: one new problem per problem type; "New numbers" draws them all again. */
function freshPicker(p) {
    if (!FRESH || !FRESH.templatesFor(exStd).length) return;
    const temps = FRESH.templatesFor(exStd).slice().sort((a, b) => a.lvl - b.lvl);
    const head = el("div", "gpbtns vrexpbar");
    head.append(el("b", null, "Fresh numbers for " + exStd), btn("btn ghost", "New numbers", () => { frSeeds = {}; panelSig = ""; drawLivePanel(true); }));
    p.append(head);
    const g = el("div", "vrexpbank vrexpfresh"); g.dataset.id = "fresh:" + exStd;
    temps.forEach((t) => {
        const picked = exPick.find((y) => typeof y === "string" && y.startsWith("f:" + t.id + "#"));
        const key = picked || "f:" + t.id + "#" + (frSeeds[t.id] = frSeeds[t.id] || frSeed()), q = bankQ(key);
        if (!q) return;
        const on = !!picked, full = !on && exPick.length >= EXIT_MAX;
        const b = btn("vrexpq fresh" + (on ? " on" : ""), null, () => { exPick = on ? exPick.filter((y) => y !== key) : exPick.concat([key]); panelSig = ""; drawLivePanel(true); });
        b.dataset.id = key; b.disabled = full; b.setAttribute("aria-pressed", String(on));
        b.append(el("i", "vrexpbox", on ? String(exPick.indexOf(key) + 1) : ""), mathEl("span", "vrexpt", q.q), el("small", null, ["", "Level 1 · on-ramp", "Level 2 · on level", "Level 3 · stretch"][t.lvl || 2] + " · new numbers" + (FRESH.isPic(t.id) ? " · picture" : "")));
        g.append(b);
    });
    p.append(g);
}
/** Each student's exit ticket: [{ id, nm, ok, of, done }], lowest scores first. */
function exitRows() {
    const ex = H.exit; if (!ex) return [];
    return Object.keys(H.players).map((id) => { const r = ex.res[id] || []; return { id, nm: H.players[id].nm, av: H.players[id].av, ok: r.filter((x) => x.ok).length, n: r.length, of: ex.qis.length, list: r }; })
        .sort((a, b) => (a.n === a.of ? 0 : 1) - (b.n === b.of ? 0 : 1) || a.ok - b.ok || a.nm.localeCompare(b.nm));
}
function exitPanel(p, live) {
    const ex = H.exit, rows = exitRows(), fin = rows.filter((r) => r.n >= r.of).length;
    p.append(hd(live ? "Exit ticket" : "Exit ticket results"));
    const ol = el("ol", "vrexitqs"); ex.qis.forEach((qi, i) => { const li = el("li"); li.append(mathEl("span", null, exitQ(ex, i).q)); const n = rows.filter((r) => r.list[i]).length, ok = rows.filter((r) => r.list[i] && r.list[i].ok).length; li.append(el("small", null, n ? " · " + ok + " of " + n + " right" : "")); ol.append(li); }); p.append(ol);
    p.append(el("p", "gpnote", fin + " of " + rows.length + " finished. No coins, no hacks, and students don't see right or wrong."));
    const box = el("div", "gprows");
    rows.forEach((r) => {
        const row = el("div", "gprow vrprow" + (r.n >= r.of && r.ok <= Math.floor(r.of / 2) ? " vrexitlow" : ""));
        row.append(el("span", "gpname", V.avatar(r.av)[0] + " " + r.nm), el("small", "vrla", r.n < r.of ? (live ? "working… " : "didn't finish · ") + r.n + " of " + r.of : r.ok + " of " + r.of + " right"));
        box.append(row);
    });
    if (live) { if (canWall()) p.append(wallBtn()); p.append(btn("btn go", "Finish the exit ticket", finishExit)); }
    p.append(box);
    if (!live) { const low = rows.filter((r) => r.n >= r.of && r.ok <= Math.floor(r.of / 2)); if (low.length) p.append(el("p", "gpnote", "Pull for help: " + low.map((r) => r.nm).join(", "))); }
}

/* ---------- the heat map: every student's answers as green and red squares ---------- */
const HEAT_COLS = 12;
/** Students in the order they joined, each with their last answers: "ok", "fx" (right on the second try) or "no". */
function heatRows() {
    return Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).sort((a, b) => (a.at || 0) - (b.at || 0)).map((p, i) => {
        const cells = (p.lg || []).slice(-HEAT_COLS).map((x) => (x.ok ? "ok" : x.fx ? "fx" : "no"));
        const tail = (p.lg || []).slice(-3);
        return { id: p.id, i, nm: p.nm, av: p.av, cells, r: p.r, n: p.n, stuck: tail.length === 3 && tail.every((x) => !x.ok && !x.fx) };
    });
}
function heatGrid(rows, names, teacher) {
    const g = el("div", "vrheat" + (teacher ? " remote" : ""));
    if (!rows.length) { g.append(el("p", "vrempty", "Waiting for players.")); return g; }
    rows.forEach((r) => {
        const row = el("div", "vrhrow" + (teacher && r.stuck ? " stuck" : ""));
        row.append(el("span", "vrhname", names ? V.avatar(r.av)[0] + " " + r.nm : "Player " + (r.i + 1)));
        const cells = el("span", "vrhcells");
        for (let i = 0; i < HEAT_COLS; i++) { const k = r.cells[i]; const c = el("i", "vrhc" + (k ? " " + k : ""), k === "ok" ? "✓" : k === "fx" ? "↻" : k === "no" ? "✗" : ""); cells.append(c); }
        row.append(cells, el("small", "vrhpct", r.n ? pctOf(r.r, r.n) + "%" : "–"));
        if (teacher && r.stuck) row.append(el("b", "vrhstuck", "Stuck"));
        g.append(row);
    });
    return g;
}
/** What the board shows, picked on the Remote: the scores, the heat map, or one student's work. Only one at a time. */
function setHeat(on, names) {
    H.heat = { on: !!on, names: !!names };
    if (on) { H.show = null; H.review = null; }
    boardNow();
}
function boardNow() {
    claim(); rev++; panelSig = "";
    if (hosting && running()) saveSoon(true);
    else A.store().save("games/room", clean(H)).catch((e) => { note = "Could not update the board (" + ((e && e.code) || "connection") + ")."; });
    A.redraw(); drawLivePanel(true);
}

/* ---------- power-ups ---------- */
const bonusOn = () => (+H.bonus || 0) > Date.now();
/** Catch-up boost: after the first minute, the bottom quarter of the leaderboard earns half again on a right answer. Only that student sees it. */
function comebackRank(rank, order) { return H.opts.comeback !== false && H.status === "play" && !H.redo && !H.exit && Date.now() - (+H.t0 || 0) >= V.COMEBACK_AFTER && !!order.length && V.comebackOn(rank, order.length, (order[rank - 1] || {}).c, order[0].c); }
function comeback(id) { const order = ranked(), i = order.findIndex((x) => x.id === id); return i >= 0 && comebackRank(i + 1, order); }
/** A mystery box takes effect as soon as it is earned; the student's screen only shows what was in it. */
function openBox(p, b) {
    if (b.k === "bag") p.c += b.v;
    else if (b.k === "hack") p.h = Math.min(V.MAX_HACKS + 1, p.h + 1);
    else if (b.k === "double") p.dbl = (p.dbl || 0) + b.v;
    else if (b.k === "firewall") p.sh = Math.max(+p.sh || 0, Date.now()) + b.v * 1000;
    else if (b.k === "dj") p.dj = (+p.dj || 0) + 1;
    feed(p.nm + " opened a mystery box", "box");
}
/** Starting power-ups take effect when the game starts. */
function applyStarters() {
    Object.values(H.players).forEach((p) => {
        if (p.pu === "shield") p.blk = 1;
        else if (p.pu === "head") p.c += 25;
        else if (p.pu === "double") p.dbl = 3;
        else if (p.pu === "keys") p.h = Math.max(p.h, 2);
        else if (p.pu === "insure") p.ins = 1;
    });
}
const lockOn = () => (+H.lock || 0) > Date.now();
/** A Tax on this player that still counts: the player who set it, or null. */
function taxOn(p) { const t = p.tax; return t && t.until > Date.now() && P(t.by) ? P(t.by) : null; }
/* Teacher moves during a game (the Remote's Game events). Each one shows on the board and on every screen. */
function startLock() { if (!H || H.status !== "play" || lockOn()) return; H.lock = Date.now() + V.LOCK_MS; feed(mk() ? "Truce! No attacks on teams for 60 seconds." : "Lockdown! No hacking or sabotage for 60 seconds. Answer questions!", "event"); flush(everyone()); saveSoon(true); }
function keyDrop() {
    if (!H || H.status !== "play") return;
    Object.values(H.players).forEach((p) => { p.h = Math.min(V.MAX_HACKS + 1, (+p.h || 0) + 1); });
    feed("Key drop! Everyone gets a hack.", "event"); flush(everyone()); saveSoon(true);
}
function mysteryDrop() {
    if (!H || H.status !== "play") return;
    Object.values(H.players).forEach((p) => { p.mb = 1; });
    feed("Mystery drop! Your next right answer opens a mystery box.", "event"); flush(everyone()); saveSoon(true);
}
function codeReset() {
    if (!H || H.status !== "play") return;
    Object.values(H.players).forEach((p) => { p.code = ""; p.g = {}; p.spy = {}; p.sh = 0; });
    feed("Alarm! Every vault code was reset. Pick a new code.", "event"); flush(everyone()); saveSoon(true);
}
function shoutOut(id) {
    const p = P(id); if (!p || !H || H.status !== "play") return;
    if (mk()) MC.gift(mk(), p, V.SHOUT_COINS); else p.c += V.SHOUT_COINS; p.so = { at: Date.now(), v: V.SHOUT_COINS };
    feed("Shout-out from your teacher: " + p.nm + " +" + V.SHOUT_COINS, "shout"); flush(new Set([id, "room"])); saveSoon(true);
}
/* ---------- Class Treasure and DJ Tickets ---------- */
/** One more right answer for the whole class. Reaching the goal unlocks the treasure on the board. */
function classRight() {
    H.tr = (+H.tr || 0) + 1;
    const g = V.classGoal(H.opts.goal, Object.keys(H.players).length);
    if (g && !H.goalHit && H.tr >= g) { H.goalHit = Date.now(); feed("Class Treasure unlocked! " + g + " right answers together!", "goal"); }
}
function setGoal(v) {
    H.opts.goal = v; const g = V.classGoal(v, Object.keys(H.players).length);
    if (!g || (+H.tr || 0) < g) H.goalHit = 0; else if (!H.goalHit) { H.goalHit = Date.now(); feed("Class Treasure unlocked! " + g + " right answers together!", "goal"); }
    saveSoon(true); panelSig = ""; drawLivePanel(true);
}
/** A student picks the song with a DJ Ticket (or buys one pick with coins). */
function djPick(id, p, k) {
    const now = Date.now(), s = V.song(k), hold = H.dj && !H.dj.t ? (+H.dj.at || 0) + V.DJ_HOLD_MS - now : 0, no = (why) => { p.sbr = { n: p.ssb, ok: 0, k: "dj", why }; };
    if (H.status !== "play" || H.redo || H.exit || H.paused) no("You can't pick a song right now.");
    else if (H.opts.dj === false) no("DJ Tickets are off in this game.");
    else if (H.opts.djlock) no("Your teacher locked the music for now.");
    else if (H.dj && H.dj.k === k) no(s[1] + " is already playing.");
    else if (hold > 0) no("A new song can start in " + Math.ceil(hold / 1000) + " s.");
    else if (!(+p.dj > 0) && p.c < V.DJ_COST) no("You need a DJ Ticket or " + V.DJ_COST + " coins.");
    else {
        const paid = +p.dj > 0 ? "ticket" : "coins";
        if (paid === "ticket") p.dj--; else p.c -= V.DJ_COST;
        H.dj = { k, nm: p.nm, by: id, at: now };
        p.sbr = { n: p.ssb, ok: 1, k: "dj", song: k, paid };
        feed("🎧 " + p.nm + " picked " + s[1], "dj"); flush(everyone()); saveSoon(true);
    }
}
function giveDj(id) {
    const p = P(id); if (!p || !H || H.status !== "play") return;
    p.dj = (+p.dj || 0) + 1; p.djg = { at: Date.now() };
    feed("🎧 Your teacher gave " + p.nm + " a DJ Ticket", "dj"); flush(new Set([id, "room"])); saveSoon(true);
}
/** The teacher picks the song. It plays right away (no wait) and starts a fresh hold for the students. */
function teacherSong(k) {
    if (!H || !V.song(k)) return;
    H.dj = { k, nm: "", at: Date.now(), t: 0 };
    feed("🎧 Now playing: " + V.song(k)[1], "dj"); flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true);
}
function setDjLock(on) { H.opts.djlock = on; flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true); }
function setDj(on) { H.opts.dj = on; flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true); }
function setSab(on) { H.opts.sab = on; feed(on ? "Sabotages are on." : "Sabotages are off.", "event"); flush(everyone()); saveSoon(true); panelSig = ""; drawLivePanel(true); }
function startBonus() { if (!H || H.status !== "play" || bonusOn()) return; H.bonus = Date.now() + V.BONUS_MS; feed("Bonus round! Double coins for 60 seconds", "bonus"); flush(everyone()); saveSoon(true); }

/* ---------- the after-game report: kept in the teacher's private game doc only ---------- */
/** Count one answer: how many tried each question, how many got it, which wrong answers came up, and each student's own list. */
function tally(p, qi, typed, ok, a) {
    if (!Array.isArray(H.qst) || H.qst.length !== H.qs.length) H.qst = H.qs.map(() => ({ n: 0, ok: 0, w: [] }));
    const st = H.qst[qi]; if (!st) return;
    if (!p.tc) {   // Dec 18: the teacher's answers stay out of the question report
    st.n++;
    if (ok) st.ok++;
    else {
        const y = String(typed || "").trim().slice(0, 40) || "(blank)", k = y.toLowerCase().replace(/\s+/g, "");
        const w = st.w.find((x) => x.y.toLowerCase().replace(/\s+/g, "") === k);
        if (w) w.n++; else if (st.w.length < 12) st.w.push({ y, n: 1 });
    }
    }
    const t = Math.max(0, Math.min(900, Math.round((Date.now() - (+p.qt || Date.now())) / 1000)));   // seconds on this question before the first try
    // Dec 14 ("Check this kid" flags, js/guessFlags.js): what the student's page sent with the answer: w, their pad as
    // "marks.scribbles.strokes", and sv, seconds the question was on their screen. tr, kept when sv is missing (an older
    // page): seconds from when they could answer (after a slow-down wait). None of these changes a score.
    const now = Date.now(), from = Math.max(+p.qt || now, Math.min(+p.cd || 0, now)), tr = Math.max(0, Math.min(900, Math.round((now - from) / 1000)));
    const w = a && a.w, sv = a && Number.isFinite(+a.sv) && a.sv !== "" && a.sv != null ? Math.max(0, Math.min(900, Math.round(+a.sv))) : null;
    const wk = Object.assign(typeof w === "string" && GF.inkRead(w) ? { w } : {}, sv != null ? { sv } : {});
    p.lg = (p.lg || []).concat([Object.assign({ i: qi, ok: ok ? 1 : 0, y: String(typed || "").trim().slice(0, 40), t, tr }, wk)]).slice(-80);   // Dec 10: right answers keep what was typed too, for the Answers tab
}
/** Undo the miss when the teacher counts a wrong answer as right. */
function untally(qi, typed) {
    const st = H.qst && H.qst[qi]; if (st) { st.ok++; const k = String(typed || "").trim().toLowerCase().replace(/\s+/g, ""); const w = st.w.find((x) => x.y.toLowerCase().replace(/\s+/g, "") === k); if (w) { w.n--; if (w.n <= 0) st.w = st.w.filter((x) => x !== w); } }
}
const pctOf = (ok, of) => (of ? Math.round(100 * ok / of) : 0);
/** The order to go over the missed questions on the board. Kept from when the review started, so counting an answer right
    never reshuffles it or drops the question on the board out of it (Dec 10). */
function reviewList() {
    const keep = Array.isArray(H.rvl) ? H.rvl.filter((qi) => H.qs[qi]) : [];
    return keep.length ? keep : missedList().map((x) => x.qi);
}
/** The questions students missed, worst first: [{ qi, q, n, ok, w (wrong answers, most common first) }]. */
function missedList() {
    return (H.qst || []).map((st, qi) => ({ qi, q: H.qs[qi], n: st.n, ok: st.ok, w: st.w.slice().sort((a, b) => b.n - a.n) }))
        .filter((x) => x.q && x.n > x.ok).sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
}
/** Right answers by category for one student, or for the whole class when p is null. */
function byCategory(p) {
    const m = new Map();
    const add = (qi, ok) => { const q = H.qs[qi]; if (!q) return; const k = q.c || "Questions", x = m.get(k) || { c: k, ok: 0, of: 0 }; x.of++; if (ok) x.ok++; m.set(k, x); };
    if (p) (p.lg || []).forEach((x) => add(x.i, x.ok));
    else Object.values(H.players).forEach((x) => (x.lg || []).forEach((y) => add(y.i, y.ok)));
    return [...m.values()];
}
/** Put one question on the board to go over (null: back to the final scores). Saved straight away, even after the game. */
function review(qi, ans) {
    claim();
    if (qi == null) H.rvl = null; else if (!H.review || !Array.isArray(H.rvl)) H.rvl = missedList().map((x) => x.qi);
    if (qi != null && !H.rvl.includes(qi)) H.rvl.push(qi);
    H.review = qi == null ? null : { qi, ans: !!ans }; H.rv = (+H.rv || 0) + 1; if (qi != null && H.heat) H.heat.on = false; rev++; panelSig = "";
    if (hosting) lastSave = Date.now();
    A.store().save("games/room", clean(H)).catch((e) => { note = "Could not update the board (" + ((e && e.code) || "connection") + ")."; });
    A.redraw(); drawLivePanel(true);
}

function sendErr(id, msg) { RM().save("rooms/" + H.code + "/s/" + id, { n: Date.now(), err: msg, status: H.status }).catch(() => {}); }

/** What one student's device is allowed to see. */
function view(id, order) {
    const p = P(id), rank = order.findIndex((x) => x.id === id) + 1;
    const rd = H.redo && !H.redo.done ? H.redo : null, rq = rd ? H.qs[rd.qi] : null, ex = H.exit && !H.exit.done ? H.exit : null;
    const q = rd ? null : H.status === "play" && p.code ? qOf(p, p.qn) : null;
    p.sn = (p.sn || 0) + 1; if (!mk()) p.top = Math.max(+p.top || 0, p.c);
    return { ...(mk() ? { gk: mk(), gs: p.gs || null, ga: p.ga || null, tmi: +p.tm || 0 } : {}), n: p.sn, status: H.status, title: H.title, nm: p.nm, c: p.c, h: p.h, st: p.st, r: p.r, of: p.n, rank, players: order.length, ends: H.ends || 0,
        av: p.av, lk: p.lk || "", pu: p.pu || "", dbl: p.dbl || 0, blk: p.blk || 0, ins: p.ins || 0, fw: (+p.sh || 0) > Date.now() && p.code ? +p.sh : 0, bonus: +H.bonus || 0,
        lock: +H.lock || 0, sab: H.opts.sab !== false ? 1 : 0, sbc: +p.sbc || 0, fog: +p.fog || 0, jam: +p.jam || 0, tax: taxOn(p) ? 1 : 0, mb: p.mb ? 1 : 0, sbr: p.sbr || null, sbh: p.sbh || null, so: p.so || null,
        dj: +p.dj || 0, djon: H.opts.dj !== false ? 1 : 0, djlock: H.opts.djlock ? 1 : 0, song: H.dj ? { k: H.dj.k, nm: H.dj.nm || "", at: +H.dj.at || 0 } : null, djg: p.djg || null,
        vs: p.vs || 0, top: p.top, cb: (p.cbv = comebackRank(rank, order) ? 1 : 0), code: p.code, need: rd || ex ? false : !p.code, exit: ex ? exitView(id) : null, cd: +p.cd || 0, q: ex ? null : rd ? (rd.res[id] ? null : { n: redoN(), c: rq.c, t: rq.q, f: F.formOf(rq), ch: rq.ch || null }) : q ? Object.assign({ n: p.qn, c: q.c, t: q.q, f: F.formOf(q), ch: q.ch || null }, medOn() ? { md: +q.lv || 2 } : {}) : null, mdp: !ex && !rd && medNeed(p) ? medTiers() : null, redo: rd ? 1 : 0, best: p.best, cr: p.cr, fb: p.fb, nk: p.nk || null, hk: p.hk, hit: p.hit,
        tm: teamsOn() ? (() => { const ts = teamScores(), at = ts.findIndex((x) => x.t === (+p.tm || 0)), me = ts[at]; p.tmc = me ? me.c : 0; return me ? { ic: me.ic, nm: me.nm, c: me.c, rank: at + 1, of: ts.length, mates: me.ids.filter((x) => x !== id).map((x) => P(x).nm) } : null; })() : null,
        targets: mk() ? [] : order.filter((x) => x.id !== id && !mates(p, x)).map((x) => ({ id: x.id, nm: x.nm, av: x.av, lk: x.lk || "", vs: x.vs || 0, c: x.c, sh: shielded(x) ? 1 : 0, g: p.g[x.id] || [], sbs: (+x.sbs || 0) > Date.now() ? 1 : 0, spy: (p.spy || {})[x.id] ? V.spyShow(x.code, p.spy[x.id]) : "" })),
        res: H.status === "done" ? results(p) : null, ...(mk() && H.status === "done" ? { grow: MC.growth(p.lg || [], { best: p.best, ef: (p.gs && p.gs.ef) || 0, pb: p.pb ? 1 : 0, unit: unitNm() }).map(([i, t, s]) => ({ i, t, s })) } : {}),
        // profile: their own level, XP, banked coins and next lock (never anyone else's), what they can wear, and the comeback tools
        pf: livePf(p), plk: p.plk || null, avo: avOpen(p), sko: skOpen(p), gr: profOn() && !p.gr ? 1 : 0, bsp: +p.bsp || 0, bkr: p.bkr || null };
}
/** A student's own results for their screen after the game: each question they answered, what they wrote when it was wrong, and the answer. */
function results(p) {
    return (p.lg || []).slice(-40).map((x) => { const q = H.qs[x.i]; return q ? (x.ok ? { t: clipQ(q.q, 200), ok: 1 } : { t: clipQ(q.q, 200), ok: 0, y: x.y || "", a: String(q.a).slice(0, 80) }) : null; }).filter(Boolean);
}
function flush(sends) {
    if (!sends.size) return;
    const order = ranked(), list = [], named = [];
    // The catch-up badge follows the leaderboard: tell anyone whose boost just turned on or off.
    order.forEach((x, i) => { const on = comebackRank(i + 1, order) ? 1 : 0; if (on !== (H.players[x.id].cbv || 0)) sends.add(x.id); });
    // Teams: a teammate's coins change the team score on everyone's screen in that team.
    if (teamsOn() && H.status === "play") { const tc = {}; teamScores().forEach((t) => { tc[t.t] = t.c; }); order.forEach((x) => { if ((H.players[x.id].tmc || 0) !== (tc[+x.tm || 0] || 0)) sends.add(x.id); }); }
    if (sends.has("room")) list.push({ path: "rooms/" + H.code, data: roomDoc(), merge: false });
    sends.forEach((id) => { if (id !== "room" && P(id)) list.push({ path: "rooms/" + H.code + "/s/" + id, data: view(id, order) }); });
    // Dec 18: the class waiting room shows only names on rooms/{code}/roster, and only this screen writes it (js/buddyLobby.js).
    if (H.be === "rt") Object.keys(H.players).forEach((id) => { const p = P(id); if (p.rn !== p.nm) { p.rn = p.nm; named.push(p); list.push({ path: "rooms/" + H.code + "/roster/" + id, data: p.nm }); } });
    RM().many(list).catch((e) => { named.forEach((p) => { p.rn = ""; });   // Dec 21: not saved, so the next send tries those names again
        note = "Could not reach the students' devices (" + ((e && e.code) || "connection") + ")."; panelSig = ""; });
    changed(false);
}
const everyone = () => { const s = new Set(Object.keys(H.players)); s.add("room"); return s; };
function roomDoc() {
    return { ...(mk() ? { gk: mk(), g: MC.shared(mk(), H.gm) } : {}), owner: A.store().rooms.uid(), status: H.status, title: H.title, per: H.per || "", mode: H.mode, names: H.mode === "roster" ? H.names : [], taken: H.taken || [],
        live: !!H.opts.live, wall: wallOn, work: H.opts.work !== false, ends: H.ends || 0, bonus: +H.bonus || 0, lock: +H.lock || 0, sab: H.opts.sab !== false, fs: H.opts.fs !== false, paused: +H.paused || 0, snd: H.opts.snd !== false, call: H.status === "play" && H.show ? H.show.id : "",
        rw: H.status === "play" && H.redo && !H.redo.done && redoWork && redoWork.k === H.redo.k ? { k: redoWork.k, img: redoWork.img, w: redoWork.w, h: redoWork.h, fw: redoWork.fw } : null, at: Date.now() };
}

/* ---------- teacher moves ---------- */
/** A set's questions for a game ({ set, qs }): each clue with its ACAP format and choices, then the final. At least 3. Live Arena uses it too. */
async function setQuestions(meta) {
    const made = isMade(meta.id);
    const set = made ? await keepMade(meta.id) : await RM().get("teacher/" + A.store().rooms.uid() + "/games/s_" + meta.id);
    const qs = []; ((set && set.cats) || []).forEach((c) => (c.clues || []).forEach((k) => { if (k && k.q && k.a) qs.push(Object.assign(V.gameQuestion(k, c.n), F.fmOf(k), wholeChoices(k))); }));   // fm: an ACAP format (js/acapFormats.js)
    if (set && set.final && set.final.q && set.final.a) qs.push(V.gameQuestion(set.final, set.final.c || "Final"));
    if (qs.length < 3) throw new Error("That set needs at least 3 questions.");
    return { set, qs };
}
async function openRoom() {
    const meta = (allSets() || []).find((s) => s.id === choice.set); if (!meta || busy) return;
    if (!can("mode:" + (choice.gm || "vault"))) return plusNote(MC.modeOf(choice.gm).nm);
    if (AL.arenaOn()) { note = "A Live Arena room is open. Close it first."; panelSig = ""; drawLivePanel(true); return; }
    busy = "open"; note = ""; panelSig = ""; drawLivePanel(true);
    if (FB) fbOff();   // Vault Raid takes the board
    try {
        const { set, qs } = await setQuestions(meta);
        const inSet = qs.length;
        const isMode = choice.gm && choice.gm !== "vault", med = can("bank") && (isMode ? choice.mmed !== false : !!choice.med), typed = SOLO || choice.names !== "roster";   // on by default in the new modes, off in Vault Raid
        if (med) await medPools(qs);
        const medUse = med && (!isMode || new Set(qs.map((q) => +q.lv || 2)).size > 1);   // a set with only one level has nothing to pick from
        const roster = (A.rosters()[A.S.period] || []).filter(Boolean), names = typed ? [] : V.shortNames(roster);
        if (!typed && !names.length) throw new Error("There is no class list for " + A.S.period + " period. Add one on the Rosters page, or let students type a name.");
        if (A.rtOnly && !rtOk) { rtOk = await RTA().ready(); if (!rtOk) throw new Error("Live games can't be reached right now. Check the connection and try again."); }   // Dec 21: never in Firestore for a games account
        let code = "";
        const be = rtOk ? "rt" : "fs", R0 = be === "rt" ? RTA() : A.store().rooms;
        for (let i = 0; i < 6 && !code; i++) { const c = V.newRoomCode(); try { if (!(await R0.get("rooms/" + c))) code = c; } catch (e) { code = c; } }
        if (!code) throw new Error("Could not find a free game code. Try again.");
        keepSet(A.S.period, meta.id);   // the set a game was played with is this period's pick next time
        const gmk = choice.gm && choice.gm !== "vault" && MC.modeOf(choice.gm).k === choice.gm ? choice.gm : "";
        H = { v: 1, ...(gmk ? { gmk, gm: null } : {}), code, status: "lobby", title: set.title || meta.title || "Review", setId: meta.id, per: A.S.period, qs, qset: inSet, mode: typed ? "typed" : choice.names, names, taken: [],
            opts: { mins: choice.mins, board: choice.board, save: choice.save && can("results"), live: choice.live && !(be === "rt" && wallable()), work: choice.work, retry: choice.retry, steps: choice.steps, slow: choice.slow, snd: choice.snd, comeback: choice.comeback, sab: choice.sab, dj: choice.dj, goal: choice.goal, prof: SOLO ? false : choice.prof, med: medUse, teams: !!choice.teams, fs: choice.fs !== false, ...(gmk ? { sab: false, dj: false, teams: gmk === "grab", goal: 0 } : {}) }, paused: 0, exit: null, heat: { on: false, names: false }, redo: null, players: {}, qst: qs.map(() => ({ n: 0, ok: 0, w: [] })), review: null, feed: [], show: null, ends: 0, t0: 0, rid: "", saved: false,
            host: PAGE, hb: Date.now(), at: Date.now(), be };
        await RM().save("rooms/" + code, roomDoc());
        if (H.opts.prof !== false) { try { PF = await loadKids(A.store().rooms, H.per); } catch (e) { PF = {}; } pfFor = code; }
        hosting = true; loaded = true; await A.store().save("games/room", clean(H)); takeHost(); tab = "players";
    } catch (e) { note = (e && e.message && !e.code ? e.message : "Could not open the room (" + ((e && e.code) || "connection") + ")."); H = null; hosting = false; }
    busy = ""; panelSig = ""; rev++; A.redraw();
}
function startGame() {
    if (!H || H.status !== "lobby") return;
    H.status = "play"; H.t0 = Date.now(); H.ends = H.opts.mins ? H.t0 + H.opts.mins * 60000 : 0; feed("Game on!", "start"); if (mk()) startMode(); else applyStarters();
    Object.values(H.players).forEach((p) => { p.qt = H.t0; });
    flush(everyone()); saveSoon(true);
}
/** The mode's own state, made at Start from who is in the room. */
function startMode() {
    const k = mk(), n = Object.keys(H.players).length; H.gm = MC.newState(k, { now: H.t0, n, tn: H.tn || 1 });
    Object.values(H.players).forEach((p) => { p.gs = MC.newPlayer(k); p.ga = null; });
}
/** A student's best game is kept by mode and length ("reef10"), so a long game never beats a short one. "" with no time limit. */
const pbKey = () => (mk() && H.ends && H.t0 ? mk() + Math.max(1, Math.round((H.ends - H.t0) / 60000)) : "");
function endGame() {
    if (!H || H.status !== "play") return;
    if (mk()) {
        MC.finish(mk(), H.gm, H.players); H.pbk = pbKey();
        Object.values(H.players).forEach((p) => { const k = profOn() && kidOf(p), was = (H.pbk && k && k.best && k.best.m && +k.best.m[H.pbk]) || 0; p.pb = was > 0 && p.c > was ? 1 : 0; });
    }
    H.status = "done"; H.show = null; endArm = 0; feed("Game over", "end");
    flush(everyone()); saveSoon(true);
    if (H.opts.save) saveResults();
    saveProfiles();
}
async function saveResults() {
    if (!H || H.saved || !can("results")) return;
    claim();
    const order = ranked().filter((p) => !p.tc); if (!order.length) return;   // Dec 18: the teacher's own play is not saved
    if (!H.rid) H.rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const d = new Date(), day = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    const right = order.reduce((n, p) => n + p.r, 0), tried = order.reduce((n, p) => n + p.n, 0), best = order[0].c;
    const r = { id: H.rid, date: day, at: Date.now(), period: H.per, kind: "vault", game: gameNm(), ...(mk() ? { mode: mk() } : {}), title: H.title,
        // Island Grab: everyone on the team with the most land won. Kraken: the whole class plays together, so no one student wins.
        teams: order.map((p) => ({ n: p.nm, s: p.c, m: [p.nm], ok: p.r, of: p.n })), win: mk() === "kraken" ? [] : order.map((p, i) => ((mk() === "grab" ? (teamScores()[0] || {}).t === (+p.tm || 0) : p.c === best) ? i : -1)).filter((i) => i >= 0),
        cats: tried ? (byCategory(null).length ? byCategory(null) : [{ c: gameNm() + " questions", ok: right, of: tried }]) : [], bonus: {},
        // the report: the questions missed most and the wrong answers seen
        miss: missedList().slice(0, 20).map((x) => ({ q: clipQ(x.q.q, 200), a: x.q.a.slice(0, 60), c: x.q.c || "", ok: x.ok, of: x.n, w: x.w.slice(0, 4) })) };
    r.teams.forEach((t, i) => { t.pct = pctOf(order[i].r, order[i].n); });
    // Each student's score, by category, as a Class Data set, so it shows beside their other scores.
    const roster = (A.rosters()[H.per] || []).filter(Boolean), cats = byCategory(null).map((c) => c.c);
    const imp = { id: "vr" + H.rid, title: gameNm() + ": " + H.title, std: "", skill: "", date: day, source: "Vault Raid", period: H.per,
        items: ["All questions"].concat(cats.length > 1 ? cats : []),
        rows: order.filter((p) => p.n).map((p) => {
            const mine = byCategory(p), v = [p.r / p.n].concat(cats.length > 1 ? cats.map((c) => { const x = mine.find((y) => y.c === c); return x && x.of ? x.ok / x.of : null; }) : []);
            return { s: p.ni >= 0 && roster[p.ni] ? roster[p.ni] : p.nm, v };
        }), at: Date.now() };
    busy = "save"; panelSig = "";
    try {
        const uidPath = "teacher/" + A.store().rooms.uid();
        const cur = await RM().get(uidPath + "/games/results");
        const list = ((cur && cur.list) || []).filter((x) => x && x.id && x.id !== r.id).concat([r]).slice(-(A.keep || 1500));
        await A.store().save("games/results", { list, at: Date.now() });
        if (imp.rows.length && !SOLO) {
            await A.store().save("data/i_" + imp.id, imp);
            const ix = await RM().get(uidPath + "/data/index"), imports = ((ix && ix.imports) || []).filter((x) => x && x.id !== imp.id);
            imports.push({ id: imp.id, title: imp.title, std: "", skill: "", date: day, source: "Vault Raid", period: H.per, n: imp.rows.length, items: imp.items.length });
            await A.store().save("data/index", { imports, at: Date.now() });
        }
        H.saved = true; note = "";
        if (!SOLO) await saveProgress();
    } catch (e) { note = (SOLO ? "Could not save the report (" : "Could not save to Class Data (") + ((e && e.code) || "connection") + ")."; }
    busy = ""; changed(true); drawLivePanel(true);
}
/* ---------- Student Progress: the effort record that used to vanish when the room closed ----------
   Saved only when the teacher saves results (the same "Save results to Class Data" choice), to
   teacher/{uid}/progress/g_<rid>, with an entry in progress/index. Names are the game names (first name +
   last initial), never more. Each answer is "question:result:seconds:steps" (Firestore keeps no lists in lists). */
function progressDoc() {
    const sends = (H.rdl || []).concat(H.redo && H.redo.res ? [{ qi: H.redo.qi, res: H.redo.res }] : []);
    const st = Object.keys(H.players).map((id) => {
        const p = H.players[id], ex = H.exit && H.exit.res && H.exit.res[id];
        return { s: p.nm, ta: +p.ta || (p.lg || []).length, r: p.r, n: p.n, best: p.best || 0, cr: p.cr || 0,
            mins: p.f0 && p.f1 ? Math.round((p.f1 - p.f0) / 6000) / 10 : 0,
            lg: (p.lg || []).map((x) => x.i + ":" + (x.ok ? 1 : x.fx ? 2 : 0) + ":" + (+x.t || 0) + ":" + (+x.sp || 0)),
            rd: sends.filter((x) => x.res && x.res[id]).map((x) => (x.res[id].ok ? 1 : 0)),
            ex: ex ? { ok: ex.filter((x) => x.ok).length, of: ex.length } : null };
    }).filter((x) => x.lg.length || x.rd.length || x.ex);
    const qs = H.qs.map((q, i) => { const t = (H.qst || [])[i] || { n: 0, ok: 0, w: [] }; return { q: clipQ(q.q, 160, true), a: String(q.a).slice(0, 60), c: q.c || "", n: t.n, ok: t.ok, w: t.w.slice().sort((a, b) => b.n - a.n).slice(0, 3) }; });
    const d = new Date(), day = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    return { id: H.rid, date: day, at: Date.now(), period: H.per, game: gameNm(), title: H.title, setId: H.setId || "", qs, st };
}
async function saveProgress() {
    if (!H || !H.rid) return;
    try {
        const doc = progressDoc(); if (!doc.st.length) return;
        await A.store().save("progress/g_" + doc.id, doc);
        const ix = await RM().get("teacher/" + A.store().rooms.uid() + "/progress/index");
        const games = ((ix && ix.games) || []).filter((x) => x && x.id !== doc.id).concat([{ id: doc.id, date: doc.date, period: doc.period, title: doc.title, n: doc.st.length }]).slice(-2000);
        await A.store().save("progress/index", { games, at: Date.now() });
    } catch (e) { /* the game and its Class Data result are already saved; this extra record can wait for the next save */ }
}
/** Dec 7: a set's choices whole (up to 200 characters, like its key). gameQuestion cuts them at 80, so a long right choice
    showed cut and could never equal its key. */
function wholeChoices(k) {
    const g = V.gameQuestion(k, ""); if (!g.ch) return {};
    const ch = k.ch.map((x) => String(x == null ? "" : x).trim().slice(0, 200)).filter(Boolean).slice(0, 5);
    return ch.length === g.ch.length ? { ch } : {};
}
/** Dec 7: the answer to check, with a long tapped choice made whole again (js/choiceKey.js). */
const answerOf = (q, raw) => CK.readText(raw, q && q.ch);
async function closeRoom() {
    if (!H || busy) return; busy = "close"; panelSig = ""; drawLivePanel(true);
    const code = H.code;
    try {
        if (H.saved && !SOLO) await saveProgress();   // send-backs and exit tickets after the game: update the effort record before the room's data is deleted
        stopPlayers();
        // A room that is already gone can't be listed (the rules check its owner), so only clear one that is there.
        let there = true; try { there = !!(await RM().get("rooms/" + code)); } catch (e) { there = true; }
        if (there) { await RM().clear("rooms/" + code + "/s"); await RM().clear("rooms/" + code + "/p"); await RM().del("rooms/" + code); }
        await A.store().save("games/room", { v: 1, status: "none", at: Date.now() });
        H = null; hosting = false; note = ""; peek = ""; endArm = 0;
    } catch (e) { note = "Could not close the room (" + ((e && e.code) || "connection") + "). Try again."; if (H && running()) takeHost(); }
    // Dec 7 (simulation): the side panel stayed on "Closing…". The redraw below is skipped when it comes less than 0.7 s after
    // the one above (the busy-room limit), so the panel is redrawn on purpose too.
    busy = ""; panelSig = ""; rev++; A.redraw(); drawLivePanel(true);
}
let autoClosing = false;
async function autoClose() {
    if (autoClosing || !H) return; autoClosing = true;
    const since = new Date(Math.max(+H.hb || 0, +H.at || 0) || Date.now()).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    await closeRoom(); autoClosing = false;
    if (!H) { note = "A student game left open since " + since + " was closed. Its names and answers are deleted."; panelSig = ""; rev++; A.redraw(); }
}
function removePlayer(id) {
    const p = P(id); if (!p) return;
    delete H.players[id]; if (p.ni >= 0) H.taken = (H.taken || []).filter((i) => i !== p.ni);
    Object.values(H.players).forEach((x) => { delete x.g[id]; });
    if (H.show && H.show.id === id) H.show = null; if (peek === id) peek = "";
    if (teamsOn() && H.status === "lobby" && !H.tmHand) { mixTeams(); flush(everyone()); }
    const room = "rooms/" + H.code;
    RM().many([{ path: room + "/s/" + id, del: true }, { path: room + "/p/" + id, del: true }, { path: room, data: roomDoc() }].concat(H.be === "rt" ? [{ path: room + "/roster/" + id, del: true }] : [])).catch(() => {});
    changed(true);
}
/* ---------- Answers: every first try to a question, grouped, and a close one counted right (Dec 10, Eddie: "see all the
   submissions and mark them right if they are close, just like the live notes"). Same look and wording as live notes'
   answer groups (js/liveNotes.js groupsBox, js/pushCore.js answerGroups). Scores only go up: there is no "mark wrong". */
/** Every first try at question qi, newest log first: { k: "student#index", id, x (the log entry), y, ok }. */
function answerEntries(qi) {
    const out = [];
    Object.keys(H.players).forEach((id) => (H.players[id].lg || []).forEach((x, i) => { if (x.i === qi) out.push({ k: id + "#" + i, id, x, y: String(x.y || "").trim(), ok: !!x.ok }); }));
    return out;
}
const sameY = (a, b) => V.sameAnswer(a, b) || V.sameAnswer(b, a);
/** The answer groups for one question: right ones first (by what was typed), then the misses, most common first. */
function answerGroupsFor(qi) {
    const es = answerEntries(qi), res = {}; es.forEach((e) => { res[e.k] = { y: e.y, ok: e.ok }; });
    const right = answerGroups(res, es.filter((e) => e.ok).map((e) => e.k), sameY), miss = answerGroups(res, es.filter((e) => !e.ok).map((e) => e.k), sameY);
    right.forEach((g) => { g.ok = true; }); miss.forEach((g) => { g.ok = false; });
    return { es, gs: right.concat(miss) };
}
/** The questions with at least one answer, the ones with the most misses first: [{ qi, n, ok, miss }]. */
function answeredQs() {
    const m = new Map();
    Object.values(H.players).forEach((p) => (p.lg || []).forEach((x) => { if (!H.qs[x.i]) return; const r = m.get(x.i) || { qi: x.i, n: 0, ok: 0 }; r.n++; if (x.ok) r.ok++; m.set(x.i, r); }));
    return [...m.values()].map((r) => Object.assign(r, { miss: r.n - r.ok })).sort((a, b) => b.miss - a.miss || a.qi - b.qi);
}
/**
 * Count one group of missed first tries right. What each student gets is what a right first try earns, minus the extras
 * that depend on the moment (streak, bonus round, double, comeback, tax, mystery box): +1 right (their percent goes up),
 * the base coins (plus the Silver / Gold extra), and, while the game runs, one hack. A miss they already fixed on the
 * second try got half coins then, so it gets the other half now. The typed answer is added to the question's key, so the
 * same answer from anyone later counts right on its own. Saved results are saved again.
 */
function countGroup(qi, gy) {
    const q = H.qs[qi]; if (!q || !gy) return;
    const g = answerGroupsFor(qi).gs.find((x) => !x.ok && !x.blank && x.y === gy); if (!g) return;
    const play = H.status === "play", sends = new Set(["room"]), full = V.coinsFor(1) + medPlus(q), es = answerEntries(qi);
    g.ids.forEach((k) => {
        const e = es.find((x) => x.k === k); if (!e || e.x.ok) return;
        const p = P(e.id), fixed = !!e.x.fx;
        e.x.ok = 1; e.x.ct = 1; untally(qi, e.y);
        p.r++; { const give = fixed ? full - Math.round(full / 2) : full; if (mk()) MC.late(mk(), H.gm, p, give, play && !fixed); else p.c += give; }
        if (play) { p.h = Math.min(V.MAX_HACKS, p.h + 1); if (!fixed) classRight(); }
        // Their latest answer: the row on Players shows it right, and a student still on that question moves on.
        if (p.la && p.la.qi === qi && !p.la.ok && sameY(String(p.la.y || ""), gy)) {
            p.la.ok = true; if (play && !p.st) p.st = 1;
            if (p.fb && p.fb.q === p.la.q) p.fb = Object.assign({}, p.fb, { ok: true, a: "", plus: full, fixed: 1, retry: 0, step: 0, hint: "" });
            if (play && p.rt === p.qn && p.la.q === p.qn) { p.rt = -1; nextQ(p); }
        }
        sends.add(e.id);
    });
    if (!q.al.includes(gy)) q.al = q.al.concat([gy]).slice(-6);
    flush(sends); saveSoon(true);
    if (H.saved && !busy) { H.saved = false; saveResults(); }   // Class Data and Student Progress get the new score
    panelSig = ""; drawLivePanel(true);
}
/** Open the Answers tab on one question (and one student's answer group), from a Players row. */
function openAnswers(qi, id) {
    aq = qi; agOpen = null; apeek = "";
    const { es, gs } = answerGroupsFor(qi), mine = es.filter((e) => e.id === id).pop();
    if (mine) { const g = gs.find((x) => x.ids.includes(mine.k)); if (g) agOpen = (g.ok ? "r:" : "m:") + (g.blank ? "" : g.y); apeek = mine.k; }
    if (H.status === "play") tab = "answers"; else dtab = "answers";
    panelSig = ""; drawLivePanel(true);
}
/* ---------- the live wall (Eddie, 2026-12-22: step 3 of the live wall, Vault Raid) ----------
   Every student's whiteboard on one screen as they write (js/workWall.js, the same wall as a test's and Live notes').
   Before this, "See work live" had each student send a picture of the whole pad every 5 seconds; now only new pen lines go up,
   and only while the wall is open. rooms/{code}.wall tells the students' devices. A pad put on the board from here is the
   usual "Show it without their name": the board follows that student's pad.
   The pictures stay for a game that can't have a wall: a games-only account, or a room that had to run on Firestore. */
const wallable = () => !SOLO && !!A && !A.rtOnly;
const canWall = () => !!H && H.be === "rt" && wallable();
async function liveWall() {
    if (!H || !hosting || !canWall()) return;
    const code = H.code, W = await import("./workWall.js?v=3").catch(() => null);
    if (!W) { note = "The live wall didn't load. Check the Wi-Fi."; panelSig = ""; drawLivePanel(true); return; }
    if (!H || !hosting || H.code !== code) return;
    shutWall = () => W.closeWall();
    W.openWall({
        code, uid: A.store().rooms.uid(), period: H.per || "", math: V.mathText, orders: { class: "Class order", quiet: "Stuck and quiet first", q: "By question" },
        title: () => (!H ? gameNm() : H.status !== "play" ? "Game over" : H.exit && !H.exit.done ? "Exit ticket" : H.redo && !H.redo.done ? "Trying it again" : H.title || gameNm()) + (H && H.paused ? " (paused)" : ""),
        hint(on) { wallOn = on ? Date.now() : 0; return H && hosting && busy !== "close" ? RM().save("rooms/" + code, roomDoc()) : Promise.resolve(); },
        rows: () => { if (!H) return []; const need = new Map(needsYou().map((n) => [n.x.id, n])); return Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).sort((a, b) => (a.ni < 0) - (b.ni < 0) || a.ni - b.ni || a.nm.localeCompare(b.nm)).map((x) => wallRow(x, need.get(x.id))); },
        names: () => (H && H.mode === "roster" ? H.names : []),
        spot(k, r) { const w = wallQ(k, r.id); return w ? { k: w.i, label: w.lb } : { k: -1, label: "" }; },
        detail(k, r) {
            const box = document.createDocumentFragment(), w = r && wallQ(k, r.id); if (!w) return box;
            box.append(mathEl("p", "wwQ", w.q.q));
            const a = w.lb === "Again" ? r.rr : r.la && "q" + r.la.q === k ? r.la : null, y = el("p", "wwA" + (a ? (a.ok ? " ok" : " no") : "")); if (a) { y.append((a.ok ? "✓ " : "✗ ") + "Answered "); y.append(a.y ? V.mathText(a.y) : "(blank)"); } else y.append("No answer yet"); box.append(y);
            const kq = el("p", "wwKey", "Key: "); kq.append(V.mathText(String(w.q.a))); box.append(kq);
            return box;
        },
        board: { live: true, can: () => !!H && H.status === "play", on: (id) => (H && H.status === "play" && H.show && H.show.id === id ? "live" : ""), async show(id) { if (H && P(id)) showWork(id, false); }, off: () => showWork("", false) },
    });
}
/** The question a student's pad on the wall is for: its spot (to sort by), the label on the tile and the question. */
function wallQ(k, id) {
    const n = /^q\d+$/.test(String(k)) ? +String(k).slice(1) : -1, p = H ? P(id) : null; if (!p || n < 0) return null;
    if (H.redo && n === redoN()) { const qi = H.redo.qi; return { i: qi, lb: "Again", q: H.qs[qi] }; }
    if (n >= 200000) { const i = H.exit ? n - exitN(0) : -1; return H.exit && i >= 0 && i < H.exit.qis.length ? { i, lb: "Exit " + (i + 1), q: exitQ(H.exit, i) } : null; }
    const q = n < 100000 ? qOf(p, n) : null, qi = q ? H.qs.indexOf(q) : -1; return q ? { i: qi, lb: "Q" + (qi + 1), q } : null;
}
/** One student on the wall. need: why they need the teacher (needsYou), if they do. */
const sentWas = new Map();   // student -> what they had sent when the wall last looked, and when that changed
function wallRow(x, need) {
    const pd = padOf(x.id), ex = H.exit && !H.exit.done ? H.exit : null, rd = H.redo && !H.redo.done ? H.redo : null, mine = ex ? (ex.res[x.id] || []).length : 0, rr = rd ? rd.res[x.id] : null, la = ex || rd ? null : x.la;
    const sig = [x.n, x.r, la ? la.q + "|" + la.y + "|" + la.ok : "", mine, rr ? 1 : 0].join(), was = sentWas.get(x.id); if (!was || was.s !== sig) sentWas.set(x.id, { s: sig, at: was ? Date.now() : 0 });
    const flag = H.status !== "play" ? ["none", "Game over"] : ex ? (mine >= ex.qis.length ? ["done", "Finished"] : null) : rd ? (rr ? ["done", "Sent"] : null)
        : !x.code ? ["none", "Making a code"] : medNeed(x) ? ["none", "Picking a level"] : H.paused ? ["none", "Paused"] : need && need.stuck ? ["help", "Stuck"] : null;
    const few = ex ? mine + " of " + ex.qis.length + " sent" : rd ? (rr ? (rr.ok ? "✓ " : "✗ ") + (rr.y || "(blank)") : "") : x.n ? (la ? (la.ok ? "✓ " : "✗ ") : "") + x.r + " of " + x.n + " right" : "", a = rd ? rr : la;
    return { key: x.id, nm: x.nm, ni: x.ni, ids: [x.id], sig, few, did: ex || rd ? few : x.n ? x.r + " of " + x.n + " right" + (need ? " · " + need.why : "") : "No answers yet", ok: a ? (a.ok ? "ok" : "no") : "", flag, done: false,
        img: pd ? pd.img : "", imgK: pd ? "q" + pd.iq : "", at: sentWas.get(x.id).at, r: { id: x.id, la: x.la, rr } };
}
function wallBtn() { const b = btn("btn ghost lnwallb", null, liveWall); b.append(ico("wall"), el("span", null, "Live wall"), el("small", null, "See their work as they write")); b.title = "See every student's whiteboard as they write. Only you see it."; return b; }
function setLive(on) { H.opts.live = on; flush(new Set(["room"])); saveSoon(true); }
function showWork(id, withName) {
    H.show = id ? { id, nm: !!withName } : null; if (id && H.heat) H.heat.on = false;
    if (hosting && running()) flush(new Set(["room"]));   // the room says who is on the board, so that screen sends its work live
    boardNow();
}
/** The "On the board" switch at the top of the Remote's game panel. */
function boardSwitch(p) {
    const now = H.show && P(H.show.id) ? "work" : H.heat && H.heat.on ? "heat" : "lead", row = el("div", "vrboardsw");
    row.append(el("small", null, "On the board now"));
    const seg = el("div", "vrtabs");
    [["lead", H.status === "done" ? "Final scores" : "Scores"], ["heat", "Heat map"]].concat(H.status === "play" ? [["work", "Student work"]] : []).forEach(([k, label]) => {
        const b = btn("btn " + (now === k ? "go" : "ghost"), label, () => {
            if (k === "lead") { H.show = null; if (H.heat) H.heat.on = false; H.review = null; boardNow(); }
            else if (k === "heat") setHeat(true, H.heat && H.heat.names);
            else { tab = "work"; panelSig = ""; drawLivePanel(true); }
        });
        b.setAttribute("aria-pressed", String(now === k)); seg.append(b);
    });
    row.append(seg);
    if (now === "work") row.append(el("small", "vrsub", "Showing " + (H.show.nm ? P(H.show.id).nm + "'s" : "a student's") + " work. Pick another in the Work tab."));
    else if (now === "heat") row.append(btn("btn ghost", H.heat.names ? "Heat map shows names (tap for anonymous)" : "Heat map is anonymous (tap to show names)", () => setHeat(true, !H.heat.names)));
    p.append(row);
}

/* ---------- each quarter second ---------- */
const clockLeft = () => (H && H.status === "play" && H.ends ? Math.max(0, H.ends - (H.paused || Date.now())) : -1);
/** The game clock as the Remote shows it ("4:05", "Paused · 4:05", "No time limit"). Also used when a clock is built, so it never flashes empty. */
function clockText() {
    const left = clockLeft();
    return H.paused && H.status === "play" && left < 0 ? "Paused" : left < 0 ? (H.status === "play" ? "No time limit" : "") : (H.paused ? "Paused · " : "") + Math.floor(left / 60000) + ":" + ("0" + Math.floor((left % 60000) / 1000)).slice(-2);
}
let weeksSeen = "";
export function tickLive() {
    AL.tickArena();
    // Nov 30: the private weeks (this week's file) can arrive after the set list was drawn; redraw it once they do.
    if (A && !H && SETS && isRemote() && onLive()) { const k = ((A.weeks && A.weeks()) || []).length + A.S.week; if (k !== weeksSeen) { weeksSeen = k; panelSig = ""; drawLivePanel(true); } }
    // Dec 12: with no room (set up, or Fact Blitz on the board) nothing else redraws the panel each second, so a redraw skipped
    // while the panel scrolled (the page settling after Open it) was never caught up and "Close the check" didn't show.
    if (A && !H && isRemote() && onLive() && Date.now() - panelAt > 1000) drawLivePanel(true);
    if (!A || !H) return;
    // A banner that times out (a climb arrow, "takes the lead") changes the scene with no new answer: catch it up.
    if (onLive() && !stageT && H.status === "play" && sceneKey() !== stageK) A.redraw();
    const c = document.getElementById("liveClock"), pc = document.getElementById("livePClock");
    const left = clockLeft(), txt = clockText();
    if (c) { c.textContent = txt.replace("Paused · ", ""); c.classList.toggle("hot", left >= 0 && left < 30000 && !H.paused); c.classList.toggle("paused", !!H.paused); }
    if (pc) { pc.textContent = txt; pc.classList.toggle("long", txt.length > 5); }
    const bl = H.bonus ? Math.max(0, +H.bonus - Date.now()) : 0, bb = document.getElementById("liveBonusBtn"), bs = document.getElementById("liveBonus");
    if (bb) { const l = bb.querySelector(".vrtl"); if (l) l.textContent = bl ? "Bonus · " + Math.ceil(bl / 1000) + " s" : "Bonus round"; bb.disabled = !!bl; bb.classList.toggle("on", !!bl); }
    if (bs) { bs.hidden = !bl; const t = bs.querySelector("b"); if (t) t.textContent = Math.ceil(bl / 1000) + " s"; }
    const crk = document.getElementById("liveCrack"); if (crk && Date.now() > +crk.dataset.until) crk.remove();
    if (hosting && H.status === "play" && H.ends && !H.paused && !(H.exit && !H.exit.done) && !(H.redo && !H.redo.done) && Date.now() >= H.ends) endGame();
    if (hosting && H.status === "play") stuckSteps();
    if (hosting && mk() && H.status === "play" && H.gm && !H.paused && !(H.exit && !H.exit.done) && !(H.redo && !H.redo.done)) {   // the Kraken hits on its own clock
        const r = MC.tick(mk(), H.gm, { now: Date.now(), n: Object.keys(H.players).length }); if (r) { feed(r.feed, r.k); flush(new Set(["room"])); }
    }
    if (mk() && onLive() && H.status === "play") MB.tickStage(H);
    // Check in, so another screen knows this one is running the game. Dec 14 (Eddie: the free database's 20,000 saves a day
    // ran out by noon): only while there is a game to run (waiting room, playing, an exit ticket or a send-back going).
    // After Game over it saved the whole game every 8 seconds until Close the room, about 450 saves an hour for nothing.
    if (hosting && Date.now() - lastSave > 8000 && checkInNeeded()) saveSoon(true);
    if (endArm && Date.now() - endArm > 4000) { endArm = 0; panelSig = ""; }
    if (resetArm && Date.now() - resetArm > 4000) { resetArm = 0; panelSig = ""; }
    const ll = H.lock ? Math.max(0, +H.lock - Date.now()) : 0, lb = document.getElementById("liveLockBtn"), ls = document.getElementById("liveLock");
    if (lb) { const sub = lb.querySelector(".vrts"), l = lb.querySelector(".vrtl"); if (l) l.textContent = mk() ? (ll ? "Truce on" : "Truce") : ll ? "Lockdown on" : "Lockdown"; if (sub) sub.textContent = ll ? Math.ceil(ll / 1000) + " s left" : mk() ? "No attacks on teams · 60 s" : "No hacks or sabotage · 60 s"; lb.disabled = !!ll; lb.classList.toggle("on", !!ll); }
    if (ls) { ls.hidden = !ll; const t = ls.querySelector("b"); if (t) t.textContent = Math.ceil(ll / 1000) + " s"; }
    if (isRemote() && onLive() && Date.now() - panelAt > 1000) drawLivePanel(true);
}

/* ---------- going over missed questions on the whiteboard ----------
   After the game the board opens each missed question on the canvas-first whiteboard (js/boardApp.js),
   with the question on a card floating over the paper like the bellringer, so the teacher can work it out. */
/** The question being gone over, or null: { key (for the saved ink), qi, at, count, list (question numbers), title, ans }. */
/* ---------- the board's sound: the theme song's mood, and a sound for each big moment ---------- */
const FEED_CUES = { join: "join", start: "start", crack: "crack", block: "block", box: "box", bonus: "bonus", event: "bonus", shout: "box", goal: "win", dj: "pop", end: "win", win: "win", grab: "box", isle: "win", hold: "block" };
let heardT = -1, lastPhase = "";
/** What the game sounds like right now: { phase: "" | lobby | play | rush | paused, cues: [names of moments that just happened] }. */
export function liveSound() {
    if (!H && AL.arenaOn()) return AL.arenaSound();
    if (!H || !loaded) { heardT = -1; lastPhase = ""; return { phase: "", cues: [], song: "vault" }; }
    const t = Date.now(), ends = +H.ends || 0, calm = (H.exit && !H.exit.done) || (H.redo && !H.redo.done);
    const phase = H.status === "lobby" ? "lobby" : H.status !== "play" ? "" : H.paused ? "paused" : calm ? "lobby" : ends && ends > t && ends - t <= 30000 ? "rush" : "play";
    const feedList = H.feed || [], newest = feedList.reduce((m, f) => Math.max(m, +f.t || 0), 0), cues = [];
    if (heardT < 0) heardT = newest;   // just opened: don't replay old moments
    else {
        feedList.filter((f) => (+f.t || 0) > heardT && FEED_CUES[f.k]).slice(-3).forEach((f) => cues.push(FEED_CUES[f.k]));
        heardT = Math.max(heardT, newest);
        if (phase === "rush" && lastPhase === "play") cues.push("rush");
    }
    lastPhase = phase;
    return { phase, cues, song: H.dj && V.song(H.dj.k) ? H.dj.k : "vault" };
}
export function liveReview() {
    if (!H || !(H.status === "done" || (H.redo && !H.redo.done)) || !H.review || !H.qs || !H.qs[H.review.qi]) return null;
    if (H.status === "play" && H.show && P(H.show.id)) return null;   // a student is called up: their screen has the board
    const list = reviewList(), at = list.indexOf(H.review.qi);
    return { key: "vr" + String(H.rid || H.code || "").replace(/\W/g, "") + "q" + H.review.qi, qi: H.review.qi, at, count: list.length, list, title: H.title || "Student Game", ans: !!H.review.ans };
}
/** Go to a missed question (null: back to the final scores), or show or hide its answer. Works from the board or the Remote. */
export function goReview(qi, ans) { ask("review", qi, ans); }
/** The floating card's insides: the question, how the class did, the answers we saw, then the answer once shown. */
export function reviewBody(body) {
    const r = liveReview(); if (!r) return;
    const q = H.qs[r.qi], st = (H.qst || [])[r.qi] || { n: 0, ok: 0, w: [] };
    if (q.c) body.append(el("span", "gchip alt vrwbcat", q.c));
    body.append(mathEl("p", "wbq", q.q));
    const how = el("div", "vrwbhow"); how.append(el("b", null, pctOf(st.ok, st.n) + "% got it"), el("span", null, st.ok + " of " + st.n + " answers were right"));
    body.append(how);
    const ws = st.w.slice().sort((a, b) => b.n - a.n).slice(0, 4);
    if (ws.length) { const chips = el("div", "vrrevw vrwbw"); chips.append(el("small", null, "Answers we saw")); ws.forEach((w) => { const c = el("span", "vrwrong"); c.append(mathEl("span", null, w.y), el("small", null, "×" + w.n)); chips.append(c); }); body.append(chips); }
    const live = H.redo && !H.redo.done && H.redo.qi === r.qi, past = (H.redos || []).find((x) => x.qi === r.qi);
    if (live) { const rc = redoCount(), t = el("div", "vrwbredo"); t.append(el("b", null, "Trying it again"), el("span", null, rc.of + " of " + rc.n + " answered · " + rc.ok + " right")); body.append(t); }
    else if (past) { const t = el("div", "vrwbredo done"); t.append(el("b", null, "Second try: " + pctOf(past.ok, past.of) + "%"), el("span", null, past.ok + " of " + past.of + " right (first try " + pctOf(st.ok, st.n) + "%)")); body.append(t); }
    if (r.ans && !live) body.append(mathEl("p", "wbans", q.a));
    const row = el("div", "vrwbbtns");
    if (live) { row.append(btn("btn go", "Stop and show the results", () => ask("finish"))); body.append(row); return; }
    if (SOLO) row.append(btn("btn ghost", "Send it back", () => ask("send", r.qi, true)));
    else row.append(btn("btn ghost", "Send it back with my work", () => ask("send", r.qi)), btn("btn ghost", "Send it back blank", () => ask("send", r.qi, true)));
    row.append(btn("btn ghost", r.ans ? "Hide answer" : "Show answer", () => ask("review", r.qi, !r.ans)));
    if (r.at + 1 < r.count) row.append(btn("btn go", "Next question", () => ask("review", r.list[r.at + 1])));
    else row.append(btn("btn go", "Done: final scores", () => ask("review", null)));
    body.append(row);
}

/* ---------- the board ---------- */
function watchPad() {
    const want = H && H.show && H.status === "play" ? "rooms/" + H.code + "/p/" + H.show.id : "";
    if (want === padFor) return;
    if (padWatch) { padWatch(); padWatch = null; } padFor = want; PAD = null;
    if (want && isRemote() && hosting) return;   // the Remote already has every pad
    if (want) padWatch = RM().watch(want, (snap) => { if (want !== padFor) return; PAD = snap.exists ? { img: snap.data.img || "", iq: +snap.data.iq || 0, it: +snap.data.it || 0 } : null; rev++; A.redraw(); }, () => {});
}
function padOf(id) { if (isRemote() && hosting) { const d = PL[id]; return d && d.img ? { img: d.img, iq: +d.iq || 0, it: +d.it || 0 } : null; } return id && H.show && H.show.id === id ? PAD : null; }
const nameOn = (p, i) => (H.opts.board ? p.nm : "Player " + (i + 1));

/* ---------- the board's pictures (Dec 21, Eddie: "make the images that shows on the board during a vault raid game better") ----------
   3D pictures made ahead of time in Blender (tools/raidart) and saved in art/raid, so the board only moves finished pictures
   around: no 3D work during a game. They load as soon as a game is on the board, so the first crack never waits for one. */
const ART = "art/raid/";
const skinKey = (vs) => V.skin(vs)[0];
const pic = (cls, name) => { const i = el("img", cls); i.decoding = "sync"; i.alt = ""; i.draggable = false; i.src = ART + name + ".webp"; return i; };
const WARM = [];   // kept, so the browser keeps them ready
function warmArt() {
    if (WARM.length) return;
    ["sea", "kelp", "fish", "glass", "prop", "crown", "coin", "chest-closed", "chest-ajar", "chest-open", "vault-in", "door-back", "wheel", "bolt", "shield", "podium"]
        .concat(V.SKINS.flatMap((k) => ["sub-" + k[0], "door-" + k[0]])).forEach((n) => { const i = new Image(); i.src = ART + n + ".webp"; WARM.push(i); });
}
/* ---------- the board's crack moment: a vault door that unlocks and swings open ----------
   The wall and the lit gold room are one picture; the door in the cracked student's skin is another, on a hinge, with a
   stack of steel discs behind it for its thickness. The wheel spins, the locking bolts pull back, the door swings and coins
   fly out. A Shield block jams the wheel instead. Redraws resume mid-animation (a negative delay). */
const CRACK_MS = 4600, crackSeen = {};
function vaultScene(last, since) {
    const block = last.k === "block", o = el("div", "vrcrack vx" + (block ? " block" : ""));
    o.style.setProperty("--el", (-since / 1000).toFixed(2) + "s");
    const scene = el("div", "vxscene"), door = el("div", "vxdoor"), back = pic("vxback", "door-back");
    for (let i = 0; i < 8; i++) { const b = pic("vxbolt", "bolt"); b.style.setProperty("--a", (i * 45 + 22.5) + "deg"); door.append(b); }
    for (let i = 1; i < 8; i++) { const e = el("i", "vxedge"); e.style.setProperty("--z", (-i * 0.14).toFixed(2) + "em"); door.append(e); }
    const face = el("div", "vxface"); face.append(pic("vxskin", "door-" + skinKey(last.vs)), pic("vxwheel", "wheel"));
    door.append(back, face);
    scene.append(el("i", "vxrays"), el("i", "vxglow"), pic("vxframe", "vault-in"), el("i", "vxdark"), door);
    if (block) scene.append(pic("vxshield", "shield"));
    else {
        const coins = el("div", "vxcoins");
        for (let i = 0; i < 18; i++) {
            const c = pic("vxcoin", "coin"), ang = -70 + (i * 140 / 17) + (i % 3) * 4, dist = 10 + (i % 4) * 2.8;
            c.style.setProperty("--dx", (Math.sin(ang * Math.PI / 180) * dist).toFixed(2) + "em");
            c.style.setProperty("--dy", (-Math.cos(ang * Math.PI / 180) * dist * 0.75 - 2).toFixed(2) + "em");
            c.style.setProperty("--d", (1.75 + (i % 6) * 0.06).toFixed(2) + "s"); c.style.setProperty("--r", (540 + i * 47) + "deg"); c.style.setProperty("--s", (0.8 + (i % 5) * 0.13).toFixed(2));
            coins.append(c);
        }
        scene.append(coins);
    }
    o.append(scene);
    return o;
}
/** A small round vault in the student's skin, for the board's leaderboard. */
function skinDot(p) { const k = V.skin(p.vs), d = el("i", "vrskin" + (k[3].stars ? " stars" : "") + (k[3].shine ? " shine" : "")); d.style.setProperty("--skd", k[3].door); d.style.setProperty("--skr", k[3].ring); d.title = k[1] + " vault"; d.setAttribute("aria-hidden", "true"); return d; }
/* ---------- the Deep Dive board: a timing tower beside an ocean where every diver sinks toward the treasure ----------
   Redraws rebuild the stage, so motion is carried across them: rows slide from where they were, divers glide
   from their last depth, and the looping water (bubbles, light, seaweed) keeps its place in time. */
const tower = { y: {}, rank: {}, up: {}, lead: "", leadAt: 0 }, diveY = {};
/** A looping animation that keeps its phase across redraws: start it part way through, by the clock. */
const loopAt = (e, ms, off = 0) => { e.style.animationDelay = -((Date.now() + off) % ms) + "ms"; e.style.animationDuration = ms + "ms"; return e; };
const boardName = (p, i) => (H.opts.board ? p.nm : "Player " + (i + 1));
function towerEl(order, lab = "Deepest divers", one = "diver", many = "divers", end = " on the way down", max = 8) {
    const lead = el("div", "vrlead vrtower"), now = Date.now(), shown = order.slice(0, max);
    lead.append(el("p", "vrlab", lab));
    if (!order.length) lead.append(el("p", "vrempty", "Waiting for players."));
    const rows = [];
    shown.forEach((p, i) => {
        const was = tower.rank[p.id]; if (was != null && i < was) tower.up[p.id] = { n: was - i, at: now };
        tower.rank[p.id] = i;
        const up = tower.up[p.id] && now - tower.up[p.id].at < 8000 ? tower.up[p.id].n : 0;
        const r = el("div", "vrrow" + (i === 0 ? " vrfirst" : "") + (up ? " vrclimb" : "")); r.dataset.id = p.id;
        const nm = el("span", "vrname"); const own = H.opts.board && p.lk;   // the same face as in their submarine's window
        if (own) { const f = el("i", "vrface"); f.innerHTML = faceSvg(p.lk); nm.append(f); }
        nm.append(el("span", "vrnmtxt", (H.opts.board && !own ? V.avatar(p.av)[0] + " " : "") + boardName(p, i)));
        if ((+p.st || 0) >= 3) { const f = el("i", "vrhot", "🔥"); f.title = p.st + " right in a row"; nm.append(f); }
        r.append(el("b", "vrrank", String(i + 1)), nm, el("b", "vrcoins", p.c + ""));
        if (up) r.append(el("span", "vrup", "↑" + up));
        lead.append(r); rows.push(r);
    });
    order.slice(max).forEach((p, i) => { tower.rank[p.id] = max + i; });
    if (order.length > max) lead.append(el("p", "vrmore", "+ " + (order.length - max) + " more " + (order.length - max === 1 ? one : many) + end));
    // Slide each row from where it sat last time (once it is on the page).
    requestAnimationFrame(() => rows.forEach((r) => {
        const id = r.dataset.id, y = r.offsetTop, old = tower.y[id]; tower.y[id] = y;
        if (old != null && old !== y && r.animate) r.animate([{ transform: "translateY(" + (old - y) + "px)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" });
    }));
    const first = order[0] ? order[0].id : "";
    if (first !== tower.lead) { if (tower.lead && first) tower.leadAt = now; tower.lead = first; }
    return lead;
}
/** The board's standings with teams on: each team, its coins, and its players (names only when names show on the board). */
function teamTower() {
    const lead = el("div", "vrlead vrtower vrteamtower"); lead.append(el("p", "vrlab", "Team standings"));
    const ts = teamScores(); if (!ts.length) lead.append(el("p", "vrempty", "Waiting for players."));
    ts.forEach((t, i) => {
        const r = el("div", "vrrow vrteamrow" + (i === 0 ? " vrfirst" : "")), nm = el("span", "vrname");
        nm.append(el("span", "vrnmtxt", t.ic + " " + t.nm), el("small", "vrteamwho", H.opts.board ? t.ids.map((id) => P(id).nm).join(", ") : t.ids.length + " players"));
        r.append(el("b", "vrrank", String(i + 1)), nm, el("b", "vrcoins", t.c + "")); lead.append(r);
    });
    return lead;
}
/** A diver's face is drawn once per outfit, not on every redraw (it was most of the scene's cost). */
const FACES = new Map();
function faceSvg(lk) { let s = FACES.get(lk); if (!s) { if (FACES.size > 200) FACES.clear(); s = Buddy.svg(lk, { face: true, size: 40 }); FACES.set(lk, s); } return s; }
function seaEl(order) {
    const sea = el("div", "vrsea"), now = Date.now(), top = order.length ? order[0].c : 0, scale = V.depthScale(top);
    sea.setAttribute("role", "img"); sea.setAttribute("aria-label", "Deep Dive: each diver sinks deeper as they earn coins");
    for (let i = 0; i < 3; i++) { const r = loopAt(el("i", "vrray r" + i), 9000 + i * 2300, i * 1700); sea.append(r); }
    for (let i = 0; i < 12; i++) { const b = el("i", "vrbub"); b.style.left = ((i * 37) % 100) + "%"; b.style.setProperty("--bs", (0.35 + ((i * 7) % 5) * 0.12) + "em"); loopAt(b, 7000 + ((i * 1300) % 5000), i * 900); sea.append(b); }
    // Depth marks down the left side, in coins.
    const marks = el("div", "vrmarks"); [0.25, 0.5, 0.75, 1].forEach((f) => { const m = el("span", null, Math.round(scale * f) + ""); m.style.top = (11 + 57 * f) + "%"; marks.append(m); }); sea.append(marks);
    // Fish drifting by, kelp that sways at the sides, and the class's treasure chest. (The reef and the wreck are the backdrop.)
    [[46000, 0, 30, 1], [61000, 24000, 56, 0.72]].forEach(([ms, off, top, k], i) => { const f = loopAt(pic("vrfish f" + i, "fish"), ms, off); f.style.top = top + "%"; f.style.setProperty("--k", k); sea.append(f); });
    [[-1, 7.6], [5, 5.4], [89, 6], [96, 8.2]].forEach(([x, h], i) => { const w = loopAt(pic("vrweed", "kelp"), 5200 + i * 700, i * 800); w.style.left = x + "%"; w.style.height = h + "em"; sea.append(w); });
    const floor = el("div", "vrfloor"); floor.append(treasureEl()); sea.append(floor);
    // Divers: the top 8, each in a lane that never changes (by when they joined), as deep as their coins.
    const shown = order.slice(0, 8), lanes = shown.slice().sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
    const deep = lanes.map((p) => 11 + 57 * Math.min(1, p.c / scale)), near = (a, b) => a != null && b != null && Math.abs(a - b) < 12;
    // Side by side at about the same depth: every other one sits a little lower, so no one covers a neighbor's window.
    const ys = deep.map((y, li) => y + (li % 2 === 0 && (near(y, deep[li - 1]) || near(y, deep[li + 1])) ? 9 : 0));
    lanes.forEach((p, li) => {
        const i = shown.indexOf(p), lead = i === 0 && p.c > 0, y = ys[li];
        // The name goes above when a close neighbor is deeper, below when it's shallower, so names stay apart.
        const by = [ys[li - 1], ys[li + 1]].filter((o) => o != null && Math.abs(o - y) < 26), up = !lead && by.reduce((n, o) => n + Math.sign(o - y), 0) > 0;
        const x = shown.length === 1 ? 50 : 14 + li * (75 / (shown.length - 1));
        const d = el("div", "vrdiver" + (lead ? " lead" : "") + ((+p.st || 0) >= 3 ? " hot" : "") + ((+p.fog || 0) > now ? " inked" : "") + (up ? " tagup" : ""));
        d.style.left = x + "%"; d.style.top = y + "%"; if (shown.length < 5) d.style.setProperty("--sub", "5em"); else if (shown.length > 6) d.style.setProperty("--sub", "3.9em");
        const bob = loopAt(el("div", "vrbob"), 3200 + li * 260, li * 500);
        const port = el("span", "vrport" + (H.opts.board && p.lk ? " bdport" : ""));
        if (H.opts.board && p.lk) port.innerHTML = faceSvg(p.lk); else port.textContent = H.opts.board ? V.avatar(p.av)[0] : String(i + 1);
        bob.append(pic("vrprop", "prop"), pic("vrsub3", "sub-" + skinKey(p.vs)), port, pic("vrglass", "glass"));
        if (lead) bob.append(pic("vrcrown", "crown"));
        if ((+p.fog || 0) > now) bob.append(el("span", "vrink"));
        d.append(bob, el("span", "vrtag", H.opts.board ? p.nm : "#" + (i + 1)));
        const old = diveY[p.id]; diveY[p.id] = y;
        if (old != null && Math.abs(old - y) > 0.2 && d.animate) d.animate([{ top: old + "%" }, { top: y + "%" }], { duration: 1400, easing: "cubic-bezier(.3,.7,.2,1)" });
        sea.append(d);
    });
    if (tower.leadAt && now - tower.leadAt < 4500 && order[0]) sea.append(el("p", "vrnewlead", H.opts.board ? "🏆 " + order[0].nm + " takes the lead!" : "🏆 New leader!"));
    return sea;
}
/** The class chest on the sea floor: the whole class's right answers toward the teacher's goal. */
function treasureEl() {
    const g = V.classGoal(H.opts.goal, Object.keys(H.players).length), w = el("div", "vrchest" + (H.goalHit ? " open" : ""));
    // The lid lifts a little once the class is three quarters of the way there.
    w.append(pic("vrbox", H.goalHit ? "chest-open" : g && (+H.tr || 0) >= g * 0.75 ? "chest-ajar" : "chest-closed"));
    w.prepend(el("i", "vrglow"));
    if (!g) return w;
    const n = +H.tr || 0, meter = el("div", "vrgoal"), bar = el("div", "vrgoalbar"), fill = el("i");
    fill.style.width = Math.min(100, 100 * n / g) + "%"; bar.append(fill);
    meter.append(el("b", null, H.goalHit ? "Class Treasure unlocked!" : "Class Treasure"), bar, el("small", null, Math.min(n, g) + " of " + g + " right answers together"));
    w.append(meter);
    return w;
}
/** What's playing: the game's theme or a student's DJ pick. */
function nowPlaying() {
    const s = H.dj && V.song(H.dj.k) ? V.song(H.dj.k) : V.song("vault"), w = el("div", "vrnow");
    w.append(el("span", "vrnowic", s[2]));
    const t = el("div"); t.append(el("p", "vrlab", "Now playing"), el("b", null, s[1]));
    if (H.dj && H.dj.nm) t.append(el("small", null, H.opts.board ? "picked by " + H.dj.nm : "picked by a student"));
    else if (H.opts.dj !== false && !H.opts.djlock) t.append(el("small", null, "Earn a DJ Ticket to pick the song"));
    w.append(t); return w;
}
/** The lobby on the board: stack the two sides on a tall (phone) stage, then make every joined name fit (Dec 10).
    Names shrink step by step down to about half size. Past that, the newest names stay and "+N more" stands for
    the earliest ones, so a name is never cut in half. Runs again when the board changes size. */
function fitLobby(join, chips) {
    let busy = false;
    const go = () => {
        if (!chips.isConnected) { if (ro) ro.disconnect(); return; }
        if (busy) return; busy = true;
        join.classList.toggle("vrstack", join.clientWidth < join.clientHeight * 1.15);
        const all = [...chips.querySelectorAll(".vrchip:not(.vrmore)")], over = () => chips.scrollHeight > chips.clientHeight + 1 || (all.length > 0 && all[all.length - 1].getBoundingClientRect().bottom > chips.getBoundingClientRect().bottom - 2);
        chips.querySelectorAll(".vrmore").forEach((m) => m.remove()); all.forEach((c) => { c.hidden = false; });
        let lo = 0.5, hi = join.classList.contains("vrstack") ? 1.5 : 1.15, f = hi; chips.style.fontSize = f + "em";
        if (over()) { for (let i = 0; i < 7; i++) { f = (lo + hi) / 2; chips.style.fontSize = f + "em"; if (over()) hi = f; else lo = f; } f = lo; chips.style.fontSize = f + "em"; }
        if (over() && all.length > 1) {
            const more = el("span", "vrchip vrmore"); chips.prepend(more);
            for (let n = 1; n < all.length; n++) { all[n - 1].hidden = true; more.textContent = "+" + n + " more"; if (!over()) break; }
        }
        busy = false;
    };
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => requestAnimationFrame(go)) : null;
    if (ro) ro.observe(chips); else requestAnimationFrame(go);
}
const clockBox = () => { const b = el("div", "vrclockbox"), c = el("p", "vrclock", clockText().replace("Paused · ", "")); c.id = "liveClock"; b.append(el("p", "vrlab", "Time left"), c); return b; };
/** What js/modeStage.js needs to draw a mode: the game, the players in order, the teams, and this file's own pieces. */
const modeCtx = (order) => ({ k: mk(), H, G: H.gm, order: order || ranked(), teams: teamScores(), TEAMS, names: !!H.opts.board, el, pic, face: faceSvg, avatar: (p) => V.avatar(p.av)[0], skin: (p) => skinKey(p.vs), clock: clockBox, clockText, pct: pctOf, podium: podiumEl, join: joinUrl(), code: H.code, tower: (lab) => towerEl(order || ranked(), lab, "player", "players", "", 6), feed: H.feed || [], loopAt, bonus: bonusOn(), lock: lockOn() });
export function drawLiveStage(st) {
    const per = SOLO ? "" : A.S.period + " period";
    if (!loaded) { st.append(A.header("Student Game", per), el("div", "gbody")); return; }
    if (!H && AL.arenaOn()) { AL.drawArenaStage(st); return; }
    if (!H && FB) { drawFactStage(st); return; }
    if (!H) {
        st.append(A.header("Student Game", per));
        const e = el("div", "empty"); e.append(el("b", null, "No student game is open."), document.createTextNode(isRemote() ? "Pick a question set in the panel beside the board to open one. Students join on their Chromebooks with a code." : "Open one from the Remote."));
        st.append(e); return;
    }
    st.append(A.header(gameNm(), H.title)); if (mk()) MB.warm(mk()); else warmArt();
    const body = el("div", "gbody vr" + (mk() ? " md md-" + mk() : ""));
    if (H.status === "lobby") {
        // Dec 10 (Eddie's board photo: the third row of names was cut in half and the rest never showed): how to join
        // (link, code, QR, the rules) all sits on the left, so the right side is only the names, and they shrink to fit.
        const join = el("div", "vrjoin vrlobby"), how = el("div", "vrhow");
        how.append(el("p", "vrlab", "Go to"), el("p", "vrurl", joinUrl()), el("p", "vrlab", "Game code"), el("p", "vrcode", H.code.slice(0, 3) + " " + H.code.slice(3)));
        const qr = el("div", "vrqr"), scan = el("div", "vrscan"); qr.append(qrSvg(H.code), el("p", null, "Scan to join"));
        scan.append(qr, mk() ? MB.lobbyHow(mk()) : el("p", "vrrule", (SOLO ? "Type" : "Pick") + " your name, then set a secret vault code: 3 different digits, 1 to 9. Right answers earn coins and hacks. Use a hack to guess a classmate's code and take a share of their coins."));
        how.append(scan);
        const who = el("div", "vrwho"), names = Object.values(H.players);
        who.append(el("p", "vrcount", names.length + (names.length === 1 ? " player is in" : " players are in")));
        if (H.opts.board) {
            const chips = el("div", "vrchips"); names.forEach((p) => chips.append(el("span", "vrchip", V.avatar(p.av)[0] + " " + p.nm)));
            if (!names.length) chips.append(el("p", "vrwait", "Names show here as students join."));
            who.append(chips); fitLobby(join, chips);
        }
        join.append(how, who); body.append(join);
    } else if (H.status === "play" && H.exit && !H.exit.done) {
        const rows = exitRows(), fin = rows.filter((r) => r.n >= r.of).length, card = el("div", "vrexit");
        card.append(el("p", "vrlab", "Exit ticket"), el("p", "vrexitbig", H.exit.qis.length + " questions · no " + (mk() ? unitNm() : "coins, no hacks")), el("p", "vrexitn", fin + " of " + rows.length + " finished"));
        const bar = el("div", "vrexitbar"), fill = el("i"); fill.style.width = (rows.length ? 100 * fin / rows.length : 0) + "%"; bar.append(fill); card.append(bar);
        card.append(el("p", "vrrule", "Work it out on your pad, then answer. Your teacher sees how you did."));
        body.append(card);
    } else if (H.status === "play" && H.show && P(H.show.id)) {
        const p = P(H.show.id), pad = padOf(H.show.id), wrap = el("div", "vrpad");
        const q = pad ? (pad.iq >= 100000 && H.redo ? H.qs[H.redo.qi] : qOf(p, pad.iq)) : null;
        const top = el("div", "vrpadtop"); top.append(el("span", "gchip", H.show.nm ? p.nm + "'s work" : "Student work"));
        if (q) top.append(mathEl("p", "vrpadq", q.q));
        wrap.append(top);
        const img = el("div", "vrpadimg"); if (pad && pad.img) { const im = el("img"); im.src = pad.img; im.alt = "Student work"; img.append(im); } else img.append(el("p", "vrempty", "No work drawn yet."));
        wrap.append(img); body.append(wrap);
    } else if (H.status === "play" && mk() && !(H.heat && H.heat.on)) {
        body.append(MB.playStage(modeCtx(ranked())));
        const bon = el("div", "vrbonus"); bon.id = "liveBonus"; bon.hidden = !bonusOn(); bon.append(el("span", null, "BONUS ROUND · double " + (mk() === "grab" ? "troops" : mk() === "kraken" ? "power" : mk() === "dive" ? "treasure" : "shells")), el("b", null, "")); body.append(bon);
        const lck = el("div", "vrbonus vrlock"); lck.id = "liveLock"; lck.hidden = !lockOn(); lck.append(el("span", null, "TRUCE · no attacks on teams"), el("b", null, "")); body.append(lck);
    } else if (H.status === "play") {
        const grid = el("div", "vrplay vrdive"), side = el("div", "vrside");
        const order = ranked(), lead = teamsOn() ? teamTower() : towerEl(order);
        side.append(clockBox()); if (!mk()) side.append(nowPlaying());
        const fd = el("div", "vrfeed"); fd.append(el("p", "vrlab", "Latest"));
        (H.feed || []).filter((f) => ["crack", "start", "bonus", "block", "box", "event", "sab", "shout", "goal", "dj"].includes(f.k)).slice(-5).reverse().forEach((f) => fd.append(el("p", "vrf " + f.k, H.opts.board ? f.txt : f.k === "crack" ? "A vault was cracked!" : f.k === "box" ? "Someone opened a mystery box" : f.k === "block" ? "A Shield blocked a crack!" : f.k === "sab" ? "Sabotage!" : f.k === "shout" ? "A shout-out from your teacher!" : f.k === "dj" ? (/picked/.test(f.txt) ? "🎧 A student picked a new song" : /gave/.test(f.txt) ? "🎧 Someone got a DJ Ticket" : f.txt) : f.txt)));
        side.append(fd, el("p", "vrlate", "Joining late? " + joinUrl() + " · code " + H.code));
        if (H.heat && H.heat.on) { const hm = el("div", "vrlead vrheatwrap"); hm.append(el("p", "vrlab", "How everyone is doing · last " + HEAT_COLS + " answers"), heatGrid(heatRows(), !!H.heat.names, false)); grid.classList.remove("vrdive"); grid.append(hm, side); }
        else grid.append(lead, seaEl(order), side);
        body.append(grid);
        const bon = el("div", "vrbonus"); bon.id = "liveBonus"; bon.hidden = !bonusOn(); bon.append(el("span", null, "BONUS ROUND · double coins"), el("b", null, "")); body.append(bon);
        const lck = el("div", "vrbonus vrlock"); lck.id = "liveLock"; lck.hidden = !lockOn(); lck.append(el("span", null, "LOCKDOWN · no hacking or sabotage"), el("b", null, "")); body.append(lck);
        // A crack in the last few seconds gets the whole board for a moment.
        const last = (H.feed || []).filter((f) => f.k === "crack" || f.k === "block").slice(-1)[0];
        if (last && !crackSeen[last.t]) crackSeen[last.t] = Date.now();   // when this board first saw it, so a redraw picks up mid-animation
        const since = last ? Date.now() - crackSeen[last.t] : 1e9;
        if (last && Date.now() - last.t < 12000 && since < CRACK_MS) {
            const o = vaultScene(last, since); o.id = "liveCrack"; o.dataset.until = String(crackSeen[last.t] + CRACK_MS);
            o.append(el("p", null, last.k === "block" ? (H.opts.board ? last.txt : "A Shield blocked a crack!") : H.opts.board ? last.txt.replace(/ \(\+(\d+)\)$/, "! +$1 coins") : "A vault was cracked!"));
            body.append(o);
        }
    } else if (H.review && H.qs[H.review.qi]) {
        const qi = H.review.qi, q = H.qs[qi], st = (H.qst || [])[qi] || { n: 0, ok: 0, w: [] }, list = reviewList(), at = list.indexOf(qi);
        const card = el("div", "vrrev"), top = el("div", "vrrevtop");
        top.append(el("span", "gchip", "Let's go over it" + (at >= 0 ? " · " + (at + 1) + " of " + list.length : "")));
        if (q.c) top.append(el("span", "gchip alt", q.c));
        card.append(top, mathEl("p", "vrrevq", q.q));
        const stat = el("div", "vrrevstats"), pc = pctOf(st.ok, st.n);
        const ring = el("div", "vrrevpct"); ring.style.setProperty("--p", pc); ring.append(el("b", null, pc + "%"), el("small", null, "got it"));
        const right = el("div", "vrrevside"); right.append(el("p", "vrlab", st.ok + " of " + st.n + " answers were right"));
        const ws = st.w.slice().sort((a, b) => b.n - a.n).slice(0, 4);
        if (ws.length) { right.append(el("p", "vrlab", "Answers we saw")); const chips = el("div", "vrrevw"); ws.forEach((w) => { const c = el("span", "vrwrong"); c.append(mathEl("span", null, w.y), el("small", null, "×" + w.n)); chips.append(c); }); right.append(chips); }
        stat.append(ring, right); card.append(stat);
        if (H.review.ans) { const a = el("div", "vrrevans"); a.append(el("small", null, "Answer"), mathEl("b", null, q.a)); card.append(a); }
        body.append(card);
    } else if (H.status === "done" && H.heat && H.heat.on) {
        const hm = el("div", "vrlead vrheatwrap vrheatdone"); hm.append(el("p", "vrlab", "How everyone did · last " + HEAT_COLS + " answers"), heatGrid(heatRows(), !!H.heat.names, false)); body.append(hm);
    } else {
        const order = ranked(), box = el("div", "gdone" + (mk() ? " mddone" : "")), own = mk() && order.length ? MB.doneStage(modeCtx(order)) : null;   // Island Grab and Kraken end their own way
        box.append(el("p", "gwinlab", "Game over"));
        if (own) box.append(own); else if (order.length) box.append(podiumEl(order));
        if (teamsOn() && order.length && !own) { const ts = teamScores(), tl = el("div", "vrteamdone"); ts.forEach((t, i) => tl.append(el("span", "vrteam" + (i === 0 ? " win" : ""), (i === 0 ? "🏆 " : (i + 1) + ". ") + t.ic + " " + t.nm + " · " + t.c + " coins"))); box.append(tl); }
        if (order.length) { const all = order.reduce((a, p) => [a[0] + p.r, a[1] + p.n], [0, 0]); box.append(el("p", "vrclass", "Class: " + pctOf(all[0], all[1]) + "% right on " + all[1] + " answers")); }
        else box.append(el("p", "gwin", "No players"));
        body.append(box);
    }
    if (H.status === "play" && H.paused) { const pz = el("div", "vrpaused"); pz.append(el("b", null, "Paused"), el("span", null, "Eyes up here")); body.append(pz); }
    st.append(body);
}

// Podium characters celebrate in turn, round and round: 1st dances, then 2nd cheers, then 3rd, then a short breath.
// (One moving at a time is easier to watch, and lighter for the board's computer.) Every turn is 7.5 s.
const PODIUM_MOVES = [{ move: "dance", loop: true, gap: 5.1 }, { move: "cheer", loop: true, gap: 5.55, delay: 2.5 }, { move: "cheer", loop: true, gap: 5.55, delay: 4.6 }];
/** The Game over podium. Kept between redraws (scores can still be edited, an exit ticket sent) so the characters never restart. */
let POD = null;
function podiumEl(order) {
    const top = order.slice(0, 3), key = JSON.stringify([H.code, H.opts.board, top.map((p) => [p.id, p.nm, p.lk || "", p.av, p.vs || 0, p.c, p.r, p.n])]);
    if (POD && POD.key === key) return POD.el;
    if (POD) POD.stop();
    const pod = el("div", "vrpod vrpod3"), kids = []; pod.append(pic("vrpodart", "podium"));
    top.forEach((p, i) => {
        const s = el("div", "vrstep s" + (i + 1)), txt = el("div", "vrstepin");
        const av = el("i", "vravatar" + (p.lk ? " bdpod" : ""), p.lk ? null : V.avatar(p.av)[0]); av.title = V.skin(p.vs)[1] + " vault";
        if (p.lk) {
            const stage = el("span", "bdstage"); av.append(stage);
            const c = C3.character(av, stage, p.lk, { size: 150, high: 128, up: 53 }); c.onUp = () => { if (POD) POD.start(); }; c.onDown = () => Buddy.animate(stage, PODIUM_MOVES[i]); kids.push([c, i]);
            setTimeout(() => { if (!c.is3d()) Buddy.animate(stage, PODIUM_MOVES[i]); }, 0);
        } else { const sk = V.skin(p.vs)[3]; av.style.setProperty("--skd", sk.door); av.style.setProperty("--skr", sk.ring); }
        txt.append(el("b", null, ["1st", "2nd", "3rd"][i]), el("span", null, nameOn(p, i)), el("small", null, p.c + " " + unitNm()), el("small", "vrsteppct", pctOf(p.r, p.n) + "% right"));
        s.append(av, txt); pod.append(s);
    });
    // In 3D the same turns, on one clock.
    let clock = 0; const later = [], round = () => { kids.forEach(([c, i]) => { if (c.is3d()) later.push(setTimeout(() => c.play(PODIUM_MOVES[i].move), (PODIUM_MOVES[i].delay || 0) * 1000)); }); later.splice(0, Math.max(0, later.length - 6)); };
    const me = POD = { key, el: pod, gone: 0, start() { if (clock) return; round(); clock = setInterval(() => { if (!pod.isConnected) { if (++me.gone > 1) me.stop(); return; } me.gone = 0; round(); }, 7500); }, stop() { clearInterval(clock); later.forEach(clearTimeout); kids.forEach(([c]) => c.stop()); if (POD === me) POD = null; } };
    return pod;
}

/* ---------- the Remote's private panel ---------- */
const hands = { down: false, at: 0 };
const handsBusy = () => hands.down || Date.now() - hands.at < 700;
function panelEl() {
    let p = document.getElementById("livePanel");
    if (!p) {
        p = el("aside", "gpanel vrpanel"); p.id = "livePanel"; p.setAttribute("aria-label", "Student game controls, only on this Remote"); p.addEventListener("change", () => setTimeout(() => { if (!H) keepChoice(); }));   /* Dec 7: setup switches are kept */ const body = document.querySelector(".cbody"); if (body) body.append(p);
        // While the teacher presses or scrolls, updates wait (the next tick catches up), so nothing moves under their finger.
        p.addEventListener("pointerdown", () => { hands.down = true; }, true);
        const up = () => { hands.down = false; };
        window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
        ["wheel", "touchmove", "scroll"].forEach((k) => p.addEventListener(k, () => { hands.at = Date.now(); }, { passive: true, capture: true }));
        window.addEventListener("scroll", () => { if (p.contains(document.activeElement) || p.matches(":hover")) hands.at = Date.now(); }, { passive: true });
    }
    return p;
}
const hd = (text) => el("p", "gph", text);
const sec = (text, right) => { const e = el("p", "vrsec", text); if (right) e.append(el("b", null, right)); return e; };
/* Dec 12 (Eddie picked the panel mockups: "push it and build all 7 screens"): the panel's pieces. The header card's colour
   says the stage (blue setup, amber waiting, green live, purple over, orange Fact Blitz); choices are chips and switches;
   the one big action (Open the room, Start the game, Open it) is pinned to the bottom of the panel. */
/** The panel's header card: a pill for the state, a note on the right (the code, or the length), a title, a line under it,
    then anything else and up to 3 numbers. o: { right, title, small, sub, main, stats: [[value, label]] } */
function hero(p, state, label, o) {
    o = o || {};
    const h = el("div", "vrhero s-" + state), top = el("div", "vrhtop"), pill = el("span", "vrpill"); pill.append(el("i"), document.createTextNode(label));
    top.append(pill); if (o.right) top.append(el("span", "vrhcode", o.right));
    h.append(top);
    if (o.title) h.append(el("p", "vrhbig" + (o.small ? " sm" : ""), o.title));
    if (o.sub) h.append(el("p", "vrhsub", String(o.sub).replace(/No sign-in/g, "No\u00a0sign\u2011in")));   // "No sign-in" never splits over two lines
    if (o.main) h.append(o.main);
    if (o.stats && o.stats.length) { const st = el("div", "vrhstats"); o.stats.forEach(([v, l]) => { const x = el("span"); x.append(el("b", null, String(v)), el("small", null, l)); st.append(x); }); h.append(st); }
    p.append(h); return h;
}
/** A big control button: an icon, a label and a short line under it. */
function tileBtn(cls, icon, label, sub, fn) {
    const b = btn("vrtilebtn " + cls, null, fn); b.append(el("span", "vrti", icon), el("span", "vrtl", label)); if (sub) b.append(el("small", "vrts", sub)); return b;
}
/** One of the 3 buttons under the live header (Pause, Bonus round, End the game): an icon over a label. */
function ctlBtn(cls, icon, label, fn) { const b = btn("vrcb " + cls, null, fn); b.append(el("i", "vrci", icon), el("span", "vrtl", label)); return b; }
/** A next-step card at Game over: an icon, a label and a line under it. */
function actBtn(cls, icon, label, sub, fn) { const b = btn("vract " + cls, null, fn), t = el("span", "vratx"); t.append(el("b", "vrtl", label), el("small", null, sub)); b.append(el("span", "vrai", icon), t); return b; }
const liveStats = () => { const order = ranked(), all = order.reduce((a, x) => [a[0] + x.r, a[1] + x.n], [0, 0]); return { n: order.length, ans: all[1], pct: all[1] ? pctOf(all[0], all[1]) + "%" : "–" }; };
function songSelect(v) { const s = el("select"); V.SONGS.forEach(([k, n, e, d]) => { const o = el("option", null, e + " " + n + " · " + d); o.value = k; s.append(o); }); s.value = v; return s; }
const GOALS = [["auto", "Auto (about 6 right answers each)"], ["25", "25 right answers"], ["50", "50 right answers"], ["100", "100 right answers"], ["150", "150 right answers"], ["200", "200 right answers"], ["300", "300 right answers"], ["0", "Off"]];
function goalRow(v, fn, help) {
    const l = el("label", "gprow2 vrgoalrow"), s = el("select"); GOALS.forEach(([k, t]) => { const o = el("option", null, t); o.value = k; s.append(o); });
    s.value = String(v == null ? "auto" : v); s.onchange = () => { s.blur(); fn(s.value === "0" ? 0 : s.value); };
    l.append(el("span", null, "Class Treasure goal"), s);
    if (help) l.append(el("small", "vrsub", "The whole class's right answers fill a treasure chest on the board. Reaching the goal opens it. The reward is up to you."));
    return l;
}
/** An on/off switch: the label and a line under it on the left, the switch on the right. It is a real checkbox. */
function check(label, on, fn, sub) {
    const l = el("label", "gpchk vrtg"), t = el("span", "vrtgx"), i = el("input");
    i.type = "checkbox"; i.className = "vrsw"; i.setAttribute("role", "switch"); i.checked = on;
    i.onchange = () => { fn(i.checked); panelSig = ""; drawLivePanel(true); };
    t.append(el("b", null, label)); if (sub) t.append(el("small", "vrsub", sub));
    l.append(t, i); return l;
}
/** A row of chips, one picked: [[value, text, spoken label?]]. */
function chips(opts, val, fn, label) {
    const row = el("div", "vpchips"); row.setAttribute("role", "group"); if (label) row.setAttribute("aria-label", label);
    opts.forEach(([v, t, say]) => { const on = String(v) === String(val), b = btn("vpchip" + (on ? " on" : ""), t, () => { fn(v); panelSig = ""; drawLivePanel(true); }); b.setAttribute("aria-pressed", String(on)); if (say) b.setAttribute("aria-label", say); row.append(b); });
    return row;
}
/** Two or three side-by-side choices (the game switch, Speed check / Practice). */
function seg(opts, val, fn, cls, label) {
    const row = el("div", "vrseg" + (cls ? " " + cls : "")); row.setAttribute("role", "group"); if (label) row.setAttribute("aria-label", label);
    opts.forEach(([v, t]) => { const on = String(v) === String(val), b = btn("vrsegb" + (on ? " on" : ""), t, () => { fn(v); panelSig = ""; drawLivePanel(true); }); b.setAttribute("aria-pressed", String(on)); row.append(b); });
    return row;
}
/** A dropdown that looks like a card: what is picked, a line under it, and the real dropdown over the whole card. */
function selField(sel, title, sub, label) {
    const l = el("label", "vrfld"), v = el("span", "vrfldv"); v.append(el("b", null, title)); if (sub) v.append(el("small", null, sub));
    if (label) sel.setAttribute("aria-label", label);
    l.append(v, el("span", "vrchev", "▾"), sel); return l;
}
/** The one big action, pinned to the bottom of the panel while the teacher scrolls. */
function dock(p, b) { const d = el("div", "vrdock"); d.append(b); p.append(d); return d; }

export function drawLivePanel(force) {
    if (!A) return;
    const show = isRemote() && onLive() && A.signedIn();
    if (onLive()) document.body.classList.toggle("gaming", show);   // Dec 18: only a real change (js/games.js leaves it alone on this screen)
    if (!show) { const old = document.getElementById("livePanel"); if (old) old.hidden = true; panelSig = ""; return; }
    checkRt();
    const p = panelEl(); p.hidden = false;
    if (!force && Date.now() - panelAt < 700) return;   // many students answering at once: redraw about once a second (tickLive catches up)
    const sig = rev + "#" + loaded + "#" + hosting + "#" + fbRev + "|" + (SETS ? SETS.map((x) => x.id + "@" + (x.at || 0)).join(",") : "x") + (BANK ? "b" : "") + A.S.week + ((A.weeks && A.weeks()) || []).map((w) => w.id + "@" + (w._at || "")).join(",") + "|" + busy + "|" + note + "|" + tab + dtab + "|" + peek + "|" + aq + "#" + agOpen + "#" + apeek + "|" + endArm + resetArm + "|" + JSON.stringify(choice) + "|" + Object.keys(PL).map((k) => k + (PL[k].it || 0)).join(",") + "|" + AL.arenaPanelSig();
    const typing = document.activeElement && p.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== "checkbox";
    if (sig === panelSig || typing || handsBusy()) return; panelSig = sig; panelAt = Date.now();
    // Built off the page, then only the changes go in (js/morph.js): the scroll spot, pictures and buttons stay put.
    const next = el("div"); buildPanel(next); morph(p, next);
}
function buildPanel(p) {
    if (!loaded) { p.append(hd("Student game"), el("p", "gpnote", "Checking for a game…")); return; }
    if (!H && busy !== "open" && AL.arenaOn()) { AL.arenaPanel(p); return; }   // Dec 17: a Live Arena room is open
    if (note) p.append(el("p", "gpnote bad", note));
    if (!H || busy === "open") { keepChoice(); setupPanel(p); return; }   // Dec 7: while this Remote opens the room, it is not "another Remote's" game
    if (!hosting && running()) {
        p.append(hd(gameNm()), el("p", "gpnote", "This game is running from another Remote. Answers are checked there, so keep that one open."));
        p.append(btn("btn ghost", "Run it from this Remote instead", () => { if (H) takeHost(); panelSig = ""; rev++; A.redraw(); }));
        return;
    }
    const n = Object.keys(H.players).length;
    if (pmenu && (!P(pmenu) || pmSt !== H.status)) pmenu = "";   // a menu opened in the waiting room doesn't stay open into the game
    if (H.status === "lobby") {
        hero(p, "lobby", "Waiting room", { right: H.opts.mins ? H.opts.mins + " min" : "No time limit", title: H.title || gameNm(), sub: [mk() ? gameNm() : "", H.per ? H.per + " period" : "", H.qs.length + " " + qLabel()].filter(Boolean).join(" · ") });
        const join = el("div", "vrpcode vrjoin2"), c = el("div", "vrjc");
        c.append(el("small", null, joinUrl()), el("b", null, H.code), el("em", null, "The board shows this too"));
        const qr = el("div", "vrpqr"); qr.append(qrSvg(H.code)); join.append(c, qr); p.append(join);
        const of = H.mode === "roster" ? (H.names || []).length : 0;
        p.append(sec("In the room", n + (of ? " of " + of : "") + (H.per ? " · " + H.per + " period" : "")));
        lobbyGrid(p);
        const go = btn("btn go vrbig", null, startGame); go.append(document.createTextNode("Start the game"));
        if (n) go.append(el("small", null, " · " + n + " in")); go.disabled = !n;
        dock(p, go);
    } else if (H.status === "play" && H.exit && !H.exit.done) {
        hero(p, "redo", "Exit ticket", { right: "Code " + H.code, title: H.title || gameNm(), small: true, stats: [[n, "students"], [H.exit.qis.length, "questions"], ["0", unitNm()]] });
        exitPanel(p, true);
    } else if (H.status === "play" && H.redo && !H.redo.done) {
        const q = H.qs[H.redo.qi], rc = redoCount();
        hero(p, "redo", "Trying it again", { right: "Code " + H.code, main: mathEl("p", "vrhq", q.q), stats: [[rc.of + "/" + rc.n, "answered"], [rc.ok, "right"], ["+" + REDO_COINS, unitNm() + " if right"]] });
        if (H.redo.mine) p.append(el("p", "gpnote vrmine", redoWork && redoWork.k === H.redo.k ? "Your board work is on their pads. They pick up where you left off." : "Sending your board work to their pads…"));
        if (canWall()) p.append(wallBtn());
        const box = el("div", "gprows");
        Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).sort((a, b) => a.nm.localeCompare(b.nm)).forEach((x) => {
            const r = H.redo.res[x.id], row = el("div", "gprow vrprow");
            row.append(el("span", "vrav", V.avatar(x.av)[0]), el("span", "gpname", x.nm), el("small", "vrla " + (!r ? "" : r.ok ? "ok" : "no"), !r ? "working…" : (r.ok ? "✓ " : "✗ ") + (r.y || "(blank)")));
            const on = H.show && H.show.id === x.id;
            row.append(btn("btn " + (on ? "go" : "ghost") + " vrcall", on ? "On the board" : "Call on", () => showWork(on ? "" : x.id, true)));
            box.append(row);
        });
        p.append(btn("btn go vrbig", "Stop and show the results", () => ask("finish")), sec("Answers"), redoAnswers(), sec("Students"), box);
    } else if (H.status === "play") {
        const ls = liveStats(), txt = clockText(), clock = el("b", "vrhclock" + (txt.length > 5 ? " long" : ""), txt); clock.id = "livePClock";
        const cr = el("div", "vrhclk"); cr.append(clock, el("span", null, (H.ends ? "left · " : "") + (H.title || gameNm())));
        hero(p, H.paused ? "paused" : bonusOn() ? "bonus" : "live", H.paused ? "Paused" : bonusOn() ? "Bonus round" : "Live", { right: "Code " + H.code, main: cr, stats: [[ls.n, "playing"], [ls.pct, "right so far"], [ls.ans, "answers"]] });
        const ctl = el("div", "vrctl2");
        const pz = ctlBtn("vrpausebtn" + (H.paused ? " on" : ""), H.paused ? "▶" : "❚❚", H.paused ? "Resume" : "Pause", () => setPause(!H.paused)); pz.title = H.paused ? "Unfreeze every screen" : "Freeze every screen";
        const bon = ctlBtn("vrbonusbtn" + (bonusOn() ? " on" : ""), "⚡", bonusOn() ? "Bonus · " + Math.ceil((H.bonus - Date.now()) / 1000) + " s" : "Bonus round", startBonus); bon.id = "liveBonusBtn"; bon.disabled = bonusOn(); bon.title = "2× coins for 60 seconds";
        const end = ctlBtn("vrendbtn" + (endArm ? " armed" : ""), "■", endArm ? "Tap again to end" : "End the game", () => { if (endArm) endGame(); else { endArm = Date.now(); panelSig = ""; drawLivePanel(true); } }); end.title = endArm ? "Ends the game for everyone" : "Tap twice to end the game";
        ctl.append(pz, bon, end); p.append(ctl);
        // Dec 14 (Eddie): more time on a running clock. Students' clocks and the board follow at once.
        if (H.ends && !(H.exit && !H.exit.done) && !(H.redo && !H.redo.done)) {
            const tr = el("div", "vrctl2 vraddt");
            ADD_MINS.forEach((m) => { const b = ctlBtn("vraddbtn", "+" + m, m === 1 ? "1 more min" : m + " more min", () => addTime(m)); b.title = "Add " + m + (m === 1 ? " minute" : " minutes") + " to the clock"; b.setAttribute("aria-label", "Add " + m + (m === 1 ? " minute" : " minutes")); tr.append(b); });
            p.append(tr);
        }
        const need = needsYou();
        const tabs = el("div", "vrtabs vrtabs5");
        [["players", "Players"], ["answers", "Answers"], ["work", "Work"], ["heat", "Heat"], ["tools", "Tools"]].forEach(([k, label]) => {
            const b = btn("btn " + (tab === k ? "go" : "ghost"), label, () => { tab = k; pmenu = ""; panelSig = ""; drawLivePanel(true); }); b.setAttribute("aria-pressed", String(tab === k));
            if (k === "players" && need.length && tab !== "players") { b.append(el("em", "vrbadge", String(need.length))); b.setAttribute("aria-label", "Players, " + need.length + " need you"); }
            if (k === "heat") b.setAttribute("aria-label", "Heat map");
            tabs.append(b);
        });
        p.append(tabs);
        if (tab !== "tools") boardSwitch(p);
        if (tab === "tools") toolsPanel(p);
        else if (tab === "work") workGrid(p);
        else if (tab === "answers") answersPanel(p);
        else if (tab === "heat") {
            const hm = H.heat || {}, row = el("div", "vrheatctl");
            row.append(btn("btn " + (hm.on ? "ghost" : "go"), hm.on ? "Back to the scores on the board" : "Show it on the board", () => setHeat(!hm.on, hm.names)),
                btn("btn ghost", hm.names ? "Board: names" : "Board: anonymous", () => setHeat(hm.on, !hm.names)));
            p.append(row, el("p", "gpnote", "Last " + HEAT_COLS + " answers each: ✓ right, ↻ right on the second try, ✗ missed. Stuck = 3 misses in a row (only you see that)."), heatGrid(heatRows(), true, true));
        } else { needBox(p, need); playerRows(p, true); }
    } else {
        const ls = liveStats();
        hero(p, "done", "Game over", { title: H.title || gameNm(), small: true, stats: [[ls.pct, "class right"], [ls.ans, "answers"], [ls.n, "players"]] });
        if (exPick) { exitPicker(p); return; }
        if (fuPick) { fuPicker(p); return; }
        nextSteps(p);
        const tabs = el("div", "vrtabs"); [["report", "Report"], ["answers", "Answers"], ["players", "Standings"]].forEach(([k, label]) => { const b = btn("btn " + (dtab === k ? "go" : "ghost"), label, () => { dtab = k; panelSig = ""; drawLivePanel(true); }); b.setAttribute("aria-pressed", String(dtab === k)); tabs.append(b); });
        p.append(tabs);
        if (!H.review && !(H.exit && !H.exit.done)) boardSwitch(p);
        if (dtab === "report") { if (H.exit && H.exit.done) exitPanel(p, false); reportPanel(p); saveRow(p); }
        else if (dtab === "answers") { answersPanel(p); saveRow(p); }
        else { p.append(sec("Final standings")); playerRows(p, false, true); saveRow(p); }
    }
    const foot = el("div", "vrfoot"), close = btn("btn ghost gpend", busy === "close" ? "Closing…" : "Close the room", closeRoom); close.disabled = !!busy;
    foot.append(close, el("p", "gpnote", H.status === "done" ? "Closing the room deletes the names, answers and work from this game." : "Closing the room ends the game for everyone and deletes the names, answers and work."));
    p.append(foot);
}
/** The report as a spreadsheet file, for a plan that doesn't keep reports: nothing is saved online. */
function downloadReport() {
    const cell = (v) => { let t = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t)) t = "'" + t; return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };   // a typed name can't become a formula
    const rows = [[gameNm(), H.title, new Date().toLocaleDateString("en-US")], [], ["Player", "Score", "Right", "Answered"]]
        .concat(ranked().map((p) => [p.nm, p.c, p.r, p.n]), [[], ["Missed question", "Answer", "Right", "Answered"]], missedList().map((x) => [x.q.q, x.q.a, x.ok, x.n]));
    const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = (H.title || "Game").replace(/[^\w -]+/g, "").trim().slice(0, 40).replace(/ +/g, "-") + "-report.csv"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/** Saved or not: Class Data and the student profiles, as two chips. */
function saveRow(p) {
    const n = Object.keys(H.players).length; if (!n && !H.saved) return;
    const row = el("div", "vrsaved");
    if (H.saved) { const a = el("a", "vrsv ok", SOLO ? "✓ Report saved" : "✓ Saved to Class Data"); a.href = SOLO ? "gamehome.html#results" : "data.html#games"; row.append(a); }
    else if (!can("results")) row.append(btn("vrsv", "Download this report", downloadReport));
    else row.append(btn("vrsv", busy ? "Saving…" : SOLO ? "Save this report" : "Save to Class Data", saveResults));
    if (profOn()) {
        if (H.pfSaved) { const a = el("a", "vrsv ok", "✓ Profiles saved"); a.href = "profiles.html"; a.title = "Added to student profiles: levels, XP, banked coins and topic locks"; row.append(a); }
        else row.append(btn("vrsv", H.pfBusy ? "Saving…" : "Save to profiles", saveProfiles));
    }
    p.append(row);
    if (!H.saved) p.append(el("p", "gpnote", can("results") ? (SOLO ? "Not saved. " : "Not saved to Class Data. ") + "This report stays only until you close the room." : "This report goes away when you close the room. Download it to keep it."));
}
/** Game over, before the tabs: what to do next. While a missed question is on the board, its controls. */
function nextSteps(p) {
    if (H.review) {
        const rl = reviewList(), qi = H.review.qi, at = rl.indexOf(qi);
        if (qi !== rvSeen) { rvSeen = qi; agOpen = null; apeek = ""; }   // a new question on the board: start with its groups closed
        const box = el("div", "vrrevctl");
        box.append(el("b", null, "On the board: question " + (at + 1) + " of " + rl.length));
        const row = el("div", "gpbtns");
        row.append(btn("btn ghost", "Back", () => review(rl[Math.max(0, at - 1)])), btn("btn go", H.review.ans ? "Hide answer" : "Show answer", () => review(qi, !H.review.ans)),
            btn("btn ghost", at + 1 < rl.length ? "Next" : "Done", () => (at + 1 < rl.length ? review(rl[at + 1]) : review(null))));
        if (at <= 0) row.firstChild.disabled = true;
        box.append(row);
        // Dec 10: the class's answers to the question on the board, right here, following Back and Next (only on this Remote, never on the board)
        const ans = el("div", "vrrevans2"); ans.append(el("p", "vrlab", "Their answers · only on this Remote"), questionAnswers(qi)); box.append(ans);
        if (SOLO) box.append(btn("btn go", "Send it back (+" + REDO_COINS + " " + unitNm() + " if right)", () => ask("send", qi, true)), btn("btn ghost", "Back to final scores", () => review(null)));   // no whiteboard here to send work from
        else box.append(btn("btn go", "Send it back with my work (+" + REDO_COINS + " " + unitNm() + " if right)", () => ask("send", qi)), btn("btn ghost", "Send it back blank", () => ask("send", qi, true)), btn("btn ghost", "Back to final scores", () => review(null)));
        p.append(box);
        return;
    }
    const list = missedList(), acts = el("div", "vracts");
    if (list.length) acts.append(actBtn("pri vrgoover", "↺", "Go over the missed questions · " + list.length, "On the board, then send them back for " + unitNm(), () => review(list[0].qi)));
    if (Object.keys(H.players).length) acts.append(actBtn("vrexitbtn", "✎", H.exit && H.exit.done ? "Another exit ticket" : "Exit ticket", "Pick 1 to " + EXIT_MAX + " questions by standard, no coins", () => { if (!can("exit")) return plusNote("The exit ticket"); exPick = exitPick(); fuPick = null; panelSig = ""; drawLivePanel(true); }));
    if (Object.keys(H.players).length && H.qs.length >= FU_MIN) acts.append(actBtn("vrfubtn", "⟳", H.fu ? "Another follow-up game" : "Follow-up game", "Same kids, same code: nobody got right, missed most, fewest tries", () => { if (!can("followup")) return plusNote("The follow-up game"); fuPick = fuAuto(); fuMins = H.opts.mins ? Math.min(10, +H.opts.mins) : 0; panelSig = ""; drawLivePanel(true); }));
    if (acts.childNodes.length) p.append(acts);
}
/** After the game: the top 3, the most-missed questions with the wrong answers we saw, and everyone's percent right. */
/* ---------- Dec 14: "Check this kid" (js/guessFlags.js) ----------
   Eddie: flag students who are scribbling and clicking random answers. Only when several strong signs agree, with the
   reasons. Teacher's panel only: never on the board, never a score change. */
const flagOf = (x) => GF.flagFor(GF.fromVault(x.lg, H.qs, H.opts.work !== false));
function flagChip(x, f) {
    const c = el("small", "vrflag", "⚑ Check"); c.title = "Check " + x.nm + ": " + f.reasons.join(" ") + " A flag only means look closer. It changes nothing.";
    c.setAttribute("aria-label", "Check " + x.nm + ". " + f.reasons.join(" ")); return c;
}
function fsChip(x) {
    const f = FSC.parse(x.fs); if (!f) return null;
    const c = el("small", "vrflag vrfs", FSC.chip(f)); c.title = x.nm + ": " + FSC.tip(f); c.setAttribute("aria-label", x.nm + ". " + FSC.line(f)); return c;
}
function flagSection(p, order) {
    const hits = order.map((x) => ({ x, f: flagOf(x) })).filter((h) => h.f); if (!hits.length) return;
    p.append(sec("Check these students", hits.length + (hits.length === 1 ? " student" : " students")));
    hits.forEach(({ x, f }) => { const r = el("div", "vrflagrow"); r.append(el("b", null, x.nm)); const ul = el("ul"); f.reasons.forEach((t) => ul.append(el("li", null, t))); r.append(ul); p.append(r); });
    p.append(el("p", "gpnote", "Several signs of random clicking or scribbling showed up together. A flag only means take a closer look before deciding (during a game, ⋯ → See their work). It never changes coins or scores."));
}
function reportPanel(p) {
    const order = ranked(), list = missedList();
    if (!order.length) { p.append(el("p", "gpnote", "No one played.")); return; }
    p.append(sec("Top 3"));
    const pod = el("div", "vppod");
    [1, 0, 2].forEach((k) => {
        const x = order[k], c = el("div", "vppodx p" + (k + 1) + (x ? "" : " empty"));
        if (x) c.append(el("span", "vrmedal m" + (k + 1), String(k + 1)), el("span", "vppodav", V.avatar(x.av)[0]), el("b", null, x.nm), el("small", null, pctOf(x.r, x.n) + "% right"), el("small", null, x.c + " coins"));
        pod.append(c);
    });
    p.append(pod);
    p.append(sec("Missed most", list.length ? list.length + (list.length === 1 ? " question" : " questions") : ""));
    if (!list.length) p.append(el("p", "gpnote", "Every question was answered right. Nice."));
    list.slice(0, 12).forEach((x) => {
        const r = el("div", "vrmiss" + (H.review && H.review.qi === x.qi ? " on" : ""));
        const go = btn("vrmissgo", "On the board ›", () => review(x.qi)); go.setAttribute("aria-label", "Go over this question on the board");
        const head = el("div", "vrmisshead"); head.append(el("b", "vrmisspct", pctOf(x.ok, x.n) + "%"), el("small", null, x.ok + " of " + x.n + " right" + (x.q.c ? " · " + x.q.c : "")), go);
        r.append(head, mathEl("p", "vrmissq", x.q.q));
        const w = el("div", "vrrevw"), key = el("span", "vrkey"); key.append(el("small", null, "Key "), mathEl("b", null, x.q.a)); w.append(key);
        x.w.slice(0, 4).forEach((y) => { const c = el("span", "vrwrong"); c.append(mathEl("span", null, y.y), el("small", null, "×" + y.n)); w.append(c); });
        r.append(w);
        const used = Object.values(H.players).map((y) => (y.lg || []).find((z) => z.i === x.qi && !z.ok && z.sp)).filter(Boolean);
        if (used.length) r.append(el("small", "vrsub vrstepnote", used.length + (used.length === 1 ? " student" : " students") + " used steps · " + used.filter((z) => z.fx).length + " then got it"));
        p.append(r);
    });
    flagSection(p, order);
    p.append(sec("Every student"));
    const t = el("div", "gprows");
    order.forEach((x, i) => {
        const r = el("div", "gprow vrprow vrevery"), left = el("div", "vrpl");
        const miss = [...new Set((x.lg || []).filter((y) => !y.ok).map((y) => y.i))].length;
        left.append(el("span", "gpname", (i + 1) + ". " + x.nm), el("small", "vrinfo", x.r + " of " + x.n + " right" + (miss ? " · missed " + miss + (miss === 1 ? " question" : " questions") : "")));
        { const f = flagOf(x); if (f) left.append(flagChip(x, f)); const fc = fsChip(x); if (fc) left.append(fc); }
        const cats = byCategory(x).filter((c) => c.of); if (cats.length > 1) left.append(el("small", "vrsub", cats.map((c) => c.c + " " + c.ok + "/" + c.of).join(" · ")));
        const sx = (x.lg || []).filter((y) => !y.ok && y.sp); if (sx.length) left.append(el("small", "vrsub vrstepnote", "Used steps on " + sx.length + " · fixed " + sx.filter((y) => y.fx).length + " with them"));
        r.append(left, el("b", "vrpct " + (x.n ? (x.r / x.n >= 0.8 ? "hi" : x.r / x.n >= 0.6 ? "mid" : "lo") : ""), x.n ? pctOf(x.r, x.n) + "%" : "–")); t.append(r);
    });
    p.append(t);
}
/** The 14 options folded under More options, and the line that says what's on. */
const ALL_OPTS = [["board", "names on the board"], ["work", "show work"], ["slow", "slow guessing"], ["snd", "sounds"], ["comeback", "catch-up boost"], ["retry", "second chance"], ["steps", "steps"], ["dj", "DJ Tickets"], ["goal", "Class Treasure"], ["sab", "sabotages"], ["live", "live work"], ["prof", "profiles"], ["fs", "full screen"], ["save", "Class Data"]];
function moreLine() {
    const MORE_OPTS = SOLO ? ALL_OPTS.filter(([k]) => k !== "prof" && (k !== "save" || can("results"))).map(([k, t]) => [k, k === "save" ? "saved report" : t]) : ALL_OPTS;
    const isOn = ([k]) => (k === "goal" ? String(choice.goal) !== "0" : !!choice[k]), on = MORE_OPTS.filter(isOn).map((x) => x[1]), off = MORE_OPTS.filter((x) => !isOn(x)).map((x) => x[1]);
    const and = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]);
    const head = on.length + " of " + MORE_OPTS.length + " on";
    if (!off.length) return head;
    if (off.length <= 3) return head + " · " + and(off) + " off";
    return head + (on.length ? " · " + and(on.slice(0, 3)) + (on.length > 3 ? " and " + (on.length - 3) + " more" : "") : "");
}
function setupPanel(p) {
    if (SOLO) { choice.game = "vault"; if (!can("mode:" + choice.gm)) choice.gm = "vault"; } else gameSwitch(p);
    if (choice.game === "fact") { factPanel(p); return; }
    if (choice.game === "arena") { AL.arenaPanel(p); return; }
    if (choice.gm !== "vault" && MC.modeOf(choice.gm).k !== choice.gm) choice.gm = "vault";
    modePicker(p);
    if (choice.gm !== "vault") {
        const M = MC.modeOf(choice.gm), h2 = el("details", "vrhow"); h2.append(el("summary", null, "How it works"), el("p", null, M.about));
        hero(p, "setup", "Not open yet", { title: M.nm, sub: M.tag, main: h2 });
        if (setPicker(p)) setupRest(p);
        return;
    }
    const how = el("details", "vrhow"); how.append(el("summary", null, "How it works"), el("p", null, "Students play on their Chromebooks with a game code and their name. No sign-in. Right answers earn coins and hacks; a hack guesses a classmate's 3-digit vault code to take some of their coins. Each question has a pad to show their work, which you can see here and put on the board."));
    hero(p, "setup", "Not open yet", { title: "Vault Raid", sub: "Chromebooks, a code and a name. No sign-in.", main: how });
    if (!setPicker(p)) return;
    setupRest(p);
}
/** The five ways to play, as picture cards. The pick stays on this device. */
function modePicker(p) {
    const row = el("div", "mdpick"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Way to play");
    MC.MODES.forEach((m) => {
        const on = choice.gm === m.k, open = can("mode:" + m.k), b = btn("mdcard" + (on ? " on" : "") + (open ? "" : " locked"), null, () => { if (!open) return plusNote(m.nm); if (SOLO) note = ""; choice.gm = m.k; keepChoice(); panelSig = ""; drawLivePanel(true); }), im = el("img");
        im.src = "art/modes/card-" + m.k + ".webp"; im.alt = ""; im.width = 240; im.height = 150; b.setAttribute("aria-pressed", String(on)); b.append(im, el("b", null, m.nm), el("small", null, open ? m.kind : "Games Plus")); row.append(b);
    });
    p.append(row);
}
/** The question set dropdown (saved sets, this week's made sets, Question Maker links). False when there is no set to pick yet. Live Arena uses it too. */
function setPicker(p) {
    if (!SETS) { p.append(el("p", "gpnote", "Getting your question sets…")); return false; }
    wantBank();
    const ALL = allSets();
    if (!ALL.length) { p.append(el("p", "gpnote", "No question sets are saved yet.")); const a = el("a", "btn go gplink", "Make a question set"); a.href = SOLO ? "gamehome.html?new" : "maker.html?per=" + encodeURIComponent(A.S.period); p.append(a); return false; }
    // Nov 28: the pick is per period (remembered on this device) and the default prefers this period's class (js/vaultPick.js)
    const list = setsFor(ALL, A.S.period);
    if (choice.per !== A.S.period) { const first = choice.per === undefined && choice.set; choice.per = A.S.period; if (!first) choice.set = recallSet(A.S.period); }
    choice.set = pickSet(ALL, A.S.period, A.S.cls, choice.set);
    const madeFlag = (s) => (isMade(s.id) ? (MADE.find((x) => x.meta.id === s.id).upd ? "updated" : "new") : "");
    const sel = el("select"); list.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).forEach((s) => { const o = el("option", null, (s.title || "Review game") + " (" + (s.clues || 0) + ")" + (madeFlag(s) ? " · " + madeFlag(s) : "")); o.value = s.id; sel.append(o); }); // The last options open the Question Maker: edit the picked set, or start a new one.
    const per = "&per=" + encodeURIComponent(A.S.period), tools = el("optgroup"); tools.label = "Question Maker";
    const edit = el("option", null, "✎ Edit this set's questions"); edit.value = "__edit"; const make = el("option", null, "+ Make a new question set"); make.value = "__new";
    tools.append(edit, make); sel.append(tools);
    sel.value = choice.set; sel.onchange = () => {
        if (sel.value === "__edit") {
            const id = choice.set; sel.value = id;
            if (SOLO) { location.href = "gamehome.html?edit=" + encodeURIComponent(id); return; }
            if (isMade(id)) { sel.disabled = true; keepMade(id).then(() => { location.href = "maker.html?set=" + encodeURIComponent(id) + per; }, () => { sel.disabled = false; note = "Could not save that set. Try again."; panelSig = ""; drawLivePanel(true); }); return; }
            location.href = "maker.html?set=" + encodeURIComponent(id) + per; return;
        }
        if (sel.value === "__new") { if (SOLO) { location.href = "gamehome.html?new"; return; } location.href = "maker.html?" + per.slice(1); sel.value = choice.set; return; }
        choice.set = sel.value; keepSet(A.S.period, choice.set); sel.blur(); panelSig = ""; drawLivePanel(true);
    };
    const cur = list.find((s) => s.id === choice.set), nq = cur ? +cur.clues || 0 : 0;
    const when = cur && cur.at ? new Date(cur.at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
    p.append(sec("Question set"), selField(sel, cur ? cur.title || "Review game" : "Pick a question set", cur ? nq + (nq === 1 ? " question" : " questions") + (madeFlag(cur) ? " · " + madeFlag(cur) : when ? " · saved " + when : "") : "", "Question set"));
    return true;
}
/** Vault Raid's setup after the set: length, mode, options, Open the room. */
function setupRest(p) {
    const gm = choice.gm !== "vault" ? choice.gm : "", some = (...l) => p.append(...l.filter(Boolean));
    p.append(sec("Length"), chips(LENGTHS.map(([m, t]) => [m, m ? (m === choice.mins ? m + " min" : String(m)) : "No limit", t]), choice.mins, (v) => { choice.mins = v; }, "Game length"));
    some(sec("Mode"),
        !can("bank") ? null : gm ? check("Bronze / Silver / Gold", choice.mmed !== false, (v) => { choice.mmed = v; if (v) wantBank(); }, choice.mmed !== false ? "Before each question a student picks Bronze (on-ramp), Silver (on level) or Gold (stretch). Harder ones earn more in the game. Bank problems on the set's standards fill in the levels it is short of." : "Off: every student gets the set's questions in a mixed order.") :
        check("Bronze / Silver / Gold", choice.med, (v) => { choice.med = v; if (v) wantBank(); }, choice.med ? "Before each question a student picks Bronze (on-ramp, " + V.coinsFor(1) + " coins), Silver (on level, " + (V.coinsFor(1) + MED_EXTRA) + ") or Gold (stretch, " + (V.coinsFor(1) + 2 * MED_EXTRA) + "), plus the streak. A miss costs nothing. Bank problems on the set's standards fill in the levels it is short of." : "Each student picks their level per question"),
        gm ? null : check("Teams of 3-4", choice.teams, (v) => { choice.teams = v; }, choice.teams ? "Students are put in teams as they join, mixed by level. Tap a student's team to move them before you start. A team's score is its players' coins, and nobody can hack or sabotage a teammate." : "Mixed by level as they join"),
        gm === "grab" ? el("p", "gpnote", "Island Grab always plays in teams of 3 or 4, mixed by level as students join. In the waiting room you can move anyone.") : null);
    const more = el("details", "gpopts vpmore"), sm = el("summary"); sm.append(el("b", null, "⚙ More options"), el("small", null, moreLine())); more.append(sm);
    if (!SOLO) more.append(sec("Names"), seg([["roster", "Pick from my class list"], ["typed", "Type their name"]], choice.names, (v) => { choice.names = v; }, "vrnames", "Students"));
    if (!SOLO && choice.names === "roster") more.append(el("p", "gpnote", "Names show as first name and last initial (" + A.S.period + " period's list on the Rosters page)."));
    more.append(...[sec("During the game"),
        check("Show names on the board", choice.board, (v) => { choice.board = v; }),
        // Dec 15 (Eddie): full screen for student activities (js/fullGate.js)
        check("Students stay in full screen", choice.fs !== false, (v) => { choice.fs = v; }, "On: a student's Chromebook asks for full screen before they play, and covers the game if they leave it until they tap back in. You see who left and for how long in Players. A web page can't lock full screen, so holding Esc still gets out."),
        check("Students must show work before they can submit", choice.work, (v) => { choice.work = v; }, "On: the answer button waits until there is real work on their pad."),
        check("Slow down guessing", choice.slow, (v) => { choice.slow = v; }, "On: after 2 misses in a row, a student waits " + COOL_S + " seconds before the next answer."),
        check("Sound effects on student devices", choice.snd, (v) => { choice.snd = v; }, "On: short sounds for right answers, cracks and mystery boxes. Each student can still mute their own."),
        gm === "kraken" ? null : gm ? check("Catch-up boost", choice.comeback, (v) => { choice.comeback = v; }, gm === "grab" ? "On: after the first minute, the team with the least land earns 2 extra troops on every right answer." : "On: after the first minute, students in the bottom quarter earn half again on right answers. Only they see it, never the board.") : check("Catch-up boost", choice.comeback, (v) => { choice.comeback = v; }, "On: after the first minute, students in the bottom quarter earn half again on right answers. Only they see it, never the board."),
        check("Second chance after a miss", choice.retry, (v) => { choice.retry = v; }, gm ? "On: a wrong answer gets a hint and one more try. A fix after a real try earns the full amount, after a quick guess half. Only the first try counts in the report." : "On: a wrong answer gets a hint and one more try for half coins. Only the first try counts in the report."),
        check("Step-by-step help after a miss", choice.steps, (v) => { choice.steps = v; }, "On: when a question has steps, a miss shows step 1 in a small pop-up on the right of the student's screen (they can shrink it), and each wrong try shows the next one. Every step lowers the coins it's worth (60%, 40%, 25%). Quick guesses unlock nothing, students must read each step and add work before trying again, and steps never show the answer. Who used steps shows on your Remote only."),
        gm ? null : check("DJ Tickets", choice.dj, (v) => { choice.dj = v; }, "On: a student with a DJ Ticket (from a mystery box or your 🎧 button) or " + V.DJ_COST + " coins picks the game's song from 7 original tracks. Each song plays at least 2 minutes, and you can lock the music."),
        gm ? null : goalRow(choice.goal, (v) => { choice.goal = v; panelSig = ""; drawLivePanel(true); }, true),
        gm ? null : check("Sabotages", choice.sab, (v) => { choice.sab = v; }, "On: students spend coins to Fog, Jam, Tax or Spy on a classmate with at least as many coins (never someone behind them). Each one costs coins and recharges, a player who was just hit is safe for a minute, and none of them touch anyone's questions or work. You can turn it off during the game."),
        wallable() ? null : check("See their work live as they draw", choice.live, (v) => { choice.live = v; }, "Off: you see each student's work when they answer. On: it updates every few seconds, which uses more of the free daily allowance."),
        sec("After the game"),
        SOLO ? null : check("Add to student profiles", choice.prof, (v) => { choice.prof = v; }, "On: at Game over each roster student's XP, banked coins and topic locks are added to their profile (Students > Profiles). First name and last initial only, in your private account. Students never write to it."),
        !can("results") ? null : SOLO ? check("Save this game's report", choice.save, (v) => { choice.save = v; }, "Off by default. On: the names students typed, their scores and the missed questions are kept in your private account when the game ends. Ask for first names only.") :
        check("Save each student's result to Class Data", choice.save, (v) => { choice.save = v; }, "Off by default. Names, coins and right answers are kept in your private account. Leave off until the district says student data can be stored.")].filter(Boolean));
    p.append(more);
    const go = btn("btn go vrbig", busy === "open" ? "Opening…" : "Open the room", openRoom); go.disabled = !!busy; dock(p, go);
}
/** The waiting room: everyone who joined, as a grid of names. Tap a name for Remove (and Move team). */
function lobbyGrid(p) {
    const order = Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).sort((a, b) => a.nm.localeCompare(b.nm));
    if (!order.length) { p.append(el("p", "gpnote vrwaiting", "Waiting for the first student… Late students can still join after you start.")); return; }
    if (teamsOn()) {
        const tb = el("div", "vrteams"); teamScores().forEach((t) => tb.append(el("span", "vrteam", t.ic + " " + t.nm + " · " + t.ids.length + (t.ids.length === 1 ? " player" : " players")))); p.append(tb);
        p.append(el("p", "gpnote", H.tmHand ? "You moved someone, so new players join the smallest team." : "Teams mix by level as students join."), btn("btn ghost", "Mix the teams again", remixTeams));
    }
    const grid = el("div", "vrppl");
    order.forEach((x) => {
        const on = pmenu === x.id, chip = el("div", "gprow vrpp" + (x.code ? "" : " wait") + (on ? " on" : "")); chip.dataset.id = "pp" + x.id;
        const nb = btn("vrppn", null, () => { pmenu = on ? "" : x.id; pmSt = H.status; panelSig = ""; drawLivePanel(true); });
        nb.append(el("span", "vrav", V.avatar(x.av)[0]), el("span", "vrppnm", x.nm)); if (!x.code) nb.append(el("small", null, "joining…"));
        nb.setAttribute("aria-expanded", String(on)); nb.setAttribute("aria-label", x.nm + (x.code ? "" : ", still setting a vault code") + ". Tap for Remove");
        chip.append(nb);
        if (teamsOn()) { const tb = btn("gpok vrtmbtn", teamOf(x)[0], () => moveTeam(x.id)); tb.title = "Move " + x.nm + " to the next team (" + teamOf(x)[1] + " now)"; tb.setAttribute("aria-label", tb.title); chip.append(tb); }
        grid.append(chip);
        if (!on) return;
        const st = x.pu && V.starter(x.pu), m = el("div", "vrmenu vrppmenu"); m.dataset.id = "pm" + x.id;
        m.append(el("p", "vrmhead", x.nm + (st ? " · " + st[1] : "")));
        if (teamsOn()) m.append(btn("vrmi", teamOf(x)[0] + "  Move to the next team", () => moveTeam(x.id)));
        m.append(btn("vrmi red", "Remove and free the name", () => { pmenu = ""; removePlayer(x.id); }), btn("vrmi", "Cancel", () => { pmenu = ""; panelSig = ""; drawLivePanel(true); }));
        grid.append(m);
    });
    p.append(grid, el("p", "gpnote", "Tap a name to remove it" + (teamsOn() ? "; tap the team icon to move them" : "") + ". Remove frees the name for another device. Late students can still join."));
}
/** Students who need the teacher: 3 misses in a row (stuck), or working through the steps. Only on this Remote. */
function needsYou() {
    return Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).map((x) => {
        const tail = (x.lg || []).slice(-3), stuck = tail.length === 3 && tail.every((y) => !y.ok && !y.fx), steps = !!(x.sm && x.rt === x.qn);
        if (!stuck && !steps) return null;
        let why = "";
        if (steps) { const n = V.stepsFor(qOf(x, x.qn)).length; why = x.sp ? "On step " + x.sp + " of " + n : "Working before step 1"; }
        if (stuck) { const last = tail[2], q = last && last.i < H.qs.length ? " · last on Q" + (last.i + 1) : ""; why = "3 misses in a row" + q + (why ? " · " + why : ""); }
        return { x, why, stuck };
    }).filter(Boolean).sort((a, b) => b.stuck - a.stuck || a.x.nm.localeCompare(b.x.nm));
}
function needBox(p, need) {
    if (!need.length) return;
    const box = el("div", "vrneed"); box.append(el("p", "vrnh", "Needs you · " + need.length));
    need.forEach(({ x, why }) => {
        const r = el("div", "vrnr"), t = el("div", "vrnrx"); r.dataset.id = "nr" + x.id;
        t.append(el("b", null, x.nm), el("small", null, why));
        r.append(el("span", "vrav", V.avatar(x.av)[0]), t, btn("vrnrgo", "See work", () => { peek = x.id; tab = "work"; pmenu = ""; panelSig = ""; drawLivePanel(true); }));
        box.append(r);
    });
    p.append(box);
}
/** Live: one row per student (rank, name, coins, last answer, shout-out, and a ⋯ menu). Game over: the final standings. */
function playerRows(p, live, final) {
    const order = ranked(); if (!order.length) { p.append(el("p", "gpnote", "No one has joined.")); return; }
    if (teamsOn()) { const tb = el("div", "vrteams"); teamScores().forEach((t, i) => tb.append(el("span", "vrteam", (final ? (i + 1) + ". " : "") + t.ic + " " + t.nm + " · " + t.c + (mk() === "grab" ? " land points" : " coins")))); p.append(tb); }
    const box = el("div", "gprows vrrows");
    order.forEach((x, i) => {
        const on = live && pmenu === x.id, r = el("div", "gprow vrprow vrpr" + (on ? " on" : "")); r.dataset.id = "pr" + x.id;
        r.append(el("span", "vrrk", String(i + 1)), el("span", "vrav", V.avatar(x.av)[0]));
        const left = el("div", "vrpl"), bits = [x.c + " " + unitNm(), final ? x.r + " of " + x.n + " right" : x.r + "/" + x.n];
        if (x.cr) bits.push("🔓" + x.cr); if (teamsOn()) bits.unshift(teamOf(x)[0]); if (mk() && x.gs && live) { const b = MB.rowBit(mk(), x.gs); if (b) bits.push(b); }
        const info = el("small", "vrinfo", bits.join(" · ")); info.title = x.c + " " + unitNm() + " · " + x.r + " of " + x.n + " right" + (x.cr ? " · cracked " + x.cr : "");
        left.append(el("span", "gpname", x.nm), info); { const f = flagOf(x); if (f) left.append(flagChip(x, f)); const fc = fsChip(x); if (fc) left.append(fc); } r.append(left);
        if (final) r.append(el("b", "vrpct " + (x.n ? (x.r / x.n >= 0.8 ? "hi" : x.r / x.n >= 0.6 ? "mid" : "lo") : ""), x.n ? pctOf(x.r, x.n) + "%" : "–"));
        if (live) {
            if (x.la) { const la = btn("vrla vrlab " + (x.la.ok ? "ok" : "no"), (x.la.ok ? "✓ " : "✗ ") + (x.la.y || "(blank)"), () => openAnswers(x.la.qi, x.id)); la.title = "See the class's answers to this question"; la.setAttribute("aria-label", x.nm + "'s last answer, " + (x.la.y || "blank") + (x.la.ok ? ", right" : ", missed") + ". See the class's answers to this question"); r.append(la); }
            const so = btn("gpok vrshout", "★", () => shoutOut(x.id)); so.title = "Shout-out: give " + x.nm + " " + V.SHOUT_COINS + " " + unitNm(); so.setAttribute("aria-label", "Shout-out: give " + x.nm + " " + V.SHOUT_COINS + " coins"); r.append(so);
            const mo = btn("vrdots", "⋯", () => { pmenu = on ? "" : x.id; pmSt = H.status; panelSig = ""; drawLivePanel(true); }); mo.setAttribute("aria-expanded", String(on)); mo.setAttribute("aria-label", "More for " + x.nm + ": DJ Ticket, student view, work, call on, remove"); r.append(mo);
        }
        box.append(r);
        if (!on) return;
        const m = el("div", "vrmenu"), shown = H.show && H.show.id === x.id; m.dataset.id = "pm" + x.id;
        if (H.opts.dj !== false) m.append(btn("vrmi", "🎧  Give a DJ Ticket" + (x.dj ? " (has " + x.dj + ")" : ""), () => { pmenu = ""; giveDj(x.id); }));
        m.append(btn("vrmi", "👀  Student view: watch their screen", () => { pmenu = ""; panelSig = ""; drawLivePanel(true); openPeek("g", H.code, x.id, ranked()); }),
            btn("vrmi", "🔍  See their work", () => { peek = x.id; tab = "work"; pmenu = ""; panelSig = ""; drawLivePanel(true); }),
            btn("vrmi" + (shown ? " on" : ""), shown ? "📺  Take their work off the board" : "📺  Call on (their work on the board)", () => { pmenu = ""; showWork(shown ? "" : x.id, true); }),
            btn("vrmi red", "Remove and free the name", () => { pmenu = ""; removePlayer(x.id); }));
        box.append(m);
    });
    p.append(box);
    if (live) p.append(el("p", "gpnote", "Tap a student's answer to see the class's answers to that question and count a close one right. ★ is a shout-out: " + V.SHOUT_COINS + " " + unitNm() + " for great effort, shown on the board. ⋯ has " + (mk() ? "" : "a DJ Ticket, ") + "Student view (watch their screen, read only), their work, Call on and Remove (frees the name for another device)."));
}
/** A mode's Tools tab: its own game events, and the song. */
function modeTools(p) {
    p.append(sec("Game events", "on every screen"));
    const ev = el("div", "vrctl vrevents");
    MC.EVENTS[mk()].forEach(([k, ic, nm, sub]) => {
        if (k !== "lock") { ev.append(tileBtn("mdev", ic, nm, sub, () => modeEvent(k))); return; }
        const lk = tileBtn("vrlockbtn" + (lockOn() ? " on" : ""), ic, lockOn() ? nm + " on" : nm, lockOn() ? Math.ceil((H.lock - Date.now()) / 1000) + " s left" : sub, startLock); lk.id = "liveLockBtn"; lk.disabled = lockOn(); ev.append(lk);
    });
    p.append(ev, sec("Music"));
    const dj = el("div", "vrdjrow"), pick = songSelect(H.dj ? H.dj.k : "vault"); pick.setAttribute("aria-label", "Song"); dj.append(pick, btn("btn ghost", "Play it", () => teacherSong(pick.value))); p.append(dj);
}
/** Live: the Tools tab. Game events, the music, the Class Treasure and the rules, out of the way of the class list. */
function toolsPanel(p) {
    if (mk()) return modeTools(p);
    p.append(sec("Game events", "on every screen"));
    const ev = el("div", "vrctl vrevents"), lk = tileBtn("vrlockbtn" + (lockOn() ? " on" : ""), "🔒", lockOn() ? "Lockdown on" : "Lockdown", lockOn() ? Math.ceil((H.lock - Date.now()) / 1000) + " s left" : "No hacks or sabotage · 60 s", startLock);
    lk.id = "liveLockBtn"; lk.disabled = lockOn();
    ev.append(lk, tileBtn("vrkeybtn", "🗝", "Key drop", "Everyone gets a hack", keyDrop), tileBtn("vrboxbtn", "🎁", "Mystery drop", "Next right answer opens a box", mysteryDrop),
        tileBtn("vralarmbtn" + (resetArm ? " armed" : ""), "🚨", resetArm ? "Tap again to reset" : "Code reset", resetArm ? "Every vault code resets" : "Tap twice · new vault codes", () => { if (resetArm) { resetArm = 0; codeReset(); } else { resetArm = Date.now(); panelSig = ""; drawLivePanel(true); } }));
    p.append(ev);
    p.append(sec("Music"));
    const s = H.dj && V.song(H.dj.k) ? V.song(H.dj.k) : V.song("vault"), card = el("div", "vrsong"), tx = el("div", "vrsongx");
    tx.append(el("b", null, s[1]), el("small", null, H.dj && H.dj.nm ? "Picked by " + H.dj.nm : "Playing now" + (H.opts.dj !== false ? " · DJ Tickets on" : "")));
    card.append(el("span", "vrsongart", s[2]), tx); p.append(card);
    const dj = el("div", "vrdjrow"), pick = songSelect(H.dj ? H.dj.k : "vault");
    pick.setAttribute("aria-label", "Song"); dj.append(pick, btn("btn ghost", "Play it", () => teacherSong(pick.value))); p.append(dj);
    const g = V.classGoal(H.opts.goal, Object.keys(H.players).length), tr = +H.tr || 0;
    p.append(sec("Class Treasure", g ? (H.goalHit ? "Unlocked · " : "") + Math.min(tr, g) + " of " + g + " right answers" : "Off"));
    if (g) { const bar = el("div", "vrtbar"), f = el("i"); f.style.width = Math.min(100, 100 * tr / g) + "%"; bar.append(f); bar.setAttribute("role", "img"); bar.setAttribute("aria-label", Math.min(tr, g) + " of " + g + " right answers"); p.append(bar); }
    p.append(goalRow(H.opts.goal, setGoal));
    p.append(sec("Rules"),
        check("Sabotages", H.opts.sab !== false, setSab, "Fog, Jam, Tax or Spy on a player with at least as many coins. Off stops them right away."),
        check("DJ Tickets", H.opts.dj !== false, setDj, "A ticket (from a mystery box, or ⋯ on a student) or " + V.DJ_COST + " coins picks the song. Each plays at least 2 minutes."),
        check("Lock the music", !!H.opts.djlock, setDjLock, "Only you can change the song"));
}
function workGrid(p) {
    const order = ranked();
    if (canWall() && !H.opts.live) p.append(wallBtn(), el("p", "gpnote", "Below is each student's work from their last answer."));
    else if (!H.opts.live) p.append(el("p", "gpnote", "You see each student's work from their last answer."), btn("btn ghost", "See work live as they draw", () => setLive(true)));
    else p.append(el("p", "gpnote", "Work updates every few seconds while students draw."), btn("btn ghost", "Only update when they answer", () => setLive(false)));
    if (peek && P(peek)) {
        const x = P(peek), pad = padOf(peek), big = el("div", "vrpeek");
        big.append(el("b", null, x.nm));
        if (pad && pad.img) { const q = qOf(x, pad.iq); big.append(mathEl("p", "gpnote", q.q)); const im = el("img"); im.src = pad.img; im.alt = x.nm + "'s work"; big.append(im); } else big.append(el("p", "gpnote", "No work yet."));
        const row = el("div", "gpbtns"); row.append(btn("btn go", "Call on them (live on the board)", () => showWork(peek, true)), btn("btn ghost", "Show it without their name", () => showWork(peek, false)), btn("btn ghost", "Close", () => { peek = ""; panelSig = ""; drawLivePanel(true); }));
        big.append(row); p.append(big);
    }
    const grid = el("div", "vrgrid");
    order.forEach((x) => {
        const pad = padOf(x.id), b = btn("vrthumb" + (H.show && H.show.id === x.id ? " on" : ""), null, () => { peek = x.id; panelSig = ""; drawLivePanel(true); });
        if (pad && pad.img) { const im = el("img"); im.src = pad.img; im.alt = ""; b.append(im); } else b.append(el("span", "vrnone", "No work yet"));
        b.append(el("small", null, x.nm + (x.la ? (x.la.ok ? " ✓" : " ✗") : "")));
        grid.append(b);
    });
    p.append(grid);
}

/** The Answers tab: each question students answered, the most missed first. Open one for its answer groups. */
function answersPanel(p) {
    const list = answeredQs();
    if (!list.length) { p.append(el("p", "gpnote", "Answers show here as students send them.")); return; }
    p.append(el("p", "gpnote", "Every first try, by question. Open an answer to see who sent it and their work. Count it right gives them the points and the percent, and counts that answer for anyone who sends it later."));
    const box = el("div", "vransq");
    list.forEach((r) => {
        const q = H.qs[r.qi], on = aq === r.qi;
        const b = btn("vrqrow" + (on ? " on" : ""), null, () => { aq = on ? -1 : r.qi; agOpen = null; apeek = ""; panelSig = ""; drawLivePanel(true); });
        b.setAttribute("aria-expanded", String(on));
        const t = el("span", "vrqt"); t.append(V.mathText(clipQ(q.q, 110, true)));
        b.append(el("span", "vrqn", "Q" + (r.qi + 1)), t, el("span", "vrqc" + (r.miss ? " no" : " ok"), r.miss ? r.miss + " missed" : "All right"), el("small", "vrqof", r.ok + " of " + r.n + " right"));
        box.append(b);
        if (on) box.append(questionAnswers(r.qi));
    });
    p.append(box);
    if (H.pfSaved) p.append(el("p", "gpnote", "Student profiles were saved before, so counting an answer now changes the game and Class Data, not the profiles."));
}
/** One question's answers, grouped like live notes: tap a group for who sent it, tap a name for their work. */
function questionAnswers(qi) {
    const q = H.qs[qi], wrap = el("div", "vrqbody"), { es, gs } = answerGroupsFor(qi);
    wrap.append(mathEl("p", "vrqfull", q.q));
    const key = el("p", "vrqkey"); key.append(el("b", null, "Key "), V.mathText(String(q.a))); wrap.append(key);
    const max = Math.max(1, ...gs.map((g) => g.n)), box = el("div", "lngroups");
    gs.forEach((g) => {
        const gk = (g.ok ? "r:" : "m:") + (g.blank ? "" : g.y), isOpen = agOpen === gk, st = g.ok ? "ok" : "no", byYou = g.ok && g.ids.some((k) => { const e = es.find((x) => x.k === k); return e && e.x.ct; });
        const b = btn("lngrp " + st + (isOpen ? " on" : ""), null, () => { agOpen = isOpen ? null : gk; apeek = ""; panelSig = ""; drawLivePanel(true); });
        b.setAttribute("aria-expanded", String(isOpen));
        const label = el("span", "lngy"); if (g.blank) label.append("No answer"); else label.append(V.mathText(g.y)); if (byYou) label.append(el("small", "vrbyyou", " counted by you"));
        const bar = el("span", "lngbar"), fill = el("i"); fill.style.width = Math.round(g.n / max * 100) + "%"; bar.append(fill);
        b.append(el("span", "lngmk", g.ok ? "✓" : "✗"), label, bar, el("b", "lngn", String(g.n)));
        b.setAttribute("aria-label", (g.blank ? "No answer" : g.y) + ": " + g.n + (g.n === 1 ? " answer" : " answers") + (g.ok ? ", right" : ", missed"));
        box.append(b);
        if (!isOpen) return;
        const more = el("div", "lngmore"), names = el("div", "lnnames");
        g.ids.forEach((k) => { const e = es.find((x) => x.k === k), x = e && P(e.id); if (!x) return; names.append(btn("lnname" + (apeek === k ? " on" : ""), x.nm + (e.x.fx ? " · fixed it" : ""), () => { apeek = apeek === k ? "" : k; panelSig = ""; drawLivePanel(true); })); });
        more.append(names);
        const pe = es.find((x) => x.k === apeek && g.ids.includes(x.k));
        if (pe) more.append(workOf(pe, qi));
        if (!g.ok && !g.blank) {
            const r = el("div", "gpbtns"), plus = V.coinsFor(1) + medPlus(q);
            r.append(btn("gpok vrcount", "Count it right" + (g.n > 1 ? " for all " + g.n : ""), () => countGroup(qi, g.y)));
            more.append(r, el("small", "vrsub", "+1 right and " + plus + " " + unitNm() + " each" + (H.status === "play" && !mk() ? ", plus a hack" : "") + ". Anyone who sends " + g.y + " later gets it right too."));
        }
        box.append(more);
    });
    wrap.append(box);
    return wrap;
}
/** One student's work for one first try: the picture kept when they answered, or their pad if it is still on that question. */
function workOf(e, qi) {
    const x = P(e.id), big = el("div", "vrpeek vrawork");
    big.append(el("b", null, x.nm + ": " + (e.y || "(blank)")));
    let img = WK.get(H.code + "|" + e.id + "|" + qi) || "", late = false;
    if (!img) { const pad = padOf(e.id); if (pad && pad.img && x.ord && x.ord[pad.iq % x.ord.length] === qi) { img = pad.img; late = true; } }
    if (img) { const im = el("img"); im.src = img; im.alt = x.nm + "'s work"; big.append(im); if (late) big.append(el("small", "vrsub", "Their pad now. It may include a second try.")); }
    else big.append(el("p", "gpnote", "No picture of this work on this Remote. Work is kept here from the moment this Remote runs the game."));
    return big;
}

/* ---------- Fact Blitz on the Student Game screen ----------
   teacher/{uid}/games/fact holds the check on the board ({ id: "" } when none). The check is Fact Blitz's own
   (opened here or on the Fact Blitz page). The keeper (js/fluencyKeep.js) loads only when Fact Blitz is used. */
let FB = null, fbRev = 0, fbWatched = false, FK = null, FX = null, fkLoading = false, fbT = 0;
const fbDraft = { mode: "check", set: "", top: 12, secs: 0, all: false };
function fbWatch() {
    if (fbWatched || !A.signedIn() || A.mode() === "sub") return; fbWatched = true;
    if (isRemote() && choice.game === "fact") fkEnsure();
    A.store().watch("games/fact", (snap) => {
        if (snap.pending) return;
        const was = FB ? FB.id : "";
        FB = snap.exists && snap.data && snap.data.id ? snap.data : null;
        if (FB) { fkEnsure(); if (FB.id !== was && isRemote()) choice.game = "fact"; }
        fbRev++; panelSig = ""; A.redraw();
    }, () => {});
}
function fkEnsure() {
    if (FK || fkLoading) return; fkLoading = true;
    Promise.all([import("./fluencyKeep.js?v=9"), import("./factCore.js?v=1")]).then(([m, f]) => {
        FX = f; fkLoading = false;
        FK = m.createKeeper({ store: A.store(), rooms: A.store().rooms, periods: () => null, onChange: fbChanged, onErr: (msg) => { note = msg; fbChanged(); } });
        fbChanged();
    }, () => { fkLoading = false; note = "Couldn't load Fact Blitz. Check the connection, then pick it again."; fbChanged(); });
}
// students' runs change often while they play: redraw at most every few tenths of a second
function fbChanged() { if (fbT) return; fbT = setTimeout(() => { fbT = 0; fbRev++; panelSig = ""; A.redraw(); drawLivePanel(true); }, 300); }
function setGame(g) {
    choice.game = g; try { localStorage.setItem("anchorboard-live-game", g); } catch (e) { /* private window */ }
    if (g === "fact") fkEnsure();
    note = ""; panelSig = ""; drawLivePanel(true);
}
function gameSwitch(p) {
    p.append(seg([["vault", "🌊 " + MC.GAME_NAME], ["fact", "⚡ Fact Blitz"], ["arena", "🎮 Live Arena"]], choice.game, setGame, "vrgamesw", "Game"));
}
async function fbShow(x) {
    const doc = { id: x.id, code: x.code, title: x.title, mode: x.mode, set: x.set, top: x.top || 12, secs: x.secs, at: Date.now() };
    FB = doc; fbRev++; panelSig = ""; A.redraw();
    try { await A.store().save("games/fact", doc); } catch (e) { note = "Couldn't put it on the board (" + ((e && e.code) || "connection") + ")."; panelSig = ""; A.redraw(); }
}
function fbOff() { FB = null; fbRev++; panelSig = ""; A.store().save("games/fact", { id: "", at: Date.now() }).catch(() => {}); A.redraw(); }
async function fbOpen() {
    if (busy || !FK) return;
    const per = A.S.period, periods = fbDraft.all ? FK.periodsWithRoster() : FK.rosterOf(per).length ? [per] : [];
    if (!periods.length) { note = fbDraft.all ? "Add your class lists on the Rosters page first: students pick their name from them." : "There is no class list for " + per + " period. Add one on the Rosters page first: students pick their name from it."; panelSig = ""; drawLivePanel(true); return; }
    busy = "fact"; note = ""; panelSig = ""; drawLivePanel(true);
    try {
        const d = await FK.openCheck({ mode: fbDraft.mode, set: fbDraft.set, top: fbDraft.top, secs: fbDraft.secs, goal: +((FK.D.setup && FK.D.setup.goal) || FX.DEFAULTS.goal), tries: 1, counts: "first", periods, title: "" });
        await fbShow(d);
    } catch (e) { note = "Couldn't open it (" + ((e && e.code) || "connection") + ")."; }
    busy = ""; panelSig = ""; drawLivePanel(true);
}
async function fbClose(d) {
    if (busy) return; busy = "factclose"; panelSig = ""; drawLivePanel(true);
    try { await FK.setStatus(d, "closed"); fbOff(); } catch (e) { note = "Couldn't close it (" + ((e && e.code) || "connection") + "). Try again."; }
    busy = ""; panelSig = ""; drawLivePanel(true);
}
/** Joined / playing / done for the board's class (or the whole check when this class isn't in it). Counts only, never names. */
function fbCounts(d) {
    const rows = FK.rowsOf(d), mine = (d.periods || []).includes(A.S.period) ? rows.filter((r) => r.per === A.S.period) : rows;
    return { of: mine.length, in: mine.filter((r) => r.state !== "none").length, playing: mine.filter((r) => r.state === "playing").length, done: mine.filter((r) => r.state === "done" || r.state === "practiced").length };
}
const fbFacts = (x) => (FX ? FX.setName(x.set) : "Facts") + " · up to " + (x.top || 12) + " · " + (FX ? FX.fmtSecs(x.secs) : Math.round((x.secs || 0) / 60) + " min");
/** "Multiplication to 12 × 12 · 2 minutes" */
const fbLine = (x) => { const s = +x.secs || 0, t = s && s % 60 === 0 ? s / 60 + (s === 60 ? " minute" : " minutes") : FX ? FX.fmtSecs(s) : ""; return (FX ? FX.setName(x.set) : "Facts") + " to " + (x.top || 12) + " × " + (x.top || 12) + (t ? " · " + t : ""); };
/** The ring: joined of everyone, with done (blue) and playing (green) around it. Counts only. */
function fbRing(c) {
    const w = el("div", "vrfbst"), ring = el("div", "vrring"), d = c.of ? 100 * c.done / c.of : 0, pl = c.of ? 100 * c.playing / c.of : 0;
    const arc = (len, off, col) => '<circle cx="21" cy="21" r="15.915" fill="none" stroke="' + col + '" stroke-width="5" stroke-dasharray="' + len.toFixed(2) + " " + (100 - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"/>';
    ring.innerHTML = '<svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="15.915" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="5"/>' + (d ? arc(d, 0, "#6EA8FF") : "") + (pl ? arc(pl, d, "#3DDC84") : "") + "</svg>";
    const mid = el("b"); mid.append(document.createTextNode(c.in + "/" + c.of), el("small", null, "in")); ring.append(mid);
    ring.setAttribute("role", "img"); ring.setAttribute("aria-label", c.in + " of " + c.of + " in, " + c.playing + " playing, " + c.done + " done");
    const leg = el("div", "vrleg");
    [["pl", "Playing", c.playing], ["dn", "Done", c.done], ["no", "Not in yet", Math.max(0, c.of - c.in)]].forEach(([k, t, v]) => { const r = el("div"); r.append(el("i", "vrlk " + k), document.createTextNode(t), el("b", null, String(v))); leg.append(r); });
    w.append(ring, leg); return w;
}
/** Each student in the check, by score, with where they are (playing, done, not in yet) and any extra time. */
function fbRows(p, d) {
    const rows = FK.rowsOf(d), mineOnly = (d.periods || []).includes(A.S.period), mine = mineOnly ? rows.filter((r) => r.per === A.S.period) : rows;
    if (!mine.length) return;
    const live = (r) => (r.live ? FX.scoreRun(r.live).r : -1);
    const score = (r) => (r.sc ? r.sc.r : r.bestP ? r.bestP.r : live(r));
    const word = { playing: ["pl", "playing"], done: ["dn", "done"], left: ["no", "left early"], practiced: ["dn", "practiced"], joined: ["jn", "joined"], none: ["no", "not in yet"] };
    const order = mine.slice().sort((a, b) => score(b) - score(a) || (b.state === "playing") - (a.state === "playing") || a.nm.localeCompare(b.nm));
    p.append(sec("Students", "by score"));
    const box = el("div", "vrfbrows");
    order.forEach((r) => {
        const row = el("div", "vrfbr"), w = word[r.state] || ["no", r.state], xt = r.xt > 1 ? " · +" + FX.fmtSecs((+d.secs || 0) * (r.xt - 1)) : "";
        row.dataset.id = "fb" + r.key;
        row.append(el("b", null, r.nm + (mineOnly ? "" : " · " + r.per)), el("span", "vrst " + w[0], w[1] + xt), el("span", "vrsc", r.sc ? String(r.sc.r) : r.bestP ? String(r.bestP.r) : r.live ? String(live(r)) : "–"));
        if (xt) row.title = r.nm + " has extra time (" + r.xt + "×)";
        box.append(row);
    });
    p.append(box);
}
function factPanel(p) {
    fkEnsure();
    const on = FB && FK ? FK.def(FB.id) : null, x = on || FB, closed = !!(on && on.status !== "open");
    if (FB) hero(p, closed ? "factdone" : "fact", closed ? "Closed" : "On the board", { right: "Code " + FB.code, title: x.mode === "check" ? "Speed check" : "Practice", sub: fbLine(x) });
    else {
        const how = el("details", "vrhow"); how.append(el("summary", null, "How it works"), el("p", null, "Students go to " + location.host + "/join on their Chromebooks, type the code and pick their name. No sign-in. Each run is timed and stops on its own. Times tables check themselves as they type; integer and equation sets need ENTER. A Speed check's score goes to the Gradebook (Add scores) and Student Progress, and every run goes on the student's profile."));
        hero(p, "fact", "Not open yet", { title: "Fact Blitz", sub: "Timed math facts. A code and a name. No sign-in.", main: how });
    }
    if (!FK || !FK.D.index || !FK.D.rosters) { p.append(el("p", "gpnote", "Getting your Fact Blitz checks…")); return; }
    const page = el("a", "btn ghost gplink", "Scores, extra time and progress: Fact Blitz page"); page.href = "fluency.html";
    if (FB) {
        if (on && FK) { p.append(fbRing(fbCounts(on))); fbRows(p, on); }
        p.append(el("p", "gpnote", "Keep this Remote or the board open while students play. That's what sends each student their clock (with any extra time) and saves the scores."));
        p.append(btn("btn ghost", "Take it off the board", fbOff), page);
        if (on && on.status === "open") dock(p, btn("btn vrbig vrsoft", busy === "factclose" ? "Closing…" : "Close the check", () => fbClose(on)));
        return;
    }
    const open = FK.D.index.filter((y) => y.status === "open");
    if (open.length) {
        p.append(sec("Open checks"));
        const rows = el("div", "gprows");
        open.slice(0, 6).forEach((y) => { const r = el("div", "gprow vrfbrow"), t = el("div"); t.append(el("b", "gpname", y.title), el("small", "vrsub", (y.mode === "check" ? "Speed check" : "Practice") + " · code " + y.code + " · " + (y.periods || []).join(", "))); r.append(t, btn("btn go vrcall", "Show on board", () => fbShow(y))); rows.append(r); });
        p.append(rows);
    }
    if (!fbDraft.set) { const last = FK.D.index[0] || {}; fbDraft.set = last.set || FX.DEFAULTS.set; fbDraft.top = last.top || 12; }
    if (!fbDraft.secs) fbDraft.secs = fbDraft.mode === "check" ? 120 : 60;
    p.append(sec(open.length ? "Or open a new one" : "Kind"), seg([["check", "Speed check"], ["practice", "Practice"]], fbDraft.mode, (v) => { fbDraft.mode = v; fbDraft.secs = v === "check" ? 120 : 60; }, "vrkind", "Kind"),
        el("p", "gpnote", "A speed check counts for a grade (Gradebook and Student Progress); practice doesn't."));
    const fs = el("select"); FX.SETS.forEach((s) => { const o = el("option", null, s[1]); o.value = s[0]; fs.append(o); }); fs.value = fbDraft.set;
    fs.onchange = () => { fbDraft.set = fs.value; fs.blur(); panelSig = ""; drawLivePanel(true); };
    p.append(sec("Facts"), selField(fs, FX.setName(fbDraft.set), "", "Facts"),
        chips([[12, "Up to 12 × 12"], [10, "Up to 10 × 10"]], fbDraft.top, (v) => { fbDraft.top = +v; }, "Up to"),
        sec("Time"), chips(FX.TIMES.map((t) => [t, t / 60 + " min", t / 60 + (t === 60 ? " minute" : " minutes")]), fbDraft.secs, (v) => { fbDraft.secs = +v; }, "Time on the clock"),
        sec("Who"), chips([["one", A.S.period + " period"], ["all", "All my classes"]], fbDraft.all ? "all" : "one", (v) => { fbDraft.all = v === "all"; }, "Classes"));
    const xt = Object.keys((FK.D.setup && FK.D.setup.xt) || {}).length;
    p.append(el("p", "gpnote", (xt ? xt + (xt === 1 ? " student has" : " students have") + " extra time from the Fact Blitz page; it's used here too. " : "Extra time is set per student on the Fact Blitz page. ") + (fbDraft.mode === "check" ? "Goal: " + ((FK.D.setup && FK.D.setup.goal) || FX.DEFAULTS.goal) + " right a minute, 1 try." : "")));
    p.append(page);   // above the pinned button, so the button never covers it
    const go = btn("btn go vrbig", busy === "fact" ? "Opening…" : "Open it and show on the board", fbOpen); go.disabled = !!busy; dock(p, go);
}
/** The board: where to go, the code, a QR code and how many are in. No names. */
function drawFactStage(st) {
    const d = FK ? FK.def(FB.id) : null, x = d || FB, closed = d && d.status !== "open";
    st.append(A.header("Fact Blitz", x.title || "Fact Blitz"));
    const body = el("div", "gbody vr fbstage"), join = el("div", "vrjoin"), how = el("div", "vrhow");
    if (closed) {
        const box = el("div", "gdone"); box.append(el("p", "gwinlab", "Fact Blitz"), el("p", "gwin", "This check is closed."));
        if (FK) { const c = fbCounts(d); box.append(el("p", "vrclass", c.done + " of " + c.of + " finished")); }
        body.append(box); st.append(body); return;
    }
    how.append(el("p", "vrlab", "Go to"), el("p", "vrurl", location.host + "/join"), el("p", "vrlab", "Code"), el("p", "vrcode", FB.code.slice(0, 3) + " " + FB.code.slice(3)));
    const who = el("div", "vrwho"), head = el("div", "vrwhohead"), qr = el("div", "vrqr");
    qr.append(qrSvg(FB.code, location.origin + "/fact.html?c=" + FB.code), el("p", null, "Scan to join"));
    const c = d && FK ? fbCounts(d) : null;
    head.append(qr, el("p", "vrcount", c ? c.in + (c.in === 1 ? " student is in" : " students are in") : "Waiting for students"));
    who.append(head);
    if (c) { const bars = el("div", "fbstats"); [[c.playing, "playing now"], [c.done, "finished"]].forEach(([v, l]) => { const s = el("div"); s.append(el("b", null, String(v)), el("span", null, l)); bars.append(s); }); who.append(bars); }
    who.append(el("p", "fbkind", (x.mode === "check" ? "Speed check" : "Practice") + " · " + fbFacts(x)),
        el("p", "vrrule", "Pick your name and press Start. Type each answer. Integer and equation sets need ENTER after each one. Your clock stops on its own."));
    join.append(how, who); body.append(join); st.append(body);
}

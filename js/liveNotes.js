/* ==========================================
   Focal — Live notes: students follow the guided notes on their Chromebooks.
   The teacher teaches from paper guided notes as usual. Students keep a Chromebook open at
   /play (or the class link), tap their name, and see the same notes card as the board.
   At an anchor problem the teacher taps "Check in" on the Remote: every Chromebook switches
   to that problem with a work pad and an answer box. The Remote sees at once who has it,
   who doesn't, and who is stuck. The board only ever shows counts, never names.

   Where things live (same rooms as Vault Raid, see firestore.rules and js/liveRoom.js):
     rooms/{code}               kind "notes": status, the name list, the notes card on the board,
                                and the open check-in (question only, never the answer)
     rooms/{code}/p/{student}   one student's own entry: name pick, answer, work pad, "I'm stuck"
                                ("I'm stuck" rides in the k field: { n, to: "help", g: "1" or "0" })
     rooms/{code}/s/{student}   what the Remote sends that student only: their seat, "got it", their result
     teacher/{uid}/games/notes  the whole session (names, answers, results). Private to the teacher.
   Each period keeps the same room code from day to day, so a class link posted once keeps working.
   Closing live notes deletes the room and everything students sent. One thing is kept (Dec 22): who got each bellringer
   problem right, as a Class Data set for the period and day (js/bellScores.js), unless the teacher turns that off.

   Send to students (Eddie, 2026-11-24; the shared logic is js/pushCore.js). A check-in can carry a tool: any of the ten
   math tools opens on every Chromebook beside the problem, or on its own to explore (ci.ex, nothing to submit).
   Every sendable board panel has a Send button in its title bar (js/boardApp.js panelHead → sendPanel): a Find panel
   sends its problem with its key, a tool panel sends the tool. On the board, which can't referee, Send leaves a request
   in the shared board state (tools.lns) that the Remote running live notes picks up. The Remote groups the answers
   ("12 said 7, 5 said −7"), can put them on the board with no names, or two students' work side by side (no names),
   and after a check-in sends a fresh try, or Show Steps, to only the students who didn't get it
   (ci.to and stp.to: who it is for; each student's s doc says whether they are in it).
========================================== */
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import * as PC from "./pushCore.js?v=23";
import qrcode from "./vendor/qrcode.js?v=1";
import { openPeek } from "./peekOpen.js?v=1";   // Dec 14: Student view (watch one student's screen, read only)
import { search as bankSearch, courseFor, topicOf, COURSES } from "./findCore.js?v=2";
import * as FSC from "./fsCount.js?v=1";   // Dec 15: times out of full screen (teacher screens only)
import * as CM from "./classMapCore.js?v=2";   // Dec 16: the class map (Plane explorer / Number line zoom point check-ins)
import { classMapBox } from "./classMap.js?v=2";
import { liveEntry } from "./captureCore.js?v=2";   // Dec 21: a closed session leaves its check-ins as counts (STEM Evidence)
import * as BS from "./bellScores.js?v=1";   // Dec 22: bellringer scores go to Student Progress when live notes end

import { ico } from "./asgIcons.js?v=3";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(V.mathText(text)); return e; };
const clean = (o) => JSON.parse(JSON.stringify(o));

const PAGE = (() => { try { let id = sessionStorage.getItem("focal-notes-host"); if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("focal-notes-host", id); } return id; } catch (e) { return Math.random().toString(36).slice(2, 10); } })();
const LEFT_OPEN = 24 * 3600 * 1000;   // a room untouched this long is closed the next time the Remote opens
/* Dec 17 (Gemini audit): games/notes is saved when something changed (dirty), checked every 8 s as before, and otherwise
   only as a heartbeat every IDLE_BEAT so other Remotes can tell the host is still there (was: every 8 s, changed or not).
   HOST_STALE grew to match; a Remote that isn't hosting also checks it each tick, so it takes over within HOST_STALE of
   the host going quiet even when no new copy arrives (before, it waited for one). */
const IDLE_BEAT = 45000;
const HOST_STALE = 70000;
let dirty = false;
const SCREENS_ON = { notes: 1, bell: 1, blank: 1, fix: 1, slide: 1 };   // where the Live notes panel and the board's check-in ring appear

let A = null;      // lent by the board app: { S, store, rosters, redraw, mode, signedIn, frames, day }
let H = null, CODES = {}, loaded = false, rev = 0, hosting = false, unsubH = null, unsubP = null, watchingCode = "";
let PL = {};       // the latest entry from each student (rooms/{code}/p), Remote only
let wallOn = 0, SNAP = null;   // Dec 22: the live wall (when it was opened from this page), and the picture of a pad it put on the board
let note = "", busy = "", open = false, peek = "", panelSig = "", panelAt = 0, saveTimer = 0, lastSave = 0, nowSig = "", nowTimer = 0;
let padWatch = null, padFor = "", PAD = null, PADS = {}, endArm = 0;   // padWatch: the board's listeners on the pads it shows (PADS, by student)
const draft = { q: "", a: "", own: false, src: "", tool: "", al: [], id: "" };   // the check-in about to be sent (Remote only)
let gOpen = null, cmp = [], stpCache = {}, lnsDone = (() => { try { return +sessionStorage.getItem("focal-notes-lns") || 0; } catch (e) { return 0; } })();
const choice = { names: "roster", tell: "close", work: true, fs: true, bell: true };
try { if (localStorage.getItem("anchorboard-notes-fs") === "0") choice.fs = false; } catch (e) { /* private window */ }   // Dec 15: remembered on this device
try { if (localStorage.getItem("anchorboard-notes-bell") === "0") choice.bell = false; } catch (e) { /* private window */ }   // Dec 22: Save bellringer scores, the same way

export function mountNotes(api) { A = api; }
/** Redraw the Remote panel and the board's check-in layer in place (the whiteboard itself is not rebuilt, so ink is never interrupted). */
function redraw() { fillLayer(); A.redraw(); }
export const notesSig = () => rev + "#" + loaded + "#" + hosting + "#" + Object.keys(PADS).map((k) => (PADS[k] ? PADS[k].it : 0)).join(",");
const isRemote = () => A.mode() === "remote";
const running = () => !!(H && H.status === "open");
const joinUrl = () => location.host + "/play";
const classLink = (code) => location.origin + "/follow.html?code=" + code;

/* ---------- following the session ---------- */
export function syncNotes() {
    if (!A || !A.signedIn() || A.mode() === "sub") return;
    if (!unsubH) {
        unsubH = A.store().watch("games/notes", (snap) => {
            if (snap.pending) return;
            const d = snap.exists ? snap.data : null;
            CODES = (d && d.codes) || CODES;
            if (hosting && H && d && d.host === PAGE) return;   // this Remote runs it: its own copy is newest
            const was = hosting; H = d && d.v === 1 && d.status === "open" ? d : null; loaded = true;
            // A game nobody has touched for a day was left open by mistake: close it, which deletes the students' names and answers.
            if (isRemote() && H && !hosting && Date.now() - Math.max(+H.hb || 0, +H.at || 0) > LEFT_OPEN) { autoClose(); rev++; redraw(); return; }
            if (isRemote() && H && (!H.host || H.host === PAGE || Date.now() - (+H.hb || 0) > HOST_STALE)) takeHost();
            else if (was && H && H.host !== PAGE) { hosting = false; stopPlayers(); }
            if (!H) { hosting = false; stopPlayers(); }
            rev++; redraw();
        }, () => { loaded = true; rev++; redraw(); });
    }
    watchPad();
    if (isRemote() && !bellTried) { bellTried = true; saveBell(); }   // bellringer scores a failed save left on this device
    if (hosting) followBoard();
    fillLayer();   // the screen may have changed: the layer over other screens shows or hides
}
function takeHost() {
    hosting = true; H.host = PAGE; H.hb = Date.now(); saveSoon(true);
    if (watchingCode !== H.code) {
        stopPlayers(); watchingCode = H.code; PL = {};
        unsubP = A.store().rooms.watchAll("rooms/" + H.code + "/p", (docs, changed) => {
            if (!hosting || !H) return;
            docs.forEach((d) => { PL[d.id] = d.data; });
            Object.keys(PL).forEach((id) => { if (!docs.some((d) => d.id === id)) delete PL[id]; });
            const sends = new Set();
            changed.forEach((id) => { if (PL[id]) handle(id, PL[id], sends); });
            flush(sends);
        }, (e) => { note = "Can't hear the students' devices right now (" + ((e && e.code) || "connection") + "). Trying again…"; panelSig = ""; drawNotesPanel(true); });
    }
}
function stopPlayers() { if (wallOn) shutWall(); if (unsubP) { unsubP(); unsubP = null; } watchingCode = ""; PL = {}; }
function saveSoon(now) {
    if (!hosting || !H) return;
    clearTimeout(saveTimer);
    const go = () => { H.hb = Date.now(); lastSave = Date.now(); dirty = false; A.store().save("games/notes", clean(Object.assign({}, H, { codes: CODES }))).catch((e) => { dirty = true; note = "Could not save live notes (" + ((e && e.code) || "connection") + ")."; panelSig = ""; }); };
    if (now) go(); else saveTimer = setTimeout(go, Math.max(0, 1000 - (Date.now() - lastSave)));
}
function changed(now) { rev++; dirty = true; saveSoon(now); redraw(); }

/* ---------- what the board is showing, for the students' screens ---------- */
/** The notes card (or bellringer problem) on the board right now, as plain text. */
function boardCard() {
    const S = A.S;
    if (S.period !== H.per) return null;
    // Dec 2: a slide made from the plan for a bellringer problem or a notes step counts as that problem (js/planLink.js).
    const lk = S.screen === "deck" && A.deckLink ? A.deckLink() : null;
    if (lk && lk.kind === "notes") {
        const fr = A.frames(), f = fr[lk.i]; if (!f) return null;
        const q = f.blanks ? String(f.q).replace(/\[([^\]]+)\]/g, "_____") : f.q;
        return withBlanks({ src: "n" + lk.i, k: f.kind, q: String(q || "").slice(0, 600), l: f.open ? f.lines.slice(0, 12).map((x) => String(x.m || "").slice(0, 200)) : [], a: "", ans: keyOf(f), bid: f.bid || "" }, f, false);
    }
    if (lk && lk.kind === "slide" && lk.sc) {   // a problem slide that plays as the whiteboard with its own words
        const sc = lk.sc;
        return { src: "s" + lk.id, k: sc.sub ? sc.title + " · " + sc.sub : sc.title, q: String(sc.q || "").slice(0, 600), l: [], a: "", ans: sc.a || "", bid: "", t: sc.title };
    }
    if (lk && lk.kind === "bell") {
        const d = A.day(), p = ((d && d.problems) || [])[lk.i]; if (!p) return null;
        return { src: "b" + lk.i, k: "Bellringer · Problem " + (lk.i + 1), q: String(p.q || "").slice(0, 600), l: [], a: "", ans: String(p.a || ""), bid: p.bankId || "" };
    }
    if (S.screen === "notes") {
        const fr = A.frames(); if (!fr.length) return null;
        const i = Math.min(S.note, fr.length - 1), f = fr[i], shown = f.open ? f.lines.length : Math.min(S.step, f.lines.length);
        const q = f.blanks ? (S.show ? String(f.q).replace(/\[([^\]]+)\]/g, "$1") : String(f.q).replace(/\[([^\]]+)\]/g, "_____")) : f.q;
        return withBlanks({ src: "n" + i, k: f.kind, q: String(q || "").slice(0, 600), l: f.lines.slice(0, shown).map((x) => String(x.m || "").slice(0, 200)), a: S.show && f.ans && !f.blanks ? String(f.ans).slice(0, 200) : "", ans: keyOf(f), bid: f.bid || "" }, f, S.show);
    }
    if (S.screen === "bell") {
        const d = A.day(), ps = (d && d.problems) || [], p = ps[Math.min(S.prob, ps.length - 1)]; if (!p) return null;
        return { src: "b" + S.prob, k: "Bellringer · Problem " + (Math.min(S.prob, ps.length - 1) + 1), q: String(p.q || "").slice(0, 600), l: [], a: S.show ? String(p.a || "").slice(0, 200) : "", ans: String(p.a || ""), bid: p.bankId || "" };
    }
    return null;
}
/* ---------- Fill in the blanks (Eddie, 2026-12-03: "Yes" to students typing the missing word on the notes card) ----------
   A notes card with [blanks] (the Vocabulary cards from the plan) shows typing boxes on every Chromebook. Students tap Check:
   each box turns right or not, and right ones stay. The words stay on this Remote: the room only says how many blanks there
   are, until the board shows the words. A near miss in spelling counts, with the right spelling shown. */
const MAXB = 8;
/** The card's blanks, for the students (f: which card, how many, shown yet) and for checking here (w: the words). */
function withBlanks(c, f, shown) {
    if (!f.blanks) return c;
    const w = [...String(f.q || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim()).slice(0, MAXB);
    if (!w.length) return c;
    c.f = { id: c.src, n: w.length, sh: shown ? 1 : 0 }; c.w = w; return c;
}
/** What the room shows of a card: never the words of its blanks. */
const nowOf = (c) => (c ? Object.assign({ k: c.k, q: c.q, l: c.l, a: c.a }, c.f ? { f: c.f } : {}) : null);
const nowSigOf = (c) => JSON.stringify(c ? [c.k, c.q, c.l, c.a, c.f || 0] : null);
const fillNorm = (t) => String(t || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9.\/'-]+/g, " ").trim().replace(/^(a|an|the) /, "");
function editDist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    let prev = Array.from({ length: b.length + 1 }, (x, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
    }
    return prev[b.length];
}
/** One blank: 1 right, 2 right but spelled a little off, 0 not right, -1 left empty. */
export function fillMark(typed, word) {
    const t = fillNorm(typed), w = fillNorm(word);
    if (!t) return -1;
    if (t === w || V.sameAnswer(typed, word)) return 1;
    const lim = w.length >= 9 ? 2 : w.length >= 5 ? 1 : 0;
    return lim && !/\d/.test(w) && editDist(t, w) <= lim ? 2 : 0;
}
/* ---------- Today's problems (Eddie, 2026-12-02: "push any problem from the guided notes to their screens. like bellringer
   problems, examples, exit tickets, and they can submit their answer, I get a percent of who got it wrong and right") ----------
   Every problem in the day's plan, one tap each: bellringer problems, warm-ups, examples, "your turn", practice and each
   exit ticket problem on its own, with its key when the plan has one. Works on any screen, slides included. No database reads. */
function dayProblems() {
    const d = A.day && A.day(); if (!d) return [];
    const out = [], strip = (t) => String(t || "").replace(/\[\[[\s\S]*?\]\]/g, " ").replace(/\s{2,}/g, " ").trim();
    const add = (g, k, q, a, bid) => { q = strip(q); if (q) out.push({ g, k, q: q.slice(0, 600), a: String(a || "").slice(0, 200), id: String(bid || "").slice(0, 40) }); };
    ((d.problems) || []).forEach((p, i) => add("Bellringer", "Bellringer " + (i + 1), p.q, p.a, p.bankId));
    (A.frames() || []).forEach((f) => { if (isProblemFrame(f)) add("Guided notes", f.kind, f.q, keyOf(f), f.bid); });
    ((d.notes && d.notes.exit) || []).forEach((p, i, a) => add("Exit ticket", "Exit ticket " + (i + 1) + " of " + a.length, p.q, p.a, p.bankId));
    return out;
}
let dayOpen = true;
function dayList(p) {
    const list = dayProblems(); if (!list.length) return;
    const box = el("details", "lnbank lnday"); box.open = dayOpen; box.ontoggle = () => { dayOpen = box.open; };
    box.append(el("summary", null, "Today's problems (" + list.length + ")"));
    box.append(el("p", "gpnote", "Tap one to send it to every Chromebook." + (list.some((x) => !x.a) ? " With no key, you mark from their work." : "")));
    const l = el("div", "lnbankl");
    let g = "";
    list.forEach((x) => {
        if (x.g !== g) { g = x.g; l.append(el("p", "lnbankh", g)); }
        const b = btn("lnbankrow", null, () => { if (startCheck({ q: x.q, a: x.a, al: [], id: x.id, snt: 1 })) toast("Sent to every Chromebook."); });
        const top = el("span", "lnbanktop"); top.append(el("b", null, x.k), el("span", null, x.a ? "Key: " + x.a : "No key"), el("span", "lnlvl", "Send ›"));
        const qd = el("span", "lnbankrq"); qd.append(V.mathText(x.q));
        b.append(top, qd); l.append(b);
    });
    box.append(l); p.append(box);
}
/** The answer key for a notes frame: its answer, or the last line of a worked example when that line is short. */
function keyOf(f) {
    if (f.blanks || f.open) return "";
    if (f.ans && f.ans !== "fill") return String(f.ans);
    const last = f.lines.length ? String(f.lines[f.lines.length - 1].m || "") : "";
    return last && last.length <= 30 && /\d/.test(last) ? last : "";
}
/** Copy the board's card to the room, so students can follow along. Only when it changes. */
function followBoard() {
    if (!hosting || !running()) return;
    const c = boardCard(), sig = nowSigOf(c);
    autoSoon(c);
    if (sig === nowSig) return;
    nowSig = sig; clearTimeout(nowTimer);
    nowTimer = setTimeout(() => {
        if (!running()) return; H.now = nowOf(c); dirty = true;
        /* Dec 7: a problem Send on Next is about to send goes out with its check-in in one write. Sent alone first, students saw the notes card, then the check-in popped over it a second later. */
        if (autoTimer && autoFor && c && autoFor === lessonKey() + "|" + c.src) { nowHeld = true; return; }
        // Back on a fill-in card: students who already typed in it get their boxes back.
        const done = c && c.f && H.fl && H.fl[c.f.id];
        if (done) { const s = new Set(["room"]); Object.keys(done).forEach((id) => { if (P(id)) s.add(id); }); flush(s); }
        else A.store().rooms.save("rooms/" + H.code, roomDoc()).catch(() => {});
    }, 350);
}

/* ---------- Send on Next (Eddie, 2026-12-02: "have it just go to the next problem when I hit next on my Promethean board or
   my Chromebook on the Remote") ----------
   While live notes run, landing on a problem (a bellringer problem, or a Guided Notes warm-up, example, your turn or practice
   problem, on its own screen or on a slide made from the plan) sends it to every Chromebook as a check-in, with its key.
   Each problem goes once per lesson: Back to one already sent does not send it again (Today's problems resends it).
   A tool the students have open stays beside the problem. Off with the switch in the Live notes panel (H.auto = 0). */
let autoTimer = 0, autoFor = "", nowHeld = false;
const lessonKey = () => [A.S.week, A.S.cls, A.S.day].join("|");
function isProblemFrame(f) { return !!(f && !f.open && !f.blanks && f.q && !/^(The big idea|Key idea|Learning targets|Where it's used|Vocabulary)/.test(f.kind) && /^(Warm-up|Example|Your turn|Practice)|\d+$/.test(f.kind)); }
function problemOf(c) {
    if (!c || !c.q) return false;
    if (c.src[0] === "b") return true;
    if (c.src[0] === "s") return !/^(Learning targets|Where it's used|Vocabulary|The big idea|Key idea|Exit ticket|Show Steps|Weekly Agenda)/i.test(c.t || c.k || "");
    const f = (A.frames() || [])[+c.src.slice(1)];
    return isProblemFrame(f);
}
function autoSoon(c) {
    const key = c && problemOf(c) ? lessonKey() + "|" + c.src : "";
    if (key === autoFor) return;
    autoFor = key; clearTimeout(autoTimer); autoTimer = 0; nowHeld = false;
    if (!key || H.auto === 0 || (H.asent || []).includes(key)) return;
    // A short wait, so tapping Next quickly past a problem doesn't send it.
    autoTimer = setTimeout(() => {
        autoTimer = 0; const held = nowHeld; nowHeld = false;
        const skip = () => { if (held && hosting && running()) A.store().rooms.save("rooms/" + H.code, roomDoc()).catch(() => {}); };   /* not sent after all: the held card still goes */
        if (!hosting || !running() || H.auto === 0 || autoFor !== key || (H.asent || []).includes(key)) return skip();
        const now = boardCard(); if (!now || lessonKey() + "|" + now.src !== key) return skip();
        H.asent = (H.asent || []).concat([key]).slice(-120);
        startCheck({ q: now.q, a: now.ans || "", al: [], id: now.bid || "", keep: 1 });   // keep: the board stays as the teacher has it
        panelSig = ""; rev++; redraw();
    }, 1200);
}

/* ---------- the referee ---------- */
const P = (id) => H.players[id];
const roster = () => Object.keys(H.players).map((id) => Object.assign({ id }, H.players[id])).sort((a, b) => a.nm.localeCompare(b.nm));
function handle(id, d, sends) {
    let p = P(id);
    if (!p) {
        if (d.ni == null && !d.nm) return;
        let nm = "", ni = -1;
        if (H.mode === "roster") {
            ni = Math.floor(+d.ni); nm = H.names[ni] || "";
            const holder = Object.keys(H.players).find((k) => H.players[k].ni === ni);
            if (!nm || holder) { sendErr(id, nm ? "That name is taken. Pick yours, or ask your teacher to free it." : "Pick your name from the list."); return; }
        } else {
            nm = V.cleanTyped(d.nm); if (!nm) { sendErr(id, "Type your first name and last initial."); return; }
            const used = new Set(Object.values(H.players).map((x) => x.nm.toLowerCase())); let k = 2; const base = nm;
            while (used.has(nm.toLowerCase())) nm = base + " " + k++;
        }
        p = H.players[id] = { nm, ni, sa: 0, sk: 0, sn: 0, at: Date.now() };
        if (ni >= 0) H.taken = (H.taken || []).concat([ni]);
        sends.add("room");
    }
    // Dec 15: times this student left full screen (js/fullGate.js). The Remote's panel only.
    if (typeof d.fs === "string" && d.fs !== p.fs && FSC.parse(d.fs)) { p.fs = d.fs; panelSig = ""; }
    if (H.lad && H.lad.open && !H.lad.res[id]) { ladJoin(id); sends.add("room"); }
    const ci = H.ci;
    // An answer to the open check-in. A newer answer replaces an older one while it is open.
    const a = d.a;
    if (a && (+a.n || 0) > p.sa) {
        p.sa = +a.n;
        if (ci && ci.open && !ci.ex && +a.q === ci.n && inCi(ci, id) && !(ci.work && !d.img)) {
            const y = CK.readText(a.t, ci.ch);   // Dec 7: a long tapped choice comes as "@c<n>" (js/choiceKey.js)
            const prev = ci.res[id] || {};
            const ok = judge(ci, y);
            const f = prev.f != null ? prev.f : ci.tell === "now" && !prev.none && prev.ok != null ? (prev.ok ? 1 : 0) : null;   // Dec 22: they saw right or not yet, then changed it: the first result is the one that counts (js/bellScores.js)
            ci.res[id] = { y, ok: prev.set ? prev.ok : ok, set: prev.set || 0, at: Date.now(), help: prev.help || 0, s: prev.s || 0 };
            if (f != null) ci.res[id].f = f;
            if (ci.res[id].ok && ci.res[id].help) ci.res[id].help = 0;
        } else {
            /* Dec 22: an answer for a check-in that just closed. w "uf" is work the student hadn't submitted when the class
               moved on (js/follow.js handIn): kept beside the check-in as not finished, never counted as sent, right or
               wrong, until the teacher marks it. Without w, their Submit crossed with the close: it counts as usual. */
            const old = H.past.find((x) => x.n === +a.q && !x.open), was = old && old.res[id];
            if (old && !old.ex && inCi(old, id) && !(was && !was.none)) {
                const y = CK.readText(a.t, old.ch), img = !!d.img && +d.iq === old.n;
                if (a.w === "uf") { if (y || img) old.res[id] = { y: "", ok: null, set: 0, at: Date.now(), help: 0, none: 1, uf: 1, uy: y }; }
                else if (!old.work || img) old.res[id] = { y, ok: judge(old, y), set: 0, at: Date.now(), help: 0, s: 0 };
                panelSig = "";
            }
        }
    }
    // "I'm stuck" on or off.
    const k = d.k;
    if (k && k.to === "help" && (+k.n || 0) > p.sk) {
        p.sk = +k.n;
        if (ci && ci.open && !ci.ex && inCi(ci, id)) { const r = ci.res[id] || (ci.res[id] = { y: "", ok: null, set: 0, at: 0, help: 0, none: 1 }); r.help = k.g === "1" ? Date.now() : 0; }
    }
    // Quick vote: how sure they are of their pick (3 sure, 2 kind of, 1 guessing). Rides on the same field as "I'm stuck".
    if (k && k.to === "sure" && (+k.n || 0) > p.sk) {
        p.sk = +k.n;
        const r = ci && ci.open && ci.vote && inCi(ci, id) ? ci.res[id] : null;
        if (r && !r.none) r.s = Math.max(1, Math.min(3, Math.round(+k.g) || 0));
    }
    // Fill in the blanks: g is the card, then one word per blank. Only the card on the board, before its words show.
    if (k && k.to === "fill" && (+k.n || 0) > p.sk && Array.isArray(k.g)) {
        p.sk = +k.n;
        const c = boardCard(), src = String(k.g[0] || "");
        if (c && c.f && c.f.id === src && !c.f.sh) {
            const fl = H.fl || (H.fl = {}), all = fl[src] || (fl[src] = {}), e = all[id] || {};
            const t = c.w.map((w, i) => (e.ok && e.ok[i] > 0 ? e.t[i] : String(k.g[i + 1] == null ? "" : k.g[i + 1]).slice(0, 40)));
            const ok = c.w.map((w, i) => (e.ok && e.ok[i] > 0 ? e.ok[i] : fillMark(t[i], w)));
            const right = ok.every((o) => o > 0);
            all[id] = { t, ok, sp: c.w.map((w, i) => (ok[i] === 2 ? w : "")), n: (e.n || 0) + 1, f: e.n ? e.f : right ? 1 : 0, at: Date.now() };
        }
    }
    // The own-pace ladder: g is the ladder, the student's problem number, then their answer. Only the problem they are on counts.
    if (k && k.to === "lad" && (+k.n || 0) > p.sk && Array.isArray(k.g)) {
        p.sk = +k.n;
        const L = H.lad, r = L && L.open && +k.g[0] === L.n ? L.res[id] : null;
        if (r && +k.g[1] === r.k && r.cur) ladAnswer(r, String(k.g[2] == null ? "" : k.g[2]).trim().slice(0, 80));
    }
    sends.add(id);
}
/** Right, not yet, or null (no key). A number line point (Dec 16): right within one small tick of the number, or an answer the teacher counted. */
const judge = (ci, y) => (ci.vote && ci.ak >= 0 ? ci.ch.indexOf(y) === ci.ak : ci.nz ? CM.nzNear(ci.nz, y) || ci.al.includes(y) : ci.a ? V.sameAnswer(y, ci.a, ci.al, ci.acc, ci.wr) : null);
/** What a check-in is called on the Remote and the board. */
const ciName = (ci) => ci.wb ? (ci.again ? "Whiteboard again" : "Whiteboard") : (ci.again ? "Try again · " : "Check-in ") + ci.n;
/** The kind of a check-in or an Up next problem: 0 a problem to solve, 1 a quick vote on the answer, 2 a vote on the next line. */
const kindOf = (c) => (c && c.ws ? 2 : c && c.vote ? 1 : 0);
const inCi = (ci, id) => !ci || !Array.isArray(ci.to) || ci.to.includes(id);
function sendErr(id, msg) { A.store().rooms.save("rooms/" + H.code + "/s/" + id, { n: Date.now(), err: msg }).catch(() => {}); }
/** What one student's device is allowed to see: their seat, whether the teacher has their answer, and their result once shown. */
function view(id) {
    const p = P(id), ci = H.ci, r = ci && ci.res[id];
    p.sn = (p.sn || 0) + 1;
    const out = { n: p.sn, nm: p.nm, got: ci && r && !r.none ? { q: ci.n, y: r.y } : null, help: !!(ci && ci.open && r && r.help), fb: null,
        cin: ci && ci.open && inCi(ci, id) ? ci.n : 0, st: H.stp && (!Array.isArray(H.stp.to) || H.stp.to.includes(id)) ? H.stp.n : 0 };
    const L = H.lad, lr = L && L.open && L.res[id];
    if (lr) out.ld = { n: L.n, k: lr.k, q: lr.cur ? lr.cur.q : "", f: lr.cur ? V.answerKind(lr.cur.a) : "", lv: lr.cur ? lr.cur.lv : lr.lv, right: lr.right, tries: lr.tries, top: lr.top || 0, fb: lr.fb || null };
    const f = H.now && H.now.f, e = f && H.fl && H.fl[f.id] && H.fl[f.id][id];
    if (e) out.fl = { id: f.id, t: e.t, ok: e.ok, sp: e.sp, n: e.n };
    if (ci && r && !r.none && ((ci.tell === "now" && !ci.vote) || !ci.open)) out.fb = { q: ci.n, ok: r.ok, y: r.y, a: r.ok === false ? ci.a : "", wb: ci.wb ? 1 : 0 };
    return out;
}
function flush(sends) {
    if (!sends.size) return;
    const list = [];
    if (sends.has("room")) list.push({ path: "rooms/" + H.code, data: roomDoc() });
    sends.forEach((id) => { if (id !== "room" && P(id)) list.push({ path: "rooms/" + H.code + "/s/" + id, data: view(id) }); });
    A.store().rooms.many(list).catch((e) => { note = "Could not reach the students' devices (" + ((e && e.code) || "connection") + ")."; panelSig = ""; });
    changed(false);
}
const everyone = () => { const s = new Set(Object.keys(H.players)); s.add("room"); return s; };
function roomDoc() {
    const c0 = H.ci && H.ci.open ? H.ci : null;
    const ci = c0 ? { n: c0.n, q: c0.q, work: !!c0.work, tool: c0.tool || "", ts: c0.ts || "", ex: c0.ex ? 1 : 0, wb: c0.wb ? 1 : 0, tg: Array.isArray(c0.to) ? 1 : 0 } : null;
    if (ci && !c0.vote && !c0.wb && c0.a) ci.f = V.answerKind(c0.a);   // Dec 22: which answer boxes fit (a fraction, one box per number …), never the answer
    if (ci && c0.vote && Array.isArray(c0.ch)) ci.ch = c0.ch;   // a quick vote: the choices to tap (the key stays here)
    if (ci && ci.ch && Array.isArray(c0.ws)) ci.ws = c0.ws;      // "what's the next line?": the work so far (never the move)
    if (ci && c0.cm) ci.cm = c0.cm;                               // a point check-in: the Chromebooks open the blank copy with Send my point
    const stp = H.stp ? { n: H.stp.n, q: H.stp.q, w: H.stp.w || null, h: H.stp.h || [] } : null;
    // status "play" is what the room rules let students write to, as in Vault Raid.
    return { owner: A.store().rooms.uid(), kind: "notes", status: "play", title: H.title, per: H.per, mode: H.mode, names: H.mode === "roster" ? H.names : [], taken: H.taken || [],
        fs: H.fs !== false, sid: H.at || 0, wall: wallOn, now: H.now || null, ci, stp, lad: H.lad && H.lad.open ? { n: H.lad.n, std: H.lad.std, t: H.lad.t } : null, at: Date.now() };
}

/* ---------- teacher moves ---------- */
async function openRoom() {
    if (busy) return;
    busy = "open"; note = ""; panelSig = ""; drawNotesPanel(true);
    const per = A.S.period;
    try {
        const list = (A.rosters()[per] || []).filter(Boolean), names = choice.names === "roster" ? V.shortNames(list) : [];
        if (choice.names === "roster" && !names.length) throw new Error("There is no class list for " + per + " period. Add one on the Rosters page, or let students type a name.");
        // Each period keeps its code, so the class link works every day. A code someone else holds gets replaced.
        let code = "";
        const keep = CODES[per];
        if (V.validRoomCode(keep)) {
            try {
                const cur = await A.store().rooms.get("rooms/" + keep);
                if (!cur) code = keep;
                else if (cur.owner === A.store().rooms.uid() && cur.kind === "notes") { await A.store().rooms.clear("rooms/" + keep + "/s"); await A.store().rooms.clear("rooms/" + keep + "/p"); code = keep; }
            } catch (e) { /* someone else's room: pick a new code */ }
        }
        for (let i = 0; i < 6 && !code; i++) { const c = V.newRoomCode(); try { if (!(await A.store().rooms.get("rooms/" + c))) code = c; } catch (e) { /* taken */ } }
        if (!code) throw new Error("Could not find a free code. Try again.");
        CODES = Object.assign({}, CODES, { [per]: code });
        const d = A.day(), l = A.lesson();
        H = { v: 1, code, status: "open", per, title: (d && d.notes && d.notes.title) || (d && d.title) || (l && l.cls) || "Today's notes", mode: choice.names, names, taken: [],
            tell: choice.tell, work: choice.work, fs: choice.fs !== false, players: {}, ci: null, past: [], now: null, show: null, board: "", host: PAGE, hb: Date.now(), at: Date.now() };
        nowSig = ""; const c = boardCard(); H.now = nowOf(c); nowSig = nowSigOf(c);
        await A.store().rooms.save("rooms/" + code, roomDoc());
        hosting = true; loaded = true; await A.store().save("games/notes", clean(Object.assign({}, H, { codes: CODES }))); takeHost();
    } catch (e) { note = (e && e.message && !e.code ? e.message : "Could not start live notes (" + ((e && e.code) || "connection") + ")."); H = null; hosting = false; }
    busy = ""; panelSig = ""; rev++; redraw();
}
/** Dec 21 (STEM Evidence): before a session's names and answers are deleted, its check-ins are saved as counts in
    teacher/{uid}/evidence/{day}. Never waited for: a save that fails can't keep the session from closing. */
function keepCounts() {
    try {
        const e = A.calera ? liveEntry(H, counts) : null; if (!e) return; const R = A.store().rooms;
        R.save("teacher/" + R.uid() + "/evidence/" + e.day, clean({ day: e.day, v: 1, ev: { [e.id]: e.entry } }), true).catch(() => {});
    } catch (x) { /* the session still closes */ }
}
/* ---------- Bellringer scores (Dec 22, Eddie: yes to saving them, so My Path has some history) ----------
   Before the room is deleted, who got each bellringer problem right is read out of the session (js/bellScores.js), kept on
   this device, and saved to Class Data on its own time: closing never waits for the database. What a failed save leaves on
   the device is tried again at the next close and the next time the Remote opens. Signing out clears it (js/auth.js). */
let bellTried = false, bellMem = null, bellJob = Promise.resolve();   // bellMem: only while this device can't store them
const bellKey = () => "anchor-bell:" + A.store().rooms.uid();
function bellKept() { if (bellMem) return bellMem; try { return JSON.parse(localStorage.getItem(bellKey()) || "[]"); } catch (e) { return []; } }
function keepBell(list) { try { if (list.length) localStorage.setItem(bellKey(), JSON.stringify(list)); else localStorage.removeItem(bellKey()); bellMem = null; } catch (e) { bellMem = list.length ? list : null; } return !bellMem; }
const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
/** The period's class list, asked for when a session is closed before the Remote has it (one left open since another day). */
async function classList(per) {
    let l = A.rosters()[per]; const R = A.store().rooms;
    if (!(l || []).length) try { const d = await within(R.get("teacher/" + R.uid() + "/rosters/all"), 4000); l = d && d.periods && d.periods[per]; } catch (e) { /* tapped names still stand */ }
    return (l || []).filter(Boolean);
}
async function takeBell(h) {
    try {
        if (choice.bell === false || !(h.past || []).concat(h.ci || []).some((c) => c.bl)) return;
        const list = await classList(h.per), out = BS.bellSets(h, list, V.shortNames(list)); if (!out.sets.length) return;
        const safe = keepBell(BS.addKept(bellKept(), out.sets)), job = saveBell(out);
        if (!safe) await within(job, 5000);   // nowhere to keep them on this device: give the save a moment first
    } catch (x) { toast("Couldn't read the bellringer scores, so they weren't saved."); }
}
/** Save what is waiting on this device. out: what this close added, for the line that says how it went. */
function saveBell(out) {
    return bellJob = bellJob.then(async () => {
        const sets = A.store().rooms ? bellKept() : []; if (!sets.length) return;
        const R = A.store().rooms;
        try {
            await Promise.race([BS.putSets((path, fn) => R.tx("teacher/" + R.uid() + "/" + path, fn), sets), new Promise((r, no) => setTimeout(() => no({ code: "no answer" }), 20000))]);   // a late save is harmless: saving again gives the same set
            keepBell(bellKept().filter((x) => !sets.some((s) => s.id === x.id && s.at === x.at)));
            const s = out && out.sets[out.sets.length - 1], many = (n, w) => n + " " + w + (n === 1 ? "" : "s");
            if (s) toast("Bellringer scores saved: " + many(s.items.length, "problem") + ", " + many(s.rows.length, "student") + "." + (out.lost ? " " + many(out.lost, "name") + " didn't match your class list." : ""));
        } catch (e) { if (out) toast(bellMem ? "Couldn't save the bellringer scores (" + ((e && e.code) || "connection") + ")." : "Bellringer scores didn't save yet. This device keeps them and tries again when the Remote opens."); }
    });
}
async function closeRoom() {
    if (!H || busy) return; busy = "close"; panelSig = ""; drawNotesPanel(true);
    const code = H.code; keepCounts(); await takeBell(H);   // read out before anything is deleted
    try {
        stopPlayers(); if (H.snap) await A.store().rooms.del("teacher/" + A.store().rooms.uid() + "/games/notesShow");
        await A.store().rooms.clear("rooms/" + code + "/s"); await A.store().rooms.clear("rooms/" + code + "/p"); await A.store().rooms.del("rooms/" + code);
        await A.store().save("games/notes", { v: 1, status: "none", codes: CODES, at: Date.now() });
        H = null; hosting = false; note = ""; peek = ""; endArm = 0; tab = "";
    } catch (e) { note = "Could not close live notes (" + ((e && e.code) || "connection") + "). Try again."; if (H) takeHost(); }
    busy = ""; panelSig = ""; rev++; redraw();
}
let autoClosing = false;
async function autoClose() {
    if (autoClosing || !H) return; autoClosing = true;
    const since = new Date(Math.max(+H.hb || 0, +H.at || 0) || Date.now()).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    await closeRoom(); autoClosing = false;
    if (!H) { note = "A student game left open since " + since + " was closed. Its names and answers are deleted."; panelSig = ""; rev++; redraw(); }
}
/** Start a check-in. o (optional) overrides the draft: { q, a, al, id, tool, ts, to, again, wb }.
    A problem makes an ordinary check-in; a tool with no problem opens that tool on every Chromebook to explore.
    A problem sent while students have a tool open keeps the tool beside it.
    wb (Eddie, 2026-12-02: "push a whiteboard to their screen even if a problem hasn't been pushed yet"): a blank whiteboard,
    a check-in with no problem. Every Chromebook gets the work pad; students draw and send it like any check-in's work. */
function startCheck(o) {
    o = o && typeof o === "object" && !o.type ? o : {};   // (a click event is not options)
    if (!H || !running()) return false;
    const wb = !!o.wb;
    const q = wb ? "" : String(o.q != null ? o.q : draft.q || "").trim();
    let tool = PC.isTool(o.tool) ? o.tool : !wb && PC.isTool(draft.tool) ? draft.tool : "", ts = o.ts != null ? o.ts : tool && A.S.tools ? PC.toolStart(tool, A.S.tools) : "";
    if (!tool && (q || wb) && H.ci && H.ci.open && H.ci.ex && H.ci.tool) { tool = H.ci.tool; ts = H.ci.ts || ""; }   // students keep the tool they have open
    if (!q && !tool && !wb) { note = "Type the problem first."; panelSig = ""; drawNotesPanel(true); return false; }
    if (H.ci && H.ci.open) closeCheck(true);
    if (H.lad && H.lad.open) endLadder(true);
    const n = Math.max(H.past.length ? H.past[H.past.length - 1].n : 0, H.ci ? H.ci.n : 0, +H.cn || 0) + 1; H.cn = n;
    const fromDraft = o.q == null && !wb;
    const a = String(o.a != null ? o.a : fromDraft ? draft.a || "" : "").trim().slice(0, 200);
    const al = (Array.isArray(o.al) ? o.al : fromDraft ? draft.al || [] : []).slice(0, 8);
    // A quick vote (Dec 3): 2 to 5 choices to tap, no work pad, and the board shows the votes live with no names.
    const ch = !wb && q && Array.isArray(o.ch) && o.ch.length >= 2 ? o.ch.slice(0, 5).map((c) => String(c).slice(0, 80)) : null;
    // A point check-in (Dec 16, Plane explorer Phase 4): Plane explorer or Number line zoom in Find it, sent with a blank
    // copy. No work pad, and each student's result waits until it closes, so the class map shows first tries.
    const cm = !wb && !ch && q && (o.cm === "pt" || o.cm === "nz") && (o.cm === "pt" ? tool === "plane" : tool === "nlz") ? o.cm : "";
    H.ci = { n, q: q.slice(0, 600), a, al, id: String(o.id != null ? o.id : fromDraft ? draft.id || "" : "").slice(0, 40), src: fromDraft ? draft.src : "", open: true, work: q && !ch && !cm ? H.work : false, tell: cm ? "close" : H.tell,
        t0: Date.now(), t1: 0, res: {}, tool, ts: ts || "", ex: q || wb ? 0 : 1, wb: wb ? 1 : 0, to: Array.isArray(o.to) ? o.to.slice(0, 60) : null, again: +o.again || 0, snt: o.snt ? 1 : 0 };
    if (ch) Object.assign(H.ci, { vote: 1, ch, ak: ch.indexOf(a) });
    const bl = q && !ch ? o.bl || BS.bellOf(A.day && A.day(), q, H.ci.id) : null; if (bl) H.ci.bl = bl;   // Dec 22: one of today's bellringer problems, with its standard
    if (cm) { H.ci.cm = cm; if (cm === "nz" && o.nz && typeof o.nz === "object") H.ci.nz = { t: String(o.nz.t || "").slice(0, 12), m: Math.round(+o.nz.m) || 0 }; }
    // "What's the next line?" (Dec 3): a vote on a worked problem stopped partway. ws is the work so far (students see it),
    // mv and wy the move that comes next and why (the board shows the move once the right line is shown).
    if (ch && Array.isArray(o.ws) && o.ws.length) Object.assign(H.ci, { ws: o.ws.slice(0, 8).map((x) => String(x).slice(0, 80)), mv: String(o.mv || "").slice(0, 80), wy: String(o.wy || "").slice(0, 200) });
    H.stp = null; H.board = ch ? "groups" : "ring"; if (ch) H.gk = false; H.show = null; H.cmp = null; peek = ""; note = ""; gOpen = null; cmp = [];
    // Checking in on the board's own problem: hide its answer and worked steps until the check-in is done.
    const card = boardCard();
    if (q && card && !o.keep && (fromDraft ? !draft.own && card.src === draft.src : card.q === q) && A.push && (A.S.show || (A.S.screen === "notes" && A.S.step > 0))) { A.S.show = false; if (A.S.screen === "notes") A.S.step = 0; A.push(); }
    if (fromDraft) { draft.own = false; draft.tool = ""; draft.al = []; draft.id = ""; bankUI.picked = ""; if (bankNode) paintBank(); }
    open = true; tab = "now"; flush(everyone()); saveSoon(true);
    if (H.ci.id && H.ci.a) attachAnswers(H.ci);
    return true;
}
/* Dec 1: a check-in on a standards-bank problem (a Find panel's Send, or a site-built notes card) checks against that problem's
   accepted answers (data/stdbank/accepted.js: every right way to write it, an exact match) and never counts one of its wrong
   choices as right. Only when the check-in's answer is still the bank's answer (the teacher may have typed another).
   These stay in the teacher's session; the room students read never holds answers. */
let acceptedP = null;
async function attachAnswers(ci) {
    try {
        acceptedP = acceptedP || import("../data/stdbank/accepted.js?v=1").then((m) => m.default, () => ({}));
        const [acc, items] = await Promise.all([acceptedP, import("./walkBank.js?v=16").then((m) => m.loadWalkItems())]);
        const item = items.find((x) => x.id === ci.id); if (!item || !H || H.ci !== ci || ci.vote) return;   // a vote is judged by its choice
        if (String(item.a).trim() !== String(ci.a).trim() && !V.sameAnswer(item.a, ci.a)) return;
        ci.acc = (acc[item.id] || []).slice(0, 40);
        ci.wr = (item.choices || []).filter((c) => c !== item.a && !/^[A-E]$/.test(String(c).trim())).slice(0, 6);
        let changed = false;   // answers that came in before the lists did
        Object.values(ci.res).forEach((r) => { if (!r.set && !r.none && r.y) { const ok = V.sameAnswer(r.y, ci.a, ci.al, ci.acc, ci.wr); if (ok !== r.ok) { r.ok = ok; changed = true; } } });
        if (changed) { flush(everyone()); saveSoon(true); }
        panelSig = ""; rev++; redraw();
    } catch (e) { /* the plain checker still works */ }
}
/** Add a tool to the check-in that is open (a calculator for the problem students are on), or take it away (""). */
function setTool(k) {
    const ci = H && H.ci; if (!ci || !ci.open) return;
    if (!k && ci.ex) { closeCheck(false); return; }
    ci.tool = PC.isTool(k) ? k : ""; ci.ts = ci.tool ? PC.toolStart(ci.tool, A.S.tools) : "";
    flush(new Set(["room"])); saveSoon(true);
}
function closeCheck(quiet) {
    const ci = H && H.ci; if (!ci || !ci.open) return;
    ci.open = false; ci.t1 = Date.now(); endArm = 0;
    if (!ci.ex) H.past = H.past.filter((x) => x.n !== ci.n).concat([ci]).filter((x, i, l) => x.bl || i >= l.length - 30);   // the last 30, and every bellringer (scored when live notes end)
    if (!ci.ex && !ci.wb && !stpCache[ci.n]) stepsFor(ci);   // get Show Steps ready for the follow-up
    if (ci.ex) { H.ci = H.past.length ? H.past[H.past.length - 1] : null; if (H.board === "ring" && !H.ci) H.board = ""; }
    if (!quiet) flush(everyone()); saveSoon(true);
}
/** Try again: the same problem, sent only to the students who didn't get it. */
function tryAgain(ci) {
    const ids = PC.notYet(ci, Object.keys(H.players)); if (!ids.length) return;
    startCheck({ q: ci.q, a: ci.a, al: ci.al, id: ci.id, tool: ci.tool, ts: ci.ts, to: ids, again: ci.n, snt: ci.snt, wb: ci.wb, cm: ci.cm, nz: ci.nz, bl: ci.bl });
}
/* ---------- Show Steps for the students who didn't get it ---------- */
/** The worked example for a check-in (js/walk.js, as the board's Show Steps builds it), or the bank's hint lines. Cached by check-in. */
function stepsFor(ci) {
    if (stpCache[ci.n]) return stpCache[ci.n];
    const n = ci.n;
    stpCache[n] = (async () => {
        let item = null, w = null;
        try {
            const wb = await import("./walkBank.js?v=16");
            if (ci.id) { const items = await wb.loadWalkItems(); item = items.find((x) => x.id === ci.id) || null; }
            if (item) { w = wb.walkOf(item); if (w && w.ok && A.walkEdits) w = wb.withEdits(w, A.walkEdits(item.id)); }
            if (!(w && w.ok) && ci.a) { const wk = await import("./walk.js?v=14"); w = wk.walkFor({ id: "ln" + n, q: ci.q, a: ci.a, std: item ? item.std : "" }); }
        } catch (e) { w = null; }
        const out = { w: PC.slimWalk(w), h: PC.hintLines(item), done: true };
        stpCache[n] = out; panelSig = ""; if (open) drawNotesPanel(true);
        return out;
    })();
    return stpCache[n];
}
function sendSteps(ci, all) {
    const s = stpCache[ci.n]; if (!s || !s.done || (!s.w && !s.h.length)) return;
    const ids = all ? null : PC.notYet(ci, Object.keys(H.players)); if (ids && !ids.length) return;
    H.stp = { n: ci.n, q: ci.q, w: s.w, h: s.h, to: ids, all: all ? 1 : 0, at: Date.now() };
    flush(everyone()); saveSoon(true);
}
function stopSteps() { if (!H.stp) return; H.stp = null; flush(everyone()); saveSoon(true); }

/* ---------- Send to students from a board panel ---------- */
const isFindKey = (k) => /^find\d?$/.test(k);
/** Can panel k be sent? Tools always; a Find panel once it shows a problem. */
export function canSend(k, T) { return PC.isTool(k) || (isFindKey(k) && !!(((T || {}).find || {})[k] || {}).id); }
/** What panel k sends, read from the shared board state: { q, a, al, id } or { tool, ts }. */
async function payloadOf(k) {
    const T = A.S.tools;
    // Plane explorer or Number line zoom in Find it, with a point showing: that point as a check-in (the class map)
    const pt = k === "plane" || k === "nlz" ? CM.sendOf(k, T && T.mt && T.mt[k]) : null; if (pt) return pt;
    if (PC.isTool(k)) return { tool: k, ts: PC.toolStart(k, T) };
    if (isFindKey(k)) { const f = (T.find || {})[k]; const it = f && f.id && A.findItem ? await A.findItem(f.id) : null; return PC.fromFind(it); }
    return null;
}
let toastT = 0;
/** A short line on this screen (the board or the Remote), over the panels. */
function toast(msg) {
    let t = document.getElementById("lnToast");
    if (!t) { t = el("div", "lntoast"); t.id = "lnToast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3600);
}
/** The Send button on a board panel's title bar. The Remote running live notes sends at once (starting live notes for
    this period first if none is open); any other screen leaves a request for it in the shared board state. */
export async function sendPanel(k) {
    if (!A || !A.signedIn() || A.mode() === "sub") return;
    const o = await payloadOf(k);
    if (!o) { toast(isFindKey(k) ? "Pick a problem in this panel first." : "This panel can't be sent."); return; }
    if (isRemote() && (!H || hosting)) { await doSend(o, k); return; }
    if (H && running()) {
        A.S.tools.lns = { k, at: Date.now() }; if (A.push) A.push();
        toast("Sending " + (o.cm ? "\u201c" + o.q + "\u201d" : o.tool && !o.q ? PC.TOOL_NAMES[o.tool] : "the problem") + " to students…");
        return;
    }
    toast("Start Live notes on your Remote first, then tap Send again.");
}
async function doSend(o, k) {
    if (!H || !running()) {
        if (!isRemote()) return;
        await openRoom(); if (!H || !hosting) return;
    }
    if (H.per !== A.S.period) { note = "Live notes are open for " + H.per + " period. Switch to it, or close it and start " + A.S.period + "."; open = true; panelSig = ""; drawNotesPanel(true); toast(note); return; }
    const name = o.tool ? PC.TOOL_NAMES[o.tool] : "";
    if (o.tool && !o.q && H.ci && H.ci.open && !H.ci.ex) { setTool(o.tool); toast(name + " added beside check-in " + H.ci.n + "."); }
    else if (startCheck(Object.assign({ snt: 1 }, o))) toast(o.cm ? "\u201c" + o.q + "\u201d sent to every Chromebook." : o.q ? "Problem sent to every Chromebook." : name + " sent to every Chromebook.");
    open = true; panelSig = ""; drawNotesPanel(true);
    if (k) { const ob = document.getElementById("notesOpen"); if (ob) ob.setAttribute("aria-expanded", "true"); }
}
/** On the Remote that runs live notes: a Send tapped on the board. */
function pickUpRequest() {
    const rq = A.S.tools && A.S.tools.lns;
    if (!rq || !rq.k || !(+rq.at > lnsDone)) return;
    lnsDone = +rq.at; try { sessionStorage.setItem("focal-notes-lns", String(lnsDone)); } catch (e) { /* fine */ }
    if (Date.now() - rq.at > 120000) return;   // an old tap, from before this Remote opened
    payloadOf(rq.k).then((o) => { if (o) doSend(o, rq.k); });
}
function mark(id, ok) {
    const ci = H.ci; if (!ci) return;
    const r = ci.res[id]; if (r && r.uf) { r.y = r.uy || ""; delete r.none; delete r.uf; delete r.uy; }   // the teacher marked unfinished work: it counts now
    if (!r || r.none) return;
    r.ok = ok; r.set = 1; if (ok) r.help = 0;
    if (ok && r.y && ci.a && !ci.al.includes(r.y)) {   // "Count it" also counts the same answer from everyone else
        ci.al = ci.al.concat([r.y]).slice(-8);
        Object.keys(ci.res).forEach((k) => { const x = ci.res[k]; if (!x.set && !x.none && x.y && V.sameAnswer(x.y, r.y)) x.ok = true; });
    }
    if (!ci.open) H.past = H.past.map((x) => (x.n === ci.n ? ci : x));
    flush(new Set(Object.keys(ci.res)));
}
/** Mark everyone in an answer group right or not yet. Right also counts that answer from anyone who sends it later. */
function markGroup(g, ok) {
    const ci = H.ci; if (!ci) return;
    g.ids.forEach((id) => { const r = ci.res[id]; if (r && !r.none) { r.ok = ok; r.set = 1; if (ok) r.help = 0; } });
    if (ok && g.y && !ci.al.includes(g.y)) ci.al = ci.al.concat([g.y]).slice(-8);
    if (!ci.open) H.past = H.past.map((x) => (x.n === ci.n ? ci : x));
    flush(new Set(g.ids));
}
function removePlayer(id) {
    const p = P(id); if (!p) return;
    delete H.players[id]; if (p.ni >= 0) H.taken = (H.taken || []).filter((i) => i !== p.ni);
    if (H.ci) delete H.ci.res[id]; if (H.show && H.show.id === id) H.show = null; if (peek === id) peek = ""; cmp = cmp.filter((x) => x !== id); if (H.cmp && H.cmp.includes(id)) { H.cmp = null; if (H.board === "compare") H.board = "ring"; }
    const room = "rooms/" + H.code;
    A.store().rooms.many([{ path: room + "/s/" + id, del: true }, { path: room + "/p/" + id, del: true }, { path: room, data: roomDoc() }]).catch(() => {});
    changed(true);
}
/* ---------- the live wall (Eddie, 2026-12-22: step 2 of the live wall, Live notes and the bellringer) ----------
   Every student's whiteboard on one screen while they write (js/workWall.js, the same wall as a test's), before they
   submit. It opens on the Remote that runs live notes, over the whole page. rooms/{code}.wall tells the Chromebooks to send
   their pen lines, and they stop when it closes. One pad can go on the board as it looked when it was tapped: a picture in
   teacher/{uid}/games/notesShow, never a name, so what a student writes next doesn't show up there on its own. */
async function liveWall() {
    if (!H || !hosting) return;
    const code = H.code, W = await import("./workWall.js?v=2").catch(() => null);
    if (!W) { toast("The live wall didn't load. Check the Wi-Fi."); return; }
    if (!H || !hosting || H.code !== code) return;
    shutWall = () => W.closeWall();
    const lad = () => (H && H.lad && H.lad.open ? H.lad : null);
    W.openWall({
        code, uid: A.store().rooms.uid(), period: H.per, doneWord: "sent", orders: { class: "Class order", quiet: "Stuck and quiet first" }, math: V.mathText,
        title: () => { const L = lad(), ci = H && H.ci; return L ? "Ladder · " + L.std : ci ? ciName(ci) + (ci.open ? "" : " (closed)") + (ci.q ? ": " + V.mathText(ci.q).textContent : "") : "Live notes"; },
        hint(on) { wallOn = on ? Date.now() : 0; return H && hosting && busy !== "close" ? A.store().rooms.save("rooms/" + code, roomDoc()) : Promise.resolve(); },
        rows: () => (H ? roster() : []).sort((a, b) => (a.ni < 0) - (b.ni < 0) || a.ni - b.ni).map((x) => wallRow(x, lad(), H.ci)),
        names: () => (H && H.mode === "roster" ? H.names : []),
        spot: () => ({ k: -1, label: "" }),
        detail(k, r) {
            const box = document.createDocumentFragment(); if (!r) return box;
            if (r.q) box.append(mathEl("p", "wwQ", r.q));
            const y = el("p", "wwA" + (r.ok === true ? " ok" : r.ok === false ? " no" : "")); if (r.y) { y.append((r.ok === true ? "✓ " : r.ok === false ? "✗ " : "") + "Answered "); y.append(V.mathText(r.y)); } else y.append(r.none); box.append(y);
            if (r.a) { const kq = el("p", "wwKey", "Key: "); kq.append(V.mathText(r.a)); box.append(kq); }
            return box;
        },
        board: {
            on: (id) => (H && H.board === "work" && H.show && H.show.snap && H.show.id === id ? H.show.sig : ""),
            async show(id, img, sig) { if (!H || !hosting || !P(id)) return; const at = Date.now(); await A.store().save("games/notesShow", { id, img, at }); if (!H || !P(id)) return; SNAP = { img, at }; H.snap = 1; H.board = "work"; H.show = { id, nm: false, snap: at, sig }; H.cmp = null; changed(true); },
            off: () => setBoard("ring", null),
        },
    });
}
let shutWall = () => {};
/** One student on the wall: what they should be working on, what they sent, and what their tile says. */
function wallRow(x, L, ci) {
    const id = x.id, base = { key: id, nm: x.nm, ni: x.ni, ids: [id], few: "", did: "", sig: "", k: "", wait: "Not open yet" };
    if (L) {
        const r = L.res[id], c = r && r.cur; if (!r) return Object.assign(base, { flag: ["none", "On the notes"] });
        const lv = LEVEL_NAMES[r.lv] || "";
        return Object.assign(base, { k: "L" + L.n + ":" + r.k, few: lv + " · " + r.right + " right", did: lv + " · " + r.right + " right", sig: [r.k, r.right, r.tries, r.lv].join(), flag: r.miss >= 2 && r.lv === 1 ? ["help", "Needs you"] : null,
            r: { q: c ? c.q : "", a: c ? c.a : "", none: r.tries ? "One miss on this one" : "No answer yet" } });
    }
    if (!ci) return Object.assign(base, { flag: ["none", "On the notes"] });
    const r = ci.res[id], has = !!r && !r.none, pd = padOf(id), img = pd && +pd.iq === ci.n ? pd.img : "", inn = inCi(ci, id), drawn = !ci.vote && !ci.cm && !ci.ex;
    const flag = !inn || ci.ex ? ["none", inn && ci.open ? "Using the tool" : "On the notes"] : r && r.help && ci.open ? ["help", "Stuck"] : has ? ["done", ci.vote ? "Voted" : "Sent"]
        : !ci.open ? ["none", r && r.uf ? "Not finished" : "Didn't send"] : drawn ? null : ["none", ci.vote ? "Voting" : "On the grid"];
    return Object.assign(base, { k: drawn && inn ? "c" + ci.n : "", img, at: has ? +r.at || 0 : 0, flag, few: has ? (r.ok === true ? "✓ " : r.ok === false ? "✗ " : "") + (r.y || "Work only") : "", ok: has && r.ok === true ? "ok" : has && r.ok === false ? "no" : "", did: inn ? "" : "Not in this one",
        sig: r ? [r.at, r.ok, r.y, r.help ? 1 : 0].join() : "", r: { q: inn && !ci.wb ? ci.q : "", a: ci.a, y: has ? r.y : "", ok: has ? r.ok : null, none: has ? "Sent work, no answer" : r && r.uy ? "Not finished: " + r.uy : ci.open ? "Not sent yet" : "Didn't send" } });
}
function wallBtn() { const b = btn("btn ghost lnwallb", null, liveWall); b.append(ico("wall"), el("span", null, "Live wall"), el("small", null, "See their work as they write")); b.title = "See every student's whiteboard as they write. Only you see it."; return b; }
function setBoard(what, id, withName) { H.board = what; H.show = what === "work" ? { id, nm: !!withName } : null; if (what !== "compare") H.cmp = null; changed(true); }
/** Two students' work side by side on the board, with no names: "Work A" and "Work B". */
function compareOnBoard(ids) { H.board = "compare"; H.show = null; H.cmp = ids.slice(0, 2); changed(true); }
const LETTERS = "ABCDE";
/** A quick vote's tally: how many picked each choice, how many voted, how many could, and how sure. */
function voteCounts(ci) {
    const ids = PC.forIds(ci, Object.keys(H.players)), n = ci.ch.map(() => 0), sure = ci.ch.map(() => 0);
    let inn = 0, sureWrong = 0, guessRight = 0;
    ids.forEach((id) => { const r = ci.res[id]; if (!r || r.none) return; const i = ci.ch.indexOf(r.y); if (i < 0) return; n[i]++; inn++; if (r.s === 3) sure[i]++;
        if (r.s === 3 && i !== ci.ak) sureWrong++; if (r.s === 1 && i === ci.ak) guessRight++; });
    return { n, sure, in: inn, of: ids.length, sureWrong, guessRight };
}
function counts(ci) {
    const ids = PC.forIds(ci, Object.keys(H.players)), c = { of: ids.length, in: 0, ok: 0, no: 0, open: 0, help: 0, wait: 0 };
    ids.forEach((id) => {
        const r = ci && ci.res[id];
        if (r && r.help && ci.open) c.help++;
        if (!r || r.none) { c.wait++; return; }
        c.in++; if (r.ok === true) c.ok++; else if (r.ok === false) c.no++; else c.open++;
    });
    return c;
}

/* ---------- each quarter second ---------- */
export function tickNotes() {
    if (!A) return;
    if (isRemote() && open && Date.now() - panelAt > 1000) drawNotesPanel(true);
    if (!H) return;
    if (hosting && running()) { followBoard(); pickUpRequest(); const since = Date.now() - lastSave; if ((dirty && since > 8000) || since > IDLE_BEAT) saveSoon(true); }
    else if (isRemote() && running() && !hosting && document.visibilityState !== "hidden" && Date.now() - (+H.hb || 0) > HOST_STALE) takeHost();   // the host went quiet
    const c = document.getElementById("lnClock");
    if (c && H.lad && H.lad.open) { const s = Math.floor((Date.now() - H.lad.t0) / 1000); c.textContent = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    else if (c && H.ci && H.ci.open) { const s = Math.floor((Date.now() - H.ci.t0) / 1000); c.textContent = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    if (endArm && Date.now() - endArm > 4000) { endArm = 0; panelSig = ""; }
}

/* ---------- the board: a check-in ring and the join chip, on the whiteboard screens ---------- */
/** The work pads the board shows (one student's, or two to compare). The Remote that runs live notes already has every pad. */
function padIds() { return !H || (H.show && H.show.snap) ? [] : H.board === "work" && H.show ? [H.show.id] : H.board === "compare" && Array.isArray(H.cmp) ? H.cmp.slice(0, 2) : []; }
/** The picture the live wall put on the board. The page that put it there has it already. */
let snapWatch = null, snapFor = 0;
function watchSnap() {
    const want = H && H.board === "work" && H.show && +H.show.snap || 0; if (want === snapFor) return;
    snapFor = want; if (snapWatch) { snapWatch(); snapWatch = null; }
    if (!want) { SNAP = null; return; }
    if (SNAP && SNAP.at === want) return;
    SNAP = null; snapWatch = A.store().watch("games/notesShow", (s) => { const d = s.exists ? s.data : null; if (!d || +d.at !== snapFor) return; SNAP = { img: String(d.img || ""), at: +d.at }; rev++; redraw(); }, () => {});
}
function watchPad() {
    watchSnap();
    const ids = isRemote() && hosting ? [] : padIds(), want = H ? ids.map((id) => "rooms/" + H.code + "/p/" + id).join("|") : "";
    if (want === padFor) return;
    if (padWatch) { padWatch.forEach((u) => u()); padWatch = null; } padFor = want; PAD = null; PADS = {};
    if (!want) return;
    padWatch = ids.map((id) => A.store().rooms.watch("rooms/" + H.code + "/p/" + id, (snap) => {
        if (want !== padFor) return;
        PADS[id] = snap.exists ? { img: snap.data.img || "", iq: +snap.data.iq || 0, it: +snap.data.it || 0 } : null;
        PAD = PADS[ids[0]] || null; rev++; redraw();
    }, () => {}));
}
function padOf(id) { if (isRemote() && hosting) { const d = PL[id]; return d && d.img ? { img: d.img, iq: +d.iq || 0, it: +d.it || 0 } : null; } return id ? PADS[id] || null : null; }
function qrSvg(code, label) {
    const q = qrcode(0, "M"); q.addData(classLink(code)); q.make();
    const n = q.getModuleCount(), m = 2, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + (n + 2 * m) + " " + (n + 2 * m)); svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", label || "QR code to join live notes");
    let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
    const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", "100%"); bg.setAttribute("height", "100%"); bg.setAttribute("fill", "#fff");
    const path = document.createElementNS(NS, "path"); path.setAttribute("d", d); path.setAttribute("fill", "#081B45");
    svg.append(bg, path); return svg;
}
function ring(frac, big, small) {
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 120 120"); svg.setAttribute("class", "lnring"); svg.setAttribute("aria-hidden", "true");
    const c = (cls, dash) => { const x = document.createElementNS(NS, "circle"); x.setAttribute("cx", "60"); x.setAttribute("cy", "60"); x.setAttribute("r", "50"); x.setAttribute("class", cls); if (dash != null) { x.setAttribute("stroke-dasharray", dash + " 400"); x.setAttribute("transform", "rotate(-90 60 60)"); } return x; };
    svg.append(c("bg"), c("fg", Math.max(0, Math.min(1, frac)) * 314.16));
    const w = el("div", "lnringwrap"); w.append(svg); const t = el("div", "lnringtxt"); t.append(el("b", null, big)); if (small) t.append(el("small", null, small)); w.append(t); return w;
}
/** Called by the board app at the end of every whiteboard screen: a layer this module fills and refreshes itself. */
export function drawNotesOverlay(paper, kind) {
    const layer = el("div", "lnlayer"); layer.id = "lnlayer"; layer.dataset.kind = kind; paper.append(layer); fillLayer();
}
/** A layer over every other screen (Today, slides, Show Steps…), for a check-in that came from a panel's Send:
    its ring, the answers chart and the compare card show on whatever screen the board is on. Under nothing but the board's chrome. */
export function mountStageLayer(stage) {
    if (!stage || document.getElementById("lnstage")) return;
    const layer = el("div", "lnlayer stage"); layer.id = "lnstage"; layer.dataset.kind = "stage"; stage.append(layer); fillLayer();
}
function fillLayer() { if (lnDrag) return; ["lnlayer", "lnstage"].forEach((id) => { const l = document.getElementById(id); if (l && A) fillOne(l); }); }

/* ---------- move, size and fold the board's check-in (Dec 2, Eddie: "it takes up a lot of space ... make it smaller or move it
   around like a panel") ----------
   The check-in ring, the student-work card and the join chip each drag anywhere on the board, get smaller or bigger (A− / A+),
   and fold down to a small pill (–) that still shows the live number; tap the pill to open it again. Kept on this device only
   (localStorage), so it costs no database reads or writes; two tabs on the same Chromebook (Remote and board) follow each
   other through the storage event. The whiteboard and the other screens ("stage") each keep their own spot. */
const POS_KEY = "focal-ln-pos", SIZES = [0.6, 0.8, 1, 1.25, 1.5], MOVABLE = { lnci: "ci", lnwork: "work", lnjoin: "join" };
let POS = loadPos(), lnDrag = false;
function loadPos() { try { const o = JSON.parse(localStorage.getItem(POS_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
function savePos() { try { localStorage.setItem(POS_KEY, JSON.stringify(POS)); } catch (e) { /* private window: this page only */ } }
function relayout() { ["lnlayer", "lnstage"].forEach((id) => { const l = document.getElementById(id); if (l) l.dataset.sig = ""; }); fillLayer(); }
try { window.addEventListener("storage", (e) => { if (e.key === POS_KEY) { POS = loadPos(); relayout(); } }); } catch (e) { /* no window */ }
function setPos(key, patch) { POS[key] = Object.assign({}, POS[key], patch); savePos(); relayout(); }
function styleMovable() {
    if (document.getElementById("lnmovcss")) return;
    const s = el("style"); s.id = "lnmovcss";
    s.textContent = ".lnmov{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.lnmov.lnmoving{cursor:grabbing;opacity:.92;box-shadow:0 1em 2.6em rgba(8,27,69,.45)}"
        + ".lnmov.lnci,.lnmov.lnwork{padding-top:1.7em}"
        + ".lnctl{position:absolute;top:.3em;right:.3em;display:flex;gap:.25em;z-index:1}"
        + ".lnjoin .lnctl{position:static;flex-direction:column;gap:.2em;margin-left:.1em}"
        + ".lnctl button{font:inherit;font-size:.6em;font-weight:800;line-height:1;min-width:2.1em;height:2.1em;padding:0 .45em;border-radius:.6em;cursor:pointer;"
        + "border:.08em solid rgba(255,255,255,.3);background:rgba(255,255,255,.14);color:inherit}"
        + ".lnctl button:hover,.lnctl button:focus-visible{background:rgba(255,255,255,.3)}.lnctl button:disabled{opacity:.35;cursor:default}"
        + ".lnwork .lnctl button,.lnjoin .lnctl button{border-color:#C9D5E8;background:#EEF3FA;color:#10358A}"
        + ".lnjoin .lnctl button{font-size:.5em}"
        + "body.board.idle .lnctl{opacity:.25}.lnctl{transition:opacity .3s}"
        + ".lnpill{position:absolute;right:1.2em;top:1em;display:flex;align-items:center;gap:.4em;padding:.3em .8em .3em .35em;border-radius:999px;font:inherit;cursor:grab;"
        + "touch-action:none;user-select:none;border:.08em solid rgba(255,255,255,.25);background:linear-gradient(160deg,#081B45,#173F86);color:#F4F7FB;box-shadow:0 .4em 1.2em rgba(8,27,69,.3)}"
        + ".lnpill .lnring{width:1.9em;height:1.9em;flex:none}.lnpill b{font-size:1em;font-variant-numeric:tabular-nums}.lnpill small{font-size:.6em;opacity:.85;font-weight:600}"
        + ".lnpill.work,.lnpill.join{background:#fff;color:#0E1B3A;border-color:#C9D5E8}.lnpill.join{top:auto;bottom:3.2em;right:1em}"
        + ".lnlayer.stage .lnpill{right:auto;top:auto;left:1em;bottom:1em}.lnlayer.stage .lnpill.ci~.lnjoin,.lnlayer.stage .lnpill.ci~.lnpill.join{display:none}"
        + ".lnpill.done .lnring .fg{stroke:#5FD39A}.lnpill.lnmoving{cursor:grabbing}";
    document.head.append(s);
}
/** Make the ring, work card and join chip the layer just built movable, sized and foldable, from this device's saved spot. */
function placeMovables(layer) {
    styleMovable();
    const where = layer.dataset.kind === "stage" ? "stage." : "wb.";
    Array.from(layer.children).forEach((box) => {
        const cls = Object.keys(MOVABLE).find((c) => box.classList.contains(c)); if (!cls) return;
        const part = MOVABLE[cls], key = where + part, p = POS[key] || {}, si = p.s == null ? 2 : Math.max(0, Math.min(SIZES.length - 1, +p.s || 0));
        let node = box;
        if (p.m) {
            // Folded: a pill with the live number (the ring's text), the join code, or "Work".
            const pill = btn("lnpill " + part + (box.classList.contains("done") ? " done" : "")), rg = box.querySelector(".lnring"), rt = box.querySelector(".lnringtxt");
            if (rg) pill.append(rg.cloneNode(true));
            const big = part === "join" ? (H.code.slice(0, 3) + " " + H.code.slice(3)) : rt ? rt.querySelector("b").textContent : part === "work" ? "Work" : (box.querySelector(".lntoolname") || box).textContent.slice(0, 24);
            const small = part === "join" ? "join" : rt && rt.querySelector("small") ? rt.querySelector("small").textContent : "";
            pill.append(el("b", null, big)); if (small) pill.append(el("small", null, small));
            pill.title = "Tap to open it again, or drag it"; pill.setAttribute("aria-label", (part === "join" ? "Join code " : part === "work" ? "Student work " : "Check-in ") + big + " " + small + ". Open it again");
            pill.onclick = (e) => { if (e.detail === 0) setPos(key, { m: false }); };   // keyboard; a tap is handled by the drag below
            layer.replaceChild(pill, box); node = pill;
        } else {
            box.classList.add("lnmov");
            const ctl = el("div", "lnctl");
            const sm = btn("", "A\u2212", () => setPos(key, { s: si - 1 })), lg = btn("", "A+", () => setPos(key, { s: si + 1 })), fold = btn("", "\u2013", () => setPos(key, { m: true }));
            sm.title = "Smaller"; sm.setAttribute("aria-label", "Smaller"); sm.disabled = si <= 0;
            lg.title = "Bigger"; lg.setAttribute("aria-label", "Bigger"); lg.disabled = si >= SIZES.length - 1;
            fold.title = "Fold it down to a small pill"; fold.setAttribute("aria-label", "Fold it down");
            ctl.append(sm, lg, fold); box.append(ctl);
            if (si !== 2) box.style.fontSize = SIZES[si] + "em";
            if (si > 2 && cls !== "lnjoin") box.style.width = cls === "lnwork" ? "min(26em,90%)" : "min(" + (where === "stage." ? 14 : 15) + "em,60%)";   // bigger may pass the usual width cap
        }
        if (p.x != null && p.y != null) {
            node.style.left = p.x + "%"; node.style.top = p.y + "%"; node.style.right = "auto"; node.style.bottom = "auto";
            requestAnimationFrame(() => {   // keep it on the board after a size change or a smaller screen
                const W = layer.clientWidth, Hh = layer.clientHeight; if (!W || !node.isConnected) return;
                if (node.offsetLeft + node.offsetWidth > W) node.style.left = Math.max(0, W - node.offsetWidth) + "px";
                if (node.offsetTop + node.offsetHeight > Hh) node.style.top = Math.max(0, Hh - node.offsetHeight) + "px";
            });
        }
        dragMovable(layer, node, key, p.m ? () => setPos(key, { m: false }) : null);
    });
}
function dragMovable(layer, node, key, onTap) {
    node.addEventListener("pointerdown", (e) => {
        if (e.button || (e.target.closest(".lnctl") && e.target.closest("button"))) return;
        const W = layer.clientWidth, Hh = layer.clientHeight; if (!W || !Hh) return;
        e.preventDefault(); e.stopPropagation();
        const k = layer.getBoundingClientRect().width / W || 1, l0 = node.offsetLeft, t0 = node.offsetTop, x0 = e.clientX, y0 = e.clientY;
        let moved = false, l = l0, t = t0;
        lnDrag = true; try { node.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
        const move = (ev) => {
            const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k;
            if (!moved && Math.hypot(dx, dy) < 6) return;
            if (!moved) { moved = true; node.classList.add("lnmoving"); node.style.right = "auto"; node.style.bottom = "auto"; }
            l = Math.min(Math.max(0, l0 + dx), Math.max(0, W - node.offsetWidth)); t = Math.min(Math.max(0, t0 + dy), Math.max(0, Hh - node.offsetHeight));
            node.style.left = l + "px"; node.style.top = t + "px";
        };
        const end = () => {
            node.removeEventListener("pointermove", move); node.removeEventListener("pointerup", end); node.removeEventListener("pointercancel", end);
            lnDrag = false; node.classList.remove("lnmoving");
            if (moved) setPos(key, { x: Math.round(l / W * 1000) / 10, y: Math.round(t / Hh * 1000) / 10 });
            else if (onTap) onTap(); else relayout();
        };
        node.addEventListener("pointermove", move); node.addEventListener("pointerup", end); node.addEventListener("pointercancel", end);
    });
}
function fillOne(layer) {
    const kind = layer.dataset.kind, base = H && running() && A.S.period === H.per;
    // The stage layer stays off while a whiteboard's own layer is up (a plan-made slide plays as the whiteboard, Dec 2: the ring
    // and the join code showed twice).
    const wbUp = () => { const w = document.getElementById("lnlayer"); return !!(w && w.isConnected && w.dataset.kind && SCREENS_ON[w.dataset.kind]); };
    const on = base && (kind === "stage" ? !SCREENS_ON[A.S.screen] && !!((!!H.ci && !!H.ci.snt) || (H.board === "work" && !!H.show && !!H.show.snap)) && !wbUp() : !!SCREENS_ON[kind]);
    const ci = on ? H.ci : null, c = ci ? counts(ci) : null, pads = !on ? [] : H.board === "work" && H.show && H.show.snap ? [SNAP && SNAP.at === H.show.snap ? { img: SNAP.img, it: SNAP.at } : null] : padIds().map((id) => padOf(id));
    const vs = on && ci && ci.vote ? voteCounts(ci) : null;
    const gs = on && ci && H.board === "groups" && !ci.vote ? PC.answerGroups(ci.res, PC.forIds(ci, Object.keys(H.players)), (a, b) => V.sameAnswer(a, b) || V.sameAnswer(b, a)) : null;
    const sig = JSON.stringify(on ? [H.code, H.board, H.show, H.cmp, H.gk, ci && [ci.n, ci.open, ci.a, ci.ex, ci.tool], c, gs && gs.map((g) => [g.y, g.n, g.ok]), vs && vs.n, Object.keys(H.players).length, pads.map((x) => x && x.it)] : 0);
    if (sig === layer.dataset.sig && layer.childNodes.length) return;
    layer.dataset.sig = sig; layer.textContent = "";
    if (!on) return;
    if (H.board === "work" && H.show && P(H.show.id)) {
        const p = P(H.show.id), box = el("section", "lnwork"), pad = pads[0];
        box.setAttribute("aria-label", "Student work");
        box.append(el("p", "lnlab", H.show.nm ? p.nm + "'s work" : "Student work"));
        if (pad && pad.img) { const im = el("img"); im.src = pad.img; im.alt = "Student work"; if (H.show.snap) im.style.cssText = "max-height:56vh;object-fit:contain"; box.append(im); } else box.append(el("p", "lnempty", "No work yet."));
        layer.append(box);
    } else if (H.board === "compare" && Array.isArray(H.cmp) && ci) {
        // Two students' work side by side, never with names: what is the same, what is different?
        const box = el("section", "lncompare"); box.setAttribute("aria-label", "Two students' work to compare");
        const head = el("div", "lncmphead"); head.append(el("p", "lnlab", "Compare the work · " + ciName(ci))); if (ci.q) head.append(mathEl("p", "lncmpq", ci.q)); box.append(head);
        const row = el("div", "lncmprow");
        H.cmp.slice(0, 2).forEach((id, i) => {
            const pad = pads[i], r = ci.res[id], card = el("figure", "lncmpcard");
            const cap = el("figcaption"); cap.append(el("b", null, "Work " + "AB"[i])); if (r && r.y) { const y = el("span"); y.append("Answer: "); y.append(V.mathText(r.y)); cap.append(y); }
            card.append(cap);
            if (pad && pad.img && +pad.iq === ci.n) { const im = el("img"); im.src = pad.img; im.alt = "Work " + "AB"[i]; card.append(im); } else card.append(el("p", "lnempty", "No work yet."));
            row.append(card);
        });
        box.append(row, el("p", "lncmpask", "What is the same? What is different? Which one would you trust, and why?"));
        layer.append(box);
    } else if (ci && ci.vote && H.board === "groups") {
        // A quick vote: every choice with how many picked it, live as votes come in. No names; the right one only when shown.
        // The first draw rises in; later draws (a new vote) stay put so the board doesn't flicker.
        const still = H.vbFor === ci.id; H.vbFor = ci.id;
        const box = el("section", "lngroupsb lnvoteb" + (ci.ws ? " next" : "") + (still ? " still" : "")); box.setAttribute("aria-label", "The class's votes");
        const head = el("div", "lngbhead"); head.append(el("p", "lnlab", (ci.ws ? "What's the next line? · " : "Quick vote · ") + ciName(ci))); if (ci.q) head.append(mathEl("p", "lncmpq", ci.q));
        if (ci.ws) { const wk = el("div", "lnsofar"); ci.ws.forEach((t) => wk.append(mathEl("p", "lnwl", t))); head.append(wk); }
        box.append(head);
        const max = Math.max(1, ...vs.n), list = el("div", "lngblist");
        ci.ch.forEach((c, i) => {
            const right = H.gk && i === ci.ak, wrong = H.gk && i !== ci.ak;
            const r = el("div", "lngbrow lnvrow" + (right ? " right" : wrong ? " wrong" : ""));
            const y = el("span", "lngby"); y.append(el("i", "lnvlet", LETTERS[i])); const t = el("span", "lnvtxt"); t.append(V.mathText(c)); y.append(t); if (right) y.append(el("em", null, " ✓"));
            const bar = el("span", "lngbbar"), fill = el("i"); fill.style.width = (vs.n[i] ? Math.max(4, Math.round(vs.n[i] / max * 100)) : 0) + "%"; bar.append(fill);
            r.append(y, bar, el("b", null, String(vs.n[i]))); list.append(r);
        });
        box.append(list);
        if (H.gk && ci.ws && ci.mv) { const mv = el("p", "lnvmove"); mv.append(el("b", null, "The move: "), ci.mv); box.append(mv); }
        box.append(el("p", "lnsub", vs.in + " of " + vs.of + " voted" + (H.gk ? "" : ci.open ? " · You can change your vote until it closes." : ci.ws ? " · Which line comes next? Convince your partner." : " · Which one is right? Convince your partner.")));
        layer.append(box);
    } else if (ci && ci.cm && H.board === "groups") {
        // A point check-in (Dec 16): every tap on one plane, or stacked on one number line, with no names (js/classMap.js)
        layer.append(classMapBox(ci, PC.forIds(ci, Object.keys(H.players)), !!H.gk, ciName(ci)));
    } else if (ci && H.board === "groups" && gs && gs.length) {
        // Every answer the class gave and how many gave it. No names, and the right one only when the teacher shows it.
        const box = el("section", "lngroupsb"); box.setAttribute("aria-label", "The class's answers");
        const head = el("div", "lngbhead"); head.append(el("p", "lnlab", "Our answers · " + ciName(ci))); if (ci.q) head.append(mathEl("p", "lncmpq", ci.q)); box.append(head);
        const max = Math.max(...gs.map((g) => g.n)), total = gs.reduce((a, g) => a + g.n, 0), list = el("div", "lngblist");
        gs.filter((g) => !g.blank).slice(0, 7).forEach((g, i) => {
            const right = H.gk && g.ok === true, wrong = H.gk && g.ok === false;
            const r = el("div", "lngbrow" + (right ? " right" : wrong ? " wrong" : "")); r.style.setProperty("--d", (i * 70) + "ms");
            const y = el("span", "lngby"); y.append(V.mathText(g.y)); if (right) y.append(el("em", null, " ✓"));
            const bar = el("span", "lngbbar"), fill = el("i"); fill.style.width = Math.max(6, Math.round(g.n / max * 100)) + "%"; bar.append(fill);
            r.append(y, bar, el("b", null, String(g.n))); list.append(r);
        });
        const more = gs.filter((g) => !g.blank).length - 7; if (more > 0) list.append(el("p", "lnsub", "and " + more + " more answers"));
        box.append(list, el("p", "lnsub", total + (total === 1 ? " answer" : " answers") + (H.gk ? "" : " · Which one is right? Convince your partner.")));
        layer.append(box);
    } else if (ci && ci.open && ci.ex) {
        const box = el("section", "lnci"); box.setAttribute("aria-label", "On your Chromebook");
        box.append(el("p", "lnlab", "On your Chromebook"), el("p", "lnbig lntoolname", PC.TOOL_NAMES[ci.tool] || "Tool"), el("p", "lnsub", "It's open on your screen. Try it out."));
        layer.append(box);
    } else if (ci && H.board === "ring") {
        const box = el("section", "lnci" + (ci.open ? "" : " done"));
        box.setAttribute("aria-label", "Check-in");
        box.append(el("p", "lnlab", ciName(ci)));
        if (ci.open && ci.wb) {
            box.append(ring(c.of ? c.in / c.of : 0, c.in + "/" + c.of, "sent"));
            box.append(el("p", "lnbig", "Use the whiteboard on your Chromebook"), el("p", "lnsub", ci.tool ? "The " + PC.TOOL_NAMES[ci.tool].toLowerCase() + " is beside it." : "Draw and write on it. Tap Send when your teacher asks."));
        } else if (ci.open) {
            box.append(ring(c.of ? c.in / c.of : 0, c.in + "/" + c.of, "in"));
            box.append(el("p", "lnbig", c.in === c.of && c.of ? "Everyone is in!" : ci.vote ? "Vote on your Chromebook" : ci.cm ? "Tap it on your Chromebook" : "Solve it on your Chromebook"), el("p", "lnsub", ci.vote ? "Tap your answer, then how sure you are." : ci.cm ? "Tap the " + (ci.cm === "nz" ? "number" : "point") + ", then Send my point." : ci.tool ? "The " + PC.TOOL_NAMES[ci.tool].toLowerCase() + " is beside the problem." : "Show your work, then submit."));
        } else if (ci.a || c.ok || c.no) {
            box.append(ring(c.in ? c.ok / c.in : 0, c.in ? Math.round(c.ok / c.in * 100) + "%" : "–", "got it"));
            box.append(el("p", "lnbig", c.ok + " of " + c.in + " got it"));
            if (ci.a) box.append(mathEl("p", "lnsub", "Answer: " + ci.a));
        } else {
            box.append(ring(c.of ? c.in / c.of : 0, c.in + "/" + c.of, "in"), el("p", "lnbig", "Thanks for sending your work"));
        }
        layer.append(box);
    }
    if ((!ci || !ci.open || H.board !== "ring") && H.board !== "compare" && H.board !== "groups") {
        const chip = el("div", "lnjoin");
        const qr = el("div", "lnqr"); qr.append(qrSvg(H.code, "QR code to join live notes, code " + H.code)); chip.append(qr);
        const t = el("div"); t.append(el("small", null, "Follow along · " + joinUrl()), el("b", null, H.code.slice(0, 3) + " " + H.code.slice(3)), el("small", null, Object.keys(H.players).length + " joined")); chip.append(t);
        layer.append(chip);
    }
    placeMovables(layer);
}

/* ---------- the Remote's private panel ---------- */
function panelEl() {
    let p = document.getElementById("notesPanel");
    if (!p) { p = el("aside", "gpanel lnpanel"); p.id = "notesPanel"; p.setAttribute("aria-label", "Live notes, only on this Remote"); const body = document.querySelector(".cbody"); if (body) body.append(p); }
    return p;
}
function railButton() {
    if (document.getElementById("notesOpen")) return;
    const rail = document.querySelector(".rail"); if (!rail) return;
    const b = btn("btn tallyopen lnopen", "Live notes (Chromebooks)", () => { open = !open; b.setAttribute("aria-expanded", String(open)); panelSig = ""; drawNotesPanel(true); });
    b.id = "notesOpen"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "notesPanel");
    const tally = document.getElementById("tallyOpen"); if (tally) tally.before(b); else rail.append(b);
}
const hd = (text) => el("p", "gph", text);
function check(label, on, fn, sub) { const l = el("label", "gpchk"), i = el("input"); i.type = "checkbox"; i.checked = on; i.onchange = () => fn(i.checked); l.append(i, document.createTextNode(label)); if (sub) l.append(el("small", "vrsub", sub)); return l; }

/* ---------- the panel, in three tabs (Eddie, 2026-12-02: "it seems kind of tedious sometimes to fill things out, and
   sometimes there's things that get covered up by other things") ----------
   Check-in: what students are doing right now (counts, answers, each student's work) with the problem and Close at the top.
   Send: the next thing to send, one tap for any of today's problems, or a bank problem, or one typed in.
   Class: the join code, who is in, today's check-ins, the settings, and End.
   One place for each job, so the panel is about one screen tall and the part in use is never pushed down by setup.
   The title, the tabs and the check-in bar stay put while the rest scrolls; a student's work opens at the bottom of the
   panel, right where the tile was tapped. Nothing here reads or writes anything new. */
let tab = "", sendWay = "today", voteKind = 1;   // voteKind: 1 vote on the answer, 2 vote on the next line
const tabNow = (n) => tab || (H && (H.ci || (H.lad && H.lad.open)) ? "now" : n ? "send" : "class");
function goTab(t) { tab = t; peek = ""; panelSig = ""; const p = document.getElementById("notesPanel"); if (p) p.scrollTop = 0; drawNotesPanel(true); }
function hidePanel() { open = false; const o = document.getElementById("notesOpen"); if (o) o.setAttribute("aria-expanded", "false"); panelSig = ""; drawNotesPanel(true); }
const ICON = {
    now: "M4 12h3l2-6 4 12 2-6h5",
    send: "M4 12 20 4l-6 16-3-7-7-1z",
    cls: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M21 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
    x: "M6 6l12 12M18 6 6 18",
};
function icon(k) { const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); const pa = document.createElementNS(ns, "path"); pa.setAttribute("d", ICON[k]); s.append(pa); return s; }

export function drawNotesPanel(force) {
    if (!A || !isRemote() || !A.signedIn()) return;
    railButton();
    if (running() && hosting && SCREENS_ON[A.S.screen] && A.S.period === H.per && !open && !document.getElementById("notesPanel")) open = true;   // a session that is running opens its panel
    const ob = document.getElementById("notesOpen"); if (ob) { ob.classList.toggle("on", running()); ob.textContent = running() ? "Live notes · " + Object.keys(H.players).length + " in" : "Live notes (Chromebooks)"; }
    const show = open && A.S.screen !== "live" && A.S.screen !== "game";
    document.body.classList.toggle("lnpanelopen", !!show);
    if (!show) { const old = document.getElementById("notesPanel"); if (old) old.hidden = true; panelSig = ""; return; }
    const p = panelEl(), wasHidden = p.hidden; p.hidden = false;
    if (wasHidden && document.body.classList.contains("phone")) p.scrollTop = 0;
    if (!force && Date.now() - panelAt < 700) return;
    const card = running() && !draft.own ? boardCard() : null;
    // Only a problem on the board fills the typed check-in: a Learning Targets or Vocabulary card is not a problem (Dec 2).
    if (card && (!draft.src || draft.src !== card.src)) { const pr = problemOf(card); draft.src = card.src; draft.q = pr ? card.q : ""; draft.a = pr ? card.ans : ""; draft.id = pr ? card.bid || "" : ""; draft.al = []; }   // id: the bank problem, for its accepted answers and Show Steps
    const sig = notesSig() + "|" + busy + "|" + note + "|" + peek + "|" + endArm + "|" + tab + sendWay + "|" + JSON.stringify(choice) + "|" + JSON.stringify(draft) + "|" + A.S.screen + A.S.period + "|" + Object.keys(PL).map((k) => k + (PL[k].it || 0)).join(",")
        + "|" + JSON.stringify([gOpen, cmp, H && H.ci ? !!stpCache[H.ci.n] && !!stpCache[H.ci.n].done : 0, swap.id, swap.from, !!IX]);
    const typing = document.activeElement && p.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
    if (sig === panelSig || typing) return; panelSig = sig; panelAt = Date.now();
    const keep = p.scrollTop; p.textContent = "";
    const head = el("div", "lnhead"), top = el("div", "lnptop");
    top.append(hd("Live notes"));
    if (H && hosting) { const chip = btn("lncode", null, () => goTab("class")); chip.append(el("b", null, H.code), el("span", null, " · " + Object.keys(H.players).length + " in")); chip.title = "Join code and who is in"; top.append(chip); }
    const x = btn("lnx", null, hidePanel); x.append(icon("x")); x.setAttribute("aria-label", "Hide live notes"); x.title = "Hide"; top.append(x);
    head.append(top); p.append(head);
    if (!loaded) { p.append(el("p", "gpnote", "Checking…")); return; }
    if (note) p.append(el("p", "gpnote bad", note));
    if (!H) { setupPanel(p); p.scrollTop = keep; return; }
    if (!hosting) {
        p.append(el("p", "gpnote", "Live notes are running from another Remote. Answers come in there."));
        p.append(btn("btn ghost", "Run it from this Remote instead", () => { if (H) takeHost(); panelSig = ""; rev++; redraw(); }));
        return;
    }
    if (A.S.period !== H.per) {
        p.append(el("p", "gpnote", "Live notes are open for " + H.per + " period. The board's card only goes to students while the Remote is on " + H.per + " period."));
        p.append(btn("btn go", busy ? "Switching…" : "Close " + H.per + " and start " + A.S.period, async () => { await closeRoom(); if (!H) openRoom(); }));
    }
    const n = Object.keys(H.players).length, ci = H.ci, t = tabNow(n);
    const tabs = el("div", "lntabs"); tabs.setAttribute("role", "tablist");
    [["now", "Check-in", "now"], ["send", "Send", "send"], ["class", "Class", "cls"]].forEach(([k, label, ic]) => {
        const b = btn("lntab" + (t === k ? " on" : ""), null, () => goTab(k)); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(t === k));
        b.append(icon(ic), el("span", null, label));
        if (k === "now" && ((ci && ci.open) || (H.lad && H.lad.open))) b.append(el("i", "lnlive", ""));
        tabs.append(b);
    });
    head.append(tabs);
    if (t === "now") nowTab(p, head, ci, n);
    else if (t === "send") sendTab(p, ci, n);
    else classTab(p, ci, n);
    p.scrollTop = keep;
    // the open student's work sheet fits between the pinned top and the panel's bottom edge
    p.style.setProperty("--lnheadh", head.offsetHeight + "px"); p.style.setProperty("--lnpanelh", p.clientHeight + "px");
}
/** Check-in tab: the open check-in, or the last one with its follow-ups. */
function nowTab(p, head, ci, n) {
    if (H.lad && H.lad.open) { ladderPanel(p, head); return; }
    if (!(ci && ci.open)) fillBox(p);
    if (!ci) {
        p.append(el("p", "gpnote", n ? "Nothing sent yet." : "Waiting for students to join. Anything you send waits for them."));
        if (H.auto !== 0) p.append(el("p", "gpnote", "Press Next on the board: each Bellringer and Guided Notes problem goes to the Chromebooks as you reach it."));
        p.append(btn("btn go", "Send a problem", () => goTab("send"))); if (n) p.append(wallBtn());
        return;
    }
    if (ci.open && ci.ex) { explorePanel(p, ci); return; }
    // The bar that stays put: which check-in, the clock, Close, and the counts.
    const bar = el("div", "lnbar"), row = el("div", "gptimer"), tl = el("b", null, ciName(ci) + (ci.open ? " · " : "")), c = el("span");
    if (ci.open) { c.id = "lnClock"; tl.append(c); }
    row.append(tl);
    if (ci.open) row.append(btn("btn go", "Close", () => closeCheck(false)));
    else row.append(btn("btn ghost", "Send next", () => goTab("send")));
    bar.append(row);
    if (ci.wb) bar.append(el("p", "gpnote", ci.open ? "A blank whiteboard is on their Chromebooks. Tap a student to see their board once they send it." : "Whiteboard " + ci.n + " is closed."));
    else { const q = mathEl("p", "gpq lnqline", ci.q); if (ci.a) q.append(el("span", "lnkeyline", " · Key: " + ci.a)); bar.append(q); }
    if (Array.isArray(ci.to)) bar.append(el("p", "gpnote", "Sent to the " + ci.to.length + " who didn't get check-in " + ci.again + ". Everyone else stays on the notes."));
    countsBox(bar, ci, ci.open);
    head.append(bar);
    swapBox(p, ci);
    results(p, ci, ci.open);
    if (!ci.open) followUps(p, ci);
    if (ci.open) toolRow(p, ci);
    if (!ci.open && H.auto !== 0) p.append(el("p", "gpnote", "Next on the board sends the next problem. Or tap Send next for any other."));
    if (peek && P(peek)) peekBox(p, ci, peek);
}
/** Fill in the blanks on the board's card: how many sent, how many got every blank, and each word. */
function fillBox(p) {
    const c = boardCard(); if (!c || !c.f) return;
    const all = (H.fl && H.fl[c.f.id]) || {}, ids = Object.keys(all).filter((id) => P(id)), n = Object.keys(H.players).length;
    const box = el("div", "lnfill"), top = el("div", "lnfillhead");
    top.append(el("b", null, "Fill in the blanks"), el("span", null, c.k));
    box.append(top);
    if (!ids.length) { box.append(el("p", "gpnote", n ? "The blanks are on their Chromebooks. Nobody has checked yet." : "Students who join see typing boxes for each blank.")); p.append(box); return; }
    const done = ids.filter((id) => all[id].ok.every((o) => o > 0)), first = ids.filter((id) => all[id].f);
    const nums = el("div", "lnfillnums");
    [[ids.length + " of " + n, "checked"], [done.length, "got every blank"], [first.length, "on the first try"]].forEach(([v, t]) => { const d = el("div"); d.append(el("b", null, String(v)), el("small", null, t)); nums.append(d); });
    box.append(nums);
    const list = el("div", "lnfillwords");
    c.w.forEach((w, i) => {
        const got = ids.filter((id) => all[id].ok[i] > 0).length, row = el("div", "lnfillw");
        const bar = el("i"); bar.style.width = Math.round((got / ids.length) * 100) + "%";
        const track = el("span", "lnfilltrack"); track.append(bar);
        row.append(el("b", null, w), track, el("small", null, got + " of " + ids.length));
        list.append(row);
    });
    box.append(list);
    const not = ids.filter((id) => !all[id].ok.every((o) => o > 0)).map((id) => P(id).nm).sort();
    if (not.length) box.append(el("p", "gpnote", "Still fixing: " + not.join(", ")));
    p.append(box);
}
/** Send tab: one tap for today's problems; the bank or a typed problem one step away. */
function sendTab(p, ci, n) {
    if (ci && ci.open && !ci.ex) p.append(el("p", "gpnote lnwarn", "Sending something closes " + ciName(ci).toLowerCase() + "."));
    else if (H.lad && H.lad.open) p.append(el("p", "gpnote lnwarn", "Sending something ends the ladder."));
    if (ci && ci.open && ci.ex) { explorePanel(p, ci); p.append(el("p", "gph sm", "Add a problem (they keep the " + PC.TOOL_NAMES[ci.tool].toLowerCase() + ")")); }
    const ways = el("div", "lnseg lnways");
    const hasDay = dayProblems().length > 0;
    if (!hasDay && sendWay === "today") sendWay = "bank";
    [["today", "Today's"], ["week", "This week"], ["vote", "Vote"], ["ladder", "Ladder"], ["bank", "Bank"], ["type", "Type one"]].forEach(([k, label]) => {
        if (k === "today" && !hasDay) return;
        const b = btn("lnsegb" + (sendWay === k ? " on" : ""), label, () => { sendWay = k; panelSig = ""; drawNotesPanel(true); }); b.setAttribute("aria-pressed", String(sendWay === k)); ways.append(b);
    });
    const wb = btn("btn ghost lnwbbtn", "Blank whiteboard", () => { if (startCheck({ wb: 1, snt: 1 })) toast("A blank whiteboard went to every Chromebook."); });
    wb.title = "Every Chromebook gets an empty work pad, no problem needed. Students draw and tap Send.";
    const r1 = el("div", "lnsendtop"); r1.append(ways, wb); p.append(r1);
    if (sendWay === "today") { dayOpen = true; dayList(p); }
    else if (sendWay === "week") weekList(p);
    else if (sendWay === "vote") { voteKindRow(p); weekList(p, voteKind); }
    else if (sendWay === "ladder") ladderList(p);
    else if (sendWay === "bank") { p.append(bankPicker()); if (draft.own && bankUI.picked && draft.q) readyCard(p); }
    else typeForm(p, ci);
    p.append(el("p", "gpnote lntip", "The send button in the title bar of any math tool, calculator or Find panel sends it straight to every Chromebook."));
}
/** In the Vote way: vote on the answer, or on the next line of the worked steps. */
function voteKindRow(p) {
    const row = el("div", "lnboardrow lnvkind"); row.append(el("span", "lnbl", "Vote on"));
    const seg = el("div", "lnseg"); row.append(seg);
    [[1, "The answer"], [2, "The next step"]].forEach(([k, label]) => {
        const b = btn("lnsegb" + (voteKind === k ? " on" : ""), label, () => { if (voteKind === k) return; voteKind = k; if (swap.from === "vote") clearSwap(); else { panelSig = ""; drawNotesPanel(true); } });
        b.setAttribute("aria-pressed", String(voteKind === k)); seg.append(b);
    });
    p.append(row);
}
/** A bank problem picked and ready: what will go, and the one button that sends it. */
function readyCard(p) {
    const box = el("div", "lnready");
    box.append(el("small", null, "Ready to send"), mathEl("p", "gpq", draft.q), el("small", null, draft.a ? "Key: " + draft.a : "No key: you mark each answer from its work."));
    box.append(toolPick());
    const go = btn("btn go lngo", "", () => startCheck()); syncGoBtn(go); box.append(go);
    p.append(box);
}
function toolPick() {
    const tl = el("select", "lntool"); tl.setAttribute("aria-label", "Tool on the students' screens");
    [["", "No tool"]].concat(PC.SEND_TOOLS).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; tl.append(o); });
    tl.value = draft.tool || ""; tl.onchange = () => { draft.tool = tl.value; document.querySelectorAll("#notesPanel .lngo").forEach(syncGoBtn); tl.blur(); panelSig = ""; drawNotesPanel(true); };   // the Send button follows at once, even while the panel holds still for a field with focus
    const tw = el("label", "gpchk vrfield"); tw.append(el("span", null, "Tool beside it"), tl); return tw;
}
function syncGoBtn(go) { const q = String(draft.q).trim(), t = draft.tool; go.textContent = q ? (t ? "Send it with the " + PC.TOOL_NAMES[t].toLowerCase() : "Send to every Chromebook") : t ? "Send the " + PC.TOOL_NAMES[t].toLowerCase() + " to explore" : "Send to every Chromebook"; go.disabled = !q && !t; }
/** Type your own: the problem and its key, then Send. */
function typeForm(p, ci) {
    const src = boardCard();
    if (!draft.own && !(src && problemOf(src))) p.append(el("p", "gpnote", "Type a problem, or go to a Guided Notes or Bellringer problem and it fills in here."));
    const qa = el("textarea", "lnq"); qa.rows = 3; qa.placeholder = "The problem students will solve"; qa.value = draft.q; qa.setAttribute("aria-label", "Check-in problem");
    const ka = el("input", "lnkey"); ka.placeholder = "Key (optional)"; ka.value = draft.a; ka.setAttribute("aria-label", "Answer key");
    const go = btn("btn go lngo", "", () => startCheck());
    qa.oninput = () => { draft.q = qa.value; draft.own = true; bankUI.picked = ""; draft.id = ""; draft.al = []; syncGoBtn(go); };
    ka.oninput = () => { draft.a = ka.value; draft.own = true; draft.al = []; };
    p.append(qa);
    const kl = el("label", "gpchk vrfield lnkeyrow"); kl.append(el("span", null, "Answer key"), ka); p.append(kl);
    if (!(ci && ci.open && ci.ex)) p.append(toolPick());
    p.append(el("p", "gpnote", draft.a ? "Answers are checked against this. You can still mark any answer right." : "No key: you mark each answer right or not from its work."));
    const row = el("div", "gpbtns"); syncGoBtn(go); row.append(go);
    if (draft.own) row.append(btn("btn ghost", "Use the board's problem", () => { draft.own = false; draft.src = ""; draft.id = ""; draft.al = []; panelSig = ""; drawNotesPanel(true); }));
    p.append(row);
}
/** Class tab: the join code, who is in, today's check-ins, settings, End. */
function classTab(p, ci, n) {
    const join = el("div", "lnjoinbox");
    join.append(el("p", "lnbigcode", null)); join.lastChild.append(el("small", null, "Code"), el("b", null, H.code), el("span", null, n + " joined"));
    const qr = el("div", "vrpqr"); qr.append(qrSvg(H.code)); join.append(qr);
    join.append(el("p", "gpnote", "Students go to " + joinUrl() + " and type the code, scan the QR on the board, or open the class link. The class link for " + H.per + " period stays the same every day, so you can post it once on your class page:"));
    const link = el("input", "lnlink"); link.readOnly = true; link.value = classLink(H.code); link.onclick = () => link.select(); join.append(link);
    join.append(btn("btn ghost", "Copy class link", () => { try { navigator.clipboard.writeText(classLink(H.code)); toast("Class link copied."); } catch (e) { /* select and copy by hand */ } link.select(); }));
    p.append(join);
    rosterRows(p);
    p.append(el("p", "gph sm", "Settings"));
    p.append(check("Send each problem when I press Next", H.auto !== 0, (v) => { H.auto = v ? 1 : 0; if (v) { autoFor = ""; followBoard(); } changed(true); }, "Bellringer and Guided Notes problems go to the Chromebooks as you reach them, on the board, the Remote or the slides. Each one goes once."));
    p.append(check("Students must show work before they can submit", H.work, (v) => { H.work = v; changed(true); }),
        check("Show students right or wrong as soon as they submit", H.tell === "now", (v) => { H.tell = v ? "now" : "close"; changed(true); }, "Off: each student sees their result when you close the check-in."));
    if (H.past.length) pastList(p);
    p.append(check("Save bellringer scores", choice.bell !== false, (v) => { choice.bell = v; try { localStorage.setItem("anchorboard-notes-bell", v ? "1" : "0"); } catch (e) { /* ok */ } },
        "When live notes end, right or not yet on each bellringer problem goes to Student Progress. It is not a grade."));
    p.append(el("p", "gpnote", "Ending live notes deletes the names, answers and work from today. Nothing else is saved."));
    const end = btn("btn ghost gpend", busy === "close" ? "Ending…" : endArm ? "Tap again to end" : "End live notes", () => { if (endArm) closeRoom(); else { endArm = Date.now(); panelSig = ""; drawNotesPanel(true); } }); end.disabled = !!busy; p.append(end);
}
/* ---------- Pick from the problem bank (Eddie, 2026-12-01: "throw problems at my kids' screens" on any day) ----------
   A search over the whole standards bank right in the Live notes panel. A tap fills the check-in (problem, key, accepted
   answers, bank id for Show Steps); nothing goes on the projected board. The node is built once and kept between
   redraws, so what is typed and the results never drop. The bank loads the first time the box is used (js/findPanel.js,
   the same copy the Find panel and Show Steps use). No database reads: the bank is a site file. */
let bankNode = null;
const bankUI = { q: "", course: null, shown: 8, picked: "" };
function bankPicker() {
    if (bankNode) { paintBank(); return bankNode; }
    const box = el("details", "lnbank"); box.id = "lnBank"; box.open = true;
    box.append(el("summary", null, "Pick from the problem bank"));
    const inp = el("input", "lnbankq"); inp.type = "search"; inp.placeholder = "A standard (7.9) or a topic (slope)"; inp.setAttribute("aria-label", "Search the problem bank");
    inp.autocomplete = "off"; inp.spellcheck = false;
    const chips = el("div", "lnbankc"), list = el("div", "lnbankl"); list.setAttribute("role", "listbox");
    box.append(inp, chips, list);
    let t = 0;
    inp.oninput = () => { bankUI.q = inp.value; bankUI.shown = 8; clearTimeout(t); t = setTimeout(paintBank, 90); };
    inp.onfocus = () => { if (A.findBank) A.findBank().then(paintBank, paintBank); };
    bankNode = box; paintBank();
    return box;
}
function paintBank() {
    const box = bankNode; if (!box || !A) return;
    const [, inp, chips, list] = box.children;
    if (bankUI.course == null) bankUI.course = courseFor(A.S.cls);
    chips.textContent = "";
    COURSES.forEach(([c, label]) => { const b = btn("lnchip", label, () => { bankUI.course = c; bankUI.shown = 8; paintBank(); }); b.setAttribute("aria-pressed", String(bankUI.course === c)); chips.append(b); });
    list.textContent = "";
    const q = bankUI.q.trim();
    if (!q) { list.append(el("p", "gpnote", "Type a standard or a topic. Tap a problem to get it ready, then send it.")); return; }
    if (!A.findBank) return;
    A.findBank().then((ix) => {
        if (bankUI.q.trim() !== q) return;
        list.textContent = "";
        const r = bankSearch(ix, q, { course: bankUI.course, limit: bankUI.shown });
        if (r.std) list.append(el("p", "lnbankh", r.std.code + (r.part || "") + " · " + r.std.topic + " · " + r.total + " problems"));
        if (!r.rows.length && r.topics.length) r.topics.forEach((s) => list.append(btn("lnchip lntopic", s.code + " " + s.topic, () => { bankUI.q = s.code; inp.value = s.code; paintBank(); })));
        else if (!r.rows.length) list.append(el("p", "gpnote", "Nothing matches “" + q + "”" + (bankUI.course ? " in " + (COURSES.find((c) => c[0] === bankUI.course) || [0, ""])[1] : "") + "."));
        r.rows.forEach(({ item: x }) => {
            const b = btn("lnbankrow" + (bankUI.picked === x.id ? " on" : ""), null, () => pickBank(x));
            b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(bankUI.picked === x.id));
            const top = el("span", "lnbanktop"); top.append(el("b", null, x.std + (x.part || "")), el("span", null, topicOf(x.std)), el("span", "lnlvl l" + (x.lvl || 2), LEVEL_NAMES[x.lvl] || ""));
            const qd = el("span", "lnbankrq"); qd.append(V.mathText(PC.bankText(String(x.q).replace(/\[\[[\s\S]*?\]\]/g, " ")))); if (/\[\[/.test(x.q)) qd.append(el("i", "lnfig", " Has a graph or table that won't show on Chromebooks"));
            b.append(top, qd); list.append(b);
        });
        if (r.total > r.rows.length) list.append(btn("btn ghost lnmore", "Show more", () => { bankUI.shown += 8; paintBank(); }));
    }, () => { list.textContent = ""; list.append(el("p", "gpnote bad", "The problem bank didn't load. Check the Wi-Fi and try again.")); });
}
const LEVEL_NAMES = { 1: "On-ramp", 2: "On level", 3: "Stretch" };
function pickBank(x) {
    const o = PC.fromFind(x); if (!o) return;
    draft.q = o.q.replace(/\[\[[\s\S]*?\]\]/g, " ").replace(/\s{2,}/g, " ").trim(); draft.a = o.a; draft.al = o.al; draft.id = o.id; draft.own = true; draft.src = "";
    bankUI.picked = x.id; note = ""; panelSig = ""; drawNotesPanel(true);
}

/* ---------- Swap a problem, and this week's standards (Eddie, 2026-12-02: "I want to change up some of the problems. What
   would be the most efficient way rather than scrolling through ... looking for the right standards in the middle of class") ----------
   Easier / Another / Harder under the check-in: a fresh problem from the same standard (the bank's levels: on-ramp, on level,
   stretch), shown in an Up next card to send to everyone, or to only the students who didn't get it.
   The Send tab's "This week" lists the standards in this week's plan for the class, today's first, each with three levels.
   The standard comes from the problem's bank id, or from the week's plan (a problem written there carries its standard), or
   from today's plan. The bank is a site file (js/findPanel.js, the same copy as Find and Show Steps): no database reads. */
let IX = null, ixAsk = false;
const swap = { std: "", lvl: 0, id: "", q: "", a: "", al: [], from: "", how: "", ci: 0, vote: 0, ch: null, ws: null, mv: "", wy: "" };   // the Up next problem (Remote only, never saved)
const swapSeen = new Set();
/* "What's the next line?": the bank problems whose worked steps (js/walk.js) can stop partway with three checked wrong lines
   (js/nextStep.js). Built once, on the Remote, the first time the Vote way is opened: id -> the bank item with its walkthrough. */
let NX = null, nxAsk = false, NS = null, WB = null;
function nextIx() {
    if (NX || nxAsk) return NX;
    nxAsk = true;
    Promise.all([import("./walkBank.js?v=16"), import("./nextStep.js?v=1")]).then(async ([wb, ns]) => {
        const items = await wb.loadWalkItems();
        WB = wb; NS = ns; const m = new Map();
        items.forEach((it) => { let w = null; try { w = wb.walkOf(it); } catch (e) { w = null; } if (ns.nextStops(w).length) m.set(it.id, w); });
        NX = m; panelSig = ""; if (open) drawNotesPanel(true);
    }, () => { nxAsk = false; });
    return null;
}
function bankIx() {
    if (IX || ixAsk || !A.findBank) return IX;
    ixAsk = true; A.findBank().then((ix) => { IX = ix; ladFill(); panelSig = ""; if (open) drawNotesPanel(true); }, () => { ixAsk = false; });
    return null;
}
const normQ = (t) => String(t || "").replace(/\[\[[\s\S]*?\]\]/g, " ").replace(/[^0-9a-z]+/gi, " ").trim().toLowerCase();
/** Every problem written in this week's plan for the class, with its standard: { std: count }, { problem text: std }. */
function weekStdInfo() {
    const l = A.lesson && A.lesson(), d = A.day && A.day(), all = {}, today = {}, byQ = {};
    const walk = (o, into, depth) => {
        if (!o || typeof o !== "object" || depth > 9) return;
        if (Array.isArray(o)) { o.forEach((x) => walk(x, into, depth + 1)); return; }
        let std = typeof o.std === "string" ? o.std.trim() : "";
        if (!std && typeof o.bankId === "string" && IX) { const r = IX.rows.find((x) => x.id === o.bankId); if (r) std = r.std; }
        if (std && IX && IX.stds[std]) { into[std] = (into[std] || 0) + 1; if (o.q) byQ[normQ(o.q)] = std; }
        Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === "object") walk(o[k], into, depth + 1); });
    };
    walk(l, all, 0); walk(d, today, 0);
    if (d && typeof d.std === "string" && IX && IX.stds[d.std]) today[d.std] = (today[d.std] || 0) + 99;
    return { all, today, byQ };
}
/** This week's standards, today's first, then the most used: [{ code, topic, today }]. */
function weekStds() {
    if (!IX) return [];
    const { all, today } = weekStdInfo();
    const rank = (c) => (today[c] || 0) * 1000 + (all[c] || 0);
    return Array.from(new Set(Object.keys(today).concat(Object.keys(all)))).sort((a, b) => rank(b) - rank(a) || IX.stds[a].order - IX.stds[b].order)
        .slice(0, 6).map((code) => ({ code, topic: IX.stds[code].topic, today: !!today[code] }));
}
/** The standard and level of a check-in's problem, or null when no standard can be found. */
function stdOfCi(ci) {
    if (!IX || !ci || !ci.q) return null;
    const r = ci.id ? IX.rows.find((x) => x.id === ci.id) : null;
    if (r) return { std: r.std, lvl: r.lvl || 2 };
    const info = weekStdInfo(), byQ = info.byQ[normQ(ci.q)];
    if (byQ) return { std: byQ, lvl: 2 };
    const t = Object.keys(info.today).sort((a, b) => info.today[b] - info.today[a])[0];
    return t ? { std: t, lvl: 2, guess: 1 } : null;
}
/** A fresh problem from standard std at level lvl: not on screen now, not shown already this session when another is left. */
/** A "Which graph / which equation…" question only makes sense with its answer choices, and Chromebooks get a typed answer. */
const needsChoices = (it) => Array.isArray(it.choices) && it.choices.length > 1 && /\bwhich\b|\bselect\b|\bchoose\b|following/i.test(it.q);
/** A bank problem that can be a quick vote: 2 to 5 short choices, the key among them, no pictures, no "all of the above".
    Its choices come back shuffled, so the key isn't always A. */
function voteOf(it) {
    const ch = Array.isArray(it.choices) ? it.choices.map((c) => PC.bankText(c).replace(/\s{2,}/g, " ").trim()) : [], a = PC.bankText(it.a).replace(/\s{2,}/g, " ").trim();
    if (ch.length < 2 || ch.length > 5 || new Set(ch).size !== ch.length || !ch.includes(a)) return null;
    if (ch.some((c) => !c || c.length > 80 || /\[\[/.test(c) || /^[A-E]$/.test(c) || /\b(all|none|both) of (the|these)\b/i.test(c))) return null;
    const sh = ch.slice(); for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
    return { ch: sh, a };
}
function pickFresh(std, lvl, not, vote) {
    if (vote === 2 && !NX) return null;
    if (!IX) return null;
    // never the problem that's out now, the one on Up next or one still coming in today's plan, even under another bank id
    const same = new Set([H && H.ci && H.ci.q, swap.q].concat(dayProblems().map((x) => x.q)).filter(Boolean).map(normQ));
    const ok = (x) => x.std === std && x.lvl === lvl && x.id !== not && !/\[\[/.test(x.item.q) && !same.has(normQ(x.item.q)) && (vote === 2 ? NX.has(x.id) : vote ? !!voteOf(x.item) : !needsChoices(x.item));
    let pool = IX.rows.filter((x) => ok(x) && !swapSeen.has(x.id));
    if (!pool.length) { IX.rows.filter(ok).forEach((x) => swapSeen.delete(x.id)); pool = IX.rows.filter(ok); }
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
}
function setSwap(std, lvl, from, not, how, vote) {
    const r = pickFresh(std, lvl, not || swap.id, vote);
    if (!r) { toast("No more " + (LEVEL_NAMES[lvl] || "").toLowerCase() + (vote === 2 ? " problems with worked steps" : vote ? " problems with answer choices" : " problems") + " for " + std + "."); return; }
    const o = PC.fromFind(r.item); if (!o) return;
    let w = vote === 2 ? NX.get(r.id) : null;
    if (w && A.walkEdits) w = WB.withEdits(w, A.walkEdits(r.id));   // the teacher's own why lines, as Show Steps has them
    const nx = w ? NS.stopOf(w) : null; if (vote === 2 && !nx) return;
    const v = nx ? { ch: nx.ch, a: nx.a } : vote ? voteOf(r.item) : null; if (vote && !v) return;
    swapSeen.add(r.id);
    Object.assign(swap, { std, lvl, id: o.id, q: o.q.replace(/\s{2,}/g, " ").trim(), a: v ? v.a : o.a, al: v ? [] : o.al, from, how: how || "", ci: H && H.ci ? H.ci.n : 0, vote: v ? 1 : 0, ch: v ? v.ch : null,
        ws: nx ? nx.work : null, mv: nx ? nx.move : "", wy: nx ? nx.why : "" });
    panelSig = ""; drawNotesPanel(true);
    // a long word problem can push Send now below the fold on a Chromebook: bring the whole card into view
    const up = document.querySelector("#notesPanel .lnupnext"); if (up && up.scrollIntoView) up.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function clearSwap() { Object.assign(swap, { std: "", lvl: 0, id: "", q: "", a: "", al: [], from: "", how: "", ci: 0, vote: 0, ch: null, ws: null, mv: "", wy: "" }); panelSig = ""; drawNotesPanel(true); }
function sendSwap(only) {
    if (!swap.q) return;
    const ci = H.ci, o = { q: swap.q, a: swap.a, al: swap.al, id: swap.id, snt: 1, ch: swap.vote ? swap.ch : null, ws: swap.ws, mv: swap.mv, wy: swap.wy };
    if (only && ci) { const ids = PC.notYet(ci, Object.keys(H.players)); if (!ids.length) return; o.to = ids; o.again = ci.n; }
    if (startCheck(o)) { toast(swap.vote ? (only ? "The vote went to the students who didn't get it." : "The vote is on every Chromebook.") : only ? "Sent to the students who didn't get it." : "Sent to every Chromebook."); clearSwap(); }
}
const SW_ICON = { down: "M12 5v14M6 13l6 6 6-6", up: "M12 19V5M6 11l6-6 6 6", again: "M4 12a8 8 0 0 1 14-5.3M20 4v5h-5M20 12a8 8 0 0 1-14 5.3M4 20v-5h5" };
function swIcon(k) { const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); const pa = document.createElementNS(ns, "path"); pa.setAttribute("d", SW_ICON[k]); s.append(pa); return s; }
/** Under the check-in: Easier, Another, Harder, and the Up next card once one is picked. */
function swapBox(p, ci) {
    if (!ci || ci.ex || ci.wb || !ci.q) return;
    if (!bankIx()) return;
    const at = stdOfCi(ci); if (!at) return;
    const box = el("div", "lnswap");
    if (ci.ws) nextIx();
    box.append(el("p", "lnswaph", (ci.vote ? "Swap this vote · " : "Swap this problem · ") + at.std));
    const row = el("div", "lnswapr");
    [["down", "Easier", Math.max(1, at.lvl - 1)], ["again", "Another", at.lvl], ["up", "Harder", Math.min(3, at.lvl + 1)]].forEach(([ic, label, lv]) => {
        const on = swap.from === "swap" && swap.ci === ci.n && swap.how === label, end = (ic === "down" && at.lvl === 1) || (ic === "up" && at.lvl === 3);
        const b = btn("lnswapb" + (on ? " on" : ""), null, () => setSwap(at.std, lv, "swap", ci.id, label, kindOf(ci)));
        if (end) { b.disabled = true; b.title = ic === "down" ? "This is already an on-ramp problem" : "This is already a stretch problem"; }
        const t = el("span", "lnswapt"); t.append(swIcon(ic), el("b", null, label));
        b.append(t, el("small", null, LEVEL_NAMES[lv]));
        if (!end) b.title = label + ": a " + LEVEL_NAMES[lv].toLowerCase() + " problem from " + at.std;
        row.append(b);
    });
    box.append(row);
    if (at.guess) box.append(el("p", "gpnote", at.std + " is today's standard in your plan."));
    p.append(box);
    if (swap.q && swap.from === "swap" && swap.ci === ci.n) upNext(p, ci, true);
}
/** The picked problem: what will go, and the buttons that send it. */
function upNext(p, ci, followUp) {
    const box = el("div", "lnready lnupnext");
    const top = el("small", null, "Up next"); top.append(el("span", "lnlvlchip l" + swap.lvl, LEVEL_NAMES[swap.lvl] + " · " + swap.std)); box.append(top);
    box.append(mathEl("p", "gpq", swap.q));
    if (swap.ws) { const wk = el("div", "lnsofar"); wk.append(el("small", null, "Work so far")); swap.ws.forEach((t) => wk.append(mathEl("p", "lnwl", t))); box.append(wk); }
    if (swap.vote) {
        const ol = el("div", "lnupch"); swap.ch.forEach((c, i) => { const r = el("p", "lnupc" + (c === swap.a ? " key" : "")); r.append(el("i", "lnvlet", LETTERS[i])); r.append(V.mathText(c)); if (c === swap.a) r.append(el("em", null, "Key")); ol.append(r); });
        box.append(ol);
    } else box.append(el("small", null, swap.a ? "Key: " + swap.a : "No key: you mark each answer from its work."));
    const row = el("div", "lnupbtns");
    row.append(btn("btn go", swap.vote ? "Start the vote" : "Send now", () => sendSwap(false)));
    const ny = followUp && ci ? PC.notYet(ci, Object.keys(H.players)).length : 0;
    const judged = ci && !!(ci.a || Object.values(ci.res || {}).some((r) => r.ok != null));
    if (followUp && ny && judged && ny < Object.keys(H.players).length) row.append(btn("btn ghost", "Only the " + ny + " not yet", () => sendSwap(true)));
    else row.append(btn("btn ghost", "Another", () => setSwap(swap.std, swap.lvl, swap.from, swap.id, swap.how, kindOf(swap))));
    const x = btn("lnx lnupx", null, clearSwap); x.append(icon("x")); x.setAttribute("aria-label", "Don't send this one"); x.title = "Don't send this one"; top.append(x);
    box.append(row); p.append(box);
}
/** Send tab, This week: each of this week's standards with its three levels. A tap shows a fresh problem; Send sends it. */
function weekList(p, vote) {
    if (!bankIx()) { p.append(el("p", "gpnote", "Loading the problem bank…")); return; }
    if (vote === 2 && !nextIx()) { p.append(el("p", "gpnote", "Loading the worked steps…")); return; }
    const list = weekStds(), from = vote ? "vote" : "week";
    if (!list.length) { p.append(el("p", "gpnote", "This week's plan has no standards from the problem bank. Use Bank to search any standard.")); return; }
    p.append(el("p", "gpnote", vote === 2 ? "Every Chromebook gets the problem and the work so far, then picks the next line from four and says how sure. The board shows the votes live, with no names. Pick a level:"
        : vote ? "Every Chromebook gets the answer choices to tap and says how sure. The board shows the votes live, with no names. Pick a level:" : "Tap a level for a fresh problem from that standard, then send it."));
    // a vote needs problems with answer choices (or, for the next step, worked steps to stop on): a level with none is greyed out, a standard with none is left off
    const votable = (code, lv) => IX.rows.some((x) => x.std === code && x.lvl === lv && !/\[\[/.test(x.item.q) && (vote === 2 ? NX.has(x.id) : voteOf(x.item)));
    if (vote && !list.some((s) => [1, 2, 3].some((lv) => votable(s.code, lv)))) {
        p.append(el("p", "gpnote", vote === 2 ? "None of this week's standards has worked steps to stop on. The next step works on one-variable equations and inequalities." : "None of this week's standards has problems with answer choices."));
        return;
    }
    list.forEach((s) => {
        if (vote && ![1, 2, 3].some((lv) => votable(s.code, lv))) return;
        const box = el("div", "lnwkstd" + (s.today ? " today" : ""));
        const t = el("p", "lnwkt"); t.append(el("b", null, s.code), el("span", null, s.topic)); if (s.today) t.append(el("i", "lnwktag", "Today")); box.append(t);
        const row = el("div", "lnswapr");
        [1, 2, 3].forEach((lv) => {
            const on = swap.from === from && swap.std === s.code && swap.lvl === lv;
            const b = btn("lnswapb" + (on ? " on" : ""), null, () => setSwap(s.code, lv, from, "", "", vote));
            b.append(el("b", null, ["", "Easier", "On level", "Harder"][lv]));
            if (vote && !votable(s.code, lv)) { b.disabled = true; b.title = "No " + LEVEL_NAMES[lv].toLowerCase() + (vote === 2 ? " problems with worked steps for " : " problems with answer choices for ") + s.code; }
            row.append(b);
        });
        box.append(row);
        if (swap.q && swap.from === from && swap.std === s.code) upNext(box, null, false);
        p.append(box);
    });
}

/* ---------- The own-pace ladder (Eddie, 2026-12-02: "own-pace ladder after an example (right -> harder, not yet -> easier)";
   2026-12-03 "Yes" to building it as a preview) ----------
   One standard from this week's plan. Every student gets their own problem from the bank, starting on level. Right moves them
   up a level (on-ramp, on level, stretch); a miss gets one more try, and a second miss shows the answer and moves them down
   with an easier one. Each answer is checked here, on the Remote, like a check-in: the room never has a key, and each student's
   own problem goes only to their own device. The Remote shows where everyone is; the board is unchanged. */
let LACC = null;
function ladLoad() {
    if (LACC) return;
    LACC = {};
    acceptedP = acceptedP || import("../data/stdbank/accepted.js?v=1").then((m) => m.default, () => ({}));
    acceptedP.then((m) => { LACC = m || {}; }, () => {});
}
/** A problem for one student: standard std at level lv (the nearest level that has one), one they haven't had. */
/** Typed answers only: a number, an expression or a word or two, never a sentence to type. */
function ladShort(a) { a = String(a || "").trim(); return !!a && a.length <= 24 && a.split(/\s+/).length <= 3 && !/[.!?]$/.test(a.replace(/\d\.$/, "")); }
function ladPick(std, lv, seen) {
    if (!IX) return null;
    const ok = (x) => x.std === std && !/\[\[/.test(x.item.q) && !needsChoices(x.item) && ladShort(x.item.a);
    const all = IX.rows.filter(ok);
    for (const l of [lv, lv === 1 ? 2 : lv - 1, lv === 3 ? 1 : lv + 1, 1, 2, 3]) {
        let pool = all.filter((x) => (x.lvl || 2) === l && !seen.includes(x.id));
        if (!pool.length) pool = all.filter((x) => (x.lvl || 2) === l && x.id !== seen[seen.length - 1]);
        if (!pool.length) continue;
        const r = pool[Math.floor(Math.random() * pool.length)], o = PC.fromFind(r.item); if (!o) continue;
        return { id: o.id, q: o.q.replace(/\s{2,}/g, " ").trim(), a: o.a, al: o.al, lv: l };
    }
    return null;
}
/** After the Remote reloads, the bank loads again: students waiting for a problem get one. */
function ladFill() {
    const L = H && H.lad; if (!L || !L.open || !hosting) return;
    const s = new Set(); Object.keys(L.res).forEach((id) => { const r = L.res[id]; if (!r.cur && P(id)) { r.k--; ladNext(r, r.lv); if (r.cur) s.add(id); } });
    if (s.size) flush(s);
}
function ladNext(r, lv) {
    if (!IX) bankIx();
    const L = H.lad, c = ladPick(L.std, lv, r.seen);
    r.cur = c; r.lv = c ? c.lv : lv; r.k++; r.tries = 0;
    if (c) r.seen = r.seen.concat([c.id]).slice(-40);
}
function ladJoin(id) {
    const L = H.lad, r = L.res[id] = { lv: 2, k: 0, cur: null, tries: 0, right: 0, miss: 0, top: 0, seen: [], fb: null, hist: [], at: Date.now() };
    ladNext(r, 2); return r;
}
function ladWrongs(c) { const x = IX && IX.rows.find((z) => z.id === c.id); return x ? (x.item.choices || []).filter((v) => v !== x.item.a && !/^[A-E]$/.test(String(v).trim())).slice(0, 6) : []; }
function ladAnswer(r, y) {
    if (!y) return;
    const c = r.cur, ok = V.sameAnswer(y, c.a, c.al, (LACC && LACC[c.id]) || [], ladWrongs(c));
    r.at = Date.now();
    if (ok) {
        r.right++; r.miss = 0; r.hist = r.hist.concat([{ lv: c.lv, ok: 1 }]).slice(-30);
        const up = Math.min(3, c.lv + 1);
        if (c.lv === 3) r.top++;
        ladNext(r, up);
        r.fb = { ok: 1, y, up: r.lv > c.lv ? r.lv : 0, n: r.k };
    } else if (!r.tries) {
        r.tries = 1; r.fb = { ok: 0, y, again: 1, n: r.k };
    } else {
        r.miss++; r.hist = r.hist.concat([{ lv: c.lv, ok: 0 }]).slice(-30);
        const down = Math.max(1, c.lv - 1);
        ladNext(r, down);
        r.fb = { ok: 0, y, a: c.a, q: c.q, down: r.lv < c.lv ? r.lv : 0, n: r.k };
    }
}
function startLadder(std) {
    if (!H || !running() || !bankIx()) return;
    if (H.ci && H.ci.open) closeCheck(true);
    ladLoad();
    const n = (H.lad ? H.lad.n : 0) + 1;
    H.lad = { n, std, t: IX.stds[std] ? IX.stds[std].topic : "", open: true, t0: Date.now(), t1: 0, res: {} };
    Object.keys(H.players).forEach((id) => ladJoin(id));
    H.stp = null; H.board = ""; H.show = null; H.cmp = null; peek = ""; note = ""; clearSwap();
    open = true; tab = "now"; flush(everyone()); saveSoon(true);
    toast("Every Chromebook has its own " + std + " problem.");
}
function endLadder(quiet) {
    const L = H && H.lad; if (!L || !L.open) return;
    L.open = false; L.t1 = Date.now(); endArm = 0;
    if (!quiet) { flush(everyone()); saveSoon(true); }
}
/** Send tab, Ladder: this week's standards, each with Start a ladder. */
function ladderList(p) {
    if (!bankIx()) { p.append(el("p", "gpnote", "Loading the problem bank…")); return; }
    const list = weekStds().filter((s) => IX.rows.filter((x) => x.std === s.code && !/\[\[/.test(x.item.q) && !needsChoices(x.item) && ladShort(x.item.a)).length >= 4);
    p.append(el("p", "gpnote", "Each student works at their own pace on their own problem. Right moves them up a level. Two misses show the answer and move them down to an easier one. You see where everyone is."));
    if (!list.length) { p.append(el("p", "gpnote", "This week's plan has no standards from the problem bank. Use Bank to search any standard.")); return; }
    list.forEach((s) => {
        const box = el("div", "lnwkstd lnladstd" + (s.today ? " today" : ""));
        const t = el("p", "lnwkt"); t.append(el("b", null, s.code), el("span", null, s.topic)); if (s.today) t.append(el("i", "lnwktag", "Today")); box.append(t);
        const go = btn("btn go lnladgo", null, () => startLadder(s.code)); go.append(ladIcon(), el("span", null, "Start a ladder"));
        box.append(go); p.append(box);
    });
}
function ladIcon() { const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); const pa = document.createElementNS(ns, "path"); pa.setAttribute("d", "M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"); s.append(pa); return s; }
/** Check-in tab while a ladder runs: the clock, End, and each level with who is on it. */
function ladderPanel(p, head) {
    const L = H.lad, ids = Object.keys(L.res).filter((id) => P(id));
    const bar = el("div", "lnbar"), row = el("div", "gptimer"), tl = el("b", null, "Ladder · " + L.std + " · "), c = el("span"); c.id = "lnClock"; tl.append(c);
    row.append(tl, btn("btn go", "End the ladder", () => endLadder(false))); bar.append(row);
    bar.append(el("p", "gpnote", L.t));
    const tot = ids.reduce((a, id) => a + L.res[id].right, 0), stuck = ids.filter((id) => L.res[id].miss >= 2 && L.res[id].lv === 1);
    const nums = el("div", "lncounts");
    [[ids.filter((id) => L.res[id].lv === 3).length, "On stretch", "ok"], [tot, "Right so far", "ok"], [stuck.length, "Need you", stuck.length ? "no" : "mid"]].forEach(([v, t, cls]) => { const s = el("span", cls); s.append(el("b", null, String(v)), el("small", null, t)); nums.append(s); });
    bar.append(nums); head.append(bar);
    if (!ids.length) { p.append(el("p", "gpnote", "Students who join get their own problem.")); return; }
    p.append(wallBtn());
    if (stuck.length) p.append(el("p", "gpnote lnwarn", "Missed 2 in a row on the on-ramp: " + stuck.map((id) => P(id).nm).sort().join(", ")));
    const lad = el("div", "lnladder");
    [3, 2, 1].forEach((lv) => {
        const on = ids.filter((id) => L.res[id].lv === lv).sort((a, b) => L.res[b].right - L.res[a].right || P(a).nm.localeCompare(P(b).nm));
        const rung = el("div", "lnrung l" + lv), top = el("div", "lnrungh");
        top.append(el("b", null, LEVEL_NAMES[lv]), el("span", null, on.length + (on.length === 1 ? " student" : " students")));
        rung.append(top);
        const chips = el("div", "lnrungc");
        on.forEach((id) => {
            const r = L.res[id], ch = el("span", "lnladchip" + (r.tries ? " retry" : "") + (r.miss >= 2 ? " stuck" : ""));
            ch.append(el("b", null, P(id).nm), el("small", null, r.right + " right"));
            ch.title = P(id).nm + ": " + r.right + " right" + (r.tries ? ", on a second try" : "") + (r.cur ? " · now: " + r.cur.q : "");
            chips.append(ch);
        });
        if (!on.length) chips.append(el("small", "lnrunge", "Nobody yet"));
        rung.append(chips); lad.append(rung);
    });
    p.append(lad);
    p.append(el("p", "gpnote", "Names show only here. Sending a problem or a vote ends the ladder."));
}

function setupPanel(p) {
    p.append(el("p", "gpnote", "Students follow the guided notes on their Chromebooks: they tap their name, see the notes card from the board, and at a check-in solve the problem on a work pad and submit. You see right away who has it and who doesn't. Names show only here, never on the board."));
    const row = (label, ctl) => { const l = el("label", "gpchk vrfield"); l.append(el("span", null, label), ctl); return l; };
    const nm = el("select"); [["roster", "Tap their name from my class list"], ["typed", "Type their name"]].forEach(([v, t]) => { const o = el("option", null, t); o.value = v; nm.append(o); }); nm.value = choice.names; nm.onchange = () => { choice.names = nm.value; panelSig = ""; };
    p.append(row("Students", nm));
    if (choice.names === "roster") p.append(el("p", "gpnote", "Names show as first name and last initial (" + A.S.period + " period's list on the Rosters page)."));
    // Dec 15 (Eddie): full screen for student activities (js/fullGate.js)
    { const l = el("label", "gpchk"), i = el("input"); i.type = "checkbox"; i.checked = choice.fs !== false;
      i.onchange = () => { choice.fs = i.checked; try { localStorage.setItem("anchorboard-notes-fs", i.checked ? "1" : "0"); } catch (e) { /* ok */ } };
      l.append(i, el("span", null, "Students stay in full screen (a Chromebook covers the notes until they tap back in; holding Esc still gets out)")); p.append(l); }
    const go = btn("btn go", busy === "open" ? "Starting…" : "Start live notes for " + A.S.period + " period", openRoom); go.disabled = !!busy; p.append(go);
    if (CODES[A.S.period]) p.append(el("p", "gpnote", A.S.period + " period's class link: " + classLink(CODES[A.S.period])));
}
function sortIds(ci) {
    const rank = (id) => { const r = ci.res[id]; if (r && r.help && ci.open) return 0; if (!r || r.none) return ci.open ? 3 : 1; return r.ok === false ? 1 : r.ok == null ? 2 : 4; };
    return PC.forIds(ci, roster().map((x) => x.id)).sort((a, b) => rank(a) - rank(b) || P(a).nm.localeCompare(P(b).nm));
}
/** The tool on the students' screens for an open check-in: change it, add one, or take it away. */
function toolRow(p, ci) {
    const row = el("div", "lntoolrow"), sel = el("select", "lntool"); sel.setAttribute("aria-label", "Tool on the students' screens");
    [["", ci.ex ? "Close the tool" : "No tool"]].concat(PC.SEND_TOOLS).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; sel.append(o); });
    sel.value = ci.tool || ""; sel.onchange = () => setTool(sel.value);
    const l = el("label", "gpchk vrfield"); l.append(el("span", null, ci.ex ? "On their screens" : "Tool beside the problem"), sel); row.append(l); p.append(row);
}
/** A tool sent on its own: students explore it, nothing to submit. */
function explorePanel(p, ci) {
    const ids = PC.forIds(ci, Object.keys(H.players));
    const top = el("div", "gptimer"), t = el("b", null, "Exploring · "), c = el("span"); c.id = "lnClock"; t.append(c); top.append(t);
    top.append(btn("btn go", "Close the tool", () => closeCheck(false)));
    p.append(top);
    const card = el("div", "lnexplore"); card.append(el("b", null, PC.TOOL_NAMES[ci.tool] || "Tool"), el("small", null, "Open on " + ids.length + (ids.length === 1 ? " Chromebook" : " Chromebooks") + ". Each student has their own copy" + (ci.ts ? ", starting from your panel's setup." : ".")));
    p.append(card);
    toolRow(p, ci);
}
/** Grouped answers: "12 said 7, 5 said −7". Tap a group for who sent it and their work. */
function groupsBox(p, ci) {
    const ids = PC.forIds(ci, Object.keys(H.players)), gs = PC.answerGroups(ci.res, ids, (a, b) => V.sameAnswer(a, b) || V.sameAnswer(b, a));
    if (!gs.length) return gs;
    const max = Math.max(...gs.map((g) => g.n)), box = el("div", "lngroups");
    box.append(el("p", "gph sm", "Answers (" + gs.reduce((a, g) => a + g.n, 0) + ")"));
    gs.forEach((g) => {
        const key = g.blank ? "\u0000" : g.y, isOpen = gOpen === key, st = g.ok === true ? "ok" : g.ok === false ? "no" : "mid";
        const b = btn("lngrp " + st + (isOpen ? " on" : ""), null, () => { gOpen = isOpen ? null : key; panelSig = ""; drawNotesPanel(true); });
        b.setAttribute("aria-expanded", String(isOpen));
        const label = el("span", "lngy"); if (g.blank) label.append("Work only, no answer"); else label.append(V.mathText(g.y));
        const bar = el("span", "lngbar"); const fill = el("i"); fill.style.width = Math.round(g.n / max * 100) + "%"; bar.append(fill);
        b.append(el("span", "lngmk", st === "ok" ? "✓" : st === "no" ? "✗" : "?"), label, bar, el("b", "lngn", String(g.n)));
        b.setAttribute("aria-label", (g.blank ? "Work only" : g.y) + ": " + g.n + (g.n === 1 ? " student" : " students") + ({ ok: ", right", no: ", not yet", mid: ", to check" })[st]);
        box.append(b);
        if (isOpen) {
            const more = el("div", "lngmore"), names = el("div", "lnnames");
            g.ids.forEach((id) => { const x = P(id); if (!x) return; const nb = btn("lnname" + (peek === id ? " arm" : ""), x.nm, () => { peek = peek === id ? "" : id; panelSig = ""; drawNotesPanel(true); }); names.append(nb); });
            more.append(names);
            const r = el("div", "gpbtns");
            if (!g.blank) { if (g.ok !== true) r.append(btn("gpok", "Count it right", () => markGroup(g, true))); if (g.ok !== false) r.append(btn("gpno", "Mark not yet", () => markGroup(g, false))); }
            const withPad = g.ids.filter((id) => { const pd = padOf(id); return pd && pd.img && +pd.iq === ci.n; });
            if (withPad.length >= 2) r.append(btn("btn ghost", "Compare two of these", () => { cmp = withPad.slice(0, 2); panelSig = ""; drawNotesPanel(true); }));
            more.append(r); box.append(more);
        }
    });
    p.append(box);
    return gs;
}
/** The counts and the percent right: in the check-in bar at the top of the panel, which stays put. */
function countsBox(p, ci, live) {
    const c = counts(ci);
    const box = el("div", "lncounts");
    const k = (n, label, cls) => { const s = el("span", cls); s.append(el("b", null, String(n)), el("small", null, label)); box.append(s); };
    if (ci.a || c.ok || c.no) { k(c.ok, "Got it", "ok"); k(c.no, "Not yet", "no"); }
    else k(c.in, "Sent", "ok");
    if (c.open && (ci.a || c.ok || c.no)) k(c.open, "To check", "mid");
    k(c.wait, live ? (ci.vote ? "Not voted" : "Working") : "Didn't send", "mid");
    p.append(box);
    // Dec 2 (Eddie): the percent right and wrong, of the answers marked so far.
    const line = [];
    if (c.ok + c.no) { const pc = Math.round(c.ok / (c.ok + c.no) * 100); line.push(pc + "% got it right", (100 - pc) + "% not yet"); }
    if (c.help) line.push(c.help + " stuck");
    if (!live && ci.tell !== "now") line.push("students now see their result");
    if (line.length) { const l = el("p", "lnpct"); line.forEach((t, i) => { const s = el("span", /stuck/.test(t) ? "bad" : null, t); if (i) l.append(" · "); l.append(s); }); p.append(l); }
}
const SURE = ["", "Guessing", "Kind of sure", "Sure"];
/** A quick vote on the Remote: each choice, how many picked it and how many of them were sure, the key marked. */
function voteBox(p, ci) {
    const v = voteCounts(ci), max = Math.max(1, ...v.n), box = el("div", "lngroups lnvotes");
    box.append(el("p", "gph sm", (ci.ws ? "Next-line votes (" : "Votes (") + v.in + " of " + v.of + ")"));
    if (ci.ws) {
        const wk = el("div", "lnsofar"); wk.append(el("small", null, "Work so far")); ci.ws.forEach((t) => wk.append(mathEl("p", "lnwl", t)));
        if (ci.mv) { const mv = el("p", "lnvmove"); mv.append(el("b", null, "Next: "), ci.mv); wk.append(mv); }
        box.append(wk);
    }
    ci.ch.forEach((c, i) => {
        const right = i === ci.ak, row = el("div", "lngrp lnvr" + (right ? " ok" : ""));
        const label = el("span", "lngy"); label.append(el("i", "lnvlet", LETTERS[i])); label.append(V.mathText(c));
        const bar = el("span", "lngbar"); const fill = el("i"); fill.style.width = Math.round(v.n[i] / max * 100) + "%"; bar.append(fill);
        row.append(el("span", "lngmk", right ? "✓" : ""), label, bar, el("b", "lngn", String(v.n[i])));
        if (v.n[i]) row.append(el("small", "lnvsure", v.sure[i] + " sure"));
        row.setAttribute("aria-label", LETTERS[i] + ", " + c + ": " + v.n[i] + (v.n[i] === 1 ? " vote" : " votes") + (right ? ", the right answer" : ""));
        box.append(row);
    });
    const tell = [];
    if (v.sureWrong) tell.push(v.sureWrong + " sure but not right");
    if (v.guessRight) tell.push(v.guessRight + " right but guessing");
    if (tell.length) box.append(el("p", "lnpct lnvtell", tell.join(" · ")));
    p.append(box);
    return [1];
}
function results(p, ci, live) {
    const gs = ci.vote ? voteBox(p, ci) : groupsBox(p, ci);
    if (!ci.vote && !ci.cm && Object.keys(H.players).length) p.append(wallBtn());
    // What the board shows: the count, the answers with no names, or two students' work side by side
    const brow = el("div", "lnboardrow"); brow.append(el("span", "lnbl", "On the board"));
    const seg = el("div", "lnseg"); brow.append(seg);
    const opt = (what, label, on, fn) => { const b = btn("lnsegb" + (on ? " on" : ""), label, fn); b.setAttribute("aria-pressed", String(on)); seg.append(b); };
    opt("", "Nothing", !H.board, () => setBoard("", null));
    opt("ring", ci.open ? "Count" : "Results", H.board === "ring", () => setBoard("ring", null));
    if (gs.length) opt("groups", ci.vote ? "Votes" : "Answers", H.board === "groups", () => { H.gk = false; setBoard("groups", null); });
    p.append(brow);
    if (H.board === "groups") p.append(check(ci.ws ? "Show the right line and the move on the board" : ci.vote ? "Show the right choice on the board" : "Show which answer is right on the board", !!H.gk, (v) => { H.gk = v; changed(true); }, ci.vote ? "Off: the class sees how many picked each choice, and talks about which is right." : "Off: the class sees every answer and how many gave it, and talks about which is right."));
    if (cmp.length) compareBar(p, ci);
    const brow2 = el("div", "gpbtns");
    if (!ci.open) brow2.append(btn("btn ghost", "Copy results", () => copyResults(ci)));
    if (brow2.childNodes.length) p.append(brow2);
    const grid = el("div", "lngrid");
    sortIds(ci).forEach((id) => {
        const x = P(id), r = ci.res[id], pad = padOf(id), has = r && !r.none;
        const st = !has ? (r && r.help && ci.open ? "help" : "wait") : r.help && ci.open ? "help" : r.ok === true ? "ok" : r.ok === false ? "no" : "mid";
        const b = btn("lntile " + st + (H.show && H.show.id === id ? " on" : "") + (cmp.includes(id) ? " cmp" : ""), null, () => { peek = peek === id ? "" : id; panelSig = ""; drawNotesPanel(true); });
        if (pad && pad.img && +pad.iq === ci.n) { const im = el("img"); im.src = pad.img; im.alt = ""; b.append(im); } else b.append(el("span", "lnnone", has ? (ci.vote ? "Voted" : "No work") : ci.open ? (ci.vote ? "Voting…" : "Working…") : r && r.uf ? "Not finished" : "Didn't send"));
        const mk = st === "ok" ? "✓ " : st === "no" ? "✗ " : st === "help" ? "! " : st === "mid" ? "? " : "";
        const lab = el("small", "lntn", mk + x.nm); b.append(lab);
        if (has && r.y && ci.vote) { const i = ci.ch.indexOf(r.y); b.append(el("span", "lnty", (i >= 0 ? LETTERS[i] : r.y) + (r.s ? " · " + SURE[r.s] : ""))); }
        else if (has && r.y) { const y = el("span", "lnty"); y.append(V.mathText(r.y)); b.append(y); }
        else if (r && r.uf) { b.append(el("span", "lnty lnuf", r.uy ? "Not finished: " + r.uy : "Not finished")); }
        b.setAttribute("aria-label", x.nm + ": " + (r && r.uf ? "not finished" : ({ ok: "got it", no: "not yet", help: "stuck", mid: "sent, to check", wait: ci.open ? "working" : "didn't send" })[st]) + (has && r.y ? ", answered " + r.y : ""));
        grid.append(b);
    });
    p.append(grid);
    if (!Object.keys(H.players).length) p.append(el("p", "gpnote", "No students have joined."));
}
/** Two students picked to compare: put their work side by side on the board, as Work A and Work B, with no names. */
function compareBar(p, ci) {
    const box = el("div", "lncmp");
    box.append(el("b", null, "Compare: " + cmp.map((id, i) => "ABC"[i] + " " + (P(id) ? P(id).nm : "")).join(" · ")));
    const row = el("div", "gpbtns");
    if (cmp.length === 2) row.append(btn("btn go", H.board === "compare" && H.cmp && H.cmp.join() === cmp.join() ? "On the board" : "Side by side on the board", () => compareOnBoard(cmp)));
    else row.append(el("small", "gpnote", "Pick one more: tap a student, then Compare."));
    row.append(btn("btn ghost", "Clear", () => { cmp = []; if (H.board === "compare") setBoard("ring", null); else { panelSig = ""; drawNotesPanel(true); } }));
    box.append(row, el("p", "gpnote", "The board shows Work A and Work B. Names stay on your Remote."));
    p.append(box);
}
/** After a check-in: a fresh try, or Show Steps, for only the students who didn't get it. */
function followUps(p, ci) {
    if (ci.ex || ci.wb) return;
    const ny = PC.notYet(ci, Object.keys(H.players)).length, judged = !!(ci.a || Object.values(ci.res).some((r) => r.ok != null));
    const box = el("div", "lnfollowup"); box.append(el("p", "gph sm", "Follow up"));
    const row = el("div", "gpbtns");
    if (judged && ny) row.append(btn("btn go", "Try again: the " + ny + " who didn't get it", () => tryAgain(ci)));
    const sc = stpCache[ci.n] || stepsFor(ci);
    const on = H.stp && H.stp.n === ci.n;
    if (on) {
        box.append(el("p", "gpnote", "Show Steps is on " + (Array.isArray(H.stp.to) ? H.stp.to.length + (H.stp.to.length === 1 ? " screen" : " screens") : "every screen") + "."));
        row.append(btn("btn ghost", "Take Show Steps off", stopSteps));
    } else if (!sc.done) box.append(el("p", "gpnote", "Getting Show Steps ready…"));
    else if (sc.w || sc.h.length) {
        const what = sc.w ? "Show Steps" : "The hint steps";
        if (judged && ny) row.append(btn("btn ghost", what + " to the " + ny + " who didn't get it", () => sendSteps(ci, false)));
        row.append(btn("btn ghost", what + " to everyone", () => sendSteps(ci, true)));
        if (!sc.w) box.append(el("p", "gpnote", "This problem has no worked example yet, so students get the bank's hint lines."));
    } else box.append(el("p", "gpnote", "No worked steps for this problem. Go over it on the board."));
    if (!judged) box.append(el("p", "gpnote", "Mark the answers (or add a key next time) to follow up with only the students who didn't get it."));
    box.append(row); p.append(box);
}
function peekBox(p, ci, id) {
    const x = P(id), r = ci.res[id], pad = padOf(id), big = el("div", "vrpeek lnsheet");
    const top = el("div", "lnsheettop"), who = el("b", null, x.nm); if (r && r.y) { const y = el("span", "lnty"); y.append(V.mathText(r.y)); who.append(" answered ", y); }
    else if (r && r.uf) who.append(r.uy ? " had " + r.uy + " (not finished)" : " (not finished)");
    const shut = btn("lnx", null, () => { peek = ""; panelSig = ""; drawNotesPanel(true); }); shut.append(icon("x")); shut.setAttribute("aria-label", "Close " + x.nm + "'s work"); top.append(who, shut); big.append(top);
    if (pad && pad.img && +pad.iq === ci.n) { const im = el("img"); im.src = pad.img; im.alt = x.nm + "'s work"; big.append(im); } else big.append(el("p", "gpnote", "No work for this check-in."));
    const row = el("div", "gpbtns lnsheetbtns");
    if (r && (!r.none || r.uf)) { row.append(btn("gpok", "Mark right", () => mark(id, true)), btn("gpno", "Mark not yet", () => mark(id, false))); }
    if (pad && pad.img) row.append(btn("btn go", "Show on board", () => setBoard("work", id, false)), btn("btn ghost", "Show with name", () => setBoard("work", id, true)));
    if (pad && pad.img && +pad.iq === ci.n) row.append(btn("btn ghost", cmp.includes(id) ? "Don't compare" : "Compare", () => { cmp = cmp.includes(id) ? cmp.filter((z) => z !== id) : cmp.concat([id]).slice(-2); panelSig = ""; drawNotesPanel(true); }));
    if (H.board === "work" && H.show && H.show.id === id) row.append(btn("btn ghost", "Take it off the board", () => setBoard("ring", null)));
    big.append(row); p.append(big);
}
function rosterRows(p) {
    const list = roster(); if (!list.length) { p.append(el("p", "gpnote", "No students have joined yet.")); return; }
    const box = el("div", "lnnames"); list.forEach((x) => { const s = btn("lnname", x.nm, () => { if (confirmFree === x.id) { confirmFree = ""; removePlayer(x.id); } else { confirmFree = x.id; panelSig = ""; drawNotesPanel(true); } }); if (confirmFree === x.id) { s.textContent = "Tap to free " + x.nm; s.classList.add("arm"); } box.append(s); });
    p.append(el("p", "gpnote", "Joined (tap a name twice to free it for another device):"), box);
    // Dec 15: who left full screen, most first (js/fullGate.js). Changes nothing for the student.
    { const out = list.map((x) => ({ x, f: FSC.parse(x.fs) })).filter((o) => o.f).sort((a, b) => b.f.n - a.f.n || b.f.s - a.f.s);
      if (out.length) { const w = el("p", "gpnote lnwarn", "Left full screen: " + out.map((o) => o.x.nm + " " + o.f.n + "× (" + FSC.secs(o.f.s) + ")").join(", ")); w.title = "A web page can't lock full screen. This shows who stepped out of it. It changes nothing."; p.append(w); } }
    // Dec 14: Student view. Opens the first name; the frame has a list to switch to anyone else.
    { const sv = btn("btn ghost", "👀 Student view: watch a screen", () => openPeek("n", H.code, list[0].id, list)); sv.title = "See exactly what a student sees, live. Read only: nothing is saved."; p.append(sv); }
    if (H.mode === "roster") { const missing = H.names.filter((nm, i) => !(H.taken || []).includes(i)); if (missing.length) p.append(el("p", "gpnote", "Not in yet: " + missing.join(", "))); }
}
let confirmFree = "";
function pastList(p) {
    const box = el("details", "gpopts lnpast"); box.append(el("summary", null, "Today's check-ins (" + H.past.length + ")"));
    H.past.slice().reverse().forEach((ci) => {
        const c = counts(ci), row = el("div", "lnpastrow");
        const b = btn("lnpastq", null, () => { H.ci = ci; H.board = H.board === "work" ? "" : H.board; peek = ""; changed(true); });
        b.append(el("b", null, "#" + ci.n + " "), ci.wb ? "Whiteboard" : V.mathText(ci.q.length > 60 ? ci.q.slice(0, 60) + "…" : ci.q));
        row.append(b, el("small", null, (ci.a || c.ok || c.no ? c.ok + " of " + c.in + " got it" : c.in + " sent") + (c.no ? " · not yet: " + Object.keys(ci.res).filter((id) => ci.res[id].ok === false && P(id)).map((id) => P(id).nm).join(", ") : "")));
        box.append(row);
    });
    box.append(btn("btn ghost", "Copy all of today's results", () => copyResults(null)));
    p.append(box);
}
/** Results as plain text (tab separated, pastes into a spreadsheet). Kept on this device only. */
function copyResults(only) {
    const list = only ? [only] : H.past, ids = roster();
    const head = ["Student"].concat(list.map((ci) => ci.wb ? "Whiteboard " + ci.n : "Check-in " + ci.n)).join("\t");
    const rows = ids.map((x) => [x.nm].concat(list.map((ci) => { const r = ci.res[x.id]; return r && r.uf ? "not finished" + (r.uy ? " (" + r.uy + ")" : "") : !r || r.none ? "" : (r.ok === true ? "right" : r.ok === false ? "not yet" : "sent") + (r.y ? " (" + r.y + ")" : ""); })).join("\t"));
    const txt = [head].concat(rows).join("\n");
    try { navigator.clipboard.writeText(txt); note = "Copied. Paste it into a spreadsheet."; } catch (e) { note = "Could not copy on this device."; }
    panelSig = ""; drawNotesPanel(true);
}

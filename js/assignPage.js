/* ==========================================
   Anchor Board — Assignments, the teacher's page (assign.html).
   Build practice, quizzes and tests from the standards bank (or your own question sets), assign them with a code,
   watch who is trying, and send the results to Student Progress. Rules live in js/assignCore.js.

   Saved (private, teacher/{uid}/…):
     asg/index        the list           asg/a_<id>   one assignment with its key and a small results summary
     data/i_as<id>_<period> and progress/g_as<id>_<period>   the same Class Data + effort records Vault Raid writes,
                      so Student Progress picks assignments up with no store of its own
   Shared with students (asg/{code}, see firestore.rules): the title, the name list and the problems. Quizzes and
   tests go out without the key: this page checks them.
   ?demo: made-up students in this tab only, nothing is saved.
========================================== */
import * as C from "./assignCore.js?v=51";
import { templatesFor } from "./freshAll.js?v=4";   // Phase 6a: text and picture templates
import { withFigures, stripFigures } from "./figures.js?v=4";
import { namesOnly, indexEntry } from "./acapAssign.js?v=28";
import { sendToProgress } from "./asgSync.js?v=36";
import { pubList, pubKey } from "./pubAsg.js?v=3";
import { shelf, termOfAsg, termNow, archCount, delCount, canAgain, againCopy, cleanFolders, foldersIn, sections } from "./asgShelf.js?v=5";
import { SCHOOL_YEAR } from "./schoolCal.js?v=59";
import { cleanSetup, guessCat, spotsOf } from "./gradeCore.js?v=10";
import * as V from "./vaultCore.js?v=79";
import { loadStdBank, inClass, LEVELS } from "./stdBank.js?v=9";
import { STANDARDS } from "../data/standards.js?v=68";
import qrcode from "./vendor/qrcode.js?v=1";
import * as W from "./padWork.js?v=4";
import { drawPaper, PAPER_LABELS } from "./padPaper.js?v=1";
import { workPrompt } from "./workAsk.js?v=1";   // Dec 10: "Copy for Claude" (free)
import * as St from "./asgStats.js?v=2";
import { drawInk } from "./inkSmooth.js?v=1";
import * as Like from "./assignLike.js?v=1";
import * as CY from "./carry.js?v=2";   // Dec 11: a student's corrections follow her to any Chromebook
import * as E from "./extTest.js?v=5";   // Dec 10: a test given in another app (Magma Math and the like)
import { mountPaper } from "./paperPanel.js?v=8";   // Dec 10: a paper test printed here and scanned back in
import { readXlsx } from "./xlsxRead.js?v=57";
import { matchRoster } from "./progress.js?v=6";
import * as SN from "./sameName.js?v=2";   // Dec 11 (test audit #1): a name picked on two Chromebooks waits for the teacher
import { ico } from "./asgIcons.js?v=2";
import { openPeek } from "./peekOpen.js?v=1";   // Dec 14: Student view (a practice run of the student page that saves nothing)
import * as SH from "./shareAsg.js?v=3";   // Dec 15 (Eddie): a view-only link for another teacher, no sign-in
import * as AC from "./accom.js?v=2";   // Dec 11 (Eddie): test accommodations, sent to each open quiz or test
import { okSort, sortsFor, sortNow, sortRows } from "./asgSort.js?v=3";
import { rankOf as classRank, hasOrder } from "./classOrder.js?v=1";   // Dec 16: the PowerSchool file's order (Dec 17: its own Sort choice)
import * as GF from "./guessFlags.js?v=1";
import * as FSC from "./fsCount.js?v=1";   // Dec 15: times out of full screen (teacher only, like the flags)   // Dec 14: "Check this kid" flags (teacher only, never in Classroom view)
import { mountPanel } from "./asgPanel.js?v=8";   // Dec 11: one student's test in a panel (list plus focus)   // Dec 11: sort the students on the results
import * as SK from "./sentKeep.js?v=1";   // Dec 14: what this page already sent, kept between visits (the daily save limit)
import { currentWeek } from "./planWeeks.js?v=1";   // Dec 11: this week's standards from Plan the Week, above the bank   // Dec 11: icons in place of emoji and long button words
/** Dec 16 (Eddie picked "Yes, plus a teacher default"): the paper students' work pads start on (opts.pap; the grid
    when not set). Students can still change it. Added here so the shared assignCore.js stays as it is. */
const padPaperOf = (o) => (o && W.PAPERS.includes(o.pap) ? o.pap : "grid");
const pubDoc = (def, names, uid) => { const p = C.publicDoc(def, names, uid), k = padPaperOf(def && def.opts); if (p && p.opts && k !== "grid") p.opts.pap = k; return p; };

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, V.mathText)); return e; };   // pictures drawn (Phase 6a)
const short = (t, n = 90) => (t && t.length > n ? t.slice(0, n - 1).trim() + "…" : t || "");
/** Dec 5 (formatting audit): a skill's name for the teacher's screens. Names made from the bank were cut with "…"
    ("8.9 Understand that a l…"); those show the whole standard instead. A name the teacher typed stays as it is. */
const skillName = (d, sk) => { const n = (sk && sk.name) || ""; if (!/…$/.test(n) || !sk.std) return n; const info = ((STANDARDS[d.cls] || { standards: [] }).standards || []).find((x) => x.code === sk.std); const no = n.startsWith(sk.std + " (") ? (n.slice(sk.std.length).match(/^ \(\d+\)/) || [""])[0] : "";   // Dec 9: keep "(2)" from + Another
    return info ? sk.std + no + " " + info.text : n; };
/** Dec 16: a results row's place in the class order (set each time the results draw, for the period on screen). */
let classRk = null;
const rkRow = (x) => (classRk ? classRk(x.ni) : 0);
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-asg-" + k); localStorage.setItem("anchorboard-asg-" + k, v); } catch (e) { return null; } return null; };
/** Dec 9 (Eddie: more color to tell things apart): each standard gets its own color in the builder, so questions on
    the same standard (and its bank row) match. Eight hues that read on white and on Night. */
const STD_HUES = ["#2F6FDB", "#1F9D61", "#D9622B", "#7C4DDB", "#0E8FA8", "#C8344C", "#B8860B", "#D1489A"];
const stdHue = (code) => { let h = 0; for (const ch of String(code || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return STD_HUES[h % STD_HUES.length]; };
const uidOf = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function bankLookup(items) {
    const byStd = new Map();
    items.forEach((x) => { if (!byStd.has(x.std)) byStd.set(x.std, []); byStd.get(x.std).push(x); });
    return (std, cls, levels) => (byStd.get(std) || []).filter((x) => inClass(x, cls) && (!levels || levels.includes(x.lvl)));
}
const fmtWhen = (ms) => { if (!ms) return ""; const d = new Date(ms); return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
// Dec 5: always "how long ago" (it showed a date after a day); the date is in the cell's tooltip where it matters.
const ago = (ms) => { if (!ms) return "–"; const m = Math.round((Date.now() - ms) / 60000), d = Math.floor(m / 1440);
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : d === 1 ? "1 day ago" : d < 14 ? d + " days ago" : d < 63 ? Math.floor(d / 7) + " weeks ago" : Math.round(d / 30) + " months ago"; };
const joinUrl = (code) => location.origin + "/do.html?c=" + code;

export async function mountAssign() {
    const demo = new URLSearchParams(location.search).has("demo");
    { const cw = new URLSearchParams(location.search).get("claudework"); if (cw) remember("claudework", cw === "on" ? "on" : ""); }   // #15 Phase 3: ?claudework=on once shows "Ask Claude"
    const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=63");
    const rooms = demo ? demoRooms() : store.rooms;
    if (demo) window.__asgDemoRooms = rooms;   // sample data only: lets a local test play a student
    const WK = demo ? null : await import("../data/weeks.js?v=64");
    const PER = demo ? [["1st", "8th"], ["2nd", "8th"], ["5th", "7th"], ["6th", "8th-acc"]] : WK.PERIODS;
    const CLS = Object.fromEntries(PER), classes = [...new Set(PER.map((p) => p[1]))].filter((c) => STANDARDS[c]);
    // Dec 12: a new teacher's classes (c1, c2…) take the names from their own setup (Rosters), not their ids
    const OWN = {}; ((WK && WK.WEEKS) || []).forEach((w) => Object.entries(w.classes || {}).forEach(([c, x]) => { if (!OWN[c] && x && x.label) OWN[c] = x.label; }));
    const clsLabel = (c) => (STANDARDS[c] && STANDARDS[c].label) || OWN[c] || c;
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };

    const user = await store.ready();
    if (!user) { location.replace("login.html"); return; }
    $("who").textContent = demo ? "Sample students, nothing is saved" : "For teachers";

    const S = { view: "list", id: "", period: "", draft: null, open: "", src: "bank", q: "", lv: [1, 2, 3], prev: null, table: remember("tper") || "", rv: ["list", "log", "stats", "launch", "fu"].includes(remember("rv")) ? remember("rv") : "heat", anon: false };
    const D = { rosters: {}, index: null, defs: new Map(), entries: new Map(), scoreCache: new Map(), sets: [], bank: null, synced: new Map(), relSig: new Map(), relT: new Map(), fixSig: new Map(), privSig: new Map(), manSig: new Map(), cySig: new Map(), docSig: new Map(), work: new Map(), notes: new Map(), sb: new Map() };
    /* Dec 6 (glitch audit #2): data arriving in the background (rosters, the list, an assignment) used to redraw the builder
       while the teacher was typing, which dropped the typing box and lost the rest of the title. Now that redraw waits until
       the teacher leaves the box. Taps and checkboxes still redraw at once. */
    /* Dec 11 (Eddie: "the Type box goes away before I pick"): an open dropdown counts as typing too, so a background redraw waits for it. */
    const typing = () => { const a = document.activeElement, o = $("out"); return !!(a && o && (o.contains(a) || (panelM && panelM.has(a))) && (a.tagName === "TEXTAREA" || a.tagName === "SELECT" || (a.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "range"].includes(a.type)))); };
    let dragOn = null, dragHeld = false;   // Dec 11: a card being dragged to a folder; redraws wait until it's dropped
    let pointer = null, drawT = 0, cardRefreshT = 0, held = false, drawQueued = false;
    const pendingCards = new Set();
    const flushCardRefresh = () => {
        clearTimeout(cardRefreshT); cardRefreshT = 0;
        if (pointer !== null || (S.view === "list" && typing())) { held = true; return; }
        const ids = [...pendingCards]; pendingCards.clear();
        ids.forEach((id) => cardRefresh.get(id)?.());
    };
    const queueCardRefresh = (id) => {
        if (!cardRefresh.has(id)) return;
        pendingCards.add(id);
        if (!cardRefreshT) cardRefreshT = setTimeout(flushCardRefresh, 60);
    };
    const soon = () => { clearTimeout(drawT); drawT = setTimeout(() => { if (pointer !== null || ((S.view === "build" || S.view === "list") && typing())) { held = true; drawQueued = true; return; } if (dragOn) { dragHeld = true; return; } held = false; drawQueued = false; draw(); }, 60); };
    const cardRefresh = new Map(), listWatchIds = new Set();
    const redrawFor = (id) => {
        if (S.view === "list") { queueCardRefresh(id); return false; }
        if (S.view === "results") return S.id === id;
        if (S.view === "build") return S.draft && S.draft.id === id;
        const m = (D.index || []).find((x) => x.id === id);
        if (S.view === "table") return !!m && m.status !== "draft" && (m.periods || []).includes(S.table);
        if (S.view === "last") return !!m && m.status !== "draft" && (m.periods || []).includes(S.table) && (m.status === "open" || (m.at || 0) >= Date.now() - 30 * 864e5);
        return false;
    };
    const redrawIfVisible = (id) => { if (redrawFor(id)) soon(); };
    const releaseHeld = () => { if (held) setTimeout(() => { if (held && pointer === null && !typing()) { held = false; if (drawQueued) soon(); else flushCardRefresh(); } }, 0); };
    document.addEventListener("pointerdown", (e) => { if (e.isPrimary && $("out").contains(e.target)) pointer = e.pointerId; }, true);
    const releasePointer = (e) => { if (pointer !== null && (!e || e.pointerId === pointer)) { pointer = null; releaseHeld(); } };
    window.addEventListener("pointerup", releasePointer, true);
    window.addEventListener("pointercancel", releasePointer, true);
    window.addEventListener("blur", () => releasePointer());
    document.addEventListener("focusout", releaseHeld);
    const once = (path, fn) => { let done = false, un = null; un = store.watch(path, (s) => { if (done || s.pending) return; done = true; fn(s.exists ? s.data : null); if (un) setTimeout(un, 0); }, () => { if (!done) { done = true; fn(null); } }); };
    // Dec 11: the standards on this week's Plan the Week, offered first in the builder (each teacher's own plan)
    D.wk = null; { let w = null; try { w = currentWeek(); } catch (e) { w = null; } if (w && w.id) once("plans/" + w.id, (x) => { D.wk = x && x.classes ? x.classes : null; if (S.view === "build") soon(); }); }
    let gbRaw = null; once("gb/setup", (x) => { gbRaw = x || {}; if (S.view === "build") soon(); });   // the Gradebook's columns (Dec 6)
    const gbSetup = () => cleanSetup(gbRaw || {});
    D.folders = []; store.watch("asg/folders", (s) => { if (s.pending) return; D.folders = cleanFolders(s.exists && s.data); if (D.index != null) soon(); }, () => {});
    const saveFolders = (list) => { D.folders = list; draw(); return store.save("asg/folders", { list, at: Date.now() }).catch(() => { S.err = "Couldn't save the folder. Try again."; draw(); }); };

    if (demo) await seedDemo(store, rooms);
    // Dec 16 (student data safety): once, take the names off codes that were closed before names left closed codes (js/namesSweep.js)
    if (!demo) setTimeout(() => { import("./namesSweep.js?v=1").then((m) => m.sweepOnce(rooms)).catch(() => {}); }, 4000);
    D.order = null; store.watch("rosters/order", (s) => { if (s.pending) return; D.order = (s.exists && s.data) || null; if (D.index != null) soon(); }, () => {});   // Dec 16: the class order from the PowerSchool file (js/classOrder.js)
    store.watch("rosters/all", (s) => { if (s.pending) return; D.rosters = (s.exists && s.data && s.data.periods) || {}; D.scoreCache.clear(); D.rosterIn = true; repairSweep(); if (D.raw) [...D.raw.keys()].forEach((id) => { refilter(id); syncSoon(id); }); soon(); }, () => {});   // Dec 16: renumber against the roster that just came in (and copy the moved names on)
    let pubT = 0, pubWas = null;   // the Class Page's open-assignments list (syncPub, Dec 6)
    store.watch("asg/tview", (s) => { if (s.pending) return; D.tview = (s.exists && s.data) || { c: {} }; if (S.tvOpen) soon(); syncTV(); }, () => { D.tview = { c: {} }; });   // Dec 15: teacher view links
    store.watch("asg/index", (s) => { if (s.pending) return; D.index = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id); repairSweep(); status(demo ? "Sample data" : "Live", "ok"); soon(); clearTimeout(pubT); pubT = setTimeout(syncPub, 1500); accSync(); }, (e) => status("Could not load (" + ((e && e.code) || "error") + ")", "bad"));
    /* Dec 11 (Eddie): accommodations (Students > Work > Accommodations) go to each open quiz or test, privately, for
       each student who has one (js/accom.js). Sent again when the list, a test, or who is in a class changes. */
    D.acc = null; D.setup = null; let accT = 0;
    const accSync = () => { clearTimeout(accT); accT = setTimeout(() => { if (D.index && D.acc && D.setup && !demo) AC.syncAll({ C, store, rooms, index: D.index }); }, 1200); };
    store.watch("flu/acc", (s) => { if (s.pending) return; D.acc = (s.exists && s.data) || { s: {} }; soon(); accSync(); }, () => {});
    store.watch("flu/setup", (s) => { if (s.pending) return; D.setup = (s.exists && s.data) || { xt: {} }; soon(); accSync(); }, () => {});
    store.watch("games/index", (s) => { if (s.pending) return; D.sets = ((s.exists && s.data && s.data.sets) || []).filter((x) => x && x.id); }, () => {});
    loadStdBank().then((b) => { D.bank = b; D.bankFor = bankLookup(b); soon(); });

    const unsubs = new Map(), defUnsubs = new Map(), decUnsub = new Map();
    const invalidateScore = (id) => {
        D.scoreCache.delete(id);
        (D.index || []).forEach((m) => { if (m && m.fixId === id) D.scoreCache.delete(m.id); });
    };
    /** The full assignment (private copy), loaded once and kept in step. */
    function def(id) {
        if (!D.defs.has(id)) D.defs.set(id, null);
        if (!defUnsubs.has(id)) {
            const un = store.watch("asg/a_" + id, (s) => {
                if (defUnsubs.get(id) !== un || s.pending) return;
                if (s.exists) D.defs.set(id, s.data);
                invalidateScore(id); refilter(id); redrawIfVisible(id);
            }, () => {});
            defUnsubs.set(id, un);
        }
        return D.defs.get(id);
    }
    function stopAssignmentWatches(id) {
        [unsubs, defUnsubs, decUnsub].forEach((M) => { const un = M.get(id); if (un) { un(); M.delete(id); } });
    }
    function stopAllAssignmentWatches() {
        new Set([...unsubs.keys(), ...defUnsubs.keys(), ...decUnsub.keys()]).forEach(stopAssignmentWatches);
        listWatchIds.clear();
        listObserver && listObserver.disconnect();
    }
    const listObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            const id = entry.target.dataset.asgId;
            if (!id || S.view !== "list") return;
            if (entry.isIntersecting) {
                listWatchIds.add(id);
                const d = def(id); if (d) watchEntries(d);
            } else if (listWatchIds.delete(id)) stopAssignmentWatches(id);
        });
    }, { rootMargin: "200px 0px" }) : null;
    /* ---------- Dec 14 (Eddie: the free database's 20,000 saves a day ran out before noon) ----------
       Each send below (a student's results, corrections list, second-Chromebook notes, the Student Progress copies)
       compares a fingerprint with the one last sent for that doc and skips it when nothing changed. The fingerprints were
       only in memory, so each time this page opened it sent everything again: about 200 saves an open. Now they are kept
       in teacher/{uid}/asg/sent_{id} (js/sentKeep.js), read before the first send for an assignment. If it can't be read
       in 8 seconds, the page sends what it would have sent before. */
    const KM = { rel: D.relSig, man: D.manSig, fix: D.fixSig, priv: D.privSig, cy: D.cySig, doc: D.docSig };
    const sentMap = (kind, id) => { const M = KM[kind]; let m = M.get(id); if (!m) { m = new Map(); M.set(id, m); } return m; };
    const sentLoad = new Map(), sentDone = new Set(), sentDrop = new Map(), sentT = new Map(), sentT0 = Date.now();
    function sentReady(id) {
        if (demo || !id) return Promise.resolve();
        if (!sentLoad.has(id)) sentLoad.set(id, new Promise((res) => {
            let done = false;
            const fin = (doc) => {
                if (done) return; done = true; sentDone.add(id);
                const r = SK.read(doc), drop = sentDrop.get(id) || new Set();   // drop: emptied on purpose before this arrived (Hide results)
                SK.KINDS.forEach((k) => { if (!drop.has(k)) SK.seed(sentMap(k, id), r[k]); });
                if (r.sig && !D.synced.has(id + "|sig")) { D.synced.set(id + "|sig", r.sig); if (r.sat && !D.synced.has(id)) D.synced.set(id, r.sat); }
                res();
            };
            once("asg/sent_" + id, fin); setTimeout(() => fin(null), 8000);
        }));
        return sentLoad.get(id);
    }
    /** Keep the fingerprints: in the page's first 2 minutes, 2 seconds after a send (what opening the page sent is kept
        before a quick refresh); after that once in 30 seconds at most (so it adds little); and when the page goes to the background. */
    function sentSave(id) { if (demo || !id || sentT.has(id)) return; sentT.set(id, setTimeout(() => sentFlush(id), Date.now() - sentT0 < 120000 ? 2000 : 180000)); }   // Dec 16: 30 s → 3 min after the first 2 minutes (a save each time); leaving the page still keeps them
    function sentFlush(id) {
        clearTimeout(sentT.get(id)); sentT.delete(id);
        sentReady(id).then(() => {
            const maps = {}; SK.KINDS.forEach((k) => { maps[k] = KM[k].get(id) || new Map(); });
            return store.save("asg/sent_" + id, SK.write(maps, D.synced.get(id + "|sig") || "", D.synced.get(id) || 0));
        }).catch(() => {});
    }
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") [...sentT.keys()].forEach(sentFlush); });
    /** Results taken back (Hide results): send them all again next time, on any device. */
    function forget(kind, id) { KM[kind].delete(id); if (!sentDone.has(id)) { if (!sentDrop.has(id)) sentDrop.set(id, new Set()); sentDrop.get(id).add(kind); } sentFlush(id); }
    /** Live student entries for an assignment with a code. */
    function watchEntries(d) {
        if (!d || !d.code || unsubs.has(d.id)) return;
        const un = rooms.watchAll("asg/" + d.code + "/p", (list) => { if (unsubs.get(d.id) !== un) return; D.raw.set(d.id, list); refilter(d.id); redrawIfVisible(d.id); syncSoon(d.id); }, () => {});
        unsubs.set(d.id, un);
        if (!demo && SN.gated(d) && !decUnsub.has(d.id)) {
            const dec = rooms.watch(CP + SN.decPath(d.id), (s) => {
                if (decUnsub.get(d.id) !== dec || s.pending) return;
                D.dec.set(d.id, (s.exists && s.data) || {}); refilter(d.id); redrawIfVisible(d.id); syncSoon(d.id);
            }, () => {
                if (decUnsub.get(d.id) !== dec || D.dec.has(d.id)) return;
                D.dec.set(d.id, {}); refilter(d.id); redrawIfVisible(d.id); syncSoon(d.id);
            });
            decUnsub.set(d.id, dec);
        }   // can't read the decisions: still check names, never stall
    }
    /* ---------- Dec 11 (test audit #1, Option B): same name, two Chromebooks ----------
       On a quiz, test or corrections, a name picked on two Chromebooks counts on neither until the teacher taps
       "This one is Ben" (js/sameName.js). D.raw keeps every entry; D.entries only the ones that count, so every
       result, note, send-back and corrections list (all sent to a row's ids) skips a held Chromebook, and its answers
       aren't in any score. D.held lists the rest. Until the assignment's decisions have loaded, a quiz, test or
       corrections has no entries yet, so nothing is sent early. */
    const CP = "teacher/" + user.uid + "/", ckSent = new Map();
    D.raw = new Map(); D.dec = new Map(); D.held = new Map();
    // Dec 16: entries follow the name the student picked when a name above them came off the roster (C.renumber)
    const rawOf = (d) => { const raw = D.raw.get(d.id); return raw ? C.renumber(raw, namesFor(d.periods || [], d)) : raw; };
    function refilter(id) {
        invalidateScore(id);
        const d = D.defs.get(id);
        if (!D.raw.get(id)) return;
        if (!d) { D.entries.delete(id); return; }
        const raw = rawOf(d);
        if (demo || !SN.gated(d)) { D.entries.set(id, raw); D.held.delete(id); return; }
        if (!D.dec.has(id)) { D.entries.delete(id); return; }
        const names = namesFor(d.periods || [], d), sp = SN.split(d, raw, names, D.dec.get(id));
        D.entries.set(id, sp.ok); D.held.set(id, sp.held);
        tellAll(d, raw, names);
    }
    /** Tell each student's page when it starts or stops waiting (asg/{code}/f/{guest}.ck); only changes are written. */
    function tellAll(d, raw, names) {
        if (!d.code) return;
        const dec = D.dec.get(d.id) || {}, ts = SN.tells(d, raw, names, dec).filter((t) => ckSent.get(d.code + "|" + t.id) !== t.ck);
        if (!ts.length) return;
        ts.forEach((t) => ckSent.set(d.code + "|" + t.id, t.ck));
        const c = Object.fromEntries(ts.map((t) => [t.id, t.ck]));
        rooms.many(ts.map((t) => ({ path: "asg/" + d.code + "/f/" + t.id, data: { ck: t.ck }, merge: true })).concat([{ path: CP + SN.decPath(d.id), data: { c }, merge: true }]))
            .catch(() => ts.forEach((t) => ckSent.delete(d.code + "|" + t.id)));
    }
    /** "This one is <name>": that Chromebook counts, the others on the name don't. */
    async function pickOne(d, w, id) {
        const nd = SN.pickWrites(w, id), dec = D.dec.get(d.id) || {}; dec.d = Object.assign({}, dec.d, nd); D.dec.set(d.id, dec);
        refilter(d.id); draw(); syncSoon(d.id, true);
        try { await rooms.save(CP + SN.decPath(d.id), { d: nd }, true); } catch (e) { S.err = "Couldn't save that (" + ((e && e.code) || "connection") + ")."; draw(); }
    }
    /** Names on two Chromebooks, for the teacher, on one assignment. */
    function waitList(d) { const raw = rawOf(d); return raw && D.dec.has(d.id) && SN.gated(d) && !demo ? SN.waitingNames(d, raw, namesFor(d.periods || [], d), D.dec.get(d.id)) : []; }
    function heldBox(d) {
        const ws = waitList(d); if (!ws.length) return null;
        const box = el("div", "asHeld"); box.setAttribute("role", "region"); box.setAttribute("aria-label", "Names picked on two Chromebooks");
        box.append(el("b", null, ws.length === 1 ? "A name was picked on two Chromebooks" : ws.length + " names were picked on two Chromebooks"),
            el("small", null, "Nothing goes to these Chromebooks and their answers don't count until you pick which one is the student. The tag is on the student's screen."));
        ws.forEach((w) => { const g = el("div", "asHeldName"), first = w.nm.split(" ")[0];
            g.append(el("b", null, (w.devs.length === 2 ? "Two" : w.devs.length) + " Chromebooks picked " + w.nm));
            w.devs.forEach((x) => { const row = el("div", "asHeldRow");
                row.append(el("span", null, "Chromebook " + x.tag + " · " + devLine(x)), btn("btn go sm", "This one is " + first, () => pickOne(d, w, x.entry.id)));
                g.append(row); });
            g.append(btn("btn ghost sm", (w.devs.length === 2 ? "Both are " : "All are ") + first + " (switched Chromebooks)", () => pickOne(d, w, null)));
            box.append(g); });
        return box;
    }
    const devLine = (x) => (x.picked ? "you picked this one · " : "") + x.n + " answered" + (x.done ? " · turned in" : "") + (x.at ? " · saved " + new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "");
    // A "Work on next" assignment (Student Progress) is for one student: only that name shows, positions kept.
    const shortOf = (p) => V.shortNames((D.rosters[p] || []).filter(Boolean));
    // Dec 10: an assignment for students picked in the builder shows only their names, as a follow-up does
    const namesFor = (periods, d) => (d && C.isPick(d) ? C.pickNames(Object.assign({}, d, { periods }), Object.fromEntries((periods || []).map((p) => [p, shortOf(p)]))) : d && d.only ? namesOnly(D.rosters[d.only.per] || [], d.only) : d && d.grp ? C.followNames(d, Object.fromEntries(Object.keys(d.grp.who || {}).map((p) => [p, V.shortNames((D.rosters[p] || []).filter(Boolean))]))) : Object.fromEntries(periods.map((p) => [p, V.shortNames((D.rosters[p] || []).filter(Boolean))])));
    function scored(d) {
        const entryRef = D.entries.get(d.id), fixRef = d.fixId ? D.defs.get(d.fixId) : null, cached = D.scoreCache.get(d.id);
        if (cached && cached.def === d && cached.entries === entryRef && cached.rosters === D.rosters && cached.fix === fixRef) return cached.rows;
        // Dec 10: plus results brought in from another app or scanned from paper; a student's saved paper copy
        // stands in for anything they answered on a device for this test
        // Dec 17 (Eddie, 4th period: scores stayed put when names moved): paper and imported results were read at the roster
        // spot they were saved at, so after a move they showed on whoever took that spot. They follow the name now (renumber).
        const nmz = namesFor(d.periods || [], d), ext = C.renumber(E.extEntries(d), nmz), pk = E.paperKeysAt(d, ext);
        const dev = (D.entries.get(d.id) || []).filter((e) => !(pk.size && e.data && pk.has(e.data.per + "|" + e.data.ni)));
        const rows = C.joinEntries(dev.concat(ext), nmz, { test: C.isTest(d.type) });
        const out = C.scoreRows(d, rows);
        if (C.isTest(d.type) && d.fixId) { const f = D.defs.get(d.fixId), fr = f && f.res && f.res.rows || []; out.forEach((r) => { const x = fr.find((y) => y.key === r.key); if (x && x.after != null) r.withFix = Math.round(Math.max(r.grade, x.after) * 1e4) / 1e4; }); }   // rounded as the gradebook's fx (Dec 10 audit: 37% here, 38% there)
        D.scoreCache.set(d.id, { def: d, entries: entryRef, rosters: D.rosters, fix: fixRef, rows: out });
        return out;
    }

    // ---------- controls ----------
    [...$("views").children].forEach((b) => { b.onclick = () => { S.view = b.dataset.v; S.id = ""; draw(); }; });
    $("newBtn").onclick = () => startDraft();

    /* Dec 11 (Eddie: "the side panel jumps to the top while I scroll"): a redraw rebuilds the page, so the standards list
       and the page itself lost their place. Same screen: put both scroll spots back. */
    let lastScreen = "";
    function draw() {
        const out = $("out"), scr = S.view + "|" + (S.id || "") + "|" + (S.draft ? "d" : ""), same = scr === lastScreen;
        const lists = same ? [...out.querySelectorAll(".asStdList")].map((e) => e.scrollTop) : [], wy = window.scrollY;
        if (!same) stopAllAssignmentWatches();
        else if (S.view === "list") {
            listObserver && listObserver.disconnect();
            listWatchIds.forEach(stopAssignmentWatches); listWatchIds.clear();
        }
        cardRefresh.clear(); pendingCards.clear(); clearTimeout(cardRefreshT); cardRefreshT = 0;
        if (same) out.style.minHeight = out.offsetHeight + "px";   // the page keeps its height while it is rebuilt
        lastScreen = scr;
        if (panelM && !(S.view === "results" && S.id)) panelM.sync({ type: "" }, [], {});   // Dec 11: off the results, the student panel closes
        try { draw0(); } finally {
            if (same) {
                out.querySelectorAll(".asStdList").forEach((e, i) => { if (lists[i]) e.scrollTop = lists[i]; });
                if (Math.abs(window.scrollY - wy) > 1) window.scrollTo(0, wy);
                out.style.minHeight = "";
            }
        }
    }
    function draw0() {
        [...$("views").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === (["table", "last"].includes(S.view) ? S.view : "list"))));
        $("newBtn").hidden = S.view !== "table" && S.view !== "last";   // Dec 11: the list has its own New assignment button
        // Dec 11: an assignment and the builder open as their own screen; the Students top and the views step aside
        document.body.classList.toggle("asDrill", S.view === "build" || (S.view === "results" && !!S.id));
        const out = $("out"); out.textContent = ""; cardRefresh.clear();
        if (D.index == null) { out.append(skel()); return; }
        privSweep(); whoSweep();
        if (S.view === "build" || (S.view === "results" && S.id) || S.view === "table" || S.view === "last") cfDrop();   // Dec 12: the class chips are for the list
        if (S.view === "build") return build(out);
        if (S.view === "results" && S.id) return results(out);
        if (S.view === "table") return table(out);
        if (S.view === "last") return lastView(out);
        list(out);
    }
    const skel = () => { const s = el("div", "pgSkel"); s.setAttribute("aria-hidden", "true"); s.append(el("i"), el("i")); return s; };
    function empty(h, p, label, fn) { const box = el("div", "pgEmpty"); box.append(el("h2", null, h), el("p", null, p)); if (label) box.append(btn("btn go", label, fn)); return box; }
    const chip = (text, cls) => el("span", "asChip " + (cls || ""), text);
    const icoBtn = (name, label, fn) => { const b = btn("asIco", null, fn); b.append(ico(name)); b.title = label; b.setAttribute("aria-label", label); return b; };

    /* ---------- the list ---------- */
    /* Dec 6 (Schoology audit item 3): the list by nine weeks (the Gradebook's rule: the day it opened), an Archived
       view with search and one-tap Restore. Open work and drafts from an earlier nine weeks still show in the current
       one, so nothing open hides. js/asgShelf.js holds the rules. */
    const TERMS = (SCHOOL_YEAR && SCHOOL_YEAR.nineWeeks) || [];
    const ORD = ["", "1st", "2nd", "3rd", "4th"];
    /* Dec 12 (Eddie: "panels ... to view All, 1st, 2nd, 4th, 5th, 6th ... 8th regular, 7th regular, 8th accelerated",
       "dynamic ... specific to what the user has for periods and sections in the rosters page"): class chips in the
       blue title card. One chip per period and, when there is more than one class, one per class, all from the
       teacher's own periods and classes (Rosters). The pick is kept on this device. */
    const CF_ALL = ""; S.cf = remember("cf") || CF_ALL;
    const cfOk = (v) => v === CF_ALL || (v.startsWith("p:") && PER.some((p) => p[0] === v.slice(2))) || (v.startsWith("c:") && PER.some((p) => p[1] === v.slice(2)));
    if (!cfOk(S.cf)) S.cf = CF_ALL;
    const cfHit = (m, v) => {
        if (!v) return true;
        const pers = (m && m.periods) || [];
        if (v.startsWith("p:")) return pers.includes(v.slice(2));
        const c = v.slice(2); return (m && m.cls) === c || pers.some((p) => CLS[p] === c);
    };
    const cfName = (v) => !v ? "" : v.startsWith("p:") ? v.slice(2) + " period" : clsLabel(v.slice(2));
    /* Dec 12 (Eddie: "Make it a drop down rather than buttons and put it ... to the very right side inside the blue
       bubble"): one "Showing" button at the right of the blue card, centred top to bottom. It opens a list: All,
       each period with its class, then each class with its periods, each with how many assignments it holds.
       The list hangs on the page itself, since the blue card clips what sticks out of it. */
    const SVGNS = "http://www.w3.org/2000/svg";
    const svgI = (d, cls) => { const s = document.createElementNS(SVGNS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); d.forEach((x) => { const pa = document.createElementNS(SVGNS, "path"); pa.setAttribute("d", x); s.append(pa); }); return s; };
    const I_FILT = ["M4 6h16", "M7 12h10", "M10 18h4"], I_DOWN = ["M6 9l6 6 6-6"], I_TICK = ["M5 12.5l4.5 4.5L19 7.5"];
    const cfShort = (v) => !v ? "All classes" : v.startsWith("p:") ? v.slice(2) + " period" : clsLabel(v.slice(2));
    let cfMenu = null, cfBtn = null;
    const cfClose = (back) => {
        if (!cfMenu) return; cfMenu.remove(); cfMenu = null;
        document.removeEventListener("pointerdown", cfOut, true); window.removeEventListener("resize", cfPlace); window.removeEventListener("scroll", cfScroll, true);
        if (cfBtn) { cfBtn.setAttribute("aria-expanded", "false"); if (back) cfBtn.focus(); }
    };
    function cfOut(e) { if (cfMenu && !cfMenu.contains(e.target) && !(cfBtn && cfBtn.contains(e.target))) cfClose(false); }
    function cfScroll(e) { if (cfMenu && !cfMenu.contains(e.target)) cfClose(false); }
    function cfPlace() {
        if (!cfMenu || !cfBtn) return;
        const r = cfBtn.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
        const w = Math.min(320, vw - 24); cfMenu.style.width = w + "px";
        cfMenu.style.left = Math.max(12, Math.min(r.right - w, vw - w - 12)) + "px";
        const below = vh - r.bottom - 16, above = r.top - 16;
        if (below < 260 && above > below) { cfMenu.style.top = ""; cfMenu.style.bottom = (vh - r.top + 8) + "px"; cfMenu.style.maxHeight = above + "px"; }
        else { cfMenu.style.bottom = ""; cfMenu.style.top = (r.bottom + 8) + "px"; cfMenu.style.maxHeight = Math.max(160, below) + "px"; }
    }
    function cfOpen(counts) {
        if (cfMenu) { cfClose(true); return; }
        const m = el("div", "asCfMenu"); m.setAttribute("role", "listbox"); m.setAttribute("aria-label", "Show assignments for"); m.id = "asCfMenu";
        const opts = [];
        const opt = (v, name, sub) => {
            const o = btn("asCfOpt", null, () => { cfClose(true); if (S.cf !== v) { S.cf = v; remember("cf", v); draw(); } });
            o.setAttribute("role", "option"); o.setAttribute("aria-selected", String(S.cf === v)); o.tabIndex = -1;
            const n = counts.get(v) || 0; if (!n) o.classList.add("zero");
            const t = el("span", "asCfOptT"); t.append(el("b", null, name)); if (sub) t.append(el("span", null, sub));
            o.append(svgI(I_TICK, "asCfTick"), t, el("small", null, String(n)));
            o.setAttribute("aria-label", name + (sub ? ", " + sub : "") + ", " + n + (n === 1 ? " assignment" : " assignments"));
            m.append(o); opts.push(o);
        };
        opt(CF_ALL, "All classes", null);
        if (PER.length) { m.append(el("p", "asCfHd", "Periods")); PER.forEach(([p, c]) => opt("p:" + p, p + " period", clsLabel(c))); }
        const cs = [...new Set(PER.map((p) => p[1]))];
        if (cs.length > 1) { m.append(el("p", "asCfHd", "Classes")); cs.forEach((c) => { const n = PER.filter((p) => p[1] === c).map((p) => p[0]); opt("c:" + c, clsLabel(c), n.join(", ") + (n.length === 1 ? " period" : " periods")); }); }
        m.addEventListener("keydown", (e) => {
            const i = opts.indexOf(document.activeElement);
            const go = (j) => { e.preventDefault(); opts[(j + opts.length) % opts.length].focus(); };
            if (e.key === "ArrowDown") go(i + 1); else if (e.key === "ArrowUp") go(i - 1);
            else if (e.key === "Home") go(0); else if (e.key === "End") go(opts.length - 1);
            else if (e.key === "Escape") { e.preventDefault(); cfClose(true); }
            else if (e.key === "Tab") cfClose(false);
        });
        document.body.append(m); cfMenu = m; cfBtn.setAttribute("aria-expanded", "true"); cfPlace();
        document.addEventListener("pointerdown", cfOut, true); window.addEventListener("resize", cfPlace); window.addEventListener("scroll", cfScroll, true);
        const on = opts.find((o) => o.getAttribute("aria-selected") === "true") || opts[0];
        on.focus({ preventScroll: true }); on.scrollIntoView({ block: "nearest" });
    }
    function cfChips(counts) {
        const hero = document.querySelector(".sxh");
        let row = document.querySelector(".asCf");
        if (!row) {
            row = el("div", "asCf");
            const b = btn("asCfBtn", null, () => cfOpen(row._counts));
            b.setAttribute("aria-haspopup", "listbox"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "asCfMenu");
            b.addEventListener("keydown", (e) => { if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !cfMenu) { e.preventDefault(); cfOpen(row._counts); } });
            row.append(b);
        }
        row._counts = counts; cfBtn = row.firstChild;
        const b = cfBtn; b.textContent = "";
        const t = el("span", "asCfBtnT"); t.append(el("span", "asCfK", "Showing"), el("b", null, cfShort(S.cf)));
        const n = counts.get(S.cf) || 0;
        b.append(svgI(I_FILT, "asCfIco"), t, el("small", null, String(n)), svgI(I_DOWN, "asCfDown"));
        b.setAttribute("aria-label", "Showing " + cfShort(S.cf) + ", " + n + (n === 1 ? " assignment" : " assignments") + ". Change class");
        b.classList.toggle("on", !!S.cf);
        if (hero) { if (row.parentNode !== hero) hero.append(row); }
        else if (!row.isConnected) $("out").prepend(row);
        if (cfMenu) cfClose(false);
        return row;
    }
    const cfDrop = () => { cfClose(false); const r = document.querySelector(".asCf"); if (r) r.remove(); };
    function list(out) {
        if (S.flash && Date.now() < S.flash.until) { const f = S.flash; const n = el("p", "asNote asOk asFlash", f.text); if (f.undo) n.append(" ", btn("btn ghost sm", "Undo", f.undo)); n.setAttribute("role", "status"); out.append(n); }
        if (!D.index.length) { cfDrop(); out.append(empty("No assignments yet", "Pick standards from the bank, choose practice or a test, and get a code students type in. Every attempt they make is saved, so you can see who is trying.", "New assignment", startDraft)); return; }
        const cur = termNow(TERMS) || 1;
        if (S.term == null) S.term = remember("term") === "all" ? "all" : cur;
        /* Dec 11 (Eddie: organized, fewer clicks): one toolbar row. The nine weeks (and All, Archived, Deleted) is a
           dropdown, a filter for Open / Drafts / Closed, search, a folder button and the one amber New assignment. */
        const bar = el("div", "asTools");
        const tsel = el("select", "asTermSel"); tsel.setAttribute("aria-label", "Which assignments");
        const opt = (v, label) => { const o = el("option", null, label); o.value = String(v); o.selected = String(S.term) === String(v); tsel.append(o); };
        if (TERMS.length) TERMS.forEach((t) => opt(t.n, (ORD[t.n] || t.n) + " nine weeks"));
        opt("all", "All assignments");
        const na = archCount(D.index); opt("arch", "Archived" + (na ? " (" + na + ")" : ""));
        const nd = delCount(D.index); if (nd || S.term === "del") opt("del", "Deleted" + (nd ? " (" + nd + ")" : ""));
        tsel.onchange = () => { const v = tsel.value, n = +v; S.term = String(n) === v ? n : v; if (v !== "arch" && v !== "del") remember("term", v === "all" ? "all" : ""); S.lq = ""; S.newFold = false; draw(); };
        bar.append(tsel);
        const shelfView = S.term !== "arch" && S.term !== "del";
        if (shelfView) {
            const seg = el("div", "tabs asFilt"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Show");
            [["", "All"], ["open", "Open"], ["draft", "Drafts"], ["closed", "Closed"]].forEach(([v, label]) => { const b = btn(null, label, () => { S.lf = v; draw(); }); b.setAttribute("aria-pressed", String((S.lf || "") === v)); seg.append(b); });
            bar.append(seg);
        }
        const sq = el("input", "asSearch"); sq.type = "search"; sq.placeholder = "Search titles, periods"; sq.setAttribute("aria-label", "Search assignments"); sq.value = S.lq || "";
        bar.append(sq);
        const inTerm = typeof S.term === "number" && TERMS.length > 0;
        if (inTerm) { const fb = icoBtn("folder", "New folder", () => { S.newFold = !S.newFold; draw(); const i = $("out").querySelector(".asFoldNew input"); if (i) i.focus(); }); fb.classList.add("asToolIco"); fb.setAttribute("aria-pressed", String(!!S.newFold)); bar.append(fb); }
        { const tb = icoBtn("share", "Teacher view links: your Class Page for another teacher, with the questions", () => { S.tvOpen = !S.tvOpen; S.tvMsg = ""; draw(); }); tb.classList.add("asToolIco"); tb.setAttribute("aria-pressed", String(!!S.tvOpen)); bar.append(tb); }   // Dec 15
        const nb = btn("btn go asNewBtn", null, () => startDraft()); { const t = el("span", null, "New"); t.append(el("span", "asNewW", " assignment")); nb.append(ico("plus"), t); } nb.setAttribute("aria-label", "New assignment"); bar.append(nb);
        out.append(bar);
        if (S.tvOpen) out.append(tvBox());
        if (inTerm && S.newFold) {
            const f = el("form", "asFoldNew"), i = el("input"); i.placeholder = "Folder name, like: Unit 4 Slope"; i.maxLength = 60; i.setAttribute("aria-label", "Folder name");
            f.append(i, btn("btn go sm", "Save", null), btn("btn ghost sm", "Cancel", () => { S.newFold = false; draw(); }));
            f.querySelector(".btn.go").type = "submit";
            f.onsubmit = (e) => { e.preventDefault(); const name = i.value.trim(); if (!name) return; S.newFold = false; i.blur(); saveFolders(D.folders.concat([{ id: uidOf(), name, term: S.term, at: Date.now() }])); };
            out.append(f);
        }
        if (shelfView) { const nb2 = needsBox(); if (nb2) out.append(nb2); }
        const g = el("div", "asList asFoldWrap"); out.append(g);
        const fill = () => {
            g.textContent = ""; g.className = "asList";
            const L0 = shelf(D.index, S.term, TERMS, S.lq, Date.now()).filter(({ m }) => !shelfView || !S.lf || m.status === S.lf);
            // Dec 12: the class chips count what this view shows for each, then narrow it to the one picked
            const counts = new Map(); const bump = (v) => counts.set(v, (counts.get(v) || 0) + 1);
            L0.forEach(({ m }) => { bump(CF_ALL); PER.forEach(([p]) => { if (cfHit(m, "p:" + p)) bump("p:" + p); }); [...new Set(PER.map((p) => p[1]))].forEach((c) => { if (cfHit(m, "c:" + c)) bump("c:" + c); }); });
            cfChips(counts);
            const L = L0.filter(({ m }) => cfHit(m, S.cf));
            if (inTerm && !S.lq && !S.lf && foldersIn(D.folders, S.term).length) { folderView(g, L); return; }
            const what = { open: "open", draft: "draft", closed: "closed" }[S.lf || ""];
            const forWho = S.cf ? " for " + cfName(S.cf) : "";
            if (!L.length) { g.append(el("p", "asNone", S.lq ? "Nothing matches “" + S.lq + "”" + forWho + " here." : S.term === "arch" ? "Nothing archived" + forWho + ". Closed assignments get an Archive button." : S.term === "del" ? "Nothing in Deleted" + forWho + "." : what ? "No " + what + " assignments" + forWho + " here." : "No assignments" + forWho + " in this nine weeks.")); return; }
            L.forEach(({ m, old }) => card(g, m, old));
        };
        sq.oninput = () => { S.lq = sq.value; fill(); };
        fill();
    }
    /* Dec 11 (Eddie: "Needs you"): what is waiting on the teacher, at the top of the list. Names picked on two
       Chromebooks, a test that was turned in with scores not out yet (closed or past due), and drafts. */
    function needsBox() {
        const rows = [], now = Date.now();
        (D.index || []).forEach((m) => {
            if (!m || m.del || m.arch || !cfHit(m, S.cf)) return;   // Dec 12: only the class picked in the chips
            const d = D.defs.get(m.id);
            if (m.status === "draft") { rows.push({ o: 2, at: m.at || 0, t: m.title || "Untitled draft", why: "Draft, not assigned yet", b: "Finish it", fn: () => openCard(m) }); return; }
            if (!d) return;
            const w = waitList(d).length;
            if (w) rows.push({ o: 0, at: m.at || 0, t: d.title, why: w === 1 ? "A name was picked on two Chromebooks" : w + " names were picked on two Chromebooks", b: "Pick", fn: () => openCard(m) });
            // Dec 16: past due, still open, and someone saved answers without turning in: their corrections and results wait
            if (C.isTest(d.type) && !E.isExt(d) && d.status === "open" && d.due && +d.due < now && D.entries.has(d.id)) {
                const st = scored(d).filter((r) => C.stuckOpen(d, r));
                if (st.length) rows.push({ o: 0, at: m.at || 0, t: d.title, why: (st.length === 1 ? (!S.anon && st[0].nm || "1 student") + " saved answers but didn't turn in" : st.length + " students saved answers but didn't turn in") + ": their corrections wait", b: st.length > 1 ? "Count all in" : "See who", fn: () => { if (st.length > 1) countAllIn(d, st); else { openCard(m); S.rv = "list"; draw(); } }, go: st.length > 1 });
            }
            if (C.isTest(d.type) && !E.isExt(d) && C.shownOf(d) === "none" && (d.rel || "none") === "none" && (d.status === "closed" || (d.due && +d.due < now))) {
                const n = D.entries.has(d.id) ? scored(d).filter((r) => r.done).length : d.res && d.res.done || 0;
                if (n) rows.push({ o: 1, at: m.at || 0, t: d.title, why: n + " turned in, scores not out yet", b: "Release scores", fn: () => release(d, "score"), go: true });
            }
        });
        if (!rows.length) return null;
        rows.sort((a, b) => a.o - b.o || b.at - a.at);
        const box = el("section", "asNeeds"); box.setAttribute("aria-label", "Needs you");
        box.append(el("h2", null, "Needs you"));
        (S.needsAll ? rows : rows.slice(0, 5)).forEach((r) => { const row = el("div", "asNeedRow"), tx = el("div", "asNeedTx");
            tx.append(el("b", null, r.t), el("small", null, r.why));
            row.append(tx, btn(r.go ? "btn go sm" : "btn ghost sm", r.b, r.fn)); box.append(row); });
        if (rows.length > 5) { const foot = el("div", "asNeedsFoot"); foot.append(btn("btn ghost sm", S.needsAll ? "Show fewer" : "Show all (" + rows.length + ")", () => { S.needsAll = !S.needsAll; draw(); })); box.append(foot); }
        return box;
    }
    function openCard(m) {
        const d = def(m.id);
        if (m.status === "draft") { S.draft = JSON.parse(JSON.stringify(d || m)); S.view = "build"; } else { S.view = "results"; S.id = m.id; S.period = ""; }
        draw(); window.scrollTo(0, 0);
    }
    // Dec 5 (Eddie): folders inside a nine weeks. Each folder is a section you can fold; the rest sit under "Not in a folder".
    function folderView(g, L) {
        g.className = "asFolders";
        const { secs, loose } = sections(L, D.folders, S.term);
        S.shut = S.shut || new Set();
        secs.forEach(({ f, items }) => {
            const box = el("section", "asFold" + (S.shut.has(f.id) ? " shut" : "")); box.dataset.foldDrop = f.id; box.dataset.foldTerm = String(f.term);
            const hd = el("div", "asFoldHd");
            const tg = btn("asFoldName", null, () => { if (S.shut.has(f.id)) S.shut.delete(f.id); else S.shut.add(f.id); draw(); });
            tg.setAttribute("aria-expanded", String(!S.shut.has(f.id))); const fi = el("span", "asFoldIco"); fi.append(ico("folder", 20)); tg.append(fi, el("b", null, f.name), el("small", null, items.length + (items.length === 1 ? " assignment" : " assignments")));
            hd.append(tg);
            const add = btn("btn ghost sm", "+ New in this folder", () => startDraft(f.id)); hd.append(add);
            hd.append(btn("btn ghost sm", "Rename", () => { const n = prompt("Folder name", f.name); if (n && n.trim()) saveFolders(D.folders.map((x) => x.id === f.id ? Object.assign({}, x, { name: n.trim().slice(0, 60) }) : x)); }));
            const del = btn("btn ghost sm", "Delete folder", () => {
                if (del.dataset.arm !== "1") { del.dataset.arm = "1"; del.textContent = "Tap again: delete folder only"; setTimeout(() => { if (del.isConnected) { del.dataset.arm = ""; del.textContent = "Delete folder"; } }, 4000); return; }
                saveFolders(D.folders.filter((x) => x.id !== f.id));
            }); del.title = "The folder goes away. Its assignments stay and move to Not in a folder."; hd.append(del);
            box.append(hd);
            if (!S.shut.has(f.id)) {
                const grid = el("div", "asList");
                if (items.length) items.forEach(({ m, old }) => card(grid, m, old, true));
                else grid.append(el("p", "asNone", S.cf ? "None for " + cfName(S.cf) + " in this folder." : "Empty. Drag an assignment here, or tap + New in this folder."));
                box.append(grid);
            }
            g.append(box);
        });
        const rest = el("section", "asFold loose"); rest.dataset.foldDrop = ""; rest.append(el("h3", "asFoldLoose", "Not in a folder"));
        const grid = el("div", "asList");
        if (loose.length) loose.forEach(({ m, old }) => card(grid, m, old, true)); else grid.append(el("p", "asNone", S.cf ? "Nothing else for " + cfName(S.cf) + "." : "Everything here is in a folder."));
        rest.append(grid); g.append(rest);
    }
    /** The folder picker for one assignment (results page and builder): the folders of its nine weeks. */
    function folderPick(d, onPick) {
        const term = termOfAsg(d.at ? d : { at: Date.now() }, TERMS), fs = foldersIn(D.folders, term);
        if (!fs.length) return null;
        const lab = el("label", "asField asFoldPick"); lab.append(el("span", null, "Folder"));
        const sel = el("select"), none = el("option", null, "Not in a folder"); none.value = ""; sel.append(none);
        fs.forEach((f) => { const op = el("option", null, f.name); op.value = f.id; op.selected = d.fd === f.id; sel.append(op); });
        sel.onchange = () => { if (sel.value) d.fd = sel.value; else delete d.fd; onPick(); };
        lab.append(sel); return lab;
    }
    // Dec 11: cards whose details are showing (the rest show chips, ring and title only); this device, the last 60
    const CARD_OPEN = new Set((() => { try { return JSON.parse(remember("cardOpen") || "[]"); } catch (e) { return []; } })());
    const saveCardOpen = () => { const a = [...CARD_OPEN].slice(-60); remember("cardOpen", JSON.stringify(a)); };
    const CARD_SHUT = new Set((() => { try { return JSON.parse(remember("cardShut") || "[]"); } catch (e) { return []; } })());
    const saveCardShut = () => remember("cardShut", JSON.stringify([...CARD_SHUT].slice(-60)));
    function card(g, m, old, inFold) {
        const d = D.defs.get(m.id) || null;
        /* Dec 11 (Eddie picked mockup B): every card is the same shape. A coloured edge and a small label for the kind
           and status, the title (smaller, at most 2 lines), and along the bottom a progress strip where the ring was,
           with any tags (For 4 students, Extra credit, a folder...) beside it. No "9/23 started" text: hover shows the counts. */
        const c = el("button", "asCard asB t-" + m.type); c.type = "button"; c.onclick = () => openCard(m);
        dragFold(c, m);
        const st = m.status === "open" ? "Open" : m.status === "draft" ? "Draft" : "Closed";
        const top = el("div", "asCardLab"), sw = el("span", "asLabS s-" + m.status);
        sw.append(el("i", "asLabDot"), document.createTextNode(st));
        top.append(el("span", "asLabK", C.TYPES[m.type].label), sw);
        const tags = [];
        if (m.xc) tags.push("Extra credit");
        if (m.only) tags.push("For " + m.only.nm);
        if (m.grp) tags.push("Follow-up · " + C.followLabel(m.grp.band));
        if (m.pick) tags.push("For " + m.pick + (m.pick === 1 ? " student" : " students"));
        if (old) tags.push("From the " + (ORD[termOfAsg(m, TERMS)] || "last") + " nine weeks");
        if (m.arch) tags.push("Archived");
        if (m.del) tags.push("Deleted " + new Date(m.del).toLocaleDateString([], { month: "short", day: "numeric" }));
        const fo = !inFold && m.fd && (D.folders || []).find((f) => f.id === m.fd);
        c.append(top, el("h3", null, m.title));
        const bot = el("div", "asCardBot");
        bot.append(barFor(m.status !== "draft" && d ? d : null, m.status === "draft"));
        if (tags.length || fo) {
            const tg = el("span", "asCardTags", tags.join(" · ")); tg.title = tags.concat(fo ? ["in the " + fo.name + " folder"] : []).join(" · ");
            if (fo) { if (tags.length) tg.append(document.createTextNode(" · ")); tg.append(ico("folder", 14), document.createTextNode(" " + fo.name)); }
            bot.append(tg);
        }
        const facts = el("p", "asFacts"); facts.textContent = [clsLabel(m.cls), (m.periods || []).join(", ") + " period", m.n + (m.n === 1 ? " skill" : " skills"), m.due ? "Due " + fmtWhen(m.due) : ""].filter(Boolean).join(" · "); c.append(facts);
        if (d && d.res && d.res.n != null) { const r = el("p", "asSum"); r.textContent = d.res.started + " started · average " + C.pct(d.res.avg) + (d.res.done != null ? " · " + d.res.done + " finished" : ""); c.append(r); }
        c.append(bot);
        /* Dec 11: an open assignment's code sits in a footer with Copy link and Show code big, so the code is one tap
           away without opening it. The card itself stays one button; the footer is beside it, not inside it.
           The arrow beside it shows or hides the details (class, periods, due, results) and the code. Remembered on this device. */
        const isLiveOpen = m.status === "open" && !m.del && !m.arch;
        const isOpen = isLiveOpen ? !CARD_SHUT.has(m.id) : CARD_OPEN.has(m.id), w = el("div", "asCardW" + (isOpen ? "" : " asMin"));
        w.dataset.asgId = m.id;
        w.append(c);
        if (m.code && isLiveOpen) {
            c.classList.add("asCardHasF");
            const f = el("div", "asCardF");
            f.append(el("span", "asCardCode", m.code));
            const cp = icoBtn("copy", "Copy link", () => { navigator.clipboard && navigator.clipboard.writeText(joinUrl(m.code)).then(() => { cp.replaceChildren(ico("check")); cp.title = "Copied"; setTimeout(() => { cp.replaceChildren(ico("copy")); cp.title = "Copy link"; }, 1500); }, () => {}); });
            f.append(cp, icoBtn("big", "Show code big", () => bigCode(d || m)), icoBtn("eye", "Student view: see it as a student does (nothing is saved)", () => openPeek("a", m.code)));
            w.append(f);
        }
        const tg = btn("asCardTg", null, () => { const on = w.classList.contains("asMin"); if (isLiveOpen) { if (on) CARD_SHUT.delete(m.id); else CARD_SHUT.add(m.id); saveCardShut(); } else { if (on) CARD_OPEN.add(m.id); else CARD_OPEN.delete(m.id); saveCardOpen(); } w.classList.toggle("asMin", !on); label(on); });
        const label = (on) => { tg.title = on ? "Hide details" : "Show details"; tg.setAttribute("aria-label", (on ? "Hide details: " : "Show details: ") + m.title); tg.setAttribute("aria-expanded", String(on)); };
        tg.append(ico("down", 18)); label(isOpen); w.append(tg); g.append(w);
        if (S.view === "list") {
            cardRefresh.set(m.id, () => {
                if (!w.isConnected) return;
                const current = (D.index || []).find((x) => x.id === m.id);
                if (!current) return;
                const parent = w.parentNode;
                card(parent, current, old, inFold);
                const next = parent.lastElementChild;
                if (next !== w) w.replaceWith(next);
            });
            if (listObserver) listObserver.observe(w);
        }
    }

    /* Dec 11 (Eddie: "drag an assignment into a folder from All"): pick a card up and drop it on a folder.
       Mouse: press and move. Touch (Promethean, phone): press and hold a moment, then move, so a swipe still scrolls.
       In the folder view each folder (open or folded) and Not in a folder are the drop spots. When the card's folders
       aren't on screen (All assignments, a filter, a search, a card from an earlier nine weeks, or folders scrolled
       away, as on a phone), a strip of that nine weeks' folders shows at the top only while dragging. Only folders of the card's own nine weeks take it,
       since a folder lives in one nine weeks. Saved like the folder picker in More, with Undo. */
    function dragFold(c, m) {
        if (!m || m.del || m.arch || !TERMS.length) return;
        const term = termOfAsg(m, TERMS);
        if (!foldersIn(D.folders, term).length) return;
        c.classList.add("asDrag");
        let p = null;
        const clear = () => { if (!p) return; clearTimeout(p.timer); c.classList.remove("asHold"); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onCancel); p = null; };
        const onMove = (e) => {
            if (!p || e.pointerId !== p.id) return;
            if (dragOn) { dragOn.move(e); return; }
            const far = Math.hypot(e.clientX - p.x, e.clientY - p.y);
            if (!p.held) { if (far > 10) clear(); return; }   // touch moved before the hold: it's a scroll
            if (far < 6) return;
            dragOn = startDrag(c, m, term, e);
        };
        const onUp = (e) => { if (!p || e.pointerId !== p.id) return; const d = dragOn; clear(); if (d) d.drop(e); };
        const onCancel = (e) => { if (!p || e.pointerId !== p.id) return; const d = dragOn; clear(); if (d) d.stop(); };
        c.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 || dragOn || p) return;
            const touch = e.pointerType !== "mouse";
            p = { id: e.pointerId, x: e.clientX, y: e.clientY, held: !touch, timer: 0 };
            if (touch) p.timer = setTimeout(() => { if (!p) return; p.held = true; c.classList.add("asHold"); if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {} }, 380);
            window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onCancel);
        });
        // once held, a finger move drags the card instead of scrolling the page, and the long press opens no menu
        c.addEventListener("touchmove", (e) => { if ((p && p.held) || dragOn) e.preventDefault(); }, { passive: false });
        c.addEventListener("contextmenu", (e) => { if ((p && p.held) || dragOn) e.preventDefault(); });
    }
    function startDrag(c, m, term, e) {
        const fs = foldersIn(D.folders, term), ok = new Set(fs.map((f) => f.id));
        const spots = [];   // { node, fd } where fd "" is Not in a folder
        $("out").querySelectorAll("[data-fold-drop]").forEach((n) => { const fd = n.dataset.foldDrop; if (fd === "" ? !!m.fd && termOfAsg(m, TERMS) === S.term : ok.has(fd) && n.dataset.foldTerm === String(term)) spots.push({ node: n, fd }); });
        let tray = null;
        const seen = (n) => { const r = (n.querySelector(".asFoldHd") || n).getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; };
        if (fs.some((f) => !spots.some((s) => s.fd === f.id && seen(s.node)))) {   // any of its folders off screen
            tray = el("div", "asDropTray"); tray.setAttribute("role", "status");
            tray.append(el("span", "asDropLab", "Drop in a folder"));
            fs.forEach((f) => { const ch = el("div", "asDropChip" + (m.fd === f.id ? " here" : "")); ch.append(ico("folder", 16), el("span", null, f.name)); tray.append(ch); spots.push({ node: ch, fd: f.id }); });
            if (m.fd && ok.has(m.fd)) { const ch = el("div", "asDropChip out"); ch.append(el("span", null, "Not in a folder")); tray.append(ch); spots.push({ node: ch, fd: "" }); }
            document.body.append(tray);
        }
        const ghost = el("div", "asDragGhost"); ghost.append(ico("folder", 16), el("span", null, m.title || "Untitled"));
        document.body.append(ghost); document.body.classList.add("asDragging"); c.classList.add("asLifted"); c.classList.remove("asHold");
        let at = null, lastY = e.clientY, raf = 0;
        const place = (x, y) => { const gx = Math.max(8, Math.min(x + 14, window.innerWidth - ghost.offsetWidth - 8)); ghost.style.transform = "translate(" + Math.round(gx) + "px," + Math.round(y + 14) + "px)"; };
        const hit = (x, y) => { const n = document.elementFromPoint(x, y); return spots.find((s) => n && (s.node === n || s.node.contains(n))) || null; };
        const mark = (s) => { if (at === s) return; if (at) at.node.classList.remove("asDropOn"); at = s; if (at) at.node.classList.add("asDropOn"); ghost.classList.toggle("on", !!at); };
        const edge = () => { const y = lastY, h = window.innerHeight, band = 70, top = tray ? tray.getBoundingClientRect().bottom + 8 : 0;   // near the top or bottom edge the page scrolls; not while over the strip
            const v = y < top ? 0 : y < top + band ? -(top + band - y) : y > h - band ? (y - (h - band)) : 0; if (v) window.scrollBy(0, Math.round(v / 3)); raf = requestAnimationFrame(edge); };
        const key = (k) => { if (k.key === "Escape") stop(); };
        const stop = () => {
            cancelAnimationFrame(raf); window.removeEventListener("keydown", key);
            ghost.remove(); if (tray) tray.remove(); if (at) at.node.classList.remove("asDropOn");
            document.body.classList.remove("asDragging"); c.classList.remove("asLifted"); dragOn = null; if (dragHeld) { dragHeld = false; soon(); }
            // the release after a drag is not a tap on the card
            const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener("click", eat, true); setTimeout(() => window.removeEventListener("click", eat, true), 0);
        };
        window.addEventListener("keydown", key); place(e.clientX, e.clientY); raf = requestAnimationFrame(edge);
        return {
            move(ev) { lastY = ev.clientY; place(ev.clientX, ev.clientY); mark(hit(ev.clientX, ev.clientY)); },
            drop(ev) { const s = hit(ev.clientX, ev.clientY) || at; stop(); if (s) moveToFolder(m, s.fd); },
            stop
        };
    }
    async function moveToFolder(m, fd) {
        const d = D.defs.get(m.id); if (!d) { S.err = "That assignment is still loading. Try again in a second."; draw(); return; }
        const was = d.fd || "";
        if (was === (fd || "")) return;
        const set = (v) => { if (v) d.fd = v; else delete d.fd; };
        const name = (id) => { const f = (D.folders || []).find((x) => x.id === id); return f ? f.name : ""; };
        set(fd);
        S.flash = { text: fd ? "Moved \u201c" + d.title + "\u201d to " + name(fd) + "." : "Took \u201c" + d.title + "\u201d out of " + name(was) + ".", undo: () => { S.flash = null; set(was); saveDef(d); }, until: Date.now() + 15000 };
        await saveDef(d);
    }

    /** Dec 5 (spec 3.6, Magma's progress rings): one ring per assignment, a segment per student (Dec 11: drawn as a strip, barFor). Green 80% and up,
        orange 50–79%, red under 50% (the follow-up bands), grey not started. Live rows when this page has them,
        else the summary saved with the assignment. */
    function ringCounts(d) {
        let rows = null;
        if (D.entries.has(d.id)) rows = scored(d).map((r) => ({ ni: r.ni, s: r.started, g: r.withFix != null ? r.withFix : C.isPaper(d) ? (r.before != null ? r.before : r.grade) : r.grade }));
        else if (d.res && d.res.rows) rows = d.res.rows.map((r) => ({ ni: r.ni, s: !!r.s, g: r.fx != null ? r.fx : C.isPaper(d) && r.b != null ? r.b : r.g }));
        if (!rows) return null;
        const n = { top: 0, mid: 0, low: 0, none: 0 }; rows.forEach((r) => { if (r.s) n[C.followBand(+r.g || 0).v]++; });
        const started = n.top + n.mid + n.low, onList = Object.values(namesFor(d.periods || [], d)).reduce((a, l) => a + (l || []).filter(Boolean).length, 0);
        n.none = Math.max(0, onList - rows.filter((r) => r.s && r.ni >= 0).length); const total = started + n.none; if (!total) return null;
        return n;
    }
    /** Dec 11: the progress strip along the bottom of a card. Green 80%+, amber 50–79%, red under 50%, grey not
        started; each part as wide as its share of students. Always drawn (empty for a draft or no results yet), so
        every card ends the same way. The counts are in its hover text, not on the card. */
    function barFor(d, draft) {
        const n = d ? ringCounts(d) : null, bar = el("span", "asPBar");
        const total = n ? n.top + n.mid + n.low + n.none : 0;
        if (!total) { bar.title = draft ? "Draft: not sent to students yet" : "No results yet"; bar.classList.add("asPBarNone"); return bar; }
        [["top", "#2E9A69"], ["mid", "#F2B33D"], ["low", "#C9434B"]].forEach(([b, col]) => { if (!n[b]) return; const sg = el("span"); sg.style.flex = String(n[b]); sg.style.background = col; bar.append(sg); });
        if (n.none) { const sg = el("span", "asPBarRest"); sg.style.flex = String(n.none); bar.append(sg); }
        bar.title = (n.top + n.mid + n.low) + " of " + total + " started" + ((d.periods || []).length > 1 ? " (all periods)" : "") + ": " + n.top + " at 80% and up, " + n.mid + " at 50–79%, " + n.low + " under 50%, " + n.none + " not started";
        bar.setAttribute("role", "img"); bar.setAttribute("aria-label", bar.title);
        return bar;
    }
    /** Dec 5 (spec 3.6, Magma's Student Last Action): each student in a period, their last problem solved and their
        last action, from the assignments this page has loaded (open ones, plus the period's last 30 days on opening this). */
    function lastView(out) {
        const pers = PER.map((p) => p[0]); if (!S.table || !pers.includes(S.table)) S.table = pers[0];
        const pt = el("div", "tabs asPerTabs"); pers.forEach((p) => { const b = btn(null, p + " period", () => { S.table = p; remember("tper", p); draw(); }); b.setAttribute("aria-pressed", String(p === S.table)); pt.append(b); }); out.append(pt);
        const since = Date.now() - 30 * 864e5, metas = (D.index || []).filter((m) => m.status !== "draft" && (m.periods || []).includes(S.table) && (m.status === "open" || (m.at || 0) >= since));
        metas.forEach((m) => { const d = def(m.id); if (d) watchEntries(d); });
        const roster = V.shortNames((D.rosters[S.table] || []).filter(Boolean)), by = new Map();
        metas.forEach((m) => { const d = D.defs.get(m.id); if (!d || !D.entries.has(d.id)) return; const check = C.keyCheck(d);
            scored(d).filter((r) => r.per === S.table && r.started).forEach((r) => {
                const cur = by.get(r.key) || { nm: r.nm, ni: r.ni, at: 0, solved: null }; by.set(r.key, cur);
                const last = Math.max(+r.at || 0, +r.sub || 0, ...(r.lg || []).map((x) => +x.at || 0)); if (last > cur.at) cur.at = last;
                if (C.isTest(d.type)) { if (r.sub && (!cur.solved || r.sub > cur.solved.at)) cur.solved = { at: +r.sub, what: "Turned in the test", title: d.title }; return; }
                (r.lg || []).forEach((x) => { if (+x.o === 3 || !(+x.at) || !check(+x.k, +x.i, x.y)) return; if (!cur.solved || +x.at > cur.solved.at) { const sk = d.skills[+x.k]; cur.solved = { at: +x.at, what: sk ? skillName(d, sk) : "", title: d.title }; } });
            }); });
        const loading = metas.some((m) => !D.entries.has(m.id));
        const wrap = el("div", "asTblWrap"), t = el("table", "asTbl asLast"), hr = el("tr");
        ["#", "Student", "Last problem solved", "Last action"].forEach((h) => hr.append(el("th", null, h)));
        const th = el("thead"); th.append(hr); t.append(th); const tb = el("tbody");
        const list = roster.map((nm, ni) => by.get(S.table + "|#" + ni) || { nm, ni, at: 0, solved: null }).concat([...by.values()].filter((x) => x.ni < 0));
        list.forEach((x, j) => { const tr = el("tr", x.at ? "" : "none");
            tr.append(el("td", "asMute", String(j + 1)), el("td", "asNm", x.nm));
            const sv = el("td"); if (x.solved) { sv.append(el("b", null, x.solved.what), el("small", null, " " + x.solved.title + " · " + fmtWhen(x.solved.at))); } else sv.append(el("small", "asMute", "—")); sv.className = "asLastWhat"; tr.append(sv);
            const lt = el("td", "asLogT asLastAgo", x.at ? ago(x.at) : "No activity"); if (x.at) lt.title = fmtWhen(x.at); tr.append(lt); tb.append(tr); });
        t.append(tb); wrap.append(t); out.append(wrap);
        out.append(el("p", "asNote", (loading ? "Loading… " : "") + "From " + metas.length + (metas.length === 1 ? " assignment" : " assignments") + " for this period: the open ones and any from the last 30 days."));
    }

    /* ---------- the builder ---------- */
    /** The settings remembered from the last assignment. Dec 5: ones saved before then (no dv) held the old built-in
        Required 3 for everyone, so that one value is dropped and the new default (4, from Eddie's DeltaMath account) shows. */
    function savedDefaults() {
        let o = {}; try { o = JSON.parse(remember("defaults") || "{}") || {}; } catch (e) { o = {}; }
        if (!o.dv) delete o.need;
        return o;
    }
    function startDraft(fd) {
        const saved = savedDefaults();
        const cls = remember("cls") && classes.includes(remember("cls")) ? remember("cls") : classes[0];
        S.draft = { id: "", title: "", type: "practice", cls, periods: PER.filter((p) => p[1] === cls).map((p) => p[0]), skills: [], opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, saved), due: 0, status: "draft" };
        if (typeof fd === "string" && fd) S.draft.fd = fd;
        S.view = "build"; S.prev = null; draw(); window.scrollTo(0, 0);
    }
    function build(out) {
        const d = S.draft, o = d.opts, test = C.isTest(d.type);
        const wrap = el("div", "asBuild");
        /* Dec 11 (Eddie: organized, fewer clicks): a navy header like the results: back, the title, the kind, and
           Save draft / Assign it with what it adds up to. The sticky footer is gone (no tray over the work). */
        const head = el("section", "asHead asBHead"), hl = el("div", "asHeadT");
        const back = btn("asBack", null, () => { S.draft = null; S.view = "list"; S.err = ""; draw(); window.scrollTo(0, 0); });
        back.append(ico("back", 16), document.createTextNode("Assignments")); back.title = "Leave without saving";
        let dueLine = null;
        const whoLine = () => (d.periods.length ? d.periods.join(", ") + (d.periods.length === 1 ? " period" : " periods") : "No period picked") + " · " + (d.due ? "Due " + fmtWhen(d.due) : "No due date");
        // 1. kind
        const kinds = el("div", "asKinds"); kinds.setAttribute("role", "radiogroup"); kinds.setAttribute("aria-label", "Kind of assignment");
        // Dec 9 (Eddie): compact kind picker, one row of buttons, descriptions on hover only
        // Dec 5 (Eddie): Quiz is folded into Test, as in the spec. A quiz made before (or by the ACAP checks) keeps its kind.
        (d.type === "quiz" ? ["practice", "quiz", "test"] : ["practice", "test"]).forEach((t) => { const b = btn("asKind" + (d.type === t ? " on" : ""), null, () => { const was = C.isTest(d.type); d.type = t; if (C.isTest(t) && o.release === undefined) o.release = "none";
            // Dec 5 (spec 3.4): a new test shows results at test completion with solutions, 10 points a question
            if (C.isTest(t) && !d.code) { if (o.shown === undefined) o.shown = C.TEST_NEW.shown; if (o.sol === undefined) o.sol = C.TEST_NEW.sol; if (o.fixAuto === undefined) o.fixAuto = true; }
            if (C.isTest(t) && !was) d.skills.forEach((sk) => { if ((+sk.w || 1) === 1) sk.w = C.TEST_NEW.pts; });
            if (!C.isTest(t) && was) d.skills.forEach((sk) => { if (+sk.w === C.TEST_NEW.pts) sk.w = 1; });
            if (d.paper) { delete d.paper; d.skills = []; }
            draw(); }); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(d.type === t)); b.append(el("b", null, C.TYPES[t].label)); b.title = C.TYPES[t].blurb; kinds.append(b); });
        if (d.type === "fix" && d.fixOf) kinds.append(chip("Test corrections", "t-fix"));
        else if (!d.code || C.isPaper(d)) {
            // Dec 5 (spec 1.6 "Unlinked"): corrections for a test given on paper
            const on = C.isPaper(d), b = btn("asKind" + (on ? " on" : ""), null, () => { if (on) return; d.type = "fix"; d.skills = []; d.paper = { qs: Array.from({ length: 10 }, () => ({ pts: 10, std: "" })), le: "lost" }; Object.assign(o, C.PAPER_NEW, { example: true, stuck: true, tries: 2 }); draw(); });
            b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); const pb = "For a test on paper. Each student types their score and the points they lost, then practices the standards they missed."; b.append(el("b", null, "Paper corrections")); b.title = pb; kinds.append(b);
        }
        // 2. who
        const who = el("div", "asWho");
        // Dec 11: the title is typed in the navy header (it was the first box under Who)
        const ti = el("input", "asTitleIn"); ti.value = d.title; ti.placeholder = d.skills[0] ? autoTitle(d) : "Name it, like: Unit rates practice"; ti.maxLength = 80; ti.setAttribute("aria-label", "Title"); ti.oninput = () => { d.title = ti.value; };
        const cf = el("label", "asField"); cf.append(el("span", null, "Class")); const cs = el("select"); classes.forEach((c) => { const op = el("option", null, clsLabel(c)); op.value = c; op.selected = c === d.cls; cs.append(op); });
        cs.onchange = () => { d.cls = cs.value; remember("cls", d.cls); d.periods = PER.filter((p) => p[1] === d.cls).map((p) => p[0]); draw(); }; cs.disabled = d.type === "fix"; cf.append(cs);
        const pf = el("div", "asField"); pf.append(el("span", null, "Periods"));
        const pc = el("div", "asPers"); PER.filter((p) => p[1] === d.cls).forEach(([p]) => { const l = el("label", "asPer"), i = el("input"); i.type = "checkbox"; i.checked = d.periods.includes(p); i.onchange = () => { d.periods = i.checked ? d.periods.concat([p]) : d.periods.filter((x) => x !== p); draw(); }; l.append(i, document.createTextNode(p + ((D.rosters[p] || []).length ? " (" + D.rosters[p].length + ")" : " (no roster)"))); pc.append(l); });
        pf.append(pc); who.append(cf, pf);
        const pk = pickBox(d); if (pk) who.append(pk);
        // Dec 6 (Schoology audit item 4): the Gradebook column, picked here so the assignment lands in it on its own.
        // The columns are the Gradebook's own (gb/setup). "Pick for me" keeps the old guess (tests to Quizzes & Tests).
        if (d.type !== "fix") {
            const gs = gbSetup(), gf = el("label", "asField"); gf.append(el("span", null, "Gradebook column"));
            const sel = el("select"), guess = gs.cats.find((c) => c.id === guessCat({ type: d.type, title: d.title }, gs));
            const auto = el("option", null, "Pick for me" + (guess ? " (" + guess.name + ")" : "")); auto.value = ""; sel.append(auto);
            gs.cats.forEach((c) => { const op = el("option", null, c.name + (c.w ? " · " + c.w + "%" : "")); op.value = c.id; op.selected = d.cat === c.id; sel.append(op); });
            if (d.cat && !gs.cats.some((c) => c.id === d.cat)) d.cat = "";
            sel.onchange = () => { if (sel.value) d.cat = sel.value; else delete d.cat; };
            gf.append(sel); who.append(gf);
        }
        const fp = folderPick(d, () => {}); if (fp) who.append(fp);
        const due = el("div", "asField"); due.append(el("span", null, "Optional. Tap a day, or pick a date and time."));
        // The page isn't redrawn while a date is picked or typed (that dropped the box); only the parts that depend on it change.
        let lateBox = null;
        const dd = dateTime(d.due, "Due", (ms) => { const had = !!d.due; d.due = ms; if (dueLine) dueLine.textContent = whoLine(); li.disabled = !d.due; if (!d.due) { li.checked = false; o.lock = false; } if (had !== !!d.due) { const nb = lateDates(d); lateBox.replaceWith(nb); lateBox = nb; } }, () => { d.due = 0; d.late = []; draw(); });
        const lock = el("label", "asChk"), li = el("input"); li.type = "checkbox"; li.checked = !!o.lock; li.disabled = !d.due; li.onchange = () => { o.lock = li.checked; }; lock.append(li, document.createTextNode((d.late || []).length ? "Stop taking answers after the last late date" : "Stop taking answers at the due time"));
        lateBox = lateDates(d);
        /* Dec 11 (Eddie: fewer clicks): one tap for the usual due days, at the last due time used here */
        const quick = el("div", "asQuick"), at0 = d.due ? new Date(d.due) : null;
        const tod = new Date(); tod.setHours(0, 0, 0, 0);
        const dayAt = (off) => { const x = new Date(tod); x.setDate(x.getDate() + off); const t = /^\d{2}:\d{2}$/.test(remember("dueTime") || "") ? remember("dueTime") : (at0 ? ("0" + at0.getHours()).slice(-2) + ":" + ("0" + at0.getMinutes()).slice(-2) : "15:20"); const [h, m] = t.split(":").map(Number); x.setHours(h, m, 0, 0); return x.getTime(); };
        const wd = tod.getDay(), toFri = (5 - wd + 7) % 7, toMon = ((1 - wd + 7) % 7) || 7;
        [["Today", 0], ["Tomorrow", 1], [toFri === 0 ? "This Friday" : "Friday", toFri], ["Next Monday", toMon]].filter(([, off], j, a) => a.findIndex((x) => x[1] === off) === j).forEach(([label, off]) => {
            const v = dayAt(off), on = !!at0 && new Date(d.due).toDateString() === new Date(v).toDateString();
            const b = btn("asQChip", label, () => { d.due = dayAt(off); draw(); }); b.setAttribute("aria-pressed", String(on)); quick.append(b);
        });
        due.append(quick, dd, lateBox, lock);
        const grpNote = d.grp ? (() => { const n = Object.values(d.grp.who || {}).reduce((a, x) => a + x.length, 0), src = (D.index || []).find((x) => x.id === d.grp.from);
            return el("p", "asNote asGrpNote", "Follow-up for the " + C.followLabel(d.grp.band) + " group" + (src ? " from " + src.title : "") + ": only these " + n + (n === 1 ? " student sees" : " students see") + " it. Nothing goes out until you tap Assign it."); })() : null;
        hl.append(back, ti, kinds); head.append(hl); wrap.append(head);
        // 3. skills (Dec 9, Phase 2: the bank sits beside the tabs, like DeltaMath's Create Test page)
        let qBody, bank = null;
        if (C.isPaper(d)) qBody = paperBuilder(d);
        else if (d.type !== "fix") { const sb = skillsBuilder(d); qBody = sb.inn; bank = sb.pick; }
        else qBody = el("p", "asNote", "Each student gets back only the questions they missed on " + ((d.title || "").replace(/ corrections$/, "") || "the test") + ", the same problem they saw.");
        // 4. settings
        const st = el("div", "asOpts");
        if (!test) {
            if (d.type === "practice") st.append(num("Required: right answers needed per skill", o.need, 1, 10, (v) => { o.need = v; }), num("Most problems per skill (0 = no limit)", o.cap, 0, 40, (v) => { o.cap = v; }),
                pick("Penalty for a miss (lowers the score, never the grade)", C.PENALTIES.map((v) => ({ v, label: v ? v + " off" : "No penalty" })), C.penaltyOf(o), (v) => { o.penalty = +v; }));
            if (d.type === "fix") st.append(num(C.isPaper(d) ? "Correction Required: right answers needed for a standard missed on 1 question" : "Correction Required: right answers needed per missed question", C.fixNeed(d), 1, 10, (v) => { o.fixNeed = v; }));
            if (C.isPaper(d)) st.append(num("Add: more right answers for each extra question missed on the same standard", C.fixAdd(d), 0, 10, (v) => { o.fixAdd = v; }),
                pick("Students type the points they", [{ v: "lost", label: "Lost on each question" }, { v: "earned", label: "Earned on each question" }], d.paper.le, (v) => { d.paper.le = v; }),
                num("Most problems per standard (0 = no limit)", o.cap || 0, 0, 60, (v) => { o.cap = v; }));
            st.append(num("Tries per problem (multiple choice always gets 1)", o.tries, 1, 3, (v) => { o.tries = v; }));
            if (d.type === "practice") st.append(chk("Show a \"See an example\" button", o.example, (v) => { o.example = v; }));
            st.append(chk("Allow \"Still stuck?\" (shows how to solve it; that problem won't count)", o.stuck, (v) => { o.stuck = v; }));
            if (d.type === "fix") st.append(num("Share of the missed points a fix wins back (%)", Math.round(o.back * 100), 10, 100, (v) => { o.back = v / 100; }));
        } else if (E.isExt(d)) {
            // Dec 10 (Eddie: give the test in Magma Math, corrections on Anchor Board): a test taken in another app
            st.append(wherePick(d));
            if (E.isPaper(d)) {
                // Dec 10 (Eddie: print the test, scan it, corrections made from it): bubbles beside each question, read by the scan
                st.append(el("p", "asNote", "Everyone gets the same problem for each question: the one you pick, or the first in its pool. After you save it, print a copy for each student from the test's page: their name is printed on it, with a bubble for each choice. Questions with no choices get two bubbles you fill after marking them. Scan the stack (the copier's PDF, pictures, or your phone's camera) and the page reads every bubble, asks you about anything unclear, then starts test corrections."));
            } else {
            const an = el("label", "asField"); an.append(el("span", null, "Which app"));
            const ai = el("input"); ai.value = d.ext.app || ""; ai.maxLength = 40; ai.setAttribute("list", "asExtApps"); ai.placeholder = "Type where students take this test"; ai.oninput = () => { d.ext.app = ai.value.trim(); };
            const dl = el("datalist"); dl.id = "asExtApps"; extRecent().forEach((a) => { const op = el("option"); op.value = a; dl.append(op); }); an.append(ai, dl); st.append(an);
            st.append(el("p", "asNote", "Everyone gets the same problem for each question: the one you pick, or the first in its pool. After you save it, print the test from its page and upload the PDF to " + E.appName(d) + ". When students finish, bring their results back here, then start test corrections. Corrections are done on Anchor Board with the usual code."));
            }
        } else {
            if (!d.code) st.append(wherePick(d));
            const pw = el("label", "asField"); pw.append(el("span", null, "Passcode (optional, you say it out loud)")); const pi = el("input"); pi.maxLength = 30; pi.value = o.pass || ""; pi.autocomplete = "off"; pi.oninput = () => { o.pass = pi.value.trim(); }; pw.append(pi); st.append(pw);
            // Dec 11 (Eddie): a time limit (a quiet clock in the corner of each student's screen) and accommodations
            if (!C.isPaper(d)) {
                const tl = C.timeLimit(o), row = el("div", "tlRow");
                row.append(pick("Time limit", C.TIME_LIMITS.map((m) => ({ v: m, label: m ? m + " minutes" : "No time limit" })).concat(tl && !C.TIME_LIMITS.includes(tl) ? [{ v: tl, label: tl + " minutes" }] : []), tl, (v) => { o.tl = +v; draw(); }));
                if (tl) row.append(pick("When time runs out", [{ v: "turn", label: "Turn it in for them" }, { v: "go", label: "Let them keep going (you see who went over)" }], o.tlEnd === "go" ? "go" : "turn", (v) => { o.tlEnd = v; }));
                st.append(row);
                st.append(accBox(d));
            }
            st.append(chk("Mix up the question order for each student", o.shuffle, (v) => { o.shuffle = v; }));
            // Dec 9 (Eddie): corrections made with the test; each student starts theirs when they turn the test in
            if (!d.fixId) st.append(chk("Auto-corrections (test stays open for absent students; creates a linked corrections code right away)", !!o.fixAuto, (v) => { o.fixAuto = v; draw(); }));
            st.append(pick("Results shown", C.SHOWN, C.shownOf(d), (v) => { o.shown = v; draw(); }));
            if (C.shownOf(d) !== "none") st.append(pick("Solutions shown", C.SOLUTIONS, o.sol || "yes", (v) => { o.sol = v; }));
            const sv = C.shownOf(d);
            st.append(el("p", "asNote", sv === "none" ? "One try per question and no right or wrong until you release results from the results page." :
                (sv === "done" ? "Each student sees their score when they turn it in" : "Students see their scores " + C.SHOWN.find((x) => x.v === sv).label.toLowerCase() + (d.due ? "" : " (set a due time above, or nothing is shown)")) +
                ". Results are sent while this page is open on your Chromebook or phone." + ((o.sol || "yes") !== "no" && sv === "done" ? " The solutions wait until the due time" + (d.due ? "" : " (set one above)") + " or until you close the test, so an early period can't pass answers on." : "")));
            st.append(el("p", "asNote", "Each student gets their own problem from each skill's pool, unless you pick one problem for everyone."));
        }
        // Dec 9 (Eddie: less wording unless expanded): the long notes under Settings fold into one "How this works"
        { const notes = [...st.querySelectorAll(":scope > .asNote")]; if (notes.length) { const det = el("details", "asMore"), sm = el("summary", null, "How this works"); det.append(sm); notes.forEach((n) => det.append(n)); st.append(det); } }
        // Dec 5 (spec section 4, item 9): a calculator for this assignment only
        if (!C.isPaper(d) && !E.isExt(d)) st.append(pick("Calculator for students", C.CALCS, C.calcOf(o), (v) => { o.calc = v; }));
        // Dec 15 (Eddie): a formula sheet and a multiplication chart students can open, like the calculator
        if (!C.isPaper(d) && !E.isExt(d)) { const tr = el("div", "tlRow"); tr.append(pick("Formula sheet for students", C.REFS, C.refOf(o), (v) => { o.ref = v; }), pick("Multiplication chart", [{ v: "", label: "Students who need it" }, { v: "1", label: "Everyone" }], o.mult ? "1" : "", (v) => { o.mult = v === "1"; })); st.append(tr); }
        // Dec 16 (Eddie): the paper students' work pads start on (they can still pick another from the pen bar)
        if (!C.isPaper(d) && !E.isExt(d)) st.append(pick("Work pad paper (students can change it)", W.PAPERS.map((k) => ({ v: k, label: k === "grid" ? "Grid (as always)" : k === "graph" ? "Graph, four quadrants" : PAPER_LABELS[k] })), padPaperOf(o), (v) => { if (v === "grid") delete o.pap; else o.pap = v; }));
        // Dec 15 (Eddie): full screen on every assignment unless turned off here (js/fullGate.js)
        if (!C.isPaper(d) && !E.isExt(d)) st.append(chk("Students stay in full screen (a Chromebook covers the work if they leave until they tap back in; you see who left)", o.fs !== false, (v) => { o.fs = v; }));
        // Dec 5 (spec 3.4 and 3.5): Show work, on for new assignments like Magma's
        if (!E.isExt(d)) st.append(chk("Students show their work on the pad before they " + (test ? "save an answer" : "check") + " (you can replay it)", o.work, (v) => { o.work = v; }));
        /* Dec 9 (Eddie, "next" after the compact question list): the builder in three tabs, as on DeltaMath's
           Create Test page: Overview (kind, who, settings), Questions, Due dates. The bank stays on the right. */
        const qWord = test || d.type === "fix" ? "Questions" : "Skills";
        const nQ = C.isPaper(d) ? d.paper.qs.length : d.skills.length;
        if (S.btabFor !== d || !["over", "qs", "due"].includes(S.btab)) { S.btabFor = d; S.btab = "qs"; }   // Dec 11 (Eddie): open on Skills, the job you came for
        const TABS = [["over", "Overview", !d.periods.length || (C.isPick(d) && !C.pickCount(d)) ? "!" : ""], ["qs", qWord, d.type === "fix" && !C.isPaper(d) ? "" : String(nQ)], ["due", "Due dates", d.due ? fmtWhen(d.due).split(",").slice(0, 2).join(",") : ""]];
        const tabs = el("div", "tabs asBTabs"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Assignment builder");
        TABS.forEach(([k, n, badge]) => { const b = btn(null, null, () => { S.btab = k; draw(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(S.btab === k)); b.setAttribute("aria-pressed", String(S.btab === k)); b.append(document.createTextNode(n)); if (badge) b.append(el("span", "asBBadge" + (badge === "!" ? " bad" : ""), badge)); tabs.append(b); });
        const panel = el("div", "asBPanel"); panel.setAttribute("role", "tabpanel");
        if (S.btab === "over") {
            panel.append(sec("", "Who gets it", who)); if (grpNote) panel.append(grpNote);
            panel.append(sec("", "Settings", st));
        } else if (S.btab === "qs") {
            if (grpNote) panel.append(grpNote);
            if (test && d.status !== "draft" && !C.isPaper(d) && !E.isExt(d)) panel.append(el("p", "asNote", "Already assigned: avoid changing, removing or reordering existing questions because students' answers refer to them. You can add new questions or mark Bonus."));
            panel.append(sec("", C.isPaper(d) ? "The paper test's questions" : "", qBody));
        } else {
            panel.append(sec("", "Due date", due));
        }
        const grid = el("div", "asBGrid tab-" + S.btab + (bank ? "" : " solo")), left = el("div", "asBLeft"); left.append(tabs, panel); grid.append(left);
        if (bank) { const right = el("aside", "asBRight"), rh = el("div", "asBRightTop"); right.setAttribute("aria-label", "Standards bank"); rh.append(el("h2", "asBRightH", test ? "Add questions" : "Add skills")); if (!C.isPaper(d) && d.skills.length) rh.append(el("span", "asBRightCnt", d.skills.length + (test ? " Qs" : " skills") + " · ~" + C.estimateMins(d) + "m")); right.append(rh, bank); grid.append(right); }
        if (S.btab !== "over") {
            const strip = el("div", "asSetStrip"), addPill = (label, warn) => { const b = btn("asSetPill" + (warn ? " warn" : ""), label, () => { S.btab = "over"; draw(); }); b.title = "Change on Overview"; strip.append(b); };
            addPill(clsLabel(d.cls) + " · " + (d.periods.length ? d.periods.join(", ") : "No periods"), !d.periods.length);
            addPill(E.isPaper(d) ? "Paper" : E.isExt(d) ? E.appName(d) : "Anchor Board");
            if (!E.isExt(d)) addPill("Show work: " + (o.work ? "On" : "Off"));
            if (test && !E.isExt(d)) { const sv = C.shownOf(d); addPill("Results: " + (sv === "none" ? "Manual release" : sv === "done" ? "On turn-in" : C.SHOWN.find((x) => x.v === sv).label + (d.due ? "" : " (no due date)"))); addPill("Corrections: " + (o.fixAuto ? "Auto (test stays open)" : "Manual (closes test)")); }
            wrap.append(strip);
        }
        wrap.append(grid);
        // footer
        const est = el("p", "asEst"); est.textContent = C.isPaper(d) ? d.paper.qs.length + " questions · " + C.paperTotal(d) + " points" + (C.paperBonus(d) ? " + " + C.paperBonus(d) + " bonus" : "") + " · " + new Set(d.paper.qs.filter((q) => !q.bx).map((q) => q.std).filter(Boolean)).size + " standards" + (d.paper.qs.some((q) => !q.bx && !q.std) ? " · pick a standard for every question" : "") + (d.paper.qs.length && !C.paperTotal(d) ? " · make at least one a regular question" : "") : d.skills.length ? "About " + C.estimateMins(d) + " minutes · " + d.skills.length + (C.isTest(d.type) ? (d.skills.length === 1 ? " question" : " questions") : d.skills.length === 1 ? " skill" : " skills") + " · " + (() => { const n = d.skills.reduce((s, x) => s + (d.type === "practice" && x.mix === "fresh" ? 0 : x.pool.length), 0), fr = d.type === "practice" && d.skills.some((x) => C.freshOn(x)); return n ? n + " problems to draw from" + (fr ? ", plus fresh numbers" : "") : fr ? "fresh numbers, new every time" : "0 problems"; })() : "Add at least one skill.";
        const foot = el("div", "asBGo"), sum = el("div", "asBSum"); dueLine = el("small", null, whoLine()); sum.append(est, dueLine); foot.append(sum);
        const fb = el("div", "asFootBtns");
        fb.append(btn("btn ghost asOnNavy", "Save draft", () => saveDraft(false)));
        const extMiss = E.isExt(d) ? E.extProblemsMissing(d) : [];
        if (extMiss.length) est.textContent += " · question" + (extMiss.length > 1 ? "s " : " ") + extMiss.join(", ") + " need" + (extMiss.length > 1 ? "" : "s") + " a bank problem to print (switch it from fresh numbers)";
        const go = btn("btn go", d.status === "open" ? "Save changes" : E.isExt(d) ? "Save it" : "Assign it", () => saveDraft(true)); go.disabled = (C.isPaper(d) ? !paperReady(d) : !d.skills.length || (C.isTest(d.type) && !C.testTotal(d.skills))) || !d.periods.length || (C.isPick(d) && !C.pickCount(d)) || extMiss.length > 0; fb.append(go);
        foot.append(fb); head.append(foot);
        if (S.err) wrap.insertBefore(el("p", "asErr", S.err), grid);
        out.append(wrap);
    }
    /** Dec 5 (spec 1.2): late dates. Each one gives part credit to work finished after the due time and by that date.
        The % box starts blank, like DeltaMath's; a row with no % is ignored. None at all: late work counts in full. */
    function lateDates(d) {
        const box = el("div", "asLate"); if (!d.due) return box;
        d.late = Array.isArray(d.late) ? d.late : [];
        d.late.forEach((x, j) => {
            const row = el("div", "asLateRow"); row.append(el("span", null, "Late date " + (j + 1)));
            const t = dateTime(x.at, "Late date " + (j + 1), (ms) => { x.at = ms; }, null);
            const p = el("input"); p.type = "number"; p.min = 0; p.max = 100; p.value = x.pct == null ? "" : x.pct; p.placeholder = "%"; p.className = "asLatePct"; p.setAttribute("aria-label", "Percent credit for late date " + (j + 1)); p.onchange = () => { x.pct = p.value === "" ? "" : Math.max(0, Math.min(100, Math.round(+p.value))); p.value = x.pct; soon(); };
            row.append(t, p, el("span", null, "% credit"), btn("btn ghost sm", "Remove", () => { d.late.splice(j, 1); draw(); }));
            if (x.at && x.at <= d.due) row.append(el("small", "asWarn", "Pick a time after the due time."));
            else if (x.pct === "" || x.pct == null) row.append(el("small", "asWarn", "Type a %."));
            box.append(row);
        });
        if (d.late.length < 5) box.append(btn("btn ghost sm", "Add late date", () => { const last = d.late.length ? +d.late[d.late.length - 1].at || d.due : d.due; d.late.push({ at: last + 864e5, pct: "" }); draw(); }));
        { const ln = el("small", "asNote", d.late.length ? "Late work earns that date's %. After the last one it doesn't count." : "No late dates: late work counts in full."); ln.title = "Students can still reach 100% complete. Work after the due time earns the late date's %; after the last late date it doesn't count toward the grade."; box.append(ln); }
        return box;
    }
    /** Dec 5: the paper test's questions: points and a standard each. Each standard becomes a skill with the bank's
        problems and fresh numbers (made on save). */
    const paperReady = (d) => d.paper.qs.length > 0 && d.paper.qs.every((q) => (q.bx || q.std) && +q.pts > 0) && C.paperTotal(d) > 0 && !!D.bank;   // Dec 11: a bonus question needs no standard (it is never corrected)
    function paperBuilder(d) {
        const box = el("div", "asPaper"), P = d.paper, STD = (STANDARDS[d.cls] || { standards: [] }).standards;
        const top = el("div", "asPaperTop");
        top.append(num("How many questions", P.qs.length, 1, 50, (v) => { while (P.qs.length < v) P.qs.push({ pts: (P.qs[P.qs.length - 1] || {}).pts || 10, std: (P.qs[P.qs.length - 1] || {}).std || "" }); P.qs.length = v; draw(); }));
        top.append(btn("btn ghost sm", "Same standard for all", () => { const s0 = (P.qs.find((q) => q.std) || {}).std; if (s0) P.qs.forEach((q) => { q.std = s0; }); draw(); }));
        top.append(btn("btn ghost sm", "Same points for all", () => { const p0 = +(P.qs[0] || {}).pts || 10; P.qs.forEach((q) => { q.pts = p0; }); draw(); }));
        box.append(top);
        const list = el("div", "asPaperQs");
        P.qs.forEach((q, j) => {
            const row = el("div", "asPaperQ"); row.append(el("b", null, "Q" + (j + 1)), mini("Points", q.pts, 1, 100, (v) => { q.pts = v; }));
            // Dec 11 (bonus Phase 2): a bonus question on the paper test adds what the student earned and is never corrected
            const bl = el("label", "asMini asBonus"), bc = el("input"); bc.type = "checkbox"; bc.checked = !!q.bx;
            bc.onchange = () => { if (bc.checked) q.bx = 1; else delete q.bx; draw(); soon(); }; bl.append(bc, el("span", null, "Bonus")); bl.title = "Points earned on it add to the score; points missed cost nothing. The test grade stops at 100%. It isn't corrected."; row.append(bl);
            if (q.bx) { row.append(el("small", "asPaperBxNote", "Not corrected")); list.append(row); return; }   // Dec 11: no standard to pick
            const l = el("label", "asMini"); l.append(el("span", null, "Standard")); const sel = el("select"); const o0 = el("option", null, "Pick one"); o0.value = ""; sel.append(o0);
            STD.forEach((x) => { const op = el("option", null, x.code); op.title = x.text; op.value = x.code; op.selected = x.code === q.std; sel.append(op); });
            sel.onchange = () => { q.std = sel.value; if (sel.value) P.qs.forEach((y, jj) => { if (jj > j && !y.std) y.std = sel.value; }); draw(); }; l.append(sel); row.append(l);
            list.append(row);
        });
        box.append(list);
        const total = C.paperTotal(d), bxT = C.paperBonus(d), stds = [...new Set(P.qs.filter((q) => !q.bx).map((q) => q.std).filter(Boolean))];
        if (P.qs.length && !total) box.append(el("p", "asWarn", "Every question is a bonus question. Make at least one a regular question."));
        box.append(el("p", "asNote", total + " points in all" + (bxT ? " + " + bxT + " bonus (not corrected)" : "") + " · " + stds.length + (stds.length === 1 ? " standard" : " standards") + (stds.length ? " (" + stds.join(", ") + ")" : "") + ". Students practice only the standards they lost points on: Correction Required right for one missed question, plus Add for each more question on that standard. Problems come from the bank and fresh numbers."));
        if (!D.bank) box.append(el("p", "asNote", "Loading the standards bank…"));
        return box;
    }
    /** One skill per standard on the paper test, with the bank's problems for this class and its fresh-number types. */
    function paperSkills(d) {
        const stds = [...new Set(d.paper.qs.filter((q) => !q.bx).map((q) => q.std).filter(Boolean))], STD = (STANDARDS[d.cls] || { standards: [] }).standards;
        d.skills = stds.map((code) => {
            const have = (d.skills || []).find((sk) => sk.std === code); if (have) return have;
            const s0 = STD.find((x) => x.code === code) || { text: "" };
            const pool = (D.bankFor ? D.bankFor(code, d.cls) : []).map(C.cleanItem), gen = templatesFor(code).map((t) => t.id);
            return Object.assign({ k: "p" + uidOf(), w: 1, pin: -1, src: "bank:" + code, name: code + " " + short(s0.text.split(/[,;.:]/)[0], 70), std: code, pool }, gen.length ? { gen, mix: pool.length ? "mix" : "fresh" } : {});
        });
    }
    const sec = (n, h, body) => { const s = el("section", "asSec"); if (h) { const hh = el("h2"); if (n) hh.append(el("span", "asNum", n)); hh.append(document.createTextNode(h)); s.append(hh); } s.append(body); return s; };
    // Dec 11: a number setting is one row with − and + (one tap each), and the box can still be typed in
    function num(label, v, min, max, fn) {
        const l = el("div", "asField asNumF"), id = "asN" + Math.random().toString(36).slice(2, 8), lab = el("label", null, label); lab.htmlFor = id; l.append(lab);
        const i = el("input"); i.id = id; i.type = "number"; i.min = min; i.max = max; i.value = v; i.inputMode = "numeric";
        const put = (x) => { x = Math.max(min, Math.min(max, Math.round(+x || min))); i.value = x; dn.disabled = x <= min; up.disabled = x >= max; fn(x); soon(); };
        i.onchange = () => put(i.value);
        const dn = btn("asStepB", "−", () => put(+i.value - 1)), up = btn("asStepB", "+", () => put(+i.value + 1));
        dn.setAttribute("aria-label", "Less: " + label); up.setAttribute("aria-label", "More: " + label); dn.disabled = +v <= min; up.disabled = +v >= max;
        const st = el("span", "asStep"); st.append(dn, i, up); l.append(st); return l;
    }
    /* Dec 10 (Eddie: "select specific students to assign something to ... for online test or printed"): who gets it,
       everyone in the periods or only the students picked by name. Students not picked never see their name on the
       join page, so they can't open it; a paper test prints only for the picked students. */
    function pickBox(d) {
        if (d.type === "fix" && !C.isPaper(d) && C.isPick(d)) return el("p", "asNote", "For the " + C.pickCount(d) + " students picked on the test, the same as the test.");   // Dec 11
        if (d.only || d.grp || (d.type === "fix" && !C.isPaper(d))) return null;
        const on = C.isPick(d), box = el("div", "asPickF");
        const mode = pick("Students", [{ v: "all", label: "Everyone in the periods" }, { v: "pick", label: "Only the students I pick" }], on ? "pick" : "all", (v) => { if (v === "pick") d.pick = d.pick && typeof d.pick === "object" ? d.pick : {}; else delete d.pick; draw(); });
        box.append(mode);
        if (!on) return box;
        if (!d.periods.length) { box.append(el("p", "asNote", "Tick a period above, then pick its students.")); return box; }
        d.periods.forEach((p) => {
            const names = shortOf(p), mine = new Set((d.pick[p] || []).map(Number)), fs = el("fieldset", "asPickWho");
            const lg = el("legend"); lg.append(document.createTextNode(p + " period: " + mine.size + " of " + names.length + " picked"));
            const set = (list) => { d.pick[p] = list; draw(); };
            fs.append(lg);
            if (names.length) { const act = el("div", "asPickAct"); act.append(btn("btn ghost sm", "All", () => set(names.map((_, i) => i))), btn("btn ghost sm", "None", () => set([]))); fs.append(act); }
            if (!names.length) fs.append(el("p", "asNote", "No roster for " + p + " period yet. Add it on the Rosters page."));
            names.forEach((n, i) => { const l = el("label", "asChk"), c = el("input"); c.type = "checkbox"; c.checked = mine.has(i);
                c.onchange = () => { const cur = new Set((d.pick[p] || []).map(Number)); if (c.checked) cur.add(i); else cur.delete(i); d.pick[p] = [...cur].sort((a, b) => a - b); draw(); };
                l.append(c, document.createTextNode(S.anon ? "Student " + (i + 1) : n)); fs.append(l); });
            box.append(fs);
        });
        const n = C.pickCount(d), none = d.periods.filter((p) => !((d.pick[p] || []).length));
        box.append(el("p", "asNote asPickSum", n ? "Only these " + n + (n === 1 ? " student" : " students") + " can open it with the code." + (C.isTest(d.type) ? " Paper copies print only for them." : "") + (none.length ? " Nobody is picked in " + none.join(", ") + " period, so it's left off." : "") : "Pick at least one student to assign it."));
        return box;
    }
    function pick(label, opts, v, fn) { const l = el("label", "asField"); l.append(el("span", null, label)); const s2 = el("select"); opts.forEach((x) => { const op = el("option", null, x.label); op.value = String(x.v); op.selected = String(x.v) === String(v); s2.append(op); }); s2.onchange = () => fn(s2.value); l.append(s2); return l; }
    /** Dec 11: who on this test has accommodations, where to change them, and a switch to turn them off for this test. */
    function accBox(d) {
        const o = d.opts, b = el("div", "tlAcc"), t = el("div");
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.2a6.5 6.5 0 013.5 5.8"/></svg>';
        const n = (d.periods || []).reduce((a, p) => a + AC.countIn(D.acc, D.setup, p, shortOf(p)), 0);
        t.append(el("b", null, !D.acc || !D.setup ? "Accommodations" : n ? n + (n === 1 ? " student gets" : " students get") + " accommodations on this" : "No accommodations in " + ((d.periods || []).length === 1 ? "this class" : "these classes")));
        const sm = el("small"); sm.append(o.noAcc ? "Turned off for this " + (d.type === "quiz" ? "quiz" : "test") + "." : "Extra time stretches the time limit. Each student sees theirs only on their own Chromebook. ");
        const a = el("a", null, "Change accommodations"); a.href = "fluency.html?view=extra"; a.target = "_blank"; a.rel = "noopener"; sm.append(a); t.append(sm);
        t.append(chk("Turn off accommodations for this " + (d.type === "quiz" ? "quiz" : "test"), !!o.noAcc, (v) => { o.noAcc = v; draw(); }));
        b.append(t); return b;
    }
    function chk(label, v, fn) { const l = el("label", "asChk"), i = el("input"); i.type = "checkbox"; i.checked = !!v; i.onchange = () => fn(i.checked); l.append(i, document.createTextNode(label)); return l; }
    /* Dec 6 (glitch audit #1): one date-and-time box stayed blank when only a date was picked from the calendar (the time
       part was still empty), and the redraw then cleared it. Now a date box and a time box: picking a date is enough, and
       the time starts at the last due time used here (3:20 PM until one is set). Clear empties both. */
    function dateTime(ms, label, set, clear) {
        const p = (x) => ("0" + x).slice(-2), at = ms ? new Date(ms) : null;
        const wrap = el("span", "asWhen"), dt = el("input"), tm = el("input"); dt.type = "date"; tm.type = "time";
        dt.setAttribute("aria-label", label + " date"); tm.setAttribute("aria-label", label + " time");
        dt.value = at ? at.getFullYear() + "-" + p(at.getMonth() + 1) + "-" + p(at.getDate()) : "";
        tm.value = at ? p(at.getHours()) + ":" + p(at.getMinutes()) : "";
        let cur = ms || 0;
        const commit = () => {
            if (!dt.value) { if (cur) { cur = 0; set(0); } return; }
            const t = /^\d{2}:\d{2}$/.test(tm.value) ? tm.value : (/^\d{2}:\d{2}$/.test(remember("dueTime") || "") ? remember("dueTime") : "15:20");
            const v = new Date(dt.value + "T" + t).getTime(); if (!isFinite(v)) return;
            if (!tm.value) tm.value = t;
            remember("dueTime", t); if (v !== cur) { cur = v; set(v); }
        };
        dt.onchange = commit; tm.onchange = commit; dt.oninput = commit;
        wrap.append(dt, tm);
        if (clear) wrap.append(btn("btn ghost sm", "Clear", clear));
        return wrap;
    }
    /** Dec 10: where students take a test: here (with a code) or in another app (printed, results brought back). */
    /** Names the teacher has typed for other apps, newest first, offered as suggestions (nothing built in). */
    function extRecent() { try { const a = JSON.parse(remember("extApps") || "[]"); return Array.isArray(a) ? a.filter((x) => typeof x === "string" && x.trim()).slice(0, 8) : []; } catch (e) { return []; } }
    function wherePick(d) {
        return pick("Students take it", [{ v: "here", label: "Here on Anchor Board (with a code)" }, { v: "paper", label: "On paper (print it, then scan it back)" }, { v: "ext", label: "In another app (you type its name)" }], E.isPaper(d) ? "paper" : E.isExt(d) ? "ext" : "here", (v) => {
            const o = d.opts;
            if (v === "paper") { d.ext = Object.assign({ app: "" }, d.ext, { via: "paper" }); o.fixAuto = false; o.shown = "none"; o.shuffle = false; o.pass = ""; }
            else if (v === "ext") { d.ext = { app: (d.ext && !E.isPaper(d) && d.ext.app) || "" }; o.fixAuto = false; o.shown = "none"; o.shuffle = false; o.pass = ""; }
            else { delete d.ext; o.shown = C.TEST_NEW.shown; o.fixAuto = true; }
            draw(); });
    }
    const autoTitle = (d) => (d.skills.length === 1 ? d.skills[0].name : d.skills.map((s) => s.std).filter(Boolean).slice(0, 4).join(", ")) + " " + C.TYPES[d.type].word;

    function skillsBuilder(d) {
        // left: where problems come from
        const pick = el("div", "asPick");
        const tabs = el("div", "tabs"); [["bank", "Standards bank"], ["sets", "My question sets"]].forEach(([k, n]) => { const b = btn(null, n, () => { S.src = k; draw(); }); b.setAttribute("aria-pressed", String(S.src === k)); tabs.append(b); });
        pick.append(tabs);
        const q0 = S.q.trim();
        if (S.src === "bank") {
            const sr = el("input", "asSearch"); sr.type = "search"; sr.placeholder = "Search standards: 8.5, slope, unit rate…"; sr.value = S.q; sr.setAttribute("aria-label", "Search standards");
            sr.oninput = () => { S.q = sr.value; clearTimeout(sr._t); sr._t = setTimeout(() => { const pos = sr.selectionStart; draw(); const n = document.querySelector(".asSearch"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ok */ } } }, 200); };
            const lv = el("div", "asLv"); lv.append(el("span", null, "Levels"));
            [1, 2, 3].forEach((n) => { const l = el("label", "asChk sm"), i = el("input"); i.type = "checkbox"; i.checked = S.lv.includes(n); i.onchange = () => { S.lv = i.checked ? S.lv.concat([n]) : S.lv.filter((x) => x !== n); if (!S.lv.length) S.lv = [n]; draw(); }; l.append(i, document.createTextNode(LEVELS[n])); lv.append(l); });
            // Dec 11: one tap adds a standard from this week's plan
            const wkC = (((D.wk || {})[d.cls] || {}).standards || []).filter((c) => typeof c === "string"), adders = {};
            const wkBox = wkC.length ? el("div", "asWeek") : null;
            pick.append(sr, lv);
            const ul = el("div", "asStdList");
            if (!D.bank) ul.append(el("p", "asNote", "Loading the bank…"));
            else {
                const STD = (STANDARDS[d.cls] || { standards: [] }).standards, q = S.q.trim().toLowerCase();
                STD.filter((s) => !q || (s.code + " " + s.text + " " + (s.domain || "")).toLowerCase().includes(q)).forEach((s) => {
                    const pool = D.bankFor(s.code, d.cls, S.lv);
                    const gen = templatesFor(s.code, S.lv).map((t) => t.id);   // Dec 4: fresh numbers (tests too since Phase 2; the bank stays their default)
                    if (!pool.length && !gen.length) return;
                    const have = d.skills.some((x) => x.src === "bank:" + s.code);
                    adders[s.code] = { have, s, add: () => addSkill(d, Object.assign({ src: "bank:" + s.code, name: s.code + " " + short(s.text.split(/[,;.:]/)[0], 70), std: s.code, pool: pool.map(C.cleanItem) }, gen.length ? { gen, mix: pool.length ? (C.isTest(d.type) ? "bank" : "mix") : "fresh" } : {})) };
                    const row = el("div", "asStd" + (have ? " in" : "")); row.style.setProperty("--sc", stdHue(s.code));
                    const t = el("div", "asStdT"); const txt = el("span", "asClamp" + (S.openStd === s.code ? " open" : ""), s.text); txt.title = S.openStd === s.code ? "Tap to fold" : "Tap to read it all"; txt.onclick = () => { S.openStd = S.openStd === s.code ? "" : s.code; draw(); };
                    t.append(el("b", null, s.code + (s.critical ? " ★" : "")), txt, el("small", null, pool.length + " problems · " + [1, 2, 3].map((n) => "L" + n + " " + pool.filter((x) => x.lvl === n).length).join(" · ")));   // Dec 9: shorter (Eddie: less wording)
                    const npic = templatesFor(s.code, S.lv).filter((x) => x.pic).length;
                    if (gen.length) { const f = el("small", "asFresh", "✦ Fresh numbers · " + gen.length + (gen.length === 1 ? " type" : " types") + (npic ? " · " + npic + " with pictures" : "")); f.title = "Fresh numbers: " + gen.length + " problem types" + (npic ? " (" + npic + " with a graph or number line)" : "") + (C.isTest(d.type) ? ". The bank is the default; switch a question to fresh numbers after adding it." : ", new numbers every time."); t.append(f); }
                    else { const f = el("small", "asFresh asNoFresh", "Bank only"); f.title = "Bank problems only (no fresh numbers for this standard yet)"; t.append(f); }   // Dec 5 audit: every row says which it is
                    const b = el("div", "asStdB");
                    b.append(btn("btn ghost sm", "Preview", () => preview({ k: "pv", name: s.code + " " + short(s.text, 50), std: s.code, pool: pool.map(C.cleanItem), gen: d.type === "practice" ? gen : [], mix: gen.length && d.type === "practice" ? "mix" : "bank" })));
                    const many = have ? Like.countFor(d.skills, "bank:" + s.code) : 0;
                    b.append(btn("btn" + (have ? " ghost" : "") + " sm", have ? (many > 1 ? many + " added ✓" : "Added ✓") : "Add", () => { if (have) return; addSkill(d, Object.assign({ src: "bank:" + s.code, name: s.code + " " + short(s.text.split(/[,;.:]/)[0], 70), std: s.code, pool: pool.map(C.cleanItem) }, gen.length ? { gen, mix: pool.length ? (C.isTest(d.type) ? "bank" : "mix") : "fresh" } : {})); }));
                    // Dec 9 (Eddie): on a quiz or test, one more question on this standard, with no repeat problems
                    if (have && C.isTest(d.type)) { const ab = btn("btn sm asLikeB", "+ Another", () => { const sib = Like.siblingsOf(d.skills, "bank:" + s.code); likeThis(d, sib[sib.length - 1].k); }); ab.title = "Add one more " + s.code + " question, a different problem"; ab.setAttribute("aria-label", "Add another " + s.code + " question"); b.append(ab); }
                    row.append(t, b); ul.append(row);
                });
                if (!ul.childNodes.length) ul.append(el("p", "asNote", "No standard matches. Try a code like 8.5 or a word like slope."));
            }
            if (wkBox && !q0) {
                wkBox.append(el("span", null, "On this week's plan"));
                wkC.forEach((c) => { const a = adders[c]; if (!a) return; const b = btn("asQChip" + (a.have ? " on" : ""), null, () => { if (!a.have) a.add(); }); b.append(a.have ? ico("check", 16) : ico("plus", 16), document.createTextNode(c)); b.title = c + " " + a.s.text; b.setAttribute("aria-pressed", String(a.have)); wkBox.append(b); });
                if (wkBox.childNodes.length > 1) pick.insertBefore(wkBox, sr);
            }
            pick.append(ul);
        } else {
            const ul = el("div", "asStdList");
            if (!D.sets.length) ul.append(el("p", "asNote", "No saved question sets yet. Make one in the Question Maker."));
            D.sets.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).forEach((m) => {
                const row = el("div", "asStd"); const t = el("div", "asStdT"); t.append(el("b", null, m.title || "Question set"), el("small", null, (m.clues || 0) + " questions · " + (m.cats || 0) + " categories"));
                const b = el("div", "asStdB"); b.append(btn("btn sm", "Add its categories", () => addSet(d, m.id))); row.append(t, b); ul.append(row);
            });
            pick.append(ul);
        }
        // right: what's in it
        const inn = el("div", "asIn"); inn.append(el("h3", null, "In this " + C.TYPES[d.type].word + " (" + d.skills.length + ")"));
        if (!d.skills.length) inn.append(el("p", "asNote", "Nothing yet. Add a standard on the left."));
        const testQ = C.isTest(d.type);
        // Dec 9 (Eddie picked "compact question list", after a look at DeltaMath's test builder): on a quiz or test each
        // question is one line; only the open one shows its controls. Drag a line (or ↑ ↓) to reorder.
        if (testQ && d.skills.length && !d.skills.some((x) => x.k === S.openQ)) S.openQ = d.skills[d.skills.length - 1].k;
        // Dec 11 (Eddie: fewer clicks, full names): practice skills use the same one-line rows; tap a row for its settings
        const qList = el("div", "asQList");
        d.skills.forEach((sk, k) => {
            const r = el("div", "asSk asQ" + (S.openQ === sk.k ? " open" : "") + (S.justAdded && S.justAdded === sk.k ? " asJust" : ""));
            r.dataset.k = sk.k; if (sk.std) r.style.setProperty("--sc", stdHue(sk.std));
            const repeat = testQ && sk.src && sk.mix !== "fresh" && !(sk.pin >= 0) && Like.mayRepeat(d.skills, sk.src);
            {
                const head = el("div", "asQHead"), grip = el("span", "asGrip", "⠿"); grip.setAttribute("aria-hidden", "true"); grip.title = "Drag to move";
                const open = btn("asQOpen", null, () => { S.openQ = S.openQ === sk.k ? "" : sk.k; draw(); });
                open.setAttribute("aria-expanded", String(S.openQ === sk.k));
                const fresh = (sk.gen || []).length && sk.pin < 0 && (sk.mix === "fresh" || !sk.pool.length);
                const lvs = sk.pin >= 0 || fresh ? "" : [1, 2, 3].filter((n) => sk.pool.some((x) => x.lvl === n)).map((n) => "L" + n).join(" ");
                const txt = el("span", "asQTxt"), tags = el("span", "asQTags");
                if (!testQ) tags.append(el("span", "asQTag", "Need " + (sk.need || d.opts.need) + ((sk.w || 1) !== 1 ? " · weight " + sk.w : "")), el("span", "asQTag" + (fresh ? " fr" : ""), sk.pin >= 0 ? "1 problem for everyone" : (sk.gen || []).length && sk.mix === "fresh" ? "Fresh numbers" : sk.pool.length + " problems" + ((sk.gen || []).length && sk.mix !== "bank" && sk.pin < 0 ? " + fresh numbers" : "")));
                else tags.append(C.isTest(d.type) && C.isBonus(sk) ? el("span", "asQTag asQBonus", "+" + (sk.w || 1) + " bonus") : el("span", "asQTag", (sk.w || 1) + " pts"), el("span", "asQTag" + (fresh ? " fr" : ""), sk.pin >= 0 ? "1 problem for everyone" : fresh ? "✦ Fresh numbers" : "Bank · " + sk.pool.length + (lvs ? " · " + lvs : "")));
                if (repeat) tags.append(el("span", "asQTag warn", "may repeat"));
                txt.append(el("span", "asQName", skillName(d, sk)), tags);
                open.append(el("b", "asQNum", (testQ ? "Q" : "") + (k + 1)), txt);
                const ib = (name, cls, label, fn) => { const b = btn("btn ghost sm asQIcon " + cls, null, fn); b.append(ico(name)); b.title = label; b.setAttribute("aria-label", label + (testQ ? ": question " : ": skill ") + (k + 1)); return b; };
                const pv = ib("eye", "asQPv", "Preview", () => preview(sk, k));
                const cp = testQ ? ib("copy", "asLikeB", "One more question like this", () => likeThis(d, k)) : null;
                const rm = ib("trash", "asRm", "Remove", () => { d.skills.splice(k, 1); draw(); });
                head.append(grip, open, pv); if (cp) head.append(cp); head.append(rm); r.append(head);
                // drag to reorder (mouse and Promethean pen; touch screens use ↑ ↓ inside the open question)
                head.draggable = true;
                head.ondragstart = (e) => { S.dragQ = k; r.classList.add("asDrag"); try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(k)); } catch (x) { /* ok */ } };
                head.ondragend = () => { r.classList.remove("asDrag"); document.querySelectorAll(".asQ.asOver").forEach((n) => n.classList.remove("asOver")); };
                r.ondragover = (e) => { if (S.dragQ == null) return; e.preventDefault(); r.classList.add("asOver"); };
                r.ondragleave = () => r.classList.remove("asOver");
                r.ondrop = (e) => { e.preventDefault(); const from = S.dragQ; S.dragQ = null; if (from == null || from === k) { draw(); return; } d.skills.splice(k, 0, d.skills.splice(from, 1)[0]); draw(); };
                if (S.openQ !== sk.k) { qList.append(r); return; }
            }
            const nm = el("input", "asSkName"); nm.value = sk.name; nm.maxLength = 80; nm.setAttribute("aria-label", "Skill name"); nm.oninput = () => { sk.name = nm.value; };
            const fr = d.type === "practice" && (sk.gen || []).length && sk.pin < 0;
            // Dec 4 Phase 2: a quiz or test question can use fresh numbers: one problem type for everyone, each student's own numbers
            const tf = C.isTest(d.type) && (sk.gen || []).length && sk.pin < 0, tfOn = tf && (sk.mix === "fresh" || !sk.pool.length);
            if (tf && !sk.pool.length) sk.mix = "fresh";
            const tname = tfOn ? ((templatesFor(sk.std).find((t) => t.id === sk.gen[C.testFreshType(sk)]) || {}).name || "") : "";
            const meta = el("small", null, (sk.pin >= 0 ? "1 problem for everyone" : tfOn ? "✦ Fresh numbers: \u201c" + tname + "\u201d, each student's own numbers" : fr && sk.mix === "fresh" ? "Fresh numbers only" : sk.pool.length + " problems" + (fr && sk.mix !== "bank" ? " + fresh numbers" : "") + (C.isTest(d.type) && sk.src && Like.countFor(d.skills, sk.src) > 1 && !Like.mayRepeat(d.skills, sk.src) ? " · no repeats" : "")));
            if (testQ) meta.title = (sk.std ? "Standard " + sk.std + ". " : "") + "No repeats: no problem is shared with its other " + (sk.std || "") + " questions.";
            const ctl = el("div", "asSkCtl");
            if (tf) {
                const l = el("label", "asMini asMix"), sel = el("select"); l.append(el("span", null, "Problem"));
                [["bank", "Bank"], ["fresh", "Fresh numbers"]].forEach(([v, t]) => { if (v === "bank" && !sk.pool.length) return; const o2 = el("option", null, t); o2.value = v; o2.selected = (tfOn ? "fresh" : "bank") === v; sel.append(o2); });
                sel.onchange = () => { sk.mix = sel.value; if (d.status === "draft" && sk.src) d.skills = Like.redeal(d.skills, sk.src); draw(); }; l.append(sel); ctl.append(l);
                if (tfOn && sk.gen.length > 1) {
                    const l2 = el("label", "asMini asMix"), s2 = el("select"); l2.append(el("span", null, "Type"));
                    sk.gen.forEach((id, j) => { const t = templatesFor(sk.std).find((x) => x.id === id); const o2 = el("option", null, t ? "L" + t.lvl + " · " + t.name + (t.pic ? " (picture)" : "") : id); o2.value = String(j); o2.selected = C.testFreshType(sk) === j; s2.append(o2); });
                    s2.onchange = () => { sk.ft = +s2.value; draw(); }; l2.append(s2); ctl.append(l2);
                }
            }
            if (fr) {
                const l = el("label", "asMini asMix"), sel = el("select"); l.append(el("span", null, "Problems"));
                [["mix", "Bank + fresh numbers"], ["fresh", "Fresh numbers only"], ["bank", "Bank only"]].forEach(([v, t]) => { if (v !== "fresh" && !sk.pool.length && v === "bank") return; const o2 = el("option", null, t); o2.value = v; o2.selected = (sk.mix || "mix") === v; sel.append(o2); });
                sel.onchange = () => { sk.mix = sel.value; draw(); }; l.append(sel); ctl.append(l);
            }
            if (d.type === "practice") ctl.append(mini("Need", sk.need || d.opts.need, 1, 10, (v) => { sk.need = v; }));
            if (C.isTest(d.type)) {
                ctl.append(mini("Points", sk.w || 1, 1, 100, (v) => { sk.w = v; }));
                // Dec 11 (Eddie): a bonus question adds its points when it's right and never counts against the total
                const bl = el("label", "asMini asBonus"), bc = el("input"); bc.type = "checkbox"; bc.checked = C.isBonus(sk);
                bc.onchange = () => { if (bc.checked) sk.bx = 1; else delete sk.bx; draw(); }; bl.append(bc, el("span", null, "Bonus")); bl.title = "A right answer adds these points; a wrong or blank one costs nothing. The score stops at 100%."; ctl.append(bl);
            }
            else ctl.append(mini("Weight", sk.w || 1, 1, 5, (v) => { sk.w = v; }));
            if (k > 0) { const up = btn("btn ghost sm", "↑", () => { d.skills.splice(k - 1, 0, d.skills.splice(k, 1)[0]); draw(); }); up.setAttribute("aria-label", "Move up"); ctl.append(up); }
            if (k < d.skills.length - 1) { const dn = btn("btn ghost sm", "↓", () => { d.skills.splice(k + 1, 0, d.skills.splice(k, 1)[0]); draw(); }); dn.setAttribute("aria-label", "Move down"); ctl.append(dn); }
            if (testQ) { const lb = btn("btn ghost sm asLikeB", "+ Like this", () => likeThis(d, k)); lb.title = "One more question like this: same standard, points and settings, a different problem"; lb.setAttribute("aria-label", "Add another question like " + sk.name); ctl.append(lb); }
            const lvBox = testQ ? levelPick(d, sk) : null;
            r.append(nm, meta); if (lvBox) r.append(lvBox); r.append(ctl);
            if (repeat) r.append(el("small", "asWarn", "Not enough " + (sk.std || "") + " bank problems to give each question its own: a student could see one twice. Try Fresh numbers on one."));
            qList.append(r);
        });
        inn.append(qList);
        if (testQ && d.skills.length && !C.testTotal(d.skills)) inn.append(el("p", "asWarn", "Every question is a bonus question. Make at least one a regular question."));
        if (testQ && d.skills.length) { const tot = el("p", "asQTot"); const bxT = C.bonusTotal(d.skills); tot.append(el("b", null, "Total points: " + C.testTotal(d.skills) + (bxT ? " + " + bxT + " bonus" : "")), document.createTextNode(" · About " + C.estimateMins(d) + " minutes · " + d.skills.length + (d.skills.length === 1 ? " question" : " questions"))); inn.append(tot); }
        return { pick, inn };
    }
    /** Dec 9: which levels a bank question draws from (L1 on-ramp, L2 on level, L3 stretch), like DeltaMath's problem
        types. Only on a draft: a handed-out test keeps its problems (students' answers point at them). The question's
        problems are rebuilt from the bank at those levels, leaving out the ones its same-standard questions hold. */
    function levelPick(d, sk) {
        if (d.status !== "draft" || !D.bank || !/^bank:/.test(sk.src || "") || sk.pin >= 0 || (sk.mix === "fresh" && (sk.gen || []).length)) return null;
        const all = D.bankFor(sk.std, d.cls); if (!all.length) return null;
        const have = [1, 2, 3].filter((n) => all.some((x) => x.lvl === n)); if (have.length < 2) return null;
        const on = Array.isArray(sk.lv) && sk.lv.length ? sk.lv : have.filter((n) => sk.pool.some((x) => x.lvl === n));
        const box = el("div", "asLv asQLv"); box.append(el("span", null, "Levels"));
        have.forEach((n) => {
            const l = el("label", "asChk sm"), i = el("input"); i.type = "checkbox"; i.checked = on.includes(n);
            i.onchange = () => {
                let lv = i.checked ? on.concat([n]) : on.filter((x) => x !== n); if (!lv.length) { i.checked = true; return; }
                lv = [...new Set(lv)].sort();
                const key = (it) => (it.id || "") + "|" + it.q + "|" + it.a;
                const taken = new Set(d.skills.filter((o) => o !== sk && o.src === sk.src && !(o.pin >= 0) && !(o.mix === "fresh" && (o.gen || []).length)).flatMap((o) => (o.pool || []).map(key)));
                const at = all.filter((x) => lv.includes(x.lvl)).map(C.cleanItem), free = at.filter((x) => !taken.has(key(x)));
                sk.lv = lv; sk.pool = free.length ? free : at; draw();
            };
            l.append(i, document.createTextNode(LEVELS[n] + " (" + all.filter((x) => x.lvl === n).length + ")")); box.append(l);
        });
        return box;
    }
    /** Dec 9 (Eddie): "+ Another" / "+ Like this" on a quiz or test: one more question like skills[k], then point at it. */
    function likeThis(d, k) {
        const src = d.skills[k]; if (!src) return;
        const out = Like.addLike(d.skills, k, () => "s" + uidOf(), d.status !== "draft" && !!d.code); if (!out) return;
        const nu = out.skills[out.at];
        if ((nu.gen || []).length) nu.ft = C.testFreshType(src);   // same problem type as the one it copies, new numbers
        d.skills = out.skills; S.justAdded = nu.k; S.openQ = nu.k; S.btab = "qs"; draw();
        const row = document.querySelector(".asSk.asJust"); if (row) { row.scrollIntoView({ block: "nearest", behavior: "smooth" }); setTimeout(() => { if (S.justAdded === nu.k) { S.justAdded = ""; row.classList.remove("asJust"); } }, 2200); }
    }
    function mini(label, v, min, max, fn) { const l = el("label", "asMini"); l.append(el("span", null, label)); const i = el("input"); i.type = "number"; i.min = min; i.max = max; i.value = v; i.onchange = () => { const x = Math.max(min, Math.min(max, Math.round(+i.value || min))); i.value = x; fn(x); soon(); }; l.append(i); return l; }
    // Dec 11: a practice skill lands folded (tap it for its settings); a test question opens as before
    function addSkill(d, sk) { const k = "s" + uidOf(); d.skills.push(Object.assign({ k, w: C.isTest(d.type) ? C.TEST_NEW.pts : 1, pin: -1 }, sk)); S.openQ = C.isTest(d.type) ? k : ""; S.btab = "qs"; draw(); }
    function addSet(d, id) {
        once("games/s_" + id, (set) => {
            if (!set) { S.err = "Couldn't open that question set."; draw(); return; }
            (set.cats || []).forEach((cat) => { const pool = (cat.clues || []).filter((x) => x && x.q && x.a).map((x) => C.cleanItem({ q: x.q, a: x.a, al: x.al, ch: x.ch, st: x.st, std: x.std || "" })); if (pool.length) addSkill(d, { src: "set:" + id + ":" + cat.n, name: (cat.n || set.title || "Questions").slice(0, 80), std: pool[0].std || "", pool }); });
        });
    }

    /* ---------- preview: a problem as a student sees it, another one, pin it ---------- */
    function preview(sk, k) {
        const dlg = $("prev"); dlg.textContent = "";
        // Dec 4: a skill with fresh numbers previews those (and bank problems too when mixed); each "Another one" is new
        const tfp = S.draft && C.isTest(S.draft.type) && C.testFreshOn(sk);   // a fresh test question: its one problem type, new numbers
        const fresh = tfp || (C.freshOn(sk) && (S.draft ? S.draft.type === "practice" : true));
        const freshPick = () => (tfp ? C.FRESH + Math.floor(Math.random() * 800000) * sk.gen.length + C.testFreshType(sk) : C.FRESH + Math.floor(Math.random() * 9e8));
        const pickOne = (not) => { if (tfp || (fresh && (sk.mix === "fresh" || !sk.pool.length || Math.random() < 0.5))) return freshPick(); if (sk.pool.length < 2) return 0; let j = not; while (j === not) j = Math.floor(Math.random() * sk.pool.length); return j; };
        let i = sk.pin >= 0 ? sk.pin : tfp || (fresh && (sk.mix === "fresh" || !sk.pool.length || Math.random() < 0.5)) ? freshPick() : Math.floor(Math.random() * sk.pool.length);
        const paint = () => {
            dlg.textContent = ""; const it = C.itemAt(sk, i); if (!it) { dlg.close(); return; }
            const h = el("div", "asPrevH"); h.append(el("b", null, sk.name), el("small", null, (C.isFresh(i) ? "✦ Fresh numbers · " + C.freshName(sk, i) : "Problem " + (i + 1) + " of " + sk.pool.length) + (it.lvl ? " · " + LEVELS[it.lvl] : ""))); dlg.append(h);
            dlg.append(mathEl("p", "asPrevQ", it.q));
            if (it.ch && it.ch.length) { const ul = el("ul", "asPrevCh"); it.ch.forEach((c, j) => ul.append(mathEl("li", null, "ABCDE"[j] + ". " + c))); dlg.append(ul); }
            const a = el("p", "asPrevA"); a.append("Answer: "); a.append(V.mathText(it.a)); if (it.al && it.al.length) a.append(el("small", null, "  Also accepted: " + it.al.join(", "))); dlg.append(a);
            const steps = C.stepsOf(it); if (steps.length) { const ol = el("ol", "asPrevSt"); steps.forEach((t) => ol.append(mathEl("li", null, t))); dlg.append(el("p", "asNote", "Worked steps students see after a miss:"), ol); }
            else dlg.append(el("p", "asNote", "No worked steps for this one yet; students see the answer."));
            const row = el("div", "asPrevBtns");
            row.append(btn("btn ghost", "Another one", () => { i = pickOne(i); paint(); }));
            if (k != null && S.draft && !C.isFresh(i)) {
                if (sk.pin === i) row.append(btn("btn ghost", "Use any problem from this skill", () => { sk.pin = -1; dlg.close(); draw(); }));
                else row.append(btn("btn ghost", "Use only this problem", () => { sk.pin = i; dlg.close(); draw(); }));
            }
            row.append(btn("btn", "Close", () => dlg.close())); dlg.append(row);
        };
        paint(); dlg.showModal();
    }

    /* ---------- save and assign ---------- */
    async function saveDraft(assign) {
        const d = S.draft; S.err = "";
        if (C.isPaper(d)) { paperSkills(d); if (!d.title.trim()) d.title = "Test corrections"; }
        if (!d.title.trim()) d.title = autoTitle(d);
        if (!E.isExt(d)) remember("defaults", JSON.stringify(Object.assign({}, d.opts, { pass: "", dv: 2, tl: 0, noAcc: false })));   // Dec 11: a time limit and "no accommodations" are for this test only   // Dec 10: another app's settings don't become the next test's
        if (!d.id) { d.id = uidOf(); d.at = Date.now(); }
        if (assign && d.status !== "open") { d.status = "open"; d.opened = Date.now(); }
        C.pickTidy(d, d.status !== "draft");
        status("Saving…");
        try {
            if (E.isExt(d)) { d.ext.i = E.extPicks(d); d.ext.app = E.isPaper(d) || E.appName(d) === "another app" ? "" : E.appName(d); if (d.ext.app) remember("extApps", JSON.stringify([d.ext.app].concat(extRecent().filter((a) => a.toLowerCase() !== d.ext.app.toLowerCase())).slice(0, 8))); d.opts.fixAuto = false; }
            if (d.status === "open" && !d.code && !E.isExt(d)) d.code = await freeCode();
            if (d.status === "open" && C.isTest(d.type) && d.opts.fixAuto && !d.fixId && !E.isExt(d)) await makeFixAhead(d);
            const clean = JSON.parse(JSON.stringify(d));
            await store.save("asg/a_" + d.id, clean); D.defs.set(d.id, clean);
            await saveIndex(clean);
            if (d.status !== "draft" && d.code) await rooms.save("asg/" + d.code, pubDoc(clean, namesFor(clean.periods, clean), user.uid));
            await shareSync(clean);   // Dec 15: an edit shows on the shared link too
            // Corrections, once assigned, are remembered on their test so the test's scores rise with them.
            // Dec 4 (Eddie: "Yes"): assigning corrections also closes the test, so nobody can still be taking it while the
            // corrections (which carry the key and the fresh-number templates) are open.
            if (clean.type === "fix" && clean.fixOf && clean.status === "open" && !C.fixAhead(clean)) { const t = D.defs.get(clean.fixOf); if (t && (t.fixId !== clean.id || t.status === "open")) { t.fixId = clean.id; const was = t.status; if (was === "open") t.status = "closed"; await saveDef(t); if (was === "open") syncNow(t.id); } }
            status(demo ? "Sample data" : "Live", "ok");
            /* Dec 11 (Eddie: a question changed to Bonus on a given test still came up in corrections): saving changes to a
               given test now re-runs its corrections, grades and results at once, not at the next student's answer. */
            if (d.status !== "draft" && C.isTest(d.type)) { syncSoon(d.id, true); accSync(); }
            S.draft = null; S.view = d.status === "draft" ? "list" : "results"; S.id = d.id; draw(); window.scrollTo(0, 0);
        } catch (e) { S.err = e && e.code === "too-big" ? "Too many fresh-numbers questions for this many students. Switch a few questions back to Bank and assign again." : "Couldn't save (" + ((e && e.code) || "connection") + "). Try again."; status("Not saved", "bad"); draw(); }
    }
    async function saveIndex(d) {
        const m = indexEntry(d); if (d.grp) m.grp = { band: d.grp.band, from: d.grp.from }; if (C.isPick(d)) m.pick = C.pickCount(d); if (d.arch) m.arch = d.arch; if (d.cat) m.cat = d.cat; if (d.fd) m.fd = d.fd; if (d.del) m.del = d.del; if (E.isExt(d)) m.ext = 1;
        D.index = (D.index || []).filter((x) => x.id !== d.id).concat([m]);
        await store.save("asg/index", { list: D.index, at: Date.now() });
        syncPub();
    }
    /* Dec 6 (Schoology audit, Eddie's pick: title, type and due date, no code): the Class Page lists each class's open
       assignments from pub/{uid}/asg/list. Written only when that public list changes; quiet on failure (it's extra). */
    async function syncPub() {
        if (D.index == null) return;
        const list = pubList(D.index), key = pubKey(list);
        try {
            if (pubWas == null) { const cur = await rooms.get("pub/" + user.uid + "/asg/list"); pubWas = pubKey(cur && cur.list); }
            if (key === pubWas) return;
            await rooms.save("pub/" + user.uid + "/asg/list", { list, at: Date.now() }); pubWas = key;
        } catch (e) { /* the class page keeps its last list; the next change tries again */ }
        finally { syncTV(); }
    }
    /* Dec 15 (Eddie: "share them the student dashboard, with an option for the view of a teacher"): one teacher view
       link per class. Its doc (share/{token}, js/shareAsg.js classDoc) holds the questions of that class's open
       assignments, no answers, no names, and follows every change to the list or an assignment. Which classes have a
       link is kept privately at asg/tview { c: { <class>: { t, at } } }. */
    const tviewWas = new Map(), tvRead = new Map();
    async function syncTV() {
        if (D.index == null || !D.tview) return;
        const on = Object.entries((D.tview && D.tview.c) || {}).filter(([, v]) => v && SH.okToken(v.t));
        for (const [cls, v] of on) {
            try {
                const ids = (D.index || []).filter((m) => m && m.cls === cls && m.status === "open").map((m) => m.id), defs = new Map();
                // D.defs holds what this page opened or saved (fresh); the rest is read once per visit (tvRead), to spare the daily read limit
                for (const id of ids) { let d = D.defs.get(id) || tvRead.get(id); if (!d && !demo) { d = await rooms.get("teacher/" + user.uid + "/asg/a_" + id).catch(() => null); if (d) tvRead.set(id, d); } if (d) defs.set(id, d); }
                const doc = SH.classDoc(user.uid, cls, D.index, defs), k = SH.shareKey(doc);
                if (tviewWas.get(v.t) === k) continue;
                await rooms.save("share/" + v.t, doc); tviewWas.set(v.t, k);
            } catch (e) { /* the link keeps its last copy; the next change tries again */ }
        }
    }
    async function tvSet(cls, on) {
        const c = Object.assign({}, (D.tview && D.tview.c) || {}), was = c[cls];
        S.tvMsg = "";
        try {
            if (on) { c[cls] = { t: (was && SH.okToken(was.t)) ? was.t : SH.newToken(), at: Date.now() }; }
            else { if (was && SH.okToken(was.t)) { await rooms.del("share/" + was.t); tviewWas.delete(was.t); } delete c[cls]; }
            D.tview = { c, at: Date.now() }; await store.save("asg/tview", D.tview);
            if (on) await syncTV();
            if (!on) S.tvMsg = clsLabel(cls) + ": link turned off.";
        } catch (e) { S.tvMsg = "Couldn't change it (" + ((e && e.code) || "connection") + "). Try again."; }
        draw();
    }
    function tvBox() {
        const box = el("section", "asShare asTv"), head = el("div", "asShareHead");
        const ht = el("div"); ht.append(el("h3", null, "Teacher view links")); ht.append(el("small", null, "One link per class: your Class Page as students see it, plus the questions of every open assignment. No login, no answers, no student names. New assignments show up on their own."));
        head.append(ht, btn("btn ghost sm", "Close", () => { S.tvOpen = false; S.tvMsg = ""; draw(); }));
        box.append(head);
        if (!D.tview) { box.append(el("p", "asNote", "Loading…")); return box; }
        classes.forEach((cls) => {
            const v = ((D.tview.c || {})[cls]) || null, row = el("div", "asTvRow");
            row.append(el("b", "asTvCls", clsLabel(cls)));
            if (v && SH.okToken(v.t)) {
                const url = SH.classUrl(location.origin, user.uid, cls, v.t), inp = el("input", "asShareUrl"); inp.readOnly = true; inp.value = url; inp.setAttribute("aria-label", clsLabel(cls) + " teacher view link"); inp.onfocus = () => inp.select();
                const cp = btn("btn go sm", "Copy link", () => { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { cp.textContent = "Copied"; setTimeout(() => { cp.textContent = "Copy link"; }, 1500); }, () => { inp.focus(); inp.select(); }); });
                const op = el("a", "btn ghost sm", "Open it"); op.href = url; op.target = "_blank"; op.rel = "noopener";
                const off = btn("btn ghost sm asShareOff", "Turn off", () => { off.disabled = true; tvSet(cls, false); });
                row.append(inp, cp, op, off);
            } else {
                const mk = btn("btn ghost sm", null, () => { mk.disabled = true; tvSet(cls, true); }); mk.append(ico("share"), document.createTextNode("Make the link")); row.append(mk);
            }
            box.append(row);
        });
        if (S.tvMsg) box.append(el("p", "asNote asShareMsg", S.tvMsg));
        return box;
    }
    async function freeCode() {
        for (let t = 0; t < 8; t++) {
            const code = C.newCode(); let a = null, r = null;
            try { a = await rooms.get("asg/" + code); } catch (e) { a = null; }
            try { r = await rooms.get("rooms/" + code); } catch (e) { r = null; }
            if (!a && !r) return code;
        }
        throw Object.assign(new Error("no code"), { code: "no free code" });
    }

    /* ---------- results ---------- */
    function results(out) {
        const d = def(S.id); if (!d) { out.append(skel()); return; }
        if (S.seen !== S.id) { S.seen = S.id; S.open = ""; S.err = ""; S.note = ""; S.more = ""; }
        watchEntries(d);
        const rows = scored(d), pers = d.periods || [];
        if (!S.period || !pers.includes(S.period)) S.period = pers[0];
        /* Dec 11 (Eddie: more organized, fewer clicks): one navy header (back, title, the code and its buttons), then one
           row with the period, the next step and Edit; everything else is in More. The Students top steps aside here
           (body.asDrill), so the heatmap is on the first screen. */
        const top = el("section", "asHead");
        const ht = el("div", "asHeadT");
        const back = btn("asBack", null, () => { S.more = ""; S.seen = ""; if (S.room) { S.room = false; S.anon = !!S.anonWas; document.body.classList.remove("asRoom"); } S.view = "list"; S.id = ""; draw(); window.scrollTo(0, 0); });
        back.append(ico("back", 16), document.createTextNode("Assignments"));
        const hc = el("div", "asChips"); hc.append(chip(C.TYPES[d.type].label, "t-" + d.type), chip(d.del ? "Deleted" : d.arch ? "Archived" : d.status === "open" ? "Open" : "Closed", "s-" + (d.del ? "del" : d.arch ? "arch" : d.status)));
        const test = C.isTest(d.type), rel = d.rel || "none", sv = test ? C.shownOf(d) : "none";
        if (test && !E.isExt(d)) {
            if (sv !== "none") { const sol = (C.SOLUTIONS.find((x) => x.v === (d.opts.sol || "yes")) || C.SOLUTIONS[0]).label.toLowerCase(); hc.append(chip("Results " + C.SHOWN.find((x) => x.v === sv).label.toLowerCase() + " · solutions " + sol, "s-open")); }
            else if (rel !== "none") hc.append(chip(rel === "answers" ? "Scores and answers released" : "Scores released", "s-open"));
        }
        { const fo = d.fd && (D.folders || []).find((f) => f.id === d.fd); if (fo) { const fc = chip("", "s-fold"); fc.append(ico("folder", 14), document.createTextNode(" " + fo.name)); hc.append(fc); } }
        ht.append(back, hc, el("h2", null, d.title));
        const facts = el("p", "asFacts"); facts.textContent = [clsLabel(d.cls), d.due ? "Due " + fmtWhen(d.due) + (d.opts.lock ? " (stops taking answers then)" : "") : "No due date", d.skills.length + (test ? (d.skills.length === 1 ? " question" : " questions") : (d.skills.length === 1 ? " skill" : " skills"))].join(" · "); ht.append(facts);
        top.append(ht);
        if (d.code) {
            const join = el("div", "asJoin");
            const jt = el("div", "asJoinT"); jt.append(el("small", null, "Students go to " + location.host + "/join"), el("b", "asBigCode", d.code));
            const jb = el("div", "asJoinBtns");
            const cp = icoBtn("copy", "Copy link", () => { navigator.clipboard && navigator.clipboard.writeText(joinUrl(d.code)).then(() => { cp.replaceChildren(ico("check")); cp.title = "Copied"; setTimeout(() => { cp.replaceChildren(ico("copy")); cp.title = "Copy link"; }, 1500); }, () => {}); });
            jb.append(cp);
            // Google's free "Share to Classroom" link: Classroom opens with the link ready to post (the teacher picks the class).
            jb.append(icoBtn("share", "Share to Google Classroom", () => { window.open("https://classroom.google.com/share?url=" + encodeURIComponent(joinUrl(d.code)) + "&title=" + encodeURIComponent(d.title || "Assignment") + "&body=" + encodeURIComponent("Open the link, or go to " + location.host + "/do and type code " + d.code + "."), "_blank", "noopener,width=640,height=720"); }));
            jb.append(icoBtn("big", "Show code big", () => bigCode(d)));
            jb.append(icoBtn("eye", "Student view: see it as a student does (nothing is saved)", () => openPeek("a", d.code)));   // Dec 14
            if (E.canPaperSome(d)) { const pb = paperUi().someBtn(d), lab = pb.title || "Paper copies"; pb.className = "asIco"; pb.replaceChildren(ico("print")); pb.setAttribute("aria-label", "Paper copies"); pb.title = "Paper copies: " + lab.charAt(0).toLowerCase() + lab.slice(1); pb.setAttribute("aria-pressed", String(!!(S.pp && S.pp.id === d.id && S.pp.open))); jb.append(pb); }   // Dec 10: paper copies for some students
            join.append(jt, jb); top.append(join);
        } else if (E.isExt(d)) top.append(E.isPaper(d) ? paperUi().box(d) : extBox(d));
        out.append(top);
        // the row: period, the next step, Run live, Edit, More
        const L0 = C.liveClean(d.live), live = d.code && d.status === "open" && !d.del && !d.arch, liveOn = live && !!L0;
        const act = el("div", "asActs asResActs");
        if (C.isTest(d.type) && !E.isExt(d) && C.shownOf(d) !== "none") { const sv = C.shownOf(d); act.append(el("span", "asResAuto", sv === "done" ? "Auto-releasing on turn-in" : "Auto-releasing " + C.SHOWN.find((x) => x.v === sv).label.toLowerCase() + (d.due ? "" : " (no due date)"))); }
        if (pers.length > 1) { const pt = el("div", "tabs asPerSeg"); pt.setAttribute("aria-label", "Period"); pers.forEach((p) => { const b = btn(null, p + " period", () => { S.period = p; S.open = ""; draw(); }); b.setAttribute("aria-pressed", String(p === S.period)); pt.append(b); }); act.append(pt); }
        act.append(el("span", "asGrow"));
        const rb = btn("btn " + (S.room ? "go" : "ghost") + " asRoomBtn", null, () => {
            S.room = !S.room; if (S.room) { S.anonWas = S.anon; S.anon = true; S.open = ""; if (!["launch", "heat", "stats"].includes(S.rv)) S.rv = "heat"; } else S.anon = !!S.anonWas;
            document.body.classList.toggle("asRoom", S.room); draw(); window.scrollTo(0, 0); });
        rb.append(ico("room"), document.createTextNode(S.room ? "Back to teacher view" : "Classroom view")); rb.title = "A screen to project: student names hidden, no settings or student answers";
        const menu = [];   // [icon, label, fn, note, cls]
        const goBtn = (label, fn, icon) => { const b = btn("btn go asNext", null, fn); if (icon) b.append(ico(icon)); b.append(document.createTextNode(label)); act.append(b); };
        if (S.room) act.append(rb);
        else {
            // the one amber next step (Dec 11): Restore, then for a test Release scores, then its corrections
            if (d.del) goBtn("Restore", () => undelete(d));
            else if (d.arch) goBtn("Restore", () => archive(d, false));
            const fixStep = test ? (d.fixId ? ["Open the corrections", () => { S.id = d.fixId; S.period = ""; draw(); }] : ["Start test corrections", () => makeFix(d, rows)]) : null;
            if (test && !d.fixId) fixDraftOf(d);
            let nextFix = false;
            if (test && !d.del && !d.arch) {
                if (E.isExt(d)) { /* Dec 10: results came from the other app; nothing is sent to students' devices */ nextFix = true; }
                else if (sv !== "none") { menu.push(["eyeOff", "Hide results", () => { d.opts.shown = "none"; forget("rel", d.id); release(d, "none"); }]); nextFix = true; }
                else if (rel === "none") { goBtn("Release scores", () => release(d, "score"), "send"); menu.push(["eye", "Release scores and answers", () => release(d, "answers")]); }
                else { if (rel === "score") menu.push(["eye", "Release answers too", () => release(d, "answers")]); menu.push(["eyeOff", "Hide results", () => release(d, "none")]); nextFix = true; }
            }
            if (fixStep) { if (nextFix && !d.del && !d.arch) goBtn(fixStep[0], fixStep[1], "fix"); else menu.unshift(["fix", fixStep[0], fixStep[1], d.fixId ? "" : "Only the questions each student missed"]); }
            if (d.type === "fix" && d.fixOf) menu.push(["back", "Back to the test", () => { S.id = d.fixOf; S.period = ""; draw(); }]);
            if (live && !liveOn) { const lb = btn("btn ghost", null, () => liveStart(d)); lb.append(ico("live"), document.createTextNode("Run live")); lb.title = "Run this with " + S.period + " period: start, pause, freeze screens and pace them"; act.append(lb); }
            const eb = btn("btn ghost", null, () => { S.draft = JSON.parse(JSON.stringify(d)); S.view = "build"; draw(); window.scrollTo(0, 0); }); eb.append(ico("edit"), document.createTextNode("Edit")); act.append(eb);
            menu.push(["room", "Classroom view", rb.onclick, "Safe to project: no names"]);
            if (canAgain(d)) menu.push(["again", "Assign again", () => assignAgain(d), "A new draft with these questions, no dates"]);
            if (SH.canShare(d) && !d.del) menu.push(["share", d.share ? "Share with a teacher (link on)" : "Share with a teacher", () => { S.shr = d.id; draw(); }, "View only, no login, no student names"]);   // Dec 15
            if (!d.del && !d.arch) {
                if (d.status === "open") menu.push(["lock", "Close it", () => setStatus(d, "closed")]);
                else {
                    menu.push(["unlock", "Reopen", () => {
                        // Dec 10 audit: corrections made with the button carry the test's answers (anyone with their code can read them)
                        const f = C.isTest(d.type) && d.fixId ? D.defs.get(d.fixId) : null;
                        if (f && f.type === "fix" && !C.fixAhead(f) && f.status === "open" && !f.del && !confirm("This test's corrections are open, and they include the answers to every question. A student taking the test now could open the corrections and see them. Reopen it anyway? (Closing the corrections first is safer.)")) return;
                        setStatus(d, "open"); }]);
                    menu.push(["archive", "Archive", () => archive(d, true)]);
                }
            }
            menu.push(null, ["trash", d.del ? "Delete forever" : "Delete", () => { S.ask = S.ask === d.id ? "" : d.id; draw(); }, "", "danger"]);
            act.append(moreMenu(menu, folderPick(d, () => saveDef(d))));
        }
        out.append(act);
        if (S.shr === d.id && !S.room) out.append(shareBox(d));   // Dec 15: Share with a teacher
        { const hb = heldBox(d); if (hb) out.append(hb); }   // Dec 11 (#1): a name picked on two Chromebooks
        if (E.isPaper(d) || (d.code && E.canPaperSome(d))) { const pp = paperUi().printPanel(d); if (pp) out.append(pp); }
        if (S.ask === d.id) out.append(askDelete(d, rows));
        if (liveOn && !S.room) out.append(liveBar(d, pers));   // Dec 11: the live controls show once Run live is on
        if (S.err) out.append(el("p", "asErr", S.err));
        if (S.note) out.append(el("p", "asNote asOk", S.note));
        const names = namesFor([S.period], d)[S.period] || [], nN = names.filter(Boolean).length, mine = rows.filter((r) => r.per === S.period), started = mine.filter((r) => r.started);
        /* Dec 17 (Eddie): "Roster order" is the Rosters page's order, the current one (names comes from the roster as it is
           now). "PowerSchool order" (only for a period with one saved) is the file's. The board (room view) keeps Roster order. */
        if (S.rs == null) S.rs = okSort(remember("rsort"));
        classRk = classRank(names, !S.room && sortNow(S.rs, hasOrder(D.order, S.period)) === "file" ? ((D.order || {}).per || {})[S.period] : null);
        if (E.isExt(d)) out.append(E.isPaper(d) ? paperUi().panel(d, S.period) : extPanel(d, S.period));
        else if (E.hasPaperSome(d)) { const pn = paperUi().panel(d, S.period); if (pn) out.append(pn); }
        // the numbers, in one row (Dec 11)
        const tiles = el("div", "asKpis");
        const tile = (b, s, sm) => { const t = el("div", "asKpi"); t.append(el("b", null, b), el("span", null, s)); if (sm) t.append(el("small", null, sm)); return t; };
        const avg = (f) => (started.length ? started.reduce((s, r) => s + f(r), 0) / started.length : null);
        // Dec 6 (glitch audit #4): "1 of 21 started, 21 not yet" when the one was a typed name. Count the class list, then typed names.
        const onList = mine.filter((r) => r.ni >= 0 && r.started).length, typedN = started.length - onList;
        tiles.append(tile(nN ? onList + " of " + nN : String(started.length), E.isExt(d) ? "results in" : "started", (nN ? (nN - onList) + " not yet" : "") + (nN && typedN ? " · +" + typedN + (typedN === 1 ? " typed name" : " typed names") : "")));
        tiles.append(tile(C.pct(avg((r) => (r.withFix != null ? r.withFix : r.grade))), "average grade", "points earned"));
        tiles.append(tile(C.pct(avg((r) => r.complete)), "average complete", C.isTest(d.type) ? "how much was answered" : "how far toward the target"));
        if (C.isTest(d.type)) tiles.append(tile(String(mine.filter((r) => r.done).length), "turned in"));
        else tiles.append(tile(String(started.reduce((s, r) => s + r.tries, 0)), "tries", (() => { const v = started.reduce((s, r) => s + r.viewed, 0); return v + (v === 1 ? " solution viewed" : " solutions viewed"); })()));
        out.append(tiles);
        if (d.type === "fix" && !C.isPaper(d)) { const wp = whyPanel(d, mine); if (wp) out.append(wp); }
        // Dec 5: Heatmap (Magma's colors) or the students table. Dec 11: Follow-ups is a tab with a count; the skill
        // cards sit at the top of Stats, so the heatmap is on the first screen.
        const fuOk = d.type !== "fix" && !d.grp && started.length > 0;
        if (E.isExt(d) && S.rv === "launch") S.rv = "heat";   // Dec 10: an outside-app test has no code to launch
        if (S.rv === "fu" && (!fuOk || S.room)) S.rv = "heat";
        let fuN = 0;
        if (fuOk) { const fus = d.fus || {}; fuN = C.followGroups(d, rows).filter((b) => b.who.length && !(fus[b.v] && (D.index || []).some((x) => x.id === fus[b.v]))).length; }
        const vt = el("div", "asResTabs"), vs = el("div", "tabs asTabScroll"); vs.setAttribute("aria-label", "Results view");
        [["heat", "Heatmap"], ["stats", "Stats"], ["list", "Students"], ["log", "Problem log"], ["fu", "Follow-ups"], ["launch", "Launch"]]
            .filter(([v]) => (!S.room || ["launch", "heat", "stats"].includes(v)) && !(v === "launch" && E.isExt(d)) && !(v === "fu" && !fuOk))
            .forEach(([v, label]) => { const b = btn(null, label, () => { S.rv = v; remember("rv", v); draw(); }); b.setAttribute("aria-pressed", String(S.rv === v)); if (v === "fu" && fuN) b.append(el("span", "asBadge", String(fuN))); vs.append(b); });
        vt.append(vs);
        // Dec 11 (Eddie): sort the students: roster, first name, last name, or score (lowest or highest first). Remembered.
        if (S.rs == null) S.rs = okSort(remember("rsort"));
        if (!S.room && ["heat", "stats", "list"].includes(S.rv)) {   // on the board (room view) the roster order stays: no ranking by score in front of the class
            if (S.rs == null) S.rs = okSort(remember("rsort"));
            const l = el("label", "asSortBy"), sel = el("select"); l.append(el("span", null, "Sort"), sel); l.title = "Order of the students";
            const hasO = hasOrder(D.order, S.period), now = sortNow(S.rs, hasO);   // Dec 17: PowerSchool order is its own choice, for a period with one saved
            sortsFor(hasO).forEach(([v, t]) => { const o2 = el("option", null, t); o2.value = v; o2.selected = now === v; sel.append(o2); });
            sel.onchange = () => { S.rs = okSort(sel.value); remember("rsort", S.rs); draw(); }; vt.append(l);
        }
        if (!S.room && ["heat", "log", "stats"].includes(S.rv)) { const an = chk("Hide names", S.anon, (v) => { S.anon = v; draw(); }); an.classList.add("asAnon"); an.title = "Shows Student 1, 2, … instead of names"; vt.append(an); }   // Dec 6 audit: the long label ran off the tab row
        out.append(vt);
        out.append(S.rv === "heat" ? heatGrid(d, mine, { [S.period]: names }) : S.rv === "log" ? problemLog(d, mine)
            : S.rv === "stats" ? (() => { const b = el("div"); b.append(skillStrip(d, started, mine, { [S.period]: names }), statsView(d, mine, { [S.period]: names })); return b; })()
            : S.rv === "fu" ? followPanel(d, rows) : S.rv === "launch" ? launchView(d)
            : (() => { const b = el("div"); b.append(studentTable(d, mine, names), pctNote(d, "list")); return b; })());
        // Dec 11: a quiz or test student opened on the Heatmap, Stats or Students tab shows in the panel (js/asgPanel.js),
        // with the students in the same order as the Students tab for ← and →
        // Dec 11 (panel Phase 2): practice and corrections open in the panel too; the board (room view) keeps the row
        if (!S.room) { const pr = sortRows(started.slice().sort((a, b) => (a.ni < 0) - (b.ni < 0) || a.ni - b.ni || a.nm.localeCompare(b.nm)), S.rs, (r) => r.nm, (r) => (r.withFix != null ? r.withFix : r.grade), rkRow);
            panelUi().sync(d, pr, { avg: started.length ? avg((r) => (r.withFix != null ? r.withFix : r.grade)) : null }); }
        else if (panelM) panelM.sync(d, [], {});
        if (!S.room) { const sy = el("p", "asNote asSync"); const syv = D.synced.get(d.id); sy.textContent = syv ? "Sent to Student Progress " + ago(syv) + ". It sends again while this page is open." : E.isExt(d) ? "Results go to Student Progress and Class Data when you bring them in below." : "Results go to Student Progress and Class Data as students work."; out.append(sy); }
    }
    // Dec 11: one student's test in a panel (js/asgPanel.js). var: draw() can run before this line
    var panelM = null;
    function panelUi() { return panelM || (panelM = mountPanel({ S, C, V, el, btn, ico, mathEl, draw, fmtWhen, flagOf: rowFlag, fsOf: (r) => FSC.add(r.fsl), fsLine: FSC.line, pointsBox, countIt, countIn, strip: stripFigures, sameAnswer: V.sameAnswer,
        skillName, workNote, paperBox: (d, r) => (C.isPaper(d) ? paperEntryBox(d, r) : null),
        sbRow: (d, r, k) => { if (C.isPaper(d) || !d.code) return null; const b = el("div", "spSb"); sbRows(d, r, b, C.keyCheck(d), k); return b.childNodes.length ? b : null; },
        workThumb, workLoading: (d, r) => !!d.code && D.work.get(d.id + "|" + r.key) === null,
        stdText: (d, code) => { const x = ((STANDARDS[d.cls] || { standards: [] }).standards || []).find((y) => y.code === code); return x ? x.text : ""; } })); }
    // Dec 10: a paper test printed here and scanned back in (js/paperPanel.js)
    var paperM = null;   // var: draw() can run before this line
    function paperUi() { return paperM || (paperM = mountPaper({ S, D, el, btn, draw, saveDef, mathEl, extPrint, extGrid, fmtWhen, remember, matchRoster, spotsOf,   // Dec 17: spotsOf, saved paper rows by name
        rosterNames: (per) => V.shortNames((D.rosters[per] || []).filter(Boolean)), unprintable: (d) => E.paperUnprintable(d), who: (d, per) => C.pickIn(d, per) })); }
    /* ---------- Dec 10: a test given in another app (Magma Math and the like) ----------
       The navy box where a code would be: which app, and the two printouts. The panel under the period tabs brings
       one period's results in (a report file, a paste, or taps), then everything below reads them like any test. */
    function extBox(d) {
        const box = el("div", "asJoin asExtBox");
        box.append(el("small", null, "Students take it in"), el("b", "asExtApp", E.appName(d)));
        const jb = el("div", "asJoinBtns");
        const p1 = btn("btn ghost sm", "Print the test", () => extPrint(d, false)); p1.title = "Save it as a PDF and upload it to " + E.appName(d) + ". Numbered questions, no answers.";
        const p2 = btn("btn ghost sm", "Print the answer key", () => extPrint(d, true)); p2.title = "To check the answers " + E.appName(d) + " reads from the PDF";
        jb.append(p1, p2); box.append(jb);
        return box;
    }
    /** The test or its key, printed from this page (the browser's Save as PDF makes the file to upload). */
    function extPrint(d, key) {
        document.getElementById("asPrint")?.remove();
        const sheet = E.extSheet(d), pg = el("div"); pg.id = "asPrint"; pg.className = "asPrint" + (key ? " key" : "");
        const h = el("header", "asPrHead"); h.append(el("h1", null, d.title + (key ? " (answer key)" : "")));
        if (!key) h.append(el("p", "asPrName", "Name ______________________________     Period ______"));
        h.append(el("p", "asPrSub", clsLabel(d.cls) + " · " + sheet.length + " questions"));
        pg.append(h);
        const ol = el("ol", "asPrQs");
        sheet.forEach((x, k) => {
            const li = el("li", "asPrQ"), bq = C.isTest(d.type) && C.isBonus(d.skills[k]);
            if (bq) li.append(el("b", "asPrBx", "Bonus · +" + x.w + (x.w === 1 ? " point " : " points ")));   // Dec 11
            if (key) { li.append(mathEl("span", "asPrA", String(x.a))); const ci = x.ch.findIndex((c) => String(c) === String(x.a)); if (ci >= 0) li.append(el("span", "asPrL", " (" + "ABCDEFGH"[ci] + ")")); if (x.std) li.append(el("small", "asPrStd", "  " + x.std)); }
            else { li.append(mathEl("div", "asPrText", x.q)); if (x.ch.length) { const cl = el("ol", "asPrCh"); cl.type = "A"; x.ch.forEach((c) => cl.append(mathEl("li", null, String(c)))); li.append(cl); } }
            ol.append(li);
        });
        pg.append(ol); document.body.append(pg); document.body.classList.add("asPrinting");
        const done = () => { document.body.classList.remove("asPrinting"); pg.remove(); window.removeEventListener("afterprint", done); };
        window.addEventListener("afterprint", done); setTimeout(() => window.print(), 60);
    }
    /** One period's results from the other app: load or paste the report, fix anything by tapping, then save. */
    function extPanel(d, per) {
        const nQ = d.skills.length, roster = (D.rosters[per] || []).filter(Boolean), names = V.shortNames(roster);
        const got = ((d.ext.got || {})[per]) || null;
        // Dec 10 audit: the saved results are the starting point for every report loaded (a makeup report used to wipe the period)
        const savedGrid = () => { const g = names.map(() => Array.from({ length: nQ }, () => null)), rws = (got && got.rows) || [], at = spotsOf(rws, names, matchRoster);   // Dec 17: by name
            rws.forEach((r, j) => { r = Object.assign({}, r, { ni: at[j] }); if (r.ni >= 0 && r.ni < g.length) g[r.ni] = (r.ok || []).slice(0, nQ).concat(Array(Math.max(0, nQ - (r.ok || []).length)).fill(null)); }); return g; };
        if (!S.xr || S.xr.id !== d.id || S.xr.per !== per) S.xr = { id: d.id, per, grid: savedGrid(), odd: [], msg: "", src: got ? got.src : "", open: !got };
        const X = S.xr, app = E.appName(d), card = el("section", "asExtPanel"), on = C.pickIn(d, per);   // Dec 10: only the picked students
        const head = el("div", "asExtHead"), ht = el("div"); ht.append(el("h3", null, "Results from " + app + ", " + per + " period"));
        ht.append(el("small", null, got ? got.rows.length + (got.rows.length === 1 ? " student" : " students") + " brought in " + fmtWhen(got.at) : "Not brought in yet"));
        head.append(ht);
        if (!X.open) { head.append(btn("btn ghost sm", "Change results", () => { X.open = true; draw(); })); card.append(head); return card; }
        card.append(head);
        if (!roster.length) { card.append(el("p", "asNote", "Add the " + per + " period roster on the Rosters page first, so results can match your students.")); return card; }
        // 1. the report
        const how = el("div", "asExtLoad");
        const lab = el("label", "btn ghost sm asExtFile"); lab.append(document.createTextNode("Load the report (Excel or CSV)"));
        const fi = el("input"); fi.type = "file"; fi.accept = ".xlsx,.csv,.tsv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"; fi.hidden = true; lab.append(fi);
        const ta = el("textarea", "asExtPaste"); ta.rows = 2; ta.placeholder = "or paste the table here"; ta.setAttribute("aria-label", "Paste the results table");
        how.append(lab, ta);
        card.append(el("p", "asNote", "Download the results from " + app + " and load the file, or copy the table and paste it. Names match your roster, and Problem 1 is question 1. You can also just tap the boxes below."), how);
        const take = (rows, src) => {
            const r = E.readReport(rows, nQ); if (!r.ok) { X.msg = r.why; draw(); return; }
            const grid = savedGrid(), odd = [], hit = new Set(); let off = 0;
            const kept = grid.filter((g) => g.some((v) => v != null)).length;
            r.rows.forEach((x) => { const i = matchRoster(x.nm, roster); if (i >= 0 && on && !on.has(i)) { off++; return; } if (i < 0 || hit.has(i)) odd.push({ nm: x.nm, ok: x.ok, pick: "" }); else { hit.add(i); grid[i] = x.ok; } });
            X.grid = grid; X.odd = odd; X.src = src; X.base = grid.map((g) => g.slice()); X.hit = hit;
            const miss = nQ - r.cols.length;
            X.msg = "Read " + r.rows.length + (r.rows.length === 1 ? " student" : " students") + " and " + r.cols.length + " of " + nQ + " questions." + (miss > 0 ? " " + miss + (miss === 1 ? " question wasn't" : " questions weren't") + " in the report; tap those in." : "") + (r.unread ? " " + r.unread + (r.unread === 1 ? " box couldn't" : " boxes couldn't") + " be read and show as not taken." : "") + (odd.length ? " " + odd.length + (odd.length === 1 ? " name needs" : " names need") + " a match." : "") + (r.rows.length && r.rows.every((x) => /^student \d+$/i.test(x.nm)) ? " The names are hidden (Student 1, Student 2, …). Download the report again with names showing, or match each one below." : "");
            if (off) X.msg += " Left out " + off + (off === 1 ? " student" : " students") + " who weren't picked for this test.";
            if (kept) X.msg += " Results already saved for students not in this report are kept.";
            draw();
        };
        fi.onchange = async () => { const f = fi.files[0]; fi.value = ""; if (!f) return;
            if (/\.xlsx$/i.test(f.name)) { try { const sh = (await readXlsx(f)).filter((x) => x.rows.length); const best = sh.reduce((b, x) => (!b || x.rows.length > b.rows.length ? x : b), null); if (!best) throw new Error("empty"); take(best.rows, "file"); } catch (e) { X.msg = "Couldn't read that Excel file. Try downloading it as CSV, or copy the table and paste it."; draw(); } return; }
            if (/\.(xls|pdf|png|jpe?g)$/i.test(f.name)) { X.msg = "That file is a picture or an old Excel file. Load an .xlsx or .csv, or copy the table and paste it."; draw(); return; }
            take(E.splitText(await f.text()), "file"); };
        ta.onchange = () => { if (ta.value.trim()) take(E.splitText(ta.value), "paste"); };
        if (X.msg) card.append(el("p", "asNote asExtMsg", X.msg));
        // 2. names that didn't match the roster
        if (X.odd.length) {
            const ob = el("div", "asExtOdd"); ob.append(el("b", null, "Match these names to your roster"));
            X.odd.forEach((o) => { const l = el("label", "asExtOddRow"); l.append(el("span", null, o.nm));
                // Dec 10 audit: a student the report already matched, or another name here picked, isn't offered; changing a pick puts the old student back
                const taken = new Set([...(X.hit || [])].map(String).concat(X.odd.filter((p) => p !== o && p.pick !== "").map((p) => p.pick)));
                const sel = el("select"); [["", "Leave out"]].concat(names.map((n, i) => [String(i), n]).filter(([v]) => (!on || on.has(+v)) && !taken.has(v))).forEach(([v, t]) => { const op = el("option", null, t); op.value = v; op.selected = o.pick === v; sel.append(op); });
                sel.onchange = () => { const was = o.pick; if (was !== "" && X.base) X.grid[+was] = X.base[+was].slice(); o.pick = sel.value; if (sel.value !== "") X.grid[+sel.value] = o.ok.slice(); draw(); }; l.append(sel); ob.append(l); });
            card.append(ob);
        }
        // 3. the grid: tap a box for right, missed, not taken
        card.append(extGrid(d, X, names, on ? { hide: (i) => !on.has(i) } : {}));
        // 4. save
        const n = X.grid.filter((r) => r.some((v) => v != null)).length, fb = el("div", "asExtFoot");
        const sv = btn("btn go", "Save " + n + (n === 1 ? " result" : " results") + " for " + per + " period", async () => {
            d.ext.got = d.ext.got || {};
            d.ext.got[per] = { at: Date.now(), src: X.src || "tap", rows: X.grid.map((ok, ni) => ({ ni, nm: names[ni], ok })).filter((r) => r.ok.some((v) => v != null)) };
            await saveDef(d); if (S.err) return;
            X.open = false; X.msg = ""; X.odd = [];
            const left = (d.periods || []).filter((p) => !(d.ext.got || {})[p]);
            S.note = "Saved " + n + (n === 1 ? " result" : " results") + " for " + per + " period." + (left.length ? " Still to bring in: " + left.join(", ") + "." : " Every period is in. Start test corrections when you're ready."); draw();
        });
        sv.disabled = !n; fb.append(sv);
        if (got) fb.append(btn("btn ghost", "Cancel", () => { S.xr = null; draw(); }));
        card.append(fb);
        return card;
    }
    /** The results grid: a row per student, a box per question; a tap goes right, missed, not taken. Shared by
        another app's results and scanned paper (opts.flag(i, k) marks a box that still needs a look; opts.tap(i, k, v) after a tap). */
    function extGrid(d, X, names, opts = {}) {
        const nQ = d.skills.length, frag = document.createDocumentFragment();
        const wrap = el("div", "asExtWrap"), t = el("table", "asExtGrid"), hr = el("tr");
        hr.append(el("th", "asExtName", "Student")); for (let k = 0; k < nQ; k++) { const bq = C.isTest(d.type) && C.isBonus(d.skills[k]), th = el("th", null, String(k + 1)); if (bq) th.append(el("small", "asBxNote", " bonus")); th.title = skillName(d, d.skills[k]) + (bq ? " · bonus: adds " + (d.skills[k].w || 1) + " points when right, costs nothing when missed" : ""); hr.append(th); } hr.append(el("th", null, "%"));
        const thead = el("thead"); thead.append(hr); t.append(thead);
        const tb = el("tbody"), wts = d.skills.map((sk) => +sk.w || 1), tot = (C.isTest(d.type) ? C.testTotal(d.skills) : wts.reduce((a, b) => a + b, 0)) || 1, SYM = { 1: "✓", 0: "✗" }, LBL = { 1: "right", 0: "missed" };
        names.forEach((n, i) => {
            if (opts.hide && opts.hide(i)) return;   // Dec 10: a student not picked for this assignment
            const row = X.grid[i], tr = el("tr"), nm = el("th", "asExtName", S.anon ? "Student " + (i + 1) : n); nm.scope = "row"; tr.append(nm);
            row.forEach((v, k) => { const fl = opts.flag ? opts.flag(i, k) : false, td = el("td"), b = btn("asExtC", fl ? "?" : v == null ? "–" : SYM[v], () => { row[k] = v == null ? 1 : v === 1 ? 0 : null; if (opts.tap) opts.tap(i, k, row[k]); draw(); });
                b.dataset.v = fl ? "?" : v == null ? "" : String(v); b.setAttribute("aria-label", (S.anon ? "Student " + (i + 1) : n) + ", question " + (k + 1) + ": " + (fl ? "needs a look" : v == null ? "not taken" : LBL[v])); td.append(b); tr.append(td); });
            const any = row.some((v) => v != null), pc = Math.min(1, row.reduce((s2, v, k) => s2 + (v === 1 ? wts[k] : 0), 0) / tot);   // Dec 11: bonus questions add on top, at most 100%
            tr.append(el("td", "asExtPct", any ? Math.round(pc * 100) + "%" : ""));
            if (!any) tr.classList.add("blank");
            tb.append(tr);
        });
        t.append(tb); wrap.append(t); frag.append(wrap);
        const key = el("p", "asHeatKey asExtKey"); [["1", "✓ right"], ["0", "✗ missed"], ...(opts.flag ? [["?", "? needs a look (above)"]] : []), ["", "– not taken (leave a whole row blank for a student who was absent)"]].forEach(([v, txt]) => { const sp = el("span"), i2 = el("i", "asExtSw"); i2.dataset.v = v; sp.append(i2, document.createTextNode(txt)); key.append(sp); });
        frag.append(key);
        return frag;
    }
    /** Students × questions (tests, corrections) or skills (practice). Green right the first time, orange after misses
        (the number is the misses), red not yet (the number is the tries), grey not tried. Tap a row for its attempts. */
    function heatGrid(d, mine, names) {
        const H = C.heatmap(d, mine, names), wrap = el("div", "asTblWrap asHeatWrap"), t = el("table", "asTbl asHeat");
        const hr = el("tr"), lead = el("th", "asHeatLead"); lead.append(el("b", null, C.pct(H.avg)), el("small", null, "class average")); hr.append(lead);
        H.cols.forEach((c) => { const th = el("th", "asHeatH" + (c.ace ? " ace" : "")); th.title = d.skills[c.k].name + (c.ace ? " · everyone who tried it got it: a discussion opportunity" : "");
            th.append(el("b", null, C.pct(c.pct)), el("span", null, C.isTest(d.type) || d.type === "fix" ? c.label + (c.bx ? " bonus" : "") : skillName(d, d.skills[c.k])), el("small", "asHeatN", c.tried ? c.good + " of " + c.tried + (C.isTest(d.type) || d.type === "fix" ? " right" : " who tried, mastered") : "not tried yet")); if (c.ace) th.append(el("small", "asAce", "★ discuss")); hr.append(th); });
        const th = el("thead"); th.append(hr); t.append(th);
        const tb = el("tbody"), word = { g: "right the first time", o: "right after misses", r: C.isTest(d.type) || d.type === "fix" ? "not right yet" : "working on it, target not reached yet", e: "not tried", x: "not missed on the test" };   // Dec 6 (glitch audit #4): red on practice means the target isn't reached yet, not that nothing is right
        sortRows(H.rows, S.room ? "roster" : S.rs, (x) => x.nm, (x) => x.g, rkRow).forEach((row, j) => {
            const r = row.r, tr = el("tr", "asRow" + (r && r.started ? "" : " none") + (r && S.open === r.key ? " open" : "")), nm = S.anon ? "Student " + (j + 1) : row.nm;
            const td0 = el("td", "asNm"); td0.append(el("b", null, nm), el("small", null, row.g != null ? " " + C.pct(row.g) : " not started")); if (row.bx) td0.append(el("small", "asBxNote", " +" + row.bx + " bonus"));   // Dec 11: where the points came from
            if (r && r.cutN > 0) { const w = el("small", "asWarn", " ⚑ " + r.cutN + " not counted"); w.title = r.cutN + (r.cutN === 1 ? " answer was" : " answers were") + " changed after this student turned in the test (on any device). Those don't count; the score is what they turned in. Details on the Students tab."; td0.append(w); }   // Dec 10 (test audit #1)
            tr.append(td0);
            row.cells.forEach((x, k) => { const td = el("td", "asHc"); td.dataset.c = x.c; td.textContent = x.pts != null ? x.pts + "/" + x.w : x.n ? String(x.n) : x.c === "g" ? "✓" : "";
                td.title = (S.anon ? "" : row.nm + ", ") + H.cols[k].label + ": " + word[x.c] + (x.n ? " (" + x.n + (x.c === "o" ? (x.n === 1 ? " miss)" : " misses)") : x.n === 1 ? " try)" : " tries)") : "") + (x.pts != null ? " (" + x.pts + " of " + x.w + " points, set by you)" : ""); tr.append(td); });
            if (r && r.started) { tr.tabIndex = 0; tr.onclick = () => { if (S.room) return; S.open = S.open === r.key ? "" : r.key; draw(); }; tr.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tr.onclick(); } }; }
            tb.append(tr);
            if (r && S.open === r.key && S.room && !C.isTest(d.type)) { const dr = el("tr", "asDetail"), td = el("td"); td.colSpan = 1 + H.cols.length; td.append(history(d, r)); dr.append(td); tb.append(dr); }
        });
        t.append(tb); wrap.append(t);
        const key = el("p", "asHeatKey"); [["g", C.isTest(d.type) || d.type === "fix" ? "Right the first time" : "Reached the target, no misses"], ["o", C.isTest(d.type) || d.type === "fix" ? "Right after misses (number = misses)" : "Reached the target after misses (number = misses)"], ["r", C.isTest(d.type) || d.type === "fix" ? "Not right yet (number = tries)" : "Working on it, target not reached yet (number = tries)"], ["e", "Not tried"]].forEach(([c, w]) => { const k = el("span"); const sw = el("i"); sw.dataset.c = c; k.append(sw, document.createTextNode(w)); key.append(k); });
        const box = el("div"); box.append(wrap, key, pctNote(d, "heat")); return box;
    }
    /** Dec 5 (spec 3.6, Magma's Stats): students × standards, a bar for each (% right of what they tried, the heatmap's
        rule), the class % per standard on top. Colours use the follow-up bands (80% / 50%). Tap a name for their attempts. */
    function statsView(d, mine, names) {
        const check = C.keyCheck(d), test = C.isTest(d.type) || d.type === "fix";
        const count = test ? null : (r, k) => { const run = (r.lg || []).filter((x) => +x.k === k && +x.o !== 3); return { tried: run.length, good: run.filter((x) => check(k, +x.i, x.y)).length }; };
        const B = St.byStandard(C.heatmap(d, mine, names), count), STD = (STANDARDS[d.cls] || { standards: [] }).standards;
        const box = el("div"), wrap = el("div", "asTblWrap"), t = el("table", "asTbl asStats"), hr = el("tr");
        hr.append(el("th", "asNm", "Student"));
        B.stds.forEach((s2) => { const th = el("th"), info = STD.find((x) => x.code === s2.std); th.title = info ? s2.std + ": " + info.text : s2.std;
            th.append(el("b", null, s2.std), el("small", null, s2.tried ? C.pct(s2.pct) + (test ? " right" : " of answers right") : "not tried yet")); hr.append(th); });
        const th = el("thead"); th.append(hr); t.append(th); const tb = el("tbody");
        sortRows(B.rows, S.room ? "roster" : S.rs, (x) => x.nm, (x) => (x.r && x.r.started ? (x.r.withFix != null ? x.r.withFix : x.r.grade) : null), rkRow).forEach((row, j) => {
            const r = row.r, tr = el("tr", "asRow" + (r && r.started ? "" : " none") + (r && S.open === r.key ? " open" : ""));
            tr.append(el("td", "asNm", S.anon ? "Student " + (j + 1) : row.nm));
            row.cells.forEach((c) => { const td = el("td", "asStatC");
                if (c) { const bar = el("div", "asStatBar"), fill = el("i"); fill.style.width = Math.round(c.pct * 100) + "%"; fill.dataset.band = St.band(c.pct); bar.append(fill); td.append(bar, el("small", null, C.pct(c.pct) + " · " + (Math.round(c.good * 10) / 10) + " of " + c.tried + (test ? "" : c.tried === 1 ? " answer" : " answers"))); }
                else td.append(el("small", "asMute", "—"));
                tr.append(td); });
            if (r && r.started) { tr.tabIndex = 0; tr.onclick = () => { if (S.room) return; S.open = S.open === r.key ? "" : r.key; draw(); }; }
            tb.append(tr);
            if (r && S.open === r.key && S.room && !C.isTest(d.type)) { const dr = el("tr", "asDetail"), td = el("td"); td.colSpan = 1 + B.stds.length; td.append(history(d, r)); dr.append(td); tb.append(dr); }
        });
        t.append(tb); wrap.append(t); box.append(wrap);
        const key = el("p", "asHeatKey"); [["top", "80% and up"], ["mid", "50–79%"], ["low", "under 50%"]].forEach(([b, w]) => { const k = el("span"); const sw = el("i", "asStatSw"); sw.dataset.band = b; k.append(sw, document.createTextNode(w)); key.append(k); });
        key.append(el("span", null, test ? "% right of the questions each student answered, by standard." : "% of each student's checked answers that were right, by standard."));
        box.append(key, pctNote(d, "stats")); return box;
    }
    /** Dec 5 (Eddie's live look): the skill list (cards until Dec 12), the heatmap and Stats each give a percent for the same standard, and
        they count different things, so each view says what its percent counts and how it differs from the other two. */
    function pctNote(d, here) {
        const p = el("p", "asNote asPctNote"), test = C.isTest(d.type) || d.type === "fix";
        const txt = test
            ? { heat: "A column's percent is the share of students who answered that question and got it right. Stats groups questions by standard.",
                stats: "Each percent here is the share of answers right on that standard, across all its questions. The heatmap shows one question at a time." }
            : { heat: "A column's percent counts only students who tried that skill: how many of them reached the target. The skill list on Stats counts every student who started, and the Stats table counts every answer, so the three percents can differ.",
                stats: "Each percent here is right answers out of every answer checked on that standard, misses included. The skill list above counts students who reached the target, and the heatmap counts only students who tried the skill, so the three percents can differ.",
                list: (() => { const need = +((d.opts || {}).need) || 4, of = (d.skills || []).reduce((a, sk) => a + (+sk.need || need), 0) || need;
                    return "Grade is right answers out of the targets for every skill added up (" + of + " here), so 2 right is " + Math.round(200 / of) + "% even when every answer so far was right. Stats counts right out of answers checked, so it can be higher."; })() };
        if (test && here === "list") return el("span");
        p.append(el("b", null, "What this percent counts: "), document.createTextNode(txt[here]));
        return p;
    }
    /** Dec 5 (spec 3.6, Magma's Launch): for each standard, its key words from the content bank and an example at each
        level from the assignment's own problems (Mild = on-ramp, Medium = on level, Spicy = stretch): Show answer, New one,
        and Model, a blank page to work it out on the board. Nothing here is saved. */
    /** Dec 5: assignments made before Dec 5 hold answer choices cut at 80 characters. Show the bank's full problem when
        it is still in the bank (same id), so a long choice reads in full. */
    function fullItem(it) {
        if (!it || !it.id || !D.bank) return it;
        if (!D.byId) { D.byId = new Map(); D.bank.forEach((x) => { if (x && x.id) D.byId.set(x.id, x); }); }
        const x = D.byId.get(it.id); if (!x) return it;
        const c = C.cleanItem(x); return c.q === it.q ? Object.assign({}, it, { ch: c.ch.length === (it.ch || []).length ? c.ch : it.ch, a: c.a }) : it;
    }
    function launchView(d) {
        const box = el("div", "asLaunch");
        // Dec 6 (audit: "Loading key words…" never ended on the live site): give up after 15 s and offer a retry,
        // so the page never sits on "Loading" (the content bank is three large files).
        if (!D.content) { D.content = "loading"; const t = setTimeout(() => { if (D.content === "loading") { D.content = "slow"; soon(); } }, 15000);
            import("./stdContent.js?v=2").then((m) => { clearTimeout(t); D.content = m; soon(); }).catch(() => { clearTimeout(t); D.content = "slow"; soon(); }); }
        const api = D.content && D.content.contentOf ? D.content : null, STD = (STANDARDS[d.cls] || { standards: [] }).standards;
        S.ex = S.ex || {};
        const stds = []; d.skills.forEach((sk, k) => { const code = sk.std || ""; let g = stds.find((x) => x.code === code); if (!g) stds.push((g = { code, ks: [] })); g.ks.push(k); });
        stds.forEach((g) => {
            const sec = el("section", "asLaunchStd"), info = STD.find((x) => x.code === g.code), c = api && g.code ? api.contentOf(g.code) : null;
            const h = el("div", "asLaunchHead"); h.append(el("h3", null, g.code ? g.code : "Problems")); if (info) h.append(el("p", null, info.text));
            if (c && c.student && c.student[0]) h.append(el("p", "asIcan", api.fx(c.student[0])));
            sec.append(h);
            if (g.code) sec.append(el("h4", null, "Key words"), wordCards(g.code, c, api));
            const exs = el("div", "asExs"), pool = [];
            g.ks.forEach((k) => (d.skills[k].pool || []).forEach((it, i) => pool.push({ k, i, it: fullItem(it) })));
            [1, 2, 3].forEach((lvl) => {
                const id = d.id + "|" + g.code + "|" + lvl, st = S.ex[id] || (S.ex[id] = { skip: [], open: false, n: Math.floor(Math.random() * 997), cur: null });
                if (st.cur == null || !pool[st.cur]) st.cur = St.exampleAt(pool.map((y) => y.it), lvl, st.skip, st.n);
                const at = st.cur, x = at >= 0 ? pool[at] : null;
                const card = el("div", "asExC"); card.dataset.lv = lvl;
                card.append(el("span", "asExLv", St.LEVEL_NAMES[lvl]));
                if (!x) { card.append(el("p", "asNote", "No " + St.LEVEL_NAMES[lvl].toLowerCase() + " problem in this assignment.")); exs.append(card); return; }
                card.append(mathEl("div", "asExQ", x.it.q));
                if (x.it.ch && x.it.ch.length) { const ul = el("ol", "asExCh"); x.it.ch.forEach((ch) => ul.append(mathEl("li", null, ch))); card.append(ul); }
                else card.append(el("p", "asNote asExTyped", "Students type the answer (no choices)."));
                if (st.open) { const a = el("div", "asExA"); a.append(el("b", null, "Answer: ")); a.append(V.mathText(x.it.a)); card.append(a); }
                const row = el("div", "asExBtns");
                row.append(btn("btn ghost sm", st.open ? "Hide answer" : "Show answer", () => { st.open = !st.open; draw(); }));
                row.append(btn("btn ghost sm", "New one", () => { st.open = false; st.n += 1 + Math.floor(Math.random() * 7); st.skip.push(at); st.cur = null; draw(); }));
                row.append(btn("btn ghost sm", "Model", () => modelPad(x.it, St.LEVEL_NAMES[lvl])));
                card.append(row); exs.append(card);
            });
            sec.append(el("h4", null, "Example problems"), exs);
            box.append(sec);
        });
        box.append(el("p", "asNote", "Key words come from the standards content bank; the examples come from this assignment's own problems, so students may meet one later."));
        return box;
    }
    /** Dec 5 (spec 3.6: Magma's vocabulary cards, Word / Definition / Example, editable). The content bank's first 4
        words for a standard, until the teacher edits them; then the teacher's list (saved as asg/words, per standard,
        used by every assignment on that standard). "Use the bank's words" goes back. */
    function wordCards(code, c, api) {
        if (D.words === undefined) { D.words = null; once("asg/words", (w) => { D.words = (w && w.s) || {}; soon(); }); }
        const mine = D.words && D.words[code], bank = c && c.vocab ? c.vocab.filter((v) => v.term && v.def).slice(0, 4).map((v) => ({ t: v.term, d: api.fx(v.def), ex: "" })) : [];
        const list = mine || bank, box = el("div", "asVocab"), ed = S.wordEd === code;
        if (!list.length && !ed) {
            if (D.content === "slow") { const p = el("p", "asNote", "Key words didn't load. "); p.append(btn("btn ghost sm", "Try again", () => { D.content = null; draw(); })); box.append(p); }
            else box.append(el("p", "asNote", D.content === "loading" ? "Loading key words…" : "No key words for this standard yet."));
        }
        if (ed) {
            const rows = (S.wordDraft = S.wordDraft || list.map((x) => Object.assign({}, x)));
            rows.forEach((x, j) => {
                const card = el("div", "asVocabC asVocabEd");
                const inp = (label, key, max, area) => { const l = el("label", "asMini"); l.append(el("span", null, label)); const i = el(area ? "textarea" : "input"); i.maxLength = max; if (area) i.rows = 2; i.value = x[key] || ""; i.oninput = () => { x[key] = i.value; }; l.append(i); return l; };
                card.append(inp("Word", "t", 40), inp("Meaning", "d", 220, true), inp("Example (optional)", "ex", 120));
                card.append(btn("btn ghost sm asDanger", "Remove", () => { rows.splice(j, 1); draw(); }));
                box.append(card);
            });
            const bar = el("div", "asExBtns asVocabBar");
            if (rows.length < 8) bar.append(btn("btn ghost sm", "Add a word", () => { rows.push({ t: "", d: "", ex: "" }); draw(); }));
            bar.append(btn("btn go sm", "Save words", () => saveWords(code, rows.filter((x) => String(x.t || "").trim() && String(x.d || "").trim()))));
            bar.append(btn("btn ghost sm", "Cancel", () => { S.wordEd = ""; S.wordDraft = null; draw(); }));
            if (mine) bar.append(btn("btn ghost sm", "Use the bank's words", () => saveWords(code, null)));
            const wrap = el("div"); wrap.append(box, bar); return wrap;
        }
        list.forEach((v) => { const card = el("div", "asVocabC"); card.append(el("b", null, v.t), el("p", null, v.d)); if (v.ex) card.append(el("p", "asVocabEx", "Example: " + v.ex)); box.append(card); });
        const wrap = el("div"); wrap.append(box);
        if (D.words !== null) { const bar = el("div", "asExBtns asVocabBar asNoRoom"); bar.append(btn("btn ghost sm", "Edit words", () => { S.wordEd = code; S.wordDraft = null; draw(); })); if (mine) bar.append(el("small", "asMute", "Your words")); wrap.append(bar); }
        return wrap;
    }
    async function saveWords(code, rows) {
        const all = Object.assign({}, D.words || {});
        if (rows) all[code] = rows.slice(0, 8).map((x) => ({ t: String(x.t).trim().slice(0, 40), d: String(x.d).trim().slice(0, 220), ex: String(x.ex || "").trim().slice(0, 120) })); else delete all[code];
        try { await store.save("asg/words", { s: all, at: Date.now() }); D.words = all; S.wordEd = ""; S.wordDraft = null; S.err = ""; }
        catch (e) { S.err = "Couldn't save the words (" + ((e && e.code) || "connection") + ")."; }
        draw();
    }
    /** A blank page to model a problem on (pen, 3 colours, undo, clear). Nothing is saved. */
    function modelPad(it, lvl) {
        const dlg = $("prev"); if (dlg._stop) dlg._stop(); dlg.textContent = ""; dlg.className = "asPrev asReplay";
        const head = el("div", "asRpHead"); head.append(el("b", null, "Model it · " + lvl)); const q = mathEl("span", null, it.q); head.append(q);
        const cv = el("canvas", "asRpCv asModelCv"); cv.width = 1000; cv.height = 600; const x = cv.getContext("2d");
        let lines = [], cur = null, color = "#14213D";
        const paint = () => { x.clearRect(0, 0, 1000, 600); x.lineCap = x.lineJoin = "round"; lines.forEach((l) => drawInk(x, { pts: l.p, w: 5, color: l.c, done: l !== cur, key: l, sig: l.p.length })); };   // Dec 8: smooth ink
        const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 1000 / r.width, (e.clientY - r.top) * 600 / r.height]; };
        cv.onpointerdown = (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (z) { /* ok */ } cur = { c: color, p: [at(e)] }; lines.push(cur); paint(); };
        cv.onpointermove = (e) => { if (!cur) return; cur.p.push(at(e)); paint(); };
        cv.onpointerup = cv.onpointercancel = () => { cur = null; paint(); };
        const paper = el("div", "asRpPaper"); paper.append(cv);
        const ctl = el("div", "asRpCtl");
        [["#14213D", "Navy"], ["#1552D6", "Blue"], ["#C62828", "Red"]].forEach(([c, n]) => { const b = btn("btn ghost sm asPenB", n, () => { color = c; [...ctl.querySelectorAll(".asPenB")].forEach((y) => y.setAttribute("aria-pressed", String(y === b))); }); b.style.color = c; b.setAttribute("aria-pressed", String(c === color)); ctl.append(b); });
        ctl.append(btn("btn ghost sm", "Undo", () => { lines.pop(); paint(); }), btn("btn ghost sm", "Clear", () => { lines = []; paint(); }));
        const a = el("p", "asNote"); a.append("Answer: "); a.append(V.mathText(it.a));
        const close = btn("btn", "Close", () => dlg.close());
        dlg.onclose = () => { dlg.className = "asPrev"; dlg.onclose = null; };
        dlg.append(head, paper, ctl, a, close); if (!dlg.open) dlg.showModal();
    }
    /** Dec 5 (spec 3.6: Magma's START / PAUSE / END, Freeze student screens, Pace students). For one period at a time
        (S.period). Each tap saves the assignment once; students' pages follow on the listener they already have. */
    // Dec 11: Run live starts the live bar for this period (same as its own first button)
    function liveStart(d) { d.live = C.liveNext(d.live, S.period, { st: "wait", fz: false, pace: 0 }); draw(); saveDef(d); }
    /** Dec 11: the More menu on an assignment's results. items: [icon, label, fn, note, cls] or null for a line. */
    /* ---------- Dec 15: Share with a teacher (js/shareAsg.js) ----------
       Eddie: another teacher wants to see his assignments, and her school login won't work here. A view-only copy of
       the questions at share/{token}, opened with no sign-in at share.html#{token}. No names, codes, results or grades;
       the key only when he turns it on. The copy follows his edits (shareSync on every save) and Turn off deletes it. */
    const SHARED = new Map();   // token -> what was last written, so a save with no change to the questions writes nothing
    async function shareSync(d) {
        if (!d || !d.share || !SH.okToken(d.share.t)) return;
        if (!SH.canShare(d) || d.del) return;
        const doc = SH.shareDoc(d, user.uid, !!d.share.key), k = SH.shareKey(doc);
        if (SHARED.get(d.share.t) === k) return;
        await rooms.save("share/" + d.share.t, doc); SHARED.set(d.share.t, k);
    }
    async function shareOn(d, key) {
        const was = d.share ? Object.assign({}, d.share) : null;
        d.share = { t: (was && SH.okToken(was.t)) ? was.t : SH.newToken(), key: !!key, at: (was && was.at) || Date.now() };
        S.shrMsg = ""; await saveDef(d);
        if (S.err) { if (was) d.share = was; else delete d.share; S.shrMsg = "Couldn't make the link. Try again."; draw(); }
    }
    async function shareOff(d, quiet) {
        const t = d.share && d.share.t;
        try { if (SH.okToken(t)) await rooms.del("share/" + t); } catch (e) { if (!quiet) { S.shrMsg = "Couldn't turn it off (" + ((e && e.code) || "connection") + "). Try again."; draw(); return; } }
        if (t) SHARED.delete(t);
        delete d.share;
        if (!quiet) { S.shrMsg = "Link turned off. Anyone who opens it now sees that it's off."; await saveDef(d); }
    }
    function shareBox(d) {
        const box = el("section", "asShare"), head = el("div", "asShareHead");
        const ht = el("div"); ht.append(el("h3", null, "Share with a teacher")); ht.append(el("small", null, "A view-only link. No login. Never shows student names, codes, scores or work."));
        head.append(ht, btn("btn ghost sm", "Close", () => { S.shr = ""; S.shrMsg = ""; draw(); }));
        box.append(head);
        const sh = d.share && SH.okToken(d.share.t) ? d.share : null;
        const keyRow = el("label", "asShareKey"), kc = el("input"); kc.type = "checkbox"; kc.checked = !!(sh && sh.key);
        keyRow.append(kc, el("span", null, "Include the answer key"));
        if (!sh) {
            box.append(el("p", "asNote", "She sees the title, the standards and each question with its choices, the way students see them." + (C.isTest(d.type) ? " Tests show the problem every student gets on each question." : " Practice shows a few sample problems from each skill.")));
            box.append(keyRow);
            const mk = btn("btn go", null, () => { mk.disabled = true; shareOn(d, kc.checked); }); mk.append(ico("share"), document.createTextNode("Make the link")); box.append(mk);
        } else {
            const url = SH.shareUrl(location.origin, sh.t), row = el("div", "asShareRow"), inp = el("input", "asShareUrl"); inp.readOnly = true; inp.value = url; inp.setAttribute("aria-label", "The share link"); inp.onfocus = () => inp.select();
            const cp = btn("btn go", "Copy link", () => { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { cp.textContent = "Copied"; setTimeout(() => { cp.textContent = "Copy link"; }, 1500); }, () => { inp.focus(); inp.select(); }); });
            const op = el("a", "btn ghost", "Open it"); op.href = url; op.target = "_blank"; op.rel = "noopener";
            row.append(inp, cp, op); box.append(row);
            kc.onchange = () => shareOn(d, kc.checked);
            box.append(keyRow);
            box.append(el("p", "asNote", (sh.key ? "The answers show on this link. " : "No answers on this link. ") + "Your changes to the questions show on the link too. Turning it off stops the link at once; a new link is a new address."));
            const off = btn("btn ghost asShareOff", "Turn off the link", () => { off.disabled = true; shareOff(d, false); }); box.append(off);
        }
        if (S.shrMsg) box.append(el("p", "asNote asShareMsg", S.shrMsg));
        return box;
    }
    function moreMenu(items, extra) {
        const wrap = el("div", "asMoreW"), b = btn("btn ghost asMoreBtn", null, null), m = el("div", "asMenu");
        b.append(ico("more"), document.createTextNode("More")); b.setAttribute("aria-haspopup", "menu"); b.setAttribute("aria-expanded", "false");
        m.setAttribute("role", "menu"); m.hidden = true;
        // S.more keeps it open when the page redraws (a student's answer arriving redraws the results)
        const close = () => { S.more = ""; m.hidden = true; b.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", esc, true); };
        const gone = () => { if (wrap.isConnected) return false; document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", esc, true); return true; };   // an old copy after a redraw
        const away = (e) => { if (!gone() && !wrap.contains(e.target)) close(); };
        const esc = (e) => { if (!gone() && e.key === "Escape") { close(); b.focus(); } };
        const open = (focus) => { S.more = S.id; m.hidden = false; b.setAttribute("aria-expanded", "true"); document.addEventListener("pointerdown", away, true); document.addEventListener("keydown", esc, true); if (focus) { const f = m.querySelector("button"); if (f) f.focus(); } };
        b.onclick = () => { if (!m.hidden) return close(); open(true); };
        items.forEach((it) => {
            if (!it) { m.append(el("hr")); return; }
            const [icon, label, fn, note, cls] = it, mi = btn("asMenuI" + (cls ? " " + cls : ""), null, () => { close(); fn(); });
            mi.setAttribute("role", "menuitem"); mi.append(ico(icon)); const tx = el("span"); tx.append(el("b", null, label)); if (note) tx.append(el("small", null, note)); mi.append(tx); m.append(mi);
        });
        if (extra) { const f = el("div", "asMenuF"); f.append(extra); m.append(f); }
        wrap.append(b, m); if (S.more && S.more === S.id) open(false); return wrap;
    }
    function liveBar(d, pers) {
        const box = el("div", "asLive"), L = C.liveClean(d.live), mine = C.liveFor({ live: L }, S.period), n = d.skills.length;   // Dec 10: an ended period shows as ended
        // Dec 6 (glitch audit #7): the buttons used to wait for three saves before they changed, so a tap looked ignored.
        // Now the bar changes at once and the save follows.
        const set = (patch) => { d.live = C.liveNext(d.live, S.period, patch); draw(); saveDef(d); };   // Dec 10 (test audit #9): ended periods stay ended
        const head = el("div", "asLiveHead");
        head.append(el("b", null, "Live class"), el("small", null, mine ? { wait: "Students see \"Wait for your teacher\"", go: "Students are working", pause: "Paused: students see \"Eyes up here\"", end: "Ended: students see \"Class is over\"" }[mine.st] + (mine.fz ? " · screens frozen" : "") + (mine.pace ? " · paced to " + mine.pace : "")
            : L ? "Live for " + L.per + " period now" : "Run this with " + S.period + " period: start, pause, freeze screens and pace them"));
        box.dataset.st = mine ? mine.st : "off"; box.append(head);
        const row = el("div", "asLiveRow");
        if (!mine) {
            row.append(btn("btn go sm", L ? "Run it with " + S.period + " period instead" : "Run live with " + S.period + " period", () => set({ st: "wait", fz: false, pace: 0 })));
        } else {
            if (mine.st === "wait") row.append(btn("btn go sm", "▶ Start", () => set({ st: "go" })));
            if (mine.st === "go") row.append(btn("btn ghost sm", "❚❚ Pause", () => set({ st: "pause" })));
            if (mine.st === "pause") row.append(btn("btn go sm", "▶ Resume", () => set({ st: "go" })));
            if (mine.st === "end") row.append(btn("btn ghost sm", "Start again", () => set({ st: "go" })));
            if (mine.st === "go" || mine.st === "pause") {
                const fz = btn("btn " + (mine.fz ? "go" : "ghost") + " sm", mine.fz ? "Unfreeze screens" : "Freeze screens", () => set({ fz: !mine.fz })); fz.setAttribute("aria-pressed", String(mine.fz)); row.append(fz);
            }
            if (mine.st !== "end") {
                const opts = [{ v: 0, label: "No pacing" }].concat(Array.from({ length: Math.max(0, n - 1) }, (_, j) => ({ v: j + 1, label: (C.isTest(d.type) ? "Up to question " : "Up to skill ") + (j + 1) })));
                const pc = pick("Pace", opts, mine.pace, (v) => set({ pace: +v })); pc.classList.add("asLivePace"); row.append(pc);
                row.append(btn("btn ghost sm", "■ End", () => set({ st: "end", fz: false, pace: 0 })));   // pacing ends with the class (audit #7)
            }
            row.append(btn("btn ghost sm", "Turn off live", () => set(null)));
        }
        box.append(row);
        // Dec 10 (test audit #9): periods whose session was ended stay on "Class is over" until run live again
        const ended = ((L && L.ended) || []).concat(L && L.st === "end" ? [L.per] : []).filter((p) => p !== S.period);
        if (ended.length) box.append(el("p", "asNote", "Ended for " + ended.join(", ") + " period" + (ended.length > 1 ? "s" : "") + ": students there see \"Class is over\". To reopen one, pick that period and tap Start again or Turn off live."));
        if (mine) box.append(el("p", "asNote", "Only " + S.period + " period follows these. " + (C.isTest(d.type) ? "Pacing counts each student's own question order." : "Pacing opens skills from the top of the list.") + " A student who reloads gets the same screen."));
        return box;
    }
    /** Dec 5 (spec 3.6 "Problem Logs"): one row per attempt in this period, newest first: time, student, right or not,
        skill, the problem, their answer, time to solve, and their work when it was saved. */
    function problemLog(d, mine) {
        const check = C.keyCheck(d), test = C.isTest(d.type), rows = [], order = mine.filter((r) => r.started);
        order.forEach((r, j) => {
            if (d.code) workOf(d, r);
            const nm = S.anon ? "Student " + (j + 1) : r.nm;
            if (test) { const shown = C.shownFor(d, r); r.parts.forEach((x, k) => { if (!x.y) return; rows.push({ r, nm, k, i: shown[k], y: x.y, ok: !!x.ok, at: +r.sub || +r.at || 0, sk: "Q" + (k + 1) }); }); return; }
            (r.lg || []).forEach((x) => { const sk = d.skills[+x.k]; if (!sk || !C.itemAt(sk, +x.i)) return;
                const view = +x.o === 3; rows.push({ r, nm, k: +x.k, i: +x.i, y: x.y, ok: !view && check(+x.k, +x.i, x.y), view, t: +x.t || 0, at: +x.at || 0, sk: skillName(d, sk) }); });
        });
        rows.sort((a, b) => b.at - a.at);
        const box = el("div", "asLog"), bar = el("div", "asLogBar");
        const who = el("select"); who.setAttribute("aria-label", "Student");
        who.append(new Option("Every student", "")); order.forEach((r, j) => who.append(new Option(S.anon ? "Student " + (j + 1) : r.nm, r.key))); who.value = S.logWho || "";
        who.onchange = () => { S.logWho = who.value; S.logN = 100; draw(); };
        bar.append(who, chk("Wrong answers only", !!S.logWrong, (v) => { S.logWrong = v; S.logN = 100; draw(); }));
        const list = rows.filter((x) => (!S.logWho || x.r.key === S.logWho) && (!S.logWrong || (!x.ok && !x.view)));
        const nv = list.filter((x) => x.view).length, na = list.length - nv;   // Dec 6 audit: answers and solution views counted apart
        bar.append(el("small", null, na + (na === 1 ? " answer" : " answers") + (nv ? ", " + nv + (nv === 1 ? " solution" : " solutions") + " viewed" : ""))); box.append(bar);
        if (!list.length) { box.append(el("p", "asNote", rows.length ? "Nothing matches." : "No attempts yet.")); return box; }
        const wrap = el("div", "asTblWrap"), t = el("table", "asTbl asLogTbl"), hr = el("tr");
        ["Time", "Student", "", "Skill", "Problem", "Answer", "Took", ""].forEach((h) => hr.append(el("th", null, h)));
        const th = el("thead"); th.append(hr); t.append(th); const tb = el("tbody");
        list.slice(0, S.logN || 100).forEach((x) => {
            const tr = el("tr", "asLogRow " + (x.view ? "view" : x.ok ? "ok" : "no")), it = C.itemAt(d.skills[x.k], x.i);
            tr.append(el("td", "asLogT asLogWhen", x.at ? new Date(x.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : ""), el("td", "asNm", x.nm));
            tr.append(el("td", "asLogOk", x.view ? "Viewed" : x.ok ? "✓" : "✗"), el("td", "asLogSk", x.sk));
            const q = el("td", "asLogQ"); if (it) q.append(mathEl("span", "asAttQ", it.q)); tr.append(q);
            const y = el("td", "asLogY"); if (x.view) y.append("Viewed the solution"); else y.append(V.mathText(x.y || "")); if (it && !x.ok && !x.view) { const a = el("small"); a.append(" Key: "); a.append(V.mathText(it.a)); y.append(a); } tr.append(y);
            tr.append(el("td", "asLogT asLogTook", x.t ? x.t + " s" : ""));
            const act = el("td", "asLogAct"), key = W.keyOf(x.k, x.i);
            if (!x.ok && !x.view && x.y && !C.isFresh(x.i)) act.append(btn("btn ghost sm", "Count it", () => countIt(d, x.k, x.i, x.y)));
            const info = workInfo(d, x.r, key), wb = info && workBtn(d, x.r, key, info.title, info.ok, info.tries); if (wb) act.append(wb);
            tr.append(act); tb.append(tr);
        });
        t.append(tb); wrap.append(t); box.append(wrap);
        if (list.length > (S.logN || 100)) box.append(btn("btn ghost sm", "Show more", () => { S.logN = (S.logN || 100) + 100; draw(); }));
        return box;
    }
    /** Dec 5: Magma-style follow-ups. Three groups by grade (all periods), each a draft practice assignment for just
        those students, made on one tap and assigned only when the teacher opens it and taps Assign it. */
    function followPanel(d, rows) {
        const G = C.followGroups(d, rows), box = el("div", "asFollow"), fus = d.fus || {};
        const head = el("div", "asFollowHead"); head.append(el("h3", null, "Follow-up groups"), el("small", null, "Every period. Same standards, different problem levels: stretch, on level, on-ramp."));
        box.append(head);
        const grid = el("div", "asFollowGrid");
        G.forEach((b) => {
            const c = el("div", "asFollowC"); c.dataset.band = b.v;
            c.append(el("b", null, b.label), el("small", null, b.range + " · " + b.who.length + (b.who.length === 1 ? " student" : " students")));
            c.append(el("p", null, b.who.length ? b.who.map((x, j) => (S.anon ? "Student " + (j + 1) : x.nm + (d.periods.length > 1 ? " (" + x.per + ")" : ""))).join(", ") : "Nobody"));
            if (fus[b.v]) { const m = (D.index || []).find((x) => x.id === fus[b.v]); if (m) c.append(btn("btn ghost sm", m.status === "draft" ? "Open the draft" : "Open it", () => { if (m.status === "draft") { const f = D.defs.get(m.id) || m; S.draft = JSON.parse(JSON.stringify(f)); S.view = "build"; } else { S.view = "results"; S.id = m.id; S.period = ""; } draw(); window.scrollTo(0, 0); })); }
            grid.append(c);
        });
        box.append(grid);
        // Dec 6 (glitch audit #4): a student who typed a name ("My name isn't here") can't be put in a follow-up, which is
        // made for roster students. Say so, instead of three "Nobody" cards that look like a mistake.
        const typed = (rows || []).filter((r) => r.started && r.ni < 0);
        if (typed.length) box.append(el("p", "asNote", (S.anon ? typed.length + (typed.length === 1 ? " student" : " students") : typed.map((r) => r.nm + (d.periods.length > 1 ? " (" + r.per + ")" : "")).join(", ")) + (typed.length === 1 ? " typed a name that isn't on your class list, so isn't in a group." : " typed names that aren't on your class list, so aren't in a group.") + " Groups are for students on the list."));
        const todo = G.filter((b) => b.who.length && !(fus[b.v] && (D.index || []).some((x) => x.id === fus[b.v])));
        if (todo.length) box.append(btn("btn go sm", "Make follow-ups (" + todo.length + (todo.length === 1 ? " draft)" : " drafts)"), () => makeFollowUps(d, todo)));
        return box;
    }
    async function makeFollowUps(d, bands) {
        try {
            d.fus = Object.assign({}, d.fus);
            for (const b of bands) {
                const f = C.followDraft(d, b, uidOf()); def(f.id); D.defs.set(f.id, f);
                await store.save("asg/a_" + f.id, JSON.parse(JSON.stringify(f))); await saveIndex(f); d.fus[b.v] = f.id;
            }
            await saveDef(d); S.err = ""; S.note = bands.length + (bands.length === 1 ? " draft made." : " drafts made.") + " Open each one to check it, add a due date, and assign it.";
        } catch (e) { S.err = "Couldn't make the follow-ups (" + ((e && e.code) || "connection") + ")."; }
        draw();
    }
    /** Dec 12 (Eddie picked option B for the top of Stats; it was a card per question): a summary line (right overall,
        the lowest question, the 80% / 50% key) and one list, a bar per question (tests) or skill (practice), grouped
        under its standard; "Lowest first" lists them from the lowest percent up. Tests count answers the way the table
        below does (teacher points as part credit), so a standard's percent here matches its column there. Practice
        counts students who reached the target out of every student who started, as the skill cards did. */
    function skillStrip(d, started, mine, names) {
        const box = el("div", "asQs"); if (d.type === "fix") return box;
        const test = C.isTest(d.type), STD = (STANDARDS[d.cls] || { standards: [] }).standards;
        const qs = test ? St.byQuestion(C.heatmap(d, mine, names))
            : d.skills.map((sk, k) => { const xs = started.map((r) => r.parts[k]).filter(Boolean), good = xs.filter((x) => x.mastered).length;
                return { j: k, k, std: sk.std || "", good, tried: xs.length, pct: xs.length ? good / xs.length : null }; });
        const G = St.questionGroups(qs), num = (v) => String(Math.round(v * 10) / 10), many = qs.length > 1;
        const label = (q) => (test ? "Q" : "Skill ") + (q.j + 1);
        // the standard's words, up to its first comma when that is a phrase on its own ("Determine whether a relation is a
        // function, defining …"); the whole standard is in the tooltip
        const stdText = (g) => { const info = STD.find((x) => x.code === g.std); if (info) return info.text;
            const n = skillName(d, d.skills[g.qs[0].j]); return n.startsWith(g.std + " ") ? n.slice(g.std.length).replace(/^\s*\(\d+\)/, "").trim() : n; };
        const shortText = (t) => { const cut = t.split(/[,;]\s/)[0].replace(/\.$/, ""); return cut.length >= 24 ? cut : t; };
        const bandOf = (e, p) => { e.dataset.band = St.band(p); return e; };
        // summary
        const sum = el("div", "asQsSum");
        if (!G.tried) sum.append(el("span", "asQsNone", test ? "No answers yet. Each question's percent shows here once students answer." : "No one has started yet. Each skill's percent shows here once students start."));
        else {
            const lbl = el("span", "asQsLbl"); lbl.append(el("b", null, test ? "right overall" : "reached the target"), el("small", null, num(G.good) + " of " + G.tried + (test ? " answers" : " · every student, every skill")));
            sum.append(bandOf(el("b", "asQsBig", C.pct(G.pct)), G.pct), lbl);
            if (G.low && many) { const lo = bandOf(el("span", "asQsLow"), G.low.pct);
                lo.append(document.createTextNode("Lowest: " + label(G.low) + " · " + C.pct(G.low.pct) + " "), el("i", null, (G.low.std ? G.low.std + " · " : "") + num(G.low.good) + " of " + G.low.tried));
                sum.append(lo); }
        }
        const key = el("span", "asQsKey"); [["top", "80% and up"], ["mid", "50–79%"], ["low", "under 50%"]].forEach(([b, w]) => { const k = el("span"), sw = el("i", "asStatSw"); sw.dataset.band = b; k.append(sw, document.createTextNode(w)); key.append(k); });
        sum.append(el("span", "asQsSp"), key); box.append(sum);
        // the list
        const card = el("div", "asQsCard"), ctl = el("div", "asQsCtl");
        ctl.append(el("b", null, test ? "Each question" : "Each skill"), el("span", "asQsSp"));
        if (S.qsort == null) S.qsort = remember("qsort") === "low" ? "low" : "order";
        if (many) { const seg = el("div", "asQsSeg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Order of the list");
            [["order", "In order"], ["low", "Lowest first"]].forEach(([v, w]) => { const b = btn(S.qsort === v ? "on" : "", w, () => { if (S.qsort === v) return; S.qsort = v; remember("qsort", v); draw(); });
                b.setAttribute("aria-pressed", String(S.qsort === v)); seg.append(b); });
            ctl.append(seg); }
        card.append(ctl);
        const row = (q, withStd) => { const sk = d.skills[q.j], r = el("div", "asQsRow" + (many && q === G.low ? " low" : ""));
            r.title = skillName(d, sk) || label(q);
            const qn = el("span", "asQsQn", label(q)); if (test && C.isBonus(sk)) qn.append(el("small", null, "bonus")); if (withStd && q.std) qn.append(el("small", "asQsStd", q.std));
            const bar = el("div", "asQsBar"), fill = bandOf(el("i"), q.pct); fill.style.width = q.pct == null ? "0" : Math.max(2, Math.round(q.pct * 100)) + "%"; bar.append(fill);
            r.append(qn, bar, bandOf(el("span", "asQsPct", C.pct(q.pct)), q.pct),
                el("small", null, q.tried ? num(q.good) + " of " + q.tried + (test ? " right" : " mastered") : test ? "no answers yet" : "not started"));
            return r; };
        if (S.qsort === "low" && many) { const fl = el("div", "asQsGrp flat"); St.lowestFirst(qs).forEach((q) => fl.append(row(q, true))); card.append(fl); }
        else G.groups.forEach((g) => { const gr = el("div", "asQsGrp"), gh = el("div", "asQsGh"), other = !g.qs[0].std;
            const t = other ? (test ? "Questions with no standard" : "Skills with no standard") : stdText(g), nm = el("span", "asQsNm", other ? t : shortText(t));
            if (!other) { gh.append(el("span", "asQsCode", g.std)); gh.title = g.std + ": " + t; }
            gh.append(nm, bandOf(el("span", "asQsPct", C.pct(g.pct)), g.pct), el("small", null, g.tried ? num(g.good) + " of " + g.tried : test ? "no answers yet" : "not started"));
            gr.append(gh); g.qs.forEach((q) => gr.append(row(q, false))); card.append(gr); });
        box.append(card);
        return box;
    }
    /** Dec 11: "Clock turned it in" or "Over time" for a student on a timed quiz or test (their entries' tm). */
    function tmTag(d, r) {
        const raw = D.raw.get(d.id) || [], ids = new Set(r.ids || []), tms = raw.filter((e) => ids.has(e.id) && e.data && e.data.tm).map((e) => e.data.tm);
        return tms.some((t) => t.up) ? "Clock turned it in" : tms.some((t) => t.ov) ? "Over time" : "";
    }
    /** Dec 14 (Eddie: flag students who scribble and click random answers): several signs at once, or null (js/guessFlags.js).
        From what the page already has: no extra reads. Scores never change. */
    function rowFlag(d, r) {
        if (!d || !r) return null;
        try { return GF.flagFor(C.isTest(d.type) ? GF.fromTest(r.ans, r.parts) : GF.fromLog(r.lg)); } catch (e) { return null; }
    }
    function studentTable(d, mine, names) {
        const wrap = el("div", "asTblWrap"), t = el("table", "asTbl");
        const hr = el("tr"); ["Student", "Grade", "Complete"].concat(d.type === "fix" ? ["Test score"] : d.skills.map((sk, k) => C.isTest(d.type) ? "Q" + (k + 1) + (C.isBonus(sk) ? " bonus" : "") : sk.std && d.skills.filter((y) => y.std === sk.std).length === 1 ? sk.std : short(sk.name, 18))).concat(["Tries", "Last active"]).forEach((h, j) => { const th = el("th", null, h); if (j > 2 && j < 3 + d.skills.length && d.type !== "fix") th.title = d.skills[j - 3].name; hr.append(th); });
        const th = el("thead"); th.append(hr); t.append(th);
        const tb = el("tbody");
        const order = sortRows(mine.filter((r) => r.started).sort((a, b) => (a.ni < 0) - (b.ni < 0) || a.ni - b.ni || a.nm.localeCompare(b.nm)), S.room ? "roster" : S.rs, (r) => r.nm, (r) => (r.withFix != null ? r.withFix : r.grade), rkRow);
        order.forEach((r) => {
            const tr = el("tr", "asRow" + (S.open === r.key ? " open" : "")); tr.tabIndex = 0; tr.onclick = () => { if (S.room) return; S.open = S.open === r.key ? "" : r.key; draw(); }; tr.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tr.onclick(); } };
            const nm = el("td", "asNm"); nm.append(el("b", null, r.nm)); if (r.ni < 0) nm.append(el("small", null, " not on roster")); if (r.devices > 1) nm.append(el("small", "asWarn", " " + r.devices + " devices"));
            if (C.isTest(d.type) && !S.room) { const tm = tmTag(d, r); if (tm) nm.append(el("small", "asWarn", " · " + tm)); }   // Dec 11: the time limit
            if (!S.room && !S.anon) { const gf = rowFlag(d, r); if (gf) { const c = el("small", "asFlag", "⚑ Check"); c.title = gf.reasons.join(" ") + " A flag only means look closer. It changes no score."; nm.append(c); }
                const fx = FSC.add(r.fsl); if (fx) { const c = el("small", "asFlag asFs", FSC.chip(fx)); c.title = FSC.tip(fx); nm.append(c); } }   // Dec 14; Dec 15 full screen
            if (r.cutN > 0) { const w = el("small", "asWarn", " · " + r.cutN + (r.cutN === 1 ? " change" : " changes") + " after turn-in not counted"); w.title = "Answers saved after this student turned in the test (on any device) don't count. Their score is what they turned in."; nm.append(w); }
            const gtd = el("td", "asG", r.withFix != null ? C.pct(r.grade) + " → " + C.pct(r.withFix) : C.pct(r.grade)); if (C.isTest(d.type) && r.bonus) gtd.append(el("small", "asBxNote", " +" + r.bonus + " bonus"));   // Dec 11
            tr.append(nm, gtd, el("td", null, C.pct(r.complete)));
            if (d.type === "fix") tr.append(el("td", null, r.before != null ? C.pct(r.before) + " → " + C.pct(r.after) : "–"));
            else d.skills.forEach((sk, k) => { const x = r.parts[k]; const td = el("td", "asCell");
                if (C.isTest(d.type)) { td.textContent = x && (x.y || x.ov) ? x.pts + "/" + x.w : "–"; td.dataset.v = x && (x.y || x.ov) ? (x.pts >= x.w ? "ok" : x.pts > 0 ? "mid" : "no") : ""; }
                else { td.textContent = x && x.served ? Math.min(x.right, x.need) + "/" + x.need : "–"; td.dataset.v = !x || !x.served ? "" : x.mastered ? "ok" : x.right ? "mid" : "no"; }
                tr.append(td); });
            tr.append(el("td", null, String(r.tries) + (r.viewed ? " · " + r.viewed + " viewed" : "")), el("td", null, ago(r.at)));
            tb.append(tr);
            if (S.open === r.key && S.room && !C.isTest(d.type)) { const dr = el("tr", "asDetail"), td = el("td"); td.colSpan = 5 + (d.type === "fix" ? 1 : d.skills.length); td.append(history(d, r)); dr.append(td); tb.append(dr); }
        });
        // roster students with no entry
        names.map((nm, ni) => ({ nm, ni })).sort((x, y) => rkRow(x) - rkRow(y) || x.ni - y.ni).forEach(({ nm, ni }) => { if (!nm || mine.some((r) => r.ni === ni && r.started)) return; const tr = el("tr", "asRow none"); tr.append(el("td", "asNm", nm), el("td", null, "Not started")); for (let j = 0; j < 3 + (d.type === "fix" ? 1 : d.skills.length); j++) tr.append(el("td")); tb.append(tr); });
        t.append(tb); wrap.append(t);
        if (!mine.length && !names.length) wrap.append(el("p", "asNote", "No class list for this period. Add one on the Rosters page so students can tap their name."));
        return wrap;
    }
    /** Every attempt, in order, with "Count it" for an answer the key missed. */
    /** Dec 5: a student's saved work (asg/{code}/w/{device}), read once when their row is opened. */
    // Dec 10 audit: read again after a minute or when the student has a new Chromebook (it was read once per page load),
    // and a send-back or note one of their devices doesn't have yet is copied to it (it reached only the devices they had then).
    const workKey = new Map();
    function workOf(d, r) {
        const id = d.id + "|" + r.key, dk = r.ids.join(","), was = workKey.get(id);
        if (D.work.has(id) && was && was.dk === dk && Date.now() - was.at < 60000) return D.work.get(id);
        workKey.set(id, { dk, at: Date.now() }); if (!D.work.has(id)) D.work.set(id, null);
        Promise.all(r.ids.map((dev) => rooms.get("asg/" + d.code + "/f/" + dev).catch(() => null))).then((list) => {
            const m = {}; list.forEach((x) => Object.entries((x && x.m) || {}).forEach(([k, v]) => { if (v && (!m[k] || (+v.at || 0) > (+m[k].at || 0))) m[k] = v; }));
            const sb = {}; Object.entries(C.mergeSb(list)).forEach(([k, v]) => { sb[k] = Object.assign({}, v, { off: v.off ? 1 : 0 }); });
            D.notes.set(id, m); D.sb.set(id, sb); soon();
            const stale = (have, want) => Object.keys(want).some((k) => !have || !have[k] || (+have[k].at || 0) < (+want[k].at || 0));
            const writes = []; r.ids.forEach((dev, j) => { if (E.isExtId(dev) || !d.code) return; const x = list[j] || {};
                if (stale(x.m, m) || stale(x.sb, sb)) writes.push({ path: "asg/" + d.code + "/f/" + dev, data: { m, sb }, merge: true }); });
            if (writes.length) rooms.many(writes).catch(() => {}); });
        Promise.all(r.ids.map((dev) => rooms.get("asg/" + d.code + "/w/" + dev).catch(() => null))).then((list) => {
            const w = {}; list.forEach((x) => Object.entries((x && x.w) || {}).forEach(([k, v]) => { if (!w[k] || (+v.at || 0) > (+w[k].at || 0)) w[k] = v; }));
            D.work.set(id, w); soon();
        });
        return null;
    }
    /** The replay header for one problem's work: its title, right or not, and how many tries. */
    function workInfo(d, r, key) {
        const [k, i] = String(key).split("_").map(Number), sk = d.skills[k]; if (!sk) return null;
        if (C.isTest(d.type)) { const x = (r.parts || [])[k] || {}; return { title: "Q" + (k + 1), ok: !!x.ok, tries: x.y ? 1 : 0 }; }
        const check = C.keyCheck(d), run = (r.lg || []).filter((y) => +y.k === k && +y.i === i && +y.o !== 3);
        return { title: skillName(d, sk), ok: run.some((y) => check(k, i, y.y)), tries: run.length };
    }
    /** Dec 5 (Magma's Back / Next on the replay): the other students in this period with saved work on the same
        question (tests) or the same skill (practice, where each student gets their own problems; their latest one). */
    function workPeers(d, r, key) {
        const k = String(key).split("_")[0];
        return scored(d).filter((p) => p.per === r.per && p.started).map((p) => {
            const w = workOf(d, p); if (!w) return null;
            const kk = w[key] ? key : Object.keys(w).filter((x) => x.split("_")[0] === k).sort((a, b) => (+w[b].at || 0) - (+w[a].at || 0))[0];
            return kk && w[kk] && w[kk].o && w[kk].o.length ? { p, kk, e: w[kk] } : null;
        }).filter(Boolean);
    }
    /* Dec 10 (#15 Phase 2): "Send back, show more work". One tap returns a corrections question to the student with a
       note; they redo it (one more right on a new problem) and their points stay. Saved in each of the student's
       devices' feedback docs (asg/{code}/f/{guest}, where notes already go), so no rules change. */
    function sbRows(d, r, box, check, only) {
        const id = d.id + "|" + r.key; if (!D.sb.has(id)) { box.append(el("p", "asNote", "Loading send-backs…")); return; }
        const sb = D.sb.get(id), ks = [...new Set(r.lg.filter((x) => x && +x.o !== 3).map((x) => +x.k))].filter((k) => d.skills[k]).sort((a, b) => a - b);
        if (!ks.length) return;
        const first = S.anon ? "the student" : String(r.nm || "").split(" ")[0];
        ks.forEach((k) => { if (only != null && k !== only) return;
            const st = C.sentBack(sb, k, r.lg, (i, y) => check(k, i, y)), row = el("div", "asAtt asSb" + (st ? (st.done ? " redone" : " waiting") : ""));
            row.append(el("b", null, skillName(d, d.skills[k])));
            const when = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
            row.append(el("span", "asSbSt", !st ? "" : st.done ? "✓ Redone " + when(st.done) + " (sent back " + when(st.at) + ")" : "↩ Sent back " + when(st.at) + ": " + (st.t || C.SB_DEFAULT) + " · waiting for " + first));
            const tag = id + "|" + k;
            if (S.sbOpen === tag) {
                const f = el("form", "asSbForm"), ta = el("input"); ta.type = "text"; ta.maxLength = C.SB_MAX; ta.value = S.sbText != null ? S.sbText : C.SB_DEFAULT; ta.setAttribute("aria-label", "Note to " + first);
                ta.oninput = () => { S.sbText = ta.value; }; ta.onclick = (e) => e.stopPropagation();
                const go = btn("btn go sm", "Send back"); go.type = "submit";
                f.onclick = (e) => e.stopPropagation();
                f.onsubmit = (e) => { e.preventDefault(); sbWrite(d, r, k, { t: String(ta.value || "").trim().slice(0, C.SB_MAX) || C.SB_DEFAULT }); };
                f.append(ta, go, btn("btn ghost sm", "Cancel", (e) => { e.stopPropagation(); S.sbOpen = ""; draw(); }));
                row.append(f); setTimeout(() => { if (ta.isConnected) ta.focus(); }, 0);
            } else if (st && !st.done) row.append(btn("btn ghost sm", "Take back", (e) => { e.stopPropagation(); sbWrite(d, r, k, { t: st.t, off: 1 }); }));
            else row.append(btn("btn ghost sm", st ? "Send back again" : "Send back", (e) => { e.stopPropagation(); S.sbOpen = tag; S.sbText = null; draw(); }));
            box.append(row);
        });
    }
    async function sbWrite(d, r, k, v) {
        const id = d.id + "|" + r.key, at = Date.now(), entry = Object.assign({ at, off: 0 }, v), devs = r.ids.filter((x) => !E.isExtId(x));   // off: 0 always written: a merge kept an old "Take back" (Dec 10 audit)
        if (!devs.length) { S.err = "That student has no device on these corrections to send it to."; draw(); return; }
        try {
            await rooms.many(devs.map((dev) => ({ path: "asg/" + d.code + "/f/" + dev, data: { sb: { [k]: entry } }, merge: true })));
            const sb = Object.assign({}, D.sb.get(id)); sb[k] = entry; D.sb.set(id, sb); S.sbOpen = ""; S.sbText = null; S.err = "";
        } catch (e) { S.err = "Couldn't send it back (" + ((e && e.code) || "connection") + ")."; }
        draw();
    }
    /** Dec 10 (#15): how much work was on the pad when a corrections answer was checked. ⚑ when it went through on one
        line (the safety valve) or only just passed (under 6 marks): worth a look at the Work replay. */
    function workNote(x) {
        if (x.wr == null && x.wm == null) return null;
        const thin = !!x.wv || +x.wm < 6, n = el("small", "asWorkN" + (thin ? " thin" : ""));
        n.textContent = (thin ? "⚑ " : "") + "work: " + (+x.wr || 0) + ((+x.wr || 0) === 1 ? " line" : " lines") + " · " + (+x.wm || 0) + " marks" + (x.wv ? " · let through on one line" : thin ? " · thin" : "");
        n.title = "Lines and marks of writing on the pad when they checked. Tap Work to replay it.";
        return n;
    }
    /** Dec 10 (#15): corrections results: what students said went wrong, per question, for this period. */
    function whyPanel(d, mine) {
        const t = C.whyTally(mine, d.skills.length); if (!t.length) return null;
        const box = el("details", "asWhyP"), n = new Set(); t.forEach((q) => q.said.forEach((x) => n.add(x.nm)));
        box.append(el("summary", null, "What went wrong: " + n.size + (n.size === 1 ? " student" : " students") + " explained their mistakes"));
        t.forEach((q) => {
            const sk = d.skills[q.k], g = el("div", "asWhyQ"); g.append(el("b", null, skillName(d, sk)));
            const chips = el("div", "asWhyChips");
            C.WHY.filter((x) => q.n[x.c]).sort((a, b) => q.n[b.c] - q.n[a.c]).forEach((x) => chips.append(el("span", "asWhyChip", x.t + " · " + q.n[x.c])));
            g.append(chips);
            const ul = el("ul", "asWhyL"); q.said.forEach((x) => { const li = el("li"); li.append(el("b", null, (S.anon ? "Student" : x.nm) + ": "), C.whyText(x.c) + ". Next time I will " + String(x.t).replace(/^next time i will\s*/i, "")); ul.append(li); });
            g.append(ul); box.append(g);
        });
        return box;
    }
    /** Dec 11 (panel Phase 2): the student's work as a picture (the final pad, cropped to the ink); a tap plays it back.
        Pictures are kept per piece of work so a redraw doesn't paint them again. */
    const thumbs = new Map(), thumbImg = new Map();
    function workThumb(d, r, key, title, ok, tries) {
        if (!d.code) return null;
        const w = workOf(d, r), e = w && w[key]; if (!e || !e.o || !e.o.length) return null;
        const tag = d.id + "|" + r.key + "|" + key + "|" + (e.at || 0) + "|" + e.o.length;
        let url = thumbs.get(tag);
        if (url === undefined) { let cv = null; try { cv = workCanvas(W.decode(e.o)); } catch (er) { cv = null; } url = cv ? cv.toDataURL("image/png") : ""; thumbs.set(tag, url); if (thumbs.size > 300) thumbs.delete(thumbs.keys().next().value); }
        const b = btn("spWork", null, (ev) => { ev.stopPropagation(); replay(d, r, key, e, title, ok, tries); });
        b.title = "Play back " + (S.anon ? "the student" : String(r.nm).split(" ")[0]) + "’s work"; b.setAttribute("aria-label", b.title);
        // Dec 14: the same picture element each redraw. A new one painted blank for a moment (the panel blinked as answers came in).
        if (url) { let im = thumbImg.get(tag); if (!im) { im = el("img"); im.src = url; im.alt = ""; thumbImg.set(tag, im); if (thumbImg.size > 300) thumbImg.delete(thumbImg.keys().next().value); } b.append(im); } else b.append(el("span", "spWorkE", "Only erased marks"));
        const cap = el("span", "spWorkC"); cap.append(ico("live", 15), document.createTextNode(" Watch work")); b.append(cap);
        return b;
    }
    function workBtn(d, r, key, title, ok, tries) {
        const w = workOf(d, r), e = w && w[key]; if (!e || !e.o || !e.o.length) return null;
        return btn("btn ghost sm", "Work", (ev) => { ev.stopPropagation(); replay(d, r, key, e, title, ok, tries); });
    }
    function history(d, r) {
        const box = el("div", "asHist"), check = C.keyCheck(d);
        if (d.code) workOf(d, r);
        if (C.isPaper(d)) box.append(paperEntryBox(d, r));
        if (C.isTest(d.type)) {
            const shown = C.shownFor(d, r);
            r.parts.forEach((x, k) => { const sk = d.skills[k], it = C.itemAt(sk, shown[k]); const row = el("div", "asAtt " + (x.y ? (x.ok ? "ok" : "no") : ""));
                row.append(el("b", null, "Q" + (k + 1))); if (it) row.append(mathEl("span", "asAttQ", it.q)); const y = el("span", "asAttY"); y.append(x.y ? V.mathText(x.y) : "(blank)"); row.append(y);
                if (it && !x.ok) { const a = el("small"); a.append("Key: "); a.append(V.mathText(it.a)); row.append(a); }
                if (it && x.y && !x.ok && !C.isFresh(shown[k])) row.append(btn("btn ghost sm", "Count it", () => countIt(d, k, x.i, x.y)));
                row.append(pointsBox(d, r, k, x));
                const wb = workBtn(d, r, W.keyOf(k, shown[k]), "Q" + (k + 1), x.ok, x.y ? 1 : 0); if (wb) row.append(wb);
                box.append(row); });
            if (r.sub) box.append(el("p", "asNote", "Turned in " + fmtWhen(r.sub) + "."));
            return box;
        }
        // Dec 10 (#15): what the student said went wrong on each question, before they started it
        if (d.type === "fix" && !C.isPaper(d)) d.skills.forEach((sk, k) => { const w = C.whyOf(r.ans, k); if (!w) return;
            const row = el("div", "asAtt asWhy"); row.append(el("b", null, skillName(d, sk)), el("span", "asWhyC", C.whyText(w.c)), el("span", "asWhyT", "Next time I will " + String(w.t || "").replace(/^next time i will\s*/i, "")));
            box.append(row); });
        if (d.type === "fix" && !C.isPaper(d) && d.code) sbRows(d, r, box, check);
        if (!r.lg.length) { box.append(el("p", "asNote", "No attempts yet.")); return box; }
        const seenWork = new Set();
        r.lg.forEach((x) => { const sk = d.skills[+x.k], it = sk && C.itemAt(sk, +x.i); if (!it) return;
            const ok = +x.o !== 3 && check(+x.k, +x.i, x.y), row = el("div", "asAtt " + (+x.o === 3 ? "view" : ok ? "ok" : "no"));
            row.append(el("b", null, skillName(d, sk)), mathEl("span", "asAttQ", it.q));
            const y = el("span", "asAttY"); if (+x.o === 3) y.append("Viewed the solution"); else y.append(V.mathText(x.y)); row.append(y);
            row.append(el("small", null, (x.t ? x.t + " s" : "") + (x.at ? " · " + new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "")));
            { const wn = workNote(x); if (wn) row.append(wn); }
            if (+x.o !== 3 && !ok && !C.isFresh(x.i)) row.append(btn("btn ghost sm", "Count it", () => countIt(d, +x.k, +x.i, x.y)));
            const wk = W.keyOf(+x.k, +x.i);
            if (!seenWork.has(wk)) { seenWork.add(wk); const run = r.lg.filter((y) => +y.k === +x.k && +y.i === +x.i && +y.o !== 3), good = run.some((y) => check(+y.k, +y.i, y.y));
                const wb = workBtn(d, r, wk, skillName(d, sk), good, run.length); if (wb) row.append(wb); }
            box.append(row); });
        return box;
    }
    /** Dec 5 (spec 1.4): the teacher's points for one question, for partial credit. Never more than the question's Points
        (the cap is an INFERENCE from DeltaMath's data table). Blank goes back to the key's score. */
    function pointsBox(d, r, k, x) {
        const l = el("label", "asPts"), i = el("input"); i.type = "number"; i.min = 0; i.max = x.w; i.step = "any"; i.value = x.ov ? x.pts : ""; i.placeholder = String(x.pts);
        i.setAttribute("aria-label", "Points for question " + (k + 1) + " out of " + x.w);
        i.onclick = (e) => e.stopPropagation();
        i.onchange = async () => { const mine = Object.assign({}, C.markOf(d.ov, r));   // Dec 17: by the student's name, so a roster move can't hand it to someone else
            if (i.value === "") delete mine[k]; else mine[k] = Math.max(0, Math.min(x.w, +i.value));
            d.ov = C.setMark(d.ov, r, Object.keys(mine).length ? mine : null);
            await saveDef(d); if (d.rel && d.rel !== "none" && C.shownOf(d) === "none") await release(d, d.rel, true); };
        l.append(i, document.createTextNode(" / " + x.w + " pts")); return l;
    }
    /** Dec 5: what a student typed from their paper test, and the teacher's fix of it (it must add up too). */
    function paperEntryBox(d, r) {
        const e = r.paper || C.paperEntry(d, r), qs = d.paper.qs, total = C.paperTotal(d), bxT = C.paperBonus(d), earned = d.paper.le === "earned";
        const box = el("div", "asPaperEntry");
        box.append(el("b", null, e.ok ? "Test score " + e.score + " of " + total + (bxT ? " (+" + bxT + " bonus possible)" : "") + " (" + C.pct(e.T) + ")" + (e.by === "teacher" ? ", fixed by you" : ", typed by the student") : e.err === "none" ? "No test numbers typed yet" : "The numbers typed don't add up yet"));
        const f = el("form", "asPaperFix"), vals = e.q || [], ins = [];
        const add = (label, v, max) => { const l = el("label", "asMini"); l.append(el("span", null, label)); const i = el("input"); i.type = "number"; i.min = 0; i.max = max; i.step = "any"; i.value = v == null ? "" : v; l.append(i); f.append(l); return i; };
        const ti = add("Score", e.t != null ? e.t : "", total + bxT);
        qs.forEach((q, j) => ins.push(add("Q" + (j + 1) + (q.bx ? " bonus" : "") + (earned ? " earned" : " lost"), vals[j], q.pts)));
        const msg = el("small", "asWarn");
        const sv = btn("btn ghost sm", "Save my fix", async () => {
            const chk2 = C.paperCheck(d, ti.value, ins.map((i) => i.value)); if (!chk2.ok) { msg.textContent = chk2.err === "total" ? "Those don't add up to the score." : "Check the numbers."; return; }
            d.pov = C.setMark(d.pov, r, { t: +ti.value, q: ins.map((i) => +i.value) }); await saveDef(d); });   // Dec 17: by name
        f.append(sv); if (C.markOf(d.pov, r)) f.append(btn("btn ghost sm", "Use the student's numbers", async () => { d.pov = C.setMark(d.pov, r, null); await saveDef(d); }));
        f.onclick = (ev) => ev.stopPropagation(); f.onsubmit = (ev) => ev.preventDefault();
        box.append(f, msg);
        return box;
    }
    /** Dec 5 (spec 2.4 and 3.5): replay a student's work line by line from a blank page, with attempts, 2x speed and a
        note back to the student (280 characters). Green header: right the first time; orange: right after misses. */
    function replay(d, r, key, entry, title, ok, tries) {
        const ops = W.decode(entry.o), atts = W.attempts(ops), end = W.duration(ops), dlg = $("prev");
        if (dlg._stop) dlg._stop();
        dlg.textContent = ""; dlg.className = "asPrev asReplay";
        const head = el("div", "asRpHead"); head.dataset.c = ok ? (tries > 1 ? "o" : "g") : tries ? "r" : "e";
        workPeers(d, r, key);   // starts loading everyone's work for Back / Next
        const peerNav = el("div", "asRpPeers"), goPeer = (dir) => {
            const list = workPeers(d, r, key); if (list.length < 2) { pl.textContent = "Nobody else has saved work here yet"; return; }
            const at = list.findIndex((x) => x.p.key === r.key), nx = list[((at < 0 ? 0 : at + dir) + list.length) % list.length], info = workInfo(d, nx.p, nx.kk) || {};
            replay(d, nx.p, nx.kk, nx.e, info.title || title, info.ok, info.tries);
        };
        const pl = el("span", "asRpAtt", "");
        const showPeers = () => { const list = workPeers(d, r, key), at = list.findIndex((x) => x.p.key === r.key); pl.textContent = list.length > 1 && at >= 0 ? "Student " + (at + 1) + " of " + list.length : ""; };
        peerNav.append(btn("btn ghost sm", "‹ Back", () => goPeer(-1)), pl, btn("btn ghost sm", "Next ›", () => goPeer(1)));
        showPeers(); setTimeout(showPeers, 1500);
        head.append(el("b", null, (S.anon ? "Student" : r.nm) + " · " + title), el("span", null, ok ? (tries > 1 ? "Right after " + (tries - 1) + (tries === 2 ? " miss" : " misses") : "Right the first time") : tries ? "Not right yet" : "Not answered"));
        // Dec 11: the student pad's paper can be wider than the screen (zoom out, move the page), so the replay is as wide
        // as the work goes (1000 = one screen across, up to 2000)
        let H = 600, Wd = 1000; ops.forEach((o) => { if (o.s) o.s.p.forEach((p) => { if (p[1] + 30 > H) H = p[1] + 30; if (p[0] + 30 > Wd) Wd = p[0] + 30; }); });
        // Dec 16: work on a picked paper (graph, dots, lined…) shows that paper under the ink, as on the student's pad
        const papered = ops.some((o) => o.g && o.g !== "grid");
        if (papered) { if (Wd < 1000) Wd = 1000; if (H < 560) H = 560; }
        const cv = el("canvas", "asRpCv"); cv.width = Math.min(Math.ceil(Wd), 2000); cv.height = Math.min(Math.ceil(H), 2400); const x = cv.getContext("2d");
        const ink = papered ? document.createElement("canvas") : cv; if (papered) { ink.width = cv.width; ink.height = cv.height; }
        const ix = ink.getContext("2d");
        const paintAt = (n) => {
            ix.clearRect(0, 0, ink.width, ink.height); ix.lineCap = ix.lineJoin = "round";
            W.strokesAt(ops, n).forEach((s2) => { ix.globalCompositeOperation = s2.e ? "destination-out" : "source-over"; ix.globalAlpha = s2.h ? 0.35 : 1; drawInk(ix, { pts: s2.p, w: s2.w, kind: s2.e ? "eraser" : s2.h ? "hi" : "pen", color: s2.c }); });   // Dec 8: smooth ink, as on the student's pad
            ix.globalCompositeOperation = "source-over"; ix.globalAlpha = 1;
            if (papered) { x.fillStyle = "#FBFCFE"; x.fillRect(0, 0, cv.width, cv.height); const g = W.paperAt(ops, n); if (g !== "grid") drawPaper(x, g, cv.width, cv.height, true); x.drawImage(ink, 0, 0); }
        };
        let pos = 0, playing = false, speed = 1, last = 0, raf = 0;
        const bar = el("input"); bar.type = "range"; bar.min = 0; bar.max = String(Math.max(1, end)); bar.value = "0"; bar.setAttribute("aria-label", "Replay position");
        const clock = el("span", "asRpClock"), attL = el("span", "asRpAtt");
        const fmt = (ms) => Math.floor(ms / 60000) + ":" + ("0" + Math.floor(ms / 1000) % 60).slice(-2);
        const curAtt = () => { let n = 0; atts.forEach((a, j) => { if (a.t <= pos) n = j + 1; }); return n; };
        const show = () => { paintAt(W.countAt(ops, pos)); bar.value = String(pos); clock.textContent = fmt(pos) + " / " + fmt(end); attL.textContent = atts.length ? "Attempt " + Math.max(1, Math.min(atts.length, curAtt() + (pos < end && curAtt() < atts.length ? 1 : 0))) + " of " + atts.length : "No answer checked here"; play.textContent = playing ? "❚❚ Pause" : "▶ Play"; };
        const step = (now) => { if (!playing) return; pos = Math.min(end, pos + (now - last) * speed); last = now; show(); if (pos >= end) { playing = false; show(); return; } raf = requestAnimationFrame(step); };
        const play = btn("btn go sm", "▶ Play", () => { if (playing) { playing = false; cancelAnimationFrame(raf); show(); return; } if (pos >= end) pos = 0; playing = true; last = performance.now(); raf = requestAnimationFrame(step); show(); });
        const sp = btn("btn ghost sm", "1x", () => { speed = speed === 1 ? 2 : 1; sp.textContent = speed + "x"; });
        const goAtt = (dir) => { const marks = [0].concat(atts.map((a) => a.t)); const cur = marks.filter((t) => t <= pos + 1).length - 1; const j = Math.max(0, Math.min(marks.length - 1, cur + dir)); pos = marks[j]; playing = false; show(); };
        bar.oninput = () => { pos = +bar.value; playing = false; show(); };
        const ctl = el("div", "asRpCtl"); ctl.append(btn("btn ghost sm", "‹", () => goAtt(-1)), attL, btn("btn ghost sm", "›", () => goAtt(1)), play, sp, bar, clock);
        const fbBox = el("div", "asRpFb"), ta = el("textarea"); ta.maxLength = W.MAX_MSG; ta.rows = 2; ta.placeholder = "Write a note to " + (S.anon ? "the student" : r.nm.split(" ")[0]) + " about this problem";
        const prevNote = ((D.notes.get(d.id + "|" + r.key) || {})[key] || {}).t || ""; ta.value = prevNote;
        const cnt = el("small", null, ta.value.length + "/" + W.MAX_MSG), send = btn("btn go sm", prevNote ? "Update note" : "Send", async () => {
            const m = W.cleanMsg(ta.value); if (!m) return; send.disabled = true;
            try { await rooms.many(r.ids.map((dev) => ({ path: "asg/" + d.code + "/f/" + dev, data: { m: { [key]: { t: m, at: Date.now() } } }, merge: true })));
                const nm = Object.assign({}, D.notes.get(d.id + "|" + r.key)); nm[key] = { t: m, at: Date.now() }; D.notes.set(d.id + "|" + r.key, nm); cnt.textContent = "Sent. They see it on their assignment."; }
            catch (e) { cnt.textContent = "Couldn't send (" + ((e && e.code) || "connection") + ")."; }
            send.disabled = false; });
        ta.oninput = () => { cnt.textContent = ta.value.length + "/" + W.MAX_MSG; send.disabled = !ta.value.trim(); }; send.disabled = !ta.value.trim();
        fbBox.append(el("b", null, "Feedback"), ta, el("div", "asRpFbRow")); fbBox.lastChild.append(cnt, send);
        const close = btn("btn", "Close", () => dlg.close());
        dlg.onclose = () => { playing = false; cancelAnimationFrame(raf); dlg.className = "asPrev"; dlg.onclose = null; dlg._stop = null; };
        const cvWrap = el("div", "asRpPaper"); cvWrap.append(cv);
        const when = el("p", "asRpWhen"); if (entry.at) when.textContent = "Saved " + fmtWhen(+entry.at) + (end ? " · " + fmt(end) + " of work" : "");
        dlg.append(peerNav, head, cvWrap, ctl, when, entry.cut ? el("p", "asNote", "This work was long, so only its first part was saved.") : el("span"), workAsk(d, r, key, ops), fbBox, close);
        dlg._stop = () => { playing = false; cancelAnimationFrame(raf); };
        if (!dlg.open) dlg.showModal(); pos = 0; show();
    }
    /* Dec 10 (#15 Phase 3): "Ask Claude about this work". One tap sends a picture of the student's final pad (ink only,
       no name), the problem, the key and the answer they typed to functions/index.js checkWork. Claude says whether the
       work leads to that answer and where it first slips. It never grades. Off until it is set up (Blaze plan + API key):
       open assign.html?claudework=on once to show it. ?demo shows a sample answer, nothing is sent. */
    let callWork = null;
    async function workCall(data) {
        if (demo) { window.__ckLast = data; await new Promise((ok) => setTimeout(ok, 400)); return { check: { matches: "partly", summary: "Sample check: the first steps are shown, then the last line jumps to the answer.", first_error: "", sure: "medium" } }; }
        if (!callWork) {
            const { app } = await import("./firebase.js");
            const { getFunctions, httpsCallable } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js");
            callWork = httpsCallable(getFunctions(app, "us-central1"), "checkWork", { timeout: 130000 });
        }
        return (await callWork(data)).data;
    }
    /** The final pad on white, cropped to the ink (erasing applied), at most 1000 px wide. Null when there is no ink. */
    function workCanvas(ops) {
        const ss = W.strokesAt(ops), pts = ss.filter((s2) => !s2.e).flatMap((s2) => s2.p);
        if (!pts.length) return null;
        const pad = 24, x0 = Math.max(0, Math.min(...pts.map((p) => p[0])) - pad), y0 = Math.max(0, Math.min(...pts.map((p) => p[1])) - pad);
        const w = Math.max(200, Math.max(...pts.map((p) => p[0])) + pad - x0), h = Math.min(2400, Math.max(120, Math.max(...pts.map((p) => p[1])) + pad - y0));
        const ink = document.createElement("canvas"); ink.width = w; ink.height = h; const g = ink.getContext("2d"); g.lineCap = g.lineJoin = "round"; g.translate(-x0, -y0);
        ss.forEach((s2) => { g.globalCompositeOperation = s2.e ? "destination-out" : "source-over"; g.globalAlpha = s2.h ? 0.35 : 1; drawInk(g, { pts: s2.p, w: s2.w, kind: s2.e ? "eraser" : s2.h ? "hi" : "pen", color: s2.c }); });
        const k = Math.min(1, 1000 / w), out = document.createElement("canvas"); out.width = Math.round(w * k); out.height = Math.round(h * k);
        const o = out.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height);
        const pk = W.paperAt(ops); if (pk !== "grid") { o.save(); o.scale(k, k); o.translate(-x0, -y0); drawPaper(o, pk, 2000, 2400, true); o.restore(); }   // Dec 16: the paper the student picked
        o.drawImage(ink, 0, 0, out.width, out.height);
        return out;
    }
    const workJpeg = (ops) => { const c = workCanvas(ops); return c ? c.toDataURL("image/jpeg", 0.8) : null; };
    const CK_SAYS = { yes: ["g", "Matches: the work leads to their answer"], partly: ["o", "Partly: some steps are missing"], no: ["r", "Doesn't match: the work doesn't lead to their answer"], unreadable: ["e", "Couldn't read the writing"] };
    const CK_SURE = { high: "Claude is sure", medium: "Claude is fairly sure", low: "Claude is not sure" };
    const ckSeen = new Map();   // this tab only: the same work is never paid for twice
    function workAsk(d, r, key, ops) {
        const box = el("div", "asCk");
        const [k, i] = String(key).split("_").map(Number), it = C.itemAt(d.skills[k], i);
        if (!it || !W.strokesAt(ops).some((s2) => !s2.e)) { box.hidden = true; return box; }
        const y = C.isTest(d.type) ? String(((r.parts || [])[k] || {}).y || "") : String(((r.lg || []).filter((x) => +x.k === k && +x.i === i && +x.o !== 3 && x.y).pop() || {}).y || "");
        const id = d.id + "|" + r.key + "|" + key + "|" + ops.length, out = el("div", "asCkOut"), note = el("small", "asCkNote", "Sends the work picture, the problem and the answer to Claude (no name). Each check costs a little.");
        const show = (c) => {
            out.textContent = ""; const [tone, said] = CK_SAYS[c.matches] || CK_SAYS.unreadable;
            const top = el("b", "asCkSays", said); top.dataset.c = tone; out.append(top);
            if (c.summary) out.append(el("p", null, c.summary));
            if (c.first_error) out.append(el("p", "asCkErr", "First slip: " + c.first_error));
            out.append(el("small", null, (CK_SURE[c.sure] || CK_SURE.low) + ". Claude can be wrong: check the replay."));
            ask.textContent = "Ask again"; note.hidden = true;
        };
        const ask = btn("btn ghost sm", "Ask Claude about this work", async () => {
            const img = workJpeg(ops); if (!img) return;
            ask.disabled = true; out.textContent = ""; out.append(el("small", null, "Claude is reading the work…"));
            try { const res = await workCall({ q: it.q || "", key: String(it.a == null ? "" : it.a), y, img }); ckSeen.set(id, res.check || {}); show(res.check || {}); }
            catch (e) {
                console.warn(e);
                const code = String((e && e.code) || "").replace("functions/", "");
                const notSetUp = code === "not-found" || (code === "internal" && /^internal$/i.test((e && e.message) || ""));   // no function deployed answers like this
                out.textContent = ""; out.append(el("small", "asCkErr", notSetUp ? "Claude work checks are not set up yet."
                    : code === "failed-precondition" ? "Claude work checks need the API key."
                    : "Claude could not read this work (" + ((e && e.message) || code || "error") + ")."));
            }
            ask.disabled = false;
        });
        box.append(copyRow(d, k, it, y, ops));
        if (demo || remember("claudework") === "on") { const paid = el("div", "asCkRow"); paid.append(ask, note); box.append(paid, out); if (ckSeen.has(id)) show(ckSeen.get(id)); }   // the paid check: only once functions are set up
        return box;
    }
    /* Dec 10: "Copy for Claude", the free way (no Blaze plan, no API key). Copies the work picture, then the question;
       the teacher pastes both into their own Claude chat. No student name is copied. */
    function copyRow(d, k, it, y, ops) {
        const row = el("div", "asCkRow asCkCopy"), say = el("small", "asCkNote", "Free: copy the picture and the question, then paste both into your own Claude chat. No name is copied.");
        const done = (b, t) => { const was = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 2200); };
        const pic = btn("btn ghost sm", "1. Copy picture", async () => {
            const c = workCanvas(ops); if (!c) return;
            const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
            try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); done(pic, "Picture copied ✓"); }
            catch (e) {   // no image clipboard here: save the picture instead, to attach in Claude
                const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "work-" + (C.isTest(d.type) ? "Q" + (k + 1) : "problem") + ".png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
                done(pic, "Picture saved ✓"); say.textContent = "This browser can't copy pictures, so it was saved to Downloads. Attach it in Claude, then paste the question.";
            }
        });
        const txt = workPrompt({ q: it.q || "", key: it.a == null ? "" : String(it.a), y });
        const qb = btn("btn ghost sm", "2. Copy question", async () => {
            try { await navigator.clipboard.writeText(txt); done(qb, "Question copied ✓"); }
            catch (e) { const ta = el("textarea", "asCkTxt"); ta.value = txt; ta.rows = 6; ta.readOnly = true; if (!row.querySelector(".asCkTxt")) row.append(ta); ta.select(); say.textContent = "Copy this text (Ctrl+C), then paste it in Claude."; }
        });
        const go = el("a", "btn ghost sm", "Open Claude ↗"); go.href = "https://claude.ai/new"; go.target = "_blank"; go.rel = "noopener";
        row.append(pic, qb, go, say);
        return row;
    }
    /* Dec 16 (Eddie: a student "hasn't finished the test so it wont let her do the corrections"): she saved answers but
       never tapped Turn in, and the test is still open for absent students. Count just her as turned in (def.tin, the
       teacher's copy only; never on the public doc), so her results and corrections go out now. */
    async function countIn(d, r) {
        if (!d || !r || !r.key) return;
        if (!confirm("Count " + (r.nm || "this student") + "'s saved answers as turned in? Their results and corrections go out now. The test stays open for everyone else.")) return;
        d.tin = C.setMark(d.tin, r, Date.now());   // Dec 17: by name
        await saveDef(d); syncSoon(d.id, true); draw();
    }
    async function countAllIn(d, rows) {
        if (!d || !rows || !rows.length) return;
        if (!confirm("Count all " + rows.length + " students' saved answers as turned in? Their results and corrections go out now. The test stays open for everyone else.")) return;
        const t = Date.now();
        rows.forEach((r) => { if (r && r.key) d.tin = C.setMark(d.tin, r, t); });
        await saveDef(d); syncSoon(d.id, true); draw();
    }
    async function countIt(d, k, i, y) {
        const it = d.skills[k] && d.skills[k].pool[i]; if (!it) return;
        if (!confirm("Count \"" + y + "\" as right for this problem? It will count for every student who wrote it.")) return;
        // Dec 10 audit: the whole answer (a long choice cut at 80 never matched), and on every copy of this question:
        // corrections made ahead copy the test's questions (the copy was put back over a Count it there), and corrections
        // made with the button copied them when made (a Count it on the test didn't reach them).
        const v = String(y).slice(0, C.ANS_MAX), add = (x) => { const p = x && x.skills && x.skills[k] && x.skills[k].pool && x.skills[k].pool[i];
            if (!p || p.q !== it.q) return false; if (!(p.al || []).includes(v)) p.al = (p.al || []).concat([v]).slice(-8); return true; };
        add(d);
        const test = C.fixAhead(d) && d.fixOf ? D.defs.get(d.fixOf) : null; if (test && add(test)) await saveDef(test);
        const made = C.isTest(d.type) && d.fixId ? D.defs.get(d.fixId) : null; if (made && made.type === "fix" && !C.fixAhead(made) && !made.del && add(made)) await saveDef(made);
        await saveDef(d);
        if (d.rel && d.rel !== "none" && C.shownOf(d) === "none") await release(d, d.rel, true);
        else autoRelease(d);
    }
    async function saveDef(d) {
        invalidateScore(d.id);
        try {
            // Dec 10 (#10): each student's own doc first. Audit #4: before the save, so the "reached them" marks (fix.pv) are saved too
            if (d.code && C.usesPriv(d) && d.status !== "draft") { await entriesReady(d); if (d.fixOf && D.defs.get(d.fixOf)) await entriesReady(D.defs.get(d.fixOf)); await privSend(d); }
            await store.save("asg/a_" + d.id, JSON.parse(JSON.stringify(d))); D.defs.set(d.id, d); await saveIndex(d);
            if (d.code) await rooms.save("asg/" + d.code, pubDoc(d, namesFor(d.periods, d), user.uid));
            await shareSync(d);
            S.err = ""; syncSoon(d.id, true);
        } catch (e) { S.err = "Couldn't save (" + ((e && e.code) || "connection") + ")."; }
        draw();
    }
    // Dec 6: Archive hides closed work from the nine weeks lists. Nothing is deleted; Restore puts it back.
    async function archive(d, on) {
        if (on && d.status === "open") return;
        if (on) d.arch = Date.now(); else delete d.arch;
        if (!on && S.term === "arch") S.term = termOfAsg(d, TERMS) || "all";
        await saveDef(d);
    }
    function assignAgain(d) {
        S.draft = againCopy(d); S.view = "build"; S.id = ""; S.prev = null; draw(); window.scrollTo(0, 0);
    }
    async function setStatus(d, st) { d.status = st; await saveDef(d); if (st === "closed") syncNow(d.id, true); }
    async function release(d, rel, quiet) {
        d.rel = rel; forget("man", d.id);
        if (rel === "none") d.hideN = (+d.hideN || 0) + 1;   // Dec 14: results taken back; showing them again sends them all again (in each fingerprint)
        try {
            await saveDef(d);
            if (rel === "none") { const writes = []; scored(d).forEach((r) => r.ids.forEach((id) => { if (!E.isExtId(id)) writes.push({ path: "asg/" + d.code + "/r/" + id, del: true }); })); if (writes.length) await rooms.many(writes); }
            else await relSend(d, true);
            if (!quiet) S.err = "";
        } catch (e) { S.err = "Couldn't release results (" + ((e && e.code) || "connection") + ")."; }
        handOut(d);   // Dec 10 (audit, batch 1): corrections made ahead open once results are released
        draw();
    }
    /* Dec 10 audit: results released by hand go to each student who has finished (turned in, or the test is closed),
       and keep going as more finish or open it on another Chromebook (they were written once, to whoever had an entry
       then, including students still taking the test). Sent again only when a student's result changes. */
    async function relSend(d, loud) {
        if (!d || !d.code || !C.isTest(d.type) || !d.rel || d.rel === "none" || d.status === "draft" || C.shownOf(d) !== "none") return;   // an automatic "Results shown" setting is autoRelease's
        await sentReady(d.id);
        const sent = sentMap("man", d.id);
        const writes = [];
        scored(d).forEach((r) => { if (!C.finished(d, r)) return; const res = C.resultDoc(d, r, d.rel), sig = SK.hash(JSON.stringify([Object.assign({}, res, { at: 0 }), +d.hideN || 0]));
            r.ids.forEach((id) => { const p = "asg/" + d.code + "/r/" + id; if (E.isExtId(id) || sent.get(p) === sig) return; sent.set(p, sig); writes.push({ path: p, data: res }); }); });
        if (!writes.length) return;
        try { await rooms.many(writes); sentSave(d.id); } catch (e) { writes.forEach((w) => sent.delete(w.path)); if (loud) throw e; }
    }
    /* Dec 9 (Eddie): the test's corrections, made when the test is assigned. Open, with nobody on them yet: this page adds
       each student (only the questions they missed, with the key in their own asg/{code}/r/{guest}) once they turn it in. */
    async function makeFixAhead(d) {
        const f = { id: uidOf(), at: Date.now(), title: (d.title.trim() || autoTitle(d)) + " corrections", type: "fix", cls: d.cls, periods: d.periods.slice(), skills: JSON.parse(JSON.stringify(d.skills)),
            opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW), due: 0, status: "open", opened: Date.now(), fix: { who: {}, test: d.id, auto: 1, rk: 1 }, fixOf: d.id, ...sameWho(d) };
        f.code = await freeCode();
        const clean = JSON.parse(JSON.stringify(f));
        await store.save("asg/a_" + f.id, clean); D.defs.set(f.id, clean); await saveIndex(clean);
        await rooms.save("asg/" + f.code, pubDoc(clean, namesFor(clean.periods, clean), user.uid));
        d.fixId = f.id; d.fixCode = f.code;
    }
    /** Corrections made ahead: give each student who turned in the test their own corrections (or "nothing to fix"). */
    async function handOut(d) {
        if (!d || !C.isTest(d.type) || !d.fixId || !d.code) return;
        const f = D.defs.get(d.fixId) || def(d.fixId); if (!f || !C.fixAhead(f) || !f.code) return;
        const moved = whoRekey(f); if (rekeyWait(f)) return;   // Dec 16: saved below with the rest when anything changed
        const rows = scored(d).filter((r) => C.finished(d, r)); if (!rows.length) return;   // Dec 10 audit: closed with answers counts as finished
        await sentReady(d.id);
        const who = C.missedByStudent(d, rows), sent = sentMap("fix", d.id);
        const src = Object.assign({}, f, { skills: d.skills }), writes = [], now = Date.now(), hold = C.fixHold(d, now); let changed = moved;
        // Dec 10: a student who took it on paper has no device on the test; their corrections go to the device they
        // open the corrections on (its entry there, same period and name)
        // Dec 10 (test audit #7): also any device the student opens the corrections on (a different Chromebook from the test)
        watchEntries(f); const fe = D.entries.get(f.id) || [];
        const onFix = (r) => fe.filter((e) => e.data && e.data.per === r.per && r.ni >= 0 && +e.data.ni === r.ni).map((e) => e.id);
        rows.forEach((r) => { const dev = r.ids.filter((id) => !E.isExtId(id)), ready = C.fixReady(d, r, now); r = Object.assign({}, r, { ids: [...new Set(dev.concat(onFix(r)))] }); const mine = who[r.key] || null, sig = SK.hash(JSON.stringify([mine, hold, mine ? mine.q.map((k) => ((d.skills[k] || {}).pool || []).map((p) => p.al || [])) : 0]));   // al: a Count it reaches their key too (Dec 10 audit)
            if (JSON.stringify((f.fix.who || {})[r.key] || null) !== JSON.stringify(mine)) { f.fix.who = f.fix.who || {}; if (mine) f.fix.who[r.key] = mine; else delete f.fix.who[r.key]; changed = true; }
            // Dec 10 (audit, batch 1): nothing goes to the device until this student's result is released
            if (ready) r.ids.forEach((id) => { const p = "asg/" + f.code + "/r/" + id; if (sent.get(p) === sig) return; sent.set(p, sig); writes.push({ path: p, data: C.fixDoc(src, mine, now, hold) }); });
            // Dec 17 (Eddie: "load for them on any Chromebook no matter what Chromebook they are on"): one more copy per
            // student, by period and roster number, which any Chromebook she picks her name on can read with no page of
            // the teacher's open (js/do.js watchFixKey, firestore.rules asg/{code}/k). One save per student, sent again
            // only when her corrections change.
            const kp = ready && r.per && r.ni >= 0 ? "asg/" + f.code + "/k/" + String(r.per) + "|" + (+r.ni) : ""; if (kp && sent.get(kp) !== sig) { sent.set(kp, sig); writes.push({ path: kp, data: C.fixDoc(src, mine, now, hold) }); } });
        if (JSON.stringify(f.skills) !== JSON.stringify(d.skills)) { f.skills = JSON.parse(JSON.stringify(d.skills)); changed = true; }   // a "Count it" on the test counts in the corrections too
        try { if (changed) await store.save("asg/a_" + f.id, JSON.parse(JSON.stringify(f))); if (writes.length) { await rooms.many(writes); sentSave(d.id); } }
        catch (e) { writes.forEach((w) => sent.delete(w.path)); }
    }
    /* Dec 10 (test audit #10): corrections made with the button, and corrections for a paper test, used to carry every
       student's test grade (or the teacher's fix of their typed score) on the public doc, which any student with the code
       can read. Each student's now goes to their own asg/{code}/r/{guest} (C.privDoc), on every device they open it on,
       sent again only when it changes. Corrections made with the test already work this way (handOut). */
    /* Dec 16 (Eddie: 5th period corrections, Jaycob's work under Kenli): corrections lists saved before renumber are keyed
       by the spot each student picked on the test. Move each list to the student's spot on the roster now, once (fix.rk;
       new corrections are made from renumbered rows). Waits for the test's entries. true = the list changed. */
    function whoRekey(f) {
        if (!f || !f.fix || !f.fix.who || f.fix.rk) return false;
        const t = f.fixOf ? D.defs.get(f.fixOf) : null; if (!t) return false;
        watchEntries(t); if (!D.entries.has(t.id)) return false;
        f.fix.rk = 1; const mv = C.whoMoves(D.entries.get(t.id)); if (!Object.keys(mv).length) return false;
        f.fix.who = C.rekeyWho(f.fix.who, mv); if (f.fix.pv) f.fix.pv = C.rekeyWho(f.fix.pv, mv);
        return true;
    }
    const rekeyWait = (f) => !!(f && f.fix && f.fix.who && !f.fix.rk && f.fixOf && D.defs.get(f.fixOf));   // not moved yet
    async function privSend(f) {
        if (!f || !C.usesPriv(f) || !f.code || f.status === "draft") return false;
        if (!C.isPaper(f) && whoRekey(f)) await saveDef(f);
        if (!C.isPaper(f) && rekeyWait(f)) return false;   // its test's entries aren't here yet: send nothing from the old spots
        watchEntries(f); await sentReady(f.id); const ent = D.entries.get(f.id) || [];
        const rows = C.joinEntries(ent, namesFor(f.periods || [], f)), sent = sentMap("priv", f.id);
        /* Dec 10 (audit #4): which questions each student missed now goes in their own doc too, so it also goes to the
           Chromebooks they took the test on: they have it before they open the corrections, and the public doc can drop it. */
        const devs = new Map(); rows.forEach((r) => devs.set(r.key, { key: r.key, ids: r.ids.slice(), r }));
        const test = !C.isPaper(f) && f.fixOf ? D.defs.get(f.fixOf) : null;
        if (test && f.fix && f.fix.who) { watchEntries(test);
            C.joinEntries(D.entries.get(test.id) || [], namesFor(test.periods || [], test), { test: true }).forEach((r) => { if (!f.fix.who[r.key]) return;
                const x = devs.get(r.key) || { key: r.key, ids: [] }; x.ids = [...new Set(x.ids.concat(r.ids))]; devs.set(r.key, x); }); }
        if (!devs.size) return false;
        const writes = [], now = Date.now(), keyOf = new Map();
        devs.forEach((r) => { const mine = C.privDoc(f, r.key, r.r), sig = SK.hash(JSON.stringify(mine));
            r.ids.forEach((id) => { if (E.isExtId(id)) return; keyOf.set(id, r.key); const p = "asg/" + f.code + "/r/" + id; if (sent.get(p) === sig) return; sent.set(p, sig); writes.push({ path: p, data: Object.assign({}, mine, { at: now }) }); }); });
        if (writes.length) try { await rooms.many(writes); sentSave(f.id); } catch (e) { writes.forEach((w) => sent.delete(w.path)); }
        // a student whose own doc has reached a Chromebook: the public doc keeps only a 1 for them (C.publicDoc)
        if (C.isPaper(f) || !f.fix || !f.fix.who) return false;
        const pv = Object.assign({}, f.fix.pv || {}); let grew = false;
        keyOf.forEach((key, id) => { if (sent.has("asg/" + f.code + "/r/" + id) && f.fix.who[key] && !pv[key]) { pv[key] = 1; grew = true; } });
        if (grew) f.fix.pv = pv;
        return grew;
    }
    /* Dec 11 (Eddie: "What if she uses a different Chromebook? Can she click the link again and select her name and
       complete the test corrections"): each Chromebook she picks her name on keeps its own entry and board work, and her
       page can read only its own. For open corrections of an Anchor Board test, this page copies what her OTHER
       Chromebooks have done (tries, saved "What went wrong?" answers, board work not checked yet) into each one's notes
       doc (asg/{code}/f/{guest}.cy, js/carry.js), so she carries on where she left off. Only students with two or more
       Chromebooks get one; it is sent again only when it changes. Her page never saves it into its own entry, so
       nothing counts twice in her results. */
    const cyW = new Map(), cyWData = new Map(), cyT = new Map();   // Dec 14: what was sent is kept per assignment (sentMap "cy")
    const carrySoon = (id) => { clearTimeout(cyT.get(id)); cyT.set(id, setTimeout(() => { cyT.delete(id); carrySend(D.defs.get(id)); }, 2500)); };
    function carryWatch(d, dev) {
        const p = "asg/" + d.code + "/w/" + dev; if (cyW.has(p)) return;
        cyW.set(p, rooms.watch(p, (s) => { if (s.pending) return; cyWData.set(p, s.exists ? s.data : null); carrySoon(d.id); }, () => { cyWData.set(p, null); }));
    }
    async function carrySend(d) {
        const test = C.isTest(d.type);   // Dec 16 (Eddie, exam day 2): quizzes and tests too, so a second Chromebook shows her saved answers
        if (demo || !d || (d.type !== "fix" && !test) || C.isPaper(d) || d.status !== "open" || !d.code || d.del || !D.entries.has(d.id)) return;
        await sentReady(d.id); const cySent = sentMap("cy", d.id);
        const ent = (D.entries.get(d.id) || []).filter((e) => e && !E.isExtId(e.id));
        const rows = C.joinEntries(ent, namesFor(d.periods || [], d)), writes = [];
        rows.forEach((r) => {
            const ids = r.ids.filter((id) => !E.isExtId(id)); if (ids.length < 2) return;
            const mine = ent.filter((e) => ids.includes(e.id));
            // On a quiz or test only the Chromebook she used last gets a copy (the one she is on), so each answer saved
            // there doesn't send a copy back to the Chromebook she left. Once she turned it in, every one of them hears so.
            const last = test && !mine.some((e) => e.data && e.data.done === true) ? mine.slice().sort((a, b) => (+(b.data && b.data.at) || 0) - (+(a.data && a.data.at) || 0))[0] : null;
            ids.forEach((dev) => {
                carryWatch(d, dev);   // every Chromebook's board work is watched (it is what gets copied)
                if (last && dev !== last.id) return;
                // Dec 16: her page checks the key against the spot she picked there (renumber may have moved her row)
                const de = mine.find((e) => e.id === dev), sk = de && de.data && Number.isInteger(de.data.sni) ? de.data.per + "|#" + de.data.sni : r.key;
                const cy = Object.assign({ key: sk }, CY.carryFor(mine, dev, (x) => cyWData.get("asg/" + d.code + "/w/" + x) || null));
                const sig = SK.hash(JSON.stringify(cy)), at = "asg/" + d.code + "/f/" + dev; if (cySent.get(at) === sig) return; cySent.set(at, sig);
                writes.push({ path: "asg/" + d.code + "/f/" + dev, data: { cy: Object.assign(cy, { at: Date.now() }) }, merge: true });
            });
        });
        if (writes.length) try { await rooms.many(writes); sentSave(d.id); } catch (e) { writes.forEach((w) => cySent.delete(w.path)); }
    }
    /* Dec 11 (Eddie: a test for 4 students in 2nd period; its corrections showed the whole class): corrections are for the
       same students as their test. sameWho copies the test's picked students (pick) or make-up student (only). */
    const sameWho = (t) => Object.assign({}, C.isPick(t) ? { pick: JSON.parse(JSON.stringify(t.pick)) } : {}, t && t.only ? { only: JSON.parse(JSON.stringify(t.only)) } : {});
    const whoFixed = new Set();
    /** Corrections made before this fix: give them their test's students (once each), and publish the class list again. */
    function whoSweep() {
        (D.index || []).forEach((m) => { if (!m || m.type !== "fix" || m.del || whoFixed.has(m.id)) return;
            const f = def(m.id); if (!f || f.del || !f.fixOf || C.isPaper(f)) return;
            const t = def(f.fixOf); if (!t) return;
            whoFixed.add(m.id);
            const w = sameWho(t); if (!Object.keys(w).length || (w.pick && f.pick) || (w.only && f.only)) return;
            Object.assign(f, w); saveDef(f);
        });
    }
    /** Every corrections assignment (open, closed or archived) not yet moved off the public doc: load it and watch its
        entries, so syncNow sends each student's own doc and then publishes the public doc without scores (privMove). */
    function privSweep() {
        (D.index || []).forEach((m) => { if (!m || m.type !== "fix" || m.status === "draft") return;
            const d = def(m.id); if (!d || !C.usesPriv(d) || d.del) return;
            const open4 = !C.isPaper(d) && d.status === "open" && d.fix && d.fix.who && Object.keys(d.fix.who).some((k) => !(d.fix.pv || {})[k]);   // Dec 10 audit #4: lists still on the public doc
            if (!d.priv || open4) watchEntries(d); });
    }
    /** Wait (up to 4 s) for an assignment's student entries to load, so privSend has everyone before the public doc changes. */
    function entriesReady(d) {
        watchEntries(d); if (D.entries.has(d.id)) return Promise.resolve();
        return new Promise((res) => { const t0 = Date.now(), tick = () => (D.entries.has(d.id) || Date.now() - t0 > 4000 ? res() : setTimeout(tick, 150)); tick(); });
    }
    /** Corrections from before Dec 10 (#10) still have scores on their public doc: once this page has sent everyone their
        own doc, publish the public doc again without them (once; d.priv marks it done). */
    async function privMove(d) {
        if (!C.usesPriv(d) || d.priv || !d.code || d.status === "draft" || d.del || !D.entries.has(d.id)) return;
        d.priv = 1; await saveDef(d);
    }
    /* Dec 10 (test audit #4): corrections made with the button keep their list from when they were made. When a score on
       the test changes (by hand or "Count it"), refresh the students already on them: their test grade, and which
       questions are left to correct. Saved (and published) only when something changed. */
    async function refreshFix(d) {
        if (!d || !C.isTest(d.type) || !d.fixId) return;
        const f = D.defs.get(d.fixId); if (!f || f.type !== "fix" || C.fixAhead(f) || !f.fix || !f.fix.who || f.status === "draft" || f.del) return;
        if (whoRekey(f)) await saveDef(f); if (rekeyWait(f)) return;
        const rows = scored(d).filter((r) => r.done || Object.keys(r.ans).length), now = C.liveWho(f.fix.who, C.missedByStudent(d, rows), rows);
        if (JSON.stringify(now) === JSON.stringify(f.fix.who)) return;
        f.fix.who = now; await saveDef(f);
    }
    /** Dec 10 audit: a corrections draft already saved for this test (Start test corrections made a new one each tap). */
    function fixDraftOf(d) {
        return (D.index || []).filter((m) => m && m.type === "fix" && m.status === "draft" && !m.del).map((m) => def(m.id)).find((x) => x && x.fixOf === d.id && !x.del) || null;
    }
    async function makeFix(d, rows) {
        const who = C.missedByStudent(d, rows);
        if (!Object.keys(who).length) { S.err = "Nobody has a missed question to correct yet."; draw(); return; }
        const old = fixDraftOf(d);
        if (old) { if (confirm("This test already has a saved corrections draft (\"" + old.title + "\"). Open it? Its list of students and missed questions is brought up to date.")) {
            const cp = JSON.parse(JSON.stringify(old)); cp.fix = Object.assign({}, cp.fix, { who }); S.draft = cp; S.view = "build"; draw(); window.scrollTo(0, 0); } return; }
        if (!confirm("Start test corrections? " + Object.keys(who).length + " students get back only the questions they missed, with feedback. Each missed question asks for 4 right, starting with the exact problem they missed, and half of what they fix (you can change both) raises their test score. When you assign the corrections, the test closes.")) return;
        const f = { id: uidOf(), at: Date.now(), title: d.title + " corrections", type: "fix", cls: d.cls, periods: d.periods.slice(), skills: JSON.parse(JSON.stringify(d.skills)),
            opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, { tries: 2, example: false, stuck: true, pass: "" }, C.FIX_NEW), due: 0, status: "draft", fix: { who, test: d.id, rk: 1 }, fixOf: d.id, priv: 1, ...sameWho(d) };   // priv: scores go to each student's own doc (#10)
        S.draft = f; S.view = "build"; draw(); window.scrollTo(0, 0);
    }
    /* Dec 6 (Eddie's audit: a Test vanished and Delete showed no question). The browser's own confirm() box can be
       blocked ("don't let this page make more dialogs") or answered by a tool with no one seeing it, so Delete now asks
       on the page, says what it did, and moves the work to Deleted first. Students can't open it there; their
       answers stay, and Restore brings everything back. Only "Delete forever" in Deleted removes it, after a second ask. */
    function askDelete(d, rows) {
        const box = el("div", "asAsk"); box.setAttribute("role", "alertdialog"); box.setAttribute("aria-label", "Delete " + d.title);
        const n = (rows || []).filter((r) => r.started).length, who = n ? n + (n === 1 ? " student has" : " students have") + " started it." : "No one has started it.";
        const cancel = btn("btn ghost", "Cancel", () => { S.ask = ""; draw(); });
        if (!d.del) {
            box.append(el("p", null, "Move \u201c" + d.title + "\u201d to Deleted? " + who + " Students can't open it while it's there. Their answers are kept, and Restore brings it back."));
            const go = btn("btn asDangerGo", "Move to Deleted", async () => { go.disabled = true; go.textContent = "Moving…"; await softDelete(d); });
            const row = el("div", "asAskBtns"); row.append(go, cancel); box.append(row);
        } else {
            box.append(el("p", null, "Delete \u201c" + d.title + "\u201d forever? " + who + " Their answers and the join code are gone for good. Scores already in Class Data and Student Progress stay. This can't be undone."));
            const lab = el("label", "asField"); lab.append(el("span", null, "Type DELETE to confirm")); const inp = el("input"); inp.autocomplete = "off"; lab.append(inp); box.append(lab);
            const go = btn("btn asDangerGo", "Delete forever", async () => { if (inp.value.trim().toUpperCase() !== "DELETE") { inp.focus(); hint.textContent = "Type DELETE first."; return; } go.disabled = true; go.textContent = "Deleting…"; await remove(d); });
            const hint = el("p", "asErr", ""); const row = el("div", "asAskBtns"); row.append(go, cancel); box.append(row, hint);
        }
        return box;
    }
    async function softDelete(d) {
        status("Moving to Deleted…");
        d.delWas = d.status; d.del = Date.now(); if (d.status === "open") d.status = "closed";
        if (d.share) await shareOff(d, true);   // Dec 15: a deleted assignment's shared link stops working
        await saveDef(d);
        if (S.err) { delete d.del; d.status = d.delWas; delete d.delWas; status("Not moved", "bad"); draw(); return; }
        if (unsubs.has(d.id)) { unsubs.get(d.id)(); unsubs.delete(d.id); }
        S.ask = ""; S.view = "list"; S.id = ""; status("Live", "ok");
        S.flash = { text: "Moved \u201c" + d.title + "\u201d to Deleted.", undo: () => undelete(d), until: Date.now() + 15000 }; draw(); window.scrollTo(0, 0);
    }
    async function undelete(d) {
        const was = d.delWas; delete d.del; delete d.delWas; d.status = was === "open" ? "open" : d.status;
        await saveDef(d);
        S.flash = { text: "Restored \u201c" + d.title + "\u201d" + (was === "open" ? " and opened it again." : "."), until: Date.now() + 15000 }; S.view = "list"; S.id = ""; if (S.term === "del") S.term = null; draw();
    }
    async function remove(d) {
        try {
            if (d.share) await shareOff(d, true);   // Dec 15
            if (d.code) { try { await rooms.clear("asg/" + d.code + "/p"); await rooms.clear("asg/" + d.code + "/r"); await rooms.clear("asg/" + d.code + "/w"); await rooms.clear("asg/" + d.code + "/f"); await rooms.clear("asg/" + d.code + "/a").catch(() => {}); await rooms.del("asg/" + d.code); } catch (e) { /* already gone */ } }
            if (unsubs.has(d.id)) { unsubs.get(d.id)(); unsubs.delete(d.id); }
            D.index = (D.index || []).filter((x) => x.id !== d.id); await store.save("asg/index", { list: D.index, at: Date.now() }); syncPub();
            await store.save("asg/a_" + d.id, { id: d.id, removed: true, at: Date.now() }); D.defs.delete(d.id);
            S.ask = ""; S.view = "list"; S.id = ""; S.flash = { text: "Deleted \u201c" + d.title + "\u201d for good.", until: Date.now() + 15000 }; draw();
        } catch (e) { S.err = "Couldn't delete (" + ((e && e.code) || "connection") + "). Nothing was removed, or only part; try again."; draw(); }
    }
    function bigCode(d) {
        const dlg = $("prev"); dlg.textContent = ""; dlg.classList.add("big");
        const q = qrcode(0, "M"); q.addData(joinUrl(d.code)); q.make();
        const n = q.getModuleCount(), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 " + (n + 4) + " " + (n + 4)); svg.setAttribute("class", "asQr"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR code for assignment " + d.code);
        let p = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z";
        const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", "100%"); bg.setAttribute("height", "100%"); bg.setAttribute("fill", "#fff"); const path = document.createElementNS(NS, "path"); path.setAttribute("d", p); path.setAttribute("fill", "#081B45"); svg.append(bg, path);
        // Dec 11: no QR code on a quiz or test. Students type its code, so a phone or a camera can't skip it.
        dlg.append(el("p", "asBigT", d.title), el("p", "asBigU", location.host + "/join"), el("p", "asBigC", d.code), ...(C.isTest(d.type) ? [] : [svg]), btn("btn", "Close", () => { dlg.close(); dlg.classList.remove("big"); }));
        dlg.showModal();
    }

    /* ---------- to Student Progress: the same Class Data + effort records Vault Raid writes ---------- */
    /* Dec 17 (Eddie, 4th period: "whenever I change the order of the students, their score did not move with them. now the
       scores are paired up with the wrong student"). Until this fix, an assignment with paper or imported results, or with
       points typed by hand, sent its results with those on the wrong student once names had moved on the Rosters page
       (its summary for Grades, the Class Data and Student Progress copies, a student's released result). Each such
       assignment is sent once more with the fix, once on each device, one at a time; only what changed is saved. */
    // function declarations and var: the roster and index watchers near the top call repairSweep as soon as they load
    function rpDone(id) { remember("rp1-" + id, "1"); }
    function needsRp(d) { return !!(d && d.code && d.status !== "draft" && !d.del && !d.removed && (E.extEntries(d).length || ["ov", "pov", "tin"].some((f) => d[f] && typeof d[f] === "object" && Object.keys(d[f]).length))); }
    var rpOn;   // eslint-disable-line no-var -- no initial value: a sweep started before this line keeps it
    function repairSweep() {
        if (rpOn || demo || !D.rosterIn || !Array.isArray(D.index)) return; rpOn = true;
        const todo = D.index.filter((m) => m && m.id && m.code && m.status !== "draft" && !m.del).map((m) => m.id).filter((id) => remember("rp1-" + id) !== "1");
        let waits = 0;
        const step = () => {
            if (!todo.length) return;
            const id = todo[0], d = def(id);
            if (d === null && ++waits < 20) { setTimeout(step, 500); return; }   // still loading (a missing one is skipped after 10 s)
            todo.shift(); waits = 0;
            if (d && needsRp(d)) { watchEntries(d); setTimeout(step, 3000); }   // its entries arrive, then syncNow sends it (and marks it done)
            else { if (d) rpDone(id); setTimeout(step, 50); }
        };
        setTimeout(step, 5000);
    }
    const syncT = new Map();
    function syncSoon(id, now) { clearTimeout(syncT.get(id)); syncT.set(id, setTimeout(() => syncNow(id, !!now), now ? 300 : 5000)); }
    /* Dec 15 (Eddie: the free database's 20,000 saves a day ran out on exam day): while students work, every answer
       changed the summary, so this page saved the assignment, each period's Class Data copy and its Student Progress
       copy again after each 5-second lull, about 12 saves a minute for a whole test. Those copies now go at most once a
       minute while answers come in (the last change always goes). Results, corrections and notes to students still go
       right away, and a tap here (close, Count it, a hand-set score) still sends at once. */
    /* Dec 16 (Eddie: 6,800 saves by 8:41 AM on exam day 2): once a minute was still about 3 to 5 saves a minute for each
       open quiz or test with students working, all class long. Nothing in class reads these copies live (this page draws
       results from the students' entries), so they now go at most once every 5 minutes; close, Count it, a hand-set
       score and leaving the page still send at once. */
    const COPY_GAP = 300000, copyAt = new Map(), copyT = new Map();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") [...copyT.keys()].forEach((id) => { clearTimeout(copyT.get(id)); copyT.delete(id); syncNow(id, true); }); });
    /** Dec 5: Results shown on a timer. Writes each student's result once it is due (and again if it changes, like a
        "Count it" or a correction), and sets a timer for a release after the due time. Only while this page is open. */
    async function autoRelease(d) {
        if (!d || !d.code || !C.isTest(d.type) || C.shownOf(d) === "none" || d.status === "draft") return;
        await sentReady(d.id);
        const sent = sentMap("rel", d.id);
        const now = Date.now(), writes = [];
        scored(d).forEach((r) => { if (!C.releaseDue(d, r, now)) return; const res = C.resultDoc(d, r, null, now), sig = SK.hash(JSON.stringify([Object.assign({}, res, { at: 0 }), +d.hideN || 0]));
            r.ids.forEach((id) => { const p = "asg/" + d.code + "/r/" + id; if (E.isExtId(id) || sent.get(p) === sig) return; sent.set(p, sig); writes.push({ path: p, data: res }); }); });
        const next = C.nextRelease(d, now);
        // Dec 10 audit: a due date moved earlier moves the timer too (the old one kept results back until the old time)
        if (D.relT.has(d.id) && D.relAt && D.relAt.get(d.id) !== next) { clearTimeout(D.relT.get(d.id)); D.relT.delete(d.id); }
        if (next && !D.relT.has(d.id) && next - now < 2147e6) { (D.relAt = D.relAt || new Map()).set(d.id, next); D.relT.set(d.id, setTimeout(() => { D.relT.delete(d.id); const x = D.defs.get(d.id); autoRelease(x); handOut(x); }, next - now + 1000)); }
        if (!writes.length) return;
        try { await rooms.many(writes); sentSave(d.id); } catch (e) { writes.forEach((w) => sent.delete(w.path)); }
    }
    /** The periods with a student who has started (the ones with a Student Progress copy). */
    const pers0 = (d, rows) => (d.periods || []).filter((p) => rows.some((r) => r.per === p && r.started));
    async function syncNow(id, force) {
        const d = D.defs.get(id); if (!d || d.status === "draft" || demo && !d.code) return;
        // Dec 10 audit: not before the students' entries have loaded (it saved an empty result list, so the gradebook column went blank); they sync this again when they arrive.
        // Dec 11 (#1): first of all, so nothing is sent before a quiz, test or corrections knows which Chromebooks count
        if (d.code && !D.entries.has(id)) { watchEntries(d); return; }
        // Dec 17: points typed by hand, paper fixes and "counted as turned in" saved under a roster spot move to the student's name (C.marksByName)
        if (!demo && C.marksByName(d, scored(d))) { await saveDef(d); return; }
        autoRelease(d); if (C.shownOf(d) === "none") relSend(d); handOut(d); refreshFix(d);
        // Dec 10 audit #4: the test's Chromebooks get each student's list for corrections made with the button (their entries may load after the corrections')
        { const bf = C.isTest(d.type) && d.fixId ? D.defs.get(d.fixId) : null; if (bf && C.usesPriv(bf) && !C.isPaper(bf) && D.entries.has(bf.id)) privSend(bf).then((g) => g && saveDef(bf)); }
        if (C.usesPriv(d)) privSend(d).then((grew) => (grew ? saveDef(d) : privMove(d)));   // Dec 10 (#10): a student's own test grade / paper fix. Audit #4: and publish without their list once it reached them
        if (C.fixAhead(d) && d.fixOf) handOut(D.defs.get(d.fixOf));   // Dec 10: a paper student just opened their corrections
        if (d.type === "fix" || C.isTest(d.type)) carrySend(d);   // Dec 11: her corrections on any Chromebook she opens them on; Dec 16: quizzes and tests too
        // Dec 14: the assignment itself is in the signature too (a new title reaches Student Progress), and the last one sent
        // is kept between visits (sentReady), so opening the page sends nothing when nothing changed
        const rows = scored(d), sig = SK.hash(JSON.stringify([rows.map((r) => [r.key, r.grade, r.complete, r.lg.length, Object.keys(r.ans).length, r.withFix]), SK.docHash(Object.assign({}, d, { res: 0 })), pers0(d, rows).map((p) => (D.rosters[p] || []).join("|"))]));
        await sentReady(id);
        if (D.synced.get(id + "|sig") === sig) { rpDone(id); return; }
        { const wait = force ? 0 : COPY_GAP - (Date.now() - (copyAt.get(id) || 0));
            if (wait > 0) { if (!copyT.has(id)) copyT.set(id, setTimeout(() => { copyT.delete(id); syncNow(id, true); }, wait + 50)); return; }
            clearTimeout(copyT.get(id)); copyT.delete(id); copyAt.set(id, Date.now()); }
        try {
            // the copy itself is in js/asgSync.js (Student Progress runs it too); sent = what was already saved (Dec 14)
            await sendToProgress({ save: (p, x) => store.save(p, x), get: getDoc, latest: (x) => D.defs.get(x.id) || x, sent: sentMap("doc", id) }, d, rows, D.rosters);
            D.synced.set(id, Date.now()); D.synced.set(id + "|sig", sig); sentSave(id); rpDone(id);
            // Corrections raise the test: re-send the test so its Class Data score and released results go up too.
            if (d.type === "fix" && d.fixOf && D.defs.get(d.fixOf)) { const t = D.defs.get(d.fixOf); watchEntries(t); setTimeout(() => { syncNow(t.id); relSend(t); autoRelease(t); }, 1500); }   // Dec 10 audit: relSend sends only what changed (release() re-saved the test and rewrote every result each time)
            soon();
        } catch (e) { /* the attempts are safe in the assignment; this copy is tried again on the next change */ }
    }
    const getDoc = (path) => new Promise((res) => once(path, res));

    /* ---------- the grade table ---------- */
    function table(out) {
        const pers = PER.map((p) => p[0]); if (!S.table || !pers.includes(S.table)) S.table = pers[0];
        const pt = el("div", "tabs asPerTabs"); pers.forEach((p) => { const b = btn(null, p + " period", () => { S.table = p; remember("tper", p); draw(); }); b.setAttribute("aria-pressed", String(p === S.table)); pt.append(b); }); out.append(pt);
        const metas = (D.index || []).filter((m) => m.status !== "draft" && (m.periods || []).includes(S.table)).sort((a, b) => (a.at || 0) - (b.at || 0));
        metas.forEach((m) => def(m.id));
        const roster = V.shortNames((D.rosters[S.table] || []).filter(Boolean));
        // Dec 5: corrections for a paper test show as that test's column (typed score → new test grade)
        const list = metas.map((m) => D.defs.get(m.id)).filter((d) => d && (d.type !== "fix" || C.isPaper(d))).map((d) => {
            const rs = ((d.res && d.res.rows) || []).filter((r) => r.per === S.table).map((r) => (C.isPaper(d) ? { ni: r.ni, nm: r.nm, started: !!r.s && r.b != null, grade: r.b, complete: r.c, withFix: r.after } : { ni: r.ni, nm: r.nm, started: !!r.s, grade: r.g, complete: r.c, withFix: r.fx != null ? r.fx : null }));
            const sp = spotsOf(rs, roster, matchRoster); rs.forEach((r, k) => { r.ni = sp[k]; });   // Dec 17: by name, so a name moved on the Rosters page keeps its own scores (js/gradeCore.js spotsOf)
            return { def: d, rows: rs };
        });
        if (!list.length) { out.append(empty("No results for " + S.table + " period yet", "Assign something to this period. Each assignment becomes a column here, with grade and complete for every student.", "New assignment", startDraft)); return; }
        const T = C.gradeTable(list, roster);
        const bar = el("div", "asTblBar"); bar.append(el("p", "asNote", "Grade is points earned; complete is how much was attempted. Test scores show corrections as 70% → 85%."));
        bar.append(btn("btn ghost", "Export CSV", () => { const blob = new Blob([C.tableCsv(T)], { type: "text/csv" }), a = el("a"); a.href = URL.createObjectURL(blob); a.download = "grades-" + S.table + "-period-" + C.today() + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }));
        out.append(bar);
        const wrap = el("div", "asTblWrap"), t = el("table", "asTbl asGrid"), hr = el("tr"); hr.append(el("th", null, "Student"), el("th", null, "Avg"));
        T.cols.forEach((c) => { const th = el("th"); const b = btn("asColBtn", null, () => { S.view = "results"; S.id = c.id; S.period = S.table; draw(); }); const tw = C.TYPES[c.type].label, day = /^\d{4}-\d\d-\d\d/.test(c.date || "") ? new Date(c.date.slice(0, 10) + "T12:00").toLocaleDateString([], { month: "short", day: "numeric" }) : c.date || "";
            // Dec 5 (formatting audit): the whole title, and the kind only when the title doesn't already say it ("Week 6 - Practice", not "… Practice Practice")
            b.append(el("b", null, c.title), el("small", null, (new RegExp("\\b" + tw + "\\b", "i").test(c.title) ? "" : tw + " · ") + day)); th.append(b); hr.append(th); });
        // Dec 5 (spec 1.3): the class average for each assignment, and each student's Avg
        const ar = el("tr", "asAvgRow"); ar.append(el("th", null, "Class average"), el("th", null, C.pct(T.avg))); T.cols.forEach((c) => ar.append(el("th", null, C.pct(c.avg))));
        const th = el("thead"); th.append(hr, ar); t.append(th); const tb = el("tbody");
        T.rows.forEach((r) => { const tr = el("tr"); tr.append(el("td", "asNm", r.s), el("td", "asG", C.pct(r.avg))); r.cells.forEach((c) => { const td = el("td", "asCell"); if (!c) { td.textContent = "–"; } else { td.append(el("b", null, c.before != null ? C.pct(c.before) + " → " + C.pct(c.g) : C.pct(c.g)), el("small", null, C.pct(c.c) + " done" + (c.bx ? " · +" + c.bx + " bonus" : ""))); const fb = C.followBand(c.g); td.dataset.v = fb.v === "top" ? "ok" : fb.v === "mid" ? "mid" : "no"; td.title = fb.label + " (" + fb.range + ")"; } tr.append(td); }); tb.append(tr); });
        t.append(tb); wrap.append(t); out.append(wrap);
        // Dec 5 (formatting audit): the same three bands as follow-up groups and test readiness, so 50% doesn't look like 6%
        const key = el("p", "asHeatKey"); C.FOLLOW.forEach((f) => { const k = el("span"), sw = el("i", "asCellSw"); sw.dataset.v = f.v === "top" ? "ok" : f.v === "mid" ? "mid" : "no"; k.append(sw, document.createTextNode(f.label + " · " + f.range)); key.append(k); }); out.append(key);
    }

    // Open straight to an assignment from a link (assign.html?a=<id>).
    const qa = new URLSearchParams(location.search).get("a"); if (qa) { S.view = "results"; S.id = qa; }
    // From the Standards Timeline tray (timeline.html "Make assignment"): open the builder with those standards as a practice draft.
    if (new URLSearchParams(location.search).get("from") === "timeline") {
        let h = null; try { h = JSON.parse(localStorage.getItem("anchorboard-asg-handoff") || "null"); localStorage.removeItem("anchorboard-asg-handoff"); } catch (e) { h = null; }
        if (h && h.from === "timeline" && Date.now() - (h.at || 0) < 30 * 60e3 && Array.isArray(h.skills) && h.skills.length) {
            const saved = savedDefaults();
            const cls = classes.includes(h.cls) ? h.cls : classes[0];
            S.draft = { id: "", title: String(h.title || "").slice(0, 80), type: "practice", cls, periods: PER.filter((p) => p[1] === cls).map((p) => p[0]),
                skills: h.skills.map((x) => ({ k: "s" + uidOf(), w: Math.max(1, Math.min(5, +x.w || 1)), pin: -1, src: String(x.src || ""), name: String(x.name || x.std || "").slice(0, 90), std: String(x.std || ""), need: Math.max(1, Math.min(10, +x.need || 4)), pool: (x.pool || []).map(C.cleanItem) })),
                opts: Object.assign({}, C.DEFAULTS, C.WORK_NEW, saved, { need: Math.max(1, Math.min(10, +h.need || 4)) }), due: 0, status: "draft" };
            S.view = "build"; S.prev = null;
        }
        window.history.replaceState(null, "", location.pathname + (demo ? "?demo" : ""));
    }
    draw();
}

/* ---------- ?demo: a this-tab copy of the student side, with made-up students ---------- */
function demoRooms() {
    const docs = new Map(), subs = new Map();
    const fire = (path) => subs.forEach((listeners, p) => {
        if (path === p || path.startsWith(p + "/")) listeners.forEach((f) => setTimeout(f, 0));
    });
    return {
        uid: () => "guest",
        get: async (p) => (docs.has(p) ? JSON.parse(JSON.stringify(docs.get(p))) : null),
        save: async (p, d) => { docs.set(p, JSON.parse(JSON.stringify(d))); fire(p); },
        many: async (list) => { list.forEach((w) => { if (w.del) docs.delete(w.path); else docs.set(w.path, JSON.parse(JSON.stringify(w.data))); fire(w.path); }); },
        clear: async (p) => { [...docs.keys()].filter((k) => k.startsWith(p + "/")).forEach((k) => docs.delete(k)); fire(p); },
        del: async (p) => { docs.delete(p); fire(p); },
        watchAll(p, next) {
            const f = () => next([...docs.entries()].filter(([k]) => k.startsWith(p + "/") && !k.slice(p.length + 1).includes("/")).map(([k, v]) => ({ id: k.slice(p.length + 1), data: v })), []);
            if (!subs.has(p)) subs.set(p, new Set()); subs.get(p).add(f); setTimeout(f, 0); return () => subs.get(p).delete(f);
        },
        _set: (p, d) => { docs.set(p, d); fire(p); },
    };
}
async function seedDemo(store, rooms) {
    const names = ["Ava Rivera", "Ben Shaw", "Cora Diaz", "Dev Patel", "Eli Moore", "Fay Kim", "Gus Long", "Hana Ito"];
    await store.save("rosters/all", { periods: { "1st": names, "2nd": names.slice(0, 5), "5th": names.slice(2), "6th": names.slice(1, 7) } });
    await store.save("flu/acc", { s: { "1st|Ben S.": { c3: 1, br: 1 }, "1st|Gus L.": { ra: 1, bt: 1 } }, at: Date.now() });   // Dec 11: sample accommodations
    await store.save("flu/setup", { xt: { "1st|Ben S.": 1.5, "2nd|Dev P.": 1.5 }, at: Date.now() });
    const bank = await loadStdBank(), pick = (code) => bank.filter((x) => x.std === code && inClass(x, "8th")).map(C.cleanItem);
    const d = { id: "demo1", at: Date.now() - 864e5, opened: Date.now() - 864e5, title: "Slope and rate of change practice", type: "practice", cls: "8th", periods: ["1st", "2nd"], code: "424242", status: "open", due: Date.now() + 2 * 864e5,
        opts: Object.assign({}, C.DEFAULTS, { need: 3 }), skills: [{ k: "a", name: "8.11 Slope from two points", std: "8.11", w: 1, pin: -1, pool: pick("8.11") }, { k: "b", name: "8.12 Proportional relationships", std: "8.12", w: 1, pin: -1, pool: pick("8.12") }, { k: "c", name: "8.13 Linear equations", std: "8.13", w: 1, pin: -1, pool: pick("8.13") }].filter((s) => s.pool.length) };
    await store.save("asg/a_demo1", d);
    await store.save("asg/index", { list: [{ id: d.id, title: d.title, type: d.type, cls: d.cls, periods: d.periods, code: d.code, status: "open", at: d.at, due: d.due, n: d.skills.length }], at: Date.now() });
    const short = V.shortNames(names), t0 = Date.now() - 3600e3;
    short.slice(0, 6).forEach((nm, ni) => {
        const lg = []; let t = t0 + ni * 60e3;
        d.skills.forEach((sk, k) => {
            const want = [3, 3, 2, 1, 3, 0][ni] - (k === 2 && ni % 2 ? 1 : 0); let got = 0, i = 0;
            while (got < Math.max(0, want) && i < sk.pool.length) { const it = sk.pool[i]; const miss = (ni + i + k) % 3 === 0; if (miss) lg.push({ k, i, y: "12", o: 0, t: 40, at: t += 50e3 }); lg.push({ k, i, y: it.a, o: 1, t: 35, at: t += 45e3 }); got++; i++; }
            if (ni === 3 && k === 0) lg.push({ k, i, y: "", o: 3, t: 80, at: t += 60e3 });
        });
        rooms._set("asg/424242/p/dev" + ni, { per: "1st", ni, nm, at: t, lg, ans: {}, done: false });
        if (ni <= 1) {   // Dec 5: sample work to replay (a few lines, an undo, a checked answer)
            const line = (x0, y0, x1, y1) => Array.from({ length: 12 }, (_, j) => [Math.round(x0 + (x1 - x0) * j / 11), Math.round(y0 + (y1 - y0) * j / 11 + 10 * Math.sin(j))]);
            const ops = [{ s: { c: "#14213D", w: 6, p: line(80, 120, 420, 120) }, t: 900 }, { s: { c: "#14213D", w: 6, p: line(80, 200, 380, 260) }, t: 2400 }, { u: 1, t: 3100 },
                { s: { c: "#1552D6", w: 6, p: line(80, 220, 500, 220) }, t: 4800 }, { s: { h: 1, c: "#F2B33D", w: 22, p: line(80, 300, 300, 300) }, t: 6200 }, { a: 1, t: 7000 }];
            rooms._set("asg/424242/w/dev" + ni, { per: "1st", ni, at: t, w: { [W.keyOf(0, 0)]: { o: W.encode(ops).o, at: t } } });
        }
    });
}

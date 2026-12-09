/* ==========================================
   Anchor Board — Class Tracker page (tracker.html), Nov 21, 2026.
   Phone first. One tap on a student, one tap on a tag. Restroom out and back, absent,
   quick notes, a no-repeat random picker plus calling on someone by hand, and a history per student.
   Teacher-only: everything lives under teacher/{uid}/track/{day} and settings/track (rules already
   lock teacher/{uid}/** to the teacher). Nothing here reaches the board or any student screen.
   ?demo: made-up names, a this-tab store, nothing is saved.
   Dec 9: Card check answers saved with "Save to Class Tracker" (teacher/{uid}/cards/{day}, js/cardCore.js) show on
   Today and on each student (Today and History). They are kept apart from the taps, so behaviour counts don't change.
========================================== */
import * as T from "./trackCore.js?v=2";
import * as CC from "./cardCore.js?v=2";
import { LOOKS, CELEBRATIONS, cleanLook, calloutCss, previewCallout, previewCheer } from "./callout.js?v=5";
import { perKey, kidKey, summary as profileSummary } from "./profileCore.js?v=2";
import * as A from "./attendanceCore.js?v=2";
import { shortNames } from "./vaultCore.js?v=77";

const Q = new URLSearchParams(location.search), DEMO = Q.has("demo");
const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchor:track:" + k); localStorage.setItem("anchor:track:" + k, v); } catch (e) { return null; } return v; };
/* The board's "Called on" banner look (Nov 28): picked here, saved on this device and in settings/callout, and sent with
   every pick so the board needs no setting of its own (js/callout.js). */
let LOOK = cleanLook((() => { try { return JSON.parse(remember("look") || "null"); } catch (e) { return null; } })());
let lookOpen = false;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* ok */ } };
const time = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const dayLabel = (iso) => new Date(iso + "T12:00").toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

/* ---------- the store: Firestore for real, a this-tab copy for ?demo ---------- */
function demoStore() {
    const docs = new Map(), subs = new Map();
    const fire = (p) => (subs.get(p) || new Set()).forEach((f) => setTimeout(() => f({ exists: docs.has(p), data: docs.get(p), pending: false }), 0));
    const deep = (a, b) => { Object.keys(b).forEach((k) => { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k])) { a[k] = a[k] && typeof a[k] === "object" ? a[k] : {}; deep(a[k], b[k]); } else a[k] = b[k]; }); return a; };
    const names = ["Avery B.", "Brooklyn C.", "Carter D.", "Dakota E.", "Elliot F.", "Finley G.", "Gray H.", "Harper J.", "Indie K.", "Jordan L.", "Kai M.", "Logan N.", "Morgan P.", "Nova R.", "Oakley S.", "Parker T.", "Quinn V.", "Reese W.", "Rowan Y.", "Sage Z.", "Tatum A.", "Winter B."];
    docs.set("rosters/all", { periods: { "1st": names, "2nd": names.slice(4).concat(["Ash C.", "Blake D."]), "4th": names.slice(2, 18), "5th": names.slice(0, 20), "6th": names.slice(6) } });
    // a little history so the history view has something to show
    const now = Date.now();
    for (let i = 1; i <= 12; i++) {
        const d = new Date(); d.setDate(d.getDate() - i); if (d.getDay() === 0 || d.getDay() === 6) continue;
        const day = T.localIso(d), ev = {};
        names.forEach((n, j) => {
            const seed = (i * 7 + j * 13) % 10, at = d.setHours(9, (j * 3) % 50, 0, 0);
            if (seed < 5) ev["d" + i + "a" + j] = { p: "1st", n, k: ["part", "effort", "helped", "ontask"][seed % 4], at };
            if (seed === 7 || seed === 3) ev["d" + i + "b" + j] = { p: "1st", n, k: ["redirect", "attn", "unprep", "distract"][(i + j) % 4], at: at + 60000 };
            if (seed === 9) ev["d" + i + "c" + j] = { p: "1st", n, k: "rr", at: at + 120000, b: at + 120000 + (3 + (j % 5)) * 60000 };
        });
        ev["d" + i + "n"] = { p: "1st", n: names[i % 5], k: "note", t: ["Asked a great question about slope.", "Needed help starting the warm-up.", "Worked well with partner.", "Left notebook in another class.", "Explained step 2 to the table."][i % 5], at: now - i * 864e5 };
        docs.set("track/" + day, { day, v: 1, ev });
        // a card check most days (Card check's "Save to Class Tracker")
        if (i % 2) docs.set("cards/" + day, { day, v: 1, q: { ["c" + i]: { p: "1st", at: d.setHours(9, 40, 0, 0), key: "ABCD"[i % 4], of: names.length, a: names.filter((n, j) => (i + j) % 9).map((n, j) => ({ n, c: (i * 3 + j) % 5 < 3 ? "ABCD"[i % 4] : "ABCD"[(i + j) % 4] })) } } });
    }
    { // today: two card checks in 1st period
        const day = T.localIso(), at = (h, m) => new Date().setHours(h, m, 0, 0);
        docs.set("cards/" + day, { day, v: 1, q: {
            t1: { p: "1st", at: at(8, 12), key: "B", of: names.length, a: names.slice(0, 20).map((n, j) => ({ n, c: j % 4 === 1 ? "D" : j % 7 === 3 ? "A" : "B" })) },
            t2: { p: "1st", at: at(8, 31), key: "", of: names.length, a: names.slice(0, 18).map((n, j) => ({ n, c: "ABCD"[(j * 5) % 4] })) },
        } });
    }
    return {
        async ready() { return { uid: "demo", name: "Sample class" }; },
        watch(path, next) { if (!subs.has(path)) subs.set(path, new Set()); subs.get(path).add(next); setTimeout(() => next({ exists: docs.has(path), data: docs.get(path), pending: false }), 0); return () => subs.get(path).delete(next); },
        async merge(path, data) { docs.set(path, deep(JSON.parse(JSON.stringify(docs.get(path) || {})), JSON.parse(JSON.stringify(data)))); fire(path); },
        async set(path, data) { docs.set(path, JSON.parse(JSON.stringify(data))); fire(path); },
        async get(path) { return docs.has(path) ? JSON.parse(JSON.stringify(docs.get(path))) : null; },
    };
}
async function realStore() {
    const s = await import("./boardStore.js?v=60");
    const full = (p) => "teacher/" + s.rooms.uid() + "/" + p;
    return {
        ready: s.ready,
        watch: s.watch,
        merge: (path, data) => s.rooms.save(full(path), data, true),
        set: (path, data) => s.save(path, data),
        get: (path) => s.rooms.get(full(path)),
    };
}

/* ---------- state ---------- */
const S = { period: "", view: remember("view") || "class", day: T.localIso(), sel: null, pickName: "", sheetFor: null, sheetTab: "today", sort: remember("sort") || "az" };
let PROFILES = {}, profWatch = {};   // game profiles per period (read only), for the level line on a student
let store = null, PERIODS = [], ROSTER = {}, DOC = null, TAGS = T.cleanTags(null), unsubDay = null, boardPeriod = "";
/* Dec 2 (Eddie): today's absences are ONE list, shared with the Remote's "Who's out" (attendance/{day}, js/attendanceCore.js).
   ATT is that record; evs() reads absences from it, and an Absent tap here writes it. */
let ATT = null, unsubAtt = null;
let CARDS = null, unsubCards = null;   // today's saved card checks (cards/{day})
const cardChecks = () => CC.checks(CARDS ? Object.assign({ day: S.day }, CARDS) : null, S.period);
// Taps made while the page is still signing in wait here and save as soon as it is ready.
let readyNow; const readyP = new Promise((r) => { readyNow = r; });
// rosterIn: the class lists came from the server (or Firestore's saved copy that has them). fromQuick: drawn from this
// phone's last copy. Until one of those, the page says it is loading, never "No names" (Nov 22: it showed "No names" while loading).
let rosterIn = false, fromQuick = false, slow = false;
const WANT = Q.get("period") || Q.get("per");
/* The periods to show: the school's list (data/weeks.js) once it is in, until then the ones the class lists have. */
const periodList = () => PERIODS.length ? PERIODS : Object.keys(ROSTER).sort((a, b) => (parseInt(a, 10) || 99) - (parseInt(b, 10) || 99) || a.localeCompare(b)).map((p) => [p, ""]);
function choosePeriod() {
    const list = periodList(); if (!list.length) return;
    if (S.period && list.some((x) => x[0] === S.period)) return;
    const last = remember("period");
    S.period = [WANT, last].find((p) => p && list.some((x) => x[0] === p)) || list[0][0];
}

/* ---------- quick copy (Nov 22): the last class lists, tags and today's taps this phone saw ----------
   The page draws from it at once and the server's answer replaces it a moment later, the same way the Remote opens
   (js/boardApp.js). The "school-live:" name means signing out or switching accounts clears it (js/auth.js). */
const QUICK = "school-live:tracker";
let quickT = 0, quickUid = "";
function quickLoad() {
    try {
        const q = JSON.parse(localStorage.getItem(QUICK) || "null");
        return q && q.uid && q.uid === localStorage.getItem("school-account-storage-owner") && q.roster && typeof q.roster === "object" ? q : null;
    } catch (e) { return null; }
}
function quickSave() {
    if (DEMO || !quickUid || !rosterIn) return;
    clearTimeout(quickT);
    quickT = setTimeout(() => { try { localStorage.setItem(QUICK, JSON.stringify({ uid: quickUid, periods: PERIODS, roster: ROSTER, tags: TAGS, day: S.day, doc: DOC, att: ATT })); } catch (e) { /* storage full or off: the next visit waits for the server */ } }, 400);
}
const evsAll = () => T.events(DOC);
const names = () => ROSTER[S.period] || [];
/* The names as the Remote shows them ("Ava R."), same order as the class list: the record is keyed by these. */
let shortsFor = { list: null, out: [] };
const shorts = () => { const l = names(); if (shortsFor.list !== l) shortsFor = { list: l, out: shortNames(l) }; return shortsFor.out; };
const evs = () => A.mergeTrack(T.events(DOC, S.period), ATT, S.period, names(), shorts());
const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };

/* ---------- writing (one field per event: two phones never clobber each other) ---------- */
function write(id, data) {
    const doc = { day: S.day, v: 1, ev: { [id]: data } };
    // Show it at once; Firestore keeps the write if the wifi drops and sends it when it is back.
    DOC = DOC || { day: S.day, ev: {} }; DOC.ev = DOC.ev || {}; DOC.ev[id] = Object.assign({}, DOC.ev[id] || {}, data);
    draw();
    return readyP.then((st) => st.merge("track/" + S.day, doc)).then(() => { if (!DEMO) status("Saved", "ok"); }).catch((e) => { status("Not saved (" + ((e && e.code) || "connection") + ")", "bad"); toast("That tap did not save. Check the connection and try again."); });
}
function add(name, k, extra) {
    const id = T.newId(), e = Object.assign({ p: S.period, n: name, k, at: Date.now() }, extra || {});
    write(id, e); buzz();
    return id;
}
const removeEv = (id) => write(id, { x: 1 });
/**
 * Mark a student absent (out true) or here after all, in the one shared record (the Remote's "Who's out" sees it at once
 * and its pickers skip them), plus one history event so the student's history still counts the day.
 * Returns an undo.
 */
function setAbsent(n, out) {
    const per = S.period, day = S.day, i = names().indexOf(n), short = (i >= 0 && shorts()[i]) || n;
    const w = A.tapWrite(day, per, short, out);
    ATT = ATT || A.cleanDoc(null, day); (ATT.out[per] = ATT.out[per] || {}); Object.assign(ATT.out[per], w.out[per]);
    const h = A.trackWrite(day, per, n, out), hid = Object.keys(h.ev)[0];
    if (!out) T.events(DOC, per).filter((e) => e.k === "abs" && e.n === n && e.id !== hid).forEach((e) => removeEv(e.id));   // older taps from before Dec 2
    write(hid, h.ev[hid]);   // draws and saves the history event
    if (out) buzz();
    readyP.then((st) => st.merge("attendance/" + day, w)).catch((e) => { status("Not saved (" + ((e && e.code) || "connection") + ")", "bad"); toast("That tap did not save. Check the connection and try again."); });
    return () => setAbsent(n, !out);
}

/* ---------- toast with undo ---------- */
let toastT = 0;
function toast(text, undo) {
    const t = $("toast"); t.textContent = ""; t.appendChild(el("span", null, text));
    if (undo) { const b = el("button", null, "Undo"); b.type = "button"; b.onclick = () => { undo(); t.hidden = true; }; t.appendChild(b); }
    t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, undo ? 6000 : 3500);
}

/* ---------- the top: periods and today's numbers ---------- */
function drawPeriods() {
    const box = $("periods"); box.textContent = "";
    periodList().forEach(([p]) => {
        const b = el("button", null, p); b.type = "button"; b.setAttribute("aria-pressed", String(p === S.period));
        if (p === boardPeriod) { b.title = "The board is on " + p + " period"; b.classList.add("onboard"); }
        b.onclick = () => { if (S.period === p) return; S.period = p; S.pickName = ""; S.sel = null; remember("period", p); draw(); };
        box.appendChild(b);
    });
}
function drawSummary() {
    const e = evs(), t = T.totals(e, TAGS), box = $("summary"); box.textContent = "";
    const stat = (n, label, cls) => { const d = el("div", "tk-stat " + cls); d.appendChild(el("b", null, String(n))); d.appendChild(el("small", null, label)); return d; };
    box.appendChild(stat(t.good, "positive", "pos"));
    box.appendChild(stat(t.work, "needs work", "neg"));
    // the ratio ring: good notes for every needs-work note, against a 4 to 1 goal
    const ring = el("div", "tk-ratio"), share = t.good + t.work ? Math.min(1, (t.ratio == null ? T.RATIO_GOAL : t.ratio) / T.RATIO_GOAL) : 0;
    ring.style.setProperty("--r", String(share));
    ring.appendChild(el("b", null, t.good + t.work ? (t.ratio == null ? t.good + " : 0" : (Math.round(t.ratio * 10) / 10) + " : 1") : "–"));
    ring.appendChild(el("small", null, "goal " + T.RATIO_GOAL + " : 1"));
    ring.title = "Positive notes for every needs-work note this period. Many PBIS schools aim for about 4 to 1.";
    box.appendChild(ring);
    // who is out of the room
    const out = T.outNow(e), outBox = $("outNow"); outBox.textContent = "";
    out.forEach((o) => {
        const b = el("button", "tk-out"); b.type = "button"; b.dataset.at = o.at;
        b.appendChild(el("span", "tk-outdot")); b.appendChild(el("b", null, o.n + (T.placeOf(o) !== "Restroom" ? " · " + T.placeOf(o) : ""))); b.appendChild(el("span", "tk-outclock", T.clock(Date.now() - o.at)));
        b.appendChild(el("em", null, "Back"));
        b.setAttribute("aria-label", o.n + " is out of the room. Tap when back.");
        b.onclick = () => { write(o.id, { b: Date.now() }); toast(o.n + " is back (" + T.clock(Date.now() - o.at) + ").", () => write(o.id, { b: null })); buzz(); };
        outBox.appendChild(b);
    });
    outBox.hidden = !out.length;
}

/* ---------- Class view: one card per student ---------- */
function drawClass() {
    const host = $("view"); host.textContent = "";
    const list = names();
    if (!list.length) return host.appendChild(noNames("Add your class lists on the Rosters page. First name and last initial is plenty."));
    const by = T.dayByKid(evs(), TAGS), present = list.filter((n) => !(by[n] && by[n].abs));
    const noGood = present.filter((n) => !(by[n] && by[n].good));
    // tools row
    const bar = el("div", "tk-bar");
    const sel = el("button", "tk-chip" + (S.sel ? " on" : ""), S.sel ? "Done selecting" : "Select several"); sel.type = "button";
    sel.onclick = () => { S.sel = S.sel ? null : new Set(); draw(); };
    bar.appendChild(sel);
    if (S.sel) { const all = el("button", "tk-chip", "Everyone here"); all.type = "button"; all.onclick = () => { S.sel = new Set(present); draw(); }; bar.appendChild(all); }
    const sort = el("button", "tk-chip", S.sort === "az" ? "A to Z" : "No positive yet first"); sort.type = "button";
    sort.title = "Change the order"; sort.onclick = () => { S.sort = S.sort === "az" ? "need" : "az"; remember("sort", S.sort); draw(); };
    bar.appendChild(sort);
    host.appendChild(bar);
    if (present.length && noGood.length) {
        const p = el("p", "tk-hint"); p.appendChild(el("span", "tk-dot")); p.appendChild(document.createTextNode(noGood.length === present.length ? " No positive notes yet this period. Catch someone doing it right." : " " + noGood.length + " of " + present.length + " have no positive note yet today."));
        host.appendChild(p);
    }
    const order = S.sort === "need" ? list.slice().sort((a, b) => {
        const ga = by[a] ? by[a].good : 0, gb = by[b] ? by[b].good : 0, aa = by[a] && by[a].abs ? 1 : 0, ab = by[b] && by[b].abs ? 1 : 0;
        return aa - ab || ga - gb || a.localeCompare(b);
    }) : list;
    const grid = el("div", "tk-grid");
    order.forEach((n) => {
        const r = by[n] || { good: 0, work: 0, abs: false, rr: { out: null }, notes: [] }, c = el("button", "tk-kid"); c.type = "button";
        if (r.abs) c.classList.add("abs");
        if (S.sel && S.sel.has(n)) c.classList.add("picked");
        c.appendChild(el("b", "tk-name", n));
        const row = el("span", "tk-counts");
        if (r.abs) row.appendChild(el("span", "tk-abs", "Absent"));
        else {
            if (r.good) row.appendChild(el("span", "tk-g", "+" + r.good));
            if (r.work) row.appendChild(el("span", "tk-w", "−" + r.work));
            if (r.rr.out && T.placeOf(r.rr.out) !== "Restroom") row.appendChild(el("span", "tk-rr", T.placeOf(r.rr.out)));
            if (r.notes.length) row.appendChild(el("span", "tk-n", "Note"));
            if (!r.good && !r.work && !r.rr.out && !r.notes.length) row.appendChild(el("span", "tk-none", " "));
        }
        c.appendChild(row);
        if (!r.abs && !r.good) c.appendChild(el("span", "tk-dot corner"));
        c.setAttribute("aria-label", n + (r.abs ? ", absent" : ", " + r.good + " positive, " + r.work + " needs work" + (r.rr.out ? ", out of the room" : "")) + (S.sel ? (S.sel.has(n) ? ". Selected." : ". Tap to select.") : ". Tap for tags and notes."));
        c.onclick = () => {
            if (S.sel) { if (S.sel.has(n)) S.sel.delete(n); else S.sel.add(n); draw(); return; }
            openSheet([n]);
        };
        // one tap: Restroom starts a timer; tap again when they are back (no typing; edit later in the profile)
        const w = el("div", "tk-kidw"); w.appendChild(c);
        if (!r.abs && !S.sel) {
            const out = r.rr.out, rb = el("button", "tk-rrb" + (out ? " live" : "")); rb.type = "button";
            rb.dataset.at = out ? out.at : "";
            rb.appendChild(el("span", "tk-rri", out ? "Back" : "Restroom"));
            if (out) rb.appendChild(el("span", "tk-outclock", T.clock(Date.now() - out.at)));
            rb.setAttribute("aria-label", out ? n + " is out. Tap when back." : "Restroom pass for " + n + ". Starts a timer.");
            rb.onclick = (ev) => {
                ev.stopPropagation();
                if (out) { write(out.id, { b: Date.now() }); toast(n + " is back (" + T.clock(Date.now() - out.at) + ").", () => write(out.id, { b: null })); }
                else { const id = add(n, "rr"); toast(n + " is out (" + T.placeOf({}) + ").", () => removeEv(id)); }
            };
            w.appendChild(rb);
        }
        grid.appendChild(w);
    });
    host.appendChild(grid);
    // the bar for several students
    const go = $("selBar"); go.hidden = !S.sel;
    if (S.sel) {
        $("selCount").textContent = S.sel.size ? S.sel.size + (S.sel.size === 1 ? " student" : " students") + " selected" : "Tap students to select them";
        $("selGo").disabled = !S.sel.size;
    }
}

/** No names to show: still loading (say so), or really none for this period. */
function noNames(body) {
    if (!rosterIn && !fromQuick) {
        const d = el("div", "tk-loading");
        const sk = el("div", "tk-skel"); sk.setAttribute("aria-hidden", "true"); for (let i = 0; i < 6; i++) sk.appendChild(el("i")); d.appendChild(sk);
        d.appendChild(el("p", "tk-hint", slow ? "Still loading your class lists. The connection is slow; names show here as soon as they arrive." : "Loading your class lists…"));
        return d;
    }
    return empty("No names for " + (S.period ? S.period + " period" : "this period") + " yet.", body, "Open Rosters", "rosters.html");
}
function empty(title, body, btn, href) {
    const d = el("div", "tk-empty"); d.appendChild(el("h2", null, title)); d.appendChild(el("p", null, body));
    if (btn) { const a = el("a", "tk-primary", btn); a.href = href; d.appendChild(a); }
    return d;
}

/* ---------- Pick view: random, no repeats, or by hand ---------- */
let rolling = false;
function drawPick() {
    const host = $("view"); host.textContent = "";
    const list = names();
    if (!list.length) return host.appendChild(noNames("The picker uses your class list."));
    const e = evs(), round = T.pickRound(list, e), by = T.dayByKid(e, TAGS);
    const stage = el("div", "tk-stage");
    stage.appendChild(el("p", "tk-stagek", S.pickName ? "Called on" : "Ready"));
    const nm = el("p", "tk-stagen", S.pickName || "Tap Pick"); nm.id = "pickName"; nm.setAttribute("aria-live", "polite");
    stage.appendChild(nm);
    stage.appendChild(el("p", "tk-stages", round.of ? round.called + " of " + round.of + " called on this round. No repeats until everyone here has had a turn." : "Everyone is marked absent or out."));
    host.appendChild(stage);
    const sw = el("label", "tk-switch"); const cb = el("input"); cb.type = "checkbox"; cb.checked = onBoard(); cb.onchange = () => { remember("onboard", cb.checked ? "1" : "0"); };
    sw.append(cb, el("span", "tk-swk"), el("span", null, "Show the pick on the board"));
    host.appendChild(sw);
    host.appendChild(lookPanel(list));
    const go = el("button", "tk-primary big", S.pickName ? "Pick again" : "Pick at random"); go.type = "button";
    go.onclick = () => roll();
    host.appendChild(go);
    if (S.pickName) {
        // Right answer: a celebration on the board. A wrong answer shows nothing (no button for it on purpose).
        const yes = el("button", "tk-right", "Got it right!"); yes.type = "button";
        yes.onclick = () => { const n = S.pickName, id = add(n, "part"); cheer(n); toast("+ Participation · " + n + (onBoard() && !DEMO ? ". Celebrating on the board." : "."), () => removeEv(id)); };
        host.appendChild(yes);
        const q = el("div", "tk-quick");
        const good = TAGS.filter((t) => t.s > 0 && !t.off).slice(0, 3), work = TAGS.filter((t) => t.s < 0 && !t.off).slice(0, 2);
        good.concat(work).forEach((t) => {
            const b = el("button", "tk-tag " + (t.s > 0 ? "pos" : "neg"), t.l); b.type = "button";
            b.onclick = () => tagOne(S.pickName, t);
            q.appendChild(b);
        });
        const more = el("button", "tk-tag plain", "More for " + S.pickName.split(" ")[0]); more.type = "button"; more.onclick = () => openSheet([S.pickName]); q.appendChild(more);
        const gone = el("button", "tk-tag plain", "Not here today"); gone.type = "button";
        gone.onclick = () => { const n = S.pickName, undo = setAbsent(n, true); toast(n + " marked absent.", undo); undoLastPick(n); roll(true); };
        q.appendChild(gone);
        host.appendChild(q);
    }
    // by hand: who has not had a turn first
    host.appendChild(el("h2", "tk-h", "Call on someone yourself"));
    const low = Math.min(...list.map((n) => (by[n] ? by[n].picks : 0)));
    const hand = el("div", "tk-hand");
    list.slice().sort((a, b) => ((by[a] ? by[a].picks : 0) - (by[b] ? by[b].picks : 0)) || a.localeCompare(b)).forEach((n) => {
        const r = by[n], away = r && (r.abs || r.rr.out), b = el("button", "tk-handb" + (away ? " away" : "") + (r && r.picks > low ? " had" : "")); b.type = "button";
        b.appendChild(el("span", null, n));
        if (r && r.picks) b.appendChild(el("small", null, r.picks === 1 ? "1 turn" : r.picks + " turns"));
        else if (away) b.appendChild(el("small", null, r.abs ? "absent" : "out"));
        b.onclick = () => { S.pickName = n; add(n, "pick"); toBoard(n, [n]); draw(); };
        hand.appendChild(b);
    });
    host.appendChild(hand);
}
/* The board's "Called on" banner (js/callout.js). On by default; DEMO never writes. */
const onBoard = () => remember("onboard") !== "0";
/** "How it looks on the board": a live preview, the looks, size and place, and a try on the board (sample words only). */
function lookPanel(list) {
    calloutCss();
    const d = el("details", "tk-look"); d.open = lookOpen; d.ontoggle = () => { const was = lookOpen; lookOpen = d.open; if (d.open && !was) play(); };   // only a real open plays: a redraw re-opens it too
    const name = (LOOKS.find((l) => l[0] === LOOK.lk) || LOOKS[0])[1];
    d.appendChild(el("summary", null, "How it looks on the board · " + name));
    const stage = el("div", "tk-costage"); stage.setAttribute("aria-label", "Preview of the board");
    const sample = list.slice(0, 10).map((n) => n.split(" ")[0]);
    const play = () => previewCallout(stage, LOOK, sample);
    const again = el("button", "tk-chip", "Play the preview"); again.type = "button"; again.onclick = play;
    const grid = el("div", "tk-lookgrid");
    LOOKS.forEach(([id, nm, line]) => {
        const b = el("button", "tk-lookb" + (LOOK.lk === id ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(LOOK.lk === id)); b.title = line;
        const mini = el("span", "tk-lookmini"); const bn = el("span", "callout show lk-" + id); bn.append(el("span", "cok", "Called on"), el("span", "con", "Name")); mini.appendChild(bn);
        b.append(mini, el("b", null, nm), el("small", null, line));
        b.onclick = () => setLook({ lk: id }); grid.appendChild(b);
    });
    const row = (label, opts, key) => {
        const r = el("div", "tk-lookrow"); r.appendChild(el("span", null, label));
        opts.forEach(([v, t]) => { const c = el("button", "tk-chip" + (LOOK[key] === v ? " on" : ""), t); c.type = "button"; c.setAttribute("aria-pressed", String(LOOK[key] === v)); c.disabled = LOOK.lk === "spot"; c.onclick = () => setLook({ [key]: v }); r.appendChild(c); });
        return r;
    };
    const tryb = el("button", "tk-chip", "Try it on the board"); tryb.type = "button"; tryb.disabled = DEMO || !onBoard();
    tryb.title = "Shows \"Sample name\" on the board in this look, no student names";
    tryb.onclick = () => readyP.then((st) => st.set("board/callout", Object.assign({ id: T.newId(), n: "Sample name", pool: ["Sample name", "Your class", "Called on", "Sample name"], at: Date.now() }, LOOK))).then(() => toast("Sent to the board.")).catch(() => toast("The board did not get it. Check the connection."));
    const acts = el("div", "tk-lookrow"); acts.append(again, tryb);
    d.append(stage, acts, grid, row("Size", [["reg", "Regular"], ["big", "Big"]], "sz"), row("Place", [["top", "Top"], ["mid", "Middle"]], "pos"));
    if (LOOK.lk === "spot") d.appendChild(el("p", "tk-hint", "Spotlight is always big, in the middle of the board, with the board dimmed behind the name."));
    // When they get it right (Nov 28): which celebration "Got it right!" throws on the board. Tap one to pick it and see it.
    const ch = el("p", "tk-lookh", "When they get it right"); ch.appendChild(el("small", null, " · tap one to see and hear it")); d.appendChild(ch);
    const cg = el("div", "tk-cegrid");
    CELEBRATIONS.forEach(([id, nm, line]) => {
        const b = el("button", "tk-ceb" + (LOOK.ce === id ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(LOOK.ce === id)); b.dataset.ce = id;
        const ic = el("span", "tk-cei"); ic.innerHTML = CE_ICON[id] || ""; b.append(ic, el("b", null, nm), el("small", null, line));
        b.onclick = () => { if (LOOK.ce !== id) setLook({ ce: id }, true); else previewCheer(stage, LOOK, sample[0], ceTone); };
        cg.appendChild(b);
    });
    d.appendChild(cg);
    if (cheerNext) { cheerNext = false; requestAnimationFrame(() => previewCheer(stage, LOOK, sample[0], ceTone)); }
    if (d.open && !cheerShown) requestAnimationFrame(play);
    cheerShown = false;
    return d;
}
const CE_SVG = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const CE_ICON = {
    confetti: CE_SVG('<path d="M4 20l5-13 8 8z"/><path d="M14 4l1 2M19 7l2-1M18 3l-1 2M20 11h2M11 3v2"/>'),
    fireworks: CE_SVG('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'),
    stars: CE_SVG('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
    balloons: CE_SVG('<path d="M12 3a6 6 0 0 0-6 6c0 4 4 7 6 8 2-1 6-4 6-8a6 6 0 0 0-6-6z"/><path d="M12 17l-1 2h2l-1-2M12 19c0 1-1 2 0 3"/>'),
    sparkles: CE_SVG('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
    glow: CE_SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    mix: CE_SVG('<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
};
let cheerNext = false, cheerShown = false;
/** Hear a celebration on this phone or Chromebook (js/sound.js, loaded on the first preview; the board plays it in class). */
let soundMod = null; const SOUND_V = 64;
function ceTone(name) { (soundMod || (soundMod = import("./sound.js?v=" + SOUND_V))).then((m) => m.preview(name)).catch(() => {}); }
/** Change the look; cheer: show the new celebration in the preview instead of a pick. */
function setLook(x, cheer) {
    if (cheer) { cheerNext = true; cheerShown = true; }
    LOOK = cleanLook(Object.assign({}, LOOK, x)); lookOpen = true;
    remember("look", JSON.stringify(LOOK));
    if (!DEMO) readyP.then((st) => st.set("settings/callout", Object.assign({ at: Date.now() }, LOOK))).catch(() => {});
    draw();
}
function toBoard(name, pool) {
    if (DEMO || !onBoard()) return;
    const shuffled = pool.slice().sort(() => Math.random() - 0.5).slice(0, 30);
    readyP.then((st) => st.set("board/callout", Object.assign({ id: T.newId(), n: name, pool: shuffled, at: Date.now() }, LOOK))).catch(() => toast("The board did not get the pick. Check the connection."));
}
function cheer(name) {
    if (DEMO || !onBoard()) return;
    readyP.then((st) => st.set("board/callout", Object.assign({ id: T.newId(), n: name, cheer: 1, at: Date.now() }, LOOK))).catch(() => toast("The board did not get it. Check the connection."));
}
function undoLastPick(n) {
    const last = evs().filter((e) => e.k === "pick" && e.n === n).pop();
    if (last) removeEv(last.id);
}
function roll(skipSame) {
    if (rolling) return;
    const list = names(), r = T.pickNext(list, evs(), Math.random, skipSame ? "" : S.pickName);
    if (!r) { toast("Nobody to pick: everyone is absent or out."); return; }
    const here = list.filter((n) => { const k = T.dayByKid(evs(), TAGS)[n]; return !(k && (k.abs || k.rr.out)); });
    toBoard(r.name, here);   // the board flips through names while this phone does
    const finish = () => { rolling = false; S.pickName = r.name; add(r.name, "pick"); draw(); };
    if (reduced()) return finish();
    rolling = true; const nm = $("pickName"), pool = list.slice(); let i = 0;
    const spin = setInterval(() => { if (nm) nm.textContent = pool[Math.floor(Math.random() * pool.length)]; if (++i > 9) { clearInterval(spin); finish(); } }, 60);
}

/* ---------- Today view: the period's feed ---------- */
function drawToday() {
    const host = $("view"); host.textContent = "";
    const e = evs(), by = T.dayByKid(e, TAGS), list = names();
    const cks = cardChecks();
    if (!e.length && !cks.length) return host.appendChild(empty("Nothing yet for " + S.period + " period today.", "Tap a student on the Class tab to add a positive, a needs-work note, a restroom trip or a note.", null));
    // counts by tag
    const counts = {}; e.forEach((x) => { if (T.signOf(TAGS, x.k)) counts[x.k] = (counts[x.k] || 0) + 1; });
    const tagBox = el("div", "tk-tagsum");
    TAGS.filter((t) => counts[t.k]).sort((a, b) => b.s - a.s || counts[b.k] - counts[a.k]).forEach((t) => {
        const d = el("div", "tk-ts " + (t.s > 0 ? "pos" : "neg")); d.appendChild(el("b", null, String(counts[t.k]))); d.appendChild(el("span", null, t.l)); tagBox.appendChild(d);
    });
    if (tagBox.childNodes.length) { host.appendChild(el("h2", "tk-h", "This period")); host.appendChild(tagBox); }
    // card checks saved from Card check
    if (cks.length) {
        host.appendChild(el("h2", "tk-h", "Card checks"));
        const box = el("div", "tk-list");
        cks.slice().reverse().forEach((c) => {
            const row = el("div", "tk-li tk-cc"), txt = el("div");
            txt.appendChild(el("b", null, time(c.at) + (c.key ? " · Answer " + c.key : " · No answer key")));
            const miss = c.key ? c.a.filter((x) => x[1] !== c.key) : [];
            if (miss.length) txt.appendChild(el("p", "tk-note", "Not right: " + miss.map((x) => x[0] + " (" + x[1] + ")").join(", ")));
            row.appendChild(txt);
            row.appendChild(el("span", null, c.key ? c.right + " of " + c.in + " right" : c.in + " of " + c.of + " in"));
            box.appendChild(row);
        });
        host.appendChild(box);
    }
    // passes out of class
    const rr = e.filter((x) => x.k === "rr");
    if (rr.length) {
        host.appendChild(el("h2", "tk-h", "Out of class today"));
        const box = el("div", "tk-list");
        rr.forEach((x) => { const row = el("div", "tk-li"); row.appendChild(el("b", null, x.n + " · " + T.placeOf(x))); row.appendChild(el("span", null, time(x.at) + (x.b ? " to " + time(x.b) + " · " + Math.max(1, Math.round((x.b - x.at) / 60000)) + " min" : " · out now"))); box.appendChild(row); });
        host.appendChild(box);
    }
    // nobody positive yet
    const noGood = list.filter((n) => !(by[n] && (by[n].good || by[n].abs)));
    if (noGood.length && noGood.length < list.length) {
        host.appendChild(el("h2", "tk-h", "No positive note yet"));
        const box = el("div", "tk-hand");
        noGood.forEach((n) => { const b = el("button", "tk-handb"); b.type = "button"; b.appendChild(el("span", null, n)); b.onclick = () => openSheet([n]); box.appendChild(b); });
        host.appendChild(box);
    }
    if (!e.length) return;
    host.appendChild(el("h2", "tk-h", "Everything, newest first"));
    host.appendChild(feed(e.slice().reverse(), true));
}
function feed(list, withName) {
    const box = el("div", "tk-list");
    list.forEach((x) => {
        const row = el("div", "tk-li"), s = T.signOf(TAGS, x.k);
        const left = el("div", "tk-lil");
        left.appendChild(el("span", "tk-pip " + (s > 0 ? "pos" : s < 0 ? "neg" : "plain")));
        const txt = el("div");
        txt.appendChild(el("b", null, (withName ? x.n + " · " : "") + (x.k === "note" ? "Note" : T.labelOf(TAGS, x.k, x)) + (x.k === "rr" && x.b ? " (" + Math.max(1, Math.round((x.b - x.at) / 60000)) + " min)" : x.k === "rr" ? " (out now)" : "")));
        if (x.t) txt.appendChild(el("p", "tk-note", x.t));
        left.appendChild(txt);
        row.appendChild(left);
        row.appendChild(el("span", "tk-time", time(x.at)));
        const del = el("button", "tk-x", "×"); del.type = "button"; del.title = "Remove"; del.setAttribute("aria-label", "Remove " + T.labelOf(TAGS, x.k) + " for " + x.n);
        del.onclick = () => { if (x.k === "abs") { const undo = setAbsent(x.n, false); toast("Removed.", undo); return; } removeEv(x.id); toast("Removed.", () => write(x.id, { x: null })); };
        row.appendChild(del);
        box.appendChild(row);
    });
    return box;
}

/* ---------- the student sheet (one student, or several) ---------- */
function openSheet(list) {
    S.sheetFor = list.slice(); S.sheetTab = "today";
    drawSheet();
    const d = $("sheet"); if (!d.open) d.showModal();
}
function closeSheet() { const d = $("sheet"); if (d.open) d.close(); S.sheetFor = null; }
function tagOne(n, t) {
    const id = add(n, t.k);
    toast((t.s > 0 ? "+ " : "− ") + t.l + " · " + n, () => removeEv(id));
}
function drawSheet() {
    const list = S.sheetFor; if (!list) return;
    const box = $("sheetBody"); box.textContent = "";
    const many = list.length > 1, n = list[0], by = T.dayByKid(evs(), TAGS), r = by[n] || { good: 0, work: 0, abs: false, rr: { out: null }, notes: [] };
    $("sheetTitle").textContent = many ? list.length + " students" : n;
    $("sheetSub").textContent = many ? list.join(", ") : (r.abs ? "Absent today" : r.good + " positive · " + r.work + " needs work today" + (r.rr.out ? " · out of the room" : ""));
    const prof = $("sheetProf"); prof.textContent = ""; prof.hidden = many;
    if (!many) {
        const kid = (PROFILES[perKey(S.period)] || {})[kidKey(n)];
        let line = "No games on their profile yet";
        if (kid) { try { const ps = profileSummary(kid); line = "Level " + ps.lv + " · " + ps.xp + " XP · " + ps.g + (ps.g === 1 ? " game" : " games"); } catch (e) { /* older profile */ } }
        prof.appendChild(el("span", null, line));
        const a = el("a", null, "Full profile"); a.href = "profiles.html?kid=" + encodeURIComponent(n) + "&per=" + encodeURIComponent(S.period) + (DEMO ? "&demo" : ""); prof.appendChild(a);
    }
    const tabs = $("sheetTabs"); tabs.hidden = many;
    [...tabs.children].forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.t === S.sheetTab)); b.onclick = () => { S.sheetTab = b.dataset.t; drawSheet(); }; });
    if (!many && S.sheetTab === "history") return drawHistory(box, n);

    const tagGrid = (sign, title) => {
        const tags = TAGS.filter((t) => t.s === sign && !t.off); if (!tags.length) return;
        box.appendChild(el("h3", "tk-sh " + (sign > 0 ? "pos" : "neg"), title));
        const g = el("div", "tk-tags");
        tags.forEach((t) => {
            const b = el("button", "tk-tag " + (sign > 0 ? "pos" : "neg")); b.type = "button";
            b.appendChild(el("span", null, t.l));
            const c = !many && r.tags && r.tags[t.k]; if (c) b.appendChild(el("small", null, "×" + c));
            b.onclick = () => {
                if (many) { const ids = list.map((x) => add(x, t.k)); toast((sign > 0 ? "+ " : "− ") + t.l + " for " + list.length + " students", () => ids.forEach(removeEv)); S.sel = null; }
                else tagOne(n, t);
                closeSheet(); draw();
            };
            g.appendChild(b);
        });
        box.appendChild(g);
    };

    if (!many) {
        const row = el("div", "tk-acts");
        const goOut = (w) => { const others = T.outNow(evs()); const id = add(n, "rr", w && w !== "Restroom" ? { w } : null); toast(n + " is out (" + (w || "Restroom") + ")" + (others.length ? ". " + others.map((o) => o.n).join(", ") + (others.length === 1 ? " is" : " are") + " out too." : "."), () => removeEv(id)); closeSheet(); draw(); };
        const rr = el("button", "tk-act" + (r.rr.out ? " live" : "")); rr.type = "button";
        rr.appendChild(el("b", null, r.rr.out ? "Back in class" : "Restroom"));
        rr.appendChild(el("small", null, r.rr.out ? T.placeOf(r.rr.out) + " · out " + T.clock(Date.now() - r.rr.out.at) : (r.rr.n ? r.rr.n + (r.rr.n === 1 ? " pass" : " passes") + " today" : "Tap when they leave")));
        rr.onclick = () => {
            if (r.rr.out) { const o = r.rr.out; write(o.id, { b: Date.now() }); toast(n + " is back (" + T.clock(Date.now() - o.at) + ").", () => write(o.id, { b: null })); closeSheet(); draw(); }
            else goOut("Restroom");
        };
        row.appendChild(rr);
        if (!r.rr.out) {
            const other = el("button", "tk-act"); other.type = "button";
            other.appendChild(el("b", null, "Other pass")); other.appendChild(el("small", null, "Nurse, office, water\u2026"));
            other.onclick = () => { places.hidden = !places.hidden; };
            row.appendChild(other);
        }
        const places = el("div", "tk-places"); places.hidden = true;
        T.PLACES.filter((w) => w !== "Restroom").forEach((w) => { const b = el("button", "tk-chip", w); b.type = "button"; b.onclick = () => goOut(w); places.appendChild(b); });
        const ab = el("button", "tk-act" + (r.abs ? " on" : "")); ab.type = "button";
        ab.appendChild(el("b", null, r.abs ? "Here after all" : "Absent")); ab.appendChild(el("small", null, r.abs ? "Takes off the absent mark" : "Skipped by every picker"));
        ab.onclick = () => {
            if (r.abs) { const undo = setAbsent(n, false); toast(n + " is here.", undo); }
            else { const undo = setAbsent(n, true); toast(n + " marked absent.", undo); }
            closeSheet(); draw();
        };
        row.appendChild(ab);
        box.appendChild(row); box.appendChild(places);
    }

    tagGrid(1, "Positive");
    tagGrid(-1, "Needs work");

    // quick note
    box.appendChild(el("h3", "tk-sh", many ? "Note for all " + list.length : "Quick note"));
    const f = el("form", "tk-noteform");
    const lab = el("label", "tk-vh", "Note"); lab.htmlFor = "noteIn";
    const ta = el("textarea"); ta.id = "noteIn"; ta.rows = 2; ta.maxLength = 400; ta.placeholder = "What happened? Keep it short and factual.";
    const save = el("button", "tk-primary", "Save note"); save.type = "submit";
    f.append(lab, ta, save);
    f.onsubmit = (ev) => {
        ev.preventDefault(); const t = ta.value.trim(); if (!t) { ta.focus(); return; }
        const ids = list.map((x) => add(x, "note", { t }));
        toast("Note saved" + (many ? " for " + list.length + " students." : "."), () => ids.forEach(removeEv));
        if (many) { S.sel = null; closeSheet(); } else { ta.value = ""; drawSheet(); }
        draw();
    };
    box.appendChild(f);

    if (!many) {
        const today = evs().filter((e) => e.n === n && e.k !== "pick").reverse();
        if (today.length) { box.appendChild(el("h3", "tk-sh", "Today")); box.appendChild(feed(today, false)); }
        const cc = CC.kidChecks(CARDS ? [Object.assign({ day: S.day }, CARDS)] : [], S.period, n);
        if (cc.asked) { box.appendChild(el("h3", "tk-sh", "Card check today")); box.appendChild(ccList(cc.list, false)); }
    }
}

/* Card check rows for one student: time, what they held up, and right or not when there was an answer key. */
function ccList(list, withDay) {
    const box = el("div", "tk-list");
    list.forEach((x) => {
        const row = el("div", "tk-li tk-cc"), state = !x.a ? "Card not read" : x.ok === true ? "Right" : x.ok === false ? "Not right (answer " + x.key + ")" : "No answer key";
        row.appendChild(el("b", null, (withDay ? dayLabel(x.day) + " · " : "") + time(x.at) + (x.a ? " · Held up " + x.a : "")));
        const s = el("span", x.ok === true ? "pos" : x.ok === false ? "neg" : null, state); row.appendChild(s);
        box.appendChild(row);
    });
    return box;
}

/* ---------- history for one student ---------- */
const HIST = new Map();   // day -> doc (null when none), loaded once per page visit
async function loadHistory(days) {
    const want = [];
    for (let i = 0; i < days; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = T.localIso(d); if (k !== S.day && !HIST.has(k)) want.push(k); }
    const st = await readyP;
    await Promise.all(want.map((k) => st.get("track/" + k).then((d) => HIST.set(k, d && d.ev ? Object.assign({ day: k }, d) : null)).catch(() => HIST.set(k, null))));
    await Promise.all(want.map((k) => st.get("cards/" + k).then((d) => CARDHIST.set(k, d && d.q ? Object.assign({ day: k }, d) : null)).catch(() => CARDHIST.set(k, null))));
    return [...HIST.values()].filter(Boolean).concat(DOC ? [Object.assign({ day: S.day }, DOC)] : []);
}
const CARDHIST = new Map();   // day -> saved card checks (null when none), loaded with HIST
const cardHistory = () => [...CARDHIST.values()].filter(Boolean).concat(CARDS ? [Object.assign({ day: S.day }, CARDS)] : []);
async function drawHistory(box, n) {
    box.appendChild(el("p", "tk-hint", "Loading the last 30 days…"));
    const docs = await loadHistory(42);
    if (S.sheetTab !== "history" || !S.sheetFor || S.sheetFor[0] !== n) return;
    box.textContent = "";
    const h = T.kidHistory(docs, S.period, n, TAGS), cc = CC.kidChecks(cardHistory(), S.period, n);
    if (!h.days.length && !cc.asked) { box.appendChild(empty("Nothing saved yet for " + n + ".", "Taps and notes from the last six weeks show here.", null)); return; }
    const stats = el("div", "tk-hstats");
    const st = (v, l, c) => { const d = el("div", "tk-stat " + c); d.appendChild(el("b", null, String(v))); d.appendChild(el("small", null, l)); stats.appendChild(d); };
    st(h.good, "positive", "pos"); st(h.work, "needs work", "neg"); st(h.rr, h.rr === 1 ? "pass out" : "passes out", "plain"); st(h.absent, "absent", "plain");
    box.appendChild(stats);
    box.appendChild(el("p", "tk-hint", "Last six weeks in " + S.period + " period" + (h.rr ? ". Out of class: " + T.hm(h.rrMins) + " in all, about " + Math.round(h.rrMins / h.rr) + " min a pass. Totals by week, month, nine weeks and year are on their Full profile." : ".")));
    // day bars: positive up, needs work down
    const days = h.days.slice(0, 15).reverse(), max = Math.max(1, ...days.map((d) => Math.max(d.good, d.work)));
    const chart = el("div", "tk-chart"); chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", "Day by day: " + days.map((d) => dayLabel(d.day) + " " + d.good + " positive, " + d.work + " needs work").join("; "));
    days.forEach((d) => {
        const col = el("div", "tk-col" + (d.abs ? " abs" : ""));
        const up = el("span", "tk-up"); up.style.height = (d.good / max * 100) + "%";
        const dn = el("span", "tk-dn"); dn.style.height = (d.work / max * 100) + "%";
        const top = el("div", "tk-half tk-hu"), bot = el("div", "tk-half tk-hd"); top.appendChild(up); bot.appendChild(dn);
        col.append(top, bot, el("small", null, new Date(d.day + "T12:00").toLocaleDateString([], { weekday: "narrow" })));
        col.title = dayLabel(d.day) + ": " + d.good + " positive, " + d.work + " needs work" + (d.abs ? ", absent" : "");
        chart.appendChild(col);
    });
    box.appendChild(chart);
    // by tag
    const tagRows = TAGS.filter((t) => h.tags[t.k]).sort((a, b) => b.s - a.s || h.tags[b.k] - h.tags[a.k]);
    if (tagRows.length) {
        box.appendChild(el("h3", "tk-sh", "By tag"));
        const top = Math.max(...tagRows.map((t) => h.tags[t.k]));
        const list = el("div", "tk-bars");
        tagRows.forEach((t) => { const r = el("div", "tk-barrow"); r.appendChild(el("span", null, t.l)); const bar = el("i", t.s > 0 ? "pos" : "neg"); bar.style.width = (h.tags[t.k] / top * 100) + "%"; const w = el("span", "tk-barw"); w.appendChild(bar); r.appendChild(w); r.appendChild(el("b", null, String(h.tags[t.k]))); list.appendChild(r); });
        box.appendChild(list);
    }
    if (cc.asked) {
        box.appendChild(el("h3", "tk-sh", "Card checks"));
        box.appendChild(el("p", "tk-hint", "Card read " + cc.answered + " of " + cc.asked + " times" + (cc.keyed ? ". Right " + cc.right + " of " + cc.keyed + " with an answer key (" + Math.round(100 * cc.right / cc.keyed) + "%)." : ".")));
        box.appendChild(ccList(cc.list.slice(0, 8), true));
    }
    if (h.notes.length) {
        box.appendChild(el("h3", "tk-sh", "Notes"));
        const list = el("div", "tk-list");
        h.notes.forEach((x) => { const r = el("div", "tk-li"); const t = el("div"); t.appendChild(el("b", null, dayLabel(x.day))); t.appendChild(el("p", "tk-note", x.t)); r.appendChild(t); list.appendChild(r); });
        box.appendChild(list);
    }
    const copy = el("button", "tk-chip", "Copy a summary"); copy.type = "button";
    copy.onclick = () => {
        const lines = [n + " · " + S.period + " period · last six weeks", h.good + " positive, " + h.work + " needs work, " + h.rr + " passes out of class (" + T.hm(h.rrMins) + "), " + h.absent + " absent"]
            .concat(tagRows.map((t) => t.l + ": " + h.tags[t.k]))
            .concat(cc.keyed ? ["Card checks: right " + cc.right + " of " + cc.keyed + " (" + Math.round(100 * cc.right / cc.keyed) + "%)"] : [])
            .concat(h.notes.map((x) => dayLabel(x.day) + ": " + x.t));
        navigator.clipboard.writeText(lines.join("\n")).then(() => toast("Summary copied. Paste it into an email or a parent note."), () => toast("Could not copy on this device."));
    };
    box.appendChild(copy);
}

/* ---------- tags editor ---------- */
function openTags() {
    const d = $("tagsDlg"), box = $("tagsBody"); let draft = TAGS.map((t) => Object.assign({}, t));
    const drawEd = () => {
        box.textContent = "";
        [[1, "Positive"], [-1, "Needs work"]].forEach(([s, title]) => {
            box.appendChild(el("h3", "tk-sh " + (s > 0 ? "pos" : "neg"), title));
            draft.filter((t) => t.s === s).forEach((t) => {
                const row = el("div", "tk-edrow");
                const inp = el("input"); inp.value = t.l; inp.maxLength = 32; inp.setAttribute("aria-label", title + " tag name");
                inp.oninput = () => { t.l = inp.value; };
                const off = el("button", "tk-chip" + (t.off ? "" : " on"), t.off ? "Hidden" : "Shown"); off.type = "button";
                off.title = "Hidden tags keep their history but leave the buttons";
                off.onclick = () => { if (t.off) delete t.off; else t.off = 1; drawEd(); };
                const del = el("button", "tk-x", "×"); del.type = "button"; del.setAttribute("aria-label", "Remove " + t.l);
                del.onclick = () => { draft = draft.filter((x) => x !== t); drawEd(); };
                row.append(inp, off, del); box.appendChild(row);
            });
            if (draft.filter((t) => t.s === s).length < T.MAX_TAGS) {
                const addB = el("button", "tk-chip", "+ Add a " + title.toLowerCase() + " tag"); addB.type = "button";
                addB.onclick = () => { draft.push({ k: T.keyFor("new " + (s > 0 ? "good" : "work"), draft), l: "", s }); drawEd(); setTimeout(() => { const ins = [...box.querySelectorAll("input")].filter((i) => !i.value); if (ins.length) ins[ins.length - 1].focus(); }, 0); };
                box.appendChild(addB);
            }
        });
        const reset = el("button", "tk-chip", "Back to the starting tags"); reset.type = "button";
        reset.onclick = () => { draft = T.DEFAULT_TAGS.map((t) => Object.assign({}, t)); drawEd(); };
        box.appendChild(reset);
    };
    drawEd();
    $("tagsSave").onclick = async () => {
        const clean = draft.map((t) => ({ k: t.k, l: String(t.l || "").trim(), s: t.s, ...(t.off ? { off: 1 } : {}) })).filter((t) => t.l);
        // keep removed tags as hidden, so old taps still show their name
        TAGS.forEach((t) => { if (!clean.some((x) => x.k === t.k)) clean.push(Object.assign({}, t, { off: 1 })); });
        TAGS = T.cleanTags({ tags: clean }); d.close(); draw();
        try { await (await readyP).set("settings/track", { tags: TAGS, at: Date.now() }); toast("Tags saved."); } catch (e) { toast("Tags did not save (" + ((e && e.code) || "connection") + ")."); }
    };
    d.showModal();
}

/* ---------- drawing ---------- */
function watchProfiles() {
    if (!store || !S.period) return;
    const k = perKey(S.period); if (DEMO || profWatch[k]) return; profWatch[k] = 1;
    store.watch("profiles/" + k, (snap) => { if (snap.pending) return; PROFILES[k] = (snap.exists && snap.data && snap.data.kids) || {}; }, () => {});
}
function draw() {
    watchProfiles();
    drawPeriods(); drawSummary();
    [...$("views").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === S.view)));
    if (S.view !== "class") $("selBar").hidden = true;
    if (S.view === "pick") drawPick(); else if (S.view === "today") drawToday(); else drawClass();
    if (S.sheetFor && $("sheet").open && S.sheetTab === "today") drawSheet();
}
function watchDay() {
    if (unsubAtt) unsubAtt();
    const day = S.day;
    unsubAtt = store.watch("attendance/" + day, (snap) => {   // the Remote's "Who's out": one list for both
        if (snap.pending || (snap.fromCache && !snap.exists && ATT)) return;
        ATT = A.cleanDoc(snap.exists ? snap.data : null, day);
        quickSave(); if (!rolling) draw();
    }, () => {});
    if (unsubCards) unsubCards();
    unsubCards = store.watch("cards/" + day, (snap) => {   // Card check's saved questions (read only here)
        if (snap.pending) return;
        CARDS = snap.exists && snap.data && snap.data.q ? snap.data : null;
        if (!rolling) draw();
    }, () => {});
    if (unsubDay) unsubDay();
    unsubDay = store.watch("track/" + S.day, (snap) => {
        if (snap.pending) return;
        if (snap.fromCache && !snap.exists && DOC) return;   // an empty saved copy: keep today's taps from the quick copy until the server answers
        DOC = snap.exists ? snap.data : { day: S.day, ev: {} };
        quickSave();
        if (!DEMO) status(snap.fromCache ? "Offline: taps save when back" : "Live", snap.fromCache ? "wait" : "ok");
        if (!rolling) draw();
    }, (e) => status("Could not load today (" + ((e && e.code) || "error") + ")", "bad"));
}

async function start() {
    // Nov 22: the page used to load the store, then the school's period list (data/weeks.js, with every week's lessons),
    // then sign-in, one after another, before drawing anything. Now: draw this phone's last copy at once, load the store
    // and the period list side by side, and never wait on the period list.
    const q = DEMO ? null : quickLoad();
    if (q) {
        ROSTER = q.roster; fromQuick = true;
        if (Array.isArray(q.periods)) PERIODS = q.periods;
        if (Array.isArray(q.tags)) TAGS = T.cleanTags({ tags: q.tags });
        if (q.day === S.day && q.doc && typeof q.doc === "object") DOC = q.doc;
        if (q.day === S.day && q.att && typeof q.att === "object") ATT = A.cleanDoc(q.att, S.day);
        status("Syncing…", "wait");
    }
    const storeP = DEMO ? Promise.resolve(demoStore()) : realStore();
    if (DEMO) PERIODS = ["1st", "2nd", "4th", "5th", "6th"].map((p) => [p, ""]);
    else import("../data/weeks.js?v=64").then((m) => { if (Array.isArray(m.PERIODS) && m.PERIODS.length) { PERIODS = m.PERIODS; choosePeriod(); draw(); quickSave(); } }, () => {});
    choosePeriod();
    [...$("views").children].forEach((b) => { b.onclick = () => { S.view = b.dataset.v; remember("view", S.view); if (S.view !== "class") S.sel = null; draw(); window.scrollTo({ top: 0 }); }; });
    $("sheetClose").onclick = closeSheet;
    $("sheet").addEventListener("click", (e) => { if (e.target === $("sheet")) closeSheet(); });   // tap outside the card
    $("sheet").addEventListener("close", () => { S.sheetFor = null; });
    $("selGo").onclick = () => { if (S.sel && S.sel.size) openSheet([...S.sel]); };
    $("tagsBtn").onclick = openTags;
    $("tagsClose").onclick = () => $("tagsDlg").close();
    setTimeout(() => { if (!rosterIn) { slow = true; draw(); } }, 6000);
    draw();

    const st = await storeP;
    const user = await st.ready();
    if (!user) { location.replace("login.html"); return; }
    if (q && q.uid !== user.uid) { ROSTER = {}; PERIODS = []; DOC = null; ATT = null; TAGS = T.cleanTags(null); fromQuick = false; S.period = ""; }
    store = st; quickUid = user.uid; readyNow(st);
    $("who").textContent = DEMO ? "Sample names, nothing is saved" : "Only you see this";
    if (DEMO) status("Sample class", "ok");
    const want = WANT;
    store.watch("rosters/all", (snap) => {
        if (snap.fromCache && !snap.exists) return;   // an empty saved copy is not "no class lists": wait for the server
        const ps = (snap.exists && snap.data && snap.data.periods) || {}; ROSTER = {};
        Object.keys(ps).forEach((k) => { if (Array.isArray(ps[k])) ROSTER[k] = ps[k].map((n) => String(n).slice(0, 60)).filter(Boolean); });
        rosterIn = true; choosePeriod();
        draw(); quickSave();
    }, () => {});
    store.watch("settings/callout", (snap) => { if (snap.pending || !snap.exists) return; const L = cleanLook(snap.data); if (JSON.stringify(L) !== JSON.stringify(LOOK)) { LOOK = L; remember("look", JSON.stringify(L)); if (S.view === "pick") draw(); } }, () => {});
    store.watch("settings/track", (snap) => { if (snap.pending || (snap.fromCache && !snap.exists)) return; TAGS = T.cleanTags(snap.exists ? snap.data : null); draw(); quickSave(); }, () => {});
    if (!DEMO) store.watch("board/state", (snap) => {   // follow the board's period when it changes (never claim a period on our own)
        const p = snap.exists && snap.data && snap.data.period;
        if (typeof p !== "string" || p === boardPeriod || !periodList().some((x) => x[0] === p)) return;
        const first = !boardPeriod; boardPeriod = p;
        if (!first || !want) { if (S.period !== p) { S.period = p; S.pickName = ""; S.sel = null; remember("period", p); toast("Switched to " + p + " period, like the board."); } }
        draw();
    }, () => {});
    watchDay();
    // a new day (the page left open overnight), and the live restroom clocks
    setInterval(() => {
        if (T.localIso() !== S.day) { S.day = T.localIso(); DOC = null; ATT = null; CARDS = null; S.pickName = ""; watchDay(); }
        document.querySelectorAll(".tk-out, .tk-rrb.live").forEach((b) => { const c = b.querySelector(".tk-outclock"); if (c) c.textContent = T.clock(Date.now() - +b.dataset.at); });
    }, 1000);
    draw();
    // a link from a student's profile opens that student
    const kidQ = Q.get("kid");
    if (kidQ) { let tries = 0; const t = setInterval(() => { if (names().includes(kidQ)) { clearInterval(t); openSheet([kidQ]); } else if (++tries > 40) clearInterval(t); }, 150); }
}
start();

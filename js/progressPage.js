/* ==========================================
   Anchor Board — Student Progress page (progress.html).
   Loads the teacher's own documents, builds the record with js/progress.js and draws one view at a time:
   Today, Class, Students, Readiness, Questions. It writes only when the teacher taps Approve on a student's
   "Work on next" card (ACAP readiness, js/readiness.js + js/acapAssign.js): that saves one Practice assignment;
   and when the teacher loads last spring's ACAP file on Test readiness (js/acapPrior.js): that saves acap/2026; the Magma screener file (js/screeners.js) saves acap/screeners.
   Dec 9: Card check answers that the teacher saved to Class Tracker (cards/{day}) show on Today and on each student's
   sheet, kept apart from scores like the class tally: they never change a score, group or target.
   Dec 14 (preview): the Paths tab shows each student's next practice steps (js/pathCore.js). It assigns nothing and saves
   nothing to the account: Pin, Skip and Pause are kept on this device only while it is a preview.
   ?demo fills a this-tab store with made-up students (js/progressDemo.js) and saves nothing.
========================================== */
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";
import { buildProgress, distribution, standardOverTime, needGroups, missedOn, heatmap, engagement, fidelity, studentSummary, stdIn, BAND_WORD } from "./progress.js?v=7";
import { lineChart, sparkline, bandBar, meter } from "./charts.js?v=1";
import { STANDARDS } from "../data/standards.js?v=68";
import * as R from "./readiness.js?v=1";
import { MY_CLASSES, IS_CALERA } from "./myStandards.js?v=3";
import * as AA from "./acapAssign.js?v=30";
import * as K from "./checks.js?v=22";
import * as FB from "./foundBank.js?v=2";
import * as FT from "./foundational.js?v=2";
import * as AF from "./acapFormats.js?v=5";
import { catchUp } from "./asgSync.js?v=38";
import { matchRoster } from "./progress.js?v=7";
import { perKey } from "./profileCore.js?v=2";
import { shortNames, mathText } from "./vaultCore.js?v=80";
import { withFigures, stripFigures } from "./figures.js?v=4";   // Dec 6: a graph in a question or an answer is drawn, not shown as [[graph …]]
const fig = (t) => { const s = el("span", "pgFig"); s.append(withFigures(t, mathText)); return s; };
const plainQ = (t) => { const p = stripFigures(t); return p === String(t || "").trim() ? p : (p ? p + " (with a picture)" : "(a picture)"); };
import { cleanItem as C_clean } from "./assignCore.js?v=53";
import * as AP from "./acapPrior.js?v=2";
import * as SC from "./screeners.js?v=2";
import * as CC from "./cardCore.js?v=3";
import { climbOf, climbClassView, climbKidView } from "./climbView.js?v=6";   // Dec 22: The Climb's practice by standard, kept apart from scores
import * as PC from "./pathCore.js?v=2";   // Dec 14: practice paths (the board, teacher only)
import * as PS from "./pathSend.js?v=4";   // Dec 16 preview: steps that reach the Student hub (off until the teacher turns it on)
import { needsOf, floorOf, floorName, inClass } from "./timelineLinks.js?v=2";   // Dec 9: Card check answers saved to Class Tracker (cards/{day}), kept apart from scores

const DEMO_PERIODS = [["1st", "8th"], ["2nd", "8th"], ["4th", "8th"], ["5th", "7th"], ["6th", "8th-acc"]];
const MARK = { teaching: "Teaching", taught: "Taught", reteach: "Reteach" };
const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const pct = (v) => (v == null ? "–" : Math.round(v * 100) + "%");
const fmtDay = (d) => { if (!d) return "–"; const t = new Date(d + "T12:00:00"); return isNaN(t) ? d : t.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); };
const short = (t, n = 80) => (t && t.length > n ? t.slice(0, n - 1).trim() + "…" : t || "");
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-progress-" + k); localStorage.setItem("anchorboard-progress-" + k, v); } catch (e) { return null; } return null; };

export async function mountProgress() {
    const demo = new URLSearchParams(location.search).has("demo");
    const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=63");
    // This teacher's periods and the class each one is (Mr. Steers' five, or a new teacher's own from Setup).
    const PER = demo ? DEMO_PERIODS : (await import("../data/weeks.js?v=64")).PERIODS;
    const CLS = Object.fromEntries(PER), PERIODS = PER.map(([p, c]) => [p, (STANDARDS[c] && STANDARDS[c].label) || c]);
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };

    const S = { period: [sharedPeriod(""), remember("period")].find((p) => p && PERIODS.some((x) => x[0] === p)) || "1st", view: remember("view") || "today", game: "", sort: "need", std: "" };
    if (!CLS[S.period]) S.period = PER[0][0];
    const D = { rosters: {}, marks: {}, index: null, imports: new Map(), results: [], pindex: null, details: new Map(), tally: new Map(), prof: new Map(), asg: [], bank: null, flu: [], found: new Map(), sets: [], acap: undefined, cards: new Map(), floors: null, pdoc: new Map(), asgReady: false };

    // ---------- controls ----------
    PERIODS.forEach(([k, label]) => { const b = el("button", null, k + " period"); b.type = "button"; b.dataset.k = k; b.title = label; b.onclick = () => { S.period = k; S.game = ""; S.std = ""; remember("period", k); saveSharedPeriod(k); draw(); }; $("periodTabs").appendChild(b); });
    $("cut").value = remember("cut") || "0.7";
    $("cut").onchange = () => { remember("cut", $("cut").value); draw(); };
    [...$("views").children].forEach((b) => { b.onclick = () => { S.view = b.dataset.v; remember("view", S.view); draw(); }; });

    const user = await store.ready();
    if (!user) { location.replace("login.html"); return; }
    if (demo) { const { seedDemo } = await import("./progressDemo.js?v=5"); await seedDemo(store); }
    $("who").textContent = demo ? "Sample students, nothing is saved" : "For teachers";

    // ---------- loading (each document once; the page reads, never writes) ----------
    let drawT = 0; const soon = () => { clearTimeout(drawT); drawT = setTimeout(draw, 60); if (typeof soonSync === "function") soonSync(); };
    const once = (path, fn) => { let done = false, un = null; un = store.watch(path, (s) => { if (done || s.pending) return; done = true; fn(s.exists ? s.data : null); if (un) setTimeout(un, 0); }, () => { if (!done) { done = true; fn(null); } }); };
    store.watch("rosters/all", (s) => { if (s.pending) return; D.rosters = (s.exists && s.data && s.data.periods) || {}; if (!s.fromCache) D.rosIn = true; soon(); setTimeout(catchSoon, 0); }, () => {});
    store.watch("standards/progress", (s) => { if (s.pending) return; D.marks = (s.exists && s.data) || {}; soon(); }, () => {});
    store.watch("games/results", (s) => { if (s.pending) return; D.results = ((s.exists && s.data && s.data.list) || []).filter((r) => r && r.id); soon(); }, () => {});
    store.watch("data/index", (s) => {
        if (s.pending) return; D.index = (s.exists && s.data && s.data.imports) || [];
        D.index.forEach((m) => { if (!D.imports.has(m.id)) { D.imports.set(m.id, null); once("data/i_" + m.id, (d) => { D.imports.set(m.id, d && d.rows ? d : false); soon(); }); } });
        status(demo ? "Sample data" : "Live", "ok"); soon();
    }, (e) => status("Could not load Class Data (" + ((e && e.code) || "error") + ")", "bad"));
    store.watch("progress/index", (s) => {
        if (s.pending) return; D.pindex = (s.exists && s.data && s.data.games) || [];
        D.pindex.slice(-400).forEach((m) => { if (!D.details.has(m.id)) { D.details.set(m.id, null); once("progress/g_" + m.id, (d) => { D.details.set(m.id, d || false); soon(); }); } });
        soon();
    }, () => { D.pindex = []; soon(); });
    // ACAP readiness: game profiles (cracked locks) per period, and the Assignments list (one extra credit a week).
    store.watch("flu/index", (s) => { if (s.pending) return; D.flu = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id); soon(); }, () => {});
    store.watch("games/index", (s) => { if (s.pending) return; D.sets = ((s.exists && s.data && s.data.sets) || []).filter((x) => x && x.id); soon(); }, () => {});
    store.watch("asg/index", (s) => { if (s.pending) return; D.asg = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id); D.asgReady = true; if (!s.fromCache) D.asgIn = true; soon(); setTimeout(catchSoon, 0); }, () => {});
    // Last spring's ACAP scores from the school system (teacher-only; loaded from a file on the Test readiness tab).
    store.watch("acap/screeners", (s) => { if (s.pending) return; D.scr = s.exists ? s.data : null; soon(); }, () => { D.scr = null; soon(); });
    store.watch("acap/2026", (s) => { if (s.pending) return; D.acap = s.exists ? s.data : null; soon(); }, () => { D.acap = null; soon(); });
    // The teacher's own floor skills per standard (Standards Timeline), read only, for the Paths tab's step back.
    store.watch("standards/floors", (s) => { if (s.pending) return; D.floors = (s.exists && s.data) || null; soon(); }, () => {});
    // Foundational track placements (Eddie places students by hand), one document per period.
    const watchFound = (per) => { if (D.found.has(per)) return; D.found.set(per, null); store.watch("found/" + perKey(per), (s) => { if (s.pending) return; D.found.set(per, s.exists ? s.data : false); soon(); }, () => D.found.set(per, false)); };
    const watchProf = (per) => { if (D.prof.has(per)) return; D.prof.set(per, null); store.watch("profiles/" + perKey(per), (s) => { if (s.pending) return; D.prof.set(per, s.exists ? s.data : false); soon(); }, () => D.prof.set(per, false)); };
    const rooms = demo ? memRooms() : store.rooms;
    // Assignment results (checks, Work on next, foundational practice) reach Readiness without opening the Assignments page:
    // once the class lists and the assignments list are in, copy any open assignment whose attempts changed.
    let caught = false;
    const catchSoon = () => {
        if (caught || demo || !D.asgIn || !D.rosIn) return; caught = true;
        // From the server, not this device's saved copy (which can be behind): wait for a server answer, up to 6 seconds.
        const fresh = (listen, isServer) => new Promise((res) => { let un = null, done = false, last; /* undefined: no answer yet (null: no such document) */ const end = (v) => { if (done) return; done = true; res(v); if (un) setTimeout(un, 0); };
            un = listen((v, server) => { last = v; if (server) end(v); }, () => end(last)); setTimeout(() => end(last), 6000); });
        const get = (path) => fresh((ok, bad) => store.watch(path, (sn) => { if (!sn.pending) ok(sn.exists ? sn.data : null, !sn.fromCache); }, bad));
        // A collection has no "from the server" flag here: take the attempts once they stop changing (or after 6 seconds).
        const entriesOf = (code) => new Promise((res) => { let un = null, done = false, last = [], t = 0; const end = () => { if (done) return; done = true; res(last); if (un) setTimeout(un, 0); };
            un = rooms.watchAll("asg/" + code + "/p", (list) => { last = list; clearTimeout(t); t = setTimeout(end, list.length ? 1200 : 4000); }, end); setTimeout(end, 6000); });
        catchUp({ save: (p, x) => store.save(p, x), get }, D.asg, D.rosters, entriesOf).then((n) => { if (n) status("Live · " + n + (n === 1 ? " assignment's" : " assignments'") + " new results added", "ok"); }).catch(() => {});
    };
    const bank = () => (D.bank ? Promise.resolve(D.bank) : import("./stdBank.js?v=9").then((m) => m.loadStdBank()).then((b) => (D.bank = b)));
    // The class tally for the last 45 days (one document per day).
    for (let i = 0; i < 45; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); once("tally/" + k, (t) => { if (t && t.periods) { D.tally.set(k, t); soon(); } }); }
    // Card check answers saved to Class Tracker (Dec 9), one document per day at cards/{day}, last 45 days.
    for (let i = 0; i < 45; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); once("cards/" + k, (t) => { if (t && t.q) { D.cards.set(k, Object.assign({ day: k }, t)); soon(); } }); }
    // The Class Tracker (Nov 21) keeps the same behaviour line, one document per day at track/{day}.
    import("./trackCore.js?v=2").then((TC) => once("settings/track", (st) => { const tags = TC.cleanTags(st); for (let i = 0; i < 45; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = TC.localIso(d); once("track/" + k, (t) => { if (t && t.ev) { D.tally.set("t:" + k, TC.toTally(Object.assign({ day: k }, t), tags)); soon(); } }); } })).catch(() => {});

    // ---------- the model for the period on screen ----------
    function model(per = S.period) {
        const cls = CLS[per], C = STANDARDS[cls] || { standards: [], units: [] }, codes = new Set(C.standards.map((s) => s.code));
        const imports = [...D.imports.values()].filter(Boolean), vrIds = new Set(imports.filter((i) => i.source === "Vault Raid" || i.source === "Assignment").map((i) => String(i.id).replace(/^vr/, "")));
        const details = [...D.details.values()].filter((g) => g && !g.removed).map((g) => Object.assign({}, g, { vr: vrIds.has(g.id), qs: (g.qs || []).map((q) => Object.assign({}, q, { std: stdIn(q.c, codes) })) }));
        const cut = +$("cut").value;
        const P = buildProgress({ roster: (D.rosters[per] || []).map((n) => String(n).slice(0, 60)), codes, imports, results: D.results, details, tally: [...D.tally.values()], period: per, cut });
        const order = []; C.units.forEach((u) => u.standards.forEach((x) => { if (!order.includes(x.code)) order.push(x.code); })); C.standards.forEach((s) => { if (!order.includes(s.code)) order.push(s.code); });
        const std = (code) => C.standards.find((s) => s.code === code) || null;
        watchProf(per); watchFound(per);
        const roster = (D.rosters[per] || []).map((n) => String(n).slice(0, 60));
        let RD = null;   // readiness, worked out the first time a view asks for it
        const ready = () => {
            if (RD) return RD;
            const nameOf = (s) => { const i = matchRoster(s, roster); return i >= 0 ? roster[i] : ""; };
            const trail = R.answerTrail(P.details, nameOf), prof = D.prof.get(per) || null;
            RD = new Map(P.students.filter((r) => r.onRoster).map((r) => [r.s, R.readinessOf(cls, C.standards, r, trail.get(r.s), R.kidOf(prof, r.s))]));
            const fdoc = D.found.get(per) || null;   // the foundational ladder for students placed on it
            P.students.filter((r) => r.onRoster).forEach((r) => { const x = RD.get(r.s); if (x) x.ladder = FT.ladderOf(FT.placementOf(fdoc, r.s), r, trail.get(r.s)); });
            return RD;
        };
        return { per, P, cut, cls, C, order, std, ready, climb: () => climbOf(D.prof.get(per) || null, roster), bp: hasBlueprint(cls) ? R.blueprintFor(cls) : null, mark: (code) => ((D.marks[cls] || {})[code] || {}).s || "" };
    }

    function draw() {
        [...$("periodTabs").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === S.period)));
        [...$("views").children].forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.v === S.view)); b.setAttribute("aria-selected", String(b.dataset.v === S.view)); });
        const out = $("out");
        if (D.index == null || D.pindex == null || [...D.imports.values()].some((x) => x === null)) { out.replaceChildren(skeleton()); return; }
        const M = model(), withData = M.P.students.filter((r) => r.sets.length || r.stds.length || r.effort.games || r.games.played);   // stds: bellringers alone are data too (Dec 22)
        out.replaceChildren();
        const oldOrder = document.getElementById("pgOrderF"); if (oldOrder) oldOrder.remove();   // Dec 5 audit: Order lives in the settings row only on Students
        if (!(D.rosters[S.period] || []).length) out.appendChild(empty("No class list for " + S.period + " period yet.", "Progress joins every score to a roster name. Add the class on the Rosters page first.", "Open Rosters", "rosters.html"));
        else if (!withData.length) out.appendChild(empty("No results for " + S.period + " period yet.", "Bring in a quiz, exit ticket or app report on Class Data, or play Vault Raid with “Save results to Class Data” on. Progress builds from there.", "Open Class Data", "data.html"));
        else ({ today, class: classView, students, ready: readiness, paths, questions }[S.view] || today)(out, M);
    }
    function skeleton() { const s = el("div", "pgSkel"); s.setAttribute("aria-hidden", "true"); s.append(el("i"), el("i"), el("i")); return s; }   // hoisted: a period or view tap during sign-in draws before this line runs
    function empty(h, p, label, href) { const box = el("div", "pgEmpty"); box.append(el("h2", null, h), el("p", null, p)); const a = el("a", "btn go", label); a.href = href; box.appendChild(a); return box; }
    const stdLine = (M, code) => { if (FB.isFoundational(code)) return "Foundational: " + FB.nameOf(code); const s = M.std(code) || anyStd(code); return s ? s.text : ""; };   // Dec 5: the full standard, not cut mid-phrase
    const anyStd = (code) => Object.values(STANDARDS).flatMap((c) => c.standards || []).find((s) => s.code === code);   // Dec 22: bellringers often go back a grade ("7.9" in an 8th grade class)
    const chip = (text, cls) => el("span", "pgChip " + (cls || ""), text);
    const nameBtn = (M, s) => { const b = el("button", "pgName", s); b.type = "button"; b.onclick = () => openKid(M, s); return b; };

    // ---------- Today: who needs help, on what, what to do ----------
    function today(out, M) {
        const { P, cut } = M, roster = P.students.filter((r) => r.onRoster), eng = engagement(P.students).filter((x) => x.idle);
        const fid = fidelity(P.details.filter((g) => g.period === S.period), P.students), wk = fid.weeks[fid.weeks.length - 1];
        const tiles = el("div", "pgTiles");
        const tile = (n, label, sub) => { const t = el("div", "pgTile"); t.append(el("b", null, n), el("span", null, label)); if (sub) t.appendChild(el("small", null, sub)); tiles.appendChild(t); };
        tile(String(P.students.filter((r) => r.weak.length).length), "need help on a standard", "below " + pct(cut) + " on their latest scores");
        tile(String(P.students.filter((r) => r.excelling).length), "ready for a stretch", "well above " + pct(cut) + " everywhere");
        tile(String(eng.length), "showing up, not solving", "seen lately, nothing right for a week");
        tile(wk ? String(wk.per) : "–", "questions tried per student", wk ? "week of " + fmtDay(wk.wk) + " in Vault Raid" : "no Vault Raid effort saved yet");
        out.appendChild(tiles);

        out.appendChild(el("h2", null, "Who needs help today"));
        const groups = needGroups(P.students, cut, { missedOn: missedOn(P.details) });
        if (!groups.length) { out.appendChild(el("p", "sub", "Nobody is below " + pct(cut) + " on a standard with a score. Tag your Class Data sets with a standard (or build Vault Raid sets from the standards bank) so progress can name the standard.")); }
        const grid = el("div", "pgGroups");
        groups.forEach((g, gi) => {
            const card = el("section", "pgGroup g-" + g.kind), head = el("div", "pgGHead");
            if (g.kind === "need") {
                head.append(el("span", "pgGNum", "Group " + (gi + 1)), el("h3", null, g.code));
                const m = M.mark(g.code); if (m) head.appendChild(chip(MARK[m] || m, "m-" + m));
                card.append(head, el("p", "pgGText", stdLine(M, g.code)));
                card.appendChild(el("p", "pgProfile", g.who.length + (g.who.length === 1 ? " student" : " students") + ", averaging " + pct(g.avg) + " on " + g.code + ". This is the lowest standard for each of them."));
                const step = el("div", "pgNext"); step.appendChild(el("b", null, "Next step"));
                step.appendChild(el("p", null, "Pull them for 10 minutes. Reteach " + g.code + " with one worked example, then have them do one on their own while you watch."));
                if (g.q) { const q = el("p", "pgQ"); q.append(el("span", null, "Most missed: “" + short(plainQ(g.q.q), 120) + "” (answer " + plainQ(g.q.a) + ")"), g.q.w ? el("small", null, "Common wrong answer: " + plainQ(g.q.w.y) + " (" + g.q.w.n + ")") : ""); step.appendChild(q); }
                card.appendChild(step);
            } else if (g.kind === "mixed") {
                head.append(el("span", "pgGNum", "Group " + (gi + 1)), el("h3", null, "Mixed needs"));
                card.append(head, el("p", "pgProfile", g.who.length + " students, each with a different lowest standard. Check in one on one."));
            } else {
                head.append(el("span", "pgGNum", "Stretch"), el("h3", null, "Ready for more"));
                card.append(head, el("p", "pgProfile", g.who.length + (g.who.length === 1 ? " student is" : " students are") + " well above " + pct(cut) + " on everything scored, and climbing."));
                const step = el("div", "pgNext"); step.append(el("b", null, "Next step"), el("p", null, "Give them Stretch-level problems from the standards bank, or let one lead a group."));
                card.appendChild(step);
            }
            const who = el("div", "pgWho"); g.who.forEach((x) => { const b = nameBtn(M, x.s); b.appendChild(el("small", null, pct(x.v) + (g.kind === "mixed" ? " · " + x.code : ""))); who.appendChild(b); });
            card.appendChild(who); grid.appendChild(card);
        });
        out.appendChild(grid);

        out.appendChild(el("h2", null, "Showing up, not solving"));
        if (!eng.length) out.appendChild(el("p", "sub", "Everyone seen lately has solved something in the last week."));
        else {
            out.appendChild(el("p", "sub", "Seen in a game, a set or the tally lately, but no right answer for a week or more. Worth a quiet check-in."));
            const list = el("div", "pgWho"); eng.forEach((x) => { const b = nameBtn(M, x.s); b.appendChild(el("small", null, "seen " + fmtDay(x.seen) + " · last solved " + (x.solve ? fmtDay(x.solve) : "never"))); list.appendChild(b); }); out.appendChild(list);
        }
        todayCards(out, M);
        if (P.unmatched) out.appendChild(el("p", "pgWarn", P.unmatched + (P.unmatched === 1 ? " name" : " names") + " in your results did not match the " + S.period + " period roster. They show on the Students tab as “not on roster”. Fix the spelling on the Rosters page to join them up."));
    }

    // ---------- Card checks on Today (Dec 9): who keeps holding up the wrong letter ----------
    const clock = (at) => (at ? new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "");
    function todayCards(out, M) {
        const roster = M.P.students.filter((r) => r.onRoster).map((r) => r.s), K = CC.classCards([...D.cards.values()], S.period, roster);
        out.appendChild(el("h2", null, "Card checks"));
        if (!K.count) { out.appendChild(el("p", "sub", "No card checks saved for " + S.period + " period in the last 45 days. In Card check, tap Save to Class Tracker after a question and it shows here.")); return; }
        out.appendChild(el("p", "sub", K.count + (K.count === 1 ? " card check" : " card checks") + " saved in the last 45 days" + (K.keyed ? ", " + K.keyed + " with an answer key. The class held up the right letter " + K.pct + "% of the time." : ", none with an answer key yet. Tap the right letter in Card check so it can tell who got it.") + " Kept apart from scores and groups."));
        if (!K.keyed) return;
        if (!K.missers.length) { out.appendChild(el("p", "sub", "Nobody was wrong on more than one of their last 5 card checks with an answer key.")); return; }
        out.appendChild(el("p", "sub", "Wrong on 2 or more of their last 5 card checks with an answer key. Worth a quick check-in:"));
        const list = el("div", "pgWho"); K.missers.forEach((x) => { const b = nameBtn(M, x.s); b.appendChild(el("small", null, "right " + x.right + " of " + x.of)); list.appendChild(b); }); out.appendChild(list);
    }

    // ---------- Class: distribution by standard, accuracy over time, weekly practice ----------
    function classView(out, M) {
        const { P, cut } = M;
        out.appendChild(el("h2", null, "Where the class sits on each standard"));
        out.appendChild(el("p", "sub", "Each student's latest scores on the standard. Tap a bar segment for the count."));
        const dist = distribution(P.students, M.order, cut);
        if (!dist.length) out.appendChild(el("p", "sub", "No scores tagged with a standard yet. Give a Class Data set a standard, or build Vault Raid sets from the standards bank."));
        const key = el("div", "pgKey"); [["low", "Not yet (below " + pct(cut) + ")"], ["mid", "Getting there"], ["ok", "Has it"]].forEach(([k, t]) => { const s = el("span"); s.append(el("i", "b-" + k), document.createTextNode(t)); key.appendChild(s); }); if (dist.length) out.appendChild(key);
        let lastUnit = "";
        dist.forEach((x) => {
            const u = M.C.units.find((u) => u.standards.some((y) => y.code === x.code)), uName = u ? (M.C.unitWord || "Unit") + " " + u.id + ": " + u.name : "Other standards";
            if (uName !== lastUnit) { out.appendChild(el("h3", "pgUnit", uName)); lastUnit = uName; }
            const row = el("details", "pgDist"), sum = el("summary"), lab = el("div", "pgDistLab");
            lab.append(el("b", null, x.code), el("small", null, stdLine(M, x.code)));
            const m = M.mark(x.code); if (m) lab.appendChild(chip(MARK[m] || m, "m-" + m));
            sum.append(lab, bandBar(x.c, x.code), el("span", "pgAvg", pct(x.avg)));
            row.appendChild(sum);
            const body = el("div", "pgDistBody");
            body.appendChild(el("p", null, x.low.length ? "Below " + pct(cut) + ", lowest first:" : "Nobody below " + pct(cut) + "."));
            const who = el("div", "pgWho"); x.low.forEach((y) => { const b = nameBtn(M, y.s); b.appendChild(el("small", null, pct(y.v))); who.appendChild(b); }); body.appendChild(who);
            row.appendChild(body); out.appendChild(row);
        });

        climbClassView(out, M.climb(), M.order, (c) => stdLine(M, c), (s) => nameBtn(M, s));

        // Dec 5 re-audit: on a wide screen the chart and weekly practice sit side by side instead of a half-empty row each
        const duo = el("div", "pgDuo"), colA = el("section", "pgDuoA"), colB = el("section", "pgDuoB"); duo.append(colA, colB); out.appendChild(duo);
        colA.appendChild(el("h2", null, "Class accuracy over time"));
        const over = standardOverTime(P.students).sort((a, b) => M.order.indexOf(a.code) - M.order.indexOf(b.code));
        const sel = el("select"), lab = el("label", "field"); lab.append(el("span", null, "Show"), sel);
        const o0 = el("option", null, "Every scored set (class average)"); o0.value = ""; sel.appendChild(o0);
        over.forEach((x) => { const o = el("option", null, x.code + " · " + short(stdLine(M, x.code), 60)); o.value = x.code; sel.appendChild(o); });
        sel.value = over.some((x) => x.code === S.std) ? S.std : ""; sel.onchange = () => { S.std = sel.value; draw(); };
        colA.appendChild(lab);
        let pts;
        if (!S.std) {
            const by = new Map(); P.students.forEach((r) => r.sets.forEach((x) => { const k = x.id; if (!by.has(k)) by.set(k, { d: x.d, title: x.title, vs: [] }); by.get(k).vs.push(x.v); }));
            pts = [...by.values()].sort((a, b) => a.d.localeCompare(b.d)).map((x) => ({ d: x.d, v: x.vs.reduce((s, v) => s + v, 0) / x.vs.length, label: x.title + " · " + x.vs.length + " students" }));
        } else pts = (over.find((x) => x.code === S.std) || { pts: [] }).pts.map((p) => ({ d: p.d, v: p.v, label: p.n + " scores" }));
        const card = el("div", "pgCard"); card.appendChild(pts.length ? lineChart(pts, { cut, title: S.std ? "Class accuracy on " + S.std : "Class average on each set" }) : el("p", "sub", "Nothing scored yet.")); colA.appendChild(card);
        if (pts.length >= 4) { const h = Math.floor(pts.length / 2), avg = (a) => a.reduce((s, p) => s + p.v, 0) / a.length, a1 = avg(pts.slice(0, h)), a2 = avg(pts.slice(h)); colA.appendChild(el("p", "pgTrend", "Earlier half: " + pct(a1) + ". Later half: " + pct(a2) + ". " + (a2 - a1 >= 0.03 ? "Going up." : a1 - a2 >= 0.03 ? "Going down." : "About the same."))); }

        colB.appendChild(el("h2", null, "Practice each week"));
        const fid = fidelity(P.details, P.students);
        if (!fid.weeks.length) colB.appendChild(el("p", "sub", "Shows once a Vault Raid game is saved with results on."));
        else { const t = el("div", "pgWeeks"); fid.weeks.forEach((w) => { const c = el("div", "pgWeek"); c.append(el("b", null, String(w.per)), el("span", null, "questions per student"), el("small", null, "Week of " + fmtDay(w.wk) + " · " + w.games + (w.games === 1 ? " game" : " games") + " · " + w.kids + " played")); t.appendChild(c); }); colB.appendChild(t); }
    }

    // ---------- Students: one row each, tap for the full record ----------
    function students(out, M) {
        const { P, cut } = M;
        const bar = el("div", "pgBarRow"), sel = el("select"), lab = el("label", "field"); lab.append(el("span", null, "Order"), sel);
        [["need", "Needs help first"], ["growth", "Most growth first"], ["name", "Name"]].forEach(([v, t]) => { const o = el("option", null, t); o.value = v; sel.appendChild(o); });
        sel.value = S.sort; sel.onchange = () => { S.sort = sel.value; draw(); };
        // Dec 5 audit: one aligned settings row. With the Students shell, Order sits beside Needs help below.
        const tools = document.querySelector(".sxtools"); lab.id = "pgOrderF";
        if (tools) tools.prepend(lab); else { bar.appendChild(lab); out.appendChild(bar); }
        const list = P.students.slice();
        const g = (r) => (r.target ? r.target.earned : -1);
        if (S.sort === "need") list.sort((a, b) => b.weak.length - a.weak.length || (a.current ?? 2) - (b.current ?? 2));
        else if (S.sort === "growth") list.sort((a, b) => g(b) - g(a));
        else list.sort((a, b) => a.s.localeCompare(b.s));
        const box = el("div", "pgRows");
        list.forEach((r) => {
            const row = el("button", "pgRow"); row.type = "button"; row.onclick = () => openKid(M, r.s);
            const who = el("div", "pgRowName"); who.appendChild(el("b", null, r.s));
            const flags = el("span", "pgFlags");
            if (!r.onRoster) flags.appendChild(chip("not on roster", "warn"));
            if (r.excelling) flags.appendChild(chip("stretch", "ok"));
            if (r.idle) flags.appendChild(chip("not solving lately", "bad"));
            who.appendChild(flags);
            const trend = el("div", "pgRowTrend"); if (r.sets.length > 1) trend.appendChild(sparkline(r.sets.map((x) => x.v), r.s + " scores"));   // Dec 5 re-audit: no empty box for one score
            trend.appendChild(el("small", null, r.sets.length > 1 ? pct(r.baseline) + " → " + pct(r.current) : r.sets.length ? "1 score so far: " + pct(r.current) : "no scores yet"));
            const goal = el("div", "pgRowGoal");
            if (r.target) { goal.appendChild(meter(r.target.earned, r.target.need, r.s + " progress to target")); goal.appendChild(el("small", null, r.target.top ? "At the top already" : r.target.earned >= r.target.need ? "Target met: +" + r.target.earned + " points" : r.target.earned + " of " + r.target.need + " points to target")); }
            else goal.appendChild(el("small", null, r.sets.length ? (3 - r.sets.length) + " more " + (3 - r.sets.length === 1 ? "set" : "sets") + " to set a target" : ""));
            // Dec 2 (audit fix 15): the weakest standard is a quiet tint, not a solid red tag on every row.
            const need = el("div", "pgRowNeed"); need.title = "Lowest standard on the latest scores";
            need.appendChild(r.weak.length ? el("span", "pgBand soft", "Lowest: " + r.weak[0].code + " · " + pct(r.weak[0].latest)) : r.stds.length ? el("span", "pgBand soft ok", "None below " + pct(cut)) : el("small", null, "No standard scores"));
            const eff = el("div", "pgRowEff"), e = r.effort;
            eff.appendChild(el("small", null, e.games ? e.tries + " tries · " + (e.missed ? "fixed " + e.fixed + " of " + e.missed + " misses" : "no misses") : r.games.played ? r.games.played + (r.games.played === 1 ? " game" : " games") + ", no effort detail" : "–"));
            eff.appendChild(el("small", null, "Solved " + (r.lastSolve ? fmtDay(r.lastSolve) : "–") + " · seen " + (r.lastSeen ? fmtDay(r.lastSeen) : "–")));
            row.append(who, trend, goal, need, eff); box.appendChild(row);
        });
        out.appendChild(box);
    }

    // The ACAP blueprint is Alabama's: only a class that follows one of the built-in Alabama courses gets it (Calera's always do).
    function hasBlueprint(cls) { return IS_CALERA || (MY_CLASSES.find((c) => c.id === cls) || {}).std === cls; }
    // ---------- Readiness: ACAP-weighted Not Yet / Developing / Secure by standard ----------
    const ST_CLS = { secure: "rd-s", developing: "rd-d", notyet: "rd-n", none: "rd-0" }, ST_SYM = { secure: "S", developing: "D", notyet: "N", none: "·" };
    const shareTxt = (c, bp) => c.pts + " of " + bp.total + " points (" + Math.round((100 * c.pts) / bp.total) + "%, worked out from the blueprint)";
    function rdKey() {
        const key = el("div", "pgKey");
        [["s", "Secure: lock met and 80%+ latest"], ["d", "Developing: 50 to 79%, or 80%+ before the lock"], ["n", "Not Yet: under 50%"], ["0", "Not checked yet"]].forEach(([k, t]) => { const s = el("span"); s.append(el("i", "rd-" + k), document.createTextNode(t)); key.appendChild(s); });
        return key;
    }
    function readiness(out, M) {
        if (!M.bp) { out.appendChild(el("p", "sub", "Test readiness needs a state test blueprint, and this class does not have one yet. Everything else on this page works without it.")); return; }
        const RD = M.ready(), all = [...RD.values()].filter(Boolean), bp = M.bp;
        out.appendChild(el("h2", null, "Test readiness · ACAP " + bp.grade + " blueprint"));
        out.appendChild(el("p", "pgNote", R.NOT_A_PREDICTION + (M.cls === "8th-acc" ? " 8th Accelerated is scored on the Grade 8 blueprint; Algebra I standards are tracked on the other tabs, not weighted here." : "")));
        scrPanel(out, M);
        acapPanel(out, M);
        checksPanel(out, M, all);
        foundPanel(out, M);
        // category tiles
        const tiles = el("div", "rdCats");
        bp.cats.forEach((c) => {
            const t = el("div", "rdCat"), sum = (k) => all.reduce((s, x) => s + (((x.cats.find((y) => y.id === c.id) || {})[k]) || 0), 0);
            const tot = sum("secure") + sum("developing") + sum("notyet") + sum("none");
            t.append(el("b", null, c.name), el("small", null, "Standards " + bp.key + "." + c.from + "–" + bp.key + "." + c.to + " · " + shareTxt(c, bp)));
            const bar = el("div", "rdBar"); [["secure", "s"], ["developing", "d"], ["notyet", "n"], ["none", "0"]].forEach(([k, z]) => { const n = sum(k); if (!n) return; const i = el("i", "rd-" + z); i.style.flexGrow = n; i.title = n + " " + R.STATE_WORD[k]; bar.appendChild(i); });
            t.append(bar, el("small", null, tot ? sum("secure") + " Secure · " + sum("developing") + " Developing · " + sum("notyet") + " Not Yet · " + sum("none") + " not checked (student × standard)" : "No students yet"));
            tiles.appendChild(t);
        });
        out.appendChild(tiles);
        // where to focus
        out.appendChild(el("h2", null, "Where to focus"));
        const focus = R.classFocus(all).slice(0, 5);
        if (!focus.length) out.appendChild(el("p", "sub", "Nothing scored below Secure yet. Readiness fills in from tagged Class Data sets, Vault Raid games built from the standards bank, and Assignments."));
        else {
            out.appendChild(el("p", "sub", "Ranked by how far students are from Secure times each standard's share of its category's blueprint points. Tap a name to see their Work on next card."));
            const grid = el("div", "pgGroups");
            focus.forEach((f, k) => {
                const card = el("section", "pgGroup rdFocus"), head = el("div", "pgGHead");
                head.append(el("span", "pgGNum", "#" + (k + 1)), el("h3", null, f.code + (f.critical ? " ★" : "")), chip(f.cat.name));
                card.append(head, el("p", "pgGText", f.text));
                card.appendChild(el("p", "pgProfile", f.notyet + " Not Yet · " + f.developing + " Developing · " + f.secure + " Secure · about " + (Math.round(f.cat.per * 10) / 10) + " of " + bp.total + " points per standard in this category"));
                const who = el("div", "pgWho");
                [...RD.entries()].filter(([, x]) => x).map(([s, x]) => ({ s, r: x.rows.find((y) => y.code === f.code) })).filter((y) => y.r && (y.r.state === "notyet" || y.r.state === "developing")).sort((a, b) => a.r.latest - b.r.latest)
                    .forEach((y, i, arr) => { if (i < 6) { const b = nameBtn(M, y.s); b.appendChild(el("small", null, R.STATE_WORD[y.r.state] + " " + pct(y.r.latest))); who.appendChild(b); } else if (i === 6) who.appendChild(el("small", "rdMore", "+" + (arr.length - 6) + " more on the grid below")); });
                card.appendChild(who); grid.appendChild(card);
            });
            out.appendChild(grid);
        }
        // the grid
        out.appendChild(el("h2", null, "Every student, every standard"));
        out.appendChild(rdKey());
        const codes = M.C.standards.map((s) => s.code).filter((c) => R.catOf(M.cls, c));
        const wrap = el("div", "gridwrap rdWrap"), T = el("table", "rdGrid"), h1 = el("tr"), h2 = el("tr");
        h1.appendChild(el("th", "rdN", "")); h2.appendChild(el("th", "rdN", "Student"));
        bp.cats.forEach((c) => { const mine = codes.filter((x) => R.catOf(M.cls, x).id === c.id); if (!mine.length) return; const th = el("th", "rdCh", c.name + " · " + c.pts + " pts"); th.colSpan = mine.length; h1.appendChild(th); mine.forEach((x, i) => { const t = el("th", i === 0 ? "rdC first" : "rdC", x.split(".")[1]); t.title = x + " " + short((M.std(x) || {}).text || "", 120); h2.appendChild(t); }); });
        // Dec 9: Magma MOY beside the grid (school data, own columns; never changes a square)
        const scrOn = !!(D.scr && SC.periodScreen(D.scr, S.period));
        if (scrOn) { const th = el("th", "rdCh rdScrH", "Magma screener"); th.colSpan = 2; h1.appendChild(th); [["MOY", "Magma MOY screener score (Dec)"], ["+/−", "Change from BOY (Aug) to MOY. Different tests, so a rough guide."]].forEach(([t, ti], i) => { const c = el("th", "rdC rdScrC" + (i === 0 ? " first" : ""), t); c.title = ti; h2.appendChild(c); }); }
        T.append(h1, h2);
        [...RD.entries()].forEach(([s, x]) => {
            if (!x) return; const tr = el("tr"), n = el("th", "rdN"); n.appendChild(nameBtn(M, s)); tr.appendChild(n);
            bp.cats.forEach((c) => codes.filter((y) => R.catOf(M.cls, y).id === c.id).forEach((code, i) => {
                const r = x.rows.find((y) => y.code === code), td = el("td", ST_CLS[r.state] + (i === 0 ? " first" : ""), ST_SYM[r.state]);
                td.title = s + " · " + code + ": " + R.STATE_WORD[r.state] + (r.latest != null ? ", " + pct(r.latest) + " latest" : "") + (r.state !== "none" && !r.lock.met ? " · lock: " + r.lock.left : r.lock.met ? " · lock met" : "");
                tr.appendChild(td);
            }));
            if (scrOn) {
                const k = SC.kidScreen(D.scr, s, S.period, D.rosters), m = el("td", "rdScr first" + (k && k.moy != null && k.group ? " sc-" + k.group : ""), k ? SC.pctTxt(k.moy) : "–"), d = el("td", "rdScr rdScrD" + (k && k.pts > 0 ? " up" : k && k.pts < 0 ? " down" : ""), k && k.pts != null ? (k.pts > 0 ? "+" : k.pts < 0 ? "−" : "±") + Math.abs(k.pts) : "–");
                m.title = d.title = s + " · " + (k ? SC.kidLine(k) : "no Magma screener result in the file");
                tr.append(m, d);
            }
            T.appendChild(tr);
        });
        wrap.appendChild(T); out.appendChild(wrap);
        out.appendChild(el("p", "sub", "Column numbers are standard numbers (" + bp.key + ".1, " + bp.key + ".2, …). Hover or tap and hold a square for the score and what the lock still needs." + (scrOn ? " The two Magma columns are the district screener (MOY score, and points up or down since BOY), tinted by Magma's group. They sit beside the squares and never change them." : "")));
    }

    /* ---------- Paths (Dec 14 preview): each student's next practice steps, teacher only, nothing assigned ---------- */
    const PATH_ICON = {
        practice: "M4 12h12M12 6l6 6-6 6",
        back: "M20 12H8M12 6l-6 6 6 6",
        floor: "M4 19h16M7 19v-5h4v5M13 19V9h4v10",
        recheck: "M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6",
        first: "M12 5v14M5 12h14",
    };
    const svgIcon = (d) => { const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.appendChild(p); return s; };
    // Dec 16: Pin, Skip and Pause live in the teacher's account (paths/{period}), so every computer shows the same.
    // The old this-device copy (Dec 16 morning) moves up once, the first time a period has no account copy.
    const pathDocPath = (per) => "paths/" + perKey(per);
    const watchPaths = (per) => {
        if (D.pdoc.has(per)) return; D.pdoc.set(per, null);
        store.watch(pathDocPath(per), (s) => {
            if (s.pending) return;
            if (!s.exists) { const old = PS.fromLocal(remember("paths-" + per)); if (old) { store.save(pathDocPath(per), { kids: old, at: Date.now() }).then(() => remember("paths-" + per, "")).catch(() => {}); } }
            D.pdoc.set(per, PS.cleanDoc(s.exists ? s.data : null)); soon(); soonSync();
        }, () => D.pdoc.set(per, PS.cleanDoc(null)));
    };
    PER.forEach(([p]) => watchPaths(p));
    const pdocOf = (per) => D.pdoc.get(per) || PS.cleanDoc(null);
    /** Change a period's paths document in one go. fn(clean doc) changes it and returns it, or null to leave it. */
    async function editPaths(per, fn) {
        if (!demo && store.rooms && store.rooms.tx) {
            const r = await store.rooms.tx("teacher/" + user.uid + "/" + pathDocPath(per), (raw) => { const d = fn(PS.cleanDoc(raw)); return d ? Object.assign(d, { at: Date.now() }) : null; });
            return r ? PS.cleanDoc(r) : null;
        }
        const d = fn(PS.cleanDoc(D.pdoc.get(per))); if (!d) return null;
        await store.save(pathDocPath(per), Object.assign(d, { at: Date.now() })); D.pdoc.set(per, PS.cleanDoc(d)); return D.pdoc.get(per);
    }
    const setKid = (s, fn) => {
        const per = S.period;
        editPaths(per, (d) => { d.kids[s] = fn(Object.assign({ pin: "", skip: [], pause: false }, d.kids[s])); return d; })
            .then(() => { draw(); soonSync(true); }).catch((e) => { S.pathMsg = "Not saved (" + ((e && e.code) || "connection") + "). Try again."; draw(); });
    };

    /** Each student's path for a period: Map roster line -> path (pathCore.pathFor) with paused, or null with no data. */
    function pathsOf(M, doc) {
        const RD = M.ready(), kids = doc.kids || {};
        const taught = new Set(M.C.standards.map((s) => s.code).filter((c) => M.mark(c)));
        const recOf = new Map(M.P.students.map((r) => [r.s, r]));
        const roster = (D.rosters[M.per] || []).map((n) => String(n).slice(0, 60));
        const trail = R.answerTrail(M.P.details, (s) => { const i = matchRoster(s, roster); return i >= 0 ? roster[i] : ""; });
        return new Map([...RD.entries()].map(([s, x]) => {
            if (!x) return [s, null];
            const k = kids[s] || {}, cur = doc.on ? doc.cur[s] : null;
            // on the hub: the step there now and the ones finished in the last few days are not picked again
            const skip = (k.skip || []).concat(doc.on ? PS.recentCodes(doc.hist[s]) : [], cur ? [cur.std] : []);
            const p = PC.pathFor(x, recOf.get(s), trail.get(s), { needsOf, floorOf: (code) => floorOf(M.cls, code, D.floors), floorName, inClass: (c) => inClass(M.cls, c), taught, pin: k.pin || "", skip });
            return [s, Object.assign(p, { paused: !!k.pause, picked: p.steps, steps: PS.composed(cur, p.steps), skipped: k.skip || [] })];
        }));
    }

    /* ---------- Start on its own (Dec 16 preview): steps that reach each student's Student hub ----------
       Runs while Student Progress is open (any view), for every period with "Send steps to students" on: when the step
       on a student's hub is finished, the next one is made (a one-student Practice, js/acapAssign.js) and hubPaths is
       written for the hub server. At most once every SYNC_MS per period, or right away after the teacher changes something. */
    const ME = Math.random().toString(36).slice(2, 10), SYNC_MS = 10 * 60e3, lastSync = new Map(), lastPub = new Map(), pubCache = new Map();
    let syncT = 0, syncing = false, syncAgain = false, syncForce = false;
    function soonSync(force) { syncForce = syncForce || !!force; clearTimeout(syncT); syncT = setTimeout(() => { const f = syncForce; syncForce = false; runSync(f); }, syncForce ? 300 : 3000); }
    async function runSync(force) {
        if (syncing) { syncAgain = syncAgain || force; return; }
        syncing = true;
        try { for (const [per] of PER) { const d = D.pdoc.get(per); if (d && d.on) await syncPeriod(per, force); } }
        catch (e) { console.warn("paths", e); }
        finally { syncing = false; if (syncAgain) { const f = syncAgain; syncAgain = false; soonSync(f); } }
    }
    const pathReady = (per) => D.index != null && D.pindex != null && D.asgReady && D.rosters[per] && ![...D.imports.values()].some((x) => x === null) && D.prof.get(per) != null && D.found.get(per) != null && D.floors !== undefined;
    /** Their entries on one assignment (any Chromebook), read once. */
    const entriesOf = (code) => new Promise((res) => { let un = null, done = false; const fin = (v) => { if (done) return; done = true; res(v); if (un) setTimeout(un, 0); }; try { un = rooms.watchAll ? rooms.watchAll("asg/" + code + "/p", (list) => fin(list.map((x) => x.data)), () => fin([])) : (fin([]), null); } catch (e) { fin([]); } setTimeout(() => fin([]), 15000); });
    const pubOf = async (code) => { if (!pubCache.has(code)) pubCache.set(code, await rooms.get("asg/" + code).catch(() => null)); return pubCache.get(code); };
    const poolOf = (items, cls, st) => {
        if (st.kind === "floor") return FB.problemsFor(st.code).map(C_clean);
        const all = (items || []).filter((x) => x.std === st.code && (x.cls === cls || (x.for || []).includes(cls))), mine = all.filter((x) => (st.levels || []).includes(x.lvl));
        return (mine.length >= 6 ? mine : all).map(C_clean);
    };
    async function syncPeriod(per, force) {
        const now = Date.now();
        if (!force && now - (lastSync.get(per) || 0) < SYNC_MS) return;
        model(per); if (!pathReady(per)) return;   // model() starts the period's watches; the next draw comes back here
        const M = model(per); if (!M.bp) return;
        lastSync.set(per, now);
        // only one computer makes steps at a time
        const held = await editPaths(per, (d) => (d.on && PS.leaseFree(d.lease, ME, now) ? Object.assign(d, { lease: { by: ME, until: now + PS.LEASE_MS } }) : null));
        if (!held) return;
        const names = PS.hubNames(D.rosters[per] || []), items = await bank(), changes = new Map();
        let made = 0, failed = "";
        for (const [s, p0] of pathsOf(M, held)) {
            if (!p0 || !names.has(s)) continue;
            const cur = held.cur[s] || null;
            let state = null;
            if (cur) {
                const pre = PS.curState(cur, D.asg, false);
                const fin = pre === "open" && PS.practiceFinished(await pubOf(cur.code), (await entriesOf(cur.code)).filter((e) => e && e.per === per && e.nm === names.get(s)));
                state = PS.curState(cur, D.asg, fin);
            }
            // a finished or closed step comes out first, so the picker can move on
            const hist = (held.hist[s] || []).slice();
            if (cur && state !== "open") hist.push(PS.histFor(cur, now, state === "gone"));
            const doc2 = Object.assign({}, held, { cur: Object.assign({}, held.cur, { [s]: state === "open" ? cur : undefined }), hist: Object.assign({}, held.hist, { [s]: hist }) });
            const p = pathsOf(M, doc2).get(s); if (!p) continue;
            const dec = PS.decide({ paused: p.paused, cur, state, steps: p.picked, poolOf: (st) => poolOf(items, M.cls, st) });
            let next = state === "open" ? cur : null;
            if (dec.make && !failed) {
                try {
                    const st = dec.make.step, after = p.picked.slice(p.picked.indexOf(st) + 1).find((x) => x.kind !== "floor");
                    const def = AA.makeDef({ cls: M.cls, per, nm: s, code: st.code, text: st.name, state: st.state, latest: st.latest, pool: dec.make.pool, fnd: st.kind === "floor" });
                    const saved = await AA.approve(store, rooms, user.uid, def, D.asg, D.rosters[per] || []);
                    D.asg = D.asg.filter((a) => a.id !== saved.id).concat([AA.indexEntry(saved)]);
                    next = PS.curFor(st, saved, after, now); made++;
                } catch (e) { failed = (e && e.code) || "connection"; }
            }
            if (next !== cur || hist.length !== (held.hist[s] || []).length) changes.set(s, { cur: next, hist });
        }
        // save what changed (on top of whatever another page saved meanwhile) and let go of the lease
        await editPaths(per, (d) => { changes.forEach((c, s) => { if (c.cur) d.cur[s] = c.cur; else delete d.cur[s]; d.hist[s] = c.hist.slice(-PS.HIST); }); d.lease = null; return d; });
        // what each student's hub shows
        const fresh = pdocOf(per), pub = {};
        for (const [s, p] of pathsOf(M, fresh)) { if (p && names.has(s)) pub[names.get(s)] = PS.forHub(fresh.cur[s] || null, p.picked, p.paused, fresh.hist[s]); }
        const json = JSON.stringify(pub);
        if (lastPub.get(per) !== json) { await store.save("hubPaths/" + perKey(per), { at: Date.now(), kids: pub }); lastPub.set(per, json); }
        S.syncNote = Object.assign(S.syncNote || {}, { [per]: { at: Date.now(), made, failed } });
        if (per === S.period && S.view === "paths") draw();
    }
    /** Turn sending on or off for the period on screen. Off clears what the hubs show; open practices stay open. */
    async function setSending(on) {
        const per = S.period;
        await editPaths(per, (d) => Object.assign(d, { on, lease: on ? d.lease : null }));
        if (!on) { await store.save("hubPaths/" + perKey(per), { at: Date.now(), kids: {} }); lastPub.delete(per); }
        else soonSync(true);
        draw();
    }

    function paths(out, M) {
        if (!M.bp) { out.appendChild(el("p", "sub", "Practice paths need a state test blueprint, and this class does not have one yet. Everything else on this page works without it.")); return; }
        const RD = M.ready(), doc = pdocOf(S.period), kids = doc.kids, on = doc.on;
        const PT = pathsOf(M, doc);
        const sum = PC.boardSummary(PT);

        const head = el("div", "ptHead");
        head.append(el("h2", null, "Practice paths"), chip(on ? "Sending to students" : "Teacher only", on ? "ok" : "warn"));
        const sw = el("button", "ptSend" + (on ? " on" : ""), on ? "Stop sending" : "Send steps to students"); sw.type = "button";
        sw.setAttribute("aria-pressed", String(on));
        sw.onclick = () => {
            if (on) { sw.disabled = true; setSending(false).catch(() => { sw.disabled = false; }); return; }
            const box = $("ptConfirm") || el("div", "ptConfirm"); box.id = "ptConfirm"; box.replaceChildren();
            box.append(el("p", null, "Each student in " + S.period + " period gets their first step as a one-student practice on their Student hub, under My path and My work. When they finish it, the next one starts on its own the next time this page is open. Paused students get nothing. You can stop any time."));
            const go = el("button", "ptSend", "Start sending"); go.type = "button"; go.onclick = () => { go.disabled = true; box.remove(); setSending(true).catch(() => draw()); };
            const no = el("button", "ptMini", "Not now"); no.type = "button"; no.onclick = () => box.remove();
            box.append(go, no); head.after(box);
        };
        head.appendChild(sw);
        out.appendChild(head);
        const note = (S.syncNote || {})[S.period];
        out.appendChild(el("p", "pgNote", on
            ? "Each student's first step is on their Student hub as a one-student practice. When they finish it, the next step starts on its own while Student Progress is open on any of your computers. Students see their steps in plain words: never Not Yet, Developing, Secure, a score or the test's name." + (note ? " Last checked " + new Date(note.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (note.made ? ", " + note.made + " new step" + (note.made === 1 ? "" : "s") + " made" : "") + (note.failed ? ". Some steps were not made (" + note.failed + "); it tries again in a few minutes." : ".") : "")
            : "For you only right now: nothing is assigned and students see nothing. Turn on Send steps to students and each step starts on its own once the last one is done. " + R.NOT_A_PREDICTION));
        if (S.pathMsg) { out.appendChild(el("p", "pgNote bad", S.pathMsg)); S.pathMsg = ""; }

        const tiles = el("div", "pgTiles small");
        const tile = (n, label, sub) => { const t = el("div", "pgTile"); t.append(el("b", null, String(n)), el("span", null, label)); if (sub) t.appendChild(el("small", null, sub)); tiles.appendChild(t); };
        tile(sum.withSteps, "with a path", "of " + sum.students + " students on the roster");
        tile(sum.stuck, "missed the last two", "on a standard; a step back comes first");
        tile(sum.due, "with a recheck due", "Secure, last scored " + PC.RECHECK_DAYS + "+ days ago");
        tile(sum.empty, "with nothing to work on", "no scores yet, or every standard Secure");
        out.appendChild(tiles);

        const F = [["all", "Everyone"], ["stuck", "Missed the last two"], ["due", "Recheck due"], ["paused", "Paused"], ["empty", "Nothing to work on"]];
        if (!F.some((f) => f[0] === S.pathF)) S.pathF = "all";
        const bar = el("div", "ptFilter"); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Show");
        F.forEach(([k, label]) => { const b = el("button", "ptF", label); b.type = "button"; b.setAttribute("aria-pressed", String(S.pathF === k)); b.onclick = () => { S.pathF = k; draw(); }; bar.appendChild(b); });
        out.appendChild(bar);

        const show = [...PT.entries()].filter(([, p]) => p).filter(([, p]) => S.pathF === "all" || (S.pathF === "stuck" && p.stuck.length) || (S.pathF === "due" && p.due.length) || (S.pathF === "paused" && p.paused) || (S.pathF === "empty" && !p.steps.length));
        if (!show.length) { out.appendChild(el("p", "sub", S.pathF === "all" ? "No students on the roster for " + S.period + " period yet." : "Nobody in this group right now.")); return; }
        // students who need a step back first, then the rest by fewest Secure
        show.sort(([a, x], [b, y]) => (y.stuck.length ? 1 : 0) - (x.stuck.length ? 1 : 0) || x.secure - y.secure || a.localeCompare(b));

        const grid = el("div", "ptGrid");
        show.forEach(([s, p]) => {
            const card = el("section", "ptCard" + (p.paused ? " paused" : "")), top = el("div", "ptTop"), k = kids[s] || {};
            top.appendChild(nameBtn(M, s));
            const pz = el("button", "ptMini", p.paused ? "Resume" : "Pause"); pz.type = "button"; pz.setAttribute("aria-label", (p.paused ? "Resume " : "Pause ") + s + "'s path");
            pz.onclick = () => setKid(s, (m) => Object.assign(m, { pause: !p.paused }));
            top.appendChild(pz);
            card.appendChild(top);
            // their own bar per blueprint category: Secure / Developing / Not Yet / not checked
            const x = RD.get(s), mini = el("div", "ptCats");
            x.cats.forEach((c) => { const row = el("div", "ptCat"), b = el("div", "rdBar"); [["secure", "s"], ["developing", "d"], ["notyet", "n"], ["none", "0"]].forEach(([kk, z]) => { if (!c[kk]) return; const i = el("i", "rd-" + z); i.style.flexGrow = c[kk]; b.appendChild(i); }); row.append(el("small", null, c.id), b); row.title = c.name + ": " + c.secure + " of " + c.n + " Secure"; mini.appendChild(row); });
            card.appendChild(mini);
            card.appendChild(el("p", "ptCount", p.secure + " of " + p.total + " standards Secure" + (p.paused ? " · paused" : "")));
            if (!p.steps.length) card.appendChild(el("p", "sub", "Nothing to work on yet. Steps show once a tagged score comes in, or a standard is marked Taught on the Standards page."));
            const ol = el("ol", "ptSteps");
            p.steps.forEach((st, i) => {
                const F_ = st.code.startsWith("F:"), li = el("li", "ptStep k-" + st.kind), ic = el("span", "ptIc"); ic.appendChild(svgIcon(PATH_ICON[st.kind]));
                const body = el("div", "ptBody"), line = el("div", "ptLine");
                line.append(el("b", null, (i === 0 ? "Now · " : "") + PC.KIND_WORD[st.kind]), el("span", "ptCode", F_ ? st.name : st.code), chip(st.levels.map((l) => PC.LEVEL_WORD[l]).join(" + ")));
                if (st.sent) line.appendChild(chip("On their hub · " + st.sent, "ok"));
                if (k.pin === st.code) line.appendChild(chip("Pinned", "ok"));
                body.append(line, el("small", "ptWhy", (F_ ? "" : short(stdLine(M, st.code), 90) + " · ") + st.why));
                const acts = el("div", "ptActs");
                if (!F_ && !st.sent) {
                    const pin = el("button", "ptMini", k.pin === st.code ? "Unpin" : "Pin first"); pin.type = "button"; pin.setAttribute("aria-label", (k.pin === st.code ? "Unpin " : "Pin first ") + st.code + " for " + s);
                    pin.onclick = () => setKid(s, (m) => Object.assign(m, { pin: m.pin === st.code ? "" : st.code }));
                    acts.appendChild(pin);
                }
                if (!st.sent) {
                    const sk = el("button", "ptMini", "Skip"); sk.type = "button"; sk.setAttribute("aria-label", "Skip " + (F_ ? st.name : st.code) + " for " + s);
                    sk.onclick = () => setKid(s, (m) => Object.assign(m, { skip: [...new Set((m.skip || []).concat(st.code))], pin: m.pin === st.code ? "" : m.pin }));
                    acts.appendChild(sk);
                }
                li.append(ic, body, acts); ol.appendChild(li);
            });
            if (p.steps.length) card.appendChild(ol);
            if ((k.skip || []).length) {
                const un = el("button", "ptLink", "Bring back " + k.skip.length + " skipped"); un.type = "button";
                un.onclick = () => setKid(s, (m) => Object.assign(m, { skip: [] }));
                card.appendChild(un);
            }
            grid.appendChild(card);
        });
        out.appendChild(grid);
        out.appendChild(el("p", "sub", "How steps are picked: standards not Secure yet, in Work on next order. After two misses in a row on one, a step back to what it builds on (Standards Timeline) or a foundational skill comes first. Then rechecks of Secure standards not scored for " + PC.RECHECK_DAYS + " days, then standards marked Taught with no score yet. Pin, Skip and Pause are saved to your account. A step already on a student's hub stays until they finish it; to take it away, close it on the Assignments page."));
    }

    // ---------- the checks: Monday diagnostic, Friday check, cumulative check, Fact Blitz ----------
    let CK = null;   // the check being built: { kind, cls, slots, periods, msg }
    const fmtAgo = (ms) => { if (!ms) return "never"; const d = Math.round((Date.now() - ms) / 864e5); return fmtDay(new Date(ms).toISOString().slice(0, 10)) + (d < 1 ? " (today)" : " (" + d + (d === 1 ? " day" : " days") + " ago)"); };
    function checksPanel(out, M, all) {
        out.appendChild(el("h2", null, "Checks"));
        const perOfCls = PER.filter((p) => p[1] === M.cls).map((p) => p[0]);
        const need = new Map(R.classFocus(all).map((f) => [f.code, f.need]));
        const scored = new Set(all.flatMap((x) => x.rows.filter((r) => r.state !== "none").map((r) => r.code)));
        const grid = el("div", "rdChecks");
        Object.entries(K.KINDS).forEach(([kind, k]) => {
            const last = D.asg.filter((a) => a.chk === kind && a.cls === M.cls && a.status !== "draft").sort((a, b) => (b.opened || b.at || 0) - (a.opened || a.at || 0))[0];
            const c = el("section", "rdCheck"); c.append(el("b", null, k.label), el("p", null, k.blurb), el("small", null, "Last given: " + (last ? fmtAgo(last.opened || last.at) : "never") + (kind === "cum" && last ? " · next due " + fmtDay(new Date((last.opened || last.at) + 28 * 864e5).toISOString().slice(0, 10)) : "")));
            const b = el("button", "btn" + (CK && CK.kind === kind && CK.cls === M.cls ? "" : " ghost"), "Build it"); b.type = "button"; b.setAttribute("aria-label", "Build a " + k.label);
            b.onclick = () => { const ctx = { cls: M.cls, order: M.order, marks: Object.fromEntries(Object.entries(D.marks[M.cls] || {}).map(([c, m]) => [c, (m && m.s) || ""])), need, scored }; CK = { kind, cls: M.cls, ctx, slots: K.planCheck(kind, ctx), periods: perOfCls.slice(), msg: "" }; draw(); };
            c.appendChild(b); grid.appendChild(c);
        });
        const lastFlu = (D.flu || []).filter((f) => f.mode === "check").sort((a, b) => (b.at || 0) - (a.at || 0))[0];
        const f = el("section", "rdCheck"); f.append(el("b", null, "Fluency (Fact Blitz)"), el("p", null, "Monthly speed check, same 2-minute format every time so the trend means something. Each student's first, latest and change are on the Fact Blitz page."), el("small", null, "Last speed check: " + (lastFlu ? fmtAgo(lastFlu.at) + " · next due " + fmtDay(new Date(lastFlu.at + 30 * 864e5).toISOString().slice(0, 10)) : "never")));
        const fa = el("a", "btn ghost", "Open Fact Blitz"); fa.href = "fluency.html"; f.appendChild(fa); grid.appendChild(f);
        // The Vault Raid spiral: 70% this week, 30% earlier standards, about 1 in 4 of this week's questions in an ACAP format.
        const lastSp = D.sets.filter((x) => x.sp && x.cls === M.cls).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
        const v = el("section", "rdCheck"); v.append(el("b", null, "Vault Raid spiral"), el("p", null, "A question set for Vault Raid: 70% this week's standard, 30% earlier ones the class is weakest on, with ACAP formats mixed in (which is NOT true, select all, order the steps, show your work)."), el("small", null, "Last made: " + (lastSp ? fmtAgo(lastSp.at) : "never")));
        const vb = el("button", "btn" + (SP && SP.cls === M.cls ? "" : " ghost"), "Build it"); vb.type = "button"; vb.setAttribute("aria-label", "Build a Vault Raid spiral set");
        vb.onclick = () => { const ctx = { cls: M.cls, order: M.order, marks: Object.fromEntries(Object.entries(D.marks[M.cls] || {}).map(([c, m]) => [c, (m && m.s) || ""])), need }; const pick = AF.spiralCodes(ctx); SP = { cls: M.cls, ctx, now: pick.now.slice(0, 1), earlier: pick.earlier, periods: perOfCls.slice(), msg: "" }; draw(); };
        v.appendChild(vb); grid.appendChild(v);
        out.appendChild(grid);
        if (CK && CK.cls === M.cls) out.appendChild(checkBuilder(M, perOfCls));
        if (SP && SP.cls === M.cls) out.appendChild(spiralBuilder(M, perOfCls));
    }
    function checkBuilder(M, perOfCls) {
        const k = K.KINDS[CK.kind], box = el("section", "rdBuild");
        box.append(el("h3", null, k.label + " for " + ((STANDARDS[M.cls] || {}).label || M.cls)));
        box.appendChild(el("p", "pgProfile", CK.kind === "diag" ? "The two earlier standards are the class's weakest standards taught before the new one. Swap any question's standard below." : CK.kind === "cum" ? "Spread by ACAP blueprint points over the standards marked Teaching, Taught or Reteach on the Standards page, the class's weakest first. Swap any question's standard below." : "From the standards marked Teaching on the Standards page. Swap any question's standard below."));
        if (CK.kind !== "cum" && CK.slots.length) {
            // One choice for the week's standard re-plans the whole check (the earlier standards follow it).
            const cur = (CK.slots.find((x) => x.role !== "prior") || CK.slots[0]).code, l = el("label", "field rdWeek"), sel = el("select");
            M.order.forEach((code) => { const o = el("option", null, code + " · " + short((M.std(code) || {}).text || "", 70)); o.value = code; sel.appendChild(o); });
            sel.value = cur; sel.onchange = () => { CK.slots = K.planCheck(CK.kind, Object.assign({}, CK.ctx, { focus: [sel.value] })); CK.msg = ""; draw(); };
            l.append(el("span", null, CK.kind === "diag" ? "New standard this week" : "This week's standard"), sel); box.appendChild(l);
        }
        const counts = K.catCounts(M.cls, CK.slots); box.appendChild(el("p", "pgProfile", [...counts.entries()].map(([n, c]) => n + ": " + c).join(" · ")));
        const list = el("ol", "rdSlots");
        CK.slots.forEach((sl, i) => {
            const li = el("li"), sel = el("select"); sel.setAttribute("aria-label", "Standard for question " + (i + 1));
            M.order.forEach((code) => { const o = el("option", null, code + " · " + short((M.std(code) || {}).text || "", 70)); o.value = code; sel.appendChild(o); });
            sel.value = sl.code; sel.onchange = () => { sl.code = sel.value; CK.msg = ""; draw(); };
            li.append(el("span", "rdRole", K.ROLE_WORD[sl.role]), sel); list.appendChild(li);
        });
        box.appendChild(list);
        const pers = el("div", "rdPers"); pers.appendChild(el("span", null, "Periods"));
        perOfCls.forEach((p) => { const l = el("label", "asChk sm"), c = el("input"); c.type = "checkbox"; c.checked = CK.periods.includes(p); c.onchange = () => { CK.periods = perOfCls.filter((q) => (q === p ? c.checked : CK.periods.includes(q))); }; l.append(c, document.createTextNode(" " + p)); pers.appendChild(l); });
        box.appendChild(pers);
        const placed = CK.periods.flatMap((p) => FT.placedNames(D.found.get(p)).map((nm) => ({ p, nm })));
        if (placed.length) {
            if (CK.fall == null) CK.fall = CK.kind === "week";   // Friday check: the foundational group works its own step instead; diagnostics and the cumulative check still go to everyone
            const l = el("label", "asChk sm rdFall"), c = el("input"); c.type = "checkbox"; c.checked = CK.fall; c.onchange = () => { CK.fall = c.checked; };
            l.append(c, document.createTextNode(" Foundational group (" + placed.map((x) => x.nm).join(", ") + ") gets their own foundational practice instead of this check"));
            box.appendChild(l);
        }
        box.appendChild(el("p", "pgProfile", "It goes out as a Quiz: one question per line, one try, no feedback until you release results on Assignments. Each answer lands in Readiness by student and standard."));
        const row = el("div", "rdBtns"), msg = el("p", "rdMsg", CK.msg || ""); msg.setAttribute("role", "status");
        const go = el("button", "btn go", "Approve and assign"); go.type = "button";
        go.onclick = async () => {
            if (!CK.periods.length) { CK.msg = "Pick at least one period."; draw(); return; }
            go.disabled = true; msg.textContent = "Saving…";
            try {
                const items = await bank(), title = K.titleFor(CK.kind, CK.slots), def = K.buildQuiz(CK.kind, CK.slots, items, M.cls, CK.periods, title);
                if (!def) throw Object.assign(new Error("bank"), { code: "a standard here has no problems in the bank yet; swap it" });
                const fall = CK.fall ? CK.periods.flatMap((p) => FT.placedNames(D.found.get(p)).map((nm) => ({ p, nm }))) : [];
                const names = Object.fromEntries(CK.periods.map((p) => { const lines = (D.rosters[p] || []).filter(Boolean), sn = shortNames(lines); return [p, sn.map((n, i) => (fall.some((x) => x.p === p && (x.nm === lines[i] || x.nm === n)) ? "" : n))]; }));
                const saved = await AA.approveWith(store, rooms, user.uid, def, D.asg, names);
                D.asg = D.asg.filter((a) => a.id !== saved.id).concat([AA.indexEntry(saved)]);
                let extra = "";
                if (fall.length) { const made = await approveFound(M, fall); extra = " Foundational practice: " + made + "."; }
                CK.msg = "Assigned: " + saved.title + ". Code " + saved.code + " for " + CK.periods.join(", ") + " period. Release results on Assignments when everyone is done." + extra;
                CK.slots = []; draw();
            } catch (e) { CK.msg = "Not assigned (" + ((e && e.code) || "connection") + "). Try again."; draw(); }
        };
        const cancel = el("button", "btn ghost", "Close"); cancel.type = "button"; cancel.onclick = () => { CK = null; draw(); };
        if (CK.slots.length) row.append(go); row.append(cancel); box.append(row, msg);
        return box;
    }

    // ---------- the Vault Raid spiral set ----------
    let SP = null;   // { cls, ctx, now: [code], earlier: [codes], periods, msg, saved }
    const FMT_WORD = { not: "Which is NOT true", ms: "Select all", ord: "Order the steps", sw: "Show your work" };
    function spiralBuilder(M, perOfCls) {
        const box = el("section", "rdBuild rdSpiral");
        box.append(el("h3", null, "Vault Raid spiral for " + ((STANDARDS[M.cls] || {}).label || M.cls)));
        box.appendChild(el("p", "pgProfile", "This week's standard comes from the one marked Teaching on the Standards page. The review standards are the class's weakest standards taught before it. Swap any of them."));
        const opts = (sel, cur, blank) => { if (blank) { const o = el("option", null, "None"); o.value = ""; sel.appendChild(o); } M.order.forEach((code) => { const o = el("option", null, code + " · " + short((M.std(code) || {}).text || "", 70)); o.value = code; sel.appendChild(o); }); sel.value = cur || ""; };
        const wk = el("label", "field rdWeek"), ws = el("select"); opts(ws, SP.now[0]);
        ws.onchange = () => { const pick = AF.spiralCodes(Object.assign({}, SP.ctx, { focus: [ws.value] })); SP.now = [ws.value]; SP.earlier = pick.earlier; SP.msg = ""; SP.saved = null; draw(); };
        wk.append(el("span", null, "This week's standard (70%)"), ws); box.appendChild(wk);
        const rv = el("div", "rdPers"); rv.appendChild(el("span", null, "Review (30%)"));
        [0, 1, 2].forEach((i) => { const sel = el("select"); sel.setAttribute("aria-label", "Review standard " + (i + 1)); opts(sel, SP.earlier[i], true); sel.onchange = () => { const e = SP.earlier.slice(); e[i] = sel.value; SP.earlier = e.filter(Boolean); SP.msg = ""; SP.saved = null; draw(); }; rv.appendChild(sel); });
        box.appendChild(rv);
        const prev = el("div", "rdSpPrev"); prev.appendChild(el("p", "pgProfile", "Loading the question bank…")); box.appendChild(prev);
        const made = () => AF.spiralSet({ cls: M.cls, now: SP.now, earlier: SP.earlier.filter((c) => !SP.now.includes(c)), bank: D.bank, n: 20, seed: SP.now.join() + "|" + new Date().toDateString(), title: AF.spiralTitle(SP.now), per: SP.periods });
        bank().then(() => {
            if (!prev.isConnected) return;
            const r = made(); prev.textContent = "";
            const f = r.counts.fmt, fm = Object.keys(f).filter((k) => f[k]).map((k) => f[k] + " " + FMT_WORD[k]).join(", ");
            prev.appendChild(el("p", "pgProfile", (r.counts.now + r.counts.old) + " questions: " + r.counts.now + " on this week's standard, " + r.counts.old + " review." + (fm ? " ACAP formats: " + fm + "." : " No ACAP formats fit these problems.")));
            if (r.short.length) prev.appendChild(el("p", "pgProfile", "The bank has only a few problems for " + r.short.join(", ") + ", so the set is short. Vault Raid repeats questions in a mixed order, and you can add your own in the Question Maker."));
            const ol = el("ol", "rdSpList");
            r.doc.cats.forEach((c) => c.clues.forEach((q) => { const li = el("li"); li.append(el("span", "rdRole", c.n + (q.fm ? " · " + FMT_WORD[q.fm] : "")), el("span", null, short(String(q.q).replace(/\s+/g, " "), 110))); ol.appendChild(li); }));
            prev.appendChild(ol);
        });
        const pers = el("div", "rdPers"); pers.appendChild(el("span", null, "Show it for"));
        perOfCls.forEach((p) => { const l = el("label", "asChk sm"), c = el("input"); c.type = "checkbox"; c.checked = SP.periods.includes(p); c.onchange = () => { SP.periods = perOfCls.filter((q) => (q === p ? c.checked : SP.periods.includes(q))); }; l.append(c, document.createTextNode(" " + p)); pers.appendChild(l); });
        box.appendChild(pers);
        box.appendChild(el("p", "pgProfile", "Saving makes an ordinary Vault Raid question set. Nothing goes to students until you start Vault Raid on the Remote and pick it. Saved results land in Readiness per standard."));
        const row = el("div", "rdBtns"), msg = el("p", "rdMsg", SP.msg || ""); msg.setAttribute("role", "status");
        const go = el("button", "btn go", "Save the Vault Raid set"); go.type = "button";
        go.onclick = async () => {
            go.disabled = true; msg.textContent = "Saving…";
            try {
                await bank(); const r = made(), n = r.doc.cats.reduce((t, c) => t + c.clues.length, 0);
                if (n < 3) throw Object.assign(new Error("few"), { code: "the bank has too few problems for these standards" });
                const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at = Date.now();
                await store.save("games/s_" + id, Object.assign({ id, at }, r.doc));
                const meta = { id, title: r.doc.title, cats: r.doc.cats.length, clues: n, final: false, per: SP.periods.slice(), maker: 1, sp: 1, cls: M.cls, at };
                D.sets = D.sets.filter((x) => x.id !== id).concat([meta]);
                await store.save("games/index", { sets: D.sets, at });
                SP.saved = id; SP.msg = "Saved: " + r.doc.title + " (" + n + " questions). Start it on the Remote: Student Game, Vault Raid, then pick it from the question sets."; draw();
            } catch (e) { SP.msg = "Not saved (" + ((e && e.code) || "connection") + "). Try again."; draw(); }
        };
        const cancel = el("button", "btn ghost", "Close"); cancel.type = "button"; cancel.onclick = () => { SP = null; draw(); };
        if (!SP.saved) row.append(go);
        else { const a = el("a", "btn ghost", "Open it in the Question Maker"); a.href = "maker.html?set=" + encodeURIComponent(SP.saved); row.append(a); }
        row.append(cancel); box.append(row, msg);
        return box;
    }

    // ---------- Questions: the Vault Raid heatmap ----------
    function questions(out, M) {
        const games = M.P.details.slice().reverse();
        out.appendChild(el("h2", null, "Who got which question"));
        if (!games.length) { out.appendChild(el("p", "sub", "Each Vault Raid game played with “Save results to Class Data” on shows here: every student against every question, with tries and the most common wrong answer. Games saved before Nov 19, 2026 did not keep this detail.")); return; }
        const sel = el("select"), lab = el("label", "field"); lab.append(el("span", null, "Game"), sel);
        games.forEach((g) => { const o = el("option", null, fmtDay(g.date) + " · " + g.title); o.value = g.id; sel.appendChild(o); });
        if (!games.some((g) => g.id === S.game)) S.game = games[0].id; sel.value = S.game; sel.onchange = () => { S.game = sel.value; draw(); };
        out.appendChild(lab);
        // Dec 6 (glitch audit cleanup): take a test or mistaken record off this list (tap twice). Scores in Class Data
        // and the assignment itself are not touched; delete those on their own pages.
        const rm = el("button", "btn ghost sm", "Remove this record"); rm.type = "button";
        rm.title = "Takes this record off the Questions list. It doesn't change Class Data, grades or the assignment.";
        rm.onclick = async () => {
            if (rm.dataset.sure !== "1") { rm.dataset.sure = "1"; rm.textContent = "Tap again to remove it"; return; }
            rm.disabled = true; const id = S.game;
            try {
                D.pindex = (D.pindex || []).filter((x) => x && x.id !== id);
                await store.save("progress/index", { games: D.pindex, at: Date.now() });
                await store.save("progress/g_" + id, { removed: true, at: Date.now() });
                D.details.delete(id); S.game = ""; soon();
            } catch (e) { rm.disabled = false; rm.textContent = "Couldn't remove (" + ((e && e.code) || "connection") + ")"; }
        };
        out.appendChild(rm);
        const g = games.find((x) => x.id === S.game), H = heatmap(g, D.rosters[S.period] || []);
        const key = el("div", "pgKey"); [["ok", "✓ right first try"], ["mid", "↻ fixed after a miss"], ["low", "✗ missed"]].forEach(([k, t]) => { const s = el("span"); s.append(el("i", "b-" + k), document.createTextNode(t)); key.appendChild(s); }); key.appendChild(el("span", null, "Small number = Show Steps used (none shown = no steps)")); out.appendChild(key);
        const wrap = el("div", "gridwrap pgHeatWrap"), T = el("table", "pgHeat"), hr = el("tr");
        hr.appendChild(el("th", "pgHN", "Student"));
        H.qs.forEach((q, k) => { const th = el("th"); th.title = plainQ(q.q) + "  Answer: " + plainQ(q.a); th.append(el("b", null, "Q" + (k + 1)), el("small", null, pct(q.n ? q.ok / q.n : null))); if (q.std) th.appendChild(el("small", null, q.std)); hr.appendChild(th); });
        hr.appendChild(el("th", null, "Right")); T.appendChild(hr);
        H.rows.forEach((r) => {
            const tr = el("tr"), n = el("th", "pgHN"); n.appendChild(nameBtn(M, r.s)); tr.appendChild(n);
            H.qs.forEach((q) => { const a = r.cells.get(q.i), td = el("td"); if (a) { td.className = a.o === 1 ? "b-ok" : a.o === 2 ? "b-mid" : "b-low"; td.textContent = a.o === 1 ? "✓" : a.o === 2 ? "↻" : "✗"; if (a.h) td.appendChild(el("sub", null, String(a.h))); td.title = r.s + ": " + (a.o === 1 ? "right first try" : a.o === 2 ? "fixed after a miss" : "missed") + (a.h ? ", " + a.h + " steps" : "") + (a.t ? ", " + a.t + " s" : ""); } tr.appendChild(td); });
            tr.appendChild(el("td", "num", r.right + "/" + r.tried)); T.appendChild(tr);
        });
        const fr = el("tr"); fr.appendChild(el("th", "pgHN", "Most common wrong answer"));
        H.qs.forEach((q) => { const td = el("td", "pgHW"); if (q.w && q.w[0]) td.append(fig(q.w[0].y)); fr.appendChild(td); }); fr.appendChild(el("td")); T.appendChild(fr);
        wrap.appendChild(T); out.appendChild(wrap);
        out.appendChild(el("h3", null, "The questions, hardest first"));
        const ol = el("ol", "pgQs");
        H.qs.forEach((q) => { const li = el("li"); const qb = el("b"); qb.append(fig(q.q)); const an = el("span"); an.append("Answer: ", fig(q.a), " · " + q.ok + " of " + q.n + " right first try" + (q.std ? " · " + q.std : "")); li.append(qb, an); if (q.w && q.w.length) { const sm = el("small", null, "Wrong answers seen: "); q.w.forEach((w, k) => sm.append(k ? ", " : "", fig(w.y), " (" + w.n + ")")); li.appendChild(sm); } ol.appendChild(li); });
        out.appendChild(ol);
        out.appendChild(el("p", "sub", "Only Vault Raid keeps each student's answers. Team review games (Jeopardy-style boards, Rapid Fire and the rest) save team scores, so they count toward games played and wins only."));
    }

    // ---------- one student's record (teacher view, and the student's own view) ----------
    function openKid(M, name, studentView) {
        const r = M.P.students.find((x) => x.s === name); if (!r) return;
        const dlg = $("kid"); dlg.replaceChildren();
        const head = el("div", "pgKHead"), close = el("button", "btn ghost", "Close"); close.type = "button"; close.onclick = () => dlg.close();
        const flip = el("button", "btn ghost", studentView ? "Teacher view" : "Student view"); flip.type = "button"; flip.title = "A simpler view to show the student on your Chromebook. Not for the board."; flip.onclick = () => openKid(M, name, !studentView);
        head.append(el("h2", null, r.s), flip, close); head.firstChild.id = "kidName"; dlg.appendChild(head);
        if (studentView) kidStudent(dlg, M, r); else kidTeacher(dlg, M, r);
        if (!dlg.open) dlg.showModal();
    }
    function kidTeacher(dlg, M, r) {
        const { cut } = M;
        if (!r.onRoster) dlg.appendChild(el("p", "pgWarn", "This name did not match the " + S.period + " period roster. Fix the spelling on the Rosters page to join it to the right student."));
        if (M.bp && r.onRoster) kidReady(dlg, M, r);
        dlg.appendChild(el("h3", null, "Growth"));
        if (r.sets.length) {
            const refs = r.target && !r.target.top ? [{ v: r.baseline, label: "Start", kind: "base" }, { v: r.target.typical, label: "Typical", kind: "target" }, { v: r.target.stretch, label: "Stretch", kind: "stretch" }] : r.baseline != null ? [{ v: r.baseline, label: "Start", kind: "base" }] : [];
            dlg.appendChild(lineChart(r.sets.map((x) => ({ d: x.d, v: x.v, label: x.title })), { refs, cut, title: r.s + " scores over time", h: 200 }));
            const p = el("p", "pgTrend");
            p.textContent = r.target ? (r.target.top ? "Started at " + pct(r.baseline) + ", already at the top. Keep it there." : "Started at " + pct(r.baseline) + ", now " + pct(r.current) + " (last 3 sets). " + r.target.earned + " of " + r.target.need + " points to the Typical target (" + pct(r.target.typical) + "); Stretch is " + pct(r.target.stretch) + ".") : r.sets.length + (r.sets.length === 1 ? " scored set" : " scored sets") + ". A target shows after 3.";
            dlg.appendChild(p);
            if (r.target && !r.target.top) dlg.appendChild(meter(r.target.earned, r.target.need, "Progress to the Typical target"));
        } else dlg.appendChild(el("p", "sub", "No scored sets yet."));

        dlg.appendChild(el("h3", null, "By standard"));
        if (!r.stds.length) dlg.appendChild(el("p", "sub", "No scores tagged with a standard yet."));
        const sl = el("div", "pgKStd");
        r.stds.slice().sort((a, b) => M.order.indexOf(a.code) - M.order.indexOf(b.code)).forEach((x) => {
            const row = el("div", "pgKStdRow"), lab = el("div"); lab.append(el("b", null, x.code), el("small", null, stdLine(M, x.code)));
            row.append(lab, sparkline(x.list.map((p) => p.v), x.code), el("span", "pgBand b-" + x.band, BAND_WORD[x.band] + " " + pct(x.latest)));
            sl.appendChild(row);
        });
        dlg.appendChild(sl);

        climbKidView(dlg, M.climb().get(r.s), M.order, (c) => stdLine(M, c));

        dlg.appendChild(el("h3", null, "Effort in Vault Raid"));
        const e = r.effort;
        if (!e.games) dlg.appendChild(el("p", "sub", "No effort detail saved yet (only games saved with results on, from Nov 19, 2026)."));
        else {
            const t = el("div", "pgTiles small");
            const tile = (n, l) => { const d = el("div", "pgTile"); d.append(el("b", null, n), el("span", null, l)); t.appendChild(d); };
            tile(String(e.tries), "tries in " + e.games + (e.games === 1 ? " game" : " games"));
            tile(e.missed ? e.fixed + " of " + e.missed : "–", "misses fixed after trying again");
            tile(String(e.steps), "help steps used");
            tile(e.secAvg != null ? e.secAvg + " s" : "–", "average time before first answer");
            if (e.redo) tile(e.redoOk + " of " + e.redo, "sent-back questions right");
            if (e.exit) tile(e.exitOk + " of " + e.exit, "exit ticket right");
            dlg.appendChild(t);
            const tb = el("table", "cdt pgKGames"), h = el("tr"); ["Game", "First tries", "Right", "Fixed", "Steps", "Minutes"].forEach((x) => h.appendChild(el("th", null, x))); tb.appendChild(h);
            e.perGame.slice().reverse().forEach((x) => { const tr = el("tr"); [fmtDay(x.d) + " · " + x.title, x.first, x.right, x.fixed, x.steps, x.mins || "–"].forEach((v, i) => tr.appendChild(el("td", i ? "num" : null, String(v)))); tb.appendChild(tr); });
            const w = el("div", "gridwrap"); w.appendChild(tb); dlg.appendChild(w);
        }
        dlg.appendChild(el("p", "sub", "Games played: " + Math.max(r.games.played || 0, (r.effort && r.effort.games) || 0) + (r.games.wins ? " · wins: " + r.games.wins : "") + " · last solved " + fmtDay(r.lastSolve) + " · last seen " + fmtDay(r.lastSeen) + "."));

        const b = r.behavior;
        const papers = el("p", "sub"), a = el("a", null, "Open " + r.s.split(" ")[0] + "'s folder of scanned papers"); a.href = "work.html?kid=" + encodeURIComponent(r.s) + "&per=" + encodeURIComponent(S.period);
        papers.append("Papers: ", a, " (filed by nine weeks and week)."); dlg.appendChild(papers);
        dlg.appendChild(el("h3", null, "Class tally (behaviour, kept apart)"));
        dlg.appendChild(el("p", "sub", b.days ? "Last 45 days, " + b.days + (b.days === 1 ? " day" : " days") + " marked: " + b.p + " participation · " + b.t + " on task · " + b.r + " redirects. This never changes a score, group or target." : "Nothing on the class tally in the last 45 days."));
        kidCards(dlg, r);
    }
    /* ---------- one student's Card check answers (Dec 9), kept apart like the tally ---------- */
    function kidCards(dlg, r) {
        const k = CC.kidChecks([...D.cards.values()], S.period, r.s);
        dlg.appendChild(el("h3", null, "Card checks (kept apart)"));
        if (!k.asked) { dlg.appendChild(el("p", "sub", "No card checks saved for " + S.period + " period in the last 45 days.")); return; }
        dlg.appendChild(el("p", "sub", "Last 45 days: card read " + k.answered + " of " + k.asked + " times." + (k.keyed ? " Right " + k.right + " of " + k.keyed + " with an answer key (" + Math.round(100 * k.right / k.keyed) + "%)." : "") + " This never changes a score, group or target."));
        const tb = el("table", "cdt pgKCards"), h = el("tr"); ["Card check", "Held up", "Result"].forEach((x) => h.appendChild(el("th", null, x))); tb.appendChild(h);
        k.list.slice(0, 8).forEach((x) => {
            const tr = el("tr"), res = !x.a ? "Card not read" : !x.key ? "No answer key" : x.ok ? "Right" : "Not right (answer " + x.key + ")";
            tr.append(el("td", null, fmtDay(x.day) + " · " + clock(x.at)), el("td", null, x.a || "–"), el("td", x.ok === true ? "pos" : x.ok === false ? "neg" : null, res));
            tb.appendChild(tr);
        });
        const w = el("div", "gridwrap"); w.appendChild(tb); dlg.appendChild(w);
    }
    /* ---------- one student's ACAP readiness and Work on next (nothing is assigned until Approve) ---------- */
    const pickAt = new Map();   // which suggestion is showing, per student
    function kidReady(dlg, M, r) {
        const x = M.ready().get(r.s); if (!x) return;
        kidFound(dlg, M, r, x);
        dlg.appendChild(el("h3", null, "Test readiness (ACAP)"));
        const scrK = SC.kidScreen(D.scr, r.s, M.per, D.rosters);
        if (scrK) { const p = el("p", "pgProfile acLine"); p.append(el("b", null, "This year (Magma). "), document.createTextNode(SC.kidLine(scrK) + ".")); dlg.appendChild(p); }
        const prior = AP.recOf(D.acap, r.s, M.per, D.rosters);
        if (prior) { const p = el("p", "pgProfile acLine"); p.append(el("b", null, "Last spring (school data). "), document.createTextNode(AP.lineFor(D.acap, prior) + (prior.quadrant ? " · " + AP.QUAD_WORD[prior.quadrant] : "") + ".")); dlg.appendChild(p); }
        const cats = el("div", "rdKCats");
        x.cats.forEach((c) => {
            const row = el("div", "rdKCat"), bar = el("div", "rdBar");
            [["secure", "s"], ["developing", "d"], ["notyet", "n"], ["none", "0"]].forEach(([k, z]) => { if (!c[k]) return; const i = el("i", "rd-" + z); i.style.flexGrow = c[k]; bar.appendChild(i); });
            row.append(el("b", null, c.name), el("small", null, "worth " + c.pts + " of " + x.bp.total + " test points · " + c.secure + " Secure, " + c.developing + " Developing, " + c.notyet + " Not Yet, " + c.none + " not checked"), bar);
            cats.appendChild(row);
        });
        dlg.appendChild(cats);
        dlg.appendChild(el("p", "pgNote", R.NOT_A_PREDICTION));

        const card = el("section", "rdNext"); dlg.appendChild(card);
        const mine = D.asg.filter((a) => a.only && a.only.per === S.period && a.only.nm === r.s && a.status === "open");
        const paint = () => {
            card.replaceChildren(); const list = x.next, k = Math.min(pickAt.get(r.s) || 0, Math.max(0, list.length - 1)), s = list[k];
            card.appendChild(el("b", "rdNextH", "Work on next"));
            if (!s) { card.appendChild(el("p", null, x.rows.some((y) => y.state !== "none") ? "Nothing below Secure among the standards scored so far." : "Nothing scored yet. A Monday diagnostic, a tagged Class Data set or a standards-bank Vault Raid game fills this in.")); return; }
            const h = el("div", "pgGHead"); h.append(el("h3", null, s.code + (s.critical ? " ★" : "")), el("span", "pgBand rdb-" + (s.state === "notyet" ? "n" : "d"), R.STATE_WORD[s.state] + " " + pct(s.latest)));
            if (list.length > 1) h.appendChild(el("small", "rdOf", "Suggestion " + (k + 1) + " of " + list.length));
            card.append(h, el("p", "pgGText", s.text), el("p", "pgProfile", R.whyLine(s, x.bp.total)));
            const calc = R.calcOf(M.cls, s.code); if (calc) card.appendChild(el("p", "pgProfile", "Calculator on ACAP for this standard: " + ({ yes: "yes", no: "no (practise without one)", neutral: "either way" }[calc])));
            card.appendChild(el("p", "pgProfile", "Approve makes a Practice assignment for " + r.s + " only: 5 right from the standards bank (" + (s.state === "notyet" ? "On-ramp and On level" : "On level and Stretch") + " problems), worked steps after a miss. It counts toward the lock."));
            const row = el("div", "rdBtns"), msg = el("p", "rdMsg"); msg.setAttribute("role", "status");
            const xcHas = R.extraThisWeek(D.asg, S.period, r.s);
            const go = (xc) => async () => {
                row.querySelectorAll("button").forEach((b) => { b.disabled = true; }); msg.textContent = "Saving…";
                try {
                    const items = await bank(), pool = AA.poolFor(items, M.cls, s.code, s.state);
                    if (pool.length < 3) throw Object.assign(new Error("few"), { code: "the bank has too few problems for " + s.code });
                    const def = AA.makeDef({ cls: M.cls, per: S.period, nm: r.s, code: s.code, text: s.text, state: s.state, latest: s.latest, pool, xc });
                    const saved = await AA.approve(store, rooms, user.uid, def, D.asg, D.rosters[S.period] || []);
                    D.asg = D.asg.filter((a) => a.id !== saved.id).concat([AA.indexEntry(saved)]);
                    row.hidden = true;
                    msg.replaceChildren(document.createTextNode("Assigned" + (xc ? " as extra credit" : "") + ". Code " + saved.code + " · " + r.s.split(" ")[0] + " opens "), (() => { const a = el("a", null, "do.html?c=" + saved.code); a.href = "do.html?c=" + saved.code; a.target = "_blank"; return a; })(), document.createTextNode(" and taps their name. Results show on Assignments."));
                } catch (e) { msg.textContent = "Not assigned (" + ((e && e.code) || "connection") + "). Try again."; row.querySelectorAll("button").forEach((b) => { b.disabled = false; }); }
            };
            const b1 = el("button", "btn go", "Approve practice"); b1.type = "button"; b1.onclick = go(false);
            const b2 = el("button", "btn", xcHas ? "Extra credit used this week" : "Approve as extra credit"); b2.type = "button"; b2.disabled = !!xcHas; b2.onclick = go(true);
            if (xcHas) b2.title = "One extra credit a week for now: " + xcHas.title;
            const b3 = el("button", "btn ghost", "Copy for DeltaMath / Magma"); b3.type = "button";
            b3.onclick = async () => {
                const items = await bank(), cv = AA.copyVersion({ code: s.code, text: s.text, calc, pool: AA.poolFor(items, M.cls, s.code, s.state, 11) }, r.s);
                if (!cv.n) { msg.textContent = "The bank has too few problems for " + s.code + " to make a copy."; return; }
                copyBox(card, cv.text, s.code);
            };
            row.append(b1, b2, b3);
            if (list.length > 1) { const b4 = el("button", "btn ghost", "Another suggestion"); b4.type = "button"; b4.onclick = () => { pickAt.set(r.s, (k + 1) % list.length); paint(); }; row.append(b4); }
            card.append(row, msg);
            if (mine.length) { const o = el("p", "pgProfile"); o.textContent = "Open for " + r.s + " now: " + mine.map((a) => a.title + (a.code ? " (code " + a.code + ")" : "")).join(" · "); card.appendChild(o); }
        };
        paint();
    }
    /* ---------- the foundational track (students Eddie places by hand) ---------- */
    const placeDoc = async (doc, name) => { await store.save("found/" + perKey(S.period), doc); D.found.set(S.period, doc); draw(); if (name && $("kid").open) openKid(model(), name); };
    /** One-student foundational practice on each student's current step; skips a step already open. Returns a summary. */
    async function approveFound(M, who) {
        const RD = M.ready(), done = [], skip = [];
        for (const w of who) {
            const per = w.p || S.period; if (per !== S.period) { skip.push(w.nm + " (open " + per + " period to assign)"); continue; }
            const x = RD.get(w.nm), cur = x && x.ladder && x.ladder.current; if (!cur) { skip.push(w.nm + " (every step Secure)"); continue; }
            const open = FT.openFor(D.asg, per, w.nm, cur.id); if (open) { skip.push(w.nm + " (" + cur.name + " already open, code " + open.code + ")"); continue; }
            const pool = FB.problemsFor(cur.id).map(C_clean);
            const def = AA.makeDef({ cls: M.cls, per, nm: w.nm, code: cur.id, text: cur.name, state: cur.state, latest: cur.latest, pool, fnd: true });
            const saved = await AA.approve(store, rooms, user.uid, def, D.asg, D.rosters[per] || []);
            D.asg = D.asg.filter((a) => a.id !== saved.id).concat([AA.indexEntry(saved)]);
            done.push(w.nm + " " + cur.name + " (code " + saved.code + ")");
        }
        return (done.length ? done.join(", ") : "none made") + (skip.length ? "; skipped " + skip.join(", ") : "");
    }
    /* ---------- last spring's ACAP scores (school data, shown beside the marks, never mixed in) ---------- */
    /* ---------- Magma screeners, BOY vs MOY (district data, shown beside the marks, never mixed in) ---------- */
    function scrPanel(out, M) {
        if (D.scr === undefined) return;
        const sec = el("section", "acPanel scPanel"); out.appendChild(sec);
        if (!D.scr || S.scrLoad) { fileLoad(sec, { title: "Magma screeners (BOY and MOY)", what: "Load the screener file Claude made from Magma (.json). It is saved to your account only, never to the site's code, and students cannot see it. " + SC.ROUGH, clean: SC.cleanScreeners, place: SC.placeScreeners, has: D.scr, path: "acap/screeners", keep: () => { S.scrLoad = false; draw(); }, saved: (d) => { D.scr = d; S.scrLoad = false; draw(); },
            preview: (doc) => Object.entries(doc.periods).map(([p, x]) => p + " " + x.kids.length).join(", ") + " students" }); return; }
        const v = SC.periodScreen(D.scr, S.period);
        const head = el("div", "acHead"); head.appendChild(el("h2", null, "Magma screeners · BOY → MOY"));
        const re = el("button", "btn ghost", "Replace the file"); re.type = "button"; re.onclick = () => { S.scrLoad = true; draw(); }; head.appendChild(re);
        sec.append(head, el("p", "pgNote", SC.ROUGH + " District screeners in Magma" + (D.scr.boyDate ? " (BOY " + fmtDay(D.scr.boyDate) + ", MOY " + fmtDay(D.scr.moyDate) + ")" : "") + ". They never change a mark on this page."));
        if (!v) { sec.appendChild(el("p", "sub", "No screener results for " + S.period + " period in this file.")); return; }
        const big = el("div", "scBig");
        [["BOY", SC.pctTxt(v.boy.overall), v.boy.tested != null ? v.boy.tested + " tested" : ""], ["MOY", SC.pctTxt(v.moy.overall), v.moy.tested != null ? v.moy.tested + " tested" : ""], ["Change", SC.ptsTxt(v.pts) || "–", v.grew + " up · " + v.fell + " down"]]
            .forEach(([k, n, sm], i) => { const t = el("div", "scTile" + (i === 2 ? (v.pts > 0 ? " up" : v.pts < 0 ? " down" : "") : "")); t.append(el("small", null, k), el("b", null, n), el("small", null, sm)); big.appendChild(t); });
        sec.appendChild(big);
        const g = Object.keys(SC.GROUP_WORD).filter((k) => v.groups[k]).map((k) => v.groups[k] + " " + SC.GROUP_WORD[k]); if (g.length) sec.appendChild(el("p", "sub", "Magma's MOY groups: " + g.join(" · ") + "."));
        const sline = (t, list) => { if (list.length) sec.appendChild(el("p", "sub", t + list.map((x) => x.code + " " + SC.pctTxt(x.boy) + " → " + SC.pctTxt(x.moy) + " (" + SC.ptsTxt(x.pts) + ")").join(" · "))); };
        sline("Grew most: ", v.up); sline("Dropped most: ", v.down);
        const det = (title, build) => { const d = el("details", "scMore"); d.appendChild(el("summary", null, title)); build(d); sec.appendChild(d); };
        det("Every standard (" + v.stds.length + ")", (d) => {
            const w = el("div", "gridwrap"), T = el("table", "scTable"), h = el("tr"); ["Standard", "BOY", "MOY", "Change"].forEach((x) => h.appendChild(el("th", null, x))); T.appendChild(h);
            v.stds.forEach((x) => { const tr = el("tr"); tr.append(el("td", null, x.code), el("td", null, x.boy == null ? "not on BOY" : SC.pctTxt(x.boy)), el("td", null, x.moy == null ? "not on MOY" : SC.pctTxt(x.moy)), el("td", x.pts > 0 ? "up" : x.pts < 0 ? "down" : null, SC.ptsTxt(x.pts))); T.appendChild(tr); });
            w.appendChild(T); d.appendChild(w);
        });
        det("Every student (" + v.kids.length + ")", (d) => {
            const w = el("div", "gridwrap"), T = el("table", "scTable"), h = el("tr"); ["Student", "BOY", "MOY", "Change", "Magma group"].concat(D.acap ? ["ACAP last spring"] : []).forEach((x) => h.appendChild(el("th", null, x))); T.appendChild(h);
            v.kids.forEach((k) => {
                const tr = el("tr"), n = el("td"), here = !k.off && (!k.per || k.per === S.period); n.appendChild(here ? nameBtn(M, k.nm) : el("span", null, k.nm + (k.off ? "" : " (now " + k.per + ")"))); const a = D.acap && !k.off ? AP.recOf(D.acap, k.nm, k.per || S.period, D.rosters) : null;
                tr.append(n, el("td", null, k.boy == null ? "not taken" : SC.pctTxt(k.boy) + (k.boyNote ? " *" : "")), el("td", null, k.moy == null ? "not taken" : SC.pctTxt(k.moy)), el("td", k.pts > 0 ? "up" : k.pts < 0 ? "down" : null, SC.ptsTxt(k.pts)), el("td", null, k.group ? SC.GROUP_WORD[k.group] : "–"));
                if (D.acap) tr.appendChild(el("td", null, a ? "Level " + a.perf : "–"));
                if (k.boyNote) tr.title = k.boyNote;
                T.appendChild(tr);
            });
            w.appendChild(T); d.appendChild(w);
            const notes = v.kids.filter((k) => k.boyNote); if (notes.length) d.appendChild(el("p", "sub", "* " + notes.map((k) => k.nm + ": " + k.boyNote).join(" · ")));
        });
        if (v.missing.length) sec.appendChild(el("p", "sub", "MOY not taken yet: " + AP.nameList(v.missing)));
    }
    /* one file box for school-data files (ACAP, screeners): read, check, preview, save to the teacher's own account */
    function fileLoad(sec, o) {
        sec.append(el("h2", null, o.title), el("p", "sub", o.what));
        const inp = el("input"); inp.type = "file"; inp.accept = ".json,application/json"; inp.setAttribute("aria-label", o.title + " file");
        const msg = el("div", "rdMsg"); msg.setAttribute("role", "status");
        const row = el("div", "rdBtns"); row.appendChild(inp);
        if (o.has) { const no = el("button", "btn ghost", "Keep the current file"); no.type = "button"; no.onclick = o.keep; row.appendChild(no); }
        sec.append(row, msg);
        inp.onchange = async () => {
            msg.replaceChildren(); const f = inp.files && inp.files[0]; if (!f) return;
            let raw; try { raw = JSON.parse(await f.text()); } catch (e) { msg.textContent = "That file is not a .json file Anchor Board can read."; return; }
            const line = Object.values(D.rosters).flat().map(String); if (!line.length) { msg.textContent = "Your class lists have not loaded, or there are none yet. Add them on the Rosters page, then load this file again."; return; }
            const { doc, problems } = o.clean(raw, new Set(line)), picks = {};
            if (!doc) { problems.forEach((p) => msg.appendChild(el("p", null, p))); return; }
            const show = () => {   // Dec 31: names go to the rosters' first names; one that could be two students waits for a pick
                const at = o.place(doc, D.rosters, picks), wait = at.asks.filter((q) => picks[q.k] == null); msg.replaceChildren(...problems.map((p) => el("p", null, p)));
                msg.appendChild(el("p", null, "In the file: " + o.preview(at.doc, doc) + "."));
                if (at.off.length) msg.appendChild(el("p", "sub", "Not on any roster (kept by first name, not shown): " + AP.nameList(at.off)));
                const used = new Set(Object.values(picks).filter(Boolean)), rows = asked.length ? asked : (asked = at.asks);
                if (rows.length) {
                    const box = el("div", "fnBox"); box.append(el("b", null, "Pick the student"), el("p", "sub", "It isn't certain which student each of these is. A row you haven't picked is left out."));
                    rows.forEach((q) => {
                        const r = el("label", "fnRow"), sel = el("select"); r.append(el("span", null, q.label), sel);
                        [["-", "Pick the student"], ...q.could.map((x) => [x.per + "|" + x.nm, x.nm + ", " + x.per + " period"]), ["", "Not in my classes (leave out)"]].forEach(([v, t]) => { const op = el("option", null, t); op.value = v; if (v && v !== "-" && used.has(v) && picks[q.k] !== v) op.disabled = true; sel.appendChild(op); });
                        sel.value = picks[q.k] == null ? "-" : picks[q.k]; sel.onchange = () => { if (sel.value === "-") delete picks[q.k]; else picks[q.k] = sel.value; show(); }; box.appendChild(r);
                    });
                    msg.appendChild(box);
                }
                const go = el("button", "btn go", (o.has ? "Replace the saved file" : "Save to my account") + (wait.length ? " (leaves out " + wait.length + ")" : "")); go.type = "button";
                go.onclick = async () => {
                    if (o.has && !confirm("Replace the file saved now with this one?")) return;
                    go.disabled = true; go.textContent = "Saving…";
                    const data = Object.assign({ at: Date.now() }, at.doc);
                    try { await store.save(o.path, data); o.saved(data); }
                    catch (e) { go.disabled = false; go.textContent = "Try again"; msg.appendChild(el("p", null, "Not saved (" + ((e && e.code) || "connection") + ").")); }
                };
                msg.appendChild(go);
            };
            let asked = []; show();
        };
    }
    function acapPanel(out, M) {
        if (D.acap === undefined) return;
        const roster = (D.rosters[S.period] || []).map(String), sec = el("section", "acPanel"); out.appendChild(sec);
        if (!D.acap || S.acapLoad) { acapLoad(sec); return; }
        const v = AP.periodView(D.acap, roster, FT.placedNames(D.found.get(S.period) || null), S.period, D.rosters);
        const head = el("div", "acHead"); head.appendChild(el("h2", null, "Last spring's ACAP · " + (D.acap.test || "school data")));
        const re = el("button", "btn ghost", "Replace the file"); re.type = "button"; re.onclick = () => { S.acapLoad = true; draw(); }; head.appendChild(re);
        sec.append(head, el("p", "pgNote", AP.SCHOOL_NOTE + " Taken last spring, a grade below this class."));
        if (v.twins.length) sec.appendChild(el("p", "sub acTwin", "Two of your students share this first name, and the saved file can't say whose score is whose, so none is shown: " + AP.nameList(v.twins) + " Replace the file to pick."));
        if (!v.have.length) { if (!v.twins.length) sec.appendChild(el("p", "sub", "No students in " + S.period + " period have a score in this file.")); return; }
        const lv = el("div", "acLevels");
        v.levels.forEach((n, i) => { const t = el("div", "acLv acL" + (i + 1)); t.append(el("b", null, String(n)), el("small", null, "Level " + (i + 1))); lv.appendChild(t); });
        sec.appendChild(lv);
        sec.appendChild(el("p", "sub", v.have.length + " of " + roster.length + " with a score · " + Object.keys(AP.QUAD_WORD).filter((q) => v.quads[q]).map((q) => v.quads[q] + " " + AP.QUAD_SHORT[q]).join(" · ")));
        const group = (title, sub, list) => { if (!list.length) return; sec.appendChild(el("h3", null, title)); if (sub) sec.appendChild(el("p", "sub", sub)); const w = el("div", "pgWho"); list.forEach(([nm, note]) => { const b = nameBtn(M, nm); if (note) b.appendChild(el("small", null, note)); w.appendChild(b); }); sec.appendChild(w); };
        group("Close to a level cut", "Within 20 points of a cut on the dashboard. For your eye only: nothing is assigned from this.", v.bubbles.map((k) => [k.nm, AP.bubbleWord(k.bubble)]));
        if (v.unknown.length) sec.appendChild(el("p", "sub", "Close-to-a-cut list not in the scan for: " + AP.nameList(v.unknown)));
        group("Foundational track: worth a look", "Level 1 with low growth last spring. Open a student to place them; nobody is placed from here.", v.consider.map((nm) => [nm, ""]));
        const chk = v.have.filter((k) => k.check).map((k) => k.nm); if (chk.length) sec.appendChild(el("p", "sub", "Check on the dashboard (score and level disagree): " + AP.nameList(chk)));
        if (v.none.length) sec.appendChild(el("p", "sub", "No score in the file: " + AP.nameList(v.none)));
    }
    function acapLoad(sec) {
        fileLoad(sec, { title: "Last spring's ACAP scores", what: "Load the ACAP file Claude made from your school dashboard (.json). It is saved to your account only, never to the site's code, and students cannot see it. " + AP.SCHOOL_NOTE,
            clean: AP.cleanImport, place: AP.placeDoc, has: D.acap, path: "acap/2026", keep: () => { S.acapLoad = false; draw(); }, saved: (d) => { D.acap = d; S.acapLoad = false; draw(); },
            preview: (doc, all) => { const n = {}; doc.kids.forEach((k) => { if (k.per) n[k.per] = (n[k.per] || 0) + 1; }); return all.kids.length + " students · on your rosters: " + (Object.keys(n).sort().map((p) => p + " " + n[p]).join(", ") || "none"); } });
    }
    function foundPanel(out, M) {
        const RD = M.ready(), kids = [...RD.entries()].filter(([, x]) => x && x.ladder);
        out.appendChild(el("h2", null, "Foundational group"));
        if (!kids.length) { out.appendChild(el("p", "sub", "Nobody placed in " + S.period + " period. Open a student and tap “Place on the foundational track” when grade-level work is out of reach. They work one skill at a time and move up only when it's Secure.")); return; }
        out.appendChild(el("p", "sub", "One skill at a time, pounded until Secure (the lock and 80%+), then the next. Practice is 5 right a day from that skill, with worked steps after a miss."));
        const box = el("div", "rdFound");
        kids.forEach(([nm, x]) => {
            const L = x.ladder, row = el("div", "rdFRow"), cur = L.current;
            row.appendChild(nameBtn(M, nm));
            row.appendChild(ladderStrip(L));
            const open = cur && FT.openFor(D.asg, S.period, nm, cur.id);
            row.appendChild(el("small", null, cur ? cur.name + " · " + R.STATE_WORD[cur.state] + (cur.latest != null ? " " + pct(cur.latest) : "") + (cur.lock.met ? "" : " · lock: " + cur.lock.left) + (open ? " · open, code " + open.code : "") : "Every step Secure: ready for grade-level work"));
            box.appendChild(row);
        });
        out.appendChild(box);
        const row = el("div", "rdBtns"), msg = el("p", "rdMsg"); msg.setAttribute("role", "status");
        const go = el("button", "btn go", "Approve today's foundational practice for all " + kids.length); go.type = "button";
        go.onclick = async () => { go.disabled = true; msg.textContent = "Saving…"; try { msg.textContent = "Made: " + (await approveFound(M, kids.map(([nm]) => ({ p: S.period, nm })))) + "."; } catch (e) { msg.textContent = "Not assigned (" + ((e && e.code) || "connection") + "). Try again."; go.disabled = false; } };
        row.appendChild(go); out.append(row, msg);
    }
    function ladderStrip(L) {
        const strip = el("div", "rdLadder");
        L.steps.forEach((s) => { if (s.before) return; const i = el("i", s.state === "secure" ? "rd-s" : L.current && s.id === L.current.id ? "rd-cur" : s.state === "none" ? "rd-0" : s.state === "notyet" ? "rd-n" : "rd-d", s.state === "secure" ? "✓" : ""); i.title = s.name + ": " + R.STATE_WORD[s.state]; strip.appendChild(i); });
        return strip;
    }
    function kidFound(dlg, M, r, x) {
        const doc = D.found.get(S.period) || null, pl = FT.placementOf(doc, r.s), L = x.ladder;
        const sec = el("section", "rdFKid"); dlg.appendChild(sec);
        const sel = el("select"); sel.setAttribute("aria-label", "Start the ladder at");
        FB.LADDER.forEach((s, i) => { const o = el("option", null, (i + 1) + ". " + s.name); o.value = s.id; sel.appendChild(o); });
        sel.value = pl ? pl.start : FB.LADDER[0].id;
        if (!pl) {
            sec.append(el("b", "rdNextH", "Foundational track"), el("p", "pgProfile", "For when grade-level work is out of reach. They work one below-grade skill at a time and only move up when it's Secure. Start at:"));
            const b = el("button", "btn", "Place on the foundational track"); b.type = "button"; b.onclick = () => placeDoc(FT.place(doc, r.s, sel.value), r.s);
            const row = el("div", "rdBtns"); row.append(sel, b); sec.appendChild(row); return;
        }
        sec.classList.add("on");
        const cur = L && L.current;
        sec.append(el("b", "rdNextH", "Foundational track · step " + (cur ? FB.LADDER.findIndex((s) => s.id === cur.id) + 1 : "done") + " of " + FB.LADDER.length));
        if (L) sec.appendChild(ladderStrip(L));
        if (cur) {
            sec.append(el("h3", null, cur.name), el("p", "pgProfile", R.STATE_WORD[cur.state] + (cur.latest != null ? " (" + pct(cur.latest) + " latest)" : "") + ". Secure needs the lock" + (cur.lock.met ? " (met)" : ": " + cur.lock.left) + " and 80%+ latest. It opens up " + cur.helps.join(", ") + "."));
        } else sec.appendChild(el("p", null, "Every step from the start is Secure. Time for grade-level work (Work on next below)."));
        const row = el("div", "rdBtns"), msg = el("p", "rdMsg"); msg.setAttribute("role", "status");
        if (cur) {
            const open = FT.openFor(D.asg, S.period, r.s, cur.id);
            const go = el("button", "btn go", open ? "Open now, code " + open.code : "Approve " + cur.name.toLowerCase() + " practice"); go.type = "button"; go.disabled = !!open;
            go.onclick = async () => { go.disabled = true; msg.textContent = "Saving…"; try { msg.textContent = "Made: " + (await approveFound(M, [{ p: S.period, nm: r.s }])) + "."; } catch (e) { msg.textContent = "Not assigned (" + ((e && e.code) || "connection") + ")."; go.disabled = false; } };
            const cp = el("button", "btn ghost", "Copy for DeltaMath / Magma"); cp.type = "button";
            cp.onclick = () => { const cv = AA.copyVersion({ code: cur.name, text: "", calc: "", pool: FB.problemsFor(cur.id).map(C_clean) }, r.s); copyBox(sec, cv.text, cur.name); };
            row.append(go, cp);
        }
        const mv = el("button", "btn ghost", "Start at"); mv.type = "button"; mv.onclick = () => placeDoc(FT.place(doc, r.s, sel.value), r.s);
        const off = el("button", "btn ghost", "Take off the track"); off.type = "button"; off.onclick = () => placeDoc(FT.unplace(doc, r.s), r.s);
        row.append(sel, mv, off); sec.append(row, msg);
    }
    function copyBox(card, text, code) {
        const old = card.querySelector(".rdCopy"); if (old) old.remove();
        const box = el("div", "rdCopy"), ta = el("textarea"); ta.value = text; ta.rows = 14; ta.readOnly = true; ta.setAttribute("aria-label", "Practice for " + code + " to paste into DeltaMath or Magma Math");
        const b = el("button", "btn ghost", "Copy"); b.type = "button";
        b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch (e) { ta.select(); b.textContent = "Press Ctrl+C"; } };
        box.append(el("small", null, "One worked example, the problems, then the answer key (keep the key for yourself). Paste into a DeltaMath custom problem set or a Magma Math assignment."), ta, b);
        card.appendChild(box);
    }
    function kidStudent(dlg, M, r) {
        const sum = studentSummary(r, M.cut, (code) => stdLine(M, code)), box = el("div", "pgStu");
        box.appendChild(el("p", "pgStuHi", "Here's your progress, " + r.s.split(" ")[0] + "."));
        if (sum.goal) {   // never a zero to stare at: before any growth, the goal is shown as a goal
            const g = el("div", "pgStuGoal");
            if (sum.goal.earned > 0) { g.append(el("b", null, sum.goal.earned + " / " + sum.goal.need), el("span", null, "growth points toward your goal")); g.appendChild(meter(sum.goal.earned, sum.goal.need, "Growth toward your goal")); }
            else g.append(el("b", null, "+" + sum.goal.need), el("span", null, "points is your growth goal from where you started. Every activity counts toward it."));
            box.appendChild(g);
        }
        if (r.sets.length > 1) box.appendChild(lineChart(r.sets.map((x) => ({ d: x.d, v: x.v, label: x.title })), { title: "Your scores", h: 180 }));
        const ul = el("ul", "pgStuList"); sum.lines.forEach((t) => ul.appendChild(el("li", null, t))); box.appendChild(ul);
        if (sum.got.length) { box.appendChild(el("h3", null, "You've got these")); const w = el("div", "pgStuStd"); sum.got.forEach((x) => { const d = el("div", "ok"); d.append(el("b", null, "✓ " + x.code), el("small", null, x.text)); w.appendChild(d); }); box.appendChild(w); }
        if (sum.work.length) { box.appendChild(el("h3", null, "Working on")); const w = el("div", "pgStuStd"); sum.work.forEach((x) => { const d = el("div", "work"); d.append(el("b", null, "→ " + x.code), el("small", null, x.text)); w.appendChild(d); }); box.appendChild(w); }
        box.appendChild(el("p", "sub", "For a one-on-one on your Chromebook. It shows only this student and never a rank or a lower number."));
        dlg.appendChild(box);
    }
    $("kid").addEventListener("click", (e) => { if (e.target === $("kid")) $("kid").close(); });   // tap outside to close

    draw();
}

/** ?demo: assignments are "saved" in this tab only. */
function memRooms() {
    const docs = new Map();
    return { get: async (p) => (docs.has(p) ? JSON.parse(JSON.stringify(docs.get(p))) : null), save: async (p, d) => { docs.set(p, JSON.parse(JSON.stringify(d))); } };
}

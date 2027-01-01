/* ==========================================
   Anchor Board — edTPA evidence (edtpa.html, Dec 21, 2026). Rules: js/edtpaCore.js.
   Six parts: the lessons, one class test, three focus students, results after reteaching, key words, video prep
   (permission counts and a clip log; no video, file or link is ever stored). Each prints on its own.
   Reads (never writes): rosters/all, the approved weeks and their plans, asg/index, the picked test and its corrections
   (asg/a_<id>), and those students' answers, work and notes (asg/{code}/p, /w, /f). Part 4 also reads
   the later test he picks and the after-class logs (evidence/{day}, the STEM Evidence page) for those school days.
   Writes only edtpa/main: which lessons, papers, tests, question types, students and words he picked or marked,
   permission counts and clip notes.
   No student name is printed: students print as A, B and C, and names in his notes print as [name].
   ?demo: a made-up class in this tab only, nothing is saved.
========================================== */
import * as P from "./edtpaCore.js?v=10";
import * as C from "./assignCore.js?v=56";
import * as Sync from "./asgSync.js?v=41";
import * as W from "./padWork.js?v=5";
import { drawPaper } from "./padPaper.js?v=1";
import { drawInk } from "./inkSmooth.js?v=1";
import { contentOf, fx } from "./stdContent.js?v=2";
import { STANDARDS } from "../data/standards.js?v=68";
import { rich, DAYS } from "./weekSheets.js?v=70";
import { papersFor } from "./weekPapers.js?v=10";
import { printPapers } from "./weekPack.js?v=15";
import { watchPrivateWeeks, savedWeeks } from "./weeksLive.js?v=59";
import { isSchoolDay } from "./schoolCal.js?v=59";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const day = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const when = (ms) => (ms ? new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");
const kids = (n) => n + (n === 1 ? " student" : " students");
const math = (tag, cls, text) => { const e = el(tag, cls); e.append(rich(text)); return e; };
const remember = (v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-edtpa-step"); localStorage.setItem("anchorboard-edtpa-step", v); } catch { /* storage off */ } return null; };
const STEPS = [["les", "1. Lessons"], ["test", "2. Class test"], ["kids", "3. Focus students"], ["after", "4. After reteaching"], ["words", "5. Key words"], ["video", "6. Video"]];
const RETEACH_DAYS = 30;   // how long after the test the after-class logs are read

export async function mountEdtpa() {
    const demo = new URLSearchParams(location.search).has("demo");
    if (!demo) await import("./caleraOnly.js?v=1");
    const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=63");
    const { WEEKS: PUB, PERIODS: PER } = demo ? await import("./edtpaDemo.js?v=3") : await import("../data/weeks.js?v=64");
    const CLS = Object.fromEntries(PER), status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
    const user = await store.ready(); if (!user) { location.replace("login.html"); return; }
    const rooms = demo ? await (await import("./edtpaDemo.js?v=3")).seed(store) : store.rooms;
    $("who").textContent = demo ? "Sample class, nothing is saved" : "For teachers";

    const D = { doc: null, rosters: {}, weeks: demo ? PUB : savedWeeks(PUB, user.uid), plans: {}, index: null, defs: new Map(), raw: new Map(), kid: new Map(), logs: new Map() };
    let step = STEPS.some(([k]) => k === remember()) ? remember() : "les", older = false; const inks = new Set();   // inks: work pictures he checked for names, this visit only
    // a redraw from loading data waits while a dropdown is open or he is typing (it would close it or move the cursor)
    let drawT = 0, openSel = false; const typing = () => { const a = document.activeElement; return !!a && a.matches("main input[type=text], main input[type=number], main textarea"); }, busy = () => openSel || typing();
    const soon = () => { clearTimeout(drawT); drawT = setTimeout(() => (busy() ? soon() : draw()), busy() ? 300 : 40); };
    document.addEventListener("pointerdown", (e) => { openSel = e.target.tagName === "SELECT"; }, true);
    ["change", "focusout", "keydown"].forEach((t) => document.addEventListener(t, () => { openSel = false; }, true));

    // ---------- saving ----------
    let dirty = false, saveT = 0;
    async function flush() { clearTimeout(saveT); if (!dirty) return; dirty = false;
        try { await store.save("edtpa/main", Object.assign(JSON.parse(JSON.stringify(D.doc)), { at: Date.now() })); if (!dirty) status(demo ? "Sample data" : "Saved", "ok"); }
        catch { dirty = true; status("Not saved. Check your wifi; it will try again.", "bad"); saveT = setTimeout(flush, 8000); } }
    const quiet = () => { dirty = true; if (!demo) status("Saving…"); clearTimeout(saveT); saveT = setTimeout(flush, 900); };   // typing: save, but leave the page as it is
    const touch = () => { quiet(); draw(); };
    addEventListener("pagehide", flush); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

    // ---------- loading ----------
    store.watch("edtpa/main", (s) => { if (s.pending || dirty || (s.fromCache && !s.exists)) return; D.doc = P.cleanDoc(s.exists ? s.data : null); status(demo ? "Sample data" : "Live", "ok"); soon(); }, () => status("Could not load your picks", "bad"));
    store.watch("rosters/all", (s) => { if (s.pending) return; D.rosters = (s.exists && s.data && s.data.periods) || {}; soon(); }, () => {});
    store.watch("asg/index", (s) => { if (s.pending) return; D.index = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id); soon(); }, () => { D.index = D.index || []; status("Could not load your tests", "bad"); soon(); });
    const plansAsked = new Set(), askPlans = () => D.weeks.forEach((w) => { if (!w._private && !demo) return; if (plansAsked.has(w.id)) return; plansAsked.add(w.id); store.watch("plans/" + w.id, (s) => { if (s.pending) return; D.plans[w.id] = s.exists ? s.data : null; soon(); }, () => {}); });
    if (!demo) watchPrivateWeeks(store, PUB, (list) => { D.weeks = list; askPlans(); soon(); }); askPlans();
    const getDef = (id) => { if (!id) return null; if (!D.defs.has(id)) { D.defs.set(id, null); store.watch("asg/a_" + id, (s) => { if (s.pending || (s.fromCache && !s.exists)) return; const d = s.exists && s.data && s.data.skills ? s.data : false; D.defs.set(id, d); if (d && d.code) entries(d); soon(); }, () => { D.defs.set(id, false); soon(); }); } return D.defs.get(id); };
    function entries(d) { if (D.raw.has(d.id)) return; D.raw.set(d.id, null); rooms.watchAll("asg/" + d.code + "/p", (l) => { D.raw.set(d.id, l); soon(); }, () => { D.raw.set(d.id, D.raw.get(d.id) || false); soon(); }); }
    const rowsOf = (d) => { const raw = D.raw.get(d.id); if (!raw) return null; return Sync.scoreDef(d, C.renumber(raw, Sync.namesFor(D.rosters, d)), D.rosters); };
    /** A student's own work and notes on one assignment, read once per visit (again when they add a device). */
    function own(d, r) {
        const id = d.id + "|" + r.key + "|" + r.ids.join(); if (D.kid.has(id)) return D.kid.get(id);
        D.kid.set(id, null); const get = (x) => Promise.all(r.ids.filter((dev) => !String(dev).startsWith("ext-")).map((dev) => rooms.get("asg/" + d.code + "/" + x + "/" + dev)));
        Promise.all([get("w"), get("f")]).then(([w, f]) => D.kid.set(id, { w: P.newest(w, "w"), m: P.newest(f, "m"), sb: P.newest(f, "sb") }), () => D.kid.set(id, false)).then(soon);
        return null;
    }

    // ---------- what is picked ----------
    const per = () => (CLS[D.doc.per] ? D.doc.per : (PER.find(([, c]) => c === "8th") || PER[0])[0]);
    const lessons = () => P.lessonsOf(D.weeks, D.plans, CLS[per()], isSchoolDay, D.doc.les);
    const stdText = (code) => { const s = ((STANDARDS[CLS[per()]] || {}).standards || []).find((x) => x.code === code); return s ? s.text : ""; };
    /** The picked test, scored. { none } nothing picked, { wait }, { err } or { d, rows, A }. */
    function test() {
        const list = P.testsFor(D.index, per()), id = list.some((m) => m.id === D.doc.asg) ? D.doc.asg : ""; if (!id) return { none: 1, list };
        const d = getDef(id); if (d === null) return { wait: 1, list, id }; if (!d) return { err: 1, list, id };
        const raw = D.raw.get(id); if (raw === null || raw === undefined) return { wait: 1, list, id }; if (raw === false) return { err: 1, list, id };
        const rows = rowsOf(d); return { list, id, d, rows, A: P.analyze(d, rows, per(), D.doc.tags[id]) };
    }
    const say = (e, t, cls) => e.append(el("p", cls || "tpNote", t));
    const card = (h, note) => { const c = el("section", "tpCard"); c.append(el("h2", null, h)); if (note) say(c, note); return c; };
    function printRow(label, papers, title, off) {
        const r = el("div", "tpRow"), b = btn("btn go", label, async () => { b.disabled = true; try { await printPapers(null, papers(), title); } finally { b.disabled = false; } });
        b.disabled = !!off; b.dataset.k = "print"; r.append(b, el("span", "tpNote", off || "Pick Save as PDF in the print window.")); return r;
    }

    // ---------- 1. lessons ----------
    /** Student papers for the picked lessons: day papers on by default, the week's shared papers and modified ones off. Never a key or a sub plan. */
    function materials(L) {
        const cid = CLS[per()], out = [], seen = new Set();
        L.forEach((x) => { if (seen.has(x.week.id)) return; seen.add(x.week.id); const at = new Set(L.filter((y) => y.week.id === x.week.id).map((y) => y.i));
            papersFor(x.week, cid).forEach((p) => { if (p.key || p.id.startsWith("sub") || p.id === "sudoku") return; const m = /^(\d) /.exec(p.pre), i = m ? +m[1] - 1 : -1; if (i >= 0 && !at.has(i)) return;
                const id = x.week.id + "|" + p.id, set = D.doc.mats[id]; out.push({ id, p, i, week: x.week, on: set != null ? !!set : i >= 0 && !p.alt }); }); });
        return out;
    }
    function drawLessons(out) {
        const all = lessons(), run = P.checkRun(D.doc.seg, all), c = card("Pick your lessons", "3 to 5 lessons in a row that build toward one big idea.");
        c.append(el("p", run.gap ? "tpWarn" : "tpNote", run.say));
        const weeks = [...new Set(all.map((x) => x.week.id))].reverse(), keep = weeks.filter((w, j) => older || j < 3 || D.doc.seg.some((s) => s.startsWith(w + "|")));
        if (!weeks.length) say(c, "No approved weeks for this class yet.");
        keep.forEach((id) => { const l = all.filter((x) => x.week.id === id), w = el("div", "tpWk"), g = el("div", "tpDays"); w.append(el("b", null, l[0].label + (l[0].week.dates ? ", " + l[0].week.dates : "")), g);
            l.forEach((x) => { const on = D.doc.seg.includes(x.id), b = btn("tpDay", null, () => { if (!on && D.doc.seg.length >= P.MAX_LESSONS) { status("5 lessons is the most edTPA takes.", "bad"); return; } D.doc.seg = on ? D.doc.seg.filter((y) => y !== x.id) : D.doc.seg.concat(x.id); touch(); });
                b.dataset.k = x.id; b.setAttribute("aria-pressed", String(on)); b.append(el("b", null, DAYS[x.i].slice(0, 3) + " " + day(x.iso)), el("span", null, x.short)); g.append(b); }); c.append(w); });
        if (weeks.length > keep.length) { const r = el("div", "tpRow"); r.append(btn("btn ghost", "Show older weeks", () => { older = true; draw(); })); c.append(r); }
        out.append(c);
        const L = all.filter((x) => D.doc.seg.includes(x.id)); if (!L.length) return;
        const p = card("Your lesson packet", "What your plan says for each day, then the student papers you check. Keys never print here."), mats = materials(L);
        L.forEach((x) => { const s = el("div", "tpLes"); s.append(el("b", null, DAYS[x.i] + ", " + day(x.iso) + ": " + x.title)); if (x.lt) s.append(math("p", null, x.lt));
            s.append(el("p", "stds", x.stds.length ? (x.own ? "" : "Week's standards: ") + x.stds.join(", ") : "No standard picked in this plan."));
            s.append(fixLesson(x));
            const m = mats.filter((y) => y.week.id === x.week.id && y.i === x.i); m.forEach((y) => s.append(check(y))); if (!m.length) say(s, "No student papers saved for this day."); p.append(s); });
        const wk = mats.filter((y) => y.i < 0); if (wk.length) { const s = el("div", "tpLes"); s.append(el("b", null, "Papers for the whole week")); wk.forEach((y) => s.append(check(y, new Set(wk.map((z) => z.week.id)).size > 1))); p.append(s); }
        say(p, "edTPA takes up to 5 extra pages of materials per lesson. Your lesson plans also need your teaching strategies and supports, which aren't saved here.");
        p.append(printRow("Print the lesson packet", () => L.flatMap((x) => [{ id: "les", file: x.title, build: () => lessonSheet(x) }].concat(mats.filter((y) => y.on && y.week.id === x.week.id && y.i === x.i).map(paper))).concat(wk.filter((y) => y.on).map(paper)), "edTPA Lessons", run.ok ? "" : run.say)); out.append(p);
    }
    const fixing = new Set();   // lessons whose title and target are open to retype, this visit only
    /** Retype a day's title or learning target for the packet. The saved week and the board stay as they are. */
    function fixLesson(x) {
        const w = el("div"), open = fixing.has(x.id), b = btn("btn ghost", open ? "Done" : "Change title or target", () => { if (open) fixing.delete(x.id); else fixing.add(x.id); draw(); }); b.dataset.k = "fx" + x.id;
        if (open) { say(w, "This changes your edTPA packet only, not the board or your saved week. Clear a box to go back to the plan."); [["t", "Title", x.title, 120], ["lt", "Learning target", x.lt, 300]].forEach(([k, label, val, max]) => { const l = el("label", "field tpFix"), i = el("textarea"); i.rows = k === "t" ? 1 : 2; i.maxLength = max; i.value = val; i.dataset.k = "f" + k + x.id; i.oninput = () => { const o = Object.assign({ t: "", lt: "" }, D.doc.les[x.id]); o[k] = i.value.trim() === x.plan[k] ? "" : i.value; D.doc.les[x.id] = o; quiet(); }; l.append(el("span", null, label), i); w.append(l); }); }
        const r = el("div", "tpRow"); r.append(b); w.append(r); return w;
    }
    const paper = (y) => ({ id: y.p.id, file: y.p.file, build: () => y.p.build(y.week) });
    function check(y, showWeek) { const l = el("label", "tpChk"), i = el("input"); i.type = "checkbox"; i.checked = y.on; i.dataset.k = "m" + y.id; i.onchange = () => { D.doc.mats[y.id] = i.checked ? 1 : 0; touch(); }; l.append(i, y.p.label + (showWeek ? ", " + y.week.label : "")); return l; }
    const sheet = (title, sub) => { const s = el("section", "sheet"); s.append(el("h1", "sh-title", title)); if (sub) s.append(el("p", "sh-sub", sub)); return s; };
    const list = (s, h, items) => { if (!items.length) return; s.append(el("h2", null, h)); const u = el("ul"); items.forEach((t) => u.append(math("li", null, t))); s.append(u); };
    function lessonSheet(x) {
        const s = sheet(x.title, DAYS[x.i] + ", " + day(x.iso));
        if (x.lt) { s.append(el("h2", null, "Learning target"), math("p", null, x.lt)); }
        list(s, x.own ? "Standards" : "Standards for the week", x.stds.map((c) => c + (stdText(c) ? ": " + stdText(c) : ""))); list(s, "Agenda", x.agenda); list(s, "Materials", x.supplies); return s;
    }

    // ---------- 2. the class test ----------
    const pct = (v) => C.pct(v), name = (m) => [m.title, when(m.opened || m.at), P.fewOf(m, D.rosters)].filter(Boolean).join(", ");
    function testPick(c, T) {
        const l = el("label", "field"), s = el("select"); s.dataset.k = "asg"; l.append(el("span", null, "Test or quiz"), s);
        [["", T.list.length ? "Pick one" : "No online tests for this period yet"]].concat(T.list.map((m) => [m.id, name(m)])).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.append(o); });
        s.value = T.id || ""; s.onchange = () => { D.doc.asg = s.value; touch(); }; c.append(l);
        if (T.wait) say(c, "Loading the results…"); if (T.err) say(c, "Couldn't load this test's results. Check your wifi and reload.", "tpWarn");
    }
    const wrongText = (q) => (q.versions > 1 ? "Students had different numbers on this one." : "");
    function drawTest(out) {
        const T = test(), c = card("Pick one whole-class test", D.index ? "A test or quiz the whole class took on AnchorBoard. Results are first tries, before corrections." : "Loading your tests…"); testPick(c, T); out.append(c); if (!T.A) return;
        const A = T.A; if (!A.n) { say(c, "Nobody in " + per() + " period has finished this one yet."); return; }
        if (A.open) say(c, kids(A.open) + " started but didn't turn it in, so they aren't counted.", "tpWarn");
        const nums = el("div", "tpNums"), num = (t, v, s) => { const n = el("div", "tpNum"); n.append(el("p", null, t), el("strong", null, v), el("p", null, s)); nums.append(n); };
        num("First try average", pct(A.avg), kids(A.n)); if (A.after) num("After corrections", pct(A.after.avg), "Same " + kids(A.n) + ", " + A.after.up + " raised their grade");
        num("80% and up", String(A.band.top), "of " + kids(A.n)); num("50 to 79%", String(A.band.mid), "of " + kids(A.n)); num("Under 50%", String(A.band.low), "of " + kids(A.n));
        c.append(el("h3", null, "Whole class"), nums);
        const k = card("Results by type of thinking", "You decide what each question measures. edTPA wants one assessment that covers all three."), kn = el("div", "tpNums");
        A.kinds.forEach((x) => { const n = el("div", "tpNum"); n.append(el("p", null, x.label), el("strong", null, pct(x.pct)), el("p", null, x.qs ? x.qs + (x.qs === 1 ? " question, " : " questions, ") + kids(A.n) : "No question marked yet")); kn.append(n); });
        k.append(kn); if (A.untagged) say(k, A.untagged + (A.untagged === 1 ? " question isn't" : " questions aren't") + " marked yet.");
        A.qs.forEach((q) => { const b = el("div", "tpQ"), h = el("div", "tpQh"), t = el("div", "tabs"); t.setAttribute("role", "group"); t.setAttribute("aria-label", "Question " + (q.k + 1) + " measures");
            P.KINDS.forEach((x) => { const y = btn(null, x.label, () => { const o = Object.assign({}, D.doc.tags[T.id]); if (o[q.k] === x.v) delete o[q.k]; else o[q.k] = x.v; D.doc.tags[T.id] = o; touch(); }); y.dataset.k = "t" + q.k + x.v; y.setAttribute("aria-pressed", String(q.kind === x.v)); t.append(y); });
            h.append(el("b", null, "Q" + (q.k + 1) + (q.std ? " · " + q.std : "") + (q.bonus ? " · bonus" : "") + " · " + q.right + " of " + q.n + " right"), t); b.append(h); if (q.item) b.append(math("p", "tpQt", q.item.q));
            const bar = el("div", "tpBar"), i = el("i"); i.style.width = Math.round((q.pct || 0) * 100) + "%"; bar.append(i); b.append(bar); missed(b, q, 3); k.append(b); });
        k.append(printRow("Print the test and results", () => [{ id: "t", file: "Test", build: () => blankSheet(T.d, A) }, { id: "r", file: "Results", build: () => resultSheet(T.d, A) }], "edTPA Assessment")); out.append(k);
    }
    /** Wrong answers for one question, most common first. */
    function missed(b, q, max) {
        const u = el("ul"), add = (n, t) => { const li = el("li", null, n + " "); li.append(t); u.append(li); };
        q.wrong.slice(0, max).forEach((w) => { const t = el("span"); t.append(rich(w.y)); if (q.versions > 1 && w.item) t.append(". Correct: ", rich(String(w.item.a)), ". Their question: ", rich(w.item.q)); add(w.n + (w.n === 1 ? " student answered" : " students answered"), t); });
        const rest = q.wrong.slice(max).reduce((s, w) => s + w.n, 0); if (rest) add(rest, "gave other wrong answers"); if (q.blank) add(q.blank, "left it blank"); if (q.unseen) add(q.unseen, "missed it on paper or in another app, so the answer isn't saved"); if (q.part) add(q.part, "got part credit");
        if (u.children.length) b.append(u); if (wrongText(q)) say(b, wrongText(q));
    }
    const LET = "ABCDEFGH", choices = (s, it) => (it.ch || []).forEach((x, i) => s.append(math("p", null, LET[i] + ") " + x)));
    function blankSheet(d, A) {
        const s = sheet(d.title, "Blank assessment, " + C.testTotal(d.skills) + " points" + (C.bonusTotal(d.skills) ? " plus " + C.bonusTotal(d.skills) + " bonus" : ""));
        A.qs.forEach((q) => { if (!q.item) return; const b = el("div", "tpPq"), p = el("p"); p.append(el("b", null, (q.k + 1) + ". "), rich(q.item.q), " (" + q.w + (q.w === 1 ? " point" : " points") + (q.bonus ? ", bonus" : "") + ")"); b.append(p); choices(b, q.item); if (wrongText(q)) b.append(el("p", "sh-sub", wrongText(q) + " This is one version.")); s.append(b); }); return s;
    }
    function table(s, head, rows) { const t = el("table", "tpT"), tr = (l, tag) => { const r = el("tr"); l.forEach((x) => { const c = el(tag); c.append(x instanceof Node ? x : String(x)); r.append(c); }); t.append(r); }; tr(head, "th"); rows.forEach((r) => tr(r, "td")); s.append(t); }
    function resultSheet(d, A) {
        const s = sheet("Class results: " + d.title, kids(A.n) + ". First tries, before corrections.");
        table(s, ["First try average", "80% and up", "50 to 79%", "Under 50%"].concat(A.after ? ["After corrections"] : []), [[pct(A.avg), A.band.top, A.band.mid, A.band.low].concat(A.after ? [pct(A.after.avg) + " (" + A.after.up + " raised their grade)"] : [])]);
        const K = A.kinds.filter((x) => x.qs); if (K.length) { s.append(el("h2", null, "By type of thinking")); table(s, ["Type", "Questions", "Average right"], K.map((x) => [x.label, A.qs.filter((q) => q.kind === x.v && !q.bonus).map((q) => q.k + 1).join(", "), pct(x.pct)])); }
        s.append(el("h2", null, "By question")); table(s, ["#", "Standard", "Type", "Right", "Points", "What students who missed it did"], A.qs.map((q) => { const w = el("div"); missed(w, q, 4); return [q.k + 1, q.std || "–", (P.KINDS.find((x) => x.v === q.kind) || { label: "–" }).label, q.right + " of " + q.n + " (" + pct(q.pct) + ")", q.w + (q.bonus ? " bonus" : ""), w]; })); return s;
    }

    // ---------- 3. focus students ----------
    function drawKids(out) {
        const T = test(), c = card("Pick three students", "You choose who shows the patterns you saw. At least one needs an identified learning need; keep that detail out of AnchorBoard."); out.append(c);
        if (!T.A) { testPick(c, T); return; }
        const rows = T.rows.filter((r) => r.per === per() && C.finished(T.d, r)).sort((a, b) => a.nm.localeCompare(b.nm)), fk = T.id + "|" + per(), pick = D.doc.focus[fk] || ["", "", ""], w = el("div", "tpWho");
        P.LETTERS.forEach((L, i) => { const l = el("label", "field"), s = el("select"); s.dataset.k = "f" + i; l.append(el("span", null, "Student " + L), s);
            [["", "Pick a student"]].concat(rows.filter((r) => { const k = C.markKey(r); return k === pick[i] || !pick.includes(k); }).map((r) => [C.markKey(r), r.nm + ", " + pct(r.grade)])).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.append(o); });
            s.value = pick[i]; s.onchange = () => { const n = pick.slice(); n[i] = s.value; D.doc.focus[fk] = n; touch(); }; w.append(l); });
        c.append(w); say(c, T.d.title + ", first try scores. Names show here only. They print as Student A, B and C."); c.lastChild.style.marginTop = "12px";
        const fixDef = T.d.fixId ? getDef(T.d.fixId) : false, fixRows = fixDef ? rowsOf(fixDef) : null, picked = P.LETTERS.map((L, i) => ({ L, row: rows.find((r) => C.markKey(r) === pick[i]) })).filter((x) => x.row), ready = [];
        const names = (D.rosters[per()] || []).concat(rows.map((r) => r.nm)); let bad = false;
        picked.forEach(({ L, row }) => {
            const k = card("Student " + L + ": " + pct(row.grade) + " first try"), mine = own(T.d, row), fr = fixRows && fixRows.find((r) => C.markKey(r) === C.markKey(row) && r.started), fo = fr ? own(fixDef, fr) : null; out.append(k);
            const fixWait = T.d.fixId && (fixDef === null || (fixDef && D.raw.get(fixDef.id) == null) || (fr && fo === null));
            if (mine === null || fixWait) { say(k, "Loading their work…"); return; }
            if (mine === false || fo === false || (fixDef && D.raw.get(fixDef.id) === false) || (T.d.fixId && fixDef === false)) { bad = true; say(k, "Couldn't load all of their work. Check your wifi and reload.", "tpWarn"); return; }
            const S = P.studentWork(Object.assign({ def: T.d, row }, mine), fr ? Object.assign({ row: fr }, fo) : null), nf = S.reduce((n, q) => n + q.fb.length, 0);
            say(k, nf ? nf + (nf === 1 ? " note" : " notes") + " you sent this student." : "You haven't sent this student a note on this test. edTPA needs the actual feedback you gave. Notes on paper aren't saved here.", nf ? "tpNote" : "tpWarn");
            S.forEach((q) => k.append(question(q, names, L + "|" + fk + "|" + C.markKey(row), true))); ready.push({ L, row, S });
        });
        if (picked.length) out.append((() => { const p = card("Print their work", "Each student starts on a new page. A work picture prints only after you check it for a name."); p.append(printRow("Print the students' work", () => ready.map((x) => ({ id: x.L, file: "Student " + x.L, build: () => kidSheet(T.d, x, names, fk) })), "edTPA Focus Students", bad || ready.length < picked.length ? "Waiting for their work to load." : picked.length < 3 ? "Pick " + (3 - picked.length) + " more." : "")); return p; })());
    }
    /** One question of one student, on screen or on paper. Pictures need his check before they print. */
    function question(q, names, tag, screen) {
        const b = el("div", screen ? "tpQ" : "tpPq"), h = el("p", "tpQt"); h.append(el("b", null, "Q" + (q.k + 1) + (q.std ? " (" + q.std + ")" : "") + ": "), q.item ? rich(q.item.q) : ""); b.append(h);
        const a = el("p"); a.append(el("b", null, q.ok ? "Right. " : q.y || q.unseen ? "Not right. " : "Left blank. ")); if (q.y) a.append("Their answer: ", rich(q.y), ". "); if (q.unseen) a.append("Their answer isn't saved. "); if (!q.ok && q.item) a.append("Correct answer: ", rich(String(q.item.a)), "."); b.append(a);
        [["w", "Their work on the test", q.work], ["x", "Their work on the corrections", q.fixWork]].forEach(([id, label, e]) => { const src = e && ink(e); if (!src) return; const key = tag + "|" + q.k + id; if (!screen && !inks.has(key)) return;
            b.append(el("p", null, label)); const im = el("img", "tpInk"); im.src = src; im.alt = label + ", question " + (q.k + 1); b.append(im);
            if (screen) { const l = el("label", "tpChk"), i = el("input"); i.type = "checkbox"; i.checked = inks.has(key); i.dataset.k = "i" + key; i.onchange = () => { if (i.checked) inks.add(key); else inks.delete(key); }; l.append(i, "No name on it. Print this picture."); b.append(l); } });
        q.fb.forEach((f) => { const t = P.scrub(f.t, names), n = el("div", screen ? "tpFb" : "tpPfb"); n.append(el("b", null, "My feedback: "), t); if (screen) n.append(el("small", null, f.where + (f.at ? ", " + when(f.at) : ""))); else n.append(" (" + f.where.toLowerCase() + (f.at ? ", " + when(f.at) : "") + ")"); b.append(n); });
        if (q.why) b.append(el("p", null, "Student wrote after seeing it: " + q.why.c + ". Next time I will " + P.scrub(q.why.t, names).replace(/^next time i will\s*/i, "")));
        if (q.fixed != null) b.append(el("p", null, q.fixed ? "Fixed it on corrections." : "Hasn't fixed it on corrections yet.")); return b;
    }
    function kidSheet(d, x, names, fk) { const s = sheet("Student " + x.L, d.title + ". " + pct(x.row.grade) + " on the first try."); x.S.forEach((q) => s.append(question(q, names, x.L + "|" + fk + "|" + C.markKey(x.row), false))); return s; }
    const inkOf = new WeakMap();
    /** The final pad as a picture, cropped to the ink (as on the Assignments page). "" when nothing was drawn. */
    function ink(entry) {
        if (inkOf.has(entry)) return inkOf.get(entry); const ops = W.decode(entry.o), ss = W.strokesAt(ops), pts = ss.filter((s) => !s.e).flatMap((s) => s.p); let url = "";
        if (pts.length) {
            const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), lo = (l) => l.reduce((a, b) => Math.min(a, b), Infinity), hi = (l) => l.reduce((a, b) => Math.max(a, b), 0), x0 = Math.max(0, lo(xs) - 24), y0 = Math.max(0, lo(ys) - 24), w = Math.max(200, hi(xs) + 24 - x0), h = Math.min(2400, Math.max(100, hi(ys) + 24 - y0));
            const c = el("canvas"), g = c.getContext("2d"); c.width = w; c.height = h; g.lineCap = g.lineJoin = "round"; g.translate(-x0, -y0);
            ss.forEach((s) => { g.globalCompositeOperation = s.e ? "destination-out" : "source-over"; g.globalAlpha = s.h ? 0.35 : 1; drawInk(g, { pts: s.p, w: s.w, kind: s.e ? "eraser" : s.h ? "hi" : "pen", color: s.c }); });
            const o = el("canvas"), p = o.getContext("2d"); o.width = w; o.height = h; p.fillStyle = "#fff"; p.fillRect(0, 0, w, h); const pk = W.paperAt(ops); if (pk !== "grid") { p.save(); p.translate(-x0, -y0); drawPaper(p, pk, 2000, 2400, true); p.restore(); } p.drawImage(c, 0, 0); url = o.toDataURL("image/png");
        }
        inkOf.set(entry, url); return url;
    }

    // ---------- 4. after reteaching ----------
    /** The focus students he picked for this test: [{ L, key }]. */
    const focusOf = (T) => (D.doc.focus[T.id + "|" + per()] || []).map((key, i) => ({ L: P.LETTERS[i], key })).filter((x) => x.key);
    const isoOf = (ms) => { const t = new Date(ms); return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); };
    /** The after-class logs from the first picked lesson (or the test) to 30 days after the test. Read once, only for this part. */
    function reteachLogs(T) {
        const t0 = +T.d.opened || +T.d.at || Date.now(), test = isoOf(t0), first = lessons().filter((x) => D.doc.seg.includes(x.id)).map((x) => x.iso)[0], from = first && first < test && first >= isoOf(t0 - RETEACH_DAYS * 864e5) ? first : test, end = Math.min(Date.now(), t0 + RETEACH_DAYS * 864e5), docs = {}; let wait = false, bad = false;
        const t = new Date(from + "T12:00:00"); for (; isoOf(t.getTime()) <= isoOf(end); t.setDate(t.getDate() + 1)) {
            const iso = isoOf(t.getTime()); if (!isSchoolDay(iso)) continue;
            if (!D.logs.has(iso)) { D.logs.set(iso, null); store.watch("evidence/" + iso, (s) => { if (s.pending || (s.fromCache && !s.exists)) return; D.logs.set(iso, s.exists ? s.data : {}); soon(); }, () => { D.logs.set(iso, false); soon(); }); }
            const d = D.logs.get(iso); if (d === null) wait = true; else if (d === false) bad = true; else docs[iso] = d;
        }
        return { wait, bad, notes: P.reteachNotes(docs, per()) };
    }
    const noteWho = (n) => [n.when, n.who].filter(Boolean).join(", ");
    function drawAfter(out) {
        const T = test(), c = card("How did they do after reteaching?", "The same students on the same standards, first try both times."); out.append(c); if (!T.A) { testPick(c, T); return; }
        say(c, "First test: " + T.d.title + ", " + when(T.d.opened || T.d.at) + ".");
        const later = P.laterTests(D.index, per(), T.d), id = later.some((m) => m.id === D.doc.again[T.id]) ? D.doc.again[T.id] : "", l = el("label", "field"), s = el("select"); s.dataset.k = "again"; l.append(el("span", null, "Test or quiz after you retaught"), s);
        [["", later.length ? "Pick one" : "No later online tests for this period yet"]].concat(later.map((m) => [m.id, name(m)])).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.append(o); }); s.value = id; s.onchange = () => { D.doc.again[T.id] = s.value; touch(); }; c.append(l);
        const d2 = id ? getDef(id) : null, raw = d2 ? D.raw.get(id) : null, rows = d2 && raw ? rowsOf(d2) : null, K = rows ? P.compare(T.d, T.rows, d2, rows, per()) : null, wait = id && !K && d2 !== false && raw !== false;
        if (wait) say(c, "Loading the results…"); else if (id && !K) say(c, "Couldn't load that test. Check your wifi and reload.", "tpWarn");
        if (K && !K.stds.length) say(c, "These two tests don't share a standard, so there's nothing to compare.", "tpWarn"); else if (K && !K.n) say(c, "No student has finished both yet.", "tpWarn");
        if (K && K.n) {
            const nums = el("div", "tpNums"), num = (t, v, x) => { const n = el("div", "tpNum"); n.append(el("p", null, t), el("strong", null, v), el("p", null, x)); nums.append(n); };
            num("First test", pct(K.a), kids(K.n)); num("After", pct(K.b), "Same " + kids(K.n)); num("Went up", String(K.up), "of " + kids(K.n)); num("Stayed the same", String(K.same), "of " + kids(K.n)); num("Went down", String(K.down), "of " + kids(K.n)); nums.style.marginTop = "16px"; c.append(nums);
            const left = [K.only.a ? kids(K.only.a) + " took only the first test" : "", K.only.b ? kids(K.only.b) + " took only the second" : ""].filter(Boolean).join(", and "); if (left) say(c, left + ", so they aren't counted.");
            K.stds.forEach((x) => { const b = el("div", "tpQ"); b.append(el("b", null, x.std), el("p", "tpQt", pct(x.a) + " on the first test, " + pct(x.b) + " after."), el("p", "tpNote", x.qa + (x.qa === 1 ? " question" : " questions") + " then, " + x.qb + " after.")); c.append(b); });
            const f = focusOf(T); if (f.length) { const b = el("div", "tpQ"); b.append(el("b", null, "Your focus students")); f.forEach((x) => { const w = K.who[x.key]; b.append(el("p", "tpQt", "Student " + x.L + ": " + (w ? pct(w.a) + " on the first test, " + pct(w.b) + " after." : "hasn't finished both."))); }); c.append(b); }
        }
        const R = reteachLogs(T), names = (D.rosters[per()] || []).concat(T.rows.map((r) => r.nm)), n = card("What you wrote about reteaching", "From your after-class log in STEM Evidence, up to " + RETEACH_DAYS + " days after the test."); out.append(n);
        if (R.wait) say(n, "Looking through your logs…"); else if (R.bad) say(n, "Couldn't load every log. Check your wifi and reload.", "tpWarn"); if (!R.wait && !R.notes.length) say(n, "Nothing about reteaching is saved for this period on those days.");
        R.notes.forEach((x) => { const b = el("div", "tpFb"); b.append(P.scrub(x.t, names)); b.append(el("small", null, [day(x.day), x.std, noteWho(x)].filter(Boolean).join(", "))); n.append(b); });
        n.append(printRow("Print the reteach results", () => [{ id: "after", file: "Reteach", build: () => afterSheet(T, d2, K, R, names) }], "edTPA Reteach Results", R.wait || wait ? "Still loading." : R.bad || (id && !K) ? "Some of this didn't load." : !(K && K.n) && !R.notes.length ? "Nothing to print yet." : ""));
    }
    function afterSheet(T, d2, K, R, names) {
        const s = sheet("Results after reteaching", K && K.n ? kids(K.n) + " who finished both. First tries on the standards both tests share." : "");
        if (K && K.n) {
            table(s, ["", "Average", "Date"], [[T.d.title, pct(K.a), when(T.d.opened || T.d.at)], [d2.title, pct(K.b), when(d2.opened || d2.at)]]); s.append(el("p", null, K.up + " went up, " + K.same + " stayed the same, " + K.down + " went down."));
            s.append(el("h2", null, "By standard")); table(s, ["Standard", "First test", "After"], K.stds.map((x) => [x.std, pct(x.a) + " (" + x.qa + (x.qa === 1 ? " question)" : " questions)"), pct(x.b) + " (" + x.qb + (x.qb === 1 ? " question)" : " questions)")]));
            const f = focusOf(T).filter((x) => K.who[x.key]); if (f.length) { s.append(el("h2", null, "Focus students")); table(s, ["Student", "First test", "After"], f.map((x) => [x.L, pct(K.who[x.key].a), pct(K.who[x.key].b)])); }
        }
        if (R.notes.length) { s.append(el("h2", null, "My notes on reteaching")); table(s, ["Date", "Standards", "What I retaught", "When and to whom"], R.notes.map((x) => [day(x.day), x.std || "–", P.scrub(x.t, names), P.scrub(noteWho(x), names) || "–"])); } return s;
    }

    // ---------- 5. key words ----------
    let wordNew = "";
    function drawWords(out) {
        const L = lessons().filter((x) => D.doc.seg.includes(x.id)), T = test(), codes = [...new Set(L.flatMap((x) => x.stds).concat(L.length ? [] : T.A ? T.d.skills.map((sk) => sk.std) : []))].filter((x) => contentOf(x));
        const c = card("Pick your key words", codes.length ? "Words for the standards in your " + (L.length ? "lessons" : "test") + ". Tap the ones your lessons use, up to " + P.MAX_WORDS + "." : "Pick your lessons in part 1 to see words for their standards, or add your own."), W = D.doc.words, has = (w) => W.some((x) => x.toLowerCase() === w.toLowerCase()), shown = new Set();
        const flip = (w) => { if (has(w)) D.doc.words = W.filter((x) => x.toLowerCase() !== w.toLowerCase()); else { if (W.length >= P.MAX_WORDS) { status(P.MAX_WORDS + " words is the most.", "bad"); return false; } D.doc.words = P.cleanWords(W.concat(w)); } touch(); return true; };
        const chip = (w) => { const b = btn("tpWord", w, () => flip(w)); b.dataset.k = "w" + w; b.setAttribute("aria-pressed", String(has(w))); return b; };
        codes.forEach((code) => { const v = contentOf(code).vocab.map((x) => x.term).filter((t) => t && !shown.has(t.toLowerCase()) && shown.add(t.toLowerCase())); if (!v.length) return; const g = el("div", "tpWk"), r = el("div", "tpWords"); g.append(el("b", null, code)); v.forEach((t) => r.append(chip(t))); g.append(r); c.append(g); });
        const mine = W.filter((w) => !shown.has(w.toLowerCase())); if (mine.length) { const g = el("div", "tpWk"), r = el("div", "tpWords"); g.append(el("b", null, "Your own")); mine.forEach((w) => r.append(chip(w))); g.append(r); c.append(g); }
        const f = el("form", "tpAdd"), l = el("label", "field"), i = el("input"); i.type = "text"; i.maxLength = 40; i.value = wordNew; i.dataset.k = "wnew"; i.oninput = () => { wordNew = i.value; }; l.append(el("span", null, "Add a word or symbol"), i); const add = el("button", "btn", "Add"); add.type = "submit"; f.append(l, add);
        f.onsubmit = (e) => { e.preventDefault(); const w = P.cleanWords([wordNew])[0]; if (!w) return; if (has(w)) { wordNew = ""; draw(); } else { const keep = wordNew; wordNew = ""; if (!flip(w)) { wordNew = keep; } } }; c.append(f); out.append(c); if (!W.length) return;
        const u = card("Who used them?", "AnchorBoard finds a word only where a student typed it: answers with no choices, and what they wrote on corrections. It can't read handwriting, so mark those yourself."); out.append(u);
        if (!T.A) { testPick(u, T); return; } const S = usage(T); if (S.wait) { say(u, "Loading what they typed…"); return; } if (S.bad) { say(u, "Couldn't load everything they typed. Check your wifi and reload.", "tpWarn"); return; }
        say(u, T.d.title + ": " + S.typed + " of " + kids(S.n) + " typed something in words.");
        if (!S.focus.length) say(u, "Pick your three students in part 3 to mark the words you see in their work.");
        W.forEach((w) => { const b = el("div", "tpQ"), h = el("div", "tpQh"), t = el("div", "tpWords"); t.setAttribute("role", "group"); t.setAttribute("aria-label", "Who used " + w); h.append(el("b", null, w), t); b.append(h);
            S.focus.forEach((x) => { const typed = P.usesWord(x.texts, w), on = typed || x.marked.includes(w), y = btn("tpWord", "Student " + x.L + (typed ? ", typed it" : ""), () => { const k = T.id + "|" + per(), o = Object.assign({}, D.doc.used[k]); o[x.key] = x.marked.includes(w) ? x.marked.filter((z) => z !== w) : x.marked.concat(w); D.doc.used[k] = o; touch(); }); y.dataset.k = "u" + x.L + w; y.disabled = typed; y.setAttribute("aria-pressed", String(on)); t.append(y); });
            b.append(el("p", "tpNote", S.count(w) + " of " + S.n + " in the class typed it.")); u.append(b); });
        u.append(printRow("Print the key words", () => [{ id: "words", file: "Key words", build: () => wordSheet(T, S) }], "edTPA Key Words"));
    }
    /** What each finished student typed on the picked test and its corrections. */
    function usage(T) {
        const fix = T.d.fixId ? getDef(T.d.fixId) : false, fr = fix ? rowsOf(fix) : null; if (T.d.fixId && (fix === null || (fix && D.raw.get(fix.id) == null))) return { wait: 1 }; if (T.d.fixId && (fix === false || D.raw.get(fix.id) === false)) return { bad: 1 };
        const rows = T.rows.filter((r) => r.per === per() && C.finished(T.d, r)), at = new Map((fr || []).map((r) => [C.markKey(r), r])), texts = new Map(rows.map((r) => [C.markKey(r), P.typedText(T.d, r, at.get(C.markKey(r)))])), used = D.doc.used[T.id + "|" + per()] || {};
        return { n: rows.length, typed: [...texts.values()].filter((x) => x.length).length, count: (w) => [...texts.values()].filter((x) => P.usesWord(x, w)).length, focus: focusOf(T).filter((x) => texts.has(x.key)).map((x) => Object.assign({ texts: texts.get(x.key), marked: used[x.key] || [] }, x)) };
    }
    function wordSheet(T, S) {
        const s = sheet("Key words", T.d.title + ". Typed: found in what students typed. Seen: marked by me from their work."), defs = new Map(); lessons().filter((x) => D.doc.seg.includes(x.id)).flatMap((x) => x.stds).concat(T.d.skills.map((sk) => sk.std)).forEach((code) => ((contentOf(code) || {}).vocab || []).forEach((v) => { if (!defs.has(v.term.toLowerCase())) defs.set(v.term.toLowerCase(), v.def); }));
        table(s, ["Word", "Meaning", "Class"].concat(S.focus.map((x) => "Student " + x.L)), D.doc.words.map((w) => { const m = el("div"); m.append(defs.has(w.toLowerCase()) ? rich(fx(defs.get(w.toLowerCase()))) : "–"); return [w, m, S.count(w) + " of " + S.n + " typed it"].concat(S.focus.map((x) => (P.usesWord(x.texts, w) ? "Typed" : x.marked.includes(w) ? "Seen" : "–"))); })); return s;
    }

    // ---------- 6. video ----------
    function drawVideo(out) {
        const size = (D.rosters[per()] || []).filter(Boolean).length, c = card("Permission forms", per() + " period. Counts only. Keep the signed forms and the list of names off AnchorBoard."), g = el("div", "tpWho"), left = el("div", "tpNum"), warn = el("p", "tpWarn");
        const nowP = () => P.permCounts(D.doc.perm[per()], size), tell = () => { const k = nowP(); left.replaceChildren(el("p", null, "Still out"), el("strong", null, String(k.out)), el("p", null, "of " + k.sent + " sent")); warn.textContent = k.say; warn.hidden = !k.say; };
        [["sent", "Forms sent home"], ["yes", "Back, said yes"], ["no", "Back, said no"]].forEach(([k, t]) => { const l = el("label", "field"), i = el("input"); i.type = "number"; i.min = 0; i.max = 99; i.inputMode = "numeric"; i.value = (D.doc.perm[per()] || {})[k] || ""; i.placeholder = "0"; i.dataset.k = "p" + k;
            i.oninput = () => { D.doc.perm[per()] = Object.assign({ sent: 0, yes: 0, no: 0 }, D.doc.perm[per()], { [k]: Math.max(0, Math.min(99, Math.round(+i.value) || 0)) }); quiet(); tell(); }; l.append(el("span", null, t), i); g.append(l); });
        tell(); const lw = el("div", "tpNums"); lw.style.marginTop = "16px"; lw.append(left); c.append(g, lw, warn); say(c, "Anyone without a yes has to stay out of the video."); out.append(c);

        const L = lessons().filter((x) => D.doc.seg.includes(x.id)), v = card("Clip log", "Watch your own recording and write down what happens and when. 1 or 2 clips, 3 to 15 minutes in all, each one unedited. AnchorBoard doesn't store the video."), total = el("p", "tpNote"); out.append(v);
        const names = D.rosters[per()] || [], hasName = (t) => P.scrub(t, names) !== t, clip = (id) => D.doc.clips.find((x) => x.id === id), sum = () => { const t = P.clipsTotal(D.doc.clips); total.textContent = t.say ? (t.n ? "Total " + P.clockOf(t.n) + ". " : "") + t.say : ""; total.className = t.all && !t.ok ? "tpWarn" : "tpNote"; total.hidden = !t.say; pr(); };
        const text = (label, val, k, max, set, ph) => { const l = el("label", "field"), i = el("input"); i.type = "text"; i.maxLength = max; i.value = val; i.dataset.k = k; i.autocomplete = "off"; if (ph) i.placeholder = ph; i.oninput = () => { set(i.value); quiet(); }; l.append(el("span", null, label), i); return l; };
        const row = el("div"); let pr = () => {};
        D.doc.clips.forEach((c0, j) => {
            const id = c0.id, b = el("div", "tpLes"), t = el("div", "tpClip"), len = el("p", "tpNote"), l = el("label", "field"), s = el("select"); s.dataset.k = "cl" + id; b.append(el("b", null, "Clip " + (j + 1)));
            [["", L.length ? "Pick a lesson" : "Pick your lessons in part 1"]].concat(L.map((x) => [x.id, DAYS[x.i].slice(0, 3) + " " + day(x.iso) + ", " + x.title])).forEach(([val, tx]) => { const o = el("option", null, tx); o.value = val; s.append(o); }); s.value = L.some((x) => x.id === c0.les) ? c0.les : ""; s.onchange = () => { clip(id).les = s.value; touch(); }; l.append(el("span", null, "Lesson"), s);
            const show = () => { const z = P.clipLen(clip(id)); len.textContent = z.n ? "Length " + P.clockOf(z.n) + "." : z.say; len.hidden = !len.textContent; sum(); };
            t.append(l, text("Starts at", c0.a, "ca" + id, 10, (x) => { clip(id).a = x; show(); }, "12:30"), text("Ends at", c0.b, "cb" + id, 10, (x) => { clip(id).b = x; show(); }, "19:45")); b.append(t, len);
            c0.n.forEach((n0, q) => { const r = el("div", "tpNoteRow"), w = el("p", "tpWarn", "That looks like a student's name. It prints as [name]."); w.hidden = !hasName(n0.x);
                r.append(text("Time", n0.t, "nt" + id + q, 10, (x) => { clip(id).n[q].t = x; }, "14:05"), text("What happens", n0.x, "nx" + id + q, 400, (x) => { clip(id).n[q].x = x; w.hidden = !hasName(x); }), btn("btn ghost", "Remove", () => { const n = clip(id).n[q]; if ((n.x.trim() || n.t.trim()) && !confirm("Remove this note?")) return; clip(id).n.splice(q, 1); touch(); })); b.append(r, w); });
            const k = el("div", "tpRow"), add = btn("btn", "Add a note", () => { clip(id).n.push({ t: "", x: "" }); touch(); const n = document.querySelector('[data-k="nt' + id + (clip(id).n.length - 1) + '"]'); if (n) n.focus(); }); add.dataset.k = "na" + id; add.disabled = c0.n.length >= P.MAX_NOTES; k.append(add, btn("btn ghost", "Remove clip " + (j + 1), () => { if (!confirm("Remove clip " + (j + 1) + " and its notes?")) return; D.doc.clips = D.doc.clips.filter((x) => x.id !== id); touch(); })); b.append(k); v.append(b);
            show();
        });
        if (D.doc.clips.length < P.MAX_CLIPS) { const k = el("div", "tpRow"), a = btn("btn", D.doc.clips.length ? "Add a second clip" : "Add a clip", () => { D.doc.clips.push({ id: "c" + Date.now().toString(36), les: "", a: "", b: "", n: [] }); touch(); }); a.dataset.k = "cadd"; k.append(a); v.append(k); }
        total.style.marginTop = "16px"; v.append(total); say(v, "Before you submit, check that your face shows in the video and that nobody says a last name, the school or the state.");
        pr = () => row.replaceChildren(printRow("Print the clip log", () => [{ id: "clips", file: "Clip log", build: () => clipSheet(L, names) }], "edTPA Clip Log", D.doc.clips.length ? "" : "Add a clip first.")); v.append(row); sum();
    }
    function clipSheet(L, names) {
        const s = sheet("Clip log", ""), t = P.clipsTotal(D.doc.clips); if (t.all) s.append(el("p", null, "Total " + P.clockOf(t.n)));
        D.doc.clips.forEach((c, j) => { const x = L.find((y) => y.id === c.les), z = P.clipLen(c), n = P.notesInOrder(c); s.append(el("h2", null, "Clip " + (j + 1)), el("p", null, [x ? DAYS[x.i] + ", " + day(x.iso) + ": " + x.title : "", z.n ? P.clockOf(P.secsOf(c.a)) + " to " + P.clockOf(P.secsOf(c.b)) + ", " + P.clockOf(z.n) + " long" : ""].filter(Boolean).join(". ")));
            if (n.length) table(s, ["Time", "What happens"], n.map((y) => [P.secsOf(y.t) != null ? P.clockOf(P.secsOf(y.t)) : y.t || "–", P.scrub(y.x, names)])); }); return s;
    }

    // ---------- the page ----------
    function draw() {
        clearTimeout(drawT); if (!D.doc) return; const a = document.activeElement, had = a && a.dataset ? a.dataset.k : "", y = scrollY;
        const pl = el("label", "field"), ps = el("select"); ps.dataset.k = "per"; pl.append(el("span", null, "Class"), ps); PER.forEach(([p, c]) => { const o = el("option", null, p + " period, " + ((STANDARDS[c] || {}).label || c)); o.value = p; ps.append(o); }); ps.value = per();
        ps.onchange = () => { if (CLS[ps.value] !== CLS[per()]) { D.doc.seg = []; D.doc.mats = {}; } D.doc.per = ps.value; touch(); }; $("perPick").replaceChildren(pl);
        const run = P.checkRun(D.doc.seg, lessons()), tm = P.testsFor(D.index, per()).find((m) => m.id === D.doc.asg), nf = ((tm && D.doc.focus[tm.id + "|" + per()]) || []).filter(Boolean).length, sub = { les: run.n ? run.n + (run.n === 1 ? " lesson picked" : " lessons picked") : "Pick 3 to 5", test: tm ? tm.title : "Pick one", kids: nf + " of 3 picked", after: tm && D.doc.again[tm.id] ? "Second test picked" : "Pick the second test", words: D.doc.words.length ? D.doc.words.length + (D.doc.words.length === 1 ? " word" : " words") : "Pick your words", video: D.doc.clips.length ? D.doc.clips.length + (D.doc.clips.length === 1 ? " clip" : " clips") : "Forms and clip log" };
        $("steps").replaceChildren(...STEPS.map(([k, t]) => { const b = btn(null, null, () => { step = k; remember(k); draw(); scrollTo(0, 0); }); b.dataset.k = "s" + k; b.setAttribute("aria-pressed", String(k === step)); b.append(el("b", null, t), el("small", null, sub[k])); return b; }));
        const out = el("div"); ({ les: drawLessons, test: drawTest, kids: drawKids, after: drawAfter, words: drawWords, video: drawVideo })[step](out); $("out").replaceChildren(...out.childNodes);
        if (had) { const n = [...document.querySelectorAll(".tp [data-k]")].find((x) => x.dataset.k === had); if (n) n.focus({ preventScroll: true }); } scrollTo(0, y);
    }
    draw();
}

/* ==========================================
   Anchor Board — Grades (grades.html). The teacher's gradebook: one period, one nine weeks at a time.
   Rules live in js/gradeCore.js. Scores come in from Assignments and Class Data, or are typed here.
   Reads: rosters/all, asg/index + asg/a_<id>, data/index + data/i_<id>.
   Add scores also reads a gradebook file (PowerSchool Scoresheet, any Excel or CSV) in the browser only (js/gradeImport.js):
   the file never leaves the page, and only scores under roster names are saved, as typed columns.
   Writes only its own documents: gb/setup, gb/items, gb/s_<id>, gb/mastery (all private, under teacher/{uid}/).
   Nothing here is student-visible, and nothing goes on the board.
   ?demo: made-up students in this tab only (js/gradesDemo.js), nothing is saved.
========================================== */
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";
import * as G from "./gradeCore.js?v=12";
import { shortNames } from "./vaultCore.js?v=80";
import { buildProgress, BAND_WORD } from "./progress.js?v=7";
import { lineChart } from "./charts.js?v=1";
import { STANDARDS } from "../data/standards.js?v=68";
import { SCHOOL_YEAR } from "./schoolCal.js?v=59";
import * as GI from "./gradeImport.js?v=2";
import { whyText } from "./fileNames.js?v=1";
import { icon } from "./icons.js";
import { okSort, sortsFor, sortNow, sortRows } from "./asgSort.js?v=3";   // Dec 16: the same Sort as Assignments, one choice for both pages
import * as O from "./classOrder.js?v=2";   // Dec 16: the class order from the PowerSchool file

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const short = (t, n = 26) => (t && t.length > n ? t.slice(0, n - 1).trim() + "…" : t || "");
const fmtDay = (d) => { const t = new Date(d + "T12:00:00"); return isNaN(t) ? d : t.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };
// Dec 16 (Eddie: the order he picks on Assignments should be the order here too): one saved Sort for both pages
const sortPick = (v) => { try { if (v === undefined) return okSort(localStorage.getItem("anchorboard-asg-rsort")); localStorage.setItem("anchorboard-asg-rsort", v); } catch (e) { return "roster"; } return v; };
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-grades-" + k); localStorage.setItem("anchorboard-grades-" + k, v); } catch (e) { return null; } return null; };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ord = (n) => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
const TERMS = SCHOOL_YEAR.nineWeeks;

export async function mountGrades() {
    const demo = new URLSearchParams(location.search).has("demo");
    const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=63");
    const PER = demo ? [["1st", "8th"], ["2nd", "8th"], ["5th", "7th"], ["6th", "8th-acc"]] : (await import("../data/weeks.js?v=64")).PERIODS;
    const CLS = Object.fromEntries(PER);
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };

    const S = { period: [sharedPeriod(""), remember("period")].find((p) => p && PER.some((x) => x[0] === p)) || PER[0][0], term: +remember("term") || G.termOf(G.isoDay(), TERMS) || 1, view: "table", item: "", focus: "", rs: sortPick() };
    if (!CLS[S.period]) S.period = PER[0][0];
    const D = { rosters: null, order: undefined, setupRaw: null, items: null, skip: [], hand: new Map(), asgIndex: [], asg: new Map(), dataIndex: null, imports: new Map(), mastery: null };

    // ---------- controls ----------
    // a click that lands while the page is still loading only sets the view; the first draw after loading shows it
    let booted = false; const redraw = () => { if (booted) draw(); };
    PER.forEach(([p]) => { const b = btn(null, p + " period", () => { S.period = p; remember("period", p); saveSharedPeriod(p); if (S.view === "item") S.view = "table"; redraw(); }); b.dataset.k = p; $("periodTabs").append(b); });
    TERMS.forEach((t) => { const o = el("option", null, ord(t.n) + " nine weeks"); o.value = t.n; $("term").append(o); });
    $("term").value = S.term; $("term").onchange = () => { S.term = +$("term").value; remember("term", S.term); if (S.view === "item") S.view = "table"; redraw(); };
    [...$("views").children].forEach((b) => { b.onclick = () => { S.view = b.dataset.v; redraw(); }; });

    const user = await store.ready();
    if (!user) { location.replace("login.html"); return; }
    if (demo) { const { seedDemo } = await import("./gradesDemo.js?v=3"); await seedDemo(store); }
    $("who").textContent = demo ? "Sample students, nothing is saved" : "For teachers";

    // ---------- loading ----------
    let drawT = 0, held = false, masterySaving = false; const soon = () => { clearTimeout(drawT); drawT = setTimeout(draw, 60); };
    const once = (path, fn) => { let done = false, un = null; un = store.watch(path, (s) => { if (done || s.pending) return; done = true; fn(s.exists ? s.data : null); if (un) setTimeout(un, 0); }, () => { if (!done) { done = true; fn(null); } }); };
    store.watch("rosters/all", (s) => { if (s.pending) return; D.rosters = (s.exists && s.data && s.data.periods) || {}; soon(); }, () => { D.rosters = {}; soon(); });
    store.watch("rosters/order", (s) => { if (s.pending) return; D.order = (s.exists && s.data) || null; soon(); }, () => { D.order = null; soon(); });
    store.watch("gb/setup", (s) => { if (s.pending) return; D.setupRaw = (s.exists && s.data) || {}; soon(); }, () => { D.setupRaw = {}; soon(); });
    store.watch("gb/mastery", (s) => { if (s.pending || masterySaving) return; D.mastery = (s.exists && s.data) || {}; soon(); }, () => { status("Could not load mastery replacements", "bad"); });
    store.watch("gb/items", (s) => {
        if (s.pending) return; D.items = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id); D.skip = (s.exists && s.data && s.data.skip) || [];
        D.items.forEach(watchItem); status(demo ? "Sample data" : "Live", "ok"); soon();
    }, (e) => status("Could not load grades (" + ((e && e.code) || "error") + ")", "bad"));
    store.watch("asg/index", (s) => { if (s.pending) return; D.asgIndex = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id); soon(); }, () => {});
    store.watch("data/index", (s) => {
        if (s.pending) return; D.dataIndex = (s.exists && s.data && s.data.imports) || [];
        D.dataIndex.forEach((m) => { if (!D.imports.has(m.id)) { D.imports.set(m.id, null); once("data/i_" + m.id, (d) => { D.imports.set(m.id, d && d.rows ? d : false); soon(); }); } });
        soon();
    }, () => { D.dataIndex = []; soon(); });
    const watched = new Set(), dirty = new Map();
    function watchItem(it) {
        if (!watched.has(it.id)) {
            watched.add(it.id);
            store.watch("gb/s_" + it.id, (s) => { if (s.pending) return; if (!dirty.has(it.id)) D.hand.set(it.id, (s.exists && s.data) || { sc: {} }); soon(); }, () => {});
        }
        if (it.src && it.src.k === "asg" && !D.asg.has(it.src.id)) { D.asg.set(it.src.id, null); store.watch("asg/a_" + it.src.id, (s) => { if (s.pending) return; D.asg.set(it.src.id, s.exists ? s.data : false); soon(); }, () => { D.asg.set(it.src.id, false); }); }
    }

    // ---------- saving ----------
    const saveItems = () => store.save("gb/items", { list: D.items, skip: D.skip.slice(-500), at: Date.now() });
    const saveSetup = (s) => { D.setupRaw = s; return store.save("gb/setup", Object.assign({}, s, { at: Date.now() })); };
    async function saveMastery(change) {
        if (masterySaving) return;
        masterySaving = true; status("Saving…", "wait");
        try {
            const update = (old) => Object.assign({}, change(old || {}), { at: Date.now() });
            const next = demo ? update(D.mastery) : await store.rooms.tx("teacher/" + user.uid + "/gb/mastery", update);
            if (demo) await store.save("gb/mastery", next);
            D.mastery = next; status(demo ? "Sample data" : "Saved", "ok");
        }
        catch (e) { status("Not saved (" + ((e && e.code) || "error") + "). Try again.", "bad"); }
        finally { masterySaving = false; draw(); }
    }
    function handChanged(id) {
        clearTimeout(dirty.get(id)); status("Saving…", "wait");
        dirty.set(id, setTimeout(async () => {
            try { await store.save("gb/s_" + id, { sc: (D.hand.get(id) || {}).sc || {}, at: Date.now() }); status(demo ? "Sample data" : "Saved", "ok"); }
            catch (e) { status("Not saved (" + ((e && e.code) || "error") + "). Your typing is still here; try again.", "bad"); }
            finally { dirty.delete(id); }
        }, 500));
    }

    // ---------- the model for the period on screen ----------
    const setup = () => G.cleanSetup(D.setupRaw);
    const rosterOf = (p) => shortNames(((D.rosters || {})[p] || []).filter(Boolean));
    /* Dec 16: students on screen in the order picked under Sort. Only the screen changes: the roster and every score stay put.
       Dec 17 (Eddie: "the exact order that is on the roster page ... even after I edit it"): "Roster order" is the Rosters
       page's order, the current one. The PowerSchool file's order (rosters/order, js/classOrder.js) is its own choice,
       "PowerSchool order", listed only for a period that has one saved. */
    const savedOrder = (p) => ((D.order && D.order.per) || {})[p] || null;
    const rankFor = (roster) => O.rankOf(roster, sortNow(S.rs, O.hasOrder(D.order, S.period)) === "file" ? savedOrder(S.period) : null);
    function sortBox() {
        const l = el("label", "gbSortBy"), sel = el("select"); l.append(el("span", null, "Sort"), sel); l.title = "Order of the students";
        const has = O.hasOrder(D.order, S.period), now = sortNow(S.rs, has);
        sortsFor(has).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; o.selected = now === v; sel.append(o); });
        sel.onchange = () => { S.rs = okSort(sel.value); sortPick(S.rs); draw(); };
        return l;
    }
    const ctx = () => ({ asg: new Map([...D.asg].filter(([, v]) => v)), imports: new Map([...D.imports].filter(([, v]) => v)), hand: D.hand, mastery: (D.mastery || {}).records || {} });
    const catOf = (st, id) => st.cats.find((c) => c.id === id) || st.cats[0];
    const bandOf = (v, st) => { if (v == null) return ""; const L = G.letter(v, st.scale), i = st.scale.findIndex((x) => x[0] === L); return i <= 1 ? "ok" : i < st.scale.length - 1 ? "mid" : "no"; };
    const ready = () => D.rosters && D.order !== undefined && D.setupRaw && D.items && D.dataIndex && D.mastery && ![...D.asg.values()].some((x) => x === null);
    booted = true;

    function draw() {
        // Never pull a score box out from under the teacher's typing: hold the redraw until they leave the list.
        const a = document.activeElement; if (S.view === "item" && a && a.tagName === "INPUT" && $("out").contains(a)) { held = true; return; }
        held = false;
        [...$("periodTabs").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === S.period)));
        [...$("views").children].forEach((b) => { const on = b.dataset.v === S.view || (S.view === "item" && b.dataset.v === "table"); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-selected", String(on)); });
        const out = $("out");
        if (!ready()) { out.replaceChildren(skeleton()); return; }
        const st = setup(), cands = G.candidates(D.asgIndex, D.dataIndex, D.items, D.skip, st);
        const nCand = cands.filter((c) => c.periods.includes(S.period)).length;
        const addTab = [...$("views").children].find((b) => b.dataset.v === "add"); addTab.textContent = nCand ? "Add scores (" + nCand + ")" : "Add scores";
        out.replaceChildren();
        if (S.view === "setup") return setupView(out, st);
        if (S.view === "add") return addView(out, st, cands);
        const roster = rosterOf(S.period);
        if (!roster.length) { out.append(empty("No roster for " + S.period + " period", "The gradebook lists students from your Rosters page (first names). Add this period's class list there first.", "Open Rosters", () => { location.href = "rosters.html"; })); return; }
        if (S.view === "item") { const it = D.items.find((x) => x.id === S.item); if (it) return itemView(out, st, it, roster); S.view = "table"; }
        tableView(out, st, roster, nCand);
    }
    $("out").addEventListener("focusout", (e) => { if (held && !(e.relatedTarget && e.relatedTarget.tagName === "INPUT" && $("out").contains(e.relatedTarget))) setTimeout(draw, 0); });

    function skeleton() { const s = el("div", "pgSkel"); s.setAttribute("aria-hidden", "true"); s.append(el("i"), el("i"), el("i")); return s; }
    function empty(h, p, label, fn, label2, fn2) { const box = el("div", "pgEmpty"); box.append(el("h2", null, h), el("p", null, p)); const row = el("div", "gbRow"); if (label) row.append(btn("btn go", label, fn)); if (label2) row.append(btn("btn ghost", label2, fn2)); box.append(row); return box; }
    const tile = (big, label, small) => { const t = el("div", "pgTile"); t.append(el("b", null, big), el("span", null, label)); if (small) t.append(el("small", null, small)); return t; };
    const termName = () => ord(S.term) + " nine weeks";

    function masteryCards(out, roster) {
        const per = S.period, model = D.mastery, links = model.links || [], records = model.records || {}, context = ctx();
        const items = D.items.filter((it) => !it.off && !it.xc && (it.periods || []).includes(per));
        const kind = (it) => {
            if (it.masteryKind) return it.masteryKind;
            const d = it.src.k === "asg" && context.asg.get(it.src.id);
            if (d && d.type) return d.type;
            return /\bquiz\b/i.test(it.title) ? "quiz" : /\b(test|exam)\b/i.test(it.title) ? "test" : "";
        };
        const quizzes = items.filter((it) => kind(it) === "quiz" && G.termOf(it.date, TERMS) === S.term), tests = items.filter((it) => kind(it) === "test");
        const pairs = [];
        quizzes.forEach((q) => tests.forEach((t) => {
            const overlap = G.overlapStandards(q, t, context, S.period);
            if (overlap.length && !links.some((l) => l.quiz === q.id && l.test === t.id)) pairs.push({ q, t, overlap });
        }));
        if (pairs.length) {
            const card = el("section", "gbCard gbMastery");
            card.append(el("h3", null, "Possible quiz and test links"), el("p", "gbHint", "These share standards. Confirm each pair before seeing replacement suggestions; confirming does not change grades."));
            pairs.forEach(({ q, t, overlap }) => {
                const row = el("div", "gbMasteryRow");
                row.append(el("span", null, q.title + " → " + t.title + " · " + overlap.join(", ")),
                    btn("btn ghost", "Confirm pair", () => saveMastery((m) => {
                        const list = m.links || [];
                        return Object.assign({}, m, { links: list.some((l) => l.quiz === q.id && l.test === t.id) ? list : [...list, { quiz: q.id, test: t.id }] });
                    })));
                card.append(row);
            });
            out.append(card);
        }
        links.forEach((link) => {
            const q = D.items.find((it) => it.id === link.quiz && (it.periods || []).includes(per) && G.termOf(it.date, TERMS) === S.term);
            const t = D.items.find((it) => it.id === link.test && (it.periods || []).includes(per));
            if (!q || !t) return;
            const current = records[q.id] || {}, candidates = (q.off || t.off ? [] : G.replacementCandidates(q, t, per, roster, context))
                .filter((c) => !current[G.keyOf(per, c.name)] || current[G.keyOf(per, c.name)].value < c.value);
            const approved = roster.map((name) => ({ name, record: current[G.keyOf(per, name)] })).filter((r) => r.record && r.record.test === t.id);
            if (!candidates.length && !approved.length) return;
            const card = el("section", "gbCard gbMastery");
            card.append(el("h3", null, candidates.length ? candidates.length + (candidates.length === 1 ? " student scored" : " students scored") + " higher on " + t.title + " than " + q.title : "Approved replacements: " + t.title + " → " + q.title),
                el("p", "gbHint", "Test score is before corrections and scaling. Approval saves that score; if it changes, review the saved replacement and undo if needed. Update PowerSchool by hand. Missing and excused quizzes are excluded."));
            const counted = G.cellsFor(q, per, roster, context);
            const testCells = G.cellsFor(Object.assign({}, t, { scl: null }), per, roster, Object.assign({}, context, { mastery: null }));
            const saveRecords = (change) => saveMastery((m) => {
                const all = m.records || {};
                return Object.assign({}, m, { records: Object.assign({}, all, { [q.id]: change(all[q.id] || {}) }) });
            });
            if (candidates.length) card.append(btn("btn go", "Approve all", () => {
                saveRecords((old) => candidates.reduce((next, c) => G.applyReplacement(next, G.keyOf(per, c.name), c, t.id), old));
            }));
            candidates.forEach((c) => {
                const row = el("div", "gbMasteryRow");
                row.append(el("b", null, c.name), el("span", null, "Quiz " + G.pct(c.quiz) + " · Test " + G.pct(c.test) + " · Replacement " + G.pct(c.value)),
                    btn("btn ghost", "Approve", () => saveRecords((old) => G.applyReplacement(old, G.keyOf(per, c.name), c, t.id))));
                card.append(row);
            });
            approved.forEach(({ name, record }) => {
                const key = G.keyOf(per, name), row = el("div", "gbMasteryRow"), label = el("label", "gbCheck"), check = el("input");
                check.type = "checkbox"; check.checked = !!record.done;
                check.onchange = () => {
                    const done = check.checked;
                    saveRecords((old) => old[key] && old[key].test === record.test && old[key].value === record.value ? Object.assign({}, old, { [key]: Object.assign({}, old[key], { done }) }) : old);
                };
                label.append(check, el("span", null, "PowerSchool done"));
                const i = roster.indexOf(name), cell = counted.get(i), active = cell && cell.replaced != null && cell.f === record.value;
                const tc = testCells.get(i), first = tc && !tc.x ? (tc.by === "asg" ? tc.first : tc.f) : null;
                const changed = first == null || Math.min(1, first) !== record.value;
                const warning = changed ? " · Test now " + (first == null ? "missing or excused" : G.pct(first)) + "; review this approval" : "";
                row.append(el("b", null, name), el("span", null, G.pct(record.value) + " (was " + G.pct(record.original) + ") · " + (active ? "approved" : "not currently applied; quiz score or status changed") + warning), label,
                    btn("btn ghost", "Undo", () => saveRecords((old) => old[key] && old[key].test === record.test && old[key].value === record.value ? G.undoReplacement(old, key) : old)));
                card.append(row);
            });
            out.append(card);
        });
    }

    /* ---------- the grade table ---------- */
    function tableView(out, st, roster, nCand) {
        const T = G.gradeTable(D.items, S.period, roster, ctx(), st, S.term, TERMS);
        if (!T.cols.length) {
            out.append(empty("No grades for " + S.period + " period in the " + termName() + " yet",
                nCand ? nCand + (nCand === 1 ? " score set" : " score sets") + " for " + S.period + " period " + (nCand === 1 ? "is" : "are") + " ready to bring in from Assignments and Class Data. Or type in a paper quiz or homework check." : "Bring in scores from Assignments and Class Data, or type in a paper quiz or homework check. Each one becomes a column here.",
                nCand ? "Bring them in" : "New grade", () => { S.view = "add"; draw(); }, nCand ? "New grade" : null, () => newHand()));
            // Dec 5 re-audit: the empty gradebook shows where grades come from and who will be on it, not one card in a blank page.
            const how = el("div", "gbStart");
            [["1", "From Assignments", "Practice and tests from the site. Their scores are ready under Add scores."],
             ["2", "From Class Data", "Imported quizzes, exit tickets, app reports and Vault Raid results."],
             ["3", "Typed in", "A paper quiz or homework check. New grade makes a column you fill in."]].forEach(([n, h, t]) => {
                const c = el("div", "gbStartC"); c.append(el("span", "gbStartN", n), el("b", null, h), el("small", null, t)); how.append(c);
            });
            const who = el("section", "gbWho"); who.append(el("h3", null, S.period + " period · " + roster.length + (roster.length === 1 ? " student" : " students")));
            const chips = el("div", "gbWhoL"); O.orderOf(roster, savedOrder(S.period)).forEach((i) => chips.append(el("span", null, roster[i]))); who.append(chips);
            out.append(how, who);
            return;
        }
        const cMin = (st.scale.find((x) => x[0] === "C") || [0, 70])[1] / 100;
        const graded = T.rows.filter((r) => r.grade.v != null), under = graded.filter((r) => r.grade.v < cMin);
        const blanks = T.cols.filter((c) => c.item.src.k === "hand" && !c.item.off).reduce((s, c) => s + c.blanks, 0);
        const tiles = el("div", "pgTiles small");
        tiles.append(tile(T.avg == null ? "–" : G.pct(T.avg) + " " + G.letter(T.avg, st.scale), "class average", graded.length + " of " + roster.length + " students have a grade"),
            tile(String(T.missing), "missing", T.missing ? "Marked missing" + (st.missing === "zero" ? ", counting as 0 until turned in" : ", left out of the grade") : "Nothing marked missing"),
            tile(String(under.length), "under " + Math.round(cMin * 100) + "%", under.length ? short(under.map((r) => r.s).join(", "), 60) : "Everyone with a grade is at C or above"),
            tile(String(blanks), "blank scores", "On columns you type in. Blank is left out, never a 0"));
        out.append(tiles);
        masteryCards(out, roster);
        if (!G.weighted(st)) out.append(note("No category weights are set, so the grade is total points. Add your school's percentages to switch to a weighted average. ", "Set weights", () => { S.view = "setup"; draw(); }));
        if (nCand) out.append(note(nCand + (nCand === 1 ? " new score set" : " new score sets") + " for " + S.period + " period " + (nCand === 1 ? "is" : "are") + " ready to bring in. ", "Add scores", () => { S.view = "add"; draw(); }));
        const bar = el("div", "gbBar2");
        bar.append(el("p", "gbHint", "Big number: the grade. Small: how much was done. Tap a name for the student, a column or score to enter or fix."));
        const acts = el("div", "gbRow"); acts.append(sortBox(), btn("btn go", "New grade", () => newHand()), btn("btn ghost", "Export CSV", () => {
            const blob = new Blob([G.tableCsv(T, st)], { type: "text/csv" }), a = el("a"); a.href = URL.createObjectURL(blob); a.download = "grades-" + S.period + "-period-" + ord(S.term) + "-nine-weeks-" + G.isoDay() + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        }));
        bar.append(acts); out.append(bar);

        const wrap = el("div", "gbWrap"), t = el("table", "gbTbl"), hr = el("tr");
        hr.append(el("th", "gbNm", "Student"), el("th", "gbTerm", "Term"));
        T.cols.forEach((c) => {
            const th = el("th"), b = btn("gbCol" + (c.item.off ? " off" : ""), null, () => openItem(c.item.id));
            const cat = catOf(st, c.item.cat);
            b.append(el("b", "gbColT", c.item.title), el("small", null, cat.name + " · " + fmtDay(c.item.date)), el("small", null, (c.item.off ? "Not counted" : c.item.xc ? "Extra credit, up to +" + c.item.pts : "Out of " + c.item.pts) + " · avg " + G.pct(c.avg)));
            const sc = G.scaleOf(c.item, S.period); if (sc) b.append(el("small", "gbScl", "Scaled: " + G.pct(sc.top) + " = 100%"));
            b.title = c.item.title + " (" + srcWord(c.item) + ")"; th.append(b); hr.append(th);
        });
        const thead = el("thead"); thead.append(hr); t.append(thead);
        const tb = el("tbody");
        const rk = rankFor(roster);
        sortRows(T.rows, S.rs, (r) => r.s, (r) => r.grade.v, (r) => rk(r.i)).forEach((r) => {
            const tr = el("tr"), nm = el("td", "gbNm"), nb = btn("gbName", r.s, () => openKid(r.i)); nm.append(nb);
            const tg = el("td", "gbTerm"); tg.dataset.v = bandOf(r.grade.v, st);
            tg.append(el("b", null, r.grade.v == null ? "–" : G.pct(r.grade.v)), el("small", null, r.grade.letter || (r.grade.missing ? r.grade.missing + " missing" : "no grade yet")));
            tr.append(nm, tg);
            r.cells.forEach((c, k) => {
                const td = el("td", "gbCell"), b = btn(null, null, () => openItem(T.cols[k].item.id, r.s));
                fillCell(b, c, T.cols[k].item); td.dataset.v = c && c.f != null && !T.cols[k].item.off ? bandOf(c.f, st) : c && c.x === "m" ? "no" : "";
                td.append(b); tr.append(td);
            });
            tb.append(tr);
        });
        t.append(tb); wrap.append(t); out.append(wrap);
        out.append(howItWorks(st));
    }
    function fillCell(b, c, item) {
        const label = [];
        if (!c || (c.f == null && !c.x)) { b.append(el("b", "gbBlank", "–")); label.push("no score"); }
        else if (c.x === "ex") { b.append(el("b", null, "EX"), el("small", null, "excused")); label.push("excused"); }
        else if (c.f == null) { b.append(el("b", "gbMiss", "M"), el("small", null, "missing")); label.push("missing"); }
        else {
            const scaled = c.raw != null;   // Dec 15: the big number is the scaled score; the raw one stays in the small line
            b.append(el("b", null, c.replaced != null ? G.pct(c.f) : scaled ? G.pct(c.f) : c.before != null ? G.pct(c.before) + " → " + G.pct(c.f) : G.pct(c.f)));
            const sm = c.replaced != null ? "was " + G.pct(c.replaced) + " · mastery" : scaled ? "was " + (c.before != null ? G.pct(c.before) + " → " : "") + G.pct(c.raw) : c.edited ? "typed in" : c.c != null ? G.pct(c.c) + " done" : item.src.k === "hand" ? round2(c.f * item.pts) + "/" + item.pts : "";
            const bx = !c.edited && c.bx > 0 ? c.bx : 0;   // Dec 11: bonus points in this grade, so a 100% shows where it came from
            if (sm || bx) b.append(el("small", null, (bx ? "+" + bx + " bonus" + (sm ? " · " : "") : "") + sm));
            label.push(G.pct(c.f) + (c.replaced != null ? " mastery replacement, was " + G.pct(c.replaced) : scaled ? " scaled, raw score " + G.pct(c.raw) : "") + (bx ? " with " + bx + " bonus points" : "") + (c.before != null ? " after corrections, was " + G.pct(c.before) : "") + (c.c != null ? ", " + G.pct(c.c) + " done" : ""));
        }
        if (c && c.n) b.title = c.n;
        b.setAttribute("aria-label", item.title + ": " + label.join(", "));
    }
    const round2 = (x) => Math.round(x * 100) / 100;
    const srcWord = (it) => (it.src.k === "asg" ? "from Assignments" : it.src.k === "data" ? "from Class Data" : "typed in here");
    function note(text, label, fn) { const p = el("p", "gbNote", text); if (label) { const b = btn("gbLink", label, fn); p.append(b); } return p; }
    function howItWorks(st) {
        const d = el("details", "pgHow"); d.append(el("summary", null, "How grades are worked out"));
        const ul = el("ul");
        [
            G.weighted(st) ? "Weighted: each category is points earned over points possible, then the categories are averaged with your weights (" + st.cats.map((c) => c.name + " " + c.w + "%").join(", ") + "). A category with nothing graded yet shares its weight out to the others." : "Total points: every counted score's points added up, over every counted score's possible points. Set category weights on Setup to switch to a weighted average.",
            "Grade and complete stay apart. Grade is points earned. Complete is how much the student tried (Assignments only). Misses, tries and time never lower a grade.",
            "Test corrections show as before → after (70% → 85%). The after score is the one that counts.",
            "Scaled columns: the top first-try score in that period becomes 100%, and every score (after corrections) is multiplied by the same number, never above 100%. The raw score shows under it. Turn it off on the column to go back.",
            "Blank means not turned in or not entered yet, and is left out. Missing " + (st.missing === "zero" ? "counts as 0 until a score arrives; the score then replaces it." : "is shown but left out of the grade.") + " Excused is always left out.",
            "A score typed here for a column from Assignments or Class Data replaces that one student's score there, and the cell says \"typed in\".",
            "Students are the names on your Rosters page (first names). This page is yours only; nothing here goes on the board or to students.",
        ].forEach((t) => ul.append(el("li", null, t)));
        d.append(ul); return d;
    }

    /* ---------- one column: settings and score entry ---------- */
    function openItem(id, focusName) { S.view = "item"; S.item = id; S.focus = focusName || ""; draw(); }
    function newHand() {
        const st = setup(), id = newId();
        const it = G.makeItem({ title: "New grade", date: G.isoDay(), cat: st.cats.some((c) => c.id === "hw") ? "hw" : st.cats[0].id, pts: 10, periods: [S.period], src: { k: "hand" } }, id);
        if (G.termOf(it.date, TERMS) !== S.term) { const t = TERMS.find((x) => x.n === S.term); if (t) it.date = t.end < it.date ? t.end : t.start; }
        D.items.push(it); D.hand.set(id, { sc: {} }); watchItem(it); saveItems(); openItem(id); setTimeout(() => { const f = $("gbTitle"); if (f) { f.focus(); f.select(); } }, 30);
    }
    /* Dec 15: scale this column to the top score, one period at a time (rules in G.scaleOf / G.topScore). */
    function scaleCard(it, roster) {
        const box = el("section", "gbCard gbScale"), per = S.period, on = G.scaleOf(it, per), now = G.topScore(it, per, roster, ctx());
        box.append(el("h3", null, "Scale to the top score · " + per + " period"));
        const set = (top) => { it.scl = Object.assign({}, it.scl || {}); if (top) it.scl[per] = { top: Math.round(top * 10000) / 10000, at: Date.now() }; else delete it.scl[per]; if (!Object.keys(it.scl).length) delete it.scl; saveItems(); draw(); };
        const row = el("div", "gbRow");
        if (it.xc) { box.append(el("p", "gbHint", "Extra credit is never scaled.")); return box; }
        if (on) {
            box.append(el("p", null, "On. " + G.pct(on.top) + " counts as 100%, so every score is multiplied by " + G.scaleBy(on.top) + " (never above 100%). Raw scores are kept and shown under each one."));
            if (now && Math.abs(now.top - on.top) > 0.00005 && now.top < 1)
                box.append(el("p", "gbNote", "The top first-try score in " + per + " period is now " + G.pct(now.top) + " (" + roster[now.i] + "). Scaling still uses " + G.pct(on.top) + " until you update it."));
            if (now && now.top >= 1) box.append(el("p", "gbNote", roster[now.i] + " now has 100%, so scaling does nothing new. Undo it if you like."));
            if (now && now.top < 1 && Math.abs(now.top - on.top) > 0.00005) row.append(btn("btn go", "Update to " + G.pct(now.top), () => set(now.top)));
            row.append(btn("btn ghost", "Undo scaling", () => set(null)));
        } else if (!now) {
            box.append(el("p", "gbHint", "No scores in " + per + " period yet."));
        } else if (now.top >= 1) {
            box.append(el("p", "gbHint", "The top first-try score in " + per + " period is already 100% (" + roster[now.i] + "), so there is nothing to scale."));
        } else if (now.top <= 0) {
            box.append(el("p", "gbHint", "Every score in " + per + " period is 0, so there is nothing to scale."));
        } else {
            box.append(el("p", null, "The top first-try score in " + per + " period is " + G.pct(now.top) + " (" + roster[now.i] + "). Scaling makes that 100% and multiplies every score by " + G.scaleBy(now.top) + ", never above 100%."),
                el("p", "gbHint", "Only this period changes. Raw scores stay saved, and Undo puts them back. Test corrections count first, then the scale. Missing stays 0."));
            row.append(btn("btn go", "Scale " + per + " period", () => set(now.top)));
        }
        box.append(row); return box;
    }
    function itemView(out, st, it, roster) {
        const back = btn("btn ghost gbBack", "← Grade table", () => { S.view = "table"; draw(); }); out.append(back);
        const card = el("section", "gbCard");
        const h = el("h2", null, it.title); card.append(h, el("p", "gbHint", srcWord(it).replace(/^./, (c) => c.toUpperCase()) + (it.src.k === "hand" ? "." : ". Scores update by themselves; a score you type below replaces that student's.")));
        const grid = el("div", "gbForm");
        const field = (label, input) => { const l = el("label", "gbField"); l.append(el("span", null, label), input); grid.append(l); return input; };
        const title = field("Name", el("input")); title.id = "gbTitle"; title.value = it.title; title.maxLength = 80;
        title.onchange = () => { it.title = title.value.trim().slice(0, 80) || "Untitled"; saveItems(); h.textContent = it.title; };
        const date = field("Date", el("input")); date.type = "date"; date.value = it.date; date.onchange = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(date.value)) { it.date = date.value; saveItems(); const n = G.termOf(it.date, TERMS); if (n !== S.term) { S.term = n; $("term").value = n; remember("term", n); } } };
        const cat = field("Category", el("select")); st.cats.forEach((c) => { const o = el("option", null, c.name); o.value = c.id; cat.append(o); }); cat.value = catOf(st, it.cat).id; cat.onchange = () => { it.cat = cat.value; saveItems(); };
        const kind = field("For mastery replacement", el("select"));
        [["", "Use assignment type or name"], ["quiz", "Quiz"], ["test", "Test"], ["other", "Neither"]].forEach(([v, text]) => { const o = el("option", null, text); o.value = v; kind.append(o); });
        kind.value = it.masteryKind || ""; kind.onchange = () => { it.masteryKind = kind.value; saveItems(); };
        const std = field("Standards for matching (optional)", el("input")); std.value = it.std || ""; std.placeholder = "e.g. 8.11, 8.12"; std.maxLength = 160;
        std.onchange = () => { it.std = std.value.trim().slice(0, 160); saveItems(); };
        const pts = field("Out of (points)", el("input")); pts.type = "number"; pts.min = "1"; pts.step = "any"; pts.inputMode = "decimal"; pts.value = it.pts;
        pts.onchange = () => { const v = +pts.value; if (v > 0) { it.pts = v; saveItems(); draw(); } else pts.value = it.pts; };
        card.append(grid);
        const opts = el("div", "gbOpts");
        const cnt = el("label", "gbCheck"), cb = el("input"); cb.type = "checkbox"; cb.checked = !it.off; cb.onchange = () => { it.off = !cb.checked; saveItems(); }; cnt.append(cb, el("span", null, "Count this in the grade"));
        opts.append(cnt);
        const xc = el("label", "gbCheck"), xb = el("input"); xb.type = "checkbox"; xb.checked = !!it.xc; xb.onchange = () => { it.xc = xb.checked; saveItems(); draw(); }; xc.append(xb, el("span", null, "Extra credit (adds points, never adds to points possible)"));
        opts.append(xc);
        if (it.src.k === "hand") {
            const pers = el("div", "gbPers"); pers.append(el("span", null, "Periods"));
            PER.forEach(([p]) => { const l = el("label", "gbCheck"), c = el("input"); c.type = "checkbox"; c.checked = it.periods.includes(p); c.onchange = () => { it.periods = PER.map((x) => x[0]).filter((q) => (q === p ? c.checked : it.periods.includes(q))); if (!it.periods.length) { it.periods = [p]; c.checked = true; } saveItems(); }; l.append(c, el("span", null, p)); pers.append(l); });
            opts.append(pers);
        }
        opts.append(btn("btn ghost gbDel", "Remove column", () => {
            if (!confirm("Remove \"" + it.title + "\" from the gradebook? " + (it.src.k === "hand" ? "The scores typed for it are deleted." : "Its scores stay in " + (it.src.k === "asg" ? "Assignments" : "Class Data") + "; you can add it again from Add scores."))) return;
            D.items = D.items.filter((x) => x.id !== it.id); saveItems(); if (it.src.k === "hand") store.save("gb/s_" + it.id, { sc: {}, removed: true, at: Date.now() }); S.view = "table"; draw();
        }));
        card.append(opts); out.append(card);
        if ((it.periods || []).includes(S.period)) out.append(scaleCard(it, roster));

        // ---------- scores ----------
        const list = el("section", "gbCard gbScores"), lh = el("div", "gbListHead");
        lh.append(el("div", "gbListTop"), el("p", "gbHint", "Type points and press Enter to go down. Type m for missing, x for excused. 8/10 or 85% work too. Saves as you go."));
        lh.firstChild.append(el("h3", null, S.period + " period scores"), sortBox());
        list.append(lh);
        if (!(it.periods || []).includes(S.period)) { list.append(el("p", "pgWarn", "This column is not given to " + S.period + " period." + (it.src.k === "hand" ? " Tick " + S.period + " under Periods above to add it." : ""))); out.append(list); return; }
        const cells = G.cellsFor(it, S.period, roster, ctx());
        const linked = G.cellsFor(Object.assign({}, it, { id: "\u0000", scl: null }), S.period, roster, ctx());   // what the source says, before anything typed here
        const hand = D.hand.get(it.id) || { sc: {} }; if (!hand.sc) hand.sc = {}; D.hand.set(it.id, hand);
        const inputs = [];
        const rk = rankFor(roster), shownOrder = sortRows(roster.map((s, i) => ({ s, i })), S.rs, (x) => x.s, (x) => { const c = cells.get(x.i); return c && c.f != null ? c.f : null; }, (x) => rk(x.i));
        shownOrder.forEach(({ s, i }) => {
            const k = G.keyOf(S.period, s), row = el("div", "gbEntry"), c = cells.get(i), l = linked.get(i);
            const nm = el("div", "gbENm"); nm.append(el("b", null, s));
            if (l && l.f != null) nm.append(el("small", null, (it.src.k === "asg" ? "Assignment: " : "Class Data: ") + (l.before != null ? G.pct(l.before) + " → " : "") + G.pct(l.f) + (l.bx > 0 ? " · +" + l.bx + " bonus" : "") + (l.c != null ? " · " + G.pct(l.c) + " done" : "")));
            else if (it.src.k !== "hand") nm.append(el("small", null, it.src.k === "asg" ? "Not started" : "No score in the set"));
            const box = el("input", "gbIn"); box.inputMode = "decimal"; box.autocomplete = "off"; box.dataset.k = s; box.setAttribute("aria-label", "Points for " + s + " out of " + it.pts);
            const h = hand.sc[k] || {}; box.value = h.p != null ? h.p : ""; box.placeholder = l && l.f != null ? String(round2(l.f * it.pts)) : "";
            const of = el("span", "gbOf", "/ " + it.pts);
            const shown = el("span", "gbShown");
            const flag = (x, word) => { const b = btn("gbFlag", word, () => setFlag(x)); b.dataset.x = x; return b; };
            const fm = flag("m", "Missing"), fe = flag("ex", "Excused");
            const paint = () => { const cur = hand.sc[k] || {}; fm.setAttribute("aria-pressed", String(cur.x === "m")); fe.setAttribute("aria-pressed", String(cur.x === "ex")); const one = G.cellsFor(it, S.period, roster, ctx()).get(i); shown.textContent = !one ? "" : one.x === "ex" ? "EX" : one.f != null ? G.pct(one.f) : one.x === "m" ? "M" : ""; shown.dataset.v = one && one.f != null ? bandOf(one.f, st) : one && one.x === "m" ? "no" : ""; };
            const put = (patch) => { const cur = Object.assign({}, hand.sc[k] || {}, patch); if ((cur.p == null || cur.p === "") && !cur.x && !cur.n) delete hand.sc[k]; else hand.sc[k] = cur; handChanged(it.id); paint(); };
            function setFlag(x) { const cur = hand.sc[k] || {}; put({ x: cur.x === x ? "" : x }); }
            box.oninput = () => {
                const v = box.value.trim().toLowerCase();
                if (v === "m") { box.value = ""; put({ p: null, x: "m" }); return; }
                if (v === "x" || v === "ex") { box.value = ""; put({ p: null, x: "ex" }); return; }
                const p = G.parseScore(v, it.pts); box.classList.toggle("bad", !!v && p == null);
                if (!v) put({ p: null }); else if (p != null) put({ p, x: (hand.sc[k] || {}).x === "ex" ? "ex" : "" });
            };
            box.onchange = () => { const p = G.parseScore(box.value, it.pts); if (p != null && String(p) !== box.value.trim()) box.value = p; };
            box.onkeydown = (e) => { const j = inputs.indexOf(box); if (e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); (inputs[j + 1] || box).focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); (inputs[j - 1] || box).focus(); } };
            box.onfocus = () => box.select();
            inputs.push(box); paint();
            const ent = el("div", "gbEIn"); ent.append(box, of, shown);
            const fl = el("div", "gbFlags"); fl.append(fm, fe);
            row.append(nm, ent, fl); list.append(row);
            if (c && c.edited) row.classList.add("edited");
        });
        out.append(list);
        const f = inputs.find((x) => x.dataset.k === S.focus); if (f) setTimeout(() => { f.focus(); f.scrollIntoView({ block: "center" }); }, 30);
        S.focus = "";
    }

    /* ---------- bring scores in ---------- */
    function addView(out, st, cands) {
        out.append(el("h2", "gbH2", "Add scores"));
        out.append(el("p", "gbHint", "Assignments and Class Data sets that are not in the gradebook yet, newest first. Pick a category and add; scores keep updating from the source. Skip anything you don't grade (practice games, diagnostics)."));
        const hand = el("section", "gbCard gbAddHand"); hand.append(el("div", null), btn("btn go", "New grade by hand", () => newHand()));
        hand.firstChild.append(el("b", null, "Paper quiz, homework check, anything else"), el("small", null, "A column you type scores into, for " + S.period + " period (add other periods inside)."));
        out.append(hand);
        importCard(out, st);
        if (!cands.length) { out.append(el("p", "pgWarn", "Nothing new from Assignments or Class Data. When you assign something or import a set, it shows here.")); return; }
        const mine = cands.filter((c) => c.periods.includes(S.period)), other = cands.filter((c) => !c.periods.includes(S.period));
        // Dec 6 UX audit: two assignments with one title (one per period) read as a duplicate. Name the periods on the title.
        const seen = {}; cands.forEach((c) => { seen[c.title] = (seen[c.title] || 0) + 1; });
        const titleOf = (c) => seen[c.title] > 1 ? c.title + " (" + c.periods.join(", ") + ")" : c.title;
        const group = (title, list) => {
            if (!list.length) return; out.append(el("h3", "gbH3", title));
            list.forEach((c) => {
                const row = el("div", "gbCand"), info = el("div");
                info.append(el("b", null, titleOf(c)), el("small", null, c.from + " · " + c.kind + " · " + fmtDay(c.date) + " (" + ord(G.termOf(c.date, TERMS)) + " nine weeks) · " + c.periods.join(", ")));
                const sel = el("select", "gbSel"); sel.setAttribute("aria-label", "Category for " + c.title); st.cats.forEach((x) => { const o = el("option", null, x.name); o.value = x.id; sel.append(o); }); sel.value = c.cat;
                const acts = el("div", "gbRow");
                acts.append(sel, btn("btn go", "Add", () => {
                    const id = c.src.k === "asg" ? "a" + c.src.id : newId();
                    const it = G.makeItem(Object.assign({}, c, { cat: sel.value }), D.items.some((x) => x.id === id) ? newId() : id);
                    D.items.push(it); watchItem(it); saveItems(); status("Added " + short(c.title, 40), "ok"); draw();
                }), btn("btn ghost", "Skip", () => { D.skip.push(G.srcKey(c.src)); saveItems(); draw(); }));
                row.append(info, acts); out.append(row);
            });
        };
        group("For " + S.period + " period", mine); group("Other periods", other);
        if (D.skip.length) out.append(note(D.skip.length + " skipped. ", "Show them again", () => { D.skip = []; saveItems(); draw(); }));
    }

    /* ---------- bring grades in from a gradebook file (PowerSchool or any other) ---------- */
    // IMP = { file, sheets, sheet, read (GI.readGradeFile result), picks: { period: { fileIndex: rosterIndex } }, ch: [{ use, cat, pts, touched }] } | null
    let IMP = null, impDone = "";
    async function loadGradeFile(f) {
        impDone = ""; IMP = { file: f.name, sheets: null, sheet: 0, read: null, picks: {}, ch: null, error: "" };
        try {
            if (/\.xls$/i.test(f.name)) IMP.error = "This is an old Excel file (.xls). Save it as .xlsx or CSV and load that.";
            else if (/\.xlsx$/i.test(f.name)) {
                const { readXlsx } = await import("./xlsxRead.js?v=57");
                const sheets = (await readXlsx(f)).filter((x) => x.rows.length);
                if (!sheets.length) IMP.error = "That file has no filled-in sheets.";
                else { IMP.sheets = sheets; IMP.sheet = sheets.reduce((b, x, i) => (x.rows.length > sheets[b].rows.length ? i : b), 0); }
            } else {
                const { parseTable } = await import("./classData.js?v=59");
                IMP.sheets = [{ name: f.name, rows: parseTable(await f.text()) }];
            }
        } catch (e) { IMP.error = "I could not read that file. Save it as CSV and try again."; }
        if (IMP.sheets) readSheet();
        draw();
    }
    function readSheet() {
        IMP.read = GI.readGradeFile(IMP.sheets[IMP.sheet].rows); IMP.ch = null;
        if (!IMP.read.ok) IMP.error = IMP.read.why; else IMP.error = "";
    }
    function importPlan(st, roster) {
        const R = IMP.read, picks = IMP.picks[S.period] = IMP.picks[S.period] || {};
        const m = GI.matchStudents(R.students, roster, picks), plan = GI.planImport(R, m.map, roster, S.period, D.items, D.hand);
        if (!IMP.ch || IMP.ch.per !== S.period) {
            const old = IMP.ch || [];
            IMP.ch = plan.map((l, k) => ({ cat: (l.item && l.item.cat) || (old[k] && old[k].cat) || G.guessCat({ title: l.col.title }, st), pts: (l.item && l.item.pts) || (old[k] && old[k].pts) || l.col.pts }));
            IMP.ch.per = S.period;
        }
        return { m, plan, picks };
    }
    // ticked unless the teacher changed it: new and changed grades yes; already the same, or a name already used by Assignments / Class Data, no
    const useOf = (l, c) => l.status !== "same" && (c.use != null ? c.use : !l.linked);
    function importCard(out, st) {
        const card = el("section", "gbCard gbImp"), top = el("div", "gbImpTop"), ic = el("span", "gbImpIco"); ic.innerHTML = icon("upload");
        const tt = el("div", "gbImpT"); top.append(ic, tt); card.append(top);
        const pick = el("label", "btn " + (IMP ? "ghost" : "go") + " gbImpLoad"), inp = el("input"); inp.type = "file"; inp.hidden = true;
        inp.accept = ".xlsx,.csv,.tsv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        inp.onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) loadGradeFile(f); };
        pick.append(document.createTextNode(IMP ? "Load another file" : "Load a file"), inp);
        if (!IMP) {
            tt.append(el("b", null, "From PowerSchool or another gradebook"), el("small", null, "An Excel or CSV file with one row per student. In PowerSchool: Reports, then Scoresheet Report, saved as Excel."));
            top.append(pick); if (impDone) { const d = el("p", "gbImpOk gbImpDone", impDone + " "); d.append(btn("gbLink", "Open the gradebook", () => { impDone = ""; S.view = "table"; draw(); })); card.append(d); } out.append(card); return;
        }
        const R = IMP.read, ok = R && R.ok;
        tt.append(el("b", null, "From PowerSchool or another gradebook"), el("small", null, IMP.file + (ok ? " · " + (R.layout === "ps-one" ? "one assignment" : R.cols.length + (R.cols.length === 1 ? " grade" : " grades")) + ", " + R.students.length + " students" : "")));
        const acts = el("div", "gbRow"); acts.append(pick, btn("btn ghost", "Cancel", () => { IMP = null; draw(); })); top.append(acts);
        if (IMP.sheets && IMP.sheets.length > 1) {
            const f = el("label", "gbField gbImpSheet"); f.append(el("span", null, "Sheet"));
            const sel = el("select"); IMP.sheets.forEach((x, i) => { const o = el("option", null, x.name + " (" + x.rows.length + " rows)"); o.value = i; sel.append(o); }); sel.value = IMP.sheet;
            sel.onchange = () => { IMP.sheet = +sel.value; IMP.picks = {}; readSheet(); draw(); }; f.append(sel); card.append(f);
        }
        if (!ok) { card.append(el("p", "gbNote", IMP.error || "I could not read that file.")); out.append(card); return; }
        const roster = rosterOf(S.period);
        if (!roster.length) { card.append(el("p", "gbNote", "There is no roster for " + S.period + " period yet. Add it on the Rosters page, then load the file again.")); out.append(card); return; }
        const { m, plan, picks } = importPlan(st, roster);

        // step 1: names
        const s1 = el("div", "gbImpStep"), h1 = el("h4"); h1.append(el("i", null, "1"), document.createTextNode("Names")); s1.append(h1);
        const matched = m.map.filter((r) => r >= 0).length, left = Object.values(picks).filter((v) => +v === -1).length;
        const okp = el("p", "gbImpOk"); okp.innerHTML = icon("checkCircle"); okp.append(document.createTextNode(matched + " of " + R.students.length + " names match your " + S.period + " period roster." + (left ? " " + left + " left out." : "")));
        s1.append(okp);
        m.misses.forEach((k) => {
            const row = el("div", "gbImpFix"), ii = el("span", "gbImpI"); ii.innerHTML = icon("alertTriangle");
            row.append(ii, el("span", "gbImpWho", whyText(R.students[k].name, m.why[k], S.period)));
            const sel = el("select", "gbSel"); sel.setAttribute("aria-label", "Roster student for " + R.students[k].name);
            const taken = new Set(m.map.filter((r) => r >= 0));   // a roster line another name already fills is not offered twice
            [["", "Pick the student"], ...roster.map((r, i) => [String(i), r + (taken.has(i) ? " (already matched)" : "")]), ["-1", "Not in this class (leave out)"]].forEach(([v, t]) => { const o = el("option", null, t); o.value = v; if (v !== "" && +v >= 0 && taken.has(+v)) o.disabled = true; sel.append(o); });
            sel.onchange = () => { if (sel.value !== "") picks[k] = +sel.value; draw(); };
            row.append(sel); s1.append(row);
        });
        if (m.misses.length) s1.append(el("p", "gbHint", "Scores for a name you haven't picked are not brought in."));
        if (m.first.length) {   // Dec 31: a full name matched to a first name can be checked before anything is brought in
            const d = el("details", "gbImpFirst"); d.append(el("summary", null, "Check the " + m.first.length + (m.first.length === 1 ? " name" : " names") + " matched by first name"));
            const ul = el("ul"); m.first.forEach((k) => ul.append(el("li", null, R.students[k].name + " → " + roster[m.map[k]]))); d.append(ul); s1.append(d);
        }
        s1.append(orderRow(O.fileOrder(m.map, roster), roster));
        card.append(s1);

        // step 2: grades
        const s2 = el("div", "gbImpStep"), h2 = el("h4"); h2.append(el("i", null, "2"), document.createTextNode("Grades to bring in")); s2.append(h2);
        plan.forEach((l, k) => {
            const c = IMP.ch[k], row = el("div", "gbImpRow"), cb = el("input"); cb.type = "checkbox"; cb.checked = useOf(l, c); cb.disabled = l.status === "same";
            cb.setAttribute("aria-label", "Bring in " + l.col.title); cb.onchange = () => { c.use = cb.checked; draw(); };
            const info = el("div", "gbImpInfo"), t = G.termOf(l.col.date || G.isoDay(), TERMS);
            const when = l.col.date ? fmtDay(l.col.date) + (t && t !== S.term ? " (" + ord(t) + " nine weeks)" : "") : "No date in the file, so today";
            const meta = el("small"); meta.append(document.createTextNode(when + " · out of "));
            const pts = el("input", "gbImpPts"); pts.type = "number"; pts.min = "0.5"; pts.step = "any"; pts.value = c.pts; pts.setAttribute("aria-label", "Points possible for " + l.col.title);
            pts.onchange = () => { const v = +pts.value; if (v > 0) c.pts = v; else pts.value = c.pts; };
            meta.append(pts); if (l.col.ptsFrom === "guess" && !l.item) meta.append(el("em", null, " best guess from the top score"));
            info.append(el("b", null, l.col.title), meta);
            const cat = el("select", "gbSel"); cat.setAttribute("aria-label", "Category for " + l.col.title);
            st.cats.forEach((x) => { const o = el("option", null, x.name); o.value = x.id; cat.append(o); }); cat.value = c.cat; cat.onchange = () => { c.cat = cat.value; };
            const word = l.status === "same" ? "Already the same" : l.status === "new" ? (l.linked ? "Also in " + (l.linked.src.k === "asg" ? "Assignments" : "Class Data") : "New")
                : l.change ? (l.change + l.add) + (l.change + l.add === 1 ? " score changes" : " scores change") : l.add + (l.add === 1 ? " new score" : " new scores");
            const tag = el("span", "gbImpTag " + (l.status === "new" && l.linked ? "link" : l.status), word);
            if (l.linked) tag.title = "A column with this name already comes from " + (l.linked.src.k === "asg" ? "Assignments" : "Class Data") + ". Tick it only if it is a different grade.";
            row.append(cb, info, cat, tag); s2.append(row);
        });
        card.append(s2);
        const choices = plan.map((l, k) => Object.assign({}, IMP.ch[k], { use: useOf(l, IMP.ch[k]) })), n = choices.filter((c) => c.use).length, ft = el("div", "gbImpFoot");
        ft.append(el("small", null, "Names and student numbers in the file are never saved. Scores go in under each roster name, and loading the file again updates these columns instead of making copies. A blank in the file never erases a score."));
        const go = btn("btn go", n ? "Bring in " + n + (n === 1 ? " grade" : " grades") : "Nothing ticked", async () => {
            go.disabled = true; const res = GI.applyImport(plan, choices, S.period, D.items, D.hand, G.makeItem, newId, G.isoDay());
            status("Saving…", "wait");
            try {
                for (const [id, doc] of res.docs) { dirty.set(id, 0); D.hand.set(id, doc); await store.save("gb/s_" + id, { sc: doc.sc, at: Date.now() }); }
                D.items = res.items; await saveItems(); D.items.forEach(watchItem);
                res.docs.forEach((d, id) => dirty.delete(id));
                const parts = [res.made ? res.made + (res.made === 1 ? " new grade" : " new grades") : "", res.updated ? res.updated + (res.updated === 1 ? " grade updated" : " grades updated") : ""].filter(Boolean);
                impDone = (parts.join(" and ") || "Nothing changed") + " for " + S.period + " period from " + IMP.file + ".";
                IMP = null; status(demo ? "Sample data" : "Saved", "ok"); draw();
            } catch (e) { res.docs.forEach((d, id) => dirty.delete(id)); go.disabled = false; status("Not saved (" + ((e && e.code) || "error") + "). Try again.", "bad"); }
        });
        go.disabled = !n; ft.append(go); card.append(ft);
        out.append(card);
    }

    /* Dec 16 (Eddie): list the students in the PowerSchool file's order. Saves only roster names, in file order, in
       rosters/order. The roster itself and every score stay where they are; Grades and Assignments only show that order.
       Dec 17: that order is the Sort choice "PowerSchool order" (saving it picks it); "Roster order" stays the Rosters page. */
    function orderRow(names, roster) {
        const box = el("div", "gbImpOrder"), per = S.period, have = savedOrder(per);
        const same = have && O.orderOf(roster, have).join() === O.orderOf(roster, names).join();
        const save = async (list, done) => {
            status("Saving…", "wait");
            try { const doc = O.withPeriod(D.order, per, list); D.order = doc; await store.save("rosters/order", doc); if (list) { S.rs = "file"; sortPick(S.rs); } status(demo ? "Sample data" : "Saved", "ok"); impDone = ""; draw(); status(done, "ok"); }
            catch (e) { status("Not saved (" + ((e && e.code) || "error") + "). Try again.", "bad"); }
        };
        if (names.length < 2) return box;
        if (same) {
            box.append(el("p", "gbImpOk", "This file's order is saved for " + per + " period. Pick \u201cPowerSchool order\u201d under Sort on Grades or Assignments to list the students that way. \u201cRoster order\u201d is always the order on the Rosters page."));
            box.append(btn("gbLink", "Remove the saved PowerSchool order", () => save(null, per + " period: PowerSchool order removed")));
        } else {
            box.append(el("p", "gbHint", (have ? per + " period has a saved PowerSchool order from an earlier file. This file lists the students differently. " : "") + "\u201cRoster order\u201d is the order on the Rosters page; saving this file's order adds \u201cPowerSchool order\u201d under Sort."));
            box.append(btn("btn ghost", "Use this file's order for " + per + " period", () => save(names, per + " period now shows in this file's order")));
        }
        return box;
    }

    /* ---------- setup ---------- */
    function setupView(out, st) {
        const draft = JSON.parse(JSON.stringify(st));
        out.append(el("h2", "gbH2", "Setup"));
        const cats = el("section", "gbCard"); cats.append(el("h3", null, "Categories and weights"));
        cats.append(el("p", "gbHint", "Homework, Class Work, and Quizzes & Tests are filled in to start. Rename, add or remove categories to match your syllabus. With no percentages the grade is total points; enter your school's weights to switch to a weighted average."));
        const list = el("div", "gbCats"), total = el("p", "gbTotal");
        const paintTotal = () => { const t = draft.cats.reduce((s, c) => s + (+c.w || 0), 0); total.textContent = t ? "Weights add to " + t + "%" + (t === 100 ? "." : ". They don't have to add to 100; each is used as a share of the total.") : "No weights: total points."; total.dataset.v = t && t !== 100 ? "mid" : ""; };
        const paint = () => {
            list.replaceChildren();
            draft.cats.forEach((c, i) => {
                const row = el("div", "gbCatRow");
                const n = el("input"); n.value = c.name; n.maxLength = 40; n.setAttribute("aria-label", "Category name"); n.oninput = () => { c.name = n.value; };
                const w = el("input"); w.type = "number"; w.min = "0"; w.max = "100"; w.inputMode = "numeric"; w.value = c.w || ""; w.placeholder = "–"; w.setAttribute("aria-label", c.name + " weight percent"); w.oninput = () => { c.w = Math.max(0, Math.min(100, +w.value || 0)); paintTotal(); };
                const used = D.items.filter((it) => it.cat === c.id).length;
                const rm = btn("btn ghost", "Remove", () => { if (used) { alertNote(row, "Move its " + used + " columns to another category first."); return; } draft.cats.splice(i, 1); paint(); }); rm.disabled = draft.cats.length < 2;
                const wl = el("label", "gbW"); wl.append(w, el("span", null, "%"));
                row.append(n, wl, el("small", null, used + (used === 1 ? " column" : " columns")), rm); list.append(row);
            });
            paintTotal();
        };
        paint(); cats.append(list, total, btn("btn ghost", "+ Category", () => { draft.cats.push({ id: "c" + newId().slice(-6), name: "New category", w: 0 }); paint(); }));
        out.append(cats);

        const pol = el("section", "gbCard"); pol.append(el("h3", null, "Missing work"));
        [["zero", "Missing counts as 0 until a score arrives"], ["blank", "Missing is shown but left out of the grade"]].forEach(([v, t]) => { const l = el("label", "gbCheck"), r = el("input"); r.type = "radio"; r.name = "gbMiss"; r.checked = draft.missing === v; r.onchange = () => { draft.missing = v; }; l.append(r, el("span", null, t)); pol.append(l); });
        pol.append(el("p", "gbHint", "Either way a blank score (not entered yet) is never a 0, and a score that comes in replaces the M."));
        out.append(pol);

        const sc = el("section", "gbCard"); sc.append(el("h3", null, "Letter grades"), el("p", "gbHint", "The lowest score for each letter. The usual 10-point scale is filled in; change it if your school's differs."));
        const sg = el("div", "gbScale");
        draft.scale.forEach((row) => { const l = el("label", "gbField"); const i = el("input"); i.type = "number"; i.min = "0"; i.max = "100"; i.value = row[1]; i.disabled = row[1] === 0 && row === draft.scale[draft.scale.length - 1]; i.oninput = () => { row[1] = +i.value || 0; }; l.append(el("span", null, row[0]), i); sg.append(l); });
        sc.append(sg); out.append(sc);
        const save = btn("btn go gbSave", "Save setup", async () => { draft.cats.forEach((c) => { c.name = String(c.name || "").trim() || "Category"; }); try { await saveSetup(G.cleanSetup(draft)); status(demo ? "Sample data" : "Saved", "ok"); S.view = "table"; draw(); } catch (e) { status("Not saved (" + ((e && e.code) || "error") + ")", "bad"); } });
        out.append(save);
    }
    function alertNote(row, text) { let n = row.querySelector(".gbErr"); if (!n) { n = el("small", "gbErr"); row.append(n); } n.textContent = text; }

    /* ---------- one student ---------- */
    function openKid(i) {
        const st = setup(), roster = rosterOf(S.period), name = roster[i], C = ctx();
        const items = D.items.filter((it) => (it.periods || []).includes(S.period) && G.termOf(it.date, TERMS) === S.term);
        const cellsOf = (it) => G.cellsFor(it, S.period, roster, C).get(i) || null;
        const list = items.map((item) => ({ item, cell: cellsOf(item) }));
        const g = G.gradeOf(list, st);
        const dlg = $("kid"); dlg.replaceChildren();
        const head = el("div", "pgKHead"), h = el("h2", null, name); h.id = "kidName";
        head.append(h, btn("btn ghost", "Close", () => dlg.close())); dlg.append(head);
        const top = el("div", "gbKTop"), big = el("div", "gbKBig"); big.dataset.v = bandOf(g.v, st);
        big.append(el("b", null, g.v == null ? "–" : G.pct(g.v, 1)), el("span", null, g.letter || "No grade yet"));
        const facts = el("div", "gbKFacts");
        facts.append(el("p", null, S.period + " period · " + termName()), el("p", null, g.n + " graded" + (g.missing ? " · " + g.missing + " missing" : "")), el("p", "gbHint", G.weighted(st) ? "Weighted by category" : "Total points"));
        top.append(big, facts); dlg.append(top);

        dlg.append(el("h3", null, "By category"));
        const cats = el("div", "gbKCats");
        g.cats.forEach((c) => {
            const row = el("div", "gbKCat"), bar = el("div", "gbMeter"), fill = el("span"); fill.style.width = c.v == null ? "0" : Math.round(c.v * 100) + "%"; fill.dataset.v = bandOf(c.v, st); bar.append(fill);
            const lab = el("div"); lab.append(el("b", null, c.name), el("small", null, (G.weighted(st) ? c.w + "% weight" + (c.v != null && c.share ? " (counts " + Math.round(c.share * 100) + "% now)" : "") : c.n ? Math.round(c.share * 100) + "% of the points" : "") + (c.n ? " · " + round2(c.earned) + " of " + round2(c.possible) + " pts" : " · nothing graded yet")));
            row.append(lab, bar, el("b", "gbKPct", c.v == null ? "–" : G.pct(c.v))); cats.append(row);
        });
        dlg.append(cats);

        const tr = G.trajectory(items, cellsOf, st);
        if (tr.length >= 2) {
            dlg.append(el("h3", null, "How the grade moved"));
            const cMin = (st.scale.find((x) => x[0] === "C") || [0, 70])[1] / 100;
            const box = el("div", "pgCard"); box.append(lineChart(tr.map((p) => ({ d: p.d, v: p.v, label: p.label })), { h: 200, title: name + " term grade over time", refs: [{ v: cMin, label: "C", kind: "cut" }] })); dlg.append(box);
            const first = tr[0].v, last = tr[tr.length - 1].v, diff = Math.round((last - first) * 100);
            dlg.append(el("p", "pgTrend", diff > 0 ? "Up " + diff + " points since the first grade this nine weeks." : diff < 0 ? "Down " + -diff + " points since the first grade this nine weeks." : "Steady since the first grade this nine weeks."));
        }

        dlg.append(el("h3", null, "Every score"));
        const tw = el("div", "gbWrap"), t = el("table", "gbTbl gbKTbl"), hr = el("tr");
        ["Date", "What", "Category", "Grade", "Done"].forEach((x) => hr.append(el("th", null, x)));
        const th = el("thead"); th.append(hr); t.append(th); const tb = el("tbody");
        list.slice().sort((a, b) => b.item.date.localeCompare(a.item.date)).forEach(({ item, cell }) => {
            const r = el("tr"); r.append(el("td", null, fmtDay(item.date)));
            const w = el("td", "gbKWhat"); w.append(el("b", null, item.title)); const tags = [srcWord(item)]; if (item.off) tags.push("not counted"); if (cell && cell.edited) tags.push("typed in"); w.append(el("small", null, tags.join(" · "))); r.append(w);
            r.append(el("td", null, catOf(st, item.cat).name));
            const gc = el("td", "gbCell"); fillCell(gc, cell, item); gc.dataset.v = cell && cell.f != null && !item.off ? bandOf(cell.f, st) : cell && cell.x === "m" ? "no" : ""; r.append(gc);
            r.append(el("td", null, cell && cell.c != null ? G.pct(cell.c) : "–"));
            tb.append(r);
        });
        if (!list.length) { const r = el("tr"), td = el("td", null, "Nothing in the gradebook for this nine weeks yet."); td.colSpan = 5; r.append(td); tb.append(r); }
        t.append(tb); tw.append(t); dlg.append(tw);

        // What the work says they can do: the Student Progress record for this student (Class Data, Assignments, Vault Raid).
        const cls = CLS[S.period], codes = new Set(((STANDARDS[cls] || {}).standards || []).map((s) => s.code));
        const P = buildProgress({ roster, codes, imports: [...C.imports.values()], period: S.period, cut: 0.7 });
        const rec = P.students.find((x) => x.i === i);
        dlg.append(el("h3", null, "What the work says, by standard"));
        if (rec && rec.stds.length) {
            dlg.append(el("p", "gbHint", "From the same scores, matched to standards (latest work, 70% help line). A grade is the average; this is what's behind it."));
            const sg = el("div", "gbKStds");
            rec.stds.slice().sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })).forEach((x) => {
                const s = ((STANDARDS[cls] || {}).standards || []).find((y) => y.code === x.code);
                const c = el("div", "gbKStd"); c.dataset.v = x.band === "ok" ? "ok" : x.band === "mid" ? "mid" : "no";
                c.append(el("b", null, x.code + " · " + BAND_WORD[x.band]), el("small", null, G.pct(x.latest) + " latest · " + x.n + (x.n === 1 ? " score" : " scores") + (s && s.text ? " · " + s.text : "")));
                sg.append(c);
            });
            dlg.append(sg);
        } else dlg.append(el("p", "gbHint", "No scores tagged with a standard yet. Assignments from the standards bank, and Class Data sets with a standard, fill this in."));
        const lk = el("a", "btn ghost gbOpen", "Open in Student Progress"); lk.href = "progress.html" + (demo ? "?demo" : ""); dlg.append(lk);
        if (!dlg.open) dlg.showModal();
    }

    draw();
}

/* ==========================================
   Anchor Board — the games home (gamehome.html, also at /games). Dec 21, 2026.
   Eddie: the game feature "open to the public a direct link but it is still attached to anchor board", "Start phase 1".

   Signed out: what the games are, Join a game, Teacher sign in. Signed in: the games, question sets, results.
   Sets and results are the ones the rest of Anchor Board uses (games/index, games/s_<id>, games/results), so a set made
   here opens on the Remote and one made in the Question Maker opens here. Plans: js/plans.js. Nothing is sold yet.
========================================== */
import { GAME_NAME, MODES } from "./modeCore.js?v=2";
import { mathText } from "./vaultCore.js?v=80";
import * as GS from "./gameSets.js?v=2";
import { planCan } from "./plans.js?v=1";
import { myAccountPlan, previewing } from "./gamePlan.js?v=1";
import * as store from "./boardStore.js?v=63";
import { waitForUser } from "./auth.js";

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const btn = (c, x, fn) => { const b = el("button", c, x); b.type = "button"; if (fn) b.onclick = fn; return b; };
const link = (c, x, href) => { const a = el("a", c, x); a.href = href; return a; };
const math = (t, c, x) => { const e = el(t, c); e.append(mathText(String(x == null ? "" : x))); return e; };
const say = (t, s) => { const n = $("status"); n.hidden = !t; n.textContent = t; n.dataset.state = s || "wait"; };
const why = (e) => " (" + ((e && e.code) || "connection") + ")";
const day = (t) => { const d = typeof t === "string" ? new Date(t + "T12:00:00") : new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
const plural = (n, one) => n + " " + one + (n === 1 ? "" : "s");
const EMU = new URLSearchParams(location.search).has("emu") ? "emu&" : "", main = $("main");
$("brand").textContent = GAME_NAME; document.title = GAME_NAME + " | Anchor Board";

let PLAN = null, INDEX = null, RESULTS = null, ed = null, armed = "", openRes = "", busy = false;
const can = (w) => planCan(PLAN, w);

/* ---------- the games, as picture cards ---------- */
function modeCards(open) {
    const row = el("div", "ghmodes");
    MODES.forEach((m) => {
        const c = el("div", "ghmode" + (open(m.k) ? "" : " locked")), im = el("img"); im.src = "art/modes/card-" + m.k + ".webp"; im.alt = ""; im.width = 240; im.height = 150;
        c.append(im, el("b", null, m.nm), el("p", null, m.tag), el("small", null, open(m.k) ? m.kind : "Games Plus")); row.append(c);
    });
    return row;
}
function landing() {
    const h = el("section", "ghhero"), a = el("div", "ghacts");
    a.append(link("btn go", "Join a game", "join"), link("btn ghost", "Teacher sign in", "login.html"));
    h.append(el("h1", null, "Live review games for your class"), el("p", null, "Put a code on the board. Students join with a first name and no account, answer your questions, and play."), a,
        el("small", null, "Teacher accounts are by invitation for now."));
    const s = el("section"); s.append(el("h2", null, "The games"), modeCards(() => true));
    main.replaceChildren(h, s);
}

/* ---------- signed in ---------- */
function home() {
    const top = el("section", "ghtop"), t = el("div"); t.append(el("h1", null, "Play a game"), el("p", "sub", "Pick a question set below, or start with the last one you used."));
    const has = INDEX && INDEX.length; top.append(t, has ? link("btn go", "Start a game", "gamehost.html?" + EMU) : btn("btn go", "Make your first set", () => openEditor()));
    const parts = [top];
    if (previewing()) { const p = el("p", "ghnote"); p.append("You are looking at this page as a " + PLAN.nm + " account. "); p.append(link("", "Back to your own", "gamehome.html?" + EMU + "as=full")); parts.push(p); }
    const g = el("section"); g.append(el("h2", null, "The games"), modeCards((k) => can("mode:" + k)));
    if (PLAN.k === "games") g.append(el("p", "sub", "Your plan has " + MODES.filter((m) => can("mode:" + m.k)).map((m) => m.nm).join(" and ") + ", up to " + PLAN.cap + " players and " + PLAN.sets + " question sets. Games Plus adds every game, exit tickets, follow-up games, saved reports and the standards bank. It isn't for sale yet."));
    parts.push(g, setsBox(), resultsBox());
    main.replaceChildren(...parts);
}
function setsBox() {
    const s = el("section"), h = el("div", "ghhead"); s.id = "sets"; h.append(el("h2", null, "Your question sets" + (PLAN.sets && INDEX ? " (" + INDEX.length + " of " + PLAN.sets + ")" : "")), btn("btn ghost", "New set", () => openEditor())); s.append(h);
    if (!INDEX) { s.append(el("p", "sub", "Getting your sets…")); return s; }
    if (!INDEX.length) { s.append(el("p", "sub", "No sets yet. Type questions in, or paste them from a spreadsheet or another game site.")); return s; }
    const l = el("div", "ghlist");
    INDEX.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).forEach((m) => {
        const r = el("div", "ghrow"), t = el("div", "ghrt"), a = el("div", "ghra"); r.dataset.id = m.id;
        t.append(el("b", null, m.title || "Review game"), el("small", null, plural(+m.clues || 0, "question") + (m.at ? " · " + day(m.at) : "")));
        const rm = btn("ghlink", armed === m.id ? "Tap again to remove" : "Remove", () => remove(m));
        a.append(link("btn go", "Play", "gamehost.html?" + EMU + "vset=" + encodeURIComponent(m.id)), btn("ghlink", "Edit", () => openEditor(m)), btn("ghlink", "Copy", () => openEditor(m, true)), rm);
        r.append(t, a); l.append(r);
    });
    s.append(l); return s;
}
async function remove(m) {
    if (armed !== m.id) { armed = m.id; home(); setTimeout(() => { if (armed === m.id) { armed = ""; if (!ed) home(); } }, 4000); return; }
    armed = ""; say("Removing…");
    try {
        await store.save("games/index", { sets: INDEX.filter((x) => x.id !== m.id), at: Date.now() });
        await store.save("games/s_" + m.id, { removed: true, at: Date.now() }); say("Removed", "ok");
    } catch (e) { say("Could not remove it" + why(e), "bad"); }
}
function resultsBox() {
    const s = el("section"); s.id = "results"; s.append(el("h2", null, "Results"));
    if (!can("results")) { s.append(el("p", "sub", "Your report shows when a game ends. Download it before you close the room. Games Plus keeps them here.")); return s; }
    const list = (RESULTS || []).filter((r) => r.kind === "vault").sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, PLAN.results);
    if (!list.length) { s.append(el("p", "sub", RESULTS ? "No saved reports yet. When a game ends, tap Save this report." : "Getting your results…")); return s; }
    const l = el("div", "ghlist");
    list.forEach((r) => {
        const x = GS.resultLine(r), d = el("details", "ghres"), sm = el("summary"), t = el("div", "ghrt"); d.open = openRes === r.id; d.ontoggle = () => { if (d.open) openRes = r.id; else if (openRes === r.id) openRes = ""; };
        t.append(el("b", null, r.title || "Review game"), el("small", null, [r.game || "Vault Raid", day(r.date), plural(x.players, "player")].filter(Boolean).join(" · ")));
        sm.append(t, el("span", "ghpct", x.pct == null ? "" : x.pct + "% right")); d.append(sm);
        const tb = el("table"), hd = el("tr"); ["Player", "Score", "Right"].forEach((k) => hd.append(el("th", null, k))); tb.append(hd);
        (r.teams || []).forEach((p) => { const tr = el("tr"); tr.append(el("td", null, p.n), el("td", null, String(p.s)), el("td", null, (p.ok || 0) + " of " + (p.of || 0))); tb.append(tr); });
        d.append(tb);
        if ((r.miss || []).length) { d.append(el("h3", null, "Missed most")); const ul = el("ul"); r.miss.slice(0, 8).forEach((m) => { const li = el("li"); li.append(math("span", null, m.q), el("small", null, m.ok + " of " + m.of + " right · answer ")); li.lastChild.append(mathText(String(m.a))); ul.append(li); }); d.append(ul); }
        l.append(d);
    });
    s.append(l);
    return s;
}

/* ---------- the set editor ---------- */
/** Games Free keeps a few sets (js/plans.js); the rules hold the same number. */
const fullUp = () => !!PLAN.sets && !!INDEX && INDEX.length >= PLAN.sets;
const newRow = (c) => ({ c: c || "", q: "", a: "", w: [] });
async function openEditor(m, copy) {
    if (busy) return;
    if ((!m || copy) && fullUp()) { say("Your plan keeps " + PLAN.sets + " sets. Remove one to add another.", "bad"); return; }
    let doc = null;
    if (m) {
        busy = true; say("Opening…");
        try { doc = await store.rooms.get("teacher/" + store.rooms.uid() + "/games/s_" + m.id); } catch (e) { busy = false; say("Could not open that set" + why(e), "bad"); return; }
        busy = false; if (!doc || doc.removed) { say("That set is gone", "bad"); return; } say("Live", "ok");
    }
    const rows = GS.fromDoc(doc); if (!rows.length) rows.push(newRow());
    ed = { id: m && !copy ? m.id : "", title: m ? (copy ? "Copy of " : "") + (doc.title || "") : "", per: (doc && doc.per) || (m && m.per) || [], final: (doc && doc.final) || null, rows, tried: false, dirty: !!copy };
    drawEditor(); scrollTo(0, 0);
}
function closeEditor() { ed = null; history.replaceState(null, "", "gamehome.html" + (EMU ? "?emu" : "")); home(); scrollTo(0, 0); }
addEventListener("beforeunload", (e) => { if (ed && ed.dirty) e.preventDefault(); });
function drawEditor(focusLast) {
    const s = el("section", "ghed"), h = el("div", "ghhead"); h.append(el("h1", null, ed.id ? "Edit set" : "New set"));
    const ti = el("input"), tl = el("label", "ghf", "Name of the set"); ti.type = "text"; ti.id = "edTitle"; ti.maxLength = 80; ti.value = ed.title; ti.placeholder = "Example: Two-step equations review"; ti.oninput = () => { ed.title = ti.value; ed.dirty = true; }; tl.append(ti);
    const add = el("div", "ghadd"), n = ed.rows.filter((x) => !GS.blankRow(x)).length; add.append(btn("btn ghost", "Paste or import", openImport));
    add.append(can("bank") ? btn("btn ghost", "Add from the standards bank", openBank) : el("span", "ghlock", "The standards bank is part of Games Plus"));
    const list = el("div", "ghqs"); ed.rows.forEach((x, i) => list.append(rowBox(x, i)));
    const full = ed.rows.length >= GS.SET_MAX, more = btn("btn ghost", "Add a question", () => { ed.rows.push(newRow((ed.rows[ed.rows.length - 1] || {}).c)); ed.dirty = true; drawEditor(true); }); more.disabled = full; more.id = "edAdd";
    const foot = el("div", "ghfoot"), save = btn("btn go", "Save", saveSet); save.id = "edSave"; save.disabled = busy;
    const back = btn("btn ghost", "Close", () => { if (ed.dirty && back.dataset.sure !== "1") { back.dataset.sure = "1"; back.textContent = "Close without saving"; return; } closeEditor(); });
    foot.append(save, back, el("span", "sub", plural(n, "question") + (full ? ". That is the most a set can hold." : ". A game needs at least 3.")));
    s.append(h, tl, add, list, more, foot); main.replaceChildren(s);
    if (focusLast) { const q = list.lastChild.querySelector("textarea"); q.focus(); q.scrollIntoView({ block: "center" }); }
}
function rowBox(x, i) {
    const b = el("div", "ghq"), top = el("div", "ghqt"); top.append(el("b", null, String(i + 1)));
    const f = (cls, label, v, ph, set, area) => { const l = el("label", "ghf " + cls, label), n = el(area ? "textarea" : "input"); if (!area) n.type = "text"; else n.rows = 2; n.value = v || ""; n.placeholder = ph; n.maxLength = area ? 400 : 200; n.oninput = () => { set(n.value); ed.dirty = true; if (ed.tried) mark(); }; l.append(n); return l; };
    top.append(btn("ghlink", "Remove", () => { ed.rows.splice(i, 1); if (!ed.rows.length) ed.rows.push(newRow()); ed.dirty = true; drawEditor(); }));
    const g = el("div", "ghqg"), msg = el("p", "ghbad"), mark = () => { msg.textContent = GS.problem(x); };
    g.append(f("gq", "Question", x.q, "Solve 2x + 3 = 11", (v) => { x.q = v; }, true));
    if (x.locked) { g.append(el("p", "sub", "Answer: " + x.a + ". This question type is edited in Anchor Board's Question Maker.")); g.querySelector("textarea").disabled = true; }
    else {
        g.append(f("ga", "Answer", x.a, "x = 4", (v) => { x.a = v; }));
        const w = el("div", "ghw"); w.append(el("span", null, "Wrong choices (leave empty and students type the answer)"));
        for (let k = 0; k < Math.max(3, x.w.length); k++) { const n = el("input"); n.type = "text"; n.maxLength = 200; n.value = x.w[k] || ""; n.setAttribute("aria-label", "Wrong choice " + (k + 1)); n.oninput = () => { x.w[k] = n.value; for (let j = 0; j < x.w.length; j++) if (x.w[j] == null) x.w[j] = ""; ed.dirty = true; if (ed.tried) mark(); }; w.append(n); }
        g.append(w);
    }
    g.append(f("gc", "Topic (optional)", x.c, "Equations", (v) => { x.c = v.slice(0, 60); }));
    if (ed.tried) mark(); b.append(top, g, msg); return b;
}
async function saveSet() {
    if (busy) return; ed.tried = true;
    const bad = ed.rows.findIndex((x) => GS.problem(x)), n = ed.rows.filter((x) => !GS.blankRow(x)).length;
    if (!ed.title.trim()) { say("Name the set first", "bad"); $("edTitle").focus(); return; }
    if (!n) { say("Add a question first", "bad"); return; }
    if (bad >= 0) { drawEditor(); say("Question " + (bad + 1) + ": " + GS.problem(ed.rows[bad]), "bad"); document.querySelectorAll(".ghq")[bad].scrollIntoView({ block: "center" }); return; }
    busy = true; $("edSave").disabled = true; say("Saving…");
    const at = Date.now(), id = ed.id || at.toString(36) + Math.random().toString(36).slice(2, 6), doc = GS.toDoc({ id, title: ed.title, per: ed.per, final: ed.final }, ed.rows);
    try {
        await store.save("games/s_" + id, { at, ...doc });
        const cur = await store.rooms.get("teacher/" + store.rooms.uid() + "/games/index"), meta = { id, title: doc.title, cats: doc.cats.length, clues: GS.countOf(doc), final: !!doc.final, per: doc.per, maker: 1, at };
        INDEX = ((cur && cur.sets) || []).filter((x) => x && x.id && x.id !== id).concat([meta]); await store.save("games/index", { sets: INDEX, at });
        busy = false; ed.dirty = false; closeEditor(); say("Saved", "ok");
    } catch (e) { busy = false; $("edSave").disabled = false; say("Could not save" + why(e) + ". Your questions are still here.", "bad"); }
}
function addRows(list) {
    if (ed.rows.length === 1 && GS.blankRow(ed.rows[0])) ed.rows = [];
    const room = GS.SET_MAX - ed.rows.length, put = list.slice(0, Math.max(0, room)); ed.rows.push(...put); if (!ed.rows.length) ed.rows.push(newRow()); ed.dirty = true; drawEditor();
    say(plural(put.length, "question") + " added" + (list.length > put.length ? ". " + (list.length - put.length) + " didn't fit." : ""), "ok");
}
function dialog(title) {
    const d = el("dialog", "ghdlg"), h = el("div", "ghhead"); h.append(el("h2", null, title), btn("ghlink", "Close", () => d.close())); d.append(h); d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal(); return d;
}
async function openImport() {
    const { parseTable, readQuestions } = await import("./importSet.js?v=57");
    const d = dialog("Paste or import"), t = el("textarea"), f = el("input"), note = el("p", "sub"), row = el("div", "ghfoot"); t.rows = 8; t.setAttribute("aria-label", "Paste questions here"); t.placeholder = "Question, then answer, one on each line.\nPaste cells from a spreadsheet, headings included."; f.type = "file"; f.accept = ".csv,.tsv,.txt,text/csv,text/plain"; f.setAttribute("aria-label", "Choose a CSV file");
    note.setAttribute("role", "status");
    f.onchange = async () => { const x = f.files[0]; if (!x) return; if (/\.xlsx?$/i.test(x.name)) { note.textContent = "That is an Excel file. Open it, copy the cells and paste them here."; return; } if (x.size > 2e6) { note.textContent = "That file is too big for a question set."; return; } t.value = await x.text(); };
    row.append(btn("btn go", "Add these questions", () => {
        const got = readQuestions(parseTable(t.value), true);
        if (!got.items.length) { note.textContent = "No questions with answers were found. Include the heading row (Question, Answer) when you copy." + (got.skipped.length ? " " + got.skipped[0] : ""); return; }
        d.close(); addRows(got.items.map(GS.fromImport)); if (got.skipped.length) say(plural(got.items.length, "question") + " added, " + plural(got.skipped.length, "row") + " skipped. Check every answer.", "ok");
    }));
    d.append(el("p", "sub", "A spreadsheet export from another quiz site works too. The site can't check your answers, so read them over."), t, f, note, row);
}
const COURSES = [["g7", "7th Grade"], ["g8", "8th Grade"], ["alg1", "Algebra I"], ["g6", "6th Grade"], ["g5", "5th Grade"], ["g4", "4th Grade"], ["g3", "3rd Grade"], ["g2", "2nd Grade"], ["geo", "Geometry"], ["alg2", "Algebra II"], ["precalc", "Precalculus"], ["mm", "Math Modeling"], ["afm", "Finite Math"]];
const LV = { 1: "On-ramp", 2: "On level", 3: "Stretch" };
async function openBank() {
    const d = dialog("Standards bank"), bar = el("div", "ghbar"), c = el("select"), sd = el("select"), box = el("div", "ghbank"), row = el("div", "ghfoot"), picked = new Map(), go = btn("btn go", "Add questions", () => { d.close(); addRows([...picked.values()].map(GS.fromBank)); });
    COURSES.forEach(([k, n]) => { const o = el("option", null, n); o.value = k; c.append(o); }); c.setAttribute("aria-label", "Course"); sd.setAttribute("aria-label", "Standard");
    const STD = (await import("../data/standards.js?v=68")).STANDARDS, words = new Map(); Object.values(STD).forEach((k) => k.standards.forEach((x) => words.set(x.code, x.text)));
    let items = []; const foot = () => { go.disabled = !picked.size; go.textContent = picked.size ? "Add " + plural(picked.size, "question") : "Add questions"; };
    const draw = () => {
        box.replaceChildren(el("p", "sub", words.get(sd.value) || ""));
        items.filter((x) => x.std === sd.value).forEach((x) => { const l = el("label", "ghbk"), i = el("input"), t = el("span"); i.type = "checkbox"; i.checked = picked.has(x.id); i.onchange = () => { if (i.checked) picked.set(x.id, x); else picked.delete(x.id); foot(); };
            t.append(math("span", null, GS.shown(x.q)), el("small", null, (LV[x.lvl] || "") + (x.choices ? " · multiple choice" : "") + " · answer ")); t.lastChild.append(mathText(GS.shown(x.a))); l.append(i, t); box.append(l); });
    };
    const load = async () => {
        box.replaceChildren(el("p", "sub", "Getting the problems…")); const want = c.value;
        try { const m = await import("../data/stdbank/" + want + ".js?v=6"); if (want !== c.value) return; items = m.default.items.filter(GS.bankOk); } catch { box.replaceChildren(el("p", "sub", "Could not load that course. Check the connection and pick it again.")); return; }
        sd.replaceChildren(); [...new Set(items.map((x) => x.std))].forEach((k) => { const o = el("option", null, k); o.value = k; sd.append(o); }); draw();
    };
    c.onchange = load; sd.onchange = draw; bar.append(c, sd); row.append(go); foot();
    d.append(el("p", "sub", "Written for the Alabama Course of Study."), bar, box, row); await load();
}

/* ---------- start ---------- */
const user = await store.ready();
if (!user) landing();
else {
    PLAN = await myAccountPlan(await waitForUser());
    $("plan").textContent = PLAN.nm; $("plan").hidden = false; $("full").hidden = PLAN.k !== "full" && !previewing(); $("out").hidden = false;
    $("out").onclick = async () => { try { await store.signOut(); } finally { location.replace("gamehome.html"); } };
    const q = new URLSearchParams(location.search); let first = true;
    store.watch("games/index", (snap) => {
        if (snap.pending) return; INDEX = ((snap.exists && snap.data && snap.data.sets) || []).filter((x) => x && x.id); if (first) say("Live", "ok"); if (!ed) home();
        if (first) { first = false; if (q.has("new")) openEditor(); else if (q.get("edit")) { const m = INDEX.find((x) => x.id === q.get("edit")); if (m) openEditor(m); } else if (location.hash === "#results") $("results").scrollIntoView(); }
    }, (e) => say("Could not load your sets" + why(e), "bad"));
    if (can("results")) store.watch("games/results", (snap) => { if (snap.pending) return; RESULTS = ((snap.exists && snap.data && snap.data.list) || []).filter((r) => r && r.id); if (!ed && INDEX) home(); }, () => { RESULTS = []; if (!ed && INDEX) home(); });
}

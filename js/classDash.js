/* ==========================================
   Anchor Board — the student dashboard on the Class Page (Dec 15, 2026). Eddie's mockup "Student Assignment Dashboard v5",
   Phase 1: no login. Rules: js/classDashCore.js. Mounted by js/classPage.js.
     · This week's target and what to bring
     · Were you out? pick the days you missed (this week and the two weeks before) and get each day's catch-up:
       the papers to pick up (a checklist and a note for the teacher), the guided notes and video, make-up practice
     · The feed: This week / Past weeks, All / To do / Done, each day's work, the homework packet, open assignments
       (an assignment opens do.html, where the student types the join code given in class; no code is ever public)
     · Practice with step hints: fresh-number problems (js/freshAll.js, text and pictures) for the day's or week's standards, new numbers every time,
       so the week's quiz and test problems never show up here. Hints are the template's own steps, one at a time.
   Saved on this device only (localStorage "anchorboard-class:<teacher>:<class>"): Done marks, missed days, papers picked up.
   Nothing about a student goes to the database (storing student data waits on district approval).
========================================== */
import { classEntry } from "./shareToken.js?v=2";
import * as K from "./classDashCore.js?v=2";

const KEY = (T, C) => "anchorboard-class:" + T + ":" + C;
function load(T, C) { try { const o = JSON.parse(localStorage.getItem(KEY(T, C)) || "{}"); return { done: o.done || {}, out: o.out || [], got: o.got || {}, caught: o.caught || {} }; } catch (e) { return { done: {}, out: [], got: {}, caught: {} }; } }
function save(T, C, s) { try { localStorage.setItem(KEY(T, C), JSON.stringify(s)); } catch (e) { /* private mode: fine for this visit */ } }

/** ctx: { el, rich, T, C, week, cls, index, asgList, about, cvDoc, loadWeek(id) → Promise<{ week, cls } | null>,
    openPaper(kind, week, cls), video(week, i) → element | null, glance() } */
export function mountDash(ctx) {
    const { el, rich, T, C } = ctx, S = load(T, C), today = K.todayIso();
    const teacher = (ctx.about && ctx.about.teacher) || "your teacher";
    const store = () => save(T, C, S);
    const btn = (text, cls, fn) => { const b = el("button", "cp-btn" + (cls ? " " + cls : ""), text); b.type = "button"; if (fn) b.onclick = fn; return b; };
    const chip = (text, cls) => el("span", "cd-chip" + (cls ? " " + cls : ""), text);

    /* ---------- weeks: this one and the two before, loaded when first needed ---------- */
    const order = [...((ctx.index && ctx.index.weeks) || [])].sort((a, b) => String(a.monday).localeCompare(String(b.monday)));
    const at = order.findIndex((w) => w.id === ctx.week.id);
    const before = at > 0 ? order.slice(Math.max(0, at - 2), at).reverse() : [];
    const weeks = new Map([[ctx.week.id, { week: ctx.week, cls: ctx.cls }]]);
    let pastLoad = null;
    const loadPast = () => pastLoad || (pastLoad = Promise.all(before.map((w) => ctx.loadWeek(w.id).then((x) => { if (x && x.cls) weeks.set(w.id, x); }, () => {}))));
    const dayOf = (key) => { const [wid, i] = key.split(":"); const w = weeks.get(wid); return w ? { key, wid, i: +i, week: w.week, cls: w.cls, d: w.cls.days[+i], iso: K.dayIso(w.week, +i) } : null; };

    /* ---------- practice with step hints ---------- */
    const P = { fresh: null, stds: [], std: "", p: null, hint: 0, wrong: new Set(), right: false, solved: 0, box: el("section", "cp-card cd-prac") };
    P.box.id = "practice"; P.box.setAttribute("aria-label", "Practice with step hints");
    // Dec 15: text and picture templates (js/freshAll.js), so standards taught with graphs, tables and mapping diagrams
    // (8.13, 8.15, 8.17 and more) get practice too; rich() draws the [[graph …]] pictures (js/figures.js)
    const freshReady = import("./freshAll.js?v=4").then((m) => { P.fresh = m; P.has = (c) => m.templatesFor(c).length > 0; }, () => {});
    // Dec 15 (Eddie: "Practice matched to each day"): a day's practice uses the standards picked for that day, else the week's
    function setStds(cls, day, iso) {
        const r = P.fresh ? K.practiceStds(cls, P.has, day) : { list: [], day: false };
        P.stds = r.list; P.for = r.day && iso ? (iso === today ? "Today's lesson" : K.dayWords(iso) + " lesson") : "This week";
        if (!P.stds.some((s) => s.c === P.std)) { P.std = (P.stds[0] || {}).c || ""; P.p = null; }
    }
    function newProblem() {
        P.p = null; P.hint = 0; P.wrong = new Set(); P.right = false;
        if (!P.fresh || !P.std) return;
        const ts = P.fresh.templatesFor(P.std); if (!ts.length) return;
        for (let k = 0; k < 6 && !P.p; k++) { const t = ts[Math.floor(Math.random() * ts.length)]; P.p = P.fresh.build(t.id, Math.floor(Math.random() * 1e9)); }
    }
    function drawPractice() {
        const b = P.box; b.textContent = "";
        const h = el("div", "cd-prach"); h.appendChild(el("p", "cp-eyebrow", "Practice" + (P.for ? " · " + P.for : ""))); h.appendChild(el("h2", null, "Try it with step hints"));
        if (P.solved) h.appendChild(chip(P.solved + " solved", "ok"));
        b.appendChild(h);
        if (!P.fresh) { b.appendChild(el("p", "cd-mute", "Loading practice…")); return; }
        if (!P.stds.length) { b.appendChild(el("p", "cd-mute", "No practice problems for this week's standards yet. Try the bellringer in the list.")); return; }
        if (P.stds.length > 1) {
            const row = el("div", "cd-seg"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Standard");
            P.stds.forEach((s) => { const x = btn(s.c, s.c === P.std ? "on" : "", () => { P.std = s.c; newProblem(); drawPractice(); }); x.setAttribute("aria-pressed", s.c === P.std ? "true" : "false"); row.appendChild(x); });
            b.appendChild(row);
        }
        const s = P.stds.find((x) => x.c === P.std); if (s && s.i) { const p = el("p", "cd-ican"); p.appendChild(rich(s.i)); b.appendChild(p); }
        if (!P.p) newProblem();
        if (!P.p) { b.appendChild(el("p", "cd-mute", "That one did not load. Try another standard.")); return; }
        const q = el("div", "cd-q"); q.appendChild(rich(P.p.q)); b.appendChild(q);
        const ch = el("div", "cd-choices");
        (P.p.ch || []).forEach((c, k) => {
            const x = el("button", "cd-choice" + (P.wrong.has(k) ? " no" : "") + (P.right && c === P.p.a ? " yes" : "")); x.type = "button";
            x.appendChild(el("b", null, K.LETTERS[k])); const t = el("span"); t.appendChild(rich(c)); x.appendChild(t);
            x.disabled = P.right || P.wrong.has(k);
            x.onclick = () => { if (c === P.p.a) { P.right = true; P.solved++; } else P.wrong.add(k); drawPractice(); };
            ch.appendChild(x);
        });
        b.appendChild(ch);
        const msg = el("p", "cd-msg" + (P.right ? " ok" : P.wrong.size ? " no" : ""), P.right ? "That's it. Nice work." : P.wrong.size ? "Not yet. Look at a hint and try again." : "");
        msg.setAttribute("aria-live", "polite"); b.appendChild(msg);
        const st = P.p.st || [];
        if (P.hint) { const ol = el("ol", "cd-hints"); st.slice(0, P.hint).forEach((x) => { const li = el("li"); li.appendChild(rich(x)); ol.appendChild(li); }); b.appendChild(ol); }
        const acts = el("div", "cd-acts");
        if (!P.right && P.hint < st.length) acts.appendChild(btn(P.hint ? "Show step " + (P.hint + 1) : "Show step 1 hint", "", () => { P.hint++; drawPractice(); }));
        acts.appendChild(btn(P.right ? "Next problem" : "New problem", P.right ? "go" : "", () => { newProblem(); drawPractice(); }));
        b.appendChild(acts);
    }
    const todayI = ctx.cls.days.findIndex((d, i) => K.dayIso(ctx.week, i) === today);
    function openPractice(cls, day, week) {   // no arguments: today's lesson (or the week's)
        const c = cls || ctx.cls, i = cls ? day : todayI, w = week || ctx.week;
        freshReady.then(() => { setStds(c, i, i >= 0 ? K.dayIso(w, i) : ""); if (!P.p) newProblem(); drawPractice(); });
        P.box.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    freshReady.then(() => { setStds(ctx.cls, todayI, todayI >= 0 ? today : ""); drawPractice(); });
    drawPractice();

    /* ---------- this week's target and what to bring ---------- */
    function target() {
        const c = ctx.cls, ti = c.days.findIndex((d, i) => K.dayIso(ctx.week, i) === today), d = c.days[ti >= 0 ? ti : 0] || {};
        if (!c.weekLT && !(d.supplies || []).length) return null;
        const s = el("section", "cd-target"); s.setAttribute("aria-label", "This week's target");
        if (c.weekLT) { const p = el("p"); p.appendChild(el("b", null, "This week's target: ")); p.appendChild(rich(c.weekLT)); s.appendChild(p); }
        if ((d.supplies || []).length) { const p = el("p", "cd-bring"); p.appendChild(el("b", null, (ti >= 0 ? "Bring today: " : "Bring: "))); d.supplies.forEach((x) => p.appendChild(chip(x))); s.appendChild(p); }
        return s;
    }

    /* ---------- were you out? ---------- */
    const out = el("section", "cp-card cd-out"); out.id = "catchup"; out.setAttribute("aria-label", "Absent catch-up");
    let picking = false, openKey = "";
    function drawOut() {
        out.textContent = "";
        const h = el("div", "cd-outh");
        const tx = el("div"); tx.appendChild(chip("Absent catch-up", "warn")); tx.appendChild(el("h2", null, "Were you out? Get caught up fast."));
        tx.appendChild(el("p", "cd-mute", "No login needed. The days you pick are saved on this device only.")); h.appendChild(tx);
        const pb = btn(picking ? "Done picking" : "I was absent on…", picking ? "" : "go", () => { picking = !picking; if (picking) loadPast().then(drawOut); drawOut(); });
        pb.setAttribute("aria-expanded", picking ? "true" : "false"); h.appendChild(pb);
        out.appendChild(h);
        if (picking) {
            const pk = el("div", "cd-pick");
            pk.appendChild(el("p", "cd-mute", "Tap each school day you missed."));
            [ctx.week.id, ...before.map((w) => w.id)].forEach((wid) => {
                const w = weeks.get(wid); if (!w) return;
                const days = K.schoolDays(w.week, w.cls, today); if (!days.length) return;
                const g = el("div", "cd-pickw"); g.appendChild(el("b", null, wid === ctx.week.id ? "This week" : w.week.label || wid));
                const row = el("div", "cd-pickd");
                days.forEach(({ i, iso: di, d }) => {
                    const key = wid + ":" + i, on = S.out.includes(key);
                    const x = el("button", "cd-dchip" + (on ? " on" : "")); x.type = "button"; x.setAttribute("aria-pressed", on ? "true" : "false");
                    x.appendChild(el("b", null, K.dayWords(di))); x.appendChild(el("span", null, K.dayKind(d)));
                    x.onclick = () => { S.out = on ? S.out.filter((k) => k !== key) : S.out.concat([key]); if (!on) openKey = key; store(); drawOut(); };
                    row.appendChild(x);
                });
                g.appendChild(row); pk.appendChild(g);
            });
            if (before.length && !before.every((w) => weeks.has(w.id))) pk.appendChild(el("p", "cd-mute", "Loading earlier weeks…"));
            out.appendChild(pk);
        }
        const mine = S.out.map(dayOf).filter(Boolean).sort((a, b) => a.iso.localeCompare(b.iso));
        if (S.out.length && mine.length < S.out.length) loadPast().then(() => { if (S.out.map(dayOf).filter(Boolean).length > mine.length) drawOut(); });
        if (mine.length) {
            const list = el("div", "cd-missed");
            list.appendChild(el("h3", null, "While you were out"));
            const row = el("div", "cd-pickd");
            mine.forEach((x) => {
                const b = el("button", "cd-dchip" + (x.key === openKey ? " open" : "") + (S.caught[x.key] ? " done" : "")); b.type = "button";
                b.appendChild(el("b", null, (S.caught[x.key] ? "✓ " : "") + K.dayWords(x.iso))); b.appendChild(el("span", null, K.dayKind(x.d)));
                b.onclick = () => { openKey = openKey === x.key ? "" : x.key; drawOut(); };
                row.appendChild(b);
            });
            list.appendChild(row); out.appendChild(list);
            const x = mine.find((m) => m.key === openKey); if (x) out.appendChild(bundle(x));
        }
    }
    function bundle(x) {
        const b = el("div", "cd-bundle"); const words = K.dayWords(x.iso);
        const h = el("div", "cd-bh"); h.appendChild(el("p", "cp-eyebrow", "Missed day · " + words)); h.appendChild(chip(K.dayKind(x.d)));
        b.appendChild(h);
        const t = el("h3"); t.appendChild(rich(x.d.agendaLine || K.DAYS[x.i])); b.appendChild(t);
        if (x.d.lt) { const p = el("p", "cd-ican"); p.appendChild(rich("I can " + x.d.lt.replace(/^I can\s*/i, ""))); b.appendChild(p); }
        const steps = el("ol", "cd-steps");
        const step = (title, fill) => { const li = el("li"); li.appendChild(el("h4", null, title)); fill(li); steps.appendChild(li); };
        const papers = K.dayPapers(x.cls, x.i);
        step("Get your papers", (li) => {
            if (!papers.length) { li.appendChild(el("p", "cd-mute", "No papers this day. Ask " + teacher + " if you missed anything.")); return; }
            li.appendChild(el("p", "cd-mute", "Pick these up from the absent folder. Check each one off. You can open or print any of them here too."));
            const ul = el("ul", "cd-check");
            papers.forEach((p) => {
                const id = x.key + ":" + p.kind, row = el("li"), lab = el("label"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!S.got[id];
                cb.onchange = () => { if (cb.checked) S.got[id] = 1; else delete S.got[id]; store(); };
                lab.appendChild(cb); lab.appendChild(el("span", null, p.title)); row.appendChild(lab);
                row.appendChild(btn("Open", "sm", () => ctx.openPaper(p.kind, x.week, x.cls))); ul.appendChild(row);
            });
            li.appendChild(ul);
            const note = btn("Copy a note for " + teacher, "", async () => {
                const txt = K.catchupNote(ctx.about && ctx.about.teacher, [{ words: K.DAYS[x.i] + ", " + words.replace(/^\w+, /, ""), short: K.SHORT[x.i], papers: papers.map((p) => ({ title: p.title, got: !!S.got[x.key + ":" + p.kind] })) }]);
                try { await navigator.clipboard.writeText(txt); note.textContent = "Copied. Paste it in a message."; } catch (e) { prompt("Copy this note", txt); }
                setTimeout(() => { note.textContent = "Copy a note for " + teacher; }, 2500);
            });
            li.appendChild(note);
        });
        step("Learn it", (li) => {
            const vid = x.week.id === ctx.week.id && ctx.video ? ctx.video(x.i) : null;
            if (vid) li.appendChild(vid);
            if (x.d.notes) li.appendChild(btn("Open " + (x.d.notes.title || "the guided notes"), "", () => ctx.openPaper("notes" + x.i, x.week, x.cls)));
            if (!vid && !x.d.notes) li.appendChild(el("p", "cd-mute", K.dayKind(x.d) === "Test" || K.dayKind(x.d) === "Quiz" ? "Ask " + teacher + " when you can make this up." : "No notes this day. Do the bellringer and the practice below."));
        });
        step("Practice", (li) => {
            const probs = x.d.problems || [];
            if (probs.length) { li.appendChild(el("p", null, "Bellringer (" + probs.length + ")")); const ol = el("ol", "cd-bell"); probs.forEach((p) => { const q = el("li"); q.appendChild(rich(p.q)); ol.appendChild(q); }); li.appendChild(ol); }
            li.appendChild(btn("Practice with step hints", "", () => openPractice(x.cls, x.i, x.week)));
        });
        b.appendChild(steps);
        const f = el("div", "cd-acts");
        const caught = !!S.caught[x.key];
        f.appendChild(btn(caught ? "✓ Caught up" : "Mark this day caught up", caught ? "" : "go", () => { if (caught) delete S.caught[x.key]; else S.caught[x.key] = 1; store(); drawOut(); }));
        f.appendChild(btn("Remove this day", "ghost", () => { S.out = S.out.filter((k) => k !== x.key); delete S.caught[x.key]; openKey = ""; store(); drawOut(); }));
        b.appendChild(f);
        return b;
    }
    drawOut();

    /* ---------- the feed ---------- */
    const feed = el("section", "cp-card cd-feed"); feed.setAttribute("aria-label", "Your work");
    let tab = "week", filt = "all";
    const asgs = K.asgItems(ctx.asgList, C);
    function itemsNow() {
        if (tab === "week") {
            const lo = K.dayIso(ctx.week, 0), hi = K.dayIso(ctx.week, 6);
            return K.weekItems(ctx.week, ctx.cls, today).concat(asgs.filter((a) => a.when !== "past" || (a.iso >= lo && a.iso <= hi)))
                .sort((a, b) => String(a.iso || "9").localeCompare(String(b.iso || "9")));
        }
        const past = [];
        before.forEach((w) => { const x = weeks.get(w.id); if (x) K.weekItems(x.week, x.cls, today).forEach((it) => past.push(Object.assign(it, { wl: x.week.label }))); });
        const lo = K.dayIso(ctx.week, 0);
        return past.concat(asgs.filter((a) => a.when === "past" && a.iso < lo)).sort((a, b) => String(b.iso).localeCompare(String(a.iso)));
    }
    /* Dec 16 (Eddie: kids in 5th "show test corrections complete but it doesn't show up on my end"): a Done mark is the
       kid's own note on this Chromebook, so an assignment or test never takes one. Its real progress is on Assignments. */
    const doneOf = (it) => !it.asg && !!S.done[it.id];
    const doneMap = (list) => Object.fromEntries(list.filter(doneOf).map((x) => [x.id, 1]));
    function card(it) {
        const done = doneOf(it);
        const c = el("article", "cd-item" + (done ? " done" : "") + (it.when === "today" ? " is-today" : ""));
        const top = el("div", "cd-itop");
        if (it.iso) top.appendChild(chip((it.asg && it.due ? "Due " : "") + K.dayWords(it.iso)));
        top.appendChild(chip(it.kind, "kind"));
        if (it.wl) top.appendChild(chip(it.wl));
        top.appendChild(el("span", "cd-status " + (done ? "ok" : it.when), done ? "Done" : it.when === "today" ? (it.asg ? "Due today" : "Today") : it.when === "past" ? (it.asg ? "Past due" : "To do") : "Coming up"));
        c.appendChild(top);
        const h = el("h3"); h.appendChild(rich(it.title)); c.appendChild(h);
        if (it.sub) { const p = el("p", "cd-mute"); p.appendChild(rich(it.sub)); c.appendChild(p); }
        const acts = el("div", "cd-acts");
        if (!it.asg) { const md = btn(done ? "✓ Done" : "Mark done", "sm" + (done ? " on" : ""), () => { if (done) delete S.done[it.id]; else S.done[it.id] = 1; store(); drawFeed(); });
            md.setAttribute("aria-pressed", done ? "true" : "false"); acts.appendChild(md); }
        const w = weeks.get(it.week) || {};
        if (it.asg) { const a = el("a", "cp-btn sm", "Open"); a.href = "do.html"; a.title = "Type the join code from class"; acts.appendChild(a); }
        const tq = it.asg && ctx.tv ? classEntry(ctx.tv, it.title, it.due) : null;   // Dec 15: teacher view, the questions
        it.papers.forEach((p) => acts.appendChild(btn(p.kind === "bell" ? "Bellringer sheet" : p.kind === "hw" ? "Open the packet" : p.kind === "sd" ? "Speed dating" : p.kind === "sg" ? "Study guide" : "Guided notes", "sm", () => ctx.openPaper(p.kind, w.week, w.cls))));
        if (!it.asg && it.i >= 0 && w.cls && ((w.cls.fam || {}).stds || []).length) acts.appendChild(btn("Practice with hints", "sm", () => openPractice(w.cls, it.i, w.week)));
        c.appendChild(acts);
        if (tq) {
            const d = el("details", "cd-belld cd-tvq"), n = (tq.qs || []).length, test = tq.type === "test" || tq.type === "quiz";
            d.appendChild(el("summary", null, "See the questions (" + n + (test ? (n === 1 ? " question" : " questions") : (n === 1 ? " skill" : " skills")) + ")"));
            d.addEventListener("toggle", () => { if (!d.open || d.dataset.drawn) return; d.dataset.drawn = "1";
                import("./shareView.js?v=2").then((V) => { d.appendChild(el("p", "cd-mute", V.howItWorks(tq.type))); d.appendChild(V.questionList({ type: tq.type, key: false, qs: tq.qs })); }); });
            c.appendChild(d);
        }
        if (it.bell && w.cls) {
            const d = el("details", "cd-belld"); d.appendChild(el("summary", null, "See the bellringer (" + it.bell + ")"));
            const ol = el("ol", "cd-bell"); (w.cls.days[it.i].problems || []).forEach((p) => { const li = el("li"); li.appendChild(rich(p.q)); ol.appendChild(li); }); d.appendChild(ol);
            if (it.when === "today") d.id = "cd-today-bell";
            c.appendChild(d);
        }
        return c;
    }
    function drawFeed() {
        feed.textContent = "";
        const h = el("div", "cd-feedh");
        const tabs = el("div", "cd-tabs"); tabs.setAttribute("role", "tablist");
        [["week", "This week (" + (ctx.week.dates || ctx.week.label) + ")"], ["past", "Make-up / past weeks"]].forEach(([k, t]) => {
            const b = el("button", "cd-tab" + (tab === k ? " on" : ""), t); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", tab === k ? "true" : "false");
            b.onclick = () => { tab = k; if (k === "past") { filt = "todo"; loadPast().then(drawFeed); } else filt = "all"; drawFeed(); };
            tabs.appendChild(b);
        });
        h.appendChild(tabs);
        if (ctx.glance && tab === "week") h.appendChild(btn("Print the week", "sm cd-print", ctx.glance));
        feed.appendChild(h);
        const all = itemsNow(), nDone = all.filter(doneOf).length;
        const bar = el("div", "cd-filt");
        const seg = el("div", "cd-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Show");
        [["all", "All"], ["todo", "To do"], ["done", "Done"]].forEach(([k, t]) => { const b = btn(t, filt === k ? "on" : "", () => { filt = k; drawFeed(); }); b.setAttribute("aria-pressed", filt === k ? "true" : "false"); seg.appendChild(b); });
        bar.appendChild(seg);
        const mine = all.filter((x) => !x.asg);   // assignments keep their real progress on Assignments, not here
        if (mine.length) { const pr = el("div", "cd-prog"); pr.appendChild(el("span", null, nDone + " of " + mine.length + " done")); const m = el("i"); const f = el("u"); f.style.width = Math.round(100 * nDone / mine.length) + "%"; m.appendChild(f); pr.appendChild(m); bar.appendChild(pr); }
        feed.appendChild(bar);
        const list = K.filterItems(all, doneMap(all), filt);
        if (tab === "past" && before.length && !before.every((w) => weeks.has(w.id))) feed.appendChild(el("p", "cd-mute", "Loading earlier weeks…"));
        else if (!list.length) feed.appendChild(el("p", "cd-empty", filt === "done" ? "Nothing marked done yet." : filt === "todo" ? "All caught up. Nice." : "Nothing posted here yet."));
        list.forEach((it) => feed.appendChild(card(it)));
        if (tab === "week" && asgs.length) feed.appendChild(el("p", "cd-mute cd-foot", "Assignments open the test page. " + (teacher === "your teacher" ? "Your teacher gives" : teacher + " gives") + " you the join code in class."));
    }
    drawFeed();

    const grid = el("div", "cd-grid"); grid.appendChild(feed); grid.appendChild(P.box);
    return { target: target(), catchup: out, grid, openPractice };
}

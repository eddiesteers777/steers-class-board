/* ==========================================
   Anchor Board — the Absences card at the top of Home (Phase 2B, Nov 23 2026). Rules: js/absenceCore.js.
   Reads records the site already keeps (attendance/{day} from the Remote's "Who's out", the Tracker's track/{day},
   the Gradebook, Class Data, Assignments, rosters, game profiles) and writes nothing. First names only (the initial
   only for two students in a period who share a first name). Shows nothing it cannot back up: a day with no lesson
   plan says so.
   Dec 12 redesign (Eddie picked Option A, "I don't like the red and yellow bubbles"): the title bar opens and closes the
   card (kept on this device), one button per period opens that period's students under the buttons, counts are plain
   colored text with an icon (no filled pills), and students already caught up fold into one line.
========================================== */
import * as AC from "./attendanceCore.js?v=1";
import * as K from "./absenceCore.js?v=2";
import { shortNames } from "./vaultCore.js?v=79";
import { kidKey, perKey } from "./profileCore.js?v=2";
import { placementOf } from "./foundational.js?v=2";
import { nameOf } from "./foundBank.js?v=2";
import { marksOf, STATUS_WORD, ROUTES } from "./catchupCore.js?v=2";

const WARN_WORD = { days: "Out often", test: "Missed test", work: "Graded work", behind: "Foundational" };

export function mountAbsences(opts) {
    const { store, host, el, periods, today } = opts, D = { att: new Map(), trk: new Map(), gb: { items: [], cats: [] }, data: [], asg: [], rost: {}, prof: new Map(), found: new Map(), cu: new Map(), weeks: opts.weeks || [] };
    let timer = null; const seenDays = new Set(), openRows = new Set();   // which periods and students the teacher opened survive a redraw
    const soon = () => { clearTimeout(timer); timer = setTimeout(draw, 60); };
    const days = []; for (let i = 0; i < K.WINDOW_DAYS; i++) { const d = new Date(today + "T12:00:00"); d.setDate(d.getDate() - i); const k = K.isoOf(d); if (K.dayIndex(k) >= 0) days.push(k); }
    days.forEach((k) => {
        store.watch("attendance/" + k, (s) => { if (s.pending) return; D.att.set(k, s.exists ? s.data : null); seenDays.add(k); soon(); }, () => { seenDays.add(k); soon(); });
        store.watch("track/" + k, (s) => { if (s.pending) return; D.trk.set(k, s.exists && s.data && s.data.ev ? { day: k, ev: s.data.ev } : null); soon(); }, () => {});
    });
    store.watch("gb/items", (s) => { if (s.pending) return; D.gb.items = (s.exists && s.data && Array.isArray(s.data.list)) ? s.data.list : []; soon(); }, () => {});
    store.watch("gb/setup", (s) => { if (s.pending) return; D.gb.cats = (s.exists && s.data && Array.isArray(s.data.cats)) ? s.data.cats : []; soon(); }, () => {});
    store.watch("data/index", (s) => { if (s.pending) return; D.data = (s.exists && s.data && Array.isArray(s.data.imports)) ? s.data.imports : []; soon(); }, () => {});
    store.watch("asg/index", (s) => { if (s.pending) return; D.asg = (s.exists && s.data && Array.isArray(s.data.list)) ? s.data.list : []; soon(); }, () => {});
    store.watch("rosters/all", (s) => { if (s.pending) return; const p = (s.exists && s.data && s.data.periods) || {}; D.rost = {}; Object.keys(p).forEach((k) => { if (Array.isArray(p[k])) D.rost[k] = shortNames(p[k].filter(Boolean).map((n) => String(n).slice(0, 60))); }); soon(); }, () => {});
    const watchProf = (per) => { if (D.prof.has(per)) return; D.prof.set(per, null); store.watch("profiles/" + perKey(per), (s) => { if (s.pending) return; D.prof.set(per, s.exists ? s.data : false); soon(); }, () => { D.prof.set(per, false); }); };

    const watchFound = (per) => { if (D.found.has(per)) return; D.found.set(per, null); store.watch("found/" + perKey(per), (s) => { if (s.pending) return; D.found.set(per, s.exists ? s.data : false); soon(); }, () => { D.found.set(per, false); }); };
    const found = (per, nm) => { watchFound(per); const pl = placementOf(D.found.get(per) || null, nm); return pl ? { skill: nameOf(pl.start) || "" } : null; };
    const watchCu = (per) => { if (D.cu.has(per)) return; D.cu.set(per, null); store.watch("catchup/" + perKey(per), (s) => { if (s.pending) return; D.cu.set(per, s.exists ? s.data : false); soon(); }, () => { D.cu.set(per, false); }); };
    const marks = (per, nm) => { watchCu(per); return marksOf(D.cu.get(per) || null, nm); };
    const behind = (per, nm, codes) => { watchProf(per); const prof = D.prof.get(per), kid = prof && prof.kids ? prof.kids[kidKey(nm)] : null; return K.behindFromKid(kid, codes); };
    const dash = () => K.buildDashboard({ absences: AC.absences(days.map((k) => ({ day: k, doc: D.att.get(k) })).filter((x) => x.doc), [...D.trk.values()].filter(Boolean)), weeks: D.weeks, periods, gb: D.gb, data: D.data, asg: D.asg, behind, found, marks, today });
    const KEY = "anchorboard-absences";   // { closed, per } on this device (Eddie, Dec 12: "make a way for me to close it")
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ closed: !!saved.closed, per: saved.per || null })); } catch (e) { /* private window: this visit only */ } };
    const SVG = { cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M10 13.5l4 4M14 13.5l-4 4"/>', chev: '<path d="M6 9l6 6 6-6"/>', look: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>', out: '<path d="M14 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5"/><path d="M10 17l5-5-5-5M15 12H4"/>' };
    const icon = (cls, k) => { const s = el("span", cls); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<svg viewBox="0 0 24 24">' + SVG[k] + "</svg>"; return s; };
    const count = (n, one, many) => n + " " + (n === 1 ? one : many);
    const lookWords = (n) => n + (n === 1 ? " needs" : " need") + " a look";
    const md = (k) => { const d = new Date(k + "T12:00:00"); return d.toLocaleDateString("en-US", { weekday: "short" }) + " " + (d.getMonth() + 1) + "/" + d.getDate(); };   // "Tue 11/17"
    const clsName = (P) => P.cls ? (opts.classLabel ? opts.classLabel(P.cls) : P.cls) : "";
    function keepOpen(d, k) { if (openRows.has(k)) d.open = true; d.addEventListener("toggle", () => { if (d.open) openRows.add(k); else openRows.delete(k); }); }
    // A count as plain colored text with its icon, no filled pill (Eddie, Dec 12).
    function stat(kind, n, words) { const s = el("span", "ab-stat " + kind); s.appendChild(icon("ab-si", kind)); s.appendChild(el("b", null, String(n))); s.appendChild(el("span", null, words)); return s; }

    // One student: name, a few plain words (out today, why they need a look), missed dates on the right; opens to what they missed.
    function kidRow(P, S) {
        const names = D.rost[P.per] || [];
        const row = el("details", "ab-kid" + (S.warnings.length ? " warn" : "") + (S.allDone ? " done" : "")), top = el("summary", "ab-top");
        const who = el("span", "ab-who"); who.appendChild(el("b", null, AC.displayName(S.nm, names.length ? names : P.students.map((x) => x.nm))));
        const notes = el("span", "ab-notes");
        if (S.today) notes.appendChild(el("span", "ab-note out", "Out today"));
        if (S.allDone) notes.appendChild(el("span", "ab-note ok", "Caught up"));
        S.warnings.forEach((w) => { const t = el("span", "ab-note look", WARN_WORD[w.k] || "Look"); t.title = w.text; notes.appendChild(t); });
        if (notes.childNodes.length) who.appendChild(notes);
        top.appendChild(who);
        const ds = S.days.map((d) => md(d.day)), graded = S.days.reduce((c, d) => c + d.items.filter((i) => i.graded).length, 0);
        top.appendChild(el("span", "ab-dates", ds.slice(0, 2).join(", ") + (ds.length > 2 ? " +" + (ds.length - 2) : "") + (graded ? " · " + graded + " graded" : "")));
        top.appendChild(icon("ab-chev", "chev"));
        row.appendChild(top);
        const body = el("div", "ab-body");
        if (S.warnings.length) body.appendChild(el("p", "ab-warn", S.warnings.map((w) => w.text).join(" · ")));
        S.days.slice(0, 5).forEach((d) => {
            const line = el("div", "ab-day" + (d.mark && d.mark.st === "done" ? " done" : "")), lp = el("p", "ab-line", d.line); line.appendChild(lp);
            if (d.mark) lp.appendChild(el("span", "ab-note " + (d.mark.st === "done" ? "ok" : "out") + " ab-st", STATUS_WORD[d.mark.st] + (d.mark.via ? " (" + ROUTES[d.mark.via].name + ")" : "")));
            if (d.items.length) { const it = el("p", "ab-items"); d.items.forEach((i) => { const s = el("span", "ab-item" + (i.graded ? " graded" : ""), i.t); s.appendChild(el("small", null, i.graded ? (i.catName ? "graded, " + i.catName : "graded") : "practice")); it.appendChild(s); }); line.appendChild(it); }
            body.appendChild(line);
        });
        if (S.days.length > 5) body.appendChild(el("p", "ab-more", "and " + count(S.days.length - 5, "earlier day", "earlier days")));
        { const a = el("a", "ab-go" + (S.allDone ? "" : " due"), S.allDone ? "Open catch-up" : "Assign catch-up work"); a.href = "catchup.html?p=" + encodeURIComponent(P.per) + "&k=" + encodeURIComponent(S.key); body.appendChild(a); }
        row.appendChild(body); keepOpen(row, "k:" + P.per + "|" + S.key);
        return row;
    }

    function draw() {
        host.textContent = ""; host.classList.add("ab");
        if (seenDays.size < days.length) { host.hidden = false; host.setAttribute("aria-busy", "true"); host.appendChild(el("div", "abs-skel")); return; }   // the shape of the card until the records arrive
        host.removeAttribute("aria-busy");
        const R = dash();
        host.hidden = false;
        const total = R.periods.reduce((n, P) => n + P.students.length, 0), closed = !!saved.closed && R.periods.length > 0;
        host.classList.toggle("closed", closed);
        // The title bar is one button: it closes and opens the card. The counts stay in sight while it is closed.
        const tg = el("button", "ab-toggle"); tg.type = "button";
        tg.appendChild(icon("ab-ico", "cal"));
        const tt = el("span", "ab-title"); tt.appendChild(el("h2", null, "Absences")); tt.appendChild(el("small", null, R.periods.length ? "Last 2 weeks · " + count(total, "student", "students") + " missed class" : "Last 2 weeks")); tg.appendChild(tt);
        const stats = el("span", "ab-stats");
        if (R.warned) stats.appendChild(stat("look", R.warned, R.warned === 1 ? "needs a look" : "need a look"));
        if (R.outToday) stats.appendChild(stat("out", R.outToday, "out today"));
        if (stats.childNodes.length) tg.appendChild(stats);
        if (R.periods.length) {
            const hs = el("span", "ab-hs"); hs.appendChild(el("span", "ab-hsw", closed ? "Show" : "Hide")); hs.appendChild(icon("ab-hsi", "chev")); tg.appendChild(hs);
            tg.setAttribute("aria-expanded", String(!closed)); tg.setAttribute("aria-controls", "absBody");
            tg.addEventListener("click", () => { saved.closed = !closed; save(); draw(); const f = host.querySelector(".ab-toggle"); if (f) f.focus(); });
        } else tg.disabled = true;
        host.appendChild(tg);
        if (!R.periods.length) { const w = el("div", "ab-empty"); w.appendChild(el("p", "abs-none", "Nobody marked out in the last two weeks. At the start of class, tap who is out on the Remote (Who’s out).")); const a = el("a", "abs-remote"); a.href = "remote.html"; a.innerHTML = '<svg class="abs-rico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><circle cx="12" cy="8" r="2"/><path d="M10.5 13.5h3M10.5 17h3"/></svg><span>Open Remote</span><svg class="abs-rgo" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'; w.appendChild(a); host.appendChild(w); return; }   // a real button (Eddie, Nov 24: "convert that open remote to an actual premium button")
        if (closed) return;
        const body = el("div", "ab-main"); body.id = "absBody";
        // One button per period (Eddie, Dec 12: "expand it to see 1st, 2nd, 4th ..."). Tap one to open its students; tap it again to fold it.
        const grid = el("div", "ab-pers"); grid.setAttribute("role", "group"); grid.setAttribute("aria-label", "Periods");
        const pick = R.periods.some((P) => P.per === saved.per) ? saved.per : null;
        R.periods.forEach((P, i) => {
            const look = P.students.filter((x) => x.warnings.length).length, b = el("button", "ab-pbtn" + (P.per === pick ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(P.per === pick));
            const t = el("span", "ab-pt"); t.appendChild(el("b", null, P.per)); if (P.cls) t.appendChild(el("small", null, clsName(P))); b.appendChild(t);
            const c = el("span", "ab-pc"); c.appendChild(el("span", "ab-pn", P.students.length + " missed"));
            if (look) { const l = el("span", "ab-plook"); l.appendChild(icon("ab-si", "look")); l.appendChild(el("span", null, lookWords(look))); c.appendChild(l); }
            b.appendChild(c);
            b.setAttribute("aria-label", P.per + " period" + (P.cls ? ", " + clsName(P) : "") + ", " + count(P.students.length, "student", "students") + " missed class" + (look ? ", " + lookWords(look) : ""));
            b.addEventListener("click", () => { saved.per = P.per === pick ? null : P.per; save(); draw(); const f = host.querySelectorAll(".ab-pbtn")[i]; if (f) f.focus(); });
            grid.appendChild(b);
        });
        body.appendChild(grid);
        const P = R.periods.find((x) => x.per === pick);
        if (!P) body.appendChild(el("p", "ab-hint", "Pick a period to see who missed what."));
        else {
            const pane = el("div", "ab-pane"); pane.appendChild(el("h3", null, P.per + " period" + (P.cls ? " · " + clsName(P) : "")));
            const list = el("div", "ab-list"), live = P.students.filter((s) => !s.allDone), done = P.students.filter((s) => s.allDone);
            live.forEach((S) => list.appendChild(kidRow(P, S)));
            if (done.length) { const f = el("details", "ab-done"); f.appendChild(el("summary", null, count(done.length, "student", "students") + " caught up")); done.forEach((S) => f.appendChild(kidRow(P, S))); keepOpen(f, "d:" + P.per); list.appendChild(f); }
            pane.appendChild(list); body.appendChild(pane);
        }
        host.appendChild(body);
    }
    draw();
    return { setWeeks: (w) => { D.weeks = w; soon(); }, refresh: soon };
}

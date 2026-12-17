/* ==========================================
   Anchor Board — the results page's part for a paper test (Dec 10, 2026). Eddie: "if I print the test off anchor
   board then scan test and it automatically creates the test corrections from the paper test ... insure it is super
   compatible and won't struggle to read the results."

   1. Print student copies: one copy per student with their name printed on it (and spare copies with a name line),
      laid out for the scan (js/paperPrint.js). The print run is saved on the test first.
   2. Scan the papers: the copier's PDF, pictures, or the phone's camera held over each page (js/paperRead.js).
      Pages can come in any order, any period, upside down; blank backs are skipped.
   3. Anything the scan isn't sure of (two bubbles, a faint or erased mark, a missing page, a spare copy's name)
      is shown as a picture of that row with a button per choice. Nothing is saved until every one is answered.
   4. Save: the results become the test's results (def.ext.got, as for a test given in another app), so the heatmap,
      Student Progress and "Start test corrections" all work as usual.
   No picture of a page is saved or uploaded: the scan is read on this device and only the results are kept.
   Dec 10 (Eddie: "have some kids take it on the computer and some to take it on paper"): a test taken here can print
   copies for the students the teacher picks. Same print, scan and checks, kept in def.pp instead of def.ext; a saved
   paper row stands in for that student's device answers, so results and corrections stay in one place.
========================================== */
import * as PS from "./paperScan.js?v=2";

/**
 * ctx: { S, D, el, btn, draw, saveDef(d), mathEl, extPrint(d, key), extGrid(d, X, names, opts), fmtWhen(ms), remember(k, v?),
 *        rosterNames(per) -> names as printed (first name, last initial), matchRoster(name, roster) }
 */
export function mountPaper(ctx) {
    const { S, el, btn, draw } = ctx;
    const LET = PS.LETTERS;
    const sheetKey = (d, run) => (run && Array.isArray(run.key) ? run.key : null);
    /** A paper test keeps its paper in def.ext; a test taken here with some paper copies keeps it in def.pp. */
    const isPaperTest = (d) => !!(d.ext && d.ext.via === "paper");
    const PX = (d) => (isPaperTest(d) ? d.ext : d.pp || null);
    const someMode = (d) => !isPaperTest(d);
    const runsOf = (d) => ((PX(d) || {}).pr) || [];
    /** On a test taken here: the button in the code box that opens the print panel. */
    function someBtn(d) {
        const b = btn("btn ghost sm", "Paper copies", () => { S.pp = { id: d.id, open: !(S.pp && S.pp.id === d.id && S.pp.open) }; draw(); });
        b.title = "Print copies for the students you pick; their scanned answers count in these results";
        return b;
    }

    /* ---------- the box at the top: where a code would be ---------- */
    function box(d) {
        const b = el("div", "asJoin asExtBox");
        b.append(el("small", null, "Students take it"), el("b", "asExtApp", "On paper"));
        const jb = el("div", "asJoinBtns");
        const p1 = btn("btn ghost sm", "Print student copies", () => { S.pp = { id: d.id, open: !(S.pp && S.pp.id === d.id && S.pp.open) }; draw(); });
        p1.title = "A copy for each student with their name on it, ready to scan back in";
        const p2 = btn("btn ghost sm", "Print the answer key", () => ctx.extPrint(d, true));
        jb.append(p1, p2); b.append(jb);
        const runs = runsOf(d);
        if (runs.length) b.append(el("small", "asPpLast", "Last printed " + ctx.fmtWhen(runs[0].at)));
        return b;
    }

    /* ---------- printing ---------- */
    function printPanel(d) {
        if (!S.pp || S.pp.id !== d.id || !S.pp.open) return null;
        const P0 = S.pp, pers = d.periods || [], some = someMode(d);
        // Dec 10: an assignment for picked students prints (and offers) only them
        const okIn = (p) => { const w = ctx.who ? ctx.who(d, p) : null; return (i) => !w || w.has(i); };
        const cnt = (p) => ctx.rosterNames(p).filter((_, i) => okIn(p)(i)).length;
        if (!P0.pers) P0.pers = some ? pers.filter((p) => p === S.period && cnt(p)) : pers.filter((p) => cnt(p));
        if (!P0.who) P0.who = {};
        if (P0.blanks == null) P0.blanks = some ? +(ctx.remember("ppBlanksSome") || 0) : +(ctx.remember("ppBlanks") || 2);
        if (!P0.paper) P0.paper = ctx.remember("ppPaper") === "a4" ? "a4" : "letter";
        const card = el("section", "asExtPanel asPpPrint");
        const head = el("div", "asExtHead"); head.append(el("h3", null, some ? "Paper copies for some students" : "Print a copy for each student"));
        head.append(btn("btn ghost sm", "Close", () => { P0.open = false; draw(); })); card.append(head);
        const per = el("div", "asPpPers"); per.append(el("span", "asPpLab", "Periods"));
        pers.forEach((p) => { const n = cnt(p), l = el("label", "asChk"), i = el("input"); i.type = "checkbox"; i.checked = P0.pers.includes(p); i.disabled = !n;
            i.onchange = () => { P0.pers = i.checked ? pers.filter((x) => x === p || P0.pers.includes(x)) : P0.pers.filter((x) => x !== p); draw(); };
            l.append(i, document.createTextNode(p + " (" + (n ? n + " students" : "no roster yet") + ")")); per.append(l); });
        card.append(per);
        // Dec 10: a test taken here prints only for the students picked; the rest keep taking it with the code
        const picked = (p) => ctx.rosterNames(p).filter((_, i) => (P0.who[p] || []).includes(i));
        if (some) {
            card.append(el("p", "asNote", "Pick who takes it on paper. Everyone else keeps using the code. When you scan their copies, their paper answers count in these results and in test corrections."));
            P0.pers.forEach((p) => {
                const names = ctx.rosterNames(p), box2 = el("fieldset", "asPpWho"), mine = P0.who[p] || [];
                box2.append(el("legend", null, p + " period" + (mine.length ? ": " + mine.length + " picked" : "")));
                names.forEach((n, i) => { if (!okIn(p)(i)) return; const l = el("label", "asChk"), c = el("input"); c.type = "checkbox"; c.checked = mine.includes(i);
                    c.onchange = () => { const cur = new Set(P0.who[p] || []); if (c.checked) cur.add(i); else cur.delete(i); P0.who[p] = [...cur].sort((a, b) => a - b); draw(); };
                    l.append(c, document.createTextNode(S.anon ? "Student " + (i + 1) : n)); box2.append(l); });
                card.append(box2);
            });
        }
        const row = el("div", "asPpRow");
        const bl = el("label", "asField asNumF"); bl.append(el("span", null, "Spare copies per period (a name line instead of a name)"));
        const bi = el("input"); bi.type = "number"; bi.min = 0; bi.max = 10; bi.value = P0.blanks; bi.onchange = () => { P0.blanks = Math.max(0, Math.min(10, Math.round(+bi.value || 0))); ctx.remember(some ? "ppBlanksSome" : "ppBlanks", String(P0.blanks)); draw(); }; bl.append(bi);
        const pz = el("label", "asField"); pz.append(el("span", null, "Paper"));
        const ps = el("select"); Object.entries(PS.PAPERS).forEach(([k, v]) => { const o = el("option", null, v.label); o.value = k; o.selected = P0.paper === k; ps.append(o); });
        ps.onchange = () => { P0.paper = ps.value; ctx.remember("ppPaper", ps.value); }; pz.append(ps);
        row.append(bl, pz); card.append(row);
        const n = P0.pers.reduce((s, p) => s + (some ? picked(p).length : cnt(p)) + P0.blanks, 0);
        const cant = some ? ctx.unprintable(d) : [];
        if (cant.length) card.append(el("p", "asNote asPpWarn", (cant.length === 1 ? "Question " + cant[0] + " has" : "Questions " + cant.join(", ") + " have") + " fresh numbers made for each student, so a paper copy can't match the screen. In Edit, pick a bank problem for " + (cant.length === 1 ? "it" : "them") + ", then print."));
        card.append(el("p", "asNote", "Print one-sided. Each copy has the student's name, the corner squares and a bubble row for each question; keep the corners and the squares along the bottom clear of staples and writing. Print again any time: earlier copies still scan."));
        if (P0.msg) card.append(el("p", "asNote asErr", P0.msg));
        const go = btn("btn go", "Print " + n + (n === 1 ? " copy" : " copies"), () => doPrint(d));
        go.disabled = !n || P0.busy || cant.length > 0; const fb = el("div", "asExtFoot"); fb.append(go); card.append(fb);
        return card;
    }
    async function doPrint(d) {
        const P0 = S.pp; P0.busy = true; P0.msg = ""; draw();
        try {
            const M = await import("./paperPrint.js?v=4"), E = await import("./extTest.js?v=5");
            const some = someMode(d), sheet = E.extSheet(d), names = {};
            P0.pers.forEach((p) => { const w = ctx.who ? ctx.who(d, p) : null; names[p] = ctx.rosterNames(p).filter((_, i) => (some ? (P0.who[p] || []).includes(i) : true) && (!w || w.has(i))); });
            const pers = some ? P0.pers.filter((p) => names[p].length || P0.blanks) : P0.pers;
            if (document.fonts && document.fonts.ready) await document.fonts.ready;
            const { run, root } = M.buildRun(d, sheet, ctx.mathEl, { paper: P0.paper, pers, names, blanks: P0.blanks, title: d.title, runs: runsOf(d) });
            run.key = sheet.map((x) => x.ch.findIndex((c) => String(c) === String(x.a)));
            if (some) { d.pp = d.pp || {}; d.pp.i = E.extPicks(d); }
            const X = PX(d); X.pr = PS.keepRuns(X.pr, run);
            await ctx.saveDef(d); if (S.err) { P0.busy = false; draw(); return; }
            P0.busy = false; P0.open = false; draw();
            M.printRun(root, run.pz);
        } catch (e) { P0.busy = false; P0.msg = "Couldn't make the copies (" + ((e && e.message) || "error") + ")."; draw(); }
    }

    /* ---------- scanning ---------- */
    const sc = (d) => { if (!S.sc || S.sc.id !== d.id) S.sc = { id: d.id, pages: [], bad: [], fix: {}, who: {}, hand: {}, busy: "", cam: null, flash: "" }; return S.sc; };
    async function readFiles(d, files) {
        const R = sc(d), Rd = await import("./paperRead.js?v=3"); let n = 0;
        R.busy = "Reading…"; draw();
        for (const f of files) {
            try {
                for await (const pic of Rd.picturesOf(f)) {
                    n++; R.busy = "Reading page " + n + (pic.of > 1 ? " (" + pic.n + " of " + pic.of + " in " + f.name + ")" : "") + "…";
                    const st = document.getElementById("asPpBusy"); if (st) st.textContent = R.busy;
                    await new Promise((ok) => setTimeout(ok, 0));
                    take(d, Rd.readPicture(pic.c, d), pic.label);
                }
            } catch (e) { R.bad.push({ label: f.name, why: "file", thumb: "" }); }
        }
        R.busy = ""; R.last = n; draw();
    }
    /** Keep one read page (or why it couldn't be read). Returns the page key when it was a new page. */
    function take(d, r, label) {
        const R = sc(d);
        if (!r.ok) { R.bad.push({ label, why: r.why, thumb: r.thumb }); return ""; }
        const key = r.run + "/" + r.per + "/" + r.ni + "/" + r.pg + (r.ni === PS.BLANK ? "/" + R.pages.length : "");
        r.key = key; r.label = label; r.i = R.pages.length; R.pages.push(r);
        return key;
    }

    /** Everything scanned for one period, combined by student, with the teacher's checks and taps on top. */
    function combine(d, per) {
        const R = S.sc && S.sc.id === d.id ? S.sc : null, names = ctx.rosterNames(per), out = { rows: new Map(), review: [], blanks: [], missing: [], odd: [], n: 0 };
        if (!R) return out;
        const nQ = d.skills.length, by = new Map(), hand = (i, k) => R.hand[per + "|" + i + "|" + k];
        R.pages.filter((r) => r.per === per).forEach((r) => {
            const run = PS.findRun(d, r.run); if (!run) return;
            let idx;
            if (r.ni === PS.BLANK) { const pick = R.who[r.key]; idx = pick != null && pick !== "" ? +pick : -1; if (idx < 0) { out.blanks.push(r); return; } }
            else { idx = names.indexOf(r.nm); if (idx < 0) idx = ctx.matchRoster(r.nm, names); if (idx < 0) { out.odd.push(r); return; } }
            const s = by.get(idx) || { idx, pages: new Map(), qs: new Map(), of: run.pages.length };
            s.pages.set(r.pg, r);
            r.qs.forEach((q) => {
                if (q.k >= nQ) return;
                const was = s.qs.get(q.k), kIdx = (sheetKey(d, run) || [])[q.k];
                const it = { per, who: idx, k: q.k, t: q.t, n: q.n, pick: q.pick, sure: q.sure, why: q.why, img: q.img, nm: names[idx], key: kIdx == null ? -1 : kIdx, rk: per + "|" + idx + "|" + q.k };
                if (it.t === "tm" && it.pick < 0 && it.sure) { it.sure = false; it.why = "unmarked"; }
                if (was && (was.pick !== it.pick || !was.sure || !it.sure)) { it.sure = false; it.why = was.pick !== it.pick ? "twice" : (it.why || was.why); it.img = it.img || was.img; }
                if (it.t === "mc" && !(it.key >= 0)) { it.sure = false; it.why = "nokey"; }   // the answer isn't one of the choices: the teacher marks it
                s.qs.set(q.k, it);
            });
            by.set(idx, s);
        });
        by.forEach((s) => {
            out.n++;
            const ok = Array.from({ length: nQ }, () => null), y = Array.from({ length: nQ }, () => ""), flag = new Set();
            s.qs.forEach((it, k) => {
                const fix = R.fix[it.rk];
                if (!it.sure && fix == null && hand(s.idx, k) === undefined) { out.review.push(it); flag.add(k); return; }
                const pick = fix == null ? it.pick : fix === "r" || fix === "m" ? it.pick : fix;
                if (fix === "r" || fix === "m") { ok[k] = fix === "r" ? 1 : 0; y[k] = pick >= 0 ? LET[pick] : ""; }
                else if (it.t === "tm") ok[k] = pick === 0 ? 1 : pick === 1 ? 0 : null;
                else { ok[k] = pick >= 0 && pick === it.key ? 1 : 0; y[k] = pick >= 0 ? LET[pick] : ""; }
            });
            for (let pg = 0; pg < s.of; pg++) if (!s.pages.has(pg)) out.missing.push({ idx: s.idx, nm: names[s.idx], pg, of: s.of });
            out.rows.set(s.idx, { ok, y, flag });
        });
        return out;
    }
    /** One period's grid: what was saved, then the scan, then the teacher's taps. */
    function gridFor(d, per) {
        const R = sc(d), names = ctx.rosterNames(per), nQ = d.skills.length, got = (((PX(d) || {}).got || {})[per]) || null, C = combine(d, per);
        const fit = (a, fill) => Array.from({ length: nQ }, (_, k) => (a && a[k] !== undefined ? a[k] : fill));
        const grid = names.map(() => fit(null, null)), y = names.map(() => fit(null, "")), flag = names.map(() => new Set());
        // Dec 17 (Eddie, 4th period): saved rows go to their student's spot now, by name (a roster move put them on whoever took the old spot)
        const rows0 = (got && got.rows) || [], at0 = ctx.spotsOf ? ctx.spotsOf(rows0, names, ctx.matchRoster) : null, savedRows = rows0.map((r, j) => (at0 ? Object.assign({}, r, { ni: at0[j] }) : r));
        savedRows.forEach((r) => { if (r.ni >= 0 && r.ni < grid.length) { grid[r.ni] = fit(r.ok, null); y[r.ni] = fit(Array.isArray(r.y) ? r.y : null, ""); } });
        C.rows.forEach((r, i) => { if (i < grid.length) { grid[i] = r.ok.slice(); y[i] = r.y.slice(); flag[i] = r.flag; } });
        Object.entries(R.hand).forEach(([key, v]) => { const [p, i, k] = key.split("|"); if (p === per && +i < grid.length && +k < nQ) { grid[+i][+k] = v; y[+i][+k] = ""; } });
        // Dec 10: on a test taken here, only the paper students show: those printed for, scanned, saved or tapped
        let only = null;
        const w = ctx.who ? ctx.who(d, per) : null;
        if (w && !someMode(d)) {
            // Dec 10: a paper test for picked students shows them (and anyone already saved or scanned)
            only = new Set(w); savedRows.forEach((r) => { if (r.ni >= 0 && r.ni < names.length) only.add(r.ni); });
            C.rows.forEach((r, i) => { if (r.ok && r.ok.some((v) => v != null)) only.add(i); });
        } else if (someMode(d)) {
            only = new Set();
            runsOf(d).forEach((run) => ((run.nm || {})[per] || []).forEach((n) => { let i = names.indexOf(n); if (i < 0) i = ctx.matchRoster(n, names); if (i >= 0) only.add(i); }));
            ((got && got.rows) || []).forEach((r) => { if (r.ni >= 0 && r.ni < names.length) only.add(r.ni); });
            C.rows.forEach((_, i) => only.add(i));
            Object.keys(R.hand).forEach((key) => { const [p, i] = key.split("|"); if (p === per) only.add(+i); });
        }
        return { names, grid, y, flag, C, got, only };
    }

    /** The period's panel. */
    function panel(d, per) {
        const R = sc(d), G = gridFor(d, per), names = G.names, got = G.got, C = G.C;
        const some = someMode(d);
        // a test taken here shows this only for a period with paper copies (printed, scanned or saved)
        if (some && !G.only.size && !R.pages.length) return null;
        const card = el("section", "asExtPanel asPpPanel");
        const head = el("div", "asExtHead"), ht = el("div"); ht.append(el("h3", null, (some ? "Paper copies, " : "Scanned papers, ") + per + " period"));
        ht.append(el("small", null, got ? got.rows.length + (got.rows.length === 1 ? " student" : " students") + " saved " + ctx.fmtWhen(got.at) : "Not saved yet"));
        head.append(ht); card.append(head);
        if (!names.length) { card.append(el("p", "asNote", "Add the " + per + " period roster on the Rosters page first, then print the copies.")); return card; }
        if (!runsOf(d).length) { card.append(el("p", "asNote", "Print student copies first (above). The scan reads only copies printed from this test.")); return card; }
        // 1. the scan
        const how = el("div", "asExtLoad asPpLoad");
        const lab = el("label", "btn go asExtFile"); lab.append(document.createTextNode(R.pages.length ? "Scan more pages" : "Load the scan (PDF or pictures)"));
        const fi = el("input"); fi.type = "file"; fi.multiple = true; fi.accept = ".pdf,application/pdf,image/*"; fi.hidden = true; lab.append(fi);
        fi.onchange = () => { const fs = [...fi.files]; fi.value = ""; if (fs.length) readFiles(d, fs); };
        if (R.busy) lab.classList.add("off");
        const cb = btn("btn ghost", R.cam ? "Stop the camera" : "Use the camera", () => (R.cam ? stopCam(d) : startCam(d)));
        how.append(lab, cb); card.append(how);
        if (!R.pages.length && !R.bad.length) card.append(el("p", "asNote", "Scan the whole stack in any order: every period, pages upside down, blank backs. Each page finds its student from the squares along the bottom. On a phone, use the camera and hold it over one page at a time."));
        if (R.busy) { const b = el("p", "asNote asPpBusy", R.busy); b.id = "asPpBusy"; b.setAttribute("aria-live", "polite"); card.append(b); }
        if (R.cam) card.append(camView(d));
        // 2. what was read, everywhere (other periods too)
        if (R.pages.length || R.bad.length) card.append(summary(d, per, C));
        // 3. what needs a look
        if (C.review.length) card.append(reviewList(d, C.review));
        if (C.blanks.length) card.append(blankList(d, per, C.blanks, names));
        // Dec 10 audit: a spare copy already given to a student can be given to someone else (the pick couldn't be undone)
        { const R = sc(d), picked = R ? R.pages.filter((r) => r.per === per && r.ni === PS.BLANK && R.who[r.key] != null && R.who[r.key] !== "") : [];
          if (picked.length) { const box = el("div", "asPpRev"); box.append(el("b", "asPpRevH", "Spare copies you named"));
            picked.forEach((r) => { const row = el("div", "asPpRevRow"); row.append(el("b", null, "Page " + (r.pg + 1)), el("span", null, names[+R.who[r.key]] || "?"));
                const b = el("button", "btn ghost sm", "Change"); b.type = "button"; b.onclick = () => { delete R.who[r.key]; draw(); }; row.append(b); box.append(row); });
            card.append(box); } }
        if (C.odd.length) { const o = el("p", "asNote asPpWarn"); o.textContent = C.odd.length + (C.odd.length === 1 ? " page has a name" : " pages have names") + " not on today's " + per + " period roster (" + [...new Set(C.odd.map((r) => r.nm))].join(", ") + "). Add them to the roster, then scan again, to keep their results."; card.append(o); }
        if (C.missing.length) { const m = el("p", "asNote asPpWarn"); m.textContent = "Not in the scan yet: " + C.missing.map((x) => (S.anon ? "Student " + (x.idx + 1) : x.nm) + " page " + (x.pg + 1)).join(", ") + ". Scan those pages, or those questions count as not taken."; card.append(m); }
        // 4. the grid: saved results, the scan on top, taps on top of that (on a test taken here, only the paper students)
        const show = G.only ? [...G.only].sort((a, b) => a - b) : names.map((_, i) => i);
        if (G.only) {
            const dev = new Set(((ctx.D.entries && ctx.D.entries.get(d.id)) || []).filter((e) => e.data && e.data.per === per && Object.keys(e.data.ans || {}).length).map((e) => +e.data.ni));
            const both = show.filter((i) => dev.has(i) && G.grid[i].some((v) => v != null));
            if (both.length) card.append(el("p", "asNote asPpWarn", (S.anon ? both.length + (both.length === 1 ? " student" : " students") : both.map((i) => names[i]).join(", ")) + " also answered on a device. Once you save, the paper answers count instead."));
        }
        if (show.length) card.append(ctx.extGrid(d, { grid: show.map((i) => G.grid[i]) }, show.map((i) => names[i]), { flag: (j, k) => G.flag[show[j]].has(k) && R.hand[per + "|" + show[j] + "|" + k] === undefined, tap: (j, k, v) => { R.hand[per + "|" + show[j] + "|" + k] = v; } }));
        // 5. save every period the scan read
        const pers = [per].concat([...new Set(R.pages.map((r) => r.per))].filter((p) => p !== per && (d.periods || []).includes(p)));
        const todoBy = pers.map((p) => { const c = p === per ? C : combine(d, p); return [p, c.review.length + c.blanks.length]; }), todo = todoBy.reduce((s, x) => s + x[1], 0);
        todoBy.filter(([p, n2]) => p !== per && n2).forEach(([p, n2]) => {
            const w = el("div", "asPpWarn asPpGo"); w.append(el("span", null, p + " period has " + n2 + (n2 === 1 ? " answer" : " answers") + " to check from this scan."));
            w.append(btn("btn ghost sm", "Open " + p + " period", () => { S.period = p; S.open = ""; draw(); })); card.append(w); });
        const n = show.filter((i) => G.grid[i].some((v) => v != null)).length, changed = R.pages.length || Object.keys(R.hand).length;
        const fb = el("div", "asExtFoot");
        const here = (todoBy.find((x) => x[0] === per) || [0, 0])[1];
        const label = todo ? "Check " + todo + (todo === 1 ? " answer" : " answers") + (here ? "" : " in " + todoBy.filter((x) => x[1]).map((x) => x[0]).join(", ") + " period") + " first" : pers.length > 1 ? "Save results for " + pers.join(", ") + " period" : "Save " + n + (n === 1 ? " result" : " results") + " for " + per + " period";
        const sv = btn("btn go", label, () => save(d, pers));
        sv.disabled = !!todo || !changed || (!n && pers.length < 2); fb.append(sv);
        if (changed || R.bad.length) fb.append(btn("btn ghost", "Clear the scan", () => { stopCam(d); S.sc = null; draw(); }));
        card.append(fb);
        return card;
    }

    function summary(d, per, C) {
        const R = sc(d), box = el("div", "asPpSum");
        const byPer = {}; R.pages.forEach((r) => { byPer[r.per] = (byPer[r.per] || 0) + 1; });
        const line = el("p", "asPpSumL");
        line.append(el("b", null, R.pages.length + (R.pages.length === 1 ? " page read" : " pages read")));
        const parts = Object.entries(byPer).map(([p, n]) => n + " in " + p);
        if (parts.length) line.append(document.createTextNode(" · " + parts.join(", ")));
        const names = ctx.rosterNames(per);
        line.append(document.createTextNode(" · " + C.n + " of " + names.length + " " + per + " period students"));
        box.append(line);
        const blanks = R.bad.filter((b) => b.why === "nomarks"), worse = R.bad.filter((b) => b.why !== "nomarks");
        if (blanks.length) box.append(el("p", "asNote", blanks.length + (blanks.length === 1 ? " page had" : " pages had") + " no corner squares and were skipped (blank backs are fine)."));
        if (worse.length) {
            const det = el("details", "asPpBad"); det.open = true;
            det.append(el("summary", null, worse.length + (worse.length === 1 ? " page couldn't be read" : " pages couldn't be read")));
            const WHY = { partmarks: "Only part of the page is in the picture. Scan it again with all four corners showing.", bent: "The page looks bent or blurred. Flatten it and scan it again.", code: "The squares along the bottom couldn't be read. Scan it again, and check nothing is written on them.", other: "This page is from a different test, or from a print that was replaced.", file: "This file couldn't be opened. Save it as a PDF or a picture and try again." };
            worse.forEach((b) => { const r = el("div", "asPpBadRow"); if (b.thumb) { const im = el("img"); im.src = b.thumb; im.alt = ""; r.append(im); } const t = el("div"); t.append(el("b", null, b.label), el("small", null, WHY[b.why] || "")); r.append(t); det.append(r); });
            box.append(det);
        }
        return box;
    }

    const WHYQ = { two: "Two bubbles look filled", erased: "One bubble filled, another has a mark (erased?)", faint: "A light mark", twice: "Scanned twice with different marks", nokey: "The answer isn't one of the choices", unmarked: "Not marked yet (right or missed)", "": "Check this one" };
    function reviewList(d, items) {
        const R = sc(d), box = el("div", "asPpRev");
        box.append(el("b", "asPpRevH", items.length === 1 ? "1 answer needs a look" : items.length + " answers need a look"));
        items.forEach((it) => {
            const row = el("div", "asPpRevRow"), t = el("div", "asPpRevT");
            t.append(el("b", null, (S.anon ? "Student " + (it.who + 1) : it.nm) + ", question " + (it.k + 1)), el("small", null, WHYQ[it.why] || WHYQ[""]));
            row.append(t);
            if (it.img) { const im = el("img", "asPpRevImg"); im.src = it.img; im.alt = "The bubbles for question " + (it.k + 1) + " as scanned"; row.append(im); }
            const bs = el("div", "asPpRevB");
            const set = (v) => { R.fix[it.rk] = v; draw(); };
            if (it.t === "tm") { bs.append(btn("btn ghost sm", "Right", () => set(0)), btn("btn ghost sm", "Missed", () => set(1))); }
            else if (it.why === "nokey") { bs.append(btn("btn ghost sm", "Right", () => set("r")), btn("btn ghost sm", "Missed", () => set("m"))); }
            else { for (let i = 0; i < it.n; i++) { const b = btn("btn ghost sm asPpLetter", LET[i], () => set(i)); if (i === it.pick && it.why !== "nokey") b.classList.add("likely"); b.setAttribute("aria-label", "Choice " + LET[i]); bs.append(b); } bs.append(btn("btn ghost sm", "Blank", () => set(-1))); }
            row.append(bs); box.append(row);
        });
        return box;
    }
    function blankList(d, per, pages, names) {
        const R = sc(d), box = el("div", "asPpRev");
        box.append(el("b", "asPpRevH", pages.length === 1 ? "Whose spare copy is this?" : "Whose are these " + pages.length + " spare copies?"));
        pages.forEach((r) => {
            const row = el("div", "asPpRevRow");
            row.append(el("b", null, "Page " + (r.pg + 1)));
            if (r.name) { const im = el("img", "asPpRevImg wide"); im.src = r.name; im.alt = "The name line as scanned"; row.append(im); }
            const sel = el("select"); [["", "Pick the student"]].concat(names.map((n, i) => [String(i), n])).forEach(([v, t]) => { const o = el("option", null, t); o.value = v; sel.append(o); });
            sel.setAttribute("aria-label", "Whose spare copy, page " + (r.pg + 1));
            sel.onchange = () => { if (sel.value !== "") { R.who[r.key] = sel.value; draw(); } };
            row.append(sel); box.append(row);
        });
        return box;
    }

    async function save(d, pers) {
        if (someMode(d)) d.pp = d.pp || {};
        const X = PX(d); X.got = X.got || {};
        const saved = [];
        pers.forEach((p) => {
            const G = gridFor(d, p);
            const rows = G.grid.map((ok, ni) => ({ ni, nm: G.names[ni], ok, y: G.y[ni] })).filter((r) => r.ok.some((v) => v != null));
            if (rows.length) { X.got[p] = { at: Date.now(), src: "scan", rows }; saved.push(p); }
            else if (someMode(d) && X.got[p]) { delete X.got[p]; saved.push(p); }   // every paper answer taken off: that period has no paper results
        });
        await ctx.saveDef(d); if (S.err) return;
        stopCam(d); S.sc = null;
        const left = someMode(d) ? [] : (d.periods || []).filter((p) => !(X.got || {})[p]);
        if (someMode(d)) { S.note = "Saved the paper results for " + saved.join(", ") + " period. They count with everyone else's."; draw(); return; }
        S.note = "Saved the results for " + saved.join(", ") + " period." + (left.length ? " Still to scan: " + left.join(", ") + "." : " Every period is in. Start test corrections when you're ready.");
        draw();
    }

    /* ---------- the camera: hold the phone over one page at a time ---------- */
    function camView(d) {
        const R = sc(d), wrap = el("div", "asPpCam");
        const v = R.cam.video; v.className = "asPpVideo"; v.setAttribute("aria-label", "Camera"); wrap.append(v); if (v.paused) v.play().catch(() => {});
        const st = el("p", "asPpCamSay" + (R.flash ? " ok" : ""), R.flash || "Hold one page flat under the camera, all four corner squares in view.");
        st.id = "asPpCamSay"; wrap.append(st);
        return wrap;
    }
    async function startCam(d) {
        const R = sc(d);
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.err = "This browser can't use the camera here. Load a scan instead."; draw(); return; }
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
        catch (e) { S.err = e && e.name === "NotAllowedError" ? "The camera is blocked for this site. Allow it in the browser's settings, or load a scan instead." : "The camera didn't open. Load a scan instead."; draw(); return; }
        const video = document.createElement("video"); video.muted = true; video.playsInline = true; video.setAttribute("playsinline", ""); video.srcObject = stream;
        try { await video.play(); } catch (e) { /* shown anyway */ }
        const Rd = await import("./paperRead.js?v=3"), c = document.createElement("canvas");
        R.cam = { stream, video, timer: 0, pend: null, last: "", gone: 0, seen: new Set(R.pages.map((r) => r.key.split("/").slice(0, 4).join("/"))) };
        draw();
        const say = (t) => { const e = document.getElementById("asPpCamSay"); if (e) e.textContent = t; };
        const tick = () => {
            if (!R.cam || S.sc !== R) return;
            if (!video.isConnected) { stopCam(d, true); return; }   // the page moved on: the camera goes off
            const w = video.videoWidth, h = video.videoHeight;
            if (w && h) {
                c.width = w; c.height = h; c.getContext("2d", { willReadFrequently: true }).drawImage(video, 0, 0, w, h);
                const r = Rd.readPicture(c, d, { fast: true });
                if (!r.ok) {
                    // the page was taken away: the next page, even another spare copy of the same page, is new
                    if (r.why === "nomarks" && ++R.cam.gone >= 2) { R.cam.last = ""; R.cam.pend = null; }
                    if (r.why === "partmarks") say("Move back a little: all four corner squares need to be in view.");
                    else if (r.why === "other") say("That page is from a different test.");
                } else {
                    R.cam.gone = 0;
                    const key = r.run + "/" + r.per + "/" + r.ni + "/" + r.pg, spare = r.ni === PS.BLANK;
                    if (key === R.cam.last || (!spare && R.cam.seen.has(key))) say("Already read: " + (spare ? "this spare copy" : S.anon ? "this page" : r.nm + " page " + (r.pg + 1)) + ". Next page.");
                    else {
                        const P1 = R.cam.pend && R.cam.pend.key === key ? R.cam.pend : { key, n: 0, best: null };
                        P1.n++; const unsure = r.qs.filter((q) => !q.sure).length;
                        if (!P1.best || unsure < P1.best.u) P1.best = { r, u: unsure };
                        R.cam.pend = P1;
                        if (P1.best.u === 0 || P1.n >= 4) {
                            R.cam.seen.add(key); R.cam.last = key; R.cam.pend = null;
                            take(d, P1.best.r, "Camera");
                            R.flash = (spare ? "Spare copy" : S.anon ? "Read" : r.nm) + ", " + r.per + " period, page " + (r.pg + 1) + " of " + r.of + (P1.best.u ? " (" + P1.best.u + " to check)" : "") + ". Next page.";
                            beep(); if (navigator.vibrate) navigator.vibrate(60);
                            draw();
                        } else say("Hold still…");
                    }
                }
            }
            R.cam.timer = setTimeout(tick, 250);
        };
        tick();
    }
    function stopCam(d, quiet) {
        const R = S.sc; if (!R || !R.cam) return;
        clearTimeout(R.cam.timer); R.cam.stream.getTracks().forEach((t) => t.stop()); R.cam = null; R.flash = ""; if (!quiet) draw();
    }
    let ac = null;
    function beep() { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.07); } catch (e) { /* no sound is fine */ } }

    return { box, someBtn, printPanel, panel, combine, take, readFiles };
}

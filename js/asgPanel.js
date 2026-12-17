/* ==========================================
   Anchor Board — one student's test, in a panel in the middle of the screen (Dec 11, Eddie: "a panel that appears in
   the middle of the screen ... premium, user friendly, easy to read, functional"; he picked the list plus focus layout).
   Opens from a quiz or test's Heatmap, Stats or Students tab when a student's row is tapped (it replaces the row that
   opened under the student for tests; practice and corrections keep that row for now).
   Header: the student, period, turned-in time, flags (more than one Chromebook, changes after turn-in), the score ring
   and the class average, with the previous and next student. A strip of every question (tap to jump; All / Missed /
   Right). Left: the questions. Right: the chosen one big: the problem, every choice with the student's pick and the
   answer marked (or what they typed beside the answer), and the same tools as before: Points, Count it, Work.
   Footer: which questions go to corrections. Keys: ← → student, ↑ ↓ question, Esc closes.
   On a narrow screen (a phone) the list steps aside and the questions stack in one column.
   Nothing here changes how anything is scored: Points, Count it and Work are the page's own functions.
   Dec 14: a "Check this student" box under the name when js/guessFlags.js flags random clicking (api.flagOf).
========================================== */

/** A question's state for one student: ok (full points), mid (some points: part credit or late), no, blank. */
export function qState(x) {
    if (!x) return "blank";
    if (x.ov) return x.pts >= x.w ? "ok" : x.pts > 0 ? "mid" : "no";
    if (!x.y) return "blank";
    if (!x.ok) return x.pts > 0 ? "mid" : "no";
    return x.pts < x.w ? "mid" : "ok";
}
/** The question numbers (0-based) to list for a filter: all, miss (anything short of full points), right. */
export function filterQs(parts, f) {
    return (parts || []).map((x, k) => [x, k]).filter(([x]) => (f === "miss" ? qState(x) !== "ok" : f === "right" ? qState(x) === "ok" : true)).map(([, k]) => k);
}
/** The student before or after key in list (keys), or "" at either end. */
export function stepOf(list, key, dir) { const i = (list || []).indexOf(key); if (i < 0) return ""; return list[i + dir] || ""; }
/** Which choice the student picked: the same text, or failing that the one that means the same (same(a, b)). -1: none. */
export function pickOf(choices, y, same) {
    if (!y || !choices) return -1; const t = String(y).trim();
    const i = choices.findIndex((c) => String(c).trim() === t); if (i >= 0 || !same) return i;
    return choices.findIndex((c) => { try { return same(String(c), t); } catch (e) { return false; } });
}
/** Phase 2 (Dec 11): how a group of students did on one question. parts: each student's part for it ({ y, ok, pts, w, ov });
    ch: the choices (or null); same: the answer matcher. picks[n]: how many picked choice n; other: answered but matched no
    choice; answered: everyone who wrote something. Blank answers are counted, never in picks. */
export function tally(parts, ch, same) {
    const t = { n: 0, ok: 0, mid: 0, no: 0, blank: 0, answered: 0, other: 0, picks: ch ? ch.map(() => 0) : [] };
    (parts || []).forEach((x) => { if (!x) return; t.n++; t[qState(x)]++; if (!x.y) return; t.answered++;
        if (ch) { const n = pickOf(ch, x.y, same); if (n >= 0) t.picks[n]++; else t.other++; } });
    return t;
}
/** "30 of 50" for the regular questions plus what bonus questions added. */
export function scoreLine(r) { const got = Math.round(((+r.points || 0) + (+r.bonus || 0)) * 100) / 100; return got + " of " + (+r.of || 0); }
export const LABEL = { ok: "Right", mid: "Part credit", no: "Wrong", blank: "Blank" };
const MARK = { ok: "✓", mid: "½", no: "✗", blank: "–" };

/** api: the results page's own pieces (S, C, V, el, btn, ico, mathEl, pointsBox, countIt, workThumb, workLoading, draw, fmtWhen, stdText, sameAnswer, ...). */
export function mountPanel(api) {
    const { S, C, el, btn, ico, mathEl } = api;
    let dlg = null, ctx = null, keep = {}, inT = 0;   // inT: the open animation plays once (Dec 14), not on each redraw
    const ensure = () => {
        if (dlg) return dlg;
        dlg = document.createElement("dialog"); dlg.className = "spDlg"; dlg.setAttribute("aria-label", "Student's test");
        dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
        dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });   // a tap outside the panel
        document.addEventListener("keydown", (e) => { if (dlg.open) onKey(e); });   // on the page, not the panel: a redraw can drop the focused button
        document.body.append(dlg); return dlg;
    };
    function close() { S.open = ""; S.spQ = null; if (dlg && dlg.open) dlg.close(); api.draw(); }
    const typingIn = () => { const a = document.activeElement; return !!(a && dlg && dlg.contains(a) && (a.tagName === "INPUT" || a.tagName === "SELECT" || a.tagName === "TEXTAREA")); };
    function onKey(e) {
        if (!ctx || e.altKey || e.ctrlKey || e.metaKey || typingIn()) return;
        if ([...document.querySelectorAll("dialog[open]")].some((x) => x !== dlg)) return;   // the work replay (or another box) is on top: its keys are its own
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const k = stepOf(ctx.keys, S.open, e.key === "ArrowLeft" ? -1 : 1); if (k) { e.preventDefault(); goStudent(k); } }
        else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !ctx.narrow) { const L = ctx.list, i = L.indexOf(ctx.k), j = i + (e.key === "ArrowUp" ? -1 : 1); if (L[j] != null) { e.preventDefault(); S.spQ = L[j]; render(); focusSel(); } }
    }
    const focusSel = () => { const b = dlg && dlg.querySelector(".spRi.on"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); } };
    function goStudent(key) { S.open = key; S.spQ = null; keep = {}; render(); const b = dlg.querySelector(".spBody, .spDetail"); if (b) b.scrollTop = 0; }

    /** Called after every draw of the results: show, refresh or hide the panel. rows: the students in screen order. */
    function sync(d, rows, info) {
        const r = S.open && d.type ? rows.find((x) => x.key === S.open) : null;
        if (!r) { ctx = null; if (dlg && dlg.open) dlg.close(); return; }
        ctx = { d, rows, info: info || {} }; ensure(); render();
        if (!dlg.open) { dlg.classList.add("spIn"); clearTimeout(inT); inT = setTimeout(() => dlg.classList.remove("spIn"), 250); dlg.showModal(); const c = dlg.querySelector(".spRi.on, .spClose"); if (c) c.focus({ preventScroll: true }); }
    }
    const has = (a) => !!(dlg && dlg.open && a && dlg.contains(a));

    function render() {
        const { d, rows, info } = ctx, r = rows.find((x) => x.key === S.open); if (!r) return close();
        const sv = {}; dlg.querySelectorAll("[data-keep]").forEach((n) => { sv[n.dataset.keep] = n.scrollTop; });
        const fa = document.activeElement, hadFocus = dlg.open && (!fa || fa === document.body || dlg.contains(fa));
        const same = keep.key === S.open; keep = { key: S.open };
        const narrow = window.matchMedia("(max-width: 760px)").matches, keys = rows.map((x) => x.key), idx = keys.indexOf(r.key);
        const nameOf = (x, i) => (S.anon ? "Student " + (i + 1) : x.nm), nm = nameOf(r, idx), first = S.anon ? "The student" : String(r.nm).split(" ")[0];
        const test = C.isTest(d.type), M = test ? testModel(d, r, first) : skillModel(d, r, first);
        const f = ["all", "miss", "right"].includes(S.spF) ? S.spF : "all", items = M.items, byId = new Map(items.map((x) => [x.id, x]));
        const pick = (v) => items.filter((x) => (v === "miss" ? x.s !== "ok" : v === "right" ? x.s === "ok" : true)).map((x) => x.id);
        let list = pick(f); if (!list.length && f !== "all") list = pick("all");
        if (S.spQ == null || !list.includes(S.spQ)) S.spQ = (f === "all" ? M.start(pick("miss")) : null) ?? list[0] ?? 0;
        const k = S.spQ;
        ctx.keys = keys; ctx.list = list; ctx.k = k; ctx.narrow = narrow;
        const panel = el("div", "spPanel" + (narrow ? " spNarrow" : "") + (test ? "" : " spSkills"));

        // ---------- header ----------
        const head = el("header", "spHead");
        const prevK = stepOf(keys, r.key, -1), nextK = stepOf(keys, r.key, 1);
        const navBtn = (key, dir) => { const i = keys.indexOf(key), b = btn("spNav" + (key ? "" : " off"), null, () => key && goStudent(key));
            if (dir < 0) b.append(ico("back", 16), document.createTextNode(key ? nameOf(rows[i], i) : "")); else { b.append(document.createTextNode(key ? nameOf(rows[i], i) : "")); const s = ico("back", 16); s.style.transform = "scaleX(-1)"; b.append(s); }
            b.disabled = !key; b.title = key ? (dir < 0 ? "Previous student" : "Next student") + " (" + (dir < 0 ? "←" : "→") + ")" : ""; b.setAttribute("aria-label", key ? (dir < 0 ? "Previous student: " : "Next student: ") + nameOf(rows[i], i) : "No more students"); return b; };
        const who = el("div", "spWho"), av = el("div", "spAv", S.anon ? "#" : String(r.nm).trim().charAt(0).toUpperCase()), wt = el("div");
        const h2 = el("h2", null, nm); h2.id = "spName"; dlg.setAttribute("aria-labelledby", "spName");
        wt.append(h2, el("p", null, [r.per + " period", d.title, M.when].filter(Boolean).join(" · ")));
        const flags = el("div", "spFlags");
        M.flags.forEach(([t, warn, tip]) => { const fl = el("span", "spFlag" + (warn ? " warn" : ""), t); if (tip) fl.title = tip; flags.append(fl); });
        if (r.ni < 0) flags.append(el("span", "spFlag", "Not on the roster"));
        if (flags.childNodes.length) wt.append(flags);
        // Dec 14 ("Check this kid", js/guessFlags.js): several signs of random clicking or scribbling at once, with the reasons.
        // Never with names hidden (S.anon) or in Classroom view (S.room): those can be on the board.
        { const gf = !S.anon && !S.room && api.flagOf ? api.flagOf(d, r) : null;
          if (gf) { const b = el("div", "spCheck"), ul = el("ul"); gf.reasons.forEach((t) => ul.append(el("li", null, t)));
              b.append(el("b", null, "⚑ Check this student"), ul, el("small", null, "Several signs of random clicking or scribbling showed up together. Look at their work before deciding. A flag changes no score.")); wt.append(b); }
          // Dec 15: times this student left full screen (js/fullGate.js), same rules as the flag
          const fx = !S.anon && !S.room && api.fsOf ? api.fsOf(r) : null;
          if (fx) { const b = el("div", "spCheck spFs"); b.append(el("b", null, "⛶ " + api.fsLine(fx)), el("small", null, "A web page can't lock full screen. This shows who stepped out of it. It changes no score.")); wt.append(b); } }
        who.append(av, wt);
        const sc = el("div", "spScore"), st = el("div", "spScT");
        M.score.forEach((t, n) => st.append(el(n ? "small" : "strong", null, t)));
        if (info.avg != null) st.append(el("small", null, "Class average " + C.pct(info.avg)));
        sc.append(st, ring(M.ring));
        const x = btn("spClose", null, close); x.append(xIco()); x.title = "Close (Esc)"; x.setAttribute("aria-label", "Close");
        head.append(navBtn(prevK, -1), who, sc, navBtn(nextK, 1), x);
        panel.append(head);
        if (M.top) panel.append(M.top);

        // ---------- the strip ----------
        const strip = el("div", "spStrip"), chips = el("div", "spChips"); chips.setAttribute("aria-label", test ? "Questions" : "Skills");
        items.forEach((it) => {
            const c = btn("spChip " + it.s + (it.bx ? " bx" : "") + (it.id === k ? " on" : ""), it.chip, () => { if (!list.includes(it.id)) S.spF = "all"; S.spQ = it.id; render(); if (narrow) { const t = dlg.querySelector('[data-q="' + it.id + '"]'); if (t) t.scrollIntoView({ block: "start" }); } else focusSel(); });
            c.title = it.tip; chips.append(c); });
        const seg = el("div", "spSeg"); seg.setAttribute("role", "tablist");
        M.filters.forEach(([v, t]) => { const n = pick(v).length, b = btn(f === v ? "on" : "", t + " " + n, () => { S.spF = v; S.spQ = null; render(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(f === v)); b.disabled = !n && v !== "all"; seg.append(b); });
        strip.append(chips, seg); panel.append(strip);

        // ---------- the questions (or skills) ----------
        if (!items.length) { const e = el("div", "spBody"); e.append(el("p", "spEmpty", M.empty)); panel.append(e); }
        else if (narrow) {
            const body = el("div", "spBody"); body.dataset.keep = "body";
            list.forEach((j) => body.append(M.view(j)));
            panel.append(body);
        } else {
            const split = el("div", "spSplit"), rail = el("div", "spRail"); rail.dataset.keep = "rail"; rail.setAttribute("aria-label", test ? "Questions" : "Skills");
            list.forEach((j) => { const it = byId.get(j);
                const b = btn("spRi " + it.s + (j === k ? " on" : ""), null, () => { S.spQ = j; render(); focusSel(); });
                b.setAttribute("aria-current", String(j === k));
                const t = el("span", "spRiT"); t.append(el("b", null, it.title), el("small", null, it.small));
                b.append(el("span", "spQn", it.n), t, el("span", "spRiP", it.right));
                rail.append(b); });
            rail.append(el("p", "spHint", "↑ ↓ " + (test ? "question" : "skill") + " · ← → student"));
            const det = el("div", "spDetail"); det.dataset.keep = "detail"; det.append(M.view(k));
            const qn = el("div", "spQNav"), L = list, i = L.indexOf(k);
            const pq = btn("btn ghost sm", null, () => { S.spQ = L[i - 1]; render(); }), nq = btn("btn go sm", null, () => { S.spQ = L[i + 1]; render(); });
            pq.append(ico("back", 14), document.createTextNode(L[i - 1] != null ? byId.get(L[i - 1]).n : "")); pq.disabled = L[i - 1] == null;
            nq.append(document.createTextNode(L[i + 1] != null ? byId.get(L[i + 1]).n : "")); { const s2 = ico("back", 14); s2.style.transform = "scaleX(-1)"; nq.append(s2); } nq.disabled = L[i + 1] == null;
            if (L.length > 1) { qn.append(pq, nq); det.append(qn); }
            split.append(rail, det); panel.append(split);
        }

        // ---------- footer ----------
        const foot = el("footer", "spFoot"), fx = el("div", "spFix");
        M.foot(fx);
        foot.append(fx, el("span", "spKeys", narrow ? "" : "← → next student · Esc close"));
        if (narrow) { const nv = el("div", "spMNav"); nv.append(navBtn(prevK, -1), navBtn(nextK, 1)); foot.append(nv); }
        panel.append(foot);

        dlg.replaceChildren(panel);
        if (same) dlg.querySelectorAll("[data-keep]").forEach((n) => { if (sv[n.dataset.keep]) n.scrollTop = sv[n.dataset.keep]; });
        if (hadFocus && !dlg.contains(document.activeElement)) { const c = dlg.querySelector(".spRi.on, .spClose"); if (c) c.focus({ preventScroll: true }); }   // new answers came in: keep the keys working
    }

    /** A quiz or test: one item per question. */
    function testModel(d, r, first) {
        const parts = r.parts || [], shown = C.shownFor(d, r), order = orderOf(d, r), g = r.withFix != null ? r.withFix : r.grade;
        const flags = [];
        if (!r.done) flags.push(C.finished(d, r) ? ["Counted as turned in", 0] : ["Still working", 1]);
        if (r.devices > 1) flags.push([r.devices + " Chromebooks", 1]);
        if (r.cutN > 0) flags.push([r.cutN + (r.cutN === 1 ? " change" : " changes") + " after turn-in, not counted", 1, "Answers saved after the student turned in the test (on any device) don't count. The score is what they turned in."]);
        const score = [scoreLine(r)];
        if (r.bonus) score.push("includes +" + r.bonus + " bonus");
        if (r.withFix != null) score.push("Test " + C.pct(r.grade) + " → " + C.pct(r.withFix) + " with corrections");
        const items = parts.map((p, j) => { const s = qState(p), sk = d.skills[j], it = C.itemAt(sk, shown[j]), bx = C.isBonus(sk);
            return { id: j, s, bx, n: "Q" + (j + 1), chip: "Q" + (j + 1) + " " + (bx && s === "ok" ? "+" + p.pts : MARK[s]), tip: "Question " + (j + 1) + (bx ? " (bonus)" : "") + ": " + LABEL[s].toLowerCase() + " · " + p.pts + " of " + p.w,
                title: short(it ? it.q : sk.name), small: [sk.std, bx ? "bonus" : ""].filter(Boolean).join(" · "), right: bx ? (p.pts ? "+" + p.pts : "+0") : p.pts + " / " + p.w }; });
        return { items, flags, score, ring: g, when: r.done ? "Turned in" + (r.sub ? " " + api.fmtWhen(r.sub) : "") : "Not turned in yet",
            filters: [["all", "All"], ["miss", "Missed"], ["right", "Right"]], start: (miss) => miss[0], empty: "No questions.",
            view: (j) => question(d, r, j, shown[j], order, first),
            foot: (fx) => {
                const miss = (C.missedByStudent(d, [r])[r.key] || { q: [] }).q, fixOn = !!(d.fixId || (d.opts && d.opts.fixAuto));
                // Dec 16: answered but never tapped Turn in, test still open: the teacher can count it as turned in
                if (!r.done && C.stuckOpen(d, r) && api.countIn) { fx.append(el("span", null, "Answers saved, but not turned in. Corrections and results wait for that."));
                    const b = btn("btn go sm", "Count as turned in", () => api.countIn(d, r)); b.title = "Counts this student's saved answers as turned in, so their results and corrections go out. The test stays open for everyone else."; fx.append(b); }
                else if (!r.done && C.finished(d, r)) fx.append(el("span", null, "Counted as turned in."));
                else if (!r.done) fx.append(el("span", null, "Corrections are made after the test is turned in."));
                else if (!miss.length) fx.append(el("b", null, r.grade >= 1 ? "100%: nothing to correct" : "Nothing to correct"));
                else { fx.append(el("b", null, fixOn ? "Corrections:" : "Missed:"), el("span", null, miss.map((q) => "Q" + (q + 1)).join(", ")));
                    stdChips(d, fx, miss.map((q) => d.skills[q].std)); }
            } };
    }
    /** Practice or corrections: one item per skill (corrections: per question the student has to correct). */
    function skillModel(d, r, first) {
        const fix = d.type === "fix", paper = fix && C.isPaper(d), parts = r.parts || [];
        const lab = (p, n) => (fix && !paper ? "Q" + (p.k + 1) : "S" + (n + 1));
        const items = parts.map((p, n) => { const sk = d.skills[p.k] || {}, s = sState(p), name = api.skillName(d, sk) || sk.std || "Skill " + (n + 1);
            return { id: p.k, s, n: lab(p, n), chip: lab(p, n) + " " + MARK[s], tip: name + ": " + stateText(p),
                title: fix && !paper ? short(name) : name, small: [sk.std && !String(name).startsWith(sk.std) ? sk.std : "", p.served ? p.served + (p.served === 1 ? " problem" : " problems") : "not started"].filter(Boolean).join(" · "),
                right: Math.min(p.high, p.need) + " / " + p.need }; });
        const last = (r.lg || []).reduce((m, x) => Math.max(m, +x.at || 0), 0), flags = [];
        if (r.devices > 1) flags.push([r.devices + " Chromebooks", 1]);
        if (r.mins >= 1) flags.push([Math.round(r.mins) + " min working", 0, "Time on problems, from the student's answers (each answer counts at most 15 minutes)."]);
        if (r.viewed) flags.push(["Looked at " + r.viewed + (r.viewed === 1 ? " solution" : " solutions"), 0]);
        const done = parts.filter((p) => p.mastered).length, score = [];
        if (fix) { score.push("Corrections " + C.pct(r.grade)); if (r.before != null && r.after != null) score.push("Test " + C.pct(r.before) + " → " + C.pct(r.after)); if (parts.length) score.push(done + " of " + parts.length + (parts.length === 1 ? " corrected" : " corrected")); }
        else { score.push("Grade " + C.pct(r.grade)); score.push(done + " of " + parts.length + (parts.length === 1 ? " skill done" : " skills done")); if (Math.round(r.complete * 100) !== Math.round(r.grade * 100)) score.push("Complete " + C.pct(r.complete)); }
        let top = null; if (paper) { const pb = api.paperBox(d, r); if (pb) { top = el("div", "spTop"); top.append(pb); } }
        return { items, flags, score, ring: r.grade, when: last ? "Last answer " + api.fmtWhen(last) : "No answers yet", top,
            filters: [["all", "All"], ["miss", "Not done"], ["right", "Done"]], start: (miss) => miss[0],
            empty: fix ? (paper ? first + " hasn't typed their test numbers yet, or lost no points." : "Nothing for " + (first === "The student" ? "this student" : first) + " to correct.") : "No skills.",
            view: (k) => skillView(d, r, parts.find((p) => p.k === k), items.find((x) => x.id === k), first),
            foot: (fx) => {
                const left = parts.filter((p) => !p.done);
                if (!parts.length) fx.append(el("span", null, fix ? "Nothing to correct." : "No skills."));
                else if (!left.length) fx.append(el("b", null, fix ? "All corrections done" : "All skills done"));
                else { fx.append(el("b", null, fix ? "Still to correct:" : "Still to do:"), el("span", null, left.map((p) => items.find((x) => x.id === p.k).n).join(", ")));
                    stdChips(d, fx, left.map((p) => (d.skills[p.k] || {}).std)); }
            } };
    }
    /** A skill's state: ok done (Required right), mid some right or stopped at Max Problems, no tried but none right, blank not started. */
    const sState = (p) => (!p ? "blank" : p.mastered ? "ok" : p.capped || p.high > 0 || p.right > 0 ? "mid" : p.served ? "no" : "blank");
    const stateText = (p) => (!p ? "not started" : p.mastered ? "done, " + Math.min(p.high, p.need) + " of " + p.need + " right" : p.capped ? "stopped at the most problems, " + Math.min(p.high, p.need) + " of " + p.need : p.served ? Math.min(p.high, p.need) + " of " + p.need + " right so far" : "not started");
    /** One skill, big: what went wrong (corrections), Send back, then every problem with each try (newest problem first). */
    function skillView(d, r, p, it, first) {
        const k = p.k, sk = d.skills[k] || {}, s = sState(p), box = el("section", "spQ " + s); box.dataset.q = String(k);
        const h = el("div", "spQH"), m = el("span", "spQM");
        m.append(el("b", null, api.skillName(d, sk) || sk.std || ""));
        if (sk.std && !String(api.skillName(d, sk) || "").startsWith(sk.std)) { const sd = el("span", null, " · " + sk.std); const tx = api.stdText(d, sk.std); if (tx) sd.title = sk.std + ": " + tx; m.append(sd); }
        m.append(el("span", null, " · needs " + p.need + " right"));
        const pill = el("span", "spPill", p.mastered ? "Done · " + Math.min(p.high, p.need) + " / " + p.need : p.capped ? "Stopped · " + Math.min(p.high, p.need) + " / " + p.need : p.served ? Math.min(p.high, p.need) + " / " + p.need + " so far" : "Not started");
        h.append(el("span", "spQn", it.n), m, pill); box.append(h);
        if (d.type === "fix") {
            const w = C.whyOf(r.ans, k);
            if (w) { const wb = el("div", "spWhy"); wb.append(el("small", null, "What went wrong, in " + (first === "The student" ? "their" : first + "’s") + " words"), el("b", null, C.whyText(w.c)), el("span", null, "Next time I will " + String(w.t || "").replace(/^next time i will\s*/i, ""))); box.append(wb); }
            const sb = api.sbRow(d, r, k); if (sb) box.append(sb);
        }
        // the log entries for this skill, cut into problems exactly as the score does (C.skillState's runs)
        const mine = (r.lg || []).filter((x) => x && +x.k === k), probs = []; let at = 0;
        (p.runs || []).forEach((run) => { const n = run.tries.length + (run.viewed ? 1 : 0); probs.push({ run, xs: mine.slice(at, at + n) }); at += n; });
        if (!probs.length) box.append(el("p", "spNote", first + " hasn't started this one yet."));
        const L = el("div", "spProbs");
        probs.slice().reverse().forEach(({ run, xs }, back) => {
            const no = probs.length - back, item = C.itemAt(sk, run.i), card = el("div", "spProb " + (run.ok ? "ok" : run.viewed ? "view" : run.ended ? "no" : "cur"));
            const ph = el("div", "spProbH"); ph.append(el("b", null, "Problem " + no + (back === 0 && probs.length > 1 ? " (latest)" : "")));
            const tries = run.tries.length;
            ph.append(el("span", "spProbR", run.ok ? (tries === 1 ? "Right the first time" : "Right on try " + tries) : run.viewed ? "Looked at the solution" : run.ended ? "Missed every try" : "Working on it"));
            if (C.isFresh(run.i)) ph.append(el("span", "spFresh", "✦ fresh numbers"));
            card.append(ph);
            if (item) card.append(mathEl("div", "spQText sm", item.q)); else card.append(el("p", "spNote", "This problem isn't in the bank any more."));
            const tl = el("div", "spTries");
            xs.forEach((x, n) => { const isV = +x.o === 3, ok = !isV && run.ok && n === tries - 1, row = el("div", "spTry " + (isV ? "view" : ok ? "ok" : "no"));
                row.append(el("span", "spTryM", isV ? "👁" : ok ? "✓" : "✗"));
                const y = el("span", "spTryY"); if (isV) y.append("Looked at the solution"); else y.append(x.y ? api.V.mathText(x.y) : "(blank)"); row.append(y);
                row.append(el("small", "spTryT", [x.t ? x.t + " s" : "", x.at ? new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""].filter(Boolean).join(" · ")));
                const wn = api.workNote(x); if (wn) row.append(wn);
                if (!isV && !ok && !run.ok && item && !C.isFresh(run.i)) row.append(btn("btn ghost sm", "Count it", () => api.countIt(d, k, run.i, x.y)));
                tl.append(row); });
            card.append(tl);
            if (item && !run.ok) { const a = el("div", "spKey"); a.append(el("small", null, "Answer"), api.V.mathText(item.a)); card.append(a); }
            const wk = api.workThumb(d, r, k + "_" + run.i, api.skillName(d, sk), run.ok, tries); if (wk) card.append(wk);
            L.append(card); });
        box.append(L);
        return box;
    }
    const stdChips = (d, box, stds) => [...new Set(stds.filter(Boolean))].forEach((s) => { const c = el("span", "spStd", s); const tx = api.stdText(d, s); if (tx) c.title = s + ": " + tx; box.append(c); });
    /** One question, big: what it asked, the choices (pick and answer marked) or the typed answer, and the tools. */
    function question(d, r, j, i, order, first) {
        const peers = peersOn(d, j, i), p = r.parts[j], s = qState(p), sk = d.skills[j], it = C.itemAt(sk, i), bx = C.isBonus(sk);
        const box = el("section", "spQ " + s); box.dataset.q = String(j);
        const h = el("div", "spQH"), m = el("span", "spQM");
        m.append(el("b", null, bx ? "Bonus · " + p.w + (p.w === 1 ? " pt" : " pts") : p.w + (p.w === 1 ? " pt" : " pts")));
        if (sk.std) { const sd = el("span", null, " · " + sk.std); const tx = api.stdText(d, sk.std); if (tx) sd.title = sk.std + ": " + tx; m.append(sd); }
        if (order && order[j] !== j) m.append(el("span", null, " · #" + (order[j] + 1) + " on " + (first === "The student" ? "their" : first + "’s") + " test"));
        if (C.isFresh(i)) m.append(el("span", "spFresh", " · ✦ fresh numbers"));
        const pill = el("span", "spPill", (s === "ok" && bx ? "Right · +" + p.pts : LABEL[s] + " · " + p.pts + " / " + p.w) + (p.ov ? " · set by you" : s === "mid" && p.ok ? " · late" : ""));
        h.append(el("span", "spQn", "Q" + (j + 1)), m, pill); box.append(h);
        if (!it) { box.append(el("p", "spNote", "This problem isn't in the bank any more, so it can't be shown. " + first + " answered: " + (p.y || "(blank)"))); }
        else {
            const body = el("div", "spQB"), q = mathEl("div", "spQText", it.q); body.append(q);
            const ch = it.ch && it.ch.length >= 2 ? it.ch : null;
            if (ch) {
                const pick = pickOf(ch, p.y, api.sameAnswer), key = pickOf(ch, it.a, api.sameAnswer), L = el("div", "spChoices");
                const cl = peers.length >= 2 && !C.isFresh(i) ? tally(peers.map((x) => x.parts[j]), ch, api.sameAnswer) : null;
                ch.forEach((c, n) => { const isK = n === key, isP = n === pick, row = el("div", "spCh" + (isK ? " key" : "") + (isP ? " pick" : ""));
                    row.append(el("span", "spL", "ABCDEFGH"[n] || String(n + 1)), mathEl("span", "spChT", c));
                    if (isK && isP) row.append(el("span", "spTag k", "✓ " + first + "’s answer")); else if (isK) row.append(el("span", "spTag k", "Answer")); else if (isP) row.append(el("span", "spTag p", first + " picked"));
                    if (cl) { const m = cl.picks[n], c2 = el("span", "spCnt" + (m ? "" : " zero"), String(m)); c2.title = m + (m === 1 ? " student" : " students") + " picked " + ("ABCDEFGH"[n] || n + 1) + whoList(peers, j, (y) => pickOf(ch, y, api.sameAnswer) === n);
                        c2.setAttribute("aria-label", c2.title); row.style.setProperty("--w", (cl.answered ? Math.round((m / cl.answered) * 100) : 0) + "%"); row.classList.add("bar"); row.append(c2); }
                    L.append(row); });
                if (p.y && pick < 0) L.append(typed(first, p.y, null));
                if (!p.y) L.append(el("p", "spNote", first + " left this blank."));
                body.append(L);
            } else body.append(typed(first, p.y, it.a));
            box.append(body);
            { const cb = classBox(d, j, i, it, C.isFresh(i) ? null : ch0(it), peers); if (cb) box.append(cb); }
        }
        const tools = el("div", "spTools");
        tools.append(api.pointsBox(d, r, j, p));
        if (it && p.y && !p.ok && !C.isFresh(i)) tools.append(btn("btn ghost sm", "Count it", () => api.countIt(d, j, p.i, p.y)));
        tools.append(el("span", "spSp"));
        const wk = api.workThumb(d, r, j + "_" + i, "Q" + (j + 1), !!p.ok, p.y ? 1 : 0);
        if (wk) box.append(wk); else tools.append(el("small", "spNoWork", api.workLoading(d, r) ? "Loading work…" : "No work written"));
        box.append(tools);
        return box;
    }
    const ch0 = (it) => (it && it.ch && it.ch.length >= 2 ? it.ch : null);
    /** The students in this period who had this same problem on question j (fresh numbers: everyone on question j, since
        each one gets their own numbers). Tests only show the class's answers to the teacher, never to students. */
    function peersOn(d, j, i) {
        if (!ctx) return []; const fresh = C.isFresh(i);
        return ctx.rows.filter((x) => x.parts && x.parts[j] && (fresh || C.shownFor(d, x)[j] === i));
    }
    const whoList = (peers, j, f) => { if (S.anon) return ""; const n = peers.filter((x) => x.parts[j].y && f(x.parts[j].y)).map((x) => x.nm); return n.length ? ": " + n.join(", ") : ""; };
    /** The period on this question: right / part credit / wrong / blank, and for typed answers the wrong answers given most. */
    function classBox(d, j, i, it, ch, peers) {
        if (peers.length < 2) return null;
        const t = tally(peers.map((x) => x.parts[j]), ch, api.sameAnswer), per = ctx.rows[0] && ctx.rows[0].per;
        const box = el("div", "spClass"), h = el("div", "spClH");
        h.append(el("b", null, (per ? per + " period" : "The class") + " on Q" + (j + 1)), el("small", null, C.isFresh(i) ? "everyone gets their own numbers" : t.n + " had this problem"));
        const bar = el("div", "spClBar"); bar.setAttribute("aria-hidden", "true");
        ["ok", "mid", "no", "blank"].forEach((k) => { if (!t[k]) return; const seg = el("span", k); seg.style.flex = String(t[k]); bar.append(seg); });
        const nums = el("div", "spClN");
        [["ok", "right"], ["mid", "part credit"], ["no", "wrong"], ["blank", "blank"]].forEach(([k, w]) => { if (t[k]) nums.append(el("span", k, t[k] + " " + w)); });
        box.append(h, bar, nums);
        if (!ch && !C.isFresh(i)) {   // typed answers: the wrong ones given more than once
            const wrong = {}; peers.forEach((x) => { const q = x.parts[j]; if (q.y && qState(q) === "no") { const y = String(q.y).trim(); wrong[y] = (wrong[y] || 0) + 1; } });
            const top = Object.entries(wrong).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3);
            if (top.length) { const w = el("div", "spClW"); w.append(el("small", null, "Wrong answers given most")); top.forEach(([y, n]) => { const c = el("span", "spClA"); c.append(api.V.mathText(y), el("b", null, " × " + n)); w.append(c); }); box.append(w); }
        }
        if (ch && t.other) nums.append(el("span", "blank", t.other + " typed something else"));
        return box;
    }
    function typed(first, y, a) {
        const t = el("div", "spTyped");
        t.append(el("small", null, first + " typed")); const yy = el("div", "spAns y" + (y ? "" : " none")); yy.append(y ? api.V.mathText(y) : "(blank)"); t.append(yy);
        if (a != null) { t.append(el("small", null, "Answer")); const aa = el("div", "spAns a"); aa.append(api.V.mathText(a)); t.append(aa); }
        return t;
    }
    /** The order the questions had on this student's test (shuffled tests), as in corrections (#12). null: in order. */
    function orderOf(d, r) {
        try {
            const onPaper = (r.ids || []).length > 0 && r.ids.every((id) => String(id).startsWith("ext-"));
            const o = Object.assign({}, C.DEFAULTS, d.opts || {}); if (onPaper || !o.shuffle) return null;
            const ord = C.testOrder(d.skills.length, C.seedOf(d.code, r.per, C.seedNi(r) >= 0 ? "#" + C.seedNi(r) : String(r.nm || "").toLowerCase()), o.shuffle);
            return d.skills.map((_, k) => ord.indexOf(k));
        } catch (e) { return null; }
    }
    const short = (q) => { const t = (api.strip ? api.strip(String(q || "")) : String(q || "")).replace(/\{(\d+)\/(\d+)\}/g, "$1/$2").replace(/§/g, "$").replace(/\s+/g, " ").trim(); return t.length > 64 ? t.slice(0, 62).replace(/\s+\S*$/, "") + "…" : t; };
    function ring(g) {
        const NS = "http://www.w3.org/2000/svg", w = el("div", "spRing"), s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 36 36"); s.setAttribute("aria-hidden", "true");
        const c = (stroke, dash) => { const e = document.createElementNS(NS, "circle"); e.setAttribute("cx", "18"); e.setAttribute("cy", "18"); e.setAttribute("r", "15.9"); e.setAttribute("fill", "none"); e.setAttribute("stroke", stroke); e.setAttribute("stroke-width", "3.4"); if (dash != null) { e.setAttribute("stroke-dasharray", dash + " 100"); e.setAttribute("stroke-linecap", "round"); } return e; };
        const v = Math.max(0, Math.min(1, +g || 0)); s.append(c("rgba(255,255,255,.16)"), c("#F2B33D", Math.round(v * 100))); w.append(s, el("b", null, C.pct(v))); return w;
    }
    function xIco() { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "18"); s.setAttribute("height", "18"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2.2"); s.setAttribute("stroke-linecap", "round"); const p = document.createElementNS(NS, "path"); p.setAttribute("d", "M6 6l12 12M18 6L6 18"); s.append(p); return s; }
    window.addEventListener("resize", () => { if (ctx && dlg && dlg.open) { const n = window.matchMedia("(max-width: 760px)").matches; if (n !== ctx.narrow) render(); } });
    return { sync, has, close, isOpen: () => !!(dlg && dlg.open) };
}

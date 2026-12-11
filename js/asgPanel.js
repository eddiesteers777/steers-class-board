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
/** "30 of 50" for the regular questions plus what bonus questions added. */
export function scoreLine(r) { const got = Math.round(((+r.points || 0) + (+r.bonus || 0)) * 100) / 100; return got + " of " + (+r.of || 0); }
export const LABEL = { ok: "Right", mid: "Part credit", no: "Wrong", blank: "Blank" };
const MARK = { ok: "✓", mid: "½", no: "✗", blank: "–" };

/** api: the results page's own pieces (S, C, V, el, btn, ico, mathEl, pointsBox, countIt, workBtn, draw, fmtWhen, stdText, sameAnswer). */
export function mountPanel(api) {
    const { S, C, el, btn, ico, mathEl } = api;
    let dlg = null, ctx = null, keep = {};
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
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const k = stepOf(ctx.keys, S.open, e.key === "ArrowLeft" ? -1 : 1); if (k) { e.preventDefault(); goStudent(k); } }
        else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !ctx.narrow) { const L = ctx.list, i = L.indexOf(ctx.k), j = i + (e.key === "ArrowUp" ? -1 : 1); if (L[j] != null) { e.preventDefault(); S.spQ = L[j]; render(); focusSel(); } }
    }
    const focusSel = () => { const b = dlg && dlg.querySelector(".spRi.on"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); } };
    function goStudent(key) { S.open = key; S.spQ = null; keep = {}; render(); const b = dlg.querySelector(".spBody, .spDetail"); if (b) b.scrollTop = 0; }

    /** Called after every draw of the results: show, refresh or hide the panel. rows: the students in screen order. */
    function sync(d, rows, info) {
        const r = S.open && C.isTest(d.type) ? rows.find((x) => x.key === S.open) : null;
        if (!r) { ctx = null; if (dlg && dlg.open) dlg.close(); return; }
        ctx = { d, rows, info: info || {} }; ensure(); render();
        if (!dlg.open) { dlg.showModal(); const c = dlg.querySelector(".spRi.on, .spClose"); if (c) c.focus({ preventScroll: true }); }
    }
    const has = (a) => !!(dlg && dlg.open && a && dlg.contains(a));

    function render() {
        const { d, rows, info } = ctx, r = rows.find((x) => x.key === S.open); if (!r) return close();
        const sv = {}; dlg.querySelectorAll("[data-keep]").forEach((n) => { sv[n.dataset.keep] = n.scrollTop; });
        const fa = document.activeElement, hadFocus = dlg.open && (!fa || fa === document.body || dlg.contains(fa));
        const same = keep.key === S.open; keep = { key: S.open };
        const narrow = window.matchMedia("(max-width: 760px)").matches, keys = rows.map((x) => x.key), idx = keys.indexOf(r.key);
        const nameOf = (x, i) => (S.anon ? "Student " + (i + 1) : x.nm), nm = nameOf(r, idx), first = S.anon ? "The student" : String(r.nm).split(" ")[0];
        const parts = r.parts || [], f = ["all", "miss", "right"].includes(S.spF) ? S.spF : "all";
        let list = filterQs(parts, f); if (!list.length && f !== "all") list = filterQs(parts, "all");
        if (S.spQ == null || !list.includes(S.spQ)) S.spQ = (f === "all" ? filterQs(parts, "miss")[0] : null) ?? list[0] ?? 0;
        const k = S.spQ, shown = C.shownFor(d, r);
        ctx.keys = keys; ctx.list = list; ctx.k = k; ctx.narrow = narrow;
        const order = orderOf(d, r);
        const panel = el("div", "spPanel" + (narrow ? " spNarrow" : ""));

        // ---------- header ----------
        const head = el("header", "spHead");
        const prevK = stepOf(keys, r.key, -1), nextK = stepOf(keys, r.key, 1);
        const navBtn = (key, dir) => { const i = keys.indexOf(key), b = btn("spNav" + (key ? "" : " off"), null, () => key && goStudent(key));
            if (dir < 0) b.append(ico("back", 16), document.createTextNode(key ? nameOf(rows[i], i) : "")); else { b.append(document.createTextNode(key ? nameOf(rows[i], i) : "")); const s = ico("back", 16); s.style.transform = "scaleX(-1)"; b.append(s); }
            b.disabled = !key; b.title = key ? (dir < 0 ? "Previous student" : "Next student") + " (" + (dir < 0 ? "←" : "→") + ")" : ""; b.setAttribute("aria-label", key ? (dir < 0 ? "Previous student: " : "Next student: ") + nameOf(rows[i], i) : "No more students"); return b; };
        const who = el("div", "spWho"), av = el("div", "spAv", S.anon ? "#" : String(r.nm).trim().charAt(0).toUpperCase()), wt = el("div");
        const h2 = el("h2", null, nm); h2.id = "spName"; dlg.setAttribute("aria-labelledby", "spName");
        const meta = [r.per + " period", d.title, r.done ? "Turned in" + (r.sub ? " " + api.fmtWhen(r.sub) : "") : "Not turned in yet"].join(" · ");
        wt.append(h2, el("p", null, meta));
        const flags = el("div", "spFlags");
        if (!r.done) flags.append(el("span", "spFlag warn", "Still working"));
        if (r.devices > 1) flags.append(el("span", "spFlag warn", r.devices + " Chromebooks"));
        if (r.cutN > 0) { const fl = el("span", "spFlag warn", r.cutN + (r.cutN === 1 ? " change" : " changes") + " after turn-in, not counted"); fl.title = "Answers saved after the student turned in the test (on any device) don't count. The score is what they turned in."; flags.append(fl); }
        if (r.ni < 0) flags.append(el("span", "spFlag", "Not on the roster"));
        if (flags.childNodes.length) wt.append(flags);
        who.append(av, wt);
        const g = r.withFix != null ? r.withFix : r.grade, sc = el("div", "spScore"), st = el("div", "spScT");
        st.append(el("strong", null, scoreLine(r)));
        if (r.bonus) st.append(el("small", null, "includes +" + r.bonus + " bonus"));
        if (r.withFix != null) st.append(el("small", null, "Test " + C.pct(r.grade) + " → " + C.pct(r.withFix) + " with corrections"));
        if (info.avg != null) st.append(el("small", null, "Class average " + C.pct(info.avg)));
        sc.append(st, ring(g));
        const x = btn("spClose", null, close); x.append(xIco()); x.title = "Close (Esc)"; x.setAttribute("aria-label", "Close");
        head.append(navBtn(prevK, -1), who, sc, navBtn(nextK, 1), x);
        panel.append(head);

        // ---------- the question strip ----------
        const strip = el("div", "spStrip"), chips = el("div", "spChips"); chips.setAttribute("aria-label", "Questions");
        parts.forEach((p, j) => { const s = qState(p), bx = C.isBonus(d.skills[j]);
            const c = btn("spChip " + s + (bx ? " bx" : "") + (j === k ? " on" : ""), "Q" + (j + 1) + " " + (bx && s === "ok" ? "+" + p.pts : MARK[s]), () => { if (!list.includes(j)) S.spF = "all"; S.spQ = j; render(); if (narrow) { const t = dlg.querySelector('[data-q="' + j + '"]'); if (t) t.scrollIntoView({ block: "start" }); } else focusSel(); });
            c.title = "Question " + (j + 1) + (bx ? " (bonus)" : "") + ": " + LABEL[s].toLowerCase() + " · " + p.pts + " of " + p.w; chips.append(c); });
        const seg = el("div", "spSeg"); seg.setAttribute("role", "tablist");
        [["all", "All"], ["miss", "Missed"], ["right", "Right"]].forEach(([v, t]) => { const n = filterQs(parts, v).length, b = btn(f === v ? "on" : "", t + " " + n, () => { S.spF = v; S.spQ = null; render(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(f === v)); b.disabled = !n && v !== "all"; seg.append(b); });
        strip.append(chips, seg); panel.append(strip);

        // ---------- the questions ----------
        const qView = (j) => question(d, r, j, shown[j], order, first);
        if (narrow) {
            const body = el("div", "spBody"); body.dataset.keep = "body";
            list.forEach((j) => body.append(qView(j)));
            panel.append(body);
        } else {
            const split = el("div", "spSplit"), rail = el("div", "spRail"); rail.dataset.keep = "rail"; rail.setAttribute("aria-label", "Questions");
            list.forEach((j) => { const p = parts[j], s = qState(p), sk = d.skills[j], it = C.itemAt(sk, shown[j]), bx = C.isBonus(sk);
                const b = btn("spRi " + s + (j === k ? " on" : ""), null, () => { S.spQ = j; render(); focusSel(); });
                b.setAttribute("aria-current", String(j === k));
                const t = el("span", "spRiT"); t.append(el("b", null, short(it ? it.q : sk.name)), el("small", null, [sk.std, bx ? "bonus" : ""].filter(Boolean).join(" · ")));
                b.append(el("span", "spQn", "Q" + (j + 1)), t, el("span", "spRiP", bx ? (p.pts ? "+" + p.pts : "+0") : p.pts + " / " + p.w));
                rail.append(b); });
            rail.append(el("p", "spHint", "↑ ↓ question · ← → student"));
            const det = el("div", "spDetail"); det.dataset.keep = "detail"; det.append(qView(k));
            const qn = el("div", "spQNav"), L = list, i = L.indexOf(k);
            const pq = btn("btn ghost sm", null, () => { S.spQ = L[i - 1]; render(); }), nq = btn("btn go sm", null, () => { S.spQ = L[i + 1]; render(); });
            pq.append(ico("back", 14), document.createTextNode(L[i - 1] != null ? "Q" + (L[i - 1] + 1) : "")); pq.disabled = L[i - 1] == null;
            nq.append(document.createTextNode(L[i + 1] != null ? "Q" + (L[i + 1] + 1) : "")); { const s2 = ico("back", 14); s2.style.transform = "scaleX(-1)"; nq.append(s2); } nq.disabled = L[i + 1] == null;
            if (L.length > 1) { qn.append(pq, nq); det.append(qn); }
            split.append(rail, det); panel.append(split);
        }

        // ---------- footer: corrections ----------
        const foot = el("footer", "spFoot"), fx = el("div", "spFix");
        const miss = (C.missedByStudent(d, [r])[r.key] || { q: [] }).q;
        const fixOn = !!(d.fixId || (d.opts && d.opts.fixAuto));
        if (!r.done) fx.append(el("span", null, "Corrections are made after the test is turned in."));
        else if (!miss.length) fx.append(el("b", null, r.grade >= 1 ? "100%: nothing to correct" : "Nothing to correct"));
        else { fx.append(el("b", null, fixOn ? "Corrections:" : "Missed:"), el("span", null, miss.map((q) => "Q" + (q + 1)).join(", ")));
            [...new Set(miss.map((q) => d.skills[q].std).filter(Boolean))].forEach((s) => { const c = el("span", "spStd", s); const tx = api.stdText(d, s); if (tx) c.title = s + ": " + tx; fx.append(c); }); }
        foot.append(fx, el("span", "spKeys", narrow ? "" : "← → next student · Esc close"));
        if (narrow) { const nv = el("div", "spMNav"); nv.append(navBtn(prevK, -1), navBtn(nextK, 1)); foot.append(nv); }
        panel.append(foot);

        dlg.replaceChildren(panel);
        if (same) dlg.querySelectorAll("[data-keep]").forEach((n) => { if (sv[n.dataset.keep]) n.scrollTop = sv[n.dataset.keep]; });
        if (hadFocus && !dlg.contains(document.activeElement)) { const c = dlg.querySelector(".spRi.on, .spClose"); if (c) c.focus({ preventScroll: true }); }   // new answers came in: keep the keys working
    }

    /** One question, big: what it asked, the choices (pick and answer marked) or the typed answer, and the tools. */
    function question(d, r, j, i, order, first) {
        const p = r.parts[j], s = qState(p), sk = d.skills[j], it = C.itemAt(sk, i), bx = C.isBonus(sk);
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
                ch.forEach((c, n) => { const isK = n === key, isP = n === pick, row = el("div", "spCh" + (isK ? " key" : "") + (isP ? " pick" : ""));
                    row.append(el("span", "spL", "ABCDEFGH"[n] || String(n + 1)), mathEl("span", "spChT", c));
                    if (isK && isP) row.append(el("span", "spTag k", "✓ " + first + "’s answer")); else if (isK) row.append(el("span", "spTag k", "Answer")); else if (isP) row.append(el("span", "spTag p", first + " picked"));
                    L.append(row); });
                if (p.y && pick < 0) L.append(typed(first, p.y, null));
                if (!p.y) L.append(el("p", "spNote", first + " left this blank."));
                body.append(L);
            } else body.append(typed(first, p.y, it.a));
            box.append(body);
        }
        const tools = el("div", "spTools");
        tools.append(api.pointsBox(d, r, j, p));
        if (it && p.y && !p.ok && !C.isFresh(i)) tools.append(btn("btn ghost sm", "Count it", () => api.countIt(d, j, p.i, p.y)));
        tools.append(el("span", "spSp"));
        const wb = api.workBtn(d, r, j, i, p); if (wb) { wb.textContent = ""; wb.append(ico("live", 15), document.createTextNode(" Watch work")); wb.className = "btn ghost sm"; tools.append(wb); } else tools.append(el("small", "spNoWork", "No work written"));
        box.append(tools);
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
            const ord = C.testOrder(d.skills.length, C.seedOf(d.code, r.per, r.ni >= 0 ? "#" + r.ni : String(r.nm || "").toLowerCase()), o.shuffle);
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

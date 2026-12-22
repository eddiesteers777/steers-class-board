/* ==========================================
   Anchor Board — STEM Evidence, Results tab (evidence.html, Dec 21, 2026): common wrong answers, and the same students
   before and after a reteach. Reads progress/index and only the games and assignments picked (progress/g_<id>, which
   Vault Raid and Assignments already save), plus the after-class logs between the two. Everything is a first try;
   test corrections are left out of the lists. The page never says a reteach happened: the teacher does.
   Writes nothing itself; Save hands counts to the page. Rules: js/evidenceCore.js.
========================================== */
import * as E from "./evidenceCore.js?v=3";
import { STANDARDS } from "../data/standards.js?v=68";

export function makeResults(X, scores) {
    const { store, PER, CLS, D, el, btn, chip, fmtDay } = X, det = new Map(), subs = new Set(); let games = null;
    const S = { per: "", id: "", keep: new Set(), rp: "", a: "", b: "", stds: [], did: 0, day: "", what: "" };
    const fire = () => subs.forEach((f) => f());
    store.watch("progress/index", (s) => { if (s.pending) return; games = ((s.exists && s.data && s.data.games) || []).filter((g) => g && g.id && !E.isCorrections(g)); fire(); }, () => { games = games || []; X.status("Could not load your results", "bad"); fire(); });
    const get = (id) => { if (!det.has(id)) { det.set(id, null); let un = null, done = false; const end = (v) => { if (done) return; done = true; det.set(id, v && v.qs && v.st ? v : false); if (un) setTimeout(un, 0); fire(); }; un = store.watch("progress/g_" + id, (s) => { if (!s.pending && !(s.fromCache && !s.exists)) end(s.exists ? s.data : null); }, () => end(null)); } return det.get(id); };
    const listFor = (per) => (games || []).filter((g) => g.period === per).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.title).localeCompare(String(b.title)));
    const roster = (per) => (D.rosters[per] || []).map(String), order = (per) => (STANDARDS[CLS[per]] || { standards: [] }).standards.map((x) => x.code);
    const ref = (d) => ({ id: d.id, asg: d.game === "Assignment" ? d.setId || "" : "", date: d.date || "" });
    function pick(k, label, opts, val, fn) { const l = el("label", "field"), x = el("select"); x.dataset.k = k; l.append(el("span", null, label), x); opts.forEach(([v, t]) => x.append(new Option(t, v))); x.value = val; x.onchange = () => fn(x.value); return l; }
    const optsOf = (list) => [["", games === null ? "Loading…" : list.length ? "Pick one" : "No saved results yet"]].concat(list.map((g) => [g.id, fmtDay(g.date) + " · " + g.title + ", " + g.n + (g.n === 1 ? " student" : " students")]));
    const perOpts = PER.map(([p]) => [p, p + " period"]);
    const saver = (make) => { const b = btn("btn go", "Save to my evidence", () => { X.put(X.today(), null, Object.assign({ at: Date.now(), src: "app" }, make())); b.disabled = true; b.textContent = "Saved to the log"; }); return b; };
    const pc = (v) => Math.round(v * 100) + "%";

    function wrong(host) {
        if (!CLS[S.per]) S.per = X.per(); const list = listFor(S.per), row = el("div", "evPick two"), id = list.some((g) => g.id === S.id) ? S.id : ""; host.replaceChildren(row);
        row.append(pick("wper", "Period", perOpts, S.per, (v) => { S.per = v; S.id = ""; fire(); }), pick("wid", "Assignment, test or game", optsOf(list), id, (v) => { S.id = v; S.keep = new Set(); S.fresh = 1; fire(); })); if (!id) return;
        const d = get(id); if (d === null) { host.append(el("p", "evNote", "Loading…")); return; } if (!d) { host.append(el("p", "evWarn", "Those answers aren't saved anymore. Pick another.")); return; }
        const P = E.patterns(d, roster(S.per), order(S.per)); if (S.fresh) { S.fresh = 0; P.missed.slice(0, 3).forEach((q) => S.keep.add(q.i)); }
        if (!P.n) { host.append(el("p", "evNote", "No student answers are saved for this one.")); return; }
        host.append(el("p", "evNote", P.n + (P.n === 1 ? " student" : " students") + ". First tries only, on the questions they answered. Lowest standard first."));
        const t = el("table", "evTable"), tr = (c, h) => { const r = el("tr"); c.forEach((x) => r.append(el(h ? "th" : "td", null, x))); t.append(r); }; tr(["Standard", "Right", "Answers", "Students"], 1); P.stds.forEach((s) => tr([s.std, pc(s.pct), s.right + " of " + s.n, String(s.kids)])); host.append(t);
        if (!P.missed.length) host.append(el("p", "evNote", "No question was missed by two or more students with a wrong answer saved."));
        else {
            host.append(el("h3", null, "Most missed")); P.missed.forEach((q) => {
                const c = el("div", "evMiss"), on = S.keep.has(q.i), top = el("div"); top.append(el("p", null, q.q), el("small", null, (q.std ? q.std + " · " : "") + "Missed by " + (q.n - q.right) + " of " + q.n + " · Answer: " + q.a)); const ul = el("ul"); q.wrong.forEach((w) => ul.append(el("li", null, E.given(w)))); top.append(ul);
                c.append(top, chip(on ? "In my evidence" : "Leave out", on, () => { if (on) S.keep.delete(q.i); else S.keep.add(q.i); fire(); }, "mq" + q.i)); host.append(c); });
        }
        const lines = () => E.patternLines(d, S.per, P, P.missed.filter((q) => S.keep.has(q.i))), r = el("div", "evRow");
        r.append(saver(() => ({ k: "wrong", p: S.per, topic: E.toBrackets(d.title), std: order(S.per).filter((c) => P.stds.some((s) => s.std === c)).join(", "), t: lines().join("\n"), sets: [ref(d)] })), X.copyBtn("Copy these sentences", () => lines().join("\n"))); host.append(r);
    }

    function again(host) {
        if (!CLS[S.rp]) S.rp = X.per(); const list = listFor(S.rp), has = (id) => (list.some((g) => g.id === id) ? id : ""), a = has(S.a), dateOf = (id) => (list.find((g) => g.id === id) || {}).date || "", later = list.filter((g) => a && g.id !== a && String(g.date) >= dateOf(a)), b = later.some((g) => g.id === S.b) ? S.b : "", row = el("div", "evPick"); host.replaceChildren(row);
        const set = (o) => { Object.assign(S, { did: 0, day: "", what: "", stds: [] }, o); fire(); };
        row.append(pick("rper", "Period", perOpts, S.rp, (v) => set({ rp: v, a: "", b: "" })), pick("ra", "Before the reteach", optsOf(list), a, (v) => set({ a: v, b: "" })), pick("rb", "After the reteach", a ? (later.length ? optsOf(later) : [["", "Nothing later is saved"]]) : [["", "Pick the first one"]], b, (v) => set({ b: v }))); if (!a || !b) return;
        const A = get(a), B = get(b); if (A === null || B === null) { host.append(el("p", "evNote", "Loading…")); return; } if (!A || !B) { host.append(el("p", "evWarn", "One of those isn't saved anymore. Pick another.")); return; }
        const R = E.afterReteach(A, B, roster(S.rp), order(S.rp), S.stds);
        if (!R.shared.length) { host.append(el("p", "evNote", "These two don't share a standard, so there's nothing to compare. Pick another pair.")); return; }
        host.append(el("p", "evAskL", "Which standards did you reteach?")); const cs = el("div", "evChips"); R.shared.forEach((c) => cs.append(chip(c, S.stds.includes(c), () => { S.stds = S.stds.includes(c) ? S.stds.filter((x) => x !== c) : S.stds.concat(c); fire(); }, "rs" + c))); host.append(cs);
        if (!R.n) { host.append(el("p", "evNote", "No student answered questions on that both times.")); return; }
        const nums = el("div", "evNums"); [[A, R.a, R.qa], [B, R.b, R.qb]].forEach(([d, v, q]) => { const n = el("div", "evNum"); n.append(el("p", null, fmtDay(d.date) + " · " + d.title), el("strong", null, E.pct1(v)), el("p", null, "The same " + R.n + (R.n === 1 ? " student" : " students") + ", " + q + " first tries on " + R.use.join(", "))); nums.append(n); }); host.append(nums);
        // the reteach itself: only the teacher can say it happened
        const box = el("div", "evTry reteach"); box.append(el("p", null, "Did you reteach this between them?"), chip("Yes, I retaught it", !!S.did, () => { S.did = S.did ? 0 : 1; fire(); }, "did")); host.append(box);
        const lines = () => E.reteachLines(S.rp, A, B, R, S.did ? { day: S.day, what: S.what } : null), say = el("p", "evSay"), again2 = () => { say.textContent = lines().join(" "); };
        if (S.did) {
            const f = el("div", "evAbout"), l1 = el("label", "evLab", "What day?"), i = el("input"), l2 = el("label", "evLab", "What did you reteach, and to whom?"), t = el("textarea"), w = X.nameWarn(); i.type = "date"; i.id = "rtDay"; l1.htmlFor = i.id; i.min = A.date; i.max = B.date; i.value = S.day; i.dataset.k = "rtday"; i.onchange = () => { S.day = i.value >= A.date && i.value <= B.date ? i.value : ""; if (!S.day) i.value = ""; again2(); };
            t.id = "rtWhat"; l2.htmlFor = t.id; t.rows = 1; t.value = S.what; t.dataset.k = "rtwhat"; t.placeholder = "Counts, not names"; t.oninput = () => { S.what = t.value; w.check(t.value); X.grow(t); again2(); }; w.check(t.value);
            const logs = notesBetween(S.rp, A.date, B.date); if (logs.length) { const c = el("div", "evChips"); logs.forEach((x) => c.append(chip(fmtDay(x.day) + ": " + x.t.slice(0, 60), S.what === x.t, () => { S.what = x.t; S.day = x.day; fire(); }, "rl" + x.day))); f.append(el("span", "evLab", "From your after-class log"), c); }
            f.append(l1, i, l2, t, w); host.append(f);
        }
        again2(); host.append(say); const r = el("div", "evRow");
        r.append(saver(() => { const all = lines(), mine = S.did ? all[2] : ""; return { k: "again", p: S.rp, topic: E.toBrackets(A.title) + " and " + E.toBrackets(B.title), std: R.use.join(", "), t: all.filter((x) => x !== mine).join("\n"), pre: mine ? [{ src: "me", t: mine }] : [], sets: [ref(A), ref(B)] }; }), X.copyBtn("Copy these sentences", () => lines().join(" "))); host.append(r);
    }
    /** What the after-class log says was retaught between two days (three weeks at most). */
    function notesBetween(per, from, to) {
        const out = []; for (let t = new Date(from + "T12:00:00"), n = 0; n < 22; n++, t.setDate(t.getDate() + 1)) { const d = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); if (d > to) break; if (t.getDay() % 6 === 0) continue;
            (X.day(d) || []).forEach((e) => { if (e.k !== "log" || e.p !== per) return; const f = e.f || {}, w = String(f.reteach || "").trim(); if (w && !/^nothing( today)?\.?$/i.test(w)) out.push({ day: d, t: [w, String(f.who || "").trim()].filter(Boolean).join(", ") }); }); }
        return out;
    }

    return { draw(root) {
        const card = (h, n) => { const c = el("section", "evCard"), b = el("div"); c.append(el("h2", null, h), el("p", "evNote", n), b); root.append(c); return b; };
        const h1 = card("Common wrong answers", "What students missed on the first try, and what they put instead."), h2 = card("Results after a reteach", "The same students on the same standards, first tries both times. Test corrections are not counted.");
        const paint = () => {
            const f = document.activeElement, k = f && root.contains(f) && f.dataset ? f.dataset.k : "", sel = f && f.tagName === "TEXTAREA" ? [f.selectionStart, f.selectionEnd] : null; wrong(h1); again(h2); root.querySelectorAll("textarea").forEach(X.grow);
            if (k) { const n = [...root.querySelectorAll("[data-k]")].find((x) => x.dataset.k === k); if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); if (sel && n.setSelectionRange) n.setSelectionRange(...sel); } }
        };
        S.fresh = S.fresh || (S.id && !S.keep.size ? 1 : 0); paint(); subs.add(paint); const off = scores.draw(root); let q = 0;
        const un = X.listen((what) => { clearTimeout(q); q = setTimeout(() => { if (root.isConnected && (what === "info" || (S.did && !/^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName || "")))) paint(); }, 60); });
        return () => { subs.delete(paint); un(); clearTimeout(q); off(); };
    } };
}

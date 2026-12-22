/* ==========================================
   Anchor Board — STEM Evidence, Scores tab and the day's saved scores (evidence.html, Dec 21, 2026).
   Reads data/index, gb/items (it can name a set the index lost), and only the sets it is asked for
   (data/i_<id>) with their assignment (asg/a_<id>, for first tries). Writes nothing itself: "Save to my evidence"
   hands the counts to the page. Rules: js/evidenceCore.js. No student name is shown or saved.
========================================== */
import * as E from "./evidenceCore.js?v=4";
import { STANDARDS } from "../data/standards.js?v=68";

export function makeScores(X) {
    const { store, PER, CLS, D, el, btn, fmtDay } = X, metas = new Map(), sets = new Map(), asg = new Map(), subs = new Set();
    const pick = { per: "", a: "", b: "", fix: 0 };
    const fire = () => subs.forEach((f) => f());
    const once = (path, fn) => { let done = false, un = null; const end = (v) => { if (done) return; done = true; fn(v); if (un) setTimeout(un, 0); }; un = store.watch(path, (s) => { if (!s.pending) end(s.exists ? s.data : null); }, () => end(null)); };
    const addMeta = (m) => { if (m && m.id && !metas.has(m.id)) metas.set(m.id, m); };
    store.watch("data/index", (s) => { if (s.pending) return; ((s.exists && s.data && s.data.imports) || []).forEach(addMeta); fire(); }, () => X.status("Could not load your scores", "bad"));
    once("gb/items", (d) => { ((d && d.list) || []).forEach((it) => { if (it && it.src && it.src.k === "data") Object.entries(it.src.ids || {}).forEach(([period, id]) => addMeta({ id, period, title: it.title, date: it.date })); }); fire(); });
    const getAsg = (id) => { if (!asg.has(id)) { asg.set(id, null); once("asg/a_" + id, (d) => { asg.set(id, d || false); fire(); }); } return asg.get(id); };
    const getSet = (id) => { if (!sets.has(id)) { sets.set(id, null); once("data/i_" + id, (d) => { sets.set(id, d && d.rows ? d : false); fire(); }); } return sets.get(id); };
    /** One saved set as scores: first tries unless fix is asked for. { wait } while loading, { gone } when it isn't saved anymore. */
    function side(id, per, fix) {
        const imp = getSet(id), roster = (D.rosters[per] || []).map(String); if (imp === null) return { wait: 1 }; if (!imp) return { gone: 1 };
        let map = E.scoresOf(imp, roster), fixed = 0, unsure = 0;
        if (imp.asg && imp.kind !== "practice") {
            const def = getAsg(imp.asg); if (def === null) return { wait: 1 };
            const F = E.firstTries(def, per, roster); fixed = F.fixed;
            if (!def || !F.map.size) unsure = 1; else if (fixed && !fix) map = F.map;
        }
        const order = (STANDARDS[CLS[per]] || { standards: [] }).standards.map((x) => x.code);
        return { map, fixed, unsure, meta: { title: imp.title, date: imp.date }, codes: E.codesOf(imp, order), ref: { id, asg: imp.asg || "", date: imp.date || "" } };
    }
    const listFor = (per) => [...metas.values()].filter((m) => m.period === per).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.title).localeCompare(String(b.title)));
    /** What the site saved for one period on one day, as counts: [{ src: "app", t, sets, codes }] */
    function onDay(per, day) {
        return listFor(per).filter((m) => String(m.date).slice(0, 10) === day).slice(0, 6).map((m) => {
            const x = side(m.id, per, 0); if (x.wait) return { wait: 1 }; if (x.gone || !x.map.size) return null;
            return { src: "app", t: E.oneLine(x), sets: [x.ref], codes: x.codes };
        }).filter(Boolean);
    }

    function draw(root) {
        const card = el("section", "evCard"); card.append(el("h2", null, "Compare two assessments"), el("p", "evNote", "Only students who took both are counted. First tries stay apart from scores after corrections.")); const host = el("div"); card.append(host); root.append(card);
        const paint = () => {
            const s = pick, had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : ""; if (!CLS[s.per]) s.per = X.per();
            const list = listFor(s.per), has = (id) => (list.some((m) => m.id === id) ? id : ""), set = (o) => { Object.assign(s, o); paint(); };
            const a = has(s.a) ? side(s.a, s.per, s.fix) : null, b = has(s.b) ? side(s.b, s.per, s.fix) : null, A = a && a.map ? a : null, B = b && b.map ? b : null;
            host.replaceChildren();
            const sel = (k, label, opts, val, fn) => { const l = el("label", "field"), x = el("select"); x.dataset.k = k; l.append(el("span", null, label), x); opts.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; x.append(o); }); x.value = val; x.onchange = () => fn(x.value); return l; };
            const opts = [["", list.length ? "Pick one" : "No saved scores yet"]].concat(list.map((m) => [m.id, fmtDay(m.date) + " · " + m.title])), row = el("div", "evPick");
            row.append(sel("per", "Period", PER.map(([p]) => [p, p + " period"]), s.per, (v) => set({ per: v, a: "", b: "" })), sel("a", "Earlier assessment", opts, has(s.a), (v) => set({ a: v })), sel("b", "Later assessment", opts, has(s.b), (v) => set({ b: v })));
            host.append(row);
            if ((a && a.wait) || (b && b.wait)) { host.append(el("p", "evNote", "Loading those scores…")); return; }
            if ((a && a.gone) || (b && b.gone)) host.append(el("p", "evWarn", "One of those score sets isn't saved anymore. Pick another."));
            const fixed = (A ? A.fixed : 0) + (B ? B.fixed : 0);
            if (fixed) {
                const w = el("div", "evTry"), t = el("div", "tabs"); t.setAttribute("role", "group"); t.setAttribute("aria-label", "Which score");
                w.append(el("p", null, "This test has corrections, and " + fixed + (fixed === 1 ? " grade" : " grades") + " went up from them. First try shows what students knew on the test."));
                [[0, "First try"], [1, "After corrections"]].forEach(([v, label]) => { const b2 = btn(null, label, () => set({ fix: v })); b2.dataset.k = "fix" + v; b2.setAttribute("aria-pressed", String((s.fix ? 1 : 0) === v)); t.append(b2); });
                w.append(t); host.append(w);
            }
            if ((A && A.unsure) || (B && B.unsure)) host.append(el("p", "evWarn", "The original test results could not be found, so these grades may include corrections. Check before you use them."));
            if (A || B) {
                const c = A && B ? E.compare(A.map, B.map) : null, nums = el("div", "evNums");
                [[A, c && c.a], [B, c && c.b]].forEach(([x, y]) => { if (!x) return; const g = y || E.bands([...x.map.values()]), n = el("div", "evNum"), ul = el("ul");
                    n.append(el("p", null, fmtDay(x.meta.date) + " · " + x.meta.title), el("strong", null, E.pct1(g.avg)), el("p", null, g.n + (g.n === 1 ? " student" : " students")));
                    [["80% or higher", g.hi], ["60% to 79%", g.mid], ["Below 60%", g.lo]].forEach(([t, v]) => { const li = el("li"); li.append(el("span", null, t), el("b", null, String(v))); ul.append(li); });
                    n.append(ul); nums.append(n); });
                const say = E.sentences({ per: s.per, A: A && A.map, B: B && B.map, metaA: A && A.meta, metaB: B && B.meta, codesA: A ? A.codes : [], codesB: B ? B.codes : [], fixedA: A ? A.fixed : 0, fixedB: B ? B.fixed : 0, useFix: !!s.fix })
                    .concat((A && A.unsure) || (B && B.unsure) ? ["The original test results were not found, so these grades may include corrections."] : []);
                host.append(nums, el("p", "evSay", say.join(" ")));
                const r = el("div", "evRow"), sv = btn("btn go", "Save to my evidence", () => {
                    const both = [A, B].filter(Boolean);
                    X.put(X.today(), null, { k: "score", at: Date.now(), p: s.per, src: "app", topic: both.map((x) => E.toBrackets(x.meta.title)).join(" and "), std: [...new Set(both.flatMap((x) => x.codes))].join(", "), t: say.join(" "), sets: both.map((x) => x.ref) });
                    sv.disabled = true; sv.textContent = "Saved to the log";
                });
                r.append(sv, X.copyBtn("Copy these sentences", () => say.join(" "))); host.append(r);
            }
            if (had) { const n = host.querySelector('[data-k="' + had + '"]'); if (n) n.focus({ preventScroll: true }); }
        };
        paint(); subs.add(paint); return () => subs.delete(paint);
    }
    return { draw, onDay, onChange: (f) => { subs.add(f); return () => subs.delete(f); } };
}

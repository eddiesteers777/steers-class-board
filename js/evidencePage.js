/* ==========================================
   Anchor Board — My Evidence (evidence.html, Dec 21, 2026). Eddie's certificate write-ups, one indicator at a time.
   Rules and boxes: js/evidenceCore.js.
   Reads: rosters/all, data/index, gb/items (it can name a set the index lost), and only the picked sets
   (data/i_<id>) and their assignment (asg/a_<id>, for first tries). Writes only evidence/n<indicator>: the
   teacher's own words, the picks and the rating. No student name is shown, saved or printed.
   Nothing is sent anywhere: Copy uses the clipboard and the PDF is the browser's own print.
   ?demo: made-up scores in this tab only, nothing is saved.
========================================== */
import * as E from "./evidenceCore.js?v=1";
import { STANDARDS } from "../data/standards.js?v=68";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const fmtDay = (d) => { const t = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
const remember = (v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-evidence-ind"); localStorage.setItem("anchorboard-evidence-ind", v); } catch { /* storage unavailable */ } return null; };

export async function mountEvidence() {
    const demo = new URLSearchParams(location.search).has("demo");
    if (!demo) await import("./caleraOnly.js?v=1");
    const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=63");
    const PER = demo ? [["1st", "8th"], ["2nd", "8th"]] : (await import("../data/weeks.js?v=64")).PERIODS, CLS = Object.fromEntries(PER);
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
    if (!await store.ready()) { location.replace("login.html"); return; }
    if (demo) await seed(store);
    $("who").textContent = demo ? "Sample scores, nothing is saved" : "For teachers";

    const D = { rosters: {}, metas: new Map(), sets: new Map(), asg: new Map(), docs: new Map() };
    let ind = E.INDICATORS.find((x) => x.id === remember()) || E.INDICATORS[0];
    const dirty = new Set(), timers = new Map();

    // ---------- saving: each indicator is its own document, saved a moment after the last change ----------
    async function flush(id) {
        clearTimeout(timers.get(id)); timers.delete(id); if (!dirty.has(id)) return;
        dirty.delete(id); if (!demo) status("Saving…");
        try { await store.save("evidence/n" + id, Object.assign(JSON.parse(JSON.stringify(D.docs.get(id))), { at: Date.now() })); if (!dirty.size) status(demo ? "Sample data" : "Saved", "ok"); }
        catch { dirty.add(id); status("Not saved. Check your wifi; it will try again.", "bad"); timers.set(id, setTimeout(() => flush(id), 8000)); }
    }
    const touch = () => { const id = ind.id; dirty.add(id); clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => flush(id), 1200)); };
    addEventListener("pagehide", () => [...dirty].forEach(flush));
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") [...dirty].forEach(flush); });

    // ---------- loading ----------
    const once = (path, fn) => { let done = false, un = null; const end = (v) => { if (done) return; done = true; fn(v); if (un) setTimeout(un, 0); }; un = store.watch(path, (s) => { if (!s.pending) end(s.exists ? s.data : null); }, () => end(null)); };
    const addMeta = (m) => { if (m && m.id && !D.metas.has(m.id)) D.metas.set(m.id, m); };
    store.watch("rosters/all", (s) => { if (s.pending) return; D.rosters = (s.exists && s.data && s.data.periods) || {}; scores(); }, () => {});
    store.watch("data/index", (s) => { if (s.pending) return; ((s.exists && s.data && s.data.imports) || []).forEach(addMeta); scores(); }, () => status("Could not load your scores", "bad"));
    once("gb/items", (d) => { ((d && d.list) || []).forEach((it) => { if (it && it.src && it.src.k === "data") Object.entries(it.src.ids || {}).forEach(([period, id]) => addMeta({ id, period, title: it.title, date: it.date })); }); scores(); });
    const getSet = (id) => { if (!id) return null; if (!D.sets.has(id)) { D.sets.set(id, null); once("data/i_" + id, (d) => { D.sets.set(id, d && d.rows ? d : false); if (d && d.asg && d.kind !== "practice") getAsg(d.asg); scores(); }); } return D.sets.get(id); };
    const getAsg = (id) => { if (!D.asg.has(id)) { D.asg.set(id, null); once("asg/a_" + id, (d) => { D.asg.set(id, d || false); scores(); }); } return D.asg.get(id); };
    E.INDICATORS.forEach((x) => store.watch("evidence/n" + x.id, (s) => {
        if (s.pending || (s.fromCache && !s.exists)) return;
        if (dirty.has(x.id)) return;   // this device has newer words; they are about to be saved
        const next = E.cleanDoc(s.exists ? s.data : null, x), cur = D.docs.get(x.id);
        if (cur && JSON.stringify(cur) === JSON.stringify(next)) return;
        D.docs.set(x.id, next); tabs(); if (x.id === ind.id) draw();
        status(demo ? "Sample data" : "Live", "ok");
    }, () => status("Could not load your write-up", "bad")));

    // ---------- the score comparison ----------
    let host = null;
    function model() {
        const doc = D.docs.get(ind.id); if (!doc) return null;
        const s = doc.s, per = CLS[s.per] ? s.per : (PER.some(([p]) => p === "2nd") ? "2nd" : PER[0][0]), roster = (D.rosters[per] || []).map(String);
        const list = [...D.metas.values()].filter((m) => m.period === per).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.title).localeCompare(String(b.title)));
        const cls = STANDARDS[CLS[per]] || { standards: [] }, order = cls.standards.map((x) => x.code);
        const side = (id) => {
            if (!id || !list.some((m) => m.id === id)) return null;
            const imp = getSet(id); if (imp === null) return { wait: 1 }; if (!imp) return { gone: 1 };
            let map = E.scoresOf(imp, roster), fixed = 0, unsure = 0;
            if (imp.asg && imp.kind !== "practice") {
                const def = getAsg(imp.asg); if (def === null) return { wait: 1 };
                const F = E.firstTries(def, per, roster); fixed = F.fixed;
                if (!def || !F.map.size) unsure = 1; else if (fixed && !s.fix) map = F.map;
            }
            return { map, fixed, unsure, meta: { title: imp.title, date: imp.date }, codes: E.codesOf(imp, order) };
        };
        const a = side(s.a), b = side(s.b), wait = (a && a.wait) || (b && b.wait), A = a && a.map ? a : null, B = b && b.map ? b : null;
        const say = wait ? [] : E.sentences({ per, A: A && A.map, B: B && B.map, metaA: A && A.meta, metaB: B && B.meta, codesA: A ? A.codes : [], codesB: B ? B.codes : [], fixedA: A ? A.fixed : 0, fixedB: B ? B.fixed : 0, useFix: !!s.fix });
        return { doc, per, list, A, B, wait, gone: (a && a.gone) || (b && b.gone), say };
    }
    function scores() {
        if (!host) return; const M = model(); if (!M) return;
        const { doc, A, B } = M, s = doc.s, had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : "";
        const set = (o) => { Object.assign(doc.s, { per: M.per }, o); touch(); scores(); };
        host.replaceChildren();
        const pick = (k, label, opts, val, fn) => { const l = el("label", "field"), x = el("select"); x.dataset.k = k; l.append(el("span", null, label), x); opts.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; x.append(o); }); x.value = val; x.onchange = () => fn(x.value); return l; };
        const opts = [["", M.list.length ? "Pick one" : "No saved scores yet"]].concat(M.list.map((m) => [m.id, fmtDay(m.date) + " · " + m.title])), has = (id) => (M.list.some((m) => m.id === id) ? id : "");
        const row = el("div", "evPick");
        row.append(pick("per", "Period", PER.map(([p]) => [p, p + " period"]), M.per, (v) => set({ per: v, a: "", b: "" })), pick("a", "Earlier assessment", opts, has(s.a), (v) => set({ a: v })), pick("b", "Later assessment", opts, has(s.b), (v) => set({ b: v })));
        host.append(row);
        if (M.wait) { host.append(el("p", "evNote", "Loading those scores…")); return; }
        if (M.gone) host.append(el("p", "evWarn", "One of those score sets isn't saved anymore. Pick another."));
        const fixed = (A ? A.fixed : 0) + (B ? B.fixed : 0);
        if (fixed) {
            const w = el("div", "evTry"), t = el("div", "tabs"); t.setAttribute("role", "group"); t.setAttribute("aria-label", "Which score");
            w.append(el("p", null, "This test has corrections, and " + fixed + (fixed === 1 ? " grade" : " grades") + " went up from them. First try shows what students knew on the test."));
            [[0, "First try"], [1, "After corrections"]].forEach(([v, label]) => { const b = btn(null, label, () => set({ fix: v })); b.dataset.k = "fix" + v; b.setAttribute("aria-pressed", String((s.fix ? 1 : 0) === v)); t.append(b); });
            w.append(t); host.append(w);
        }
        if ((A && A.unsure) || (B && B.unsure)) host.append(el("p", "evWarn", "The original test results could not be found, so these grades may include corrections. Check before you use them."));
        if (A || B) {
            const c = A && B ? E.compare(A.map, B.map) : null, nums = el("div", "evNums");
            [[A, c && c.a], [B, c && c.b]].forEach(([x, y]) => { if (!x) return; const g = y || E.bands([...x.map.values()]), n = el("div", "evNum"), ul = el("ul");
                n.append(el("p", null, fmtDay(x.meta.date) + " · " + x.meta.title), el("strong", null, E.pct1(g.avg)));
                [["80% or higher", g.hi], ["60% to 79%", g.mid], ["Below 60%", g.lo]].forEach(([t, v]) => { const li = el("li"); li.append(el("span", null, t), el("b", null, String(v))); ul.append(li); });
                n.append(ul); nums.append(n); });
            host.append(nums, el("p", "evSay", M.say.join(" ")));
            const r = el("div", "evRow"), l = el("label", "evOn"), i = el("input"); i.type = "checkbox"; i.dataset.k = "on"; i.checked = !!s.on; i.onchange = () => { doc.s.on = i.checked ? 1 : 0; touch(); }; l.append(i, "Put these numbers in the PDF");
            r.append(copyBtn("Copy these sentences", () => model().say.join(" ")), l); host.append(r);
        }
        if (had) { const n = host.querySelector('[data-k="' + had + '"]'); if (n) n.focus({ preventScroll: true }); }
    }

    // ---------- the boxes ----------
    function copyBtn(label, get) {
        const b = btn("btn ghost", label, async () => {
            const t = get().trim(); let ok = false;
            if (!t) { b.textContent = "Nothing to copy yet"; setTimeout(() => (b.textContent = label), 1600); return; }
            try { await navigator.clipboard.writeText(t); ok = true; } catch { const x = el("textarea"); x.value = t; x.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(x); x.select(); try { ok = document.execCommand("copy"); } catch { /* old browser */ } x.remove(); b.focus(); }
            b.textContent = ok ? "Copied" : "Could not copy"; setTimeout(() => (b.textContent = label), 1600);
        });
        return b;
    }
    const grow = (t) => { if (CSS.supports("field-sizing", "content")) return; t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; };
    function box(x, doc) {
        const w = el("div", "evBox"), id = "f_" + x.id, l = el("label", null, x.label), t = el("textarea"); l.htmlFor = id; t.id = id; t.value = doc.f[x.id]; w.append(l);
        if (x.hint) w.append(el("small", null, x.hint));
        if (x.ask) { const q = el("textarea", "evAsk"); q.rows = 1; q.value = doc.q[x.id]; q.placeholder = "Paste the question from the form"; q.setAttribute("aria-label", x.label + ", the question"); q.oninput = () => { doc.q[x.id] = q.value; grow(q); touch(); }; w.append(q); t.placeholder = "Your answer"; }
        const warn = el("div", "evWarn"), foot = el("div", "evFoot"), n = el("span"); warn.setAttribute("role", "status");
        const check = () => {
            const v = t.value, words = (v.trim().match(/\S+/g) || []).length, names = E.namesIn(v, D.rosters), par = x.p && E.hasParens(v);
            n.textContent = words + (words === 1 ? " word" : " words"); warn.replaceChildren(); warn.hidden = !names.length && !par;
            if (names.length) warn.append(el("span", null, "Check for a student name: " + names.join(", ") + "."));
            if (par) warn.append(el("span", null, "The portal text can't have parentheses."), btn("btn ghost", "Change to [ ]", () => { t.value = E.toBrackets(t.value); doc.f[x.id] = t.value; touch(); check(); }));
        };
        t.oninput = () => { doc.f[x.id] = t.value; grow(t); touch(); check(); tabs(); };
        foot.append(n, copyBtn("Copy", () => t.value)); w.append(t, warn, foot); check(); return w;
    }
    function rating(doc) {
        const c = el("section", "evCard"); c.append(el("h2", null, "My rating"), el("p", "evNote", "Paste each level's wording from the portal, then pick yours. Between two levels, take the lower one."));
        const list = el("div", "evRates");
        E.LEVELS.forEach((l, i) => { const r = el("div", "evRate"), t = el("textarea"), b = btn(null, l, () => { doc.rate = doc.rate === l ? "" : l; touch(); [...list.querySelectorAll("button")].forEach((x) => x.setAttribute("aria-pressed", String(x.textContent === doc.rate))); });
            b.setAttribute("aria-pressed", String(doc.rate === l)); t.rows = 1; t.value = doc.lv[i]; t.placeholder = "Paste the " + l + " wording"; t.setAttribute("aria-label", l + " wording"); t.oninput = () => { doc.lv[i] = t.value; grow(t); touch(); }; r.append(b, t); list.append(r); });
        c.append(list); return c;
    }
    function tabs() {
        const had = document.activeElement && document.activeElement.dataset.ind; $("inds").replaceChildren(...E.INDICATORS.map((x) => {
            const d = D.docs.get(x.id), all = E.fieldsOf(x), b = btn(null, null, () => { ind = x; remember(x.id); tabs(); draw(); });
            b.dataset.ind = x.id; b.setAttribute("aria-pressed", String(x === ind)); b.append(el("b", null, "Indicator " + x.id), el("small", null, x.title), el("small", null, d ? E.filled(d, all) + " of " + all.length + " boxes filled" : "Loading…")); return b;
        })); if (had) { const n = $("inds").querySelector('[data-ind="' + had + '"]'); if (n) n.focus({ preventScroll: true }); }
    }
    function draw() {
        const doc = D.docs.get(ind.id); if (!doc) return;
        const card = (h, note) => { const c = el("section", "evCard"); c.append(el("h2", null, h), el("p", "evNote", note)); return c; };
        const s = card("Scores to use", "Pick two assessments the class took. With two picked, only students who took both are counted."); host = el("div"); s.append(host);
        const f = card("Evidence form", "What the Collecting Evidence form asks for. This goes in the PDF you attach. On your phone, tap the keyboard's microphone to talk your answers in."); ind.form.forEach((x) => f.append(box(x, doc)));
        const p = card("Portal boxes", "Copy each one into the matching box in the portal."); ind.portal.forEach((x) => p.append(box(x, doc)));
        const o = card("Evidence PDF", "One file with your form answers and the numbers above. Pick Save as PDF in the print window, then attach it in the portal."), who = el("input"), wl = el("label", "evLab", "Name on the file"), r = el("div", "evRow"), msg = el("span", "evNote");
        who.type = "text"; who.id = "evWho"; wl.htmlFor = "evWho"; who.value = doc.who; who.placeholder = "Your name and school"; who.oninput = () => { doc.who = who.value; touch(); };
        r.style.marginTop = "12px"; msg.style.margin = "0"; msg.setAttribute("role", "status");
        r.append(btn("btn go", "Make the evidence PDF", () => {
            const left = ind.form.filter((x) => !doc.f[x.id].trim()), names = E.namesIn(ind.form.map((x) => doc.f[x.id]).join("\n"), D.rosters);
            if (left.length === ind.form.length) { msg.textContent = "Fill in the evidence form first."; return; }
            if (names.length && !confirmed(names)) { msg.textContent = "Check for a student name: " + names.join(", ") + ". Tap again to make the PDF anyway."; return; }
            msg.textContent = left.length ? left.length + (left.length === 1 ? " box is" : " boxes are") + " still empty and left out." : "";
            sheet(doc); const t = document.title; document.title = "Indicator " + ind.id + " Evidence - " + ind.title; addEventListener("afterprint", () => { document.title = t; }, { once: true }); print();
        }), msg); o.append(wl, who, r);
        $("out").replaceChildren(s, f, o, rating(doc), p); scores();
        document.querySelectorAll(".ev textarea").forEach(grow);
    }
    let okNames = ""; const confirmed = (names) => { const k = ind.id + names.join(); if (okNames === k) return true; okNames = k; return false; };

    // ---------- the printed file ----------
    function sheet(doc) {
        const M = model(), out = [el("h1", null, "Indicator " + ind.id + ": " + ind.title), el("p", "m", [doc.who, ind.where].filter((x) => x && x.trim()).join(" · "))];
        const say = doc.s.on ? M.say : [];
        ind.form.forEach((x) => { const v = doc.f[x.id].trim(); if (!v) return; out.push(el("h2", null, x.label)); if (x.ask && doc.q[x.id].trim()) out.push(el("p", "q", doc.q[x.id].trim())); out.push(el("p", null, v)); });
        if (say.length) {
            out.push(el("h2", null, "Class results"));
            if (M.A && M.B) { const c = E.compare(M.A.map, M.B.map), t = el("table"), tr = (cells, h) => { const r = el("tr"); cells.forEach((x) => r.append(el(h ? "th" : "td", null, x))); t.append(r); }; tr(["Assessment", "Average", "80% or higher", "60% to 79%", "Below 60%"], 1);
                [[M.A, c.a], [M.B, c.b]].forEach(([x, g]) => tr([x.meta.title + ", " + fmtDay(x.meta.date), E.pct1(g.avg), g.hi, g.mid, g.lo])); if (c.n) out.push(t); }
            say.forEach((x) => out.push(el("p", null, x)));
        }
        $("sheet").replaceChildren(...out);
    }
    tabs();
}

/* Made-up students and scores for ?demo. */
async function seed(store) {
    const N = ["Avery B.", "Jordan C.", "Riley D.", "Mason E.", "Harper F.", "Logan G.", "Quinn H.", "Parker J."], per = "2nd";
    const a = [0.4, 0.55, 0.3, 0.7, 0.62, 0.25, 0.5, 0.45], g = [0.6, 0.7, 0.5, 0.9, 0.8, 0.2, 0.7, 0.6];
    await store.save("rosters/all", { periods: { "1st": [], "2nd": N } });
    await store.save("data/i_v1", { id: "v1", title: "Vault Raid: Unit Review", date: "2026-12-10", source: "Vault Raid", period: per, items: ["All questions", "AL 8.13", "AL 8.4"], rows: N.map((s, i) => ({ s, v: [a[i], a[i], a[i]] })) });
    await store.save("data/i_t1", { id: "t1", title: "Test: Unit Test", date: "2026-12-11", source: "Assignment", kind: "test", asg: "t1", period: per, items: ["Grade", "8.13 (1)"], istd: ["", "8.13"], rows: N.map((s, i) => ({ s, v: [(1 + g[i]) / 2, 1] })) });
    await store.save("asg/a_t1", { id: "t1", type: "test", res: { rows: N.map((nm, ni) => ({ per, ni, nm, s: 1, g: g[ni], fx: (1 + g[ni]) / 2 })) } });
    await store.save("data/index", { imports: [{ id: "t1", period: per, title: "Test: Unit Test", date: "2026-12-11" }] });
    await store.save("gb/items", { list: [{ title: "Vault Raid: Unit Review", date: "2026-12-10", src: { k: "data", ids: { "2nd": "v1" } } }] });   // only the gradebook knows this one
}

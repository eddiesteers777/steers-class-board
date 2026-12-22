/* ==========================================
   Anchor Board — STEM Evidence, After class and Log (evidence.html, Dec 21, 2026).
   After class: one log per period per day, saved as it is typed. What the site already has shows first with its label;
   nothing goes into the log until the teacher taps it. A plan stays "Planned only" until the teacher says it happened.
   Log: one week at a time, with every entry's label. Editing a capture's topic or standard changes its taps too.
   Rules: js/captureCore.js.
========================================== */
import * as K from "./captureCore.js?v=3";

const addDays = (d, n) => { const t = new Date(d + "T12:00:00"); t.setDate(t.getDate() + n); return K.isoOf(t); };
const mondayOf = (d) => addDays(d, -((new Date(d + "T12:00:00").getDay() + 6) % 7));

/** The buttons that finish a detail skipped while teaching. */
function finishRow(X, day, e, after) {
    const m = K.missing(e); if (!m) return null;
    const { el, chip } = X, w = el("div", "evFix"), r = el("div", "evChips"); w.append(el("p", null, X.time(e.at) + ", " + K.lineOf(e) + ". " + m.ask));
    m.opts.forEach((o) => r.append(chip(o, false, () => { X.put(day, e.id, Object.assign({}, e, { [m.key]: m.many ? [o] : m.key === "ac" ? (o === "Yes" ? 1 : 0) : o })); after(); }))); w.append(r); return w;
}

export function makeAfter(X) {
    const { el, btn, chip, PER } = X, S = { per: "", day: "" }; let root = null, body = null, topicTouched = false;
    const get = () => (X.day(S.day) || []).find((e) => e.id === K.logId(S.per));
    const raw = () => (((X.D.days.get(S.day) || {}).ev || {})[K.logId(S.per)]);
    const draft = { topic: "", std: "" };
    function save(o) {   // o: { f, pre, topic, std }: only what changed
        const e = get() || { k: "log", at: Date.now(), p: S.per, src: "me", topic: draft.topic, std: draft.std, f: {}, pre: [] }, had = !!get();
        if (!had && !o.f && !o.pre) { Object.assign(draft, o); return; }   // the topic alone doesn't start a log
        X.put(S.day, K.logId(S.per), Object.assign({}, e, o, { f: Object.assign({}, e.f, o.f) }));
    }
    function found() {
        const list = X.day(S.day) || [], out = [], runs = list.filter((e) => e.k === "run" && e.p === S.per);
        runs.forEach((r) => { const n = list.filter((e) => e.run === r.id && e.k !== "run").length; out.push({ src: r.src, in: 1, t: (r.src === "obs" ? "Observer's capture at " : "Live capture at ") + X.time(r.at) + ", " + n + (n === 1 ? " tap" : " taps") + ". Already in your log." }); });
        list.filter((e) => e.k === "live" && e.p === S.per).forEach((e) => out.push({ src: "app", in: 1, t: "Live notes at " + X.time(e.at) + ", " + K.liveLines(e)[0].replace(/\.$/, "") + ". Already in your log." }));
        const sc = X.scores.onDay(S.per, S.day), wait = sc.some((x) => x.wait); sc.forEach((x) => { if (!x.wait) out.push({ src: x.src, t: x.t, sets: x.sets }); });
        X.plan(S.per, S.day).items.forEach((t) => out.push({ src: "plan", t })); return { out, wait };
    }
    function foundCard() {
        const c = el("section", "evCard"); c.append(el("h2", null, "What Anchor Board has")); const { out, wait } = found(), e = get(), pre = (e && e.pre) || [];
        if (!out.length) { c.append(el("p", "evNote", wait ? "Looking for that day's scores…" : "No scores, captures or plans saved for this period on this day. Just answer below.")); return c; }
        c.append(el("p", "evNote", "Add what belongs in this log. A plan counts only as a plan until you say it happened."));
        out.forEach((x) => {
            const at = pre.findIndex((p) => p.t === x.t), on = at >= 0, r = el("div", "evFound"), t = el("div"), set = (item) => { const next = pre.filter((p) => p.t !== x.t); if (item) next.push(item); save({ pre: next }); paint(); };
            t.append(X.badge(on ? pre[at].src : x.src), el("p", null, x.t)); r.append(t); if (x.in) { c.append(r); return; } const b = el("div", "evRow");
            if (x.src === "plan") { const did = on && pre[at].src === "me"; b.append(chip("It happened", did, () => set(did ? null : { src: "me", t: x.t, was: "plan" }), "pre" + x.t)); if (!did) b.append(chip("Keep as planned only", on, () => set(on ? null : { src: "plan", t: x.t }), "pln" + x.t)); }
            else b.append(chip(on ? "Added" : "Add", on, () => set(on ? null : { src: x.src, t: x.t, sets: x.sets || [] }), "pre" + x.t)); r.append(b); c.append(r);
        });
        return c;
    }
    function form() {
        const c = el("section", "evCard"); c.append(el("h2", null, "How did it go?"), el("p", "evNote", "Tap an answer, type, or use the keyboard's microphone. Use counts, not names. It saves as you go."));
        const g = el("div", "evForm");
        K.ASK.forEach((a) => {
            const w = el("div", "evAsk" + (a.half ? " half" : "")), l = el("label", "evLab", a.label), t = el("textarea"), r = el("div", "evChips"), warn = X.nameWarn(), id = "as_" + a.id, val = () => { const e = get(); return String((e && e.f && e.f[a.id]) || ""); };
            const chips = () => r.replaceChildren(...a.chips.map((x) => chip(x, K.hasChip(t.value, x), () => { t.value = K.toggleChip(t.value, x); up(); }, a.id + x)));
            const up = () => { save({ f: { [a.id]: t.value } }); warn.check(t.value); X.grow(t); chips(); };
            l.htmlFor = id; t.id = id; t.rows = 1; t.value = val(); t.dataset.k = id; t.oninput = up; chips(); warn.check(t.value); w.append(l, r, t, warn); g.append(w);
        });
        c.append(g); return c;
    }
    function details() {
        const l = (X.day(S.day) || []).filter((e) => e.p === S.per && K.missing(e)); if (!l.length) return null;
        const c = el("section", "evCard"); c.append(el("h2", null, l.length === 1 ? "One tap to finish" : l.length + " taps to finish"), el("p", "evNote", "Details you skipped while teaching.")); l.slice(0, 6).forEach((e) => c.append(finishRow(X, S.day, e, paint))); return c;
    }
    function paint() {
        if (!root) return; const f = document.activeElement, k = f && f.dataset ? f.dataset.k : ""; root.replaceChildren();
        const top = el("section", "evCard"), ps = el("div", "evPers"), dl = el("label", "field"), di = el("input"); top.append(el("h2", null, "Which class?"));
        const logs = X.day(S.day) || []; PER.forEach(([p]) => { const b = btn(null, null, () => { S.per = p; topicTouched = false; paint(); }); b.dataset.k = "ap" + p; b.append(el("b", null, p), el("small", null, K.hasLog(logs.find((e) => e.id === K.logId(p))) ? "Logged" : " ")); b.setAttribute("aria-pressed", String(p === S.per)); ps.append(b); });
        di.type = "date"; di.value = S.day; di.max = X.today(); di.dataset.k = "date"; di.onchange = () => { if (K.isDay(di.value) && di.value <= X.today()) { S.day = di.value; topicTouched = false; paint(); } }; dl.append(el("span", null, "Day"), di); top.append(ps, dl); root.append(top);
        if (X.day(S.day) === null) { root.append(el("div", "evSkel")); root.lastChild.append(el("i"), el("i")); return; }
        const e = get(); if (!e && !topicTouched) { const run = logs.find((x) => x.k === "run" && x.p === S.per), pl = X.plan(S.per, S.day); draft.topic = (run && run.topic) || pl.topic; draft.std = (run && run.std) || pl.stds.join(", "); }
        top.append(X.about(S.per, S.day, () => get() || draft, (o) => { topicTouched = true; save(o); }));
        body = el("div"); body.append(foundCard()); root.append(body, form()); const d = details(); if (d) root.append(d);
        const see = el("div", "evRow"); see.append(btn("btn ghost", "See it in the log", () => X.go("log", { day: S.day }))); root.append(see);
        root.querySelectorAll("textarea").forEach(X.grow); if (k) { const n = [...root.querySelectorAll("[data-k]")].find((x) => x.dataset.k === k); if (n) n.focus({ preventScroll: true }); }
    }
    return {
        draw(r, o) {
            root = r; S.per = o.per || S.per || X.lastPer || X.now() || PER[0][0]; S.day = o.day || S.day || X.today(); topicTouched = false; paint();
            let was = raw(); const typing = () => { const f = document.activeElement; return f && r.contains(f) && /^(TEXTAREA|INPUT|SELECT)$/.test(f.tagName); };
            const again = (what) => { if (what === "day" && raw() && was === raw()) return; was = raw(); if (typing()) { if (body && X.day(S.day) !== null) body.replaceChildren(foundCard()); } else paint(); };
            let q = 0; const soon = (what) => { clearTimeout(q); q = setTimeout(() => root && again(what), 60); };
            const a = X.listen(soon), b = X.scores.onChange(() => soon("info")); return () => { a(); b(); clearTimeout(q); root = null; };
        }
    };
}

export function makeLog(X) {
    const { el, btn, chip } = X, S = { mon: "", kind: "", src: "", open: new Set(), edit: "", gone: null, to: "" }; let root = null;
    const KINDS = [["", "Everything"], ["run", "Live capture"], ["log", "After class"], ["live", "Live notes"], ["results", "Results"]];
    function editor(day, e, extra) {
        const w = el("div", "evEdit"), v = { topic: e.topic, std: e.std, t: e.t || "" }; w.append(X.about(e.p, day, () => v, (o) => Object.assign(v, o)));
        if (e.k !== "run") { const l = el("label", "evLab", "Note"), t = el("textarea"), warn = X.nameWarn(); t.id = "ed" + e.id; l.htmlFor = t.id; t.value = v.t; t.rows = 1; t.oninput = () => { v.t = t.value; warn.check(t.value); X.grow(t); }; warn.check(t.value); if (e.src !== "app" && e.src !== "obs") w.append(l, t, warn); }
        const r = el("div", "evRow"); r.append(btn("btn", "Save", () => { const { t, ...ab } = v, more = e.k === "run" || e.src === "app" || e.src === "obs" ? ab : v; [e].concat(extra || []).forEach((x, i) => X.put(day, x.id, Object.assign({}, x, i ? ab : more))); S.edit = ""; paint(); }), btn("btn ghost", "Cancel", () => { S.edit = ""; paint(); })); w.append(r); return w;
    }
    const kill = (day, list) => { S.gone = { day, list: list.map((e) => Object.assign({}, e)) }; list.forEach((e) => X.put(day, e.id, K.removed(e))); paint(); };
    function item(day, e, kids) {
        const c = el("article", "evItem"), h = el("div", "evHead"), sub = [e.topic, e.std].filter(Boolean).join(" · "); h.append(el("b", null, e.p + " period, " + K.KIND[e.k].toLowerCase()), el("span", null, X.time(e.at) + ((e.k === "run" || e.k === "live") && e.end ? " to " + X.time(e.end) : "")), X.badge(e.src)); c.append(h, el("p", "evSub", (sub || "No topic or standard yet") + (e.src === "obs" && e.by ? " · Observer: " + e.by : "")));
        if (e.k === "run") {
            const lines = K.runLines(e, kids), ul = el("ul", "evSum"); lines.forEach((l) => ul.append(el("li", null, l.t))); kids.filter((x) => x.k === "note").forEach((x) => ul.append(el("li", null, "Note: " + x.t))); c.append(ul.children.length ? ul : el("p", "evNote", "Nothing was tapped."));
        } else if (e.k === "log") {
            const dl = el("dl", "evQA"); K.ASK.forEach((a) => { const v = String((e.f || {})[a.id] || "").trim(); if (v) dl.append(el("dt", null, a.label), el("dd", null, v)); }); c.append(dl);
            (e.pre || []).forEach((p) => { const r = el("div", "evFound flat"), t = el("div"); t.append(X.badge(p.src), el("p", null, p.t + (p.was === "plan" ? ", planned, and I confirmed it happened" : ""))); r.append(t); c.append(r); });
        } else {
            const l = e.k === "live" ? K.liveLines(e) : K.lineOf(e).split("\n"); if (l.length > 1) { const ul = el("ul", "evSum"); l.forEach((t) => ul.append(el("li", null, t))); c.append(ul); } else c.append(el("p", null, l[0]));
            (e.pre || []).forEach((p) => { const r = el("div", "evFound flat"), t = el("div"); t.append(X.badge(p.src), el("p", null, p.t)); r.append(t); c.append(r); });
        }
        const r = el("div", "evRow"), key = day + e.id;
        if (e.k === "log") r.append(btn("btn ghost", "Edit", () => X.go("after", { per: e.p, day })));
        else r.append(btn("btn ghost", "Edit", () => { S.edit = S.edit === key ? "" : key; paint(); }));
        r.append(btn("btn ghost", "Delete", () => kill(day, [e].concat(kids || []))));
        if (kids && kids.length) { const on = S.open.has(key); r.append(btn("btn ghost", on ? "Hide each tap" : "Show each tap, " + kids.length, () => { if (on) S.open.delete(key); else S.open.add(key); paint(); })); }
        const items = X.list.items();
        if (S.to) { const on = X.list.has(S.to, day, e.id), b = chip(on ? "Attached" : "Attach", on, () => { X.list.attach(S.to, day, e.id, !on); paint(); }, "at" + key); r.prepend(b); }
        else if (items.length) { const s = el("select"); s.setAttribute("aria-label", "Add to my checklist"); s.append(new Option("Add to my checklist", "")); items.forEach((x) => s.append(new Option((X.list.has(x.id, day, e.id) ? "✓ " : "") + x.t.slice(0, 70), x.id))); s.onchange = () => { if (s.value) X.list.attach(s.value, day, e.id, !X.list.has(s.value, day, e.id)); paint(); }; const w = el("span", "evChips"); w.append(s); r.append(w); }
        c.append(r); if (S.edit === key) c.append(editor(day, e, kids));
        if (kids && S.open.has(key)) { const ul = el("ul", "evTaps"); kids.forEach((x) => { const li = el("li"), k2 = day + x.id; li.append(el("span", null, X.time(x.at)), el("p", null, K.KIND[x.k] + ": " + K.lineOf(x)), btn("evChip", "Edit", () => { S.edit = S.edit === k2 ? "" : k2; paint(); }), btn("evChip", "Delete", () => kill(day, [x]))); const f = finishRow(X, day, x, paint); if (f) li.append(f); if (S.edit === k2) li.append(editor(day, x)); ul.append(li); }); c.append(ul); }
        return c;
    }
    function paint() {
        if (!root) return; root.replaceChildren(); const today = X.today(), bar = el("section", "evCard evLogBar"), nav = el("div", "evRow");
        const step = (n) => { S.mon = addDays(S.mon, n * 7); S.gone = null; paint(); }, prev = btn("btn ghost", "Earlier", () => step(-1)), next = btn("btn ghost", "Later", () => step(1)); next.disabled = addDays(S.mon, 7) > today;
        nav.append(prev, el("b", null, "Week of " + X.fmtDay(S.mon, { month: "long", day: "numeric" })), next); bar.append(nav);
        const f = el("div", "evChips"); KINDS.forEach(([k, l]) => f.append(chip(l, S.kind === k, () => { S.kind = k; paint(); }))); const s = el("select"); s.setAttribute("aria-label", "Label"); s.append(new Option("All labels", "")); Object.entries(K.SRC).forEach(([k, l]) => s.append(new Option(l, k))); s.value = S.src; s.onchange = () => { S.src = s.value; paint(); }; f.append(s); bar.append(f); root.append(bar);
        if (S.to) { const it = X.list.items().find((x) => x.id === S.to); if (!it) S.to = ""; else { const u = el("section", "evCard evTo"); u.setAttribute("role", "status"); u.append(el("h2", null, "Attach evidence to"), el("p", null, it.t), btn("btn go", "Done", () => X.go("list", { item: S.to }))); root.prepend(u); } }
        if (S.gone) { const g = S.gone, u = el("p", "evWarn"); u.setAttribute("role", "status"); u.append(el("span", null, "Deleted."), btn("btn ghost", "Put it back", () => { g.list.forEach((e) => X.put(g.day, e.id, e)); S.gone = null; paint(); })); root.append(u); }
        let n = 0, loading = false;
        for (let i = 6; i >= 0; i--) {
            const day = addDays(S.mon, i); if (day > today) continue; const all = X.day(day); if (all === null) { loading = true; continue; }
            const show = K.grouped(all).filter(({ e }) => (!S.kind || e.k === S.kind || (S.kind === "results" && ["score", "wrong", "again"].includes(e.k))) && (!S.src || e.src === S.src || (e.pre || []).some((p) => p.src === S.src))); if (!show.length) continue;
            const d = el("section", "evDay"); d.append(el("h2", null, X.fmtDay(day, { weekday: "long", month: "long", day: "numeric" }))); show.reverse().forEach(({ e, kids }) => { n++; d.append(item(day, e, kids)); }); root.append(d);
        }
        if (loading && !n) { const k = el("div", "evSkel"); k.append(el("i"), el("i")); root.append(k); }
        else if (!n) { const c = el("section", "evCard"), any = S.kind || S.src; c.append(el("h2", null, any ? "Nothing matches" : "Nothing saved this week"), el("p", "evNote", any ? "Try another filter or another week." : "Capture part of a class, or add an after-class log.")); c.append(any ? btn("btn go", "Show everything", () => { S.kind = ""; S.src = ""; paint(); }) : btn("btn go", "Start a capture", () => X.go("capture"))); root.append(c); }
        root.querySelectorAll("textarea").forEach(X.grow);
    }
    return { draw(r, o) { root = r; S.mon = mondayOf(o.day || X.today()); S.edit = ""; S.to = o.to || ""; S.gone = null; paint(); let q = 0; const off = X.listen(() => { if (S.edit) return; clearTimeout(q); q = setTimeout(() => { if (root && !S.edit) paint(); }, 60); }); return () => { off(); clearTimeout(q); root = null; }; } };
}

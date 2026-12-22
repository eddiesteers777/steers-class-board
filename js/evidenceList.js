/* ==========================================
   Anchor Board — STEM Evidence, the teacher's own checklist (evidence.html, Dec 21, 2026).
   The teacher types or pastes the requirements; the site ships with none. Each one can hold entries from the log.
   Saved in teacher/{uid}/evidence/list = { v: 1, items: { id: { t, at, n (order), done, note, refs: { "day|entry": 1 } } } },
   one item at a time. An entry is only pointed at, never copied, so an edit in the log shows here too.
========================================== */
import * as K from "./captureCore.js?v=3";

const DOC = "list", MAX = 200;
/** Pasted lines as requirements: blank lines and bullet marks go, the teacher's own numbers stay. */
export const linesOf = (text) => String(text || "").split(/\r?\n/).map((l) => l.replace(/^\s*[•●○◦▪*–—-]\s+/, "").trim().slice(0, 1000)).filter(Boolean);
/** The saved items in the teacher's order; removed ones are left out. */
export function itemsOf(ev) {
    return Object.entries(ev || {}).filter(([, x]) => x && !x.x && x.t).map(([id, x]) => ({ id, t: String(x.t), n: +x.n || 0, at: +x.at || 0, done: +x.done || 0, note: String(x.note || ""), refs: x.refs || {} })).sort((a, b) => a.n - b.n || a.at - b.at);
}
export const refsOf = (x) => Object.keys(x.refs || {}).filter((k) => x.refs[k]).map((k) => { const i = k.indexOf("|"); return { key: k, day: k.slice(0, i), id: k.slice(i + 1) }; }).filter((r) => K.isDay(r.day) && r.id).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));

export function makeList(X) {
    const { el, btn, chip } = X, S = { open: "", show: "", adding: 0, text: "", edit: "", gone: null }; let root = null;
    const load = () => X.day(DOC), items = () => { load(); return itemsOf((X.D.days.get(DOC) || {}).ev); };
    const save = (x, o) => { const { id, ...rest } = Object.assign({}, x, o); X.put(DOC, id, rest); };
    const has = (item, day, id) => { const x = items().find((i) => i.id === item); return !!(x && x.refs[day + "|" + id]); };
    function attach(item, day, id, on) { const x = items().find((i) => i.id === item); if (x) save(x, { refs: Object.assign({}, x.refs, { [day + "|" + id]: on ? 1 : 0 }) }); }

    function adder(first) {
        const c = el("section", "evCard"), l = el("label", "evLab", "One requirement per line"), t = el("textarea"), w = X.nameWarn(), b = btn("btn go", "", () => {
            const have = items(), base = have.length ? have[have.length - 1].n + 1 : 1, at = Date.now(), add = linesOf(S.text).slice(0, Math.max(0, MAX - have.length));
            add.forEach((x, i) => X.put(DOC, null, { t: x, at, n: base + i, done: 0, note: "", refs: {} })); S.text = ""; S.adding = 0; paint();
        });
        const up = () => { const n = linesOf(S.text).length; b.textContent = n ? "Add " + n + (n === 1 ? " item" : " items") : "Add to my checklist"; b.disabled = !n; };
        c.append(el("h2", null, first ? "Make your checklist" : "Add to your checklist"), el("p", "evNote", "Type or paste what you need to show. These are your words. Anchor Board doesn't add any."));
        t.id = "liNew"; l.htmlFor = t.id; t.rows = 4; t.value = S.text; t.dataset.k = "linew"; t.oninput = () => { S.text = t.value; w.check(t.value); X.grow(t); up(); }; up();
        const r = el("div", "evRow"); r.append(b); if (!first) r.append(btn("btn ghost", "Cancel", () => { S.adding = 0; paint(); })); c.append(l, t, w, r); return c;
    }
    function refRow(x, r) {
        const w = el("div", "evFound"), d = el("div"), list = X.day(r.day), g = list && K.grouped(list).find((y) => y.e.id === r.id); w.append(d);
        if (list === null) d.append(el("p", null, X.fmtDay(r.day) + ", loading…"));
        else if (!g) d.append(el("p", null, X.fmtDay(r.day) + ": this entry was deleted from the log."));
        else { const l = K.entryLines(g.e, g.kids); d.append(X.badge(g.e.src), el("p", null, X.fmtDay(r.day) + ", " + g.e.p + " period, " + K.KIND[g.e.k].toLowerCase() + (g.e.topic ? ", " + g.e.topic : "")), el("p", "evSub", (l[0] ? l[0].t : "Nothing was tapped.") + (l.length > 1 ? " And " + (l.length - 1) + " more." : ""))); }
        const b = btn("evChip", "Remove", () => { attach(x.id, r.day, r.id, false); }); b.setAttribute("aria-label", "Remove this evidence"); w.append(b); return w;
    }
    function item(x) {
        const c = el("article", "evItem evLi"), refs = refsOf(x), open = S.open === x.id, h = el("div", "evLiTop"), b = btn("evLiT", null, () => { S.open = open ? "" : x.id; S.edit = ""; paint(); });
        b.setAttribute("aria-expanded", String(open)); b.dataset.k = "li" + x.id; b.append(el("span", null, x.t), el("small", null, refs.length ? refs.length + (refs.length === 1 ? " piece of evidence" : " pieces of evidence") : "No evidence yet"));
        h.append(b, chip(x.done ? "Done ✓" : "Mark done", x.done, () => save(x, { done: x.done ? 0 : Date.now() }), "dn" + x.id)); c.append(h); if (!open) return c;
        refs.forEach((r) => c.append(refRow(x, r)));
        const r = el("div", "evRow"); r.append(btn("btn go", "Attach evidence", () => X.go("log", { to: x.id }))); if (refs.length) r.append(btn("btn ghost", "Export this one", () => X.go("share", { item: x.id })));
        r.append(btn("btn ghost", "Edit words", () => { S.edit = S.edit === x.id ? "" : x.id; paint(); }), btn("btn ghost", "Delete", () => { S.gone = x; S.open = ""; X.put(DOC, x.id, { t: "", note: "", refs: {}, n: x.n, at: x.at, x: 1 }); paint(); })); c.append(r);
        const field = (key, label, max) => { const l = el("label", "evLab", label), t = el("textarea"), w = X.nameWarn(); t.id = key + x.id; l.htmlFor = t.id; t.rows = 1; t.value = x[key]; t.dataset.k = key + x.id; t.oninput = () => { const now = items().find((i) => i.id === x.id), v = t.value.slice(0, max); w.check(v); X.grow(t); if (now && (key === "note" || v.trim())) save(now, { [key]: v }); }; w.check(t.value); const d = el("div", "evAbout"); d.append(l, t, w); return d; };
        if (S.edit === x.id) c.append(field("t", "Requirement", 1000)); c.append(field("note", "Notes to yourself, never exported", 2000)); return c;
    }
    const typing = () => { const f = document.activeElement; return f && root && root.contains(f) && /^(TEXTAREA|INPUT|SELECT)$/.test(f.tagName); };
    function paint() {
        if (!root) return; const f = document.activeElement, k = f && f.dataset ? f.dataset.k : ""; root.replaceChildren();
        if (load() === null) { const s = el("div", "evSkel"); s.append(el("i"), el("i")); root.append(s); return; }
        const all = items(); if (S.gone) { const g = S.gone, u = el("p", "evWarn"); u.setAttribute("role", "status"); u.append(el("span", null, "Deleted."), btn("btn ghost", "Put it back", () => { S.gone = null; save(g, {}); paint(); })); root.append(u); }
        if (!all.length) { root.append(adder(1)); root.querySelectorAll("textarea").forEach(X.grow); return; }
        const need = all.filter((x) => !refsOf(x).length && !x.done), done = all.filter((x) => x.done), c = el("section", "evCard"), r = el("div", "evChips"), some = all.filter((x) => refsOf(x).length).length;
        c.append(el("h2", null, done.length + " of " + all.length + " done"), el("p", "evNote", some + (some === 1 ? " has" : " have") + " evidence attached. Tap one to open it."));
        [["", "All"], ["need", "Needs evidence, " + need.length], ["open", "Not done, " + (all.length - done.length)]].forEach(([v, l]) => r.append(chip(l, S.show === v, () => { S.show = v; paint(); }, "ls" + v))); r.append(btn("evChip", "Add more", () => { S.adding = 1; paint(); const t = root.querySelector("#liNew"); if (t) t.focus(); })); c.append(r); root.append(c);
        if (S.adding) root.append(adder(0));
        const show = all.filter((x) => x.id === S.open || (S.show === "need" ? need.includes(x) : S.show === "open" ? !x.done : true)); show.forEach((x) => root.append(item(x)));
        if (!show.length) root.append(el("p", "evNote", S.show === "need" ? "Every item has evidence or is marked done." : "Everything is marked done."));
        root.querySelectorAll("textarea").forEach(X.grow); if (k) { const n = [...root.querySelectorAll("[data-k]")].find((x) => x.dataset.k === k); if (n) n.focus({ preventScroll: true }); }
    }
    return { items, has, attach, draw(r, o) { root = r; S.gone = null; S.edit = ""; if (o.item) S.open = o.item; paint(); let q = 0; const off = X.listen(() => { clearTimeout(q); q = setTimeout(() => { if (root && !typing()) paint(); }, 60); }); return () => { off(); clearTimeout(q); root = null; }; } };
}

/* ==========================================
   Anchor Board — STEM Evidence, Share tab (evidence.html, Dec 21, 2026): exports and observer links.
   Export: entries from the log or the checklist as counts, on the page first, then copied, printed or saved as Word.
   Observer: a link a colleague opens with no sign-in. Rules: js/exportCore.js, js/observeCore.js.
========================================== */
import * as K from "./captureCore.js?v=3";
import * as P from "./exportCore.js?v=1";
import * as O from "./observeCore.js?v=1";
import { refsOf } from "./evidenceList.js?v=1";
import qrcode from "./vendor/qrcode.js?v=1";

const NS = "http://www.w3.org/2000/svg";
function qrSvg(text) {
    const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(), s = n + 4, w = document.createElementNS(NS, "svg"), bg = document.createElementNS(NS, "rect"), p = document.createElementNS(NS, "path"); let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z";
    w.setAttribute("viewBox", "0 0 " + s + " " + s); w.setAttribute("role", "img"); w.setAttribute("aria-label", "QR code for the observer link"); w.setAttribute("shape-rendering", "crispEdges"); w.setAttribute("class", "evQr");
    bg.setAttribute("width", s); bg.setAttribute("height", s); bg.setAttribute("fill", "#fff"); p.setAttribute("fill", "#081B45"); p.setAttribute("d", d); w.append(bg, p); return w;
}
const addDays = (d, n) => { const t = new Date(d + "T12:00:00"); t.setDate(t.getDate() + n); return K.isoOf(t); };

export function makeShare(X) {
    const { el, btn, chip, PER } = X; let root = null;
    // ---------- export ----------
    const E = { what: "days", from: "", to: "", per: "", labels: ["app", "me", "obs"], keep: new Set(), all: null, bad: 0 };
    const field = (label, node) => { const l = el("label", "field"); l.append(el("span", null, label), node); return l; };
    const pick = (label, opts, val, fn, k) => { const s = el("select"); opts.forEach(([v, t]) => s.append(new Option(t, v))); s.value = val; s.dataset.k = k; s.onchange = () => fn(s.value); return field(label, s); };
    /** What this page has seen change since the folder was read. */
    const fold = () => { if (!E.all) return; const m = new Map(E.all); X.D.days.forEach((d, day) => { if (K.isDay(day) && !d.cached) m.set(day, K.entriesOf(d)); }); E.all = [...m].sort((a, b) => (a[0] < b[0] ? 1 : -1)); };
    async function loadAll() { E.all = null; E.bad = 0; try { E.all = await X.allDays(); fold(); } catch { E.bad = 1; } paintExport(); }
    function chosen() {
        const byDay = new Map(E.all), find = (r) => { const g = K.grouped(byDay.get(r.day) || []).find((x) => x.e.id === r.id); return g ? Object.assign({ day: r.day }, g) : null; }, ok = (x) => x && (!E.per || x.e.p === E.per);
        if (E.what === "days") return { title: "Classroom evidence, " + X.fmtDay(E.from, { month: "short", day: "numeric", year: "numeric" }) + " to " + X.fmtDay(E.to, { month: "short", day: "numeric", year: "numeric" }), groups: [{ h: "", list: E.all.filter(([d]) => d >= E.from && d <= E.to).reverse().flatMap(([day, l]) => K.grouped(l).map((g) => Object.assign({ day }, g))).filter(ok) }] };
        const items = X.list.items().filter((x) => E.what === "list" || x.id === E.what); return { title: "Classroom evidence", groups: items.map((x) => ({ h: x.t, list: refsOf(x).map(find).filter(ok) })) };
    }
    /** The export as a paper: what is on the page is what prints and what the Word file holds. */
    function paper(r) {
        const s = el("div", "evSheet"); s.append(el("h2", null, r.title), el("p", "evShN", P.countLine(r)));
        r.groups.forEach((g) => { if (g.h) s.append(el("h3", null, g.h)); g.list.forEach((x) => { s.append(el("p", "evShH", x.head), el("p", "evShA", x.about)); x.parts.forEach((p) => { s.append(el("p", "evShS", K.SRC[p.src] + (p.by ? ", " + p.by : ""))); const u = el("ul"); p.lines.forEach((l) => u.append(el("li", null, l))); s.append(u); }); }); }); return s;
    }
    let exHost = null;
    function paintExport() {
        if (!exHost || !root) return; const f = document.activeElement, k = f && exHost.contains(f) && f.dataset ? f.dataset.k : ""; exHost.replaceChildren(); const items = X.list.items(), set = (o) => { Object.assign(E, o); paintExport(); }, row = el("div", "evPick");
        if (E.what !== "days" && E.what !== "list" && !items.some((x) => x.id === E.what)) E.what = "days";
        row.append(pick("What", [["days", "Everything between two days"]].concat(items.length ? [["list", "My whole checklist"]] : [], items.map((x) => [x.id, x.t.slice(0, 70)])), E.what, (v) => set({ what: v }), "exwhat"), pick("Period", [["", "Every period"]].concat(PER.map(([p]) => [p, p + " period"])), E.per, (v) => set({ per: v }), "exper")); exHost.append(row);
        if (E.what === "days") { const d = el("div", "evRow evDates"); [["from", "From"], ["to", "To"]].forEach(([key, l]) => { const i = el("input"); i.type = "date"; i.value = E[key]; i.max = X.today(); i.dataset.k = "ex" + key; i.onchange = () => { if (!K.isDay(i.value)) return; E[key] = i.value; if (E.from > E.to) E[key === "from" ? "to" : "from"] = i.value; paintExport(); }; d.append(field(l, i)); }); exHost.append(d); }
        const lb = el("div", "evChips"); Object.entries(K.SRC).forEach(([s, l]) => lb.append(chip(l, E.labels.includes(s), () => set({ labels: E.labels.includes(s) ? E.labels.filter((x) => x !== s) : E.labels.concat(s) }), "exl" + s))); exHost.append(el("span", "evLab", "Include"), lb);
        if (E.bad) { exHost.append(el("p", "evWarn", "Could not load your evidence. Check your wifi."), btn("btn", "Try again", loadAll)); return; }
        if (!E.all || !X.D.got) { exHost.append(el("p", "evNote evGap", X.D.got ? "Loading your evidence…" : "Loading your rosters, so names can be checked…")); return; }
        const c = chosen(), r = P.buildExport(Object.assign(c, { labels: E.labels, rosters: X.D.rosters, keep: E.keep }));
        if (!Object.values(X.D.rosters).some((l) => l && l.length)) exHost.append(el("p", "evWarn", "There is no roster to check names against. Read every line before you send it."));
        if (r.words.length) {
            const w = el("div", "evTry evNames"), ch = el("div", "evChips"); w.append(el("p", null, (r.out ? r.out + (r.out === 1 ? " line is" : " lines are") + " left out because a word matches a student's first name." : "These words match a first name, and you said they are not students.") + " Tap a word only if it is not a student."));
            r.words.forEach(([t, n]) => ch.append(chip(E.keep.has(t) ? t + ", keeping it" : t + ", " + n + (n === 1 ? " line" : " lines"), E.keep.has(t), () => { if (E.keep.has(t)) E.keep.delete(t); else E.keep.add(t); paintExport(); }, "kw" + t))); w.append(ch); exHost.append(w);
        }
        if (!r.n) { exHost.append(el("p", "evNote evGap", E.what === "days" ? "Nothing to export for those choices. Try other days or labels." : "No evidence is attached yet, or your choices leave it out. Attach entries from the Checklist tab.")); return; }
        const sheet = paper(r), b = el("div", "evRow evGap"), word = btn("btn", "Save as Word", async () => { word.disabled = true; try { const W = await import("./wordDoc.js?v=5"); W.saveFile(await W.sheetToDocx(sheet, { title: r.title }), W.fileName(r.title)); word.textContent = "Saved"; } catch { word.textContent = "Could not make the file"; } setTimeout(() => { word.textContent = "Save as Word"; word.disabled = false; }, 1800); });
        b.append(X.copyBtn("Copy as text", () => P.plain(r)), word, btn("btn ghost", "Print or save as PDF", () => { document.body.classList.add("evPrint"); const done = () => { document.body.classList.remove("evPrint"); removeEventListener("afterprint", done); }; addEventListener("afterprint", done); print(); }));
        exHost.append(b, el("p", "evNote", "Read it before you send it. Only first names on your rosters can be caught, not nicknames or last names. No pictures or whiteboard work are included."), sheet);
        if (k) { const n = [...exHost.querySelectorAll("[data-k]")].find((x) => x.dataset.k === k); if (n) n.focus({ preventScroll: true }); }
    }

    // ---------- observer ----------
    const V = { per: "", day: "", busy: 0, err: "", qr: "", ask: "", got: new Map(), off: new Map(), said: "" }; let obHost = null;
    const links = () => { X.day("observe"); return Object.entries((X.D.days.get("observe") || {}).ev || {}).filter(([t, l]) => l && !l.x && O.okToken(t) && K.isDay(l.day)).map(([t, l]) => Object.assign({ t }, l)).sort((a, b) => b.at - a.at); };
    function watchLinks() { links().forEach((l) => { if (V.off.has(l.t)) return; V.off.set(l.t, X.open.watchAll("observe/" + l.t + "/o", (list) => { V.got.set(l.t, list); paintObs(); }, () => { V.got.set(l.t, []); paintObs(); })); }); }
    const fresh = (l) => { X.day(l.day); const have = (X.D.days.get(l.day) || {}).ev || {}, out = {}; (V.got.get(l.t) || []).forEach((o) => Object.assign(out, O.toAdd(O.fromObserver(o.id, o.data, { day: l.day, per: l.per }), have))); return out; };
    async function make() {
        V.busy = 1; V.err = ""; paintObs(); const t = O.newToken(), per = V.per, pl = X.plan(per, V.day), run = V.day === X.today() ? (X.day(V.day) || []).filter((e) => e.k === "log" && e.p === per).pop() : null;
        const doc = O.linkDoc({ owner: X.uid, day: V.day, per, cls: X.CLS[per], topic: (run && run.topic) || pl.topic, std: (run && run.std) || pl.stds.join(", "), chart: (X.D.chart.periods || {})[per] || null, count: (X.D.rosters[per] || []).length });
        try { await X.open.save("observe/" + t, doc); X.put("observe", t, { day: V.day, per, at: Date.now(), until: doc.until, n: doc.n }); V.qr = t; } catch { V.err = "Could not make the link. Check your wifi and try again."; }
        V.busy = 0; paintObs();
    }
    async function kill(l) {
        V.busy = 1; paintObs(); try { await X.open.many((V.got.get(l.t) || []).map((o) => ({ path: "observe/" + l.t + "/o/" + o.id, del: true })).concat({ path: "observe/" + l.t, del: true })); const un = V.off.get(l.t); if (un) un(); V.off.delete(l.t); V.got.delete(l.t); X.put("observe", l.t, { x: 1 }); V.err = ""; } catch { V.err = "Could not turn it off. Check your wifi and try again."; }
        V.busy = 0; V.ask = ""; paintObs();
    }
    function paintObs() {
        if (!obHost || !root) return; watchLinks(); const f = document.activeElement, k = f && obHost.contains(f) && f.dataset ? f.dataset.k : ""; obHost.replaceChildren(); if (!V.per) V.per = X.per(); if (!V.day) V.day = X.today();
        const ps = el("div", "evPers"); PER.forEach(([p]) => { const b = btn(null, null, () => { V.per = p; paintObs(); }); b.append(el("b", null, p)); b.dataset.k = "ob" + p; b.setAttribute("aria-pressed", String(V.per === p)); ps.append(b); });
        const i = el("input"), go = btn("btn go", V.busy ? "Working…" : "Make a link for " + V.per + " period", make), r = el("div", "evRow evDates"); i.type = "date"; i.value = V.day; i.min = X.today(); i.max = addDays(X.today(), 14); i.dataset.k = "obday"; i.onchange = () => { if (K.isDay(i.value) && i.value >= i.min && i.value <= i.max) V.day = i.value; paintObs(); }; go.disabled = !!V.busy || !X.D.got || !X.D.gotChart; go.dataset.k = "obgo"; r.append(field("Day", i), go); obHost.append(ps, r); if (V.err) obHost.append(el("p", "evWarn", V.err));
        links().forEach((l) => {
            const c = el("div", "evObs"), url = O.observeUrl(location.origin, l.t), over = Date.now() > l.until, got = V.got.get(l.t), add = fresh(l), n = Object.values(add).filter((e) => e.k !== "run").length, any = Object.keys(add).length, taps = (got || []).reduce((m, o) => m + Object.values(o.data.ev || {}).filter((e) => e && !e.x && e.k !== "run").length, 0), row = el("div", "evRow");
            c.append(el("h3", null, l.per + " period, " + X.fmtDay(l.day, { weekday: "long", month: "long", day: "numeric" })), el("p", "evSub", over ? "This link has ended." : "Works until midnight that day."));
            c.append(el("p", null, !got ? "Checking for taps…" : !got.length ? "Nobody has used it yet." : got.length + (got.length === 1 ? " observer, " : " observers, ") + taps + (taps === 1 ? " tap." : " taps.") + (any ? "" : " All of it is in your log.")));
            if (any) { const b = btn("btn go", n ? "Add " + n + (n === 1 ? " change to my log" : " taps to my log") : "Add to my log", () => { const names = Object.values(add).some((e) => e.t && P.nameWords(e.t, P.firstNames(X.D.rosters)).length); Object.entries(add).forEach(([id, e]) => X.put(l.day, id, e)); V.said = names ? "Added. A note may have a student's name in it. Check it in the log." : "Added to your log as Entered by observer."; paintObs(); }); b.disabled = !X.D.days.has(l.day); b.dataset.k = "oa" + l.t; row.append(b); }
            if (!over) row.append(X.copyBtn("Copy link", () => url), btn("btn ghost", V.qr === l.t ? "Hide QR code" : "Show QR code", () => { V.qr = V.qr === l.t ? "" : l.t; paintObs(); }));
            row.append(btn("btn ghost", over ? "Remove" : "Turn off link", () => { V.ask = V.ask === l.t ? "" : l.t; paintObs(); })); c.append(row);
            if (V.ask === l.t) { const w = el("div", "evWarn"); w.setAttribute("role", "alert"); w.append(el("span", null, (any ? "Some taps are not in your log yet, and they will be deleted. " : "") + "The link stops working for good. Anything already in your log stays."), Object.assign(btn("btn", "Yes, turn it off", () => kill(l)), { disabled: !got || !!V.busy }), btn("btn ghost", "Keep it", () => { V.ask = ""; paintObs(); })); c.append(w); }
            if (V.qr === l.t && !over) c.append(qrSvg(url)); obHost.append(c);
        });
        if (V.said) { const s = el("p", "evSaid", V.said); s.setAttribute("role", "status"); obHost.append(s); }
        if (k) { const n = [...obHost.querySelectorAll("[data-k]")].find((x) => x.dataset.k === k); if (n) n.focus({ preventScroll: true }); }
    }

    return { draw(r, o) {
        root = r; if (!E.to) { E.to = X.today(); E.from = addDays(E.to, -30); } if (o.item) E.what = o.item; V.said = "";
        const card = (h, n) => { const c = el("section", "evCard"), b = el("div"); c.append(el("h2", null, h), el("p", "evNote", n), b); root.append(c); return b; };
        const ex = () => { exHost = card("Export", "Counts from your log, labeled by where they came from. Anything with a student's name is left out."); }, ob = () => { obHost = card("Invite an observer", "A colleague taps what they see on their own phone. They get numbered seats, never names, scores or grades, and don't sign in."); };
        if (o.item) { ex(); ob(); } else { ob(); ex(); } exHost.parentElement.classList.add("evExport"); paintObs(); paintExport(); loadAll();
        let q = 0; const typing = () => { const f = document.activeElement; return f && root.contains(f) && /^(INPUT|SELECT)$/.test(f.tagName); }, off = X.listen((what) => { clearTimeout(q); q = setTimeout(() => { if (!root || typing()) return; paintObs(); if (what === "day") fold(); paintExport(); }, 250); });
        return () => { off(); clearTimeout(q); V.off.forEach((u) => u()); V.off.clear(); root = exHost = obHost = null; };
    } };
}

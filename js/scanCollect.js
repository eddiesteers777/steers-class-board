/* ==========================================
   Anchor Board — Collect scans (the Collect scans tab of Student Work, work.html).
   Students scan their own paper on a Chromebook (scan.html) with a 6-digit code; this tab opens the scan, shows who
   has turned in, and files the pages into Student Work as one ordinary assignment, already matched to the names the
   students picked (move a page there if someone picked the wrong name). Then the student copies are deleted.

   Shared with students (scan/{code}, see firestore.rules): the title, period, date and the period's name list.
     scan/{code}/p/<guest>     who they picked and how many pages (watched live here; small)
     scan/{code}/i/<guest>_1|2 the pages (read once, only to preview or file; never watched)
   Private: work/scans { list: [{ code, title, per, date, kind, status, at }] } so open scans survive a reload.
========================================== */
import qrcode from "./vendor/qrcode.js?v=1";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const errOf = (e) => (e && e.code) || (e && e.message) || "connection";
const joinUrl = (code) => location.origin + "/scan.html?c=" + code;

/**
 * ctx: { host, store, demo, period(), roster(per), periods: [[key, label]], todayIso(), fmtDate(iso), status(t, s),
 *        fileInto(meta) -> set, addPages(set, name, pages) , openSet(id, set) }
 */
export function mountScans(ctx) {
    const rooms = ctx.store.rooms;
    const S = { list: null, code: "", entries: new Map(), unsub: null, err: "", busy: "" };
    let listUnsub = null;

    function start() {
        if (listUnsub || ctx.demo || !rooms) return;
        listUnsub = ctx.store.watch("work/scans", (snap) => {
            if (snap.pending) return;
            S.list = ((snap.exists && snap.data && snap.data.list) || []).filter((x) => x && x.code);
            if (S.code && !S.list.some((x) => x.code === S.code)) leave();
            draw();
        }, () => { S.list = []; S.err = "Could not load your scans."; draw(); });
    }
    const saveList = () => ctx.store.save("work/scans", { list: S.list, at: Date.now() });
    const cur = () => (S.list || []).find((x) => x.code === S.code);

    function watchEntries(code) {
        if (S.unsub) S.unsub();
        S.entries = new Map();
        S.unsub = rooms.watchAll("scan/" + code + "/p", (docs) => {
            S.entries = new Map(docs.map((d) => [d.id, d.data])); if (S.code === code) draw();
        }, () => {});
    }
    function leave() { if (S.unsub) S.unsub(); S.unsub = null; S.code = ""; S.entries = new Map(); }

    async function newCode() {
        for (let i = 0; i < 12; i++) {
            const c = String(100000 + Math.floor(Math.random() * 900000));
            try { const x = await rooms.get("scan/" + c); if (!x) return c; } catch (e) { return c; }
        }
        return String(100000 + Math.floor(Math.random() * 900000));
    }

    /* ---------- drawing ---------- */
    function draw() {
        const host = ctx.host; host.replaceChildren();
        if (ctx.demo || !rooms) { const p = el("div", "wk-empty"); p.append(el("p", null, "Collect scans works when you are signed in. It is not part of the sample.")); host.append(p); return; }
        start();
        if (!S.list) { host.append(el("p", "wk-meta", "Loading…")); return; }
        if (S.err) { const p = el("p", "wk-meta sc-err", S.err); p.setAttribute("role", "alert"); host.append(p); }
        if (S.code && cur()) return drawOne(host, cur());
        drawList(host);
    }

    function drawList(host) {
        host.append(el("p", "wk-meta", "Students scan their own paper on a Chromebook, with a code, the same way they join Vault Raid. Front and back, one paper each. Nothing is filed until you tap File into Student Work."));
        const f = el("div", "meta"), per = ctx.period();
        const title = el("input"); title.type = "text"; title.id = "scTitle"; title.placeholder = "Example: Triangle Angle Sum exit ticket"; title.autocomplete = "off"; title.setAttribute("list", "titles");
        const date = el("input"); date.type = "date"; date.id = "scDate"; date.value = ctx.todayIso();
        const persel = el("select"); persel.id = "scPer"; ctx.periods.forEach(([k, label]) => { const o = el("option", null, k + " period, " + label); o.value = k; if (k === per) o.selected = true; persel.append(o); });
        const kind = el("select"); kind.id = "scKind"; [["graded", "To grade"], ["kept", "Keep on file, not graded"]].forEach(([v, t]) => { const o = el("option", null, t); o.value = v; kind.append(o); });
        const field = (lab, input, wide) => { const d = el("div", wide ? "wide" : null), l = el("label", null, lab); l.htmlFor = input.id; d.append(l, input); return d; };
        f.append(field("Assignment", title, true), field("Date on the papers", date), field("Period", persel), field("What it is", kind));
        // Sharper: on the 720p student Chromebooks each side is two pictures (top half, bottom half), about twice the detail.
        const two = el("label", "wk-check sc-two"), twoBox = el("input"); twoBox.type = "checkbox"; twoBox.id = "scTwo";
        two.append(twoBox, " Sharper: students take two pictures per side (top half, then bottom half). Use it for small writing; one picture is quicker.");
        const go = btn("btn go", S.busy === "open" ? "Opening…" : "Open a scan", async () => {
            const t = title.value.trim().slice(0, 80);
            if (!t) { note.textContent = "Name the assignment."; title.focus(); return; }
            const names = ctx.roster(persel.value);
            if (!names.length) { note.textContent = "No class list saved for " + persel.value + " period. Add it on the Rosters page first."; return; }
            S.busy = "open"; draw();
            try {
                const code = await newCode(), now = Date.now();
                await rooms.save("scan/" + code, { owner: rooms.uid(), kind: "scan", title: t, per: persel.value, date: date.value, names: { [persel.value]: names }, status: "open", halves: twoBox.checked, at: now });
                S.list = [{ code, title: t, per: persel.value, date: date.value, kind: kind.value, status: "open", halves: twoBox.checked, at: now }, ...(S.list || [])];
                await saveList();
                S.code = code; watchEntries(code); S.err = "";
            } catch (e) { S.err = "Couldn't open the scan (" + errOf(e) + ")."; }
            S.busy = ""; draw();
        });
        go.id = "scOpen"; go.disabled = S.busy === "open";
        const note = el("span", "count2"); note.setAttribute("role", "status");
        const row = el("div", "rowx"); row.append(go, note);
        host.append(f, two, row);

        const mine = S.list;
        if (mine.length) {
            host.append(el("h3", "sc-h", "Your scans"));
            const box = el("div", "wk-list");
            mine.forEach((x) => {
                const a = el("button", "wk-card sc-card"); a.type = "button";
                a.append(el("b", null, x.title), el("span", null, x.per + " period · " + ctx.fmtDate(x.date)), el("span", "sc-state " + x.status, (x.status === "open" ? "Open · code " + x.code : "Closed, not filed yet") + (x.halves ? " · Sharper" : "")));
                a.onclick = () => { S.code = x.code; watchEntries(x.code); draw(); };
                box.append(a);
            });
            host.append(box);
        }
    }

    /** The class list with who has turned in. Entries match a roster name by the name they tapped. */
    function rows(x) {
        const names = ctx.roster(x.per), by = new Map();
        S.entries.forEach((e, who) => { const k = e.nm || ""; if (!by.has(k)) by.set(k, []); by.get(k).push({ who, ...e }); });
        const out = names.map((nm) => ({ nm, ents: by.get(nm) || [] }));
        by.forEach((ents, nm) => { if (!names.includes(nm)) out.push({ nm: nm || "(no name)", ents, extra: true }); });
        return out;
    }

    function drawOne(host, x) {
        host.append(btn("wk-back", "← All scans", () => { leave(); draw(); }));
        const head = el("div", "sc-head"), left = el("div");
        left.append(el("h2", "wk-title", x.title), el("p", "wk-meta", x.per + " period · " + ctx.fmtDate(x.date) + " · " + (x.status === "open" ? "Open: students can scan" : "Closed: students can't scan")));
        head.append(left);
        if (x.status === "open") {
            const j = el("div", "sc-join"); j.append(el("small", null, "Students go to"), el("b", null, location.host + "/join"), el("span", "sc-code", x.code));
            const jb = el("div", "sc-joinbtns");
            jb.append(btn("btn ghost sm", "Show big", () => big(x)), btn("btn ghost sm", "Copy link", (e) => { try { navigator.clipboard.writeText(joinUrl(x.code)); e.target.textContent = "Copied"; } catch (er) { /* ok */ } }));
            j.append(jb); head.append(j);
        }
        host.append(head);

        const r = rows(x), inN = r.filter((y) => y.ents.some((e) => e.n > 0) && !y.extra).length, total = ctx.roster(x.per).length;
        const pages = [...S.entries.values()].reduce((s, e) => s + (e.n || 0), 0);
        host.append(el("p", "sc-count", inN + " of " + total + " turned in · " + pages + (pages === 1 ? " page" : " pages")));

        const list = el("div", "sc-list");
        r.forEach((y) => {
            const n = y.ents.reduce((s, e) => s + (e.n || 0), 0), row = el("div", "sc-row" + (n ? " in" : "") + (y.extra ? " extra" : ""));
            row.append(el("b", null, y.nm), el("span", null, n ? n + (n === 1 ? " page" : " pages") : "Not yet"));
            if (y.ents.length > 1) row.append(el("small", "sc-warn", "Picked by " + y.ents.length + " Chromebooks: check the pages"));
            if (y.extra) row.append(el("small", "sc-warn", "Not on the class list now"));
            if (n) row.append(btn("btn ghost sm", "Look", () => preview(y)));
            list.append(row);
        });
        host.append(list);

        const acts = el("div", "rowx");
        const file = btn("btn go", S.busy === "file" ? "Filing…" : "File into Student Work", () => fileIt(x));
        file.id = "scFile"; file.disabled = !!S.busy || !pages;
        acts.append(file);
        if (x.status === "open") {
            const tl = el("label", "wk-check sc-two"), tb = el("input"); tb.type = "checkbox"; tb.id = "scTwoNow"; tb.checked = !!x.halves;
            tb.onchange = () => setHalves(x, tb.checked);
            tl.append(tb, " Sharper: two pictures per side (students who start a picture after this get it)");
            host.insertBefore(tl, list);
        }
        if (x.status === "open") acts.append(btn("btn ghost", "Close the scan", () => setStatus(x, "closed")));
        else acts.append(btn("btn ghost", "Reopen", () => setStatus(x, "open")));
        acts.append(btn("btn ghost sc-del", "Delete without filing", () => remove(x)));
        const note = el("span", "count2", S.busy === "file" ? S.fileNote || "" : ""); note.id = "scNote"; note.setAttribute("role", "status");
        acts.append(note);
        host.append(acts);
        host.append(el("p", "wk-help", "File into Student Work closes the scan first, so nothing arrives after it is filed. Pages go to " + x.per + " period, " + ctx.fmtDate(x.date) + ", matched to the name each student tapped."));
    }

    async function setHalves(x, on) {
        try { await rooms.save("scan/" + x.code, { halves: on }, true); x.halves = on; await saveList(); }
        catch (e) { S.err = "Couldn't change it (" + errOf(e) + ")."; }
        draw();
    }
    async function setStatus(x, st) {
        // Dec 16 (student data safety): the name list is on the public doc only while the scan is open
        try { await rooms.save("scan/" + x.code, { status: st, names: { [x.per]: st === "open" ? ctx.roster(x.per) : [] } }, true); x.status = st; await saveList(); }
        catch (e) { S.err = "Couldn't change it (" + errOf(e) + ")."; }
        draw();
    }

    async function pagesOf(who, n) {
        const out = [];
        for (let k = 1; k <= Math.min(2, n); k++) {
            const d = await rooms.get("scan/" + S.code + "/i/" + who + "_" + k);
            if (d && d.img) out.push({ img: d.img, w: d.w, h: d.h, bytes: Math.round(d.img.length * 0.75), k });
        }
        return out;
    }

    async function preview(y) {
        const dlg = el("dialog", "wk-view sc-look"), headr = el("div", "wk-vhead");
        headr.append(el("b", null, y.nm), btn("btn ghost", "Close", () => dlg.close()));
        const body = el("div", "sc-lookbody"); body.append(el("p", "wk-meta", "Loading…"));
        dlg.append(headr, body); document.body.append(dlg); dlg.addEventListener("close", () => dlg.remove()); dlg.showModal();
        try {
            body.replaceChildren();
            for (const e of y.ents) for (const p of await pagesOf(e.who, e.n)) {
                const i = el("img"); i.src = p.img; i.alt = y.nm + (p.k === 1 ? ", front" : ", back"); body.append(i);
            }
            if (!body.children.length) body.append(el("p", "wk-meta", "No pages found."));
        } catch (e) { body.replaceChildren(el("p", "wk-meta", "Couldn't load the pages (" + errOf(e) + ").")); }
    }

    /** Close, then file student by student: copy their pages into Student Work, then delete their copies here.
        Stopping halfway keeps what was filed; filing again picks up the rest. */
    async function fileIt(x) {
        S.busy = "file"; S.err = ""; draw();
        const say = (t) => { S.fileNote = t; const n = document.getElementById("scNote"); if (n) n.textContent = t; };
        try {
            if (x.status === "open") { await rooms.save("scan/" + x.code, { status: "closed", names: { [x.per]: [] } }, true); x.status = "closed"; await saveList(); }
            const ents = [...(await currentEntries(x.code)).entries()].filter(([, e]) => e.n > 0);
            const set = await ctx.fileInto({ title: x.title, period: x.per, date: x.date, kind: x.kind || "graded" });
            let k = 0;
            for (const [who, e] of ents) {
                say("Filing " + (++k) + " of " + ents.length + "…");
                const pages = await pagesOf(who, e.n);
                if (pages.length) await ctx.addPages(set, e.nm || "", pages);
                await rooms.many([{ path: "scan/" + x.code + "/i/" + who + "_1", del: true }, { path: "scan/" + x.code + "/i/" + who + "_2", del: true }, { path: "scan/" + x.code + "/p/" + who, del: true }]);
            }
            await finish(x);
            S.busy = ""; ctx.status("Filed", "ok");
            ctx.openSet(set.id, set);
            return;
        } catch (e) { S.err = "Stopped (" + errOf(e) + "). What was filed is kept; tap File into Student Work again for the rest."; }
        S.busy = ""; draw();
    }
    async function currentEntries(code) {   // read fresh, so a page turned in a moment ago is not missed
        return new Promise((ok, no) => { const u = rooms.watchAll("scan/" + code + "/p", (docs) => { u(); ok(new Map(docs.map((d) => [d.id, d.data]))); }, no); });
    }
    /** Delete what is left of the scan and drop it from the list. */
    async function finish(x) {
        try { await rooms.clear("scan/" + x.code + "/i"); await rooms.clear("scan/" + x.code + "/p"); await rooms.del("scan/" + x.code); } catch (e) { /* already gone */ }
        S.list = (S.list || []).filter((y) => y.code !== x.code); await saveList(); leave();
    }
    async function remove(x) {
        const n = [...S.entries.values()].reduce((s, e) => s + (e.n || 0), 0);
        if (!confirm(n ? "Delete this scan and the " + n + (n === 1 ? " page" : " pages") + " students turned in? They are not filed and can't be brought back." : "Delete this scan?")) return;
        S.busy = "del"; draw();
        try { await finish(x); } catch (e) { S.err = "Couldn't delete (" + errOf(e) + ")."; }
        S.busy = ""; draw();
    }

    function big(x) {
        const dlg = el("dialog", "sc-big");
        const q = qrcode(0, "M"); q.addData(joinUrl(x.code)); q.make();
        const n = q.getModuleCount(), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 " + (n + 4) + " " + (n + 4)); svg.setAttribute("class", "sc-qr"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR code for scan " + x.code);
        let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z";
        const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", "100%"); bg.setAttribute("height", "100%"); bg.setAttribute("fill", "#fff");
        const path = document.createElementNS(NS, "path"); path.setAttribute("d", d); path.setAttribute("fill", "#081B45"); svg.append(bg, path);
        dlg.append(el("p", "sc-bigt", "Scan my paper: " + x.title), el("p", "sc-bigu", location.host + "/join"), el("p", "sc-bigc", x.code), svg, btn("btn", "Close", () => dlg.close()));
        document.body.append(dlg); dlg.addEventListener("close", () => dlg.remove()); dlg.showModal();
    }

    return { draw };
}

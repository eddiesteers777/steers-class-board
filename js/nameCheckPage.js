/* Class Data: find full names in older scores and change them to roster names, one record at a time, each approved by the
   teacher. The rules are in js/nameCheck.js. Reads data/, progress/ and games/results when the teacher taps Check; writes
   only the records the teacher approves, each in one go on the newest copy (rooms.tx), so a score saved meanwhile is kept.
   The names found are only on the screen: they are never sent or saved anywhere else. */
import { findFull, planFor, changer, mapNames, putBack, isFullName, knownNames, keyOf } from "./nameCheck.js?v=1";

/** store: boardStore (or localStore with ?demo). uid: the teacher. rosters(): the page's rosters. changed(id, doc): a Class Data set was rewritten. */
export function mountNameCheck({ box, note, store, uid, el, status, rosters, changed }) {
    const live = !!(store.rooms && store.rooms.tx), base = "teacher/" + uid + "/";
    const get = (path) => (live ? store.rooms.get(base + path) : new Promise((ok) => { let un = null, done = false; un = store.watch(path, (s) => { if (s.pending || done) return; done = true; setTimeout(() => un && un(), 0); ok(s.exists ? s.data : null); }); }));
    const tx = async (path, fn) => { if (live) return store.rooms.tx(base + path, fn); const next = fn(await get(path)); if (next) await store.save(path, next); return next; };
    const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
    const many = (n, one, more) => n + " " + (n === 1 ? one : more), day = (d) => { const t = new Date(d + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); };
    const picks = new Map(), done = new Map();   // done: record id -> { n, undo: [{ part, seen }], msg }
    let S = { state: "idle", found: [], looked: 0, bad: 0 }, busy = "";

    async function check() {
        if (busy) return; busy = "check"; S = { state: "looking", found: [], looked: 0, bad: 0 }; done.clear(); picks.clear(); draw();
        let bad = 0; const read = async (path) => { try { return await get(path); } catch (e) { bad++; return null; } };
        const [ix, px, results] = await Promise.all([read("data/index"), read("progress/index"), read("games/results")]);
        const pull = async (list, dir) => { const out = []; for (let i = 0; i < list.length; i += 20) out.push(...await Promise.all(list.slice(i, i + 20).map(async (m) => [m, await read(dir + m.id)]))); return out; };
        const sets = await pull(((ix && ix.imports) || []).filter((m) => m && m.id), "data/i_"), efforts = await pull(((px && px.games) || []).filter((m) => m && m.id), "progress/g_");
        S = { state: "done", found: findFull({ sets, efforts, results, rosters: rosters() }), looked: new Set([...sets.map(([m]) => m.id.replace(/^vr/, "")), ...efforts.map(([m]) => m.id), ...((results && results.list) || []).map((r) => r && r.id)]).size, bad };
        busy = ""; draw();
    }
    /** Write one record's parts. how(part, newest document) returns { doc, seen } or null to leave it. */
    async function write(g, how) {
        const out = [];
        for (const part of g.parts) { let got = null; const next = await tx(part.path, (d) => { got = d ? how(part, d) : null; return got && got.doc; }); if (next && got) { out.push({ part, seen: got.seen }); if (part.kind === "set") changed(part.id, next); } }
        return out;
    }
    async function approve(g, lines) {
        if (busy) return; busy = g.id; status("Saving…"); draw();
        const to = changer(lines), had = done.get(g.id), undo = (had && had.undo) || [];
        try {
            undo.push(...await write(g, (part, d) => { const r = mapNames(part.kind, d, part.id, to); return r.seen.some(([a, b]) => a !== b) ? r : null; }));
            // read it back: done only when no full name is left in any of its places
            const known = knownNames(rosters()); let left = 0;
            for (const part of g.parts) left += mapNames(part.kind, await get(part.path), part.id, (x) => x).seen.filter(([x]) => isFullName(x, known)).length;
            done.set(g.id, { n: lines.length, undo, left }); status("Saved", "ok");
        } catch (e) { done.set(g.id, { undo, err: (e && e.code) || "connection" }); status("Could not save", "bad"); }
        busy = ""; draw();
    }
    async function undoIt(g) {
        const D = done.get(g.id); if (busy || !D) return; busy = g.id; status("Saving…"); draw(); let kept = 0;
        try {
            for (const u of D.undo.slice().reverse()) { let miss = false; const next = await tx(u.part.path, (d) => { const back = d ? putBack(u.part.kind, d, u.part.id, u.seen) : null; miss = !back; return back; }); if (miss) kept++; else if (u.part.kind === "set") changed(u.part.id, next); }
            done.delete(g.id); if (kept) done.set(g.id, { undo: [], stuck: true }); status(kept ? "Not all put back" : "Put back", kept ? "bad" : "ok");
        } catch (e) { status("Could not undo", "bad"); D.err = (e && e.code) || "connection"; }
        busy = ""; draw();
    }

    function card(g) {
        const c = el("section", "ncCard"), D = done.get(g.id), roster = (rosters()[g.per] || []).map(String), head = el("div", "ncHead"), h = el("div");
        h.append(el("b", null, g.title || "Saved scores"), el("small", null, [g.per ? g.per + " period" : "", day(g.date), many(g.full.length, "full name", "full names")].filter(Boolean).join(" · "))); head.append(h); c.append(head);
        if (D && !D.err) {
            c.classList.add("ok"); if (D.stuck) { c.append(el("p", "ncErr", "These scores changed after you approved them, so not every name was put back. Check again to see what is there now.")); return c; }
            head.append(btn("bx", "Undo", () => undoIt(g))); head.lastChild.disabled = !!busy;
            c.append(el("p", "ncOk", D.left ? many(D.left, "full name is", "full names are") + " still in these scores. Check again." : "Done. " + many(D.n, "name", "names") + " changed, and no full names are left in these scores.")); return c;
        }
        const P = planFor(g, roster, picks), set = (old, v) => { const k = keyOf(g.per, old); if (v) picks.set(k, v); else picks.delete(k); draw(); };
        const sure = P.lines.filter((l) => l.to), ask = P.lines.filter((l) => !l.to);
        if (!roster.length) c.append(el("p", "sub", "There is no roster for this period now, so these are saved as first names only."));
        ask.forEach((l) => {
            const r = el("label", "fnRow"), sel = el("select"); r.append(el("span", null, l.why === "none" ? "“" + l.old + "” isn't on your " + g.per + " period roster now." : l.why === "two" ? "“" + l.old + "” and another name here both look like the same student." : "Which student is “" + l.old + "”?"), sel);
            const used = new Set(P.lines.filter((x) => x.to && x.why !== "off").map((x) => x.to));
            [["", "Pick the student"], ...roster.map((n) => ["=" + n, n + (used.has(n) ? " (already matched)" : ""), used.has(n)]), ["off", "Not in this class (keep the first name only)"]].forEach(([v, t, no]) => { const o = el("option", null, t); o.value = v; o.disabled = !!no; sel.append(o); });
            sel.onchange = () => { if (sel.value) set(l.old, sel.value === "off" ? { off: true } : { to: sel.value.slice(1) }); }; c.append(r);
        });
        if (ask.length > 1) c.append(btn("bx", "None of these " + ask.length + " are in this class", () => { ask.forEach((l) => picks.set(keyOf(g.per, l.old), { off: true })); draw(); }));
        if (sure.length) { const ul = el("ul", "ncList"); sure.forEach((l) => { const li = el("li"); li.append(el("span", null, l.old + " → "), el("b", null, l.to), document.createTextNode(l.why === "off" ? " (not in this class)" : "")); const b = btn("ncEdit", "Change", () => set(l.old, { ask: true })); b.setAttribute("aria-label", "Change the match for " + l.old); li.append(b); ul.append(li); }); c.append(ul); }
        if (D && D.err) c.append(el("p", "ncErr", "Not all of it saved (" + D.err + "). Try again; it is safe to."));
        const go = btn("btn go", busy === g.id ? "Saving…" : P.wait ? "Pick " + many(P.wait, "more name", "more names") + " first" : "Change " + (g.full.length === 1 ? "this name" : "these " + g.full.length + " names"), () => approve(g, P.lines)); go.disabled = !!busy || P.wait > 0; c.append(go);
        return c;
    }
    function draw() {
        box.replaceChildren();
        const go = btn(S.state === "idle" ? "btn go" : "btn ghost", S.state === "looking" ? "Checking…" : S.state === "idle" ? "Check for full names" : "Check again", check); go.disabled = !!busy; box.append(go);
        if (S.state !== "done") return;
        if (S.bad) box.append(el("p", "ncErr", many(S.bad, "record", "records") + " could not be read, so this check isn't complete. Check again."));
        if (!S.found.length) { if (!S.bad) box.append(el("p", "ncOk", "No full names found. Checked " + many(S.looked, "saved set or game", "saved sets and games") + ".")); return; }
        const left = S.found.filter((g) => { const D = done.get(g.id); return !D || D.err || D.left || D.stuck; }).length;
        box.append(el("p", "sub", left ? left + " of your " + many(S.looked, "saved set or game", "saved sets and games") + (left === 1 ? " still has" : " still have") + " full names. Look over the names, then approve each one." : "All done. Undo works until you leave this page or check again."));
        S.found.forEach((g) => box.append(card(g)));
    }
    /** The line at the top of the page, from the sets the page has already loaded (no extra reading). */
    function hint(docs) {
        const known = knownNames(rosters()), n = docs.filter((d) => d && !d.removed && (d.rows || []).some((r) => isFullName(r.s, known))).length;
        note.hidden = !n; if (!n) return; note.replaceChildren(el("span", null, many(n, "older set", "older sets") + " still " + (n === 1 ? "has" : "have") + " full names saved."), btn("bx", "Look at them", () => { box.closest("section").scrollIntoView({ behavior: "smooth", block: "start" }); if (S.state === "idle") check(); }));
    }
    draw();
    return { hint, check };
}

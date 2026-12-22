/* ==========================================
   Anchor Board — a student keeps their record when the class list changes (Dec 22; Eddie: "Yes" to "Two students in the
   same period with the same first name and last initial share one hub record").

   The site knows a student by period and short name ("Ava R."). So on Rosters, before a save:
     - a new student whose name would change a classmate's name, or match it, gets a name of their own first;
     - a name that changed, moved to another period, or was here before is asked about: same student, or a new one?
     - then the names are saved and each student's Student hub record goes with them (functions-hub/rosterMove.js).
   A save that only adds or takes off names with nothing to ask goes the way it always did: one save.

   planRoster, issuesOf, suggestName, questionsOf and movesOf are pure (tools/rosters/care.test.mjs). askRoster asks.
========================================== */
import { shortNames } from "./vaultCore.js?v=79";
import { kidKey, perKey, normName } from "./profileCore.js?v=4";

const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();
const firstOf = (s) => normName(s).split(" ")[0];
const idOf = (per, nm) => perKey(per) + "_" + kidKey(nm);
/** One period's lines with the short name each student has: [{ per, line, nm }]. */
export const rowsOf = (per, list) => { const lines = (list || []).filter((x) => typeof x === "string" && x.trim()).map(tidy), nms = shortNames(lines); return lines.map((line, i) => ({ per, line, nm: nms[i], i })); };

/**
 * What changed between the saved lists and the ones about to be saved.
 * -> { keep: [{ was, now }] the same line in the same period, gone: [row] lines taken off, added: [row] new lines,
 *      twins: [{ per, line, was: [rows], now: [rows] }] one name written twice before and fewer times now: nobody can tell which left }
 */
export function planRoster(before, after) {
    const keep = [], gone = [], added = [], twins = [];
    new Set(Object.keys(before || {}).concat(Object.keys(after || {}))).forEach((per) => {
        const a = rowsOf(per, (before || {})[per]), b = rowsOf(per, (after || {})[per]), by = new Map();
        a.forEach((r) => { if (!by.has(r.line)) by.set(r.line, []); by.get(r.line).push(r); });
        const now = new Map(); b.forEach((r) => { if (!now.has(r.line)) now.set(r.line, []); now.get(r.line).push(r); });
        by.forEach((was, line) => {
            const n = now.get(line) || [];
            if (was.length > 1 && n.length && n.length < was.length) { twins.push({ per, line, was, now: n }); return; }
            was.forEach((r, i) => (n[i] ? keep.push({ was: r, now: n[i] }) : gone.push(r)));
        });
        now.forEach((n, line) => { const c = (by.get(line) || []).length; if (!(twins.some((t) => t.per === per && t.line === line))) added.push(...n.slice(c)); });
        added.sort((x, y) => (x.per === y.per ? x.i - y.i : 0));
    });
    return { keep, gone, added, twins };
}

/** New lines that need a name of their own: [{ per, line, i, why: "same" | "change", other }]. "same": it matches a classmate's
    name. "change": with it on the list, a classmate who is already here would be called something else. */
export function issuesOf(before, after) {
    const plan = planRoster(before, after), out = [];
    new Set(plan.added.map((r) => r.per)).forEach((per) => {
        const all = rowsOf(per, after[per]), isNew = new Set(plan.added.filter((r) => r.per === per).map((r) => r.i));
        const inNow = all.filter((r) => !isNew.has(r.i)), lines = inNow.map((r) => ({ i: r.i, line: r.line, old: 1 }));
        all.filter((r) => isNew.has(r.i)).forEach((r) => {
            const bad = clash(lines, r.line);
            if (bad) out.push({ per, line: r.line, i: r.i, why: bad.why, other: bad.other }); else lines.push({ i: r.i, line: r.line, old: 0 });
        });
    });
    return out;
}
/** Would this line clash with the others? null, or { why, other: the classmate's short name }. */
function clash(lines, line) {
    const nms = shortNames(lines.map((x) => x.line)), nx = shortNames(lines.map((x) => x.line).concat([line])), mine = nx[nx.length - 1], k = kidKey(mine);
    const twin = lines.findIndex((x, i) => normName(x.line) === normName(line) || kidKey(nx[i]) === k);
    if (twin >= 0) return { why: "same", other: nms[twin] };
    const ch = lines.findIndex((x, i) => x.old && nx[i] !== nms[i]);
    return ch >= 0 ? { why: "change", other: nms[ch] } : k ? null : { why: "same", other: "" };
}
/** Is this name fine for that spot? null when it is, else { why, other }. */
export function tryName(before, after, issue, name) {
    const nm = tidy(name); if (nm.length < 2) return { why: "short", other: "" };
    const list = rowsOf(issue.per, after[issue.per]).map((r) => (r.i === issue.i ? nm : r.line)), next = Object.assign({}, after, { [issue.per]: list });
    return issuesOf(before, next).find((x) => x.per === issue.per && x.i === issue.i) || null;
}
/** A name that works, to start the box with: the first name alone, or the first name and a number. */
export function suggestName(before, after, issue) {
    const s = issue.line, first = s.includes(",") ? tidy(s.split(",")[1]).split(" ")[0] || tidy(s.split(",")[0]) : s.split(" ")[0];
    return [first, first + " 2", first + " 3", first + " 4", first + " 5"].find((n) => !tryName(before, after, issue, n)) || "";
}

/**
 * The questions to ask, once every name is its own. found: the server's tRosterCheck answer, { "per|nm": [candidates] }.
 * -> [{ id, per, nm, line, opts: [{ v, t, f }], pick }]   f: whose record it is (null = a new student); pick: "" when only the teacher knows
 */
export function questionsOf(before, after, found = {}) {
    const plan = planRoster(before, after), out = [], many = plan.added.length > 3, claimed = new Set();
    plan.twins.forEach((t) => t.now.forEach((r, n) => out.push({ id: "t|" + r.per + "|" + r.i, per: r.per, nm: r.nm, line: r.line, twin: 1, pick: "",
        opts: t.was.map((w) => ({ v: "g|" + w.per + "|" + w.nm, t: "Was " + w.nm, f: { per: w.per, nm: w.nm } })), n })));
    const alike = (a, b) => { const x = firstOf(a), y = firstOf(b); return x === y || (Math.min(x.length, y.length) >= 2 && (x.startsWith(y.slice(0, 3)) || y.startsWith(x.slice(0, 3)))); };
    plan.added.forEach((r) => {
        const here = plan.gone.filter((g) => g.per === r.per), away = plan.gone.filter((g) => g.per !== r.per && firstOf(g.line) === firstOf(r.line));
        const opts = here.filter((g) => !many || alike(g.line, r.line)).map((g) => ({ v: "g|" + g.per + "|" + g.nm, t: g.line === g.nm || normName(g.line) === normName(g.nm) ? g.nm + ", with a new name" : g.line + ", with a new name", f: { per: g.per, nm: g.nm }, like: alike(g.line, r.line) }))
            .concat(away.map((g) => ({ v: "g|" + g.per + "|" + g.nm, t: g.nm + ", moved from " + g.per + " period", f: { per: g.per, nm: g.nm }, like: g.line === r.line })));
        (found[r.per + "|" + r.nm] || []).forEach((c) => {
            if (opts.some((o) => o.f.per === c.per && kidKey(o.f.nm) === kidKey(c.nm) && !c.left)) return;
            opts.push({ v: c.left ? "l|" + c.left : "r|" + c.per + "|" + c.nm, t: c.nm + ", back in class (was in " + c.per + " period" + lastWords(c) + ")", f: c.left ? { left: c.left } : { per: c.per, nm: c.nm }, old: 1 });
        });
        if (!opts.length) return;
        // picked ahead only when it's plain: the same name gone from another period, or nobody left with a name like it
        const maybe = opts.some((o) => o.like || o.old), moved = opts.filter((o) => o.like && o.f.per !== r.per && !claimed.has(o.v));
        const pick = !maybe ? "new" : moved.length === 1 && opts.filter((o) => o.like || o.old).length === 1 ? moved[0].v : "";
        if (pick && pick !== "new") claimed.add(pick);
        out.push({ id: "a|" + r.per + "|" + r.i, per: r.per, nm: r.nm, line: r.line, pick, opts: [{ v: "new", t: "A new student", f: null }].concat(opts) });
    });
    return out;
}
const lastWords = (c) => { const d = +c.last ? new Date(+c.last) : null; return d && !isNaN(d) ? ", last here " + d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""; };

/** The answers as moves for the server: { moves, fresh }. picks: { question id: option v }. Both empty: nothing to move.
    A student who stayed but whose short name changes (a classmate left) moves without a question. */
export function movesOf(before, after, questions, picks, found = {}) {
    const plan = planRoster(before, after), moves = [], fresh = [], used = new Set(), byId = new Map(questions.map((q) => [q.id, q]));
    const add = (f, t) => { if (!f.left && f.per === t.per && f.nm === t.nm) return; moves.push({ f, t }); };
    plan.keep.forEach((k) => { used.add(idOf(k.was.per, k.was.nm)); if (k.was.nm !== k.now.nm) add({ per: k.was.per, nm: k.was.nm }, { per: k.now.per, nm: k.now.nm }); });
    const left = new Set(plan.gone.concat(plan.twins.flatMap((t) => t.was)).map((g) => idOf(g.per, g.nm)));
    plan.twins.forEach((t) => t.now.forEach((r) => { const q = byId.get("t|" + r.per + "|" + r.i), o = q && q.opts.find((x) => x.v === picks[q.id]); if (o) add(o.f, { per: r.per, nm: r.nm }); }));
    plan.added.forEach((r) => {
        const q = byId.get("a|" + r.per + "|" + r.i), o = q && q.opts.find((x) => x.v === picks[q.id]), t = { per: r.per, nm: r.nm };
        if (o && o.f) { add(o.f, t); return; }
        // a new student: start clean when an old record sits at this name (one that just left, or one the server found)
        if (left.has(idOf(r.per, r.nm)) || used.has(idOf(r.per, r.nm)) || (found[r.per + "|" + r.nm] || []).some((c) => c.here)) fresh.push(t);
    });
    return { moves, fresh };
}
/** Two answers that give one record to two students, or "" when all is well. */
export function doublePick(questions, picks) {
    const seen = new Map();
    for (const q of questions) { const v = picks[q.id]; if (!v || v === "new") continue; if (seen.has(v)) return q.id; seen.set(v, q.id); }
    return "";
}

/* ---------- the box ---------- */
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
/**
 * Ask what has to be asked before a save. o: { before, after, check(adds) -> the server's tRosterCheck list }.
 * Resolves { after, moves, fresh } or null (Go back). Opens nothing when there is nothing to ask.
 */
export async function askRoster({ before, after, check }) {
    let cur = Object.fromEntries(Object.entries(after).map(([p, l]) => [p, (l || []).map(tidy).filter(Boolean)]));
    const first = issuesOf(before, cur);
    if (first.length) { const fixed = await nameBox(before, cur, first); if (!fixed) return null; cur = fixed; }
    const plan = planRoster(before, cur), found = {}; let unchecked = false;
    if (plan.added.length && check) {
        try { ((await check(plan.added.map((r) => ({ per: r.per, nm: r.nm })))) || []).forEach((f) => { found[f.per + "|" + f.nm] = f.c || []; }); }
        catch (e) { unchecked = !/permission-denied/.test((e && e.code) || ""); }   // an account without the Student hub has no records to look for
        if (unchecked && !(await open(box("Couldn’t reach the Student hub", "It couldn’t check whether these new names were used before. If one was, that student would open the last one’s tokens and XP. Try again in a minute, or save now.", "Save anyway"), () => true))) return null;
    }
    const qs = questionsOf(before, cur, found); let picks = Object.fromEntries(qs.map((q) => [q.id, q.pick]));
    if (qs.length) { picks = await whoBox(qs, picks); if (!picks) return null; }
    return Object.assign({ after: cur }, movesOf(before, cur, qs, picks, found));
}

function box(title, sub, go) {
    const d = el("dialog", "rcBox"), h = el("h2", null, title), body = el("div", "rcList"), acts = el("div", "rcActs"), back = el("button", "btn ghost", "Go back"), ok = el("button", "btn go", go);
    h.id = "rcH"; d.setAttribute("aria-labelledby", "rcH"); back.type = ok.type = "button"; acts.append(back, ok); d.append(h, el("p", "sub", sub), body, acts); document.body.append(d);
    return { d, body, ok, back };
}
const open = (b, val) => new Promise((done) => {
    let out = null; b.ok.onclick = () => { const v = val(); if (v) { out = v; b.d.close(); } }; b.back.onclick = () => b.d.close();
    b.d.addEventListener("close", () => { b.d.remove(); done(out); }, { once: true }); b.d.showModal();
});
function nameBox(before, after, issues) {
    const cur = JSON.parse(JSON.stringify(after)), n = issues.length;
    const b = box(n === 1 ? "This name is already taken" : "These names are already taken", "Two students can’t share a name here. Give the new one a nickname, or a name nobody else in the class has.", "Use " + (n === 1 ? "this name" : "these names"));
    const rows = issues.map((x) => {
        const r = el("div", "rcRow"), id = "rc-" + perKey(x.per) + "-" + x.i, lab = el("label", null, x.line), inp = el("input"), note = el("p", "rcNote");
        lab.htmlFor = id; lab.append(el("small", null, x.per + " period, new")); inp.id = id; inp.type = "text"; inp.maxLength = 24; inp.autocomplete = "off"; inp.spellcheck = false; note.id = id + "-n"; note.setAttribute("role", "status"); inp.setAttribute("aria-describedby", note.id);
        cur[x.per][x.i] = suggestName(before, cur, x); inp.value = cur[x.per][x.i];
        inp.oninput = () => { cur[x.per][x.i] = tidy(inp.value); all(); }; r.append(lab, inp, note); b.body.append(r); return { x, r, inp, note };
    });
    function all() {
        let ok = true;
        rows.forEach(({ x, r, inp, note }) => {
            const bad = tryName(before, cur, x, inp.value), was = x.other || "a classmate";
            note.textContent = !bad ? "Students will see " + (rowsOf(x.per, cur[x.per]).find((q) => q.i === x.i) || {}).nm + ". " + was + " keeps the same name."
                : bad.why === "short" ? "Type a name for this student." : bad.why === "same" ? (bad.other || "A classmate") + " already has that name." : "That would change " + bad.other + "’s name too. Try a nickname.";
            r.dataset.bad = bad ? "1" : ""; if (bad) ok = false;
        });
        b.ok.disabled = !ok;
    }
    all(); return open(b, () => cur);
}
function whoBox(qs, picks0) {
    const picks = Object.assign({}, picks0), b = box("Who is this?", "Tokens, XP, codes and characters stay with the student. Say who each name is.", "Save rosters");
    const rows = qs.map((q) => {
        const r = el("div", "rcRow"), id = "rw-" + q.id.replace(/\W+/g, "-"), lab = el("label", null, q.nm), sel = el("select"), note = el("p", "rcNote");
        lab.htmlFor = id; lab.append(el("small", null, q.per + " period")); sel.id = id; note.setAttribute("role", "status");
        if (!q.pick) { const o = el("option", null, q.twin ? "Which one is still here?" : "Pick one"); o.value = ""; sel.append(o); }
        q.opts.forEach((o) => { const x = el("option", null, o.t); x.value = o.v; sel.append(x); });
        sel.value = q.pick; sel.onchange = () => { picks[q.id] = sel.value; all(); }; r.append(lab, sel, note); b.body.append(r); return { q, r, note };
    });
    function all() {
        const twice = doublePick(qs, picks); let ok = !twice;
        rows.forEach(({ q, r, note }) => {
            const o = q.opts.find((x) => x.v === picks[q.id]); if (!o) ok = false;
            note.textContent = q.id === twice ? "Another name already has that record." : !o ? "" : o.f ? "Keeps their tokens, XP, code and character." : q.opts.some((x) => x.old) ? "Starts fresh. The old record is put away, not deleted." : "Starts fresh.";
            r.dataset.bad = q.id === twice ? "1" : "";
        });
        b.ok.disabled = !ok;
    }
    all(); return open(b, () => picks);
}

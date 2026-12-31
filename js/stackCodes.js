/* ==========================================
   Anchor Board — sorting a scanned stack by its scan codes (Dec 11, 2026; QUEUE 198 step 2). No page here:
   js/workPage.js reads each page with js/paperRead.js readTag and hands the reads to these. Tested in Node
   (tools/work/stack.test.mjs).

   Papers printed since Dec 31 have the code on every page (js/paperTag.js FOOT), so each page goes to its own student
   whatever order the stack is in, and a page with no code that has work on it is asked about, not guessed. Papers
   printed before that have it on page 1 only: the pages after it belong to that copy until the next one, and a copy
   that comes out twice as long as everyone else's has its extra pages asked about.
   Blank backs are left out. A code that will not read and a spare copy (a name line, no name printed) are asked about.

   A copy: { pages: [page numbers], per, pid, run, name, spare, look, foot, first }   look: why the teacher must pick
     ("lead": before any code, "code": the code would not read, "unknown": a code from no saved print, "spare",
      "nocode": no code among pages that all have one, "extra": more pages than this paper has,
      "test": a paper test's page, which files from the test's own page)
========================================== */

/** Stack reads (one per page, in order) -> copies. reads[i]: readTag's result, with blank: true for a page with nothing on it. */
export function group(reads) {
    const out = [], last = {}, R = (reads || []).map((r) => r || { ok: false, why: "nomarks" });
    const keyOf = (r) => [r.run.c, r.per, r.paper.id, r.spare ? "" : r.name].join("|"), later = (r) => r.first === false;   // later: only the foot code, so not page 1
    const nextOk = (i) => { for (let k = i + 1; k < R.length; k++) if (!R[k].blank) return R[k]; return null; };
    let prev = null;   // the copy the last page went to, and that page's read
    R.forEach((r, i) => {
        if (r.blank) { if (!r.ok && prev && prev.copy && !prev.foot) prev.copy.end = i; return; }   // an older print: a blank back still counts toward how long a copy is
        if (r.ok) {
            const key = keyOf(r), sw = (r.run.sw || {})[r.paper.id], open = r.spare ? (prev && prev.key === key && !(prev.copy.of && prev.copy.pages.length >= prev.copy.of) ? prev.copy : null) : last[key];   // a full spare is done: the next spare page starts another
            // more of a copy already started: a later page, or page 1 of a copy whose back came through first
            if (open && later(r)) { open.pages.push(i); prev = { copy: open, key, foot: !!r.foot }; return; }
            if (open && !open.first) { open.pages.unshift(i); open.first = true; prev = { copy: open, key, foot: !!r.foot }; return; }
            const c = { pages: [i], per: r.per, pid: sw || r.paper.id, alt: !!sw, run: r.run.c, name: r.spare ? "" : r.name, spare: !!r.spare, look: r.spare ? "spare" : "", foot: !!r.foot, first: !later(r), of: +r.paper.n || 0 };
            out.push(c); last[key] = c; prev = { copy: c, key, foot: !!r.foot }; return;
        }
        if (r.why === "nomarks" && prev && prev.copy) {
            if (!prev.foot) { prev.copy.pages.push(i); return; }                   // an older print: page 1 only has the code
            const n = nextOk(i);
            if (n && n.ok && later(n) && keyOf(n) === prev.key) { prev.copy.pages.push(i); return; }   // between two pages of the same copy
        }
        const c = { pages: [i], per: "", pid: "", run: null, name: "", spare: false, look: r.why === "nomarks" ? (prev ? "nocode" : "lead") : r.why || "code" };
        out.push(c); prev = r.why === "nomarks" ? prev : { copy: c, key: "", foot: false };
    });
    return splitExtra(out);
}
/** Older prints (code on page 1 only): a page 1 that did not read leaves its pages on the copy before it. When a copy is
    at least twice as long as most of the class's, the pages past the usual are asked about. */
function splitExtra(copies) {
    const by = {}; copies.forEach((c) => { if (c.pid && !c.foot && !c.look) (by[c.run + "|" + c.pid + "|" + c.per] ||= []).push(c); });
    const usual = {}, long = (c) => Math.max(c.end || 0, c.pages[c.pages.length - 1]) - c.pages[0] + 1;   // in page sides, blank ones too
    Object.entries(by).forEach(([k, l]) => {
        if (l.length < 3) return;
        const n = {}; l.forEach((c) => { n[long(c)] = (n[long(c)] || 0) + 1; });
        const top = Object.entries(n).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
        if (top[1] > l.length / 2) usual[k] = +top[0];
    });
    return copies.flatMap((c) => {
        const u = c.pid && !c.foot && !c.look ? usual[c.run + "|" + c.pid + "|" + c.per] : 0;
        const more = u && long(c) >= 2 * u ? c.pages.filter((p) => p >= c.pages[0] + u) : [];
        if (!more.length) return [c];                               // a loose extra sheet stays; a whole second copy does not
        return [Object.assign({}, c, { pages: c.pages.filter((p) => !more.includes(p)) }), { pages: more, per: "", pid: "", run: null, name: "", spare: false, look: "extra" }];
    });
}
/** Pages that came in blank (left out of the filing). */
export const blanksOf = (reads) => (reads || []).filter((r) => r && r.blank).length;
/** Has the stack any codes at all? (Reading stops early when the first pages have none.) */
export const anyCoded = (reads) => (reads || []).some((r) => r && r.ok);

/** The runs a stack's copies came from, newest print first. */
export function runsIn(copies, runs) {
    const seen = new Set(copies.map((c) => c.run).filter((c) => c != null));
    return (runs || []).filter((r) => r && seen.has(r.c));
}

/** The title an assignment files under: the paper's file name without its day prefix and class tag. */
export function titleOf(p) {
    const f = String((p && p.file) || "").replace(/^\d+\s+\S+\s+-\s+/, "").replace(/\s*\((?:7th|8th)[^()]*\)\s*$/, "").trim();
    return f || String((p && p.label) || "Paper");
}

/**
 * The check table, per period: the students the run printed for (and anyone a picked copy names), each paper of
 * the stack's runs that has at least one page in the stack, and what came in.
 * Returns [{ per, papers: [{ run, id, label, title }], rows: [{ name, cells: [{ n: copies, pages }] }], missing, notIn: [labels] }].
 */
export function grid(copies, runs) {
    const R = runsIn(copies, runs), pers = [];
    R.forEach((r) => r.per.forEach((p) => { if (!pers.includes(p)) pers.push(p); }));
    copies.forEach((c) => { if (c.per && !pers.includes(c.per)) pers.push(c.per); });
    return pers.map((per) => {
        const mine = R.filter((r) => r.per.includes(per)), papers = [], notIn = [];
        mine.forEach((r) => r.pp.forEach((p) => {
            if (r.sw && r.sw[p.id]) return;   // a modified version counts as its regular paper (Dec 14)
            const got = copies.some((c) => c.run === r.c && c.pid === p.id && c.per === per);
            if (got) papers.push({ run: r.c, id: p.id, label: p.label, title: titleOf(p) }); else notIn.push(p.label);
        }));
        const names = [];
        mine.forEach((r) => (r.nm[per] || []).forEach((n) => { if (!names.includes(n)) names.push(n); }));
        copies.forEach((c) => { if (c.per === per && c.name && !names.includes(c.name)) names.push(c.name); });
        let missing = 0;
        const rows = names.map((name) => ({ name, cells: papers.map((p) => {
            const have = copies.filter((c) => c.per === per && c.run === p.run && c.pid === p.id && c.name === name);
            if (!have.length) missing++;
            // one copy with fewer pages than it was printed with (Dec 31: the print saves how many pages each paper has)
            // a page with no code that the teacher gave this student is a page of the paper, not a second copy
            const whole = have.filter((c) => c.look !== "nocode"), n = whole.length || (have.length ? 1 : 0), pages = have.reduce((a, c) => a + c.pages.length, 0), of = whole.length ? whole[0].of || 0 : 0;
            return { n, pages, short: n === 1 && of > pages ? of : 0 };
        }) }));
        return { per, papers, rows, missing, notIn: [...new Set(notIn)] };
    });
}

/** Copies the teacher still has to pick (no name, or no paper). */
export const toPick = (copies) => copies.filter((c) => !c.skip && (!c.name || !c.pid));

/** "+ previous": this copy's pages are one more page of the paper just before it in the pile (the copy that holds the nearest
    earlier page; a shuffled pile's copies are not in page order). Returns the new list. */
export function joinPrev(copies, i) {
    const me = copies[i]; if (!me || i < 0) return copies;
    let to = -1, at = -1;
    copies.forEach((c, k) => { if (k !== i) c.pages.forEach((p) => { if (p < me.pages[0] && p > at) { at = p; to = k; } }); });
    if (to < 0) return copies;
    return copies.map((c, k) => (k === to ? Object.assign({}, c, { pages: c.pages.concat(me.pages) }) : c)).filter((c, k) => k !== i);
}

/** The school day a paper is for (0 Monday to 4 Friday, from its "1 Monday - " file name), or -1 for a paper for the whole week. */
export const dayOf = (p) => { const m = /^([1-5]) /.exec(String((p && p.file) || "")); return m ? +m[1] - 1 : -1; };
/**
 * The date a coded paper files under, so a stack scanned the next week still lands in the week it was printed for.
 * monday: that week's Monday ("" when it can't be told: today). A day's paper files on its day; a paper for the week
 * files today when today is in that week, else on the week's last school day.
 */
export function fileDate({ monday, day, today, addDays, isSchoolDay }) {
    if (!monday) return today;
    if (day >= 0) return addDays(monday, day);
    const fri = addDays(monday, 4);
    if (today >= monday && today <= fri) return today;
    for (let i = 4; i >= 0; i--) if (isSchoolDay(addDays(monday, i))) return addDays(monday, i);
    return fri;
}

/**
 * What to file: one assignment per period and paper, each page with its student (s), a copy with no name going to
 * Not sorted (s ""), pages with no paper picked in one "Not sorted" assignment per period. Skipped copies are left out.
 * Returns [{ per, key, title, wk, day, pages: [{ page, s }] }] in stack order of first appearance.
 */
export function filePlan(copies, runs) {
    const byRun = {}; (runs || []).forEach((r) => { if (r) byRun[r.c] = r; });
    const fallback = (copies.find((c) => c.per) || {}).per || "";
    const sets = new Map();
    copies.forEach((c) => {
        if (c.skip) return;
        const per = c.per || fallback, r = c.run != null ? byRun[c.run] : null, p = r && c.pid ? r.pp.find((x) => x.id === c.pid) : null;
        const key = per + "|" + (p ? r.c + "|" + p.id : "none");
        if (!sets.has(key)) sets.set(key, { per, key, wk: p ? r.wk || "" : "", day: p ? dayOf(p) : -1, title: p ? titleOf(p) : "Not sorted (scan codes)", pages: [] });
        c.pages.forEach((page, k) => sets.get(key).pages.push({ page, s: c.name || "", first: k === 0 }));
    });
    return [...sets.values()];
}

/* ---------- to the Gradebook (step 3): one completion column per paper and period, 100 turned in or M ---------- */
/** The key that ties a column to this paper and period, so sending a later stack fills the same column. */
export const gbKey = (per, run, pid) => "scan:" + run + "|" + pid + "|" + per;
/**
 * The columns a stack makes, from grid(). Returns [{ key, per, run, pid, label, title, rows: { name: 100 | "m" } }].
 */
export function gradePlan(grids) {
    const out = [];
    grids.forEach((g) => g.papers.forEach((p, k) => {
        const rows = {};
        g.rows.forEach((r) => { rows[r.name] = r.cells[k].n ? 100 : "m"; });
        out.push({ key: gbKey(g.per, p.run, p.id), per: g.per, run: p.run, pid: p.id, label: p.label, title: p.title, rows });
    }));
    return out;
}
/**
 * Merge a column's new marks into its saved scores (gb/s_ sc). Scores only go up, and the teacher's own entries win:
 *   turned in -> 100, unless a score is already there that isn't Missing (a typed 8/10 or an Excused stays);
 *   Missing   -> M only where nothing is saved yet (a 100 from an earlier stack, or anything typed, stays).
 * Returns { sc, done, missing, kept } (counts for the note).
 */
export function mergeScores(old, col) {
    const sc = Object.assign({}, old || {}); let done = 0, missing = 0, kept = 0;
    Object.entries(col.rows).forEach(([name, v]) => {
        const k = col.per + "|" + name, cur = sc[k], empty = !cur || (cur.p == null && !cur.x);
        if (v === 100) {
            if (empty || (cur.x === "m" && cur.p == null)) { sc[k] = Object.assign({}, cur || {}, { p: 100, x: "" }); done++; } else kept++;
        } else if (empty) { sc[k] = Object.assign({}, cur || {}, { p: null, x: "m" }); missing++; } else kept++;
    });
    return { sc, done, missing, kept };
}

/* ---------- step 4: a stack with no codes, sorted by hand ----------
   The teacher marks where each student's papers start and which paper each page is. Names follow the roster from the
   last name picked (like Split and match names); the result is the same copies as a coded stack, so the same table,
   filing and Gradebook send follow. */
export const SAME = "+ previous", SKIP = "Not a paper";
const slug = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
/** A stand-in print run for a hand-sorted stack: its papers are the titles the teacher typed. */
export function handRun(per, date, titles, names) {
    const seen = new Set(), pp = [];
    (titles || []).map((t) => String(t || "").trim()).filter(Boolean).forEach((t, i) => { let id = slug(t) || "p" + i; while (seen.has(id)) id += "-" + i; seen.add(id); pp.push({ id, label: t, file: "" }); });
    return { c: "hand:" + date, per: [per], nm: { [per]: (names || []).slice() }, pp, hand: true };
}
/** Where students start, every n pages (the starting guess). */
export const everyN = (count, n) => { const s = []; for (let i = 0; i < count; i += Math.max(1, n | 0)) s.push(i); return s; };
/**
 * pages: how many pages; starts: page numbers where a new student begins (0 always does); names: { groupIndex: name };
 * picks: { page: paper id | SAME | SKIP }; roster: names in order; run: handRun().
 * guess: false (after a pasted sort list) leaves every page the list doesn't name unpicked.
 * Returns { groups: [{ start, pages: [..], name, guess, papers: [{ page, pick, guess }] }], copies }.
 */
export function handSort({ pages, starts, names = {}, picks = {}, roster = [], run, guess: auto = true }) {
    const st = [...new Set([0].concat(starts || []).filter((i) => i >= 0 && i < pages))].sort((a, b) => a - b);
    const groups = [];
    let last = -1;
    st.forEach((a, g) => {
        const b = g + 1 < st.length ? st[g + 1] : pages, list = []; for (let i = a; i < b; i++) list.push(i);
        let name = "", guess = false;
        if (Object.prototype.hasOwnProperty.call(names, g)) { name = names[g]; const k = roster.indexOf(name); if (k >= 0) last = k; }
        else if (last + 1 < roster.length) { last++; name = roster[last]; guess = true; }
        const P = run.pp, n = list.length;
        const papers = list.map((page, j) => {
            if (Object.prototype.hasOwnProperty.call(picks, page)) return { page, pick: picks[page], guess: false };
            if (!auto) return { page, pick: "", guess: false };   // after a pasted list: a page it doesn't name waits for a pick
            if (n === P.length) return { page, pick: P[j].id, guess: true };
            if (n === 2 * P.length) return { page, pick: j % 2 ? SAME : P[j >> 1].id, guess: true };   // front and back
            if (P.length === 1) return { page, pick: j ? SAME : P[0].id, guess: true };
            return { page, pick: "", guess: false };
        });
        groups.push({ start: a, pages: list, name, guess, papers });
    });
    const copies = [];
    groups.forEach((g) => {
        let open = null;
        g.papers.forEach((p) => {
            if (p.pick === SAME && open) { open.pages.push(p.page); return; }
            const c = { pages: [p.page], per: run.per[0], run: run.c, pid: "", name: g.name, spare: false, look: "" };
            if (p.pick === SKIP) c.skip = true;
            else if (p.pick && p.pick !== SAME) c.pid = p.pick;
            else c.look = "hand";
            copies.push(c); open = c.skip ? null : c;
        });
    });
    return { groups, copies };
}

/**
 * A sort list pasted in (written by Claude in Eddie's chat, or typed): one line per paper,
 *   "1-2; Ava R.; Study guide"       pages; student; paper      (pages: 5, 5-6 or 5,6)
 *   "55-56; skip"                      not a paper
 * Lines in any order; "#" starts a comment. A student is matched to the roster exactly, else by a first name only one
 * roster line has. A paper new to the list is added. Pages no line names stay unpicked.
 * Returns { titles, starts, namesAt, picks, filled, errors: [{ n, text, why }] } for the hand sort.
 */
export function parseSortList(text, roster, titles, pages) {
    const T = (titles || []).map((t) => String(t || "").trim()).filter(Boolean), errors = [], rows = [];
    const first = (s) => String(s).trim().split(/\s+/)[0].toLowerCase();
    const who = (s) => {
        const t = String(s || "").trim(); if (!t) return null;
        const ex = roster.find((r) => r.toLowerCase() === t.toLowerCase()); if (ex) return ex;
        const same = roster.filter((r) => first(r) === first(t));
        return same.length === 1 ? same[0] : same.length > 1 ? { many: same } : null;
    };
    String(text || "").split(/\r?\n/).forEach((line, k) => {
        const raw = line.replace(/#.*$/, "").trim(); if (!raw) return;
        const parts = raw.split(/\s*[;|\t]\s*/).map((x) => x.trim());
        const pg = [];
        String(parts[0] || "").split(/\s*,\s*/).forEach((x) => { const m = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(x); if (m) { const a = +m[1], b = m[2] ? +m[2] : a; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) pg.push(i - 1); } });
        if (!pg.length || pg.some((i) => i < 0 || i >= pages)) { errors.push({ n: k + 1, text: line, why: "pages" }); return; }
        if (/^(skip|not a paper)$/i.test(parts[1] || "")) { rows.push({ pg, skip: true }); return; }
        const w = who(parts[1]), paper = String(parts[2] || "").trim();
        if (!w || w.many) { errors.push({ n: k + 1, text: line, why: w && w.many ? "two on the roster: " + w.many.join(", ") : "no roster match" }); return; }
        if (!paper) { errors.push({ n: k + 1, text: line, why: "no paper" }); return; }
        let title = T.find((t) => t.toLowerCase() === paper.toLowerCase());
        if (!title) { title = paper; T.push(paper); }
        rows.push({ pg, name: w, title });
    });
    const run = handRun("", "", T, []), idOf = {}; run.pp.forEach((p) => { idOf[p.label.toLowerCase()] = p.id; });
    rows.sort((a, b) => a.pg[0] - b.pg[0]);
    const starts = [], namesAt = {}, picks = {}, used = new Set();
    let lastName = null;
    rows.forEach((r) => {
        r.pg.forEach((p, j) => { if (used.has(p)) errors.push({ n: 0, text: "page " + (p + 1), why: "on two lines" }); used.add(p); picks[p] = r.skip ? SKIP : j ? SAME : idOf[r.title.toLowerCase()]; });
        if (r.skip) return;
        if (r.name !== lastName) { starts.push(r.pg[0]); namesAt[r.pg[0]] = r.name; lastName = r.name; }
    });
    return { titles: T, starts, namesAt, picks, filled: used.size, errors };
}

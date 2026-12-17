/* ==========================================
   Anchor Board — a test built here and given in another app (Magma Math, DeltaMath, a Google Form, paper…).
   Pure rules, no page and no network (tested in Node: tools/assign/ext.test.mjs).

   The teacher builds a Test as usual and picks "Students take it in another app". Then:
     1. Every student gets the same problem for each question (the picked one, else the pool's first), so the
        printed test, the other app and Anchor Board all agree on what question 3 was.
     2. The results page prints the test (and its answer key) to upload to the other app as a PDF.
     3. Results come back one period at a time, from the app's report (Excel/CSV or pasted) or tapped in by hand:
        right, missed or not taken for each question.
     4. Each student's results become an ordinary turned-in test entry, so the heatmap, the grade table,
        Class Data, Student Progress and "Start test corrections" all work the way they do for a test taken here.

   Saved on the private assignment (teacher/{uid}/asg/a_<id>), never shared with students:
     def.ext = { app: "the name the teacher typed", i: [problem index per question],
                 got: { "<period>": { at, src, rows: [{ ni, nm, ok: [1 | 0 | null per question] }] } } }
========================================== */

/** What a missed question shows as the student's answer (never a real answer, so it is never counted right). */
export const MISS = "Missed in the other app";
export const MISS_PAPER = "Missed on the paper test";
export const isExt = (def) => !!(def && def.ext && typeof def.ext === "object");
export const appName = (def) => (isPaper(def) ? "paper" : String((def && def.ext && def.ext.app) || "").trim().slice(0, 40) || "another app");
/** Dec 10: a test printed from here, taken on paper and scanned back in (js/paperScan.js). def.ext.via = "paper";
    def.ext.pr = the print runs (layout, periods, printed names); each saved row may carry y: the letter bubbled per question. */
export const isPaper = (def) => !!(def && def.ext && typeof def.ext === "object" && def.ext.via === "paper");
/** Dec 10 (Eddie: "some kids take it on the computer and some on paper"): a test taken here, with paper copies printed
    for some students. def.pp = { i: [problem per question], pr: [print runs], got: { "<period>": { at, src, rows } } },
    the same shape as a paper test's def.ext. A student with a saved paper row counts by their paper, not a device. */
export const hasPaperSome = (def) => !!(def && !isExt(def) && def.pp && typeof def.pp === "object");
/** Where a test's paper copies and scanned results live: a paper test's def.ext, else def.pp (null when neither). */
export const paperOf = (def) => (isPaper(def) ? def.ext : hasPaperSome(def) ? def.pp : null);
/** Can this test print paper copies for some students? Only a quiz or test taken here, for whole periods. */
export const canPaperSome = (def) => !!(def && (def.type === "quiz" || def.type === "test") && !isExt(def) && !def.only && !def.grp);
/** Questions a paper copy can't show the same way as the screen, 1-based: no bank problem, or fresh numbers made per student. */
export function paperUnprintable(def) {
    const picks = extPicks(def);
    return (def.skills || []).map((sk, k) => (picks[k] < 0 || (!!(sk.gen || []).length && sk.mix === "fresh" && !(sk.pin != null && sk.pin >= 0)) ? k + 1 : 0)).filter(Boolean);
}
/** "per|ni" for every student with a saved paper row on a test taken here (their device answers don't count). */
export function paperKeys(def) {
    const out = new Set(); if (!hasPaperSome(def)) return out;
    Object.entries(def.pp.got || {}).forEach(([per, g]) => ((g && g.rows) || []).forEach((r) => { if (r.ni >= 0) out.add(per + "|" + r.ni); }));
    return out;
}

/** The problem everyone gets for each question: the picked one, else the first in the pool (-1 when the pool is empty). */
export function extPicks(def) {
    return (def.skills || []).map((sk) => { const n = (sk.pool || []).length; if (!n) return -1; return sk.pin != null && sk.pin >= 0 && sk.pin < n ? +sk.pin : 0; });
}
/** Questions that can't go to another app (fresh numbers only, no bank problem to print), 1-based. */
export const extProblemsMissing = (def) => extPicks(def).map((i, k) => (i < 0 ? k + 1 : 0)).filter(Boolean);
/** The printed test: [{ n, q, ch, a, w, std }] in question order. */
export function extSheet(def) {
    const picks = (def.ext && Array.isArray(def.ext.i) && def.ext.i.length === (def.skills || []).length) ? def.ext.i : extPicks(def);
    return (def.skills || []).map((sk, k) => { const it = (sk.pool || [])[picks[k]] || null;
        return { n: k + 1, q: it ? it.q : "", ch: it && it.ch && it.ch.length >= 2 ? it.ch.slice() : [], a: it ? it.a : "", w: +sk.w || 1, std: sk.std || "", ...((def.type === "quiz" || def.type === "test") && sk.bx ? { bx: 1 } : {}) }; });   // Dec 11: bx = a bonus question
}

/* ---------- reading the other app's report ---------- */
const clean = (v) => String(v == null ? "" : v).replace(/ /g, " ").trim();
/** One cell: 1 right, 0 missed, null not taken (or can't tell). max: the column's largest number, for points. */
export function cellOk(v, max) {
    const s = clean(v).toLowerCase(); if (!s) return null;
    if (/^(-|–|—|n\/?a|none|not (started|attempted|answered|submitted)|no answer|blank|absent|ex|excused|skipped)$/.test(s)) return null;
    const w = s.split(/[\s(,:;]+/)[0];
    if (["✓", "✔", "☑", "✅", "correct", "right", "yes", "y", "true", "t", "green", "yellow", "pass", "ok"].includes(w)) return 1;
    if (["✗", "✘", "❌", "×", "incorrect", "wrong", "no", "n", "false", "f", "red", "fail", "miss", "missed"].includes(w)) return 0;
    const fr = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(s); if (fr) return +fr[2] > 0 && +fr[1] >= +fr[2] ? 1 : 0;
    const pc = /^(\d+(?:\.\d+)?)\s*%$/.exec(s); if (pc) return +pc[1] >= 100 ? 1 : 0;
    if (/^-?\d+(\.\d+)?$/.test(s)) { const x = +s; if (x <= 0) return 0; return x >= (max > 0 ? max : 1) ? 1 : 0; }
    return null;
}
const NAME = /^(student( name)?|name|full name|learner|pupil|display name)$/i, FIRST = /^first( name)?$|^given/i, LAST = /^last( name)?$|^surname|^family/i;
const NOT_Q = /score|total|percent|^%|grade|time|minutes|standard|status|attempt|submitted|started|finished|date|email|id$|^id|class|period|section|teacher|accuracy|points? possible/i;
/** The question a column header names ("Problem 3", "Q3", "3", "#3", "Question 3 (2 pts)"), 1-based, or 0. */
export function headerQ(h) {
    const s = clean(h); if (!s) return 0;
    const m = /^(?:q|question|problem|prob\.?|item|ex(?:ercise)?|task|#)?\s*\.?\s*#?\s*(\d{1,3})(?:\b|$)/i.exec(s);
    return m && !NOT_Q.test(s.replace(/^\D*\d+/, "")) ? +m[1] : 0;
}
/** Pick the header row: the first of the top 15 rows with a name column and two or more question columns. */
export function findHeader(rows) {
    for (let r = 0; r < Math.min(15, rows.length); r++) {
        const h = (rows[r] || []).map(clean); if (!h.some((x) => NAME.test(x) || FIRST.test(x) || LAST.test(x))) continue;
        if (h.filter((x) => headerQ(x)).length >= 2) return r;
    }
    // Magma Math's heatmap: no name header, just the problem numbers 1, 2, 3, … across the top
    for (let r = 0; r < Math.min(15, rows.length); r++) { const f = (rows[r] || []).map(clean).filter(Boolean); if (f.length && f.every((x) => /^\d{1,3}$/.test(x)) && (rows[r] || []).map(clean)[0] === "") return r; }
    for (let r = 0; r < Math.min(15, rows.length); r++) if ((rows[r] || []).map(clean).filter(Boolean).length >= 3) return r;
    return 0;
}
/**
 * Read a report: rows (a 2D array of cells, from a file or a paste) for a test with nQ questions.
 * Returns { ok, why, head, nameCols, cols: [{ col, q (0-based), label }], rows: [{ nm, ok: [..nQ] }], extraCols, unread }.
 */
export function readReport(rows, nQ) {
    rows = (rows || []).map((r) => (Array.isArray(r) ? r : []));
    if (rows.length < 2) return { ok: false, why: "Paste or load the report with one row per student and a column for each question." };
    const hr = findHeader(rows), head = rows[hr].map(clean), body = rows.slice(hr + 1).filter((r) => r.some((c) => clean(c)));
    let nameCols = []; const full = head.findIndex((h) => NAME.test(h)), fi = head.findIndex((h) => FIRST.test(h)), la = head.findIndex((h) => LAST.test(h));
    if (fi >= 0 && la >= 0) nameCols = [fi, la]; else if (full >= 0) nameCols = [full]; else if (fi >= 0) nameCols = [fi];
    else { const t = head.findIndex((_, c) => body.some((r) => /[a-z]{2,}/i.test(clean(r[c]))) && body.filter((r) => /^[a-z' .,-]+$/i.test(clean(r[c]))).length >= body.length * 0.6); nameCols = t >= 0 ? [t] : [0];
        // Magma Math's heatmap download: names in column A under a blank header, then a blank-headed column B. Use B too when it holds names
        const nx = nameCols[0] + 1, nxText = body.filter((r) => /[a-z]{2,}/i.test(clean(r[nx])) && !/@/.test(clean(r[nx])));
        if (!head[nx] && headerQ(head[nx]) < 1 && nxText.length >= body.length * 0.6) nameCols.push(nx); }
    // question columns: numbered headers first; else every column right of the name that isn't a score or a date
    let cols = head.map((h, c) => ({ col: c, q: headerQ(h) - 1, label: h })).filter((x) => x.q >= 0 && !nameCols.includes(x.col));
    if (cols.length < 1) cols = head.map((h, c) => ({ col: c, label: h })).filter((x) => x.col > Math.max(...nameCols) && !NOT_Q.test(x.label) && body.some((r) => cellOk(r[x.col], 1) != null)).map((x, j) => Object.assign(x, { q: j }));
    // keep one column per question (the first), and only the test's questions
    const seen = new Set(); cols = cols.filter((x) => { if (x.q >= nQ || seen.has(x.q)) return false; seen.add(x.q); return true; });
    if (!cols.length) return { ok: false, why: "No question columns found. The report needs a column for each question (Problem 1, Problem 2, …)." };
    const extraCols = head.length ? head.map((h, c) => ({ col: c, label: h })).filter((x) => x.label && !nameCols.includes(x.col) && !cols.some((y) => y.col === x.col)).map((x) => x.label) : [];
    const max = Object.fromEntries(cols.map((x) => [x.col, Math.max(0, ...body.map((r) => { const s = clean(r[x.col]); return /^-?\d+(\.\d+)?$/.test(s) ? +s : 0; }))]));
    let unread = 0;
    const out = body.map((r) => {
        const nm = nameCols.map((c) => clean(r[c])).filter(Boolean).join(" ").replace(/\s+/g, " ");
        const ok = Array.from({ length: nQ }, () => null);
        cols.forEach((x) => { const s = clean(r[x.col]), v = cellOk(s, max[x.col]); if (s && v == null && !/^(-|–|—)$/.test(s)) unread++; ok[x.q] = v; });
        return { nm, ok };
    }).filter((r) => r.nm && !/^(class )?(average|avg|mean|total|summary)/i.test(r.nm));
    if (!out.length) return { ok: false, why: "No student rows found under the column names." };
    return { ok: true, why: "", head, nameCols, cols, rows: out, extraCols, unread };
}
/** A pasted or loaded text table (tabs, commas or semicolons). */
export function splitText(text) {
    const lines = String(text || "").replace(/\r/g, "").split("\n").filter((l) => l.trim());
    if (!lines.length) return [];
    const sep = lines.some((l) => l.includes("\t")) ? "\t" : lines[0].split(";").length > lines[0].split(",").length ? ";" : ",";
    return lines.map((l) => (sep === "\t" ? l.split("\t") : splitCsv(l, sep)));
}
function splitCsv(line, sep) {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i];
        if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
        else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ""; } else cur += ch; }
    out.push(cur); return out;
}

/* ---------- the saved results, as test entries ---------- */
/** Each saved period's rows as the entries a test taken here would have: every question answered (or blank). */
export function extEntries(def) {
    const X = isExt(def) ? def.ext : hasPaperSome(def) ? def.pp : null; if (!X) return [];
    const paper = isPaper(def) || X === def.pp;
    const picks = (Array.isArray(X.i) && X.i.length === (def.skills || []).length) ? X.i : extPicks(def), out = [];
    Object.entries(X.got || {}).forEach(([per, g]) => {
        ((g && g.rows) || []).forEach((r) => {
            if (!(r.ni >= 0) && !r.nm) return;
            // Dec 10: a paper answer was written in class, not when the teacher scanned it, so it is never late (at 0)
            const ans = {}, at = +g.at || 0, aAt = paper ? 0 : at;
            (def.skills || []).forEach((sk, k) => { const v = (r.ok || [])[k], it = (sk.pool || [])[picks[k]];
                // Dec 10: a bubbled paper answer keeps the choice the student picked, so corrections can show it
                const L = Array.isArray(r.y) ? String(r.y[k] || "") : "", ci = "ABCDE".indexOf(L), mine = it && L && ci >= 0 && it.ch && it.ch[ci] != null ? String(it.ch[ci]) : "";
                if (v === 1 && it) ans[k] = { i: picks[k], y: String(it.a), at: aAt }; else if (v === 0) ans[k] = { i: picks[k], y: mine && mine !== String(it.a) ? mine : paper ? MISS_PAPER : MISS, at: aAt }; else ans[k] = { i: picks[k], y: "", at: aAt }; });
            out.push({ id: "ext-" + per + "-" + (r.ni >= 0 ? r.ni : String(r.nm).toLowerCase().replace(/[^a-z0-9]+/g, "_")), data: { per, ni: r.ni >= 0 ? r.ni : -1, nm: r.nm || "", ans, done: true, at, sub: at, ext: 1 } });
        });
    });
    return out;
}
/** Dec 17 (Eddie, 4th period): paperKeys as the students stand now. ext: extEntries(def) after renumber (assignCore), so a
    student whose name moved on the Rosters page keeps her paper copy, and the Chromebook entry of whoever moved into her
    old spot still counts. paperKeys read the spots the rows were saved at, which a move makes someone else's. */
export function paperKeysAt(def, ext) {
    const out = new Set(); if (!hasPaperSome(def)) return out;
    (ext || []).forEach((e) => { const d = e && e.data; if (d && d.per && Number.isInteger(+d.ni) && +d.ni >= 0) out.add(d.per + "|" + d.ni); });
    return out;
}
/** A row id that came from another app (never a student's device: nothing is written back to it). */
export const isExtId = (id) => String(id || "").startsWith("ext-");
/** One period's summary: how many students, average % right, and who has blanks. */
export function periodSummary(rows, nQ, w) {
    const ws = w && w.length === nQ ? w : Array.from({ length: nQ }, () => 1), tot = ws.reduce((a, b) => a + b, 0) || 1;
    const pcts = (rows || []).map((r) => (r.ok || []).reduce((s, v, k) => s + (v === 1 ? ws[k] : 0), 0) / tot);
    return { n: pcts.length, avg: pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null, pcts };
}

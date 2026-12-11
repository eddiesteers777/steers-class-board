/* ==========================================
   Anchor Board — sorting a scanned stack by its scan codes (Dec 11, 2026; QUEUE 198 step 2). No page here:
   js/workPage.js reads each page with js/paperRead.js readTag and hands the reads to these. Tested in Node
   (tools/work/stack.test.mjs).

   A coded page (a week paper's code band, js/paperTag.js) starts one student's copy of one paper; the pages after
   it with no band belong to that copy, until the next band. Pages before the first band, a band that will not read
   and a spare copy (a name line, no name printed) are shown to the teacher to pick: never guessed.

   A copy: { pages: [page numbers], per, pid, run, name, spare, look }   look: why the teacher must pick
     ("lead": before any band, "code": the band would not read, "unknown": a code from no saved print, "spare",
      "test": a paper test's page, which files from the test's own page)
========================================== */

/** Stack reads (one per page, in order) -> copies. reads[i]: readTag's result. */
export function group(reads) {
    const out = [];
    (reads || []).forEach((r, i) => {
        r = r || { ok: false, why: "nomarks" };
        if (r.ok) { out.push({ pages: [i], per: r.per, pid: r.paper.id, run: r.run.c, name: r.spare ? "" : r.name, spare: !!r.spare, look: r.spare ? "spare" : "" }); return; }
        if (r.why === "nomarks" && out.length) { out[out.length - 1].pages.push(i); return; }
        out.push({ pages: [i], per: "", pid: "", run: null, name: "", spare: false, look: r.why === "nomarks" ? "lead" : r.why || "code" });
    });
    return out;
}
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
            return { n: have.length, pages: have.reduce((a, c) => a + c.pages.length, 0) };
        }) }));
        return { per, papers, rows, missing, notIn: [...new Set(notIn)] };
    });
}

/** Copies the teacher still has to pick (no name, or no paper). */
export const toPick = (copies) => copies.filter((c) => !c.skip && (!c.name || !c.pid));

/** "+ previous": this copy's pages are one more page of the copy before it. Returns the new list. */
export function joinPrev(copies, i) {
    if (i <= 0 || i >= copies.length) return copies;
    const out = copies.slice(), prev = Object.assign({}, out[i - 1], { pages: out[i - 1].pages.concat(out[i].pages) });
    out.splice(i - 1, 2, prev);
    return out;
}

/**
 * What to file: one assignment per period and paper, each page with its student (s), a copy with no name going to
 * Not sorted (s ""), pages with no paper picked in one "Not sorted" assignment per period. Skipped copies are left out.
 * Returns [{ per, key, title, pages: [{ page, s }] }] in stack order of first appearance.
 */
export function filePlan(copies, runs) {
    const byRun = {}; (runs || []).forEach((r) => { if (r) byRun[r.c] = r; });
    const fallback = (copies.find((c) => c.per) || {}).per || "";
    const sets = new Map();
    copies.forEach((c) => {
        if (c.skip) return;
        const per = c.per || fallback, r = c.run != null ? byRun[c.run] : null, p = r && c.pid ? r.pp.find((x) => x.id === c.pid) : null;
        const key = per + "|" + (p ? r.c + "|" + p.id : "none");
        if (!sets.has(key)) sets.set(key, { per, key, title: p ? titleOf(p) : "Not sorted (scan codes)", pages: [] });
        c.pages.forEach((page, k) => sets.get(key).pages.push({ page, s: c.name || "", first: k === 0 }));
    });
    return [...sets.values()];
}

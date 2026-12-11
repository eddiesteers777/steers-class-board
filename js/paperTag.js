/* ==========================================
   Anchor Board — the week's papers with a name and a scan code on each student's copy (Dec 11, 2026).
   The parts with no page, tested in Node (tools/work/tag.test.mjs). js/weekTags.js prints them.

   A paper test (js/paperScan.js) owns its whole page: four corner markers and a code strip at the foot. A week paper
   (notes, study guide, homework, bellringer) already fills its page, so it gets a code band instead, in place of its
   "Name: ____" line at the top of page 1:

       [marker 96]  Ava R. · 1st period · Guided Notes, Monday       [marker 97]
                    ▪ ▪▪ ▪ ▪▪▪  (the same 37-square strip as a test)

   The two markers give eight known points, enough to line the band up on a scan or a phone photo, tilted or upside
   down. The strip is the test's strip, with the same check, so a smudged band is never guessed at: run (12 bits) is
   this print run, per (4) the period, ni (7) the student (127 = a spare copy with a name line), pg (4) which paper
   of the run. Only page 1 of a paper carries the band; the pages after it belong to it until the next band.

   A run is saved privately (teacher/{uid}/work/tags, the last 40), so a stack scanned later can say whose paper
   each page is: { c, h, at, wk, cid, per: [periods], nm: { per: [names] }, pp: [{ id, label, file }] }.
========================================== */
import * as P from "./paperScan.js?v=2";

export const BAND = { w: 6.9, h: 0.42, m: 0.42, ids: [96, 97], text: 0.25 };   // inches; fits inside every week paper's margins
export const MAX_PAPERS = 16, MAX_PERIODS = 16, KEEP = 40;

/** Strip cell centres inside the band (inches from the band's top-left). */
export function bandCells() {
    const x0 = (BAND.w - P.CELLS * P.PITCH) / 2 + P.PITCH / 2, y = BAND.h - P.PITCH / 2;
    return Array.from({ length: P.CELLS }, (_, i) => ({ x: +(x0 + i * P.PITCH).toFixed(4), y: +y.toFixed(4) }));
}
/** Where each marker's corners sit in the band (corner 0 is the marker's own top-left, clockwise). */
export function bandCorners() {
    const m = BAND.m, at = { [BAND.ids[0]]: [0, 0], [BAND.ids[1]]: [BAND.w - m, 0] }, out = {};
    BAND.ids.forEach((id) => { const [x, y] = at[id]; out[id] = [{ x, y }, { x: x + m, y }, { x: x + m, y: y + m }, { x, y: y + m }]; });
    return out;
}

/** A roster as the names to print: the roster's own spelling ("Ava R."), blanks dropped, at most 126. */
export const namesOf = (roster) => (roster || []).map((n) => String(n || "").trim()).filter(Boolean).slice(0, P.BLANK - 1);

/**
 * A print run. papers: [{ id, label, file }] in print order; pers: [periods]; names: { per: [names] };
 * runs: the saved runs (a new code never clashes with an older run's, unless it is the same print again).
 */
export function makeRun({ wk, cid, papers, pers, names, runs = [], at = Date.now() }) {
    const pp = (papers || []).slice(0, MAX_PAPERS).map((p) => ({ id: String(p.id), label: String(p.label || p.id), file: String(p.file || "") }));
    const per = (pers || []).slice(0, MAX_PERIODS).map(String), nm = {};
    per.forEach((p) => { nm[p] = namesOf((names || {})[p]); });
    const sig = "tag|" + wk + "|" + cid + "|" + pp.map((p) => p.id + "~" + p.file).join(",") + "|" + per.map((p) => p + "=" + nm[p].join("/")).join(",");
    const h = P.runCode("sig", sig) * 4096 + P.runCode("sig2", sig);
    const same = (runs || []).find((r) => r && r.h === h);
    if (same) return Object.assign({}, same, { at });   // the same papers for the same students: the same code, so either print reads
    const taken = new Set((runs || []).filter(Boolean).map((r) => r.c));
    let c = P.runCode("tag:" + wk, sig), salt = 0;
    while (taken.has(c) && salt < 200) c = P.runCode("tag:" + wk, sig + "#" + ++salt);
    return { c, h, at, wk: String(wk), cid: String(cid), per, nm, pp };
}
/** The saved list with this run first (an older copy of the same run replaced), the newest KEEP. */
export const keepTags = (list, run) => [run].concat((list || []).filter((r) => r && r.c !== run.c)).slice(0, KEEP);

/**
 * The copies to print, paper by paper (all of one paper, period by period, in roster order, then the next paper),
 * so each paper comes off the printer as its own stack to hand out. blanks: spare copies per period, with a name line.
 */
export function copiesOf(run, blanks = 0) {
    const out = [], spare = Math.max(0, Math.min(10, +blanks || 0));
    run.pp.forEach((p, pg) => run.per.forEach((per, pi) => {
        run.nm[per].forEach((name, ni) => out.push({ pg, pi, ni, name, per, paper: p }));
        for (let b = 0; b < spare; b++) out.push({ pg, pi, ni: P.BLANK, name: "", per, paper: p });
    }));
    return out;
}
/** The 37 strip bits for one copy. */
export const bitsOf = (run, cp) => P.encodeId({ run: run.c, per: cp.pi, ni: cp.ni, pg: cp.pg });

/** A band's strip read back (37 bits, 1 = black) -> { run, copy } against the saved runs, or a reason it can't be. */
export function readBand(bits, runs) {
    const id = P.decodeId(bits);
    if (!id) return { err: "unread" };
    const run = (runs || []).find((r) => r && r.c === id.run);
    if (!run) return { err: "unknown", id };
    const per = run.per[id.per], paper = run.pp[id.pg];
    if (per == null || !paper) return { err: "unknown", id };
    if (id.ni === P.BLANK) return { run, id, per, paper, name: "", spare: true };
    const name = (run.nm[per] || [])[id.ni];
    if (name == null) return { err: "unknown", id };
    return { run, id, per, paper, name };
}

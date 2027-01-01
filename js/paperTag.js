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
   of the run. Page 1 of a paper carries the band.

   Dec 31 (Eddie: "make sure the scanning is done correctly"): the same code also goes in the bottom margin of EVERY page,
   small, with the student's name over it (FOOT: markers 94 and 95). Before, only page 1 said whose it was, so a page out of
   order, or a page 1 with a folded corner, went into the folder of the student before. Copies printed before Dec 31 have
   only the band and still read.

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

/** The small code in the bottom margin of every page: two markers with the strip between them, a line of words over the strip. */
export const FOOT = { w: 6.9, h: 0.3, m: 0.3, ids: [94, 95], strip: 0.235, text: 0.115 };   // inches; ids no paper test (96-99) or class set of cards uses
export function footCells() {
    const x0 = (FOOT.w - P.CELLS * P.PITCH) / 2 + P.PITCH / 2;
    return Array.from({ length: P.CELLS }, (_, i) => ({ x: +(x0 + i * P.PITCH).toFixed(4), y: FOOT.strip }));
}
export function footCorners() {
    const m = FOOT.m, at = { [FOOT.ids[0]]: 0, [FOOT.ids[1]]: FOOT.w - m }, out = {};
    FOOT.ids.forEach((id) => { const x = at[id]; out[id] = [{ x, y: 0 }, { x: x + m, y: 0 }, { x: x + m, y: m }, { x, y: m }]; });
    return out;
}

/** A roster as the names to print: the roster's own spelling ("Ava R."), blanks dropped, at most 126. */
export const namesOf = (roster) => (roster || []).map((n) => String(n || "").trim()).filter(Boolean).slice(0, P.BLANK - 1);

/**
 * A print run. papers: [{ id, label, file }] in print order; pers: [periods]; names: { per: [names] };
 * runs: the saved runs (a new code never clashes with an older run's, unless it is the same print again).
 * Dec 14 (Eddie: named copies for the modified group too): alts: [{ id, label, file, of }], a modified version of the
 * paper with id `of`; mod: { per: [names] }, the students in the modified group. A student in mod[per] gets the alt in
 * place of its regular paper. The run keeps sw: { altId: regularId } and md: { per: [names] }; old runs have neither.
 */
export function makeRun({ wk, cid, papers, pers, names, runs = [], at = Date.now(), alts = [], mod = {} }) {
    const per = (pers || []).slice(0, MAX_PERIODS).map(String), nm = {}, md = {};
    per.forEach((p) => { nm[p] = namesOf((names || {})[p]); });
    per.forEach((p) => { const m = new Set(namesOf((mod || {})[p])); const on = nm[p].filter((n) => m.has(n)); if (on.length) md[p] = on; });
    const anyMod = Object.keys(md).length > 0, pp = [], sw = {};
    (papers || []).forEach((p) => {
        pp.push({ id: String(p.id), label: String(p.label || p.id), file: String(p.file || "") });
        const a = anyMod && (alts || []).find((x) => x && String(x.of) === String(p.id));
        if (a) { pp.push({ id: String(a.id), label: String(a.label || a.id), file: String(a.file || "") }); sw[String(a.id)] = String(p.id); }
    });
    pp.splice(MAX_PAPERS);
    Object.keys(sw).forEach((k) => { if (!pp.some((p) => p.id === k)) delete sw[k]; });
    const sig = "tag|" + wk + "|" + cid + "|" + pp.map((p) => p.id + "~" + p.file).join(",") + "|" + per.map((p) => p + "=" + nm[p].join("/")).join(",")
        + (Object.keys(sw).length ? "|mod=" + per.map((p) => p + ":" + (md[p] || []).join("/")).join(",") : "");
    const h = P.runCode("sig", sig) * 4096 + P.runCode("sig2", sig);
    const same = (runs || []).find((r) => r && r.h === h);
    if (same) return Object.assign({}, same, { at });   // the same papers for the same students: the same code, so either print reads
    const taken = new Set((runs || []).filter(Boolean).map((r) => r.c));
    let c = P.runCode("tag:" + wk, sig), salt = 0;
    while (taken.has(c) && salt < 200) c = P.runCode("tag:" + wk, sig + "#" + ++salt);
    const run = { c, h, at, wk: String(wk), cid: String(cid), per, nm, pp };
    if (Object.keys(sw).length) { run.sw = sw; run.md = md; }
    return run;
}
/** Does this student get this paper of the run? (A modified-group student gets the modified version instead.) */
export function gets(run, per, name, pid) {
    const sw = run.sw || {}, inMd = !!name && ((run.md || {})[per] || []).includes(name);
    if (sw[pid]) return inMd;                                        // the modified version: modified group only
    if (Object.keys(sw).some((k) => sw[k] === pid)) return !inMd;   // a paper with a modified version: everyone else
    return true;
}
/** The paper id a copy counts as: a modified version counts as its regular paper (one column, one assignment). */
export const baseId = (run, pid) => ((run && run.sw) || {})[pid] || pid;
/** The saved list with this run first (an older copy of the same run replaced), the newest KEEP. */
export const keepTags = (list, run) => [run].concat((list || []).filter((r) => r && r.c !== run.c)).slice(0, KEEP);

/**
 * The copies to print, paper by paper (all of one paper, period by period, in roster order, then the next paper),
 * so each paper comes off the printer as its own stack to hand out. blanks: spare copies per period, with a name line.
 */
export function copiesOf(run, blanks = 0) {
    const out = [], spare = Math.max(0, Math.min(10, +blanks || 0));
    run.pp.forEach((p, pg) => run.per.forEach((per, pi) => {
        run.nm[per].forEach((name, ni) => { if (gets(run, per, name, p.id)) out.push({ pg, pi, ni, name, per, paper: p }); });
        if (!(run.sw || {})[p.id]) for (let b = 0; b < spare; b++) out.push({ pg, pi, ni: P.BLANK, name: "", per, paper: p });   // spares: regular papers only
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

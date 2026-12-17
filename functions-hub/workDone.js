// Dec 17 (Eddie: "there are times when kids finish the corrections or maybe other assignments and it shows up in to do
// rather than done"): how far a student is on test corrections, worked out the way her own corrections page (js/do.js
// mySkills and its "N of M fixed") does, so the hub's To do / Done agrees with what she sees there. Pure: C is the
// teacher page's scoring code (js/assignCore.js, the copy in ./shared), passed in.

/**
 * Her corrections questions, as js/do.js mySkills builds them. A: the corrections' public doc; res: her corrections copy
 * (asg/{code}/k/{per}|{ni} or asg/{code}/r/{entry}), or null; key: her row key (per|#ni, or per|name); ans: her answers.
 * -> null while her list isn't there (not made yet, or on paper corrections, her test numbers not typed yet), else the
 * list ([] = nothing to correct).
 */
export function fixSkills(C, A, res, key, ans) {
    if (!A || A.type !== "fix" || !Array.isArray(A.skills)) return null;
    if (C.isPaper(A)) {   // corrections for a paper test: the standards she lost points on
        const pv = C.usesPriv(A) && res && res.pov, e = C.paperEntry(pv ? Object.assign({}, A, { pov: { [key]: pv } }) : A, { key, ans: ans || {} });
        if (!e.ok) return null;
        return C.paperPlanFor(A, e).map((p) => Object.assign({}, A.skills[p.k], { kid: p.k, need: p.need, n: p.n, w: 1, pin: -1 }));
    }
    if (C.fixAhead(A)) {   // made with the test: her own copy
        if (!res || !Array.isArray(res.q)) return null;
        return res.q.map((k, j) => Object.assign({}, (res.sk || {})[k] || A.skills[k], { kid: k, need: C.fixNeed(A), pin: (res.i || [])[j] })).filter((sk) => sk.pool);
    }
    const mine = C.fixMine(A, res, key);   // made with the button: her own doc, else the public list
    if (mine === 1) return null;
    if (!mine) return [];
    return mine.q.map((k, j) => Object.assign({}, A.skills[k], { kid: k, need: C.fixNeed(A), pin: (mine.i || [])[j] }));
}

/**
 * How far she is: { n: questions fixed, of: questions, back: questions her teacher sent back that she hasn't redone }.
 * lg: her tries from every Chromebook, oldest first; sb: the teacher's send-backs (asg/{code}/f/{entry} sb).
 * Fixed = Correction Required right (skillState mastered), checked with the key on the public doc, as her page does.
 */
export function fixProgress(C, A, skills, lg, sb) {
    const o = Object.assign({}, C.DEFAULTS, A.opts || {}), credit = C.creditOf(A);
    const check = (sk) => (i, y) => C.isRight(C.itemAt(sk, i), y);
    const n = skills.filter((sk) => C.skillState(sk, sk.kid, lg, o, check(sk), credit).mastered).length;
    const back = C.isPaper(A) ? 0 : skills.filter((sk) => { const b = C.sentBack(sb, sk.kid, lg, check(sk)); return !!(b && !b.done); }).length;
    return { n, of: skills.length, back };
}

/** Finished: nothing to correct, or every question fixed and nothing sent back. */
export const fixFinished = (p) => !!p && (p.of === 0 || (p.n >= p.of && !p.back));

/** Her send-backs from each Chromebook's feedback doc, the latest for each question. */
export function mergeSb(docs) {
    const out = {};
    (docs || []).forEach((f) => Object.entries((f && f.sb) || {}).forEach(([k, v]) => {
        if (v && typeof v === "object" && (!out[k] || (+v.at || 0) > (+out[k].at || 0))) out[k] = v;
    }));
    return out;
}

/* ==========================================
   Anchor Board — "Check this kid" flags for random clicking and scribbling (Dec 14 2026).
   Eddie: "flag students who are just scribbling and clicking random questions on Vault Raid, assignments, quizzes and
   tests ... I want this to be reliable." No detector is error-free, so this only ever raises a flag for Eddie to look at.
   It never changes a score, a grade or what a student sees, and it shows on teacher screens only (the Remote and the
   Assignments page), never on the board.

   Tuned for very few false flags. One sign is never enough:
     A. Rushed misses   wrong answers sent faster than a fast reader could read the question
     B. Same-choice     one choice position over and over, and the misses sit on that position too
     C. Guess-level     multiple choice right about as often as blind guessing (supports only: struggling kids score this way too)
     D. No real work    the pad empty, a dot or a scribble on most answers where work was required (supports only)
     E. Quick flips     a quiz or test answer changed again within seconds, on several questions (supports only)
   A flag needs 6+ answers and either A plus any other sign, or B plus D. A student who takes their time and writes real
   work can never be flagged, however many they miss. tools/flags/flags.test.mjs simulates honest-fast, average and
   struggling students (they must stay under 1 in 500) and random clickers (they should be caught).
   Pure: no page code.
========================================== */

export const RULES = {
    minAnswers: 6,
    readSecPerWord: 0.15,   // about 400 words a minute, a fast reader
    readBase: 1,            // plus a second to look up at the question
    readMin: 3,             // never under 3 s
    rushMin: 4, rushShare: 0.4,
    sameMinMc: 8, sameShare: 0.7, sameRun: 5, sameMissMin: 5, sameMissShare: 0.75,
    guessMinMc: 8, guessOver: 0.12,
    workMin: 5, workShare: 0.6, workMarks: 2,
    flipMin: 4, flipQs: 3, flipMs: 5000,
};

/** Words in a question, with the board's math markup ({3/4}, ^{2}) counted as one word each. */
export function wordsIn(text) {
    const s = String(text == null ? "" : text).replace(/\{[^{}]*\}/g, " x ").replace(/[^\w\s.-]/g, " ");
    return s.split(/\s+/).filter((w) => /\w/.test(w)).length;
}
/** The fewest seconds a fast reader needs to read a question of wd words. */
export const readFloor = (wd) => Math.max(RULES.readMin, RULES.readBase + RULES.readSecPerWord * (+wd > 0 ? +wd : 0));

/** Pad work as a short string for a log entry: "marks.scribbles.strokes" (from padWork.inkStats). */
export const inkCode = (st) => (st ? [st.marks | 0, st.scrib | 0, st.ink | 0].map((n) => Math.max(0, Math.min(999, n))).join(".") : "");
export function inkRead(code) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(code || ""));
    return m ? { m: +m[1], s: +m[2], n: +m[3] } : null;
}
/** Which choice was picked: its place in the choices shown, or -1 for a typed answer. */
export function choiceAt(y, choices) {
    if (!Array.isArray(choices) || choices.length < 2) return -1;
    const t = String(y == null ? "" : y).trim();
    return choices.findIndex((c) => String(c == null ? "" : c).trim() === t);
}

const ordinal = (i) => ["1st", "2nd", "3rd", "4th", "5th", "6th"][i] || (i + 1) + "th";
const pl = (n, one, many) => n + " " + (n === 1 ? one : many);

/**
 * One student's run of one game or assignment. answers: [{
 *   t:  seconds on the question before this answer (null when not known),
 *   ok: true / false (null when not known yet),
 *   wd: words in the question (null when not known),
 *   pc: the choice position picked (-1 typed), nc: how many choices were shown (0 typed),
 *   w:  pad work { m: real marks, s: scribbles, n: strokes } (null when not recorded),
 *   need: work was required for this answer,
 *   qc: quick re-saves of this answer (quizzes and tests) }]
 * Returns null, or { signs: ["rush", …], reasons: [plain sentences], n }.
 */
export function flagFor(answers) {
    const R = RULES, list = (answers || []).filter(Boolean);
    if (list.length < R.minAnswers) return null;
    const signs = [], reasons = [];

    // A. rushed misses
    const timed = list.filter((a) => a.t != null && isFinite(+a.t) && a.ok != null);
    const rushed = timed.filter((a) => a.ok === false && +a.t < readFloor(a.wd));
    const rush = timed.length >= R.minAnswers && rushed.length >= R.rushMin && rushed.length / timed.length >= R.rushShare;
    if (rush) { signs.push("rush"); reasons.push(pl(rushed.length, "answer was", "answers were") + " wrong and sent faster than the question could be read (out of " + timed.length + ")."); }

    // B. the same choice position again and again, misses included
    const mc = list.filter((a) => +a.nc >= 3 && +a.pc >= 0 && +a.pc < +a.nc);
    let same = false;
    if (mc.length >= R.sameMinMc || mc.length >= R.sameRun) {
        const cnt = {}; mc.forEach((a) => { cnt[a.pc] = (cnt[a.pc] || 0) + 1; });
        const top = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], share = cnt[top] / mc.length;
        let run = 0, best = 0, last = -1; mc.forEach((a) => { run = +a.pc === last ? run + 1 : 1; last = +a.pc; if (last === top) best = Math.max(best, run); });
        const miss = mc.filter((a) => a.ok === false), missTop = miss.filter((a) => +a.pc === top).length;
        const heavy = (mc.length >= R.sameMinMc && share >= R.sameShare) || best >= R.sameRun;
        same = heavy && miss.length >= R.sameMissMin && missTop / miss.length >= R.sameMissShare;
        if (same) { signs.push("same"); reasons.push("Picked the " + ordinal(top) + " choice on " + cnt[top] + " of " + mc.length + " multiple choice questions" + (best >= R.sameRun ? " (" + best + " in a row)" : "") + ", and " + (missTop === miss.length ? "every miss" : missTop + " of " + miss.length + " misses") + " landed on it."); }
    }

    // C. right about as often as blind guessing (supports a flag, never makes one)
    const mcK = mc.filter((a) => a.ok != null);
    if (mcK.length >= R.guessMinMc) {
        const right = mcK.filter((a) => a.ok).length, chance = mcK.reduce((s, a) => s + 1 / +a.nc, 0) / mcK.length;
        if (right / mcK.length <= chance + R.guessOver) { signs.push("guess"); reasons.push("Right on " + right + " of " + mcK.length + " multiple choice questions, about what blind guessing gets."); }
    }

    // D. no real work where work was required (supports a flag)
    const wk = list.filter((a) => a.need && a.w);
    if (wk.length >= R.workMin) {
        const none = wk.filter((a) => a.w.m < R.workMarks).length, scrib = wk.filter((a) => a.w.m < R.workMarks && a.w.s > 0).length;
        if (none / wk.length >= R.workShare) { signs.push("work"); reasons.push("Little or no real work on the pad for " + none + " of " + wk.length + " answers" + (scrib ? " (" + pl(scrib, "scribble", "scribbles") + ")" : "") + "."); }
    }

    // E. quick flips on quizzes and tests (supports a flag)
    const flips = list.filter((a) => +a.qc > 0), flipN = flips.reduce((s, a) => s + (+a.qc || 0), 0);
    if (flipN >= R.flipMin && flips.length >= R.flipQs) { signs.push("flip"); reasons.push("Changed answers again within seconds " + flipN + " times, on " + flips.length + " questions."); }

    const on = (k) => signs.includes(k);
    const flag = (on("rush") && signs.length >= 2) || (on("same") && on("work"));
    return flag ? { signs, reasons, n: list.length } : null;
}

/* ---------- reading what each place already saves ---------- */

/** Vault Raid: a player's first tries (p.lg: { i, ok, y, t, tr?, sv?, w? }; sv: seconds on the student's screen, tr: leaves out a slow-down wait) against the game's questions. needWork: the game's "must show work". */
export function fromVault(lg, qs, needWork) {
    return (lg || []).map((x) => {
        const q = (qs || [])[+x.i]; if (!q) return null;
        const ch = Array.isArray(q.ch) && q.ch.length >= 2 ? q.ch : null;
        return { t: x.sv != null ? +x.sv : x.tr != null ? +x.tr : x.t != null ? +x.t : null, ok: !!x.ok, wd: wordsIn(q.q), pc: ch ? choiceAt(x.y, ch) : -1, nc: ch ? ch.length : 0, w: inkRead(x.w), need: !!needWork && x.w != null, qc: 0 };
    }).filter(Boolean);
}
/** Practice and corrections: a student's log (lg: { k, i, y, o, t, wd?, pc?, nc?, w?, nw? }). Stuck (o 3) isn't an answer. */
export function fromLog(lg) {
    return (lg || []).filter((x) => x && (+x.o === 0 || +x.o === 1)).map((x) => ({
        t: x.t != null ? +x.t : null, ok: +x.o === 1, wd: x.wd != null ? +x.wd : null,
        pc: x.pc != null ? +x.pc : -1, nc: x.nc != null ? +x.nc : 0, w: inkRead(x.w), need: !!x.nw, qc: 0,
    }));
}
/** Quizzes and tests: the saved answers (ans: { k: { i, y, at, s?, wd?, pc?, nc?, w?, nw?, qc? } }) and the scored parts
    (assignCore scoreRows: { y, ok, pts, w, ov? }). */
export function fromTest(ans, parts) {
    return Object.entries(ans || {}).filter(([, a]) => a && a.y).map(([k, a]) => {
        const x = (parts || [])[+k];
        return {
            t: a.s != null ? +a.s : null, ok: !x ? null : x.ov ? +x.pts > 0 : !!x.ok || +x.pts > 0,   // part credit is not a miss wd: a.wd != null ? +a.wd : null,
            pc: a.pc != null ? +a.pc : -1, nc: a.nc != null ? +a.nc : 0, w: inkRead(a.w), need: !!a.nw, qc: +a.qc || 0,
        };
    });
}

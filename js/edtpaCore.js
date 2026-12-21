/* ==========================================
   Anchor Board — edTPA evidence rules (edtpa.html, Dec 21, 2026). Pure: no page, no network.
   Eddie: "build things inside of anchor board that will be helpful for me when I am completing edTPA" (regular
   edTPA, Secondary Mathematics, an 8th grade class).

   It gathers evidence that already exists: the lessons, one whole-class test, and three students' work with the
   feedback he sent. It never writes commentary, never suggests a lesson, question type or student, and never says
   what the results mean: edTPA wants those choices and words to be the candidate's own.
   Student names stay on his screen. Nothing made for the printed packet holds one.
========================================== */
import * as C from "./assignCore.js?v=51";

export const MIN_LESSONS = 3, MAX_LESSONS = 5;
export const KINDS = [{ v: "c", label: "Concept" }, { v: "p", label: "Procedure" }, { v: "r", label: "Reasoning" }];
export const LETTERS = ["A", "B", "C"];
const str = (x, n) => String(x == null ? "" : x).slice(0, n), obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});

/** The saved document (teacher/{uid}/edtpa/main) made safe. seg: "week7|0"; tags: { asgId: { question: kind } };
    focus: { "asgId|period": [student key x3] }; mats: { "week7|notes0": 0 | 1 } (only what he changed). */
export function cleanDoc(raw) {
    const d = obj(raw), tags = {}, focus = {}, mats = {};
    Object.entries(obj(d.tags)).forEach(([id, t]) => { const o = {}; Object.entries(obj(t)).forEach(([k, v]) => { if (/^\d+$/.test(k) && KINDS.some((x) => x.v === v)) o[k] = v; }); tags[id] = o; });
    Object.entries(obj(d.focus)).forEach(([k, l]) => { if (Array.isArray(l)) focus[k] = LETTERS.map((_, i) => str(l[i], 60)); });
    Object.entries(obj(d.mats)).forEach(([k, v]) => { mats[str(k, 60)] = v ? 1 : 0; });
    return { v: 1, per: str(d.per, 12), seg: [...new Set((Array.isArray(d.seg) ? d.seg : []).map((x) => str(x, 40)))].filter((x) => /^[\w-]+\|[0-4]$/.test(x)).slice(0, MAX_LESSONS), asg: str(d.asg, 60), tags, focus, mats };
}

/* ---------- 1. lessons ---------- */
/** Every school day of a class's weeks, oldest first. plans: { weekId: plan doc }; schoolDay(iso) -> bool. */
export function lessonsOf(weeks, plans, cid, schoolDay) {
    const out = [];
    (weeks || []).forEach((w) => {
        const c = w && w.classes && w.classes[cid], m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((w && w.monday) || ""); if (!c || !m) return;
        const pc = obj(obj(obj(plans)[w.id]).classes)[cid] || {};
        (c.days || []).forEach((d, i) => {
            const t = new Date(+m[1], +m[2] - 1, +m[3] + i, 12), iso = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
            if (!d || (schoolDay && !schoolDay(iso))) return;
            const pd = (pc.day || [])[i] || {}, own = Array.isArray(pd.stds) ? pd.stds : pd.std ? [pd.std] : [];
            out.push({ id: w.id + "|" + i, week: w, i, iso, label: w.label || w.id, short: d.short || d.agendaLine || (d.agenda || [])[0] || "", lt: d.lt || "", agenda: d.agenda || [], supplies: d.supplies || [],
                stds: own.length ? own : pc.standards || [], own: own.length > 0 });
        });
    });
    return out.sort((a, b) => a.iso.localeCompare(b.iso));
}
/** { n, ok, gap, say } for the picked lessons: 3 to 5, with no school day of this class skipped between them. */
export function checkRun(seg, all) {
    const at = seg.map((id) => all.findIndex((x) => x.id === id)).filter((x) => x >= 0).sort((a, b) => a - b), n = at.length;
    const gap = n > 1 && at[n - 1] - at[0] !== n - 1;
    return { n, gap, ok: n >= MIN_LESSONS && n <= MAX_LESSONS && !gap,
        say: !n ? "Pick 3 to 5 lessons in a row." : gap ? "There's a school day between these that isn't picked. edTPA asks for lessons in a row." : n < MIN_LESSONS ? "Pick " + (MIN_LESSONS - n) + " more. edTPA asks for 3 to 5 in a row." : n + " lessons in a row." };
}

/* ---------- 2. the whole-class test ---------- */
/** Tests one period took as a class: not practice, corrections, drafts, follow-up groups or one-student checks. */
export const testsFor = (index, per) => (index || []).filter((m) => m && m.id && C.isTest(m.type) && m.status !== "draft" && !m.removed && !m.only && !m.grp && (m.periods || []).includes(per)).sort((a, b) => (b.opened || b.at || 0) - (a.opened || a.at || 0));
const NO_ANSWER = new Set(["Missed in the other app", "Missed on the paper test"]);   // js/extTest.js: right or wrong is known, their answer isn't
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const norm = (y) => String(y).replace(/\s+/g, " ").trim();

/** One period's first-try results, by question. rows: scored rows (asgSync scoreDef); tags: { question: kind }.
    Only students who finished count, and every number carries how many students are behind it. No names come back. */
export function analyze(def, rows, per, tags) {
    const mine = (rows || []).filter((r) => r.per === per && C.finished(def, r)), n = mine.length, open = (rows || []).filter((r) => r.per === per && r.started && !C.finished(def, r)).length;
    const shown = mine.map((r) => C.shownFor(def, r));
    const qs = (def.skills || []).map((sk, k) => {
        const wrong = new Map(), vers = new Set(shown.map((s) => s[k]).filter((i) => i >= 0)); let right = 0, part = 0, blank = 0, unseen = 0;
        mine.forEach((r, j) => {
            const x = r.parts[k] || {}; if (x.ov ? x.pts >= x.w : x.ok) { right++; return; }
            if (x.ov && x.pts > 0) part++;
            const y = norm(x.y || ""); if (!y) { blank++; return; } if (NO_ANSWER.has(y)) { unseen++; return; }
            if (x.ok) return;   // the answer was right; he took points off by hand
            const id = shown[j][k] + "|" + y.toLowerCase(), w = wrong.get(id) || { y, i: shown[j][k], n: 0 }; w.n++; wrong.set(id, w);
        });
        const list = [...vers], it = list.length ? C.itemAt(sk, list[0]) : null;
        return { k, std: sk.std || "", w: +sk.w || 1, bonus: C.isBonus(sk), kind: (tags || {})[k] || "", item: it, versions: list.length, n, right, part, blank, unseen, pct: n ? right / n : null,
            wrong: [...wrong.values()].sort((a, b) => b.n - a.n || a.y.localeCompare(b.y)) };
    });
    const reg = qs.filter((q) => !q.bonus), kinds = KINDS.map((x) => { const l = reg.filter((q) => q.kind === x.v); return Object.assign({ qs: l.length, pct: l.length && n ? mean(l.map((q) => q.pct)) : null }, x); });
    const g = mine.map((r) => r.grade), band = { top: 0, mid: 0, low: 0 }; g.forEach((x) => { band[C.followBand(x).v]++; });
    // after corrections: the same students, from the summary saved on the test (fx is there only for students who corrected)
    const fx = new Map(((def.res && def.res.rows) || []).filter((r) => r && r.per === per && r.fx != null).map((r) => [C.markKey(r), +r.fx]));
    const after = mine.map((r) => Math.max(r.grade, fx.get(C.markKey(r)) || 0)), up = after.filter((x, i) => x > g[i] + 1e-3).length;
    return { n, open, avg: mean(g), band, qs, kinds, untagged: reg.filter((q) => !q.kind).length, after: up ? { avg: mean(after), up } : null };
}

/* ---------- 3. focus students ---------- */
/** First names on a list swapped for [name], as whole capitalised words, so a note can be printed. */
export function scrub(text, names) {
    let out = String(text || "");
    [...new Set((names || []).map((n) => String(n || "").trim().split(/\s+/)[0]).filter((n) => n.length > 1))].sort((a, b) => b.length - a.length).forEach((n) => {
        const cap = n[0].toUpperCase() + n.slice(1), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        out = out.replace(new RegExp("(?<![\\p{L}\\p{N}])(?:" + esc(cap) + "|" + esc(n.toUpperCase()) + ")(?:\\s\\p{Lu}[\\p{L}]?\\.)?(?![\\p{L}\\p{N}])", "gu"), "[name]");
    });
    return out;
}
/** The newest entry per key from a student's devices (their work, or the notes sent to them). */
export function newest(docs, field) {
    const out = {}; (docs || []).forEach((d) => Object.entries(obj(d && d[field])).forEach(([k, v]) => { if (v && (!out[k] || (+v.at || 0) > (+out[k].at || 0))) out[k] = v; })); return out;
}
/** One student's test, question by question, with what was sent to them. T: { def, row, w, m }; F (corrections, or null): the
    same plus sb. Work and notes are keyed "question_problem". */
export function studentWork(T, F) {
    const shown = C.shownFor(T.def, T.row), at = (o, k, i) => obj(o)[k + "_" + i] || null, last = (o, k) => Object.entries(obj(o)).filter(([x]) => x.split("_")[0] === String(k)).map(([, v]) => v).sort((a, b) => (+b.at || 0) - (+a.at || 0));
    return T.def.skills.map((sk, k) => {
        const x = T.row.parts[k] || {}, y = norm(x.y || ""), fb = [], add = (where, e) => { if (e && e.t && !e.off) fb.push({ where, t: e.t, at: +e.at || 0 }); };
        add("On the test", at(T.m, k, shown[k]) || last(T.m, k)[0]);
        const fix = F && F.row ? (F.row.parts || []).find((p) => p.k === k) : null;
        if (F) { last(F.m, k).forEach((e) => add("On the corrections", e)); add("Sent back", obj(F.sb)[k]); }
        const why = F && F.row ? C.whyOf(F.row.ans, k) : null;
        return { k, std: sk.std || "", item: C.itemAt(sk, shown[k]), y: NO_ANSWER.has(y) ? "" : y, unseen: NO_ANSWER.has(y), ok: x.ov ? x.pts >= x.w : !!x.ok, pts: x.pts || 0, w: x.w || 1,
            work: at(T.w, k, shown[k]), fixWork: F ? last(F.w, k)[0] || null : null, fixed: fix ? !!(fix.ok || fix.mastered) : null, fb: fb.sort((a, b) => a.at - b.at), why: why ? { c: C.whyText(why.c), t: String(why.t || "") } : null };
    });
}

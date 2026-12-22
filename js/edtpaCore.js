/* ==========================================
   Anchor Board — edTPA evidence rules (edtpa.html, Dec 21, 2026). Pure: no page, no network.
   Eddie: "build things inside of anchor board that will be helpful for me when I am completing edTPA" (regular
   edTPA, Secondary Mathematics, an 8th grade class).

   It gathers evidence that already exists: the lessons, one whole-class test, and three students' work with the
   feedback he sent. It never writes commentary, never suggests a lesson, question type or student, and never says
   what the results mean: edTPA wants those choices and words to be the candidate's own.
   Student names stay on his screen. Nothing made for the printed packet holds one.
========================================== */
import * as C from "./assignCore.js?v=52";

export const MIN_LESSONS = 3, MAX_LESSONS = 5;
export const KINDS = [{ v: "c", label: "Concept" }, { v: "p", label: "Procedure" }, { v: "r", label: "Reasoning" }];
export const LETTERS = ["A", "B", "C"];
const str = (x, n) => String(x == null ? "" : x).slice(0, n), obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});

export const MAX_WORDS = 12, MAX_CLIPS = 2, MAX_NOTES = 40, PERM = ["sent", "yes", "no"];
/** Key words: trimmed, no repeats (capitals don't count), at most MAX_WORDS. */
export function cleanWords(l) { const seen = new Set(); return (Array.isArray(l) ? l : []).map((x) => str(x, 40).replace(/\s+/g, " ").trim()).filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, MAX_WORDS); }
/** The saved document (teacher/{uid}/edtpa/main) made safe. seg: "week7|0"; tags: { asgId: { question: kind } };
    focus: { "asgId|period": [student key x3] }; mats: { "week7|notes0": 0 | 1 } (only what he changed).
    again: { asgId: the later test }; words: the key words he picked; used: { "asgId|period": { student key: [words he
    marked as used] } };
    les: { "week7|0": { t, lt } } a title or learning target he retyped for the packet (the saved week never changes);
    perm: { period: { sent, yes, no } } counts only; clips: up to 2 { id, les, a, b (as typed), n: [{ t, x }] }. */
export function cleanDoc(raw) {
    const d = obj(raw), tags = {}, focus = {}, mats = {}, again = {}, used = {}, words = cleanWords(d.words);
    Object.entries(obj(d.tags)).forEach(([id, t]) => { const o = {}; Object.entries(obj(t)).forEach(([k, v]) => { if (/^\d+$/.test(k) && KINDS.some((x) => x.v === v)) o[k] = v; }); tags[id] = o; });
    Object.entries(obj(d.focus)).forEach(([k, l]) => { if (Array.isArray(l)) focus[k] = LETTERS.map((_, i) => str(l[i], 60)); });
    Object.entries(obj(d.mats)).forEach(([k, v]) => { mats[str(k, 60)] = v ? 1 : 0; });
    Object.entries(obj(d.again)).forEach(([k, v]) => { if (v && typeof v === "string") again[k] = str(v, 60); });
    Object.entries(obj(d.used)).forEach(([k, o]) => { used[k] = {}; Object.entries(obj(o)).forEach(([who, l]) => { used[k][who] = cleanWords(l); }); });
    const les = {}; Object.entries(obj(d.les)).forEach(([k, o]) => { les[str(k, 40)] = { t: str(obj(o).t, 120), lt: str(obj(o).lt, 300) }; });
    const perm = {}; Object.entries(obj(d.perm)).forEach(([p, o]) => { perm[str(p, 12)] = Object.fromEntries(PERM.map((k) => [k, Math.max(0, Math.min(99, Math.round(+obj(o)[k]) || 0))])); });
    const clips = (Array.isArray(d.clips) ? d.clips : []).slice(0, MAX_CLIPS).map((c, i) => ({ id: str(obj(c).id || "c" + i, 20), les: str(obj(c).les, 40), a: str(obj(c).a, 10), b: str(obj(c).b, 10), n: (Array.isArray(obj(c).n) ? c.n : []).slice(0, MAX_NOTES).map((x) => ({ t: str(obj(x).t, 10), x: str(obj(x).x, 400) })) }));
    return { v: 1, per: str(d.per, 12), seg: [...new Set((Array.isArray(d.seg) ? d.seg : []).map((x) => str(x, 40)))].filter((x) => /^[\w-]+\|[0-4]$/.test(x)).slice(0, MAX_LESSONS), asg: str(d.asg, 60), tags, focus, mats, again, words, used, les, perm, clips };
}

/* ---------- 1. lessons ---------- */
/** Every school day of a class's weeks, oldest first. plans: { weekId: plan doc }; schoolDay(iso) -> bool; fix: his own
    titles and targets (cleanDoc's les), used over the plan's when they aren't blank. */
export function lessonsOf(weeks, plans, cid, schoolDay, fix) {
    const out = [];
    (weeks || []).forEach((w) => {
        const c = w && w.classes && w.classes[cid], m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((w && w.monday) || ""); if (!c || !m) return;
        const pc = obj(obj(obj(plans)[w.id]).classes)[cid] || {};
        (c.days || []).forEach((d, i) => {
            const t = new Date(+m[1], +m[2] - 1, +m[3] + i, 12), iso = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
            if (!d || (schoolDay && !schoolDay(iso))) return;
            const pd = (pc.day || [])[i] || {}, own = Array.isArray(pd.stds) ? pd.stds : pd.std ? [pd.std] : [];
            const my = obj(obj(fix)[w.id + "|" + i]);
            out.push({ id: w.id + "|" + i, week: w, i, iso, label: w.label || w.id, short: d.short || d.agendaLine || (d.agenda || [])[0] || "", lt: (my.lt || "").trim() || d.lt || "",
                title: (my.t || "").trim() || d.agendaLine || (d.notes || {}).title || d.short || (d.agenda || [])[0] || "Lesson", plan: { t: d.agendaLine || (d.notes || {}).title || d.short || (d.agenda || [])[0] || "Lesson", lt: d.lt || "" }, agenda: (d.agenda || []).map((a) => ((my.t || "").trim() && a && String(d.agendaLine || "").startsWith(a) ? my.t.trim() : a)), supplies: d.supplies || [],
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
            // a worded answer means the same whatever numbers they had; a number only means something beside its own question
            const words = /\p{L}{3}/u.test(y), id = (words ? "" : shown[j][k] + "|") + y.toLowerCase(), w = wrong.get(id) || { y, i: shown[j][k], n: 0, item: words ? null : C.itemAt(sk, shown[j][k]) }; w.n++; wrong.set(id, w);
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

/** "4 students" when a test went to a few picked students, not the class; "" otherwise. m.pick: how many were picked, all periods together. */
export function fewOf(m, rosters) { const all = (m.periods || []).reduce((n, p) => n + (obj(rosters)[p] || []).filter(Boolean).length, 0); return +m.pick > 0 && all && +m.pick < all / 2 ? m.pick + (+m.pick === 1 ? " student" : " students") : ""; }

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

/* ---------- 4. after reteaching ---------- */
/** Later tests and quizzes this period took, newest first. One made for some students counts: a reteach is often for a few. */
export const laterTests = (index, per, base) => { const t0 = base ? +base.opened || +base.at || 0 : 0; return (index || []).filter((m) => m && base && m.id && m.id !== base.id && C.isTest(m.type) && m.status !== "draft" && !m.removed && (m.periods || []).includes(per) && (+m.opened || +m.at || 0) > t0).sort((a, b) => (+b.opened || +b.at || 0) - (+a.opened || +a.at || 0)); };
/** The same students on the same standards, first try on both. Only standards both tests have, only students who finished
    both, bonus questions left out. who: { student key: { a, b } } stays on the page; everything else is counts. */
export function compare(defA, rowsA, defB, rowsB, per) {
    const has = (d) => new Set((d.skills || []).filter((sk) => sk.std && !C.isBonus(sk)).map((sk) => sk.std)), B = has(defB), stds = [...has(defA)].filter((x) => B.has(x)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const done = (d, rows) => new Map((rows || []).filter((r) => r.per === per && C.finished(d, r)).map((r) => [C.markKey(r), r])), a = done(defA, rowsA), b = done(defB, rowsB), both = [...a.keys()].filter((k) => b.has(k));
    const pct = (d, r, set) => { let got = 0, of = 0; d.skills.forEach((sk, k) => { if (C.isBonus(sk) || !set.includes(sk.std)) return; const w = +sk.w || 1; of += w; got += Math.min(w, (r.parts[k] || {}).pts || 0); }); return of ? got / of : 0; };
    const count = (d, x) => d.skills.filter((sk) => sk.std === x && !C.isBonus(sk)).length, who = {}; both.forEach((k) => { who[k] = { a: pct(defA, a.get(k), stds), b: pct(defB, b.get(k), stds) }; });
    const v = Object.values(who), n = stds.length ? both.length : 0;
    return { n, stds: stds.map((x) => ({ std: x, qa: count(defA, x), qb: count(defB, x), a: n ? mean(both.map((k) => pct(defA, a.get(k), [x]))) : null, b: n ? mean(both.map((k) => pct(defB, b.get(k), [x]))) : null })),
        a: n ? mean(v.map((x) => x.a)) : null, b: n ? mean(v.map((x) => x.b)) : null, up: v.filter((x) => x.b > x.a + 1e-9).length, same: v.filter((x) => Math.abs(x.b - x.a) <= 1e-9).length, down: v.filter((x) => x.b < x.a - 1e-9).length,
        only: { a: a.size - both.length, b: b.size - both.length }, who };
}
/** What he wrote about reteaching in the after-class log (STEM Evidence, teacher/{uid}/evidence/{day}: ev.log_<period>.f).
    docs: { day: document }. His words only; "Nothing today" and removed logs are left out. */
export function reteachNotes(docs, per) {
    const out = [];
    Object.entries(obj(docs)).forEach(([day, d]) => Object.values(obj(obj(d).ev)).forEach((e) => { if (!e || e.x || e.k !== "log" || e.p !== per) return; const f = obj(e.f), t = str(f.reteach, 2000).trim(); if (!t || /^nothing( today)?\.?$/i.test(t)) return;
        out.push({ day, t, when: str(f.when, 300).trim(), who: str(f.who, 300).trim(), topic: str(e.topic, 200), std: str(e.std, 120) }); }));
    return out.sort((a, b) => a.day.localeCompare(b.day));
}

/* ---------- 5. key words ---------- */
/** Everything one student typed in their own words: answers to questions with no choices, and what they wrote on
    corrections. Handwriting can't be read here, and a tapped choice isn't their wording. */
export function typedText(def, row, fixRow) {
    const shown = C.shownFor(def, row), out = [];
    def.skills.forEach((sk, k) => { const it = C.itemAt(sk, shown[k]), y = norm((row.parts[k] || {}).y || ""); if (y && !NO_ANSWER.has(y) && it && !((it.ch || []).length >= 2)) out.push(y);
        const w = fixRow ? C.whyOf(fixRow.ans, k) : null; if (w && w.t) out.push(norm(w.t)); });
    return out.filter((t) => /\p{L}{2}/u.test(t));   // numbers and "x = 4" aren't words
}
/** Is this word in what they typed? Whole words, any capitals, a plain plural counts; symbols match with spaces ignored. */
export function usesWord(texts, word) {
    const w = norm(word).toLowerCase(); if (!w) return false;
    if (!/^[\p{L}][\p{L}\s'’-]*$/u.test(w)) { const flat = w.replace(/\s/g, ""); return texts.some((t) => t.toLowerCase().replace(/\s/g, "").includes(flat)); }
    const stem = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/s$/, ""), re = new RegExp("(?<![\\p{L}-])" + stem + "(?:s|es)?(?![\\p{L}-])", "iu"); return texts.some((t) => re.test(norm(t)));
}

/* ---------- 6. video ---------- */
/** Permission forms for one period, counts only. size: students on the class list. */
export function permCounts(p, size) {
    const o = Object.assign({ sent: 0, yes: 0, no: 0 }, p), back = o.yes + o.no, sent = Math.max(o.sent, 0);
    return { sent, yes: o.yes, no: o.no, out: Math.max(0, sent - back), say: back > sent ? "More forms are back than you sent. Check the counts." : size && sent > size ? "You sent more forms than there are students on this class list." : size && sent < size ? (size - sent) + " of " + size + " students haven't been sent a form." : "" };
}
/** A time in the recording, in seconds: "12:30", "1:02:30", or 12 for 12 minutes. null when it can't be read. */
export function secsOf(t) {
    const s = String(t || "").trim(); if (/^\d{1,3}$/.test(s)) return +s * 60; const m = /^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})$/.exec(s); if (!m || +m[3] > 59 || (m[1] && +m[2] > 59)) return null; return (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3];
}
export const clockOf = (n) => { const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = ("0" + (n % 60)).slice(-2); return h ? h + ":" + ("0" + m).slice(-2) + ":" + s : m + ":" + s; };
/** One clip's length in seconds, or null, and what's wrong with its times. */
export function clipLen(c) {
    const a = secsOf(c.a), b = secsOf(c.b); if (a == null || b == null) return { n: null, say: (c.a.trim() && a == null) || (c.b.trim() && b == null) ? "Write times like 12:30." : "" };
    return b > a ? { n: b - a, say: "" } : { n: null, say: "The end has to come after the start." };
}
/** All clips against the handbook: 1 or 2 clips, 3 to 15 minutes in all. */
export function clipsTotal(clips) {
    const l = (clips || []).map((c) => clipLen(c).n), n = l.reduce((s, x) => s + (x || 0), 0), all = l.length > 0 && l.every((x) => x != null);
    return { n, all, ok: all && n >= 180 && n <= 900, say: !l.length ? "" : !all ? "Add a start and an end for each clip." : n < 180 ? "That's under 3 minutes. edTPA takes 3 to 15 minutes in all." : n > 900 ? "That's over 15 minutes. edTPA takes 3 to 15 minutes in all." : "That fits edTPA's 3 to 15 minutes." };
}
/** Notes in the order they happen; a note whose time can't be read goes last. */
export const notesInOrder = (c) => (c.n || []).filter((x) => x.x.trim() || x.t.trim()).map((x, i) => [x, secsOf(x.t), i]).sort((a, b) => (a[1] == null ? 1e9 : a[1]) - (b[1] == null ? 1e9 : b[1]) || a[2] - b[2]).map(([x]) => x);

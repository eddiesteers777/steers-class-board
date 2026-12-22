/* ==========================================
   Anchor Board — STEM Evidence rules (evidence.html, Dec 21, 2026). Pure: no page, no network.

   One document per day: teacher/{uid}/evidence/{YYYY-MM-DD} = { day, v: 1, ev: { id: ENTRY } }, merged one entry at a
   time, so two devices never write over each other. Undo and delete leave a marker (x: 1) with the words emptied.
   ENTRY = { k, at, p (period), topic, std ("8.13, 8.15"), src, run (the live capture it belongs to), … }
   src, always one of three: "app" = Recorded by app (a score or result the site already had),
     "me" = Entered by me (every tap and every word is the teacher's), "plan" = Planned only,
     "obs" = Entered by observer (a colleague's capture from observe.html, once the teacher adds it; by = their role).
   Where an entry comes from saved scores it also keeps sets: [{ id, asg, date }] (the Class Data set and its assignment).
   seg is free for an optional tag that groups a run of lessons later; nothing writes it yet.
   Seats are saved as seat ids from the seating chart, never as names. No certificate names or numbers live here.
========================================== */
export const SRC = { app: "Recorded by app", me: "Entered by me", plan: "Planned only", obs: "Entered by observer" };
export const RUN_MIN = 20, CHECK_MIN = 3, RESP_MAX = 10;

/* The live tools, in the order they show. */
export const TOOLS = [
    { id: "block", label: "Roadblock" },
    { id: "check", label: "Student talk check" },
    { id: "group", label: "Group work" },
    { id: "tech", label: "Tech problem" },
    { id: "act", label: "Activity type" },
    { id: "wait", label: "Wait time" },
    { id: "q", label: "Question level" },
    { id: "seat", label: "Who answered" },
    { id: "resp", label: "Response + follow-up" },
    { id: "exp", label: "Explanation" }
];
export const KIND = Object.assign(Object.fromEntries(TOOLS.map((t) => [t.id, t.label])), { run: "Live capture", note: "Note", log: "After class", score: "Scores", wrong: "Wrong answers", again: "After a reteach", live: "Live notes" });
export const HOW = ["Asked a question", "Gave a hint", "Showed an example", "Used a visual or tool", "Paired them up", "Gave them time", "Retaught it"];
export const FORMAT = [["pairs", "In pairs"], ["groups", "In groups"], ["class", "Whole class"]];
export const GROUP = [["roles", "Roles being used"], ["collab", "Working together"], ["conflict", "Conflict I helped with"]];
export const FIX = ["Went over the roles", "Had them talk it out", "Moved a student", "Reset the task"];
export const ACT = [["explore", "Exploration"], ["teach", "Teacher delivery"], ["practice", "Practice"]];
export const LEVEL = [["1", "Recall"], ["2", "Skill"], ["3", "Strategic"], ["4", "Extended"]];   // depth of knowledge 1 to 4
export const SAID = ["Right, explained it", "Right, no reason", "Partly right", "Wrong", "Asked a question"];
export const FOLLOW = ["Asked why", "Asked for another way", "Asked another student", "Restated it", "Gave a hint", "Told the answer"];
export const EXP = [["claim", "Claim"], ["ev", "Evidence"], ["reason", "Reasoning"], ["crit", "Critique"]];
/* The after-class questions, in the teacher's order. chips: one-tap answers. */
export const ASK = [
    { id: "check", label: "What did you check?", chips: ["Bellringer", "Exit ticket", "Whiteboards", "Questions in class", "Vault Raid", "Quiz", "Test"] },
    { id: "show", label: "What did it show?", chips: ["Most had it", "About half had it", "Most did not have it"] },
    { id: "reteach", label: "What did you reteach?", chips: ["Nothing today"] },
    { id: "when", label: "When?", chips: ["Right then", "Later in class", "Next day"], half: 1 },
    { id: "who", label: "To whom?", chips: ["Whole class", "Small group", "One student"], half: 1 },
    { id: "had", label: "What did students who had it do?", chips: ["Harder problems", "Helped a partner", "Moved on", "Same practice"] },
    { id: "wrong", label: "What went wrong?", chips: ["Nothing", "Ran out of time", "Tech problem"] },
    { id: "change", label: "What would you change?", chips: ["Nothing", "More time", "Smaller steps"] }
];

const str = (x, n) => String(x == null ? "" : x).slice(0, n), num = (v) => typeof v === "number" && isFinite(v);
const nameOf = (list, id) => (list.find((x) => x[0] === id) || [])[1] || "";
export const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
export const isoOf = (d = new Date()) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** A day's document as a list, oldest first; removed and unknown entries are left out. */
export function entriesOf(doc) {
    const ev = (doc && doc.ev) || {};
    return Object.entries(ev).filter(([, e]) => e && !e.x && KIND[e.k] && num(e.at)).map(([id, e]) => Object.assign({}, e, { id, src: SRC[e.src] ? e.src : "me", p: str(e.p, 20), topic: str(e.topic, 200), std: str(e.std, 120) }))
        .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}
/** What an undone or deleted entry is saved as: the marker, with every word it held emptied. */
export function removed(e) {
    const blank = (v) => (typeof v === "string" ? "" : Array.isArray(v) ? [] : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)])) : v);
    return Object.assign(blank(e), { k: e.k, p: e.p, src: e.src, x: 1 });
}

/** What one top-level entry says, as [{ t, src }]: the same words in the log and in an export. kids: a capture's taps. */
export function entryLines(e, kids) {
    const out = [], add = (t, src) => { if (String(t || "").trim()) out.push({ t: String(t).trim(), src: src || e.src }); };
    if (e.k === "run") { runLines(e, kids || []).forEach((l) => add(l.t)); (kids || []).filter((x) => x.k === "note").forEach((x) => add("Note: " + x.t)); }
    else if (e.k === "log") ASK.forEach((a) => { const v = String((e.f || {})[a.id] || "").trim(); if (v) add(a.label + " " + v); });
    else if (e.k === "live") { liveLines(e).forEach((t) => add(t)); add(e.t); }
    else lineOf(e).split("\n").forEach((t) => add(t));
    (e.pre || []).forEach((p) => add(p.t + (p.was === "plan" ? ", planned, and I confirmed it happened" : ""), SRC[p.src] ? p.src : "me"));
    return out;
}
/** A day's entries as the log shows them: [{ e, kids }], captures holding their own taps, empty logs left out. */
export function grouped(list) {
    const runs = new Set(list.filter((e) => e.k === "run").map((e) => e.id));
    return list.filter((e) => (e.k === "run" || !e.run || !runs.has(e.run)) && (e.k !== "log" || hasLog(e) || (e.pre || []).length)).map((e) => ({ e, kids: e.k === "run" ? list.filter((x) => x.run === e.id && x.k !== "run") : null }));
}

/* ---------- clock ---------- */
export const minsOf = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
/** Today's bell times from settings/bells (same rule as Home: today's pick, then the day's schedule, then Regular). */
export function bellsOn(doc, day) {
    const d = doc || {}, has = (id) => id === "regular" || (d.schedules && d.schedules[id]);
    const id = d.today && d.today.date === day && has(d.today.id) ? d.today.id : d.days && has(d.days[day]) && d.days[day] ? d.days[day] : "regular";
    return id === "regular" ? d.periods || {} : d.schedules[id].periods || {};
}
/** The period the clock is in, or "" (between classes, or bell times not set). */
export function periodAt(bells, order, now = new Date()) {
    const n = now.getHours() * 60 + now.getMinutes();
    return order.find((p) => { const b = bells[p], s = b && minsOf(b.start), e = b && minsOf(b.end); return s != null && e != null && b.start && b.end && n >= s && n < e; }) || "";
}
export const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };
/** How many every-3-minute checks have come up. */
export const checksDue = (start, now) => Math.max(0, Math.floor((now - start) / (CHECK_MIN * 60000)));

/* ---------- counts ---------- */
const one = (v) => String(Math.round(v * 10) / 10);
const minutes = (ms) => { const n = one((ms || 0) / 60000); return n + (n === "1" ? " minute" : " minutes"); };
const plural = (n, w, many) => n + " " + (n === 1 ? w : many || w + "s");
const tally = (list) => { const m = new Map(); list.forEach((x) => { if (x) m.set(x, (m.get(x) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + " " + n).join(", "); };
export const studentMinutes = (e) => (num(e.ms) && num(e.n) ? (e.ms / 60000) * e.n : 0);
/** Different seats that answered, out of the students there. */
export function responding(list, of) {
    const n = new Set(list.filter((e) => e.k === "seat" && e.seat).map((e) => e.seat)).size;
    return { n, of: of > 0 ? Math.max(of, n) : 0, pct: of > 0 ? Math.round((n / Math.max(of, n)) * 100) : null };
}
/** The app's own words for an observer's capture: the teacher is someone else. Never used on words a person typed. */
const third = (t) => t.replace("How I responded", "How the teacher responded").replace("How I helped", "How the teacher helped").replace("Conflict I helped with", "Conflict the teacher helped with").replace("after my question", "after the teacher's question").replace("My follow-up", "The teacher's follow-up").replace("Timed by my taps", "Timed by the observer's taps").replace(/(^|\. )I (?=[a-z])/g, "$1The teacher ");
/** One live capture in plain sentences: counts only, with the number behind every average. */
export function runLines(run, list) {
    const by = (k) => list.filter((e) => e.k === k), out = [], add = (k, t) => out.push({ k, t: run.src === "obs" ? third(t) : t });
    const b = by("block"), c = by("check"), g = by("group"), t = by("tech"), a = by("act"), w = by("wait"), q = by("q"), s = by("seat"), r = by("resp"), x = by("exp");
    if (b.length) add("block", plural(b.length, "roadblock") + "." + (b.some((e) => (e.how || []).length) ? " How I responded: " + tally(b.flatMap((e) => e.how || [])) + "." : ""));
    if (c.length) {
        const yes = c.filter((e) => e.fmt !== "no"), known = yes.filter((e) => e.ac === 0 || e.ac === 1);
        add("check", "Students were interacting in " + yes.length + " of " + plural(c.length, "check") + (yes.length ? " [" + tally(yes.map((e) => nameOf(FORMAT, e.fmt).toLowerCase())) + "]" : "") + "." + (known.length ? " The talk was about math in " + known.filter((e) => e.ac).length + " of " + known.length + "." : "") + (run.due > c.length ? " " + (run.due - c.length) + " of " + run.due + " checks were not answered." : ""));
    }
    if (g.length) add("group", "Group work seen: " + tally(g.map((e) => nameOf(GROUP, e.g))) + "." + (g.some((e) => (e.how || []).length) ? " How I helped: " + tally(g.flatMap((e) => e.how || [])) + "." : ""));
    if (t.length) add("tech", plural(t.length, "tech problem") + ", " + minutes(t.reduce((n, e) => n + (e.ms || 0), 0)) + ", " + one(t.reduce((n, e) => n + studentMinutes(e), 0)) + " student-minutes lost [minutes x students affected].");
    if (a.length) add("act", ACT.map(([id, l]) => [l, a.filter((e) => e.a === id).reduce((n, e) => n + (e.ms || 0), 0) / 60000]).filter(([, m]) => m > 0).map(([l, m]) => l + " " + one(m) + " min").join(", ") + ".");
    if (w.length) {
        const f = w.filter((e) => num(e.w1) && !e.no), n = w.filter((e) => num(e.w2)), avg = (l, k) => one(l.reduce((v, e) => v + e[k], 0) / l.length), no = w.filter((e) => e.no).length, bits = [];
        if (f.length) bits.push("after my question " + avg(f, "w1") + " seconds average, " + plural(f.length, "question"));
        if (n.length) bits.push("after a response " + avg(n, "w2") + " seconds average, " + plural(n.length, "response"));
        if (no) bits.push(plural(no, "question") + " got no answer");
        add("wait", "Wait time: " + bits.join("; ") + ". Timed by my taps.");
    }
    if (q.length) add("q", plural(q.length, "question") + " by level: " + LEVEL.map(([id, l]) => [l, q.filter((e) => String(e.lv) === id).length]).filter(([, n]) => n).map(([l, n]) => l + " " + n).join(", ") + ".");
    if (s.length) { const z = responding(s, run.n); add("seat", z.of ? z.n + " of " + z.of + " students answered, " + z.pct + "%. " + plural(s.length, "answer") + " in all." : plural(z.n, "student") + " answered, " + plural(s.length, "answer") + " in all."); }
    if (r.length) add("resp", plural(r.length, "student response") + "." + (r.some((e) => e.f) ? " My follow-up: " + tally(r.map((e) => e.f)) + "." : ""));
    if (x.length) add("exp", plural(x.length, "student explanation") + ": " + EXP.map(([id, l]) => l.toLowerCase() + " in " + x.filter((e) => e[id]).length).join(", ") + ".");
    return out;
}
/** What one entry says, for the log. */
export function lineOf(e) {
    if (e.src === "obs") { const own = str(e.t, 2000).trim(); return [third(lineOf(Object.assign({}, e, { src: "me", t: "" }))), own].filter(Boolean).join(". "); }
    const how = (e.how || []).join(", "), t = str(e.t, 2000).trim(), join = (...l) => l.filter(Boolean).join(". ");
    switch (e.k) {
        case "block": return join("Student hit a roadblock", how && "I " + how.charAt(0).toLowerCase() + how.slice(1), t);
        case "check": return e.fmt === "no" ? "Students were not interacting" : join("Students interacting, " + nameOf(FORMAT, e.fmt).toLowerCase(), e.ac === 1 ? "About math" : e.ac === 0 ? "Not about math" : "", t);
        case "group": return join(nameOf(GROUP, e.g), how, t);
        case "tech": return join(minutes(e.ms) + ", " + plural(e.n || 0, "student") + " affected, " + one(studentMinutes(e)) + " student-minutes", t);
        case "act": return nameOf(ACT, e.a) + ", " + minutes(e.ms);
        case "wait": return e.no ? "No answer after " + one(e.w1) + " seconds" : one(e.w1) + " seconds after my question" + (num(e.w2) ? ", " + one(e.w2) + " seconds after the response" : "");
        case "q": return "Level " + e.lv + ", " + nameOf(LEVEL, String(e.lv)).toLowerCase();
        case "seat": return "A student answered";
        case "resp": return join(e.r, e.f && "Follow-up: " + e.f.charAt(0).toLowerCase() + e.f.slice(1), t);
        case "exp": return join("Heard: " + (EXP.filter(([id]) => e[id]).map(([, l]) => l.toLowerCase()).join(", ") || "nothing marked"), t);
        default: return t;
    }
}
/** A detail the teacher skipped while teaching, as a question to finish after class, or null. */
export function missing(e) {
    if (e.src === "obs") return null;   // an observer's capture stays as they tapped it
    if (e.k === "block" && !(e.how || []).length) return { ask: "How did you respond?", key: "how", opts: HOW, many: 1 };
    if (e.k === "group" && e.g === "conflict" && !(e.how || []).length) return { ask: "How did you help?", key: "how", opts: FIX, many: 1 };
    if (e.k === "resp" && !e.f) return { ask: "What was your follow-up?", key: "f", opts: FOLLOW };
    if (e.k === "check" && e.fmt !== "no" && e.ac !== 0 && e.ac !== 1) return { ask: "Was the talk about math?", key: "ac", opts: ["Yes", "No"] };
    return null;
}
export const logId = (per) => "log_" + String(per).replace(/[^A-Za-z0-9]/g, "");
export const hasLog = (e) => !!e && ASK.some((a) => str((e.f || {})[a.id], 1).trim());
/** Add a one-tap answer to a box, or take it back out. */
export function toggleChip(text, chip) {
    const parts = String(text || "").split(/,\s*/).map((x) => x.trim()).filter(Boolean), at = parts.indexOf(chip);
    if (at >= 0) parts.splice(at, 1); else parts.push(chip);
    return parts.join(", ");
}
export const hasChip = (text, chip) => String(text || "").split(/,\s*/).map((x) => x.trim()).includes(chip);

/** The day's planned topic and standards. week: the approved week file; plan: Plan the Week's document (or null).
    Standards are filled in only when the plan names the day's own, or the lesson has just one; otherwise they are
    offered to tap, because a bellringer mixes in old standards. */
export function planned(week, plan, cls, day) {
    const none = { topic: "", stds: [], offer: [], items: [] }; if (!week || !isDay(day)) return none;
    const i = Math.round((new Date(day + "T12:00:00") - new Date(week.monday + "T12:00:00")) / 864e5), d = i >= 0 && i < 5 && week.classes && week.classes[cls] && week.classes[cls].days && week.classes[cls].days[i]; if (!d) return none;
    const pd = plan && plan.classes && plan.classes[cls] && (plan.classes[cls].day || [])[i], mine = pd ? (pd.stds && pd.stds.length ? pd.stds : pd.std ? [pd.std] : []) : [];
    const seen = [...new Set((d.problems || []).map((p) => p && p.std).filter(Boolean))], stds = mine.length ? mine.map(String) : seen.length === 1 ? seen : [];
    const items = [d.agendaLine || d.title].filter(Boolean).map(String); if ((d.problems || []).length) items.push("Bellringer, " + plural(d.problems.length, "problem"));
    return { topic: str((d.notes && d.notes.title) || d.title || d.short || d.agendaLine, 200), stds, offer: [...new Set(stds.concat(seen))], items };
}

/* ---------- Live notes (js/liveNotes.js), counts only ----------
   When a session closes, its students' names and answers are deleted. This keeps the check-ins as counts. */
/** { day, id, entry } to merge into evidence/{day}, or null when no student answered. H: the session, counts(ci): js/liveNotes.js. */
export function liveEntry(H, counts) {
    const l = ((H && H.past) || []).concat(H && H.ci && !(H.past || []).some((x) => x.n === H.ci.n) ? [H.ci] : []).filter((c) => c && !c.ex);
    const cks = l.map((c) => { const x = counts(c); return { n: c.n, q: str(c.q, 160), std: (/^(.+)-\d+$/.exec(c.id || "") || [])[1] || "", of: x.of, in: x.in, ok: x.ok, no: x.no, again: +c.again || 0, wb: c.wb ? 1 : 0 }; }).filter((x) => x.in > 0);
    if (!cks.length || !num(+H.at) || !H.per) return null; const at = +H.at;
    return { day: isoOf(new Date(at)), id: "live_" + at.toString(36), entry: { k: "live", at, end: Math.max(at, ...l.map((c) => +c.t1 || 0)), p: H.per, topic: str(H.title, 200), std: [...new Set(cks.map((x) => x.std).filter(Boolean))].join(", "), src: "app", cks, t: "" } };
}
/** A saved Live notes session in plain sentences. */
export function liveLines(e) {
    const l = e.cks || [], first = l.filter((x) => !x.again), marked = (x) => x.ok + x.no, out = [plural(first.length, "check-in") + (l.length > first.length ? ", and " + plural(l.length - first.length, "second try", "second tries") + " for students who missed one" : "") + "."];
    l.forEach((x) => out.push((x.again ? "Second try, " : "") + (x.wb || !x.q ? "Blank whiteboard" : x.q.replace(/\(/g, "[").replace(/\)/g, "]")) + ": " + x.in + " of " + x.of + " answered" + (marked(x) ? ", " + x.ok + " of " + marked(x) + " right, " + Math.round((x.ok / marked(x)) * 100) + "%" : ", not marked right or wrong") + "."));
    return out;
}

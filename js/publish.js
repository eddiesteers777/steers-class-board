/* ==========================================
   Focal — Class Pages publishing (Phase 2 of the weekly workflow).
   Approving a week on Week Review copies a STUDENT version of it to the public read-only area
     pub/{uid}/weeks/<weekId>   { id, label, dates, monday, at, classes: { <cls>: student class } }
     pub/{uid}                  { weeks: [{ id, label, dates, monday }], classes: { <cls>: { label, cls } } }
   which class.html shows to students and parents without sign-in. The student version keeps only
   what a student sheet shows: no answers, worked solutions, likely wrong answers, keys, speed dating
   answers or Claude's check stamp (the student homework packet and speed dating cards go as hw / sd), and never any student information (none is in a week file).
   Firestore rules: pub/{uid}/** is readable by anyone and writable only by that teacher.
========================================== */
import { myName, CALERA_NAME } from "./teacherName.js?v=1";
import { weekCodes, familyOf } from "./classFamily.js?v=2";
import { dayStdsInto } from "./classDashCore.js?v=2";   // Dec 15: each day's picked standards on the student week
let ME = CALERA_NAME;   // signs the parent message; the Calera account is Mr. Steers, a new teacher their setup name
myName().then((n) => { ME = n; }).catch(() => {});
const DROP = new Set(["a", "ans", "answer", "answers", "work", "wrong", "key", "checked", "orig", "edited", "speedDating", "exitAnswers", "teacher", "teacherNotes",
    "exitKey", "correct", "fix"]);   // Nov 29: exit ticket answers (site-built notes) and error detective verdicts/fixes were reaching the public copy
const BLANK = new Set(["full"]);   // a guided step's filled-in line: the key only. Kept as "" so the student copy still shows the step's starter line (weekSheets notesSheet).

/** A deep copy with every answer-bearing field removed. */
export function strip(x) {
    if (Array.isArray(x)) return x.map(strip);
    if (!x || typeof x !== "object") return x;
    const out = {};
    for (const [k, v] of Object.entries(x)) if (BLANK.has(k)) out[k] = ""; else if (!DROP.has(k) && !k.startsWith("_")) out[k] = strip(v);
    return out;
}

/* Student copies of the homework packet and the speed dating sheets (Nov 29: the class page prints them).
   Only what the student sheet shows: problem text and the worked example. Never answers, work, likely wrong
   answers, skills, setup or review notes (those stay on the teacher key). The modified homework is not posted. */
const qOnly = (list) => (list || []).filter((p) => p && p.q).map((p) => ({ q: p.q }));
const exOnly = (ex) => (ex && ex.q ? { q: ex.q, steps: (ex.steps || []).slice() } : undefined);
export function hwStudent(h) {
    if (!h || typeof h !== "object" || !(h.days || []).some((d) => (d.problems || []).length)) return undefined;
    return { title: h.title || "", subtitle: h.subtitle || "", directions: h.directions || "", space: h.space, pagePerDay: !!h.pagePerDay,
        days: h.days.map((d) => ({ day: d.day || "", heading: d.heading || "", example: exOnly(d.example), problems: qOnly(d.problems) })) };
}
export function sdStudent(s) {
    if (!s || typeof s !== "object" || !(s.cards || []).length) return undefined;
    return { title: s.title || "", prefix: s.prefix || "", rounds: s.rounds, cardSize: s.cardSize, cardHeight: s.cardHeight,
        cards: qOnly(s.cards), example: exOnly(s.example), early: qOnly(s.early), errorItem: s.errorItem && s.errorItem.q ? { q: s.errorItem.q } : undefined };
}

const BADLINK = /\b(key|keys|test|jeopardy|answers?)\b/i;
/** The student version of one class's week. */
export function studentClass(c, extra) {
    const s = strip({
        label: c.label, cls: c.cls, weekLT: c.weekLT || "",
        days: (c.days || []).map((d) => ({
            name: d.name, title: d.title, date: d.date, agendaLine: d.agendaLine || "", short: d.short || "", bell: d.bell || "", agenda: d.agenda || [], supplies: d.supplies || [],
            reminders: d.reminders || [], lt: d.lt || "", bellNote: d.bellNote, problems: (d.problems || []).map((p) => ({ q: p.q })), notes: d.notes || undefined
        })),
        bellringer: c.bellringer, studyGuide: c.studyGuide,
        hw: hwStudent(c.homework), sd: sdStudent(c.speedDating),
        links: (c.links || []).filter((l) => l && l.u && /^https:\/\//.test(l.u) && !BADLINK.test((l.t || "") + " " + l.u)),
        videos: (c.videos || []).filter((v) => v && (v.id || v.u)).slice(0, 6)
    });
    return Object.assign(s, extra || {});
}

/** 2: the student week carries hw (homework packet) and sd (speed dating cards and recording sheet).
    3: each class carries fam, the "For families" card and "Standards this week" (Nov 30).
    4: fam.words as { t, d } objects (Dec 1): with [term, definition] pairs Firestore refused the whole week, so no week had its family card. */
export const PUB_V = 5;   // 5 (Dec 15): each day carries stds, the standards picked for it on Plan the Week (dayStdsInto)
const PUB_V_OLD_NOTE = 4;   // 4 (Dec 1): fam.words are { t, d } objects and inner lists are wrapped (packLists); weeks below 4 post again when Week Review opens them

/** Firestore refuses a list inside a list (Dec 1: the study guide's example boxes, [[line, ...]], and the family card's words
    kept weeks from posting). Each inner list is wrapped as { _a: [...] } here; js/classPage.js unwraps it (unpackLists). */
export function packLists(x, inList) {
    if (Array.isArray(x)) { const a = x.map((y) => packLists(y, true)); return inList ? { _a: a } : a; }
    if (x && typeof x === "object") { const o = {}; Object.entries(x).forEach(([k, v]) => { o[k] = packLists(v, false); }); return o; }
    return x;
}
export function unpackLists(x) {
    if (Array.isArray(x)) return x.map(unpackLists);
    if (x && typeof x === "object") { const k = Object.keys(x); if (k.length === 1 && k[0] === "_a" && Array.isArray(x._a)) return x._a.map(unpackLists); const o = {}; k.forEach((n) => { o[n] = unpackLists(x[n]); }); return o; }
    return x;
}

/** Write the student week and update the index. store = boardStore (rooms.save writes full paths). */
export async function publishWeek(store, uid, week, plan) {
    const classes = {};
    let api = null, stds = null;   // loaded only here, so Week Review opens as fast as before
    try { api = await import("./stdContent.js?v=2"); stds = (await import("../data/standards.js?v=68")).STANDARDS; } catch (e) { api = null; }
    Object.entries(week.classes).forEach(([k, c]) => {
        const pc = plan && plan.classes && plan.classes[k];
        let fam; try { fam = familyOf(weekCodes(c, pc), api, stds); } catch (e) { fam = undefined; }
        classes[k] = studentClass(c, { topic: (pc && pc.topic) || "", homework: (pc && pc.homework) || "", fam });
        dayStdsInto(classes[k], pc);
    });
    const doc = { id: week.id, label: week.label || week.id, dates: week.dates || "", monday: week.monday || "", at: Date.now(), pv: PUB_V, classes };
    await store.rooms.save("pub/" + uid + "/weeks/" + week.id, packLists(JSON.parse(JSON.stringify(doc))));
    const idx = (await store.rooms.get("pub/" + uid)) || {};
    const weeks = (idx.weeks || []).filter((w) => w.id !== week.id).concat([{ id: doc.id, label: doc.label, dates: doc.dates, monday: doc.monday }])
        .sort((a, b) => String(a.monday).localeCompare(String(b.monday)));
    const cl = Object.assign({}, idx.classes || {}); Object.entries(classes).forEach(([k, c]) => { cl[k] = { label: c.label, cls: c.cls || "" }; });
    await store.rooms.save("pub/" + uid, { weeks, classes: cl, at: Date.now() });
    import("./aboutPublish.js?v=3").then((m) => m.refreshAbout(store, uid)).catch(() => {});   // the Class Page's About this class and its learning outcomes (Dec 1)
}
export async function unpublishWeek(store, uid, id) {
    await store.rooms.del("pub/" + uid + "/weeks/" + id);
    const idx = (await store.rooms.get("pub/" + uid)) || {};
    await store.rooms.save("pub/" + uid, { weeks: (idx.weeks || []).filter((w) => w.id !== id), classes: idx.classes || {}, at: Date.now() });
}

/** The class page address for a class. */
export const classUrl = (uid, cls) => new URL("class.html?t=" + encodeURIComponent(uid) + "&c=" + encodeURIComponent(cls), location.href).href;

/** The weekly parent message (Nov 30: matches Eddie's sample: greeting, the topic, the five days, homework, the link,
    "Thank you," and the name on its own line; the test shows in the day list, not a line of its own). */
const GRADE = { "7th": "7th grade", "8th": "8th grade", "8th-acc": "8th grade Accelerated" };
export function parentMessage(week, cls, plan, link, questions) {
    const c = week.classes[cls], pc = plan && plan.classes && plan.classes[cls];
    const md = (i) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(week.monday || ""); if (!m) return ""; const d = new Date(+m[1], +m[2] - 1, +m[3] + i); return (d.getMonth() + 1) + "/" + d.getDate(); };
    const DK = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const lines = [];
    lines.push("Hello " + (GRADE[cls] || c.label) + " families,");
    const topic = ((pc && pc.topic) || "").replace(/^(Topic|Unit)\s+\w+:\s*/i, "").trim().replace(/\.$/, "");
    if (topic) lines.push("This week we are working on " + topic + ".");
    else if (c.weekLT) lines.push("This week: " + c.weekLT.trim());
    lines.push(c.days.map((d, i) => DK[i] + " " + md(i) + ": " + (d.agendaLine || "")).join("\n"));
    const hw = ((pc && pc.homework) || "").trim().replace(/\.$/, "");
    if (hw) lines.push("Homework: " + hw + ".");
    lines.push("This week's plan and every paper: " + link);
    if (questions) lines.push(questions);
    lines.push("Thank you,\n" + (ME || "your teacher"));
    return lines.join("\n\n").replace(/\.\./g, ".");
}
/** The same message as HTML for pasting into a rich editor: the topic in bold, the link clickable, line breaks kept.
    Works on the text as edited in the box. */
export function parentMessageHtml(text) {
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return String(text || "").split("\n").map((line) => {
        let h = esc(line);
        h = h.replace(/^(This week we are working on )(.+?)(\.?)$/, (m, a, t, dot) => a + "<b>" + t + "</b>" + dot);
        h = h.replace(/https:\/\/[^\s<]+/g, (u) => '<a href="' + u + '">' + u + "</a>");
        return h;
    }).join("<br>");
}

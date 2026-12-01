/* ==========================================
   Anchor Board — "About this class" on the Class Page (Dec 1, Eddie: "could I add the syllabus to it or anything else
   that would be helpful to parents, students, admin"; "go"). Pure: plain data in, plain data out (tested in node).

   The teacher's syllabus, one per class, saves privately to teacher/{uid}/settings/about:
     { classes: { "7th": ABOUT, "8th": ABOUT, "8th-acc": ABOUT }, at }
   and its public copy, with the learning outcomes filled in, to pub/{uid}/about/{cls} (readable by anyone, like the weeks).
   ABOUT = { title, teacher, school, course, email, message, messageUrl, invites, routine: [], grading: [{ tier, pct, what, min }], late: [], soar, champs,
             rewards: [], minor: [], major, integrity, supplies: [], textbook, resources: [], pdf }
   The defaults below are Eddie's 7th Grade syllabus (2nd nine weeks, 2026-2027), word for word where it fits a web page;
   8th Grade and 8th Accelerated use the same policies with their own course description and no textbook line.
   Only Mr. Steers's own email is shown (the PDF also lists his 7th grade teammates).

   Learning outcomes fill themselves in: "So far this nine weeks" = standards marked Teaching, Taught or Reteach since the
   nine weeks began (the Standards page marks, which also mark themselves from approved weeks, js/autoStandards.js);
   "Coming up next" = the next unmarked standards in the Standards Timeline order (js/timelineCore.js). Codes and wording come
   from data/standards.js; the "I can" line from the content bank (js/stdContent.js). Nothing about students or scores.
========================================== */

const POLICIES = {
    teacher: "Mr. Steers",
    school: "Calera Middle School",
    email: "esteers4580@shelbyed.org",
    message: "Thrillshare (Rooms)",
    messageUrl: "https://scs-schools.rooms.thrillshare.com/rooms",
    invites: "Invites go home the first full week of classes.",
    routine: ["Bellringer activity", "Whole group instruction", "Small group instruction or independent activity", "End of class exit ticket"],
    grading: [
        { tier: "Gold", pct: 60, what: "Tests, projects, major quizzes", min: "At least 3" },
        { tier: "Silver", pct: 30, what: "Quizzes, classwork and homework graded for accuracy", min: "At least 5" },
        { tier: "Bronze", pct: 10, what: "Bellwork, classwork, homework, participation", min: "At least 7" },
    ],
    late: [
        "Gold: an opportunity for reassessment and relearning for grades below 60%. Students must complete the relearning activity first.",
        "Silver: late work will not be accepted more than 3 days after an excused absence.",
        "Bronze: late work will not be accepted more than 3 days after an excused absence.",
    ],
    soar: "SOAR provides school-wide expectations that help all students make good choices and create a positive learning environment. SOAR stands for Self-Control, On Task, Achievement, and Respect. These guiding principles teach students to manage their behavior, focus on their work, try their best, and treat others kindly.",
    champs: "CHAMPS helps students understand what is expected of them at school. CHAMPS stands for Conversation, Help, Activity, Movement, Participation, and Success. It gives clear rules about talking, asking for help, staying on task, moving around, and joining in, so everyone can learn and do their best.",
    rewards: ["PBIS points", "Positive notes home on SimplDiscipline"],
    minor: [
        "1st: verbal redirection, classroom interventions, student conference",
        "2nd: redirection, classroom interventions, parent contact",
        "3rd: redirection, classroom interventions, student-led conference",
        "4th: office referral",
    ],
    major: "Major infractions (Class IV, III, some II): a student may be referred to administration for the first infraction.",
    integrity: "When academic assignments are made, each student is expected to do their own work without the help of others, unless the teacher has allowed certain students to work together on a particular assignment. When academic dishonesty is discovered, typically either reduced credit or no credit (a zero) is given. It is documented in the student's conduct file, and other consequences may also be assigned.",
    supplies: ["Chromebook and charger", "Pens and pencils", "Loose-leaf paper", "Case-it or binder with dividers", "Rulers, glue, scissors and colored pencils", "Dry-erase marker", "Wired headphones"],
    resources: ["YouTube", "Nearpod", "TpT", "Gizmos", "Flying Colors", "Boom Cards", "Quizlet", "Quizizz", "Blooket", "TED-Ed", "Gimkit", "PBS", "99 Math", "DeltaMath", "Flocabulary", "Magma Math", "EdPuzzle", "Desmos", "All Things Algebra"],
    pdf: "",
};
const COURSE = {
    "7th": "Welcome to 7th Grade Math, where students will embark on an exciting journey through the world of rational numbers! This course focuses on applying and extending their knowledge of operations involving whole numbers, fractions, and decimals to master the addition, subtraction, multiplication, and division of rational numbers. By the end of the year, students will be well-equipped with the skills needed to confidently tackle more advanced mathematical concepts and challenges. All course materials align with the Alabama Mathematics Course of Study.",
    "8th": "Welcome to 8th Grade Math, the bridge to algebra and high school math. This year students work with real and irrational numbers, exponents and scientific notation, multi-step equations, functions, linear relationships and systems of equations, the Pythagorean Theorem, angle relationships and transformations, volume, and bivariate data. All course materials align with the Alabama Mathematics Course of Study.",
    "8th-acc": "Welcome to 8th Grade Accelerated Math. This course covers the 8th grade standards together with Algebra I: real numbers, exponents and scientific notation, equations, absolute value and inequalities, linear functions and systems, the Pythagorean Theorem, transformations and volume, bivariate data and two-way tables, polynomials, quadratics, exponential functions, sequences and probability. All course materials align with the Alabama Mathematics Course of Study.",
};
const TEXTBOOK = { "7th": "enVision Mathematics Alabama 2022 Grade 7 (or Accelerated Grade 7)", "8th": "", "8th-acc": "" };
const TITLE = { "7th": "7th Grade Math", "8th": "8th Grade Math", "8th-acc": "8th Grade Accelerated Math" };
export const ABOUT_CLASSES = ["7th", "8th", "8th-acc"];

const copy = (x) => JSON.parse(JSON.stringify(x));
/** The starting syllabus for a class (Eddie's own, from the PDF). */
export function defaultAbout(cls) {
    return Object.assign(copy(POLICIES), { title: TITLE[cls] || "Math", course: COURSE[cls] || "", textbook: TEXTBOOK[cls] || "" });
}
/** The starting syllabus for a teacher who is not Eddie (Dec 1, keep it sellable): the class's name and nothing else,
   so a new teacher never starts from another teacher's name, email, school policies or state. */
export function blankAbout(cls) {
    const d = defaultAbout(cls), out = {};
    Object.keys(d).forEach((k) => { out[k] = Array.isArray(d[k]) ? [] : ""; });
    return Object.assign(out, { title: TITLE[cls] || "Math" });
}

const STR = 1200, LINE = 400, LIST = 30;
const s = (v, n = STR) => String(v == null ? "" : v).replace(/[\u0000-\u001F]+/g, " ").trim().slice(0, n);
const list = (v, n = LINE) => (Array.isArray(v) ? v : String(v || "").split("\n")).map((x) => s(x, n)).filter(Boolean).slice(0, LIST);
const okUrl = (u) => { const t = s(u, 600); return /^https:\/\/[^\s"<>]+$/i.test(t) ? t : ""; };
const okMail = (m) => { const t = s(m, 120); return /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(t) ? t : ""; };

/** A saved syllabus cleaned to plain strings and lists (what both the editor and the public copy keep). */
export function cleanAbout(a, cls) {
    const d = defaultAbout(cls), x = Object.assign({}, d, a || {});
    const grading = (Array.isArray(x.grading) ? x.grading : d.grading).slice(0, 6).map((g) => ({
        tier: s(g && g.tier, 40), pct: Math.max(0, Math.min(100, Math.round(+((g && g.pct) || 0)))), what: s(g && g.what, LINE), min: s(g && g.min, 80),
    })).filter((g) => g.tier || g.what);
    return {
        title: s(x.title, 80), teacher: s(x.teacher, 60), school: s(x.school, 80), course: s(x.course), email: okMail(x.email), message: s(x.message, 120), messageUrl: okUrl(x.messageUrl), invites: s(x.invites, LINE),
        routine: list(x.routine), grading, late: list(x.late), soar: s(x.soar), champs: s(x.champs), rewards: list(x.rewards),
        minor: list(x.minor), major: s(x.major, LINE), integrity: s(x.integrity), supplies: list(x.supplies), textbook: s(x.textbook, LINE),
        resources: list(x.resources, 80), pdf: okUrl(x.pdf),
    };
}

/**
 * Learning outcomes for one class. progress = the whole standards/progress doc, lanes = the Timeline order (lanesFor),
 * since = the nine weeks' first day (YYYY-MM-DD), stds = STANDARDS, ican = (code) => "I can …" or "", next = timelineNext.
 * Returns { sofar: [{ c, t, i, now }], next: [{ c, t, i }] } in teaching order.
 */
export function outcomesFor(cls, { progress, lanes, since, stds, ican, timelineNext }) {
    const C = (stds || {})[cls]; if (!C) return { sofar: [], next: [] };
    const byCode = new Map(C.standards.map((x) => [x.code, x])), p = (progress || {})[cls] || {};
    const order = (lanes || []).flat(), pos = (c) => { const i = order.indexOf(c); return i < 0 ? 1e6 + C.standards.findIndex((x) => x.code === c) : i; };
    const item = (c) => { const x = byCode.get(c); return { c, t: (x && x.text) || "", i: (ican && ican(c)) || "" }; };
    const sofar = Object.entries(p)
        .filter(([c, m]) => byCode.has(c) && m && /^(teaching|taught|reteach)$/.test(m.s || "") && (!since || String(m.d || "") >= since))
        .sort((a, b) => pos(a[0]) - pos(b[0]))
        .map(([c, m]) => Object.assign(item(c), { now: m.s === "teaching" }));
    let next = [];
    try { const n = timelineNext && timelineNext(cls, lanes, progress); next = ((n && n.next) || []).slice(0, 4).map((x) => item(x.code)); } catch (e) { next = []; }
    return { sofar: sofar.slice(0, 24), next };
}

/** The public copy: the cleaned syllabus plus outcomes and when it was made. */
export function aboutPublic(a, cls, outcomes, now) {
    const o = outcomes || { sofar: [], next: [] };
    const st = (x) => ({ c: s(x.c, 20), t: s(x.t, 600), i: s(x.i, 300) });
    return Object.assign(cleanAbout(a, cls), {
        cls, sofar: (o.sofar || []).map((x) => Object.assign(st(x), { now: !!x.now })), next: (o.next || []).map(st), at: now || Date.now(),
    });
}

/** "magma math screener" -> "Magma Math Screener" (day labels on the Class Page); small words stay small. */
const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "vs", "with"]);
export function titleCase(t) {
    return String(t || "").split(/(\s+)/).map((w, i) => {
        if (/^\s+$/.test(w) || !/^[a-z]/.test(w)) return w;   // leave words that already have capitals, numbers or symbols
        return i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
    }).join("");
}

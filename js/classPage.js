/* ==========================================
   Anchor Board — Class Page (class.html?t=<teacher>&c=<class>). Public, no sign-in.
   What a student or parent sees for one class: this week's plan day by day, the quiz or test, homework,
   the learning targets, every student paper ready to print (bellringer sheet, guided notes, homework,
   study guide, speed dating cards and recording sheet; never a key), and Extra Help videos. Reads only pub/{teacher}/... (see js/publish.js).
   &w=week6 opens a given week; &p=notes2 opens a paper straight away.
========================================== */
import { db } from "./firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { bellringerSheet, notesSheet, studyGuideSheet, homeworkSheet, homeworkTitle, speedDatingSheet, rich } from "./weekSheets.js?v=69";
import { vidOf, videoBlock } from "./catchupVideo.js?v=2";
import { titleCase } from "./classAbout.js?v=3";
import { forClass, dueWords } from "./pubAsg.js?v=1";

const qs = new URLSearchParams(location.search), T = qs.get("t") || "", C = qs.get("c") || "";
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const iso = (d) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
const dayIso = (w, i) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(w.monday || ""); return m ? iso(new Date(+m[1], +m[2] - 1, +m[3] + i)) : ""; };
const md = (w, i) => { const s = dayIso(w, i); return s ? (+s.slice(5, 7)) + "/" + (+s.slice(8)) : ""; };

/* Dec 1: a posted week wraps each list inside a list as { _a: [...] } (Firestore refuses nested lists; js/publish.js packLists). */
function unpackLists(x) {
    if (Array.isArray(x)) return x.map(unpackLists);
    if (x && typeof x === "object") { const k = Object.keys(x); if (k.length === 1 && k[0] === "_a" && Array.isArray(x._a)) return x._a.map(unpackLists); const o = {}; k.forEach((n) => { o[n] = unpackLists(x[n]); }); return o; }
    return x;
}
let index = null, week = null, cls = null, cvDoc = null, about = null, asgList = null;   // asgList: pub/{uid}/asg/list, open assignments (Dec 6)
   // about: pub/{uid}/about/{cls}, the syllabus (Dec 1)   // cvDoc: the catch-up videos Mr. Steers checked (pub/{uid}/cv/{weekId})

function fail(msg) { $("skel").hidden = true; const m = $("main"); m.textContent = ""; const b = el("section", "cp-empty"); b.appendChild(el("h1", null, "This page is not ready")); b.appendChild(el("p", null, msg)); m.appendChild(b); }

/* ---------- papers ---------- */
function openPaper(kind) {
    const w = { id: week.id, label: week.label, dates: week.dates, monday: week.monday, classes: { [C]: Object.assign({}, cls, { homework: cls.hw, speedDating: cls.sd }) } };
    let sheet = null, title = "";
    try {
        if (kind === "bell") { sheet = bellringerSheet(w, C); title = "Bellringer sheet"; }
        else if (kind === "sg") { sheet = studyGuideSheet(w, C); title = "Study guide"; }
        else if (kind === "hw" && cls.hw) { sheet = homeworkSheet(w, C); title = homeworkTitle(w, C); }
        else if (kind === "sd" && cls.sd) { sheet = speedDatingSheet(w, C); title = "Speed dating"; }
        else if (/^notes[0-4]$/.test(kind)) { const i = +kind.slice(5); sheet = notesSheet(w, C, i, false); title = DAYS[i] + " guided notes"; }
    } catch (e) { sheet = null; }
    if (!sheet) return;
    const box = $("paper"); box.textContent = "";
    const bar = el("div", "cp-paperbar");
    bar.appendChild(el("b", null, title));
    const pr = el("button", "cp-btn go", "Print"); pr.type = "button"; pr.onclick = () => window.print(); bar.appendChild(pr);
    const x = el("button", "cp-btn", "Close"); x.type = "button"; x.onclick = closePaper; bar.appendChild(x);
    box.appendChild(bar); const pg = el("div", "cp-sheet"); pg.appendChild(sheet); box.appendChild(pg);
    box.hidden = false; document.body.classList.add("paper-open"); box.focus();
    history.replaceState(null, "", setQ({ p: kind }));
}
function closePaper() { $("paper").hidden = true; $("paper").textContent = ""; document.body.classList.remove("paper-open"); history.replaceState(null, "", setQ({ p: null })); }
function setQ(o) { const q = new URLSearchParams(location.search); Object.entries(o).forEach(([k, v]) => (v == null ? q.delete(k) : q.set(k, v))); return "?" + q.toString(); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("paper").hidden) closePaper(); });

/* ---------- the page ---------- */
function videoCard(v) {
    const id = v.id || ((/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/.exec(v.u || "") || [])[1]);
    const card = el("figure", "cp-video");
    if (id) {
        const b = el("button", "cp-thumb"); b.type = "button"; b.setAttribute("aria-label", "Play " + (v.t || "video"));
        const img = el("img"); img.src = "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg"; img.alt = ""; img.loading = "lazy"; b.appendChild(img); b.appendChild(el("span", "cp-play", "▶"));
        b.onclick = () => { const f = el("iframe"); f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0"; f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true; f.title = v.t || "video"; b.replaceWith(f); };
        card.appendChild(b);
    }
    const cap = el("figcaption"); cap.appendChild(el("b", null, v.t || "Video")); if (v.ch) cap.appendChild(el("span", null, v.ch));
    const a = el("a", null, "Open on YouTube"); a.href = id ? "https://www.youtube.com/watch?v=" + id : v.u; a.target = "_blank"; a.rel = "noopener"; cap.appendChild(a);
    card.appendChild(cap); return card;
}
/* Nov 30 (Eddie: "make the class page better for the perspective of a parent, admin, student"; he picked C):
   Today on top for students, a Mon-Fri strip whose day opens its plan, papers and catch-up video (missed a day),
   "For families" in plain words, the papers, "Standards this week" for admins, other weeks. Same 3 reads as before. */
const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const offDay = (d) => /no school/i.test((d && d.agendaLine) || "");
const isTest = (d) => /\b(quiz|test)\b/i.test((d && d.agendaLine) || "");
let pick = -1;   // the day open under the strip

function when(i, t) {   // "Today", "Tomorrow", else "Thursday"
    const di = dayIso(week, i); if (!di) return DAYS[i];
    if (di === t) return "Today";
    const n = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8) + 1); if (iso(n) === di) return "Tomorrow";
    return DAYS[i];
}
function btn(text, cls, fn) { const b = el("button", "cp-btn" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b; }
function bellList(d) { const ol = el("ol"); (d.problems || []).forEach((p) => { const li = el("li"); li.appendChild(rich(p.q)); ol.appendChild(li); }); return ol; }

function todayCard(t) {
    const ti = cls.days.findIndex((d, i) => dayIso(week, i) === t), d = ti >= 0 ? cls.days[ti] : null;
    const hero = el("section", "cp-hero");
    if (d && !offDay(d)) {
        hero.appendChild(el("p", "cp-kicker", "Today · " + DAYS[ti] + " " + md(week, ti)));
        const h = el("h1"); h.appendChild(rich(d.agendaLine || d.short || DAYS[ti])); hero.appendChild(h);
        if (d.lt) { const lt = el("p", "cp-lt"); lt.appendChild(rich("I can " + d.lt.replace(/^I can\s*/i, ""))); hero.appendChild(lt); }
        const row = el("div", "cp-acts");
        if (d.notes) row.appendChild(btn("Guided notes", "go", () => openPaper("notes" + ti)));
        if (/study guide/i.test(d.agendaLine || "") && cls.studyGuide) row.appendChild(btn("Study guide", d.notes ? "" : "go", () => openPaper("sg")));
        if ((d.problems || []).length) row.appendChild(btn("Bellringer", row.children.length ? "" : "go", () => { pick = ti; drawDay(); $("cp-dayview").scrollIntoView({ behavior: "smooth", block: "start" }); }));
        if (row.children.length) hero.appendChild(row);
    } else {
        hero.appendChild(el("p", "cp-kicker", week.label + " · " + week.dates));
        hero.appendChild(el("h1", null, cls.topic ? cls.topic.replace(/^(Topic|Unit)\s+\w+:\s*/i, "") : cls.label));
        if (d && offDay(d)) hero.appendChild(el("p", "cp-lt", "No school today."));
    }
    if (cls.weekLT) { const lt = el("p", "cp-lt soft"); lt.appendChild(el("b", null, "This week: ")); lt.appendChild(rich(cls.weekLT)); hero.appendChild(lt); }
    return hero;
}

function dueTiles(t) {
    const row = el("section", "cp-due"); row.setAttribute("aria-label", "Coming up");
    cls.days.forEach((d, i) => {
        if (!isTest(d) || dayIso(week, i) < t) return;
        const f = el("div", "cp-tile hot"); f.appendChild(el("small", null, /\btest\b/i.test(d.agendaLine) ? "Test" : "Quiz"));
        f.appendChild(el("b", null, when(i, t))); f.appendChild(el("span", null, DAYS[i] + " " + md(week, i))); row.appendChild(f);
    });
    const due = cls.hw && cls.hw.subtitle && /\bdue\s+(\w+)/i.exec(cls.hw.subtitle);
    if (due || cls.homework) {
        const f = el("div", "cp-tile"); f.appendChild(el("small", null, due ? "Homework due" : "Homework"));
        if (due) { const di = DAYS.findIndex((x) => x.toLowerCase() === due[1].toLowerCase()); f.appendChild(el("b", null, di >= 0 ? when(di, t) : due[1])); f.appendChild(el("span", null, cls.hw.title || "Homework packet")); }
        else f.appendChild(el("span", null, cls.homework));
        row.appendChild(f);
    }
    return row.children.length ? row : null;
}

// Open assignments (Dec 6): title, type, due date. No code: students get it in class.
function asgCard() {
    const g = forClass(asgList, C);
    if (!g.today.length && !g.soon.length && !g.past.length) return null;
    const s = el("section", "cp-sec cp-asg"); s.appendChild(el("h2", null, "Assignments"));
    const group = (name, list, cl) => {
        if (!list.length) return;
        s.appendChild(el("h3", "cp-asgh" + (cl ? " " + cl : ""), name));
        const ul = el("ul", "cp-asgl");
        list.forEach((x) => {
            const li = el("li", "cp-asgi" + (cl ? " " + cl : ""));
            const top = el("div", "cp-asgt"); top.appendChild(el("b", null, x.t)); top.appendChild(el("small", null, x.ty)); li.appendChild(top);
            li.appendChild(el("span", null, dueWords(x.due) + ((x.pers || []).length ? " · " + x.pers.join(", ") + " period" : "")));
            ul.appendChild(li);
        });
        s.appendChild(ul);
    };
    group("Due today", g.today, "hot"); group("Coming up", g.soon, ""); group("Past due", g.past, "late");
    s.appendChild(el("p", "cp-asgn", "Your teacher gives you the join code in class."));
    return s;
}

function weekStrip(t) {
    const s = el("section", "cp-sec cp-week");
    const hd = el("div", "cp-weekh"); hd.appendChild(el("h2", null, "This week")); hd.appendChild(btn("Print the week", "cp-glancebtn", openGlance)); s.appendChild(hd);
    const strip = el("div", "cp-strip"); strip.setAttribute("role", "tablist"); strip.setAttribute("aria-label", "Days");
    cls.days.forEach((d, i) => {
        const di = dayIso(week, i), b = el("button", "cp-dbtn" + (di === t ? " today" : "") + (isTest(d) ? " test" : "") + (offDay(d) ? " off" : "") + (di && di < t ? " past" : ""));
        b.type = "button"; b.setAttribute("role", "tab"); b.dataset.i = i;
        b.appendChild(el("b", null, SHORT[i])); b.appendChild(el("span", null, offDay(d) ? "No school" : titleCase(d.short || "")));
        b.onclick = () => { pick = i; drawDay(); };
        strip.appendChild(b);
    });
    s.appendChild(strip);
    const v = el("div", "cp-dayview"); v.id = "cp-dayview"; v.setAttribute("role", "tabpanel"); s.appendChild(v);
    return s;
}
function drawDay() {
    const v = $("cp-dayview"); if (!v) return; v.textContent = "";
    document.querySelectorAll(".cp-dbtn").forEach((b) => { const on = +b.dataset.i === pick; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    const d = cls.days[pick]; if (!d) return;
    const h = el("div", "cp-dayh"); h.appendChild(el("b", null, DAYS[pick])); h.appendChild(el("span", null, md(week, pick))); v.appendChild(h);
    const line = el("p", "cp-line"); line.appendChild(rich(d.agendaLine || "")); v.appendChild(line);
    if (offDay(d)) return;
    if (d.lt) { const lt = el("p", "cp-daylt"); lt.appendChild(rich("I can " + d.lt.replace(/^I can\s*/i, ""))); v.appendChild(lt); }
    const vid = vidOf(cvDoc, C, pick), steps = [];
    if (vid) steps.push(["Watch the catch-up video", () => videoBlock(el, vid, "Catch-up video: " + DAYS[pick])]);
    if (d.notes) steps.push([(d.notes.title || "Guided notes") + ": print or open the notes", () => btn("Open guided notes", "go", () => openPaper("notes" + pick))]);
    if ((d.problems || []).length) steps.push(["Try the bellringer (" + d.problems.length + ")", () => bellList(d)]);
    if (!steps.length) return;
    const di = dayIso(week, pick), past = di && di < iso(new Date());
    if (past) v.appendChild(el("p", "cp-miss", "Missed " + DAYS[pick] + "? Do these in order."));
    const ol = el("ol", "cp-steps");
    steps.forEach(([txt, make]) => { const li = el("li"); li.appendChild(el("b", null, txt)); li.appendChild(make()); ol.appendChild(li); });
    v.appendChild(ol);
}

function familyCard() {
    const f = cls.fam; if (!f || !(f.stds || []).length) return null;
    const s = el("section", "cp-card cp-fam"); s.setAttribute("aria-label", "For families");
    s.appendChild(el("p", "cp-eyebrow", "For families"));
    s.appendChild(el("h2", null, "What your child is learning"));   // Dec 6 audit: the hero already names the topic
    const ul = el("ul", "cp-ican"); f.stds.forEach((x) => { if (x.i) { const li = el("li"); li.appendChild(rich(x.i)); ul.appendChild(li); } }); if (ul.children.length) s.appendChild(ul);
    if (f.ask) {
        const box = el("div", "cp-ask"); box.appendChild(el("b", null, "Ask tonight"));
        const q = el("p"); q.appendChild(rich(f.ask.q)); box.appendChild(q);
        const det = el("details"); det.appendChild(el("summary", null, "See the answer")); const a = el("p"); a.appendChild(rich(f.ask.a)); det.appendChild(a); box.appendChild(det);
        s.appendChild(box);
    }
    if ((f.words || []).length) {   // words are { t, d } (Dec 1); [t, d] in any older copy
        const w = el("div", "cp-block"); w.appendChild(el("b", null, "Words to know"));
        const dl = el("dl"); f.words.forEach((w) => { const [t, d] = Array.isArray(w) ? w : [w.t, w.d]; dl.appendChild(el("dt", null, t)); const dd = el("dd"); dd.appendChild(rich(d)); dl.appendChild(dd); }); w.appendChild(dl); s.appendChild(w);
    }
    if (f.oops) { const w = el("div", "cp-block"); w.appendChild(el("b", null, "Watch for this mistake")); const p = el("p"); p.appendChild(rich(f.oops.w)); w.appendChild(p); const p2 = el("p", "cp-fix"); p2.appendChild(rich(f.oops.f)); w.appendChild(p2); s.appendChild(w); }
    if (f.hook) { const w = el("div", "cp-block"); w.appendChild(el("b", null, "Where it shows up")); const p = el("p"); p.appendChild(rich(f.hook)); w.appendChild(p); s.appendChild(w); }
    return s;
}
function standardsCard() {
    const f = cls.fam; if (!f || !(f.stds || []).length) return null;
    const s = el("section", "cp-card cp-stds");
    const h = el("div", "cp-sech"); h.appendChild(el("h2", null, "Standards this week")); s.appendChild(h);
    // Dec 6 audit: in code order (7.5, 7.6, 7.7), not the order they were picked.
    [...f.stds].sort((a, b) => String(a.c).localeCompare(String(b.c), undefined, { numeric: true })).forEach((x) => { const r = el("div", "cp-std"); r.appendChild(el("b", null, x.c)); const t = el("span"); t.appendChild(rich(x.t || x.i)); r.appendChild(t); s.appendChild(r); });
    return s;
}
async function share() {
    const url = location.origin + location.pathname + "?t=" + encodeURIComponent(T) + "&c=" + encodeURIComponent(C), b = $("cp-share");
    try { if (navigator.share) { await navigator.share({ title: document.title, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); b.textContent = "Link copied"; setTimeout(() => { b.textContent = "Share"; }, 2000); } catch (e) { prompt("Copy this link", url); }
}

/* ---------- About this class (Dec 1): the syllabus, contact and what the class is learning ---------- */
function fold(title, open, fill) {
    const d = el("details", "cp-abfold"); if (open) d.open = true;
    d.appendChild(el("summary", null, title)); const b = el("div", "cp-abbd"); fill(b); d.appendChild(b); return d;
}
const ul = (items, tag) => { const u = el(tag || "ul"); (items || []).forEach((t) => { const li = el("li"); li.appendChild(rich(t)); u.appendChild(li); }); return u; };
const para = (t) => { const p = el("p"); p.appendChild(rich(t)); return p; };
function aboutCard() {
    const a = about; if (!a) return null;
    const s = el("section", "cp-card cp-about"); s.id = "about"; s.setAttribute("aria-label", "About this class");
    const h = el("div", "cp-abhead"); h.appendChild(el("h2", null, "About this class"));
    h.appendChild(el("p", null, [a.title, a.teacher, a.school].filter(Boolean).join(" · "))); s.appendChild(h);
    const cards = el("div", "cp-abcontact");
    const card = (label, main, sub, href, link) => {
        const c = el("div", "cp-abc"); c.appendChild(el("small", null, label));
        if (href) { const x = el("a", null, main); x.href = href; if (/^https:/.test(href)) { x.target = "_blank"; x.rel = "noopener"; } c.appendChild(x); } else c.appendChild(el("b", null, main));
        if (sub) c.appendChild(el("span", null, sub));
        if (link) { const x = el("a", "cp-abopen", link[0]); x.href = link[1]; x.target = "_blank"; x.rel = "noopener"; c.appendChild(x); }
        cards.appendChild(c);
    };
    if (a.email) card("Email", a.email, "Email or message me any time", "mailto:" + a.email);
    if (a.message) card("Message me", a.message, a.invites, null, a.messageUrl ? ["Open Rooms", a.messageUrl] : null);
    if ((a.routine || []).length) card("Daily routine", a.routine.join(" → "));
    if (cards.children.length) s.appendChild(cards);
    if ((a.grading || []).length) s.appendChild(fold("How grades work", true, (b) => {
        const bar = el("div", "cp-gbar"); bar.setAttribute("aria-hidden", "true");
        const tiers = el("div", "cp-tiers");
        a.grading.forEach((g, i) => {
            const k = ["g", "s", "b"][i] || "x", seg = el("i", k); seg.style.flex = String(g.pct || 1); bar.appendChild(seg);
            const t = el("div", "cp-tier " + k), p = el("div", "cp-pct"); p.appendChild(document.createTextNode((g.pct || 0) + "%")); p.appendChild(el("small", null, g.tier || ""));
            const w = el("div"); w.appendChild(el("b", null, g.what || "")); if (g.min) w.appendChild(el("span", null, g.min + " per nine weeks"));
            t.append(p, w); tiers.appendChild(t);
        });
        b.append(bar, tiers);
    }));
    if ((a.late || []).length) s.appendChild(fold("Late work and retakes", false, (b) => b.appendChild(ul(a.late))));
    if ((a.sofar || []).length || (a.next || []).length) s.appendChild(fold("What we are learning this nine weeks", false, (b) => {
        b.appendChild(el("p", "cp-abnote", "In teaching order."));
        const part = (title, list) => {
            if (!list.length) return; b.appendChild(el("h3", null, title));
            const box = el("div", "cp-abstds");
            list.forEach((x) => {
                const r = el("div", "cp-abstd"); r.appendChild(el("b", null, x.c));
                const t = el("div"); if (x.i) { const i = el("p", "cp-abican"); i.appendChild(rich(x.i)); t.appendChild(i); }
                const o = el("p"); o.appendChild(rich(x.t)); t.appendChild(o); r.appendChild(t);
                if (x.now) r.appendChild(el("em", null, "Now")); box.appendChild(r);
            });
            b.appendChild(box);
        };
        part("So far", a.sofar || []); part("Coming up next", a.next || []);
    }));
    if (a.course) s.appendChild(fold("About the course", false, (b) => b.appendChild(para(a.course))));
    if (a.soar || a.champs) s.appendChild(fold(/SOAR|CHAMPS/.test((a.soar || "") + (a.champs || "")) ? "Expectations: SOAR and CHAMPS" : "Expectations", false, (b) => { if (a.soar) b.appendChild(para(a.soar)); if (a.champs) b.appendChild(para(a.champs)); }));
    if ((a.rewards || []).length || (a.minor || []).length || a.major) s.appendChild(fold("Rewards and consequences", false, (b) => {
        if ((a.rewards || []).length) { b.appendChild(el("p", "cp-abk", "Rewards")); b.appendChild(ul(a.rewards)); }
        if ((a.minor || []).length) { b.appendChild(el("p", "cp-abk", "Minor infractions")); b.appendChild(ul(a.minor)); }
        if (a.major) b.appendChild(para(a.major));
    }));
    if (a.integrity) s.appendChild(fold("Academic integrity", false, (b) => b.appendChild(para(a.integrity))));
    if ((a.supplies || []).length) s.appendChild(fold("Supplies", false, (b) => b.appendChild(ul(a.supplies))));
    if (a.textbook || (a.resources || []).length) s.appendChild(fold(a.textbook ? "Books and websites we use" : "Websites we use", false, (b) => {
        if (a.textbook) { const p = el("p"); p.appendChild(el("b", null, "Textbook: ")); p.appendChild(document.createTextNode(a.textbook)); b.appendChild(p); }
        if ((a.resources || []).length) b.appendChild(el("p", null, a.resources.join(", ")));
    }));
    const row = el("div", "cp-abacts");
    if (a.pdf) { const x = el("a", "cp-btn go", "Full syllabus (PDF)"); x.href = a.pdf; x.target = "_blank"; x.rel = "noopener"; row.appendChild(x); }
    // Dec 6 audit: no second Email button here; the Email card above and the top bar already have it.
    if (row.children.length) s.appendChild(row);
    return s;
}

/* ---------- Week at a glance (Dec 1): one page for the fridge, from what the page already has ---------- */
function openGlance() {
    const sheet = el("section", "sheet cp-glance");
    sheet.appendChild(el("h1", "sh-title", (cls.label || "Math") + ": " + week.label));
    sheet.appendChild(el("p", "sh-sub", week.dates + (about && about.teacher ? " · " + about.teacher : "")));
    if (cls.weekLT) { const p = el("p", "cp-glt"); p.appendChild(el("b", null, "This week: ")); p.appendChild(rich(cls.weekLT)); sheet.appendChild(p); }
    const tb = el("table", "sh-table"), hr = el("tr"); ["Day", "In class", "I can"].forEach((x) => hr.appendChild(el("th", null, x))); tb.appendChild(hr);
    cls.days.forEach((d, i) => {
        const tr = el("tr"), dd = el("td", "d"); dd.appendChild(el("b", null, DAYS[i])); dd.appendChild(document.createTextNode(" " + md(week, i))); tr.appendChild(dd);
        const a = el("td"); a.appendChild(rich(offDay(d) ? "No school" : d.agendaLine || "")); tr.appendChild(a);
        const l = el("td"); if (d.lt && !offDay(d)) l.appendChild(rich(d.lt.replace(/^I can\s*/i, ""))); tr.appendChild(l);
        tb.appendChild(tr);
    });
    sheet.appendChild(tb);
    const notes = [];
    cls.days.forEach((d, i) => { if (isTest(d)) notes.push((/\btest\b/i.test(d.agendaLine) ? "Test" : "Quiz") + ": " + DAYS[i] + " " + md(week, i)); });
    if (cls.hw && cls.hw.subtitle && /\bdue\b/i.test(cls.hw.subtitle)) notes.push((cls.hw.title || "Homework") + ": " + cls.hw.subtitle.replace(/^.*\b(Due)\b/i, "due"));
    else if (cls.homework) notes.push("Homework: " + cls.homework);
    if (notes.length) { sheet.appendChild(el("h2", null, "Coming up")); sheet.appendChild(ul(notes)); }
    if (about && (about.email || about.message)) sheet.appendChild(el("p", "cp-gcontact", "Questions? " + [about.email ? "Email " + about.email : "", about.message ? "message me on " + about.message : ""].filter(Boolean).join(" or ") + "."));
    sheet.appendChild(el("p", "cp-gurl", location.origin + location.pathname + "?t=" + T + "&c=" + C));
    const box = $("paper"); box.textContent = "";
    const bar = el("div", "cp-paperbar"); bar.appendChild(el("b", null, "Week at a glance"));
    const pr = el("button", "cp-btn go", "Print"); pr.type = "button"; pr.onclick = () => window.print(); bar.appendChild(pr);
    const x = el("button", "cp-btn", "Close"); x.type = "button"; x.onclick = closePaper; bar.appendChild(x);
    box.appendChild(bar); const pg = el("div", "cp-sheet"); pg.appendChild(sheet); box.appendChild(pg);
    box.hidden = false; document.body.classList.add("paper-open"); box.focus();
}

function draw() {
    const t = iso(new Date()), m = $("main"); m.textContent = "";
    document.title = cls.label + " | " + week.label;
    $("who").textContent = cls.cls || cls.label;
    if (about && about.email && !$("cp-mail")) {   // Dec 1: reach the teacher from any screen
        const a = el("a", "cp-btn cp-mail"); a.id = "cp-mail"; a.href = "mailto:" + about.email;
        a.appendChild(el("span", "lg", "Email " + (about.teacher || "your teacher"))); a.appendChild(el("span", "sm", "Email"));
        document.querySelector(".cbar").appendChild(a);
    }
    if (!$("cp-share")) { const b = el("button", "cp-btn cp-sharebtn", "Share"); b.id = "cp-share"; b.type = "button"; b.onclick = share; document.querySelector(".cbar").appendChild(b); }

    m.appendChild(todayCard(t));
    const due = dueTiles(t); if (due) m.appendChild(due);
    const asg = asgCard(); if (asg) m.appendChild(asg);
    m.appendChild(weekStrip(t));
    const fam = familyCard(); if (fam) m.appendChild(fam);

    // Papers to print
    const papers = el("section", "cp-sec"); papers.appendChild(el("h2", null, "Papers"));
    const grid = el("div", "cp-papers");
    const add = (kind, title, sub) => { const b = el("button", "cp-paperbtn"); b.type = "button"; b.appendChild(el("b", null, title)); b.appendChild(el("span", null, sub)); b.onclick = () => openPaper(kind); grid.appendChild(b); };
    if (cls.hw) add("hw", cls.hw.title || "Homework", cls.hw.subtitle && /\bdue\b/i.test(cls.hw.subtitle) ? cls.hw.subtitle.replace(/^.*\bDue\b/i, "Due") : "This week's homework");
    if (cls.studyGuide) add("sg", cls.studyGuide.title || "Study guide", "For the quiz or test");
    cls.days.forEach((d, i) => { if (d.notes) add("notes" + i, (d.notes.title || "Guided notes"), DAYS[i] + "'s guided notes"); });
    if (cls.days.some((d) => (d.problems || []).length)) add("bell", "Bellringer sheet", "All week, one page");
    if (cls.sd) { const di = DAYS.findIndex((x) => new RegExp("\\b" + x + "\\b", "i").test(cls.sd.prefix || "")); add("sd", "Speed dating: " + (cls.sd.title || "review"), (di >= 0 ? DAYS[di] + "'s " : "") + "cards and recording sheet"); }
    (cls.links || []).forEach((l) => { const a = el("a", "cp-paperbtn"); a.href = l.u; a.target = "_blank"; a.rel = "noopener"; a.appendChild(el("b", null, l.t || "Document")); a.appendChild(el("span", null, "Opens in Google Drive")); grid.appendChild(a); });
    if (grid.children.length) { papers.appendChild(grid); m.appendChild(papers); }

    if ((cls.videos || []).length) {
        const v = el("section", "cp-sec"); v.appendChild(el("h2", null, "Extra help videos"));
        const g = el("div", "cp-videos"); cls.videos.forEach((x) => g.appendChild(videoCard(x))); v.appendChild(g); m.appendChild(v);
    }
    const st = standardsCard(); if (st) m.appendChild(st);
    const ab = aboutCard(); if (ab) m.appendChild(ab);

    // Other weeks
    const others = (index.weeks || []).filter((w) => w.id !== week.id).slice(-8).reverse();
    if (others.length) {
        const s = el("section", "cp-sec"); s.appendChild(el("h2", null, "Other weeks"));
        const row = el("div", "cp-weeks"); others.forEach((w) => { const a = el("a", "cp-chip", w.label + " · " + w.dates); a.href = setQ({ w: w.id, p: null }); row.appendChild(a); }); s.appendChild(row); m.appendChild(s);
    }
    // The open day: today in the week, else Monday (the first school day).
    pick = cls.days.findIndex((d, i) => dayIso(week, i) === t);
    if (pick < 0) pick = Math.max(0, cls.days.findIndex((d) => !offDay(d)));
    drawDay();
    $("skel").hidden = true;
    const p = qs.get("p"); if (p) openPaper(p);
}

async function start() {
    if (!/^[\w-]{1,128}$/.test(T) || !/^[\w-]{2,20}$/.test(C)) { fail("The link is missing part of its address. Ask your teacher for the class link."); return; }
    try {
        const s = await getDoc(doc(db, "pub/" + T));
        index = s.exists() ? s.data() : null;
        if (!index || !(index.weeks || []).length) { fail("Your teacher has not posted a week yet. Check back soon."); return; }
        const t = iso(new Date()), want = qs.get("w");
        let pick = (index.weeks || []).find((w) => w.id === want);
        if (!pick) { pick = index.weeks[0]; for (const w of index.weeks) if (w.monday && dayIso(w, -2) <= t) pick = w; }   // from the Saturday before, a week is "this week"
        const ws = await getDoc(doc(db, "pub/" + T + "/weeks/" + pick.id));
        week = ws.exists() ? unpackLists(ws.data()) : null; cls = week && week.classes && week.classes[C];
        const [cv, ab, al] = await Promise.all([getDoc(doc(db, "pub/" + T + "/cv/" + pick.id)).catch(() => null), getDoc(doc(db, "pub/" + T + "/about/" + C)).catch(() => null), getDoc(doc(db, "pub/" + T + "/asg/list")).catch(() => null)]);
        cvDoc = cv && cv.exists() ? cv.data() : null;   // no videos is fine
        about = ab && ab.exists() ? ab.data() : null; if (about && about.off) about = null;   // no syllabus is fine too
        asgList = al && al.exists() ? (al.data().list || []) : null;   // no assignments is fine
        if (!cls) { fail("This class has nothing posted for " + pick.label + " yet."); return; }
        draw();
    } catch (e) { fail("The page could not load. Check the internet connection and try again."); }
}
start();

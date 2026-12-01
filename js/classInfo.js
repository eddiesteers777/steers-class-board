/* ==========================================
   Anchor Board — About this class editor (classinfo.html, Dec 1). One syllabus per class, saved privately to
   teacher/{uid}/settings/about and published to pub/{uid}/about/{cls} for the Class Page (js/aboutPublish.js).
   Starts from Eddie's syllabus (js/classAbout.js). The learning outcomes are not typed here: they fill themselves in from
   the Standards page marks and the Timeline order, and this page shows what the Class Page will list.
   ?demo keeps everything on this device only.
========================================== */
import { ABOUT_CLASSES, defaultAbout, blankAbout, cleanAbout, outcomesFor } from "./classAbout.js?v=3";
import { PACK, SETUP } from "../data/weeks.js?v=64";
import { MY_CLASSES } from "./myStandards.js?v=2";
import { refreshAbout, nineWeeksStart } from "./aboutPublish.js?v=2";
import { lanesFor, timelineNext } from "./timelineCore.js?v=4";
import { STANDARDS } from "../data/standards.js?v=61";
import { icanOf } from "./stdContent.js?v=2";
import { SCHOOL_YEAR } from "./schoolCal.js?v=59";
import { classUrl } from "./publish.js?v=66";

const demo = new URLSearchParams(location.search).has("demo");
const store = await import(demo ? "./localStore.js?v=58" : "./boardStore.js?v=60");
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
/* Dec 1 (keep it sellable): the Calera account edits its three classes; any other teacher edits the classes from their own setup. */
const KLIST = PACK === "calera" ? ABOUT_CLASSES.map((k) => [k, { "7th": "7th Grade", "8th": "8th Grade", "8th-acc": "8th Accelerated" }[k]]) : MY_CLASSES.map((c) => [c.id, c.label]);
const LABEL = Object.fromEntries(KLIST);
const iso = (d) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);

const askCls = new URLSearchParams(location.search).get("cls");
let cls = LABEL[askCls] ? askCls : (KLIST[0] || ["8th"])[0];
let saved = null, progress = {}, timeline = {}, uid = "", dirty = false, saveT = 0, ready = false;
const about = {};   // the copy being edited, by class
const startAbout = PACK === "calera" ? defaultAbout : (k) => Object.assign(blankAbout(k), { title: LABEL[k] || "", school: (SETUP && SETUP.school) || "" });   // Dec 1: a new teacher starts blank, not from Eddie's syllabus
const cur = () => { if (!about[cls]) { const src = (saved && saved.classes && saved.classes[cls]) || startAbout(cls); about[cls] = Object.assign(cleanAbout(src, cls), src.off ? { off: true } : {}); } return about[cls]; };

/* ---------- fields ---------- */
function field(label, key, opts = {}) {
    const f = el("label", "ci-field"); f.appendChild(el("span", "ci-lab", label));
    if (opts.hint) f.appendChild(el("span", "ci-hint", opts.hint));
    const a = cur(), isList = Array.isArray(a[key]);
    const inp = opts.line ? el("input", "ci-in") : el("textarea", "ci-in");
    if (opts.line) inp.type = opts.type || "text"; else inp.rows = opts.rows || (isList ? Math.min(10, Math.max(3, a[key].length + 1)) : 4);
    inp.value = isList ? a[key].join("\n") : a[key] || "";
    if (opts.ph) inp.placeholder = opts.ph;
    inp.oninput = () => { cur()[key] = isList ? inp.value.split("\n") : inp.value; touch(); };
    f.appendChild(inp); return f;
}
function grading() {
    const box = el("fieldset", "ci-field ci-grade"); box.appendChild(el("legend", "ci-lab", "How grades work"));
    box.appendChild(el("span", "ci-hint", "Category, percent of the grade, what counts, and the minimum each nine weeks."));
    const rows = el("div", "ci-tiers"), sum = el("p", "ci-sum");
    const total = () => { const n = cur().grading.reduce((t, g) => t + (+g.pct || 0), 0); sum.textContent = "Total: " + n + "%" + (n === 100 ? "" : " (should be 100%)"); sum.classList.toggle("bad", n !== 100); };
    cur().grading.forEach((g, i) => {
        const r = el("div", "ci-tier");
        const mk = (key, ph, w, type) => { const x = el("input", "ci-in"); x.type = type || "text"; x.value = g[key] == null ? "" : g[key]; x.placeholder = ph; x.style.width = w; x.setAttribute("aria-label", ph + " (" + (g.tier || "row " + (i + 1)) + ")"); x.oninput = () => { cur().grading[i][key] = type === "number" ? +x.value : x.value; touch(); total(); }; return x; };
        r.append(mk("tier", "Category", "7.5em"), mk("pct", "Percent", "5.5em", "number"), mk("what", "What counts", "100%"), mk("min", "Minimum", "8em"));
        rows.appendChild(r);
    });
    box.append(rows, sum); total(); return box;
}
function outcomesPreview() {
    const box = el("section", "ci-card"); box.id = "ciOut";
    box.appendChild(el("h2", null, "What we are learning this nine weeks"));
    box.appendChild(el("p", "ci-hint", "Fills itself in. \"So far\" lists the standards marked Teaching, Taught or Reteach on your Standards page since the nine weeks began (approved weeks mark them for you). \"Coming up next\" is the next unmarked standards in your Timeline order. To change it, change the marks on the Standards page."));
    const since = nineWeeksStart(SCHOOL_YEAR.nineWeeks, iso(new Date()));
    const o = outcomesFor(cls, { progress, lanes: lanesFor(cls, timeline[cls]), since, stds: STANDARDS, ican: icanOf, timelineNext });
    const part = (title, items, empty) => {
        box.appendChild(el("h3", null, title));
        if (!items.length) { box.appendChild(el("p", "ci-empty", empty)); return; }
        const ul = el("ul", "ci-stds"); items.forEach((x) => { const li = el("li"); li.appendChild(el("b", null, x.c)); li.appendChild(el("span", null, x.t)); if (x.now) li.appendChild(el("em", null, "Now")); ul.appendChild(li); });
        box.appendChild(ul);
    };
    part("So far this nine weeks", o.sofar, "Nothing marked yet this nine weeks. Mark standards on the Standards page, or approve a week, and they appear here.");
    part("Coming up next", o.next, "Every standard in the Timeline is marked.");
    const a = el("a", "btn ghost sm", "Open the Standards page"); a.href = "standards.html?cls=" + encodeURIComponent(cls); a.style.textDecoration = "none"; box.appendChild(a);
    return box;
}

function draw() {
    const segBox = $("classes"); segBox.textContent = "";
    KLIST.forEach(([k]) => { const b = el("button", null, LABEL[k]); b.type = "button"; b.setAttribute("aria-pressed", k === cls ? "true" : "false"); b.onclick = () => { cls = k; draw(); }; segBox.appendChild(b); });
    $("preview").href = uid ? classUrl(uid, cls) : "#"; $("preview").hidden = !uid;
    const f = $("form"); f.textContent = ""; if (!ready) return;
    const a = cur();
    const show = el("label", "ci-show"); const cb = el("input"); cb.type = "checkbox"; cb.checked = !a.off; cb.onchange = () => { cur().off = !cb.checked; touch(); };
    show.append(cb, el("span", null, "Show About this class on the " + LABEL[cls] + " Class Page")); f.appendChild(show);

    const c1 = el("section", "ci-card"); c1.appendChild(el("h2", null, "How to reach you"));
    c1.append(field("Your name as families see it", "teacher", { line: true, ph: PACK === "calera" ? "Mr. Steers" : "Mr. Smith" }), field("School", "school", { line: true, ph: "Your school's name" }), field("Email", "email", { line: true, type: "email", ph: "you@school.org" }), field("Message me on", "message", { line: true, ph: PACK === "calera" ? "Thrillshare (Rooms)" : "Your school's messaging app" }),
        field("Messaging link (optional)", "messageUrl", { line: true, type: "url", hint: "Shows an Open button next to it." }), field("Invites note", "invites", { line: true }),
        field("Full syllabus link (optional)", "pdf", { line: true, type: "url", ph: "https://drive.google.com/…", hint: "A Google Drive link to the PDF, shared so anyone with the link can view. Shows a Full syllabus button." }));
    f.appendChild(c1);

    const c2 = el("section", "ci-card"); c2.appendChild(el("h2", null, "The course"));
    c2.append(field("Class name", "title", { line: true }), field("About the course", "course", { rows: 5 }), field("Daily routine (one step per line)", "routine"), field("Textbook (leave empty for none)", "textbook", { line: true }),
        field("Websites and tools (one per line)", "resources", { rows: 6 }), field("Supplies (one per line)", "supplies"));
    f.appendChild(c2);

    const c3 = el("section", "ci-card"); c3.appendChild(el("h2", null, "Grades and late work"));
    c3.append(grading(), field("Late work and retakes (one per line)", "late"));
    f.appendChild(c3);

    const c4 = el("section", "ci-card"); c4.appendChild(el("h2", null, "Expectations"));
    c4.append(field(PACK === "calera" ? "SOAR" : "School-wide expectations", "soar"), field(PACK === "calera" ? "CHAMPS" : "Classroom expectations", "champs"), field("Rewards (one per line)", "rewards"), field("Minor infractions (one step per line)", "minor"), field("Major infractions", "major", { rows: 2 }), field("Academic integrity", "integrity", { rows: 5 }));
    f.appendChild(c4);

    f.appendChild(outcomesPreview());

    const bar = el("div", "ci-bar");
    const sv = el("button", "btn go", "Save and update the Class Page"); sv.type = "button"; sv.id = "ciSave"; sv.onclick = () => save(true);
    const rs = el("button", "btn ghost", PACK === "calera" ? "Start over from my syllabus" : "Start over"); rs.type = "button";
    rs.onclick = () => { if (!confirm("Put the " + LABEL[cls] + " page back to how it started? Your changes for this class are replaced.")) return; about[cls] = cleanAbout(startAbout(cls), cls); touch(); draw(); };
    bar.append(sv, rs, el("span", "ci-note", demo ? "This device only, nothing is saved." : "Only you can change this. Families see it on the Class Page."));
    f.appendChild(bar);
}

function touch() { dirty = true; status("Not saved yet", "wait"); clearTimeout(saveT); saveT = setTimeout(() => save(false), 1500); }
async function save(now) {
    clearTimeout(saveT);
    const classes = Object.assign({}, (saved && saved.classes) || {});
    Object.entries(about).forEach(([k, a]) => { classes[k] = Object.assign(cleanAbout(a, k), a.off ? { off: true } : {}); });
    saved = { classes, at: Date.now() };
    status("Saving…");
    try {
        await store.save("settings/about", saved); dirty = false;
        if (!demo && store.rooms) { const n = await refreshAbout(store, uid, { saved, progress, timeline }); status(n ? "Saved. Class Pages updated" : "Saved", "ok"); }
        else status(demo ? "This device only" : "Saved", "ok");
        if (now) { const b = $("ciSave"); if (b) { b.textContent = "Saved"; setTimeout(() => { const x = $("ciSave"); if (x) x.textContent = "Save and update the Class Page"; }, 1800); } }
    } catch (e) { status("Could not save (" + ((e && e.code) || "connection") + ")", "bad"); }
}
window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

draw();
const user = await store.ready();
if (!user) location.replace("login.html");
else {
    uid = user.uid || ""; $("who").textContent = demo ? "This device only, nothing is saved" : "Signed in as " + user.name;
    let got = 0; const go = () => { if (++got >= 3 && !ready) { ready = true; status(demo ? "This device only" : "Live", "ok"); draw(); } };
    const outs = () => { const o = $("ciOut"); if (ready && o) o.replaceWith(outcomesPreview()); };   // only the outcomes box: never redraw fields while typing
    store.watch("settings/about", (s) => {
        if (s.pending) return; const d = (s.exists && s.data) || null;
        if (ready && (dirty || (d && saved && d.at === saved.at))) return;   // our own save coming back, or typing in progress
        saved = d; Object.keys(about).forEach((k) => delete about[k]); go(); if (ready) draw();
    }, () => go());
    store.watch("standards/progress", (s) => { if (s.pending) return; progress = (s.exists && s.data) || {}; go(); outs(); }, () => go());
    store.watch("standards/timeline", (s) => { if (s.pending) return; timeline = (s.exists && s.data) || {}; go(); outs(); }, () => go());
}

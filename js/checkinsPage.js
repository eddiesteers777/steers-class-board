/* ==========================================
   Anchor Board — Check-ins (checkins.html, Dec 12). A family update for every student who needs one.
   Rules live in js/checkinCore.js; grades come from js/gradeCore.js (the same numbers as the gradebook).
   Reads: rosters/all, gb/setup, gb/items, gb/s_<id>, asg/a_<id>, data/index + data/i_<id>, settings/about.
   Writes only gb/ci (the check-ins the teacher logged as sent, and each class's next-step line). Private, teacher/{uid}/.
   Nothing is ever sent from here: Copy puts the message on the clipboard, Email opens the teacher's own email with it.
   No parent names, emails or phone numbers are kept (first names only, CLAUDE.md).
   ?demo: made-up students in this tab only (js/gradesDemo.js), nothing is saved.
========================================== */
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";
import * as G from "./gradeCore.js?v=8";
import * as C from "./checkinCore.js?v=1";
import { buildProgress } from "./progress.js?v=6";
import { STANDARDS } from "../data/standards.js?v=60";
import { SCHOOL_YEAR, TERM_NAME } from "./schoolCal.js?v=59";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const fmtDay = (d) => { const t = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-checkins-" + k); localStorage.setItem("anchorboard-checkins-" + k, v); } catch (e) { return null; } return null; };
const ord = (n) => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
const TERMS = SCHOOL_YEAR.nineWeeks;
const termLabel = (n) => ord(n) + " " + TERM_NAME;
const ALL = "all";

const ICON = {
    fail: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
    close: '<path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    missing: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9.5 13.5l5 5M14.5 13.5l-5 5"/>',
    up: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
    open: '<path d="M14 3h7v7M21 3l-9 9"/><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
    sent: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    next: '<path d="m9 6 6 6-6 6"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'
};
const svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>";
const iconBtn = (cls, ic, text, fn) => { const b = btn(cls, null, fn); b.innerHTML = svg(ic) + "<span></span>"; b.lastChild.textContent = text; return b; };
const GWORD = Object.fromEntries(C.GROUPS);
const CLS_NAME = { "7th": "7th Grade", "8th": "8th Grade", "8th-acc": "8th Accelerated", demo: "Math" };

export async function mountCheckins() {
    const q = new URLSearchParams(location.search), demo = q.has("demo"), layout = q.get("layout") === "b" ? "b" : "a";
    document.body.dataset.ciLayout = layout;
    const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=60");
    let PER, WEEKS = [];
    if (demo) PER = [["1st", "8th"], ["2nd", "8th"], ["5th", "7th"], ["6th", "8th-acc"]];
    else { const m = await import("../data/weeks.js?v=64"); PER = m.PERIODS; WEEKS = m.WEEKS || []; }
    const CLS = Object.fromEntries(PER);
    const LABEL = Object.assign({}, CLS_NAME);
    WEEKS.forEach((w) => Object.entries(w.classes || {}).forEach(([c, x]) => { if (x && x.label) LABEL[c] = x.label; }));
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };

    const S = {
        period: [remember("period"), sharedPeriod(""), demo ? "1st" : ""].find((p) => p && (p === ALL || PER.some((x) => x[0] === p))) || PER[0][0],
        term: +remember("term") || G.termOf(G.isoDay(), TERMS) || 1,
        filter: "", pick: "", sheet: false,
        tone: "", full: remember("full") !== "0", say: { missing: true, low: true, whatIf: true, skills: true },
        edited: new Map()   // key -> the teacher's own edit of a draft (kept until they reset it or leave the page)
    };
    const D = { rosters: null, setupRaw: null, items: null, hand: new Map(), asg: new Map(), dataIndex: null, imports: new Map(), about: null, ci: null };

    // ---------- controls (the shell mirrors these into its hero) ----------
    let booted = false; const redraw = () => { if (booted) draw(); };
    const perList = PER.map(([p]) => [p, p + " period"]).concat(PER.length > 1 ? [[ALL, "All periods"]] : []);
    perList.forEach(([p, label]) => {
        const b = btn(null, label, () => { S.period = p; S.pick = ""; S.filter = ""; S.sheet = false; remember("period", p); if (p !== ALL) saveSharedPeriod(p); redraw(); syncTabs(); });
        b.dataset.k = p; if (p === ALL) b.title = "Every class"; $("periodTabs").append(b);
    });
    const syncTabs = () => [...$("periodTabs").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === S.period)));
    syncTabs();
    TERMS.forEach((t) => { const o = el("option", null, termLabel(t.n)); o.value = t.n; $("term").append(o); });
    $("term").value = S.term; $("term").onchange = () => { S.term = +$("term").value; remember("term", S.term); S.pick = ""; redraw(); };

    const user = await store.ready();
    if (!user) { location.replace("login.html"); return; }
    if (demo) { const { seedDemo } = await import("./gradesDemo.js?v=2"); await seedDemo(store); }
    $("who").textContent = demo ? "Sample students, nothing is saved" : "For teachers";

    // ---------- loading (the same documents the gradebook reads) ----------
    let drawT = 0; const soon = () => { clearTimeout(drawT); drawT = setTimeout(draw, 60); };
    const once = (path, fn) => { let done = false, un = null; un = store.watch(path, (s) => { if (done || s.pending) return; done = true; fn(s.exists ? s.data : null); if (un) setTimeout(un, 0); }, () => { if (!done) { done = true; fn(null); } }); };
    store.watch("rosters/all", (s) => { if (s.pending) return; D.rosters = (s.exists && s.data && s.data.periods) || {}; soon(); }, () => { D.rosters = {}; soon(); });
    store.watch("gb/setup", (s) => { if (s.pending) return; D.setupRaw = (s.exists && s.data) || {}; soon(); }, () => { D.setupRaw = {}; soon(); });
    store.watch("gb/items", (s) => {
        if (s.pending) return; D.items = ((s.exists && s.data && s.data.list) || []).filter((x) => x && x.id);
        D.items.forEach(watchItem); status(demo ? "Sample data" : "Live", "ok"); soon();
    }, (e) => status("Could not load grades (" + ((e && e.code) || "error") + ")", "bad"));
    store.watch("data/index", (s) => {
        if (s.pending) return; D.dataIndex = (s.exists && s.data && s.data.imports) || [];
        D.dataIndex.forEach((m) => { if (!D.imports.has(m.id)) { D.imports.set(m.id, null); once("data/i_" + m.id, (d) => { D.imports.set(m.id, d && d.rows ? d : false); soon(); }); } });
        soon();
    }, () => { D.dataIndex = []; soon(); });
    store.watch("settings/about", (s) => { if (s.pending) return; D.about = (s.exists && s.data) || {}; soon(); }, () => { D.about = {}; soon(); });
    store.watch("gb/ci", (s) => { if (s.pending) return; D.ci = (s.exists && s.data) || {}; soon(); }, () => { D.ci = {}; soon(); });
    const watched = new Set();
    function watchItem(it) {
        if (!watched.has(it.id)) { watched.add(it.id); store.watch("gb/s_" + it.id, (s) => { if (s.pending) return; D.hand.set(it.id, (s.exists && s.data) || { sc: {} }); soon(); }, () => {}); }
        if (it.src && it.src.k === "asg" && !D.asg.has(it.src.id)) { D.asg.set(it.src.id, null); store.watch("asg/a_" + it.src.id, (s) => { if (s.pending) return; D.asg.set(it.src.id, s.exists ? s.data : false); soon(); }, () => { D.asg.set(it.src.id, false); }); }
    }

    // ---------- the numbers ----------
    const setup = () => G.cleanSetup(D.setupRaw);
    const ctx = () => ({ asg: new Map([...D.asg].filter(([, v]) => v)), imports: new Map([...D.imports].filter(([, v]) => v)), hand: D.hand });
    const rosterOf = (p) => ((D.rosters || {})[p] || []).filter(Boolean);
    const aboutOf = (cls) => ((D.about && D.about.classes) || {})[cls] || {};
    const nextOf = (cls) => ((D.ci && D.ci.next) || {})[cls] || "";
    const keyOf = (p, name) => p + "|" + name;
    function factsFor(p) {
        const st = setup(), roster = rosterOf(p), C2 = ctx();
        const items = (D.items || []).filter((it) => (it.periods || []).includes(p) && G.termOf(it.date, TERMS) === S.term);
        const maps = items.map((it) => G.cellsFor(it, p, roster, C2));
        const log = (D.ci && D.ci.log) || {};
        return { items, list: roster.map((name, i) => Object.assign(C.studentFacts(name, items.map((item, k) => ({ item, cell: maps[k].get(i) || null })), st, log[keyOf(p, name)]), { per: p, i, key: keyOf(p, name) })) };
    }
    function allFacts() {
        const pers = S.period === ALL ? PER.map((x) => x[0]) : [S.period];
        let items = 0; const list = [];
        pers.forEach((p) => { const f = factsFor(p); items += f.items.length; list.push(...f.list); });
        return { items, list: list.sort(C.sortFacts) };
    }
    function skillsOf(f) {
        // standards this student has not shown yet ("Not yet" on the latest work), in the parent-friendly "I can" words
        const cls = CLS[f.per], codes = new Set(((STANDARDS[cls] || {}).standards || []).map((s) => s.code));
        if (!codes.size) return [];
        const P = buildProgress({ roster: rosterOf(f.per), codes, imports: [...ctx().imports.values()], period: f.per, cut: 0.7 });
        const rec = P.students.find((x) => x.i === f.i); if (!rec) return [];
        return rec.stds.filter((x) => x.band === "low").sort((a, b) => a.latest - b.latest).slice(0, 3).map((x) => {
            const t = (targets && targets(x.code)[0]) || "";
            return t ? t.charAt(0).toUpperCase() + t.slice(1).replace(/\.$/, "") : "";
        }).filter(Boolean);
    }
    let targets = null;   // the content bank's "I can" lines, loaded once (js/stdContent.js)
    import("./stdContent.js?v=1").then((m) => { targets = m.targetsOf; soon(); }).catch(() => {});

    function draftFor(f) {
        const cls = CLS[f.per], ab = aboutOf(cls);
        return C.draft(f, { tone: S.tone || C.toneFor(f.grp), full: S.full, teacher: (ab.teacher || "").trim(), cls: LABEL[cls] || "", term: termLabel(S.term), next: nextOf(cls), skills: S.say.skills ? skillsOf(f) : [], say: S.say });
    }

    // ---------- saving ----------
    let ciChain = Promise.resolve();
    const saveCi = (doc) => { D.ci = doc; ciChain = ciChain.then(() => store.save("gb/ci", doc)).then(() => status(demo ? "Sample data" : "Saved", "ok")).catch((e) => status("Not saved (" + ((e && e.code) || "error") + ")", "bad")); return ciChain; };

    // ---------- drawing ----------
    function draw() {
        if (D.rosters == null || D.items == null || D.setupRaw == null || D.ci == null || D.about == null) return;
        booted = true; syncTabs();
        const out = $("out"); const keepScroll = out.querySelector(".ciList") ? out.querySelector(".ciList").scrollTop : 0;
        out.replaceChildren();
        const st = setup(), A = allFacts();
        const pers = S.period === ALL ? PER.map((x) => x[0]) : [S.period];
        if (!pers.some((p) => rosterOf(p).length)) { out.append(empty("No students in this period yet", "Add your class list on Rosters, then grades and check-ins show here.", "Open Rosters", "rosters.html")); return; }
        if (!A.items) { out.append(empty("No grades yet for the " + termLabel(S.term), "Check-ins use the gradebook. Add scores there (or link an assignment) and everyone who is failing or missing work shows up here with a message ready.", "Open the gradebook", "grades.html" + (demo ? "?demo" : ""))); return; }

        const counts = Object.fromEntries(C.GROUPS.map(([k]) => [k, A.list.filter((f) => f.grp === k).length]));
        const need = A.list.filter((f) => f.grp !== "ok");
        if (!S.filter) S.filter = counts.fail ? "fail" : need.length ? "need" : "everyone";
        const shown = S.filter === "everyone" ? A.list : S.filter === "need" ? need : A.list.filter((f) => f.grp === S.filter);

        // the line at the top: what needs a family update, as filters
        const top = el("div", "ciTop");
        const sum = el("p", "ciSum");
        sum.textContent = need.length ? need.length + (need.length === 1 ? " student needs" : " students need") + " a check-in" + (S.period === ALL ? " across your classes" : "") + "." : "Nobody is failing, close or missing work right now.";
        const chips = el("div", "ciChips"); chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Show");
        [["fail"], ["close"], ["missing"], ["up"]].forEach(([k]) => {
            const b = btn("ciChip", null, () => { S.filter = k; S.pick = ""; draw(); }); b.dataset.g = k; b.setAttribute("aria-pressed", String(S.filter === k));
            b.innerHTML = svg(k) + "<b></b><span></span>"; b.children[1].textContent = counts[k]; b.children[2].textContent = GWORD[k];
            if (!counts[k]) b.classList.add("zero");
            chips.append(b);
        });
        const ev = btn("ciChip", null, () => { S.filter = "everyone"; S.pick = ""; draw(); }); ev.dataset.g = "everyone"; ev.setAttribute("aria-pressed", String(S.filter === "everyone"));
        ev.innerHTML = "<b></b><span>Everyone</span>"; ev.children[0].textContent = A.list.length; chips.append(ev);
        top.append(sum, chips); out.append(top);

        // which student the message is for: the one picked, else the first shown (on a wide screen)
        let f = A.list.find((x) => x.key === S.pick);
        if (!f && !narrow()) f = shown[0];
        if (f) S.pick = f.key;

        if (layout === "b") { drawBoard(out, A, counts); }
        else {
            const split = el("div", "ciSplit");
            const list = el("div", "ciList"); list.setAttribute("role", "list"); list.setAttribute("aria-label", "Students");
            if (!shown.length) list.append(el("p", "ciNone", S.filter === "up" ? "Nobody has gone up " + C.UP_PTS + " points since a logged check-in yet." : "Nobody here right now."));
            shown.forEach((x) => list.append(row(x)));
            split.append(list);
            const panel = el("section", "ciPanel"); panel.setAttribute("aria-label", "Message");
            if (f) fillPanel(panel, f, shown); else panel.append(el("p", "ciNone", "Pick a student to write their update."));
            split.append(panel);
            out.append(split);
            if (S.sheet && f && narrow()) { panel.classList.add("sheet"); document.body.classList.add("ciLock"); } else document.body.classList.remove("ciLock");
            list.scrollTop = keepScroll;
        }
        foot(out, st);
    }
    const narrow = () => window.matchMedia("(max-width: 899px)").matches;
    window.matchMedia("(max-width: 899px)").addEventListener("change", () => { S.sheet = false; redraw(); });

    function row(f) {
        const r = btn("ciRow", null, () => { S.pick = f.key; S.sheet = true; S.tone = ""; draw(); const p = document.querySelector(".ciPanel textarea"); if (p && !narrow()) p.focus({ preventScroll: true }); });
        r.setAttribute("role", "listitem"); r.dataset.g = f.grp; if (f.key === S.pick) r.setAttribute("aria-current", "true");
        const ic = el("span", "ciIc"); ic.innerHTML = svg(f.grp);
        const who = el("span", "ciWho"); who.append(el("b", null, f.name));
        const bits = [GWORD[f.grp]]; if (f.missing.length && f.grp !== "missing") bits.push(f.missing.length + " missing"); else if (f.grp === "missing") bits[0] = f.missing.length + " missing";
        if (f.grp === "up" && f.since) bits[0] = "Up " + f.since + " points";
        if (S.period === ALL) bits.unshift(f.per);
        who.append(el("small", "ciWhy", bits.join(" · ")));
        const last = el("small", "ciLast", f.last ? "Last update " + fmtDay(f.last.d || f.last.at) : "No update yet");
        const gr = el("span", "ciGr"); gr.append(el("b", null, f.v == null ? "–" : G.pct(f.v, 1)), el("small", null, f.letter || ""));
        r.append(ic, who, last, gr);
        return r;
    }

    function fillPanel(panel, f, shown) {
        const cls = CLS[f.per], ab = aboutOf(cls), st = setup();
        // header: back (phone), name, grade, next
        const head = el("div", "ciPHead");
        const back = iconBtn("ciBack", "back", "Back", () => { S.sheet = false; draw(); }); head.append(back);
        const who = el("div", "ciPWho"); who.append(el("h2", null, f.name), el("p", null, f.per + " period · " + (LABEL[cls] || "") + " · " + termLabel(S.term)));
        const big = el("div", "ciBig"); big.dataset.g = f.grp; big.append(el("b", null, f.v == null ? "–" : G.pct(f.v, 1)), el("span", null, f.letter || "No grade yet"));
        head.append(who, big);
        const i = shown.findIndex((x) => x.key === f.key), nx = shown[i + 1];
        if (nx) { const n = iconBtn("btn ghost ciNext", "next", "Next", () => { S.pick = nx.key; S.tone = ""; draw(); }); n.title = "Next: " + nx.name; n.classList.add("icRight"); head.append(n); }
        panel.append(head);

        // the facts behind it, one line each
        const facts = el("ul", "ciFacts");
        const add = (t, g) => { const li = el("li", null, t); if (g) li.dataset.g = g; facts.append(li); };
        if (f.v != null) add(G.weighted(st) ? "Weighted by category, " + f.n + " graded" : "Total points, " + f.n + " graded");
        if (f.missing.length) add(f.missing.length + " missing: " + f.missing.slice(0, 3).map((m) => m.title).join(", ") + (f.missing.length > 3 ? " and " + (f.missing.length - 3) + " more" : ""), "missing");
        if (f.whatIf != null) add("Turning that in at " + Math.round(C.WHAT_IF * 100) + "% would make it about " + G.pct(f.whatIf, 1), "up");
        if (f.last) add("Last update " + fmtDay(f.last.d || f.last.at) + (f.since != null ? (f.since > 0 ? ", up " + f.since + " points since" : f.since < 0 ? ", down " + -f.since + " points since" : ", the same grade as then") : ""));
        panel.append(facts);

        // how the message reads
        const tone = S.tone || C.toneFor(f.grp);
        const opts = el("div", "ciOpts");
        const seg = el("div", "tabs ciSeg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Tone");
        C.TONES.forEach(([k, label]) => { const b = btn(null, label, () => { S.tone = k; S.edited.delete(f.key); draw(); }); b.setAttribute("aria-pressed", String(tone === k)); seg.append(b); });
        const len = el("div", "tabs ciSeg"); len.setAttribute("role", "group"); len.setAttribute("aria-label", "Length");
        [[true, "Detailed"], [false, "Short"]].forEach(([v, label]) => { const b = btn(null, label, () => { S.full = v; remember("full", v ? "1" : "0"); S.edited.delete(f.key); draw(); }); b.setAttribute("aria-pressed", String(S.full === v)); len.append(b); });
        opts.append(seg, len);
        panel.append(opts);

        const d = draftFor(f), mine = S.edited.get(f.key);
        const ta = el("textarea", "ciMsg"); ta.value = mine != null ? mine : d.body; ta.rows = 14; ta.setAttribute("aria-label", "Message to " + f.name.split(" ")[0] + "'s family");
        ta.oninput = () => { S.edited.set(f.key, ta.value); resetB.hidden = false; };
        const msgWrap = el("div", "ciMsgWrap");
        const subj = el("p", "ciSubj"); subj.append(el("span", null, "Subject"), el("b", null, d.subject));
        const resetB = iconBtn("ciReset", "reset", "Undo my edits", () => { S.edited.delete(f.key); draw(); }); resetB.hidden = mine == null;
        msgWrap.append(subj, ta, resetB);
        panel.append(msgWrap);

        // the one next-step line for this class (saved, used in every message for the class)
        const nf = el("label", "ciNextLine"); nf.append(el("span", null, "Next step line for " + (LABEL[cls] || "this class")));
        const ni = el("input"); ni.type = "text"; ni.maxLength = 200; ni.value = nextOf(cls); ni.placeholder = "Example: Tutoring is Tuesday and Thursday mornings at 7:30.";
        ni.onchange = () => { const doc = Object.assign({}, D.ci, { next: Object.assign({}, D.ci.next || {}, { [cls]: ni.value.trim() }), at: Date.now() }); S.edited.delete(f.key); status("Saving…"); saveCi(doc).then(draw); };
        nf.append(ni); panel.append(nf);

        // send it yourself
        const acts = el("div", "ciActs");
        const text = () => ta.value;
        const copy = iconBtn("btn go ciCopy", "copy", "Copy message", async () => {
            try { await navigator.clipboard.writeText(text()); copy.lastChild.textContent = "Copied"; setTimeout(() => { copy.lastChild.textContent = "Copy message"; }, 1800); nudge(); }
            catch (e) { ta.select(); status("Copy did not work here: the message is selected, press Ctrl+C", "bad"); }
        });
        const mail = el("a", "btn ghost ciMail"); mail.innerHTML = svg("mail") + "<span>Email</span>"; mail.href = C.mailto({ subject: d.subject, body: text() });
        mail.onclick = () => { mail.href = C.mailto({ subject: d.subject, body: text() }); nudge(); };
        acts.append(copy, mail);
        if (ab.messageUrl && /^https:\/\//i.test(ab.messageUrl)) {
            const o = el("a", "btn ghost ciApp"); o.href = ab.messageUrl; o.target = "_blank"; o.rel = "noopener"; o.innerHTML = svg("open") + "<span></span>"; o.lastChild.textContent = "Open " + (ab.message || "messages").replace(/\s*\(.*\)\s*$/, ""); acts.append(o);
        }
        const logged = f.last && f.last.d === G.isoDay();
        const logB = iconBtn("btn ghost ciLog", "sent", logged ? "Sent today" : "Mark as sent", () => {
            if (logged) return;
            const doc = C.addLog(D.ci, f.key, { at: Date.now(), d: G.isoDay(), term: S.term, v: f.v == null ? null : Math.round(f.v * 1000) / 1000, tone });
            status("Saving…"); saveCi(doc).then(() => { draw(); showUndo(f); });
        });
        if (logged) logB.setAttribute("aria-disabled", "true");
        acts.append(logB);
        panel.append(acts);
        const note = el("p", "ciHint");
        note.textContent = ab.teacher ? "Mark as sent keeps the date and grade, so the next update can say what changed." : "Add your name and messaging app on Class Pages to sign the message and get an Open button.";
        if (!ab.teacher) { const a = el("a", null, " Open Class Pages"); a.href = "classinfo.html"; note.append(a); }
        panel.append(note);
        function nudge() { if (!logged) { logB.classList.add("pulse"); setTimeout(() => logB.classList.remove("pulse"), 2400); } }
    }
    function showUndo(f) {
        const p = document.querySelector(".ciActs"); if (!p) return;
        const u = el("p", "ciUndo"); u.append(el("span", null, "Logged for " + f.name.split(" ")[0] + ". "));
        u.append(btn("ciLink", "Undo", () => { status("Saving…"); saveCi(C.undoLog(D.ci, f.key)).then(draw); }));
        p.after(u);
    }

    // Layout B (mockup only): a board of cards by group; a card opens the message in a dialog
    function drawBoard(out, A, counts) {
        const board = el("div", "ciBoard");
        ["fail", "close", "missing", "up"].forEach((k) => {
            const col = el("section", "ciCol"); col.dataset.g = k;
            const h = el("h3"); h.innerHTML = svg(k) + "<span></span><b></b>"; h.children[1].textContent = GWORD[k]; h.children[2].textContent = counts[k];
            col.append(h);
            const xs = A.list.filter((f) => f.grp === k);
            if (!xs.length) col.append(el("p", "ciNone", "Nobody"));
            xs.forEach((f) => {
                const c = btn("ciCard", null, () => { S.pick = f.key; S.tone = ""; openDlg(f, xs); });
                c.append(el("b", null, f.name), el("span", "ciGr", f.v == null ? "–" : G.pct(f.v, 1) + " " + (f.letter || "")));
                c.append(el("small", null, (S.period === ALL ? f.per + " · " : "") + (f.missing.length ? f.missing.length + " missing · " : "") + (f.last ? "Last update " + fmtDay(f.last.d || f.last.at) : "No update yet")));
                col.append(c);
            });
            board.append(col);
        });
        out.append(board);
        const ok = A.list.filter((f) => f.grp === "ok");
        if (ok.length) out.append(el("p", "ciOkLine", ok.length + " on track. Pick Everyone to write to any family."));
        if (S.dlgOpen) { const f = A.list.find((x) => x.key === S.pick); if (f) openDlg(f, A.list.filter((x) => x.grp === f.grp)); }
    }
    function openDlg(f, shown) {
        let dlg = $("ciDlg"); if (!dlg) { dlg = el("dialog", "ciDlg pgKid"); dlg.id = "ciDlg"; document.body.append(dlg); dlg.addEventListener("close", () => { S.dlgOpen = false; }); }
        dlg.replaceChildren(); const panel = el("section", "ciPanel"); fillPanel(panel, f, shown);
        const x = btn("btn ghost ciX", "Close", () => dlg.close()); panel.querySelector(".ciPHead").append(x);
        dlg.append(panel); S.dlgOpen = true; if (!dlg.open) dlg.showModal();
    }

    function foot(out, st) {
        const p = el("p", "ciFoot");
        p.textContent = "Failing is under " + Math.round(C.passLine(st) * 100) + "% (your lowest passing letter on the grading scale); close is within " + C.CLOSE_PTS + " points of it. Change the scale in Grades > Setup.";
        out.append(p);
    }
    function empty(h, p, label, href) { const box = el("div", "pgEmpty"); box.append(el("h2", null, h), el("p", null, p)); const a = el("a", "btn go", label); a.href = href; a.style.textDecoration = "none"; box.append(a); return box; }

    draw();
    if (demo) window.__ready = true;
}

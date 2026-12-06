/* ==========================================
   Anchor Board — the planning page for one standard (std.html?code=8.13, Nov 28, 2026).
   Everything a teacher needs to plan a standard on one page: the official wording and parts, where the math is used,
   teacher and student targets, vocabulary, common misconceptions with the fix, one worked example with its check,
   the notes words and plain-words example Eddie wrote (data/stdNotes.js, data/stdExamples.js), the district's
   objectives and prior knowledge, and how many bank problems it has at each level. Read-only: nothing is saved.
========================================== */
import { STANDARDS } from "../data/standards.js?v=60";
import { STD_EXAMPLES } from "../data/stdExamples.js?v=1";
import { STD_NOTES } from "../data/stdNotes.js?v=3";
import { contentOf, loadContent, fx } from "./stdContent.js?v=2";
import { rich } from "./weekSheets.js?v=69";

const qs = new URLSearchParams(location.search), demo = qs.has("demo");
const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function R(tag, cls, text) { const e = el(tag, cls); e.appendChild(rich(text)); return e; }
const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };

// Every standard once, in the order the classes list them (7th, 8th, 8th Accelerated first, then 2nd–6th, then high school).
const ORDER = ["7th", "8th", "8th-acc", "g2", "g3", "g4", "g5", "g6", "geo", "alg2", "precalc", "mm", "afm"];
const ALL = []; const seen = new Set();
ORDER.concat(Object.keys(STANDARDS).filter((k) => !ORDER.includes(k))).forEach((k) => ((STANDARDS[k] || {}).standards || []).forEach((s) => {
    if (seen.has(s.code)) return; seen.add(s.code); ALL.push({ s, cls: k, label: STANDARDS[k].label || k });
}));
const fileOf = (code, cls) => (cls === "7th" ? "g7" : cls === "8th" ? "g8" : cls === "8th-acc" ? (code.startsWith("Alg I.") ? "alg1" : "g8") : cls);
const find = (code) => ALL.find((x) => x.s.code.toLowerCase() === String(code || "").trim().toLowerCase());
const href = (code) => "std.html?code=" + encodeURIComponent(code) + (demo ? "&demo" : "");

function section(title, cls) { const s = el("section", "sp-sec " + (cls || "")); s.appendChild(el("h2", null, title)); return s; }
function copyBtn(text) {
    const b = el("button", "st-copy", "Copy"); b.type = "button";
    b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Select it"; } setTimeout(() => (b.textContent = "Copy"), 1400); };
    return b;
}
function bullets(list, cls) { const ul = el("ul", cls || "sp-list"); list.forEach((t) => ul.appendChild(R("li", null, t))); return ul; }

async function bankCounts(code) {
    try {
        const { loadStdBank } = await import("./stdBank.js?v=7");
        const items = (await loadStdBank()).filter((x) => x.std === code);
        const by = [1, 2, 3].map((l) => items.filter((x) => x.lvl === l).length);
        return { n: items.length, by };
    } catch { return null; }
}

async function draw(code) {
    const page = $("page"); page.textContent = "";
    const hit = find(code);
    if (!hit) { page.appendChild(el("div", "pl-empty", code ? "No standard “" + code + "” on the site. Try 8.13, Alg I.20 or 5.12." : "Pick a standard above.")); return; }
    const { s, cls, label } = hit;
    document.title = s.code + " | Plan a Standard | Anchor Board";
    if (!contentOf(s.code)) await loadContent(fileOf(s.code, cls));
    const C = contentOf(s.code), mine = STD_EXAMPLES[s.code], N = STD_NOTES[s.code];

    // Previous / next in the same course
    const list = ALL.filter((x) => x.cls === cls), i = list.findIndex((x) => x.s.code === s.code);
    [["prev", list[i - 1]], ["next", list[i + 1]]].forEach(([id, x]) => { const a = $(id); a.style.visibility = x ? "" : "hidden"; if (x) { a.href = href(x.s.code); a.title = x.s.code; } });

    // Head: code, course, the official standard
    const head = el("header", "sp-head" + (s.critical ? " crit" : ""));
    const top = el("div", "st-top"); top.appendChild(el("span", "st-code", s.code)); top.appendChild(el("span", "pl-chip", label));
    if (s.critical) top.appendChild(el("span", "pl-chip k-crit", "★ Critical"));
    if (s.domain) top.appendChild(el("span", "sp-domain", s.domain));
    top.appendChild(copyBtn(s.code + " " + s.text + (s.parts.length ? "\n" + s.parts.map((p) => p.l + ". " + p.text).join("\n") : "")));
    head.appendChild(top);
    head.appendChild(el("h1", "sp-title", (mine && mine.skill) || s.text.split(/[,;.]/)[0]));
    head.appendChild(el("p", "st-text", s.text));
    if (s.parts.length) { const ol = el("ol", "st-parts"); s.parts.forEach((p) => { const li = el("li"); li.appendChild(el("b", null, p.l + ".")); li.appendChild(document.createTextNode(" " + p.text)); ol.appendChild(li); }); head.appendChild(ol); }
    page.appendChild(head);

    if (!C) { page.appendChild(el("div", "pl-empty", "No content bank entry for " + s.code + " yet.")); return; }

    // Where it's used
    const hook = el("aside", "sp-hook"); hook.appendChild(el("b", null, "Where it's used")); hook.appendChild(R("p", null, fx(C.hook))); page.appendChild(hook);

    // Targets
    const tg = section("Learning targets"), grid = el("div", "sp-two");
    const t1 = el("div", "sp-card"); t1.appendChild(el("h3", null, "For you (teacher)")); t1.appendChild(bullets(C.teacher.map(fx))); t1.appendChild(copyBtn(C.teacher.join("\n")));
    const t2 = el("div", "sp-card"); t2.appendChild(el("h3", null, "For students")); t2.appendChild(bullets(C.student.map(fx))); t2.appendChild(copyBtn(C.student.join("\n")));
    if (mine && mine.plain) t2.appendChild(R("p", "sp-own", "Your own line: " + mine.plain));
    grid.appendChild(t1); grid.appendChild(t2); tg.appendChild(grid); page.appendChild(tg);

    // Vocabulary
    const vs = section("Vocabulary (" + C.vocab.length + ")"), dl = el("dl", "sp-vocab");
    C.vocab.forEach((v) => { dl.appendChild(el("dt", null, v.term)); dl.appendChild(R("dd", null, fx(v.def))); });
    vs.appendChild(dl); vs.appendChild(copyBtn(C.vocab.map((v) => v.term + ": " + v.def).join("\n"))); page.appendChild(vs);

    // Misconceptions
    const ms = section("Common misconceptions (" + C.mistakes.length + ")");
    C.mistakes.forEach((m, k) => {
        const c = el("div", "sp-card sp-mis");
        c.appendChild(R("p", "sp-wrong", (k + 1) + ". " + fx(m.wrong)));
        const ex = el("p", "sp-ex"); ex.appendChild(el("b", null, "Looks like: ")); ex.appendChild(rich(fx(m.example))); c.appendChild(ex);
        const fix = el("p", "sp-fix"); fix.appendChild(el("b", null, "Fix: ")); fix.appendChild(rich(fx(m.fix))); c.appendChild(fix);
        ms.appendChild(c);
    });
    page.appendChild(ms);

    // Worked example
    const E = C.example, es = section("Worked example");
    es.appendChild(R("p", "sp-q", fx(E.q)));
    const ol = el("ol", "sp-steps");
    E.steps.forEach((st) => {
        const li = el("li"); li.appendChild(el("b", null, st.title));
        (st.math || []).forEach((m) => li.appendChild(R("div", "sp-math", fx(m))));
        li.appendChild(R("p", "sp-why", fx(st.why))); ol.appendChild(li);
    });
    es.appendChild(ol);
    const ans = el("p", "sp-ans"); ans.appendChild(el("b", null, "Answer: ")); ans.appendChild(rich(fx(E.answer))); es.appendChild(ans);
    const chk = el("p", "sp-check"); chk.appendChild(el("b", null, "Check: ")); chk.appendChild(rich(fx(E.check))); es.appendChild(chk);
    if (E.picture && E.picture.desc) { const p = el("p", "sp-pic"); p.appendChild(el("b", null, "Picture idea (" + E.picture.name.replace(/-/g, " ") + "): ")); p.appendChild(rich(fx(E.picture.desc))); es.appendChild(p); }
    page.appendChild(es);

    // Eddie's own words for this standard, when he has them
    if (mine || N) {
        const os = section("Your words for this standard", "sp-mine");
        if (N && N.big) { os.appendChild(el("h3", null, "Big idea (guided notes)")); os.appendChild(bullets(N.big)); }
        if (N && N.steps) { os.appendChild(el("h3", null, "Steps (guided notes)")); const o = el("ol", "sp-list"); N.steps.forEach((t) => o.appendChild(R("li", null, t))); os.appendChild(o); }
        if (mine && mine.problem) {
            os.appendChild(el("h3", null, "What it looks like in class")); os.appendChild(R("p", "sp-q", mine.problem));
            os.appendChild(bullets((mine.steps || []).map((st) => (st.show ? st.show + "  (" + st.say + ")" : st.say))));
        }
        page.appendChild(os);
    }

    // District objectives and prior knowledge
    if ((s.objectives || []).length || (s.prior || []).length) {
        const ds = section("From the district docs"), g = el("div", "sp-two");
        if (s.objectives.length) { const c = el("div", "sp-card"); c.appendChild(el("h3", null, "Learning objectives")); c.appendChild(bullets(s.objectives)); g.appendChild(c); }
        if (s.prior.length) { const c = el("div", "sp-card"); c.appendChild(el("h3", null, "Prior knowledge")); c.appendChild(bullets(s.prior)); g.appendChild(c); }
        ds.appendChild(g); page.appendChild(ds);
    }

    // Question bank
    const bs = section("In the question bank"), bp = el("p", "sp-bank", "Counting…"); bs.appendChild(bp); page.appendChild(bs);
    const bc = await bankCounts(s.code);
    bp.textContent = !bc ? "Could not load the question bank." : !bc.n ? "No bank problems for " + s.code + " yet." : bc.n + " problems: " + bc.by[0] + " on-ramp, " + bc.by[1] + " on level, " + bc.by[2] + " stretch. ";
    if (bc && bc.n) { const a = el("a", null, "Open the Question Bank"); a.href = "bank.html" + (demo ? "?demo" : ""); bp.appendChild(a); }
}

// Go-to box: every code on the site
const dl = $("codes"); ALL.forEach((x) => { const o = el("option"); o.value = x.s.code; o.label = x.label; dl.appendChild(o); });
$("go").onchange = () => { const h = find($("go").value); if (h) location.href = href(h.s.code); };
$("go").onkeydown = (e) => { if (e.key === "Enter") { const h = find($("go").value); if (h) location.href = href(h.s.code); } };
$("print").onclick = () => window.print();
$("back").href = "standards.html" + (demo ? "?demo" : "");

const start = qs.get("code") || "7.1";
await draw(start);

const store = await import(demo ? "./localStore.js?v=57" : "./boardStore.js?v=60");
const user = await store.ready();
if (!user) location.replace("login.html");
else { $("who").textContent = demo ? "This device only, nothing is saved" : "Signed in as " + user.name; status(demo ? "This device only" : "Ready", "ok"); }


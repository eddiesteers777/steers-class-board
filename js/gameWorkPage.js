/* ==========================================
   Anchor Board — Game work, the teacher's dashboard (gamework.html, Students > Assignments > Game work; Dec 25 2026, QUEUE 391). Eddie: "I want an easy way to
   assign students work and sometimes they can play the game of their choice while doing it. Some games though are to specific standards".

   Pick a class. No game work yet: four questions (the standard, the games, when they are done, who gets it) and Give. Given: who is done, who is working, who hasn't
   started and who to check in with, with Change it, open everything, and Take it back. Only games that can ask the standard are ever offered (js/gameWork.js).
   Step 3, the same day: a few students can have their own instead of the class's (js/gameWork.js FEW). Each group has its own card, with who is in it and how they are doing.
   Reads and saves through the hub server (functions-hub ops tGames, tGame), and reads the marks on the Standards page (standards/progress) for what each class is on.
   Nothing is picked for a class without the teacher's own tap on Give. ?demo: made-up classes (js/gameWorkDemo.js), nothing read or saved.
========================================== */
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";
import { STANDARDS } from "../data/standards.js?v=68";
import { GAMES, GOALS, gamesFor, whyNot, fromBank, isDone, needsHelp, FEW, mark } from "./gameWork.js?v=6";
import { artOf, topic, inOrder } from "./gameWorkCard.js?v=6";

const $ = (id) => document.getElementById(id), DEMO = new URLSearchParams(location.search).has("demo"), EVERY = 30e3;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null && k !== "" && k !== false)); return e; };
/** f: the name the keyboard's place is kept by when the page is drawn again. */
const btn = (cls, f, fn, ...kids) => { const b = el("button", cls, ...kids); b.type = "button"; b.dataset.f = f; b.onclick = fn; return b; };
const ICON = {
    kids: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6M18.2 14.8c1.9.7 3 2.3 3.3 4.7"/>',
    tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    pad: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".6"/><circle cx="18" cy="13.5" r=".6"/>', flag: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>', lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', open: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>', swap: '<path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>',
};
const svg = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "gpI"); s.innerHTML = ICON[k]; return s; };
const B = (t) => el("b", "", t), many = (n, w) => n + " " + w + (n === 1 ? "" : "s"), and = (l) => l.join(", ").replace(/, ([^,]*)$/, " and $1"), keep = (v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem("anchorboard-gamework") || "{}") || {}; localStorage.setItem("anchorboard-gamework", JSON.stringify(v)); } catch (e) { /* ok */ } return {}; };
const MARK = { teaching: "Teaching", reteach: "Reteach", taught: "Taught" }, pic = (g) => { const i = el("img"); i.src = artOf(g); i.alt = ""; i.width = 420; i.height = 296; i.loading = "lazy"; return i; };
const ago = (ms) => (ms < 9e4 ? "just now" : ms < 36e5 ? Math.round(ms / 6e4) + " min ago" : ms < 864e5 ? many(Math.round(ms / 36e5), "hour") + " ago" : many(Math.round(ms / 864e5), "day") + " ago"), clock = (t) => { const [h, m] = String(t || "").split(":").map(Number); return isFinite(h) && isFinite(m) ? (h % 12 || 12) + ":" + String(m).padStart(2, "0") : ""; };

export async function mountGameWork(opts = {}) {
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
    const demo = DEMO ? await import("./gameWorkDemo.js?v=6") : null, weeks = demo ? null : await import("../data/weeks.js?v=64"), PER = opts.periods || (demo ? demo.PERIODS : weeks.PERIODS), CLS = Object.fromEntries(PER);
    const listOf = (c) => (STANDARDS[c] && STANDARDS[c].standards) || [], nameOf = (c) => { const w = ((weeks && weeks.WEEKS) || []).find((x) => x.classes && x.classes[c] && x.classes[c].label); return (w && String(w.classes[c].label).slice(0, 40)) || (STANDARDS[c] || {}).label || ""; };
    const games = (std) => { const g = gamesFor(std); return g.made.concat(g.any); }, last = keep();
    const want = new URLSearchParams(location.search).get("per"), S = { per: PER.some((x) => x[0] === want) ? want /* from the Remote */ : PER.some((x) => x[0] === sharedPeriod("")) ? sharedPeriod("") : PER[0][0], all: null, at: 0, skew: 0, hrs: null, marks: {}, err: "", busy: "", sure: "", oops: "", f: null };
    const form = (o) => Object.assign({ std: "", mode: "choice", off: new Set(), one: "", n: GOALS.includes(last.n) ? last.n : 15, lk: last.lk !== false, also: new Set(), list: false, q: "", edit: false, again: false, few: false, who: new Set(), x: "" /* the group this changes */ }, o);
    const of = (p) => Object.assign({ w: null, kids: [], xs: [], nms: [] }, S.all && S.all[p]), any = (p) => !!of(p).w || of(p).xs.length > 0, doneIn = (p) => { const { w, kids } = of(p); return w ? kids.filter((k) => isDone(w, k.r)).length : 0; };
    /** The standards marked on the Standards page for this class: Teaching, then Reteach, then the ones taught last. Only ones a game can ask. */
    const marked = (c) => { const m = S.marks[c] || {}, rank = { teaching: 0, reteach: 1, taught: 2 }, i = Object.fromEntries(listOf(c).map((s, n) => [s.code, n])); return Object.keys(m).filter((k) => k in i && m[k] && m[k].s in rank && games(k).length).sort((a, b) => rank[m[a].s] - rank[m[b].s] || String(m[b].d || "").localeCompare(String(m[a].d || "")) || i[a] - i[b]).slice(0, 4).map((k) => [k, m[k].s]); };
    const picked = () => { const f = S.f, l = games(f.std); return f.mode === "one" ? (l.includes(f.one) ? [f.one] : l.slice(0, 1)) : l.filter((g) => !f.off.has(g)); };
    const targets = () => [S.per, ...PER.map((x) => x[0]).filter((p) => p !== S.per && S.f.also.has(p))];
    /** Step 3: the students picked, in the class list's order. */
    const few = () => { const f = S.f; return f.few ? (of(S.per).nms || []).filter((nm) => f.who.has(nm)) : []; }, group = (k) => of(S.per).xs.find((x) => x.w.k === k) || null, some = (l) => (l.length > 3 ? many(l.length, "student") : and(l));
    /** What is being changed: that group's work, the class's, or nothing yet. */
    const base = () => { const f = S.f, g = f.x && group(f.x); return f.x ? (g ? g.w : null) : f.few ? null : of(S.per).w; };
    /** The ones picked who have started something of their own that this would take the place of. */
    const moved = () => { const f = S.f, l = few(); return of(S.per).xs.flatMap((x) => (x.w.s === f.std && !again() ? [] : x.kids.filter((k) => l.includes(k.nm) && k.n && !isDone(x.w, k.r)).map((k) => [k.nm, x.w.s]))); };
    /** What the ones picked have on this standard now. All finished: it is a new count for them, from 0. */
    const onStd = () => { const l = few(), { w, kids, xs } = of(S.per); return [{ w, kids }, ...xs].filter((x) => x.w && x.w.s === S.f.std).flatMap((x) => x.kids.filter((k) => l.includes(k.nm)).map((k) => ({ ...k, done: isDone(x.w, k.r) && k.r >= S.f.n }))); };
    const again = () => { const f = S.f, l = few(), h = onStd(); return f.again || (!!f.std && l.length > 0 && !(f.x && base() && base().s === f.std) && h.length === l.length && h.every((k) => k.done)); };
    /** What happens to the counts of the ones picked, in a sentence. */
    const counts = () => { const f = S.f, w = of(S.per).w, h = onStd().filter((k) => k.n), one = few().length === 1; if (!f.std) return ""; if (again()) return (one ? "They" : "They all") + " finished " + f.std + ", so this starts at 0. "; return (h.length ? (h.length === few().length ? "They keep" : and(h.map((k) => k.nm)) + (h.length === 1 ? " keeps" : " keep")) + " the count they have on " + f.std + ". " : "") + (w && w.s !== f.std ? "What they have done on the class's " + w.s + " is kept for when they go back to it. " : ""); };
    /** The classes whose unfinished work this would take the place of. */
    const allDone = (p) => { const { w, kids } = of(p); return !!w && kids.length > 0 && kids.every((k) => isDone(w, k.r)); };
    const loses = () => targets().filter((p) => { const { w, kids } = of(p); return w && w.s !== S.f.std && kids.some((k) => k.n && !isDone(w, k.r)); });

    const user = demo ? { uid: "demo" } : await (await import("./boardStore.js?v=63")).ready();
    if (!user) { location.replace("login.html"); return; }
    let call = opts.call || (demo && demo.call);
    if (!call) { const [{ app }, { getFunctions, httpsCallable }] = await Promise.all([import("./firebase.js"), import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js")]), fn = httpsCallable(getFunctions(app, "us-central1"), "hub", { timeout: 30000 }); call = async (data) => (await fn(data)).data; }
    const why = (e) => { const c = String((e && e.code) || "").replace(/^functions\//, ""), m = (e && e.message) || ""; return c === "not-found" || /Unknown request/.test(m) ? "The student page's server is still being updated. Try again in a few minutes." : ["internal", "unavailable", "deadline-exceeded", ""].includes(c) ? "Couldn't reach the student page's server. Try again in a minute." : m || "Something went wrong."; };

    /* ---------- reading ---------- */
    const take = (r) => { S.all = Object.assign({}, S.all, r.per); S.hrs = r.hrs || null; S.at = Date.now(); S.skew = (r.now || Date.now()) - Date.now(); S.err = ""; status(demo ? "Sample classes" : "Live", "ok"); };
    let beat = 0, asked = 0;
    async function load(pers) {
        const n = ++asked; try { const r = await call({ op: "tGames", pers }); if (n !== asked || S.busy) return; take(r); draw(true); } catch (e) { if (n !== asked) return; status("Not connected", "bad"); if (!S.all) { S.err = why(e); draw(); } }
    }
    async function save(d, say) {
        S.busy = "yes"; S.oops = ""; asked++; draw(); let ok = false;
        try { take(await call(Object.assign({ op: d.who || d.x ? "tFew" : "tGame" }, d))); ok = true; if (d.std && !d.who && !d.x && d.pers.some((p) => of(p).w && of(p).w.gs.length < d.gs.length)) say = "Given, but some of the games are still being added to the site. Use Change it in a few minutes to add them."; } catch (e) { S.oops = why(e); if (/Look again\.$/.test(S.oops)) { S.f = null; const t = S.oops; const see = () => { S.oops = t; draw(); const b = $("out").querySelector(".gpBad"); if (b) b.scrollIntoView({ block: "center" }); }; setTimeout(() => { see(); load([S.per]).then(see); }, 0); } }
        S.busy = ""; S.sure = ""; if (ok) { S.f = null; toast(say); } draw(); if (ok) { const h = $("out").querySelector("h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } return ok;
    }
    let tt = 0; const toast = (t) => { const n = $("say"); n.replaceChildren(svg("tick"), document.createTextNode(t)); n.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => { n.classList.remove("on"); }, 4200); };
    const pers = PER.map((x) => x[0]);
    setInterval(() => { if (document.visibilityState !== "visible" || S.busy || !S.all) return; beat++; const w = any(S.per); if (beat % 6 === 0 ? pers.some(any) : w) load(beat % 6 === 0 ? pers : [S.per]); }, opts.every || EVERY);   // the class on the screen; the others now and then
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.all && !S.busy && Date.now() - S.at > 15e3) load(pers); });

    /* ---------- the page ---------- */
    const go = (o) => { hush(); Object.assign(S.f, o); S.oops = ""; S.sure = ""; draw(); };
    /** What the page starts from when nothing is given: the newest standard marked Teaching, for the teacher to change or give. */
    function start(p) { const m = marked(CLS[p]); return form({ std: m.length && m[0][1] !== "taught" ? m[0][0] : "" }); }
    const hush = () => { clearTimeout(tt); $("say").classList.remove("on"); };
    function pick(p) { hush(); S.per = p; saveSharedPeriod(p); S.f = null; S.sure = ""; S.oops = ""; draw(); if (any(p)) load([p]); }
    function draw(soft) {
        const at = document.activeElement, f = at && at.dataset ? at.dataset.f : "", caret = at && at.tagName === "INPUT" ? at.selectionStart : -1, y = scrollY; cards(); const live = S.all && of(S.per).w && !(S.f && S.f.edit);
        const bs = $("out").querySelector(".gpFews"); if (!soft || live || !$("out").querySelector(".gpBuild")) $("out").replaceChildren(...(S.err ? [problem()] : !S.all ? [...$("out").childNodes] : live ? liveView() : (S.f && S.f.edit ? [] : [fews()]).concat(builder()))); else if (bs) bs.replaceWith(fews());   // soft: news from the server. What the teacher is filling in stays as it is.
        if (scrollY !== y) scrollTo(0, y); if (!f) return; const n = [...document.querySelectorAll("[data-f]")].find((x) => x.dataset.f === f); if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); if (caret >= 0 && n.setSelectionRange) n.setSelectionRange(caret, caret); }
    }
    const problem = () => { const b = el("section", "gpCard gpErr", el("h2", "", "Game work isn't loading"), el("p", "", S.err), btn("btn", "again", () => { S.err = ""; $("out").replaceChildren(el("p", "gpMute", "Trying again…")); load(pers); }, "Try again")); b.setAttribute("role", "alert"); return b; };
    function cards() {
        $("cards").replaceChildren(...PER.map(([p, c]) => {
            const { w, kids } = of(p), d = doneIn(p), b = btn("gpPer", "per-" + p, () => pick(p), B(p + " period"), el("small", "", nameOf(c)), el("small", "", !S.all ? (S.err ? "Not loaded" : "Loading…") : w ? w.s + (kids.length ? ", " + d + " of " + kids.length + " done" : " given") : of(p).xs.length ? "Nothing for the class" : "Nothing given"), of(p).xs.length ? el("small", "", many(of(p).xs.reduce((a, x) => a + x.kids.length, 0), "student") + " with their own") : ""); b.setAttribute("aria-pressed", String(p === S.per)); b.disabled = !!S.busy;   // one save at a time: what it says next is about this class
            if (w) { const i = el("i"); i.style.width = (kids.length ? Math.round((d / kids.length) * 100) : 0) + "%"; b.append(el("span", "gpBar", i)); } return b;
        }));
    }
    const head = (n, t, ...r) => el("header", "", n ? el("span", "gpNum", String(n)) : "", el("h2", "", t), ...r);
    const said = (std) => [B(std), " " + topic(std)], sw = (f, on, label, fn) => { const b = btn("gpSw", f, fn, el("i")); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(on)); b.setAttribute("aria-label", label); return b; };
    const pill = (f, on, fn, ...t) => { const b = btn("gpPill", f, fn, ...t); b.setAttribute("aria-pressed", String(on)); return b; };
    /** School hours are on and it is outside them: students can't open anything but their work. */
    const shut = () => (S.hrs && S.hrs.on && !S.hrs.open ? el("p", "gpNote", svg("lock"), el("span", "", "The games on the student page are closed right now. " + (clock(S.hrs.s) ? "On school days they open from " + clock(S.hrs.s) + " to " + clock(S.hrs.e) + "." : "They open during school hours."))) : "");

    /* ---------- giving it ---------- */
    function builder() {
        if (!S.f) S.f = start(S.per); const f = S.f, c = CLS[S.per], list = listOf(c);
        if (!list.some((s) => games(s.code).length)) return [el("section", "gpCard", el("h2", "", "No games for this class yet"), el("p", "gpMute", "The games ask 7th grade, 8th grade and Algebra I standards."))];
        const l = f.std ? games(f.std) : [], left = el("div", ""), had = base(); left.append(standards(c, list), f.std ? which(l) : later(2, "Which games?"), f.std ? when() : later(3, "When are they done?"), f.std ? whoCard() : later(4, "Who gets it?"));
        const wrap = el("div", "gpBuild", left, side(l)); return [f.edit ? el("div", "gpBack", btn("btn ghost", "keep", () => { S.f = null; S.sure = ""; S.oops = ""; draw(); }, "Keep it as it is"), el("span", "", ...(f.x ? [f.again ? "Something new for " : "Changing what you gave ", B(some(group(f.x) ? group(f.x).kids.map((k) => k.nm) : [])), had ? (f.again ? ". They finished " + had.s + "." : ", " + had.s + ".") : "."] : f.few ? ["Their own game work for a few students in " + S.per + " period. The rest keep what they have."] : !had ? ["Nothing is given to " + S.per + " period right now."] : f.again ? [S.per + " period finished ", B(had.s), ". Pick what's next. The same standard again starts everyone at 0."] : ["Changing " + S.per + " period's game work, ", B(had.s), "."]))) : "", wrap].filter(Boolean);
    }
    const later = (n, t) => el("section", "gpCard gpLater", head(n, t), el("p", "gpMute", "Pick a standard first."));
    const setStd = (s) => go({ std: s, off: new Set(), one: "", list: false, q: "", also: new Set([...S.f.also].filter((p) => listOf(CLS[p]).some((x) => x.code === s))) });
    const howMany = (s) => { const g = gamesFor(s), n = g.made.length + g.any.length; return many(n, "game") + (g.made.length ? ", " + g.made.length + " made for it" : ""); };
    function stdTile(s, m) { const b = btn("gpStd", "std-" + s, () => setStd(s), el("span", "gpTop", B(s), m ? el("span", "gpTag " + m, MARK[m]) : ""), el("span", "gpN", topic(s)), el("small", "", howMany(s))); b.setAttribute("aria-pressed", String(s === S.f.std)); return b; }
    function standards(c, list) {
        const f = S.f, m = marked(c), open = f.list || !m.length, more = m.length ? btn("gpLink r", "all", () => go({ list: !f.list, q: "" }), f.list ? "Hide the list" : "All " + list.length + " standards") : ""; if (more) more.setAttribute("aria-expanded", String(open));
        const sec = el("section", "gpCard", head(1, "What are they practicing?", more)), grid = el("div", "gpStds", ...m.map(([s, k]) => stdTile(s, k)), f.std && !m.some((x) => x[0] === f.std) ? stdTile(f.std, "") : ""); if (grid.childNodes.length) sec.append(grid); if (!m.length) sec.append(el("p", "gpMute", "Mark a standard Teaching on the Standards page and it shows up here first. For now, pick from the list."));
        if (!open) return sec; const q = f.q.trim().toLowerCase(), hit = list.filter((s) => !q || (s.code + " " + topic(s.code) + " " + s.text).toLowerCase().includes(q)), i = el("input"); i.type = "search"; i.placeholder = "Find a standard"; i.setAttribute("aria-label", "Find a standard"); i.value = f.q; i.dataset.f = "find"; i.oninput = () => go({ q: i.value });
        sec.append(el("label", "gpFind", svg("search"), i), el("div", "gpAll", ...hit.map((s) => { const n = games(s.code).length, b = btn("", "row-" + s.code, () => setStd(s.code), B(s.code), el("span", "", topic(s.code)), el("small", "", n ? many(n, "game") : "No games yet")); b.disabled = !n; b.title = s.text; b.setAttribute("aria-pressed", String(s.code === f.std)); return b; }), hit.length ? "" : el("p", "gpMute", "Nothing matches \"" + f.q + "\"."))); return sec;
    }
    function tile(g, on) {
        const f = S.f, b = btn("gpTile", "g-" + g, () => { if (f.mode === "one") { go({ one: g }); return; } const off = new Set(f.off); if (off.has(g)) off.delete(g); else off.add(g); go({ off }); }, pic(g), el("span", "gpCk", svg("tick")), el("span", "gpT", B(GAMES[g].t), el("small", "", GAMES[g].d))); b.setAttribute("aria-pressed", String(on)); return b;
    }
    function which(l) {
        const f = S.f, on = picked(), G = gamesFor(f.std), seg = el("div", "gpSeg", ...[["choice", "Let them choose"], ["one", "Everyone plays one"]].map(([k, t]) => { const b = btn("", "mode-" + k, () => go({ mode: k }), t); b.setAttribute("aria-pressed", String(f.mode === k)); return b; })); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "How they play");
        const sec = el("section", "gpCard", head(2, "Which games?", l.length > 1 ? seg : ""), fromBank(f.std) ? el("p", "gpNote", svg("book"), el("span", "", "For " + f.std + " the games ask problems from your question bank, so one can come back, and it can be the same as one on a quiz you made from the bank.")) : "");
        const part = (t, sub, gs, k) => { if (!gs.length) return; const every = gs.every((g) => on.includes(g)); sec.append(el("div", "gpGh", el("h3", "", t), el("span", "", sub), f.mode === "choice" && gs.length > 2 ? btn("gpLink r", "tick-" + k, () => { const off = new Set(f.off); gs.forEach((g) => (every ? off.add(g) : off.delete(g))); go({ off }); }, every ? "Untick all" : "Tick all") : ""), el("div", "gpTiles", ...gs.map((g) => tile(g, on.includes(g))))); };
        part("Made for " + f.std, "The math is the game", G.made, "made"); part("Works with any standard", "Asks only " + f.std + " while this is on", G.any, "any");
        const d = el("details", "gpNo", el("summary", "", many(G.no.length, "game") + (G.no.length === 1 ? " doesn't" : " don't") + " fit " + f.std + ". See why"), el("ul", "", ...G.no.map((g) => el("li", "", B(GAMES[g].t), el("span", "", " " + whyNot(g)))))); d.open = !!f.no; d.ontoggle = () => { f.no = d.open; }; sec.append(d); return sec;
    }
    function when() {
        const f = S.f, opt = (t, d, r) => el("div", "gpOpt", el("div", "", B(t), el("p", "", d)), r);
        const goals = el("div", "gpPills", ...GOALS.map((n) => pill("n-" + n, f.n === n, () => go({ n }), String(n))));
        goals.setAttribute("role", "group"); goals.setAttribute("aria-label", "Right answers");
        return el("section", "gpCard", head(3, "When are they done?"), el("div", "gpOpts", opt("Right answers", "In any mix of the games. A miss never takes one away.", goals), opt("Everything else waits until they finish", "The Arcade, the town, My Path and the Wardrobe show a lock. My work, live class games and path steps you sent stay open.", sw("lk", f.lk, "Everything else waits until they finish", () => go({ lk: !f.lk })))));
    }
    /** Step 3: the class, or a few of them. */
    function whoCard() {
        const f = S.f, { nms, xs } = of(S.per), seg = el("div", "gpSeg", ...[[false, "Everyone"], [true, "Pick students"]].map(([k, t]) => { const b = btn("", "few-" + k, () => go({ few: k }), t); b.setAttribute("aria-pressed", String(f.few === k)); return b; })); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Who gets it");
        const sec = el("section", "gpCard", head(4, "Who gets it?", f.x || !nms.length ? "" : seg));
        if (f.few) {
            const l = el("div", "gpPills gpWho", ...nms.map((nm) => { const x = xs.find((g) => g.w.k !== f.x && g.kids.some((k) => k.nm === nm)); return pill("who-" + nm, f.who.has(nm), () => { const w = new Set(f.who); if (w.has(nm)) w.delete(nm); else w.add(nm); go({ who: w }); }, nm, x ? el("small", "", "has " + x.w.s) : ""); })); l.setAttribute("role", "group"); l.setAttribute("aria-label", "Students in " + S.per + " period");
            sec.append(l, el("p", "gpMute", (of(S.per).w ? "They get this instead of the class's. " : "") + (f.who.size ? counts() : "") + "No other student's page shows it.")); return sec;
        }
        const own = xs.flatMap((x) => x.kids.map((k) => k.nm)), others = PER.filter(([p, c]) => p !== S.per && listOf(c).some((s) => s.code === f.std)), also = el("div", "gpPills", ...others.map(([p]) => { const w = of(p).w; return pill("also-" + p, f.also.has(p), () => { const a = new Set(f.also); if (a.has(p)) a.delete(p); else a.add(p); go({ also: a }); }, p, w ? el("small", "", "has " + w.s) : ""); }));
        also.setAttribute("role", "group"); also.setAttribute("aria-label", "Other classes"); sec.append(el("p", "gpMute", own.length ? "Everyone in " + S.per + " period except " + and(own) + ", who " + (own.length === 1 ? "keeps the work" : "keep the work") + " you gave them." : "Everyone in " + S.per + " period.")); if (others.length) sec.append(el("div", "gpOpts gpAlso", el("div", "gpOpt", el("div", "", B("Give it to another class too"), el("p", "", "Same standard, same games.")), also))); return sec;
    }
    function preview(w) { const u = "peek.html?h=1&gw=" + encodeURIComponent(w.s) + "&games=" + w.gs.join(",") + "&goal=" + w.n + (w.lk ? "" : "&open=1"), a = el("a", "btn ghost gpSee", svg("eye"), "See it as a student"); a.href = u; a.target = "_blank"; a.rel = "noopener"; return a; }
    function side(l) {
        const f = S.f, on = f.std ? picked() : [], a = el("aside", "gpSide"), to = targets(), had = base(), fw = few(), whom = f.few ? some(fw) : and(to) + " period", same = f.edit && !f.again && had && had.s === f.std;
        const li = (i, ...t) => el("li", "", svg(i), el("span", "", ...t));
        if (!f.std) { a.append(el("section", "gpCard", el("h2", "", fw.length ? "Almost ready" : "Ready to give"), fw.length ? el("ul", "gpSum", li("kids", B(and(fw))), li("book", "Pick a standard for " + (fw.length === 1 ? "them" : "these " + fw.length))) : el("p", "gpMute", "Pick a standard, and what students get shows up here."))); return a; }   // who it is for shows at once: "Give these 2 something else" lands here with no standard yet
        const c = el("section", "gpCard", el("h2", "", f.few && !fw.length ? "Almost ready" : same ? "Ready to change" : "Ready to give"), el("ul", "gpSum", li("book", ...said(f.std)), li("kids", ...(!f.few ? ["Everyone in ", B(and(to) + " period"), to.length === 1 && of(S.per).xs.length ? " without their own" : ""] : fw.length ? [B(and(fw))] : ["Pick at least one student"])), li("pad", ...(!on.length ? ["Tick at least one game"] : on.length === 1 ? [f.mode === "one" || l.length === 1 ? "Everyone plays " : "They play ", B(GAMES[on[0]].t)] : ["They choose from ", B(many(on.length, "game"))])), li("flag", "Done at ", B(f.n + " right answers")), li(f.lk ? "lock" : "open", f.lk ? "Everything else opens when they finish" : "Everything else stays open")));
        const gone = f.few ? [] : loses(), mv = f.few ? moved() : [], words = f.few && !fw.length ? "Pick who gets it" : (same ? "Save it for " : "Give to ") + whom, send = () => { keep({ n: f.n, lk: f.lk }); if (f.few) { save({ pers: [S.per], std: f.std, gs: inOrder(on), n: f.n, lk: f.lk, who: fw, ...(f.x && { x: f.x, sig: f.sig }), ...(again() && { again: true }) }, same ? "Changed for " + whom + ". " + (fw.every((nm) => had.who.includes(nm)) ? (fw.length === 1 ? "They keep their count." : "Everyone keeps their count.") : "They see it in about a minute.") : "Given to " + whom + ". They see it in about a minute."); return; } save({ pers: to, std: f.std, gs: inOrder(on), n: f.n, lk: f.lk, ...(f.again && { again: to.filter((p) => p === S.per || allDone(p)) }) }, same ? "Changed for " + and(to) + " period. Everyone keeps their count." : "Given to " + and(to) + " period. Students see it in about a minute."); };
        if (S.sure === "give") c.append(el("div", "gpAsk", el("p", "", ...gone.flatMap((p) => { const { w, kids } = of(p), n = kids.filter((k) => k.n && !isDone(w, k.r)).length; return [B(p + " period"), " has " + w.s + " now, and " + many(n, "student") + " started it and " + (n === 1 ? "hasn't" : "haven't") + " finished. "]; }), ...mv.flatMap(([nm, s]) => [B(nm), " started " + s + " and hasn't finished. "]), "This takes its place."), btn("btn go", "yes", send, "Replace it"), btn("btn ghost", "no", () => { S.sure = ""; draw(); }, "Not now")));
        else { const g = btn("btn go gpGive", "give", () => { if (gone.length || mv.length) { S.sure = "give"; draw(); const y = document.querySelector('[data-f="no"]'); if (y) y.focus({ preventScroll: true }); } else send(); }, S.busy ? "Saving…" : words); g.disabled = !on.length || (f.few && !fw.length) || !!S.busy; c.append(g); }
        if (S.oops) { const o = el("p", "gpBad", S.oops); o.setAttribute("role", "alert"); c.append(o); } c.append(el("p", "gpFine", "Practice only. It never goes in the gradebook.")); a.append(c); const n = shut(); if (n) c.append(n);
        if (on.length) a.append(el("section", "gpCard", el("div", "gpMini", el("span", "gpK", "From your teacher"), B(topic(f.std)), el("div", "", ...on.slice(0, 4).map(pic)), el("small", "", on.length > 4 ? "and " + (on.length - 4) + " more" : "One tap and they're playing")), preview({ s: f.std, gs: on, n: f.n, lk: f.lk }))); return a;
    }

    /* ---------- how it's going ---------- */
    const NS = "http://www.w3.org/2000/svg";
    function ring(d, n) {
        const s = document.createElementNS(NS, "svg"), C = 2 * Math.PI * 44, k = n ? d / n : 0, add = (t, o, txt) => { const e = document.createElementNS(NS, t); Object.entries(o).forEach(([a, v]) => e.setAttribute(a, v)); if (txt != null) e.textContent = txt; s.append(e); }; s.setAttribute("viewBox", "0 0 104 104"); s.setAttribute("class", "gpRing"); s.setAttribute("role", "img"); s.setAttribute("aria-label", d + " of " + n + " done");
        add("circle", { cx: 52, cy: 52, r: 44, class: "a" }); if (k) add("circle", { cx: 52, cy: 52, r: 44, class: "b", "stroke-dasharray": k * C + " " + C, transform: "rotate(-90 52 52)" }); add("text", { x: 52, y: 51, class: "n" }, d); add("text", { x: 52, y: 70, class: "t" }, "of " + n + " done"); return s;
    }
    /** Step 3: one card for each few students with their own work: who, how they are doing, change it, take it back. */
    function fewCard(x) {
        const { w, kids } = x, d = kids.filter((k) => isDone(w, k.r)).length, all = d === kids.length, t = Date.now() + S.skew, ask = "take-" + w.k;
        const row = (k) => { const i = el("i"), fin = isDone(w, k.r); i.style.width = Math.min(100, Math.round((k.r / w.n) * 100)) + "%"; return el("li", needsHelp(w, k) ? "low" : "", B(k.nm), el("span", "gpBar" + (fin ? " ok" : ""), i), el("span", "gpNo2", fin ? "Done" : k.r + " of " + w.n), el("small", "", needsHelp(w, k) ? "Check in: " + k.r + " right out of " + k.n : k.n ? (GAMES[k.g] || { t: "" }).t + (k.at ? ", " + ago(t - k.at) : "") : "Not started")); };
        const open = (o) => { hush(); const l = games(w.s); S.f = form(Object.assign({ edit: true, few: true, x: w.k, sig: mark(w), who: new Set(kids.map((k) => k.nm)), std: w.s, n: w.n, lk: w.lk, mode: w.gs.length === 1 && l.length > 1 ? "one" : "choice", one: w.gs[0], off: new Set(w.gs.length === 1 ? [] : l.filter((g) => !w.gs.includes(g))) }, o)); S.sure = ""; draw(); scrollTo(0, 0); };
        const acts = el("div", "gpActs", all ? btn("btn", "next-" + w.k, () => open({ std: "", again: true, off: new Set(), mode: "choice" }), "Give something new") : "", btn("btn ghost", "change-" + w.k, () => open({}), "Change it"), btn("btn ghost", "back-" + w.k, () => { S.sure = ask; draw(); const n = document.querySelector('[data-f="no"]'); if (n) n.focus({ preventScroll: true }); }, "Take it back")); acts.querySelectorAll("button").forEach((b) => { b.disabled = !!S.busy; });
        const c = el("section", "gpCard gpFew", el("div", "", el("span", "gpK2", "Their own work"), el("h2", "", and(kids.map((k) => k.nm))), el("p", "gpMute", B(w.s), " " + topic(w.s) + ". " + (w.gs.length === 1 ? GAMES[w.gs[0]].t : "Their choice of " + w.gs.length + " games") + ". Done at " + w.n + " right. " + (w.lk ? "Everything else waits." : "Everything else is open."))), acts, el("ul", "gpKids wide", ...kids.map(row)));
        if (S.sure === ask) c.append(el("div", "gpAsk wide", el("p", "", "Take it back from ", B(and(kids.map((k) => k.nm))), "? " + (of(S.per).w ? "They go back to the class's work, " + of(S.per).w.s + ", with the count they had." : "The card goes away and everything opens.") + " The XP they earned stays."), btn("btn go", "yes", () => save({ pers: [S.per], std: null, x: w.k, sig: mark(w) }, "Taken back from " + some(kids.map((k) => k.nm)) + "."), "Take it back"), btn("btn ghost", "no", () => { S.sure = ""; draw(); }, "Leave it on")));
        return c;
    }
    const fews = () => el("div", "gpFews", ...of(S.per).xs.map(fewCard));
    /** The form for a few, with these picked. */
    const forFew = (l) => { hush(); S.f = Object.assign(start(S.per), { edit: true, few: true, who: new Set(l) }); if (S.f.std === (of(S.per).w || {}).s) S.f.std = ""; S.sure = ""; draw(); scrollTo(0, 0); };
    function liveView() {
        const { w, kids, nms, xs } = of(S.per), done = kids.filter((k) => isDone(w, k.r)), not = kids.filter((k) => !k.n && !isDone(w, k.r)), on = kids.filter((k) => k.n && !isDone(w, k.r)), help = on.filter((k) => needsHelp(w, k)), rest = on.filter((k) => !help.includes(k)).sort((a, b) => b.r - a.r), tries = kids.reduce((a, k) => a + k.n, 0), right = kids.reduce((a, k) => a + k.r, 0), t = Date.now() + S.skew, all = kids.length > 0 && done.length === kids.length;
        const change = () => { hush(); const l = games(w.s); S.f = form({ edit: true, std: w.s, n: w.n, lk: w.lk, mode: w.gs.length === 1 && l.length > 1 ? "one" : "choice", one: w.gs[0], off: new Set(l.filter((g) => !w.gs.includes(g))) }); if (w.gs.length === 1) S.f.off = new Set(); S.sure = ""; draw(); scrollTo(0, 0); }, fresh = () => { S.f = Object.assign(start(S.per), { edit: true, again: true }); if (S.f.std === w.s) S.f.std = ""; S.sure = ""; draw(); scrollTo(0, 0); };
        const acts = el("div", "gpActs"); if (all) acts.append(btn("btn go", "next", fresh, "Give something new")); acts.append(btn("btn ghost", "change", change, "Change it"), btn("btn ghost", "lkl", () => save({ pers: [S.per], std: w.s, gs: w.gs, n: w.n, lk: !w.lk }, w.lk ? "Everything is open for " + S.per + " period." : "Everything else waits until they finish."), w.lk ? "Open everything now" : "Make the rest wait"), nms.length && xs.length < FEW ? btn("btn ghost", "few", () => forFew([]), "Give a few their own") : "", btn("btn ghost", "back", () => { S.sure = "take"; draw(); const n = document.querySelector('[data-f="no"]'); if (n) n.focus({ preventScroll: true }); }, "Take it back")); acts.querySelectorAll("button").forEach((b) => { b.disabled = !!S.busy; });
        const top = el("section", "gpCard gpLive", ring(done.length, kids.length), el("div", "", el("h2", "", w.s + " " + topic(w.s)), el("p", "gpMute", (xs.length ? "Everyone except " + and(xs.flatMap((x) => x.kids.map((k) => k.nm))) + ". " : "") + (w.gs.length === 1 ? "Everyone plays " + GAMES[w.gs[0]].t : "Their choice of " + w.gs.length + " games") + ". Done at " + w.n + " right."), el("div", "gpFacts", el("span", "", all ? "Everyone is done" : tries ? right + " right of " + tries + " answered so far" : "Nobody has started yet"), el("span", "", w.lk ? "Everything else waits" : "Everything else is open"))), acts);
        const left = on.length + not.length, out = [top, fews()]; if (S.sure === "take") top.append(el("div", "gpAsk wide", el("p", "", "Take it back from ", B(S.per + " period"), "? " + (left && tries ? many(left, "student") + (left === 1 ? " hasn't" : " haven't") + " finished. " : "") + "The card goes away and everything opens. The XP they earned stays."), btn("btn go", "yes", () => save({ pers: [S.per], std: null }, "Taken back from " + S.per + " period."), "Take it back"), btn("btn ghost", "no", () => { S.sure = ""; draw(); }, "Leave it on")));
        if (S.oops) { const o = el("p", "gpBad wide", S.oops); o.setAttribute("role", "alert"); top.append(o); } const n = shut(); if (n) { n.classList.add("wide"); top.append(n); } if (!kids.length) top.append(el("p", "gpNote wide", svg("book"), el("span", "", nms.length ? "Everyone in this class has their own work, so nobody gets this one." : "This class has no students on its list yet, so nobody can see it. Add them on the Rosters page.")));
        const card = (t, list, body, cls) => el("section", "gpCard" + (cls || ""), head(0, t, el("span", "gpCount r", String(list.length))), body), names = (l, cls) => el("ul", "gpNames" + cls, ...l.map((k) => el("li", "", k.nm))), a = el("div", ""), b = el("div", "");
        if (help.length) a.append(card("Check in with", help, el("ul", "gpKids", ...help.map((k) => el("li", "help", B(k.nm), el("small", "", k.r + " right out of " + k.n + " answers, last in " + (GAMES[k.g] || { t: "a game" }).t)))), " need")); if (help.length && xs.length < FEW) a.lastChild.append(btn("btn ghost gpElse", "else", () => forFew(help.map((k) => k.nm)), help.length === 1 ? "Give them something else" : "Give these " + help.length + " something else"));
        if (!all) a.append(card("Working on it", rest, rest.length ? el("ul", "gpKids", ...rest.map((k) => { const i = el("i"); i.style.width = Math.round((k.r / w.n) * 100) + "%"; return el("li", "", B(k.nm), el("span", "gpBar", i), el("span", "gpNo2", k.r + " of " + w.n), el("small", "", (GAMES[k.g] || { t: "" }).t + (k.at ? ", " + ago(t - k.at) : ""))); })) : el("p", "gpMute", help.length ? "Everyone else is done or hasn't started." : "Students show up here after their first few answers.")));
        if (done.length) (all ? a : b).append(card("Done", done, names(done, ""))); if (not.length) b.append(card("Not started", not, names(not, " wait"))); b.append(el("div", "gpFoot", preview(w), el("p", "gpFine", "This page updates by itself. A count saves every 5 answers. The Climb, Spot the Slip, Depth Finder, Slope Golf and Balance Bridge save at the end of a round, or when a student leaves.")));
        out.push(el("div", "gpCols", a, b)); return out;
    }

    const intro = document.querySelector(".sxh .sxt"); if (intro && !intro.querySelector(".gpIntro")) intro.append(el("p", "gpIntro", "Pick a standard. Pick the games. Students get one card that takes them straight in."));
    draw(); if (demo) S.marks = demo.MARKS; else (await import("./boardStore.js?v=63")).watch("standards/progress", (s) => { if (s.pending) return; S.marks = (s.exists && s.data) || {}; if (S.all && S.f && !S.f.edit && !S.f.std) S.f = null; draw(!!(S.f && S.f.std)); }, () => { /* the full list is still there */ });
    await load(pers);
}

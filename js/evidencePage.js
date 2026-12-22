/* ==========================================
   Anchor Board — STEM Evidence (evidence.html, Dec 21, 2026). Eddie: "I just want it to produce the appropriate stuff
   for all the things I need". This file: loading, saving and the four tabs. The tabs: js/evidenceCapture.js (live
   capture), js/evidenceLog.js (After class and Log), js/evidenceResults.js and js/evidenceScores.js (Results). Rules: js/captureCore.js, js/evidenceCore.js.
   Reads: rosters/all, seats/chart, settings/bells, today's attendance, the approved weeks and their plan, saved scores.
   Writes only evidence/{day}, one entry at a time (merged). No student name is saved unless the teacher types one,
   and the page warns when a typed word matches the rosters. No audio, video or pictures.
   ?demo: made-up names and scores in this tab only, nothing is saved.
========================================== */
import * as K from "./captureCore.js?v=2";
import { namesIn } from "./evidenceCore.js?v=3";
import { cleanChart } from "./seats.js?v=7";
import { STANDARDS } from "../data/standards.js?v=68";
import { makeScores } from "./evidenceScores.js?v=2";
import { makeResults } from "./evidenceResults.js?v=1";
import { makeCapture } from "./evidenceCapture.js?v=2";
import { makeAfter, makeLog } from "./evidenceLog.js?v=2";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const fmtDay = (d, o) => { const t = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", o || { month: "short", day: "numeric" }); };
const kept = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } return null; };
const TABS = [["capture", "Capture"], ["after", "After class"], ["log", "Log"], ["results", "Results"]];

export async function mountEvidence() {
    const demo = new URLSearchParams(location.search).has("demo");
    if (!demo) await import("./caleraOnly.js?v=1");
    const store = demo ? demoStore() : await import("./boardStore.js?v=63");
    const W = demo ? null : await import("../data/weeks.js?v=64"), PER = demo ? [["1st", "8th"], ["2nd", "8th"], ["5th", "7th"]] : W.PERIODS;
    const status = (t, s) => { const n = $("status"); if (n.textContent !== t) n.textContent = t; n.dataset.state = s || "wait"; };
    if (!await store.ready()) { location.replace("login.html"); return; }
    if (demo) seed(store);
    $("who").textContent = demo ? "Sample class, nothing is saved" : "For teachers";
    const uid = demo ? "" : store.rooms.uid(), ok = () => status(demo ? "Sample class" : "Live", "ok");
    const D = { rosters: {}, chart: { periods: {} }, bells: {}, out: null, weeks: W ? W.WEEKS.slice() : [], plans: new Map(), days: new Map() }, subs = new Set();
    const fire = (what) => subs.forEach((f) => f(what));

    // ---------- saving: entries wait a few seconds so a run of taps is one write; they are kept on this device until the server has them ----------
    const QK = "anchorboard-evidence-wait:" + uid, wait = demo ? {} : kept(QK) || {}, timers = new Map();
    const keep = () => { if (!demo) kept(QK, Object.keys(wait).length ? wait : null); };
    const merge = (path, data) => (demo ? store.merge(path, data) : store.rooms.save("teacher/" + uid + "/" + path, data, true));
    async function flush(day) {
        clearTimeout(timers.get(day)); timers.delete(day); const ev = wait[day]; if (!ev) return;
        const sent = JSON.stringify(ev), slow = setTimeout(() => status("Kept on this device, waiting for wifi"), 5000);
        try {
            await merge("evidence/" + day, { day, v: 1, ev: JSON.parse(sent) });
            Object.entries(JSON.parse(sent)).forEach(([id, e]) => { if (wait[day] && JSON.stringify(wait[day][id]) === JSON.stringify(e)) delete wait[day][id]; });
            if (wait[day] && !Object.keys(wait[day]).length) delete wait[day]; keep();
            if (!Object.keys(wait).length) status(demo ? "Sample class" : "Saved", "ok"); else if (wait[day] && !timers.has(day)) timers.set(day, setTimeout(() => flush(day), 3000));
        } catch { status("Not saved yet. Kept on this device; it will try again.", "bad"); clearTimeout(timers.get(day)); timers.set(day, setTimeout(() => flush(day), 10000)); }
        finally { clearTimeout(slow); }
    }
    const flushAll = () => Object.keys(wait).forEach(flush);
    addEventListener("pagehide", flushAll); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushAll(); });
    /** Save one entry (new when id is null) and return its id. */
    function put(day, id, e) {
        id = id || K.newId(); const doc = D.days.get(day) || { ev: {} }, copy = JSON.parse(JSON.stringify(e)); delete copy.id;
        if (!copy.x) delete copy.x; const prev = (doc.ev || {})[id]; if (prev && prev.x && !copy.x) copy.x = 0;   // put back
        doc.ev = Object.assign({}, doc.ev, { [id]: copy }); D.days.set(day, doc);
        (wait[day] = wait[day] || {})[id] = copy; keep(); if (!demo) status("Saving…");
        clearTimeout(timers.get(day)); timers.set(day, setTimeout(() => flush(day), demo ? 200 : 4000)); fire("day"); return id;
    }

    // ---------- loading ----------
    const watching = new Set(), sub = (path, fn) => store.watch(path, (s) => { if (!s.pending) fn(s.exists ? s.data : null); }, () => status("Could not load everything. Check your wifi.", "bad"));
    const day = (d) => {
        if (!watching.has(d)) {
            watching.add(d);
            store.watch("evidence/" + d, (s) => {
                if (s.fromCache && !s.exists && !D.days.has(d)) { D.days.set(d, { ev: Object.assign({}, wait[d]), cached: 1 }); fire("day"); return; }
                const ev = Object.assign({}, s.exists && s.data ? s.data.ev : {}, wait[d]); D.days.set(d, { ev }); fire("day");
            }, () => { if (!D.days.has(d)) D.days.set(d, { ev: Object.assign({}, wait[d]) }); status("Could not load your evidence. Check your wifi.", "bad"); fire("day"); });
        }
        return D.days.has(d) ? K.entriesOf(D.days.get(d)) : null;
    };
    sub("rosters/all", (d) => { D.rosters = (d && d.periods) || {}; D.got = 1; fire("info"); });
    sub("seats/chart", (d) => { D.chart = cleanChart(d); fire("info"); });
    sub("settings/bells", (d) => { D.bells = d || {}; fire("bells"); ok(); });
    const today = () => K.isoOf(); sub("attendance/" + today(), (d) => { D.out = d; fire("info"); });
    if (demo) D.weeks = [demoWeek()];
    else import("./weeksLive.js?v=60").then((m) => { m.watchPrivateWeeks(store, W.WEEKS, (list) => { D.weeks = list; fire("info"); }); }).catch(() => {});
    /** The day's lesson as planned, for one period. The week's plan is read once, when it is first needed. */
    function plan(per, d) {
        const t = new Date(d + "T12:00:00"), w = D.weeks.find((x) => { const n = Math.round((t - new Date(x.monday + "T12:00:00")) / 864e5); return n >= 0 && n < 5; }); if (!w) return K.planned(null);
        if (!demo && !D.plans.has(w.id)) { D.plans.set(w.id, null); store.rooms.get("teacher/" + uid + "/plans/" + w.id).then((p) => { D.plans.set(w.id, p); fire("info"); }).catch(() => {}); }
        return K.planned(w, D.plans.get(w.id), X.CLS[per], d);
    }

    // ---------- shared pieces ----------
    function copyBtn(label, get) {
        const b = btn("btn ghost", label, async () => {
            const t = get().trim(); let done = false;
            try { await navigator.clipboard.writeText(t); done = true; } catch { const x = el("textarea"); x.value = t; x.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(x); x.select(); try { done = document.execCommand("copy"); } catch { /* old browser */ } x.remove(); b.focus(); }
            b.textContent = done ? "Copied" : "Could not copy"; setTimeout(() => (b.textContent = label), 1600);
        });
        return b;
    }
    const chip = (text, on, fn, k) => { const b = btn("evChip", text, fn); b.setAttribute("aria-pressed", String(!!on)); if (k) b.dataset.k = k; return b; };
    /** Topic and standards for one capture or log. get(): { topic, std }; set(o). The day's plan fills them in; every part can be changed. */
    function about(per, d, get, set) {
        const w = el("div", "evAbout"), l = el("label", "evLab", "Topic"), t = el("input"), id = "tp" + K.newId(), chips = el("div", "evChips"), warn = nameWarn();
        l.htmlFor = id; t.id = id; t.type = "text"; t.value = get().topic; t.placeholder = "What are you teaching?"; t.dataset.k = "topic"; t.oninput = () => { set({ topic: t.value }); warn.check(t.value); }; warn.check(t.value);
        const paint = () => {
            const have = get().std.split(/,\s*/).filter(Boolean), offer = [...new Set(plan(per, d).offer.concat(have))], flip = (c) => { const now = get().std.split(/,\s*/).filter(Boolean); set({ std: (now.includes(c) ? now.filter((x) => x !== c) : now.concat(c)).join(", ") }); paint(); };
            const add = el("select"), all = (STANDARDS[X.CLS[per]] || { standards: [] }).standards; add.setAttribute("aria-label", "Add a standard"); add.append(new Option(offer.length ? "Another standard" : "Pick a standard", ""));
            all.forEach((s) => { if (!offer.includes(s.code)) add.append(new Option(s.code + (s.text ? " " + String(s.text).slice(0, 60) : ""), s.code)); }); add.onchange = () => { if (add.value) flip(add.value); };
            chips.replaceChildren(...offer.map((c) => chip(c, have.includes(c), () => flip(c), "std" + c)), add);
        };
        paint(); w.append(l, t, warn, el("span", "evLab", "Standard"), chips); return w;
    }
    function nameWarn() { const p = el("p", "evWarn"); p.setAttribute("role", "status"); p.hidden = true; p.check = (v) => { const n = namesIn(v, D.rosters); p.hidden = !n.length; p.textContent = n.length ? "Check for a student name: " + n.join(", ") + ". Counts work better here." : ""; }; return p; }
    const grow = (t) => { if (CSS.supports("field-sizing", "content")) return; t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; };
    const badge = (src) => { const b = el("span", "evSrc", K.SRC[src] || K.SRC.me); b.dataset.src = src; return b; };

    const X = { store, demo, uid, PER, CLS: Object.fromEntries(PER), D, el, btn, chip, badge, about, nameWarn, copyBtn, grow, fmtDay, status, kept, put, day, today, plan,
        time: (ms) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
        now: () => K.periodAt(K.bellsOn(D.bells, today()), PER.map(([p]) => p)), per: () => X.now() || X.lastPer || PER[0][0], lastPer: "",
        listen: (f) => { subs.add(f); return () => subs.delete(f); } };
    X.scores = makeScores(X);
    const views = { capture: makeCapture(X), after: makeAfter(X), log: makeLog(X), results: makeResults(X, X.scores) };
    let tab = "", stop = null;
    X.go = (t, o) => {
        if (!views[t]) t = "capture"; if (stop) stop(); tab = t; history.replaceState(null, "", location.pathname + location.search + "#" + t);
        $("tabs").replaceChildren(...TABS.map(([id, label]) => { const b = btn(null, label, () => X.go(id)); b.setAttribute("aria-pressed", String(id === t)); return b; }));
        const root = el("div"); $("out").replaceChildren(root); stop = views[t].draw(root, o || {});
        if (o) scrollTo(0, 0);
    };
    X.go(location.hash.slice(1)); if (demo) ok(); flushAll();
    addEventListener("hashchange", () => { const t = location.hash.slice(1); if (t !== tab) X.go(t); });
}

/* ---------- ?demo: made-up students, seats and scores ---------- */
function demoStore() {
    const docs = new Map(), subs = new Map(), snap = (p) => ({ exists: docs.has(p), data: docs.has(p) ? JSON.parse(JSON.stringify(docs.get(p))) : undefined, pending: false });
    const fire = (p) => (subs.get(p) || new Set()).forEach((f) => setTimeout(f, 0));
    const deep = (a, b) => { Object.keys(b).forEach((k) => { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k])) { a[k] = a[k] && typeof a[k] === "object" ? a[k] : {}; deep(a[k], b[k]); } else a[k] = b[k]; }); return a; };
    return { ready: async () => ({ uid: "guest" }), docs,
        watch(p, next) { const f = () => next(snap(p)); if (!subs.has(p)) subs.set(p, new Set()); subs.get(p).add(f); setTimeout(f, 0); return () => subs.get(p).delete(f); },
        save: async (p, d) => { docs.set(p, JSON.parse(JSON.stringify(d))); fire(p); }, merge: async (p, d) => { docs.set(p, deep(docs.get(p) || {}, JSON.parse(JSON.stringify(d)))); fire(p); } };
}
function demoWeek() {
    const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const days = [0, 1, 2, 3, 4].map(() => ({ title: "Is It a Function?", agendaLine: "Functions: Guided Notes", problems: [{ std: "8.13" }, { std: "8.13" }, { std: "8.15" }, { std: "8.9" }] }));
    return { id: "demo", monday: K.isoOf(mon), classes: { "8th": { days }, "7th": { days: days.map(() => ({ title: "Two-Step Equations", agendaLine: "Two-Step Equations: Practice", problems: [{ std: "7.9" }] })) } } };
}
function seed(store) {
    const N = ["Avery B.", "Jordan C.", "Riley D.", "Mason E.", "Harper F.", "Logan G.", "Quinn H.", "Parker J.", "Rowan K.", "Sage L.", "Tatum M.", "Emerson N."], today = K.isoOf(), S = N.slice(0, 8);
    const a = [0.4, 0.55, 0.3, 0.7, 0.62, 0.25, 0.5, 0.45], g = [0.6, 0.7, 0.5, 0.9, 0.8, 0.2, 0.7, 0.6];
    const items = [{ id: "b", k: "board", x: 320, y: 14, r: 0 }, { id: "t", k: "teacher", x: 90, y: 70, r: 0 }], seats = {};
    for (let i = 0; i < 6; i++) { items.push({ id: "d" + i, k: "pair", x: 130 + (i % 3) * 270, y: 210 + Math.floor(i / 3) * 150, r: 0 }); seats["d" + i + ":0"] = N[i * 2]; seats["d" + i + ":1"] = N[i * 2 + 1]; }
    store.save("rosters/all", { periods: { "1st": N, "2nd": N, "5th": N.slice(0, 9) } });
    store.save("seats/chart", { periods: { "1st": { items, seats }, "2nd": { items, seats } } });
    const Q = [["Is {(1, 2), (2, 4)} a function?", "Yes", "8.13", ["No"]], ["Find f(3) when f(x) = 2x - 1.", "5", "8.14", ["6", "7"]], ["Find g(-2) when g(x) = x² + 1.", "5", "8.14", ["-3"]], ["Is y = x² linear?", "No", "8.15", ["Yes"]]];
    const D = (id, game, title, date, right) => { const qs = Q.map(([q, a, std, w]) => ({ q, a, std, n: 0, ok: 0, w: w.map((y) => ({ y, n: 0 })) })), st = S.map((s, i) => ({ s, lg: Q.map((x, j) => { const ok = (i * 3 + j * 5) % 8 < right[j]; qs[j].n++; if (ok) qs[j].ok++; else qs[j].w[i % qs[j].w.length].n++; return j + ":" + (ok ? 1 : 0) + ":9:0"; }) })); qs.forEach((x) => { x.w = x.w.filter((w) => w.n); }); store.save("progress/g_" + id, { id, game, title, date, period: "2nd", setId: id === "t1" ? "t1" : "", qs, st }); return { id, title, date, period: "2nd", n: S.length }; };
    const ago = (n) => { const t = new Date(); t.setDate(t.getDate() - n); return K.isoOf(t); };
    store.save("progress/index", { games: [D("v1", "Vault Raid", "Unit Review", ago(4), [6, 2, 3, 5]), D("t1", "Assignment", "Test: Unit Test", today, [7, 6, 5, 6]), { id: "fx", title: "Test corrections: Unit Test corrections", date: today, period: "2nd", n: 8 }] });
    store.save("data/i_v1", { id: "v1", title: "Vault Raid: Unit Review", date: "2026-12-10", source: "Vault Raid", period: "2nd", items: ["All questions", "AL 8.13", "AL 8.4"], rows: S.map((s, i) => ({ s, v: [a[i], a[i], a[i]] })) });
    store.save("data/i_t1", { id: "t1", title: "Test: Unit Test", date: today, source: "Assignment", kind: "test", asg: "t1", period: "2nd", items: ["Grade", "8.13 (1)"], istd: ["", "8.13"], rows: S.map((s, i) => ({ s, v: [(1 + g[i]) / 2, 1] })) });
    store.save("asg/a_t1", { id: "t1", type: "test", res: { rows: S.map((nm, ni) => ({ per: "2nd", ni, nm, s: 1, g: g[ni], fx: (1 + g[ni]) / 2 })) } });
    store.save("data/index", { imports: [{ id: "t1", period: "2nd", title: "Test: Unit Test", date: today }] });
    store.save("gb/items", { list: [{ title: "Vault Raid: Unit Review", date: "2026-12-10", src: { k: "data", ids: { "2nd": "v1" } } }] });   // only the gradebook knows this one
}

/* ==========================================
   Anchor Board — STEM Evidence (evidence.html, Dec 21, 2026). Eddie: "I just want it to produce the appropriate stuff
   for all the things I need". This file: loading, saving and the tabs. The tabs: js/evidenceCapture.js (live
   capture), js/evidenceLog.js (After class and Log), js/evidenceResults.js and js/evidenceScores.js (Results),
   js/evidenceList.js (Checklist), js/evidenceShare.js (exports and observer links). Shared pieces and saving: js/evidenceKit.js.
   Rules: js/captureCore.js, js/evidenceCore.js, js/exportCore.js, js/observeCore.js.
   Reads: rosters/all, seats/chart, settings/bells, today's attendance, the approved weeks and their plan, saved scores.
   Writes only evidence/{day}, evidence/list, evidence/observe (one entry at a time, merged) and the teacher's own observe/{link}. No student name is saved unless the teacher types one,
   and the page warns when a typed word matches the rosters. No audio, video or pictures.
   ?demo: made-up names and scores in this tab only, nothing is saved.
========================================== */
import * as K from "./captureCore.js?v=3";
import { el, btn, kept, makeKit, makeQueue } from "./evidenceKit.js?v=1";
import { cleanChart } from "./seats.js?v=7";
import { makeScores } from "./evidenceScores.js?v=2";
import { makeResults } from "./evidenceResults.js?v=1";
import { makeCapture } from "./evidenceCapture.js?v=3";
import { makeAfter, makeLog } from "./evidenceLog.js?v=3";
import { makeList } from "./evidenceList.js?v=1";
import { makeShare } from "./evidenceShare.js?v=1";

const $ = (id) => document.getElementById(id);
const TABS = [["capture", "Capture"], ["after", "After class"], ["log", "Log"], ["results", "Results"], ["list", "Checklist"], ["share", "Share"]];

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

    // ---------- saving (js/evidenceKit.js): evidence/{day} holds a day's entries; evidence/list (the checklist) and evidence/observe (observer links) hold items ----------
    const field = (d) => (K.isDay(d) ? "ev" : "items"), merge = (path, data) => (demo ? store.merge(path, data) : store.rooms.save("teacher/" + uid + "/" + path, data, true));
    const Q = makeQueue({ key: "anchorboard-evidence-wait:" + uid, demo, days: D.days, status, fire: () => fire("day"), idle: () => status(demo ? "Sample class" : "Saved", "ok"),
        send: (d, ev) => merge("evidence/" + d, Object.assign({ v: 1, [field(d)]: ev }, K.isDay(d) ? { day: d } : {})) }), { put, wait, flushAll } = Q;

    // ---------- loading ----------
    const watching = new Set(), sub = (path, fn) => store.watch(path, (s) => { if (!s.pending) fn(s.exists ? s.data : null, s.exists || !s.fromCache); }, () => status("Could not load everything. Check your wifi.", "bad"));
    const day = (d) => {
        if (!watching.has(d)) {
            watching.add(d);
            store.watch("evidence/" + d, (s) => {
                if (s.fromCache && !s.exists && !D.days.has(d)) { D.days.set(d, { ev: Object.assign({}, wait[d]), cached: 1 }); fire("day"); return; }
                const ev = Object.assign({}, s.exists && s.data ? s.data[field(d)] : {}, wait[d]); D.days.set(d, { ev }); fire("day");
            }, () => { if (!D.days.has(d)) D.days.set(d, { ev: Object.assign({}, wait[d]) }); status("Could not load your evidence. Check your wifi.", "bad"); fire("day"); });
        }
        return D.days.has(d) ? K.entriesOf(D.days.get(d)) : null;
    };
    sub("rosters/all", (d, sure) => { D.rosters = (d && d.periods) || {}; if (sure) D.got = 1;   // "not on this device yet" is not "no students"
        fire("info"); });
    sub("seats/chart", (d, sure) => { D.chart = cleanChart(d); if (sure) D.gotChart = 1; fire("info"); });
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

    const X = { store, open: store.rooms, demo, uid, PER, CLS: Object.fromEntries(PER), D, status, put, day, today, plan, wait,
        now: () => K.periodAt(K.bellsOn(D.bells, today()), PER.map(([p]) => p)), per: () => X.now() || X.lastPer || PER[0][0], lastPer: "",
        listen: (f) => { subs.add(f); return () => subs.delete(f); } };
    Object.assign(X, makeKit(X)); X.list = makeList(X);
    /** Every saved day at once, for an export: [[day, entries]], newest first. One read of the folder. */
    X.allDays = () => new Promise((yes, no) => {
        let off = null; const t = setTimeout(() => { if (off) off(); no(new Error("slow")); }, 15000);
        off = store.rooms.watchAll("teacher/" + uid + "/evidence", (l) => { clearTimeout(t); if (off) setTimeout(off, 0);
            yes(l.filter((x) => K.isDay(x.id)).map((x) => [x.id, K.entriesOf({ ev: Object.assign({}, x.data.ev, wait[x.id]) })]).concat(Object.keys(wait).filter((d) => K.isDay(d) && !l.some((x) => x.id === d)).map((d) => [d, K.entriesOf({ ev: wait[d] })])).sort((a, b) => (a[0] < b[0] ? 1 : -1))); }, (e) => { clearTimeout(t); no(e); });
    });
    X.scores = makeScores(X);
    const views = { capture: makeCapture(X), after: makeAfter(X), log: makeLog(X), results: makeResults(X, X.scores), list: X.list, share: makeShare(X) };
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
    const rooms = { save: async (p, d) => { docs.set(p, JSON.parse(JSON.stringify(d))); fire(p); }, del: async (p) => { docs.delete(p); fire(p); },
        many: async (l) => l.forEach((w) => { if (w.del) docs.delete(w.path); fire(w.path); }),
        watchAll(p, next) { const pre = p.replace(/^teacher\/[^/]*\//, "") + "/", f = () => next([...docs.keys()].filter((k) => k.startsWith(pre)).map((k) => ({ id: k.slice(pre.length), data: JSON.parse(JSON.stringify(docs.get(k))) }))), t = setInterval(f, 1500); setTimeout(f, 0); return () => clearInterval(t); } };
    return { ready: async () => ({ uid: "guest" }), docs, rooms,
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
